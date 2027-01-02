import test from 'node:test';
import assert from 'node:assert/strict';

import { ITEMS, MAX_TIER } from '../src/core/items.js';
import {
  GRID_SIZE,
  createGrid,
  getUnlockableCells,
  canPlaceItem,
  placeItem,
  findMergeableBagItems,
} from '../src/core/grid.js';
import { computeSynergies } from '../src/core/synergy.js';
import { createShop, rollShopSlots, REFRESH_COST } from '../src/core/shop.js';
import { createCombatState, stepCombat } from '../src/core/combat.js';
import { createRelicMods } from '../src/core/relics.js';
import {
  BASE_WAVE_HEAL,
  createGameState,
  unlockGridCell,
  refreshShop,
  buyAndPlaceShopItem,
  startWaveCombat,
  advanceCombat,
  chooseRelic,
  resolveWaveVictory,
} from '../src/core/gameState.js';

function createSeededRng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function createFullGrid() {
  const unlocked = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => true)
  );
  return createGrid(unlocked);
}

function simulateCombatToEnd(combat, maxSeconds = 40) {
  const maxSteps = Math.ceil(maxSeconds / 0.1);
  for (let i = 0; i < maxSteps && combat.status === 'running'; i += 1) {
    stepCombat(combat, 0.1);
  }
  return combat;
}

// Smart strategy bot for natural 1~10 wave simulation
function scorePlacement(grid, itemId, tier, row, col, rotated, relicMods) {
  // Quick shallow clone of grid items to evaluate synergy value
  const testGrid = {
    unlocked: grid.unlocked,
    items: grid.items.map((it) => ({ ...it })),
    nextInstanceId: grid.nextInstanceId,
  };
  const placed = placeItem(testGrid, { itemId, tier, row, col, rotated, allowMerge: false });
  if (!placed.ok) return -Infinity;

  const { statsById, links } = computeSynergies(testGrid, relicMods);
  let dpsScore = 0;
  let defScore = 0;
  for (const it of testGrid.items) {
    const st = statsById.get(it.instanceId);
    if (!st) continue;
    if (st.damage > 0 && st.effectiveCooldown) {
      const avgMult = 1 + st.critChance * ((relicMods.critMultiplier || 1.75) - 1);
      dpsScore += (st.damage * avgMult) / st.effectiveCooldown;
      if (st.poisonStacks > 0) {
        dpsScore += (st.poisonStacks * 2.2) / st.effectiveCooldown;
      }
      if (st.blockCounterFlat > 0) {
        dpsScore += st.blockCounterFlat / st.effectiveCooldown;
      }
    }
    if (st.shield > 0 && st.effectiveCooldown) {
      defScore += (st.shield / st.effectiveCooldown) * 1.15;
    }
    if (st.thorns > 0) {
      defScore += st.thorns * 0.5;
    }
  }
  // Prefer central cells slightly to keep synergy clusters tight
  const centerBias = -(Math.abs(row - 2) + Math.abs(col - 2)) * 0.15;
  return dpsScore * 1.35 + defScore + links.length * 1.2 + centerBias;
}

function findBestPlacement(state, itemId, tier) {
  let best = null;
  const def = ITEMS[itemId];
  const rotations = def.width === def.height ? [false] : [false, true];
  for (const rotated of rotations) {
    for (let r = 0; r < GRID_SIZE; r += 1) {
      for (let c = 0; c < GRID_SIZE; c += 1) {
        if (canPlaceItem(state.grid, itemId, r, c, rotated).ok) {
          const score = scorePlacement(state.grid, itemId, tier, r, c, rotated, state.relicMods);
          if (!best || score > best.score) {
            best = { row: r, col: c, rotated, score };
          }
        }
      }
    }
  }
  return best;
}

function pickBestRelic(state) {
  const priority = [
    'keen_edge',
    'chronos_gear',
    'berserk_crit',
    'iron_bastion',
    'blood_chalice',
    'golden_compass',
    'spiked_carapace',
    'venom_flask',
  ];
  for (const id of priority) {
    if (state.relicChoices.some((r) => r.id === id)) {
      return id;
    }
  }
  return state.relicChoices[0].id;
}

