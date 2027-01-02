import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { getFeedLayout, createFeedScene } from '../scenes/feed.js';
import {
  LOGICAL_WIDTH,
  LOGICAL_HEIGHT,
  computeViewportLayout,
} from '../src/runtime/viewport.js';
import {
  createFeedTapRecognizer,
  getTouchActionForScene,
  shouldInterceptPointerForScene,
} from '../src/runtime/gesturePolicy.js';
import { SceneManager } from '../src/runtime/sceneManager.js';

test('Feed compliance #1: Top pill, hero headline, and 3x3 backpack grid are truly centered (cx = 195)', () => {
  const layout = getFeedLayout();
  assert.equal(layout.screenCenterX, 195, 'Logical screen center must be 195 on 390px width');

  const topPillCenter = layout.topPill.x + layout.topPill.w / 2;
  assert.equal(topPillCenter, 195, 'Top subtitle pill must be centered at cx = 195');
  assert.ok(
    layout.topPill.x > layout.muteBtn.x + layout.muteBtn.w + 16,
    'Top subtitle pill must cleanly clear top-left muteBtn'
  );

  const gridCenter = layout.gridX + (layout.cellSize * 3) / 2;
  assert.equal(gridCenter, 195, '3x3 backpack grid must be centered at cx = 195');

  const centerSlotMidX = layout.centerSlot.x + layout.centerSlot.w / 2;
  assert.equal(centerSlotMidX, 195, 'Center whetstone slot must be centered at cx = 195');
});

test('Feed compliance #2: Mid-lower region clears right Douyin bar (>=64px) with balanced left margin & clears bottom caption bar (>=140px)', () => {
  const layout = getFeedLayout();

  // Right-side local clearance in mid-lower area
  assert.ok(layout.rightSafeReserve >= 64, 'Right safe reserve must be >= 64px');
  assert.ok(layout.contentX >= 24, 'Mid-lower left margin must be >= 24px for balanced visual gravity');

  for (const [name, rect] of [
    ['whetstoneCard', layout.whetstoneCard],
    ['bossCard', layout.bossCard],
    ['primaryBtn', layout.primaryBtn],
    ['resetBtn', layout.resetBtn],
    ['detailBtn', layout.detailBtn],
  ]) {
    assert.ok(
      rect.x + rect.w <= LOGICAL_WIDTH - 64,
      `${name} right edge (${rect.x + rect.w}) must clear right 64px Douyin bar`
    );
  }

  // Bottom safe area for Douyin caption bar (110–140px)
  assert.ok(layout.bottomSafeReserve >= 140, `Bottom safe reserve (${layout.bottomSafeReserve}) must be >= 140px`);
  for (const [name, rect] of [
    ['primaryBtn', layout.primaryBtn],
    ['resetBtn', layout.resetBtn],
    ['detailBtn', layout.detailBtn],
  ]) {
    assert.ok(
      rect.y + rect.h <= LOGICAL_HEIGHT - 140,
      `${name} bottom edge (${rect.y + rect.h}) must stay above bottom 140px Douyin caption bar`
    );
  }

  // Removed y=752 bottom footer caption
  const feedSrc = fs.readFileSync(path.resolve('scenes/feed.js'), 'utf8');
  assert.ok(
    !feedSrc.includes('752') && !feedSrc.includes('放入暴击磨刀石，体验双剑 4 段连携暴击'),
    'scenes/feed.js must remove the old y=752 bottom caption line'
  );
});

test('Feed compliance #3: All Feed interactive hot-zones are >= 88x88 logical px and >= 44x44 CSS px across 375x667, 390x844, 430x932', () => {
  const layout = getFeedLayout();
  const hotZones = [
    ['muteHit', layout.muteHit],
    ['centerSlotHit', layout.centerSlotHit],
    ['whetstoneCard', layout.whetstoneCard],
    ['primaryBtn', layout.primaryBtn],
    ['resetBtn', layout.resetBtn],
    ['detailBtn', layout.detailBtn],
  ];

  for (const [name, rect] of hotZones) {
    assert.ok(rect.w >= 88 && rect.h >= 88, `${name} (${rect.w}x${rect.h}) must be >= 88x88 logical px`);
    assert.ok(rect.x >= 0 && rect.y >= 0, `${name} must stay within canvas top-left bounds`);
    assert.ok(
      rect.x + rect.w <= LOGICAL_WIDTH && rect.y + rect.h <= LOGICAL_HEIGHT,
      `${name} must stay within canvas bottom-right bounds`
    );
  }

  for (const [vw, vh] of [
    [375, 667],
    [390, 844],
    [430, 932],
  ]) {
    const vp = computeViewportLayout(vw, vh, 2);
    const cssScaleX = vp.cssWidth / LOGICAL_WIDTH;
    const cssScaleY = vp.cssHeight / LOGICAL_HEIGHT;
    assert.ok(vp.cssWidth <= vw && vp.cssHeight <= vh, `Viewport ${vw}x${vh} must fit without clipping`);
    for (const [name, rect] of hotZones) {
      const cssW = rect.w * cssScaleX;
      const cssH = rect.h * cssScaleY;
      assert.ok(
        cssW >= 44 && cssH >= 44,
        `${name} on ${vw}x${vh} (${cssW.toFixed(1)}x${cssH.toFixed(1)} CSS px) must be >= 44x44`
      );
    }
  }
});

