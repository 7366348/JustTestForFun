import test from 'node:test';
import assert from 'node:assert/strict';

import { createGameState } from '../src/core/gameState.js';
import { placeItem } from '../src/core/grid.js';
import { ITEMS, getItemShortDesc } from '../src/core/items.js';
import { createStorageManager } from '../src/core/storage.js';
import { wrapTextLines } from '../src/ui/canvasUtils.js';
import { computeTileVisualMetrics } from '../src/ui/itemRenderer.js';
import {
  FLOAT_ZONE_BOUNDS,
  WAVE_BANNER_FLOAT_MIN_Y,
  allocateFloatPosition,
  buildWaveBannerData,
  createDetailScene,
  enqueueCombatFloat,
  getDetailLayout,
  stepCombatFloats,
} from '../scenes/detail.js';
import { createFeedScene } from '../scenes/feed.js';

function createMockStorage() {
  const map = new Map();
  return createStorageManager({
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  });
}

function createMeasureCtx(cjkWidth = 10, asciiWidth = 5.6) {
  return {
    font: '500 10px sans-serif',
    measureText(str) {
      let width = 0;
      for (const ch of String(str)) {
        width += ch.charCodeAt(0) <= 0x00ff ? asciiWidth : cjkWidth;
      }
      return { width };
    },
  };
}

test('Round 15 #1: Feed shatter -> victory transition immediately clears residual floats, slashes, and starbursts', () => {
  const scene = createFeedScene({ switchScene: () => {} });
  scene.onEnter();

  // Trigger whetstone placement by clicking the primary button (ctaY=632, ctaH=88)
  scene.onPointerDown({ x: 160, y: 660 });

  let sawCombatFloats = false;
  let reachedVictory = false;

  for (let step = 0; step < 300; step += 1) {
    scene.update(0.04);
    const snap = scene.getStateSnapshot();
    if (snap.phase === 'combat' && snap.floatCount > 0) {
      sawCombatFloats = true;
    }
    if (snap.phase === 'victory') {
      reachedVictory = true;
      assert.equal(snap.floatCount, 0, 'Residual combat floats must be cleared immediately on victory');
      assert.equal(snap.slashCount, 0, 'Residual slashes must be cleared immediately on victory');
      assert.equal(snap.starburstCount, 0, 'Residual starbursts must be cleared immediately on victory');
      break;
    }
  }

  assert.equal(sawCombatFloats, true, 'Feed combat should spawn floating combat numbers before victory');
  assert.equal(reachedVictory, true, 'Feed scene should reach victory phase within simulation window');
});

test('Round 15 #2: Detail combat floats avoid top waveBanner (y >= 104) while waveBanner is active', () => {
  // 1. Wave banner duration is crisp (<= 1.05s)
  const bossBanner = buildWaveBannerData(10, { waveType: 'boss', waveTitle: '暗黑魔龙' });
  assert.ok(bossBanner.timer <= 1.05 && bossBanner.timer > 0.5, `waveBanner timer=${bossBanner.timer} should be <= 1.05s`);
  assert.equal(WAVE_BANNER_FLOAT_MIN_Y, 104);

  // 2. Allocator + enqueue + step enforce minY >= 104 when banner minY is passed
  const floats = [];
  const f1 = enqueueCombatFloat(floats, {
    x: 266,
    y: 88,
    text: '暴击 -108！',
    lane: 'enemy',
    category: 'crit',
    minY: WAVE_BANNER_FLOAT_MIN_Y,
  });
  const f2 = enqueueCombatFloat(floats, {
    x: 266,
    y: FLOAT_ZONE_BOUNDS.minY + 4,
    text: '暴击赏金 +4G',
    lane: 'enemy',
    category: 'gold',
    minY: WAVE_BANNER_FLOAT_MIN_Y,
  });
  assert.ok(f1.y >= 104, `Crit float y=${f1.y} must be >= 104 during waveBanner`);
  assert.ok(f2.y >= 104, `Gold float y=${f2.y} must be >= 104 during waveBanner`);

  const posDirect = allocateFloatPosition([], 266, 80, 'enemy', 'crit', WAVE_BANNER_FLOAT_MIN_Y);
  assert.ok(posDirect.y >= 104, `Direct allocateFloatPosition y=${posDirect.y} must be >= 104`);

  stepCombatFloats(floats, 0.4, WAVE_BANNER_FLOAT_MIN_Y);
  for (const f of floats) {
    assert.ok(f.y >= 104, `Stepped float "${f.text}" y=${f.y} must remain >= 104 while waveBanner is active`);
  }

  // 3. Live wave-10 2x speed combat integration check
  const storage = createMockStorage();
  const state = createGameState(() => 0.01); // force crits
  state.wave = 10;
  state.battleSpeed = 2;
  state.grid.items = [];
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) {
      state.grid.unlocked[r][c] = true;
    }
  }
  placeItem(state.grid, { itemId: 'short_sword', tier: 3, row: 1, col: 1 });
  placeItem(state.grid, { itemId: 'whetstone', tier: 3, row: 1, col: 2 });
  placeItem(state.grid, { itemId: 'hourglass', tier: 3, row: 1, col: 0 });
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, storage });
  scene.onEnter();
  const layout = getDetailLayout();
  // Click start battle button
  scene.onPointerDown({ x: layout.battleBtn.x + 20, y: layout.battleBtn.y + 20 });

  let checkedActiveBannerFloat = false;
  for (let i = 0; i < 40; i += 1) {
    scene.update(0.025);
    const snap = scene.getStateSnapshot();
    if (snap.phase !== 'COMBAT') break;
    if (snap.waveBannerText) {
      for (const f of snap.activeFloats) {
        checkedActiveBannerFloat = true;
        assert.ok(
          f.y >= 104,
          `Live combat float "${f.text}" at y=${f.y} collided with waveBanner (${snap.waveBannerText})`
        );
      }
    }
  }
  assert.equal(checkedActiveBannerFloat, true, 'Should observe at least one combat float while waveBanner is active');
});

