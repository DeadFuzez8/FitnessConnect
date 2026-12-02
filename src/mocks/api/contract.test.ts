import { z } from 'zod';
import { clientSchema } from '@/entities/client/model';
import { clientListItemSchema } from '@/entities/client/status';
import { commentSchema } from '@/entities/comment/model';
import {
  assignmentResponseSchema,
  categoryTreeSchema,
  dayPlanListSchema,
  dayPlanSchema,
  docFromParagraphs,
  subcategorySchema,
} from '@/entities/nutrition/model';
import { photoUploadSchema, progressReportSchema } from '@/entities/report/model';
import { trainerSchema } from '@/entities/trainer/model';
import { authResponseSchema, publicUserSchema } from '@/entities/user/model';
import { DEMO_CLIENT_ID } from '@/mocks/db/seed';
import { apiErrorBodySchema } from '@/shared/api/errors';
import { paginatedSchema } from '@/shared/lib/schema';
import { ACCOUNTS, call, loginAs } from '@/test/api-client';
import { testTextStore } from '@/test/mock-api';
import { FAULTS_KEY } from './router';

type Res = Awaited<ReturnType<typeof call>>;

function expectError(res: Res, status: number, code: string) {
  expect(res.status).toBe(status);
  const body = apiErrorBodySchema.parse(res.data);
  expect(body.error.code).toBe(code);
  expect(body.error.message.length).toBeGreaterThan(0);
  return body.error;
}

const registration = (email = 'new.client@example.com') => ({
  firstName: 'Вера',
  email,
  password: 'secret-123',
  age: 31,
  goal: 'Снизить вес на 5 кг к лету без жёстких диет',
  limitations: null,
  experience: 'beginner',
  weight: 72.4,
  height: 168,
  waist: 78,
  hips: 102,
});

