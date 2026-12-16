import { describe, expect, it, vi } from 'vitest';
import type { Firestore } from 'firebase-admin/firestore';

vi.mock('firebase-functions', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

import {
  EXPO_PUSH_ENDPOINT,
  buildNotificationContent,
  handleAppointmentWritten,
  isValidExpoPushToken,
  resolveRecipientUid,
  type AppointmentDoc,
  type CoupleRoomDoc,
  type UserProfileDoc,
} from '../src/notifications';

function makeAppointment(overrides: Partial<AppointmentDoc> = {}): AppointmentDoc {
  return {
    appointmentId: 'appt-1',
    createdByUid: 'partner-1',
    assignedToUid: 'partner-2',
    scheduledAt: 1_797_500_000_000,
    durationMinutes: 30,
    status: 'pending',
    selection: {
      categoryId: 'positions',
      title: 'כפיות מפנקות',
      isCustom: false,
      addons: [],
    },
    notes: null,
    proposedNewTime: null,
    createdAt: 1_797_400_000_000,
    updatedAt: 1_797_400_000_000,
    ...overrides,
  };
}

function createMockDb(seed: {
  users?: Record<string, UserProfileDoc>;
  couples?: Record<string, CoupleRoomDoc>;
}) {
  const users = new Map(Object.entries(seed.users ?? {}));
  const couples = new Map(Object.entries(seed.couples ?? {}));
  const userUpdateSpy = vi.fn();

  const db = {
    collection: (name: string) => ({
      doc: (id: string) => {
        if (name === 'users') {
          return {
            get: async () => ({
              exists: users.has(id),
              data: () => users.get(id),
            }),
            update: async (patch: Record<string, unknown>) => {
              userUpdateSpy(id, patch);
            },
          };
        }
        if (name === 'couples') {
          return {
            get: async () => ({
              exists: couples.has(id),
              data: () => couples.get(id),
            }),
          };
        }
        throw new Error(`Unexpected collection: ${name}`);
      },
    }),
  } as unknown as Firestore;

  return { db, userUpdateSpy };
}

describe('Cloud Functions push notifications', () => {
  describe('isValidExpoPushToken', () => {
    it('accepts ExpoPushToken and ExponentPushToken formats and rejects others', () => {
      expect(isValidExpoPushToken('ExponentPushToken[abc123]')).toBe(true);
      expect(isValidExpoPushToken('ExpoPushToken[xyz789]')).toBe(true);
      expect(isValidExpoPushToken('fcm-raw-token')).toBe(false);
      expect(isValidExpoPushToken('')).toBe(false);
      expect(isValidExpoPushToken(null)).toBe(false);
      expect(isValidExpoPushToken(undefined)).toBe(false);
    });
  });

  describe('buildNotificationContent', () => {
    it('hides appointment details when discreetNotifications is enabled', () => {
      const pending = makeAppointment({ status: 'pending' });
      const discreetPending = buildNotificationContent(undefined, pending, true);
      expect(discreetPending.title).toBe('LuvSpot 📅');
      expect(discreetPending.body).toBe('יש לך עדכון חדש ביומן הממתין לאישור');
      expect(discreetPending.body).not.toContain('כפיות');

      const accepted = makeAppointment({ status: 'accepted' });
      const discreetAccepted = buildNotificationContent(pending, accepted, true);
      expect(discreetAccepted.body).toBe('יש לך עדכון חדש ביומן');
      expect(discreetAccepted.body).not.toContain('כפיות');
    });

    it('includes selection title and status copy when discreetNotifications is disabled', () => {
      const pending = makeAppointment({ status: 'pending' });
      expect(buildNotificationContent(undefined, pending, false)).toEqual({
        title: 'LuvSpot: הזמנה לתור חדש ✨',
        body: 'ממתינה לך בקשה לספוט: כפיות מפנקות',
      });

      expect(
        buildNotificationContent(
          pending,
          makeAppointment({ status: 'rescheduled' }),
          false
        )
      ).toEqual({
        title: 'LuvSpot: הוצעה שעה חדשה 🕒',
        body: 'בן/בת הזוג הציעו שעה חלופית לספוט: כפיות מפנקות',
      });

      expect(
        buildNotificationContent(
          pending,
          makeAppointment({ status: 'accepted' }),
          false
        )
      ).toEqual({
        title: 'LuvSpot: התור אושר ✓',
        body: 'הספוט שלכם אושר: כפיות מפנקות',
      });

      expect(
        buildNotificationContent(
          pending,
          makeAppointment({ status: 'declined' }),
          false
        )
      ).toEqual({
        title: 'LuvSpot: עדכון ביומן',
        body: 'התור בוטל: כפיות מפנקות',
      });
    });
  });

  describe('resolveRecipientUid', () => {
    const coupleRoom: CoupleRoomDoc = {
      partner1Uid: 'partner-1',
      partner2Uid: 'partner-2',
    };

    it('notifies assignedToUid on creation and reschedule', async () => {
      const { db } = createMockDb({ couples: { 'c-1': coupleRoom } });
      const created = makeAppointment({
        createdByUid: 'partner-1',
        assignedToUid: 'partner-2',
        status: 'pending',
      });

      expect(await resolveRecipientUid(db, 'c-1', undefined, created)).toBe(
        'partner-2'
      );

      const rescheduled = makeAppointment({
        createdByUid: 'partner-1',
        assignedToUid: 'partner-1',
        status: 'rescheduled',
        updatedByUid: 'partner-2',
      });
      expect(await resolveRecipientUid(db, 'c-1', created, rescheduled)).toBe(
        'partner-1'
      );
    });

    it('notifies creator when partner2 accepts, and notifies partner2 when creator accepts a reschedule', async () => {
      const { db } = createMockDb({ couples: { 'c-1': coupleRoom } });

      // Partner 2 accepts original request
      const pending = makeAppointment({
        createdByUid: 'partner-1',
        assignedToUid: 'partner-2',
        status: 'pending',
      });
      const acceptedByP2 = makeAppointment({
        ...pending,
        status: 'accepted',
        updatedByUid: 'partner-2',
      });
      expect(await resolveRecipientUid(db, 'c-1', pending, acceptedByP2)).toBe(
        'partner-1'
      );

      // Partner 1 accepts Partner 2's reschedule proposal
      const rescheduled = makeAppointment({
        createdByUid: 'partner-1',
        assignedToUid: 'partner-1',
        status: 'rescheduled',
      });
      const acceptedByP1 = makeAppointment({
        ...rescheduled,
        status: 'accepted',
        updatedByUid: 'partner-1',
      });
      expect(
        await resolveRecipientUid(db, 'c-1', rescheduled, acceptedByP1)
      ).toBe('partner-2');
    });

    it('notifies the OTHER partner even when the creator cancels their own pending or accepted appointment', async () => {
      const { db } = createMockDb({ couples: { 'c-1': coupleRoom } });
      const accepted = makeAppointment({
        createdByUid: 'partner-1',
        assignedToUid: 'partner-2',
        status: 'accepted',
      });
      const cancelledByCreator = makeAppointment({
        ...accepted,
        status: 'declined',
        updatedByUid: 'partner-1',
      });

      expect(
        await resolveRecipientUid(db, 'c-1', accepted, cancelledByCreator)
      ).toBe('partner-2');
    });
  });

  describe('handleAppointmentWritten', () => {
    it('skips deletes, completed status, and unchanged writes without calling Expo Push API', async () => {
      const { db } = createMockDb({
        users: {
          'partner-2': {
            pushToken: 'ExponentPushToken[valid-token]',
            preferences: { discreetNotifications: true },
          },
        },
      });
      const fetchMock = vi.fn();

      await handleAppointmentWritten({
        db,
        coupleId: 'c-1',
        appointmentId: 'a-1',
        beforeData: makeAppointment(),
        afterData: undefined,
        fetchImpl: fetchMock,
      });

      await handleAppointmentWritten({
        db,
        coupleId: 'c-1',
        appointmentId: 'a-1',
        beforeData: makeAppointment({ status: 'accepted' }),
        afterData: makeAppointment({ status: 'completed' }),
        fetchImpl: fetchMock,
      });

      const unchanged = makeAppointment({ status: 'pending' });
      await handleAppointmentWritten({
        db,
        coupleId: 'c-1',
        appointmentId: 'a-1',
        beforeData: unchanged,
        afterData: { ...unchanged, notes: 'edited note only' },
        fetchImpl: fetchMock,
      });

      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('dispatches discreet push payload to Expo Push API on new appointment', async () => {
      const { db } = createMockDb({
        users: {
          'partner-2': {
            pushToken: 'ExponentPushToken[partner2-token]',
            preferences: { discreetNotifications: true },
          },
        },
      });

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ data: { status: 'ok', id: 'ticket-1' } }),
      });

      await handleAppointmentWritten({
        db,
        coupleId: 'c-1',
        appointmentId: 'a-99',
        beforeData: undefined,
        afterData: makeAppointment({ appointmentId: 'a-99' }),
        fetchImpl: fetchMock,
      });

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock).toHaveBeenCalledWith(
        EXPO_PUSH_ENDPOINT,
        expect.objectContaining({
          method: 'POST',
        })
      );

      const sentBody = JSON.parse(
        (fetchMock.mock.calls[0][1] as RequestInit).body as string
      );
      expect(sentBody).toEqual({
        to: 'ExponentPushToken[partner2-token]',
        sound: 'default',
        title: 'LuvSpot 📅',
        body: 'יש לך עדכון חדש ביומן הממתין לאישור',
        channelId: 'default',
        data: {
          appointmentId: 'a-99',
          coupleId: 'c-1',
          status: 'pending',
        },
      });
    });

    it('clears stale pushToken when Expo returns DeviceNotRegistered', async () => {
      const { db, userUpdateSpy } = createMockDb({
        users: {
          'partner-2': {
            pushToken: 'ExponentPushToken[stale-token]',
            preferences: { discreetNotifications: false },
          },
        },
      });

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          data: {
            status: 'error',
            message: 'Device not registered',
            details: { error: 'DeviceNotRegistered' },
          },
        }),
      });

      await handleAppointmentWritten({
        db,
        coupleId: 'c-1',
        appointmentId: 'a-100',
        beforeData: undefined,
        afterData: makeAppointment({ appointmentId: 'a-100' }),
        fetchImpl: fetchMock,
      });

      expect(userUpdateSpy).toHaveBeenCalledWith('partner-2', {
        pushToken: null,
      });
    });
  });
});
