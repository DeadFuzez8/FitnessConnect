import { HttpResponse } from 'msw';
import type { z } from 'zod';
import type { ApiErrorBody, ApiErrorCode } from '@/shared/api/errors';
import type { MockDatabase } from '../db/database';
import { StorageFullError } from '../db/database';
import type { ClientRecord, TrainerRecord, UserRecord } from '../db/state';

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly fields: Record<string, string> | undefined;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    fields?: Record<string, string>,
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const notFound = (what: string) => new ApiError(404, 'NOT_FOUND', `${what} не найден`);
export const forbidden = (message = 'Недостаточно прав для этого действия') =>
  new ApiError(403, 'FORBIDDEN', message);
export const conflict = (message: string, fields?: Record<string, string>) =>
  new ApiError(409, 'CONFLICT', message, fields);

export function errorResponse(error: unknown) {
  if (error instanceof ApiError) {
    const body: ApiErrorBody = {
      error: {
        code: error.code,
        message: error.message,
        ...(error.fields ? { fields: error.fields } : {}),
      },
    };
    return HttpResponse.json(body, { status: error.status });
  }
  const message =
    error instanceof StorageFullError ? error.message : 'Внутренняя ошибка демо-сервера';
  const body: ApiErrorBody = { error: { code: 'INTERNAL', message } };
  return HttpResponse.json(body, { status: 500 });
}

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    fields[key] ??= issue.message;
  }
  return fields;
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ApiError(400, 'VALIDATION', 'Тело запроса должно быть JSON');
  }
}

export function validate<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new ApiError(400, 'VALIDATION', 'Проверьте данные формы', fieldErrors(result.error));
  }
  return result.data;
}

export interface Actor {
  user: UserRecord;
  trainer: TrainerRecord | undefined;
  client: ClientRecord | undefined;
}

export function authenticate(
  db: MockDatabase,
  request: Request,
  roles?: ReadonlyArray<UserRecord['role']>,
): Actor {
  const header = request.headers.get('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const session = token ? db.data.sessions.find((s) => s.token === token) : undefined;
  const user = session && db.data.users.find((u) => u.id === session.userId);
  if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Войдите, чтобы продолжить');
  if (roles && !roles.includes(user.role)) {
    throw forbidden(
      user.role === 'client' ? 'Раздел доступен только тренеру' : 'Раздел доступен только клиентам',
    );
  }
  return {
    user,
    trainer: db.data.trainers.find((t) => t.userId === user.id),
    client: db.data.clients.find((c) => c.userId === user.id),
  };
}

export function pageParams(url: URL, defaultPerPage: number, maxPerPage = 100) {
  const page = Number(url.searchParams.get('page') ?? '1');
  const perPage = Number(url.searchParams.get('perPage') ?? String(defaultPerPage));
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(perPage) || perPage < 1) {
    throw new ApiError(400, 'VALIDATION', 'page и perPage — целые числа от 1');
  }
  return { page, perPage: Math.min(perPage, maxPerPage) };
}

export function paginateAll<T>(items: readonly T[], page: number, perPage: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / perPage));
  const start = (page - 1) * perPage;
  return {
    items: items.slice(start, start + perPage),
    page,
    perPage,
    total: items.length,
    totalPages,
  };
}