describe('авторизация', () => {
  it('восстанавливает пароль по телефону, отзывает сессии и отклоняет повтор кода', async () => {
    const token = await loginAs(ACCOUNTS.anna);
    const request = await call('POST', '/auth/password-reset/request', {
      body: { phone: '8 900 000-45-10' },
    });
    expect(request.status).toBe(200);
    const { code } = z.object({ code: z.string() }).parse(request.data);
    const reset = () =>
      call('POST', '/auth/password-reset/confirm', {
        body: { code, password: 'new-demo2026' },
      });
    expect((await reset()).status).toBe(200);
    expect((await reset()).status).toBe(400);
    expect((await call('GET', '/auth/me', { token })).status).toBe(401);
    expect(
      (await call('POST', '/auth/login', { body: { email: ACCOUNTS.anna, password: 'demo2026' } }))
        .status,
    ).toBe(401);
    expect(await loginAs(ACCOUNTS.anna, 'new-demo2026')).toBeTruthy();
  });
  it('вход отдаёт токен и пользователя без пароля', async () => {
    const res = await call('POST', '/auth/login', {
      body: { email: ' Anna.S@Example.com ', password: 'demo2026' },
    });
    expect(res.status).toBe(200);
    const body = authResponseSchema.parse(res.data);
    expect(body.user).toEqual({ id: 'usr_anna-sokolova', role: 'client', email: ACCOUNTS.anna });
    expect(JSON.stringify(res.data)).not.toMatch(/password|hash|salt/i);
  });

  it('неверный пароль и неизвестный email дают одинаковую 401', async () => {
    const wrong = await call('POST', '/auth/login', {
      body: { email: ACCOUNTS.anna, password: 'wrong-pass' },
    });
    const unknown = await call('POST', '/auth/login', {
      body: { email: 'nobody@example.com', password: 'demo2026' },
    });
    expect(expectError(wrong, 401, 'UNAUTHORIZED').message).toBe(
      expectError(unknown, 401, 'UNAUTHORIZED').message,
    );
  });

  it('пустое тело и не-JSON — 400 с ошибками полей', async () => {
    const empty = await call('POST', '/auth/login', { body: {} });
    expect(Object.keys(expectError(empty, 400, 'VALIDATION').fields ?? {})).toEqual(
      expect.arrayContaining(['email', 'password']),
    );
    const notJson = await call('POST', '/auth/login', {
      raw: 'email=a',
      contentType: 'text/plain',
    });
    expectError(notJson, 400, 'VALIDATION');
  });

  it('me и выход: после выхода токен больше не работает', async () => {
    const token = await loginAs(ACCOUNTS.trainer);
    const me = await call('GET', '/auth/me', { token });
    expect(z.object({ user: publicUserSchema }).parse(me.data).user.role).toBe('trainer');
    expect((await call('POST', '/auth/logout', { token })).status).toBe(204);
    expectError(await call('GET', '/auth/me', { token }), 401, 'UNAUTHORIZED');
  });

  it('регистрация создаёт клиента, первый отчёт из анкеты и сессию', async () => {
    const res = await call('POST', '/auth/register', { body: registration() });
    expect(res.status).toBe(201);
    const { token, user } = authResponseSchema.parse(res.data);
    expect(user.role).toBe('client');

    const profile = clientSchema.parse((await call('GET', '/me/profile', { token })).data);
    expect(profile).toMatchObject({
      firstName: 'Вера',
      lastName: '',
      email: 'new.client@example.com',
      limitations: null,
      trainerId: 'trn_marina',
      registeredAt: '2026-11-18',
    });
    const reports = paginatedSchema(progressReportSchema).parse(
      (await call('GET', '/reports', { token })).data,
    );
    expect(reports.items).toHaveLength(1);
    expect(reports.items[0]).toMatchObject({ date: '2026-11-18', weight: 72.4, height: 168 });
  });

  it('регистрация: занятый email — 409 с ошибкой поля, неполная анкета — 400', async () => {
    const dup = await call('POST', '/auth/register', { body: registration(ACCOUNTS.anna) });
    expect(expectError(dup, 409, 'CONFLICT').fields).toHaveProperty('email');

    const { limitations: _l, weight: _w, ...partial } = registration();
    const bad = await call('POST', '/auth/register', { body: partial });
    expect(Object.keys(expectError(bad, 400, 'VALIDATION').fields ?? {})).toEqual(
      expect.arrayContaining(['limitations', 'weight']),
    );
  });

  it('регистрирует без почты, распознаёт формат номера и защищает единственный контакт', async () => {
    const { email: _email, ...values } = registration();
    const phone = '+7 000 000-01-67';
    const res = await call('POST', '/auth/register', { body: { ...values, phone } });
    expect(res.status).toBe(201);
    const { user } = authResponseSchema.parse(res.data);
    expect(user).toMatchObject({ role: 'client', phone });
    expect(user.email).toBeUndefined();

    const signIn = await call('POST', '/auth/login', {
      body: { phone: '8 (000) 000-01-67', password: values.password },
    });
    expect(signIn.status).toBe(200);
    const { token } = authResponseSchema.parse(signIn.data);
    const profile = clientSchema.parse((await call('GET', '/me/profile', { token })).data);
    expect(profile.phone).toBe(phone);
    expect(profile.email).toBeUndefined();

    const duplicate = await call('POST', '/auth/register', {
      body: { ...values, phone: '80000000167' },
    });
    expect(expectError(duplicate, 409, 'CONFLICT').fields).toHaveProperty('phone');
    const remove = await call('PATCH', '/me/profile', { token, body: { phone: null } });
    expectError(remove, 400, 'VALIDATION');
  });
});

