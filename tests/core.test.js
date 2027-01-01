import test from 'node:test';
import assert from 'node:assert/strict';

import { ITEMS, ITEM_LIST, getItemSellPrice } from '../src/core/items.js';
import {
  createGrid,
  getUnlockedCount,
  getUnlockableCells,
  canUnlockCell,
  unlockCell,
  canPlaceItem,
  placeItem,
  moveItem,
  rotateItem,
} from '../src/core/grid.js';
import { computeSynergies } from '../src/core/synergy.js';
import { createShop, rollShopSlots, toggleShopLock } from '../src/core/shop.js';
import { createCombatState, stepCombat } from '../src/core/combat.js';
import { getWaveGoldReward, isRelicWave, getWaveDefinition } from '../src/core/waves.js';
import {
  createGameState,
  unlockGridCell,
  refreshShop,
  buyAndPlaceShopItem,
  sellBagItem,
  startWaveCombat,
  advanceCombat,
  chooseRelic,
  resolveWaveVictory,
} from '../src/core/gameState.js';

function createSeededRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

test('9 core items exist with expected shapes and cooldowns', () => {
  assert.equal(ITEM_LIST.length, 9);
  assert.deepEqual([ITEMS.short_sword.width, ITEMS.short_sword.height, ITEMS.short_sword.cooldown], [1, 1, 1.8]);
  assert.deepEqual([ITEMS.greatsword.width, ITEMS.greatsword.height, ITEMS.greatsword.cooldown], [1, 3, 3.2]);
  assert.deepEqual([ITEMS.poison_dagger.width, ITEMS.poison_dagger.height, ITEMS.poison_dagger.cooldown], [1, 2, 2.0]);
  assert.deepEqual([ITEMS.wooden_shield.width, ITEMS.wooden_shield.height, ITEMS.wooden_shield.cooldown], [2, 1, 2.5]);
  assert.deepEqual([ITEMS.tower_shield.width, ITEMS.tower_shield.height, ITEMS.tower_shield.cooldown], [2, 2, 2.5]);
  assert.deepEqual([ITEMS.thornmail.width, ITEMS.thornmail.height, ITEMS.thornmail.cooldown], [2, 2, null]);
  assert.deepEqual([ITEMS.whetstone.width, ITEMS.whetstone.height], [1, 1]);
  assert.deepEqual([ITEMS.hourglass.width, ITEMS.hourglass.height], [1, 1]);
  assert.deepEqual([ITEMS.money_pouch.width, ITEMS.money_pouch.height], [1, 1]);
});

test('Grid starts with 3x3 center unlocked and only unlocks orthogonally adjacent outer cells', () => {
  const grid = createGrid();
  assert.equal(getUnlockedCount(grid), 9);

  // Corner (0,0) is diagonal only -> cannot unlock initially
  assert.equal(canUnlockCell(grid, 0, 0), false);
  assert.equal(unlockCell(grid, 0, 0), false);

  // Edge (0,1) is orthogonally adjacent to (1,1) -> can unlock
  assert.equal(canUnlockCell(grid, 0, 1), true);
  assert.equal(unlockCell(grid, 0, 1), true);
  assert.equal(getUnlockedCount(grid), 10);

  // Now corner (0,0) is adjacent to (0,1) -> can unlock!
  assert.equal(canUnlockCell(grid, 0, 0), true);
  const unlockables = getUnlockableCells(grid);
  assert.ok(unlockables.some((c) => c.row === 0 && c.col === 0));
});

