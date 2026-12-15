function aura(ctx, k, c, shape) {
  const { line, rect } = k.h;
  const y = k.by;
  const s = k.pulse ? 1 : 0;
  if (shape === 'wings') {
    line(ctx, 16, 26 + y, 8, 19 + y, c);
    line(ctx, 8, 19 + y, 11, 29 + y, c);
    line(ctx, 11, 29 + y, 16, 32 + y, c);
    line(ctx, 31, 26 + y, 39, 19 + y, c);
    line(ctx, 39, 19 + y, 36, 29 + y, c);
    line(ctx, 36, 29 + y, 31, 32 + y, c);
  } else if (shape === 'cape') {
    k.h.polygon(ctx, [[16, 27 + y], [30, 27 + y], [36 + s, 40], [29, 38], [23, 42], [17, 38], [10 - s, 40]], c);
  } else if (shape === 'thorns') {
    line(ctx, 16, 30 + y, 10, 25 + y, c, 2);
    line(ctx, 12, 27 + y, 11, 22 + y, c);
    line(ctx, 31, 30 + y, 37, 25 + y, c, 2);
    line(ctx, 35, 27 + y, 37, 22 + y, c);
  } else if (shape === 'spirits') {
    rect(ctx, 8, 24 + y - s, 5, 6, c);
    rect(ctx, 9, 22 + y - s, 3, 2, c);
    rect(ctx, 9, 30 + y - s, 1, 2, c);
    rect(ctx, 12, 30 + y - s, 1, 1, c);
    rect(ctx, 9, 25 + y - s, 1, 1, '#f8eaff');
    rect(ctx, 11, 25 + y - s, 1, 1, '#f8eaff');
  } else if (shape === 'orbit') {
    line(ctx, 9, 18 + y, 7, 23 + y, c);
    line(ctx, 7, 23 + y, 9, 28 + y, c);
    line(ctx, 38, 18 + y, 40, 23 + y, c);
    line(ctx, 40, 23 + y, 38, 28 + y, c);
    rect(ctx, 7, 20 + y + s, 2, 2, c);
    rect(ctx, 39, 25 + y - s, 2, 2, c);
  }
}

function armor(ctx, k, accent, type) {
  const { rect, line, polygon } = k.h;
  const y = k.by;
  if (type === 'sash') {
    line(ctx, 18, 28 + y, 27, 35 + y, accent, 2);
    rect(ctx, 25, 34 + y, 3, 2, '#fff1cb');
  } else if (type === 'plate') {
    polygon(ctx, [[20, 27 + y], [27, 27 + y], [28, 32 + y], [24, 34 + y], [19, 32 + y]], accent);
    line(ctx, 21, 28 + y, 26, 28 + y, '#fff1d1');
    rect(ctx, 23, 29 + y, 2, 3, k.pal.deep);
  } else if (type === 'straps') {
    line(ctx, 19, 27 + y, 27, 34 + y, accent);
    line(ctx, 27, 27 + y, 19, 34 + y, accent);
    rect(ctx, 22, 30 + y, 3, 3, k.pal.deep);
    rect(ctx, 23, 30 + y, 1, 2, '#fff3d2');
  } else {
    rect(ctx, 19, 28 + y, 9, 4, k.pal.deep);
    rect(ctx, 20, 29 + y, 7, 2, accent);
    rect(ctx, 23, 28 + y, 1, 5, '#fff3d2');
  }
}

function crown(ctx, k, accent, type) {
  const { line, rect, polygon } = k.h;
  const y = k.by;
  if (type === 'horns') {
    line(ctx, 17, 13 + y, 14, 7 + y, accent, 2);
    line(ctx, 29, 13 + y, 32, 7 + y, accent, 2);
    rect(ctx, 14, 7 + y, 1, 2, '#fff3d2');
    rect(ctx, 32, 7 + y, 1, 2, '#fff3d2');
  } else if (type === 'halo') {
    line(ctx, 18, 5 + y, 28, 5 + y, accent);
    line(ctx, 16, 6 + y, 18, 5 + y, accent);
    line(ctx, 28, 5 + y, 30, 6 + y, accent);
    rect(ctx, 21, 4 + y, 4, 1, '#fff9e5');
  } else if (type === 'crest') {
    polygon(ctx, [[20, 12 + y], [23, 5 + y], [26, 12 + y], [23, 15 + y]], accent);
    rect(ctx, 23, 8 + y, 1, 4, '#fff6dc');
  } else if (type === 'ears') {
    polygon(ctx, [[16, 13 + y], [15, 7 + y], [20, 11 + y]], accent);
    polygon(ctx, [[27, 11 + y], [32, 7 + y], [31, 13 + y]], accent);
    rect(ctx, 16, 9 + y, 1, 2, '#fff0d8');
    rect(ctx, 30, 9 + y, 1, 2, '#fff0d8');
  } else {
    line(ctx, 17, 14 + y, 29, 14 + y, accent, 2);
    rect(ctx, 22, 12 + y, 3, 3, '#fff5d6');
    rect(ctx, 23, 13 + y, 1, 1, accent);
  }
}

