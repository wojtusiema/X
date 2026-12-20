/**
 * Wydzielona warstwa danych / serwisu (Auth + Firestore + Storage).
 * Obecnie działa reaktywnie w oparciu o localStorage, a interfejs funkcji
 * ułatwia późniejsze podpięcie prawdziwego projektu Firebase lub Supabase.
 */
import { AgentProfile, Specimen, SpecimenComment, TagVote, TagVoteLevel } from '../types';
import { INITIAL_SPECIMENS, MOCK_AGENTS, TAG_VOTE_OPTIONS } from '../lib/constants';
import { MATRIX_CONFIG } from '../config/matrixConfig';

const STORAGE_SPECIMENS_KEY = 'kryptydozoologia_specimens_v4';
const STORAGE_AUTH_KEY = 'kryptydozoologia_auth_uid_v1';

type SpecimensListener = (items: Specimen[]) => void;
type AuthListener = (user: AgentProfile | null) => void;

const specimensListeners = new Set<SpecimensListener>();
const authListeners = new Set<AuthListener>();

function normalizeSpecimen(raw: Partial<Specimen> & { specialSlot?: boolean }): Specimen {
  const isSpecialActive = Boolean(raw.specialSlotActive ?? raw.specialSlot ?? false);
  const rawIndex = raw.specialSlotIndex;
  const validIndex =
    typeof rawIndex === 'number' && rawIndex >= 1 && rawIndex <= MATRIX_CONFIG.tileCount
      ? Math.round(rawIndex)
      : null;

  return {
    id: raw.id ?? `spec-${Date.now().toString(36)}`,
    caseNumber: raw.caseNumber ?? 'AKTA-000',
    authorUid: raw.authorUid ?? MOCK_AGENTS[0].uid,
    authorCodename: raw.authorCodename ?? MOCK_AGENTS[0].codename,
    title: raw.title ?? 'Nieznana anomalia',
    sightingDate: raw.sightingDate ?? '2026-12-01',
    location: raw.location ?? 'Lokalizacja nieznana',
    report: raw.report ?? '',
    imageUrl: raw.imageUrl ?? '',
    appearanceScore:
      typeof raw.appearanceScore === 'number'
        ? Math.max(1, Math.min(10, Math.round(raw.appearanceScore)))
        : 5,
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    tagVotes: raw.tagVotes && typeof raw.tagVotes === 'object' ? raw.tagVotes : {},
    specialSlotActive: isSpecialActive,
    specialSlotIndex: isSpecialActive ? validIndex : null,
    descriptiveTags: Array.isArray(raw.descriptiveTags) ? raw.descriptiveTags : [],
    reactions: raw.reactions && typeof raw.reactions === 'object' ? raw.reactions : {},
    comments: Array.isArray(raw.comments) ? raw.comments : [],
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
  };
}

function loadSpecimens(): Specimen[] {
  try {
    const raw = localStorage.getItem(STORAGE_SPECIMENS_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_SPECIMENS_KEY, JSON.stringify(INITIAL_SPECIMENS));
      return structuredClone(INITIAL_SPECIMENS);
    }
    const parsed = JSON.parse(raw) as Array<Partial<Specimen>>;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return structuredClone(INITIAL_SPECIMENS);
    }
    return parsed.map(normalizeSpecimen);
  } catch {
    return structuredClone(INITIAL_SPECIMENS);
  }
}

function persistSpecimens(items: Specimen[]): void {
  try {
    localStorage.setItem(STORAGE_SPECIMENS_KEY, JSON.stringify(items));
  } catch {
    // Storage quota guard
  }
}

let specimensCache: Specimen[] =
  typeof window !== 'undefined' ? loadSpecimens() : structuredClone(INITIAL_SPECIMENS);

let currentAuthUser: AgentProfile | null = null;
if (typeof window !== 'undefined') {
  try {
    const savedUid = localStorage.getItem(STORAGE_AUTH_KEY);
    if (savedUid) {
      currentAuthUser = MOCK_AGENTS.find((a) => a.uid === savedUid) ?? null;
    }
  } catch {
    currentAuthUser = null;
  }
}

function emitSpecimens(): void {
  const snapshot = structuredClone(specimensCache);
  specimensListeners.forEach((cb) => cb(snapshot));
}

function emitAuth(): void {
  authListeners.forEach((cb) => cb(currentAuthUser));
}

// ---------- Auth API ----------

export function subscribeAuthState(callback: AuthListener): () => void {
  authListeners.add(callback);
  callback(currentAuthUser);
  return () => {
    authListeners.delete(callback);
  };
}

