import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { routes } from '@/routes/routes';
import { renderRoutes, signedInStore } from '@/test/render';
import { testClock } from '@/test/mock-api';

jest.setTimeout(20_000);

const user = () => userEvent.setup();

it('восстанавливает пароль через форму входа', async () => {
  const u = user();
  renderRoutes(routes, '/login');
  await u.click(await screen.findByRole('link', { name: 'Забыли пароль?' }));
  await u.type(await screen.findByLabelText('Почта или телефон'), 'anna.s@example.com');
  await u.click(screen.getByRole('button', { name: 'Получить демо-код' }));
  const demoCode = await screen.findByText(/^[0-9a-f]{12}$/);
  await u.type(screen.getByLabelText('Код подтверждения'), demoCode.textContent ?? '');
  await u.type(screen.getByLabelText('Новый пароль', { exact: true }), 'local-pass2026');
  await u.type(screen.getByLabelText('Повторите новый пароль'), 'local-pass2026');
  await u.click(screen.getByRole('button', { name: 'Сменить пароль' }));
  expect(await screen.findByText('Пароль изменён. Войдите с новым паролем.')).toBeVisible();
  await u.type(screen.getByLabelText('Почта или телефон'), 'anna.s@example.com');
  await u.type(screen.getByLabelText('Пароль'), 'local-pass2026');
  await u.click(screen.getByRole('button', { name: 'Войти' }));
  expect(await screen.findByRole('heading', { name: 'Привет, Анна!' })).toBeVisible();
});

describe('Регистрация', () => {
  it('регистрирует по телефону после заполнения анкеты и загрузки трёх фото', async () => {
    const u = user();
    renderRoutes(routes, '/signup');
    const next = await screen.findByRole('button', { name: 'Далее' });
    expect(next).toBeDisabled();

    await u.type(screen.getByLabelText('Имя'), 'Вера');
    await u.type(screen.getByLabelText('Фамилия'), 'Демина');
    await u.type(screen.getByLabelText(/^Телефон/), '+7 000 000-01-67');
    await u.type(screen.getByLabelText('Пароль', { exact: true }), 'secret123');
    await u.type(screen.getByLabelText('Повторите пароль'), 'secret124');
    await u.tab();
    expect(await screen.findByText('Пароли не совпадают')).toBeInTheDocument();
    expect(next).toBeDisabled();

    await u.clear(screen.getByLabelText('Повторите пароль'));
    await u.type(screen.getByLabelText('Повторите пароль'), 'secret123');
    expect(next).toBeEnabled();
    await u.click(next);

    expect(await screen.findByRole('heading', { name: 'Шаг 2 из 4. Анкета' })).toBeInTheDocument();
    await u.type(screen.getByLabelText('Возраст'), '29');
    await u.selectOptions(screen.getByLabelText('Опыт тренировок'), 'beginner');
    await u.type(screen.getByLabelText('Цель'), 'Пробежать 10 км без остановки');
    await u.click(screen.getByLabelText('Есть, опишу'));
    expect(screen.getByRole('button', { name: 'Далее' })).toBeDisabled();
    await u.type(screen.getByLabelText('Опишите ограничения'), 'Плоскостопие');
    await u.type(screen.getByLabelText('Как вы питаетесь сейчас'), 'Три приёма пищи в день.');
    await u.click(screen.getByRole('button', { name: 'Далее' }));

    expect(await screen.findByRole('heading', { name: /Шаг 3 из 4/ })).toBeInTheDocument();
    await u.type(screen.getByLabelText('Вес'), '61,5');
    await u.type(screen.getByLabelText('Рост'), '166');
    await u.type(screen.getByLabelText('Талия'), '70');
    await u.type(screen.getByLabelText('Бёдра'), '96');
    await u.type(screen.getByLabelText('Грудь'), '85');
    await u.type(screen.getByLabelText('Рука'), '27');
    await u.type(screen.getByLabelText('Нога'), '52');
    await u.click(screen.getByRole('button', { name: 'Далее' }));

    const signup = await screen.findByRole('button', { name: 'Зарегистрироваться' });
    expect(signup).toBeDisabled();
    const photo = Object.assign(new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }), {
      name: 'demo.png',
      lastModified: 0,
      webkitRelativePath: '',
    });
    for (const angle of ['спереди', 'сбоку', 'со спины']) {
      await u.upload(screen.getByLabelText(new RegExp(`Добавить фото ${angle}`, 'i')), photo);
    }
    await u.click(signup);
    expect(await screen.findByRole('heading', { name: 'Привет, Вера!' })).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Выйти' }));
    await u.type(await screen.findByLabelText('Почта или телефон'), '8 000 000-01-67');
    await u.type(screen.getByLabelText('Пароль'), 'secret123');
    await u.click(screen.getByRole('button', { name: 'Войти' }));
    expect(await screen.findByRole('heading', { name: 'Привет, Вера!' })).toBeInTheDocument();
  });
});

