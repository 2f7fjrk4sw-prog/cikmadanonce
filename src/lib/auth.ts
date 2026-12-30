import type { User } from '@supabase/supabase-js';
import type { AppUser } from '../types';
import { createThrowawayClient, getSupabase, setRememberMe } from './supabase';

export const MIN_PASSWORD_LENGTH = 8;
/** Giriş ekranında hazır gelen son e-posta ya da kullanıcı adı */
export const LAST_LOGIN_KEY = 'radar_last_username';

// 30 Aralık 2026'ya kadar hesaplar kullanıcı adıyla açılıyordu. O hesaplar Supabase'de bu uydurma
// adresi taşır; bu adrese posta gitmez. Hesabına gerçek e-posta ekleyen artık onunla girer.
// Site adresi değişse bile bu değişmez: Supabase'deki hesaplar da taşınmazsa kimse giriş yapamaz.
const LOGIN_DOMAIN = 'cikmadanonce-teal.vercel.app';

export const cleanLogin = (value: string): string => value.trim().toLowerCase();
const toLoginEmail = (login: string): string => (login.includes('@') ? login : `${login}@${LOGIN_DOMAIN}`);

/** Posta gidebilecek bir adres mi? Kullanıcı adıyla açılmış hesapların uydurma adresi sayılmaz. */
export const isRealEmail = (value: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && !value.endsWith(`@${LOGIN_DOMAIN}`);

export const toAppUser = (user: User): AppUser => {
  const meta = user.user_metadata as Partial<Record<'username' | 'name' | 'role' | 'avatarColor', string>>;
  return {
    id: user.id,
    email: user.email ?? '',
    name: meta.name || meta.username || 'Adsız',
    role: meta.role || 'Ekip Üyesi',
    avatarColor: meta.avatarColor || '#4f83cc',
    createdAt: user.created_at,
  };
};

/** Şifre uygunsa null, değilse kullanıcıya gösterilecek yazı */
export const passwordProblem = (password: string, repeat: string): string | null => {
  if (password.length < MIN_PASSWORD_LENGTH) return `Şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalıdır.`;
  if (password !== repeat) return 'Girdiğiniz şifreler birbiriyle eşleşmiyor.';
  return null;
};

interface AuthFailure {
  code?: string;
  name?: string;
  status?: number;
  message: string;
}

const NO_MAIL = 'Site şu an posta gönderemiyor. Daha sonra yeniden deneyin.';

const explain = (error: AuthFailure): string => {
  switch (error.code) {
    case 'invalid_credentials':
      return 'E-posta, kullanıcı adı ya da şifre hatalı.';
    case 'user_already_exists':
    case 'email_exists':
      return 'Bu e-postayla açılmış bir hesap zaten var.';
    case 'email_address_invalid':
    case 'validation_failed':
      return 'Bu e-posta adresi kabul edilmedi. Yazımını kontrol edin.';
    case 'weak_password':
      return `Şifre çok zayıf. En az ${MIN_PASSWORD_LENGTH} karakterli, tahmini zor bir şifre seçin.`;
    case 'same_password':
      return 'Yeni şifre eskisiyle aynı olamaz.';
    case 'over_request_rate_limit':
      return 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar deneyin.';
    case 'over_email_send_rate_limit':
      return 'Çok sık posta istendi. Biraz bekleyip yeniden deneyin.';
    case 'email_address_not_authorized':
      return NO_MAIL;
    case 'email_not_confirmed':
      return 'Bu hesabın e-postası henüz onaylanmadı.';
    case 'signup_disabled':
      return 'Yeni kayıt şu an kapalı.';
  }
  if (error.name === 'AuthRetryableFetchError' || /fetch/i.test(error.message)) {
    return 'Buluta ulaşılamıyor. İnternetinizi kontrol edin ya da "Hesapsız devam et" ile bu cihazda çalışın.';
  }
  return `İşlem tamamlanamadı: ${error.message}`;
};

export type AuthResult =
  /** isPending: iş, e-postadaki bağlantı açılınca bitecek */
  | { ok: true; isPending: boolean }
  | { ok: false; message: string; isUnconfirmed: boolean };

const DONE: AuthResult = { ok: true, isPending: false };
const PENDING: AuthResult = { ok: true, isPending: true };
const fail = (error: AuthFailure): AuthResult => ({
  ok: false, message: explain(error), isUnconfirmed: error.code === 'email_not_confirmed',
});

/** Posta gönderen işlemler: posta sunucusu bozuksa Supabase 500 döner, istemci bunu bağlantı hatası sanır. */
const failMail = (error: AuthFailure): AuthResult =>
  error.status === 500 ? { ok: false, message: NO_MAIL, isUnconfirmed: false } : fail(error);

/** E-postadaki bağlantının açacağı adres */
const siteUrl = (): string => `${window.location.origin}/`;

export const signIn = async (login: string, password: string, remember: boolean): Promise<AuthResult> => {
  setRememberMe(remember);
  const { error } = await getSupabase().auth.signInWithPassword({ email: toLoginEmail(login), password });
  return error ? fail(error) : DONE;
};

export const signUp = async (
  email: string,
  password: string,
  profile: { name: string; role: string; avatarColor: string }
): Promise<AuthResult> => {
  setRememberMe(true);
  const { data, error } = await getSupabase().auth.signUp({
    email,
    password,
    options: { data: profile, emailRedirectTo: siteUrl() },
  });
  if (error) return failMail(error);
  return data.session ? DONE : PENDING;
};

export const resendConfirmation = async (email: string): Promise<AuthResult> => {
  const { error } = await getSupabase().auth.resend({ type: 'signup', email, options: { emailRedirectTo: siteUrl() } });
  return error ? failMail(error) : PENDING;
};

export const sendPasswordLink = async (email: string): Promise<AuthResult> => {
  const { error } = await getSupabase().auth.resetPasswordForEmail(email, { redirectTo: siteUrl() });
  return error ? failMail(error) : PENDING;
};

/** E-posta başka bir cihazda onaylandıysa bu cihazdaki eski adresi yeniler. İnternet yoksa bir şey değişmez. */
export const refreshUser = async (): Promise<void> => {
  await getSupabase().auth.refreshSession();
};

export const signOut = async (): Promise<void> => {
  // Yalnızca bu cihazdaki oturum kapanır; internet yoksa da çalışır.
  await getSupabase().auth.signOut({ scope: 'local' });
};

/** E-postadaki bağlantıyla gelen kişi için: eski şifre sorulmaz, diğer cihazlardaki oturumlar kapanır. */
export const setNewPassword = async (password: string): Promise<AuthResult> => {
  const { error } = await getSupabase().auth.updateUser({ password });
  if (error) return fail(error);
  await getSupabase().auth.signOut({ scope: 'others' });
  return DONE;
};

const checkPassword = async (user: AppUser, password: string): Promise<AuthResult> => {
  const { error } = await createThrowawayClient().auth.signInWithPassword({ email: user.email, password });
  if (!error) return DONE;
  return error.code === 'invalid_credentials'
    ? { ok: false, message: 'Mevcut şifreniz hatalı.', isUnconfirmed: false }
    : fail(error);
};

export const changePassword = async (user: AppUser, current: string, next: string): Promise<AuthResult> => {
  const check = await checkPassword(user, current);
  if (!check.ok) return check;
  const { error } = await getSupabase().auth.updateUser({ password: next });
  return error ? fail(error) : DONE;
};

/** Hesabı kalıcı olarak siler. supabase/hesap-silme.sql çalıştırılmış olmalı. */
export const deleteAccount = async (user: AppUser, password: string): Promise<AuthResult> => {
  const check = await checkPassword(user, password);
  if (!check.ok) return check;
  const { error } = await getSupabase().rpc('delete_my_account');
  if (!error) return DONE;
  if (error.code === 'PGRST202') {
    return { ok: false, message: 'Hesap silme sitede henüz açılmadı. Site yöneticisine haber verin.', isUnconfirmed: false };
  }
  return fail(error);
};

export const changeEmail = async (user: AppUser, password: string, email: string): Promise<AuthResult> => {
  const check = await checkPassword(user, password);
  if (!check.ok) return check;
  const { data, error } = await getSupabase().auth.updateUser({ email }, { emailRedirectTo: siteUrl() });
  if (error) return failMail(error);
  return data.user.email === email ? DONE : PENDING;
};
