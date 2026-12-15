// Original procedural pixel art inspired by the bosses' broad themes.
// All coordinates are integer pixels in a transparent 96 × 96 frame.

import { ART, ART_PALETTES } from './boss-art.js';

export const BOSS_SIZE = 96;

export const BOSSES = {
  'Paradox Frozen Dragon Nest': {
    art: 'frost',
    name: 'Hiver',
    title: 'Paradox Frozen Dragon',
    element: 'ice',
    colors: ['#273954', '#47738e', '#80b9ca', '#d6f5f0'],
    notes: 'An original frost dragon with a crystal crown and drifting snow.'
  },
  'Bone Dragon Nest': {
    art: 'bone',
    name: 'Ash Golem',
    title: 'Bone Dragon',
    element: 'bone',
    colors: ['#493848', '#806b72', '#c3b9aa', '#f2e7cb'],
    notes: 'An original skeletal dragon with exposed ribs and a spectral core.'
  },
  'Black Dragon Nest Trial': {
    art: 'black',
    name: 'Feder',
    title: 'Black Dragon',
    element: 'dark',
    colors: ['#252039', '#46324f', '#78516b', '#bd7791'],
    notes: 'An original armored dragon with heavy horns and violet smoke.'
  },
  'Gold Dragon Nest': {
    art: 'gold',
    name: 'Corrupted Gold Dragon',
    title: 'Gold Dragon',
    element: 'light',
    colors: ['#694035', '#ad712e', '#e2ae4d', '#fff1ac'],
    notes: 'An original radiant dragon with a sun crest and golden wings.'
  },
  'Royal Castle Ruins': {
    art: 'rcr',
    name: 'Naxil',
    title: 'Crystal Wyvern',
    element: 'crystal',
    colors: ['#353052', '#665080', '#a783b6', '#f0d9ed'],
    notes: 'An original crystal wyvern with tall facets and a barbed tail.'
  },
  'Empress Dragon Nest': {
    art: 'empress',
    name: 'Empress Dragon',
    title: 'Nine-tailed Fox',
    element: 'empress',
    colors: ['#3a1d3f', '#7a2f5e', '#d46a8c', '#ffe0a8'],
    notes: 'An original nine-tailed fox spirit with small horns and regal ornaments.',
  }
};

// Each bespoke drawing brings its own palette; effects and UI reuse it.
for (const boss of Object.values(BOSSES)) {
  const p = boss.art && ART_PALETTES[boss.art];
  if (p?.colors?.length === 4) { boss.colors = p.colors; boss.accent = p.accent; }
}

export const BOSS_ANIMATIONS = ['idle', 'attack'];

const FALLBACK = {
  name: 'Unknown',
  title: 'Wandering Dragon',
  element: 'arcane',
  colors: ['#30354a', '#536078', '#8395a1', '#d9e2d9'],
  notes: 'An original wandering dragon.'
};

const OUTLINE = '#1b1726';
const cache = new Map();

function canonicalName(value) {
  const text = String(value ?? '').trim().toLowerCase()
    .replace(/\s*\((?:light|normal|hard|hardcore|ex|trial)\)\s*/g, ' ')
    .replace(/\s+/g, ' ').trim();

  if (text === 'royal castle ruins ex nest' ||
      text === 'royal castle ruins nest') return 'Royal Castle Ruins';

  for (const name of Object.keys(BOSSES)) {
    const key = name.toLowerCase();
    if (text === key ||
        text === `${key} light` ||
        text === `${key} normal` ||
        text === `${key} hard` ||
        text === `${key} hardcore` ||
        text === `${key} zero`) return name;
  }
  return null;
}

export function bossFor(nestName) {
  const key = canonicalName(nestName);
  return key ? BOSSES[key] : FALLBACK;
}

// Polygon filling uses a scanline test and fillRect only: no antialiased paths.
function polygon(ctx, color, points) {
  ctx.fillStyle = color;
  let minY = 95;
  let maxY = 0;
  for (const p of points) {
    minY = Math.min(minY, p[1]);
    maxY = Math.max(maxY, p[1]);
  }
  minY = Math.max(0, Math.floor(minY));
  maxY = Math.min(95, Math.ceil(maxY));
  for (let y = minY; y <= maxY; y++) {
    const crossings = [];
    const scanY = y + 0.5;
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      if ((a[1] <= scanY && b[1] > scanY) ||
          (b[1] <= scanY && a[1] > scanY)) {
        crossings.push(a[0] + (scanY - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
      }
    }
    crossings.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const left = Math.max(0, Math.ceil(crossings[i] - 0.5));
      const right = Math.min(95, Math.floor(crossings[i + 1] - 0.5));
      if (right >= left) ctx.fillRect(left, y, right - left + 1, 1);
    }
  }
}

