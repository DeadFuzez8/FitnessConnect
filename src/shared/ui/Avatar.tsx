import { cn } from '@/shared/lib/cn';

const tones = [
  'bg-[#E8DED3] text-[#5A4636]',
  'bg-[#DCE4DC] text-[#3E5443]',
  'bg-[#E3E0EA] text-[#4A4660]',
  'bg-[#F1E2D6] text-[#7A3F1F]',
];

function toneFor(seed: string) {
  let hash = 0;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return tones[hash % tones.length];
}

interface Props {
  initials: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  decorative?: boolean;
  photoUrl?: string | undefined;
}

const sizes = {
  sm: 'size-8 text-xs',
  md: 'size-10 text-sm',
  lg: 'size-14 text-lg',
  xl: 'size-20 text-2xl',
};

export function Avatar({
  initials,
  name,
  size = 'md',
  className,
  decorative = false,
  photoUrl,
}: Props) {
  if (photoUrl)
    return (
      <img
        src={photoUrl}
        alt={decorative ? '' : name}
        className={cn('shrink-0 rounded-full object-cover', sizes[size], className)}
      />
    );
  return (
    <span
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold',
        sizes[size],
        toneFor(name),
        className,
      )}
    >
      {initials}
    </span>
  );
}
