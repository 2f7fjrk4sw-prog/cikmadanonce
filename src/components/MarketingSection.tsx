import React from 'react';
import type { MarketingChannel } from '../types';

interface MarketingSectionProps {
  channels: MarketingChannel[];
}

const GROUPS: { id: MarketingChannel['platform']; label: string }[] = [
  { id: 'Reddit', label: 'Reddit' },
  { id: 'Discord', label: 'Discord' },
  { id: 'TikTok/Shorts', label: 'TikTok ve Shorts' },
  { id: 'Streamer', label: 'Yayıncılar' },
  { id: 'Festival', label: 'Steam festivalleri' },
  { id: 'Press', label: 'Basın' },
];

export const MarketingSection: React.FC<MarketingSectionProps> = ({ channels }) => (
  <>
    {GROUPS.map((group) => {
      const items = channels.filter((ch) => ch.platform === group.id);
      if (items.length === 0) return null;
      return (
        <section key={group.id} className="phase">
          <h2>{group.label}</h2>
          <ul className="folds">
            {items.map((ch) => (
              <li key={ch.id}>
                <details>
                  <summary>
                    <strong>{ch.name}</strong>
                    <span>{ch.audienceSize}</span>
                  </summary>
                  <dl className="fold-body rules">
                    <div>
                      <dt>Ne zaman</dt>
                      <dd>{ch.bestTiming}</dd>
                    </div>
                    <div>
                      <dt>Kural</dt>
                      <dd>{ch.rulesSummary}</dd>
                    </div>
                    <div>
                      <dt>Öneri</dt>
                      <dd>{ch.strategyTip}</dd>
                    </div>
                    <div>
                      <dt>Adres</dt>
                      <dd>
                        <a href={ch.url} target="_blank" rel="noreferrer">{ch.url.replace(/^https?:\/\//, '')}</a>
                      </dd>
                    </div>
                  </dl>
                </details>
              </li>
            ))}
          </ul>
        </section>
      );
    })}
  </>
);