describe('тренер и клиенты', () => {
  it('открывает клиенту только назначенный аватар тренера и отзывает доступ после удаления', async () => {
    const trainer = await loginAs(ACCOUNTS.trainer);
    const anna = await loginAs(ACCOUNTS.anna);
    const upload = async (token: string) =>
      photoUploadSchema.parse(
        (
          await call('POST', '/photos', {
            token,
            raw: new Uint8Array([1, 2, 3]),
            contentType: 'image/png',
          })
        ).data,
      ).id;
    const avatarId = await upload(trainer);
    const foreignPhoto = await upload(anna);
    expect(
      (await call('PATCH', '/trainer', { token: trainer, body: { avatarId: foreignPhoto } }))
        .status,
    ).toBe(400);
    expect((await call('GET', `/photos/${avatarId}`, { token: anna })).status).toBe(404);
    expect((await call('PATCH', '/trainer', { token: trainer, body: { avatarId } })).status).toBe(
      200,
    );
    expect((await call('GET', '/trainer', { token: anna })).data).toMatchObject({ avatarId });
    expect((await call('GET', `/photos/${avatarId}`, { token: anna })).status).toBe(200);
    expect(
      (await call('PATCH', '/trainer', { token: trainer, body: { avatarId: null } })).status,
    ).toBe(200);
    expect((await call('GET', `/photos/${avatarId}`, { token: anna })).status).toBe(404);
  });
  it('профиль тренера виден тренеру и его клиенту, правка сохраняется', async () => {
    const trainer = await loginAs(ACCOUNTS.trainer);
    const anna = await loginAs(ACCOUNTS.anna);
    const own = trainerSchema.parse((await call('GET', '/trainer', { token: trainer })).data);
    const seenByClient = trainerSchema.parse((await call('GET', '/trainer', { token: anna })).data);
    expect(seenByClient).toEqual(own);

    const patched = await call('PATCH', '/trainer', {
      token: trainer,
      body: { telegram: '@marina_coach_demo' },
    });
    expect(trainerSchema.parse(patched.data).telegram).toBe('@marina_coach_demo');
    const empty = await call('PATCH', '/trainer', { token: trainer, body: {} });
    expectError(empty, 400, 'VALIDATION');
  });

  it('список клиентов: схема, вкладки, поиск, срочные сверху', async () => {
    const token = await loginAs(ACCOUNTS.trainer);
    const all = z
      .array(clientListItemSchema)
      .parse((await call('GET', '/clients', { token })).data);
    expect(all.length).toBeGreaterThanOrEqual(8);
    const firstQuiet = all.findIndex((c) => c.unseenCount === 0);
    expect(all.slice(firstQuiet).every((c) => c.unseenCount === 0)).toBe(true);

    const found = z
      .array(clientListItemSchema)
      .parse((await call('GET', '/clients?q=соко', { token })).data);
    expect(found.map((c) => c.client.id)).toEqual([DEMO_CLIENT_ID]);

    const active = z
      .array(clientListItemSchema)
      .parse((await call('GET', '/clients?tab=active', { token })).data);
    expect(active.every((c) => c.client.starred)).toBe(true);
    expectError(await call('GET', '/clients?tab=bogus', { token }), 400, 'VALIDATION');
  });

  it('звёздочка, «просмотрено» и несуществующий клиент', async () => {
    const token = await loginAs(ACCOUNTS.trainer);
    const starred = await call('PATCH', `/clients/${DEMO_CLIENT_ID}`, {
      token,
      body: { starred: false },
    });
    expect(clientSchema.parse(starred.data).starred).toBe(false);

    const seen = await call('POST', `/clients/${DEMO_CLIENT_ID}/seen`, { token });
    expect(z.object({ updated: z.number() }).parse(seen.data).updated).toBeGreaterThan(0);
    const again = await call('POST', `/clients/${DEMO_CLIENT_ID}/seen`, { token });
    expect(again.data).toEqual({ updated: 0 });

    expectError(await call('GET', '/clients/no-such-client', { token }), 404, 'NOT_FOUND');
  });

  it('клиент меняет свой профиль; email не может совпасть с чужим', async () => {
    const token = await loginAs(ACCOUNTS.anna);
    const res = await call('PATCH', '/me/profile', {
      token,
      body: { goal: 'Удержать вес 66 кг и подтянуть спину', phone: null },
    });
    const profile = clientSchema.parse(res.data);
    expect(profile.goal).toBe('Удержать вес 66 кг и подтянуть спину');
    expect(profile.phone).toBeUndefined();

    const taken = await call('PATCH', '/me/profile', {
      token,
      body: { email: ACCOUNTS.dmitry },
    });
    expectError(taken, 409, 'CONFLICT');
  });
});

