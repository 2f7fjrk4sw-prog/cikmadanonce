import React, { useMemo, useState } from 'react';
import type { CompetitorGame, GameReleaseStatus, WishlistTier } from '../types';
import { daysBetween, formatDay, weekday } from '../lib/dates';
import { byRelease, describeDistance, formatRelease, getReleaseTiming, isWithinWindow } from '../lib/releaseTiming';
import { localToday, saleOn, upcomingFestivals } from '../lib/steamCalendar';
import { getSteamAppId, getSteamLink } from '../lib/steamLinks';
import { suggestDate } from '../lib/suggestDate';
import { useSavedView } from '../hooks/useSavedView';
import { useSteamDates } from '../hooks/useSteamDates';
import { FindGamesView } from './FindGamesView';
import { GameRow } from './GameRow';
import { Modal } from './Modal';

const VIEWS = ['list', 'find'] as const;

interface RadarSectionProps {
  competitors: CompetitorGame[];
  setCompetitors: React.Dispatch<React.SetStateAction<CompetitorGame[]>>;
  targetDate: string;
  setTargetDate: (date: string) => void;
  myGameTitle: string;
  onOpenTeamModal: () => void;
}

export const RadarSection: React.FC<RadarSectionProps> = ({
  competitors: savedCompetitors,
  setCompetitors,
  targetDate,
  setTargetDate,
  myGameTitle,
  onOpenTeamModal,
}) => {
  const competitors = useSteamDates(savedCompetitors);
  const [today] = useState(localToday);
  const [view, setView] = useSavedView('radar_open_rivals', VIEWS);
  const [draftDate, setDraftDate] = useState<string | null>(null);
  const [isPastPick, setIsPastPick] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  // Elle ekleme formu
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newWishlist, setNewWishlist] = useState<WishlistTier>('High (50k-100k)');
  const [newStatus, setNewStatus] = useState<GameReleaseStatus>('upcoming');
  const [newSteamUrl, setNewSteamUrl] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const changeDate = (value: string) => {
    setDraftDate(value);
    // Yıl yazılırken oluşan 0002 gibi yarım tarihler kaydedilmez.
    if (value < '1000') return;
    // `min` yalnızca takvimi kısıtlar; elle yazılan geçmiş gün burada durdurulur.
    const isPastDay = value < localToday();
    setIsPastPick(isPastDay);
    if (!isPastDay) setTargetDate(value);
  };

  const risky = competitors.filter((c) => getReleaseTiming(c, targetDate).isRisky);
  const possible = competitors.filter((c) => getReleaseTiming(c, targetDate).mayCollide);
  const targetSale = saleOn(targetDate);
  const names = (games: CompetitorGame[]) => games.map((g) => g.title).join(', ');

  let warning: string | null = null;
  if (risky.length > 0) warning = `Aynı hafta çıkan büyük oyun var: ${names(risky)}.`;
  else if (targetSale) warning = `Bu tarih ${targetSale.name} dönemine denk geliyor.`;
  else if (possible.length > 0) warning = `Aynı dönemde çıkabilir, günü henüz belli değil: ${names(possible)}.`;

  const suggestion = useMemo(
    () => suggestDate(competitors, targetDate, today),
    [competitors, targetDate, today]
  );

  const daysLeft = daysBetween(today, targetDate);

  const isPast = (c: CompetitorGame) =>
    c.releaseDate ? c.releaseDate < today : c.releaseStatus === 'released' || c.releaseStatus === 'early_access';
  const released = competitors.filter(isPast).sort(byRelease).reverse();
  const undated = competitors.filter((c) => !isPast(c) && !c.releaseDate).sort(byRelease);

  // Rakipler, büyük indirimler ve kendi oyunumuz tek bir takvimde
  const calendar = [
    ...competitors.filter((c) => !isPast(c) && c.releaseDate).map((game) => ({ date: game.releaseDate, order: 2, game })),
    ...upcomingFestivals(today)
      .filter((fest) => fest.type === 'Seasonal Sale')
      .map((sale) => ({ date: sale.startDate, order: 1, sale })),
    { date: targetDate, order: 0, mine: true },
  ].sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order);

  const addByHand = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const steamUrl = newSteamUrl.trim() || `https://store.steampowered.com/search/?term=${encodeURIComponent(title)}`;
    const appId = getSteamAppId(steamUrl);
    setCompetitors((prev) => [
      {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        appId: appId ? parseInt(appId, 10) : undefined,
        title,
        developer: '',
        releaseDate: newDate,
        wishlistTier: newWishlist,
        collisionRisk: 'Medium',
        releaseStatus: newStatus,
        wishlistEstimate: 'Bilinmiyor',
        genreTags: [],
        keyMechanics: [],
        description: newDesc.trim(),
        steamUrl,
        headerImage: appId
          ? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`
          : undefined,
      },
      ...prev,
    ]);
    setNewTitle('');
    setNewDate('');
    setNewDesc('');
    setNewSteamUrl('');
    setShowAddModal(false);
    setView('list');
  };

  /** Steam'de tarihi değişen oyunun, listeye eklendiğindeki tarihi */
  const previousRelease = (game: CompetitorGame): string | undefined => {
    const saved = savedCompetitors.find((c) => c.id === game.id);
    if (!saved || (!saved.releaseDate && !saved.releaseWindow)) return undefined;
    if (saved.releaseDate === game.releaseDate && saved.releaseWindow === game.releaseWindow) return undefined;
    // Kesin günü açıklanan oyun, daha önce bildirilen dönemin içindeyse ertelenmiş sayılmaz.
    if (!saved.releaseDate && isWithinWindow(saved.releaseWindow, game.releaseDate)) return undefined;
    return saved.releaseDate ? formatDay(saved.releaseDate) : formatRelease(saved);
  };

  const renderTracked = (game: CompetitorGame) => {
    const { isRisky, tone } = getReleaseTiming(game, targetDate);
    return (
      <GameRow
        key={game.id}
        title={game.title}
        developer={game.developer}
        description={game.description}
        link={getSteamLink(game)}
        image={
          game.headerImage ||
          (game.appId
            ? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${game.appId}/header.jpg`
            : undefined)
        }
        when={game.releaseDate ? formatDay(game.releaseDate) : formatRelease(game)}
        previously={previousRelease(game)}
        note={isPast(game) ? undefined : describeDistance(game, targetDate)}
        isWarning={isRisky || tone === 'medium'}
      >
        <button
          type="button"
          className="link"
          aria-label={`${game.title} oyununu listeden çıkar`}
          onClick={() => setCompetitors((prev) => prev.filter((c) => c.id !== game.id))}
        >
          Çıkar
        </button>
      </GameRow>
    );
  };

  return (
    <>
      <div className="band">
        <div>
          <h1>{myGameTitle}</h1>
          <button type="button" className="link" onClick={onOpenTeamModal}>
            Adını değiştir
          </button>
        </div>
        {daysLeft >= 0 && (
          <p className="countdown">
            {daysLeft === 0 ? (
              <strong>Bugün</strong>
            ) : (
              <>
                <strong>{daysLeft}</strong> gün kaldı
              </>
            )}
          </p>
        )}
      </div>

      <section className="release">
        <div className="release-date">
          <label htmlFor="target-date-input">Hedef çıkış</label>
          <input
            id="target-date-input"
            type="date"
            min={today}
            value={draftDate ?? targetDate}
            onChange={(e) => changeDate(e.target.value)}
            onBlur={() => setDraftDate(null)}
          />
          <span className="mute">{weekday(targetDate)}</span>
        </div>
        {isPastPick && (
          <p className="notice" role="alert">
            Geçmiş bir gün seçilemez. Hedefiniz {formatDay(targetDate)} olarak kaldı.
          </p>
        )}
        <p className={warning ? 'verdict warn' : 'verdict'} role="status">
          {warning ?? 'Bu tarihte takip ettiğiniz büyük bir oyun ya da bilinen bir Steam indirimi yok.'}
        </p>
        {warning && suggestion && suggestion !== targetDate && (
          <p className="suggestion">
            Daha sakin bir tarih: <time dateTime={suggestion}>{formatDay(suggestion)}</time>{' '}
            <button
              type="button"
              className="link"
              onClick={() => {
                setDraftDate(null);
                setIsPastPick(false);
                setTargetDate(suggestion);
              }}
            >
              Bu tarihi seç
            </button>
          </p>
        )}
      </section>

      <div className="view-bar">
        <div className="subtabs">
          <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>
            Takip listesi ({competitors.length})
          </button>
          <button type="button" aria-pressed={view === 'find'} onClick={() => setView('find')}>
            Rakip bul
          </button>
        </div>
      </div>

      {view === 'list' && (
        <>
          <ul className="games">
            {calendar.map((entry) => {
              if ('game' in entry) return renderTracked(entry.game);
              if ('sale' in entry) {
                return (
                  <li key={entry.sale.id} className="sale-row">
                    <span className="game-when">{formatDay(entry.sale.startDate)}</span>
                    <span>
                      {entry.sale.name}, son gün {formatDay(entry.sale.endDate)}
                    </span>
                  </li>
                );
              }
              return (
                <li key="mine" className="my-row">
                  <span className="game-when">{formatDay(targetDate)}</span>
                  <strong>{myGameTitle}</strong>
                </li>
              );
            })}
          </ul>
          {undated.length > 0 && (
            <>
              <h2>Günü belli olmayanlar</h2>
              <ul className="games">{undated.map(renderTracked)}</ul>
            </>
          )}
          {released.length > 0 && (
            <>
              <h2>Çıkmış olanlar</h2>
              <ul className="games">{released.map(renderTracked)}</ul>
            </>
          )}
        </>
      )}

      {view === 'find' && (
        <FindGamesView
          competitors={competitors}
          onTrack={(game) => setCompetitors((prev) => [game, ...prev])}
          targetDate={targetDate}
          today={today}
          myGameTitle={myGameTitle}
          onAddByHand={() => setShowAddModal(true)}
        />
      )}

      {showAddModal && (
        <Modal title="Elle oyun ekle" onClose={() => setShowAddModal(false)}>
          <form onSubmit={addByHand} className="form">
            <label>
              Oyunun adı
              <input type="text" required autoFocus value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
            </label>
            <label>
              Steam bağlantısı (isteğe bağlı)
              <input
                type="url"
                value={newSteamUrl}
                onChange={(e) => setNewSteamUrl(e.target.value)}
                placeholder="https://store.steampowered.com/app/..."
              />
            </label>
            <div className="form-row">
              <label>
                Çıkış tarihi
                <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
                <small>Boş bırakırsanız Steam bağlantısından alınır.</small>
              </label>
              <label>
                Durum
                <select value={newStatus} onChange={(e) => setNewStatus(e.target.value as GameReleaseStatus)}>
                  <option value="upcoming">Çıkacak</option>
                  <option value="early_access">Erken erişimde</option>
                  <option value="released">Çıktı</option>
                </select>
              </label>
            </div>
            <label>
              Ne kadar bekleniyor?
              <select value={newWishlist} onChange={(e) => setNewWishlist(e.target.value as WishlistTier)}>
                <option value="Very High (100k+)">Çok (100 binden fazla istek listesi)</option>
                <option value="High (50k-100k)">Oldukça (50–100 bin)</option>
                <option value="Moderate (10k-50k)">Orta (10–50 bin)</option>
                <option value="Emerging (<10k)">Az (10 binden az)</option>
              </select>
              <small>Yalnızca ilk iki seviye tarih uyarısı verir.</small>
            </label>
            <label>
              Not (isteğe bağlı)
              <textarea rows={2} value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
            </label>
            <div className="form-end">
              <button type="submit" className="btn main">Listeye ekle</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
};
