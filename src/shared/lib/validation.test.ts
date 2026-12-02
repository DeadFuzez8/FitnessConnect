import { optionalNumber, parseDecimal, RANGES, requiredNumber } from './validation';

describe('parseDecimal', () => {
  it('принимает запятую и точку', () => {
    expect(parseDecimal('72,4')).toBe(72.4);
    expect(parseDecimal(' 72.4 ')).toBe(72.4);
  });
  it('отклоняет пустое и нечисловое', () => {
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('72,')).toBeNull();
    expect(parseDecimal('-5')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
  });
});

describe('числовые поля', () => {
  const weight = requiredNumber('вес', RANGES.weight);
  const chest = optionalNumber(RANGES.chest);

  it('обязательное поле сообщает, что именно не так', () => {
    expect(weight.safeParse('').error?.issues[0]?.message).toBe('Укажите вес');
    expect(weight.safeParse('7').error?.issues[0]?.message).toBe(
      'Проверьте значение: от 30 до 250 кг',
    );
    expect(weight.safeParse('68,1').success).toBe(true);
  });

  it('необязательное поле можно оставить пустым', () => {
    expect(chest.safeParse('').success).toBe(true);
    expect(chest.safeParse('9').success).toBe(false);
  });
});
