import React, { useState } from 'react';
import { changePassword, MIN_PASSWORD_LENGTH } from '../lib/auth';
import { Modal } from './Modal';

interface ChangePasswordModalProps {
  username: string;
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ username, onClose }) => {
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isDone, setIsDone] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPass.length < MIN_PASSWORD_LENGTH) {
      setError(`Yeni şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalıdır.`);
      return;
    }
    if (newPass !== confirmPass) {
      setError('Yeni şifreler birbiriyle uyuşmuyor.');
      return;
    }
    setIsSaving(true);
    const result = await changePassword(username, currentPass, newPass);
    setIsSaving(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setIsDone(true);
    setTimeout(onClose, 1500);
  };

  return (
    <Modal title="Şifre değiştir" onClose={onClose}>
      <form onSubmit={save} className="form password-form">
        {error && <p className="warn" role="alert">{error}</p>}
        {isDone && <p role="status">Şifreniz değiştirildi.</p>}
        <label>
          Mevcut şifre
          <input
            type="password"
            required
            autoComplete="current-password"
            value={currentPass}
            onChange={(e) => setCurrentPass(e.target.value)}
          />
        </label>
        <label>
          Yeni şifre (en az {MIN_PASSWORD_LENGTH} karakter)
          <input
            type="password"
            required
            autoComplete="new-password"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
          />
        </label>
        <label>
          Yeni şifre, tekrar
          <input
            type="password"
            required
            autoComplete="new-password"
            value={confirmPass}
            onChange={(e) => setConfirmPass(e.target.value)}
          />
        </label>
        <div className="form-end">
          <button type="submit" className="btn main" disabled={isSaving}>
            {isSaving ? 'Kaydediliyor' : 'Şifreyi kaydet'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
