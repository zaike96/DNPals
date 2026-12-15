// DNPals: original, procedurally layered 48 × 48 pixel characters.
import { SPEC_STYLE, SPECS } from './pixel-specs.js';
export { SPECS };
export const SIZE = 48;

export const SKINS = [
  { id: 'pale',   S: '#ffe4cf', light: '#fff2df', s: '#e6ae9e', deep: '#b77879' },
  { id: 'light',  S: '#f3cfb0', light: '#ffe5c7', s: '#d99b87', deep: '#a96769' },
  { id: 'medium', S: '#dcaa82', light: '#f4c99e', s: '#b87b68', deep: '#86535b' },
  { id: 'tan',    S: '#bd805c', light: '#dca581', s: '#965c50', deep: '#70434b' },
  { id: 'deep',   S: '#805039', light: '#ac7152', s: '#603c3b', deep: '#492e38' },
];

export const HAIR_COLORS = [
  { id: 'black',  H: '#393647', light: '#716879', h: '#242335', deep: '#191a29' },
  { id: 'brown',  H: '#80533f', light: '#b9875d', h: '#553647', deep: '#352838' },
  { id: 'blonde', H: '#e8ba65', light: '#ffe3a0', h: '#b27b4e', deep: '#704c52' },
  { id: 'silver', H: '#c7d5df', light: '#f4f2e9', h: '#8293ac', deep: '#515d7d' },
  { id: 'red',    H: '#bd4b42', light: '#f58b64', h: '#823547', deep: '#502c40' },
  { id: 'blue',   H: '#5288d1', light: '#91c9ec', h: '#385b9e', deep: '#303b70' },
  { id: 'pink',   H: '#e583ad', light: '#ffc2d0', h: '#ac568d', deep: '#713b70' },
  { id: 'green',  H: '#57a77a', light: '#a1d897', h: '#397564', deep: '#30505a' },
];

export const HAIR_STYLES = ['short', 'long', 'spiky', 'ponytail'];
export const ANIMATIONS = ['idle', 'walk', 'attack'];

export const BASE_CLASSES = [
  { name: 'Warrior', weapon: 'greatsword', hair: 'short',
    pal: { light: '#f38a69', base: '#bd4d46', shade: '#7b3546', deep: '#472c3c', trim: '#edc37b', boot: '#59424b' } },
  { name: 'Archer', weapon: 'bow', hair: 'short',
    pal: { light: '#a8d278', base: '#598d59', shade: '#365b54', deep: '#293b46', trim: '#dfbd78', boot: '#654c43' } },
  { name: 'Sorceress', weapon: 'staff', hair: 'long',
    pal: { light: '#c4a0ef', base: '#8760b8', shade: '#583d85', deep: '#3a305e', trim: '#f0c477', boot: '#523d68' } },
  { name: 'Cleric', weapon: 'mace', hair: 'short',
    pal: { light: '#fff9e8', base: '#e0e5ed', shade: '#a6b5ce', deep: '#687a9d', trim: '#e9bb59', boot: '#6d6170' } },
  { name: 'Academic', weapon: 'blaster', hair: 'short',
    pal: { light: '#8ddbd0', base: '#43a3a6', shade: '#33707e', deep: '#304958', trim: '#f3ac59', boot: '#634a4b' } },
  { name: 'Kali', weapon: 'chakram', hair: 'long',
    pal: { light: '#f798b9', base: '#ca5489', shade: '#893d72', deep: '#58345d', trim: '#f5c765', boot: '#76465a' } },
  { name: 'Assassin', weapon: 'twinblades', hair: 'short',
    pal: { light: '#7786b4', base: '#495777', shade: '#303951', deep: '#20283b', trim: '#a6b4d2', boot: '#34384b' } },
  { name: 'Lancea', weapon: 'spear', hair: 'ponytail',
    pal: { light: '#f08172', base: '#b9434a', shade: '#762e45', deep: '#452b40', trim: '#f0c86d', boot: '#483947' } },
  { name: 'Machina', weapon: 'gauntlets', hair: 'short',
    pal: { light: '#d5e4e9', base: '#91a6b5', shade: '#5d7189', deep: '#39465d', trim: '#f4a858', boot: '#475463' } },
  { name: 'Vandar', weapon: 'katana', hair: 'spiky',
    pal: { light: '#8bd4a0', base: '#429a77', shade: '#2e6c62', deep: '#28464d', trim: '#f0ce83', boot: '#625044' } },
  { name: 'Arta', weapon: 'wand', hair: 'ponytail',
    pal: { light: '#ffc384', base: '#e47d40', shade: '#a74f45', deep: '#64384a', trim: '#fff0c8', boot: '#60404a' } },
];

export function baseClass(name) {
  return BASE_CLASSES.find((item) => item.name === name) || BASE_CLASSES[0];
}