function heldWeapon(ctx, k, kind, accent) {
  const { line, outlinedLine, rect, polygon, ring, box, gem, INK, STEEL } = k.h;
  const [x, y] = k.right;
  const [lx, ly] = k.left;

  if (kind === 'fan') {
    const fx = x + 1, fy = y - 3;
    polygon(ctx, [[x, y], [x - 3, y - 9], [x + 1, y - 13], [x + 6, y - 11], [x + 8, y - 5]], INK);
    polygon(ctx, [[x, y - 1], [x - 2, y - 9], [x + 1, y - 12], [x + 5, y - 10], [x + 7, y - 5]], accent);
    line(ctx, fx, fy, x + 1, y - 11, '#fff2dc');
    line(ctx, fx, fy, x + 5, y - 9, '#fff2dc');
    gem(ctx, lx - 2, ly - 4, accent);
  } else if (kind === 'chakram') {
    ring(ctx, x + 2, y - 3, 6, INK);
    ring(ctx, x + 2, y - 3, 5, accent);
    rect(ctx, x, y - 8, 3, 1, '#fff5df');
    gem(ctx, lx - 2, ly - 4, accent);
  } else if (kind === 'dagger') {
    const tx = k.active ? x + 8 : x + 4;
    const ty = k.active ? y - 4 : y - 10;
    outlinedLine(ctx, x, y, tx, ty, accent, 3);
    line(ctx, x, y - 1, tx, ty, '#fff4df');
    line(ctx, x - 2, y + 1, x + 2, y + 1, accent);
    outlinedLine(ctx, lx, ly + 3, lx - 2, ly - 7, accent, 2);
    line(ctx, lx - 2, ly - 7, lx + 1, ly - 9, accent, 2);
    line(ctx, lx + 1, ly - 9, lx + 3, ly - 7, accent);
  } else if (kind === 'spear' || kind === 'lance') {
    const tx = k.active ? 43 : x;
    const ty = k.active ? y - 5 : 5 + k.by;
    const ex = k.active ? x - 7 : x;
    const ey = k.active ? y + 5 : 42;
    outlinedLine(ctx, ex, ey, tx, ty, k.pal.deep, 2);
    line(ctx, ex, ey, tx, ty, accent);
    if (k.active) {
      polygon(ctx, [[40, ty - 3], [46, ty], [40, ty + 3]], accent);
      line(ctx, 41, ty, 45, ty, '#fff9e7');
    } else {
      polygon(ctx, [[tx, ty - 3], [tx - 3, ty + 4], [tx + 3, ty + 4]], accent);
      line(ctx, tx, ty - 2, tx, ty + 3, '#fff9e7');
    }
    if (kind === 'lance') {
      rect(ctx, x - 3, y - 3, 6, 4, INK);
      rect(ctx, x - 2, y - 2, 4, 2, accent);
    }
    box(ctx, lx - 3, ly - 3, 6, 6, { light: '#fff3dd', base: accent, shade: k.pal.deep });
  } else if (kind === 'fist') {
    box(ctx, x - 5, y - 5, 10, 10, { light: '#f5f6e8', base: accent, shade: k.pal.deep });
    rect(ctx, x - 4, y - 2, 8, 3, k.pal.shade);
    rect(ctx, x - 3, y - 1, 2, 1, '#fff6df');
    rect(ctx, x, y - 1, 2, 1, '#fff6df');
    box(ctx, lx - 3, ly - 3, 7, 7, { light: '#f5f6e8', base: accent, shade: k.pal.deep });
  } else if (kind === 'blaster') {
    box(ctx, x - 6, y - 5, 11, 9, { light: '#f5f6e8', base: accent, shade: k.pal.deep });
    rect(ctx, x + 4, y - 3, 4, 5, INK);
    rect(ctx, x + 4, y - 2, 3, 3, accent);
    rect(ctx, x - 4, y - 3, 4, 2, '#fff6df');
    line(ctx, lx - 3, ly, lx + 2, ly, accent, 2);
    line(ctx, lx - 3, ly, lx - 4, ly - 3, accent);
  } else if (kind === 'sword' || kind === 'broad') {
    const tx = k.active ? 43 : 39;
    const ty = k.active ? y - 5 : y - 15;
    outlinedLine(ctx, x, y, tx, ty, accent, kind === 'broad' ? 4 : 2);
    line(ctx, x, y - 1, tx, ty, '#fff9e7');
    line(ctx, x - 2, y - 2, x + 2, y + 2, k.pal.trim, 2);
    line(ctx, lx - 4, ly - 2, lx + 3, ly - 2, accent, 2);
    line(ctx, lx - 3, ly - 4, lx - 3, ly, k.pal.trim);
    line(ctx, lx + 2, ly - 4, lx + 2, ly, k.pal.trim);
  } else {
    outlinedLine(ctx, x, y + 3, x + 4, y - 11, k.pal.deep, 2);
    ring(ctx, x + 4, y - 12, 3, accent);
    rect(ctx, x + 3, y - 13, 3, 3, '#fff7e5');
    box(ctx, lx - 4, ly - 4, 8, 8, { light: '#fff1da', base: accent, shade: k.pal.deep });
    rect(ctx, lx - 1, ly - 3, 2, 6, '#fff1da');
  }
}

