import {
  GRID_SIZE,
  canPlaceItem,
  canUnlockCell,
  findMergeTarget,
  getCellsForPlacement,
  getItemAtCell,
  getItemCells,
  getUnlockableCells,
} from '../src/core/grid.js';
import { getItemDef, getItemDimensions, getItemSellPrice } from '../src/core/items.js';
import { computeSynergies } from '../src/core/synergy.js';
import { REFRESH_COST } from '../src/core/shop.js';
import {
  advanceCombat,
  buyAndPlaceShopItem,
  chooseRelic,
  createGameState,
  getPreviewWave,
  moveBagItem,
  refreshShop,
  rotateBagItem,
  sellBagItem,
  startWaveCombat,
  toggleLockShop,
  unlockGridCell,
} from '../src/core/gameState.js';
import {
  drawBar,
  drawButton,
  drawWrappedText,
  fillRoundRect,
  font,
  pointInRect,
} from '../src/ui/canvasUtils.js';
import { drawEnemyAvatar, drawItemIcon, drawPlacedItemTile } from '../src/ui/itemRenderer.js';

const CELL_SIZE = 54;
const GRID_X = 60;
const GRID_Y = 268;
const GRID_PIXEL_SIZE = CELL_SIZE * GRID_SIZE;

function getItemRect(row, col, itemId, rotated) {
  const { width, height } = getItemDimensions(itemId, rotated);
  return {
    x: GRID_X + col * CELL_SIZE,
    y: GRID_Y + row * CELL_SIZE,
    w: width * CELL_SIZE,
    h: height * CELL_SIZE,
  };
}

