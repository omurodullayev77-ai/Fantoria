import { useState } from 'react';
import {
  Backpack,
  Coins,
  FlaskConical,
  Hammer,
  Palette,
  Shield,
  Sparkles,
  Sword,
  X,
} from 'lucide-react';
import {
  canCraftInventoryRecipe,
  CRAFTING_RECIPES,
  getHighQualityChancePercent,
  RARITY_INFOS,
  RECIPE_MAP,
  type ItemCategory,
} from '../game/inventoryMath';
import {
  LIFE_MAP,
  MATERIAL_INFOS,
  MATERIAL_ORDER,
} from '../game/lifeMath';
import type { HudSnapshot, InventoryItemSnapshot, MaterialId } from '../game/types';

interface InventoryModalProps {
  hud: HudSnapshot;
  lastCrafted: InventoryItemSnapshot | null;
  onCraftRecipe: (recipeId: string) => void;
  onEquipItem: (uid: string) => void;
  onUseItem: (uid: string) => void;
  onSellItem: (uid: string) => void;
  onClose: () => void;
}

export function InventoryModal({
  hud,
  lastCrafted,
  onCraftRecipe,
  onEquipItem,
  onUseItem,
  onSellItem,
  onClose,
}: InventoryModalProps) {
  const [mode, setMode] = useState<'craft' | 'bag'>('craft');
  const [cat, setCat] = useState<'all' | ItemCategory>('all');

  const filteredRecipes =
    cat === 'all' ? CRAFTING_RECIPES : CRAFTING_RECIPES.filter((r) => r.category === cat);

  const tabs: Array<{ id: 'all' | ItemCategory; label: string }> = [
    { id: 'all', label: 'Barchasi' },
    { id: 'weapon', label: 'Qurol' },
    { id: 'armor', label: 'Zirh' },
    { id: 'consumable', label: 'Taom / Eliksir' },
    { id: 'decor', label: 'San’at' },
  ];

  const totalBagCount = hud.inventory.reduce((acc, i) => acc + i.count, 0);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#101B3C]/72 p-3 sm:p-5">
      <div
        className="panel-surface flex max-h-[92vh] w-full max-w-4xl flex-col gap-3 overflow-hidden rounded-3xl p-4 sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-label="Sumka va Yasash"
        data-testid="inventory-modal"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/12 pb-2.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#FFD36B] sm:text-xl">
                Sumka va Yasash
              </h2>
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#101B3C]/85 px-2 py-0.5 text-[10px] font-black text-[#FFD36B]">
                <Coins className="h-3 w-3" /> {hud.gold} oltin
              </span>
              {hud.equippedDmgBonus > 0 && (
                <span className="rounded-lg bg-[#101B3C]/85 px-2 py-0.5 text-[10px] font-black text-[#65CFFF]">
                  +{hud.equippedDmgBonus} DMG
                </span>
              )}
              {hud.equippedHpBonus > 0 && (
                <span className="rounded-lg bg-[#101B3C]/85 px-2 py-0.5 text-[10px] font-black text-[#A5D96B]">
                  +{hud.equippedHpBonus} HP
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] font-bold text-[#CBD7E5]">
              Kasb darajasi yuqori bo‘lsa <span className="text-[#65CFFF]">Noyob</span>,{' '}
              <span className="text-[#985CEB]">Epik</span> va{' '}
              <span className="text-[#FFD36B]">Afsonaviy</span> buyum tushish ehtimoli oshadi!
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

        {/* Last Crafted Banner */}
        {lastCrafted && (
          <div
            className="flex items-center justify-between gap-2 rounded-2xl border px-3 py-1.5 text-xs font-extrabold"
            style={{
              borderColor: RARITY_INFOS[lastCrafted.rarity].color,
              backgroundColor: 'rgba(16,27,60,0.88)',
              color: RARITY_INFOS[lastCrafted.rarity].color,
            }}
            data-testid="last-crafted-banner"
          >
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4" />
              Yaratildi: {RARITY_INFOS[lastCrafted.rarity].label}{' '}
              {RECIPE_MAP[lastCrafted.recipeId]?.name ?? lastCrafted.recipeId}
            </span>
            <span className="text-[11px] text-white">
              {lastCrafted.bonusDmg > 0 ? `+${lastCrafted.bonusDmg} DMG` : ''}
              {lastCrafted.bonusHp > 0 ? `+${lastCrafted.bonusHp} HP` : ''}
              {lastCrafted.bonusDmg === 0 && lastCrafted.bonusHp === 0
                ? `${lastCrafted.sellValue} oltin`
                : ''}
            </span>
          </div>
        )}

        {/* Mode Tabs + Materials Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMode('craft')}
              data-testid="tab-craft"
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition-colors ${
                mode === 'craft'
                  ? 'bg-[#FFD36B] text-[#172A45]'
                  : 'bg-[#294B70]/75 text-white hover:bg-[#294B70]'
              }`}
            >
              <Hammer className="h-3.5 w-3.5" />
              Yasash ({CRAFTING_RECIPES.length})
            </button>
            <button
              type="button"
              onClick={() => setMode('bag')}
              data-testid="tab-bag"
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition-colors ${
                mode === 'bag'
                  ? 'bg-[#FFD36B] text-[#172A45]'
                  : 'bg-[#294B70]/75 text-white hover:bg-[#294B70]'
              }`}
            >
              <Backpack className="h-3.5 w-3.5" />
              Sumka ({totalBagCount})
            </button>
          </div>

          {mode === 'craft' && (
            <div className="flex flex-wrap gap-1">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCat(t.id)}
                  className={`rounded-lg px-2.5 py-1 text-[10.5px] font-extrabold transition-colors ${
                    cat === t.id
                      ? 'bg-[#65CFFF] text-[#172A45]'
                      : 'bg-[#101B3C]/75 text-[#CBD7E5] hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Compact Single-Row Material Strip */}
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

        {/* Crafting Recipes View */}
        {mode === 'craft' && (
          <div className="grid max-h-[50vh] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {filteredRecipes.map((r) => {
              const lifeDef = LIFE_MAP[r.lifeId];
              const lifeLv = hud.lifeProgress[r.lifeId].level;
              const chance = getHighQualityChancePercent(lifeLv);
              const canCraft = canCraftInventoryRecipe(hud.materials, r.id);
              return (
                <div
                  key={r.id}
                  data-testid={`recipe-${r.id}`}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-white/12 bg-[#101B3C]/75 p-3"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#172A45]"
                          style={{ color: lifeDef.color }}
                        >
                          {r.category === 'weapon' && <Sword className="h-4 w-4" />}
                          {r.category === 'armor' && <Shield className="h-4 w-4" />}
                          {r.category === 'consumable' && <FlaskConical className="h-4 w-4" />}
                          {r.category === 'decor' && <Palette className="h-4 w-4" />}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-black text-white">{r.name}</div>
                          <div className="text-[10px] font-bold" style={{ color: lifeDef.color }}>
                            {lifeDef.name} Lv.{lifeLv} · Sifat {chance}%
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="text-[10px] leading-snug text-[#CBD7E5]/85">{r.desc}</p>

                    <div className="flex flex-wrap gap-1">
                      {(Object.entries(r.cost) as Array<[MaterialId, number]>).map(([m, q]) => {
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
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canCraft}
                    onClick={() => onCraftRecipe(r.id)}
                    data-testid={`craft-recipe-${r.id}`}
                    className={`w-full rounded-xl py-1.5 text-[11px] font-black transition-colors ${
                      canCraft
                        ? 'bg-[#FFD36B] text-[#172A45] hover:brightness-105'
                        : 'cursor-not-allowed bg-white/10 text-[#CBD7E5]/45'
                    }`}
                  >
                    Yasash
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Inventory Bag View */}
        {mode === 'bag' && (
          <div className="max-h-[50vh] overflow-y-auto pr-1">
            {hud.inventory.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-[#101B3C]/65 py-10 text-center">
                <Backpack className="h-8 w-8 text-[#CBD7E5]/45" />
                <p className="text-xs font-bold text-[#CBD7E5]">Sumka hozircha bo‘sh. “Yasash” bo‘limidan buyum yarating!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {hud.inventory.map((item) => {
                  const recipe = RECIPE_MAP[item.recipeId];
                  const rInfo = RARITY_INFOS[item.rarity];
                  const isEquipped =
                    hud.equippedWeaponUid === item.uid || hud.equippedArmorUid === item.uid;
                  const isEquip = recipe?.category === 'weapon' || recipe?.category === 'armor';
                  const isConsumable = recipe?.category === 'consumable';

                  return (
                    <div
                      key={item.uid}
                      data-testid={`bag-item-${item.uid}`}
                      className="flex flex-col justify-between gap-2 rounded-2xl border p-3"
                      style={{
                        borderColor: isEquipped ? '#FFD36B' : `${rInfo.color}66`,
                        backgroundColor: isEquipped ? 'rgba(41,75,112,0.88)' : 'rgba(16,27,60,0.78)',
                      }}
                    >
                      <div className="flex flex-col gap-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-black text-white">
                                {recipe?.name ?? item.recipeId}
                              </span>
                              {item.count > 1 && (
                                <span className="tabular-nums rounded bg-[#101B3C] px-1.5 py-0.5 text-[9.5px] font-black text-white">
                                  ×{item.count}
                                </span>
                              )}
                            </div>
                            <span
                              className="text-[10px] font-black uppercase tracking-wide"
                              style={{ color: rInfo.color }}
                            >
                              {rInfo.label}
                            </span>
                          </div>
                          {isEquipped && (
                            <span className="shrink-0 rounded bg-[#16A878] px-1.5 py-0.5 text-[8.5px] font-black uppercase text-white">
                              Kiyilgan
                            </span>
                          )}
                        </div>

                        <div className="text-[10.5px] font-bold text-[#CBD7E5]">
                          {item.bonusDmg > 0 && <span className="text-[#65CFFF]">+{item.bonusDmg} DMG · </span>}
                          {item.bonusHp > 0 && <span className="text-[#A5D96B]">+{item.bonusHp} HP · </span>}
                          {isConsumable && recipe?.healHp && (
                            <span className="text-[#F5B041]">
                              +{Math.round(recipe.healHp * rInfo.statMult)} HP ·{' '}
                            </span>
                          )}
                          <span className="text-[#FFD36B]">{item.sellValue} oltin</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {isEquip && (
                          <button
                            type="button"
                            onClick={() => onEquipItem(item.uid)}
                            className={`flex-1 rounded-xl py-1.5 text-[10.5px] font-black ${
                              isEquipped
                                ? 'bg-[#16A878] text-white'
                                : 'bg-[#65CFFF] text-[#172A45] hover:brightness-105'
                            }`}
                          >
                            {isEquipped ? 'Yechish' : 'Kiyish'}
                          </button>
                        )}
                        {isConsumable && (
                          <button
                            type="button"
                            onClick={() => onUseItem(item.uid)}
                            className="flex-1 rounded-xl bg-[#A5D96B] py-1.5 text-[10.5px] font-black text-[#172A45] hover:brightness-105"
                          >
                            Ishlatish
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSellItem(item.uid)}
                          className="rounded-xl bg-[#294B70] px-2.5 py-1.5 text-[10.5px] font-extrabold text-[#FFD36B] hover:bg-[#355f8d]"
                        >
                          Sotish
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <p className="text-center text-[10px] font-bold text-[#CBD7E5]/75">
          Sumka va yasash oynasi: <span className="text-[#FFD36B]">[I]</span> · Kasblar:{' '}
          <span className="text-[#FFD36B]">[L]</span> · Xarita: <span className="text-[#FFD36B]">[N]</span>
        </p>
      </div>
    </div>
  );
}
