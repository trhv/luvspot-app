import { beforeEach, describe, expect, it, vi } from 'vitest';

const firestoreMocks = vi.hoisted(() => ({
  collection: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn(),
  onSnapshot: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
}));

vi.mock('firebase/firestore', () => firestoreMocks);
vi.mock('../services/firebase', () => ({
  getFirebaseDb: () => ({ __mockDb: true }),
}));

import {
  DEFAULT_APPOINTMENT_DURATION_MINUTES,
  MAX_APPOINTMENT_NOTES_LENGTH,
  acceptAppointment,
  createAppointment,
  declineAppointment,
  mapAppointmentError,
  rescheduleAppointment,
} from '../services/appointmentService';

describe('appointmentService', () => {
  beforeEach(() => {
    firestoreMocks.collection.mockImplementation((_db, ...segments) => ({
      path: segments.join('/'),
    }));
    firestoreMocks.doc.mockImplementation((...args) => {
      if (args.length === 1) {
        return {
          id: 'appt-101',
          path: `${(args[0] as { path: string }).path}/appt-101`,
        };
      }
      return {
        id: args[args.length - 1],
        path: args.slice(1).join('/'),
      };
    });
  });

  describe('createAppointment', () => {
    const validScheduledAt = Date.now() + 3600_000;

    it('creates a sanitized pending appointment with deduplicated addons and clamped notes', async () => {
      firestoreMocks.setDoc.mockResolvedValue(undefined);
      const longNotes = 'א'.repeat(MAX_APPOINTMENT_NOTES_LENGTH + 50);

      const appt = await createAppointment({
        coupleId: 'couple-1',
        createdByUid: 'u1',
        assignedToUid: 'u2',
        scheduledAt: validScheduledAt,
        selection: {
          categoryId: '  ',
          title: '  כפיות מפנקות  ',
          isCustom: false,
          addons: [' מוזיקת רקע ', '', 'מוזיקת רקע', 'בלי טלפונים בחדר'],
        },
        notes: `  ${longNotes}  `,
      });

      expect(appt).toMatchObject({
        appointmentId: 'appt-101',
        createdByUid: 'u1',
        assignedToUid: 'u2',
        scheduledAt: validScheduledAt,
        durationMinutes: DEFAULT_APPOINTMENT_DURATION_MINUTES,
        status: 'pending',
        proposedNewTime: null,
        selection: {
          categoryId: 'custom',
          title: 'כפיות מפנקות',
          isCustom: false,
          addons: ['מוזיקת רקע', 'בלי טלפונים בחדר'],
        },
      });
      expect(appt.notes).toHaveLength(MAX_APPOINTMENT_NOTES_LENGTH);
      expect(firestoreMocks.setDoc).toHaveBeenCalledWith(
        { id: 'appt-101', path: 'couples/couple-1/appointments/appt-101' },
        appt
      );
    });

    it('converts blank notes to null', async () => {
      firestoreMocks.setDoc.mockResolvedValue(undefined);

      const appt = await createAppointment({
        coupleId: 'couple-1',
        createdByUid: 'u1',
        assignedToUid: 'u2',
        scheduledAt: validScheduledAt,
        selection: {
          categoryId: 'surprise',
          title: 'הפתעה (לבחירתך)',
          isCustom: false,
          addons: [],
        },
        notes: '    ',
      });

      expect(appt.notes).toBeNull();
    });

    it('validates required coupleId, partner UIDs, scheduledAt, and selection title', async () => {
      await expect(
        createAppointment({
          coupleId: '',
          createdByUid: 'u1',
          assignedToUid: 'u2',
          scheduledAt: validScheduledAt,
          selection: { categoryId: 'vibes', title: 'סלואו', isCustom: false, addons: [] },
        })
      ).rejects.toThrow('חדר זוגי');

      await expect(
        createAppointment({
          coupleId: 'c1',
          createdByUid: 'u1',
          assignedToUid: '',
          scheduledAt: validScheduledAt,
          selection: { categoryId: 'vibes', title: 'סלואו', isCustom: false, addons: [] },
        })
      ).rejects.toThrow('בן/בת זוג');

      await expect(
        createAppointment({
          coupleId: 'c1',
          createdByUid: 'u1',
          assignedToUid: 'u2',
          scheduledAt: Number.NaN,
          selection: { categoryId: 'vibes', title: 'סלואו', isCustom: false, addons: [] },
        })
      ).rejects.toThrow('אינם תקינים');

      await expect(
        createAppointment({
          coupleId: 'c1',
          createdByUid: 'u1',
          assignedToUid: 'u2',
          scheduledAt: validScheduledAt,
          selection: { categoryId: 'custom', title: '   ', isCustom: true, addons: [] },
        })
      ).rejects.toThrow('תוכן לתור');
    });
  });

  describe('status mutations', () => {
    it('accepts an appointment and clears proposedNewTime', async () => {
      firestoreMocks.updateDoc.mockResolvedValue(undefined);
      await acceptAppointment('c1', 'a1', 'u2');

      expect(firestoreMocks.updateDoc).toHaveBeenCalledWith(
        { id: 'a1', path: 'couples/c1/appointments/a1' },
        expect.objectContaining({
          status: 'accepted',
          proposedNewTime: null,
          updatedByUid: 'u2',
        })
      );
    });

    it('declines an appointment and records actor when provided', async () => {
      firestoreMocks.updateDoc.mockResolvedValue(undefined);
      await declineAppointment('c1', 'a1', 'u1');

      expect(firestoreMocks.updateDoc).toHaveBeenCalledWith(
        { id: 'a1', path: 'couples/c1/appointments/a1' },
        expect.objectContaining({
          status: 'declined',
          updatedByUid: 'u1',
        })
      );
    });

    it('reschedules an appointment and swaps assignedToUid', async () => {
      firestoreMocks.updateDoc.mockResolvedValue(undefined);
      const nextTime = Date.now() + 7200_000;

      await rescheduleAppointment('c1', 'a1', {
        newScheduledAt: nextTime,
        nextAssignedToUid: 'u1',
        updatedByUid: 'u2',
      });

      expect(firestoreMocks.updateDoc).toHaveBeenCalledWith(
        { id: 'a1', path: 'couples/c1/appointments/a1' },
        expect.objectContaining({
          scheduledAt: nextTime,
          proposedNewTime: nextTime,
          assignedToUid: 'u1',
          status: 'rescheduled',
          updatedByUid: 'u2',
        })
      );
    });

    it('rejects non-finite timestamps on reschedule', async () => {
      await expect(
        rescheduleAppointment('c1', 'a1', {
          newScheduledAt: Number.POSITIVE_INFINITY,
          nextAssignedToUid: 'u1',
        })
      ).rejects.toThrow('אינה תקינה');
    });
  });

  it('maps Firestore error codes to Hebrew messages', () => {
    expect(mapAppointmentError({ code: 'permission-denied' })).toContain(
      'אין הרשאה'
    );
    expect(mapAppointmentError({ code: 'unavailable' })).toContain('חיבור לרשת');
    expect(mapAppointmentError({ code: 'not-found' })).toContain('לא נמצא');
    expect(mapAppointmentError(new Error('שגיאה ישירה'))).toBe('שגיאה ישירה');
  });
});
