export type WeatherId = 'clear' | 'rain' | 'snow' | 'petals';
export type DayPhaseId = 'dawn' | 'day' | 'dusk' | 'night';

export interface WeatherInfo {
  id: WeatherId;
  label: string;
  color: string;
  fogMult: number;
}

export const WEATHER_ORDER: WeatherId[] = ['clear', 'rain', 'snow', 'petals'];

export const WEATHER_INFOS: Record<WeatherId, WeatherInfo> = {
  clear: { id: 'clear', label: 'Ochiq', color: '#FFD36B', fogMult: 1.0 },
  rain: { id: 'rain', label: 'Yomg‘ir', color: '#65CFFF', fogMult: 1.55 },
  snow: { id: 'snow', label: 'Qor', color: '#F4FBFF', fogMult: 1.45 },
  petals: { id: 'petals', label: 'Gullar', color: '#E98BD9', fogMult: 1.1 },
};

export interface DayPhaseInfo {
  id: DayPhaseId;
  label: string;
  sampleHour: number;
  color: string;
}

export const DAY_PHASE_PRESETS: DayPhaseInfo[] = [
  { id: 'dawn', label: 'Tong', sampleHour: 6.5, color: '#FFB87A' },
  { id: 'day', label: 'Kunduz', sampleHour: 11.5, color: '#FFD36B' },
  { id: 'dusk', label: 'Shom', sampleHour: 18.2, color: '#FF8E66' },
  { id: 'night', label: 'Tun', sampleHour: 22.5, color: '#985CEB' },
];

export const GAME_HOURS_PER_SECOND = 0.055; // ~7.2 min per full 24h cycle

export function wrapTimeOfDay(hours: number): number {
  const m = hours % 24;
  return m < 0 ? m + 24 : m;
}

export function getDayPhase(timeOfDay: number): DayPhaseInfo {
  const h = wrapTimeOfDay(timeOfDay);
  if (h >= 5 && h < 8.5) return DAY_PHASE_PRESETS[0];
  if (h >= 8.5 && h < 17) return DAY_PHASE_PRESETS[1];
  if (h >= 17 && h < 20) return DAY_PHASE_PRESETS[2];
  return DAY_PHASE_PRESETS[3];
}

export function formatGameClock(timeOfDay: number): string {
  const h = wrapTimeOfDay(timeOfDay);
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getNextWeather(current: WeatherId): WeatherId {
  const idx = WEATHER_ORDER.indexOf(current);
  return WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length];
}

export interface LightingProfile {
  phase: DayPhaseId;
  sunAngleRad: number;
  sunVisible: boolean;
  sunIntensity: number;
  sunColor: string;
  hemiIntensity: number;
  skyMixColor: string;
  horizonMixColor: string;
  skyMixAmount: number;
  fogMult: number;
  ambientBoost: number;
  envIntensity: number;
  rimIntensity: number;
}

export function computeLightingProfile(timeOfDay: number, weather: WeatherId): LightingProfile {
  const h = wrapTimeOfDay(timeOfDay);
  const phase = getDayPhase(h).id;
  // 06:00 -> 0 rad (horizon east), 12:00 -> PI/2 (zenith), 18:00 -> PI (horizon west)
  const sunAngleRad = ((h - 6) / 12) * Math.PI;
  const sunHeight = Math.sin(sunAngleRad);
  const weatherInfo = WEATHER_INFOS[weather];
  const overcast = weather === 'rain' ? 0.72 : weather === 'snow' ? 0.82 : 1.0;

  if (phase === 'day') {
    return {
      phase,
      sunAngleRad,
      sunVisible: true,
      sunIntensity: (1.55 + Math.max(0, sunHeight) * 0.25) * overcast,
      sunColor: '#FFEED0',
      hemiIntensity: 0.65 * overcast + 0.12,
      skyMixColor: weather === 'rain' ? '#6D92B5' : weather === 'snow' ? '#CBE4F5' : '#73D6F5',
      horizonMixColor: weather === 'rain' ? '#9CB4CC' : weather === 'snow' ? '#E4F1FA' : '#D5F4FF',
      skyMixAmount: weather === 'rain' ? 0.56 : weather === 'snow' ? 0.42 : 0.0,
      fogMult: weatherInfo.fogMult,
      ambientBoost: 1.0,
      envIntensity: weather === 'rain' ? 0.22 : 0.28,
      rimIntensity: weather === 'rain' ? 0.35 : 0.55,
    };
  }

  if (phase === 'dawn') {
    return {
      phase,
      sunAngleRad,
      sunVisible: true,
      sunIntensity: 1.32 * overcast,
      sunColor: '#FFC07E',
      hemiIntensity: 0.54,
      skyMixColor: '#F79D7E',
      horizonMixColor: '#FFE1A8',
      skyMixAmount: 0.72,
      fogMult: weatherInfo.fogMult * 1.04,
      ambientBoost: 0.86,
      envIntensity: 0.22,
      rimIntensity: 0.42,
    };
  }

  if (phase === 'dusk') {
    return {
      phase,
      sunAngleRad,
      sunVisible: true,
      sunIntensity: 1.28 * overcast,
      sunColor: '#FF8A4C',
      hemiIntensity: 0.44,
      skyMixColor: '#7357A8',
      horizonMixColor: '#FF9C52',
      skyMixAmount: 0.84,
      fogMult: weatherInfo.fogMult * 1.06,
      ambientBoost: 0.72,
      envIntensity: 0.18,
      rimIntensity: 0.34,
    };
  }

  // Stylized sapphire moonlit night (always crisp and readable — never pitch black!)
  return {
    phase: 'night',
    sunAngleRad: sunAngleRad + Math.PI,
    sunVisible: false,
    sunIntensity: 0.68 * overcast,
    sunColor: '#8FBFFF',
    hemiIntensity: 0.38,
    skyMixColor: '#101B3C',
    horizonMixColor: '#243C78',
    skyMixAmount: 0.94,
    fogMult: weatherInfo.fogMult * 1.12,
    ambientBoost: 0.42,
    envIntensity: 0.12,
    rimIntensity: 0.24,
  };
}
