import { z } from 'zod';
import { photoSetSchema } from '@/entities/report/model';
import {
  accountPhoneSchema,
  emailSchema,
  idSchema,
  isoDateSchema,
  phoneSchema,
} from '@/shared/lib/schema';
import { RANGES } from '@/shared/lib/validation';

export const experienceSchema = z.enum(['none', 'beginner', 'regular', 'advanced'], {
  error: 'Выберите опыт тренировок',
});
export type Experience = z.infer<typeof experienceSchema>;

export const EXPERIENCE_LABELS: Record<Experience, string> = {
  none: 'Не тренировался',
  beginner: 'Меньше года',
  regular: '1–3 года',
  advanced: 'Больше 3 лет',
};

export const limitationsSchema = z
  .string()
  .trim()
  .min(3, 'Опишите ограничения: тренер учтёт их в плане')
  .max(1000)
  .nullable();

export const ageSchema = z
  .number('Укажите возраст')
  .int('Возраст целым числом')
  .min(14, 'Возраст от 14 до 90 лет')
  .max(90, 'Возраст от 14 до 90 лет');

export const goalSchema = z
  .string()
  .trim()
  .min(10, 'Опишите цель хотя бы одним предложением')
  .max(1000);

export const clientSchema = z.object({
  id: idSchema,
  userId: idSchema,
  trainerId: idSchema,
  firstName: z.string().trim().min(1, 'Укажите имя').max(60),
  lastName: z.string().trim().max(60),
  email: emailSchema.optional(),
  phone: phoneSchema.optional(),
  age: ageSchema,
  height: z.number().min(RANGES.height.min).max(RANGES.height.max),
  goal: goalSchema,
  limitations: limitationsSchema,
  experience: experienceSchema,
  experienceNote: z.string().max(500).optional(),
  currentDiet: z.string().max(1000).optional(),
  photos: photoSetSchema,
  avatarId: idSchema.optional(),
  starred: z.boolean(),
  registeredAt: isoDateSchema,
});
export type Client = z.infer<typeof clientSchema>;

export const clientUpdateSchema = z
  .object({
    firstName: clientSchema.shape.firstName,
    lastName: clientSchema.shape.lastName,
    email: emailSchema.nullable(),
    phone: accountPhoneSchema.nullable(),
    age: ageSchema,
    goal: goalSchema,
    limitations: limitationsSchema,
    experience: experienceSchema,
    experienceNote: z.string().trim().max(500),
    currentDiet: z.string().trim().max(1000),
    photos: photoSetSchema,
    avatarId: idSchema.nullable(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Нет изменений');
export type ClientUpdate = z.input<typeof clientUpdateSchema>;

export const fullName = (p: { firstName: string; lastName: string }) =>
  `${p.firstName} ${p.lastName}`.trim();

export const initials = (p: { firstName: string; lastName: string }) =>
  (p.lastName
    ? `${p.firstName.charAt(0)}${p.lastName.charAt(0)}`
    : p.firstName.slice(0, 2)
  ).toUpperCase();
