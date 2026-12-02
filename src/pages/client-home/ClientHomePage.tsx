import { ArrowRight, CalendarDays, Mail, Phone, Plus, Utensils } from 'lucide-react';
import { Link } from 'react-router';
import { useGetMyProfileQuery } from '@/entities/client/api';
import { fullName } from '@/entities/client/model';
import { useGetMyAssignmentQuery } from '@/entities/nutrition/api';
import { plainText } from '@/entities/nutrition/model';
import { addDays, planForRange } from '@/entities/nutrition/schedule';
import { useGetReportsQuery } from '@/entities/report/api';
import { metricMeta } from '@/entities/report/model';
import { filterByRange, metricChanges, resolvePeriod } from '@/entities/report/progress';
import { useGetTrainerQuery } from '@/entities/trainer/api';
import { paths } from '@/routes/paths';
import { formatDayMonth, formatDelta, formatNumber, toISODate } from '@/shared/lib/format';
import { ButtonLink } from '@/shared/ui';
import { TrainerAvatar } from '@/features/trainer-profile/TrainerAvatar';
import { QueryError } from '@/shared/ui/QueryError';

export function ClientHomePage() {
  const profile = useGetMyProfileQuery();
  const trainerQuery = useGetTrainerQuery();
  const reportsQuery = useGetReportsQuery({});
  const nutrition = useGetMyAssignmentQuery();
  const client = profile.data;
  const trainer = trainerQuery.data;
  const reports = reportsQuery.data?.items ?? [];
  const latest = reports[0];
  const today = toISODate(new Date());
  const month = resolvePeriod({ kind: 'month' }, today);
  const keys = ['weight', 'waist', 'hips'] as const;
  const recentReports = filterByRange(reports, month);
  const changes = metricChanges(recentReports.length ? recentReports : reports.slice(0, 1), keys);
  const assignment = nutrition.data?.assignment;
  const todayPlan = assignment ? planForRange(assignment, today, today)[0] : undefined;
  const nextReport = latest ? addDays(latest.date, 7) : undefined;

  return (
    <div className="flex flex-col gap-7 md:gap-9">
      <header className="editorial-header">
        <p className="editorial-kicker">Личный кабинет</p>
        <h1 className="editorial-title mt-2 text-[clamp(2.25rem,6.25vw,5.5rem)]">
          {client ? `Привет, ${client.firstName}!` : 'Главная'}
        </h1>
        {profile.isError && (
          <QueryError
            title="Не удалось загрузить профиль"
            error={profile.error}
            retry={() => void profile.refetch()}
          />
        )}
      </header>

      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.95fr)_minmax(0,1fr)] lg:gap-8">
        <div className="grid gap-7">
          <section
            aria-labelledby="today-title"
            className="relative isolate overflow-hidden rounded-panel bg-night px-5 py-6 text-canvas sm:p-9 xl:p-11"
          >
            <div aria-hidden="true" className="editorial-graphic absolute inset-0 -z-10" />
            <p className="flex items-center gap-2 text-sm font-semibold text-on-night-muted">
              <CalendarDays aria-hidden className="size-4 text-accent" /> Сегодня ·{' '}
              {formatDayMonth(today)}
            </p>
            <h2
              id="today-title"
              className="mt-5 max-w-[13ch] text-[clamp(2.125rem,5vw,4.25rem)] leading-[1.02] font-extrabold tracking-editorial"
            >
              Новый отчёт о прогрессе
            </h2>
            <p className="mt-4 max-w-[34ch] text-sm leading-relaxed text-on-night-muted sm:text-base">
              {nextReport && nextReport >= today
                ? `Следующий отчёт — ${formatDayMonth(nextReport)}. Подготовьте свежие замеры.`
                : 'Запишите текущие замеры, чтобы отслеживать динамику.'}
            </p>
            <ButtonLink
              className="mt-6 sm:mt-8"
              size="lg"
              variant="inverse"
              to={paths.newReport}
              icon={<Plus aria-hidden className="size-5" />}
            >
              Добавить отчёт
            </ButtonLink>
          </section>

          <section aria-labelledby="home-progress-title">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
              <h2
                id="home-progress-title"
                className="text-2xl font-bold tracking-tight sm:text-3xl"
              >
                Ваш прогресс
              </h2>
              <Link className="editorial-link" to={paths.progress}>
                Вся динамика <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
            {reportsQuery.isError ? (
              <QueryError
                title="Не удалось загрузить замеры"
                error={reportsQuery.error}
                retry={() => void reportsQuery.refetch()}
              />
            ) : reportsQuery.isLoading ? (
              <p role="status" className="mt-4 text-sm text-ink-muted">
                Загружаем замеры…
              </p>
            ) : latest ? (
              <>
                <p className="mt-1 text-sm text-ink-muted">
                  Замеры от {formatDayMonth(latest.date)}
                  {changes.some(({ change }) => change !== null) && ' · изменения за месяц'}
                </p>
                <dl className="mt-4 grid grid-cols-3 divide-x divide-line overflow-hidden editorial-panel">
                  {changes.map(({ key, latest: value, change }) => {
                    const { label, unit } = metricMeta(key);
                    return (
                      <div key={key} className="min-w-0 px-2.5 py-4 sm:px-6 sm:py-5">
                        <dt className="text-sm font-semibold text-ink-muted">{label}</dt>
                        <dd className="mt-1 font-bold tabular-nums">
                          <span className="text-xl tracking-tight sm:text-4xl">
                            {formatNumber(value)}
                          </span>{' '}
                          <span className="text-xs text-ink-muted sm:text-sm">{unit}</span>
                        </dd>
                        {change !== null && (
                          <dd className="mt-1 text-xs font-semibold text-accent-text sm:text-sm">
                            {formatDelta(change)} {unit}
                          </dd>
                        )}
                      </div>
                    );
                  })}
                </dl>
              </>
            ) : (
              <p className="mt-4 text-sm text-ink-muted">
                Добавьте первый отчёт, чтобы увидеть замеры.
              </p>
            )}
          </section>
        </div>

        <div className="grid gap-5">
          <section
            aria-labelledby="home-trainer-title"
            className="rounded-panel bg-stone p-5 sm:p-7"
          >
            <h2 id="home-trainer-title" className="text-sm font-semibold text-ink-muted">
              Ваш тренер
            </h2>
            {trainerQuery.isError ? (
              <QueryError
                title="Не удалось загрузить контакты"
                error={trainerQuery.error}
                retry={() => void trainerQuery.refetch()}
              />
            ) : trainer ? (
              <>
                <div className="mt-4 flex items-center gap-3">
                  <TrainerAvatar trainer={trainer} size="lg" />
                  <p className="text-xl leading-tight font-bold tracking-tight sm:text-2xl">
                    {fullName(trainer)}
                  </p>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-ink">{trainer.about}</p>
                <dl className="mt-5 grid gap-3 border-t border-ink/15 pt-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Phone aria-hidden className="size-4 shrink-0 text-ink-muted" />
                    <dt className="sr-only">Телефон тренера</dt>
                    <dd>{trainer.phone}</dd>
                  </div>
                  <div className="flex min-w-0 items-center gap-2">
                    <Mail aria-hidden className="size-4 shrink-0 text-ink-muted" />
                    <dt className="sr-only">Почта тренера</dt>
                    <dd className="min-w-0 wrap-anywhere">{trainer.email}</dd>
                  </div>
                </dl>
              </>
            ) : (
              <p role="status" className="mt-4 text-sm text-ink-muted">
                Загружаем контакты…
              </p>
            )}
          </section>

          <section aria-labelledby="home-nutrition-title" className="editorial-panel p-5 sm:p-7">
            <div className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-control bg-accent-soft text-accent-text">
                <Utensils aria-hidden className="size-4" />
              </span>
              <h2 id="home-nutrition-title" className="text-lg font-bold">
                План питания
              </h2>
            </div>
            {nutrition.isError ? (
              <QueryError
                title="Не удалось загрузить питание"
                error={nutrition.error}
                retry={() => void nutrition.refetch()}
              />
            ) : nutrition.isLoading ? (
              <p role="status" className="mt-3 text-sm text-ink-muted">
                Загружаем план…
              </p>
            ) : todayPlan ? (
              <details className="mt-3 text-sm">
                <summary className="min-h-9 cursor-pointer py-2 font-semibold text-ink">
                  {todayPlan.day.title}
                </summary>
                <dl className="mt-2 grid gap-3 border-t border-line pt-3">
                  {todayPlan.day.meals.map((meal) => (
                    <div key={meal.id}>
                      <dt className="font-bold">{meal.title}</dt>
                      <dd className="mt-1 whitespace-pre-line text-ink-muted">
                        {plainText(meal.content)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </details>
            ) : (
              <p className="mt-3 text-sm text-ink-muted">На сегодня плана нет.</p>
            )}
            {assignment && (
              <Link className="editorial-link mt-3" to={paths.nutrition}>
                Открыть календарь питания <ArrowRight aria-hidden className="size-4" />
              </Link>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
