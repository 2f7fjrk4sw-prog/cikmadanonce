import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Bu iki değer gizli değildir: tarayıcıya zaten gider. Verileri koruyan şey,
// supabase/guvenli-kurulum.sql dosyasındaki erişim kurallarıdır.
export const SUPABASE_URL: string = 'https://hvnycpduhlbodjyewjve.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY: string = 'sb_publishable_JeSR2HP59ZLzExbC2-UVJA_CSeIpTU8';

const REMEMBER_KEY = 'radar_remember_me';

export const setRememberMe = (remember: boolean): void => {
  localStorage.setItem(REMEMBER_KEY, String(remember));
};

// "Beni hatırla" kapalıysa oturum, tarayıcı sekmesi kapanınca silinir.
const sessionStore = {
  getItem: (key: string): string | null => localStorage.getItem(key) ?? sessionStorage.getItem(key),
  setItem: (key: string, value: string): void => {
    const remember = localStorage.getItem(REMEMBER_KEY) !== 'false';
    (remember ? localStorage : sessionStorage).setItem(key, value);
    (remember ? sessionStorage : localStorage).removeItem(key);
  },
  removeItem: (key: string): void => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  },
};

let client: SupabaseClient | null = null;

export const getSupabase = (): SupabaseClient => {
  // detectSessionInUrl: e-postadaki onay ve şifre yenileme bağlantıları siteyi açık oturumla açar.
  client ??= createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: sessionStore },
  });
  return client;
};

/** Mevcut şifreyi doğrulamak için: açık oturuma dokunmayan ayrı istemci. */
export const createThrowawayClient = (): SupabaseClient =>
  createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'radar_password_check' },
  });
