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
  if (subLabel) {
    ctx.font = font(fontSize, '700');
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 - 8);
    ctx.font = font(Math.max(10, fontSize - 4), '500');
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(subLabel, rect.x + rect.w / 2, rect.y + rect.h / 2 + 10);
  } else {
    ctx.font = font(fontSize, '700');
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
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

export function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const chars = Array.from(String(text));
  let line = '';
  let lineCount = 0;
  for (let i = 0; i < chars.length; i += 1) {
    const testLine = line + chars[i];
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      ctx.fillText(line, x, y + lineCount * lineHeight);
      line = chars[i];
      lineCount += 1;
      if (lineCount >= maxLines - 1) {
        const rest = chars.slice(i).join('');
        let clipped = rest;
        while (ctx.measureText(clipped + '…').width > maxWidth && clipped.length > 1) {
          clipped = clipped.slice(0, -1);
        }
        ctx.fillText(clipped === rest ? clipped : clipped + '…', x, y + lineCount * lineHeight);
        return;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, y + lineCount * lineHeight);
  }
}
