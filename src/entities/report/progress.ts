import { parseISODate, toISODate } from '@/shared/lib/format';
import type { MetricKey, ProgressReport } from './model';

export type PeriodKind = 'month' | 'year' | 'custom';

export interface Period {
  kind: PeriodKind;
  from?: string;
  to?: string;
}

export interface DateRange {
  from: string;
  to: string;
}

export function resolvePeriod(period: Period, today: string): DateRange {
  if (period.kind === 'custom') {
    const from = period.from ?? today;
    const to = period.to ?? today;
    return from <= to ? { from, to } : { from: to, to: from };
  }
  const start = parseISODate(today);
  if (period.kind === 'month') start.setMonth(start.getMonth() - 1);
  else start.setFullYear(start.getFullYear() - 1);
  return { from: toISODate(start), to: today };
}

export function filterByRange<T extends { date: string }>(
  items: readonly T[],
  range: DateRange,
): T[] {
  return items.filter((item) => item.date >= range.from && item.date <= range.to);
}

export function newestFirst<T extends { date: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export interface MetricChange {
  key: MetricKey;
  latest: number;
  change: number | null;
}

export function metricChanges(
  reports: readonly ProgressReport[],
  keys: readonly MetricKey[],
): MetricChange[] {
  const ordered = [...reports].sort((a, b) => (a.date < b.date ? -1 : 1));
  return keys.flatMap((key) => {
    const values = ordered.map((r) => r[key]).filter((v): v is number => typeof v === 'number');
    const latest = values.at(-1);
    if (latest === undefined) return [];
    const first = values[0];
    return [
      { key, latest, change: values.length > 1 && first !== undefined ? latest - first : null },
    ];
  });
}

export function paginate<T>(items: readonly T[], page: number, perPage: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / perPage));
  const current = Math.min(Math.max(1, page), totalPages);
  const start = (current - 1) * perPage;
  return { items: items.slice(start, start + perPage), page: current, totalPages };
}
