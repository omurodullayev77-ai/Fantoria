import {
  Backpack,
  Briefcase,
  Check,
  Coins,
  Crosshair,
  Hammer,
  Heart,
  Map as MapIcon,
  MessageSquare,
  Pause,
  Pickaxe,
  RotateCw,
  ScrollText,
  Shield,
  Skull,
  Sparkles,
  Sword,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatGameClock, WEATHER_INFOS } from '../game/atmosphereMath';
import { WEAPON_INFOS, WEAPON_ORDER } from '../game/combatMath';
import { LIFE_MAP } from '../game/lifeMath';
import { getQuestProgress, QUEST_MAP, type QuestMetrics } from '../game/questMath';
import { CRYSTAL_BEACONS, SKY_ISLAND_CENTER, WORLD_PLAY_RADIUS } from '../game/worldMath';
import type { HudSnapshot, WeaponId } from '../game/types';
import { CrystalIcon, EnergyIcon, HeartIcon } from './HudIcons';
import { LifeIcon } from './LivesModal';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onOpenPause: () => void;
  onOpenMap: () => void;
  onOpenLives: () => void;
  onOpenInventory: () => void;
  onOpenBuild: () => void;
  onOpenQuests: () => void;
  onRotatePlacement: () => void;
  onConfirmPlacement: () => void;
  onCancelPlacement: () => void;
  onInteract: () => void;
  onSelectWeapon: (weapon: WeaponId) => void;
}

