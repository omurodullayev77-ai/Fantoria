import {
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Settings,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DAY_PHASE_PRESETS,
  formatGameClock,
  getDayPhase,
  WEATHER_INFOS,
  WEATHER_ORDER,
  type WeatherId,
} from '../game/atmosphereMath';
import {
  EYE_COLORS,
  HAIR_COLORS,
  ROADMAP_STAGES,
  SKIN_COLORS,
  TUNIC_COLORS,
  type FpsLimit,
  type GameSettings,
  type GraphicsQuality,
  type HairStyle,
  type HeroAppearance,
  type HudSnapshot,
} from '../game/types';
import { FantoriaCrest } from './HudIcons';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleOverlayProps {
  hasSave: boolean;
  onStart: (resetNew: boolean) => void;
  onOpenCharacter: () => void;
  onOpenSettings: () => void;
}

export function TitleOverlay({
  hasSave,
  onStart,
  onOpenCharacter,
  onOpenSettings,
}: TitleOverlayProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-10">
      {/* Upper-left negative space framing leaving live 3D shrine & bridge open on right */}
      <div className="flex max-w-md flex-col items-start gap-5 pt-2 sm:pt-4">
        <FantoriaCrest className="h-auto w-[280px] drop-shadow-[0_6px_22px_rgba(16,27,60,0.45)] sm:w-[370px]" />

        <div className="pointer-events-auto flex w-full max-w-[290px] flex-col gap-2.5 pl-1">
          <button
            type="button"
            data-start="true"
            onClick={() => onStart(false)}
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-[#FFF2B2] bg-[#FFD36B] px-6 py-3.5 text-base font-black tracking-wider text-[#172A45] shadow-[0_8px_24px_rgba(23,42,69,0.5)] transition-transform hover:brightness-105 active:scale-[0.98]"
          >
            <Play className="h-5 w-5 fill-[#172A45]" />
            <span>{hasSave ? 'DAVOM ETISH' : 'O‘YINNI BOSHLASH'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenCharacter}
              className="panel-surface flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-extrabold tracking-wide text-white transition-colors hover:bg-[#294B70] active:scale-[0.98]"
            >
              <User className="h-4 w-4 text-[#FFD36B]" />
              <span>QAHRAMON</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="panel-surface flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-extrabold tracking-wide text-white transition-colors hover:bg-[#294B70] active:scale-[0.98]"
            >
              <Settings className="h-4 w-4 text-[#FFD36B]" />
              <span>SOZLAMALAR</span>
            </button>
          </div>

          {hasSave && (
            <button
              type="button"
              onClick={() => onStart(true)}
              className="hud-text-shadow mt-0.5 flex w-fit items-center gap-1.5 px-1 text-xs font-extrabold text-[#F4FBFF]/90 transition-colors hover:text-[#FFD36B]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Yangi o‘yin boshlash</span>
            </button>
          )}
        </div>
      </div>

      {/* Flat borderless bottom control hint line */}
      <div className="hud-text-shadow text-center text-xs font-bold tracking-wide text-[#F4FBFF] sm:text-left">
        WASD / Joystick Yurish · Shift Yugurish · Space Sakrash · Sichqoncha Kamera · Esc Menyu
      </div>
    </div>
  );
}

interface CharacterModalProps {
  appearance: HeroAppearance;
  onChange: (next: HeroAppearance) => void;
  onClose: () => void;
}

const HAIR_STYLE_LABELS: Array<{ id: HairStyle; label: string }> = [
  { id: 0, label: 'Sarguzasht' },
  { id: 1, label: 'Uzun bog‘langan' },
  { id: 2, label: 'Lenta bilan' },
];

