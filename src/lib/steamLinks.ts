import type { CompetitorGame } from '../types';
import type { MarketDiscoveryGame } from '../data/marketDiscoveryGames';

const STEAM_KNOWN_GAMES: Record<string, string> = {
  'comp-blight': 'https://store.steampowered.com/app/1774880/Blight_Survival/',
  'blight: survival': 'https://store.steampowered.com/app/1774880/Blight_Survival/',
  'comp-kingmakers': 'https://store.steampowered.com/app/2109770/Kingmakers/',
  kingmakers: 'https://store.steampowered.com/app/2109770/Kingmakers/',
  'comp-repo': 'https://store.steampowered.com/app/3241660/REPO/',
  'r.e.p.o.': 'https://store.steampowered.com/app/3241660/REPO/',
  repo: 'https://store.steampowered.com/app/3241660/REPO/',
  'comp-bigwalk': 'https://store.steampowered.com/app/1478500/Big_Walk/',
  'big walk': 'https://store.steampowered.com/app/1478500/Big_Walk/',
  'comp-0': 'https://store.steampowered.com/app/1966720/Lethal_Company/',
  'lethal company': 'https://store.steampowered.com/app/1966720/Lethal_Company/',
  'comp-1': 'https://store.steampowered.com/app/2963880/Murky_Divers/',
  'murky divers': 'https://store.steampowered.com/app/2963880/Murky_Divers/',
  'murky drivers': 'https://store.steampowered.com/app/2963880/Murky_Divers/',
  'comp-3': 'https://store.steampowered.com/app/2881650/Content_Warning/',
  'content warning': 'https://store.steampowered.com/app/2881650/Content_Warning/',
  'comp-5': 'https://store.steampowered.com/app/2567870/Chained_Together/',
  'chained together': 'https://store.steampowered.com/app/2567870/Chained_Together/',
  'comp-4': 'https://store.steampowered.com/app/3097560/Liars_Bar/',
  "liar's bar": 'https://store.steampowered.com/app/3097560/Liars_Bar/',
  'liars bar': 'https://store.steampowered.com/app/3097560/Liars_Bar/',
};

export const getSteamLink = (comp: CompetitorGame | MarketDiscoveryGame): string => {
  if (STEAM_KNOWN_GAMES[comp.id]) {
    return STEAM_KNOWN_GAMES[comp.id];
  }
  const lowerTitle = (comp.title || '').toLowerCase();
  for (const [key, link] of Object.entries(STEAM_KNOWN_GAMES)) {
    if (lowerTitle.includes(key)) {
      return link;
    }
  }
  let url = (comp.steamUrl || '').trim();
  if (url.includes('2963840')) {
    url = url.replace('2963840', '2963880');
  }
  if (url.includes('store.steampowered.com/app/')) {
    return url;
  }
  if (url && !url.endsWith('steampowered.com') && !url.endsWith('steampowered.com/')) {
    return url;
  }
  return `https://store.steampowered.com/search/?term=${encodeURIComponent(comp.title)}`;
};

export const getSteamAppId = (url?: string): string | null => {
  if (!url) return null;
  const match = url.match(/\/app\/(\d+)/);
  return match ? match[1] : null;
};
