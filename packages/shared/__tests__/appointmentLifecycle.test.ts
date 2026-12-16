import { describe, expect, it } from 'vitest';
import { categorizeAppointments } from '../hooks/useAppointments';
import type { Appointment } from '../types/models';

const BASE_NOW = new Date('2026-12-16T18:00:00Z').getTime();
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

function makeAppointment(overrides: Partial<Appointment> = {}): Appointment {
  return {
    appointmentId: 'a-1',
    createdByUid: 'partner-1',
    assignedToUid: 'partner-2',
    scheduledAt: BASE_NOW + 3 * HOUR,
    durationMinutes: 30,
    status: 'pending',
    selection: {
      categoryId: 'vibes',
      title: 'סלואו ורומנטי',
      isCustom: false,
      addons: ['תאורה עמומה / נרות'],
    },
    notes: null,
    proposedNewTime: null,
    createdAt: BASE_NOW - HOUR,
    updatedAt: BASE_NOW - HOUR,
    ...overrides,
  };
}

describe('categorizeAppointments (dashboard & history lifecycle)', () => {
  it('separates action-required, waiting-for-partner, upcoming accepted, and completed appointments with proper sorting', () => {
    const items: Appointment[] = [
      // Pending assigned to partner-2 -> action required for partner-2
      makeAppointment({
        appointmentId: 'pending-later',
        assignedToUid: 'partner-2',
        scheduledAt: BASE_NOW + 6 * HOUR,
        status: 'pending',
      }),
      makeAppointment({
        appointmentId: 'rescheduled-sooner',
        createdByUid: 'partner-2',
        assignedToUid: 'partner-2',
        scheduledAt: BASE_NOW + 2 * HOUR,
        status: 'rescheduled',
      }),
      // Pending assigned to partner-1 -> waiting for partner when viewed by partner-2
      makeAppointment({
        appointmentId: 'outgoing-pending',
        createdByUid: 'partner-2',
        assignedToUid: 'partner-1',
        scheduledAt: BASE_NOW + 5 * HOUR,
        status: 'pending',
      }),
      // Accepted future appointments (sorted soonest first)
      makeAppointment({
        appointmentId: 'accepted-later',
        status: 'accepted',
        scheduledAt: BASE_NOW + 24 * HOUR,
      }),
      makeAppointment({
        appointmentId: 'accepted-soonest',
        status: 'accepted',
        scheduledAt: BASE_NOW + 1 * HOUR,
      }),
      // Accepted currently in progress (started 10m ago, 30m duration -> still upcoming)
      makeAppointment({
        appointmentId: 'accepted-ongoing',
        status: 'accepted',
        scheduledAt: BASE_NOW - 10 * MINUTE,
        durationMinutes: 30,
      }),
      // Accepted whose end time already passed -> moves to completed history
      makeAppointment({
        appointmentId: 'accepted-past',
        status: 'accepted',
        scheduledAt: BASE_NOW - 45 * MINUTE,
        durationMinutes: 30,
      }),
      // Explicitly completed older appointment -> history sorted newest first
      makeAppointment({
        appointmentId: 'completed-older',
        status: 'completed',
        scheduledAt: BASE_NOW - 48 * HOUR,
      }),
      // Declined -> excluded from all active and completed lists
      makeAppointment({
        appointmentId: 'declined-1',
        status: 'declined',
        scheduledAt: BASE_NOW + 4 * HOUR,
      }),
    ];

    const grouped = categorizeAppointments(items, 'partner-2', BASE_NOW);

    expect(grouped.actionRequiredAppointments.map((a) => a.appointmentId)).toEqual([
      'rescheduled-sooner',
      'pending-later',
    ]);
    expect(
      grouped.waitingForPartnerAppointments.map((a) => a.appointmentId)
    ).toEqual(['outgoing-pending']);
    expect(
      grouped.upcomingAcceptedAppointments.map((a) => a.appointmentId)
    ).toEqual(['accepted-ongoing', 'accepted-soonest', 'accepted-later']);
    expect(grouped.nextAcceptedAppointment?.appointmentId).toBe(
      'accepted-ongoing'
    );
    expect(grouped.completedAppointments.map((a) => a.appointmentId)).toEqual([
      'accepted-past',
      'completed-older',
    ]);
  });

  it('models a full two-partner negotiation lifecycle (create -> reschedule -> accept -> complete)', () => {
    // Step 1: Partner 1 creates a spot assigned to Partner 2
    let appt = makeAppointment({
      appointmentId: 'negotiation-1',
      createdByUid: 'partner-1',
      assignedToUid: 'partner-2',
      scheduledAt: BASE_NOW + 3 * HOUR,
      status: 'pending',
    });

    expect(
      categorizeAppointments([appt], 'partner-1', BASE_NOW)
        .waitingForPartnerAppointments
    ).toHaveLength(1);
    expect(
      categorizeAppointments([appt], 'partner-2', BASE_NOW)
        .actionRequiredAppointments
    ).toHaveLength(1);

    // Step 2: Partner 2 proposes a new time -> assignedToUid swaps to Partner 1
    appt = {
      ...appt,
      status: 'rescheduled',
      scheduledAt: BASE_NOW + 5 * HOUR,
      proposedNewTime: BASE_NOW + 5 * HOUR,
      assignedToUid: 'partner-1',
      updatedByUid: 'partner-2',
    };

    expect(
      categorizeAppointments([appt], 'partner-1', BASE_NOW)
        .actionRequiredAppointments
    ).toHaveLength(1);
    expect(
      categorizeAppointments([appt], 'partner-2', BASE_NOW)
        .waitingForPartnerAppointments
    ).toHaveLength(1);

    // Step 3: Partner 1 accepts -> shows as next confirmed spot for both partners
    appt = {
      ...appt,
      status: 'accepted',
      proposedNewTime: null,
      updatedByUid: 'partner-1',
    };

    expect(
      categorizeAppointments([appt], 'partner-1', BASE_NOW)
        .nextAcceptedAppointment?.appointmentId
    ).toBe('negotiation-1');
    expect(
      categorizeAppointments([appt], 'partner-2', BASE_NOW)
        .nextAcceptedAppointment?.appointmentId
    ).toBe('negotiation-1');

    // Step 4: After scheduledAt + durationMinutes passes -> automatically moves to History
    const afterEnd = appt.scheduledAt + appt.durationMinutes * MINUTE;
    const p1After = categorizeAppointments([appt], 'partner-1', afterEnd);
    expect(p1After.nextAcceptedAppointment).toBeNull();
    expect(p1After.completedAppointments.map((a) => a.appointmentId)).toEqual([
      'negotiation-1',
    ]);
  });
});
