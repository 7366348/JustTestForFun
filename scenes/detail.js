import {
  GRID_SIZE,
  canPlaceItem,
  canUnlockCell,
  findMergeTarget,
  findMergeableBagItems,
  findSwapTarget,
  getCellsForPlacement,
  getItemAtCell,
  getItemCells,
  getLockedCount,
  getUnlockableCells,
} from '../src/core/grid.js';
import {
  getItemDef,
  getItemDesc,
  getItemDimensions,
  getItemSellPrice,
  getItemShortDesc,
  getTierValue,
  MAX_TIER,
} from '../src/core/items.js';
import { computeSynergies, getSynergyStarCells } from '../src/core/synergy.js';
import { REFRESH_COST } from '../src/core/shop.js';
import {
  abortCombatToPrep,
  advanceCombat,
  buyAndPlaceShopItem,
  chooseRelic,
  createGameState,
  getPreviewWave,
  moveBagItem,
  quickBuyShopItem,
  refreshShop,
  rotateBagItem,
  sellBagItem,
  startWaveCombat,
  toggleLockShop,
  tryBuyShopItemAtCell,
  unlockGridCell,
} from '../src/core/gameState.js';
import {
  drawAmbientEmbers,
  drawBar,
  drawBronzeFrame,
  drawButton,
  drawCrescentSlash,
  drawFittedText,
  drawHexShieldWave,
  drawImpactStarburst,
  drawObsidianBackground,
  drawObsidianPanel,
  drawScreenEdgeFlash,
  drawShapeMiniGrid,
  drawStitchedLeatherCell,
  drawVectorBackArrow,
  drawVectorCoin,
  drawVectorCrossedSwords,
  drawVectorCrown,
  drawVectorFlame,
  drawVectorHeart,
  drawVectorLock,
  drawVectorRefresh,
  drawVectorShield,
  drawVectorSkull,
  drawVectorSpeaker,
  drawWrappedText,
  fillRoundRect,
  font,
  pointInRect,
  roundRectPath,
} from '../src/ui/canvasUtils.js';
import { THEME } from '../src/ui/artAssets.js';
import {
  drawEnemyAvatar,
  drawHeroAvatar,
  drawItemIcon,
  drawPlacedItemTile,
  drawRelicEmblem,
} from '../src/ui/itemRenderer.js';
import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from '../src/runtime/viewport.js';

export const CELL_SIZE = 54;
export const GRID_X = 60;
export const GRID_Y = 268;
export const GRID_PIXEL_SIZE = CELL_SIZE * GRID_SIZE;
export const DRAG_THRESHOLD = 10;
export const TOUCH_DRAG_OFFSET_Y = -20;

export const FLOAT_ZONE_BOUNDS = {
  minY: 94,
  maxY: 148,
  playerMinX: 34,
  playerMaxX: 126,
  enemyMinX: 176,
  enemyMaxX: 326,
};

export const WAVE_BANNER_FLOAT_MIN_Y = 104;

export const MAX_FLOATS_PER_LANE = 4;
export const FLOAT_MERGE_WINDOW = 0.25;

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

export function isHoveringRecycleZone(dragState, recycleZone) {
  if (!dragState || dragState.source !== 'bag' || !dragState.moved || !recycleZone) {
    return false;
  }
  const px = dragState.rawX ?? dragState.x;
  const py = dragState.rawY ?? dragState.y;
  return pointInRect(px, py, recycleZone);
}

export function getActiveMergeTargetIds(game, drag, selectedInstanceId, selectedShopSlot) {
  const result = new Set();
  if (!game || game.phase !== 'PREP') return result;

  let source = null;
  if (drag && drag.moved) {
    source = {
      itemId: drag.itemId,
      tier: drag.tier,
      ignoreId: drag.source === 'bag' ? drag.instanceId : null,
    };
  } else if (
    selectedShopSlot !== null &&
    game.shop?.slots?.[selectedShopSlot] &&
    !game.shop.slots[selectedShopSlot].sold
  ) {
    const offer = game.shop.slots[selectedShopSlot];
    source = { itemId: offer.itemId, tier: offer.tier, ignoreId: null };
  } else if (selectedInstanceId !== null) {
    const sel = game.grid?.items?.find((it) => it.instanceId === selectedInstanceId);
    if (sel) {
      source = { itemId: sel.itemId, tier: sel.tier, ignoreId: sel.instanceId };
    }
  }

  if (!source) return result;
  const matches = findMergeableBagItems(game.grid, source.itemId, source.tier, source.ignoreId);
  for (const m of matches) {
    result.add(m.instanceId);
  }
  return result;
}

export function getRecycleHoverBannerRect(recycleZone) {
  return {
    x: recycleZone.x + 12,
    y: recycleZone.y + 78,
    w: recycleZone.w - 24,
    h: 56,
  };
}

export function computeDragGhostRect(drag, ghostW, ghostH, hoveringRecycle = false, recycleZone = null) {
  const x = drag.x - ghostW / 2;
  let y = drag.y - ghostH / 2;
  if (hoveringRecycle && drag.source === 'bag' && recycleZone) {
    const banner = getRecycleHoverBannerRect(recycleZone);
    const maxTop = banner.y - 8 - ghostH;
    y = Math.min(y, maxTop);
  }
  return { x, y, w: ghostW, h: ghostH };
}

export function allocateFloatPosition(
  existingFloats,
  baseX,
  baseY,
  lane = 'enemy',
  category = 'normal',
  minY = FLOAT_ZONE_BOUNDS.minY
) {
  const effectiveMinY = Math.max(FLOAT_ZONE_BOUNDS.minY, minY);
  const minX = lane === 'player' ? FLOAT_ZONE_BOUNDS.playerMinX : FLOAT_ZONE_BOUNDS.enemyMinX;
  const maxX = lane === 'player' ? FLOAT_ZONE_BOUNDS.playerMaxX : FLOAT_ZONE_BOUNDS.enemyMaxX;
  const clampX = (x) => Math.max(minX, Math.min(maxX, x));
  const clampY = (y) => Math.max(effectiveMinY, Math.min(FLOAT_ZONE_BOUNDS.maxY, y));

  let anchorX = baseX;
  let anchorY = baseY;
  let offsets;
  if (category === 'crit') {
    offsets = [
      [0, 0],
      [0, -26],
      [0, 26],
      [-58, -24],
      [58, -24],
      [-58, 24],
      [58, 24],
    ];
  } else if (category === 'gold') {
    anchorX = Math.min(maxX, 316, baseX + 50);
    anchorY = effectiveMinY + 4;
    offsets = [
      [0, 0],
      [0, 26],
      [-34, 0],
      [-34, 26],
      [-76, 26],
    ];
  } else if (category === 'poison') {
    anchorX = Math.min(maxX, baseX + 46);
    anchorY = Math.min(FLOAT_ZONE_BOUNDS.maxY, baseY + 26);
    offsets = [
      [0, 0],
      [-46, 0],
      [0, -26],
      [-68, -26],
      [24, -26],
    ];
  } else {
    offsets = [
      [0, 0],
      [0, -26],
      [0, 26],
      [-62, -26],
      [62, -26],
      [-62, 26],
      [62, 26],
      [-86, 0],
      [86, 0],
    ];
  }

  let best = { x: clampX(anchorX), y: clampY(anchorY) };
  let bestScore = -1;

  for (const [dx, dy] of offsets) {
    const cx = clampX(anchorX + dx);
    const cy = clampY(anchorY + dy);
    let minClearance = Infinity;
    let collides = false;
    for (const f of existingFloats) {
      const distX = Math.abs(f.x - cx);
      const distY = Math.abs(f.y - cy);
      if (distX < 84 && distY < 26) {
        collides = true;
      }
      const d = Math.hypot(distX * 0.55, distY * 2.2);
      if (d < minClearance) minClearance = d;
    }
    if (!collides) {
      return { x: cx, y: cy };
    }
    if (minClearance > bestScore) {
      bestScore = minClearance;
      best = { x: cx, y: cy };
    }
  }
  return best;
}

export function enqueueCombatFloat(floats, opts) {
  const {
    x,
    y,
    text,
    color = '#ffffff',
    size = 14,
    lane = 'enemy',
    category = 'normal',
    mergeKey = null,
    mergeValue = 0,
    formatMerged = null,
    priority = 1,
    life = 0.88,
    minY = FLOAT_ZONE_BOUNDS.minY,
  } = opts;

  if (mergeKey && typeof formatMerged === 'function') {
    for (let i = floats.length - 1; i >= 0; i -= 1) {
      const f = floats[i];
      if (f.lane === lane && f.mergeKey === mergeKey && (f.age || 0) <= FLOAT_MERGE_WINDOW) {
        f.mergeValue = (f.mergeValue || 0) + mergeValue;
        f.text = formatMerged(f.mergeValue);
        f.life = Math.max(f.life, life);
        f.age = 0;
        return f;
      }
    }
  }

  const laneIndices = [];
  for (let i = 0; i < floats.length; i += 1) {
    if ((floats[i].lane || 'enemy') === lane) {
      laneIndices.push(i);
    }
  }
  while (laneIndices.length >= MAX_FLOATS_PER_LANE) {
    // Evict oldest lowest-priority float in this lane (prefer dropping normal small numbers over crits/enrage)
    let evictIdx = laneIndices[0];
    for (const idx of laneIndices) {
      const cand = floats[idx];
      const cur = floats[evictIdx];
      const candPrio = cand.priority ?? 1;
      const curPrio = cur.priority ?? 1;
      if (candPrio < curPrio || (candPrio === curPrio && cand.life < cur.life)) {
        evictIdx = idx;
      }
    }
    floats.splice(evictIdx, 1);
    laneIndices.length = 0;
    for (let i = 0; i < floats.length; i += 1) {
      if ((floats[i].lane || 'enemy') === lane) {
        laneIndices.push(i);
      }
    }
  }

  const effectiveMinY = Math.max(FLOAT_ZONE_BOUNDS.minY, minY);
  const sameLaneFloats = floats.filter((f) => (f.lane || 'enemy') === lane);
  const pos = allocateFloatPosition(sameLaneFloats, x, y, lane, category, effectiveMinY);
  const entry = {
    x: pos.x,
    y: Math.max(effectiveMinY, pos.y),
    text,
    color,
    size,
    lane,
    category,
    mergeKey,
    mergeValue,
    priority,
    life,
    age: 0,
    minY: effectiveMinY,
  };
  floats.push(entry);
  return entry;
}

export function stepCombatFloats(floats, dt, minYOverride = null) {
  for (let i = floats.length - 1; i >= 0; i -= 1) {
    const f = floats[i];
    f.life -= dt;
    f.age = (f.age || 0) + dt;
    const minY = Math.max(f.minY ?? FLOAT_ZONE_BOUNDS.minY, minYOverride ?? FLOAT_ZONE_BOUNDS.minY);
    f.y = Math.max(minY, f.y - 22 * dt);
    if (f.life <= 0) floats.splice(i, 1);
  }
}

export function computeToastDisplayState(toast) {
  if (!toast || toast.timer <= 0) {
    return { active: false, alpha: 0, hideMidBar: false };
  }
  const maxT = toast.maxTimer || 1.6;
  const elapsed = Math.max(0, maxT - toast.timer);
  const fadeIn = Math.min(1, elapsed / 0.12);
  const fadeOut = Math.min(1, toast.timer / 0.28);
  const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
  return {
    active: alpha > 0,
    alpha,
    hideMidBar: alpha > 0.05,
  };
}

export function getShopCardBadges(card, { canMerge = false, isLocked = false } = {}) {
  const showMergeBadge = Boolean(canMerge);
  const showLockBadge = Boolean(isLocked);
  const mergeRect = showMergeBadge
    ? { x: card.x + 26, y: card.y + 6, w: 36, h: 15 }
    : null;
  const lockRect = showLockBadge
    ? showMergeBadge
      ? { x: card.x + 7, y: card.y + 28, w: 18, h: 16 }
      : { x: card.x + 36, y: card.y + 6, w: 22, h: 15 }
    : null;
  return {
    showMergeBadge,
    showLockBadge,
    mergeRect,
    lockRect,
  };
}

export function getSynergyLinkAnchor(fromItem, toItem) {
  const fromCells = getItemCells(fromItem);
  const toCells = getItemCells(toItem);
  let bestPair = null;
  for (const c1 of fromCells) {
    for (const c2 of toCells) {
      if (Math.abs(c1.row - c2.row) + Math.abs(c1.col - c2.col) === 1) {
        if (!bestPair || Math.min(c1.row, c2.row) < Math.min(bestPair.c1.row, bestPair.c2.row)) {
          bestPair = { c1, c2 };
        }
      }
    }
  }
  if (bestPair) {
    const { c1, c2 } = bestPair;
    if (c1.row === c2.row) {
      // Shared vertical seam: bias to upper-middle (36% cell height) so it stays strictly clear of bottom item name text
      return {
        x: GRID_X + Math.max(c1.col, c2.col) * CELL_SIZE,
        y: GRID_Y + c1.row * CELL_SIZE + Math.round(CELL_SIZE * 0.36),
      };
    }
    // Shared horizontal seam: place directly on exact seam line so it stays clear of lower cell stars
    return {
      x: GRID_X + c1.col * CELL_SIZE + Math.round(CELL_SIZE * 0.5),
      y: GRID_Y + Math.max(c1.row, c2.row) * CELL_SIZE,
    };
  }
  const p1 = getItemCenter(fromItem);
  const p2 = getItemCenter(toItem);
  return { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 - 6 };
}

export function buildWaveBannerData(wave, combat) {
  const isBoss = combat?.waveType === 'boss';
  const isElite = combat?.waveType === 'elite';
  const title = `第 ${wave} 波 · ${combat?.waveTitle || ''}`.trim();
  const subtitle = isBoss ? '周期狂暴 · 终极决战' : isElite ? '精英强敌来袭' : '自动战斗开始';
  return {
    title,
    subtitle,
    fullText: `${title} · ${subtitle}`,
    color: isBoss ? '#f87171' : isElite ? '#facc15' : '#38bdf8',
    timer: 0.95,
    maxTimer: 0.95,
  };
}

export function getSynergyStarMarkerPos(row, col, occupied) {
  return {
    x: GRID_X + col * CELL_SIZE + (occupied ? CELL_SIZE - 9 : CELL_SIZE / 2),
    y: GRID_Y + row * CELL_SIZE + (occupied ? CELL_SIZE - 23 : CELL_SIZE / 2),
    radius: occupied ? 6.8 : 10,
  };
}

export function buildSellConfirmSummary(item) {
  const def = getItemDef(item.itemId);
  const refund = getItemSellPrice(item.itemId, item.tier);
  return {
    line1: `确认出售 ${def.name}${'★'.repeat(item.tier)}？（+${refund}G）`,
    line2: '3 秒内再次点击右侧「确认出售」，点其他区域取消',
  };
}

