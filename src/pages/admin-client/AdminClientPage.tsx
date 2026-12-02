import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronRight, CircleDot, Salad, Star, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router';
import { z } from 'zod';
import { EXPERIENCE_LABELS, fullName, initials, type Client } from '@/entities/client/model';
import { useGetClientQuery, useSetStarredMutation } from '@/entities/client/api';
import { useAddCommentMutation } from '@/entities/comment/api';
import { useGetReportsQuery } from '@/entities/report/api';
import { useMarkReportSeen } from '@/features/trainer-report/useMarkReportSeen';
import { ReportPhoto } from '@/features/report-photo/ReportPhoto';
import {
  isNewReport,
  METRICS,
  metricMeta,
  photoAngles,
  type MetricKey,
  type ProgressReport,
} from '@/entities/report/model';
import { filterByRange, resolvePeriod, type PeriodKind } from '@/entities/report/progress';
import { apiErrorMessage, apiFieldErrors } from '@/shared/api/errors';
import { QueryError } from '@/shared/ui/QueryError';
import { paths, trainerReportPaths } from '@/routes/paths';
import { cn } from '@/shared/lib/cn';
import {
  formatDate,
  formatDayMonth,
  formatDelta,
  formatNumber,
  plural,
  toISODate,
} from '@/shared/lib/format';
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Notice,
  SegmentedControl,
  SelectField,
  TextArea,
  TextField,
} from '@/shared/ui';
import { MetricToggles } from '@/widgets/progress-chart/MetricToggles';
import { ProgressChart } from '@/widgets/progress-chart/ProgressChart';
import { ReportComments } from '@/widgets/trainer-comments/ReportComments';

const PERIODS = [
  { value: 'month', label: 'Месяц' },
  { value: 'year', label: 'Год' },
  { value: 'custom', label: 'Свой период' },
] as const;

function Questionnaire({ client }: { client: Client }) {
  return (
    <section aria-labelledby="q-title" className="flex flex-col gap-6">
      <h2 id="q-title" className="text-lg font-semibold">
        Анкета
      </h2>
      {client.limitations ? (
        <div className="rounded-panel border border-[#E5CFAE] bg-[#FBF4E8] p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-warning">
            <TriangleAlert aria-hidden className="size-4" />
            Ограничения
          </p>
          <p className="mt-2 text-[15px] leading-relaxed">{client.limitations}</p>
        </div>
      ) : (
        <p className="text-[15px]">
          <span className="font-semibold">Ограничений нет</span>
          <span className="text-ink-muted"> — указано клиентом</span>
        </p>
      )}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-5 text-[15px]">
        <div className="col-span-2">
          <dt className="text-sm text-ink-muted">Цель</dt>
          <dd className="mt-1 leading-relaxed">{client.goal}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-muted">Возраст</dt>
          <dd className="mt-1">
            {client.age} {plural(client.age, ['год', 'года', 'лет'])}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-ink-muted">Опыт</dt>
          <dd className="mt-1">{EXPERIENCE_LABELS[client.experience]}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-sm text-ink-muted">Питание сейчас</dt>
          <dd className="mt-1 leading-relaxed">
            {client.currentDiet ?? <span className="text-ink-muted">Не указано</span>}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-sm text-ink-muted">Контакты</dt>
          <dd className="mt-1 flex flex-col gap-0.5">
            <span>{client.email}</span>
            {client.phone && <span>{client.phone}</span>}
          </dd>
        </div>
      </dl>
    </section>
  );
}