function getItemCenter(item) {
  const rect = getItemRect(item.row, item.col, item.itemId, item.rotated);
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

export function createDetailScene({ switchScene }) {
  let game = createGameState();
  let time = 0;
  let selectedInstanceId = null;
  let drag = null; // { source: 'shop'|'bag', slotIndex?, instanceId?, itemId, tier, rotated, x, y, startX, startY, moved }
  let floats = [];
  let toast = null; // { text, color, timer }
  let hitAreas = {};

  function showToast(text, color = '#fde047') {
    toast = { text, color, timer: 1.5 };
  }

  function resetRun() {
    game = createGameState();
    selectedInstanceId = null;
    drag = null;
    floats = [];
    toast = null;
  }

  function pushFloat(x, y, text, color = '#ffffff', size = 14) {
    floats.push({
      x: x + (Math.random() - 0.5) * 26,
      y,
      text,
      color,
      size,
      life: 0.95,
    });
  }

  function getEnemyPosition(index, count) {
    if (count === 1) {
      return { x: 266, y: 146 };
    }
    return index === 0 ? { x: 214, y: 146 } : { x: 318, y: 146 };
  }

  function handleCombatEvents(events) {
    if (!game.combat) return;
    const enemies = game.combat.enemies;
    const findEnemyPos = (uid) => {
      const idx = enemies.findIndex((e) => e.uid === uid);
      return getEnemyPosition(idx >= 0 ? idx : 0, enemies.length);
    };

    for (const evt of events) {
      if (evt.type === 'damage') {
        const pos = findEnemyPos(evt.targetUid);
        pushFloat(pos.x, pos.y - 26, `-${evt.amount}`, '#f8fafc', 15);
      } else if (evt.type === 'crit') {
        const pos = findEnemyPos(evt.targetUid);
        pushFloat(pos.x, pos.y - 34, `暴击 -${evt.amount}!`, '#facc15', 18);
      } else if (evt.type === 'counter') {
        const pos = findEnemyPos(evt.targetUid);
        pushFloat(pos.x, pos.y - 16, `格挡反伤 -${evt.amount}`, '#38bdf8', 13);
      } else if (evt.type === 'poison_apply') {
        const pos = findEnemyPos(evt.targetUid);
        pushFloat(pos.x, pos.y - 12, `中毒 +${evt.stacks}`, '#4ade80', 12);
      } else if (evt.type === 'poison_tick') {
        const pos = findEnemyPos(evt.targetUid);
        pushFloat(pos.x, pos.y - 20, `毒素 -${evt.amount}`, '#22c55e', 14);
      } else if (evt.type === 'shield') {
        pushFloat(82, 126, `护盾 +${evt.amount}`, '#38bdf8', 14);
      } else if (evt.type === 'thorns') {
        const pos = findEnemyPos(evt.targetUid);
        pushFloat(
          pos.x,
          pos.y - 24,
          evt.doubled ? `双倍反伤 -${evt.amount}!` : `反伤 -${evt.amount}`,
          '#c084fc',
          15
        );
      } else if (evt.type === 'gold_steal') {
        pushFloat(266, 98, `偷金 +${evt.amount}G`, '#fbbf24', 15);
      } else if (evt.type === 'enemy_attack') {
        if (evt.hpLost > 0) {
          pushFloat(82, 136, `-${evt.hpLost}`, '#f87171', 15);
        } else {
          pushFloat(82, 136, `格挡 ${evt.blocked}`, '#93c5fd', 13);
        }
      } else if (evt.type === 'enrage') {
        const pos = findEnemyPos(evt.sourceUid);
        pushFloat(pos.x, pos.y - 40, `狂暴! 攻+${evt.attackGain}`, '#ef4444', 16);
      } else if (evt.type === 'victory') {
        showToast(
          game.lastWaveSummary
            ? `胜利！获得 +${game.lastWaveSummary.totalGoldGained} 金币`
            : '波次胜利！',
          '#4ade80'
        );
      }
    }
  }

  function computeDragAnchor(dragState) {
    const { width, height } = getItemDimensions(dragState.itemId, dragState.rotated);
    const col = Math.round((dragState.x - GRID_X - (width * CELL_SIZE) / 2) / CELL_SIZE);
    const row = Math.round((dragState.y - GRID_Y - (height * CELL_SIZE) / 2) / CELL_SIZE);
    return { row, col };
  }

  function getDragEvaluation(dragState) {
    const { row, col } = computeDragAnchor(dragState);
    const ignoreId = dragState.source === 'bag' ? dragState.instanceId : null;
    const mergeTarget = findMergeTarget(
      game.grid,
      dragState.itemId,
      dragState.tier,
      row,
      col,
      dragState.rotated,
      ignoreId
    );
    if (mergeTarget) {
      return { status: 'merge', row, col, mergeTarget };
    }
    const check = canPlaceItem(
      game.grid,
      dragState.itemId,
      row,
      col,
      dragState.rotated,
      ignoreId
    );
    return { status: check.ok ? 'valid' : 'invalid', reason: check.reason, row, col };
  }

  function getStaticHitAreas() {
    const shopCards = [0, 1, 2].map((i) => ({
      x: 16 + i * 123,
      y: 554,
      w: 112,
      h: 142,
    }));
    return {
      backBtn: { x: 14, y: 28, w: 66, h: 32 },
      speedBtn: { x: 306, y: 234, w: 70, h: 26 },
      inlineRotateBtn: { x: 258, y: 234, w: 54, h: 26 },
      inlineSellBtn: { x: 318, y: 234, w: 58, h: 26 },
      shopCards,
      recycleZone: { x: 16, y: 560, w: 358, h: 112 },
      refreshBtn: { x: 16, y: 706, w: 112, h: 40 },
      lockBtn: { x: 139, y: 706, w: 112, h: 40 },
      rotateBtn: { x: 262, y: 706, w: 112, h: 40 },
      battleBtn: { x: 16, y: 758, w: 358, h: 52 },
      relicCards: [0, 1, 2].map((i) => ({
        x: 28,
        y: 236 + i * 128,
        w: 334,
        h: 112,
      })),
      restartBtn: { x: 48, y: 492, w: 294, h: 52 },
      endFeedBtn: { x: 84, y: 558, w: 222, h: 42 },
    };
  }

  function tryRotateSelectedOrDragged() {
    if (drag) {
      drag.rotated = !drag.rotated;
      return;
    }
    if (selectedInstanceId !== null && game.phase === 'PREP') {
      const res = rotateBagItem(game, selectedInstanceId);
      if (!res.ok) {
        showToast('周围空间不足，无法旋转', '#f87171');
      }
    } else if (game.phase === 'PREP') {
      showToast('先点选背包内装备，再点击旋转', '#94a3b8');
    }
  }

  return {
    onEnter(params = {}) {
      if (params.fromFeed || game.phase === 'VICTORY' || game.phase === 'DEFEAT') {
        resetRun();
      }
      hitAreas = getStaticHitAreas();
    },

    getStateSnapshot() {
      return {
        scene: 'detail',
        phase: game.phase,
        wave: game.wave,
        hp: game.hp,
        maxHp: game.maxHp,
        gold: game.gold,
        pendingUnlocks: game.pendingUnlocks,
        bagItemCount: game.grid.items.length,
        ownedRelics: game.ownedRelics.map((r) => r.id),
      };
    },

    update(dt) {
      time += dt;
      if (toast) {
        toast.timer -= dt;
        if (toast.timer <= 0) toast = null;
      }
      for (let i = floats.length - 1; i >= 0; i -= 1) {
        floats[i].life -= dt;
        floats[i].y -= 34 * dt;
        if (floats[i].life <= 0) floats.splice(i, 1);
      }

      if (game.phase === 'COMBAT') {
        const events = advanceCombat(game, dt);
        if (events.length > 0) {
          handleCombatEvents(events);
        }
      }
    },

    onKeyDown(event) {
      if (event.key === 'r' || event.key === 'R') {
        tryRotateSelectedOrDragged();
      }
    },

    onPointerDown(point) {
      hitAreas = getStaticHitAreas();

      // Top back to Feed button (always active)
      if (pointInRect(point.x, point.y, hitAreas.backBtn)) {
        switchScene('feed');
        return;
      }

      // Modals take priority
      if (game.phase === 'RELIC') {
        for (let i = 0; i < game.relicChoices.length; i += 1) {
          if (pointInRect(point.x, point.y, hitAreas.relicCards[i])) {
            const relic = game.relicChoices[i];
            chooseRelic(game, relic.id);
            showToast(`已获得强化：${relic.name}`, relic.color);
            return;
          }
        }
        return;
      }

      if (game.phase === 'VICTORY' || game.phase === 'DEFEAT') {
        if (pointInRect(point.x, point.y, hitAreas.restartBtn)) {
          resetRun();
          return;
        }
        if (pointInRect(point.x, point.y, hitAreas.endFeedBtn)) {
          switchScene('feed');
          return;
        }
        return;
      }

      if (game.phase === 'COMBAT') {
        if (pointInRect(point.x, point.y, hitAreas.speedBtn)) {
          game.battleSpeed = game.battleSpeed === 1 ? 2 : 1;
        }
        return;
      }

      // PREP phase interactions
      if (selectedInstanceId !== null) {
        if (pointInRect(point.x, point.y, hitAreas.inlineRotateBtn)) {
          tryRotateSelectedOrDragged();
          return;
        }
        if (pointInRect(point.x, point.y, hitAreas.inlineSellBtn)) {
          const res = sellBagItem(game, selectedInstanceId);
          if (res.ok) {
            selectedInstanceId = null;
            showToast(`出售成功 +${res.refund}G`, '#fbbf24');
          }
          return;
        }
      }

      // Shop control buttons
      if (pointInRect(point.x, point.y, hitAreas.refreshBtn)) {
        const res = refreshShop(game);
        if (!res.ok) showToast(`需要 ${REFRESH_COST} 金币才能刷新`, '#f87171');
        return;
      }
      if (pointInRect(point.x, point.y, hitAreas.lockBtn)) {
        const locked = toggleLockShop(game);
        showToast(locked ? '已锁定商店货物' : '已解除商店锁定', '#38bdf8');
        return;
      }
      if (pointInRect(point.x, point.y, hitAreas.rotateBtn)) {
        tryRotateSelectedOrDragged();
        return;
      }
      if (pointInRect(point.x, point.y, hitAreas.battleBtn)) {
        if (game.grid.items.length === 0) {
          showToast('背包为空，请先放入至少 1 件装备', '#f87171');
          return;
        }
        selectedInstanceId = null;
        startWaveCombat(game);
        return;
      }

      // Check Shop cards -> start dragging from shop
      for (let i = 0; i < game.shop.slots.length; i += 1) {
        const offer = game.shop.slots[i];
        if (!offer || offer.sold) continue;
        if (pointInRect(point.x, point.y, hitAreas.shopCards[i])) {
          if (game.gold < offer.cost) {
            showToast(`金币不足（需要 ${offer.cost}G）`, '#f87171');
            return;
          }
          drag = {
            source: 'shop',
            slotIndex: i,
            itemId: offer.itemId,
            tier: offer.tier,
            rotated: false,
            x: point.x,
            y: point.y,
            startX: point.x,
            startY: point.y,
            moved: false,
          };
          selectedInstanceId = null;
          return;
        }
      }

      // Check Grid cells: unlock adjacent cell OR select/drag existing bag item
      const gridCol = Math.floor((point.x - GRID_X) / CELL_SIZE);
      const gridRow = Math.floor((point.y - GRID_Y) / CELL_SIZE);
      if (gridRow >= 0 && gridRow < GRID_SIZE && gridCol >= 0 && gridCol < GRID_SIZE) {
        if (game.pendingUnlocks > 0 && canUnlockCell(game.grid, gridRow, gridCol)) {
          const res = unlockGridCell(game, gridRow, gridCol);
          if (res.ok) {
            showToast(
              res.remaining > 0 ? `扩建成功！还剩 ${res.remaining} 格` : '本波扩建完成！',
              '#4ade80'
            );
          }
          return;
        }

        const item = getItemAtCell(game.grid, gridRow, gridCol);
        if (item) {
          selectedInstanceId = item.instanceId;
          drag = {
            source: 'bag',
            instanceId: item.instanceId,
            itemId: item.itemId,
            tier: item.tier,
            rotated: item.rotated,
            x: point.x,
            y: point.y,
            startX: point.x,
            startY: point.y,
            moved: false,
          };
          return;
        }
      }

      selectedInstanceId = null;
    },

    onPointerMove(point) {
      if (!drag) return;
      drag.x = point.x;
      drag.y = point.y;
      if (Math.hypot(drag.x - drag.startX, drag.y - drag.startY) > 6) {
        drag.moved = true;
      }
    },

    onPointerUp(point) {
      if (!drag) return;
      const activeDrag = drag;
      drag = null;

      // If user just tapped a bag item without dragging, keep it selected
      if (activeDrag.source === 'bag' && !activeDrag.moved) {
        selectedInstanceId = activeDrag.instanceId;
        return;
      }

      // Dropping an owned bag item onto the bottom Recycle/Sell zone
      if (
        activeDrag.source === 'bag' &&
        pointInRect(point.x, point.y, hitAreas.recycleZone)
      ) {
        const res = sellBagItem(game, activeDrag.instanceId);
        if (res.ok) {
          selectedInstanceId = null;
          showToast(`回收出售 +${res.refund} 金币`, '#fbbf24');
        }
        return;
      }

      const evalRes = getDragEvaluation({ ...activeDrag, x: point.x, y: point.y });

      if (activeDrag.source === 'shop') {
        if (evalRes.status === 'valid' || evalRes.status === 'merge') {
          const res = buyAndPlaceShopItem(
            game,
            activeDrag.slotIndex,
            evalRes.row,
            evalRes.col,
            activeDrag.rotated
          );
          if (res.ok) {
            selectedInstanceId = res.item.instanceId;
            if (res.merged) {
              showToast(`2合1 升阶成功！★×${res.item.tier}`, '#facc15');
            }
          }
        } else if (activeDrag.moved) {
          showToast('请拖入已解锁的空网格，或叠放同阶装备升阶', '#94a3b8');
        }
      } else if (activeDrag.source === 'bag') {
        if (evalRes.status === 'valid' || evalRes.status === 'merge') {
          const res = moveBagItem(
            game,
            activeDrag.instanceId,
            evalRes.row,
            evalRes.col,
            activeDrag.rotated
          );
          if (res.ok) {
            selectedInstanceId = res.item.instanceId;
            if (res.merged) {
              showToast(`2合1 升阶成功！★×${res.item.tier}`, '#facc15');
            }
          }
        } else {
          showToast('位置冲突或未解锁，已还原', '#f87171');
        }
      }
    },

    onPointerCancel() {
      drag = null;
    },

    render(ctx, viewport) {
      const w = viewport.logicalWidth;
      const h = viewport.logicalHeight;
      hitAreas = getStaticHitAreas();

      // Background
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0b1120');
      bg.addColorStop(1, '#111827');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 1. Top HUD Bar
      drawButton(ctx, hitAreas.backBtn, '← Feed', {
        bg: 'rgba(30, 41, 59, 0.92)',
        border: 'rgba(148, 163, 184, 0.4)',
        fontSize: 12,
        radius: 10,
      });

      fillRoundRect(ctx, 88, 28, 94, 32, 10, 'rgba(30, 41, 59, 0.9)', 'rgba(96, 165, 250, 0.4)', 1);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = font(12, '700');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`第 ${game.wave}/${game.totalWaves} 波`, 135, 44);

      fillRoundRect(ctx, 190, 28, 94, 32, 10, 'rgba(30, 41, 59, 0.9)', 'rgba(248, 113, 113, 0.45)', 1);
      ctx.fillStyle = '#fca5a5';
      ctx.fillText(`♥ ${game.hp}/${game.maxHp}`, 237, 44);

      fillRoundRect(ctx, 292, 28, 84, 32, 10, 'rgba(30, 41, 59, 0.9)', 'rgba(250, 204, 21, 0.5)', 1);
      ctx.fillStyle = '#fde047';
      ctx.fillText(`¥ ${game.gold}`, 334, 44);

      // 2. Combat / Preview Arena
      fillRoundRect(ctx, 14, 70, w - 28, 154, 16, 'rgba(15, 23, 42, 0.92)', 'rgba(71, 85, 105, 0.5)', 1.5);

      const waveData = game.phase === 'COMBAT' && game.combat ? game.combat : getPreviewWave(game);
      const enemies = game.phase === 'COMBAT' && game.combat ? game.combat.enemies : waveData.enemies;
      const waveTitle = game.phase === 'COMBAT' && game.combat ? game.combat.waveTitle : waveData.title;

      // Wave subtitle banner
      ctx.fillStyle = waveData.type === 'boss' || waveData.waveType === 'boss' ? '#fca5a5' : '#93c5fd';
      ctx.font = font(12, '700');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(waveTitle, w / 2, 79);

      // Left: Player side
      const playerShield = game.phase === 'COMBAT' && game.combat
        ? game.combat.player.shield
        : game.relicMods.startShield || 0;
      const playerHitFlash = game.phase === 'COMBAT' && game.combat ? game.combat.player.hitFlash : 0;

      ctx.save();
      ctx.fillStyle = playerHitFlash > 0 ? '#fca5a5' : '#1e3a8a';
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(82, 142, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = font(13, '800');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('冒险者', 82, 142);
      ctx.restore();

      drawBar(ctx, 32, 178, 100, 12, game.hp / game.maxHp, '#22c55e', 'rgba(15,23,42,0.9)', 5);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = font(10, '700');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(
        playerShield > 0 ? `护盾 ${playerShield}  · 遗物 ${game.ownedRelics.length}` : `遗物 ×${game.ownedRelics.length}`,
        82,
        196
      );

      // VS divider
      ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.font = font(14, '800');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VS', 148, 142);

      // Right: Enemies
      enemies.forEach((enemy, idx) => {
        const pos = getEnemyPosition(idx, enemies.length);
        const radius = enemies.length === 1 ? (enemy.kind === 'boss' ? 34 : 30) : 24;
        ctx.save();
        if (enemy.hp <= 0) ctx.globalAlpha = 0.25;
        drawEnemyAvatar(ctx, enemy, pos.x, pos.y - 6, radius);
        ctx.restore();

        const barW = enemies.length === 1 ? 132 : 92;
        drawBar(ctx, pos.x - barW / 2, 178, barW, 12, enemy.hp / enemy.maxHp, '#ef4444', 'rgba(15,23,42,0.9)', 5);

        ctx.fillStyle = '#ffffff';
        ctx.font = font(9, '700');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${enemy.hp}/${enemy.maxHp}`, pos.x, 184);

        // Enemy attack CD bar
        if (game.phase === 'COMBAT' && enemy.hp > 0) {
          drawBar(ctx, pos.x - barW / 2, 193, barW, 5, enemy.cdProgress || 0, '#f59e0b', 'rgba(15,23,42,0.8)', 2);
        }

        // Enemy stats / status badges
        const tags = [`攻${enemy.attack}`];
        if (enemy.shield > 0) tags.push(`盾${enemy.shield}`);
        if (enemy.poison > 0) tags.push(`毒${enemy.poison}`);
        if (enemy.enrageStacks > 0) tags.push(`狂×${enemy.enrageStacks}`);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = font(10, '700');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(tags.join(' · '), pos.x, 201);
      });

      // 3. Mid Status / Inspector Bar (y: 234..260)
      const activeSynergy = (() => {
        if (drag && drag.moved) {
          const evalRes = getDragEvaluation(drag);
          if (evalRes.status === 'valid') {
            return computeSynergies(game.grid, game.relicMods, {
              instanceId: drag.source === 'bag' ? drag.instanceId : -1,
              itemId: drag.itemId,
              tier: drag.tier,
              row: evalRes.row,
              col: evalRes.col,
              rotated: drag.rotated,
            });
          }
        }
        return computeSynergies(game.grid, game.relicMods);
      })();

      if (game.phase === 'COMBAT') {
        ctx.fillStyle = '#93c5fd';
        ctx.font = font(12, '700');
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('自动战斗中 · 独立 CD 实时结算', 18, 247);
        drawButton(ctx, hitAreas.speedBtn, `${game.battleSpeed}x 速度`, {
          bg: game.battleSpeed === 2 ? '#0284c7' : '#334155',
          fontSize: 11,
          radius: 8,
        });
      } else if (game.pendingUnlocks > 0) {
        fillRoundRect(ctx, 14, 233, w - 28, 28, 8, 'rgba(34, 197, 94, 0.16)', 'rgba(74, 222, 128, 0.6)', 1);
        ctx.fillStyle = '#86efac';
        ctx.font = font(12, '700');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`点击外围绿色高亮暗格扩建背包（剩余 ${game.pendingUnlocks} 格）`, w / 2, 247);
      } else if (selectedInstanceId !== null) {
        const selItem = game.grid.items.find((it) => it.instanceId === selectedInstanceId);
        if (selItem) {
          const def = getItemDef(selItem.itemId);
          const st = activeSynergy.statsById.get(selItem.instanceId);
          const detailParts = [`${def.name}${'★'.repeat(selItem.tier)}`];
          if (st?.damage) detailParts.push(`伤${st.damage}`);
          if (st?.shield) detailParts.push(`盾${st.shield}`);
          if (st?.effectiveCooldown) detailParts.push(`CD ${st.effectiveCooldown}s`);
          if (st?.thorns) detailParts.push(`反伤${st.thorns}`);
          if (st?.moneyPouchMode === 'crit_steal') detailParts.push(`暴击+${st.critStealGold}G`);
          if (st?.moneyPouchMode === 'wave_gold') detailParts.push(`每波+${st.waveGold}G`);

          ctx.fillStyle = '#f8fafc';
          ctx.font = font(11, '700');
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(detailParts.join(' · '), 18, 247);

          drawButton(ctx, hitAreas.inlineRotateBtn, '旋转', {
            bg: '#334155',
            fontSize: 11,
            radius: 7,
          });
          drawButton(
            ctx,
            hitAreas.inlineSellBtn,
            `卖+${getItemSellPrice(selItem.itemId, selItem.tier)}G`,
            {
              bg: '#991b1b',
              fontSize: 11,
              radius: 7,
            }
          );
        }
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.font = font(11, '600');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('拖拽物品进背包 · 相同同阶装备叠放可 2合1 升阶', w / 2, 247);
      }

      // 4. 5x5 Backpack Grid
      fillRoundRect(
        ctx,
        GRID_X - 8,
        GRID_Y - 8,
        GRID_PIXEL_SIZE + 16,
        GRID_PIXEL_SIZE + 16,
        14,
        'rgba(15, 23, 42, 0.92)',
        'rgba(100, 116, 139, 0.4)',
        1.5
      );

      const unlockableSet = new Set(
        game.phase === 'PREP' && game.pendingUnlocks > 0
          ? getUnlockableCells(game.grid).map((c) => `${c.row},${c.col}`)
          : []
      );

      for (let r = 0; r < GRID_SIZE; r += 1) {
        for (let c = 0; c < GRID_SIZE; c += 1) {
          const cx = GRID_X + c * CELL_SIZE;
          const cy = GRID_Y + r * CELL_SIZE;
          const unlocked = game.grid.unlocked[r][c];
          const canUnlock = unlockableSet.has(`${r},${c}`);

          if (unlocked) {
            fillRoundRect(
              ctx,
              cx + 2,
              cy + 2,
              CELL_SIZE - 4,
              CELL_SIZE - 4,
              8,
              'rgba(30, 41, 59, 0.85)',
              'rgba(71, 85, 105, 0.65)',
              1.2
            );
          } else if (canUnlock) {
            const pulse = 0.55 + 0.45 * Math.sin(time * 6);
            fillRoundRect(
              ctx,
              cx + 2,
              cy + 2,
              CELL_SIZE - 4,
              CELL_SIZE - 4,
              8,
              `rgba(34, 197, 94, ${0.14 + pulse * 0.14})`,
              `rgba(74, 222, 128, ${0.55 + pulse * 0.45})`,
              2
            );
            ctx.fillStyle = '#86efac';
            ctx.font = font(20, '800');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('+', cx + CELL_SIZE / 2, cy + CELL_SIZE / 2 + 1);
          } else {
            fillRoundRect(
              ctx,
              cx + 2,
              cy + 2,
              CELL_SIZE - 4,
              CELL_SIZE - 4,
              8,
              'rgba(15, 23, 42, 0.68)',
              'rgba(51, 65, 85, 0.35)',
              1
            );
            ctx.fillStyle = 'rgba(100, 116, 139, 0.4)';
            ctx.font = font(12, '700');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🔒', cx + CELL_SIZE / 2, cy + CELL_SIZE / 2);
          }
        }
      }

      // Draw placed items (dim the one currently being dragged)
      const combatStateById = new Map();
      if (game.phase === 'COMBAT' && game.combat) {
        for (const st of game.combat.itemStates) {
          combatStateById.set(st.instanceId, st);
        }
      }

      const buffedIds = new Set(activeSynergy.links.map((l) => l.toId));

      for (const item of game.grid.items) {
        const isDraggingThis =
          drag && drag.source === 'bag' && drag.moved && drag.instanceId === item.instanceId;
        const rect = getItemRect(item.row, item.col, item.itemId, item.rotated);
        const cst = combatStateById.get(item.instanceId);
        drawPlacedItemTile(ctx, rect, item.itemId, item.tier, {
          cdProgress: cst ? cst.cdProgress : 0,
          flashAlpha: cst ? cst.flashTimer * 2.4 : 0,
          selected: item.instanceId === selectedInstanceId,
          buffed: buffedIds.has(item.instanceId),
          opacity: isDraggingThis ? 0.28 : 1,
        });
      }

      // Draw active synergy lines on the grid
      const itemMap = new Map(game.grid.items.map((it) => [it.instanceId, it]));
      if (drag && drag.moved) {
        const evalRes = getDragEvaluation(drag);
        if (evalRes.status === 'valid') {
          itemMap.set(drag.source === 'bag' ? drag.instanceId : -1, {
            instanceId: drag.source === 'bag' ? drag.instanceId : -1,
            itemId: drag.itemId,
            tier: drag.tier,
            row: evalRes.row,
            col: evalRes.col,
            rotated: drag.rotated,
          });
        }
      }

      for (const link of activeSynergy.links) {
        const from = itemMap.get(link.fromId);
        const to = itemMap.get(link.toId);
        if (!from || !to) continue;
        const p1 = getItemCenter(from);
        const p2 = getItemCenter(to);
        ctx.save();
        ctx.strokeStyle = link.color;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = link.color;
        ctx.beginPath();
        ctx.arc((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Drag placement preview highlight
      if (drag && drag.moved) {
        const evalRes = getDragEvaluation(drag);
        const previewCells =
          evalRes.status === 'merge'
            ? getItemCells(evalRes.mergeTarget)
            : getCellsForPlacement(drag.itemId, evalRes.row, evalRes.col, drag.rotated);

        for (const cell of previewCells) {
          if (cell.row < 0 || cell.row >= GRID_SIZE || cell.col < 0 || cell.col >= GRID_SIZE) {
            continue;
          }
          const cx = GRID_X + cell.col * CELL_SIZE;
          const cy = GRID_Y + cell.row * CELL_SIZE;
          const fill =
            evalRes.status === 'merge'
              ? 'rgba(250, 204, 21, 0.42)'
              : evalRes.status === 'valid'
              ? 'rgba(34, 197, 94, 0.34)'
              : 'rgba(239, 68, 68, 0.36)';
          const border =
            evalRes.status === 'merge'
              ? '#fde047'
              : evalRes.status === 'valid'
              ? '#4ade80'
              : '#f87171';
          fillRoundRect(ctx, cx + 3, cy + 3, CELL_SIZE - 6, CELL_SIZE - 6, 8, fill, border, 2);
        }

        if (evalRes.status === 'merge') {
          const targetRect = getItemRect(
            evalRes.mergeTarget.row,
            evalRes.mergeTarget.col,
            evalRes.mergeTarget.itemId,
            evalRes.mergeTarget.rotated
          );
          ctx.fillStyle = '#fef08a';
          ctx.font = font(12, '800');
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('2合1 升阶!', targetRect.x + targetRect.w / 2, targetRect.y - 10);
        }
      }

      // 5. Bottom Dock: Shop / Recycle Zone / Combat Telemetry
      if (drag && drag.source === 'bag' && drag.moved) {
        const hoveringRecycle = pointInRect(drag.x, drag.y, hitAreas.recycleZone);
        const refund = getItemSellPrice(drag.itemId, drag.tier);
        fillRoundRect(
          ctx,
          hitAreas.recycleZone.x,
          hitAreas.recycleZone.y,
          hitAreas.recycleZone.w,
          hitAreas.recycleZone.h,
          16,
          hoveringRecycle ? 'rgba(220, 38, 38, 0.42)' : 'rgba(127, 29, 29, 0.32)',
          hoveringRecycle ? '#fca5a5' : 'rgba(248, 113, 113, 0.65)',
          2
        );
        ctx.fillStyle = '#fecaca';
        ctx.font = font(16, '800');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`拖至此处半价回收出售（+${refund} 金币）`, w / 2, hitAreas.recycleZone.y + 46);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = font(12, '500');
        ctx.fillText('或拖回网格调整位置 / 叠放同阶装备 2合1 升阶（按 R 旋转）', w / 2, hitAreas.recycleZone.y + 76);
      } else if (game.phase === 'PREP') {
        // 3 Shop Item Cards
        for (let i = 0; i < game.shop.slots.length; i += 1) {
          const offer = game.shop.slots[i];
          const card = hitAreas.shopCards[i];
          if (!offer || offer.sold) {
            fillRoundRect(ctx, card.x, card.y, card.w, card.h, 12, 'rgba(15, 23, 42, 0.5)', 'rgba(51, 65, 85, 0.4)', 1);
            ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
            ctx.font = font(12, '700');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('已售罄', card.x + card.w / 2, card.y + card.h / 2);
            continue;
          }

          const def = getItemDef(offer.itemId);
          const affordable = game.gold >= offer.cost;
          ctx.save();
          if (!affordable) ctx.globalAlpha = 0.55;

          fillRoundRect(
            ctx,
            card.x,
            card.y,
            card.w,
            card.h,
            12,
            'rgba(30, 41, 59, 0.92)',
            affordable ? def.color : 'rgba(71, 85, 105, 0.6)',
            1.6
          );

          // Size badge top-left
          fillRoundRect(ctx, card.x + 6, card.y + 6, 30, 17, 5, 'rgba(15, 23, 42, 0.85)');
          ctx.fillStyle = '#cbd5e1';
          ctx.font = font(10, '700');
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${def.width}×${def.height}`, card.x + 21, card.y + 15);

          // Price pill top-right
          fillRoundRect(ctx, card.x + card.w - 38, card.y + 6, 32, 17, 5, 'rgba(250, 204, 21, 0.2)');
          ctx.fillStyle = '#fde047';
          ctx.fillText(`¥${offer.cost}`, card.x + card.w - 22, card.y + 15);

          // Item icon
          drawItemIcon(ctx, offer.itemId, card.x + card.w / 2, card.y + 58, 52);

          // Name & short desc
          ctx.fillStyle = '#f8fafc';
          ctx.font = font(13, '800');
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(def.name, card.x + card.w / 2, card.y + 92);

          ctx.fillStyle = '#94a3b8';
          ctx.font = font(10, '500');
          drawWrappedText(ctx, def.shortDesc, card.x + card.w / 2, card.y + 112, card.w - 12, 13, 2);

          ctx.restore();
        }

        // Control row: Refresh, Lock, Rotate
        drawButton(ctx, hitAreas.refreshBtn, `刷新 (${REFRESH_COST}G)`, {
          bg: '#1e293b',
          border: 'rgba(250, 204, 21, 0.5)',
          fontSize: 13,
          radius: 10,
          disabled: game.gold < REFRESH_COST,
        });
        drawButton(ctx, hitAreas.lockBtn, game.shop.locked ? '已锁定 🔒' : '锁定商店', {
          bg: game.shop.locked ? '#0369a1' : '#1e293b',
          border: game.shop.locked ? '#7dd3fc' : 'rgba(148, 163, 184, 0.4)',
          fontSize: 13,
          radius: 10,
        });
        drawButton(ctx, hitAreas.rotateBtn, '旋转 (R)', {
          bg: '#1e293b',
          border: 'rgba(148, 163, 184, 0.4)',
          fontSize: 13,
          radius: 10,
        });

        // Start Battle CTA
        drawButton(ctx, hitAreas.battleBtn, `开始第 ${game.wave} 波战斗`, {
          bg: '#22c55e',
          bgEnd: '#15803d',
          border: '#bbf7d0',
          fontSize: 17,
          radius: 14,
          glow: 'rgba(34, 197, 94, 0.42)',
        });
      } else if (game.phase === 'COMBAT' && game.combat) {
        fillRoundRect(ctx, 16, 562, 358, 224, 16, 'rgba(15, 23, 42, 0.88)', 'rgba(56, 189, 248, 0.35)', 1.5);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = font(14, '800');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('实时战况统计', w / 2, 580);

        const statsRows = [
          `已激活羁绊连线：${game.combat.links.length} 条`,
          `本波累计输出：${game.combat.totalDamageDealt}`,
          `本波暴击偷金：+${game.combat.goldStolen} G`,
          `已持有肉鸽强化：${game.ownedRelics.length > 0 ? game.ownedRelics.map((r) => r.name).join(' / ') : '暂无'}`,
        ];
        ctx.font = font(12, '600');
        ctx.fillStyle = '#cbd5e1';
        statsRows.forEach((line, idx) => {
          ctx.fillText(line, w / 2, 616 + idx * 30);
        });
      }

      // Floating drag ghost rendered above everything except modals
      if (drag && drag.moved) {
        const { width, height } = getItemDimensions(drag.itemId, drag.rotated);
        const ghostW = width * CELL_SIZE;
        const ghostH = height * CELL_SIZE;
        drawPlacedItemTile(
          ctx,
          {
            x: drag.x - ghostW / 2,
            y: drag.y - ghostH / 2,
            w: ghostW,
            h: ghostH,
          },
          drag.itemId,
          drag.tier,
          { selected: true, opacity: 0.92 }
        );
      }

      // Combat floating numbers
      for (const f of floats) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, f.life * 1.3);
        ctx.font = font(f.size, '800');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.lineWidth = 3;
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }

      // Toast banner (positioned at top of arena so it never overlaps the grid hint/expansion bar)
      if (toast) {
        fillRoundRect(ctx, 56, 74, w - 112, 30, 15, 'rgba(15, 23, 42, 0.96)', toast.color, 1.5);
        ctx.fillStyle = toast.color;
        ctx.font = font(12, '700');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(toast.text, w / 2, 89);
      }

      // 6. Modals: RELIC (3-choice) / VICTORY / DEFEAT
      if (game.phase === 'RELIC') {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#fde047';
        ctx.font = font(22, '800');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('肉鸽强化 · 三选一', w / 2, 154);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = font(13, '500');
        ctx.fillText('选择 1 项永久增益，立即生效', w / 2, 190);

        game.relicChoices.forEach((relic, i) => {
          const card = hitAreas.relicCards[i];
          fillRoundRect(ctx, card.x, card.y, card.w, card.h, 16, 'rgba(30, 41, 59, 0.96)', relic.color, 2);
          ctx.fillStyle = relic.color;
          ctx.font = font(17, '800');
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(relic.name, card.x + 20, card.y + 18);

          ctx.fillStyle = '#e2e8f0';
          ctx.font = font(13, '500');
          drawWrappedText(ctx, relic.desc, card.x + 20, card.y + 48, card.w - 40, 20, 2);

          fillRoundRect(ctx, card.x + card.w - 76, card.y + 16, 58, 24, 8, 'rgba(255,255,255,0.12)');
          ctx.fillStyle = '#ffffff';
          ctx.font = font(11, '700');
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('选择', card.x + card.w - 47, card.y + 28);
        });
      }

      if (game.phase === 'VICTORY' || game.phase === 'DEFEAT') {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
        ctx.fillRect(0, 0, w, h);

        const won = game.phase === 'VICTORY';
        fillRoundRect(
          ctx,
          32,
          240,
          w - 64,
          388,
          20,
          'rgba(15, 23, 42, 0.96)',
          won ? '#4ade80' : '#f87171',
          2
        );

        ctx.fillStyle = won ? '#4ade80' : '#f87171';
        ctx.font = font(28, '800');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(won ? '通关胜利！' : '挑战失败', w / 2, 274);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = font(14, '600');
        ctx.fillText(
          won ? '成功击败第 10 波关底 Boss · 猩红魔龙' : `止步于第 ${game.wave} 波`,
          w / 2,
          324
        );
        ctx.fillStyle = '#94a3b8';
        ctx.font = font(13, '500');
        ctx.fillText(`背包装备数：${game.grid.items.length} 件`, w / 2, 368);
        ctx.fillText(`获得肉鸽强化：${game.ownedRelics.length} 项`, w / 2, 398);
        ctx.fillText(`剩余金币：${game.gold} G`, w / 2, 428);

        drawButton(ctx, hitAreas.restartBtn, '再来一局', {
          bg: '#22c55e',
          bgEnd: '#15803d',
          border: '#bbf7d0',
          fontSize: 17,
          radius: 14,
        });
        drawButton(ctx, hitAreas.endFeedBtn, '返回 Feed 试玩', {
          bg: '#334155',
          fontSize: 14,
          radius: 12,
        });
      }
    },
  };
}
