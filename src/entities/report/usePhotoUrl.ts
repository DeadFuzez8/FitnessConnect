import { useEffect, useState } from 'react';
import { useAppSelector } from '@/app/hooks';
import { env } from '@/shared/config/env';
import { isPlaceholderPhoto } from './model';

export function usePhotoUrl(id?: string) {
  const token = useAppSelector((state) => state.session.token);
  const [photo, setPhoto] = useState<{ id: string; token: string; url: string }>();

  useEffect(() => {
    if (!id || !token || isPlaceholderPhoto(id)) return;
    const controller = new AbortController();
    let url: string | undefined;

    async function load(photoId: string, sessionToken: string) {
      const base = env.apiBaseUrl.replace(/\/$/, '');
      const response = await fetch(`${base}/photos/${encodeURIComponent(photoId)}`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
        signal: controller.signal,
      });
      if (!response.ok) return;
      const blob = await response.blob();
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(blob);
      setPhoto({ id: photoId, token: sessionToken, url });
    }

    void load(id, token).catch(() => undefined);
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, token]);

  return photo && photo.id === id && photo.token === token ? photo.url : undefined;
}
