import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { createGameState } from '../src/core/gameState.js';
import { ITEMS, getItemShortDesc } from '../src/core/items.js';
import { createStorageManager } from '../src/core/storage.js';
import { wrapTextLines } from '../src/ui/canvasUtils.js';
import {
  CELL_SIZE,
  FLOAT_ZONE_BOUNDS,
  allocateFloatPosition,
  buildSellConfirmSummary,
  computeDragGhostRect,
  createDetailScene,
  getDetailLayout,
  getRecycleHoverBannerRect,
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

function createMeasureCtx(cjkWidth = 9.5, asciiWidth = 5.4) {
  return {
    font: '600 9.5px sans-serif',
    measureText(str) {
      let width = 0;
      for (const ch of String(str)) {
        width += ch.charCodeAt(0) <= 0x00ff ? asciiWidth : cjkWidth;
      }
      return { width };
    },
  };
}

test('Round 14 #1: wrapTextLines never splits numeric/percent/unit tokens across lines (e.g. +15%暴, 3.2s, +3G)', () => {
  const ctx = createMeasureCtx(9.5, 5.4);

  // Exact narrow-card case (~100px): '十字武器 +35%伤 / +15%暴' must NOT split '+15%暴' into '+1' and '5%暴'
  for (const text of ['十字武器 +35%伤 / +15%暴', '十字武器 +35%伤/+15%暴']) {
    for (const width of [92, 96, 100, 104, 108]) {
      const lines = wrapTextLines(ctx, text, width, 2);
      assert.ok(lines.length <= 2, `Should fit within 2 lines for "${text}" at width=${width}`);
      assert.ok(
        !lines.some((l) => l.endsWith('+1') || l.endsWith('+') || l.startsWith('5%')),
        `Numeric token +15% must not be split at width=${width}: ${JSON.stringify(lines)}`
      );
      assert.ok(
        lines.join('').includes('+15%'),
        `Full +15% token must remain intact in "${text}" at width=${width}: ${JSON.stringify(lines)}`
      );
    }
  }

  // Unit tokens like 3.2s and +3G must stay whole
  const cdLines = wrapTextLines(ctx, '护盾强力触发冷却 3.2s', 92, 2);
  assert.ok(
    cdLines.some((l) => l.includes('3.2s')),
    `3.2s token must stay intact: ${JSON.stringify(cdLines)}`
  );

  const goldLines = wrapTextLines(ctx, '独立每波+3G / 邻武暴击+1G', 92, 2);
  assert.ok(
    goldLines.some((l) => l.includes('+3G')) && goldLines.some((l) => l.includes('+1G')),
    `+3G and +1G tokens must stay intact: ${JSON.stringify(goldLines)}`
  );

  // Safety against infinite loop on ultra-narrow numeric-only input
  const narrow = wrapTextLines(ctx, '1234567890%', 24, 3);
  assert.ok(narrow.length >= 1 && narrow.length <= 3);
});

test('Round 14 #2: Unaffordable non-square shop item disables rotate button and shows explicit shortfall toast', () => {
  const storage = createMockStorage();
  const state = createGameState(() => 0.25);
  state.gold = 4;
  state.shop.slots[0] = { offerId: 1401, itemId: 'greatsword', tier: 1, cost: 7, sold: false };
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, storage });
  scene.onEnter();
  const layout = getDetailLayout();
  const card0 = layout.shopCards[0];

  // Select unaffordable greatsword (cost 7G, gold 4G -> shortfall 3G)
  scene.onPointerDown({ x: card0.x + 25, y: card0.y + 35 });
  scene.onPointerUp({ x: card0.x + 25, y: card0.y + 35 });
  const snap1 = scene.getStateSnapshot();
  assert.equal(snap1.selectedShopSlot, 0);
  assert.equal(snap1.canRotateSelected, false, 'Unaffordable shop item must disable rotate button');

  // Clicking disabled rotate button shows explicit shortfall + rotate explanation
  scene.onPointerDown({ x: layout.rotateBtn.x + 20, y: layout.rotateBtn.y + 20 });
  assert.equal(
    scene.getStateSnapshot().toastText,
    '金币不足（还差 3G），暂无法购买与旋转'
  );

  // When affordable, selecting greatsword enables rotate button
  const storage2 = createMockStorage();
  const state2 = createGameState(() => 0.25);
  state2.gold = 7;
  state2.shop.slots[0] = { offerId: 1402, itemId: 'greatsword', tier: 1, cost: 7, sold: false };
  storage2.saveRun(state2);

  const scene2 = createDetailScene({ switchScene: () => {}, storage: storage2 });
  scene2.onEnter();
  scene2.onPointerDown({ x: card0.x + 25, y: card0.y + 35 });
  scene2.onPointerUp({ x: card0.x + 25, y: card0.y + 35 });
  assert.equal(scene2.getStateSnapshot().canRotateSelected, true, 'Affordable non-square shop item must enable rotate');
});

