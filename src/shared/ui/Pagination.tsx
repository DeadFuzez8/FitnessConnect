import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

interface Props {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  label: string;
  className?: string;
}

export function Pagination({ page, totalPages, onChange, label, className }: Props) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  const btn =
    'inline-flex size-9 items-center justify-center rounded-control text-sm font-semibold transition-colors';
  return (
    <nav aria-label={label} className={cn('flex items-center gap-1', className)}>
      <button
        type="button"
        className={cn(
          btn,
          'text-ink hover:bg-surface-muted disabled:text-line-strong disabled:hover:bg-transparent',
        )}
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        aria-label="Предыдущая страница"
      >
        <ChevronLeft aria-hidden className="size-4" />
      </button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onChange(p)}
          aria-current={p === page ? 'page' : undefined}
          aria-label={`Страница ${p}`}
          className={cn(btn, p === page ? 'bg-ink text-canvas' : 'text-ink hover:bg-surface-muted')}
        >
          {p}
        </button>
      ))}
      <button
        type="button"
        className={cn(
          btn,
          'text-ink hover:bg-surface-muted disabled:text-line-strong disabled:hover:bg-transparent',
        )}
        onClick={() => onChange(page + 1)}
        disabled={page === totalPages}
        aria-label="Следующая страница"
      >
        <ChevronRight aria-hidden className="size-4" />
      </button>
    </nav>
  );
}
