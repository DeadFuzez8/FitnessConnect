import { cn } from '@/shared/lib/cn';

type PhotoAngle = 'front' | 'side' | 'back';

const ANGLE_LABEL: Record<PhotoAngle, string> = {
  front: 'спереди',
  side: 'сбоку',
  back: 'со спины',
};

export function Silhouette({
  angle,
  className,
  caption = true,
}: {
  angle: PhotoAngle;
  className?: string;
  caption?: boolean;
}) {
  const side = angle === 'side';
  return (
    <figure
      className={cn('relative flex flex-col overflow-hidden rounded-panel bg-[#E9E6DE]', className)}
    >
      <svg
        viewBox="0 0 120 160"
        role="img"
        aria-label={`Фото ${ANGLE_LABEL[angle]} (демо-заглушка)`}
        className="h-full w-full"
      >
        <rect width="120" height="160" fill="#E9E6DE" />
        <g fill="#CFC9BD">
          <circle cx="60" cy="34" r="13" />
          {side ? (
            <path d="M52 50c-4 10-5 26-3 40 1 8 4 14 5 22l-2 40h12l2-36 2 36h10l-3-44c3-10 4-24 2-36-2-10-8-20-15-22z" />
          ) : (
            <path d="M42 52c-6 4-9 12-10 22l-3 30h9l4-26 2 22-2 52h13l5-40 5 40h13l-2-52 2-22 4 26h9l-3-30c-1-10-4-18-10-22-5-3-12-4-18-4s-13 1-18 4z" />
          )}
        </g>
      </svg>
      {caption && (
        <figcaption className="absolute bottom-2 left-2 rounded-[4px] bg-surface/90 px-1.5 py-0.5 text-xs font-medium text-ink-muted">
          {ANGLE_LABEL[angle]}
        </figcaption>
      )}
    </figure>
  );
}
