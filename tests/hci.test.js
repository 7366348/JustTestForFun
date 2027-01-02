import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { computeViewportLayout, LOGICAL_WIDTH, LOGICAL_HEIGHT } from '../src/runtime/viewport.js';
import { createFeedScene, getFeedLayout } from '../scenes/feed.js';
import {
  createDetailScene,
  getDetailLayout,
  computeDragPoint,
  DRAG_THRESHOLD,
  TOUCH_DRAG_OFFSET_Y,
  FLOAT_ZONE_BOUNDS,
  isModalPhase,
  isHoveringRecycleZone,
  getActiveMergeTargetIds,
  allocateFloatPosition,
} from '../scenes/detail.js';
import { findMergeableBagItems, placeItem } from '../src/core/grid.js';
import { computeTileVisualMetrics } from '../src/ui/itemRenderer.js';
import { drawFittedText, wrapTextLines } from '../src/ui/canvasUtils.js';
import { createGameState } from '../src/core/gameState.js';
import { createStorageManager } from '../src/core/storage.js';
import { RELICS } from '../src/core/relics.js';

function assertMinTouchTarget(rect, minW, minH, name) {
  assert.ok(rect, `${name} rect must exist`);
  assert.ok(rect.w >= minW, `${name} width ${rect.w} < ${minW}`);
  assert.ok(rect.h >= minH, `${name} height ${rect.h} < ${minH}`);
  assert.ok(rect.x >= 0 && rect.x + rect.w <= LOGICAL_WIDTH, `${name} exceeds horizontal bounds`);
  assert.ok(rect.y >= 0 && rect.y + rect.h <= LOGICAL_HEIGHT, `${name} exceeds vertical bounds`);
}

function horizontalGap(a, b) {
  return b.x - (a.x + a.w);
}

function verticalGap(a, b) {
  return b.y - (a.y + a.h);
}

function createMockCtx(charWidthRatio = 0.6) {
  let currentSize = 12;
  const drawn = [];
  return {
    drawn,
    set font(val) {
      const m = /(\d+(?:\.\d+)?)px/.exec(String(val));
      if (m) currentSize = Number(m[1]);
    },
    get font() {
      return `${currentSize}px sans-serif`;
    },
    measureText(str) {
      let width = 0;
      for (const ch of String(str)) {
        // CJK chars are roughly 1.0em, ASCII roughly charWidthRatio em
        width += /[\u4e00-\u9fff]/.test(ch) ? currentSize : currentSize * charWidthRatio;
      }
      return { width };
    },
    fillText(text, x, y) {
      drawn.push({ text, x, y, size: currentSize });
    },
  };
}

