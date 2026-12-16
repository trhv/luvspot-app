import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertCircle,
  Calendar,
  Check,
  Clock,
  Heart,
  Send,
  Sparkles,
  User,
  XCircle,
} from 'lucide-react-native';
import {
  COLORS,
  SEED_CATALOG,
  STRINGS,
  acceptAppointment,
  declineAppointment,
  mapAppointmentError,
  rescheduleAppointment,
  useAppointment,
  useAuth,
  useCouple,
  type AppointmentStatus,
} from '@luvspot/shared';
import {
  DateSlotPicker,
  combineDateAndTime,
  formatScheduledDateHe,
  formatTimeValue,
  type TimeValue,
} from '@/components/booking';
import {
  formatCountdownHe,
  formatTimeFromTimestamp,
} from '@/components/dashboard';
import { Button, Card, Chip, ScreenContainer } from '@/components/ui';

type BusyAction = 'accept' | 'reschedule' | 'decline' | null;

function getStatusBadge(
  status: AppointmentStatus,
  isPastAccepted: boolean
): { label: string; tone: 'neutral' | 'terracotta' | 'sage' | 'amber' } {
  if (status === 'completed' || isPastAccepted) {
    return { label: STRINGS.booking.statusCompleted, tone: 'neutral' };
  }
  switch (status) {
    case 'accepted':
      return { label: STRINGS.booking.statusAccepted, tone: 'sage' };
    case 'rescheduled':
      return { label: STRINGS.booking.statusRescheduled, tone: 'amber' };
    case 'declined':
      return { label: STRINGS.booking.statusDeclined, tone: 'neutral' };
    case 'pending':
    default:
      return { label: STRINGS.booking.statusPending, tone: 'terracotta' };
  }
}

