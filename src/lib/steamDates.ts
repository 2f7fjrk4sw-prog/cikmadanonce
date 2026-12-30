import type { GameReleaseStatus } from '../types';
import { localToday } from './steamCalendar';

export interface SteamDate {
  releaseDate: string;
  releaseWindow?: string;
  releaseStatus: GameReleaseStatus;
  /** Steam'den alındığı gün */
  day: string;
}

export type SteamDates = Record<string, SteamDate>;

export interface DatedGame {
  id: string;
  appId?: number | string;
  releaseDate: string;
  releaseWindow?: string;
  releaseStatus?: GameReleaseStatus;
}

const SAVED_KEY = 'radar_steam_dates_v1';
const PER_REQUEST = 50;
const FORGET_AFTER_DAYS = 14;

export const readSteamDates = (): SteamDates => {
  try {
    const saved: SteamDates = JSON.parse(localStorage.getItem(SAVED_KEY) || '{}') ?? {};
    const oldest = new Date(Date.now() - FORGET_AFTER_DAYS * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return Object.fromEntries(Object.entries(saved).filter(([, entry]) => entry.day >= oldest));
  } catch {
    return {};
  }
};

/** Çıkmış oyunun tarihi değişmez. Elle eklenen oyunda kullanıcının yazdığı tarih geçerlidir. */
export const followsSteam = (game: DatedGame): boolean => {
  // Sunucu en çok 9 haneli numara kabul eder; hatalı tek numara bütün isteği düşürürdü.
  if (!/^[1-9]\d{0,8}$/.test(String(game.appId ?? ''))) return false;
  if (game.releaseStatus === 'released' || game.releaseStatus === 'early_access') return false;
  return !game.id.startsWith('custom-') || !game.releaseDate;
};

export const applySteamDate = <T extends DatedGame>(game: T, dates: SteamDates): T => {
  const steam = followsSteam(game) ? dates[String(game.appId)] : undefined;
  if (!steam) return game;
  const { releaseDate, releaseWindow, releaseStatus } = steam;
  return { ...game, releaseDate, releaseWindow, releaseStatus };
};

const isFresh = (entry: SteamDate | undefined, today: string): boolean => entry?.day === today;

/** Bugün alınmamış tarihleri Steam'den ister. Ulaşılamazsa eldeki tarihler kalır. */
export const updateSteamDates = async (appIds: string[]): Promise<SteamDates> => {
  const today = localToday();
  const saved = readSteamDates();
  const missing = appIds.filter((id) => !isFresh(saved[id], today));
  if (missing.length === 0) return saved;

  const fresh: SteamDates = {};
  for (let i = 0; i < missing.length; i += PER_REQUEST) {
    const response = await fetch(`/api/steam-dates?ids=${missing.slice(i, i + PER_REQUEST).join(',')}`);
    if (!response.ok) throw new Error(String(response.status));
    const data = await response.json();
    if (!Array.isArray(data.games)) throw new Error('Beklenmeyen cevap');
    for (const { appId, releaseDate, releaseWindow, releaseStatus } of data.games) {
      fresh[String(appId)] = { releaseDate, releaseWindow, releaseStatus, day: today };
    }
  }

  // Beklerken başka bir bölüm de kaydetmiş olabilir, bu yüzden yeniden okunur.
  const next = { ...readSteamDates(), ...fresh };
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(next));
  } catch {
    // Tarayıcıda yer yoksa tarihler yalnızca bu açılışta kullanılır.
  }
  return next;
};
