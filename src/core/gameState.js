import {
  createGrid,
  canUnlockCell,
  unlockCell,
  placeItem,
  moveItem,
  removeItem,
  rotateItem,
} from './grid.js';
import { getItemSellPrice, MAX_TIER } from './items.js';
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
  state.pendingUnlocks -= 1;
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
  state.combat = createCombatState({
    grid: state.grid,
    wave: state.wave,
    playerHp: state.hp,
    playerMaxHp: state.maxHp,
    relicMods: state.relicMods,
    rng: state.rng,
  });
  state.phase = 'COMBAT';
  return { ok: true, combat: state.combat };
}

export function advanceCombat(state, dt) {
  if (state.phase !== 'COMBAT' || !state.combat) return [];
  const events = stepCombat(state.combat, dt * state.battleSpeed);
  state.hp = state.combat.player.hp;

  if (state.combat.status === 'victory') {
    resolveWaveVictory(state);
  } else if (state.combat.status === 'defeat') {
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

  // Grant 2 adjacent grid cell unlocks
  state.pendingUnlocks += UNLOCKS_PER_WAVE;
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