describe('Новый отчёт', () => {
  it('показывает разницу с прошлым замером и не принимает будущую дату', async () => {
    const u = user();
    renderRoutes(routes, '/me/progress/new-report', { store: await signedInStore('client') });
    const submit = await screen.findByRole('button', { name: 'Отправить тренеру' });
    expect(submit).toBeDisabled();
    expect(await screen.findByText('Было 68,4 кг, 16 ноября')).toBeInTheDocument();

    await u.type(screen.getByLabelText('Вес'), '68,1');
    expect(screen.getByText('−0,3 кг')).toBeInTheDocument();
    await u.type(screen.getByLabelText('Талия'), '78,5');
    await u.type(screen.getByLabelText('Бёдра'), '99');
    expect(submit).toBeEnabled();

    const date = screen.getByLabelText('Дата замеров');
    await u.clear(date);
    await u.type(date, '2099-12-01');
    await u.tab();
    expect(await screen.findByText('Дата не может быть в будущем')).toBeInTheDocument();
    expect(submit).toBeDisabled();
  });
});

describe('Прогресс клиента', () => {
  it('показывает текущие значения и пагинирует комментарии по 10', async () => {
    const u = user();
    renderRoutes(routes, '/me/progress', { store: await signedInStore('client') });
    const strip = await screen.findByRole(
      'region',
      { name: 'Текущие значения' },
      { timeout: 15000 },
    );
    expect(await within(strip).findByText('68,4')).toBeInTheDocument();
    expect(await screen.findByText('Показано 1–10 из 12')).toBeInTheDocument();

    await u.click(screen.getByRole('radio', { name: 'Год' }));
    expect(within(strip).getByText('Сейчас и изменение за год')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Страница 2' }));
    expect(await screen.findByText('Показано 11–12 из 12')).toBeInTheDocument();
  });
});

describe('Клиенты тренера', () => {
  it('переключает списки, ищет по имени и переносит клиента звёздочкой', async () => {
    const u = user();
    renderRoutes(routes, '/admin', { store: await signedInStore('trainer') });
    const list = await screen.findByRole('list', { name: 'Клиенты в работе' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(5);
    expect(within(list).getAllByRole('listitem')[0]).toHaveTextContent('Елена Мартынова');

    await u.type(screen.getByLabelText('Поиск по имени'), 'соко');
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
    await u.clear(screen.getByLabelText('Поиск по имени'));

    await u.click(screen.getByRole('radio', { name: 'Новые · 3' }));
    await u.click(screen.getByRole('button', { name: 'Взять Михаил Зуев в работу' }));
    expect(await screen.findByRole('radio', { name: 'В работе · 6' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Михаил Зуев: взят в работу');
  });

  it('редактирует контакты тренера и отменяет по Esc', async () => {
    const u = user();
    renderRoutes(routes, '/admin', { store: await signedInStore('trainer') });
    await u.click(await screen.findByRole('button', { name: 'Изменить' }));
    const tg = screen.getByLabelText('Telegram');
    await u.clear(tg);
    await u.type(tg, 'плохой ник');
    await u.tab();
    expect(await screen.findByText('Ник в формате @name, от 5 символов')).toBeInTheDocument();
    await u.keyboard('{Escape}');
    expect(screen.getByText('@kovaleva_coach_demo')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Изменить' })).toBeInTheDocument();
  });
});

describe('Карточка клиента', () => {
  it('выделяет ограничения и добавляет комментарий к выбранному отчёту', async () => {
    const u = user();
    renderRoutes(routes, '/admin/client/anna-sokolova', { store: await signedInStore('trainer') });
    expect(await screen.findByText('Ограничения')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Стартовые фото из анкеты' })).toBeVisible();
    expect(screen.getByText(/Протрузия L5–S1/)).toBeInTheDocument();

    const send = await screen.findByRole('button', { name: 'Отправить комментарий' });
    expect(send).toBeDisabled();
    await u.type(screen.getByLabelText('Текст'), 'Вес подрос на 0,5 — это вода, план не меняем.');
    await u.click(send);
    expect(
      await screen.findByText('Вес подрос на 0,5 — это вода, план не меняем.'),
    ).toBeInTheDocument();
    expect(await screen.findByText('Показано 1–5 из 13')).toBeInTheDocument();
  });

  it('сообщает, если клиента нет', async () => {
    renderRoutes(routes, '/admin/client/nobody', { store: await signedInStore('trainer') });
    expect(await screen.findByRole('heading', { name: 'Клиент не найден' })).toBeInTheDocument();
  });
});

it('входит через форму и восстанавливает новые замеры на главной после повторного запуска', async () => {
  const u = user();
  const app = renderRoutes(routes, '/');
  await u.type(await screen.findByLabelText('Почта или телефон'), 'anna.s@example.com');
  await u.type(screen.getByLabelText('Пароль'), 'demo2026');
  await u.click(screen.getByRole('button', { name: 'Войти' }));
  await screen.findByRole('heading', { name: 'Привет, Анна!' });
  await u.click(screen.getByRole('link', { name: 'Добавить отчёт' }));
  const input = await screen.findByLabelText('Дата замеров');
  await u.clear(input);
  await u.type(input, testClock.today());
  await u.type(screen.getByLabelText('Вес'), '67,2');
  await u.type(screen.getByLabelText('Талия'), '78');
  await u.type(screen.getByLabelText('Бёдра'), '98');
  await u.click(screen.getByRole('button', { name: 'Отправить тренеру' }));
  expect(await screen.findByText('Отчёт сохранён')).toBeInTheDocument();
  app.unmount();

  renderRoutes(routes, '/');
  const progress = await screen.findByRole('region', { name: 'Ваш прогресс' });
  expect(await within(progress).findByText('67,2')).toBeInTheDocument();
});
