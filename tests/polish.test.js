import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createGrid,
  placeItem,
  moveItem,
  findSwapTarget,
} from '../src/core/grid.js';
import { computeSynergies, getSynergyStarCells } from '../src/core/synergy.js';
import { createCombatState, stepCombat } from '../src/core/combat.js';
import {
  createGameState,
  startWaveCombat,
  advanceCombat,
  resolveWaveVictory,
} from '../src/core/gameState.js';
import {
  createStorageManager,
  serializeRunState,
  deserializeRunState,
  SAVE_STORAGE_KEY,
  PROFILE_STORAGE_KEY,
} from '../src/core/storage.js';
import { createSoundEngine } from '../src/runtime/audio.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
    _map: map,
  };
}

test('Direct bag swap supports 1x1<->1x1, multi-cell swap, respects merge precedence, and rejects impossible swaps', () => {
  const grid = createGrid();
  const sword = placeItem(grid, { itemId: 'short_sword', tier: 1, row: 1, col: 1 }).item;
  const whet = placeItem(grid, { itemId: 'whetstone', tier: 1, row: 1, col: 2 }).item;

  // 1x1 <-> 1x1 direct swap
  const plan = findSwapTarget(grid, sword.instanceId, 1, 2, false);
  assert.ok(plan);
  assert.equal(plan.target.instanceId, whet.instanceId);
  assert.equal(plan.targetNewRow, 1);
  assert.equal(plan.targetNewCol, 1);

  const res = moveItem(grid, sword.instanceId, 1, 2, false);
  assert.equal(res.ok, true);
  assert.equal(res.swapped, true);
  assert.equal(res.merged, false);
  assert.equal(sword.row, 1);
  assert.equal(sword.col, 2);
  assert.equal(whet.row, 1);
  assert.equal(whet.col, 1);

  // Merge takes precedence over swap for identical tier-1 items
  const sword2 = placeItem(grid, { itemId: 'short_sword', tier: 1, row: 2, col: 2 }).item;
  assert.equal(findSwapTarget(grid, sword2.instanceId, 1, 2, false), null);
  const mergeRes = moveItem(grid, sword2.instanceId, 1, 2, false);
  assert.equal(mergeRes.ok, true);
  assert.equal(mergeRes.merged, true);
  assert.equal(mergeRes.swapped, false);
  assert.equal(mergeRes.item.tier, 2);

  // Multi-cell swap: 1x2 poison_dagger at (2,1) <-> 1x1 hourglass at (2,2)
  const dagger = placeItem(grid, { itemId: 'poison_dagger', tier: 1, row: 2, col: 1 }).item;
  const hg = placeItem(grid, { itemId: 'hourglass', tier: 1, row: 2, col: 2 }).item;
  const swap2 = moveItem(grid, dagger.instanceId, 2, 2, false);
  assert.equal(swap2.ok, true);
  assert.equal(swap2.swapped, true);
  assert.equal(dagger.row, 2);
  assert.equal(dagger.col, 2);
  assert.equal(hg.col, 1);

  // Impossible swap: dragging 1x1 whetstone at (1,1) onto 2x2 tower_shield at (2,2) when (1,1) cannot fit 2x2
  const g2 = createGrid();
  const w = placeItem(g2, { itemId: 'whetstone', tier: 1, row: 1, col: 1 }).item;
  placeItem(g2, { itemId: 'short_sword', tier: 1, row: 1, col: 2 });
  placeItem(g2, { itemId: 'tower_shield', tier: 1, row: 2, col: 2 });
  const badSwap = moveItem(g2, w.instanceId, 2, 2, false);
  assert.equal(badSwap.ok, false);
});

