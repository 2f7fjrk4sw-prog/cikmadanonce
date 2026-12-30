import React, { useEffect, useState } from 'react';
import type { AppUser } from '../types';
import { changeEmail, changePassword, cleanLogin, isRealEmail, passwordProblem, refreshUser } from '../lib/auth';
import { Modal } from './Modal';
import { NewPasswordFields } from './NewPasswordFields';

interface FormState {
  error: string | null;
  done: string | null;
  isSaving: boolean;
}

const IDLE: FormState = { error: null, done: null, isSaving: false };

const Outcome: React.FC<{ state: FormState }> = ({ state }) => (
  <>
    {state.error && <p className="warn" role="alert">{state.error}</p>}
    {state.done && <p role="status">{state.done}</p>}
  </>
);

const EmailForm: React.FC<{ user: AppUser }> = ({ user }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [state, setState] = useState(IDLE);
  const hasEmail = isRealEmail(user.email);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = cleanLogin(email);
    if (!isRealEmail(clean) || clean === user.email) {
      setState({ ...IDLE, error: clean === user.email ? 'Hesabınız zaten bu adresle kayıtlı.' : 'E-posta adresinizi ad@ornek.com biçiminde yazın.' });
      return;
    }
    setState({ ...IDLE, isSaving: true });
    const result = await changeEmail(user, password, clean);
    if (!result.ok) {
      setState({ ...IDLE, error: result.message });
      return;
    }
    setPassword('');
    setState({
      ...IDLE,
      done: result.isPending
        ? `${clean} adresine bağlantı gönderdik. Bağlantıyı açınca bu adresle giriş yapacaksınız.`
        : 'E-posta adresiniz kaydedildi. Bundan sonra bu adresle giriş yapın.',
    });
  };

  return (
    <form onSubmit={save} className="form email-form">
      <h3>E-posta</h3>
      <p>
        {hasEmail
          ? user.email
          : 'Hesabınızda e-posta yok. Eklemezseniz şifrenizi unuttuğunuzda hesabınıza geri dönemezsiniz.'}
      </p>
      <Outcome state={state} />
      <label>
        {hasEmail ? 'Yeni e-posta' : 'E-posta adresiniz'}
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label>
        Şifreniz
        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <div className="form-end">
        <button type="submit" className="btn main" disabled={state.isSaving}>
          {state.isSaving ? 'Kaydediliyor' : hasEmail ? 'E-postayı değiştir' : 'E-postayı ekle'}
        </button>
      </div>
    </form>
  );
};

const PasswordForm: React.FC<{ user: AppUser }> = ({ user }) => {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [state, setState] = useState(IDLE);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = passwordProblem(password, repeat);
    if (problem) {
      setState({ ...IDLE, error: problem });
      return;
    }
    setState({ ...IDLE, isSaving: true });
    const result = await changePassword(user, current, password);
    if (!result.ok) {
      setState({ ...IDLE, error: result.message });
      return;
    }
    setCurrent('');
    setPassword('');
    setRepeat('');
    setState({ ...IDLE, done: 'Şifreniz değiştirildi.' });
  };

  return (
    <form onSubmit={save} className="form password-form">
      <h3>Şifre</h3>
      <Outcome state={state} />
      <label>
        Mevcut şifre
        <input
          type="password"
          required
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
      </label>
      <NewPasswordFields
        label="Yeni şifre"
        password={password}
        setPassword={setPassword}
        repeat={repeat}
        setRepeat={setRepeat}
      />
      <div className="form-end">
        <button type="submit" className="btn main" disabled={state.isSaving}>
          {state.isSaving ? 'Kaydediliyor' : 'Şifreyi kaydet'}
        </button>
      </div>
    </form>
  );
};

export const AccountModal: React.FC<{ user: AppUser; onClose: () => void }> = ({ user, onClose }) => {
  useEffect(() => {
    void refreshUser();
  }, []);

  return (
    <Modal title="Hesap" onClose={onClose}>
      <EmailForm user={user} />
      <PasswordForm user={user} />
    </Modal>
  );
};
