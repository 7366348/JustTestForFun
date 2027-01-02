import test from 'node:test';
import assert from 'node:assert/strict';

import { createHapticsEngine, HAPTIC_PATTERNS } from '../src/runtime/haptics.js';
import { createSoundEngine } from '../src/runtime/audio.js';
import {
  drawCrescentSlash,
  drawHexShieldWave,
  drawImpactStarburst,
  drawRuneAuraRing,
  drawScreenEdgeFlash,
} from '../src/ui/canvasUtils.js';
import { createFeedScene, getFeedLayout } from '../scenes/feed.js';

function createNoopCtx() {
  const grad = { addColorStop() {} };
  const compositeOps = [];
  return {
    compositeOps,
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    arcTo() {},
    ellipse() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    roundRect() {},
    rect() {},
    clip() {},
    fill() {},
    stroke() {},
    fillRect() {},
    strokeRect() {},
    setLineDash() {},
    fillText() {},
    strokeText() {},
    drawImage() {},
    measureText: (s) => ({ width: String(s).length * 8 }),
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    set globalCompositeOperation(v) {
      compositeOps.push(v);
    },
    get globalCompositeOperation() {
      return compositeOps[compositeOps.length - 1] || 'source-over';
    },
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    shadowColor: '',
    shadowBlur: 0,
    font: '',
    textAlign: 'left',
    textBaseline: 'top',
    lineCap: 'butt',
    lineJoin: 'miter',
  };
}

test('Haptics engine degrades safely in Node/unsupported environments without throwing', () => {
  const haptics = createHapticsEngine({ navigatorObj: null, ttObj: null });
  assert.equal(haptics.isSupported(), false);
  assert.equal(haptics.isMuted(), false);
  assert.equal(haptics.isSuspended(), false);
  assert.equal(haptics.trigger('tap'), false);
  assert.equal(haptics.trigger('boss_finisher'), false);
  assert.equal(haptics.getLastPattern(), null);

  // Throwing navigator.vibrate is caught safely
  const throwingHaptics = createHapticsEngine({
    navigatorObj: {
      vibrate() {
        throw new Error('blocked');
      },
    },
    ttObj: null,
  });
  assert.equal(throwingHaptics.isSupported(), true);
  assert.equal(throwingHaptics.trigger('crit'), false);
});

test('Haptics engine drives Web Vibration API with tiered patterns and respects mute & suspend', () => {
  const calls = [];
  const haptics = createHapticsEngine({
    navigatorObj: {
      vibrate(pattern) {
        calls.push(pattern);
        return true;
      },
    },
    ttObj: null,
  });

  assert.equal(haptics.isSupported(), true);

  // Light tap (12-16ms)
  assert.equal(haptics.trigger('tap'), true);
  assert.equal(calls[calls.length - 1], HAPTIC_PATTERNS.tap.web);
  assert.ok(calls[calls.length - 1] >= 12 && calls[calls.length - 1] <= 16);

  // Merge / Relic double pulse
  assert.equal(haptics.trigger('merge'), true);
  assert.deepEqual(calls[calls.length - 1], [18, 25, 32]);
  assert.equal(haptics.trigger('relic'), true);
  assert.deepEqual(calls[calls.length - 1], [18, 25, 32]);

  // Synergy burst rhythmic double pulse
  assert.equal(haptics.trigger('synergy_burst'), true);
  assert.deepEqual(calls[calls.length - 1], [25, 30, 45]);

  // Heavy slash / crit
  assert.equal(haptics.trigger('heavy_slash'), true);
  assert.equal(calls[calls.length - 1], 38);
  assert.equal(haptics.trigger('crit'), true);
  assert.equal(calls[calls.length - 1], 38);

  // Boss finisher / victory crescendo
  assert.equal(haptics.trigger('boss_finisher'), true);
  assert.deepEqual(calls[calls.length - 1], [40, 30, 60, 35, 90]);
  assert.deepEqual(haptics.getLastPattern(), {
    type: 'boss_finisher',
    backend: 'web',
    pattern: [40, 30, 60, 35, 90],
  });

  const countBeforeMute = calls.length;
  haptics.setMuted(true);
  assert.equal(haptics.trigger('crit'), false);
  assert.equal(calls.length, countBeforeMute, 'Muted haptics must not vibrate');

  haptics.setMuted(false);
  haptics.setSuspended(true);
  assert.equal(haptics.trigger('boss_finisher'), false);
  assert.equal(calls.length, countBeforeMute, 'Suspended haptics must not vibrate in background');

  haptics.setSuspended(false);
  assert.equal(haptics.trigger('victory'), true);
  assert.equal(calls.length, countBeforeMute + 1);
});

