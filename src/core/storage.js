import { GRID_SIZE, canPlaceItem, createGrid, getLockedCount, inBounds } from './grid.js';
import { ITEMS, MAX_TIER } from './items.js';
import { RELICS, createRelicMods } from './relics.js';
import { createShop } from './shop.js';
import { TOTAL_WAVES } from './waves.js';
import { INITIAL_GOLD, INITIAL_HP } from './gameState.js';

export const SAVE_STORAGE_KEY = 'backpack_roguelike_save_v1';
export const PROFILE_STORAGE_KEY = 'backpack_roguelike_profile_v1';
export const SAVE_VERSION = 1;

const RELIC_BY_ID = new Map(RELICS.map((r) => [r.id, r]));

export function getDefaultStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Restricted storage environment
  }
  return null;
}

export function serializeRunState(state) {
  if (!state || !state.grid) return null;
  // Never persist transient COMBAT phase directly; downgrade safely to PREP of same wave
  // and restore pre-combat HP/gold so reload never corrupts player HP.
  const isMidCombat = state.phase === 'COMBAT';
  const safePhase = isMidCombat ? 'PREP' : state.phase;
  const safeHp =
    isMidCombat && Number.isFinite(state.combat?.initialPlayerHp)
      ? state.combat.initialPlayerHp
      : state.hp;
  const safeGold =
    isMidCombat && Number.isFinite(state.combat?.initialGold)
      ? state.combat.initialGold
      : state.gold;
  return {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    phase: safePhase,
    wave: state.wave,
    hp: safeHp,
    maxHp: state.maxHp,
    gold: safeGold,
    pendingUnlocks: state.pendingUnlocks,
    battleSpeed: state.battleSpeed || 1,
    grid: {
      unlocked: state.grid.unlocked.map((row) => row.map((v) => Boolean(v))),
      items: state.grid.items.map((it) => ({
        instanceId: it.instanceId,
        itemId: it.itemId,
        tier: it.tier,
        row: it.row,
        col: it.col,
        rotated: Boolean(it.rotated),
      })),
      nextInstanceId: state.grid.nextInstanceId,
    },
    shop: {
      locked: Boolean(state.shop?.locked),
      nextOfferId: state.shop?.nextOfferId || 1,
      slots: (state.shop?.slots || []).map((s) =>
        s
          ? {
              offerId: s.offerId,
              itemId: s.itemId,
              tier: s.tier || 1,
              cost: s.cost,
              sold: Boolean(s.sold),
            }
          : null
      ),
    },
    ownedRelicIds: (state.ownedRelics || []).map((r) => r.id),
    relicChoiceIds: (state.relicChoices || []).map((r) => r.id),
    runStats: state.runStats
      ? {
          totalDamage: Number(state.runStats.totalDamage) || 0,
          totalCrits: Number(state.runStats.totalCrits) || 0,
          totalMerges: Number(state.runStats.totalMerges) || 0,
          totalGoldEarned: Number(state.runStats.totalGoldEarned) || 0,
        }
      : { totalDamage: 0, totalCrits: 0, totalMerges: 0, totalGoldEarned: 0 },
  };
}

function sanitizeFiniteInt(value, fallback, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    return fallback;
  }
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

