import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { createGameState } from '../src/core/gameState.js';
import { placeItem } from '../src/core/grid.js';
import { createStorageManager } from '../src/core/storage.js';
import {
  CELL_SIZE,
  GRID_X,
  GRID_Y,
  createDetailScene,
  getDetailLayout,
} from '../scenes/detail.js';

function createMockStorage() {
  const map = new Map();
  return createStorageManager({
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  });
}

test('Round 13 #1: Clicking an unaffordable shop card selects it cleanly without blocking toast; re-tap deselects with shortfall toast', () => {
  const storage = createMockStorage();
  const state = createGameState(() => 0.25);
  state.gold = 3;
  state.shop.slots[0] = { offerId: 901, itemId: 'greatsword', tier: 1, cost: 7, sold: false };
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, storage });
  scene.onEnter();
  const layout = getDetailLayout();
  const card0 = layout.shopCards[0];

  // First tap selects card without showing a blocking red toast
  scene.onPointerDown({ x: card0.x + 20, y: card0.y + 30 });
  scene.onPointerUp({ x: card0.x + 20, y: card0.y + 30 });
  const snap1 = scene.getStateSnapshot();
  assert.equal(snap1.selectedShopSlot, 0, 'Unaffordable shop card should be selected for stat inspection');
  assert.equal(snap1.toastText, null, 'First tap on unaffordable shop card must not pop toast');
  assert.equal(snap1.isDragging, false, 'Unaffordable shop card must not start dragging');

  // Second tap on same unaffordable shop card deselects it and shows shortfall amount (7 - 3 = 4G)
  scene.onPointerDown({ x: card0.x + 20, y: card0.y + 30 });
  const snap2 = scene.getStateSnapshot();
  assert.equal(snap2.selectedShopSlot, null, 'Re-tapping unaffordable shop card should deselect it');
  assert.equal(snap2.toastText, '金币不足（还差 4G）');
});

test('Round 13 #2: Re-tapping selected affordable shop card quick-buys/merges; re-tapping selected bag item deselects', () => {
  const storage = createMockStorage();
  const state = createGameState(() => 0.25);
  state.gold = 20;
  // Starter short_sword tier 1 is at (2, 2)
  state.shop.slots[0] = { offerId: 902, itemId: 'short_sword', tier: 1, cost: 4, sold: false };
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, storage });
  scene.onEnter();
  const layout = getDetailLayout();
  const card0 = layout.shopCards[0];

  // 1) First tap on shop card selects it without buying
  scene.onPointerDown({ x: card0.x + 30, y: card0.y + 40 });
  scene.onPointerUp({ x: card0.x + 30, y: card0.y + 40 });
  assert.equal(scene.getStateSnapshot().selectedShopSlot, 0);
  assert.equal(scene.getStateSnapshot().gold, 20);

  // 2) Second tap on same shop card (without drag) triggers quickBuy -> auto-merges 1★ short_sword into 2★!
  scene.onPointerDown({ x: card0.x + 30, y: card0.y + 40 });
  scene.onPointerUp({ x: card0.x + 30, y: card0.y + 40 });
  const afterBuy = scene.getStateSnapshot();
  assert.equal(afterBuy.gold, 16, 'Second tap on selected affordable shop card must quick-buy');
  assert.equal(afterBuy.selectedShopSlot, null);
  assert.equal(afterBuy.bagItemCount, 1, 'Matching item should auto-merge 2-in-1');

  // 3) Bag item toggle select/deselect: currently merged item at (2,2) is already selected -> tap again deselects!
  const cell22X = GRID_X + 2 * CELL_SIZE + CELL_SIZE / 2;
  const cell22Y = GRID_Y + 2 * CELL_SIZE + CELL_SIZE / 2;
  assert.ok(afterBuy.selectedInstanceId !== null);
  scene.onPointerDown({ x: cell22X, y: cell22Y });
  scene.onPointerUp({ x: cell22X, y: cell22Y });
  assert.equal(scene.getStateSnapshot().selectedInstanceId, null, 'Re-tapping selected bag item must deselect it');

  // Tap again selects it back
  scene.onPointerDown({ x: cell22X, y: cell22Y });
  scene.onPointerUp({ x: cell22X, y: cell22Y });
  assert.ok(scene.getStateSnapshot().selectedInstanceId !== null, 'Tapping unselected bag item must select it');
});

