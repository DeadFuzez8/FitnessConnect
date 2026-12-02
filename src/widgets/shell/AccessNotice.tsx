import { useLocation } from 'react-router';
import type { AccessState } from '@/routes/SessionAccess';
import { Notice } from '@/shared/ui';

export function AccessNotice() {
  const { state } = useLocation();
  const message = (state as AccessState | null)?.authNotice;
  return message ? <Notice live title={message} className="mb-5" /> : null;
}
