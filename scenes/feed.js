import {
  drawAmbientEmbers,
  drawBar,
  drawBronzeFrame,
  drawButton,
  drawCrescentSlash,
  drawFittedText,
  drawObsidianBackground,
  drawObsidianPanel,
  drawStitchedLeatherCell,
  drawVectorCrown,
  drawVectorSpeaker,
  fillRoundRect,
  font,
  pointInRect,
  roundRectPath,
} from '../src/ui/canvasUtils.js';
import { THEME } from '../src/ui/artAssets.js';
import { drawEnemyAvatar, drawPlacedItemTile } from '../src/ui/itemRenderer.js';
import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from '../src/runtime/viewport.js';

export const FEED_COMBO_HITS = [
  { t: 0.06, dmg: 52, sword: 0, combo: 1, label: '-52 暴击!', fx: 108, fy: 454, angle: -0.58, flip: 1, hitStop: 0.045 },
  { t: 0.28, dmg: 68, sword: 1, combo: 2, label: '-68 连携追击!', fx: 278, fy: 468, angle: 0.62, flip: -1, hitStop: 0.048 },
  { t: 0.50, dmg: 84, sword: 0, combo: 3, label: '-84 狂暴暴击!', fx: 112, fy: 504, angle: -0.35, flip: 1, hitStop: 0.055 },
  { t: 0.74, dmg: 126, sword: 1, combo: 4, label: '-126 终结一击!!', fx: 195, fy: 448, angle: 0.22, flip: -1, hitStop: 0.065, finisher: true },
];

export function getFeedLayout(viewport = { logicalWidth: LOGICAL_WIDTH, logicalHeight: LOGICAL_HEIGHT }) {
  const w = viewport.logicalWidth;
  const cellSize = 62;
  const gridW = cellSize * 3;
  const gridX = Math.round((w - gridW) / 2);
  const gridY = 102;

  const cardW = 318;
  const cardX = Math.round((w - cardW) / 2);
  const cardY = 308;
  const cardH = 74;

  const bossCardW = 342;
  const bossCardX = Math.round((w - bossCardW) / 2);
  const bossCardY = 392;
  const bossCardH = 222;

  return {
    gridX,
    gridY,
    cellSize,
    muteBtn: { x: 14, y: 24, w: 44, h: 44 },
    muteHit: { x: 10, y: 24, w: 52, h: 44 },
    centerSlot: {
      x: gridX + cellSize,
      y: gridY + cellSize,
      w: cellSize,
      h: cellSize,
    },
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
    bossCenter: { x: Math.round(w / 2), y: bossCardY + 114 },
    // Douyin Feed single-click hot-zone >= 88x88 logical px, centered inside safe area
    primaryBtn: { x: 36, y: 626, w: w - 72, h: 88 },
    detailBtn: { x: 36, y: 626, w: w - 72, h: 88 },
    resetBtn: { x: 96, y: 724, w: w - 192, h: 46 },
  };
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function drawEnergyBeam(ctx, x1, y1, x2, y2, time) {
  ctx.save();
  const pulse = 0.78 + 0.22 * Math.sin(time * 18);
  // Outer molten-gold glow beam
  ctx.strokeStyle = `rgba(251, 146, 60, ${0.55 * pulse})`;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.shadowColor = '#F59E0B';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Mid bright gold stream
  ctx.strokeStyle = `rgba(254, 240, 138, ${0.9 * pulse})`;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Inner electric lightning arc
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.shadowBlur = 6;
  ctx.beginPath();
  const segs = 5;
  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const bx = x1 + (x2 - x1) * t;
    const by = y1 + (y2 - y1) * t;
    const jitter = i === 0 || i === segs ? 0 : Math.sin(time * 32 + i * 2.4) * 5.5;
    if (i === 0) ctx.moveTo(bx, by);
    else ctx.lineTo(bx, by + jitter);
  }
  ctx.stroke();
  ctx.restore();
}