test('Grid enforces bounds, locked cells, collision, rotation, and 2-in-1 tier merge (1->2->3)', () => {
  const grid = createGrid();

  // Out of bounds
  assert.equal(canPlaceItem(grid, 'short_sword', -1, 1).reason, 'out_of_bounds');
  // Locked outer cell
  assert.equal(canPlaceItem(grid, 'short_sword', 0, 1).reason, 'locked');

  // Place short sword at (1,1)
  const p1 = placeItem(grid, { itemId: 'short_sword', tier: 1, row: 1, col: 1 });
  assert.equal(p1.ok, true);
  assert.equal(p1.merged, false);

  // Collision with different item
  assert.equal(canPlaceItem(grid, 'whetstone', 1, 1).reason, 'occupied');

  // 2-in-1 merge: dropping identical tier 1 short sword onto (1,1) upgrades to tier 2
  const m1 = placeItem(grid, { itemId: 'short_sword', tier: 1, row: 1, col: 1 });
  assert.equal(m1.ok, true);
  assert.equal(m1.merged, true);
  assert.equal(m1.item.tier, 2);
  assert.equal(grid.items.length, 1);

  // Merge tier 2 + tier 2 -> tier 3
  const m2 = placeItem(grid, { itemId: 'short_sword', tier: 2, row: 1, col: 1 });
  assert.equal(m2.ok, true);
  assert.equal(m2.merged, true);
  assert.equal(m2.item.tier, 3);

  // Cannot merge past tier 3
  const m3 = placeItem(grid, { itemId: 'short_sword', tier: 3, row: 1, col: 1 });
  assert.equal(m3.ok, false);

  // Place 1x2 poison dagger at (1,2) and rotate to 2x1
  const dagger = placeItem(grid, { itemId: 'poison_dagger', tier: 1, row: 1, col: 2 });
  assert.equal(dagger.ok, true);
  const rot = rotateItem(grid, dagger.item.instanceId);
  assert.equal(rot.ok, true);
  assert.equal(dagger.item.rotated, true);

  // Move & merge two tier-1 whetstones already on grid
  const w1 = placeItem(grid, { itemId: 'whetstone', tier: 1, row: 3, col: 1 });
  const w2 = placeItem(grid, { itemId: 'whetstone', tier: 1, row: 3, col: 2 });
  assert.equal(w1.ok && w2.ok, true);
  const movedMerge = moveItem(grid, w2.item.instanceId, 3, 1);
  assert.equal(movedMerge.ok, true);
  assert.equal(movedMerge.merged, true);
  assert.equal(movedMerge.item.tier, 2);
});

