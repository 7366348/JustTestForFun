import { getItemDef } from '../core/items.js';
import { fillRoundRect, font, roundRectPath } from './canvasUtils.js';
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
  1: { border: '#9E7B4F', bgTop: '#242B3A', bgBot: '#111622', star: '#E2E8F0', bevel: 'rgba(255,231,184,0.14)' },
  2: { border: '#38BDF8', bgTop: '#1A2D4F', bgBot: '#0F182A', star: '#67E8F9', bevel: 'rgba(103,232,249,0.28)' },
  3: { border: '#F4C860', bgTop: '#452A0D', bgBot: '#18100A', star: '#FFE7B8', bevel: 'rgba(244,200,96,0.38)' },
};

export function drawItemIcon(ctx, itemId, cx, cy, size, options = {}) {
  const { angle = 0, scaleX = 1, scaleY = 1 } = options;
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
    const base = size * 1.06;
    let drawW = base;
    let drawH = base;
    if (natW > natH) {
      drawW = base * Math.min(1.45, natW / natH);
      drawH = base * 0.92;
    } else if (natH > natW) {
      drawH = base * Math.min(1.5, natH / natW);
      drawW = base * 0.9;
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
      // Gold coin symbol
      ctx.fillStyle = '#fef08a';
      ctx.font = font(Math.max(11, Math.round(s * 0.95)), '800');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('¥', 0, s * 0.25);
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
  let iconScaleY = 1;
  let iconScaleX = 1;

  if (itemId === 'greatsword') {
    if (isHorizontal) {
      iconAngle = -Math.PI / 2;
      iconScaleY = Math.min(1.65, (rect.w * 0.72) / Math.max(1, minDim * 0.72));
    } else if (isVertical) {
      iconScaleY = Math.min(1.65, (rect.h * 0.68) / Math.max(1, minDim * 0.72));
    }
  } else if (itemId === 'poison_dagger') {
    if (isHorizontal) {
      iconAngle = -Math.PI / 2;
      iconScaleY = 1.25;
    } else if (isVertical) {
      iconScaleY = 1.25;
    }
  } else if (itemId === 'wooden_shield') {
    if (isVertical) {
      iconAngle = Math.PI / 2;
      iconScaleX = 1.15;
    } else if (isHorizontal) {
      iconScaleX = 1.18;
    }
  }

  let iconSize = minDim * (showName ? 0.56 : 0.76);
  if (rect.w >= 100 && rect.h >= 100) {
    // 2x2 tiles (Tower Shield, Thornmail): balanced commanding icon
    iconSize = minDim * (showName ? 0.58 : 0.74);
  } else if (maxDim / Math.max(1, minDim) >= 1.8) {
    // Elongated 1x2 / 2x1 / 1x3 / 3x1 tiles
    iconSize = minDim * (showName ? 0.62 : 0.76);
  }

  const iconCx = rect.x + rect.w / 2;
  const iconCy = showName
    ? rect.y + rect.h * (rect.h <= 60 ? 0.5 : 0.48)
    : rect.y + rect.h * 0.5;

  // Top-left tier stars: compact on narrow 54px tiles so ★★★ never touches ✦N badge
  const starSize = isWide ? 11 : isNarrow && tier >= 3 ? 8 : isNarrow ? 9 : 10;
  const starX = rect.x + (isWide ? 6 : 4);
  const starY = rect.y + (isWide ? 5 : 4);
  const starEstimatedW = tier * (starSize * 0.96);

  // Top-right synergy badge
  const badgeW = isWide ? 24 : 19;
  const badgeH = isWide ? 15 : 12;
  const badgeFont = isWide ? 9 : 8;
  const badgeX = rect.x + rect.w - badgeW - (isWide ? 5 : 3);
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
  grad.addColorStop(0, style.bgTop);
  grad.addColorStop(1, style.bgBot);

  if (mergeHighlight > 0) {
    ctx.shadowColor = THEME.gold;
    ctx.shadowBlur = 10 + mergeHighlight * 10;
  } else if (buffed) {
    ctx.shadowColor = THEME.gold;
    ctx.shadowBlur = 9;
  } else if (selected) {
    ctx.shadowColor = THEME.iceCyanBright;
    ctx.shadowBlur = 12;
  } else if (tier >= 3) {
    ctx.shadowColor = 'rgba(244, 200, 96, 0.5)';
    ctx.shadowBlur = 8;
  }

  const borderColor = mergeHighlight > 0 ? THEME.goldBright : selected ? '#ffffff' : style.border;
  const borderWidth = mergeHighlight > 0 ? 2.6 : selected ? 2.4 : tier >= 2 ? 2.0 : 1.5;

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

  // Color accent tint & metallic inner bevel
  ctx.globalAlpha = opacity * 0.16;
  fillRoundRect(ctx, rect.x + 4, rect.y + 4, rect.w - 8, rect.h - 8, 7, def.color);
  ctx.globalAlpha = opacity;

  // Metallic top inner bevel highlight
  ctx.save();
  roundRectPath(ctx, rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6, 8);
  ctx.clip();
  ctx.fillStyle = style.bevel;
  ctx.fillRect(rect.x + 3, rect.y + 3, rect.w - 6, 2);

  // Tier 2/3 subtle animated metallic shimmer & corner gem sparkles
  if (tier >= 2) {
    const shimmerPhase = ((time * 0.65) % 2.4) - 0.6;
    const sx = rect.x + shimmerPhase * rect.w;
    const sheen = ctx.createLinearGradient(sx - 18, rect.y, sx + 18, rect.y + rect.h);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.5, tier >= 3 ? 'rgba(255, 231, 184, 0.22)' : 'rgba(103, 232, 249, 0.15)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6);
  }
  ctx.restore();

  if (tier >= 2) {
    ctx.fillStyle = tier >= 3 ? THEME.goldBright : THEME.iceCyanBright;
    ctx.beginPath();
    ctx.arc(rect.x + 6.5, rect.y + rect.h - 6.5, 1.8, 0, Math.PI * 2);
    ctx.arc(rect.x + rect.w - 6.5, rect.y + rect.h - 6.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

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

  // Trigger flash
  if (flashAlpha > 0) {
    fillRoundRect(
      ctx,
      rect.x + 3,
      rect.y + 3,
      rect.w - 6,
      rect.h - 6,
      8,
      `rgba(254, 240, 138, ${Math.min(0.65, flashAlpha)})`
    );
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

  // Proactive 2-in-1 merge target pulse tag (positioned cleanly above tile top edge)
  if (mergeHighlight > 0) {
    const pillW = Math.min(rect.w - 2, 50);
    const pillH = 15;
    const px = rect.x + (rect.w - pillW) / 2;
    const py = rect.y - 12;
    fillRoundRect(ctx, px, py, pillW, pillH, 7, '#ca8a04', '#fef08a', 1.2);
    ctx.fillStyle = '#ffffff';
    ctx.font = font(9, '800');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('可合成↑', px + pillW / 2, py + pillH / 2 + 0.5);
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
  const { shield = 0, hitFlash = 0 } = options;
  ctx.save();
  ctx.translate(cx, cy);

  // Ice-cyan shield aura ring
  if (shield > 0) {
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.8)';
    ctx.lineWidth = 3.5;
    ctx.shadowColor = THEME.iceCyan;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 4.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  const sprite = spriteCache.getSvgSprite('hero:knight', getHeroSvg());
  if (sprite) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(sprite, -radius, -radius, radius * 2, radius * 2);
    if (hitFlash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.72, hitFlash * 3.2)})`;
      ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    }
    ctx.restore();

    ctx.strokeStyle = hitFlash > 0 ? THEME.crimson : THEME.bronze;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Synchronous Canvas 2D fallback (pre-decode / Node)
    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : '#1e3a8a';
    ctx.strokeStyle = hitFlash > 0 ? '#f87171' : THEME.bronze;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hitFlash > 0 ? '#0f172a' : '#f8fafc';
    ctx.font = font(12, '800');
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

export function drawEnemyAvatar(ctx, enemy, cx, cy, radius = 34) {
  ctx.save();
  ctx.translate(cx, cy);

  const isBoss = enemy.kind === 'boss';
  const isElite = enemy.kind === 'elite';
  const flash = enemy.hitFlash > 0;

  // Aura for Boss / Enrage / Elite
  if (isBoss || enemy.enrageStacks > 0) {
    const auraColor = enemy.enrageStacks > 0 ? 'rgba(239, 68, 68, 0.48)' : 'rgba(220, 38, 38, 0.34)';
    ctx.fillStyle = auraColor;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.24, 0, Math.PI * 2);
    ctx.fill();
  } else if (isElite) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.18, 0, Math.PI * 2);
    ctx.fill();
  }

  const kind = enemy.kind || 'skeleton';
  const sprite = spriteCache.getSvgSprite(`enemy:${kind}`, getEnemySvg(kind));
  if (sprite) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(sprite, -radius, -radius, radius * 2, radius * 2);
    if (flash) {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.76, enemy.hitFlash * 3.5)})`;
      ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    }
    ctx.restore();

    ctx.strokeStyle = isBoss ? THEME.gold : isElite ? THEME.iceCyanBright : THEME.bronze;
    ctx.lineWidth = isBoss ? 2.6 : 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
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
