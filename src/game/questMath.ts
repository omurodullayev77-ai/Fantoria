import type { MaterialId } from './types';
import type { MaterialInventory } from './lifeMath';

export type QuestCategory = 'story' | 'daily' | 'life';

export type QuestMetricKey =
  | 'discoveredCount'
  | 'metNpcCount'
  | 'defeatedEnemies'
  | 'defeatedBossCount'
  | 'gatheredCount'
  | 'craftedCount'
  | 'builtCount'
  | 'completedLifeQuests'
  | 'townLevel';

export interface QuestMetrics {
  discoveredCount: number;
  metNpcCount: number;
  defeatedEnemies: number;
  defeatedBossCount: number;
  gatheredCount: number;
  craftedCount: number;
  builtCount: number;
  completedLifeQuests: number;
  townLevel: number;
}

export interface QuestDef {
  id: string;
  title: string;
  category: QuestCategory;
  chapter?: string;
  description: string;
  metric: QuestMetricKey;
  goal: number;
  xpReward: number;
  goldReward: number;
  materialRewards?: Partial<Record<MaterialId, number>>;
  color: string;
}

export const QUEST_DEFS: QuestDef[] = [
  // Main Story (4 chapters)
  {
    id: 'story_1',
    title: 'Greenhaven Uyg‘onishi',
    category: 'story',
    chapter: '1-bob',
    description: 'Ziyoratgoh yoki vodiydagi 1 ta Kristallni kashf qiling.',
    metric: 'discoveredCount',
    goal: 1,
    xpReward: 60,
    goldReward: 30,
    materialRewards: { wood: 2 },
    color: '#65CFFF',
  },
  {
    id: 'story_2',
    title: 'Qishloq Aholisi',
    category: 'story',
    chapter: '2-bob',
    description: 'Greenhaven qishlog‘idagi 2 ta NPC bilan suhbatlashing.',
    metric: 'metNpcCount',
    goal: 2,
    xpReward: 70,
    goldReward: 35,
    materialRewards: { iron_ore: 2 },
    color: '#FFD36B',
  },
  {
    id: 'story_3',
    title: 'Dushmanlardan Himoya',
    category: 'story',
    chapter: '3-bob',
    description: 'Dunyo bo‘ylab 3 ta dushmanni mag‘lub eting.',
    metric: 'defeatedEnemies',
    goal: 3,
    xpReward: 100,
    goldReward: 50,
    materialRewards: { crystal_shard: 1 },
    color: '#E85B6B',
  },
  {
    id: 'story_4',
    title: 'Qadimiy Afsona',
    category: 'story',
    chapter: '4-bob',
    description: 'Tosh Titan yoki Osmon Ajdaridan 1 ta Bossni yenging.',
    metric: 'defeatedBossCount',
    goal: 1,
    xpReward: 200,
    goldReward: 120,
    materialRewards: { crystal_shard: 2, monster_essence: 2 },
    color: '#985CEB',
  },
  // Daily / Adventure (4)
  {
    id: 'daily_gather',
    title: 'Resurs Yig‘uvchi',
    category: 'daily',
    description: 'Daraxt, kon, bug‘doy yoki baliqdan 3 marta yig‘ing.',
    metric: 'gatheredCount',
    goal: 3,
    xpReward: 45,
    goldReward: 25,
    materialRewards: { wheat: 2 },
    color: '#A5D96B',
  },
  {
    id: 'daily_explore',
    title: 'Kristall Izlovchi',
    category: 'daily',
    description: 'Ochiq dunyoda jami 3 ta Kristallni faollashtiring.',
    metric: 'discoveredCount',
    goal: 3,
    xpReward: 80,
    goldReward: 45,
    materialRewards: { pigment: 1 },
    color: '#65CFFF',
  },
  {
    id: 'daily_craft',
    title: 'Mohir Usta',
    category: 'daily',
    description: 'Sumka yoki Kasblar oynasida 2 ta buyum yasang.',
    metric: 'craftedCount',
    goal: 2,
    xpReward: 65,
    goldReward: 40,
    materialRewards: { fiber: 1 },
    color: '#FFD36B',
  },
  {
    id: 'daily_build',
    title: 'Birinchi Maskaningiz',
    category: 'daily',
    description: 'Qishlog‘ingizda kamida 1 ta bino quring.',
    metric: 'builtCount',
    goal: 1,
    xpReward: 70,
    goldReward: 35,
    materialRewards: { wood: 2 },
    color: '#16A878',
  },
  // Life & Mastery (4)
  {
    id: 'life_1',
    title: 'Kasb Sinovi',
    category: 'life',
    description: '14 ta kasbdan istalgan 1 tasining topshirig‘ini bajaring.',
    metric: 'completedLifeQuests',
    goal: 1,
    xpReward: 60,
    goldReward: 30,
    materialRewards: { herb: 1 },
    color: '#E98BD9',
  },
  {
    id: 'life_2',
    title: 'Kengayuvchi Shahar',
    category: 'life',
    description: 'Binolar qurib Shahar darajasini Lv.2 ga yetkazing.',
    metric: 'townLevel',
    goal: 2,
    xpReward: 110,
    goldReward: 70,
    materialRewards: { crystal_shard: 2 },
    color: '#28C9C1',
  },
  {
    id: 'life_3',
    title: 'Hunarmand Ustasi',
    category: 'life',
    description: 'Jami 5 ta buyum yasab hunaringizni rivojlantiring.',
    metric: 'craftedCount',
    goal: 5,
    xpReward: 100,
    goldReward: 60,
    materialRewards: { monster_essence: 1 },
    color: '#FFD36B',
  },
  {
    id: 'life_4',
    title: 'Dunyo Sayohatchisi',
    category: 'life',
    description: '5 ta hudud bo‘ylab jami 5 ta Kristall kashf qiling.',
    metric: 'discoveredCount',
    goal: 5,
    xpReward: 150,
    goldReward: 100,
    materialRewards: { pigment: 2 },
    color: '#985CEB',
  },
];

