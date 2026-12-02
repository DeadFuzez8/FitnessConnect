import { CalendarDays, ChevronLeft, ChevronRight, Utensils } from 'lucide-react';
import { useState } from 'react';
import { useGetMyAssignmentQuery } from '@/entities/nutrition/api';
import {
  addDays,
  periodRange,
  planForRange,
  type NutritionPeriod,
} from '@/entities/nutrition/schedule';
import { DayPlanPreview } from '@/features/nutrition-preview/DayPlanPreview';
import { formatDate, formatDayMonth, toISODate } from '@/shared/lib/format';
import { isoDateSchema } from '@/shared/lib/schema';
import { Badge, Button, SegmentedControl, TextField } from '@/shared/ui';
import { QueryError } from '@/shared/ui/QueryError';

const periods = [
  { value: 'day', label: 'День' },
  { value: 'week', label: 'Неделя' },
  { value: 'month', label: 'Месяц' },
] as const;

export function ClientNutritionPage() {
  const query = useGetMyAssignmentQuery(undefined, { refetchOnMountOrArgChange: true });
  const assignment = query.currentData?.assignment;
  const today = toISODate(new Date());
  const [period, setPeriod] = useState<NutritionPeriod>('day');
  const [dateInput, setDateInput] = useState(today);
  const dateValid = isoDateSchema.safeParse(dateInput).success;
  const date = dateValid ? dateInput : today;
  const range = periodRange(period, date);
  const days = assignment ? planForRange(assignment, range.from, range.to) : [];
  const single = period === 'day' ? days[0] : undefined;

  return (
    <div className="max-w-6xl space-y-6">
      <header className="relative isolate overflow-hidden rounded-panel bg-night p-5 text-canvas sm:p-8">
        <div aria-hidden="true" className="editorial-graphic absolute inset-0 -z-10" />
        <h1 className="editorial-title flex flex-wrap items-center gap-x-4 gap-y-2">
          <Utensils aria-hidden className="size-7 text-accent sm:size-9" />
          План питания
        </h1>
      </header>
      {query.isError ? (
        <QueryError
          title="Не удалось загрузить план питания"
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : !query.currentData ? (
        <p role="status" className="text-ink-muted">
          Загружаем план питания…
        </p>
      ) : !assignment ? (
        <p className="editorial-panel p-5 text-ink-muted">Тренер пока не назначил план питания.</p>
      ) : (
        <>
          <div className="editorial-panel flex flex-wrap items-end justify-between gap-4 p-4 sm:p-5">
            <SegmentedControl
              label="Период питания"
              options={periods}
              value={period}
              onChange={setPeriod}
            />
            <div className="flex min-w-0 flex-wrap items-end gap-2">
              <Button
                size="md"
                variant="secondary"
                aria-label="Предыдущий период"
                icon={<ChevronLeft aria-hidden className="size-4" />}
                onClick={() => setDateInput(addDays(range.from, -1))}
              />
              <TextField
                label="Дата"
                type="date"
                value={dateInput}
                error={dateInput && !dateValid ? 'Выберите корректную дату.' : undefined}
                onChange={(event) => setDateInput(event.target.value)}
              />
              <Button
                size="md"
                variant="secondary"
                aria-label="Следующий период"
                icon={<ChevronRight aria-hidden className="size-4" />}
                onClick={() => setDateInput(addDays(range.to, 1))}
              />
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setDateInput(today);
                  setPeriod('day');
                }}
              >
                Сегодня
              </Button>
            </div>
          </div>
          <p
            role="status"
            className="flex items-center gap-2 border-b border-line pb-3 text-sm font-bold text-ink-muted"
          >
            <CalendarDays aria-hidden className="size-4 text-accent-text" />
            {period === 'day'
              ? formatDate(range.from)
              : `${formatDayMonth(range.from)} — ${formatDate(range.to)}`}
          </p>
          {single ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral">День {single.dayNumber}</Badge>
                {single.date === today && <Badge tone="accent">Сегодня</Badge>}
              </div>
              <DayPlanPreview plan={single.day} titleId="client-menu-title" />
            </>
          ) : days.length ? (
            <ol
              aria-label="Меню по датам"
              className="divide-y divide-line overflow-hidden editorial-panel"
            >
              {days.map(({ date: menuDate, dayNumber, day }) => (
                <li
                  key={menuDate}
                  className={`grid grid-cols-[minmax(5.5rem,0.35fr)_minmax(0,1fr)] items-start gap-3 p-4 sm:grid-cols-[140px_minmax(0,1fr)_auto] sm:items-center sm:p-5 ${menuDate === today ? 'bg-stone' : ''}`}
                >
                  <div>
                    <p className="font-extrabold tracking-tight">{formatDayMonth(menuDate)}</p>
                    <p className="text-sm text-ink-muted">День {dayNumber}</p>
                    {menuDate === today && (
                      <Badge tone="accent" className="mt-1">
                        Сегодня
                      </Badge>
                    )}
                  </div>
                  <div className="min-w-0 break-words">
                    <p className="font-semibold">{day.title}</p>
                    <p className="mt-1 text-sm text-ink-muted">
                      {day.meals.map((meal) => meal.title).join(' · ')}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="col-start-2 justify-self-start sm:col-start-auto"
                    aria-label={`Открыть меню на ${formatDate(menuDate)}`}
                    onClick={() => {
                      setDateInput(menuDate);
                      setPeriod('day');
                    }}
                  >
                    Открыть меню
                  </Button>
                </li>
              ))}
            </ol>
          ) : (
            <div className="space-y-3 editorial-panel p-5">
              <p className="text-ink-muted">План начнётся {formatDate(assignment.startDate)}.</p>
              <Button
                variant="secondary"
                onClick={() => {
                  setDateInput(assignment.startDate);
                  setPeriod('day');
                }}
              >
                Перейти к началу плана
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
