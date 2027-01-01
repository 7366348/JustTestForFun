import {
  GRID_SIZE,
  canPlaceItem,
  canUnlockCell,
  findMergeTarget,
  findSwapTarget,
  getCellsForPlacement,
  getItemAtCell,
  getItemCells,
  getUnlockableCells,
} from '../src/core/grid.js';
import { getItemDef, getItemDimensions, getItemSellPrice, getTierValue } from '../src/core/items.js';
import { computeSynergies, getSynergyStarCells } from '../src/core/synergy.js';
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
  drawFittedText,
  drawWrappedText,
  fillRoundRect,
  font,
  pointInRect,
} from '../src/ui/canvasUtils.js';
import { drawEnemyAvatar, drawItemIcon, drawPlacedItemTile } from '../src/ui/itemRenderer.js';
import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from '../src/runtime/viewport.js';

export const CELL_SIZE = 54;
export const GRID_X = 60;
export const GRID_Y = 268;
export const GRID_PIXEL_SIZE = CELL_SIZE * GRID_SIZE;
export const DRAG_THRESHOLD = 10;
export const TOUCH_DRAG_OFFSET_Y = -44;

export function isModalPhase(phase) {
  return phase === 'RELIC' || phase === 'VICTORY' || phase === 'DEFEAT';
}

export function computeDragPoint(point, pointerType = 'mouse', moved = true) {
  const offsetY = pointerType === 'touch' && moved ? TOUCH_DRAG_OFFSET_Y : 0;
  return {
    x: point.x,
    y: Math.max(24, point.y + offsetY),
  };
}

export function getDetailLayout(viewport = { logicalWidth: LOGICAL_WIDTH, logicalHeight: LOGICAL_HEIGHT }) {
  const w = viewport.logicalWidth;
  const shopCards = [0, 1, 2].map((i) => ({
    x: 16 + i * 123,
    y: 546,
    w: 112,
    h: 140,
  }));
  return {
    logicalWidth: w,
    logicalHeight: viewport.logicalHeight,
    gridRect: { x: GRID_X, y: GRID_Y, w: GRID_PIXEL_SIZE, h: GRID_PIXEL_SIZE },
    // Top HUD (all interactive controls >= 44x44 logical px, >= 8px gap between destructive/adjacent buttons)
    backBtn: { x: 10, y: 18, w: 56, h: 44 },
    wavePill: { x: 70, y: 18, w: 66, h: 44 },
    hpPill: { x: 140, y: 18, w: 72, h: 44 },
    goldPill: { x: 216, y: 18, w: 62, h: 44 },
    resetHudBtn: { x: 284, y: 18, w: 44, h: 44 },
    muteHudBtn: { x: 336, y: 18, w: 44, h: 44 },
    // Mid bar controls (>= 44x44, 8px gap between Rotate and Sell to prevent accidental selling)
    speedBtn: { x: 290, y: 217, w: 86, h: 44 },
    inlineRotateBtn: { x: 240, y: 217, w: 66, h: 44 },
    inlineSellBtn: { x: 314, y: 217, w: 66, h: 44 },
    // Shop & Recycle
    shopCards,
    recycleZone: { x: 16, y: 546, w: 358, h: 140 },
    // Bottom action row (>= 44px tall, 11px spacing)
    refreshBtn: { x: 16, y: 694, w: 112, h: 44 },
    lockBtn: { x: 139, y: 694, w: 112, h: 44 },
    rotateBtn: { x: 262, y: 694, w: 112, h: 44 },
    battleBtn: { x: 16, y: 746, w: 358, h: 56 },
    // Modals
    relicCards: [0, 1, 2].map((i) => ({
      x: 26,
      y: 234 + i * 124,
      w: 338,
      h: 110,
    })),
    restartBtn: { x: 48, y: 504, w: 294, h: 52 },
    endFeedBtn: { x: 84, y: 568, w: 222, h: 46 },
  };
}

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

function buildShopPreviewSummary(itemId, tier = 1) {
  const def = getItemDef(itemId);
  const parts = [`${def.name}${'★'.repeat(tier)} (${def.width}×${def.height})`];
  if (def.damage) {
    parts.push(`伤${getTierValue(def.damage, tier)}`);
    if (def.critChance) parts.push(`暴${Math.round(def.critChance * 100)}%`);
  }
  if (def.shield) parts.push(`盾${getTierValue(def.shield, tier)}`);
  if (def.poisonStacks) parts.push(`毒${getTierValue(def.poisonStacks, tier)}`);
  if (def.thorns) parts.push(`反伤${getTierValue(def.thorns, tier)}`);
  if (def.cooldown) parts.push(`CD ${def.cooldown}s`);
  return {
    line1: parts.join(' · '),
    line2: `★ ${def.desc}`,
  };
}

function buildBagInspectorSummary(item, stats) {
  const def = getItemDef(item.itemId);
  const parts = [`${def.name}${'★'.repeat(item.tier)}`];
  if (stats?.damage) {
    parts.push(`伤${stats.damage}`);
    parts.push(`暴${Math.round((stats.critChance || 0) * 100)}%`);
  }
  if (stats?.shield) parts.push(`盾${stats.shield}`);
  if (stats?.poisonStacks) parts.push(`毒${stats.poisonStacks}`);
  if (stats?.thorns) parts.push(`反伤${stats.thorns}`);
  if (stats?.effectiveCooldown) {
    const hasted = stats.cdSpeed > 1.001;
    parts.push(`CD ${stats.effectiveCooldown}s${hasted ? '⚡' : ''}`);
  }
  if (stats?.moneyPouchMode === 'crit_steal') parts.push(`暴击+${stats.critStealGold}G`);
  if (stats?.moneyPouchMode === 'wave_gold') parts.push(`每波+${stats.waveGold}G`);

  const synCount = stats?.synergyCount || 0;
  let line2 = `★ ${def.shortDesc}`;
  if (synCount > 0) {
    const tags = stats?.synergyTags?.length ? stats.synergyTags.join(' · ') : def.shortDesc;
    line2 = `✦连携×${synCount} · ${tags}`;
  }

  return {
    line1: parts.join(' · '),
    line2,
  };
}

