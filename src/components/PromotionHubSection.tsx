import React, { useState } from 'react';
import type { MarketingChannel, PitchTemplate } from '../types';
import { useSavedView } from '../hooks/useSavedView';
import { MarketingSection } from './MarketingSection';
import { PitchStudioSection } from './PitchStudioSection';

interface PromotionHubSectionProps {
  myGameTitle: string;
  teamName: string;
  channels: MarketingChannel[];
  pitchTemplates: PitchTemplate[];
}

const VIEWS = [
  { id: 'channels', label: 'Nerede paylaşılır' },
  { id: 'pitch', label: 'Hazır mesajlar' },
] as const;
const VIEW_IDS = VIEWS.map((v) => v.id);

export const PromotionHubSection: React.FC<PromotionHubSectionProps> = ({
  myGameTitle,
  teamName,
  channels,
  pitchTemplates,
}) => {
  const [view, setView] = useSavedView('radar_open_promo', VIEW_IDS);
  const [price, setPrice] = useState('6.99');

  return (
    <>
      <div className="band">
        <h1>Tanıtım</h1>
      </div>
      <div className="view-bar">
        <div className="subtabs">
          {VIEWS.map((v) => (
            <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => setView(v.id)}>
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {view === 'channels' && <MarketingSection channels={channels} />}
      {view === 'pitch' && (
        <PitchStudioSection
          templates={pitchTemplates}
          gameTitle={myGameTitle}
          teamName={teamName}
          price={price}
          setPrice={setPrice}
        />
      )}
    </>
  );
};
