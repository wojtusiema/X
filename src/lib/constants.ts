import {
  AchievementBadge,
  AgentProfile,
  AgentStats,
  RankTier,
  Specimen,
  SpecimenXpBreakdown,
  TagVoteLevel,
  TagXpSummary,
} from '../types';
import {
  ENABLE_JACKPOT_X100,
  SPECIAL_JACKPOT_MULTIPLIER,
} from '../config/matrixConfig';

/**
 * Opcjonalny bezpiecznik antyinflacyjny dla standardowego XP za pojedynczy post.
 */
export const ENABLE_POST_XP_CAP = false;
export const MAX_XP_PER_POST = 600;

/** Bonus procentowy za jednomyślne "XDDDDDDDDDD" wszystkich głosujących na danym tagu */
export const UNANIMOUS_TAG_BONUS_RATE = 0.05;

/** Domyślne bazy XP dla tagów czynności */
export const TAG_BASE_XP: Record<string, number> = {
  'krótka gadka': 10,
  zdjęcie: 10,
  'wzięcie Instagrama': 25,
  'wzięcie numeru telefonu': 25,
  przytulanie: 50,
  całowanie: 250,
};

export const DEFAULT_CUSTOM_TAG_BASE_XP = 10;

export const PRESET_ACTIVITY_TAGS: string[] = [
  'krótka gadka',
  'zdjęcie',
  'wzięcie Instagrama',
  'wzięcie numeru telefonu',
  'przytulanie',
  'całowanie',
];

export function getTagBaseXp(tag: string): number {
  const exact = TAG_BASE_XP[tag];
  if (exact !== undefined) return exact;
  const normalized = Object.entries(TAG_BASE_XP).find(
    ([key]) => key.toLowerCase() === tag.trim().toLowerCase()
  );
  return normalized ? normalized[1] : DEFAULT_CUSTOM_TAG_BASE_XP;
}

export const TAG_VOTE_OPTIONS: Array<{
  level: TagVoteLevel;
  weight: 1 | 2 | 3;
  fractionLabel: string;
  multiplierLabel: string;
  shortLabel: string;
}> = [
  { level: 'XD', weight: 1, fractionLabel: '1/3', multiplierLabel: '0.5x', shortLabel: 'XD' },
  { level: 'XDD', weight: 2, fractionLabel: '2/3', multiplierLabel: '1.0x', shortLabel: 'XDD' },
  {
    level: 'XDDDDDDDDDD',
    weight: 3,
    fractionLabel: '3/3',
    multiplierLabel: '1.5x',
    shortLabel: 'XDDDDDDDDDD',
  },
];

export const QUICK_REACTIONS: string[] = ['😂', '💀', '🤡', '👀', '🫡', '🔥'];

export const RANK_TIERS: RankTier[] = [
  { level: 1, title: 'Świeżak w Terenie', minXp: 0, maxXp: 199 },
  { level: 2, title: 'Badacz Przypałów', minXp: 200, maxXp: 449 },
  { level: 3, title: 'Łowca Żenujących Ujęć', minXp: 450, maxXp: 799 },
  { level: 4, title: 'Kryptozoolog Naczelny', minXp: 800, maxXp: 1299 },
  { level: 5, title: 'Legenda Strefy 51', minXp: 1300, maxXp: null },
];

