/**
 * Zero-dependency mobile haptics engine.
 * - Prefers Douyin mini-program bridge (`tt.vibrateShort` / `tt.vibrateLong`) when available.
 * - Falls back to standard Web Vibration API (`navigator.vibrate`).
 * - Safely degrades to a silent no-op on desktop browsers, unsupported iOS devices, or Node tests.
 * - Strictly respects mute state and visibility suspension.
 */

export const HAPTIC_PATTERNS = {
  // Light tactile interactions (12–16ms)
  tap: { web: 12, tt: 'light' },
  click: { web: 12, tt: 'light' },
  pickup: { web: 14, tt: 'light' },
  place: { web: 15, tt: 'light' },
  buy: { web: 16, tt: 'light' },
  rotate: { web: 14, tt: 'light' },
  swap: { web: 16, tt: 'light' },
  sell: { web: 15, tt: 'light' },
  unlock: { web: 16, tt: 'light' },

  // 2-in-1 tier merge / relic selection: crisp double pulse
  merge: { web: [18, 25, 32], tt: 'medium' },
  relic: { web: [18, 25, 32], tt: 'medium' },

  // Synergy resonance burst: rhythmic double pulse
  synergy: { web: [25, 30, 45], tt: 'medium' },
  synergy_burst: { web: [25, 30, 45], tt: 'medium' },

  // Heavy slash / crit / damage impact: firm punch
  heavy_slash: { web: 38, tt: 'heavy' },
  crit: { web: 38, tt: 'heavy' },
  hit: { web: 32, tt: 'heavy' },
  enrage: { web: [28, 22, 38], tt: 'heavy' },

  // Boss finisher / shatter / victory climax: dramatic crescendo
  boss_finisher: { web: [40, 30, 60, 35, 90], tt: 'long' },
  boss_shatter: { web: [40, 30, 60, 35, 90], tt: 'long' },
  victory: { web: [40, 30, 60, 35, 90], tt: 'long' },
};

export function createHapticsEngine({
  initialMuted = false,
  navigatorObj = undefined,
  ttObj = undefined,
} = {}) {
  let muted = Boolean(initialMuted);
  let suspended = false;
  let lastPattern = null;

  function resolveTt() {
    if (ttObj !== undefined) return ttObj;
    if (typeof globalThis !== 'undefined' && globalThis.tt) return globalThis.tt;
    return null;
  }

  function resolveNavigator() {
    if (navigatorObj !== undefined) return navigatorObj;
    if (typeof globalThis !== 'undefined' && globalThis.navigator) return globalThis.navigator;
    return null;
  }

  function hasTtBridge() {
    const tt = resolveTt();
    return Boolean(tt && (typeof tt.vibrateShort === 'function' || typeof tt.vibrateLong === 'function'));
  }

  function hasWebVibration() {
    const nav = resolveNavigator();
    return Boolean(nav && typeof nav.vibrate === 'function');
  }

  function isSupported() {
    return hasTtBridge() || hasWebVibration();
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    return muted;
  }

  function setSuspended(nextSuspended) {
    suspended = Boolean(nextSuspended);
    return suspended;
  }

  function trigger(type = 'tap') {
    if (muted || suspended) return false;
    const spec = HAPTIC_PATTERNS[type] || HAPTIC_PATTERNS.tap;
    const tt = resolveTt();

    if (tt && (typeof tt.vibrateShort === 'function' || typeof tt.vibrateLong === 'function')) {
      try {
        if (spec.tt === 'long' && typeof tt.vibrateLong === 'function') {
          tt.vibrateLong();
          lastPattern = { type, backend: 'tt', pattern: 'vibrateLong' };
          return true;
        }
        if (typeof tt.vibrateShort === 'function') {
          const ttType = spec.tt === 'long' ? 'heavy' : spec.tt;
          tt.vibrateShort({ type: ttType });
          lastPattern = { type, backend: 'tt', pattern: ttType };
          return true;
        }
        if (typeof tt.vibrateLong === 'function') {
          tt.vibrateLong();
          lastPattern = { type, backend: 'tt', pattern: 'vibrateLong' };
          return true;
        }
      } catch {
        return false;
      }
    }

    const nav = resolveNavigator();
    if (nav && typeof nav.vibrate === 'function') {
      try {
        const pattern = Array.isArray(spec.web) ? [...spec.web] : spec.web;
        nav.vibrate(pattern);
        lastPattern = { type, backend: 'web', pattern };
        return true;
      } catch {
        return false;
      }
    }

    return false;
  }

  return {
    trigger,
    setMuted,
    setSuspended,
    isMuted: () => muted,
    isSuspended: () => suspended,
    isSupported,
    getLastPattern: () => lastPattern,
  };
}
