import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { createGameState } from '../src/core/gameState.js';
import { placeItem } from '../src/core/grid.js';
import { ITEMS } from '../src/core/items.js';
import {
  createStorageManager,
  deserializeGameState,
  deserializeRunState,
  serializeRunState,
} from '../src/core/storage.js';
import {
  CELL_SIZE,
  GRID_X,
  GRID_Y,
  buildWaveBannerData,
  createDetailScene,
  getDetailLayout,
  getShopCardVisualLayout,
  getSynergyStarMarkerPos,
} from '../scenes/detail.js';
import { FEED_COMBO_HITS } from '../scenes/feed.js';
import { getEnemySvg, getHeroSvg, getItemSvg } from '../src/ui/artAssets.js';

function createMockStorage() {
  const map = new Map();
  return createStorageManager({
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  });
}

test('Round 9 #1: Toast rect is strictly outside 5x5 backpack grid (268..538) and bottom shop (546..686)', () => {
  const layout = getDetailLayout();
  const tr = layout.toastRect;
  const gr = layout.gridRect;
  assert.ok(tr, 'getDetailLayout must expose toastRect');
  const toastBottom = tr.y + tr.h;
  assert.ok(
    toastBottom <= gr.y,
    `Toast bottom (${toastBottom}) must stay strictly above backpack top (${gr.y})`
  );
  for (const card of layout.shopCards) {
    assert.ok(
      toastBottom <= card.y || tr.y >= card.y + card.h,
      `Toast (${tr.y}..${toastBottom}) must never overlap shop card (${card.y}..${card.y + card.h})`
    );
  }
});

test('Round 9 #2 & #6b: Recycle zone removes desktop (按 R 旋转) copy and drag ghost suppresses conflicting ghostTag', () => {
  const detailSrc = fs.readFileSync(path.resolve('scenes/detail.js'), 'utf8');
  assert.ok(
    !detailSrc.includes('按 R 旋转'),
    'scenes/detail.js must not display desktop shortcut copy (按 R 旋转) in mobile UI'
  );
  assert.ok(
    detailSrc.includes('recycleHover: hoveringRecycle') && detailSrc.includes('ghostTag: null'),
    'Drag ghost over recycle zone must use recycleHover glow and suppress overlapping ghostTag'
  );
});

test('Round 9 #3: Combat victory immediately clears all transient combat VFX when transitioning to PREP/RELIC', () => {
  const storage = createMockStorage();
  const state = createGameState(() => 0.2);
  // Two tier-1 swords + whetstone: multiple hits before Wave 1 Slime dies
  placeItem(state.grid, { itemId: 'short_sword', tier: 1, row: 2, col: 1 });
  placeItem(state.grid, { itemId: 'whetstone', tier: 1, row: 1, col: 2 });
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, storage });
  scene.onEnter();
  const layout = getDetailLayout();

  // Start Wave 1 combat
  scene.onPointerDown({ x: layout.battleBtn.x + 40, y: layout.battleBtn.y + 20 });
  assert.equal(scene.getStateSnapshot().phase, 'COMBAT');

  let sawCombatVfx = false;
  let transitioned = false;
  for (let i = 0; i < 600; i += 1) {
    scene.update(0.05);
    const snap = scene.getStateSnapshot();
    if (snap.phase === 'COMBAT' && snap.transientVfxCount > 0) {
      sawCombatVfx = true;
    }
    if (snap.phase !== 'COMBAT') {
      transitioned = true;
      assert.equal(
        snap.transientVfxCount,
        0,
        `All transient combat VFX must be 0 immediately upon entering ${snap.phase}`
      );
      assert.equal(snap.waveBannerText, null, 'waveBanner must be cleared upon leaving COMBAT');
      break;
    }
  }
  assert.ok(sawCombatVfx, 'Expected active combat VFX during Wave 1 fight');
  assert.ok(transitioned, 'Expected Wave 1 combat to finish and transition to PREP');
});

