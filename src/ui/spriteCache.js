// Offscreen Texture & SVG Bitmap Cache Engine
// Zero external dependencies; non-blocking async decode in browsers and 100% Node-safe degradation.

import {
  ENEMY_ART_KINDS,
  ITEM_ART_IDS,
  RELIC_ART_IDS,
  THEME,
  getEnemySvg,
  getHeroSvg,
  getItemSvg,
  getRelicSvg,
  svgToDataUri,
} from './artAssets.js';

function createOffscreenCanvas(width, height) {
  if (typeof document === 'undefined' || !document.createElement) {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

function renderDungeonBrickTexture(ctx, w, h) {
  // Deep obsidian dungeon masonry backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0D121D');
  bg.addColorStop(0.55, '#131926');
  bg.addColorStop(1, '#090D16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const brickH = 18;
  const brickW = 36;
  const rows = Math.ceil(h / brickH) + 1;
  const cols = Math.ceil(w / brickW) + 2;

  for (let r = 0; r < rows; r += 1) {
    const offsetX = r % 2 === 0 ? 0 : -brickW / 2;
    for (let c = 0; c < cols; c += 1) {
      const bx = offsetX + c * brickW;
      const by = r * brickH;
      const hash = ((r * 73 + c * 37) % 19) / 19;
      const shade = Math.round(16 + hash * 12);
      ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 12})`;
      ctx.fillRect(bx + 1, by + 1, brickW - 2, brickH - 2);

      // Subtle top stone chisel highlight & bottom shadow
      ctx.fillStyle = 'rgba(148, 163, 184, 0.05)';
      ctx.fillRect(bx + 1, by + 1, brickW - 2, 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(bx + 1, by + brickH - 2, brickW - 2, 1.5);
    }
  }

  // Subtle floor stone horizon line
  const floorY = Math.round(h * 0.72);
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
  floorGrad.addColorStop(0, 'rgba(7, 9, 14, 0.2)');
  floorGrad.addColorStop(1, 'rgba(5, 7, 12, 0.78)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, w, h - floorY);
}

function renderLeatherCellTexture(ctx, w, h) {
  // Stitched dark leather backpack cell (#1B212E)
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, THEME.leatherCellDeep);
  grad.addColorStop(0.28, THEME.leatherCell);
  grad.addColorStop(1, '#202736');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle leather pebble grain
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  for (let y = 3; y < h - 3; y += 6) {
    for (let x = 3; x < w - 3; x += 6) {
      if (((x * 13 + y * 7) % 5) === 0) {
        ctx.fillRect(x, y, 2, 1.5);
      }
    }
  }

  // Recessed top inner shadow
  const innerShadow = ctx.createLinearGradient(0, 0, 0, 8);
  innerShadow.addColorStop(0, 'rgba(0, 0, 0, 0.45)');
  innerShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = innerShadow;
  ctx.fillRect(0, 0, w, 8);

  // Subtle bottom lip highlight
  ctx.fillStyle = 'rgba(244, 200, 96, 0.08)';
  ctx.fillRect(2, h - 2, w - 4, 1.5);

  // 1px antique bronze dashed stitching
  ctx.save();
  ctx.strokeStyle = THEME.leatherStitch;
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.strokeRect(4.5, 4.5, w - 9, h - 9);
  ctx.restore();
}

function renderWoodTrayTexture(ctx, w, h) {
  // Deep-carved dark wood-grain shop tray (#161B26)
  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, '#121620');
  base.addColorStop(0.5, THEME.woodTray);
  base.addColorStop(1, '#0F131B');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // Horizontal carved wood fibers
  for (let y = 4; y < h; y += 5) {
    const alpha = 0.03 + ((y * 17) % 7) * 0.008;
    ctx.strokeStyle = y % 10 === 0 ? `rgba(158, 123, 79, ${alpha})` : `rgba(0, 0, 0, ${alpha * 2.4})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(w * 0.33, y + ((y % 3) - 1) * 1.4, w * 0.66, y - ((y % 3) - 1) * 1.2, w, y);
    ctx.stroke();
  }

  // Top recessed shelf shadow
  const topShadow = ctx.createLinearGradient(0, 0, 0, 14);
  topShadow.addColorStop(0, 'rgba(0, 0, 0, 0.5)');
  topShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(0, 0, w, 14);
}

export function createSpriteCache({ ImageCtor = null, createCanvas = createOffscreenCanvas } = {}) {
  const sprites = new Map(); // key -> { status: 'loading'|'loaded'|'error'|'unsupported', image, bitmap }
  const surfaces = new Map(); // key -> offscreen canvas

  function resolveImageCtor() {
    if (ImageCtor) return ImageCtor;
    return typeof Image !== 'undefined' ? Image : null;
  }

  function getSvgSprite(key, svgString) {
    if (!key || !svgString) return null;
    const existing = sprites.get(key);
    if (existing) {
      if (existing.status === 'loaded') {
        return existing.bitmap || existing.image;
      }
      return null;
    }

    const Img = resolveImageCtor();
    if (!Img) {
      sprites.set(key, { status: 'unsupported', image: null, bitmap: null });
      return null;
    }

    const entry = { status: 'loading', image: null, bitmap: null };
    sprites.set(key, entry);

    try {
      const img = new Img();
      entry.image = img;
      img.onload = () => {
        entry.status = 'loaded';
        // Rasterize to 2x offscreen canvas for fast, crisp Canvas 2D blitting
        const nw = img.naturalWidth || img.width || 160;
        const nh = img.naturalHeight || img.height || 160;
        const off = createCanvas(nw, nh);
        if (off) {
          const octx = off.getContext('2d');
          if (octx) {
            octx.drawImage(img, 0, 0, nw, nh);
            entry.bitmap = off;
          }
        }
      };
      img.onerror = () => {
        entry.status = 'error';
      };
      img.src = svgToDataUri(svgString);
      // Support synchronous mock Image implementations in unit tests
      if (img.complete && (img.naturalWidth > 0 || img.width > 0)) {
        entry.status = 'loaded';
        return entry.bitmap || img;
      }
    } catch {
      entry.status = 'error';
    }
    return null;
  }

  function getSurfaceTexture(type, width, height) {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    const key = `${type}:${w}x${h}`;
    if (surfaces.has(key)) {
      return surfaces.get(key);
    }
    const canvas = createCanvas(w, h);
    if (!canvas) {
      return null;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return null;
    }
    if (type === 'dungeon_brick') {
      renderDungeonBrickTexture(ctx, w, h);
    } else if (type === 'leather_cell') {
      renderLeatherCellTexture(ctx, w, h);
    } else if (type === 'wood_tray') {
      renderWoodTrayTexture(ctx, w, h);
    }
    surfaces.set(key, canvas);
    return canvas;
  }

  function preloadAllArtAssets() {
    for (const id of ITEM_ART_IDS) {
      getSvgSprite(`item:${id}`, getItemSvg(id));
    }
    getSvgSprite('hero:knight', getHeroSvg());
    for (const kind of ENEMY_ART_KINDS) {
      getSvgSprite(`enemy:${kind}`, getEnemySvg(kind));
    }
    for (const relicId of RELIC_ART_IDS) {
      getSvgSprite(`relic:${relicId}`, getRelicSvg(relicId));
    }
  }

  function getStats() {
    let loaded = 0;
    let pending = 0;
    let failed = 0;
    let unsupported = 0;
    for (const entry of sprites.values()) {
      if (entry.status === 'loaded') loaded += 1;
      else if (entry.status === 'loading') pending += 1;
      else if (entry.status === 'error') failed += 1;
      else unsupported += 1;
    }
    return {
      total: sprites.size,
      loaded,
      pending,
      failed,
      unsupported,
      surfaces: surfaces.size,
    };
  }

  function clear() {
    sprites.clear();
    surfaces.clear();
  }

  return {
    getSvgSprite,
    getSurfaceTexture,
    preloadAllArtAssets,
    getStats,
    clear,
  };
}

export const spriteCache = createSpriteCache();

export function preloadAllArtAssets() {
  spriteCache.preloadAllArtAssets();
}
