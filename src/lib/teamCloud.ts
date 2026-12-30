import type { TeamDoc } from '../types';
import { getSupabase } from './supabase';
import { docFromTeam, normalizeDoc } from './teamStore';

export interface CloudTeamInfo {
  id: string;
  teamName: string;
  gameTitle: string;
  targetDate: string;
  inviteCode: string;
  ownerId: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface CloudTeam extends CloudTeamInfo {
  version: number;
  doc: TeamDoc;
}

export interface TeamCloudApi {
  list: () => Promise<CloudTeamInfo[]>;
  get: (id: string) => Promise<CloudTeam | null>;
  /** Buluttaki sürüm değişmişse null döner; hiçbir şeyin üzerine yazmaz. */
  update: (id: string, version: number, doc: TeamDoc) => Promise<CloudTeam | null>;
  create: (id: string, doc: TeamDoc) => Promise<CloudTeam>;
  join: (code: string) => Promise<CloudTeam>;
  remove: (id: string) => Promise<void>;
  leave: (id: string, userId: string) => Promise<void>;
  removeMember: (id: string, userId: string) => Promise<CloudTeam>;
}

interface TeamRow {
  id: string;
  team_name: string;
  game_title: string;
  target_date: string;
  invite_code: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  version: number;
  state: Partial<TeamDoc>;
}

const INFO_COLUMNS = 'id,team_name,game_title,target_date,invite_code,created_by,created_at,updated_at';

const toInfo = (row: Omit<TeamRow, 'state' | 'version'>): CloudTeamInfo => ({
  id: row.id,
  teamName: row.team_name,
  gameTitle: row.game_title,
  targetDate: row.target_date,
  inviteCode: row.invite_code,
  ownerId: row.created_by,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toTeam = (row: TeamRow): CloudTeam => {
  const info = toInfo(row);
  const fallback = docFromTeam(info);
  return {
    ...info,
    version: row.version,
    doc: normalizeDoc(
      { ...row.state, teamName: info.teamName, myGameTitle: info.gameTitle, targetDate: info.targetDate },
      fallback
    ),
  };
};

const toState = ({ competitors, checklist, teamMembers, ourGame }: TeamDoc) => ({
  competitors, checklist, teamMembers, ourGame,
});

const fail = (error: { message: string } | null): void => {
  if (error) throw new Error(error.message);
};

export const teamCloud: TeamCloudApi = {
  list: async () => {
    const { data, error } = await getSupabase().from('teams').select(INFO_COLUMNS).order('created_at');
    fail(error);
    return (data ?? []).map(toInfo);
  },
  get: async (id) => {
    const { data, error } = await getSupabase().from('teams').select('*').eq('id', id).maybeSingle();
    fail(error);
    return data ? toTeam(data as TeamRow) : null;
  },
  update: async (id, version, doc) => {
    const { data, error } = await getSupabase()
      .from('teams')
      .update({ team_name: doc.teamName, game_title: doc.myGameTitle, target_date: doc.targetDate, state: toState(doc) })
      .eq('id', id)
      .eq('version', version)
      .select()
      .maybeSingle();
    fail(error);
    return data ? toTeam(data as TeamRow) : null;
  },
  create: async (id, doc) => {
    const { data, error } = await getSupabase()
      .rpc('create_team', {
        p_id: id, p_team_name: doc.teamName, p_game_title: doc.myGameTitle, p_target_date: doc.targetDate, p_state: toState(doc),
      })
      .single();
    fail(error);
    return toTeam(data as TeamRow);
  },
  join: async (code) => {
    const { data, error } = await getSupabase().rpc('join_team_by_code', { p_code: code }).single();
    fail(error);
    return toTeam(data as TeamRow);
  },
  remove: async (id) => {
    const { data, error } = await getSupabase().from('teams').delete().eq('id', id).select('id');
    fail(error);
    if (!data?.length) throw new Error('OWNER_ONLY');
  },
  leave: async (id, userId) => {
    const { error } = await getSupabase().from('team_members').delete().eq('team_id', id).eq('user_id', userId);
    fail(error);
  },
  removeMember: async (id, userId) => {
    const { data, error } = await getSupabase()
      .rpc('remove_team_member', { p_team_id: id, p_user_id: userId })
      .single();
    fail(error);
    return toTeam(data as TeamRow);
  },
};
