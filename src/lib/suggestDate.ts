import type { CompetitorGame } from '../types';
import { marketDiscoveryDatabase } from '../data/marketDiscoveryGames';
import { isBigGame, isWindowAround } from './releaseTiming';
import { saleOn } from './steamCalendar';

const DAY = 1000 * 60 * 60 * 24;
const THURSDAY = 4;

/** Hedeften sonraki 20 hafta içinde rakiplerden ve büyük indirimlerden en uzak perşembeyi bulur. */
export const suggestDate = (competitors: CompetitorGame[], targetDate: string, today: string): string | null => {
  const base = new Date(today > targetDate ? today : targetDate);
  // Takip edilen oyunun tarihi daha günceldir; hazır listedeki kaydı ayrıca sayılmaz.
  const tracked = new Set(competitors.map((game) => String(game.appId)));
  const allGames = [...competitors, ...marketDiscoveryDatabase.filter((game) => !tracked.has(String(game.appId)))];
  const dated = allGames.filter((game) => game.releaseDate);
  const bigUndated = allGames.filter((game) => !game.releaseDate && isBigGame(game));

  let bestDate: string | null = null;
  let bestScore = -1;

  for (let week = 1; week <= 20; week++) {
    const candidate = new Date(base);
    candidate.setUTCDate(candidate.getUTCDate() + week * 7);
    candidate.setUTCDate(candidate.getUTCDate() + ((THURSDAY - candidate.getUTCDay() + 7) % 7));
    const date = candidate.toISOString().slice(0, 10);

    // Büyük Steam indirimi sırasında çıkış önerilmez.
    if (saleOn(date)) continue;

    let penalty = 0;
    let nearest = Infinity;
    for (const game of dated) {
      const distance = Math.abs(Math.round((new Date(game.releaseDate).getTime() - candidate.getTime()) / DAY));
      nearest = Math.min(nearest, distance);
      if (distance <= 7) penalty += isBigGame(game) ? 60 : 30;
      else if (distance <= 14) penalty += isBigGame(game) ? 25 : 10;
    }

    // Günü belli olmayan büyük oyunlar, çıkacakları dönemi biraz daha riskli yapar.
    if (bigUndated.some((game) => isWindowAround(game.releaseWindow, date))) penalty += 20;

    const score = Math.max(0, 100 - penalty);
    if (score > bestScore && nearest >= 10) {
      bestScore = score;
      bestDate = date;
    }
  }

  return bestDate;
};
