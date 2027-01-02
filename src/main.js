import { computeViewportLayout, clientToLogical } from './runtime/viewport.js';
import { SceneManager } from './runtime/sceneManager.js';
import {
  createDetailPointerGate,
  createFeedTapRecognizer,
  getTouchActionForScene,
  shouldInterceptPointerForScene,
} from './runtime/gesturePolicy.js';
import { createSoundEngine } from './runtime/audio.js';
import { createHapticsEngine } from './runtime/haptics.js';
import { createStorageManager } from './core/storage.js';
import { createFeedScene } from '../scenes/feed.js';
import { createDetailScene } from '../scenes/detail.js';
import { preloadAllArtAssets, spriteCache } from './ui/spriteCache.js';

preloadAllArtAssets();

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

let viewport = computeViewportLayout(window.innerWidth, window.innerHeight, window.devicePixelRatio);
let paused = false;

function applyViewport() {
  viewport = computeViewportLayout(window.innerWidth, window.innerHeight, window.devicePixelRatio);
  canvas.style.width = `${viewport.cssWidth}px`;
  canvas.style.height = `${viewport.cssHeight}px`;
  canvas.width = viewport.pixelWidth;
  canvas.height = viewport.pixelHeight;
}

const storage = createStorageManager();
const initialProfile = storage.loadProfile();
const haptics = createHapticsEngine({
  initialMuted: initialProfile.muted,
});
const audio = createSoundEngine({
  initialMuted: initialProfile.muted,
  onMuteChange: (muted) => {
    haptics.setMuted(muted);
    storage.updateProfile({ muted });
  },
});

const feedTapRecognizer = createFeedTapRecognizer();
const detailPointerGate = createDetailPointerGate();

function syncCanvasGestureMode(sceneName) {
  canvas.style.touchAction = getTouchActionForScene(sceneName);
  feedTapRecognizer.reset();
  detailPointerGate.reset();
}

const sceneManager = new SceneManager({
  audio,
  haptics,
  onSceneChange: syncCanvasGestureMode,
});

const feedScene = createFeedScene({
  switchScene: (name, params) => sceneManager.switchTo(name, params),
  audio,
  haptics,
  storage,
});

const detailScene = createDetailScene({
  switchScene: (name, params) => sceneManager.switchTo(name, params),
  audio,
  haptics,
  storage,
});

sceneManager.register('feed', feedScene);
sceneManager.register('detail', detailScene);

// Support optional URL query ?scene=detail for direct debugging, defaulting to Feed scene
const initialScene = new URLSearchParams(window.location.search).get('scene') === 'detail'
  ? 'detail'
  : 'feed';

applyViewport();
sceneManager.switchTo(initialScene);

// Immediate first-frame render so screen is ready without flash
ctx.setTransform(viewport.scaleX, 0, 0, viewport.scaleY, 0, 0);
sceneManager.render(ctx, viewport);

window.addEventListener('resize', applyViewport);

function getPointFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  return clientToLogical(e.clientX, e.clientY, rect);
}

canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  const point = getPointFromEvent(e);
  if (shouldInterceptPointerForScene(sceneManager.activeName)) {
    if (!detailPointerGate.onPointerDown(e)) return;
    e.preventDefault();
    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic pointer events without active pointerId
      }
    }
    sceneManager.dispatchPointer('down', point, e);
    return;
  }
  feedTapRecognizer.onPointerDown(e, point);
});

canvas.addEventListener('pointermove', (e) => {
  if (shouldInterceptPointerForScene(sceneManager.activeName)) {
    if (!detailPointerGate.onPointerMove(e)) return;
    e.preventDefault();
    sceneManager.dispatchPointer('move', getPointFromEvent(e), e);
    return;
  }
  feedTapRecognizer.onPointerMove(e);
});

canvas.addEventListener('pointerup', (e) => {
  audio.unlock();
  const point = getPointFromEvent(e);
  if (shouldInterceptPointerForScene(sceneManager.activeName)) {
    if (!detailPointerGate.onPointerUp(e)) return;
    e.preventDefault();
    sceneManager.dispatchPointer('up', point, e);
    return;
  }
  const tapPoint = feedTapRecognizer.onPointerUp(e, point);
  if (tapPoint) {
    sceneManager.dispatchPointer('down', tapPoint, e);
  }
});

canvas.addEventListener('pointercancel', (e) => {
  if (shouldInterceptPointerForScene(sceneManager.activeName)) {
    if (!detailPointerGate.onPointerCancel(e)) return;
    e.preventDefault();
    sceneManager.dispatchPointer('cancel', getPointFromEvent(e), e);
    return;
  }
  feedTapRecognizer.onPointerCancel(e);
});

canvas.addEventListener('touchstart', () => {
  audio.unlock();
}, { passive: true });

window.addEventListener('keydown', (e) => {
  audio.unlock();
  sceneManager.dispatchKeyDown(e);
});

let lastTimestamp = performance.now();

function handleVisibilityChange(forceHidden = null) {
  const isHidden = forceHidden !== null ? Boolean(forceHidden) : Boolean(document.hidden);
  paused = isHidden;
  if (isHidden) {
    feedTapRecognizer.reset();
    detailPointerGate.reset();
  }
  audio.setSuspended(isHidden);
  haptics.setSuspended(isHidden);
  sceneManager.dispatchVisibilityChange(isHidden);
  if (!isHidden) {
    lastTimestamp = performance.now();
  }
}

document.addEventListener('visibilitychange', () => handleVisibilityChange());
window.addEventListener('pagehide', () => handleVisibilityChange(true));
window.addEventListener('pageshow', () => handleVisibilityChange(false));

// Expose lightweight read-only/debug inspection handle for automated browser tests
window.__BACKPACK_GAME__ = {
  getActiveScene: () => sceneManager.activeName,
  getSnapshot: () =>
    sceneManager.activeScene && typeof sceneManager.activeScene.getStateSnapshot === 'function'
      ? sceneManager.activeScene.getStateSnapshot()
      : null,
  switchScene: (name, params) => sceneManager.switchTo(name, params),
  isPaused: () => paused,
  setVisibilityHidden: (hidden) => handleVisibilityChange(hidden),
  isMuted: () => audio.isMuted(),
  toggleMute: () => audio.toggleMute(),
  isAudioUnlocked: () => audio.isUnlocked(),
  isHapticsSupported: () => haptics.isSupported(),
  getLastHapticPattern: () => haptics.getLastPattern(),
  triggerHaptic: (type) => haptics.trigger(type),
  haptics,
  getProfile: () => storage.loadProfile(),
  clearSave: () => storage.clearRun(),
  getArtCacheStats: () => spriteCache.getStats(),
};

function loop(now) {
  if (!paused) {
    const dt = Math.min(0.05, Math.max(0, (now - lastTimestamp) / 1000));
    lastTimestamp = now;
    sceneManager.update(dt);
  } else {
    lastTimestamp = now;
  }

  ctx.setTransform(viewport.scaleX, 0, 0, viewport.scaleY, 0, 0);
  sceneManager.render(ctx, viewport);

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
