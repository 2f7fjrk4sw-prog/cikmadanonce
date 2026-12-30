import type { TeamDoc, TeamMember, TeamWorkspace } from '../types';
import { initialCompetitors, refreshCompetitors } from '../data/competitors';
import { initialChecklist, refreshChecklist } from '../data/launchChecklist';
import { initialTeamMembers } from '../data/teamMembers';
import { normalizeOurGame } from './ourGame';

// Yerel kayıt katmanı. Panel her zaman önce buraya yazar, bulut sonra gelir.
const TEAMS_KEY = 'radar_teams_directory_v1';
const ACTIVE_KEY = 'radar_active_team_id';
const docKey = (id: string): string => `radar_team_state_${id}`;
const baseKey = (id: string): string => `radar_team_base_${id}`;
const backupKey = (id: string): string => `radar_team_backup_${id}`;

export type StoredDoc = TeamDoc & { updatedAt?: string };
export interface StoredBase {
  version: number;
  doc: TeamDoc;
}

const read = <T>(key: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
};
const write = (key: string, value: unknown): void => localStorage.setItem(key, JSON.stringify(value));

export const isDate = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

export const defaultTargetDate = (): string => {
  const date = new Date();
  date.setDate(date.getDate() + 90);
  return date.toISOString().slice(0, 10);
};

const text = (value: unknown, fallback: string, max: number): string =>
  (typeof value === 'string' && value.trim() ? value : fallback).slice(0, max);

const list = <T extends { id: string }>(value: unknown, fallback: T[]): T[] =>
  Array.isArray(value) ? (value as T[]).filter((item) => typeof item?.id === 'string') : fallback;

/** Eksik ya da bozuk alanları fallback ile tamamlar; eski kayıtlardaki şifre alanını atar. */
export const normalizeDoc = (value: Partial<TeamDoc> | null | undefined, fallback: TeamDoc): TeamDoc => ({
  teamName: text(value?.teamName, fallback.teamName, 120),
  myGameTitle: text(value?.myGameTitle, fallback.myGameTitle, 160),
  targetDate: isDate(value?.targetDate) ? value.targetDate : fallback.targetDate,
  competitors: refreshCompetitors(list(value?.competitors, fallback.competitors)),
  checklist: refreshChecklist(list(value?.checklist, fallback.checklist)),
  teamMembers: list<TeamMember & { passcode?: string }>(value?.teamMembers, fallback.teamMembers).map(
    ({ passcode: _passcode, ...member }) => member
  ),
  ourGame: normalizeOurGame(value?.ourGame) ?? fallback.ourGame,
});

export const docFromTeam = (team?: Partial<TeamWorkspace>): TeamDoc => ({
  teamName: team?.teamName || 'Ekibim',
  myGameTitle: team?.gameTitle || 'Oyunumuz',
  targetDate: isDate(team?.targetDate) ? team.targetDate : defaultTargetDate(),
  competitors: initialCompetitors,
  checklist: initialChecklist,
  teamMembers: initialTeamMembers,
});

export const newTeamId = (): string => `team_${crypto.randomUUID()}`;

export const loadTeams = (): TeamWorkspace[] => {
  const teams = read<TeamWorkspace[]>(TEAMS_KEY);
  return Array.isArray(teams) ? teams.filter((team) => team?.id) : [];
};
export const saveTeams = (teams: TeamWorkspace[]): void => write(TEAMS_KEY, teams);

export const loadActiveId = (): string | null => localStorage.getItem(ACTIVE_KEY);
export const saveActiveId = (id: string): void => localStorage.setItem(ACTIVE_KEY, id);

export const loadDoc = (id: string): StoredDoc | null => {
  const raw = read<StoredDoc>(docKey(id));
  if (!raw) return null;
  return { ...normalizeDoc(raw, docFromTeam()), updatedAt: raw.updatedAt };
};
export const saveDoc = (id: string, doc: TeamDoc): void => {
  const { teamName, myGameTitle, targetDate, competitors, checklist, teamMembers, ourGame } = doc;
  write(docKey(id), {
    teamName, myGameTitle, targetDate, competitors, checklist, teamMembers, ourGame,
    updatedAt: new Date().toISOString(),
  });
};
export const isDocKey = (key: string | null, id: string): boolean => key === docKey(id);

export const loadBase = (id: string): StoredBase | null => read<StoredBase>(baseKey(id));
export const saveBase = (id: string, base: StoredBase): void => write(baseKey(id), base);

/** Üzerine yazılmak ya da kaldırılmak üzere olan kaydı bu cihazda saklar. */
export const backupDoc = (id: string): void => {
  const raw = localStorage.getItem(docKey(id));
  if (raw) localStorage.setItem(backupKey(id), raw);
};
export const removeTeamData = (id: string): void => {
  localStorage.removeItem(docKey(id));
  localStorage.removeItem(baseKey(id));
};

export const createSeedTeam = (): TeamWorkspace => {
  const now = new Date().toISOString();
  return {
    id: newTeamId(),
    teamName: 'Ekibim',
    gameTitle: 'Oyunumuz',
    targetDate: defaultTargetDate(),
    inviteCode: '',
    createdAt: now,
    updatedAt: now,
    seed: true,
  };
};

/** Eski sürüm, kullanıcı şifrelerini bu anahtarlarda düz metin olarak saklıyordu. */
export const removeLegacyPasswords = (): void => {
  localStorage.removeItem('game_registered_users');
  localStorage.removeItem('radar_active_user');
  sessionStorage.removeItem('radar_active_user');
};
