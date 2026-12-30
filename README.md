# Çıkmadan Önce

> Steam odaklı bağımsız oyun lansman, rakip çakışma analizi ve topluluk pazarlama istihbarat platformu.  
> **Hedef Tür:** Friendslop / Online Co-Op Party Games (*Lethal Company, Content Warning, Chained Together, Phasmophobia ekolü*).

🌐 **Canlı Uygulama:** [https://cikmadanonce-teal.vercel.app/](https://cikmadanonce-teal.vercel.app/)  
🔐 **Giriş:** Herkes kendi e-postası ve şifresiyle kayıt olur (eski kullanıcı adları da çalışır); ekibe davet koduyla katılır. Hesapsız da kullanılabilir, o zaman kayıtlar yalnızca o cihazda durur.

---

## 📌 Özellikler ve Modüller

1. **📡 Rakip Radarı & Çıkış Çakışması Analizörü (`RadarSection`):**
   - Hedef çıkış tarihinize göre Steam'deki benzer oyunlarla çıkış çakışması (release collision) riskini anlık hesaplar.
   - 🚨 Kritik Risk (±7 gün mesafedeki yüksek istek listeli rakipler), 🟡 Orta Risk ve 🟢 Güvenli Çıkış pencereleri.
   - Yeni keşfedilen rakip oyunları radara ekleme/silme (yerel hafızaya kaydedilir).

2. **Türe göre rakip bulma (`FindGamesView`):**
   - 87 türden biri ya da ikisi seçilir; o türün çıkacak oyunları Steam'den, en çok beklenenlerden başlayarak gelir.
   - Hedef haftayla çakışanlar işaretlenir, istenen oyun takip listesine eklenir.
   - Takip edilen oyunların çıkış tarihi günde bir kez Steam'den yenilenir; tarih değiştiyse önceki tarih de görünür.

3. **Oyunumuz (`OurGameSection`):**
   - Kendi Steam sayfanızı bağlarsınız; ad, görsel, tarih ve türler kendiliğinden gelir.
   - Takipçi sayısı gün gün kaydedilir ve grafikte gösterilir.
   - Steamworks'ten indirilen istek listesi dosyası (CSV) yüklenir; hafta hafta "ne yaptık" notlarıyla yan yana durur.

4. **📢 Tanıtım Kanalları Dizini (`MarketingSection`):**
   - Reddit (`r/IndieGaming`, `r/coopgaming`, `r/playmygame`), Discord ağları, Twitch co-op yayıncıları ve basın listesi.
   - En uygun paylaşım saatleri, topluluk kuralları ve Friendslop pazarlama tüyoları.

5. **✉️ Pitch & E-Posta Oluşturucu (`PitchStudioSection`):**
   - Yayıncılara 4'lü Steam Key gönderme şablonu (otomatik key üreticiyle).
   - Basın bülteni, samimi Reddit lansman hikayesi ve Discord duyuru metinleri.
   - Canlı metin doldurma ve tek tıkla panoya kopyalama.

6. **✅ Lansman Yol Haritası & Kontrol Listesi (`ChecklistSection`):**
   - 6 ay önceden çıkış sonrasına kadar tüm kritik kilometre taşları.
   - **Adım Adım Yapılış Kılavuzu:** Her maddenin altında açılabilir pratik rehber, püf noktaları (Pro-Tip) ve gereken araçlar.
   - % ilerleme çubuğu ve `localStorage` kalıcılığı.

7. **📖 Steam & Taktik Rehberi (`GuideSection`):**
   - Steam resmi festivalleri ve mevsimsel indirim takvimi (İndirim dönemi blackout uyarısı).
   - Friendslop viral oyun formülü ve Steam algoritmasının 3 gizli eşiği.

8. **📄 Dışa Aktarma, Rapor & Veri Yedekleme (`ReportExportSection`):**
   - **PDF Yazdır:** Sayfa sonu ve düzeni ayarlanmış A4 uyumlu resmi Lansman Raporu / Pitch Deck çıktısı.
   - **Markdown (.md):** Obsidian, Notion ve GitHub için tek tıkla indirilebilir master lansman kiti.
   - **JSON Yedekleme:** Yerel tarayıcı verilerini dışa aktarma ve başka cihaza geri yükleme.

9. **🔒 Kişisel Hesapla Giriş (`AuthGate`):**
   - E-postayla kayıt, "Şifremi unuttum" bağlantısı, hesaba e-posta ekleme. E-posta ekip arkadaşlarına gösterilmez.
   - Kullanıcı hesabını kendisi silebilir. Saklanan bilgiler `/gizlilik`, sık sorulanlar `/yardim` sayfasında yazar.
   - Şifreyi Supabase Auth doğrular; şifreler sitede ya da ekip verisinde tutulmaz.
   - "Beni hatırla", şifre değiştirme ve bu cihazdan çıkış.
   - Hesapsız kullanım: kayıtlar yalnızca o tarayıcıda durur.

10. **☁️ Ekip Kaydı ve Paylaşım (`useTeamWorkspace` & Supabase):**
   - Her değişiklik önce tarayıcıya, ardından buluta yazılır. İnternet kesilirse kayıt cihazda bekler, bağlantı gelince gönderilir.
   - İki kişi aynı anda düzenlerse değişiklikler birleştirilir. Aynı alan değiştiyse son kaydeden geçerli olur.
   - Bir ekibi yalnızca üyeleri görebilir. Katılmak için ekip penceresindeki davet kodu gerekir.
   - Ekibi yalnızca kuran kişi silebilir ya da üye çıkarabilir; üye çıkınca davet kodu yenilenir.

11. **👥 Ekip Üyeleri (`TeamManagementModal`):**
    - Davet koduyla katılanlar listeye kendiliğinden eklenir. Hesabı olmayan ekip arkadaşları elle eklenebilir (isim, rol, renk, Discord/e-posta).
    - Şu an çevrim içi olan üyeler listede görünür.
    - WhatsApp / Discord için tek tıkla kopyalanan hazır davet metni.

---

## 🚀 Kurulum ve Çalıştırma

Projeyi yerel ortamınızda başlatmak için:

```bash
# Bağımlılıkları yükleyin (ilk seferde)
npm install

# Geliştirme sunucusunu başlatın (Tarayıcı otomatik açılır)
npm run dev

# Üretim derlemesi (Production Build)
npm run build

# Kod kalitesi kontrolü (Linter)
npm run lint
```

Geliştirme sunucusu varsayılan olarak `http://localhost:5173/` adresinde çalışır.

---

### Bulut kurulumu (bir kez)

1. Supabase projesinde **SQL Editor**'ü açıp [`supabase/guvenli-kurulum.sql`](supabase/guvenli-kurulum.sql) dosyasının tamamını çalıştırın. Eski ekipler taşınır ve yeni davet kodları sonuç tablosunda görünür.
2. "Hesabımı sil" düğmesi için [`supabase/hesap-silme.sql`](supabase/hesap-silme.sql) dosyasını da çalıştırın. Kayıt ve şifre yenileme postaları için [`supabase/eposta-kurulumu.md`](supabase/eposta-kurulumu.md) adımlarını izleyin.
3. Takipçi sayısı her gün kendiliğinden kaydedilsin istiyorsanız [`supabase/takipci-kaydi.sql`](supabase/takipci-kaydi.sql) dosyasını da SQL Editor'de bir kez çalıştırın.
4. Başka bir Supabase projesi kullanacaksanız [`src/lib/supabase.ts`](src/lib/supabase.ts) içindeki adresi ve publishable anahtarı değiştirin. Gizli (secret / service_role) anahtarı asla buraya yazmayın.

---

## 🛠 Teknoloji Yığını

* **Ön Yüz:** React 19 + TypeScript + Vite
* **Stil:** Düz listeler, her sayfaya ayrı düz renk, Archivo yazı tipi, açık ve koyu tema
* **Veri:** Curated Datasets + Offline LocalStorage
* **Linter:** `oxlint`

---

## 🤖 Geliştirici & AI Devir Teslim

Sonraki geliştirme adımları ve mimari detaylar için lütfen [AGENT.md](AGENT.md) ve [PROJECT_PLAN.md](PROJECT_PLAN.md) dosyalarını inceleyin.
