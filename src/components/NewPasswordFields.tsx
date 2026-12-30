import React, { useState } from 'react';
import { MIN_PASSWORD_LENGTH } from '../lib/auth';

interface NewPasswordFieldsProps {
  label: string;
  password: string;
  setPassword: (value: string) => void;
  repeat: string;
  setRepeat: (value: string) => void;
}

/** Yeni şifre ve tekrarı */
export const NewPasswordFields: React.FC<NewPasswordFieldsProps> = ({ label, password, setPassword, repeat, setRepeat }) => {
  const [isVisible, setIsVisible] = useState(false);
  const type = isVisible ? 'text' : 'password';
  return (
    <>
      <div className="password">
        <label htmlFor="new-password">{`${label} (en az ${MIN_PASSWORD_LENGTH} karakter)`}</label>
        <input
          id="new-password"
          type={type}
          required
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="button" className="link" onClick={() => setIsVisible((v) => !v)}>
          {isVisible ? 'Gizle' : 'Göster'}
        </button>
      </div>
      <label>
        {label}, tekrar
        <input
          type={type}
          required
          autoComplete="new-password"
          value={repeat}
          onChange={(e) => setRepeat(e.target.value)}
        />
      </label>
    </>
  );
};
