// YYYY-MM-DD metinlerini okunur Türkçe tarihe çevirir. Saat dilimi kayması olmasın diye parça parça okunur.

const toLocal = (date: string): Date => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** 30 Mart 2027 */
export const formatDay = (date: string): string =>
  date ? toLocal(date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

/** 2027-05 → Mayıs 2027 */
export const formatMonth = (month: string): string =>
  toLocal(`${month}-01`).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });

/** Salı */
export const weekday = (date: string): string =>
  date ? toLocal(date).toLocaleDateString('tr-TR', { weekday: 'long' }) : '';

/** 18–25 Mart 2027 ya da 17 Aralık 2026 – 4 Ocak 2027 */
export const formatRange = (start: string, end: string): string => {
  if (start.slice(0, 7) === end.slice(0, 7)) return `${Number(start.slice(8))}–${formatDay(end)}`;
  if (start.slice(0, 4) === end.slice(0, 4)) {
    return `${toLocal(start).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} – ${formatDay(end)}`;
  }
  return `${formatDay(start)} – ${formatDay(end)}`;
};

export const daysBetween = (from: string, to: string): number =>
  Math.round((toLocal(to).getTime() - toLocal(from).getTime()) / (1000 * 60 * 60 * 24));
