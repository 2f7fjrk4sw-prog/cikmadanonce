import React, { useState } from 'react';
import type { MarketingChannel, PitchTemplate } from '../types';
import { SocialMediaSection } from './SocialMediaSection';
import { MarketingSection } from './MarketingSection';
import { PitchStudioSection } from './PitchStudioSection';

interface PromotionHubSectionProps {
  myGameTitle: string;
  teamName: string;
  channels: MarketingChannel[];
  pitchTemplates: PitchTemplate[];
}

const VIEWS = [
  { id: 'social', label: 'Video fikirleri' },
  { id: 'channels', label: 'Nerede paylaşılır' },
  { id: 'pitch', label: 'Hazır mesajlar' },
] as const;

export const PromotionHubSection: React.FC<PromotionHubSectionProps> = ({
  myGameTitle,
  teamName,
  channels,
  pitchTemplates,
}) => {
  const [view, setView] = useState<(typeof VIEWS)[number]['id']>('social');
  const [price, setPrice] = useState('6.99');

  return (
    <>
      <div className="page-head">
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

      {view === 'social' && <SocialMediaSection gameTitle={myGameTitle} price={price} setPrice={setPrice} />}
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
