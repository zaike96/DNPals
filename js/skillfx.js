/*
 * Original procedural pixel-art skill effects.
 *
 * Every source frame is a transparent 64×64 canvas. Shapes are rasterized
 * with integer fillRect calls; no paths, images, or external assets are used.
 */

export const FX_SIZE = 64;

const OUTLINE = '#1b1726';
const WHITE = '#ffffff';

export const EFFECTS = {
  impact: {
    frames: 7, fps: 24, kind: 'impact', blend: 'lighter',
    palette: ['#543354', '#a04d70', '#f39b88', '#fff0c9'],
  },
  slash: {
    frames: 7, fps: 24, kind: 'impact', blend: 'lighter',
    palette: ['#35435e', '#718aab', '#b6d6e4', '#f4ffff'],
  },
  cross_slash: {
    frames: 8, fps: 24, kind: 'impact', blend: 'lighter',
    palette: ['#4b3d61', '#8f719a', '#dbc0d7', '#fff5ed'],
  },
  pierce: {
    frames: 6, fps: 24, kind: 'impact', blend: 'lighter',
    palette: ['#4b435f', '#8a7791', '#e0bfaa', '#fff5d7'],
  },
  arrow: {
    frames: 4, fps: 12, kind: 'travel', blend: 'source-over',
    palette: ['#463345', '#886447', '#d0aa72', '#f9e3b5'],
  },
  magic_orb: {
    frames: 6, fps: 12, kind: 'travel', blend: 'lighter',
    palette: ['#42316b', '#7650a7', '#b584dc', '#ead4ff'],
  },
  fireball: {
    frames: 6, fps: 12, kind: 'travel', blend: 'lighter',
    palette: ['#74322f', '#d45129', '#ff9c39', '#fff0a0'],
  },
  explosion: {
    frames: 9, fps: 18, kind: 'impact', blend: 'lighter',
    palette: ['#61383b', '#b84c31', '#ef8a36', '#ffe49a'],
  },
  ice_shards: {
    frames: 8, fps: 18, kind: 'impact', blend: 'lighter',
    palette: ['#273954', '#47738e', '#80b9ca', '#d6f5f0'],
  },
  frost_nova: {
    frames: 8, fps: 18, kind: 'ground', blend: 'lighter',
    palette: ['#273954', '#47738e', '#80b9ca', '#d6f5f0'],
  },
  poison_cloud: {
    frames: 9, fps: 14, kind: 'impact', blend: 'source-over',
    palette: ['#31452e', '#527c38', '#8fba4c', '#d9ef89'],
  },
  blood_splash: {
    frames: 7, fps: 18, kind: 'impact', blend: 'source-over',
    palette: ['#4a2335', '#8b2d40', '#c74c51', '#f19584'],
  },
  holy_pillar: {
    frames: 9, fps: 18, kind: 'ground', blend: 'lighter',
    palette: ['#765840', '#c99b52', '#f5d778', '#fff8cf'],
  },
  heal_glow: {
    frames: 8, fps: 14, kind: 'aura', blend: 'lighter',
    palette: ['#376b61', '#5eaa80', '#a6e4a8', '#e9ffe0'],
  },
  shield_dome: {
    frames: 8, fps: 14, kind: 'aura', blend: 'lighter',
    palette: ['#365479', '#5791b0', '#9bd2dd', '#e7ffff'],
  },
  lightning: {
    frames: 6, fps: 20, kind: 'ground', blend: 'lighter',
    palette: ['#51446e', '#8275b2', '#d0cbf0', '#ffffe5'],
  },
  dark_orb: {
    frames: 6, fps: 12, kind: 'travel', blend: 'lighter',
    palette: ['#291e46', '#56346f', '#9760af', '#e4baf1'],
  },
  shockwave: {
    frames: 7, fps: 18, kind: 'ground', blend: 'lighter',
    palette: ['#5c4650', '#a4766d', '#dcb59a', '#fff0cd'],
  },
  chakram: {
    frames: 4, fps: 16, kind: 'travel', blend: 'source-over',
    palette: ['#393747', '#747682', '#bac5c9', '#f2f7e8'],
  },
  cannon_shell: {
    frames: 4, fps: 12, kind: 'travel', blend: 'source-over',
    palette: ['#38333e', '#6b6261', '#a59a81', '#e7d8ae'],
  },
  buff_up: {
    frames: 8, fps: 14, kind: 'aura', blend: 'lighter',
    palette: ['#755040', '#b88142', '#edc15c', '#fff0a4'],
  },
  claw: {
    frames: 6, fps: 20, kind: 'impact', blend: 'lighter',
    palette: ['#633e4d', '#ab5d6b', '#ed9990', '#fff0ca'],
  },
  breath: {
    frames: 8, fps: 16, kind: 'impact', blend: 'lighter',
    palette: ['#553d72', '#8a62ad', '#c39ce0', '#f4dcff'],
  },
};

const cache = new Map();

