import React, { useState } from 'react';
import { GameWall } from './GameWall';
import { cleanUsername, MIN_PASSWORD_LENGTH, signIn, signUp, USERNAME_PATTERN } from '../lib/auth';

interface AuthGateProps {
  /** Kayıtlı oturum henüz okunuyor */
  isCheckingSession: boolean;
  onContinueAsGuest: () => void;
}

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

export const AuthGate: React.FC<AuthGateProps> = ({ isCheckingSession, onContinueAsGuest }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState(() => localStorage.getItem('radar_last_username') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState(ROLES[0]);
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const isLogin = mode === 'login';

  const switchMode = () => {
    setMode(isLogin ? 'register' : 'login');
    setError(null);
    setPassword('');
    setConfirmPassword('');
  };

  // Şifreyi Supabase doğrular, site hiçbir yerde saklamaz.
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const clean = cleanUsername(username);
    if (!clean || !password) {
      setError('Kullanıcı adınızı ve şifrenizi yazın.');
      return;
    }
    setIsLoading(true);
    const result = await signIn(clean, password, rememberMe);
    setIsLoading(false);
    if (result.ok) localStorage.setItem('radar_last_username', clean);
    else setError(result.message);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const clean = cleanUsername(username);
    if (clean.length < 3 || clean.length > 30 || !USERNAME_PATTERN.test(clean)) {
      setError('Kullanıcı adı 3-30 karakter olmalı; harf (Türkçe karaktersiz), rakam ve aralarda . _ - içerebilir.');
      return;
    }
    if (!name.trim()) {
      setError('Adınızı ya da takma adınızı yazın.');
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalıdır.`);
      return;
    }
    if (password !== confirmPassword) {
      setError('Girdiğiniz şifreler birbiriyle eşleşmiyor.');
      return;
    }
    setIsLoading(true);
    const result = await signUp(clean, password, { name: name.trim(), role, avatarColor: DEFAULT_COLOR });
    setIsLoading(false);
    if (result.ok) localStorage.setItem('radar_last_username', clean);
    else setError(result.message);
  };

  if (isCheckingSession) return <div aria-busy="true" />;

  return (
    <main className="login">
      <GameWall />
      <div className="login-side">
        <p className="brand">Çıkmadan Önce</p>
        <h1>{isLogin ? 'Oyun ne zaman çıkıyor?' : 'Önce tanışalım'}</h1>
        {isLogin && <p>Rakiplerinizi, takviminizi ve yapılacakları ekibinizle buradan takip edin.</p>}

        <form onSubmit={isLogin ? handleLogin : handleRegister} className="form login-form" key={mode}>
          {error && (
            <div role="alert">
              <p className="warn">{error}</p>
              {isLogin && <p>28 Aralık 2026’dan önce açılan hesaplar geçersiz, yeniden kayıt olun.</p>}
            </div>
          )}
          <label>
            Kullanıcı adı
            <input
              type="text"
              required
              autoFocus={!username}
              autoComplete="username"
              autoCapitalize="none"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
          {!isLogin && (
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
            </>
          )}
          <div className="password">
            <label htmlFor="login-password">{isLogin ? 'Şifre' : `Şifre (en az ${MIN_PASSWORD_LENGTH} karakter)`}</label>
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoFocus={isLogin && !!username}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button type="button" className="link" onClick={() => setShowPassword((v) => !v)}>
              {showPassword ? 'Gizle' : 'Göster'}
            </button>
          </div>
          {!isLogin && (
            <label>
              Şifre, tekrar
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </label>
          )}
          {isLogin && (
            <label className="check">
              <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
              Bu cihazda açık kalsın
            </label>
          )}
          <button type="submit" className="btn main" disabled={isLoading}>
            {isLogin ? (isLoading ? 'Giriş yapılıyor' : 'Giriş yap') : isLoading ? 'Kaydediliyor' : 'Hesap aç'}
          </button>
        </form>

        <div className="login-alt">
          <p>
            {isLogin ? 'Hesabınız yok mu? ' : 'Hesabınız var mı? '}
            <button type="button" className="link" onClick={switchMode}>
              {isLogin ? 'Kayıt ol' : 'Girişe dön'}
            </button>
          </p>
          <p>
            <button type="button" className="link" onClick={onContinueAsGuest}>
              Hesapsız devam et
            </button>{' '}
            <span className="mute">Kayıtlar yalnızca bu cihazda durur.</span>
          </p>
        </div>
      </div>
    </main>
  );
};
