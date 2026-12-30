import type { FollowerDay, OurGame, WeekNote, WishlistDay } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;
export const NOTE_LENGTH = 500;

export const EMPTY_GAME: OurGame = { appId: 0, followers: [], wishlist: [], notes: [] };

export const isDay = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
};

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;

/** Günleri tekilleştirip eskiden yeniye dizer; toplamlar bu sıraya güvenir. */
export const byId = <T extends { id: string }>(items: T[]): T[] =>
  [...new Map(items.map((item) => [item.id, item])).values()].sort((a, b) => a.id.localeCompare(b.id));

const days = <T extends { id: string }>(value: unknown, isValid: (item: T) => boolean): T[] =>
  Array.isArray(value) ? byId((value as T[]).filter((item) => isDay(String(item?.id)) && isValid(item))) : [];

/** Bozuk satırları atar. Kayıtta bu alan hiç yoksa undefined döner. */
export const normalizeOurGame = (value: unknown): OurGame | undefined => {
  if (!value || typeof value !== 'object') return undefined;
  const { appId, followers, wishlist, notes } = value as Partial<OurGame>;
  return {
    appId: Number.isInteger(appId) && Number(appId) > 0 ? Number(appId) : 0,
    followers: days<FollowerDay>(followers, (d) => isCount(d.count)),
    wishlist: days<WishlistDay>(wishlist, (d) => isCount(d.adds) && isCount(d.deletes) && isCount(d.bought)),
    notes: days<WeekNote>(notes, (n) => typeof n.text === 'string' && !!n.text.trim()),
  };
};

export const addDays = (day: string, count: number): string =>
  new Date(Date.parse(`${day}T00:00:00Z`) + count * DAY_MS).toISOString().slice(0, 10);

/** Günün haftasını başlatan pazartesi */
export const weekStart = (day: string): string => addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));

/** Her günün kendi kaydı ile sunucunun topladıkları; ikisi de varsa sunucununki geçerlidir. */
export const joinFollowers = (own: FollowerDay[], server: FollowerDay[]): FollowerDay[] => byId([...own, ...server]);

const lastUntil = (list: FollowerDay[], day: string): FollowerDay | undefined => list.findLast((item) => item.id <= day);

/** Aradaki boşluk bundan uzunsa fark o haftaya yazılmaz, çünkü ne zaman olduğu bilinmez. */
const MAX_GAP = 3;

/** Verilen gün sayısında takipçi değişimi. O güne yakın kayıt yoksa null. */
export const followerChange = (list: FollowerDay[], dayCount: number): number | null => {
  const last = list.at(-1);
  const before = last && lastUntil(list, addDays(last.id, -dayCount));
  return last && before && before.id >= addDays(last.id, -dayCount - MAX_GAP) ? last.count - before.count : null;
};

const net = (day: WishlistDay): number => day.adds - day.deletes - day.bought;

/** Her gün sonunda istek listesinde kalan kişi sayısı */
export const wishlistTotals = (list: WishlistDay[]): FollowerDay[] => {
  let total = 0;
  return list.map((day) => ({ id: day.id, count: (total += net(day)) }));
};

export interface Week {
  id: string;
  end: string;
  /** Kayıt yoksa null */
  followers: number | null;
  wishlist: { adds: number; left: number; net: number } | null;
  note: string;
}

const MIN_WEEKS = 4;

/** Bu haftadan geriye doğru haftalar; ilk kayda ya da ilk nota kadar gider. */
export const buildWeeks = (followers: FollowerDay[], game: OurGame, today: string): Week[] => {
  const current = weekStart(today);
  const firstDays = [followers[0]?.id, game.wishlist[0]?.id, game.notes[0]?.id].filter((day) => !!day) as string[];
  const oldest = [addDays(current, -7 * (MIN_WEEKS - 1)), ...firstDays.map(weekStart)].sort()[0];
  const notes = new Map(game.notes.map((note) => [note.id, note.text]));
  const firstSale = game.wishlist[0]?.id;
  const lastSale = game.wishlist.at(-1)?.id;

  const weeks: Week[] = [];
  for (let id = current; id >= oldest; id = addDays(id, -7)) {
    const end = addDays(id, 6);
    const last = lastUntil(followers, end);
    const before = lastUntil(followers, addDays(id, -1));
    const inWeek = game.wishlist.filter((day) => day.id >= id && day.id <= end);
    const isCovered = !!firstSale && !!lastSale && end >= firstSale && id <= lastSale;
    const adds = inWeek.reduce((sum, day) => sum + day.adds, 0);
    const left = inWeek.reduce((sum, day) => sum + day.deletes + day.bought, 0);
    weeks.push({
      id,
      end,
      followers:
        last && before && last.id >= id && before.id >= addDays(id, -1 - MAX_GAP) ? last.count - before.count : null,
      wishlist: isCovered ? { adds, left, net: adds - left } : null,
      note: notes.get(id) ?? '',
    });
  }
  return weeks;
};

export const withFollowers = (game: OurGame, day: string, count: number): OurGame => ({
  ...game,
  followers: byId([...game.followers, { id: day, count }]),
});

export const withNote = (game: OurGame, week: string, text: string): OurGame => {
  const others = game.notes.filter((note) => note.id !== week);
  const clean = text.trim().slice(0, NOTE_LENGTH);
  return { ...game, notes: clean ? byId([...others, { id: week, text: clean }]) : others };
};

/** Aynı günler yeni dosyadakiyle değişir, diğer günler kalır. */
export const withWishlist = (game: OurGame, rows: WishlistDay[]): OurGame => ({
  ...game,
  wishlist: byId([...game.wishlist, ...rows]),
});
