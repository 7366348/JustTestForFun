import { ITEM_CATEGORIES, getItemDef, getTierValue } from './items.js';
import { GRID_SIZE, getCellsForPlacement, getItemCells, inBounds } from './grid.js';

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

/**
 * Returns grid cells around an item where its ★ synergy effect projects or receives bonuses.
 */
export function getSynergyStarCells(itemId, row, col, rotated = false, gridSize = GRID_SIZE) {
  const dirs = itemId === 'hourglass' ? HORIZ_DIRS : ORTHO_DIRS;
  const ownCells = getCellsForPlacement(itemId, row, col, rotated);
  const ownSet = new Set(ownCells.map((c) => `${c.row},${c.col}`));
  const starMap = new Map();

  for (const cell of ownCells) {
    for (const [dr, dc] of dirs) {
      const nr = cell.row + dr;
      const nc = cell.col + dc;
      const key = `${nr},${nc}`;
      if (!inBounds(nr, nc, gridSize) || ownSet.has(key)) continue;
      starMap.set(key, { row: nr, col: nc });
    }
  }
  return Array.from(starMap.values());
}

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
 * Merges and deduplicates synergy tags from the same source item name
 * (e.g. "塔盾 +25%伤" + "塔盾 反伤+8" -> "塔盾 +25%伤/反伤+8") so the inspector stays concise.
 */
export function mergeSynergyTags(rawTags) {
  if (!Array.isArray(rawTags) || rawTags.length === 0) return [];
  const order = [];
  const grouped = new Map(); // source -> { count, effects: Set/Array }

  for (const raw of rawTags) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const spaceIdx = trimmed.indexOf(' ');
    if (spaceIdx <= 0) {
      if (!grouped.has(trimmed)) {
        order.push(trimmed);
        grouped.set(trimmed, { solo: true, effects: [] });
      }
      continue;
    }
    const source = trimmed.slice(0, spaceIdx);
    const effect = trimmed.slice(spaceIdx + 1).trim();
    if (!grouped.has(source)) {
      order.push(source);
      grouped.set(source, { solo: false, effects: [], seen: new Set() });
    }
    const entry = grouped.get(source);
    if (effect && !entry.seen.has(effect)) {
      entry.seen.add(effect);
      entry.effects.push(effect);
    }
  }

  return order.map((source) => {
    const entry = grouped.get(source);
    if (entry.solo || entry.effects.length === 0) return source;
    return `${source} ${entry.effects.join('/')}`;
  });
}

/**
 * Computes effective stats and visual synergy links for all items on a grid.
 * Optionally accepts a virtual preview item (e.g., while dragging) or an array of preview overrides (e.g., swap preview).
 */
export function computeSynergies(grid, relicMods = {}, previewItem = null) {
  let items = grid.items;
  if (Array.isArray(previewItem)) {
    const overrideIds = new Set(previewItem.map((it) => it.instanceId));
    items = [
      ...grid.items.filter((it) => !overrideIds.has(it.instanceId)),
      ...previewItem,
    ];
  } else if (previewItem) {
    items = [
      ...grid.items.filter((it) => it.instanceId !== previewItem.instanceId),
      previewItem,
    ];
  }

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
    const synergyTags = [];

    // Incoming buffs from orthogonal neighbors
    for (const neighbor of orthoNeighbors) {
      const nDef = getItemDef(neighbor.itemId);

      // Whetstone -> orthogonal adjacent weapons
      if (
        neighbor.itemId === 'whetstone' &&
        def.category === ITEM_CATEGORIES.WEAPON
      ) {
        const dBonus = getTierValue(nDef.damageBonus, neighbor.tier);
        const cBonus = getTierValue(nDef.critBonus, neighbor.tier);
        damageMult += dBonus;
        critChance += cBonus;
        synergyTags.push(`磨刀石 +${Math.round(dBonus * 100)}%伤/+${Math.round(cBonus * 100)}%暴`);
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
        synergyTags.push(`${nDef.name} +${Math.round(def.armorAdjDamageBonus * 100)}%伤`);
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
        const cFlat = getTierValue(nDef.counterDamage, neighbor.tier);
        blockCounterFlat += cFlat;
        blockCounterShieldRatio += nDef.counterShieldRatio;
        synergyTags.push(`塔盾 反伤+${cFlat}`);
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
          const hBonus = getTierValue(nDef.hasteBonus, neighbor.tier);
          hasteBonus += hBonus;
          synergyTags.push(`沙漏 加速+${Math.round(hBonus * 100)}%`);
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
        synergyTags.push(`邻接武器 暴击+${critStealGold}G`);
        for (const w of adjWeapons) {
          links.push({
            fromId: item.instanceId,
            toId: w.instanceId,
            type: 'money_crit',
            color: '#fbbf24',
            label: '赏金',
          });
        }
      } else {
        moneyPouchMode = 'wave_gold';
        waveGold = getTierValue(def.waveGold, item.tier);
        synergyTags.push(`独立生效 每波+${waveGold}G`);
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
      synergyCount: 0,
      synergyTags: mergeSynergyTags(synergyTags),
    });
  }

  // Second pass: count all active links (incoming + outgoing) and complete bidirectional synergy tags
  const outgoingCounts = new Map(); // fromId -> { whetstone, hourglass, armor_sword, tower_counter }
  const extraTagsById = new Map(); // instanceId -> string[]
  const pushExtraTag = (id, tag) => {
    if (!extraTagsById.has(id)) extraTagsById.set(id, []);
    extraTagsById.get(id).push(tag);
  };

  for (const link of links) {
    const fromStats = statsById.get(link.fromId);
    const toStats = statsById.get(link.toId);
    if (fromStats) fromStats.synergyCount += 1;
    if (toStats) toStats.synergyCount += 1;

    if (link.type === 'money_crit' && fromStats && toStats) {
      pushExtraTag(link.toId, `钱袋 暴击+${fromStats.critStealGold}G`);
    } else if (
      fromStats &&
      (link.type === 'whetstone' ||
        link.type === 'hourglass' ||
        link.type === 'armor_sword' ||
        link.type === 'tower_counter')
    ) {
      if (!outgoingCounts.has(link.fromId)) {
        outgoingCounts.set(link.fromId, {
          whetstone: 0,
          hourglass: 0,
          armor_sword: 0,
          tower_counter: 0,
        });
      }
      outgoingCounts.get(link.fromId)[link.type] += 1;
    }
  }

  for (const [fromId, counts] of outgoingCounts.entries()) {
    if (counts.whetstone > 0) pushExtraTag(fromId, `增幅武器×${counts.whetstone}`);
    if (counts.hourglass > 0) pushExtraTag(fromId, `加速邻接×${counts.hourglass}`);
    if (counts.armor_sword > 0) pushExtraTag(fromId, `增幅巨剑×${counts.armor_sword}`);
    if (counts.tower_counter > 0) pushExtraTag(fromId, `赋予反伤×${counts.tower_counter}`);
  }

  for (const [instanceId, extraTags] of extraTagsById.entries()) {
    const stats = statsById.get(instanceId);
    if (stats) {
      stats.synergyTags = mergeSynergyTags([...stats.synergyTags, ...extraTags]);
    }
  }

  return { statsById, links };
}
