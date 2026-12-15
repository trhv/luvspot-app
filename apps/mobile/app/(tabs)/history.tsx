import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertCircle,
  Calendar,
  CalendarCheck2,
  Clock,
  Heart,
} from 'lucide-react-native';
import { COLORS, STRINGS, useAppointments } from '@luvspot/shared';
import { formatScheduledDateHe } from '@/components/booking';
import { formatTimeFromTimestamp } from '@/components/dashboard';
import { Card, Chip, ScreenContainer } from '@/components/ui';

export default function HistoryScreen() {
  const router = useRouter();
  const { completedAppointments, isLoading, error } = useAppointments();

  return (
    <ScreenContainer>
      <View className="mb-6">
        <Text className="text-2xl font-bold text-charcoal">
          {STRINGS.history.title}
        </Text>
        <Text className="mt-1 text-sm text-charcoal-muted">
          {STRINGS.history.subtitle}
        </Text>
      </View>

      {error ? (
        <View className="mb-4 flex-row items-center gap-2.5 rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3">
          <AlertCircle size={18} color={COLORS.danger} />
          <Text className="flex-1 text-xs font-medium leading-5 text-danger">
            {error}
          </Text>
        </View>
      ) : null}

      {isLoading ? (
        <Card className="items-center gap-3 py-10">
          <ActivityIndicator size="large" color={COLORS.terracotta} />
          <Text className="text-sm text-charcoal-muted">
            {STRINGS.history.loadingText}
          </Text>
        </Card>
      ) : completedAppointments.length === 0 ? (
        <Card className="items-center gap-3 py-10">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-sage-soft">
            <CalendarCheck2 size={26} color={COLORS.sageDark} />
          </View>
          <Text className="text-center text-base font-semibold leading-6 text-charcoal">
            {STRINGS.history.emptyState}
          </Text>
        </Card>
      ) : (
        <View className="gap-3.5">
          {completedAppointments.map((appointment) => (
            <Pressable
              key={appointment.appointmentId}
              onPress={() =>
                router.push({
                  pathname: '/booking/[id]',
                  params: { id: appointment.appointmentId },
                })
              }
            >
              <Card className="gap-3">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-sage-soft">
                      <Heart size={16} color={COLORS.sageDark} />
                    </View>
                    <View>
                      <Text className="text-base font-bold text-charcoal">
                        {appointment.selection.title}
                      </Text>
                      <View className="mt-0.5 flex-row items-center gap-3">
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
                  </View>

                  <Chip label={STRINGS.history.completedBadge} tone="sage" />
                </View>

                {appointment.selection.addons.length > 0 ? (
                  <View className="flex-row flex-wrap gap-1.5 border-t border-sand pt-2.5">
                    {appointment.selection.addons.map((addon) => (
                      <Chip key={addon} label={addon} tone="neutral" />
                    ))}
                  </View>
                ) : null}
              </Card>
            </Pressable>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
