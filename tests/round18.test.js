import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { createCombatState, stepCombat } from '../src/core/combat.js';
import { createGameState, chooseRelic } from '../src/core/gameState.js';
import { GRID_SIZE, createGrid, placeItem } from '../src/core/grid.js';
import { RELICS, createRelicMods } from '../src/core/relics.js';
import {
  SAVE_VERSION,
  createStorageManager,
  deserializeRunState,
  serializeRunState,
} from '../src/core/storage.js';
import { computeSynergies } from '../src/core/synergy.js';
import {
  CELL_SIZE,
  GRID_X,
  GRID_Y,
  createDetailScene,
  getDetailLayout,
} from '../scenes/detail.js';

function createMockStorage() {
  const map = new Map();
  let saveCount = 0;
  const backend = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      saveCount += 1;
      map.set(k, String(v));
    },
    removeItem: (k) => map.delete(k),
  };
  const mgr = createStorageManager(backend);
  mgr.getSaveCount = () => saveCount;
  return mgr;
}

test('Round 18 #1: spiked_carapace applies +5 thorns globally without thornmail and avoids double-counting with multiple thornmails', () => {
  const spiked = RELICS.find((r) => r.id === 'spiked_carapace');
  assert.ok(spiked, 'spiked_carapace relic must exist');

  const relicMods = createRelicMods();
  spiked.apply(relicMods, null);
  assert.equal(relicMods.thornsBonus, 5);
  assert.equal(relicMods.startShield, 10);

  // Case A: 0 thornmails -> 5 thorns (10 reflected when shielded, 5 without shield)
  const grid0 = createGrid();
  placeItem(grid0, { itemId: 'short_sword', row: 2, col: 2, rotated: false, tier: 1 });
  const combat0 = createCombatState({
    grid: grid0,
    wave: 1,
    playerHp: 100,
    playerMaxHp: 100,
    relicMods,
    rng: () => 0.99,
    customWaveDef: {
      title: '测试靶子',
      type: 'normal',
      enemies: [
        { uid: 'e1', name: '测试敌', kind: 'goblin', hp: 200, maxHp: 200, shield: 0, attack: 12, cooldown: 1.0, cdProgress: 0.95, poison: 0 },
      ],
    },
  });
  assert.equal(combat0.player.totalThorns, 5, '0 thornmails + spiked_carapace should give 5 totalThorns');
  assert.equal(combat0.player.shield, 10, 'spiked_carapace should grant 10 startShield');

  // First enemy hit occurs while player has 10 shield -> doubled thorns = 10
  const evts1 = stepCombat(combat0, 0.06);
  const thornsEvt1 = evts1.find((e) => e.type === 'thorns');
  assert.ok(thornsEvt1, 'Thorns event must fire even with 0 thornmails');
  assert.equal(thornsEvt1.amount, 10, 'With shield, 5 thorns must reflect 10 damage');
  assert.equal(thornsEvt1.doubled, true);
  assert.equal(combat0.player.shield, 0, 'Enemy attack of 12 breaks the 10 shield');

  // Second enemy hit occurs with 0 shield -> undoubled thorns = 5
  combat0.enemies[0].cdProgress = 0.95;
  const evts2 = stepCombat(combat0, 0.06);
  const thornsEvt2 = evts2.find((e) => e.type === 'thorns');
  assert.ok(thornsEvt2);
  assert.equal(thornsEvt2.amount, 5, 'Without shield, 5 thorns must reflect 5 damage');
  assert.equal(thornsEvt2.doubled, false);

  // Case B: 1 thornmail (1★ = 6) -> 11 totalThorns; item synergy stats keep base 6
  const grid1 = createGrid();
  const tm1 = placeItem(grid1, { itemId: 'thornmail', row: 1, col: 1, rotated: false, tier: 1 }).item;
  const syn1 = computeSynergies(grid1, relicMods);
  assert.equal(syn1.statsById.get(tm1.instanceId).thorns, 6, 'computeSynergies must not add global thornsBonus per item');
  const combat1 = createCombatState({
    grid: grid1,
    wave: 1,
    playerHp: 100,
    playerMaxHp: 100,
    relicMods,
  });
  assert.equal(combat1.player.totalThorns, 11, '1 thornmail (6) + spiked_carapace (5) should give 11 totalThorns');

  // Case C: 2 thornmails (1★ = 6 each, 2x2 each) -> 17 totalThorns (NOT 22)
  const grid2 = createGrid();
  for (let r = 0; r < GRID_SIZE; r += 1) {
    for (let c = 0; c < GRID_SIZE; c += 1) {
      grid2.unlocked[r][c] = true;
    }
  }
  const pA = placeItem(grid2, { itemId: 'thornmail', row: 0, col: 0, rotated: false, tier: 1, allowMerge: false });
  const pB = placeItem(grid2, { itemId: 'thornmail', row: 0, col: 2, rotated: false, tier: 1, allowMerge: false });
  assert.equal(pA.ok, true);
  assert.equal(pB.ok, true);
  const combat2 = createCombatState({
    grid: grid2,
    wave: 1,
    playerHp: 100,
    playerMaxHp: 100,
    relicMods,
  });
  assert.equal(combat2.player.totalThorns, 17, '2 thornmails (6+6) + spiked_carapace (5) should give 17 totalThorns, not 22');
});

