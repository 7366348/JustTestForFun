import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GRID_SIZE,
  getLockedCount,
  getUnlockableCells,
  placeItem,
} from '../src/core/grid.js';
import {
  ITEMS,
  getItemDesc,
  getItemShortDesc,
  getItemSellPrice,
} from '../src/core/items.js';
import {
  createGameState,
  quickBuyShopItem,
  resolveWaveVictory,
  tryBuyShopItemAtCell,
} from '../src/core/gameState.js';
import { createStorageManager, deserializeRunState, serializeRunState } from '../src/core/storage.js';
import { createDetailScene, getDetailLayout, GRID_X, GRID_Y, CELL_SIZE } from '../scenes/detail.js';
import { FEED_COMBO_HITS } from '../scenes/feed.js';
import { ENEMY_ART_KINDS, getEnemySvg, getHeroSvg } from '../src/ui/artAssets.js';

function createMockStorage() {
  const map = new Map();
  return createStorageManager({
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  });
}

test('Round 8 #1: pendingUnlocks strictly clamps to lockedCount on wave victory and deserialization (0 when 5x5 is full)', () => {
  const state = createGameState(() => 0.3);
  // Unlock all 25 cells
  for (let r = 0; r < GRID_SIZE; r += 1) {
    for (let c = 0; c < GRID_SIZE; c += 1) {
      state.grid.unlocked[r][c] = true;
    }
  }
  assert.equal(getLockedCount(state.grid), 0);
  assert.equal(getUnlockableCells(state.grid).length, 0);

  // Wave 9 -> Wave 10 victory must keep pendingUnlocks at 0
  state.wave = 9;
  resolveWaveVictory(state);
  assert.equal(state.pendingUnlocks, 0, 'Full 5x5 grid must have 0 pendingUnlocks after wave victory');

  // If only 1 locked cell remains, pendingUnlocks clamps to 1 (not 2)
  state.grid.unlocked[0][0] = false;
  assert.equal(getLockedCount(state.grid), 1);
  state.wave = 8;
  state.pendingUnlocks = 0;
  resolveWaveVictory(state);
  assert.equal(state.pendingUnlocks, 1, 'pendingUnlocks must clamp to remaining lockedCount=1');

  // Corrupted/legacy save with pendingUnlocks=2 on full 5x5 grid clamps to 0 on deserialize
  state.grid.unlocked[0][0] = true;
  const serialized = serializeRunState(state);
  serialized.pendingUnlocks = 2;
  const restored = deserializeRunState(serialized, () => 0.3);
  assert.equal(restored.pendingUnlocks, 0, 'deserializeRunState must clamp pendingUnlocks to lockedCount');
});

test('Round 8 #1b: Bag items can still be selected and sold while pendingUnlocks > 0', () => {
  const storage = createMockStorage();
  const state = createGameState(() => 0.2);
  state.pendingUnlocks = 2;
  placeItem(state.grid, { itemId: 'short_sword', tier: 1, row: 1, col: 1 });
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, storage });
  scene.onEnter();
  assert.equal(scene.getStateSnapshot().pendingUnlocks, 2);
  assert.equal(scene.getStateSnapshot().isUnlockStage, true);

  // Tap item at (1, 1) -> selects bag item
  const cellX = GRID_X + 1 * CELL_SIZE + CELL_SIZE / 2;
  const cellY = GRID_Y + 1 * CELL_SIZE + CELL_SIZE / 2;
  scene.onPointerDown({ x: cellX, y: cellY });
  scene.onPointerUp({ x: cellX, y: cellY });
  assert.ok(scene.getStateSnapshot().selectedInstanceId !== null, 'Bag item should be selectable during unlock stage');

  // Tap inlineSellBtn -> sells tier-1 item immediately even with pendingUnlocks > 0
  const layout = getDetailLayout();
  const goldBefore = scene.getStateSnapshot().gold;
  const countBefore = scene.getStateSnapshot().bagItemCount;
  scene.onPointerDown({ x: layout.inlineSellBtn.x + 20, y: layout.inlineSellBtn.y + 20 });
  assert.equal(scene.getStateSnapshot().bagItemCount, countBefore - 1);
  assert.equal(scene.getStateSnapshot().gold, goldBefore + getItemSellPrice('short_sword', 1));
});

