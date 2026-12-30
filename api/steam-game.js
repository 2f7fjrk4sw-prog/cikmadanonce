import { readRelease, statusOf } from './_release.js';

// Bir oyunun mağaza bilgisi, takipçi ve o anki oyuncu sayısı. Kullanım: /api/steam-game?id=1774880

const HOUR = 3600;

const getJson = async (url) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`Steam ${response.status}`);
  return response.json();
};

const loadItem = async (id) => {
  const input = {
    ids: [{ appid: id }],
    context: { language: 'turkish', country_code: 'TR' },
    data_request: {
      include_release: true, include_basic_info: true, include_assets: true, include_tag_count: 12, include_reviews: true,
    },
  };
  const url = `https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`;
  const items = (await getJson(url)).response?.store_items;
  if (!Array.isArray(items)) throw new Error('Steam beklenmeyen bir cevap verdi');
  return items.find((item) => item.success === 1 && item.appid === id && item.name && item.type === 0) ?? null;
};

/** Oyunun Steam topluluğundaki üye sayısı, yani takipçileri. Alınamazsa sayfa yine açılır; nedeni durum olarak döner. */
const loadFollowers = async (id) => {
  try {
    const response = await fetch(`https://steamcommunity.com/games/${id}/memberslistxml/?xml=1`, {
      signal: AbortSignal.timeout(8000),
    });
    const count = (await response.text()).match(/<memberCount>(\d+)/);
    return { followers: response.ok && count ? Number(count[1]) : null, status: String(response.status) };
  } catch (error) {
    return { followers: null, status: error.name };
  }
};

const loadPlayers = async (id) => {
  try {
    const data = await getJson(`https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${id}`);
    return data.response?.result === 1 ? data.response.player_count : null;
  } catch {
    return null;
  }
};

export default async function handler(req, res) {
  const raw = String(req.query.id ?? '');
  if (!/^[1-9]\d{0,8}$/.test(raw)) return res.status(400).json({ error: 'Geçersiz oyun numarası' });
  const id = Number(raw);

  try {
    const [item, { followers, status }] = await Promise.all([loadItem(id), loadFollowers(id)]);
    if (!item) {
      res.setHeader('Cache-Control', 's-maxage=60');
      return res.status(404).json({ error: 'Oyun bulunamadı' });
    }
    const releaseStatus = statusOf(item);
    const { asset_url_format: format, header } = item.assets ?? {};
    const reviews = item.reviews?.summary_filtered;

    res.setHeader('X-Steam-Followers', status);
    // Takipçi sayısı alınamadıysa eksik cevap uzun süre saklanmaz.
    res.setHeader('Cache-Control', followers === null ? 's-maxage=60' : `s-maxage=${HOUR}, stale-while-revalidate=${HOUR}`);
    return res.status(200).json({
      appId: id,
      title: item.name,
      developer: (item.basic_info?.developers ?? []).slice(0, 2).map((d) => d.name).join(', '),
      headerImage:
        format && header
          ? `https://shared.fastly.steamstatic.com/store_item_assets/${format.replace('${FILENAME}', header).split('?')[0]}`
          : '',
      tags: (item.tags ?? []).map((tag) => tag.tagid),
      releaseStatus,
      ...readRelease(item.release),
      followers,
      players: releaseStatus === 'upcoming' ? null : await loadPlayers(id),
      reviews: reviews?.review_count ? { count: reviews.review_count, positive: reviews.percent_positive } : null,
    });
  } catch (error) {
    console.error('steam-game', error);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({ error: "Steam'e ulaşılamadı" });
  }
}
