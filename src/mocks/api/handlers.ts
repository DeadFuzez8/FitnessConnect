import { HttpResponse } from 'msw';
import { ApiError } from './http';
import { chatRoutes } from './chat';
import { authRoutes } from './auth';
import { nutritionRoutes } from './nutrition';
import { profileRoutes } from './profiles';
import { reportRoutes } from './reports';
import { createRouter, type MockApiOptions } from './router';

export function createMockApi(options: MockApiOptions) {
  const router = createRouter(options);
  authRoutes(router);
  chatRoutes(router);
  profileRoutes(router);
  reportRoutes(router);
  nutritionRoutes(router);

  router.post('/dev/reset', async ({ db }) => {
    await db.reset();
    return new HttpResponse(null, { status: 204 });
  });
  router.get('/dev/status', ({ db }) =>
    HttpResponse.json({ seededFor: db.data.seededFor, recovered: db.recovered }),
  );

  const unknown = () => {
    throw new ApiError(404, 'NOT_FOUND', 'Такого адреса API нет');
  };
  for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
    router[method]('/*', unknown);
  }

  return router.handlers;
}
