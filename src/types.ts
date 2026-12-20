export type ActiveTab = 'katalog' | 'ranking' | 'profil';

export type CatalogFilter = 'wszystkie' | 'do_oceny' | 'ocenione';

export type TagVoteLevel = 'XD' | 'XDD' | 'XDDDDDDDDDD';

export interface AgentProfile {
  uid: string;
  codename: string;
  email: string;
  password: string;
  clearanceLabel: string;
  division: string;
  bio: string;
  avatarVariant: 'fox' | 'borsuk' | 'moth' | 'krystyna';
  accentHex: string;
  baseXp: number;
}

export interface SpecimenComment {
  id: string;
  authorUid: string;
  authorCodename: string;
  text: string;
  createdAt: number;
}

export interface TagVote {
  voterUid: string;
  voterCodename: string;
  level: TagVoteLevel;
  /** Waga: 1 (XD -> 0.5x), 2 (XDD -> 1.0x), 3 (XDDDDDDDDDD -> 1.5x) */
  weight: 1 | 2 | 3;
  createdAt: number;
}

export interface Specimen {
  id: string;
  caseNumber: string;
  authorUid: string;
  authorCodename: string;
  title: string;
  sightingDate: string;
  location: string;
  report: string;
  imageUrl: string;
  /** Ocena wyglądu kryptydy (1–10) ustawiana wyłącznie przez autora */
  appearanceScore: number;
  /** Przypięte przez autora standardowe tagi czynności */
  tags: string[];
  /** Głosy pozostałych agentów pod każdym tagiem: tag -> (voterUid -> TagVote) */
  tagVotes: Record<string, Record<string, TagVote>>;
  /**
   * Wydzielona flaga slotu specjalnego (czerwona pieczątka "SLOT SPECJALNY").
   */
  specialSlotActive: boolean;
  /** Wybrana pozycja z interaktywnej macierzy 01–30 (lub null jeśli jeszcze nie wskazano) */
  specialSlotIndex: number | null;
  /** Przygotowane miejsce na przyszłą sekcję tagów opisowych */
  descriptiveTags: string[];
  /** Szybkie reakcje emotkami bez wpływu na XP: emoji -> lista uid */
  reactions: Record<string, string[]>;
  comments: SpecimenComment[];
  createdAt: number;
}

export interface TagXpSummary {
  tag: string;
  baseXp: number;
  votes: TagVote[];
  avgWeight: number | null;
  multiplier: number;
  unanimousMax: boolean;
  bonusXp: number;
  finalTagXp: number;
}

export interface SpecimenXpBreakdown {
  appearanceScore: number;
  appearanceBaseXp: number;
  isAnomaly: boolean;
  tagSummaries: TagXpSummary[];
  tagsTotalXp: number;
  votedTagsCount: number;
  totalVotesCount: number;
  hasAnyUnanimousBonus: boolean;
  /** Standardowe XP za okaz (bez jackpotu x100) */
  baseTotalXp: number;
  /** Osobny bonus z przełącznika ENABLE_JACKPOT_X100 */
  jackpotBonusXp: number;
  /** Aktywny mnożnik specjalny (1 lub 100 gdy ENABLE_JACKPOT_X100 === true) */
  specialMultiplier: number;
  isCapped: boolean;
  finalXp: number;
  specialSlotActive: boolean;
  specialSlotIndex: number | null;
}

export interface RankTier {
  level: number;
  title: string;
  minXp: number;
  maxXp: number | null;
}

export interface AgentStats {
  agent: AgentProfile;
  /** Standardowe XP (ocena wyglądu + tagi czynności) */
  baseXp: number;
  /** Wydzielone bonusowe XP z aktywnego slotu specjalnego przy ENABLE_JACKPOT_X100 */
  jackpotBonusXp: number;
  /** Mnożnik specjalny (1x lub 100x gdy włączono jackpot) */
  specialMultiplier: number;
  /** Łączne XP uwzględniające ewentualny jackpotBonusXp */
  totalXp: number;
  specimensCount: number;
  anomaliesCount: number;
  specialSlotCount: number;
  tagVotesCastCount: number;
  tagVotesReceivedCount: number;
  commentsWrittenCount: number;
  avgAppearanceScore: number | null;
  rank: RankTier;
  nextRank: RankTier | null;
  progressPercent: number;
  xpToNext: number;
}

export type AchievementIconKey =
  | 'contact'
  | 'numbers'
  | 'risk'
  | 'unanimous'
  | 'heart'
  | 'special'
  | 'judge'
  | 'scribe';

export interface AchievementBadge {
  id: string;
  code: string;
  title: string;
  condition: string;
  unlocked: boolean;
  unlockedAt: number | null;
  progressLabel: string;
  tone: 'green' | 'amber' | 'red';
  iconKey: AchievementIconKey;
}

export interface ToastNotice {
  id: string;
  title: string;
  detail?: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}
