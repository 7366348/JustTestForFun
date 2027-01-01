import { getItemDef } from '../core/items.js';
import { fillRoundRect, font } from './canvasUtils.js';

const TIER_STYLES = {
  1: { border: '#94a3b8', bgTop: '#1e293b', bgBot: '#0f172a', star: '#cbd5e1' },
  2: { border: '#38bdf8', bgTop: '#172554', bgBot: '#0f172a', star: '#38bdf8' },
  3: { border: '#facc15', bgTop: '#422006', bgBot: '#1c1917', star: '#fde047' },
};

export function drawItemIcon(ctx, itemId, cx, cy, size) {
  const s = size * 0.42;
  ctx.save();
  ctx.translate(cx, cy);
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

export function drawPlacedItemTile(ctx, rect, itemId, tier = 1, options = {}) {
  const {
    cdProgress = 0,
    flashAlpha = 0,
    selected = false,
    buffed = false,
    synergyCount = 0,
    opacity = 1,
    showName = true,
  } = options;

  const def = getItemDef(itemId);
  const style = TIER_STYLES[tier] || TIER_STYLES[1];

  ctx.save();
  ctx.globalAlpha = opacity;

  const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  grad.addColorStop(0, style.bgTop);
  grad.addColorStop(1, style.bgBot);

  if (buffed) {
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 10;
  } else if (selected) {
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 12;
  }

  fillRoundRect(
    ctx,
    rect.x + 2,
    rect.y + 2,
    rect.w - 4,
    rect.h - 4,
    9,
    grad,
    selected ? '#ffffff' : style.border,
    selected ? 2.5 : 1.8
  );
  ctx.shadowBlur = 0;

  // Color accent corner stripe
  ctx.fillStyle = def.color;
  ctx.globalAlpha = opacity * 0.22;
  fillRoundRect(ctx, rect.x + 4, rect.y + 4, rect.w - 8, rect.h - 8, 7, def.color);
  ctx.globalAlpha = opacity;

  // CD progress sweep fill during combat
  if (cdProgress > 0) {
    const fillH = (rect.h - 8) * Math.min(1, cdProgress);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    fillRoundRect(
      ctx,
      rect.x + 4,
      rect.y + rect.h - 4 - fillH,
      rect.w - 8,
      fillH,
      6,
      'rgba(255, 255, 255, 0.16)'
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

  // Icon (sized & centered to stay clear of top stars/badges and bottom label)
  const minDim = Math.min(rect.w, rect.h);
  const iconSize = minDim * (showName ? 0.58 : 0.78);
  const iconCy = showName ? rect.y + rect.h * 0.50 : rect.y + rect.h * 0.52;
  drawItemIcon(ctx, itemId, rect.x + rect.w / 2, iconCy, iconSize);

  // Tier stars top-left (crisp outline so stars never blend into icon)
  const starSize = rect.w <= 56 ? 9 : 10;
  ctx.font = font(starSize, '800');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.lineWidth = 2.5;
  ctx.strokeText('★'.repeat(tier), rect.x + 5, rect.y + 4);
  ctx.fillStyle = style.star;
  ctx.fillText('★'.repeat(tier), rect.x + 5, rect.y + 4);

  // Active synergy count badge top-right (high-contrast pill)
  if (synergyCount > 0) {
    const badgeW = 20;
    const badgeH = 13;
    const bx = rect.x + rect.w - badgeW - 3;
    const by = rect.y + 3;
    fillRoundRect(ctx, bx, by, badgeW, badgeH, 5, 'rgba(15, 23, 42, 0.88)', '#facc15', 1.1);
    ctx.fillStyle = '#fef08a';
    ctx.font = font(8, '800');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`✦${synergyCount}`, bx + badgeW / 2, by + badgeH / 2 + 0.5);
  }

  // Short item name bottom (with dark halo for legibility over CD bar)
  if (showName) {
    const nameSize = Math.min(11, Math.max(9, Math.floor(rect.w / 5.2)));
    ctx.font = font(nameSize, '700');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.lineWidth = 2.6;
    ctx.strokeText(def.name, rect.x + rect.w / 2, rect.y + rect.h - 3);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(def.name, rect.x + rect.w / 2, rect.y + rect.h - 3);
  }

  ctx.restore();
}

export function drawEnemyAvatar(ctx, enemy, cx, cy, radius = 34) {
  ctx.save();
  ctx.translate(cx, cy);

  const isBoss = enemy.kind === 'boss';
  const isElite = enemy.kind === 'elite';
  const flash = enemy.hitFlash > 0;

  // Aura for Boss / Enrage
  if (isBoss || enemy.enrageStacks > 0) {
    const auraColor = enemy.enrageStacks > 0 ? 'rgba(239, 68, 68, 0.45)' : 'rgba(249, 115, 22, 0.32)';
    ctx.fillStyle = auraColor;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.24, 0, Math.PI * 2);
    ctx.fill();
  }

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
