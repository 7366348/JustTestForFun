import test from 'node:test';
import assert from 'node:assert/strict';

import { ITEM_LIST } from '../src/core/items.js';
import { RELICS } from '../src/core/relics.js';
import {
  ENEMY_ART_KINDS,
  ITEM_ART_IDS,
  RELIC_ART_IDS,
  THEME,
  getEnemySvg,
  getHeroSvg,
  getItemSvg,
  getRelicSvg,
  normalizeItemArtId,
  svgToDataUri,
} from '../src/ui/artAssets.js';
import { createSpriteCache } from '../src/ui/spriteCache.js';
import {
  drawAmbientEmbers,
  drawBar,
  drawBossMagicCircle,
  drawBronzeFrame,
  drawButton,
  drawCornerClasps,
  drawCrescentSlash,
  drawObsidianBackground,
  drawObsidianPanel,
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
} from '../src/ui/canvasUtils.js';
import {
  computeTileVisualMetrics,
  drawEnemyAvatar,
  drawHeroAvatar,
  drawItemIcon,
  drawPlacedItemTile,
  drawRelicEmblem,
} from '../src/ui/itemRenderer.js';
import { createFeedScene, FEED_COMBO_HITS, getFeedLayout } from '../scenes/feed.js';
import { createSoundEngine } from '../src/runtime/audio.js';

function assertValidSvg(svg, label) {
  assert.equal(typeof svg, 'string', `${label} SVG must be a string`);
  assert.ok(svg.includes('<svg ') && svg.includes('xmlns="http://www.w3.org/2000/svg"'), `${label} missing svg xmlns`);
  assert.ok(svg.includes('viewBox='), `${label} missing viewBox`);
  assert.ok(svg.trim().endsWith('</svg>'), `${label} must close </svg>`);
  const uri = svgToDataUri(svg);
  assert.ok(uri.startsWith('data:image/svg+xml;charset=utf-8,'), `${label} data URI prefix invalid`);
}

function createNoopCanvasCtx() {
  const grad = { addColorStop() {} };
  return {
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    arcTo() {},
    ellipse() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    roundRect() {},
    rect() {},
    clip() {},
    fill() {},
    stroke() {},
    fillRect() {},
    strokeRect() {},
    setLineDash() {},
    fillText() {},
    strokeText() {},
    drawImage() {},
    measureText: (s) => ({ width: String(s).length * 8 }),
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    shadowColor: '',
    shadowBlur: 0,
    font: '',
    textAlign: 'left',
    textBaseline: 'top',
    lineCap: 'butt',
    lineJoin: 'miter',
  };
}

test('All 9 core items (+ aliases), Hero, 8 enemy kinds, and 8 relics generate valid SVG art', () => {
  assert.equal(ITEM_ART_IDS.length, 9);
  for (const item of ITEM_LIST) {
    const svg = getItemSvg(item.id);
    assertValidSvg(svg, `item:${item.id}`);
  }

  // Alias support
  assert.equal(normalizeItemArtId('wood_shield'), 'wooden_shield');
  assert.equal(normalizeItemArtId('thorns_armor'), 'thornmail');
  assert.equal(normalizeItemArtId('coin_pouch'), 'money_pouch');
  assertValidSvg(getItemSvg('wood_shield'), 'alias:wood_shield');
  assertValidSvg(getItemSvg('thorns_armor'), 'alias:thorns_armor');
  assertValidSvg(getItemSvg('coin_pouch'), 'alias:coin_pouch');

  // Hero
  assertValidSvg(getHeroSvg(), 'hero:knight');

  // All 9 enemy kinds (including dedicated Wave 9 Blood-Moon Reaper)
  assert.equal(ENEMY_ART_KINDS.length, 9);
  for (const kind of ENEMY_ART_KINDS) {
    assertValidSvg(getEnemySvg(kind), `enemy:${kind}`);
  }

  // All 8 relics
  assert.equal(RELIC_ART_IDS.length, 8);
  for (const relic of RELICS) {
    assertValidSvg(getRelicSvg(relic.id), `relic:${relic.id}`);
  }

  // Theme palette sanity
  assert.equal(THEME.bgTop, '#0A0E17');
  assert.equal(THEME.bronze, '#9E7B4F');
  assert.equal(THEME.gold, '#F4C860');
  assert.equal(THEME.emerald, '#10B981');
});