describe('отчёты и комментарии', () => {
  it('клиент видит свои отчёты новыми сверху, с фильтром дат и страницами', async () => {
    const token = await loginAs(ACCOUNTS.anna);
    const all = paginatedSchema(progressReportSchema).parse(
      (await call('GET', '/reports', { token })).data,
    );
    const dates = all.items.map((r) => r.date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(all.items.every((r) => r.clientId === DEMO_CLIENT_ID)).toBe(true);

    const month = paginatedSchema(progressReportSchema).parse(
      (await call('GET', '/reports?from=2026-10-18&to=2026-11-18', { token })).data,
    );
    expect(month.items.every((r) => r.date >= '2026-10-18')).toBe(true);

    const page2 = paginatedSchema(progressReportSchema).parse(
      (await call('GET', '/reports?page=2&perPage=5', { token })).data,
    );
    expect(page2).toMatchObject({ page: 2, perPage: 5, total: all.total });
    expect(page2.items[0]?.id).toBe(all.items[5]?.id);
    expectError(await call('GET', '/reports?from=2026-02-30', { token }), 400, 'VALIDATION');
  });

  it('новый отчёт: 201, дубль даты — 409, дата в будущем — 400', async () => {
    const token = await loginAs(ACCOUNTS.anna);
    const body = { date: '2026-11-17', weight: 66.9, waist: 71, hips: 97.5 };
    const created = await call('POST', '/reports', { token, body });
    expect(created.status).toBe(201);
    expect(progressReportSchema.parse(created.data)).toMatchObject({
      ...body,
      photos: {},
      seenByTrainerAt: null,
    });
    const dup = await call('POST', '/reports', { token, body });
    expect(expectError(dup, 409, 'CONFLICT').fields).toHaveProperty('date');
    const future = await call('POST', '/reports', {
      token,
      body: { ...body, date: '2026-11-19' },
    });
    expect(expectError(future, 400, 'VALIDATION').fields?.['date']).toBe(
      'Дата не может быть в будущем',
    );
  });

  it('комментарий: схема ответа, отчёт становится просмотренным, страницы по 10', async () => {
    const trainer = await loginAs(ACCOUNTS.trainer);
    const reports = paginatedSchema(progressReportSchema).parse(
      (await call('GET', `/reports?clientId=${DEMO_CLIENT_ID}`, { token: trainer })).data,
    );
    const unseen = reports.items.find((r) => r.seenByTrainerAt === null);
    expect(unseen).toBeDefined();

    const res = await call('POST', '/comments', {
      token: trainer,
      body: { reportId: unseen?.id, text: 'Хорошая динамика, держим темп.' },
    });
    expect(res.status).toBe(201);
    const comment = commentSchema.parse(res.data);
    expect(comment).toMatchObject({ clientId: DEMO_CLIENT_ID, authorId: 'usr_trainer' });

    const report = progressReportSchema.parse(
      (await call('GET', `/reports/${unseen?.id ?? ''}`, { token: trainer })).data,
    );
    expect(report.seenByTrainerAt).not.toBeNull();

    const page = paginatedSchema(commentSchema).parse(
      (await call('GET', `/comments?clientId=${DEMO_CLIENT_ID}`, { token: trainer })).data,
    );
    expect(page.perPage).toBe(10);
    expect(page.items.some((c) => c.id === comment.id)).toBe(true);

    const blank = await call('POST', '/comments', {
      token: trainer,
      body: { reportId: unseen?.id, text: '   ' },
    });
    expectError(blank, 400, 'VALIDATION');
  });
});

describe('фото', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]);

  it('загрузка и чтение: владелец и тренер видят, другой клиент — нет', async () => {
    const anna = await loginAs(ACCOUNTS.anna);
    const up = await call('POST', '/photos', { token: anna, raw: png, contentType: 'image/png' });
    expect(up.status).toBe(201);
    const { id } = photoUploadSchema.parse(up.data);

    const own = await call('GET', `/photos/${id}`, { token: anna });
    expect(own.status).toBe(200);
    expect(own.headers.get('Content-Type')).toBe('image/png');
    expect(new Uint8Array(own.data as ArrayBuffer)).toEqual(png);

    const trainer = await loginAs(ACCOUNTS.trainer);
    expect((await call('GET', `/photos/${id}`, { token: trainer })).status).toBe(200);

    const dmitry = await loginAs(ACCOUNTS.dmitry);
    expectError(await call('GET', `/photos/${id}`, { token: dmitry }), 404, 'NOT_FOUND');
    expectError(await call('GET', `/photos/${id}`), 401, 'UNAUTHORIZED');
  });

  it('отчёт принимает только свои фото', async () => {
    const anna = await loginAs(ACCOUNTS.anna);
    const dmitry = await loginAs(ACCOUNTS.dmitry);
    const up = await call('POST', '/photos', { token: anna, raw: png, contentType: 'image/jpeg' });
    const { id } = photoUploadSchema.parse(up.data);
    const body = { date: '2026-11-17', weight: 80, waist: 90, hips: 100, photos: { front: id } };

    expectError(await call('POST', '/reports', { token: dmitry, body }), 400, 'VALIDATION');
    const ok = await call('POST', '/reports', { token: anna, body });
    expect(progressReportSchema.parse(ok.data).photos).toEqual({ front: id });
  });

  it('не изображение — 415, пустой файл — 400, больше 10 МБ — 413, заглушка — 404', async () => {
    const token = await loginAs(ACCOUNTS.anna);
    const text = await call('POST', '/photos', {
      token,
      raw: png,
      contentType: 'application/pdf',
    });
    expectError(text, 415, 'UNSUPPORTED_MEDIA_TYPE');
    const empty = await call('POST', '/photos', {
      token,
      raw: new Uint8Array(0),
      contentType: 'image/png',
    });
    expectError(empty, 400, 'VALIDATION');
    const big = await call('POST', '/photos', {
      token,
      raw: new Uint8Array(10 * 1024 * 1024 + 1),
      contentType: 'image/png',
    });
    expectError(big, 413, 'PAYLOAD_TOO_LARGE');
    expectError(await call('GET', '/photos/placeholder:anna-front', { token }), 404, 'NOT_FOUND');
  });
});

