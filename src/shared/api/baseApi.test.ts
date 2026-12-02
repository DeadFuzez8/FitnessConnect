import { http, HttpResponse } from 'msw';
import { makeStore } from '@/app/store';
import { server } from '@/test/msw-server';
import { baseApi } from './baseApi';

const pingApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    ping: build.query<{ ok: boolean }, undefined>({ query: () => 'ping' }),
  }),
});

describe('baseApi', () => {
  it('выполняет запрос через MSW', async () => {
    server.use(http.get('http://localhost/api/ping', () => HttpResponse.json({ ok: true })));
    const store = makeStore();
    const result = await store.dispatch(pingApi.endpoints.ping.initiate(undefined));
    expect(result.data).toEqual({ ok: true });
  });

  it('возвращает ошибку при ответе сервера 500', async () => {
    server.use(
      http.get('http://localhost/api/ping', () => new HttpResponse(null, { status: 500 })),
    );
    const store = makeStore();
    const result = await store.dispatch(pingApi.endpoints.ping.initiate(undefined));
    expect(result.error).toMatchObject({ status: 500 });
  });
});
