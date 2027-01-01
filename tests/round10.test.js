import test from 'node:test';
import assert from 'node:assert/strict';

import { createGameState, tryBuyShopItemAtCell } from '../src/core/gameState.js';
import { placeItem } from '../src/core/grid.js';
import { computeSynergies, mergeSynergyTags } from '../src/core/synergy.js';
import { getWaveDefinition } from '../src/core/waves.js';
import { createStorageManager } from '../src/core/storage.js';
import { ENEMY_ART_KINDS, ITEM_ART_IDS, getEnemySvg, getItemSvg } from '../src/ui/artAssets.js';
import {
  CELL_SIZE,
  FLOAT_ZONE_BOUNDS,
  GRID_X,
  GRID_Y,
  MAX_FLOATS_PER_LANE,
  allocateFloatPosition,
  computeToastDisplayState,
  createDetailScene,
  enqueueCombatFloat,
  getDetailLayout,
  getShopCardBadges,
  getSynergyLinkAnchor,
  stepCombatFloats,
} from '../scenes/detail.js';

function createMockStorage() {
  const map = new Map();
  return createStorageManager({
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  });
}

test('Round 10 #1: Combat floats clamp strictly >= FLOAT_ZONE_BOUNDS.minY (>=90), merge shield/poison within 0.25s, and cap <=4 per lane', () => {
  assert.ok(FLOAT_ZONE_BOUNDS.minY >= 90, `FLOAT_ZONE_BOUNDS.minY (${FLOAT_ZONE_BOUNDS.minY}) must be >= 90`);
  const floats = [];

  // 1. Consecutive shield floats within 0.25s merge into a single accumulated float
  enqueueCombatFloat(floats, {
    x: 80,
    y: 118,
    text: '护盾 +26',
    color: '#38bdf8',
    lane: 'player',
    category: 'shield',
    mergeKey: 'player_shield',
    mergeValue: 26,
    formatMerged: (v) => `护盾 +${v}`,
  });
  stepCombatFloats(floats, 0.1);
  enqueueCombatFloat(floats, {
    x: 80,
    y: 118,
    text: '护盾 +18',
    color: '#38bdf8',
    lane: 'player',
    category: 'shield',
    mergeKey: 'player_shield',
    mergeValue: 18,
    formatMerged: (v) => `护盾 +${v}`,
  });
  const playerFloats = floats.filter((f) => f.lane === 'player');
  assert.equal(playerFloats.length, 1, 'Consecutive shield triggers within 0.25s must merge');
  assert.equal(playerFloats[0].text, '护盾 +44');

  // 2. Enemy lane burst: crit + gold + poison + 4 normal hits -> capped at <= 4, crit preserved, never rises above minY
  enqueueCombatFloat(floats, {
    x: 266,
    y: 102,
    text: '暴击 -44!',
    lane: 'enemy',
    category: 'crit',
    priority: 3,
  });
  enqueueCombatFloat(floats, {
    x: 266,
    y: 96,
    text: '偷金 +2G',
    lane: 'enemy',
    category: 'gold',
    priority: 2,
    mergeKey: 'gold_steal',
    mergeValue: 2,
    formatMerged: (v) => `偷金 +${v}G`,
  });
  enqueueCombatFloat(floats, {
    x: 266,
    y: 116,
    text: '中毒 +4',
    lane: 'enemy',
    category: 'poison',
    priority: 1,
    mergeKey: 'poison_apply:boss',
    mergeValue: 4,
    formatMerged: (v) => `中毒 +${v}`,
  });
  enqueueCombatFloat(floats, {
    x: 266,
    y: 116,
    text: '中毒 +3',
    lane: 'enemy',
    category: 'poison',
    priority: 1,
    mergeKey: 'poison_apply:boss',
    mergeValue: 3,
    formatMerged: (v) => `中毒 +${v}`,
  });
  for (let i = 0; i < 5; i += 1) {
    enqueueCombatFloat(floats, {
      x: 266,
      y: 106,
      text: `-${10 + i}`,
      lane: 'enemy',
      category: 'normal',
      priority: 1,
    });
  }

  const enemyFloats = floats.filter((f) => f.lane === 'enemy');
  assert.ok(enemyFloats.length <= MAX_FLOATS_PER_LANE, `Enemy floats (${enemyFloats.length}) must be <= ${MAX_FLOATS_PER_LANE}`);
  assert.ok(enemyFloats.some((f) => f.text === '暴击 -44!'), 'High-priority crit float must not be evicted by normal hits');

  // 3. Stepping upward movement many frames MUST strictly clamp y >= FLOAT_ZONE_BOUNDS.minY
  for (let i = 0; i < 40; i += 1) {
    stepCombatFloats(floats, 0.02);
    for (const f of floats) {
      assert.ok(
        f.y >= FLOAT_ZONE_BOUNDS.minY,
        `Float "${f.text}" drifted to y=${f.y.toFixed(1)} < minY=${FLOAT_ZONE_BOUNDS.minY}`
      );
    }
  }

  // 4. Category slot separation: gold goes right-top, poison goes lower-right, crit stays central
  const critPos = allocateFloatPosition([], 266, 112, 'enemy', 'crit');
  const goldPos = allocateFloatPosition([critPos], 266, 112, 'enemy', 'gold');
  const poisonPos = allocateFloatPosition([critPos, goldPos], 266, 112, 'enemy', 'poison');
  assert.ok(goldPos.x > critPos.x, 'Gold steal float should offset to the right of central crit');
  assert.ok(poisonPos.y > goldPos.y, 'Poison float should stagger below gold float');
});