test('Haptics engine prefers Douyin mini-program tt.vibrateShort / tt.vibrateLong bridge when present', () => {
  const shortCalls = [];
  let longCalls = 0;
  let webCalls = 0;

  const haptics = createHapticsEngine({
    ttObj: {
      vibrateShort(opts) {
        shortCalls.push(opts);
      },
      vibrateLong() {
        longCalls += 1;
      },
    },
    navigatorObj: {
      vibrate() {
        webCalls += 1;
      },
    },
  });

  assert.equal(haptics.isSupported(), true);
  assert.equal(haptics.trigger('place'), true);
  assert.deepEqual(shortCalls[0], { type: 'light' });

  assert.equal(haptics.trigger('merge'), true);
  assert.deepEqual(shortCalls[1], { type: 'medium' });

  assert.equal(haptics.trigger('heavy_slash'), true);
  assert.deepEqual(shortCalls[2], { type: 'heavy' });

  assert.equal(haptics.trigger('boss_finisher'), true);
  assert.equal(longCalls, 1);
  assert.equal(webCalls, 0, 'tt bridge should take precedence over navigator.vibrate');
  assert.deepEqual(haptics.getLastPattern(), {
    type: 'boss_finisher',
    backend: 'tt',
    pattern: 'vibrateLong',
  });
});

test('Feed scene wires tiered haptics across flying, synergy, 4-hit combo, shatter, and victory', () => {
  const triggered = [];
  const mockHaptics = {
    trigger(type) {
      triggered.push(type);
      return true;
    },
  };
  const ctx = createNoopCtx();
  const layout = getFeedLayout();
  const feed = createFeedScene({ switchScene: () => {}, haptics: mockHaptics });
  feed.onEnter();
  feed.render(ctx, { logicalWidth: 390, logicalHeight: 844 });
  feed.onPointerDown({ x: layout.primaryBtn.x + 40, y: layout.primaryBtn.y + 40 });
  for (let i = 0; i < 120; i += 1) {
    feed.update(0.03);
  }

  assert.ok(triggered.includes('place'), 'Feed start should trigger place haptic');
  assert.ok(triggered.includes('synergy_burst'), 'Whetstone lock-in should trigger synergy_burst haptic');
  assert.equal(triggered.filter((t) => t === 'heavy_slash').length, 3, 'First 3 hits trigger heavy_slash');
  assert.ok(triggered.includes('boss_finisher'), '4th hit should trigger boss_finisher haptic');
  assert.ok(triggered.includes('boss_shatter'), 'Boss shatter should trigger boss_shatter haptic');
  assert.ok(triggered.includes('victory'), 'Victory should trigger victory haptic');
});

test('Round 6 Additive-Glow VFX drawers render cleanly on mock ctx without throwing', () => {
  const ctx = createNoopCtx();
  assert.doesNotThrow(() => {
    drawCrescentSlash(ctx, 170, 500, 82, -0.5, 0.35, { flip: 1, thickness: 20 });
    drawImpactStarburst(ctx, 170, 500, 96, 0.3, { spikes: 14, speedLines: 12 });
    drawRuneAuraRing(ctx, 170, 194, 34, 1.25, { motes: 6 });
    drawHexShieldWave(ctx, 88, 128, 38, 0.4);
    drawScreenEdgeFlash(ctx, 390, 844, 0.75);
  });
  assert.ok(
    ctx.compositeOps.includes('lighter'),
    'Additive-glow VFX drawers should use globalCompositeOperation = "lighter"'
  );
});

test('Upgraded Web Audio engine synthesizes sub-bass punch (<=68Hz -> 32Hz) and harmonic overtones', () => {
  const freqEvents = [];
  const mockCtx = {
    state: 'running',
    currentTime: 0,
    sampleRate: 44100,
    destination: {},
    createOscillator() {
      const osc = {
        type: 'sine',
        frequency: {
          setValueAtTime(v) {
            freqEvents.push({ op: 'set', v });
          },
          exponentialRampToValueAtTime(v) {
            freqEvents.push({ op: 'ramp', v });
          },
        },
        connect() {},
        start() {},
        stop() {},
      };
      return osc;
    },
    createGain() {
      return {
        gain: {
          setValueAtTime() {},
          linearRampToValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
      };
    },
    createBuffer(ch, frames) {
      return { getChannelData: () => new Float32Array(frames) };
    },
    createBufferSource() {
      return { buffer: null, connect() {}, start() {}, stop() {} };
    },
    createBiquadFilter() {
      return { type: 'bandpass', frequency: { value: 1000 }, connect() {} };
    },
  };

  const audio = createSoundEngine({ audioContextFactory: () => mockCtx });
  audio.unlock();
  assert.equal(audio.play('heavy_slash', { combo: 4 }), true);
  assert.equal(audio.play('crit'), true);
  assert.equal(audio.play('boss_finisher'), true);
  assert.equal(audio.play('synergy_burst'), true);
  assert.equal(audio.play('merge'), true);

  assert.ok(
    freqEvents.some((e) => e.op === 'ramp' && e.v === 32),
    'Heavy slash / crit / boss finisher should include 32Hz sub-bass punch ramp'
  );
  assert.ok(
    freqEvents.some((e) => e.op === 'set' && e.v >= 1800),
    'Heavy slash / crit should include high metallic sword-ring overtone'
  );
});
