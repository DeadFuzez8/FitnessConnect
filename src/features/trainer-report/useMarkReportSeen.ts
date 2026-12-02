import { useEffect, useRef } from 'react';
import { useMarkReportsSeenMutation } from '@/entities/client/api';
import type { ProgressReport } from '@/entities/report/model';

export function useMarkReportSeen(report: ProgressReport | undefined) {
  const [mark, state] = useMarkReportsSeenMutation();
  const attempted = useRef<string | undefined>(undefined);
  const id = report?.id;
  const clientId = report?.clientId;
  const unseen = report?.seenByTrainerAt === null;

  useEffect(() => {
    if (!unseen || !id || !clientId || attempted.current === id) return;
    attempted.current = id;
    void mark({ clientId, reportIds: [id] });
  }, [clientId, id, mark, unseen]);

  return {
    error:
      unseen &&
      state.isError &&
      state.originalArgs &&
      typeof state.originalArgs !== 'string' &&
      state.originalArgs.reportIds[0] === id
        ? state.error
        : undefined,
    retry: () => {
      if (unseen && id && clientId) void mark({ clientId, reportIds: [id] });
    },
  };
}
