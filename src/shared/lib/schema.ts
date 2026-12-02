import { z } from 'zod';
import { parseISODate, toISODate } from './format';

export const idSchema = z.string().min(1).max(64);

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Дата в формате ГГГГ-ММ-ДД')
  .refine((v) => toISODate(parseISODate(v)) === v, 'Такой даты не существует');

export const isoDateTimeSchema = z.iso.datetime({ offset: true });

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Укажите почту')
  .max(120, 'Слишком длинный адрес')
  .pipe(z.email('Проверьте адрес почты'))
  .transform((v) => v.toLowerCase());

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[\d\s()-]{10,18}$/, 'Номер в формате +7 900 000-00-00');

export function phoneKey(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return /^8\d{10}$/.test(digits) ? '7' + digits.slice(1) : digits;
}

export const accountPhoneSchema = phoneSchema.refine(
  (phone) => /^\d{10,15}$/.test(phoneKey(phone)),
  'Номер должен содержать от 10 до 15 цифр',
);

export const telegramSchema = z
  .string()
  .trim()
  .regex(/^@[A-Za-z0-9_]{5,32}$/, 'Ник в формате @name, от 5 символов');

export const passwordSchema = z
  .string()
  .min(8, 'Минимум 8 символов')
  .max(72, 'Не длиннее 72 символов')
  .regex(/[A-Za-zА-Яа-яЁё]/, 'Добавьте хотя бы одну букву')
  .regex(/\d/, 'Добавьте хотя бы одну цифру');

export const emptyAsUndefined = <S extends z.ZodType>(schema: S) =>
  z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    schema.optional(),
  );

export const optionalText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().max(max, `Не длиннее ${max} символов`).optional(),
  );

export interface Paginated<T> {
  items: T[];
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
}

export const paginatedSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    page: z.number().int().min(1),
    perPage: z.number().int().min(1),
    total: z.number().int().min(0),
    totalPages: z.number().int().min(1),
  });
