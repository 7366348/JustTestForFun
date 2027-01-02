import { getItemDef } from '../core/items.js';
import {
  drawBossMagicCircle,
  drawRuneAuraRing,
  fillRoundRect,
  font,
  roundRectPath,
} from './canvasUtils.js';
import {
  THEME,
  getEnemySvg,
  getHeroSvg,
  getItemSvg,
  getRelicSvg,
  normalizeItemArtId,
} from './artAssets.js';
import { spriteCache } from './spriteCache.js';

const TIER_STYLES = {
  1: {
    border: '#52607A',
    bgTop: THEME.tileObsidianTop,
    bgBot: THEME.tileObsidianBot,
    topGlow: 'rgba(148, 163, 184, 0.11)',
    star: '#CBD5E1',
    bevel: 'rgba(255, 255, 255, 0.08)',
  },
  2: {
    border: 'rgba(56, 189, 248, 0.68)',
    bgTop: THEME.tileObsidianTop,
    bgBot: THEME.tileObsidianBot,
    topGlow: 'rgba(56, 189, 248, 0.2)',
    star: '#7DD3FC',
    bevel: 'rgba(125, 211, 252, 0.22)',
  },
  3: {
    border: 'rgba(229, 184, 91, 0.84)',
    bgTop: THEME.tileObsidianTop,
    bgBot: THEME.tileObsidianBot,
    topGlow: 'rgba(229, 184, 91, 0.24)',
    star: '#FDE68A',
    bevel: 'rgba(253, 230, 138, 0.28)',
  },
};

