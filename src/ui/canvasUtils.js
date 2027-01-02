import { THEME } from './artAssets.js';
import { spriteCache } from './spriteCache.js';

export const FONT_FAMILY =
  '"PingFang SC", "Noto Sans CJK SC", "WenQuanYi Micro Hei", "Microsoft YaHei", system-ui, sans-serif';

export function font(size, weight = '600') {
  return `${weight} ${size}px ${FONT_FAMILY}`;
}

export function roundRectPath(ctx, x, y, w, h, r = 10) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function fillRoundRect(ctx, x, y, w, h, r, fillStyle, strokeStyle = null, lineWidth = 1.5) {
  roundRectPath(ctx, x, y, w, h, r);
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function pointInRect(x, y, rect) {
  if (!rect) return false;
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

// Restrained antique bronze corner clasp (replaces garish bright yellow dots)
export function drawCornerClasps(ctx, x, y, w, h, len = 9, color = 'rgba(197, 155, 73, 0.48)') {
  const inset = 4;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Top-left
  ctx.beginPath();
  ctx.moveTo(x + inset, y + inset + len);
  ctx.lineTo(x + inset, y + inset);
  ctx.lineTo(x + inset + len, y + inset);
  // Top-right
  ctx.moveTo(x + w - inset - len, y + inset);
  ctx.lineTo(x + w - inset, y + inset);
  ctx.lineTo(x + w - inset, y + inset + len);
  // Bottom-left
  ctx.moveTo(x + inset, y + h - inset - len);
  ctx.lineTo(x + inset, y + h - inset);
  ctx.lineTo(x + inset + len, y + h - inset);
  // Bottom-right
  ctx.moveTo(x + w - inset - len, y + h - inset);
  ctx.lineTo(x + w - inset, y + h - inset);
  ctx.lineTo(x + w - inset, y + h - inset - len);
  ctx.stroke();
  ctx.restore();
}

// Preserved export for backwards compatibility (restrained antique bronze stud)
export function drawRivet(ctx, cx, cy, r = 2.0) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.beginPath();
  ctx.arc(cx + 0.5, cy + 0.7, r, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  grad.addColorStop(0, '#9E7B4F');
  grad.addColorStop(0.6, '#5B4A34');
  grad.addColorStop(1, '#2D2318');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Core stage frame ONLY (Backpack stages & Main Modals): low-saturation antique bronze + subtle inner etch + clasps
export function drawBronzeFrame(ctx, x, y, w, h, radius = 14, options = {}) {
  const {
    fill = 'rgba(13, 17, 26, 0.94)',
    surface = null,
    border = THEME.bronzeFrame,
    borderDark = THEME.bronzeFrameDark,
    lineWidth = 1.6,
    rivets = false,
    clasps = true,
    topHighlight = true,
  } = options;

  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();

  if (surface) {
    const tex = spriteCache.getSurfaceTexture(surface, w, h);
    if (tex) {
      ctx.save();
      roundRectPath(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(2, radius - 1));
      ctx.clip();
      ctx.drawImage(tex, x + 1, y + 1, w - 2, h - 2);
      ctx.restore();
    }
  }

  // Subtle top gilded sheen
  if (topHighlight) {
    ctx.save();
    roundRectPath(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(2, radius - 1));
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 240, 210, 0.08)';
    ctx.fillRect(x + 2, y + 1, w - 4, 1);
    ctx.restore();
  }

  // Outer low-saturation antique bronze border
  const strokeGrad = ctx.createLinearGradient(x, y, x, y + h);
  strokeGrad.addColorStop(0, border);
  strokeGrad.addColorStop(0.5, borderDark);
  strokeGrad.addColorStop(1, border);
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.strokeStyle = strokeGrad;
  ctx.lineWidth = lineWidth;
  ctx.stroke();

  // Inner double-etched antique gold hairline
  if (w >= 48 && h >= 40) {
    roundRectPath(ctx, x + 3, y + 3, w - 6, h - 6, Math.max(2, radius - 2.5));
    ctx.strokeStyle = THEME.bronzeEtch;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  // Subtle corner clasps instead of garish yellow dots
  if ((clasps || rivets) && w >= 60 && h >= 48) {
    drawCornerClasps(ctx, x, y, w, h, Math.min(10, Math.floor(Math.min(w, h) * 0.14)));
  }
  ctx.restore();
}

// Secondary Panel Surface: deep translucent obsidian glass / dark slate (NO bright bronze borders, NO rivets!)
export function drawObsidianPanel(ctx, x, y, w, h, radius = 12, options = {}) {
  const {
    fill = THEME.obsidianPanel,
    surface = null,
    border = THEME.obsidianBorder,
    topHighlight = THEME.obsidianTopHighlight,
    lineWidth = 1,
    innerShadow = true,
  } = options;

  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();

  if (surface) {
    const tex = spriteCache.getSurfaceTexture(surface, w, h);
    if (tex) {
      ctx.save();
      roundRectPath(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(2, radius - 1));
      ctx.clip();
      ctx.drawImage(tex, x + 1, y + 1, w - 2, h - 2);
      ctx.restore();
    }
  }

  // Soft recessed inner shadow & 1px warm top rim highlight
  ctx.save();
  roundRectPath(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(2, radius - 1));
  ctx.clip();
  if (innerShadow) {
    const topSh = ctx.createLinearGradient(0, y, 0, y + 12);
    topSh.addColorStop(0, 'rgba(0, 0, 0, 0.28)');
    topSh.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topSh;
    ctx.fillRect(x, y, w, 12);
  }
  if (topHighlight) {
    ctx.fillStyle = topHighlight;
    ctx.fillRect(x + 2, y + 1, w - 4, 1);
  }
  ctx.restore();

  if (border) {
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.strokeStyle = border;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawStitchedLeatherCell(ctx, x, y, w, h, radius = 8) {
  ctx.save();
  const tex = spriteCache.getSurfaceTexture('leather_cell', w, h);
  if (tex) {
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
    ctx.drawImage(tex, x, y, w, h);
  } else {
    fillRoundRect(ctx, x, y, w, h, radius, THEME.leatherCell);
    ctx.strokeStyle = THEME.leatherStitch;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    roundRectPath(ctx, x + 3.5, y + 3.5, w - 7, h - 7, Math.max(2, radius - 3));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  // Subtle recessed leather edge
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.strokeStyle = 'rgba(197, 155, 73, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function drawObsidianBackground(ctx, w, h, time = 0) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, THEME.bgTop);
  bg.addColorStop(0.5, THEME.bgMid);
  bg.addColorStop(1, THEME.bgBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Restrained warm torchlight ambient halos on upper flanks
  const flicker = 0.88 + 0.12 * Math.sin(time * 3.4);
  const leftTorch = ctx.createRadialGradient(20, 150, 8, 20, 150, 165);
  leftTorch.addColorStop(0, `rgba(217, 119, 6, ${0.09 * flicker})`);
  leftTorch.addColorStop(0.55, `rgba(146, 64, 14, ${0.03 * flicker})`);
  leftTorch.addColorStop(1, 'rgba(10, 14, 23, 0)');
  ctx.fillStyle = leftTorch;
  ctx.fillRect(0, 0, w, 340);

  const rightTorch = ctx.createRadialGradient(w - 20, 150, 8, w - 20, 150, 165);
  rightTorch.addColorStop(0, `rgba(194, 65, 12, ${0.08 * flicker})`);
  rightTorch.addColorStop(0.55, `rgba(124, 45, 18, ${0.03 * flicker})`);
  rightTorch.addColorStop(1, 'rgba(10, 14, 23, 0)');
  ctx.fillStyle = rightTorch;
  ctx.fillRect(0, 0, w, 340);

  // Deep obsidian vignette
  const vig = ctx.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.28, w / 2, h * 0.48, Math.max(w, h) * 0.72);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(3, 5, 10, 0.58)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

export function drawAmbientEmbers(ctx, x, y, w, h, time = 0, count = 10) {
  ctx.save();
  roundRectPath(ctx, x + 2, y + 2, w - 4, h - 4, 12);
  ctx.clip();
  for (let i = 0; i < count; i += 1) {
    const seed = i * 1.6180339;
    const speed = 10 + (i % 4) * 5;
    const progress = ((time * speed + i * 29) % (h + 16)) / (h + 16);
    const ex = x + ((seed * 137) % w) + Math.sin(time * 1.8 + i) * 6;
    const ey = y + h + 6 - progress * (h + 16);
    const alpha = Math.sin(progress * Math.PI) * 0.46;
    const r = 1.0 + (i % 3) * 0.5;
    ctx.fillStyle = i % 3 === 0 ? `rgba(255, 231, 184, ${alpha})` : `rgba(251, 146, 60, ${alpha})`;
    ctx.beginPath();
    ctx.arc(ex, ey, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================
// Pure Canvas Vector Icons (100% replaces system Emojis!)
// ============================================================

export function drawVectorLock(ctx, cx, cy, size = 14, options = {}) {
  const {
    stroke = 'rgba(148, 163, 184, 0.16)',
    fill = null,
    lineWidth = 1.4,
  } = options;
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Shackle arch
  ctx.beginPath();
  ctx.arc(0, -s * 0.28, s * 0.44, Math.PI, 0, false);
  ctx.lineTo(s * 0.44, s * 0.04);
  ctx.moveTo(-s * 0.44, -s * 0.28);
  ctx.lineTo(-s * 0.44, s * 0.04);
  ctx.stroke();

  // Padlock body
  roundRectPath(ctx, -s * 0.68, s * 0.02, s * 1.36, s * 0.96, 2.2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.stroke();

  // Keyhole notch
  ctx.beginPath();
  ctx.arc(0, s * 0.42, s * 0.13, 0, Math.PI * 2);
  ctx.moveTo(0, s * 0.52);
  ctx.lineTo(0, s * 0.72);
  ctx.stroke();
  ctx.restore();
}

export function drawVectorSpeaker(ctx, cx, cy, size = 16, muted = false, color = '#CBD5E1') {
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Speaker cone
  ctx.beginPath();
  ctx.moveTo(-s * 0.72, -s * 0.28);
  ctx.lineTo(-s * 0.34, -s * 0.28);
  ctx.lineTo(s * 0.06, -s * 0.66);
  ctx.lineTo(s * 0.06, s * 0.66);
  ctx.lineTo(-s * 0.34, s * 0.28);
  ctx.lineTo(-s * 0.72, s * 0.28);
  ctx.closePath();
  ctx.fill();

  if (muted) {
    ctx.strokeStyle = '#94A3B8';
    ctx.beginPath();
    ctx.moveTo(s * 0.28, -s * 0.32);
    ctx.lineTo(s * 0.82, s * 0.32);
    ctx.moveTo(s * 0.82, -s * 0.32);
    ctx.lineTo(s * 0.28, s * 0.32);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(s * 0.14, 0, s * 0.36, -0.7, 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s * 0.14, 0, s * 0.66, -0.75, 0.75);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawVectorBackArrow(ctx, cx, cy, size = 15, color = '#CBD5E1') {
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(s * 0.55, 0);
  ctx.lineTo(-s * 0.55, 0);
  ctx.moveTo(-s * 0.05, -s * 0.5);
  ctx.lineTo(-s * 0.58, 0);
  ctx.lineTo(-s * 0.05, s * 0.5);
  ctx.stroke();
  ctx.restore();
}

export function drawVectorRefresh(ctx, cx, cy, size = 15, color = '#CBD5E1') {
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.68, -Math.PI * 0.82, Math.PI * 0.68, false);
  ctx.stroke();
  // Arrowhead at top-left
  const ax = Math.cos(-Math.PI * 0.82) * s * 0.68;
  const ay = Math.sin(-Math.PI * 0.82) * s * 0.68;
  ctx.beginPath();
  ctx.moveTo(ax - s * 0.06, ay - s * 0.34);
  ctx.lineTo(ax, ay + s * 0.08);
  ctx.lineTo(ax + s * 0.36, ay + s * 0.02);
  ctx.stroke();
  ctx.restore();
}

export function drawVectorHeart(ctx, cx, cy, size = 13) {
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy + s * 0.08);
  const grad = ctx.createLinearGradient(0, -s, 0, s);
  grad.addColorStop(0, '#F87171');
  grad.addColorStop(0.45, '#DC2626');
  grad.addColorStop(1, '#7F1D1D');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#450A0A';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.85);
  ctx.bezierCurveTo(-s * 1.15, s * 0.15, -s * 1.05, -s * 0.92, 0, -s * 0.35);
  ctx.bezierCurveTo(s * 1.05, -s * 0.92, s * 1.15, s * 0.15, 0, s * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Specular glint
  ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.beginPath();
  ctx.ellipse(-s * 0.36, -s * 0.28, s * 0.2, s * 0.12, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawVectorCoin(ctx, cx, cy, size = 13) {
  const r = size * 0.48;
  ctx.save();
  ctx.translate(cx, cy);
  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  grad.addColorStop(0, '#FEF9C3');
  grad.addColorStop(0.45, '#E5B85B');
  grad.addColorStop(1, '#92400E');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Inner rim & diamond glint
  ctx.strokeStyle = 'rgba(254, 249, 195, 0.65)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#78350F';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.36);
  ctx.lineTo(r * 0.28, 0);
  ctx.lineTo(0, r * 0.36);
  ctx.lineTo(-r * 0.28, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawVectorCrossedSwords(ctx, cx, cy, size = 15, color = '#93C5FD') {
  const s = size * 0.48;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  // Sword 1
  ctx.beginPath();
  ctx.moveTo(-s * 0.85, s * 0.85);
  ctx.lineTo(s * 0.85, -s * 0.85);
  ctx.moveTo(-s * 0.52, s * 0.12);
  ctx.lineTo(-s * 0.12, s * 0.52);
  // Sword 2
  ctx.moveTo(s * 0.85, s * 0.85);
  ctx.lineTo(-s * 0.85, -s * 0.85);
  ctx.moveTo(s * 0.52, s * 0.12);
  ctx.lineTo(s * 0.12, s * 0.52);
  ctx.stroke();
  ctx.restore();
}

export function drawVectorShield(ctx, cx, cy, size = 11, color = '#7DD3FC') {
  const s = size * 0.48;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.85, -s * 0.65);
  ctx.lineTo(s * 0.75, s * 0.25);
  ctx.lineTo(0, s);
  ctx.lineTo(-s * 0.75, s * 0.25);
  ctx.lineTo(-s * 0.85, -s * 0.65);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawVectorSkull(ctx, cx, cy, size = 11, color = '#4ADE80') {
  const s = size * 0.48;
  ctx.save();
  ctx.translate(cx, cy);
  // Venom droplet / bio icon
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.bezierCurveTo(s * 0.9, -s * 0.05, s * 0.85, s * 0.95, 0, s * 0.95);
  ctx.bezierCurveTo(-s * 0.85, s * 0.95, -s * 0.9, -s * 0.05, 0, -s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(-s * 0.24, s * 0.18, s * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawVectorFlame(ctx, cx, cy, size = 11, color = '#F87171') {
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.bezierCurveTo(s * 0.85, -s * 0.1, s * 0.8, s * 0.9, 0, s * 0.9);
  ctx.bezierCurveTo(-s * 0.8, s * 0.9, -s * 0.85, -s * 0.1, 0, -s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.2);
  ctx.bezierCurveTo(s * 0.35, s * 0.2, s * 0.35, s * 0.72, 0, s * 0.72);
  ctx.bezierCurveTo(-s * 0.35, s * 0.72, -s * 0.35, s * 0.2, 0, -s * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawVectorCrown(ctx, cx, cy, size = 20, color = '#F4C860') {
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-s * 0.85, s * 0.55);
  ctx.lineTo(-s * 0.95, -s * 0.35);
  ctx.lineTo(-s * 0.38, s * 0.08);
  ctx.lineTo(0, -s * 0.68);
  ctx.lineTo(s * 0.38, s * 0.08);
  ctx.lineTo(s * 0.95, -s * 0.35);
  ctx.lineTo(s * 0.85, s * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.arc(0, -s * 0.72, s * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Dot-matrix shape indicator for Shop Cards (replaces clunky "2×2" text)
export function drawShapeMiniGrid(ctx, x, y, cols, rows, cellPx = 5, options = {}) {
  const {
    gap = 1.8,
    fill = 'rgba(226, 232, 240, 0.78)',
    border = 'rgba(15, 23, 42, 0.6)',
  } = options;
  ctx.save();
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const dx = x + c * (cellPx + gap);
      const dy = y + r * (cellPx + gap);
      fillRoundRect(ctx, dx, dy, cellPx, cellPx, 1.3, fill, border, 0.6);
    }
  }
  ctx.restore();
}

export function drawButton(ctx, rect, label, options = {}) {
  const {
    bg = THEME.ironPanel,
    bgEnd = THEME.ironPanelDark,
    border = 'rgba(148, 163, 184, 0.22)',
    textColor = '#F8FAFC',
    fontSize = 15,
    radius = 12,
    disabled = false,
    subLabel = null,
    glow = null,
    bevelColor = null,
    bevelHeight = 3,
    topHighlight = 'rgba(255, 240, 210, 0.14)',
    textShadow = true,
    innerBorder = null,
    shimmerTime = null,
    leftIcon = null,
  } = options;

  ctx.save();
  if (disabled) {
    ctx.globalAlpha = 0.42;
  }
  if (glow && !disabled) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 14;
  }

  const effectiveBevel = Math.max(0, Math.min(4, bevelHeight));
  const resolvedBevel =
    bevelColor ||
    (bg === THEME.emeraldForgeTop || bg === '#10B981' || bg === '#166534'
      ? THEME.emeraldForgeBevel
      : bg === THEME.moltenTop || bg === '#f59e0b'
      ? THEME.moltenBevel
      : bg === '#7f1d1d' || bg === '#991b1b'
      ? '#450A0A'
      : THEME.ironBevel);

  // Solid 3D bottom shadow bevel
  if (effectiveBevel > 0) {
    fillRoundRect(ctx, rect.x, rect.y + effectiveBevel, rect.w, rect.h - effectiveBevel, radius, resolvedBevel);
  }
  ctx.shadowBlur = 0;

  // Main button face
  const faceH = Math.max(12, rect.h - effectiveBevel);
  let fill = bg;
  if (bgEnd) {
    const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + faceH);
    grad.addColorStop(0, bg);
    grad.addColorStop(1, bgEnd);
    fill = grad;
  }
  fillRoundRect(ctx, rect.x, rect.y, rect.w, faceH, radius, fill, border, 1.25);

  // Crisp 1px top highlight rim + optional forged inner frame + metallic shimmer sweep
  ctx.save();
  roundRectPath(ctx, rect.x + 1, rect.y + 1, rect.w - 2, faceH - 2, Math.max(2, radius - 1));
  ctx.clip();
  if (topHighlight && rect.w > 16) {
    ctx.fillStyle = topHighlight;
    ctx.fillRect(rect.x + 2, rect.y + 1, rect.w - 4, 1.4);
  }
  if (shimmerTime !== null && !disabled) {
    const cycle = (shimmerTime * 0.52) % 2.6;
    if (cycle < 1.1) {
      const p = cycle / 1.1;
      const sx = rect.x - 40 + p * (rect.w + 80);
      const sheen = ctx.createLinearGradient(sx - 28, rect.y, sx + 28, rect.y + faceH);
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
      sheen.addColorStop(0.5, 'rgba(255, 248, 220, 0.24)');
      sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(rect.x, rect.y, rect.w, faceH);
    }
  }
  ctx.restore();

  if (innerBorder && rect.w >= 48 && faceH >= 28) {
    roundRectPath(ctx, rect.x + 3.5, rect.y + 3.5, rect.w - 7, faceH - 7, Math.max(2, radius - 3));
    ctx.strokeStyle = innerBorder;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  if (label) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const iconShift = leftIcon ? 11 : 0;
    const textMaxW = Math.max(12, rect.w - 14 - (leftIcon ? 24 : 0));
    const centerY = rect.y + faceH / 2;
    const labelY = subLabel ? centerY - 9 : centerY + 0.5;
    if (textShadow) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 1;
    }
    ctx.fillStyle = textColor;
    if (subLabel) {
      const fitted = drawFittedText(ctx, label, rect.x + rect.w / 2 + iconShift, labelY, textMaxW, fontSize, 10, '800');
      if (leftIcon === 'crossed_swords') {
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.font = font(fitted.fontSize, '800');
        const tw = ctx.measureText(fitted.text).width;
        drawVectorCrossedSwords(ctx, rect.x + rect.w / 2 + iconShift - tw / 2 - 14, labelY, 15, THEME.goldBright);
      }
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = 'rgba(255, 245, 230, 0.88)';
      drawFittedText(
        ctx,
        subLabel,
        rect.x + rect.w / 2,
        centerY + 11,
        Math.max(12, rect.w - 14),
        Math.max(10, fontSize - 5),
        9,
        '500'
      );
    } else {
      const fitted = drawFittedText(ctx, label, rect.x + rect.w / 2 + iconShift, labelY, textMaxW, fontSize, 9, '800');
      if (leftIcon === 'crossed_swords') {
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.font = font(fitted.fontSize, '800');
        const tw = ctx.measureText(fitted.text).width;
        drawVectorCrossedSwords(ctx, rect.x + rect.w / 2 + iconShift - tw / 2 - 14, labelY, 15, THEME.goldBright);
      }
    }
  }
  ctx.restore();
}

export function drawBar(
  ctx,
  x,
  y,
  w,
  h,
  ratio,
  fillColor,
  bgColor = 'rgba(10, 14, 23, 0.92)',
  radius = 5,
  options = {}
) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const { trailRatio = null, trailColor = '#FEF08A' } = options;
  // Forged-iron recessed bar track with restrained dark bronze outline
  fillRoundRect(ctx, x, y, w, h, radius, bgColor, 'rgba(148, 126, 94, 0.34)', 1);
  const fillH = Math.max(2, h - 2);
  if (trailRatio !== null) {
    const clampedTrail = Math.max(clamped, Math.min(1, trailRatio));
    if (clampedTrail > clamped + 0.004) {
      const trailW = Math.max(4, (w - 2) * clampedTrail);
      fillRoundRect(ctx, x + 1, y + 1, trailW, fillH, Math.max(2, radius - 1), trailColor);
    }
  }
  if (clamped > 0) {
    const fillW = Math.max(4, (w - 2) * clamped);
    fillRoundRect(ctx, x + 1, y + 1, fillW, fillH, Math.max(2, radius - 1), fillColor);
    if (fillH >= 6) {
      ctx.save();
      roundRectPath(ctx, x + 1, y + 1, fillW, fillH, Math.max(2, radius - 1));
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(x + 1, y + 1, fillW, Math.max(2, Math.floor(fillH * 0.32)));
      ctx.restore();
    }
  }
}

// Helper to build a razor-tapered crescent sword-qi polygon (needle-sharp tips, full belly)
function traceTaperedCrescent(ctx, radius, startA, endA, maxThickness, steps = 22) {
  const outerPts = [];
  const innerPts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const a = startA + (endA - startA) * t;
    // Smooth sine-bell taper -> 0 at both ends (needle sharp), peak slightly toward leading edge
    const taper = Math.pow(Math.sin(t * Math.PI), 1.25);
    const skew = 0.72 + 0.48 * Math.sin(Math.pow(t, 0.78) * Math.PI);
    const thick = maxThickness * taper * skew;
    const rOut = radius + thick * 0.22;
    const rIn = Math.max(4, radius - thick * 0.92);
    outerPts.push([Math.cos(a) * rOut, Math.sin(a) * rOut]);
    innerPts.push([Math.cos(a) * rIn, Math.sin(a) * rIn]);
  }
  ctx.beginPath();
  ctx.moveTo(outerPts[0][0], outerPts[0][1]);
  for (let i = 1; i < outerPts.length; i += 1) {
    ctx.lineTo(outerPts[i][0], outerPts[i][1]);
  }
  for (let i = innerPts.length - 1; i >= 0; i -= 1) {
    ctx.lineTo(innerPts[i][0], innerPts[i][1]);
  }
  ctx.closePath();
}

// Cinematic tapered crescent sword-qi slash (Additive Glow: outer crimson/gold bloom + mid gold arc + white-hot core)
export function drawCrescentSlash(ctx, x, y, radius, angle, progress, options = {}) {
  const {
    outerColor = '#EF4444',
    midColor = '#FACC15',
    coreColor = '#FFFFFF',
    thickness = 18,
    alpha = 1,
    flip = 1,
    sweep = 1.95,
  } = options;
  const p = Math.max(0, Math.min(1, progress));
  const easeOut = 1 - Math.pow(1 - p, 2.2);
  const sweepSpan = sweep * (0.72 + easeOut * 0.42);
  const leadA = -sweepSpan * 0.52 + easeOut * 0.28;
  const tailA = leadA + sweepSpan;
  const fade = Math.max(0, alpha * (1 - p * 0.76));
  const curRadius = radius * (0.88 + easeOut * 0.18);
  const curThick = thickness * (1.08 - p * 0.32);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip < 0) ctx.scale(1, -1);
  ctx.globalCompositeOperation = 'lighter';

  // Layer 1: Wide additive outer crimson/molten bloom crescent
  ctx.globalAlpha = fade * 0.78;
  ctx.shadowColor = outerColor;
  ctx.shadowBlur = 22;
  traceTaperedCrescent(ctx, curRadius, leadA, tailA, curThick * 1.42, 22);
  const outerGrad = ctx.createLinearGradient(
    Math.cos(leadA) * curRadius,
    Math.sin(leadA) * curRadius,
    Math.cos(tailA) * curRadius,
    Math.sin(tailA) * curRadius
  );
  outerGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
  outerGrad.addColorStop(0.28, outerColor);
  outerGrad.addColorStop(0.72, midColor);
  outerGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = outerGrad;
  ctx.fill();

  // Layer 2: Crisp bright golden blade crescent
  ctx.globalAlpha = fade * 0.94;
  ctx.shadowColor = midColor;
  ctx.shadowBlur = 12;
  traceTaperedCrescent(ctx, curRadius, leadA + 0.08, tailA - 0.06, curThick * 0.88, 20);
  const midGrad = ctx.createLinearGradient(
    Math.cos(leadA) * curRadius,
    Math.sin(leadA) * curRadius,
    Math.cos(tailA) * curRadius,
    Math.sin(tailA) * curRadius
  );
  midGrad.addColorStop(0, 'rgba(250, 204, 21, 0.05)');
  midGrad.addColorStop(0.35, midColor);
  midGrad.addColorStop(0.75, '#FEF08A');
  midGrad.addColorStop(1, 'rgba(255, 255, 255, 0.15)');
  ctx.fillStyle = midGrad;
  ctx.fill();

  // Layer 3: Pure white-hot inner razor core
  ctx.globalAlpha = fade;
  ctx.shadowColor = '#FFFFFF';
  ctx.shadowBlur = 8;
  traceTaperedCrescent(ctx, curRadius + curThick * 0.04, leadA + 0.18, tailA - 0.14, curThick * 0.36, 18);
  ctx.fillStyle = coreColor;
  ctx.fill();

  // Subtle trailing outer energy filament
  ctx.globalAlpha = fade * 0.55;
  ctx.shadowBlur = 6;
  traceTaperedCrescent(ctx, curRadius * 1.12, leadA + 0.22, tailA - 0.24, Math.max(2.2, curThick * 0.16), 14);
  ctx.fillStyle = midColor;
  ctx.fill();

  ctx.restore();
}

// Multi-pointed radial impact starburst + anime/RPG velocity lines (Additive Glow)
export function drawImpactStarburst(ctx, x, y, radius, progress, options = {}) {
  const {
    outerColor = '#F97316',
    midColor = '#FEF08A',
    coreColor = '#FFFFFF',
    spikes = 10,
    rotation = 0,
    alpha = 1,
    speedLines = 8,
  } = options;
  const p = Math.max(0, Math.min(1, progress));
  const expand = 0.45 + 0.75 * (1 - Math.pow(1 - p, 2.5));
  const fade = Math.max(0, alpha * (1 - Math.pow(p, 1.45)));
  const rMain = radius * expand;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation + p * 0.22);
  ctx.globalCompositeOperation = 'lighter';

  // Radial flash halo
  ctx.globalAlpha = fade * 0.75;
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, rMain * 0.9);
  halo.addColorStop(0, coreColor);
  halo.addColorStop(0.32, midColor);
  halo.addColorStop(0.7, outerColor);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, rMain * 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Sharp alternating starburst spikes
  ctx.globalAlpha = fade * 0.95;
  ctx.shadowColor = outerColor;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  const totalPts = spikes * 2;
  for (let i = 0; i < totalPts; i += 1) {
    const a = (Math.PI * 2 * i) / totalPts;
    const isOuter = i % 2 === 0;
    const isMajor = i % 4 === 0;
    const r = isOuter ? rMain * (isMajor ? 1.15 : 0.78) : rMain * 0.16;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = midColor;
  ctx.fill();

  // Inner white-hot star core
  ctx.globalAlpha = fade;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  for (let i = 0; i < totalPts; i += 1) {
    const a = (Math.PI * 2 * i) / totalPts;
    const r = i % 2 === 0 ? rMain * 0.52 : rMain * 0.09;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = coreColor;
  ctx.fill();

  // Radial anime speed lines shooting outward
  ctx.globalAlpha = fade * 0.85;
  ctx.strokeStyle = coreColor;
  ctx.lineCap = 'round';
  for (let i = 0; i < speedLines; i += 1) {
    const a = (Math.PI * 2 * i) / speedLines + 0.31;
    const innerR = rMain * (0.48 + (i % 3) * 0.12);
    const outerR = rMain * (1.12 + (i % 2) * 0.28);
    ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
    ctx.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
    ctx.stroke();
  }

  ctx.restore();
}

// Rotating dark-gold / ice-cyan geometric rune aura ring with outer engraved dashes & orbiting motes
export function drawRuneAuraRing(ctx, cx, cy, radius, time = 0, options = {}) {
  const {
    primary = '#F4C860',
    secondary = '#FEF08A',
    glowColor = 'rgba(244, 200, 96, 0.55)',
    alpha = 0.85,
    speed = 1.0,
    tiltY = 1.0,
    motes = 4,
  } = options;
  const pulse = 0.84 + 0.16 * Math.sin(time * 4.6);

  ctx.save();
  ctx.translate(cx, cy);
  if (tiltY !== 1) ctx.scale(1, tiltY);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha * pulse;

  // Soft ambient aura halo
  const halo = ctx.createRadialGradient(0, 0, radius * 0.35, 0, 0, radius * 1.18);
  halo.addColorStop(0, 'rgba(0, 0, 0, 0)');
  halo.addColorStop(0.7, glowColor);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.18, 0, Math.PI * 2);
  ctx.fill();

  // Outer rotating dashed rune engraving ring
  ctx.save();
  ctx.rotate(time * 0.85 * speed);
  ctx.strokeStyle = primary;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([7, 5, 2, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Orbiting glowing light motes
  ctx.fillStyle = secondary;
  ctx.shadowColor = primary;
  ctx.shadowBlur = 8;
  for (let i = 0; i < motes; i += 1) {
    const a = (Math.PI * 2 * i) / motes;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * radius, Math.sin(a) * radius, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Counter-rotating inner geometric rune diamond/octagon
  ctx.save();
  ctx.rotate(-time * 0.65 * speed);
  ctx.strokeStyle = secondary;
  ctx.globalAlpha = alpha * 0.55;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  const sides = 6;
  for (let i = 0; i <= sides; i += 1) {
    const a = (Math.PI * 2 * i) / sides;
    const px = Math.cos(a) * radius * 0.78;
    const py = Math.sin(a) * radius * 0.78;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

// Ice-cyan hexagonal energy shield wave for Detail combat block & shield triggers
export function drawHexShieldWave(ctx, cx, cy, radius, progress, options = {}) {
  const {
    primary = '#38BDF8',
    core = '#E0F2FE',
    alpha = 1,
  } = options;
  const p = Math.max(0, Math.min(1, progress));
  const expand = 0.72 + 0.48 * (1 - Math.pow(1 - p, 2));
  const fade = Math.max(0, alpha * (1 - p * 0.88));
  const r = radius * expand;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalCompositeOperation = 'lighter';

  // Curved frontal energy shield dome
  ctx.globalAlpha = fade * 0.85;
  ctx.shadowColor = primary;
  ctx.shadowBlur = 14;
  ctx.strokeStyle = core;
  ctx.lineWidth = 3.2 * (1 - p * 0.45);
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI * 0.46, Math.PI * 0.46, false);
  ctx.stroke();

  // Translucent cyan fill glow
  const shieldGrad = ctx.createRadialGradient(r * 0.35, 0, 2, 0, 0, r);
  shieldGrad.addColorStop(0, `rgba(224, 242, 254, ${0.42 * fade})`);
  shieldGrad.addColorStop(0.6, `rgba(56, 189, 248, ${0.24 * fade})`);
  shieldGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');
  ctx.fillStyle = shieldGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
  ctx.closePath();
  ctx.fill();

  // Honeycomb hexagon lattice facets along the barrier
  ctx.globalAlpha = fade * 0.8;
  ctx.strokeStyle = primary;
  ctx.lineWidth = 1.2;
  const hexR = Math.max(5, r * 0.24);
  const centers = [
    [r * 0.55, 0],
    [r * 0.42, -hexR * 1.45],
    [r * 0.42, hexR * 1.45],
  ];
  for (const [hx, hy] of centers) {
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      const px = hx + Math.cos(a) * hexR;
      const py = hy + Math.sin(a) * hexR;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  ctx.restore();
}

// Cinematic peripheral vignette focus + glowing gold-crimson/crimson edge impact frame
export function drawScreenEdgeFlash(ctx, w, h, intensity, options = {}) {
  const {
    edgeColor = 'rgba(220, 38, 38, 1)',
    midColor = 'rgba(249, 115, 22, 1)',
    vignetteDark = 0.42,
    borderWidth = 14,
  } = options;
  const f = Math.max(0, Math.min(1, intensity));
  if (f <= 0.005) return;

  ctx.save();
  // 1. Momentary peripheral dark vignette focus to pull eyes to the impact center
  if (vignetteDark > 0) {
    const darkVig = ctx.createRadialGradient(w / 2, h * 0.52, w * 0.2, w / 2, h * 0.52, h * 0.66);
    darkVig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    darkVig.addColorStop(0.68, `rgba(4, 6, 12, ${vignetteDark * f * 0.55})`);
    darkVig.addColorStop(1, `rgba(4, 6, 12, ${vignetteDark * f})`);
    ctx.fillStyle = darkVig;
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Additive gold-crimson impact halo around all four screen edges
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = f * 0.72;
  const edgeVig = ctx.createRadialGradient(w / 2, h * 0.5, w * 0.28, w / 2, h * 0.5, h * 0.62);
  edgeVig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  edgeVig.addColorStop(0.72, midColor.replace(/[\d.]+\)$/, `${0.26 * f})`));
  edgeVig.addColorStop(1, edgeColor.replace(/[\d.]+\)$/, `${0.82 * f})`));
  ctx.fillStyle = edgeVig;
  ctx.fillRect(0, 0, w, h);

  // Crisp glowing screen-frame rim flash
  ctx.globalAlpha = f * 0.65;
  ctx.strokeStyle = midColor;
  ctx.lineWidth = borderWidth * f;
  ctx.strokeRect(0, 0, w, h);
  ctx.restore();
}

// Rotating dark-crimson / molten arcane rune circle beneath Boss on dungeon floor
export function drawBossMagicCircle(ctx, cx, cy, rx, ry, time = 0, options = {}) {
  const {
    primary = 'rgba(239, 68, 68, 0.48)',
    secondary = 'rgba(251, 146, 60, 0.34)',
    alpha = 1,
  } = options;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / Math.max(1, rx));
  ctx.globalAlpha = alpha;

  const pulse = 0.85 + 0.15 * Math.sin(time * 3.5);

  // Outer molten halo
  const halo = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx * 1.15);
  halo.addColorStop(0, 'rgba(220, 38, 38, 0.26)');
  halo.addColorStop(0.65, 'rgba(153, 27, 27, 0.12)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, rx * 1.15, 0, Math.PI * 2);
  ctx.fill();

  // Rotating outer rune ring
  ctx.save();
  ctx.rotate(time * 0.45);
  ctx.strokeStyle = primary;
  ctx.lineWidth = 2.2;
  ctx.setLineDash([12, 7]);
  ctx.beginPath();
  ctx.arc(0, 0, rx * 0.96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 6 rune ticks around outer circle
  ctx.fillStyle = secondary;
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI * 2 * i) / 6;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rx * 0.84, Math.sin(a) * rx * 0.84, 2.8 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Counter-rotating inner sigil ring & hexagram
  ctx.save();
  ctx.rotate(-time * 0.35);
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, rx * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < 3; i += 1) {
    const a = (Math.PI * 2 * i) / 3;
    const x = Math.cos(a) * rx * 0.68;
    const y = Math.sin(a) * rx * 0.68;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function drawFittedText(
  ctx,
  text,
  x,
  y,
  maxWidth,
  baseSize = 13,
  minSize = 9,
  weight = '700',
  options = null
) {
  const str = String(text);
  let size = baseSize;
  ctx.font = font(size, weight);
  while (size > minSize && ctx.measureText(str).width > maxWidth) {
    size -= 1;
    ctx.font = font(size, weight);
  }
  let output = str;
  if (ctx.measureText(output).width > maxWidth) {
    while (output.length > 1 && ctx.measureText(output + '…').width > maxWidth) {
      output = output.slice(0, -1);
    }
    output = output.length < str.length ? `${output}…` : output;
  }
  if (options && options.strokeStyle) {
    ctx.save();
    ctx.strokeStyle = options.strokeStyle;
    ctx.lineWidth = options.lineWidth ?? 2.5;
    ctx.lineJoin = options.lineJoin ?? 'round';
    ctx.strokeText(output, x, y);
    ctx.restore();
  }
  ctx.fillText(output, x, y);
  return { text: output, fontSize: size };
}

const NO_LINE_START_CHARS = new Set(['%', ')', '）', '、', '，', '。', '！', '？', '·', '/', ':', '：']);
const NUMERIC_TOKEN_CONT_RE = /[0-9.%Gs]/;
const NUMERIC_TOKEN_CHAR_RE = /[0-9.+-]/;

export function wrapTextLines(ctx, text, maxWidth, maxLines = 3) {
  const paragraphs = String(text).split(/\r?\n/);
  const lines = [];

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx += 1) {
    if (lines.length >= maxLines) break;
    const chars = Array.from(paragraphs[pIdx]);
    if (chars.length === 0) continue;
    let line = '';
    let i = 0;

    while (i < chars.length) {
      const ch = chars[i];
      const testLine = line + ch;
      if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
        if (lines.length >= maxLines - 1) {
          const rest = line + chars.slice(i).join('');
          let clipped = rest;
          while (ctx.measureText(clipped + '…').width > maxWidth && clipped.length > 1) {
            clipped = clipped.slice(0, -1);
          }
          lines.push(clipped === rest ? clipped : `${clipped}…`);
          return lines;
        }

        const isNumericBreak =
          NUMERIC_TOKEN_CONT_RE.test(ch) && NUMERIC_TOKEN_CHAR_RE.test(line[line.length - 1]);
        if (isNumericBreak || (NO_LINE_START_CHARS.has(ch) && line.length > 2)) {
          let splitAt = line.length;
          if (NUMERIC_TOKEN_CHAR_RE.test(line[splitAt - 1])) {
            while (splitAt > 0 && NUMERIC_TOKEN_CHAR_RE.test(line[splitAt - 1])) {
              splitAt -= 1;
            }
          } else if (NO_LINE_START_CHARS.has(ch)) {
            splitAt = line.length - 1;
          }
          if (splitAt > 0 && splitAt < line.length) {
            const carried = line.slice(splitAt);
            const pushed = line.slice(0, splitAt).trimEnd();
            if (pushed.length > 0) {
              lines.push(pushed);
              line = carried + ch;
              i += 1;
              continue;
            }
          }
        }

        lines.push(line.trimEnd());
        line = ch === ' ' ? '' : ch;
      } else {
        line = testLine;
      }
      i += 1;
    }

    if (line) {
      lines.push(line);
    }
  }
  return lines;
}

export function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const lines = wrapTextLines(ctx, text, maxWidth, maxLines);
  for (let idx = 0; idx < lines.length; idx += 1) {
    ctx.fillText(lines[idx], x, y + idx * lineHeight);
  }
  return lines;
}