const INK = '#252538';
const STEEL = { light: '#f4f3e9', base: '#b8cad4', shade: '#758aa2', deep: '#45566f' };
const GOLD = { light: '#fff0a5', base: '#e8bb5b', shade: '#b27a48', deep: '#704a4b' };
const WOOD = { light: '#d9a66e', base: '#986748', shade: '#654459', deep: '#403248' };

// Each cached entry contains four separately rendered frames and, for idle,
// a blink variant. The cache is bounded so arbitrary customization stays cheap.
const frameCache = new Map();
const CACHE_LIMIT = 160;

function normalize(look = {}) {
  const cls = baseClass(look.base);
  const skin = SKINS.find((item) => item.id === look.skin) || SKINS[1];
  const hair = HAIR_COLORS.find((item) => item.id === look.hairColor) || HAIR_COLORS[0];
  const style = HAIR_STYLES.includes(look.hair) ? look.hair : cls.hair;
  // A specialization (unlocked at Lv 5) can recolor the outfit and add gear, weapon and FX.
  const specName = SPECS[look.spec]?.base === cls.name ? look.spec : null;
  const spec = specName ? SPEC_STYLE[specName] || {} : null;
  const outfit = spec?.pal ? { ...cls, pal: { ...cls.pal, ...spec.pal } } : cls;
  return { cls: outfit, skin, hair, style, specName, spec };
}

// Everything a specialization drawer needs, passed in at draw time.
const HELPERS = { rect, polygon, line, outlinedLine, box, gem, sparkle, ring, INK, STEEL, GOLD, WOOD };
function kit(n, anim, f, by, right, left) {
  const attack = anim === 'attack';
  return {
    anim, f, by, right, left, attack, active: attack && (f === 1 || f === 2), flash: attack && f === 2, pulse: f % 2 === 0,
    pal: n.cls.pal, skin: n.skin, hair: n.hair, base: n.cls.name, spec: n.specName, h: HELPERS,
  };
}

function rect(ctx, x, y, w, h, color) {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function polygon(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

// Bresenham lines keep diagonal equipment crisp, without canvas rotation.
function line(ctx, x0, y0, x1, y1, color, width = 1) {
  x0 = Math.round(x0); y0 = Math.round(y0);
  x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
  const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  let error = dx + dy;
  for (;;) {
    rect(ctx, x0 - Math.floor(width / 2), y0 - Math.floor(width / 2), width, width, color);
    if (x0 === x1 && y0 === y1) break;
    const e = 2 * error;
    if (e >= dy) { error += dy; x0 += sx; }
    if (e <= dx) { error += dx; y0 += sy; }
  }
}

function outlinedLine(ctx, x0, y0, x1, y1, color, width = 1) {
  line(ctx, x0, y0, x1, y1, INK, width + 2);
  line(ctx, x0, y0, x1, y1, color, width);
}

function box(ctx, x, y, w, h, p) {
  rect(ctx, x, y, w, h, INK);
  rect(ctx, x + 1, y + 1, w - 2, h - 2, p.base);
  rect(ctx, x + 1, y + 1, w - 2, 1, p.light);
  rect(ctx, x + 1, y + h - 2, w - 2, 1, p.shade);
  rect(ctx, x + w - 2, y + 2, 1, h - 4, p.shade);
}

function gem(ctx, x, y, color, highlight = '#fff5de') {
  rect(ctx, x + 1, y, 3, 1, INK);
  rect(ctx, x, y + 1, 5, 3, INK);
  rect(ctx, x + 1, y + 4, 3, 1, INK);
  rect(ctx, x + 1, y + 1, 3, 3, color);
  rect(ctx, x + 1, y + 1, 1, 1, highlight);
}

function sparkle(ctx, x, y, color) {
  rect(ctx, x, y - 2, 1, 5, color);
  rect(ctx, x - 2, y, 5, 1, color);
  rect(ctx, x, y, 1, 1, '#fff9de');
}

function ring(ctx, x, y, r, color) {
  // A stepped ring, constructed from integer pixels.
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = dx * dx + dy * dy;
      if (d <= r * r + r && d >= (r - 1.5) * (r - 1.5)) {
        rect(ctx, x + dx, y + dy, 1, 1, color);
      }
    }
  }
}