function rect(ctx, color, x, y, w, h) {
  x = Math.round(x);
  y = Math.round(y);
  w = Math.round(w);
  h = Math.round(h);
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function polygon(ctx, color, points) {
  if (points.length < 3) return;

  let minY = FX_SIZE;
  let maxY = -1;

  for (const point of points) {
    minY = Math.min(minY, point[1]);
    maxY = Math.max(maxY, point[1]);
  }

  minY = Math.max(0, Math.floor(minY));
  maxY = Math.min(FX_SIZE - 1, Math.ceil(maxY));
  ctx.fillStyle = color;

  for (let y = minY; y <= maxY; y++) {
    const crossings = [];
    const scanY = y + 0.5;

    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];

      if ((a[1] <= scanY && b[1] > scanY) ||
          (b[1] <= scanY && a[1] > scanY)) {
        crossings.push(
          a[0] + (scanY - a[1]) * (b[0] - a[0]) / (b[1] - a[1])
        );
      }
    }

    crossings.sort((a, b) => a - b);

    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const left = Math.max(0, Math.ceil(crossings[i] - 0.5));
      const right = Math.min(FX_SIZE - 1, Math.floor(crossings[i + 1] - 0.5));
      if (right >= left) ctx.fillRect(left, y, right - left + 1, 1);
    }
  }
}

function ellipse(ctx, color, cx, cy, rx, ry) {
  if (rx <= 0 || ry <= 0) return;

  ctx.fillStyle = color;
  const top = Math.max(0, Math.floor(cy - ry));
  const bottom = Math.min(FX_SIZE - 1, Math.ceil(cy + ry));

  for (let y = top; y <= bottom; y++) {
    const dy = (y + 0.5 - cy) / ry;
    if (Math.abs(dy) > 1) continue;

    const half = rx * Math.sqrt(Math.max(0, 1 - dy * dy));
    const left = Math.max(0, Math.ceil(cx - half - 0.5));
    const right = Math.min(FX_SIZE - 1, Math.floor(cx + half - 0.5));

    if (right >= left) ctx.fillRect(left, y, right - left + 1, 1);
  }
}

function ring(ctx, color, cx, cy, rx, ry, thickness = 2) {
  if (rx <= 0 || ry <= 0) return;

  const innerX = Math.max(0, rx - thickness);
  const innerY = Math.max(0, ry - thickness);
  ctx.fillStyle = color;

  for (let y = Math.max(0, Math.floor(cy - ry));
       y <= Math.min(FX_SIZE - 1, Math.ceil(cy + ry)); y++) {
    const dy = (y + 0.5 - cy) / ry;
    if (Math.abs(dy) > 1) continue;

    const outer = rx * Math.sqrt(Math.max(0, 1 - dy * dy));
    const left = Math.max(0, Math.ceil(cx - outer - 0.5));
    const right = Math.min(FX_SIZE - 1, Math.floor(cx + outer - 0.5));
    const innerDy = innerY > 0 ? (y + 0.5 - cy) / innerY : 2;

    if (Math.abs(innerDy) >= 1 || innerX <= 0) {
      if (right >= left) ctx.fillRect(left, y, right - left + 1, 1);
      continue;
    }

    const inner = innerX * Math.sqrt(Math.max(0, 1 - innerDy * innerDy));
    const innerLeft = Math.ceil(cx - inner - 0.5);
    const innerRight = Math.floor(cx + inner - 0.5);
    const leftEnd = Math.min(right, innerLeft - 1);
    const rightStart = Math.max(left, innerRight + 1);

    if (leftEnd >= left) ctx.fillRect(left, y, leftEnd - left + 1, 1);
    if (rightStart <= right) ctx.fillRect(rightStart, y, right - rightStart + 1, 1);
  }
}

function line(ctx, color, x0, y0, x1, y1, width = 1) {
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);
  width = Math.max(1, Math.round(width));

  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let error = dx - dy;
  const offset = Math.floor(width / 2);

  while (true) {
    rect(ctx, color, x0 - offset, y0 - offset, width, width);
    if (x0 === x1 && y0 === y1) break;

    const twice = error * 2;
    if (twice > -dy) {
      error -= dy;
      x0 += sx;
    }
    if (twice < dx) {
      error += dx;
      y0 += sy;
    }
  }
}

function sparkle(ctx, color, x, y, size = 2) {
  rect(ctx, color, x, y - size, 1, size * 2 + 1);
  rect(ctx, color, x - size, y, size * 2 + 1, 1);
}

function diamond(ctx, color, x, y, rx, ry) {
  polygon(ctx, color, [
    [x, y - ry], [x + rx, y], [x, y + ry], [x - rx, y],
  ]);
}

function hash(text) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

