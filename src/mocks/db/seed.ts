import type { Client } from '@/entities/client/model';
import type { TrainerComment } from '@/entities/comment/model';
import {
  docFromParagraphs,
  type DayPlan,
  type NutritionAssignment,
  type NutritionCategory,
  type NutritionSubcategory,
} from '@/entities/nutrition/model';
import { addDays, daysBetween } from '@/entities/nutrition/schedule';
import {
  PLACEHOLDER_PHOTO_PREFIX,
  type PhotoSet,
  type ProgressReport,
} from '@/entities/report/model';
import type { Trainer } from '@/entities/trainer/model';
import { parseISODate, toISODate } from '@/shared/lib/format';
import { createRandom } from './random';

export const DEMO_TODAY = '2026-11-18';

export const TRAINER_USER_ID = 'usr_trainer';
export const TRAINER_ID = 'trn_marina';
export const DEMO_PASSWORD = 'demo2026';
export const DEMO_CLIENT_ID = 'anna-sokolova';

const placeholders = (...angles: Array<keyof PhotoSet>): PhotoSet =>
  Object.fromEntries(angles.map((a) => [a, `${PLACEHOLDER_PHOTO_PREFIX}${a}`]));

const baseTrainer: Trainer = {
  id: TRAINER_ID,
  userId: TRAINER_USER_ID,
  firstName: 'Марина',
  lastName: 'Ковалёва',
  email: 'marina.kovaleva@fitnessconnect.demo',
  phone: '+7 900 000-12-34',
  telegram: '@kovaleva_coach_demo',
  whatsapp: '+7 900 000-12-34',
  about:
    'Тренер по силовой подготовке и питанию. Работаю с весом, осанкой и возвращением к спорту после перерыва.',
};

type RawClient = Omit<Client, 'userId' | 'trainerId' | 'height' | 'photos'>;

const rawClients: RawClient[] = [
  {
    id: 'anna-sokolova',
    firstName: 'Анна',
    lastName: 'Соколова',
    email: 'anna.s@example.com',
    phone: '+7 900 000-45-10',
    age: 34,
    goal: 'Снизить вес до 64 кг к лету и вернуться к лёгкому бегу без боли в спине.',
    limitations: 'Протрузия L5–S1: без осевой нагрузки и прыжков. Врач разрешил плавание и ходьбу.',
    experience: 'beginner',
    currentDiet:
      'Завтрак часто пропускаю, обед в офисной столовой, вечером плотный ужин. Сладкое 3–4 раза в неделю.',
    starred: true,
    registeredAt: '2026-03-02',
  },
  {
    id: 'elena-martynova',
    firstName: 'Елена',
    lastName: 'Мартынова',
    email: 'elena.m@example.com',
    age: 28,
    goal: 'Подготовиться к первому полумарафону в мае.',
    limitations: null,
    experience: 'regular',
    starred: true,
    registeredAt: '2026-06-15',
  },
  {
    id: 'dmitry-orlov',
    firstName: 'Дмитрий',
    lastName: 'Орлов',
    email: 'd.orlov@example.com',
    phone: '+7 900 000-77-21',
    age: 41,
    goal: 'Убрать живот и наладить питание при сидячей работе.',
    limitations: null,
    experience: 'regular',
    currentDiet: 'Кофе вместо завтрака, перекусы на работе, ужин поздно.',
    starred: true,
    registeredAt: '2026-04-20',
  },
  {
    id: 'ksenia-lavrova',
    firstName: 'Ксения',
    lastName: 'Лаврова',
    email: 'ks.lavrova@example.com',
    age: 31,
    goal: 'Восстановить форму после родов, укрепить спину и пресс.',
    limitations: 'Диастаз 2 см, без скручиваний.',
    experience: 'beginner',
    starred: true,
    registeredAt: '2026-08-03',
  },
  {
    id: 'igor-belov',
    firstName: 'Игорь',
    lastName: 'Белов',
    email: 'i.belov@example.com',
    phone: '+7 900 000-03-58',
    age: 52,
    goal: 'Снизить вес на 8 кг и давление без увеличения таблеток.',
    limitations: 'Гипертония, принимает препараты. Пульс на тренировке до 130.',
    experience: 'none',
    starred: true,
    registeredAt: '2026-05-11',
  },
  {
    id: 'mikhail-zuev',
    firstName: 'Михаил',
    lastName: 'Зуев',
    email: 'm.zuev@example.com',
    age: 26,
    goal: 'Набрать 5 кг мышечной массы.',
    limitations: null,
    experience: 'advanced',
    starred: false,
    registeredAt: '2026-11-16',
  },
  {
    id: 'olga-petrenko',
    firstName: 'Ольга',
    lastName: 'Петренко',
    email: 'olga.p@example.com',
    age: 45,
    goal: 'Привести в порядок питание и снизить вес на 6–7 кг.',
    limitations: 'Варикоз, без длительных статических нагрузок стоя.',
    experience: 'none',
    starred: false,
    registeredAt: '2026-11-15',
  },
  {
    id: 'sergey-kim',
    firstName: 'Сергей',
    lastName: 'Ким',
    email: 's.kim@example.com',
    age: 37,
    goal: 'Подтянуться перед отпуском, минус 4 кг.',
    limitations: null,
    experience: 'beginner',
    starred: false,
    registeredAt: '2026-11-09',
  },
];

