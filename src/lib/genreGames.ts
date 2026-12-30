import type { WishlistTier } from '../types';
import { localToday } from './steamCalendar';

/** Steam'den türe göre gelen, henüz çıkmamış oyun */
export interface GenreGame {
  appId: number;
  title: string;
  developer: string;
  description: string;
  releaseDate: string;
  releaseWindow?: string;
  headerImage: string;
  steamUrl: string;
  wishlistTier: WishlistTier;
}

export interface GenreList {
  games: GenreGame[];
  /** Steam'de bu türden çıkacak bütün oyunların sayısı */
  total: number;
  nextStart: number | null;
  /** Steam'e ulaşılamadığı için gösterilen eski listenin günü */
  savedOn?: string;
}

const SAVED_KEY = 'radar_genre_lists_v1';
const SAVED_LIMIT = 4;

type SavedLists = Record<string, { day: string; games: GenreGame[]; total: number }>;

const loaded = new Map<string, GenreList>();

/** Aynı iki tür hangi sırayla seçilirse seçilsin tek kayıt tutulur. */
export const genreKey = (tags: number[]): string => [...new Set(tags)].sort((a, b) => a - b).join(',');

const readSaved = (): SavedLists => {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY) || '{}') ?? {};
  } catch {
    return {};
  }
};

const save = (key: string, list: GenreList) => {
  const { [key]: _old, ...others } = readSaved();
  const kept = Object.entries(others)
    .sort(([, a], [, b]) => b.day.localeCompare(a.day))
    .slice(0, SAVED_LIMIT - 1);
  const next = { [key]: { day: localToday(), games: list.games, total: list.total }, ...Object.fromEntries(kept) };
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(next));
  } catch {
    // Tarayıcıda yer kalmadıysa liste yalnızca bu açılışta durur.
  }
};

const fetchPage = async (key: string, start: number): Promise<GenreList> => {
  const response = await fetch(`/api/steam-genre?tags=${key}&start=${start}`);
  if (!response.ok) throw new Error(String(response.status));
  const data = await response.json();
  if (!Array.isArray(data.games)) throw new Error('Beklenmeyen cevap');
  return { games: data.games, total: data.total, nextStart: data.nextStart };
};

/** İlk sayfa. Steam cevap vermezse bu cihazda duran son listeyi verir. */
export const loadGenre = async (key: string): Promise<GenreList> => {
  const ready = loaded.get(key);
  if (ready) return ready;
  try {
    const list = await fetchPage(key, 0);
    loaded.set(key, list);
    save(key, list);
    return list;
  } catch (error) {
    const saved = readSaved()[key];
    if (!saved) throw error;
    return { games: saved.games, total: saved.total, nextStart: null, savedOn: saved.day };
  }
};

export const loadMoreOfGenre = async (key: string, current: GenreList): Promise<GenreList> => {
  if (current.nextStart === null) return current;
  const page = await fetchPage(key, current.nextStart);
  const known = new Set(current.games.map((game) => game.appId));
  const list = { ...page, games: [...current.games, ...page.games.filter((game) => !known.has(game.appId))] };
  loaded.set(key, list);
  return list;
};
