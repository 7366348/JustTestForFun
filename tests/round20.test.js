import test from 'node:test';
import assert from 'node:assert/strict';

import { ITEMS, ITEM_LIST } from '../src/core/items.js';
import {
  ENEMY_ART_KINDS,
  ITEM_ART_IDS,
  RELIC_ART_IDS,
  getEnemySvg,
  getHeroSvg,
  getItemSvg,
  getRelicSvg,
} from '../src/ui/artAssets.js';
import { spriteCache } from '../src/ui/spriteCache.js';
import { computeTileVisualMetrics, drawItemIcon } from '../src/ui/itemRenderer.js';
import { getDetailLayout, getShopCardVisualLayout } from '../scenes/detail.js';

function parseSvgDims(svg) {
  const vbMatch = /viewBox="([^"]+)"/.exec(svg);
  const wMatch = /width="([^"]+)"/.exec(svg);
  const hMatch = /height="([^"]+)"/.exec(svg);
  assert.ok(vbMatch, 'SVG must define viewBox');
  assert.ok(wMatch && hMatch, 'SVG must define width and height');
  const vb = vbMatch[1].trim().split(/\s+/).map(Number);
  assert.equal(vb.length, 4, 'viewBox must have 4 numeric values');
  const width = Number(wMatch[1]);
  const height = Number(hMatch[1]);
  assert.ok(Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0);
  return { vb, width, height };
}

test('Round 20 #1: All 27 SVGs have valid markup, matching viewBox/width/height aspect ratio, unique IDs, and no dangling url(#...) refs', () => {
  const allSvgs = [
    ...ITEM_ART_IDS.map((id) => [`item:${id}`, getItemSvg(id)]),
    ['hero:knight', getHeroSvg()],
    ...ENEMY_ART_KINDS.map((kind) => [`enemy:${kind}`, getEnemySvg(kind)]),
    ...RELIC_ART_IDS.map((id) => [`relic:${id}`, getRelicSvg(id)]),
  ];
  assert.equal(allSvgs.length, 27);

  for (const [label, svg] of allSvgs) {
    assert.equal(typeof svg, 'string', `${label} must be a string`);
    assert.ok(svg.trim().startsWith('<svg ') && svg.includes('xmlns="http://www.w3.org/2000/svg"'), `${label} must be a valid <svg>`);
    assert.ok(svg.trim().endsWith('</svg>'), `${label} must close </svg>`);

    const { vb, width, height } = parseSvgDims(svg);
    const vbRatio = vb[2] / vb[3];
    const whRatio = width / height;
    assert.ok(
      Math.abs(vbRatio - whRatio) < 0.001,
      `${label} viewBox ratio (${vbRatio.toFixed(4)}) must match width/height ratio (${whRatio.toFixed(4)})`
    );

    const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    const uniqueIds = new Set(ids);
    assert.equal(uniqueIds.size, ids.length, `${label} contains duplicate SVG ids: ${ids.join(', ')}`);

    const refs = [...svg.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]);
    for (const ref of refs) {
      assert.ok(uniqueIds.has(ref), `${label} has dangling url(#${ref}) reference`);
    }
  }
});

test('Round 20 #2: wooden_shield SVG is a 180x120 dark-ink medieval war shield with oak planks, iron frame, and umbo boss', () => {
  const svg = getItemSvg('wooden_shield');
  const { vb, width, height } = parseSvgDims(svg);
  assert.deepEqual(vb, [0, 0, 180, 120]);
  assert.equal(width, 180);
  assert.equal(height, 120);
  assert.ok(svg.includes('fill="#090D16"'), 'wooden_shield must include thick #090D16 dark-ink outer rim');
  assert.ok(svg.includes('id="wsBoss"') && svg.includes('url(#wsBoss)'), 'wooden_shield must include 3D umbo boss gradient');
  assert.ok(svg.includes('id="wsOak"') && svg.includes('id="wsIron"'), 'wooden_shield must include oak and forged iron materials');
  assert.ok(!svg.includes('<ellipse'), 'wooden_shield should use a faceted/curved war shield path instead of a flat ellipse');
});

test('Round 20 #3: enemy:reaper rpMoon circle and blood-moon arc stay strictly within 0..180 top safe bounds', () => {
  const svg = getEnemySvg('reaper');
  const { vb } = parseSvgDims(svg);
  assert.deepEqual(vb, [0, 0, 180, 180]);

  const moonCircle = /<circle\b[^>]*fill="url\(#rpMoon\)"[^>]*>/.exec(svg);
  assert.ok(moonCircle, 'enemy:reaper must contain rpMoon circle');
  const cx = Number(/cx="([^"]+)"/.exec(moonCircle[0])?.[1]);
  const cy = Number(/cy="([^"]+)"/.exec(moonCircle[0])?.[1]);
  const r = Number(/r="([^"]+)"/.exec(moonCircle[0])?.[1]);
  assert.ok(cy - r >= 0, `rpMoon top edge (cy - r = ${cy - r}) must be >= 0`);
  assert.ok(cy + r <= 180, `rpMoon bottom edge (cy + r = ${cy + r}) must be <= 180`);
  assert.ok(cx - r >= 0 && cx + r <= 180, `rpMoon horizontal span (${cx - r}..${cx + r}) must stay within 0..180`);

  // Ensure blood-moon upper arc uses short arc (large-arc-flag=0) so it never loops above y=0
  assert.ok(!/A\d+,\d+\s+0\s+1,1/.test(svg), 'enemy:reaper moon arc must not use large-arc-flag=1 that overflows y < 0');
});

