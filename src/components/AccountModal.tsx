import React, { useEffect, useState } from 'react';
import type { AppUser } from '../types';
import {
  changeEmail, changePassword, cleanLogin, deleteAccount, isRealEmail, passwordProblem, refreshUser, type AuthResult,
} from '../lib/auth';
import { Modal } from './Modal';
import { NewPasswordFields } from './NewPasswordFields';

type Part = 'email' | 'password' | 'delete';

interface PartFormProps {
  user: AppUser;
  onCancel: () => void;
  /** İş bitince form kapanır, yazı satırın altında kalır */
  onDone: (message: string) => void;
}

const useSaving = () => {
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const run = async (action: () => Promise<AuthResult>): Promise<AuthResult> => {
    setError(null);
    setIsSaving(true);
    const result = await action();
    setIsSaving(false);
    if (!result.ok) setError(result.message);
    return result;
  };
  return { error, setError, isSaving, run };
};

const CurrentPassword: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
}> = ({ label, value, onChange, autoFocus }) => (
  <label>
    {label}
    <input
      type="password"
      required
      autoFocus={autoFocus}
      autoComplete="current-password"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </label>
);

const EmailForm: React.FC<PartFormProps> = ({ user, onCancel, onDone }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { error, setError, isSaving, run } = useSaving();

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = cleanLogin(email);
    if (!isRealEmail(clean) || clean === user.email) {
      setError(
        clean === user.email ? 'Hesabınız zaten bu adresle kayıtlı.' : 'E-posta adresinizi ad@ornek.com biçiminde yazın.'
      );
      return;
    }
    const result = await run(() => changeEmail(user, password, clean));
    if (!result.ok) return;
    onDone(
      result.isPending
        ? `${clean} adresine bağlantı gönderdik. Bağlantıyı açınca bu adresle giriş yapacaksınız.`
        : 'E-posta adresiniz kaydedildi. Bundan sonra bu adresle giriş yapın.'
    );
  };

  return (
    <form onSubmit={save} className="form email-form">
      {error && <p className="warn" role="alert">{error}</p>}
      <label>
        {isRealEmail(user.email) ? 'Yeni e-posta' : 'E-posta adresiniz'}
        <input
          type="email"
          required
          autoFocus
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <CurrentPassword label="Şifreniz" value={password} onChange={setPassword} />
      <div className="form-end">
        <button type="submit" className="btn main" disabled={isSaving}>
          {isSaving ? 'Kaydediliyor' : 'E-postayı kaydet'}
        </button>
        <button type="button" className="link" onClick={onCancel}>Vazgeç</button>
      </div>
    </form>
  );
};

const PasswordForm: React.FC<PartFormProps> = ({ user, onCancel, onDone }) => {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const { error, setError, isSaving, run } = useSaving();

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = passwordProblem(password, repeat);
    if (problem) {
      setError(problem);
      return;
    }
    const result = await run(() => changePassword(user, current, password));
    if (result.ok) onDone('Şifreniz değiştirildi.');
  };

  return (
    <form onSubmit={save} className="form password-form">
      {error && <p className="warn" role="alert">{error}</p>}
      <CurrentPassword label="Mevcut şifre" value={current} onChange={setCurrent} autoFocus />
      <NewPasswordFields
        label="Yeni şifre"
        password={password}
        setPassword={setPassword}
        repeat={repeat}
        setRepeat={setRepeat}
      />
      <div className="form-end">
        <button type="submit" className="btn main" disabled={isSaving}>
          {isSaving ? 'Kaydediliyor' : 'Şifreyi kaydet'}
        </button>
        <button type="button" className="link" onClick={onCancel}>Vazgeç</button>
      </div>
    </form>
  );
};

const DeleteForm: React.FC<{ user: AppUser; onCancel: () => void; onDeleted: () => void }> = ({
  user,
  onCancel,
  onDeleted,
}) => {
  const [password, setPassword] = useState('');
  const { error, isSaving, run } = useSaving();

  const remove = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await run(() => deleteAccount(user, password));
    if (result.ok) onDeleted();
  };

  return (
    <form onSubmit={remove} className="form delete-form">
      <p>
        Hesabınız ve tek üyesi olduğunuz ekipler kalıcı olarak silinir, geri getirilemez. Başka üyesi olan ekipler kalır;
        kurucusu sizseniz ekip en eski üyeye geçer.
      </p>
      {error && <p className="warn" role="alert">{error}</p>}
      <CurrentPassword label="Onaylamak için şifreniz" value={password} onChange={setPassword} autoFocus />
      <div className="form-end">
        <button type="submit" className="btn danger" disabled={isSaving}>
          {isSaving ? 'Siliniyor' : 'Hesabımı kalıcı olarak sil'}
        </button>
        <button type="button" className="link" onClick={onCancel}>Vazgeç</button>
      </div>
    </form>
  );
};

interface AccountModalProps {
  user: AppUser;
  onClose: () => void;
  onDeleted: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({ user, onClose, onDeleted }) => {
  const [open, setOpen] = useState<Part | null>(null);
  const [done, setDone] = useState<{ part: Part; message: string } | null>(null);
  const hasEmail = isRealEmail(user.email);

  useEffect(() => {
    void refreshUser();
  }, []);

  const show = (part: Part) => {
    setOpen(part);
    setDone(null);
  };
  const close = () => setOpen(null);
  const finish = (part: Part) => (message: string) => {
    setOpen(null);
    setDone({ part, message });
  };
  const doneText = (part: Part) => done?.part === part && <p role="status">{done.message}</p>;

  return (
    <Modal title="Hesap" onClose={onClose}>
      <ul className="account">
        <li>
          <div className="account-row">
            <div>
              <strong>E-posta</strong>
              <span className="account-email">{hasEmail ? user.email : 'Eklenmemiş'}</span>
            </div>
            {open !== 'email' && (
              <button type="button" className="link" onClick={() => show('email')}>
                {hasEmail ? 'E-postayı değiştir' : 'E-posta ekle'}
              </button>
            )}
          </div>
          {!hasEmail && done?.part !== 'email' && <p>Eklemezseniz şifrenizi unuttuğunuzda hesabınıza geri dönemezsiniz.</p>}
          {doneText('email')}
          {open === 'email' && <EmailForm user={user} onCancel={close} onDone={finish('email')} />}
        </li>
        <li>
          <div className="account-row">
            <strong>Şifre</strong>
            {open !== 'password' && (
              <button type="button" className="link" onClick={() => show('password')}>
                Şifreyi değiştir
              </button>
            )}
          </div>
          {doneText('password')}
          {open === 'password' && <PasswordForm user={user} onCancel={close} onDone={finish('password')} />}
        </li>
        <li>
          {open === 'delete' ? (
            <>
              <strong>Hesabı sil</strong>
              <DeleteForm user={user} onCancel={close} onDeleted={onDeleted} />
            </>
          ) : (
            <button type="button" className="link" onClick={() => show('delete')}>
              Hesabımı sil
            </button>
          )}
        </li>
      </ul>
    </Modal>
  );
};
