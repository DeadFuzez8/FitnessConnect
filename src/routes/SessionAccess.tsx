import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { useMeQuery } from '@/entities/session/api';
import { sessionEnded } from '@/entities/session/model';
import type { Role } from '@/entities/user/model';
import { baseApi } from '@/shared/api/baseApi';
import { apiErrorMessage } from '@/shared/api/errors';
import { Button, Notice } from '@/shared/ui';
import { paths } from './paths';

export interface AccessState {
  from?: { pathname: string; search: string; hash: string };
  authNotice?: string;
}

const homeFor = (role: Role) => (role === 'trainer' ? paths.admin : paths.home);

function destination(role: Role, from?: AccessState['from']) {
  if (!from) return homeFor(role);
  const prefix = role === 'trainer' ? '/admin' : '/me';
  return from.pathname === prefix ||
    from.pathname.startsWith(prefix + '/') ||
    (role === 'client' && [paths.home, '/trainer'].some((path) => path === from.pathname))
    ? from
    : homeFor(role);
}

export function SessionAccess({
  role,
  finishingSignup = false,
  children,
}: {
  role?: Role;
  finishingSignup?: boolean;
  children: ReactNode;
}) {
  const location = useLocation();
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.session.token);
  const [alreadySignedIn] = useState(Boolean(token));
  const signupInProgress = finishingSignup && location.pathname === paths.signup;
  const session = useMeQuery(undefined, { skip: !token || signupInProgress });
  const expired = session.error && 'status' in session.error && session.error.status === 401;

  useEffect(() => {
    if (!expired) return;
    dispatch(sessionEnded());
    dispatch(baseApi.util.resetApiState());
  }, [dispatch, expired]);

  if (signupInProgress) return children;

  if (!token || expired) {
    return role ? (
      <Navigate
        to={paths.login}
        replace
        state={{ from: location, authNotice: 'Войдите, чтобы открыть этот раздел.' }}
      />
    ) : (
      children
    );
  }

  if (session.isError) {
    return (
      <main className="mx-auto flex max-w-md flex-col gap-4 px-4 py-10">
        <Notice live tone="warning" title="Не удалось проверить сессию">
          {apiErrorMessage(session.error)}
        </Notice>
        <Button onClick={() => void session.refetch()}>Повторить</Button>
        <Button
          variant="ghost"
          onClick={() => {
            dispatch(sessionEnded());
            dispatch(baseApi.util.resetApiState());
          }}
        >
          Перейти ко входу
        </Button>
      </main>
    );
  }

  const user = session.currentData?.user;
  if (!user) {
    return (
      <p role="status" className="mx-auto max-w-md px-4 py-10">
        Проверяем сессию…
      </p>
    );
  }

  if (!role || role !== user.role) {
    const { from } = (location.state as AccessState | null) ?? {};
    return (
      <Navigate
        to={destination(user.role, !role && location.pathname === paths.login ? from : undefined)}
        replace
        state={{
          authNotice: role
            ? 'Этот раздел доступен другой роли.'
            : from || !alreadySignedIn
              ? undefined
              : 'Вы уже вошли.',
        }}
      />
    );
  }

  return children;
}