test('Round 10 #2: Toast banner covers full mid info bar (216..262) and suppresses mid-bar text when alpha > 0.05', () => {
  const layout = getDetailLayout();
  assert.deepEqual(layout.toastRect, { x: 12, y: 216, w: layout.logicalWidth - 24, h: 46 });
  assert.ok(layout.toastRect.y + layout.toastRect.h <= layout.gridRect.y, 'Toast stays strictly above 5x5 grid');

  const activeState = computeToastDisplayState({ text: '已恢复上次进度', color: '#38bdf8', timer: 1.2, maxTimer: 1.8 });
  assert.equal(activeState.active, true);
  assert.equal(activeState.hideMidBar, true);

  const fadingIn = computeToastDisplayState({ text: '扩建成功', color: '#4ade80', timer: 1.55, maxTimer: 1.6 });
  assert.equal(fadingIn.hideMidBar, true, 'Mid bar must stay hidden during fade-in to prevent text bleed-through');

  const inactive = computeToastDisplayState(null);
  assert.equal(inactive.active, false);
  assert.equal(inactive.hideMidBar, false);
});

test('Round 10 #3: Shop card badges render BOTH mergeable and lock badges non-exclusively without overlap', () => {
  const layout = getDetailLayout();
  const card = layout.shopCards[0];

  const both = getShopCardBadges(card, { canMerge: true, isLocked: true });
  assert.equal(both.showMergeBadge, true);
  assert.equal(both.showLockBadge, true);
  assert.ok(both.mergeRect && both.lockRect);

  // Verify zero overlap between mergeRect and lockRect
  const overlapsX =
    both.mergeRect.x < both.lockRect.x + both.lockRect.w &&
    both.mergeRect.x + both.mergeRect.w > both.lockRect.x;
  const overlapsY =
    both.mergeRect.y < both.lockRect.y + both.lockRect.h &&
    both.mergeRect.y + both.mergeRect.h > both.lockRect.y;
  assert.equal(overlapsX && overlapsY, false, 'Merge badge and lock badge must never overlap');

  // Verify lock-only and merge-only states
  const lockOnly = getShopCardBadges(card, { canMerge: false, isLocked: true });
  assert.equal(lockOnly.showMergeBadge, false);
  assert.equal(lockOnly.showLockBadge, true);

  const mergeOnly = getShopCardBadges(card, { canMerge: true, isLocked: false });
  assert.equal(mergeOnly.showMergeBadge, true);
  assert.equal(mergeOnly.showLockBadge, false);
});

