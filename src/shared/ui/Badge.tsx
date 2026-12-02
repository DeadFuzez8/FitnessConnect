import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

type Tone = 'accent' | 'warning' | 'success' | 'neutral' | 'danger';

const tones: Record<Tone, string> = {
  accent: 'bg-accent-soft text-[#8A3F1C]',
  warning: 'bg-[#F6EBD9] text-warning',
  success: 'bg-[#E3EEE6] text-success',
  danger: 'bg-[#F6E2DF] text-danger',
  neutral: 'bg-surface-muted text-ink-muted',
};

export function Badge({
  tone = 'neutral',
  icon,
  children,
  className,
}: {
  tone?: Tone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
