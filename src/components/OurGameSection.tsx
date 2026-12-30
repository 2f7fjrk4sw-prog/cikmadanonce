import React, { useMemo, useRef, useState } from 'react';
import type { OurGame, WishlistDay } from '../types';
import { genreLabel } from '../data/steamGenres';
import type { OurGameData } from '../hooks/useOurGame';
import { formatDay, formatRange } from '../lib/dates';
import {
  addDays, buildWeeks, EMPTY_GAME, followerChange, joinFollowers, NOTE_LENGTH, wishlistTotals, withFollowers, withNote,
  withWishlist,
} from '../lib/ourGame';
import { formatRelease } from '../lib/releaseTiming';
import { localToday } from '../lib/steamCalendar';
import { fetchSteamGame, GameNotFound } from '../lib/steamGame';
import { getSteamAppId } from '../lib/steamLinks';
import { CsvError, parseWishlistCsv } from '../lib/wishlistCsv';
import { TrendChart } from './TrendChart';

type SetOurGame = (update: (prev: OurGame | undefined) => OurGame | undefined) => void;

interface OurGameSectionProps {
  ourGame: OurGame | undefined;
  setOurGame: SetOurGame;
  steam: OurGameData;
  isSignedIn: boolean;
  myGameTitle: string;
  setMyGameTitle: (title: string) => void;
  targetDate: string;
  setTargetDate: (date: string) => void;
}

/** Kullanıcı oyununa henüz ad vermediyse duran ad */
const UNNAMED = 'Oyunumuz';
const WISHLISTS_PER_FOLLOWER = 10;
const WEEKS_SHOWN = 12;
const MAX_FILE_SIZE = 5_000_000;

const number = (value: number): string => value.toLocaleString('tr-TR');
const signed = (value: number): string => `${value > 0 ? '+' : value < 0 ? '−' : ''}${number(Math.abs(value))}`;
const sameName = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

const ConnectForm: React.FC<{ onConnect: (appId: number, title: string) => void; onCancel?: () => void }> = ({
  onConnect,
  onCancel,
}) => {
  const [link, setLink] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const connect = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = link.trim();
    const id = /^\d+$/.test(text) ? text : getSteamAppId(text);
    if (!id || !/^[1-9]\d{0,8}$/.test(id)) {
      setError('Bağlantı store.steampowered.com/app/ ile başlayıp oyunun numarasıyla devam etmeli.');
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      const game = await fetchSteamGame(Number(id));
      setIsLoading(false);
      onConnect(game.appId, game.title);
    } catch (err) {
      setError(
        err instanceof GameNotFound
          ? 'Steam’de bu numarayla oyun bulunamadı. Sayfanız henüz herkese açık değilse açılınca bağlayın.'
          : 'Steam’e şu an ulaşılamıyor. Birazdan yeniden deneyin.'
      );
      setIsLoading(false);
    }
  };

  return (
    <form className="form connect" onSubmit={connect}>
      <label>
        Steam sayfanızın bağlantısı
        <input
          type="text"
          inputMode="url"
          required
          placeholder="https://store.steampowered.com/app/..."
          value={link}
          onChange={(e) => setLink(e.target.value)}
        />
      </label>
      {error && <p className="warn" role="alert">{error}</p>}
      <div className="form-end">
        <button type="submit" className="btn main" disabled={isLoading}>
          {isLoading ? 'Bakılıyor' : 'Oyunu bağla'}
        </button>
        {onCancel && (
          <button type="button" className="link" onClick={onCancel}>
            Vazgeç
          </button>
        )}
      </div>
    </form>
  );
};

/** Steam sayıyı siteye vermediğinde kullanıcı kendi tarayıcısından bakıp yazar. */
const FollowerForm: React.FC<{ appId: number; onSave: (count: number) => void }> = ({ appId, onSave }) => {
  const [text, setText] = useState('');
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = text.replace(/[.,\s]/g, '');
    if (/^\d{1,9}$/.test(digits)) onSave(Number(digits));
  };
  return (
    <form className="form connect" onSubmit={save}>
      <label>
        Bugünkü takipçi sayısı
        <input
          type="text"
          inputMode="numeric"
          required
          pattern="[0-9., ]{1,12}"
          title="Yalnızca sayı yazın"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <small>
          Steam bugünkü sayıyı siteye vermedi.{' '}
          <a href={`https://steamcommunity.com/games/${appId}/memberslistxml/?xml=1`} target="_blank" rel="noreferrer">
            Bu sayfayı
          </a>{' '}
          açıp ilk “memberCount” satırındaki sayıyı yazabilirsiniz.
        </small>
      </label>
      <div className="form-end">
        <button type="submit" className="btn">Sayıyı kaydet</button>
      </div>
    </form>
  );
};

const WeekNoteField: React.FC<{ label: string; saved: string; onSave: (text: string) => void }> = ({
  label,
  saved,
  onSave,
}) => {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <textarea
      rows={1}
      maxLength={NOTE_LENGTH}
      aria-label={label}
      placeholder="Ne yaptınız?"
      value={draft ?? saved}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== null && draft.trim() !== saved) onSave(draft);
        setDraft(null);
      }}
    />
  );
};

