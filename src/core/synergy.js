import { ITEM_CATEGORIES, getItemDef, getTierValue } from './items.js';
import { getItemCells } from './grid.js';

const ORTHO_DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

const HORIZ_DIRS = [
  [0, -1],
  [0, 1],
];

function buildCellOwnerMap(items) {
  const map = new Map();
  for (const item of items) {
    for (const cell of getItemCells(item)) {
      map.set(`${cell.row},${cell.col}`, item);
    }
  }
  return map;
}

function getAdjacentItems(item, cellMap, dirs) {
  const neighbors = new Map();
  for (const cell of getItemCells(item)) {
    for (const [dr, dc] of dirs) {
      const other = cellMap.get(`${cell.row + dr},${cell.col + dc}`);
      if (other && other.instanceId !== item.instanceId) {
        neighbors.set(other.instanceId, other);
      }
    }
  }
  return Array.from(neighbors.values());
}

/**
 * Computes effective stats and visual synergy links for all items on a grid.
 * Optionally accepts a virtual preview item (e.g., while dragging) to preview synergies.
 */
export function computeSynergies(grid, relicMods = {}, previewItem = null) {
  const items = previewItem
    ? [
        ...grid.items.filter((it) => it.instanceId !== previewItem.instanceId),
        previewItem,
      ]
    : grid.items;

  const cellMap = buildCellOwnerMap(items);
  const statsById = new Map();
  const links = [];

  for (const item of items) {
    const def = getItemDef(item.itemId);
    const orthoNeighbors = getAdjacentItems(item, cellMap, ORTHO_DIRS);
    const horizNeighbors = getAdjacentItems(item, cellMap, HORIZ_DIRS);

    let damageMult = 1 + (relicMods.damageBonus || 0);
    let critChance = (def.critChance || 0) + (relicMods.critBonus || 0);
    let hasteBonus = relicMods.hasteBonus || 0;
    let shieldMult = 1 + (relicMods.shieldBonus || 0);
    let poisonBonus = relicMods.poisonBonus || 0;
    let thornsBonus = relicMods.thornsBonus || 0;
    let blockCounterFlat = 0;
    let blockCounterShieldRatio = 0;
    let adjacentArmorCount = 0;
    let moneyPouchMode = null;
    let waveGold = 0;
    let critStealGold = 0;

    // Incoming buffs from orthogonal neighbors
    for (const neighbor of orthoNeighbors) {
      const nDef = getItemDef(neighbor.itemId);

      // Whetstone -> orthogonal adjacent weapons
      if (
        neighbor.itemId === 'whetstone' &&
        def.category === ITEM_CATEGORIES.WEAPON
      ) {
        damageMult += getTierValue(nDef.damageBonus, neighbor.tier);
        critChance += getTierValue(nDef.critBonus, neighbor.tier);
        links.push({
          fromId: neighbor.instanceId,
          toId: item.instanceId,
          type: 'whetstone',
          color: '#facc15',
          label: '锋利',
        });
      }

      // Greatsword <- adjacent armor (+25% dmg each)
      if (
        item.itemId === 'greatsword' &&
        nDef.category === ITEM_CATEGORIES.ARMOR
      ) {
        adjacentArmorCount += 1;
        damageMult += def.armorAdjDamageBonus;
        links.push({
          fromId: neighbor.instanceId,
          toId: item.instanceId,
          type: 'armor_sword',
          color: '#fb923c',
          label: '+25%',
        });
      }

      // Tower Shield -> orthogonal adjacent weapons gain block-counter damage
      if (
        neighbor.itemId === 'tower_shield' &&
        def.category === ITEM_CATEGORIES.WEAPON
      ) {
        blockCounterFlat += getTierValue(nDef.counterDamage, neighbor.tier);
        blockCounterShieldRatio += nDef.counterShieldRatio;
        links.push({
          fromId: neighbor.instanceId,
          toId: item.instanceId,
          type: 'tower_counter',
          color: '#38bdf8',
          label: '反伤',
        });
      }
    }

    // Incoming buffs from horizontal (left/right) neighbors: Hourglass
    if (def.cooldown !== null) {
      for (const neighbor of horizNeighbors) {
        if (neighbor.itemId === 'hourglass') {
          const nDef = getItemDef(neighbor.itemId);
          hasteBonus += getTierValue(nDef.hasteBonus, neighbor.tier);
          links.push({
            fromId: neighbor.instanceId,
            toId: item.instanceId,
            type: 'hourglass',
            color: '#22d3ee',
            label: '加速',
          });
        }
      }
    }

    // Money pouch mode check: if adjacent to any weapon -> crit steal gold
    if (item.itemId === 'money_pouch') {
      const adjWeapons = orthoNeighbors.filter(
        (n) => getItemDef(n.itemId).category === ITEM_CATEGORIES.WEAPON
      );
      if (adjWeapons.length > 0) {
        moneyPouchMode = 'crit_steal';
        critStealGold = getTierValue(def.critStealGold, item.tier);
        for (const w of adjWeapons) {
          links.push({
            fromId: item.instanceId,
            toId: w.instanceId,
            type: 'money_crit',
            color: '#fbbf24',
            label: '偷金',
          });
        }
      } else {
        moneyPouchMode = 'wave_gold';
        waveGold = getTierValue(def.waveGold, item.tier);
      }
    }

    const baseDamage = def.damage ? getTierValue(def.damage, item.tier) : 0;
    const effectiveDamage =
      baseDamage > 0 ? Math.max(1, Math.round(baseDamage * damageMult)) : 0;

    const baseShield = def.shield ? getTierValue(def.shield, item.tier) : 0;
    const effectiveShield =
      baseShield > 0 ? Math.max(1, Math.round(baseShield * shieldMult)) : 0;

    const basePoison = def.poisonStacks
      ? getTierValue(def.poisonStacks, item.tier)
      : 0;
    const effectivePoison = basePoison > 0 ? basePoison + poisonBonus : 0;

    const baseThorns = def.thorns ? getTierValue(def.thorns, item.tier) : 0;
    const effectiveThorns = baseThorns > 0 ? baseThorns + thornsBonus : 0;

    const cdSpeed = Math.max(0.25, 1 + hasteBonus);
    const effectiveCooldown =
      def.cooldown !== null ? Number((def.cooldown / cdSpeed).toFixed(2)) : null;

    statsById.set(item.instanceId, {
      instanceId: item.instanceId,
      itemId: item.itemId,
      tier: item.tier,
      category: def.category,
      damage: effectiveDamage,
      damageMult,
      critChance: Math.min(1, Math.max(0, critChance)),
      cdSpeed,
      baseCooldown: def.cooldown,
      effectiveCooldown,
      shield: effectiveShield,
      poisonStacks: effectivePoison,
      thorns: effectiveThorns,
      blockCounterFlat,
      blockCounterShieldRatio,
      adjacentArmorCount,
      moneyPouchMode,
      waveGold,
      critStealGold,
    });
  }

  return { statsById, links };
}
