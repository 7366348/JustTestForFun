import { drawBar, drawButton, fillRoundRect, font, pointInRect } from '../src/ui/canvasUtils.js';
import { drawEnemyAvatar, drawItemIcon, drawPlacedItemTile } from '../src/ui/itemRenderer.js';

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function createFeedScene({ switchScene }) {
  const state = {
    phase: 'idle', // 'idle' | 'flying' | 'synergy' | 'combat' | 'victory'
    time: 0,
    phaseTimer: 0,
    bossHp: 240,
    bossMaxHp: 240,
    bossHitFlash: 0,
    shakeTimer: 0,
    slashes: [],
    floats: [],
    particles: [],
    combatStep: 0,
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
    state.shakeTimer = 0;
    state.slashes = [];
    state.floats = [];
    state.particles = [];
    state.combatStep = 0;
    state.swordFlash = [0, 0];
    state.whetstonePlaced = false;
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
    const w = viewport.logicalWidth;
    const cellSize = 68;
    const gridW = cellSize * 3;
    const gridX = Math.round((w - gridW) / 2);
    const gridY = 122;

    const cardW = 326;
    const cardX = Math.round((w - cardW) / 2);
    const cardY = 344;
    const cardH = 88;

    const bossCardW = 326;
    const bossCardX = Math.round((w - bossCardW) / 2);
    const bossCardY = 454;
    const bossCardH = 166;

    return {
      gridX,
      gridY,
      cellSize,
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
      bossCenter: { x: bossCardX + 86, y: bossCardY + 86 },
      primaryBtn: { x: 42, y: 646, w: w - 84, h: 56 },
      detailBtn: { x: 42, y: 644, w: w - 84, h: 54 },
      resetBtn: { x: 105, y: 712, w: w - 210, h: 40 },
    };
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
        whetstonePlaced: state.whetstonePlaced,
      };
    },

    update(dt) {
      state.time += dt;
      state.phaseTimer += dt;

      if (state.bossHitFlash > 0) state.bossHitFlash = Math.max(0, state.bossHitFlash - dt);
      if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
      state.swordFlash[0] = Math.max(0, state.swordFlash[0] - dt * 3);
      state.swordFlash[1] = Math.max(0, state.swordFlash[1] - dt * 3);

      // Update particles & floating texts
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
        f.y -= 42 * dt;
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
        spawnBurst(195, 224, '#facc15', 26);
        state.floats.push(
          { x: 127, y: 185, text: '伤害+35% 暴击+15%', color: '#fde047', size: 13, life: 1.0 },
          { x: 263, y: 185, text: '伤害+35% 暴击+15%', color: '#fde047', size: 13, life: 1.0 }
        );
      } else if (state.phase === 'synergy' && state.phaseTimer >= 0.55) {
        state.phase = 'combat';
        state.phaseTimer = 0;
        state.combatStep = 0;
      } else if (state.phase === 'combat') {
        const hits = [
          { t: 0.08, dmg: 76, sword: 0, label: '暴击 -76!' },
          { t: 0.28, dmg: 82, sword: 1, label: '暴击 -82!' },
          { t: 0.48, dmg: 82, sword: 0, label: '终结暴击 -82!' },
        ];
        while (
          state.combatStep < hits.length &&
          state.phaseTimer >= hits[state.combatStep].t
        ) {
          const hit = hits[state.combatStep];
          state.combatStep += 1;
          state.bossHp = Math.max(0, state.bossHp - hit.dmg);
          state.bossHitFlash = 0.18;
          state.shakeTimer = 0.22;
          state.swordFlash[hit.sword] = 1;
          state.slashes.push({
            x: 118 + (Math.random() - 0.5) * 30,
            y: 538 + (Math.random() - 0.5) * 24,
            angle: hit.sword === 0 ? -0.6 : 0.6,
            life: 0.28,
          });
          state.floats.push({
            x: 135 + (hit.sword === 0 ? -16 : 20),
            y: 505,
            text: hit.label,
            color: '#facc15',
            size: 18,
            life: 0.95,
          });
          spawnBurst(118, 540, '#f97316', 16);
        }

        if (state.combatStep >= hits.length && state.phaseTimer >= 0.95) {
          state.phase = 'victory';
          state.phaseTimer = 0;
          spawnBurst(118, 540, '#fde047', 30);
          state.floats.push({
            x: 195,
            y: 495,
            text: 'Boss 秒杀通关!',
            color: '#4ade80',
            size: 20,
            life: 1.4,
          });
        }
      }
    },

    onPointerDown(point) {
      if (state.phase === 'idle' && pointInRect(point.x, point.y, state.buttons.primaryBtn)) {
        state.phase = 'flying';
        state.phaseTimer = 0;
        return;
      }
      if (state.phase === 'victory') {
        if (pointInRect(point.x, point.y, state.buttons.detailBtn)) {
          switchScene('detail', { fromFeed: true });
          return;
        }
        if (pointInRect(point.x, point.y, state.buttons.resetBtn)) {
          reset();
        }
      }
    },

    render(ctx, viewport) {
      const w = viewport.logicalWidth;
      const h = viewport.logicalHeight;
      const layout = getLayout(viewport);
      state.buttons = {
        primaryBtn: layout.primaryBtn,
        detailBtn: layout.detailBtn,
        resetBtn: layout.resetBtn,
      };

      ctx.save();
      if (state.shakeTimer > 0) {
        const mag = state.shakeTimer * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Background
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(0.55, '#171f36');
      bg.addColorStop(1, '#0b1120');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Header badge
      fillRoundRect(ctx, 84, 34, w - 168, 28, 14, 'rgba(250, 204, 21, 0.16)', 'rgba(250, 204, 21, 0.45)', 1);
      ctx.fillStyle = '#fde047';
      ctx.font = font(12, '700');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('背包流 Roguelike · 试玩体验', w / 2, 48);

      ctx.fillStyle = '#f8fafc';
      ctx.font = font(21, '800');
      ctx.fillText('一格连携，暴击秒杀 Boss', w / 2, 86);

      // Backpack container
      fillRoundRect(
        ctx,
        layout.gridX - 14,
        layout.gridY - 12,
        layout.cellSize * 3 + 28,
        layout.cellSize * 3 + 24,
        16,
        'rgba(15, 23, 42, 0.88)',
        'rgba(148, 163, 184, 0.3)',
        1.5
      );

      // 3x3 showcase grid cells
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 3; c += 1) {
          const cx = layout.gridX + c * layout.cellSize;
          const cy = layout.gridY + r * layout.cellSize;
          const isCenter = r === 1 && c === 1;
          fillRoundRect(
            ctx,
            cx + 3,
            cy + 3,
            layout.cellSize - 6,
            layout.cellSize - 6,
            9,
            isCenter ? 'rgba(250, 204, 21, 0.12)' : 'rgba(30, 41, 59, 0.72)',
            isCenter ? 'rgba(250, 204, 21, 0.75)' : 'rgba(71, 85, 105, 0.5)',
            isCenter ? 2 : 1
          );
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
        flashAlpha: state.swordFlash[0],
      });
      drawPlacedItemTile(ctx, layout.rightSword, 'short_sword', 3, {
        buffed,
        flashAlpha: state.swordFlash[1],
      });

      // Decorative high-tier support items in corners (Hourglass + Tower Shield preview vibe)
      drawPlacedItemTile(
        ctx,
        { x: layout.gridX, y: layout.gridY, w: layout.cellSize, h: layout.cellSize },
        'hourglass',
        2,
        { opacity: 0.9 }
      );
      drawPlacedItemTile(
        ctx,
        { x: layout.gridX + layout.cellSize * 2, y: layout.gridY, w: layout.cellSize, h: layout.cellSize },
        'money_pouch',
        2,
        { opacity: 0.9 }
      );

      // Synergy golden beams once Whetstone lands
      if (state.whetstonePlaced) {
        const glowPulse = 0.7 + 0.3 * Math.sin(state.time * 10);
        ctx.save();
        ctx.strokeStyle = `rgba(250, 204, 21, ${glowPulse})`;
        ctx.lineWidth = 4;
        ctx.shadowColor = '#facc15';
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
        });
      }

      // Whetstone showcase card (before/during flight)
      if (!state.whetstonePlaced) {
        fillRoundRect(
          ctx,
          layout.whetstoneCard.x,
          layout.whetstoneCard.y,
          layout.whetstoneCard.w,
          layout.whetstoneCard.h,
          14,
          'rgba(30, 41, 59, 0.92)',
          'rgba(250, 204, 21, 0.65)',
          1.8
        );

        const iconBox = {
          x: layout.whetstoneCard.x + 12,
          y: layout.whetstoneCard.y + 12,
          w: 64,
          h: 64,
        };
        if (state.phase === 'idle') {
          drawPlacedItemTile(ctx, iconBox, 'whetstone', 3, { buffed: true, showName: false });
        }

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#fde047';
        ctx.font = font(15, '800');
        ctx.fillText('待选：暴击磨刀石 ★★★', layout.whetstoneCard.x + 88, layout.whetstoneCard.y + 16);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = font(12, '500');
        ctx.fillText('十字相邻武器：伤害 +35% & 暴击 +15%', layout.whetstoneCard.x + 88, layout.whetstoneCard.y + 40);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('放入中格同时强化左右两把短剑', layout.whetstoneCard.x + 88, layout.whetstoneCard.y + 60);
      } else {
        fillRoundRect(
          ctx,
          layout.whetstoneCard.x,
          layout.whetstoneCard.y + 12,
          layout.whetstoneCard.w,
          62,
          14,
          'rgba(250, 204, 21, 0.14)',
          'rgba(250, 204, 21, 0.55)',
          1.5
        );
        ctx.fillStyle = '#fde047';
        ctx.font = font(15, '800');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          state.phase === 'victory'
            ? '连携暴击触发成功！两把短剑瞬间清场'
            : '金光连携已激活！双短剑暴击连斩中…',
          w / 2,
          layout.whetstoneCard.y + 43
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
          { buffed: true }
        );
      }

      // Boss Preview Arena
      fillRoundRect(
        ctx,
        layout.bossCard.x,
        layout.bossCard.y,
        layout.bossCard.w,
        layout.bossCard.h,
        16,
        'rgba(30, 18, 28, 0.92)',
        state.bossHp <= 0 ? 'rgba(74, 222, 128, 0.65)' : 'rgba(239, 68, 68, 0.5)',
        1.8
      );

      // Boss Avatar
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
        38
      );
      ctx.restore();

      // Boss Info & HP Bar
      const infoX = layout.bossCard.x + 144;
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
      ctx.font = font(12, '500');
      ctx.fillText(
        state.bossHp <= 0 ? '战利品：解锁 5×5 完整背包玩法' : '特性：周期狂暴 · 高额生命',
        infoX,
        layout.bossCard.y + 114
      );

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

      // Bottom CTA area (pure single-click interaction)
      if (state.phase === 'idle') {
        drawButton(ctx, layout.primaryBtn, '放入强化并开战', {
          bg: '#f59e0b',
          bgEnd: '#ea580c',
          border: '#fef08a',
          fontSize: 18,
          radius: 16,
          glow: 'rgba(245, 158, 11, 0.55)',
          subLabel: '单击一次 · 触发暴击磨刀石金光连携',
        });
      } else if (state.phase === 'victory') {
        drawButton(ctx, layout.detailBtn, '进入详情页 · 完整玩法', {
          bg: '#22c55e',
          bgEnd: '#15803d',
          border: '#bbf7d0',
          fontSize: 17,
          radius: 15,
          glow: 'rgba(34, 197, 94, 0.5)',
        });
        drawButton(ctx, layout.resetBtn, '重置试玩体验', {
          bg: 'rgba(51, 65, 85, 0.85)',
          border: 'rgba(148, 163, 184, 0.45)',
          fontSize: 13,
          radius: 12,
        });
      } else {
        fillRoundRect(
          ctx,
          layout.primaryBtn.x,
          layout.primaryBtn.y + 8,
          layout.primaryBtn.w,
          42,
          14,
          'rgba(30, 41, 59, 0.85)',
          'rgba(250, 204, 21, 0.4)',
          1
        );
        ctx.fillStyle = '#fde047';
        ctx.font = font(14, '700');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('连携爆发中…', w / 2, layout.primaryBtn.y + 29);
      }

      // Subtle footer caption inside safe zone
      ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
      ctx.font = font(11, '500');
      ctx.textAlign = 'center';
      ctx.fillText('Feed 互动场景 · 单击即可体验核心连携爽点', w / 2, h - 42);

      // Decorative icon badge in top-right (respecting safe area)
      ctx.save();
      ctx.globalAlpha = 0.25;
      drawItemIcon(ctx, 'whetstone', w - 34, 86, 26);
      ctx.restore();

      ctx.restore();
    },
  };
}
