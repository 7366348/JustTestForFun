import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  advanceCombat,
  createGameState,
  startWaveCombat,
} from '../src/core/gameState.js';
import { placeItem } from '../src/core/grid.js';
import { createStorageManager } from '../src/core/storage.js';
import { createDetailScene, getDetailLayout } from '../scenes/detail.js';

function createMockStorage() {
  const map = new Map();
  const backend = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
  return createStorageManager(backend);
}

function createRecordingCanvasCtx() {
  const drawnTexts = [];
  const noopGradient = { addColorStop() {} };
  const base = {
    font: '12px sans-serif',
    fillStyle: '#fff',
    strokeStyle: '#fff',
    lineWidth: 1,
    textAlign: 'left',
    textBaseline: 'top',
    globalAlpha: 1,
    shadowColor: 'transparent',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    lineCap: 'butt',
    lineJoin: 'miter',
    measureText(text) {
      const match = /(\d+(?:\.\d+)?)px/.exec(this.font || '');
      const size = match ? Number(match[1]) : 12;
      let width = 0;
      for (const ch of String(text || '')) {
        width += /[\u4e00-\u9fff]/.test(ch) ? size : size * 0.56;
      }
      return { width };
    },
    fillText(text) {
      drawnTexts.push(String(text));
    },
    strokeText() {},
    createLinearGradient() {
      return noopGradient;
    },
    createRadialGradient() {
      return noopGradient;
    },
    setLineDash() {},
    getLineDash() {
      return [];
    },
  };
  const ctx = new Proxy(base, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return () => {};
    },
  });
  return { ctx, drawnTexts };
}

