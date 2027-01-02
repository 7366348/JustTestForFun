import {
  createGrid,
  canUnlockCell,
  canPlaceItem,
  findMergeableBagItems,
  getItemAtCell,
  getLockedCount,
  unlockCell,
  placeItem,
  moveItem,
  removeItem,
  rotateItem,
} from './grid.js';
import { getItemDef, getItemDimensions, getItemSellPrice, MAX_TIER } from './items.js';
import { computeSynergies } from './synergy.js';
import { createShop, rollShopSlots, markOfferSold, toggleShopLock, REFRESH_COST } from './shop.js';
import { createRelicMods, rollRelicChoices } from './relics.js';
import { TOTAL_WAVES, getWaveGoldReward, isRelicWave, getWaveDefinition } from './waves.js';
import { createCombatState, stepCombat } from './combat.js';

export const INITIAL_HP = 60;
export const INITIAL_GOLD = 10;
export const UNLOCKS_PER_WAVE = 2;
export const BASE_WAVE_HEAL = 14;

function getOwnedUpgradeableItemIds(grid) {
  if (!grid || !Array.isArray(grid.items)) return [];
  return grid.items
    .filter((item) => item.tier < MAX_TIER)
    .map((item) => item.itemId);
}

export function createGameState(rng = Math.random) {
  const grid = createGrid();
  // Give 1 starter Short Sword in center so player has an immediate anchor & synergy target
  placeItem(grid, { itemId: 'short_sword', tier: 1, row: 2, col: 2, rotated: false });

  const shop = createShop(1, rng);
  const relicMods = createRelicMods();

  return {
    phase: 'PREP', // 'PREP' | 'COMBAT' | 'RELIC' | 'VICTORY' | 'DEFEAT'
    wave: 1,
    totalWaves: TOTAL_WAVES,
    hp: INITIAL_HP,
    maxHp: INITIAL_HP,
    gold: INITIAL_GOLD,
    pendingUnlocks: 0,
    grid,
    shop,
    relicMods,
    ownedRelics: [],
    relicChoices: [],
    combat: null,
    battleSpeed: 1,
    rng,
    lastWaveSummary: null,
    runStats: {
      totalDamage: 0,
      totalCrits: 0,
      totalMerges: 0,
      totalGoldEarned: 0,
    },
  };
}

export function getPreviewWave(state) {
  return getWaveDefinition(state.wave);
}

export function unlockGridCell(state, row, col) {
  if (state.phase !== 'PREP' || state.pendingUnlocks <= 0) {
    return { ok: false, reason: 'no_unlocks' };
  }
  if (!canUnlockCell(state.grid, row, col)) {
    return { ok: false, reason: 'invalid_cell' };
  }
  unlockCell(state.grid, row, col);
  state.pendingUnlocks = Math.max(0, Math.min(state.pendingUnlocks - 1, getLockedCount(state.grid)));
  return { ok: true, remaining: state.pendingUnlocks };
}

export function refreshShop(state) {
  if (state.phase !== 'PREP') return { ok: false, reason: 'wrong_phase' };
  if (state.gold < REFRESH_COST) return { ok: false, reason: 'insufficient_gold' };
  state.gold -= REFRESH_COST;
  rollShopSlots(state.shop, state.wave, state.rng, true, {
    ownedItemIds: getOwnedUpgradeableItemIds(state.grid),
  });
  return { ok: true };
}

export function toggleLockShop(state) {
  if (state.phase !== 'PREP') return false;
  return toggleShopLock(state.shop);
}

export function buyAndPlaceShopItem(state, slotIndex, row, col, rotated = false) {
  if (state.phase !== 'PREP') return { ok: false, reason: 'wrong_phase' };
  const offer = state.shop.slots[slotIndex];
  if (!offer || offer.sold) return { ok: false, reason: 'not_available' };
  if (state.gold < offer.cost) return { ok: false, reason: 'insufficient_gold' };

  const res = placeItem(state.grid, {
    itemId: offer.itemId,
    tier: offer.tier,
    row,
    col,
    rotated,
    allowMerge: true,
  });
  if (!res.ok) return res;

  state.gold -= offer.cost;
  markOfferSold(state.shop, slotIndex);
  if (res.merged && state.runStats) {
    state.runStats.totalMerges += 1;
  }
  return { ok: true, merged: res.merged, item: res.item };
}

