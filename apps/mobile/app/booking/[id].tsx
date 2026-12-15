import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Calendar, Clock, Heart } from 'lucide-react-native';
import { COLORS, STRINGS } from '@luvspot/shared';
import { Button, Card, Chip, ScreenContainer } from '@/components/ui';

export default function BookingDetailsScreen() {
  const router = useRouter();
  const { id, mode } = useLocalSearchParams<{ id?: string; mode?: string }>();

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']}>
      <Card className="mb-5 gap-4">
        <View className="flex-row items-center justify-between">
          <Chip
            label={mode === 'reschedule' ? 'מצב הזזת שעה' : 'ממתין לאישור'}
            tone={mode === 'reschedule' ? 'amber' : 'terracotta'}
          />
          <Text className="text-xs text-charcoal-subtle">
            #{id ?? 'demo-spot'}
          </Text>
        </View>

        <View className="flex-row items-center gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-terracotta-soft">
            <Heart size={22} color={COLORS.terracotta} />
          </View>
          <View className="flex-1">
            <Text className="text-xl font-bold text-charcoal">
              סלואו ורומנטי
            </Text>
            <Text className="mt-0.5 text-xs text-charcoal-muted">
              בלי למהר, דגש על מגע, קשר עין ואווירה רגועה
            </Text>
          </View>
        </View>

        <View className="flex-row gap-4 rounded-2xl bg-surface-soft px-4 py-3">
          <View className="flex-row items-center gap-1.5">
            <Calendar size={15} color={COLORS.charcoalMuted} />
            <Text className="text-sm font-medium text-charcoal">מחר</Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <Clock size={15} color={COLORS.charcoalMuted} />
            <Text className="text-sm font-medium text-charcoal">
              22:00 (30 דק׳)
            </Text>
          </View>
        </View>

        <View className="flex-row flex-wrap gap-2">
          <Chip label="עיסוי מקדים (10 דק׳)" tone="neutral" />
          <Chip label="תאורה עמומה / נרות" tone="neutral" />
          <Chip label="בלי טלפונים בחדר" tone="neutral" />
        </View>
      </Card>

      <View className="gap-3">
        <Button
          label={STRINGS.booking.acceptButton}
          variant="secondary"
          size="lg"
          onPress={() => router.back()}
        />
        <Button
          label={STRINGS.booking.proposeNewTimeButton}
          variant="outline"
          size="lg"
          onPress={() => router.back()}
        />
        <Button
          label={STRINGS.booking.cancelButton}
          variant="danger"
          onPress={() => router.back()}
        />
      </View>
    </ScreenContainer>
  );
}
