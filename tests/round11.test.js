import test from 'node:test';
import assert from 'node:assert/strict';

import { ITEM_LIST } from '../src/core/items.js';
import { RELICS } from '../src/core/relics.js';
import { createGameState } from '../src/core/gameState.js';
import { placeItem } from '../src/core/grid.js';
import { createStorageManager } from '../src/core/storage.js';
import { getEnemySvg } from '../src/ui/artAssets.js';
import { FEED_COMBO_HITS, createFeedScene } from '../scenes/feed.js';
import {
  CELL_SIZE,
  FLOAT_ZONE_BOUNDS,
  GRID_X,
  GRID_Y,
  allocateFloatPosition,
  buildShopPreviewSummary,
  createDetailScene,
  getDetailLayout,
  getRecycleHoverBannerRect,
} from '../scenes/detail.js';

function createMockStorage() {
  const map = new Map();
  return createStorageManager({
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  });
}

test('Round 11 #1: buildShopPreviewSummary returns concise self-contained line2 (<=26 chars, no ellipsis) for all 9 items across tiers 1-3', () => {
  assert.equal(ITEM_LIST.length, 9);
  for (const item of ITEM_LIST) {
    for (const tier of [1, 2, 3]) {
      const summary = buildShopPreviewSummary(item.id, tier, false);
      assert.ok(summary.line1.includes(item.name), `${item.id} T${tier} line1 should include item name`);
      assert.ok(summary.line2.startsWith('★ '), `${item.id} T${tier} line2 should start with ★`);
      assert.ok(!summary.line2.includes('…'), `${item.id} T${tier} line2 must not contain ellipsis`);
      assert.ok(
        summary.line2.length <= 26,
        `${item.id} T${tier} line2 "${summary.line2}" (${summary.line2.length} chars) must stay <= 26 chars to fit 258px inspector without truncation`
      );
    }
  }
  const pouchT1 = buildShopPreviewSummary('money_pouch', 1);
  assert.ok(pouchT1.line2.includes('+3G') && pouchT1.line2.includes('1G'), `money_pouch T1 must clearly show both +3G and 1G: ${pouchT1.line2}`);
});

test('Round 11 #2: Active shop tap, bag tap, successful rotation, and drag immediately dismiss non-critical restore toast while preserving error toasts', () => {
  const storage = createMockStorage();
  const state = createGameState(() => 0.25);
  state.wave = 3;
  state.gold = 20;
  state.grid.items = [];
  // Place a 2x1 wooden_shield in bag so it can be selected, rotated, and dragged
  placeItem(state.grid, { itemId: 'wooden_shield', tier: 1, row: 2, col: 1, rotated: false });
  state.shop.slots[0] = { offerId: 701, itemId: 'money_pouch', tier: 1, cost: 4, sold: false };
  state.shop.slots[1] = { offerId: 702, itemId: 'greatsword', tier: 1, cost: 99, sold: false };
  storage.saveRun(state);

  const layout = getDetailLayout();

  // Case A: Tapping affordable shop card immediately clears restore toast
  const sceneA = createDetailScene({ switchScene: () => {}, storage });
  sceneA.onEnter();
  assert.ok(sceneA.getStateSnapshot().toastText?.includes('已恢复上次进度'), 'Restore info toast should appear on load');
  const card0 = layout.shopCards[0];
  sceneA.onPointerDown({ x: card0.x + 20, y: card0.y + 30 });
  assert.equal(sceneA.getStateSnapshot().toastText, null, 'Tapping affordable shop card must clear info toast immediately');

  // Case B: First tap on unaffordable shop card selects it cleanly (toastText === null); clicking quick-buy shows 金币不足
  const card1 = layout.shopCards[1];
  sceneA.onPointerDown({ x: card1.x + 20, y: card1.y + 30 });
  assert.equal(sceneA.getStateSnapshot().selectedShopSlot, 1, 'First tap on unaffordable shop card must select it for inspection');
  assert.equal(sceneA.getStateSnapshot().toastText, null, 'First tap on unaffordable shop card must not block inspector with red toast');
  const qBtn = layout.inlineQuickBuyBtn;
  sceneA.onPointerDown({ x: qBtn.x + qBtn.w / 2, y: qBtn.y + qBtn.h / 2 });
  assert.ok(sceneA.getStateSnapshot().toastText?.includes('金币不足'), 'Clicking disabled quick-buy button must show insufficient gold error toast');

  // Case C: Tapping bag item immediately clears restore toast
  const sceneB = createDetailScene({ switchScene: () => {}, storage });
  sceneB.onEnter();
  assert.ok(sceneB.getStateSnapshot().toastText?.includes('已恢复上次进度'));
  const bagCellX = GRID_X + 1 * CELL_SIZE + CELL_SIZE / 2;
  const bagCellY = GRID_Y + 2 * CELL_SIZE + CELL_SIZE / 2;
  sceneB.onPointerDown({ x: bagCellX, y: bagCellY });
  assert.equal(sceneB.getStateSnapshot().toastText, null, 'Tapping bag item must clear info toast immediately');

  // Case D: Successful rotation clears non-critical toast (e.g., lock toast)
  sceneB.onPointerUp({ x: bagCellX, y: bagCellY });
  sceneB.onPointerDown({ x: layout.lockBtn.x + 10, y: layout.lockBtn.y + 10 });
  assert.ok(sceneB.getStateSnapshot().toastText?.includes('锁定'));
  sceneB.onPointerDown({ x: layout.rotateBtn.x + 20, y: layout.rotateBtn.y + 20 });
  assert.equal(sceneB.getStateSnapshot().toastText, null, 'Successful rotation must clear non-critical toast');
});

