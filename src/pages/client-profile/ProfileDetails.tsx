import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useAppDispatch } from '@/app/hooks';
import { clientApi, useUpdateMyProfileMutation } from '@/entities/client/api';
import {
  ageSchema,
  clientSchema,
  experienceSchema,
  EXPERIENCE_LABELS,
  goalSchema,
  limitationsSchema,
  type Client,
} from '@/entities/client/model';
import { apiErrorMessage, apiFieldErrors } from '@/shared/api/errors';
import { accountPhoneSchema, emailSchema } from '@/shared/lib/schema';
import { Button, Notice, SelectField, TextArea, TextField } from '@/shared/ui';

const schema = z
  .object({
    firstName: clientSchema.shape.firstName,
    lastName: clientSchema.shape.lastName,
    email: z
      .string()
      .trim()
      .pipe(z.union([z.literal(''), emailSchema])),
    phone: z
      .string()
      .trim()
      .pipe(z.union([z.literal(''), accountPhoneSchema])),
    age: ageSchema,
    goal: goalSchema,
    limitations: z
      .string()
      .trim()
      .pipe(z.union([z.literal(''), limitationsSchema.unwrap()])),
    experience: experienceSchema,
    experienceNote: z.string().trim().max(500, 'До 500 символов'),
    currentDiet: z.string().trim().max(1000, 'До 1000 символов'),
  })
  .refine(({ email, phone }) => !!(email || phone), {
    path: ['email'],
    message: 'Укажите почту или телефон',
  });
type Values = z.infer<typeof schema>;

const experienceOptions = Object.entries(EXPERIENCE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

function valuesFrom(client: Client): Values {
  return {
    firstName: client.firstName,
    lastName: client.lastName,
    email: client.email ?? '',
    phone: client.phone ?? '',
    age: client.age,
    goal: client.goal,
    limitations: client.limitations ?? '',
    experience: client.experience,
    experienceNote: client.experienceNote ?? '',
    currentDiet: client.currentDiet ?? '',
  };
}

export function ProfileDetails({ client }: { client: Client }) {
  const dispatch = useAppDispatch();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'warning'; text: string }>();
  const [updateProfile] = useUpdateMyProfileMutation();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: valuesFrom(client) });

  function startEditing() {
    reset(valuesFrom(client));
    setMessage(undefined);
    setEditing(true);
  }

  async function save(values: Values) {
    setMessage(undefined);
    try {
      const saved = await updateProfile({
        ...values,
        email: values.email || null,
        phone: values.phone || null,
        limitations: values.limitations || null,
      }).unwrap();
      dispatch(clientApi.util.updateQueryData('getMyProfile', undefined, () => saved));
      reset(valuesFrom(saved));
      setEditing(false);
      setMessage({ tone: 'success', text: 'Профиль сохранён.' });
    } catch (error) {
      const fields = apiFieldErrors(error);
      for (const name of Object.keys(schema.shape) as (keyof Values)[]) {
        const fieldMessage = fields[name];
        if (fieldMessage) setError(name, { type: 'server', message: fieldMessage });
      }
      setMessage({ tone: 'warning', text: apiErrorMessage(error) });
    }
  }

  const contacts = [
    ['Почта', client.email],
    ['Телефон', client.phone],
    ['Возраст', `${client.age} лет`],
  ];
  const questionnaire = [
    ['Опыт тренировок', EXPERIENCE_LABELS[client.experience]],
    ['Подробнее об опыте', client.experienceNote],
    ['Ограничения по здоровью', client.limitations ?? 'Нет ограничений'],
    ['Текущий рацион', client.currentDiet],
  ];

  return (
    <section className="editorial-panel p-5 sm:p-7" aria-labelledby="details-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="details-heading" className="text-xl font-extrabold tracking-tight">
          Контакты и анкета
        </h2>
        {!editing && (
          <Button
            variant="secondary"
            onClick={startEditing}
            icon={<Pencil aria-hidden className="size-4" />}
          >
            Редактировать
          </Button>
        )}
      </div>

      {editing ? (
        <form
          className="mt-5 space-y-5"
          onSubmit={(event) => void handleSubmit(save)(event)}
          noValidate
        >
          <fieldset disabled={isSubmitting} className="grid min-w-0 gap-4 sm:grid-cols-2">
            <legend className="sr-only">Поля профиля</legend>
            <TextField
              label="Имя"
              autoComplete="given-name"
              error={errors.firstName?.message}
              {...register('firstName')}
            />
            <TextField
              label="Фамилия"
              autoComplete="family-name"
              optional
              error={errors.lastName?.message}
              {...register('lastName')}
            />
            <TextField
              label="Почта"
              type="email"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />
            <TextField
              label="Телефон"
              type="tel"
              autoComplete="tel"
              optional
              error={errors.phone?.message}
              {...register('phone')}
            />
            <TextField
              label="Возраст"
              type="number"
              inputMode="numeric"
              unit="лет"
              error={errors.age?.message}
              {...register('age', { valueAsNumber: true })}
            />
            <SelectField
              label="Опыт тренировок"
              options={experienceOptions}
              error={errors.experience?.message}
              {...register('experience')}
            />
            <TextArea
              label="Цель"
              containerClassName="sm:col-span-2"
              error={errors.goal?.message}
              {...register('goal')}
            />
            <TextArea
              label="Ограничения по здоровью"
              optional
              error={errors.limitations?.message}
              {...register('limitations')}
            />
            <TextArea
              label="Подробнее об опыте"
              optional
              error={errors.experienceNote?.message}
              {...register('experienceNote')}
            />
            <TextArea
              label="Текущий рацион"
              optional
              containerClassName="sm:col-span-2"
              error={errors.currentDiet?.message}
              {...register('currentDiet')}
            />
          </fieldset>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
              Сохранить
            </Button>
            <Button
              variant="ghost"
              disabled={isSubmitting}
              onClick={() => {
                setEditing(false);
                setMessage(undefined);
              }}
            >
              Отмена
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-5 space-y-6">
          <div className="rounded-control border-l-2 border-accent bg-surface-muted px-4 py-3 sm:px-5">
            <h3 className="text-sm font-bold text-ink-muted">Цель</h3>
            <p className="mt-1 leading-relaxed font-semibold whitespace-pre-line wrap-anywhere">
              {client.goal}
            </p>
          </div>
          <div>
            <h3 className="text-sm font-extrabold">Личные данные</h3>
            <dl className="mt-2 grid gap-x-5 sm:grid-cols-2">
              {contacts.map(([label, value]) => (
                <div key={label} className="min-w-0 border-t border-line py-2.5">
                  <dt className="text-sm text-ink-muted">{label}</dt>
                  <dd className="wrap-anywhere">{value || 'Не указано'}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h3 className="text-sm font-extrabold">Анкета</h3>
            <dl className="mt-2 grid gap-x-5 sm:grid-cols-2">
              {questionnaire
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label} className="min-w-0 border-t border-line py-2.5">
                    <dt className="text-sm text-ink-muted">{label}</dt>
                    <dd className="whitespace-pre-line wrap-anywhere">{value}</dd>
                  </div>
                ))}
            </dl>
          </div>
        </div>
      )}

      {message && <Notice live className="mt-5" tone={message.tone} title={message.text} />}
    </section>
  );
}
