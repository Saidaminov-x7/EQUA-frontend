export function getHabitStreak(dates: Array<string | Date>, today = new Date()): number {
  const completed = new Set(dates.map((value) => {
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
  }).filter(Boolean));
  const cursor = new Date(`${today.toISOString().slice(0, 10)}T00:00:00.000Z`);
  if (!completed.has(cursor.toISOString().slice(0, 10))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let streak = 0;
  while (completed.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function getRecentHabitDays(today = new Date(), count = 7): Date[] {
  return Array.from({ length: count }, (_, index) => {
    const day = new Date(`${today.toISOString().slice(0, 10)}T00:00:00.000Z`);
    day.setUTCDate(day.getUTCDate() - (count - index - 1));
    return day;
  });
}
