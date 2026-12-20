import React, { useMemo, useState } from 'react';
import { Plus, SearchX } from 'lucide-react';
import { AgentProfile, CatalogFilter, Specimen, TagVoteLevel } from '../types';
import { getUnvotedTagsForUser } from '../lib/constants';
import { SpecimenCard } from './SpecimenCard';
import { playKeyTick } from '../lib/audio';

interface CatalogViewProps {
  specimens: Specimen[];
  currentUser: AgentProfile;
  onOpenAddModal: () => void;
  onUpdateAppearanceScore: (specimenId: string, score: number) => Promise<void>;
  onOpenSpecialMatrix: (specimen: Specimen) => void;
  onVoteTag: (specimenId: string, tag: string, level: TagVoteLevel) => Promise<void>;
  onToggleReaction: (specimenId: string, emoji: string) => Promise<void>;
  onAddComment: (specimenId: string, text: string) => Promise<void>;
  onDelete: (specimenId: string) => Promise<void>;
  onOpenLightbox: (specimen: Specimen) => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  specimens,
  currentUser,
  onOpenAddModal,
  onUpdateAppearanceScore,
  onOpenSpecialMatrix,
  onVoteTag,
  onToggleReaction,
  onAddComment,
  onDelete,
  onOpenLightbox,
}) => {
  const [filter, setFilter] = useState<CatalogFilter>('wszystkie');

  // Default sorting: other users' specimens with at least 1 unvoted tag first, then rest newest-first
  const sortedAndFiltered = useMemo(() => {
    const hasPendingVotes = (s: Specimen) =>
      getUnvotedTagsForUser(s, currentUser.uid).length > 0;

    const hasCompletedVotes = (s: Specimen) =>
      s.authorUid !== currentUser.uid &&
      s.tags.length > 0 &&
      getUnvotedTagsForUser(s, currentUser.uid).length === 0;

    const filtered = specimens.filter((s) => {
      if (filter === 'do_oceny') return hasPendingVotes(s);
      if (filter === 'ocenione') return hasCompletedVotes(s);
      return true;
    });

    return [...filtered].sort((a, b) => {
      const aPending = hasPendingVotes(a) ? 0 : 1;
      const bPending = hasPendingVotes(b) ? 0 : 1;
      if (aPending !== bPending) return aPending - bPending;
      return b.createdAt - a.createdAt;
    });
  }, [specimens, currentUser.uid, filter]);

  const pendingCount = useMemo(
    () =>
      specimens.filter((s) => getUnvotedTagsForUser(s, currentUser.uid).length > 0)
        .length,
    [specimens, currentUser.uid]
  );

  const ratedCount = useMemo(
    () =>
      specimens.filter(
        (s) =>
          s.authorUid !== currentUser.uid &&
          s.tags.length > 0 &&
          getUnvotedTagsForUser(s, currentUser.uid).length === 0
      ).length,
    [specimens, currentUser.uid]
  );

  return (
    <div className="w-full max-w-[680px] mx-auto px-4 py-7 sm:py-9">
      {/* Header toolbar & primary Add button */}
      <div className="mb-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-[#e8f5e8]">
              Katalog Kryptyd
            </h1>
            <p className="mt-1 text-sm text-[#8fa68f]">
              {pendingCount > 0
                ? `Masz ${pendingCount} ${
                    pendingCount === 1
                      ? 'okaz z nieocenionymi tagami'
                      : pendingCount < 5
                        ? 'okazy z nieocenionymi tagami'
                        : 'okazów z nieocenionymi tagami'
                  } na górze listy.`
                : 'Wszystkie tagi pod cudzymi okazami zostały już przez Ciebie ocenione.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              playKeyTick();
              onOpenAddModal();
            }}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#39ff14] hover:bg-[#53ff33] active:bg-[#2ee00d] text-[#081008] font-mono text-xs sm:text-[13px] font-bold tracking-tight transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39ff14] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0c0a]"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>[ + ] Dodaj okaz do katalogu</span>
          </button>
        </div>

        {/* Segmented filter tabs */}
        <div className="flex items-center justify-between gap-3 border-b border-[#202b20] pb-3 flex-wrap">
          <div
            role="tablist"
            aria-label="Filtr katalogu"
            className="flex items-center gap-1 p-1 bg-[#121612] border border-[#263326]"
          >
            {(
              [
                { id: 'wszystkie', label: `Wszystkie (${specimens.length})` },
                { id: 'do_oceny', label: `Do oceny (${pendingCount})` },
                { id: 'ocenione', label: `Ocenione (${ratedCount})` },
              ] as Array<{ id: CatalogFilter; label: string }>
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    playKeyTick();
                    setFilter(tab.id);
                  }}
                  className={`px-3 py-1.5 font-mono text-xs transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                    active
                      ? 'bg-[#1c261c] text-[#39ff14] font-semibold'
                      : 'text-[#8fa68f] hover:text-[#e8f5e8]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <span className="font-mono text-[11px] text-[#6d826d] whitespace-nowrap">
            Sortowanie: nieocenione → najnowsze
          </span>
        </div>
      </div>

      {/* Feed */}
      {sortedAndFiltered.length === 0 ? (
        <div className="py-16 px-6 bg-[#121612] border border-[#263326] text-center space-y-3">
          <SearchX className="w-8 h-8 text-[#5c725c] mx-auto" />
          <h2 className="font-mono text-base font-semibold text-[#d8e3d8]">
            Brak śladów anomalii
          </h2>
          <p className="text-sm text-[#819881] max-w-sm mx-auto">
            {filter === 'do_oceny'
              ? 'Przejrzałeś i zagłosowałeś pod wszystkimi dostępnymi tagami pozostałych agentów.'
              : filter === 'ocenione'
                ? 'Nie ukończyłeś jeszcze głosowania pod żadnym cudzym okazem.'
                : 'Archiwum jest podejrzanie puste. Dodaj pierwszy okaz, żeby przerwać ciszę radiową.'}
          </p>
          {filter !== 'wszystkie' && (
            <button
              type="button"
              onClick={() => setFilter('wszystkie')}
              className="mt-2 py-2 px-4 border border-[#2c3b2c] hover:border-[#39ff14] text-[#c7d6c7] hover:text-[#39ff14] font-mono text-xs transition-colors cursor-pointer"
            >
              Pokaż wszystkie akta
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {sortedAndFiltered.map((specimen) => (
            <SpecimenCard
              key={specimen.id}
              specimen={specimen}
              currentUser={currentUser}
              onUpdateAppearanceScore={onUpdateAppearanceScore}
              onOpenSpecialMatrix={onOpenSpecialMatrix}
              onVoteTag={onVoteTag}
              onToggleReaction={onToggleReaction}
              onAddComment={onAddComment}
              onDelete={onDelete}
              onOpenLightbox={onOpenLightbox}
            />
          ))}
        </div>
      )}
    </div>
  );
};