export default function BookingDetailsScreen() {
  const router = useRouter();
  const { id, mode } = useLocalSearchParams<{ id?: string; mode?: string }>();
  const { userProfile } = useAuth();
  const { partnerUid, partnerName } = useCouple();
  const { appointment, isLoading, error } = useAppointment(id);

  const [isRescheduleMode, setIsRescheduleMode] = useState(
    mode === 'reschedule'
  );
  const [proposedDate, setProposedDate] = useState<Date>(() => new Date());
  const [proposedTime, setProposedTime] = useState<TimeValue>({
    hours: 22,
    minutes: 0,
  });
  const [hasInitializedPicker, setHasInitializedPicker] = useState(false);

  const [busyAction, setBusyAction] = useState<BusyAction>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Sync reschedule picker defaults to the appointment's current scheduled time
  useEffect(() => {
    if (!appointment || hasInitializedPicker) return;
    const base = new Date(appointment.scheduledAt);
    setProposedDate(
      new Date(base.getFullYear(), base.getMonth(), base.getDate())
    );
    setProposedTime({
      hours: base.getHours(),
      minutes: base.getMinutes(),
    });
    setHasInitializedPicker(true);
  }, [appointment, hasInitializedPicker]);

  const coupleId = userProfile?.coupleId ?? null;
  const currentUid = userProfile?.uid ?? null;

  const catalogMatch = useMemo(() => {
    if (!appointment || appointment.selection.isCustom) return null;
    return (
      SEED_CATALOG.find(
        (item) => item.titleHe === appointment.selection.title
      ) ?? null
    );
  }, [appointment]);

  const navigateBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  if (isLoading) {
    return (
      <ScreenContainer edges={['bottom', 'left', 'right']}>
        <Card className="items-center gap-3 py-12">
          <ActivityIndicator size="large" color={COLORS.terracotta} />
          <Text className="text-sm text-charcoal-muted">
            {STRINGS.dashboard.loadingText}
          </Text>
        </Card>
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer edges={['bottom', 'left', 'right']}>
        <Card className="items-center gap-4 py-10">
          <AlertCircle size={28} color={COLORS.danger} />
          <Text className="text-center text-sm font-medium text-danger">
            {error}
          </Text>
          <Button
            label={STRINGS.booking.backToDashboard}
            variant="outline"
            onPress={navigateBack}
          />
        </Card>
      </ScreenContainer>
    );
  }

  if (!appointment) {
    return (
      <ScreenContainer edges={['bottom', 'left', 'right']}>
        <Card className="items-center gap-3 py-10">
          <Text className="text-lg font-bold text-charcoal">
            {STRINGS.booking.notFoundTitle}
          </Text>
          <Text className="text-center text-sm text-charcoal-muted">
            {STRINGS.booking.notFoundBody}
          </Text>
          <View className="mt-2 w-full">
            <Button
              label={STRINGS.booking.backToDashboard}
              variant="outline"
              onPress={navigateBack}
            />
          </View>
        </Card>
      </ScreenContainer>
    );
  }

  const endTime =
    appointment.scheduledAt + appointment.durationMinutes * 60 * 1000;
  const isPastAccepted =
    appointment.status === 'accepted' && endTime <= Date.now();
  const isClosed =
    appointment.status === 'declined' ||
    appointment.status === 'completed' ||
    isPastAccepted;

  const isActionableByMe =
    Boolean(currentUid) &&
    (appointment.status === 'pending' ||
      appointment.status === 'rescheduled') &&
    appointment.assignedToUid === currentUid;

  const isWaitingForPartner =
    Boolean(currentUid) &&
    (appointment.status === 'pending' ||
      appointment.status === 'rescheduled') &&
    appointment.assignedToUid !== currentUid;

  const isCreatedByMe = Boolean(currentUid) && appointment.createdByUid === currentUid;
  const creatorLabel = isCreatedByMe
    ? STRINGS.booking.createdByYou
    : `${STRINGS.booking.createdByPartnerPrefix} ${
        partnerName || STRINGS.dashboard.connectedFallbackPartner
      }`;

  const statusBadge = getStatusBadge(appointment.status, isPastAccepted);
  const dateLabel = formatScheduledDateHe(appointment.scheduledAt);
  const timeLabel = formatTimeFromTimestamp(appointment.scheduledAt);
  const proposedTimestamp = combineDateAndTime(proposedDate, proposedTime);

  const resolveOtherPartnerUid = (): string | null => {
    if (partnerUid && partnerUid !== currentUid) {
      return partnerUid;
    }
    if (appointment.createdByUid !== currentUid) {
      return appointment.createdByUid;
    }
    if (appointment.assignedToUid !== currentUid) {
      return appointment.assignedToUid;
    }
    return null;
  };

  const handleAccept = async () => {
    if (!coupleId) return;
    setActionError(null);
    setBusyAction('accept');
    try {
      await acceptAppointment(
        coupleId,
        appointment.appointmentId,
        currentUid ?? undefined
      );
      navigateBack();
    } catch (err) {
      setActionError(mapAppointmentError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmitReschedule = async () => {
    if (!coupleId) return;
    setActionError(null);

    if (proposedTimestamp <= Date.now()) {
      setActionError(STRINGS.booking.pastTimeWarning);
      return;
    }

    const nextAssignedToUid = resolveOtherPartnerUid();
    if (!nextAssignedToUid) {
      setActionError(STRINGS.booking.partnerNotReadyError);
      return;
    }

    setBusyAction('reschedule');
    try {
      await rescheduleAppointment(coupleId, appointment.appointmentId, {
        newScheduledAt: proposedTimestamp,
        nextAssignedToUid,
        updatedByUid: currentUid ?? undefined,
      });
      setIsRescheduleMode(false);
      navigateBack();
    } catch (err) {
      setActionError(mapAppointmentError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const performDecline = async () => {
    if (!coupleId) return;
    setActionError(null);
    setBusyAction('decline');
    try {
      await declineAppointment(
        coupleId,
        appointment.appointmentId,
        currentUid ?? undefined
      );
      navigateBack();
    } catch (err) {
      setActionError(mapAppointmentError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleCancelPress = () => {
    if (Platform.OS === 'web') {
      const confirmed =
        typeof window !== 'undefined'
          ? window.confirm(STRINGS.booking.cancelConfirmBody)
          : true;
      if (confirmed) {
        void performDecline();
      }
      return;
    }

    Alert.alert(
      STRINGS.booking.cancelConfirmTitle,
      STRINGS.booking.cancelConfirmBody,
      [
        { text: STRINGS.settings.cancelAction, style: 'cancel' },
        {
          text: STRINGS.booking.cancelButton,
          style: 'destructive',
          onPress: () => void performDecline(),
        },
      ]
    );
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']}>
      {actionError ? (
        <View className="mb-4 flex-row items-center gap-2.5 rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3">
          <AlertCircle size={18} color={COLORS.danger} />
          <Text className="flex-1 text-xs font-medium leading-5 text-danger">
            {actionError}
          </Text>
        </View>
      ) : null}

      {/* Full Appointment Ticket Card */}
      <Card className="mb-5 gap-4">
        <View className="flex-row items-center justify-between">
          <Chip label={statusBadge.label} tone={statusBadge.tone} />
          {!isClosed ? (
            <Chip
              label={formatCountdownHe(appointment.scheduledAt)}
              tone="neutral"
            />
          ) : null}
        </View>

        <View className="flex-row items-center gap-3.5">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-terracotta-soft">
            {appointment.selection.isCustom ? (
              <Sparkles size={22} color={COLORS.terracotta} />
            ) : (
              <Heart size={22} color={COLORS.terracotta} />
            )}
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-xl font-bold text-charcoal">
              {appointment.selection.title}
            </Text>
            {catalogMatch ? (
              <Text className="text-xs leading-4 text-charcoal-muted">
                {catalogMatch.descriptionHe}
              </Text>
            ) : null}
          </View>
        </View>

        <View className="flex-row items-center gap-1.5">
          <User size={13} color={COLORS.charcoalSubtle} />
          <Text className="text-xs text-charcoal-subtle">{creatorLabel}</Text>
        </View>

        <View className="flex-row flex-wrap gap-4 rounded-2xl bg-surface-soft px-4 py-3">
          <View className="flex-row items-center gap-1.5">
            <Calendar size={15} color={COLORS.terracotta} />
            <Text className="text-sm font-semibold text-charcoal">
              {dateLabel}
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <Clock size={15} color={COLORS.terracotta} />
            <Text className="text-sm font-semibold text-charcoal">
              {timeLabel} ({appointment.durationMinutes} דק׳)
            </Text>
          </View>
        </View>

        {appointment.selection.addons.length > 0 ? (
          <View className="gap-2">
            <Text className="text-xs font-semibold text-charcoal-subtle">
              {STRINGS.booking.addonsHeading}
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {appointment.selection.addons.map((addon) => (
                <Chip key={addon} label={addon} tone="neutral" />
              ))}
            </View>
          </View>
        ) : null}

        {appointment.notes ? (
          <View className="gap-1.5 border-t border-dashed border-sand pt-3">
            <Text className="text-xs font-semibold text-charcoal-subtle">
              {STRINGS.booking.notesHeading}
            </Text>
            <View className="rounded-xl bg-surface-soft px-3.5 py-2.5">
              <Text className="text-sm leading-5 text-charcoal">
                ״{appointment.notes}״
              </Text>
            </View>
          </View>
        ) : null}
      </Card>

      {/* Status info banner for non-actionable states */}
      {isWaitingForPartner && !isRescheduleMode ? (
        <Card variant="soft" className="mb-5 py-3.5">
          <Text className="text-center text-xs font-medium leading-5 text-charcoal-muted">
            {STRINGS.booking.waitingForPartnerHint}
          </Text>
        </Card>
      ) : null}

      {appointment.status === 'accepted' && !isPastAccepted && !isRescheduleMode ? (
        <Card variant="sage" className="mb-5 py-3.5">
          <Text className="text-center text-xs font-semibold leading-5 text-sage-dark">
            {STRINGS.booking.acceptedHint}
          </Text>
        </Card>
      ) : null}

      {appointment.status === 'declined' ? (
        <Card variant="soft" className="mb-5 py-3.5">
          <Text className="text-center text-xs font-medium leading-5 text-charcoal-muted">
            {STRINGS.booking.declinedHint}
          </Text>
        </Card>
      ) : null}

      {appointment.status === 'completed' || isPastAccepted ? (
        <Card variant="soft" className="mb-5 py-3.5">
          <Text className="text-center text-xs font-medium leading-5 text-charcoal-muted">
            {STRINGS.booking.completedHint}
          </Text>
        </Card>
      ) : null}

      {/* Reschedule Picker Panel */}
      {!isClosed && isRescheduleMode ? (
        <View className="mb-5 gap-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-bold text-charcoal">
              {STRINGS.booking.rescheduleSectionTitle}
            </Text>
            <Chip
              label={`${formatScheduledDateHe(proposedTimestamp)} · ${formatTimeValue(proposedTime)}`}
              tone="terracotta"
            />
          </View>

          <DateSlotPicker
            selectedDate={proposedDate}
            selectedTime={proposedTime}
            onSelectDate={(date) => {
              setProposedDate(date);
              setActionError(null);
            }}
            onSelectTime={(time) => {
              setProposedTime(time);
              setActionError(null);
            }}
          />

          <View className="gap-2.5">
            <Button
              label={
                busyAction === 'reschedule'
                  ? STRINGS.booking.sendingNewTimeButton
                  : STRINGS.booking.sendNewTimeButton
              }
              size="lg"
              disabled={Boolean(busyAction)}
              icon={
                busyAction === 'reschedule' ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Send size={16} color={COLORS.white} />
                )
              }
              onPress={() => void handleSubmitReschedule()}
            />
            <Button
              label={STRINGS.booking.cancelRescheduleButton}
              variant="ghost"
              disabled={Boolean(busyAction)}
              onPress={() => {
                setIsRescheduleMode(false);
                setActionError(null);
              }}
            />
          </View>
        </View>
      ) : null}

      {/* Primary Action Buttons */}
      {!isClosed && !isRescheduleMode ? (
        <View className="gap-3">
          {isActionableByMe ? (
            <Button
              label={
                busyAction === 'accept'
                  ? STRINGS.booking.acceptingButton
                  : STRINGS.booking.acceptButton
              }
              variant="secondary"
              size="lg"
              disabled={Boolean(busyAction)}
              icon={
                busyAction === 'accept' ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Check size={18} color={COLORS.white} />
                )
              }
              onPress={() => void handleAccept()}
            />
          ) : null}

          <Button
            label={STRINGS.booking.proposeNewTimeButton}
            variant="outline"
            size="lg"
            disabled={Boolean(busyAction)}
            icon={<Clock size={18} color={COLORS.terracotta} />}
            onPress={() => {
              setActionError(null);
              setIsRescheduleMode(true);
            }}
          />

          <Button
            label={
              busyAction === 'decline'
                ? STRINGS.booking.cancellingButton
                : STRINGS.booking.cancelButton
            }
            variant="danger"
            disabled={Boolean(busyAction)}
            icon={<XCircle size={17} color={COLORS.danger} />}
            onPress={handleCancelPress}
          />
        </View>
      ) : null}
    </ScreenContainer>
  );
}