test('Offscreen spriteCache degrades safely in Node and caches SVG sprites + surface textures in browser mode', () => {
  // 1. Node-safe degradation (no Image, no document)
  const nodeCache = createSpriteCache({ ImageCtor: null, createCanvas: () => null });
  assert.equal(nodeCache.getSvgSprite('item:short_sword', getItemSvg('short_sword')), null);
  assert.equal(nodeCache.getSurfaceTexture('dungeon_brick', 366, 142), null);
  nodeCache.preloadAllArtAssets();
  const nodeStats = nodeCache.getStats();
  assert.equal(nodeStats.total, 27); // 9 items + 1 hero + 9 enemies + 8 relics
  assert.equal(nodeStats.failed, 0);
  assert.equal(nodeStats.unsupported, 27);

  // 2. Simulated browser environment with mock Image & offscreen canvas
  let imageConstructCount = 0;
  let canvasConstructCount = 0;
  class MockImage {
    constructor() {
      imageConstructCount += 1;
      this.naturalWidth = 160;
      this.naturalHeight = 160;
      this.width = 160;
      this.height = 160;
      this.complete = false;
    }
    set src(val) {
      this._src = val;
      this.complete = true;
      if (typeof this.onload === 'function') this.onload();
    }
    get src() {
      return this._src;
    }
  }
  const mockCreateCanvas = (w, h) => {
    canvasConstructCount += 1;
    const ctx = createNoopCanvasCtx();
    return { width: w, height: h, getContext: () => ctx };
  };

  const browserCache = createSpriteCache({ ImageCtor: MockImage, createCanvas: mockCreateCanvas });
  browserCache.preloadAllArtAssets();
  const statsAfterPreload = browserCache.getStats();
  assert.equal(statsAfterPreload.total, 27);
  assert.equal(statsAfterPreload.loaded, 27);
  assert.equal(statsAfterPreload.failed, 0);
  assert.equal(imageConstructCount, 27);

  // Subsequent lookup hits cache without creating a new Image
  const swordBitmap = browserCache.getSvgSprite('item:short_sword', getItemSvg('short_sword'));
  assert.ok(swordBitmap, 'Expected cached offscreen bitmap for short_sword');
  assert.equal(imageConstructCount, 27);

  // Surface texture caching (dungeon_brick, leather_cell, wood_tray)
  const beforeSurfaces = canvasConstructCount;
  const brick1 = browserCache.getSurfaceTexture('dungeon_brick', 366, 142);
  const brick2 = browserCache.getSurfaceTexture('dungeon_brick', 366, 142);
  assert.ok(brick1 && brick1 === brick2, 'Surface texture should be cached by type+dimensions');
  assert.ok(browserCache.getSurfaceTexture('leather_cell', 50, 50));
  assert.ok(browserCache.getSurfaceTexture('wood_tray', 370, 150));
  assert.equal(canvasConstructCount - beforeSurfaces, 3);
  assert.equal(browserCache.getStats().surfaces, 3);

  // Clear cache
  browserCache.clear();
  assert.equal(browserCache.getStats().total, 0);
  assert.equal(browserCache.getStats().surfaces, 0);
});

test('Obsidian & Bronze visual helpers and item/character renderers degrade cleanly without throwing in Node', () => {
  const ctx = createNoopCanvasCtx();
  assert.doesNotThrow(() => {
    drawObsidianBackground(ctx, 390, 844, 1.2);
    drawBronzeFrame(ctx, 12, 68, 366, 142, 16, { surface: 'dungeon_brick', rivets: true });
    drawAmbientEmbers(ctx, 12, 68, 366, 142, 1.2, 8);
    drawStitchedLeatherCell(ctx, 60, 268, 50, 50, 8);
    drawButton(ctx, { x: 16, y: 746, w: 358, h: 56 }, '开始第 1 波战斗', {
      bg: THEME.emerald,
      bgEnd: '#059669',
      border: THEME.emeraldBright,
      bevelHeight: 4,
    });
    drawBar(ctx, 28, 164, 104, 13, 0.75, THEME.crimson);
    drawHeroAvatar(ctx, 80, 130, 27, { shield: 15, hitFlash: 0.2 });
    drawEnemyAvatar(ctx, { kind: 'boss', hitFlash: 0.1, enrageStacks: 1 }, 266, 130, 30);
    drawRelicEmblem(ctx, RELICS[0], 64, 280, 22);
    for (const item of ITEM_LIST) {
      drawItemIcon(ctx, item.id, 100, 100, 44);
      drawPlacedItemTile(ctx, { x: 60, y: 268, w: 54, h: 54 }, item.id, 3, {
        buffed: true,
        synergyCount: 2,
        ghostTag: '出售 +2G',
        time: 1.5,
      });
    }
  });
});