export function createFeedScene({ switchScene, audio = null }) {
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
    whetstoneDrag: null, // { x, y, startX, startY, moved }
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
    state.whetstoneDrag = null;
  }

  function spawnRing(x, y, color, maxRadius = 64, lineWidth = 3.2) {
    state.rings.push({ x, y, color, radius: 10, maxRadius, lineWidth, life: 0.42, maxLife: 0.42 });
  }

  function spawnBurst(x, y, colors, count = 18, speedScale = 1, shape = 'spark') {
    const palette = Array.isArray(colors) ? colors : [colors];
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.42;
      const speed = (80 + Math.random() * 175) * speedScale;
      state.particles.push({
        x,
        y,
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

  function triggerFeedShowcase({ instantPlace = false } = {}) {
    if (state.phase !== 'idle') return;
    state.whetstoneDrag = null;
    if (instantPlace) {
      enterSynergyPhase();
    } else {
      state.phase = 'flying';
      state.phaseTimer = 0;
      audio?.play('place');
    }
  }

  function enterSynergyPhase() {
    const layout = getFeedLayout();
    const cx = layout.centerSlot.x + layout.cellSize / 2;
    const cy = layout.centerSlot.y + layout.cellSize / 2;
    state.phase = 'synergy';
    state.phaseTimer = 0;
    state.whetstonePlaced = true;
    state.gridShakeTimer = 0.22;
    state.swordFlash = [1, 1];
    state.swordScale = [1.18, 1.18];
    audio?.play('synergy_burst');
    spawnBurst(cx, cy, ['#FFFBEB', '#FDE047', '#F97316'], 30, 1.05, 'spark');
    spawnRing(cx, cy, '#FEF08A', 92, 4);
    spawnRing(cx, cy, '#F97316', 64, 2.5);
    state.floats.push(
      { x: layout.leftSword.x + layout.cellSize / 2, y: layout.leftSword.y - 6, text: '+35%伤 +15%暴', color: '#FEF08A', size: 12, life: 0.9, maxLife: 0.9, scale: 1.2 },
      { x: layout.rightSword.x + layout.cellSize / 2, y: layout.rightSword.y - 6, text: '+35%伤 +15%暴', color: '#FEF08A', size: 12, life: 0.9, maxLife: 0.9, scale: 1.2 }
    );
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

      // Delayed HP damage trail smoothly catches up to real Boss HP
      if (state.bossTrailHp > state.bossHp) {
        const diff = state.bossTrailHp - state.bossHp;
        state.bossTrailHp = Math.max(state.bossHp, state.bossTrailHp - Math.max(45, diff * 4.2) * dt);
      }

      // Spring-damped knockback recovery
      state.bossKnockX *= Math.pow(0.001, dt);
      state.bossKnockY *= Math.pow(0.001, dt);
      if (Math.abs(state.bossKnockX) < 0.2) state.bossKnockX = 0;
      if (Math.abs(state.bossKnockY) < 0.2) state.bossKnockY = 0;

      if (state.bossHitFlash > 0) state.bossHitFlash = Math.max(0, state.bossHitFlash - dt);
      if (state.vignetteFlash > 0) state.vignetteFlash = Math.max(0, state.vignetteFlash - dt * 2.2);
      if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
      if (state.gridShakeTimer > 0) state.gridShakeTimer = Math.max(0, state.gridShakeTimer - dt);
      if (state.comboPop > 0) state.comboPop = Math.max(0, state.comboPop - dt * 4.5);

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
        p.vx *= 0.94;
        p.vy *= 0.95;
        p.rot += (p.vrot || 0) * dt;
        if (p.life <= 0) state.particles.splice(i, 1);
      }

      for (let i = state.floats.length - 1; i >= 0; i -= 1) {
        const f = state.floats[i];
        f.life -= dt;
        f.y -= 28 * dt;
        if (f.scale > 1) {
          f.scale = Math.max(1, f.scale - dt * 2.6);
        }
        if (f.life <= 0) state.floats.splice(i, 1);
      }

      for (let i = state.slashes.length - 1; i >= 0; i -= 1) {
        state.slashes[i].life -= dt;
        if (state.slashes[i].life <= 0) state.slashes.splice(i, 1);
      }

      const layout = getFeedLayout();

      // Stage 1: Whetstone curved arc flight with stardust trail
      if (state.phase === 'flying') {
        const dur = 0.36;
        const t = Math.min(1, state.phaseTimer / dur);
        const startX = layout.whetstoneCard.x + 42;
        const startY = layout.whetstoneCard.y + 37;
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

          // Thick curved crescent sword-qi slash(es)
          state.slashes.push({
            x: bx + (hit.sword === 0 ? -8 : 8),
            y: by - 4,
            radius: hit.finisher ? 78 : 56 + hit.combo * 5,
            angle: hit.angle,
            flip: hit.flip,
            thickness: hit.finisher ? 22 : 14 + hit.combo * 1.8,
            outerColor: hit.finisher ? '#EF4444' : '#F97316',
            midColor: '#FACC15',
            life: hit.finisher ? 0.36 : 0.28,
            maxLife: hit.finisher ? 0.36 : 0.28,
          });
          if (hit.finisher) {
            // Crossed twin finisher crescent!
            state.slashes.push({
              x: bx,
              y: by - 2,
              radius: 82,
              angle: -0.78,
              flip: 1,
              thickness: 20,
              outerColor: '#DC2626',
              midColor: '#FEF08A',
              life: 0.38,
              maxLife: 0.38,
            });
          }

          spawnRing(bx, by, hit.finisher ? '#FEF08A' : '#FACC15', hit.finisher ? 112 : 68, hit.finisher ? 4.5 : 3);
          spawnBurst(bx, by, ['#FFFFFF', '#FEF08A', '#F97316'], hit.finisher ? 28 : 16, hit.finisher ? 1.35 : 1.0, 'spark');
          spawnBurst(bx, by, ['#DC2626', '#7F1D1D', '#F59E0B'], hit.finisher ? 18 : 8, 1.05, 'shard');

          state.floats.push({
            x: hit.fx,
            y: hit.fy,
            text: hit.label,
            color: hit.finisher ? '#FEF08A' : hit.combo >= 3 ? '#FDBA74' : '#FACC15',
            size: hit.finisher ? 22 : 15 + hit.combo,
            life: hit.finisher ? 1.05 : 0.8,
            maxLife: hit.finisher ? 1.05 : 0.8,
            scale: hit.finisher ? 1.55 : 1.35,
          });
        }

        if (state.combatStep >= FEED_COMBO_HITS.length && state.phaseTimer >= 1.02) {
          state.phase = 'shatter';
          state.phaseTimer = 0;
          state.dissolveProgress = 0;
          state.shakeTimer = 0.32;
          state.shakeMag = 13;
          state.vignetteFlash = 0.42;
          audio?.play('boss_shatter');
          spawnRing(bx, by, '#EF4444', 124, 4.5);
          spawnRing(bx, by, '#FEF08A', 92, 3.2);
          spawnBurst(bx, by, ['#FEF08A', '#F97316', '#EF4444', '#FFFFFF'], 44, 1.45, 'spark');
          spawnBurst(bx, by, ['#991B1B', '#450A0A', '#E5B85B'], 24, 1.25, 'shard');
        }
      } else if (state.phase === 'shatter') {
        const dur = 0.46;
        state.dissolveProgress = Math.min(1, state.phaseTimer / dur);
        if (state.phaseTimer >= dur) {
          state.phase = 'victory';
          state.phaseTimer = 0;
          state.dissolveProgress = 1;
          audio?.play('victory');
          spawnRing(layout.bossCenter.x, layout.bossCenter.y, '#4EDEA3', 105, 3.5);
          spawnBurst(layout.bossCenter.x, layout.bossCenter.y, ['#FEF08A', '#4EDEA3', '#F4C860'], 28, 1.1, 'spark');
        }
      }
    },

    onPointerDown(point) {
      if (pointInRect(point.x, point.y, state.buttons.muteHit)) {
        audio?.toggleMute();
        audio?.play('click');
        return;
      }
      if (state.phase === 'idle') {
        if (pointInRect(point.x, point.y, state.buttons.whetstoneCard)) {
          state.whetstoneDrag = {
            x: point.x,
            y: point.y,
            startX: point.x,
            startY: point.y,
            moved: false,
          };
          return;
        }
        if (
          pointInRect(point.x, point.y, state.buttons.primaryBtn) ||
          pointInRect(point.x, point.y, state.buttons.centerSlot)
        ) {
          triggerFeedShowcase();
          return;
        }
      }
      if (state.phase === 'victory') {
        if (pointInRect(point.x, point.y, state.buttons.detailBtn)) {
          audio?.play('click');
          switchScene('detail', { fromFeed: true });
          return;
        }
        if (pointInRect(point.x, point.y, state.buttons.resetBtn)) {
          audio?.play('click');
          reset();
        }
      }
    },

    onPointerMove(point) {
      if (!state.whetstoneDrag || state.phase !== 'idle') return;
      state.whetstoneDrag.x = point.x;
      state.whetstoneDrag.y = point.y;
      if (!state.whetstoneDrag.moved && Math.hypot(point.x - state.whetstoneDrag.startX, point.y - state.whetstoneDrag.startY) >= 8) {
        state.whetstoneDrag.moved = true;
      }
    },

    onPointerUp(point) {
      if (!state.whetstoneDrag || state.phase !== 'idle') return;
      const drag = state.whetstoneDrag;
      state.whetstoneDrag = null;
      if (!drag.moved) {
        // Simple tap on Whetstone card triggers the showcase smoothly
        triggerFeedShowcase();
        return;
      }
      // Dropped near the 3x3 backpack center slot -> instant slam-in resonance!
      const cs = state.buttons.centerSlot;
      const expandedCenter = cs
        ? { x: cs.x - 36, y: cs.y - 36, w: cs.w + 72, h: cs.h + 72 }
        : null;
      if (pointInRect(point.x, point.y, expandedCenter)) {
        triggerFeedShowcase({ instantPlace: true });
      }
    },

    onPointerCancel() {
      state.whetstoneDrag = null;
    },

    render(ctx, viewport) {
      const w = viewport.logicalWidth;
      const h = viewport.logicalHeight;
      const layout = getLayout(viewport);
      state.buttons = {
        muteHit: layout.muteHit,
        primaryBtn: layout.primaryBtn,
        whetstoneCard: layout.whetstoneCard,
        centerSlot: layout.centerSlot,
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

      // Top Subtitle Pill & Hero Headline
      drawObsidianPanel(ctx, 84, 28, w - 168, 26, 13, {
        fill: 'rgba(18, 22, 33, 0.84)',
        border: 'rgba(229, 184, 91, 0.3)',
      });
      ctx.fillStyle = THEME.goldTier;
      ctx.font = font(11, '700');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('背包流 Roguelike · 试玩体验', w / 2, 41);

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#F8FAFC';
      ctx.font = font(20, '800');
      ctx.fillText('一格连携，暴击秒杀魔龙', w / 2, 74);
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

      // Dual-layer golden electric resonance beams once Whetstone locks in
      if (state.whetstonePlaced) {
        const scx = layout.centerSlot.x + layout.cellSize / 2;
        const scy = layout.centerSlot.y + layout.cellSize / 2;
        drawEnergyBeam(ctx, scx, scy, layout.leftSword.x + layout.cellSize / 2, scy, state.time);
        drawEnergyBeam(ctx, scx, scy, layout.rightSword.x + layout.cellSize / 2, scy, state.time);
        drawPlacedItemTile(ctx, layout.centerSlot, 'whetstone', 3, {
          buffed: true,
          synergyCount: 2,
          time: state.time,
        });
      }
      ctx.restore();

      // Directional flowing golden light motes from Whetstone card -> Center slot during idle
      if (state.phase === 'idle' && !state.whetstoneDrag) {
        const startX = layout.whetstoneCard.x + 42;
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

      // Mid Strip: Idle Floating Whetstone Card -> Active Resonance / Damage Ticker Strip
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
          y: layout.whetstoneCard.y + 9 + hoverBob,
          w: 56,
          h: 56,
        };
        if (state.phase === 'idle' && !(state.whetstoneDrag && state.whetstoneDrag.moved)) {
          drawPlacedItemTile(ctx, iconBox, 'whetstone', 3, { buffed: true, showName: false, time: state.time });
        }

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = THEME.goldTier;
        ctx.font = font(14, '800');
        ctx.fillText('暴击磨刀石 ★★★', layout.whetstoneCard.x + 80, layout.whetstoneCard.y + 12);

        // Action cue pill top-right
        fillRoundRect(
          ctx,
          layout.whetstoneCard.x + layout.whetstoneCard.w - 78,
          layout.whetstoneCard.y + 10,
          68,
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
        ctx.fillText('点击 / 拖入', layout.whetstoneCard.x + layout.whetstoneCard.w - 44, layout.whetstoneCard.y + 20.5);

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#E2E8F0';
        ctx.font = font(11.5, '600');
        ctx.fillText('十字武器：伤害 +35% · 暴击 +15%', layout.whetstoneCard.x + 80, layout.whetstoneCard.y + 34);
        ctx.fillStyle = '#94A3B8';
        ctx.font = font(10.5, '500');
        ctx.fillText('放入中格同时激活左右两把 ★★★ 短剑', layout.whetstoneCard.x + 80, layout.whetstoneCard.y + 52);
      } else {
        // Sleek Dynamic Resonance & Damage Ticker Strip (replaces boring brown text bar!)
        const stripX = layout.whetstoneCard.x;
        const stripY = layout.whetstoneCard.y + 8;
        const stripW = layout.whetstoneCard.w;
        const stripH = 58;
        drawObsidianPanel(ctx, stripX, stripY, stripW, stripH, 14, {
          fill: state.phase === 'victory' ? 'rgba(10, 44, 34, 0.88)' : 'rgba(28, 18, 14, 0.92)',
          border: state.phase === 'victory' ? 'rgba(78, 222, 163, 0.52)' : 'rgba(244, 200, 96, 0.52)',
        });

        // Left resonance badge + status copy
        const statusTitle =
          state.phase === 'synergy'
            ? '金光共鸣充能完成！双剑暴击倍率激增'
            : state.phase === 'victory'
            ? '连携暴击清场！4 段重斩溢出秒杀 Boss'
            : `双剑连携爆发中 · 第 ${Math.max(1, state.comboCount)} 段重斩`;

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

      // Continuous rising molten sparks in Boss arena
      drawAmbientEmbers(ctx, bc.x, bc.y, bc.w, bc.h, state.time * 1.25, 16);

      // Top Header inside Boss Stage: Boss Tag + Name (Left) & Elastic COMBO Counter (Right)
      fillRoundRect(ctx, bc.x + 12, bc.y + 10, 96, 18, 9, 'rgba(153, 27, 27, 0.52)', 'rgba(248, 113, 113, 0.45)', 1);
      ctx.fillStyle = '#FECACA';
      ctx.font = font(10, '800');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('第 10 波关底 Boss', bc.x + 60, bc.y + 19.5);

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 4;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = font(17, '800');
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('猩红魔龙', bc.x + 116, bc.y + 19.5);
      ctx.restore();

      // Elastic COMBO x1 -> x4 Counter (top-right of Boss arena)
      if (state.comboCount > 0) {
        const popScale = 1 + state.comboPop * 0.34;
        const comboCx = bc.x + bc.w - 54;
        const comboCy = bc.y + 26;
        ctx.save();
        ctx.translate(comboCx, comboCy);
        ctx.scale(popScale, popScale);
        fillRoundRect(ctx, -44, -15, 88, 30, 10, 'rgba(180, 83, 9, 0.88)', '#FEF08A', 1.6);
        ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
        ctx.shadowBlur = 4;
        ctx.fillStyle = '#FFFBEB';
        ctx.font = font(13, '900');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`COMBO ×${state.comboCount}`, 0, 1);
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
          52,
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
        const vHalo = ctx.createRadialGradient(0, 0, 8, 0, 0, 118);
        vHalo.addColorStop(0, 'rgba(244, 200, 96, 0.36)');
        vHalo.addColorStop(0.55, 'rgba(16, 185, 129, 0.18)');
        vHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = vHalo;
        ctx.beginPath();
        ctx.arc(0, 0, 118, 0, Math.PI * 2);
        ctx.fill();

        // Gilded crest ribbon panel
        drawBronzeFrame(ctx, -138, -50, 276, 100, 16, {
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
        ctx.arc(0, -24, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawVectorCrown(ctx, 0, -23, 18, THEME.goldBright);

        ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        ctx.shadowBlur = 4;
        ctx.fillStyle = '#FEF08A';
        ctx.font = font(18, '900');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('BOSS 斩杀 · 连携清场!', 0, 9);

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#6EE7B7';
        ctx.font = font(12, '700');
        ctx.fillText(`4 连击暴击 · 总伤 ${state.totalDamage}（溢出秒杀）`, 0, 32);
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
          trailRatio: state.bossTrailHp / state.bossMaxHp,
          trailColor: '#FEF08A',
        }
      );
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
      ctx.shadowBlur = 3;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = font(11, '800');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        state.bossHp <= 0
          ? `猩红魔龙已斩杀 · 总伤 ${state.totalDamage} / 240`
          : `HP ${state.bossHp} / ${state.bossMaxHp}`,
        hpBarX + hpBarW / 2,
        hpBarY + 10.5
      );
      ctx.restore();

      // Flying Whetstone interpolation (curved Bezier arc!)
      if (state.phase === 'flying') {
        const t = Math.min(1, state.phaseTimer / 0.36);
        const eased = easeOutBack(t);
        const startX = layout.whetstoneCard.x + 12;
        const startY = layout.whetstoneCard.y + 9;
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

      // Direct drag ghost when player drags Whetstone from card to center slot
      if (state.whetstoneDrag && state.whetstoneDrag.moved && state.phase === 'idle') {
        drawPlacedItemTile(
          ctx,
          {
            x: state.whetstoneDrag.x - layout.cellSize / 2,
            y: state.whetstoneDrag.y - layout.cellSize / 2,
            w: layout.cellSize,
            h: layout.cellSize,
          },
          'whetstone',
          3,
          { buffed: true, selected: true, time: state.time }
        );
      }

      // Shockwave rings
      for (const ring of state.rings) {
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

      // Thick Curved Crescent Sword-Qi Slash VFX
      for (const slash of state.slashes) {
        const progress = 1 - Math.max(0, slash.life / slash.maxLife);
        drawCrescentSlash(ctx, slash.x, slash.y, slash.radius, slash.angle, progress, {
          outerColor: slash.outerColor,
          midColor: slash.midColor,
          thickness: slash.thickness,
          flip: slash.flip,
          alpha: Math.min(1, (slash.life / slash.maxLife) * 1.4),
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

      // Elastic Popping Floating Damage Texts (bold dark stroke, staggered)
      for (const f of state.floats) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.scale(f.scale || 1, f.scale || 1);
        ctx.globalAlpha = Math.min(1, (f.life / (f.maxLife || 0.8)) * 1.6);
        ctx.font = font(f.size, '900');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeStyle = 'rgba(9, 13, 22, 0.96)';
        ctx.lineWidth = 4.2;
        ctx.lineJoin = 'round';
        ctx.strokeText(f.text, 0, 0);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, 0, 0);
        ctx.restore();
      }

      // Bottom CTA Area: Shimmering Molten Forged CTA (Idle) / Shimmering Emerald-Gold CTA (Victory)
      if (state.phase === 'idle') {
        const pulse = 0.75 + 0.25 * Math.sin(state.time * 3.8);
        drawButton(ctx, layout.primaryBtn, '放入强化并开战', {
          bg: THEME.moltenTop,
          bgEnd: THEME.moltenBot,
          border: THEME.gold,
          innerBorder: 'rgba(254, 240, 138, 0.32)',
          fontSize: 19,
          radius: 16,
          glow: `rgba(217, 119, 6, ${0.42 * pulse})`,
          bevelColor: THEME.moltenBevel,
          bevelHeight: 4,
          topHighlight: 'rgba(255, 231, 184, 0.56)',
          shimmerTime: state.time,
          leftIcon: 'crossed_swords',
          subLabel: '一键连携暴击 · 4 段重斩秒杀猩红魔龙',
        });
      } else if (state.phase === 'victory') {
        drawButton(ctx, layout.detailBtn, '进入完整 10 波冒险 ▸', {
          bg: THEME.emeraldForgeTop,
          bgEnd: THEME.emeraldForgeBot,
          border: THEME.gold,
          innerBorder: 'rgba(253, 230, 138, 0.34)',
          fontSize: 18,
          radius: 16,
          glow: 'rgba(16, 185, 129, 0.5)',
          bevelColor: THEME.emeraldForgeBevel,
          bevelHeight: 4,
          topHighlight: 'rgba(229, 184, 91, 0.52)',
          shimmerTime: state.time,
          leftIcon: 'crossed_swords',
          subLabel: '解锁 5×5 扩格背包 · 肉鸽遗物与 2合1 升阶',
        });
        drawButton(ctx, layout.resetBtn, '再看一次演示', {
          bg: THEME.ironPanel,
          bgEnd: THEME.ironPanelDark,
          border: 'rgba(148, 163, 184, 0.22)',
          textColor: '#CBD5E1',
          fontSize: 13,
          radius: 12,
          bevelColor: THEME.ironBevel,
          bevelHeight: 3,
        });
      } else {
        // High-energy active combat status bar (no dead gray button!)
        const activePulse = 0.65 + 0.35 * Math.sin(state.time * 12);
        drawObsidianPanel(ctx, layout.primaryBtn.x, layout.primaryBtn.y + 14, layout.primaryBtn.w, 56, 15, {
          fill: 'rgba(38, 16, 12, 0.92)',
          border: `rgba(250, 204, 21, ${0.45 + activePulse * 0.4})`,
          lineWidth: 1.5,
        });
        ctx.fillStyle = '#FEF08A';
        ctx.font = font(16, '800');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          state.phase === 'shatter'
            ? '猩红魔龙崩碎消散中…'
            : state.comboCount > 0
            ? `连携重斩爆发中 · COMBO ×${state.comboCount}`
            : '暴击磨刀石共鸣充能中…',
          w / 2,
          layout.primaryBtn.y + 42
        );
      }

      // Gold-Crimson Edge Vignette Screen Flash on heavy crit strikes
      if (state.vignetteFlash > 0) {
        ctx.save();
        const vf = Math.min(0.45, state.vignetteFlash);
        const vig = ctx.createRadialGradient(w / 2, h * 0.52, w * 0.22, w / 2, h * 0.52, h * 0.62);
        vig.addColorStop(0, 'rgba(250, 204, 21, 0)');
        vig.addColorStop(0.7, `rgba(249, 115, 22, ${vf * 0.32})`);
        vig.addColorStop(1, `rgba(220, 38, 38, ${vf * 0.78})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // Subtle footer caption inside safe zone (clears Douyin bottom bar)
      ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
      ctx.font = font(11, '500');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Feed 互动试玩 · 单击或拖入磨刀石触发高燃连携', w / 2, h - 42);

      ctx.restore();
    },
  };
}
