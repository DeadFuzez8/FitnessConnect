import { ChevronRight, CircleDot, Clock, Search, Star } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useGetClientsQuery, useSetStarredMutation } from '@/entities/client/api';
import { fullName, initials, type Client } from '@/entities/client/model';
import { TrainerProfile } from '@/features/trainer-profile/TrainerProfile';
import { useGetTrainerQuery } from '@/entities/trainer/api';
import { paths } from '@/routes/paths';
import { cn } from '@/shared/lib/cn';
import {
  formatDateShort,
  formatDayMonth,
  formatDaysAgo,
  plural,
  toISODate,
} from '@/shared/lib/format';
import { apiErrorMessage } from '@/shared/api/errors';
import { QueryError } from '@/shared/ui/QueryError';
import { Avatar, Badge, controlClass, Notice, SegmentedControl } from '@/shared/ui';
import type { ClientListItem } from '@/entities/client/status';

type Tab = 'active' | 'new';

function Status({ row }: { row: ClientListItem }) {
  if (row.unseenCount > 0) {
    return (
      <Badge tone="accent" icon={<CircleDot aria-hidden className="size-3" />}>
        {row.unseenCount === 1
          ? 'Новый отчёт'
          : `${row.unseenCount} ${plural(row.unseenCount, ['новый отчёт', 'новых отчёта', 'новых отчётов'])}`}
      </Badge>
    );
  }
  if (row.stale) {
    return (
      <Badge tone="warning" icon={<Clock aria-hidden className="size-3" />}>
        {row.daysSinceReport === null
          ? 'Ещё нет отчётов'
          : `Нет отчёта ${row.daysSinceReport} ${plural(row.daysSinceReport, ['день', 'дня', 'дней'])}`}
      </Badge>
    );
  }
  return <span className="text-sm text-ink-muted">Всё просмотрено</span>;
}

function ClientListRow({
  row,
  onToggleStar,
  pending,
}: {
  row: ClientListItem;
  onToggleStar: () => void;
  pending: boolean;
}) {
  const { client, lastReportDate } = row;
  const today = toISODate(new Date());
  const name = fullName(client);
  return (
    <li className="relative grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 border-b border-line px-4 py-3.5 transition-colors hover:bg-surface-muted/60 md:grid-cols-[minmax(0,1fr)_190px_150px_40px_20px] md:gap-x-4 md:px-5">
      <div className="col-span-2 flex min-w-0 items-center gap-3 md:col-span-1">
        <Avatar initials={initials(client)} name={name} decorative />
        <div className="min-w-0">
          <Link
            to={paths.adminClient(client.id)}
            className="font-semibold after:absolute after:inset-0 hover:text-accent-text"
          >
            {name}
          </Link>
          <p className="truncate text-sm text-ink-muted">{client.goal}</p>
        </div>
      </div>
      <div className="col-start-2 row-start-2 flex flex-wrap items-center gap-x-3 gap-y-1 md:col-start-auto md:row-start-auto">
        <Status row={row} />
        <span className="text-sm text-ink-muted md:hidden">
          {lastReportDate ? `отчёт ${formatDateShort(lastReportDate)}` : ''}
        </span>
      </div>
      <p className="hidden text-sm md:block">
        {lastReportDate ? (
          <>
            <span className="font-medium">{formatDayMonth(lastReportDate)}</span>
            <span className="block text-ink-muted">{formatDaysAgo(lastReportDate, today)}</span>
          </>
        ) : (
          <span className="text-ink-muted">—</span>
        )}
      </p>
      <button
        type="button"
        onClick={onToggleStar}
        disabled={pending}
        aria-pressed={client.starred}
        aria-label={client.starred ? `Убрать ${name} из «В работе»` : `Взять ${name} в работу`}
        title={client.starred ? 'Убрать из «В работе»' : 'Взять в работу'}
        className="relative z-10 col-start-3 row-span-2 row-start-1 inline-flex size-10 items-center justify-center rounded-control text-ink-muted hover:bg-surface-muted hover:text-ink md:col-start-auto md:row-span-1 md:row-start-auto"
      >
        <Star
          aria-hidden
          className={cn('size-5', client.starred && 'fill-accent text-accent')}
          strokeWidth={1.75}
        />
      </button>
      <ChevronRight aria-hidden className="hidden size-5 text-ink-muted md:block" />
    </li>
  );
}

