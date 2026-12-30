import React from 'react';
import { initialSocialTemplates } from '../data/socialTemplates';
import { CopyButton } from './CopyButton';

interface SocialMediaSectionProps {
  gameTitle: string;
  price: string;
  setPrice: (price: string) => void;
}

const PLATFORM = { TikTok: 'TikTok', Instagram: 'Instagram', Both: 'TikTok ve Instagram' };

export const SocialMediaSection: React.FC<SocialMediaSectionProps> = ({ gameTitle, price, setPrice }) => {
  const fill = (text: string) =>
    text.replace(/\[Oyun(?:unuzun)? Adı\]/g, () => gameTitle).replace(/\[Fiyat\]/g, () => price);

  return (
    <>
      <div className="intro-row">
        <p>Videoya menü ya da logoyla başlamayın. İlk üç saniyede en komik anı gösterin.</p>
        <label className="inline-field">
          Fiyat ($)
          <input type="text" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
      </div>

      <ul className="folds">
        {initialSocialTemplates.map((tpl) => {
          const caption = `${fill(tpl.captionTemplate)}\n\n${tpl.hashtags.join(' ')}`;
          const script = `Ekrandaki yazı: ${fill(tpl.hookText)}\n\nSes: ${tpl.audioIdea}\n\n${fill(tpl.videoScenario)}`;
          return (
            <li key={tpl.id}>
              <details>
                <summary>
                  <strong>{tpl.title}</strong>
                  <span>{PLATFORM[tpl.platform]}</span>
                </summary>
                <div className="fold-body two">
                  <div>
                    <h4>Video</h4>
                    <pre>{script}</pre>
                    <CopyButton text={script} label="Senaryoyu kopyala" />
                  </div>
                  <div>
                    <h4>Paylaşım metni</h4>
                    <pre>{caption}</pre>
                    <CopyButton text={caption} label="Metni kopyala" />
                  </div>
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </>
  );
};
