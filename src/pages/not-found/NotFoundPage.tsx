import { Link } from 'react-router';
import { paths } from '@/routes/paths';

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-6">
      <p className="text-sm font-medium text-ink-muted">Ошибка 404</p>
      <h1 className="editorial-title">Такой страницы нет</h1>
      <p className="text-ink-muted">Возможно, ссылка устарела или в адресе опечатка.</p>
      <Link
        to={paths.home}
        className="self-start rounded-control bg-accent-strong px-4 py-2 font-medium text-white hover:bg-accent-hover"
      >
        На главную
      </Link>
    </main>
  );
}