function backLayer(ctx, n, anim, f, by) {
  const { cls, hair, style } = n;
  const p = cls.pal;
  const sway = anim === 'walk' ? [0, 1, 0, -1][f] : [0, 0, 1, 0][f];

  if (cls.name === 'Lancea') {
    polygon(ctx, [[16, 26 + by], [30, 26 + by], [33 + sway, 40],
      [28 + sway, 43], [15 + sway, 40]], INK);
    polygon(ctx, [[17, 27 + by], [29, 27 + by], [31 + sway, 39],
      [28 + sway, 41], [16 + sway, 39]], '#38476f');
    line(ctx, 18, 28 + by, 18 + sway, 38, '#66789e');
    line(ctx, 29, 29 + by, 30 + sway, 39, '#252e4c');
  }

  if (style === 'long' || cls.name === 'Sorceress' || cls.name === 'Kali') {
    polygon(ctx, [[15, 15 + by], [31, 15 + by], [32 + sway, 31 + by],
      [29 + sway, 35 + by], [25, 32 + by], [20, 34 + by],
      [15 + sway, 32 + by]], INK);
    polygon(ctx, [[16, 16 + by], [30, 16 + by], [31 + sway, 30 + by],
      [29 + sway, 33 + by], [25, 31 + by], [20, 32 + by],
      [16 + sway, 31 + by]], hair.H);
    line(ctx, 17, 18 + by, 17 + sway, 29 + by, hair.light);
    line(ctx, 29, 19 + by, 30 + sway, 30 + by, hair.h);
  } else if (style === 'ponytail') {
    polygon(ctx, [[29, 14 + by], [34, 14 + by], [36 + sway, 20 + by],
      [34 + sway, 27 + by], [31 + sway, 29 + by], [32, 21 + by]], INK);
    polygon(ctx, [[30, 15 + by], [33, 15 + by], [35 + sway, 20 + by],
      [33 + sway, 26 + by], [32 + sway, 27 + by], [33, 20 + by]], hair.H);
    line(ctx, 32, 16 + by, 34 + sway, 21 + by, hair.light);
  }

  if (cls.name === 'Archer') {
    outlinedLine(ctx, 15, 24 + by, 12, 34 + by, WOOD.base, 3);
    line(ctx, 12, 24 + by, 11, 21 + by, STEEL.light);
    line(ctx, 14, 24 + by, 14, 20 + by, STEEL.light);
  }
  if (cls.name === 'Kali') {
    outlinedLine(ctx, 27, 34 + by, 32 + sway, 40 + by, p.shade, 2);
    outlinedLine(ctx, 28, 34 + by, 35 + sway, 37 + by, p.base, 2);
    rect(ctx, 32 + sway, 39 + by, 2, 2, GOLD.base);
  }
  if (cls.name === 'Vandar') {
    outlinedLine(ctx, 30, 13 + by, 35 + sway, 17 + by, '#c95056', 2);
    outlinedLine(ctx, 30, 14 + by, 34 + sway, 20 + by, '#a63c51', 2);
  }
}

function legs(ctx, n, anim, f, by) {
  const p = n.cls.pal;
  const step = anim === 'walk' ? [0, 2, 0, -2][f] : 0;
  const robe = n.cls.name === 'Sorceress' || n.cls.name === 'Cleric';

  if (robe) {
    polygon(ctx, [[18, 32 + by], [28, 32 + by], [31 + Math.sign(step), 41],
      [16 + Math.sign(step), 41]], INK);
    polygon(ctx, [[19, 33 + by], [27, 33 + by], [29 + Math.sign(step), 40],
      [18 + Math.sign(step), 40]], p.base);
    line(ctx, 19, 35 + by, 18 + Math.sign(step), 39, p.light);
    line(ctx, 27, 35 + by, 28 + Math.sign(step), 39, p.shade);
    rect(ctx, 20, 39, 7, 1, p.trim);
  } else {
    box(ctx, 18 - step, 34, 6, 8, { light: p.light, base: p.shade, shade: p.deep });
    box(ctx, 24 + step, 34, 6, 8, { light: p.light, base: p.shade, shade: p.deep });
    rect(ctx, 17 - step, 39, 7, 4, INK);
    rect(ctx, 18 - step, 39, 5, 2, p.boot);
    rect(ctx, 23 + step, 39, 7, 4, INK);
    rect(ctx, 24 + step, 39, 5, 2, p.boot);
    rect(ctx, 18 - step, 40, 3, 1, p.trim);
    rect(ctx, 24 + step, 40, 3, 1, p.trim);
  }
}

