import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  addSpecimenComment,
  createSpecimen,
  removeSpecimen,
  resetArchiveStorage,
  signOutAgent,
  subscribeAuthState,
  subscribeSpecimens,
  toggleSpecimenReaction,
  updateSpecimenAppearanceScore,
  updateSpecimenSpecialSlot,
  voteSpecimenTag,
} from './services/storageService';
import {
  calculateSpecimenXp,
  computeAgentStats,
  getBaseXpForAppearance,
  getTagBaseXp,
  MOCK_AGENTS,
} from './lib/constants';
import { formatMatrixCode } from './config/matrixConfig';
import {
  playAccessGranted,
  playCommentPosted,
  playKeyTick,
  playSpecimenAdded,
  playStampClick,
} from './lib/audio';
import { ActiveTab, AgentProfile, Specimen, TagVoteLevel, ToastNotice } from './types';
import { LoginGate } from './components/LoginGate';
import { TopBar } from './components/TopBar';
import { CatalogView } from './components/CatalogView';
import { RankingView } from './components/RankingView';
import { ProfileView } from './components/ProfileView';
import { AddSpecimenModal } from './components/AddSpecimenModal';
import { LightboxModal } from './components/LightboxModal';
import { SpecimenMatrixModal } from './components/SpecimenMatrixModal';
import { ToastStack } from './components/ToastStack';

