import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeLightingProfile,
  formatGameClock,
  getDayPhase,
  getNextWeather,
  wrapTimeOfDay,
} from './atmosphereMath.ts';
import { createDefaultSave, parseSaveData } from './saveManager.ts';

test('wrapTimeOfDay and formatGameClock wrap cleanly across 24 hours', () => {
  assert.equal(wrapTimeOfDay(25.5), 1.5);
  assert.equal(wrapTimeOfDay(-2), 22);
  assert.equal(formatGameClock(10.5), '10:30');
  assert.equal(formatGameClock(0.05), '00:03');
});

test('getDayPhase and computeLightingProfile return readable stylized values for all 4 phases', () => {
  assert.equal(getDayPhase(6.5).id, 'dawn');
  assert.equal(getDayPhase(12).id, 'day');
  assert.equal(getDayPhase(18.5).id, 'dusk');
  assert.equal(getDayPhase(23).id, 'night');

  const day = computeLightingProfile(12, 'clear');
  const rain = computeLightingProfile(12, 'rain');
  const night = computeLightingProfile(23, 'clear');

  assert.ok(day.sunIntensity > night.sunIntensity);
  assert.ok(night.sunIntensity >= 0.5, 'Night should stay moonlit and readable');
  assert.ok(rain.fogMult > day.fogMult);
  assert.equal(getNextWeather('clear'), 'rain');
  assert.equal(getNextWeather('petals'), 'clear');
});

test('saveManager persists Stage 9 timeOfDay and weather with legacy fallback', () => {
  const save = createDefaultSave();
  save.timeOfDay = 22.5;
  save.weather = 'snow';

  const parsed = parseSaveData(JSON.stringify(save));
  assert.ok(parsed);
  assert.equal(parsed.timeOfDay, 22.5);
  assert.equal(parsed.weather, 'snow');

  const legacy = JSON.parse(JSON.stringify(save));
  delete legacy.timeOfDay;
  delete legacy.weather;
  const lp = parseSaveData(JSON.stringify(legacy));
  assert.ok(lp);
  assert.equal(lp.timeOfDay, 10.0);
  assert.equal(lp.weather, 'clear');
});
