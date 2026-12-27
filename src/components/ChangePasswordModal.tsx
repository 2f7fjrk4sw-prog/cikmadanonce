import React, { useState } from 'react';
import { AlertCircle, Check, KeyRound, X } from 'lucide-react';
import { changePassword, MIN_PASSWORD_LENGTH } from '../lib/auth';

interface ChangePasswordModalProps {
  username: string;
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ username, onClose }) => {
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [changeError, setChangeError] = useState<string | null>(null);
  const [changeSuccess, setChangeSuccess] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangeError(null);
    if (newPass.length < MIN_PASSWORD_LENGTH) {
      setChangeError(`Yeni şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalıdır.`);
      return;
    }
    if (newPass !== confirmPass) {
      setChangeError('Yeni şifreler birbiriyle uyuşmuyor.');
      return;
    }
    setIsSaving(true);
    const result = await changePassword(username, currentPass, newPass);
    setIsSaving(false);
    if (!result.ok) {
      setChangeError(result.message);
      return;
    }
    setChangeSuccess('Şifreniz değiştirildi.');
    setTimeout(onClose, 1500);
  };

  return (
    <div className="simple-modal-backdrop" onClick={() => onClose()}>
      <div className="simple-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-top">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <KeyRound size={18} style={{ color: '#58a6ff' }} />
            Şifremi Değiştir ({username})
          </h3>
          <button className="modal-close" onClick={() => onClose()}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleChangePassword} className="simple-form">
          {changeError && (
            <div className="login-error-alert">
              <AlertCircle size={15} />
              <span>{changeError}</span>
            </div>
          )}

          {changeSuccess && (
            <div className="clean-status-box status-success" style={{ padding: '8px 12px' }}>
              <Check size={16} />
              <span>{changeSuccess}</span>
            </div>
          )}

          <div className="input-group">
            <label>Mevcut Şifreniz</label>
            <input 
              type="password"
              required
              placeholder="Mevcut şifreniz"
              value={currentPass}
              onChange={(e) => setCurrentPass(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label>Yeni Şifre (En az {MIN_PASSWORD_LENGTH} karakter)</label>
            <input 
              type="password"
              required
              placeholder="Yeni şifreniz"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label>Yeni Şifreyi Tekrar Girin</label>
            <input 
              type="password"
              required
              placeholder="Yeni şifreyi onaylayın"
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
            />
          </div>

          <div className="modal-btn-row">
            <button 
              type="button" 
              className="btn-cancel" 
              onClick={() => onClose()}
            >
              İptal
            </button>
            <button type="submit" className="action-btn-primary" disabled={isSaving}>
              {isSaving ? 'Kaydediliyor...' : 'Yeni Şifreyi Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
