import React, { useState } from 'react';
import { passwordProblem, setNewPassword } from '../lib/auth';
import { AuthScreen } from './AuthScreen';
import { NewPasswordFields } from './NewPasswordFields';

/** E-postadaki şifre yenileme bağlantısıyla gelen kişi burada yeni şifresini yazar. */
export const NewPasswordScreen: React.FC<{ email: string; onDone: () => void }> = ({ email, onDone }) => {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = passwordProblem(password, repeat);
    setError(problem);
    if (problem) return;
    setIsSaving(true);
    const result = await setNewPassword(password);
    setIsSaving(false);
    if (result.ok) onDone();
    else setError(result.message);
  };

  return (
    <AuthScreen title="Yeni şifrenizi yazın">
      <p>{email}</p>
      <form className="form login-form" onSubmit={save}>
        {error && <p className="warn" role="alert">{error}</p>}
        <NewPasswordFields
          label="Yeni şifre"
          password={password}
          setPassword={setPassword}
          repeat={repeat}
          setRepeat={setRepeat}
        />
        <button type="submit" className="btn main" disabled={isSaving}>
          {isSaving ? 'Kaydediliyor' : 'Kaydet ve gir'}
        </button>
      </form>
      <div className="login-alt">
        <p>
          <button type="button" className="link" onClick={onDone}>
            Şifremi değiştirmeden gir
          </button>
        </p>
      </div>
    </AuthScreen>
  );
};