export function CharacterModal({ appearance, onChange, onClose }: CharacterModalProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-end p-3 sm:p-6">
      <div
        className="panel-surface pointer-events-auto flex max-h-[92vh] w-full max-w-[330px] flex-col gap-3.5 overflow-y-auto rounded-3xl p-5"
        role="dialog"
        aria-modal="true"
        aria-label="Qahramon ko‘rinishi"
      >
        <div className="flex items-center justify-between border-b border-white/12 pb-2.5">
          <h2 className="font-display text-lg font-bold text-[#FFD36B]">Qahramon</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#294B70] text-white hover:bg-[#355f8d]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Gender */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#CBD7E5]">
            Jinsi
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(['male', 'female'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => onChange({ ...appearance, gender: g })}
                className={`rounded-xl border px-3 py-2 text-xs font-extrabold transition-colors ${
                  appearance.gender === g
                    ? 'border-[#FFD36B] bg-[#FFD36B] text-[#172A45]'
                    : 'border-white/15 bg-[#294B70]/70 text-white hover:bg-[#294B70]'
                }`}
              >
                {g === 'male' ? 'Erkak' : 'Ayol'}
              </button>
            ))}
          </div>
        </div>

        {/* Hair Style */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#CBD7E5]">
            Soch turmagi
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {HAIR_STYLE_LABELS.map((hs) => (
              <button
                key={hs.id}
                type="button"
                onClick={() => onChange({ ...appearance, hairStyle: hs.id })}
                className={`rounded-xl border px-2 py-2 text-[11px] font-extrabold leading-tight ${
                  appearance.hairStyle === hs.id
                    ? 'border-[#FFD36B] bg-[#FFD36B] text-[#172A45]'
                    : 'border-white/15 bg-[#294B70]/70 text-white hover:bg-[#294B70]'
                }`}
              >
                {hs.label}
              </button>
            ))}
          </div>
        </div>

        {/* Hair Color */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#CBD7E5]">
            Soch rangi
          </span>
          <div className="flex flex-wrap gap-2">
            {HAIR_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-label={`Soch rangi: ${c.label}`}
                title={c.label}
                onClick={() => onChange({ ...appearance, hairColor: c.hex })}
                className={`h-8 w-8 rounded-full border-2 transition-transform active:scale-95 ${
                  appearance.hairColor.toLowerCase() === c.hex.toLowerCase()
                    ? 'scale-110 border-[#FFD36B] ring-2 ring-[#FFD36B]/50'
                    : 'border-white/30'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>

        {/* Skin Color */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#CBD7E5]">
            Teri rangi
          </span>
          <div className="flex flex-wrap gap-2">
            {SKIN_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-label={`Teri rangi: ${c.label}`}
                title={c.label}
                onClick={() => onChange({ ...appearance, skinColor: c.hex })}
                className={`h-8 w-8 rounded-full border-2 transition-transform active:scale-95 ${
                  appearance.skinColor.toLowerCase() === c.hex.toLowerCase()
                    ? 'scale-110 border-[#FFD36B] ring-2 ring-[#FFD36B]/50'
                    : 'border-white/30'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>

        {/* Eye Color */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#CBD7E5]">
            Ko‘z rangi
          </span>
          <div className="flex flex-wrap gap-2">
            {EYE_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-label={`Ko‘z rangi: ${c.label}`}
                title={c.label}
                onClick={() => onChange({ ...appearance, eyeColor: c.hex })}
                className={`h-8 w-8 rounded-full border-2 transition-transform active:scale-95 ${
                  appearance.eyeColor.toLowerCase() === c.hex.toLowerCase()
                    ? 'scale-110 border-[#FFD36B] ring-2 ring-[#FFD36B]/50'
                    : 'border-white/30'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>

        {/* Outfit Color */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#CBD7E5]">
            Kiyim rangi
          </span>
          <div className="grid grid-cols-3 gap-2">
            {TUNIC_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onChange({ ...appearance, tunicColor: c.hex, accentColor: c.accent })}
                className={`flex items-center gap-2 rounded-xl border px-2 py-2 text-[11px] font-extrabold ${
                  appearance.tunicColor.toLowerCase() === c.hex.toLowerCase()
                    ? 'border-[#FFD36B] bg-[#294B70] text-[#FFD36B]'
                    : 'border-white/15 bg-[#101B3C]/60 text-white hover:bg-[#294B70]/70'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/40"
                  style={{ backgroundColor: c.hex }}
                />
                <span className="truncate">{c.label}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="text-[11px] font-semibold text-[#CBD7E5]/85">
          Qahramonni aylantirish uchun chap tomondagi ekranni suring.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-1 w-full rounded-xl border-2 border-[#FFF2B2] bg-[#FFD36B] py-2.5 text-sm font-black text-[#172A45] shadow-md hover:brightness-105 active:scale-[0.98]"
        >
          SAQLASH VA QAYTISH
        </button>
      </div>
    </div>
  );
}

interface SettingsModalProps {
  settings: GameSettings;
  timeOfDay: number;
  weather: WeatherId;
  onChange: (next: GameSettings) => void;
  onSetTimeOfDay: (hours: number) => void;
  onSetWeather: (weather: WeatherId) => void;
  onResetSave: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  timeOfDay,
  weather,
  onChange,
  onSetTimeOfDay,
  onSetWeather,
  onResetSave,
  onClose,
}: SettingsModalProps) {
  const qualities: Array<{ id: GraphicsQuality; label: string }> = [
    { id: 'low', label: 'Past' },
    { id: 'medium', label: 'O‘rta' },
    { id: 'high', label: 'Yuqori' },
  ];
  const fpsOptions: FpsLimit[] = [30, 60];
  const currentPhase = getDayPhase(timeOfDay);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#101B3C]/60 p-4">
      <div
        className="panel-surface flex max-h-[92vh] w-full max-w-sm flex-col gap-3.5 overflow-y-auto rounded-3xl p-5"
        role="dialog"
        aria-modal="true"
        aria-label="Sozlamalar"
      >
        <div className="flex items-center justify-between border-b border-white/12 pb-2.5">
          <h2 className="font-display text-lg font-bold text-[#FFD36B]">Sozlamalar</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#294B70] text-white hover:bg-[#355f8d]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Graphics Quality */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#CBD7E5]">
            Grafika sifati
          </span>
          <div className="grid grid-cols-3 gap-2">
            {qualities.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => onChange({ ...settings, quality: q.id })}
                className={`rounded-xl border py-2 text-xs font-extrabold ${
                  settings.quality === q.id
                    ? 'border-[#FFD36B] bg-[#FFD36B] text-[#172A45]'
                    : 'border-white/15 bg-[#294B70]/70 text-white hover:bg-[#294B70]'
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        {/* FPS Limit */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#CBD7E5]">
            Kadr tezligi (FPS)
          </span>
          <div className="grid grid-cols-2 gap-2">
            {fpsOptions.map((fps) => (
              <button
                key={fps}
                type="button"
                onClick={() => onChange({ ...settings, fpsLimit: fps })}
                className={`rounded-xl border py-2 text-xs font-extrabold tabular-nums ${
                  settings.fpsLimit === fps
                    ? 'border-[#FFD36B] bg-[#FFD36B] text-[#172A45]'
                    : 'border-white/15 bg-[#294B70]/70 text-white hover:bg-[#294B70]'
                }`}
              >
                {fps} FPS
              </button>
            ))}
          </div>
        </div>

        {/* Time of Day Presets */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#CBD7E5]">
              Kun/Tun (vaqt)
            </span>
            <span className="tabular-nums text-[11px] font-black text-[#FFD36B]" data-testid="settings-clock">
              {formatGameClock(timeOfDay)} · {currentPhase.label}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {DAY_PHASE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                data-testid={`time-preset-${preset.id}`}
                onClick={() => onSetTimeOfDay(preset.sampleHour)}
                className={`rounded-xl border py-1.5 text-[11px] font-extrabold transition-colors ${
                  currentPhase.id === preset.id
                    ? 'border-[#FFD36B] bg-[#FFD36B] text-[#172A45]'
                    : 'border-white/15 bg-[#294B70]/70 text-white hover:bg-[#294B70]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Weather Presets */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#CBD7E5]">
            Ob-havo
          </span>
          <div className="grid grid-cols-4 gap-1.5">
            {WEATHER_ORDER.map((wId) => {
              const info = WEATHER_INFOS[wId];
              return (
                <button
                  key={wId}
                  type="button"
                  data-testid={`weather-preset-${wId}`}
                  onClick={() => onSetWeather(wId)}
                  className={`rounded-xl border py-1.5 text-[11px] font-extrabold transition-colors ${
                    weather === wId
                      ? 'border-[#FFD36B] bg-[#FFD36B] text-[#172A45]'
                      : 'border-white/15 bg-[#294B70]/70 text-white hover:bg-[#294B70]'
                  }`}
                >
                  {info.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sound & Touch Controls Toggles */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onChange({ ...settings, muted: !settings.muted })}
            className="flex items-center justify-between rounded-xl border border-white/15 bg-[#101B3C]/60 px-3.5 py-2.5 text-xs font-extrabold text-white hover:bg-[#294B70]/70"
          >
            <span className="flex items-center gap-2">
              {settings.muted ? (
                <VolumeX className="h-4 w-4 text-[#CBD7E5]" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#FFD36B]" />
              )}
              Ovoz effekti
            </span>
            <span className={settings.muted ? 'text-[#CBD7E5]' : 'text-[#16A878]'}>
              {settings.muted ? 'O‘chiq' : 'Yoniq'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onChange({ ...settings, showTouchControls: !settings.showTouchControls })
            }
            className="flex items-center justify-between rounded-xl border border-white/15 bg-[#101B3C]/60 px-3.5 py-2.5 text-xs font-extrabold text-white hover:bg-[#294B70]/70"
          >
            <span>Sensorli tugmalar (Joystick)</span>
            <span
              className={settings.showTouchControls ? 'text-[#16A878]' : 'text-[#CBD7E5]'}
            >
              {settings.showTouchControls ? 'Ko‘rsatish' : 'Avto'}
            </span>
          </button>

          <PWAInstallButton />
        </div>

        {/* Offline Save Reset */}
        <div className="flex items-center justify-between border-t border-white/12 pt-3">
          <button
            type="button"
            onClick={onResetSave}
            className="rounded-xl border border-[#F05D6C]/50 bg-[#F05D6C]/15 px-3 py-2 text-xs font-extrabold text-[#FFB3BC] hover:bg-[#F05D6C]/28"
          >
            Saqlashni tozalash
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border-2 border-[#FFF2B2] bg-[#FFD36B] px-5 py-2 text-xs font-black text-[#172A45] hover:brightness-105"
          >
            TAYYOR
          </button>
        </div>
      </div>
    </div>
  );
}

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onOpenLives: () => void;
  onOpenInventory: () => void;
  onOpenBuild: () => void;
  onOpenQuests: () => void;
  onOpenCharacter: () => void;
  onOpenSettings: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  hud,
  onResume,
  onOpenLives,
  onOpenInventory,
  onOpenBuild,
  onOpenQuests,
  onOpenCharacter,
  onOpenSettings,
  onReturnTitle,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#101B3C]/65 p-4">
      <div
        className="panel-surface flex max-h-[90vh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-3xl p-5"
        role="dialog"
        aria-modal="true"
        aria-label="Pauza va bosqich holati"
      >
        <div className="flex items-center justify-between border-b border-white/12 pb-2.5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#FFD36B]">Pauza</h2>
            <p className="text-[11px] font-bold text-[#CBD7E5]">
              v1.0.0 · Android eksportga tayyor · Offline avto-saqlash faol
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="tabular-nums whitespace-nowrap rounded-xl bg-[#101B3C]/80 px-2.5 py-0.5 text-[11px] font-extrabold text-[#65CFFF]">
              {hud.claimedQuests.length}/12 Quest · Shahar Lv.{hud.townLevel}
            </span>
            <span className="tabular-nums whitespace-nowrap rounded-xl bg-[#101B3C]/80 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FFD36B]">
              Lv.{hud.level} · {hud.gold} oltin · {hud.buildings.length} bino
            </span>
          </div>
        </div>

        {/* Primary Menu Actions */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#FFF2B2] bg-[#FFD36B] py-3 text-sm font-black text-[#172A45] hover:brightness-105"
          >
            <Play className="h-4 w-4 fill-[#172A45]" />
            <span>DAVOM ETISH</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenLives}
              className="flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-[#294B70] py-2 text-[11px] font-extrabold text-[#A5D96B] hover:bg-[#355f8d]"
            >
              <span>Kasblar</span>
            </button>
            <button
              type="button"
              onClick={onOpenInventory}
              className="flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-[#294B70] py-2 text-[11px] font-extrabold text-[#FFD36B] hover:bg-[#355f8d]"
            >
              <span>Sumka / Yasash</span>
            </button>
            <button
              type="button"
              onClick={onOpenBuild}
              className="flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-[#294B70] py-2 text-[11px] font-extrabold text-[#65CFFF] hover:bg-[#355f8d]"
            >
              <span>Qurilish</span>
            </button>
            <button
              type="button"
              onClick={onOpenQuests}
              className="flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-[#294B70] py-2 text-[11px] font-extrabold text-[#E98BD9] hover:bg-[#355f8d]"
            >
              <span>Topshiriqlar</span>
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenCharacter}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#294B70] py-2.5 text-xs font-extrabold text-white hover:bg-[#355f8d]"
            >
              <User className="h-3.5 w-3.5 text-[#FFD36B]" />
              <span>Qahramon</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#294B70] py-2.5 text-xs font-extrabold text-white hover:bg-[#355f8d]"
            >
              <Settings className="h-3.5 w-3.5 text-[#FFD36B]" />
              <span>Sozlamalar</span>
            </button>
          </div>
        </div>

        {/* Honest Stage 1–10 Roadmap Status */}
        <div className="flex flex-col gap-2 rounded-2xl bg-[#101B3C]/70 p-3">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFD36B]">
            Ishlab chiqish holati
          </span>
          <div className="flex max-h-44 flex-col gap-1.5 overflow-y-auto pr-1">
            {ROADMAP_STAGES.map((st) => (
              <div
                key={st.stage}
                className="flex items-start gap-2 rounded-lg bg-[#172A45]/75 px-2.5 py-1.5"
              >
                {st.status === 'done' ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A878]" />
                ) : (
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#CBD7E5]/55" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-extrabold ${
                        st.status === 'done' ? 'text-white' : 'text-[#CBD7E5]/75'
                      }`}
                    >
                      {st.stage}. {st.title}
                    </span>
                    <span
                      className={`shrink-0 text-[9px] font-black uppercase ${
                        st.status === 'done' ? 'text-[#16A878]' : 'text-[#CBD7E5]/50'
                      }`}
                    >
                      {st.status === 'done' ? 'Tayyor' : 'Keyingi'}
                    </span>
                  </div>
                  <p className="text-[10px] leading-snug text-[#CBD7E5]/65">{st.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onReturnTitle}
          className="text-center text-xs font-extrabold text-[#CBD7E5] hover:text-[#FFD36B]"
        >
          Asosiy menyuga qaytish
        </button>
      </div>
    </div>
  );
}