export function AdminPage() {
  const clients = useGetClientsQuery({ tab: 'all' });
  const trainer = useGetTrainerQuery();
  const [setStarred, star] = useSetStarredMutation();
  const [tab, setTab] = useState<Tab>('active');
  const [query, setQuery] = useState('');
  const [announcement, setAnnouncement] = useState('');

  const rows = clients.currentData ?? [];
  const active = rows.filter((r) => r.client.starred);
  const fresh = rows.filter((r) => !r.client.starred);
  const q = query.trim().toLowerCase();
  const visible = (tab === 'active' ? active : fresh).filter(
    (r) => !q || fullName(r.client).toLowerCase().includes(q),
  );
  const waiting = active.reduce((sum, row) => sum + row.unseenCount, 0);

  const toggleStar = async (client: Client) => {
    const result = await setStarred({ id: client.id, starred: !client.starred });
    if ('error' in result) return;
    setAnnouncement(
      `${fullName(client)}: ${client.starred ? 'перенесён в «Новые»' : 'взят в работу'}`,
    );
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10 2xl:grid-cols-[minmax(0,1fr)_340px] 2xl:gap-12">
      <div className="min-w-0">
        <header className="editorial-header">
          <h1 className="editorial-title">Клиенты</h1>
          <p className="mt-2 text-ink-muted">
            {waiting > 0
              ? `${waiting} ${plural(waiting, ['отчёт ждёт', 'отчёта ждут', 'отчётов ждут'])} вашего комментария`
              : 'Все отчёты просмотрены'}
            {fresh.length > 0 &&
              `, ${fresh.length} ${plural(fresh.length, ['новый клиент', 'новых клиента', 'новых клиентов'])}`}
          </p>
        </header>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SegmentedControl
            label="Список клиентов"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'active', label: `В работе · ${active.length}` },
              { value: 'new', label: `Новые · ${fresh.length}` },
            ]}
          />
          <div className="relative sm:w-64">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
            />
            <label htmlFor="client-search" className="sr-only">
              Поиск по имени
            </label>
            <input
              id="client-search"
              type="search"
              placeholder="Поиск по имени"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={cn(controlClass(false), 'h-10 pl-9')}
            />
          </div>
        </div>

        <div className="mt-4 overflow-hidden editorial-panel">
          <div
            aria-hidden
            className="hidden grid-cols-[minmax(0,1fr)_190px_150px_40px_20px] gap-x-4 border-b border-line bg-surface-muted px-5 py-2 text-xs font-semibold text-ink-muted md:grid"
          >
            <span>Клиент</span>
            <span>Статус</span>
            <span>Последний отчёт</span>
            <span className="col-span-2">В работе</span>
          </div>
          {clients.isError ? (
            <div className="p-5">
              <QueryError
                title="Не удалось загрузить клиентов"
                error={clients.error}
                retry={() => void clients.refetch()}
              />
            </div>
          ) : !clients.currentData ? (
            <p role="status" className="p-5 text-ink-muted">
              Загружаем клиентов…
            </p>
          ) : visible.length > 0 ? (
            <ul aria-label={tab === 'active' ? 'Клиенты в работе' : 'Новые клиенты'}>
              {visible.map((row) => (
                <ClientListRow
                  key={row.client.id}
                  row={row}
                  pending={star.isLoading || clients.isFetching}
                  onToggleStar={() => void toggleStar(row.client)}
                />
              ))}
            </ul>
          ) : (
            <p className="px-5 py-12 text-center text-ink-muted">
              {q
                ? `Никого не нашли по запросу «${query.trim()}»`
                : tab === 'active'
                  ? 'Нет клиентов в работе. Отметьте звёздочкой новых клиентов.'
                  : 'Новых клиентов нет.'}
            </p>
          )}
        </div>
        {star.isError && (
          <Notice tone="warning" live className="mt-3" title={apiErrorMessage(star.error)} />
        )}
        <p role="status" className="sr-only">
          {announcement}
        </p>
        {tab === 'new' && visible.length > 0 && (
          <p className="mt-3 text-sm text-ink-muted">
            Звёздочка переносит клиента в «В работе». Обычно это делают после назначения плана.
          </p>
        )}
      </div>

      <aside aria-label="Профиль тренера" className="max-w-xl 2xl:max-w-none 2xl:pt-[52px]">
        {trainer.currentData ? (
          <TrainerProfile trainer={trainer.currentData} />
        ) : trainer.isError ? (
          <QueryError
            title="Не удалось загрузить профиль тренера"
            error={trainer.error}
            retry={() => void trainer.refetch()}
          />
        ) : (
          <p role="status" className="text-ink-muted">
            Загружаем профиль тренера…
          </p>
        )}
      </aside>
    </div>
  );
}