export async function signInAgent(
  email: string,
  password: string
): Promise<AgentProfile> {
  await new Promise((resolve) => setTimeout(resolve, 220));
  const normalizedEmail = email.trim().toLowerCase();
  const matched = MOCK_AGENTS.find((a) => a.email.toLowerCase() === normalizedEmail);

  if (!matched) {
    throw new Error('Brak śladów agenta o tym adresie w rejestrze.');
  }
  if (matched.password !== password) {
    throw new Error('Błędne hasło dostępu. Protokół bezpieczeństwa odrzucił próbę.');
  }

  currentAuthUser = matched;
  try {
    localStorage.setItem(STORAGE_AUTH_KEY, matched.uid);
  } catch {
    // Ignore storage error
  }
  emitAuth();
  return matched;
}

export async function signOutAgent(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 100));
  currentAuthUser = null;
  try {
    localStorage.removeItem(STORAGE_AUTH_KEY);
  } catch {
    // Ignore storage error
  }
  emitAuth();
}

// ---------- Specimens Repository API ----------

export function subscribeSpecimens(callback: SpecimensListener): () => void {
  specimensListeners.add(callback);
  callback(structuredClone(specimensCache));
  return () => {
    specimensListeners.delete(callback);
  };
}

export interface CreateSpecimenInput {
  authorUid: string;
  authorCodename: string;
  title: string;
  sightingDate: string;
  location: string;
  report: string;
  imageUrl: string;
  appearanceScore: number;
  tags: string[];
  specialSlotActive: boolean;
  specialSlotIndex: number | null;
}

export async function createSpecimen(input: CreateSpecimenInput): Promise<Specimen> {
  await new Promise((resolve) => setTimeout(resolve, 160));

  const nextNum =
    specimensCache.reduce((max, s) => {
      const m = s.caseNumber.match(/(\d+)$/);
      const n = m ? parseInt(m[1], 10) : 0;
      return Math.max(max, n);
    }, 0) + 1;

  const uniqueTags = Array.from(
    new Set(
      input.tags
        .map((t) => t.trim())
        .filter((t) => t.length > 0 && t.toLowerCase() !== 'ruchanie')
    )
  );

  const initialTagVotes: Record<string, Record<string, TagVote>> = {};
  for (const tag of uniqueTags) {
    initialTagVotes[tag] = {};
  }

  const created: Specimen = {
    id: `spec-${Date.now().toString(36)}`,
    caseNumber: `AKTA-${String(nextNum).padStart(3, '0')}`,
    authorUid: input.authorUid,
    authorCodename: input.authorCodename,
    title: input.title.trim(),
    sightingDate: input.sightingDate,
    location: input.location.trim(),
    report: input.report.trim(),
    imageUrl: input.imageUrl,
    appearanceScore: Math.max(1, Math.min(10, Math.round(input.appearanceScore))),
    tags: uniqueTags,
    tagVotes: initialTagVotes,
    specialSlotActive: Boolean(input.specialSlotActive),
    specialSlotIndex: input.specialSlotActive ? input.specialSlotIndex : null,
    descriptiveTags: [],
    reactions: {},
    comments: [],
    createdAt: Date.now(),
  };

  specimensCache = [created, ...specimensCache];
  persistSpecimens(specimensCache);
  emitSpecimens();
  return created;
}

export async function updateSpecimenAppearanceScore(
  specimenId: string,
  requesterUid: string,
  score: number
): Promise<Specimen> {
  const target = specimensCache.find((s) => s.id === specimenId);
  if (!target) {
    throw new Error('Wskazane akta nie istnieją lub zostały utajnione.');
  }
  if (target.authorUid !== requesterUid) {
    throw new Error('Tylko autor postu może ustawiać ocenę wyglądu kryptydy.');
  }

  const clamped = Math.max(1, Math.min(10, Math.round(score)));
  const updated: Specimen = { ...target, appearanceScore: clamped };
  specimensCache = specimensCache.map((s) => (s.id === specimenId ? updated : s));
  persistSpecimens(specimensCache);
  emitSpecimens();
  return updated;
}

export async function updateSpecimenSpecialSlot(
  specimenId: string,
  requesterUid: string,
  specialSlotActive: boolean,
  specialSlotIndex: number | null
): Promise<Specimen> {
  const target = specimensCache.find((s) => s.id === specimenId);
  if (!target) {
    throw new Error('Wskazane akta nie istnieją lub zostały utajnione.');
  }
  if (target.authorUid !== requesterUid) {
    throw new Error('Tylko autor postu może modyfikować pieczęć slotu specjalnego.');
  }

  const sanitizedIndex =
    specialSlotActive &&
    typeof specialSlotIndex === 'number' &&
    specialSlotIndex >= 1 &&
    specialSlotIndex <= MATRIX_CONFIG.tileCount
      ? Math.round(specialSlotIndex)
      : null;

  const updated: Specimen = {
    ...target,
    specialSlotActive,
    specialSlotIndex: sanitizedIndex,
  };
  specimensCache = specimensCache.map((s) => (s.id === specimenId ? updated : s));
  persistSpecimens(specimensCache);
  emitSpecimens();
  return updated;
}