test('Synergy rules: Whetstone, Hourglass (left/right only), Greatsword+Armor, Tower Shield, Money Pouch', () => {
  const grid = createGrid();

  // Whetstone at (2,2), Short Sword at (2,1) (left) and (1,2) (top)
  const whet = placeItem(grid, { itemId: 'whetstone', tier: 1, row: 2, col: 2 }).item;
  const swLeft = placeItem(grid, { itemId: 'short_sword', tier: 1, row: 2, col: 1 }).item;
  const swTop = placeItem(grid, { itemId: 'short_sword', tier: 1, row: 1, col: 2 }).item;
  // Hourglass at (2,3) -> only adjacent to whetstone (no CD); place another sword at (1,3) above hourglass (NOT left/right!)
  const hg = placeItem(grid, { itemId: 'hourglass', tier: 1, row: 2, col: 3 }).item;
  const swAboveHg = placeItem(grid, { itemId: 'short_sword', tier: 1, row: 1, col: 3 }).item;
  // Place a wooden shield (2x1) at (3,1) and money pouch at (3,3)
  const shield = placeItem(grid, { itemId: 'wooden_shield', tier: 1, row: 3, col: 1 }).item;
  const pouch = placeItem(grid, { itemId: 'money_pouch', tier: 1, row: 3, col: 3 }).item;

  const { statsById } = computeSynergies(grid);

  // Whetstone buffs both orthogonal swords (+35% dmg, +15% crit)
  const swLeftStats = statsById.get(swLeft.instanceId);
  assert.equal(swLeftStats.damage, Math.round(7 * 1.35));
  assert.ok(Math.abs(swLeftStats.critChance - 0.25) < 1e-6);

  const swTopStats = statsById.get(swTop.instanceId);
  assert.equal(swTopStats.damage, Math.round(7 * 1.35));

  // Hourglass does NOT buff swAboveHg because it is vertically adjacent, not left/right
  assert.equal(statsById.get(swAboveHg.instanceId).cdSpeed, 1);

  // Money Pouch at (3,3) has no adjacent weapon -> wave_gold mode (+3G)
  assert.equal(statsById.get(pouch.instanceId).moneyPouchMode, 'wave_gold');
  assert.equal(statsById.get(pouch.instanceId).waveGold, 3);

  // Move Hourglass to (1,1) -> now left of swTop at (1,2) -> +30% haste!
  moveItem(grid, hg.instanceId, 1, 1);
  // Move Money Pouch to (2,3) -> now adjacent to swAboveHg at (1,3) -> crit_steal mode!
  moveItem(grid, pouch.instanceId, 2, 3);

  const syn2 = computeSynergies(grid);
  assert.ok(Math.abs(syn2.statsById.get(swTop.instanceId).cdSpeed - 1.3) < 1e-6);
  assert.equal(syn2.statsById.get(pouch.instanceId).moneyPouchMode, 'crit_steal');
  assert.equal(syn2.statsById.get(pouch.instanceId).critStealGold, 1);

  // Verify Greatsword + adjacent armor (+25% per armor) & Tower Shield counter
  const g2 = createGrid();
  const gs = placeItem(g2, { itemId: 'greatsword', tier: 1, row: 1, col: 1 }).item; // (1,1),(2,1),(3,1)
  placeItem(g2, { itemId: 'tower_shield', tier: 1, row: 1, col: 2 }); // (1,2)-(2,3)
  const syn3 = computeSynergies(g2);
  const gsStats = syn3.statsById.get(gs.instanceId);
  assert.equal(gsStats.adjacentArmorCount, 1);
  assert.equal(gsStats.damage, Math.round(18 * 1.25));
  assert.equal(gsStats.blockCounterFlat, 4);

  // Prevent unused warning
  assert.ok(whet && shield);
});

test('Combat: Thornmail reflects 2x when shielded, Poison ticks, Money Pouch steals gold on crit, Boss enrages', () => {
  const grid = createGrid();
  placeItem(grid, { itemId: 'thornmail', tier: 1, row: 1, col: 1 });
  placeItem(grid, { itemId: 'poison_dagger', tier: 1, row: 1, col: 3 });
  placeItem(grid, { itemId: 'money_pouch', tier: 1, row: 3, col: 3 }); // adjacent to poison_dagger at (2,3)

  // Deterministic RNG that always crits (0 < critChance)
  const alwaysCritRng = () => 0.01;
  const combat = createCombatState({
    grid,
    wave: 10,
    playerHp: 60,
    playerMaxHp: 60,
    relicMods: { startShield: 20, critMultiplier: 1.75 },
    rng: alwaysCritRng,
  });

  // Simulate 8 seconds in 0.1s ticks
  const allEvents = [];
  for (let i = 0; i < 80 && combat.status === 'running'; i += 1) {
    allEvents.push(...stepCombat(combat, 0.1));
  }

  // Should have crits, poison applications, poison ticks, gold steals, doubled thorns, and boss enrage!
  assert.ok(allEvents.some((e) => e.type === 'crit'));
  assert.ok(allEvents.some((e) => e.type === 'poison_apply'));
  assert.ok(allEvents.some((e) => e.type === 'poison_tick'));
  assert.ok(allEvents.some((e) => e.type === 'gold_steal'));
  assert.ok(combat.goldStolen > 0);
  const thornsEvent = allEvents.find((e) => e.type === 'thorns');
  assert.ok(thornsEvent);
  assert.equal(thornsEvent.doubled, true);
  assert.equal(thornsEvent.amount, 12); // base 6 * 2 with shield
  assert.ok(allEvents.some((e) => e.type === 'enrage'));
});

