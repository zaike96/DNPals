// Shared pixel helpers for boss art. Everything draws whole pixels with
// fillRect on a 96 x 96 transparent canvas (no anti-aliasing).
export const SIZE = 96;
export const OUTLINE = '#1b1726';

// Filled polygon via scanline (points: [[x, y], ...]).
export function polygon(ctx, color, points) {
  ctx.fillStyle = color;
  let minY = SIZE - 1;
  let maxY = 0;
  for (const p of points) {
    minY = Math.min(minY, p[1]);
    maxY = Math.max(maxY, p[1]);
  }
  minY = Math.max(0, Math.floor(minY));
  maxY = Math.min(SIZE - 1, Math.ceil(maxY));
  for (let y = minY; y <= maxY; y++) {
    const crossings = [];
    const scanY = y + 0.5;
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      if ((a[1] <= scanY && b[1] > scanY) || (b[1] <= scanY && a[1] > scanY)) {
        crossings.push(a[0] + (scanY - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
      }
    }
    crossings.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const left = Math.max(0, Math.ceil(crossings[i] - 0.5));
      const right = Math.min(SIZE - 1, Math.floor(crossings[i + 1] - 0.5));
      if (right >= left) ctx.fillRect(left, y, right - left + 1, 1);
    }
  }
}

export function rect(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}

// Outline polygon, then a smaller fill polygon inside it.
export function shape(ctx, outer, inner, outline, fill) {
  polygon(ctx, outline, outer);
  polygon(ctx, fill, inner);
}

// Same polygon twice: drawn 1px bigger in the outline colour, then filled.
// (Convenient when you do not want to hand-write an inner polygon.)
export function outlined(ctx, fill, points, outline = OUTLINE) {
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    polygon(ctx, outline, points.map(([x, y]) => [x + dx, y + dy]));
  }
  polygon(ctx, fill, points);
}

export function sparkle(ctx, x, y, color, size = 2) {
  rect(ctx, color, x, y - size, 1, size * 2 + 1);
  rect(ctx, color, x - size, y, size * 2 + 1, 1);
}

// Bresenham line, w = thickness in pixels.
export function line(ctx, color, x0, y0, x1, y1, w = 1) {
  ctx.fillStyle = color;
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
  const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  const off = Math.floor((w - 1) / 2);
  for (;;) {
    ctx.fillRect(x0 - off, y0 - off, w, w);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

// Filled ellipse.
export function ellipse(ctx, color, cx, cy, rx, ry) {
  ctx.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry || 1))));
    ctx.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2 + 1, 1);
  }
}

// Small deterministic RNG so frames never flicker randomly.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
