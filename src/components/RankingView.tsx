import React, { useMemo } from 'react';
import { Award } from 'lucide-react';
import { AgentProfile, AgentStats, Specimen } from '../types';
import {
  calculateSpecimenXp,
  ENABLE_POST_XP_CAP,
  MAX_XP_PER_POST,
  RANK_TIERS,
} from '../lib/constants';
import {
  ENABLE_JACKPOT_X100,
  formatMatrixCode,
  SPECIAL_JACKPOT_MULTIPLIER,
} from '../config/matrixConfig';
import { AgentAvatar } from './AgentAvatar';

interface RankingViewProps {
  stats: AgentStats[];
  specimens: Specimen[];
  currentUser: AgentProfile;
  onOpenLightbox: (specimen: Specimen) => void;
}

export const RankingView: React.FC<RankingViewProps> = ({
  stats,
  specimens,
  currentUser,
  onOpenLightbox,
}) => {
  const topSpecimen = useMemo(() => {
    let best: {
      specimen: Specimen;
      finalXp: number;
      appearanceBaseXp: number;
      tagsTotalXp: number;
      hasBonus: boolean;
    } | null = null;
    for (const s of specimens) {
      const b = calculateSpecimenXp(s);
      if (
        !best ||
        b.finalXp > best.finalXp ||
        (b.finalXp === best.finalXp && b.tagsTotalXp > best.tagsTotalXp)
      ) {
        best = {
          specimen: s,
          finalXp: b.finalXp,
          appearanceBaseXp: b.appearanceBaseXp,
          tagsTotalXp: b.tagsTotalXp,
          hasBonus: b.hasAnyUnanimousBonus,
        };
      }
    }
    return best;
  }, [specimens]);

  const totalSpecimens = specimens.length;
  const totalTagVotes = specimens.reduce(
    (sum, s) =>
      sum +
      s.tags.reduce(
        (tSum, tag) => tSum + Object.keys(s.tagVotes[tag] ?? {}).length,
        0
      ),
    0
  );
  const totalSpecialSlots = specimens.filter((s) => s.specialSlotActive).length;

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-7 sm:py-9 space-y-8">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#202b20] pb-5">
        <div>
          <h1 className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-[#e8f5e8]">
            Ranking Cweli
          </h1>
          <p className="mt-1 text-sm text-[#8fa68f]">
            Klasyfikacja 4 agentów według bazowego XP i wydzielonego pola bonusowego slotu specjalnego.
          </p>
        </div>
        <div className="font-mono text-xs text-[#7f967f] flex items-center gap-3 tabular-nums flex-wrap">
          <span>
            Okazy: <strong className="text-[#d8e3d8]">{totalSpecimens}</strong>
          </span>
          <span aria-hidden="true" className="text-[#4a5f4a]">
            ·
          </span>
          <span>
            Głosy XD: <strong className="text-[#d8e3d8]">{totalTagVotes}</strong>
          </span>
          <span aria-hidden="true" className="text-[#4a5f4a]">
            ·
          </span>
          <span>
            Slot spec.: <strong className="text-[#e57363]">{totalSpecialSlots}</strong>
          </span>
        </div>
      </header>

      {/* Main Ranking Table */}
      <section aria-label="Tabela rankingu agentów" className="bg-[#121612] border border-[#263326]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-[#263326] font-mono text-[11px] text-[#7f967f] tracking-wider bg-[#0f130f]">
                <th className="py-3.5 px-4 font-semibold w-16">Poz.</th>
                <th className="py-3.5 px-4 font-semibold">Agent</th>
                <th className="py-3.5 px-4 font-semibold">Ranga</th>
                <th className="py-3.5 px-4 font-semibold text-right">Okazy</th>
                <th className="py-3.5 px-4 font-semibold text-right">Slot spec.</th>
                <th className="py-3.5 px-4 font-semibold text-right">Baza XP</th>
                <th className="py-3.5 px-4 font-semibold text-right">Jackpot</th>
                <th className="py-3.5 px-4 font-semibold w-48">Postęp poziomu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e281e]">
              {stats.map((row, idx) => {
                const position = idx + 1;
                const isMe = row.agent.uid === currentUser.uid;
                return (
                  <tr
                    key={row.agent.uid}
                    className={`transition-colors ${
                      isMe ? 'bg-[#172117]' : 'hover:bg-[#151b15]'
                    }`}
                  >
                    <td className="py-4 px-4 font-mono text-sm font-bold tabular-nums">
                      <span
                        className={
                          position === 1
                            ? 'text-[#39ff14]'
                            : position === 2
                              ? 'text-[#d99b26]'
                              : 'text-[#8fa68f]'
                        }
                      >
                        #{position}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <AgentAvatar variant={row.agent.avatarVariant} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-semibold text-[#e8f5e8] truncate">
                              {row.agent.codename}
                            </span>
                            {isMe && (
                              <span className="font-mono text-[10px] text-[#39ff14]">
                                (Ty)
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-[#6d826d] truncate">
                            {row.agent.division}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="font-mono text-xs text-[#d0dfd0]">
                        {row.rank.title}
                      </span>
                      <div className="font-mono text-[11px] text-[#6f856f] mt-0.5 tabular-nums">
                        Poziom {row.rank.level}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-sm text-[#d8e3d8] tabular-nums">
                      {row.specimensCount}
                      <span className="text-[11px] text-[#6f856f] ml-1">
                        ({row.anomaliesCount} anom.)
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-sm tabular-nums">
                      <span
                        className={
                          row.specialSlotCount > 0 ? 'text-[#e57363] font-bold' : 'text-[#667a66]'
                        }
                      >
                        {row.specialSlotCount}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-sm font-bold text-[#39ff14] tabular-nums">
                      {row.baseXp} XP
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-xs tabular-nums">
                      {row.jackpotBonusXp > 0 ? (
                        <span className="text-[#e57363] font-bold">
                          +{row.jackpotBonusXp} XP ({row.specialMultiplier}x)
                        </span>
                      ) : (
                        <span className="text-[#667a66]">
                          {row.specialSlotCount > 0 ? '0 XP (wył.)' : '—'}
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <div className="space-y-1.5">
                        <div className="w-full h-2 bg-[#0a0c0a] border border-[#263326] overflow-hidden">
                          <div
                            className="h-full bg-[#39ff14] transition-all duration-300"
                            style={{ width: `${row.progressPercent}%` }}
                          />
                        </div>
                        <div className="font-mono text-[11px] text-[#7a907a] flex justify-between gap-2 tabular-nums">
                          <span>{row.progressPercent}%</span>
                          <span>
                            {row.nextRank ? `-${row.xpToNext} XP` : 'Maks. poziom'}
                          </span>
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom 2-column summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 bg-[#121612] border border-[#263326] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 font-mono text-xs text-[#d99b26] mb-4">
              <Award className="w-4 h-4 shrink-0" />
              <span>Najbardziej dochodowy okaz w archiwum</span>
            </div>

            {topSpecimen ? (
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <button
                  type="button"
                  onClick={() => onOpenLightbox(topSpecimen.specimen)}
                  className="w-full sm:w-44 aspect-[4/3] shrink-0 bg-[#080a08] border border-[#263326] hover:border-[#39ff14] transition-colors overflow-hidden cursor-zoom-in"
                >
                  <img
                    src={topSpecimen.specimen.imageUrl}
                    alt={topSpecimen.specimen.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="font-mono text-xs text-[#8ba38b] tabular-nums">
                    {topSpecimen.specimen.caseNumber} · {topSpecimen.specimen.authorCodename} ·
                    wygląd {topSpecimen.specimen.appearanceScore}/10
                    {topSpecimen.specimen.specialSlotActive
                      ? ` · Slot ${formatMatrixCode(topSpecimen.specimen.specialSlotIndex)}`
                      : ''}
                  </div>
                  <h2 className="font-mono text-base font-bold text-[#e8f5e8] text-balance">
                    {topSpecimen.specimen.title}
                  </h2>
                  <p className="text-xs text-[#9db39d] leading-relaxed line-clamp-3">
                    {topSpecimen.specimen.report}
                  </p>
                  <div className="pt-1 font-mono text-xs text-[#39ff14] tabular-nums">
                    +{topSpecimen.finalXp} XP ({topSpecimen.appearanceBaseXp} wygląd +{' '}
                    {topSpecimen.tagsTotalXp} tagi)
                    {topSpecimen.hasBonus ? ' · bonus +5%' : ''}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#7f967f]">Brak okazów w archiwum.</p>
            )}
          </div>
        </section>

        <section className="lg:col-span-5 bg-[#121612] border border-[#263326] p-5">
          <h2 className="font-mono text-xs font-semibold text-[#8ba38b] mb-3.5">
            Progi rang i taryfikator XP
          </h2>
          <ul className="space-y-1.5">
            {RANK_TIERS.map((tier) => (
              <li
                key={tier.level}
                className="flex items-baseline justify-between gap-3 border-b border-[#1d261d] pb-1.5 last:border-b-0 last:pb-0 text-xs"
              >
                <span className="font-mono text-[#d4e2d4]">
                  {tier.level}. {tier.title}
                </span>
                <span className="font-mono text-[#7a907a] tabular-nums shrink-0">
                  {tier.maxXp !== null ? `${tier.minXp}–${tier.maxXp} XP` : `${tier.minXp}+ XP`}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 font-mono text-[11px] text-[#6d826d] leading-relaxed tabular-nums">
            Tagi: gadka 10 · zdjęcie 10 · IG/tel 25 · przytulanie 50 · całowanie 250 XP.
            Jackpot {SPECIAL_JACKPOT_MULTIPLIER}x:{' '}
            {ENABLE_JACKPOT_X100 ? 'aktywny' : 'wyłączony (ENABLE_JACKPOT_X100)'}.
            {ENABLE_POST_XP_CAP ? ` Limit: ${MAX_XP_PER_POST} XP.` : ''}
          </p>
        </section>
      </div>
    </div>
  );
};
