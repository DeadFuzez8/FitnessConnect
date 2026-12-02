import { z } from 'zod';
import { isoDateSchema } from '@/shared/lib/schema';
import { clientSchema, type Client } from './model';
import type { ProgressReport } from '@/entities/report/model';
import { newestFirst } from '@/entities/report/progress';
import { parseISODate } from '@/shared/lib/format';

export const STALE_AFTER_DAYS = 10;

export interface ClientRow {
  client: Client;
  lastReport: ProgressReport | undefined;
  unseen: number;
  daysSinceReport: number | null;
  stale: boolean;
}

const daysBetween = (from: string, to: string) =>
  Math.round((parseISODate(to).getTime() - parseISODate(from).getTime()) / 86_400_000);

export function toClientRow(client: Client, reports: readonly ProgressReport[], today: string) {
  const own = newestFirst(reports.filter((r) => r.clientId === client.id));
  const lastReport = own[0];
  const daysSinceReport = lastReport ? daysBetween(lastReport.date, today) : null;
  return {
    client,
    lastReport,
    unseen: own.filter((r) => r.seenByTrainerAt === null).length,
    daysSinceReport,
    stale: daysSinceReport === null || daysSinceReport > STALE_AFTER_DAYS,
  } satisfies ClientRow;
}

export function byAttention(a: ClientRow, b: ClientRow) {
  if (a.unseen !== b.unseen) return b.unseen - a.unseen;
  if (a.stale !== b.stale) return a.stale ? -1 : 1;
  return (b.lastReport?.date ?? '').localeCompare(a.lastReport?.date ?? '');
}

export const clientListItemSchema = z.object({
  client: clientSchema,
  lastReportDate: isoDateSchema.nullable(),
  unseenCount: z.number().int().min(0),
  daysSinceReport: z.number().int().nullable(),
  stale: z.boolean(),
});
export type ClientListItem = z.infer<typeof clientListItemSchema>;

export const clientTabSchema = z.enum(['active', 'new', 'all']);
export type ClientTab = z.infer<typeof clientTabSchema>;