function runSmartPrepPhase(state) {
  // 1. Unlock cells closest to center to maximize adjacency
  while (state.pendingUnlocks > 0) {
    const candidates = getUnlockableCells(state.grid);
    if (candidates.length === 0) break;
    candidates.sort(
      (a, b) =>
        Math.abs(a.row - 2) + Math.abs(a.col - 2) - (Math.abs(b.row - 2) + Math.abs(b.col - 2))
    );
    unlockGridCell(state, candidates[0].row, candidates[0].col);
  }

  // 2. Shop loop: prioritize 2-in-1 merges, then strong high-tier/synergy buys, then refresh
  let refreshes = 0;
  for (let loop = 0; loop < 10; loop += 1) {
    let boughtSomething = false;

    // Pass A: Always buy affordable 2-in-1 merges first (prioritizing tier 2 -> tier 3!)
    const mergeOffers = [];
    for (let i = 0; i < state.shop.slots.length; i += 1) {
      const offer = state.shop.slots[i];
      if (!offer || offer.sold || state.gold < offer.cost) continue;
      const targets = findMergeableBagItems(state.grid, offer.itemId, offer.tier);
      if (targets.length > 0) {
        mergeOffers.push({ slotIndex: i, offer, target: targets[0] });
      }
    }
    mergeOffers.sort((a, b) => b.offer.tier - a.offer.tier);
    if (mergeOffers.length > 0) {
      const pick = mergeOffers[0];
      const res = buyAndPlaceShopItem(
        state,
        pick.slotIndex,
        pick.target.row,
        pick.target.col,
        pick.target.rotated
      );
      if (res.ok) {
        boughtSomething = true;
        continue;
      }
    }

    // Pass B: Buy strong items that fit well
    let bestBuy = null;
    const weaponCount = state.grid.items.filter(
      (it) => ITEMS[it.itemId].category === 'weapon'
    ).length;
    const armorCount = state.grid.items.filter(
      (it) => ITEMS[it.itemId].category === 'armor'
    ).length;

    for (let i = 0; i < state.shop.slots.length; i += 1) {
      const offer = state.shop.slots[i];
      if (!offer || offer.sold || state.gold < offer.cost) continue;
      const def = ITEMS[offer.itemId];
      // Avoid stacking too many money pouches late game
      if (offer.itemId === 'money_pouch' && state.wave >= 6) continue;
      const placement = findBestPlacement(state, offer.itemId, offer.tier);
      if (!placement) continue;

      let value = placement.score + (offer.tier >= 2 ? 12 : 0);
      if (def.category === 'weapon' && weaponCount < 3) value += 5;
      if (def.category === 'armor' && armorCount < 2 && state.wave >= 3) value += 4;
      if (offer.itemId === 'whetstone' || offer.itemId === 'hourglass') value += 3;

      if (!bestBuy || value > bestBuy.value) {
        bestBuy = { slotIndex: i, placement, value };
      }
    }

    if (bestBuy) {
      const res = buyAndPlaceShopItem(
        state,
        bestBuy.slotIndex,
        bestBuy.placement.row,
        bestBuy.placement.col,
        bestBuy.placement.rotated
      );
      if (res.ok) {
        boughtSomething = true;
        continue;
      }
    }

    // Pass C: Refresh if we still have enough gold to buy after refresh
    if (!boughtSomething && refreshes < 2 && state.gold >= REFRESH_COST + 4) {
      if (refreshShop(state).ok) {
        refreshes += 1;
        continue;
      }
    }
    break;
  }
}

function simulateFullRun(seed) {
  const rng = createSeededRng(seed);
  const state = createGameState(rng);
  let wave5Duration = null;

  while (state.phase !== 'VICTORY' && state.phase !== 'DEFEAT') {
    if (state.phase === 'RELIC') {
      chooseRelic(state, pickBestRelic(state));
      continue;
    }
    if (state.phase === 'PREP') {
      runSmartPrepPhase(state);
      startWaveCombat(state);
    }
    if (state.phase === 'COMBAT') {
      const waveNum = state.wave;
      let steps = 0;
      while (state.phase === 'COMBAT' && steps < 450) {
        advanceCombat(state, 0.1);
        steps += 1;
      }
      if (waveNum === 5 && state.combat) {
        wave5Duration = state.combat.elapsed;
      }
    }
  }

  const endT3Count = state.grid.items.filter((it) => it.tier >= MAX_TIER).length;
  const endT2Count = state.grid.items.filter((it) => it.tier === 2).length;
  return {
    won: state.phase === 'VICTORY',
    finalWave: state.wave,
    wave5Duration,
    totalMerges: state.runStats.totalMerges,
    endT3Count,
    endT2Count,
  };
}

test('Base wave heal restores BASE_WAVE_HEAL + relicMods.waveHeal and records hpHealed in lastWaveSummary', () => {
  assert.equal(BASE_WAVE_HEAL, 14);
  const state = createGameState(createSeededRng(101));
  state.hp = 30;
  state.relicMods.waveHeal = 8;

  resolveWaveVictory(state);
  assert.equal(state.hp, 52); // 30 + 14 + 8
  assert.equal(state.lastWaveSummary.hpHealed, 22);

  // Clamps to maxHp
  state.hp = 55;
  state.relicMods.waveHeal = 0;
  resolveWaveVictory(state);
  assert.equal(state.hp, 60);
  assert.equal(state.lastWaveSummary.hpHealed, 5);
});

