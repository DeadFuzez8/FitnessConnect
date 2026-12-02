import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { paths } from '@/routes/paths';
import { routes } from '@/routes/routes';
import { testTextStore } from '@/test/mock-api';
import { renderRoutes, signedInStore } from '@/test/render';

jest.setTimeout(25_000);

beforeAll(() => {
  const dialog = HTMLDialogElement.prototype;
  if (!dialog.showModal) {
    dialog.showModal = function (this: HTMLDialogElement) {
      this.open = true;
    };
  }
  if (!dialog.close) {
    dialog.close = function (this: HTMLDialogElement) {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
  }
});

it('создаёт библиотеку и сохраняет шаблон с форматированием после повторной отправки', async () => {
  const user = userEvent.setup();
  const workspace = renderRoutes(routes, paths.adminNutrition, {
    store: await signedInStore('trainer'),
  });
  const addCategory = await screen.findByRole('button', { name: 'Добавить категорию' });
  await user.click(addCategory);
  let dialog = await screen.findByRole('dialog', { name: 'Новая категория' });
  let category = within(dialog).getByLabelText('Название категории');
  await user.type(category, 'Тренировочное питание');
  await user.click(within(dialog).getByRole('button', { name: 'Создать' }));
  expect(await screen.findByRole('heading', { name: 'Тренировочное питание' })).toBeVisible();

  await user.click(addCategory);
  dialog = await screen.findByRole('dialog', { name: 'Новая категория' });
  category = within(dialog).getByLabelText('Название категории');
  await user.type(category, 'Тренировочное питание');
  await user.click(within(dialog).getByRole('button', { name: 'Создать' }));
  expect(await within(dialog).findByText('Категория с таким названием уже есть')).toBeVisible();
  expect(category).toHaveValue('Тренировочное питание');
  await user.click(within(dialog).getByRole('button', { name: 'Отмена' }));

  await user.click(
    screen.getByRole('button', { name: 'Добавить подкатегорию в «Тренировочное питание»' }),
  );
  dialog = await screen.findByRole('dialog', { name: 'Подкатегория в «Тренировочное питание»' });
  await user.type(within(dialog).getByLabelText('Название подкатегории'), 'Силовые дни');
  await user.click(within(dialog).getByRole('button', { name: 'Создать' }));
  await user.click(await screen.findByRole('link', { name: 'Силовые дни' }));
  await user.click(await screen.findByRole('link', { name: 'Добавить план' }));
  expect(await screen.findByRole('heading', { name: 'Новый план дня' })).toBeVisible();

  const title = await screen.findByLabelText('Название дня');
  const meal = screen.getByLabelText('Название приёма пищи');
  const description = screen.getByLabelText('Описание приёма пищи');
  const addMeal = screen.getByRole('button', { name: 'Добавить приём' });
  fireEvent.change(title, { target: { value: 'Первый день' } });
  fireEvent.change(meal, { target: { value: 'Завтрак' } });
  fireEvent.change(description, { target: { value: '[Рецепт](javascript:example)' } });
  await user.click(addMeal);
  expect(
    screen.getByText('Ссылка должна начинаться с http://, https:// или mailto:'),
  ).toBeVisible();
  fireEvent.change(description, {
    target: {
      value:
        '# Ингредиенты\n- Овсянка\n- Ягоды\n\n1. Смешайте\n2. Подавайте\n\n[Рецепт](https://example.com/porridge)',
    },
  });
  await user.click(addMeal);
  const preview = screen.getByRole('complementary', { name: 'Предпросмотр' });
  expect(within(preview).getByRole('heading', { name: 'Ингредиенты' })).toBeVisible();
  expect(within(preview).getByText('Овсянка').closest('ul')).toBeInTheDocument();
  expect(within(preview).getByText('Подавайте').closest('ol')).toBeInTheDocument();
  expect(within(preview).getByRole('link', { name: 'Рецепт' })).toHaveAttribute(
    'href',
    'https://example.com/porridge',
  );
  expect(title).toHaveAttribute('readonly');

  fireEvent.change(meal, { target: { value: 'Обед' } });
  fireEvent.change(description, { target: { value: 'Рис и овощи.' } });
  const save = screen.getByRole('button', { name: 'Сохранить шаблон' });
  expect(save).toBeDisabled();
  await user.click(addMeal);

  testTextStore().write(
    'fitnessconnect:mock-faults',
    JSON.stringify([{ method: 'POST', path: '/day-plans', status: 500 }]),
  );
  await user.click(save);
  expect(await screen.findByText('Демо-сервер вернул ошибку по настройке')).toBeVisible();
  expect(within(preview).getByRole('heading', { name: 'Обед' })).toBeVisible();
  testTextStore().remove('fitnessconnect:mock-faults');

  await user.click(save);
  expect(await screen.findByRole('heading', { name: 'Силовые дни', level: 1 })).toBeVisible();
  expect(await screen.findByRole('combobox', { name: 'Выберите план дня' })).toHaveDisplayValue(
    'Первый день',
  );
  const location = workspace.router.state.location;
  workspace.unmount();
  renderRoutes(routes, location.pathname + location.search);
  const saved = await screen.findByRole('region', { name: 'Первый день' });
  expect(within(saved).getByRole('heading', { name: 'Обед' })).toBeVisible();
  expect(within(saved).getByRole('link', { name: 'Рецепт' })).toHaveAttribute(
    'href',
    'https://example.com/porridge',
  );
});
