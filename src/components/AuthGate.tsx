import React, { useState } from 'react';
import {
  Lock,
  User,
  UserPlus,
  KeyRound,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertCircle,
  LogIn,
  Sparkles,
} from 'lucide-react';
import { cleanUsername, MIN_PASSWORD_LENGTH, signIn, signUp, USERNAME_PATTERN } from '../lib/auth';

interface AuthGateProps {
  /** Kayıtlı oturum henüz okunuyor */
  isCheckingSession: boolean;
  onContinueAsGuest: () => void;
}

const AVATAR_COLORS = [
  '#58a6ff', // Mavi
  '#3fb950', // Yeşil
  '#d29922', // Sarı / Altın
  '#f85149', // Kırmızı
  '#a371f7', // Mor
  '#f0883e', // Turuncu
];

const ROLES = [
  'Proje Lideri / Yönetmen',
  'Baş Geliştirici (Lead Dev)',
  'Oyun Programcısı',
  'Oyun Tasarımcısı (Game Designer)',
  '3D / Sanat & Modelleme',
  'Topluluk & Pazarlama',
  'Ses & Müzik Tasarımı',
];

export const AuthGate: React.FC<AuthGateProps> = ({
  isCheckingSession,
  onContinueAsGuest,
}) => {
  // Mode: 'login' or 'register'
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Login form state
  const [loginUsername, setLoginUsername] = useState(() => {
    return localStorage.getItem('radar_last_username') || '';
  });
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Register form state
  const [regUsername, setRegUsername] = useState('');
  const [regName, setRegName] = useState('');
  const [regRole, setRegRole] = useState(ROLES[0]);
  const [regAvatarColor, setRegAvatarColor] = useState(AVATAR_COLORS[0]);
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  // Giriş: şifreyi Supabase doğrular, site hiçbir yerde saklamaz.
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const username = cleanUsername(loginUsername);
    if (!username || !loginPassword) {
      setLoginError('Lütfen kullanıcı adı ve şifrenizi girin.');
      return;
    }
    setIsLoading(true);
    const result = await signIn(username, loginPassword, rememberMe);
    setIsLoading(false);
    if (result.ok) localStorage.setItem('radar_last_username', username);
    else setLoginError(result.message);
  };

  // Kayıt
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    const username = cleanUsername(regUsername);
    const name = regName.trim();
    if (username.length < 3 || username.length > 30 || !USERNAME_PATTERN.test(username)) {
      setRegError('Kullanıcı adı 3-30 karakter olmalı; harf (Türkçe karaktersiz), rakam ve aralarda . _ - içerebilir.');
      return;
    }
    if (!name) {
      setRegError('Lütfen adınızı veya takma adınızı girin.');
      return;
    }
    if (regPassword.length < MIN_PASSWORD_LENGTH) {
      setRegError(`Şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalıdır.`);
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError('Girdiğiniz şifreler birbiriyle eşleşmiyor.');
      return;
    }
    setIsLoading(true);
    const result = await signUp(username, regPassword, { name, role: regRole, avatarColor: regAvatarColor });
    setIsLoading(false);
    if (result.ok) localStorage.setItem('radar_last_username', username);
    else setRegError(result.message);
  };

  if (isCheckingSession) {
    return <div className="login-screen-wrap" aria-busy="true" />;
  }

  return (
      <div className="login-screen-wrap">
        <div className="login-card">
          {/* Header */}
          <div className="login-header">
            <div className="login-icon-box">
              <Lock size={22} />
            </div>
            <h1 className="login-title">Oyun Lansman Paneli</h1>
            <p className="login-desc">
              Oyun geliştirme ekibinizle çıkış tarihini, yapılacakları ve tanıtım planını tek yerden yönetin.
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="auth-mode-tabs">
            <button
              type="button"
              className={`auth-tab-btn ${authMode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('login');
                setLoginError(null);
              }}
            >
              <LogIn size={14} />
              <span>Giriş Yap</span>
            </button>
            <button
              type="button"
              className={`auth-tab-btn ${authMode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('register');
                setRegError(null);
              }}
            >
              <UserPlus size={14} />
              <span>Yeni Kayıt Ol</span>
            </button>
          </div>

          {/* Tab 1: LOGIN FORM */}
          {authMode === 'login' && (
            <form onSubmit={handleLogin} className="login-form">
              {loginError && (
                <div className="login-error-alert">
                  <AlertCircle size={15} />
                  <span>{loginError}</span>
                </div>
              )}

              <div className="login-input-group">
                <label>Kullanıcı Adı</label>
                <div className="login-input-wrapper">
                  <User size={16} className="input-ico-left" />
                  <input 
                    type="text"
                    required
                    autoFocus={!loginUsername}
                    autoComplete="username"
                    placeholder="Kullanıcı adınızı girin..."
                    value={loginUsername}
                    onChange={(e) => {
                      setLoginUsername(e.target.value);
                      if (loginError) setLoginError(null);
                    }}
                    className="login-password-input"
                  />
                </div>
              </div>

              <div className="login-input-group">
                <label>Şifre</label>
                <div className="login-input-wrapper">
                  <KeyRound size={16} className="input-ico-left" />
                  <input 
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    autoFocus={!!loginUsername}
                    autoComplete="current-password"
                    placeholder="Şifrenizi girin..."
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      if (loginError) setLoginError(null);
                    }}
                    className="login-password-input"
                  />
                  <button 
                    type="button" 
                    className="input-eye-btn"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    title={showLoginPassword ? 'Gizle' : 'Göster'}
                  >
                    {showLoginPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="login-options-row">
                <label className="remember-label">
                  <input 
                    type="checkbox" 
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>Beni bu cihazda hatırla (Otomatik Giriş)</span>
                </label>
              </div>

              <button type="submit" className="login-submit-btn" disabled={isLoading}>
                <ShieldCheck size={16} />
                <span>{isLoading ? 'Giriş Yapılıyor...' : 'Panele Giriş Yap'}</span>
              </button>

              <div className="login-footer-hint">
                <span>Hesabınız yok mu?{' '}
                  <button 
                    type="button" 
                    className="link-inline-btn"
                    onClick={() => setAuthMode('register')}
                  >
                    Buradan hemen kayıt olun
                  </button>
                </span>
                <span className="hint-sub">Panel yenilendi: eski hesaplar geçerli değil, bir kez yeniden kayıt olun.</span>
              </div>
            </form>
          )}

          {/* Tab 2: REGISTER FORM */}
          {authMode === 'register' && (
            <form onSubmit={handleRegister} className="login-form">
              {regError && (
                <div className="login-error-alert">
                  <AlertCircle size={15} />
                  <span>{regError}</span>
                </div>
              )}

              <div className="login-input-group">
                <label>Kullanıcı Adı (Girişte kullanılacak)</label>
                <div className="login-input-wrapper">
                  <User size={16} className="input-ico-left" />
                  <input 
                    type="text"
                    required
                    autoFocus
                    placeholder="Örn: baran veya dev_lead"
                    value={regUsername}
                    onChange={(e) => {
                      setRegUsername(e.target.value);
                      if (regError) setRegError(null);
                    }}
                    className="login-password-input"
                  />
                </div>
              </div>

              <div className="login-input-group">
                <label>Görünen Ad Soyad / Takma Ad</label>
                <div className="login-input-wrapper">
                  <Sparkles size={16} className="input-ico-left" />
                  <input 
                    type="text"
                    required
                    placeholder="Örn: Baran Deniz"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    className="login-password-input"
                  />
                </div>
              </div>

              <div className="login-input-group">
                <label>Ekip Rolü / Görevi</label>
                <select 
                  value={regRole} 
                  onChange={(e) => setRegRole(e.target.value)}
                  className="login-select"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              <div className="login-input-group">
                <label>Avatar Profil Rengi</label>
                <div className="color-picker-row">
                  {AVATAR_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      className={`color-dot-opt ${regAvatarColor === col ? 'selected' : ''}`}
                      style={{ backgroundColor: col }}
                      onClick={() => setRegAvatarColor(col)}
                      title={col}
                    />
                  ))}
                </div>
              </div>

              <div className="login-input-group">
                <label>Şifre (En az {MIN_PASSWORD_LENGTH} karakter)</label>
                <div className="login-input-wrapper">
                  <KeyRound size={16} className="input-ico-left" />
                  <input 
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    placeholder="Güvenli bir şifre belirleyin..."
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="login-password-input"
                  />
                  <button 
                    type="button" 
                    className="input-eye-btn"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    title={showRegPassword ? 'Gizle' : 'Göster'}
                  >
                    {showRegPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="login-input-group">
                <label>Şifre Tekrar</label>
                <div className="login-input-wrapper">
                  <KeyRound size={16} className="input-ico-left" />
                  <input 
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    placeholder="Şifrenizi tekrar girin..."
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    className="login-password-input"
                  />
                </div>
              </div>

              <button type="submit" className="login-submit-btn" disabled={isLoading}>
                <UserPlus size={16} />
                <span>{isLoading ? 'Kaydediliyor...' : 'Kayıt Ol ve Giriş Yap'}</span>
              </button>

              <div className="login-footer-hint">
                <span>Zaten hesabınız var mı?{' '}
                  <button 
                    type="button" 
                    className="link-inline-btn"
                    onClick={() => setAuthMode('login')}
                  >
                    Giriş yapın
                  </button>
                </span>
              </div>
            </form>
          )}

          <div className="guest-row">
            <button type="button" className="link-inline-btn" onClick={onContinueAsGuest}>
              Hesapsız devam et
            </button>
            <span className="hint-sub">Kayıtlar yalnızca bu cihazda durur, ekiple paylaşılmaz.</span>
          </div>
        </div>
      </div>
  );
};
