import { MAX_TIER, getItemDef, getItemDimensions } from './items.js';

export const GRID_SIZE = 5;

const ORTHO_DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

export function createGrid(initialUnlocked = null) {
  const unlocked = Array.from({ length: GRID_SIZE }, (_, r) =>
    Array.from({ length: GRID_SIZE }, (_, c) => {
      if (initialUnlocked) {
        return Boolean(initialUnlocked[r]?.[c]);
      }
      return r >= 1 && r <= 3 && c >= 1 && c <= 3;
    })
  );

  return {
    size: GRID_SIZE,
    unlocked,
    items: [],
    nextInstanceId: 1,
  };
}

export function inBounds(r, c, size = GRID_SIZE) {
  return r >= 0 && r < size && c >= 0 && c < size;
}

export function isCellUnlocked(grid, r, c) {
  return inBounds(r, c, grid.size) && Boolean(grid.unlocked[r][c]);
}

export function getUnlockableCells(grid) {
  const result = [];
  for (let r = 0; r < grid.size; r += 1) {
    for (let c = 0; c < grid.size; c += 1) {
      if (grid.unlocked[r][c]) continue;
      const adjacentUnlocked = ORTHO_DIRS.some(([dr, dc]) =>
        isCellUnlocked(grid, r + dr, c + dc)
      );
      if (adjacentUnlocked) {
        result.push({ row: r, col: c });
      }
    }
  }
  return result;
}

export function canUnlockCell(grid, r, c) {
  if (!inBounds(r, c, grid.size) || grid.unlocked[r][c]) {
    return false;
  }
  return ORTHO_DIRS.some(([dr, dc]) => isCellUnlocked(grid, r + dr, c + dc));
}

export function unlockCell(grid, r, c) {
  if (!canUnlockCell(grid, r, c)) {
    return false;
  }
  grid.unlocked[r][c] = true;
  return true;
}

export function getCellsForPlacement(itemId, row, col, rotated = false) {
  const { width, height } = getItemDimensions(itemId, rotated);
  const cells = [];
  for (let dr = 0; dr < height; dr += 1) {
    for (let dc = 0; dc < width; dc += 1) {
      cells.push({ row: row + dr, col: col + dc });
    }
  }
  return cells;
}

export function getItemCells(placedItem) {
  return getCellsForPlacement(
    placedItem.itemId,
    placedItem.row,
    placedItem.col,
    placedItem.rotated
  );
}

function matchesIgnore(instanceId, ignoreInstanceId) {
  if (ignoreInstanceId == null) return false;
  if (typeof ignoreInstanceId === 'object') {
    if (ignoreInstanceId instanceof Set) return ignoreInstanceId.has(instanceId);
    if (Array.isArray(ignoreInstanceId)) return ignoreInstanceId.includes(instanceId);
  }
  return instanceId === ignoreInstanceId;
}

export function getItemAtCell(grid, r, c, ignoreInstanceId = null) {
  for (const item of grid.items) {
    if (matchesIgnore(item.instanceId, ignoreInstanceId)) continue;
    const cells = getItemCells(item);
    if (cells.some((cell) => cell.row === r && cell.col === c)) {
      return item;
    }
  }
  return null;
}

export function getOverlappingItems(grid, itemId, row, col, rotated = false, ignoreInstanceId = null) {
  const cells = getCellsForPlacement(itemId, row, col, rotated);
  const found = new Map();
  for (const cell of cells) {
    const existing = getItemAtCell(grid, cell.row, cell.col, ignoreInstanceId);
    if (existing) {
      found.set(existing.instanceId, existing);
    }
  }
  return Array.from(found.values());
}

export function findMergeTarget(
  grid,
  itemId,
  tier,
  row,
  col,
  rotated = false,
  ignoreInstanceId = null
) {
  if (tier >= MAX_TIER) return null;
  const overlapping = getOverlappingItems(
    grid,
    itemId,
    row,
    col,
    rotated,
    ignoreInstanceId
  );
  if (overlapping.length !== 1) return null;
  const target = overlapping[0];
  if (target.itemId === itemId && target.tier === tier && target.tier < MAX_TIER) {
    return target;
  }
  return null;
}

