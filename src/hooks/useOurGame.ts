import { useEffect, useState } from 'react';
import type { FollowerDay, OurGame } from '../types';
import { localToday } from '../lib/steamCalendar';
import { fetchSteamGame, followGame, type SteamGame } from '../lib/steamGame';

type SetOurGame = (update: (prev: OurGame | undefined) => OurGame | undefined) => void;

export interface OurGameData {
  info: SteamGame | null;
  failed: boolean;
  /** Sunucunun topladığı günler; günlük kayıt kurulu değilse null */
  serverDays: FollowerDay[] | null;
}

const NOTHING: OurGameData = { info: null, failed: false, serverDays: null };

/** Bağlı oyunun Steam bilgisini alır ve bugünün takipçi sayısını ekip kaydına yazar. */
export const useOurGame = (appId: number, isSignedIn: boolean, setOurGame: SetOurGame): OurGameData => {
  const [result, setResult] = useState<OurGameData & { appId: number }>({ ...NOTHING, appId: 0 });

  useEffect(() => {
    if (!appId) return;
    let isStale = false;
    const put = (part: Partial<OurGameData>) => {
      if (isStale) return;
      setResult((prev) => ({ ...(prev.appId === appId ? prev : NOTHING), ...part, appId }));
    };

    fetchSteamGame(appId)
      .then((info) => {
        put({ info, failed: false });
        const count = info.followers;
        if (isStale || count === null) return;
        const id = localToday();
        setOurGame((prev) =>
          !prev || prev.appId !== appId || prev.followers.some((day) => day.id === id)
            ? prev
            : { ...prev, followers: [...prev.followers, { id, count }] }
        );
      })
      .catch((error) => {
        console.warn('Oyunun Steam bilgisi alınamadı:', error);
        put({ failed: true });
      });

    if (isSignedIn) {
      followGame(appId)
        .then((serverDays) => put({ serverDays }))
        .catch((error) => console.warn('Günlük takipçi kaydı alınamadı:', error));
    }
    return () => {
      isStale = true;
    };
  }, [appId, isSignedIn, setOurGame]);

  if (result.appId !== appId) return NOTHING;
  return isSignedIn ? result : { ...result, serverDays: null };
};
