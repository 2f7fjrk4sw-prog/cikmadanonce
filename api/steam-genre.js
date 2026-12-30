// Bir türün çıkacak oyunlarını, Steam'de istek listesine en çok eklenenlerden başlayarak verir.
// Kullanım: /api/steam-genre?tags=1667,3843&start=0  (iki tür verilirse ikisini de taşıyan oyunlar gelir)

const STEAM_QUERY = 'https://api.steampowered.com/IStoreQueryService/Query/v1/';
const SORT_BY_WISHLISTS = 23;
const PAGE_SIZE = 50;
const MAX_START = 450;
const RANKED_GAMES = 500;

// Steam'in içerik uyarıları: 3 yalnızca yetişkinlere yönelik cinsel içerik, 4 sık çıplaklık
const ADULT_ONLY = [3, 4];

const querySteam = async (query, dataRequest) => {
  const input = {
    query: {
      sort: SORT_BY_WISHLISTS,
      ...query,
      filters: { coming_soon_only: true, type_filters: { include_games: true }, ...query.filters },
    },
    context: { language: 'turkish', country_code: 'TR' },
    data_request: dataRequest,
  };
  const response = await fetch(`${STEAM_QUERY}?input_json=${encodeURIComponent(JSON.stringify(input))}`, {
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Steam ${response.status}`);
  const data = (await response.json()).response;
  if (!data?.metadata) throw new Error('Steam beklenmeyen bir cevap verdi');
  return data;
};

// Bütün oyunlar içindeki istek listesi sırası; popülerlik seviyesi buradan tahmin edilir.
let ranking = { at: 0, byAppId: new Map() };

const loadRanking = async () => {
  if (Date.now() - ranking.at < 6 * 60 * 60 * 1000) return ranking.byAppId;
  const data = await querySteam({ start: 0, count: RANKED_GAMES }, {});
  const items = data.store_items ?? [];
  if (items.length === 0) throw new Error('Steam sıralaması boş geldi');
  ranking = { at: Date.now(), byAppId: new Map(items.map((item, index) => [item.appid, index + 1])) };
  return ranking.byAppId;
};

// 30 Aralık 2026'da takipçi sayılarıyla karşılaştırıldı: 99. oyun 13 bin, 204. 7 bin, 659. 3,7 bin takipçili.
const tierFor = (rank) => {
  if (rank && rank <= 150) return 'Very High (100k+)';
  if (rank && rank <= 400) return 'High (50k-100k)';
  return rank ? 'Moderate (10k-50k)' : 'Emerging (<10k)';
};

const storeDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Steam yalnızca ay, çeyrek ya da yıl açıkladıysa kesin gün uydurulmaz. */
export const readRelease = (release) => {
  if (!release?.steam_release_date) return { releaseDate: '' };
  const day = storeDay.format(new Date(release.steam_release_date * 1000));
  const [year, month] = day.split('-');
  switch (release.coming_soon_display) {
    case 'date_full':
      return { releaseDate: day };
    case 'date_month':
      return { releaseDate: '', releaseWindow: `${year}-${month}` };
    case 'date_quarter':
      return { releaseDate: '', releaseWindow: `${year}-Q${Math.ceil(Number(month) / 3)}` };
    case 'date_year':
      return { releaseDate: '', releaseWindow: year };
    default:
      return { releaseDate: '' };
  }
};

const toGame = (item, ranks) => {
  const { asset_url_format: format, header } = item.assets ?? {};
  return {
    appId: item.appid,
    title: item.name,
    developer: (item.basic_info?.developers ?? []).slice(0, 2).map((d) => d.name).join(', '),
    description: (item.basic_info?.short_description ?? '').replace(/\s+/g, ' ').trim(),
    ...readRelease(item.release),
    headerImage:
      format && header
        ? `https://shared.fastly.steamstatic.com/store_item_assets/${format.replace('${FILENAME}', header).split('?')[0]}`
        : '',
    steamUrl: `https://store.steampowered.com/app/${item.appid}/`,
    wishlistTier: tierFor(ranks.get(item.appid)),
  };
};

export default async function handler(req, res) {
  const tags = String(req.query.tags ?? '');
  const start = Number(req.query.start ?? 0);
  if (!/^\d{1,8}(,\d{1,8})?$/.test(tags) || !Number.isInteger(start / PAGE_SIZE) || start < 0 || start > MAX_START) {
    return res.status(400).json({ error: 'Geçersiz tür ya da sayfa' });
  }

  try {
    const [page, ranks] = await Promise.all([
      querySteam(
        {
          start,
          count: PAGE_SIZE,
          filters: { tagids_must_match: tags.split(',').map((tag) => ({ tagids: [tag] })) },
        },
        { include_release: true, include_basic_info: true, include_assets: true }
      ),
      loadRanking(),
    ]);
    const games = (page.store_items ?? [])
      .filter((item) => item.appid && item.name && !item.content_descriptorids?.some((id) => ADULT_ONLY.includes(id)))
      .map((item) => toGame(item, ranks));
    const next = start + PAGE_SIZE;

    // Steam'e az istek gitsin diye liste 6 saat saklanır; Steam cevap vermezse bir hafta eski liste sunulabilir.
    res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=604800, stale-if-error=604800');
    return res.status(200).json({
      total: page.metadata.total_matching_records ?? games.length,
      nextStart: next <= MAX_START && next < page.metadata.total_matching_records ? next : null,
      games,
    });
  } catch (error) {
    console.error('steam-genre', error);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({ error: "Steam'e ulaşılamadı" });
  }
}
