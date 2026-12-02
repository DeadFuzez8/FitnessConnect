import { fullName, initials, type Client } from '@/entities/client/model';
import { usePhotoUrl } from '@/entities/report/usePhotoUrl';
import { Avatar } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';

const styles = { sm: 'size-8', xl: 'size-20' };

export function ClientAvatar({ client, size }: { client: Client; size: keyof typeof styles }) {
  const url = usePhotoUrl(client.avatarId);
  const name = fullName(client);

  return url ? (
    <img src={url} alt={name} className={cn('shrink-0 rounded-full object-cover', styles[size])} />
  ) : (
    <Avatar initials={initials(client)} name={name} size={size} />
  );
}
