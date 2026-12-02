import { useNavigate } from 'react-router';
import { LogOut } from 'lucide-react';
import { useLogoutMutation } from '@/entities/session/api';
import { paths } from '@/routes/paths';

export function SignOutButton({
  className,
  iconOnly = false,
}: {
  className: string;
  iconOnly?: boolean;
}) {
  const navigate = useNavigate();
  const [logout, { isLoading }] = useLogoutMutation();

  async function signOut() {
    await logout();
    void navigate(paths.login, { replace: true, state: { authNotice: 'Вы вышли из аккаунта.' } });
  }

  return (
    <button
      type="button"
      aria-label="Выйти"
      disabled={isLoading}
      onClick={() => void signOut()}
      className={className}
    >
      {iconOnly ? <LogOut aria-hidden className="size-4" /> : 'Выйти'}
    </button>
  );
}
