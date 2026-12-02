import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  useConfirmPasswordResetMutation,
  useRequestPasswordResetMutation,
} from '@/entities/session/api';
import { recoveryContactSchema, resetPasswordSchema } from '@/entities/user/model';
import { apiErrorMessage } from '@/shared/api/errors';
import { Button, Notice, TextField } from '@/shared/ui';
import { paths } from '@/routes/paths';

export function PasswordResetPage() {
  const navigate = useNavigate();
  const [requestCode, request] = useRequestPasswordResetMutation();
  const [confirm, confirmation] = useConfirmPasswordResetMutation();
  const [contact, setContact] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    try {
      if (!demoCode) {
        const parsed = recoveryContactSchema.safeParse(
          contact.includes('@') ? { email: contact } : { phone: contact },
        );
        if (!parsed.success) {
          setError('Введите корректную почту или номер телефона.');
          return;
        }
        setDemoCode((await requestCode(parsed.data).unwrap()).code);
        return;
      }
      const parsed = resetPasswordSchema.safeParse({ code, password });
      if (!parsed.success || password !== repeat) {
        setError(
          parsed.success
            ? 'Пароли не совпадают.'
            : (parsed.error.issues[0]?.message ?? 'Проверьте поля.'),
        );
        return;
      }
      await confirm(parsed.data).unwrap();
      void navigate(paths.login, {
        replace: true,
        state: { authNotice: 'Пароль изменён. Войдите с новым паролем.' },
      });
    } catch (cause) {
      setError(apiErrorMessage(cause));
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="editorial-title">Восстановление пароля</h1>
      <p className="text-ink-muted">
        Код появится на экране. В локальном демо письма и SMS не отправляются.
      </p>
      {demoCode && (
        <Notice tone="info" title="Демо-код" live>
          <code className="font-bold">{demoCode}</code>
          <p className="mt-1">Действует 10 минут.</p>
        </Notice>
      )}
      <form className="space-y-4" noValidate onSubmit={(event) => void submit(event)}>
        {demoCode ? (
          <>
            <TextField
              label="Код подтверждения"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              autoComplete="one-time-code"
            />
            <TextField
              label="Новый пароль"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <TextField
              label="Повторите новый пароль"
              type="password"
              autoComplete="new-password"
              value={repeat}
              onChange={(event) => setRepeat(event.target.value)}
            />
          </>
        ) : (
          <TextField
            label="Почта или телефон"
            autoComplete="username"
            value={contact}
            onChange={(event) => setContact(event.target.value)}
          />
        )}
        {error && <Notice tone="warning" title={error} live />}
        <Button type="submit" loading={request.isLoading || confirmation.isLoading}>
          {demoCode ? 'Сменить пароль' : 'Получить демо-код'}
        </Button>
        {demoCode && (
          <Button
            variant="ghost"
            disabled={confirmation.isLoading}
            onClick={() => {
              setDemoCode('');
              setCode('');
              setPassword('');
              setRepeat('');
              setError('');
            }}
          >
            Запросить новый код
          </Button>
        )}
      </form>
      <Link className="editorial-link" to={paths.login}>
        Вернуться ко входу
      </Link>
    </div>
  );
}
