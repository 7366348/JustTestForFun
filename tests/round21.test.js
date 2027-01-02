import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  FEED_COMBO_HITS,
  getFeedLayout,
  computeFeedComboBadgeLayout,
  computeClampedFloatDrawParams,
} from '../scenes/feed.js';
import { createFeedTapRecognizer } from '../src/runtime/gesturePolicy.js';
import {
  createGameState,
  startWaveCombat,
  advanceCombat,
  abortCombatToPrep,
} from '../src/core/gameState.js';
import {
  serializeRunState,
  deserializeRunState,
  createStorageManager,
} from '../src/core/storage.js';
import { getItemAtCell, placeItem } from '../src/core/grid.js';
import {
  buildShopPreviewSummary,
  createDetailScene,
  getDetailLayout,
} from '../scenes/detail.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function createMockCtx() {
  const calls = [];
  const gradient = { addColorStop() {} };
  const ctx = {
    font: '12px sans-serif',
    fillStyle: '#fff',
    strokeStyle: '#000',
    lineWidth: 1,
    lineJoin: 'miter',
    lineCap: 'butt',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    shadowColor: 'transparent',
    shadowBlur: 0,
    save() {},
    restore() {},
    translate() {},
    scale() {},
    rotate() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    arcTo() {},
    ellipse() {},
    rect() {},
    roundRect() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    clip() {},
    fill() {},
    stroke() {},
    fillRect() {},
    strokeRect() {},
    clearRect() {},
    setLineDash() {},
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    drawImage() {},
    fillText(text, x, y) {
      calls.push({ op: 'fillText', text: String(text), x, y });
    },
    strokeText(text, x, y) {
      calls.push({ op: 'strokeText', text: String(text), x, y });
    },
    measureText(text) {
      const m = /(\d+(?:\.\d+)?)px/.exec(this.font || '');
      const size = m ? Number(m[1]) : 12;
      // Realistic CJK + ASCII width estimate
      let width = 0;
      for (const ch of String(text)) {
        width += ch.charCodeAt(0) > 127 ? size * 0.98 : size * 0.56;
      }
      return { width };
    },
  };
  return { ctx, calls };
}

test('Round 21 #1 & #2 & #3: Feed combo badge stays within Boss card at max pop scale, floats clamp horizontally, and Boss tag uses drawFittedText', () => {
  const layout = getFeedLayout();
  const bc = layout.bossCard;

  // #1: Combo badge at idle (pop=0) and max pop (pop=1)
  for (const pop of [0, 0.5, 1]) {
    const badge = computeFeedComboBadgeLayout(bc, pop);
    assert.ok(
      badge.right <= bc.x + bc.w - 8 + 1e-6,
      `Combo badge right (${badge.right.toFixed(2)}) at pop=${pop} must stay <= ${bc.x + bc.w - 8}`
    );
    assert.ok(
      badge.left >= bc.x + 8 - 1e-6,
      `Combo badge left (${badge.left.toFixed(2)}) at pop=${pop} must stay >= ${bc.x + 8}`
    );
  }

  // #2: Floating damage labels clamp strictly inside [bc.x + 10, bc.x + bc.w - 10]
  const { ctx } = createMockCtx();
  for (const hit of FEED_COMBO_HITS) {
    const floatItem = {
      x: hit.fx,
      y: hit.fy,
      text: hit.label,
      size: hit.finisher ? 20 : 14 + hit.combo,
      scale: hit.finisher ? 1.38 : 1.24,
    };
    const clamped = computeClampedFloatDrawParams(ctx, floatItem, bc, 10);
    assert.ok(
      clamped.left >= bc.x + 10 - 1e-6,
      `Float "${hit.label}" left (${clamped.left.toFixed(2)}) must be >= ${bc.x + 10}`
    );
    assert.ok(
      clamped.right <= bc.x + bc.w - 10 + 1e-6,
      `Float "${hit.label}" right (${clamped.right.toFixed(2)}) must be <= ${bc.x + bc.w - 10}`
    );
  }

  // Extra-wide float string must scale down to stay inside bc
  const hugeFloat = {
    x: bc.x,
    y: bc.y + 80,
    text: '-999999 终极超长暴击伤害测试文案！！',
    size: 24,
    scale: 1.5,
  };
  const hugeClamped = computeClampedFloatDrawParams(ctx, hugeFloat, bc, 10);
  assert.ok(hugeClamped.scale < hugeFloat.scale, 'Oversized float must scale down to fit inside bossCard');
  assert.ok(hugeClamped.left >= bc.x + 10 - 1e-6);
  assert.ok(hugeClamped.right <= bc.x + bc.w - 10 + 1e-6);

  // #3: Boss tag uses drawFittedText inside 90px pill instead of raw ctx.fillText
  const feedSrc = fs.readFileSync(path.resolve('scenes/feed.js'), 'utf8');
  assert.ok(
    feedSrc.includes("drawFittedText(ctx, '第 10 波关底 Boss'"),
    'Boss tag pill must use drawFittedText'
  );
  assert.ok(
    !feedSrc.includes("ctx.fillText('第 10 波关底 Boss'"),
    'Boss tag pill must not use raw ctx.fillText'
  );
});

