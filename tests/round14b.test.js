import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { createSoundEngine, COMBAT_SFX_THROTTLE_MS } from '../src/runtime/audio.js';
import { ITEMS, ITEM_LIST, getItemDesc } from '../src/core/items.js';
import { RELICS } from '../src/core/relics.js';
import { createGameState } from '../src/core/gameState.js';
import { createStorageManager } from '../src/core/storage.js';
import { createDetailScene, getDetailLayout, GRID_X, GRID_Y, CELL_SIZE } from '../scenes/detail.js';

function createRichMockAudioContext({ withCompressor = true } = {}) {
  const destination = { kind: 'destination' };
  const connections = [];
  const gainNodes = [];
  const compressors = [];
  let oscStarts = 0;
  let noiseStarts = 0;
  let createBufferCalls = 0;
  let resumeCalls = 0;
  let suspendCalls = 0;

  function makeParam(initial = 0) {
    const param = {
      value: initial,
      history: [],
      cancelledAt: [],
      setValueAtTime(v, t) {
        param.value = v;
        param.history.push({ op: 'set', v, t });
      },
      linearRampToValueAtTime(v, t) {
        param.value = v;
        param.history.push({ op: 'linear', v, t });
      },
      exponentialRampToValueAtTime(v, t) {
        param.value = v;
        param.history.push({ op: 'exp', v, t });
      },
      cancelScheduledValues(t) {
        param.cancelledAt.push(t);
      },
    };
    return param;
  }

  const mockCtx = {
    state: 'suspended',
    currentTime: 1.5,
    sampleRate: 44100,
    destination,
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
    createGain() {
      const node = {
        kind: 'gain',
        id: gainNodes.length,
        gain: makeParam(1),
        connectedTo: [],
        connect(target) {
          this.connectedTo.push(target);
          connections.push({ from: this, to: target });
        },
      };
      gainNodes.push(node);
      return node;
    },
    createOscillator() {
      return {
        kind: 'osc',
        type: 'sine',
        frequency: makeParam(440),
        connect(target) {
          connections.push({ from: this, to: target });
        },
        start() {
          oscStarts += 1;
        },
        stop() {},
      };
    },
    createBuffer(ch, len, sr) {
      createBufferCalls += 1;
      const data = new Float32Array(len);
      return {
        numberOfChannels: ch,
        length: len,
        sampleRate: sr,
        getChannelData: () => data,
      };
    },
    createBufferSource() {
      return {
        kind: 'bufferSource',
        buffer: null,
        connect(target) {
          connections.push({ from: this, to: target });
        },
        start() {
          noiseStarts += 1;
        },
        stop() {},
      };
    },
    createBiquadFilter() {
      return {
        kind: 'filter',
        type: 'bandpass',
        frequency: { value: 1000 },
        connect(target) {
          connections.push({ from: this, to: target });
        },
      };
    },
  };

  if (withCompressor) {
    mockCtx.createDynamicsCompressor = function createDynamicsCompressor() {
      const comp = {
        kind: 'compressor',
        threshold: makeParam(-24),
        knee: makeParam(30),
        ratio: makeParam(12),
        attack: makeParam(0.003),
        release: makeParam(0.25),
        connectedTo: [],
        connect(target) {
          this.connectedTo.push(target);
          connections.push({ from: this, to: target });
        },
      };
      compressors.push(comp);
      return comp;
    };
  }

  return {
    mockCtx,
    destination,
    connections,
    gainNodes,
    compressors,
    getStats: () => ({
      oscStarts,
      noiseStarts,
      createBufferCalls,
      resumeCalls,
      suspendCalls,
    }),
  };
}

function createMockStorage() {
  const map = new Map();
  return createStorageManager({
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  });
}

