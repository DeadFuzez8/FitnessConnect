import { ArrowLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useGetReportsQuery } from '@/entities/report/api';
import { METRICS, photoAngles, type ProgressReport } from '@/entities/report/model';
import { ReportPhoto } from '@/features/report-photo/ReportPhoto';
import { paths, trainerReportPaths } from '@/routes/paths';
import { formatDate, formatNumber, toISODate } from '@/shared/lib/format';
import { Button, ButtonLink, Pagination, TextField } from '@/shared/ui';
import { QueryError } from '@/shared/ui/QueryError';

function ReportRow({ report, clientId }: { report: ProgressReport; clientId: string | undefined }) {
  const angle = photoAngles(report.photos)[0];
  const photoId = angle && report.photos[angle];
  return (
    <li>
      <Link
        to={clientId ? trainerReportPaths.detail(clientId, report.id) : paths.report(report.id)}
        className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-4 hover:bg-surface-muted sm:px-6"
      >
        <div className="min-w-0">
          <p className="font-semibold">Отчёт за {formatDate(report.date)}</p>
          <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {METRICS.map(({ key, label, unit }) => {
              const value = report[key];
              return value === undefined ? null : (
                <div key={key}>
                  <dt className="text-xs text-ink-muted">{label}</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatNumber(value)} {unit}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
        <div className="flex items-center gap-2">
          {angle && photoId && <ReportPhoto angle={angle} id={photoId} className="h-14 w-11" />}
          <ChevronRight aria-hidden className="size-5 text-ink-muted" />
        </div>
      </Link>
    </li>
  );
}

export function ReportsPage() {
  const { clientId } = useParams();
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const today = toISODate(new Date());
  const invalid = Boolean((from && to && from > to) || from > today || to > today);
  const reports = useGetReportsQuery(
    {
      page,
      perPage: 5,
      ...(clientId ? { clientId } : {}),
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    },
    { skip: invalid },
  );
  const data = reports.currentData;

  return (
    <div className="max-w-3xl space-y-6">
      <Link
        to={clientId ? paths.adminClient(clientId) : paths.progress}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" /> {clientId ? 'Карточка клиента' : 'Прогресс'}
      </Link>
      <header className="editorial-header flex flex-wrap items-center justify-between gap-4">
        <h1 className="editorial-title">Все отчёты</h1>
        {!clientId && <ButtonLink to={paths.newReport}>Добавить отчёт</ButtonLink>}
      </header>
      <fieldset className="flex flex-wrap items-end gap-3">
        <legend className="mb-2 text-sm font-semibold">Период замеров</legend>
        <TextField
          label="С даты"
          type="date"
          value={from}
          max={to || today}
          onChange={(event) => {
            setFrom(event.target.value);
            setPage(1);
          }}
        />
        <TextField
          label="По дату"
          type="date"
          value={to}
          min={from || undefined}
          max={today}
          error={invalid ? 'Укажите период в правильном порядке без будущих дат.' : undefined}
          onChange={(event) => {
            setTo(event.target.value);
            setPage(1);
          }}
        />
        {(from || to) && (
          <Button
            variant="ghost"
            onClick={() => {
              setFrom('');
              setTo('');
              setPage(1);
            }}
          >
            Сбросить
          </Button>
        )}
      </fieldset>
      {!invalid &&
        (reports.isError ? (
          <QueryError
            title="Не удалось загрузить отчёты"
            error={reports.error}
            retry={() => void reports.refetch()}
          />
        ) : !data ? (
          <p role="status" className="text-ink-muted">
            Загружаем отчёты…
          </p>
        ) : data.total === 0 ? (
          <p className="editorial-panel p-5 text-ink-muted">
            {from || to
              ? 'За этот период отчётов нет.'
              : clientId
                ? 'У клиента пока нет отчётов.'
                : 'Отчётов пока нет. Добавьте первые замеры.'}
          </p>
        ) : (
          <>
            <ul
              aria-label="Отчёты клиента"
              className="divide-y divide-line overflow-hidden editorial-panel"
            >
              {data.items.map((report) => (
                <ReportRow key={report.id} report={report} clientId={clientId} />
              ))}
            </ul>
            <Pagination
              page={page}
              totalPages={data.totalPages}
              onChange={setPage}
              label="Страницы отчётов"
              className="flex-wrap"
            />
          </>
        ))}
    </div>
  );
}
