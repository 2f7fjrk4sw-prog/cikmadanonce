import React, { useEffect, useMemo, useState } from 'react';
import type { CompetitorGame } from '../types';
import { marketDiscoveryDatabase } from '../data/marketDiscoveryGames';
import { toCompetitor } from '../data/competitors';
import { genreGroups, genreLabel } from '../data/steamGenres';
import { formatDay } from '../lib/dates';
import { genreKey, loadGenre, loadMoreOfGenre, type GenreGame, type GenreList } from '../lib/genreGames';
import { byRelease, describeDistance, formatRelease, getReleaseTiming, isUpcomingGame } from '../lib/releaseTiming';
import { useSteamDates } from '../hooks/useSteamDates';
import { GameRow } from './GameRow';

interface FindGamesViewProps {
  competitors: CompetitorGame[];
  onTrack: (game: CompetitorGame) => void;
  targetDate: string;
  today: string;
  myGameTitle: string;
  onAddByHand: () => void;
}

interface LiveSteamItem {
  id: string;
  appId: number;
  title: string;
  steamUrl: string;
  headerImage: string;
  price: string;
}

/** Elle hazırlanan co-op listesinin süzgeçleri */
const READY_LISTS: { id: string; label: string; tags: string[] }[] = [
  { id: 'upcoming', label: 'Çıkacak co-op oyunları', tags: [] },
  { id: 'all', label: 'Bütün co-op oyunları', tags: [] },
  { id: 'physics', label: 'Fizik tabanlı', tags: ['friendslop', 'physics'] },
  { id: 'voice', label: 'Yakınlık sesi', tags: ['proximity', 'voice'] },
  { id: 'horror', label: 'Korku', tags: ['horror'] },
  { id: 'shooter', label: 'Nişancı', tags: ['shooter', 'extraction'] },
  { id: 'social', label: 'Parti', tags: ['social', 'funny', 'casual'] },
];

const createId = (appId: number): string => `steam-${appId}-${Date.now()}`;

const CHOICE_KEY = 'radar_genre_choice';
const knownByAppId = new Map(marketDiscoveryDatabase.map((game) => [game.appId, game]));

const isGenre = (value: unknown): value is string => typeof value === 'string' && !!genreLabel(Number(value));

const readChoice = (): [string, string] => {
  try {
    const [first, second] = JSON.parse(localStorage.getItem(CHOICE_KEY) || '[]');
    if (isGenre(first)) return [first, isGenre(second) && second !== first ? second : ''];
  } catch {
    // Bozuk kayıt: hazır listeyle başlanır.
  }
  return ['upcoming', ''];
};

const genreOptions = (except?: string) =>
  genreGroups.map((group) => (
    <optgroup key={group.name} label={group.name}>
      {group.genres
        .filter(([id]) => String(id) !== except)
        .map(([id, label]) => (
          <option key={id} value={String(id)}>{label}</option>
        ))}
    </optgroup>
  ));

