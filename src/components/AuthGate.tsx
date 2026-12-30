import React, { useState } from 'react';
import {
  cleanLogin, isRealEmail, LAST_LOGIN_KEY, passwordProblem, resendConfirmation, sendPasswordLink, signIn, signUp, type AuthResult,
} from '../lib/auth';
import { AuthScreen } from './AuthScreen';
import { NewPasswordFields } from './NewPasswordFields';

interface AuthGateProps {
  /** Kayıtlı oturum henüz okunuyor */
  isCheckingSession: boolean;
  /** E-postadaki bağlantı çalışmadıysa nedeni ya da hesabın silindiği */
  notice: string | null;
  /** Kullanıcı kendisi giriş yapınca e-postadaki bağlantının izi silinir */
  forgetMailLink: () => void;
  onContinueAsGuest: () => void;
}

type Mode = 'login' | 'register' | 'forgot';

const TITLES: Record<Mode, string> = {
  login: 'Oyun ne zaman çıkıyor?',
  register: 'Önce tanışalım',
  forgot: 'Şifrenizi yenileyelim',
};

const ROLES = [
  'Ekip lideri',
  'Programcı',
  'Oyun tasarımcısı',
  'Sanat ve modelleme',
  'Topluluk ve tanıtım',
  'Ses ve müzik',
];

// Renk ekranda kullanılmıyor, ama kullanıcı kaydında zorunlu.
const DEFAULT_COLOR = '#767676';
const BAD_EMAIL = 'E-posta adresinizi ad@ornek.com biçiminde yazın.';

