import { computeViewportLayout, clientToLogical } from './runtime/viewport.js';
import { SceneManager } from './runtime/sceneManager.js';
import { createFeedScene } from '../scenes/feed.js';
import { createDetailScene } from '../scenes/detail.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

let viewport = computeViewportLayout(window.innerWidth, window.innerHeight, window.devicePixelRatio);

function applyViewport() {
  viewport = computeViewportLayout(window.innerWidth, window.innerHeight, window.devicePixelRatio);
  canvas.style.width = `${viewport.cssWidth}px`;
  canvas.style.height = `${viewport.cssHeight}px`;
  canvas.width = viewport.pixelWidth;
  canvas.height = viewport.pixelHeight;
}

const sceneManager = new SceneManager();

const feedScene = createFeedScene({
  switchScene: (name, params) => sceneManager.switchTo(name, params),
});

const detailScene = createDetailScene({
  switchScene: (name, params) => sceneManager.switchTo(name, params),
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
  e.preventDefault();
  if (canvas.setPointerCapture) {
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events without active pointerId
    }
  }
  sceneManager.dispatchPointer('down', getPointFromEvent(e), e);
});

canvas.addEventListener('pointermove', (e) => {
  e.preventDefault();
  sceneManager.dispatchPointer('move', getPointFromEvent(e), e);
});

canvas.addEventListener('pointerup', (e) => {
  e.preventDefault();
  sceneManager.dispatchPointer('up', getPointFromEvent(e), e);
});

canvas.addEventListener('pointercancel', (e) => {
  e.preventDefault();
  sceneManager.dispatchPointer('cancel', getPointFromEvent(e), e);
});

window.addEventListener('keydown', (e) => {
  sceneManager.dispatchKeyDown(e);
});

// Expose lightweight read-only inspection handle for automated browser tests
window.__BACKPACK_GAME__ = {
  getActiveScene: () => sceneManager.activeName,
  getSnapshot: () =>
    sceneManager.activeScene && typeof sceneManager.activeScene.getStateSnapshot === 'function'
      ? sceneManager.activeScene.getStateSnapshot()
      : null,
  switchScene: (name, params) => sceneManager.switchTo(name, params),
};

let lastTimestamp = performance.now();
function loop(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastTimestamp) / 1000));
  lastTimestamp = now;

  sceneManager.update(dt);
  ctx.setTransform(viewport.scaleX, 0, 0, viewport.scaleY, 0, 0);
  sceneManager.render(ctx, viewport);

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
