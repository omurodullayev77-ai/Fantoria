import { useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Compass,
  ScrollText,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { MATERIAL_INFOS } from '../game/lifeMath';
import {
  getQuestProgress,
  isQuestClaimable,
  QUEST_DEFS,
  type QuestCategory,
  type QuestMetrics,
} from '../game/questMath';
import type { HudSnapshot, MaterialId } from '../game/types';

interface QuestModalProps {
  hud: HudSnapshot;
  onClaim: (questId: string) => void;
  onTrack: (questId: string) => void;
  onClose: () => void;
}

export function QuestModal({ hud, onClaim, onTrack, onClose }: QuestModalProps) {
  const [cat, setCat] = useState<'all' | QuestCategory>('all');

  const metrics: QuestMetrics = {
    discoveredCount: hud.discoveredCount,
    metNpcCount: hud.metNpcCount,
    defeatedEnemies: hud.defeatedEnemies,
    defeatedBossCount: hud.defeatedBossCount,
    gatheredCount: hud.gatheredCount,
    craftedCount: hud.craftedCount,
    builtCount: hud.buildings.length,
    completedLifeQuests: hud.completedLifeQuests,
    townLevel: hud.townLevel,
  };

  const claimedSet = new Set(hud.claimedQuests);
  const filtered = cat === 'all' ? QUEST_DEFS : QUEST_DEFS.filter((q) => q.category === cat);

  const cats: Array<{ id: 'all' | QuestCategory; label: string }> = [
    { id: 'all', label: `Barchasi (${QUEST_DEFS.length})` },
    { id: 'story', label: 'Hikoya (4)' },
    { id: 'daily', label: 'Kundalik (4)' },
    { id: 'life', label: 'Kasb & Shahar (4)' },
  ];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#101B3C]/72 p-3 sm:p-5">
      <div
        className="panel-surface flex max-h-[92vh] w-full max-w-4xl flex-col gap-3 overflow-hidden rounded-3xl p-4 sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-label="Topshiriqlar va Hikoya"
        data-testid="quest-modal"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/12 pb-2.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#FFD36B] sm:text-xl">
                Topshiriqlar va Hikoya
              </h2>
              <span className="rounded-lg bg-[#16A878]/25 px-2 py-0.5 text-[10px] font-black text-[#A5F3D0]">
                {hud.claimedQuests.length}/{QUEST_DEFS.length} bajarildi
              </span>
              {hud.claimableQuestCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFD36B]/25 px-2 py-0.5 text-[10px] font-black text-[#FFD36B]">
                  <Sparkles className="h-3 w-3" /> {hud.claimableQuestCount} ta mukofot tayyor!
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] font-bold text-[#CBD7E5]">
              Asosiy hikoya boblarini, kundalik vazifalarni va shahar rivoji topshiriqlarini bajaring.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#294B70] text-white hover:bg-[#355f8d]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {cats.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-black transition-colors ${
                cat === c.id
                  ? 'bg-[#FFD36B] text-[#172A45]'
                  : 'bg-[#294B70]/75 text-white hover:bg-[#294B70]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Quest Cards Grid */}
        <div className="grid max-h-[58vh] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((q) => {
            const prog = getQuestProgress(q, metrics);
            const pct = Math.min(100, (prog / q.goal) * 100);
            const claimed = claimedSet.has(q.id);
            const claimable = isQuestClaimable(q, metrics, claimedSet);
            const isTracked = hud.trackedQuestId === q.id && !claimed;

            return (
              <div
                key={q.id}
                data-testid={`quest-card-${q.id}`}
                className="flex flex-col justify-between gap-2.5 rounded-2xl border p-3"
                style={{
                  borderColor: claimable
                    ? '#FFD36B'
                    : isTracked
                      ? '#65CFFF'
                      : claimed
                        ? 'rgba(22,168,120,0.45)'
                        : 'rgba(255,255,255,0.12)',
                  backgroundColor: claimed
                    ? 'rgba(16,27,60,0.52)'
                    : claimable
                      ? 'rgba(41,75,112,0.9)'
                      : 'rgba(16,27,60,0.78)',
                }}
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#172A45]"
                        style={{ color: q.color }}
                      >
                        {q.category === 'story' && <ScrollText className="h-4 w-4" />}
                        {q.category === 'daily' && <Compass className="h-4 w-4" />}
                        {q.category === 'life' && <Star className="h-4 w-4" />}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-black text-white">{q.title}</div>
                        <div className="text-[10px] font-bold" style={{ color: q.color }}>
                          {q.chapter ? `${q.chapter} · Hikoya` : q.category === 'daily' ? 'Kundalik' : 'Kasb & Shahar'}
                        </div>
                      </div>
                    </div>
                    {claimed && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A878]" />}
                    {isTracked && !claimable && (
                      <span className="shrink-0 rounded bg-[#65CFFF]/20 px-1.5 py-0.5 text-[8.5px] font-black uppercase text-[#65CFFF]">
                        Faol
                      </span>
                    )}
                  </div>

                  <p className="text-[10px] leading-snug text-[#CBD7E5]/88">{q.description}</p>

                  {/* Progress Bar */}
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#101B3C]/90">
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: claimed ? '#16A878' : claimable ? '#FFD36B' : q.color,
                        }}
                      />
                    </div>
                    <span className="tabular-nums text-[10px] font-extrabold text-white">
                      {prog}/{q.goal}
                    </span>
                  </div>

                  {/* Rewards */}
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    <span className="rounded bg-[#65CFFF]/15 px-1.5 py-0.5 text-[9.5px] font-bold text-[#65CFFF]">
                      +{q.xpReward} XP
                    </span>
                    <span className="inline-flex items-center gap-0.5 rounded bg-[#FFD36B]/15 px-1.5 py-0.5 text-[9.5px] font-bold text-[#FFD36B]">
                      <Coins className="h-2.5 w-2.5" />+{q.goldReward}
                    </span>
                    {q.materialRewards &&
                      (Object.entries(q.materialRewards) as Array<[MaterialId, number]>).map(
                        ([m, qty]) => (
                          <span
                            key={m}
                            className="rounded bg-[#16A878]/18 px-1.5 py-0.5 text-[9.5px] font-bold text-[#A5F3D0]"
                          >
                            +{qty} {MATERIAL_INFOS[m].name}
                          </span>
                        ),
                      )}
                  </div>
                </div>

                {/* Action Button */}
                {claimed ? (
                  <div className="rounded-xl bg-[#16A878]/18 py-1.5 text-center text-[10.5px] font-black text-[#A5F3D0]">
                    Mukofot olindi
                  </div>
                ) : claimable ? (
                  <button
                    type="button"
                    onClick={() => onClaim(q.id)}
                    data-testid={`claim-quest-${q.id}`}
                    className="w-full rounded-xl bg-[#FFD36B] py-1.5 text-[11px] font-black text-[#172A45] hover:brightness-105"
                  >
                    Mukofotni olish
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onTrack(q.id)}
                    className={`w-full rounded-xl py-1.5 text-[10.5px] font-extrabold transition-colors ${
                      isTracked
                        ? 'bg-[#65CFFF]/20 text-[#65CFFF]'
                        : 'bg-[#294B70] text-white hover:bg-[#355f8d]'
                    }`}
                  >
                    {isTracked ? 'Kuzatilmoqda' : 'Kuzatish'}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <p className="text-center text-[10px] font-bold text-[#CBD7E5]/75">
          Topshiriqlar: <span className="text-[#FFD36B]">[U]</span> · Qurilish:{' '}
          <span className="text-[#FFD36B]">[G]</span> · Sumka: <span className="text-[#FFD36B]">[I]</span>
        </p>
      </div>
    </div>
  );
}