test('Round 19 #1: defeat branch clears transient combat VFX in handleCombatEvents and update() fallback', () => {
  const detailSrc = fs.readFileSync(path.resolve('scenes/detail.js'), 'utf8');

  // Verify static wiring in both handleCombatEvents(defeat) and update() fallback
  assert.match(
    detailSrc,
    /else if \(evt\.type === 'defeat'\)\s*\{\s*clearTransientCombatVfx\(\);/,
    'handleCombatEvents defeat branch must call clearTransientCombatVfx()'
  );
  assert.match(
    detailSrc,
    /game\.phase === 'VICTORY'\s*\|\|\s*game\.phase === 'DEFEAT'/,
    'update() post-combat cleanup fallback must include game.phase === DEFEAT'
  );

  // Runtime check: run a losing combat in detail scene and confirm VFX appear during combat and are 0 on DEFEAT
  const storage = createMockStorage();
  const state = createGameState(() => 0.05);
  state.wave = 10;
  state.hp = 20;
  state.maxHp = 60;
  // Add a whetstone adjacent to starter short_sword so player lands a crit before dying
  placeItem(state.grid, { itemId: 'whetstone', row: 2, col: 1, rotated: false, tier: 2 });
  storage.saveRun(state);

  const played = [];
  const scene = createDetailScene({
    switchScene: () => {},
    storage,
    audio: { play: (name) => played.push(name) },
  });
  scene.onEnter();
  const layout = getDetailLayout();
  scene.onPointerDown({ x: layout.battleBtn.x + 20, y: layout.battleBtn.y + 15 });

  let sawTransientVfx = false;
  for (let i = 0; i < 400; i += 1) {
    scene.update(0.05);
    const snap = scene.getStateSnapshot();
    if (snap.phase === 'COMBAT' && snap.transientVfxCount > 0) {
      sawTransientVfx = true;
    }
    if (snap.phase === 'DEFEAT') break;
  }

  const finalSnap = scene.getStateSnapshot();
  assert.equal(sawTransientVfx, true, 'Should observe active combat VFX/floats before defeat');
  assert.equal(finalSnap.phase, 'DEFEAT', 'Run should end in DEFEAT');
  assert.equal(finalSnap.transientVfxCount, 0, 'All transient combat VFX must be cleared immediately on DEFEAT');
  assert.equal(finalSnap.activeFloats.length, 0, 'No floating texts may remain behind the DEFEAT modal');
  assert.equal(finalSnap.waveBannerText, null, 'Wave banner must be cleared on DEFEAT');
  assert.ok(played.includes('defeat'), 'Defeat SFX should still play');
});

test('Round 19 #2: defeat wave damage and crits are accumulated into runStats without double-counting', () => {
  // Deterministic rng returning 0.01 guarantees every weapon attack crits
  const state = createGameState(() => 0.01);
  state.wave = 10;
  state.hp = 24;
  state.maxHp = 60;
  state.runStats.totalDamage = 120;
  state.runStats.totalCrits = 4;
  // Whetstone adjacent to starter short_sword at (2,2) boosts crit & damage
  placeItem(state.grid, { itemId: 'whetstone', row: 2, col: 1, rotated: false, tier: 2 });

  const startRes = startWaveCombat(state);
  assert.equal(startRes.ok, true);

  for (let i = 0; i < 400; i += 1) {
    advanceCombat(state, 0.05);
    if (state.phase === 'DEFEAT') break;
  }

  assert.equal(state.phase, 'DEFEAT', 'Player should be defeated on wave 10 with 24 HP');
  assert.ok(state.combat.totalDamageDealt > 0, 'Player must deal damage during the fatal wave');
  assert.ok(state.combat.stats.critCount > 0, 'Player must land at least one crit during the fatal wave');

  const expectedDamage = 120 + state.combat.totalDamageDealt;
  const expectedCrits = 4 + state.combat.stats.critCount;
  assert.equal(
    state.runStats.totalDamage,
    expectedDamage,
    'runStats.totalDamage must include fatal-wave totalDamageDealt'
  );
  assert.equal(
    state.runStats.totalCrits,
    expectedCrits,
    'runStats.totalCrits must include fatal-wave critCount'
  );

  // Subsequent advanceCombat calls after DEFEAT must be no-ops and never double-count
  advanceCombat(state, 0.1);
  assert.equal(state.runStats.totalDamage, expectedDamage);
  assert.equal(state.runStats.totalCrits, expectedCrits);
});

test('Round 19 #3: settlement modal displays runStats.totalGoldEarned instead of current game.gold', () => {
  const detailSrc = fs.readFileSync(path.resolve('scenes/detail.js'), 'utf8');
  assert.ok(
    detailSrc.includes('game.runStats?.totalGoldEarned ?? game.gold'),
    'Settlement modal must read game.runStats?.totalGoldEarned ?? game.gold'
  );

  // Verify DEFEAT settlement modal renders cumulative totalGoldEarned (88G) even when current gold is 0
  const storageDefeat = createMockStorage();
  const defeatState = createGameState(() => 0.5);
  defeatState.wave = 10;
  defeatState.hp = 1;
  defeatState.gold = 0;
  defeatState.runStats = {
    totalDamage: 320,
    totalCrits: 7,
    totalMerges: 3,
    totalGoldEarned: 88,
  };
  storageDefeat.saveRun(defeatState);

  const defeatScene = createDetailScene({ switchScene: () => {}, storage: storageDefeat });
  defeatScene.onEnter();
  const layout = getDetailLayout();
  defeatScene.onPointerDown({ x: layout.battleBtn.x + 20, y: layout.battleBtn.y + 15 });
  for (let i = 0; i < 400; i += 1) {
    defeatScene.update(0.05);
    if (defeatScene.getStateSnapshot().phase === 'DEFEAT') break;
  }
  assert.equal(defeatScene.getStateSnapshot().phase, 'DEFEAT');
  assert.equal(defeatScene.getStateSnapshot().gold, 0);

  const { ctx: defeatCtx, drawnTexts: defeatTexts } = createRecordingCanvasCtx();
  defeatScene.render(defeatCtx, 375, 667);

  assert.ok(
    defeatTexts.includes('暴击 / 升阶 / 累计金币'),
    'Settlement 4th stat card should show cumulative gold label'
  );
  const defeatStatLine = defeatTexts.find((t) => t.includes('暴击 ·') && t.includes('升阶 ·'));
  assert.ok(defeatStatLine, 'Settlement 4th stat card value must be rendered');
  assert.ok(
    defeatStatLine.endsWith('88G'),
    `Expected cumulative 88G in defeat modal, got: ${defeatStatLine}`
  );
  assert.equal(
    defeatStatLine.endsWith(' 0G'),
    false,
    'Defeat modal must not show 0G when player spent all gold before combat'
  );

  // Verify VICTORY settlement modal also renders cumulative totalGoldEarned
  const storageWin = createMockStorage();
  const winState = createGameState(() => 0.1);
  winState.wave = 10;
  winState.hp = 500;
  winState.maxHp = 500;
  winState.gold = 0;
  winState.runStats = {
    totalDamage: 500,
    totalCrits: 10,
    totalMerges: 4,
    totalGoldEarned: 100,
  };
  placeItem(winState.grid, { itemId: 'greatsword', row: 1, col: 1, rotated: false, tier: 3 });
  placeItem(winState.grid, { itemId: 'greatsword', row: 1, col: 3, rotated: false, tier: 3 });
  placeItem(winState.grid, { itemId: 'whetstone', row: 1, col: 2, rotated: false, tier: 3 });
  storageWin.saveRun(winState);

  const winScene = createDetailScene({ switchScene: () => {}, storage: storageWin });
  winScene.onEnter();
  winScene.onPointerDown({ x: layout.battleBtn.x + 20, y: layout.battleBtn.y + 15 });
  for (let i = 0; i < 600; i += 1) {
    winScene.update(0.05);
    if (winScene.getStateSnapshot().phase === 'VICTORY') break;
  }
  assert.equal(winScene.getStateSnapshot().phase, 'VICTORY');
  const expectedWinGold = winScene.getStateSnapshot().runStats.totalGoldEarned;
  assert.ok(expectedWinGold > 100, 'Victory should add wave 10 reward to totalGoldEarned');

  const { ctx: winCtx, drawnTexts: winTexts } = createRecordingCanvasCtx();
  winScene.render(winCtx, 375, 667);
  const winStatLine = winTexts.find((t) => t.includes('暴击 ·') && t.includes('升阶 ·'));
  assert.ok(winStatLine, 'Victory settlement 4th stat card value must be rendered');
  assert.ok(
    winStatLine.endsWith(`${expectedWinGold}G`),
    `Expected cumulative ${expectedWinGold}G in victory modal, got: ${winStatLine}`
  );
});
