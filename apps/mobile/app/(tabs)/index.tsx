import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertCircle,
  Calendar,
  Clock,
  Heart,
  Hourglass,
  Plus,
  Sparkles,
} from 'lucide-react-native';
import {
  COLORS,
  STRINGS,
  mapAppointmentError,
  useAppointments,
  useAuth,
  useCouple,
  type Appointment,
} from '@luvspot/shared';
import { formatScheduledDateHe } from '@/components/booking';
import {
  NextAppointmentCard,
  formatTimeFromTimestamp,
} from '@/components/dashboard';
import {
  BrandHeader,
  Button,
  Card,
  Chip,
  ScreenContainer,
} from '@/components/ui';

export default function HomeDashboardScreen() {
  const router = useRouter();
  const { userProfile } = useAuth();
  const { partnerName, isLoading: isCoupleLoading } = useCouple();
  const {
    actionRequiredAppointments,
    waitingForPartnerAppointments,
    upcomingAcceptedAppointments,
    nextAcceptedAppointment,
    isLoading: isAppointmentsLoading,
    error: appointmentsError,
    accept,
  } = useAppointments();

  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const displayName = userProfile?.displayName || 'אורח/ת';
  const connectedLabel = `${STRINGS.dashboard.connectedBadgePrefix}${
    partnerName || STRINGS.dashboard.connectedFallbackPartner
  }`;
  const isInitialLoading = isCoupleLoading && isAppointmentsLoading;

  const additionalUpcoming = upcomingAcceptedAppointments.slice(1);
  const hasAnyActiveItems =
    actionRequiredAppointments.length > 0 ||
    Boolean(nextAcceptedAppointment) ||
    waitingForPartnerAppointments.length > 0;

  const openDetails = (appointmentId: string, mode?: 'reschedule') => {
    router.push({
      pathname: '/booking/[id]',
      params: mode ? { id: appointmentId, mode } : { id: appointmentId },
    });
  };

  const handleQuickAccept = async (appointment: Appointment) => {
    setActionError(null);
    setAcceptingId(appointment.appointmentId);
    try {
      await accept(appointment.appointmentId);
    } catch (err) {
      setActionError(mapAppointmentError(err));
    } finally {
      setAcceptingId(null);
    }
  };

  return (
    <ScreenContainer>
      {/* Top Bar */}
      <View className="mb-6 flex-row items-center justify-between gap-2">
        <BrandHeader compact />
        <Chip label={connectedLabel} tone="sage" />
      </View>

      {/* Greeting */}
      <View className="mb-5">
        <Text className="text-2xl font-bold text-charcoal">
          {STRINGS.dashboard.greetingPrefix} {displayName}
        </Text>
        <Text className="mt-1 text-sm text-charcoal-muted">
          {STRINGS.brand.tagline}
        </Text>
      </View>

      {/* Error banner */}
      {actionError || appointmentsError ? (
        <View className="mb-4 flex-row items-center gap-2.5 rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3">
          <AlertCircle size={18} color={COLORS.danger} />
          <Text className="flex-1 text-xs font-medium leading-5 text-danger">
            {actionError || appointmentsError}
          </Text>
        </View>
      ) : null}

      {isInitialLoading ? (
        <Card className="mb-5 items-center gap-3 py-10">
          <ActivityIndicator size="large" color={COLORS.terracotta} />
          <Text className="text-sm text-charcoal-muted">
            {STRINGS.dashboard.loadingText}
          </Text>
        </Card>
      ) : (
        <View className="mb-5 gap-4">
          {/* Priority 1: Action Required Banners */}
          {actionRequiredAppointments.map((appointment) => {
            const isAccepting = acceptingId === appointment.appointmentId;
            const isRescheduled = appointment.status === 'rescheduled';
            const dateLabel = formatScheduledDateHe(appointment.scheduledAt);
            const timeLabel = formatTimeFromTimestamp(appointment.scheduledAt);

            return (
              <Card
                key={appointment.appointmentId}
                variant="accent"
                className="gap-3.5"
              >
                <Pressable
                  onPress={() => openDetails(appointment.appointmentId)}
                  className="gap-3"
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-2">
                      <Sparkles size={16} color={COLORS.terracotta} />
                      <Text className="text-sm font-bold text-terracotta-dark">
                        {isRescheduled
                          ? STRINGS.dashboard.rescheduledBannerTitle
                          : STRINGS.dashboard.actionRequiredTitle}
                      </Text>
                    </View>
                    <Chip
                      label={
                        isRescheduled
                          ? STRINGS.booking.statusRescheduled
                          : STRINGS.booking.statusPending
                      }
                      tone={isRescheduled ? 'amber' : 'terracotta'}
                    />
                  </View>

                  <View className="gap-1">
                    <Text className="text-lg font-bold text-charcoal">
                      {appointment.selection.title}
                    </Text>
                    <Text className="text-sm text-charcoal-muted">
                      {dateLabel} · {timeLabel} · {appointment.durationMinutes}{' '}
                      דק׳
                    </Text>
                  </View>

                  {appointment.selection.addons.length > 0 ? (
                    <View className="flex-row flex-wrap gap-1.5">
                      {appointment.selection.addons.map((addon) => (
                        <Chip key={addon} label={addon} tone="neutral" />
                      ))}
                    </View>
                  ) : null}

                  {appointment.notes ? (
                    <View className="rounded-xl bg-surface/80 px-3 py-2">
                      <Text className="text-xs leading-5 text-charcoal-muted">
                        ״{appointment.notes}״
                      </Text>
                    </View>
                  ) : null}
                </Pressable>

                <View className="flex-row gap-2.5">
                  <View className="flex-1">
                    <Button
                      label={
                        isAccepting
                          ? STRINGS.dashboard.approvingAction
                          : STRINGS.dashboard.approveAction
                      }
                      variant="secondary"
                      size="sm"
                      disabled={Boolean(acceptingId)}
                      onPress={() => void handleQuickAccept(appointment)}
                    />
                  </View>
                  <View className="flex-1">
                    <Button
                      label={STRINGS.dashboard.rescheduleAction}
                      variant="outline"
                      size="sm"
                      disabled={Boolean(acceptingId)}
                      onPress={() =>
                        openDetails(appointment.appointmentId, 'reschedule')
                      }
                    />
                  </View>
                </View>
              </Card>
            );
          })}

          {/* Priority 2: Confirmed Next Appointment Card */}
          {nextAcceptedAppointment ? (
            <NextAppointmentCard
              appointment={nextAcceptedAppointment}
              onPress={() => openDetails(nextAcceptedAppointment.appointmentId)}
            />
          ) : null}

          {/* Additional Upcoming Confirmed Appointments */}
          {additionalUpcoming.length > 0 ? (
            <View className="gap-2.5">
              <Text className="text-xs font-semibold text-charcoal-subtle">
                {STRINGS.dashboard.upcomingMoreTitle}
              </Text>
              {additionalUpcoming.map((appointment) => (
                <Pressable
                  key={appointment.appointmentId}
                  onPress={() => openDetails(appointment.appointmentId)}
                >
                  <Card className="flex-row items-center justify-between py-3.5">
                    <View className="flex-1 gap-1">
                      <Text className="text-sm font-bold text-charcoal">
                        {appointment.selection.title}
                      </Text>
                      <View className="flex-row items-center gap-3">
                        <View className="flex-row items-center gap-1">
                          <Calendar size={12} color={COLORS.charcoalSubtle} />
                          <Text className="text-xs text-charcoal-muted">
                            {formatScheduledDateHe(appointment.scheduledAt)}
                          </Text>
                        </View>
                        <View className="flex-row items-center gap-1">
                          <Clock size={12} color={COLORS.charcoalSubtle} />
                          <Text className="text-xs text-charcoal-muted">
                            {formatTimeFromTimestamp(appointment.scheduledAt)}
                          </Text>
                        </View>
                      </View>
                    </View>
                    <Chip label={STRINGS.booking.statusAccepted} tone="sage" />
                  </Card>
                </Pressable>
              ))}
            </View>
          ) : null}

          {/* Outgoing / Waiting for Partner Response */}
          {waitingForPartnerAppointments.length > 0 ? (
            <View className="gap-2.5">
              <View className="flex-row items-center gap-1.5">
                <Hourglass size={13} color={COLORS.charcoalSubtle} />
                <Text className="text-xs font-semibold text-charcoal-subtle">
                  {STRINGS.dashboard.waitingForPartnerTitle}
                </Text>
              </View>
              {waitingForPartnerAppointments.map((appointment) => (
                <Pressable
                  key={appointment.appointmentId}
                  onPress={() => openDetails(appointment.appointmentId)}
                >
                  <Card
                    variant="soft"
                    className="flex-row items-center justify-between py-3.5"
                  >
                    <View className="flex-1 gap-1">
                      <Text className="text-sm font-bold text-charcoal">
                        {appointment.selection.title}
                      </Text>
                      <Text className="text-xs text-charcoal-muted">
                        {formatScheduledDateHe(appointment.scheduledAt)} ·{' '}
                        {formatTimeFromTimestamp(appointment.scheduledAt)}
                      </Text>
                    </View>
                    <Chip
                      label={
                        appointment.status === 'rescheduled'
                          ? STRINGS.booking.statusRescheduled
                          : STRINGS.booking.statusPending
                      }
                      tone="amber"
                    />
                  </Card>
                </Pressable>
              ))}
            </View>
          ) : null}

          {/* Friendly Empty State */}
          {!hasAnyActiveItems ? (
            <Card className="items-center gap-3 py-9">
              <View className="h-14 w-14 items-center justify-center rounded-full bg-terracotta-soft">
                <Heart size={26} color={COLORS.terracotta} />
              </View>
              <Text className="text-center text-base font-semibold leading-6 text-charcoal">
                {STRINGS.dashboard.emptyState}
              </Text>
            </Card>
          ) : null}
        </View>
      )}

      {/* Primary CTA */}
      <Button
        label={STRINGS.dashboard.bookNewCta}
        size="lg"
        icon={<Plus size={20} color={COLORS.white} />}
        onPress={() => router.push('/booking/new')}
      />
    </ScreenContainer>
  );
}
