import type { FollowerDay, GameReleaseStatus } from '../types';
import { getSupabase } from './supabase';

export interface SteamGame {
  appId: number;
  title: string;
  developer: string;
  headerImage: string;
  tags: number[];
  releaseStatus: GameReleaseStatus;
  releaseDate: string;
  releaseWindow?: string;
  followers: number | null;
  /** Şu an oynayanlar; çıkmamış oyunda null */
  players: number | null;
  reviews: { count: number; positive: number } | null;
}

export class GameNotFound extends Error {}

export const fetchSteamGame = async (appId: number): Promise<SteamGame> => {
  const response = await fetch(`/api/steam-game?id=${appId}`);
  if (response.status === 404) throw new GameNotFound();
  if (!response.ok) throw new Error(String(response.status));
  const data = await response.json();
  if (data.appId !== appId) throw new Error('Beklenmeyen cevap');
  return data;
};

/**
 * Oyunu sunucunun günlük kaydına alır ve biriken sayıları getirir.
 * supabase/takipci-kaydi.sql çalıştırılmadıysa ya da buluta ulaşılamıyorsa null döner.
 */
export const followGame = async (appId: number): Promise<FollowerDay[] | null> => {
  const { data, error } = await getSupabase().rpc('follow_game', { p_app_id: appId });
  if (error || !Array.isArray(data)) return null;
  return data.map((row: { day: string; followers: number }) => ({ id: row.day, count: row.followers }));
};