test('Round 14 #3: money_pouch short description clearly communicates mutually exclusive mechanics across all tiers', () => {
  assert.equal(ITEMS.money_pouch.shortDesc, '独立每波+3G / 邻武暴击+1G');
  assert.equal(getItemShortDesc('money_pouch', 1), '独立每波+3G / 邻武暴击+1G');
  assert.equal(getItemShortDesc('money_pouch', 2), '独立每波+6G / 邻武暴击+2G');
  assert.equal(getItemShortDesc('money_pouch', 3), '独立每波+10G / 邻武暴击+4G');
});

test('Round 14 #4: Combat gold float X stays safely within right boundary (enemyMaxX <= 326, gold <= 316)', () => {
  assert.ok(FLOAT_ZONE_BOUNDS.enemyMaxX <= 326, `enemyMaxX=${FLOAT_ZONE_BOUNDS.enemyMaxX} must be <= 326`);

  const pos1 = allocateFloatPosition([], 266, FLOAT_ZONE_BOUNDS.minY + 4, 'enemy', 'gold');
  assert.ok(pos1.x <= 316, `Gold float x=${pos1.x} must be <= 316 so right edge never clips`);
  assert.ok(pos1.x >= FLOAT_ZONE_BOUNDS.enemyMinX);

  const pos2 = allocateFloatPosition([pos1], 266, FLOAT_ZONE_BOUNDS.minY + 4, 'enemy', 'gold');
  assert.ok(pos2.x <= 316, `Second gold float x=${pos2.x} must also be <= 316`);

  // Verify render path clamps float X using measureText half-width
  const detailSrc = fs.readFileSync(path.resolve('scenes/detail.js'), 'utf8');
  assert.ok(
    detailSrc.includes('Math.max(12 + halfW, Math.min(w - 12 - halfW, f.x))'),
    'scenes/detail.js must clamp float render X by measured half-width'
  );
});

test('Round 14 #5: Drag hover ghost stays strictly above recycle banner and sell confirm copy is unified to 确认出售', () => {
  const layout = getDetailLayout();
  const rz = layout.recycleZone;
  const banner = getRecycleHoverBannerRect(rz);

  // Test 1x1, 2x2, and 1x3 bag items hovering deep inside recycleZone (even over the banner)
  const ghostSizes = [
    [CELL_SIZE * 0.86, CELL_SIZE * 0.86],
    [CELL_SIZE * 2 * 0.86, CELL_SIZE * 2 * 0.86],
    [CELL_SIZE * 0.86, CELL_SIZE * 3 * 0.86],
  ];
  for (const [gw, gh] of ghostSizes) {
    const rect = computeDragGhostRect(
      { source: 'bag', x: rz.x + rz.w / 2, y: banner.y + 20 },
      gw,
      gh,
      true,
      rz
    );
    assert.ok(
      rect.y + rect.h <= banner.y - 6,
      `Drag ghost bottom (${(rect.y + rect.h).toFixed(1)}) must clear recycle banner top (${banner.y}) by >= 6px`
    );
  }

  // Unified sell confirm copy
  const summary = buildSellConfirmSummary({ itemId: 'short_sword', tier: 2 });
  assert.equal(summary.line2, '3 秒内再次点击右侧「确认出售」，点其他区域取消');

  const detailSrc = fs.readFileSync(path.resolve('scenes/detail.js'), 'utf8');
  assert.ok(!detailSrc.includes('确认卖?'), 'scenes/detail.js must not contain colloquial 确认卖?');
  assert.ok(detailSrc.includes("'确认出售'"), 'scenes/detail.js must use unified 确认出售 button label');
});

test('Round 14 #6: Feed scene uses full Chinese labels and full-width exclamation marks', () => {
  for (const hit of FEED_COMBO_HITS) {
    assert.ok(!hit.label.includes('!'), `FEED_COMBO_HITS label "${hit.label}" must not contain half-width '!'`);
    assert.ok(hit.label.includes('！'), `FEED_COMBO_HITS label "${hit.label}" must use full-width '！'`);
  }

  const feedSrc = fs.readFileSync(path.resolve('scenes/feed.js'), 'utf8');
  assert.ok(feedSrc.includes('生命 ${state.bossHp} / ${state.bossMaxHp}'), 'Feed HP bar must use 生命');
  assert.ok(feedSrc.includes('连击 ×${state.comboCount}'), 'Feed combo pill must use 连击 ×');
  assert.ok(feedSrc.includes('连携重斩爆发中 · ${state.comboCount} 连击'), 'Feed bottom status must use Chinese combo');
  assert.ok(feedSrc.includes('魔龙已斩杀 · 连携清场！'), 'Feed victory banner must use 魔龙已斩杀 · 连携清场！');

  assert.ok(!feedSrc.includes('COMBO ×'), 'Feed must not contain English COMBO ×');
  assert.ok(!feedSrc.includes('BOSS 斩杀'), 'Feed must not contain English BOSS 斩杀');
  assert.ok(!feedSrc.includes('HP ${state.bossHp}'), 'Feed must not contain English HP label');
});
