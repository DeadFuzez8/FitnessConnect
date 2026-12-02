import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router';
import { z } from 'zod';
import { useLoginMutation } from '@/entities/session/api';
import { paths } from '@/routes/paths';
import type { AccessState } from '@/routes/SessionAccess';
import { apiErrorMessage } from '@/shared/api/errors';
import { accountPhoneSchema, emailSchema } from '@/shared/lib/schema';
import { Button, Notice, TextField } from '@/shared/ui';
import { AccessNotice } from '@/widgets/shell/AccessNotice';

const schema = z.object({
  identifier: z
    .string()
    .trim()
    .refine(
      (value) =>
        emailSchema.safeParse(value).success || accountPhoneSchema.safeParse(value).success,
      'Укажите почту или телефон',
    ),
  password: z.string().min(1, 'Введите пароль'),
});
type Values = z.infer<typeof schema>;

export function LoginPage() {
  const { state } = useLocation();
  const access = state as AccessState | null;
  const [login, { error, isLoading }] = useLoginMutation();
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { identifier: '', password: '' },
  });

  return (
    <div>
      <AccessNotice />
      <h1 className="editorial-title">Вход</h1>
      <p className="mt-2 text-ink-muted">
        Нет аккаунта?{' '}
        <Link
          to={paths.signup}
          state={access?.from ? { from: access.from } : undefined}
          className="font-semibold text-accent-text underline-offset-4 hover:underline"
        >
          Зарегистрироваться
        </Link>
      </p>

      <form
        noValidate
        onSubmit={(e) =>
          void handleSubmit(async ({ identifier, password }) => {
            await login(
              identifier.includes('@')
                ? { email: identifier, password }
                : { phone: identifier, password },
            );
          })(e)
        }
        className="mt-8 flex flex-col gap-5"
      >
        <TextField
          label="Почта или телефон"
          autoComplete="username"
          error={errors.identifier?.message}
          {...register('identifier')}
        />
        <TextField
          label="Пароль"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        {error && <Notice live tone="warning" title={apiErrorMessage(error)} />}
        <Button
          type="submit"
          size="lg"
          disabled={!isValid}
          loading={isLoading}
          className="mt-2 w-full"
        >
          Войти
        </Button>
      </form>

      <div className="mt-10 border-t border-line pt-6 text-sm text-ink-muted">
        <Link to={paths.passwordReset} className="editorial-link mb-4">
          Забыли пароль?
        </Link>
        <p className="font-semibold text-ink">Демо-аккаунты</p>
        <p className="mt-2 break-all">Клиент: anna.s@example.com</p>
        <p className="break-all">Тренер: marina.kovaleva@fitnessconnect.demo</p>
        <p>Пароль для обоих: demo2026</p>
      </div>
    </div>
  );
}
