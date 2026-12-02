import { z } from 'zod';
import { idSchema, isoDateSchema, isoDateTimeSchema } from '@/shared/lib/schema';
import { measurement, RANGES } from '@/shared/lib/validation';

export type MetricKey = 'weight' | 'waist' | 'hips' | 'chest' | 'arm' | 'leg' | 'height' | 'age';

export const photoAngleSchema = z.enum(['front', 'side', 'back']);
export type PhotoAngle = z.infer<typeof photoAngleSchema>;
export const PHOTO_ANGLES: readonly PhotoAngle[] = ['front', 'side', 'back'];

export const photoSetSchema = z.object({
  front: idSchema.optional(),
  side: idSchema.optional(),
  back: idSchema.optional(),
});
export type PhotoSet = z.infer<typeof photoSetSchema>;

export const PLACEHOLDER_PHOTO_PREFIX = 'placeholder:';
export const isPlaceholderPhoto = (id: string) => id.startsWith(PLACEHOLDER_PHOTO_PREFIX);

export const photoAngles = (photos: PhotoSet): PhotoAngle[] =>
  PHOTO_ANGLES.filter((angle) => photos[angle] !== undefined);

const measurements = {
  weight: measurement(RANGES.weight),
  waist: measurement(RANGES.waist),
  hips: measurement(RANGES.hips),
  chest: measurement(RANGES.chest).optional(),
  arm: measurement(RANGES.arm).optional(),
  leg: measurement(RANGES.leg).optional(),
  height: measurement(RANGES.height).optional(),
  age: z.number().int().min(14).max(90).optional(),
};

export const progressReportSchema = z.object({
  id: idSchema,
  clientId: idSchema,
  date: isoDateSchema,
  ...measurements,
  photos: photoSetSchema,
  createdAt: isoDateTimeSchema,
  seenByTrainerAt: isoDateTimeSchema.nullable(),
});
export type ProgressReport = z.infer<typeof progressReportSchema>;

export const reportInputSchema = (today: string) =>
  z.object({
    date: isoDateSchema.refine((v) => v <= today, 'Дата не может быть в будущем'),
    ...measurements,
    photos: photoSetSchema.default({}),
  });
export type ReportInput = z.input<ReturnType<typeof reportInputSchema>>;

export const isNewReport = (r: Pick<ProgressReport, 'seenByTrainerAt'>) =>
  r.seenByTrainerAt === null;

export interface MetricMeta {
  key: MetricKey;
  label: string;
  unit: 'кг' | 'см' | 'лет';
  required: boolean;
  color: string;
  marker: 'circle' | 'square' | 'triangle' | 'diamond' | 'cross' | 'ring' | 'bar';
}

export const METRICS: readonly MetricMeta[] = [
  { key: 'weight', label: 'Вес', unit: 'кг', required: true, color: '#202321', marker: 'circle' },
  { key: 'waist', label: 'Талия', unit: 'см', required: true, color: '#C4622F', marker: 'square' },
  { key: 'hips', label: 'Бёдра', unit: 'см', required: true, color: '#5B7560', marker: 'triangle' },
  {
    key: 'chest',
    label: 'Грудь',
    unit: 'см',
    required: false,
    color: '#7A5C48',
    marker: 'diamond',
  },
  { key: 'arm', label: 'Рука', unit: 'см', required: false, color: '#46647A', marker: 'cross' },
  { key: 'leg', label: 'Нога', unit: 'см', required: false, color: '#9A7A2E', marker: 'ring' },
  { key: 'height', label: 'Рост', unit: 'см', required: false, color: '#4B4F6B', marker: 'bar' },
  { key: 'age', label: 'Возраст', unit: 'лет', required: false, color: '#7D4845', marker: 'ring' },
];

export const metricMeta = (key: MetricKey): MetricMeta => {
  const meta = METRICS.find((m) => m.key === key);
  if (!meta) throw new Error(`Неизвестный параметр: ${key}`);
  return meta;
};

export const photoUploadSchema = z.object({
  id: idSchema,
  type: z.string(),
  size: z.number().int().min(1),
});
export type PhotoUpload = z.infer<typeof photoUploadSchema>;

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
