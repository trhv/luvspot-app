import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Calendar, Clock, Sparkles } from 'lucide-react-native';
import { ADDON_CHIPS, COLORS, SEED_CATALOG, STRINGS } from '@luvspot/shared';
import { Button, Card, Chip, Input, ScreenContainer } from '@/components/ui';

type WizardStep = 1 | 2 | 3;

const PREVIEW_DATES = ['היום', 'מחר', 'יום ה׳ 17/12', 'שישי 18/12'];
const PREVIEW_TIMES = ['21:00', '21:30', '22:00', '22:30', '23:00', '07:30'];

export default function NewBookingWizardScreen() {
  const router = useRouter();
  const [step, setStep] = useState<WizardStep>(1);
  const [selectedDate, setSelectedDate] = useState(PREVIEW_DATES[0]);
  const [selectedTime, setSelectedTime] = useState(PREVIEW_TIMES[2]);
  const [selectedItemId, setSelectedItemId] = useState(SEED_CATALOG[0].itemId);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([
    ADDON_CHIPS[0],
  ]);
  const [notes, setNotes] = useState('');

  const selectedCatalogItem =
    SEED_CATALOG.find((item) => item.itemId === selectedItemId) ??
    SEED_CATALOG[0];

  const toggleAddon = (addon: string) => {
    setSelectedAddons((prev) =>
      prev.includes(addon)
        ? prev.filter((item) => item !== addon)
        : [...prev, addon]
    );
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']}>
      {/* Progress Bar */}
      <View className="mb-6 gap-2">
        <View className="flex-row items-center justify-between">
          <Text className="text-xs font-semibold text-charcoal-subtle">
            שלב {step} מתוך 3
          </Text>
          <Chip label="תצוגת אבן דרך 1" tone="terracotta" />
        </View>
        <View className="h-2 w-full overflow-hidden rounded-full bg-sand">
          <View
            className="h-full rounded-full bg-terracotta"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </View>
      </View>

      {step === 1 ? (
        <View className="gap-5">
          <View className="flex-row items-center gap-2">
            <Calendar size={20} color={COLORS.terracotta} />
            <Text className="text-xl font-bold text-charcoal">
              {STRINGS.booking.step1Title}
            </Text>
          </View>

          <Card className="gap-4">
            <Text className="text-sm font-semibold text-charcoal">
              בחירת תאריך
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {PREVIEW_DATES.map((date) => (
                <Chip
                  key={date}
                  label={date}
                  selected={selectedDate === date}
                  onPress={() => setSelectedDate(date)}
                />
              ))}
            </View>

            <View className="h-[1px] bg-sand" />

            <View className="flex-row items-center gap-1.5">
              <Clock size={16} color={COLORS.charcoalMuted} />
              <Text className="text-sm font-semibold text-charcoal">
                בחירת שעה
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-2">
              {PREVIEW_TIMES.map((time) => (
                <Chip
                  key={time}
                  label={time}
                  selected={selectedTime === time}
                  onPress={() => setSelectedTime(time)}
                />
              ))}
            </View>

            <Button
              label={STRINGS.booking.customTimeButton}
              variant="outline"
              size="sm"
              disabled
            />
          </Card>
        </View>
      ) : null}

      {step === 2 ? (
        <View className="gap-4">
          <View className="flex-row items-center gap-2">
            <Sparkles size={20} color={COLORS.terracotta} />
            <Text className="text-xl font-bold text-charcoal">
              {STRINGS.booking.step2Title}
            </Text>
          </View>

          <View className="flex-row flex-wrap justify-between gap-y-3">
            {SEED_CATALOG.slice(0, 6).map((item) => {
              const isSelected = item.itemId === selectedItemId;
              return (
                <Pressable
                  key={item.itemId}
                  onPress={() => setSelectedItemId(item.itemId)}
                  className={`w-[48%] rounded-2xl border p-3.5 ${
                    isSelected
                      ? 'border-terracotta bg-terracotta-soft'
                      : 'border-sand bg-surface'
                  }`}
                >
                  <Text
                    className={`text-sm font-bold ${
                      isSelected ? 'text-terracotta-dark' : 'text-charcoal'
                    }`}
                  >
                    {item.titleHe}
                  </Text>
                  <Text
                    numberOfLines={2}
                    className="mt-1 text-xs leading-4 text-charcoal-muted"
                  >
                    {item.descriptionHe}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Card variant="soft" className="items-center py-3.5">
            <Text className="text-sm font-semibold text-terracotta">
              {STRINGS.booking.customRequestCard}
            </Text>
          </Card>
        </View>
      ) : null}

      {step === 3 ? (
        <View className="gap-5">
          <Text className="text-xl font-bold text-charcoal">
            {STRINGS.booking.step3Title}
          </Text>

          <Card className="gap-3">
            <View className="flex-row flex-wrap gap-2">
              {ADDON_CHIPS.map((addon) => (
                <Chip
                  key={addon}
                  label={addon}
                  selected={selectedAddons.includes(addon)}
                  onPress={() => toggleAddon(addon)}
                />
              ))}
            </View>

            <Input
              placeholder={STRINGS.booking.notesPlaceholder}
              value={notes}
              onChangeText={setNotes}
              maxLength={200}
              multiline
              containerClassName="mt-2"
            />
          </Card>

          <Card variant="sage" className="gap-2">
            <Text className="text-xs font-semibold text-sage-dark">
              {STRINGS.booking.ticketPreviewTitle}
            </Text>
            <Text className="text-lg font-bold text-charcoal">
              {selectedCatalogItem.titleHe}
            </Text>
            <Text className="text-sm text-charcoal-muted">
              {selectedDate} · {selectedTime}
            </Text>
            {selectedAddons.length > 0 ? (
              <Text className="text-xs text-charcoal-muted">
                תוספות: {selectedAddons.join(' · ')}
              </Text>
            ) : null}
          </Card>
        </View>
      ) : null}

      {/* Navigation Controls */}
      <View className="mt-6 flex-row gap-3">
        {step > 1 ? (
          <View className="flex-1">
            <Button
              label={STRINGS.booking.prevStep}
              variant="outline"
              onPress={() => setStep((prev) => (prev - 1) as WizardStep)}
            />
          </View>
        ) : null}

        <View className="flex-1">
          {step < 3 ? (
            <Button
              label={STRINGS.booking.nextStep}
              onPress={() => setStep((prev) => (prev + 1) as WizardStep)}
            />
          ) : (
            <Button
              label={STRINGS.booking.submitButton}
              onPress={() => router.back()}
            />
          )}
        </View>
      </View>
    </ScreenContainer>
  );
}