test('Feed and Detail interactive controls satisfy >=44x44 touch targets, >=88x88 Feed hot-zones, spacing, and safe areas', () => {
  const feed = getFeedLayout();
  assertMinTouchTarget(feed.primaryBtn, 88, 88, 'Feed primaryBtn');
  assertMinTouchTarget(feed.muteBtn, 44, 44, 'Feed muteBtn');
  assertMinTouchTarget(feed.muteHit, 88, 88, 'Feed muteHit');
  assertMinTouchTarget(feed.whetstoneCard, 88, 88, 'Feed whetstoneCard');
  assertMinTouchTarget(feed.centerSlotHit, 88, 88, 'Feed centerSlotHit');
  assertMinTouchTarget(feed.detailBtn, 88, 88, 'Feed detailBtn');
  assertMinTouchTarget(feed.resetBtn, 88, 88, 'Feed resetBtn');
  assert.ok(horizontalGap(feed.resetBtn, feed.detailBtn) >= 8, 'Feed resetBtn & detailBtn need >=8px horizontal gap');
  assert.ok(feed.rightSafeReserve >= 64, 'Feed must reserve >=64px on right for Douyin interaction bar');
  for (const [name, rect] of [
    ['primaryBtn', feed.primaryBtn],
    ['detailBtn', feed.detailBtn],
    ['resetBtn', feed.resetBtn],
    ['whetstoneCard', feed.whetstoneCard],
    ['bossCard', feed.bossCard],
    ['centerSlotHit', feed.centerSlotHit],
    ['muteHit', feed.muteHit],
  ]) {
    assert.ok(
      rect.x + rect.w <= LOGICAL_WIDTH - 64,
      `Feed ${name} right edge (${rect.x + rect.w}) must stay clear of right 64px Douyin bar`
    );
  }

  const detail = getDetailLayout();
  const controls = [
    ['backBtn', detail.backBtn],
    ['resetHudBtn', detail.resetHudBtn],
    ['muteHudBtn', detail.muteHudBtn],
    ['speedBtn', detail.speedBtn],
    ['inlineSellBtn', detail.inlineSellBtn],
    ['inlineQuickBuyBtn', detail.inlineQuickBuyBtn],
    ['refreshBtn', detail.refreshBtn],
    ['lockBtn', detail.lockBtn],
    ['rotateBtn', detail.rotateBtn],
    ['battleBtn', detail.battleBtn],
    ['restartBtn', detail.restartBtn],
    ['endFeedBtn', detail.endFeedBtn],
  ];
  for (const [name, rect] of controls) {
    assertMinTouchTarget(rect, 44, 44, `Detail ${name}`);
  }
  detail.shopCards.forEach((c, i) => assertMinTouchTarget(c, 44, 44, `shopCard[${i}]`));
  detail.relicCards.forEach((c, i) => assertMinTouchTarget(c, 44, 44, `relicCard[${i}]`));

  // Spacing between adjacent / destructive controls
  assert.ok(horizontalGap(detail.resetHudBtn, detail.muteHudBtn) >= 8, 'resetHudBtn & muteHudBtn gap >= 8px');
  assert.equal(detail.inlineRotateBtn, undefined, 'duplicate inlineRotateBtn should be removed');
  assert.ok(horizontalGap(detail.refreshBtn, detail.lockBtn) >= 8, 'refreshBtn & lockBtn gap >= 8px');
  assert.ok(horizontalGap(detail.lockBtn, detail.rotateBtn) >= 8, 'lockBtn & rotateBtn gap >= 8px');
  assert.ok(verticalGap(detail.restartBtn, detail.endFeedBtn) >= 8, 'restartBtn & endFeedBtn gap >= 8px');

  // Bottom safe-area clearance (safeBottom = 24)
  assert.ok(detail.battleBtn.y + detail.battleBtn.h <= LOGICAL_HEIGHT - 24, 'battleBtn clears bottom safe area');

  // Multi-viewport layout scaling sanity (390x844, 375x667, 430x932)
  for (const [vw, vh] of [
    [390, 844],
    [375, 667],
    [430, 932],
  ]) {
    const vp = computeViewportLayout(vw, vh, 2);
    assert.equal(vp.logicalWidth, LOGICAL_WIDTH);
    assert.equal(vp.logicalHeight, LOGICAL_HEIGHT);
    assert.ok(vp.cssWidth <= vw && vp.cssHeight <= vh, `viewport ${vw}x${vh} fits within screen`);
    assert.ok(vp.pixelWidth > 0 && vp.pixelHeight > 0);
  }
});