test('Round 15 #3: wrapTextLines honors explicit newlines; thornmail fits 1 line and money_pouch never splits 暴击', () => {
  const ctx = createMeasureCtx(10, 5.6);
  const shopCardTextMaxW = 96; // 375x667 shop card width ~108px -> card.w - 12 = 96px

  // Explicit newline splitting
  const multi = wrapTextLines(ctx, '第一行\n第二行', 120, 3);
  assert.deepEqual(multi, ['第一行', '第二行']);

  // Thornmail: concise single-line copy across all tiers, no orphan '倍'
  assert.equal(ITEMS.thornmail.shortDesc, '反伤 6 · 有盾翻倍');
  for (const [tier, expected] of [
    [1, '反伤 6 · 有盾翻倍'],
    [2, '反伤 12 · 有盾翻倍'],
    [3, '反伤 22 · 有盾翻倍'],
  ]) {
    const desc = getItemShortDesc('thornmail', tier);
    assert.equal(desc, expected);
    const lines = wrapTextLines(ctx, desc, shopCardTextMaxW, 2);
    assert.equal(lines.length, 1, `Thornmail T${tier} "${desc}" should fit on 1 line, got: ${JSON.stringify(lines)}`);
    assert.ok(!lines.some((l) => l.length === 1), `Thornmail T${tier} must not have orphan character line`);
  }

  // Money pouch: explicit 2-line copy across all tiers, never splits '暴击'
  assert.equal(ITEMS.money_pouch.shortDesc, '独放每波+3G\n邻武暴击+1G');
  for (const [tier, line1, line2] of [
    [1, '独放每波+3G', '邻武暴击+1G'],
    [2, '独放每波+6G', '邻武暴击+2G'],
    [3, '独放每波+10G', '邻武暴击+4G'],
  ]) {
    const desc = getItemShortDesc('money_pouch', tier);
    assert.equal(desc, `${line1}\n${line2}`);
    const lines = wrapTextLines(ctx, desc, shopCardTextMaxW, 2);
    assert.deepEqual(lines, [line1, line2], `Money pouch T${tier} must cleanly wrap into 2 lines without splitting 暴击`);
    assert.ok(lines[1].includes('暴击'), `Money pouch T${tier} line 2 must keep 暴击 intact`);
  }
});

test('Round 15 #4: Narrow 1x1 3★ tiles keep >= 4px clearance between ★★★ and +N synergy badge', () => {
  for (const itemId of ['short_sword', 'whetstone', 'hourglass', 'money_pouch']) {
    const rect = { x: 100, y: 200, w: 54, h: 54 };
    const m = computeTileVisualMetrics(rect, 3, 2, itemId, false, true);
    assert.equal(m.starSize, 7, `${itemId} 3★ narrow tile starSize must be 7`);
    assert.equal(m.starX, rect.x + 3, `${itemId} 3★ narrow tile starX must be rect.x + 3`);
    assert.ok(m.badge, `${itemId} with synergyCount=2 must have a badge`);
    assert.equal(m.badge.w, 18, `${itemId} narrow tile badgeW must be 18`);
    assert.equal(m.badge.x, rect.x + rect.w - 18 - 2, `${itemId} narrow tile badgeX must be rect.x + rect.w - 20`);
    const gap = m.badge.x - (m.starX + m.starEstimatedW);
    assert.ok(
      gap >= 4,
      `${itemId} 3★ narrow tile gap between stars (${m.starX + m.starEstimatedW}) and badge (${m.badge.x}) is ${gap}px, must be >= 4px`
    );
  }
});
