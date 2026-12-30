import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppUser, CloudSyncStatus, OnlineUserPresence, TeamDoc, TeamMember, TeamWorkspace } from '../types';
import { initialTeamMembers } from '../data/teamMembers';
import { getSupabase } from '../lib/supabase';
import { teamCloud, type CloudTeamInfo } from '../lib/teamCloud';
import { deepEqual } from '../lib/teamMerge';
import { hasUnsyncedEdits, syncTeam } from '../lib/teamSync';
import {
  backupDoc, createSeedTeam, docFromTeam, isDate, isDocKey, loadActiveId, loadBase, loadDoc, loadTeams,
  newTeamId, normalizeDoc, removeLegacyPasswords, removeTeamData, saveActiveId, saveBase, saveDoc, saveTeams,
} from '../lib/teamStore';

type Update<T> = T | ((prev: T) => T);
export interface ActionResult {
  success: boolean;
  message: string;
}
interface TeamInput {
  teamName: string;
  gameTitle: string;
  targetDate: string;
}

const PAUSED_KEY = 'cloud_sync_paused';
const SAVE_DELAY = 500;
const RETRY_DELAY = 20_000;
const OFFLINE_MESSAGE = 'Buluta ulaşılamıyor. Değişiklikleriniz bu cihazda duruyor, bağlantı gelince gönderilecek.';

const applyUpdate = <T,>(update: Update<T>, prev: T): T =>
  typeof update === 'function' ? (update as (value: T) => T)(prev) : update;

const readDoc = (team: TeamWorkspace): TeamDoc => normalizeDoc(loadDoc(team.id), docFromTeam(team));

const withCloudInfo = (info: CloudTeamInfo): TeamWorkspace => ({
  id: info.id, teamName: info.teamName, gameTitle: info.gameTitle, targetDate: info.targetDate,
  inviteCode: info.inviteCode, ownerId: info.ownerId, createdAt: info.createdAt, updatedAt: info.updatedAt, cloud: true,
});

const toMember = (user: AppUser): TeamMember => ({
  id: user.id, name: user.name, role: user.role, avatarColor: user.avatarColor,
  joinedAt: new Date().toISOString().slice(0, 10),
});

/** Örnek üyeleri çıkarır, giriş yapan kişiyi listeye ekler. */
const withSelf = (doc: TeamDoc, user: AppUser): TeamDoc => {
  const real = doc.teamMembers.filter((member) => !initialTeamMembers.some((sample) => deepEqual(sample, member)));
  const teamMembers = real.some((member) => member.id === user.id) ? real : [...real, toMember(user)];
  return deepEqual(teamMembers, doc.teamMembers) ? doc : { ...doc, teamMembers };
};

const loadInitial = (): { teams: TeamWorkspace[]; activeId: string; doc: TeamDoc } => {
  removeLegacyPasswords();
  let teams = loadTeams();
  if (teams.length === 0) {
    teams = [createSeedTeam()];
    saveTeams(teams);
  }
  const active = teams.find((team) => team.id === loadActiveId()) ?? teams[0];
  saveActiveId(active.id);
  return { teams, activeId: active.id, doc: readDoc(active) };
};