test('Shop lock/refresh, half-price sell, wave gold rewards (8+wave), +2 unlocks, and relic waves (3,6,9)', () => {
  const rng = createSeededRng(123);
  const state = createGameState(rng);

  assert.equal(state.hp, 60);
  assert.equal(state.gold, 10);
  assert.equal(state.shop.slots.length, 3);

  // Refresh costs 2G
  const firstOfferId = state.shop.slots[0].offerId;
  assert.equal(refreshShop(state).ok, true);
  assert.equal(state.gold, 8);
  assert.notEqual(state.shop.slots[0].offerId, firstOfferId);

  // Lock prevents reroll on wave clear
  assert.equal(toggleShopLock(state.shop), true);
  const lockedIds = state.shop.slots.map((s) => s.offerId);
  rollShopSlots(state.shop, 2, rng, false);
  assert.deepEqual(state.shop.slots.map((s) => s.offerId), lockedIds);

  // Sell starter sword for half price (4 -> 2G)
  const starterId = state.grid.items[0].instanceId;
  assert.equal(getItemSellPrice('short_sword', 1), 2);
  const sellRes = sellBagItem(state, starterId);
  assert.equal(sellRes.ok, true);
  assert.equal(sellRes.refund, 2);
  assert.equal(state.gold, 10);

  // Buy slot 0 and place at (2,2)
  const slot0 = state.shop.slots[0];
  const buyRes = buyAndPlaceShopItem(state, 0, 1, 1);
  assert.equal(buyRes.ok, true);
  assert.equal(state.gold, 10 - slot0.cost);

  // Verify wave gold reward formula & relic wave cadence
  assert.equal(getWaveGoldReward(1), 9);
  assert.equal(getWaveGoldReward(5), 13);
  assert.equal(getWaveGoldReward(10), 18);
  assert.equal(isRelicWave(3), true);
  assert.equal(isRelicWave(6), true);
  assert.equal(isRelicWave(9), true);
  assert.equal(isRelicWave(5), false);
  assert.equal(getWaveDefinition(5).enemies[0].maxHp, 160);
  assert.equal(getWaveDefinition(10).enemies[0].maxHp, 420);

  // Simulate Wave 1 win -> +2 unlocks, wave advances to 2
  const goldBeforeWin = state.gold;
  resolveWaveVictory(state);
  assert.equal(state.wave, 2);
  assert.equal(state.pendingUnlocks, 2);
  assert.equal(state.gold, goldBeforeWin + 9);
  assert.equal(unlockGridCell(state, 0, 2).ok, true);
  assert.equal(state.pendingUnlocks, 1);

  // Wave 3 win -> enters RELIC phase with 3 choices
  state.wave = 3;
  resolveWaveVictory(state);
  assert.equal(state.phase, 'RELIC');
  assert.equal(state.relicChoices.length, 3);
  const chosen = state.relicChoices[0];
  assert.equal(chooseRelic(state, chosen.id).ok, true);
  assert.equal(state.phase, 'PREP');
  assert.equal(state.ownedRelics.length, 1);

  // Wave 10 win -> VICTORY
  state.wave = 10;
  resolveWaveVictory(state);
  assert.equal(state.phase, 'VICTORY');
});

test('Full combat loop resolves Wave 1 victory with starter + purchased weapon', () => {
  const rng = createSeededRng(7);
  const state = createGameState(rng);
  // Add a whetstone next to starter short sword
  placeItem(state.grid, { itemId: 'whetstone', tier: 1, row: 2, col: 3 });

  assert.equal(startWaveCombat(state).ok, true);
  assert.equal(state.phase, 'COMBAT');

  let steps = 0;
  while (state.phase === 'COMBAT' && steps < 300) {
    advanceCombat(state, 0.1);
    steps += 1;
  }
  assert.equal(state.phase, 'PREP');
  assert.equal(state.wave, 2);
  assert.equal(state.pendingUnlocks, 2);
});
