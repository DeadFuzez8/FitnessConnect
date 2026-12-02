import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { useGetReportQuery } from '@/entities/report/api';
import { METRICS, photoAngles } from '@/entities/report/model';
import { ReportPhoto } from '@/features/report-photo/ReportPhoto';
import { useMarkReportSeen } from '@/features/trainer-report/useMarkReportSeen';
import { paths, trainerReportPaths } from '@/routes/paths';
import { formatDate, formatNumber } from '@/shared/lib/format';
import { QueryError } from '@/shared/ui/QueryError';
import { ReportComments } from '@/widgets/trainer-comments/ReportComments';

export function ReportPage() {
  const { clientId, reportId } = useParams();
  const query = useGetReportQuery(reportId ?? '', { skip: !reportId });
  const mismatch = clientId && query.currentData && query.currentData.clientId !== clientId;
  const report = mismatch ? undefined : query.currentData;
  const missing =
    mismatch || (query.error && 'status' in query.error && query.error.status === 404);
  const seen = useMarkReportSeen(clientId ? report : undefined);

  return (
    <div className="max-w-3xl space-y-6">
      <Link
        to={clientId ? trainerReportPaths.list(clientId) : paths.reports}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" /> Все отчёты
      </Link>
      <header className="editorial-header">
        <h1 className="editorial-title">
          {report ? `Отчёт за ${formatDate(report.date)}` : missing ? 'Отчёт не найден' : 'Отчёт'}
        </h1>
      </header>
      {missing ? (
        <p className="text-ink-muted">Возможно, ссылка устарела. Выберите отчёт из истории.</p>
      ) : query.isError ? (
        <QueryError
          title="Не удалось загрузить отчёт"
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : !report ? (
        <p role="status" className="text-ink-muted">
          Загружаем отчёт…
        </p>
      ) : (
        <>
          {seen.error && (
            <QueryError
              title="Не удалось отметить отчёт просмотренным"
              error={seen.error}
              retry={seen.retry}
            />
          )}
          <section className="editorial-panel p-5 sm:p-7" aria-labelledby="report-measurements">
            <h2 id="report-measurements" className="text-xl font-semibold">
              Замеры
            </h2>
            <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {METRICS.map(({ key, label, unit }) => {
                const value = report[key];
                return value === undefined ? null : (
                  <div key={key}>
                    <dt className="text-sm text-ink-muted">{label}</dt>
                    <dd className="mt-1 font-semibold tabular-nums">
                      {formatNumber(value)} {unit}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>
          {photoAngles(report.photos).length > 0 && (
            <section aria-labelledby="report-photos">
              <h2 id="report-photos" className="text-xl font-semibold">
                Фото отчёта
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photoAngles(report.photos).map((angle) => {
                  const id = report.photos[angle];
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
            </section>
          )}
          <section aria-labelledby="report-comments">
            <h2 id="report-comments" className="mb-4 text-xl font-semibold">
              Комментарии тренера
            </h2>
            <ReportComments
              key={report.id}
              {...(clientId ? { clientId } : {})}
              reportId={report.id}
              perPage={10}
              emptyText="К этому отчёту пока нет комментариев."
            />
          </section>
        </>
      )}
    </div>
  );
}