function torso(ctx, n, by) {
  const { cls, skin } = n;
  const p = cls.pal;
  rect(ctx, 21, 24 + by, 5, 4, INK);
  rect(ctx, 22, 24 + by, 3, 3, skin.s);
  polygon(ctx, [[18, 26 + by], [28, 26 + by], [32, 29 + by],
    [30, 36 + by], [17, 36 + by], [15, 29 + by]], INK);
  polygon(ctx, [[18, 27 + by], [28, 27 + by], [30, 29 + by],
    [29, 35 + by], [18, 35 + by], [17, 29 + by]], p.base);
  line(ctx, 18, 28 + by, 21, 27 + by, p.light);
  rect(ctx, 28, 30 + by, 1, 4, p.shade);
  rect(ctx, 19, 33 + by, 10, 2, p.deep);
  rect(ctx, 20, 33 + by, 8, 1, p.trim);
  rect(ctx, 23, 33 + by, 2, 2, GOLD.light);

  if (cls.name === 'Warrior' || cls.name === 'Lancea') {
    box(ctx, 15, 27 + by, 6, 5, STEEL);
    box(ctx, 27, 27 + by, 6, 5, STEEL);
    rect(ctx, 21, 28 + by, 5, 3, p.shade);
    rect(ctx, 22, 28 + by, 3, 1, p.trim);
  } else if (cls.name === 'Academic') {
    line(ctx, 19, 28 + by, 26, 34 + by, WOOD.base, 2);
    box(ctx, 26, 32 + by, 5, 5, WOOD);
  } else if (cls.name === 'Kali') {
    rect(ctx, 20, 29 + by, 7, 2, p.trim);
    rect(ctx, 21, 31 + by, 5, 2, skin.S);
  } else if (cls.name === 'Cleric') {
    rect(ctx, 22, 28 + by, 3, 5, '#6485b7');
    rect(ctx, 23, 28 + by, 1, 5, GOLD.light);
    rect(ctx, 21, 30 + by, 5, 1, GOLD.base);
  } else if (cls.name === 'Arta') {
    rect(ctx, 22, 28 + by, 3, 5, p.trim);
    rect(ctx, 23, 29 + by, 1, 1, p.deep);
    rect(ctx, 23, 31 + by, 1, 1, p.deep);
  } else {
    rect(ctx, 22, 28 + by, 3, 3, p.shade);
    rect(ctx, 22, 28 + by, 3, 1, p.light);
  }
}

function head(ctx, n, by, blink) {
  const { cls, skin, hair, style } = n;
  const p = cls.pal;
  const hood = cls.name === 'Archer' || cls.name === 'Assassin';

  if (hood) {
    polygon(ctx, [[15, 12 + by], [18, 8 + by], [28, 8 + by],
      [32, 12 + by], [33, 24 + by], [29, 27 + by],
      [17, 27 + by], [14, 24 + by]], INK);
    polygon(ctx, [[16, 12 + by], [19, 9 + by], [27, 9 + by],
      [31, 12 + by], [32, 23 + by], [29, 25 + by],
      [17, 25 + by], [15, 23 + by]], p.shade);
    line(ctx, 17, 12 + by, 20, 10 + by, p.light);
    line(ctx, 30, 13 + by, 31, 22 + by, p.deep);
  } else {
    polygon(ctx, [[15, 14 + by], [17, 10 + by], [21, 8 + by],
      [28, 9 + by], [31, 12 + by], [32, 21 + by],
      [29, 25 + by], [17, 25 + by], [14, 21 + by]], INK);
    polygon(ctx, [[16, 14 + by], [18, 11 + by], [21, 9 + by],
      [28, 10 + by], [30, 13 + by], [31, 21 + by],
      [28, 24 + by], [18, 24 + by], [15, 21 + by]], hair.H);
    rect(ctx, 17, 12 + by, 2, 6, hair.light);
    rect(ctx, 29, 14 + by, 2, 8, hair.h);
    if (style === 'spiky') {
      polygon(ctx, [[16, 13 + by], [16, 7 + by], [20, 10 + by],
        [22, 5 + by], [25, 9 + by], [30, 7 + by], [30, 14 + by]], INK);
      polygon(ctx, [[17, 11 + by], [17, 9 + by], [20, 11 + by],
        [22, 7 + by], [25, 11 + by], [29, 9 + by], [29, 13 + by]], hair.H);
      rect(ctx, 21, 10 + by, 3, 1, hair.light);
    }
  }

  // Face and ears.
  rect(ctx, 15, 17 + by, 3, 5, INK);
  rect(ctx, 29, 17 + by, 3, 5, INK);
  rect(ctx, 16, 18 + by, 2, 3, skin.s);
  rect(ctx, 29, 18 + by, 2, 3, skin.s);
  polygon(ctx, [[18, 14 + by], [28, 14 + by], [30, 17 + by],
    [30, 22 + by], [28, 25 + by], [19, 25 + by],
    [17, 23 + by], [17, 17 + by]], INK);
  polygon(ctx, [[18, 15 + by], [28, 15 + by], [29, 17 + by],
    [29, 22 + by], [27, 24 + by], [19, 24 + by],
    [18, 22 + by]], skin.S);
  rect(ctx, 19, 16 + by, 8, 1, skin.light);
  rect(ctx, 19, 23 + by, 8, 1, skin.s);
  rect(ctx, 18, 21 + by, 2, 1, skin.deep);
  rect(ctx, 27, 21 + by, 2, 1, skin.deep);

  if (blink) {
    rect(ctx, 19, 19 + by, 3, 1, INK);
    rect(ctx, 25, 19 + by, 3, 1, INK);
  } else {
    rect(ctx, 19, 18 + by, 3, 4, INK);
    rect(ctx, 25, 18 + by, 3, 4, INK);
    rect(ctx, 20, 19 + by, 2, 2, '#506582');
    rect(ctx, 26, 19 + by, 2, 2, '#506582');
    rect(ctx, 19, 18 + by, 1, 1, '#fffaf0');
    rect(ctx, 25, 18 + by, 1, 1, '#fffaf0');
  }
  rect(ctx, 22, 22 + by, 3, 1, skin.deep);
  rect(ctx, 23, 23 + by, 1, 1, skin.light);

  // Fringe sits in front of the face, leaving both eyes visible.
  polygon(ctx, [[17, 14 + by], [19, 11 + by], [28, 11 + by],
    [30, 14 + by], [29, 17 + by], [26, 16 + by],
    [24, 14 + by], [22, 17 + by], [18, 17 + by]], hair.deep);
  polygon(ctx, [[18, 14 + by], [20, 12 + by], [27, 12 + by],
    [29, 14 + by], [29, 16 + by], [26, 15 + by],
    [24, 13 + by], [21, 16 + by], [18, 16 + by]], hair.H);
  rect(ctx, 19, 13 + by, 5, 1, hair.light);
  rect(ctx, 26, 13 + by, 2, 1, hair.light);

  if (cls.name === 'Assassin') {
    rect(ctx, 17, 21 + by, 13, 4, INK);
    rect(ctx, 18, 21 + by, 11, 3, p.base);
    rect(ctx, 19, 21 + by, 8, 1, p.light);
    rect(ctx, 26, 23 + by, 3, 1, p.shade);
  }

  headgear(ctx, n, by);
}

