const dateLong = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const dateShort = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' });
const dateDayMonth = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' });
const number1 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const formatDate = (iso: string) => dateLong.format(parseISODate(iso)).replace(' г.', '');
export const formatDateShort = (iso: string) =>
  dateShort.format(parseISODate(iso)).replace('.', '');
export const formatDayMonth = (iso: string) => dateDayMonth.format(parseISODate(iso));
export const formatNumber = (value: number) => number1.format(value);

export function formatDelta(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  if (rounded === 0) return '0';
  const abs = number1.format(Math.abs(rounded));
  return rounded > 0 ? `+${abs}` : `−${abs}`;
}

export function formatDaysAgo(iso: string, today: string): string {
  const days = Math.round(
    (parseISODate(today).getTime() - parseISODate(iso).getTime()) / 86_400_000,
  );
  if (days <= 0) return 'сегодня';
  if (days === 1) return 'вчера';
  return `${days} ${plural(days, ['день', 'дня', 'дней'])} назад`;
}

export function plural(n: number, forms: [string, string, string]): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}