test('Round 9 #4: Wave 10 Boss banner deduplicates "关底 Boss" and formats Elite/Normal subtitles cleanly', () => {
  const bossBanner = buildWaveBannerData(10, {
    waveType: 'boss',
    waveTitle: '关底 Boss · 猩红魔龙',
  });
  const bossMatches = bossBanner.fullText.match(/关底 Boss/g) || [];
  assert.equal(bossMatches.length, 1, `Expected "关底 Boss" exactly once, got: ${bossBanner.fullText}`);
  assert.equal(bossBanner.subtitle, '周期狂暴 · 终极决战');

  const eliteBanner = buildWaveBannerData(5, {
    waveType: 'elite',
    waveTitle: '精英 · 铁壁骑士',
  });
  assert.equal(eliteBanner.subtitle, '精英强敌来袭');

  const normalBanner = buildWaveBannerData(1, {
    waveType: 'normal',
    waveTitle: '史莱姆',
  });
  assert.equal(normalBanner.subtitle, '自动战斗开始');
});

test('Round 9 #5: Occupied-cell synergy ★ marker clears both top badges and bottom item name row', () => {
  const marker = getSynergyStarMarkerPos(2, 2, true);
  const cellTop = GRID_Y + 2 * CELL_SIZE;
  const relTop = marker.y - marker.radius - cellTop;
  const relBot = marker.y + marker.radius - cellTop;
  // Top badges occupy y = 3..15; bottom name occupies y = 39..51 on 54px cell
  assert.ok(relTop >= 15, `Synergy ★ top (${relTop}) must clear top badges (<=15)`);
  assert.ok(relBot <= 38, `Synergy ★ bottom (${relBot}) must clear bottom item name (>=39)`);

  const emptyMarker = getSynergyStarMarkerPos(1, 2, false);
  assert.equal(emptyMarker.x, GRID_X + 2 * CELL_SIZE + CELL_SIZE / 2);
  assert.equal(emptyMarker.y, GRID_Y + 1 * CELL_SIZE + CELL_SIZE / 2);
});

test('Round 9 #6a: High-tier (★★/★★★) shop cards keep clean clearance between icon, star plaque, and item name', () => {
  const layout = getDetailLayout();
  const card = layout.shopCards[0];
  for (const itemId of ['hourglass', 'tower_shield', 'greatsword', 'poison_dagger', 'thornmail']) {
    const def = ITEMS[itemId];
    const vis2 = getShopCardVisualLayout(card, def, 2);
    assert.ok(vis2.plaqueRect, `2★ ${itemId} must have star plaque`);
    const estHalfH = def.height > def.width ? vis2.iconSize * 1.06 * 1.5 * 0.5 : vis2.iconSize * 1.06 * 0.5;
    const iconBottom = vis2.iconCy + estHalfH;
    assert.ok(
      iconBottom <= vis2.plaqueRect.y,
      `2★ ${itemId} icon bottom (${iconBottom.toFixed(1)}) must not overlap star plaque top (${vis2.plaqueRect.y})`
    );
    assert.ok(
      vis2.plaqueRect.y + vis2.plaqueRect.h < vis2.nameY,
      `2★ ${itemId} star plaque bottom must stay above item name (${vis2.nameY})`
    );
  }
});

test('Round 9 #7: Feed 4-hit combo floating texts never collide vertically at finisher timestamp', () => {
  assert.equal(FEED_COMBO_HITS.length, 4);
  const tFinisher = FEED_COMBO_HITS[3].t;
  const activeAtFinisher = [];
  for (const hit of FEED_COMBO_HITS) {
    const elapsed = tFinisher - hit.t;
    const life = hit.life ?? 0.66;
    if (elapsed >= 0 && elapsed < life) {
      const curY = Math.max(hit.minY ?? 446, hit.fy - 24 * elapsed);
      activeAtFinisher.push({ combo: hit.combo, x: hit.fx, y: curY });
    }
  }
  for (let i = 0; i < activeAtFinisher.length; i += 1) {
    for (let j = i + 1; j < activeAtFinisher.length; j += 1) {
      const a = activeAtFinisher[i];
      const b = activeAtFinisher[j];
      const dy = Math.abs(a.y - b.y);
      const dx = Math.abs(a.x - b.x);
      assert.ok(
        dy >= 34 || dx >= 110,
        `Feed combo #${a.combo} (${a.x},${a.y.toFixed(1)}) and #${b.combo} (${b.x},${b.y.toFixed(1)}) must not overlap`
      );
    }
  }
});

