import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';

if (getApps().length === 0) {
  initializeApp();
}

const EXPO_PUSH_ENDPOINT = 'https://exp.host/--/api/v2/push/send';

type AppointmentStatus =
  | 'pending'
  | 'accepted'
  | 'rescheduled'
  | 'declined'
  | 'completed';

interface AppointmentSelection {
  categoryId: string;
  title: string;
  isCustom: boolean;
  addons: string[];
}

interface AppointmentDoc {
  appointmentId?: string;
  createdByUid: string;
  assignedToUid: string;
  scheduledAt: number;
  durationMinutes: number;
  status: AppointmentStatus;
  selection: AppointmentSelection;
  notes: string | null;
  proposedNewTime: number | null;
  updatedAt: number;
  createdAt: number;
}

interface CoupleRoomDoc {
  partner1Uid: string;
  partner2Uid: string | null;
}

interface UserProfileDoc {
  uid?: string;
  displayName?: string;
  pushToken?: string | null;
  preferences?: {
    discreetNotifications?: boolean;
    biometricLockEnabled?: boolean;
  };
}

interface ExpoPushMessage {
  to: string;
  sound: 'default';
  title: string;
  body: string;
  channelId: string;
  data: {
    appointmentId: string;
    coupleId: string;
    status: AppointmentStatus;
  };
}

interface ExpoPushTicket {
  status: 'ok' | 'error';
  id?: string;
  message?: string;
  details?: {
    error?: string;
  };
}

interface ExpoPushResponse {
  data?: ExpoPushTicket | ExpoPushTicket[];
}

function isValidExpoPushToken(token: unknown): token is string {
  return (
    typeof token === 'string' &&
    (token.startsWith('ExponentPushToken[') ||
      token.startsWith('ExpoPushToken['))
  );
}

/**
 * Resolves who should receive the push notification for an appointment write.
 * - On creation ('pending') or reschedule ('rescheduled'): notify `after.assignedToUid`.
 * - On acceptance ('accepted') or cancellation ('declined'): notify the other partner
 *   in the couple room (not the partner who just acted).
 */
async function resolveRecipientUid(
  coupleId: string,
  beforeData: AppointmentDoc | undefined,
  afterData: AppointmentDoc
): Promise<string | null> {
  // New appointment or reschedule proposal -> assignedToUid is the partner awaiting action
  if (
    !beforeData ||
    afterData.status === 'pending' ||
    afterData.status === 'rescheduled'
  ) {
    return afterData.assignedToUid || null;
  }

  // Accepted or declined after an existing state -> notify the partner who was NOT assignedToUid
  if (afterData.status === 'accepted' || afterData.status === 'declined') {
    const actingUid = beforeData.assignedToUid;
    if (afterData.createdByUid && afterData.createdByUid !== actingUid) {
      return afterData.createdByUid;
    }

    const db = getFirestore();
    const coupleSnap = await db.collection('couples').doc(coupleId).get();
    if (!coupleSnap.exists) {
      return null;
    }

    const room = coupleSnap.data() as CoupleRoomDoc;
    if (room.partner1Uid === actingUid) {
      return room.partner2Uid ?? null;
    }
    if (room.partner2Uid === actingUid) {
      return room.partner1Uid ?? null;
    }
  }

  return null;
}

function buildNotificationContent(
  beforeData: AppointmentDoc | undefined,
  afterData: AppointmentDoc,
  discreetNotifications: boolean
): { title: string; body: string } {
  const selectionTitle = afterData.selection?.title || 'ספוט חדש';

  if (discreetNotifications) {
    const needsApproval =
      !beforeData ||
      afterData.status === 'pending' ||
      afterData.status === 'rescheduled';

    return {
      title: 'LuvSpot 📅',
      body: needsApproval
        ? 'יש לך עדכון חדש ביומן הממתין לאישור'
        : 'יש לך עדכון חדש ביומן',
    };
  }

  if (!beforeData || afterData.status === 'pending') {
    return {
      title: 'LuvSpot: הזמנה לתור חדש ✨',
      body: `ממתינה לך בקשה לספוט: ${selectionTitle}`,
    };
  }

  switch (afterData.status) {
    case 'rescheduled':
      return {
        title: 'LuvSpot: הוצעה שעה חדשה 🕒',
        body: `בן/בת הזוג הציעו שעה חלופית לספוט: ${selectionTitle}`,
      };
    case 'accepted':
      return {
        title: 'LuvSpot: התור אושר ✓',
        body: `הספוט שלכם אושר: ${selectionTitle}`,
      };
    case 'declined':
      return {
        title: 'LuvSpot: עדכון ביומן',
        body: `התור בוטל: ${selectionTitle}`,
      };
    default:
      return {
        title: 'LuvSpot 📅',
        body: `עדכון לספוט: ${selectionTitle}`,
      };
  }
}

