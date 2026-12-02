import { z } from 'zod';
import { optionalNumber, RANGES, requiredNumber } from '@/shared/lib/validation';

export const makeReportSchema = (today: string, takenDates: readonly string[]) =>
  z.object({
    date: z
      .string()
      .min(1, 'Укажите дату замеров')
      .refine((v) => v <= today, 'Дата не может быть в будущем')
      .refine((v) => !takenDates.includes(v), 'Отчёт за эту дату уже есть'),
    weight: requiredNumber('вес', RANGES.weight),
    waist: requiredNumber('обхват талии', RANGES.waist),
    hips: requiredNumber('обхват бёдер', RANGES.hips),
    chest: optionalNumber(RANGES.chest),
    arm: optionalNumber(RANGES.arm),
    leg: optionalNumber(RANGES.leg),
    height: optionalNumber(RANGES.height),
    age: z
      .string()
      .trim()
      .refine(
        (v) => !v || (/^\d+$/.test(v) && Number(v) >= 14 && Number(v) <= 90),
        'Возраст от 14 до 90 лет',
      ),
  });

export type ReportValues = z.input<ReturnType<typeof makeReportSchema>>;
