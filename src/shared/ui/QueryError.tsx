import { apiErrorMessage } from '@/shared/api/errors';
import { Button } from './Button';
import { Notice } from './Notice';

export function QueryError({
  title,
  error,
  retry,
}: {
  title: string;
  error: unknown;
  retry: () => void;
}) {
  return (
    <div className="space-y-3">
      <Notice live tone="warning" title={title}>
        {apiErrorMessage(error)}
      </Notice>
      <Button variant="secondary" onClick={retry}>
        Повторить
      </Button>
    </div>
  );
}
