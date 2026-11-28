export function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDays(date: Date, count: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + count);
  return result;
}

export function currentWeekDateKeys(now = new Date()): string[] {
  const mondayOffset = (now.getDay() + 6) % 7;
  const monday = addDays(now, -mondayOffset);
  return Array.from({ length: 7 }, (_, index) =>
    dateKey(addDays(monday, index)),
  );
}

export function recentDateKeys(count: number, now = new Date()): string[] {
  return Array.from({ length: count }, (_, index) =>
    dateKey(addDays(now, index - count + 1)),
  );
}

export function formatDate(date: string, options?: Intl.DateTimeFormatOptions) {
  if (!date) return "";
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, options);
}

export function currentStreak(completions: string[], now = new Date()): number {
  const completed = new Set(completions);
  let cursor = dateKey(now);

  if (!completed.has(cursor)) {
    cursor = dateKey(addDays(now, -1));
    if (!completed.has(cursor)) return 0;
  }

  let streak = 0;
  let day = new Date(`${cursor}T12:00:00`);
  while (completed.has(dateKey(day))) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

export function longestStreak(completions: string[]): number {
  const sorted = [...new Set(completions)].sort();
  let longest = 0;
  let streak = 0;
  let previousDayNumber: number | undefined;

  for (const key of sorted) {
    const [year, month, day] = key.split("-").map(Number);
    const currentDayNumber = Date.UTC(year, month - 1, day) / 86_400_000;
    const difference =
      previousDayNumber === undefined
        ? 0
        : currentDayNumber - previousDayNumber;
    streak = difference === 1 ? streak + 1 : 1;
    longest = Math.max(longest, streak);
    previousDayNumber = currentDayNumber;
  }
  return longest;
}