const clientExtras: Record<string, { height: number; photos: PhotoSet }> = {
  'anna-sokolova': { height: 168, photos: placeholders('front', 'side', 'back') },
  'elena-martynova': { height: 171, photos: placeholders('front', 'side') },
  'dmitry-orlov': { height: 182, photos: placeholders('front', 'side', 'back') },
  'ksenia-lavrova': { height: 165, photos: {} },
  'igor-belov': { height: 178, photos: placeholders('front') },
  'mikhail-zuev': { height: 183, photos: placeholders('front', 'side', 'back') },
  'olga-petrenko': { height: 162, photos: {} },
  'sergey-kim': { height: 176, photos: {} },
};

const baseClients: Client[] = rawClients.map((c) => {
  const extra = clientExtras[c.id] ?? { height: 170, photos: {} };
  return { ...c, userId: `usr_${c.id}`, trainerId: TRAINER_ID, ...extra };
});

interface SeriesPlan {
  clientId: string;
  seed: number;
  start: string;
  end: string;
  everyDays: number;
  weight: [number, number];
  waist: [number, number];
  hips: [number, number];
  chest?: [number, number];
  arm?: [number, number];
  leg?: [number, number];
  height?: number;
  unseenLast?: number;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

function buildSeries(plan: SeriesPlan): ProgressReport[] {
  const rand = createRandom(plan.seed);
  const startDate = parseISODate(plan.start);
  const endDate = parseISODate(plan.end);
  const dates: string[] = [];
  for (const d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + plan.everyDays)) {
    dates.push(toISODate(d));
  }
  if (dates.at(-1) !== plan.end) dates.push(plan.end);

  const n = dates.length;
  const value = ([from, to]: [number, number], i: number, noise: number) => {
    const t = n === 1 ? 0 : i / (n - 1);
    const eased = 1 - (1 - t) ** 1.6;
    return round1(from + (to - from) * eased + (rand() - 0.5) * noise);
  };

  return dates.map((date, i) => {
    const monthly = i === 0 || i % 4 === 0;
    const seen = i < n - (plan.unseenLast ?? 0);
    const report: ProgressReport = {
      id: `${plan.clientId}-${date}`,
      clientId: plan.clientId,
      date,
      weight: value(plan.weight, i, 0.6),
      waist: value(plan.waist, i, 0.8),
      hips: value(plan.hips, i, 0.8),
      photos: monthly ? placeholders('front', 'side', 'back') : {},
      createdAt: `${date}T08:10:00+03:00`,
      seenByTrainerAt: seen ? `${addDays(date, 1)}T09:00:00+03:00` : null,
    };
    if (plan.chest && (monthly || i % 2 === 0)) report.chest = value(plan.chest, i, 0.6);
    if (plan.arm && monthly) report.arm = value(plan.arm, i, 0.4);
    if (plan.leg && monthly) report.leg = value(plan.leg, i, 0.5);
    if (plan.height && i === 0) report.height = plan.height;
    return report;
  });
}

