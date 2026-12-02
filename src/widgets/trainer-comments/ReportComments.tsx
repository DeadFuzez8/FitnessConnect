import { useState } from 'react';
import { useGetCommentsQuery } from '@/entities/comment/api';
import { QueryError } from '@/shared/ui/QueryError';
import { CommentList } from './CommentList';

export function ReportComments({
  clientId,
  reportId,
  perPage,
  emptyText,
}: {
  clientId?: string;
  reportId?: string;
  perPage: number;
  emptyText: string;
}) {
  const [page, setPage] = useState(1);
  const query = useGetCommentsQuery({
    page,
    perPage,
    ...(clientId ? { clientId } : {}),
    ...(reportId ? { reportId } : {}),
  });
  if (query.isError)
    return (
      <QueryError
        title="Не удалось загрузить комментарии"
        error={query.error}
        retry={() => void query.refetch()}
      />
    );
  if (!query.currentData)
    return (
      <p role="status" className="py-4 text-ink-muted">
        Загружаем комментарии…
      </p>
    );
  return <CommentList data={query.currentData} emptyText={emptyText} onPageChange={setPage} />;
}