function headgear(ctx, n, by) {
  const { cls } = n;
  const p = cls.pal;
  switch (cls.name) {
    case 'Warrior':
      rect(ctx, 16, 13 + by, 15, 3, INK);
      rect(ctx, 17, 13 + by, 13, 2, '#d85d55');
      rect(ctx, 18, 13 + by, 5, 1, '#ffae82');
      rect(ctx, 29, 14 + by, 3, 2, '#a83d4b');
      break;
    case 'Archer':
      line(ctx, 16, 13 + by, 19, 10 + by, p.light);
      line(ctx, 19, 10 + by, 28, 10 + by, p.base);
      rect(ctx, 29, 12 + by, 2, 4, p.shade);
      break;
    case 'Sorceress':
      line(ctx, 18, 14 + by, 28, 14 + by, GOLD.base);
      gem(ctx, 21, 12 + by, '#ee75b4');
      break;
    case 'Cleric':
      polygon(ctx, [[17, 13 + by], [18, 7 + by], [22, 5 + by],
        [27, 7 + by], [30, 13 + by]], INK);
      polygon(ctx, [[18, 12 + by], [19, 8 + by], [22, 6 + by],
        [26, 8 + by], [29, 12 + by]], '#f7f4e9');
      rect(ctx, 22, 7 + by, 2, 5, GOLD.base);
      rect(ctx, 20, 9 + by, 6, 1, GOLD.base);
      rect(ctx, 18, 12 + by, 11, 1, '#9aadc8');
      break;
    case 'Academic':
      rect(ctx, 16, 11 + by, 15, 4, INK);
      rect(ctx, 17, 12 + by, 13, 2, WOOD.base);
      box(ctx, 17, 10 + by, 6, 5, STEEL);
      box(ctx, 24, 10 + by, 6, 5, STEEL);
      rect(ctx, 19, 11 + by, 2, 2, '#76dce1');
      rect(ctx, 26, 11 + by, 2, 2, '#76dce1');
      break;
    case 'Kali':
      gem(ctx, 15, 10 + by, '#f18ab2', GOLD.light);
      rect(ctx, 16, 11 + by, 3, 3, '#f7b7cb');
      rect(ctx, 17, 12 + by, 1, 1, GOLD.base);
      break;
    case 'Assassin':
      line(ctx, 17, 13 + by, 20, 10 + by, p.light);
      line(ctx, 20, 10 + by, 28, 10 + by, p.base);
      break;
    case 'Lancea':
      polygon(ctx, [[17, 12 + by], [18, 9 + by], [28, 9 + by],
        [30, 12 + by], [29, 15 + by], [27, 13 + by],
        [19, 13 + by], [17, 15 + by]], INK);
      rect(ctx, 19, 10 + by, 9, 2, STEEL.base);
      rect(ctx, 20, 10 + by, 6, 1, STEEL.light);
      rect(ctx, 22, 11 + by, 3, 2, GOLD.base);
      outlinedLine(ctx, 23, 9 + by, 25, 4 + by, '#f5c966', 2);
      line(ctx, 25, 4 + by, 29, 5 + by, '#f18b66', 2);
      break;
    case 'Machina':
      outlinedLine(ctx, 16, 16 + by, 17, 10 + by, STEEL.shade, 2);
      outlinedLine(ctx, 17, 10 + by, 29, 10 + by, STEEL.base, 2);
      box(ctx, 14, 15 + by, 5, 6, STEEL);
      box(ctx, 28, 15 + by, 5, 6, STEEL);
      rect(ctx, 15, 17 + by, 2, 2, '#7cf2eb');
      rect(ctx, 30, 17 + by, 2, 2, '#7cf2eb');
      break;
    case 'Vandar':
      rect(ctx, 16, 13 + by, 15, 3, INK);
      rect(ctx, 17, 13 + by, 13, 2, '#cf5057');
      rect(ctx, 18, 13 + by, 6, 1, '#ff9b7a');
      break;
    case 'Arta':
      box(ctx, 20, 4 + by, 9, 8, { light: '#80576a', base: '#49344c', shade: '#2e293e' });
      rect(ctx, 21, 9 + by, 7, 2, '#ef9960');
      rect(ctx, 18, 11 + by, 13, 2, INK);
      rect(ctx, 19, 11 + by, 11, 1, GOLD.base);
      break;
  }
}

