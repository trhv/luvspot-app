import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Calendar, Clock, Heart, Plus, Sparkles } from 'lucide-react-native';
import { COLORS, STRINGS } from '@luvspot/shared';
import {
  BrandHeader,
  Button,
  Card,
  Chip,
  ScreenContainer,
} from '@/components/ui';

export default function HomeDashboardScreen() {
  const router = useRouter();

  return (
    <ScreenContainer>
      {/* Top Bar */}
      <View className="mb-6 flex-row items-center justify-between">
        <BrandHeader compact />
        <Chip label={`${STRINGS.dashboard.connectedBadgePrefix}דנה`} tone="sage" />
      </View>

      <View className="mb-5">
        <Text className="text-2xl font-bold text-charcoal">
          {STRINGS.dashboard.greetingPrefix} אריה
        </Text>
        <Text className="mt-1 text-sm text-charcoal-muted">
          {STRINGS.brand.tagline}
        </Text>
      </View>

      {/* Priority 1: Action Required Banner (Placeholder Preview) */}
      <Card variant="accent" className="mb-4 gap-3">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Sparkles size={16} color={COLORS.terracotta} />
            <Text className="text-sm font-bold text-terracotta-dark">
              {STRINGS.dashboard.actionRequiredTitle}
            </Text>
          </View>
          <Chip label="תצוגה לדוגמה" tone="amber" />
        </View>

        <View className="gap-1">
          <Text className="text-lg font-bold text-charcoal">
            סלואו ורומנטי
          </Text>
          <Text className="text-sm text-charcoal-muted">
            מחר · 22:00 · 30 דקות
          </Text>
        </View>

        <View className="flex-row flex-wrap gap-2">
          <Chip label="עיסוי מקדים (10 דק׳)" tone="neutral" />
          <Chip label="תאורה עמומה / נרות" tone="neutral" />
        </View>

        <View className="mt-1 flex-row gap-2.5">
          <View className="flex-1">
            <Button
              label={STRINGS.dashboard.approveAction}
              variant="secondary"
              size="sm"
              onPress={() =>
                router.push({
                  pathname: '/booking/[id]',
                  params: { id: 'demo-spot-1' },
                })
              }
            />
          </View>
          <View className="flex-1">
            <Button
              label={STRINGS.dashboard.rescheduleAction}
              variant="outline"
              size="sm"
              onPress={() =>
                router.push({
                  pathname: '/booking/[id]',
                  params: { id: 'demo-spot-1', mode: 'reschedule' },
                })
              }
            />
          </View>
        </View>
      </Card>

      {/* Priority 2: Confirmed Next Appointment Ticket Preview */}
      <Card className="mb-5 gap-3">
        <View className="flex-row items-center justify-between">
          <Text className="text-xs font-semibold text-charcoal-subtle">
            {STRINGS.dashboard.nextAppointmentLabel}
          </Text>
          <Chip label="בעוד 3 שעות" tone="sage" />
        </View>

        <View className="flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-2xl bg-sage-soft">
            <Heart size={20} color={COLORS.sageDark} />
          </View>
          <View className="flex-1">
            <Text className="text-lg font-bold text-charcoal">
              כפיות מפנקות
            </Text>
            <View className="mt-0.5 flex-row items-center gap-3">
              <View className="flex-row items-center gap-1">
                <Calendar size={13} color={COLORS.charcoalSubtle} />
                <Text className="text-xs text-charcoal-muted">היום</Text>
              </View>
              <View className="flex-row items-center gap-1">
                <Clock size={13} color={COLORS.charcoalSubtle} />
                <Text className="text-xs text-charcoal-muted">22:30</Text>
              </View>
            </View>
          </View>
        </View>

        <View className="border-t border-dashed border-sand pt-3">
          <Text className="text-xs leading-5 text-charcoal-muted">
            {STRINGS.dashboard.emptyState}
          </Text>
        </View>
      </Card>

      {/* Primary CTA */}
      <Button
        label={STRINGS.dashboard.bookNewCta}
        size="lg"
        icon={<Plus size={20} color={COLORS.white} />}
        onPress={() => router.push('/booking/new')}
      />

      {/* Milestone 1 Screen Preview Navigation */}
      <Card variant="soft" className="mt-6 gap-3">
        <Text className="text-xs font-semibold text-charcoal-subtle">
          {STRINGS.dashboard.previewNavTitle}
        </Text>
        <View className="flex-row flex-wrap gap-2">
          <Chip
            label="מסך התחברות"
            tone="neutral"
            onPress={() => router.push('/(auth)/login')}
          />
          <Chip
            label="מסך חיבור זוגי"
            tone="neutral"
            onPress={() => router.push('/(auth)/pairing')}
          />
          <Chip
            label="פרטי תור לדוגמה"
            tone="neutral"
            onPress={() =>
              router.push({
                pathname: '/booking/[id]',
                params: { id: 'demo-spot-1' },
              })
            }
          />
        </View>
      </Card>
    </ScreenContainer>
  );
}
