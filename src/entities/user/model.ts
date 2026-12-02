import { z } from 'zod';
import {
  accountPhoneSchema,
  emailSchema,
  idSchema,
  passwordSchema,
  phoneSchema,
} from '@/shared/lib/schema';

export const roleSchema = z.enum(['client', 'trainer']);
export type Role = z.infer<typeof roleSchema>;

export const publicUserSchema = z.object({
  id: idSchema,
  role: roleSchema,
  email: emailSchema.optional(),
  phone: phoneSchema.optional(),
});
export type PublicUser = z.infer<typeof publicUserSchema>;

const contactFields = { email: emailSchema.optional(), phone: accountPhoneSchema.optional() };
const oneContact = ({ email, phone }: { email?: string | undefined; phone?: string | undefined }) =>
  Boolean(email) !== Boolean(phone);

export const loginInputSchema = z
  .object({
    ...contactFields,
    password: z.string().min(1, 'Введите пароль'),
  })
  .refine(oneContact, {
    path: ['email'],
    message: 'Укажите один способ входа',
    when: ({ value }) => typeof value === 'object' && value !== null,
  });
export type LoginInput = z.input<typeof loginInputSchema>;

export const recoveryContactSchema = z.object(contactFields).refine(oneContact, {
  path: ['email'],
  message: 'Укажите почту или телефон',
});
export const recoveryCodeSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-f]{12}$/i, 'Введите демо-код')
  .transform((code) => code.toLowerCase());
export const resetPasswordSchema = z.object({ code: recoveryCodeSchema, password: passwordSchema });

export const authResponseSchema = z.object({
  token: z.string().min(16),
  user: publicUserSchema,
});
export type AuthResponse = z.infer<typeof authResponseSchema>;
