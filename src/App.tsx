/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { BuildModal } from './components/BuildModal';
import { DialogueModal } from './components/DialogueModal';
import { GameHud } from './components/GameHud';
import { InventoryModal } from './components/InventoryModal';
import { LivesModal } from './components/LivesModal';
import {
  CharacterModal,
  PauseModal,
  SettingsModal,
  TitleOverlay,
} from './components/Modals';
import { QuestModal } from './components/QuestModal';
import { TouchControls } from './components/TouchControls';
import { WorldMapModal } from './components/WorldMapModal';
import { FantoriaEngine } from './game/engine';
import type { BuildingId } from './game/buildingMath';
import { createStarterInventory } from './game/inventoryMath';
import { createDefaultLifeProgress, createDefaultMaterials } from './game/lifeMath';
import {
  DEFAULT_APPEARANCE,
  DEFAULT_SETTINGS,
  type GameScreen,
  type GameSettings,
  type HeroAppearance,
  type HudSnapshot,
  type InventoryItemSnapshot,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  screen: 'title',
  x: 0,
  y: 0.35,
  z: 10.5,
  yaw: Math.PI,
  camYaw: Math.PI,
  speed: 0,
  hp: 100,
  maxHp: 100,
  energy: 100,
  maxEnergy: 100,
  isGrounded: true,
  isSprinting: false,
  isInWater: false,
  surface: 'grass',
  biomeId: 'greenhaven',
  zoneName: 'Greenhaven Vodiysi',
  fps: 60,
  discoveredCount: 0,
  totalCrystals: 10,
  discoveredCrystalIds: [],
  metNpcCount: 0,
  totalNpcs: 6,
  nearbyCrystalLabel: null,
  nearbyInteract: null,
  activeDialogue: null,
  level: 1,
  xp: 0,
  xpToNext: 60,
  gold: 0,
  weapon: 'sword',
  isDodging: false,
  activeBoss: null,
  defeatedBossCount: 0,
  totalBosses: 2,
  activeLife: 'paladin',
  activeLifeLevel: 1,
  lifeProgress: createDefaultLifeProgress(),
  materials: createDefaultMaterials(),
  completedLifeQuests: 0,
  inventory: createStarterInventory(),
  equippedWeaponUid: null,
  equippedArmorUid: null,
  equippedDmgBonus: 0,
  equippedHpBonus: 0,
  buildings: [],
  townLevel: 1,
  townXp: 0,
  townNextXp: 50,
  townHpBonus: 0,
  placingBuilding: null,
  claimedQuests: [],
  trackedQuestId: 'story_1',
  claimableQuestCount: 0,
  defeatedEnemies: 0,
  gatheredCount: 0,
  craftedCount: 0,
  timeOfDay: 10.0,
  weather: 'clear',
  dayPhaseLabel: 'Kunduz',
  lastSavedAt: null,
  hasSave: false,
  toastText: null,
};

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia?.('(pointer: coarse)').matches
  );
}

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<FantoriaEngine | null>(null);
  const returnScreenRef = useRef<GameScreen>('title');

  const [screen, setScreen] = useState<GameScreen>('title');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [appearance, setAppearance] = useState<HeroAppearance>(DEFAULT_APPEARANCE);
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [lastCrafted, setLastCrafted] = useState<InventoryItemSnapshot | null>(null);
  const [isTouchViewport, setIsTouchViewport] = useState(false);

  useEffect(() => {
    setIsTouchViewport(detectTouchDevice() || window.innerWidth < 768);
    const onResize = () => setIsTouchViewport(detectTouchDevice() || window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new FantoriaEngine(el, {
      onHudUpdate: (snap) => setHud(snap),
      onScreenChange: (next) => setScreen(next),
      onAppearanceChange: (next) => setAppearance(next),
      onSettingsChange: (next) => setSettings(next),
    });
    engineRef.current = engine;

    // Support ?autostart=1 for direct gameplay entry
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startGame(false, true);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const openSubModal = (target: 'character' | 'settings', from: GameScreen) => {
    returnScreenRef.current = from;
    engineRef.current?.setScreen(target);
  };

  const closeSubModal = () => {
    engineRef.current?.setScreen(returnScreenRef.current);
  };

  const showTouch = settings.showTouchControls || isTouchViewport;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#73D6F5]">
      {/* Isolated WebGL canvas mount (never re-rendered on React HUD state updates) */}
      <div ref={mountRef} className="fixed inset-0 h-full w-full" />

      {/* Title Screen */}
      {screen === 'title' && (
        <TitleOverlay
          hasSave={hud.hasSave}
          onStart={(resetNew) => engineRef.current?.startGame(resetNew)}
          onOpenCharacter={() => openSubModal('character', 'title')}
          onOpenSettings={() => openSubModal('settings', 'title')}
        />
      )}

      {/* Active Gameplay HUD */}
      {screen === 'playing' && (
        <>
          <GameHud
            hud={hud}
            muted={settings.muted}
            onToggleMute={() =>
              engineRef.current?.updateSettings({ ...settings, muted: !settings.muted })
            }
            onOpenPause={() => engineRef.current?.setScreen('paused')}
            onOpenMap={() => engineRef.current?.setScreen('map')}
            onOpenLives={() => engineRef.current?.setScreen('lives')}
            onOpenInventory={() => {
              setLastCrafted(null);
              engineRef.current?.setScreen('inventory');
            }}
            onOpenBuild={() => engineRef.current?.setScreen('build')}
            onOpenQuests={() => engineRef.current?.setScreen('quests')}
            onRotatePlacement={() => engineRef.current?.rotatePlacement()}
            onConfirmPlacement={() => engineRef.current?.confirmPlacement()}
            onCancelPlacement={() => engineRef.current?.cancelPlacement()}
            onInteract={() => engineRef.current?.triggerInteract()}
            onSelectWeapon={(w) => engineRef.current?.setWeapon(w)}
          />
          {showTouch && !hud.activeDialogue && engineRef.current && (
            <TouchControls
              input={engineRef.current.input}
              nearbyInteract={hud.nearbyInteract}
              onInteract={() => engineRef.current?.triggerInteract()}
              onAttack={() => engineRef.current?.triggerAttack()}
              onDodge={() => engineRef.current?.triggerDodge()}
            />
          )}
          {hud.activeDialogue && (
            <DialogueModal
              dialogue={hud.activeDialogue}
              onAdvance={() => engineRef.current?.advanceDialogue()}
              onClose={() => engineRef.current?.closeDialogue()}
            />
          )}
        </>
      )}

      {/* Interactive 5-Biome Open World Map */}
      {screen === 'map' && (
        <WorldMapModal
          hud={hud}
          onFastTravel={(x, z, biome, label, yaw) =>
            engineRef.current?.fastTravelTo(x, z, biome, label, yaw)
          }
          onClose={() => engineRef.current?.setScreen('playing')}
        />
      )}

      {/* Stage 5: 14-Profession Life System Modal */}
      {screen === 'lives' && (
        <LivesModal
          hud={hud}
          onSelectLife={(lifeId) => engineRef.current?.setActiveLife(lifeId)}
          onCraft={(lifeId) => engineRef.current?.craftLifeItem(lifeId)}
          onClose={() => engineRef.current?.setScreen('playing')}
        />
      )}

      {/* Stage 6: Inventory & Crafting Modal */}
      {screen === 'inventory' && (
        <InventoryModal
          hud={hud}
          lastCrafted={lastCrafted}
          onCraftRecipe={(recipeId) => {
            const created = engineRef.current?.craftRecipe(recipeId) ?? null;
            if (created) setLastCrafted(created);
          }}
          onEquipItem={(uid) => engineRef.current?.toggleEquipItem(uid)}
          onUseItem={(uid) => engineRef.current?.useBagItem(uid)}
          onSellItem={(uid) => engineRef.current?.sellBagItem(uid)}
          onClose={() => engineRef.current?.setScreen('playing')}
        />
      )}

      {/* Stage 7: Town Building & Development Modal */}
      {screen === 'build' && (
        <BuildModal
          hud={hud}
          onStartPlace={(type: BuildingId) => engineRef.current?.startBuildingPlacement(type)}
          onDemolish={(uid) => engineRef.current?.demolishBuilding(uid)}
          onClose={() => engineRef.current?.setScreen('playing')}
        />
      )}

      {/* Stage 8: Quest & Story Modal */}
      {screen === 'quests' && (
        <QuestModal
          hud={hud}
          onClaim={(questId) => engineRef.current?.claimQuest(questId)}
          onTrack={(questId) => engineRef.current?.setTrackedQuest(questId)}
          onClose={() => engineRef.current?.setScreen('playing')}
        />
      )}

      {/* Character Customization Panel */}
      {screen === 'character' && (
        <CharacterModal
          appearance={appearance}
          onChange={(next) => engineRef.current?.updateAppearance(next)}
          onClose={closeSubModal}
        />
      )}

      {/* Settings Modal */}
      {screen === 'settings' && (
        <SettingsModal
          settings={settings}
          timeOfDay={hud.timeOfDay}
          weather={hud.weather}
          onChange={(next) => engineRef.current?.updateSettings(next)}
          onSetTimeOfDay={(hours) => engineRef.current?.setTimeOfDay(hours)}
          onSetWeather={(w) => engineRef.current?.setWeather(w)}
          onResetSave={() => engineRef.current?.resetProgress()}
          onClose={closeSubModal}
        />
      )}

      {/* Pause Modal */}
      {screen === 'paused' && (
        <PauseModal
          hud={hud}
          onResume={() => engineRef.current?.setScreen('playing')}
          onOpenLives={() => engineRef.current?.setScreen('lives')}
          onOpenInventory={() => {
            setLastCrafted(null);
            engineRef.current?.setScreen('inventory');
          }}
          onOpenBuild={() => engineRef.current?.setScreen('build')}
          onOpenQuests={() => engineRef.current?.setScreen('quests')}
          onOpenCharacter={() => openSubModal('character', 'paused')}
          onOpenSettings={() => openSubModal('settings', 'paused')}
          onReturnTitle={() => engineRef.current?.setScreen('title')}
        />
      )}
    </div>
  );
}
