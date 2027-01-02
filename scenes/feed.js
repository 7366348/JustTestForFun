import {
  drawAmbientEmbers,
  drawBar,
  drawBronzeFrame,
  drawButton,
  drawCrescentSlash,
  drawFittedText,
  drawImpactStarburst,
  drawObsidianBackground,
  drawObsidianPanel,
  drawRuneAuraRing,
  drawScreenEdgeFlash,
  drawStitchedLeatherCell,
  drawVectorCrown,
  drawVectorRefresh,
  drawVectorSpeaker,
  fillRoundRect,
  font,
  pointInRect,
  roundRectPath,
} from '../src/ui/canvasUtils.js';
import { THEME } from '../src/ui/artAssets.js';
import { getItemDef, getTierValue } from '../src/core/items.js';
import { drawEnemyAvatar, drawPlacedItemTile } from '../src/ui/itemRenderer.js';
import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from '../src/runtime/viewport.js';

const FEED_WHETSTONE_DEF = getItemDef('whetstone');
const FEED_WHETSTONE_DMG_PCT = Math.round(getTierValue(FEED_WHETSTONE_DEF.damageBonus, 3) * 100);
const FEED_WHETSTONE_CRIT_PCT = Math.round(getTierValue(FEED_WHETSTONE_DEF.critBonus, 3) * 100);

export const FEED_COMBO_HITS = [
  { t: 0.0, dmg: 52, sword: 0, combo: 1, label: '-52 暴击！', fx: 92, fy: 462, minY: 446, life: 0.62, angle: -0.58, flip: 1, hitStop: 0.045 },
  { t: 0.28, dmg: 68, sword: 1, combo: 2, label: '-68 连携追击！', fx: 214, fy: 476, minY: 460, life: 0.54, angle: 0.62, flip: -1, hitStop: 0.048 },
  { t: 0.50, dmg: 84, sword: 0, combo: 3, label: '-84 致命暴击！', fx: 96, fy: 550, minY: 534, life: 0.68, angle: -0.35, flip: 1, hitStop: 0.055 },
  { t: 0.74, dmg: 126, sword: 1, combo: 4, label: '-126 终结一击！！', fx: 170, fy: 502, minY: 492, life: 1.05, angle: 0.28, flip: -1, hitStop: 0.065, finisher: true },
];

export const FEED_COMBO_BADGE_BASE_W = 74;
export const FEED_COMBO_BADGE_BASE_H = 26;
export const FEED_COMBO_MAX_POP_SCALE = 1.24;

export function computeFeedComboBadgeLayout(bossCard, comboPop = 0) {
  const clampedPop = Math.max(0, Math.min(1, Number(comboPop) || 0));
  const popScale = 1 + clampedPop * (FEED_COMBO_MAX_POP_SCALE - 1);
  const baseW = FEED_COMBO_BADGE_BASE_W;
  const baseH = FEED_COMBO_BADGE_BASE_H;
  const pad = 8;
  const maxHalfW = (baseW / 2) * FEED_COMBO_MAX_POP_SCALE;
  const minCx = bossCard.x + pad + maxHalfW;
  const maxCx = bossCard.x + bossCard.w - pad - maxHalfW;
  const cx = minCx <= maxCx ? maxCx : bossCard.x + bossCard.w / 2;
  const cy = bossCard.y + 24;
  const halfW = (baseW / 2) * popScale;
  return {
    cx,
    cy,
    baseW,
    baseH,
    popScale,
    left: cx - halfW,
    right: cx + halfW,
  };
}

export function computeClampedFloatDrawParams(ctx, floatItem, bossCard, padding = 10) {
  const baseScale = Number.isFinite(floatItem?.scale) && floatItem.scale > 0 ? floatItem.scale : 1;
  const fontSize = Number.isFinite(floatItem?.size) && floatItem.size > 0 ? floatItem.size : 16;
  const text = String(floatItem?.text ?? '');
  let measuredW = text.length * fontSize * 0.72;
  if (ctx && typeof ctx.measureText === 'function') {
    ctx.font = font(fontSize, '900');
    const metrics = ctx.measureText(text);
    if (metrics && Number.isFinite(metrics.width) && metrics.width > 0) {
      measuredW = metrics.width;
    }
  }
  const strokeAllowance = 6;
  const rawW = measuredW + strokeAllowance;
  const maxAllowedW = Math.max(20, bossCard.w - padding * 2);
  const scaledW = rawW * baseScale;
  const effectiveScale = scaledW > maxAllowedW ? baseScale * (maxAllowedW / scaledW) : baseScale;
  const halfW = (rawW * effectiveScale) / 2;
  const minX = bossCard.x + padding + halfW;
  const maxX = bossCard.x + bossCard.w - padding - halfW;
  const x = minX <= maxX ? Math.max(minX, Math.min(maxX, floatItem.x)) : bossCard.x + bossCard.w / 2;
  return {
    x,
    scale: effectiveScale,
    halfW,
    left: x - halfW,
    right: x + halfW,
  };
}