export function createDetailScene({ switchScene, audio = null, storage = null }) {
  let game = createGameState();
  let time = 0;
  let selectedInstanceId = null;
  let selectedShopSlot = null;
  let drag = null; // { source: 'shop'|'bag', slotIndex?, instanceId?, itemId, tier, rotated, x, y, rawX, rawY, startX, startY, originX, originY, pointerType, moved }
  let snapBack = null; // { itemId, tier, rotated, fromX, fromY, toX, toY, timer, maxTimer }
  let floats = [];
  let slashes = [];
  let particles = [];
  let rings = [];
  let linkPulseByItem = new Map();
  let shakeTimer = 0;
  let shakeMag = 0;
  let screenFlash = { alpha: 0, color: '#facc15' };
  let waveBanner = null; // { title, subtitle, color, timer, maxTimer }
  let toast = null; // { text, color, timer }
  let resetConfirmTimer = 0;
  let initialized = false;
  let hitAreas = {};

  function showToast(text, color = '#fde047', duration = 1.6) {
    toast = { text, color, timer: duration };
  }

  function triggerShake(duration = 0.16, magnitude = 8) {
    shakeTimer = Math.max(shakeTimer, duration);
    shakeMag = Math.max(shakeMag, magnitude);
  }

  function triggerFlash(color, alpha = 0.14) {
    screenFlash = { color, alpha: Math.max(screenFlash.alpha, alpha) };
  }

  function spawnRing(x, y, color, maxRadius = 46) {
    rings.push({ x, y, color, radius: 8, maxRadius, life: 0.34, maxLife: 0.34 });
  }

  function spawnBurst(x, y, color, count = 12, speedScale = 1) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = (55 + Math.random() * 110) * speedScale;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.32 + Math.random() * 0.25,
        maxLife: 0.57,
        color,
        size: 2 + Math.random() * 2.5,
      });
    }
  }

  function persistState({ finished = false, won = false } = {}) {
    if (!storage) return;
    storage.saveRun(game);
    storage.recordProgress(game, { finished, won });
  }

  function resetRun({ silent = false } = {}) {
    game = createGameState();
    selectedInstanceId = null;
    selectedShopSlot = null;
    drag = null;
    snapBack = null;
    floats = [];
    slashes = [];
    particles = [];
    rings = [];
    linkPulseByItem.clear();
    shakeTimer = 0;
    shakeMag = 0;
    screenFlash = { alpha: 0, color: '#facc15' };
    waveBanner = null;
    resetConfirmTimer = 0;
    storage?.clearRun();
    persistState();
    if (!silent) {
      showToast('已开始全新冒险！', '#4ade80', 1.3);
    }
  }

  function pushFloat(x, y, text, color = '#ffffff', size = 14) {
    floats.push({
      x: x + (Math.random() - 0.5) * 24,
      y,
      text,
      color,
      size,
      life: 0.92,
    });
  }

  function getEnemyPosition(index, count) {
    if (count === 1) {
      return { x: 266, y: 136 };
    }
    return index === 0 ? { x: 214, y: 136 } : { x: 318, y: 136 };
  }

  function handleCombatEvents(events) {
    if (!game.combat) return;
    const enemies = game.combat.enemies;
    const findEnemyPos = (uid) => {
      const idx = enemies.findIndex((e) => e.uid === uid);
      return getEnemyPosition(idx >= 0 ? idx : 0, enemies.length);
    };

    for (const evt of events) {
      if (evt.sourceItemId) {
        linkPulseByItem.set(evt.sourceItemId, 0.35);
      }

      if (evt.type === 'damage') {
        const pos = findEnemyPos(evt.targetUid);
        const color =
          evt.itemId === 'poison_dagger'
            ? '#86efac'
            : evt.itemId === 'greatsword'
            ? '#fdba74'
            : '#e2e8f0';
        pushFloat(pos.x, pos.y - 26, `-${evt.amount}`, '#f8fafc', 15);
        slashes.push({
          x: pos.x + (Math.random() - 0.5) * 18,
          y: pos.y - 6 + (Math.random() - 0.5) * 16,
          angle: (Math.random() - 0.5) * 1.4,
          color,
          width: evt.itemId === 'greatsword' ? 6 : 4,
          life: 0.22,
          maxLife: 0.22,
        });
        spawnBurst(pos.x, pos.y - 6, color, 8, 0.8);
        triggerShake(0.08, 3.5);
        audio?.play('attack');
      } else if (evt.type === 'crit') {
        const pos = findEnemyPos(evt.targetUid);
        pushFloat(pos.x, pos.y - 34, `暴击 -${evt.amount}!`, '#facc15', 18);
        slashes.push({
          x: pos.x + (Math.random() - 0.5) * 14,
          y: pos.y - 6 + (Math.random() - 0.5) * 12,
          angle: -0.65 + (Math.random() - 0.5) * 0.5,
          color: '#fef08a',
          width: 7,
          life: 0.28,
          maxLife: 0.28,
        });
        spawnRing(pos.x, pos.y - 6, '#facc15', 46);
        spawnBurst(pos.x, pos.y - 6, '#facc15', 16, 1.15);
        triggerShake(0.18, 9);
        triggerFlash('#facc15', 0.14);
        audio?.play('crit');
      } else if (evt.type === 'counter') {
        const pos = findEnemyPos(evt.targetUid);
        pushFloat(pos.x, pos.y - 16, `格挡反伤 -${evt.amount}`, '#38bdf8', 13);
        spawnBurst(pos.x, pos.y - 6, '#38bdf8', 8, 0.85);
      } else if (evt.type === 'poison_apply') {
        const pos = findEnemyPos(evt.targetUid);
        pushFloat(pos.x, pos.y - 12, `中毒 +${evt.stacks}`, '#4ade80', 12);
        spawnBurst(pos.x, pos.y - 6, '#22c55e', 7, 0.65);
        audio?.play('poison');
      } else if (evt.type === 'poison_tick') {
        const pos = findEnemyPos(evt.targetUid);
        pushFloat(pos.x, pos.y - 20, `毒素 -${evt.amount}`, '#22c55e', 14);
        spawnBurst(pos.x, pos.y - 6, '#4ade80', 6, 0.55);
      } else if (evt.type === 'shield') {
        pushFloat(82, 120, `护盾 +${evt.amount}`, '#38bdf8', 14);
        spawnRing(82, 138, '#38bdf8', 42);
        audio?.play('shield');
      } else if (evt.type === 'thorns') {
        const pos = findEnemyPos(evt.targetUid);
        pushFloat(
          pos.x,
          pos.y - 24,
          evt.doubled ? `双倍反伤 -${evt.amount}!` : `反伤 -${evt.amount}`,
          '#c084fc',
          evt.doubled ? 16 : 14
        );
        spawnRing(pos.x, pos.y - 6, '#c084fc', evt.doubled ? 44 : 30);
        spawnBurst(pos.x, pos.y - 6, '#c084fc', evt.doubled ? 14 : 8, 0.9);
        audio?.play('thorns');
      } else if (evt.type === 'gold_steal') {
        pushFloat(266, 94, `偷金 +${evt.amount}G`, '#fbbf24', 15);
        audio?.play('sell');
      } else if (evt.type === 'enemy_attack') {
        if (evt.hpLost > 0) {
          pushFloat(82, 130, `-${evt.hpLost}`, '#f87171', 16);
          spawnBurst(82, 138, '#f87171', 10, 0.85);
          triggerShake(0.14, 7);
          triggerFlash('#ef4444', 0.14);
          audio?.play('hit');
        } else {
          pushFloat(82, 130, `格挡 ${evt.blocked}`, '#93c5fd', 13);
          spawnRing(82, 138, '#93c5fd', 36);
          audio?.play('shield');
        }
      } else if (evt.type === 'enrage') {
        const pos = findEnemyPos(evt.sourceUid);
        pushFloat(pos.x, pos.y - 38, `狂暴! 攻+${evt.attackGain}`, '#ef4444', 17);
        spawnRing(pos.x, pos.y - 6, '#ef4444', 58);
        spawnBurst(pos.x, pos.y - 6, '#ef4444', 18, 1.2);
        triggerShake(0.24, 11);
        triggerFlash('#ef4444', 0.18);
        audio?.play('enrage');
      } else if (evt.type === 'victory') {
        audio?.play('victory');
        if (game.phase === 'VICTORY') {
          persistState({ finished: true, won: true });
        } else {
          persistState();
        }
        showToast(
          game.lastWaveSummary
            ? `胜利！获得 +${game.lastWaveSummary.totalGoldGained} 金币`
            : '波次胜利！',
          '#4ade80'
        );
      } else if (evt.type === 'defeat') {
        audio?.play('defeat');
        persistState({ finished: true, won: false });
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
    if (check.ok) {
      return { status: 'valid', row, col };
    }
    if (dragState.source === 'bag') {
      const swapPlan = findSwapTarget(
        game.grid,
        dragState.instanceId,
        row,
        col,
        dragState.rotated
      );
      if (swapPlan) {
        return { status: 'swap', row, col, swapPlan };
      }
    }
    return { status: 'invalid', reason: check.reason, row, col };
  }

  function getStaticHitAreas() {
    return getDetailLayout();
  }

  function triggerSnapBack(activeDrag) {
    if (!activeDrag || !activeDrag.moved) return;
    snapBack = {
      itemId: activeDrag.itemId,
      tier: activeDrag.tier,
      rotated: activeDrag.rotated,
      fromX: activeDrag.x,
      fromY: activeDrag.y,
      toX: activeDrag.originX ?? activeDrag.startX,
      toY: activeDrag.originY ?? activeDrag.startY,
      timer: 0.18,
      maxTimer: 0.18,
    };
  }

  function tryRotateSelectedOrDragged() {
    if (drag) {
      drag.rotated = !drag.rotated;
      audio?.play('rotate');
      return;
    }
    if (selectedInstanceId !== null && game.phase === 'PREP') {
      const res = rotateBagItem(game, selectedInstanceId);
      if (res.ok) {
        audio?.play('rotate');
        if (res.unchanged) {
          showToast('1×1 / 2×2 方形装备无需旋转', '#94a3b8', 1.1);
        } else {
          persistState();
        }
      } else {
        showToast('周围空间不足，无法旋转', '#f87171');
      }
    } else if (game.phase === 'PREP') {
      showToast('先点选背包内装备，再点击旋转', '#94a3b8');
    }
  }

  return {
    onEnter(params = {}) {
      hitAreas = getStaticHitAreas();
      if (!initialized) {
        initialized = true;
        const saved = storage?.loadRun();
        if (saved && saved.phase !== 'VICTORY' && saved.phase !== 'DEFEAT') {
          game = saved;
          if (game.wave > 1 || game.grid.items.length > 1 || game.ownedRelics.length > 0) {
            showToast(`已恢复上次进度 · 第 ${game.wave} 波`, '#38bdf8', 1.8);
          }
        } else {
          resetRun({ silent: true });
        }
      } else if (params.fresh || game.phase === 'VICTORY' || game.phase === 'DEFEAT') {
        resetRun({ silent: true });
      }
    },

    onVisibilityChange(hidden) {
      if (hidden) {
        drag = null;
        persistState();
      }
    },

    getStateSnapshot() {
      const syn = computeSynergies(game.grid, game.relicMods);
      return {
        scene: 'detail',
        phase: game.phase,
        wave: game.wave,
        hp: game.hp,
        maxHp: game.maxHp,
        gold: game.gold,
        pendingUnlocks: game.pendingUnlocks,
        bagItemCount: game.grid.items.length,
        activeSynergyLinks: syn.links.length,
        selectedInstanceId,
        selectedShopSlot,
        shopLocked: game.shop.locked,
        isDragging: Boolean(drag && drag.moved),
        hasSnapBack: Boolean(snapBack),
        ownedRelics: game.ownedRelics.map((r) => r.id),
        runStats: game.runStats,
      };
    },

    update(dt) {
      time += dt;
      if (snapBack) {
        snapBack.timer -= dt;
        if (snapBack.timer <= 0) snapBack = null;
      }
      if (resetConfirmTimer > 0) {
        resetConfirmTimer = Math.max(0, resetConfirmTimer - dt);
      }
      if (toast) {
        toast.timer -= dt;
        if (toast.timer <= 0) toast = null;
      }
      if (waveBanner) {
        waveBanner.timer -= dt;
        if (waveBanner.timer <= 0) waveBanner = null;
      }
      if (shakeTimer > 0) {
        shakeTimer = Math.max(0, shakeTimer - dt);
        if (shakeTimer <= 0) shakeMag = 0;
      }
      if (screenFlash.alpha > 0) {
        screenFlash.alpha = Math.max(0, screenFlash.alpha - dt * 0.9);
      }
      for (const [id, t] of linkPulseByItem.entries()) {
        const next = t - dt;
        if (next <= 0) linkPulseByItem.delete(id);
        else linkPulseByItem.set(id, next);
      }

      for (let i = rings.length - 1; i >= 0; i -= 1) {
        const ring = rings[i];
        ring.life -= dt;
        const p = 1 - Math.max(0, ring.life / ring.maxLife);
        ring.radius = 8 + (ring.maxRadius - 8) * p;
        if (ring.life <= 0) rings.splice(i, 1);
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.93;
        p.vy *= 0.93;
        if (p.life <= 0) particles.splice(i, 1);
      }

      for (let i = slashes.length - 1; i >= 0; i -= 1) {
        slashes[i].life -= dt;
        if (slashes[i].life <= 0) slashes.splice(i, 1);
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

    onPointerDown(point, rawEvent = null) {
      hitAreas = getStaticHitAreas();
      const pointerType = rawEvent?.pointerType || 'mouse';

      // Modals take absolute priority and intercept ALL background clicks (including Top HUD)
      if (game.phase === 'RELIC') {
        for (let i = 0; i < game.relicChoices.length; i += 1) {
          if (pointInRect(point.x, point.y, hitAreas.relicCards[i])) {
            const relic = game.relicChoices[i];
            chooseRelic(game, relic.id);
            audio?.play('relic');
            persistState();
            showToast(`已获得强化：${relic.name}`, relic.color);
            return;
          }
        }
        return;
      }

      if (game.phase === 'VICTORY' || game.phase === 'DEFEAT') {
        if (pointInRect(point.x, point.y, hitAreas.restartBtn)) {
          audio?.play('click');
          resetRun();
          return;
        }
        if (pointInRect(point.x, point.y, hitAreas.endFeedBtn)) {
          audio?.play('click');
          switchScene('feed');
          return;
        }
        return;
      }

      // Top HUD buttons (active during PREP and COMBAT)
      if (pointInRect(point.x, point.y, hitAreas.backBtn)) {
        audio?.play('click');
        persistState();
        switchScene('feed');
        return;
      }
      if (pointInRect(point.x, point.y, hitAreas.muteHudBtn)) {
        audio?.toggleMute();
        audio?.play('click');
        return;
      }
      if (pointInRect(point.x, point.y, hitAreas.resetHudBtn)) {
        audio?.play('click');
        if (resetConfirmTimer > 0) {
          resetRun();
        } else {
          resetConfirmTimer = 3.0;
          showToast('再次点击 ↺ 确认重置本局进度', '#fbbf24', 2.6);
        }
        return;
      }

      if (game.phase === 'COMBAT') {
        if (pointInRect(point.x, point.y, hitAreas.speedBtn)) {
          game.battleSpeed = game.battleSpeed === 1 ? 2 : 1;
          audio?.play('click');
          persistState();
        }
        return;
      }

      // PREP phase interactions
      if (selectedInstanceId !== null && game.pendingUnlocks === 0) {
        if (pointInRect(point.x, point.y, hitAreas.inlineRotateBtn)) {
          tryRotateSelectedOrDragged();
          return;
        }
        if (pointInRect(point.x, point.y, hitAreas.inlineSellBtn)) {
          const res = sellBagItem(game, selectedInstanceId);
          if (res.ok) {
            selectedInstanceId = null;
            audio?.play('sell');
            persistState();
            showToast(`出售成功 +${res.refund}G`, '#fbbf24');
          }
          return;
        }
      }

      // Shop control buttons
      if (pointInRect(point.x, point.y, hitAreas.refreshBtn)) {
        const res = refreshShop(game);
        if (res.ok) {
          selectedShopSlot = null;
          audio?.play('click');
          persistState();
        } else {
          showToast(`需要 ${REFRESH_COST} 金币才能刷新`, '#f87171');
        }
        return;
      }
      if (pointInRect(point.x, point.y, hitAreas.lockBtn)) {
        const locked = toggleLockShop(game);
        audio?.play('click');
        persistState();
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
        selectedShopSlot = null;
        toast = null;
        const res = startWaveCombat(game);
        if (res.ok && game.combat) {
          audio?.play('click');
          const isBoss = game.combat.waveType === 'boss';
          const isElite = game.combat.waveType === 'elite';
          waveBanner = {
            title: `第 ${game.wave} 波 · ${game.combat.waveTitle}`,
            subtitle: isBoss ? '🔥 关底 Boss · 周期狂暴' : isElite ? '⚠ 精英强敌来袭' : '自动战斗开始',
            color: isBoss ? '#f87171' : isElite ? '#facc15' : '#38bdf8',
            timer: 1.4,
            maxTimer: 1.4,
          };
        }
        return;
      }

      // Check Shop cards -> inspect or drag from shop
      for (let i = 0; i < game.shop.slots.length; i += 1) {
        const offer = game.shop.slots[i];
        if (!offer || offer.sold) continue;
        if (pointInRect(point.x, point.y, hitAreas.shopCards[i])) {
          selectedShopSlot = i;
          selectedInstanceId = null;
          if (game.gold < offer.cost) {
            audio?.play('click');
            showToast(`金币不足（需要 ${offer.cost}G）`, '#f87171');
            return;
          }
          const cardRect = hitAreas.shopCards[i];
          drag = {
            source: 'shop',
            slotIndex: i,
            itemId: offer.itemId,
            tier: offer.tier,
            rotated: false,
            x: point.x,
            y: point.y,
            rawX: point.x,
            rawY: point.y,
            startX: point.x,
            startY: point.y,
            originX: cardRect.x + cardRect.w / 2,
            originY: cardRect.y + 56,
            pointerType,
            moved: false,
          };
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
            audio?.play('unlock');
            spawnRing(
              GRID_X + gridCol * CELL_SIZE + CELL_SIZE / 2,
              GRID_Y + gridRow * CELL_SIZE + CELL_SIZE / 2,
              '#4ade80',
              40
            );
            persistState();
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
          selectedShopSlot = null;
          const itemCenter = getItemCenter(item);
          drag = {
            source: 'bag',
            instanceId: item.instanceId,
            itemId: item.itemId,
            tier: item.tier,
            rotated: item.rotated,
            x: point.x,
            y: point.y,
            rawX: point.x,
            rawY: point.y,
            startX: point.x,
            startY: point.y,
            originX: itemCenter.x,
            originY: itemCenter.y,
            pointerType,
            moved: false,
          };
          return;
        }
      }

      selectedInstanceId = null;
      selectedShopSlot = null;
    },

    onPointerMove(point) {
      if (!drag) return;
      drag.rawX = point.x;
      drag.rawY = point.y;
      if (!drag.moved && Math.hypot(point.x - drag.startX, point.y - drag.startY) >= DRAG_THRESHOLD) {
        drag.moved = true;
      }
      const effective = computeDragPoint(point, drag.pointerType, drag.moved);
      drag.x = effective.x;
      drag.y = effective.y;
    },

    onPointerUp(point) {
      if (!drag) return;
      const activeDrag = drag;
      drag = null;

      // Tapping a bag item without dragging keeps it selected & plays subtle click
      if (activeDrag.source === 'bag' && !activeDrag.moved) {
        selectedInstanceId = activeDrag.instanceId;
        selectedShopSlot = null;
        audio?.play('click');
        return;
      }

      // Tapping a shop card without dragging keeps it selected for stat inspection
      if (activeDrag.source === 'shop' && !activeDrag.moved) {
        selectedShopSlot = activeDrag.slotIndex;
        selectedInstanceId = null;
        audio?.play('click');
        return;
      }

      // Dropping an owned bag item onto the bottom Recycle/Sell zone (check raw pointer position)
      if (
        activeDrag.source === 'bag' &&
        pointInRect(point.x, point.y, hitAreas.recycleZone)
      ) {
        const res = sellBagItem(game, activeDrag.instanceId);
        if (res.ok) {
          selectedInstanceId = null;
          audio?.play('sell');
          persistState();
          showToast(`回收出售 +${res.refund} 金币`, '#fbbf24');
        }
        return;
      }

      const dropPoint = computeDragPoint(point, activeDrag.pointerType, activeDrag.moved);
      const evalRes = getDragEvaluation({ ...activeDrag, x: dropPoint.x, y: dropPoint.y });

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
            selectedShopSlot = null;
            const center = getItemCenter(res.item);
            if (res.merged) {
              audio?.play('merge');
              spawnRing(center.x, center.y, '#facc15', 56);
              spawnBurst(center.x, center.y, '#fde047', 18, 1);
              showToast(`2合1 升阶成功！★×${res.item.tier}`, '#facc15');
            } else {
              audio?.play('buy');
              spawnRing(center.x, center.y, '#4ade80', 34);
            }
            persistState();
          } else {
            triggerSnapBack({ ...activeDrag, x: dropPoint.x, y: dropPoint.y });
          }
        } else {
          triggerSnapBack({ ...activeDrag, x: dropPoint.x, y: dropPoint.y });
          showToast('已取消购买 · 请拖入已解锁空格或同阶叠放', '#94a3b8');
        }
      } else if (activeDrag.source === 'bag') {
        if (evalRes.status === 'valid' || evalRes.status === 'merge' || evalRes.status === 'swap') {
          const res = moveBagItem(
            game,
            activeDrag.instanceId,
            evalRes.row,
            evalRes.col,
            activeDrag.rotated
          );
          if (res.ok) {
            selectedInstanceId = res.item.instanceId;
            const center = getItemCenter(res.item);
            if (res.merged) {
              audio?.play('merge');
              spawnRing(center.x, center.y, '#facc15', 56);
              spawnBurst(center.x, center.y, '#fde047', 18, 1);
              showToast(`2合1 升阶成功！★×${res.item.tier}`, '#facc15');
            } else if (res.swapped) {
              audio?.play('swap');
              spawnRing(center.x, center.y, '#38bdf8', 38);
              showToast('装备换位成功 ↔', '#38bdf8', 1.1);
            } else {
              audio?.play('place');
            }
            persistState();
          } else {
            triggerSnapBack({ ...activeDrag, x: dropPoint.x, y: dropPoint.y });
          }
        } else {
          triggerSnapBack({ ...activeDrag, x: dropPoint.x, y: dropPoint.y });
          showToast('位置冲突或未解锁，已回弹还原', '#f87171');
        }
      }
    },

    onPointerCancel() {
      if (drag) {
        triggerSnapBack(drag);
        drag = null;
      }
    },

    render(ctx, viewport) {
      const w = viewport.logicalWidth;
      const h = viewport.logicalHeight;
      hitAreas = getStaticHitAreas();

      ctx.save();
      if (shakeTimer > 0 && shakeMag > 0) {
        const ratio = Math.min(1, shakeTimer / 0.2);
        const mag = shakeMag * ratio;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Background
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0b1120');
      bg.addColorStop(1, '#111827');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 1. Top HUD Bar (y: 18..62, 44px tall touch targets)
      drawButton(ctx, hitAreas.backBtn, '← Feed', {
        bg: 'rgba(30, 41, 59, 0.94)',
        border: 'rgba(148, 163, 184, 0.45)',
        fontSize: 11,
        radius: 10,
      });

      const { wavePill, hpPill, goldPill } = hitAreas;
      fillRoundRect(ctx, wavePill.x, wavePill.y, wavePill.w, wavePill.h, 10, 'rgba(30, 41, 59, 0.92)', 'rgba(96, 165, 250, 0.45)', 1.2);
      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawFittedText(ctx, `${game.wave}/${game.totalWaves} 波`, wavePill.x + wavePill.w / 2, wavePill.y + wavePill.h / 2, wavePill.w - 8, 12, 9, '700');

      fillRoundRect(ctx, hpPill.x, hpPill.y, hpPill.w, hpPill.h, 10, 'rgba(30, 41, 59, 0.92)', 'rgba(248, 113, 113, 0.5)', 1.2);
      ctx.fillStyle = '#fca5a5';
      drawFittedText(ctx, `♥${game.hp}/${game.maxHp}`, hpPill.x + hpPill.w / 2, hpPill.y + hpPill.h / 2, hpPill.w - 8, 12, 9, '700');

      fillRoundRect(ctx, goldPill.x, goldPill.y, goldPill.w, goldPill.h, 10, 'rgba(30, 41, 59, 0.92)', 'rgba(250, 204, 21, 0.55)', 1.2);
      ctx.fillStyle = '#fde047';
      drawFittedText(ctx, `¥${game.gold}`, goldPill.x + goldPill.w / 2, goldPill.y + goldPill.h / 2, goldPill.w - 8, 12, 9, '700');

      drawButton(ctx, hitAreas.resetHudBtn, '↺', {
        bg: resetConfirmTimer > 0 ? 'rgba(180, 83, 9, 0.94)' : 'rgba(30, 41, 59, 0.94)',
        border: resetConfirmTimer > 0 ? '#fde047' : 'rgba(148, 163, 184, 0.45)',
        fontSize: 16,
        radius: 10,
      });

      const muted = audio ? audio.isMuted() : false;
      drawButton(ctx, hitAreas.muteHudBtn, muted ? '🔇' : '🔊', {
        bg: muted ? 'rgba(51, 65, 85, 0.9)' : 'rgba(30, 41, 59, 0.94)',
        border: muted ? 'rgba(148, 163, 184, 0.4)' : 'rgba(250, 204, 21, 0.5)',
        fontSize: 15,
        radius: 10,
      });

      // 2. Combat / Preview Arena (y: 68..210, 142px tall)
      fillRoundRect(ctx, 12, 68, w - 24, 142, 16, 'rgba(15, 23, 42, 0.92)', 'rgba(71, 85, 105, 0.5)', 1.5);

      const waveData = game.phase === 'COMBAT' && game.combat ? game.combat : getPreviewWave(game);
      const enemies = game.phase === 'COMBAT' && game.combat ? game.combat.enemies : waveData.enemies;
      const waveTitle = game.phase === 'COMBAT' && game.combat ? game.combat.waveTitle : waveData.title;

      ctx.fillStyle = waveData.type === 'boss' || waveData.waveType === 'boss' ? '#fca5a5' : '#93c5fd';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawFittedText(ctx, waveTitle, w / 2, 74, w - 48, 12, 10, '700');

      // Left: Player side
      const playerShield = game.phase === 'COMBAT' && game.combat
        ? game.combat.player.shield
        : game.relicMods.startShield || 0;
      const playerHitFlash = game.phase === 'COMBAT' && game.combat ? game.combat.player.hitFlash : 0;

      ctx.save();
      if (playerShield > 0) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(80, 132, 31, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = playerHitFlash > 0 ? '#ffffff' : '#1e3a8a';
      ctx.strokeStyle = playerHitFlash > 0 ? '#f87171' : '#60a5fa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(80, 132, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = playerHitFlash > 0 ? '#0f172a' : '#f8fafc';
      ctx.font = font(12, '800');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('冒险者', 80, 132);
      ctx.restore();

      drawBar(ctx, 28, 166, 104, 12, game.hp / game.maxHp, '#22c55e', 'rgba(15,23,42,0.9)', 5);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawFittedText(ctx, `${game.hp}/${game.maxHp}`, 80, 172, 96, 9, 8, '700');

      ctx.fillStyle = playerShield > 0 ? '#7dd3fc' : '#cbd5e1';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawFittedText(
        ctx,
        playerShield > 0 ? `🛡 护盾 ${playerShield} · 遗物×${game.ownedRelics.length}` : `遗物 ×${game.ownedRelics.length}`,
        80,
        184,
        122,
        10,
        8,
        '700'
      );

      // VS divider
      ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
      ctx.font = font(14, '800');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VS', 146, 132);

      // Right: Enemies
      enemies.forEach((enemy, idx) => {
        const pos = getEnemyPosition(idx, enemies.length);
        const radius = enemies.length === 1 ? (enemy.kind === 'boss' ? 31 : 27) : 22;
        ctx.save();
        if (enemy.hp <= 0) ctx.globalAlpha = 0.25;
        drawEnemyAvatar(ctx, enemy, pos.x, pos.y - 4, radius);
        ctx.restore();

        const barW = enemies.length === 1 ? 132 : 92;
        drawBar(ctx, pos.x - barW / 2, 166, barW, 12, enemy.hp / enemy.maxHp, '#ef4444', 'rgba(15,23,42,0.9)', 5);

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawFittedText(ctx, `${enemy.hp}/${enemy.maxHp}`, pos.x, 172, barW - 8, 9, 8, '700');

        if (game.phase === 'COMBAT' && enemy.hp > 0) {
          drawBar(ctx, pos.x - barW / 2, 180, barW, 5, enemy.cdProgress || 0, '#f59e0b', 'rgba(15,23,42,0.8)', 2);
        }

        const tags = [`攻${enemy.attack}`];
        if (enemy.shield > 0) tags.push(`盾${enemy.shield}`);
        if (enemy.poison > 0) tags.push(`毒${enemy.poison}`);
        if (enemy.enrageStacks > 0) tags.push(`狂×${enemy.enrageStacks}`);
        ctx.fillStyle = enemy.enrageStacks > 0 ? '#fca5a5' : enemy.poison > 0 ? '#86efac' : '#cbd5e1';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        drawFittedText(ctx, tags.join(' · '), pos.x, 188, enemies.length === 1 ? 196 : 100, 10, 8, '700');
      });

      // Wave announcement banner inside arena
      if (waveBanner && game.phase === 'COMBAT') {
        const alpha = Math.min(1, waveBanner.timer * 2.2);
        ctx.save();
        ctx.globalAlpha = alpha;
        fillRoundRect(ctx, 48, 102, w - 96, 56, 14, 'rgba(2, 6, 23, 0.94)', waveBanner.color, 2);
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawFittedText(ctx, waveBanner.title, w / 2, 122, w - 116, 15, 11, '800');
        ctx.fillStyle = waveBanner.color;
        drawFittedText(ctx, waveBanner.subtitle, w / 2, 143, w - 116, 11, 9, '700');
        ctx.restore();
      }

      // Compute active/previewed synergies
      const dragEval = drag && drag.moved ? getDragEvaluation(drag) : null;
      const activeSynergy = (() => {
        if (drag && drag.moved && dragEval) {
          if (dragEval.status === 'valid') {
            return computeSynergies(game.grid, game.relicMods, {
              instanceId: drag.source === 'bag' ? drag.instanceId : -1,
              itemId: drag.itemId,
              tier: drag.tier,
              row: dragEval.row,
              col: dragEval.col,
              rotated: drag.rotated,
            });
          }
          if (dragEval.status === 'swap' && dragEval.swapPlan) {
            const sp = dragEval.swapPlan;
            return computeSynergies(game.grid, game.relicMods, [
              {
                instanceId: drag.instanceId,
                itemId: drag.itemId,
                tier: drag.tier,
                row: dragEval.row,
                col: dragEval.col,
                rotated: drag.rotated,
              },
              {
                instanceId: sp.target.instanceId,
                itemId: sp.target.itemId,
                tier: sp.target.tier,
                row: sp.targetNewRow,
                col: sp.targetNewCol,
                rotated: sp.targetNewRotated,
              },
            ]);
          }
        }
        return computeSynergies(game.grid, game.relicMods);
      })();

      // 3. Mid Status / Inspector Bar (y: 216..262, 46px tall)
      if (game.phase === 'COMBAT') {
        fillRoundRect(ctx, 12, 217, 272, 44, 10, 'rgba(15, 23, 42, 0.88)', 'rgba(56, 189, 248, 0.35)', 1.2);
        ctx.fillStyle = '#93c5fd';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        drawFittedText(
          ctx,
          `⚔ 自动战斗中（背包锁定）· 连携×${activeSynergy.links.length}`,
          22,
          239,
          252,
          12,
          9,
          '700'
        );
        drawButton(ctx, hitAreas.speedBtn, `${game.battleSpeed}x 速度`, {
          bg: game.battleSpeed === 2 ? '#0284c7' : '#334155',
          border: game.battleSpeed === 2 ? '#7dd3fc' : 'rgba(148,163,184,0.45)',
          fontSize: 12,
          radius: 10,
        });
      } else if (game.pendingUnlocks > 0) {
        fillRoundRect(ctx, 12, 217, w - 24, 44, 10, 'rgba(34, 197, 94, 0.18)', 'rgba(74, 222, 128, 0.72)', 1.4);
        ctx.fillStyle = '#86efac';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawFittedText(
          ctx,
          `点击外围绿色 + 格扩建背包（剩余 ${game.pendingUnlocks} 格）`,
          w / 2,
          239,
          w - 44,
          13,
          10,
          '800'
        );
      } else if (drag && drag.moved) {
        const previewId = drag.source === 'bag' ? drag.instanceId : -1;
        const previewStats = activeSynergy.statsById.get(previewId);
        const info = previewStats
          ? buildBagInspectorSummary(
              { itemId: drag.itemId, tier: drag.tier },
              previewStats
            )
          : buildShopPreviewSummary(drag.itemId, drag.tier);

        fillRoundRect(ctx, 12, 216, w - 24, 46, 10, 'rgba(30, 41, 59, 0.96)', 'rgba(250, 204, 21, 0.65)', 1.4);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#f8fafc';
        drawFittedText(ctx, info.line1, 22, 223, w - 44, 11, 9, '800');
        ctx.fillStyle = '#fde047';
        drawFittedText(ctx, info.line2, 22, 241, w - 44, 10, 9, '600');
      } else if (selectedInstanceId !== null) {
        const selItem = game.grid.items.find((it) => it.instanceId === selectedInstanceId);
        if (selItem) {
          const st = activeSynergy.statsById.get(selItem.instanceId);
          const info = buildBagInspectorSummary(selItem, st);

          fillRoundRect(ctx, 12, 216, 222, 46, 10, 'rgba(30, 41, 59, 0.96)', 'rgba(56, 189, 248, 0.55)', 1.3);
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillStyle = '#f8fafc';
          drawFittedText(ctx, info.line1, 20, 223, 206, 11, 9, '800');
          ctx.fillStyle = st?.synergyCount > 0 ? '#fde047' : '#cbd5e1';
          drawFittedText(ctx, info.line2, 20, 241, 206, 10, 9, '600');

          drawButton(ctx, hitAreas.inlineRotateBtn, '↻ 旋转', {
            bg: '#0369a1',
            border: '#7dd3fc',
            fontSize: 12,
            radius: 10,
          });
          drawButton(
            ctx,
            hitAreas.inlineSellBtn,
            `卖+${getItemSellPrice(selItem.itemId, selItem.tier)}G`,
            {
              bg: '#991b1b',
              border: '#fca5a5',
              fontSize: 11,
              radius: 10,
            }
          );
        }
      } else if (selectedShopSlot !== null && game.shop.slots[selectedShopSlot] && !game.shop.slots[selectedShopSlot].sold) {
        const offer = game.shop.slots[selectedShopSlot];
        const info = buildShopPreviewSummary(offer.itemId, offer.tier);
        const affordable = game.gold >= offer.cost;
        fillRoundRect(
          ctx,
          12,
          216,
          w - 24,
          46,
          10,
          'rgba(30, 41, 59, 0.96)',
          affordable ? 'rgba(250, 204, 21, 0.55)' : 'rgba(248, 113, 113, 0.55)',
          1.3
        );
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#f8fafc';
        drawFittedText(ctx, `${info.line1}${affordable ? ' · 拖入背包购买' : ' · 金币不足'}`, 22, 223, w - 44, 11, 9, '800');
        ctx.fillStyle = '#e2e8f0';
        drawFittedText(ctx, info.line2, 22, 241, w - 44, 10, 9, '600');
      } else if (game.wave === 1 && game.grid.items.length <= 1) {
        // First-time onboarding hint (clear rules at a glance)
        fillRoundRect(ctx, 12, 216, w - 24, 46, 10, 'rgba(30, 41, 59, 0.88)', 'rgba(250, 204, 21, 0.45)', 1.2);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#fde047';
        drawFittedText(ctx, '① 拖下方装备入亮格购买  ② 点装备看 ★ 羁绊与旋转', w / 2, 223, w - 40, 11, 9, '700');
        ctx.fillStyle = '#cbd5e1';
        drawFittedText(ctx, '③ 同阶叠放 2合1 升阶  ④ 胜后点绿色 + 格扩建背包', w / 2, 241, w - 40, 10, 9, '600');
      } else {
        fillRoundRect(ctx, 12, 217, w - 24, 44, 10, 'rgba(15, 23, 42, 0.78)', 'rgba(71, 85, 105, 0.4)', 1);
        ctx.fillStyle = '#cbd5e1';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const synLabel = activeSynergy.links.length > 0 ? `已激活连携 ×${activeSynergy.links.length} · ` : '';
        drawFittedText(ctx, `${synLabel}拖拽放置/换位 · 同阶叠放 2合1 升阶`, w / 2, 239, w - 40, 11, 9, '600');
      }

      // 4. 5x5 Backpack Grid (y: 272..542)
      fillRoundRect(
        ctx,
        GRID_X - 8,
        GRID_Y - 6,
        GRID_PIXEL_SIZE + 16,
        GRID_PIXEL_SIZE + 12,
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
        const synStats = activeSynergy.statsById.get(item.instanceId);
        drawPlacedItemTile(ctx, rect, item.itemId, item.tier, {
          cdProgress: cst ? cst.cdProgress : 0,
          flashAlpha: cst ? cst.flashTimer * 2.4 : 0,
          selected: item.instanceId === selectedInstanceId,
          buffed: buffedIds.has(item.instanceId),
          synergyCount: synStats ? synStats.synergyCount : 0,
          opacity: isDraggingThis ? 0.28 : 1,
        });
      }

      // Draw ★ synergy target cell markers when inspecting or dragging an item
      if (game.phase === 'PREP') {
        let starOrigin = null;
        if (drag && drag.moved && dragEval && (dragEval.status === 'valid' || dragEval.status === 'swap')) {
          starOrigin = { itemId: drag.itemId, row: dragEval.row, col: dragEval.col, rotated: drag.rotated };
        } else if (selectedInstanceId !== null) {
          const sel = game.grid.items.find((it) => it.instanceId === selectedInstanceId);
          if (sel) starOrigin = sel;
        }
        if (starOrigin) {
          const starCells = getSynergyStarCells(
            starOrigin.itemId,
            starOrigin.row,
            starOrigin.col,
            starOrigin.rotated
          );
          const starPulse = 0.65 + 0.35 * Math.sin(time * 7);
          for (const sc of starCells) {
            if (!game.grid.unlocked[sc.row][sc.col]) continue;
            const sx = GRID_X + sc.col * CELL_SIZE + CELL_SIZE / 2;
            const sy = GRID_Y + sc.row * CELL_SIZE + CELL_SIZE / 2;
            ctx.save();
            ctx.globalAlpha = starPulse;
            ctx.fillStyle = '#fde047';
            ctx.font = font(14, '800');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
            ctx.lineWidth = 3;
            ctx.strokeText('★', sx, sy);
            ctx.fillText('★', sx, sy);
            ctx.restore();
          }
        }
      }

      // Draw active synergy lines on the grid (with combat pulse glow!)
      const itemMap = new Map(game.grid.items.map((it) => [it.instanceId, it]));
      if (drag && drag.moved && dragEval) {
        if (dragEval.status === 'valid') {
          itemMap.set(drag.source === 'bag' ? drag.instanceId : -1, {
            instanceId: drag.source === 'bag' ? drag.instanceId : -1,
            itemId: drag.itemId,
            tier: drag.tier,
            row: dragEval.row,
            col: dragEval.col,
            rotated: drag.rotated,
          });
        } else if (dragEval.status === 'swap' && dragEval.swapPlan) {
          const sp = dragEval.swapPlan;
          itemMap.set(drag.instanceId, {
            instanceId: drag.instanceId,
            itemId: drag.itemId,
            tier: drag.tier,
            row: dragEval.row,
            col: dragEval.col,
            rotated: drag.rotated,
          });
          itemMap.set(sp.target.instanceId, {
            instanceId: sp.target.instanceId,
            itemId: sp.target.itemId,
            tier: sp.target.tier,
            row: sp.targetNewRow,
            col: sp.targetNewCol,
            rotated: sp.targetNewRotated,
          });
        }
      }

      for (const link of activeSynergy.links) {
        const from = itemMap.get(link.fromId);
        const to = itemMap.get(link.toId);
        if (!from || !to) continue;
        const p1 = getItemCenter(from);
        const p2 = getItemCenter(to);
        const pulsed = linkPulseByItem.has(link.fromId) || linkPulseByItem.has(link.toId);
        ctx.save();
        ctx.strokeStyle = link.color;
        ctx.lineWidth = pulsed ? 4.2 : 2.4;
        if (pulsed) {
          ctx.shadowColor = link.color;
          ctx.shadowBlur = 12;
        }
        ctx.setLineDash(pulsed ? [] : [5, 4]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = link.color;
        ctx.beginPath();
        ctx.arc((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, pulsed ? 4.8 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Drag placement preview highlight (valid / merge / swap / invalid)
      if (drag && drag.moved && dragEval) {
        const previewCells =
          dragEval.status === 'merge'
            ? getItemCells(dragEval.mergeTarget)
            : getCellsForPlacement(drag.itemId, dragEval.row, dragEval.col, drag.rotated);

        for (const cell of previewCells) {
          if (cell.row < 0 || cell.row >= GRID_SIZE || cell.col < 0 || cell.col >= GRID_SIZE) {
            continue;
          }
          const cx = GRID_X + cell.col * CELL_SIZE;
          const cy = GRID_Y + cell.row * CELL_SIZE;
          const fill =
            dragEval.status === 'merge'
              ? 'rgba(250, 204, 21, 0.42)'
              : dragEval.status === 'swap'
              ? 'rgba(56, 189, 248, 0.36)'
              : dragEval.status === 'valid'
              ? 'rgba(34, 197, 94, 0.34)'
              : 'rgba(239, 68, 68, 0.36)';
          const border =
            dragEval.status === 'merge'
              ? '#fde047'
              : dragEval.status === 'swap'
              ? '#38bdf8'
              : dragEval.status === 'valid'
              ? '#4ade80'
              : '#f87171';
          fillRoundRect(ctx, cx + 3, cy + 3, CELL_SIZE - 6, CELL_SIZE - 6, 8, fill, border, 2);
        }

        if (dragEval.status === 'swap' && dragEval.swapPlan) {
          const sp = dragEval.swapPlan;
          const displacedCells = getCellsForPlacement(
            sp.target.itemId,
            sp.targetNewRow,
            sp.targetNewCol,
            sp.targetNewRotated
          );
          for (const cell of displacedCells) {
            const cx = GRID_X + cell.col * CELL_SIZE;
            const cy = GRID_Y + cell.row * CELL_SIZE;
            fillRoundRect(
              ctx,
              cx + 4,
              cy + 4,
              CELL_SIZE - 8,
              CELL_SIZE - 8,
              8,
              'rgba(56, 189, 248, 0.22)',
              '#7dd3fc',
              1.6
            );
          }
          const targetRect = getItemRect(sp.target.row, sp.target.col, sp.target.itemId, sp.target.rotated);
          ctx.fillStyle = '#7dd3fc';
          ctx.font = font(12, '800');
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('↔ 换位', targetRect.x + targetRect.w / 2, targetRect.y - 10);
        } else if (dragEval.status === 'merge') {
          const targetRect = getItemRect(
            dragEval.mergeTarget.row,
            dragEval.mergeTarget.col,
            dragEval.mergeTarget.itemId,
            dragEval.mergeTarget.rotated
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
        const hoveringRecycle = pointInRect(drag.rawX ?? drag.x, drag.rawY ?? drag.y, hitAreas.recycleZone);
        const refund = getItemSellPrice(drag.itemId, drag.tier);
        fillRoundRect(
          ctx,
          hitAreas.recycleZone.x,
          hitAreas.recycleZone.y,
          hitAreas.recycleZone.w,
          hitAreas.recycleZone.h,
          16,
          hoveringRecycle ? 'rgba(220, 38, 38, 0.44)' : 'rgba(127, 29, 29, 0.34)',
          hoveringRecycle ? '#fca5a5' : 'rgba(248, 113, 113, 0.7)',
          2
        );
        ctx.fillStyle = '#fecaca';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawFittedText(ctx, `拖至此处半价回收出售（+${refund} 金币）`, w / 2, hitAreas.recycleZone.y + 52, 336, 16, 12, '800');
        ctx.fillStyle = '#e2e8f0';
        drawFittedText(ctx, '或拖回网格直接换位 / 叠放同阶装备 2合1 升阶（按 R 旋转）', w / 2, hitAreas.recycleZone.y + 88, 336, 12, 10, '500');
      } else if (game.phase === 'PREP') {
        for (let i = 0; i < game.shop.slots.length; i += 1) {
          const offer = game.shop.slots[i];
          const card = hitAreas.shopCards[i];
          if (!offer || offer.sold) {
            fillRoundRect(ctx, card.x, card.y, card.w, card.h, 12, 'rgba(15, 23, 42, 0.55)', 'rgba(51, 65, 85, 0.45)', 1);
            ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
            ctx.font = font(12, '700');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('已售罄', card.x + card.w / 2, card.y + card.h / 2);
            continue;
          }

          const def = getItemDef(offer.itemId);
          const affordable = game.gold >= offer.cost;
          const isSelectedShop = selectedShopSlot === i;
          const isLocked = game.shop.locked;
          ctx.save();
          if (!affordable) ctx.globalAlpha = 0.86;

          const cardBg = isSelectedShop
            ? 'rgba(30, 58, 138, 0.72)'
            : !affordable
            ? 'rgba(15, 23, 42, 0.92)'
            : 'rgba(30, 41, 59, 0.95)';
          const cardBorder = isSelectedShop
            ? '#fde047'
            : isLocked
            ? '#38bdf8'
            : affordable
            ? def.color
            : 'rgba(100, 116, 139, 0.65)';

          fillRoundRect(ctx, card.x, card.y, card.w, card.h, 12, cardBg, cardBorder, isSelectedShop || isLocked ? 2.2 : 1.6);

          // Size badge top-left
          fillRoundRect(ctx, card.x + 6, card.y + 6, 30, 17, 5, 'rgba(15, 23, 42, 0.88)');
          ctx.fillStyle = '#e2e8f0';
          ctx.font = font(10, '700');
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${def.width}×${def.height}`, card.x + 21, card.y + 15);

          // Locked indicator top-center when shop is locked
          if (isLocked) {
            fillRoundRect(ctx, card.x + 40, card.y + 6, 28, 17, 5, 'rgba(2, 132, 199, 0.32)', 'rgba(125, 211, 252, 0.75)', 1);
            ctx.fillStyle = '#bae6fd';
            ctx.font = font(9, '800');
            ctx.fillText('🔒', card.x + 54, card.y + 15);
          }

          // Price badge top-right (clear contrast between affordable gold vs unaffordable crimson)
          fillRoundRect(
            ctx,
            card.x + card.w - 38,
            card.y + 6,
            32,
            17,
            5,
            affordable ? 'rgba(250, 204, 21, 0.22)' : 'rgba(220, 38, 38, 0.34)',
            affordable ? 'rgba(250, 204, 21, 0.5)' : 'rgba(248, 113, 113, 0.75)',
            1
          );
          ctx.fillStyle = affordable ? '#fde047' : '#fecaca';
          ctx.font = font(10, '800');
          ctx.fillText(`¥${offer.cost}`, card.x + card.w - 22, card.y + 15);

          drawItemIcon(ctx, offer.itemId, card.x + card.w / 2, card.y + 52, 46);

          ctx.fillStyle = affordable ? '#f8fafc' : '#cbd5e1';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          drawFittedText(ctx, def.name, card.x + card.w / 2, card.y + 82, card.w - 12, 13, 10, '800');

          if (!affordable) {
            fillRoundRect(ctx, card.x + 22, card.y + 102, card.w - 44, 18, 6, 'rgba(127, 29, 29, 0.65)', 'rgba(248, 113, 113, 0.55)', 1);
            ctx.fillStyle = '#fecaca';
            ctx.font = font(10, '700');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('金币不足', card.x + card.w / 2, card.y + 111);
          } else {
            ctx.fillStyle = '#cbd5e1';
            ctx.font = font(10, '500');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            drawWrappedText(ctx, def.shortDesc, card.x + card.w / 2, card.y + 102, card.w - 12, 13, 2);
          }

          ctx.restore();
        }

        drawButton(ctx, hitAreas.refreshBtn, `刷新 (${REFRESH_COST}G)`, {
          bg: '#1e293b',
          border: game.gold >= REFRESH_COST ? 'rgba(250, 204, 21, 0.55)' : 'rgba(100, 116, 139, 0.35)',
          fontSize: 13,
          radius: 10,
          disabled: game.gold < REFRESH_COST,
        });
        drawButton(ctx, hitAreas.lockBtn, game.shop.locked ? '已锁定 🔒' : '锁定商店', {
          bg: game.shop.locked ? '#0369a1' : '#1e293b',
          border: game.shop.locked ? '#7dd3fc' : 'rgba(148, 163, 184, 0.45)',
          fontSize: 13,
          radius: 10,
        });
        drawButton(ctx, hitAreas.rotateBtn, '↻ 旋转 (R)', {
          bg: selectedInstanceId !== null ? '#0369a1' : '#1e293b',
          border: selectedInstanceId !== null ? '#7dd3fc' : 'rgba(148, 163, 184, 0.35)',
          fontSize: 13,
          radius: 10,
          disabled: selectedInstanceId === null,
        });

        drawButton(ctx, hitAreas.battleBtn, `开始第 ${game.wave} 波战斗`, {
          bg: '#22c55e',
          bgEnd: '#15803d',
          border: '#bbf7d0',
          fontSize: 17,
          radius: 14,
          glow: 'rgba(34, 197, 94, 0.42)',
        });
      } else if (game.phase === 'COMBAT' && game.combat) {
        const st = game.combat.stats || {};
        const dps = game.combat.elapsed > 0.2 ? (game.combat.totalDamageDealt / game.combat.elapsed).toFixed(1) : '0.0';

        fillRoundRect(ctx, 16, 548, 358, 250, 16, 'rgba(15, 23, 42, 0.92)', 'rgba(56, 189, 248, 0.4)', 1.5);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = font(14, '800');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('实时战况统计', w / 2, 562);

        // 2x2 KPI cards (auto-fitted for 3-4 digit extreme values)
        const kpis = [
          { label: '累计输出 / DPS', value: `${game.combat.totalDamageDealt} (${dps}/s)`, color: '#f8fafc' },
          { label: '暴击次数 / 偷金', value: `${st.critCount || 0} 次 · +${game.combat.goldStolen}G`, color: '#fde047' },
          { label: '累计护盾 / 承伤', value: `盾${st.shieldGained || 0} · 伤${st.damageTaken || 0}`, color: '#38bdf8' },
          { label: '毒素 / 反伤输出', value: `毒${st.poisonDamage || 0} · 反${(st.thornsDamage || 0) + (st.counterDamage || 0)}`, color: '#c084fc' },
        ];
        kpis.forEach((kpi, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const kx = 26 + col * 172;
          const ky = 590 + row * 62;
          fillRoundRect(ctx, kx, ky, 164, 52, 10, 'rgba(30, 41, 59, 0.88)', 'rgba(71, 85, 105, 0.5)', 1);
          ctx.fillStyle = '#cbd5e1';
          ctx.font = font(10, '600');
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(kpi.label, kx + 82, ky + 8);
          ctx.fillStyle = kpi.color;
          drawFittedText(ctx, kpi.value, kx + 82, ky + 27, 150, 13, 9, '800');
        });

        ctx.fillStyle = '#cbd5e1';
        ctx.font = font(11, '600');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const relicList = game.ownedRelics.length > 0 ? game.ownedRelics.map((r) => r.name).join(' / ') : '暂无';
        drawWrappedText(
          ctx,
          `已激活羁绊连线：${game.combat.links.length} 条  ·  遗物：${relicList}`,
          w / 2,
          724,
          332,
          16,
          2
        );
      }

      // VFX layers (rings, slashes, particles)
      for (const ring of rings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ring.life / ring.maxLife);
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const slash of slashes) {
        ctx.save();
        ctx.translate(slash.x, slash.y);
        ctx.rotate(slash.angle);
        ctx.globalAlpha = Math.max(0, slash.life / slash.maxLife);
        ctx.strokeStyle = slash.color;
        ctx.lineWidth = slash.width;
        ctx.shadowColor = slash.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(-36, 0);
        ctx.lineTo(36, 0);
        ctx.stroke();
        ctx.restore();
      }

      for (const p of particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Snap-back rebound animation when drag is cancelled or dropped on invalid cell
      if (snapBack) {
        const progress = 1 - Math.max(0, snapBack.timer / snapBack.maxTimer);
        const eased = 1 - Math.pow(1 - progress, 3);
        const curX = snapBack.fromX + (snapBack.toX - snapBack.fromX) * eased;
        const curY = snapBack.fromY + (snapBack.toY - snapBack.fromY) * eased;
        const { width, height } = getItemDimensions(snapBack.itemId, snapBack.rotated);
        const ghostW = width * CELL_SIZE;
        const ghostH = height * CELL_SIZE;
        drawPlacedItemTile(
          ctx,
          {
            x: curX - ghostW / 2,
            y: curY - ghostH / 2,
            w: ghostW,
            h: ghostH,
          },
          snapBack.itemId,
          snapBack.tier,
          { opacity: 0.78 * (1 - progress * 0.35) }
        );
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

      // Subtle combat screen flash
      if (screenFlash.alpha > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.22, screenFlash.alpha);
        ctx.fillStyle = screenFlash.color;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // Toast banner
      if (toast) {
        fillRoundRect(ctx, 44, 70, w - 88, 30, 15, 'rgba(15, 23, 42, 0.96)', toast.color, 1.5);
        ctx.fillStyle = toast.color;
        ctx.font = font(12, '700');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(toast.text, w / 2, 85);
      }

      // 6. Modals: RELIC (3-choice) / VICTORY / DEFEAT
      if (game.phase === 'RELIC') {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
        ctx.fillRect(0, 0, w, h);

        fillRoundRect(ctx, 42, 136, w - 84, 78, 16, 'rgba(15, 23, 42, 0.94)', 'rgba(250, 204, 21, 0.5)', 1.5);
        ctx.fillStyle = '#fde047';
        ctx.font = font(21, '800');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('肉鸽强化 · 三选一', w / 2, 150);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = font(12, '600');
        ctx.fillText('选择 1 项永久增益，立即生效', w / 2, 184);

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

          fillRoundRect(ctx, card.x + card.w - 78, card.y + 14, 60, 28, 9, 'rgba(255,255,255,0.14)', 'rgba(255,255,255,0.28)', 1);
          ctx.fillStyle = '#ffffff';
          ctx.font = font(12, '700');
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('选择', card.x + card.w - 48, card.y + 28);
        });
      }

      if (game.phase === 'VICTORY' || game.phase === 'DEFEAT') {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
        ctx.fillRect(0, 0, w, h);

        const won = game.phase === 'VICTORY';
        const profile = storage ? storage.loadProfile() : { bestWave: game.wave };

        fillRoundRect(
          ctx,
          30,
          212,
          w - 60,
          428,
          20,
          'rgba(15, 23, 42, 0.97)',
          won ? '#4ade80' : '#f87171',
          2
        );

        ctx.fillStyle = won ? '#4ade80' : '#f87171';
        ctx.font = font(28, '800');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(won ? '通关胜利！' : '挑战失败', w / 2, 244);

        ctx.fillStyle = '#e2e8f0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        drawFittedText(
          ctx,
          won ? '成功击败第 10 波关底 Boss · 猩红魔龙' : `止步于第 ${game.wave} 波`,
          w / 2,
          292,
          w - 92,
          14,
          11,
          '600'
        );

        ctx.fillStyle = '#fde047';
        drawFittedText(ctx, `历史最高纪录：第 ${Math.max(profile.bestWave, game.wave)} 波`, w / 2, 322, w - 92, 12, 10, '700');

        ctx.fillStyle = '#cbd5e1';
        drawFittedText(ctx, `背包装备：${game.grid.items.length} 件  ·  肉鸽强化：${game.ownedRelics.length} 项`, w / 2, 360, w - 92, 13, 10, '500');
        drawFittedText(ctx, `本局累计输出：${game.runStats?.totalDamage || 0}  ·  暴击：${game.runStats?.totalCrits || 0} 次`, w / 2, 392, w - 92, 13, 10, '500');
        drawFittedText(ctx, `合成升阶：${game.runStats?.totalMerges || 0} 次  ·  剩余金币：${game.gold} G`, w / 2, 424, w - 92, 13, 10, '500');

        drawButton(ctx, hitAreas.restartBtn, '再来一局', {
          bg: '#22c55e',
          bgEnd: '#15803d',
          border: '#bbf7d0',
          fontSize: 17,
          radius: 14,
        });
        drawButton(ctx, hitAreas.endFeedBtn, '返回 Feed 试玩', {
          bg: '#334155',
          border: 'rgba(148, 163, 184, 0.45)',
          fontSize: 14,
          radius: 12,
        });
      }

      ctx.restore();
    },
  };
}
