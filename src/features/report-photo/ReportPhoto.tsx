import { isPlaceholderPhoto, type PhotoAngle } from '@/entities/report/model';
import { usePhotoUrl } from '@/entities/report/usePhotoUrl';
import { cn } from '@/shared/lib/cn';
import { Silhouette } from '@/shared/ui';

const photoLabels = { front: 'Спереди', side: 'Сбоку', back: 'Со спины' } as const;

export function ReportPhoto({
  angle,
  id,
  className,
}: {
  angle: PhotoAngle;
  id: string;
  className: string;
}) {
  const url = usePhotoUrl(id);
  if (isPlaceholderPhoto(id))
    return <Silhouette angle={angle} className={className} caption={false} />;
  return url ? (
    <img
      src={url}
      alt={`Фото ${photoLabels[angle].toLowerCase()}`}
      className={cn('rounded-panel object-cover', className)}
    />
  ) : (
    <p
      className={cn(
        'flex items-center justify-center rounded-panel bg-surface-muted p-2 text-center text-sm text-ink-muted',
        className,
      )}
    >
      Фото {photoLabels[angle].toLowerCase()}
    </p>
  );
}
