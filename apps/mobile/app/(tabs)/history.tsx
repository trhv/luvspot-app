import { Text, View } from 'react-native';
import { CalendarCheck2 } from 'lucide-react-native';
import { COLORS, STRINGS } from '@luvspot/shared';
import { Card, Chip, ScreenContainer } from '@/components/ui';

export default function HistoryScreen() {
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

      <Card className="items-center gap-3 py-10">
        <View className="h-14 w-14 items-center justify-center rounded-full bg-sage-soft">
          <CalendarCheck2 size={26} color={COLORS.sageDark} />
        </View>
        <Text className="text-center text-base font-semibold text-charcoal">
          {STRINGS.history.emptyState}
        </Text>
        <Chip label="יתמלא אוטומטית באבן דרך 4" tone="neutral" />
      </Card>
    </ScreenContainer>
  );
}
