import React, { useMemo, useState } from 'react';
import type { CompetitorGame, GameReleaseStatus, WishlistTier } from '../types';
import { marketDiscoveryDatabase, type MarketDiscoveryGame } from '../data/marketDiscoveryGames';
import { toCompetitor } from '../data/competitors';
import { daysBetween, formatDay, weekday } from '../lib/dates';
import { formatRelease, getReleaseTiming, isUpcomingGame } from '../lib/releaseTiming';
import { localToday, saleOn, upcomingFestivals } from '../lib/steamCalendar';
import { getSteamAppId, getSteamLink } from '../lib/steamLinks';
import { suggestDate } from '../lib/suggestDate';
import { Modal } from './Modal';

interface RadarSectionProps {
  competitors: CompetitorGame[];
  setCompetitors: React.Dispatch<React.SetStateAction<CompetitorGame[]>>;
  targetDate: string;
  setTargetDate: (date: string) => void;
  myGameTitle: string;
  onOpenTeamModal: () => void;
}

interface LiveSteamItem {
  id: string;
  appId: number;
  title: string;
  steamUrl: string;
  headerImage: string;
  tinyImage: string;
  price: string;
}

type Genre = 'upcoming' | 'all' | 'physics' | 'voice' | 'horror' | 'shooter' | 'social';

const GENRES: { id: Genre; label: string; tags: string[] }[] = [
  { id: 'upcoming', label: 'Çıkacak oyunlar', tags: [] },
  { id: 'all', label: 'Bütün oyunlar', tags: [] },
  { id: 'physics', label: 'Fizik tabanlı', tags: ['friendslop', 'physics'] },
  { id: 'voice', label: 'Yakınlık sesi', tags: ['proximity', 'voice'] },
  { id: 'horror', label: 'Korku', tags: ['horror'] },
  { id: 'shooter', label: 'Nişancı', tags: ['shooter', 'extraction'] },
  { id: 'social', label: 'Parti', tags: ['social', 'funny', 'casual'] },
];

const createUniqueId = (prefix: string, seed?: number | string): string => {
  const time = Date.now();
  const rand = Math.random().toString(36).slice(2, 6);
  return seed ? `${prefix}-${seed}-${time}` : `${prefix}-${time}-${rand}`;
};

const isAddedByUser = (id: string): boolean => /^(custom|imported|steam)-/.test(id);

type AnyGame = CompetitorGame | MarketDiscoveryGame;

/** Günü belli olmayan oyun, bildirilen dönemin sonuna sıralanır. */
const releaseKey = (game: AnyGame): string => {
  if (game.releaseDate) return game.releaseDate;
  const [year, quarter] = (game.releaseWindow || '9999').split('-Q');
  return `${year}-${quarter ? String(Number(quarter) * 3).padStart(2, '0') : '12'}-99`;
};

const byRelease = (a: AnyGame, b: AnyGame): number => releaseKey(a).localeCompare(releaseKey(b));

interface GameRowProps {
  title: string;
  developer: string;
  description?: string;
  link: string;
  image?: string;
  when: string;
  note?: string;
  isWarning?: boolean;
  children?: React.ReactNode;
}

const GameRow: React.FC<GameRowProps> = ({
  title, developer, description, link, image, when, note, isWarning, children,
}) => (
  <li className="game-row">
    <div className="game-when">{when}</div>
    <div className="game-art">
      {image && (
        <img
          src={image}
          alt=""
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      )}
    </div>
    <div className="game-text">
      <h3>
        <a href={link} target="_blank" rel="noreferrer">{title}</a> <span>{developer}</span>
      </h3>
      {description && <p>{description}</p>}
    </div>
    <div className="game-side">
      {note && <span className={isWarning ? 'warn' : ''}>{note}</span>}
      {children}
    </div>
  </li>
);