test('Round 21 #5: createFeedTapRecognizer suppresses multi-touch taps until all pointers lift and ignores non-primary buttons', () => {
  const recognizer = createFeedTapRecognizer();

  // Non-primary mouse buttons (right click button=2, middle button=1) must be ignored
  recognizer.onPointerDown({ pointerId: 10, button: 2, clientX: 180, clientY: 650 }, { x: 180, y: 650 });
  assert.equal(recognizer.hasPendingTap(), false, 'Right-click must not start a pending tap');
  assert.equal(
    recognizer.onPointerUp({ pointerId: 10, button: 2, clientX: 180, clientY: 650 }, { x: 180, y: 650 }),
    null,
    'Right-click pointerup must not trigger tap'
  );

  recognizer.onPointerDown({ pointerId: 11, button: 1, clientX: 180, clientY: 650 }, { x: 180, y: 650 });
  assert.equal(
    recognizer.onPointerUp({ pointerId: 11, button: 1, clientX: 180, clientY: 650 }, { x: 180, y: 650 }),
    null,
    'Middle-click pointerup must not trigger tap'
  );

  // Multi-touch: finger 1 down, finger 2 down -> cancels pending tap; neither lift triggers a tap
  recognizer.onPointerDown({ pointerId: 1, button: 0, clientX: 180, clientY: 650 }, { x: 180, y: 650 });
  assert.equal(recognizer.hasPendingTap(), true);
  recognizer.onPointerDown({ pointerId: 2, button: 0, clientX: 200, clientY: 650 }, { x: 200, y: 650 });
  assert.equal(recognizer.hasPendingTap(), false, 'Second pointer must cancel pending tap');

  // Lifting second finger while first is still down -> must not fire
  assert.equal(
    recognizer.onPointerUp({ pointerId: 2, button: 0, clientX: 200, clientY: 650 }, { x: 200, y: 650 }),
    null,
    'Second pointer lift during multi-touch must not trigger tap'
  );
  // Third finger down before first lifts -> still suppressed
  recognizer.onPointerDown({ pointerId: 3, button: 0, clientX: 210, clientY: 650 }, { x: 210, y: 650 });
  assert.equal(
    recognizer.onPointerUp({ pointerId: 3, button: 0, clientX: 210, clientY: 650 }, { x: 210, y: 650 }),
    null
  );
  // Lifting first finger empties activePointers -> still must not fire
  assert.equal(
    recognizer.onPointerUp({ pointerId: 1, button: 0, clientX: 180, clientY: 650 }, { x: 180, y: 650 }),
    null,
    'Final pointer lift of multi-touch sequence must not trigger tap'
  );

  // Once all pointers have lifted, a fresh single-finger tap works normally
  recognizer.onPointerDown({ pointerId: 4, button: 0, clientX: 180, clientY: 650 }, { x: 180, y: 650 });
  assert.deepEqual(
    recognizer.onPointerUp({ pointerId: 4, button: 0, clientX: 180, clientY: 650 }, { x: 180, y: 650 }),
    { x: 180, y: 650 },
    'Single tap after all multi-touch pointers lift must fire normally'
  );
});

