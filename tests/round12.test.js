import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { createGameState } from '../src/core/gameState.js';
import { placeItem } from '../src/core/grid.js';
import { computeSynergies } from '../src/core/synergy.js';
import { createStorageManager } from '../src/core/storage.js';
import { getMergeHighlightPillRect } from '../src/ui/itemRenderer.js';
import {
  CELL_SIZE,
  GRID_X,
  GRID_Y,
  TOUCH_DRAG_OFFSET_Y,
  buildSellConfirmSummary,
  computeDragPoint,
  computeToastDisplayState,
  createDetailScene,
  getDetailLayout,
  getSynergyLinkAnchor,
  getSynergyStarMarkerPos,
} from '../scenes/detail.js';
import { FEED_COMBO_HITS } from '../scenes/feed.js';

function createMockStorage() {
  const map = new Map();
  return createStorageManager({
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  });
}

test('Round 12 #1: getMergeHighlightPillRect keeps 可合成↑ pill strictly inside tile bounds for all tile sizes', () => {
  const rects = [
    { x: 60, y: 322, w: 54, h: 54 }, // 1x1
    { x: 60, y: 322, w: 108, h: 54 }, // 2x1
    { x: 60, y: 322, w: 54, h: 108 }, // 1x2
    { x: 60, y: 322, w: 108, h: 108 }, // 2x2
    { x: 60, y: 322, w: 54, h: 162 }, // 1x3
  ];

  for (const rect of rects) {
    const pill = getMergeHighlightPillRect(rect);
    assert.ok(pill.x >= rect.x, `pill.x (${pill.x}) must be >= rect.x (${rect.x})`);
    assert.ok(
      pill.x + pill.w <= rect.x + rect.w,
      `pill right (${pill.x + pill.w}) must be <= rect right (${rect.x + rect.w})`
    );
    assert.ok(pill.y >= rect.y + 2, `pill.y (${pill.y}) must stay strictly inside top edge (${rect.y})`);
    assert.ok(
      pill.y + pill.h <= rect.y + rect.h - 2,
      `pill bottom (${pill.y + pill.h}) must stay strictly inside bottom edge (${rect.y + rect.h})`
    );
    // Must not overlap bottom item name row (bottom 12px of tile)
    assert.ok(
      pill.y + pill.h <= rect.y + rect.h - 13,
      `pill bottom (${pill.y + pill.h}) must clear bottom item name row (${rect.y + rect.h - 13})`
    );
  }
});

test('Round 12 #2: 2★/3★ sell first tap enters inline confirm without triggering blocking full-width toast', () => {
  const storage = createMockStorage();
  const state = createGameState(() => 0.25);
  state.grid.items = [];
  const placed = placeItem(state.grid, { itemId: 'short_sword', tier: 2, row: 2, col: 2, rotated: false }).item;
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, storage });
  scene.onEnter();
  const layout = getDetailLayout();

  // Select 2★ short_sword at (2,2)
  const cell22X = GRID_X + 2 * CELL_SIZE + CELL_SIZE / 2;
  const cell22Y = GRID_Y + 2 * CELL_SIZE + CELL_SIZE / 2;
  scene.onPointerDown({ x: cell22X, y: cell22Y });
  scene.onPointerUp({ x: cell22X, y: cell22Y });
  assert.equal(scene.getStateSnapshot().selectedInstanceId, placed.instanceId);

  // First click on inlineSellBtn enters pending confirm WITHOUT blocking toast
  const sellBtn = layout.inlineSellBtn;
  scene.onPointerDown({ x: sellBtn.x + sellBtn.w / 2, y: sellBtn.y + sellBtn.h / 2 });
  const snap = scene.getStateSnapshot();
  assert.equal(snap.sellConfirmInstanceId, placed.instanceId, 'First click must enter sellConfirm state');
  assert.equal(snap.toastText, null, 'First click must NOT show full-width toast that hides 确认卖?');
  assert.equal(
    computeToastDisplayState(null).hideMidBar,
    false,
    'Mid bar must stay visible so 确认卖? button is unobstructed'
  );

  // Verify inline confirmation copy helper
  const summary = buildSellConfirmSummary({ itemId: 'short_sword', tier: 2 });
  assert.equal(summary.line1, '确认出售 短剑★★？（+4G）');
  assert.equal(summary.line2, '3 秒内再次点击右侧「确认卖?」，点其他区域取消');

  // Second click completes sale
  scene.onPointerDown({ x: sellBtn.x + sellBtn.w / 2, y: sellBtn.y + sellBtn.h / 2 });
  assert.equal(scene.getStateSnapshot().bagItemCount, 0);
  assert.equal(scene.getStateSnapshot().sellConfirmInstanceId, null);
});