export function GameHud({
  hud,
  muted,
  onToggleMute,
  onOpenPause,
  onOpenMap,
  onOpenLives,
  onOpenInventory,
  onOpenBuild,
  onOpenQuests,
  onRotatePlacement,
  onConfirmPlacement,
  onCancelPlacement,
  onInteract,
  onSelectWeapon,
}: GameHudProps) {
  const activeLifeDef = LIFE_MAP[hud.activeLife];
  const questMetrics: QuestMetrics = {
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
  const trackedQuest = hud.trackedQuestId ? QUEST_MAP[hud.trackedQuestId] : null;
  const trackedProg = trackedQuest ? getQuestProgress(trackedQuest, questMetrics) : 0;
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const enPct = Math.max(0, Math.min(100, (hud.energy / hud.maxEnergy) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100));

  // Minimap coordinate mapping
  const mapSize = 84;
  const mapR = mapSize / 2;
  const scale = (mapR - 6) / WORLD_PLAY_RADIUS;
  const px = mapR + hud.x * scale;
  const py = mapR + hud.z * scale;
  const arrowDeg = ((-hud.yaw * 180) / Math.PI) + 180;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter Bar */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-Left: Hero Status Bars + Zone + Crystal Counter */}
        <div className="flex min-w-0 flex-col gap-2">
          <div className="panel-surface flex min-w-[172px] max-w-[220px] flex-col gap-1.5 rounded-2xl px-3 py-2 sm:min-w-[235px] sm:max-w-none sm:px-3.5 sm:py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="shrink-0 rounded-md bg-[#FFD36B] px-1.5 py-0.5 text-[10px] font-black text-[#172A45]"
                  data-testid="hud-level"
                >
                  Lv.{hud.level}
                </span>
                <span className="truncate font-display text-[10.5px] font-bold tracking-normal text-[#FFD36B] sm:text-sm sm:tracking-wider">
                  {hud.zoneName}
                </span>
              </div>
              <span
                className="tabular-nums hidden shrink-0 text-[11px] font-bold text-[#CBD7E5] sm:inline"
                data-testid="hud-fps"
              >
                {hud.fps} FPS
              </span>
            </div>

            {/* Subtle Desktop Clock & Weather Row */}
            <div className="hidden items-center justify-between text-[10px] font-bold text-[#CBD7E5] sm:flex">
              <span className="tabular-nums" data-testid="hud-clock">
                {formatGameClock(hud.timeOfDay)} · {hud.dayPhaseLabel}
              </span>
              <span style={{ color: WEATHER_INFOS[hud.weather].color }} data-testid="hud-weather">
                {WEATHER_INFOS[hud.weather].label}
              </span>
            </div>

            {/* HP Bar */}
            <div className="flex items-center gap-2">
              <HeartIcon size={16} />
              <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-[#101B3C]/90 ring-1 ring-[#FFFFFF]/15">
                <div
                  className="h-full rounded-full bg-[#E85B6B] transition-all duration-150"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              <span
                className="tabular-nums w-8 text-right text-xs font-extrabold text-white"
                data-testid="hud-hp"
              >
                {hud.hp}
              </span>
            </div>

            {/* Energy / Sprint Bar */}
            <div className="flex items-center gap-2">
              <EnergyIcon size={16} />
              <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-[#101B3C]/90 ring-1 ring-[#FFFFFF]/15">
                <div
                  className="h-full rounded-full bg-[#FFD36B] transition-all duration-100"
                  style={{ width: `${enPct}%` }}
                />
              </div>
              <span
                className="tabular-nums w-8 text-right text-xs font-extrabold text-[#FFD36B]"
                data-testid="hud-energy"
              >
                {hud.energy}
              </span>
            </div>

            {/* Thin XP progress line */}
            <div className="h-1 w-full overflow-hidden rounded-full bg-[#101B3C]/90">
              <div
                className="h-full rounded-full bg-[#65CFFF] transition-all duration-200"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>

          {/* Discovery, NPC & Gold Counters (compact single row on mobile) */}
          <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2">
            <div className="panel-subtle inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-1 sm:px-2.5">
              <CrystalIcon size={15} />
              <span
                className="tabular-nums text-[11px] font-extrabold text-white sm:text-xs"
                data-testid="hud-crystals"
              >
                {hud.discoveredCount}/{hud.totalCrystals}
              </span>
            </div>

            <div className="panel-subtle inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-xl px-2 py-1 sm:px-2.5">
              <MessageSquare className="h-3.5 w-3.5 text-[#FFD36B]" />
              <span
                className="tabular-nums text-[11px] font-extrabold text-white sm:text-xs"
                data-testid="hud-npcs"
              >
                {hud.metNpcCount}/{hud.totalNpcs}
              </span>
            </div>

            <div className="panel-subtle inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-xl px-2 py-1 sm:px-2.5">
              <Coins className="h-3.5 w-3.5 text-[#FFD36B]" />
              <span
                className="tabular-nums text-[11px] font-extrabold text-[#FFD36B] sm:text-xs"
                data-testid="hud-gold"
              >
                {hud.gold}
              </span>
            </div>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenLives();
              }}
              data-testid="hud-active-life"
              className="pointer-events-auto panel-subtle hidden w-fit items-center gap-1 whitespace-nowrap rounded-xl px-2 py-1 transition-colors hover:bg-[#294B70] sm:inline-flex"
              style={{ color: activeLifeDef.color }}
              title="Kasblar (L)"
            >
              <LifeIcon id={hud.activeLife} className="h-3.5 w-3.5" />
              <span className="text-[11px] font-extrabold text-white">
                {activeLifeDef.name} Lv.{hud.activeLifeLevel}
              </span>
            </button>
          </div>

          {/* Compact Desktop Active Quest Tracker */}
          {trackedQuest && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenQuests();
              }}
              data-testid="hud-quest-tracker"
              className="pointer-events-auto panel-subtle hidden w-fit items-center gap-2 rounded-xl px-2.5 py-1 text-left transition-colors hover:bg-[#294B70] sm:flex"
            >
              <ScrollText className="h-3.5 w-3.5 shrink-0" style={{ color: trackedQuest.color }} />
              <span className="max-w-[160px] truncate text-[10.5px] font-extrabold text-white">
                {trackedQuest.title}
              </span>
              <span
                className={`tabular-nums rounded px-1.5 py-0.5 text-[9.5px] font-black ${
                  trackedProg >= trackedQuest.goal
                    ? 'bg-[#FFD36B] text-[#172A45]'
                    : 'bg-[#101B3C]/85 text-[#CBD7E5]'
                }`}
              >
                {trackedProg}/{trackedQuest.goal}
              </span>
            </button>
          )}
        </div>

        {/* Top-Right: Utility Buttons + Interactive Compass Minimap */}
        <div className="flex shrink-0 flex-col items-end gap-2">
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenQuests();
              }}
              aria-label="Topshiriqlar"
              data-testid="btn-open-quests-desktop"
              className="panel-surface relative hidden h-10 w-10 items-center justify-center rounded-xl text-[#E98BD9] transition-transform hover:bg-[#294B70] active:scale-95 sm:flex"
            >
              <ScrollText className="h-5 w-5" />
              {hud.claimableQuestCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#FFD36B] text-[9px] font-black text-[#172A45]">
                  {hud.claimableQuestCount}
                </span>
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenBuild();
              }}
              aria-label="Qurilish"
              data-testid="btn-open-build-desktop"
              className="panel-surface hidden h-10 w-10 items-center justify-center rounded-xl text-[#A5D96B] transition-transform hover:bg-[#294B70] active:scale-95 sm:flex"
            >
              <Hammer className="h-5 w-5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenInventory();
              }}
              aria-label="Sumka va yasash"
              data-testid="btn-open-inventory-desktop"
              className="panel-surface hidden h-10 w-10 items-center justify-center rounded-xl text-[#FFD36B] transition-transform hover:bg-[#294B70] active:scale-95 sm:flex"
            >
              <Backpack className="h-5 w-5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenLives();
              }}
              aria-label="Kasblar"
              data-testid="btn-open-lives"
              className="panel-surface flex h-9 w-9 items-center justify-center rounded-xl text-[#A5D96B] transition-transform hover:bg-[#294B70] active:scale-95 sm:h-10 sm:w-10"
            >
              <Briefcase className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMap();
              }}
              aria-label="Xarita"
              className="panel-surface flex h-9 w-9 items-center justify-center rounded-xl text-[#65CFFF] transition-transform hover:bg-[#294B70] active:scale-95 sm:h-10 sm:w-10"
            >
              <MapIcon className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}
              className="panel-surface flex h-9 w-9 items-center justify-center rounded-xl text-[#FFD36B] transition-transform hover:bg-[#294B70] active:scale-95 sm:h-10 sm:w-10"
            >
              {muted ? <VolumeX className="h-4 w-4 sm:h-5 sm:w-5" /> : <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenPause();
              }}
              aria-label="Menyu va pauza"
              className="panel-surface flex h-9 w-9 items-center justify-center rounded-xl text-[#FFD36B] transition-transform hover:bg-[#294B70] active:scale-95 sm:h-10 sm:w-10"
            >
              <Pause className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </div>

          {/* Clickable Mini compass radar showing all 5 regions */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMap();
            }}
            className="pointer-events-auto panel-surface relative hidden overflow-hidden rounded-full transition-transform hover:scale-105 sm:block"
            style={{ width: mapSize, height: mapSize }}
            aria-label="Mini xaritani ochish"
          >
            <svg width={mapSize} height={mapSize} viewBox={`0 0 ${mapSize} ${mapSize}`}>
              {/* Biome tints */}
              <circle cx={mapR - 54 * scale} cy={mapR - 44 * scale} r={14} fill="#84E3FF" fillOpacity="0.35" />
              <circle cx={mapR + 60 * scale} cy={mapR + 14 * scale} r={15} fill="#E3BC76" fillOpacity="0.4" />
              <circle cx={mapR - 48 * scale} cy={mapR + 50 * scale} r={14} fill="#985CEB" fillOpacity="0.35" />
              <circle cx={mapR + SKY_ISLAND_CENTER.x * scale} cy={mapR + SKY_ISLAND_CENTER.z * scale} r={6} fill="#53BC4A" stroke="#985CEB" strokeWidth="1" />
              {/* River band */}
              <path
                d={`M ${mapR - 36 * scale} ${mapR - 4.5 * scale} Q ${mapR - 12 * scale} ${mapR - 9 * scale} ${mapR} ${mapR - 4.5 * scale} T ${mapR + 34 * scale} ${mapR - 4.5 * scale}`}
                fill="none"
                stroke="#28C9C1"
                strokeWidth="3.2"
                strokeOpacity="0.85"
              />
              {/* Crystal beacon dots */}
              {CRYSTAL_BEACONS.map((b) => (
                <circle
                  key={b.id}
                  cx={mapR + b.x * scale}
                  cy={mapR + b.z * scale}
                  r={hud.discoveredCrystalIds.includes(b.id) ? 2.4 : 2.1}
                  fill={hud.discoveredCrystalIds.includes(b.id) ? '#FFD36B' : b.color}
                  stroke="#172A45"
                  strokeWidth="0.8"
                />
              ))}
              {/* Player directional arrow */}
              <g transform={`translate(${px}, ${py}) rotate(${arrowDeg})`}>
                <polygon points="0,-5.5 4,4.5 0,2.2 -4,4.5" fill="#FFD36B" stroke="#172A45" strokeWidth="1" />
              </g>
            </svg>
            <span className="pointer-events-none absolute top-0.5 left-1/2 -translate-x-1/2 text-[9px] font-black text-[#FFD36B]">
              N
            </span>
          </button>
        </div>
      </div>

      {/* Compact Top-Right Mobile Weapon Switcher */}
      <div className="pointer-events-auto fixed top-16 right-3 z-20 flex flex-col gap-1.5 sm:hidden">
        {WEAPON_ORDER.map((wId) => {
          const active = hud.weapon === wId;
          const info = WEAPON_INFOS[wId];
          return (
            <button
              key={wId}
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onSelectWeapon(wId);
              }}
              aria-label={info.name}
              className={`panel-surface flex h-9 w-9 items-center justify-center rounded-xl transition-transform active:scale-95 ${
                active ? 'ring-2 ring-[#FFD36B] bg-[#294B70]' : 'opacity-78'
              }`}
              style={{ color: info.color }}
            >
              {wId === 'sword' && <Sword className="h-4 w-4" />}
              {wId === 'bow' && <Crosshair className="h-4 w-4" />}
              {wId === 'staff' && <Sparkles className="h-4 w-4" />}
            </button>
          );
        })}
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenInventory();
          }}
          aria-label="Sumka va yasash"
          data-testid="btn-open-inventory-mobile"
          className="panel-surface mt-1 flex h-9 w-9 items-center justify-center rounded-xl text-[#FFD36B] transition-transform active:scale-95"
        >
          <Backpack className="h-4 w-4" />
        </button>
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenBuild();
          }}
          aria-label="Qurilish"
          data-testid="btn-open-build-mobile"
          className="panel-surface flex h-9 w-9 items-center justify-center rounded-xl text-[#A5D96B] transition-transform active:scale-95"
        >
          <Hammer className="h-4 w-4" />
        </button>
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenQuests();
          }}
          aria-label="Topshiriqlar"
          data-testid="btn-open-quests-mobile"
          className="panel-surface relative flex h-9 w-9 items-center justify-center rounded-xl text-[#E98BD9] transition-transform active:scale-95"
        >
          <ScrollText className="h-4 w-4" />
          {hud.claimableQuestCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#FFD36B] text-[9px] font-black text-[#172A45]">
              {hud.claimableQuestCount}
            </span>
          )}
        </button>
      </div>

      {/* Boss HP Bar (shown only when engaged with a boss) */}
      {hud.activeBoss && (
        <div
          className="pointer-events-none fixed top-28 left-1/2 z-20 w-[260px] -translate-x-1/2 sm:top-16 sm:w-[340px]"
          data-testid="boss-hp-bar"
        >
          <div className="panel-surface flex flex-col gap-1 rounded-2xl px-3.5 py-2">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-display text-xs font-bold tracking-wide text-[#FFD36B]">
                <Skull className="h-3.5 w-3.5 text-[#FF5B6E]" />
                {hud.activeBoss.name}
              </span>
              <span className="tabular-nums text-[11px] font-extrabold text-white">
                {hud.activeBoss.hp}/{hud.activeBoss.maxHp}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#101B3C]/90 ring-1 ring-[#FF5B6E]/40">
              <div
                className="h-full rounded-full transition-all duration-150"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.activeBoss.hp / hud.activeBoss.maxHp) * 100))}%`,
                  backgroundColor: hud.activeBoss.color,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Top-Center Transient Toast on portrait, bottom-center above weapon bar on landscape/desktop */}
      {hud.toastText && (
        <div className="pointer-events-none fixed top-44 left-1/2 z-20 -translate-x-1/2 sm:top-auto sm:bottom-[86px]">
          <div
            className="panel-surface whitespace-nowrap rounded-full px-4 py-1.5 text-center text-xs font-extrabold text-[#FFD36B] sm:text-sm"
            role="status"
          >
            {hud.toastText}
          </div>
        </div>
      )}

      {/* Bottom Context Prompt, Placement Bar, Desktop Weapon Bar & Quiet Control Hint */}
      <div className="mb-36 flex flex-col items-center gap-2 sm:mb-2">
        {hud.placingBuilding ? (
          <div
            className="pointer-events-auto panel-surface flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#FFD36B]/50 px-3.5 py-2"
            data-testid="placement-bar"
          >
            <div className="flex flex-col pr-1">
              <span className="text-xs font-black text-[#FFD36B]">
                {hud.placingBuilding.name} ({hud.placingBuilding.rotDeg}°)
              </span>
              <span
                className={`text-[10px] font-bold ${
                  hud.placingBuilding.valid ? 'text-[#A5F3D0]' : 'text-[#FFB3BC]'
                }`}
              >
                {hud.placingBuilding.valid
                  ? 'Joy mos — joylashtirish mumkin!'
                  : hud.placingBuilding.reason ?? 'Joy band'}
              </span>
            </div>
            <button
              type="button"
              onClick={onRotatePlacement}
              data-testid="btn-rotate-placement"
              className="flex items-center gap-1 rounded-xl bg-[#294B70] px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#355f8d]"
            >
              <RotateCw className="h-3.5 w-3.5 text-[#65CFFF]" />
              [T] Aylantir
            </button>
            <button
              type="button"
              disabled={!hud.placingBuilding.valid}
              onClick={onConfirmPlacement}
              data-testid="btn-confirm-placement"
              className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-black ${
                hud.placingBuilding.valid
                  ? 'bg-[#16A878] text-white hover:brightness-105'
                  : 'cursor-not-allowed bg-white/10 text-[#CBD7E5]/45'
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              [F] Qurish
            </button>
            <button
              type="button"
              onClick={onCancelPlacement}
              data-testid="btn-cancel-placement"
              className="flex items-center gap-1 rounded-xl bg-[#F05D6C]/25 px-2.5 py-1.5 text-[11px] font-extrabold text-[#FFB3BC] hover:bg-[#F05D6C]/40"
            >
              <X className="h-3.5 w-3.5" />
              Bekor
            </button>
          </div>
        ) : (
          !hud.activeDialogue &&
          hud.nearbyInteract && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onInteract();
              }}
              data-testid="hud-interact-prompt"
              className={`pointer-events-auto panel-surface flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold transition-transform hover:bg-[#294B70] active:scale-95 ${
                hud.nearbyInteract.kind === 'npc'
                  ? 'text-[#FFD36B]'
                  : hud.nearbyInteract.kind === 'pet'
                    ? 'text-[#E98BD9]'
                    : hud.nearbyInteract.kind === 'gather'
                      ? 'text-[#A5D96B]'
                      : 'text-[#65CFFF]'
              }`}
            >
              {hud.nearbyInteract.kind === 'crystal' && <CrystalIcon size={16} />}
              {hud.nearbyInteract.kind === 'npc' && <MessageSquare className="h-4 w-4" />}
              {hud.nearbyInteract.kind === 'pet' && <Heart className="h-4 w-4 fill-[#E98BD9]" />}
              {hud.nearbyInteract.kind === 'gather' && <Pickaxe className="h-4 w-4" />}
              <span className="text-white">[F] {hud.nearbyInteract.label}</span>
            </button>
          )
        )}

        {/* Desktop Compact Weapon Switcher */}
        <div className="pointer-events-auto hidden items-center gap-1.5 sm:flex">
          {WEAPON_ORDER.map((wId) => {
            const info = WEAPON_INFOS[wId];
            const active = hud.weapon === wId;
            return (
              <button
                key={wId}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectWeapon(wId);
                }}
                data-testid={`weapon-${wId}`}
                className={`panel-surface flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold transition-transform active:scale-95 ${
                  active ? 'ring-2 ring-[#FFD36B] bg-[#294B70] text-white' : 'text-[#CBD7E5] opacity-80 hover:opacity-100'
                }`}
              >
                <span className="text-[10px] font-black text-[#FFD36B]">{info.hotkey}</span>
                <span style={{ color: info.color }}>
                  {wId === 'sword' && <Sword className="h-3.5 w-3.5" />}
                  {wId === 'bow' && <Crosshair className="h-3.5 w-3.5" />}
                  {wId === 'staff' && <Sparkles className="h-3.5 w-3.5" />}
                </span>
                <span>{info.shortName}</span>
              </button>
            );
          })}
          <span className="panel-subtle ml-1 flex items-center gap-1 rounded-xl px-2 py-1.5 text-[10px] font-bold text-[#CBD7E5]">
            <Shield className="h-3 w-3 text-[#FFD36B]" />
            [K] Dodge
          </span>
        </div>

        {/* Quiet flat desktop control hint */}
        <div
          className="hud-text-shadow hidden text-[11px] font-bold tracking-wide text-[#F4FBFF]/92 sm:block"
          data-testid="hud-coords"
        >
          WASD Yurish · J Hujum · K Dodge · 1-3 Qurol · L Kasb · I Sumka · G Qurish · U Quest · V Ob-havo · N Xarita
          <span className="ml-3 tabular-nums text-[#FFD36B]">
            ({Math.round(hud.x)}, {Math.round(hud.z)})
          </span>
        </div>
      </div>
    </div>
  );
}