export async function voteSpecimenTag(
  specimenId: string,
  tag: string,
  voter: AgentProfile,
  level: TagVoteLevel
): Promise<Specimen> {
  const target = specimensCache.find((s) => s.id === specimenId);
  if (!target) {
    throw new Error('Wskazane akta nie istnieją lub zostały utajnione.');
  }
  if (target.authorUid === voter.uid) {
    throw new Error('Autor nie może głosować pod własnymi tagami czynności.');
  }
  if (!target.tags.includes(tag)) {
    throw new Error('Ten tag nie jest przypięty do wskazanych akt.');
  }
  const existing = target.tagVotes[tag] ?? {};
  if (existing[voter.uid]) {
    throw new Error('Głos pod tym tagiem został już oddany i jest nieodwracalny.');
  }

  const option = TAG_VOTE_OPTIONS.find((opt) => opt.level === level);
  if (!option) {
    throw new Error('Nieprawidłowa skala głosowania.');
  }

  const vote: TagVote = {
    voterUid: voter.uid,
    voterCodename: voter.codename,
    level: option.level,
    weight: option.weight,
    createdAt: Date.now(),
  };

  const updated: Specimen = {
    ...target,
    tagVotes: {
      ...target.tagVotes,
      [tag]: {
        ...existing,
        [voter.uid]: vote,
      },
    },
  };

  specimensCache = specimensCache.map((s) => (s.id === specimenId ? updated : s));
  persistSpecimens(specimensCache);
  emitSpecimens();
  return updated;
}

export async function toggleSpecimenReaction(
  specimenId: string,
  emoji: string,
  userUid: string
): Promise<Specimen> {
  const target = specimensCache.find((s) => s.id === specimenId);
  if (!target) {
    throw new Error('Nie znaleziono akt w bazie.');
  }

  const currentList = target.reactions[emoji] ?? [];
  const nextList = currentList.includes(userUid)
    ? currentList.filter((uid) => uid !== userUid)
    : [...currentList, userUid];

  const nextReactions = { ...target.reactions };
  if (nextList.length === 0) {
    delete nextReactions[emoji];
  } else {
    nextReactions[emoji] = nextList;
  }

  const updated: Specimen = { ...target, reactions: nextReactions };
  specimensCache = specimensCache.map((s) => (s.id === specimenId ? updated : s));
  persistSpecimens(specimensCache);
  emitSpecimens();
  return updated;
}

export async function addSpecimenComment(
  specimenId: string,
  authorUid: string,
  authorCodename: string,
  text: string
): Promise<SpecimenComment> {
  const cleanText = text.trim();
  if (!cleanText) {
    throw new Error('Raport komentarza nie może być pusty.');
  }
  const target = specimensCache.find((s) => s.id === specimenId);
  if (!target) {
    throw new Error('Nie znaleziono akt w bazie.');
  }

  const comment: SpecimenComment = {
    id: `cmt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    authorUid,
    authorCodename,
    text: cleanText,
    createdAt: Date.now(),
  };

  const updated: Specimen = { ...target, comments: [...target.comments, comment] };
  specimensCache = specimensCache.map((s) => (s.id === specimenId ? updated : s));
  persistSpecimens(specimensCache);
  emitSpecimens();
  return comment;
}

export async function removeSpecimen(
  specimenId: string,
  requesterUid: string
): Promise<void> {
  const target = specimensCache.find((s) => s.id === specimenId);
  if (!target) {
    throw new Error('Nie znaleziono akt do utylizacji.');
  }
  if (target.authorUid !== requesterUid) {
    throw new Error('Brak uprawnień do usunięcia cudzych akt.');
  }
  specimensCache = specimensCache.filter((s) => s.id !== specimenId);
  persistSpecimens(specimensCache);
  emitSpecimens();
}

export function resetArchiveStorage(): void {
  specimensCache = structuredClone(INITIAL_SPECIMENS);
  persistSpecimens(specimensCache);
  emitSpecimens();
}

export const storageService = {
  subscribeAuthState,
  signInAgent,
  signOutAgent,
  subscribeSpecimens,
  createSpecimen,
  updateSpecimenAppearanceScore,
  updateSpecimenSpecialSlot,
  voteSpecimenTag,
  toggleSpecimenReaction,
  addSpecimenComment,
  removeSpecimen,
  resetArchiveStorage,
};
