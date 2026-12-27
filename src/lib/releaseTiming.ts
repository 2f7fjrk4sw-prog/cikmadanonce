import type { CompetitorGame } from '../types';

type Game = Pick<CompetitorGame, 'releaseDate' | 'wishlistTier'> &
  Partial<Pick<CompetitorGame, 'releaseWindow' | 'releaseStatus'>>;

const DAY = 1000 * 60 * 60 * 24;

export interface ReleaseTiming {
  /** Hedef tarihe gün farkı; oyunun kesin günü yoksa null */
  diffDays: number | null;
  /** Büyük bir oyun, hedefin 7 gün yakınında çıkıyor */
  isRisky: boolean;
  /** Büyük bir oyun aynı çeyrekte çıkacak ama günü belli değil */
  mayCollide: boolean;
  label: string;
  tone: 'warn' | 'medium' | 'ok' | 'neutral';
}

export const isBigGame = (game: Pick<Game, 'wishlistTier'>): boolean =>
  game.wishlistTier === 'Very High (100k+)' || game.wishlistTier === 'High (50k-100k)';

export const quarterOf = (date: string): string =>
  `${date.slice(0, 4)}-Q${Math.ceil(Number(date.slice(5, 7)) / 3)}`;

export const isUpcomingGame = (game: Game, today: string): boolean =>
  game.releaseDate
    ? game.releaseDate >= today && (!game.releaseStatus || game.releaseStatus === 'upcoming')
    : game.releaseStatus === 'upcoming';

export const formatRelease = (game: Game): string => {
  if (game.releaseDate) return game.releaseDate;
  const [, year, quarter] = game.releaseWindow?.match(/^(\d{4})(?:-Q([1-4]))?$/) ?? [];
  if (!year) return 'Tarihi belli değil';
  return quarter ? `${year}, ${quarter}. çeyrek` : `${year} içinde`;
};

export const statusLabel = (game: Game, today: string): string => {
  if (game.releaseStatus === 'early_access') return 'Erken Erişim';
  if (isUpcomingGame(game, today)) return 'Çıkacak';
  return game.releaseDate || game.releaseStatus === 'released' ? 'Piyasada' : "Steam'den eklendi";
};

export const getReleaseTiming = (game: Game, targetDate: string): ReleaseTiming => {
  if (!game.releaseDate) {
    const mayCollide = isBigGame(game) && !!targetDate && game.releaseWindow === quarterOf(targetDate);
    return {
      diffDays: null,
      isRisky: false,
      mayCollide,
      label: mayCollide ? 'Aynı dönemde çıkabilir' : 'Kesin günü yok',
      tone: mayCollide ? 'medium' : 'neutral',
    };
  }
  const diffDays = Math.round((new Date(game.releaseDate).getTime() - new Date(targetDate).getTime()) / DAY);
  const distance = Math.abs(diffDays);
  const when = diffDays === 0 ? 'Aynı gün' : `${distance} gün ${diffDays > 0 ? 'sonra' : 'önce'}`;
  const isRisky = distance <= 7 && isBigGame(game);
  const isNear = distance <= 14 && isBigGame(game);
  return {
    diffDays,
    isRisky,
    mayCollide: false,
    label: `${isRisky ? 'Çakışma' : isNear ? 'Yakın' : 'Uygun'} (${when})`,
    tone: isRisky ? 'warn' : isNear ? 'medium' : 'ok',
  };
};