describe('питание', () => {
  const plan = {
    title: 'День 1',
    meals: [
      { title: 'Завтрак', content: docFromParagraphs('Овсянка на воде, ягоды, 2 яйца.') },
      { title: 'Обед', content: docFromParagraphs('Индейка 150 г, гречка 60 г сухой.') },
    ],
  };

  it('дерево категорий и создание с транслитерацией адреса', async () => {
    const token = await loginAs(ACCOUNTS.trainer);
    const tree = z
      .array(categoryTreeSchema)
      .parse((await call('GET', '/nutrition/categories', { token })).data);
    expect(tree.map((c) => c.slug)).toEqual(
      expect.arrayContaining(['snizhenie-vesa', 'nabor-massy', 'podderzhanie']),
    );

    const created = await call('POST', '/nutrition/categories', {
      token,
      body: { name: 'Вегетарианское' },
    });
    expect(categoryTreeSchema.parse(created.data)).toMatchObject({
      slug: 'vegetarianskoe',
      subcategories: [],
    });
    const dup = await call('POST', '/nutrition/categories', {
      token,
      body: { name: ' вегетарианское ' },
    });
    expectError(dup, 409, 'CONFLICT');

    const sub = await call('POST', '/nutrition/categories/vegetarianskoe/subcategories', {
      token,
      body: { name: 'Без лактозы' },
    });
    expect(subcategorySchema.parse(sub.data).slug).toBe('bez-laktozy');
    expectError(
      await call('POST', '/nutrition/categories/nope/subcategories', {
        token,
        body: { name: 'Что-то' },
      }),
      404,
      'NOT_FOUND',
    );
  });

  it('план дня: создание, список, чтение по id; опасная ссылка отклоняется', async () => {
    const token = await loginAs(ACCOUNTS.trainer);
    const path = '/nutrition/categories/snizhenie-vesa/subcategories/ratsion-1600-kkal/day-plans';
    const created = dayPlanSchema.parse((await call('POST', path, { token, body: plan })).data);
    expect(created.meals.every((m) => m.id.startsWith('meal_'))).toBe(true);

    const list = dayPlanListSchema.parse((await call('GET', path, { token })).data);
    expect(list.items.map((d) => d.id)).toContain(created.id);
    const one = await call('GET', `/nutrition/day-plans/${created.id}`, { token });
    expect(dayPlanSchema.parse(one.data)).toEqual(created);

    const evil = {
      title: 'День X',
      meals: [
        {
          title: 'Ужин',
          content: {
            type: 'doc',
            content: [
              {
                type: 'paragraph',
                content: [
                  {
                    type: 'text',
                    text: 'рецепт',
                    marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }],
                  },
                ],
              },
            ],
          },
        },
      ],
    };
    expectError(await call('POST', path, { token, body: evil }), 400, 'VALIDATION');
  });

  it('назначение: копия дней, правки только для клиента, прошлый план закрыт', async () => {
    const token = await loginAs(ACCOUNTS.trainer);
    const before = assignmentResponseSchema.parse(
      (await call('GET', `/clients/${DEMO_CLIENT_ID}/assignment`, { token })).data,
    );
    expect(before.assignment?.active).toBe(true);

    const path = '/nutrition/categories/snizhenie-vesa/subcategories/ratsion-1600-kkal/day-plans';
    const day = dayPlanSchema.parse((await call('POST', path, { token, body: plan })).data);
    const [firstMeal] = day.meals;
    if (!firstMeal) throw new Error('В плане нет приёмов');
    const override = [{ ...firstMeal, content: docFromParagraphs('Без яиц: творог 150 г.') }];
    const published = await call('PUT', `/clients/${DEMO_CLIENT_ID}/assignment`, {
      token,
      body: {
        startDate: '2026-11-20',
        days: [{ dayPlanId: day.id, meals: override }, { dayPlanId: day.id }],
      },
    });
    expect(published.status).toBe(201);
    const { assignment } = assignmentResponseSchema.parse(published.data);
    expect(assignment?.days[0]?.meals).toEqual(override);
    expect(assignment?.days[1]?.meals).toEqual(day.meals);

    const template = dayPlanSchema.parse(
      (await call('GET', `/nutrition/day-plans/${day.id}`, { token })).data,
    );
    expect(template.meals).toEqual(day.meals);

    const anna = await loginAs(ACCOUNTS.anna);
    const mine = assignmentResponseSchema.parse(
      (await call('GET', '/me/assignment', { token: anna })).data,
    );
    expect(mine.assignment?.id).toBe(assignment?.id);
    expect(mine.assignment?.id).not.toBe(before.assignment?.id);

    const missing = await call('PUT', `/clients/${DEMO_CLIENT_ID}/assignment`, {
      token,
      body: { startDate: '2026-11-20', days: [{ dayPlanId: 'day_missing' }] },
    });
    expect(expectError(missing, 400, 'VALIDATION').fields).toHaveProperty(['days.0.dayPlanId']);
  });
});

