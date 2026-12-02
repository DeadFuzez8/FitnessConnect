import { z } from 'zod';
import { formatNumber } from './format';

export function parseDecimal(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  return Number(normalized);
}

export interface Range {
  min: number;
  max: number;
  unit: string;
}

export const rangeText = ({ min, max, unit }: Range) =>
  `от ${formatNumber(min)} до ${formatNumber(max)} ${unit}`;

export const requiredNumber = (label: string, range: Range) =>
  z
    .string()
    .trim()
    .min(1, `Укажите ${label}`)
    .refine((v) => parseDecimal(v) !== null, 'Введите число, например 72,4')
    .refine(
      (v) => {
        const n = parseDecimal(v);
        return n === null || (n >= range.min && n <= range.max);
      },
      `Проверьте значение: ${rangeText(range)}`,
    );

export const optionalNumber = (range: Range) =>
  z
    .string()
    .trim()
    .refine((v) => v === '' || parseDecimal(v) !== null, 'Введите число или оставьте поле пустым')
    .refine(
      (v) => {
        const n = parseDecimal(v);
        return n === null || (n >= range.min && n <= range.max);
      },
      `Проверьте значение: ${rangeText(range)}`,
    );

export const measurement = (range: Range) =>
  z
    .number('Введите число')
    .finite('Введите число')
    .min(range.min, `Проверьте значение: ${rangeText(range)}`)
    .max(range.max, `Проверьте значение: ${rangeText(range)}`)
    .transform((v) => Math.round(v * 10) / 10);

export const RANGES = {
  weight: { min: 30, max: 250, unit: 'кг' },
  height: { min: 120, max: 230, unit: 'см' },
  waist: { min: 40, max: 200, unit: 'см' },
  hips: { min: 50, max: 200, unit: 'см' },
  chest: { min: 50, max: 200, unit: 'см' },
  arm: { min: 15, max: 70, unit: 'см' },
  leg: { min: 30, max: 100, unit: 'см' },
} as const satisfies Record<string, Range>;