test('Round 14b #1: Audio Master Bus routes through masterGain (0.85) -> DynamicsCompressor -> destination and enforces airtight mute/suspend lifecycle', () => {
  const env = createRichMockAudioContext({ withCompressor: true });
  const audio = createSoundEngine({
    audioContextFactory: () => env.mockCtx,
  });

  audio.unlock();
  const masterGain = audio.getMasterGainNode();
  const compressor = audio.getCompressorNode();

  assert.ok(masterGain, 'masterGain must be created');
  assert.ok(compressor, 'DynamicsCompressorNode must be created when supported');
  assert.equal(masterGain.gain.value, 0.85, 'masterGain default gain must be 0.85');
  assert.equal(compressor.threshold.value, -14);
  assert.equal(compressor.knee.value, 12);
  assert.equal(compressor.ratio.value, 6);
  assert.equal(compressor.attack.value, 0.003);
  assert.equal(compressor.release.value, 0.12);

  // Verify routing: masterGain -> compressor -> destination
  assert.ok(masterGain.connectedTo.includes(compressor), 'masterGain must connect to compressor');
  assert.ok(compressor.connectedTo.includes(env.destination), 'compressor must connect to destination');

  // Verify playTone and playNoise connect to masterGain, NEVER directly to destination
  assert.equal(audio.play('attack'), true);
  const voiceGains = env.gainNodes.filter((g) => g !== masterGain);
  assert.ok(voiceGains.length >= 2, 'attack should create tone + noise voice gain nodes');
  for (const vg of voiceGains) {
    assert.ok(vg.connectedTo.includes(masterGain), 'Every voice gain node must route into masterGain');
    assert.ok(!vg.connectedTo.includes(env.destination), 'Voice gain node must never connect directly to destination');
  }

  // Muting immediately zeroes masterGain (with cancelScheduledValues) and suspends AudioContext
  audio.setMuted(true);
  assert.equal(masterGain.gain.value, 0, 'masterGain must drop to 0 immediately on mute');
  assert.ok(masterGain.gain.cancelledAt.length >= 1, 'masterGain must cancelScheduledValues on mute');
  assert.equal(env.mockCtx.state, 'suspended');
  const resumeCountWhileMuted = env.getStats().resumeCalls;

  // Returning to foreground while muted MUST NOT resume AudioContext or raise masterGain
  audio.setSuspended(true);
  audio.setSuspended(false);
  assert.equal(env.getStats().resumeCalls, resumeCountWhileMuted, 'Foreground resume must NOT call ctx.resume() while muted');
  assert.equal(masterGain.gain.value, 0, 'masterGain must stay 0 while muted');

  // Calling unlock() while muted MUST NOT resume AudioContext
  audio.unlock();
  assert.equal(env.getStats().resumeCalls, resumeCountWhileMuted, 'unlock() must NOT call ctx.resume() while muted');
  assert.equal(masterGain.gain.value, 0);

  // Suspending while unmuted zeroes masterGain, and restoring foreground restores 0.85 + resumes
  audio.setMuted(false);
  assert.equal(masterGain.gain.value, 0.85, 'Unmuting while foreground restores masterGain to 0.85');
  assert.equal(env.mockCtx.state, 'running');

  audio.setSuspended(true);
  assert.equal(masterGain.gain.value, 0, 'Background suspend immediately zeroes masterGain');
  assert.equal(env.mockCtx.state, 'suspended');

  audio.setSuspended(false);
  assert.equal(masterGain.gain.value, 0.85, 'Returning to foreground while unmuted restores masterGain to 0.85');
  assert.equal(env.mockCtx.state, 'running');
});

test('Round 14b #2: High-frequency combat SFX throttle same-frame bursts and white-noise AudioBuffer is cached per AudioContext', () => {
  let fakeNowMs = 1000;
  const env = createRichMockAudioContext({ withCompressor: true });
  const audio = createSoundEngine({
    audioContextFactory: () => env.mockCtx,
    nowFn: () => fakeNowMs,
  });

  audio.unlock();

  // Same-frame burst of attack: only first fires
  assert.equal(audio.play('attack'), true);
  const afterFirstAttack = env.getStats().oscStarts;
  assert.equal(audio.play('attack'), false, 'Immediate duplicate attack must be throttled');
  assert.equal(env.getStats().oscStarts, afterFirstAttack);

  // Slightly under threshold -> still throttled
  fakeNowMs += COMBAT_SFX_THROTTLE_MS.attack - 10;
  assert.equal(audio.play('attack'), false);

  // Past threshold -> fires again
  fakeNowMs += 15;
  assert.equal(audio.play('attack'), true);
  assert.ok(env.getStats().oscStarts > afterFirstAttack);

  // Same-frame burst of crit: only first fires, then fires again after interval
  assert.equal(audio.play('crit'), true);
  assert.equal(audio.play('crit'), false, 'Immediate duplicate crit must be throttled');
  fakeNowMs += COMBAT_SFX_THROTTLE_MS.crit + 5;
  assert.equal(audio.play('crit'), true);

  // White noise AudioBuffer should have been created ONLY ONCE across multiple noise-using SFX
  assert.equal(audio.play('refresh'), true);
  assert.equal(audio.play('lock'), true);
  assert.equal(audio.play('battle_start'), true);
  assert.equal(audio.play('boss_shatter'), true);
  assert.ok(env.getStats().noiseStarts >= 6, 'Multiple noise playback sources should have started');
  assert.equal(
    env.getStats().createBufferCalls,
    1,
    'White noise AudioBuffer must be created once and cached per AudioContext'
  );
});

