import test from 'node:test';
import assert from 'node:assert/strict';

import { computeViewportLayout, LOGICAL_WIDTH, LOGICAL_HEIGHT } from '../src/runtime/viewport.js';
import { getFeedLayout } from '../scenes/feed.js';
import {
  createDetailScene,
  getDetailLayout,
  computeDragPoint,
  DRAG_THRESHOLD,
  TOUCH_DRAG_OFFSET_Y,
  isModalPhase,
} from '../scenes/detail.js';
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

test('Feed and Detail interactive controls satisfy >=44x44 touch targets, >=88x88 Feed CTA, spacing, and safe areas', () => {
  const feed = getFeedLayout();
  assertMinTouchTarget(feed.primaryBtn, 88, 88, 'Feed primaryBtn');
  assertMinTouchTarget(feed.muteBtn, 44, 44, 'Feed muteBtn');
  assertMinTouchTarget(feed.muteHit, 44, 44, 'Feed muteHit');
  assertMinTouchTarget(feed.detailBtn, 44, 44, 'Feed detailBtn');
  assertMinTouchTarget(feed.resetBtn, 44, 44, 'Feed resetBtn');
  assert.ok(verticalGap(feed.detailBtn, feed.resetBtn) >= 8, 'Feed detailBtn & resetBtn need >=8px gap');

  const detail = getDetailLayout();
  const controls = [
    ['backBtn', detail.backBtn],
    ['resetHudBtn', detail.resetHudBtn],
    ['muteHudBtn', detail.muteHudBtn],
    ['speedBtn', detail.speedBtn],
    ['inlineRotateBtn', detail.inlineRotateBtn],
    ['inlineSellBtn', detail.inlineSellBtn],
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
  assert.ok(horizontalGap(detail.inlineRotateBtn, detail.inlineSellBtn) >= 8, 'inlineRotateBtn & inlineSellBtn gap >= 8px');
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
  assert.ok(TOUCH_DRAG_OFFSET_Y <= -30, 'TOUCH_DRAG_OFFSET_Y should lift dragged item above finger');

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
