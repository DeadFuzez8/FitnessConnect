import { ListChecks, Plus } from 'lucide-react';
import { useState } from 'react';
import { useGetReportsQuery } from '@/entities/report/api';
import { useGetTrainerQuery } from '@/entities/trainer/api';
import { fullName } from '@/entities/client/model';
import { METRICS, metricMeta, type MetricKey } from '@/entities/report/model';
import {
  filterByRange,
  metricChanges,
  resolvePeriod,
  type PeriodKind,
} from '@/entities/report/progress';
import { QueryError } from '@/shared/ui/QueryError';
import { TrainerAvatar } from '@/features/trainer-profile/TrainerAvatar';
import { paths } from '@/routes/paths';
import {
  formatDate,
  formatDayMonth,
  formatDelta,
  formatNumber,
  parseISODate,
  toISODate,
} from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { ButtonLink, SegmentedControl } from '@/shared/ui';
import { MetricToggles } from '@/widgets/progress-chart/MetricToggles';
import { ProgressChart } from '@/widgets/progress-chart/ProgressChart';
import { ReportComments } from '@/widgets/trainer-comments/ReportComments';

const PERIODS = [
  { value: 'month', label: 'Месяц' },
  { value: 'year', label: 'Год' },
  { value: 'custom', label: 'Свой период' },
] as const;

const PERIOD_TEXT: Record<PeriodKind, string> = {
  month: 'за месяц',
  year: 'за год',
  custom: 'за период',
};

const addDays = (iso: string, days: number) => {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
};

const dateInput =
  'h-9 rounded-control border border-line-strong bg-surface px-2.5 text-sm text-ink hover:border-ink-muted';

