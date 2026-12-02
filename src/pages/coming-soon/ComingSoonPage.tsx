import { Link } from 'react-router';

export function ComingSoonPage({
  title,
  stage,
  description,
}: {
  title: string;
  stage: number;
  description: string;
}) {
  return (
    <section className="max-w-xl py-10">
      <p className="text-sm font-semibold text-ink-muted">Этап {stage} плана</p>
      <h1 className="editorial-title mt-2">{title}</h1>
      <p className="mt-3 leading-relaxed text-ink-muted">{description}</p>
      <Link
        to="/prototype"
        className="mt-6 inline-block font-semibold text-accent-text underline-offset-4 hover:underline"
      >
        Вернуться к экранам прототипа
      </Link>
    </section>
  );
}
