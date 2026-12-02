import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, MessageCircle, Pencil, Phone, Send } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { useAppDispatch } from '@/app/hooks';
import { fullName } from '@/entities/client/model';
import { useUploadPhotoMutation } from '@/entities/report/api';
import { trainerApi, useUpdateTrainerMutation } from '@/entities/trainer/api';
import { trainerContactSchema, type Trainer } from '@/entities/trainer/model';
import { validatePhoto } from '@/features/photo-picker/photo';
import { apiErrorMessage, apiFieldErrors } from '@/shared/api/errors';
import { Button, Notice, TextArea, TextField } from '@/shared/ui';
import { TrainerAvatar } from './TrainerAvatar';

type Values = z.infer<typeof trainerContactSchema>;

const pick = (t: Trainer): Values => ({
  phone: t.phone,
  whatsapp: t.whatsapp,
  telegram: t.telegram,
  email: t.email,
  about: t.about,
});

export function TrainerProfile({ trainer }: { trainer: Trainer }) {
  const dispatch = useAppDispatch();
  const [updateTrainer] = useUpdateTrainerMutation();
  const [uploadPhoto] = useUploadPhotoMutation();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'warning'; text: string }>();
  const [photoBusy, setPhotoBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [retryPhoto, setRetryPhoto] = useState<{ file: File; id?: string }>();
  const editButton = useRef<HTMLButtonElement>(null);
  const firstField = useRef<HTMLInputElement | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(trainerContactSchema),
    mode: 'onTouched',
    defaultValues: pick(trainer),
  });

  useEffect(() => {
    if (editing) firstField.current?.focus();
  }, [editing]);

  const close = () => {
    reset(pick(trainer));
    setMessage(undefined);
    setEditing(false);
    requestAnimationFrame(() => editButton.current?.focus());
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && !isSubmitting) {
      e.preventDefault();
      close();
    }
  };

  async function saveContacts(values: Values) {
    setMessage(undefined);
    try {
      const saved = await updateTrainer(values).unwrap();
      dispatch(trainerApi.util.updateQueryData('getTrainer', undefined, () => saved));
      reset(pick(saved));
      setMessage({ tone: 'success', text: 'Профиль тренера сохранён.' });
      setEditing(false);
      requestAnimationFrame(() => editButton.current?.focus());
    } catch (error) {
      const fields = apiFieldErrors(error);
      for (const field of Object.keys(trainerContactSchema.shape) as (keyof Values)[]) {
        if (fields[field]) setError(field, { type: 'server', message: fields[field] });
      }
      setMessage({ tone: 'warning', text: apiErrorMessage(error) });
    }
  }

  async function saveAvatar(selection?: { file: File; id?: string }) {
    setConfirmRemove(false);
    setRetryPhoto(undefined);
    setMessage(undefined);
    const invalid = selection && validatePhoto(selection.file);
    if (invalid) {
      setMessage({ tone: 'warning', text: invalid });
      return;
    }

    setPhotoBusy(true);
    let id = selection?.id;
    try {
      if (selection && !id) id = (await uploadPhoto(selection.file).unwrap()).id;
      const saved = await updateTrainer({ avatarId: id ?? null }).unwrap();
      dispatch(trainerApi.util.updateQueryData('getTrainer', undefined, () => saved));
      setMessage({ tone: 'success', text: selection ? 'Аватар сохранён.' : 'Аватар удалён.' });
    } catch (error) {
      if (selection) setRetryPhoto({ file: selection.file, ...(id ? { id } : {}) });
      setMessage({ tone: 'warning', text: apiErrorMessage(error) });
    } finally {
      setPhotoBusy(false);
    }
  }

  const { ref: phoneRef, ...phoneField } = register('phone');

  const contacts = [
    { icon: Phone, label: 'Телефон', value: trainer.phone },
    { icon: Send, label: 'Telegram', value: trainer.telegram },
    { icon: MessageCircle, label: 'WhatsApp', value: trainer.whatsapp },
    { icon: Mail, label: 'Почта', value: trainer.email },
  ];

  return (
    <section
      aria-labelledby="profile-title"
      className="rounded-panel border border-line bg-surface"
    >
      <div className="flex items-center gap-3 border-b border-line px-5 py-4">
        <TrainerAvatar trainer={trainer} />
        <div className="min-w-0 flex-1">
          <h2 id="profile-title" className="font-semibold">
            {fullName(trainer)}
          </h2>
          <p className="text-sm text-ink-muted">Так вас видят клиенты</p>
        </div>
        {!editing && (
          <Button
            ref={editButton}
            variant="ghost"
            size="sm"
            disabled={photoBusy}
            onClick={() => {
              setMessage(undefined);
              setRetryPhoto(undefined);
              setConfirmRemove(false);
              reset(pick(trainer));
              setEditing(true);
            }}
            icon={<Pencil aria-hidden className="size-3.5" />}
          >
            Изменить
          </Button>
        )}
      </div>

      {editing ? (
        <form
          noValidate
          onKeyDown={onKeyDown}
          onSubmit={(e) => void handleSubmit(saveContacts)(e)}
          className="flex flex-col gap-4 px-5 py-5"
          aria-label="Контакты тренера"
        >
          <fieldset disabled={isSubmitting} className="flex min-w-0 flex-col gap-4">
            <TextField
              label="Телефон"
              type="tel"
              error={errors.phone?.message}
              ref={(el) => {
                phoneRef(el);
                firstField.current = el;
              }}
              {...phoneField}
            />
            <TextField
              label="Telegram"
              error={errors.telegram?.message}
              {...register('telegram')}
            />
            <TextField
              label="WhatsApp"
              type="tel"
              error={errors.whatsapp?.message}
              {...register('whatsapp')}
            />
            <TextField
              label="Почта"
              type="email"
              error={errors.email?.message}
              {...register('email')}
            />
            <TextArea
              label="О себе"
              rows={4}
              error={errors.about?.message}
              {...register('about')}
            />
          </fieldset>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={!isDirty} loading={isSubmitting}>
              Сохранить
            </Button>
            <Button variant="ghost" size="sm" onClick={close} disabled={isSubmitting}>
              Отмена
            </Button>
          </div>
        </form>
      ) : (
        <div className="px-5 py-5">
          <p className="text-[15px] leading-relaxed">{trainer.about}</p>
          <dl className="mt-5 flex flex-col gap-3 text-sm">
            {contacts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-3">
                <Icon aria-hidden className="size-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
                <dt className="w-20 shrink-0 text-ink-muted">{label}</dt>
                <dd className="min-w-0 truncate font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <label className="inline-flex min-h-9 cursor-pointer items-center rounded-control border border-line-strong px-3 text-sm font-semibold hover:bg-surface-muted has-[:focus-visible]:outline-2 has-[:disabled]:opacity-50">
              {trainer.avatarId ? 'Заменить аватар' : 'Добавить аватар'}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={photoBusy}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) void saveAvatar({ file });
                }}
              />
            </label>
            {trainer.avatarId && (
              <Button
                variant="ghost"
                size="sm"
                disabled={photoBusy}
                onClick={() => setConfirmRemove(true)}
              >
                Удалить аватар
              </Button>
            )}
            {retryPhoto && (
              <Button
                variant="secondary"
                size="sm"
                disabled={photoBusy}
                onClick={() => void saveAvatar(retryPhoto)}
              >
                Повторить сохранение аватара
              </Button>
            )}
          </div>
          {confirmRemove && (
            <Notice live tone="warning" title="Удалить аватар из профиля?" className="mt-3">
              <div className="mt-2 flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => void saveAvatar()}>
                  Удалить
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmRemove(false)}>
                  Отмена
                </Button>
              </div>
            </Notice>
          )}
          {photoBusy && (
            <p role="status" className="mt-2 text-sm text-ink-muted">
              Сохраняем аватар…
            </p>
          )}
        </div>
      )}
      {message && <Notice className="mx-5 mb-5" live tone={message.tone} title={message.text} />}
    </section>
  );
}
