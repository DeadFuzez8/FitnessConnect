import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const axe = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
  ).toEqual([]);
};

async function signIn(page: Page, trainer = false) {
  if (!page.url().endsWith('/login')) await page.goto('/login');
  await page
    .getByLabel('Почта или телефон')
    .fill(trainer ? 'marina.kovaleva@fitnessconnect.demo' : 'anna.s@example.com');
  await page.getByLabel('Пароль').fill('demo2026');
  await page.getByRole('button', { name: 'Войти' }).click();
  await expect(page).toHaveURL(trainer ? '/admin' : '/');
}

const SCREENS = [
  ['/prototype', 'Экраны FitnessConnect'],
  ['/login', 'Вход'],
  ['/signup', 'Регистрация'],
  ['/', 'Привет, Анна!'],
  ['/me/progress', 'Прогресс'],
  ['/me/progress/new-report', 'Новый отчёт'],
  ['/me', 'Анна Соколова'],
  ['/me/nutrition', 'План питания'],
  ['/me/progress/reports', 'Все отчёты'],
  ['/me/trainer', 'Чат с тренером'],
  ['/admin', 'Клиенты'],
  ['/admin/chat', 'Сообщения'],
  ['/admin/client/anna-sokolova', 'Анна Соколова'],
] as const;

for (const [url, heading] of SCREENS) {
  test(`${url}: открывается без нарушений доступности и без горизонтальной прокрутки`, async ({
    page,
  }) => {
    if (url !== '/prototype' && url !== '/login' && url !== '/signup') {
      await signIn(page, url.startsWith('/admin'));
    }
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(url);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    const overflow = await page.evaluate<number>(
      'document.documentElement.scrollWidth - document.documentElement.clientWidth',
    );
    expect(overflow).toBe(0);
    await axe(page);
    expect(errors).toEqual([]);
  });
}

test('график прогресса строится и раскрывается таблицей', async ({ page }) => {
  await signIn(page);
  await page.goto('/me/progress');
  await expect(page.locator('.recharts-line')).toHaveCount(3);
  await page.getByText('Показать значения таблицей').click();
  await expect(page.getByRole('table')).toBeVisible();
  await axe(page);
});

test('главная раскрывает меню дня и ведёт к форме отчёта', async ({ page }) => {
  await signIn(page);
  const nutrition = page.getByRole('region', { name: 'План питания' });
  await nutrition.locator('summary').click();
  await expect(nutrition.locator('dt').first()).toBeVisible();
  await page.getByRole('link', { name: 'Добавить отчёт' }).click();
  await expect(page).toHaveURL('/me/progress/new-report');
  await expect(page.getByRole('heading', { level: 1, name: 'Новый отчёт' })).toBeVisible();
});

test('меню тренера на телефоне открывается и закрывается по Esc', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'только для мобильной раскладки');
  await signIn(page, true);
  await page.getByRole('button', { name: 'Открыть меню' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await axe(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('неизвестный адрес показывает 404 и ведёт на главную', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(page.getByRole('heading', { name: 'Такой страницы нет' })).toBeVisible();
  await page.getByRole('link', { name: 'На главную' }).click();
  await expect(page).toHaveURL('/login');
  await axe(page);
});

test('сохранённые замеры загружаются на главной после перезагрузки', async ({ page }) => {
  await signIn(page);
  await page.getByRole('link', { name: 'Добавить отчёт' }).click();
  await page.getByLabel('Вес', { exact: true }).fill('67,2');
  await page.getByLabel('Талия', { exact: true }).fill('78');
  await page.getByLabel('Бёдра', { exact: true }).fill('98');
  await page.getByLabel(/^Возраст/).fill('35');
  await page.getByRole('button', { name: 'Отправить тренеру' }).click();
  await expect(page.getByText('Отчёт сохранён')).toBeVisible();
  await page.getByRole('link', { name: 'На главную', exact: true }).click();
  const progress = page.getByRole('region', { name: 'Ваш прогресс' });
  await expect(progress.getByText('67,2', { exact: true })).toBeVisible();
  await page.reload();
  await expect(progress.getByText('67,2', { exact: true })).toBeVisible();
  await page.goto('/me/progress/reports');
  await expect(
    page.getByRole('list', { name: 'Отчёты клиента' }).getByText('35 лет'),
  ).toBeVisible();
});

test('клиент видит непрочитанное сообщение от тренера', async ({ page }) => {
  await signIn(page, true);
  await page.goto('/admin/chat/anna-sokolova');
  await page.getByLabel('Сообщение').fill('Добрый день, Анна!');
  const sent = page.waitForResponse(
    (response) =>
      response.url().endsWith('/api/chat/anna-sokolova') && response.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Отправить', exact: true }).click();
  expect((await sent).ok()).toBe(true);
  await expect(
    page.getByRole('list', { name: 'Сообщения' }).getByText('Добрый день, Анна!'),
  ).toBeVisible();
  const menu = page.getByRole('button', { name: 'Открыть меню' });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('button', { name: 'Выйти' }).click();
  await expect(page).toHaveURL('/login');
  await signIn(page);
  const chat = page.getByRole('link', { name: /Тренер, непрочитанных: 1/i });
  await expect(chat).toBeVisible();
  await chat.click();
  await expect(page.getByText('Добрый день, Анна!')).toBeVisible();
  await expect(chat).toHaveCount(0);
});
