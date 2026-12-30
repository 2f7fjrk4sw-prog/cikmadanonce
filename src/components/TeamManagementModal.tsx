import React, { useState } from 'react';
import type { AppUser, OnlineUserPresence, TeamMember, TeamWorkspace } from '../types';
import { formatDay } from '../lib/dates';
import { localToday } from '../lib/steamCalendar';
import { defaultTargetDate } from '../lib/teamStore';
import { CopyButton } from './CopyButton';
import { Modal } from './Modal';

interface TeamManagementModalProps {
  onClose: () => void;
  teams: TeamWorkspace[];
  activeTeam: TeamWorkspace;
  /** Giriş yapan kullanıcı; hesapsız kullanımda null */
  user: AppUser | null;
  isLoadingTeam: boolean;
  onSwitchTeam: (teamId: string) => void;
  onCreateTeam: (data: { teamName: string; gameTitle: string; targetDate: string }) => Promise<void>;
  onUpdateActiveTeam: (data: { teamName: string; gameTitle: string; targetDate: string }) => Promise<void>;
  onDeleteTeam: (teamId: string) => Promise<{ success: boolean; message: string }>;
  onUploadTeam: (teamId: string) => Promise<void>;
  onJoinTeamByCode: (code: string) => Promise<{ success: boolean; message: string }>;
  teamMembers: TeamMember[];
  setTeamMembers: React.Dispatch<React.SetStateAction<TeamMember[]>>;
  onRemoveMember: (memberId: string) => Promise<{ success: boolean; message: string }>;
  currentMemberId: string;
  setCurrentMemberId: (id: string) => void;
  onlineUsers?: OnlineUserPresence[];
}

// Renk ekranda kullanılmıyor, ama ekip verisinde zorunlu.
const DEFAULT_COLOR = '#767676';

