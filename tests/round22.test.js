import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  createDetailPointerGate,
  createFeedTapRecognizer,
} from '../src/runtime/gesturePolicy.js';
import { createGameState } from '../src/core/gameState.js';
import { GRID_SIZE } from '../src/core/grid.js';
import {
  serializeRunState,
  deserializeRunState,
  createStorageManager,
} from '../src/core/storage.js';
import { createDetailScene, getDetailLayout } from '../scenes/detail.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('Round 22 #1: feedTapRecognizer.reset() recovers cleanly after a backgrounded mid-press pointerId and main.js resets on visibility hidden', () => {
  const recognizer = createFeedTapRecognizer();

  // User presses down on Feed canvas with pointerId 1, then backgrounds the app before pointerup/pointercancel
  recognizer.onPointerDown({ pointerId: 1, button: 0, clientX: 180, clientY: 650 }, { x: 180, y: 650 });
  assert.equal(recognizer.hasPendingTap(), true);

  // Without reset(), a new pointerId 2 would be treated as multi-touch and swallowed.
  // Calling reset() (as handleVisibilityChange(true) now does) clears the stale pointerId.
  recognizer.reset();
  assert.equal(recognizer.hasPendingTap(), false);

  // After returning to the tab, a normal tap with a new pointerId works immediately
  recognizer.onPointerDown({ pointerId: 2, button: 0, clientX: 185, clientY: 652 }, { x: 185, y: 652 });
  assert.equal(recognizer.hasPendingTap(), true);
  const tapPoint = recognizer.onPointerUp(
    { pointerId: 2, button: 0, clientX: 185, clientY: 652 },
    { x: 185, y: 652 }
  );
  assert.deepEqual(tapPoint, { x: 185, y: 652 });

  // Verify src/main.js resets both feedTapRecognizer and detailPointerGate when isHidden is true
  const mainSrc = fs.readFileSync(path.resolve('src/main.js'), 'utf8');
  const visBlockMatch = /function handleVisibilityChange[\s\S]*?\n\}/.exec(mainSrc);
  assert.ok(visBlockMatch, 'handleVisibilityChange must exist in src/main.js');
  assert.ok(
    visBlockMatch[0].includes('feedTapRecognizer.reset()'),
    'handleVisibilityChange must call feedTapRecognizer.reset() when hidden'
  );
  assert.ok(
    visBlockMatch[0].includes('detailPointerGate.reset()'),
    'handleVisibilityChange must call detailPointerGate.reset() when hidden'
  );
});

test('Round 22 #2: Detail pointer gate filters non-primary buttons, isolates active pointerId during multi-touch drag, and resets on hidden/scene change', () => {
  const gate = createDetailPointerGate();

  // Non-primary mouse buttons (right click button=2, middle button=1) are ignored
  assert.equal(gate.onPointerDown({ pointerId: 10, button: 2 }), false);
  assert.equal(gate.getActivePointerId(), null);
  assert.equal(gate.onPointerUp({ pointerId: 10, button: 2 }), false);
  assert.equal(gate.onPointerDown({ pointerId: 11, button: 1 }), false);
  assert.equal(gate.getActivePointerId(), null);

  // Primary pointer starts drag
  assert.equal(gate.onPointerDown({ pointerId: 1, button: 0 }), true);
  assert.equal(gate.getActivePointerId(), 1);

  // Secondary finger down/move/up/cancel are completely ignored while pointer 1 is active
  assert.equal(gate.onPointerDown({ pointerId: 2, button: 0 }), false);
  assert.equal(gate.getActivePointerId(), 1);
  assert.equal(gate.onPointerMove({ pointerId: 2 }), false);
  assert.equal(gate.onPointerUp({ pointerId: 2, button: 0 }), false);
  assert.equal(gate.getActivePointerId(), 1);
  assert.equal(gate.onPointerCancel({ pointerId: 2 }), false);
  assert.equal(gate.getActivePointerId(), 1);

  // Right-click while primary drag is active (same mouse pointerId) must not end the drag
  assert.equal(gate.onPointerDown({ pointerId: 1, button: 2 }), false);
  assert.equal(gate.onPointerUp({ pointerId: 1, button: 2 }), false);
  assert.equal(gate.getActivePointerId(), 1);

  // Primary pointer move & up succeed and clear activePointerId
  assert.equal(gate.onPointerMove({ pointerId: 1, button: -1 }), true);
  assert.equal(gate.onPointerUp({ pointerId: 1, button: 0 }), true);
  assert.equal(gate.getActivePointerId(), null);

  // Visibility hidden / scene change reset clears stuck activePointerId
  assert.equal(gate.onPointerDown({ pointerId: 5, button: 0 }), true);
  assert.equal(gate.getActivePointerId(), 5);
  gate.reset();
  assert.equal(gate.getActivePointerId(), null);
  assert.equal(gate.onPointerDown({ pointerId: 6, button: 0 }), true);
  assert.equal(gate.getActivePointerId(), 6);
  // pointercancel with button=-1 on active pointer clears state
  assert.equal(gate.onPointerCancel({ pointerId: 6, button: -1 }), true);
  assert.equal(gate.getActivePointerId(), null);

  // Static check: src/main.js wires detailPointerGate across pointer handlers and syncCanvasGestureMode
  const mainSrc = fs.readFileSync(path.resolve('src/main.js'), 'utf8');
  assert.ok(mainSrc.includes('detailPointerGate.onPointerDown(e)'));
  assert.ok(mainSrc.includes('detailPointerGate.onPointerMove(e)'));
  assert.ok(mainSrc.includes('detailPointerGate.onPointerUp(e)'));
  assert.ok(mainSrc.includes('detailPointerGate.onPointerCancel(e)'));
  const syncBlockMatch = /function syncCanvasGestureMode[\s\S]*?\n\}/.exec(mainSrc);
  assert.ok(syncBlockMatch && syncBlockMatch[0].includes('detailPointerGate.reset()'));
});