test('Round 8 #2: Shop supports tap-to-buy, tap-empty-cell auto-rotate place, tap-merge, and full-bag one-click merge', () => {
  const state = createGameState(() => 0.25);
  state.gold = 30;
  // Starter short_sword tier 1 is at (2, 2)
  // Slot 0: short_sword tier 1 (mergeable with starter)
  // Slot 1: wooden_shield tier 1 (2x1, can auto-rotate to 1x2)
  state.shop.slots[0] = { offerId: 101, itemId: 'short_sword', tier: 1, cost: 4, sold: false };
  state.shop.slots[1] = { offerId: 102, itemId: 'wooden_shield', tier: 1, cost: 4, sold: false };

  // 1) Tap-to-place wooden_shield on a cell where only 1x2 vertical fits (block right neighbor)
  placeItem(state.grid, { itemId: 'whetstone', tier: 1, row: 1, col: 2 });
  placeItem(state.grid, { itemId: 'hourglass', tier: 1, row: 2, col: 3 });
  // At (1, 3), col 4 is locked, col 2 is occupied -> 2x1 horizontal cannot fit, but 1x2 vertical (rows 1..2, col 3)? (2,3) is occupied.
  // Use (1, 1) and (2, 1): col 2 has whetstone at (1,2) and short_sword at (2,2), col 0 is locked -> ONLY 1x2 vertical fits at (1,1)!
  const autoRotRes = tryBuyShopItemAtCell(state, 1, 1, 1);
  assert.equal(autoRotRes.ok, true, 'Should auto-rotate 2x1 shield to 1x2 when horizontal does not fit');
  assert.equal(autoRotRes.item.rotated, true);

  // 2) Fill every remaining unlocked cell in the 3x3 center so bag is 100% full
  placeItem(state.grid, { itemId: 'money_pouch', tier: 1, row: 1, col: 3 });
  placeItem(state.grid, { itemId: 'money_pouch', tier: 1, row: 3, col: 1 });
  placeItem(state.grid, { itemId: 'money_pouch', tier: 1, row: 3, col: 2 });
  placeItem(state.grid, { itemId: 'money_pouch', tier: 1, row: 3, col: 3 });

  // Bag is completely full (9/9 cells occupied), yet quickBuyShopItem on slot 0 (short_sword) MUST succeed via 2-in-1 merge!
  const mergeRes = quickBuyShopItem(state, 0);
  assert.equal(mergeRes.ok, true, 'One-click merge should succeed even when bag is 100% full');
  assert.equal(mergeRes.merged, true);
  assert.equal(mergeRes.item.tier, 2);
});