test('Round 4 Art Overhaul: vector icons, obsidian panels, standing SVGs without circular frames, no ¥, and enlarged tile icons', () => {
  const ctx = createNoopCanvasCtx();

  // No ¥ currency symbol in any item SVG
  for (const id of ITEM_ART_IDS) {
    const svg = getItemSvg(id);
    assert.ok(!svg.includes('¥'), `Item SVG ${id} must not contain ¥ symbol`);
  }

  // Hero and Enemy standing SVGs must not wrap characters in circular medallion frames
  assert.ok(!getHeroSvg().includes('r="74"'), 'Hero SVG should be standing without circular medallion frame');
  for (const kind of ENEMY_ART_KINDS) {
    const svg = getEnemySvg(kind);
    assert.ok(!svg.includes('r="72"') && !svg.includes('r="74"'), `Enemy SVG ${kind} should not have circular medallion frame`);
  }

  // Tile icons occupy >= 70% of cell dimension on 54px tiles
  const m1 = computeTileVisualMetrics({ x: 0, y: 0, w: 54, h: 54 }, 2, 1, 'short_sword', false, true);
  assert.ok(m1.iconSize / 54 >= 0.7, `Expected enlarged icon ratio >= 0.70, got ${(m1.iconSize / 54).toFixed(2)}`);

  // All Round 4 panels and pure-Canvas vector icons render cleanly without throwing
  assert.doesNotThrow(() => {
    drawObsidianPanel(ctx, 12, 68, 366, 142, 16, { surface: 'dungeon_brick' });
    drawCornerClasps(ctx, 54, 263, 282, 280, 9);
    drawVectorLock(ctx, 80, 300, 13);
    drawVectorSpeaker(ctx, 358, 40, 16, false);
    drawVectorSpeaker(ctx, 358, 40, 16, true);
    drawVectorBackArrow(ctx, 27, 40, 13);
    drawVectorRefresh(ctx, 306, 40, 15);
    drawVectorHeart(ctx, 150, 40, 12);
    drawVectorCoin(ctx, 227, 40, 12);
    drawVectorCrossedSwords(ctx, 30, 239, 14);
    drawVectorShield(ctx, 35, 191, 9.5);
    drawVectorSkull(ctx, 240, 191, 8.5);
    drawVectorFlame(ctx, 260, 191, 9);
    drawVectorCrown(ctx, 195, 237, 22);
    drawShapeMiniGrid(ctx, 24, 554, 2, 2, 4.4);
  });
});

