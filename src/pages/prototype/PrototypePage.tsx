import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';
import { DEMO_CLIENT_ID } from '@/mocks/demo/data';
import { paths } from '@/routes/paths';
import { Logo } from '@/shared/ui';

const GROUPS = [
  {
    title: 'Вход',
    note: 'Без оболочки кабинета',
    screens: [
      {
        to: paths.signup,
        name: 'Регистрация',
        what: 'Анкета в четыре шага с проверкой полей и тремя фото.',
      },
      {
        to: paths.login,
        name: 'Вход',
        what: 'Короткая форма на том же бренд-макете. Кнопка активна только при корректных данных.',
      },
    ],
  },
  {
    title: 'Кабинет клиента',
    note: 'Светлая оболочка, нижнее меню на телефоне',
    screens: [
      { to: paths.home, name: 'Главная', what: 'Последние замеры, контакты тренера и меню дня.' },
      { to: paths.me, name: 'Профиль', what: 'Анкета, стартовые параметры и фотографии.' },
      {
        to: paths.nutrition,
        name: 'План питания',
        what: 'Назначенный рацион на день, неделю или месяц.',
      },
      {
        to: paths.progress,
        name: 'Прогресс',
        what: 'График параметров за месяц, год или свой период и комментарии тренера.',
      },
      {
        to: paths.newReport,
        name: 'Новый отчёт',
        what: 'Замеры недели с подсказкой прошлого значения, необязательные параметры и фото.',
      },
      {
        to: paths.reports,
        name: 'История отчётов',
        what: 'Фильтр по дате, замеры, фото и комментарии.',
      },
    ],
  },
  {
    title: 'Кабинет тренера',
    note: 'Графитовая боковая панель, плотные списки',
    screens: [
      {
        to: paths.admin,
        name: 'Клиенты',
        what: 'Профиль тренера, клиенты в работе и новые, статусы отчётов и поиск.',
      },
      {
        to: paths.adminClient(DEMO_CLIENT_ID),
        name: 'Карточка клиента',
        what: 'Анкета с ограничениями, последний отчёт, динамика и комментарий к отчёту.',
      },
      { to: paths.adminNutrition, name: 'База питания', what: 'Категории и шаблоны меню на день.' },
      {
        to: paths.adminAssignNutrition(DEMO_CLIENT_ID),
        name: 'Назначить питание',
        what: 'Порядок дней и предпросмотр перед публикацией.',
      },
    ],
  },
] as const;

export function PrototypePage() {
  return (
    <main className="mx-auto max-w-[960px] px-4 py-10 sm:px-8 md:py-16">
      <Logo />
      <h1 className="editorial-title mt-10">Экраны FitnessConnect</h1>
      <p className="mt-4 max-w-[62ch] leading-relaxed text-ink-muted">
        Для открытия кабинета войдите под подходящей ролью. Используйте вымышленные данные.
        Изменения сохраняются в этом браузере.
      </p>

      <div className="mt-12 flex flex-col gap-12">
        {GROUPS.map((group) => (
          <section key={group.title} aria-labelledby={`g-${group.title}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink pb-3">
              <h2 id={`g-${group.title}`} className="text-lg font-semibold">
                {group.title}
              </h2>
              <p className="text-sm text-ink-muted">{group.note}</p>
            </div>
            <ul>
              {group.screens.map((screen) => (
                <li key={screen.to} className="border-b border-line">
                  <Link
                    to={screen.to}
                    className="group grid gap-1 py-4 sm:grid-cols-[200px_1fr_auto] sm:items-center sm:gap-6"
                  >
                    <span className="font-semibold group-hover:text-accent-text">
                      {screen.name}
                    </span>
                    <span className="text-[15px] leading-relaxed text-ink-muted">
                      {screen.what}
                    </span>
                    <span className="hidden items-center gap-1 text-sm text-ink-muted sm:flex">
                      <code className="font-mono text-[13px]">{screen.to}</code>
                      <ArrowUpRight aria-hidden className="size-4 group-hover:text-accent-text" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