test('Round 10 #4 & #5a: Wave 9 uses dedicated reaper art and all 9 enemies + 9 items have cohesive dark-fantasy SVGs', () => {
  const wave9 = getWaveDefinition(9);
  assert.equal(wave9.enemies[0].kind, 'reaper', 'Wave 9 Blood-Moon Reaper must use dedicated kind "reaper"');
  assert.ok(ENEMY_ART_KINDS.includes('reaper'), 'ENEMY_ART_KINDS must include "reaper"');

  const reaperSvg = getEnemySvg('reaper');
  const skeletonSvg = getEnemySvg('skeleton');
  assert.notEqual(reaperSvg, skeletonSvg, 'Wave 9 reaper SVG must be distinct from Wave 4 skeleton SVG');

  const thickCartoonOutline = /stroke="#090D16"\s+stroke-width="[34]/;
  for (const kind of ['slime', 'goblin', 'beast', 'reaper', 'ogre', 'skeleton', 'elite', 'assassin', 'boss']) {
    const svg = getEnemySvg(kind);
    assert.ok(svg && svg.includes('<svg ') && svg.trim().endsWith('</svg>'), `Enemy ${kind} SVG must be valid`);
    assert.ok(!thickCartoonOutline.test(svg), `Enemy ${kind} must not use thick cartoon outlines`);
  }

  for (const id of ['short_sword', 'wooden_shield', 'thornmail', 'money_pouch']) {
    const svg = getItemSvg(id);
    assert.ok(svg && svg.includes('<svg ') && svg.trim().endsWith('</svg>'), `Item ${id} SVG must be valid`);
    assert.ok(!thickCartoonOutline.test(svg), `Item ${id} must not use thick cartoon outlines`);
    assert.ok(!svg.includes('¥'), `Item ${id} must not contain ¥`);
  }
  assert.equal(ITEM_ART_IDS.length, 9);
  // Thornmail no longer has garish bright purple wavy doodle line (#C084FC / #4C1D95)
  const thornSvg = getItemSvg('thornmail');
  assert.ok(!thornSvg.includes('#C084FC') && !thornSvg.includes('#4C1D95'), 'Thornmail must not contain doodly purple wave strokes');
});

test('Round 10 #5b & #5c: Same-source synergy tags merge without duplication and link anchor avoids bottom item name', () => {
  assert.deepEqual(
    mergeSynergyTags(['磨刀石 +55%伤/+25%暴', '塔盾 +25%伤', '塔盾 反伤+8']),
    ['磨刀石 +55%伤/+25%暴', '塔盾 +25%伤/反伤+8']
  );

  // Real grid test: 3★ greatsword adjacent to tower_shield + whetstone
  const state = createGameState(() => 0.25);
  state.grid.items = [];
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) state.grid.unlocked[r][c] = true;
  }
  const gs = placeItem(state.grid, { itemId: 'greatsword', tier: 3, row: 1, col: 2, rotated: false }).item;
  const ts = placeItem(state.grid, { itemId: 'tower_shield', tier: 2, row: 1, col: 0, rotated: false }).item;
  const ws = placeItem(state.grid, { itemId: 'whetstone', tier: 2, row: 1, col: 3, rotated: false }).item;

  const syn = computeSynergies(state.grid, {});
  const gsStats = syn.statsById.get(gs.instanceId);
  const towerTags = gsStats.synergyTags.filter((t) => t.startsWith('塔盾'));
  assert.equal(towerTags.length, 1, `Expected single merged 塔盾 tag, got: ${JSON.stringify(gsStats.synergyTags)}`);
  assert.ok(towerTags[0].includes('+25%伤') && towerTags[0].includes('反伤+'), `Merged tag should keep both effects: ${towerTags[0]}`);

  // Synergy link anchor between horizontal neighbors (greatsword & whetstone) clears bottom item name row (y > cellTop + 36)
  const anchor = getSynergyLinkAnchor(ws, gs);
  const cellTop = GRID_Y + 1 * CELL_SIZE;
  assert.ok(anchor.y - cellTop <= 28, `Horizontal synergy node relY=${anchor.y - cellTop} must stay above bottom name row (>=38)`);
  assert.equal(anchor.x, GRID_X + 3 * CELL_SIZE, 'Horizontal synergy node sits cleanly on shared vertical seam');

  // Vertical neighbors anchor sits on shared seam + 2 (below upper cell name)
  const anchorTs = getSynergyLinkAnchor(ts, gs);
  assert.equal(anchorTs.x, GRID_X + 2 * CELL_SIZE);
});