export const MOCK_AGENTS: AgentProfile[] = [
  {
    uid: 'agent-foxik',
    codename: 'Foxik_94',
    email: 'foxik@kryptydy.pl',
    password: 'prawda123',
    clearanceLabel: 'Poziom 3 · Terenowiec',
    division: 'Sekcja Nocnych Przekąsek',
    bio: 'Wierzy, że każda rozmazana fotka z Nokii to dowód na istnienie nieznanej cywilizacji lub po prostu wujka wracającego z wesela.',
    avatarVariant: 'fox',
    accentHex: '#39ff14',
    baseXp: 0,
  },
  {
    uid: 'agent-borsuk',
    codename: 'Borsuk_PL',
    email: 'borsuk@kryptydy.pl',
    password: 'kebab456',
    clearanceLabel: 'Poziom 2 · Dokumentacja',
    division: 'Archiwum Niewyraźnych Kadrów',
    bio: 'Posiadacz najgorszego stabilizatora ręki w powiecie. Twierdzi, że w jego bloku na trzecim piętrze grawitacja działa wybiórczo.',
    avatarVariant: 'borsuk',
    accentHex: '#22c55e',
    baseXp: 0,
  },
  {
    uid: 'agent-krzysiek',
    codename: 'Mothman_Krzysiek',
    email: 'krzysiek@kryptydy.pl',
    password: 'zarowka789',
    clearanceLabel: 'Poziom 4 · Anomalie',
    division: 'Laboratorium Dźwięków Podejrzanych',
    bio: 'Specjalizuje się w rozpoznawaniu dźwięków z piwnicy i niekontrolowanej walce z ćmami balkonowymi o 2:15 w nocy.',
    avatarVariant: 'moth',
    accentHex: '#d99b26',
    baseXp: 0,
  },
  {
    uid: 'agent-krystyna',
    codename: 'Krystyna_X',
    email: 'krystyna@kryptydy.pl',
    password: 'akta007',
    clearanceLabel: 'Poziom 5 · Nadzór',
    division: 'Kuratorium Archiwum Żenady',
    bio: 'Jedyna osoba w grupie, która pamięta o czyszczeniu obiektywu. Prowadzi bezlitosną punktację wszystkich nocnych incydentów.',
    avatarVariant: 'krystyna',
    accentHex: '#c94a3a',
    baseXp: 0,
  },
];

/**
 * Bazowe XP za ocenę wyglądu kryptydy (ustawianą WYŁĄCZNIE przez autora):
 * 1 -> 150 XP, 2 -> 120 XP, 3 -> 90 XP, 4 -> 60 XP, 5 -> 30 XP, 6–10 -> 0 XP
 */
export function getBaseXpForAppearance(score: number): number {
  const clamped = Math.max(1, Math.min(10, Math.round(score)));
  if (clamped > 5) return 0;
  return (6 - clamped) * 30;
}

/**
 * Wylicza XP za okaz z rozdzieleniem na:
 * - baseTotalXp (ocena wyglądu autora + suma XP ze wszystkich tagów)
 * - jackpotBonusXp (aktywny tylko gdy ENABLE_JACKPOT_X100 === true oraz specialSlotActive === true)
 */
export function calculateSpecimenXp(specimen: Specimen): SpecimenXpBreakdown {
  const appearanceScore = Math.max(1, Math.min(10, Math.round(specimen.appearanceScore)));
  const appearanceBaseXp = getBaseXpForAppearance(appearanceScore);
  const isAnomaly = appearanceScore <= 5;

  const tagSummaries: TagXpSummary[] = specimen.tags.map((tag) => {
    const baseXp = getTagBaseXp(tag);
    const tagVotesMap = specimen.tagVotes[tag] ?? {};
    const votes = Object.values(tagVotesMap).sort((a, b) => a.createdAt - b.createdAt);

    const avgWeight =
      votes.length > 0
        ? votes.reduce((sum, v) => sum + v.weight, 0) / votes.length
        : null;

    const multiplier = avgWeight !== null ? avgWeight * 0.5 : 1.0;
    const rawTagXp = baseXp * multiplier;

    const unanimousMax = votes.length > 0 && votes.every((v) => v.weight === 3);
    const bonusExact = unanimousMax ? rawTagXp * UNANIMOUS_TAG_BONUS_RATE : 0;
    const finalTagXp = Math.round(rawTagXp + bonusExact);

    return {
      tag,
      baseXp,
      votes,
      avgWeight,
      multiplier,
      unanimousMax,
      bonusXp: Math.round(bonusExact),
      finalTagXp,
    };
  });

  const tagsTotalXp = tagSummaries.reduce((sum, t) => sum + t.finalTagXp, 0);
  const votedTagsCount = tagSummaries.filter((t) => t.votes.length > 0).length;
  const totalVotesCount = tagSummaries.reduce((sum, t) => sum + t.votes.length, 0);
  const hasAnyUnanimousBonus = tagSummaries.some((t) => t.unanimousMax);

  const rawBase = appearanceBaseXp + tagsTotalXp;
  const isCapped = ENABLE_POST_XP_CAP && rawBase > MAX_XP_PER_POST;
  const baseTotalXp = isCapped ? MAX_XP_PER_POST : rawBase;

  const specialSlotActive = Boolean(specimen.specialSlotActive);
  const specialMultiplier =
    specialSlotActive && ENABLE_JACKPOT_X100 ? SPECIAL_JACKPOT_MULTIPLIER : 1;
  const jackpotBonusXp =
    specialMultiplier > 1 ? baseTotalXp * (specialMultiplier - 1) : 0;

  return {
    appearanceScore,
    appearanceBaseXp,
    isAnomaly,
    tagSummaries,
    tagsTotalXp,
    votedTagsCount,
    totalVotesCount,
    hasAnyUnanimousBonus,
    baseTotalXp,
    jackpotBonusXp,
    specialMultiplier,
    isCapped,
    finalXp: baseTotalXp + jackpotBonusXp,
    specialSlotActive,
    specialSlotIndex: specimen.specialSlotIndex ?? null,
  };
}

