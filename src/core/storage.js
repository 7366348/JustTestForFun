import { GRID_SIZE, createGrid, getLockedCount, inBounds } from './grid.js';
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
  const safePhase = state.phase === 'COMBAT' ? 'PREP' : state.phase;
  return {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    phase: safePhase,
    wave: state.wave,
    hp: state.hp,
    maxHp: state.maxHp,
    gold: state.gold,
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

export function deserializeRunState(data, rng = Math.random) {
  if (!data || typeof data !== 'object' || data.version !== SAVE_VERSION) {
    return null;
  }
  const validPhases = new Set(['PREP', 'RELIC', 'VICTORY', 'DEFEAT']);
  const phase = validPhases.has(data.phase) ? data.phase : 'PREP';

  const wave = Math.max(1, Math.min(TOTAL_WAVES, Math.floor(Number(data.wave) || 1)));
  const maxHp = Math.max(1, Math.floor(Number(data.maxHp) || INITIAL_HP));
  const hp = Math.max(0, Math.min(maxHp, Math.floor(Number(data.hp) ?? maxHp)));
  const gold = Math.max(0, Math.floor(Number(data.gold) ?? INITIAL_GOLD));
  const rawPendingUnlocks = Math.max(0, Math.min(16, Math.floor(Number(data.pendingUnlocks) || 0)));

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
  const pendingUnlocks = Math.min(rawPendingUnlocks, getLockedCount(grid));
  let maxId = 0;

  if (Array.isArray(data.grid.items)) {
    for (const rawItem of data.grid.items) {
      if (!rawItem || !ITEMS[rawItem.itemId]) continue;
      const row = Math.floor(Number(rawItem.row));
      const col = Math.floor(Number(rawItem.col));
      const tier = Math.max(1, Math.min(MAX_TIER, Math.floor(Number(rawItem.tier) || 1)));
      const rotated = Boolean(rawItem.rotated);
      if (!inBounds(row, col, GRID_SIZE)) continue;
      const instanceId = Math.max(1, Math.floor(Number(rawItem.instanceId) || maxId + 1));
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
  grid.nextInstanceId = Math.max(maxId + 1, Math.floor(Number(data.grid.nextInstanceId) || 1));

  // Reconstruct shop
  let shop = createShop(wave, rng);
  if (data.shop && Array.isArray(data.shop.slots) && data.shop.slots.length === 3) {
    const validSlots = data.shop.slots.every(
      (s) => s && ITEMS[s.itemId] && Number.isFinite(Number(s.cost))
    );
    if (validSlots) {
      shop = {
        locked: Boolean(data.shop.locked),
        nextOfferId: Math.max(1, Math.floor(Number(data.shop.nextOfferId) || 10)),
        slots: data.shop.slots.map((s, idx) => ({
          offerId: Math.floor(Number(s.offerId) || idx + 1),
          itemId: s.itemId,
          tier: Math.max(1, Math.min(MAX_TIER, Math.floor(Number(s.tier) || 1))),
          cost: Math.max(1, Math.floor(Number(s.cost) || ITEMS[s.itemId].cost)),
          sold: Boolean(s.sold),
        })),
      };
    }
  }

  // Reconstruct owned relics & mods
  const relicMods = createRelicMods();
  const ownedRelics = [];
  if (Array.isArray(data.ownedRelicIds)) {
    for (const id of data.ownedRelicIds) {
      const relic = RELIC_BY_ID.get(id);
      if (relic) {
        // Apply only modifier effects (do not re-grant one-time HP/gold already saved in state)
        relic.apply(relicMods, null);
        ownedRelics.push(relic);
      }
    }
  }

  const relicChoices = [];
  if (phase === 'RELIC' && Array.isArray(data.relicChoiceIds)) {
    for (const id of data.relicChoiceIds) {
      const relic = RELIC_BY_ID.get(id);
      if (relic) relicChoices.push(relic);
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
      totalDamage: Number(data.runStats?.totalDamage) || 0,
      totalCrits: Number(data.runStats?.totalCrits) || 0,
      totalMerges: Number(data.runStats?.totalMerges) || 0,
      totalGoldEarned: Number(data.runStats?.totalGoldEarned) || 0,
    },
  };
}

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
        bestWave: Math.max(1, Math.min(TOTAL_WAVES, Math.floor(Number(parsed.bestWave) || 1))),
        victories: Math.max(0, Math.floor(Number(parsed.victories) || 0)),
        totalRuns: Math.max(0, Math.floor(Number(parsed.totalRuns) || 0)),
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
