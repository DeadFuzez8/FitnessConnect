import type { ReactNode } from 'react';
import { CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

type Tone = 'info' | 'success' | 'warning';
const styles: Record<Tone, string> = {
  info: 'border-line bg-surface text-ink',
  success: 'border-[#BCD3C3] bg-[#EEF5F0] text-ink',
  warning: 'border-[#E5CFAE] bg-[#FBF4E8] text-ink',
};
const icons: Record<Tone, ReactNode> = {
  info: <Info aria-hidden className="size-5 shrink-0 text-ink-muted" />,
  success: <CircleCheck aria-hidden className="size-5 shrink-0 text-success" />,
  warning: <TriangleAlert aria-hidden className="size-5 shrink-0 text-warning" />,
};

export function Notice({
  tone = 'info',
  title,
  children,
  className,
  live = false,
}: {
  tone?: Tone;
  title?: string;
  children?: ReactNode;
  className?: string;
  live?: boolean;
}) {
  return (
    <div
      role={live ? 'status' : undefined}
      className={cn(
        'flex gap-3 rounded-panel border px-4 py-3 text-sm leading-relaxed',
        styles[tone],
        className,
      )}
    >
      {icons[tone]}
      <div className="flex flex-col gap-0.5">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-ink-muted">{children}</div>}
      </div>
    </div>
  );
}
