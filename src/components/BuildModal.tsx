import { useState } from 'react';
import {
  Coins,
  Flower2,
  Hammer,
  Home,
  Lamp,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  BUILDING_DEFS,
  BUILDING_MAP,
  canAffordBuilding,
  type BuildingCategory,
  type BuildingId,
} from '../game/buildingMath';
import { MATERIAL_INFOS, MATERIAL_ORDER } from '../game/lifeMath';
import type { HudSnapshot, MaterialId } from '../game/types';

interface BuildModalProps {
  hud: HudSnapshot;
  onStartPlace: (type: BuildingId) => void;
  onDemolish: (uid: string) => void;
  onClose: () => void;
}

export function BuildModal({ hud, onStartPlace, onDemolish, onClose }: BuildModalProps) {
  const [mode, setMode] = useState<'catalog' | 'built'>('catalog');
  const [cat, setCat] = useState<'all' | BuildingCategory>('all');

  const filtered =
    cat === 'all' ? BUILDING_DEFS : BUILDING_DEFS.filter((d) => d.category === cat);

  const cats: Array<{ id: 'all' | BuildingCategory; label: string }> = [
    { id: 'all', label: 'Barchasi' },
    { id: 'house', label: 'Uylar' },
    { id: 'workshop', label: 'Ustaxona' },
    { id: 'nature', label: 'Bog‘' },
    { id: 'decor', label: 'Bezak' },
  ];

  const xpPct =
    hud.townLevel >= 10
      ? 100
      : Math.max(0, Math.min(100, ((hud.townXp % 50) / 50) * 100));

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#101B3C]/72 p-3 sm:p-5">
      <div
        className="panel-surface flex max-h-[92vh] w-full max-w-4xl flex-col gap-3 overflow-hidden rounded-3xl p-4 sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-label="Qurilish va Shahar rivoji"
        data-testid="build-modal"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/12 pb-2.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#FFD36B] sm:text-xl">
                Qurilish va Shahar
              </h2>
              <span
                className="rounded-lg bg-[#16A878]/25 px-2 py-0.5 text-[10px] font-black text-[#A5F3D0]"
                data-testid="town-level-badge"
              >
                Shahar Lv.{hud.townLevel}
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#101B3C]/85 px-2 py-0.5 text-[10px] font-black text-[#FFD36B]">
                <Coins className="h-3 w-3" /> {hud.gold} oltin
              </span>
              {hud.townHpBonus > 0 && (
                <span className="rounded-lg bg-[#101B3C]/85 px-2 py-0.5 text-[10px] font-black text-[#A5D96B]">
                  +{hud.townHpBonus} Max HP
                </span>
              )}
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-1.5 w-40 overflow-hidden rounded-full bg-[#101B3C]/90">
                <div
                  className="h-full rounded-full bg-[#16A878] transition-all duration-200"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
              <span className="tabular-nums text-[10px] font-bold text-[#CBD7E5]">
                {hud.townXp}/{hud.townNextXp} Shahar XP · {hud.buildings.length} bino
              </span>
            </div>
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

        {/* Mode Tabs & Category Filter */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMode('catalog')}
              data-testid="tab-build-catalog"
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition-colors ${
                mode === 'catalog'
                  ? 'bg-[#FFD36B] text-[#172A45]'
                  : 'bg-[#294B70]/75 text-white hover:bg-[#294B70]'
              }`}
            >
              <Hammer className="h-3.5 w-3.5" />
              Qurish ({BUILDING_DEFS.length})
            </button>
            <button
              type="button"
              onClick={() => setMode('built')}
              data-testid="tab-build-built"
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition-colors ${
                mode === 'built'
                  ? 'bg-[#FFD36B] text-[#172A45]'
                  : 'bg-[#294B70]/75 text-white hover:bg-[#294B70]'
              }`}
            >
              <Home className="h-3.5 w-3.5" />
              Qurilganlar ({hud.buildings.length})
            </button>
          </div>

          {mode === 'catalog' && (
            <div className="flex flex-wrap gap-1">
              {cats.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCat(c.id)}
                  className={`rounded-lg px-2.5 py-1 text-[10.5px] font-extrabold transition-colors ${
                    cat === c.id
                      ? 'bg-[#65CFFF] text-[#172A45]'
                      : 'bg-[#101B3C]/75 text-[#CBD7E5] hover:text-white'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Single-Row Material Strip */}
        <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-[#101B3C]/75 px-2.5 py-1.5 sm:flex-nowrap sm:justify-between">
          {MATERIAL_ORDER.map((matId: MaterialId) => {
            const info = MATERIAL_INFOS[matId];
            return (
              <div
                key={matId}
                className="flex shrink-0 items-center gap-1 rounded-lg bg-[#172A45]/90 px-1.5 py-1 text-[9.5px] font-extrabold sm:text-[10px]"
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: info.color }} />
                <span className="text-[#CBD7E5]">{info.name}:</span>
                <span className="tabular-nums text-white">{hud.materials[matId] ?? 0}</span>
              </div>
            );
          })}
        </div>

        {/* Catalog Grid */}
        {mode === 'catalog' && (
          <div className="grid max-h-[50vh] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((def) => {
              const affordable = canAffordBuilding(def, hud.materials, hud.gold);
              return (
                <div
                  key={def.id}
                  data-testid={`build-card-${def.id}`}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-white/12 bg-[#101B3C]/75 p-3"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#172A45]"
                        style={{ color: def.color }}
                      >
                        {def.category === 'house' && <Home className="h-4 w-4" />}
                        {def.category === 'workshop' && <Wrench className="h-4 w-4" />}
                        {def.category === 'nature' && <Flower2 className="h-4 w-4" />}
                        {def.category === 'decor' && <Lamp className="h-4 w-4" />}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-black text-white">{def.name}</div>
                        <div className="text-[10px] font-bold text-[#A5F3D0]">
                          +{def.townXp} Shahar XP
                        </div>
                      </div>
                    </div>

                    <p className="text-[10px] leading-snug text-[#CBD7E5]/85">{def.desc}</p>

                    <div className="flex flex-wrap gap-1">
                      {def.goldCost > 0 && (
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-bold ${
                            hud.gold >= def.goldCost
                              ? 'bg-[#FFD36B]/20 text-[#FFD36B]'
                              : 'bg-[#F05D6C]/20 text-[#FFB3BC]'
                          }`}
                        >
                          {def.goldCost} oltin
                        </span>
                      )}
                      {(Object.entries(def.materials) as Array<[MaterialId, number]>).map(
                        ([m, q]) => {
                          const have = hud.materials[m] ?? 0;
                          const enough = have >= q;
                          return (
                            <span
                              key={m}
                              className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-bold ${
                                enough
                                  ? 'bg-[#16A878]/20 text-[#A5F3D0]'
                                  : 'bg-[#F05D6C]/20 text-[#FFB3BC]'
                              }`}
                            >
                              {MATERIAL_INFOS[m].name} {have}/{q}
                            </span>
                          );
                        },
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!affordable}
                    onClick={() => onStartPlace(def.id)}
                    data-testid={`start-place-${def.id}`}
                    className={`w-full rounded-xl py-1.5 text-[11px] font-black transition-colors ${
                      affordable
                        ? 'bg-[#FFD36B] text-[#172A45] hover:brightness-105'
                        : 'cursor-not-allowed bg-white/10 text-[#CBD7E5]/45'
                    }`}
                  >
                    Joylashtirish
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Placed Buildings View */}
        {mode === 'built' && (
          <div className="max-h-[50vh] overflow-y-auto pr-1">
            {hud.buildings.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-[#101B3C]/65 py-10 text-center">
                <Home className="h-8 w-8 text-[#CBD7E5]/45" />
                <p className="text-xs font-bold text-[#CBD7E5]">
                  Hali bino qurilmagan. “Qurish” bo‘limidan birinchi uyingizni joylashtiring!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {hud.buildings.map((b) => {
                  const def = BUILDING_MAP[b.type as BuildingId];
                  return (
                    <div
                      key={b.uid}
                      data-testid={`built-item-${b.uid}`}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-white/12 bg-[#101B3C]/78 p-3"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-black text-white">
                          {def?.name ?? b.type}
                        </div>
                        <div className="tabular-nums text-[10px] font-bold text-[#CBD7E5]">
                          Joy: ({Math.round(b.x)}, {Math.round(b.z)}) · +{def?.townXp ?? 0} XP
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDemolish(b.uid)}
                        data-testid={`demolish-${b.uid}`}
                        className="flex shrink-0 items-center gap-1 rounded-xl bg-[#F05D6C]/20 px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#FFB3BC] hover:bg-[#F05D6C]/35"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Olib tashlash
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <p className="text-center text-[10px] font-bold text-[#CBD7E5]/75">
          Qurilish: <span className="text-[#FFD36B]">[G]</span> · Aylantirish:{' '}
          <span className="text-[#FFD36B]">[T]</span> · Olib tashlaganda barcha resurslar qaytariladi
        </p>
      </div>
    </div>
  );
}