const baseReports: ProgressReport[] = [
  ...buildSeries({
    clientId: 'anna-sokolova',
    seed: 11,
    start: '2026-03-02',
    end: '2026-11-16',
    everyDays: 7,
    weight: [74.2, 68.1],
    waist: [86, 78.5],
    hips: [104, 99.5],
    chest: [94, 90.5],
    arm: [29.5, 27.5],
    leg: [58, 55],
    height: 168,
    unseenLast: 1,
  }),
  ...buildSeries({
    clientId: 'elena-martynova',
    seed: 23,
    start: '2026-06-15',
    end: '2026-11-17',
    everyDays: 7,
    weight: [61.5, 59.8],
    waist: [70, 67.5],
    hips: [96, 94],
    height: 171,
    unseenLast: 2,
  }),
  ...buildSeries({
    clientId: 'dmitry-orlov',
    seed: 37,
    start: '2026-04-20',
    end: '2026-11-12',
    everyDays: 7,
    weight: [96.4, 89.9],
    waist: [104, 95],
    hips: [108, 104],
    chest: [110, 106],
    height: 182,
  }),
  ...buildSeries({
    clientId: 'ksenia-lavrova',
    seed: 41,
    start: '2026-08-03',
    end: '2026-11-14',
    everyDays: 7,
    weight: [71, 67.6],
    waist: [82, 76],
    hips: [102, 99],
    height: 165,
  }),
  ...buildSeries({
    clientId: 'igor-belov',
    seed: 53,
    start: '2026-05-11',
    end: '2026-10-29',
    everyDays: 14,
    weight: [104.5, 99.2],
    waist: [112, 106],
    hips: [110, 107],
    height: 178,
  }),
  ...buildSeries({
    clientId: 'mikhail-zuev',
    seed: 61,
    start: '2026-11-16',
    end: '2026-11-16',
    everyDays: 7,
    weight: [71.3, 71.3],
    waist: [76, 76],
    hips: [94, 94],
    height: 183,
    unseenLast: 1,
  }),
  ...buildSeries({
    clientId: 'olga-petrenko',
    seed: 67,
    start: '2026-11-15',
    end: '2026-11-15',
    everyDays: 7,
    weight: [82.6, 82.6],
    waist: [94, 94],
    hips: [108, 108],
    height: 162,
    unseenLast: 1,
  }),
  ...buildSeries({
    clientId: 'sergey-kim',
    seed: 71,
    start: '2026-11-09',
    end: '2026-11-16',
    everyDays: 7,
    weight: [84.8, 84.1],
    waist: [92, 91],
    hips: [101, 100.5],
    height: 176,
    unseenLast: 1,
  }),
];

const annaComments: Array<[string, string, string]> = [
  [
    '2026-11-09',
    '2026-11-10T09:40',
    'Вес 67,9 кг, новый минимум. Фото сравнила с сентябрьскими: осанка ровнее, живот площе. На этой неделе добавлю вам вторую прогулку на 40 минут.',
  ],
  [
    '2026-11-02',
    '2026-11-03T08:15',
    'Бёдра +0,6 см за неделю, не переживайте: это вода или погрешность ленты. По месяцу тренд ровный. Мерьте утром и в одном и том же месте.',
  ],
  [
    '2026-10-26',
    '2026-10-27T19:05',
    'Вес стоит третью неделю, это нормальное плато. Калории не урезаем, добавим 2 000 шагов в день.',
  ],
  [
    '2026-10-19',
    '2026-10-20T10:30',
    'Талия +0,5 см. Вы писали, что неделя была солёной, поэтому подождём следующий замер, прежде чем что-то менять.',
  ],
  [
    '2026-10-12',
    '2026-10-13T09:00',
    'Хорошие фото, осанка заметно лучше, чем в сентябре. Оставляем упражнения на мышцы спины без изменений.',
  ],
  [
    '2026-10-05',
    '2026-10-06T18:20',
    'Почти минус 6 кг от старта. Обновлю план питания: чуть больше белка на ужин, меньше хлеба в обед.',
  ],
  [
    '2026-09-21',
    '2026-09-22T21:10',
    'Отпуск прошёл без потерь, даже минус 0,6 кг. Возвращаемся к трём тренировкам в неделю.',
  ],
  [
    '2026-09-14',
    '2026-09-15T08:50',
    'Рука и нога почти без изменений, это нормально для этого этапа. Главное, что держится талия.',
  ],
  [
    '2026-08-31',
    '2026-09-01T09:35',
    'Спина не болит после плавания? Если всё хорошо, добавим второй заход в бассейн.',
  ],
  [
    '2026-08-03',
    '2026-08-04T11:00',
    'Минус 4,7 кг, почти половина пути к цели. В жару пейте больше воды, вес может немного прыгать.',
  ],
  [
    '2026-06-29',
    '2026-06-30T08:45',
    'Первый месяц без сладкого по будням, и результат виден на графике. Так держать.',
  ],
  [
    '2026-03-30',
    '2026-03-31T10:10',
    'Первый месяц позади: минус 1,2 кг и минус 1,4 см в талии. Отличный старт.',
  ],
];