function random(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/*
 * Particle identities use a name-based seed. Their positions are functions
 * of time, so each particle follows a continuous, reproducible trajectory.
 */
function particles(ctx, name, frame, colors, options = {}) {
  const {
    count = 10,
    x = 32,
    y = 32,
    start = 0,
    speed = 2,
    gravity = 0,
    size = 2,
    spread = Math.PI * 2,
    direction = 0,
    spark = false,
  } = options;

  const rng = random(hash(name));
  const t = Math.max(0, frame - start);

  for (let i = 0; i < count; i++) {
    const angle = direction + (rng() - 0.5) * spread;
    const velocity = speed * (0.55 + rng() * 0.7);
    const delay = Math.floor(rng() * 2);
    const radius = size + Math.floor(rng() * 2);
    const color = colors[Math.floor(rng() * colors.length)];
    const age = t - delay;

    if (age < 0) continue;

    const px = Math.round(x + Math.cos(angle) * velocity * age);
    const py = Math.round(y + Math.sin(angle) * velocity * age + gravity * age * age);
    if (px < -3 || px > 66 || py < -3 || py > 66) continue;

    if (spark) sparkle(ctx, color, px, py, Math.max(1, radius - 1));
    else rect(ctx, color, px, py, radius, radius);
  }
}

function burst(ctx, x, y, radius, colors, spikes = 8) {
  const points = [];
  for (let i = 0; i < spikes * 2; i++) {
    const angle = -Math.PI / 2 + i * Math.PI / spikes;
    const r = i % 2 ? radius * 0.42 : radius;
    points.push([x + Math.cos(angle) * r, y + Math.sin(angle) * r]);
  }

  polygon(ctx, colors[0], points);

  const inner = points.map(([px, py]) => [
    x + (px - x) * 0.66,
    y + (py - y) * 0.66,
  ]);
  polygon(ctx, colors[1], inner);
  diamond(ctx, colors[2], x, y, Math.max(2, radius * 0.22), Math.max(2, radius * 0.3));
}

function stroke(ctx, points, colors, widths = [7, 4, 1]) {
  for (let layer = 0; layer < colors.length; layer++) {
    for (let i = 0; i + 1 < points.length; i++) {
      line(ctx, colors[layer], ...points[i], ...points[i + 1], widths[layer]);
    }
  }
}

function arcStroke(ctx, cx, cy, rx, ry, start, end, colors, widths) {
  const points = [];
  const segments = 18;

  for (let i = 0; i <= segments; i++) {
    const angle = start + (end - start) * i / segments;
    points.push([
      Math.round(cx + Math.cos(angle) * rx),
      Math.round(cy + Math.sin(angle) * ry),
    ]);
  }

  stroke(ctx, points, colors, widths);
}

function crystal(ctx, x, baseY, width, height, p) {
  if (height <= 0 || width <= 0) return;

  polygon(ctx, p[0], [
    [x - width, baseY],
    [x - width * 0.65, baseY - height * 0.6],
    [x + width * 0.15, baseY - height],
    [x + width, baseY - height * 0.3],
    [x + width * 0.7, baseY],
  ]);

  polygon(ctx, p[1], [
    [x - width * 0.65, baseY - 1],
    [x - width * 0.42, baseY - height * 0.57],
    [x + width * 0.12, baseY - height + 2],
    [x + width * 0.22, baseY - 1],
  ]);

  polygon(ctx, p[2], [
    [x + width * 0.12, baseY - height + 2],
    [x + width * 0.76, baseY - height * 0.28],
    [x + width * 0.22, baseY - 1],
  ]);

  line(ctx, p[3], x, baseY - height + 4, x - width * 0.25, baseY - 3);
}

function puff(ctx, x, y, r, p) {
  ellipse(ctx, p[0], x, y, r + 1, r * 0.75 + 1);
  ellipse(ctx, p[1], x, y - 1, r, r * 0.68);
  ellipse(ctx, p[2], x - r * 0.2, y - r * 0.25, r * 0.55, r * 0.35);
}

function renderImpact(ctx, f, p) {
  const radius = [4, 11, 18, 22, 18, 12, 5][f];
  burst(ctx, 32, 32, radius, [p[0], p[2], p[3]]);
  if (f >= 1 && f <= 4) sparkle(ctx, WHITE, 32, 32, Math.max(1, 5 - f));
  particles(ctx, 'impact', f, [p[1], p[2], p[3]], {
    count: 11, speed: 3, size: 2, spark: true,
  });
}

function renderSlash(ctx, f, p) {
  const ends = [0.18, 0.42, 0.66, 0.85, 1, 1, 1];
  const starts = [0, 0, 0, 0.08, 0.25, 0.48, 0.72];
  const a = -2.6;
  const b = 0.7;
  const start = a + (b - a) * starts[f];
  const end = a + (b - a) * ends[f];

  arcStroke(ctx, 27, 37, 25, 22, start, end,
    [p[0], p[1], p[3]], [8, 5, 2]);

  if (f >= 2 && f <= 4) {
    arcStroke(ctx, 27, 37, 21, 18, start, end,
      [p[2]], [1]);
    sparkle(ctx, WHITE, 44, 17 + f * 5, 2);
  }

  particles(ctx, 'slash', f, [p[2], p[3]], {
    count: 6, x: 37, y: 29, start: 2, speed: 2.3, spark: true,
  });
}

function renderCrossSlash(ctx, f, p) {
  const lengthA = [7, 15, 25, 34, 38, 38, 34, 20][f];
  const lengthB = [0, 0, 5, 16, 29, 36, 34, 20][f];
  const a = Math.min(1, lengthA / 38);
  const b = Math.min(1, lengthB / 36);
  const fade = f >= 6 ? 2 : 0;

  stroke(ctx, [[13, 13], [13 + 38 * a, 13 + 38 * a]],
    [p[0], p[2], p[3]], [8 - fade, 5 - fade, 1]);

  if (lengthB > 0) {
    stroke(ctx, [[51, 13], [51 - 38 * b, 13 + 38 * b]],
      [p[0], p[1], p[3]], [8 - fade, 5 - fade, 1]);
  }

  if (f >= 3 && f <= 6) burst(ctx, 32, 32, 6, [p[1], p[3], WHITE]);
  particles(ctx, 'cross_slash', f, [p[2], p[3]], {
    count: 9, start: 3, speed: 3.2, spark: true,
  });
}

function renderPierce(ctx, f, p) {
  const tip = [24, 38, 54, 59, 58, 54][f];
  const tail = [12, 8, 4, 3, 12, 25][f];
  const thickness = [2, 4, 6, 5, 3, 1][f];

  polygon(ctx, p[0], [
    [tail, 32 - thickness], [tip - 7, 32 - thickness],
    [tip, 32], [tip - 7, 32 + thickness], [tail, 32 + thickness],
  ]);
  polygon(ctx, p[2], [
    [tail + 3, 31], [tip - 7, 30], [tip, 32],
    [tip - 7, 34], [tail + 3, 33],
  ]);
  rect(ctx, p[3], tail + 6, 31, Math.max(1, tip - tail - 10), 2);

  for (let i = 0; i < 3; i++) {
    const y = 22 + i * 10;
    rect(ctx, i === 1 ? p[3] : p[1], Math.max(0, tail - i * 3), y,
      Math.max(2, 14 - f * 2 + i * 3), 1);
  }

  if (f >= 2 && f <= 4) {
    burst(ctx, tip - 3, 32, 7 - (f - 2), [p[1], p[3], WHITE]);
  }
}

function renderArrow(ctx, f, p) {
  const shift = [0, 2, 1, -1][f];
  const x = 6 + shift;

  rect(ctx, p[0], x + 5, 30, 39, 5);
  rect(ctx, p[1], x + 5, 31, 39, 3);
  rect(ctx, p[2], x + 10, 31, 32, 1);

  polygon(ctx, OUTLINE, [
    [x + 38, 26], [x + 53, 32], [x + 38, 38], [x + 41, 32],
  ]);
  polygon(ctx, p[2], [
    [x + 40, 28], [x + 50, 32], [x + 40, 35], [x + 43, 32],
  ]);
  rect(ctx, p[3], x + 43, 30, 3, 1);

  polygon(ctx, p[0], [
    [x + 12, 30], [x + 4, 23], [x, 23], [x + 5, 31],
    [x, 40], [x + 4, 40], [x + 12, 34],
  ]);
  line(ctx, p[2], x + 3, 25, x + 9, 30, 2);
  line(ctx, p[2], x + 3, 38, x + 9, 34, 2);

  rect(ctx, p[1], 0, 27 + (f % 2), 7, 1);
  rect(ctx, p[2], 1, 37 - (f % 2), 9, 1);
}

function renderMagicOrb(ctx, f, p) {
  ellipse(ctx, p[0], 32, 32, 14, 14);
  ellipse(ctx, p[1], 32, 32, 11, 11);
  ellipse(ctx, p[2], 30, 30, 7, 7);
  ellipse(ctx, p[3], 28, 28, 3, 3);
  rect(ctx, WHITE, 27, 26, 2, 2);

  const phase = f * Math.PI / 3;
  for (let i = 0; i < 3; i++) {
    const a = phase + i * Math.PI * 2 / 3;
    const x = Math.round(32 + Math.cos(a) * 19);
    const y = Math.round(32 + Math.sin(a) * 12);
    sparkle(ctx, i === 0 ? p[3] : p[2], x, y, i === 0 ? 2 : 1);
  }

  arcStroke(ctx, 32, 32, 18, 12, phase, phase + 1.5,
    [p[1], p[3]], [3, 1]);
  arcStroke(ctx, 32, 32, 18, 12, phase + Math.PI, phase + Math.PI + 1.2,
    [p[1], p[2]], [2, 1]);
}

function renderFireball(ctx, f, p) {
  const flicker = [0, 3, 1, 4, 2, 1][f];

  polygon(ctx, p[0], [
    [33, 19], [19, 21], [8 - flicker, 15], [15, 25],
    [2 + flicker, 30], [16, 33], [5, 42 + flicker],
    [21, 41], [32, 46], [47, 42], [54, 32], [47, 22],
  ]);
  polygon(ctx, p[1], [
    [32, 22], [19, 25], [9, 21 + flicker], [17, 30],
    [7, 34], [20, 35], [13, 40], [31, 42],
    [44, 40], [51, 32], [44, 24],
  ]);
  ellipse(ctx, p[2], 38, 32, 11, 10);
  ellipse(ctx, p[3], 40, 31, 7, 6);
  rect(ctx, WHITE, 42, 28, 3, 3);
  rect(ctx, p[2], 5 + flicker, 23, 5, 2);
  rect(ctx, p[1], 3, 39 + (f % 2), 6, 2);
}

function renderExplosion(ctx, f, p) {
  const r = [3, 10, 17, 23, 25, 22, 17, 11, 5][f];

  if (f >= 2) {
    const smoke = [
      [-15, -8], [12, -13], [-18, 8], [18, 8], [0, -19],
    ];
    smoke.forEach(([dx, dy], i) => {
      const expansion = Math.min(1.3, 0.45 + f * 0.15);
      const shrink = Math.max(2, 7 - Math.max(0, f - 5));
      puff(ctx, 32 + dx * expansion, 33 + dy * expansion, shrink, p);
    });
  }

  if (f <= 6) {
    burst(ctx, 32, 33, r, [p[0], p[1], p[3]], 10);
    ellipse(ctx, p[2], 32, 33, r * 0.48, r * 0.45);
    if (f <= 4) ellipse(ctx, p[3], 32, 32, r * 0.25, r * 0.25);
    if (f === 2 || f === 3) rect(ctx, WHITE, 30, 30, 4, 4);
  }

  particles(ctx, 'explosion', f, [p[0], p[1], p[2]], {
    count: 14, x: 32, y: 32, speed: 3.8, gravity: 0.12, size: 2,
  });
}

function renderIceShards(ctx, f, p) {
  const reach = [4, 9, 16, 22, 26, 29, 32, 34][f];
  const scale = [0.35, 0.65, 1, 1, 1, 0.8, 0.55, 0.3][f];

  if (f <= 5) {
    const shards = [
      [-0.9, -0.4], [-0.55, -0.85], [0, -1],
      [0.6, -0.8], [0.95, -0.25], [-0.7, 0.55], [0.7, 0.55],
    ];

    shards.forEach(([dx, dy], i) => {
      const x = 32 + dx * reach * 0.65;
      const y = 32 + dy * reach * 0.65;
      const length = (12 + (i % 3) * 3) * scale;
      const tipX = x + dx * length;
      const tipY = y + dy * length;
      const px = -dy * 4 * scale;
      const py = dx * 4 * scale;

      polygon(ctx, p[0], [
        [x - px, y - py], [tipX, tipY], [x + px, y + py],
        [x - dx * 4, y - dy * 4],
      ]);
      polygon(ctx, p[2], [
        [x, y], [tipX - dx * 2, tipY - dy * 2],
        [x + px * 0.55, y + py * 0.55],
      ]);
      line(ctx, p[3], x, y, tipX - dx * 3, tipY - dy * 3);
    });
  }

  particles(ctx, 'ice_shards', f, [p[1], p[2], p[3]], {
    count: 14, start: 3, speed: 3.6, gravity: 0.1, size: 2,
  });
}

function renderFrostNova(ctx, f, p) {
  const radius = [4, 10, 17, 24, 28, 29, 27, 24][f];
  const heights = [2, 7, 15, 22, 20, 14, 8, 2];
  const h = heights[f];

  ring(ctx, p[0], 32, 59, radius + 2, Math.max(2, radius * 0.22), 3);
  ring(ctx, p[2], 32, 58, radius, Math.max(2, radius * 0.18), 2);

  const xs = [-0.9, -0.55, -0.2, 0.2, 0.55, 0.9];
  xs.forEach((v, i) => {
    const x = 32 + v * radius;
    const base = 58 - Math.abs(v) * 3;
    crystal(ctx, x, base, 3 + (i % 2), h * (0.65 + (i % 3) * 0.16), p);
  });

  particles(ctx, 'frost_nova', f, [p[2], p[3]], {
    count: 8, x: 32, y: 54, start: 2, speed: 2.3,
    direction: -Math.PI / 2, spread: Math.PI, spark: true,
  });
}

function renderPoisonCloud(ctx, f, p) {
  const growth = [0.35, 0.55, 0.75, 1, 1.05, 1, 0.85, 0.65, 0.4][f];
  const blobs = [
    [-15, 4, 10], [-8, -6, 12], [3, -9, 13],
    [14, -3, 11], [16, 8, 9], [0, 9, 14],
  ];

  blobs.forEach(([dx, dy, r], i) => {
    const x = 32 + dx * growth;
    const y = 34 + dy * growth - Math.max(0, f - 3);
    const radius = Math.max(2, r * growth);
    ellipse(ctx, p[0], x, y, radius + 1, radius * 0.8 + 1);
    ellipse(ctx, i % 2 ? p[1] : p[2], x, y, radius, radius * 0.75);
  });

  for (let i = 0; i < 5; i++) {
    const age = (f + i * 2) % 9;
    const x = 20 + i * 6;
    const y = 40 - age * 3 - (i % 2) * 3;

    if (age < 6) {
      ring(ctx, p[3], x, y, 2 + (i % 2), 2 + (i % 2), 1);
      rect(ctx, p[3], x - 1, y - 1, 1, 1);
    } else if (age === 6) {
      sparkle(ctx, p[3], x, y, 2);
    }
  }
}

function renderBloodSplash(ctx, f, p) {
  const radius = [3, 9, 15, 19, 16, 10, 4][f];

  if (f <= 5) {
    burst(ctx, 31, 34, radius, [p[0], p[1], p[2]], 7);
    ellipse(ctx, p[2], 31, 34, radius * 0.35, radius * 0.3);
  }

  particles(ctx, 'blood_splash', f, [p[0], p[1], p[2], p[3]], {
    count: 17, x: 31, y: 33, speed: 3.2, gravity: 0.32, size: 2,
    direction: -Math.PI / 2, spread: Math.PI * 1.7,
  });
}

function renderHolyPillar(ctx, f, p) {
  const widths = [2, 5, 11, 17, 18, 14, 10, 5, 2];
  const bottom = [12, 30, 50, 60, 60, 60, 60, 60, 60][f];
  const half = widths[f];

  polygon(ctx, p[0], [
    [32 - half - 3, 0], [32 + half + 3, 0],
    [32 + half, bottom], [32 - half, bottom],
  ]);
  rect(ctx, p[1], 32 - half, 0, half * 2, bottom);
  rect(ctx, p[2], 32 - Math.max(1, half * 0.55), 0,
    Math.max(2, half * 1.1), bottom);
  rect(ctx, p[3], 30, 0, 4, bottom);

  if (f >= 2) {
    ring(ctx, p[2], 32, 60, Math.min(27, half + 8), 3, 2);
    ring(ctx, p[3], 32, 59, Math.min(21, half + 4), 2, 1);
  }

  if (f >= 3 && f <= 6) {
    line(ctx, p[3], 32, 47, 11, 32, 1);
    line(ctx, p[3], 32, 47, 53, 32, 1);
    sparkle(ctx, WHITE, 32, 48, 4);
  }

  for (let i = 0; i < 4; i++) {
    const y = 53 - ((f * 5 + i * 11) % 49);
    const x = 15 + i * 11 + ((i % 2) * 4);
    if (f > 1) sparkle(ctx, p[3], x, y, 1 + (i % 2));
  }
}

function renderHealGlow(ctx, f, p) {
  const radius = [8, 12, 17, 21, 23, 22, 19, 15][f];
  ring(ctx, p[0], 32, 47, radius, Math.max(3, radius * 0.25), 3);
  ring(ctx, p[2], 32, 46, radius - 1, Math.max(2, radius * 0.2), 1);

  for (let i = 0; i < 5; i++) {
    const age = (f + i * 2) % 8;
    const x = 17 + i * 7;
    const y = 50 - age * 5 - (i % 2) * 3;
    const s = age === 0 || age === 7 ? 1 : 2;
    rect(ctx, p[1], x - s - 1, y - 1, s * 2 + 3, 3);
    rect(ctx, p[1], x - 1, y - s - 1, 3, s * 2 + 3);
    rect(ctx, p[3], x - s, y, s * 2 + 1, 1);
    rect(ctx, p[3], x, y - s, 1, s * 2 + 1);
  }

  if (f >= 2 && f <= 5) sparkle(ctx, WHITE, 32, 28, 3);
}

function renderShieldDome(ctx, f, p) {
  const rise = [4, 10, 17, 23, 27, 27, 27, 25][f];
  const rx = [8, 13, 18, 22, 25, 25, 24, 22][f];
  const base = 49;
  const points = [];

  for (let i = 0; i <= 12; i++) {
    const angle = Math.PI + i * Math.PI / 12;
    points.push([
      Math.round(32 + Math.cos(angle) * rx),
      Math.round(base + Math.sin(angle) * rise),
    ]);
  }

  stroke(ctx, points, [p[0], p[1], p[2]], [5, 3, 1]);
  line(ctx, p[1], 32 - rx, base, 32 + rx, base, 2);

  if (f >= 2) {
    const top = base - rise;
    const left = 32 - rx * 0.55;
    const right = 32 + rx * 0.55;
    const midY = base - rise * 0.52;

    line(ctx, p[1], 32, top, left, midY, 1);
    line(ctx, p[1], 32, top, right, midY, 1);
    line(ctx, p[1], left, midY, 32, base - 2, 1);
    line(ctx, p[1], right, midY, 32, base - 2, 1);
    line(ctx, p[1], left, midY, right, midY, 1);
  }

  if (f >= 3) {
    const glintX = [0, 0, 0, 22, 27, 35, 42, 46][f];
    const glintY = [0, 0, 0, 30, 25, 24, 29, 37][f];
    sparkle(ctx, p[3], glintX, glintY, 2);
  }
}

function renderLightning(ctx, f, p) {
  const points = [
    [32, 0], [25, 13], [34, 15], [23, 30],
    [30, 32], [20, 48], [28, 45], [24, 59],
  ];
  const extent = [2, 4, 8, 8, 8, 5][f];
  const visible = points.slice(0, extent);
  const width = [2, 4, 7, 5, 3, 1][f];

  stroke(ctx, visible, [p[0], p[2], p[3]], [width + 4, width + 1, 1]);

  if (f >= 1 && f <= 4) {
    stroke(ctx, [[29, 17], [41, 20], [46, 29], [53, 30]],
      [p[1], p[3]], [3, 1]);
    stroke(ctx, [[26, 30], [17, 32], [12, 40]],
      [p[1], p[3]], [3, 1]);
  }

  if (f >= 2 && f <= 4) {
    burst(ctx, 25, 57, 10 - f, [p[1], p[3], WHITE]);
    line(ctx, p[2], 8, 61, 46, 61, 2);
  }
}

function renderDarkOrb(ctx, f, p) {
  const phase = f * Math.PI / 3;

  for (let i = 0; i < 6; i++) {
    const a = phase + i * Math.PI / 3;
    const x1 = 32 + Math.cos(a) * 12;
    const y1 = 32 + Math.sin(a) * 12;
    const x2 = 32 + Math.cos(a + 0.22) * 18;
    const y2 = 32 + Math.sin(a + 0.22) * 18;
    const x3 = 32 + Math.cos(a - 0.12) * 24;
    const y3 = 32 + Math.sin(a - 0.12) * 24;
    stroke(ctx, [[x1, y1], [x2, y2], [x3, y3]],
      [p[0], p[2]], [3, 1]);
  }

  ellipse(ctx, p[0], 32, 32, 14, 14);
  ellipse(ctx, p[1], 32, 32, 11, 11);
  ellipse(ctx, p[0], 33, 33, 7, 7);
  arcStroke(ctx, 32, 32, 9, 9, phase, phase + 2.1,
    [p[2]], [2]);
  sparkle(ctx, p[3], 28, 27, 2);
}

function renderShockwave(ctx, f, p) {
  const rx = [5, 11, 18, 25, 29, 31, 31][f];
  const ry = [2, 3, 4, 5, 6, 6, 5][f];
  const thickness = [3, 3, 3, 3, 2, 1, 1][f];

  ring(ctx, p[0], 32, 58, rx + 2, ry + 2, thickness + 1);
  ring(ctx, p[2], 32, 57, rx, ry, thickness);
  if (f <= 4) ring(ctx, p[3], 32, 57, Math.max(2, rx - 3), Math.max(1, ry - 2), 1);

  particles(ctx, 'shockwave', f, [p[0], p[1], p[2]], {
    count: 12, x: 32, y: 56, speed: 3.4, gravity: 0.14,
    direction: -Math.PI / 2, spread: Math.PI * 1.6, size: 2,
  });
}

function renderChakram(ctx, f, p) {
  const spin = f * Math.PI / 2;
  const cx = 32;
  const cy = 32;

  ring(ctx, OUTLINE, cx, cy, 16, 16, 5);
  ring(ctx, p[1], cx, cy, 15, 15, 3);
  ring(ctx, p[3], cx, cy, 12, 12, 1);

  for (let i = 0; i < 4; i++) {
    const a = spin + i * Math.PI / 2;
    const a1 = a - 0.27;
    const a2 = a + 0.22;
    const tip = [
      cx + Math.cos(a + 0.16) * 22,
      cy + Math.sin(a + 0.16) * 22,
    ];

    polygon(ctx, OUTLINE, [
      [cx + Math.cos(a1) * 13, cy + Math.sin(a1) * 13],
      tip,
      [cx + Math.cos(a2) * 13, cy + Math.sin(a2) * 13],
    ]);
    line(ctx, p[2],
      cx + Math.cos(a1) * 15, cy + Math.sin(a1) * 15,
      tip[0] - Math.cos(a) * 2, tip[1] - Math.sin(a) * 2, 2);
  }

  rect(ctx, p[2], 3, 29 + (f % 2) * 5, 9, 1);
}

function renderCannonShell(ctx, f, p) {
  const trail = [0, 3, 1, 4][f];

  puff(ctx, 11 - trail, 32, 5, p);
  puff(ctx, 19 - trail, 34, 4, p);
  rect(ctx, p[0], 3, 25 + (f % 2), 5, 2);

  polygon(ctx, OUTLINE, [
    [21, 23], [44, 23], [53, 27], [57, 32],
    [53, 37], [44, 41], [21, 41], [18, 37], [18, 27],
  ]);
  polygon(ctx, p[1], [
    [22, 25], [43, 25], [51, 28], [55, 32],
    [51, 36], [43, 39], [22, 39], [20, 36], [20, 28],
  ]);
  rect(ctx, p[2], 25, 26, 17, 4);
  rect(ctx, p[0], 26, 25, 3, 14);
  rect(ctx, p[2], 30, 27, 2, 2);
  rect(ctx, p[3], 44, 27, 5, 2);
  rect(ctx, p[0], 23, 36, 20, 2);
}

function renderBuffUp(ctx, f, p) {
  const radius = [8, 12, 17, 20, 22, 22, 20, 15][f];
  ring(ctx, p[0], 32, 49, radius, 5, 3);
  ring(ctx, p[2], 32, 48, radius, 4, 1);

  for (let i = 0; i < 3; i++) {
    const x = 18 + i * 14;
    const age = (f + i * 2) % 8;
    const y = 49 - age * 4;
    const h = 10 + Math.min(age, 3) * 2;

    polygon(ctx, p[0], [
      [x - 4, y], [x - 4, y - h + 6], [x - 8, y - h + 6],
      [x, y - h - 2], [x + 8, y - h + 6],
      [x + 4, y - h + 6], [x + 4, y],
    ]);
    polygon(ctx, p[2], [
      [x - 2, y - 1], [x - 2, y - h + 5], [x - 5, y - h + 5],
      [x, y - h], [x + 5, y - h + 5],
      [x + 2, y - h + 5], [x + 2, y - 1],
    ]);
    rect(ctx, p[3], x, y - h + 1, 1, h - 2);
  }

  if (f >= 2 && f <= 6) {
    sparkle(ctx, p[3], 10, 27 + (f % 2) * 3, 2);
    sparkle(ctx, p[3], 54, 21 + (f % 3) * 3, 2);
  }
}

function renderClaw(ctx, f, p) {
  const progress = [0.15, 0.4, 0.72, 1, 1, 1][f];
  const width = [2, 5, 7, 7, 4, 2][f];

  for (let i = 0; i < 3; i++) {
    const x = 16 + i * 12;
    const startY = 10 + i * 3;
    const endX = x + 15 * progress;
    const endY = startY + 39 * progress;
    const middleX = x + 4 * progress;
    const middleY = startY + 20 * progress;

    stroke(ctx, [[x, startY], [middleX, middleY], [endX, endY]],
      [p[0], p[1], p[3]], [width + 3, width, 1]);
  }

  if (f >= 2 && f <= 4) {
    particles(ctx, 'claw', f, [p[2], p[3]], {
      count: 8, x: 32, y: 32, start: 2, speed: 2.6, spark: true,
    });
  }
}

function renderBreath(ctx, f, p) {
  const length = [8, 18, 31, 44, 53, 53, 47, 32][f];
  const half = [3, 6, 10, 15, 20, 22, 19, 13][f];
  const start = f >= 6 ? 8 + (f - 5) * 5 : 5;
  const tip = Math.min(62, 6 + length);
  const flicker = [0, 2, -1, 3, 0, -2, 2, 0][f];

  polygon(ctx, p[0], [
    [start, 29], [tip - 7, 32 - half], [tip, 27 - half * 0.5],
    [tip - 3, 32], [tip, 37 + half * 0.5],
    [tip - 8, 32 + half], [start, 35],
  ]);
  polygon(ctx, p[1], [
    [start, 30], [tip - 10, 32 - half * 0.7],
    [tip - 3, 32 - half * 0.35], [tip - 7, 32],
    [tip - 3, 32 + half * 0.35], [tip - 10, 32 + half * 0.7],
    [start, 34],
  ]);
  polygon(ctx, p[2], [
    [start, 31], [tip - 13, 32 - half * 0.35 + flicker],
    [tip - 7, 32], [tip - 13, 32 + half * 0.35 + flicker],
    [start, 33],
  ]);
  line(ctx, p[3], start + 2, 32, Math.max(start + 2, tip - 15), 32, 2);

  for (let i = 0; i < 5; i++) {
    const x = start + ((f * 5 + i * 11) % Math.max(1, tip - start));
    const spread = Math.max(1, (x - start) / Math.max(1, tip - start) * half);
    const y = 32 + (i % 2 ? 1 : -1) * spread * 0.55;
    rect(ctx, i % 2 ? p[2] : p[3], x, y, 2 + (i % 2), 2);
  }
}

const renderers = {
  impact: renderImpact,
  slash: renderSlash,
  cross_slash: renderCrossSlash,
  pierce: renderPierce,
  arrow: renderArrow,
  magic_orb: renderMagicOrb,
  fireball: renderFireball,
  explosion: renderExplosion,
  ice_shards: renderIceShards,
  frost_nova: renderFrostNova,
  poison_cloud: renderPoisonCloud,
  blood_splash: renderBloodSplash,
  holy_pillar: renderHolyPillar,
  heal_glow: renderHealGlow,
  shield_dome: renderShieldDome,
  lightning: renderLightning,
  dark_orb: renderDarkOrb,
  shockwave: renderShockwave,
  chakram: renderChakram,
  cannon_shell: renderCannonShell,
  buff_up: renderBuffUp,
  claw: renderClaw,
  breath: renderBreath,
};

function resolveName(name) {
  return typeof name === 'string' &&
    Object.prototype.hasOwnProperty.call(EFFECTS, name) &&
    Object.prototype.hasOwnProperty.call(renderers, name)
    ? name
    : 'impact';
}

function resolveFrame(frame, count) {
  const value = Number.isFinite(frame) ? Math.floor(frame) : 0;
  return ((value % count) + count) % count;
}

/**
 * Return a cached 64×64 canvas for the requested frame.
 *
 * Frame indices wrap, including negative indices. Treat returned canvases as
 * immutable: the same canvas is shared by subsequent calls with the same key.
 */
export function effectFrame(name, frame, palette) {
  const keyName = resolveName(name);
  const meta = EFFECTS[keyName];
  const index = resolveFrame(frame, meta.frames);
  const colors = Array.isArray(palette) && palette.length === 4 &&
    palette.every(color => typeof color === 'string')
    ? palette.slice()
    : meta.palette.slice();

  // JSON encoding avoids collisions even when CSS color strings contain "|".
  const key = `${keyName}|${index}|${JSON.stringify(colors)}`;
  const existing = cache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = FX_SIZE;
  canvas.height = FX_SIZE;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to create a 2D canvas context for skill effects.');

  ctx.imageSmoothingEnabled = false;
  renderers[keyName](ctx, index, colors);
  cache.set(key, canvas);
  return canvas;
}

/**
 * Draw a frame centered at (x, y). For ground effects, callers can place
 * the frame's bottom center at (groundX, groundY) by passing y = groundY - 32 * scale.
 *
 * Rotation is in radians. Flipping happens in the effect's local coordinates
 * before rotation. The caller's canvas state is restored afterward.
 */
export function drawEffect(
  ctx,
  name,
  frame,
  x,
  y,
  scale = 2,
  palette,
  { flip = false, rotate = 0 } = {},
) {
  const keyName = resolveName(name);
  const canvas = effectFrame(keyName, frame, palette);
  const pixelScale = Number.isFinite(scale) ? Math.max(1, Math.round(scale)) : 2;
  const angle = Number.isFinite(rotate) ? rotate : 0;

  ctx.save();
  try {
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = EFFECTS[keyName].blend;
    ctx.translate(Math.round(x), Math.round(y));
    if (angle) ctx.rotate(angle);
    ctx.scale(flip ? -pixelScale : pixelScale, pixelScale);
    ctx.drawImage(canvas, -FX_SIZE / 2, -FX_SIZE / 2);
  } finally {
    ctx.restore();
  }
}
