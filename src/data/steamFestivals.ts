import type { SteamFestivalEvent } from '../types';

// Kaynak: https://partner.steamgames.com/doc/marketing/upcoming_events (29 Aralık 2026'da kontrol edildi)
// Yalnızca Valve'ın tarihini açıkladığı etkinlikler yazılır. Geçmiş etkinlikler ekranda kendiliğinden gizlenir.

/** Valve'ın büyük indirim tarihlerini açıkladığı son gün. Sonrası için "çakışma yok" denemez. */
export const SALES_KNOWN_UNTIL = '2027-07-08';

export const steamFestivals: SteamFestivalEvent[] = [
  {
    id: 'fest-winter-2026',
    name: 'Steam Kış İndirimi (Winter Sale)',
    type: 'Seasonal Sale',
    startDate: '2026-12-17',
    endDate: '2027-01-04',
    description: 'Yıl sonundaki büyük Steam indirimi.',
    developerAction: 'Bu dönemde yeni oyun çıkarmayın; vitrin indirimli oyunlarla doludur.',
    impactLevel: 'Extreme',
  },
  {
    id: 'fest-couch-coop-2027',
    name: 'Couch Co-Op Fest (Aynı Ekranda Oynanan Oyunlar)',
    type: 'Themed Fest',
    startDate: '2027-02-08',
    endDate: '2027-02-15',
    description: 'Aynı cihazda birlikte oynanan oyunların festivali. Yalnızca çevrim içi co-op olan oyunlar katılamaz.',
    developerAction: 'Oyununuzda yerel co-op varsa başvurunun hâlâ açık olup olmadığını hemen Steamworks üzerinden kontrol edin.',
    impactLevel: 'Medium',
  },
  {
    id: 'fest-spring-2027',
    name: 'Steam İlkbahar İndirimi (Spring Sale)',
    type: 'Seasonal Sale',
    startDate: '2027-03-18',
    endDate: '2027-03-25',
    description: 'Bahar dönemi büyük indirim haftası.',
    developerAction: 'Çıkışınızı bu haftaya koymayın; indirim bittikten sonraki haftayı hedefleyin.',
    impactLevel: 'High',
  },
  {
    id: 'fest-mountaineering-2027',
    name: 'Mountaineering Fest (Tırmanış Oyunları)',
    type: 'Themed Fest',
    startDate: '2027-05-31',
    endDate: '2027-06-03',
    description: 'Dağ tırmanışı üzerine kurulu oyunların kısa festivali.',
    developerAction: 'Oyununuz birlikte tırmanma üzerineyse Steamworks üzerinden başvurun.',
    impactLevel: 'Medium',
  },
  {
    id: 'fest-next-jun-2027',
    name: 'Steam Next Fest (Haziran 2027)',
    type: 'Next Fest',
    startDate: '2027-06-14',
    endDate: '2027-06-21',
    description: 'Çıkmamış oyunların ücretsiz demolarla tanıtıldığı festival. Şubat 2027 festivali Valve tarafından iptal edildi; tarihi belli olan sıradaki festival budur.',
    developerAction: 'Son başvuru 25 Nisan 2027 (TR saatiyle 26 Nisan 09:59). Demoyu incelemeye 10 Mayıs\'a kadar gönderin. Oyununuz festival bitmeden (21 Haziran) çıkarsa katılamaz.',
    impactLevel: 'Extreme',
  },
  {
    id: 'fest-summer-2027',
    name: 'Steam Yaz İndirimi (Summer Sale)',
    type: 'Seasonal Sale',
    startDate: '2027-06-24',
    endDate: '2027-07-08',
    description: 'Yaz dönemindeki iki haftalık büyük Steam indirimi.',
    developerAction: 'Haziran Next Fest\'inden sadece 3 gün sonra başlar. Festivale katılırsanız çıkışı 8 Temmuz sonrasına planlayın.',
    impactLevel: 'Extreme',
  },
];
