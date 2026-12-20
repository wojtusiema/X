import React, { useMemo, useState } from 'react';
import {
  MessageSquare,
  Send,
  Trash2,
  Lock,
  Maximize2,
  ImageOff,
  Pencil,
  ShieldAlert,
} from 'lucide-react';
import { AgentProfile, Specimen, TagVoteLevel } from '../types';
import {
  calculateSpecimenXp,
  formatPolishDate,
  formatRelativeTimestamp,
  getUnvotedTagsForUser,
  MAX_XP_PER_POST,
  MOCK_AGENTS,
  QUICK_REACTIONS,
  TAG_VOTE_OPTIONS,
} from '../lib/constants';
import { formatMatrixCode } from '../config/matrixConfig';
import { AgentAvatar } from './AgentAvatar';
import { playKeyTick } from '../lib/audio';

interface SpecimenCardProps {
  specimen: Specimen;
  currentUser: AgentProfile;
  onUpdateAppearanceScore: (specimenId: string, score: number) => Promise<void>;
  onOpenSpecialMatrix: (specimen: Specimen) => void;
  onVoteTag: (specimenId: string, tag: string, level: TagVoteLevel) => Promise<void>;
  onToggleReaction: (specimenId: string, emoji: string) => Promise<void>;
  onAddComment: (specimenId: string, text: string) => Promise<void>;
  onDelete: (specimenId: string) => Promise<void>;
  onOpenLightbox: (specimen: Specimen) => void;
}