test('Touch drag offset, drag threshold, and cancel snap-back prevent accidental buys and obscured targets', () => {
  assert.ok(DRAG_THRESHOLD >= 8, 'DRAG_THRESHOLD should be >= 8px to avoid tap wobble');
  assert.ok(
    TOUCH_DRAG_OFFSET_Y <= -16 && TOUCH_DRAG_OFFSET_Y >= -24,
    'TOUCH_DRAG_OFFSET_Y should lift dragged item above finger without overshooting adjacent grid cells'
  );

  const pt = { x: 180, y: 400 };
  const touchMoved = computeDragPoint(pt, 'touch', true);
  assert.equal(touchMoved.x, 180);
  assert.equal(touchMoved.y, 400 + TOUCH_DRAG_OFFSET_Y);

  const touchNotMoved = computeDragPoint(pt, 'touch', false);
  assert.equal(touchNotMoved.y, 400);

  const mouseMoved = computeDragPoint(pt, 'mouse', true);
  assert.equal(mouseMoved.y, 400);

  // Clamp near top edge
  const topClamped = computeDragPoint({ x: 180, y: 10 }, 'touch', true);
  assert.ok(topClamped.y >= 24);

  // End-to-end scene drag cancel / snap-back without mutating gold or bag
  const scene = createDetailScene({ switchScene: () => {} });
  scene.onEnter();
  const layout = getDetailLayout();
  const before = scene.getStateSnapshot();

  // Small wobble on shop card (< DRAG_THRESHOLD) -> selects card, does NOT buy
  const card0 = layout.shopCards[0];
  const cx = card0.x + card0.w / 2;
  const cy = card0.y + card0.h / 2;
  scene.onPointerDown({ x: cx, y: cy }, { pointerType: 'touch' });
  scene.onPointerMove({ x: cx + 4, y: cy - 3 });
  scene.onPointerUp({ x: cx + 4, y: cy - 3 });
  const afterTap = scene.getStateSnapshot();
  assert.equal(afterTap.gold, before.gold);
  assert.equal(afterTap.bagItemCount, before.bagItemCount);
  assert.equal(afterTap.selectedShopSlot, 0);

  // Drag shop card onto locked outer cell (row 0, col 0) -> cancels with snap-back
  scene.onPointerDown({ x: cx, y: cy }, { pointerType: 'mouse' });
  scene.onPointerMove({ x: layout.gridRect.x + 15, y: layout.gridRect.y + 15 });
  assert.equal(scene.getStateSnapshot().isDragging, true);
  scene.onPointerUp({ x: layout.gridRect.x + 15, y: layout.gridRect.y + 15 });
  const afterInvalidDrop = scene.getStateSnapshot();
  assert.equal(afterInvalidDrop.gold, before.gold);
  assert.equal(afterInvalidDrop.bagItemCount, before.bagItemCount);
  assert.equal(afterInvalidDrop.hasSnapBack, true);

  // Snap-back clears after animation duration
  scene.update(0.25);
  assert.equal(scene.getStateSnapshot().hasSnapBack, false);
});

test('Modals (RELIC, VICTORY, DEFEAT) completely intercept background HUD/grid/shop clicks', () => {
  assert.equal(isModalPhase('RELIC'), true);
  assert.equal(isModalPhase('VICTORY'), true);
  assert.equal(isModalPhase('DEFEAT'), true);
  assert.equal(isModalPhase('PREP'), false);
  assert.equal(isModalPhase('COMBAT'), false);

  // Build a saved state in RELIC phase via mock storage
  const map = new Map();
  const mockBackend = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
  const storage = createStorageManager(mockBackend);
  const relicState = createGameState(() => 0.25);
  relicState.wave = 4;
  relicState.phase = 'RELIC';
  relicState.relicChoices = RELICS.slice(0, 3);
  storage.saveRun(relicState);

  let switchedTo = null;
  let muteToggled = false;
  const scene = createDetailScene({
    switchScene: (name) => {
      switchedTo = name;
    },
    audio: {
      play: () => {},
      isMuted: () => false,
      toggleMute: () => {
        muteToggled = true;
      },
    },
    storage,
  });
  scene.onEnter();
  assert.equal(scene.getStateSnapshot().phase, 'RELIC');

  const layout = getDetailLayout();
  // Clicking Top HUD backBtn, muteHudBtn, resetHudBtn, or battleBtn must NOT penetrate modal
  scene.onPointerDown({ x: layout.backBtn.x + 10, y: layout.backBtn.y + 10 });
  scene.onPointerDown({ x: layout.muteHudBtn.x + 10, y: layout.muteHudBtn.y + 10 });
  scene.onPointerDown({ x: layout.resetHudBtn.x + 10, y: layout.resetHudBtn.y + 10 });
  scene.onPointerDown({ x: layout.battleBtn.x + 20, y: layout.battleBtn.y + 20 });

  assert.equal(switchedTo, null, 'backBtn must not trigger behind RELIC modal');
  assert.equal(muteToggled, false, 'muteHudBtn must not trigger behind RELIC modal');
  assert.equal(scene.getStateSnapshot().phase, 'RELIC', 'phase must remain RELIC');

  // Clicking relic card 0 DOES select relic and transition back to PREP
  const r0 = layout.relicCards[0];
  scene.onPointerDown({ x: r0.x + 30, y: r0.y + 30 });
  assert.equal(scene.getStateSnapshot().phase, 'PREP');
  assert.equal(scene.getStateSnapshot().ownedRelics.length, 1);
});

