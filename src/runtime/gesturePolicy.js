export const FEED_TAP_VERTICAL_THRESHOLD = 12;
export const FEED_TAP_DISTANCE_THRESHOLD = 16;

/**
 * Returns the CSS touch-action value for a given scene.
 * - Feed scene allows native vertical scrolling ('pan-y') so Douyin Feed swipes stay smooth.
 * - Detail scene locks touch gestures ('none') for 5x5 backpack drag-and-drop.
 */
export function getTouchActionForScene(sceneName) {
  return sceneName === 'detail' ? 'none' : 'pan-y';
}

export function shouldInterceptPointerForScene(sceneName) {
  return sceneName === 'detail';
}

/**
 * Recognizes clean single-taps on the Feed canvas without blocking vertical swipes.
 * If vertical movement exceeds verticalThreshold (or total travel exceeds distanceThreshold)
 * or pointercancel fires (e.g. browser takes over for native scroll), the tap is suppressed.
 */
export function createFeedTapRecognizer({
  verticalThreshold = FEED_TAP_VERTICAL_THRESHOLD,
  distanceThreshold = FEED_TAP_DISTANCE_THRESHOLD,
} = {}) {
  let pending = null;

  function reset() {
    pending = null;
  }

  function onPointerDown(rawEvent, logicalPoint) {
    const pointerId = rawEvent?.pointerId ?? 0;
    const clientX = Number.isFinite(rawEvent?.clientX) ? rawEvent.clientX : logicalPoint.x;
    const clientY = Number.isFinite(rawEvent?.clientY) ? rawEvent.clientY : logicalPoint.y;
    pending = {
      pointerId,
      startX: clientX,
      startY: clientY,
      logicalPoint,
      canceled: false,
    };
  }

  function onPointerMove(rawEvent) {
    if (!pending) return;
    const pointerId = rawEvent?.pointerId ?? 0;
    if (pointerId !== pending.pointerId) return;
    const clientX = Number.isFinite(rawEvent?.clientX) ? rawEvent.clientX : pending.startX;
    const clientY = Number.isFinite(rawEvent?.clientY) ? rawEvent.clientY : pending.startY;
    const dx = clientX - pending.startX;
    const dy = clientY - pending.startY;
    if (Math.abs(dy) > verticalThreshold || Math.hypot(dx, dy) > distanceThreshold) {
      pending.canceled = true;
    }
  }

  function onPointerUp(rawEvent, logicalPoint) {
    if (!pending) return null;
    const pointerId = rawEvent?.pointerId ?? 0;
    if (pointerId !== pending.pointerId) return null;
    const current = pending;
    pending = null;
    if (current.canceled) return null;
    const clientX = Number.isFinite(rawEvent?.clientX) ? rawEvent.clientX : logicalPoint.x;
    const clientY = Number.isFinite(rawEvent?.clientY) ? rawEvent.clientY : logicalPoint.y;
    const dx = clientX - current.startX;
    const dy = clientY - current.startY;
    if (Math.abs(dy) > verticalThreshold || Math.hypot(dx, dy) > distanceThreshold) {
      return null;
    }
    return logicalPoint || current.logicalPoint;
  }

  function onPointerCancel(rawEvent) {
    if (!pending) return;
    const pointerId = rawEvent?.pointerId ?? 0;
    if (pointerId === pending.pointerId) {
      pending = null;
    }
  }

  return {
    reset,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    hasPendingTap: () => Boolean(pending && !pending.canceled),
  };
}