export function getShopCardVisualLayout(card, def, tier = 1, rotated = false) {
  const isHighTier = tier >= 2;
  const effW = def ? (rotated ? def.height : def.width) : 1;
  const effH = def ? (rotated ? def.width : def.height) : 1;
  const isTall = Boolean(def && effH > effW);
  const iconCx = card.x + card.w / 2;
  const iconCy = isHighTier ? card.y + 44 : card.y + 54;
  const iconSize = isHighTier ? (isTall ? 28 : 42) : isTall ? 38 : 52;
  const plaqueRect = isHighTier
    ? {
        x: iconCx - (tier >= 3 ? 38 : 30) / 2,
        y: card.y + 68,
        w: tier >= 3 ? 38 : 30,
        h: 13,
      }
    : null;
  return {
    iconCx,
    iconCy,
    iconSize,
    plaqueRect,
    nameY: card.y + 86,
    descY: card.y + 104,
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
    // Non-occluding full-bar Toast banner aligned 1:1 with mid info bar (strictly above 5x5 grid 268..538 and shop 546..686)
    toastRect: { x: 12, y: 216, w: w - 24, h: 46 },
    // Top HUD (all interactive controls >= 44x44 logical px, >= 8px gap between destructive/adjacent buttons)
    backBtn: { x: 10, y: 18, w: 56, h: 44 },
    wavePill: { x: 70, y: 18, w: 66, h: 44 },
    hpPill: { x: 140, y: 18, w: 72, h: 44 },
    goldPill: { x: 216, y: 18, w: 62, h: 44 },
    resetHudBtn: { x: 284, y: 18, w: 44, h: 44 },
    muteHudBtn: { x: 336, y: 18, w: 44, h: 44 },
    // Mid bar controls (>= 44x44, >= 8px gap from inspector text panel)
    speedBtn: { x: 290, y: 217, w: 86, h: 44 },
    inlineSellBtn: { x: 300, y: 217, w: 78, h: 44 },
    inlineQuickBuyBtn: { x: 294, y: 217, w: 84, h: 44 },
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

function getShopInspectorDesc(itemId, tier = 1) {
  const def = getItemDef(itemId);
  switch (def.id) {
    case 'short_sword':
      return '轻快斩击，适配磨刀石与沙漏连携';
    case 'greatsword':
      return '每相邻 1 件护甲，伤害 +25%';
    case 'poison_dagger':
      return `命中叠 ${getTierValue(def.poisonStacks, tier)} 层中毒，每秒持续扣血`;
    case 'wooden_shield':
      return `每 ${def.cooldown}s 获得 ${getTierValue(def.shield, tier)} 点护盾抵挡攻击`;
    case 'tower_shield':
      return `获 ${getTierValue(def.shield, tier)} 护盾；邻接武器附带 ${getTierValue(def.counterDamage, tier)} 反伤`;
    case 'thornmail':
      return `被动：受击反伤 ${getTierValue(def.thorns, tier)}，有护盾时翻倍`;
    case 'whetstone': {
      const dmgPct = Math.round(getTierValue(def.damageBonus, tier) * 100);
      const critPct = Math.round(getTierValue(def.critBonus, tier) * 100);
      return `被动：十字武器 +${dmgPct}%伤 / +${critPct}%暴`;
    }
    case 'hourglass': {
      const hastePct = Math.round(getTierValue(def.hasteBonus, tier) * 100);
      return `被动：左右相邻装备触发加速 +${hastePct}%`;
    }
    case 'money_pouch':
      return `每波 +${getTierValue(def.waveGold, tier)}G；邻接武器暴击额外 +${getTierValue(def.critStealGold, tier)}G`;
    default:
      return getItemDesc(itemId, tier);
  }
}

export function buildShopPreviewSummary(itemId, tier = 1, rotated = false) {
  const def = getItemDef(itemId);
  const { width, height } = getItemDimensions(itemId, rotated);
  const rotLabel = rotated && def.width !== def.height ? '·已旋转' : '';
  const parts = [`${def.name}${'★'.repeat(tier)} (${width}×${height}${rotLabel})`];
  if (def.damage) {
    parts.push(`伤害${getTierValue(def.damage, tier)}`);
    if (def.critChance) parts.push(`暴击${Math.round(def.critChance * 100)}%`);
  }
  if (def.shield) parts.push(`护盾${getTierValue(def.shield, tier)}`);
  if (def.poisonStacks) parts.push(`中毒${getTierValue(def.poisonStacks, tier)}`);
  if (def.thorns) parts.push(`反伤${getTierValue(def.thorns, tier)}`);
  if (def.cooldown) parts.push(`冷却${def.cooldown}s`);
  return {
    line1: parts.join(' · '),
    line2: `★ ${getShopInspectorDesc(itemId, tier)}`,
  };
}

function buildBagInspectorSummary(item, stats) {
  const def = getItemDef(item.itemId);
  const parts = [`${def.name}${'★'.repeat(item.tier)}`];
  if (stats?.damage) {
    parts.push(`伤害${stats.damage}`);
    parts.push(`暴击${Math.round((stats.critChance || 0) * 100)}%`);
  }
  if (stats?.shield) parts.push(`护盾${stats.shield}`);
  if (stats?.poisonStacks) parts.push(`中毒${stats.poisonStacks}`);
  if (stats?.thorns) parts.push(`反伤${stats.thorns}`);
  if (stats?.effectiveCooldown) {
    const hasted = stats.cdSpeed > 1.001;
    parts.push(`冷却${stats.effectiveCooldown}s${hasted ? '(加速)' : ''}`);
  }
  if (stats?.moneyPouchMode === 'crit_steal') parts.push(`暴击+${stats.critStealGold}G`);
  if (stats?.moneyPouchMode === 'wave_gold') parts.push(`每波+${stats.waveGold}G`);

  const synCount = stats?.synergyCount || 0;
  const tierShortDesc = getItemShortDesc(item.itemId, item.tier).replace(/\r?\n/g, ' / ');
  let line2 = `★ ${tierShortDesc}`;
  if (synCount > 0) {
    const tags = stats?.synergyTags?.length ? stats.synergyTags.join(' · ') : tierShortDesc;
    line2 = `✦连携×${synCount} · ${tags}`;
  }

  return {
    line1: parts.join(' · '),
    line2,
  };
}

export function createDetailScene({ switchScene, audio = null, haptics = null, storage = null }) {
  let game = createGameState();
  let time = 0;
  let selectedInstanceId = null;
  let selectedShopSlot = null;
  let selectedShopRotated = false;
  let drag = null; // { source: 'shop'|'bag', slotIndex?, instanceId?, itemId, tier, rotated, x, y, rawX, rawY, startX, startY, originX, originY, pointerType, moved }
  let snapBack = null; // { itemId, tier, rotated, fromX, fromY, toX, toY, timer, maxTimer }
  let floats = [];
  let slashes = [];
  let starbursts = [];
  let shieldWaves = [];
  let projectiles = [];
  let particles = [];
  let rings = [];
  let linkPulseByItem = new Map();
  let tileBounceByItem = new Map();
  let shakeTimer = 0;
  let shakeMag = 0;
  let screenFlash = { alpha: 0, color: '#facc15', isCrit: false };
  let waveBanner = null; // { title, subtitle, color, timer, maxTimer }
  let toast = null; // { text, color, timer, maxTimer }
  let resetConfirmTimer = 0;
  let unlockSkipConfirmTimer = 0;
  let sellConfirmInstanceId = null;
  let sellConfirmTimer = 0;
  let cachedProfile = null;
  let initialized = false;
  let hitAreas = {};

  function showToast(text, color = '#fde047', duration = 1.6) {
    toast = { text, color, timer: duration, maxTimer: duration };
  }

  function clearSellConfirm() {
    sellConfirmInstanceId = null;
    sellConfirmTimer = 0;
  }

  function hasPendingUnlockStage() {
    return game.phase === 'PREP' && game.pendingUnlocks > 0 && getUnlockableCells(game.grid).length > 0;
  }

  function canRotateCurrentTarget() {
    if (game.phase !== 'PREP') return false;
    if (drag) {
      const def = getItemDef(drag.itemId);
      return def.width !== def.height;
    }
    if (selectedInstanceId !== null) {
      const sel = game.grid.items.find((it) => it.instanceId === selectedInstanceId);
      if (!sel) return false;
      const def = getItemDef(sel.itemId);
      return def.width !== def.height;
    }
    if (selectedShopSlot !== null) {
      const offer = game.shop.slots[selectedShopSlot];
      if (!offer || offer.sold || game.gold < offer.cost) return false;
      const def = getItemDef(offer.itemId);
      return def.width !== def.height;
    }
    return false;
  }

  function handlePurchaseSuccess(res) {
    selectedInstanceId = res.item.instanceId;
    selectedShopSlot = null;
    selectedShopRotated = false;
    clearSellConfirm();
    const center = getItemCenter(res.item);
    if (res.merged) {
      const isMaxTier = res.item.tier >= MAX_TIER;
      audio?.play(isMaxTier ? 'synergy_burst' : 'merge');
      haptics?.trigger(isMaxTier ? 'synergy_burst' : 'merge');
      spawnMergeCelebration(center, res.item.tier);
      showToast(
        isMaxTier ? '★★★ 满阶觉醒！战力质变！' : `2合1 升阶成功！${'★'.repeat(res.item.tier)}`,
        isMaxTier ? '#fef08a' : '#facc15',
        isMaxTier ? 2.2 : 1.6
      );
    } else {
      audio?.play('buy');
      haptics?.trigger('buy');
      spawnRing(center.x, center.y, '#4ade80', 34);
    }
    persistState();
  }

  function triggerShake(duration = 0.16, magnitude = 8) {
    shakeTimer = Math.max(shakeTimer, duration);
    shakeMag = Math.max(shakeMag, magnitude);
  }

  function triggerFlash(color, alpha = 0.14, isCrit = false) {
    screenFlash = { color, alpha: Math.max(screenFlash.alpha, alpha), isCrit };
  }

  function spawnRing(x, y, color, maxRadius = 46) {
    rings.push({ x, y, color, radius: 8, maxRadius, life: 0.34, maxLife: 0.34 });
  }

  function spawnBurst(x, y, color, count = 12, speedScale = 1, kind = 'spark') {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = (kind === 'mist' ? 22 + Math.random() * 44 : 55 + Math.random() * 110) * speedScale;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (kind === 'mist' ? 22 : 0),
        life: (kind === 'mist' ? 0.52 : 0.32) + Math.random() * 0.25,
        maxLife: kind === 'mist' ? 0.77 : 0.57,
        color,
        size: kind === 'mist' ? 4 + Math.random() * 3.5 : 2 + Math.random() * 2.5,
        kind,
      });
    }
  }

  function spawnProjectile(sourceItemId, targetPos, color = '#FACC15', isCrit = false) {
    if (!sourceItemId) return;
    const item = game.grid.items.find((it) => it.instanceId === sourceItemId);
    if (!item) return;
    const start = getItemCenter(item);
    projectiles.push({
      x1: start.x,
      y1: start.y,
      x2: targetPos.x,
      y2: targetPos.y - 6,
      color,
      isCrit,
      life: 0.24,
      maxLife: 0.24,
    });
  }

  function spawnMergeCelebration(center, tier = 2) {
    const isMaxTier = tier >= MAX_TIER;
    spawnRing(center.x, center.y, '#FACC15', isMaxTier ? 96 : 66);
    spawnRing(center.x, center.y, '#FFFBEB', isMaxTier ? 66 : 44);
    if (isMaxTier) {
      spawnRing(center.x, center.y, '#F59E0B', 114);
      spawnBurst(center.x, center.y, '#FEF08A', 26, 1.35);
      spawnBurst(center.x, center.y, '#F59E0B', 16, 1.1);
      triggerFlash('#FACC15', 0.42, true);
      triggerShake(0.18, 6);
      if (floats.length >= 12) floats.shift();
      floats.push({
        x: Math.max(84, Math.min(306, center.x)),
        y: center.y - 22,
        text: '★★★ 满阶觉醒！',
        color: '#FEF08A',
        size: 16,
        life: 1.25,
      });
    } else {
      spawnBurst(center.x, center.y, '#FDE047', 22, 1.15);
    }
    starbursts.push({
      x: center.x,
      y: center.y,
      radius: isMaxTier ? 88 : 58,
      spikes: isMaxTier ? 16 : 12,
      speedLines: isMaxTier ? 16 : 10,
      outerColor: '#F59E0B',
      midColor: isMaxTier ? '#FEF9C3' : '#FEF08A',
      life: isMaxTier ? 0.56 : 0.38,
      maxLife: isMaxTier ? 0.56 : 0.38,
    });
  }

  function refreshCachedProfile() {
    cachedProfile = storage
      ? storage.loadProfile()
      : { bestWave: game.wave, victories: 0, totalRuns: 0, muted: false };
    return cachedProfile;
  }

  function persistState({ finished = false, won = false } = {}) {
    if (!storage) return;
    storage.saveRun(game);
    const updated = storage.recordProgress(game, { finished, won });
    if (updated) {
      cachedProfile = updated;
    }
  }

  function abortActiveCombatIfNeeded() {
    if (game.phase !== 'COMBAT') return false;
    abortCombatToPrep(game);
    clearTransientCombatVfx();
    return true;
  }

  function resetRun({ silent = false } = {}) {
    game = createGameState();
    selectedInstanceId = null;
    selectedShopSlot = null;
    selectedShopRotated = false;
    drag = null;
    snapBack = null;
    floats = [];
    slashes = [];
    starbursts = [];
    shieldWaves = [];
    projectiles = [];
    particles = [];
    rings = [];
    linkPulseByItem.clear();
    tileBounceByItem.clear();
    shakeTimer = 0;
    shakeMag = 0;
    screenFlash = { alpha: 0, color: '#facc15', isCrit: false };
    waveBanner = null;
    resetConfirmTimer = 0;
    unlockSkipConfirmTimer = 0;
    clearSellConfirm();
    storage?.clearRun();
    persistState();
    if (!silent) {
      showToast('已开始全新冒险！', '#4ade80', 1.3);
    }
  }

  function pushFloat(x, y, text, color = '#ffffff', size = 14, lane = 'enemy', extra = null) {
    const bannerActive = Boolean(waveBanner && waveBanner.timer > 0 && game.phase === 'COMBAT');
    const baseMinY = extra?.minY ?? FLOAT_ZONE_BOUNDS.minY;
    const effectiveMinY = bannerActive
      ? Math.max(FLOAT_ZONE_BOUNDS.minY, WAVE_BANNER_FLOAT_MIN_Y, baseMinY)
      : Math.max(FLOAT_ZONE_BOUNDS.minY, baseMinY);
    enqueueCombatFloat(floats, {
      x,
      y,
      text,
      color,
      size,
      lane,
      ...(extra || {}),
      minY: effectiveMinY,
    });
  }

  function getEnemyPosition(index, count) {
    if (count === 1) {
      return { x: 266, y: 136 };
    }
    return index === 0 ? { x: 214, y: 136 } : { x: 318, y: 136 };
  }

  function clearTransientCombatVfx() {
    floats = [];
    particles = [];
    rings = [];
    slashes = [];
    starbursts = [];
    shieldWaves = [];
    projectiles = [];
    waveBanner = null;
    shakeTimer = 0;
    shakeMag = 0;
    screenFlash.alpha = 0;
    linkPulseByItem.clear();
    tileBounceByItem.clear();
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
        linkPulseByItem.set(evt.sourceItemId, 0.38);
        tileBounceByItem.set(evt.sourceItemId, 0.26);
      }

      if (evt.type === 'damage') {
        const pos = findEnemyPos(evt.targetUid);
        const outerColor =
          evt.itemId === 'poison_dagger'
            ? '#22C55E'
            : evt.itemId === 'greatsword'
            ? '#F97316'
            : '#38BDF8';
        const midColor =
          evt.itemId === 'poison_dagger'
            ? '#86EFAC'
            : evt.itemId === 'greatsword'
            ? '#FDBA74'
            : '#E0F2FE';
        pushFloat(pos.x, pos.y - 26, `-${evt.amount}`, '#f8fafc', 15, 'enemy', {
          category: 'normal',
          priority: 1,
        });
        spawnProjectile(evt.sourceItemId, pos, midColor, false);
        slashes.push({
          x: pos.x + (Math.random() - 0.5) * 14,
          y: pos.y - 6 + (Math.random() - 0.5) * 12,
          radius: evt.itemId === 'greatsword' ? 46 : 36,
          angle: (Math.random() - 0.5) * 1.3,
          flip: Math.random() > 0.5 ? 1 : -1,
          outerColor,
          midColor,
          thickness: evt.itemId === 'greatsword' ? 14 : 10,
          life: 0.24,
          maxLife: 0.24,
        });
        spawnBurst(pos.x, pos.y - 6, midColor, 9, 0.85);
        triggerShake(0.08, 3.5);
        audio?.play('attack');
      } else if (evt.type === 'crit') {
        const pos = findEnemyPos(evt.targetUid);
        pushFloat(pos.x, pos.y - 30, `暴击 -${evt.amount}！`, '#facc15', 18, 'enemy', {
          category: 'crit',
          priority: 3,
        });
        spawnProjectile(evt.sourceItemId, pos, '#FEF08A', true);
        slashes.push({
          x: pos.x + (Math.random() - 0.5) * 10,
          y: pos.y - 6 + (Math.random() - 0.5) * 10,
          radius: 54,
          angle: -0.65 + (Math.random() - 0.5) * 0.5,
          flip: Math.random() > 0.5 ? 1 : -1,
          outerColor: '#EF4444',
          midColor: '#FACC15',
          thickness: 17,
          life: 0.32,
          maxLife: 0.32,
        });
        starbursts.push({
          x: pos.x,
          y: pos.y - 6,
          radius: 48,
          spikes: 10,
          speedLines: 8,
          outerColor: '#F97316',
          midColor: '#FEF08A',
          life: 0.28,
          maxLife: 0.28,
        });
        spawnRing(pos.x, pos.y - 6, '#facc15', 52);
        spawnBurst(pos.x, pos.y - 6, '#facc15', 18, 1.2);
        triggerShake(0.18, 9.5);
        triggerFlash('#facc15', 0.45, true);
        audio?.play('crit');
        haptics?.trigger('crit');
      } else if (evt.type === 'counter') {
        const pos = findEnemyPos(evt.targetUid);
        pushFloat(pos.x, pos.y - 16, `格挡反伤 -${evt.amount}`, '#38bdf8', 13, 'enemy', {
          category: 'normal',
          priority: 2,
        });
        spawnBurst(pos.x, pos.y - 6, '#38bdf8', 10, 0.9);
      } else if (evt.type === 'poison_apply') {
        const pos = findEnemyPos(evt.targetUid);
        pushFloat(pos.x, pos.y - 12, `中毒 +${evt.stacks}`, '#4ade80', 12, 'enemy', {
          category: 'poison',
          priority: 1,
          mergeKey: `poison_apply:${evt.targetUid}`,
          mergeValue: evt.stacks,
          formatMerged: (v) => `中毒 +${v}`,
        });
        spawnBurst(pos.x, pos.y - 6, '#22c55e', 9, 0.7, 'mist');
        audio?.play('poison');
      } else if (evt.type === 'poison_tick') {
        const pos = findEnemyPos(evt.targetUid);
        pushFloat(pos.x, pos.y - 18, `毒素 -${evt.amount}`, '#22c55e', 14, 'enemy', {
          category: 'poison',
          priority: 2,
        });
        spawnBurst(pos.x, pos.y - 6, '#4ade80', 8, 0.6, 'mist');
      } else if (evt.type === 'shield') {
        pushFloat(80, 120, `护盾 +${evt.amount}`, '#38bdf8', 13, 'player', {
          category: 'shield',
          priority: 1,
          mergeKey: 'player_shield',
          mergeValue: evt.amount,
          formatMerged: (v) => `护盾 +${v}`,
        });
        spawnRing(80, 134, '#38bdf8', 42);
        shieldWaves.push({ x: 86, y: 128, radius: 36, life: 0.36, maxLife: 0.36 });
        audio?.play('shield');
      } else if (evt.type === 'thorns') {
        const pos = findEnemyPos(evt.targetUid);
        pushFloat(
          pos.x,
          pos.y - 24,
          evt.doubled ? `双倍反伤 -${evt.amount}！` : `反伤 -${evt.amount}`,
          '#c084fc',
          evt.doubled ? 15 : 13,
          'enemy',
          { category: 'normal', priority: evt.doubled ? 2 : 1 }
        );
        spawnRing(pos.x, pos.y - 6, '#e879f9', evt.doubled ? 48 : 34);
        spawnBurst(pos.x, pos.y - 6, '#f43f5e', evt.doubled ? 16 : 10, 0.95);
        spawnBurst(pos.x, pos.y - 6, '#c084fc', evt.doubled ? 10 : 6, 0.85);
        audio?.play('thorns');
      } else if (evt.type === 'gold_steal') {
        pushFloat(266, FLOAT_ZONE_BOUNDS.minY + 4, `暴击赏金 +${evt.amount}G`, '#fbbf24', 13, 'enemy', {
          category: 'gold',
          priority: 2,
          mergeKey: 'gold_steal',
          mergeValue: evt.amount,
          formatMerged: (v) => `暴击赏金 +${v}G`,
        });
        audio?.play('coin');
      } else if (evt.type === 'enemy_attack') {
        if (evt.hpLost > 0) {
          pushFloat(80, 126, `-${evt.hpLost}`, '#f87171', 15, 'player', { category: 'normal', priority: 2 });
          spawnBurst(80, 134, '#f87171', 12, 0.9);
          triggerShake(0.14, 7);
          triggerFlash('#ef4444', 0.38, false);
          audio?.play('hit');
          haptics?.trigger('hit');
        } else {
          pushFloat(80, 126, `格挡 ${evt.blocked}`, '#93c5fd', 13, 'player', { category: 'normal', priority: 1 });
          spawnRing(80, 134, '#93c5fd', 38);
          shieldWaves.push({ x: 88, y: 128, radius: 40, life: 0.38, maxLife: 0.38 });
          audio?.play('shield');
        }
      } else if (evt.type === 'enrage') {
        const pos = findEnemyPos(evt.sourceUid);
        pushFloat(pos.x, pos.y - 30, `狂暴！攻+${evt.attackGain}`, '#ef4444', 16, 'enemy', {
          category: 'crit',
          priority: 3,
        });
        spawnRing(pos.x, pos.y - 6, '#ef4444', 58);
        spawnBurst(pos.x, pos.y - 6, '#ef4444', 18, 1.2);
        triggerShake(0.24, 11);
        triggerFlash('#ef4444', 0.45, false);
        audio?.play('enrage');
        haptics?.trigger('enrage');
      } else if (evt.type === 'victory') {
        clearTransientCombatVfx();
        if (game.phase === 'VICTORY' || game.combat?.waveType === 'boss') {
          audio?.play('boss_shatter');
        }
        audio?.play('victory');
        haptics?.trigger('victory');
        if (game.phase === 'VICTORY') {
          persistState({ finished: true, won: true });
        } else {
          persistState();
        }
        if (game.lastWaveSummary) {
          const { totalGoldGained, hpHealed } = game.lastWaveSummary;
          const healText = hpHealed > 0 ? ` · 回复 +${hpHealed}♥` : '';
          showToast(`胜利！+${totalGoldGained}G${healText}`, '#4ade80', 2.0);
        } else {
          showToast('波次胜利！', '#4ade80');
        }
      } else if (evt.type === 'defeat') {
        clearTransientCombatVfx();
        audio?.play('defeat');
        haptics?.trigger('hit');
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
      const def = getItemDef(drag.itemId);
      if (def.width === def.height) return;
      drag.rotated = !drag.rotated;
      toast = null;
      audio?.play('rotate');
      haptics?.trigger('rotate');
      return;
    }
    if (selectedInstanceId !== null && game.phase === 'PREP') {
      if (!canRotateCurrentTarget()) return;
      const res = rotateBagItem(game, selectedInstanceId);
      if (res.ok && !res.unchanged) {
        toast = null;
        audio?.play('rotate');
        haptics?.trigger('rotate');
        persistState();
      } else if (!res.ok) {
        audio?.play('error');
        showToast('周围空间不足，无法旋转', '#f87171');
      }
      return;
    }
    if (selectedShopSlot !== null && game.phase === 'PREP') {
      if (!canRotateCurrentTarget()) return;
      selectedShopRotated = !selectedShopRotated;
      toast = null;
      audio?.play('rotate');
      haptics?.trigger('rotate');
    }
  }

  return {
    onEnter(params = {}) {
      hitAreas = getStaticHitAreas();
      refreshCachedProfile();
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

    onExit() {
      drag = null;
      snapBack = null;
      resetConfirmTimer = 0;
      unlockSkipConfirmTimer = 0;
      clearSellConfirm();
      abortActiveCombatIfNeeded();
      persistState();
    },

    onVisibilityChange(hidden) {
      if (hidden) {
        drag = null;
        snapBack = null;
        resetConfirmTimer = 0;
        unlockSkipConfirmTimer = 0;
        clearSellConfirm();
        persistState();
      }
    },

    getStateSnapshot() {
      const syn = computeSynergies(game.grid, game.relicMods);
      return {
        scene: 'detail',
        phase: game.phase,
        wave: game.wave,
        battleSpeed: game.battleSpeed,
        hp: game.hp,
        maxHp: game.maxHp,
        gold: game.gold,
        pendingUnlocks: game.pendingUnlocks,
        bagItemCount: game.grid.items.length,
        activeSynergyLinks: syn.links.length,
        selectedInstanceId,
        selectedShopSlot,
        selectedShopRotated,
        canRotateSelected: canRotateCurrentTarget(),
        activeFloats: floats.map((f) => ({
          x: f.x,
          y: f.y,
          text: f.text,
          lane: f.lane || 'enemy',
          category: f.category || 'normal',
          minY: f.minY,
        })),
        sellConfirmInstanceId,
        isUnlockStage: hasPendingUnlockStage(),
        unlockSkipConfirmPending: unlockSkipConfirmTimer > 0,
        shopLocked: game.shop.locked,
        isDragging: Boolean(drag && drag.moved),
        hasSnapBack: Boolean(snapBack),
        transientVfxCount:
          slashes.length +
          projectiles.length +
          starbursts.length +
          shieldWaves.length +
          floats.length +
          particles.length +
          rings.length,
        waveBannerText: waveBanner ? `${waveBanner.title} · ${waveBanner.subtitle}` : null,
        toastText: toast ? toast.text : null,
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
      if (unlockSkipConfirmTimer > 0) {
        unlockSkipConfirmTimer = Math.max(0, unlockSkipConfirmTimer - dt);
      }
      if (sellConfirmTimer > 0) {
        sellConfirmTimer = Math.max(0, sellConfirmTimer - dt);
        if (sellConfirmTimer <= 0) sellConfirmInstanceId = null;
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
        screenFlash.alpha = Math.max(0, screenFlash.alpha - dt * 1.6);
      }
      for (const [id, t] of linkPulseByItem.entries()) {
        const next = t - dt;
        if (next <= 0) linkPulseByItem.delete(id);
        else linkPulseByItem.set(id, next);
      }
      for (const [id, t] of tileBounceByItem.entries()) {
        const next = t - dt;
        if (next <= 0) tileBounceByItem.delete(id);
        else tileBounceByItem.set(id, next);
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
        const damp = Math.pow(0.93, dt * 60);
        p.vx *= damp;
        p.vy *= damp;
        if (p.life <= 0) particles.splice(i, 1);
      }

      for (let i = slashes.length - 1; i >= 0; i -= 1) {
        slashes[i].life -= dt;
        if (slashes[i].life <= 0) slashes.splice(i, 1);
      }

      for (let i = starbursts.length - 1; i >= 0; i -= 1) {
        starbursts[i].life -= dt;
        if (starbursts[i].life <= 0) starbursts.splice(i, 1);
      }

      for (let i = shieldWaves.length - 1; i >= 0; i -= 1) {
        shieldWaves[i].life -= dt;
        if (shieldWaves[i].life <= 0) shieldWaves.splice(i, 1);
      }

      for (let i = projectiles.length - 1; i >= 0; i -= 1) {
        projectiles[i].life -= dt;
        if (projectiles[i].life <= 0) projectiles.splice(i, 1);
      }

      const activeBannerMinY =
        waveBanner && waveBanner.timer > 0 && game.phase === 'COMBAT' ? WAVE_BANNER_FLOAT_MIN_Y : null;
      stepCombatFloats(floats, dt, activeBannerMinY);

      if (game.phase === 'COMBAT') {
        const events = advanceCombat(game, dt);
        if (events.length > 0) {
          handleCombatEvents(events);
        }
        // Guarantee zero leftover combat VFX when transitioning from COMBAT to PREP / RELIC / VICTORY / DEFEAT
        if (
          game.phase === 'PREP' ||
          game.phase === 'RELIC' ||
          game.phase === 'VICTORY' ||
          game.phase === 'DEFEAT'
        ) {
          clearTransientCombatVfx();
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
            haptics?.trigger('relic');
            persistState();
            showToast(`获得遗物：${relic.name}`, relic.color);
            return;
          }
        }
        return;
      }

      if (game.phase === 'VICTORY' || game.phase === 'DEFEAT') {
        if (pointInRect(point.x, point.y, hitAreas.restartBtn)) {
          audio?.play('click');
          haptics?.trigger('tap');
          resetRun();
          return;
        }
        if (pointInRect(point.x, point.y, hitAreas.endFeedBtn)) {
          audio?.play('click');
          haptics?.trigger('tap');
          switchScene('feed');
          return;
        }
        return;
      }

      // Clear transient confirmation states whenever clicking elsewhere
      if (!pointInRect(point.x, point.y, hitAreas.resetHudBtn)) {
        resetConfirmTimer = 0;
      }
      if (!pointInRect(point.x, point.y, hitAreas.battleBtn)) {
        unlockSkipConfirmTimer = 0;
      }

      // Top HUD buttons (active during PREP and COMBAT)
      if (pointInRect(point.x, point.y, hitAreas.backBtn)) {
        audio?.play('click');
        haptics?.trigger('tap');
        abortActiveCombatIfNeeded();
        persistState();
        switchScene('feed');
        return;
      }
      if (pointInRect(point.x, point.y, hitAreas.muteHudBtn)) {
        audio?.toggleMute();
        audio?.play('click');
        haptics?.trigger('tap');
        return;
      }
      if (pointInRect(point.x, point.y, hitAreas.resetHudBtn)) {
        audio?.play('click');
        haptics?.trigger('tap');
        if (resetConfirmTimer > 0) {
          resetRun();
        } else {
          resetConfirmTimer = 3.0;
          showToast('再次点击 ↺ 重开本局（将清空当前进度）', '#fbbf24', 2.6);
        }
        return;
      }

      if (game.phase === 'COMBAT') {
        if (pointInRect(point.x, point.y, hitAreas.speedBtn)) {
          game.battleSpeed = game.battleSpeed === 1 ? 2 : 1;
          audio?.play('click');
          haptics?.trigger('tap');
          persistState();
        }
        return;
      }

      // PREP phase interactions (allowed even while pendingUnlocks > 0!)
      if (selectedInstanceId !== null) {
        if (pointInRect(point.x, point.y, hitAreas.inlineSellBtn)) {
          const selItem = game.grid.items.find((it) => it.instanceId === selectedInstanceId);
          if (selItem) {
            const def = getItemDef(selItem.itemId);
            const refund = getItemSellPrice(selItem.itemId, selItem.tier);
            if (
              selItem.tier >= 2 &&
              !(sellConfirmInstanceId === selItem.instanceId && sellConfirmTimer > 0)
            ) {
              sellConfirmInstanceId = selItem.instanceId;
              sellConfirmTimer = 3.0;
              toast = null;
              audio?.play('click');
              haptics?.trigger('tap');
              return;
            }
            const res = sellBagItem(game, selectedInstanceId);
            if (res.ok) {
              selectedInstanceId = null;
              clearSellConfirm();
              audio?.play('sell');
              haptics?.trigger('sell');
              persistState();
              showToast(`出售成功 +${res.refund}G`, '#fbbf24');
            }
          }
          return;
        }
      }

      if (
        selectedShopSlot !== null &&
        game.shop.slots[selectedShopSlot] &&
        !game.shop.slots[selectedShopSlot].sold &&
        pointInRect(point.x, point.y, hitAreas.inlineQuickBuyBtn)
      ) {
        const offer = game.shop.slots[selectedShopSlot];
        if (game.gold < offer.cost) {
          audio?.play('error');
          showToast(`金币不足（还差 ${offer.cost - game.gold}G）`, '#f87171');
          return;
        }
        const res = quickBuyShopItem(game, selectedShopSlot);
        if (res.ok) {
          handlePurchaseSuccess(res);
        } else {
          audio?.play('error');
          showToast(
            getLockedCount(game.grid) > 0
              ? '背包空间不足，请先扩格、调整摆放或出售装备'
              : '背包空间不足，请先调整摆放或出售装备',
            '#f87171'
          );
        }
        return;
      }

      // Shop control buttons
      if (pointInRect(point.x, point.y, hitAreas.refreshBtn)) {
        const res = refreshShop(game);
        if (res.ok) {
          selectedShopSlot = null;
          selectedShopRotated = false;
          clearSellConfirm();
          audio?.play('refresh');
          haptics?.trigger('tap');
          persistState();
        } else {
          audio?.play('error');
          showToast(`金币不足，刷新需要 ${REFRESH_COST}G`, '#f87171');
        }
        return;
      }
      if (pointInRect(point.x, point.y, hitAreas.lockBtn)) {
        const locked = toggleLockShop(game);
        audio?.play('lock');
        haptics?.trigger('tap');
        persistState();
        showToast(locked ? '已锁定商店货物' : '已解除商店锁定', '#38bdf8');
        return;
      }
      if (pointInRect(point.x, point.y, hitAreas.rotateBtn)) {
        if (canRotateCurrentTarget()) {
          tryRotateSelectedOrDragged();
        } else {
          audio?.play('error');
          haptics?.trigger('tap');
          const hasSelectedBag =
            selectedInstanceId !== null &&
            game.grid.items.some((it) => it.instanceId === selectedInstanceId);
          const selectedOffer =
            selectedShopSlot !== null ? game.shop.slots[selectedShopSlot] : null;
          const hasSelectedShop = Boolean(selectedOffer && !selectedOffer.sold);
          if (hasSelectedShop) {
            const offerDef = getItemDef(selectedOffer.itemId);
            if (offerDef.width !== offerDef.height && game.gold < selectedOffer.cost) {
              showToast(
                `金币不足（还差 ${selectedOffer.cost - game.gold}G），暂无法购买与旋转`,
                '#f87171'
              );
              return;
            }
          }
          if (!hasSelectedBag && !hasSelectedShop) {
            showToast('请先选中长条形装备（如巨剑、木盾）再旋转', '#94a3b8');
          } else {
            showToast('正方形装备无需旋转', '#94a3b8');
          }
        }
        return;
      }
      if (pointInRect(point.x, point.y, hitAreas.battleBtn)) {
        if (game.grid.items.length === 0) {
          audio?.play('error');
          showToast('背包为空，请先放入至少 1 件装备', '#f87171');
          return;
        }
        if (hasPendingUnlockStage() && unlockSkipConfirmTimer <= 0) {
          unlockSkipConfirmTimer = 3.0;
          audio?.play('click');
          haptics?.trigger('tap');
          showToast(
            `还有 ${game.pendingUnlocks} 格可免费扩建！点击绿色 + 格，或再次点开战直接出发`,
            '#4ade80',
            2.4
          );
          return;
        }
        unlockSkipConfirmTimer = 0;
        drag = null;
        selectedInstanceId = null;
        selectedShopSlot = null;
        selectedShopRotated = false;
        clearSellConfirm();
        toast = null;
        const res = startWaveCombat(game);
        if (res.ok && game.combat) {
          audio?.play('battle_start');
          haptics?.trigger('tap');
          waveBanner = buildWaveBannerData(game.wave, game.combat);
        }
        return;
      }

      // Check Shop cards -> inspect or drag from shop
      for (let i = 0; i < game.shop.slots.length; i += 1) {
        const offer = game.shop.slots[i];
        if (!offer || offer.sold) continue;
        if (pointInRect(point.x, point.y, hitAreas.shopCards[i])) {
          const sameSlot = selectedShopSlot === i;
          selectedInstanceId = null;
          clearSellConfirm();
          if (game.gold < offer.cost) {
            audio?.play(sameSlot ? 'error' : 'click');
            haptics?.trigger('tap');
            if (sameSlot) {
              selectedShopSlot = null;
              selectedShopRotated = false;
              showToast(`金币不足（还差 ${offer.cost - game.gold}G）`, '#f87171');
            } else {
              selectedShopSlot = i;
              selectedShopRotated = false;
              toast = null;
            }
            return;
          }
          selectedShopSlot = i;
          if (!sameSlot) {
            selectedShopRotated = false;
          }
          toast = null;
          const cardRect = hitAreas.shopCards[i];
          drag = {
            source: 'shop',
            slotIndex: i,
            itemId: offer.itemId,
            tier: offer.tier,
            rotated: sameSlot ? selectedShopRotated : false,
            wasAlreadySelected: sameSlot,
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

      // Check Grid cells: unlock adjacent cell OR tap-to-buy/merge selected shop offer OR select/drag bag item
      const gridCol = Math.floor((point.x - GRID_X) / CELL_SIZE);
      const gridRow = Math.floor((point.y - GRID_Y) / CELL_SIZE);
      if (gridRow >= 0 && gridRow < GRID_SIZE && gridCol >= 0 && gridCol < GRID_SIZE) {
        if (hasPendingUnlockStage() && canUnlockCell(game.grid, gridRow, gridCol)) {
          unlockSkipConfirmTimer = 0;
          const res = unlockGridCell(game, gridRow, gridCol);
          if (res.ok) {
            audio?.play('unlock');
            haptics?.trigger('unlock');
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

        if (!game.grid.unlocked[gridRow][gridCol]) {
          audio?.play('error');
          haptics?.trigger('tap');
          if (hasPendingUnlockStage()) {
            showToast('请点击与已解锁区相邻的绿色 + 格扩建', '#4ade80');
          } else {
            showToast('每波胜利后可免费扩建 2 格背包', '#94a3b8');
          }
          return;
        }

        const item = getItemAtCell(game.grid, gridRow, gridCol);
        const activeOffer =
          selectedShopSlot !== null &&
          game.shop.slots[selectedShopSlot] &&
          !game.shop.slots[selectedShopSlot].sold
            ? game.shop.slots[selectedShopSlot]
            : null;

        // If a shop offer is selected:
        // 1) Tapping a matching mergeable bag item immediately buys & merges (even when bag is full!)
        // 2) Tapping an unlocked empty cell tries to buy & place there (auto-rotating if needed)
        if (activeOffer) {
          if (
            item &&
            item.itemId === activeOffer.itemId &&
            item.tier === activeOffer.tier &&
            item.tier < MAX_TIER
          ) {
            if (game.gold < activeOffer.cost) {
              audio?.play('error');
              showToast(`金币不足（还差 ${activeOffer.cost - game.gold}G）`, '#f87171');
              return;
            }
            const res = buyAndPlaceShopItem(
              game,
              selectedShopSlot,
              item.row,
              item.col,
              item.rotated
            );
            if (res.ok) {
              handlePurchaseSuccess(res);
            }
            return;
          }
          if (!item && game.grid.unlocked[gridRow][gridCol]) {
            if (game.gold < activeOffer.cost) {
              audio?.play('error');
              showToast(`金币不足（还差 ${activeOffer.cost - game.gold}G）`, '#f87171');
              return;
            }
            const res = tryBuyShopItemAtCell(game, selectedShopSlot, gridRow, gridCol, selectedShopRotated);
            if (res.ok) {
              handlePurchaseSuccess(res);
            } else {
              audio?.play('error');
              showToast('该位置放不下，可点其他空格或「一键购买」', '#f87171');
            }
            return;
          }
        }

        if (item) {
          const wasAlreadySelected = selectedInstanceId === item.instanceId;
          const wasSellConfirming =
            sellConfirmInstanceId === item.instanceId && sellConfirmTimer > 0;
          if (!wasAlreadySelected) {
            clearSellConfirm();
          }
          selectedInstanceId = item.instanceId;
          selectedShopSlot = null;
          selectedShopRotated = false;
          toast = null;
          const itemCenter = getItemCenter(item);
          drag = {
            source: 'bag',
            instanceId: item.instanceId,
            itemId: item.itemId,
            tier: item.tier,
            rotated: item.rotated,
            wasAlreadySelected,
            wasSellConfirming,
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
      selectedShopRotated = false;
      clearSellConfirm();
    },

    onPointerMove(point) {
      if (!drag) return;
      drag.rawX = point.x;
      drag.rawY = point.y;
      if (!drag.moved && Math.hypot(point.x - drag.startX, point.y - drag.startY) >= DRAG_THRESHOLD) {
        drag.moved = true;
        toast = null;
        haptics?.trigger('pickup');
      }
      const effective = computeDragPoint(point, drag.pointerType, drag.moved);
      drag.x = effective.x;
      drag.y = effective.y;
    },

    onPointerUp(point) {
      if (!drag) return;
      const activeDrag = drag;
      drag = null;

      // Tapping a bag item without dragging: first tap selects; second tap (if not confirming sell) deselects
      if (activeDrag.source === 'bag' && !activeDrag.moved) {
        if (activeDrag.wasAlreadySelected && !activeDrag.wasSellConfirming) {
          selectedInstanceId = null;
          clearSellConfirm();
        } else {
          selectedInstanceId = activeDrag.instanceId;
        }
        selectedShopSlot = null;
        selectedShopRotated = false;
        toast = null;
        audio?.play('click');
        haptics?.trigger('tap');
        return;
      }

      // Tapping a shop card without dragging: first tap selects; second tap quick-buys/merges (or deselects if unaffordable)
      if (activeDrag.source === 'shop' && !activeDrag.moved) {
        if (activeDrag.wasAlreadySelected) {
          const offer = game.shop.slots[activeDrag.slotIndex];
          if (offer && !offer.sold) {
            if (game.gold >= offer.cost) {
              const res = quickBuyShopItem(game, activeDrag.slotIndex);
              if (res.ok) {
                handlePurchaseSuccess(res);
              } else {
                audio?.play('error');
                showToast(
                  getLockedCount(game.grid) > 0
                    ? '背包空间不足，请先扩格、调整摆放或出售装备'
                    : '背包空间不足，请先调整摆放或出售装备',
                  '#f87171'
                );
              }
            } else {
              selectedShopSlot = null;
              selectedShopRotated = false;
              audio?.play('error');
              showToast(`金币不足（还差 ${offer.cost - game.gold}G）`, '#f87171');
            }
          }
          return;
        }
        selectedShopSlot = activeDrag.slotIndex;
        selectedInstanceId = null;
        toast = null;
        audio?.play('click');
        haptics?.trigger('tap');
        return;
      }

      // Dropping an owned bag item onto the bottom Recycle/Sell zone (check raw pointer position)
      if (
        activeDrag.source === 'bag' &&
        pointInRect(point.x, point.y, hitAreas.recycleZone)
      ) {
        if (activeDrag.tier >= 2) {
          selectedInstanceId = activeDrag.instanceId;
          selectedShopSlot = null;
          selectedShopRotated = false;
          sellConfirmInstanceId = activeDrag.instanceId;
          sellConfirmTimer = 3.0;
          toast = null;
          triggerSnapBack({ ...activeDrag, x: point.x, y: point.y });
          audio?.play('click');
          haptics?.trigger('tap');
          return;
        }
        const res = sellBagItem(game, activeDrag.instanceId);
        if (res.ok) {
          selectedInstanceId = null;
          clearSellConfirm();
          audio?.play('sell');
          haptics?.trigger('sell');
          persistState();
          showToast(`回收出售 +${res.refund}G`, '#fbbf24');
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
            handlePurchaseSuccess(res);
          } else {
            audio?.play('error');
            triggerSnapBack({ ...activeDrag, x: dropPoint.x, y: dropPoint.y });
          }
        } else {
          audio?.play('error');
          triggerSnapBack({ ...activeDrag, x: dropPoint.x, y: dropPoint.y });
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
              const isMaxTier = res.item.tier >= MAX_TIER;
              audio?.play(isMaxTier ? 'synergy_burst' : 'merge');
              haptics?.trigger(isMaxTier ? 'synergy_burst' : 'merge');
              spawnMergeCelebration(center, res.item.tier);
              showToast(
                isMaxTier ? '★★★ 满阶觉醒！战力质变！' : `2合1 升阶成功！${'★'.repeat(res.item.tier)}`,
                isMaxTier ? '#fef08a' : '#facc15',
                isMaxTier ? 2.2 : 1.6
              );
            } else if (res.swapped) {
              audio?.play('swap');
              haptics?.trigger('swap');
              spawnRing(center.x, center.y, '#38bdf8', 38);
              showToast('装备换位成功 ↔', '#38bdf8', 1.1);
            } else {
              audio?.play('place');
              haptics?.trigger('place');
            }
            persistState();
          } else {
            audio?.play('error');
            triggerSnapBack({ ...activeDrag, x: dropPoint.x, y: dropPoint.y });
          }
        } else {
          audio?.play('error');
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

      // Obsidian & Bronze Background with warm torch ambience
      drawObsidianBackground(ctx, w, h, time);

      // 1. Unified Forged-Iron Top HUD Bar (y: 18..62, preserving >=44x44 touch targets & >=8px spacing)
      // Left: Minimal back button with pure vector arrow
      drawObsidianPanel(ctx, hitAreas.backBtn.x, hitAreas.backBtn.y + 2, hitAreas.backBtn.w, 40, 10, {
        fill: 'rgba(18, 22, 33, 0.82)',
        border: 'rgba(255, 255, 255, 0.07)',
      });
      drawVectorBackArrow(ctx, hitAreas.backBtn.x + 17, hitAreas.backBtn.y + 22, 13, '#CBD5E1');
      ctx.fillStyle = '#CBD5E1';
      ctx.font = font(11, '600');
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('返回', hitAreas.backBtn.x + 27, hitAreas.backBtn.y + 22.5);

      // Center: Single unified recessed obsidian resource bar with hairline dividers (Wave | Heart HP | Coin Gold)
      const resBarX = 70;
      const resBarY = 20;
      const resBarW = 208;
      const resBarH = 40;
      drawObsidianPanel(ctx, resBarX, resBarY, resBarW, resBarH, 11, {
        fill: 'rgba(13, 17, 26, 0.92)',
        border: 'rgba(255, 255, 255, 0.07)',
      });

      // Hairline vertical dividers
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(resBarX + 66, resBarY + 9, 1, resBarH - 18);
      ctx.fillRect(resBarX + 144, resBarY + 9, 1, resBarH - 18);

      // Segment 1: Wave
      ctx.fillStyle = '#E2E8F0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawFittedText(ctx, `第 ${game.wave}/${game.totalWaves}`, resBarX + 33, resBarY + 20.5, 58, 12, 9, '700');

      // Segment 2: Vector Heart + HP
      drawVectorHeart(ctx, resBarX + 80, resBarY + 20, 12);
      ctx.fillStyle = '#FCA5A5';
      ctx.textAlign = 'left';
      drawFittedText(ctx, `${game.hp}/${game.maxHp}`, resBarX + 90, resBarY + 20.5, 50, 12, 9, '700');

      // Segment 3: Vector Gold Coin + Gold (G)
      drawVectorCoin(ctx, resBarX + 157, resBarY + 20, 12);
      ctx.fillStyle = THEME.goldTier;
      ctx.textAlign = 'left';
      drawFittedText(ctx, `${game.gold}G`, resBarX + 167, resBarY + 20.5, 38, 12, 9, '800');

      // Right: Minimal utility icon buttons (Reset & Mute, >=44x44 hit targets preserved)
      drawObsidianPanel(ctx, hitAreas.resetHudBtn.x, hitAreas.resetHudBtn.y + 2, hitAreas.resetHudBtn.w, 40, 10, {
        fill: resetConfirmTimer > 0 ? 'rgba(180, 83, 9, 0.72)' : 'rgba(18, 22, 33, 0.82)',
        border: resetConfirmTimer > 0 ? THEME.gold : 'rgba(255, 255, 255, 0.07)',
      });
      drawVectorRefresh(
        ctx,
        hitAreas.resetHudBtn.x + hitAreas.resetHudBtn.w / 2,
        hitAreas.resetHudBtn.y + 22,
        15,
        resetConfirmTimer > 0 ? '#FEF3C7' : '#94A3B8'
      );

      const muted = audio ? audio.isMuted() : false;
      drawObsidianPanel(ctx, hitAreas.muteHudBtn.x, hitAreas.muteHudBtn.y + 2, hitAreas.muteHudBtn.w, 40, 10, {
        fill: 'rgba(18, 22, 33, 0.82)',
        border: muted ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.08)',
      });
      drawVectorSpeaker(
        ctx,
        hitAreas.muteHudBtn.x + hitAreas.muteHudBtn.w / 2,
        hitAreas.muteHudBtn.y + 22,
        16,
        muted,
        muted ? '#64748B' : '#CBD5E1'
      );

      // 2. Combat / Preview Dungeon Arena (y: 68..210; Obsidian stone masonry surface, NO bright yellow frame or rivets)
      drawObsidianPanel(ctx, 12, 68, w - 24, 142, 16, {
        fill: '#0C1019',
        surface: 'dungeon_brick',
        border: 'rgba(255, 255, 255, 0.07)',
      });

      // Subtle warm left & right dungeon torch volumetric glow + floor depth shadow + floating stardust
      const torchFlicker = 0.85 + 0.15 * Math.sin(time * 5.2);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const lGlow = ctx.createRadialGradient(30, 104, 4, 30, 104, 78);
      lGlow.addColorStop(0, `rgba(251, 146, 60, ${0.26 * torchFlicker})`);
      lGlow.addColorStop(0.5, `rgba(217, 119, 6, ${0.1 * torchFlicker})`);
      lGlow.addColorStop(1, 'rgba(217, 119, 6, 0)');
      ctx.fillStyle = lGlow;
      ctx.fillRect(14, 70, 130, 136);

      const rGlow = ctx.createRadialGradient(w - 30, 104, 4, w - 30, 104, 78);
      rGlow.addColorStop(0, `rgba(234, 88, 12, ${0.24 * torchFlicker})`);
      rGlow.addColorStop(0.5, `rgba(194, 65, 12, ${0.09 * torchFlicker})`);
      rGlow.addColorStop(1, 'rgba(194, 65, 12, 0)');
      ctx.fillStyle = rGlow;
      ctx.fillRect(w - 144, 70, 130, 136);

      // Gentle drifting arcane stardust motes inside arena
      for (let i = 0; i < 6; i += 1) {
        const dx = 28 + ((i * 61 + time * (8 + (i % 3) * 4)) % (w - 56));
        const dy = 84 + Math.sin(time * 1.4 + i * 1.7) * 26 + (i % 3) * 20;
        const a = 0.18 + 0.18 * Math.sin(time * 2.8 + i);
        ctx.fillStyle = i % 2 === 0 ? `rgba(254, 240, 138, ${a})` : `rgba(125, 211, 252, ${a})`;
        ctx.beginPath();
        ctx.arc(dx, dy, 1.3 + (i % 2) * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.save();
      // Floor perspective depth shadow + central spotlight
      const floorDepth = ctx.createLinearGradient(0, 148, 0, 208);
      floorDepth.addColorStop(0, 'rgba(4, 7, 14, 0)');
      floorDepth.addColorStop(1, 'rgba(4, 7, 14, 0.52)');
      ctx.fillStyle = floorDepth;
      ctx.fillRect(14, 148, w - 28, 60);

      const arenaSpot = ctx.createRadialGradient(w / 2, 118, 12, w / 2, 128, 180);
      arenaSpot.addColorStop(0, 'rgba(255, 240, 210, 0.08)');
      arenaSpot.addColorStop(0.65, 'rgba(15, 23, 42, 0)');
      arenaSpot.addColorStop(1, 'rgba(4, 7, 14, 0.42)');
      ctx.fillStyle = arenaSpot;
      ctx.fillRect(14, 70, w - 28, 138);
      ctx.restore();

      const waveData = game.phase === 'COMBAT' && game.combat ? game.combat : getPreviewWave(game);
      const enemies = game.phase === 'COMBAT' && game.combat ? game.combat.enemies : waveData.enemies;
      const waveTitle = game.phase === 'COMBAT' && game.combat ? game.combat.waveTitle : waveData.title;
      const isBossWave = waveData.type === 'boss' || waveData.waveType === 'boss';
      drawAmbientEmbers(ctx, 12, 68, w - 24, 142, time, isBossWave ? 16 : 10);

      if (!(waveBanner && game.phase === 'COMBAT')) {
        ctx.fillStyle = isBossWave ? '#FCA5A5' : '#E2E8F0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        drawFittedText(ctx, waveTitle, w / 2, 74, w - 48, 12, 10, '700');
      }

      // Left: Standing Ironclad Knight Hero (unclipped over ground shadow, living idle breath)
      const playerShield = game.phase === 'COMBAT' && game.combat
        ? game.combat.player.shield
        : game.relicMods.startShield || 0;
      const playerHitFlash = game.phase === 'COMBAT' && game.combat ? game.combat.player.hitFlash : 0;

      drawHeroAvatar(ctx, 80, 128, 28, {
        shield: playerShield,
        hitFlash: playerHitFlash,
        time,
      });

      // Player HP bar + dedicated ice-cyan shield overlay bar
      drawBar(ctx, 28, 164, 104, 13, game.hp / game.maxHp, '#16A34A', 'rgba(10, 14, 23, 0.94)', 5);
      if (playerShield > 0) {
        const shieldRatio = Math.min(1, playerShield / Math.max(1, game.maxHp));
        const sW = Math.max(8, 102 * shieldRatio);
        fillRoundRect(ctx, 29, 161, sW, 3.5, 2, THEME.iceCyanBright);
      }
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawFittedText(ctx, `${game.hp}/${game.maxHp}`, 80, 170.5, 96, 9, 8, '800', {
        strokeStyle: 'rgba(9, 13, 22, 0.90)',
        lineWidth: 2.5,
        lineJoin: 'round',
      });
      ctx.restore();

      // Player status pills below HP bar (pure vector shield icon, NO emoji)
      if (playerShield > 0) {
        fillRoundRect(ctx, 22, 183, 56, 17, 6, 'rgba(14, 116, 144, 0.36)', 'rgba(56, 189, 248, 0.48)', 1);
        drawVectorShield(ctx, 35, 191.5, 9.5, '#7DD3FC');
        ctx.fillStyle = '#BAE6FD';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        drawFittedText(ctx, `${playerShield}`, 43, 191.5, 32, 10, 8, '800');

        fillRoundRect(ctx, 82, 183, 54, 17, 6, 'rgba(24, 30, 44, 0.78)', 'rgba(255, 255, 255, 0.08)', 1);
        ctx.fillStyle = '#CBD5E1';
        ctx.textAlign = 'center';
        drawFittedText(ctx, `遗物×${game.ownedRelics.length}`, 109, 191.5, 48, 9, 8, '700');
      } else {
        ctx.fillStyle = '#94A3B8';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        drawFittedText(ctx, `遗物 ×${game.ownedRelics.length}`, 80, 186, 112, 10, 8, '600');
      }

      // Antique Dark-Gold Micro-Crest VS Emblem
      ctx.save();
      ctx.translate(152, 130);
      ctx.fillStyle = 'rgba(13, 17, 26, 0.88)';
      ctx.strokeStyle = 'rgba(197, 155, 73, 0.46)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(14, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = THEME.goldTier;
      ctx.font = font(9.5, '800');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VS', 0, 0.5);
      ctx.restore();

      // Right: Standing Enemies (enlarged Winged Crimson Dragon Lord with magic circle on Wave 10!)
      enemies.forEach((enemy, idx) => {
        const pos = getEnemyPosition(idx, enemies.length);
        const isBoss = enemy.kind === 'boss';
        const radius = enemies.length === 1 ? (isBoss ? 31 : 27) : 22;
        ctx.save();
        if (enemy.hp <= 0) ctx.globalAlpha = 0.25;
        drawEnemyAvatar(ctx, enemy, pos.x, isBoss ? pos.y - 2 : pos.y - 8, radius, {
          time,
          showMagicCircle: isBoss,
        });
        ctx.restore();

        const barW = enemies.length === 1 ? 132 : 92;
        drawBar(ctx, pos.x - barW / 2, 164, barW, 13, enemy.hp / enemy.maxHp, '#DC2626', 'rgba(10,14,23,0.92)', 5);
        if (enemy.shield > 0) {
          const eShieldRatio = Math.min(1, enemy.shield / Math.max(1, enemy.maxHp));
          fillRoundRect(ctx, pos.x - barW / 2 + 1, 161, Math.max(8, (barW - 2) * eShieldRatio), 3.5, 2, '#38bdf8');
        }

        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawFittedText(ctx, `${enemy.hp}/${enemy.maxHp}`, pos.x, 170.5, barW - 8, 9, 8, '800', {
          strokeStyle: 'rgba(9, 13, 22, 0.90)',
          lineWidth: 2.5,
          lineJoin: 'round',
        });
        ctx.restore();

        if (game.phase === 'COMBAT' && enemy.hp > 0) {
          drawBar(ctx, pos.x - barW / 2, 179, barW, 4, enemy.cdProgress || 0, '#D97706', 'rgba(10,14,23,0.85)', 2);
        }

        // Compact color-coded enemy status pills (vector icons, zero emojis!)
        const pills = [{ icon: null, text: `攻${enemy.attack}`, bg: 'rgba(24,30,44,0.85)', border: 'rgba(255,255,255,0.08)', fg: '#E2E8F0' }];
        if (enemy.shield > 0) {
          pills.push({ icon: 'shield', text: `${enemy.shield}`, bg: 'rgba(14,116,144,0.36)', border: 'rgba(56,189,248,0.48)', fg: '#BAE6FD' });
        }
        if (enemy.poison > 0) {
          pills.push({ icon: 'poison', text: `${enemy.poison}`, bg: 'rgba(21,128,61,0.36)', border: 'rgba(74,222,128,0.48)', fg: '#BBF7D0' });
        }
        if (enemy.enrageStacks > 0) {
          pills.push({ icon: 'flame', text: `×${enemy.enrageStacks}`, bg: 'rgba(185,28,28,0.44)', border: 'rgba(248,113,113,0.58)', fg: '#FECACA' });
        }
        const maxRowW = enemies.length === 1 ? 186 : 98;
        const pillGap = 4;
        const pillW = Math.min(48, Math.floor((maxRowW - pillGap * (pills.length - 1)) / pills.length));
        const totalPillW = pillW * pills.length + pillGap * (pills.length - 1);
        let px = pos.x - totalPillW / 2;
        const py = 186;
        for (const p of pills) {
          fillRoundRect(ctx, px, py, pillW, 17, 5, p.bg, p.border, 1);
          ctx.fillStyle = p.fg;
          ctx.textBaseline = 'middle';
          if (p.icon) {
            const icx = px + 11;
            const icy = py + 8.5;
            if (p.icon === 'shield') drawVectorShield(ctx, icx, icy, 8.5, '#7DD3FC');
            else if (p.icon === 'poison') drawVectorSkull(ctx, icx, icy, 8.5, '#4ADE80');
            else if (p.icon === 'flame') drawVectorFlame(ctx, icx, icy, 9, '#F87171');
            ctx.textAlign = 'left';
            drawFittedText(ctx, p.text, px + 18, py + 8.5, pillW - 21, 9, 7, '800');
          } else {
            ctx.textAlign = 'center';
            drawFittedText(ctx, p.text, px + pillW / 2, py + 8.5, pillW - 6, 9, 7, '800');
          }
          px += pillW + pillGap;
        }
      });

      // Compact top-edge wave announcement banner (raised cleanly above Hero helmet & Dragon horns)
      if (waveBanner && game.phase === 'COMBAT') {
        const elapsed = waveBanner.maxTimer - waveBanner.timer;
        const fadeIn = Math.min(1, elapsed / 0.12);
        const fadeOut = Math.min(1, waveBanner.timer / 0.25);
        const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
        ctx.save();
        ctx.globalAlpha = alpha;
        fillRoundRect(ctx, 24, 63, w - 48, 22, 11, 'rgba(9, 13, 22, 0.94)', waveBanner.color, 1.4);
        ctx.fillStyle = '#F8FAFC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawFittedText(
          ctx,
          `${waveBanner.title} · ${waveBanner.subtitle}`,
          w / 2,
          74.5,
          w - 72,
          10.5,
          8.5,
          '800'
        );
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
      const toastDisplay = computeToastDisplayState(toast);
      const isUnlockStage = hasPendingUnlockStage();
      const shopHasMergeable =
        game.phase === 'PREP' &&
        game.shop.slots.some(
          (offer) =>
            offer && !offer.sold && findMergeableBagItems(game.grid, offer.itemId, offer.tier).length > 0
        );

      if (toastDisplay.hideMidBar) {
        // Suppress underlying mid status bar text completely while Toast is active to guarantee zero ghosting/bleed-through
        drawObsidianPanel(ctx, 12, 216, w - 24, 46, 11, {
          fill: '#0A0E17',
          border: 'rgba(148, 163, 184, 0.08)',
        });
      } else if (game.phase === 'COMBAT') {
        drawObsidianPanel(ctx, 12, 217, 272, 44, 11, {
          fill: THEME.obsidianPanel,
          border: 'rgba(56, 189, 248, 0.22)',
        });
        drawVectorCrossedSwords(ctx, 30, 239, 14, '#7DD3FC');
        ctx.fillStyle = '#BAE6FD';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        drawFittedText(
          ctx,
          `自动战斗中（背包锁定）· 连携×${activeSynergy.links.length}`,
          44,
          239,
          232,
          12,
          9,
          '700'
        );
        drawButton(ctx, hitAreas.speedBtn, `${game.battleSpeed}x 速度`, {
          bg: game.battleSpeed === 2 ? '#0E4F6E' : THEME.ironPanel,
          bgEnd: game.battleSpeed === 2 ? '#082F49' : THEME.ironPanelDark,
          border: game.battleSpeed === 2 ? 'rgba(125, 211, 252, 0.55)' : 'rgba(148, 163, 184, 0.22)',
          fontSize: 12,
          radius: 10,
          bevelHeight: 2.5,
        });
      } else if (drag && drag.moved) {
        const previewId = drag.source === 'bag' ? drag.instanceId : -1;
        const previewStats = activeSynergy.statsById.get(previewId);
        const info = previewStats
          ? buildBagInspectorSummary(
              { itemId: drag.itemId, tier: drag.tier },
              previewStats
            )
          : buildShopPreviewSummary(drag.itemId, drag.tier, drag.rotated);

        drawObsidianPanel(ctx, 12, 216, w - 24, 46, 11, {
          fill: THEME.obsidianPanelDeep,
          border: 'rgba(229, 184, 91, 0.36)',
        });
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#F8FAFC';
        drawFittedText(ctx, info.line1, 22, 223, w - 44, 11, 9, '800');
        ctx.fillStyle = THEME.goldTier;
        drawFittedText(ctx, info.line2, 22, 241, w - 44, 10, 7.5, '600');
      } else if (selectedInstanceId !== null) {
        const selItem = game.grid.items.find((it) => it.instanceId === selectedInstanceId);
        if (selItem) {
          const st = activeSynergy.statsById.get(selItem.instanceId);
          const info = buildBagInspectorSummary(selItem, st);
          const isPendingConfirm =
            selItem.tier >= 2 && sellConfirmInstanceId === selItem.instanceId && sellConfirmTimer > 0;

          if (isPendingConfirm) {
            const confirmInfo = buildSellConfirmSummary(selItem);
            const warnPulse = 0.7 + 0.3 * Math.sin(time * 9);
            drawObsidianPanel(ctx, 12, 216, 280, 46, 11, {
              fill: 'rgba(69, 10, 10, 0.94)',
              border: `rgba(251, 191, 36, ${0.55 + warnPulse * 0.35})`,
              lineWidth: 1.5,
            });
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillStyle = '#FEF08A';
            drawFittedText(ctx, confirmInfo.line1, 20, 223, 264, 11.5, 8.5, '800');
            ctx.fillStyle = '#FDBA74';
            drawFittedText(ctx, confirmInfo.line2, 20, 241, 264, 10, 7.5, '600');
          } else {
            drawObsidianPanel(ctx, 12, 216, 280, 46, 11, {
              fill: THEME.obsidianPanelDeep,
              border: 'rgba(56, 189, 248, 0.34)',
            });
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillStyle = '#F8FAFC';
            drawFittedText(ctx, info.line1, 20, 223, 264, 11.5, 8.5, '800');
            ctx.fillStyle = st?.synergyCount > 0 ? THEME.goldTier : '#CBD5E1';
            drawFittedText(ctx, info.line2, 20, 241, 264, 10, 7.5, '600');
          }

          drawButton(
            ctx,
            hitAreas.inlineSellBtn,
            isPendingConfirm ? '确认出售' : `卖 +${getItemSellPrice(selItem.itemId, selItem.tier)}G`,
            {
              bg: isPendingConfirm ? '#B45309' : '#7F1D1D',
              bgEnd: isPendingConfirm ? '#7C2D12' : '#450A0A',
              border: isPendingConfirm ? '#FDE047' : 'rgba(248, 113, 113, 0.52)',
              glow: isPendingConfirm
                ? `rgba(245, 158, 11, ${0.36 + 0.28 * Math.sin(time * 9)})`
                : null,
              fontSize: 12,
              radius: 10,
              bevelHeight: 2.5,
            }
          );
        }
      } else if (selectedShopSlot !== null && game.shop.slots[selectedShopSlot] && !game.shop.slots[selectedShopSlot].sold) {
        const offer = game.shop.slots[selectedShopSlot];
        const info = buildShopPreviewSummary(offer.itemId, offer.tier, selectedShopRotated);
        const affordable = game.gold >= offer.cost;
        const mergeCount = findMergeableBagItems(game.grid, offer.itemId, offer.tier).length;
        drawObsidianPanel(ctx, 12, 216, 274, 46, 11, {
          fill: THEME.obsidianPanelDeep,
          border: mergeCount > 0 ? 'rgba(229, 184, 91, 0.48)' : affordable ? 'rgba(56, 189, 248, 0.34)' : 'rgba(248, 113, 113, 0.34)',
        });
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#F8FAFC';
        drawFittedText(ctx, info.line1, 20, 223, 258, 11, 9, '800');
        ctx.fillStyle = mergeCount > 0 ? THEME.goldTier : '#CBD5E1';
        drawFittedText(ctx, info.line2, 20, 241, 258, 10, 7.5, '600');

        drawButton(
          ctx,
          hitAreas.inlineQuickBuyBtn,
          !affordable ? '金币不足' : mergeCount > 0 ? '一键升阶' : '一键购买',
          {
            bg: !affordable ? THEME.ironPanel : mergeCount > 0 ? THEME.moltenTop : THEME.emeraldForgeTop,
            bgEnd: !affordable ? THEME.ironPanelDark : mergeCount > 0 ? THEME.moltenBot : THEME.emeraldForgeBot,
            border: !affordable
              ? 'rgba(148, 163, 184, 0.18)'
              : mergeCount > 0
              ? THEME.gold
              : 'rgba(78, 222, 163, 0.65)',
            textColor: affordable ? '#FFFFFF' : '#94A3B8',
            fontSize: 12,
            radius: 10,
            bevelHeight: 2.5,
            disabled: !affordable,
          }
        );
      } else if (isUnlockStage) {
        const unlockPulse = 0.5 + 0.5 * Math.sin(time * 6);
        drawObsidianPanel(ctx, 12, 217, w - 24, 44, 11, {
          fill: `rgba(15, 76, 58, ${0.38 + unlockPulse * 0.14})`,
          border: 'rgba(78, 222, 163, 0.58)',
        });
        ctx.fillStyle = '#DCFCE7';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        drawFittedText(
          ctx,
          '扩格阶段 · 点击高亮绿色 + 格扩建背包',
          22,
          239,
          248,
          12,
          10,
          '800'
        );
        fillRoundRect(ctx, w - 102, 225, 80, 28, 8, THEME.emeraldForgeTop, THEME.goldMuted, 1.2);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawFittedText(ctx, `剩余 ${game.pendingUnlocks} 格`, w - 62, 239, 72, 12, 10, '800');
      } else if (game.wave === 1 && game.grid.items.length <= 1) {
        // Spacious, clean Wave 1 onboarding hint
        drawObsidianPanel(ctx, 12, 216, w - 24, 46, 11, {
          fill: THEME.obsidianPanel,
          border: 'rgba(229, 184, 91, 0.2)',
        });
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = THEME.goldTier;
        drawFittedText(ctx, '点商店装备购买或拖入背包，两件相同可合成升阶', w / 2, 223, w - 40, 11.5, 9, '700');
        ctx.fillStyle = '#94A3B8';
        drawFittedText(ctx, '相邻摆放可触发连携增益，备战完毕点击下方开战', w / 2, 241, w - 40, 10.5, 9, '500');
      } else if (shopHasMergeable) {
        drawObsidianPanel(ctx, 12, 217, w - 24, 44, 11, {
          fill: 'rgba(42, 28, 12, 0.56)',
          border: 'rgba(229, 184, 91, 0.42)',
        });
        ctx.fillStyle = THEME.goldTier;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawFittedText(ctx, '✦ 商店有可合成升阶装备 · 点选后一键升阶或拖入', w / 2, 239, w - 40, 11, 9, '700');
      } else {
        drawObsidianPanel(ctx, 12, 217, w - 24, 44, 11, {
          fill: 'rgba(18, 22, 33, 0.72)',
          border: THEME.obsidianBorder,
        });
        ctx.fillStyle = '#94A3B8';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const synLabel = activeSynergy.links.length > 0 ? `已激活连携 ×${activeSynergy.links.length} · ` : '';
        drawFittedText(ctx, `${synLabel}点选查看或拖拽换位 · 拖至下方可出售`, w / 2, 239, w - 40, 11, 9, '600');
      }

      // 4. Full-Width Aligned 5x5 Backpack Stage (y: 263..544)
      // Seamless dark-leather & forged-metal recessed plinth with soft side shadow vignettes (no stiff empty pillars!)
      drawObsidianPanel(ctx, 12, GRID_Y - 5, w - 24, GRID_PIXEL_SIZE + 10, 16, {
        fill: 'rgba(13, 17, 26, 0.94)',
        surface: 'wood_tray',
        border: 'rgba(255, 255, 255, 0.06)',
      });
      // Soft recessed shadow vignette seamlessly blending the plinth flanks into the antique bronze frame
      ctx.save();
      const leftFlankGrad = ctx.createLinearGradient(13, 0, GRID_X - 6, 0);
      leftFlankGrad.addColorStop(0, 'rgba(6, 9, 15, 0.62)');
      leftFlankGrad.addColorStop(1, 'rgba(6, 9, 15, 0)');
      ctx.fillStyle = leftFlankGrad;
      ctx.fillRect(13, GRID_Y - 4, GRID_X - 19, GRID_PIXEL_SIZE + 8);

      const rightFlankX = GRID_X + GRID_PIXEL_SIZE + 6;
      const rightFlankGrad = ctx.createLinearGradient(rightFlankX, 0, w - 13, 0);
      rightFlankGrad.addColorStop(0, 'rgba(6, 9, 15, 0)');
      rightFlankGrad.addColorStop(1, 'rgba(6, 9, 15, 0.62)');
      ctx.fillStyle = rightFlankGrad;
      ctx.fillRect(rightFlankX, GRID_Y - 4, w - 13 - rightFlankX, GRID_PIXEL_SIZE + 8);

      // Subtle antique bronze side filigree accent diamond at mid-height
      ctx.fillStyle = 'rgba(197, 155, 73, 0.22)';
      for (const fx of [32, w - 32]) {
        const fy = GRID_Y + GRID_PIXEL_SIZE / 2;
        ctx.beginPath();
        ctx.moveTo(fx, fy - 7);
        ctx.lineTo(fx + 4, fy);
        ctx.lineTo(fx, fy + 7);
        ctx.lineTo(fx - 4, fy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Core Stage: Restrained Antique Bronze Inner Frame around the 5x5 Grid
      drawBronzeFrame(
        ctx,
        GRID_X - 6,
        GRID_Y - 5,
        GRID_PIXEL_SIZE + 12,
        GRID_PIXEL_SIZE + 10,
        14,
        {
          fill: 'rgba(10, 14, 23, 0.96)',
          border: isUnlockStage ? THEME.emeraldBright : THEME.bronzeFrame,
          borderDark: isUnlockStage ? THEME.emeraldForgeTop : THEME.bronzeFrameDark,
          lineWidth: isUnlockStage ? 1.9 : 1.6,
          clasps: true,
        }
      );

      const unlockableSet = new Set(
        isUnlockStage ? getUnlockableCells(game.grid).map((c) => `${c.row},${c.col}`) : []
      );

      for (let r = 0; r < GRID_SIZE; r += 1) {
        for (let c = 0; c < GRID_SIZE; c += 1) {
          const cx = GRID_X + c * CELL_SIZE;
          const cy = GRID_Y + r * CELL_SIZE;
          const unlocked = game.grid.unlocked[r][c];
          const canUnlock = unlockableSet.has(`${r},${c}`);

          if (unlocked) {
            drawStitchedLeatherCell(ctx, cx + 2, cy + 2, CELL_SIZE - 4, CELL_SIZE - 4, 8);
          } else if (canUnlock) {
            const pulse = 0.5 + 0.5 * Math.sin(time * 6.5);
            ctx.save();
            ctx.shadowColor = THEME.emerald;
            ctx.shadowBlur = 8 + pulse * 10;
            fillRoundRect(
              ctx,
              cx + 2,
              cy + 2,
              CELL_SIZE - 4,
              CELL_SIZE - 4,
              8,
              `rgba(15, 76, 58, ${0.45 + pulse * 0.22})`,
              `rgba(78, 222, 163, ${0.72 + pulse * 0.28})`,
              2.2
            );
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#ffffff';
            ctx.font = font(22, '800');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('+', cx + CELL_SIZE / 2, cy + CELL_SIZE / 2 + 1);
            ctx.restore();
          } else {
            // Ultra-low-contrast dark etched locked slot (ZERO bright yellow 🔒 emoji!)
            fillRoundRect(
              ctx,
              cx + 2,
              cy + 2,
              CELL_SIZE - 4,
              CELL_SIZE - 4,
              8,
              isUnlockStage ? 'rgba(8, 11, 18, 0.9)' : THEME.slotLocked,
              'rgba(148, 163, 184, 0.06)',
              1
            );
            // Subtle diagonal etched seal lines
            ctx.save();
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(cx + 10, cy + CELL_SIZE - 10);
            ctx.lineTo(cx + CELL_SIZE - 10, cy + 10);
            ctx.stroke();
            ctx.restore();
            drawVectorLock(ctx, cx + CELL_SIZE / 2, cy + CELL_SIZE / 2, 13, {
              stroke: isUnlockStage ? 'rgba(148, 163, 184, 0.1)' : 'rgba(148, 163, 184, 0.16)',
              lineWidth: 1.3,
            });
          }
        }
      }

      // Build synergy link item map & render glowing synergy beams UNDERNEATH placed item tiles (above cell base)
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

      // Subtle under-tile synergy conduit glow (never slashes across item artwork!)
      for (const link of activeSynergy.links) {
        const from = itemMap.get(link.fromId);
        const to = itemMap.get(link.toId);
        if (!from || !to) continue;
        const p1 = getItemCenter(from);
        const p2 = getItemCenter(to);
        const pulsed = linkPulseByItem.has(link.fromId) || linkPulseByItem.has(link.toId);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = link.color;
        ctx.globalAlpha = pulsed ? 0.85 : 0.42;
        ctx.lineWidth = pulsed ? 6.5 : 4.2;
        ctx.lineCap = 'round';
        ctx.shadowColor = link.color;
        ctx.shadowBlur = pulsed ? 14 : 7;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.restore();
      }

      // Draw placed items (dim the one currently being dragged; pulse mergeable targets)
      const combatStateById = new Map();
      if (game.phase === 'COMBAT' && game.combat) {
        for (const st of game.combat.itemStates) {
          combatStateById.set(st.instanceId, st);
        }
      }

      const buffedIds = new Set(activeSynergy.links.map((l) => l.toId));
      const activeMergeTargets = getActiveMergeTargetIds(game, drag, selectedInstanceId, selectedShopSlot);
      const mergePulse = 0.5 + 0.5 * Math.sin(time * 8);

      for (const item of game.grid.items) {
        const isDraggingThis =
          drag && drag.source === 'bag' && drag.moved && drag.instanceId === item.instanceId;
        const rect = getItemRect(item.row, item.col, item.itemId, item.rotated);
        const cst = combatStateById.get(item.instanceId);
        const synStats = activeSynergy.statsById.get(item.instanceId);
        const bounceLeft = tileBounceByItem.get(item.instanceId) || 0;
        const bounceScale = bounceLeft > 0 ? 1 + Math.sin((bounceLeft / 0.26) * Math.PI) * 0.12 : 1;

        ctx.save();
        if (bounceScale !== 1) {
          const tcx = rect.x + rect.w / 2;
          const tcy = rect.y + rect.h / 2;
          ctx.translate(tcx, tcy);
          ctx.scale(bounceScale, bounceScale);
          ctx.translate(-tcx, -tcy);
        }
        drawPlacedItemTile(ctx, rect, item.itemId, item.tier, {
          cdProgress: cst ? cst.cdProgress : 0,
          flashAlpha: Math.max(cst ? cst.flashTimer * 2.6 : 0, bounceLeft > 0 ? (bounceLeft / 0.26) * 0.9 : 0),
          selected: item.instanceId === selectedInstanceId,
          buffed: buffedIds.has(item.instanceId),
          synergyCount: synStats ? synStats.synergyCount : 0,
          mergeHighlight: activeMergeTargets.has(item.instanceId) ? mergePulse : 0,
          rotated: item.rotated,
          opacity: isDraggingThis ? 0.28 : 1,
          time,
        });
        ctx.restore();
      }

      // Refined seam-border rune nodes at shared cell edges (avoiding bottom item name row!)
      for (const link of activeSynergy.links) {
        const from = itemMap.get(link.fromId);
        const to = itemMap.get(link.toId);
        if (!from || !to) continue;
        const anchor = getSynergyLinkAnchor(from, to);
        const mx = anchor.x;
        const my = anchor.y;
        const pulsed = linkPulseByItem.has(link.fromId) || linkPulseByItem.has(link.toId);
        const r = pulsed ? 5.2 : 3.8;
        ctx.save();
        ctx.shadowColor = link.color;
        ctx.shadowBlur = pulsed ? 12 : 6;
        ctx.fillStyle = '#0B101C';
        ctx.strokeStyle = link.color;
        ctx.lineWidth = pulsed ? 1.8 : 1.3;
        ctx.beginPath();
        ctx.moveTo(mx, my - r);
        ctx.lineTo(mx + r, my);
        ctx.lineTo(mx, my + r);
        ctx.lineTo(mx - r, my);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.arc(mx, my, pulsed ? 1.8 : 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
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
          const starPulse = 0.72 + 0.28 * Math.sin(time * 7);
          const ignoreId = drag && drag.moved && drag.source === 'bag' ? drag.instanceId : null;
          for (const sc of starCells) {
            if (!game.grid.unlocked[sc.row][sc.col]) continue;
            const occupied = Boolean(getItemAtCell(game.grid, sc.row, sc.col, ignoreId));
            const marker = getSynergyStarMarkerPos(sc.row, sc.col, occupied);
            ctx.save();
            ctx.globalAlpha = starPulse;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(marker.x, marker.y, marker.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.font = font(occupied ? 9 : 12, '800');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('★', marker.x, marker.y + 0.5);
            ctx.restore();
          }
        }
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
          ctx.fillText('2合1 升阶！', targetRect.x + targetRect.w / 2, targetRect.y - 10);
        }
      }

      // 5. Bottom Dock: Shop / Recycle Zone / Combat Telemetry
      const hoveringRecycle = isHoveringRecycleZone(drag, hitAreas.recycleZone);
      if (drag && drag.source === 'bag' && drag.moved) {
        const refund = getItemSellPrice(drag.itemId, drag.tier);
        const dragDef = getItemDef(drag.itemId);
        const rz = hitAreas.recycleZone;
        ctx.save();
        if (hoveringRecycle) {
          ctx.shadowColor = '#ef4444';
          ctx.shadowBlur = 18;
        } else {
          ctx.setLineDash([8, 6]);
        }
        const rzGrad = ctx.createLinearGradient(rz.x, rz.y, rz.x, rz.y + rz.h);
        rzGrad.addColorStop(0, hoveringRecycle ? 'rgba(220, 38, 38, 0.56)' : 'rgba(127, 29, 29, 0.38)');
        rzGrad.addColorStop(1, hoveringRecycle ? 'rgba(153, 27, 27, 0.72)' : 'rgba(69, 10, 10, 0.52)');
        fillRoundRect(
          ctx,
          rz.x,
          rz.y,
          rz.w,
          rz.h,
          16,
          rzGrad,
          hoveringRecycle ? '#fde047' : 'rgba(248, 113, 113, 0.78)',
          hoveringRecycle ? 2.6 : 2
        );
        ctx.setLineDash([]);
        ctx.shadowBlur = 0;

        if (hoveringRecycle) {
          // Subtle glowing drop-well indicator in upper half; confirmation banner renders ABOVE drag ghost
          fillRoundRect(
            ctx,
            rz.x + 14,
            rz.y + 10,
            rz.w - 28,
            56,
            12,
            'rgba(69, 10, 10, 0.42)',
            'rgba(253, 224, 71, 0.46)',
            1.4
          );
        } else {
          ctx.fillStyle = '#fecaca';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          drawFittedText(
            ctx,
            `拖至此处半价回收「${dragDef.name}${'★'.repeat(drag.tier)}」`,
            w / 2,
            rz.y + 34,
            334,
            15,
            12,
            '800'
          );

          const pillY = rz.y + 58;
          fillRoundRect(
            ctx,
            w / 2 - 80,
            pillY,
            160,
            32,
            16,
            'rgba(15, 23, 42, 0.72)',
            'rgba(250, 204, 21, 0.65)',
            1.6
          );
          ctx.fillStyle = '#fde047';
          drawFittedText(ctx, `预计回收  +${refund}G`, w / 2, pillY + 16, 146, 15, 12, '800');

          ctx.fillStyle = '#cbd5e1';
          drawFittedText(ctx, '拖入此处立即出售 · 拖回网格换位或同阶 2合1 升阶', w / 2, rz.y + 114, 336, 11, 9, '500');
        }
        ctx.restore();
      } else if (game.phase === 'PREP') {
        // Obsidian wood-grain shop tray (aligned x: 12..378, NO bright yellow frame or rivets)
        drawObsidianPanel(ctx, 12, 540, w - 24, 150, 14, {
          fill: THEME.woodTray,
          surface: 'wood_tray',
          border: 'rgba(255, 255, 255, 0.06)',
        });

        for (let i = 0; i < game.shop.slots.length; i += 1) {
          const offer = game.shop.slots[i];
          const card = hitAreas.shopCards[i];
          if (!offer || offer.sold) {
            fillRoundRect(ctx, card.x, card.y, card.w, card.h, 12, 'rgba(11, 15, 24, 0.7)', 'rgba(255, 255, 255, 0.04)', 1);
            ctx.fillStyle = 'rgba(148, 163, 184, 0.42)';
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
          const isHighTierOffer = offer.tier >= 2;
          const canMerge = findMergeableBagItems(game.grid, offer.itemId, offer.tier).length > 0;
          ctx.save();
          if (!affordable) ctx.globalAlpha = 0.86;

          const cardBg = isSelectedShop
            ? 'rgba(22, 34, 56, 0.96)'
            : !affordable
            ? 'rgba(11, 15, 24, 0.94)'
            : isHighTierOffer
            ? '#1B1926'
            : '#141925';
          const cardBorder = isSelectedShop
            ? 'rgba(103, 232, 249, 0.78)'
            : canMerge
            ? 'rgba(229, 184, 91, 0.88)'
            : isHighTierOffer
            ? 'rgba(250, 204, 21, 0.72)'
            : isLocked
            ? 'rgba(103, 232, 249, 0.5)'
            : 'rgba(255, 255, 255, 0.08)';

          if ((canMerge || isHighTierOffer) && !isSelectedShop) {
            ctx.shadowColor = canMerge ? 'rgba(229, 184, 91, 0.55)' : 'rgba(250, 204, 21, 0.42)';
            ctx.shadowBlur = canMerge ? 6 + mergePulse * 7 : 6 + mergePulse * 4;
          }

          fillRoundRect(
            ctx,
            card.x,
            card.y,
            card.w,
            card.h,
            12,
            cardBg,
            cardBorder,
            isSelectedShop || canMerge || isHighTierOffer || isLocked ? 1.8 : 1
          );
          ctx.shadowBlur = 0;

          // Subtle top 1px warm inner highlight
          ctx.fillStyle = isHighTierOffer ? 'rgba(253, 224, 71, 0.16)' : 'rgba(255, 240, 210, 0.06)';
          ctx.fillRect(card.x + 8, card.y + 1, card.w - 16, 1);

          // Periodic diagonal metallic shimmer sweep on mergeable or high-tier (★★/★★★) shop cards
          if (canMerge || isHighTierOffer) {
            const cCycle = (time * 0.65 + i * 0.7) % 2.6;
            if (cCycle < 0.95) {
              const p = cCycle / 0.95;
              const sx = card.x - 30 + p * (card.w + 90);
              ctx.save();
              roundRectPath(ctx, card.x + 1, card.y + 1, card.w - 2, card.h - 2, 11);
              ctx.clip();
              ctx.globalCompositeOperation = 'lighter';
              const sheen = ctx.createLinearGradient(sx - 26, card.y, sx + 14, card.y + card.h);
              const tint = canMerge || isHighTierOffer ? '254, 240, 138' : '125, 211, 252';
              sheen.addColorStop(0, `rgba(${tint}, 0)`);
              sheen.addColorStop(0.5, `rgba(${tint}, 0.24)`);
              sheen.addColorStop(1, `rgba(${tint}, 0)`);
              ctx.fillStyle = sheen;
              ctx.fillRect(card.x + 1, card.y + 1, card.w - 2, card.h - 2);
              ctx.restore();
            }
          }

          // Top-left: Dot-matrix mini-grid shape icon (reflects shop pre-rotation when selected!)
          const previewRotated = isSelectedShop && selectedShopRotated && def.width !== def.height;
          const shapeDims = getItemDimensions(offer.itemId, previewRotated);
          drawShapeMiniGrid(ctx, card.x + 8, card.y + 8, shapeDims.width, shapeDims.height, 4.4, {
            gap: 1.6,
            fill: previewRotated
              ? '#7DD3FC'
              : affordable
              ? 'rgba(203, 213, 225, 0.76)'
              : 'rgba(100, 116, 139, 0.5)',
          });

          // Soft radial pedestal shadow + faint quality aura behind SVG icon (clean 4-layer spacing on 2★/3★ cards)
          const cardVisual = getShopCardVisualLayout(card, def, offer.tier, previewRotated);
          const { iconCx, iconCy, iconSize, plaqueRect } = cardVisual;
          const auraRadius = isHighTierOffer ? 28 : 34;
          const auraGrad = ctx.createRadialGradient(iconCx, iconCy, 4, iconCx, iconCy, auraRadius);
          auraGrad.addColorStop(
            0,
            canMerge
              ? 'rgba(229, 184, 91, 0.24)'
              : isHighTierOffer
              ? 'rgba(250, 204, 21, 0.22)'
              : 'rgba(148, 163, 184, 0.12)'
          );
          auraGrad.addColorStop(1, 'rgba(20, 25, 37, 0)');
          ctx.fillStyle = auraGrad;
          ctx.beginPath();
          ctx.arc(iconCx, iconCy, auraRadius, 0, Math.PI * 2);
          ctx.fill();

          const pedOffsetY = isHighTierOffer ? 15 : 19;
          const pedGrad = ctx.createRadialGradient(iconCx, iconCy + pedOffsetY, 2, iconCx, iconCy + pedOffsetY, 24);
          pedGrad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
          pedGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = pedGrad;
          ctx.beginPath();
          ctx.ellipse(iconCx, iconCy + pedOffsetY, 24, 7, 0, 0, Math.PI * 2);
          ctx.fill();

          drawItemIcon(ctx, offer.itemId, iconCx, iconCy, iconSize, {
            angle: previewRotated ? -Math.PI / 2 : 0,
          });

          // High-tier (★★ / ★★★) golden star plaque cleanly positioned between icon bottom and item name
          if (plaqueRect) {
            const stars = '★'.repeat(offer.tier);
            fillRoundRect(
              ctx,
              plaqueRect.x,
              plaqueRect.y,
              plaqueRect.w,
              plaqueRect.h,
              6.5,
              'rgba(120, 53, 15, 0.94)',
              'rgba(253, 224, 71, 0.85)',
              1
            );
            ctx.fillStyle = '#FEF08A';
            ctx.font = font(9, '800');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(stars, iconCx, plaqueRect.y + plaqueRect.h / 2 + 0.5);
          }

          // Non-exclusive status badges: Mergeable + Locked vector padlock BOTH render cleanly when both apply!
          const badges = getShopCardBadges(card, { canMerge, isLocked });
          if (badges.showMergeBadge && badges.mergeRect) {
            const mr = badges.mergeRect;
            fillRoundRect(ctx, mr.x, mr.y, mr.w, mr.h, 5, 'rgba(180, 83, 9, 0.92)', 'rgba(253, 230, 138, 0.78)', 1);
            ctx.fillStyle = '#FEF9C3';
            ctx.font = font(9, '800');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('可升阶', mr.x + mr.w / 2, mr.y + mr.h / 2 + 0.5);
          }
          if (badges.showLockBadge && badges.lockRect) {
            const lr = badges.lockRect;
            fillRoundRect(ctx, lr.x, lr.y, lr.w, lr.h, 5, 'rgba(14, 79, 110, 0.72)', 'rgba(125, 211, 252, 0.72)', 1);
            drawVectorLock(ctx, lr.x + lr.w / 2, lr.y + lr.h / 2, 9, { stroke: '#BAE6FD', lineWidth: 1.25 });
          }

          // Top-right: Refined Gold Coin + XG capsule (NO ¥!)
          const priceW = offer.cost >= 10 ? 40 : 36;
          const priceX = card.x + card.w - priceW - 6;
          fillRoundRect(
            ctx,
            priceX,
            card.y + 6,
            priceW,
            16,
            8,
            affordable ? 'rgba(229, 184, 91, 0.14)' : 'rgba(185, 28, 28, 0.34)',
            affordable ? 'rgba(229, 184, 91, 0.42)' : 'rgba(248, 113, 113, 0.58)',
            1
          );
          drawVectorCoin(ctx, priceX + 9, card.y + 14, 9);
          ctx.fillStyle = affordable ? THEME.goldTier : '#FECACA';
          ctx.font = font(10, '800');
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${offer.cost}G`, priceX + 16, card.y + 14.5);

          ctx.fillStyle = affordable ? '#F8FAFC' : '#CBD5E1';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          drawFittedText(ctx, def.name, card.x + card.w / 2, card.y + 86, card.w - 12, 13, 10, '800');

          if (!affordable) {
            fillRoundRect(ctx, card.x + 22, card.y + 105, card.w - 44, 18, 6, 'rgba(127, 29, 29, 0.58)', 'rgba(248, 113, 113, 0.48)', 1);
            ctx.fillStyle = '#FECACA';
            ctx.font = font(10, '700');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('金币不足', card.x + card.w / 2, card.y + 114);
          } else if (isSelectedShop) {
            fillRoundRect(
              ctx,
              card.x + 12,
              card.y + 105,
              card.w - 24,
              20,
              6,
              canMerge ? 'rgba(180, 83, 9, 0.44)' : 'rgba(14, 79, 110, 0.48)',
              canMerge ? 'rgba(253, 230, 138, 0.7)' : 'rgba(125, 211, 252, 0.65)',
              1
            );
            ctx.fillStyle = canMerge ? '#FEF3C7' : '#E0F2FE';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            drawFittedText(ctx, canMerge ? '再点升阶 / 拖入' : '再点购买 / 拖入', card.x + card.w / 2, card.y + 115, card.w - 30, 10, 8, '700');
          } else {
            ctx.fillStyle = '#94A3B8';
            ctx.font = font(10, '500');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            drawWrappedText(ctx, getItemShortDesc(offer.itemId, offer.tier), card.x + card.w / 2, card.y + 104, card.w - 12, 13, 2);
          }

          ctx.restore();
        }

        // Low-profile dark forged-iron secondary buttons (never compete with primary CTA)
        drawButton(ctx, hitAreas.refreshBtn, `刷新 ${REFRESH_COST}G`, {
          bg: THEME.ironPanel,
          bgEnd: THEME.ironPanelDark,
          border: game.gold >= REFRESH_COST ? 'rgba(197, 155, 73, 0.36)' : 'rgba(148, 163, 184, 0.14)',
          textColor: game.gold >= REFRESH_COST ? '#E2E8F0' : '#94A3B8',
          fontSize: 13,
          radius: 10,
          bevelColor: THEME.ironBevel,
          bevelHeight: 3,
          disabled: game.gold < REFRESH_COST,
        });
        drawButton(ctx, hitAreas.lockBtn, game.shop.locked ? '已锁定商店' : '锁定商店', {
          bg: game.shop.locked ? '#0E4F6E' : THEME.ironPanel,
          bgEnd: game.shop.locked ? '#082F49' : THEME.ironPanelDark,
          border: game.shop.locked ? 'rgba(125, 211, 252, 0.52)' : 'rgba(148, 163, 184, 0.2)',
          textColor: game.shop.locked ? '#E0F2FE' : '#CBD5E1',
          fontSize: 13,
          radius: 10,
          bevelColor: THEME.ironBevel,
          bevelHeight: 3,
        });
        const rotateEnabled = canRotateCurrentTarget();
        drawButton(ctx, hitAreas.rotateBtn, '↻ 旋转', {
          bg: rotateEnabled ? '#0E4F6E' : THEME.ironPanel,
          bgEnd: rotateEnabled ? '#082F49' : THEME.ironPanelDark,
          border: rotateEnabled ? 'rgba(125, 211, 252, 0.58)' : 'rgba(148, 163, 184, 0.14)',
          textColor: rotateEnabled ? '#E0F2FE' : '#64748B',
          fontSize: 13,
          radius: 10,
          bevelColor: THEME.ironBevel,
          bevelHeight: 3,
          disabled: !rotateEnabled,
        });

        // Primary CTA: Forged Deep Emerald & Antique Gold Button (inner hairline frame + crossed swords + shimmer sweep)
        drawButton(ctx, hitAreas.battleBtn, `开始第 ${game.wave} 波战斗`, {
          bg: THEME.emeraldForgeTop,
          bgEnd: THEME.emeraldForgeBot,
          border: isUnlockStage ? 'rgba(78, 222, 163, 0.45)' : THEME.goldMuted,
          innerBorder: isUnlockStage ? 'rgba(78, 222, 163, 0.22)' : 'rgba(229, 184, 91, 0.34)',
          textColor: '#FFFFFF',
          fontSize: isUnlockStage ? 15 : 17,
          radius: 14,
          bevelColor: THEME.emeraldForgeBevel,
          bevelHeight: 3.5,
          topHighlight: 'rgba(229, 184, 91, 0.48)',
          shimmerTime: isUnlockStage ? null : time,
          leftIcon: 'crossed_swords',
          subLabel: isUnlockStage ? `提示：还有 ${game.pendingUnlocks} 格可免费扩建` : null,
          glow: isUnlockStage ? null : 'rgba(15, 76, 58, 0.55)',
        });
      } else if (game.phase === 'COMBAT' && game.combat) {
        const st = game.combat.stats || {};
        const dps = game.combat.elapsed > 0.2 ? (game.combat.totalDamageDealt / game.combat.elapsed).toFixed(1) : '0.0';

        // De-dashboarded Obsidian Combat Telemetry Strip (4 symmetrical hairline columns + Relic Emblem Row)
        drawObsidianPanel(ctx, 12, 548, w - 24, 248, 16, {
          fill: 'rgba(14, 18, 28, 0.94)',
          border: 'rgba(255, 255, 255, 0.07)',
        });

        // Header row
        ctx.fillStyle = '#94A3B8';
        ctx.font = font(11, '700');
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('实时战况', 26, 570);

        fillRoundRect(ctx, w - 104, 559, 78, 22, 11, 'rgba(229, 184, 91, 0.12)', 'rgba(229, 184, 91, 0.3)', 1);
        ctx.fillStyle = THEME.goldTier;
        ctx.font = font(10, '700');
        ctx.textAlign = 'center';
        ctx.fillText(`连携 ×${game.combat.links.length}`, w - 65, 570.5);

        // Top hairline divider
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.fillRect(24, 588, w - 48, 1);

        // 4 Symmetrical Metric Columns (no clunky blue-gray boxes!)
        const cols = [
          {
            label: '总伤 / 秒伤',
            primary: `${game.combat.totalDamageDealt}`,
            sub: `${dps}/s`,
            color: '#F8FAFC',
          },
          {
            label: '暴击 / 赏金',
            primary: `${st.critCount || 0} 次`,
            sub: `+${game.combat.goldStolen}G`,
            color: THEME.goldTier,
          },
          {
            label: '护盾 / 承伤',
            primary: `护盾 ${st.shieldGained || 0}`,
            sub: `承伤 ${st.damageTaken || 0}`,
            color: '#7DD3FC',
          },
          {
            label: '毒素 / 反伤',
            primary: `毒伤 ${st.poisonDamage || 0}`,
            sub: `反伤 ${(st.thornsDamage || 0) + (st.counterDamage || 0)}`,
            color: '#C4B5FD',
          },
        ];
        const colW = (w - 48) / 4;
        cols.forEach((col, idx) => {
          const cx = 24 + idx * colW + colW / 2;
          if (idx > 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
            ctx.fillRect(24 + idx * colW, 600, 1, 66);
          }
          ctx.fillStyle = '#64748B';
          ctx.font = font(10, '600');
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(col.label, cx, 602);

          ctx.fillStyle = col.color;
          drawFittedText(ctx, col.primary, cx, 622, colW - 10, 16, 11, '800');

          ctx.fillStyle = '#94A3B8';
          drawFittedText(ctx, col.sub, cx, 646, colW - 10, 11, 9, '600');
        });

        // Middle hairline divider
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.fillRect(24, 680, w - 48, 1);

        // Relic Emblem Showcase Row
        ctx.fillStyle = '#64748B';
        ctx.font = font(10, '700');
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('已激活遗物', 26, 694);

        if (game.ownedRelics.length === 0) {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
          ctx.font = font(11, '500');
          ctx.textAlign = 'center';
          ctx.fillText('通关第 3 / 6 / 9 波后解锁永久遗物', w / 2, 732);
        } else {
          const shown = game.ownedRelics.slice(0, 4);
          const itemW = Math.min(110, (w - 52) / shown.length);
          const startX = (w - itemW * shown.length) / 2;
          shown.forEach((relic, i) => {
            const rx = startX + i * itemW + itemW / 2;
            drawRelicEmblem(ctx, relic, rx, 736, 18);
            ctx.fillStyle = '#CBD5E1';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            drawFittedText(ctx, relic.name, rx, 760, itemW - 8, 10, 8, '600');
          });
        }
      }

      // VFX layers (rings, weapon projectile beams, hex shield waves, tapered crescent slashes, starbursts, particles)
      for (const ring of rings) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, ring.life / ring.maxLife);
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Glowing meteor / sword-qi energy beams from triggered bag items to arena enemies
      for (const proj of projectiles) {
        const p = 1 - Math.max(0, proj.life / proj.maxLife);
        const fade = Math.max(0, proj.life / proj.maxLife);
        const headT = Math.min(1, p * 1.45);
        const tailT = Math.max(0, headT - 0.55);
        const hx = proj.x1 + (proj.x2 - proj.x1) * headT;
        const hy = proj.y1 + (proj.y2 - proj.y1) * headT;
        const tx = proj.x1 + (proj.x2 - proj.x1) * tailT;
        const ty = proj.y1 + (proj.y2 - proj.y1) * tailT;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = fade;
        const beamGrad = ctx.createLinearGradient(tx, ty, hx, hy);
        beamGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        beamGrad.addColorStop(0.65, proj.color);
        beamGrad.addColorStop(1, '#FFFFFF');
        ctx.strokeStyle = beamGrad;
        ctx.lineCap = 'round';
        ctx.lineWidth = proj.isCrit ? 5.5 : 3.5;
        ctx.shadowColor = proj.color;
        ctx.shadowBlur = proj.isCrit ? 14 : 8;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        // Luminous meteor head orb
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(hx, hy, proj.isCrit ? 4.2 : 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Ice-cyan hexagonal energy shield waves in front of Hero
      for (const sw of shieldWaves) {
        const progress = 1 - Math.max(0, sw.life / sw.maxLife);
        drawHexShieldWave(ctx, sw.x, sw.y, sw.radius, progress, {
          alpha: Math.min(1, (sw.life / sw.maxLife) * 1.3),
        });
      }

      // Tapered razor crescent sword-qi slashes (Additive Glow)
      for (const slash of slashes) {
        const progress = 1 - Math.max(0, slash.life / slash.maxLife);
        drawCrescentSlash(ctx, slash.x, slash.y, slash.radius || 42, slash.angle, progress, {
          outerColor: slash.outerColor || '#F97316',
          midColor: slash.midColor || '#FACC15',
          thickness: slash.thickness || 13,
          flip: slash.flip || 1,
          alpha: Math.min(1, (slash.life / slash.maxLife) * 1.4),
        });
      }

      // Impact & 2-in-1 Merge radial starbursts
      for (const sb of starbursts) {
        const progress = 1 - Math.max(0, sb.life / sb.maxLife);
        drawImpactStarburst(ctx, sb.x, sb.y, sb.radius, progress, {
          outerColor: sb.outerColor,
          midColor: sb.midColor,
          spikes: sb.spikes || 10,
          speedLines: sb.speedLines || 8,
          alpha: Math.min(1, (sb.life / sb.maxLife) * 1.35),
        });
      }

      for (const p of particles) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, (p.life / p.maxLife) * (p.kind === 'mist' ? 0.65 : 1));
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
          { rotated: Boolean(snapBack.rotated), opacity: 0.78 * (1 - progress * 0.35) }
        );
      }

      // Floating drag ghost rendered above everything except modals (scales to 0.86x & 0.78 alpha when hovering recycle)
      if (drag && drag.moved) {
        const { width, height } = getItemDimensions(drag.itemId, drag.rotated);
        const ghostScale = hoveringRecycle ? 0.86 : 1;
        const ghostW = width * CELL_SIZE * ghostScale;
        const ghostH = height * CELL_SIZE * ghostScale;
        const ghostRect = computeDragGhostRect(
          drag,
          ghostW,
          ghostH,
          hoveringRecycle,
          hitAreas.recycleZone
        );
        drawPlacedItemTile(
          ctx,
          ghostRect,
          drag.itemId,
          drag.tier,
          {
            selected: !hoveringRecycle,
            recycleHover: hoveringRecycle,
            rotated: drag.rotated,
            opacity: hoveringRecycle ? 0.78 : 0.94,
            ghostTag: null,
            time,
          }
        );

        // Render recycle confirmation banner strictly below the clamped drag ghost so neither obscures the other
        if (hoveringRecycle && drag.source === 'bag') {
          const refund = getItemSellPrice(drag.itemId, drag.tier);
          const dragDef = getItemDef(drag.itemId);
          const banner = getRecycleHoverBannerRect(hitAreas.recycleZone);
          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
          ctx.shadowBlur = 12;
          fillRoundRect(
            ctx,
            banner.x,
            banner.y,
            banner.w,
            banner.h,
            12,
            'rgba(48, 8, 12, 0.92)',
            'rgba(253, 224, 71, 0.86)',
            1.8
          );
          ctx.shadowBlur = 0;

          ctx.fillStyle = '#fef08a';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          drawFittedText(
            ctx,
            drag.tier >= 2
              ? `松手进入出售确认「${dragDef.name}${'★'.repeat(drag.tier)}」`
              : `松手立即回收「${dragDef.name}${'★'.repeat(drag.tier)}」`,
            w / 2,
            banner.y + 16,
            banner.w - 20,
            14,
            11.5,
            '800'
          );

          fillRoundRect(
            ctx,
            w / 2 - 76,
            banner.y + 29,
            152,
            22,
            11,
            'rgba(234, 179, 8, 0.28)',
            '#fde047',
            1.3
          );
          ctx.fillStyle = '#fde047';
          drawFittedText(ctx, `预计回收  +${refund}G`, w / 2, banner.y + 40, 140, 12.5, 10.5, '800');
          ctx.restore();
        }
      }

      // Combat floating numbers (clamped strictly inside horizontal canvas margins)
      for (const f of floats) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, f.life * 1.3);
        ctx.font = font(f.size, '800');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const halfW = ctx.measureText(f.text).width / 2;
        const drawX = Math.max(12 + halfW, Math.min(w - 12 - halfW, f.x));
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.lineWidth = 3;
        ctx.strokeText(f.text, drawX, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, drawX, f.y);
        ctx.restore();
      }

      // Cinematic screen-edge impact flash on crit / heavy hit
      if (screenFlash.alpha > 0) {
        drawScreenEdgeFlash(ctx, w, h, Math.min(0.85, screenFlash.alpha), {
          edgeColor: screenFlash.isCrit ? 'rgba(249, 115, 22, 1)' : 'rgba(220, 38, 38, 1)',
          midColor: screenFlash.isCrit ? 'rgba(250, 204, 21, 1)' : 'rgba(239, 68, 68, 1)',
          vignetteDark: screenFlash.isCrit ? 0.32 : 0.25,
          borderWidth: 12,
        });
      }

      // Full-bar opaque Toast banner aligned 1:1 with mid info bar (y: 216..262 — zero ghosting, strictly clear of grid & shop!)
      if (toastDisplay.active) {
        const tr = hitAreas.toastRect || { x: 12, y: 216, w: w - 24, h: 46 };
        ctx.save();
        ctx.globalAlpha = toastDisplay.alpha;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.76)';
        ctx.shadowBlur = 12;
        fillRoundRect(ctx, tr.x, tr.y, tr.w, tr.h, 11, '#0B101D', toast.color, 1.5);
        ctx.shadowBlur = 0;
        // Subtle semantic top hairline accent
        ctx.fillStyle = toast.color;
        ctx.globalAlpha = toastDisplay.alpha * 0.14;
        fillRoundRect(ctx, tr.x + 1.5, tr.y + 1.5, tr.w - 3, tr.h - 3, 9.5, toast.color);
        ctx.globalAlpha = toastDisplay.alpha;
        ctx.fillStyle = toast.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawFittedText(ctx, toast.text, tr.x + tr.w / 2, tr.y + tr.h / 2 + 0.5, tr.w - 24, 12.5, 9.5, '800');
        ctx.restore();
      }

      // 6. Modals: RELIC (3-choice) / VICTORY / DEFEAT (Antique Bronze Main Frames + Obsidian Relic Cards)
      if (game.phase === 'RELIC') {
        ctx.fillStyle = 'rgba(4, 7, 14, 0.92)';
        ctx.fillRect(0, 0, w, h);

        drawBronzeFrame(ctx, 36, 128, w - 72, 82, 16, {
          fill: 'rgba(16, 20, 30, 0.97)',
          border: THEME.bronzeFrame,
          borderDark: THEME.bronzeFrameDark,
          lineWidth: 1.6,
          clasps: true,
        });
        ctx.fillStyle = THEME.goldTier;
        ctx.font = font(20, '800');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('战利品遗物 · 三选一', w / 2, 144);

        ctx.fillStyle = '#94A3B8';
        ctx.font = font(12, '600');
        ctx.fillText(`第 ${game.wave - 1} 波通关奖励 · 选择 1 项永久增益`, w / 2, 178);

        game.relicChoices.forEach((relic, i) => {
          const card = hitAreas.relicCards[i];
          drawObsidianPanel(ctx, card.x, card.y, card.w, card.h, 16, {
            fill: 'rgba(20, 25, 37, 0.96)',
            border: 'rgba(255, 255, 255, 0.08)',
          });

          // Left vertical color ribbon
          fillRoundRect(ctx, card.x + 2, card.y + 12, 4, card.h - 24, 2, relic.color);

          // High-res SVG Relic Emblem Medallion on the left
          const ex = card.x + 38;
          const ey = card.y + card.h / 2;
          drawRelicEmblem(ctx, relic, ex, ey, 22);

          // Name + build archetype tag pill
          ctx.fillStyle = '#F8FAFC';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          drawFittedText(ctx, relic.name, card.x + 72, card.y + 16, 128, 16, 13, '800');

          if (relic.tag) {
            fillRoundRect(ctx, card.x + 72, card.y + 38, 66, 18, 6, 'rgba(13, 17, 26, 0.88)', relic.color, 1);
            ctx.fillStyle = relic.color;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            drawFittedText(ctx, relic.tag, card.x + 105, card.y + 47, 58, 9, 8, '700');
          }

          // Description with generous breathing room
          ctx.fillStyle = '#CBD5E1';
          ctx.font = font(12, '500');
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          drawWrappedText(ctx, relic.desc, card.x + 72, card.y + 62, card.w - 86, 18, 2);

          // Action pill top-right
          fillRoundRect(ctx, card.x + card.w - 76, card.y + 14, 62, 28, 9, 'rgba(29, 35, 48, 0.92)', relic.color, 1.2);
          ctx.fillStyle = '#ffffff';
          ctx.font = font(12, '700');
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('选择 ▸', card.x + card.w - 45, card.y + 28);
        });
      }

      if (game.phase === 'VICTORY' || game.phase === 'DEFEAT') {
        ctx.fillStyle = 'rgba(4, 7, 14, 0.92)';
        ctx.fillRect(0, 0, w, h);

        const won = game.phase === 'VICTORY';
        const accent = won ? THEME.emeraldBright : '#F87171';
        const profile = cachedProfile || { bestWave: game.wave };

        drawBronzeFrame(ctx, 26, 196, w - 52, 446, 20, {
          fill: 'rgba(14, 18, 28, 0.98)',
          border: won ? THEME.bronzeFrame : 'rgba(248, 113, 113, 0.45)',
          borderDark: THEME.bronzeFrameDark,
          lineWidth: 1.8,
          clasps: true,
        });

        // Top vector emblem badge (NO emoji!)
        ctx.save();
        ctx.fillStyle = won ? 'rgba(15, 76, 58, 0.45)' : 'rgba(127, 29, 29, 0.45)';
        ctx.strokeStyle = won ? THEME.goldMuted : accent;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(w / 2, 236, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (won) {
          drawVectorCrown(ctx, w / 2, 237, 22, THEME.gold);
        } else {
          drawVectorCrossedSwords(ctx, w / 2, 236, 20, accent);
        }
        ctx.restore();

        ctx.fillStyle = accent;
        ctx.font = font(26, '800');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(won ? '通关胜利！' : '挑战失败', w / 2, 266);

        ctx.fillStyle = '#CBD5E1';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        drawFittedText(
          ctx,
          won ? '成功击败第 10 波关底 Boss · 猩红魔龙' : `止步于第 ${game.wave} 波`,
          w / 2,
          300,
          w - 84,
          13,
          11,
          '600'
        );

        // Structured 2x2 obsidian stat cards
        const totalGoldEarned = game.runStats?.totalGoldEarned ?? game.gold;
        const endStats = [
          { label: '历史最高纪录', value: `第 ${Math.max(profile.bestWave, game.wave)} 波`, color: THEME.goldTier },
          { label: '装备 / 遗物', value: `${game.grid.items.length} 件 · ${game.ownedRelics.length} 项`, color: '#7DD3FC' },
          { label: '本局累计输出', value: `${game.runStats?.totalDamage || 0}`, color: '#F8FAFC' },
          {
            label: '暴击 / 升阶 / 累计金币',
            value: `${game.runStats?.totalCrits || 0} 暴击 · ${game.runStats?.totalMerges || 0} 升阶 · ${totalGoldEarned}G`,
            color: '#C4B5FD',
          },
        ];
        endStats.forEach((st, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const sx = 42 + col * 156;
          const sy = 334 + row * 72;
          drawObsidianPanel(ctx, sx, sy, 148, 60, 12, {
            fill: 'rgba(20, 25, 37, 0.88)',
            border: 'rgba(255, 255, 255, 0.06)',
          });
          ctx.fillStyle = '#94A3B8';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          drawFittedText(ctx, st.label, sx + 74, sy + 11, 134, 10, 9, '600');
          ctx.fillStyle = st.color;
          ctx.textBaseline = 'top';
          drawFittedText(ctx, st.value, sx + 74, sy + 31, 134, 14, 10, '800');
        });

        // Clear primary vs secondary forged CTA hierarchy
        drawButton(ctx, hitAreas.restartBtn, '再来一局', {
          bg: THEME.emeraldForgeTop,
          bgEnd: THEME.emeraldForgeBot,
          border: THEME.goldMuted,
          fontSize: 17,
          radius: 14,
          bevelColor: THEME.emeraldForgeBevel,
          bevelHeight: 3.5,
          topHighlight: 'rgba(229, 184, 91, 0.42)',
          glow: 'rgba(15, 76, 58, 0.45)',
        });
        drawButton(ctx, hitAreas.endFeedBtn, '返回首页试玩', {
          bg: THEME.ironPanel,
          bgEnd: THEME.ironPanelDark,
          border: 'rgba(148, 163, 184, 0.22)',
          textColor: '#E2E8F0',
          fontSize: 14,
          radius: 12,
          bevelColor: THEME.ironBevel,
          bevelHeight: 3,
        });
      }

      ctx.restore();
    },
  };
}