test('Round 12 #3: Touch drag offset (-20) lands cleanly in adjacent cell (2,2)->(1,2) without overshooting to (0,2)', () => {
  assert.equal(TOUCH_DRAG_OFFSET_Y, -20);

  const targetRow = 1;
  const targetCol = 2;
  const targetCenterX = GRID_X + targetCol * CELL_SIZE + CELL_SIZE / 2;
  const targetCenterY = GRID_Y + targetRow * CELL_SIZE + CELL_SIZE / 2;

  const dragPt = computeDragPoint({ x: targetCenterX, y: targetCenterY }, 'touch', true);
  assert.equal(dragPt.x, targetCenterX);
  assert.equal(dragPt.y, targetCenterY - 20);

  const landedRow = Math.floor((dragPt.y - GRID_Y) / CELL_SIZE);
  const landedCol = Math.floor((dragPt.x - GRID_X) / CELL_SIZE);
  assert.equal(landedRow, 1, 'Dragging finger to center of (1,2) must land in row 1, not overshoot to row 0');
  assert.equal(landedCol, 2);

  // End-to-end touch drag from (2,2) to (1,2) on default 3x3 unlocked grid (where (0,2) is locked)
  const storage = createMockStorage();
  const state = createGameState(() => 0.3);
  state.grid.items = [];
  placeItem(state.grid, { itemId: 'short_sword', tier: 1, row: 2, col: 2, rotated: false });
  placeItem(state.grid, { itemId: 'whetstone', tier: 1, row: 1, col: 2, rotated: false });
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, storage });
  scene.onEnter();

  const fromX = GRID_X + 2 * CELL_SIZE + CELL_SIZE / 2;
  const fromY = GRID_Y + 2 * CELL_SIZE + CELL_SIZE / 2;
  scene.onPointerDown({ x: fromX, y: fromY }, { pointerType: 'touch' });
  scene.onPointerMove({ x: targetCenterX, y: targetCenterY });
  scene.onPointerUp({ x: targetCenterX, y: targetCenterY });

  const after = scene.getStateSnapshot();
  assert.equal(after.hasSnapBack, false, 'Touch swap from (2,2) to (1,2) must succeed without snap-back');
  assert.equal(after.bagItemCount, 2);
});

