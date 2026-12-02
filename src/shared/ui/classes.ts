import { cn } from '@/shared/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'inverse';
export type ButtonSize = 'sm' | 'md' | 'lg';

const base =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-bold whitespace-nowrap ' +
  'transition-colors duration-150 select-none ' +
  'disabled:cursor-not-allowed aria-disabled:cursor-not-allowed';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-accent-strong text-white hover:bg-accent-hover active:bg-accent-hover ' +
    'disabled:bg-surface-muted disabled:text-ink-muted',
  secondary:
    'border border-line-strong bg-surface text-ink hover:bg-surface-muted active:bg-line ' +
    'disabled:border-line disabled:text-ink-muted disabled:bg-surface',
  ghost: 'text-ink hover:bg-surface-muted active:bg-line disabled:text-ink-muted',
  danger:
    'bg-danger text-white hover:bg-[#9c3b32] disabled:bg-surface-muted disabled:text-ink-muted',
  inverse: 'bg-canvas text-ink hover:bg-white disabled:opacity-60',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-4 text-[15px]',
  lg: 'h-12 px-5 text-base',
};

export const buttonClass = (
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  extra?: string,
) => cn(base, variants[variant], sizes[size], extra);

export const controlClass = (invalid: boolean) =>
  cn(
    'w-full rounded-control border bg-surface px-3 text-[15px] text-ink placeholder:text-ink-muted/70',
    'transition-colors duration-150 hover:border-ink-muted',
    'focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent-strong',
    'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted',
    invalid ? 'border-danger' : 'border-line-strong',
  );
