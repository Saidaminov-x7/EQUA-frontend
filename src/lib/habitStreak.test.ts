import { describe, expect, it } from 'vitest';
import { getHabitStreak, getRecentHabitDays } from './habitStreak';

describe('habit check-in streaks', () => {
  const today = new Date('2026-12-10T12:00:00.000Z');

  it('counts consecutive dates ending today', () => {
    expect(getHabitStreak(['2026-12-10T00:00:00.000Z', '2026-12-09T00:00:00.000Z'], today)).toBe(2);
  });

  it('keeps a streak ending yesterday and breaks across a missing date', () => {
    expect(getHabitStreak(['2026-12-09T00:00:00.000Z', '2026-12-08T00:00:00.000Z'], today)).toBe(2);
    expect(getHabitStreak(['2026-12-10T00:00:00.000Z', '2026-12-08T00:00:00.000Z'], today)).toBe(1);
  });

  it('returns zero for an old check-in and produces seven UTC calendar days', () => {
    expect(getHabitStreak(['2026-12-07T00:00:00.000Z'], today)).toBe(0);
    expect(getRecentHabitDays(today).map((day) => day.toISOString().slice(0, 10))).toEqual([
      '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10',
    ]);
  });
});