export function findMergeableBagItems(grid, itemId, tier, ignoreInstanceId = null) {
  if (!grid || !itemId || tier >= MAX_TIER) return [];
  return grid.items.filter(
    (it) =>
      it.itemId === itemId &&
      it.tier === tier &&
      it.tier < MAX_TIER &&
      !matchesIgnore(it.instanceId, ignoreInstanceId)
  );
}

export function canPlaceItem(
  grid,
  itemId,
  row,
  col,
  rotated = false,
  ignoreInstanceId = null
) {
  getItemDef(itemId);
  const cells = getCellsForPlacement(itemId, row, col, rotated);
  for (const cell of cells) {
    if (!inBounds(cell.row, cell.col, grid.size)) {
      return { ok: false, reason: 'out_of_bounds' };
    }
    if (!grid.unlocked[cell.row][cell.col]) {
      return { ok: false, reason: 'locked' };
    }
    const existing = getItemAtCell(grid, cell.row, cell.col, ignoreInstanceId);
    if (existing) {
      return { ok: false, reason: 'occupied', conflict: existing };
    }
  }
  return { ok: true, reason: 'valid' };
}

/**
 * Checks whether moving an existing bag item to (row, col, rotated) can directly swap
 * with a single overlapping bag item by relocating that item into the vacated space.
 */
export function findSwapTarget(grid, instanceId, row, col, rotated = null) {
  const item = grid.items.find((it) => it.instanceId === instanceId);
  if (!item) return null;

  const targetRotated = rotated === null ? item.rotated : Boolean(rotated);

  // If this would be a valid merge, merge takes precedence over swap
  if (
    findMergeTarget(
      grid,
      item.itemId,
      item.tier,
      row,
      col,
      targetRotated,
      instanceId
    )
  ) {
    return null;
  }

  const overlapping = getOverlappingItems(
    grid,
    item.itemId,
    row,
    col,
    targetRotated,
    instanceId
  );
  if (overlapping.length !== 1) return null;

  const other = overlapping[0];
  const ignoreBoth = new Set([instanceId, other.instanceId]);

  // Moving item must fit cleanly at target when ignoring both items
  const movingCheck = canPlaceItem(
    grid,
    item.itemId,
    row,
    col,
    targetRotated,
    ignoreBoth
  );
  if (!movingCheck.ok) return null;

  const newMovingCells = getCellsForPlacement(item.itemId, row, col, targetRotated);
  const newMovingSet = new Set(newMovingCells.map((c) => `${c.row},${c.col}`));

  // Try placing the displaced item at the moving item's original anchor first,
  // then any cell in the moving item's original footprint (preserving orientation first, then rotated).
  const oldCells = getItemCells(item);
  const candidateAnchors = [{ row: item.row, col: item.col }];
  for (const c of oldCells) {
    if (c.row !== item.row || c.col !== item.col) {
      candidateAnchors.push({ row: c.row, col: c.col });
    }
  }

  const orientations = [other.rotated, !other.rotated];
  for (const otherRot of orientations) {
    for (const anchor of candidateAnchors) {
      const otherCheck = canPlaceItem(
        grid,
        other.itemId,
        anchor.row,
        anchor.col,
        otherRot,
        ignoreBoth
      );
      if (!otherCheck.ok) continue;

      const otherCells = getCellsForPlacement(other.itemId, anchor.row, anchor.col, otherRot);
      const overlapsMoving = otherCells.some((c) => newMovingSet.has(`${c.row},${c.col}`));
      if (!overlapsMoving) {
        return {
          target: other,
          targetNewRow: anchor.row,
          targetNewCol: anchor.col,
          targetNewRotated: otherRot,
        };
      }
    }
  }

  return null;
}