const baseComments: TrainerComment[] = [
  ...annaComments.map(([reportDate, createdAt, text], i) => ({
    id: `anna-c${i + 1}`,
    clientId: 'anna-sokolova',
    reportId: `anna-sokolova-${reportDate}`,
    reportDate,
    authorId: TRAINER_USER_ID,
    createdAt: `${createdAt}:00+03:00`,
    text,
  })),
  {
    id: 'dmitry-c1',
    clientId: 'dmitry-orlov',
    reportId: 'dmitry-orlov-2026-11-09',
    reportDate: '2026-11-09',
    authorId: TRAINER_USER_ID,
    createdAt: '2026-11-10T12:00:00+03:00',
    text: 'Минус 9 см в талии с апреля. Переходим на поддерживающий план.',
  },
];

const AT = '2026-09-01T10:00:00+03:00';

const baseCategories: NutritionCategory[] = [
  { id: 'cat_loss', name: 'Снижение веса', slug: 'snizhenie-vesa', createdAt: AT },
  { id: 'cat_gain', name: 'Набор массы', slug: 'nabor-massy', createdAt: AT },
  { id: 'cat_keep', name: 'Поддержание', slug: 'podderzhanie', createdAt: AT },
];

const baseSubcategories: NutritionSubcategory[] = [
  {
    id: 'sub_loss_1600',
    categoryId: 'cat_loss',
    name: 'Рацион 1600 ккал',
    slug: 'ratsion-1600-kkal',
    createdAt: AT,
  },
  {
    id: 'sub_loss_gf',
    categoryId: 'cat_loss',
    name: 'Без глютена',
    slug: 'bez-glyutena',
    createdAt: AT,
  },
  {
    id: 'sub_gain_protein',
    categoryId: 'cat_gain',
    name: 'Высокобелковый 2800 ккал',
    slug: 'vysokobelkovyy-2800-kkal',
    createdAt: AT,
  },
  {
    id: 'sub_keep_office',
    categoryId: 'cat_keep',
    name: 'Офисный режим',
    slug: 'ofisnyy-rezhim',
    createdAt: AT,
  },
];

type MealSpec = [string, ...string[]];
const day = (id: string, subcategoryId: string, title: string, meals: MealSpec[]): DayPlan => ({
  id,
  subcategoryId,
  title,
  meals: meals.map(([mealTitle, ...lines], i) => ({
    id: `${id}_m${i + 1}`,
    title: mealTitle,
    content: docFromParagraphs(...lines),
  })),
  createdAt: AT,
});

