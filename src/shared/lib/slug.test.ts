import { slugify, uniqueSlug } from './slug';

describe('slugify', () => {
  it('транслитерирует кириллицу и приводит к нижнему регистру', () => {
    expect(slugify('Снижение веса')).toBe('snizhenie-vesa');
    expect(slugify('Щадящее питание: ЖКТ')).toBe('shchadyashchee-pitanie-zhkt');
  });

  it('убирает лишние символы и дефисы по краям', () => {
    expect(slugify('  Набор массы — 2026!  ')).toBe('nabor-massy-2026');
    expect(slugify('Ёжик и йогурт')).toBe('yozhik-i-yogurt');
  });

  it('для строки без букв и цифр возвращает пустую строку', () => {
    expect(slugify('—!!—')).toBe('');
  });
});

describe('uniqueSlug', () => {
  it('добавляет номер, если slug уже занят', () => {
    expect(uniqueSlug('Белок', [])).toBe('belok');
    expect(uniqueSlug('Белок', ['belok'])).toBe('belok-2');
    expect(uniqueSlug('Белок', ['belok', 'belok-2'])).toBe('belok-3');
  });

  it('даёт запасной slug для названия без букв', () => {
    expect(uniqueSlug('!!!', [])).toBe('item');
  });
});
