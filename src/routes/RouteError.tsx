import { isRouteErrorResponse, useRouteError } from 'react-router';

export function RouteError() {
  const error = useRouteError();
  const details = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-6">
      <h1 className="editorial-title">Не удалось открыть страницу</h1>
      <p className="text-ink-muted">
        Попробуйте обновить страницу. Если ошибка повторяется, вернитесь на главную.
      </p>
      {details && <p className="text-sm text-ink-muted">Код: {details}</p>}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-control bg-accent-strong px-4 py-2 font-medium text-white hover:bg-accent-hover"
        >
          Обновить
        </button>
        <a
          href="/"
          className="px-4 py-2 font-medium text-accent-text underline-offset-4 hover:underline"
        >
          На главную
        </a>
      </div>
    </main>
  );
}
