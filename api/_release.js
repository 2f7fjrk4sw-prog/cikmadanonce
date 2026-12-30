// Steam'in tarih bilgisini sitenin kullandığı biçime çevirir. Alt çizgiyle başlayan dosyalar Vercel'de adres almaz.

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
      // Çıkmış oyunda dönem bilgisi yoktur, tarih çıktığı gündür.
      return { releaseDate: release.is_coming_soon || release.coming_soon_display ? '' : day };
  }
};

export const statusOf = (item) => {
  if (item.release?.is_coming_soon) return 'upcoming';
  return item.release?.is_early_access ? 'early_access' : 'released';
};
