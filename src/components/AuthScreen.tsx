import React from 'react';
import { GameWall } from './GameWall';

/** Giriş, kayıt ve şifre yenileme ekranlarının ortak düzeni */
export const AuthScreen: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <main className="login">
    <GameWall />
    <div className="login-side">
      <p className="brand">Çıkmadan Önce</p>
      <h1>{title}</h1>
      {children}
    </div>
  </main>
);
