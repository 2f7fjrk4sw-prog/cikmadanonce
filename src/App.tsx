import { useState } from 'react';
import { marketingChannels } from './data/marketingChannels';
import { pitchTemplates } from './data/pitchTemplates';
import { LAST_LOGIN_KEY, signOut } from './lib/auth';
import { endPasswordRecovery, isPasswordRecovery, landingNotice } from './lib/authLanding';

import { Navbar, type ActiveTab } from './components/Navbar';
import { RadarSection } from './components/RadarSection';
import { OurGameSection } from './components/OurGameSection';
import { PromotionHubSection } from './components/PromotionHubSection';
import { ChecklistSection } from './components/ChecklistSection';
import { GuideSection } from './components/GuideSection';
import { ReportExportSection } from './components/ReportExportSection';
import { AuthGate } from './components/AuthGate';
import { AccountModal } from './components/AccountModal';
import { NewPasswordScreen } from './components/NewPasswordScreen';
import { CloudSyncModal } from './components/CloudSyncModal';
import { TeamManagementModal } from './components/TeamManagementModal';
import { useAuth } from './hooks/useAuth';
import { useOurGame } from './hooks/useOurGame';
import { useSavedView } from './hooks/useSavedView';
import { useTeamWorkspace } from './hooks/useTeamWorkspace';

import './App.css';

const GUEST_KEY = 'radar_guest_mode';
const TABS: readonly ActiveTab[] = ['radar', 'game', 'checklist', 'promo', 'guide', 'report'];