export function getFeedLayout(viewport = { logicalWidth: LOGICAL_WIDTH, logicalHeight: LOGICAL_HEIGHT }) {
  const w = viewport.logicalWidth;
  const h = viewport.logicalHeight;
  const screenCenterX = Math.round(w / 2); // 195 on 390px logical width

  // Top header & 3x3 stage are truly centered on screen (cx = 195), eliminating whole-page left bias.
  const muteBtn = { x: 16, y: 18, w: 44, h: 44 };
  // Expanded >= 88x88 top-left tap hot-zone while keeping visual speaker icon compact
  const muteHit = { x: 4, y: 4, w: 88, h: 88 };
  const topPillW = 200;
  const topPill = {
    x: Math.round(screenCenterX - topPillW / 2), // 95..295
    y: 26,
    w: topPillW,
    h: 26,
  };
  const headlineY = 72;

  const cellSize = 60;
  const gridW = cellSize * 3;
  const gridX = Math.round(screenCenterX - gridW / 2); // 105..285 (frame 91..299, dead center)
  const gridY = 98;

  const centerSlot = {
    x: gridX + cellSize,
    y: gridY + cellSize,
    w: cellSize,
    h: cellSize,
  };
  const centerHitSize = 88;
  const centerSlotHit = {
    x: Math.round(centerSlot.x + centerSlot.w / 2 - centerHitSize / 2),
    y: Math.round(centerSlot.y + centerSlot.h / 2 - centerHitSize / 2),
    w: centerHitSize,
    h: centerHitSize,
  };

  // Mid-lower area locally clears Douyin right-side interaction bar (>=64px) with balanced left margin
  const safeLeft = 34;
  const rightSafeReserve = 66;
  const contentX = safeLeft;
  const contentW = w - safeLeft - rightSafeReserve; // 290 on 390px logical width -> x: 34..324
  const contentCenterX = Math.round(contentX + contentW / 2); // 179

  const cardW = contentW;
  const cardX = contentX;
  const cardY = 296;
  const cardH = 88;

  const bossCardW = contentW;
  const bossCardX = contentX;
  const bossCardY = 394;
  const bossCardH = 208;

  // Lift primary CTA row so bottom safe reserve is 144px (>=140px) clearing Douyin bottom caption bar
  const ctaY = 612;
  const ctaH = 88;
  const bottomSafeReserve = h - (ctaY + ctaH); // 144 on 844px logical height
  const victoryGap = 10;
  const resetW = 88;
  const detailW = contentW - resetW - victoryGap;

  return {
    screenCenterX,
    topCenterX: screenCenterX,
    gridCenterX: screenCenterX,
    contentX,
    contentW,
    contentCenterX,
    rightSafeReserve,
    bottomSafeReserve,
    safeContentRect: { x: contentX, y: cardY, w: contentW, h: ctaY + ctaH - cardY },
    topPill,
    headlineY,
    gridX,
    gridY,
    cellSize,
    muteBtn,
    muteHit,
    centerSlot,
    centerSlotHit,
    leftSword: {
      x: gridX,
      y: gridY + cellSize,
      w: cellSize,
      h: cellSize,
    },
    rightSword: {
      x: gridX + cellSize * 2,
      y: gridY + cellSize,
      w: cellSize,
      h: cellSize,
    },
    whetstoneCard: { x: cardX, y: cardY, w: cardW, h: cardH },
    bossCard: { x: bossCardX, y: bossCardY, w: bossCardW, h: bossCardH },
    bossCenter: { x: contentCenterX, y: bossCardY + 106 },
    // Douyin Feed single-click hot-zones: every clickable target strictly >= 88x88 logical px
    primaryBtn: { x: contentX, y: ctaY, w: contentW, h: ctaH },
    resetBtn: { x: contentX, y: ctaY, w: resetW, h: ctaH },
    detailBtn: { x: contentX + resetW + victoryGap, y: ctaY, w: detailW, h: ctaH },
  };
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function drawEnergyBeam(ctx, x1, y1, x2, y2, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pulse = 0.78 + 0.22 * Math.sin(time * 18);
  // Outer molten-gold additive glow beam
  ctx.strokeStyle = `rgba(251, 146, 60, ${0.62 * pulse})`;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.shadowColor = '#F59E0B';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Mid bright gold stream
  ctx.strokeStyle = `rgba(254, 240, 138, ${0.92 * pulse})`;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Dual jumping electric lightning arcs
  for (let strand = 0; strand < 2; strand += 1) {
    ctx.strokeStyle = strand === 0 ? '#FFFFFF' : 'rgba(254, 240, 138, 0.85)';
    ctx.lineWidth = strand === 0 ? 1.6 : 1.1;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    const segs = 6;
    for (let i = 0; i <= segs; i += 1) {
      const t = i / segs;
      const bx = x1 + (x2 - x1) * t;
      const by = y1 + (y2 - y1) * t;
      const jitter =
        i === 0 || i === segs
          ? 0
          : Math.sin(time * (34 + strand * 11) + i * 2.5 + strand * 1.9) * (6.2 - strand * 1.5);
      if (i === 0) ctx.moveTo(bx, by);
      else ctx.lineTo(bx, by + jitter);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawLavaFissures(ctx, cx, floorY, width, time, alpha = 1) {
  if (alpha <= 0.01) return;
  const pulse = 0.72 + 0.28 * Math.sin(time * 3.6);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha * pulse;

  // Under-floor magma heat glow
  const glow = ctx.createRadialGradient(cx, floorY, 8, cx, floorY, width * 0.56);
  glow.addColorStop(0, 'rgba(239, 68, 68, 0.42)');
  glow.addColorStop(0.5, 'rgba(180, 83, 9, 0.2)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(cx, floorY, width * 0.52, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glowing jagged lava cracks radiating from under the Boss
  const cracks = [
    [[-92, 12], [-56, 2], [-22, 7], [0, 0]],
    [[96, 10], [60, 1], [24, 6], [0, 0]],
    [[-74, -14], [-38, -6], [-12, -2], [0, 0]],
    [[78, -12], [42, -5], [14, -2], [0, 0]],
    [[-18, 18], [-6, 8], [0, 0]],
    [[26, 17], [10, 7], [0, 0]],
  ];

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Outer crimson crack bloom
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
  ctx.shadowColor = '#EF4444';
  ctx.shadowBlur = 10;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  for (const seg of cracks) {
    ctx.moveTo(cx + seg[0][0], floorY + seg[0][1]);
    for (let i = 1; i < seg.length; i += 1) {
      ctx.lineTo(cx + seg[i][0], floorY + seg[i][1]);
    }
  }
  ctx.stroke();

  // Inner molten-amber hot core vein
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
  ctx.shadowColor = '#F97316';
  ctx.shadowBlur = 5;
  ctx.lineWidth = 1.15;
  ctx.stroke();

  ctx.restore();
}

export function createFeedScene({ switchScene, audio = null, haptics = null }) {
  const state = {
    phase: 'idle', // 'idle' | 'flying' | 'synergy' | 'combat' | 'shatter' | 'victory'
    time: 0,
    phaseTimer: 0,
    hitStopTimer: 0,
    bossHp: 240,
    bossTrailHp: 240,
    bossMaxHp: 240,
    bossHitFlash: 0,
    bossKnockX: 0,
    bossKnockY: 0,
    dissolveProgress: 0,
    vignetteFlash: 0,
    shakeTimer: 0,
    shakeMag: 0,
    gridShakeTimer: 0,
    slashes: [],
    starbursts: [],
    floats: [],
    particles: [],
    rings: [],
    combatStep: 0,
    comboCount: 0,
    comboPop: 0,
    totalDamage: 0,
    swordFlash: [0, 0],
    swordScale: [1, 1],
    whetstonePlaced: false,
    awakenTimer: 0,
    buttons: {},
  };

  function reset() {
    state.phase = 'idle';
    state.phaseTimer = 0;
    state.hitStopTimer = 0;
    state.bossHp = 240;
    state.bossTrailHp = 240;
    state.bossMaxHp = 240;
    state.bossHitFlash = 0;
    state.bossKnockX = 0;
    state.bossKnockY = 0;
    state.dissolveProgress = 0;
    state.vignetteFlash = 0;
    state.shakeTimer = 0;
    state.shakeMag = 0;
    state.gridShakeTimer = 0;
    state.slashes = [];
    state.starbursts = [];
    state.floats = [];
    state.particles = [];
    state.rings = [];
    state.combatStep = 0;
    state.comboCount = 0;
    state.comboPop = 0;
    state.totalDamage = 0;
    state.swordFlash = [0, 0];
    state.swordScale = [1, 1];
    state.whetstonePlaced = false;
    state.awakenTimer = 0;
    const layout = getFeedLayout();
    state.buttons = {
      primaryBtn: layout.primaryBtn,
      resetBtn: layout.resetBtn,
      detailBtn: layout.detailBtn,
      whetstoneCard: layout.whetstoneCard,
      centerSlotHit: layout.centerSlotHit,
      muteHit: layout.muteHit,
    };
  }

  function spawnRing(x, y, color, maxRadius = 64, lineWidth = 3.2, layer = 'front') {
    state.rings.push({ x, y, color, radius: 10, maxRadius, lineWidth, life: 0.42, maxLife: 0.42, layer });
  }

  function spawnBurst(x, y, colors, count = 18, speedScale = 1, shape = 'spark', startRadius = 0) {
    const palette = Array.isArray(colors) ? colors : [colors];
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.42;
      const speed = (80 + Math.random() * 175) * speedScale;
      const sx = startRadius > 0 ? x + Math.cos(angle) * startRadius : x;
      const sy = startRadius > 0 ? y + Math.sin(angle) * startRadius : y;
      state.particles.push({
        x: sx,
        y: sy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (shape === 'shard' ? 35 : 0),
        life: 0.38 + Math.random() * 0.42,
        maxLife: 0.8,
        color: palette[i % palette.length],
        size: shape === 'shard' ? 3.5 + Math.random() * 3.8 : 2.2 + Math.random() * 3.2,
        shape,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        gravity: shape === 'shard' ? 180 : 30,
      });
    }
  }

  function getLayout(viewport) {
    return getFeedLayout(viewport);
  }

  function triggerFeedShowcase() {
    if (state.phase !== 'idle') return;
    state.phase = 'flying';
    state.phaseTimer = 0;
    audio?.play('place');
    haptics?.trigger('place');
  }

  function enterSynergyPhase() {
    const layout = getFeedLayout();
    const cx = layout.centerSlot.x + layout.cellSize / 2;
    const cy = layout.centerSlot.y + layout.cellSize / 2;
    state.phase = 'synergy';
    state.phaseTimer = 0;
    state.whetstonePlaced = true;
    state.awakenTimer = 1.8;
    state.gridShakeTimer = 0.22;
    state.swordFlash = [1, 1];
    state.swordScale = [1.2, 1.2];
    audio?.play('synergy_burst');
    haptics?.trigger('synergy_burst');
    // Spawn perimeter sparks outside the 60x60 Whetstone tile so icon & label stay 100% crisp
    spawnBurst(cx, cy, ['#FDE047', '#F59E0B', '#FB923C'], 20, 0.95, 'spark', 32);
    spawnRing(cx, cy, '#FACC15', 96, 3.2, 'grid_back');
    spawnRing(cx, cy, '#F97316', 72, 2.2, 'grid_back');
  }

  return {
    onEnter() {
      reset();
    },

    getStateSnapshot() {
      return {
        scene: 'feed',
        phase: state.phase,
        bossHp: state.bossHp,
        bossTrailHp: Math.round(state.bossTrailHp),
        totalDamage: state.totalDamage,
        comboCount: state.comboCount,
        whetstonePlaced: state.whetstonePlaced,
        dissolveProgress: state.dissolveProgress,
        floatCount: state.floats.length,
        slashCount: state.slashes.length,
        starburstCount: state.starbursts.length,
        primaryBtnSize: state.buttons.primaryBtn
          ? { w: state.buttons.primaryBtn.w, h: state.buttons.primaryBtn.h }
          : null,
      };
    },

    update(dt) {
      state.time += dt;

      // Hit-stop micro-freeze for visceral impact weight
      if (state.hitStopTimer > 0) {
        state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
        // Keep shake and flash slightly alive during hitstop
        if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt * 0.4);
        return;
      }

      state.phaseTimer += dt;

      // Delayed HP damage trail smoothly catches up to real Boss HP (and snaps to 0 on kill for clean slain bar)
      if (state.bossHp <= 0) {
        state.bossTrailHp = 0;
      } else if (state.bossTrailHp > state.bossHp) {
        const diff = state.bossTrailHp - state.bossHp;
        state.bossTrailHp = Math.max(state.bossHp, state.bossTrailHp - Math.max(45, diff * 4.2) * dt);
      }

      // Spring-damped knockback recovery
      state.bossKnockX *= Math.pow(0.001, dt);
      state.bossKnockY *= Math.pow(0.001, dt);
      if (Math.abs(state.bossKnockX) < 0.2) state.bossKnockX = 0;
      if (Math.abs(state.bossKnockY) < 0.2) state.bossKnockY = 0;

      if (state.bossHitFlash > 0) state.bossHitFlash = Math.max(0, state.bossHitFlash - dt);
      if (state.vignetteFlash > 0) state.vignetteFlash = Math.max(0, state.vignetteFlash - dt * 2.1);
      if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
      if (state.gridShakeTimer > 0) state.gridShakeTimer = Math.max(0, state.gridShakeTimer - dt);
      if (state.comboPop > 0) state.comboPop = Math.max(0, state.comboPop - dt * 4.5);
      if (state.awakenTimer > 0) state.awakenTimer = Math.max(0, state.awakenTimer - dt);

      state.swordFlash[0] = Math.max(0, state.swordFlash[0] - dt * 2.8);
      state.swordFlash[1] = Math.max(0, state.swordFlash[1] - dt * 2.8);
      state.swordScale[0] = 1 + (state.swordScale[0] - 1) * Math.pow(0.01, dt);
      state.swordScale[1] = 1 + (state.swordScale[1] - 1) * Math.pow(0.01, dt);

      // Update rings, particles, slashes & floating texts
      for (let i = state.rings.length - 1; i >= 0; i -= 1) {
        const ring = state.rings[i];
        ring.life -= dt;
        const p = 1 - Math.max(0, ring.life / ring.maxLife);
        ring.radius = 12 + (ring.maxRadius - 12) * (1 - Math.pow(1 - p, 2));
        if (ring.life <= 0) state.rings.splice(i, 1);
      }

      for (let i = state.particles.length - 1; i >= 0; i -= 1) {
        const p = state.particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += (p.gravity || 0) * dt;
        p.vx *= Math.pow(0.94, dt * 60);
        p.vy *= Math.pow(0.95, dt * 60);
        p.rot += (p.vrot || 0) * dt;
        if (p.life <= 0) state.particles.splice(i, 1);
      }

      for (let i = state.floats.length - 1; i >= 0; i -= 1) {
        const f = state.floats[i];
        f.life -= dt;
        const minY = f.minY ?? 452;
        f.y = Math.max(minY, f.y - 24 * dt);
        if (f.scale > 1) {
          f.scale = Math.max(1, f.scale - dt * 2.6);
        }
        if (f.life <= 0) state.floats.splice(i, 1);
      }

      for (let i = state.slashes.length - 1; i >= 0; i -= 1) {
        state.slashes[i].life -= dt;
        if (state.slashes[i].life <= 0) state.slashes.splice(i, 1);
      }

      for (let i = state.starbursts.length - 1; i >= 0; i -= 1) {
        state.starbursts[i].life -= dt;
        if (state.starbursts[i].life <= 0) state.starbursts.splice(i, 1);
      }

      const layout = getFeedLayout();

      // Stage 1: Whetstone curved arc flight with stardust trail
      if (state.phase === 'flying') {
        const dur = 0.36;
        const t = Math.min(1, state.phaseTimer / dur);
        const startX = layout.whetstoneCard.x + 40;
        const startY = layout.whetstoneCard.y + 44;
        const endX = layout.centerSlot.x + layout.cellSize / 2;
        const endY = layout.centerSlot.y + layout.cellSize / 2;
        const ctrlX = startX - 42;
        const ctrlY = (startY + endY) * 0.5 - 12;
        const inv = 1 - t;
        const curX = inv * inv * startX + 2 * inv * t * ctrlX + t * t * endX;
        const curY = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY;

        // Golden stardust trail
        state.particles.push({
          x: curX + (Math.random() - 0.5) * 14,
          y: curY + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 32,
          vy: (Math.random() - 0.5) * 32,
          life: 0.28 + Math.random() * 0.16,
          maxLife: 0.44,
          color: Math.random() > 0.4 ? '#FEF08A' : '#F59E0B',
          size: 2.2 + Math.random() * 2.4,
          shape: 'spark',
          rot: 0,
          vrot: 0,
          gravity: 10,
        });

        if (state.phaseTimer >= dur) {
          enterSynergyPhase();
        }
      } else if (state.phase === 'synergy' && state.phaseTimer >= 0.48) {
        state.phase = 'combat';
        state.phaseTimer = 0;
        state.combatStep = 0;
      } else if (state.phase === 'combat') {
        const bx = layout.bossCenter.x;
        const by = layout.bossCenter.y;

        while (
          state.combatStep < FEED_COMBO_HITS.length &&
          state.phaseTimer >= FEED_COMBO_HITS[state.combatStep].t
        ) {
          const hit = FEED_COMBO_HITS[state.combatStep];
          state.combatStep += 1;
          state.comboCount = hit.combo;
          state.comboPop = 1;
          state.bossHp = Math.max(0, state.bossHp - hit.dmg);
          if (state.bossHp <= 0) {
            state.bossTrailHp = 0;
          }
          state.totalDamage += hit.dmg;
          state.bossHitFlash = hit.finisher ? 0.26 : 0.18;
          state.vignetteFlash = hit.finisher ? 0.48 : 0.26;
          state.shakeTimer = hit.finisher ? 0.34 : 0.2;
          state.shakeMag = hit.finisher ? 15 : 8 + hit.combo * 1.5;
          state.hitStopTimer = hit.hitStop;

          // Physical knockback direction alternating with sword side
          state.bossKnockX = hit.sword === 0 ? 11 + hit.combo * 2 : -(11 + hit.combo * 2);
          state.bossKnockY = hit.finisher ? -12 : -5;

          state.swordFlash[hit.sword] = 1;
          state.swordScale[hit.sword] = 1.16;
          if (hit.finisher) {
            state.swordFlash[0] = 1;
            state.swordFlash[1] = 1;
            state.swordScale[0] = 1.2;
            state.swordScale[1] = 1.2;
          }

          audio?.play('heavy_slash', { combo: hit.combo });
          haptics?.trigger(hit.finisher ? 'boss_finisher' : 'heavy_slash');

          // Tapered razor crescent sword-qi slash + subtle afterimage trail
          state.slashes.push({
            x: bx + (hit.sword === 0 ? -10 : 10),
            y: by - 4,
            radius: hit.finisher ? 86 : 60 + hit.combo * 5,
            angle: hit.angle,
            flip: hit.flip,
            thickness: hit.finisher ? 22 : 14 + hit.combo * 1.8,
            outerColor: hit.finisher ? '#EF4444' : '#F97316',
            midColor: '#FACC15',
            sweep: hit.finisher ? 2.25 : 1.9,
            life: hit.finisher ? 0.42 : 0.3,
            maxLife: hit.finisher ? 0.42 : 0.3,
          });
          // Secondary afterimage crescent echo
          state.slashes.push({
            x: bx + (hit.sword === 0 ? -4 : 4),
            y: by - 2,
            radius: hit.finisher ? 72 : 48 + hit.combo * 4,
            angle: hit.angle + (hit.flip > 0 ? -0.18 : 0.18),
            flip: hit.flip,
            thickness: hit.finisher ? 13 : 9,
            outerColor: '#DC2626',
            midColor: '#FDBA74',
            sweep: 1.7,
            life: hit.finisher ? 0.34 : 0.24,
            maxLife: hit.finisher ? 0.34 : 0.24,
          });

          if (hit.finisher) {
            // Dual-crossed razor crescent cleaves + giant impact starburst + cinematic edge focus!
            state.vignetteFlash = 0.85;
            state.slashes.push({
              x: bx,
              y: by - 2,
              radius: 90,
              angle: -0.92,
              flip: 1,
              thickness: 22,
              outerColor: '#DC2626',
              midColor: '#FEF08A',
              sweep: 2.3,
              life: 0.44,
              maxLife: 0.44,
            });
            state.starbursts.push({
              x: bx,
              y: by - 4,
              radius: 108,
              spikes: 14,
              speedLines: 14,
              outerColor: '#EF4444',
              midColor: '#FEF08A',
              life: 0.42,
              maxLife: 0.42,
            });
          } else {
            state.starbursts.push({
              x: bx + (hit.sword === 0 ? -12 : 12),
              y: by - 6,
              radius: 44 + hit.combo * 8,
              spikes: 8,
              speedLines: 8,
              outerColor: '#F97316',
              midColor: '#FEF08A',
              life: 0.26,
              maxLife: 0.26,
            });
          }

          spawnRing(bx, by, hit.finisher ? '#FEF08A' : '#FACC15', hit.finisher ? 118 : 72, hit.finisher ? 4.5 : 3);
          spawnBurst(bx, by, ['#FFFFFF', '#FEF08A', '#F97316'], hit.finisher ? 34 : 18, hit.finisher ? 1.4 : 1.05, 'spark');
          spawnBurst(bx, by, ['#DC2626', '#7F1D1D', '#F59E0B'], hit.finisher ? 22 : 10, 1.1, 'shard');

          const floatLife = hit.life ?? (hit.finisher ? 1.05 : 0.66);
          state.floats.push({
            x: hit.fx,
            y: hit.fy,
            minY: hit.minY ?? (hit.finisher ? 492 : 446),
            text: hit.label,
            color: hit.finisher ? '#FEF08A' : hit.combo >= 3 ? '#FDBA74' : '#FACC15',
            size: hit.finisher ? 20 : 14 + hit.combo,
            life: floatLife,
            maxLife: floatLife,
            scale: hit.finisher ? 1.38 : 1.24,
          });
        }

        if (state.combatStep >= FEED_COMBO_HITS.length && state.phaseTimer >= 1.02) {
          state.phase = 'shatter';
          state.phaseTimer = 0;
          state.dissolveProgress = 0;
          state.shakeTimer = 0.34;
          state.shakeMag = 14;
          state.vignetteFlash = 0.72;
          audio?.play('boss_shatter');
          haptics?.trigger('boss_shatter');
          state.starbursts.push({
            x: bx,
            y: by - 4,
            radius: 118,
            spikes: 14,
            speedLines: 14,
            outerColor: '#DC2626',
            midColor: '#FEF08A',
            life: 0.44,
            maxLife: 0.44,
          });
          spawnRing(bx, by, '#EF4444', 128, 4.5);
          spawnRing(bx, by, '#FEF08A', 96, 3.2);
          spawnBurst(bx, by, ['#FEF08A', '#F97316', '#EF4444', '#FFFFFF'], 48, 1.5, 'spark');
          spawnBurst(bx, by, ['#991B1B', '#450A0A', '#E5B85B'], 28, 1.3, 'shard');
        }
      } else if (state.phase === 'shatter') {
        const dur = 0.46;
        state.dissolveProgress = Math.min(1, state.phaseTimer / dur);
        if (state.phaseTimer >= dur) {
          state.phase = 'victory';
          state.phaseTimer = 0;
          state.dissolveProgress = 1;
          state.floats = [];
          state.slashes = [];
          state.starbursts = [];
          audio?.play('victory');
          haptics?.trigger('victory');
          spawnRing(layout.bossCenter.x, layout.bossCenter.y, '#4EDEA3', 108, 3.5);
          spawnBurst(layout.bossCenter.x, layout.bossCenter.y, ['#FEF08A', '#4EDEA3', '#F4C860'], 30, 1.15, 'spark');
        }
      }
    },

    onPointerDown(point) {
      if (pointInRect(point.x, point.y, state.buttons.muteHit)) {
        audio?.toggleMute();
        audio?.play('click');
        haptics?.trigger('tap');
        return;
      }
      if (state.phase === 'idle') {
        if (
          pointInRect(point.x, point.y, state.buttons.primaryBtn) ||
          pointInRect(point.x, point.y, state.buttons.whetstoneCard) ||
          pointInRect(point.x, point.y, state.buttons.centerSlotHit)
        ) {
          triggerFeedShowcase();
          return;
        }
      }
      if (state.phase === 'victory') {
        if (pointInRect(point.x, point.y, state.buttons.detailBtn)) {
          audio?.play('click');
          haptics?.trigger('tap');
          switchScene('detail', { fromFeed: true });
          return;
        }
        if (pointInRect(point.x, point.y, state.buttons.resetBtn)) {
          audio?.play('click');
          haptics?.trigger('tap');
          reset();
        }
      }
    },

    render(ctx, viewport) {
      const w = viewport.logicalWidth;
      const h = viewport.logicalHeight;
      const layout = getLayout(viewport);
      const cx = layout.contentCenterX;
      state.buttons = {
        muteHit: layout.muteHit,
        primaryBtn: layout.primaryBtn,
        whetstoneCard: layout.whetstoneCard,
        centerSlotHit: layout.centerSlotHit,
        detailBtn: layout.detailBtn,
        resetBtn: layout.resetBtn,
      };

      ctx.save();
      if (state.shakeTimer > 0 && state.shakeMag > 0) {
        const decay = Math.min(1, state.shakeTimer / 0.25);
        const mag = state.shakeMag * decay;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Obsidian & Bronze Background with warm torch ambience
      drawObsidianBackground(ctx, w, h, state.time);
      drawAmbientEmbers(ctx, 0, 20, w, h - 40, state.time, 14);

      // Minimal obsidian mute toggle button (pure Canvas vector speaker, >=44x44)
      const muted = audio ? audio.isMuted() : false;
      drawObsidianPanel(ctx, layout.muteBtn.x, layout.muteBtn.y, layout.muteBtn.w, layout.muteBtn.h, 11, {
        fill: muted ? 'rgba(18, 22, 33, 0.72)' : 'rgba(24, 30, 44, 0.88)',
        border: muted ? 'rgba(255, 255, 255, 0.06)' : 'rgba(197, 155, 73, 0.28)',
      });
      drawVectorSpeaker(
        ctx,
        layout.muteBtn.x + layout.muteBtn.w / 2,
        layout.muteBtn.y + layout.muteBtn.h / 2,
        17,
        muted,
        muted ? '#64748B' : '#E2E8F0'
      );

      // Top Subtitle Pill & Hero Headline (truly centered at screenCenterX = 195)
      const topPill = layout.topPill;
      drawObsidianPanel(ctx, topPill.x, topPill.y, topPill.w, topPill.h, 13, {
        fill: 'rgba(18, 22, 33, 0.84)',
        border: 'rgba(229, 184, 91, 0.3)',
      });
      ctx.fillStyle = THEME.goldTier;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawFittedText(
        ctx,
        '背包策略 · 轻度肉鸽',
        layout.screenCenterX,
        topPill.y + topPill.h / 2,
        topPill.w - 18,
        11.5,
        9,
        '700'
      );

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawFittedText(ctx, '一格连携，暴击秒杀魔龙', layout.screenCenterX, layout.headlineY, w - 32, 19.5, 14, '800');
      ctx.restore();

      // Core Stage: Antique Bronze 3x3 Backpack Container (with micro-shake on Whetstone lock-in)
      ctx.save();
      if (state.gridShakeTimer > 0) {
        const gmag = (state.gridShakeTimer / 0.22) * 5;
        ctx.translate((Math.random() - 0.5) * gmag, (Math.random() - 0.5) * gmag);
      }

      drawBronzeFrame(
        ctx,
        layout.gridX - 14,
        layout.gridY - 10,
        layout.cellSize * 3 + 28,
        layout.cellSize * 3 + 20,
        16,
        {
          fill: 'rgba(11, 15, 24, 0.96)',
          border: state.whetstonePlaced ? THEME.goldTier : THEME.bronzeFrame,
          borderDark: THEME.bronzeFrameDark,
          lineWidth: state.whetstonePlaced ? 2.0 : 1.8,
          clasps: true,
        }
      );

      // 3x3 showcase stitched leather grid cells
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 3; c += 1) {
          const cx = layout.gridX + c * layout.cellSize;
          const cy = layout.gridY + r * layout.cellSize;
          const isCenter = r === 1 && c === 1;
          drawStitchedLeatherCell(ctx, cx + 3, cy + 3, layout.cellSize - 6, layout.cellSize - 6, 9);
          if (isCenter) {
            const pulse = 0.55 + 0.45 * Math.sin(state.time * 4.5);
            fillRoundRect(
              ctx,
              cx + 3,
              cy + 3,
              layout.cellSize - 6,
              layout.cellSize - 6,
              9,
              `rgba(244, 200, 96, ${0.1 + pulse * 0.1})`,
              `rgba(244, 200, 96, ${0.55 + pulse * 0.4})`,
              2
            );
          }
        }
      }

      // Idle center slot: pulsing golden summoning circle + flowing directional motes
      if (!state.whetstonePlaced && state.phase !== 'flying') {
        const scx = layout.centerSlot.x + layout.cellSize / 2;
        const scy = layout.centerSlot.y + layout.cellSize / 2;
        const pulse = 0.55 + 0.45 * Math.sin(state.time * 4.8);
        ctx.save();
        ctx.strokeStyle = `rgba(253, 224, 71, ${0.35 + pulse * 0.45})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(scx, scy, 19 + pulse * 2.5, state.time * 0.9, state.time * 0.9 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.globalAlpha = 0.72 + pulse * 0.28;
        ctx.fillStyle = '#FEF08A';
        ctx.font = font(11, '800');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('放入', scx, scy - 6);
        ctx.font = font(10, '700');
        ctx.fillText('连携', scx, scy + 8);
        ctx.restore();
      }

      // Back-layer resonance aura, beams & restrained starburst (strictly beneath tile text & stars)
      if (state.whetstonePlaced) {
        const scx = layout.centerSlot.x + layout.cellSize / 2;
        const scy = layout.centerSlot.y + layout.cellSize / 2;
        const lcx = layout.leftSword.x + layout.cellSize / 2;
        const rcx = layout.rightSword.x + layout.cellSize / 2;

        for (const ring of state.rings) {
          if (ring.layer !== 'grid_back') continue;
          ctx.save();
          ctx.globalAlpha = Math.max(0, (ring.life / ring.maxLife) * 0.72);
          ctx.strokeStyle = ring.color;
          ctx.lineWidth = ring.lineWidth || 2.8;
          ctx.shadowColor = ring.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Restrained outer border pulse halo around Whetstone cell (strictly behind tile artwork)
        const borderPulse = 0.55 + 0.45 * Math.sin(state.time * 8);
        fillRoundRect(
          ctx,
          layout.centerSlot.x - 3,
          layout.centerSlot.y - 3,
          layout.centerSlot.w + 6,
          layout.centerSlot.h + 6,
          12,
          `rgba(245, 158, 11, ${0.14 + borderPulse * 0.14})`,
          `rgba(250, 204, 21, ${0.48 + borderPulse * 0.36})`,
          2
        );

        drawRuneAuraRing(ctx, lcx, scy, 31, state.time, {
          primary: '#F4C860',
          secondary: '#FEF08A',
          glowColor: 'rgba(244, 200, 96, 0.24)',
          alpha: 0.56,
          speed: 1.15,
          motes: 4,
        });
        drawRuneAuraRing(ctx, rcx, scy, 31, state.time, {
          primary: '#F4C860',
          secondary: '#FEF08A',
          glowColor: 'rgba(244, 200, 96, 0.24)',
          alpha: 0.56,
          speed: -1.15,
          motes: 4,
        });

        drawEnergyBeam(ctx, scx, scy, lcx, scy, state.time);
        drawEnergyBeam(ctx, scx, scy, rcx, scy, state.time);
      }

      // High-tier backpack items: 2x Tier-3 Short Swords flanking the center slot (with charge scale pop)
      const buffed = state.whetstonePlaced;
      const drawScaledTile = (rect, itemId, tier, scale, opts) => {
        ctx.save();
        if (scale !== 1) {
          const cx = rect.x + rect.w / 2;
          const cy = rect.y + rect.h / 2;
          ctx.translate(cx, cy);
          ctx.scale(scale, scale);
          ctx.translate(-cx, -cy);
        }
        drawPlacedItemTile(ctx, rect, itemId, tier, opts);
        ctx.restore();
      };

      drawScaledTile(layout.leftSword, 'short_sword', 3, state.swordScale[0], {
        buffed,
        synergyCount: buffed ? 1 : 0,
        flashAlpha: state.swordFlash[0],
        time: state.time,
      });
      drawScaledTile(layout.rightSword, 'short_sword', 3, state.swordScale[1], {
        buffed,
        synergyCount: buffed ? 1 : 0,
        flashAlpha: state.swordFlash[1],
        time: state.time,
      });

      // Decorative high-tier support items in corners (Hourglass + Money Pouch)
      drawPlacedItemTile(
        ctx,
        { x: layout.gridX, y: layout.gridY, w: layout.cellSize, h: layout.cellSize },
        'hourglass',
        2,
        { opacity: 0.94, time: state.time }
      );
      drawPlacedItemTile(
        ctx,
        { x: layout.gridX + layout.cellSize * 2, y: layout.gridY, w: layout.cellSize, h: layout.cellSize },
        'money_pouch',
        2,
        { opacity: 0.94, time: state.time }
      );

      // Center awakened ★★★ Whetstone tile + zero-overlap buff micro-capsules
      if (state.whetstonePlaced) {
        const lcx = layout.leftSword.x + layout.cellSize / 2;
        const rcx = layout.rightSword.x + layout.cellSize / 2;
        drawPlacedItemTile(ctx, layout.centerSlot, 'whetstone', 3, {
          buffed: true,
          synergyCount: 2,
          time: state.time,
        });

        // Sleek zero-overlap buff micro-capsules anchored cleanly below each awakened sword (inside empty row 2)
        const pillY = layout.leftSword.y + layout.cellSize + 8;
        const pillW = 76;
        const pillH = 20;
        for (const pxCenter of [lcx + 6, rcx - 6]) {
          fillRoundRect(
            ctx,
            pxCenter - pillW / 2,
            pillY,
            pillW,
            pillH,
            10,
            'rgba(42, 22, 10, 0.92)',
            'rgba(250, 204, 21, 0.78)',
            1.1
          );
          ctx.fillStyle = '#FEF08A';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          drawFittedText(
            ctx,
            `+${FEED_WHETSTONE_DMG_PCT}%伤/+${FEED_WHETSTONE_CRIT_PCT}%暴`,
            pxCenter,
            pillY + pillH / 2 + 0.5,
            pillW - 8,
            9.5,
            8,
            '800'
          );
        }
      }
      ctx.restore();

      // Directional flowing golden light motes from Whetstone card -> Center slot during idle
      if (state.phase === 'idle') {
        const startX = layout.whetstoneCard.x + 40;
        const startY = layout.whetstoneCard.y + 6;
        const endX = layout.centerSlot.x + layout.cellSize / 2;
        const endY = layout.centerSlot.y + layout.cellSize + 2;
        ctx.save();
        for (let i = 0; i < 4; i += 1) {
          const prog = (state.time * 0.85 + i * 0.25) % 1;
          const mx = startX + (endX - startX) * prog;
          const my = startY + (endY - startY) * prog - Math.sin(prog * Math.PI) * 14;
          const alpha = Math.sin(prog * Math.PI) * 0.85;
          ctx.fillStyle = `rgba(254, 240, 138, ${alpha})`;
          ctx.shadowColor = '#FACC15';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(mx, my, 2.2 + Math.sin(prog * Math.PI) * 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Mid Strip: Idle Floating Whetstone Card (>=88px tall) -> Active Resonance / Damage Ticker Strip
      if (!state.whetstonePlaced) {
        drawObsidianPanel(
          ctx,
          layout.whetstoneCard.x,
          layout.whetstoneCard.y,
          layout.whetstoneCard.w,
          layout.whetstoneCard.h,
          14,
          {
            fill: THEME.obsidianPanel,
            border: 'rgba(229, 184, 91, 0.34)',
          }
        );

        // Periodic shimmer sweep across the idle whetstone card
        ctx.save();
        roundRectPath(
          ctx,
          layout.whetstoneCard.x + 1,
          layout.whetstoneCard.y + 1,
          layout.whetstoneCard.w - 2,
          layout.whetstoneCard.h - 2,
          13
        );
        ctx.clip();
        const cardCycle = (state.time * 0.45) % 3.0;
        if (cardCycle < 1.0) {
          const sx = layout.whetstoneCard.x - 30 + cardCycle * (layout.whetstoneCard.w + 60);
          const sheen = ctx.createLinearGradient(sx - 24, layout.whetstoneCard.y, sx + 24, layout.whetstoneCard.y + layout.whetstoneCard.h);
          sheen.addColorStop(0, 'rgba(255,255,255,0)');
          sheen.addColorStop(0.5, 'rgba(253, 230, 138, 0.12)');
          sheen.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = sheen;
          ctx.fillRect(layout.whetstoneCard.x, layout.whetstoneCard.y, layout.whetstoneCard.w, layout.whetstoneCard.h);
        }
        ctx.restore();

        const hoverBob = Math.sin(state.time * 3.8) * 2.5;
        const iconBox = {
          x: layout.whetstoneCard.x + 12,
          y: layout.whetstoneCard.y + 16 + hoverBob,
          w: 56,
          h: 56,
        };
        if (state.phase === 'idle') {
          drawPlacedItemTile(ctx, iconBox, 'whetstone', 3, { buffed: true, showName: false, time: state.time });
        }

        const textX = layout.whetstoneCard.x + 78;
        const textMaxW = layout.whetstoneCard.w - 88;

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = THEME.goldTier;
        drawFittedText(ctx, '暴击磨刀石 ★★★', textX, layout.whetstoneCard.y + 23, textMaxW - 60, 14, 11, '800');

        // Pure in-game mechanism status pill top-right
        fillRoundRect(
          ctx,
          layout.whetstoneCard.x + layout.whetstoneCard.w - 64,
          layout.whetstoneCard.y + 13,
          54,
          20,
          10,
          'rgba(229, 184, 91, 0.18)',
          'rgba(244, 200, 96, 0.55)',
          1
        );
        ctx.fillStyle = '#FEF08A';
        ctx.font = font(10, '800');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('可放入', layout.whetstoneCard.x + layout.whetstoneCard.w - 37, layout.whetstoneCard.y + 23.5);

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#E2E8F0';
        drawFittedText(
          ctx,
          `十字武器：伤害 +${FEED_WHETSTONE_DMG_PCT}% · 暴击 +${FEED_WHETSTONE_CRIT_PCT}%`,
          textX,
          layout.whetstoneCard.y + 47,
          textMaxW,
          11.5,
          9.5,
          '600'
        );
        ctx.fillStyle = '#94A3B8';
        drawFittedText(ctx, '放入中格，同时激活左右双剑连携', textX, layout.whetstoneCard.y + 68, textMaxW, 10.5, 9, '500');
      } else {
        // Sleek Dynamic Resonance & Damage Ticker Strip
        const stripX = layout.whetstoneCard.x;
        const stripY = layout.whetstoneCard.y + 14;
        const stripW = layout.whetstoneCard.w;
        const stripH = 60;
        drawObsidianPanel(ctx, stripX, stripY, stripW, stripH, 14, {
          fill: state.phase === 'victory' ? 'rgba(10, 44, 34, 0.88)' : 'rgba(28, 18, 14, 0.92)',
          border: state.phase === 'victory' ? 'rgba(78, 222, 163, 0.52)' : 'rgba(244, 200, 96, 0.52)',
        });

        // Left resonance badge + status copy (strictly consistent with bottom status bar)
        const statusTitle =
          state.phase === 'synergy'
            ? '金光共鸣充能中！双剑暴击倍率激增'
            : state.phase === 'shatter'
            ? '4 段重斩斩杀达成！猩红魔龙崩碎中…'
            : state.phase === 'victory'
            ? '连携暴击清场！4 段重斩溢出秒杀 Boss'
            : state.comboCount > 0
            ? `双剑连携爆发中 · 第 ${state.comboCount} 段重斩`
            : '双剑连携爆发启动！';

        ctx.fillStyle = state.phase === 'victory' ? '#6EE7B7' : '#FEF08A';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        drawFittedText(ctx, statusTitle, stripX + 14, stripY + 20, stripW - 104, 12.5, 10, '800');

        // Right live total damage counter pill
        fillRoundRect(
          ctx,
          stripX + stripW - 84,
          stripY + 9,
          72,
          22,
          11,
          state.phase === 'victory' ? 'rgba(16, 185, 129, 0.25)' : 'rgba(234, 88, 12, 0.28)',
          state.phase === 'victory' ? '#4EDEA3' : '#FACC15',
          1.1
        );
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        drawFittedText(ctx, `总伤 ${state.totalDamage}`, stripX + stripW - 48, stripY + 20.5, 64, 11, 9, '800');

        // Glowing charge / overkill bar along bottom of strip
        const chargeRatio =
          state.phase === 'synergy'
            ? Math.min(1, state.phaseTimer / 0.45)
            : Math.min(1, state.totalDamage / 240);
        drawBar(
          ctx,
          stripX + 14,
          stripY + 39,
          stripW - 28,
          9,
          chargeRatio,
          state.phase === 'victory' ? '#10B981' : '#F59E0B',
          'rgba(9, 13, 22, 0.9)',
          4.5
        );
      }

      // ============================================================
      // BOSS DUNGEON STAGE (Expanded dramatic arena for Winged Crimson Dragon!)
      // ============================================================
      const bc = layout.bossCard;
      drawObsidianPanel(ctx, bc.x, bc.y, bc.w, bc.h, 18, {
        fill: 'rgba(16, 10, 16, 0.96)',
        surface: 'dungeon_brick',
        border: state.phase === 'victory' ? 'rgba(78, 222, 163, 0.45)' : 'rgba(220, 38, 38, 0.36)',
        lineWidth: 1.4,
      });

      // Atmospheric crimson dungeon furnace spotlight behind Boss
      ctx.save();
      roundRectPath(ctx, bc.x + 1, bc.y + 1, bc.w - 2, bc.h - 2, 17);
      ctx.clip();
      const bossGlow = ctx.createRadialGradient(
        layout.bossCenter.x,
        layout.bossCenter.y - 4,
        10,
        layout.bossCenter.x,
        layout.bossCenter.y - 4,
        152
      );
      bossGlow.addColorStop(
        0,
        state.phase === 'victory' ? 'rgba(16, 185, 129, 0.24)' : 'rgba(220, 38, 38, 0.36)'
      );
      bossGlow.addColorStop(
        0.55,
        state.phase === 'victory' ? 'rgba(6, 95, 70, 0.12)' : 'rgba(127, 29, 29, 0.16)'
      );
      bossGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bossGlow;
      ctx.fillRect(bc.x, bc.y, bc.w, bc.h);
      ctx.restore();

      // Continuous rising molten sparks & abyssal lava floor fissures in Boss arena
      if (state.phase !== 'victory') {
        drawLavaFissures(
          ctx,
          layout.bossCenter.x,
          layout.bossCenter.y + 42,
          bc.w - 36,
          state.time,
          Math.max(0, 1 - state.dissolveProgress * 1.1)
        );
      }
      drawAmbientEmbers(ctx, bc.x, bc.y, bc.w, bc.h, state.time * 1.35, 22);

      // Top Header inside Boss Stage: Boss Tag + Name (Left) & Elastic COMBO Counter (Right)
      fillRoundRect(ctx, bc.x + 10, bc.y + 10, 90, 18, 9, 'rgba(153, 27, 27, 0.52)', 'rgba(248, 113, 113, 0.45)', 1);
      ctx.fillStyle = '#FECACA';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawFittedText(ctx, '第 10 波关底 Boss', bc.x + 55, bc.y + 19.5, 80, 9.5, 7.5, '800');

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 4;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = font(16, '800');
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('猩红魔龙', bc.x + 108, bc.y + 19.5);
      ctx.restore();

      // Elastic COMBO x1 -> x4 Counter (top-right of Boss arena, strictly inside bc safe bounds)
      if (state.comboCount > 0) {
        const badge = computeFeedComboBadgeLayout(bc, state.comboPop);
        ctx.save();
        ctx.translate(badge.cx, badge.cy);
        ctx.scale(badge.popScale, badge.popScale);
        fillRoundRect(
          ctx,
          -badge.baseW / 2,
          -badge.baseH / 2,
          badge.baseW,
          badge.baseH,
          10,
          'rgba(180, 83, 9, 0.88)',
          '#FEF08A',
          1.6
        );
        ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
        ctx.shadowBlur = 4;
        ctx.fillStyle = '#FFFBEB';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawFittedText(ctx, `连击 ×${state.comboCount}`, 0, 1, badge.baseW - 10, 11.5, 9, '900');
        ctx.restore();
      }

      // Commanding Winged Crimson Dragon Lord (or Shatter Dissolve -> Gilded Victory Banner!)
      if (state.phase !== 'victory') {
        drawEnemyAvatar(
          ctx,
          {
            kind: 'boss',
            hitFlash: state.bossHitFlash,
            enrageStacks: state.phase === 'combat' ? 1 : 0,
          },
          layout.bossCenter.x,
          layout.bossCenter.y - 4,
          49,
          {
            time: state.time,
            knockbackX: state.bossKnockX,
            knockbackY: state.bossKnockY,
            showMagicCircle: true,
            dissolveProgress: state.dissolveProgress,
          }
        );
      } else {
        // Gilded Victory Emblem Banner smoothly revealed inside Boss Stage!
        const reveal = Math.min(1, state.phaseTimer / 0.32);
        const bannerScale = 0.82 + 0.18 * easeOutBack(reveal);
        ctx.save();
        ctx.translate(layout.bossCenter.x, layout.bossCenter.y - 4);
        ctx.scale(bannerScale, bannerScale);
        ctx.globalAlpha = reveal;

        // Radiant emerald-gold victory halo
        const vHalo = ctx.createRadialGradient(0, 0, 8, 0, 0, 114);
        vHalo.addColorStop(0, 'rgba(244, 200, 96, 0.36)');
        vHalo.addColorStop(0.55, 'rgba(16, 185, 129, 0.18)');
        vHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = vHalo;
        ctx.beginPath();
        ctx.arc(0, 0, 114, 0, Math.PI * 2);
        ctx.fill();

        // Gilded crest ribbon panel
        drawBronzeFrame(ctx, -132, -48, 264, 96, 16, {
          fill: 'rgba(12, 24, 22, 0.94)',
          border: THEME.gold,
          borderDark: THEME.goldMuted,
          lineWidth: 1.8,
          clasps: true,
        });

        // Vector crown medallion
        ctx.fillStyle = 'rgba(180, 83, 9, 0.42)';
        ctx.strokeStyle = THEME.gold;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, -23, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawVectorCrown(ctx, 0, -22, 17, THEME.goldBright);

        ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        ctx.shadowBlur = 4;
        ctx.fillStyle = '#FEF08A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawFittedText(ctx, '魔龙已斩杀 · 连携清场！', 0, 9, 240, 17.5, 13, '900');

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#6EE7B7';
        drawFittedText(ctx, `4 段连斩 · 总伤 ${state.totalDamage}`, 0, 31, 240, 11.5, 9.5, '700');
        ctx.restore();
      }

      // Bottom of Boss Stage: Wide High-Contrast Boss HP Bar with Platinum-Gold Damage Trail
      const hpBarX = bc.x + 16;
      const hpBarY = bc.y + bc.h - 32;
      const hpBarW = bc.w - 32;
      drawBar(
        ctx,
        hpBarX,
        hpBarY,
        hpBarW,
        20,
        state.bossHp / state.bossMaxHp,
        state.bossHp <= 0 ? '#10B981' : '#DC2626',
        'rgba(9, 13, 22, 0.94)',
        9,
        {
          trailRatio: state.bossHp <= 0 ? 0 : state.bossTrailHp / state.bossMaxHp,
          trailColor: '#FEF08A',
        }
      );
      ctx.save();
      const bossHpLabel =
        state.bossHp <= 0
          ? `猩红魔龙已斩杀 · 总伤 ${state.totalDamage} / 240`
          : `生命 ${state.bossHp} / ${state.bossMaxHp}`;
      ctx.font = font(11, '800');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(9, 13, 22, 0.90)';
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.strokeText(bossHpLabel, hpBarX + hpBarW / 2, hpBarY + 10.5);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(bossHpLabel, hpBarX + hpBarW / 2, hpBarY + 10.5);
      ctx.restore();

      // Flying Whetstone interpolation (curved Bezier arc!)
      if (state.phase === 'flying') {
        const t = Math.min(1, state.phaseTimer / 0.36);
        const eased = easeOutBack(t);
        const startX = layout.whetstoneCard.x + 12;
        const startY = layout.whetstoneCard.y + 16;
        const ctrlX = startX - 42;
        const ctrlY = (startY + layout.centerSlot.y) * 0.5 - 12;
        const inv = 1 - Math.min(1, t);
        const curX = inv * inv * startX + 2 * inv * t * ctrlX + t * t * layout.centerSlot.x;
        const curY = inv * inv * startY + 2 * inv * t * ctrlY + t * t * layout.centerSlot.y;
        const scale = 1 + Math.sin(Math.min(1, eased) * Math.PI) * 0.25;
        ctx.save();
        ctx.translate(curX + layout.cellSize / 2, curY + layout.cellSize / 2);
        ctx.scale(scale, scale);
        drawPlacedItemTile(
          ctx,
          { x: -layout.cellSize / 2, y: -layout.cellSize / 2, w: layout.cellSize, h: layout.cellSize },
          'whetstone',
          3,
          { buffed: true, time: state.time }
        );
        ctx.restore();
      }

      // Shockwave rings (grid_back rings already rendered beneath tiles)
      for (const ring of state.rings) {
        if (ring.layer === 'grid_back') continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, ring.life / ring.maxLife);
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.lineWidth || 3;
        ctx.shadowColor = ring.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Tapered Razor Crescent Sword-Qi Slash VFX (Additive Glow)
      for (const slash of state.slashes) {
        const progress = 1 - Math.max(0, slash.life / slash.maxLife);
        drawCrescentSlash(ctx, slash.x, slash.y, slash.radius, slash.angle, progress, {
          outerColor: slash.outerColor,
          midColor: slash.midColor,
          thickness: slash.thickness,
          flip: slash.flip,
          sweep: slash.sweep || 1.95,
          alpha: Math.min(1, (slash.life / slash.maxLife) * 1.45),
        });
      }

      // Multi-pointed Radial Impact Starbursts & Speed Lines (Additive Glow; grid_back already rendered under tiles)
      for (const sb of state.starbursts) {
        if (sb.layer === 'grid_back') continue;
        const progress = 1 - Math.max(0, sb.life / sb.maxLife);
        drawImpactStarburst(ctx, sb.x, sb.y, sb.radius, progress, {
          outerColor: sb.outerColor,
          midColor: sb.midColor,
          spikes: sb.spikes || 10,
          speedLines: sb.speedLines || 8,
          alpha: Math.min(1, (sb.life / sb.maxLife) * 1.35),
        });
      }

      // Particles (sparks & shattered crimson dragon scales)
      for (const p of state.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.translate(p.x, p.y);
        ctx.fillStyle = p.color;
        if (p.shape === 'shard') {
          ctx.rotate(p.rot || 0);
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.72, 0);
          ctx.lineTo(0, p.size * 0.85);
          ctx.lineTo(-p.size * 0.72, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Elastic Popping Floating Damage Texts (bold dark stroke, clamped inside Boss card)
      for (const f of state.floats) {
        ctx.save();
        const clamped = computeClampedFloatDrawParams(ctx, f, bc, 10);
        ctx.translate(clamped.x, f.y);
        ctx.scale(clamped.scale, clamped.scale);
        ctx.globalAlpha = Math.min(1, (f.life / (f.maxLife || 0.8)) * 1.6);
        ctx.font = font(f.size, '900');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 5.6;
        ctx.lineJoin = 'round';
        ctx.strokeText(f.text, 0, 0);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, 0, 0);
        ctx.restore();
      }

      // Bottom CTA Area: Shimmering Molten Forged CTA (Idle) / Side-by-Side 88x88 Replay + Emerald-Gold CTA (Victory)
      if (state.phase === 'idle') {
        const pulse = 0.75 + 0.25 * Math.sin(state.time * 3.8);
        drawButton(ctx, layout.primaryBtn, '放入磨刀石并开战', {
          bg: THEME.moltenTop,
          bgEnd: THEME.moltenBot,
          border: THEME.gold,
          innerBorder: 'rgba(254, 240, 138, 0.32)',
          fontSize: 18,
          radius: 16,
          glow: `rgba(217, 119, 6, ${0.42 * pulse})`,
          bevelColor: THEME.moltenBevel,
          bevelHeight: 4,
          topHighlight: 'rgba(255, 231, 184, 0.56)',
          shimmerTime: state.time,
          leftIcon: 'crossed_swords',
          subLabel: '激活双剑连携 · 4 段重斩斩杀魔龙',
        });
      } else if (state.phase === 'victory') {
        // Left 88x88 forged iron Replay button (vector refresh icon + label)
        drawButton(ctx, layout.resetBtn, '', {
          bg: THEME.ironPanel,
          bgEnd: THEME.ironPanelDark,
          border: 'rgba(197, 155, 73, 0.32)',
          innerBorder: 'rgba(226, 232, 240, 0.12)',
          radius: 16,
          bevelColor: THEME.ironBevel,
          bevelHeight: 4,
        });
        const rCx = layout.resetBtn.x + layout.resetBtn.w / 2;
        const rCy = layout.resetBtn.y + (layout.resetBtn.h - 4) / 2;
        drawVectorRefresh(ctx, rCx, rCy - 12, 22, '#E2E8F0');
        ctx.fillStyle = '#CBD5E1';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawFittedText(ctx, '再看演示', rCx, rCy + 17, layout.resetBtn.w - 12, 12, 10, '700');

        // Right wide emerald-gold primary CTA (210x88 >= 88x88)
        drawButton(ctx, layout.detailBtn, '进入完整 10 波冒险 ▸', {
          bg: THEME.emeraldForgeTop,
          bgEnd: THEME.emeraldForgeBot,
          border: THEME.gold,
          innerBorder: 'rgba(253, 230, 138, 0.34)',
          fontSize: 16,
          radius: 16,
          glow: 'rgba(16, 185, 129, 0.5)',
          bevelColor: THEME.emeraldForgeBevel,
          bevelHeight: 4,
          topHighlight: 'rgba(229, 184, 91, 0.52)',
          shimmerTime: state.time,
          leftIcon: 'crossed_swords',
          subLabel: '5×5 扩格背包 · 遗物与升阶',
        });
      } else {
        // High-energy active combat status bar (no dead gray button!)
        const activePulse = 0.65 + 0.35 * Math.sin(state.time * 12);
        drawObsidianPanel(ctx, layout.primaryBtn.x, layout.primaryBtn.y + 15, layout.primaryBtn.w, 58, 15, {
          fill: 'rgba(38, 16, 12, 0.92)',
          border: `rgba(250, 204, 21, ${0.45 + activePulse * 0.4})`,
          lineWidth: 1.5,
        });
        ctx.fillStyle = '#FEF08A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const bottomStatusText =
          state.phase === 'flying'
            ? '暴击磨刀石放入中…'
            : state.phase === 'synergy'
            ? '双剑共鸣充能中…'
            : state.phase === 'shatter'
            ? '猩红魔龙溃散中…'
            : state.comboCount > 0
            ? `连携重斩爆发中 · ${state.comboCount} 连击`
            : '双剑连携爆发启动！';
        drawFittedText(
          ctx,
          bottomStatusText,
          cx,
          layout.primaryBtn.y + 44,
          layout.primaryBtn.w - 24,
          15.5,
          12,
          '800'
        );
      }

      // Cinematic Vignette Focus + Gold-Crimson Edge Impact Flash
      if (state.vignetteFlash > 0) {
        drawScreenEdgeFlash(ctx, w, h, Math.min(1, state.vignetteFlash), {
          edgeColor: 'rgba(220, 38, 38, 1)',
          midColor: 'rgba(250, 204, 21, 1)',
          vignetteDark: 0.48,
          borderWidth: 16,
        });
      }

      ctx.restore();
    },
  };
}
