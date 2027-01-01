/**
 * Zero-dependency Web Audio API procedural sound synthesizer.
 * - Lazily creates & unlocks AudioContext strictly on user gesture.
 * - Respects mute toggle and page visibility suspension.
 * - Safely degrades to a no-op in Node unit tests or environments without Web Audio.
 */
export function createSoundEngine({
  initialMuted = false,
  onMuteChange = null,
  audioContextFactory = null,
} = {}) {
  let ctx = null;
  let unlocked = false;
  let muted = Boolean(initialMuted);
  let suspended = false;

  function resolveAudioContextCtor() {
    if (typeof audioContextFactory === 'function') {
      return audioContextFactory;
    }
    if (typeof globalThis === 'undefined') return null;
    const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
    return typeof Ctor === 'function' ? () => new Ctor() : null;
  }

  function ensureContext() {
    if (ctx) return ctx;
    const factory = resolveAudioContextCtor();
    if (!factory) return null;
    try {
      ctx = factory();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function unlock() {
    unlocked = true;
    const audioCtx = ensureContext();
    if (!audioCtx) return false;
    if (!muted && !suspended && audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
      try {
        const res = audioCtx.resume();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {
        // Ignore resume errors in restricted contexts
      }
    }
    return true;
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    if (typeof onMuteChange === 'function') {
      try {
        onMuteChange(muted);
      } catch {
        // Ignore callback errors
      }
    }
    if (ctx) {
      try {
        if (muted && ctx.state === 'running' && typeof ctx.suspend === 'function') {
          const res = ctx.suspend();
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } else if (!muted && !suspended && unlocked && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          const res = ctx.resume();
          if (res && typeof res.catch === 'function') res.catch(() => {});
        }
      } catch {
        // Ignore state transition errors
      }
    }
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  function setSuspended(nextSuspended) {
    suspended = Boolean(nextSuspended);
    if (!ctx) return;
    try {
      if (suspended && ctx.state === 'running' && typeof ctx.suspend === 'function') {
        const res = ctx.suspend();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } else if (!suspended && !muted && unlocked && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        const res = ctx.resume();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch {
      // Ignore visibility suspend/resume errors
    }
  }

  function playTone({
    freq = 440,
    endFreq = null,
    duration = 0.1,
    type = 'sine',
    gain = 0.12,
    delay = 0,
  }) {
    if (muted || suspended || !unlocked) return false;
    const audioCtx = ensureContext();
    if (!audioCtx || typeof audioCtx.createOscillator !== 'function') return false;

    try {
      if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
        const r = audioCtx.resume();
        if (r && typeof r.catch === 'function') r.catch(() => {});
      }

      const now = (audioCtx.currentTime || 0) + delay;
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, freq), now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + duration);
      }

      gainNode.gain.setValueAtTime(0.0001, now);
      gainNode.gain.linearRampToValueAtTime(gain, now + Math.min(0.015, duration * 0.25));
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
      return true;
    } catch {
      return false;
    }
  }

  function playNoise({ duration = 0.08, gain = 0.08, delay = 0, filterFreq = 1800 } = {}) {
    if (muted || suspended || !unlocked) return false;
    const audioCtx = ensureContext();
    if (!audioCtx || typeof audioCtx.createBuffer !== 'function') return false;

    try {
      const sampleRate = audioCtx.sampleRate || 44100;
      const frameCount = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = audioCtx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / frameCount);
      }

      const src = audioCtx.createBufferSource();
      src.buffer = buffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;

      const gainNode = audioCtx.createGain();
      const now = (audioCtx.currentTime || 0) + delay;
      gainNode.gain.setValueAtTime(gain, now);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      src.start(now);
      src.stop(now + duration + 0.01);
      return true;
    } catch {
      return false;
    }
  }

  function play(name, opts = {}) {
    if (muted || suspended || !unlocked) return false;

    switch (name) {
      case 'click':
        return playTone({ freq: 540, endFreq: 420, duration: 0.045, type: 'triangle', gain: 0.07 });
      case 'buy':
        playTone({ freq: 660, endFreq: 880, duration: 0.08, type: 'sine', gain: 0.1 });
        return playTone({ freq: 990, endFreq: 1320, duration: 0.09, type: 'triangle', gain: 0.09, delay: 0.06 });
      case 'place':
        playTone({ freq: 210, endFreq: 120, duration: 0.075, type: 'triangle', gain: 0.12 });
        return playTone({ freq: 440, endFreq: 520, duration: 0.05, type: 'sine', gain: 0.06, delay: 0.02 });
      case 'swap':
        playTone({ freq: 340, endFreq: 520, duration: 0.065, type: 'sine', gain: 0.08 });
        return playTone({ freq: 520, endFreq: 420, duration: 0.065, type: 'triangle', gain: 0.08, delay: 0.05 });
      case 'rotate':
        return playTone({ freq: 480, endFreq: 680, duration: 0.055, type: 'triangle', gain: 0.08 });
      case 'merge':
        // Rich ascending arpeggiated chord with shimmering high harmonic overtone
        playTone({ freq: 65, endFreq: 36, duration: 0.14, type: 'sine', gain: 0.18, delay: 0 });
        playTone({ freq: 523.25, duration: 0.11, type: 'triangle', gain: 0.12, delay: 0 });
        playTone({ freq: 659.25, duration: 0.11, type: 'triangle', gain: 0.12, delay: 0.055 });
        playTone({ freq: 783.99, duration: 0.14, type: 'sine', gain: 0.12, delay: 0.11 });
        playTone({ freq: 1046.5, endFreq: 1174.6, duration: 0.24, type: 'sine', gain: 0.14, delay: 0.16 });
        return playTone({ freq: 1567.98, endFreq: 2093, duration: 0.26, type: 'sine', gain: 0.08, delay: 0.2 });
      case 'unlock':
        playTone({ freq: 587.3, duration: 0.08, type: 'sine', gain: 0.1 });
        return playTone({ freq: 880, duration: 0.13, type: 'triangle', gain: 0.11, delay: 0.06 });
      case 'sell':
        playTone({ freq: 880, endFreq: 1174, duration: 0.07, type: 'sine', gain: 0.09 });
        return playTone({ freq: 1174, endFreq: 1568, duration: 0.09, type: 'sine', gain: 0.08, delay: 0.065 });
      case 'synergy':
        playTone({ freq: 784, endFreq: 1046, duration: 0.12, type: 'sine', gain: 0.1 });
        return playTone({ freq: 1174, endFreq: 1568, duration: 0.16, type: 'triangle', gain: 0.09, delay: 0.07 });
      case 'synergy_burst':
        // Deep sub-bass slam + ascending golden arpeggio chord + shimmering bell harmonic
        playTone({ freq: 65, endFreq: 32, duration: 0.22, type: 'sine', gain: 0.24 });
        playTone({ freq: 180, endFreq: 72, duration: 0.16, type: 'triangle', gain: 0.15 });
        playTone({ freq: 523.25, endFreq: 659.25, duration: 0.16, type: 'sine', gain: 0.12, delay: 0.02 });
        playTone({ freq: 659.25, endFreq: 783.99, duration: 0.18, type: 'triangle', gain: 0.12, delay: 0.065 });
        playTone({ freq: 783.99, endFreq: 1046.5, duration: 0.22, type: 'triangle', gain: 0.12, delay: 0.11 });
        playTone({ freq: 1046.5, endFreq: 1567.98, duration: 0.26, type: 'sine', gain: 0.1, delay: 0.16 });
        return playTone({ freq: 1567.98, endFreq: 2093, duration: 0.28, type: 'sine', gain: 0.08, delay: 0.2 });
      case 'heavy_slash': {
        // Ascending-pitch visceral crit slash: sub-bass punch (65->32Hz) + metallic blade ring
        const combo = Math.max(1, Math.min(4, Number(opts.combo) || 1));
        const pitchMult = 1 + (combo - 1) * 0.14;
        const isFinisher = combo >= 4;
        // Sub-bass impact punch
        playTone({
          freq: isFinisher ? 68 : 64,
          endFreq: 32,
          duration: isFinisher ? 0.26 : 0.16,
          type: 'sine',
          gain: isFinisher ? 0.28 : 0.22,
        });
        // Blade air-slice noise
        playNoise({
          duration: isFinisher ? 0.18 : 0.11,
          gain: isFinisher ? 0.17 : 0.14,
          filterFreq: 2500 + combo * 440,
        });
        // Mid-low steel cleave body
        playTone({
          freq: (isFinisher ? 210 : 255) * (1 + (combo - 1) * 0.05),
          endFreq: isFinisher ? 54 : 82,
          duration: isFinisher ? 0.22 : 0.13,
          type: 'sawtooth',
          gain: isFinisher ? 0.15 : 0.12,
        });
        // Crisp metallic sword-ring overtones
        playTone({
          freq: 780 * pitchMult,
          endFreq: 1420 * pitchMult,
          duration: isFinisher ? 0.22 : 0.14,
          type: 'triangle',
          gain: isFinisher ? 0.13 : 0.1,
          delay: 0.012,
        });
        playTone({
          freq: 1860 * pitchMult,
          endFreq: 2480 * pitchMult,
          duration: isFinisher ? 0.24 : 0.15,
          type: 'sine',
          gain: isFinisher ? 0.1 : 0.075,
          delay: 0.018,
        });
        if (isFinisher) {
          playTone({
            freq: 2637,
            endFreq: 3136,
            duration: 0.26,
            type: 'sine',
            gain: 0.08,
            delay: 0.045,
          });
          return playTone({
            freq: 1568,
            endFreq: 2093,
            duration: 0.28,
            type: 'sine',
            gain: 0.11,
            delay: 0.05,
          });
        }
        return true;
      }
      case 'boss_finisher':
      case 'boss_shatter':
        // Massive sub-bass detonation (65->32Hz) + metallic shatter overtones + ember crackle
        playTone({ freq: 65, endFreq: 32, duration: 0.4, type: 'sine', gain: 0.3 });
        playTone({ freq: 130, endFreq: 42, duration: 0.36, type: 'sawtooth', gain: 0.16 });
        playNoise({ duration: 0.28, gain: 0.17, filterFreq: 1450, delay: 0.02 });
        playNoise({ duration: 0.24, gain: 0.12, filterFreq: 3900, delay: 0.08 });
        playTone({ freq: 1760, endFreq: 2637, duration: 0.22, type: 'sine', gain: 0.09, delay: 0.04 });
        playTone({ freq: 880, endFreq: 440, duration: 0.18, type: 'triangle', gain: 0.1, delay: 0.1 });
        return playTone({ freq: 1320, endFreq: 660, duration: 0.2, type: 'sine', gain: 0.09, delay: 0.16 });
      case 'attack':
        playNoise({ duration: 0.065, gain: 0.09, filterFreq: 2200 });
        return playTone({ freq: 320, endFreq: 140, duration: 0.075, type: 'sawtooth', gain: 0.07 });
      case 'crit':
        // Sub-bass punch + air cleave + metallic blade ring
        playTone({ freq: 65, endFreq: 32, duration: 0.17, type: 'sine', gain: 0.23 });
        playNoise({ duration: 0.11, gain: 0.14, filterFreq: 2900 });
        playTone({ freq: 245, endFreq: 90, duration: 0.13, type: 'sawtooth', gain: 0.12 });
        playTone({ freq: 940, endFreq: 1520, duration: 0.15, type: 'triangle', gain: 0.11, delay: 0.015 });
        return playTone({ freq: 1975, endFreq: 2637, duration: 0.18, type: 'sine', gain: 0.085, delay: 0.022 });
      case 'shield':
        playTone({ freq: 420, endFreq: 620, duration: 0.11, type: 'sine', gain: 0.09 });
        return playTone({ freq: 630, endFreq: 840, duration: 0.12, type: 'triangle', gain: 0.07, delay: 0.03 });
      case 'poison':
        return playTone({ freq: 260, endFreq: 390, duration: 0.09, type: 'sine', gain: 0.07 });
      case 'thorns':
        return playTone({ freq: 720, endFreq: 420, duration: 0.08, type: 'square', gain: 0.06 });
      case 'hit':
        return playTone({ freq: 155, endFreq: 75, duration: 0.11, type: 'sawtooth', gain: 0.1 });
      case 'enrage':
        playTone({ freq: 140, endFreq: 82, duration: 0.28, type: 'sawtooth', gain: 0.12 });
        return playTone({ freq: 210, endFreq: 110, duration: 0.24, type: 'square', gain: 0.07, delay: 0.04 });
      case 'relic':
        playTone({ freq: 523.25, duration: 0.12, type: 'sine', gain: 0.1, delay: 0 });
        playTone({ freq: 659.25, duration: 0.12, type: 'sine', gain: 0.1, delay: 0.08 });
        playTone({ freq: 783.99, duration: 0.14, type: 'sine', gain: 0.1, delay: 0.16 });
        return playTone({ freq: 1046.5, duration: 0.24, type: 'triangle', gain: 0.11, delay: 0.24 });
      case 'victory':
        playTone({ freq: 523.25, duration: 0.11, type: 'triangle', gain: 0.11, delay: 0 });
        playTone({ freq: 659.25, duration: 0.11, type: 'triangle', gain: 0.11, delay: 0.1 });
        playTone({ freq: 783.99, duration: 0.12, type: 'triangle', gain: 0.11, delay: 0.2 });
        return playTone({ freq: 1046.5, duration: 0.3, type: 'sine', gain: 0.13, delay: 0.3 });
      case 'defeat':
        playTone({ freq: 392, duration: 0.16, type: 'sawtooth', gain: 0.08, delay: 0 });
        playTone({ freq: 349.2, duration: 0.16, type: 'sawtooth', gain: 0.08, delay: 0.16 });
        return playTone({ freq: 261.6, endFreq: 196, duration: 0.32, type: 'triangle', gain: 0.1, delay: 0.32 });
      default:
        return false;
    }
  }

  return {
    unlock,
    play,
    setMuted,
    toggleMute,
    isMuted: () => muted,
    isUnlocked: () => unlocked,
    isSuspended: () => suspended,
    setSuspended,
  };
}