function App() {
  const { user, ready } = useAuth();
  const [isGuest, setIsGuest] = useState(() => localStorage.getItem(GUEST_KEY) === 'true');
  const [activeTab, setActiveTab] = useSavedView('radar_open_tab', TABS);
  const [isCloudModalOpen, setIsCloudModalOpen] = useState(false);
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isRecovering, setIsRecovering] = useState(isPasswordRecovery);
  const [mailNotice, setMailNotice] = useState(landingNotice);
  const [currentMemberId, setCurrentMemberId] = useState(
    () => localStorage.getItem('current_team_member_id') || 'member-lead'
  );

  const workspace = useTeamWorkspace(user);
  const { doc, activeTeam, syncStatus, isLoadingTeam } = workspace;
  // Hangi bölüm açık olursa olsun bugünün takipçi sayısı kaydedilsin diye burada çağrılır.
  const isInside = !!user || isGuest;
  const steam = useOurGame(isInside && !isLoadingTeam ? (doc.ourGame?.appId ?? 0) : 0, !!user, workspace.setOurGame);

  const setGuest = (value: boolean) => {
    localStorage.setItem(GUEST_KEY, String(value));
    setIsGuest(value);
  };

  const handleLogout = async () => {
    if (user) {
      const allSaved = await workspace.flush();
      if (
        !allSaved &&
        !window.confirm(
          'Bazı değişiklikler henüz buluta gönderilemedi. Çıkarsanız ekip arkadaşlarınız bunları göremez. Yine de çıkılsın mı?'
        )
      ) {
        return;
      }
      workspace.forgetCloudTeams();
      await signOut();
    }
    setGuest(false);
  };

  const handleDeleted = async () => {
    workspace.forgetCloudTeams();
    await signOut();
    localStorage.removeItem(LAST_LOGIN_KEY);
    setIsAccountOpen(false);
    setMailNotice('Hesabınız silindi.');
    setGuest(false);
  };

  const endRecovery = () => {
    endPasswordRecovery();
    setIsRecovering(false);
  };

  if (!user && !isGuest) {
    return (
      <AuthGate
        isCheckingSession={!ready}
        notice={mailNotice}
        forgetMailLink={() => {
          setMailNotice(null);
          endRecovery();
        }}
        onContinueAsGuest={() => setGuest(true)}
      />
    );
  }

  if (user && isRecovering) {
    return <NewPasswordScreen email={user.email} onDone={endRecovery} />;
  }

  return (
    <div className="app" data-tab={activeTab}>
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeTeam={activeTeam}
        onlineCount={workspace.onlineUsers.length}
        openTeamModal={() => setIsTeamModalOpen(true)}
        onLogout={() => void handleLogout()}
        isGuest={!user}
        openAccount={user ? () => setIsAccountOpen(true) : undefined}
      />

      <main className="page">
        {mailNotice && (
          <div className="app-notice" role="status">
            <span>{mailNotice}</span>
            <button type="button" className="link" onClick={() => setMailNotice(null)}>
              Tamam
            </button>
          </div>
        )}
        {workspace.notice && (
          <div className="app-notice" role="status">
            <span>{workspace.notice}</span>
            <button type="button" className="link" onClick={workspace.dismissNotice}>
              Tamam
            </button>
          </div>
        )}

        {isLoadingTeam && (
          <div className="app-notice" role="status">
            <span>
              {syncStatus === 'error' || syncStatus === 'local'
                ? `"${activeTeam.teamName}" bu cihaza henüz indirilmedi ve buluta şu an ulaşılamıyor. Bağlantı gelince açılacak.`
                : `"${activeTeam.teamName}" yükleniyor...`}
            </span>
          </div>
        )}

        {!isLoadingTeam && activeTab === 'radar' && (
          <RadarSection
            key={activeTeam.id}
            competitors={doc.competitors}
            setCompetitors={workspace.setCompetitors}
            targetDate={doc.targetDate}
            setTargetDate={workspace.setTargetDate}
            myGameTitle={doc.myGameTitle}
            onOpenTeamModal={() => setIsTeamModalOpen(true)}
          />
        )}

        {!isLoadingTeam && activeTab === 'game' && (
          <OurGameSection
            key={activeTeam.id}
            ourGame={doc.ourGame}
            setOurGame={workspace.setOurGame}
            steam={steam}
            isSignedIn={!!user}
            myGameTitle={doc.myGameTitle}
            setMyGameTitle={workspace.setMyGameTitle}
            targetDate={doc.targetDate}
            setTargetDate={workspace.setTargetDate}
          />
        )}

        {!isLoadingTeam && activeTab === 'checklist' && (
          <ChecklistSection checklist={doc.checklist} setChecklist={workspace.setChecklist} />
        )}

        {!isLoadingTeam && activeTab === 'promo' && (
          <PromotionHubSection
            myGameTitle={doc.myGameTitle}
            teamName={doc.teamName}
            channels={marketingChannels}
            pitchTemplates={pitchTemplates}
          />
        )}

        {!isLoadingTeam && activeTab === 'guide' && <GuideSection targetDate={doc.targetDate} />}

        {!isLoadingTeam && activeTab === 'report' && (
          <ReportExportSection
            teamName={doc.teamName}
            myGameTitle={doc.myGameTitle}
            setMyGameTitle={workspace.setMyGameTitle}
            targetDate={doc.targetDate}
            setTargetDate={workspace.setTargetDate}
            competitors={doc.competitors}
            setCompetitors={workspace.setCompetitors}
            checklist={doc.checklist}
            setChecklist={workspace.setChecklist}
            ourGame={doc.ourGame}
            setOurGame={workspace.setOurGame}
          />
        )}
      </main>

      <footer className="foot no-print">
        <span>
          <strong>Çıkmadan Önce</strong> · {activeTeam.teamName} · {activeTeam.gameTitle} · <a href="/yardim">Yardım</a> ·{' '}
          <a href="/gizlilik">Gizlilik</a>
        </span>
        <button
          type="button"
          className={syncStatus === 'error' ? 'quiet warn' : 'quiet'}
          onClick={() => setIsCloudModalOpen(true)}
        >
          {syncStatus === 'synced' && 'Ekiple paylaşılıyor'}
          {syncStatus === 'local' && 'Yalnızca bu cihazda kayıtlı'}
          {syncStatus === 'error' && 'Buluta ulaşılamıyor, bu cihazda kayıtlı'}
          {(syncStatus === 'syncing' || syncStatus === 'connecting') && 'Buluta kaydediliyor'}
        </button>
      </footer>

      {isCloudModalOpen && (
        <CloudSyncModal
          onClose={() => setIsCloudModalOpen(false)}
          syncStatus={syncStatus}
          isSignedIn={!!user}
          lastSyncedAt={workspace.lastSyncedAt}
          errorMessage={workspace.errorMessage}
          isPaused={workspace.isPaused}
          onTogglePause={workspace.togglePause}
          onRefresh={workspace.refresh}
        />
      )}

      {isTeamModalOpen && (
        <TeamManagementModal
          key={activeTeam.id}
          onClose={() => setIsTeamModalOpen(false)}
          teams={workspace.teams}
          activeTeam={activeTeam}
          user={user}
          isLoadingTeam={isLoadingTeam}
          onSwitchTeam={workspace.switchTeam}
          onCreateTeam={workspace.createTeam}
          onUpdateActiveTeam={workspace.saveTeamInfo}
          onDeleteTeam={workspace.removeTeam}
          onUploadTeam={workspace.uploadTeam}
          onJoinTeamByCode={workspace.joinTeam}
          teamMembers={doc.teamMembers}
          setTeamMembers={workspace.setTeamMembers}
          onRemoveMember={workspace.removeMember}
          currentMemberId={user ? user.id : currentMemberId}
          setCurrentMemberId={setCurrentMemberId}
          onlineUsers={workspace.onlineUsers}
        />
      )}

      {user && isAccountOpen && (
        <AccountModal user={user} onClose={() => setIsAccountOpen(false)} onDeleted={() => void handleDeleted()} />
      )}
    </div>
  );
}

export default App;
