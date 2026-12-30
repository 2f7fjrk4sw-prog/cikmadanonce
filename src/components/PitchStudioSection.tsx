import React, { useState } from 'react';
import type { PitchTemplate } from '../types';
import { CopyButton } from './CopyButton';

interface PitchStudioProps {
  templates: PitchTemplate[];
  gameTitle: string;
  teamName: string;
  price: string;
  setPrice: (price: string) => void;
}

export const PitchStudioSection: React.FC<PitchStudioProps> = ({ templates, gameTitle, teamName, price, setPrice }) => {
  const [selectedId, setSelectedId] = useState(templates[0].id);
  const [mechanic, setMechanic] = useState('');
  const [steamLink, setSteamLink] = useState('');
  const [streamerName, setStreamerName] = useState('');
  const [keysText, setKeysText] = useState('');

  const selected = templates.find((t) => t.id === selectedId) ?? templates[0];
  const keys = keysText.split('\n').map((k) => k.trim()).filter(Boolean);

  // Boş bırakılan alanların yeri metinde köşeli parantezle kalır; uydurma bilgi yazılmaz.
  const fill = (text: string) => {
    const put = (source: string, pattern: RegExp, value: string) =>
      value.trim() ? source.replace(pattern, () => value.trim()) : source;
    let out = put(text, /\[Oyun(?:unuzun)? Adı\]/g, gameTitle);
    out = put(out, /\[Adınız \/ Ekip Adınız\]/g, teamName);
    out = put(out, /\[1 Cümlelik Kaotik Mekanik[^\]]*\]/g, mechanic);
    out = put(out, /\[Yayıncı Adı\]/g, streamerName);
    out = put(out, /\[Fiyat\]/g, price);
    out = put(out, /\[Steam Link(?:iniz)?\]/g, steamLink);
    return out.replace(/\[STEAM-KEY-(\d)\]/g, (whole, n) => keys[Number(n) - 1] ?? whole);
  };

  const subject = fill(selected.subject);
  const body = fill(selected.templateBody);
  const usesKeys = selected.templateBody.includes('[STEAM-KEY-1]');

  return (
    <div className="message">
      <div className="form">
        <label>
          Mesaj
          <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
            {templates.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>{tpl.title}</option>
            ))}
          </select>
        </label>
        {selected.category === 'Streamer 4-Pack' && (
          <label>
            Yayıncının adı
            <input type="text" value={streamerName} onChange={(e) => setStreamerName(e.target.value)} />
          </label>
        )}
        <label>
          Oyun tek cümlede
          <textarea
            rows={3}
            value={mechanic}
            onChange={(e) => setMechanic(e.target.value)}
            placeholder="Dört arkadaş, birbirini yalnızca yakındayken duyarak canavardan kaçıyor."
          />
        </label>
        <label>
          Steam bağlantısı
          <input type="url" value={steamLink} onChange={(e) => setSteamLink(e.target.value)} />
        </label>
        <label>
          Fiyat ($)
          <input type="text" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        {usesKeys && (
          <label>
            Steam keyleri (her satıra bir tane)
            <textarea rows={4} value={keysText} onChange={(e) => setKeysText(e.target.value)} />
            <small>Keyler hiçbir yere kaydedilmez.</small>
          </label>
        )}
      </div>

      <div className="message-out">
        <p>
          <strong>{subject}</strong>
        </p>
        <pre>{body}</pre>
        <div className="message-end">
          <CopyButton className="btn main" text={`Konu: ${subject}\n\n${body}`} label="Mesajı kopyala" />
          {/\[[^\]]+\]/.test(body) && <span className="mute">Köşeli parantezli yerleri göndermeden önce doldurun.</span>}
        </div>
        <ul className="tips">
          {selected.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};