test('Round 8 #3: Rotate button is disabled for square items, enabled for non-square items, and 2★/3★ sell requires 2-step confirmation', () => {
  const storage = createMockStorage();
  const state = createGameState(() => 0.25);
  // Starter short_sword (1x1 square) at (2, 2); upgrade it to 2★
  state.grid.items[0].tier = 2;
  // Place poison_dagger (1x2 non-square) at (1, 1)
  placeItem(state.grid, { itemId: 'poison_dagger', tier: 1, row: 1, col: 1 });
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, storage });
  scene.onEnter();
  const layout = getDetailLayout();

  // Select 1x1 square short_sword (2★) at (2, 2)
  const sqX = GRID_X + 2 * CELL_SIZE + CELL_SIZE / 2;
  const sqY = GRID_Y + 2 * CELL_SIZE + CELL_SIZE / 2;
  scene.onPointerDown({ x: sqX, y: sqY });
  scene.onPointerUp({ x: sqX, y: sqY });
  assert.equal(scene.getStateSnapshot().canRotateSelected, false, 'Square 1x1 item must disable rotate button');

  // First click on inlineSellBtn for 2★ item -> enters confirm state, does NOT sell yet
  const countBefore = scene.getStateSnapshot().bagItemCount;
  scene.onPointerDown({ x: layout.inlineSellBtn.x + 20, y: layout.inlineSellBtn.y + 20 });
  assert.equal(scene.getStateSnapshot().bagItemCount, countBefore, 'First sell click on 2★ item must not sell immediately');
  assert.equal(scene.getStateSnapshot().sellConfirmInstanceId, 1);

  // Waiting > 3s expires confirm state
  scene.update(3.2);
  assert.equal(scene.getStateSnapshot().sellConfirmInstanceId, null);

  // Two clicks within 3s confirms sale of 2★ item
  scene.onPointerDown({ x: layout.inlineSellBtn.x + 20, y: layout.inlineSellBtn.y + 20 });
  scene.update(0.5);
  scene.onPointerDown({ x: layout.inlineSellBtn.x + 20, y: layout.inlineSellBtn.y + 20 });
  assert.equal(scene.getStateSnapshot().bagItemCount, countBefore - 1, 'Second click within 3s must complete 2★ sale');

  // Select 1x2 non-square poison_dagger at (1, 1) -> rotate button enabled!
  const dgX = GRID_X + 1 * CELL_SIZE + CELL_SIZE / 2;
  const dgY = GRID_Y + 1 * CELL_SIZE + CELL_SIZE / 2;
  scene.onPointerDown({ x: dgX, y: dgY });
  scene.onPointerUp({ x: dgX, y: dgY });
  assert.equal(scene.getStateSnapshot().canRotateSelected, true, 'Non-square 1x2 item must enable rotate button');
});

test('Round 8 #4 & #5 & #7: Tier-aware item descriptions, Feed combo t=0, and dark-fantasy SVG polish', () => {
  // Multi-tier dynamic descriptions match real numeric tables
  assert.equal(getItemShortDesc('whetstone', 1), '十字武器 +35%伤 / +15%暴');
  assert.equal(getItemShortDesc('whetstone', 2), '十字武器 +55%伤 / +25%暴');
  assert.equal(getItemShortDesc('whetstone', 3), '十字武器 +85%伤 / +38%暴');
  assert.ok(getItemDesc('whetstone', 3).includes('+85%') && getItemDesc('whetstone', 3).includes('+38%'));

  assert.equal(getItemShortDesc('hourglass', 1), '左右装备触发加速 +30%');
  assert.equal(getItemShortDesc('hourglass', 2), '左右装备触发加速 +50%');
  assert.equal(getItemShortDesc('hourglass', 3), '左右装备触发加速 +75%');

  assert.equal(getItemShortDesc('money_pouch', 1), '每波 +3G · 邻接武器暴击 +1G');
  assert.equal(getItemShortDesc('money_pouch', 2), '每波 +6G · 邻接武器暴击 +2G');
  assert.equal(getItemShortDesc('money_pouch', 3), '每波 +10G · 邻接武器暴击 +4G');

  for (const id of Object.keys(ITEMS)) {
    for (const tier of [1, 2, 3]) {
      assert.ok(getItemShortDesc(id, tier).length > 0);
      assert.ok(getItemDesc(id, tier).length > 0);
    }
  }

  // Feed combo hit 1 triggers immediately at t=0 so combat copy is never contradictory
  assert.equal(FEED_COMBO_HITS[0].t, 0.0);

  // Dark-fantasy Hero & all early/mid monsters have no thick dark-ink cartoon outlines
  const thickDarkOutline = /stroke="#090D16"\s+stroke-width="[34]/;
  const heroSvg = getHeroSvg();
  assert.ok(!thickDarkOutline.test(heroSvg), 'Hero SVG should not use thick dark-ink cartoon outlines');
  for (const kind of ENEMY_ART_KINDS) {
    const svg = getEnemySvg(kind);
    assert.ok(!thickDarkOutline.test(svg), `Enemy ${kind} should not use thick dark-ink cartoon outlines`);
  }
});