export function findBestPlacementForItem(grid, relicMods, itemId, tier = 1) {
  const def = getItemDef(itemId);
  const orientations = def.width === def.height ? [false] : [false, true];
  let best = null;

  for (const rotated of orientations) {
    for (let r = 0; r < grid.size; r += 1) {
      for (let c = 0; c < grid.size; c += 1) {
        if (!canPlaceItem(grid, itemId, r, c, rotated).ok) continue;
        const syn = computeSynergies(grid, relicMods, {
          instanceId: -1,
          itemId,
          tier,
          row: r,
          col: c,
          rotated,
        });
        const centerDist = Math.abs(r - 2) + Math.abs(c - 2);
        const score = syn.links.length * 100 - centerDist * 4 - (rotated ? 1 : 0);
        if (!best || score > best.score) {
          best = { row: r, col: c, rotated, synergyLinks: syn.links.length, score };
        }
      }
    }
  }
  return best;
}

export function quickBuyShopItem(state, slotIndex) {
  if (state.phase !== 'PREP') return { ok: false, reason: 'wrong_phase' };
  const offer = state.shop.slots[slotIndex];
  if (!offer || offer.sold) return { ok: false, reason: 'not_available' };
  if (state.gold < offer.cost) return { ok: false, reason: 'insufficient_gold' };

  // Priority 1: instant 2-in-1 merge with an existing matching bag item (works even when bag is full!)
  const mergeables = findMergeableBagItems(state.grid, offer.itemId, offer.tier);
  if (mergeables.length > 0) {
    const target = mergeables[0];
    return buyAndPlaceShopItem(state, slotIndex, target.row, target.col, target.rotated);
  }

  // Priority 2: best empty slot maximizing active synergy links
  const best = findBestPlacementForItem(state.grid, state.relicMods, offer.itemId, offer.tier);
  if (!best) {
    return { ok: false, reason: 'no_space' };
  }
  return buyAndPlaceShopItem(state, slotIndex, best.row, best.col, best.rotated);
}

export function tryBuyShopItemAtCell(state, slotIndex, row, col, preferredRotated = false) {
  if (state.phase !== 'PREP') return { ok: false, reason: 'wrong_phase' };
  const offer = state.shop.slots[slotIndex];
  if (!offer || offer.sold) return { ok: false, reason: 'not_available' };
  if (state.gold < offer.cost) return { ok: false, reason: 'insufficient_gold' };

  // Direct tap on a mergeable bag item -> instant 2-in-1 merge
  const existing = getItemAtCell(state.grid, row, col);
  if (existing) {
    if (existing.itemId === offer.itemId && existing.tier === offer.tier && existing.tier < MAX_TIER) {
      return buyAndPlaceShopItem(state, slotIndex, existing.row, existing.col, existing.rotated);
    }
    return { ok: false, reason: 'occupied' };
  }

  // Try placing at tapped empty cell (preferred orientation first, then auto-rotated fallback, plus anchor shifts covering (row, col))
  const def = getItemDef(offer.itemId);
  const pref = Boolean(preferredRotated) && def.width !== def.height;
  const orientations = def.width === def.height ? [false] : [pref, !pref];
  for (const rotated of orientations) {
    const { width, height } = getItemDimensions(offer.itemId, rotated);
    for (let dr = 0; dr < height; dr += 1) {
      for (let dc = 0; dc < width; dc += 1) {
        const anchorRow = row - dr;
        const anchorCol = col - dc;
        if (canPlaceItem(state.grid, offer.itemId, anchorRow, anchorCol, rotated).ok) {
          return buyAndPlaceShopItem(state, slotIndex, anchorRow, anchorCol, rotated);
        }
      }
    }
  }
  return { ok: false, reason: 'no_space' };
}

export function moveBagItem(state, instanceId, row, col, rotated = null) {
  if (state.phase !== 'PREP') return { ok: false, reason: 'wrong_phase' };
  const res = moveItem(state.grid, instanceId, row, col, rotated);
  if (res.ok && res.merged && state.runStats) {
    state.runStats.totalMerges += 1;
  }
  return res;
}

export function rotateBagItem(state, instanceId) {
  if (state.phase !== 'PREP') return { ok: false, reason: 'wrong_phase' };
  return rotateItem(state.grid, instanceId);
}

export function sellBagItem(state, instanceId) {
  if (state.phase !== 'PREP') return { ok: false, reason: 'wrong_phase' };
  const removed = removeItem(state.grid, instanceId);
  if (!removed) return { ok: false, reason: 'not_found' };
  const refund = getItemSellPrice(removed.itemId, removed.tier);
  state.gold += refund;
  return { ok: true, refund, item: removed };
}

