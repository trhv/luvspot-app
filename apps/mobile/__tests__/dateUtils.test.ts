import { describe, expect, it } from 'vitest';
import {
  PRESET_TIME_SLOTS,
  combineDateAndTime,
  formatCountdownHe,
  formatScheduledDateHe,
  formatTimeFromTimestamp,
  formatTimeValue,
  getUpcomingDates,
  toDateKey,
} from '@/lib/dateUtils';

describe('mobile date & countdown utilities', () => {
  it('generates 14 upcoming date options starting with היום and מחר', () => {
    // 2026-12-16 is a Wednesday (יום ד׳)
    const base = new Date(2026, 11, 16, 14, 30);
    const dates = getUpcomingDates(14, base);

    expect(dates).toHaveLength(14);
    expect(dates[0]).toMatchObject({
      key: '2026-12-16',
      topLabel: 'היום',
      shortDate: '16/12',
      fullLabel: 'היום (16/12)',
    });
    expect(dates[1]).toMatchObject({
      key: '2026-12-17',
      topLabel: 'מחר',
      shortDate: '17/12',
      fullLabel: 'מחר (17/12)',
    });
    expect(dates[2]).toMatchObject({
      key: '2026-12-18',
      topLabel: 'שישי',
      shortDate: '18/12',
      fullLabel: 'שישי 18/12',
    });
    expect(dates[3].topLabel).toBe('שבת');
  });

  it('exposes the 6 spec-defined preset time slots', () => {
    expect(PRESET_TIME_SLOTS.map((s) => s.label)).toEqual([
      '21:00',
      '21:30',
      '22:00',
      '22:30',
      '23:00',
      '07:30',
    ]);
  });

  it('combines date and time accurately and formats 24h strings', () => {
    const date = new Date(2026, 11, 16);
    const ts = combineDateAndTime(date, { hours: 7, minutes: 5 });

    expect(formatTimeValue({ hours: 7, minutes: 5 })).toBe('07:05');
    expect(formatTimeFromTimestamp(ts)).toBe('07:05');
    expect(toDateKey(date)).toBe('2026-12-16');
  });

  it('formats scheduled Hebrew dates relative to now', () => {
    const now = new Date(2026, 11, 16, 10, 0);
    const todayTs = new Date(2026, 11, 16, 22, 0).getTime();
    const tomorrowTs = new Date(2026, 11, 17, 21, 30).getTime();
    const fridayTs = new Date(2026, 11, 18, 21, 0).getTime();

    expect(formatScheduledDateHe(todayTs, now)).toBe('היום (16/12)');
    expect(formatScheduledDateHe(tomorrowTs, now)).toBe('מחר (17/12)');
    expect(formatScheduledDateHe(fridayTs, now)).toBe('שישי 18/12');
  });

  it('formats Hebrew countdown labels across minutes, hours, and days', () => {
    const now = 1_797_500_000_000;
    const MIN = 60_000;
    const HOUR = 60 * MIN;
    const DAY = 24 * HOUR;

    expect(formatCountdownHe(now - 1000, now)).toBe('עכשיו');
    expect(formatCountdownHe(now + 20_000, now)).toBe('בעוד רגע');
    expect(formatCountdownHe(now + 25 * MIN, now)).toBe('בעוד 25 דק׳');
    expect(formatCountdownHe(now + 1 * HOUR, now)).toBe('בעוד שעה');
    expect(formatCountdownHe(now + 3 * HOUR, now)).toBe('בעוד 3 שעות');
    expect(formatCountdownHe(now + 1 * DAY, now)).toBe('מחר');
    expect(formatCountdownHe(now + 2 * DAY, now)).toBe('בעוד יומיים');
    expect(formatCountdownHe(now + 5 * DAY, now)).toBe('בעוד 5 ימים');
  });
});