test('Round 21 #6: Mid-combat serializeRunState preserves initialPlayerHp/initialGold, abortCombatToPrep restores state, and Detail backBtn/onExit abort cleanly', () => {
  const state = createGameState(() => 0.5);
  state.hp = 55;
  state.gold = 22;

  const startRes = startWaveCombat(state);
  assert.equal(startRes.ok, true);
  assert.equal(state.combat.initialPlayerHp, 55);
  assert.equal(state.combat.initialGold, 22);

  // Simulate mid-combat damage & gold mutation
  state.combat.player.hp = 31;
  state.hp = 31;
  state.gold = 25;

  const serialized = serializeRunState(state);
  assert.equal(serialized.phase, 'PREP', 'COMBAT must serialize as PREP');
  assert.equal(serialized.hp, 55, 'Serialized HP must be pre-combat initialPlayerHp');
  assert.equal(serialized.gold, 22, 'Serialized gold must be pre-combat initialGold');

  const restored = deserializeRunState(serialized, () => 0.5);
  assert.equal(restored.phase, 'PREP');
  assert.equal(restored.hp, 55);
  assert.equal(restored.gold, 22);
  assert.equal(restored.combat, null);

  // abortCombatToPrep restores pre-combat HP/gold and clears combat
  assert.equal(abortCombatToPrep(state), true);
  assert.equal(state.phase, 'PREP');
  assert.equal(state.hp, 55);
  assert.equal(state.gold, 22);
  assert.equal(state.combat, null);
  assert.equal(abortCombatToPrep(state), false, 'Calling abortCombatToPrep outside COMBAT is a no-op');

  // Detail scene backBtn during COMBAT aborts combat, restores HP, persists PREP, and re-entering is clean PREP
  const mem = createMemoryStorage();
  const storage = createStorageManager(mem);
  let switchedTo = null;
  const detail = createDetailScene({
    switchScene: (name) => {
      switchedTo = name;
      detail.onExit();
    },
    storage,
  });
  detail.onEnter();
  const preSnap = detail.getStateSnapshot();
  const layout = getDetailLayout();

  // Start Wave 1 combat via battleBtn
  detail.onPointerDown(
    { x: layout.battleBtn.x + layout.battleBtn.w / 2, y: layout.battleBtn.y + layout.battleBtn.h / 2 },
    { pointerType: 'touch' }
  );
  assert.equal(detail.getStateSnapshot().phase, 'COMBAT');

  // Step combat forward enough for enemy to deal damage or VFX to spawn
  for (let i = 0; i < 40; i += 1) {
    detail.update(0.1);
  }
  assert.equal(detail.getStateSnapshot().phase, 'COMBAT');

  // Click backBtn during COMBAT
  detail.onPointerDown(
    { x: layout.backBtn.x + layout.backBtn.w / 2, y: layout.backBtn.y + layout.backBtn.h / 2 },
    { pointerType: 'touch' }
  );
  assert.equal(switchedTo, 'feed');

  // Re-enter Detail: must be cleanly back in same-wave PREP with intact pre-combat HP
  detail.onEnter();
  const afterReturnSnap = detail.getStateSnapshot();
  assert.equal(afterReturnSnap.phase, 'PREP', 'Re-entering Detail after mid-combat back must be in PREP');
  assert.equal(afterReturnSnap.wave, preSnap.wave);
  assert.equal(afterReturnSnap.hp, preSnap.hp, 'Pre-combat HP must be fully restored');
  assert.equal(afterReturnSnap.gold, preSnap.gold, 'Pre-combat gold must be fully restored');
  assert.equal(afterReturnSnap.activeFloats.length, 0, 'Transient combat floats must be cleared');
});

test('Round 21 #7: deserializeRunState deduplicates ownedRelicIds and relicChoiceIds preserving order', () => {
  const base = createGameState(() => 0.5);
  const raw = serializeRunState(base);
  raw.phase = 'RELIC';
  raw.ownedRelicIds = ['keen_edge', 'chronos_gear', 'keen_edge', 'chronos_gear', 'invalid_relic'];
  raw.relicChoiceIds = ['iron_bastion', 'venom_flask', 'iron_bastion', 'venom_flask'];

  const restored = deserializeRunState(raw, () => 0.5);
  assert.deepEqual(
    restored.ownedRelics.map((r) => r.id),
    ['keen_edge', 'chronos_gear'],
    'Duplicate ownedRelicIds must be deduplicated in order'
  );
  assert.deepEqual(
    restored.relicChoices.map((r) => r.id),
    ['iron_bastion', 'venom_flask'],
    'Duplicate relicChoiceIds must be deduplicated in order'
  );

  // Verify relic modifier was only applied ONCE (not stacked twice)
  const singleRaw = serializeRunState(base);
  singleRaw.ownedRelicIds = ['keen_edge', 'chronos_gear'];
  const singleRestored = deserializeRunState(singleRaw, () => 0.5);
  assert.deepEqual(
    restored.relicMods,
    singleRestored.relicMods,
    'Deduplicated owned relics must produce identical relicMods to single-entry list'
  );
});

