import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  BedDouble,
  Check,
  Crown,
  Droplets,
  Flame,
  Flower2,
  HandHeart,
  Heart,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import { COLORS, SEED_CATALOG, STRINGS, type CatalogItem } from '@luvspot/shared';
import { Card, Input } from '@/components/ui';

const CATALOG_ICONS: Record<string, LucideIcon> = {
  Sparkles,
  Heart,
  Zap,
  Moon,
  Users,
  Crown,
  Flame,
  Flower2,
  BedDouble,
  HandHeart,
  Droplets,
  Sun,
};

function getCatalogIcon(iconName: string): LucideIcon {
  return CATALOG_ICONS[iconName] ?? Sparkles;
}

interface CatalogGridProps {
  items?: CatalogItem[];
  selectedItemId: string | null;
  isCustom: boolean;
  customTitle: string;
  onSelectItem: (item: CatalogItem) => void;
  onSelectCustom: () => void;
  onChangeCustomTitle: (text: string) => void;
}

export function CatalogGrid({
  items = SEED_CATALOG,
  selectedItemId,
  isCustom,
  customTitle,
  onSelectItem,
  onSelectCustom,
  onChangeCustomTitle,
}: CatalogGridProps) {
  const activeItems = useMemo(
    () =>
      items
        .filter((item) => item.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [items]
  );

  return (
    <View className="gap-4">
      <View className="flex-row flex-wrap justify-between gap-y-3">
        {activeItems.map((item) => {
          const isSelected = !isCustom && item.itemId === selectedItemId;
          const IconComponent = getCatalogIcon(item.iconName);

          return (
            <Pressable
              key={item.itemId}
              onPress={() => onSelectItem(item)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              className={`w-[48.5%] justify-between rounded-2xl border p-3.5 ${
                isSelected
                  ? 'border-terracotta bg-terracotta-soft'
                  : 'border-sand bg-surface'
              }`}
            >
              <View className="mb-2.5 flex-row items-center justify-between">
                <View
                  className={`h-9 w-9 items-center justify-center rounded-xl ${
                    isSelected ? 'bg-terracotta' : 'bg-surface-soft'
                  }`}
                >
                  <IconComponent
                    size={18}
                    color={isSelected ? COLORS.white : COLORS.terracotta}
                  />
                </View>

                {isSelected ? (
                  <View className="h-5 w-5 items-center justify-center rounded-full bg-terracotta">
                    <Check size={12} color={COLORS.white} />
                  </View>
                ) : null}
              </View>

              <View className="gap-1">
                <Text
                  className={`text-sm font-bold leading-5 ${
                    isSelected ? 'text-terracotta-dark' : 'text-charcoal'
                  }`}
                >
                  {item.titleHe}
                </Text>
                <Text
                  numberOfLines={3}
                  className="text-xs leading-4 text-charcoal-muted"
                >
                  {item.descriptionHe}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Custom Request Card */}
      <Pressable
        onPress={onSelectCustom}
        accessibilityRole="button"
        accessibilityState={{ selected: isCustom }}
      >
        <Card
          variant={isCustom ? 'accent' : 'soft'}
          className={`gap-3 ${
            isCustom ? 'border-terracotta' : 'border-dashed border-terracotta/40'
          }`}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View
                className={`h-8 w-8 items-center justify-center rounded-xl ${
                  isCustom ? 'bg-terracotta' : 'bg-terracotta-soft'
                }`}
              >
                <Plus
                  size={16}
                  color={isCustom ? COLORS.white : COLORS.terracotta}
                />
              </View>
              <Text
                className={`text-sm font-bold ${
                  isCustom ? 'text-terracotta-dark' : 'text-terracotta'
                }`}
              >
                {STRINGS.booking.customRequestCard}
              </Text>
            </View>

            {isCustom ? (
              <View className="h-5 w-5 items-center justify-center rounded-full bg-terracotta">
                <Check size={12} color={COLORS.white} />
              </View>
            ) : null}
          </View>

          {isCustom ? (
            <Input
              label={STRINGS.booking.customRequestLabel}
              placeholder={STRINGS.booking.customRequestPlaceholder}
              helperText={STRINGS.booking.customRequestHelper}
              value={customTitle}
              onChangeText={onChangeCustomTitle}
              maxLength={80}
              autoFocus
            />
          ) : null}
        </Card>
      </Pressable>
    </View>
  );
}