export function placeItem(grid, { itemId, tier = 1, row, col, rotated = false, allowMerge = true }) {
  if (allowMerge) {
    const mergeTarget = findMergeTarget(grid, itemId, tier, row, col, rotated);
    if (mergeTarget) {
      mergeTarget.tier = Math.min(MAX_TIER, mergeTarget.tier + 1);
      return { ok: true, merged: true, item: mergeTarget };
    }
  }

  const check = canPlaceItem(grid, itemId, row, col, rotated);
  if (!check.ok) {
    return { ok: false, merged: false, reason: check.reason };
  }

  const placed = {
    instanceId: grid.nextInstanceId++,
    itemId,
    tier,
    row,
    col,
    rotated: Boolean(rotated),
  };
  grid.items.push(placed);
  return { ok: true, merged: false, item: placed };
}

export function removeItem(grid, instanceId) {
  const idx = grid.items.findIndex((it) => it.instanceId === instanceId);
  if (idx === -1) return null;
  const [removed] = grid.items.splice(idx, 1);
  return removed;
}

export function moveItem(grid, instanceId, row, col, rotated = null) {
  const item = grid.items.find((it) => it.instanceId === instanceId);
  if (!item) return { ok: false, reason: 'not_found' };

  const targetRotated = rotated === null ? item.rotated : Boolean(rotated);

  const mergeTarget = findMergeTarget(
    grid,
    item.itemId,
    item.tier,
    row,
    col,
    targetRotated,
    instanceId
  );
  if (mergeTarget) {
    mergeTarget.tier = Math.min(MAX_TIER, mergeTarget.tier + 1);
    removeItem(grid, instanceId);
    return { ok: true, merged: true, swapped: false, item: mergeTarget };
  }

  const check = canPlaceItem(
    grid,
    item.itemId,
    row,
    col,
    targetRotated,
    instanceId
  );
  if (check.ok) {
    item.row = row;
    item.col = col;
    item.rotated = targetRotated;
    return { ok: true, merged: false, swapped: false, item };
  }

  const swapPlan = findSwapTarget(grid, instanceId, row, col, targetRotated);
  if (swapPlan) {
    item.row = row;
    item.col = col;
    item.rotated = targetRotated;
    swapPlan.target.row = swapPlan.targetNewRow;
    swapPlan.target.col = swapPlan.targetNewCol;
    swapPlan.target.rotated = swapPlan.targetNewRotated;
    return {
      ok: true,
      merged: false,
      swapped: true,
      item,
      swappedWith: swapPlan.target,
    };
  }

  return { ok: false, merged: false, swapped: false, reason: check.reason };
}

export function rotateItem(grid, instanceId) {
  const item = grid.items.find((it) => it.instanceId === instanceId);
  if (!item) return { ok: false, reason: 'not_found' };
  const def = getItemDef(item.itemId);
  if (def.width === def.height) {
    return { ok: true, item, unchanged: true };
  }
  const nextRotated = !item.rotated;
  const offsets = [
    [0, 0],
    [0, -1],
    [-1, 0],
    [0, 1],
    [1, 0],
    [-1, -1],
    [1, -1],
  ];
  for (const [dr, dc] of offsets) {
    const nr = item.row + dr;
    const nc = item.col + dc;
    const check = canPlaceItem(grid, item.itemId, nr, nc, nextRotated, instanceId);
    if (check.ok) {
      item.row = nr;
      item.col = nc;
      item.rotated = nextRotated;
      return { ok: true, item };
    }
  }
  return { ok: false, reason: 'no_space' };
}

export function getUnlockedCount(grid) {
  let count = 0;
  for (let r = 0; r < grid.size; r += 1) {
    for (let c = 0; c < grid.size; c += 1) {
      if (grid.unlocked[r][c]) count += 1;
    }
  }
  return count;
}

export function getLockedCount(grid) {
  return Math.max(0, grid.size * grid.size - getUnlockedCount(grid));
}
