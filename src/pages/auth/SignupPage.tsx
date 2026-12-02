import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Check } from 'lucide-react';
import { useRef, useState } from 'react';
import { useForm, useWatch, type Resolver } from 'react-hook-form';
import { Link, useOutletContext } from 'react-router';
import { useUpdateMyProfileMutation } from '@/entities/client/api';
import { EXPERIENCE_LABELS } from '@/entities/client/model';
import { registrationInputSchema } from '@/entities/client/registration';
import { useUploadPhotoMutation } from '@/entities/report/api';
import { PHOTO_ANGLES, type PhotoAngle, type PhotoSet } from '@/entities/report/model';
import { useRegisterMutation } from '@/entities/session/api';
import { PhotoPicker } from '@/features/photo-picker/PhotoPicker';
import type { PhotoSelection } from '@/features/photo-picker/photo';
import { paths } from '@/routes/paths';
import { apiErrorMessage, apiFieldErrors } from '@/shared/api/errors';
import { cn } from '@/shared/lib/cn';
import { parseDecimal } from '@/shared/lib/validation';
import { Button, Notice, SelectField, TextArea, TextField } from '@/shared/ui';
import { signupDefaults, STEP_FIELDS, STEP_SCHEMAS, type SignupValues } from './signupSchema';

const STEPS = ['Аккаунт', 'Анкета', 'Параметры', 'Фото'] as const;