test('Round 22 #3a: deserializeRunState clamps hp >= 1 in non-DEFEAT phases while allowing hp === 0 in DEFEAT', () => {
  const base = createGameState(() => 0.5);

  for (const phase of ['PREP', 'RELIC', 'VICTORY']) {
    const raw = serializeRunState(base);
    raw.phase = phase;
    raw.hp = 0;
    if (phase === 'RELIC') {
      raw.relicChoiceIds = ['iron_bastion', 'venom_flask'];
    }
    const restored = deserializeRunState(raw, () => 0.5);
    assert.ok(restored, `Expected valid state for phase ${phase}`);
    assert.equal(restored.hp, 1, `hp: 0 in ${phase} must be clamped to 1`);
  }

  // Negative HP in PREP also clamps to 1
  const negRaw = serializeRunState(base);
  negRaw.phase = 'PREP';
  negRaw.hp = -25;
  assert.equal(deserializeRunState(negRaw, () => 0.5).hp, 1);

  // DEFEAT phase allows hp === 0
  const defeatRaw = serializeRunState(base);
  defeatRaw.phase = 'DEFEAT';
  defeatRaw.hp = 0;
  const defeatRestored = deserializeRunState(defeatRaw, () => 0.5);
  assert.equal(defeatRestored.phase, 'DEFEAT');
  assert.equal(defeatRestored.hp, 0, 'DEFEAT phase must preserve hp === 0');
});

test('Round 22 #3b: deserializeRunState filters already-owned relics out of relicChoiceIds', () => {
  const base = createGameState(() => 0.5);
  const raw = serializeRunState(base);
  raw.phase = 'RELIC';
  raw.ownedRelicIds = ['keen_edge', 'chronos_gear'];
  raw.relicChoiceIds = ['keen_edge', 'iron_bastion', 'chronos_gear', 'venom_flask'];

  const restored = deserializeRunState(raw, () => 0.5);
  assert.equal(restored.phase, 'RELIC');
  assert.deepEqual(
    restored.ownedRelics.map((r) => r.id),
    ['keen_edge', 'chronos_gear']
  );
  assert.deepEqual(
    restored.relicChoices.map((r) => r.id),
    ['iron_bastion', 'venom_flask'],
    'Already-owned relics must be excluded from relicChoices'
  );

  // If all relicChoiceIds are already owned, phase gracefully falls back to PREP
  const allOwnedRaw = serializeRunState(base);
  allOwnedRaw.phase = 'RELIC';
  allOwnedRaw.ownedRelicIds = ['keen_edge', 'chronos_gear'];
  allOwnedRaw.relicChoiceIds = ['keen_edge', 'chronos_gear'];
  const allOwnedRestored = deserializeRunState(allOwnedRaw, () => 0.5);
  assert.equal(allOwnedRestored.phase, 'PREP');
  assert.deepEqual(allOwnedRestored.relicChoices, []);
});

