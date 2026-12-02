import { waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { makeStore, type AppStore } from '@/app/store';
import { clientApi } from '@/entities/client/api';
import { commentApi } from '@/entities/comment/api';
import { nutritionApi } from '@/entities/nutrition/api';
import { docFromParagraphs, plainText } from '@/entities/nutrition/model';
import { periodRange, planForRange } from '@/entities/nutrition/schedule';
import { reportApi } from '@/entities/report/api';
import { loadSession } from '@/entities/session/model';
import { sessionApi } from '@/entities/session/api';
import { trainerApi } from '@/entities/trainer/api';
import { DEMO_CLIENT_ID, DEMO_PASSWORD } from '@/mocks/db/seed';
import { apiErrorMessage, apiFieldErrors } from '@/shared/api/errors';
import { env } from '@/shared/config/env';
import { ACCOUNTS } from '@/test/api-client';
import { server } from '@/test/msw-server';

async function signedIn(email: string): Promise<AppStore> {
  localStorage.clear();
  const store = makeStore();
  await store
    .dispatch(sessionApi.endpoints.login.initiate({ email, password: DEMO_PASSWORD }))
    .unwrap();
  return store;
}

describe('сценарий «отчёт → тренер → комментарий»', () => {
  it('новый клиент регистрируется, сдаёт отчёт, тренер отвечает, клиент видит ответ', async () => {
    localStorage.clear();
    const client = makeStore();
    const auth = await client
      .dispatch(
        sessionApi.endpoints.register.initiate({
          firstName: 'Вера',
          lastName: 'Демидова',
          email: 'vera.demo@example.com',
          password: 'secret-123',
          age: 31,
          goal: 'Снизить вес на 5 кг к лету без жёстких диет',
          limitations: 'Старая травма левого колена, без прыжков',
          experience: 'beginner',
          weight: 72.4,
          height: 168,
          waist: 78,
          hips: 102,
        }),
      )
      .unwrap();
    expect(client.getState().session.user?.email).toBe('vera.demo@example.com');
    expect(loadSession().token).toBe(auth.token);
    const profile = await client.dispatch(clientApi.endpoints.getMyProfile.initiate()).unwrap();
    const trainerCard = await client.dispatch(trainerApi.endpoints.getTrainer.initiate()).unwrap();
    expect(trainerCard.id).toBe(profile.trainerId);

    const report = await client
      .dispatch(
        reportApi.endpoints.createReport.initiate({
          date: '2026-11-17',
          weight: 72.1,
          waist: 77.5,
          hips: 101.5,
        }),
      )
      .unwrap();

    const trainer = await signedIn(ACCOUNTS.trainer);
    const list = trainer.dispatch(clientApi.endpoints.getClients.initiate({ tab: 'all' }));
    const rows = await list.unwrap();
    const row = rows.find((r) => r.client.id === profile.id);
    expect(row).toMatchObject({ unseenCount: 2, lastReportDate: '2026-11-18' });
    expect(rows[0]?.unseenCount).toBeGreaterThanOrEqual(2);

    const card = await trainer
      .dispatch(clientApi.endpoints.getClient.initiate(profile.id))
      .unwrap();
    expect(card.limitations).toBe('Старая травма левого колена, без прыжков');

    await trainer
      .dispatch(
        commentApi.endpoints.addComment.initiate({
          reportId: report.id,
          text: 'Минус 300 г за день — это вода, смотрим на неделю. Колено бережём.',
        }),
      )
      .unwrap();
    await waitFor(() => {
      const state = clientApi.endpoints.getClients.select({ tab: 'all' })(trainer.getState());
      expect(state.data?.find((r) => r.client.id === profile.id)?.unseenCount).toBe(1);
    });
    await trainer.dispatch(clientApi.endpoints.markReportsSeen.initiate(profile.id)).unwrap();
    await waitFor(() => {
      const state = clientApi.endpoints.getClients.select({ tab: 'all' })(trainer.getState());
      expect(state.data?.find((r) => r.client.id === profile.id)?.unseenCount).toBe(0);
    });
    list.unsubscribe();

    const comments = await client
      .dispatch(commentApi.endpoints.getComments.initiate({ page: 1, perPage: 5 }))
      .unwrap();
    expect(comments.items).toHaveLength(1);
    expect(comments.items[0]).toMatchObject({ reportId: report.id, reportDate: '2026-11-17' });
  });

  it('ошибки сервера доходят до экрана понятным текстом и по полям', async () => {
    const client = await signedIn(ACCOUNTS.anna);
    const mine = await client.dispatch(reportApi.endpoints.getReports.initiate({})).unwrap();
    const latest = mine.items[0];
    expect(latest).toBeDefined();
    const result = await client.dispatch(
      reportApi.endpoints.createReport.initiate({
        date: latest?.date ?? '',
        weight: 66.9,
        waist: 71,
        hips: 97.5,
      }),
    );
    expect(apiErrorMessage(result.error)).toBe('Отчёт за эту дату уже есть');
    expect(apiFieldErrors(result.error)).toEqual({ date: 'Отчёт за эту дату уже есть' });
  });

  it('ответ не по контракту не попадает в кэш, а становится ошибкой', async () => {
    const client = await signedIn(ACCOUNTS.anna);
    server.use(
      http.get(`${env.apiBaseUrl}/me/profile`, () => HttpResponse.json({ id: 42, name: 'x' })),
    );
    const result = await client.dispatch(clientApi.endpoints.getMyProfile.initiate());
    expect(result.data).toBeUndefined();
    expect(result.error).toMatchObject({ status: 'CUSTOM_ERROR' });
  });

  it('неверный пароль: ошибка в результате, сессия не начинается', async () => {
    localStorage.clear();
    const store = makeStore();
    const result = await store.dispatch(
      sessionApi.endpoints.login.initiate({ email: ACCOUNTS.anna, password: 'wrong-pass' }),
    );
    expect(apiErrorMessage(result.error)).toBe('Неверный email или пароль');
    expect(store.getState().session.token).toBeNull();
  });

  it('выход очищает сессию и кэш даже при ошибке сервера', async () => {
    const client = await signedIn(ACCOUNTS.anna);
    await client.dispatch(clientApi.endpoints.getMyProfile.initiate()).unwrap();
    server.use(
      http.post(`${env.apiBaseUrl}/auth/logout`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL', message: 'Сбой' } }, { status: 500 }),
      ),
    );
    await client.dispatch(sessionApi.endpoints.logout.initiate());
    expect(client.getState().session.token).toBeNull();
    expect(loadSession().token).toBeNull();
    expect(clientApi.endpoints.getMyProfile.select()(client.getState()).data).toBeUndefined();
  });
});

describe('сценарий «база питания → план клиенту»', () => {
  it('тренер собирает план из новой категории, клиент видит расписание по дням', async () => {
    const trainer = await signedIn(ACCOUNTS.trainer);
    const category = await trainer
      .dispatch(nutritionApi.endpoints.createCategory.initiate({ name: 'Сушка' }))
      .unwrap();
    const sub = await trainer
      .dispatch(
        nutritionApi.endpoints.createSubcategory.initiate({
          category: category.slug,
          name: '1400 ккал',
        }),
      )
      .unwrap();
    expect(sub.slug).toBe('1400-kkal');

    const ref = { category: category.slug, subcategory: sub.slug };
    const days = [];
    for (const [title, meal] of [
      ['День А', 'Омлет из 2 яиц, огурец.'],
      ['День Б', 'Творог 5% 150 г, ягоды.'],
    ] as const) {
      days.push(
        await trainer
          .dispatch(
            nutritionApi.endpoints.createDayPlan.initiate({
              ...ref,
              plan: { title, meals: [{ title: 'Завтрак', content: docFromParagraphs(meal) }] },
            }),
          )
          .unwrap(),
      );
    }
    const listed = await trainer
      .dispatch(nutritionApi.endpoints.getDayPlans.initiate(ref))
      .unwrap();
    expect(listed.items.map((d) => d.title)).toEqual(['День А', 'День Б']);

    await trainer
      .dispatch(
        nutritionApi.endpoints.publishAssignment.initiate({
          clientId: DEMO_CLIENT_ID,
          plan: { startDate: '2026-11-16', days: days.map((d) => ({ dayPlanId: d.id })) },
        }),
      )
      .unwrap();

    const client = await signedIn(ACCOUNTS.anna);
    const { assignment } = await client
      .dispatch(nutritionApi.endpoints.getMyAssignment.initiate())
      .unwrap();
    expect(assignment).not.toBeNull();
    if (!assignment) return;

    const week = periodRange('week', '2026-11-18');
    expect(week).toEqual({ from: '2026-11-16', to: '2026-11-22' });
    const schedule = planForRange(assignment, week.from, week.to);
    expect(schedule.map((d) => d.day.title)).toEqual([
      'День А',
      'День Б',
      'День А',
      'День Б',
      'День А',
      'День Б',
      'День А',
    ]);
    const meal = schedule[1]?.day.meals[0];
    expect(meal && plainText(meal.content)).toBe('Творог 5% 150 г, ягоды.');
  });

  it('клиенту без плана приходит null, а не ошибка', async () => {
    const client = await signedIn(ACCOUNTS.anna);
    const trainer = await signedIn(ACCOUNTS.trainer);
    const clients = await trainer
      .dispatch(clientApi.endpoints.getClients.initiate({ tab: 'all' }))
      .unwrap();
    const withoutPlan = [];
    for (const row of clients) {
      const res = await trainer
        .dispatch(nutritionApi.endpoints.getAssignment.initiate(row.client.id))
        .unwrap();
      if (res.assignment === null) withoutPlan.push(row.client.id);
    }
    expect(withoutPlan.length).toBeGreaterThan(0);
    expect(client.getState().session.user?.role).toBe('client');
  });
});