test('Synergy metadata exposes synergyCount, synergyTags, getSynergyStarCells, and swap previews', () => {
  const grid = createGrid();
  const whet = placeItem(grid, { itemId: 'whetstone', tier: 1, row: 2, col: 2 }).item;
  const sw = placeItem(grid, { itemId: 'short_sword', tier: 1, row: 2, col: 1 }).item;
  const hg = placeItem(grid, { itemId: 'hourglass', tier: 1, row: 2, col: 3 }).item;

  // Star cells: Whetstone projects to 4 orthogonal cells, Hourglass only to left & right
  const whetStars = getSynergyStarCells('whetstone', 2, 2, false);
  assert.equal(whetStars.length, 4);
  const hgStars = getSynergyStarCells('hourglass', 2, 2, false);
  assert.equal(hgStars.length, 2);
  assert.ok(hgStars.every((c) => c.row === 2 && (c.col === 1 || c.col === 3)));

  // Current layout: whetstone buffs sword (1 link); hourglass is next to whetstone (passive, no link)
  const syn1 = computeSynergies(grid);
  assert.equal(syn1.statsById.get(sw.instanceId).synergyCount, 1);
  assert.ok(syn1.statsById.get(sw.instanceId).synergyTags.some((t) => t.includes('磨刀石')));
  assert.equal(syn1.statsById.get(hg.instanceId).synergyCount, 0);

  // Swap preview: swapping whetstone (2,2) and sword (2,1) puts sword at (2,2) between whetstone (2,1) and hourglass (2,3) -> 2 links!
  const synPreview = computeSynergies(grid, {}, [
    { ...whet, row: 2, col: 1 },
    { ...sw, row: 2, col: 2 },
  ]);
  assert.equal(synPreview.statsById.get(sw.instanceId).synergyCount, 2);
  assert.ok(synPreview.statsById.get(sw.instanceId).synergyTags.some((t) => t.includes('沙漏')));
});

test('Combat telemetry tracks crits, hits, shield gained, poison/thorns/counter damage, and runStats', () => {
  const grid = createGrid();
  grid.unlocked[4][1] = true;
  grid.unlocked[4][2] = true;
  assert.equal(placeItem(grid, { itemId: 'tower_shield', tier: 1, row: 1, col: 1 }).ok, true);
  assert.equal(placeItem(grid, { itemId: 'poison_dagger', tier: 1, row: 1, col: 3 }).ok, true);
  assert.equal(placeItem(grid, { itemId: 'thornmail', tier: 1, row: 3, col: 1 }).ok, true);

  const combat = createCombatState({
    grid,
    wave: 5,
    playerHp: 60,
    playerMaxHp: 60,
    relicMods: { startShield: 10, critMultiplier: 1.75 },
    rng: () => 0.01, // Always crit
  });

  for (let i = 0; i < 60 && combat.status === 'running'; i += 1) {
    stepCombat(combat, 0.1);
  }

  assert.ok(combat.stats.hitCount > 0);
  assert.equal(combat.stats.critCount, combat.stats.hitCount);
  assert.ok(combat.stats.shieldGained > 10);
  assert.ok(combat.stats.poisonDamage > 0);
  assert.ok(combat.stats.thornsDamage > 0);
  assert.ok(combat.stats.counterDamage > 0);
  assert.equal(combat.stats.totalDamageDealt, combat.totalDamageDealt);

  // Verify runStats accumulates on wave victory
  const state = createGameState(() => 0.01);
  placeItem(state.grid, { itemId: 'whetstone', tier: 1, row: 2, col: 3 });
  startWaveCombat(state);
  let guard = 0;
  while (state.phase === 'COMBAT' && guard < 200) {
    advanceCombat(state, 0.1);
    guard += 1;
  }
  assert.equal(state.wave, 2);
  assert.ok(state.runStats.totalDamage > 0);
  assert.ok(state.runStats.totalCrits > 0);
  assert.ok(state.runStats.totalGoldEarned >= 9);
});

