import { Apple, House, LineChart, MessageCircle, UserRound } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router';
import { CHAT_REFRESH_MS, useGetConversationsQuery } from '@/entities/chat/api';
import { useGetMyProfileQuery } from '@/entities/client/api';
import { fullName, initials } from '@/entities/client/model';
import { paths } from '@/routes/paths';
import { cn } from '@/shared/lib/cn';
import { Avatar, Logo } from '@/shared/ui';
import { PrototypeBanner } from './PrototypeBanner';
import { SignOutButton } from './SignOutButton';
import { AccessNotice } from './AccessNotice';

const NAV = [
  { to: paths.home, label: 'Главная', icon: House, end: true },
  { to: paths.me, label: 'Профиль', icon: UserRound, end: true },
  { to: paths.nutrition, label: 'Питание', icon: Apple, end: false },
  { to: paths.progress, label: 'Прогресс', icon: LineChart, end: false },
  { to: paths.trainerChat, label: 'Тренер', icon: MessageCircle, end: false },
] as const;

function UnreadCount({ count }: { count: number }) {
  return (
    count > 0 && (
      <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-accent-strong px-1 text-[10px] font-bold text-white">
        <span className="sr-only">Непрочитанных: </span>
        {count > 99 ? '99+' : count}
      </span>
    )
  );
}

export function ClientShell() {
  const { data: client } = useGetMyProfileQuery();
  const { data: conversations } = useGetConversationsQuery(undefined, {
    pollingInterval: CHAT_REFRESH_MS,
    skipPollingIfUnfocused: true,
    refetchOnFocus: true,
  });
  const unread = conversations?.[0]?.unread ?? 0;
  const name = client ? fullName(client) : 'Клиент';

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-ink focus:px-3 focus:py-2 focus:text-canvas"
      >
        К содержимому
      </a>
      <PrototypeBanner />
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-4 px-4 sm:px-6 lg:gap-8">
          <Link to={paths.home} aria-label="FitnessConnect, главная">
            <Logo />
          </Link>
          <nav aria-label="Разделы" className="hidden h-full flex-1 md:block">
            <ul className="flex h-full items-center gap-1">
              {NAV.map((item) => (
                <li key={item.to} className="flex">
                  <NavLink
                    to={item.to}
                    end={item.end}
                    aria-label={
                      item.to === paths.trainerChat && unread > 0
                        ? `Тренер, непрочитанных: ${unread}`
                        : undefined
                    }
                    className={({ isActive }) =>
                      cn(
                        'flex min-h-10 items-center gap-1 rounded-control px-2 text-sm font-bold transition-colors lg:px-3',
                        isActive
                          ? 'bg-accent-soft text-accent-text'
                          : 'text-ink-muted hover:bg-surface-muted hover:text-ink',
                      )
                    }
                  >
                    {item.label}
                    {item.to === paths.trainerChat && <UnreadCount count={unread} />}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-sm font-medium text-ink-muted lg:inline">{name}</span>
            {client && (
              <Link to={paths.me} aria-label={`Профиль: ${name}`} className="rounded-full">
                <Avatar initials={initials(client)} name={name} size="sm" decorative />
              </Link>
            )}
            <SignOutButton
              iconOnly
              className="grid size-9 place-items-center rounded-control text-ink-muted hover:bg-stone hover:text-ink"
            />
          </div>
        </div>
      </header>

      <main
        id="content"
        className="mx-auto w-full max-w-[1280px] flex-1 px-4 pt-6 pb-28 sm:px-6 md:pt-10 md:pb-16"
      >
        <AccessNotice />
        <Outlet />
      </main>

      <nav
        aria-label="Разделы"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="grid grid-cols-5">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                aria-label={
                  to === paths.trainerChat && unread > 0
                    ? `Тренер, непрочитанных: ${unread}`
                    : undefined
                }
                className={({ isActive }) =>
                  cn(
                    'flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold',
                    isActive ? 'text-accent-text' : 'text-ink-muted',
                  )
                }
              >
                <span className="relative grid h-7 w-11 place-items-center rounded-control [[aria-current=page]_&]:bg-accent-soft">
                  <Icon aria-hidden className="size-5" strokeWidth={1.75} />
                  {to === paths.trainerChat && unread > 0 && (
                    <span className="absolute -top-1 -right-1">
                      <UnreadCount count={unread} />
                    </span>
                  )}
                </span>
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
