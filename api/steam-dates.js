import { readRelease } from './_release.js';

// Verilen oyunların Steam'deki güncel çıkış tarihleri. Kullanım: /api/steam-dates?ids=1774880,2109770

const STEAM_ITEMS = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/';
const MAX_GAMES = 50;

const statusOf = (item) => {
  if (item.release?.is_coming_soon) return 'upcoming';
  return item.release?.is_early_access ? 'early_access' : 'released';
};

export default async function handler(req, res) {
  const ids = String(req.query.ids ?? '');
  if (!/^\d{1,9}(,\d{1,9})*$/.test(ids) || ids.split(',').length > MAX_GAMES) {
    return res.status(400).json({ error: 'Geçersiz oyun numarası' });
  }

  try {
    const input = {
      ids: ids.split(',').map((id) => ({ appid: Number(id) })),
      context: { language: 'english', country_code: 'US' },
      data_request: { include_release: true },
    };
    const response = await fetch(`${STEAM_ITEMS}?input_json=${encodeURIComponent(JSON.stringify(input))}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Steam ${response.status}`);
    const items = (await response.json()).response?.store_items;
    if (!Array.isArray(items)) throw new Error('Steam beklenmeyen bir cevap verdi');

    // Mağazadan kaldırılmış ya da tarih bilgisi gelmeyen oyun atlanır; sitedeki kaydı olduğu gibi kalır.
    const games = items
      .filter((item) => item.success === 1 && item.appid && (item.release?.is_coming_soon || item.release?.steam_release_date))
      .map((item) => ({ appId: item.appid, releaseStatus: statusOf(item), ...readRelease(item.release) }));

    res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400, stale-if-error=604800');
    return res.status(200).json({ games });
  } catch (error) {
    console.error('steam-dates', error);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({ error: "Steam'e ulaşılamadı" });
  }
}
