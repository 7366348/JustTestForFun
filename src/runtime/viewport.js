export const LOGICAL_WIDTH = 390;
export const LOGICAL_HEIGHT = 844;

/**
 * Computes responsive portrait canvas dimensions and safe-area insets.
 * Keeps a crisp 390x844 logical coordinate space scaled cleanly to fit
 * both mobile portrait screens and desktop preview windows.
 */
export function computeViewportLayout(windowWidth, windowHeight, dpr = 1) {
  const safeDpr = Math.min(3, Math.max(1, dpr || 1));
  const aspect = LOGICAL_WIDTH / LOGICAL_HEIGHT;

  let cssWidth = windowWidth;
  let cssHeight = windowHeight;

  if (windowWidth / Math.max(1, windowHeight) > aspect) {
    cssHeight = windowHeight;
    cssWidth = Math.round(cssHeight * aspect);
  } else {
    cssWidth = windowWidth;
    cssHeight = Math.round(cssWidth / aspect);
  }

  // Safe area margins in logical coordinates (top notch + bottom home indicator)
  const safeTop = 24;
  const safeBottom = 24;
  // Extra Feed safe-zone awareness (Douyin Feed right-edge icons & bottom caption bar)
  const feedSafeRight = 18;
  const feedSafeBottom = 32;

  return {
    logicalWidth: LOGICAL_WIDTH,
    logicalHeight: LOGICAL_HEIGHT,
    cssWidth,
    cssHeight,
    pixelWidth: Math.round(cssWidth * safeDpr),
    pixelHeight: Math.round(cssHeight * safeDpr),
    scaleX: (cssWidth * safeDpr) / LOGICAL_WIDTH,
    scaleY: (cssHeight * safeDpr) / LOGICAL_HEIGHT,
    dpr: safeDpr,
    safeArea: {
      top: safeTop,
      bottom: safeBottom,
      left: 14,
      right: 14,
      feedRight: feedSafeRight,
      feedBottom: feedSafeBottom,
    },
  };
}

export function clientToLogical(clientX, clientY, canvasRect) {
  const rx = (clientX - canvasRect.left) / Math.max(1, canvasRect.width);
  const ry = (clientY - canvasRect.top) / Math.max(1, canvasRect.height);
  return {
    x: rx * LOGICAL_WIDTH,
    y: ry * LOGICAL_HEIGHT,
  };
}