test('Round 11 #3: Drag-to-recycle hover confirmation banner sits strictly inside lower region of recycleZone', () => {
  const layout = getDetailLayout();
  const rz = layout.recycleZone;
  const banner = getRecycleHoverBannerRect(rz);
  assert.ok(banner.x >= rz.x && banner.x + banner.w <= rz.x + rz.w, 'Banner must stay horizontally inside recycleZone');
  assert.ok(banner.y >= rz.y + 70, 'Banner must anchor in lower region of recycleZone');
  assert.ok(banner.y + banner.h <= rz.y + rz.h, 'Banner must not overflow bottom of recycleZone');
});

test('Round 11 #4: Relic descriptions avoid orphan line wraps and no relic uses ¥ glyph', () => {
  const chalice = RELICS.find((r) => r.id === 'blood_chalice');
  const berserk = RELICS.find((r) => r.id === 'berserk_crit');
  const compass = RELICS.find((r) => r.id === 'golden_compass');

  assert.equal(chalice.desc, '生命上限 +20 并回复 20，每波胜利回 8 生命');
  assert.equal(berserk.desc, '暴击伤害提升至 225%，全武器暴击率 +8%');
  assert.notEqual(compass.glyph, '¥', 'golden_compass must not use ¥ fallback glyph');

  for (const relic of RELICS) {
    assert.ok(!relic.glyph.includes('¥'), `Relic ${relic.id} must not use ¥ glyph`);
    assert.ok(!relic.desc.includes('¥'), `Relic ${relic.id} desc must not contain ¥`);
    // Weighted width in CJK em units (ASCII/digits/spaces count as 0.52em, CJK as 1.0em)
    let emWidth = 0;
    for (const ch of relic.desc) {
      emWidth += ch.charCodeAt(0) <= 0x00ff ? 0.52 : 1.0;
    }
    assert.ok(
      emWidth <= 21.5,
      `Relic ${relic.id} desc "${relic.desc}" (width ${emWidth.toFixed(1)}em) should fit cleanly on 1 line without orphan wrap`
    );
  }
});