export function getUnvotedTagsForUser(specimen: Specimen, userUid: string): string[] {
  if (specimen.authorUid === userUid) return [];
  return specimen.tags.filter((tag) => !specimen.tagVotes[tag]?.[userUid]);
}

const now = Date.now();
const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

export const INITIAL_SPECIMENS: Specimen[] = [
  {
    id: 'spec-005',
    caseNumber: 'AKTA-005',
    authorUid: 'agent-krzysiek',
    authorCodename: 'Mothman_Krzysiek',
    title: 'Balkonowy Pogromca Ciem (Gatunek Szlafrokowy)',
    sightingDate: '2026-12-18',
    location: 'Osiedle Tysiąclecia, blok 14B, 3. piętro',
    report:
      'O godzinie 02:14 świadek zauważył silne wyładowania świetlne na balkonie sąsiada. Zbliżenie ujawniło osobnika w bojowych okularach pływackich i kraciastym szlafroku, wymachującego drewnianą miotłą w kierunku roju ciem. Na próbę kontaktu dźwiękowego („Stary, śpij!”) obiekt odpowiedział niezrozumiałym syczeniem i zniknął za firanką.',
    imageUrl: '/src/assets/images/specimen_balcony_moth_1797774903620.jpg',
    appearanceScore: 2,
    tags: ['krótka gadka', 'zdjęcie'],
    tagVotes: {
      'krótka gadka': {
        'agent-krystyna': {
          voterUid: 'agent-krystyna',
          voterCodename: 'Krystyna_X',
          level: 'XDDDDDDDDDD',
          weight: 3,
          createdAt: now - 3 * HOUR,
        },
        'agent-borsuk': {
          voterUid: 'agent-borsuk',
          voterCodename: 'Borsuk_PL',
          level: 'XDD',
          weight: 2,
          createdAt: now - 2 * HOUR,
        },
      },
      zdjęcie: {
        'agent-krystyna': {
          voterUid: 'agent-krystyna',
          voterCodename: 'Krystyna_X',
          level: 'XDDDDDDDDDD',
          weight: 3,
          createdAt: now - 3 * HOUR,
        },
      },
    },
    specialSlotActive: false,
    specialSlotIndex: null,
    descriptiveTags: [],
    reactions: {
      '💀': ['agent-krystyna', 'agent-borsuk'],
      '😂': ['agent-borsuk'],
      '🫡': ['agent-krzysiek'],
    },
    comments: [
      {
        id: 'cmt-501',
        authorUid: 'agent-krystyna',
        authorCodename: 'Krystyna_X',
        text: 'Okulary pływackie na balkonie to absolutny szczyt przygotowania taktycznego. Pod zdjęciem bez wahania maksymalny śmiech.',
        createdAt: now - 3 * HOUR,
      },
      {
        id: 'cmt-502',
        authorUid: 'agent-borsuk',
        authorCodename: 'Borsuk_PL',
        text: 'Potwierdzam, widziałem cień tej miotły z przystanku tramwajowego.',
        createdAt: now - 2 * HOUR,
      },
    ],
    createdAt: now - 5 * HOUR,
  },
  {
    id: 'spec-004',
    caseNumber: 'AKTA-004',
    authorUid: 'agent-borsuk',
    authorCodename: 'Borsuk_PL',
    title: 'Yeti z Żywopłotu (Podgatunek Ostry Sos)',
    sightingDate: '2026-12-15',
    location: 'Kiosk pod dworcem PKS, skrzyżowanie z ul. Dworcową',
    report:
      'Podczas nocnego patrolu po imprezie firmowej obiektyw uchwycił nieznanego hominida ukrytego w tui tuż obok budki z kebabem. Osobnik reagował agresywnym spojrzeniem na błysk flesza i kurczowo ochraniał foliowe zawiniątko przed odebraniem. Badanie DNA wykazało wysokie stężenie sosu czosnkowego.',
    imageUrl: '/src/assets/images/specimen_kebab_sasquatch_1797774900973.jpg',
    appearanceScore: 1,
    tags: ['krótka gadka', 'wzięcie Instagrama', 'zdjęcie'],
    tagVotes: {
      'krótka gadka': {
        'agent-krzysiek': {
          voterUid: 'agent-krzysiek',
          voterCodename: 'Mothman_Krzysiek',
          level: 'XDDDDDDDDDD',
          weight: 3,
          createdAt: now - 1 * DAY,
        },
        'agent-krystyna': {
          voterUid: 'agent-krystyna',
          voterCodename: 'Krystyna_X',
          level: 'XDDDDDDDDDD',
          weight: 3,
          createdAt: now - 18 * HOUR,
        },
      },
      'wzięcie Instagrama': {
        'agent-krystyna': {
          voterUid: 'agent-krystyna',
          voterCodename: 'Krystyna_X',
          level: 'XDD',
          weight: 2,
          createdAt: now - 17 * HOUR,
        },
      },
      zdjęcie: {
        'agent-krzysiek': {
          voterUid: 'agent-krzysiek',
          voterCodename: 'Mothman_Krzysiek',
          level: 'XDDDDDDDDDD',
          weight: 3,
          createdAt: now - 1 * DAY,
        },
        'agent-krystyna': {
          voterUid: 'agent-krystyna',
          voterCodename: 'Krystyna_X',
          level: 'XDDDDDDDDDD',
          weight: 3,
          createdAt: now - 18 * HOUR,
        },
      },
    },
    specialSlotActive: false,
    specialSlotIndex: null,
    descriptiveTags: [],
    reactions: {
      '🔥': ['agent-krzysiek', 'agent-krystyna'],
      '💀': ['agent-krzysiek'],
      '👀': ['agent-foxik'],
    },
    comments: [
      {
        id: 'cmt-401',
        authorUid: 'agent-krzysiek',
        authorCodename: 'Mothman_Krzysiek',
        text: 'Te czerwone oczy z lampy błyskowej są wręcz podręcznikowe. Złoto archiwum.',
        createdAt: now - 20 * HOUR,
      },
    ],
    createdAt: now - 2 * DAY,
  },
  {
    id: 'spec-003',
    caseNumber: 'AKTA-003',
    authorUid: 'agent-krystyna',
    authorCodename: 'Krystyna_X',
    title: 'Srebrny Gnom z Pętli Autobusowej',
    sightingDate: '2026-12-11',
    location: 'Przystanek Nocny N04, kierunek Obwodnica',
    report:
      'Nagranie z ukrytego monitoringu potwierdza obecność humanoida owiniętego całkowicie w folię ratunkową NRC. Istota siedziała nieruchomo przez 42 minuty, konsumując wilgotnego precla i spoglądając w mgłę, jakby oczekiwała na statek matkę (albo opóźnioną linię nocną, co w sumie brzmi równie nieprawdopodobnie).',
    imageUrl: '/src/assets/images/specimen_bus_stop_gnome_1797774901049.jpg',
    appearanceScore: 3,
    tags: ['krótka gadka', 'wzięcie numeru telefonu'],
    tagVotes: {
      'krótka gadka': {
        'agent-foxik': {
          voterUid: 'agent-foxik',
          voterCodename: 'Foxik_94',
          level: 'XDD',
          weight: 2,
          createdAt: now - 3 * DAY,
        },
        'agent-borsuk': {
          voterUid: 'agent-borsuk',
          voterCodename: 'Borsuk_PL',
          level: 'XDD',
          weight: 2,
          createdAt: now - 2 * DAY,
        },
      },
      'wzięcie numeru telefonu': {
        'agent-foxik': {
          voterUid: 'agent-foxik',
          voterCodename: 'Foxik_94',
          level: 'XDDDDDDDDDD',
          weight: 3,
          createdAt: now - 3 * DAY,
        },
        'agent-borsuk': {
          voterUid: 'agent-borsuk',
          voterCodename: 'Borsuk_PL',
          level: 'XDD',
          weight: 2,
          createdAt: now - 2 * DAY,
        },
      },
    },
    specialSlotActive: false,
    specialSlotIndex: null,
    descriptiveTags: [],
    reactions: {
      '😂': ['agent-foxik', 'agent-borsuk'],
      '🤡': ['agent-krzysiek'],
    },
    comments: [
      {
        id: 'cmt-301',
        authorUid: 'agent-foxik',
        authorCodename: 'Foxik_94',
        text: 'Wygląda jakby odłączył się od bazy na Marsie przez brak zasięgu LTE.',
        createdAt: now - 3 * DAY,
      },
    ],
    createdAt: now - 4 * DAY,
  },
  {
    id: 'spec-002',
    caseNumber: 'AKTA-002',
    authorUid: 'agent-foxik',
    authorCodename: 'Foxik_94',
    title: 'Potwór z Loch Biedronka',
    sightingDate: '2026-12-06',
    location: 'Jezioro Ciemne, pomost zachodni o świcie',
    report:
      'O 05:30 mgła opadła na tyle nisko, że udało się zarejestrować legendarny kręgosłup wodnego drapieżnika. Sceptycy twierdzą, że to tylko zatopiony wózek sklepowy pokryty glonami. Agenci sekcji terenowej odrzucają tę teorię jako rządową dezinformację – wyraźnie słychać było zgrzytanie kółka przed zanurzeniem.',
    imageUrl: '/src/assets/images/specimen_lake_trolley_1797774902101.jpg',
    appearanceScore: 7,
    tags: ['zdjęcie', 'przytulanie'],
    tagVotes: {
      zdjęcie: {
        'agent-borsuk': {
          voterUid: 'agent-borsuk',
          voterCodename: 'Borsuk_PL',
          level: 'XD',
          weight: 1,
          createdAt: now - 5 * DAY,
        },
        'agent-krzysiek': {
          voterUid: 'agent-krzysiek',
          voterCodename: 'Mothman_Krzysiek',
          level: 'XDD',
          weight: 2,
          createdAt: now - 4 * DAY,
        },
      },
      przytulanie: {
        'agent-borsuk': {
          voterUid: 'agent-borsuk',
          voterCodename: 'Borsuk_PL',
          level: 'XDD',
          weight: 2,
          createdAt: now - 5 * DAY,
        },
      },
    },
    specialSlotActive: false,
    specialSlotIndex: null,
    descriptiveTags: [],
    reactions: {
      '👀': ['agent-krystyna'],
      '😂': ['agent-borsuk'],
    },
    comments: [
      {
        id: 'cmt-201',
        authorUid: 'agent-krystyna',
        authorCodename: 'Krystyna_X',
        text: 'Dałeś aż 7/10, więc baza z wyglądu to 0 XP, ale samo przytulanie uratowało wynik.',
        createdAt: now - 4 * DAY,
      },
    ],
    createdAt: now - 6 * DAY,
  },
  {
    id: 'spec-001',
    caseNumber: 'AKTA-001',
    authorUid: 'agent-borsuk',
    authorCodename: 'Borsuk_PL',
    title: 'Krąg Zbożowy i Zapiekanka z Półpiętra',
    sightingDate: '2026-12-01',
    location: 'Klatka schodowa B, między 2. a 3. piętrem',
    report:
      'Niewyjaśniony obiekt pieczywopodobny z pieczarkami pojawił się na linoleum bez żadnych śladów kroków. Ktoś (prawdopodobnie służby sprzątające lub istoty wyższe) zakreślił wokół anomalii precyzyjny kredowy okrąg. Ser pozostawał podejrzanie ciepły pomimo przeciągu. Dowód zniknął do rana.',
    imageUrl: '/src/assets/images/specimen_corridor_zapiekanka_1797774901727.jpg',
    appearanceScore: 4,
    tags: ['zdjęcie', 'całowanie'],
    tagVotes: {
      zdjęcie: {
        'agent-foxik': {
          voterUid: 'agent-foxik',
          voterCodename: 'Foxik_94',
          level: 'XDD',
          weight: 2,
          createdAt: now - 7 * DAY,
        },
        'agent-krzysiek': {
          voterUid: 'agent-krzysiek',
          voterCodename: 'Mothman_Krzysiek',
          level: 'XD',
          weight: 1,
          createdAt: now - 6 * DAY,
        },
        'agent-krystyna': {
          voterUid: 'agent-krystyna',
          voterCodename: 'Krystyna_X',
          level: 'XDD',
          weight: 2,
          createdAt: now - 6 * DAY,
        },
      },
      całowanie: {
        'agent-foxik': {
          voterUid: 'agent-foxik',
          voterCodename: 'Foxik_94',
          level: 'XDDDDDDDDDD',
          weight: 3,
          createdAt: now - 7 * DAY,
        },
        'agent-krzysiek': {
          voterUid: 'agent-krzysiek',
          voterCodename: 'Mothman_Krzysiek',
          level: 'XDDDDDDDDDD',
          weight: 3,
          createdAt: now - 6 * DAY,
        },
        'agent-krystyna': {
          voterUid: 'agent-krystyna',
          voterCodename: 'Krystyna_X',
          level: 'XDDDDDDDDDD',
          weight: 3,
          createdAt: now - 6 * DAY,
        },
      },
    },
    specialSlotActive: true,
    specialSlotIndex: 7,
    descriptiveTags: [],
    reactions: {
      '💀': ['agent-foxik', 'agent-krystyna'],
      '🤡': ['agent-borsuk'],
    },
    comments: [
      {
        id: 'cmt-101',
        authorUid: 'agent-foxik',
        authorCodename: 'Foxik_94',
        text: 'Klasyczny przypadek teleportacji po 3 w nocy. Przynajmniej keczupu nie rozlano.',
        createdAt: now - 7 * DAY,
      },
    ],
    createdAt: now - 8 * DAY,
  },
];

