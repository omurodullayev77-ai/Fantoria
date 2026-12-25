import assert from 'node:assert/strict';
import test from 'node:test';
import { createDefaultMaterials } from './lifeMath.ts';
import {
  claimQuestReward,
  countClaimableQuests,
  getQuestProgress,
  isQuestClaimable,
  pickNextTrackedQuestId,
  QUEST_DEFS,
  QUEST_MAP,
  type QuestMetrics,
} from './questMath.ts';
import { createDefaultSave, parseSaveData } from './saveManager.ts';

function baseMetrics(): QuestMetrics {
  return {
    discoveredCount: 0,
    metNpcCount: 0,
    defeatedEnemies: 0,
    defeatedBossCount: 0,
    gatheredCount: 0,
    craftedCount: 0,
    builtCount: 0,
    completedLifeQuests: 0,
    townLevel: 1,
  };
}

test('QUEST_DEFS defines 12 unique quests grouped as 4 story, 4 daily, and 4 life', () => {
  assert.equal(QUEST_DEFS.length, 12);
  assert.equal(QUEST_DEFS.filter((q) => q.category === 'story').length, 4);
  assert.equal(QUEST_DEFS.filter((q) => q.category === 'daily').length, 4);
  assert.equal(QUEST_DEFS.filter((q) => q.category === 'life').length, 4);
  assert.equal(new Set(QUEST_DEFS.map((q) => q.id)).size, 12);
});

test('getQuestProgress and isQuestClaimable react accurately to gameplay metrics', () => {
  const m = baseMetrics();
  const claimed = new Set<string>();
  assert.equal(getQuestProgress(QUEST_MAP.story_1, m), 0);
  assert.equal(isQuestClaimable(QUEST_MAP.story_1, m, claimed), false);

  m.discoveredCount = 1;
  m.builtCount = 1;
  assert.equal(getQuestProgress(QUEST_MAP.story_1, m), 1);
  assert.equal(isQuestClaimable(QUEST_MAP.story_1, m, claimed), true);
  assert.equal(countClaimableQuests(m, claimed), 2);
});

test('claimQuestReward awards materials/XP/gold once and advances tracked quest', () => {
  const m = baseMetrics();
  m.discoveredCount = 1;
  const claimed = new Set<string>();
  const mats = createDefaultMaterials();
  const startWood = mats.wood;

  const res = claimQuestReward('story_1', m, claimed, mats);
  assert.equal(res.ok, true);
  assert.equal(res.xpGain, 60);
  assert.equal(res.goldGain, 30);
  assert.equal(mats.wood, startWood + 2);
  assert.equal(res.nextTrackedId, 'story_2');

  // Cannot double claim
  const again = claimQuestReward('story_1', m, claimed, mats);
  assert.equal(again.ok, false);
  assert.equal(pickNextTrackedQuestId('story_1', claimed), 'story_2');
});

test('saveManager persists Stage 8 quest fields with legacy fallback', () => {
  const save = createDefaultSave();
  save.claimedQuests = ['story_1', 'daily_build'];
  save.trackedQuestId = 'story_2';
  save.defeatedEnemies = 4;
  save.gatheredCount = 7;
  save.craftedCount = 3;

  const parsed = parseSaveData(JSON.stringify(save));
  assert.ok(parsed);
  assert.deepEqual(parsed.claimedQuests, ['story_1', 'daily_build']);
  assert.equal(parsed.trackedQuestId, 'story_2');
  assert.equal(parsed.defeatedEnemies, 4);
  assert.equal(parsed.gatheredCount, 7);
  assert.equal(parsed.craftedCount, 3);

  const legacy = JSON.parse(JSON.stringify(save));
  delete legacy.claimedQuests;
  delete legacy.trackedQuestId;
  delete legacy.defeatedEnemies;
  delete legacy.gatheredCount;
  delete legacy.craftedCount;
  const lp = parseSaveData(JSON.stringify(legacy));
  assert.ok(lp);
  assert.deepEqual(lp.claimedQuests, []);
  assert.equal(lp.trackedQuestId, 'story_1');
  assert.equal(lp.defeatedEnemies, 0);
  assert.equal(lp.gatheredCount, 0);
  assert.equal(lp.craftedCount, 0);
});
