import type { SteamFestivalEvent } from '../types';
import { SALES_KNOWN_UNTIL, steamFestivals } from '../data/steamFestivals';

// Tarihler YYYY-MM-DD biçiminde olduğu için metin olarak karşılaştırılabilir.

export const localToday = (): string => {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
};

/** Bitmemiş etkinlikler, yakından uzağa. */
export const upcomingFestivals = (today: string): SteamFestivalEvent[] =>
  steamFestivals.filter((fest) => fest.endDate >= today).sort((a, b) => a.startDate.localeCompare(b.startDate));

/** Verilen günün içine düştüğü büyük Steam indirimi. */
export const saleOn = (date: string): SteamFestivalEvent | undefined =>
  steamFestivals.find((fest) => fest.type === 'Seasonal Sale' && date >= fest.startDate && date <= fest.endDate);

export const areSalesKnown = (date: string): boolean => date <= SALES_KNOWN_UNTIL;

/** Oyun festival bittikten sonra çıkmalıdır; çıkıştan önce biten ilk Next Fest'i verir. */
export const nextFestBefore = (targetDate: string, today: string): SteamFestivalEvent | undefined =>
  upcomingFestivals(today).find(
    (fest) => fest.type === 'Next Fest' && fest.startDate > today && fest.endDate < targetDate
  );