export const useTeamWorkspace = (user: AppUser | null) => {
  const [initial] = useState(loadInitial);
  const [teams, setTeams] = useState(initial.teams);
  const [activeTeamId, setActiveTeamId] = useState(initial.activeId);
  const [doc, setDoc] = useState(initial.doc);
  const [isPaused, setIsPaused] = useState(() => localStorage.getItem(PAUSED_KEY) === 'true');
  const [status, setStatus] = useState<CloudSyncStatus>('connecting');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUserPresence[]>([]);

  // Güncel değerler: bulut işlemleri beklerken yapılan düzenlemeler kaybolmasın.
  const teamsRef = useRef(initial.teams);
  const activeIdRef = useRef(initial.activeId);
  const docRef = useRef(initial.doc);
  const userRef = useRef<AppUser | null>(null);
  const runningRef = useRef<Promise<void> | null>(null);
  const rerunRef = useRef(false);
  // Oturum değişince artar; önceki oturumdan geç gelen yanıtlar yok sayılır.
  const epochRef = useRef(0);
  // Bu oturumda kaldırılan ekipler; geç gelen yanıt onları geri getiremez.
  const removedRef = useRef(new Set<string>());
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const cloudOn = !!user && !isPaused;

  const putTeams = useCallback((next: TeamWorkspace[]) => {
    teamsRef.current = next;
    saveTeams(next);
    setTeams(next);
  }, []);

  const showDoc = useCallback((next: TeamDoc) => {
    docRef.current = next;
    setDoc(next);
  }, []);

  const activate = useCallback((team: TeamWorkspace) => {
    activeIdRef.current = team.id;
    saveActiveId(team.id);
    setActiveTeamId(team.id);
    showDoc(readDoc(team));
  }, [showDoc]);

  /** Aynı kimlikli yerel kaydı, buluttaki ekibi ezmesin diye ayrı bir kopya olarak saklar. */
  const keepLocalCopy = useCallback((id: string): TeamWorkspace[] => {
    const local = teamsRef.current.find((team) => team.id === id && !team.cloud && !team.seed);
    if (!local || !loadDoc(id)) return [];
    const doc = readDoc(local);
    const copy: TeamWorkspace = {
      ...local, id: newTeamId(), teamName: `${doc.teamName} (bu cihazdaki eski kopya)`.slice(0, 120),
      inviteCode: '', pendingUpload: undefined,
    };
    saveDoc(copy.id, { ...doc, teamName: copy.teamName });
    removeTeamData(id);
    return [copy];
  }, []);

  /** Bulut listesini yerel listeyle birleştirir; silinen ekip geri gelmez. */
  const reconcile = useCallback((allRows: CloudTeamInfo[], known: Set<string>) => {
    const removed = removedRef.current;
    const rows = allRows.filter((row) => !removed.has(row.id));
    const copies = rows.flatMap((row) => keepLocalCopy(row.id));
    const current = teamsRef.current;
    const rowIds = new Set(rows.map((row) => row.id));
    const gone = current.filter((team) => team.cloud && known.has(team.id) && !rowIds.has(team.id) && !removed.has(team.id));
    for (const team of gone) {
      if (hasUnsyncedEdits(team.id)) backupDoc(team.id);
      removeTeamData(team.id);
    }
    const localOnly = current.filter((team) => (!team.cloud || !known.has(team.id) || removed.has(team.id)) && !rowIds.has(team.id) && !(team.seed && rows.length > 0));
    let next = [...rows.map(withCloudInfo), ...localOnly, ...copies];
    if (next.length === 0) next = [createSeedTeam()];
    putTeams(next);

    if (!next.some((team) => team.id === activeIdRef.current)) {
      const lost = gone.find((team) => team.id === activeIdRef.current);
      if (lost) setNotice(`"${lost.teamName}" ekibi silinmiş ya da ekipten çıkarılmışsınız. Başka bir ekip açıldı.`);
      activate(next[0]);
    }
  }, [activate, keepLocalCopy, putTeams]);

  const syncOnce = useCallback(async () => {
    const epoch = epochRef.current;
    const isCurrent = () => epoch === epochRef.current && !!userRef.current;
    // 1) Bulutta henüz kurulmamış ekipleri oluştur.
    for (const team of teamsRef.current.filter((item) => item.pendingUpload)) {
      const owner = userRef.current;
      if (!owner || !isCurrent()) return;
      if (removedRef.current.has(team.id)) continue;
      const ready = withSelf(readDoc(team), owner);
      saveDoc(team.id, ready);
      if (team.id === activeIdRef.current) showDoc(ready);
      try {
        const saved = await teamCloud.create(team.id, ready);
        if (!isCurrent()) return;
        if (removedRef.current.has(team.id)) {
          await teamCloud.remove(team.id); // yüklenirken silindi
          continue;
        }
        saveBase(team.id, { version: saved.version, doc: saved.doc });
        putTeams(teamsRef.current.map((item) => (item.id === team.id ? withCloudInfo(saved) : item)));
      } catch (error) {
        if (!isCurrent()) return;
        if (!(error as Error).message.includes('TEAM_EXISTS')) throw error;
        putTeams(teamsRef.current.map((item) => (item.id === team.id ? { ...item, pendingUpload: false } : item)));
        setNotice(`"${team.teamName}" bulutta zaten var. Katılmak için ekip arkadaşınızdan davet kodunu isteyin.`);
      }
    }

    // 2) Ekip listesini al, 3) açık ekibi ve gönderilmemiş değişikliği olanları eşitle.
    // Liste istenirken katılınan ekip yanıtta olmayabilir; "silinmiş" sayılmasın diye önceden bilinenler alınır.
    const known = new Set(teamsRef.current.filter((item) => item.cloud).map((item) => item.id));
    const rows = await teamCloud.list();
    if (!isCurrent()) return;
    reconcile(rows, known);
    for (const team of teamsRef.current.filter((item) => item.cloud)) {
      const isActive = team.id === activeIdRef.current;
      if (!isActive && !(loadDoc(team.id) && hasUnsyncedEdits(team.id))) continue;
      await syncTeam(teamCloud, team.id, (next) => {
        if (team.id === activeIdRef.current) showDoc(next);
      }, () => isCurrent() && !removedRef.current.has(team.id));
      if (!isCurrent()) return;
    }
  }, [putTeams, reconcile, showDoc]);

  const scheduleRef = useRef<(delay: number) => void>(() => undefined);

  /** Aynı anda tek eşitleme çalışır; arada gelen istek bitince tekrarlanır. */
  const refresh = useCallback((): Promise<void> => {
    if (!userRef.current) return Promise.resolve();
    if (runningRef.current) {
      rerunRef.current = true;
      return runningRef.current;
    }
    const run = async () => {
      setStatus((prev) => (prev === 'synced' ? 'syncing' : 'connecting'));
      try {
        do {
          rerunRef.current = false;
          await syncOnce();
        } while (rerunRef.current && userRef.current);
        if (!userRef.current) return;
        setStatus('synced');
        setErrorMessage(null);
        setLastSyncedAt(new Date().toLocaleTimeString('tr-TR'));
      } catch (error) {
        console.error('Bulut eşitleme hatası:', error);
        setStatus('error');
        setErrorMessage(OFFLINE_MESSAGE);
        scheduleRef.current(RETRY_DELAY);
      } finally {
        runningRef.current = null;
      }
    };
    runningRef.current = run();
    return runningRef.current;
  }, [syncOnce]);

  const schedule = useCallback((delay: number) => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => void refresh(), delay);
  }, [refresh]);

  useEffect(() => {
    scheduleRef.current = schedule;
  }, [schedule]);

  /** Belirli bir ekibi düzenler: önce bu cihaza, sonra buluta. */
  const editTeam = useCallback((id: string, change: (prev: TeamDoc) => TeamDoc) => {
    const target = teamsRef.current.find((team) => team.id === id);
    // Buluttan henüz inmemiş ekip düzenlenemez; yoksa örnek veriler gerçek kaydı ezerdi.
    if (!target || (target.cloud && !loadBase(id))) return;
    const isActive = id === activeIdRef.current;
    const prev = isActive ? docRef.current : readDoc(target);
    const next = normalizeDoc(change(prev), prev);
    if (deepEqual(prev, next)) return;
    saveDoc(id, next);
    if (isActive) showDoc(next);
    putTeams(teamsRef.current.map((team) => {
      if (team.id !== id) return team;
      const { seed, ...rest } = team;
      return {
        ...rest, teamName: next.teamName, gameTitle: next.myGameTitle, targetDate: next.targetDate,
        updatedAt: new Date().toISOString(),
        // Giriş yapmış kişinin ilk ekibi, düzenlenince kendiliğinden buluta gider.
        pendingUpload: rest.pendingUpload || (seed && !!userRef.current) || undefined,
      };
    }));
    if (userRef.current) schedule(SAVE_DELAY);
  }, [putTeams, schedule, showDoc]);

  const editDoc = useCallback(
    (change: (prev: TeamDoc) => TeamDoc) => editTeam(activeIdRef.current, change),
    [editTeam]
  );

  // Oturum açılınca, bağlantı gelince ve sekmeye dönünce eşitle.
  useEffect(() => {
    userRef.current = cloudOn ? user : null;
    if (!cloudOn) return;
    schedule(0);
    const onVisible = () => {
      if (document.visibilityState === 'visible') schedule(0);
    };
    const onOnline = () => schedule(0);
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      userRef.current = null;
      epochRef.current += 1;
      clearTimeout(timerRef.current);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [cloudOn, schedule, user]);

  // Aynı tarayıcıdaki başka sekmenin kaydını al.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      const stored = loadTeams();
      if (stored.length === 0) return;
      teamsRef.current = stored;
      setTeams(stored);
      const active = stored.find((team) => team.id === activeIdRef.current);
      if (!active) activate(stored[0]);
      else if (isDocKey(event.key, active.id)) showDoc(readDoc(active));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [activate, showDoc]);

  // Ekip arkadaşı kaydedince haber al.
  useEffect(() => {
    if (!cloudOn) return;
    const supabase = getSupabase();
    const channel = supabase
      .channel('ekip-degisiklikleri')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teams' }, (payload) => {
        const row = payload.new as { id?: string; version?: number };
        // Kendi kaydımızın yankısıysa yeniden eşitlemeye gerek yok.
        if (row.id && loadBase(row.id)?.version === row.version) return;
        schedule(150);
      })
      .subscribe((state) => {
        if (state === 'SUBSCRIBED') schedule(0);
      });
    return () => void supabase.removeChannel(channel);
  }, [cloudOn, schedule]);

  const activeTeam = useMemo(
    () => teams.find((team) => team.id === activeTeamId) ?? teams[0],
    [activeTeamId, teams]
  );

  // Şu an kim çevrim içi (yalnızca aynı ekibin üyeleri görebilir)
  const presenceTeamId = cloudOn && activeTeam.cloud ? activeTeam.id : null;
  useEffect(() => {
    if (!presenceTeamId || !user) return;
    const supabase = getSupabase();
    const sessionId = crypto.randomUUID();
    const channel = supabase.channel(`ekip:${presenceTeamId}`, {
      config: { private: true, presence: { key: sessionId } },
    });
    channel
      .on('presence', { event: 'sync' }, () => {
        const people = new Map<string, OnlineUserPresence>();
        for (const entry of Object.values(channel.presenceState<OnlineUserPresence>()).flat()) {
          people.set(entry.id, { ...entry, isMe: entry.id === user.id });
        }
        setOnlineUsers([...people.values()]);
      })
      .subscribe((state) => {
        if (state !== 'SUBSCRIBED') return;
        void channel.track({ sessionId, id: user.id, name: user.name, role: user.role, avatarColor: user.avatarColor });
      });
    return () => {
      setOnlineUsers([]);
      void supabase.removeChannel(channel);
    };
  }, [presenceTeamId, user]);

  const switchTeam = useCallback((id: string) => {
    const team = teamsRef.current.find((item) => item.id === id);
    if (!team || id === activeIdRef.current) return;
    activate(team);
    if (userRef.current) schedule(0);
  }, [activate, schedule]);

  const createTeam = useCallback(async (input: TeamInput) => {
    const now = new Date().toISOString();
    const team: TeamWorkspace = {
      id: newTeamId(), teamName: input.teamName, gameTitle: input.gameTitle,
      targetDate: isDate(input.targetDate) ? input.targetDate : docRef.current.targetDate,
      inviteCode: '', createdAt: now, updatedAt: now, pendingUpload: !!user || undefined,
    };
    saveDoc(team.id, docFromTeam(team));
    putTeams([...teamsRef.current.filter((item) => !item.seed), team]);
    activate(team);
    await refresh();
  }, [activate, putTeams, refresh, user]);

  const joinTeam = useCallback(async (code: string): Promise<ActionResult> => {
    if (!userRef.current || !user) {
      return { success: false, message: 'Koda katılmak için önce giriş yapın.' };
    }
    try {
      const joined = await teamCloud.join(code);
      removedRef.current.delete(joined.id);
      const copies = keepLocalCopy(joined.id);
      const others = teamsRef.current.filter((team) => team.id !== joined.id && !team.seed);
      const team = withCloudInfo(joined);
      if (!loadBase(team.id)) {
        saveDoc(team.id, joined.doc);
        saveBase(team.id, { version: joined.version, doc: joined.doc });
      }
      putTeams([...others, team, ...copies]);
      activate(team);
      await refresh();
      editTeam(joined.id, (prev) => withSelf(prev, user));
      return { success: true, message: `"${joined.teamName}" (${joined.gameTitle}) ekibine katıldınız.` };
    } catch (error) {
      const notFound = (error as Error).message.includes('CODE_NOT_FOUND');
      return {
        success: false,
        message: notFound ? 'Bu koda sahip bir ekip bulunamadı. Kodu kontrol edip tekrar deneyin.' : 'Buluta ulaşılamadı. Birazdan tekrar deneyin.',
      };
    }
  }, [activate, editTeam, keepLocalCopy, putTeams, refresh, user]);

  /** Yalnızca bu cihazda duran ekibi buluta gönderir. */
  const uploadTeam = useCallback(async (id: string) => {
    const team = teamsRef.current.find((item) => item.id === id);
    if (!team || team.cloud || !user) return;
    putTeams(teamsRef.current.map((item) => (item.id === id ? { ...item, seed: undefined, pendingUpload: true } : item)));
    await refresh();
  }, [putTeams, refresh, user]);

  /** Kurucu ekibi siler, diğer üyeler ekipten ayrılır; buluta gitmemiş ekip yalnızca buradan kalkar. */
  const removeTeam = useCallback(async (id: string): Promise<ActionResult> => {
    const team = teamsRef.current.find((item) => item.id === id);
    if (!team) return { success: false, message: 'Ekip bulunamadı.' };
    if (team.cloud && !userRef.current) {
      return { success: false, message: 'Bu işlem için bulut bağlantısı gerekiyor.' };
    }
    removedRef.current.add(id);
    if (team.cloud && userRef.current) {
      try {
        if (team.ownerId === userRef.current.id) await teamCloud.remove(id);
        else await teamCloud.leave(id, userRef.current.id);
      } catch {
        removedRef.current.delete(id);
        return { success: false, message: 'Buluta ulaşılamadı, ekip silinmedi. Birazdan tekrar deneyin.' };
      }
    }
    removeTeamData(id);
    const rest = teamsRef.current.filter((item) => item.id !== id);
    const next = rest.length > 0 ? rest : [createSeedTeam()];
    putTeams(next);
    if (activeIdRef.current === id) activate(next[0]);
    if (userRef.current) schedule(0);
    return { success: true, message: `"${team.teamName}" kaldırıldı.` };
  }, [activate, putTeams, schedule]);

  /** Hesabı olan üyeyi çıkarmak erişimini de kapatır ve davet kodunu yeniler. */
  const removeMember = useCallback(async (memberId: string): Promise<ActionResult> => {
    const team = teamsRef.current.find((item) => item.id === activeIdRef.current);
    const hasAccount = /^[0-9a-f-]{36}$/.test(memberId);
    if (team?.cloud && hasAccount) {
      if (!userRef.current || team.ownerId !== userRef.current.id) {
        return { success: false, message: 'Hesabı olan üyeleri yalnızca ekibi kuran kişi çıkarabilir.' };
      }
      try {
        const saved = await teamCloud.removeMember(team.id, memberId);
        putTeams(teamsRef.current.map((item) => (item.id === saved.id ? withCloudInfo(saved) : item)));
      } catch {
        return { success: false, message: 'Buluta ulaşılamadı, üye çıkarılmadı. Birazdan tekrar deneyin.' };
      }
    }
    if (team) editTeam(team.id, (prev) => ({ ...prev, teamMembers: prev.teamMembers.filter((member) => member.id !== memberId) }));
    return { success: true, message: hasAccount ? 'Üye çıkarıldı, davet kodu yenilendi.' : 'Üye çıkarıldı.' };
  }, [editTeam, putTeams]);

  /** Çıkıştan önce son kayıtları gönderir. Gönderilemeyen kaldıysa false döner. */
  const flush = useCallback(async (): Promise<boolean> => {
    clearTimeout(timerRef.current);
    await refresh();
    return !teamsRef.current.some(
      (team) => team.pendingUpload || (team.cloud && !!loadDoc(team.id) && hasUnsyncedEdits(team.id))
    );
  }, [refresh]);

  /** Çıkışta bulut ekiplerini bu cihazdan kaldırır; gönderilmemiş olanlar burada kalır. */
  const forgetCloudTeams = useCallback(() => {
    userRef.current = null;
    epochRef.current += 1;
    clearTimeout(timerRef.current);
    const keep: TeamWorkspace[] = [];
    for (const team of teamsRef.current) {
      if (!team.cloud) {
        keep.push({ ...team, pendingUpload: undefined });
        continue;
      }
      if (loadDoc(team.id) && hasUnsyncedEdits(team.id)) backupDoc(team.id);
      removeTeamData(team.id);
    }
    const next = keep.length > 0 ? keep : [createSeedTeam()];
    putTeams(next);
    activate(next.find((team) => team.id === activeIdRef.current) ?? next[0]);
  }, [activate, putTeams]);

  const togglePause = useCallback(() => {
    setIsPaused((prev) => {
      localStorage.setItem(PAUSED_KEY, String(!prev));
      return !prev;
    });
  }, []);

  const setField = useCallback(<K extends keyof TeamDoc>(key: K, update: Update<TeamDoc[K]>) => {
    editDoc((prev) => ({ ...prev, [key]: applyUpdate(update, prev[key]) }));
  }, [editDoc]);

  const setters = useMemo(() => ({
    setMyGameTitle: (value: string) => setField('myGameTitle', value),
    setTargetDate: (value: string) => setField('targetDate', value),
    setCompetitors: (value: Update<TeamDoc['competitors']>) => setField('competitors', value),
    setChecklist: (value: Update<TeamDoc['checklist']>) => setField('checklist', value),
    setTeamMembers: (value: Update<TeamDoc['teamMembers']>) => setField('teamMembers', value),
    setOurGame: (value: Update<TeamDoc['ourGame']>) => setField('ourGame', value),
    saveTeamInfo: async (input: TeamInput) => {
      editDoc((prev) => ({
        ...prev, teamName: input.teamName, myGameTitle: input.gameTitle, targetDate: input.targetDate,
      }));
    },
  }), [editDoc, setField]);

  // Açık ekip bulutta değilse durum "Yerel" görünür; "Kayıtlı" yalnızca gerçekten eşitlenince.
  const isShared = cloudOn && (!!activeTeam.cloud || !!activeTeam.pendingUpload);

  // Ekip bu cihaza ilk kez iniyor; inene kadar örnek veri gösterilmez.
  const isLoadingTeam = !!activeTeam.cloud && !loadBase(activeTeam.id);

  return {
    isLoadingTeam, teams, activeTeam, doc, onlineUsers, notice, isPaused, lastSyncedAt, errorMessage,
    syncStatus: isShared ? status : ('local' as CloudSyncStatus),
    dismissNotice: () => setNotice(null),
    switchTeam, createTeam, joinTeam, uploadTeam, removeTeam, removeMember,
    refresh, flush, forgetCloudTeams, togglePause, ...setters,
  };
};
