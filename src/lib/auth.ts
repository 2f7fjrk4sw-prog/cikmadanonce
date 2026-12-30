import type { User } from '@supabase/supabase-js';
import type { AppUser } from '../types';
import { createThrowawayClient, getSupabase, setRememberMe } from './supabase';

export const MIN_PASSWORD_LENGTH = 8;
export const USERNAME_PATTERN = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/;

// Supabase hesapları e-posta ister; ekip ise kullanıcı adıyla giriyor.
// Bu adrese hiç posta gönderilmez, yalnızca kullanıcı adını taşır.
// Site adresi değişse bile bu değişmez: Supabase'deki hesaplar da taşınmazsa kimse giriş yapamaz.
const LOGIN_DOMAIN = 'cikmadanonce-teal.vercel.app';
const toLoginEmail = (username: string): string => `${username}@${LOGIN_DOMAIN}`;

export const cleanUsername = (value: string): string => value.trim().toLowerCase();

export const toAppUser = (user: User): AppUser => {
  const meta = user.user_metadata as Partial<Record<'username' | 'name' | 'role' | 'avatarColor', string>>;
  const username = meta.username || user.email?.split('@')[0] || 'kullanici';
  return {
    id: user.id,
    username,
    name: meta.name || username,
    role: meta.role || 'Ekip Üyesi',
    avatarColor: meta.avatarColor || '#4f83cc',
    createdAt: user.created_at,
  };
};

const explain = (error: { code?: string; name?: string; message: string }): string => {
  switch (error.code) {
    case 'invalid_credentials':
      return 'Kullanıcı adı veya şifre hatalı.';
    case 'user_already_exists':
    case 'email_exists':
      return 'Bu kullanıcı adı zaten alınmış.';
    case 'weak_password':
      return `Şifre çok zayıf. En az ${MIN_PASSWORD_LENGTH} karakterli, tahmini zor bir şifre seçin.`;
    case 'same_password':
      return 'Yeni şifre eskisiyle aynı olamaz.';
    case 'over_request_rate_limit':
      return 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar deneyin.';
    case 'email_not_confirmed':
      return 'Hesap henüz onaylı değil. Panel yöneticisi Supabase\'de "Confirm email" ayarını kapatmalı.';
    case 'signup_disabled':
      return 'Yeni kayıt şu an kapalı.';
  }
  if (error.name === 'AuthRetryableFetchError' || /fetch/i.test(error.message)) {
    return 'Buluta ulaşılamıyor. İnternetinizi kontrol edin ya da "Hesapsız devam et" ile bu cihazda çalışın.';
  }
  return `İşlem tamamlanamadı: ${error.message}`;
};

export type AuthResult = { ok: true } | { ok: false; message: string };

export const signIn = async (username: string, password: string, remember: boolean): Promise<AuthResult> => {
  setRememberMe(remember);
  const { error } = await getSupabase().auth.signInWithPassword({ email: toLoginEmail(username), password });
  return error ? { ok: false, message: explain(error) } : { ok: true };
};

export const signUp = async (
  username: string,
  password: string,
  profile: { name: string; role: string; avatarColor: string }
): Promise<AuthResult> => {
  setRememberMe(true);
  const { data, error } = await getSupabase().auth.signUp({
    email: toLoginEmail(username),
    password,
    options: { data: { username, ...profile } },
  });
  if (error) return { ok: false, message: explain(error) };
  if (!data.session) return { ok: false, message: explain({ code: 'email_not_confirmed', message: '' }) };
  return { ok: true };
};

export const signOut = async (): Promise<void> => {
  // Yalnızca bu cihazdaki oturum kapanır; internet yoksa da çalışır.
  await getSupabase().auth.signOut({ scope: 'local' });
};

export const changePassword = async (username: string, current: string, next: string): Promise<AuthResult> => {
  const check = await createThrowawayClient().auth.signInWithPassword({ email: toLoginEmail(username), password: current });
  if (check.error) {
    const message = check.error.code === 'invalid_credentials' ? 'Mevcut şifreniz hatalı.' : explain(check.error);
    return { ok: false, message };
  }
  const { error } = await getSupabase().auth.updateUser({ password: next });
  return error ? { ok: false, message: explain(error) } : { ok: true };
};