test('Round 14b #3: New SFX (error, refresh, lock, coin, battle_start) synthesize cleanly and detail scene triggers them', () => {
  const env = createRichMockAudioContext({ withCompressor: true });
  const audio = createSoundEngine({
    audioContextFactory: () => env.mockCtx,
  });
  audio.unlock();

  for (const sfx of ['error', 'refresh', 'lock', 'coin', 'battle_start']) {
    const beforeOsc = env.getStats().oscStarts;
    assert.equal(audio.play(sfx), true, `SFX "${sfx}" must play cleanly and return true`);
    assert.ok(env.getStats().oscStarts > beforeOsc, `SFX "${sfx}" must start at least one oscillator`);
  }

  // Verify detail scene wires refresh, lock, error, battle_start properly
  const played = [];
  const spyAudio = {
    play: (name) => {
      played.push(name);
      return true;
    },
    isMuted: () => false,
    toggleMute: () => false,
  };
  const storage = createMockStorage();
  const state = createGameState(() => 0.25);
  state.gold = 2; // Enough for 1 refresh (2G), then 0G for error test
  storage.saveRun(state);

  const scene = createDetailScene({ switchScene: () => {}, audio: spyAudio, storage });
  scene.onEnter();
  const layout = getDetailLayout();

  // 1. Refresh succeeds -> 'refresh'
  scene.onPointerDown({ x: layout.refreshBtn.x + 20, y: layout.refreshBtn.y + 20 });
  assert.equal(played[played.length - 1], 'refresh');

  // 2. Refresh fails (0G) -> 'error' + unified G toast
  scene.onPointerDown({ x: layout.refreshBtn.x + 20, y: layout.refreshBtn.y + 20 });
  assert.equal(played[played.length - 1], 'error');
  assert.equal(scene.getStateSnapshot().toastText, '金币不足，刷新需要 2G');

  // 3. Lock toggle -> 'lock'
  scene.onPointerDown({ x: layout.lockBtn.x + 20, y: layout.lockBtn.y + 20 });
  assert.equal(played[played.length - 1], 'lock');

  // 4. Clicking locked cell (row 0, col 0) -> 'error'
  scene.onPointerDown({ x: GRID_X + CELL_SIZE / 2, y: GRID_Y + CELL_SIZE / 2 });
  assert.equal(played[played.length - 1], 'error');

  // 5. Clicking disabled rotate button -> 'error'
  scene.onPointerDown({ x: layout.rotateBtn.x + 20, y: layout.rotateBtn.y + 20 });
  assert.equal(played[played.length - 1], 'error');

  // 6. Starting battle -> 'battle_start'
  scene.onPointerDown({ x: layout.battleBtn.x + 40, y: layout.battleBtn.y + 20 });
  assert.equal(played[played.length - 1], 'battle_start');
});

test('Round 14b #4: Full Chinese copy & punctuation audit across items, relics, detail.js, and index.html', () => {
  // 1. All ITEMS.*.desc and getItemDesc() must NOT contain English 'CD '
  for (const item of ITEM_LIST) {
    assert.ok(!item.desc.includes('CD '), `ITEMS.${item.id}.desc must not contain "CD ": ${item.desc}`);
    for (const tier of [1, 2, 3]) {
      const desc = getItemDesc(item.id, tier);
      assert.ok(!desc.includes('CD '), `getItemDesc('${item.id}', ${tier}) must not contain "CD ": ${desc}`);
    }
  }
  assert.ok(ITEMS.short_sword.desc.startsWith('冷却 '), 'short_sword static desc must start with 冷却');

  // 2. blood_chalice relic copy unified to 生命
  const chalice = RELICS.find((r) => r.id === 'blood_chalice');
  assert.equal(chalice.desc, '生命上限 +20 并回复 20，每波胜利回 8 生命');

  // 3. detail.js punctuation, gold unit, coin SFX, and Wave 10 boss_shatter
  const detailSrc = fs.readFileSync(path.resolve('scenes/detail.js'), 'utf8');
  const forbiddenInDetail = [
    '★★★ 满阶觉醒!',
    '暴击 -${evt.amount}!',
    '双倍反伤 -${evt.amount}!',
    '狂暴! 攻+${evt.attackGain}',
    '2合1 升阶!',
    '需要 ${REFRESH_COST} 金币才能刷新',
    '回收出售 +${res.refund} 金币',
  ];
  for (const bad of forbiddenInDetail) {
    assert.ok(!detailSrc.includes(bad), `scenes/detail.js must not contain outdated copy: "${bad}"`);
  }
  assert.ok(detailSrc.includes("text: '★★★ 满阶觉醒！'"));
  assert.ok(detailSrc.includes('`暴击 -${evt.amount}！`'));
  assert.ok(detailSrc.includes('`双倍反伤 -${evt.amount}！`'));
  assert.ok(detailSrc.includes('`狂暴！攻+${evt.attackGain}`'));
  assert.ok(detailSrc.includes("ctx.fillText('2合1 升阶！'"));
  assert.ok(detailSrc.includes('`金币不足，刷新需要 ${REFRESH_COST}G`'));
  assert.ok(detailSrc.includes('`回收出售 +${res.refund}G`'));
  assert.ok(detailSrc.includes("audio?.play('coin')"));
  assert.ok(detailSrc.includes("audio?.play('boss_shatter')"));

  // 4. index.html title & aria-label unified to Chinese
  const htmlSrc = fs.readFileSync(path.resolve('index.html'), 'utf8');
  assert.ok(htmlSrc.includes('<title>背包策略 · 轻度肉鸽</title>'), 'index.html title must be 背包策略 · 轻度肉鸽');
  assert.ok(
    htmlSrc.includes('aria-label="背包策略游戏画布"'),
    'index.html canvas aria-label must be 背包策略游戏画布'
  );
  assert.ok(!htmlSrc.includes('Roguelike'), 'index.html must not contain English Roguelike');
});