export function getRankForXp(xp: number): {
  rank: RankTier;
  nextRank: RankTier | null;
  progressPercent: number;
  xpToNext: number;
} {
  let current = RANK_TIERS[0];
  let next: RankTier | null = RANK_TIERS[1];

  for (let i = 0; i < RANK_TIERS.length; i++) {
    const tier = RANK_TIERS[i];
    if (xp >= tier.minXp) {
      current = tier;
      next = RANK_TIERS[i + 1] ?? null;
    }
  }

  if (!next) {
    return {
      rank: current,
      nextRank: null,
      progressPercent: 100,
      xpToNext: 0,
    };
  }

  const range = next.minXp - current.minXp;
  const gained = Math.max(0, xp - current.minXp);
  const progressPercent = Math.min(100, Math.round((gained / range) * 100));

  return {
    rank: current,
    nextRank: next,
    progressPercent,
    xpToNext: Math.max(0, next.minXp - xp),
  };
}

export function computeAgentStats(
  agents: AgentProfile[],
  specimens: Specimen[]
): AgentStats[] {
  return agents
    .map((agent) => {
      const ownSpecimens = specimens.filter((s) => s.authorUid === agent.uid);
      const specimensCount = ownSpecimens.length;

      let baseXp = agent.baseXp;
      let jackpotBonusXp = 0;
      let anomaliesCount = 0;
      let specialSlotCount = 0;
      let appearanceSum = 0;
      let tagVotesReceivedCount = 0;

      for (const spec of ownSpecimens) {
        const breakdown = calculateSpecimenXp(spec);
        baseXp += breakdown.baseTotalXp;
        jackpotBonusXp += breakdown.jackpotBonusXp;
        if (breakdown.isAnomaly) anomaliesCount += 1;
        if (spec.specialSlotActive) specialSlotCount += 1;
        appearanceSum += spec.appearanceScore;
        tagVotesReceivedCount += breakdown.totalVotesCount;
      }

      const specialMultiplier =
        specialSlotCount > 0 && ENABLE_JACKPOT_X100 ? SPECIAL_JACKPOT_MULTIPLIER : 1;
      const totalXp = baseXp + jackpotBonusXp;

      let tagVotesCastCount = 0;
      let commentsWrittenCount = 0;
      for (const spec of specimens) {
        for (const tag of spec.tags) {
          if (spec.tagVotes[tag]?.[agent.uid]) {
            tagVotesCastCount += 1;
          }
        }
        for (const cmt of spec.comments) {
          if (cmt.authorUid === agent.uid) {
            commentsWrittenCount += 1;
          }
        }
      }

      const avgAppearanceScore =
        specimensCount > 0 ? appearanceSum / specimensCount : null;

      const { rank, nextRank, progressPercent, xpToNext } = getRankForXp(totalXp);

      return {
        agent,
        baseXp,
        jackpotBonusXp,
        specialMultiplier,
        totalXp,
        specimensCount,
        anomaliesCount,
        specialSlotCount,
        tagVotesCastCount,
        tagVotesReceivedCount,
        commentsWrittenCount,
        avgAppearanceScore,
        rank,
        nextRank,
        progressPercent,
        xpToNext,
      };
    })
    .sort((a, b) => b.totalXp - a.totalXp || b.specimensCount - a.specimensCount);
}

