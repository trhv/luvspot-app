import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import {
  handleAppointmentWritten,
  type AppointmentDoc,
} from './notifications.js';

if (getApps().length === 0) {
  initializeApp();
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
    const { coupleId, appointmentId } = event.params;

    await handleAppointmentWritten({
      db: getFirestore(),
      coupleId,
      appointmentId,
      beforeData,
      afterData,
    });
  }
);
