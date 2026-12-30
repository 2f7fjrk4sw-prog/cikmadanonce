import type { OurGame, TeamDoc } from '../types';
import { byId } from './ourGame';

/** Alan sırasına bakmadan karşılaştırır (veritabanı JSON alanlarını yeniden sıralar). */
export const deepEqual = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => deepEqual(item, b[i]));
  }
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  return [...new Set([...Object.keys(left), ...Object.keys(right)])].every((key) => deepEqual(left[key], right[key]));
};

// Aynı alanı iki kişi değiştirdiyse bu cihazdaki değişiklik geçerli olur.
const pick = <T>(base: T, local: T, remote: T): T => (deepEqual(local, base) ? remote : local);

const mergeItem = <T extends { id: string }>(base: T | undefined, local: T, remote: T): T => {
  if (!base) return local;
  const result: Record<string, unknown> = {};
  const [b, l, r] = [base, local, remote] as unknown as Record<string, unknown>[];
  for (const key of new Set([...Object.keys(l), ...Object.keys(r)])) {
    const value = pick(b[key], l[key], r[key]);
    if (value !== undefined) result[key] = value;
  }
  return result as T;
};

const mergeList = <T extends { id: string }>(base: T[], local: T[], remote: T[]): T[] => {
  const baseById = new Map(base.map((item) => [item.id, item]));
  const localById = new Map(local.map((item) => [item.id, item]));
  const remoteIds = new Set(remote.map((item) => item.id));
  const merged: T[] = [];

  for (const item of remote) {
    const before = baseById.get(item.id);
    const mine = localById.get(item.id);
    if (mine) merged.push(mergeItem(before, mine, item));
    // Bu cihazda silinmiş: karşı taraf o sırada değiştirmediyse silinmiş kalır.
    else if (!before || !deepEqual(before, item)) merged.push(item);
  }
  for (const item of local) {
    if (remoteIds.has(item.id)) continue;
    const before = baseById.get(item.id);
    if (!before || !deepEqual(before, item)) merged.push(item);
  }
  return merged;
};

const mergeOurGame = (base?: OurGame, local?: OurGame, remote?: OurGame): OurGame | undefined => {
  // Sitenin eski sürümü açık kalmış bir cihaz bu alanı bilmeden kaydeder; eksik olması silindiği anlamına gelmez.
  if (!remote || !local) return local ?? remote;
  const before = base ?? { appId: 0, followers: [], wishlist: [], notes: [] };
  const appId = pick(before.appId, local.appId, remote.appId);
  const notes = byId(mergeList(before.notes, local.notes, remote.notes));
  // Sayılar oyuna aittir; iki farklı oyunun günleri birbirine karıştırılmaz.
  if (local.appId !== remote.appId) return { ...(appId === local.appId ? local : remote), notes };
  return {
    appId,
    followers: byId(mergeList(before.followers, local.followers, remote.followers)),
    wishlist: byId(mergeList(before.wishlist, local.wishlist, remote.wishlist)),
    notes,
  };
};

/** base: son ortak hali, local: bu cihaz, remote: bulut. */
export const mergeDocs = (base: TeamDoc, local: TeamDoc, remote: TeamDoc): TeamDoc => ({
  teamName: pick(base.teamName, local.teamName, remote.teamName),
  myGameTitle: pick(base.myGameTitle, local.myGameTitle, remote.myGameTitle),
  targetDate: pick(base.targetDate, local.targetDate, remote.targetDate),
  competitors: mergeList(base.competitors, local.competitors, remote.competitors),
  checklist: mergeList(base.checklist, local.checklist, remote.checklist),
  teamMembers: mergeList(base.teamMembers, local.teamMembers, remote.teamMembers),
  ourGame: mergeOurGame(base.ourGame, local.ourGame, remote.ourGame),
});