export const OurGameSection: React.FC<OurGameSectionProps> = ({
  ourGame,
  setOurGame,
  steam: { info, failed, serverDays },
  isSignedIn,
  myGameTitle,
  setMyGameTitle,
  targetDate,
  setTargetDate,
}) => {
  const game = ourGame ?? EMPTY_GAME;
  const [today] = useState(localToday);
  const [isChanging, setIsChanging] = useState(false);
  const [showAllWeeks, setShowAllWeeks] = useState(false);
  const [fileMessage, setFileMessage] = useState<string | null>(null);
  const [choices, setChoices] = useState<[string, WishlistDay[]][]>([]);
  const fileInput = useRef<HTMLInputElement>(null);

  const followers = useMemo(() => joinFollowers(game.followers, serverDays ?? []), [game.followers, serverDays]);
  const totals = useMemo(() => wishlistTotals(game.wishlist), [game.wishlist]);
  const weeks = useMemo(() => buildWeeks(followers, game, today), [followers, game, today]);

  const change = (update: (prev: OurGame) => OurGame) => setOurGame((prev) => update(prev ?? EMPTY_GAME));

  const connect = (appId: number, title: string) => {
    const hasNumbers = game.appId !== 0 && game.appId !== appId && (game.wishlist.length > 0 || game.followers.length > 1);
    if (hasNumbers && !window.confirm('Şimdiki oyunun takipçi ve istek listesi kayıtları silinecek, haftalık notlar kalacak. Devam edilsin mi?')) {
      return;
    }
    change((prev) => (prev.appId === appId ? prev : { ...EMPTY_GAME, appId, notes: prev.notes }));
    if (myGameTitle === UNNAMED) setMyGameTitle(title);
    setIsChanging(false);
    setFileMessage(null);
    setChoices([]);
  };

  if (!game.appId || isChanging) {
    return (
      <>
        <div className="band">
          <h1>{myGameTitle}</h1>
        </div>
        <p className="notice">
          Steam sayfanızı bağlayın. Takipçi sayınız gün gün kaydedilsin, hangi hafta ne yaptığınızla yan yana dursun.
        </p>
        <ConnectForm onConnect={connect} onCancel={isChanging ? () => setIsChanging(false) : undefined} />
      </>
    );
  }

  const saveWishlist = (rows: WishlistDay[]) => {
    change((prev) => withWishlist(prev, rows));
    setChoices([]);
    setFileMessage(`${formatRange(rows[0].id, rows[rows.length - 1].id)} arası eklendi.`);
  };

  const readFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setChoices([]);
    try {
      if (file.size > MAX_FILE_SIZE) throw new CsvError('Bu dosya istek listesi dosyası olamayacak kadar büyük.');
      const games = [...parseWishlistCsv(await file.text())];
      const own = games.find(([name]) => sameName(name, info?.title ?? myGameTitle));
      if (own) saveWishlist(own[1]);
      else if (games.length === 1 && !games[0][0]) saveWishlist(games[0][1]);
      else {
        setFileMessage('Dosyadaki oyun adı Steam’deki adla aynı değil. Hangisi sizin oyununuz?');
        setChoices(games);
      }
    } catch (error) {
      setFileMessage(error instanceof CsvError ? error.message : 'Dosya okunamadı.');
    }
  };

  const latest = followers.at(-1);
  const lastWeek = followerChange(followers, 7);
  const listed = totals.at(-1);
  // Sunucu kaydı kurulu olsa da Steam ona sayı vermiyor olabilir; son günlere bakılır.
  const isDaily = (serverDays ?? []).some((day) => day.id >= addDays(today, -2));
  const isWaiting = serverDays?.length === 0;
  const needsCount = info?.followers === null && latest?.id !== today;
  const genres = (info?.tags ?? []).map(genreLabel).filter((label) => !!label).slice(0, 3);
  const isUpcoming = info?.releaseStatus === 'upcoming';
  const steamDate =
    info && isUpcoming && info.releaseDate >= today && info.releaseDate !== targetDate ? info.releaseDate : null;
  const shownWeeks = showAllWeeks ? weeks : weeks.slice(0, WEEKS_SHOWN);

  return (
    <>
      <div className="band">
        <div>
          <h1>{info?.title ?? myGameTitle}</h1>
          <button type="button" className="link" onClick={() => setIsChanging(true)}>
            Başka oyun bağla
          </button>
        </div>
        {latest && (
          <p className="countdown followers">
            <strong>{number(latest.count)}</strong> takipçi
          </p>
        )}
      </div>

      {failed && !info && <p className="notice" role="status">Steam’e şu an ulaşılamıyor. Kayıtlı sayılar gösteriliyor.</p>}

      {info && (
        <div className="our-game">
          {info.headerImage && <img src={info.headerImage} alt="" />}
          <div>
            <p>
              <strong>{info.developer}</strong>
              {genres.length > 0 && <span className="mute"> {genres.join(', ')}</span>}
            </p>
            <p>
              {isUpcoming ? 'Steam’deki çıkış: ' : 'Çıktığı gün: '}
              {info.releaseDate ? formatDay(info.releaseDate) : formatRelease({ ...info, wishlistTier: 'Emerging (<10k)' })}
            </p>
            {steamDate && (
              <p>
                Sitedeki hedefiniz {formatDay(targetDate)}.{' '}
                <button type="button" className="link" onClick={() => setTargetDate(steamDate)}>
                  Steam’deki tarihi kullan
                </button>
              </p>
            )}
            {info.players !== null && <p>Şu an oynayan: {number(info.players)}</p>}
            {info.reviews && <p>{number(info.reviews.count)} inceleme, %{info.reviews.positive} olumlu</p>}
            <p>
              <a href={`https://store.steampowered.com/app/${game.appId}/`} target="_blank" rel="noreferrer">
                Steam sayfası
              </a>
            </p>
          </div>
        </div>
      )}

      <section>
        <h2>Takipçi</h2>
        {latest ? (
          <>
            <p>
              {lastWeek !== null && `Son 7 günde ${signed(lastWeek)}. `}
              {!listed && isUpcoming && `İstek listeniz tahminen ${number(latest.count * WISHLISTS_PER_FOLLOWER)} kişi civarında.`}
            </p>
            {followers.length > 1 ? (
              <TrendChart points={followers} unit="takipçi" />
            ) : (
              <p className="mute">Grafik ikinci günün kaydıyla çizilmeye başlar.</p>
            )}
            {isDaily ? (
              <p className="mute">Her gün kendiliğinden kaydedilir.</p>
            ) : (
              info && info.followers !== null && <p className="mute">Siteyi açtığınız günlerde kaydedilir.</p>
            )}
          </>
        ) : (
          <p className="mute">
            {isWaiting
              ? 'Günlük kayda alındı. İlk sayı yarım saat içinde gelir.'
              : info
              ? 'Henüz kayıtlı sayı yok.'
              : failed
              ? 'Takipçi sayısı şu an alınamıyor.'
              : 'Steam’den alınıyor'}
          </p>
        )}
        {needsCount && !isDaily && (
          <FollowerForm
            key={game.appId}
            appId={game.appId}
            onSave={(count) => change((prev) => withFollowers(prev, today, count))}
          />
        )}
      </section>

      <section>
        <h2>İstek listesi</h2>
        {listed ? (
          <>
            <p>
              Listede {number(listed.count)} kişi var. Son kayıt {formatDay(listed.id)}.
            </p>
            {totals.length > 1 && <TrendChart points={totals} unit="kişi" />}
          </>
        ) : (
          <p>
            Steam gerçek sayıyı yalnızca size gösterir. Steamworks’te oyununuzun istek listesi (Wishlists) sayfasını
            açın, “Wishlist Action Summary” bölümünü bütün geçmiş (all history) için CSV olarak indirin ve buraya
            yükleyin. {isSignedIn ? 'Yüklediğiniz sayıları yalnızca ekibiniz görür.' : 'Yüklediğiniz sayılar bu cihazda kalır.'}
          </p>
        )}
        <div className="form-end">
          <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
            {listed ? 'Yeni CSV yükle' : 'CSV yükle'}
          </button>
          <input ref={fileInput} type="file" accept=".csv,text/csv" hidden onChange={(e) => void readFile(e)} />
          {fileMessage && <span role="status">{fileMessage}</span>}
        </div>
        {choices.length > 0 && (
          <ul className="rows choices-list">
            {choices.map(([name, rows]) => (
              <li key={name}>
                <span>{name || 'Adsız'}</span>
                <button type="button" className="link" onClick={() => saveWishlist(rows)}>
                  Bu oyun
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2>Hafta hafta</h2>
        <table className="weeks">
          <thead>
            <tr>
              <th scope="col">Hafta</th>
              <th scope="col">Takipçi</th>
              <th scope="col">İstek listesi</th>
              <th scope="col">Ne yaptık</th>
            </tr>
          </thead>
          <tbody>
            {shownWeeks.map((week) => (
              <tr key={week.id}>
                <th scope="row">{formatRange(week.id, week.end)}</th>
                <td data-label="Takipçi">{week.followers === null ? '—' : signed(week.followers)}</td>
                <td data-label="İstek listesi">
                  {week.wishlist ? (
                    <>
                      {signed(week.wishlist.net)}
                      <small>
                        {number(week.wishlist.adds)} eklendi, {number(week.wishlist.left)} çıktı
                      </small>
                    </>
                  ) : (
                    '—'
                  )}
                </td>
                <td>
                  <WeekNoteField
                    label={`${formatRange(week.id, week.end)} haftasında yapılanlar`}
                    saved={week.note}
                    onSave={(text) => change((prev) => withNote(prev, week.id, text))}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {weeks.length > shownWeeks.length && (
          <div className="more">
            <button type="button" className="btn" onClick={() => setShowAllWeeks(true)}>
              Daha eski haftalar
            </button>
          </div>
        )}
      </section>
    </>
  );
};
