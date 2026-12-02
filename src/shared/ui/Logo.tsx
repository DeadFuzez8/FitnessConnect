import { cn } from '@/shared/lib/cn';

export function Logo({ inverse = false, className }: { inverse?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2.5 font-semibold tracking-tight',
        inverse ? 'text-canvas' : 'text-ink',
        className,
      )}
    >
      <svg viewBox="0 0 32 32" aria-hidden className="size-7">
        <rect width="32" height="32" rx="6" className={inverse ? 'fill-canvas' : 'fill-ink'} />
        <path
          d="M10 9h12v3.2h-8.4v3.4h7.2v3.2h-7.2V23H10z"
          className={inverse ? 'fill-accent-text' : 'fill-accent'}
        />
      </svg>
      <span className="text-[17px]">FitnessConnect</span>
    </span>
  );
}