function arm(ctx, x, y, hx, hy, p, skin) {
  outlinedLine(ctx, x, y, hx, hy, p.shade, 4);
  line(ctx, x, y, hx, hy, p.base, 2);
  rect(ctx, hx - 2, hy - 2, 5, 5, INK);
  rect(ctx, hx - 1, hy - 1, 3, 3, skin.S);
  rect(ctx, hx - 1, hy - 1, 2, 1, skin.light);
}

function weapon(ctx, n, anim, f, by, right, left) {
  const name = n.cls.name;
  const attack = anim === 'attack';
  const active = attack && (f === 1 || f === 2);
  const flash = attack && f === 2;
  const pulse = f % 2 === 0;
  const [hx, hy] = right;
  const [lx, ly] = left;

  switch (name) {
    case 'Warrior': {
      const tip = active ? [43, hy - 5] : [36, 10 + by];
      outlinedLine(ctx, hx, hy, tip[0], tip[1], STEEL.shade, 4);
      line(ctx, hx, hy, tip[0] - 1, tip[1], STEEL.base, 2);
      line(ctx, hx + 1, hy - 2, tip[0] - 1, tip[1] + 1, STEEL.light);
      outlinedLine(ctx, hx - 3, hy - 2, hx + 3, hy + 2, GOLD.base, 1);
      outlinedLine(ctx, hx - 1, hy + 1, hx - 2, hy + 4, WOOD.base, 1);
      if (flash) line(ctx, 37, hy - 11, 44, hy - 7, '#fff0bd');
      break;
    }
    case 'Archer': {
      const bowX = hx + 3;
      outlinedLine(ctx, bowX, hy - 10, bowX + 3, hy - 6, WOOD.base);
      outlinedLine(ctx, bowX + 3, hy - 6, bowX + 4, hy, WOOD.light);
      outlinedLine(ctx, bowX + 4, hy, bowX + 3, hy + 6, WOOD.base);
      outlinedLine(ctx, bowX + 3, hy + 6, bowX, hy + 10, WOOD.shade);
      line(ctx, bowX, hy - 10, active ? hx - 3 : bowX, hy, '#f3e4c6');
      line(ctx, active ? hx - 3 : bowX, hy, bowX, hy + 10, '#f3e4c6');
      if (active) {
        line(ctx, hx - 3, hy, 43, hy, STEEL.light);
        rect(ctx, 42, hy - 1, 2, 3, GOLD.base);
      }
      break;
    }
    case 'Sorceress': {
      outlinedLine(ctx, hx, hy + 9, hx, hy - 15, WOOD.base, 2);
      gem(ctx, hx - 2, hy - 20, pulse || active ? '#ff99d5' : '#df66bc');
      rect(ctx, hx - 1, hy - 18, 1, 1, '#fff8ec');
      if (flash) {
        sparkle(ctx, 41, hy - 16, '#ffd0eb');
        sparkle(ctx, 37, hy - 23, '#f6a7df');
      }
      break;
    }
    case 'Cleric': {
      outlinedLine(ctx, hx, hy + 3, hx + (active ? 7 : 0), hy - 8, WOOD.base, 2);
      const mx = hx + (active ? 7 : 0), my = hy - 10;
      box(ctx, mx - 3, my - 3, 7, 7, STEEL);
      rect(ctx, mx - 1, my - 4, 3, 2, GOLD.base);
      rect(ctx, lx - 5, ly - 5, 11, 11, INK);
      rect(ctx, lx - 4, ly - 4, 9, 9, GOLD.base);
      rect(ctx, lx - 3, ly - 3, 7, 7, '#f5f1e5');
      rect(ctx, lx, ly - 3, 1, 7, '#6c8db8');
      rect(ctx, lx - 3, ly, 7, 1, '#6c8db8');
      if (flash) sparkle(ctx, mx + 4, my - 2, '#fff1aa');
      break;
    }
    case 'Academic': {
      box(ctx, hx - 3, hy - 5, 11, 8, {
        light: '#b9e5dc', base: '#579aa4', shade: '#416779'
      });
      box(ctx, hx + 5, hy - 4, 5, 6, STEEL);
      rect(ctx, hx - 1, hy - 4, 4, 2, pulse || active ? '#98fff1' : '#56c8cf');
      rect(ctx, hx + 1, hy + 2, 2, 4, WOOD.base);
      if (flash) {
        rect(ctx, hx + 10, hy - 3, 3, 4, '#ffdb80');
        rect(ctx, hx + 13, hy - 2, 2, 2, '#fff5c4');
      }
      break;
    }
    case 'Kali': {
      const cx = hx + (active ? 5 : 2), cy = hy - (active ? 4 : 3);
      ring(ctx, cx, cy, 6, INK);
      ring(ctx, cx, cy, 5, GOLD.base);
      rect(ctx, cx - 3, cy - 4, 3, 1, GOLD.light);
      rect(ctx, cx + 4, cy, 1, 2, GOLD.shade);
      if (flash) {
        line(ctx, cx + 3, cy - 7, cx + 6, cy - 5, '#ffe5a1');
        line(ctx, cx - 6, cy + 5, cx - 3, cy + 7, '#ffe5a1');
      }
      break;
    }
    case 'Vandar': {
      const tx = active ? 43 : 39, ty = active ? hy - 5 : hy - 15;
      outlinedLine(ctx, hx, hy, tx, ty, STEEL.shade, 3);
      line(ctx, hx, hy - 1, tx, ty, STEEL.light);
      outlinedLine(ctx, hx - 2, hy - 2, hx + 2, hy + 2, GOLD.base);
      outlinedLine(ctx, hx - 2, hy + 2, hx - 4, hy + 4, '#606a91', 2);
      if (flash) line(ctx, 37, hy - 10, 43, hy - 8, '#d9e9ff');
      break;
    }
    case 'Lancea': {
      const tx = active ? 44 : hx, ty = active ? hy - 6 : 3 + by;
      const ex = active ? hx - 8 : hx, ey = active ? hy + 5 : 42;
      outlinedLine(ctx, ex, ey, tx, ty, WOOD.base, 2);
      line(ctx, tx - 1, ty + 1, tx, ty - 2, STEEL.light, 2);
      rect(ctx, tx - 2, ty + 2, 4, 2, GOLD.base);
      if (flash) line(ctx, 39, hy - 10, 44, hy - 10, '#ffedb3');
      break;
    }
    case 'Machina': {
      const gauntlet = (x, y) => {
        box(ctx, x - 4, y - 4, 9, 9, STEEL);
        rect(ctx, x - 3, y - 2, 7, 3, pulse || active ? '#7df8ed' : '#45b7c5');
        rect(ctx, x - 3, y - 3, 3, 1, '#e6ffff');
        rect(ctx, x - 3, y + 2, 7, 1, '#eea45b');
      };
      gauntlet(lx, ly);
      gauntlet(hx, hy);
      if (flash) sparkle(ctx, hx + 6, hy - 2, '#fff0a7');
      break;
    }
    case 'Assassin': {
      const blade = (x, y, dir) => {
        const tx = x + dir * (active ? 9 : 5);
        const ty = y - (active ? 4 : 10);
        outlinedLine(ctx, x, y, tx, ty, STEEL.shade, 3);
        line(ctx, x, y - 1, tx, ty, STEEL.light);
        line(ctx, x - 2, y + 1, x + 2, y + 1, GOLD.base);
      };
      blade(lx, ly, -1);
      blade(hx, hy, 1);
      if (flash) line(ctx, 36, hy - 8, 42, hy - 6, '#e5f8ef');
      break;
    }
    case 'Arta': {
      const tx = hx + (active ? 7 : 2), ty = hy - (active ? 8 : 12);
      outlinedLine(ctx, hx, hy + 3, tx, ty, '#79506d', 2);
      sparkle(ctx, tx, ty, GOLD.light);
      ring(ctx, lx - 1, ly - 2, 6, INK);
      ring(ctx, lx - 1, ly - 2, 5, '#ed9c61');
      rect(ctx, lx - 4, ly - 6, 3, 1, GOLD.light);
      if (flash) {
        sparkle(ctx, 42, 17 + by, '#fff1b6');
        sparkle(ctx, 38, 13 + by, '#ffb9ce');
      }
      break;
    }
  }
}

