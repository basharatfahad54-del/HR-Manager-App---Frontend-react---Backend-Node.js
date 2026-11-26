export const DAY_MS = 24 * 60 * 60 * 1000;

export function startOfDay(date: Date | string): Date {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
}

export function endOfDay(date: Date | string): Date {
  const value = startOfDay(date);
  value.setHours(23, 59, 59, 999);
  return value;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function daysBetween(start: Date, end: Date): number {
  const a = startOfDay(start).getTime();
  const b = startOfDay(end).getTime();
  return Math.max(1, Math.round((b - a) / DAY_MS) + 1);
}

export function workingDaysBetween(start: Date, end: Date): number {
  let count = 0;
  for (let date = startOfDay(start); date <= startOfDay(end); date = addDays(date, 1)) {
    const day = date.getDay();
    if (day !== 0 && day !== 6) count += 1;
  }
  return Math.max(1, count);
}

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function toDateOnly(value: string): Date {
  const date = new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid date: ${value}`);
  return date;
}