test('Round 9 #8: Upgraded dark-fantasy SVGs (hero, skeleton, elite, assassin, thornmail) are valid and cohesive', () => {
  const thickDarkOutline = /stroke="#090D16"\s+stroke-width="[34]/;
  for (const [label, svg] of [
    ['hero', getHeroSvg()],
    ['skeleton', getEnemySvg('skeleton')],
    ['elite', getEnemySvg('elite')],
    ['assassin', getEnemySvg('assassin')],
    ['thornmail', getItemSvg('thornmail')],
  ]) {
    assert.ok(svg.includes('<svg ') && svg.trim().endsWith('</svg>'), `${label} must be valid SVG`);
    assert.ok(!thickDarkOutline.test(svg), `${label} must not use thick cartoon outlines`);
  }
  // Thornmail no longer uses garish neon magenta/rose palette
  const thornSvg = getItemSvg('thornmail');
  assert.ok(!thornSvg.includes('#F43F5E') && !thornSvg.includes('#F0ABFC'), 'Thornmail should use dark-fantasy obsidian palette');
});

test('Round 9 #9: deserializeRunState / deserializeGameState strictly prevents NaN/Infinity from corrupted or missing fields', () => {
  assert.equal(deserializeGameState, deserializeRunState);

  const base = serializeRunState(createGameState(() => 0.3));
  const corrupted = {
    ...base,
    wave: undefined,
    hp: undefined,
    maxHp: 'not-a-number',
    gold: NaN,
    pendingUnlocks: Infinity,
    grid: {
      ...base.grid,
      nextInstanceId: 'bad',
      items: [
        { instanceId: NaN, itemId: 'short_sword', tier: Infinity, row: 2, col: 2, rotated: false },
        { instanceId: 2, itemId: 'whetstone', tier: 1, row: NaN, col: 2, rotated: false },
      ],
    },
    shop: {
      locked: false,
      nextOfferId: NaN,
      slots: [
        { offerId: NaN, itemId: 'short_sword', tier: 'bad', cost: NaN, sold: false },
        { offerId: 2, itemId: 'whetstone', tier: 2, cost: 6, sold: false },
        { offerId: 3, itemId: 'hourglass', tier: 1, cost: 5, sold: false },
      ],
    },
    runStats: {
      totalDamage: NaN,
      totalCrits: Infinity,
      totalMerges: undefined,
      totalGoldEarned: 'oops',
    },
  };

  const restored = deserializeGameState(corrupted, () => 0.3);
  assert.ok(restored, 'Corrupted numeric fields should safely fall back instead of producing NaN');
  assert.ok(Number.isFinite(restored.wave) && restored.wave === 1);
  assert.ok(Number.isFinite(restored.maxHp) && restored.maxHp === 60);
  assert.ok(Number.isFinite(restored.hp) && restored.hp === 60);
  assert.ok(Number.isFinite(restored.gold) && restored.gold === 10);
  assert.ok(Number.isFinite(restored.pendingUnlocks) && restored.pendingUnlocks >= 0);
  assert.equal(restored.grid.items.length, 1, 'Item with NaN row should be dropped');
  assert.equal(restored.grid.items[0].tier, 1, 'Item with Infinity tier should fall back to 1');
  assert.ok(Number.isFinite(restored.grid.nextInstanceId));
  assert.ok(restored.shop.slots.every((s) => Number.isFinite(s.cost) && s.cost >= 1));
  assert.equal(restored.runStats.totalDamage, 0);
  assert.equal(restored.runStats.totalCrits, 0);
  assert.equal(restored.runStats.totalMerges, 0);
  assert.equal(restored.runStats.totalGoldEarned, 0);

  // Explicit 0 HP (in DEFEAT phase) and 0 gold must be preserved (not overwritten by fallback!)
  const zeroSave = { ...base, phase: 'DEFEAT', hp: 0, gold: 0, pendingUnlocks: 0 };
  const restoredZero = deserializeGameState(zeroSave, () => 0.3);
  assert.equal(restoredZero.hp, 0, 'Valid 0 HP in DEFEAT must be preserved');
  assert.equal(restoredZero.gold, 0, 'Valid 0 gold must be preserved');
});