test('Orphan-safe wrapTextLines and drawFittedText handle long copy and extreme numbers without overflow', () => {
  const ctx = createMockCtx();
  ctx.font = '500 10px sans-serif';
  const lines = wrapTextLines(ctx, '十字武器+35%伤/15%暴', 100, 2);
  assert.ok(lines.length <= 2);
  for (const line of lines) {
    assert.ok(!line.startsWith('%'), `Line should not start with orphan '%': ${JSON.stringify(lines)}`);
  }

  // Extreme numbers auto-shrink to fit within maxWidth
  const res = drawFittedText(ctx, '12850 (1420.5/s)', 80, 30, 110, 13, 8, '800');
  ctx.font = `800 ${res.fontSize}px sans-serif`;
  assert.ok(ctx.measureText(res.text).width <= 110, 'Fitted text must not exceed maxWidth');
});

test('Proactive 2-in-1 merge target identification works for shop selection, bag selection, dragging, and respects MAX_TIER', () => {
  const game = createGameState(() => 0.1);
  // Starter short_sword tier 1 is at (2,2), instanceId 1
  const starter = game.grid.items[0];
  assert.equal(starter.itemId, 'short_sword');

  // Place another tier-1 short_sword at (1,1) and a tier-3 short_sword at (1,2)
  const second = placeItem(game.grid, { itemId: 'short_sword', row: 1, col: 1, tier: 1 }).item;
  const maxTier = placeItem(game.grid, { itemId: 'short_sword', row: 1, col: 2, tier: 3 }).item;

  // findMergeableBagItems finds both tier-1 items, excludes tier-3
  const allMatches = findMergeableBagItems(game.grid, 'short_sword', 1);
  assert.equal(allMatches.length, 2);
  assert.ok(!allMatches.some((it) => it.instanceId === maxTier.instanceId));
  assert.equal(findMergeableBagItems(game.grid, 'short_sword', 3).length, 0);

  // Selecting a shop slot with short_sword tier 1 highlights both tier-1 bag items
  game.shop.slots[0] = { itemId: 'short_sword', tier: 1, cost: 4, sold: false };
  const shopTargets = getActiveMergeTargetIds(game, null, null, 0);
  assert.equal(shopTargets.has(starter.instanceId), true);
  assert.equal(shopTargets.has(second.instanceId), true);
  assert.equal(shopTargets.has(maxTier.instanceId), false);

  // Selecting a bag item highlights ONLY the other same-tier bag item (excludes self)
  const bagTargets = getActiveMergeTargetIds(game, null, starter.instanceId, null);
  assert.equal(bagTargets.has(starter.instanceId), false);
  assert.equal(bagTargets.has(second.instanceId), true);

  // Dragging a bag item highlights the other same-tier bag item
  const dragTargets = getActiveMergeTargetIds(
    game,
    { source: 'bag', moved: true, instanceId: starter.instanceId, itemId: 'short_sword', tier: 1 },
    starter.instanceId,
    null
  );
  assert.equal(dragTargets.has(starter.instanceId), false);
  assert.equal(dragTargets.has(second.instanceId), true);
});

test('Recycle zone hover detection distinguishes bag drag inside/outside recycleZone from shop drag', () => {
  const layout = getDetailLayout();
  const rz = layout.recycleZone;
  const insidePt = { x: rz.x + rz.w / 2, y: rz.y + rz.h / 2 };
  const outsidePt = { x: rz.x + rz.w / 2, y: rz.y - 40 };

  assert.equal(
    isHoveringRecycleZone({ source: 'bag', moved: true, rawX: insidePt.x, rawY: insidePt.y }, rz),
    true
  );
  assert.equal(
    isHoveringRecycleZone({ source: 'bag', moved: true, rawX: outsidePt.x, rawY: outsidePt.y }, rz),
    false
  );
  assert.equal(
    isHoveringRecycleZone({ source: 'bag', moved: false, rawX: insidePt.x, rawY: insidePt.y }, rz),
    false
  );
  assert.equal(
    isHoveringRecycleZone({ source: 'shop', moved: true, rawX: insidePt.x, rawY: insidePt.y }, rz),
    false
  );
});

