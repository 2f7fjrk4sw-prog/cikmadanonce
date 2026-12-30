// E-postadaki bağlantı siteyi #access_token=...&type=recovery ya da #error_code=... ile açar.
// Supabase istemcisi adres satırını temizlediği için bu bilgi ondan önce, dosya yüklenirken okunur.

const RECOVERY_KEY = 'radar_new_password';

const readLanding = (): string | null => {
  const params = new URLSearchParams(window.location.hash.slice(1));
  if (params.has('error') || params.has('error_code')) {
    window.history.replaceState(null, '', window.location.pathname);
    return 'E-postadaki bağlantının süresi dolmuş ya da bağlantı daha önce kullanılmış. Yeni bir bağlantı isteyin.';
  }
  // Supabase'de "Secure email change" açıksa eski adresin de onaylaması beklenir; adres henüz değişmemiştir.
  if (params.has('message')) {
    window.history.replaceState(null, '', window.location.pathname);
    return 'E-posta adresiniz henüz eklenmedi, eski adresinizin de onaylaması bekleniyor. Hesabınızı kullanıcı adıyla açtıysanız site yöneticisine haber verin.';
  }
  if (!params.has('access_token')) return null;
  // Sayfa yenilense de yeni şifre ekranı kaybolmasın diye sekme boyunca hatırlanır.
  if (params.get('type') === 'recovery') sessionStorage.setItem(RECOVERY_KEY, '1');
  if (params.get('type') === 'email_change') {
    return 'E-posta adresiniz kaydedildi. Bundan sonra bu adresle giriş yapın.';
  }
  return null;
};

/** E-postadaki bağlantıyla gelindiyse gösterilecek yazı */
export const landingNotice: string | null = readLanding();

export const isPasswordRecovery = (): boolean => sessionStorage.getItem(RECOVERY_KEY) === '1';
export const endPasswordRecovery = (): void => sessionStorage.removeItem(RECOVERY_KEY);
