import { delay, http, type HttpHandler } from 'msw';
import { z } from 'zod';
import type { ApiErrorCode } from '@/shared/api/errors';
import type { MockDatabase } from '../db/database';
import type { TextStore } from '../db/storage';
import { ApiError, errorResponse } from './http';

export interface RouteContext {
  request: Request;
  url: URL;
  params: Record<string, string>;
  db: MockDatabase;
}
type RouteHandler = (ctx: RouteContext) => Response | Promise<Response>;
type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

export const FAULTS_KEY = 'fitnessconnect:mock-faults';
export const faultRuleSchema = z.object({
  method: z.string().optional(),
  path: z.string(),
  status: z.number().int().min(400).max(599),
  message: z.string().optional(),
});
export type FaultRule = z.infer<typeof faultRuleSchema>;

export function readFaults(store: TextStore): FaultRule[] {
  try {
    const parsed = z.array(faultRuleSchema).safeParse(JSON.parse(store.read(FAULTS_KEY) ?? '[]'));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

const FAULT_CODES: Partial<Record<number, ApiErrorCode>> = {
  400: 'VALIDATION',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  415: 'UNSUPPORTED_MEDIA_TYPE',
};
const faultCode = (status: number): ApiErrorCode =>
  FAULT_CODES[status] ?? (status >= 500 ? 'INTERNAL' : 'VALIDATION');

export interface MockApiOptions {
  baseUrl: string;
  db: () => Promise<MockDatabase>;
  latency?: () => number;
  faults?: () => FaultRule[];
}

export function createRouter(options: MockApiOptions) {
  const handlers: HttpHandler[] = [];
  const base = options.baseUrl.replace(/\/$/, '');
  const pathOf = (url: URL) => url.pathname.slice(new URL(base, url.origin).pathname.length);

  const add = (method: Method, path: string, handler: RouteHandler) => {
    handlers.push(
      http[method](`${base}${path}`, async ({ request, params }) => {
        const wait = options.latency?.() ?? 0;
        if (wait > 0) await delay(wait);
        const url = new URL(request.url);
        const fault = options
          .faults?.()
          .find(
            (f) =>
              (!f.method || f.method.toUpperCase() === request.method) &&
              pathOf(url).includes(f.path),
          );
        if (fault) {
          return errorResponse(
            new ApiError(
              fault.status,
              faultCode(fault.status),
              fault.message ?? 'Демо-сервер вернул ошибку по настройке',
            ),
          );
        }
        try {
          const db = await options.db();
          const flat = Object.fromEntries(
            Object.entries(params).map(([k, v]) => [
              k,
              Array.isArray(v) ? String(v[0]) : String(v),
            ]),
          );
          return await handler({ request, url, params: flat, db });
        } catch (error) {
          return errorResponse(error);
        }
      }),
    );
  };

  return {
    handlers,
    get: (path: string, h: RouteHandler) => add('get', path, h),
    post: (path: string, h: RouteHandler) => add('post', path, h),
    put: (path: string, h: RouteHandler) => add('put', path, h),
    patch: (path: string, h: RouteHandler) => add('patch', path, h),
    delete: (path: string, h: RouteHandler) => add('delete', path, h),
  };
}
export type Router = ReturnType<typeof createRouter>;