test('Round 18 #2 & #3: Locked-cell toast is accurate and full 5x5 bag quick-buy omits unlock advice', () => {
  // Case A: Default grid (has locked cells) filled completely in unlocked 3x3
  const storageA = createMockStorage();
  const stateA = createGameState(() => 0.25);
  stateA.gold = 50;
  // Fill all 9 unlocked cells (1..3, 1..3) with 1x1 whetstones (short_sword is already at 2,2)
  for (let r = 1; r <= 3; r += 1) {
    for (let c = 1; c <= 3; c += 1) {
      if (r === 2 && c === 2) continue;
      placeItem(stateA.grid, { itemId: 'whetstone', row: r, col: c, rotated: false, tier: 1, allowMerge: false });
    }
  }
  stateA.shop.slots[0] = { offerId: 801, itemId: 'greatsword', tier: 1, cost: 5, sold: false };
  storageA.saveRun(stateA);

  const sceneA = createDetailScene({ switchScene: () => {}, storage: storageA });
  sceneA.onEnter();
  const layout = getDetailLayout();

  // Locked cell toast check
  sceneA.onPointerDown({ x: GRID_X + 10, y: GRID_Y + 10 });
  assert.equal(sceneA.getStateSnapshot().toastText, '每波胜利后可免费扩建 2 格背包');

  // Select shop slot 0 then click inlineQuickBuyBtn -> mentions 扩格
  const card0 = layout.shopCards[0];
  sceneA.onPointerDown({ x: card0.x + 20, y: card0.y + 30 });
  sceneA.onPointerUp({ x: card0.x + 20, y: card0.y + 30 });
  sceneA.onPointerDown({ x: layout.inlineQuickBuyBtn.x + 20, y: layout.inlineQuickBuyBtn.y + 10 });
  assert.equal(sceneA.getStateSnapshot().toastText, '背包空间不足，请先扩格、调整摆放或出售装备');

  // Double-tap shop slot 0 -> also mentions 扩格
  sceneA.onPointerDown({ x: card0.x + 20, y: card0.y + 30 });
  sceneA.onPointerUp({ x: card0.x + 20, y: card0.y + 30 });
  assert.equal(sceneA.getStateSnapshot().toastText, '背包空间不足，请先扩格、调整摆放或出售装备');

  // Case B: Full 5x5 bag (25/25 unlocked) completely filled -> must NOT tell player to unlock cells
  const storageB = createMockStorage();
  const stateB = createGameState(() => 0.25);
  stateB.gold = 50;
  for (let r = 0; r < GRID_SIZE; r += 1) {
    for (let c = 0; c < GRID_SIZE; c += 1) {
      stateB.grid.unlocked[r][c] = true;
      if (r === 2 && c === 2) continue;
      placeItem(stateB.grid, { itemId: 'whetstone', row: r, col: c, rotated: false, tier: 1, allowMerge: false });
    }
  }
  stateB.shop.slots[0] = { offerId: 802, itemId: 'greatsword', tier: 1, cost: 5, sold: false };
  storageB.saveRun(stateB);

  const sceneB = createDetailScene({ switchScene: () => {}, storage: storageB });
  sceneB.onEnter();

  // Select shop slot 0 then click inlineQuickBuyBtn -> omits 扩格
  sceneB.onPointerDown({ x: card0.x + 20, y: card0.y + 30 });
  sceneB.onPointerUp({ x: card0.x + 20, y: card0.y + 30 });
  sceneB.onPointerDown({ x: layout.inlineQuickBuyBtn.x + 20, y: layout.inlineQuickBuyBtn.y + 10 });
  assert.equal(sceneB.getStateSnapshot().toastText, '背包空间不足，请先调整摆放或出售装备');

  // Double-tap shop slot 0 -> also omits 扩格
  sceneB.onPointerDown({ x: card0.x + 20, y: card0.y + 30 });
  sceneB.onPointerUp({ x: card0.x + 20, y: card0.y + 30 });
  assert.equal(sceneB.getStateSnapshot().toastText, '背包空间不足，请先调整摆放或出售装备');
});

