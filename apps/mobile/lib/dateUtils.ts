import { STRINGS } from '@luvspot/shared';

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

export function formatScheduledDateHe(
  timestamp: number,
  now = new Date()
): string {
  const target = new Date(timestamp);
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

export function formatTimeFromTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  return `${hours}:${minutes}`;
}

export function formatCountdownHe(
  scheduledAt: number,
  now = Date.now()
): string {
  const diffMs = scheduledAt - now;
  if (diffMs <= 0) {
    return STRINGS.dashboard.countdownNow;
  }

  const diffMinutes = Math.round(diffMs / 60_000);
  if (diffMinutes < 1) {
    return STRINGS.dashboard.countdownSoon;
  }
  if (diffMinutes < 60) {
    return `בעוד ${diffMinutes} דק׳`;
  }

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours === 1) {
    return STRINGS.dashboard.countdownOneHour;
  }
  if (diffHours < 24) {
    return `בעוד ${diffHours} שעות`;
  }

  const diffDays = Math.round(diffHours / 24);
  if (diffDays === 1) {
    return STRINGS.dashboard.countdownTomorrow;
  }
  if (diffDays === 2) {
    return 'בעוד יומיים';
  }
  return `בעוד ${diffDays} ימים`;
}
