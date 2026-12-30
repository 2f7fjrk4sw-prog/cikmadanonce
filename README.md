# Çıkmadan Önce

Steam'de oyun çıkaracak ekipler için ücretsiz bir planlama sitesi. Aynı dönemde hangi oyunların çıktığını gösterir, çıkış gününü seçmenize yardım eder ve çıkışa kadar yapılacakları ekibinizle tek yerde toplar.

**Siteyi açın: [cikmadanonce-teal.vercel.app](https://cikmadanonce-teal.vercel.app/)**

Hesap açmadan da deneyebilirsiniz: giriş ekranında "Hesapsız devam et" deyin.

![Giriş ekranı: solda giriş formu, sağda yakında çıkacak oyunların kapakları](docs/giris.jpg)

## Ne işe yarar?

Oyununuz, çok beklenen bir oyunla aynı haftaya ya da büyük bir Steam indirimine denk gelirse gözden kaçabilir. Site bunu önceden görmeniz için var.

### Çıkış gününü seçin

Hedef tarihinizi yazarsınız. Takip ettiğiniz oyunlar ve Steam indirimleri aynı takvimde sıralanır. Büyük bir oyunla aranızda 7 gün ya da daha az varsa site uyarır ve daha sakin bir gün önerir.

![Rakipler sayfası: hedef tarih, uyarı ve tarihe göre sıralı oyunlar](docs/rakipler.jpg)

### Kendi türünüzdeki rakipleri bulun

Korkudan şehir kurmaya 80'den fazla tür var. Birini ya da ikisini seçin, o türde çıkacak oyunlar Steam'den gelsin. Takibe aldığınız oyunların tarihi günde bir kez yenilenir; ertelenen oyunun eski tarihini de görürsünüz.

![Rakip bul sayfası: korku türünde çıkacak oyunlar](docs/rakip-bul.jpg)

### Oyununuzun gidişatını izleyin

Steam sayfanızı bağlayın, takipçi sayınız gün gün kaydedilsin. Steamworks'ten indirdiğiniz istek listesi dosyasını da yükleyebilirsiniz. Her haftanın yanına ne yaptığınızı yazarsanız neyin işe yaradığı ortaya çıkar.

![Oyunumuz sayfası: takipçi sayısı ve grafiği](docs/oyunumuz.jpg)

*Görüntüdeki oyun ve sayılar örnektir.*

### Diğer bölümler

- **Yapılacaklar:** Çıkıştan 6 ay öncesinden çıkış sonrasına kadar hazır görev listesi. Her görevin nasıl yapılacağı altında yazar, kendi görevlerinizi de ekleyebilirsiniz.
- **Tanıtım:** Oyunu paylaşabileceğiniz yerler; yayıncı, basın, Reddit ve Discord için hazır mesajlar. Bu bölümün önerileri daha çok birlikte oynanan oyunlara göre yazıldı.
- **Steam:** Yaklaşan indirimler ve festivaller, Next Fest'e katılıp katılamayacağınız.
- **Rapor:** Rakipleri, yapılacakları ve takvimi tek metin olarak kopyalayın, indirin ya da yazdırın. Bütün kayıtların yedeği de buradan alınır.

## Ekiple kullanmak

E-postayla hesap açın ve ekip arkadaşlarınıza davet kodunu gönderin. Biri bir şeyi değiştirince diğerleri de görür. İnternet kesilirse yazdıklarınız cihazda bekler, bağlantı gelince gönderilir.

Ekibin kayıtlarını yalnızca üyeleri görür. Reklam ve ziyaretçi takibi yoktur, hesabınızı istediğiniz zaman kendiniz silebilirsiniz. Ayrıntılar sitenin [Gizlilik](https://cikmadanonce-teal.vercel.app/gizlilik) sayfasında, sık sorulanlar [Yardım](https://cikmadanonce-teal.vercel.app/yardim) sayfasında.

## Sayılar nereden geliyor?

- Oyun adları, tarihler, görseller ve takipçi sayıları Steam'in herkese açık sayfalarından alınır.
- Rakiplerin istek listesi seviyesi **tahmindir**. Steam gerçek sayıyı yalnızca oyunun sahibine gösterir.
- Kendi istek listeniz yalnızca sizin yüklediğiniz dosyadan okunur. Site Steamworks şifrenizi ya da anahtarınızı istemez.

Bu site Valve'a ait değildir ve Valve ile bir bağı yoktur. Oyun görselleri kendi sahiplerinindir.

## Geliştiriciler için

React 19, TypeScript ve Vite ile yazıldı. Hesaplar ve ekip kayıtları Supabase'de durur, site Vercel'de yayınlanır.

```bash
npm install
npm run dev      # http://localhost:5173
npm run lint
npm run build
```

- `npm run dev` yalnızca arayüzü açar. Steam'den canlı bilgi getiren işlevler `api/` klasöründedir ve Vercel'de çalışır; yerelde "Rakip bul" gibi bölümler bu yüzden boş kalır.
- Yerel kopya da sitenin gerçek veritabanına bağlanır. Denemek için "Hesapsız devam et" yeterlidir.

| Klasör | İçinde ne var |
|---|---|
| `src/components` | Sayfalar ve pencereler |
| `src/hooks`, `src/lib` | Ekip kaydı, eşitleme, tarih ve çakışma hesabı |
| `src/data` | Hazır görevler, mesajlar, türler ve Steam takvimi |
| `api` | Steam'den bilgi alan sunucu işlevleri |
| `supabase` | Veritabanı kurulum dosyaları |

<details>
<summary>Kendi kopyanızı kurmak</summary>

1. Yeni bir Supabase projesi açın. Adresini ve publishable anahtarını [`src/lib/supabase.ts`](src/lib/supabase.ts) dosyasına yazın. Gizli (secret / service_role) anahtarı koda koymayın.
2. SQL Editor'de [`guvenli-kurulum.sql`](supabase/guvenli-kurulum.sql) dosyasını çalıştırın. Hesap silme için [`hesap-silme.sql`](supabase/hesap-silme.sql), günlük takipçi kaydı için [`takipci-kaydi.sql`](supabase/takipci-kaydi.sql) dosyasını da çalıştırın.
3. Kayıt ve şifre postaları için [`eposta-kurulumu.md`](supabase/eposta-kurulumu.md) adımlarını izleyin. Oradaki site adresinin yerine kendi adresinizi yazın.
4. Depoyu Vercel'e bağlayın. `main` dalına gönderilen her değişiklik yayına çıkar.

</details>

Kodun ayrıntıları ve çalışma kuralları [AGENT.md](AGENT.md), projenin geçmişi [PROJECT_PLAN.md](PROJECT_PLAN.md) dosyasında.