function makeFrame(n, anim, frame, blink = false) {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const f = ((frame % 4) + 4) % 4;
  const by = anim === 'walk' ? [0, -1, 0, -1][f] :
    anim === 'idle' ? [0, -1, -1, 0][f] : [0, -1, 0, 0][f];
  const attack = anim === 'attack';
  const active = attack && (f === 1 || f === 2);
  const swing = anim === 'walk' ? [0, 2, 0, -2][f] : 0;
  let right = [32, 32 + by + swing];
  let left = [15, 32 + by - swing];

  if (active) {
    right = [35, 30 + by];
    if (n.cls.name === 'Machina') right = [39, 29 + by];
    if (n.cls.name === 'Archer') left = [19, 29 + by];
    if (n.cls.name === 'Assassin') left = [12, 30 + by];
  }
  // Keep long equipment and effects within the 48-pixel frame.
  if (n.cls.name === 'Sorceress') right = [35, 32 + by];
  if (n.cls.name === 'Lancea') right = [35, 31 + by];
  if (n.cls.name === 'Archer') right = [34, 31 + by];
  if (n.cls.name === 'Academic') right = active ? [32, 30 + by] : [31, 31 + by];
  if (n.cls.name === 'Kali') right = active ? [35, 31 + by] : [34, 32 + by];
  if (n.cls.name === 'Arta') left = [12, 32 + by];

  const k = n.spec ? kit(n, anim, f, by, right, left) : null;
  if (k && n.spec.back) n.spec.back(ctx, k);
  backLayer(ctx, n, anim, f, by);
  legs(ctx, n, anim, f, by);
  torso(ctx, n, by);
  if (k && n.spec.body) n.spec.body(ctx, k);
  arm(ctx, 18, 29 + by, left[0], left[1], n.cls.pal, n.skin);
  arm(ctx, 29, 29 + by, right[0], right[1], n.cls.pal, n.skin);
  head(ctx, n, by, blink);
  if (k && n.spec.head) n.spec.head(ctx, k);
  if (k && n.spec.weapon) n.spec.weapon(ctx, k); // replaces the base weapon
  else weapon(ctx, n, anim, f, by, right, left);
  if (k && n.spec.fx) n.spec.fx(ctx, k);

  // Fingers overlap handles so the weapon reads as held.
  if (!['Machina', 'Cleric', 'Kali'].includes(n.cls.name)) {
    rect(ctx, right[0] - 1, right[1] - 1, 3, 2, n.skin.S);
    rect(ctx, right[0] - 1, right[1] - 1, 2, 1, n.skin.light);
  }
  return canvas;
}

