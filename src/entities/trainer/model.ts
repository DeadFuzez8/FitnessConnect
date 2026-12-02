import { z } from 'zod';
import { emailSchema, idSchema, phoneSchema, telegramSchema } from '@/shared/lib/schema';

export const trainerSchema = z.object({
  id: idSchema,
  userId: idSchema,
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().max(60),
  email: emailSchema,
  phone: phoneSchema,
  telegram: telegramSchema,
  whatsapp: phoneSchema,
  about: z
    .string()
    .trim()
    .min(20, 'Пара предложений о себе: клиенты видят это на главной')
    .max(600),
  avatarId: idSchema.optional(),
});
export type Trainer = z.infer<typeof trainerSchema>;

export const trainerContactSchema = trainerSchema.pick({
  email: true,
  phone: true,
  telegram: true,
  whatsapp: true,
  about: true,
});

export const trainerUpdateSchema = trainerContactSchema
  .extend({ avatarId: idSchema.nullable() })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Нет изменений');
export type TrainerUpdate = z.input<typeof trainerUpdateSchema>;