test('Shop merge-assist boosts owned items and spawns 2-star offers from Wave 6+ at 1.7x cost', () => {
  // 1. Merge-assist weighting check
  const trials = 400;
  let baselineHits = 0;
  let boostedHits = 0;
  const rngA = createSeededRng(777);
  const rngB = createSeededRng(777);
  const shopA = createShop(4, rngA);
  const shopB = createShop(4, rngB);

  for (let i = 0; i < trials; i += 1) {
    rollShopSlots(shopA, 4, rngA, true);
    if (shopA.slots.some((s) => s.itemId === 'greatsword')) baselineHits += 1;

    rollShopSlots(shopB, 4, rngB, true, { ownedItemIds: ['greatsword'] });
    if (shopB.slots.some((s) => s.itemId === 'greatsword')) boostedHits += 1;
  }
  assert.ok(
    boostedHits > baselineHits * 1.2,
    `Expected merge-assist to boost greatsword appearances (baseline=${baselineHits}, boosted=${boostedHits})`
  );

  // 2. Wave < 6 never spawns tier 2; Wave 6-7 (~25%) and Wave 8-10 (~40%) spawn tier 2 at round(cost*1.7)
  const rngT = createSeededRng(999);
  const shopT = createShop(1, rngT);
  for (let w = 1; w <= 5; w += 1) {
    for (let i = 0; i < 40; i += 1) {
      rollShopSlots(shopT, w, rngT, true);
      for (const slot of shopT.slots) {
        assert.equal(slot.tier, 1);
        assert.equal(slot.cost, ITEMS[slot.itemId].cost);
      }
    }
  }

  let w6Tier2 = 0;
  let w6Total = 0;
  for (let i = 0; i < 200; i += 1) {
    rollShopSlots(shopT, 6, rngT, true);
    for (const slot of shopT.slots) {
      w6Total += 1;
      if (slot.tier === 2) {
        w6Tier2 += 1;
        assert.equal(slot.cost, Math.round(ITEMS[slot.itemId].cost * 1.7));
      }
    }
  }
  const w6Rate = w6Tier2 / w6Total;
  assert.ok(w6Rate > 0.16 && w6Rate < 0.36, `Expected Wave 6 tier-2 rate ~25%, got ${(w6Rate * 100).toFixed(1)}%`);

  let w9Tier2 = 0;
  let w9Total = 0;
  for (let i = 0; i < 200; i += 1) {
    rollShopSlots(shopT, 9, rngT, true);
    for (const slot of shopT.slots) {
      w9Total += 1;
      if (slot.tier === 2) {
        w9Tier2 += 1;
        assert.equal(slot.cost, Math.round(ITEMS[slot.itemId].cost * 1.7));
      }
    }
  }
  const w9Rate = w9Tier2 / w9Total;
  assert.ok(w9Rate > 0.3 && w9Rate < 0.52, `Expected Wave 9 tier-2 rate ~40%, got ${(w9Rate * 100).toFixed(1)}%`);
});

