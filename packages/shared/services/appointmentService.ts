import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  Appointment,
  AppointmentSelection,
  AppointmentStatus,
} from '../types/models';
import { getFirebaseDb } from './firebase';

const COUPLES_COLLECTION = 'couples';
const APPOINTMENTS_SUBCOLLECTION = 'appointments';

export const MAX_APPOINTMENT_NOTES_LENGTH = 200;
export const DEFAULT_APPOINTMENT_DURATION_MINUTES = 30;

export interface CreateAppointmentInput {
  coupleId: string;
  createdByUid: string;
  assignedToUid: string;
  scheduledAt: number;
  durationMinutes?: number;
  selection: AppointmentSelection;
  notes?: string | null;
}

export interface RescheduleAppointmentInput {
  newScheduledAt: number;
  nextAssignedToUid: string;
  updatedByUid?: string;
}

function getAppointmentsCollectionRef(coupleId: string) {
  const db = getFirebaseDb();
  return collection(db, COUPLES_COLLECTION, coupleId, APPOINTMENTS_SUBCOLLECTION);
}

function getAppointmentDocRef(coupleId: string, appointmentId: string) {
  const db = getFirebaseDb();
  return doc(
    db,
    COUPLES_COLLECTION,
    coupleId,
    APPOINTMENTS_SUBCOLLECTION,
    appointmentId
  );
}

function sanitizeNotes(notes?: string | null): string | null {
  if (!notes) return null;
  const trimmed = notes.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, MAX_APPOINTMENT_NOTES_LENGTH);
}

function sanitizeSelection(selection: AppointmentSelection): AppointmentSelection {
  const title = selection.title.trim();
  if (!title) {
    throw new Error('יש לבחור או להזין תוכן לתור.');
  }

  return {
    categoryId: selection.categoryId.trim() || 'custom',
    title,
    isCustom: Boolean(selection.isCustom),
    addons: Array.from(
      new Set(selection.addons.map((addon) => addon.trim()).filter(Boolean))
    ),
  };
}

/**
 * Creates a new appointment document under couples/{coupleId}/appointments/{appointmentId}.
 */
export async function createAppointment(
  input: CreateAppointmentInput
): Promise<Appointment> {
  if (!input.coupleId) {
    throw new Error('לא נמצא חדר זוגי פעיל ליצירת תור.');
  }
  if (!input.createdByUid || !input.assignedToUid) {
    throw new Error('נדרש בן/בת זוג מחוברים כדי לשלוח הזמנה לתור.');
  }
  if (!Number.isFinite(input.scheduledAt)) {
    throw new Error('התאריך או השעה שנבחרו אינם תקינים.');
  }

  const selection = sanitizeSelection(input.selection);
  const appointmentsRef = getAppointmentsCollectionRef(input.coupleId);
  const appointmentRef = doc(appointmentsRef);
  const now = Date.now();

  const appointment: Appointment = {
    appointmentId: appointmentRef.id,
    createdByUid: input.createdByUid,
    assignedToUid: input.assignedToUid,
    scheduledAt: input.scheduledAt,
    durationMinutes:
      input.durationMinutes ?? DEFAULT_APPOINTMENT_DURATION_MINUTES,
    status: 'pending',
    selection,
    notes: sanitizeNotes(input.notes),
    proposedNewTime: null,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(appointmentRef, appointment);
  return appointment;
}

export async function getAppointment(
  coupleId: string,
  appointmentId: string
): Promise<Appointment | null> {
  const snapshot = await getDoc(getAppointmentDocRef(coupleId, appointmentId));
  if (!snapshot.exists()) {
    return null;
  }

  return {
    ...(snapshot.data() as Appointment),
    appointmentId: snapshot.id,
  };
}

export function subscribeToAppointments(
  coupleId: string,
  onAppointments: (appointments: Appointment[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const appointmentsQuery = query(
    getAppointmentsCollectionRef(coupleId),
    orderBy('scheduledAt', 'asc')
  );

  return onSnapshot(
    appointmentsQuery,
    (snapshot) => {
      const items: Appointment[] = snapshot.docs.map((docSnap) => ({
        ...(docSnap.data() as Appointment),
        appointmentId: docSnap.id,
      }));
      onAppointments(items);
    },
    (error) => {
      onError?.(error);
    }
  );
}

export function subscribeToAppointment(
  coupleId: string,
  appointmentId: string,
  onAppointment: (appointment: Appointment | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const appointmentRef = getAppointmentDocRef(coupleId, appointmentId);

  return onSnapshot(
    appointmentRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onAppointment(null);
        return;
      }
      onAppointment({
        ...(snapshot.data() as Appointment),
        appointmentId: snapshot.id,
      });
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function updateAppointmentStatus(
  coupleId: string,
  appointmentId: string,
  status: AppointmentStatus,
  updatedByUid?: string
): Promise<void> {
  await updateDoc(getAppointmentDocRef(coupleId, appointmentId), {
    status,
    ...(updatedByUid ? { updatedByUid } : {}),
    updatedAt: Date.now(),
  });
}

export async function acceptAppointment(
  coupleId: string,
  appointmentId: string,
  updatedByUid?: string
): Promise<void> {
  await updateDoc(getAppointmentDocRef(coupleId, appointmentId), {
    status: 'accepted',
    proposedNewTime: null,
    ...(updatedByUid ? { updatedByUid } : {}),
    updatedAt: Date.now(),
  });
}

export async function declineAppointment(
  coupleId: string,
  appointmentId: string,
  updatedByUid?: string
): Promise<void> {
  await updateAppointmentStatus(coupleId, appointmentId, 'declined', updatedByUid);
}

export async function rescheduleAppointment(
  coupleId: string,
  appointmentId: string,
  input: RescheduleAppointmentInput
): Promise<void> {
  if (!Number.isFinite(input.newScheduledAt)) {
    throw new Error('השעה החדשה שנבחרה אינה תקינה.');
  }

  await updateDoc(getAppointmentDocRef(coupleId, appointmentId), {
    scheduledAt: input.newScheduledAt,
    proposedNewTime: input.newScheduledAt,
    assignedToUid: input.nextAssignedToUid,
    status: 'rescheduled',
    ...(input.updatedByUid ? { updatedByUid: input.updatedByUid } : {}),
    updatedAt: Date.now(),
  });
}

export function mapAppointmentError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'permission-denied':
      return 'אין הרשאה לבצע פעולה זו בחדר הזוגי. בדקו שהחיבור הזוגי פעיל.';
    case 'unavailable':
      return 'אין חיבור לרשת כרגע. בדקו את האינטרנט ונסו שוב.';
    case 'not-found':
      return 'התור המבוקש לא נמצא.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'אירעה שגיאה בשמירת התור. נסו שוב.';
  }
}