test('Round 18 #4 & #5: Boss victory checks combat.waveType === "boss" and getStateSnapshot has single merged activeFloats', () => {
  const detailSrc = fs.readFileSync(path.resolve('scenes/detail.js'), 'utf8');
  assert.equal(detailSrc.includes('game.combat?.isBoss'), false, 'Dead game.combat?.isBoss check must be removed');
  assert.ok(detailSrc.includes("game.combat?.waveType === 'boss'"), 'Must check game.combat?.waveType === "boss"');

  const activeFloatsMatches = detailSrc.match(/^\s*activeFloats:/gm) || [];
  assert.equal(activeFloatsMatches.length, 1, 'getStateSnapshot must have exactly one activeFloats property');

  // Verify runtime boss_shatter SFX plays on wave 10 boss victory and activeFloats includes all fields during combat
  const played = [];
  const audio = { play: (name) => played.push(name) };
  const storage = createMockStorage();
  const state = createGameState(() => 0.1);
  state.wave = 10;
  state.hp = 500;
  state.maxHp = 500;
  // Give player high-tier greatswords to defeat boss cleanly
  placeItem(state.grid, { itemId: 'greatsword', row: 1, col: 1, rotated: false, tier: 3 });
  placeItem(state.grid, { itemId: 'greatsword', row: 1, col: 3, rotated: false, tier: 3 });
  placeItem(state.grid, { itemId: 'whetstone', row: 1, col: 2, rotated: false, tier: 3 });
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, storage, audio });
  scene.onEnter();
  const layout = getDetailLayout();
  scene.onPointerDown({ x: layout.battleBtn.x + 20, y: layout.battleBtn.y + 15 });

  let checkedFloatShape = false;
  for (let i = 0; i < 600; i += 1) {
    scene.update(0.05);
    const snap = scene.getStateSnapshot();
    if (!checkedFloatShape && snap.activeFloats.length > 0) {
      const f = snap.activeFloats[0];
      assert.equal(typeof f.x, 'number');
      assert.equal(typeof f.y, 'number');
      assert.equal(typeof f.text, 'string');
      assert.equal(typeof f.lane, 'string');
      assert.equal(typeof f.category, 'string');
      assert.ok('minY' in f, 'activeFloats entry must expose minY');
      checkedFloatShape = true;
    }
    if (snap.phase === 'VICTORY') break;
  }

  assert.equal(checkedFloatShape, true, 'Should observe activeFloats with merged fields during combat');
  assert.ok(played.includes('boss_shatter'), 'Boss wave victory must trigger boss_shatter SFX');
});

test('Round 18 #6: deserializeRunState rejects out-of-bounds, locked-cell, and overlapping items and deduplicates instanceIds', () => {
  const base = createGameState(() => 0.5);
  const raw = serializeRunState(base);

  // Tamper with saved grid items:
  // 1) Valid 1x1 short_sword at (2,2) with id 5
  // 2) Duplicate id 5 at valid (1,1) -> should be kept with reassigned unique id
  // 3) Out-of-bounds multi-cell greatsword (1x3) at (3,3) -> extends to row 5 -> must be rejected
  // 4) Locked-cell item at (0,0) -> must be rejected
  // 5) Overlapping item at (2,2) -> must be rejected
  raw.version = SAVE_VERSION;
  raw.grid.items = [
    { instanceId: 5, itemId: 'short_sword', tier: 1, row: 2, col: 2, rotated: false },
    { instanceId: 5, itemId: 'whetstone', tier: 1, row: 1, col: 1, rotated: false },
    { instanceId: 9, itemId: 'greatsword', tier: 1, row: 3, col: 3, rotated: false },
    { instanceId: 10, itemId: 'short_sword', tier: 1, row: 0, col: 0, rotated: false },
    { instanceId: 11, itemId: 'poison_dagger', tier: 1, row: 2, col: 2, rotated: false },
  ];
  raw.grid.nextInstanceId = 3; // Intentionally too small

  const restored = deserializeRunState(raw);
  assert.ok(restored, 'Tampered save should still deserialize valid items cleanly');
  assert.equal(restored.grid.items.length, 2, 'Only the 2 non-overlapping valid items should survive');

  const ids = restored.grid.items.map((it) => it.instanceId);
  assert.equal(new Set(ids).size, 2, 'Restored instanceIds must be strictly unique');
  const maxRestoredId = Math.max(...ids);
  assert.ok(
    restored.grid.nextInstanceId > maxRestoredId,
    `nextInstanceId (${restored.grid.nextInstanceId}) must be > max restored id (${maxRestoredId})`
  );
});