export const FindGamesView: React.FC<FindGamesViewProps> = ({
  competitors,
  onTrack,
  targetDate,
  today,
  myGameTitle,
  onAddByHand,
}) => {
  const [[first, second], setChoice] = useState(readChoice);
  const [order, setOrder] = useState<'date' | 'wishlist'>('date');
  const [query, setQuery] = useState('');

  const [genreList, setGenreList] = useState<{ key: string; list?: GenreList; failed?: boolean } | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const [liveResults, setLiveResults] = useState<LiveSteamItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);

  const readyList = READY_LISTS.find((list) => list.id === first);
  const key = readyList ? '' : genreKey([first, second].filter(Boolean).map(Number));
  const current = genreList?.key === key ? genreList : null;
  const list = current?.list;

  useEffect(() => {
    if (!key) return;
    let isStale = false;
    loadGenre(key)
      .then((result) => !isStale && setGenreList({ key, list: result }))
      .catch((error) => {
        console.warn('Tür listesi alınamadı:', error);
        if (!isStale) setGenreList({ key, failed: true });
      });
    return () => {
      isStale = true;
    };
  }, [key, attempt]);

  const choose = (nextFirst: string, nextSecond: string) => {
    const next: [string, string] = [nextFirst, nextSecond === nextFirst ? '' : nextSecond];
    setChoice(next);
    setMoreFailed(false);
    localStorage.setItem(CHOICE_KEY, JSON.stringify(next));
  };

  const loadMore = async () => {
    if (!list) return;
    setIsLoadingMore(true);
    setMoreFailed(false);
    try {
      const next = await loadMoreOfGenre(key, list);
      // Beklerken başka tür seçildiyse onun listesine dokunulmaz.
      setGenreList((now) => (now?.key === key ? { key, list: next } : now));
    } catch (error) {
      console.warn('Listenin devamı alınamadı:', error);
      setMoreFailed(true);
    } finally {
      setIsLoadingMore(false);
    }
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
      setSearchMessage("Steam'e şu an ulaşılamıyor.");
    } finally {
      setIsSearching(false);
    }
  };

  const q = query.trim().toLowerCase();

  const knownGames = useSteamDates(marketDiscoveryDatabase);
  const readyGames = useMemo(() => {
    if (!readyList) return [];
    const { id, tags } = readyList;
    return knownGames
      .filter((game) => {
        if (id === 'upcoming' && !isUpcomingGame(game, today)) return false;
        if (tags.length > 0 && !game.genreTags.some((t) => tags.some((tag) => t.toLowerCase().includes(tag)))) return false;
        if (!q) return true;
        return [game.title, game.developer, ...game.genreTags, ...game.mechanics].some((t) => t.toLowerCase().includes(q));
      })
      .sort(byRelease);
  }, [readyList, knownGames, q, today]);

  const mine = myGameTitle.trim().toLowerCase();
  const rivals = (list?.games ?? []).filter(
    (game) => (!game.releaseDate || game.releaseDate >= today) && game.title.trim().toLowerCase() !== mine
  );
  const genreGames = rivals.filter((game) => !q || `${game.title} ${game.developer}`.toLowerCase().includes(q));
  if (order === 'date') genreGames.sort(byRelease);
  const sameWeek = rivals.filter((game) => {
    const { diffDays } = getReleaseTiming(game, targetDate);
    return diffDays !== null && Math.abs(diffDays) <= 7;
  });

  const isTracked = (title: string, appId: number) => {
    const clean = title.trim().toLowerCase();
    return competitors.some((c) => (c.appId && String(c.appId) === String(appId)) || c.title.trim().toLowerCase() === clean);
  };

  const track = (appId: number, title: string, details: Partial<CompetitorGame>) => {
    if (isTracked(title, appId)) return;
    const known = knownByAppId.get(appId);
    const id = createId(appId);
    onTrack(
      known
        ? toCompetitor(known, id)
        : {
            id,
            appId,
            title,
            developer: '',
            releaseDate: '',
            genreTags: ['Steam'],
            wishlistTier: 'Emerging (<10k)',
            collisionRisk: 'Medium',
            wishlistEstimate: 'Bilinmiyor',
            description: '',
            keyMechanics: [],
            ...details,
          }
    );
  };

  const trackGenreGame = (game: GenreGame) =>
    track(game.appId, game.title, {
      developer: game.developer,
      description: game.description,
      releaseDate: game.releaseDate,
      releaseWindow: game.releaseWindow,
      releaseStatus: 'upcoming',
      headerImage: game.headerImage || undefined,
      steamUrl: game.steamUrl,
      wishlistTier: game.wishlistTier,
      wishlistEstimate: 'Steam istek listesi sırasından tahmin',
      genreTags: [first, second].filter(Boolean).map((id) => genreLabel(Number(id)) ?? id),
    });

  const trackButton = (title: string, appId: number, onClick: () => void) =>
    isTracked(title, appId) ? (
      <span>Listenizde</span>
    ) : (
      <button type="button" className="btn track-btn" onClick={onClick}>
        Takibe al
      </button>
    );

  return (
    <>
      <div className="find-bar">
        <label className="pick">
          Tür
          <select value={first} onChange={(e) => choose(e.target.value, second)}>
            {genreOptions()}
            <optgroup label="Notlarımızla hazır co-op listesi">
              {READY_LISTS.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </optgroup>
          </select>
        </label>
        {!readyList && (
          <>
            <label className="pick">
              İkinci tür
              <select value={second} onChange={(e) => choose(first, e.target.value)}>
                <option value="">Yok</option>
                {genreOptions(first)}
              </select>
            </label>
            <label className="pick">
              Sıra
              <select value={order} onChange={(e) => setOrder(e.target.value as 'date' | 'wishlist')}>
                <option value="date">Çıkış tarihi</option>
                <option value="wishlist">En çok beklenen</option>
              </select>
            </label>
          </>
        )}
      </div>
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
        <button type="button" className="link" onClick={onAddByHand}>
          Elle ekle
        </button>
      </form>

      {searchMessage && <p className="find-note" role="status">{searchMessage}</p>}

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
                {trackButton(item.title, item.appId, () =>
                  track(item.appId, item.title, {
                    steamUrl: item.steamUrl,
                    headerImage: item.headerImage,
                    pricingEstimate: item.price,
                    // Arama tarih vermez; tarih, takip listesinde useSteamDates ile gelir.
                    description: 'Steam aramasından eklendi.',
                  })
                )}
              </GameRow>
            ))}
          </ul>
          <h2>{readyList ? 'Hazır liste' : 'Seçtiğiniz tür'}</h2>
        </>
      )}

      {readyList && (
        <>
          <ul className="games">
            {readyGames.map((game) => (
              <GameRow
                key={game.id}
                title={game.title}
                developer={game.developer}
                description={game.threatAnalysis}
                link={game.steamUrl}
                image={game.headerImage}
                when={game.releaseDate ? formatDay(game.releaseDate) : formatRelease(game)}
              >
                {trackButton(game.title, game.appId, () => track(game.appId, game.title, {}))}
              </GameRow>
            ))}
          </ul>
          {readyGames.length === 0 && (
            <p className="mute">Hazır listede eşleşen oyun yok. Steam'de arayabilir ya da elle ekleyebilirsiniz.</p>
          )}
        </>
      )}

      {!readyList && !current && <p className="mute" role="status">Steam'den alınıyor</p>}
      {!readyList && current?.failed && (
        <p role="status">
          Steam'e şu an ulaşılamıyor.{' '}
          <button
            type="button"
            className="link"
            onClick={() => {
              setGenreList(null);
              setAttempt((n) => n + 1);
            }}
          >
            Yeniden dene
          </button>
        </p>
      )}
      {!readyList && list && (
        <>
          <div className="find-note" role="status">
            {list.savedOn && <p>Steam'e şu an ulaşılamıyor. Bu liste {formatDay(list.savedOn)} tarihli.</p>}
            <p className="mute">
              {list.total > list.games.length
                ? `Steam'de bu türden ${list.total.toLocaleString('tr-TR')} çıkacak oyun var. Aşağıdakiler en çok beklenenler.`
                : `Steam'de bu türden ${rivals.length} çıkacak oyun var.`}
            </p>
            {sameWeek.length > 0 && (
              <p>Sizinle aynı hafta çıkanlar: {sameWeek.map((game) => game.title).join(', ')}.</p>
            )}
          </div>
          <ul className="games">
            {genreGames.map((game) => {
              const { isRisky, tone } = getReleaseTiming(game, targetDate);
              return (
                <GameRow
                  key={game.appId}
                  title={game.title}
                  developer={game.developer}
                  description={knownByAppId.get(game.appId)?.threatAnalysis ?? game.description}
                  link={game.steamUrl}
                  image={game.headerImage}
                  when={game.releaseDate ? formatDay(game.releaseDate) : formatRelease(game)}
                  note={describeDistance(game, targetDate)}
                  isWarning={isRisky || tone === 'medium'}
                >
                  {trackButton(game.title, game.appId, () => trackGenreGame(game))}
                </GameRow>
              );
            })}
          </ul>
          {genreGames.length === 0 && <p className="mute">Bu listede eşleşen oyun yok.</p>}
          {list.nextStart !== null && !q && (
            <div className="more">
              <button type="button" className="btn" disabled={isLoadingMore} onClick={() => void loadMore()}>
                {isLoadingMore ? 'Alınıyor' : 'Daha fazla göster'}
              </button>
              {moreFailed && <span role="status">Devamı alınamadı, yeniden deneyin.</span>}
            </div>
          )}
        </>
      )}
    </>
  );
};