test('Combat float position allocator stays strictly above HP bars, below wave title, and staggers collisions', () => {
  const active = [];
  for (let i = 0; i < 6; i += 1) {
    const pos = allocateFloatPosition(active, 266, 130, 'enemy');
    assert.ok(pos.y >= FLOAT_ZONE_BOUNDS.minY, `float y=${pos.y} must stay below wave title`);
    assert.ok(pos.y <= FLOAT_ZONE_BOUNDS.maxY, `float y=${pos.y} must stay above HP bars (y=164)`);
    assert.ok(pos.x >= FLOAT_ZONE_BOUNDS.enemyMinX && pos.x <= FLOAT_ZONE_BOUNDS.enemyMaxX);
    active.push(pos);
  }
  // First two enemy floats at identical base coords must stagger apart
  assert.ok(
    Math.abs(active[0].x - active[1].x) >= 20 || Math.abs(active[0].y - active[1].y) >= 12,
    'Simultaneous floats must stagger instead of stacking identically'
  );

  // Player lane stays on the left side and within vertical safe zone
  const pPos = allocateFloatPosition(active, 80, 175, 'player');
  assert.ok(pPos.x >= FLOAT_ZONE_BOUNDS.playerMinX && pPos.x <= FLOAT_ZONE_BOUNDS.playerMaxX);
  assert.ok(pPos.y <= FLOAT_ZONE_BOUNDS.maxY, 'Clamped above player HP bar');
});

test('Multi-cell tile visual metrics orient rotated items cleanly without distortion and prevent 3-star vs synergy badge overlap', () => {
  // 1x3 vertical Greatsword vs 3x1 horizontal Greatsword
  const gsVertRect = { x: 0, y: 0, w: 54, h: 162 };
  const gsHorizRect = { x: 0, y: 0, w: 162, h: 54 };
  const gsVert = computeTileVisualMetrics(gsVertRect, 3, 2, 'greatsword', false, true);
  const gsHoriz = computeTileVisualMetrics(gsHorizRect, 3, 2, 'greatsword', true, true);
  assert.equal(gsVert.iconAngle, 0);
  assert.ok(Math.abs(gsHoriz.iconAngle + Math.PI / 2) < 0.001, 'Rotated 3x1 greatsword rotates horizontally');
  assert.equal(gsVert.iconScaleX, gsVert.iconScaleY, 'Vertical 1x3 greatsword must scale uniformly (no aspect distortion)');
  assert.equal(gsHoriz.iconScaleX, gsHoriz.iconScaleY, 'Horizontal 3x1 greatsword must scale uniformly (no aspect distortion)');

  // Verify 1x3 greatsword rendered box fits inside tile and clears top stars/badge & bottom name
  const gsVertH = gsVert.iconSize * 1.06 * 1.5 * gsVert.iconScaleY;
  const gsVertW = gsVertH * (112 / 224);
  assert.ok(gsVertW <= gsVertRect.w - 4, `1x3 greatsword width (${gsVertW.toFixed(1)}) stays inside tile`);
  assert.ok(gsVert.iconCy - gsVertH / 2 >= gsVert.starY + gsVert.starSize + 2, '1x3 greatsword top clears tier stars');
  assert.ok(gsVert.iconCy + gsVertH / 2 <= gsVertRect.h - gsVert.nameSize - 6, '1x3 greatsword bottom clears item name');

  // Narrow 54px tile with 3 stars + synergy badge must NOT overlap horizontally
  assert.ok(gsVert.badge, 'Synergy badge exists');
  assert.ok(
    gsVert.starX + gsVert.starEstimatedW + 2 <= gsVert.badge.x,
    `3-star right edge (${gsVert.starX + gsVert.starEstimatedW}) must stay clear of badge x (${gsVert.badge.x})`
  );

  // 2x2 Tower Shield scales up stars and badge cleanly
  const ts = computeTileVisualMetrics({ x: 0, y: 0, w: 108, h: 108 }, 2, 3, 'tower_shield', false, true);
  assert.ok(ts.iconSize > gsVert.iconSize, '2x2 Tower Shield icon scales larger than 1x3 narrow icon');
  assert.equal(ts.iconScaleX, ts.iconScaleY, '2x2 Tower Shield scales uniformly');
  assert.ok(ts.badge.w >= 22, '2x2 badge scales harmoniously');

  // 1x2 vs 2x1 Poison Dagger & Wooden Shield orientation and uniform scaling
  const pdHoriz = computeTileVisualMetrics({ x: 0, y: 0, w: 108, h: 54 }, 1, 1, 'poison_dagger', true, true);
  const wsHoriz = computeTileVisualMetrics({ x: 0, y: 0, w: 108, h: 54 }, 1, 1, 'wooden_shield', false, true);
  const wsVert = computeTileVisualMetrics({ x: 0, y: 0, w: 54, h: 108 }, 1, 1, 'wooden_shield', true, true);
  assert.ok(Math.abs(pdHoriz.iconAngle + Math.PI / 2) < 0.001);
  assert.equal(wsHoriz.iconAngle, 0);
  assert.ok(Math.abs(wsVert.iconAngle - Math.PI / 2) < 0.001);
  assert.equal(pdHoriz.iconScaleX, pdHoriz.iconScaleY, 'Poison dagger scales uniformly');
  assert.equal(wsHoriz.iconScaleX, wsHoriz.iconScaleY, 'Horizontal wooden shield scales uniformly');
  assert.equal(wsVert.iconScaleX, wsVert.iconScaleY, 'Vertical wooden shield scales uniformly');

  // Vertical 1x2 wooden shield fits inside 54x108 tile with safe clearance from top bar & bottom name
  const wsVertVisualW = wsVert.iconSize * 1.06 * wsVert.iconScaleX;
  const wsVertVisualH = wsVert.iconSize * 1.06 * 1.5 * wsVert.iconScaleY;
  assert.ok(wsVertVisualW <= 54 - 4, `1x2 wooden shield width (${wsVertVisualW.toFixed(1)}) stays inside tile`);
  assert.ok(wsVert.iconCy - wsVertVisualH / 2 >= wsVert.starY + wsVert.starSize + 2, '1x2 wooden shield clears top stars');
  assert.ok(wsVert.iconCy + wsVertVisualH / 2 <= 108 - wsVert.nameSize - 6, '1x2 wooden shield clears bottom name');
});

