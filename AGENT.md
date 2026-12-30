# 🤖 AGENT.md — Yapay Zeka Devir Teslim & Geliştirici Kılavuzu

> **Bu dosya, bu projede çalışacak olan yapay zeka asistanları ve geliştiriciler için kesin devir kılavuzudur.**  
> Projenin bağlamını, mimarisini, kurallarını ve nerede kalındığını hızlıca kavramak için önce bu dosyayı okuyun.

---

## 📌 Proje Özeti

* **Proje Adı:** Çıkmadan Önce (kullanıcı 30 Aralık 2026'da seçti; depo adı `cikmadanonce`, eskiden gamenews; bilgisayardaki klasör eski adıyla `oyun-haberleri`)
* **Depo:** https://github.com/2f7fjrk4sw-prog/cikmadanonce
* **Geliştirici Rolü:** Kullanıcı, Steam için **Friendslop** (Online Co-op, kaotik/eğlenceli parti oyunu, örn: Lethal Company, Content Warning, Phasmophobia ekolü) türünde bir oyun geliştiren ekibin parçasıdır.
* **Uygulamanın Amacı:**
  1. Steam üzerinde benzer/rakip oyunların çıkış tarihlerini izlemek ve çıkış çakışması (release collision) risklerini dinamik olarak hesaplamak.
  2. Oyunu hangi topluluklarda ve kanallarda (Reddit, Discord, TikTok, Instagram, Twitch, YouTube, Steam Festivalleri, Basın) nasıl pazarlayabileceğine dair net bir rehber ve veritabanı sunmak.
  3. Her türden geliştiricinin, kendi türündeki çıkacak rakipleri Steam'den görüp takibe alabilmesini sağlamak.
  4. Yayıncılara 4'lü key gönderme şablonları, pitch oluşturucu, canlı metin üretici ve interaktif lansman kontrol listesi sağlamak.
  5. Lansman kontrol listesindeki her madde için **adım adım yapılış kılavuzu, püf noktaları ve araç referansları** sunmak.
  6. Steam mevsimsel indirimleri ve Steam Next Fest dönemlerinde lansman blackout analizleri sunmak.

---

## 🏗 Teknik Mimari ve Dosya Yapısı

* **Framework:** React 19 (TypeScript) + Vite
* **Stil:** Düz listeler, tek yazı tipi (Archivo; başlıklar geniş ve kalın). Zemin nötr, her sayfanın kendi düz rengi var (`src/App.css` başındaki `data-tab` renkleri). Cihazın açık/koyu ayarına uyar. Renkler `src/index.css`, düzen `src/App.css` içindedir.

```text
oyun-haberleri/
├── src/
│   ├── components/
│   │   ├── AuthGate.tsx           # Giriş, kayıt, şifremi unuttum ve hesapsız devam
│   │   ├── NewPasswordScreen.tsx  # E-postadaki bağlantıyla gelen kişinin yeni şifre ekranı
│   │   ├── AccountModal.tsx       # Hesap: e-posta ekleme/değiştirme, şifre ve hesap silme
│   │   ├── HelpPage.tsx, PrivacyPage.tsx, InfoPage.tsx # /yardim ve /gizlilik sayfaları (main.tsx açar)
│   │   ├── AuthScreen.tsx, NewPasswordFields.tsx # Bu ekranların ortak parçaları
│   │   ├── GameWall.tsx           # Giriş ekranındaki oyun kapakları
│   │   ├── Navbar.tsx             # Üst menü: ekip, sekmeler, şifre ve çıkış
│   │   ├── RadarSection.tsx       # Hedef tarih ve tarihe göre sıralı çıkış takvimi, elle oyun ekleme
│   │   ├── FindGamesView.tsx      # Rakip bul: türe göre Steam listesi, hazır co-op listesi, Steam araması
│   │   ├── GameRow.tsx            # Oyun satırı
│   │   ├── OurGameSection.tsx     # Oyunumuz: takipçi, istek listesi ve haftalık notlar
│   │   ├── TrendChart.tsx         # Tek çizgili grafik
│   │   ├── MarketingSection.tsx   # Nerede paylaşılır (Reddit, Discord, vb.)
│   │   ├── PitchStudioSection.tsx # Hazır mesajlar; boş alanlar köşeli parantezle kalır
│   │   ├── ChecklistSection.tsx   # Lansman kontrol listesi + her madde için açılabilir adım adım nasıl yapılır kılavuzu
│   │   ├── GuideSection.tsx       # Steam takvimi ve kısa kurallar
│   │   ├── ReportExportSection.tsx # Rapor (yazdır, kopyala, indir) ve JSON yedek
│   │   ├── TeamManagementModal.tsx # Ekip ve oyun adı, üyeler, davet, ekipler
│   │   └── Modal.tsx, CopyButton.tsx # Ortak pencere ve kopyalama düğmesi
│   ├── hooks/
│   │   ├── useSteamDates.ts       # Oyunları Steam'deki güncel tarihle gösterme
│   │   ├── useSavedView.ts        # Yenileyince açık bölümde kalma (sessionStorage)
│   │   ├── useOurGame.ts          # Bağlı oyunun Steam bilgisi ve günlük takipçi kaydı
│   │   ├── useAuth.ts             # Açık Supabase oturumu
│   │   └── useTeamWorkspace.ts    # Ekipler, düzenleme, eşitleme ve çevrim içi listesi
│   ├── lib/
│   │   ├── supabase.ts            # Supabase istemcisi ve "beni hatırla"
│   │   ├── auth.ts                # E-posta ya da eski kullanıcı adıyla giriş, kayıt, şifre yenileme
│   │   ├── authLanding.ts         # E-postadaki bağlantıyla gelindiğini anlama
│   │   ├── teamStore.ts           # Tarayıcıdaki kayıtlar (localStorage)
│   │   ├── teamCloud.ts           # Buluttaki ekip işlemleri
│   │   ├── teamMerge.ts           # İki cihazdaki değişiklikleri birleştirme
│   │   ├── teamSync.ts            # Sürüm denetimli eşitleme
│   │   ├── releaseTiming.ts       # Çıkış tarihi, dönem ve çakışma hesabı
│   │   ├── steamCalendar.ts       # Yaklaşan festivaller, indirim çakışması ve Next Fest uygunluğu
│   │   ├── genreGames.ts          # Tür listesini alma ve cihazda saklama
│   │   ├── steamDates.ts          # Güncel tarihleri alma ve cihazda saklama
│   │   ├── ourGame.ts             # Oyunumuz kaydı ve haftalık hesap
│   │   ├── steamGame.ts           # Bağlı oyunun bilgisini alma
│   │   ├── wishlistCsv.ts         # Steamworks istek listesi dosyasını okuma
│   │   ├── suggestDate.ts         # Daha sakin çıkış günü önerisi (perşembe)
│   │   ├── steamLinks.ts          # Steam mağaza bağlantıları
│   │   └── dates.ts               # Türkçe tarih yazımı
│   ├── data/
│   │   ├── marketDiscoveryGames.ts # Steam verisiyle hazırlanan 35 oyun (tek kaynak)
│   │   ├── competitors.ts         # Hazır takip listesi ve kayıtlı listelerin yenilenmesi
│   │   ├── steamGenres.ts         # Seçilebilen türler ve Steam etiket numaraları
│   │   ├── marketingChannels.ts   # Pazarlama ve tanıtım platformları
│   │   ├── pitchTemplates.ts      # Yayıncı, basın, Reddit, TikTok şablonları
│   │   ├── launchChecklist.ts     # 6 ay önceden çıkış sonrasına adım adım nasıl yapılır kılavuzlu görevler
│   │   └── steamFestivals.ts      # Steam resmi festival ve indirim tarihleri
│   ├── types/
│   │   └── index.ts               # TypeScript tip tanımları
│   ├── App.tsx                    # Ana dashboard koordinatörü ve state yönetimi
│   ├── App.css                    # Sade, minimalist, yüksek okunurluklu stil dosyası
│   ├── index.css                  # Fontlar ve küresel css değişkenleri
│   └── main.tsx                   # React kök montajı
├── api/
│   ├── _release.js                # Steam tarihini sitenin biçimine çevirme (ortak)
│   ├── steam-dates.js             # Verilen oyunların güncel çıkış tarihi (Vercel işlevi)
│   ├── steam-game.js              # Bir oyunun bilgisi, takipçi ve oyuncu sayısı (Vercel işlevi)
│   ├── steam-genre.js             # Türe göre çıkacak oyunlar (Vercel işlevi)
│   └── steam-search.js            # Ada göre Steam araması (Vercel işlevi)
├── docs/                          # README'deki ekran görüntüleri
├── supabase/
│   ├── guvenli-kurulum.sql        # Tablolar, erişim kuralları ve eski ekiplerin taşınması
│   ├── hesap-silme.sql            # "Hesabımı sil" düğmesinin veritabanı işlevi
│   ├── eposta-kurulumu.md         # Gmail SMTP, Supabase ayarları ve Türkçe posta metinleri
│   └── takipci-kaydi.sql          # Takipçi sayısını her gün kaydeden zamanlı iş (isteğe bağlı)
├── PROJECT_PLAN.md                # Fazlar ve kilometre taşları (Faz 1-10 tamamlandı)
├── AGENT.md                       # Bu dosya (Devir teslim kılavuzu)
├── README.md                      # Proje tanıtım ve çalıştırma rehberi
└── package.json                   # Bağımlılıklar (vite --open --host)
```

---

## 📋 Geliştirme İlkeleri & Kurallar

1. **Friendslop Türü Odaklılık:** (Rakip bulma her türe açıktır; bu kural tanıtım metinleri içindir.) Pazarlama tavsiyeleri genel kurumsal oyunlar için değil; doğrudan **viral TikTok klipleri, 4'lü streamer key paketleri, yakınlık sesi (proximity chat) anları ve topluluk odaklı indie pazarlama taktikleri** etrafında kurgulanmalıdır.
2. **Offline-First & LocalStorage:** Kullanıcının hedef çıkış tarihi, oyun adı, kontrol listesi durumları ve eklediği rakipler `localStorage` üzerinde saklanır.
   Ekip verisini değiştiren her şey `useTeamWorkspace` içindeki setter'lardan geçmelidir; bileşenler ekip verisini doğrudan `localStorage`'a yazmaz.
   Şifreler hiçbir zaman `localStorage`'a, ekip verisine ya da belgelere yazılmaz.
3. **TypeScript Verbatim Module Syntax:** Tip importları daima `import type { ... } from '...'` formatında olmalıdır.
4. **Temiz Derleme:** Her değişiklikten sonra `npm run build` ve `npm run lint` çalıştırılmalıdır (0 hata, 0 uyarı standardı).
5. **Sade arayüz (kullanıcı isteği, 30 Aralık 2026):** Yapay zeka şablonu gibi görünen öğeler eklenmez: kutu içinde kutu, her satırda ikon, renkli rozet ve hap düğme, emoji, sayfa başı tanıtım kutusu, Her Kelimesi Büyük başlık. Tamamen siyah-beyaz hali de monoton bulundu; canlılık düz sayfa renklerinden, büyük yazıdan ve oyun görsellerinden gelir. Yeni içerik düz liste olarak yazılır; kırmızı yalnızca gerçek uyarıda kullanılır.
6. **Anlaşılır & Açıklayıcı Git Commit Standartları (Human-Readable Commits):**
   - GitHub commit mesajları herkesin (ekip arkadaşları, geliştiriciler, dış gözler) ilk bakışta ne yapıldığını hemen kavrayabileceği netlikte yazılmalıdır.
   - Format: `[Tür/Modül]: Net ve Anlaşılır Açıklama` (Örn: `feat(güvenlik): Ekip şifreli giriş ekranı, oturum yönetimi ve şifre değiştirme özelliği eklendi`).
   - Çoklu dosya veya büyük özelliklerde commit gövdesine yapılanların 2-3 maddelik kısa özeti eklenmelidir.

---

## 🚀 Proje Durumu ve Sonraki Adım

* **Tamamlananlar:**
  - ✅ Faz 1: Sade arayüz ve temiz navigasyon iskeleti.
  - ✅ Faz 2: Steam rakip radarı & dinamik çakışma tespit algoritması.
  - ✅ Faz 3: Tanıtım kanalları rehberi (Reddit, Discord, Basın vb.).
  - ✅ Faz 4: Akıllı pitch & streamer 4-pack e-posta üretici.
  - ✅ Faz 5: Adım adım nasıl yapılacağı açıklamalı lansman yol haritası & kontrol listesi.
  - ✅ Ek Modül: Steam Festival Takvimi & Blackout indirim uyarısı.
  - ✅ Tüm kodlar Git üzerinde commit edilmiş ve üretim derlemesi (`npm run build`) doğrulanmıştır.

  - ✅ Faz 10 (28 Aralık 2026, canlıda): Supabase Auth ile giriş, yalnızca üyelere açık ekip verisi, kalıcı ve birleştirilen kayıt. Gerçek Supabase üzerinde denendi.
  - ✅ Oyun listesi Steam verisiyle yenilendi (28 Aralık 2026): 35 oyun, 10 tanesi hazır takip listesinde. Son yenileme: 29 Aralık 2026.
  - ✅ Steam takvimi Valve'ın resmi sayfasıyla yenilendi (29 Aralık 2026): Şubat 2027 Next Fest iptal edildi, sıradaki 14-21 Haziran 2027.
  - ✅ Arayüz sadeleştirildi (30 Aralık 2026): kartlar yerine tek çıkış takvimi, ikon ve rozet yok, açık/koyu tema.
  - ✅ Giriş ekranı yenilendi (30 Aralık 2026): kullanıcı resmî site havası istemiyor; oyun kapakları ve samimi başlık.
  - ✅ Bütün türler için rakip listesi (30 Aralık 2026): "Rakip bul" 87 türü Steam'den getirir. "Video fikirleri" kullanıcının isteğiyle kaldırıldı.
  - ✅ "Oyunumuz" bölümü (30 Aralık 2026): Steam sayfası bağlanır; takipçi, istek listesi (CSV) ve haftalık notlar.

* **Bilinmesi Gerekenler:**
  - 30 Aralık 2026'dan önce açılan hesaplar kullanıcı adıyla girer; Supabase'de uydurma bir adres taşırlar (`LOGIN_DOMAIN`). Hesap penceresinden gerçek e-posta ekleyince artık onunla girerler.
  - Bir düğmenin adı ya da davranışı değişirse `HelpPage.tsx` içindeki cevaplar da güncellenir.
  - Yeni bir kişisel bilgi saklanır ya da yeni bir dış şirkete bağlanılırsa `PrivacyPage.tsx` de güncellenir.
  - E-posta adresi ekip verisine, çevrim içi listesine ya da belgelere yazılmaz.
  - `main` dalına gönderilen her şey canlı siteye (https://cikmadanonce-teal.vercel.app/) çıkar.
  - Depoya, erişilemeyen eski bir Vercel hesabındaki kopya projeler de bağlı (`gamenews*`, `rpsshoot`). `vercel.json` içindeki yönlendirme `gamenews*` adreslerini asıl siteye gönderir; kaldırılmamalı.
  - Kesin günü olmayan oyuna tahmini gün yazılmaz; `releaseWindow` (`2027-05`, `2027-Q1` ya da `2027`) kullanılır. Çakışma hesabı `src/lib/releaseTiming.ts` içindedir.
  - Hazır oyun listesi değişince kayıtlı ekiplerin listesi kendiliğinden yenilenir (`refreshCompetitors`); elle eklenen oyunlara dokunulmaz, kullanıcının çıkardığı hazır oyun geri gelmez.
  - Oyunumuz verisi ekip kaydındaki `ourGame` alanındadır. Eksik olması silindi demek değildir; sitenin eski sürümü açık kalmış cihaz bu alanı göndermez (`teamMerge.ts`).
  - İstek listesi sayısını Steam yalnızca oyunun sahibine verir; bu yüzden CSV ile yüklenir. Steamworks anahtarı istenmez ve saklanmaz.
  - steamcommunity.com, Vercel sunucularına takipçi sayısını vermiyor (429, 30 Aralık 2026; `X-Steam-Followers` başlığında görünür). Günlük sayı `supabase/takipci-kaydi.sql` ile gelir; o yoksa ya da sayı alamazsa kullanıcı sayıyı elle yazar. Steam iki `memberCount` verir, her yerde ilki kullanılır.
  - Takip edilen oyunların tarihi günde bir kez Steam'den alınır ve yalnızca gösterirken uygulanır (`useSteamDates`); ekip kaydına yazılmaz. Çıkmış oyunlara ve elle yazılmış tarihlere dokunulmaz.
  - Tür listesi `IStoreQueryService/Query` servisinden, 23 numaralı sıralamayla (istek listesi sırası) gelir. Anahtar istemez ama Valve belgelemez, haber vermeden değişebilir. Cevap Vercel'de 6 saat saklanır. `store.steampowered.com/search/results` art arda isteklerde engelliyor, kullanılmamalıdır.
  - Tür listesindeki popülerlik seviyesi genel istek listesi sırasından tahmindir (ilk 150 ve ilk 400; `steam-genre.js` içindeki `tierFor`).
  - Steam takvimi yalnızca Valve'ın açıkladığı tarihleri içerir (https://partner.steamgames.com/doc/marketing/upcoming_events). Yeni indirim tarihi eklenince `steamFestivals.ts` içindeki `SALES_KNOWN_UNTIL` de ilerletilmelidir.
  - Hazır kontrol listesi görevlerinin metni değişince kayıtlı ekiplerde kendiliğinden yenilenir (`refreshChecklist`); işaretler ve elle eklenen görevler korunur.
  - Popülerlik seviyesi Steam takipçi sayısından tahmindir (1 takipçi ≈ 10 istek listesi).
  - `src/lib/auth.ts` içindeki `LOGIN_DOMAIN` adres değişse bile değiştirilmez; değişirse var olan hesaplar giremez.
  - Kayıt gerçek e-postayla yapılır. Supabase içinde "Confirm email" açık, "Secure email change" kapalı kalmalıdır (`supabase/eposta-kurulumu.md`).
  - Ücretsiz Supabase projesi uzun süre kullanılmazsa duraklatılabilir. Site "Buluta ulaşılamıyor" derse önce panelden projeyi yeniden başlatın.
  - `lucide-react` paketi artık kullanılmıyor ama `package.json` içinde duruyor; arayüze ikon eklenmez.
  - Test ve liste yenileme betikleri yalnızca geliştiricinin bilgisayarında, `yerel-araclar/` klasöründedir (kullanımı: `yerel-araclar/OKU.md`).

* **Sonraki Seans İçin Sıradaki Adımlar (Next Tasks):**
  1. **Gerçek telefonda deneme:** Şimdiye kadar yalnızca Chrome içinde telefon genişliğinde denendi.
  2. **Steam takvimini tamamlama:** Valve, 2027 Sonbahar İndirimi ile Ekim 2027 Next Fest tarihlerini açıklayınca eklenmeli.
  3. **Oyun listesini düzenli yenileme:** Tür listesi ve tarihler kendiliğinden güncellenir; hazır co-op listesine yeni oyun eklemek ve popülerlik seviyelerini yenilemek elle yapılır.
  4. **README görüntüleri:** Ekranlar belirgin biçimde değişirse `docs/` içindeki görüntüler yenilenir.
