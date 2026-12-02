import { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { useAppDispatch } from '@/app/hooks';
import { clientApi, useUpdateMyProfileMutation } from '@/entities/client/api';
import type { Client } from '@/entities/client/model';
import { useUploadPhotoMutation } from '@/entities/report/api';
import { isPlaceholderPhoto, PHOTO_ANGLES, type PhotoAngle } from '@/entities/report/model';
import { usePhotoUrl } from '@/entities/report/usePhotoUrl';
import { validatePhoto } from '@/features/photo-picker/photo';
import { apiErrorMessage } from '@/shared/api/errors';
import { Button, Notice, Silhouette } from '@/shared/ui';

const labelFor = { front: 'Спереди', side: 'Сбоку', back: 'Со спины' } as const;
type Slot = PhotoAngle | 'avatar';

function ProgressPhoto({ angle, id }: { angle: PhotoAngle; id: string | undefined }) {
  const url = usePhotoUrl(id);
  if (url)
    return (
      <img
        src={url}
        alt={`Фото ${labelFor[angle].toLowerCase()}`}
        className="aspect-[3/4] w-full rounded-control bg-surface-muted object-contain sm:aspect-[4/3]"
      />
    );
  if (id && isPlaceholderPhoto(id))
    return <Silhouette angle={angle} className="aspect-[3/4] sm:aspect-[4/3]" caption={false} />;
  return (
    <div className="flex aspect-[3/4] items-center justify-center rounded-control bg-surface-muted p-1 text-center text-xs text-ink-muted sm:aspect-[4/3] sm:p-3 sm:text-sm">
      {id ? 'Фото недоступно' : 'Фото не добавлено'}
    </div>
  );
}

export function ProfilePhotos({
  client,
  avatarInputId,
}: {
  client: Client;
  avatarInputId: string;
}) {
  const dispatch = useAppDispatch();
  const [uploadPhoto] = useUploadPhotoMutation();
  const [updateProfile] = useUpdateMyProfileMutation();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{
    tone: 'success' | 'warning';
    text: string;
    retry?: boolean;
  }>();
  const [confirm, setConfirm] = useState<Slot>();
  const failed = useRef<{ slot: Slot; file: File; id?: string } | undefined>(undefined);

  async function save(slot: Slot, file?: File) {
    setConfirm(undefined);
    setMessage(undefined);
    const invalid = file && validatePhoto(file);
    if (invalid) {
      failed.current = undefined;
      setMessage({ tone: 'warning', text: invalid });
      return;
    }
    if (!file) failed.current = undefined;
    setPending(true);
    try {
      let id: string | undefined;
      if (file) {
        if (failed.current?.file !== file || failed.current.slot !== slot)
          failed.current = { slot, file };
        failed.current.id ??= (await uploadPhoto(file).unwrap()).id;
        id = failed.current.id;
      }
      const updated = await updateProfile(
        slot === 'avatar'
          ? { avatarId: id ?? null }
          : {
              photos: { ...client.photos, [slot]: id },
            },
      ).unwrap();
      dispatch(clientApi.util.updateQueryData('getMyProfile', undefined, () => updated));
      failed.current = undefined;
      setMessage({ tone: 'success', text: file ? 'Фото сохранено.' : 'Фото удалено из профиля.' });
    } catch (error) {
      setMessage({ tone: 'warning', text: apiErrorMessage(error), retry: Boolean(failed.current) });
    } finally {
      setPending(false);
    }
  }

  function imageActions(slot: Slot, label: string, id?: string) {
    return (
      <div className="mt-3 flex flex-wrap gap-2">
        <label className="flex min-h-10 cursor-pointer items-center rounded-control border border-line-strong px-3 text-sm font-semibold hover:bg-surface-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent-strong has-[:disabled]:opacity-50">
          <ImagePlus aria-hidden className="mr-2 size-4" />
          {id ? 'Заменить' : 'Добавить'}
          <span className={slot === 'avatar' ? 'ml-1' : 'sr-only'}> {label}</span>
          <input
            id={slot === 'avatar' ? avatarInputId : undefined}
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={pending}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void save(slot, file);
            }}
          />
        </label>
        {id && (
          <Button
            size="sm"
            variant="ghost"
            disabled={pending}
            aria-label={`Удалить ${label}`}
            onClick={() => setConfirm(slot)}
          >
            Удалить
          </Button>
        )}
      </div>
    );
  }

  return (
    <section
      className="editorial-panel p-5 sm:p-7"
      aria-labelledby="photos-heading"
      aria-busy={pending || undefined}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-line pb-4">
        <h2 id="photos-heading" className="text-xl font-extrabold tracking-tight">
          Фотографии
        </h2>
        {imageActions('avatar', 'аватар', client.avatarId)}
      </div>
      <h3 className="mt-4 text-sm font-bold text-ink-muted">Фото из анкеты</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-3 sm:gap-4">
        {PHOTO_ANGLES.map((angle) => (
          <div
            key={angle}
            className="grid min-w-0 grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-3 rounded-control border border-line p-2.5 sm:block sm:p-3"
          >
            <div className="min-w-0">
              <ProgressPhoto angle={angle} id={client.photos[angle]} />
            </div>
            <div className="min-w-0 sm:mt-3">
              <p className="text-sm font-bold">{labelFor[angle]}</p>
              {imageActions(angle, `фото ${labelFor[angle].toLowerCase()}`, client.photos[angle])}
            </div>
          </div>
        ))}
      </div>
      {confirm && (
        <Notice tone="warning" live className="mt-4" title="Удалить выбранное фото из профиля?">
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => void save(confirm)}>
              Подтвердить удаление
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirm(undefined)}>
              Отмена
            </Button>
          </div>
        </Notice>
      )}
      {pending && (
        <p role="status" className="mt-3 text-sm text-ink-muted">
          Сохраняем фото…
        </p>
      )}
      {message && <Notice live tone={message.tone} className="mt-4" title={message.text} />}
      {message?.retry && (
        <Button
          className="mt-3"
          variant="secondary"
          loading={pending}
          onClick={() => {
            const selection = failed.current;
            if (selection) void save(selection.slot, selection.file);
          }}
        >
          Повторить сохранение фото
        </Button>
      )}
    </section>
  );
}
