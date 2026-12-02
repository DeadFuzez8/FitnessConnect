import type { PhotoAngle } from '@/entities/report/model';

const MAX_MB = 10;

export type PhotoSelection = Partial<Record<PhotoAngle, File>>;

export function validatePhoto(file: File): string | null {
  if (!file.type.startsWith('image/')) return 'Нужна фотография в формате JPG, PNG или HEIC';
  if (file.size > MAX_MB * 1024 * 1024) return `Файл больше ${MAX_MB} МБ, выберите поменьше`;
  return null;
}
