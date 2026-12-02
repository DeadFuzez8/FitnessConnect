import { fullName, initials } from '@/entities/client/model';
import { usePhotoUrl } from '@/entities/report/usePhotoUrl';
import type { Trainer } from '@/entities/trainer/model';
import { Avatar } from '@/shared/ui';

export function TrainerAvatar({ trainer, size = 'md' }: { trainer: Trainer; size?: 'md' | 'lg' }) {
  const url = usePhotoUrl(trainer.avatarId);
  return (
    <Avatar
      initials={initials(trainer)}
      name={fullName(trainer)}
      size={size}
      decorative
      photoUrl={url}
    />
  );
}
