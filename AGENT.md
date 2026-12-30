# 🤖 AGENT.md — Yapay Zeka Devir Teslim & Geliştirici Kılavuzu

> **Bu dosya, bu projede çalışacak olan yapay zeka asistanları ve geliştiriciler için kesin devir kılavuzudur.**  
> Projenin bağlamını, mimarisini, kurallarını ve nerede kalındığını hızlıca kavramak için önce bu dosyayı okuyun.

---

## 📌 Proje Özeti

* **Proje Adı:** Oyun Haberleri (GameLaunch & Friendslop Marketing Radar)
* **Konum:** `c:\Users\msi pc\OneDrive\Masaüstü\kod klasörü\oyun-haberleri`
* **Geliştirici Rolü:** Kullanıcı, Steam için **Friendslop** (Online Co-op, kaotik/eğlenceli parti oyunu, örn: Lethal Company, Content Warning, Phasmophobia ekolü) türünde bir oyun geliştiren ekibin parçasıdır.
* **Uygulamanın Amacı:**
  1. Steam üzerinde benzer/rakip oyunların çıkış tarihlerini izlemek ve çıkış çakışması (release collision) risklerini dinamik olarak hesaplamak.
  2. Oyunu hangi topluluklarda ve kanallarda (Reddit, Discord, TikTok, Instagram, Twitch, YouTube, Steam Festivalleri, Basın) nasıl pazarlayabileceğine dair net bir rehber ve veritabanı sunmak.
  3. TikTok ve Instagram Reels için hazır kanca (hook) senaryoları, video akışları ve tek tıkla kopyalanabilir açıklamalar sağlamak.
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
│   │   ├── AuthGate.tsx           # Giriş, kayıt ve hesapsız devam ekranı
│   │   ├── Navbar.tsx             # Üst menü: ekip, sekmeler, şifre ve çıkış
│   │   ├── RadarSection.tsx       # Hedef tarih ve tarihe göre sıralı çıkış takvimi, oyun ekleme
│   │   ├── SocialMediaSection.tsx # Video fikirleri ve paylaşım metinleri
│   │   ├── MarketingSection.tsx   # Nerede paylaşılır (Reddit, Discord, vb.)
│   │   ├── PitchStudioSection.tsx # Hazır mesajlar; boş alanlar köşeli parantezle kalır
│   │   ├── ChecklistSection.tsx   # Lansman kontrol listesi + her madde için açılabilir adım adım nasıl yapılır kılavuzu
│   │   ├── GuideSection.tsx       # Steam takvimi ve kısa kurallar
│   │   ├── ReportExportSection.tsx # Rapor (yazdır, kopyala, indir) ve JSON yedek
│   │   ├── TeamManagementModal.tsx # Ekip ve oyun adı, üyeler, davet, ekipler
│   │   └── Modal.tsx, CopyButton.tsx # Ortak pencere ve kopyalama düğmesi
│   ├── hooks/
│   │   ├── useAuth.ts             # Açık Supabase oturumu
│   │   └── useTeamWorkspace.ts    # Ekipler, düzenleme, eşitleme ve çevrim içi listesi
│   ├── lib/
│   │   ├── supabase.ts            # Supabase istemcisi ve "beni hatırla"
│   │   ├── auth.ts                # Kullanıcı adıyla giriş, kayıt, şifre değiştirme
│   │   ├── teamStore.ts           # Tarayıcıdaki kayıtlar (localStorage)
│   │   ├── teamCloud.ts           # Buluttaki ekip işlemleri
│   │   ├── teamMerge.ts           # İki cihazdaki değişiklikleri birleştirme
│   │   ├── teamSync.ts            # Sürüm denetimli eşitleme
│   │   ├── releaseTiming.ts       # Çıkış tarihi, dönem ve çakışma hesabı
│   │   ├── steamCalendar.ts       # Yaklaşan festivaller, indirim çakışması ve Next Fest uygunluğu
│   │   ├── suggestDate.ts         # Daha sakin çıkış günü önerisi (perşembe)
│   │   ├── steamLinks.ts          # Steam mağaza bağlantıları
│   │   └── dates.ts               # Türkçe tarih yazımı
│   ├── data/
│   │   ├── marketDiscoveryGames.ts # Steam verisiyle hazırlanan 35 oyun (tek kaynak)
│   │   ├── competitors.ts         # Hazır takip listesi ve kayıtlı listelerin yenilenmesi
│   │   ├── socialTemplates.ts     # TikTok & Instagram hazır video senaryoları ve açıklamalar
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
├── supabase/
│   └── guvenli-kurulum.sql        # Tablolar, erişim kuralları ve eski ekiplerin taşınması
├── PROJECT_PLAN.md                # Fazlar ve kilometre taşları (Faz 1-10 tamamlandı)
├── AGENT.md                       # Bu dosya (Devir teslim kılavuzu)
├── README.md                      # Proje tanıtım ve çalıştırma rehberi
└── package.json                   # Bağımlılıklar (vite --open --host)
```

---

## 📋 Geliştirme İlkeleri & Kurallar

1. **Friendslop Türü Odaklılık:** Pazarlama tavsiyeleri genel kurumsal oyunlar için değil; doğrudan **viral TikTok klipleri, 4'lü streamer key paketleri, yakınlık sesi (proximity chat) anları ve topluluk odaklı indie pazarlama taktikleri** etrafında kurgulanmalıdır.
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
  - ✅ Ek Modül: Özel Instagram & TikTok video kurgu, kanca ve açıklama stüdyosu.
  - ✅ Ek Modül: Steam Festival Takvimi & Blackout indirim uyarısı.
  - ✅ Tüm kodlar Git üzerinde commit edilmiş ve üretim derlemesi (`npm run build`) doğrulanmıştır.

  - ✅ Faz 10 (28 Aralık 2026, canlıda): Supabase Auth ile giriş, yalnızca üyelere açık ekip verisi, kalıcı ve birleştirilen kayıt. Gerçek Supabase üzerinde denendi.
  - ✅ Oyun listesi Steam verisiyle yenilendi (28 Aralık 2026): 35 oyun, 10 tanesi hazır takip listesinde. Son yenileme: 29 Aralık 2026.
  - ✅ Steam takvimi Valve'ın resmi sayfasıyla yenilendi (29 Aralık 2026): Şubat 2027 Next Fest iptal edildi, sıradaki 14-21 Haziran 2027.
  - ✅ Arayüz sadeleştirildi (30 Aralık 2026): kartlar yerine tek çıkış takvimi, ikon ve rozet yok, açık/koyu tema.

* **Bilinmesi Gerekenler:**
  - `main` dalına gönderilen her şey canlı siteye (https://gamenews-teal.vercel.app/) çıkar.
  - Kesin günü olmayan oyuna tahmini gün yazılmaz; `releaseWindow` (`2027-Q1` ya da `2027`) kullanılır. Çakışma hesabı `src/lib/releaseTiming.ts` içindedir.
  - Hazır oyun listesi değişince kayıtlı ekiplerin listesi kendiliğinden yenilenir (`refreshCompetitors`); elle eklenen oyunlara dokunulmaz.
  - Steam takvimi yalnızca Valve'ın açıkladığı tarihleri içerir (https://partner.steamgames.com/doc/marketing/upcoming_events). Yeni indirim tarihi eklenince `steamFestivals.ts` içindeki `SALES_KNOWN_UNTIL` de ilerletilmelidir.
  - Hazır kontrol listesi görevlerinin metni değişince kayıtlı ekiplerde kendiliğinden yenilenir (`refreshChecklist`); işaretler ve elle eklenen görevler korunur.
  - Popülerlik seviyesi Steam takipçi sayısından tahmindir (1 takipçi ≈ 10 istek listesi).
  - Giriş gerçek e-posta kullanmaz; Supabase içinde "Confirm email" kapalı kalmalıdır ve "şifremi unuttum" özelliği yoktur.
  - Ücretsiz Supabase projesi uzun süre kullanılmazsa duraklatılabilir. Site "Buluta ulaşılamıyor" derse önce panelden projeyi yeniden başlatın.
  - `PlaybookSection.tsx`, `SteamCalendarSection.tsx`, `public/icons.svg` ve `lucide-react` artık sitede kullanılmıyor; silinmeleri kullanıcıya soruldu.
  - Test ve liste yenileme betikleri yalnızca geliştiricinin bilgisayarında, `yerel-araclar/` klasöründedir (kullanımı: `yerel-araclar/OKU.md`).

* **Sonraki Seans İçin Sıradaki Adımlar (Next Tasks):**
  1. **Gerçek telefonda deneme:** Şimdiye kadar yalnızca Chrome içinde telefon genişliğinde denendi.
  2. **Steam takvimini tamamlama:** Valve, 2027 Sonbahar İndirimi ile Ekim 2027 Next Fest tarihlerini açıklayınca eklenmeli.
  3. **Oyun listesini düzenli yenileme:** Tarihler kendiliğinden güncellenmez.
  4. **İsteğe bağlı:** Unutulan şifre için çözüm; Steam tarihlerini otomatik çekme.