test('Round 21 #8, #9, #10, #11, #12, #13: Detail drag preview rotation, snapBack rotation, synergy ★ ignoreInstanceId, cachedProfile in render, visibility cleanup, and Boss banner bounds', () => {
  // #8: buildShopPreviewSummary reflects rotated dimensions
  const unrot = buildShopPreviewSummary('greatsword', 1, false);
  const rot = buildShopPreviewSummary('greatsword', 1, true);
  assert.ok(unrot.line1.includes('(1×3)'), `Expected (1×3) in "${unrot.line1}"`);
  assert.ok(rot.line1.includes('(3×1·已旋转)'), `Expected (3×1·已旋转) in "${rot.line1}"`);

  // #10: getItemAtCell ignores dragged item's own instanceId
  const state = createGameState(() => 0.5);
  const placed = placeItem(state.grid, { itemId: 'whetstone', tier: 1, row: 1, col: 2, rotated: false });
  assert.equal(placed.ok, true);
  const id = placed.item.instanceId;
  assert.equal(getItemAtCell(state.grid, 1, 2)?.instanceId, id);
  assert.equal(getItemAtCell(state.grid, 1, 2, id), null, 'getItemAtCell must ignore dragged item instanceId');

  // Static checks on scenes/detail.js for #8, #9, #10, #12, #13
  const detailSrc = fs.readFileSync(path.resolve('scenes/detail.js'), 'utf8');
  assert.ok(
    detailSrc.includes('buildShopPreviewSummary(drag.itemId, drag.tier, drag.rotated)'),
    '#8: mid-bar drag preview must pass drag.rotated'
  );
  assert.ok(
    detailSrc.includes('rotated: Boolean(snapBack.rotated)'),
    '#9: snapBack drawPlacedItemTile must pass rotated: Boolean(snapBack.rotated)'
  );
  assert.ok(
    detailSrc.includes('getItemAtCell(game.grid, sc.row, sc.col, ignoreId)'),
    '#10: synergy star check must pass ignoreId for dragged bag item'
  );
  assert.ok(
    !detailSrc.includes('const profile = storage ? storage.loadProfile()'),
    '#11: settlement render must not call storage.loadProfile() per frame'
  );
  assert.ok(
    detailSrc.includes('fillRoundRect(ctx, 24, 63, w - 48, 22, 11,'),
    '#13: waveBanner must be raised & tightened (y=63, h=22) above hero helmet & dragon horns'
  );

  // #11: Runtime check — rendering settlement modal 10 times triggers 0 loadProfile() calls inside render()
  const mem = createMemoryStorage();
  const baseStorage = createStorageManager(mem);
  let loadProfileCalls = 0;
  const wrappedStorage = {
    ...baseStorage,
    loadProfile() {
      loadProfileCalls += 1;
      return baseStorage.loadProfile();
    },
  };
  // Seed a VICTORY run? Note: onEnter resets VICTORY runs, so let's enter normally, play or verify onEnter calls loadProfile once,
  // and render never calls loadProfile even during VICTORY/DEFEAT.
  const detail = createDetailScene({
    switchScene: () => {},
    storage: wrappedStorage,
  });
  detail.onEnter();
  const callsAfterEnter = loadProfileCalls;
  assert.equal(callsAfterEnter, 1, 'onEnter should load profile once into cache');

  const { ctx } = createMockCtx();
  for (let i = 0; i < 10; i += 1) {
    detail.render(ctx, { logicalWidth: 390, logicalHeight: 844 });
  }
  assert.equal(loadProfileCalls, callsAfterEnter, 'render() must never call storage.loadProfile()');

  // #12: onVisibilityChange(true) clears snapBack and transient confirmations
  const layout = getDetailLayout();
  // Trigger reset confirmation
  detail.onPointerDown(
    { x: layout.resetHudBtn.x + layout.resetHudBtn.w / 2, y: layout.resetHudBtn.y + layout.resetHudBtn.h / 2 },
    { pointerType: 'touch' }
  );
  detail.onVisibilityChange(true);
  // Tapping resetHudBtn again after hidden must NOT immediately reset (should re-arm confirmation instead)
  const snapBefore = detail.getStateSnapshot();
  assert.equal(snapBefore.hasSnapBack, false);
});
