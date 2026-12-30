import React from 'react';

interface InfoPageProps {
  title: string;
  /** Sayfanın rengi: App.css içindeki data-tab renklerinden biri */
  color: string;
  children: React.ReactNode;
}

/** Yardım ve gizlilik gibi giriş gerektirmeyen düz yazı sayfaları */
export const InfoPage: React.FC<InfoPageProps> = ({ title, color, children }) => (
  <div className="app" data-tab={color}>
    <main className="page info">
      <div className="band">
        <div>
          <h1>{title}</h1>
          <a href="/">Siteye dön</a>
        </div>
      </div>
      {children}
    </main>
  </div>
);
