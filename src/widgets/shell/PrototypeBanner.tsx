import { Link } from 'react-router';
import { cn } from '@/shared/lib/cn';

export function PrototypeBanner({ dark = false }: { dark?: boolean }) {
  return (
    <div
      className={cn(
        'px-4 py-1.5 text-center text-xs',
        dark ? 'bg-ink text-on-night-muted' : 'bg-surface-muted text-ink-muted',
      )}
    >
      Учебный прототип · вымышленные данные ·{' '}
      <Link
        to="/prototype"
        className={cn(
          'font-semibold underline underline-offset-2',
          dark ? 'text-canvas' : 'text-ink',
        )}
      >
        Обзор экранов
      </Link>
    </div>
  );
}
