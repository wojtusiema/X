import React, { useMemo, useState } from 'react';
import {
  Volume2,
  VolumeX,
  RotateCcw,
  Plus,
  Trash2,
  Lock,
  Camera,
  Phone,
  AlertTriangle,
  Award,
  Heart,
  ShieldAlert,
  Gavel,
  FileText,
} from 'lucide-react';
import { AchievementIconKey, AgentStats, Specimen } from '../types';
import {
  calculateSpecimenXp,
  computeAgentAchievements,
  formatPolishDate,
  formatUnlockDate,
} from '../lib/constants';
import { formatMatrixCode } from '../config/matrixConfig';
import { isSoundMuted, playKeyTick, setSoundMuted } from '../lib/audio';
import { AgentAvatar } from './AgentAvatar';

interface ProfileViewProps {
  agentStats: AgentStats;
  rankPosition: number;
  allSpecimens: Specimen[];
  ownSpecimens: Specimen[];
  onOpenAddModal: () => void;
  onOpenLightbox: (specimen: Specimen) => void;
  onOpenSpecialMatrix: (specimen: Specimen) => void;
  onDeleteSpecimen: (specimenId: string) => Promise<void>;
  onResetArchive: () => void;
}

function renderAchievementIcon(iconKey: AchievementIconKey, className: string) {
  switch (iconKey) {
    case 'contact':
      return <Camera className={className} />;
    case 'numbers':
      return <Phone className={className} />;
    case 'risk':
      return <AlertTriangle className={className} />;
    case 'unanimous':
      return <Award className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'special':
      return <ShieldAlert className={className} />;
    case 'judge':
      return <Gavel className={className} />;
    case 'scribe':
      return <FileText className={className} />;
  }
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  agentStats,
  rankPosition,
  allSpecimens,
  ownSpecimens,
  onOpenAddModal,
  onOpenLightbox,
  onOpenSpecialMatrix,
  onDeleteSpecimen,
  onResetArchive,
}) => {
  const [muted, setMuted] = useState<boolean>(() => isSoundMuted());
  const [confirmReset, setConfirmReset] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { agent } = agentStats;

  const achievements = useMemo(
    () => computeAgentAchievements(agent.uid, allSpecimens),
    [agent.uid, allSpecimens]
  );

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    if (!next) {
      playKeyTick();
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-7 sm:py-9 space-y-8">
      {/* Agent Profile Dossier Header */}
      <section className="bg-[#121612] border border-[#263326] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-5">
          <AgentAvatar variant={agent.avatarVariant} size="lg" />

          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h1 className="font-mono text-2xl font-bold text-[#e8f5e8]">
                  {agent.codename}
                </h1>
                <div className="mt-1 font-mono text-xs text-[#8ba38b] flex items-center gap-2 flex-wrap">
                  <span className="text-[#39ff14]">{agentStats.rank.title}</span>
                  <span aria-hidden="true" className="text-[#4a5f4a]">
                    ·
                  </span>
                  <span>{agent.division}</span>
                  <span aria-hidden="true" className="text-[#4a5f4a]">
                    ·
                  </span>
                  <span>{agent.email}</span>
                </div>
              </div>

              <div className="font-mono text-xs text-[#d99b26] tabular-nums shrink-0">
                Miejsce w rankingu: #{rankPosition} / 4
              </div>
            </div>

            <p className="text-sm text-[#b9ccb9] leading-relaxed max-w-2xl">
              {agent.bio}
            </p>

            {/* XP Progress Bar */}
            <div className="pt-2 space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 font-mono text-xs tabular-nums">
                <span className="text-[#39ff14] font-bold">
                  {agentStats.baseXp} XP
                  {agentStats.jackpotBonusXp > 0
                    ? ` (+${agentStats.jackpotBonusXp} jackpot)`
                    : ''}{' '}
                  · Poziom {agentStats.rank.level}
                </span>
                <span className="text-[#7f967f]">
                  {agentStats.nextRank
                    ? `Brakuje ${agentStats.xpToNext} XP do: ${agentStats.nextRank.title}`
                    : 'Osiągnięto maksymalny poziom archiwum'}
                </span>
              </div>
              <div className="w-full h-3 bg-[#0a0c0a] border border-[#263326] overflow-hidden">
                <div
                  className="h-full bg-[#39ff14] transition-all duration-300"
                  style={{ width: `${agentStats.progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Stats row including isolated Special Slot counter */}
        <div className="mt-6 pt-5 border-t border-[#202b20] grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="font-mono text-[11px] text-[#7f967f]">Dodane okazy</div>
            <div className="mt-1 font-mono text-xl font-bold text-[#e8f5e8] tabular-nums">
              {agentStats.specimensCount}
              <span className="text-xs font-normal text-[#7a907a] ml-1.5">
                ({agentStats.anomaliesCount} anom.)
              </span>
            </div>
          </div>
          <div>
            <div className="font-mono text-[11px] text-[#7f967f]">Oddane głosy pod tagami</div>
            <div className="mt-1 font-mono text-xl font-bold text-[#e8f5e8] tabular-nums">
              {agentStats.tagVotesCastCount}
            </div>
          </div>
          <div>
            <div className="font-mono text-[11px] text-[#7f967f]">Śr. ocena wyglądu</div>
            <div className="mt-1 font-mono text-xl font-bold text-[#e8f5e8] tabular-nums">
              {agentStats.avgAppearanceScore !== null
                ? `${agentStats.avgAppearanceScore.toFixed(1)}/10`
                : '—'}
            </div>
          </div>
          <div>
            <div className="font-mono text-[11px] text-[#e57363]">Slot Specjalny</div>
            <div className="mt-1 font-mono text-xl font-bold text-[#c94a3a] tabular-nums">
              {agentStats.specialSlotCount}
            </div>
          </div>
        </div>
      </section>

      {/* Gablota Osiągnięć (Dossier Medals & Seals) */}
      <section aria-label="Gablota osiągnięć" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#202b20] pb-3">
          <div>
            <h2 className="font-mono text-lg font-bold text-[#e8f5e8]">
              Gablota osiągnięć
            </h2>
            <p className="text-xs text-[#7f967f] mt-0.5">
              Odznaki i pieczęcie służbowe wyliczane na podstawie Twoich akt w archiwum.
            </p>
          </div>
          <span className="font-mono text-xs text-[#39ff14] tabular-nums">
            Odblokowane: {unlockedCount} / {achievements.length}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {achievements.map((badge) => {
            const unlockedToneClass =
              badge.tone === 'red'
                ? 'border-[#c94a3a] bg-[#1a1110]'
                : badge.tone === 'amber'
                  ? 'border-[#d99b26] bg-[#19150d]'
                  : 'border-[#39ff14]/80 bg-[#121c12]';

            const sealClass =
              badge.tone === 'red'
                ? 'border-[#c94a3a] text-[#e57363] bg-[#c94a3a]/10'
                : badge.tone === 'amber'
                  ? 'border-[#d99b26] text-[#f5be4f] bg-[#d99b26]/10'
                  : 'border-[#39ff14] text-[#39ff14] bg-[#39ff14]/10';

            const statusColorClass =
              badge.tone === 'red'
                ? 'text-[#e57363]'
                : badge.tone === 'amber'
                  ? 'text-[#d99b26]'
                  : 'text-[#39ff14]';

            return (
              <div
                key={badge.id}
                className={`p-4 border flex flex-col justify-between gap-3 transition-colors ${
                  badge.unlocked
                    ? unlockedToneClass
                    : 'border-[#202920] bg-[#0e110e] opacity-65'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`w-10 h-10 shrink-0 border flex items-center justify-center ${
                        badge.unlocked
                          ? sealClass
                          : 'border-[#2c362c] text-[#556655] bg-[#0a0c0a]'
                      }`}
                    >
                      {badge.unlocked ? (
                        renderAchievementIcon(badge.iconKey, 'w-5 h-5')
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                    </div>
                    <span className="font-mono text-[10px] text-[#6d826d] tabular-nums">
                      {badge.code}
                    </span>
                  </div>

                  <div>
                    <h3
                      className={`font-mono text-sm font-bold leading-snug ${
                        badge.unlocked ? 'text-[#eef7ee]' : 'text-[#899689]'
                      }`}
                    >
                      {badge.title}
                    </h3>
                    <p
                      className={`mt-1 text-xs leading-relaxed ${
                        badge.unlocked ? 'text-[#b1c4b1]' : 'text-[#677367]'
                      }`}
                    >
                      {badge.condition}
                    </p>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-white/5 font-mono text-[11px] flex items-center justify-between gap-2 tabular-nums">
                  {badge.unlocked ? (
                    <>
                      <span className={`font-semibold ${statusColorClass}`}>
                        ODBLOKOWANO
                      </span>
                      <span className="text-[#8fa68f]">
                        {badge.unlockedAt ? formatUnlockDate(badge.unlockedAt) : 'Aktywna'}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-[#697569]">ZABLOKOWANO</span>
                      <span className="text-[#788578]">{badge.progressLabel}</span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Own Specimens Grid */}
      <section aria-label="Twoje zgłoszone okazy" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-mono text-lg font-bold text-[#e8f5e8] tabular-nums">
            Twoje znaleziska ({ownSpecimens.length})
          </h2>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex items-center justify-center gap-2 py-2 px-4 bg-[#39ff14] hover:bg-[#53ff33] text-[#081008] font-mono text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Dodaj kolejny okaz</span>
          </button>
        </div>

        {ownSpecimens.length === 0 ? (
          <div className="bg-[#121612] border border-[#263326] py-12 px-6 text-center space-y-2">
            <p className="font-mono text-sm text-[#c7d6c7]">
              Brak śladów anomalii w Twojej teczce.
            </p>
            <p className="text-xs text-[#7f967f]">
              Nie dodałeś jeszcze żadnego zdjęcia. Każdy okaz i przypięty tag czynności budują
              Twój wynik XP i odblokowują odznaki.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {ownSpecimens.map((spec) => {
              const breakdown = calculateSpecimenXp(spec);

              return (
                <article
                  key={spec.id}
                  className="bg-[#121612] border border-[#263326] flex flex-col overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => onOpenLightbox(spec)}
                    className="w-full aspect-[4/3] bg-[#080a08] border-b border-[#202b20] overflow-hidden cursor-zoom-in block"
                  >
                    <img
                      src={spec.imageUrl}
                      alt={spec.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-200"
                    />
                  </button>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="font-mono text-[11px] text-[#7f967f] flex items-center justify-between gap-2 tabular-nums">
                        <span className="text-[#39ff14]">{spec.caseNumber}</span>
                        <span>{formatPolishDate(spec.sightingDate)}</span>
                      </div>
                      <h3 className="mt-1 font-mono text-sm font-bold text-[#e8f5e8]">
                        {spec.title}
                      </h3>
                      <div className="mt-1 flex items-center gap-2 flex-wrap">
                        <p className="text-xs text-[#8fa68f] line-clamp-1">
                          {spec.location}
                        </p>
                        {spec.specialSlotActive && (
                          <button
                            type="button"
                            onClick={() => onOpenSpecialMatrix(spec)}
                            className="font-mono text-[10px] font-bold text-[#e57363] hover:text-[#ff9c90] cursor-pointer tabular-nums"
                          >
                            · SLOT {formatMatrixCode(spec.specialSlotIndex)}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#1e281e] flex items-center justify-between gap-2">
                      <div className="font-mono text-xs text-[#a5bca5] tabular-nums">
                        Wygląd {spec.appearanceScore}/10 ·{' '}
                        <span
                          className={
                            breakdown.finalXp > 0 ? 'text-[#22c55e]' : 'text-[#6f856f]'
                          }
                        >
                          {breakdown.finalXp > 0 ? `+${breakdown.finalXp} XP` : '0 XP'}
                        </span>
                      </div>

                      {deletingId === spec.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteSpecimen(spec.id);
                              setDeletingId(null);
                            }}
                            className="font-mono text-[11px] px-2 py-1 border border-[#c94a3a] bg-[#c94a3a]/15 text-[#f3a89e] cursor-pointer"
                          >
                            Potwierdź
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingId(null)}
                            className="font-mono text-[11px] px-2 py-1 border border-[#2c3b2c] text-[#9ab09a] cursor-pointer"
                          >
                            Anuluj
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeletingId(spec.id)}
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-[#6f856f] hover:text-[#c94a3a] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Usuń</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Terminal Preferences & Sandbox Reset */}
      <section className="pt-4 border-t border-[#202b20] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="button"
          onClick={toggleSound}
          className="inline-flex items-center justify-center sm:justify-start gap-2 py-2 px-3.5 border border-[#2c3b2c] bg-[#121612] hover:border-[#39ff14] text-xs font-mono text-[#b8ccb8] transition-colors cursor-pointer w-fit"
        >
          {muted ? (
            <>
              <VolumeX className="w-4 h-4 text-[#8fa68f]" />
              <span>Dźwięki terminala: wyłączone</span>
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4 text-[#39ff14]" />
              <span>Dźwięki terminala: włączone</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-2">
          {confirmReset ? (
            <>
              <span className="font-mono text-xs text-[#d99b26]">
                Przywrócić startowe akta?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetArchive();
                  setConfirmReset(false);
                }}
                className="py-1.5 px-3 border border-[#c94a3a] bg-[#c94a3a]/15 text-[#f3a89e] font-mono text-xs cursor-pointer"
              >
                Tak, resetuj
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="py-1.5 px-3 border border-[#2c3b2c] text-[#9ab09a] font-mono text-xs cursor-pointer"
              >
                Anuluj
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 py-2 px-3.5 border border-[#2c3b2c] hover:border-[#d99b26] text-xs font-mono text-[#8fa68f] hover:text-[#d99b26] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Przywróć domyślne archiwum</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