test('Round 18 #7: Detail scene onExit() cleans transient interaction state and persists; battleBtn clears active drag', () => {
  const storage = createMockStorage();
  const state = createGameState(() => 0.25);
  state.pendingUnlocks = 2;
  // Upgrade starter sword to 2★ so sell requires 2-step confirmation
  state.grid.items[0].tier = 2;
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, storage });
  scene.onEnter();
  const layout = getDetailLayout();

  // Arm unlockSkipConfirmTimer, sellConfirm, and active drag
  scene.onPointerDown({ x: layout.battleBtn.x + 20, y: layout.battleBtn.y + 15 });
  assert.equal(scene.getStateSnapshot().unlockSkipConfirmPending, true);

  const c22x = GRID_X + 2 * CELL_SIZE + CELL_SIZE / 2;
  const c22y = GRID_Y + 2 * CELL_SIZE + CELL_SIZE / 2;
  scene.onPointerDown({ x: c22x, y: c22y });
  scene.onPointerUp({ x: c22x, y: c22y });
  scene.onPointerDown({ x: layout.inlineSellBtn.x + 20, y: layout.inlineSellBtn.y + 10 });
  assert.ok(scene.getStateSnapshot().sellConfirmInstanceId !== null);

  // Start dragging the bag item
  scene.onPointerDown({ x: c22x, y: c22y });
  scene.onPointerMove({ x: c22x + 30, y: c22y + 30 });
  assert.equal(scene.getStateSnapshot().isDragging, true);

  const savesBeforeExit = storage.getSaveCount();
  assert.equal(typeof scene.onExit, 'function', 'Detail scene must expose onExit()');
  scene.onExit();

  const snapAfterExit = scene.getStateSnapshot();
  assert.equal(snapAfterExit.isDragging, false, 'onExit must clear drag');
  assert.equal(snapAfterExit.hasSnapBack, false, 'onExit must clear snapBack');
  assert.equal(snapAfterExit.unlockSkipConfirmPending, false, 'onExit must clear unlockSkipConfirmTimer');
  assert.equal(snapAfterExit.sellConfirmInstanceId, null, 'onExit must clear sellConfirm');
  assert.ok(storage.getSaveCount() > savesBeforeExit, 'onExit must persist state');
});

test('Round 18 #8: Particle velocity damping in detail.js and feed.js is dt-based (frame-rate independent)', () => {
  const detailSrc = fs.readFileSync(path.resolve('scenes/detail.js'), 'utf8');
  const feedSrc = fs.readFileSync(path.resolve('scenes/feed.js'), 'utf8');

  assert.equal(detailSrc.includes('p.vx *= 0.93;'), false, 'detail.js must not use fixed per-frame damping');
  assert.ok(detailSrc.includes('Math.pow(0.93, dt * 60)'), 'detail.js must use dt-based exponential damping');

  assert.equal(feedSrc.includes('p.vx *= 0.94;'), false, 'feed.js must not use fixed per-frame vx damping');
  assert.equal(feedSrc.includes('p.vy *= 0.95;'), false, 'feed.js must not use fixed per-frame vy damping');
  assert.ok(feedSrc.includes('Math.pow(0.94, dt * 60)'), 'feed.js must use dt-based vx damping');
  assert.ok(feedSrc.includes('Math.pow(0.95, dt * 60)'), 'feed.js must use dt-based vy damping');

  // Mathematical equivalence: 2 frames at 120Hz === 1 frame at 60Hz
  const oneFrame60 = Math.pow(0.93, (1 / 60) * 60);
  const twoFrames120 = Math.pow(0.93, (1 / 120) * 60) * Math.pow(0.93, (1 / 120) * 60);
  assert.ok(Math.abs(oneFrame60 - twoFrames120) < 1e-12);
});

test('Round 18 #9: golden_compass immediate +10G is counted in runStats.totalGoldEarned', () => {
  const state = createGameState(() => 0.5);
  const compass = RELICS.find((r) => r.id === 'golden_compass');
  assert.ok(compass, 'golden_compass relic must exist');

  state.phase = 'RELIC';
  state.relicChoices = [compass];
  const goldBefore = state.gold;
  const totalEarnedBefore = state.runStats.totalGoldEarned;

  const res = chooseRelic(state, 'golden_compass');
  assert.equal(res.ok, true);
  assert.equal(state.gold, goldBefore + 10);
  assert.equal(state.runStats.totalGoldEarned, totalEarnedBefore + 10);

  // Calling apply(mods, null) during deserialization must remain safe
  const mods = createRelicMods();
  assert.doesNotThrow(() => compass.apply(mods, null));
  assert.equal(mods.waveGoldBonus, 4);
});