export const AuthGate: React.FC<AuthGateProps> = ({ isCheckingSession, notice, forgetMailLink, onContinueAsGuest }) => {
  const [mode, setMode] = useState<Mode>('login');
  const [login, setLogin] = useState(() => localStorage.getItem(LAST_LOGIN_KEY) || '');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState(ROLES[0]);
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  /** Posta gönderildiyse kime ve ne için */
  const [mail, setMail] = useState<{ to: string; kind: 'confirm' | 'password' } | null>(null);
  const [isResent, setIsResent] = useState(false);

  const isLogin = mode === 'login';

  const openMode = (next: Mode) => {
    setMode(next);
    setMail(null);
    setIsResent(false);
    setError(null);
    setPassword('');
    setRepeat('');
  };

  const run = async (action: () => Promise<AuthResult>): Promise<AuthResult> => {
    forgetMailLink();
    setError(null);
    setIsLoading(true);
    const result = await action();
    setIsLoading(false);
    if (!result.ok) setError(result.message);
    return result;
  };

  // Şifreyi Supabase doğrular, site hiçbir yerde saklamaz.
  const handleLogin = async () => {
    const clean = cleanLogin(login);
    const result = await run(() => signIn(clean, password, rememberMe));
    if (result.ok) {
      if (rememberMe) localStorage.setItem(LAST_LOGIN_KEY, clean);
      else localStorage.removeItem(LAST_LOGIN_KEY);
    } else if (result.isUnconfirmed) setMail({ to: clean, kind: 'confirm' });
  };

  const handleRegister = async () => {
    const email = cleanLogin(login);
    const problem = !isRealEmail(email)
      ? BAD_EMAIL
      : !name.trim()
      ? 'Adınızı ya da takma adınızı yazın.'
      : passwordProblem(password, repeat);
    if (problem) {
      setError(problem);
      return;
    }
    const result = await run(() => signUp(email, password, { name: name.trim(), role, avatarColor: DEFAULT_COLOR }));
    if (!result.ok) return;
    localStorage.setItem(LAST_LOGIN_KEY, email);
    if (result.isPending) setMail({ to: email, kind: 'confirm' });
  };

  const handleForgot = async () => {
    const email = cleanLogin(login);
    if (!isRealEmail(email)) {
      setError(
        email.includes('@')
          ? BAD_EMAIL
          : 'Kullanıcı adına posta gönderilemez, e-postanızı yazın. Hesabınıza e-posta eklemediyseniz, girişinizin açık olduğu bir cihazda “Hesap” bölümünden ekleyebilirsiniz.'
      );
      return;
    }
    const result = await run(() => sendPasswordLink(email));
    if (result.ok) setMail({ to: email, kind: 'password' });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void { login: handleLogin, register: handleRegister, forgot: handleForgot }[mode]();
  };

  const resend = async () => {
    if (!mail) return;
    setIsResent(false);
    const result = await run(() => (mail.kind === 'confirm' ? resendConfirmation(mail.to) : sendPasswordLink(mail.to)));
    setIsResent(result.ok);
  };

  if (isCheckingSession) return <div aria-busy="true" />;

  if (mail) {
    return (
      <AuthScreen title="Postanıza bakın">
        {error && <p className="warn" role="alert">{error}</p>}
        <p>
          {mail.kind === 'confirm' ? (
            <><strong>{mail.to}</strong> adresine gelen bağlantıyı açın, hesabınız hazır olacak.</>
          ) : (
            <>Bu adresle açılmış bir hesap varsa <strong>{mail.to}</strong> adresine bağlantı gönderdik. Bağlantıyı açıp yeni şifrenizi yazın.</>
          )}
        </p>
        <p>
          Gelmediyse istenmeyen posta klasörüne bakın ya da <a href="/yardim" target="_blank">yardıma</a> göz atın.
          {mail.kind === 'confirm' && ' Orada da yoksa bu adresle daha önce hesap açmış olabilirsiniz.'}
        </p>
        <div className="login-alt">
          <p>
            <button type="button" className="link" disabled={isLoading} onClick={() => void resend()}>
              {isLoading ? 'Gönderiliyor' : 'Yeniden gönder'}
            </button>
            {isResent && <span role="status"> Yeniden gönderildi.</span>}
          </p>
          <p>
            <button type="button" className="link" onClick={() => openMode('login')}>
              Girişe dön
            </button>
          </p>
        </div>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title={TITLES[mode]}>
      {isLogin && <p>Rakiplerinizi, takviminizi ve yapılacakları ekibinizle buradan takip edin.</p>}
      {mode === 'forgot' && <p>E-postanızı yazın, size bir bağlantı gönderelim.</p>}

      <form onSubmit={submit} className="form login-form" key={mode}>
        {notice && !error && <p role="status">{notice}</p>}
        {error && <p className="warn" role="alert">{error}</p>}
        <label>
          {isLogin ? 'E-posta ya da kullanıcı adı' : 'E-posta'}
          <input
            type={isLogin ? 'text' : 'email'}
            inputMode="email"
            required
            autoFocus={!login}
            autoComplete={isLogin ? 'username' : 'email'}
            autoCapitalize="none"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
          />
          {mode === 'register' && <small>Giriş ve şifre yenileme için. Ekip arkadaşlarınıza gösterilmez.</small>}
        </label>

        {mode === 'register' && (
          <>
            <label>
              Adınız ya da takma adınız
              <input type="text" required autoComplete="nickname" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label>
              Ekipteki göreviniz
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </label>
            <NewPasswordFields
              label="Şifre"
              password={password}
              setPassword={setPassword}
              repeat={repeat}
              setRepeat={setRepeat}
            />
          </>
        )}

        {isLogin && (
          <>
            <div className="password">
              <label htmlFor="login-password">Şifre</label>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoFocus={!!login}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button type="button" className="link" onClick={() => setShowPassword((v) => !v)}>
                {showPassword ? 'Gizle' : 'Göster'}
              </button>
            </div>
            <label className="check">
              <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
              Bu cihazda açık kalsın
            </label>
          </>
        )}

        <button type="submit" className="btn main" disabled={isLoading}>
          {mode === 'login' && (isLoading ? 'Giriş yapılıyor' : 'Giriş yap')}
          {mode === 'register' && (isLoading ? 'Kaydediliyor' : 'Hesap aç')}
          {mode === 'forgot' && (isLoading ? 'Gönderiliyor' : 'Bağlantı gönder')}
        </button>
      </form>

      <div className="login-alt">
        {isLogin && (
          <p>
            <button type="button" className="link" onClick={() => openMode('forgot')}>
              Şifremi unuttum
            </button>
          </p>
        )}
        <p>
          {mode === 'login' && 'Hesabınız yok mu? '}
          {mode === 'register' && 'Hesabınız var mı? '}
          <button type="button" className="link" onClick={() => openMode(isLogin ? 'register' : 'login')}>
            {isLogin ? 'Kayıt ol' : 'Girişe dön'}
          </button>
        </p>
        <p>
          <button type="button" className="link" onClick={onContinueAsGuest}>
            Hesapsız devam et
          </button>{' '}
          <span className="mute">Kayıtlar yalnızca bu cihazda durur.</span>
        </p>
        <p>
          <a href="/yardim" target="_blank">Yardım</a> · <a href="/gizlilik" target="_blank">Gizlilik</a>
        </p>
      </div>
    </AuthScreen>
  );
};
