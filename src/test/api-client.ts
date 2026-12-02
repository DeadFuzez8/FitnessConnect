import { DEMO_PASSWORD } from '@/mocks/db/seed';
import { env } from '@/shared/config/env';

export const ACCOUNTS = {
  trainer: 'marina.kovaleva@fitnessconnect.demo',
  anna: 'anna.s@example.com',
  dmitry: 'd.orlov@example.com',
} as const;

interface CallOptions {
  token?: string | undefined;
  body?: unknown;
  raw?: BodyInit;
  contentType?: string;
}

export async function call(method: string, path: string, options: CallOptions = {}) {
  const headers = new Headers();
  if (options.token) headers.set('Authorization', `Bearer ${options.token}`);
  let body: BodyInit | undefined;
  if (options.raw !== undefined) {
    body = options.raw;
    if (options.contentType) headers.set('Content-Type', options.contentType);
  } else if (options.body !== undefined) {
    body = JSON.stringify(options.body);
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(`${env.apiBaseUrl}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body } : {}),
  });
  const type = response.headers.get('Content-Type') ?? '';
  const data: unknown = type.includes('application/json')
    ? await response.json()
    : response.status === 204
      ? null
      : await response.arrayBuffer();
  return { status: response.status, data, headers: response.headers };
}

export async function loginAs(email: string, password: string = DEMO_PASSWORD): Promise<string> {
  const res = await call('POST', '/auth/login', { body: { email, password } });
  if (res.status !== 200) throw new Error(`Вход ${email} не удался: ${res.status}`);
  return (res.data as { token: string }).token;
}