export function deserializeRunState(data, rng = Math.random) {
  if (!data || typeof data !== 'object' || data.version !== SAVE_VERSION) {
    return null;
  }
  const validPhases = new Set(['PREP', 'RELIC', 'VICTORY', 'DEFEAT']);
  const phase = validPhases.has(data.phase) ? data.phase : 'PREP';

  const wave = sanitizeFiniteInt(data.wave, 1, 1, TOTAL_WAVES);
  const maxHp = sanitizeFiniteInt(data.maxHp, INITIAL_HP, 1, 9999);
  const minHp = phase === 'DEFEAT' ? 0 : 1;
  const hp = sanitizeFiniteInt(data.hp, maxHp, minHp, maxHp);
  const gold = sanitizeFiniteInt(data.gold, INITIAL_GOLD, 0, 999999);
  const rawPendingUnlocks = sanitizeFiniteInt(data.pendingUnlocks, 0, 0, 16);

  // Validate grid unlocked matrix
  if (
    !data.grid ||
    !Array.isArray(data.grid.unlocked) ||
    data.grid.unlocked.length !== GRID_SIZE ||
    data.grid.unlocked.some((r) => !Array.isArray(r) || r.length !== GRID_SIZE)
  ) {
    return null;
  }

  const grid = createGrid(data.grid.unlocked);
  if (getLockedCount(grid) >= GRID_SIZE * GRID_SIZE) {
    return null;
  }
  const pendingUnlocks = Math.min(rawPendingUnlocks, getLockedCount(grid));
  let maxId = 0;
  const usedIds = new Set();

  if (Array.isArray(data.grid.items)) {
    for (const rawItem of data.grid.items) {
      if (!rawItem || !ITEMS[rawItem.itemId]) continue;
      const row = sanitizeFiniteInt(rawItem.row, -1, -1, GRID_SIZE);
      const col = sanitizeFiniteInt(rawItem.col, -1, -1, GRID_SIZE);
      const tier = sanitizeFiniteInt(rawItem.tier, 1, 1, MAX_TIER);
      const rotated = Boolean(rawItem.rotated);
      if (!inBounds(row, col, GRID_SIZE)) continue;
      if (!canPlaceItem(grid, rawItem.itemId, row, col, rotated).ok) continue;
      let instanceId = sanitizeFiniteInt(rawItem.instanceId, maxId + 1, 1, 999999);
      if (usedIds.has(instanceId)) {
        instanceId = maxId + 1;
        while (usedIds.has(instanceId)) {
          instanceId += 1;
        }
      }
      usedIds.add(instanceId);
      maxId = Math.max(maxId, instanceId);
      grid.items.push({
        instanceId,
        itemId: rawItem.itemId,
        tier,
        row,
        col,
        rotated,
      });
    }
  }
  grid.nextInstanceId = Math.max(maxId + 1, sanitizeFiniteInt(data.grid.nextInstanceId, maxId + 1, 1, 999999));

  // Reconstruct shop
  let shop = createShop(wave, rng);
  if (data.shop && Array.isArray(data.shop.slots) && data.shop.slots.length === 3) {
    const validSlots = data.shop.slots.every(
      (s) => s && ITEMS[s.itemId] && s.cost !== null && s.cost !== undefined && s.cost !== '' && Number.isFinite(Number(s.cost))
    );
    if (validSlots) {
      shop = {
        locked: Boolean(data.shop.locked),
        nextOfferId: sanitizeFiniteInt(data.shop.nextOfferId, 10, 1, 999999),
        slots: data.shop.slots.map((s, idx) => ({
          offerId: sanitizeFiniteInt(s.offerId, idx + 1, 1, 999999),
          itemId: s.itemId,
          tier: sanitizeFiniteInt(s.tier, 1, 1, MAX_TIER),
          cost: sanitizeFiniteInt(s.cost, ITEMS[s.itemId].cost, 1, 9999),
          sold: Boolean(s.sold),
        })),
      };
    }
  }

  // Reconstruct owned relics & mods (deduplicated preserving order)
  const relicMods = createRelicMods();
  const ownedRelics = [];
  const seenOwnedRelics = new Set();
  if (Array.isArray(data.ownedRelicIds)) {
    for (const id of data.ownedRelicIds) {
      if (seenOwnedRelics.has(id)) continue;
      const relic = RELIC_BY_ID.get(id);
      if (relic) {
        seenOwnedRelics.add(id);
        // Apply only modifier effects (do not re-grant one-time HP/gold already saved in state)
        relic.apply(relicMods, null);
        ownedRelics.push(relic);
      }
    }
  }

  const relicChoices = [];
  if (phase === 'RELIC' && Array.isArray(data.relicChoiceIds)) {
    const seenChoiceRelics = new Set();
    for (const id of data.relicChoiceIds) {
      if (seenOwnedRelics.has(id) || seenChoiceRelics.has(id)) continue;
      const relic = RELIC_BY_ID.get(id);
      if (relic) {
        seenChoiceRelics.add(id);
        relicChoices.push(relic);
      }
    }
  }

  return {
    phase: phase === 'RELIC' && relicChoices.length === 0 ? 'PREP' : phase,
    wave,
    totalWaves: TOTAL_WAVES,
    hp,
    maxHp,
    gold,
    pendingUnlocks,
    grid,
    shop,
    relicMods,
    ownedRelics,
    relicChoices,
    combat: null,
    battleSpeed: data.battleSpeed === 2 ? 2 : 1,
    rng,
    lastWaveSummary: null,
    runStats: {
      totalDamage: sanitizeFiniteInt(data.runStats?.totalDamage, 0, 0, 99999999),
      totalCrits: sanitizeFiniteInt(data.runStats?.totalCrits, 0, 0, 9999999),
      totalMerges: sanitizeFiniteInt(data.runStats?.totalMerges, 0, 0, 999999),
      totalGoldEarned: sanitizeFiniteInt(data.runStats?.totalGoldEarned, 0, 0, 9999999),
    },
  };
}

export const deserializeGameState = deserializeRunState;

export function createStorageManager(storageBackend = null) {
  const getBackend = () => storageBackend || getDefaultStorage();

  function loadProfile() {
    const fallback = { bestWave: 1, victories: 0, totalRuns: 0, muted: false };
    const backend = getBackend();
    if (!backend) return fallback;
    try {
      const raw = backend.getItem(PROFILE_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fallback;
      return {
        bestWave: sanitizeFiniteInt(parsed.bestWave, 1, 1, TOTAL_WAVES),
        victories: sanitizeFiniteInt(parsed.victories, 0, 0, 999999),
        totalRuns: sanitizeFiniteInt(parsed.totalRuns, 0, 0, 999999),
        muted: Boolean(parsed.muted),
      };
    } catch {
      return fallback;
    }
  }

  function saveProfile(profile) {
    const backend = getBackend();
    if (!backend) return false;
    try {
      backend.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
      return true;
    } catch {
      return false;
    }
  }

  function updateProfile(patch) {
    const current = loadProfile();
    const next = { ...current, ...patch };
    saveProfile(next);
    return next;
  }

  function recordProgress(state, { finished = false, won = false } = {}) {
    const current = loadProfile();
    const next = {
      ...current,
      bestWave: Math.max(current.bestWave, state?.wave || 1),
      victories: current.victories + (won ? 1 : 0),
      totalRuns: current.totalRuns + (finished ? 1 : 0),
    };
    saveProfile(next);
    return next;
  }

  function saveRun(state) {
    const backend = getBackend();
    if (!backend) return false;
    try {
      const payload = serializeRunState(state);
      if (!payload) return false;
      backend.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  function loadRun(rng = Math.random) {
    const backend = getBackend();
    if (!backend) return null;
    try {
      const raw = backend.getItem(SAVE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return deserializeRunState(parsed, rng);
    } catch {
      return null;
    }
  }

  function clearRun() {
    const backend = getBackend();
    if (!backend) return false;
    try {
      backend.removeItem(SAVE_STORAGE_KEY);
      return true;
    } catch {
      return false;
    }
  }

  return {
    loadProfile,
    saveProfile,
    updateProfile,
    recordProgress,
    saveRun,
    loadRun,
    clearRun,
  };
}