function framesFor(look, anim) {
  const n = normalize(look);
  const action = ANIMATIONS.includes(anim) ? anim : 'idle';
  const key = [n.cls.name, n.specName || '', n.skin.id, n.hair.id, n.style, action].join('|');
  let entry = frameCache.get(key);
  if (entry) {
    frameCache.delete(key);
    frameCache.set(key, entry);
    return entry;
  }
  entry = {
    frames: [0, 1, 2, 3].map((f) => makeFrame(n, action, f)),
    blink: action === 'idle' ? makeFrame(n, action, 0, true) : null,
  };
  frameCache.set(key, entry);
  if (frameCache.size > CACHE_LIMIT) frameCache.delete(frameCache.keys().next().value);
  return entry;
}

export function drawCharacter(canvas, look = {}, {
  anim = 'idle', frame = 0, shadow = true, flip = false,
} = {}) {
  const action = ANIMATIONS.includes(anim) ? anim : 'idle';
  const tick = Number.isFinite(frame) ? Math.floor(frame) : 0;
  const entry = framesFor(look, action);
  const index = ((tick % 4) + 4) % 4;
  // One blink over a 32-tick idle cycle, about every 4.5 seconds at 7 fps.
  const blink = action === 'idle' && ((tick % 32) + 32) % 32 === 28;

  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  if (shadow) {
    rect(ctx, 15, 44, 18, 1, 'rgba(0,0,0,0.24)');
    rect(ctx, 18, 45, 12, 1, 'rgba(0,0,0,0.15)');
  }
  if (flip) {
    ctx.translate(SIZE, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(blink ? entry.blink : entry.frames[index], 0, 0);
}

export function animateCharacter(canvas, look = {}, { anim = 'idle', fps } = {}) {
  const action = ANIMATIONS.includes(anim) ? anim : 'idle';
  const rate = Number.isFinite(fps) && fps > 0 ? Math.min(fps, 60) : 7;
  let stopped = false;
  let request = 0;
  let start = null;
  let lastTick = -1;

  function tick(time) {
    if (stopped) return;
    if (start === null) start = time;
    const elapsed = Math.floor((time - start) * rate / 1000);
    // Four attack poses followed by two ticks of recovery.
    const frame = action === 'attack' ? Math.min(elapsed % 6, 3) : elapsed;
    if (elapsed !== lastTick) {
      drawCharacter(canvas, look, { anim: action, frame });
      lastTick = elapsed;
    }
    request = requestAnimationFrame(tick);
  }

  drawCharacter(canvas, look, { anim: action, frame: 0 });
  request = requestAnimationFrame(tick);
  return () => {
    stopped = true;
    cancelAnimationFrame(request);
  };
}

export function spriteSheet(look = {}) {
  const sheet = document.createElement('canvas');
  sheet.width = SIZE * 4;
  sheet.height = SIZE * ANIMATIONS.length;
  const ctx = sheet.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ANIMATIONS.forEach((anim, row) => {
    const entry = framesFor(look, anim);
    entry.frames.forEach((frame, col) => {
      ctx.drawImage(frame, col * SIZE, row * SIZE);
    });
  });
  return sheet;
}
