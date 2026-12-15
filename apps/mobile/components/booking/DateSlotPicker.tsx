import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { Calendar, Clock } from 'lucide-react-native';
import { COLORS, STRINGS } from '@luvspot/shared';
import { Button, Card, Chip } from '@/components/ui';

export interface TimeValue {
  hours: number;
  minutes: number;
}

export interface DateOption {
  key: string;
  date: Date;
  topLabel: string;
  shortDate: string;
  fullLabel: string;
}

export const PRESET_TIME_SLOTS: readonly {
  label: string;
  hours: number;
  minutes: number;
}[] = [
  { label: '21:00', hours: 21, minutes: 0 },
  { label: '21:30', hours: 21, minutes: 30 },
  { label: '22:00', hours: 22, minutes: 0 },
  { label: '22:30', hours: 22, minutes: 30 },
  { label: '23:00', hours: 23, minutes: 0 },
  { label: '07:30', hours: 7, minutes: 30 },
];

const HEBREW_WEEKDAYS = [
  'יום א׳',
  'יום ב׳',
  'יום ג׳',
  'יום ד׳',
  'יום ה׳',
  'שישי',
  'שבת',
] as const;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatTimeValue(time: TimeValue): string {
  return `${pad2(time.hours)}:${pad2(time.minutes)}`;
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function getUpcomingDates(days = 14, baseDate = new Date()): DateOption[] {
  const start = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate()
  );
  const options: DateOption[] = [];

  for (let offset = 0; offset < days; offset += 1) {
    const date = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + offset
    );
    const shortDate = `${date.getDate()}/${date.getMonth() + 1}`;
    const weekday = HEBREW_WEEKDAYS[date.getDay()];

    let topLabel: string = weekday;
    if (offset === 0) {
      topLabel = STRINGS.booking.todayLabel;
    } else if (offset === 1) {
      topLabel = STRINGS.booking.tomorrowLabel;
    }

    const fullLabel =
      offset <= 1 ? `${topLabel} (${shortDate})` : `${weekday} ${shortDate}`;

    options.push({
      key: toDateKey(date),
      date,
      topLabel,
      shortDate,
      fullLabel,
    });
  }

  return options;
}

export function combineDateAndTime(date: Date, time: TimeValue): number {
  const combined = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    time.hours,
    time.minutes,
    0,
    0
  );
  return combined.getTime();
}

export function formatScheduledDateHe(timestamp: number): string {
  const target = new Date(timestamp);
  const now = new Date();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const targetStart = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  ).getTime();
  const diffDays = Math.round((targetStart - todayStart) / (24 * 60 * 60 * 1000));
  const shortDate = `${target.getDate()}/${target.getMonth() + 1}`;
  const weekday = HEBREW_WEEKDAYS[target.getDay()];

  if (diffDays === 0) return `${STRINGS.booking.todayLabel} (${shortDate})`;
  if (diffDays === 1) return `${STRINGS.booking.tomorrowLabel} (${shortDate})`;
  return `${weekday} ${shortDate}`;
}

interface DateSlotPickerProps {
  selectedDate: Date;
  selectedTime: TimeValue;
  onSelectDate: (date: Date) => void;
  onSelectTime: (time: TimeValue) => void;
  daysCount?: number;
}

