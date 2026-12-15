import { Text, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { COLORS, STRINGS } from '@luvspot/shared';

interface BrandHeaderProps {
  showTagline?: boolean;
  centered?: boolean;
  compact?: boolean;
}

export function BrandHeader({
  showTagline = false,
  centered = false,
  compact = false,
}: BrandHeaderProps) {
  return (
    <View className={centered ? 'items-center' : 'items-start'}>
      <View className="flex-row items-center gap-2">
        <View
          className={`items-center justify-center rounded-full bg-terracotta-soft ${
            compact ? 'h-8 w-8' : 'h-10 w-10'
          }`}
        >
          <Sparkles
            size={compact ? 16 : 20}
            color={COLORS.terracotta}
            strokeWidth={2}
          />
        </View>
        <Text
          className={`font-bold tracking-tight text-charcoal ${
            compact ? 'text-xl' : 'text-3xl'
          }`}
        >
          {STRINGS.brand.name}
        </Text>
      </View>

      {showTagline ? (
        <Text
          className={`mt-2 text-sm text-charcoal-muted ${
            centered ? 'text-center' : 'text-left'
          }`}
        >
          {STRINGS.brand.tagline}
        </Text>
      ) : null}
    </View>
  );
}