function effect(ctx, k, c, type) {
  const { line, rect, ring, sparkle, polygon } = k.h;
  const y = k.by;
  const shift = k.pulse ? 0 : 2;
  if (!k.active) {
    if (type === 'souls' || type === 'phantom') {
      rect(ctx, 7 + shift, 16 + y, 3, 3, c);
      rect(ctx, 8 + shift, 19 + y, 1, 2, c);
      rect(ctx, 39 - shift, 14 + y, 2, 3, c);
      rect(ctx, 40 - shift, 17 + y, 1, 2, c);
    } else if (type === 'orbit' || type === 'sigil') {
      ring(ctx, 8 + shift, 15 + y, 2, c);
      rect(ctx, 39 - shift, 20 + y, 2, 2, c);
    } else {
      sparkle(ctx, 8 + shift, 15 + y, c);
      rect(ctx, 39 - shift, 14 + y, 2, 2, c);
    }
    return;
  }

  if (type === 'beam') {
    rect(ctx, 39, 22 + y, 8, 3, c);
    rect(ctx, 41, 23 + y, 6, 1, '#fffce9');
    line(ctx, 41, 19 + y, 46, 18 + y, c);
  } else if (type === 'slash') {
    line(ctx, 38, 13 + y, 43, 17 + y, c, 2);
    line(ctx, 43, 17 + y, 46, 23 + y, c, 2);
    line(ctx, 46, 23 + y, 44, 29 + y, c, 2);
    if (k.flash) line(ctx, 39, 14 + y, 44, 19 + y, '#fff9e7');
  } else if (type === 'thrust') {
    line(ctx, 37, 19 + y, 46, 19 + y, c, 2);
    line(ctx, 39, 16 + y, 46, 16 + y, '#fff8df');
    line(ctx, 40, 22 + y, 46, 22 + y, c);
  } else if (type === 'burst') {
    line(ctx, 41, 16 + y, 41, 22 + y, c, 2);
    line(ctx, 38, 19 + y, 46, 19 + y, c, 2);
    line(ctx, 38, 16 + y, 44, 22 + y, '#fff7dc');
    line(ctx, 44, 16 + y, 38, 22 + y, '#fff7dc');
  } else if (type === 'flame') {
    polygon(ctx, [[37, 24 + y], [39, 17 + y], [41, 20 + y], [43, 14 + y], [46, 22 + y], [44, 26 + y]], c);
    polygon(ctx, [[40, 24 + y], [42, 19 + y], [44, 24 + y]], '#fff0a0');
  } else if (type === 'ice') {
    polygon(ctx, [[40, 12 + y], [43, 18 + y], [41, 25 + y], [38, 19 + y]], c);
    line(ctx, 40, 14 + y, 41, 23 + y, '#f7ffff');
    line(ctx, 44, 13 + y, 46, 16 + y, c);
  } else if (type === 'claws') {
    line(ctx, 37, 15 + y, 43, 20 + y, c, 2);
    line(ctx, 38, 19 + y, 44, 24 + y, c, 2);
    line(ctx, 39, 23 + y, 45, 28 + y, c, 2);
  } else if (type === 'souls' || type === 'phantom') {
    rect(ctx, 39, 15 + y, 6, 7, c);
    rect(ctx, 40, 13 + y, 4, 2, c);
    rect(ctx, 40, 22 + y, 1, 2, c);
    rect(ctx, 43, 22 + y, 1, 3, c);
    rect(ctx, 40, 17 + y, 1, 1, '#fff9ec');
    rect(ctx, 43, 17 + y, 1, 1, '#fff9ec');
    if (type === 'phantom') line(ctx, 37, 26 + y, 46, 20 + y, '#fff1e5', 2);
  } else if (type === 'sigil') {
    ring(ctx, 41, 19 + y, 5, c);
    line(ctx, 37, 19 + y, 45, 19 + y, '#fff8de');
    line(ctx, 41, 15 + y, 41, 23 + y, '#fff8de');
  } else if (type === 'orbit') {
    ring(ctx, 41, 19 + y, 5, c);
    rect(ctx, 39, 17 + y, 5, 5, '#fff6df');
    rect(ctx, 40, 18 + y, 3, 3, c);
    rect(ctx, 35, 13 + y, 2, 2, c);
  } else if (type === 'cards') {
    rect(ctx, 39, 13 + y, 6, 8, c);
    rect(ctx, 40, 14 + y, 4, 6, '#fff9e7');
    rect(ctx, 41, 16 + y, 2, 2, '#ed6b88');
    ring(ctx, 40, 27 + y, 3, c);
  }
  if (k.flash) sparkle(ctx, 45, 10 + y, '#fff9e7');
}

