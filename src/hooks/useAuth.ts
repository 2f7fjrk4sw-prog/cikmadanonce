import { useEffect, useState } from 'react';
import type { AppUser } from '../types';
import { toAppUser } from '../lib/auth';
import { getSupabase } from '../lib/supabase';

/** Açık oturumu izler. ready false iken oturum henüz okunuyordur. */
export const useAuth = (): { user: AppUser | null; ready: boolean } => {
  const [state, setState] = useState<{ user: AppUser | null; ready: boolean }>({ user: null, ready: false });

  useEffect(() => {
    const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
      setState((prev) => {
        const next = session ? toAppUser(session.user) : null;
        // Jeton yenilenince aynı kullanıcı için ekranı yeniden kurma.
        const same = prev.user && next && prev.user.id === next.id && prev.user.name === next.name && prev.user.email === next.email;
        return { user: same ? prev.user : next, ready: true };
      });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return state;
};
