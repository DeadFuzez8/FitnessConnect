import { z } from 'zod';

export const apiErrorCodeSchema = z.enum([
  'VALIDATION',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'PAYLOAD_TOO_LARGE',
  'UNSUPPORTED_MEDIA_TYPE',
  'INTERNAL',
]);
export type ApiErrorCode = z.infer<typeof apiErrorCodeSchema>;

export const apiErrorBodySchema = z.object({
  error: z.object({
    code: apiErrorCodeSchema,
    message: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
  }),
});
export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;

const FALLBACK = 'Не удалось выполнить запрос. Проверьте соединение и попробуйте ещё раз.';

export function apiErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'data' in error) {
    const parsed = apiErrorBodySchema.safeParse(error.data);
    if (parsed.success) return parsed.data.error.message;
  }
  return FALLBACK;
}

export function apiFieldErrors(error: unknown): Record<string, string> {
  if (typeof error === 'object' && error !== null && 'data' in error) {
    const parsed = apiErrorBodySchema.safeParse(error.data);
    if (parsed.success) return parsed.data.error.fields ?? {};
  }
  return {};
}
