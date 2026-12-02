import { formatDate, formatDaysAgo, formatDelta, plural, toISODate, parseISODate } from './format';

describe('format', () => {
  it('форматирует дату по-русски без «г.»', () => {
    expect(formatDate('2026-11-11')).toBe('11 ноября 2026');
  });

  it('показывает изменение с настоящим минусом и плюсом', () => {
    expect(formatDelta(-1.34)).toBe('−1,3');
    expect(formatDelta(0.4)).toBe('+0,4');
    expect(formatDelta(0.04)).toBe('0');
  });

  it('склоняет «дней»', () => {
    expect(plural(1, ['день', 'дня', 'дней'])).toBe('день');
    expect(plural(3, ['день', 'дня', 'дней'])).toBe('дня');
    expect(plural(11, ['день', 'дня', 'дней'])).toBe('дней');
    expect(plural(22, ['день', 'дня', 'дней'])).toBe('дня');
  });

  it('считает «дней назад»', () => {
    expect(formatDaysAgo('2026-11-18', '2026-11-18')).toBe('сегодня');
    expect(formatDaysAgo('2026-11-17', '2026-11-18')).toBe('вчера');
    expect(formatDaysAgo('2026-11-04', '2026-11-18')).toBe('14 дней назад');
  });

  it('переводит ISO-дату туда и обратно без сдвига часового пояса', () => {
    expect(toISODate(parseISODate('2026-03-01'))).toBe('2026-03-01');
  });
});
