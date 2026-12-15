import { Pressable, Text, View } from 'react-native';
import { Calendar, Clock, Heart, Sparkles, Ticket } from 'lucide-react-native';
import { COLORS, STRINGS, type Appointment } from '@luvspot/shared';
import { formatScheduledDateHe } from '@/components/booking';
import { Card, Chip } from '@/components/ui';

export function formatTimeFromTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function formatCountdownHe(
  scheduledAt: number,
  now = Date.now()
): string {
  const diffMs = scheduledAt - now;
  if (diffMs <= 0) {
    return STRINGS.dashboard.countdownNow;
  }

  const diffMinutes = Math.round(diffMs / 60_000);
  if (diffMinutes < 1) {
    return STRINGS.dashboard.countdownSoon;
  }
  if (diffMinutes < 60) {
    return `בעוד ${diffMinutes} דק׳`;
  }

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours === 1) {
    return STRINGS.dashboard.countdownOneHour;
  }
  if (diffHours < 24) {
    return `בעוד ${diffHours} שעות`;
  }

  const diffDays = Math.round(diffHours / 24);
  if (diffDays === 1) {
    return STRINGS.dashboard.countdownTomorrow;
  }
  if (diffDays === 2) {
    return 'בעוד יומיים';
  }
  return `בעוד ${diffDays} ימים`;
}

interface NextAppointmentCardProps {
  appointment: Appointment;
  onPress?: () => void;
  label?: string;
}

export function NextAppointmentCard({
  appointment,
  onPress,
  label = STRINGS.dashboard.nextAppointmentLabel,
}: NextAppointmentCardProps) {
  const dateLabel = formatScheduledDateHe(appointment.scheduledAt);
  const timeLabel = formatTimeFromTimestamp(appointment.scheduledAt);
  const countdownLabel = formatCountdownHe(appointment.scheduledAt);

  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole="button">
      <Card className="gap-3.5">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <Ticket size={14} color={COLORS.sageDark} />
            <Text className="text-xs font-semibold text-charcoal-subtle">
              {label}
            </Text>
          </View>
          <Chip label={countdownLabel} tone="sage" />
        </View>

        <View className="flex-row items-center gap-3.5">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-sage-soft">
            {appointment.selection.isCustom ? (
              <Sparkles size={21} color={COLORS.sageDark} />
            ) : (
              <Heart size={21} color={COLORS.sageDark} />
            )}
          </View>
          <View className="flex-1 gap-1">
            <Text className="text-lg font-bold text-charcoal">
              {appointment.selection.title}
            </Text>
            <View className="flex-row flex-wrap items-center gap-3">
              <View className="flex-row items-center gap-1">
                <Calendar size={13} color={COLORS.charcoalSubtle} />
                <Text className="text-xs font-medium text-charcoal-muted">
                  {dateLabel}
                </Text>
              </View>
              <View className="flex-row items-center gap-1">
                <Clock size={13} color={COLORS.charcoalSubtle} />
                <Text className="text-xs font-medium text-charcoal-muted">
                  {timeLabel} · {appointment.durationMinutes} דק׳
                </Text>
              </View>
            </View>
          </View>
        </View>

        {appointment.selection.addons.length > 0 ? (
          <View className="flex-row flex-wrap gap-1.5 border-t border-dashed border-sand pt-3">
            {appointment.selection.addons.map((addon) => (
              <Chip key={addon} label={addon} tone="neutral" />
            ))}
          </View>
        ) : null}

        {appointment.notes ? (
          <View className="rounded-xl bg-surface-soft px-3 py-2">
            <Text
              numberOfLines={2}
              className="text-xs leading-5 text-charcoal-muted"
            >
              ״{appointment.notes}״
            </Text>
          </View>
        ) : null}
      </Card>
    </Pressable>
  );
}
