import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Appointment } from '../types/models';
import {
  acceptAppointment,
  declineAppointment,
  mapAppointmentError,
  rescheduleAppointment,
  subscribeToAppointment,
  subscribeToAppointments,
} from '../services/appointmentService';
import { useAuth } from './useAuth';

export interface UseAppointmentsResult {
  appointments: Appointment[];
  /** Appointments awaiting the current user's action (pending or rescheduled assigned to them). */
  actionRequiredAppointments: Appointment[];
  /** Pending/rescheduled appointments waiting on the partner's response. */
  waitingForPartnerAppointments: Appointment[];
  /** Confirmed future appointments sorted soonest first. */
  upcomingAcceptedAppointments: Appointment[];
  /** Next confirmed appointment (soonest future accepted appointment). */
  nextAcceptedAppointment: Appointment | null;
  /** Completed appointments (explicitly completed or accepted appointments whose time has passed), newest first. */
  completedAppointments: Appointment[];
  isLoading: boolean;
  error: string | null;
  accept: (appointmentId: string) => Promise<void>;
  decline: (appointmentId: string) => Promise<void>;
  reschedule: (
    appointmentId: string,
    newScheduledAt: number,
    nextAssignedToUid: string
  ) => Promise<void>;
}

export interface UseAppointmentResult {
  appointment: Appointment | null;
  isLoading: boolean;
  error: string | null;
}

export interface CategorizedAppointments {
  actionRequiredAppointments: Appointment[];
  waitingForPartnerAppointments: Appointment[];
  upcomingAcceptedAppointments: Appointment[];
  nextAcceptedAppointment: Appointment | null;
  completedAppointments: Appointment[];
}

export function getAppointmentEndTime(appointment: Appointment): number {
  return appointment.scheduledAt + appointment.durationMinutes * 60 * 1000;
}

export function categorizeAppointments(
  appointments: Appointment[],
  currentUid: string | null,
  now = Date.now()
): CategorizedAppointments {
  const actionRequired: Appointment[] = [];
  const waitingForPartner: Appointment[] = [];
  const upcomingAccepted: Appointment[] = [];
  const completed: Appointment[] = [];

  for (const item of appointments) {
    const endTime = getAppointmentEndTime(item);

    if (item.status === 'completed') {
      completed.push(item);
      continue;
    }

    if (item.status === 'declined') {
      continue;
    }

    if (item.status === 'accepted') {
      if (endTime <= now) {
        completed.push(item);
      } else {
        upcomingAccepted.push(item);
      }
      continue;
    }

    // status is 'pending' or 'rescheduled'
    const needsMyAction =
      Boolean(currentUid) && item.assignedToUid === currentUid;

    if (needsMyAction) {
      actionRequired.push(item);
    } else {
      waitingForPartner.push(item);
    }
  }

  actionRequired.sort((a, b) => a.scheduledAt - b.scheduledAt);
  waitingForPartner.sort((a, b) => a.scheduledAt - b.scheduledAt);
  upcomingAccepted.sort((a, b) => a.scheduledAt - b.scheduledAt);
  completed.sort((a, b) => b.scheduledAt - a.scheduledAt);

  return {
    actionRequiredAppointments: actionRequired,
    waitingForPartnerAppointments: waitingForPartner,
    upcomingAcceptedAppointments: upcomingAccepted,
    nextAcceptedAppointment: upcomingAccepted[0] ?? null,
    completedAppointments: completed,
  };
}

export function useAppointments(): UseAppointmentsResult {
  const { userProfile, isConfigured } = useAuth();
  const coupleId = userProfile?.coupleId ?? null;
  const currentUid = userProfile?.uid ?? null;

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(
    Boolean(coupleId && isConfigured)
  );
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());

  // Refresh time-based groupings & countdowns every 60 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!coupleId || !isConfigured) {
      setAppointments([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    const unsubscribe = subscribeToAppointments(
      coupleId,
      (items) => {
        setAppointments(items);
        setNow(Date.now());
        setIsLoading(false);
      },
      (err) => {
        setError(mapAppointmentError(err));
        setIsLoading(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [coupleId, isConfigured]);

  const {
    actionRequiredAppointments,
    waitingForPartnerAppointments,
    upcomingAcceptedAppointments,
    nextAcceptedAppointment,
    completedAppointments,
  } = useMemo(
    () => categorizeAppointments(appointments, currentUid, now),
    [appointments, currentUid, now]
  );

  const accept = useCallback(
    async (appointmentId: string) => {
      if (!coupleId) {
        throw new Error('לא נמצא חדר זוגי פעיל.');
      }
      await acceptAppointment(coupleId, appointmentId, currentUid ?? undefined);
    },
    [coupleId, currentUid]
  );

  const decline = useCallback(
    async (appointmentId: string) => {
      if (!coupleId) {
        throw new Error('לא נמצא חדר זוגי פעיל.');
      }
      await declineAppointment(coupleId, appointmentId, currentUid ?? undefined);
    },
    [coupleId, currentUid]
  );

  const reschedule = useCallback(
    async (
      appointmentId: string,
      newScheduledAt: number,
      nextAssignedToUid: string
    ) => {
      if (!coupleId) {
        throw new Error('לא נמצא חדר זוגי פעיל.');
      }
      await rescheduleAppointment(coupleId, appointmentId, {
        newScheduledAt,
        nextAssignedToUid,
        updatedByUid: currentUid ?? undefined,
      });
    },
    [coupleId, currentUid]
  );

  return {
    appointments,
    actionRequiredAppointments,
    waitingForPartnerAppointments,
    upcomingAcceptedAppointments,
    nextAcceptedAppointment,
    completedAppointments,
    isLoading,
    error,
    accept,
    decline,
    reschedule,
  };
}

export function useAppointment(
  appointmentId: string | undefined
): UseAppointmentResult {
  const { userProfile, isConfigured } = useAuth();
  const coupleId = userProfile?.coupleId ?? null;

  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(
    Boolean(coupleId && appointmentId && isConfigured)
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!coupleId || !appointmentId || !isConfigured) {
      setAppointment(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    const unsubscribe = subscribeToAppointment(
      coupleId,
      appointmentId,
      (item) => {
        setAppointment(item);
        setIsLoading(false);
      },
      (err) => {
        setError(mapAppointmentError(err));
        setIsLoading(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [coupleId, appointmentId, isConfigured]);

  return { appointment, isLoading, error };
}