const SCORE_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export const SpecimenCard: React.FC<SpecimenCardProps> = ({
  specimen,
  currentUser,
  onUpdateAppearanceScore,
  onOpenSpecialMatrix,
  onVoteTag,
  onToggleReaction,
  onAddComment,
  onDelete,
  onOpenLightbox,
}) => {
  const [editingScore, setEditingScore] = useState(false);
  const [votingTagKey, setVotingTagKey] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [isCommenting, setIsCommenting] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [imageError, setImageError] = useState(false);

  const author = MOCK_AGENTS.find((a) => a.uid === specimen.authorUid);
  const isOwnSpecimen = specimen.authorUid === currentUser.uid;
  const breakdown = useMemo(() => calculateSpecimenXp(specimen), [specimen]);
  const unvotedTags = useMemo(
    () => getUnvotedTagsForUser(specimen, currentUser.uid),
    [specimen, currentUser.uid]
  );

  const handleVoteClick = async (tag: string, level: TagVoteLevel) => {
    const key = `${tag}:${level}`;
    if (votingTagKey) return;
    setVotingTagKey(key);
    try {
      await onVoteTag(specimen.id, tag, level);
    } finally {
      setVotingTagKey(null);
    }
  };

  const handleScoreChange = async (score: number) => {
    playKeyTick();
    await onUpdateAppearanceScore(specimen.id, score);
    setEditingScore(false);
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCommentError(null);
    if (!commentText.trim()) {
      setCommentError('Wpisz treść komentarza przed wysłaniem raportu.');
      return;
    }
    setIsCommenting(true);
    try {
      await onAddComment(specimen.id, commentText.trim());
      setCommentText('');
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : 'Błąd zapisu komentarza.');
    } finally {
      setIsCommenting(false);
    }
  };

  const agentNameByUid = useMemo(() => {
    const map: Record<string, string> = {};
    for (const a of MOCK_AGENTS) {
      map[a.uid] = a.codename;
    }
    return map;
  }, []);

  return (
    <article
      id={`specimen-${specimen.id}`}
      className="bg-[#121612] border border-[#263326] transition-colors"
    >
      {/* Top dossier header */}
      <header className="px-4 sm:px-5 py-3.5 flex items-start justify-between gap-3 border-b border-[#202b20]">
        <div className="flex items-start gap-3 min-w-0">
          <AgentAvatar variant={author?.avatarVariant ?? 'fox'} size="md" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-sm font-semibold text-[#e8f5e8] truncate">
                {specimen.authorCodename}
              </span>
              <span aria-hidden="true" className="text-[#4a5f4a]">
                ·
              </span>
              <span className="font-mono text-xs text-[#39ff14]/90 tabular-nums">
                {specimen.caseNumber}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-x-2 gap-y-0.5 flex-wrap text-xs text-[#8fa68f]">
              <span className="font-mono tabular-nums">
                {formatPolishDate(specimen.sightingDate)}
              </span>
              <span aria-hidden="true" className="text-[#4a5f4a]">
                ·
              </span>
              <span className="truncate max-w-[34ch] sm:max-w-[44ch]">
                {specimen.location}
              </span>
            </div>
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-2">
          {!isOwnSpecimen && unvotedTags.length > 0 && (
            <span className="font-mono text-[11px] font-semibold text-[#d99b26] border border-[#d99b26]/60 px-2 py-0.5 whitespace-nowrap tabular-nums">
              DO OCENY ({unvotedTags.length})
            </span>
          )}
          {isOwnSpecimen && (
            <div className="flex items-center gap-1.5">
              {confirmDelete ? (
                <>
                  <button
                    type="button"
                    onClick={() => onDelete(specimen.id)}
                    className="font-mono text-[11px] px-2 py-1 border border-[#c94a3a] bg-[#c94a3a]/15 text-[#f3a89e] hover:bg-[#c94a3a]/25 cursor-pointer whitespace-nowrap"
                  >
                    Usuń
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="font-mono text-[11px] px-2 py-1 border border-[#2c3b2c] text-[#9ab09a] hover:text-[#e8f5e8] cursor-pointer whitespace-nowrap"
                  >
                    Nie
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label="Usuń własny okaz"
                  title="Usuń własny okaz"
                  className="p-1.5 text-[#6f856f] hover:text-[#c94a3a] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Main photograph — natural proportions, zero blurs or spoilers */}
      <div className="relative bg-[#080a08] border-b border-[#202b20] group">
        {imageError ? (
          <div className="w-full py-20 px-6 flex flex-col items-center justify-center text-center gap-2 bg-[#0d110d]">
            <ImageOff className="w-8 h-8 text-[#5c725c]" />
            <p className="font-mono text-xs text-[#8ba38b]">
              Brak możliwości odczytu pliku graficznego
            </p>
            <p className="text-xs text-[#677d67]">{specimen.title}</p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onOpenLightbox(specimen)}
            className="w-full block text-left cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#39ff14]"
            aria-label={`Powiększ zdjęcie: ${specimen.title}`}
          >
            <img
              src={specimen.imageUrl}
              alt={specimen.title}
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="w-full h-auto max-h-[680px] object-contain mx-auto block"
            />
            <span
              className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-[#0a0c0a]/85 border border-[#39ff14]/50 text-[#e8f5e8] px-2.5 py-1 font-mono text-[11px] flex items-center gap-1.5 pointer-events-none"
              aria-hidden="true"
            >
              <Maximize2 className="w-3 h-3 text-[#39ff14]" />
              Powiększ dowód
            </span>
          </button>
        )}
      </div>

      {/* Content below photo */}
      <div className="p-4 sm:p-5 space-y-5">
        {/* Title, Interactive Special Slot Stamp & Incident Report */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h3 className="font-mono text-lg sm:text-xl font-bold text-[#eef7ee] leading-snug text-balance">
              {specimen.title}
            </h3>

            {breakdown.specialSlotActive && (
              <button
                type="button"
                onClick={() => {
                  playKeyTick();
                  onOpenSpecialMatrix(specimen);
                }}
                className="shrink-0 inline-flex items-center gap-1.5 border border-[#c94a3a] bg-[#c94a3a]/14 hover:bg-[#c94a3a]/25 px-2.5 py-1 font-mono text-[11px] font-bold tracking-wider text-[#f3a89e] transition-colors cursor-pointer tabular-nums"
                title={
                  isOwnSpecimen
                    ? 'Kliknij, aby wybrać lub zmienić numer w tabeli 01–30'
                    : 'Kliknij, aby podejrzeć tabelę 01–30'
                }
              >
                <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-[#e57363]" />
                <span>
                  SLOT SPECJALNY
                  {breakdown.specialSlotIndex
                    ? ` · ${formatMatrixCode(breakdown.specialSlotIndex)}`
                    : ''}
                </span>
              </button>
            )}
          </div>

          <p className="text-[15px] text-[#c7d6c7] leading-relaxed">
            {specimen.report}
          </p>

          {/* Przygotowane miejsce na przyszłą sekcję tagów opisowych */}
          <div
            className="empty:hidden flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-[#7f967f]"
            data-slot="future-descriptive-tags"
            aria-label="Sekcja tagów opisowych"
          >
            {specimen.descriptiveTags.map((dTag) => (
              <span key={dTag}>#{dTag}</span>
            ))}
          </div>
        </div>

        {/* 1. Author Appearance Score & Combined Post XP Summary */}
        <section
          aria-label="Ocena wyglądu i wyliczone XP"
          className="pt-4 border-t border-[#202b20] space-y-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap font-mono text-xs">
                <span className="text-[#8fa68f]">Ocena wyglądu (autor):</span>
                <strong
                  className={`text-sm tabular-nums ${
                    breakdown.isAnomaly ? 'text-[#e8f5e8]' : 'text-[#8ba38b]'
                  }`}
                >
                  {breakdown.appearanceScore}/10
                </strong>
                <span aria-hidden="true" className="text-[#4a5f4a]">
                  ·
                </span>
                <span
                  className={`tabular-nums ${
                    breakdown.isAnomaly ? 'text-[#22c55e]' : 'text-[#7f967f]'
                  }`}
                >
                  {breakdown.isAnomaly
                    ? `Baza: +${breakdown.appearanceBaseXp} XP`
                    : 'Brak anomalii (0 XP)'}
                </span>

                {isOwnSpecimen && !editingScore && (
                  <button
                    type="button"
                    onClick={() => {
                      playKeyTick();
                      setEditingScore(true);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-[#7f967f] hover:text-[#39ff14] transition-colors cursor-pointer ml-1"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Zmień</span>
                  </button>
                )}
              </div>

              {/* Clean unboxed XP sum breakdown */}
              <div className="font-mono text-[11px] text-[#7c937c] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                <span>
                  Wygląd:{' '}
                  <strong className="text-[#b8ccb8]">{breakdown.appearanceBaseXp} XP</strong>
                </span>
                <span aria-hidden="true" className="text-[#415341]">
                  +
                </span>
                <span>
                  Tagi:{' '}
                  <strong className="text-[#b8ccb8]">{breakdown.tagsTotalXp} XP</strong>
                </span>
                {breakdown.hasAnyUnanimousBonus && (
                  <>
                    <span aria-hidden="true" className="text-[#415341]">
                      ·
                    </span>
                    <span className="text-[#d99b26]">bonus +5% na tagu</span>
                  </>
                )}
                {breakdown.isCapped && (
                  <>
                    <span aria-hidden="true" className="text-[#415341]">
                      ·
                    </span>
                    <span className="text-[#c94a3a]">limit {MAX_XP_PER_POST} XP</span>
                  </>
                )}
                {breakdown.jackpotBonusXp > 0 && (
                  <>
                    <span aria-hidden="true" className="text-[#415341]">
                      ·
                    </span>
                    <span className="text-[#e57363]">
                      jackpot +{breakdown.jackpotBonusXp} XP ({breakdown.specialMultiplier}x)
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="shrink-0 text-right font-mono tabular-nums">
              <div className="text-[11px] text-[#7f967f]">Suma XP okazu</div>
              <div
                className={`text-lg font-bold leading-tight ${
                  breakdown.finalXp > 0 ? 'text-[#39ff14]' : 'text-[#6f856f]'
                }`}
              >
                {breakdown.finalXp > 0 ? `+${breakdown.finalXp} XP` : '0 XP'}
              </div>
            </div>
          </div>

          {/* Author-only inline score editor */}
          {isOwnSpecimen && editingScore && (
            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#8fa68f]">
                <span>Ustaw ocenę wyglądu (1–5 anomalia, 6–10 brak anomalii)</span>
                <button
                  type="button"
                  onClick={() => setEditingScore(false)}
                  className="text-[#8ba38b] hover:text-[#e8f5e8] cursor-pointer"
                >
                  Anuluj
                </button>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                {SCORE_VALUES.map((val) => {
                  const active = breakdown.appearanceScore === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleScoreChange(val)}
                      className={`h-9 font-mono text-xs font-semibold tabular-nums border transition-colors cursor-pointer ${
                        active
                          ? val <= 5
                            ? 'bg-[#39ff14] text-[#081008] border-[#39ff14]'
                            : 'bg-[#374a37] text-[#e8f5e8] border-[#607c60]'
                          : 'bg-[#0b0e0b] text-[#b9ccb9] border-[#283628] hover:border-[#39ff14]'
                      }`}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* 2. Activity Tags with individual base XP, multiplier & irreversible votes */}
        <section
          aria-label="Tagi czynności i głosy"
          className="pt-4 border-t border-[#202b20] space-y-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="font-mono text-xs font-semibold text-[#c9dac9]">
              Tagi czynności ({breakdown.tagSummaries.length})
            </h4>
            <span className="font-mono text-[11px] text-[#768c76]">
              {isOwnSpecimen
                ? 'Tylko inni agenci głosują pod tagami'
                : 'Głos jednorazowy — bez edycji i cofania'}
            </span>
          </div>

          {breakdown.tagSummaries.length === 0 ? (
            <p className="text-xs text-[#6f856f] font-mono">
              Brak standardowych tagów czynności w tych aktach.
            </p>
          ) : (
            <ul className="divide-y divide-[#1e281e] border-t border-b border-[#1e281e]">
              {breakdown.tagSummaries.map((summary) => {
                const myVote = specimen.tagVotes[summary.tag]?.[currentUser.uid] ?? null;

                return (
                  <li key={summary.tag} className="py-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-sm font-semibold text-[#e8f5e8]">
                          #{summary.tag}
                        </span>
                        <span className="font-mono text-[11px] text-[#7f967f] tabular-nums">
                          baza {summary.baseXp} XP
                        </span>
                        {summary.unanimousMax && (
                          <span className="font-mono text-[11px] text-[#d99b26] tabular-nums">
                            +5% bonus (+{summary.bonusXp} XP)
                          </span>
                        )}
                      </div>

                      <div className="font-mono text-xs tabular-nums flex items-center gap-2">
                        <span className="text-[#8ba38b]">
                          {summary.votes.length > 0
                            ? `${summary.multiplier.toFixed(2)}x`
                            : '1.00x (brak głosów)'}
                        </span>
                        <span aria-hidden="true" className="text-[#415341]">
                          →
                        </span>
                        <strong className="text-[#39ff14]">
                          +{summary.finalTagXp} XP
                        </strong>
                      </div>
                    </div>

                    {/* Voting buttons (only for non-authors who haven't voted yet on this tag) */}
                    {!isOwnSpecimen && !myVote && (
                      <div className="grid grid-cols-3 gap-1.5">
                        {TAG_VOTE_OPTIONS.map((opt) => {
                          const isBusy = votingTagKey === `${summary.tag}:${opt.level}`;
                          return (
                            <button
                              key={opt.level}
                              type="button"
                              disabled={Boolean(votingTagKey)}
                              onClick={() => handleVoteClick(summary.tag, opt.level)}
                              className="py-2 px-2 bg-[#0b0e0b] border border-[#2a392a] hover:border-[#39ff14] hover:text-[#39ff14] text-[#cddccd] font-mono text-xs transition-colors flex flex-col items-center justify-center gap-0.5 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39ff14]"
                            >
                              <span className="font-bold tracking-tight truncate max-w-full">
                                {isBusy ? '...' : opt.shortLabel}
                              </span>
                              <span className="text-[10px] text-[#738a73] tabular-nums">
                                {opt.fractionLabel} · {opt.multiplierLabel}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Locked notice for current user's vote */}
                    {myVote && (
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#39ff14]/90">
                        <Lock className="w-3 h-3 shrink-0" />
                        <span>
                          Twój głos (zablokowany): <strong>{myVote.level}</strong>{' '}
                          ({(myVote.weight * 0.5).toFixed(1)}x)
                        </span>
                      </div>
                    )}

                    {/* Full transparency: list every agent who voted & what they chose */}
                    <div className="font-mono text-[11px] text-[#849b84] leading-relaxed">
                      {summary.votes.length === 0 ? (
                        <span className="text-[#5e735e]">
                          Nikt jeszcze nie zagłosował pod tym tagiem.
                        </span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          {summary.votes.map((vote, idx) => (
                            <React.Fragment key={vote.voterUid}>
                              {idx > 0 && (
                                <span aria-hidden="true" className="text-[#3f503f]">
                                  ·
                                </span>
                              )}
                              <span className="tabular-nums">
                                <span className="text-[#b8ccb8]">{vote.voterCodename}</span>
                                <span className="text-[#5f755f]">: </span>
                                <span
                                  className={
                                    vote.weight === 3
                                      ? 'text-[#d99b26] font-semibold'
                                      : vote.weight === 2
                                        ? 'text-[#22c55e]'
                                        : 'text-[#8fa68f]'
                                  }
                                >
                                  {vote.level}
                                </span>
                              </span>
                            </React.Fragment>
                          ))}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* 3. Quick Emoji Reactions (Zero XP impact) */}
        <section
          aria-label="Szybkie reakcje bez wpływu na XP"
          className="pt-1 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center flex-wrap gap-1.5">
            {QUICK_REACTIONS.map((emoji) => {
              const reactors = specimen.reactions[emoji] ?? [];
              const hasReacted = reactors.includes(currentUser.uid);
              const reactorNames = reactors
                .map((uid) => agentNameByUid[uid] ?? uid)
                .join(', ');

              return (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    playKeyTick();
                    onToggleReaction(specimen.id, emoji);
                  }}
                  aria-pressed={hasReacted}
                  title={
                    reactors.length > 0
                      ? `Reakcja ${emoji}: ${reactorNames}`
                      : `Dodaj reakcję ${emoji} (bez wpływu na XP)`
                  }
                  className={`px-2.5 py-1 border font-mono text-xs flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums ${
                    hasReacted
                      ? 'bg-[#172417] border-[#39ff14] text-[#e8f5e8]'
                      : 'bg-[#0c0f0c] border-[#253125] text-[#9bb09b] hover:border-[#425a42] hover:text-[#e8f5e8]'
                  }`}
                >
                  <span className="text-sm leading-none" aria-hidden="true">
                    {emoji}
                  </span>
                  {reactors.length > 0 && <span>{reactors.length}</span>}
                </button>
              );
            })}
          </div>
          <span className="font-mono text-[11px] text-[#647864]">
            Reakcje bez wpływu na XP
          </span>
        </section>

        {/* 4. Comments Section */}
        <section
          aria-label="Komentarze i dodatkowe raporty"
          className="pt-4 border-t border-[#202b20] space-y-3"
        >
          <div className="flex items-center gap-2 font-mono text-xs text-[#8fa68f]">
            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
            <span className="tabular-nums">
              Komentarze ({specimen.comments.length})
            </span>
          </div>

          {specimen.comments.length > 0 ? (
            <ul className="space-y-2.5">
              {specimen.comments.map((cmt) => (
                <li key={cmt.id} className="text-sm leading-relaxed">
                  <span className="font-mono text-xs font-semibold text-[#39ff14]/90 mr-2">
                    {cmt.authorCodename}
                  </span>
                  <span className="text-[#ccdacc]">{cmt.text}</span>
                  <span className="ml-2 font-mono text-[11px] text-[#637863] whitespace-nowrap">
                    {formatRelativeTimestamp(cmt.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#6a806a]">
              Brak dodatkowych zeznań świadków. Dopisz pierwszy raport poniżej.
            </p>
          )}

          <form onSubmit={handleCommentSubmit} className="pt-1">
            <div className="flex items-stretch gap-2">
              <label htmlFor={`comment-${specimen.id}`} className="sr-only">
                Dodaj komentarz do akt {specimen.caseNumber}
              </label>
              <input
                id={`comment-${specimen.id}`}
                type="text"
                maxLength={320}
                value={commentText}
                onChange={(e) => {
                  setCommentText(e.target.value);
                  if (commentError) setCommentError(null);
                }}
                placeholder="Dopisz raport lub komentarz..."
                className="flex-1 min-w-0 px-3 py-2 bg-[#0a0c0a] border border-[#263326] focus:border-[#39ff14] focus:outline-none text-sm text-[#e8f5e8] placeholder:text-[#556655]"
              />
              <button
                type="submit"
                disabled={isCommenting}
                className="px-4 py-2 border border-[#2f422f] bg-[#141b14] hover:border-[#39ff14] hover:text-[#39ff14] text-[#c7d6c7] font-mono text-xs font-medium transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Dodaj</span>
              </button>
            </div>
            {commentError && (
              <p className="mt-1.5 text-xs text-[#f3a89e]" role="alert">
                {commentError}
              </p>
            )}
          </form>
        </section>
      </div>
    </article>
  );
};