export function computeAgentAchievements(
  agentUid: string,
  specimens: Specimen[]
): AchievementBadge[] {
  const ownSpecimens = specimens
    .filter((s) => s.authorUid === agentUid)
    .sort((a, b) => a.createdAt - b.createdAt);

  const firstSpec = ownSpecimens[0] ?? null;

  const contactSpec =
    ownSpecimens.find((s) =>
      s.tags.some((t) => {
        const low = t.toLowerCase();
        return low === 'wzięcie instagrama' || low === 'wzięcie numeru telefonu';
      })
    ) ?? null;

  const riskySpec = ownSpecimens.find((s) => s.appearanceScore <= 2) ?? null;

  let unanimousAt: number | null = null;
  for (const spec of ownSpecimens) {
    const breakdown = calculateSpecimenXp(spec);
    for (const summary of breakdown.tagSummaries) {
      if (summary.unanimousMax && summary.votes.length > 0) {
        const latestVoteAt = Math.max(...summary.votes.map((v) => v.createdAt));
        if (unanimousAt === null || latestVoteAt < unanimousAt) {
          unanimousAt = latestVoteAt;
        }
      }
    }
  }

  const romanceSpec =
    ownSpecimens.find((s) =>
      s.tags.some((t) => {
        const low = t.toLowerCase();
        return low === 'przytulanie' || low === 'całowanie';
      })
    ) ?? null;

  const specialSpec = ownSpecimens.find((s) => Boolean(s.specialSlotActive)) ?? null;

  const myVotesTimestamps: number[] = [];
  for (const spec of specimens) {
    for (const tag of spec.tags) {
      const vote = spec.tagVotes[tag]?.[agentUid];
      if (vote) myVotesTimestamps.push(vote.createdAt);
    }
  }
  myVotesTimestamps.sort((a, b) => a - b);

  const myCommentsTimestamps: number[] = [];
  for (const spec of specimens) {
    for (const cmt of spec.comments) {
      if (cmt.authorUid === agentUid) myCommentsTimestamps.push(cmt.createdAt);
    }
  }
  myCommentsTimestamps.sort((a, b) => a - b);

  return [
    {
      id: 'ach-first-contact',
      code: 'ODZ-01',
      title: 'Pierwszy Kontakt',
      condition: 'Dodaj swój pierwszy okaz do katalogu.',
      unlocked: Boolean(firstSpec),
      unlockedAt: firstSpec ? firstSpec.createdAt : null,
      progressLabel: `${Math.min(1, ownSpecimens.length)}/1 okaz`,
      tone: 'green',
      iconKey: 'contact',
    },
    {
      id: 'ach-number-collector',
      code: 'ODZ-02',
      title: 'Kolekcjoner Numerów',
      condition: 'Przypnij tag „wzięcie Instagrama” lub „wzięcie numeru telefonu”.',
      unlocked: Boolean(contactSpec),
      unlockedAt: contactSpec ? contactSpec.createdAt : null,
      progressLabel: contactSpec ? '1/1 kontakt' : '0/1 kontakt',
      tone: 'green',
      iconKey: 'numbers',
    },
    {
      id: 'ach-occupational-hazard',
      code: 'ODZ-03',
      title: 'Ryzyko Zawodowe',
      condition: 'Zgłoś kryptydę ocenioną przez Ciebie na 1/10 lub 2/10.',
      unlocked: Boolean(riskySpec),
      unlockedAt: riskySpec ? riskySpec.createdAt : null,
      progressLabel: riskySpec ? `Rekord: ${riskySpec.appearanceScore}/10` : 'Wymagane ≤ 2/10',
      tone: 'amber',
      iconKey: 'risk',
    },
    {
      id: 'ach-unanimous-strike',
      code: 'ODZ-04',
      title: 'Jednomyślny Cios',
      condition: 'Zdobądź jednomyślne „XDDDDDDDDDD” pod tagiem (+5% bonusu).',
      unlocked: unanimousAt !== null,
      unlockedAt: unanimousAt,
      progressLabel: unanimousAt !== null ? 'Bonus aktywny' : 'Brak jednomyślności',
      tone: 'amber',
      iconKey: 'unanimous',
    },
    {
      id: 'ach-archive-heart',
      code: 'ODZ-05',
      title: 'Serce Archiwum',
      condition: 'Przypnij tag „przytulanie” lub „całowanie” na własnym okazie.',
      unlocked: Boolean(romanceSpec),
      unlockedAt: romanceSpec ? romanceSpec.createdAt : null,
      progressLabel: romanceSpec ? '1/1 dowód' : '0/1 dowód',
      tone: 'green',
      iconKey: 'heart',
    },
    {
      id: 'ach-special-slot',
      code: 'ODZ-06',
      title: 'Slot Specjalny',
      condition: 'Aktywuj czerwoną pieczęć „SLOT SPECJALNY” i wskaż numer w tabeli 01–30.',
      unlocked: Boolean(specialSpec),
      unlockedAt: specialSpec ? specialSpec.createdAt : null,
      progressLabel: `${ownSpecimens.filter((s) => s.specialSlotActive).length} akt z pieczęcią`,
      tone: 'red',
      iconKey: 'special',
    },
    {
      id: 'ach-ruthless-judge',
      code: 'ODZ-07',
      title: 'Bezlitosny Recenzent',
      condition: 'Oddaj minimum 5 głosów pod cudzymi tagami czynności.',
      unlocked: myVotesTimestamps.length >= 5,
      unlockedAt: myVotesTimestamps.length >= 5 ? myVotesTimestamps[4] : null,
      progressLabel: `${Math.min(5, myVotesTimestamps.length)}/5 głosów`,
      tone: 'green',
      iconKey: 'judge',
    },
    {
      id: 'ach-field-scribe',
      code: 'ODZ-08',
      title: 'Komentator Terenowy',
      condition: 'Napisz minimum 2 komentarze w katalogu anomalii.',
      unlocked: myCommentsTimestamps.length >= 2,
      unlockedAt: myCommentsTimestamps.length >= 2 ? myCommentsTimestamps[1] : null,
      progressLabel: `${Math.min(2, myCommentsTimestamps.length)}/2 raporty`,
      tone: 'amber',
      iconKey: 'scribe',
    },
  ];
}

export function formatPolishDate(isoDate: string): string {
  if (!isoDate) return 'Nieznana data';
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('pl-PL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatUnlockDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatRelativeTimestamp(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'przed chwilą';
  if (diffMin < 60) return `${diffMin} min temu`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH} godz. temu`;
  const diffD = Math.floor(diffH / 24);
  if (diffD === 1) return 'wczoraj';
  if (diffD < 7) return `${diffD} dni temu`;
  return new Date(timestamp).toLocaleDateString('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}
