import { useState } from 'react';
import { marketingChannels } from './data/marketingChannels';
import { pitchTemplates } from './data/pitchTemplates';
import { steamFestivals } from './data/steamFestivals';
import { signOut } from './lib/auth';

import { Navbar, type ActiveTab } from './components/Navbar';
import { RadarSection } from './components/RadarSection';
import { PromotionHubSection } from './components/PromotionHubSection';
import { ChecklistSection } from './components/ChecklistSection';
import { GuideSection } from './components/GuideSection';
import { ReportExportSection } from './components/ReportExportSection';
import { AuthGate } from './components/AuthGate';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { CloudSyncModal } from './components/CloudSyncModal';
import { TeamManagementModal } from './components/TeamManagementModal';
import { useAuth } from './hooks/useAuth';
import { useTeamWorkspace } from './hooks/useTeamWorkspace';

import './App.css';

const GUEST_KEY = 'radar_guest_mode';

function App() {
  const { user, ready } = useAuth();
  const [isGuest, setIsGuest] = useState(() => localStorage.getItem(GUEST_KEY) === 'true');
  const [activeTab, setActiveTab] = useState<ActiveTab>('radar');
  const [isCloudModalOpen, setIsCloudModalOpen] = useState(false);
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [currentMemberId, setCurrentMemberId] = useState(
    () => localStorage.getItem('current_team_member_id') || 'member-lead'
  );

  const workspace = useTeamWorkspace(user);
  const { doc, activeTeam, syncStatus, isLoadingTeam } = workspace;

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

  if (!user && !isGuest) {
    return <AuthGate isCheckingSession={!ready} onContinueAsGuest={() => setGuest(true)} />;
  }

  const criticalCollisionsCount = doc.competitors.filter((comp) => {
    const diffDays = Math.round(
      (new Date(comp.releaseDate).getTime() - new Date(doc.targetDate).getTime()) / (1000 * 60 * 60 * 24)
    );
    const isHighTier = comp.wishlistTier === 'Very High (100k+)' || comp.wishlistTier === 'High (50k-100k)';
    return Math.abs(diffDays) <= 7 && isHighTier;
  }).length;

  const totalTasks = doc.checklist.length;
  const completedTasks = doc.checklist.filter((item) => item.isDone).length;
  const checklistProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="clean-app">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        criticalCollisionsCount={criticalCollisionsCount}
        checklistProgress={checklistProgress}
        syncStatus={syncStatus}
        openCloudModal={() => setIsCloudModalOpen(true)}
        activeTeam={activeTeam}
        onlineCount={workspace.onlineUsers.length}
        openTeamModal={() => setIsTeamModalOpen(true)}
        onLogout={() => void handleLogout()}
        isGuest={!user}
        openChangePassword={user ? () => setIsPasswordModalOpen(true) : undefined}
      />

      <main className="clean-main">
        {workspace.notice && (
          <div className="app-notice" role="status">
            <span>{workspace.notice}</span>
            <button type="button" className="clean-btn secondary btn-xs" onClick={workspace.dismissNotice}>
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
            teamName={doc.teamName}
            myGameTitle={doc.myGameTitle}
            onSaveTeamAndGame={workspace.saveTeamInfo}
            onOpenTeamModal={() => setIsTeamModalOpen(true)}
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

        {!isLoadingTeam && activeTab === 'guide' && <GuideSection festivals={steamFestivals} targetDate={doc.targetDate} />}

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
            criticalCollisionsCount={criticalCollisionsCount}
            checklistProgress={checklistProgress}
          />
        )}
      </main>

      <footer className="clean-footer">
        <div className="footer-inner">
          <span>
            {activeTeam.teamName} · {activeTeam.gameTitle}
          </span>
          <span className="footer-mute">
            {syncStatus === 'synced' && 'Ekiple paylaşılıyor'}
            {syncStatus === 'local' && 'Yalnızca bu cihazda kayıtlı'}
            {syncStatus === 'error' && 'Buluta ulaşılamıyor, bu cihazda kayıtlı'}
            {(syncStatus === 'syncing' || syncStatus === 'connecting') && 'Buluta kaydediliyor'}
          </span>
        </div>
      </footer>

      <CloudSyncModal
        isOpen={isCloudModalOpen}
        onClose={() => setIsCloudModalOpen(false)}
        syncStatus={syncStatus}
        isSignedIn={!!user}
        lastSyncedAt={workspace.lastSyncedAt}
        errorMessage={workspace.errorMessage}
        isPaused={workspace.isPaused}
        onTogglePause={workspace.togglePause}
        onRefresh={workspace.refresh}
      />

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

      {user && isPasswordModalOpen && (
        <ChangePasswordModal username={user.username} onClose={() => setIsPasswordModalOpen(false)} />
      )}
    </div>
  );
}

export default App;
