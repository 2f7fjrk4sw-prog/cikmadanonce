import React from 'react';
import { InfoPage } from './InfoPage';

// Düğme ve bölüm adları ekrandakiyle aynı olmalı; bir ad değişirse burası da değişir.
const SECTIONS: { title: string; items: [question: string, answer: string][] }[] = [
  {
    title: 'Giriş ve hesap',
    items: [
      [
        'Onay ya da şifre postası gelmedi',
        'Önce istenmeyen posta klasörüne bakın. Yoksa birkaç dakika bekleyip “Yeniden gönder” düğmesine basın ve adresinizi doğru yazdığınızdan emin olun. Bu adresle daha önce hesap açtıysanız onay postası gelmez, “Şifremi unuttum” ile girebilirsiniz.',
      ],
      [
        'Bağlantının süresi dolmuş diyor',
        'Her bağlantı bir kez ve kısa bir süre çalışır. Yenisini isteyin ve en son gelen postadaki bağlantıyı açın.',
      ],
      [
        'Hesabımı kullanıcı adıyla açmıştım',
        'Kullanıcı adınız ve şifreniz hâlâ çalışır. Girdikten sonra sağ üstteki “Hesap” bölümünden e-postanızı ekleyin; yoksa şifrenizi unutursanız hesabınıza dönemezsiniz. Ekledikten sonra e-postanızla giriş yaparsınız.',
      ],
      [
        'Hesap açmak zorunda mıyım?',
        'Hayır. “Hesapsız devam et” ile kullanabilirsiniz, ama kayıtlarınız yalnızca o tarayıcıda durur ve ekibinizle paylaşılmaz.',
      ],
      [
        'Hesapsız yaptıklarımı hesabıma nasıl aktarırım?',
        'Aynı tarayıcıda giriş yapın, sol üstteki ekip adına basın ve ekibin yanındaki “Buluta yükle” düğmesini kullanın.',
      ],
      ['Hesabımı nasıl silerim?', 'Sağ üstteki “Hesap” bölümünün en altında “Hesabımı sil” düğmesi var. Silinen hesap geri getirilemez.'],
    ],
  },
  {
    title: 'Ekip',
    items: [
      [
        'Arkadaşlarımı nasıl eklerim?',
        'Sol üstteki ekip adına basın, “Daveti kopyala” ile kodu alıp gönderin. Kodu bilen herkes ekibe katılabilir, o yüzden yalnızca ekibinizle paylaşın.',
      ],
      [
        'Bana kod geldi, nereye yazacağım?',
        'Giriş yapın, sol üstteki ekip adına basın ve “Davet koduyla katılın” kutusuna yazıp “Katıl” deyin.',
      ],
      [
        'Birini ekipten nasıl çıkarırım?',
        'Hesabı olan üyeleri yalnızca ekibi kuran kişi çıkarabilir. Çıkarınca davet kodu da değişir, eski kod çalışmaz.',
      ],
      [
        'İnternet kesilirse yazdıklarım kaybolur mu?',
        'Hayır. Değişiklikler cihazınızda bekler, bağlantı gelince ekibe gönderilir. Durumu sayfanın en altında görürsünüz.',
      ],
    ],
  },
  {
    title: 'Rakipler ve tarih',
    items: [
      [
        'Kendi türümdeki oyunları nasıl bulurum?',
        '“Rakipler” bölümünde “Rakip bul” sekmesini açıp türünüzü seçin. İsterseniz ikinci bir tür de ekleyebilirsiniz. Aradığınız oyun yoksa adını yazıp “Steam’de ara” deyin.',
      ],
      [
        'Çıkış tarihleri güncel mi?',
        'Takip ettiğiniz oyunların tarihi günde bir kez Steam’den yenilenir. Tarih değiştiyse öncekini de görürsünüz. Elle yazdığınız tarihlere dokunulmaz.',
      ],
      [
        'Rakiplerin istek listesi sayıları kesin mi?',
        'Hayır, tahmindir. Steam bu sayıyı yalnızca oyunun sahibine gösterir.',
      ],
    ],
  },
  {
    title: 'Oyunumuz',
    items: [
      [
        'Steam sayfamı bağlayamıyorum',
        'Bağlantı store.steampowered.com/app/ ile başlamalı. Sayfanız Steam’de henüz herkese açık değilse bağlanamaz, açılınca yeniden deneyin.',
      ],
      [
        'Takipçi sayım neden görünmüyor?',
        'Oyunu bağladıktan sonra ilk sayı yarım saat kadar sonra gelir, sonra her gün kaydedilir. Bunun için giriş yapmış olmanız gerekir. Grafik ikinci günden sonra çizilir.',
      ],
      [
        'İstek listesi dosyasını nereden indiririm?',
        'Steamworks’te oyununuzun istek listesi (Wishlists) sayfasını açın. “Wishlist Action Summary” bölümünü bütün geçmiş (all history) için CSV olarak indirin ve açıp değiştirmeden “Oyunumuz” bölümüne yükleyin.',
      ],
      [
        'Yüklediğim sayıları kim görür?',
        'Yalnızca ekibinizin üyeleri. Site yöneticisi de veritabanına teknik olarak erişebilir.',
      ],
    ],
  },
  {
    title: 'Yedek ve sorular',
    items: [
      [
        'Kayıtlarımın yedeğini alabilir miyim?',
        '“Rapor” bölümünün altındaki “Yedek indir” düğmesiyle dosya olarak saklayabilirsiniz. “Yedekten geri yükle” şu anki kayıtların yerine dosyadakileri koyar.',
      ],
      [
        'Cevabımı burada bulamadım',
        'Sitenin size gönderdiği onay ya da şifre postasını yanıtlayıp sorunuzu yazın. Şifrenizi kimseye göndermeyin, biz de istemeyiz.',
      ],
    ],
  },
];

export const HelpPage: React.FC = () => (
  <InfoPage title="Yardım" color="guide">
    {SECTIONS.map((section) => (
      <section key={section.title}>
        <h2>{section.title}</h2>
        <dl className="rules">
          {section.items.map(([question, answer]) => (
            <div key={question}>
              <dt>{question}</dt>
              <dd>{answer}</dd>
            </div>
          ))}
        </dl>
      </section>
    ))}
    <p>
      Hangi bilgilerinizin saklandığını <a href="/gizlilik">Gizlilik</a> sayfasında okuyabilirsiniz.
    </p>
  </InfoPage>
);
