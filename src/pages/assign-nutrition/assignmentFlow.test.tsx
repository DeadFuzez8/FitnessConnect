import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addDays } from '@/entities/nutrition/schedule';
import { paths } from '@/routes/paths';
import { routes } from '@/routes/routes';
import { formatDate, toISODate } from '@/shared/lib/format';
import { testDb, testTextStore } from '@/test/mock-api';
import { renderRoutes, signedInStore } from '@/test/render';

jest.setTimeout(25_000);

it('публикует переставленные дни после ошибки и показывает клиенту календарь', async () => {
  const user = userEvent.setup();
  const clientId = 'anna-sokolova';
  const today = toISODate(new Date());
  const tomorrow = addDays(today, 1);
  const workspace = renderRoutes(routes, paths.adminAssignNutrition(clientId), {
    store: await signedInStore('trainer'),
  });
  const category = await screen.findByLabelText('Категория');
  const subcategory = screen.getByLabelText('Подкатегория');
  const template = screen.getByLabelText('План дня');
  const publish = screen.getByRole('button', { name: 'Опубликовать план' });
  expect(subcategory).toBeDisabled();
  expect(template).toBeDisabled();
  expect(publish).toBeDisabled();
  await user.selectOptions(category, 'snizhenie-vesa');
  await user.selectOptions(subcategory, 'ratsion-1600-kkal');
  await screen.findByRole('option', { name: 'День 1: рыба и крупы' });
  await user.selectOptions(template, 'day_loss_1');
  expect(
    within(screen.getByRole('complementary', { name: 'Предпросмотр' })).getByRole('heading', {
      name: 'День 1: рыба и крупы',
    }),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Добавить день' }));
  await user.selectOptions(template, 'day_loss_2');
  await user.click(screen.getByRole('button', { name: 'Добавить день' }));
  await user.click(screen.getByRole('button', { name: 'Переместить день 2 выше' }));
  fireEvent.change(screen.getByLabelText('Дата начала'), { target: { value: tomorrow } });

  const db = await testDb();
  const active = () =>
    db.data.assignments.find((item) => item.clientId === clientId && item.active);
  const before = active()?.id;
  testTextStore().write(
    'fitnessconnect:mock-faults',
    JSON.stringify([{ method: 'PUT', path: '/assignment', status: 500 }]),
  );
  await user.click(publish);
  expect(await screen.findByText('Демо-сервер вернул ошибку по настройке')).toBeVisible();
  expect(active()?.id).toBe(before);
  expect(screen.getByRole('button', { name: /День 1\. День 2: курица/ })).toBeVisible();
  testTextStore().remove('fitnessconnect:mock-faults');
  await user.click(publish);
  expect(await screen.findByText('План опубликован')).toBeVisible();
  expect(active()?.days.map((day) => day.sourceDayPlanId)).toEqual(['day_loss_2', 'day_loss_1']);
  expect(
    db.data.assignments.filter((item) => item.clientId === clientId && item.active),
  ).toHaveLength(1);
  workspace.unmount();

  renderRoutes(routes, paths.nutrition, { store: await signedInStore('client') });
  expect(await screen.findByText(`План начнётся ${formatDate(tomorrow)}.`)).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Перейти к началу плана' }));
  expect(screen.getByRole('region', { name: 'День 2: курица и овощи' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Следующий период' }));
  expect(screen.getByRole('region', { name: 'День 1: рыба и крупы' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Следующий период' }));
  expect(screen.getByRole('region', { name: 'День 2: курица и овощи' })).toBeVisible();
  for (const period of ['Неделя', 'Месяц']) {
    await user.click(screen.getByRole('radio', { name: period }));
    expect(screen.getByRole('list', { name: 'Меню по датам' })).toBeVisible();
  }
});
