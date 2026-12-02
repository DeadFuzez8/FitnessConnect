import type { TrainerComment } from '@/entities/comment/model';
import type { Paginated } from '@/shared/lib/schema';
import { formatDate, formatDayMonth } from '@/shared/lib/format';
import { Pagination } from '@/shared/ui';

export function CommentList({
  data: view,
  emptyText,
  onPageChange,
}: {
  data: Paginated<TrainerComment>;
  emptyText: string;
  onPageChange: (page: number) => void;
}) {
  const { perPage, total } = view;

  if (total === 0) return <p className="py-6 text-ink-muted">{emptyText}</p>;

  return (
    <div>
      <ol>
        {view.items.map((c) => (
          <li
            key={c.id}
            className="grid gap-1 border-b border-line py-4 first:pt-0 sm:grid-cols-[132px_1fr] sm:gap-6"
          >
            <p className="text-sm">
              <span className="font-semibold">Отчёт {formatDayMonth(c.reportDate)}</span>
              <span className="sr-only">
                , комментарий от {formatDate(c.createdAt.slice(0, 10))}
              </span>
            </p>
            <p className="min-w-0 max-w-[68ch] break-words whitespace-pre-wrap text-[15px] leading-relaxed">
              {c.text}
            </p>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink-muted">
          {view.items.length < total
            ? `Показано ${(view.page - 1) * perPage + 1}–${(view.page - 1) * perPage + view.items.length} из ${total}`
            : `Всего ${total}`}
        </p>
        <Pagination
          page={view.page}
          totalPages={view.totalPages}
          onChange={onPageChange}
          label="Страницы комментариев"
          className="flex-wrap"
        />
      </div>
    </div>
  );
}
