import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { paths } from '@/routes/paths';
import { routes } from '@/routes/routes';
import { formatDate } from '@/shared/lib/format';
import { testClock, testDb, testTextStore } from '@/test/mock-api';
import { renderRoutes, signedInStore } from '@/test/render';

jest.setTimeout(25_000);

it('сохраняет замеры после повтора, открывает отчёт из истории и показывает ответ тренера', async () => {
  const user = userEvent.setup();
  const date = testClock.today();
  const reportHeading = `Отчёт за ${formatDate(date)}`;
  const text = 'Замеры получил. Обсудим динамику на следующем занятии.';
  const client = renderRoutes(routes, paths.newReport, { store: await signedInStore('client') });
  const dateInput = await screen.findByLabelText('Дата замеров');
  fireEvent.change(dateInput, { target: { value: date } });
  await user.type(screen.getByLabelText('Вес'), '67,5');
  await user.type(screen.getByLabelText('Талия'), '77');
  await user.type(screen.getByLabelText('Бёдра'), '98');
  const bytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aRwQAAAAASUVORK5CYII=',
    'base64',
  );
  const image = Object.assign(new Blob([new Uint8Array(bytes)], { type: 'image/png' }), {
    name: 'report.png',
    lastModified: 0,
    webkitRelativePath: '',
  });
  await user.upload(screen.getByLabelText('Добавить фото спереди'), image);
  const db = await testDb();
  const photoCount = db.data.photos.length;
  const submit = screen.getByRole('button', { name: 'Отправить тренеру' });

  testTextStore().write(
    'fitnessconnect:mock-faults',
    JSON.stringify([{ method: 'POST', path: '/reports', status: 500 }]),
  );
  await user.click(submit);
  expect(await screen.findByText('Демо-сервер вернул ошибку по настройке')).toBeVisible();
  expect(screen.getByLabelText('Вес')).toHaveValue('67,5');
  expect(db.data.photos).toHaveLength(photoCount + 1);

  testTextStore().remove('fitnessconnect:mock-faults');
  await user.click(submit);
  await user.click(await screen.findByRole('link', { name: 'Открыть отчёт' }));
  expect(await screen.findByRole('heading', { name: reportHeading })).toBeVisible();
  expect(screen.getByText('67,5 кг')).toBeVisible();
  expect(await screen.findByRole('img', { name: 'Фото спереди' })).toBeVisible();
  expect(db.data.photos).toHaveLength(photoCount + 1);

  await user.click(screen.getByRole('link', { name: 'Все отчёты' }));
  const history = await screen.findByRole('list', { name: 'Отчёты клиента' });
  expect(within(history).getAllByRole('link')).toHaveLength(5);
  expect(within(history).getAllByRole('link')[0]).toHaveTextContent(reportHeading);
  fireEvent.change(screen.getByLabelText('С даты'), { target: { value: date } });
  expect(
    within(await screen.findByRole('list', { name: 'Отчёты клиента' })).getAllByRole('link'),
  ).toHaveLength(1);
  await user.click(screen.getByRole('link', { name: new RegExp(reportHeading) }));
  expect(await screen.findByRole('heading', { name: reportHeading })).toBeVisible();
  const reportPath = client.router.state.location.pathname;
  client.unmount();

  const trainer = renderRoutes(routes, paths.admin, { store: await signedInStore('trainer') });
  await user.click(await screen.findByRole('link', { name: 'Анна Соколова' }));
  const reportSelect = await screen.findByLabelText('Отчёт');
  expect(reportSelect).toHaveDisplayValue(`${formatDate(date)} — последний`);
  await user.type(screen.getByLabelText('Текст'), text);
  await user.click(screen.getByRole('button', { name: 'Отправить комментарий' }));
  expect(await screen.findByText('Комментарий отправлен клиенту.')).toBeVisible();
  expect(await screen.findByText(text)).toBeVisible();
  trainer.unmount();

  renderRoutes(routes, reportPath, { store: await signedInStore('client') });
  expect(await screen.findByText(text)).toBeVisible();
  const saved = db.data.reports.find((report) => paths.report(report.id) === reportPath);
  expect(saved).toMatchObject({ date, weight: 67.5, waist: 77, hips: 98 });
  expect(
    db.data.reports.filter((report) => report.clientId === saved?.clientId && report.date === date),
  ).toHaveLength(1);
});