async function sendExpoPushNotification(
  message: ExpoPushMessage
): Promise<ExpoPushTicket | null> {
  const response = await fetch(EXPO_PUSH_ENDPOINT, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Accept-Encoding': 'gzip, deflate',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(message),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Expo Push API returned HTTP ${response.status}: ${errorText}`
    );
  }

  const payload = (await response.json()) as ExpoPushResponse;
  if (!payload.data) {
    return null;
  }

  return Array.isArray(payload.data) ? (payload.data[0] ?? null) : payload.data;
}

/**
 * Firestore trigger sending cross-platform (Android FCM + iOS APNs) push notifications
 * via the Expo Push API whenever an appointment is created or its status/time changes.
 */
export const onAppointmentWritten = onDocumentWritten(
  'couples/{coupleId}/appointments/{appointmentId}',
  async (event) => {
    const afterSnap = event.data?.after;
    if (!afterSnap?.exists) {
      return;
    }

    const beforeData = event.data?.before?.exists
      ? (event.data.before.data() as AppointmentDoc)
      : undefined;
    const afterData = afterSnap.data() as AppointmentDoc;

    // Skip non-notifiable states or unchanged updates
    if (afterData.status === 'completed') {
      return;
    }

    if (
      beforeData &&
      beforeData.status === afterData.status &&
      beforeData.scheduledAt === afterData.scheduledAt &&
      beforeData.assignedToUid === afterData.assignedToUid
    ) {
      return;
    }

    const { coupleId, appointmentId } = event.params;
    const recipientUid = await resolveRecipientUid(
      coupleId,
      beforeData,
      afterData
    );

    if (!recipientUid) {
      logger.info('No recipient resolved for appointment notification', {
        coupleId,
        appointmentId,
        status: afterData.status,
      });
      return;
    }

    const db = getFirestore();
    const userRef = db.collection('users').doc(recipientUid);
    const userSnap = await userRef.get();

    if (!userSnap.exists) {
      logger.info('Recipient user document not found', { recipientUid });
      return;
    }

    const userProfile = userSnap.data() as UserProfileDoc;
    const pushToken = userProfile.pushToken;

    if (!isValidExpoPushToken(pushToken)) {
      logger.info('Recipient has no valid Expo push token', { recipientUid });
      return;
    }

    const discreetNotifications =
      userProfile.preferences?.discreetNotifications ?? true;
    const { title, body } = buildNotificationContent(
      beforeData,
      afterData,
      discreetNotifications
    );

    const message: ExpoPushMessage = {
      to: pushToken,
      sound: 'default',
      title,
      body,
      channelId: 'default',
      data: {
        appointmentId,
        coupleId,
        status: afterData.status,
      },
    };

    try {
      const ticket = await sendExpoPushNotification(message);

      if (ticket?.status === 'error') {
        logger.warn('Expo push ticket reported error', {
          recipientUid,
          appointmentId,
          error: ticket.details?.error ?? ticket.message,
        });

        // Clear stale push token if device is no longer registered
        if (ticket.details?.error === 'DeviceNotRegistered') {
          await userRef.update({ pushToken: null });
        }
      } else {
        logger.info('Dispatched Expo push notification', {
          recipientUid,
          appointmentId,
          discreetNotifications,
          ticketId: ticket?.id,
        });
      }
    } catch (error) {
      logger.error('Failed to send Expo push notification', {
        recipientUid,
        appointmentId,
        error,
      });
    }
  }
);
