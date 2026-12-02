import { useId } from 'react';
import { ArrowRight, Ruler } from 'lucide-react';
import { useGetMyProfileQuery } from '@/entities/client/api';
import { fullName } from '@/entities/client/model';
import { useGetReportsQuery } from '@/entities/report/api';
import { formatDate, formatNumber } from '@/shared/lib/format';
import { apiErrorMessage } from '@/shared/api/errors';
import { Button, ButtonLink, Notice } from '@/shared/ui';
import { ClientAvatar } from '@/features/client-avatar/ClientAvatar';
import { paths } from '@/routes/paths';
import { ProfileDetails } from './ProfileDetails';
import { ProfilePhotos } from './ProfilePhotos';

export function ClientProfilePage() {
  const profile = useGetMyProfileQuery();
  const reports = useGetReportsQuery({ page: 1, perPage: 1 });
  const client = profile.data;
  const avatarInputId = useId();
  const report = reports.data?.items[0];
  const measurements = [
    ['Рост', report?.height ?? client?.height, 'см'],
    ['Вес', report?.weight, 'кг'],
    ['Талия', report?.waist, 'см'],
    ['Бёдра', report?.hips, 'см'],
    ['Грудь', report?.chest, 'см'],
    ['Рука', report?.arm, 'см'],
    ['Нога', report?.leg, 'см'],
  ] as const;

  return (
    <div className="space-y-6 lg:space-y-8">
      <header className="relative isolate overflow-hidden rounded-panel bg-night px-5 py-6 text-canvas sm:p-9">
        <div aria-hidden="true" className="editorial-graphic absolute inset-0 -z-10" />
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          {client && (
            <label
              htmlFor={avatarInputId}
              className="cursor-pointer rounded-full bg-night-surface p-1.5"
              aria-hidden="true"
            >
              <ClientAvatar client={client} size="xl" />
            </label>
          )}
          <div className="min-w-0 flex-1">
            {client && (
              <p className="text-xs font-bold tracking-[0.09em] text-on-night-muted uppercase">
                Профиль
              </p>
            )}
            <h1 className="editorial-title mt-1">{client ? fullName(client) : 'Профиль'}</h1>
            {client && (
              <p className="mt-1 text-sm text-on-night-muted">
                В программе с {formatDate(client.registeredAt)}
              </p>
            )}
          </div>
        </div>
      </header>
      {client ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          <ProfileDetails client={client} />
          <section
            className="min-w-0 rounded-panel bg-stone p-5 sm:p-7"
            aria-labelledby="measurements-heading"
          >
            <div className="flex items-center gap-3">
              <Ruler aria-hidden className="size-5 text-accent-text" />
              <h2 id="measurements-heading" className="text-xl font-extrabold tracking-tight">
                Замеры
              </h2>
            </div>
            {report && (
              <p className="mt-2 text-sm text-ink-muted">Отчёт от {formatDate(report.date)}</p>
            )}
            <dl className="mt-4 grid grid-cols-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-2">
              {measurements.map(
                ([label, value, unit]) =>
                  value !== undefined && (
                    <div key={label} className="min-w-0 border-t border-ink/15 py-3">
                      <dt className="text-sm text-ink-muted">{label}</dt>
                      <dd className="mt-0.5 text-2xl leading-tight font-extrabold tracking-tight tabular-nums">
                        {formatNumber(value)}{' '}
                        <span className="text-sm font-semibold text-ink-muted">{unit}</span>
                      </dd>
                    </div>
                  ),
              )}
            </dl>
            {reports.isError ? (
              <>
                <Notice
                  live
                  tone="warning"
                  className="mt-3"
                  title={apiErrorMessage(reports.error)}
                />
                <Button variant="secondary" className="mt-3" onClick={() => void reports.refetch()}>
                  Повторить
                </Button>
              </>
            ) : reports.isLoading ? (
              <p role="status" className="mt-2 text-ink-muted">
                Загружаем замеры…
              </p>
            ) : (
              !report && <p className="mt-2 text-ink-muted">Отчётов с замерами пока нет.</p>
            )}
            <ButtonLink
              to={paths.progress}
              variant="ghost"
              className="mt-3"
              icon={<ArrowRight aria-hidden className="size-4" />}
            >
              Открыть динамику
            </ButtonLink>
          </section>
          <div className="min-w-0 lg:col-span-2">
            <ProfilePhotos client={client} avatarInputId={avatarInputId} />
          </div>
        </div>
      ) : profile.isError ? (
        <div className="space-y-3">
          <Notice live tone="warning" title="Не удалось загрузить профиль">
            {apiErrorMessage(profile.error)}
          </Notice>
          <Button variant="secondary" onClick={() => void profile.refetch()}>
            Повторить
          </Button>
        </div>
      ) : (
        <p role="status" className="text-ink-muted">
          Загружаем профиль…
        </p>
      )}
    </div>
  );
}