describe('служебное', () => {
  it('инъекция ошибки по пути и методу из localStorage-настройки', async () => {
    testTextStore().write(
      FAULTS_KEY,
      JSON.stringify([{ method: 'POST', path: '/reports', status: 500 }]),
    );
    const token = await loginAs(ACCOUNTS.anna);
    const body = { date: '2026-11-17', weight: 66.9, waist: 71, hips: 97.5 };
    expectError(await call('POST', '/reports', { token, body }), 500, 'INTERNAL');
    expect((await call('GET', '/reports', { token })).status).toBe(200);

    testTextStore().write(FAULTS_KEY, JSON.stringify([{ path: '/trainer', status: 403 }]));
    expectError(await call('GET', '/trainer', { token }), 403, 'FORBIDDEN');
  });

  it('сброс демо возвращает исходные данные', async () => {
    const token = await loginAs(ACCOUNTS.anna);
    await call('POST', '/reports', {
      token,
      body: { date: '2026-11-17', weight: 66.9, waist: 71, hips: 97.5 },
    });
    expect((await call('POST', '/dev/reset')).status).toBe(204);
    expectError(await call('GET', '/auth/me', { token }), 401, 'UNAUTHORIZED');
    const fresh = await loginAs(ACCOUNTS.anna);
    const reports = paginatedSchema(progressReportSchema).parse(
      (await call('GET', '/reports', { token: fresh })).data,
    );
    expect(reports.items.some((r) => r.date === '2026-11-17')).toBe(false);
    const status = z
      .object({ seededFor: z.string(), recovered: z.boolean() })
      .parse((await call('GET', '/dev/status')).data);
    expect(status.seededFor).toBe('2026-11-18');
  });
});