function collectRuntimeFiles(rootDir) {
  const results = [];
  const entries = ['index.html', 'scenes', 'src'];
  const walk = (target) => {
    const stat = fs.statSync(target);
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(target)) {
        walk(path.join(target, name));
      }
    } else if (/\.(html|js|mjs|css)$/i.test(target)) {
      results.push(target);
    }
  };
  for (const rel of entries) {
    const full = path.join(rootDir, rel);
    if (fs.existsSync(full)) walk(full);
  }
  return results;
}

test('Douyin mini-site compliance: tap-only Feed, >=88x88 hot-zones, right-bar avoidance, clean copy, zero network/inputs/forbidden assets', () => {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const feedPath = path.join(repoRoot, 'scenes', 'feed.js');
  const feedSource = fs.readFileSync(feedPath, 'utf8');

  // 1. Feed scene is strictly Tap-Only: no onPointerMove drag handler or whetstoneDrag state
  assert.ok(!feedSource.includes('onPointerMove'), 'scenes/feed.js must not define onPointerMove drag handling');
  assert.ok(!feedSource.includes('whetstoneDrag'), 'scenes/feed.js must not contain whetstoneDrag state');

  let muteToggled = false;
  let switchedTo = null;
  const feedScene = createFeedScene({
    switchScene: (name) => {
      switchedTo = name;
    },
    audio: {
      play: () => {},
      isMuted: () => muteToggled,
      toggleMute: () => {
        muteToggled = !muteToggled;
        return muteToggled;
      },
    },
  });
  assert.equal(typeof feedScene.onPointerMove, 'undefined', 'Feed scene must not expose onPointerMove');
  assert.equal(typeof feedScene.onPointerUp, 'undefined', 'Feed scene must not expose onPointerUp drag logic');

  const noopGrad = { addColorStop() {} };
  const noopCtx = {
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, arcTo() {},
    ellipse() {}, quadraticCurveTo() {}, bezierCurveTo() {}, roundRect() {}, rect() {},
    clip() {}, fill() {}, stroke() {}, fillRect() {}, strokeRect() {}, setLineDash() {},
    fillText() {}, strokeText() {}, drawImage() {},
    measureText: (s) => ({ width: String(s).length * 8 }),
    createLinearGradient: () => noopGrad,
    createRadialGradient: () => noopGrad,
  };

  // Verify all 3 tap triggers (whetstoneCard, centerSlotHit, primaryBtn) directly trigger showcase
  const layout = getFeedLayout();
  for (const [label, rect] of [
    ['whetstoneCard', layout.whetstoneCard],
    ['centerSlotHit', layout.centerSlotHit],
    ['primaryBtn', layout.primaryBtn],
  ]) {
    feedScene.onEnter();
    feedScene.render(noopCtx, { logicalWidth: LOGICAL_WIDTH, logicalHeight: LOGICAL_HEIGHT });
    feedScene.onPointerDown({ x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 });
    assert.equal(feedScene.getStateSnapshot().phase, 'flying', `Tapping ${label} must directly trigger flying phase`);
  }

  // Verify muteHit (>=88x88) toggles mute
  feedScene.onEnter();
  feedScene.render(noopCtx, { logicalWidth: LOGICAL_WIDTH, logicalHeight: LOGICAL_HEIGHT });
  feedScene.onPointerDown({ x: layout.muteHit.x + 70, y: layout.muteHit.y + 70 });
  assert.equal(muteToggled, true, 'Tapping expanded 88x88 muteHit must toggle mute');

  // Verify victory replay (resetBtn) and detail entry (detailBtn)
  feedScene.onPointerDown({ x: layout.primaryBtn.x + 40, y: layout.primaryBtn.y + 40 });
  for (let i = 0; i < 120; i += 1) feedScene.update(0.03);
  assert.equal(feedScene.getStateSnapshot().phase, 'victory');
  feedScene.onPointerDown({ x: layout.resetBtn.x + 44, y: layout.resetBtn.y + 44 });
  assert.equal(feedScene.getStateSnapshot().phase, 'idle', 'Tapping 88x88 resetBtn must reset Feed demo');
  feedScene.onPointerDown({ x: layout.primaryBtn.x + 40, y: layout.primaryBtn.y + 40 });
  for (let i = 0; i < 120; i += 1) feedScene.update(0.03);
  feedScene.onPointerDown({ x: layout.detailBtn.x + 44, y: layout.detailBtn.y + 44 });
  assert.equal(switchedTo, 'detail', 'Tapping detailBtn must switch to detail scene');

  // 2. Clean in-game mechanism copy in scenes/feed.js (zero tap-bait or drag-prompt wording)
  const forbiddenFeedCopy = ['点一下', '点击', '轻触', '拖入', '拖拽', '拖动', '单击'];
  for (const phrase of forbiddenFeedCopy) {
    assert.ok(!feedSource.includes(phrase), `scenes/feed.js must not contain forbidden prompt copy: "${phrase}"`);
  }

  // 3. Zero free-text inputs, forbidden media formats, or network/external links across runtime files
  const runtimeFiles = collectRuntimeFiles(repoRoot);
  assert.ok(runtimeFiles.length > 0, 'Must scan runtime files');
  for (const filePath of runtimeFiles) {
    const rel = path.relative(repoRoot, filePath);
    const content = fs.readFileSync(filePath, 'utf8');
    assert.ok(!/<input\b|<textarea\b|\bprompt\s*\(/i.test(content), `${rel} must not contain free-text inputs`);
    assert.ok(!/\.(webp|ogg|woff2)\b/i.test(content), `${rel} must not reference forbidden asset formats`);
    assert.ok(
      !/\b(fetch\s*\(|XMLHttpRequest|WebSocket|window\.open\s*\()/.test(content),
      `${rel} must not perform network requests or window.open`
    );
    const strippedXmlns = content.replaceAll('http://www.w3.org/2000/svg', '');
    assert.ok(!/https?:\/\//i.test(strippedXmlns), `${rel} must not contain external http(s) links`);
  }
});