test('Round 12 #4: All asymmetric synergies populate bidirectional synergyTags (synergyCount > 0 => synergyTags.length > 0)', () => {
  const state = createGameState(() => 0.25);
  state.grid.items = [];
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) state.grid.unlocked[r][c] = true;
  }

  // Place all 5 asymmetric synergy pairs on a single 5x5 grid:
  // (0,0) money_pouch (2★) <-> (0,1) short_sword (2★) [money_crit]
  // (0,2) whetstone (1★) -> (0,1) short_sword & (1,2) poison_dagger [whetstone x2]
  // (1,1) hourglass (1★) -> (1,2) poison_dagger & (1,0) wooden_shield [hourglass]
  // (2,0)-(3,1) tower_shield (1★) -> (2,2)-(4,2) greatsword (1★) [armor_sword + tower_counter]
  // (1,3)-(1,4) wooden_shield (1★) -> (2,2) greatsword? No, put wooden_shield at (2,3)-(2,4) adjacent to greatsword (2,2)
  const pouch = placeItem(state.grid, { itemId: 'money_pouch', tier: 2, row: 0, col: 0 }).item;
  const sword = placeItem(state.grid, { itemId: 'short_sword', tier: 2, row: 0, col: 1 }).item;
  const whet = placeItem(state.grid, { itemId: 'whetstone', tier: 1, row: 0, col: 2 }).item;
  const glass = placeItem(state.grid, { itemId: 'hourglass', tier: 1, row: 1, col: 1 }).item;
  const dagger = placeItem(state.grid, { itemId: 'poison_dagger', tier: 1, row: 1, col: 2, rotated: true }).item;
  const tower = placeItem(state.grid, { itemId: 'tower_shield', tier: 1, row: 2, col: 0 }).item;
  const gs = placeItem(state.grid, { itemId: 'greatsword', tier: 1, row: 2, col: 2 }).item;
  const wshield = placeItem(state.grid, { itemId: 'wooden_shield', tier: 1, row: 2, col: 3 }).item;
  assert.ok(pouch && sword && whet && glass && dagger && tower && gs && wshield, 'All test items must place cleanly');

  const syn = computeSynergies(state.grid, {});

  // Global invariant: ANY item with synergyCount > 0 MUST have synergyTags.length > 0
  for (const [, stats] of syn.statsById.entries()) {
    if (stats.synergyCount > 0) {
      assert.ok(
        stats.synergyTags.length > 0,
        `Item ${stats.itemId} (#${stats.instanceId}) has synergyCount=${stats.synergyCount} but empty synergyTags`
      );
    }
  }

  // Specific bidirectional tag assertions
  const swordStats = syn.statsById.get(sword.instanceId);
  assert.ok(
    swordStats.synergyTags.some((t) => t.includes('钱袋') && t.includes('暴击偷+2G')),
    `Weapon next to 2★ money_pouch must show 钱袋 暴击偷+2G, got: ${JSON.stringify(swordStats.synergyTags)}`
  );

  const whetStats = syn.statsById.get(whet.instanceId);
  assert.ok(
    whetStats.synergyTags.includes('增幅武器×2'),
    `Whetstone boosting 2 weapons must show 增幅武器×2, got: ${JSON.stringify(whetStats.synergyTags)}`
  );

  const glassStats = syn.statsById.get(glass.instanceId);
  assert.ok(
    glassStats.synergyTags.includes('加速邻接×1'),
    `Hourglass hasting 1 horizontal neighbor must show 加速邻接×1, got: ${JSON.stringify(glassStats.synergyTags)}`
  );

  const wshieldStats = syn.statsById.get(wshield.instanceId);
  assert.ok(
    wshieldStats.synergyTags.includes('增幅巨剑×1'),
    `Wooden shield boosting greatsword must show 增幅巨剑×1, got: ${JSON.stringify(wshieldStats.synergyTags)}`
  );

  const towerStats = syn.statsById.get(tower.instanceId);
  assert.ok(
    towerStats.synergyTags.includes('增幅巨剑×1') && towerStats.synergyTags.includes('赋予反伤×1'),
    `Tower shield next to greatsword must show both 增幅巨剑×1 and 赋予反伤×1, got: ${JSON.stringify(towerStats.synergyTags)}`
  );

  // Also test isolated weapon + money_pouch (the exact Round 12 bug case where sword had synergyCount=1, synergyTags=[])
  const soloState = createGameState(() => 0.25);
  soloState.grid.items = [];
  const p2 = placeItem(soloState.grid, { itemId: 'money_pouch', tier: 1, row: 1, col: 1 }).item;
  const s2 = placeItem(soloState.grid, { itemId: 'short_sword', tier: 2, row: 2, col: 1 }).item;
  const soloSyn = computeSynergies(soloState.grid, {});
  const s2Stats = soloSyn.statsById.get(s2.instanceId);
  const p2Stats = soloSyn.statsById.get(p2.instanceId);
  assert.equal(s2Stats.synergyCount, 1);
  assert.deepEqual(s2Stats.synergyTags, ['钱袋 暴击偷+1G']);
  assert.equal(p2Stats.synergyCount, 1);
  assert.ok(p2Stats.synergyTags.length > 0);
  assert.ok(gs);
  assert.ok(dagger);
});