test('Round 5+: High-detail 320x190 dark-fantasy Crimson Dragon Boss SVG, VFX helpers, Feed 4-hit burst/shatter state machine, and SFX', () => {
  const ctx = createNoopCanvasCtx();

  // 1. High-detail 320x190 3/4 Predatory Crimson Dragon Boss SVG structure (no thick 3.4px cartoon outline)
  const bossSvg = getEnemySvg('boss');
  assertValidSvg(bossSvg, 'enemy:boss:dark-fantasy');
  assert.ok(bossSvg.includes('viewBox="0 0 320 190"'), 'Crimson Dragon Boss SVG should use 320x190 wide canvas');
  assert.ok(!bossSvg.includes('stroke-width="3.4"'), 'Boss SVG must not use thick 3.4px cartoon outlines');
  assert.ok(bossSvg.includes('drWingMemL') && bossSvg.includes('drWingMemR'), 'Boss SVG should include asymmetric left and right bat wings');
  assert.ok(bossSvg.includes('drMoltenCore') && bossSvg.includes('drMawFire'), 'Boss SVG should include molten chest fissure and roaring maw fire');

  // 2. Round 5 VFX & forged button helpers render cleanly in Node
  assert.doesNotThrow(() => {
    drawCrescentSlash(ctx, 195, 492, 68, -0.5, 0.35, { flip: 1, thickness: 18 });
    drawBossMagicCircle(ctx, 195, 536, 80, 22, 1.4);
    drawBar(ctx, 40, 580, 310, 20, 0.4, '#DC2626', 'rgba(9,13,22,0.94)', 9, {
      trailRatio: 0.72,
      trailColor: '#FEF08A',
    });
    drawButton(ctx, { x: 36, y: 626, w: 318, h: 88 }, '放入强化并开战', {
      bg: THEME.moltenTop,
      bgEnd: THEME.moltenBot,
      border: THEME.gold,
      innerBorder: 'rgba(254, 240, 138, 0.32)',
      shimmerTime: 0.6,
      leftIcon: 'crossed_swords',
      subLabel: '一键连携暴击 · 4 段重斩秒杀猩红魔龙',
    });
    drawEnemyAvatar(ctx, { kind: 'boss', hitFlash: 0.2, enrageStacks: 1 }, 195, 492, 52, {
      time: 1.2,
      knockbackX: 12,
      knockbackY: -6,
      showMagicCircle: true,
      dissolveProgress: 0.45,
    });
  });

  // 3. Feed 4-hit burst -> shatter -> victory state machine + HCI layout invariants
  const feedLayout = getFeedLayout();
  assert.ok(feedLayout.primaryBtn.w >= 88 && feedLayout.primaryBtn.h >= 88, 'Feed primaryBtn >= 88x88');
  assert.ok(feedLayout.detailBtn.w >= 88 && feedLayout.detailBtn.h >= 88, 'Feed victory detailBtn >= 88x88');
  assert.ok(feedLayout.resetBtn.w >= 88 && feedLayout.resetBtn.h >= 88, 'Feed resetBtn >= 88x88');
  assert.ok(feedLayout.detailBtn.x - (feedLayout.resetBtn.x + feedLayout.resetBtn.w) >= 8, 'Feed resetBtn & detailBtn gap >= 8px');
  assert.equal(FEED_COMBO_HITS.length, 4, 'Feed showcase should have 4 escalating hits');

  const playedSfx = [];
  const mockAudio = {
    play: (name, opts) => playedSfx.push({ name, opts }),
    isMuted: () => false,
    toggleMute: () => false,
  };
  let enteredDetail = false;
  const feed = createFeedScene({
    switchScene: (name) => {
      if (name === 'detail') enteredDetail = true;
    },
    audio: mockAudio,
  });
  feed.onEnter();
  feed.render(ctx, { logicalWidth: 390, logicalHeight: 844 });
  assert.equal(feed.getStateSnapshot().phase, 'idle');

  // Trigger via primary CTA click
  feed.onPointerDown({ x: feedLayout.primaryBtn.x + 40, y: feedLayout.primaryBtn.y + 40 });
  assert.equal(feed.getStateSnapshot().phase, 'flying');

  // Step through flying -> synergy -> 4-hit combat -> shatter -> victory
  const seenPhases = new Set(['flying']);
  for (let i = 0; i < 120; i += 1) {
    feed.update(0.03);
    seenPhases.add(feed.getStateSnapshot().phase);
  }
  assert.ok(seenPhases.has('synergy'), 'Feed should enter synergy phase');
  assert.ok(seenPhases.has('combat'), 'Feed should enter combat phase');
  assert.ok(seenPhases.has('shatter'), 'Feed should enter Boss shatter dissolve phase');
  assert.equal(feed.getStateSnapshot().phase, 'victory', 'Feed should reach victory phase');
  assert.equal(feed.getStateSnapshot().bossHp, 0);
  assert.equal(feed.getStateSnapshot().comboCount, 4);
  assert.equal(feed.getStateSnapshot().totalDamage, 330);
  assert.equal(feed.getStateSnapshot().dissolveProgress, 1);

  assert.ok(playedSfx.some((e) => e.name === 'synergy_burst'), 'Should play synergy_burst SFX');
  assert.equal(playedSfx.filter((e) => e.name === 'heavy_slash').length, 4, 'Should play 4 heavy_slash SFX');
  assert.ok(playedSfx.some((e) => e.name === 'boss_shatter'), 'Should play boss_shatter SFX');
  assert.ok(playedSfx.some((e) => e.name === 'victory'), 'Should play victory SFX');

  // Clicking victory CTA enters Detail
  feed.onPointerDown({ x: feedLayout.detailBtn.x + 40, y: feedLayout.detailBtn.y + 40 });
  assert.equal(enteredDetail, true);

  // 4. Web Audio engine safely handles new Round 5 SFX in Node
  const sound = createSoundEngine();
  sound.unlock();
  assert.doesNotThrow(() => {
    sound.play('synergy_burst');
    sound.play('heavy_slash', { combo: 1 });
    sound.play('heavy_slash', { combo: 4 });
    sound.play('boss_shatter');
  });
});