test('4 core endgame build archetypes reliably defeat Wave 10 Crimson Dragon in 4s~12s', () => {
  const archetypes = [
    {
      name: '暴击巨剑磨刀石流',
      build() {
        const grid = createFullGrid();
        placeItem(grid, { itemId: 'greatsword', tier: 3, row: 1, col: 1 });
        placeItem(grid, { itemId: 'whetstone', tier: 2, row: 2, col: 2 });
        placeItem(grid, { itemId: 'greatsword', tier: 2, row: 1, col: 3 });
        placeItem(grid, { itemId: 'tower_shield', tier: 2, row: 3, col: 2 });
        placeItem(grid, { itemId: 'hourglass', tier: 2, row: 1, col: 2 });
        const mods = createRelicMods();
        mods.damageBonus += 0.2;
        mods.critBonus += 0.1;
        mods.critMultiplier += 0.5;
        return { grid, mods };
      },
    },
    {
      name: '沙漏高速连击流',
      build() {
        const grid = createFullGrid();
        placeItem(grid, { itemId: 'short_sword', tier: 3, row: 1, col: 1 });
        placeItem(grid, { itemId: 'hourglass', tier: 3, row: 1, col: 2 });
        placeItem(grid, { itemId: 'short_sword', tier: 3, row: 1, col: 3 });
        placeItem(grid, { itemId: 'whetstone', tier: 2, row: 2, col: 1 });
        placeItem(grid, { itemId: 'whetstone', tier: 2, row: 2, col: 3 });
        placeItem(grid, { itemId: 'wooden_shield', tier: 2, row: 3, col: 1 });
        const mods = createRelicMods();
        mods.hasteBonus += 0.2;
        mods.damageBonus += 0.2;
        return { grid, mods };
      },
    },
    {
      name: '剧毒叠盾反伤流',
      build() {
        const grid = createFullGrid();
        placeItem(grid, { itemId: 'poison_dagger', tier: 3, row: 1, col: 1 });
        placeItem(grid, { itemId: 'hourglass', tier: 2, row: 1, col: 2 });
        placeItem(grid, { itemId: 'poison_dagger', tier: 2, row: 1, col: 3 });
        placeItem(grid, { itemId: 'tower_shield', tier: 2, row: 3, col: 1 });
        placeItem(grid, { itemId: 'thornmail', tier: 3, row: 3, col: 3 });
        placeItem(grid, { itemId: 'whetstone', tier: 2, row: 2, col: 2 });
        const mods = createRelicMods();
        mods.poisonBonus += 2;
        mods.poisonDamageMult += 0.25;
        mods.startShield += 15;
        mods.shieldBonus += 0.3;
        return { grid, mods };
      },
    },
    {
      name: '常规 2★/3★ 混搭流',
      build() {
        const grid = createFullGrid();
        placeItem(grid, { itemId: 'short_sword', tier: 3, row: 1, col: 2 });
        placeItem(grid, { itemId: 'whetstone', tier: 2, row: 2, col: 2 });
        placeItem(grid, { itemId: 'greatsword', tier: 2, row: 1, col: 1 });
        placeItem(grid, { itemId: 'poison_dagger', tier: 2, row: 1, col: 3 });
        placeItem(grid, { itemId: 'tower_shield', tier: 2, row: 3, col: 2 });
        placeItem(grid, { itemId: 'hourglass', tier: 2, row: 2, col: 4 });
        const mods = createRelicMods();
        mods.damageBonus += 0.2;
        mods.startShield += 15;
        return { grid, mods };
      },
    },
  ];

  for (const arch of archetypes) {
    let wins = 0;
    let totalTime = 0;
    const runs = 10;
    for (let s = 1; s <= runs; s += 1) {
      const { grid, mods } = arch.build();
      const combat = createCombatState({
        grid,
        wave: 10,
        playerHp: 60,
        playerMaxHp: 60,
        relicMods: mods,
        rng: createSeededRng(s * 31 + 7),
      });
      simulateCombatToEnd(combat, 30);
      if (combat.status === 'victory') {
        wins += 1;
        totalTime += combat.elapsed;
      }
    }
    const avgTime = wins > 0 ? totalTime / wins : Infinity;
    assert.equal(wins, runs, `${arch.name} should beat Wave 10 Boss consistently (won ${wins}/${runs})`);
    assert.ok(
      avgTime >= 3.5 && avgTime <= 12.5,
      `${arch.name} Wave 10 avg TTK should be ~4s~12s, got ${avgTime.toFixed(2)}s`
    );
  }
});

test('100-run natural 1~10 wave simulation achieves >=70% clear rate, <=12s Wave 5 elite, frequent merges & 3-star progression', () => {
  const RUNS = 100;
  let wins = 0;
  let totalMerges = 0;
  let totalEndT3 = 0;
  let runsWithT3 = 0;
  const wave5Durations = [];

  for (let seed = 1; seed <= RUNS; seed += 1) {
    const res = simulateFullRun(seed * 97 + 13);
    if (res.won) wins += 1;
    totalMerges += res.totalMerges;
    totalEndT3 += res.endT3Count;
    if (res.endT3Count > 0) runsWithT3 += 1;
    if (res.wave5Duration !== null) wave5Durations.push(res.wave5Duration);
  }

  const winRate = wins / RUNS;
  const avgWave5 =
    wave5Durations.reduce((acc, v) => acc + v, 0) / Math.max(1, wave5Durations.length);
  const avgMerges = totalMerges / RUNS;
  const avgEndT3 = totalEndT3 / RUNS;

  assert.ok(
    winRate >= 0.7,
    `Expected >=70% natural clear rate, got ${(winRate * 100).toFixed(1)}% (${wins}/${RUNS})`
  );
  assert.ok(
    avgWave5 <= 12,
    `Expected Wave 5 elite avg combat duration <=12s, got ${avgWave5.toFixed(2)}s`
  );
  assert.ok(
    avgMerges >= 2.5,
    `Expected frequent 2-in-1 merges (>=2.5/run), got ${avgMerges.toFixed(2)}`
  );
  assert.ok(
    avgEndT3 > 0 && runsWithT3 >= 15,
    `Expected meaningful 3-star forging experience, got avgEndT3=${avgEndT3.toFixed(2)}, runsWithT3=${runsWithT3}/${RUNS}`
  );
});