test('Round 12 #5: Occupied synergy ★ marker sits in lower-right safe corner and horizontal seam diamond sits on exact seam', () => {
  const marker = getSynergyStarMarkerPos(2, 2, true);
  const cellLeft = GRID_X + 2 * CELL_SIZE;
  const cellTop = GRID_Y + 2 * CELL_SIZE;
  assert.equal(marker.x, cellLeft + CELL_SIZE - 9);
  assert.equal(marker.radius, 6.8);
  const relTop = marker.y - marker.radius - cellTop;
  const relBot = marker.y + marker.radius - cellTop;
  assert.ok(relTop >= 20, `Occupied ★ marker top (${relTop}) should sit below upper/center icon zone`);
  assert.ok(relBot <= 38, `Occupied ★ marker bottom (${relBot}) must stay above bottom name row`);

  // Horizontal seam between (1,2) and (2,2) sits on exact seam line GRID_Y + 2 * CELL_SIZE
  const upper = { itemId: 'money_pouch', row: 1, col: 2, rotated: false };
  const lower = { itemId: 'short_sword', row: 2, col: 2, rotated: false };
  const anchor = getSynergyLinkAnchor(upper, lower);
  assert.equal(anchor.x, GRID_X + 2 * CELL_SIZE + Math.round(CELL_SIZE * 0.5));
  assert.equal(anchor.y, GRID_Y + 2 * CELL_SIZE, 'Horizontal seam diamond must sit on exact seam line');
});

test('Round 12 #6: Feed combat floating texts use strong #020617 5.6px stroke and hit 2 life is 0.54s', () => {
  assert.equal(FEED_COMBO_HITS[1].life, 0.54);
  const feedSrc = fs.readFileSync(path.resolve('scenes/feed.js'), 'utf8');
  assert.ok(
    feedSrc.includes("ctx.strokeStyle = '#020617'") && feedSrc.includes('ctx.lineWidth = 5.6'),
    'Feed floating text must use #020617 stroke with lineWidth 5.6 for high contrast under finisher flash'
  );
});

test('Round 12 #7: getStateSnapshot exposes battleSpeed and reflects 1x/2x toggle', () => {
  const storage = createMockStorage();
  const state = createGameState(() => 0.2);
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, storage });
  scene.onEnter();
  const layout = getDetailLayout();

  assert.equal(scene.getStateSnapshot().battleSpeed, 1);

  // Enter COMBAT and toggle speedBtn
  scene.onPointerDown({ x: layout.battleBtn.x + 40, y: layout.battleBtn.y + 20 });
  assert.equal(scene.getStateSnapshot().phase, 'COMBAT');
  assert.equal(scene.getStateSnapshot().battleSpeed, 1);

  scene.onPointerDown({
    x: layout.speedBtn.x + layout.speedBtn.w / 2,
    y: layout.speedBtn.y + layout.speedBtn.h / 2,
  });
  assert.equal(scene.getStateSnapshot().battleSpeed, 2);

  scene.onPointerDown({
    x: layout.speedBtn.x + layout.speedBtn.w / 2,
    y: layout.speedBtn.y + layout.speedBtn.h / 2,
  });
  assert.equal(scene.getStateSnapshot().battleSpeed, 1);
});
