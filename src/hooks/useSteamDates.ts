import { useEffect, useMemo, useState } from 'react';
import { applySteamDate, followsSteam, readSteamDates, updateSteamDates, type DatedGame } from '../lib/steamDates';

/**
 * Oyunları Steam'deki güncel çıkış tarihleriyle verir. Ekibin kaydı değişmez;
 * tarihler yalnızca gösterirken uygulanır, böylece iki cihaz aynı alanı yarışarak yazmaz.
 */
export const useSteamDates = <T extends DatedGame>(games: T[]): T[] => {
  const [dates, setDates] = useState(readSteamDates);
  const ids = [...new Set(games.filter(followsSteam).map((game) => String(game.appId)))].sort().join(',');

  useEffect(() => {
    if (!ids) return;
    let isStale = false;
    updateSteamDates(ids.split(','))
      .then((next) => !isStale && setDates(next))
      .catch((error) => console.warn('Steam tarihleri alınamadı, kayıtlı tarihler kullanılıyor:', error));
    return () => {
      isStale = true;
    };
  }, [ids]);

  return useMemo(() => games.map((game) => applySteamDate(game, dates)), [games, dates]);
};
