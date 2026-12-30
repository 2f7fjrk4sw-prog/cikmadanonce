import React from 'react';
import type { TeamWorkspace } from '../types';

export type ActiveTab = 'radar' | 'game' | 'checklist' | 'promo' | 'guide' | 'report';

const TABS: { id: ActiveTab; label: string }[] = [
  { id: 'radar', label: 'Rakipler' },
  { id: 'game', label: 'Oyunumuz' },
  { id: 'checklist', label: 'Yapılacaklar' },
  { id: 'promo', label: 'Tanıtım' },
  { id: 'guide', label: 'Steam' },
  { id: 'report', label: 'Rapor' },
];

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  activeTeam: TeamWorkspace;
  onlineCount: number;
  openTeamModal: () => void;
  onLogout: () => void;
  /** Hesapsız kullanım: çıkış yerine giriş gösterilir */
  isGuest: boolean;
  openChangePassword?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  activeTeam,
  onlineCount,
  openTeamModal,
  onLogout,
  isGuest,
  openChangePassword,
}) => (
  <header className="top">
    <div className="top-inner">
      <button type="button" className="team-switch" onClick={openTeamModal} title="Ekip ve oyun ayarları">
        <span>{activeTeam.teamName}</span>
        {onlineCount > 1 && <small>{onlineCount} aktif</small>}
      </button>

      <nav className="tabs" aria-label="Ana menü">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className="tab"
            aria-current={activeTab === tab.id ? 'page' : undefined}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="top-account">
        {openChangePassword && (
          <button type="button" className="quiet" onClick={openChangePassword}>
            Şifre
          </button>
        )}
        <button type="button" className="quiet" onClick={onLogout}>
          {isGuest ? 'Giriş yap' : 'Çıkış'}
        </button>
      </div>
    </div>
  </header>
);