function makeStyle(pal, accent, backColor, backShape, armorType, headType, weaponType, fxType) {
  return {
    pal,
    back(ctx, k) { aura(ctx, k, backColor, backShape); },
    body(ctx, k) { armor(ctx, k, accent, armorType); },
    head(ctx, k) { crown(ctx, k, accent, headType); },
    weapon(ctx, k) { heldWeapon(ctx, k, weaponType, accent); },
    fx(ctx, k) { effect(ctx, k, accent, fxType); },
  };
}

export const STYLE = {
  'Dark Summoner': makeStyle(
    { light: '#a990d7', base: '#685084', shade: '#49365f', deep: '#29253e', trim: '#c7a7ef' },
    '#b58aeb', '#49365e', 'spirits', 'straps', 'horns', 'fan', 'souls'
  ),
  'Soul Eater': makeStyle(
    { light: '#aab9c9', base: '#58637c', shade: '#3f4964', deep: '#282a40', trim: '#a9e2d3' },
    '#83d5c0', '#435c69', 'orbit', 'band', 'crest', 'fan', 'sigil'
  ),
  'Blade Dancer': makeStyle(
    { light: '#f6b08d', base: '#cf665c', shade: '#8e4056', deep: '#512f48', trim: '#ffe0a2' },
    '#ffd08a', '#873e55', 'cape', 'sash', 'band', 'chakram', 'slash'
  ),
  'Spirit Dancer': makeStyle(
    { light: '#b7e9dd', base: '#67aaa9', shade: '#477a8c', deep: '#30475f', trim: '#e4fff0' },
    '#9cf1dc', '#477987', 'spirits', 'sash', 'halo', 'chakram', 'souls'
  ),
  'Oracle Elder': makeStyle(
    { light: '#fff1c2', base: '#c5a4d6', shade: '#786497', deep: '#493c63', trim: '#ffe9a0' },
    '#ffe49a', '#8c78ad', 'wings', 'plate', 'halo', 'fan', 'sigil'
  ),
  'Ripper': makeStyle(
    { light: '#f7a06d', base: '#af4b3b', shade: '#713447', deep: '#362936', trim: '#ffd080' },
    '#ff9a53', '#793747', 'cape', 'straps', 'horns', 'dagger', 'flame'
  ),
  'Raven': makeStyle(
    { light: '#a8afd1', base: '#4e5577', shade: '#34394f', deep: '#222638', trim: '#a8c6e0' },
    '#a1b9df', '#30354b', 'wings', 'straps', 'crest', 'dagger', 'slash'
  ),
  'Light Fury': makeStyle(
    { light: '#fff9df', base: '#d9d8c6', shade: '#96a7b4', deep: '#56667e', trim: '#ffe697' },
    '#ffe89d', '#a6b5bc', 'wings', 'band', 'halo', 'dagger', 'sigil'
  ),
  'Abyss Walker': makeStyle(
    { light: '#b293dc', base: '#67518a', shade: '#44365f', deep: '#27263d', trim: '#dbb8ff' },
    '#c29aff', '#423456', 'thorns', 'plate', 'horns', 'dagger', 'claws'
  ),
  'Bleed Phantom': makeStyle(
    { light: '#ee9b9f', base: '#a63e59', shade: '#6f2d4a', deep: '#352638', trim: '#ffc2bc' },
    '#f27485', '#622d45', 'spirits', 'sash', 'horns', 'dagger', 'phantom'
  ),
  'Flurry': makeStyle(
    { light: '#f8c88d', base: '#cd7656', shade: '#8b4550', deep: '#503248', trim: '#ffebbb' },
    '#ffd594', '#8c4754', 'cape', 'straps', 'crest', 'spear', 'thrust'
  ),
  'Sting Breezer': makeStyle(
    { light: '#fff6cc', base: '#d6c69a', shade: '#9e91a2', deep: '#5e5a74', trim: '#fff3a9' },
    '#fff0a3', '#a69bab', 'wings', 'plate', 'halo', 'spear', 'beam'
  ),
  'Avalanche': makeStyle(
    { light: '#c5f3ff', base: '#6da9d0', shade: '#4b709b', deep: '#33435f', trim: '#e5ffff' },
    '#a5efff', '#527e9e', 'thorns', 'plate', 'crest', 'lance', 'ice'
  ),
  'Randgrid': makeStyle(
    { light: '#e5c8a4', base: '#a77964', shade: '#6e4e57', deep: '#41323e', trim: '#ffc976' },
    '#ffc379', '#75505a', 'cape', 'plate', 'horns', 'lance', 'burst'
  ),
  'Vena Plaga': makeStyle(
    { light: '#c2dc8c', base: '#718f57', shade: '#50644c', deep: '#303b3d', trim: '#e4f6a1' },
    '#bde47d', '#526b4a', 'thorns', 'straps', 'ears', 'spear', 'claws'
  ),
  'Defensio': makeStyle(
    { light: '#dce8ea', base: '#8299a0', shade: '#596d78', deep: '#394651', trim: '#e6c68e' },
    '#b3c9c5', '#596d73', 'cape', 'plate', 'crest', 'fist', 'burst'
  ),
  'Ruina': makeStyle(
    { light: '#ffc09b', base: '#d47558', shade: '#8a4b51', deep: '#493440', trim: '#ffe2a7' },
    '#ffad78', '#85505a', 'orbit', 'straps', 'band', 'fist', 'thrust'
  ),
  'Impactor': makeStyle(
    { light: '#e8c09a', base: '#a67b60', shade: '#6e5660', deep: '#413744', trim: '#ffce7b' },
    '#ffb964', '#70545a', 'thorns', 'plate', 'crest', 'blaster', 'burst'
  ),
  'Luster': makeStyle(
    { light: '#d5d1ff', base: '#8c84c7', shade: '#5e5b91', deep: '#393955', trim: '#c7fbff' },
    '#9cecff', '#655c9b', 'orbit', 'band', 'halo', 'blaster', 'orbit'
  ),
  'Beastia Reina': makeStyle(
    { light: '#f1c58d', base: '#b47b51', shade: '#795044', deep: '#48363c', trim: '#ffe6aa' },
    '#ffd08a', '#795344', 'thorns', 'straps', 'ears', 'fist', 'claws'
  ),
  'Duelist': makeStyle(
    { light: '#9bdcb3', base: '#4b9a7b', shade: '#326d67', deep: '#29494c', trim: '#f1dc9f' },
    '#b9f0cd', '#39776e', 'cape', 'sash', 'band', 'sword', 'slash'
  ),
  'Trickster': makeStyle(
    { light: '#e0b4f2', base: '#a36cb5', shade: '#704e86', deep: '#473a5b', trim: '#ffe0f3' },
    '#ecb8ff', '#755185', 'orbit', 'straps', 'crest', 'sword', 'phantom'
  ),
  'Revenant': makeStyle(
    { light: '#bdc9cf', base: '#75828c', shade: '#505b6a', deep: '#303846', trim: '#d8b987' },
    '#c5d2db', '#525d6a', 'cape', 'plate', 'horns', 'broad', 'slash'
  ),
  'Maverick': makeStyle(
    { light: '#edc493', base: '#ad7f5b', shade: '#75565a', deep: '#443944', trim: '#ffe0a4' },
    '#ffc47b', '#76565a', 'cape', 'straps', 'band', 'broad', 'burst'
  ),
  'Lux Ascendant': makeStyle(
    { light: '#fff9e8', base: '#d7d8d0', shade: '#9caec1', deep: '#59687d', trim: '#ffe6a0' },
    '#ffe9a5', '#aab6c4', 'wings', 'plate', 'ears', 'sword', 'beam'
  ),
  'Ringmaster': makeStyle(
    { light: '#f2d5ff', base: '#ae82c8', shade: '#765b99', deep: '#493d65', trim: '#c5f7ff' },
    '#aeeeff', '#79609d', 'orbit', 'sash', 'crest', 'wand', 'cards'
  ),
};
