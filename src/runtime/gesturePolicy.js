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
  const activePointers = new Set();
  let multiTouchActive = false;

  function isNonPrimaryButton(rawEvent) {
    return Boolean(rawEvent && typeof rawEvent.button === 'number' && rawEvent.button > 0);
  }

  function reset() {
    pending = null;
    activePointers.clear();
    multiTouchActive = false;
  }

  function onPointerDown(rawEvent, logicalPoint) {
    if (isNonPrimaryButton(rawEvent)) return;
    const pointerId = rawEvent?.pointerId ?? 0;
    activePointers.add(pointerId);
    if (activePointers.size > 1 || multiTouchActive) {
      multiTouchActive = true;
      pending = null;
      return;
    }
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
    if (multiTouchActive || !pending) return;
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
    if (isNonPrimaryButton(rawEvent)) return null;
    const pointerId = rawEvent?.pointerId ?? 0;
    activePointers.delete(pointerId);
    if (multiTouchActive) {
      pending = null;
      if (activePointers.size === 0) {
        multiTouchActive = false;
      }
      return null;
    }
    if (!pending) return null;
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
    const pointerId = rawEvent?.pointerId ?? 0;
    activePointers.delete(pointerId);
    if (pending && pointerId === pending.pointerId) {
      pending = null;
    }
    if (activePointers.size === 0) {
      multiTouchActive = false;
    }
  }

  return {
    reset,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    hasPendingTap: () => Boolean(!multiTouchActive && pending && !pending.canceled),
  };
}

/**
 * Filters non-primary mouse buttons and isolates a single active pointerId
 * in the Detail scene so secondary fingers or right-clicks cannot hijack or
 * corrupt an in-progress drag or button interaction.
 */
export function createDetailPointerGate() {
  let activePointerId = null;

  function isNonPrimaryButton(rawEvent) {
    return Boolean(rawEvent && typeof rawEvent.button === 'number' && rawEvent.button !== 0);
  }

  function reset() {
    activePointerId = null;
  }

  function onPointerDown(rawEvent) {
    if (isNonPrimaryButton(rawEvent)) return false;
    const pointerId = rawEvent?.pointerId ?? 0;
    if (activePointerId !== null && pointerId !== activePointerId) {
      return false;
    }
    activePointerId = pointerId;
    return true;
  }

  function onPointerMove(rawEvent) {
    const pointerId = rawEvent?.pointerId ?? 0;
    if (activePointerId !== null && pointerId !== activePointerId) {
      return false;
    }
    return true;
  }

  function onPointerUp(rawEvent) {
    if (isNonPrimaryButton(rawEvent)) return false;
    const pointerId = rawEvent?.pointerId ?? 0;
    if (activePointerId !== null && pointerId !== activePointerId) {
      return false;
    }
    activePointerId = null;
    return true;
  }

  function onPointerCancel(rawEvent) {
    const pointerId = rawEvent?.pointerId ?? 0;
    if (activePointerId !== null && pointerId !== activePointerId) {
      return false;
    }
    activePointerId = null;
    return true;
  }

  return {
    reset,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    getActivePointerId: () => activePointerId,
  };
}