const EXPERIENCE_OPTIONS = Object.entries(EXPERIENCE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

function StepIndicator({ current }: { current: number }) {
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Шаги регистрации">
      {STEPS.map((name, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={name} aria-current={active ? 'step' : undefined} className="flex flex-col gap-2">
            <span
              aria-hidden
              className={cn('h-1 rounded-full', done || active ? 'bg-accent' : 'bg-line')}
            />
            <span
              className={cn(
                'flex items-center gap-1 text-[13px] font-semibold',
                active ? 'text-ink' : 'text-ink-muted',
              )}
            >
              {done && <Check aria-hidden className="size-3.5 text-success" />}
              {name}
              {done && <span className="sr-only"> — заполнено</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function SignupPage() {
  const [step, setStep] = useState(0);
  const [photos, setPhotos] = useState<PhotoSelection>({});
  const [created, setCreated] = useState(false);
  const [message, setMessage] = useState<string>();
  const setFinishingSignup = useOutletContext<(pending: boolean) => void>();
  const [registerAccount] = useRegisterMutation();
  const [uploadPhoto] = useUploadPhotoMutation();
  const [updateProfile] = useUpdateMyProfileMutation();
  const uploaded = useRef<Partial<Record<PhotoAngle, { file: File; id: string }>>>({});
  const stepRef = useRef(0);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const resolver: Resolver<SignupValues> = (values, context, options) => {
    const schema = STEP_SCHEMAS[stepRef.current];
    if (!schema) return { values, errors: {} };
    return (zodResolver(schema) as unknown as Resolver<SignupValues>)(values, context, options);
  };

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({ resolver, mode: 'onTouched', defaultValues: signupDefaults });
  const values = useWatch({ control });
  const schema = STEP_SCHEMAS[step];
  const stepValid = schema ? schema.safeParse(values).success : true;

  const goTo = (next: number) => {
    stepRef.current = next;
    setStep(next);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const photoCount = Object.keys(photos).length;

  function showRegistrationError(fields: Record<string, string>, summary: string) {
    const target = STEP_FIELDS.findIndex((names) => names.some((name) => fields[name]));
    if (target !== -1) goTo(target);
    for (const name of STEP_FIELDS.flat()) {
      const message = fields[name];
      if (message) setError(name, { type: 'server', message });
    }
    setMessage(summary);
  }

  async function submit(values: SignupValues) {
    setMessage(undefined);
    if (step < 3) {
      goTo(step + 1);
      return;
    }
    if (photoCount !== PHOTO_ANGLES.length) {
      setMessage('Добавьте три фото, чтобы завершить регистрацию.');
      return;
    }

    if (!created) {
      const input = registrationInputSchema.safeParse({
        ...values,
        age: Number(values.age),
        limitations: values.hasLimitations === 'yes' ? values.limitations : null,
        weight: parseDecimal(values.weight),
        height: parseDecimal(values.height),
        waist: parseDecimal(values.waist),
        hips: parseDecimal(values.hips),
        chest: parseDecimal(values.chest) ?? undefined,
        arm: parseDecimal(values.arm) ?? undefined,
        leg: parseDecimal(values.leg) ?? undefined,
      });
      if (!input.success) {
        const fields: Record<string, string> = {};
        for (const issue of input.error.issues) {
          const name = issue.path[0];
          if (typeof name === 'string') fields[name] ??= issue.message;
        }
        showRegistrationError(fields, 'Проверьте данные анкеты.');
        return;
      }

      setFinishingSignup(true);
      try {
        await registerAccount(input.data).unwrap();
        setCreated(true);
      } catch (error) {
        setFinishingSignup(false);
        showRegistrationError(apiFieldErrors(error), apiErrorMessage(error));
        return;
      }
    }

    try {
      const photoIds: PhotoSet = {};
      for (const angle of PHOTO_ANGLES) {
        const file = photos[angle];
        if (!file) continue;
        const previous = uploaded.current[angle];
        const id = previous?.file === file ? previous.id : (await uploadPhoto(file).unwrap()).id;
        uploaded.current[angle] = { file, id };
        photoIds[angle] = id;
      }
      if (photoCount) await updateProfile({ photos: photoIds }).unwrap();
      setFinishingSignup(false);
    } catch (error) {
      setMessage(`Аккаунт создан. Не удалось сохранить фото. ${apiErrorMessage(error)}`);
    }
  }

  return (
    <div>
      <h1 ref={headingRef} tabIndex={-1} className="editorial-title outline-none">
        Регистрация
      </h1>
      {!created && !isSubmitting && (
        <p className="mt-2 text-ink-muted">
          Уже есть аккаунт?{' '}
          <Link
            to={paths.login}
            className="font-semibold text-accent-text underline-offset-4 hover:underline"
          >
            Войти
          </Link>
        </p>
      )}

      <div className="mt-8">
        <StepIndicator current={step} />
      </div>

      <form noValidate onSubmit={(e) => void handleSubmit(submit)(e)} className="mt-8">
        <h2 className="text-lg font-semibold">
          Шаг {step + 1} из 4. {STEPS[step]}
        </h2>

        {step === 0 && (
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <TextField
              label="Имя"
              autoComplete="given-name"
              error={errors.firstName?.message}
              {...register('firstName')}
            />
            <TextField
              label="Фамилия"
              autoComplete="family-name"
              error={errors.lastName?.message}
              {...register('lastName')}
            />
            <TextField
              label="Почта"
              type="email"
              autoComplete="email"
              optional
              hint="Заполните почту или телефон"
              containerClassName="sm:col-span-2"
              error={errors.email?.message}
              {...register('email')}
            />
            <TextField
              label="Телефон"
              type="tel"
              autoComplete="tel"
              optional
              hint="Номер можно использовать для входа"
              containerClassName="sm:col-span-2"
              error={errors.phone?.message}
              {...register('phone')}
            />
            <TextField
              label="Пароль"
              type="password"
              autoComplete="new-password"
              hint="Не меньше 8 символов, буквы и цифры"
              error={errors.password?.message}
              {...register('password')}
            />
            <TextField
              label="Повторите пароль"
              type="password"
              autoComplete="new-password"
              error={errors.passwordRepeat?.message}
              {...register('passwordRepeat')}
            />
          </div>
        )}

        {step === 1 && (
          <div className="mt-5 flex flex-col gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                label="Возраст"
                inputMode="numeric"
                unit="лет"
                error={errors.age?.message}
                {...register('age')}
              />
              <SelectField
                label="Опыт тренировок"
                placeholder="Выберите"
                options={EXPERIENCE_OPTIONS}
                error={errors.experience?.message}
                {...register('experience')}
              />
            </div>
            <TextArea
              label="Цель"
              hint="Например: снизить вес до 64 кг к лету и вернуться к бегу"
              error={errors.goal?.message}
              {...register('goal')}
            />
            <fieldset aria-describedby={errors.hasLimitations ? 'lim-error' : undefined}>
              <legend className="text-sm font-semibold">
                Есть ли ограничения по здоровью или травмы?
              </legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {(
                  [
                    ['no', 'Нет ограничений'],
                    ['yes', 'Есть, опишу'],
                  ] as const
                ).map(([value, label]) => (
                  <label
                    key={value}
                    className={cn(
                      'flex h-11 cursor-pointer items-center gap-2.5 rounded-control border px-3 text-[15px]',
                      'has-[:checked]:border-accent-strong has-[:checked]:bg-accent-soft',
                      'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent-strong',
                      errors.hasLimitations ? 'border-danger' : 'border-line-strong bg-surface',
                    )}
                  >
                    <input
                      type="radio"
                      value={value}
                      className="size-4 accent-[#B35A2F]"
                      {...register('hasLimitations')}
                    />
                    {label}
                  </label>
                ))}
              </div>
              {errors.hasLimitations && (
                <p id="lim-error" className="mt-1.5 text-sm text-danger">
                  {errors.hasLimitations.message}
                </p>
              )}
            </fieldset>
            {values.hasLimitations === 'yes' && (
              <TextArea
                label="Опишите ограничения"
                hint="Диагнозы, травмы, что запретил врач. Тренер увидит это первым в вашей карточке."
                error={errors.limitations?.message}
                {...register('limitations')}
              />
            )}
            <TextArea
              label="Как вы питаетесь сейчас"
              hint="Пара фраз о режиме: завтракаете ли, что едите вечером"
              error={errors.currentDiet?.message}
              {...register('currentDiet')}
            />
          </div>
        )}

        {step === 2 && (
          <div className="mt-5 flex flex-col gap-6">
            <p className="text-[15px] leading-relaxed text-ink-muted">
              Это стартовая точка на графике прогресса. Обхваты мерьте утром, лентой по самой узкой
              части талии и самой широкой части бёдер.
            </p>
            <div className="grid grid-cols-2 gap-5">
              <TextField
                label="Вес"
                inputMode="decimal"
                unit="кг"
                error={errors.weight?.message}
                {...register('weight')}
              />
              <TextField
                label="Рост"
                inputMode="decimal"
                unit="см"
                error={errors.height?.message}
                {...register('height')}
              />
              <TextField
                label="Талия"
                inputMode="decimal"
                unit="см"
                error={errors.waist?.message}
                {...register('waist')}
              />
              <TextField
                label="Бёдра"
                inputMode="decimal"
                unit="см"
                error={errors.hips?.message}
                {...register('hips')}
              />
            </div>
            <fieldset className="border-t border-line pt-5">
              <legend className="float-left mb-4 w-full text-sm font-semibold">
                Остальные обхваты
              </legend>
              <div className="clear-both grid grid-cols-3 gap-4">
                <TextField
                  label="Грудь"
                  inputMode="decimal"
                  unit="см"
                  error={errors.chest?.message}
                  {...register('chest')}
                />
                <TextField
                  label="Рука"
                  inputMode="decimal"
                  unit="см"
                  error={errors.arm?.message}
                  {...register('arm')}
                />
                <TextField
                  label="Нога"
                  inputMode="decimal"
                  unit="см"
                  error={errors.leg?.message}
                  {...register('leg')}
                />
              </div>
            </fieldset>
          </div>
        )}

        {step === 3 && (
          <div className="mt-5 flex flex-col gap-5">
            <p className="text-[15px] leading-relaxed text-ink-muted">
              Добавьте фото в полный рост спереди, сбоку и со спины. В демо используйте тестовые
              изображения.
            </p>
            {!created && !isSubmitting && <PhotoPicker value={photos} onChange={setPhotos} />}
            {(created || isSubmitting) && photoCount > 0 && <p>Выбрано фото: {photoCount}</p>}
          </div>
        )}

        {message && <Notice live tone="warning" className="mt-5" title={message} />}
        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:items-center">
          {step > 0 && !created && (
            <Button
              variant="ghost"
              disabled={isSubmitting}
              onClick={() => goTo(step - 1)}
              icon={<ArrowLeft aria-hidden className="size-4" />}
            >
              Назад
            </Button>
          )}
          <div className="flex flex-col gap-3 sm:ml-auto sm:flex-row sm:items-center">
            {step < 3 && !stepValid && (
              <p className="text-sm text-ink-muted sm:text-right">
                Заполните обязательные поля, чтобы продолжить
              </p>
            )}
            <Button
              type="submit"
              size="lg"
              loading={isSubmitting}
              disabled={step < 3 ? !stepValid : photoCount !== PHOTO_ANGLES.length}
            >
              {created ? 'Повторить сохранение фото' : step < 3 ? 'Далее' : 'Зарегистрироваться'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