test('Feed compliance #4: Gesture policy keeps Feed pan-y & non-blocking while locking touch-action/preventDefault only in Detail', () => {
  assert.equal(getTouchActionForScene('feed'), 'pan-y');
  assert.equal(getTouchActionForScene('detail'), 'none');
  assert.equal(shouldInterceptPointerForScene('feed'), false);
  assert.equal(shouldInterceptPointerForScene('detail'), true);

  // index.html defaults to pan-y
  const htmlSrc = fs.readFileSync(path.resolve('index.html'), 'utf8');
  assert.ok(htmlSrc.includes('touch-action: pan-y;'), 'index.html #game-canvas must default to touch-action: pan-y');
  assert.ok(!htmlSrc.includes('touch-action: none;'), 'index.html must not hardcode touch-action: none');

  // src/main.js gates preventDefault() & setPointerCapture behind shouldInterceptPointerForScene
  const mainSrc = fs.readFileSync(path.resolve('src/main.js'), 'utf8');
  assert.ok(
    mainSrc.includes('getTouchActionForScene') && mainSrc.includes('shouldInterceptPointerForScene'),
    'src/main.js must use scene-aware gesturePolicy helpers'
  );
  assert.ok(
    mainSrc.includes('canvas.style.touchAction = getTouchActionForScene(sceneName)'),
    'src/main.js must dynamically sync canvas.style.touchAction on scene change'
  );

  // SceneManager triggers onSceneChange when switching between feed and detail
  const seenTouchActions = [];
  const manager = new SceneManager({
    onSceneChange: (name) => seenTouchActions.push(getTouchActionForScene(name)),
  });
  manager.register('feed', { onEnter() {} });
  manager.register('detail', { onEnter() {} });
  manager.switchTo('feed');
  manager.switchTo('detail');
  manager.switchTo('feed');
  assert.deepEqual(seenTouchActions, ['pan-y', 'none', 'pan-y']);

  // FeedTapRecognizer: clean tap triggers, vertical swipe or pointercancel suppresses tap
  const recognizer = createFeedTapRecognizer();

  // 1) Clean tap within threshold -> returns logical point
  recognizer.onPointerDown({ pointerId: 1, clientX: 180, clientY: 650 }, { x: 180, y: 650 });
  recognizer.onPointerMove({ pointerId: 1, clientX: 182, clientY: 654 });
  const cleanTap = recognizer.onPointerUp({ pointerId: 1, clientX: 182, clientY: 654 }, { x: 182, y: 654 });
  assert.deepEqual(cleanTap, { x: 182, y: 654 }, 'Clean tap must trigger Feed click');

  // 2) Vertical swipe exceeding threshold -> suppressed (returns null)
  recognizer.onPointerDown({ pointerId: 2, clientX: 180, clientY: 650 }, { x: 180, y: 650 });
  recognizer.onPointerMove({ pointerId: 2, clientX: 181, clientY: 610 });
  const swipedTap = recognizer.onPointerUp({ pointerId: 2, clientX: 181, clientY: 610 }, { x: 181, y: 610 });
  assert.equal(swipedTap, null, 'Vertical swipe > threshold must NOT misfire Feed click');

  // 3) pointercancel (native scroll takeover) -> suppressed
  recognizer.onPointerDown({ pointerId: 3, clientX: 180, clientY: 650 }, { x: 180, y: 650 });
  recognizer.onPointerCancel({ pointerId: 3 });
  const canceledTap = recognizer.onPointerUp({ pointerId: 3, clientX: 180, clientY: 650 }, { x: 180, y: 650 });
  assert.equal(canceledTap, null, 'pointercancel must clear pending tap and not fire');

  // 4) Feed scene itself remains strictly tap-only (no drag handlers)
  const feedScene = createFeedScene({ switchScene: () => {} });
  assert.equal(typeof feedScene.onPointerMove, 'undefined');
  assert.equal(typeof feedScene.onPointerUp, 'undefined');
});

test('Feed compliance #5: Low-risk neutral copy in index.html and scenes/feed.js (zero tap-bait wording)', () => {
  const htmlSrc = fs.readFileSync(path.resolve('index.html'), 'utf8');
  const feedSrc = fs.readFileSync(path.resolve('scenes/feed.js'), 'utf8');

  assert.ok(htmlSrc.includes('<title>背包策略 · 轻度肉鸽</title>'));
  assert.ok(feedSrc.includes("'背包策略 · 轻度肉鸽'"));
  assert.ok(!htmlSrc.includes('即点试玩'), 'index.html must not contain 即点试玩');
  assert.ok(!feedSrc.includes('即点试玩'), 'scenes/feed.js must not contain 即点试玩');
  assert.ok(!htmlSrc.includes('点'), 'index.html must not contain character 点');
  assert.ok(!feedSrc.includes('点'), 'scenes/feed.js must not contain character 点');
});