export function DateSlotPicker({
  selectedDate,
  selectedTime,
  onSelectDate,
  onSelectTime,
  daysCount = 14,
}: DateSlotPickerProps) {
  const [showCustomPicker, setShowCustomPicker] = useState(false);

  const dateOptions = useMemo(() => getUpcomingDates(daysCount), [daysCount]);
  const selectedDateKey = toDateKey(selectedDate);
  const selectedTimeStr = formatTimeValue(selectedTime);

  const isPresetTime = PRESET_TIME_SLOTS.some(
    (slot) =>
      slot.hours === selectedTime.hours && slot.minutes === selectedTime.minutes
  );

  const pickerDateValue = useMemo(() => {
    const value = new Date(selectedDate);
    value.setHours(selectedTime.hours, selectedTime.minutes, 0, 0);
    return value;
  }, [selectedDate, selectedTime]);

  const handleNativeTimeChange = (
    event: DateTimePickerEvent,
    pickedDate?: Date
  ) => {
    if (Platform.OS === 'android') {
      setShowCustomPicker(false);
    }
    if (event.type === 'set' && pickedDate) {
      onSelectTime({
        hours: pickedDate.getHours(),
        minutes: pickedDate.getMinutes(),
      });
    }
  };

  const adjustWebTime = (deltaMinutes: number) => {
    const total =
      (selectedTime.hours * 60 + selectedTime.minutes + deltaMinutes + 1440) %
      1440;
    onSelectTime({
      hours: Math.floor(total / 60),
      minutes: total % 60,
    });
  };

  return (
    <Card className="gap-5">
      {/* Date horizontal carousel (next 14 days) */}
      <View className="gap-3">
        <View className="flex-row items-center gap-1.5">
          <Calendar size={16} color={COLORS.terracotta} />
          <Text className="text-sm font-semibold text-charcoal">
            {STRINGS.booking.selectDateLabel}
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2.5 py-0.5"
        >
          {dateOptions.map((option) => {
            const isSelected = option.key === selectedDateKey;
            return (
              <Pressable
                key={option.key}
                onPress={() => onSelectDate(option.date)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                className={`min-w-[78px] items-center rounded-2xl border px-3 py-3 ${
                  isSelected
                    ? 'border-terracotta bg-terracotta'
                    : 'border-sand bg-surface-soft'
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    isSelected ? 'text-white/90' : 'text-charcoal-muted'
                  }`}
                >
                  {option.topLabel}
                </Text>
                <Text
                  className={`mt-1 text-base font-bold ${
                    isSelected ? 'text-white' : 'text-charcoal'
                  }`}
                >
                  {option.shortDate}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View className="h-[1px] bg-sand" />

      {/* Time slot pills + custom time picker */}
      <View className="gap-3">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <Clock size={16} color={COLORS.terracotta} />
            <Text className="text-sm font-semibold text-charcoal">
              {STRINGS.booking.selectTimeLabel}
            </Text>
          </View>

          {!isPresetTime ? (
            <Chip
              label={`${STRINGS.booking.customTimeLabelPrefix} ${selectedTimeStr}`}
              tone="terracotta"
            />
          ) : null}
        </View>

        <View className="flex-row flex-wrap gap-2">
          {PRESET_TIME_SLOTS.map((slot) => {
            const isSelected =
              slot.hours === selectedTime.hours &&
              slot.minutes === selectedTime.minutes;
            return (
              <Chip
                key={slot.label}
                label={slot.label}
                selected={isSelected}
                onPress={() => {
                  onSelectTime({ hours: slot.hours, minutes: slot.minutes });
                  setShowCustomPicker(false);
                }}
              />
            );
          })}
        </View>

        <Button
          label={
            !isPresetTime
              ? `${STRINGS.booking.customTimeButton} (${selectedTimeStr})`
              : STRINGS.booking.customTimeButton
          }
          variant="outline"
          size="sm"
          icon={<Clock size={14} color={COLORS.terracotta} />}
          onPress={() => setShowCustomPicker((prev) => !prev)}
        />

        {showCustomPicker && Platform.OS === 'android' ? (
          <DateTimePicker
            value={pickerDateValue}
            mode="time"
            is24Hour
            display="default"
            onChange={handleNativeTimeChange}
          />
        ) : null}

        {showCustomPicker && Platform.OS === 'ios' ? (
          <View className="items-center gap-2 rounded-2xl border border-sand bg-surface-soft p-3">
            <DateTimePicker
              value={pickerDateValue}
              mode="time"
              is24Hour
              display="spinner"
              locale="he-IL"
              onChange={handleNativeTimeChange}
            />
            <Button
              label={STRINGS.booking.customTimeConfirm}
              variant="secondary"
              size="sm"
              onPress={() => setShowCustomPicker(false)}
            />
          </View>
        ) : null}

        {showCustomPicker && Platform.OS === 'web' ? (
          <View className="items-center gap-3 rounded-2xl border border-sand bg-surface-soft p-4">
            <Text className="text-2xl font-bold tracking-widest text-charcoal">
              {selectedTimeStr}
            </Text>
            <View className="flex-row flex-wrap justify-center gap-2">
              <Chip label="15- דק׳" onPress={() => adjustWebTime(-15)} />
              <Chip label="15+ דק׳" onPress={() => adjustWebTime(15)} />
              <Chip label="1- שעה" onPress={() => adjustWebTime(-60)} />
              <Chip label="1+ שעה" onPress={() => adjustWebTime(60)} />
            </View>
            <Button
              label={STRINGS.booking.customTimeConfirm}
              variant="secondary"
              size="sm"
              onPress={() => setShowCustomPicker(false)}
            />
          </View>
        ) : null}
      </View>
    </Card>
  );
}
