// Steam etiket numaraları: https://store.steampowered.com/tagdata/populartags/turkish
// Yalnızca oyunun türünü ya da oynanışını anlatan etiketler; görünüm, ruh hali ve cinsel içerik etiketleri alınmaz.

export interface GenreGroup {
  name: string;
  genres: [id: number, label: string][];
}

export const genreGroups: GenreGroup[] = [
  {
    name: 'Birlikte oynanan',
    genres: [
      [3843, 'Çevrim içi co-op'],
      [3841, 'Yerel co-op'],
      [7178, 'Parti oyunu'],
      [745697, 'Sosyal çıkarım'],
      [1775, 'PvP'],
      [1754, 'MMORPG'],
    ],
  },
  {
    name: 'Korku ve hayatta kalma',
    genres: [
      [1667, 'Korku'],
      [1721, 'Psikolojik korku'],
      [3978, 'Hayatta kalma korkusu'],
      [1662, 'Hayatta kalma'],
      [1100689, 'Açık dünyada hayatta kalma ve üretim'],
      [1659, 'Zombi'],
    ],
  },
  {
    name: 'Aksiyon ve nişancı',
    genres: [
      [1663, 'FPS'],
      [3814, 'Üçüncü şahıs nişancı'],
      [1199779, 'Extraction shooter'],
      [353880, 'Looter shooter'],
      [1023537, 'Boomer shooter'],
      [4637, 'Üstten görünüşlü nişancı'],
      [176981, 'Battle royale'],
      [620519, 'Kahraman nişancısı'],
      [4255, "Shoot 'em up"],
      [4885, 'Mermi cehennemi'],
      [1646, 'Hack and slash'],
      [4158, "Beat 'em up"],
      [1743, 'Dövüş'],
      [1687, 'Gizlilik'],
    ],
  },
  {
    name: 'Roguelike ve kart',
    genres: [
      [1716, 'Roguelike'],
      [3959, 'Roguelite'],
      [42804, 'Aksiyon roguelike'],
      [723991, 'Mermi cenneti (Vampire Survivors tarzı)'],
      [32322, 'Deste kurma'],
      [1091588, 'Roguelike deste kurma'],
      [1666, 'Kart oyunu'],
      [1084988, 'Otomatik savaş'],
      [1720, 'Zindan keşfi'],
    ],
  },
  {
    name: 'RPG ve hikâye',
    genres: [
      [122, 'RPG'],
      [4231, 'Aksiyon RPG'],
      [4434, 'JRPG'],
      [4474, 'CRPG'],
      [21725, 'Taktiksel RPG'],
      [29482, 'Souls-like'],
      [916648, 'Yaratık toplama'],
      [1695, 'Açık dünya'],
      [3799, 'Görsel roman'],
      [5900, 'Yürüme simülatörü'],
      [5613, 'Dedektif'],
    ],
  },
  {
    name: 'Strateji',
    genres: [
      [9, 'Strateji'],
      [1676, 'RTS'],
      [1741, 'Sıra tabanlı strateji'],
      [14139, 'Sıra tabanlı taktik'],
      [4364, 'Büyük strateji'],
      [1670, '4X'],
      [1645, 'Kule savunması'],
      [1718, 'MOBA'],
    ],
  },
  {
    name: 'Yönetim ve simülasyon',
    genres: [
      [599, 'Simülasyon'],
      [12472, 'Yönetim'],
      [4328, 'Şehir kurma'],
      [220585, 'Koloni simülatörü'],
      [7332, 'Üs kurma'],
      [255534, 'Otomasyon ve fabrika'],
      [35079, 'İş simülatörü'],
      [91114, 'Dükkân işletme'],
      [87918, 'Çiftçilik'],
      [10235, 'Yaşam simülatörü'],
      [16598, 'Uzay simülasyonu'],
      [3810, 'Sandbox'],
    ],
  },
  {
    name: 'Bulmaca ve platform',
    genres: [
      [1664, 'Bulmaca'],
      [1698, 'Point & click'],
      [769306, 'Kaçış odası'],
      [1738, 'Gizli nesne'],
      [1625, 'Platform'],
      [5537, 'Bulmaca platform'],
      [3877, 'Zorlu platform'],
      [1628, 'Metroidvania'],
      [3968, 'Fizik tabanlı'],
    ],
  },
  {
    name: 'Hafif ve kısa',
    genres: [
      [97376, 'Rahatlatıcı (cozy)'],
      [615955, 'Idle'],
      [560542, 'Biriktirme (incremental)'],
      [1770, 'Kutu oyunu'],
      [24003, 'Kelime oyunu'],
      [1752, 'Ritim'],
    ],
  },
  {
    name: 'Yarış ve spor',
    genres: [
      [699, 'Yarış'],
      [1644, 'Araç kullanma'],
      [701, 'Spor'],
      [1254546, 'Futbol'],
      [15564, 'Balıkçılık'],
      [15045, 'Uçuş'],
    ],
  },
];

const labels = new Map(genreGroups.flatMap((group) => group.genres));

export const genreLabel = (id: number): string | undefined => labels.get(id);