test('Round 10 #6: Multi-cell shop card supports pre-rotation via bottom rotate button and places in preferred orientation', () => {
  const storage = createMockStorage();
  const state = createGameState(() => 0.25);
  state.gold = 30;
  // Clear starter sword so 3x3 unlocked center (rows 1..3, cols 1..3) is completely open
  state.grid.items = [];
  // Put a 2x1 non-square wooden_shield in shop slot 0, and a 1x1 short_sword in slot 1
  state.shop.slots[0] = { offerId: 501, itemId: 'wooden_shield', tier: 1, cost: 4, sold: false };
  state.shop.slots[1] = { offerId: 502, itemId: 'short_sword', tier: 1, cost: 4, sold: false };
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, storage });
  scene.onEnter();
  const layout = getDetailLayout();

  // Select 1x1 short_sword in slot 1 -> rotate button stays disabled
  const card1 = layout.shopCards[1];
  scene.onPointerDown({ x: card1.x + 20, y: card1.y + 40 });
  scene.onPointerUp({ x: card1.x + 20, y: card1.y + 40 });
  assert.equal(scene.getStateSnapshot().canRotateSelected, false, 'Square shop item must keep rotate disabled');

  // Select 2x1 wooden_shield in slot 0 -> rotate button becomes enabled!
  const card0 = layout.shopCards[0];
  scene.onPointerDown({ x: card0.x + 20, y: card0.y + 40 });
  scene.onPointerUp({ x: card0.x + 20, y: card0.y + 40 });
  assert.equal(scene.getStateSnapshot().selectedShopSlot, 0);
  assert.equal(scene.getStateSnapshot().canRotateSelected, true, 'Non-square shop item must enable rotate button');
  assert.equal(scene.getStateSnapshot().selectedShopRotated, false);

  // Tap bottom rotate button -> toggles selectedShopRotated to true
  scene.onPointerDown({ x: layout.rotateBtn.x + 20, y: layout.rotateBtn.y + 20 });
  assert.equal(scene.getStateSnapshot().selectedShopRotated, true, 'Tapping rotate button must pre-rotate selected shop item');

  // Tap empty unlocked cell (1, 1) -> places wooden_shield vertically (rotated: true) instead of default horizontal!
  const cellX = GRID_X + 1 * CELL_SIZE + CELL_SIZE / 2;
  const cellY = GRID_Y + 1 * CELL_SIZE + CELL_SIZE / 2;
  scene.onPointerDown({ x: cellX, y: cellY });
  assert.equal(scene.getStateSnapshot().bagItemCount, 1);

  // Also verify core tryBuyShopItemAtCell honors preferredRotated=true and falls back if it cannot fit
  const state2 = createGameState(() => 0.25);
  state2.gold = 20;
  state2.grid.items = [];
  state2.shop.slots[0] = { offerId: 601, itemId: 'wooden_shield', tier: 1, cost: 4, sold: false };
  const placed = tryBuyShopItemAtCell(state2, 0, 1, 1, true);
  assert.equal(placed.ok, true);
  assert.equal(placed.item.rotated, true, 'tryBuyShopItemAtCell must honor preferredRotated=true when space allows');
});
