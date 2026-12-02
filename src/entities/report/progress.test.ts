import type { ProgressReport } from './model';
import { filterByRange, metricChanges, newestFirst, paginate, resolvePeriod } from './progress';

const report = (
  date: string,
  weight: number,
  extra: Partial<ProgressReport> = {},
): ProgressReport => ({
  id: date,
  clientId: 'c1',
  date,
  weight,
  waist: 80,
  hips: 100,
  photos: {},
  createdAt: `${date}T08:00:00+03:00`,
  seenByTrainerAt: null,
  ...extra,
});

describe('resolvePeriod', () => {
  it('месяц и год считаются от сегодняшней даты', () => {
    expect(resolvePeriod({ kind: 'month' }, '2026-11-18')).toEqual({
      from: '2026-10-18',
      to: '2026-11-18',
    });
    expect(resolvePeriod({ kind: 'year' }, '2026-11-18')).toEqual({
      from: '2025-11-18',
      to: '2026-11-18',
    });
  });

  it('свой период упорядочивает границы', () => {
    expect(
      resolvePeriod({ kind: 'custom', from: '2026-09-01', to: '2026-06-01' }, '2026-11-18'),
    ).toEqual({
      from: '2026-06-01',
      to: '2026-09-01',
    });
  });
});

describe('filterByRange / newestFirst', () => {
  const items = [report('2026-09-01', 70), report('2026-11-10', 68), report('2026-10-20', 69)];

  it('включает границы диапазона', () => {
    expect(
      filterByRange(items, { from: '2026-10-20', to: '2026-11-10' }).map((r) => r.date),
    ).toEqual(['2026-11-10', '2026-10-20']);
  });

  it('сортирует новые сверху', () => {
    expect(newestFirst(items).map((r) => r.date)).toEqual([
      '2026-11-10',
      '2026-10-20',
      '2026-09-01',
    ]);
  });
});

describe('metricChanges', () => {
  it('считает изменение от первого до последнего значения', () => {
    const [weight] = metricChanges(
      [report('2026-11-10', 68.1), report('2026-10-01', 69.4)],
      ['weight'],
    );
    expect(weight?.latest).toBe(68.1);
    expect(weight?.change).toBeCloseTo(-1.3);
  });

  it('не подменяет пропуск нулём и пропускает неизмеренные параметры', () => {
    const result = metricChanges(
      [report('2026-10-01', 69, { chest: 92 }), report('2026-11-01', 68)],
      ['chest', 'arm'],
    );
    expect(result).toEqual([{ key: 'chest', latest: 92, change: null }]);
  });
});

describe('paginate', () => {
  it('режет по страницам и прижимает номер к границам', () => {
    const list = Array.from({ length: 12 }, (_, i) => i);
    expect(paginate(list, 2, 5)).toEqual({ items: [5, 6, 7, 8, 9], page: 2, totalPages: 3 });
    expect(paginate(list, 99, 5).page).toBe(3);
    expect(paginate([], 1, 5)).toEqual({ items: [], page: 1, totalPages: 1 });
  });
});