test('Round 22 #3c: deserializeRunState returns null when grid.unlocked has 0 unlocked cells', () => {
  const base = createGameState(() => 0.5);
  const raw = serializeRunState(base);
  raw.grid.unlocked = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => false)
  );
  raw.grid.items = [];

  assert.equal(
    deserializeRunState(raw, () => 0.5),
    null,
    'All-locked 0-cell grid must return null so game falls back to fresh run'
  );

  // A grid with at least 1 unlocked cell remains valid
  raw.grid.unlocked[2][2] = true;
  const restored = deserializeRunState(raw, () => 0.5);
  assert.ok(restored, 'Grid with at least 1 unlocked cell should deserialize cleanly');
});

test('Round 22 #4: Detail speedBtn is blocked while toast covers mid bar, onExit() clears toast, and dead locals are removed', () => {
  const mem = createMemoryStorage();
  const storage = createStorageManager(mem);
  const detail = createDetailScene({
    switchScene: () => {},
    storage,
  });
  detail.onEnter();
  const layout = getDetailLayout();

  // Start Wave 1 combat
  detail.onPointerDown(
    { x: layout.battleBtn.x + layout.battleBtn.w / 2, y: layout.battleBtn.y + layout.battleBtn.h / 2 },
    { pointerType: 'touch' }
  );
  assert.equal(detail.getStateSnapshot().phase, 'COMBAT');
  assert.equal(detail.getStateSnapshot().battleSpeed, 1);

  // Tap resetHudBtn once during COMBAT -> shows full-bar confirmation toast covering mid bar
  detail.onPointerDown(
    { x: layout.resetHudBtn.x + layout.resetHudBtn.w / 2, y: layout.resetHudBtn.y + layout.resetHudBtn.h / 2 },
    { pointerType: 'touch' }
  );
  assert.ok(detail.getStateSnapshot().toastText, 'Reset tap should show confirmation toast');

  // Tapping speedBtn while toast covers mid bar must NOT toggle battleSpeed
  detail.onPointerDown(
    { x: layout.speedBtn.x + layout.speedBtn.w / 2, y: layout.speedBtn.y + layout.speedBtn.h / 2 },
    { pointerType: 'touch' }
  );
  assert.equal(
    detail.getStateSnapshot().battleSpeed,
    1,
    'speedBtn must not trigger while a full-bar toast is covering the mid bar'
  );

  // Advance time until toast expires, then speedBtn works normally
  for (let i = 0; i < 30; i += 1) {
    detail.update(0.1);
  }
  if (detail.getStateSnapshot().phase === 'COMBAT') {
    assert.equal(detail.getStateSnapshot().toastText, null);
    detail.onPointerDown(
      { x: layout.speedBtn.x + layout.speedBtn.w / 2, y: layout.speedBtn.y + layout.speedBtn.h / 2 },
      { pointerType: 'touch' }
    );
    assert.equal(detail.getStateSnapshot().battleSpeed, 2, 'speedBtn must work once toast clears');
  }

  // Trigger a fresh toast right before exiting to Feed -> onExit() must clear toast
  detail.onPointerDown(
    { x: layout.resetHudBtn.x + layout.resetHudBtn.w / 2, y: layout.resetHudBtn.y + layout.resetHudBtn.h / 2 },
    { pointerType: 'touch' }
  );
  assert.ok(detail.getStateSnapshot().toastText, 'Toast should be active before onExit');
  detail.onExit();
  assert.equal(detail.getStateSnapshot().toastText, null, 'onExit() must clear active toast');

  // #4c: Verify dead locals (def, refund) were removed from inlineSellBtn handler
  const detailSrc = fs.readFileSync(path.resolve('scenes/detail.js'), 'utf8');
  const sellBlockMatch = /if \(pointInRect\(point\.x, point\.y, hitAreas\.inlineSellBtn\)\)[\s\S]*?return;\s*\}/.exec(
    detailSrc
  );
  assert.ok(sellBlockMatch, 'inlineSellBtn handler must exist');
  assert.ok(
    !sellBlockMatch[0].includes('const def = getItemDef(selItem.itemId)'),
    'Unused local def must be removed from inlineSellBtn handler'
  );
  assert.ok(
    !sellBlockMatch[0].includes('const refund = getItemSellPrice(selItem.itemId, selItem.tier)'),
    'Unused local refund must be removed from inlineSellBtn handler'
  );
});