export function drawItemIcon(ctx, itemId, cx, cy, size, options = {}) {
  const { angle = 0, scaleX = 1, scaleY = 1, maxWidth = null, maxHeight = null } = options;
  const canonical = normalizeItemArtId(itemId);
  const svg = getItemSvg(canonical);
  const sprite = svg ? spriteCache.getSvgSprite(`item:${canonical}`, svg) : null;

  if (sprite) {
    ctx.save();
    ctx.translate(cx, cy);
    if (angle) ctx.rotate(angle);
    if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
    const natW = sprite.width || sprite.naturalWidth || 128;
    const natH = sprite.height || sprite.naturalHeight || 128;
    const aspect = natW / Math.max(1, natH);
    const base = size * 1.06;
    let drawW = base;
    let drawH = base;
    if (natW > natH) {
      drawW = base * Math.min(1.5, aspect);
      drawH = drawW / aspect;
    } else if (natH > natW) {
      drawH = base * Math.min(1.5, 1 / aspect);
      drawW = drawH * aspect;
    }
    if (maxWidth != null || maxHeight != null) {
      const capW = maxWidth != null ? Math.max(1, maxWidth) : Infinity;
      const capH = maxHeight != null ? Math.max(1, maxHeight) : Infinity;
      const fit = Math.min(1, capW / Math.max(1, drawW), capH / Math.max(1, drawH));
      drawW *= fit;
      drawH *= fit;
    }
    ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
    return;
  }

  const s = size * 0.42;
  ctx.save();
  ctx.translate(cx, cy);
  if (angle) ctx.rotate(angle);
  if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (itemId) {
    case 'short_sword': {
      ctx.rotate(-Math.PI / 4);
      // Blade
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.15);
      ctx.lineTo(s * 0.28, -s * 0.55);
      ctx.lineTo(s * 0.22, s * 0.35);
      ctx.lineTo(-s * 0.22, s * 0.35);
      ctx.lineTo(-s * 0.28, -s * 0.55);
      ctx.closePath();
      ctx.fill();
      // Center ridge
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.95);
      ctx.lineTo(0, s * 0.25);
      ctx.stroke();
      // Guard & hilt
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-s * 0.55, s * 0.32, s * 1.1, s * 0.22);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-s * 0.14, s * 0.52, s * 0.28, s * 0.48);
      break;
    }
    case 'greatsword': {
      // Heavy broad vertical blade
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.3);
      ctx.lineTo(s * 0.42, -s * 0.75);
      ctx.lineTo(s * 0.34, s * 0.45);
      ctx.lineTo(-s * 0.34, s * 0.45);
      ctx.lineTo(-s * 0.42, -s * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Fuller
      ctx.strokeStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.95);
      ctx.lineTo(0, s * 0.3);
      ctx.stroke();
      // Heavy crossguard
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-s * 0.78, s * 0.42, s * 1.56, s * 0.25);
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(-s * 0.18, s * 0.67, s * 0.36, s * 0.52);
      break;
    }
    case 'poison_dagger': {
      ctx.rotate(-Math.PI / 5);
      ctx.fillStyle = '#86efac';
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.2);
      ctx.quadraticCurveTo(s * 0.38, -s * 0.2, s * 0.18, s * 0.35);
      ctx.lineTo(-s * 0.18, s * 0.35);
      ctx.quadraticCurveTo(-s * 0.12, -s * 0.35, 0, -s * 1.2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Venom drops
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(s * 0.45, -s * 0.4, s * 0.16, 0, Math.PI * 2);
      ctx.arc(-s * 0.4, -s * 0.75, s * 0.13, 0, Math.PI * 2);
      ctx.fill();
      // Hilt
      ctx.fillStyle = '#14532d';
      ctx.fillRect(-s * 0.4, s * 0.32, s * 0.8, s * 0.18);
      ctx.fillRect(-s * 0.12, s * 0.5, s * 0.24, s * 0.45);
      break;
    }
    case 'wooden_shield': {
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 1.05, s * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Wood planks
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, -s * 0.7);
      ctx.lineTo(-s * 0.4, s * 0.7);
      ctx.moveTo(s * 0.4, -s * 0.7);
      ctx.lineTo(s * 0.4, s * 0.7);
      ctx.stroke();
      // Center boss
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.24, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'tower_shield': {
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, -s * 0.95);
      ctx.lineTo(s * 0.85, -s * 0.95);
      ctx.lineTo(s * 0.85, s * 0.25);
      ctx.lineTo(0, s * 1.1);
      ctx.lineTo(-s * 0.85, s * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Cross emblem
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.65);
      ctx.lineTo(0, s * 0.75);
      ctx.moveTo(-s * 0.52, -s * 0.12);
      ctx.lineTo(s * 0.52, -s * 0.12);
      ctx.stroke();
      break;
    }
    case 'thornmail': {
      // Cuirass
      ctx.fillStyle = '#6b21a8';
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.75, -s * 0.75);
      ctx.lineTo(-s * 0.3, -s * 0.95);
      ctx.lineTo(0, -s * 0.65);
      ctx.lineTo(s * 0.3, -s * 0.95);
      ctx.lineTo(s * 0.75, -s * 0.75);
      ctx.lineTo(s * 0.62, s * 0.85);
      ctx.lineTo(-s * 0.62, s * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Spikes
      ctx.fillStyle = '#f0abfc';
      const spikes = [
        [-0.85, -0.35],
        [-0.8, 0.25],
        [0.85, -0.35],
        [0.8, 0.25],
        [0, -0.1],
      ];
      for (const [sx, sy] of spikes) {
        ctx.beginPath();
        ctx.arc(sx * s, sy * s, s * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'whetstone': {
      // Glowing golden whetstone block + spark
      ctx.rotate(-0.22);
      ctx.fillStyle = '#ca8a04';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-s * 0.95, -s * 0.5, s * 1.9, s * 1.0, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, -s * 0.85);
      ctx.lineTo(-s * 0.35, -s * 0.5);
      ctx.lineTo(0, -s * 0.35);
      ctx.lineTo(-s * 0.35, -s * 0.2);
      ctx.lineTo(-s * 0.5, s * 0.15);
      ctx.lineTo(-s * 0.65, -s * 0.2);
      ctx.lineTo(-s * 1.0, -s * 0.35);
      ctx.lineTo(-s * 0.65, -s * 0.5);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'hourglass': {
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.5;
      // Top & bottom caps
      ctx.beginPath();
      ctx.moveTo(-s * 0.72, -s * 0.95);
      ctx.lineTo(s * 0.72, -s * 0.95);
      ctx.moveTo(-s * 0.72, s * 0.95);
      ctx.lineTo(s * 0.72, s * 0.95);
      ctx.stroke();
      // Glass bulbs
      ctx.fillStyle = 'rgba(34, 211, 238, 0.32)';
      ctx.beginPath();
      ctx.moveTo(-s * 0.6, -s * 0.9);
      ctx.lineTo(s * 0.6, -s * 0.9);
      ctx.lineTo(s * 0.12, 0);
      ctx.lineTo(s * 0.6, s * 0.9);
      ctx.lineTo(-s * 0.6, s * 0.9);
      ctx.lineTo(-s * 0.12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Sand
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-s * 0.36, s * 0.85);
      ctx.lineTo(s * 0.36, s * 0.85);
      ctx.lineTo(0, s * 0.22);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'money_pouch': {
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, s * 0.2, s * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Pouch neck
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(-s * 0.42, -s * 0.85);
      ctx.lineTo(s * 0.42, -s * 0.85);
      ctx.lineTo(s * 0.22, -s * 0.42);
      ctx.lineTo(-s * 0.22, -s * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Embossed gold coin crest (no ¥)
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(0, s * 0.02);
      ctx.lineTo(s * 0.22, s * 0.24);
      ctx.lineTo(0, s * 0.46);
      ctx.lineTo(-s * 0.22, s * 0.24);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default:
      break;
  }

  ctx.restore();
}

export function computeTileVisualMetrics(
  rect,
  tier = 1,
  synergyCount = 0,
  itemId = null,
  rotated = false,
  showName = true
) {
  const minDim = Math.min(rect.w, rect.h);
  const maxDim = Math.max(rect.w, rect.h);
  const aspect = rect.w / Math.max(1, rect.h);
  const isHorizontal = aspect > 1.2;
  const isVertical = aspect < 0.84;
  const isWide = rect.w >= 100;
  const isNarrow = rect.w <= 60;

  let iconAngle = 0;
  let uniformScale = 1;

  if (itemId === 'greatsword') {
    if (isHorizontal) {
      iconAngle = -Math.PI / 2;
    } else if (isVertical) {
      uniformScale = 1.32;
    }
  } else if (itemId === 'poison_dagger') {
    if (isHorizontal) {
      iconAngle = -Math.PI / 2;
    }
  } else if (itemId === 'wooden_shield') {
    if (isVertical) {
      iconAngle = Math.PI / 2;
    }
  }

  const iconScaleX = uniformScale;
  const iconScaleY = uniformScale;

  let iconSize = minDim * (showName ? 0.72 : 0.82);
  if (rect.w >= 100 && rect.h >= 100) {
    // 2x2 tiles (Tower Shield, Thornmail): commanding icon presence
    iconSize = minDim * (showName ? 0.74 : 0.8);
  } else if (isVertical && maxDim / Math.max(1, minDim) >= 1.8) {
    // Elongated vertical 1x2 / 1x3 tiles have generous vertical room
    iconSize = minDim * (showName ? 0.76 : 0.82);
  } else if (isHorizontal && maxDim / Math.max(1, minDim) >= 1.8) {
    // Elongated horizontal 2x1 / 3x1 tiles preserve crisp clearance above bottom name
    iconSize = minDim * (showName ? 0.72 : 0.82);
  }

  const iconCx = rect.x + rect.w / 2;
  const iconCy = showName
    ? rect.y + rect.h * (rect.h <= 60 ? 0.47 : 0.46)
    : rect.y + rect.h * 0.5;

  // Top-left tier stars: compact on narrow 54px tiles so ★★★ never touches +N badge
  const starSize = isWide ? 11 : isNarrow && tier >= 3 ? 7 : isNarrow ? 9 : 10;
  const starX = rect.x + (isWide ? 6 : isNarrow && tier >= 3 ? 3 : 4);
  const starY = rect.y + (isWide ? 5 : 4);
  const starEstimatedW = tier * (starSize * 0.96);

  // Top-right synergy badge
  const badgeW = isWide ? 24 : isNarrow ? 18 : 19;
  const badgeH = isWide ? 15 : 12;
  const badgeFont = isWide ? 9 : 8;
  const badgeX = rect.x + rect.w - badgeW - (isWide ? 5 : isNarrow ? 2 : 3);
  const badgeY = rect.y + (isWide ? 4 : 3);

  const nameSize = isWide ? 12 : Math.min(11, Math.max(9, Math.floor(rect.w / 5.2)));

  return {
    iconCx,
    iconCy,
    iconSize,
    iconAngle,
    iconScaleX,
    iconScaleY,
    starSize,
    starX,
    starY,
    starEstimatedW,
    badge: synergyCount > 0 ? { x: badgeX, y: badgeY, w: badgeW, h: badgeH, fontSize: badgeFont } : null,
    nameSize,
    rotated: Boolean(rotated),
  };
}

export function getMergeHighlightPillRect(rect) {
  const pillW = Math.min(Math.max(0, rect.w - 4), 50);
  const pillH = 14;
  const x = rect.x + (rect.w - pillW) / 2;
  const preferredY = rect.y + rect.h - 29;
  const minY = rect.y + 2;
  const maxY = Math.max(minY, rect.y + rect.h - pillH - 2);
  const y = Math.max(minY, Math.min(maxY, preferredY));
  return { x, y, w: pillW, h: pillH };
}

export function drawPlacedItemTile(ctx, rect, itemId, tier = 1, options = {}) {
  const {
    cdProgress = 0,
    flashAlpha = 0,
    selected = false,
    buffed = false,
    synergyCount = 0,
    mergeHighlight = 0,
    rotated = false,
    ghostTag = null,
    recycleHover = false,
    opacity = 1,
    showName = true,
    time = 0,
  } = options;

  const def = getItemDef(itemId);
  const style = TIER_STYLES[tier] || TIER_STYLES[1];
  const metrics = computeTileVisualMetrics(rect, tier, synergyCount, itemId, rotated, showName);

  ctx.save();
  ctx.globalAlpha = opacity;

  const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  grad.addColorStop(0, recycleHover ? '#3B1116' : style.bgTop);
  grad.addColorStop(1, recycleHover ? '#1F080B' : style.bgBot);

  if (recycleHover) {
    ctx.shadowColor = 'rgba(239, 68, 68, 0.85)';
    ctx.shadowBlur = 14;
  } else if (mergeHighlight > 0) {
    ctx.shadowColor = THEME.gold;
    ctx.shadowBlur = 10 + mergeHighlight * 10;
  } else if (buffed) {
    ctx.shadowColor = 'rgba(229, 184, 91, 0.55)';
    ctx.shadowBlur = 8;
  } else if (selected) {
    ctx.shadowColor = 'rgba(103, 232, 249, 0.65)';
    ctx.shadowBlur = 10;
  } else if (tier >= 3) {
    ctx.shadowColor = 'rgba(229, 184, 91, 0.35)';
    ctx.shadowBlur = 6;
  }

  const borderColor = recycleHover
    ? '#F87171'
    : mergeHighlight > 0
    ? THEME.goldBright
    : selected
    ? '#E0F2FE'
    : style.border;
  const borderWidth = recycleHover ? 2.4 : mergeHighlight > 0 ? 2.4 : selected ? 2.0 : tier >= 2 ? 1.5 : 1.15;

  fillRoundRect(
    ctx,
    rect.x + 2,
    rect.y + 2,
    rect.w - 4,
    rect.h - 4,
    9,
    grad,
    borderColor,
    borderWidth
  );
  ctx.shadowBlur = 0;

  // Deep obsidian inner shadow + restrained top radial quality mist (no saturated color wash!)
  ctx.save();
  roundRectPath(ctx, rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6, 8);
  ctx.clip();

  const topMist = ctx.createRadialGradient(
    rect.x + rect.w / 2,
    rect.y + 4,
    2,
    rect.x + rect.w / 2,
    rect.y + rect.h * 0.42,
    Math.max(rect.w, rect.h) * 0.72
  );
  topMist.addColorStop(0, style.topGlow);
  topMist.addColorStop(1, 'rgba(17, 21, 31, 0)');
  ctx.fillStyle = topMist;
  ctx.fillRect(rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6);

  // Subtle recessed bottom inner shadow
  const botShadow = ctx.createLinearGradient(0, rect.y + rect.h - 14, 0, rect.y + rect.h);
  botShadow.addColorStop(0, 'rgba(0, 0, 0, 0)');
  botShadow.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  ctx.fillStyle = botShadow;
  ctx.fillRect(rect.x + 3, rect.y + rect.h - 14, rect.w - 6, 12);

  // Crisp 1px top inner highlight
  ctx.fillStyle = style.bevel;
  ctx.fillRect(rect.x + 3, rect.y + 3, rect.w - 6, 1.2);

  // Tier 2/3 & mergeable diagonal metallic shimmer sweep (Additive Glow)
  if (tier >= 2 || mergeHighlight > 0) {
    const cycleLen = tier >= 3 || mergeHighlight > 0 ? 2.4 : 3.0;
    const phaseOffset = ((rect.x + rect.y) * 0.004) % cycleLen;
    const cycle = ((time * 0.72 + phaseOffset) % cycleLen);
    if (cycle < 0.95) {
      const p = cycle / 0.95;
      const diagSpan = rect.w + rect.h + 44;
      const offset = -22 + p * diagSpan;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sx1 = rect.x + offset - rect.h * 0.65;
      const sy1 = rect.y;
      const sx2 = sx1 + 26;
      const sy2 = rect.y + rect.h;
      const sheen = ctx.createLinearGradient(sx1, sy1, sx2, sy2);
      const peakAlpha = mergeHighlight > 0 ? 0.34 : tier >= 3 ? 0.28 : 0.18;
      const tint = mergeHighlight > 0 || tier >= 3 ? '254, 240, 138' : '125, 211, 252';
      sheen.addColorStop(0, `rgba(${tint}, 0)`);
      sheen.addColorStop(0.42, `rgba(${tint}, ${peakAlpha * 0.45})`);
      sheen.addColorStop(0.52, `rgba(255, 255, 255, ${peakAlpha})`);
      sheen.addColorStop(0.65, `rgba(${tint}, ${peakAlpha * 0.4})`);
      sheen.addColorStop(1, `rgba(${tint}, 0)`);
      ctx.fillStyle = sheen;
      ctx.fillRect(rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6);
      ctx.restore();
    }
  }
  ctx.restore();

  // Soft velvet pedestal ground shadow beneath icon
  const pedShadow = ctx.createRadialGradient(
    metrics.iconCx,
    metrics.iconCy + metrics.iconSize * 0.24,
    1,
    metrics.iconCx,
    metrics.iconCy + metrics.iconSize * 0.24,
    metrics.iconSize * 0.48
  );
  pedShadow.addColorStop(0, 'rgba(0, 0, 0, 0.48)');
  pedShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = pedShadow;
  ctx.beginPath();
  ctx.ellipse(
    metrics.iconCx,
    metrics.iconCy + metrics.iconSize * 0.24,
    metrics.iconSize * 0.46,
    metrics.iconSize * 0.22,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // CD progress sweep fill + crisp bottom-edge progress bar during combat
  if (cdProgress > 0) {
    const clampedCd = Math.min(1, cdProgress);
    const fillH = (rect.h - 8) * clampedCd;
    fillRoundRect(
      ctx,
      rect.x + 4,
      rect.y + rect.h - 4 - fillH,
      rect.w - 8,
      fillH,
      6,
      'rgba(255, 255, 255, 0.14)'
    );
    const barW = Math.max(4, (rect.w - 10) * clampedCd);
    fillRoundRect(
      ctx,
      rect.x + 5,
      rect.y + rect.h - 6,
      rect.w - 10,
      3,
      1.5,
      'rgba(15, 23, 42, 0.72)'
    );
    fillRoundRect(
      ctx,
      rect.x + 5,
      rect.y + rect.h - 6,
      barW,
      3,
      1.5,
      clampedCd > 0.85 ? '#fde047' : '#38bdf8'
    );
  }

  // Trigger flash (additive golden fill + crisp bright border flash)
  if (flashAlpha > 0) {
    const fa = Math.min(0.85, flashAlpha);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    fillRoundRect(
      ctx,
      rect.x + 3,
      rect.y + 3,
      rect.w - 6,
      rect.h - 6,
      8,
      `rgba(254, 240, 138, ${Math.min(0.52, fa * 0.65)})`,
      `rgba(255, 251, 235, ${Math.min(0.95, fa)})`,
      2.2
    );
    ctx.restore();
  }

  // Orientation-aware icon
  drawItemIcon(ctx, itemId, metrics.iconCx, metrics.iconCy, metrics.iconSize, {
    angle: metrics.iconAngle,
    scaleX: metrics.iconScaleX,
    scaleY: metrics.iconScaleY,
  });

  // Tier stars top-left
  ctx.font = font(metrics.starSize, '800');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.lineWidth = 2.4;
  ctx.strokeText('★'.repeat(tier), metrics.starX, metrics.starY);
  ctx.fillStyle = style.star;
  ctx.fillText('★'.repeat(tier), metrics.starX, metrics.starY);

  // Active synergy count badge top-right
  if (metrics.badge) {
    const { x: bx, y: by, w: badgeW, h: badgeH, fontSize: badgeFont } = metrics.badge;
    fillRoundRect(ctx, bx, by, badgeW, badgeH, 5, 'rgba(15, 23, 42, 0.9)', '#facc15', 1.1);
    ctx.fillStyle = '#fef08a';
    ctx.font = font(badgeFont, '800');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`✦${synergyCount}`, bx + badgeW / 2, by + badgeH / 2 + 0.5);
  }

  // Short item name bottom
  if (showName) {
    const nameY = cdProgress > 0 ? rect.y + rect.h - 7 : rect.y + rect.h - 3;
    ctx.font = font(metrics.nameSize, '700');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.lineWidth = 2.6;
    ctx.strokeText(def.name, rect.x + rect.w / 2, nameY);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(def.name, rect.x + rect.w / 2, nameY);
  }

  // Proactive 2-in-1 merge target pulse tag (strictly constrained inside tile bounds)
  if (mergeHighlight > 0) {
    const pill = getMergeHighlightPillRect(rect);
    fillRoundRect(ctx, pill.x, pill.y, pill.w, pill.h, 7, '#ca8a04', '#fef08a', 1.2);
    ctx.fillStyle = '#ffffff';
    ctx.font = font(8.8, '800');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('可升阶↑', pill.x + pill.w / 2, pill.y + pill.h / 2 + 0.5);
  }

  // Optional drag ghost status pill (e.g. recycle hover preview)
  if (ghostTag) {
    const pillW = Math.max(rect.w, 72);
    const pillH = 20;
    const px = rect.x + (rect.w - pillW) / 2;
    const py = rect.y - 24;
    fillRoundRect(ctx, px, py, pillW, pillH, 8, 'rgba(185, 28, 28, 0.96)', '#fde047', 1.4);
    ctx.fillStyle = '#fef08a';
    ctx.font = font(11, '800');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ghostTag, px + pillW / 2, py + pillH / 2 + 0.5);
  }

  ctx.restore();
}

export function drawHeroAvatar(ctx, cx, cy, radius = 28, options = {}) {
  const { shield = 0, hitFlash = 0, time = 0 } = options;
  const breathY = time ? Math.sin(time * 2.8) * 1.6 : 0;
  ctx.save();
  ctx.translate(cx, cy);

  // Soft dungeon floor ground shadow (standing figure, NO circular frame!)
  const shadowGrad = ctx.createRadialGradient(0, radius * 0.88, 2, 0, radius * 0.88, radius * 1.1);
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(0, radius * 0.88, radius * 1.05, radius * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle ambient ice-cyan shield barrier arc behind/around standing knight
  if (shield > 0) {
    const aura = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 1.32);
    aura.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    aura.addColorStop(0.65, 'rgba(6, 182, 212, 0.14)');
    aura.addColorStop(1, 'rgba(6, 182, 212, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.32, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.86, radius * 1.08, radius * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const sprite = spriteCache.getSvgSprite('hero:knight', getHeroSvg());
  if (sprite) {
    const drawSize = radius * 2.34;
    ctx.drawImage(sprite, -drawSize / 2, -drawSize * 0.54 + breathY, drawSize, drawSize);
    if (hitFlash > 0) {
      const flashGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 1.15);
      flashGrad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.75, hitFlash * 3.2)})`);
      flashGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = flashGrad;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Synchronous Canvas 2D fallback (pre-decode / Node)
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : '#1e3a8a';
    ctx.strokeStyle = hitFlash > 0 ? '#f87171' : THEME.goldMuted;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hitFlash > 0 ? '#0f172a' : '#f8fafc';
    ctx.font = font(11, '800');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('铁甲勇者', 0, 0);
  }
  ctx.restore();
}

export function drawRelicEmblem(ctx, relic, cx, cy, radius = 22) {
  ctx.save();
  ctx.translate(cx, cy);
  const svg = relic?.id ? getRelicSvg(relic.id) : null;
  const sprite = svg ? spriteCache.getSvgSprite(`relic:${relic.id}`, svg) : null;

  if (sprite) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(sprite, -radius, -radius, radius * 2, radius * 2);
    ctx.restore();
    ctx.strokeStyle = relic?.color || THEME.gold;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(13, 17, 26, 0.92)';
    ctx.strokeStyle = relic?.color || THEME.gold;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = relic?.color || THEME.gold;
    ctx.font = font(19, '800');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(relic?.glyph || '✦', 0, 1);
  }
  ctx.restore();
}

export function drawEnemyAvatar(ctx, enemy, cx, cy, radius = 34, options = {}) {
  const {
    time = 0,
    knockbackX = 0,
    knockbackY = 0,
    showMagicCircle = null,
    dissolveProgress = 0,
  } = options;

  ctx.save();
  ctx.translate(cx, cy);

  const isBoss = enemy.kind === 'boss';
  const isElite = enemy.kind === 'elite';
  const flash = enemy.hitFlash > 0;
  const shouldDrawCircle = showMagicCircle !== null ? showMagicCircle : isBoss;
  const dissolve = Math.max(0, Math.min(1, dissolveProgress));

  // Rotating crimson/molten arcane rune circle beneath Boss or cyan rune ring beneath Elite
  if (shouldDrawCircle && dissolve < 0.95) {
    drawBossMagicCircle(
      ctx,
      0,
      radius * 0.84,
      radius * (isBoss ? 1.55 : 1.2),
      radius * (isBoss ? 0.42 : 0.34),
      time,
      { alpha: Math.max(0, 1 - dissolve * 1.15) }
    );
    drawRuneAuraRing(ctx, 0, radius * 0.84, radius * (isBoss ? 1.66 : 1.28), time, {
      primary: isBoss ? '#F97316' : '#38BDF8',
      secondary: isBoss ? '#FEF08A' : '#BAE6FD',
      glowColor: isBoss ? 'rgba(239, 68, 68, 0.36)' : 'rgba(56, 189, 248, 0.32)',
      alpha: Math.max(0, 0.78 * (1 - dissolve * 1.15)),
      tiltY: 0.28,
      speed: 0.7,
      motes: 6,
    });
  } else if (isElite && dissolve < 0.95) {
    drawRuneAuraRing(ctx, 0, radius * 0.84, radius * 1.26, time, {
      primary: '#38BDF8',
      secondary: '#BAE6FD',
      glowColor: 'rgba(56, 189, 248, 0.3)',
      alpha: 0.72,
      tiltY: 0.3,
      speed: 0.85,
      motes: 4,
    });
  }

  // Ground contact shadow on dungeon floor
  if (dissolve < 0.9) {
    const shadowGrad = ctx.createRadialGradient(0, radius * 0.88, 2, 0, radius * 0.88, radius * (isBoss ? 1.48 : 1.18));
    shadowGrad.addColorStop(0, `rgba(0, 0, 0, ${0.68 * (1 - dissolve)})`);
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.88, radius * (isBoss ? 1.42 : 1.14), radius * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Apply living breathing bob + physical hit knockback recoil
  const breathBob = time && dissolve === 0 ? Math.sin(time * (isBoss ? 2.4 : 3.0)) * (isBoss ? 2.6 : 1.5) : 0;
  const breathScale = time && isBoss && dissolve === 0 ? 1 + Math.sin(time * 2.4) * 0.018 : 1;
  ctx.translate(knockbackX, knockbackY + breathBob);
  if (breathScale !== 1) ctx.scale(breathScale, breathScale);

  // Atmospheric back-aura for Boss / Enrage / Elite (no stiff border ring!)
  if (isBoss || enemy.enrageStacks > 0) {
    const pulse = 0.88 + 0.12 * Math.sin(time * 4.2);
    const aura = ctx.createRadialGradient(0, 0, radius * 0.12, 0, 0, radius * 1.75);
    aura.addColorStop(
      0,
      enemy.enrageStacks > 0
        ? `rgba(239, 68, 68, ${0.46 * pulse * (1 - dissolve)})`
        : `rgba(220, 38, 38, ${0.34 * pulse * (1 - dissolve)})`
    );
    aura.addColorStop(0.55, `rgba(153, 27, 27, ${0.15 * (1 - dissolve)})`);
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.75, 0, Math.PI * 2);
    ctx.fill();
  } else if (isElite) {
    const aura = ctx.createRadialGradient(0, 0, radius * 0.15, 0, 0, radius * 1.38);
    aura.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.38, 0, Math.PI * 2);
    ctx.fill();
  }

  const kind = enemy.kind || 'skeleton';
  const sprite = spriteCache.getSvgSprite(`enemy:${kind}`, getEnemySvg(kind));
  if (sprite) {
    const natW = sprite.width || sprite.naturalWidth || 160;
    const natH = sprite.height || sprite.naturalHeight || 160;
    const aspect = natW / Math.max(1, natH);
    const drawH = radius * (isBoss ? 2.86 : 2.32);
    const drawW = drawH * aspect;

    ctx.save();
    if (dissolve > 0) {
      ctx.globalAlpha = Math.max(0, 1 - dissolve * 1.15);
      const shatterScale = 1 + dissolve * 0.16;
      ctx.scale(shatterScale, shatterScale);
    }
    ctx.drawImage(sprite, -drawW / 2, -drawH * 0.53, drawW, drawH);

    // Pulsing molten chest fissure + roaring maw inferno + additive wing-crest rim glow for 3/4 Boss
    if (isBoss && dissolve < 0.7) {
      const corePulse = 0.52 + 0.48 * Math.sin(time * 4.5);
      const coreX = drawW * 0.035;
      const coreY = drawH * 0.21;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const coreGlow = ctx.createRadialGradient(coreX, coreY, 1, coreX, coreY, drawH * 0.23);
      coreGlow.addColorStop(0, `rgba(255, 251, 235, ${0.46 * corePulse})`);
      coreGlow.addColorStop(0.42, `rgba(249, 115, 22, ${0.38 * corePulse})`);
      coreGlow.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(coreX, coreY, drawH * 0.23, 0, Math.PI * 2);
      ctx.fill();

      // Roaring throat & eye-slit ember pulse (upper-left head)
      const mawX = -drawW * 0.22;
      const mawY = -drawH * 0.09;
      const mawGlow = ctx.createRadialGradient(mawX, mawY, 1, mawX, mawY, drawH * 0.19);
      mawGlow.addColorStop(0, `rgba(254, 240, 138, ${0.42 * corePulse})`);
      mawGlow.addColorStop(0.5, `rgba(249, 115, 22, ${0.28 * corePulse})`);
      mawGlow.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = mawGlow;
      ctx.beginPath();
      ctx.arc(mawX, mawY, drawH * 0.19, 0, Math.PI * 2);
      ctx.fill();

      // Breathing asymmetric twin-wing molten rim glow
      const wingPulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(time * 2.4 + 0.6));
      const wingHotspots = [
        { x: -drawW * 0.34, y: -drawH * 0.14, r: drawW * 0.22 },
        { x: drawW * 0.34, y: -drawH * 0.2, r: drawW * 0.2 },
      ];
      for (const wp of wingHotspots) {
        const wGlow = ctx.createRadialGradient(wp.x, wp.y, 2, wp.x, wp.y, wp.r);
        wGlow.addColorStop(0, `rgba(251, 146, 60, ${0.28 * wingPulse})`);
        wGlow.addColorStop(0.55, `rgba(220, 38, 38, ${0.16 * wingPulse})`);
        wGlow.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = wGlow;
        ctx.beginPath();
        ctx.arc(wp.x, wp.y, wp.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Pure-white hit flash silhouette burst on strike
    if (flash) {
      const intensity = Math.min(1, enemy.hitFlash * 5.2);
      ctx.save();
      if (typeof ctx.filter !== 'undefined') {
        ctx.globalAlpha = Math.min(0.92, intensity);
        ctx.filter = 'brightness(8) saturate(0)';
        ctx.drawImage(sprite, -drawW / 2, -drawH * 0.53, drawW, drawH);
        ctx.filter = 'none';
      } else {
        const flashGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 1.35);
        flashGrad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.88, intensity)})`);
        flashGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Shatter fissure crack lines during Boss dissolve
    if (dissolve > 0.02 && dissolve < 0.92) {
      const crackAlpha = Math.sin(dissolve * Math.PI);
      ctx.save();
      ctx.globalAlpha = crackAlpha;
      ctx.strokeStyle = '#FEF08A';
      ctx.shadowColor = '#F97316';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-drawW * 0.24, -drawH * 0.22);
      ctx.lineTo(-drawW * 0.04, -drawH * 0.02);
      ctx.lineTo(drawW * 0.18, -drawH * 0.2);
      ctx.moveTo(-drawW * 0.04, -drawH * 0.02);
      ctx.lineTo(-drawW * 0.16, drawH * 0.24);
      ctx.moveTo(-drawW * 0.04, -drawH * 0.02);
      ctx.lineTo(drawW * 0.2, drawH * 0.18);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
    return;
  }

  // Synchronous Canvas 2D fallback (pre-decode / Node)

  // Body silhouette
  let bodyColor = '#475569';
  let strokeColor = '#cbd5e1';
  if (enemy.kind === 'slime') {
    bodyColor = '#16a34a';
    strokeColor = '#86efac';
  } else if (enemy.kind === 'goblin') {
    bodyColor = '#65a30d';
    strokeColor = '#d9f99d';
  } else if (enemy.kind === 'beast') {
    bodyColor = '#9a3412';
    strokeColor = '#fdba74';
  } else if (enemy.kind === 'skeleton') {
    bodyColor = '#334155';
    strokeColor = '#e2e8f0';
  } else if (isElite) {
    bodyColor = '#1d4ed8';
    strokeColor = '#93c5fd';
  } else if (enemy.kind === 'assassin') {
    bodyColor = '#581c87';
    strokeColor = '#d8b4fe';
  } else if (enemy.kind === 'ogre') {
    bodyColor = '#b91c1c';
    strokeColor = '#fca5a5';
  } else if (isBoss) {
    bodyColor = '#991b1b';
    strokeColor = '#facc15';
  }

  if (flash) {
    bodyColor = '#ffffff';
  }

  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = isBoss ? 3 : 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Horns for Boss / Elite / Ogre
  if (isBoss || isElite || enemy.kind === 'ogre') {
    ctx.fillStyle = isBoss ? '#facc15' : '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-radius * 0.65, -radius * 0.55);
    ctx.lineTo(-radius * 0.95, -radius * 1.18);
    ctx.lineTo(-radius * 0.25, -radius * 0.85);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(radius * 0.65, -radius * 0.55);
    ctx.lineTo(radius * 0.95, -radius * 1.18);
    ctx.lineTo(radius * 0.25, -radius * 0.85);
    ctx.closePath();
    ctx.fill();
  }

  // Eyes
  ctx.fillStyle = isBoss || enemy.enrageStacks > 0 ? '#fde047' : '#fef2f2';
  ctx.beginPath();
  ctx.arc(-radius * 0.3, -radius * 0.12, radius * 0.14, 0, Math.PI * 2);
  ctx.arc(radius * 0.3, -radius * 0.12, radius * 0.14, 0, Math.PI * 2);
  ctx.fill();

  // Angry brow / mouth
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-radius * 0.48, -radius * 0.32);
  ctx.lineTo(-radius * 0.14, -radius * 0.2);
  ctx.moveTo(radius * 0.48, -radius * 0.32);
  ctx.lineTo(radius * 0.14, -radius * 0.2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, radius * 0.32, radius * 0.24, Math.PI, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}
