import { Pressable, Text } from 'react-native';

type ChipTone = 'neutral' | 'terracotta' | 'sage' | 'amber';

interface ChipProps {
  label: string;
  selected?: boolean;
  tone?: ChipTone;
  onPress?: () => void;
  className?: string;
}

const TONE_CLASSES: Record<ChipTone, { container: string; text: string }> = {
  neutral: {
    container: 'bg-surface border border-sand',
    text: 'text-charcoal-muted',
  },
  terracotta: {
    container: 'bg-terracotta-soft border border-terracotta/30',
    text: 'text-terracotta-dark',
  },
  sage: {
    container: 'bg-sage-soft border border-sage/30',
    text: 'text-sage-dark',
  },
  amber: {
    container: 'bg-amber-soft border border-amber-text/20',
    text: 'text-amber-text',
  },
};

export function Chip({
  label,
  selected = false,
  tone = 'neutral',
  onPress,
  className = '',
}: ChipProps) {
  const activeStyle = selected
    ? { container: 'bg-terracotta border border-terracotta', text: 'text-white' }
    : TONE_CLASSES[tone];

  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      className={`rounded-full px-3.5 py-1.5 ${activeStyle.container} ${className}`}
    >
      <Text className={`text-xs font-medium ${activeStyle.text}`}>{label}</Text>
    </Pressable>
  );
}
