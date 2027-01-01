import { THEME } from './artAssets.js';
import { spriteCache } from './spriteCache.js';

export const FONT_FAMILY =
  '"PingFang SC", "Noto Sans CJK SC", "WenQuanYi Micro Hei", "Microsoft YaHei", system-ui, sans-serif';

export function font(size, weight = '600') {
  return `${weight} ${size}px ${FONT_FAMILY}`;
}

export function roundRectPath(ctx, x, y, w, h, r = 10) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function fillRoundRect(ctx, x, y, w, h, r, fillStyle, strokeStyle = null, lineWidth = 1.5) {
  roundRectPath(ctx, x, y, w, h, r);
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function pointInRect(x, y, rect) {
  if (!rect) return false;
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function drawRivet(ctx, cx, cy, r = 2.6) {
  ctx.save();
  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.arc(cx + 0.6, cy + 0.9, r, 0, Math.PI * 2);
  ctx.fill();

  // 3D bronze stud
  const grad = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.15, cx, cy, r);
  grad.addColorStop(0, THEME.goldBright);
  grad.addColorStop(0.55, THEME.bronze);
  grad.addColorStop(1, THEME.bronzeDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBronzeFrame(ctx, x, y, w, h, radius = 14, options = {}) {
  const {
    fill = 'rgba(13, 17, 26, 0.94)',
    surface = null, // 'dungeon_brick' | 'wood_tray' | null
    border = THEME.bronze,
    borderDark = THEME.bronzeDark,
    lineWidth = 1.6,
    rivets = true,
    rivetInset = 8,
    rivetRadius = 2.4,
    topHighlight = true,
  } = options;

  ctx.save();
  // Outer drop shadow for depth
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();

  // Optional offscreen pre-rendered surface texture clipped inside frame
  if (surface) {
    const tex = spriteCache.getSurfaceTexture(surface, w, h);
    if (tex) {
      ctx.save();
      roundRectPath(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(2, radius - 1));
      ctx.clip();
      ctx.drawImage(tex, x + 1, y + 1, w - 2, h - 2);
      ctx.restore();
    }
  }

  // Subtle gilded top inner sheen
  if (topHighlight) {
    ctx.save();
    roundRectPath(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(2, radius - 1));
    ctx.clip();
    ctx.fillStyle = 'rgba(244, 200, 96, 0.14)';
    ctx.fillRect(x + 2, y + 1, w - 4, 1.5);
    ctx.restore();
  }

  // Metallic bronze border gradient
  const strokeGrad = ctx.createLinearGradient(x, y, x, y + h);
  strokeGrad.addColorStop(0, border);
  strokeGrad.addColorStop(0.55, borderDark);
  strokeGrad.addColorStop(1, border);
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.strokeStyle = strokeGrad;
  ctx.lineWidth = lineWidth;
  ctx.stroke();

  // 4-corner 3D rivets
  if (rivets && w >= 48 && h >= 40) {
    drawRivet(ctx, x + rivetInset, y + rivetInset, rivetRadius);
    drawRivet(ctx, x + w - rivetInset, y + rivetInset, rivetRadius);
    drawRivet(ctx, x + rivetInset, y + h - rivetInset, rivetRadius);
    drawRivet(ctx, x + w - rivetInset, y + h - rivetInset, rivetRadius);
  }
  ctx.restore();
}

export function drawStitchedLeatherCell(ctx, x, y, w, h, radius = 8) {
  ctx.save();
  const tex = spriteCache.getSurfaceTexture('leather_cell', w, h);
  if (tex) {
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
    ctx.drawImage(tex, x, y, w, h);
  } else {
    fillRoundRect(ctx, x, y, w, h, radius, THEME.leatherCell);
    ctx.strokeStyle = THEME.leatherStitch;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    roundRectPath(ctx, x + 3.5, y + 3.5, w - 7, h - 7, Math.max(2, radius - 3));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  // Crisp antique bronze recessed border
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.strokeStyle = 'rgba(158, 123, 79, 0.34)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
}

export function drawObsidianBackground(ctx, w, h, time = 0) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, THEME.bgTop);
  bg.addColorStop(0.5, THEME.bgMid);
  bg.addColorStop(1, THEME.bgBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle warm torchlight ambient halos on upper left/right flanks
  const flicker = 0.86 + 0.14 * Math.sin(time * 3.7);
  const leftTorch = ctx.createRadialGradient(24, 150, 8, 24, 150, 170);
  leftTorch.addColorStop(0, `rgba(245, 158, 11, ${0.11 * flicker})`);
  leftTorch.addColorStop(0.55, `rgba(180, 83, 9, ${0.04 * flicker})`);
  leftTorch.addColorStop(1, 'rgba(10, 14, 23, 0)');
  ctx.fillStyle = leftTorch;
  ctx.fillRect(0, 0, w, 340);

  const rightTorch = ctx.createRadialGradient(w - 24, 150, 8, w - 24, 150, 170);
  rightTorch.addColorStop(0, `rgba(234, 88, 12, ${0.1 * flicker})`);
  rightTorch.addColorStop(0.55, `rgba(154, 52, 18, ${0.035 * flicker})`);
  rightTorch.addColorStop(1, 'rgba(10, 14, 23, 0)');
  ctx.fillStyle = rightTorch;
  ctx.fillRect(0, 0, w, 340);

  // Deep obsidian edge vignette
  const vig = ctx.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.28, w / 2, h * 0.48, Math.max(w, h) * 0.72);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(3, 5, 10, 0.56)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

export function drawAmbientEmbers(ctx, x, y, w, h, time = 0, count = 10) {
  ctx.save();
  roundRectPath(ctx, x + 2, y + 2, w - 4, h - 4, 12);
  ctx.clip();
  for (let i = 0; i < count; i += 1) {
    const seed = i * 1.6180339;
    const speed = 10 + (i % 4) * 5;
    const progress = ((time * speed + i * 29) % (h + 16)) / (h + 16);
    const ex = x + ((seed * 137) % w) + Math.sin(time * 1.8 + i) * 6;
    const ey = y + h + 6 - progress * (h + 16);
    const alpha = Math.sin(progress * Math.PI) * 0.52;
    const r = 1.1 + (i % 3) * 0.55;
    ctx.fillStyle = i % 3 === 0 ? `rgba(255, 231, 184, ${alpha})` : `rgba(251, 146, 60, ${alpha})`;
    ctx.beginPath();
    ctx.arc(ex, ey, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawButton(ctx, rect, label, options = {}) {
  const {
    bg = THEME.ironPanel,
    bgEnd = null,
    border = THEME.bronze,
    textColor = '#ffffff',
    fontSize = 15,
    radius = 12,
    disabled = false,
    subLabel = null,
    glow = null,
    bevelColor = null,
    bevelHeight = 3.5,
    topHighlight = 'rgba(255, 255, 255, 0.24)',
  } = options;

  ctx.save();
  if (disabled) {
    ctx.globalAlpha = 0.48;
  }
  if (glow && !disabled) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 16;
  }

  const effectiveBevel = Math.max(0, Math.min(4, bevelHeight));
  const resolvedBevel =
    bevelColor ||
    (bg === '#10B981' || bg === '#22c55e' || bg === '#166534'
      ? THEME.emeraldBevel
      : bg === '#f59e0b' || bg === '#ea580c'
      ? '#7C2D12'
      : bg === '#991b1b'
      ? '#450A0A'
      : THEME.ironBevel);

  // 3D solid bottom bevel base (stays strictly inside rect bounds)
  if (effectiveBevel > 0) {
    fillRoundRect(ctx, rect.x, rect.y + effectiveBevel, rect.w, rect.h - effectiveBevel, radius, resolvedBevel);
  }
  ctx.shadowBlur = 0;

  // Main button face slightly lifted above the solid bevel edge
  const faceH = Math.max(12, rect.h - effectiveBevel);
  let fill = bg;
  if (bgEnd) {
    const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + faceH);
    grad.addColorStop(0, bg);
    grad.addColorStop(1, bgEnd);
    fill = grad;
  }
  fillRoundRect(ctx, rect.x, rect.y, rect.w, faceH, radius, fill, border, 1.4);

  // Crisp 1.5-2px top bevel highlight rim
  if (topHighlight && rect.w > 16) {
    ctx.save();
    roundRectPath(ctx, rect.x + 1, rect.y + 1, rect.w - 2, faceH - 2, Math.max(2, radius - 1));
    ctx.clip();
    ctx.fillStyle = topHighlight;
    ctx.fillRect(rect.x + 2, rect.y + 1, rect.w - 4, 2);
    ctx.restore();
  }

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const textMaxW = Math.max(12, rect.w - 10);
  const centerY = rect.y + faceH / 2;
  if (subLabel) {
    drawFittedText(ctx, label, rect.x + rect.w / 2, centerY - 9, textMaxW, fontSize, 10, '700');
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    drawFittedText(
      ctx,
      subLabel,
      rect.x + rect.w / 2,
      centerY + 11,
      textMaxW,
      Math.max(10, fontSize - 4),
      9,
      '500'
    );
  } else {
    drawFittedText(ctx, label, rect.x + rect.w / 2, centerY + 0.5, textMaxW, fontSize, 9, '700');
  }
  ctx.restore();
}

export function drawBar(ctx, x, y, w, h, ratio, fillColor, bgColor = 'rgba(10, 14, 23, 0.92)', radius = 5) {
  const clamped = Math.max(0, Math.min(1, ratio));
  // Forged-iron recessed bar track with antique bronze outline
  fillRoundRect(ctx, x, y, w, h, radius, bgColor, 'rgba(158, 123, 79, 0.52)', 1.1);
  if (clamped > 0) {
    const fillW = Math.max(4, (w - 2) * clamped);
    const fillH = Math.max(2, h - 2);
    fillRoundRect(ctx, x + 1, y + 1, fillW, fillH, Math.max(2, radius - 1), fillColor);
    // Top glossy highlight band inside filled bar
    if (fillH >= 6) {
      ctx.save();
      roundRectPath(ctx, x + 1, y + 1, fillW, fillH, Math.max(2, radius - 1));
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(x + 1, y + 1, fillW, Math.max(2, Math.floor(fillH * 0.34)));
      ctx.restore();
    }
  }
}

export function drawFittedText(
  ctx,
  text,
  x,
  y,
  maxWidth,
  baseSize = 13,
  minSize = 9,
  weight = '700'
) {
  const str = String(text);
  let size = baseSize;
  ctx.font = font(size, weight);
  while (size > minSize && ctx.measureText(str).width > maxWidth) {
    size -= 1;
    ctx.font = font(size, weight);
  }
  let output = str;
  if (ctx.measureText(output).width > maxWidth) {
    while (output.length > 1 && ctx.measureText(output + '…').width > maxWidth) {
      output = output.slice(0, -1);
    }
    output = output.length < str.length ? `${output}…` : output;
  }
  ctx.fillText(output, x, y);
  return { text: output, fontSize: size };
}

const NO_LINE_START_CHARS = new Set(['%', ')', '）', '、', '，', '。', '！', '？', '·', '/', ':', '：']);

export function wrapTextLines(ctx, text, maxWidth, maxLines = 3) {
  const chars = Array.from(String(text));
  const lines = [];
  let line = '';
  let i = 0;

  while (i < chars.length) {
    const ch = chars[i];
    const testLine = line + ch;
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      if (lines.length >= maxLines - 1) {
        const rest = line + chars.slice(i).join('');
        let clipped = rest;
        while (ctx.measureText(clipped + '…').width > maxWidth && clipped.length > 1) {
          clipped = clipped.slice(0, -1);
        }
        lines.push(clipped === rest ? clipped : `${clipped}…`);
        return lines;
      }

      // Avoid starting the next line with '%' or punctuation (e.g. "15" / "%暴" -> pull digits/char down)
      if (NO_LINE_START_CHARS.has(ch) && line.length > 2) {
        let pullCount = 1;
        while (
          pullCount < Math.min(4, line.length - 1) &&
          /[0-9.+-]/.test(line[line.length - pullCount])
        ) {
          pullCount += 1;
        }
        const splitAt = line.length - pullCount + (/[0-9.+-]/.test(line[line.length - pullCount]) ? 0 : 1);
        if (splitAt > 0 && splitAt < line.length) {
          const carried = line.slice(splitAt);
          lines.push(line.slice(0, splitAt));
          line = carried + ch;
          i += 1;
          continue;
        }
      }

      lines.push(line);
      line = ch;
    } else {
      line = testLine;
    }
    i += 1;
  }

  if (line) {
    lines.push(line);
  }
  return lines;
}

export function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const lines = wrapTextLines(ctx, text, maxWidth, maxLines);
  for (let idx = 0; idx < lines.length; idx += 1) {
    ctx.fillText(lines[idx], x, y + idx * lineHeight);
  }
  return lines;
}