const baseDayPlans: DayPlan[] = [
  day('day_loss_1', 'sub_loss_1600', 'День 1: рыба и крупы', [
    ['Завтрак', 'Овсянка на воде 50 г сухой крупы, ягоды 100 г.', 'Яйцо варёное, кофе без сахара.'],
    [
      'Обед',
      'Гречка 60 г сухой, треска на пару 150 г.',
      'Салат из огурцов и капусты с ложкой масла.',
    ],
    ['Перекус', 'Греческий йогурт 2% 150 г.'],
    ['Ужин', 'Омлет из 2 яиц с овощами, цельнозерновой хлебец.'],
  ]),
  day('day_loss_2', 'sub_loss_1600', 'День 2: курица и овощи', [
    ['Завтрак', 'Творог 5% 150 г, банан половинка, корица.'],
    ['Обед', 'Бурый рис 60 г сухого, куриная грудка 150 г.', 'Тушёные кабачки и перец.'],
    ['Перекус', 'Яблоко и 15 г миндаля.'],
    ['Ужин', 'Индейка 120 г, салат из листьев с помидорами.'],
  ]),
  day('day_loss_3', 'sub_loss_1600', 'День 3: разгрузочный ужин', [
    ['Завтрак', 'Цельнозерновой тост, авокадо четверть, яйцо пашот.'],
    ['Обед', 'Чечевичный суп 300 мл, хлебец.'],
    ['Перекус', 'Кефир 1% 250 мл.'],
    ['Ужин', 'Запечённые овощи 300 г, сыр фета 30 г.'],
  ]),
  day('day_gf_1', 'sub_loss_gf', 'День 1: без пшеницы', [
    ['Завтрак', 'Пшённая каша на молоке 1,5%, груша.'],
    ['Обед', 'Киноа 60 г сухой, лосось 120 г, брокколи.'],
    ['Ужин', 'Тыквенный суп-пюре, куриное филе 100 г.'],
  ]),
  day('day_gain_1', 'sub_gain_protein', 'День 1: тренировочный', [
    ['Завтрак', 'Омлет из 4 яиц, овсянка 80 г, банан.'],
    ['Обед', 'Паста из твёрдых сортов 100 г, говядина 180 г, овощи.'],
    ['После тренировки', 'Творог 9% 200 г, мёд чайная ложка.'],
    ['Ужин', 'Рис 80 г, курица 200 г, салат.'],
  ]),
  day('day_keep_1', 'sub_keep_office', 'День 1: еда с собой', [
    ['Завтрак дома', 'Сырники из духовки 3 шт., сметана 10% ложка.'],
    ['Обед в контейнере', 'Булгур 60 г, тефтели из индейки 4 шт., огурцы.'],
    ['Ужин', 'Рыба на гриле 150 г, тушёные овощи.'],
  ]),
];

const copyDays = (...ids: string[]) =>
  ids.map((id) => {
    const source = baseDayPlans.find((d) => d.id === id);
    if (!source) throw new Error(`Нет плана ${id}`);
    return { sourceDayPlanId: source.id, title: source.title, meals: source.meals };
  });

const baseAssignments: NutritionAssignment[] = [
  {
    id: 'asg_anna',
    clientId: 'anna-sokolova',
    startDate: '2026-11-09',
    days: copyDays('day_loss_1', 'day_loss_2', 'day_loss_3'),
    publishedAt: '2026-11-08T20:00:00+03:00',
    active: true,
  },
  {
    id: 'asg_dmitry',
    clientId: 'dmitry-orlov',
    startDate: '2026-11-02',
    days: copyDays('day_keep_1'),
    publishedAt: '2026-11-01T19:30:00+03:00',
    active: true,
  },
];

export interface SeedData {
  trainer: Trainer;
  clients: Client[];
  reports: ProgressReport[];
  comments: TrainerComment[];
  categories: NutritionCategory[];
  subcategories: NutritionSubcategory[];
  dayPlans: DayPlan[];
  assignments: NutritionAssignment[];
}

const shift = (value: string, days: number) =>
  days === 0 ? value : addDays(value.slice(0, 10), days) + value.slice(10);

export function buildSeedData(today: string = DEMO_TODAY): SeedData {
  const d = daysBetween(DEMO_TODAY, today);
  const copy = <T>(value: T): T => structuredClone(value);
  return {
    trainer: copy(baseTrainer),
    clients: copy(baseClients).map((c) => ({ ...c, registeredAt: shift(c.registeredAt, d) })),
    reports: copy(baseReports).map((r) => ({
      ...r,
      date: shift(r.date, d),
      createdAt: shift(r.createdAt, d),
      seenByTrainerAt: r.seenByTrainerAt && shift(r.seenByTrainerAt, d),
    })),
    comments: copy(baseComments).map((c) => ({
      ...c,
      reportDate: shift(c.reportDate, d),
      createdAt: shift(c.createdAt, d),
    })),
    categories: copy(baseCategories),
    subcategories: copy(baseSubcategories),
    dayPlans: copy(baseDayPlans),
    assignments: copy(baseAssignments).map((a) => ({
      ...a,
      startDate: shift(a.startDate, d),
      publishedAt: shift(a.publishedAt, d),
    })),
  };
}
