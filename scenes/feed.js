import {
  drawAmbientEmbers,
  drawBar,
  drawBronzeFrame,
  drawButton,
  drawFittedText,
  drawObsidianBackground,
  drawObsidianPanel,
  drawStitchedLeatherCell,
  drawVectorSpeaker,
  fillRoundRect,
  font,
  pointInRect,
} from '../src/ui/canvasUtils.js';
import { THEME } from '../src/ui/artAssets.js';
import { drawEnemyAvatar, drawPlacedItemTile } from '../src/ui/itemRenderer.js';
import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from '../src/runtime/viewport.js';

export function getFeedLayout(viewport = { logicalWidth: LOGICAL_WIDTH, logicalHeight: LOGICAL_HEIGHT }) {
  const w = viewport.logicalWidth;
  const cellSize = 66;
  const gridW = cellSize * 3;
  const gridX = Math.round((w - gridW) / 2);
  const gridY = 116;

  const cardW = 318;
  const cardX = Math.round((w - cardW) / 2);
  const cardY = 332;
  const cardH = 88;

  const bossCardW = 318;
  const bossCardX = Math.round((w - bossCardW) / 2);
  const bossCardY = 438;
  const bossCardH = 166;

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
    bossCenter: { x: bossCardX + 78, y: bossCardY + 86 },
    // Douyin Feed single-click hot-zone >= 88x88 logical px, centered inside safe area
    primaryBtn: { x: 36, y: 624, w: w - 72, h: 88 },
    detailBtn: { x: 36, y: 624, w: w - 72, h: 64 },
    resetBtn: { x: 96, y: 700, w: w - 192, h: 46 },
  };
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function createFeedScene({ switchScene, audio = null }) {
  const state = {
    phase: 'idle', // 'idle' | 'flying' | 'synergy' | 'combat' | 'victory'
    time: 0,
    phaseTimer: 0,
    bossHp: 240,
    bossMaxHp: 240,
    bossHitFlash: 0,
    screenFlash: 0,
    shakeTimer: 0,
    slashes: [],
    floats: [],
    particles: [],
    rings: [],
    combatStep: 0,
    totalDamage: 0,
    swordFlash: [0, 0],
    whetstonePlaced: false,
    buttons: {},
  };

  function reset() {
    state.phase = 'idle';
    state.phaseTimer = 0;
    state.bossHp = 240;
    state.bossMaxHp = 240;
    state.bossHitFlash = 0;
    state.screenFlash = 0;
    state.shakeTimer = 0;
    state.slashes = [];
    state.floats = [];
    state.particles = [];
    state.rings = [];
    state.combatStep = 0;
    state.totalDamage = 0;
    state.swordFlash = [0, 0];
    state.whetstonePlaced = false;
  }

  function spawnRing(x, y, color, maxRadius = 64) {
    state.rings.push({ x, y, color, radius: 10, maxRadius, life: 0.4, maxLife: 0.4 });
  }

  function spawnBurst(x, y, color, count = 18) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const speed = 70 + Math.random() * 140;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        color,
        size: 2.5 + Math.random() * 3,
      });
    }
  }

  function getLayout(viewport) {
    return getFeedLayout(viewport);
  }

  function triggerFeedShowcase() {
    state.phase = 'flying';
    state.phaseTimer = 0;
    audio?.play('place');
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
        totalDamage: state.totalDamage,
        whetstonePlaced: state.whetstonePlaced,
        primaryBtnSize: state.buttons.primaryBtn
          ? { w: state.buttons.primaryBtn.w, h: state.buttons.primaryBtn.h }
          : null,
      };
    },

    update(dt) {
      state.time += dt;
      state.phaseTimer += dt;

      if (state.bossHitFlash > 0) state.bossHitFlash = Math.max(0, state.bossHitFlash - dt);
      if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - dt);
      if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
      state.swordFlash[0] = Math.max(0, state.swordFlash[0] - dt * 3);
      state.swordFlash[1] = Math.max(0, state.swordFlash[1] - dt * 3);

      // Update rings, particles & floating texts
      for (let i = state.rings.length - 1; i >= 0; i -= 1) {
        const ring = state.rings[i];
        ring.life -= dt;
        const p = 1 - Math.max(0, ring.life / ring.maxLife);
        ring.radius = 12 + (ring.maxRadius - 12) * p;
        if (ring.life <= 0) state.rings.splice(i, 1);
      }

      for (let i = state.particles.length - 1; i >= 0; i -= 1) {
        const p = state.particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        if (p.life <= 0) state.particles.splice(i, 1);
      }

      for (let i = state.floats.length - 1; i >= 0; i -= 1) {
        const f = state.floats[i];
        f.life -= dt;
        f.y -= 36 * dt;
        if (f.life <= 0) state.floats.splice(i, 1);
      }

      for (let i = state.slashes.length - 1; i >= 0; i -= 1) {
        state.slashes[i].life -= dt;
        if (state.slashes[i].life <= 0) state.slashes.splice(i, 1);
      }

      if (state.phase === 'flying' && state.phaseTimer >= 0.42) {
        state.phase = 'synergy';
        state.phaseTimer = 0;
        state.whetstonePlaced = true;
        audio?.play('synergy');
        spawnBurst(195, 215, '#facc15', 28);
        spawnRing(195, 215, '#fde047', 88);
        state.floats.push(
          { x: 129, y: 274, text: '+35%伤 +15%暴', color: '#fde047', size: 12, life: 0.95 },
          { x: 261, y: 274, text: '+35%伤 +15%暴', color: '#fde047', size: 12, life: 0.95 }
        );
      } else if (state.phase === 'synergy' && state.phaseTimer >= 0.55) {
        state.phase = 'combat';
        state.phaseTimer = 0;
        state.combatStep = 0;
      } else if (state.phase === 'combat') {
        const hits = [
          { t: 0.08, dmg: 76, sword: 0, label: '暴击 -76!', fx: 102, fy: 470 },
          { t: 0.28, dmg: 82, sword: 1, label: '暴击 -82!', fx: 120, fy: 506 },
          { t: 0.48, dmg: 82, sword: 0, label: '终结 -82!', fx: 108, fy: 544 },
        ];
        while (
          state.combatStep < hits.length &&
          state.phaseTimer >= hits[state.combatStep].t
        ) {
          const hit = hits[state.combatStep];
          state.combatStep += 1;
          state.bossHp = Math.max(0, state.bossHp - hit.dmg);
          state.totalDamage += hit.dmg;
          state.bossHitFlash = 0.2;
          state.screenFlash = hit.sword === 0 ? 0.14 : 0.18;
          state.shakeTimer = 0.26;
          state.swordFlash[hit.sword] = 1;
          audio?.play('crit');
          spawnRing(114, 524, '#facc15', 54);
          state.slashes.push({
            x: 114 + (Math.random() - 0.5) * 20,
            y: 524 + (Math.random() - 0.5) * 18,
            angle: hit.sword === 0 ? -0.6 : 0.6,
            life: 0.28,
          });
          state.floats.push({
            x: hit.fx,
            y: hit.fy,
            text: hit.label,
            color: '#facc15',
            size: 16,
            life: 0.72,
          });
          spawnBurst(114, 524, '#f97316', 18);
        }

        if (state.combatStep >= hits.length && state.phaseTimer >= 0.95) {
          state.phase = 'victory';
          state.phaseTimer = 0;
          audio?.play('victory');
          spawnBurst(114, 524, '#fde047', 34);
          spawnRing(114, 524, '#4ade80', 80);
          state.floats.push({
            x: 114,
            y: 486,
            text: '秒杀! -240',
            color: '#4ade80',
            size: 16,
            life: 1.0,
          });
        }
      }
    },

    onPointerDown(point) {
      if (pointInRect(point.x, point.y, state.buttons.muteHit)) {
        audio?.toggleMute();
        audio?.play('click');
        return;
      }
      if (
        state.phase === 'idle' &&
        (pointInRect(point.x, point.y, state.buttons.primaryBtn) ||
          pointInRect(point.x, point.y, state.buttons.whetstoneCard) ||
          pointInRect(point.x, point.y, state.buttons.centerSlot))
      ) {
        triggerFeedShowcase();
        return;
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
      if (state.shakeTimer > 0) {
        const mag = state.shakeTimer * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Obsidian & Bronze Background with warm torch ambience
      drawObsidianBackground(ctx, w, h, state.time);
      drawAmbientEmbers(ctx, 0, 20, w, h - 40, state.time, 12);

      // Minimal obsidian mute toggle button (pure Canvas vector speaker, NO emoji)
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

      // Subtle Obsidian Header Subtitle Pill (no heavy yellow frame)
      drawObsidianPanel(ctx, 84, 31, w - 168, 28, 14, {
        fill: 'rgba(18, 22, 33, 0.82)',
        border: 'rgba(229, 184, 91, 0.26)',
      });
      ctx.fillStyle = THEME.goldTier;
      ctx.font = font(11, '700');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('背包流 Roguelike · 试玩体验', w / 2, 45);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = font(21, '800');
      ctx.fillText('一格连携，暴击秒杀 Boss', w / 2, 82);

      // Core Stage: Antique Bronze 3x3 Backpack Container (the ONLY bronze frame on Feed)
      drawBronzeFrame(
        ctx,
        layout.gridX - 14,
        layout.gridY - 12,
        layout.cellSize * 3 + 28,
        layout.cellSize * 3 + 24,
        16,
        {
          fill: 'rgba(11, 15, 24, 0.96)',
          border: THEME.bronzeFrame,
          borderDark: THEME.bronzeFrameDark,
          lineWidth: 1.8,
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
            fillRoundRect(
              ctx,
              cx + 3,
              cy + 3,
              layout.cellSize - 6,
              layout.cellSize - 6,
              9,
              'rgba(244, 200, 96, 0.14)',
              'rgba(244, 200, 96, 0.85)',
              2
            );
          }
        }
      }

      // Pulsing empty center hint before placement
      if (!state.whetstonePlaced && state.phase !== 'flying') {
        const pulse = 0.55 + 0.45 * Math.sin(state.time * 5);
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.fillStyle = '#fde047';
        ctx.font = font(11, '700');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('空位', layout.centerSlot.x + 34, layout.centerSlot.y + 28);
        ctx.font = font(10, '600');
        ctx.fillText('待强化', layout.centerSlot.x + 34, layout.centerSlot.y + 44);
        ctx.restore();
      }

      // High-tier backpack items: 2x Tier-3 Short Swords flanking the center empty slot
      const buffed = state.whetstonePlaced;
      drawPlacedItemTile(ctx, layout.leftSword, 'short_sword', 3, {
        buffed,
        synergyCount: buffed ? 1 : 0,
        flashAlpha: state.swordFlash[0],
        time: state.time,
      });
      drawPlacedItemTile(ctx, layout.rightSword, 'short_sword', 3, {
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

      // Synergy golden beams once Whetstone lands
      if (state.whetstonePlaced) {
        const glowPulse = 0.7 + 0.3 * Math.sin(state.time * 10);
        ctx.save();
        ctx.strokeStyle = `rgba(244, 200, 96, ${glowPulse})`;
        ctx.lineWidth = 4;
        ctx.shadowColor = THEME.gold;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(layout.centerSlot.x + 34, layout.centerSlot.y + 34);
        ctx.lineTo(layout.leftSword.x + 34, layout.leftSword.y + 34);
        ctx.moveTo(layout.centerSlot.x + 34, layout.centerSlot.y + 34);
        ctx.lineTo(layout.rightSword.x + 34, layout.rightSword.y + 34);
        ctx.stroke();
        ctx.restore();

        drawPlacedItemTile(ctx, layout.centerSlot, 'whetstone', 3, {
          buffed: true,
          synergyCount: 2,
          time: state.time,
        });
      }

      // Whetstone guide strip (sleek obsidian glass surface, NO bright bronze border or rivets)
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
            border: 'rgba(229, 184, 91, 0.28)',
          }
        );

        const iconBox = {
          x: layout.whetstoneCard.x + 12,
          y: layout.whetstoneCard.y + 12,
          w: 64,
          h: 64,
        };
        if (state.phase === 'idle') {
          drawPlacedItemTile(ctx, iconBox, 'whetstone', 3, { buffed: true, showName: false, time: state.time });
        }

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = THEME.goldTier;
        ctx.font = font(15, '800');
        ctx.fillText('待选：暴击磨刀石 ★★★', layout.whetstoneCard.x + 88, layout.whetstoneCard.y + 16);

        ctx.fillStyle = '#E2E8F0';
        ctx.font = font(12, '500');
        ctx.fillText('十字相邻武器：伤害 +35% & 暴击 +15%', layout.whetstoneCard.x + 88, layout.whetstoneCard.y + 40);
        ctx.fillStyle = '#94A3B8';
        ctx.fillText('放入中格同时强化左右两把短剑', layout.whetstoneCard.x + 88, layout.whetstoneCard.y + 60);
      } else {
        drawObsidianPanel(
          ctx,
          layout.whetstoneCard.x,
          layout.whetstoneCard.y + 12,
          layout.whetstoneCard.w,
          62,
          14,
          {
            fill: 'rgba(42, 28, 12, 0.65)',
            border: 'rgba(229, 184, 91, 0.42)',
          }
        );
        ctx.fillStyle = THEME.goldBright;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawFittedText(
          ctx,
          state.phase === 'victory'
            ? '连携暴击触发成功！两把短剑瞬间清场'
            : '金光连携已激活！双短剑暴击连斩中…',
          w / 2,
          layout.whetstoneCard.y + 43,
          layout.whetstoneCard.w - 24,
          14,
          11,
          '800'
        );
      }

      // Flying Whetstone interpolation
      if (state.phase === 'flying') {
        const t = Math.min(1, state.phaseTimer / 0.42);
        const eased = easeOutBack(t);
        const startX = layout.whetstoneCard.x + 12;
        const startY = layout.whetstoneCard.y + 12;
        const curX = startX + (layout.centerSlot.x - startX) * eased;
        const curY = startY + (layout.centerSlot.y - startY) * eased;
        drawPlacedItemTile(
          ctx,
          { x: curX, y: curY, w: layout.cellSize, h: layout.cellSize },
          'whetstone',
          3,
          { buffed: true, time: state.time }
        );
      }

      // Boss Dungeon Arena (obsidian stone brick stage, crimson depth glow, NO yellow border or rivets)
      drawObsidianPanel(
        ctx,
        layout.bossCard.x,
        layout.bossCard.y,
        layout.bossCard.w,
        layout.bossCard.h,
        16,
        {
          fill: 'rgba(18, 12, 18, 0.94)',
          surface: 'dungeon_brick',
          border: state.bossHp <= 0 ? 'rgba(78, 222, 163, 0.32)' : 'rgba(220, 38, 38, 0.24)',
        }
      );
      // Atmospheric crimson boss backlight
      ctx.save();
      const bossGlow = ctx.createRadialGradient(
        layout.bossCenter.x,
        layout.bossCenter.y,
        8,
        layout.bossCenter.x,
        layout.bossCenter.y,
        88
      );
      bossGlow.addColorStop(0, state.bossHp <= 0 ? 'rgba(16, 185, 129, 0.16)' : 'rgba(220, 38, 38, 0.28)');
      bossGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bossGlow;
      ctx.fillRect(layout.bossCard.x + 2, layout.bossCard.y + 2, layout.bossCard.w - 4, layout.bossCard.h - 4);
      ctx.restore();
      drawAmbientEmbers(
        ctx,
        layout.bossCard.x,
        layout.bossCard.y,
        layout.bossCard.w,
        layout.bossCard.h,
        state.time,
        9
      );

      // Standing Crimson Dragon Lord Boss (unclipped, grounded shadow)
      ctx.save();
      if (state.bossHp <= 0) {
        ctx.globalAlpha = 0.35;
      }
      drawEnemyAvatar(
        ctx,
        {
          kind: 'boss',
          hitFlash: state.bossHitFlash,
          enrageStacks: state.phase === 'combat' ? 1 : 0,
        },
        layout.bossCenter.x,
        layout.bossCenter.y,
        42
      );
      ctx.restore();

      // Boss Info & HP Bar
      const infoX = layout.bossCard.x + 136;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#fca5a5';
      ctx.font = font(12, '700');
      ctx.fillText('前方高能 · 第 10 波关底 Boss', infoX, layout.bossCard.y + 22);

      ctx.fillStyle = '#ffffff';
      ctx.font = font(18, '800');
      ctx.fillText('猩红魔龙', infoX, layout.bossCard.y + 44);

      drawBar(
        ctx,
        infoX,
        layout.bossCard.y + 76,
        160,
        18,
        state.bossHp / state.bossMaxHp,
        state.bossHp <= 0 ? '#4ade80' : '#ef4444',
        'rgba(15, 23, 42, 0.9)',
        8
      );
      ctx.fillStyle = '#ffffff';
      ctx.font = font(11, '700');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        state.bossHp <= 0 ? '已击败 (0 / 240)' : `HP ${state.bossHp} / ${state.bossMaxHp}`,
        infoX + 80,
        layout.bossCard.y + 85
      );

      ctx.textAlign = 'left';
      ctx.fillStyle = '#cbd5e1';
      ctx.font = font(11, '500');
      ctx.fillText(
        state.bossHp <= 0 ? '战利品：解锁 5×5 完整背包玩法' : '特性：周期狂暴 · 高额生命',
        infoX,
        layout.bossCard.y + 114
      );

      // Shockwave rings
      for (const ring of state.rings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ring.life / ring.maxLife);
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Slash VFX
      for (const slash of state.slashes) {
        ctx.save();
        ctx.translate(slash.x, slash.y);
        ctx.rotate(slash.angle);
        ctx.strokeStyle = `rgba(254, 240, 138, ${slash.life / 0.28})`;
        ctx.lineWidth = 6;
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(-48, 0);
        ctx.lineTo(48, 0);
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (const p of state.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Floating texts
      for (const f of state.floats) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, f.life * 1.4);
        ctx.font = font(f.size, '800');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.lineWidth = 3;
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }

      // Bottom CTA area: Molten Gold / Legendary Forged CTA & Deep Emerald Antique Gold Victory CTA
      if (state.phase === 'idle') {
        drawButton(ctx, layout.primaryBtn, '放入强化并开战', {
          bg: THEME.moltenTop,
          bgEnd: THEME.moltenBot,
          border: THEME.gold,
          fontSize: 18,
          radius: 16,
          glow: 'rgba(180, 83, 9, 0.45)',
          bevelColor: THEME.moltenBevel,
          bevelHeight: 4,
          topHighlight: 'rgba(255, 231, 184, 0.48)',
          subLabel: '单击一次 · 触发暴击磨刀石金光连携',
        });
      } else if (state.phase === 'victory') {
        drawButton(ctx, layout.detailBtn, '进入详情页 · 完整玩法', {
          bg: THEME.emeraldForgeTop,
          bgEnd: THEME.emeraldForgeBot,
          border: THEME.goldMuted,
          fontSize: 17,
          radius: 15,
          glow: 'rgba(15, 76, 58, 0.5)',
          bevelColor: THEME.emeraldForgeBevel,
          bevelHeight: 3.5,
          topHighlight: 'rgba(229, 184, 91, 0.42)',
        });
        drawButton(ctx, layout.resetBtn, '重置试玩体验', {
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
        drawObsidianPanel(ctx, layout.primaryBtn.x, layout.primaryBtn.y + 8, layout.primaryBtn.w, 44, 14, {
          fill: 'rgba(22, 27, 38, 0.9)',
          border: 'rgba(229, 184, 91, 0.36)',
        });
        ctx.fillStyle = THEME.goldBright;
        ctx.font = font(14, '700');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('连携爆发中…', w / 2, layout.primaryBtn.y + 30);
      }

      // Subtle golden crit screen flash
      if (state.screenFlash > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(250, 204, 21, ${Math.min(0.22, state.screenFlash)})`;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // Subtle footer caption inside safe zone (clears Douyin bottom bar)
      ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
      ctx.font = font(11, '500');
      ctx.textAlign = 'center';
      ctx.fillText('Feed 互动场景 · 单击即可体验核心连携爽点', w / 2, h - 46);

      ctx.restore();
    },
  };
}