export function ProgressPage() {
  const history = useGetReportsQuery({});
  const { data: trainer } = useGetTrainerQuery();
  const reports = history.data?.items ?? [];
  const latest = reports[0];
  const today = toISODate(new Date());

  const [kind, setKind] = useState<PeriodKind>('month');
  const [custom, setCustom] = useState(() => resolvePeriod({ kind: 'year' }, today));
  const [metrics, setMetrics] = useState<MetricKey[]>(['weight', 'waist', 'hips']);

  const range = resolvePeriod({ kind, ...custom }, today);
  const inRange = filterByRange(reports, range);
  const available = METRICS.map((m) => m.key).filter((k) =>
    inRange.some((r) => typeof r[k] === 'number'),
  );
  const shown = metrics.filter((k) => available.includes(k));
  const changes = metricChanges(inRange, ['weight', 'waist', 'hips']).map((item) => ({
    ...item,
    latest: latest?.[item.key] ?? item.latest,
  }));
  const current = changes.length
    ? changes
    : metricChanges(latest ? [latest] : [], ['weight', 'waist', 'hips']);

  return (
    <div className="flex flex-col gap-10 md:gap-14">
      <header className="editorial-header flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="editorial-title">Прогресс</h1>
          {latest && (
            <p className="mt-2 text-ink-muted">
              Последний отчёт {formatDayMonth(latest.date)}. Следующий ждём{' '}
              {formatDayMonth(addDays(latest.date, 7))}.
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <ButtonLink
            to={paths.reports}
            variant="secondary"
            icon={<ListChecks aria-hidden className="size-4" />}
          >
            Все отчёты
          </ButtonLink>
          <ButtonLink to={paths.newReport} icon={<Plus aria-hidden className="size-4" />}>
            Добавить отчёт
          </ButtonLink>
        </div>
      </header>

      <section aria-labelledby="now-title" className="-mx-4 sm:mx-0">
        <h2 id="now-title" className="sr-only">
          Текущие значения
        </h2>
        <div className="bg-night px-5 py-6 text-canvas sm:rounded-panel sm:px-8 md:py-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-semibold text-[#B9BDB8]">
              Сейчас и изменение {PERIOD_TEXT[kind]}
            </p>
            {latest && (
              <p className="text-sm text-[#9DA29C]">по отчёту {formatDate(latest.date)}</p>
            )}
          </div>
          <dl className="mt-5 grid grid-cols-3 divide-x divide-[#3A403C]">
            {current.map(({ key, latest: value, change }) => {
              const meta = metricMeta(key);
              return (
                <div key={key} className="px-3 first:pl-0 sm:px-6">
                  <dt className="text-sm text-[#B9BDB8]">{meta.label}</dt>
                  <dd className="mt-1">
                    <span className="text-[28px] leading-none font-semibold tabular-nums sm:text-[40px]">
                      {formatNumber(value)}
                    </span>
                    <span className="ml-1 text-sm text-[#B9BDB8]">{meta.unit}</span>
                  </dd>
                  <dd
                    className={cn(
                      'mt-2 text-sm tabular-nums',
                      change === null ? 'text-[#9DA29C]' : 'text-canvas',
                    )}
                  >
                    {change === null ? (
                      inRange.length ? (
                        'одно измерение'
                      ) : (
                        'нет замеров за период'
                      )
                    ) : (
                      <>
                        <span className="font-semibold text-accent">{formatDelta(change)}</span>{' '}
                        {meta.unit}
                      </>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
          {!latest && !history.isError && (
            <p className="mt-4 text-sm text-[#B9BDB8]" role="status">
              {history.isLoading
                ? 'Загружаем замеры…'
                : 'Добавьте первый отчёт, чтобы увидеть замеры.'}
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="chart-title" className="flex flex-col gap-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <h2 id="chart-title" className="text-xl font-semibold">
            Динамика
          </h2>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SegmentedControl label="Период" options={PERIODS} value={kind} onChange={setKind} />
            {kind === 'custom' && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <label className="sr-only" htmlFor="period-from">
                  Начало периода
                </label>
                <input
                  id="period-from"
                  type="date"
                  className={dateInput}
                  value={custom.from}
                  max={custom.to}
                  onChange={(e) => e.target.value && setCustom({ ...custom, from: e.target.value })}
                />
                <span aria-hidden className="text-ink-muted">
                  —
                </span>
                <label className="sr-only" htmlFor="period-to">
                  Конец периода
                </label>
                <input
                  id="period-to"
                  type="date"
                  className={dateInput}
                  value={custom.to}
                  min={custom.from}
                  max={today}
                  onChange={(e) => e.target.value && setCustom({ ...custom, to: e.target.value })}
                />
              </div>
            )}
          </div>
        </div>

        <MetricToggles available={available} selected={shown} onChange={setMetrics} />

        <div className="editorial-panel p-4 sm:p-6">
          {history.isError ? (
            <QueryError
              title="Не удалось загрузить замеры"
              error={history.error}
              retry={() => void history.refetch()}
            />
          ) : history.isLoading ? (
            <p role="status" className="py-10 text-center text-ink-muted">
              Загружаем график…
            </p>
          ) : inRange.length === 0 ? (
            <p className="py-16 text-center text-ink-muted">
              За выбранный период отчётов нет. Выберите другой период.
            </p>
          ) : (
            <ProgressChart
              reports={inRange}
              metrics={shown}
              caption={`Значения параметров с ${formatDate(range.from)} по ${formatDate(range.to)}`}
            />
          )}
        </div>
      </section>

      <section
        aria-labelledby="comments-title"
        className="grid gap-6 lg:grid-cols-[280px_1fr] lg:gap-12"
      >
        <div>
          <h2 id="comments-title" className="text-xl font-semibold">
            Комментарии тренера
          </h2>
          {trainer && (
            <div className="mt-4 flex items-center gap-3">
              <TrainerAvatar trainer={trainer} />
              <p className="text-sm font-semibold">{fullName(trainer)}</p>
            </div>
          )}
        </div>
        <ReportComments
          perPage={10}
          emptyText="Тренер ещё не оставил комментариев. Они появятся после первого отчёта."
        />
      </section>
    </div>
  );
}
