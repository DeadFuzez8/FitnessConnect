import { ImagePlus, X } from 'lucide-react';
import { useEffect, useId, useMemo, useState, type ChangeEvent } from 'react';
import type { PhotoAngle } from '@/entities/report/model';
import { cn } from '@/shared/lib/cn';
import { Silhouette } from '@/shared/ui';
import { validatePhoto, type PhotoSelection } from './photo';

const ANGLES: ReadonlyArray<{ angle: PhotoAngle; label: string }> = [
  { angle: 'front', label: 'Спереди' },
  { angle: 'side', label: 'Сбоку' },
  { angle: 'back', label: 'Со спины' },
];

function Slot({
  angle,
  label,
  file,
  onPick,
  onRemove,
}: {
  angle: PhotoAngle;
  label: string;
  file: File | undefined;
  onPick: (file: File) => void;
  onRemove: () => void;
}) {
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = '';
    if (!picked) return;
    const problem = validatePhoto(picked);
    setError(problem);
    if (!problem) onPick(picked);
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold">{label}</p>
      <div className="relative aspect-[3/4] overflow-hidden rounded-panel border border-line bg-surface-muted">
        {file && preview ? (
          <img
            src={preview}
            alt={`Фото ${label.toLowerCase()}`}
            className="size-full object-cover"
          />
        ) : (
          <Silhouette angle={angle} caption={false} className="size-full opacity-70" />
        )}
        {file && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Убрать фото ${label.toLowerCase()}`}
            className="absolute top-2 right-2 inline-flex size-8 items-center justify-center rounded-full bg-ink/80 text-canvas hover:bg-ink"
          >
            <X aria-hidden className="size-4" />
          </button>
        )}
      </div>
      <input
        id={id}
        type="file"
        accept="image/*"
        className="peer sr-only"
        onChange={onChange}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      <label
        htmlFor={id}
        className={cn(
          'inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-control border text-sm font-semibold',
          'border-line-strong bg-surface hover:bg-surface-muted',
          'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-strong',
        )}
      >
        <ImagePlus aria-hidden className="size-4" />
        {file ? 'Заменить' : 'Добавить'}
        <span className="sr-only"> фото {label.toLowerCase()}</span>
      </label>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function PhotoPicker({
  value,
  onChange,
}: {
  value: PhotoSelection;
  onChange: (next: PhotoSelection) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-3 sm:gap-4">
      {ANGLES.map(({ angle, label }) => (
        <Slot
          key={angle}
          angle={angle}
          label={label}
          file={value[angle]}
          onPick={(file) => onChange({ ...value, [angle]: file })}
          onRemove={() => {
            onChange(
              Object.fromEntries(
                Object.entries(value).filter(([key]) => key !== angle),
              ) as PhotoSelection,
            );
          }}
        />
      ))}
    </div>
  );
}
