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

export function drawButton(ctx, rect, label, options = {}) {
  const {
    bg = '#3b82f6',
    bgEnd = null,
    border = 'rgba(255,255,255,0.22)',
    textColor = '#ffffff',
    fontSize = 15,
    radius = 12,
    disabled = false,
    subLabel = null,
    glow = null,
  } = options;

  ctx.save();
  if (disabled) {
    ctx.globalAlpha = 0.48;
  }
  if (glow && !disabled) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 16;
  }

  let fill = bg;
  if (bgEnd) {
    const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
    grad.addColorStop(0, bg);
    grad.addColorStop(1, bgEnd);
    fill = grad;
  }

  fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, radius, fill, border, 1.5);
  ctx.shadowBlur = 0;

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const textMaxW = Math.max(12, rect.w - 10);
  if (subLabel) {
    drawFittedText(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 - 9, textMaxW, fontSize, 10, '700');
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    drawFittedText(
      ctx,
      subLabel,
      rect.x + rect.w / 2,
      rect.y + rect.h / 2 + 11,
      textMaxW,
      Math.max(10, fontSize - 4),
      9,
      '500'
    );
  } else {
    drawFittedText(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, textMaxW, fontSize, 9, '700');
  }
  ctx.restore();
}

export function drawBar(ctx, x, y, w, h, ratio, fillColor, bgColor = 'rgba(15,23,42,0.85)', radius = 5) {
  const clamped = Math.max(0, Math.min(1, ratio));
  fillRoundRect(ctx, x, y, w, h, radius, bgColor, 'rgba(255,255,255,0.12)', 1);
  if (clamped > 0) {
    fillRoundRect(ctx, x + 1, y + 1, Math.max(4, (w - 2) * clamped), h - 2, Math.max(2, radius - 1), fillColor);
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
