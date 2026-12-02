import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { nameInputSchema } from '@/entities/nutrition/model';
import { apiErrorMessage, apiFieldErrors } from '@/shared/api/errors';
import { Button, Notice, TextField } from '@/shared/ui';

export function NameDialog({
  title,
  label,
  onClose,
  onCreate,
}: {
  title: string;
  label: string;
  onClose: () => void;
  onCreate: (name: string) => Promise<unknown>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<{ name: string }>({
    resolver: zodResolver(nameInputSchema),
    defaultValues: { name: '' },
  });

  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
  }, []);

  async function submit({ name }: { name: string }) {
    clearErrors();
    try {
      await onCreate(name);
      dialog.current?.close();
    } catch (error) {
      const field = apiFieldErrors(error)['name'];
      if (field) setError('name', { type: 'server', message: field }, { shouldFocus: true });
      else setError('root', { message: apiErrorMessage(error) });
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        if (isSubmitting) event.preventDefault();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md editorial-panel p-5 text-ink backdrop:bg-ink/40 sm:p-7"
    >
      <h2 id={titleId} className="break-words text-xl font-semibold">
        {title}
      </h2>
      <form
        noValidate
        className="mt-5 space-y-4"
        onSubmit={(event) => void handleSubmit(submit)(event)}
      >
        <TextField
          label={label}
          maxLength={60}
          autoFocus
          readOnly={isSubmitting}
          error={errors.name?.message}
          {...register('name')}
        />
        {errors.root?.message && <Notice live tone="warning" title={errors.root.message} />}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" disabled={isSubmitting} onClick={() => dialog.current?.close()}>
            Отмена
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Создать
          </Button>
        </div>
      </form>
    </dialog>
  );
}