export const TeamManagementModal: React.FC<TeamManagementModalProps> = ({
  onClose,
  teams,
  activeTeam,
  user,
  isLoadingTeam,
  onSwitchTeam,
  onCreateTeam,
  onUpdateActiveTeam,
  onDeleteTeam,
  onUploadTeam,
  onJoinTeamByCode,
  teamMembers,
  setTeamMembers,
  onRemoveMember,
  currentMemberId,
  setCurrentMemberId,
  onlineUsers = [],
}) => {
  const [teamNameDraft, setTeamNameDraft] = useState<string | null>(null);
  const [gameTitleDraft, setGameTitleDraft] = useState<string | null>(null);
  const teamName = teamNameDraft ?? activeTeam.teamName;
  const gameTitle = gameTitleDraft ?? activeTeam.gameTitle;
  const [isSaved, setIsSaved] = useState(false);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newGameTitle, setNewGameTitle] = useState('');
  // Açık ekibin hedefi geçmişte kaldıysa yeni ekibe taşınmaz.
  const [today] = useState(localToday);
  const startDate = activeTeam.targetDate >= today ? activeTeam.targetDate : defaultTargetDate();
  const [newTargetDate, setNewTargetDate] = useState(startDate);
  const [isCreating, setIsCreating] = useState(false);

  const [joinCode, setJoinCode] = useState('');
  const [joinResult, setJoinResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const [showAddMember, setShowAddMember] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState('');

  const saveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim() || !gameTitle.trim()) return;
    await onUpdateActiveTeam({
      teamName: teamName.trim(),
      gameTitle: gameTitle.trim(),
      targetDate: activeTeam.targetDate,
    });
    setTeamNameDraft(null);
    setGameTitleDraft(null);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  const createTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim() || !newGameTitle.trim()) return;
    setIsCreating(true);
    await onCreateTeam({
      teamName: newTeamName.trim(),
      gameTitle: newGameTitle.trim(),
      targetDate: newTargetDate || startDate,
    });
    setIsCreating(false);
    setNewTeamName('');
    setNewGameTitle('');
    setShowCreateForm(false);
  };

  const joinTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    const res = await onJoinTeamByCode(joinCode.trim());
    setJoinResult({ ok: res.success, msg: res.message });
    if (res.success) {
      setJoinCode('');
      setTimeout(() => setJoinResult(null), 2500);
    }
  };

  const addMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) return;
    setTeamMembers((prev) => [
      ...prev,
      {
        id: `member-${Date.now()}`,
        name: memberName.trim(),
        role: memberRole.trim(),
        avatarColor: DEFAULT_COLOR,
        joinedAt: new Date().toISOString().split('T')[0],
      },
    ]);
    setMemberName('');
    setMemberRole('');
    setShowAddMember(false);
  };

  const selectMember = (id: string) => {
    setCurrentMemberId(id);
    localStorage.setItem('current_team_member_id', id);
  };

  const removeMember = async (id: string) => {
    const rest = teamMembers.filter((m) => m.id !== id);
    const res = await onRemoveMember(id);
    if (!res.success) {
      alert(res.message);
      return;
    }
    if (currentMemberId === id && rest.length > 0) selectMember(rest[0].id);
  };

  const removeTeam = async (team: TeamWorkspace) => {
    const isOwner = team.ownerId === user?.id;
    const question = !team.cloud
      ? `"${team.teamName}" yalnızca bu cihazda kayıtlı. Silinirse geri getirilemez. Silinsin mi?`
      : isOwner
        ? `"${team.teamName}" bütün üyeler için kalıcı olarak silinecek. Emin misiniz?`
        : `"${team.teamName}" ekibinden ayrılmak istediğinize emin misiniz? Ekip diğer üyelerde kalır.`;
    if (!window.confirm(question)) return;
    const res = await onDeleteTeam(team.id);
    if (!res.success) alert(res.message);
  };

  // Hesabı olan üyeleri yalnızca kurucu çıkarabilir; kimse kendini buradan çıkaramaz.
  const canRemoveMember = (memberId: string): boolean => {
    if (teamMembers.length <= 1) return false;
    if (!user) return true;
    if (memberId === user.id) return false;
    const hasAccount = /^[0-9a-f-]{36}$/.test(memberId);
    return !hasAccount || activeTeam.ownerId === user.id;
  };

  const inviteText = `${activeTeam.teamName} ekibine katıl (Çıkmadan Önce)\nOyun: ${activeTeam.gameTitle}\nEkip kodu: ${activeTeam.inviteCode}\n${window.location.origin}/`;

  return (
    <Modal title="Ekip" onClose={onClose} className="team-modal">
      <form onSubmit={saveTeam} className="form">
        <div className="form-row">
          <label>
            Ekip adı
            <input
              id="team-name-input"
              type="text"
              required
              value={teamName}
              onChange={(e) => setTeamNameDraft(e.target.value)}
            />
          </label>
          <label>
            Oyunun adı
            <input
              id="game-title-input"
              type="text"
              required
              value={gameTitle}
              onChange={(e) => setGameTitleDraft(e.target.value)}
            />
          </label>
        </div>
        <div className="form-end">
          <button type="submit" className="btn main" disabled={isLoadingTeam}>
            Adları kaydet
          </button>
          {isSaved && <span role="status">Kaydedildi</span>}
        </div>
      </form>

      <section>
        <h3>Üyeler</h3>
        <ul className="rows">
          {teamMembers.map((member) => {
            const isCurrent = member.id === currentMemberId;
            const isOnline = onlineUsers.some((u) => u.id === member.id);
            return (
              <li key={member.id} className="member-row">
                <div>
                  <strong>{member.name}</strong>
                  <span className="mute">
                    {[isCurrent && 'siz', isOnline && !isCurrent && 'çevrim içi', member.role, member.emailOrDiscord]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </div>
                <div className="row-actions">
                  {!user && !isCurrent && (
                    <button type="button" className="link" onClick={() => selectMember(member.id)}>
                      Bu benim
                    </button>
                  )}
                  {canRemoveMember(member.id) && (
                    <button type="button" className="link remove" onClick={() => void removeMember(member.id)}>
                      Çıkar
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {activeTeam.inviteCode ? (
          <p>
            Davet kodu: <strong>{activeTeam.inviteCode}</strong>{' '}
            <CopyButton className="link" text={inviteText} label="Daveti kopyala" />
            <br />
            <span className="mute">Kodu bilen herkes ekibe katılabilir.</span>
          </p>
        ) : (
          <p className="mute">Davet kodu, ekip buluta yüklenince oluşur.</p>
        )}
        {showAddMember ? (
          <form onSubmit={addMember} className="form">
            <div className="form-row">
              <label>
                Ad
                <input type="text" required autoFocus value={memberName} onChange={(e) => setMemberName(e.target.value)} />
              </label>
              <label>
                Görev
                <input type="text" value={memberRole} onChange={(e) => setMemberRole(e.target.value)} />
              </label>
            </div>
            <div className="form-end">
              <button type="submit" className="btn">Üyeyi ekle</button>
              <button type="button" className="link" onClick={() => setShowAddMember(false)}>Vazgeç</button>
            </div>
          </form>
        ) : (
          <button type="button" className="link" onClick={() => setShowAddMember(true)}>
            Hesabı olmayan üye ekle
          </button>
        )}
      </section>

      <section>
        <h3>Ekipleriniz</h3>
        <ul className="rows">
          {teams.map((team) => {
            const isActive = team.id === activeTeam.id;
            return (
              <li key={team.id} className="team-row">
                <div>
                  <strong>{team.teamName}</strong>
                  <span className="mute">
                    {[isActive && 'açık', team.gameTitle, formatDay(team.targetDate), !team.cloud && 'yalnızca bu cihazda']
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </div>
                <div className="row-actions">
                  {user && !team.cloud && !team.pendingUpload && (
                    <button type="button" className="link" onClick={() => void onUploadTeam(team.id)}>
                      Buluta yükle
                    </button>
                  )}
                  {!isActive && (
                    <button type="button" className="link" onClick={() => onSwitchTeam(team.id)}>
                      Bu ekibe geç
                    </button>
                  )}
                  {teams.length > 1 && (
                    <button type="button" className="link remove" onClick={() => void removeTeam(team)}>
                      {team.cloud && team.ownerId !== user?.id ? 'Ayrıl' : 'Sil'}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {showCreateForm ? (
          <form onSubmit={createTeam} className="form">
            <div className="form-row">
              <label>
                Yeni ekibin adı
                <input
                  id="new-team-name"
                  type="text"
                  required
                  autoFocus
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                />
              </label>
              <label>
                Oyunun adı
                <input
                  id="new-game-title"
                  type="text"
                  required
                  value={newGameTitle}
                  onChange={(e) => setNewGameTitle(e.target.value)}
                />
              </label>
              <label>
                Hedef çıkış
                <input
                  type="date"
                  min={today}
                  value={newTargetDate}
                  onChange={(e) => setNewTargetDate(e.target.value)}
                />
              </label>
            </div>
            <div className="form-end">
              <button type="submit" className="btn main" disabled={isCreating}>
                {isCreating ? 'Kaydediliyor' : 'Ekibi oluştur'}
              </button>
              <button type="button" className="link" onClick={() => setShowCreateForm(false)}>Vazgeç</button>
            </div>
          </form>
        ) : (
          <button type="button" className="link" onClick={() => setShowCreateForm(true)}>
            Yeni ekip
          </button>
        )}

        <form onSubmit={joinTeam} className="join-form">
          <label htmlFor="join-code-input">Davet koduyla katılın</label>
          <div>
            <input
              id="join-code-input"
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder="7F3A-91BC-04DE"
            />
            <button type="submit" className="btn">Katıl</button>
          </div>
        </form>
        {joinResult && <p className={joinResult.ok ? '' : 'warn'} role="status">{joinResult.msg}</p>}
      </section>
    </Modal>
  );
};