export function startWaveCombat(state) {
  if (state.phase !== 'PREP') return { ok: false, reason: 'wrong_phase' };
  const initialPlayerHp = state.hp;
  const initialGold = state.gold;
  state.combat = createCombatState({
    grid: state.grid,
    wave: state.wave,
    playerHp: initialPlayerHp,
    playerMaxHp: state.maxHp,
    relicMods: state.relicMods,
    rng: state.rng,
  });
  state.combat.initialPlayerHp = initialPlayerHp;
  state.combat.initialGold = initialGold;
  state.phase = 'COMBAT';
  return { ok: true, combat: state.combat };
}

export function abortCombatToPrep(state) {
  if (!state || state.phase !== 'COMBAT') return false;
  if (state.combat) {
    if (Number.isFinite(state.combat.initialPlayerHp)) {
      state.hp = state.combat.initialPlayerHp;
    }
    if (Number.isFinite(state.combat.initialGold)) {
      state.gold = state.combat.initialGold;
    }
  }
  state.combat = null;
  state.phase = 'PREP';
  return true;
}

export function advanceCombat(state, dt) {
  if (state.phase !== 'COMBAT' || !state.combat) return [];
  const events = stepCombat(state.combat, dt * state.battleSpeed);
  state.hp = state.combat.player.hp;

  if (state.combat.status === 'victory') {
    resolveWaveVictory(state);
  } else if (state.combat.status === 'defeat') {
    if (state.runStats && state.combat) {
      state.runStats.totalDamage += state.combat.totalDamageDealt || 0;
      state.runStats.totalCrits += state.combat.stats?.critCount || 0;
    }
    state.phase = 'DEFEAT';
  }
  return events;
}

export function resolveWaveVictory(state) {
  const clearedWave = state.wave;
  const baseGold = getWaveGoldReward(clearedWave);
  const pouchGold = state.combat ? state.combat.totalWaveGold : 0;
  const stolenGold = state.combat ? state.combat.goldStolen : 0;
  const relicGold = state.relicMods.waveGoldBonus || 0;
  const totalGoldGained = baseGold + pouchGold + stolenGold + relicGold;

  state.gold += totalGoldGained;
  if (state.runStats) {
    state.runStats.totalGoldEarned += totalGoldGained;
    if (state.combat) {
      state.runStats.totalDamage += state.combat.totalDamageDealt || 0;
      state.runStats.totalCrits += state.combat.stats?.critCount || 0;
    }
  }

  const totalWaveHeal = BASE_WAVE_HEAL + (state.relicMods.waveHeal || 0);
  const hpBeforeHeal = state.hp;
  if (totalWaveHeal > 0) {
    state.hp = Math.min(state.maxHp, state.hp + totalWaveHeal);
  }
  const hpHealed = Math.max(0, state.hp - hpBeforeHeal);

  state.lastWaveSummary = {
    wave: clearedWave,
    baseGold,
    pouchGold,
    stolenGold,
    relicGold,
    totalGoldGained,
    hpHealed,
  };

  if (clearedWave >= state.totalWaves) {
    state.phase = 'VICTORY';
    return;
  }

  // Grant up to 2 adjacent grid cell unlocks, strictly clamped to remaining locked cells
  const lockedCount = getLockedCount(state.grid);
  state.pendingUnlocks = Math.min(state.pendingUnlocks + UNLOCKS_PER_WAVE, lockedCount);
  state.wave += 1;

  // Roll shop for next wave (respects lock)
  rollShopSlots(state.shop, state.wave, state.rng, false, {
    ownedItemIds: getOwnedUpgradeableItemIds(state.grid),
  });

  // Every 3 waves (after 3, 6, 9), offer 3-choice roguelike relic
  if (isRelicWave(clearedWave)) {
    state.relicChoices = rollRelicChoices(
      state.ownedRelics.map((r) => r.id),
      state.rng,
      3
    );
    state.phase = 'RELIC';
  } else {
    state.phase = 'PREP';
  }
}

export function chooseRelic(state, relicId) {
  if (state.phase !== 'RELIC') return { ok: false, reason: 'wrong_phase' };
  const relic = state.relicChoices.find((r) => r.id === relicId);
  if (!relic) return { ok: false, reason: 'invalid_relic' };
  relic.apply(state.relicMods, state);
  state.ownedRelics.push(relic);
  state.relicChoices = [];
  state.phase = 'PREP';
  return { ok: true, relic };
}