export const QUEST_MAP: Record<string, QuestDef> = QUEST_DEFS.reduce(
  (acc, q) => {
    acc[q.id] = q;
    return acc;
  },
  {} as Record<string, QuestDef>,
);

export function getQuestProgress(def: QuestDef, metrics: QuestMetrics): number {
  return Math.min(def.goal, Math.max(0, metrics[def.metric] ?? 0));
}

export function isQuestClaimable(
  def: QuestDef,
  metrics: QuestMetrics,
  claimedIds: Set<string> | string[],
): boolean {
  const claimed = claimedIds instanceof Set ? claimedIds.has(def.id) : claimedIds.includes(def.id);
  if (claimed) return false;
  return getQuestProgress(def, metrics) >= def.goal;
}

export function countClaimableQuests(
  metrics: QuestMetrics,
  claimedIds: Set<string> | string[],
): number {
  let count = 0;
  for (let i = 0; i < QUEST_DEFS.length; i++) {
    if (isQuestClaimable(QUEST_DEFS[i], metrics, claimedIds)) count += 1;
  }
  return count;
}

export function pickNextTrackedQuestId(
  currentId: string | null,
  claimedIds: Set<string> | string[],
): string | null {
  const isClaimed = (id: string) =>
    claimedIds instanceof Set ? claimedIds.has(id) : claimedIds.includes(id);

  if (currentId && QUEST_MAP[currentId] && !isClaimed(currentId)) {
    return currentId;
  }
  const nextStory = QUEST_DEFS.find((q) => q.category === 'story' && !isClaimed(q.id));
  if (nextStory) return nextStory.id;
  const nextAny = QUEST_DEFS.find((q) => !isClaimed(q.id));
  return nextAny ? nextAny.id : null;
}

export function claimQuestReward(
  questId: string,
  metrics: QuestMetrics,
  claimedIds: Set<string>,
  materials: MaterialInventory,
): { ok: boolean; xpGain: number; goldGain: number; title: string; nextTrackedId: string | null } {
  const def = QUEST_MAP[questId];
  if (!def || !isQuestClaimable(def, metrics, claimedIds)) {
    return {
      ok: false,
      xpGain: 0,
      goldGain: 0,
      title: '',
      nextTrackedId: pickNextTrackedQuestId(null, claimedIds),
    };
  }
  claimedIds.add(questId);
  if (def.materialRewards) {
    for (const [m, q] of Object.entries(def.materialRewards) as Array<[MaterialId, number]>) {
      materials[m] = (materials[m] ?? 0) + q;
    }
  }
  return {
    ok: true,
    xpGain: def.xpReward,
    goldGain: def.goldReward,
    title: def.title,
    nextTrackedId: pickNextTrackedQuestId(null, claimedIds),
  };
}
