import React from 'react';

const SECTIONS: { title: string; items: string[] }[] = [
  {
    title: 'Hesap açarsanız ne saklanır',
    items: [
      'E-posta adresiniz. Giriş yapmanız ve şifrenizi yenilemeniz için kullanılır. Reklam ya da bülten gönderilmez.',
      'Adınız ya da takma adınız ve ekipteki göreviniz. Ekip arkadaşlarınız bunları görür, posta adresinizi görmez.',
      'Şifreniz okunamayacak biçimde saklanır. Site yöneticisi de göremez.',
      'Ekibinizin siteye yazdığı her şey: takip listesi, hedef tarih, yapılacaklar, haftalık notlar ve yüklediğiniz istek listesi sayıları.',
    ],
  },
  {
    title: 'Hesapsız kullanırsanız',
    items: [
      'Yazdıklarınız yalnızca kendi tarayıcınızda durur, veritabanımıza kaydedilmez. Tarayıcı verilerini silerseniz kaybolur.',
      'Site, girişinizi ve ayarlarınızı hatırlamak için tarayıcınıza kayıt yazar. Reklam ya da ziyaretçi takibi yoktur.',
    ],
  },
  {
    title: 'Kim görebilir',
    items: [
      'Ekip verilerini yalnızca o ekibin üyeleri görür.',
      'Site yöneticisi, sistemi çalıştırdığı için veritabanındaki kayıtlara teknik olarak erişebilir.',
      'Bilgileriniz satılmaz, reklam için kimseyle paylaşılmaz.',
    ],
  },
  {
    title: 'Hangi şirketler araya girer',
    items: [
      'Supabase hesapları ve ekip verilerini saklar.',
      'Vercel siteyi yayınlar.',
      'Onay ve şifre postaları Gmail üzerinden gönderilir.',
      'Oyun bilgileri Steam’den alınır. Steam’e adınız ya da e-postanız gitmez, yalnızca oyunun numarası ya da aradığınız ad gider.',
      'Yazı tipi Google’dan, oyun görselleri Steam’den yüklenir. Bu şirketler ve sitemizi barındıranlar, her internet sitesinde olduğu gibi IP adresinizi görebilir. Sunucuları Türkiye dışında olabilir.',
    ],
  },
  {
    title: 'Hesabınızı silmek',
    items: [
      'Giriş yapın, sağ üstten “Hesap” bölümünü açın ve en alttaki “Hesabımı sil” düğmesini kullanın.',
      'E-postanız, adınız ve şifreniz hemen silinir. Tek üyesi olduğunuz ekipler de silinir, geri getirilemez.',
      'Başka üyesi olan ekipler kalır, adınız o ekiplerin üye listesinden çıkar. Kurucusu sizseniz ekip en eski üyeye geçer. Ekibe yazdığınız notlar ekipte kalır.',
      'Bağladığınız oyunun Steam’de herkese açık olan takipçi sayıları kalabilir, ama hesabınızla bağı kalmaz. Supabase ve Vercel’in güvenlik kayıtlarında da bir süre iz kalabilir.',
    ],
  },
  {
    title: 'Soru ve istekler',
    items: [
      'Hangi bilginizin saklandığını sormak, düzeltilmesini ya da silinmesini istemek için sitenin size gönderdiği onay ya da şifre postasını yanıtlayın.',
    ],
  },
];

export const PrivacyPage: React.FC = () => (
  <div className="app" data-tab="report">
    <main className="page privacy">
      <div className="band">
        <div>
          <h1>Gizlilik</h1>
          <a href="/">Siteye dön</a>
        </div>
      </div>
      <p>Çıkmadan Önce’nin hangi bilgilerinizi sakladığını ve onları nasıl sildireceğinizi burada bulursunuz.</p>
      {SECTIONS.map((section) => (
        <section key={section.title}>
          <h2>{section.title}</h2>
          <ul>
            {section.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
      <p className="mute">Son güncelleme: 30 Aralık 2026</p>
    </main>
  </div>
);
