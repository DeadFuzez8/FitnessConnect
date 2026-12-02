import { expect, test, type Page } from '@playwright/test';

test.skip(({ viewport }) => (viewport?.width ?? 0) < 1000, 'API не зависит от ширины экрана');

test.beforeEach(async ({ page }) => {
  await page.addInitScript("localStorage.setItem('fitnessconnect:mock-latency', '0')");
});

interface ApiResult {
  status: number;
  body: unknown;
}

function api(
  page: Page,
  method: string,
  path: string,
  init: { token?: string; body?: unknown } = {},
) {
  return page.evaluate(
    async ({ method, path, token, body }): Promise<ApiResult> => {
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      const res = await fetch(`/api${path}`, {
        method,
        headers,
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
      const type = res.headers.get('Content-Type') ?? '';
      return { status: res.status, body: type.includes('json') ? await res.json() : null };
    },
    { method, path, token: init.token, body: init.body },
  );
}

async function login(page: Page, email: string) {
  const res = await api(page, 'POST', '/auth/login', { body: { email, password: 'demo2026' } });
  expect(res.status).toBe(200);
  return (res.body as { token: string }).token;
}

async function waitForMockApi(page: Page) {
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect
    .poll(() => page.evaluate<boolean>('Boolean(navigator.serviceWorker.controller)'))
    .toBe(true);
}

async function openApp(page: Page) {
  await page.goto('/prototype');
  await waitForMockApi(page);
}

test('отчёт и фото сохраняются после перезагрузки страницы', async ({ page }) => {
  await openApp(page);
  expect((await api(page, 'POST', '/dev/reset')).status).toBe(204);
  const token = await login(page, 'anna.s@example.com');

  const photo = await page.evaluate(async (t: string): Promise<ApiResult> => {
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 9, 8, 7, 6]);
    const res = await fetch('/api/photos', {
      method: 'POST',
      headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'image/png' },
      body: bytes,
    });
    return { status: res.status, body: await res.json() };
  }, token);
  expect(photo.status).toBe(201);
  const photoId = (photo.body as { id: string }).id;

  const created = await api(page, 'POST', '/reports', {
    token,
    body: { date: '2026-01-05', weight: 67.2, waist: 72, hips: 98, photos: { front: photoId } },
  });
  expect(created.status).toBe(201);

  await page.reload();
  await waitForMockApi(page);

  const reports = await api(page, 'GET', '/reports?from=2026-01-05&to=2026-01-05', { token });
  expect(reports.status).toBe(200);
  expect(reports.body).toMatchObject({
    total: 1,
    items: [{ date: '2026-01-05', weight: 67.2, photos: { front: photoId } }],
  });

  const bytes = await page.evaluate(
    async ({ t, id }: { t: string; id: string }) => {
      const res = await fetch(`/api/photos/${id}`, { headers: { Authorization: `Bearer ${t}` } });
      return {
        status: res.status,
        type: res.headers.get('Content-Type'),
        data: [...new Uint8Array(await res.arrayBuffer())],
      };
    },
    { t: token, id: photoId },
  );
  expect(bytes).toEqual({
    status: 200,
    type: 'image/png',
    data: [0x89, 0x50, 0x4e, 0x47, 9, 8, 7, 6],
  });

  const trainer = await login(page, 'marina.kovaleva@fitnessconnect.demo');
  expect(
    (
      await api(page, 'GET', `/reports?clientId=anna-sokolova&from=2026-01-05&to=2026-01-05`, {
        token: trainer,
      })
    ).body,
  ).toMatchObject({ total: 1 });
  const dmitry = await login(page, 'd.orlov@example.com');
  expect(
    (await api(page, 'GET', '/reports?clientId=anna-sokolova', { token: dmitry })).status,
  ).toBe(403);

  expect((await api(page, 'POST', '/dev/reset')).status).toBe(204);
  const fresh = await login(page, 'anna.s@example.com');
  expect(
    (await api(page, 'GET', '/reports?from=2026-01-05&to=2026-01-05', { token: fresh })).body,
  ).toMatchObject({ total: 0 });
});

test('ошибку сервера можно включить из консоли браузера', async ({ page }) => {
  await openApp(page);
  await page.evaluate(
    `localStorage.setItem('fitnessconnect:mock-faults', JSON.stringify([{ path: '/trainer', status: 500 }]))`,
  );
  const token = await login(page, 'anna.s@example.com');
  const res = await api(page, 'GET', '/trainer', { token });
  expect(res).toMatchObject({ status: 500, body: { error: { code: 'INTERNAL' } } });
  await page.evaluate(`localStorage.removeItem('fitnessconnect:mock-faults')`);
  expect((await api(page, 'GET', '/trainer', { token })).status).toBe(200);
});

test('повреждённые данные в localStorage не ломают приложение: база пересоздаётся', async ({
  page,
}) => {
  await openApp(page);
  await page.evaluate(`localStorage.setItem('fitnessconnect:db:v1', '{"broken":')`);
  await page.reload();
  await waitForMockApi(page);
  const status = await api(page, 'GET', '/dev/status');
  expect(status).toMatchObject({ status: 200, body: { recovered: true } });
  await login(page, 'anna.s@example.com');
});