function rect(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function shape(ctx, outer, inner, outline, fill) {
  polygon(ctx, outline, outer);
  polygon(ctx, fill, inner);
}

function sparkle(ctx, x, y, color, size = 2) {
  rect(ctx, color, x, y - size, 1, size * 2 + 1);
  rect(ctx, color, x - size, y, size * 2 + 1, 1);
}

function render(ctx, boss, anim, frame) {
  // Bespoke art for each boss (js/boss-art*.js); the old template is the fallback.
  const art = boss.art && ART[boss.art];
  if (art) {
    ctx.clearRect(0, 0, 96, 96);
    try { art(ctx, { anim, frame, colors: boss.colors, accent: boss.accent }); return; } catch (e) { console.warn('boss art failed', boss.art, e); ctx.clearRect(0, 0, 96, 96); }
  }
  const [shade, mid, light, shine] = boss.colors;
  const kind = boss.element;
  const attack = anim === 'attack';
  const bob = attack ? [0, -2, 2, 0][frame] : [0, -1, -2, -1][frame];
  const headX = attack ? [2, -4, -3, 1][frame] : [0, 0, -1, 0][frame];
  const wingY = attack ? [3, -3, -1, 2][frame] : [0, -2, -4, -2][frame];
  const tailY = attack ? [0, -2, 2, 1][frame] : [0, 1, 2, 1][frame];
  const P = (color, points) => polygon(ctx, color, points);
  const S = (outer, inner, fill) => shape(ctx, outer, inner, OUTLINE, fill);

  ctx.clearRect(0, 0, 96, 96);

  // Atmosphere sits behind the figure.
  if (kind === 'dark') {
    for (let i = 0; i < 4; i++) {
      const x = 76 + (i % 2) * 7;
      const y = 26 + i * 10 - frame * 2;
      rect(ctx, shade, x, y, 5, 4);
      rect(ctx, mid, x + 2, y - 2, 3, 2);
    }
  } else {
    const dots = [[18, 18], [31, 9], [86, 29], [89, 58], [19, 74]];
    dots.forEach(([x, y], i) => {
      const yy = y + ((frame + i) % 3) * 2;
      if (kind === 'bone') {
        rect(ctx, light, x, yy, 2, 2);
        rect(ctx, mid, x + 3, yy + 2, 1, 1);
      } else {
        sparkle(ctx, x, yy, i % 2 ? light : shine, i % 2 ? 1 : 2);
      }
    });
  }

  // Tail: the wyvern's raised, barbed tail gives it a distinct profile.
  if (kind === 'crystal') {
    S([[67, 66], [80, 62], [87, 50 + tailY], [90, 34 + tailY],
       [95, 29 + tailY], [94, 54 + tailY], [88, 72], [75, 77]],
      [[70, 68], [82, 65], [90, 52 + tailY], [92, 38 + tailY],
       [92, 53 + tailY], [86, 69], [76, 73]], mid);
    P(light, [[88, 40 + tailY], [87, 29 + tailY], [93, 35 + tailY]]);
    P(shine, [[91, 33 + tailY], [94, 25 + tailY], [94, 35 + tailY]]);
  } else {
    S([[68, 69], [80, 68], [87, 74 + tailY], [94, 69 + tailY],
       [92, 82 + tailY], [84, 86 + tailY], [73, 80], [67, 80]],
      [[70, 72], [80, 71], [87, 77 + tailY], [91, 75 + tailY],
       [90, 80 + tailY], [84, 82 + tailY], [74, 76]], mid);
    P(light, [[84, 75 + tailY], [89, 68 + tailY], [89, 77 + tailY]]);
  }

  // Far wing.
  S([[48, 51 + bob], [50, 27 + wingY], [64, 12 + wingY],
     [68, 7 + wingY], [72, 20 + wingY], [86, 15 + wingY],
     [91, 40 + wingY], [84, 35 + wingY], [80, 45 + wingY],
     [72, 39 + wingY], [67, 54 + bob]],
    [[52, 47 + bob], [53, 28 + wingY], [65, 16 + wingY],
     [68, 13 + wingY], [70, 25 + wingY], [84, 19 + wingY],
     [87, 35 + wingY], [82, 31 + wingY], [78, 40 + wingY],
     [71, 35 + wingY], [64, 50 + bob]], shade);
  P(mid, [[54, 30 + wingY], [65, 18 + wingY], [69, 27 + wingY],
          [61, 43 + wingY], [52, 48 + bob]]);
  P(mid, [[71, 27 + wingY], [83, 21 + wingY], [85, 32 + wingY],
          [80, 29 + wingY], [77, 37 + wingY]]);
  P(light, [[52, 47 + bob], [65, 18 + wingY], [67, 17 + wingY],
            [57, 45 + bob]]);
  P(light, [[63, 47 + bob], [82, 21 + wingY], [84, 20 + wingY],
            [68, 48 + bob]]);

  // Hind leg and body.
  S([[65, 69 + bob], [79, 68 + bob], [82, 79], [80, 88],
     [67, 89], [63, 85], [68, 80]],
    [[68, 72 + bob], [77, 72 + bob], [79, 79], [77, 85],
     [68, 85], [71, 80]], shade);
  S([[43, 51 + bob], [54, 43 + bob], [70, 45 + bob],
     [79, 55 + bob], [80, 70 + bob], [73, 80 + bob],
     [55, 82 + bob], [43, 75 + bob], [37, 62 + bob]],
    [[45, 53 + bob], [55, 47 + bob], [69, 49 + bob],
     [75, 56 + bob], [76, 69 + bob], [70, 76 + bob],
     [55, 78 + bob], [46, 72 + bob], [41, 62 + bob]], mid);
  P(light, [[47, 54 + bob], [57, 49 + bob], [68, 51 + bob],
            [73, 57 + bob], [66, 57 + bob], [58, 54 + bob],
            [48, 60 + bob]]);
  P(shade, [[44, 65 + bob], [54, 71 + bob], [68, 72 + bob],
            [75, 66 + bob], [72, 75 + bob], [56, 78 + bob],
            [47, 72 + bob]]);

  // Neck and chest.
  S([[32 + headX, 40 + bob], [46, 39 + bob], [54, 48 + bob],
     [54, 69 + bob], [46, 78 + bob], [34, 72 + bob],
     [36, 61 + bob], [29 + headX, 52 + bob]],
    [[34 + headX, 43 + bob], [45, 43 + bob], [50, 49 + bob],
     [50, 67 + bob], [44, 73 + bob], [38, 69 + bob],
     [40, 60 + bob], [33 + headX, 51 + bob]], mid);
  P(light, [[36 + headX, 45 + bob], [44, 44 + bob], [47, 50 + bob],
            [44, 59 + bob], [39, 62 + bob], [39, 54 + bob],
            [34 + headX, 50 + bob]]);
  P(shine, [[42, 60 + bob], [48, 56 + bob], [48, 60 + bob],
            [42, 64 + bob]]);
  P(light, [[41, 66 + bob], [48, 62 + bob], [48, 66 + bob],
            [40, 70 + bob]]);

  // Foreleg and claws.
  S([[43, 68 + bob], [53, 68 + bob], [54, 79], [49, 85],
     [49, 90], [34, 90], [32, 86], [38, 82]],
    [[43, 71 + bob], [49, 71 + bob], [50, 78], [45, 84],
     [45, 87], [36, 87], [41, 83]], mid);
  P(light, [[41, 73 + bob], [46, 72 + bob], [46, 79], [41, 83]]);
  for (const x of [34, 39, 44]) {
    P(shine, [[x, 86], [x + 3, 86], [x + 1, 90], [x - 1, 90]]);
  }

  // Head, snout and jaw, always looking left.
  const hx = headX;
  const hy = bob;
  S([[25 + hx, 29 + hy], [38 + hx, 25 + hy], [47 + hx, 31 + hy],
     [49 + hx, 43 + hy], [43 + hx, 51 + hy], [31 + hx, 51 + hy],
     [27 + hx, 47 + hy], [15 + hx, 46 + hy], [12 + hx, 40 + hy],
     [17 + hx, 34 + hy], [24 + hx, 34 + hy]],
    [[26 + hx, 32 + hy], [38 + hx, 29 + hy], [44 + hx, 33 + hy],
     [45 + hx, 42 + hy], [41 + hx, 47 + hy], [32 + hx, 47 + hy],
     [28 + hx, 43 + hy], [17 + hx, 43 + hy], [16 + hx, 40 + hy],
     [19 + hx, 37 + hy], [27 + hx, 37 + hy]], mid);
  P(light, [[18 + hx, 37 + hy], [27 + hx, 34 + hy], [37 + hx, 30 + hy],
            [42 + hx, 33 + hy], [38 + hx, 36 + hy], [28 + hx, 37 + hy],
            [24 + hx, 40 + hy], [17 + hx, 40 + hy]]);
  rect(ctx, OUTLINE, 19 + hx, 39 + hy, 2, 2);
  rect(ctx, OUTLINE, 28 + hx, 37 + hy, 9, 5);
  rect(ctx, kind === 'dark' ? '#ffb3c8' : shine, 29 + hx, 38 + hy, 6, 2);
  rect(ctx, OUTLINE, 31 + hx, 38 + hy, 2, 2);
  rect(ctx, shade, 16 + hx, 44 + hy, 12, 2);
  rect(ctx, shine, 20 + hx, 44 + hy, 2, 2);
  rect(ctx, shine, 25 + hx, 45 + hy, 2, 2);

  // Species-specific ornaments and front-facing surface details.
  if (kind === 'ice') {
    P(OUTLINE, [[29 + hx, 31 + hy], [29 + hx, 14 + hy],
                [35 + hx, 22 + hy], [40 + hx, 10 + hy],
                [43 + hx, 29 + hy]]);
    P(light, [[31 + hx, 27 + hy], [31 + hx, 19 + hy],
              [35 + hx, 25 + hy], [39 + hx, 16 + hy],
              [41 + hx, 28 + hy]]);
    P(shine, [[39 + hx, 17 + hy], [40 + hx, 23 + hy], [37 + hx, 25 + hy]]);
    for (const [x, y] of [[54, 45], [63, 43], [71, 47]]) {
      P(OUTLINE, [[x, y + bob], [x + 3, y - 8 + bob], [x + 7, y + 2 + bob]]);
      P(shine, [[x + 2, y + bob], [x + 3, y - 4 + bob], [x + 5, y + bob]]);
    }
  } else if (kind === 'bone') {
    P(OUTLINE, [[30 + hx, 30 + hy], [27 + hx, 19 + hy],
                [31 + hx, 14 + hy], [35 + hx, 29 + hy]]);
    P(shine, [[31 + hx, 27 + hy], [30 + hx, 19 + hy], [32 + hx, 23 + hy]]);
    rect(ctx, shade, 53, 57 + bob, 18, 13);
    for (let i = 0; i < 3; i++) {
      P(shine, [[54 + i * 6, 54 + bob], [57 + i * 6, 55 + bob],
                [59 + i * 6, 66 + bob], [56 + i * 6, 70 + bob],
                [54 + i * 6, 68 + bob], [56 + i * 6, 65 + bob]]);
    }
    rect(ctx, '#7ed7c0', 61, 60 + bob, 3, 4);
    rect(ctx, '#d8fff0', 62, 60 + bob, 1, 2);
  } else if (kind === 'dark') {
    P(OUTLINE, [[29 + hx, 31 + hy], [21 + hx, 22 + hy],
                [24 + hx, 14 + hy], [31 + hx, 23 + hy],
                [37 + hx, 28 + hy]]);
    P(light, [[30 + hx, 27 + hy], [25 + hx, 21 + hy],
              [25 + hx, 18 + hy], [32 + hx, 25 + hy]]);
    P(OUTLINE, [[39 + hx, 30 + hy], [43 + hx, 15 + hy],
                [49 + hx, 13 + hy], [46 + hx, 26 + hy],
                [45 + hx, 34 + hy]]);
    P(light, [[41 + hx, 29 + hy], [45 + hx, 19 + hy],
              [47 + hx, 17 + hy], [44 + hx, 29 + hy]]);
    for (const x of [54, 61, 68]) {
      P(shade, [[x, 54 + bob], [x + 7, 51 + bob],
                [x + 10, 57 + bob], [x + 4, 63 + bob]]);
      rect(ctx, light, x + 3, 55 + bob, 4, 1);
    }
  } else if (kind === 'light') {
    P(OUTLINE, [[27 + hx, 31 + hy], [24 + hx, 20 + hy],
                [30 + hx, 24 + hy], [34 + hx, 12 + hy],
                [38 + hx, 24 + hy], [45 + hx, 19 + hy],
                [42 + hx, 32 + hy]]);
    P(shine, [[29 + hx, 28 + hy], [28 + hx, 24 + hy],
              [32 + hx, 27 + hy], [34 + hx, 17 + hy],
              [37 + hx, 28 + hy], [42 + hx, 23 + hy],
              [40 + hx, 30 + hy]]);
    P(shine, [[55, 53 + bob], [61, 50 + bob], [59, 58 + bob],
              [68, 54 + bob], [63, 63 + bob], [54, 65 + bob]]);
    rect(ctx, light, 57, 66 + bob, 12, 2);
  } else if (kind === 'crystal') {
    P(OUTLINE, [[27 + hx, 31 + hy], [27 + hx, 17 + hy],
                [33 + hx, 23 + hy], [38 + hx, 9 + hy],
                [43 + hx, 30 + hy]]);
    P(light, [[29 + hx, 27 + hy], [29 + hx, 21 + hy],
              [34 + hx, 27 + hy], [38 + hx, 15 + hy],
              [41 + hx, 28 + hy]]);
    P(shine, [[38 + hx, 15 + hy], [39 + hx, 23 + hy],
              [36 + hx, 26 + hy]]);
    for (const [x, y] of [[55, 45], [65, 47], [72, 52]]) {
      P(OUTLINE, [[x, y + 4 + bob], [x + 2, y - 8 + bob],
                  [x + 8, y + bob], [x + 6, y + 7 + bob]]);
      P(light, [[x + 2, y + 2 + bob], [x + 3, y - 4 + bob],
                [x + 6, y + bob], [x + 5, y + 4 + bob]]);
      rect(ctx, shine, x + 3, y - 3 + bob, 1, 5);
    }
  } else if (kind === 'empress') {
    // Royal mantle: a row of tall spines down the back.
    for (const [x, y, h] of [[50, 40, 9], [57, 41, 12], [64, 44, 10], [70, 49, 8]]) {
      P(OUTLINE, [[x - 3, y + 3 + bob], [x, y - h + bob], [x + 4, y + 3 + bob]]);
      P(light, [[x - 1, y + 2 + bob], [x, y - h + 3 + bob], [x + 2, y + 2 + bob]]);
    }
    // Jewelled tiara: five gold points with a teal centre gem.
    P(OUTLINE, [[25 + hx, 32 + hy], [25 + hx, 22 + hy], [29 + hx, 26 + hy],
                [32 + hx, 17 + hy], [35 + hx, 25 + hy], [38 + hx, 13 + hy],
                [41 + hx, 25 + hy], [44 + hx, 18 + hy], [46 + hx, 32 + hy]]);
    P(shine, [[27 + hx, 30 + hy], [27 + hx, 25 + hy], [29 + hx, 28 + hy],
              [32 + hx, 21 + hy], [35 + hx, 28 + hy], [38 + hx, 17 + hy],
              [40 + hx, 28 + hy], [43 + hx, 22 + hy], [44 + hx, 30 + hy]]);
    rect(ctx, OUTLINE, 36 + hx, 24 + hy, 5, 5);
    rect(ctx, '#7ff0e0', 37 + hx, 25 + hy, 3, 3);
    rect(ctx, '#ffffff', 37 + hx, 25 + hy, 1, 1);
    rect(ctx, '#7ff0e0', 29 + hx, 28 + hy, 2, 2);
    rect(ctx, '#7ff0e0', 43 + hx, 27 + hy, 2, 2);
    // Gem pendant on the chest, hung from a gold chain.
    rect(ctx, shine, 38, 52 + bob, 10, 1);
    P(OUTLINE, [[41, 54 + bob], [46, 54 + bob], [48, 58 + bob], [44, 64 + bob], [39, 58 + bob]]);
    P('#7ff0e0', [[42, 56 + bob], [45, 56 + bob], [46, 58 + bob], [44, 62 + bob], [41, 58 + bob]]);
    rect(ctx, '#ffffff', 42, 56 + bob, 1, 2);
  } else {
    P(light, [[29 + hx, 30 + hy], [31 + hx, 19 + hy],
              [36 + hx, 28 + hy], [41 + hx, 18 + hy], [43 + hx, 31 + hy]]);
  }

  // Wind-up, breath, impact flash, recovery.
  if (attack) {
    const mouthX = 13 + hx;
    const mouthY = 43 + hy;
    if (frame === 0) {
      sparkle(ctx, Math.max(3, mouthX - 3), mouthY, shine, 2);
    } else if (frame === 1) {
      P(mid, [[mouthX, mouthY - 2], [mouthX, mouthY + 4],
              [2, 57], [1, 48], [4, 39]]);
      P(light, [[mouthX, mouthY], [mouthX - 2, mouthY + 3],
                [3, 53], [4, 45]]);
      P(shine, [[mouthX - 2, mouthY + 1], [4, 49], [5, 47]]);
      sparkle(ctx, 4, 51, shine, 2);
    } else if (frame === 2) {
      P(light, [[3, 43], [8, 46], [14, 43], [11, 50],
                [15, 56], [8, 53], [4, 59], [4, 52], [0, 49]]);
      rect(ctx, shine, 5, 47, 4, 5);
      sparkle(ctx, 17, 53, shine, 2);
    } else {
      rect(ctx, light, Math.max(1, mouthX - 8), mouthY + 4, 3, 2);
      rect(ctx, shine, Math.max(1, mouthX - 13), mouthY + 7, 2, 2);
    }
  }
}

function normalizedFrame(value) {
  const n = Number(value);
  return Number.isFinite(n) ? ((Math.floor(n) % 4) + 4) % 4 : 0;
}

function getFrame(boss, anim, frame) {
  // Boss object identity keeps fallback and named entries distinct.
  let byAnimation = cache.get(boss);
  if (!byAnimation) {
    byAnimation = new Map();
    cache.set(boss, byAnimation);
  }
  const key = `${anim}:${frame}`;
  if (!byAnimation.has(key)) {
    const surface = document.createElement('canvas');
    surface.width = BOSS_SIZE;
    surface.height = BOSS_SIZE;
    const ctx = surface.getContext('2d');
    if (!ctx) throw new Error('A 2D canvas context is required.');
    render(ctx, boss, anim, frame);
    byAnimation.set(key, ctx.getImageData(0, 0, BOSS_SIZE, BOSS_SIZE));
  }
  return byAnimation.get(key);
}

export function drawBoss(canvas, nestName, {
  anim = 'idle',
  frame = 0,
  flip = false
} = {}) {
  const animation = anim === 'attack' ? 'attack' : 'idle';
  const image = getFrame(bossFor(nestName), animation, normalizedFrame(frame));
  canvas.width = BOSS_SIZE;
  canvas.height = BOSS_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('A 2D canvas context is required.');
  ctx.imageSmoothingEnabled = false;

  if (!flip) {
    ctx.putImageData(image, 0, 0);
    return;
  }

  // Mirror pixels directly; no canvas scaling or transform is needed.
  const mirrored = ctx.createImageData(BOSS_SIZE, BOSS_SIZE);
  for (let y = 0; y < BOSS_SIZE; y++) {
    for (let x = 0; x < BOSS_SIZE; x++) {
      const from = (y * BOSS_SIZE + x) * 4;
      const to = (y * BOSS_SIZE + BOSS_SIZE - 1 - x) * 4;
      mirrored.data[to] = image.data[from];
      mirrored.data[to + 1] = image.data[from + 1];
      mirrored.data[to + 2] = image.data[from + 2];
      mirrored.data[to + 3] = image.data[from + 3];
    }
  }
  ctx.putImageData(mirrored, 0, 0);
}

export function animateBoss(canvas, nestName, {
  anim = 'idle',
  fps = 6
} = {}) {
  const rate = Number.isFinite(Number(fps)) && Number(fps) > 0
    ? Number(fps) : 6;
  let stopped = false;
  let requestId = null;
  let start = null;
  let lastFrame = -1;

  function tick(time) {
    if (stopped) return;
    if (start === null) start = time;
    const frame = Math.floor((time - start) * rate / 1000) % 4;
    if (frame !== lastFrame) {
      drawBoss(canvas, nestName, { anim, frame });
      lastFrame = frame;
    }
    requestId = requestAnimationFrame(tick);
  }

  requestId = requestAnimationFrame(tick);
  return function stop() {
    stopped = true;
    if (requestId !== null) cancelAnimationFrame(requestId);
  };
}
