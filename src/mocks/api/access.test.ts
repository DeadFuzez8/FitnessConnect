import { DEMO_CLIENT_ID } from '@/mocks/db/seed';
import { ACCOUNTS, call, loginAs } from '@/test/api-client';

type Expect = 'ok' | 401 | 403;
interface Row {
  method: string;
  path: string;
  anonymous: Expect;
  client: Expect;
  trainer: Expect;
}

const C = DEMO_CLIENT_ID;
const DAY_PLANS = '/nutrition/categories/snizhenie-vesa/subcategories/ratsion-1600-kkal/day-plans';

const MATRIX: Row[] = [
  { method: 'POST', path: '/auth/login', anonymous: 'ok', client: 'ok', trainer: 'ok' },
  { method: 'POST', path: '/auth/register', anonymous: 'ok', client: 'ok', trainer: 'ok' },
  { method: 'GET', path: '/auth/me', anonymous: 401, client: 'ok', trainer: 'ok' },
  { method: 'GET', path: '/trainer', anonymous: 401, client: 'ok', trainer: 'ok' },
  { method: 'PATCH', path: '/trainer', anonymous: 401, client: 403, trainer: 'ok' },
  { method: 'GET', path: '/me/profile', anonymous: 401, client: 'ok', trainer: 403 },
  { method: 'PATCH', path: '/me/profile', anonymous: 401, client: 'ok', trainer: 403 },
  { method: 'GET', path: '/clients', anonymous: 401, client: 403, trainer: 'ok' },
  { method: 'GET', path: `/clients/${C}`, anonymous: 401, client: 403, trainer: 'ok' },
  { method: 'PATCH', path: `/clients/${C}`, anonymous: 401, client: 403, trainer: 'ok' },
  { method: 'POST', path: `/clients/${C}/seen`, anonymous: 401, client: 403, trainer: 'ok' },
  { method: 'GET', path: '/reports', anonymous: 401, client: 'ok', trainer: 'ok' },
  { method: 'POST', path: '/reports', anonymous: 401, client: 'ok', trainer: 403 },
  { method: 'GET', path: '/comments', anonymous: 401, client: 'ok', trainer: 'ok' },
  { method: 'POST', path: '/comments', anonymous: 401, client: 403, trainer: 'ok' },
  { method: 'POST', path: '/photos', anonymous: 401, client: 'ok', trainer: 'ok' },
  { method: 'GET', path: '/nutrition/categories', anonymous: 401, client: 403, trainer: 'ok' },
  { method: 'POST', path: '/nutrition/categories', anonymous: 401, client: 403, trainer: 'ok' },
  {
    method: 'POST',
    path: '/nutrition/categories/snizhenie-vesa/subcategories',
    anonymous: 401,
    client: 403,
    trainer: 'ok',
  },
  { method: 'GET', path: DAY_PLANS, anonymous: 401, client: 403, trainer: 'ok' },
  { method: 'POST', path: DAY_PLANS, anonymous: 401, client: 403, trainer: 'ok' },
  {
    method: 'GET',
    path: '/nutrition/day-plans/day_loss_1',
    anonymous: 401,
    client: 403,
    trainer: 'ok',
  },
  { method: 'GET', path: `/clients/${C}/assignment`, anonymous: 401, client: 403, trainer: 'ok' },
  { method: 'PUT', path: `/clients/${C}/assignment`, anonymous: 401, client: 403, trainer: 'ok' },
  { method: 'GET', path: '/me/assignment', anonymous: 401, client: 'ok', trainer: 403 },
];

async function statusOf(method: string, path: string, token?: string) {
  const res = await call(method, path, {
    token,
    ...(method === 'GET' ? {} : { body: {} }),
  });
  return res.status;
}

function check(status: number, expected: Expect) {
  if (expected === 'ok') expect([401, 403]).not.toContain(status);
  else expect(status).toBe(expected);
}

describe('матрица доступа', () => {
  it.each(MATRIX)('$method $path', async (row) => {
    const client = await loginAs(ACCOUNTS.anna);
    const trainer = await loginAs(ACCOUNTS.trainer);
    check(await statusOf(row.method, row.path), row.anonymous);
    check(await statusOf(row.method, row.path, client), row.client);
    check(await statusOf(row.method, row.path, trainer), row.trainer);
  });

  it('поддельный и пустой токены — 401', async () => {
    expect(await statusOf('GET', '/auth/me', 'deadbeef')).toBe(401);
    const res = await call('GET', '/auth/me', { token: '' });
    expect(res.status).toBe(401);
  });
});

it('неизвестный адрес API — JSON 404', async () => {
  const res = await call('GET', '/no/such/endpoint');
  expect(res.status).toBe(404);
  expect(res.data).toMatchObject({ error: { code: 'NOT_FOUND' } });
});

describe('клиент видит только свои данные', () => {
  it('чужие отчёты и комментарии по clientId — 403', async () => {
    const dmitry = await loginAs(ACCOUNTS.dmitry);
    expect((await call('GET', `/reports?clientId=${C}`, { token: dmitry })).status).toBe(403);
    expect((await call('GET', `/comments?clientId=${C}`, { token: dmitry })).status).toBe(403);
  });

  it('чужой отчёт по id не раскрывается (404)', async () => {
    const anna = await loginAs(ACCOUNTS.anna);
    const reports = (await call('GET', '/reports', { token: anna })).data as {
      items: { id: string }[];
    };
    const id = reports.items[0]?.id ?? '';
    const dmitry = await loginAs(ACCOUNTS.dmitry);
    expect((await call('GET', `/reports/${id}`, { token: dmitry })).status).toBe(404);
    expect((await call('GET', `/reports/${id}`, { token: anna })).status).toBe(200);
  });

  it('тренер без clientId получает 400, а не чужую выборку', async () => {
    const trainer = await loginAs(ACCOUNTS.trainer);
    expect((await call('GET', '/reports', { token: trainer })).status).toBe(400);
  });
});
