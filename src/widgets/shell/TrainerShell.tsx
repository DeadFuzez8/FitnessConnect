import { Menu, MessageCircle, Salad, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { fullName } from '@/entities/client/model';
import { TrainerAvatar } from '@/features/trainer-profile/TrainerAvatar';
import { useGetTrainerQuery } from '@/entities/trainer/api';
import { paths, trainerChatList } from '@/routes/paths';
import { cn } from '@/shared/lib/cn';
import { Logo } from '@/shared/ui';
import { PrototypeBanner } from './PrototypeBanner';
import { AccessNotice } from './AccessNotice';
import { SignOutButton } from './SignOutButton';

const NAV = [
  { to: paths.admin, label: 'Клиенты', icon: Users },
  { to: paths.adminNutrition, label: 'Питание', icon: Salad },
  { to: trainerChatList, label: 'Сообщения', icon: MessageCircle },
] as const;

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const { data: trainer } = useGetTrainerQuery();
  const isClients = pathname === paths.admin || pathname.startsWith('/admin/client');
  return (
    <div className="flex h-full flex-col gap-8 px-4 py-6">
      <Link
        to={paths.admin}
        onClick={onNavigate}
        aria-label="FitnessConnect, панель тренера"
        className="px-2"
      >
        <Logo inverse />
      </Link>
      <nav aria-label="Разделы тренера" className="border-t border-on-night-muted/25 pt-5">
        <ul className="flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active = to === paths.admin ? isClients : pathname.startsWith(to);
            return (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === paths.admin}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex h-10 items-center gap-3 rounded-control px-3 text-[15px] font-semibold transition-colors',
                    active
                      ? 'bg-night-surface text-canvas'
                      : 'text-on-night-muted hover:bg-night-surface/60 hover:text-canvas',
                  )}
                >
                  <Icon
                    aria-hidden
                    className={cn('size-[18px]', active && 'text-accent')}
                    strokeWidth={1.75}
                  />
                  {label}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="mt-auto flex items-center gap-3 rounded-panel bg-night-surface px-3 py-3">
        {trainer && <TrainerAvatar trainer={trainer} />}
        <div className="min-w-0 flex-1">
          {trainer && (
            <p className="truncate text-sm font-semibold text-canvas">{fullName(trainer)}</p>
          )}
          <p className="text-xs text-on-night-muted">Тренер</p>
        </div>
        <SignOutButton className="min-h-9 text-xs font-semibold text-on-night-muted hover:text-canvas" />
      </div>
    </div>
  );
}

export function TrainerShell() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="min-h-dvh bg-canvas lg:pl-[248px]">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-canvas focus:px-3 focus:py-2 focus:text-ink"
      >
        К содержимому
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] bg-night lg:block">
        <SidebarContent />
      </aside>

      <div className="sticky top-0 z-30 lg:hidden">
        <div className="flex h-14 items-center justify-between bg-night px-4">
          <Logo inverse />
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="trainer-drawer"
            className="inline-flex size-10 items-center justify-center rounded-control text-canvas hover:bg-night-surface"
          >
            <Menu aria-hidden className="size-5" />
            <span className="sr-only">Открыть меню</span>
          </button>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Закрыть меню"
            className="absolute inset-0 bg-ink/40"
            onClick={() => setOpen(false)}
          />
          <div
            id="trainer-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Меню"
            className="absolute inset-y-0 left-0 w-[min(280px,100%)] bg-night"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute top-5 right-3 inline-flex size-9 items-center justify-center rounded-control text-canvas hover:bg-night-surface"
              autoFocus
            >
              <X aria-hidden className="size-5" />
              <span className="sr-only">Закрыть меню</span>
            </button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <PrototypeBanner />
      <main id="content" className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-8 lg:py-10">
        <AccessNotice />
        <Outlet />
      </main>
    </div>
  );
}