test('Storage serialization round-trips state, downgrades COMBAT->PREP safely, and tolerates corrupted/unavailable storage', () => {
  const mem = createMemoryStorage();
  const storage = createStorageManager(mem);

  const state = createGameState(() => 0.25);
  placeItem(state.grid, { itemId: 'whetstone', tier: 2, row: 2, col: 3 });
  resolveWaveVictory(state); // Wave 2, +2 unlocks
  state.phase = 'COMBAT'; // Simulate saving mid-combat

  assert.equal(storage.saveRun(state), true);
  const restored = storage.loadRun(() => 0.25);
  assert.ok(restored);
  assert.equal(restored.phase, 'PREP'); // Safely downgraded from COMBAT
  assert.equal(restored.wave, 2);
  assert.equal(restored.pendingUnlocks, 2);
  assert.equal(restored.grid.items.length, 2);
  assert.equal(restored.grid.items[1].tier, 2);

  // Profile tracking & mute persistence
  storage.recordProgress(state, { finished: false, won: false });
  storage.updateProfile({ muted: true });
  const profile = storage.loadProfile();
  assert.equal(profile.bestWave, 2);
  assert.equal(profile.muted, true);

  // Corrupted JSON resilience
  mem.setItem(SAVE_STORAGE_KEY, '{bad json');
  mem.setItem(PROFILE_STORAGE_KEY, 'not-json');
  assert.equal(storage.loadRun(), null);
  assert.deepEqual(storage.loadProfile(), {
    bestWave: 1,
    victories: 0,
    totalRuns: 0,
    muted: false,
  });

  // Unknown items & wrong version filtered safely
  const raw = serializeRunState(state);
  raw.grid.items.push({ instanceId: 99, itemId: 'nonexistent_item', tier: 1, row: 1, col: 1, rotated: false });
  const cleaned = deserializeRunState(raw);
  assert.equal(cleaned.grid.items.length, 2);
  assert.equal(deserializeRunState({ version: 999 }), null);

  // Throwing backend resilience
  const brokenBackend = {
    getItem() {
      throw new Error('denied');
    },
    setItem() {
      throw new Error('quota');
    },
    removeItem() {
      throw new Error('denied');
    },
  };
  const safeStorage = createStorageManager(brokenBackend);
  assert.equal(safeStorage.saveRun(state), false);
  assert.equal(safeStorage.loadRun(), null);
  assert.equal(safeStorage.clearRun(), false);
});

test('Web Audio sound engine degrades safely in Node without AudioContext and respects unlock/mute/suspend', () => {
  // 1. Safe no-op in Node (no global AudioContext)
  const noopAudio = createSoundEngine();
  assert.equal(noopAudio.isMuted(), false);
  assert.equal(noopAudio.isUnlocked(), false);
  assert.equal(noopAudio.play('crit'), false);
  noopAudio.unlock();
  assert.equal(noopAudio.isUnlocked(), true);
  assert.equal(noopAudio.play('crit'), false); // No AudioContext available -> safe false, no throw
  assert.equal(noopAudio.toggleMute(), true);
  assert.equal(noopAudio.isMuted(), true);
  noopAudio.setSuspended(true);
  assert.equal(noopAudio.isSuspended(), true);

  // 2. With mock AudioContext: verifies gesture gate, mute, and suspend
  let oscStarts = 0;
  let resumeCalls = 0;
  let suspendCalls = 0;
  const mockCtx = {
    state: 'suspended',
    currentTime: 1,
    sampleRate: 44100,
    destination: {},
    resume() {
      resumeCalls += 1;
      this.state = 'running';
      return Promise.resolve();
    },
    suspend() {
      suspendCalls += 1;
      this.state = 'suspended';
      return Promise.resolve();
    },
    createOscillator() {
      return {
        type: 'sine',
        frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
        start() {
          oscStarts += 1;
        },
        stop() {},
      };
    },
    createGain() {
      return {
        gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
      };
    },
    createBuffer(ch, len) {
      return { getChannelData: () => new Float32Array(len) };
    },
    createBufferSource() {
      return { buffer: null, connect() {}, start() {}, stop() {} };
    },
    createBiquadFilter() {
      return { type: 'bandpass', frequency: { value: 1000 }, connect() {} };
    },
  };

  let muteCallbackVal = null;
  const audio = createSoundEngine({
    audioContextFactory: () => mockCtx,
    onMuteChange: (m) => {
      muteCallbackVal = m;
    },
  });

  // Locked before user gesture -> does not play
  assert.equal(audio.play('buy'), false);
  assert.equal(oscStarts, 0);

  // Unlock on user gesture -> plays sounds
  audio.unlock();
  assert.equal(resumeCalls, 1);
  assert.equal(audio.play('merge'), true);
  assert.ok(oscStarts >= 3);

  // Muting suspends and blocks playback
  audio.setMuted(true);
  assert.equal(muteCallbackVal, true);
  assert.equal(suspendCalls, 1);
  const countBeforeMuted = oscStarts;
  assert.equal(audio.play('crit'), false);
  assert.equal(oscStarts, countBeforeMuted);

  // Unmute + visibility suspend/resume
  audio.setMuted(false);
  audio.setSuspended(true);
  assert.equal(audio.play('attack'), false);
  audio.setSuspended(false);
  assert.equal(audio.play('attack'), true);
  assert.ok(oscStarts > countBeforeMuted);
});
