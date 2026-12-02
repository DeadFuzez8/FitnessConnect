import { parseISODate, toISODate } from '@/shared/lib/format';

const DAY_MS = 86_400_000;

export function daysBetween(from: string, to: string): number {
  const a = parseISODate(from);
  const b = parseISODate(to);
  return Math.round(
    (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
      Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) /
      DAY_MS,
  );
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function dayNumberFor(startDate: string, length: number, date: string): number | null {
  if (length < 1) return null;
  const offset = daysBetween(startDate, date);
  if (offset < 0) return null;
  return (offset % length) + 1;
}

export interface ScheduledDay<D> {
  date: string;
  dayNumber: number;
  day: D;
}

export function planForRange<D>(
  plan: { startDate: string; days: readonly D[] },
  from: string,
  to: string,
): ScheduledDay<D>[] {
  const result: ScheduledDay<D>[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    const dayNumber = dayNumberFor(plan.startDate, plan.days.length, date);
    const day = dayNumber === null ? undefined : plan.days[dayNumber - 1];
    if (dayNumber !== null && day !== undefined) result.push({ date, dayNumber, day });
  }
  return result;
}

export type NutritionPeriod = 'day' | 'week' | 'month';

export function periodRange(period: NutritionPeriod, date: string): { from: string; to: string } {
  if (period === 'day') return { from: date, to: date };
  const d = parseISODate(date);
  if (period === 'week') {
    const shift = (d.getDay() + 6) % 7;
    const from = addDays(date, -shift);
    return { from, to: addDays(from, 6) };
  }
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  return { from: toISODate(first), to: toISODate(last) };
}