test('Round 20 #4: drawItemIcon preserves exact native aspect ratio (<1% error) for all 9 items and supports uniform maxWidth/maxHeight fitting', () => {
  const prevImage = globalThis.Image;
  const draws = [];

  class MockSvgImage {
    constructor() {
      this.naturalWidth = 160;
      this.naturalHeight = 160;
      this.width = 160;
      this.height = 160;
      this.complete = false;
    }
    set src(val) {
      this._src = val;
      const decoded = decodeURIComponent(val.replace(/^data:image\/svg\+xml;charset=utf-8,/, ''));
      const w = Number(/width="([^"]+)"/.exec(decoded)?.[1] || 160);
      const h = Number(/height="([^"]+)"/.exec(decoded)?.[1] || 160);
      this.naturalWidth = w;
      this.naturalHeight = h;
      this.width = w;
      this.height = h;
      this.complete = true;
      if (typeof this.onload === 'function') this.onload();
    }
    get src() {
      return this._src;
    }
  }

  const mockCtx = {
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    drawImage(sprite, x, y, w, h) {
      draws.push({ natW: sprite.width, natH: sprite.height, x, y, w, h });
    },
  };

  try {
    spriteCache.clear();
    globalThis.Image = MockSvgImage;

    for (const item of ITEM_LIST) {
      draws.length = 0;
      drawItemIcon(mockCtx, item.id, 100, 100, 44);
      assert.equal(draws.length, 1, `Expected drawImage call for ${item.id}`);
      const d = draws[0];
      const expectedRatio = d.natW / d.natH;
      const actualRatio = d.w / d.h;
      const relErr = Math.abs(actualRatio - expectedRatio) / expectedRatio;
      assert.ok(
        relErr < 0.01,
        `${item.id} aspect ratio distorted: expected ${expectedRatio.toFixed(4)}, got ${actualRatio.toFixed(4)} (err ${(relErr * 100).toFixed(2)}%)`
      );

      // Verify optional maxWidth / maxHeight also preserves exact aspect ratio
      draws.length = 0;
      drawItemIcon(mockCtx, item.id, 100, 100, 60, { maxWidth: 42, maxHeight: 48 });
      assert.equal(draws.length, 1);
      const fitted = draws[0];
      assert.ok(fitted.w <= 42.001 && fitted.h <= 48.001, `${item.id} maxWidth/maxHeight clamp violated`);
      const fittedRatio = fitted.w / fitted.h;
      assert.ok(
        Math.abs(fittedRatio - expectedRatio) / expectedRatio < 0.01,
        `${item.id} fitted aspect ratio distorted: expected ${expectedRatio.toFixed(4)}, got ${fittedRatio.toFixed(4)}`
      );
    }

    // Also verify computeTileVisualMetrics never introduces non-uniform scale across all 9 items (unrotated & rotated)
    for (const item of ITEM_LIST) {
      const rectNormal = { x: 0, y: 0, w: item.width * 54, h: item.height * 54 };
      const rectRot = { x: 0, y: 0, w: item.height * 54, h: item.width * 54 };
      const mNorm = computeTileVisualMetrics(rectNormal, 2, 1, item.id, false, true);
      const mRot = computeTileVisualMetrics(rectRot, 2, 1, item.id, true, true);
      assert.equal(mNorm.iconScaleX, mNorm.iconScaleY, `${item.id} normal tile must scale uniformly`);
      assert.equal(mRot.iconScaleX, mRot.iconScaleY, `${item.id} rotated tile must scale uniformly`);
    }
  } finally {
    spriteCache.clear();
    if (prevImage === undefined) {
      delete globalThis.Image;
    } else {
      globalThis.Image = prevImage;
    }
  }
});

test('Round 20 #5: Pre-rotated 2★/3★ wooden_shield shop card icon stays strictly above star plaque and below card top', () => {
  const layout = getDetailLayout();
  const card = layout.shopCards[0];

  for (const tier of [2, 3]) {
    const visRot = getShopCardVisualLayout(card, ITEMS.wooden_shield, tier, true);
    assert.ok(visRot.plaqueRect, `${tier}★ wooden_shield must have star plaque`);
    // wooden_shield native aspect is 180:120 = 1.5; when rotated -90 deg, visual height is drawW = iconSize * 1.06 * 1.5
    const visualH = visRot.iconSize * 1.06 * 1.5;
    const iconTop = visRot.iconCy - visualH / 2;
    const iconBottom = visRot.iconCy + visualH / 2;
    assert.ok(
      iconTop >= card.y + 4,
      `${tier}★ rotated wooden_shield top (${iconTop.toFixed(1)}) must clear card top (${card.y})`
    );
    assert.ok(
      iconBottom < visRot.plaqueRect.y,
      `${tier}★ rotated wooden_shield bottom (${iconBottom.toFixed(1)}) must stay strictly above plaqueRect.y (${visRot.plaqueRect.y})`
    );
  }

  // Backward compatibility: default rotated = false still matches unrotated landscape sizing
  const visUnrot = getShopCardVisualLayout(card, ITEMS.wooden_shield, 2);
  const visRot = getShopCardVisualLayout(card, ITEMS.wooden_shield, 2, true);
  assert.ok(visRot.iconSize < visUnrot.iconSize, 'Pre-rotated 2★ wooden_shield should shrink iconSize to avoid overlapping star plaque');
});
