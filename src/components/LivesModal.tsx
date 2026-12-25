import { useState } from 'react';
import {
  CheckCircle2,
  ChefHat,
  Crosshair,
  Fish,
  FlaskConical,
  Hammer,
  Palette,
  Pickaxe,
  Scissors,
  Shield,
  Sparkles,
  Sprout,
  Sword,
  TreePine,
  Wrench,
  X,
} from 'lucide-react';
import {
  canCraftRecipe,
  getLifeRankLabel,
  LIFE_DEFINITIONS,
  lifeXpForLevel,
  MATERIAL_INFOS,
  MATERIAL_ORDER,
  type LifeCategory,
} from '../game/lifeMath';
import type { HudSnapshot, LifeId, MaterialId } from '../game/types';

interface LivesModalProps {
  hud: HudSnapshot;
  onSelectLife: (lifeId: LifeId) => void;
  onCraft: (lifeId: LifeId) => void;
  onClose: () => void;
}

export function LifeIcon({ id, className = 'h-4 w-4' }: { id: LifeId; className?: string }) {
  switch (id) {
    case 'paladin':
      return <Shield className={className} />;
    case 'mercenary':
      return <Sword className={className} />;
    case 'hunter':
      return <Crosshair className={className} />;
    case 'magician':
      return <Sparkles className={className} />;
    case 'miner':
      return <Pickaxe className={className} />;
    case 'woodcutter':
      return <TreePine className={className} />;
    case 'angler':
      return <Fish className={className} />;
    case 'blacksmith':
      return <Hammer className={className} />;
    case 'carpenter':
      return <Wrench className={className} />;
    case 'tailor':
      return <Scissors className={className} />;
    case 'cook':
      return <ChefHat className={className} />;
    case 'alchemist':
      return <FlaskConical className={className} />;
    case 'artist':
      return <Palette className={className} />;
    case 'farmer':
      return <Sprout className={className} />;
  }
}