function LastReport({
  report,
  previous,
  photoReport,
}: {
  report: ProgressReport;
  previous: ProgressReport | undefined;
  photoReport: ProgressReport | undefined;
}) {
  const keys = METRICS.map((m) => m.key).filter((k) => typeof report[k] === 'number');
  return (
    <section aria-labelledby="last-title">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="last-title" className="text-xl font-semibold">
          Отчёт {formatDayMonth(report.date)}
        </h2>
        {isNewReport(report) && (
          <Badge tone="accent" icon={<CircleDot aria-hidden className="size-3" />}>
            Новый
          </Badge>
        )}
      </div>
      <div className="mt-4 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
        <table className="w-full self-start text-left text-[15px] tabular-nums">
          <caption className="sr-only">
            Замеры {formatDate(report.date)} и изменение к прошлому отчёту
          </caption>
          <thead>
            <tr className="border-b border-ink text-sm text-ink-muted">
              <th scope="col" className="py-2 font-semibold">
                Параметр
              </th>
              <th scope="col" className="py-2 text-right font-semibold">
                Сейчас
              </th>
              <th scope="col" className="py-2 text-right font-semibold">
                {previous ? `К ${formatDayMonth(previous.date)}` : 'Изменение'}
              </th>
            </tr>
          </thead>
          <tbody>
            {keys.map((k) => {
              const meta = metricMeta(k);
              const now = report[k] as number;
              const before = previous?.[k];
              return (
                <tr key={k} className="border-b border-line">
                  <th scope="row" className="py-2.5 font-medium">
                    {meta.label}
                  </th>
                  <td className="py-2.5 text-right font-semibold">
                    {formatNumber(now)}{' '}
                    <span className="font-normal text-ink-muted">{meta.unit}</span>
                  </td>
                  <td className="py-2.5 text-right">
                    {typeof before === 'number' ? (
                      formatDelta(now - before)
                    ) : (
                      <span className="text-ink-muted">не мерили</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {photoReport && (
          <div>
            <p className="text-sm text-ink-muted">
              {photoReport.id === report.id
                ? 'Фото отчёта'
                : `Последние фото: ${formatDayMonth(photoReport.date)}`}
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {photoAngles(photoReport.photos).map((angle) => {
                const id = photoReport.photos[angle];
                return (
                  id && (
                    <ReportPhoto
                      key={angle}
                      angle={angle}
                      id={id}
                      className="aspect-[3/4] w-full"
                    />
                  )
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

const commentSchema = z.object({
  reportId: z.string().min(1, 'Выберите отчёт'),
  text: z.string().trim().min(5, 'Напишите хотя бы пару слов').max(1000, 'Не больше 1000 символов'),
});
type CommentValues = z.infer<typeof commentSchema>;

function CommentForm({ reports }: { reports: readonly ProgressReport[] }) {
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState<string>();
  const [addComment] = useAddCommentMutation();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isValid, isSubmitting },
  } = useForm<CommentValues>({
    resolver: zodResolver(commentSchema),
    mode: 'onChange',
    defaultValues: { reportId: reports[0]?.id ?? '', text: '' },
  });

  async function submit(values: CommentValues) {
    setMessage(undefined);
    setSent(false);
    try {
      await addComment(values).unwrap();
      reset({ reportId: values.reportId, text: '' });
      setSent(true);
    } catch (error) {
      const fields = apiFieldErrors(error);
      for (const name of ['reportId', 'text'] as const) {
        const message = fields[name];
        if (message) setError(name, { type: 'server', message });
      }
      setMessage(apiErrorMessage(error));
    }
  }

  return (
    <form
      noValidate
      aria-labelledby="new-comment-title"
      onSubmit={(e) => void handleSubmit(submit)(e)}
      className="editorial-panel p-5"
    >
      <h2 id="new-comment-title" className="font-semibold">
        Комментарий к отчёту
      </h2>
      <div className="mt-4 flex flex-col gap-4">
        <SelectField
          label="Отчёт"
          containerClassName="sm:max-w-xs"
          disabled={isSubmitting}
          options={reports.map((r, i) => ({
            value: r.id,
            label: `${formatDate(r.date)}${i === 0 ? ' — последний' : ''}`,
          }))}
          error={errors.reportId?.message}
          {...register('reportId')}
        />
        <TextArea
          label="Текст"
          rows={3}
          readOnly={isSubmitting}
          hint="Клиент увидит комментарий под графиком прогресса"
          error={errors.text?.message}
          {...register('text', { onChange: () => setSent(false) })}
        />
        {message && <Notice live tone="warning" title={message} />}
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={!isValid} loading={isSubmitting}>
            Отправить комментарий
          </Button>
          {sent && (
            <p role="status" className="text-sm text-success">
              Комментарий отправлен клиенту.
            </p>
          )}
        </div>
      </div>
    </form>
  );
}

export function AdminClientPage() {
  const { clientId = '' } = useParams();
  const clientQuery = useGetClientQuery(clientId, { skip: !clientId });
  const found = clientQuery.currentData;
  const reportsQuery = useGetReportsQuery({ clientId }, { skip: !found });
  const [setStarred, star] = useSetStarredMutation();
  const [kind, setKind] = useState<PeriodKind>('year');
  const today = toISODate(new Date());
  const [custom, setCustom] = useState(() => resolvePeriod({ kind: 'year' }, today));
  const seen = useMarkReportSeen(reportsQuery.currentData?.items[0]);
  const [metrics, setMetrics] = useState<MetricKey[]>(['weight', 'waist', 'hips']);

  if (!found) {
    if (!clientQuery.isError)
      return (
        <p role="status" className="py-10 text-ink-muted">
          Загружаем карточку клиента…
        </p>
      );
    const error = clientQuery.error;
    if (!error || !('status' in error) || error.status !== 404) {
      return (
        <QueryError
          title="Не удалось загрузить карточку клиента"
          error={clientQuery.error}
          retry={() => void clientQuery.refetch()}
        />
      );
    }
    return (
      <div className="max-w-xl py-10">
        <h1 className="editorial-title">Клиент не найден</h1>
        <p className="mt-3 text-ink-muted">Возможно, ссылка устарела.</p>
        <Link
          to={paths.admin}
          className="mt-6 inline-block font-semibold text-accent-text hover:underline"
        >
          К списку клиентов
        </Link>
      </div>
    );
  }

  const client = found;
  const name = fullName(client);
  const reports = reportsQuery.currentData?.items ?? [];
  const starred = client.starred;
  const latest = reports[0];
  const photoReport = reports.find((r) => photoAngles(r.photos).length > 0);
  const range = resolvePeriod({ kind, ...custom }, today);
  const inRange = filterByRange(reports, range);
  const available = METRICS.map((m) => m.key).filter((k) =>
    inRange.some((r) => typeof r[k] === 'number'),
  );
  const shown = metrics.filter((k) => available.includes(k));

  return (
    <div>
      <nav aria-label="Навигация по разделу" className="text-sm">
        <ol className="flex items-center gap-1.5 text-ink-muted">
          <li>
            <Link to={paths.admin} className="font-semibold hover:text-ink">
              Клиенты
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight className="size-3.5" />
          </li>
          <li aria-current="page" className="text-ink">
            {name}
          </li>
        </ol>
      </nav>

      <header className="editorial-header mt-5 flex flex-col gap-5 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <Avatar initials={initials(client)} name={name} size="lg" decorative />
          <div>
            <h1 className="editorial-title">{name}</h1>
            <p className="mt-1 text-sm text-ink-muted">
              С {formatDate(client.registeredAt)} · {reports.length}{' '}
              {plural(reports.length, ['отчёт', 'отчёта', 'отчётов'])}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 md:ml-auto">
          <ButtonLink to={paths.adminChat(client.id)} variant="secondary">
            Написать
          </ButtonLink>
          <Button
            variant="secondary"
            aria-pressed={starred}
            loading={star.isLoading}
            onClick={() => void setStarred({ id: client.id, starred: !starred })}
            icon={
              <Star
                aria-hidden
                className={cn('size-4', starred && 'fill-accent text-accent')}
                strokeWidth={1.75}
              />
            }
          >
            {starred ? 'В работе' : 'Взять в работу'}
          </Button>
          <ButtonLink
            to={paths.adminAssignNutrition(client.id)}
            icon={<Salad aria-hidden className="size-4" />}
          >
            Добавить план питания
          </ButtonLink>
        </div>
      </header>

      {star.isError && (
        <Notice live tone="warning" className="mt-4" title={apiErrorMessage(star.error)} />
      )}
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12">
        <aside className="lg:sticky lg:top-8 lg:self-start">
          <Questionnaire client={client} />
        </aside>

        <div className="flex min-w-0 flex-col gap-10">
          <section className="editorial-panel p-5 sm:p-7" aria-labelledby="intake-photos">
            <h2 id="intake-photos" className="text-xl font-extrabold tracking-tight">
              Стартовые фото из анкеты
            </h2>
            {photoAngles(client.photos).length ? (
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photoAngles(client.photos).map((angle) => {
                  const id = client.photos[angle];
                  const label = { front: 'Спереди', side: 'Сбоку', back: 'Со спины' }[angle];
                  return (
                    id && (
                      <li key={angle}>
                        <ReportPhoto
                          angle={angle}
                          id={id}
                          className="aspect-[3/4] w-full bg-surface-muted object-contain"
                        />
                        <p className="mt-2 text-sm font-semibold">{label}</p>
                      </li>
                    )
                  );
                })}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-ink-muted">Клиент пока не добавил фото в анкету.</p>
            )}
          </section>
          {reportsQuery.isError ? (
            <QueryError
              title="Не удалось загрузить отчёты"
              error={reportsQuery.error}
              retry={() => void reportsQuery.refetch()}
            />
          ) : !reportsQuery.currentData ? (
            <p role="status" className="text-ink-muted">
              Загружаем отчёты…
            </p>
          ) : latest ? (
            <>
              <LastReport report={latest} previous={reports[1]} photoReport={photoReport} />
              <div>
                <ButtonLink variant="secondary" to={trainerReportPaths.list(client.id)}>
                  Все отчёты
                </ButtonLink>
                {seen.error && (
                  <div className="mt-3">
                    <QueryError
                      title="Не удалось отметить отчёт просмотренным"
                      error={seen.error}
                      retry={seen.retry}
                    />
                  </div>
                )}
              </div>
              <CommentForm key={client.id} reports={reports} />
            </>
          ) : (
            <Notice title="Отчётов пока нет">
              Клиент заполнил анкету, первый отчёт придёт после назначения плана.
            </Notice>
          )}

          {reports.length > 1 && (
            <section aria-labelledby="dyn-title" className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="dyn-title" className="text-xl font-semibold">
                  Динамика
                </h2>
                <SegmentedControl
                  label="Период"
                  size="sm"
                  options={PERIODS}
                  value={kind}
                  onChange={setKind}
                />
              </div>
              {kind === 'custom' && (
                <div className="flex flex-wrap gap-3">
                  <TextField
                    label="Начало периода"
                    type="date"
                    max={custom.to}
                    value={custom.from}
                    onChange={(event) => {
                      if (event.target.value && event.target.value <= custom.to)
                        setCustom({ ...custom, from: event.target.value });
                    }}
                  />
                  <TextField
                    label="Конец периода"
                    type="date"
                    min={custom.from}
                    max={today}
                    value={custom.to}
                    onChange={(event) => {
                      if (
                        event.target.value &&
                        event.target.value >= custom.from &&
                        event.target.value <= today
                      )
                        setCustom({ ...custom, to: event.target.value });
                    }}
                  />
                </div>
              )}
              <MetricToggles available={available} selected={shown} onChange={setMetrics} />
              <div className="editorial-panel p-4">
                {inRange.length ? (
                  <ProgressChart
                    reports={inRange}
                    metrics={shown}
                    height={260}
                    caption={`Замеры ${name} с ${formatDate(range.from)} по ${formatDate(range.to)}`}
                  />
                ) : (
                  <p className="py-10 text-center text-ink-muted">
                    За выбранный период отчётов нет.
                  </p>
                )}
              </div>
            </section>
          )}

          <section aria-labelledby="hist-title">
            <h2 id="hist-title" className="mb-4 text-xl font-semibold">
              Ваши комментарии
            </h2>
            <ReportComments
              key={client.id}
              clientId={client.id}
              perPage={5}
              emptyText="Комментариев пока нет."
            />
          </section>
        </div>
      </div>
    </div>
  );
}
