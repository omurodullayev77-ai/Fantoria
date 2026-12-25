import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  consumeInventoryItem,
  CRAFTING_RECIPES,
  craftInventoryItem,
  createStarterInventory,
  getEquippedBonuses,
  rollCraftRarity,
  sellInventoryItem,
} from './inventoryMath.ts';
import { createDefaultLifeProgress, createDefaultMaterials } from './lifeMath.ts';
import { createDefaultSave, parseSaveData } from './saveManager.ts';

test('CRAFTING_RECIPES covers weapon, armor, consumable, and decor categories cleanly', () => {
  assert.equal(CRAFTING_RECIPES.length, 12);
  const categories = new Set(CRAFTING_RECIPES.map((r) => r.category));
  assert.deepEqual([...categories].sort(), ['armor', 'consumable', 'decor', 'weapon']);
});

test('rollCraftRarity scales quality tiers deterministically with Life level', () => {
  assert.equal(rollCraftRarity(1, () => 0.01), 'legendary');
  assert.equal(rollCraftRarity(1, () => 0.12), 'epic');
  assert.equal(rollCraftRarity(1, () => 0.3), 'rare');
  assert.equal(rollCraftRarity(1, () => 0.99), 'common');
  // Higher level increases legendary chance
  assert.equal(rollCraftRarity(6, () => 0.1), 'legendary');
});

test('craftInventoryItem creates equipment with rarity bonus, stacks consumables, and updates bonuses', () => {
  const mats = createDefaultMaterials();
  const prog = createDefaultLifeProgress();
  const inv = createStarterInventory();
  mats.iron_ore = 4;
  mats.wood = 4;

  // Roll a Legendary Iron Blade
  const crafted = craftInventoryItem(mats, prog, inv, 2, 'iron_blade', () => 0.01);
  assert.equal(crafted.ok, true);
  assert.ok(crafted.item);
  assert.equal(crafted.item.rarity, 'legendary');
  assert.ok(crafted.item.bonusDmg >= 18);

  const bonus = getEquippedBonuses(inv, crafted.item.uid, null);
  assert.equal(bonus.dmgBonus, crafted.item.bonusDmg);
  assert.equal(bonus.weaponKind, 'sword');

  // Craft Fish Bread twice -> stacks cleanly
  mats.wheat = 2;
  mats.fish = 2;
  const f1 = craftInventoryItem(mats, prog, inv, crafted.nextUid, 'fish_bread', () => 0.99);
  assert.equal(f1.ok, true);
  const fbCount = inv.find((i) => i.recipeId === 'fish_bread' && i.rarity === 'common')!.count;
  assert.equal(fbCount, 3);
});

test('consumeInventoryItem and sellInventoryItem mutate bag quantities accurately', () => {
  const inv = createStarterInventory();
  const useRes = consumeInventoryItem(inv, 'item_1');
  assert.equal(useRes.ok, true);
  assert.equal(useRes.healHp, 50);
  assert.equal(inv[0].count, 1);

  const sellRes = sellInventoryItem(inv, 'item_1');
  assert.equal(sellRes.ok, true);
  assert.equal(sellRes.goldGain, 26);
  assert.equal(inv.length, 0);
});

test('saveManager persists Stage 6 inventory & equipped items with legacy fallback', () => {
  const def = createDefaultSave();
  assert.ok(def.inventory.length >= 1);

  const saved = {
    ...def,
    inventory: [
      { uid: 'item_9', recipeId: 'iron_blade', rarity: 'epic' as const, bonusDmg: 14, bonusHp: 0, sellValue: 96, count: 1 },
    ],
    equippedWeaponUid: 'item_9',
    equippedArmorUid: null,
    nextItemUid: 10,
  };
  const parsed = parseSaveData(JSON.stringify(saved));
  assert.ok(parsed);
  assert.equal(parsed.equippedWeaponUid, 'item_9');
  assert.equal(parsed.inventory[0].rarity, 'epic');
  assert.equal(parsed.nextItemUid, 10);

  // Legacy save without Stage 6 fields
  const legacyObj: Record<string, unknown> = { ...def };
  delete legacyObj.inventory;
  delete legacyObj.equippedWeaponUid;
  delete legacyObj.equippedArmorUid;
  delete legacyObj.nextItemUid;
  const legacy = parseSaveData(JSON.stringify(legacyObj));
  assert.ok(legacy);
  assert.equal(legacy.equippedWeaponUid, null);
  assert.ok(Array.isArray(legacy.inventory));
});