export function LivesModal({ hud, onSelectLife, onCraft, onClose }: LivesModalProps) {
  const [tab, setTab] = useState<'all' | LifeCategory>('all');

  const filtered =
    tab === 'all' ? LIFE_DEFINITIONS : LIFE_DEFINITIONS.filter((l) => l.category === tab);

  const tabs: Array<{ id: 'all' | LifeCategory; label: string }> = [
    { id: 'all', label: 'Barchasi (14)' },
    { id: 'combat', label: 'Jang (4)' },
    { id: 'gathering', label: 'Yig‘ish (3)' },
    { id: 'crafting', label: 'Hunarmand (7)' },
  ];

  const activeDef = LIFE_DEFINITIONS.find((l) => l.id === hud.activeLife) ?? LIFE_DEFINITIONS[0];
  const activeProg = hud.lifeProgress[activeDef.id];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#101B3C]/72 p-3 sm:p-5">
      <div
        className="panel-surface flex max-h-[92vh] w-full max-w-4xl flex-col gap-3 overflow-hidden rounded-3xl p-4 sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-label="14 ta kasb tizimi"
        data-testid="lives-modal"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/12 pb-2.5">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#FFD36B] sm:text-xl">
                Kasblar (Life System)
              </h2>
              <span className="rounded-lg bg-[#101B3C]/85 px-2 py-0.5 text-[10px] font-black text-[#65CFFF]">
                {hud.completedLifeQuests}/14 Topshiriq
              </span>
            </div>
            <p className="mt-0.5 text-[11px] font-bold text-[#CBD7E5]">
              Faol kasb: <span style={{ color: activeDef.color }}>{activeDef.name}</span> · Lv.{activeProg.level} ({getLifeRankLabel(activeProg.level)}) · {activeDef.abilityName}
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

        {/* Material Strip */}
        <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-[#101B3C]/75 px-2.5 py-1.5 sm:flex-nowrap sm:justify-between">
          {MATERIAL_ORDER.map((matId: MaterialId) => {
            const info = MATERIAL_INFOS[matId];
            const qty = hud.materials[matId] ?? 0;
            return (
              <div
                key={matId}
                className="flex shrink-0 items-center gap-1 rounded-lg bg-[#172A45]/90 px-1.5 py-1 text-[9.5px] font-extrabold sm:text-[10px]"
                title={info.name}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: info.color }}
                />
                <span className="text-[#CBD7E5]">{info.name}:</span>
                <span className="tabular-nums text-white">{qty}</span>
              </div>
            );
          })}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
                tab === t.id
                  ? 'bg-[#FFD36B] text-[#172A45]'
                  : 'bg-[#294B70]/70 text-[#CBD7E5] hover:bg-[#294B70] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 14-Life Grid */}
        <div className="grid max-h-[55vh] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((life) => {
            const prog = hud.lifeProgress[life.id];
            const xpNeed = lifeXpForLevel(prog.level);
            const xpPct = Math.max(0, Math.min(100, (prog.xp / Math.max(1, xpNeed)) * 100));
            const isActive = hud.activeLife === life.id;
            const canCraft = life.recipe ? canCraftRecipe(hud.materials, life.id) : false;

            return (
              <div
                key={life.id}
                data-testid={`life-card-${life.id}`}
                className={`flex flex-col justify-between gap-2 rounded-2xl border p-3 transition-colors ${
                  isActive
                    ? 'border-[#FFD36B] bg-[#294B70]/90'
                    : 'border-white/12 bg-[#101B3C]/72 hover:bg-[#172A45]/95'
                }`}
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#101B3C]/90"
                        style={{ color: life.color }}
                      >
                        <LifeIcon id={life.id} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-black text-white">{life.name}</span>
                          {isActive && (
                            <span className="shrink-0 rounded bg-[#FFD36B] px-1 py-0.5 text-[8px] font-black uppercase text-[#172A45]">
                              Faol
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-bold text-[#CBD7E5]">
                          Lv.{prog.level} · {getLifeRankLabel(prog.level)}
                        </span>
                      </div>
                    </div>
                    {prog.questDone && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A878]" />
                    )}
                  </div>

                  {/* Thin Life XP bar */}
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#101B3C]">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{ width: `${xpPct}%`, backgroundColor: life.color }}
                    />
                  </div>

                  <p className="text-[10px] leading-snug text-[#CBD7E5]/85">{life.shortDesc}</p>

                  <div className="flex items-center justify-between text-[10px] font-bold">
                    <span className="truncate text-[#FFD36B]">{life.questLabel}</span>
                    <span className="tabular-nums shrink-0 text-white">
                      {Math.min(prog.actions, life.questTarget)}/{life.questTarget}
                    </span>
                  </div>

                  {life.recipe && (
                    <div className="rounded-lg bg-[#101B3C]/70 px-2 py-1 text-[9.5px] font-bold text-[#CBD7E5]">
                      Retsept:{' '}
                      {(Object.entries(life.recipe.cost) as Array<[MaterialId, number]>)
                        .map(([m, q]) => `${MATERIAL_INFOS[m].name} ×${q}`)
                        .join(' + ')}
                      {life.recipe.healAmount ? ` (+${life.recipe.healAmount} HP)` : ''}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onSelectLife(life.id)}
                    className={`flex-1 rounded-xl py-1.5 text-[10.5px] font-black transition-colors ${
                      isActive
                        ? 'bg-[#16A878] text-white'
                        : 'bg-[#294B70] text-white hover:bg-[#366291]'
                    }`}
                  >
                    {isActive ? 'Tanlangan' : 'Tanlash'}
                  </button>
                  {life.recipe && (
                    <button
                      type="button"
                      disabled={!canCraft}
                      onClick={() => onCraft(life.id)}
                      data-testid={`craft-${life.id}`}
                      className={`flex-1 rounded-xl py-1.5 text-[10.5px] font-black transition-colors ${
                        canCraft
                          ? 'bg-[#FFD36B] text-[#172A45] hover:brightness-105'
                          : 'cursor-not-allowed bg-white/10 text-[#CBD7E5]/45'
                      }`}
                    >
                      Yasash
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-center text-[10px] font-bold text-[#CBD7E5]/75">
          Dunyodagi daraxt, ruda, kristall, bug‘doy, giyoh va daryo baliq nuqtalarida <span className="text-[#FFD36B]">[F]</span> tugmasini bosing · <span className="text-[#FFD36B]">[L]</span> Kasblar
        </p>
      </div>
    </div>
  );
}
