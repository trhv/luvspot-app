import { Text, View } from 'react-native';
import { ADDON_CHIPS, STRINGS } from '@luvspot/shared';
import { Chip } from '@/components/ui';

interface AddonSelectorProps {
  options?: string[];
  selectedAddons: string[];
  onToggleAddon: (addon: string) => void;
}

export function AddonSelector({
  options = ADDON_CHIPS,
  selectedAddons,
  onToggleAddon,
}: AddonSelectorProps) {
  return (
    <View className="gap-3">
      <Text className="text-sm font-semibold text-charcoal">
        {STRINGS.booking.addonsSectionTitle}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((addon) => (
          <Chip
            key={addon}
            label={addon}
            selected={selectedAddons.includes(addon)}
            onPress={() => onToggleAddon(addon)}
          />
        ))}
      </View>
    </View>
  );
}
