import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { routes } from '@/routes/routes';
import { renderRoutes, signedInStore } from '@/test/render';

it('показывает профиль и сохраняет анкету из новой раскладки', async () => {
  const user = userEvent.setup();
  renderRoutes(routes, '/me', { store: await signedInStore('client') });

  expect(await screen.findByRole('heading', { name: 'Анна Соколова' })).toBeVisible();
  const details = screen.getByRole('region', { name: 'Контакты и анкета' });
  const measurements = screen.getByRole('region', { name: 'Замеры' });
  const photos = screen.getByRole('region', { name: 'Фотографии' });
  expect(await within(measurements).findByText('Вес')).toBeVisible();
  expect(within(measurements).getByRole('link', { name: 'Открыть динамику' })).toHaveAttribute(
    'href',
    '/me/progress',
  );
  expect(within(photos).getByLabelText(/(?:Добавить|Заменить)\s+аватар/)).toBeEnabled();

  await user.click(within(details).getByRole('button', { name: 'Редактировать' }));
  const goal = within(details).getByLabelText('Цель');
  await user.clear(goal);
  await user.type(goal, 'Вернуться к регулярным тренировкам.');
  await user.click(within(details).getByRole('button', { name: 'Сохранить' }));
  expect(await within(details).findByText('Профиль сохранён.')).toBeVisible();
  expect(within(details).getByText('Вернуться к регулярным тренировкам.')).toBeVisible();
});