test('Round 11 #5: Feed hit 2 clears top-right COMBO badge and Boss HP lag trail snaps to 0 when bossHp <= 0', () => {
  const hit2 = FEED_COMBO_HITS[1];
  assert.equal(hit2.fx, 214);
  assert.equal(hit2.fy, 476);
  assert.equal(hit2.minY, 460);

  const feed = createFeedScene({ switchScene: () => {} });
  feed.onEnter();
  // Trigger Feed showcase by tapping primary button (Feed is tap-only)
  feed.onPointerDown({ x: 170, y: 670 });

  // Advance until Boss is slain (bossHp <= 0)
  for (let i = 0; i < 120; i += 1) {
    feed.update(0.05);
    const snap = feed.getStateSnapshot();
    if (snap.bossHp <= 0) {
      assert.equal(snap.bossTrailHp, 0, 'bossTrailHp must immediately snap to 0 when bossHp <= 0');
      break;
    }
  }
  assert.equal(feed.getStateSnapshot().bossHp, 0, 'Feed showcase should slay Boss');
  assert.equal(feed.getStateSnapshot().bossTrailHp, 0, 'Slain Boss must have 0 lag trail');
});

test('Round 11 #6: Upgraded slime, goblin, beast, and ogre SVGs have crisp dark-fantasy rim-lighting and rich details', () => {
  const slime = getEnemySvg('slime');
  const goblin = getEnemySvg('goblin');
  const beast = getEnemySvg('beast');
  const ogre = getEnemySvg('ogre');

  assert.ok(slime.includes('slCoreGlow') && slime.includes('slSpike'), 'slime SVG should have glowing core and base crystal spikes');
  assert.ok(goblin.includes('#BAE6FD') && goblin.includes('gbLeather'), 'goblin SVG should have cool rim-light and leather straps/buckle');
  assert.ok(beast.includes('bsBronze') && beast.includes('#B91C1C'), 'beast SVG should have scarred bronze brow-plate and blood-tinted tusks');
  assert.ok(ogre.includes('ogCleaver') && ogre.includes('#FEF08A'), 'ogre SVG should have molten-runed war-cleaver and rim-light');

  const thickCartoonOutline = /stroke="#090D16"\s+stroke-width="[34]/;
  for (const [name, svg] of [['slime', slime], ['goblin', goblin], ['beast', beast], ['ogre', ogre]]) {
    assert.ok(svg.includes('<svg ') && svg.trim().endsWith('</svg>'), `${name} SVG must be valid`);
    assert.ok(!thickCartoonOutline.test(svg), `${name} SVG must not use thick cartoon outlines`);
    assert.ok(!svg.includes('¥'), `${name} SVG must not contain ¥`);
  }
});

test('Round 11 #7: Combat float allocator maintains >= 24px vertical breathing room for simultaneous enemy lane floats', () => {
  const baseX = 266;
  const baseY = 112;
  const p1 = allocateFloatPosition([], baseX, baseY, 'enemy', 'normal'); // e.g. 格挡反伤 -59
  const p2 = allocateFloatPosition([p1], baseX, baseY, 'enemy', 'poison'); // e.g. 毒素 -18
  const p3 = allocateFloatPosition([p1, p2], baseX, baseY, 'enemy', 'normal');

  assert.ok(p1.y >= FLOAT_ZONE_BOUNDS.minY && p1.y <= FLOAT_ZONE_BOUNDS.maxY);
  assert.ok(p2.y >= FLOAT_ZONE_BOUNDS.minY && p2.y <= FLOAT_ZONE_BOUNDS.maxY);
  assert.ok(p3.y >= FLOAT_ZONE_BOUNDS.minY && p3.y <= FLOAT_ZONE_BOUNDS.maxY);

  const pairs = [
    [p1, p2, 'normal vs poison'],
    [p1, p3, 'normal vs normal'],
    [p2, p3, 'poison vs normal'],
  ];
  for (const [a, b, label] of pairs) {
    const dx = Math.abs(a.x - b.x);
    const dy = Math.abs(a.y - b.y);
    assert.ok(
      dy >= 24 || dx >= 84,
      `${label} must have >=24px vertical spacing or >=84px horizontal spacing, got dx=${dx}, dy=${dy}`
    );
  }
});
