import type { CompetitorGame } from '../types';
import { marketDiscoveryDatabase, type MarketDiscoveryGame } from './marketDiscoveryGames';

/** Her ekibin takip listesinde hazır gelen oyunlar. Bilgileri marketDiscoveryGames.ts dosyasından alınır. */
const TRACKED_APP_IDS = [
  4534960, // Dear Passengers
  4258290, // We Are So Cooked
  5604610, // ALL PASSENGERS BUCKLE UP
  4900890, // Grr Grr Gnomes
  5473280, // Pigeon Gang
  4228630, // QUIET
  4717620, // CHUMS
  4292220, // Poopnauts
  2109770, // Kingmakers
  1774880, // Blight: Survival
];

const STOCK_PREFIX = 'comp-';

export const toCompetitor = (game: MarketDiscoveryGame, id: string): CompetitorGame => ({
  id,
  appId: game.appId,
  title: game.title,
  developer: game.developer,
  releaseDate: game.releaseDate,
  releaseWindow: game.releaseWindow,
  genreTags: game.genreTags,
  steamUrl: game.steamUrl,
  headerImage: game.headerImage,
  wishlistTier: game.wishlistTier,
  collisionRisk: 'Medium',
  releaseStatus: game.releaseStatus,
  wishlistEstimate: game.wishlistEstimate,
  description: game.threatAnalysis,
  keyMechanics: game.mechanics,
  pricingEstimate: game.priceEstimate,
});

const gameByAppId = new Map(marketDiscoveryDatabase.map((game) => [String(game.appId), game]));

export const initialCompetitors: CompetitorGame[] = TRACKED_APP_IDS.flatMap((appId) => {
  const game = gameByAppId.get(String(appId));
  return game ? [toCompetitor(game, `${STOCK_PREFIX}${appId}`)] : [];
});

const stockAppIds = new Set(TRACKED_APP_IDS.map(String));

/**
 * Kayıtlı listedeki hazır oyunların, öneriden ve Steam'den eklenenlerin bilgilerini tazeler.
 * Hazır oyunlar değiştiyse yenileriyle değiştirir; kullanıcının çıkardığı hazır oyunu geri getirmez.
 * Elle eklenen oyunlara dokunmaz.
 */
export const refreshCompetitors = (saved: CompetitorGame[]): CompetitorGame[] => {
  const stockIds = saved.filter((game) => game.id.startsWith(STOCK_PREFIX)).map((game) => game.id);
  const isCurrent = stockIds.every((id) => stockAppIds.has(id.slice(STOCK_PREFIX.length)));
  const stock = stockIds.length === 0 ? [] : initialCompetitors.filter((game) => !isCurrent || stockIds.includes(game.id));
  const shown = new Set(stock.map((game) => String(game.appId)));
  const added = saved.flatMap((game) => {
    if (game.id.startsWith(STOCK_PREFIX)) return [];
    if (!/^(imported|steam)-/.test(game.id)) return [game];
    const appId = String(game.appId ?? '');
    if (shown.has(appId)) return [];
    const current = gameByAppId.get(appId);
    return [current ? toCompetitor(current, game.id) : game];
  });
  return [...added, ...stock];
};