function smoothScrollToTop(): void {
  const startY = window.scrollY;
  if (startY <= 4) return;
  const duration = 360;
  const startTime = performance.now();

  const step = (now: number) => {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    window.scrollTo(0, startY * (1 - eased));
    if (progress < 1) {
      requestAnimationFrame(step);
    }
  };

  requestAnimationFrame(step);
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<AgentProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [specimens, setSpecimens] = useState<Specimen[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('katalog');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [lightboxSpecimen, setLightboxSpecimen] = useState<Specimen | null>(null);
  const [matrixSpecimen, setMatrixSpecimen] = useState<Specimen | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const toastTimersRef = useRef<Map<string, number>>(new Map());

  const pushToast = useCallback(
    (title: string, detail?: string, tone: ToastNotice['tone'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, detail, tone }]);
      const timer = window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
        toastTimersRef.current.delete(id);
      }, 4200);
      toastTimersRef.current.set(id, timer);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const unsubAuth = subscribeAuthState((user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });

    const unsubSpecimens = subscribeSpecimens((loaded) => {
      setSpecimens(loaded);
    });

    return () => {
      unsubAuth();
      unsubSpecimens();
      toastTimersRef.current.forEach((timer) => window.clearTimeout(timer));
      toastTimersRef.current.clear();
    };
  }, []);

  const rankedStats = useMemo(
    () => computeAgentStats(MOCK_AGENTS, specimens),
    [specimens]
  );

  const currentUserStats = useMemo(() => {
    if (!currentUser) return null;
    const idx = rankedStats.findIndex((s) => s.agent.uid === currentUser.uid);
    if (idx === -1) return null;
    return { stats: rankedStats[idx], position: idx + 1 };
  }, [currentUser, rankedStats]);

  const ownSpecimens = useMemo(() => {
    if (!currentUser) return [];
    return specimens
      .filter((s) => s.authorUid === currentUser.uid)
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [currentUser, specimens]);

  const handleLoginSuccess = (agent: AgentProfile) => {
    setActiveTab('katalog');
    pushToast(
      `Poświadczenie przyjęte: ${agent.codename}`,
      'Uzyskano dostęp do tajnego katalogu anomalii.',
      'success'
    );
  };

  const handleSignOut = async () => {
    playKeyTick();
    await signOutAgent();
    setLightboxSpecimen(null);
    setMatrixSpecimen(null);
    setIsAddModalOpen(false);
    pushToast('Sesja agenta zakończona', 'Terminal został zablokowany.', 'info');
  };

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    smoothScrollToTop();
  };

  const handleAddSpecimen = async (data: {
    title: string;
    sightingDate: string;
    location: string;
    report: string;
    imageUrl: string;
    appearanceScore: number;
    tags: string[];
    specialSlotActive: boolean;
    specialSlotIndex: number | null;
  }) => {
    if (!currentUser) return;
    await createSpecimen({
      authorUid: currentUser.uid,
      authorCodename: currentUser.codename,
      ...data,
    });
    const baseAppearance = getBaseXpForAppearance(data.appearanceScore);
    const baseTags = data.tags.reduce((sum, t) => sum + getTagBaseXp(t), 0);
    playSpecimenAdded();
    setActiveTab('katalog');
    smoothScrollToTop();
    pushToast(
      'Nowy okaz trafił do akt',
      `Startowe XP: +${baseAppearance + baseTags} (${baseAppearance} wygląd + ${baseTags} tagi).${
        data.specialSlotActive
          ? ` SLOT SPECJALNY ${data.specialSlotIndex ? formatMatrixCode(data.specialSlotIndex) : 'aktywny'}.`
          : ''
      }`,
      'success'
    );
  };

  const handleUpdateAppearanceScore = async (specimenId: string, score: number) => {
    if (!currentUser) return;
    try {
      const updated = await updateSpecimenAppearanceScore(
        specimenId,
        currentUser.uid,
        score
      );
      const breakdown = calculateSpecimenXp(updated);
      playStampClick();
      pushToast(
        `Zmieniono ocenę wyglądu na ${score}/10`,
        `Nowy wynik okazu: +${breakdown.finalXp} XP (${breakdown.appearanceBaseXp} wygląd + ${breakdown.tagsTotalXp} tagi).`,
        'info'
      );
    } catch (err) {
      pushToast(
        'Brak uprawnień',
        err instanceof Error ? err.message : 'Nie udało się zmienić oceny.',
        'error'
      );
    }
  };

  const handleSelectMatrixSlot = async (index: number | null) => {
    if (!currentUser || !matrixSpecimen) return;
    try {
      await updateSpecimenSpecialSlot(
        matrixSpecimen.id,
        currentUser.uid,
        true,
        index
      );
      playStampClick();
      pushToast(
        index ? `Zapisano pozycję ${formatMatrixCode(index)}` : 'Usunięto numer z pieczątki',
        `Zaktualizowano slot specjalny w aktach ${matrixSpecimen.caseNumber}.`,
        'info'
      );
    } catch (err) {
      pushToast(
        'Brak uprawnień',
        err instanceof Error ? err.message : 'Nie udało się zapisać pozycji.',
        'error'
      );
    }
  };

  const handleVoteTag = async (specimenId: string, tag: string, level: TagVoteLevel) => {
    if (!currentUser) return;
    try {
      const updated = await voteSpecimenTag(specimenId, tag, currentUser, level);
      const breakdown = calculateSpecimenXp(updated);
      playStampClick();
      pushToast(
        `Głos zablokowany: ${level}`,
        `#${tag} · ${updated.authorCodename} ma teraz +${breakdown.finalXp} XP za ten okaz.`,
        'success'
      );
    } catch (err) {
      pushToast(
        'Odrzucono głos',
        err instanceof Error ? err.message : 'Nie udało się zapisać głosu.',
        'error'
      );
    }
  };

  const handleToggleReaction = async (specimenId: string, emoji: string) => {
    if (!currentUser) return;
    try {
      await toggleSpecimenReaction(specimenId, emoji, currentUser.uid);
    } catch (err) {
      pushToast(
        'Błąd reakcji',
        err instanceof Error ? err.message : 'Nie udało się zapisać reakcji.',
        'error'
      );
    }
  };

  const handleAddComment = async (specimenId: string, text: string) => {
    if (!currentUser) return;
    await addSpecimenComment(specimenId, currentUser.uid, currentUser.codename, text);
    playCommentPosted();
    pushToast('Dopisano raport komentarza', undefined, 'info');
  };

  const handleDeleteSpecimen = async (specimenId: string) => {
    if (!currentUser) return;
    try {
      await removeSpecimen(specimenId, currentUser.uid);
      playKeyTick();
      if (lightboxSpecimen?.id === specimenId) setLightboxSpecimen(null);
      if (matrixSpecimen?.id === specimenId) setMatrixSpecimen(null);
      pushToast('Akta zostały zutylizowane', 'Okaz usunięto z katalogu.', 'warning');
    } catch (err) {
      pushToast(
        'Brak uprawnień',
        err instanceof Error ? err.message : 'Nie udało się usunąć akt.',
        'error'
      );
    }
  };

  const handleResetArchive = () => {
    resetArchiveStorage();
    playAccessGranted();
    pushToast(
      'Archiwum przywrócone',
      'Załadowano domyślne raporty z tabelą 01–30 i gablotą osiągnięć.',
      'info'
    );
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0a0c0a] flex items-center justify-center">
        <p className="font-mono text-xs text-[#39ff14] tracking-wider">
          Inicjalizacja archiwum...
        </p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <LoginGate onSuccess={handleLoginSuccess} />
        <ToastStack notices={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#0a0c0a] text-[#d8e3d8] flex flex-col">
      {/* Subtle CRT scanline overlay across the terminal */}
      <div
        className="pointer-events-none fixed inset-0 crt-scanlines opacity-35 z-0"
        aria-hidden="true"
      />

      <TopBar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onSignOut={handleSignOut}
      />

      <main className="relative z-10 flex-1">
        {activeTab === 'katalog' && (
          <CatalogView
            specimens={specimens}
            currentUser={currentUser}
            onOpenAddModal={() => setIsAddModalOpen(true)}
            onUpdateAppearanceScore={handleUpdateAppearanceScore}
            onOpenSpecialMatrix={setMatrixSpecimen}
            onVoteTag={handleVoteTag}
            onToggleReaction={handleToggleReaction}
            onAddComment={handleAddComment}
            onDelete={handleDeleteSpecimen}
            onOpenLightbox={setLightboxSpecimen}
          />
        )}

        {activeTab === 'ranking' && (
          <RankingView
            stats={rankedStats}
            specimens={specimens}
            currentUser={currentUser}
            onOpenLightbox={setLightboxSpecimen}
          />
        )}

        {activeTab === 'profil' && currentUserStats && (
          <ProfileView
            agentStats={currentUserStats.stats}
            rankPosition={currentUserStats.position}
            allSpecimens={specimens}
            ownSpecimens={ownSpecimens}
            onOpenAddModal={() => setIsAddModalOpen(true)}
            onOpenLightbox={setLightboxSpecimen}
            onOpenSpecialMatrix={setMatrixSpecimen}
            onDeleteSpecimen={handleDeleteSpecimen}
            onResetArchive={handleResetArchive}
          />
        )}
      </main>

      <footer className="relative z-10 border-t border-[#1e281e] py-5 px-4 text-center">
        <p className="font-mono text-[11px] text-[#677d67]">
          KRYPTYDOZOOLOGIA · Zamknięta grupa 4 agentów · Dane zapisywane lokalnie w przeglądarce
        </p>
      </footer>

      <AddSpecimenModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSpecimen}
      />

      <LightboxModal
        specimen={lightboxSpecimen}
        onClose={() => setLightboxSpecimen(null)}
      />

      <SpecimenMatrixModal
        isOpen={Boolean(matrixSpecimen)}
        specimenTitle={matrixSpecimen?.title ?? ''}
        selectedIndex={matrixSpecimen?.specialSlotIndex ?? null}
        readOnly={matrixSpecimen ? matrixSpecimen.authorUid !== currentUser.uid : true}
        onClose={() => setMatrixSpecimen(null)}
        onSelect={handleSelectMatrixSlot}
      />

      <ToastStack notices={toasts} onDismiss={dismissToast} />
    </div>
  );
}
