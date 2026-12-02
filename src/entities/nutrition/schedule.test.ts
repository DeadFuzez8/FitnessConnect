import { dayNumberFor, periodRange, planForRange } from './schedule';

const days = [{ title: 'День 1' }, { title: 'День 2' }, { title: 'День 3' }];

describe('раскладка плана питания по календарю', () => {
  it('дни идут по кругу от даты старта: 1-2-3-1-2-3', () => {
    const numbers = ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-21'].map(
      (d) => dayNumberFor('2026-11-16', 3, d),
    );
    expect(numbers).toEqual([1, 2, 3, 1, 3]);
  });

  it('до даты старта плана нет', () => {
    expect(dayNumberFor('2026-11-16', 3, '2026-11-15')).toBeNull();
  });

  it('учитывает переход через месяц и год', () => {
    expect(dayNumberFor('2026-12-30', 2, '2027-01-02')).toBe(2);
  });

  it('собирает дни периода и пропускает даты до старта', () => {
    const items = planForRange({ startDate: '2026-11-17', days }, '2026-11-16', '2026-11-20');
    expect(items.map((i) => [i.date, i.dayNumber, i.day.title])).toEqual([
      ['2026-11-17', 1, 'День 1'],
      ['2026-11-18', 2, 'День 2'],
      ['2026-11-19', 3, 'День 3'],
      ['2026-11-20', 1, 'День 1'],
    ]);
  });
});

describe('период просмотра питания', () => {
  it('день — одна дата', () => {
    expect(periodRange('day', '2026-11-19')).toEqual({ from: '2026-11-19', to: '2026-11-19' });
  });

  it('неделя — с понедельника по воскресенье', () => {
    expect(periodRange('week', '2026-11-19')).toEqual({ from: '2026-11-16', to: '2026-11-22' });
    expect(periodRange('week', '2026-11-22')).toEqual({ from: '2026-11-16', to: '2026-11-22' });
  });

  it('месяц — с первого по последнее число', () => {
    expect(periodRange('month', '2027-02-10')).toEqual({ from: '2027-02-01', to: '2027-02-28' });
  });
});