test('Round 13 #3 & #6 & #7: Disabled rotate & locked cell show helpful toasts; reset confirm clears on other tap; shop drag cancel is silent', () => {
  const storage = createMockStorage();
  const state = createGameState(() => 0.25);
  state.gold = 20;
  state.shop.slots[0] = { offerId: 903, itemId: 'whetstone', tier: 1, cost: 5, sold: false };
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, storage });
  scene.onEnter();
  const layout = getDetailLayout();

  // Disabled rotate with nothing selected
  scene.onPointerDown({ x: layout.rotateBtn.x + 20, y: layout.rotateBtn.y + 20 });
  assert.equal(scene.getStateSnapshot().toastText, '请先选中长条形装备（如巨剑、木盾）再旋转');

  // Select 1x1 short_sword at (2,2), then click rotate -> square item feedback
  const c22x = GRID_X + 2 * CELL_SIZE + CELL_SIZE / 2;
  const c22y = GRID_Y + 2 * CELL_SIZE + CELL_SIZE / 2;
  scene.onPointerDown({ x: c22x, y: c22y });
  scene.onPointerUp({ x: c22x, y: c22y });
  scene.onPointerDown({ x: layout.rotateBtn.x + 20, y: layout.rotateBtn.y + 20 });
  assert.equal(scene.getStateSnapshot().toastText, '正方形装备无需旋转');

  // Click locked grid cell (0,0) when not in unlock stage
  scene.onPointerDown({ x: GRID_X + 10, y: GRID_Y + 10 });
  assert.equal(scene.getStateSnapshot().toastText, '第 2 / 4 / 6 / 8 波通关后可免费扩建背包');

  // Reset confirm toast copy + cleared when tapping elsewhere
  scene.onPointerDown({ x: layout.resetHudBtn.x + 20, y: layout.resetHudBtn.y + 20 });
  assert.equal(scene.getStateSnapshot().toastText, '再次点击 ↺ 重开本局（将清空当前进度）');
  // Tap empty background to clear resetConfirmTimer
  scene.onPointerDown({ x: 5, y: 5 });
  // Next tap on resetHudBtn should re-arm confirm instead of resetting immediately
  scene.onPointerDown({ x: layout.resetHudBtn.x + 20, y: layout.resetHudBtn.y + 20 });
  assert.equal(scene.getStateSnapshot().toastText, '再次点击 ↺ 重开本局（将清空当前进度）');

  // Shop drag cancelled on invalid cell -> snap-back without verbose toast
  const card0 = layout.shopCards[0];
  scene.onPointerDown({ x: card0.x + 30, y: card0.y + 40 });
  scene.onPointerMove({ x: GRID_X + 10, y: GRID_Y + 10 }); // locked (0,0)
  scene.onPointerUp({ x: GRID_X + 10, y: GRID_Y + 10 });
  assert.equal(scene.getStateSnapshot().hasSnapBack, true);
  assert.equal(scene.getStateSnapshot().toastText, null, 'Cancelled shop drag should snap back silently without toast');
});

test('Round 13 #4: Unlock-stage battle button warns on first click and starts combat on second click within 3s', () => {
  const storage = createMockStorage();
  const state = createGameState(() => 0.25);
  state.pendingUnlocks = 2;
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, storage });
  scene.onEnter();
  const layout = getDetailLayout();
  const bBtn = layout.battleBtn;

  // Clicking a non-adjacent locked corner cell (0,0) during unlock stage gives green guide toast
  scene.onPointerDown({ x: GRID_X + 10, y: GRID_Y + 10 });
  assert.equal(scene.getStateSnapshot().toastText, '请点击与已解锁区相邻的绿色 + 格扩建');

  // First click on battleBtn warns instead of starting combat
  scene.onPointerDown({ x: bBtn.x + 40, y: bBtn.y + 20 });
  const snap1 = scene.getStateSnapshot();
  assert.equal(snap1.phase, 'PREP', 'First battle click during unlock stage must not start combat immediately');
  assert.equal(snap1.unlockSkipConfirmPending, true);
  assert.ok(snap1.toastText?.includes('还有 2 格可免费扩建'));

  // Second click within 3s proceeds into COMBAT
  scene.update(0.5);
  scene.onPointerDown({ x: bBtn.x + 40, y: bBtn.y + 20 });
  const snap2 = scene.getStateSnapshot();
  assert.equal(snap2.phase, 'COMBAT', 'Second battle click within 3s must allow starting combat');
  assert.equal(snap2.unlockSkipConfirmPending, false);
});

test('Round 13 #5: Dragging a 2★/3★ item to recycleZone enters 3s sell confirmation instead of destroying immediately', () => {
  const storage = createMockStorage();
  const state = createGameState(() => 0.25);
  state.grid.items = [];
  const sword2 = placeItem(state.grid, { itemId: 'short_sword', tier: 2, row: 2, col: 2 }).item;
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, storage });
  scene.onEnter();
  const layout = getDetailLayout();

  const fromX = GRID_X + 2 * CELL_SIZE + CELL_SIZE / 2;
  const fromY = GRID_Y + 2 * CELL_SIZE + CELL_SIZE / 2;
  const rz = layout.recycleZone;
  const dropX = rz.x + rz.w / 2;
  const dropY = rz.y + rz.h / 2;

  scene.onPointerDown({ x: fromX, y: fromY });
  scene.onPointerMove({ x: dropX, y: dropY });
  scene.onPointerUp({ x: dropX, y: dropY });

  const snap = scene.getStateSnapshot();
  assert.equal(snap.bagItemCount, 1, '2★ item dropped on recycleZone must NOT be destroyed immediately');
  assert.equal(snap.selectedInstanceId, sword2.instanceId);
  assert.equal(snap.sellConfirmInstanceId, sword2.instanceId);
  assert.equal(snap.toastText, null, '2★ recycle confirm must not cover mid-bar 确认卖? button with toast');
  assert.equal(snap.hasSnapBack, true, '2★ recycle drop should snap back visually to bag slot');
});

test('Round 13 Copy Audit: No deprecated or awkward Chinese/internal terms remain in user-facing runtime code', () => {
  const files = [
    'src/core/items.js',
    'src/core/relics.js',
    'src/core/synergy.js',
    'src/ui/itemRenderer.js',
    'scenes/detail.js',
    'scenes/feed.js',
  ];
  const forbiddenPhrases = [
    '返回 Feed 试玩',
    '背包流 Roguelike',
    '肉鸽强化',
    '冷却+30%',
    '冷却+50%',
    '冷却+75%',
    '暴击偷',
    '狂暴暴击',
    '可合成↑',
    '待嵌入',
    '嵌入中',
    '嵌入暴击磨刀石',
  ];

  for (const rel of files) {
    const content = fs.readFileSync(path.resolve(rel), 'utf8');
    for (const phrase of forbiddenPhrases) {
      assert.ok(!content.includes(phrase), `${rel} must not contain deprecated phrase: "${phrase}"`);
    }
  }
});
