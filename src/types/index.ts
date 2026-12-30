export type PlatformType = 'Reddit' | 'Discord' | 'TikTok/Shorts' | 'Streamer' | 'Festival' | 'Press';

export type CollisionRisk = 'Low' | 'Medium' | 'High' | 'Critical';

export type WishlistTier = 'Very High (100k+)' | 'High (50k-100k)' | 'Moderate (10k-50k)' | 'Emerging (<10k)';

export type GameReleaseStatus = 'upcoming' | 'early_access' | 'released';

export interface CompetitorGame {
  id: string;
  title: string;
  developer: string;
  releaseDate: string; // YYYY-MM-DD; kesin gün bilinmiyorsa boş
  releaseWindow?: string; // Kesin gün yoksa dönem: '2027-05', '2027-Q2' ya da '2027'
  genreTags: string[];
  steamUrl?: string;
  wishlistTier: WishlistTier;
  collisionRisk: CollisionRisk;
  description: string;
  keyMechanics: string[];
  pricingEstimate?: string;
  headerImage?: string;
  appId?: number | string;
  releaseStatus?: GameReleaseStatus;
  wishlistEstimate?: string;
}

export interface MarketingChannel {
  id: string;
  name: string;
  platform: PlatformType;
  category: string;
  url: string;
  audienceSize: string;
  bestTiming: string;
  rulesSummary: string;
  strategyTip: string;
  tags: string[];
}

export interface PitchTemplate {
  id: string;
  title: string;
  category: 'Streamer 4-Pack' | 'Press / News' | 'Reddit Launch' | 'TikTok Hook' | 'Discord Community';
  subject: string;
  templateBody: string;
  tips: string[];
}

export interface ChecklistItem {
  id: string;
  phase: '6 Ay Önce' | '3 Ay Önce' | '1 Ay Önce' | 'Çıkış Haftası' | 'Çıkış Sonrası';
  task: string;
  description: string;
  isDone: boolean;
  priority: 'Kritik' | 'Önemli' | 'Tavsiye';
  howTo?: {
    steps: string[];
    proTip: string;
    toolsOrLinks?: string;
  };
}

export interface SteamFestivalEvent {
  id: string;
  name: string;
  type: 'Next Fest' | 'Seasonal Sale' | 'Themed Fest';
  startDate: string;
  endDate: string;
  description: string;
  developerAction: string;
  impactLevel: 'Extreme' | 'High' | 'Medium';
}

export type CloudSyncStatus = 'local' | 'connecting' | 'synced' | 'syncing' | 'error';

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  avatarColor: string;
  emailOrDiscord?: string;
  joinedAt: string;
}

/** Giriş yapmış kullanıcı. Şifre yalnızca Supabase'in giriş sisteminde durur, burada asla tutulmaz. */
export interface AppUser {
  id: string;
  /** Ekip verisine yazılmaz, ekip arkadaşlarına gösterilmez */
  email: string;
  name: string;
  role: string;
  avatarColor: string;
  createdAt: string;
}

export interface OnlineUserPresence {
  sessionId: string;
  id: string;
  name: string;
  role: string;
  avatarColor: string;
  isMe?: boolean;
}

export interface TeamWorkspace {
  id: string;
  teamName: string;
  gameTitle: string;
  targetDate: string;
  inviteCode: string;
  createdAt: string;
  updatedAt: string;
  /** Bulutta kayıtlı ve bu kullanıcı üyesi */
  cloud?: boolean;
  /** Bulutta oluşturulmayı bekliyor (örn. internet yokken kuruldu) */
  pendingUpload?: boolean;
  /** İlk açılıştaki, henüz dokunulmamış boş ekip */
  seed?: boolean;
  /** Ekibi kuran kullanıcı; yalnızca o silebilir */
  ownerId?: string | null;
}

/** Bir gündeki Steam takipçi sayısı; id gündür (YYYY-MM-DD) */
export interface FollowerDay {
  id: string;
  count: number;
}

/** Steamworks CSV'sinden bir günün istek listesi hareketi; id gündür */
export interface WishlistDay {
  id: string;
  adds: number;
  deletes: number;
  /** Satın alınan, etkinleştirilen ve hediye edilenler */
  bought: number;
}

/** O hafta yapılanlar; id haftanın pazartesisidir */
export interface WeekNote {
  id: string;
  text: string;
}

/** Ekibin kendi oyununun Steam verileri */
export interface OurGame {
  /** Bağlı oyun yoksa 0 */
  appId: number;
  followers: FollowerDay[];
  wishlist: WishlistDay[];
  notes: WeekNote[];
}

/** Bir ekibin birlikte düzenlenen bütün içeriği */
export interface TeamDoc {
  teamName: string;
  myGameTitle: string;
  targetDate: string;
  competitors: CompetitorGame[];
  checklist: ChecklistItem[];
  teamMembers: TeamMember[];
  /** Hiç oyun bağlanmadıysa yoktur */
  ourGame?: OurGame;
}