export const RadarSection: React.FC<RadarSectionProps> = ({
  competitors,
  setCompetitors,
  targetDate,
  setTargetDate,
  myGameTitle,
  onOpenTeamModal,
}) => {
  const [today] = useState(localToday);
  const [view, setView] = useState<'list' | 'find'>('list');
  const [draftDate, setDraftDate] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Oyun bulma
  const [genre, setGenre] = useState<Genre>('upcoming');
  const [query, setQuery] = useState('');
  const [liveResults, setLiveResults] = useState<LiveSteamItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);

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
    if (value >= '2020') setTargetDate(value);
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

  const isTracked = (title: string, appId?: number | string) => {
    const clean = title.trim().toLowerCase();
    return competitors.some(
      (c) => (appId && c.appId && String(c.appId) === String(appId)) || c.title.trim().toLowerCase() === clean
    );
  };

  const track = (game: MarketDiscoveryGame) => {
    if (isTracked(game.title, game.appId)) return;
    setCompetitors((prev) => [toCompetitor(game, createUniqueId('imported', game.appId)), ...prev]);
  };

  const trackLive = (item: LiveSteamItem) => {
    if (isTracked(item.title, item.appId)) return;
    const known = marketDiscoveryDatabase.find((game) => game.appId === item.appId);
    const id = createUniqueId('steam', item.appId);
    const added: CompetitorGame = known
      ? toCompetitor(known, id)
      : {
          id,
          appId: item.appId,
          title: item.title,
          developer: '',
          releaseDate: '', // Steam araması tarih vermiyor
          genreTags: ['Steam'],
          steamUrl: item.steamUrl,
          headerImage: item.headerImage,
          wishlistTier: 'Emerging (<10k)',
          collisionRisk: 'Medium',
          wishlistEstimate: 'Bilinmiyor',
          description: 'Steam aramasından eklendi. Çıkış tarihini Steam sayfasından kontrol edin.',
          keyMechanics: [],
          pricingEstimate: item.price,
        };
    setCompetitors((prev) => [added, ...prev]);
  };

  const searchSteam = async (e: React.FormEvent) => {
    e.preventDefault();
    const term = query.trim();
    if (!term) return;
    setIsSearching(true);
    setSearchMessage(null);
    try {
      const response = await fetch(`/api/steam-search?term=${encodeURIComponent(term)}`);
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      const items: LiveSteamItem[] = Array.isArray(data.items) ? data.items : [];
      setLiveResults(items);
      if (items.length === 0) setSearchMessage(`Steam'de "${term}" için sonuç çıkmadı.`);
    } catch (err) {
      console.warn('Steam araması başarısız:', err);
      setLiveResults([]);
      setSearchMessage("Steam'e şu an ulaşılamıyor. Aşağıda hazır liste var.");
    } finally {
      setIsSearching(false);
    }
  };

  const found = useMemo(() => {
    const tags = GENRES.find((g) => g.id === genre)?.tags ?? [];
    const q = query.trim().toLowerCase();
    return marketDiscoveryDatabase
      .filter((game) => {
        if (genre === 'upcoming' && !isUpcomingGame(game, today)) return false;
        if (tags.length > 0 && !game.genreTags.some((t) => tags.some((tag) => t.toLowerCase().includes(tag)))) return false;
        if (!q) return true;
        return [game.title, game.developer, ...game.genreTags, ...game.mechanics].some((t) => t.toLowerCase().includes(q));
      })
      .sort(byRelease);
  }, [genre, query, today]);

  const addByHand = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const steamUrl = newSteamUrl.trim() || `https://store.steampowered.com/search/?term=${encodeURIComponent(title)}`;
    const appId = getSteamAppId(steamUrl);
    setCompetitors((prev) => [
      {
        id: createUniqueId('custom'),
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

  const renderTracked = (game: CompetitorGame) => {
    const { diffDays, isRisky, mayCollide, tone } = getReleaseTiming(game, targetDate);
    let note: string | undefined;
    if (!isPast(game) && diffDays !== null) {
      note = diffDays === 0 ? 'Sizinle aynı gün' : `sizden ${Math.abs(diffDays)} gün ${diffDays > 0 ? 'sonra' : 'önce'}`;
    } else if (mayCollide) {
      note = 'aynı dönemde';
    }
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
        note={note}
        isWarning={isRisky || tone === 'medium'}
      >
        {isAddedByUser(game.id) && (
          <button
            type="button"
            className="link"
            onClick={() => setCompetitors((prev) => prev.filter((c) => c.id !== game.id))}
          >
            Çıkar
          </button>
        )}
      </GameRow>
    );
  };

  const trackButton = (tracked: boolean, onClick: () => void) =>
    tracked ? (
      <span>Listenizde</span>
    ) : (
      <button type="button" className="btn track-btn" onClick={onClick}>
        Takibe al
      </button>
    );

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
            value={draftDate ?? targetDate}
            onChange={(e) => changeDate(e.target.value)}
            onBlur={() => setDraftDate(null)}
          />
          <span className="mute">{weekday(targetDate)}</span>
        </div>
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
            Oyun ekle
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
        <>
          <form className="find-bar" onSubmit={searchSteam}>
            <input
              type="search"
              aria-label="Oyun ara"
              placeholder="Oyun adı"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit" className="btn" disabled={isSearching || !query.trim()}>
              {isSearching ? 'Aranıyor' : "Steam'de ara"}
            </button>
            <select aria-label="Tür" value={genre} onChange={(e) => setGenre(e.target.value as Genre)}>
              {GENRES.map((g) => (
                <option key={g.id} value={g.id}>{g.label}</option>
              ))}
            </select>
            <button type="button" className="link" onClick={() => setShowAddModal(true)}>
              Elle ekle
            </button>
          </form>

          {searchMessage && <p className="mute" role="status">{searchMessage}</p>}

          {liveResults.length > 0 && (
            <>
              <h2>Steam sonuçları</h2>
              <ul className="games">
                {liveResults.map((item) => (
                  <GameRow
                    key={item.id}
                    title={item.title}
                    developer=""
                    link={item.steamUrl}
                    image={item.headerImage}
                    when={item.price}
                  >
                    {trackButton(isTracked(item.title, item.appId), () => trackLive(item))}
                  </GameRow>
                ))}
              </ul>
              <h2>Hazır liste</h2>
            </>
          )}

          <ul className="games">
            {found.map((game) => (
              <GameRow
                key={game.id}
                title={game.title}
                developer={game.developer}
                description={game.threatAnalysis}
                link={game.steamUrl}
                image={game.headerImage}
                when={game.releaseDate ? formatDay(game.releaseDate) : formatRelease(game)}
              >
                {trackButton(isTracked(game.title, game.appId), () => track(game))}
              </GameRow>
            ))}
          </ul>
          {found.length === 0 && <p className="mute">Hazır listede eşleşen oyun yok. Steam'de arayabilir ya da elle ekleyebilirsiniz.</p>}
        </>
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
                <small>Belli değilse boş bırakın.</small>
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
