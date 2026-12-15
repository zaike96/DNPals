function armor(ctx, k, accent, style) {
  const { rect, line, polygon, INK } = k.h;
  const y = k.by;

  if (style === 0) {
    rect(ctx, 19, 27 + y, 9, 5, INK);
    rect(ctx, 20, 28 + y, 7, 3, accent);
    rect(ctx, 21, 28 + y, 5, 1, '#fff0cc');
  } else if (style === 1) {
    line(ctx, 19, 27 + y, 27, 33 + y, INK, 3);
    line(ctx, 19, 27 + y, 27, 33 + y, accent);
  } else {
    polygon(ctx, [[20, 27 + y], [27, 27 + y], [25, 33 + y],
      [22, 33 + y]], INK);
    polygon(ctx, [[21, 28 + y], [26, 28 + y], [24, 32 + y],
      [23, 32 + y]], accent);
  }
}

function crest(ctx, k, accent, style) {
  const { rect, line, polygon, INK } = k.h;
  const y = k.by;

  if (style === 0) {
    rect(ctx, 17, 12 + y, 13, 3, INK);
    rect(ctx, 18, 12 + y, 11, 2, accent);
    rect(ctx, 22, 10 + y, 3, 3, '#fff2ce');
  } else if (style === 1) {
    polygon(ctx, [[16, 13 + y], [14, 7 + y], [20, 11 + y]], INK);
    polygon(ctx, [[17, 12 + y], [16, 9 + y], [19, 11 + y]], accent);
    polygon(ctx, [[27, 11 + y], [32, 7 + y], [31, 14 + y]], INK);
    line(ctx, 28, 12 + y, 31, 9 + y, accent);
  } else {
    line(ctx, 18, 11 + y, 23, 8 + y, INK, 3);
    line(ctx, 23, 8 + y, 29, 11 + y, INK, 3);
    line(ctx, 18, 11 + y, 23, 8 + y, accent);
    line(ctx, 23, 8 + y, 29, 11 + y, accent);
    rect(ctx, 22, 9 + y, 3, 2, '#fff5dc');
  }
}

function mantle(ctx, k, accent, style) {
  const { polygon, line, rect, INK } = k.h;
  const y = k.by;
  const sway = k.f % 2;

  if (style === 0) {
    polygon(ctx, [[17, 24 + y], [29, 24 + y], [34 + sway, 39],
      [29, 37], [24, 41], [19, 37], [13, 39]], INK);
    polygon(ctx, [[17, 26 + y], [29, 26 + y], [32 + sway, 37],
      [24, 39], [15, 37]], accent);
  } else if (style === 1) {
    polygon(ctx, [[16, 27 + y], [8, 19 + y], [10, 31 + y],
      [16, 35 + y]], INK);
    polygon(ctx, [[15, 28 + y], [10, 22 + y], [11, 30 + y]], accent);
    polygon(ctx, [[30, 27 + y], [38, 19 + y], [36, 31 + y],
      [30, 35 + y]], INK);
    polygon(ctx, [[31, 28 + y], [36, 22 + y], [35, 30 + y]], accent);
  } else {
    line(ctx, 13, 28 + y, 10, 35 + y, accent);
    line(ctx, 33, 27 + y, 36, 34 + y, accent);
    rect(ctx, 9, 32 + y, 2, 2, accent);
    rect(ctx, 36, 31 + y, 2, 2, accent);
  }
}

function sword(ctx, k, color, kind) {
  const { line, outlinedLine, rect, polygon, INK, GOLD } = k.h;
  const [x, y] = k.right;
  const tx = k.active ? 43 : 36;
  const ty = k.active ? y - 5 : 10 + k.by;

  outlinedLine(ctx, x, y, tx, ty, color, kind === 1 ? 5 : 3);
  line(ctx, x, y - 1, tx - 1, ty + 1, '#f8f5e8');
  outlinedLine(ctx, x - 3, y - 2, x + 3, y + 2, GOLD.base);
  outlinedLine(ctx, x - 1, y + 1, x - 2, y + 4, '#765264');

  if (kind === 1) {
    rect(ctx, x + 1, y - 5, 3, 3, INK);
    rect(ctx, x + 2, y - 4, 1, 1, color);
  } else if (kind === 2) {
    polygon(ctx, [[tx - 2, ty + 3], [tx, ty - 2], [tx + 2, ty + 3]],
      color);
  } else {
    rect(ctx, x + 1, y - 4, 2, 2, color);
  }
}

function hammer(ctx, k, accent, axe) {
  const { line, outlinedLine, rect, polygon, INK } = k.h;
  const [x, y] = k.right;
  const tx = k.active ? 41 : 35;
  const ty = k.active ? y - 7 : 14 + k.by;

  outlinedLine(ctx, x - 1, y + 4, tx, ty + 2, '#a97b55', 2);
  if (axe) {
    polygon(ctx, [[tx - 5, ty - 5], [tx + 2, ty - 4], [tx + 4, ty],
      [tx + 2, ty + 5], [tx - 5, ty + 4], [tx - 2, ty]], INK);
    polygon(ctx, [[tx - 4, ty - 4], [tx + 1, ty - 3], [tx + 2, ty],
      [tx + 1, ty + 4], [tx - 4, ty + 3], [tx - 1, ty]], accent);
    line(ctx, tx - 4, ty - 3, tx - 2, ty, '#fff0d0');
  } else {
    rect(ctx, tx - 5, ty - 5, 10, 10, INK);
    rect(ctx, tx - 4, ty - 4, 8, 8, accent);
    rect(ctx, tx - 3, ty - 3, 6, 1, '#fff0d0');
    rect(ctx, tx - 1, ty - 2, 2, 5, INK);
  }
}

function bow(ctx, k, accent, kind) {
  const { line, outlinedLine, rect, INK } = k.h;
  const [x, y] = k.right;

  if (kind === 2) {
    outlinedLine(ctx, x - 3, y, x + 9, y, '#9baab9', 2);
    outlinedLine(ctx, x + 5, y - 7, x + 8, y, accent, 2);
    outlinedLine(ctx, x + 8, y, x + 5, y + 7, accent, 2);
    line(ctx, x + 5, y - 7, x + 2, y, '#fff2d4');
    line(ctx, x + 2, y, x + 5, y + 7, '#fff2d4');
  } else {
    const height = kind === 1 ? 7 : 10;
    outlinedLine(ctx, x + 2, y - height, x + 6, y - 4, accent);
    outlinedLine(ctx, x + 6, y - 4, x + 7, y, accent);
    outlinedLine(ctx, x + 7, y, x + 6, y + 4, accent);
    outlinedLine(ctx, x + 6, y + 4, x + 2, y + height, accent);
    line(ctx, x + 2, y - height, k.active ? x - 3 : x + 2, y, '#f8eacb');
    line(ctx, k.active ? x - 3 : x + 2, y, x + 2, y + height, '#f8eacb');
  }

  if (k.active) {
    line(ctx, x - 3, y, 45, y, '#fff6db');
    rect(ctx, 44, y - 1, 2, 3, accent);
  }
  rect(ctx, x + 1, y - 1, 2, 2, INK);
}

function staff(ctx, k, accent, shape) {
  const { line, outlinedLine, rect, ring, gem, INK } = k.h;
  const [x, y] = k.right;
  const top = y - 16;

  outlinedLine(ctx, x, y + 8, x, top + 3, '#8c6a82', 2);
  if (shape === 0) {
    gem(ctx, x - 2, top - 4, accent);
  } else if (shape === 1) {
    ring(ctx, x, top - 1, 4, INK);
    ring(ctx, x, top - 1, 3, accent);
    rect(ctx, x - 1, top - 2, 3, 3, '#fff4e2');
  } else {
    outlinedLine(ctx, x - 4, top - 4, x, top + 2, accent);
    outlinedLine(ctx, x + 4, top - 4, x, top + 2, accent);
    rect(ctx, x - 1, top - 3, 3, 3, accent);
    line(ctx, x, top - 2, x, top, '#fff8e5');
  }
}

function shieldAndMace(ctx, k, accent, kind) {
  const { rect, line, outlinedLine, polygon, INK } = k.h;
  const [x, y] = k.right;
  const [lx, ly] = k.left;
  const mx = k.active ? x + 6 : x;
  const my = y - 9;

  outlinedLine(ctx, x, y + 3, mx, my + 2, '#9b7856', 2);
  if (kind === 1) {
    rect(ctx, mx - 4, my - 3, 8, 7, INK);
    rect(ctx, mx - 3, my - 2, 6, 5, accent);
    rect(ctx, mx - 2, my - 2, 4, 1, '#fff7dc');
  } else {
    polygon(ctx, [[mx, my - 5], [mx + 4, my - 2], [mx + 3, my + 3],
      [mx, my + 5], [mx - 3, my + 3], [mx - 4, my - 2]], INK);
    rect(ctx, mx - 2, my - 2, 5, 5, accent);
    rect(ctx, mx - 1, my - 3, 3, 1, '#fff6dd');
  }

  polygon(ctx, [[lx - 6, ly - 5], [lx + 5, ly - 5], [lx + 5, ly + 2],
    [lx, ly + 7], [lx - 6, ly + 2]], INK);
  polygon(ctx, [[lx - 5, ly - 4], [lx + 4, ly - 4], [lx + 4, ly + 2],
    [lx, ly + 5], [lx - 5, ly + 2]], accent);
  line(ctx, lx, ly - 3, lx, ly + 3, '#fff4d5');
  line(ctx, lx - 3, ly, lx + 3, ly, '#fff4d5');
}

function cannon(ctx, k, accent, kind) {
  const { rect, box, line, ring, INK } = k.h;
  const [x, y] = k.right;
  const [lx, ly] = k.left;
  const metal = { light: '#e6f5ef', base: '#7799a7', shade: '#42566e' };

  box(ctx, x - 4, y - 5, 12, 9, metal);
  box(ctx, x + 6, y - 4, 6, 7, metal);
  rect(ctx, x - 2, y - 3, 6, 3, accent);
  rect(ctx, x, y + 3, 3, 4, '#79546a');
  box(ctx, lx - 3, ly - 3, 7, 7, metal);
  rect(ctx, lx - 1, ly - 1, 3, 2, accent);

  if (kind === 0) {
    rect(ctx, x + 8, y - 2, 3, 3, INK);
    rect(ctx, x + 9, y - 1, 2, 1, '#fff3c4');
  } else if (kind === 1) {
    ring(ctx, x + 1, y - 1, 3, '#f6e1a1');
    rect(ctx, x, y - 2, 2, 2, INK);
  } else {
    line(ctx, x - 2, y - 4, x + 5, y - 4, '#fff9e7');
    rect(ctx, x + 7, y - 2, 3, 3, accent);
  }
}

function blaster(ctx, k, accent, kind) {
  const { rect, box, ring, INK } = k.h;
  const [x, y] = k.right;
  const [lx, ly] = k.left;
  const metal = { light: '#e9fff5', base: '#8aadb0', shade: '#4e6f7a' };

  box(ctx, x - 4, y - 4, 10, 8, metal);
  box(ctx, x + 5, y - 3, 5, 6, metal);
  rect(ctx, x - 2, y - 7, 5, 4, INK);
  rect(ctx, x - 1, y - 6, 3, 4, accent);
  rect(ctx, x, y + 3, 3, 4, '#765466');
  box(ctx, lx - 3, ly - 3, 7, 7, metal);
  rect(ctx, lx - 1, ly - 1, 3, 2, accent);
  if (kind) ring(ctx, x + 1, y, 2, '#f7ffdf');
  else rect(ctx, x - 2, y - 1, 5, 2, '#ffcc9d');
}

function effect(ctx, k, color, style) {
  const { rect, line, polygon, ring, sparkle } = k.h;
  const y = k.by;

  if (!k.active) {
    if (k.pulse) sparkle(ctx, 8 + (k.f % 2), 19 + y, color);
    else rect(ctx, 9, 20 + y, 2, 2, color);
    return;
  }

  if (style === 'slash') {
    line(ctx, 36, 17 + y, 43, 20 + y, color, 2);
    line(ctx, 43, 20 + y, 46, 25 + y, color, 2);
    line(ctx, 46, 25 + y, 44, 31 + y, '#fff7df');
    if (k.flash) line(ctx, 37, 14 + y, 44, 17 + y, '#fff7df');
  } else if (style === 'crescent') {
    line(ctx, 39, 14 + y, 45, 18 + y, color, 2);
    line(ctx, 45, 18 + y, 46, 25 + y, color, 2);
    line(ctx, 46, 25 + y, 42, 30 + y, color, 2);
    if (k.flash) line(ctx, 40, 21 + y, 46, 21 + y, '#fff8e6');
  } else if (style === 'impact') {
    line(ctx, 35, 42, 46, 42, color, 2);
    line(ctx, 39, 39, 37, 37, color);
    line(ctx, 43, 39, 46, 36, color);
    if (k.flash) rect(ctx, 41, 35, 3, 3, '#fff1ce');
  } else if (style === 'rain') {
    line(ctx, 40, 5 + y, 38, 12 + y, color, 2);
    line(ctx, 45, 9 + y, 43, 16 + y, '#fff5d8', 2);
    if (k.flash) sparkle(ctx, 40, 20 + y, color);
  } else if (style === 'flame') {
    polygon(ctx, [[38, 29 + y], [39, 21 + y], [42, 24 + y],
      [44, 16 + y], [46, 26 + y], [44, 31 + y]], color);
    polygon(ctx, [[41, 28 + y], [42, 23 + y], [44, 27 + y]],
      k.flash ? '#fff2a6' : '#ff9d54');
  } else if (style === 'arrow') {
    line(ctx, 39, 21 + y, 46, 19 + y, color);
    line(ctx, 39, 26 + y, 46, 24 + y, '#fff6df');
    if (k.flash) line(ctx, 39, 35 + y, 46, 33 + y, color);
  } else if (style === 'wind') {
    line(ctx, 34, 39, 39, 36, color, 2);
    line(ctx, 39, 36, 45, 37, color);
    line(ctx, 37, 43, 44, 41, '#f1fff2');
    if (k.flash) line(ctx, 41, 33, 46, 34, color);
  } else if (style === 'beam') {
    rect(ctx, 39, 20 + y, 9, 5, color);
    rect(ctx, 40, 22 + y, 8, 1, '#fffbed');
    if (k.flash) sparkle(ctx, 37, 22 + y, color);
  } else if (style === 'ice') {
    polygon(ctx, [[39, 31 + y], [40, 21 + y], [43, 16 + y],
      [45, 22 + y], [46, 31 + y]], color);
    line(ctx, 43, 18 + y, 42, 29 + y, '#f3ffff');
    if (k.flash) sparkle(ctx, 38, 17 + y, '#eaffff');
  } else if (style === 'orb') {
    ring(ctx, 42, 22 + y, 5, color);
    rect(ctx, 40, 20 + y, 5, 5, color);
    rect(ctx, 41, 21 + y, 2, 2, '#fff1fa');
    if (k.flash) ring(ctx, 42, 22 + y, 3, '#fff1fa');
  } else if (style === 'holy') {
    line(ctx, 42, 15 + y, 42, 29 + y, color, 2);
    line(ctx, 37, 22 + y, 47, 22 + y, color, 2);
    if (k.flash) sparkle(ctx, 42, 22 + y, '#fffced');
  } else if (style === 'lightning') {
    polygon(ctx, [[42, 12 + y], [38, 22 + y], [42, 22 + y],
      [39, 32 + y], [46, 20 + y], [42, 20 + y], [45, 12 + y]], color);
    if (k.flash) line(ctx, 42, 16 + y, 41, 20 + y, '#ffffff');
  } else if (style === 'burst') {
    rect(ctx, 41, 22 + y, 5, 5, color);
    line(ctx, 39, 20 + y, 37, 18 + y, color);
    line(ctx, 46, 19 + y, 46, 17 + y, color);
    line(ctx, 39, 29 + y, 37, 31 + y, color);
    if (k.flash) rect(ctx, 42, 23 + y, 3, 3, '#fff7c5');
  } else {
    ring(ctx, 42, 22 + y, 4, color);
    ring(ctx, 38, 30 + y, 2, color);
    if (k.flash) sparkle(ctx, 44, 16 + y, '#f9ffdc');
  }
}

function warrior(pal, accent, gear, weaponKind, fx, backStyle) {
  return {
    pal,
    back(ctx, k) { mantle(ctx, k, pal.shade, backStyle); },
    body(ctx, k) { armor(ctx, k, accent, gear); },
    head(ctx, k) { crest(ctx, k, accent, gear); },
    weapon(ctx, k) {
      if (weaponKind === 'axe' || weaponKind === 'hammer') {
        hammer(ctx, k, accent, weaponKind === 'axe');
      } else {
        sword(ctx, k, accent, weaponKind);
      }
    },
    fx(ctx, k) { effect(ctx, k, accent, fx); }
  };
}

function archer(pal, accent, gear, bowKind, fx, backStyle) {
  return {
    pal,
    back(ctx, k) { mantle(ctx, k, accent, backStyle); },
    body(ctx, k) { armor(ctx, k, accent, gear); },
    head(ctx, k) { crest(ctx, k, accent, gear); },
    weapon(ctx, k) { bow(ctx, k, accent, bowKind); },
    fx(ctx, k) { effect(ctx, k, accent, fx); }
  };
}

function sorceress(pal, accent, gear, staffKind, fx, backStyle) {
  return {
    pal,
    back(ctx, k) { mantle(ctx, k, pal.shade, backStyle); },
    body(ctx, k) { armor(ctx, k, accent, gear); },
    head(ctx, k) { crest(ctx, k, accent, gear); },
    weapon(ctx, k) { staff(ctx, k, accent, staffKind); },
    fx(ctx, k) { effect(ctx, k, accent, fx); }
  };
}

function cleric(pal, accent, gear, maceKind, fx, backStyle) {
  return {
    pal,
    back(ctx, k) { mantle(ctx, k, pal.shade, backStyle); },
    body(ctx, k) { armor(ctx, k, accent, gear); },
    head(ctx, k) { crest(ctx, k, accent, gear); },
    weapon(ctx, k) { shieldAndMace(ctx, k, accent, maceKind); },
    fx(ctx, k) { effect(ctx, k, accent, fx); }
  };
}

function academic(pal, accent, gear, weaponKind, fx, backStyle) {
  return {
    pal,
    back(ctx, k) { mantle(ctx, k, pal.shade, backStyle); },
    body(ctx, k) { armor(ctx, k, accent, gear); },
    head(ctx, k) { crest(ctx, k, accent, gear); },
    weapon(ctx, k) {
      if (weaponKind < 3) cannon(ctx, k, accent, weaponKind);
      else blaster(ctx, k, accent, weaponKind - 3);
    },
    fx(ctx, k) { effect(ctx, k, accent, fx); }
  };
}

export const STYLE = {
  'Gladiator': warrior(
    { light: '#f4b27d', base: '#b95b48', shade: '#753d4a', trim: '#f4cf82' },
    '#e6c78f', 0, 0, 'slash', 2
  ),
  'Moonlord': warrior(
    { light: '#c3d4f3', base: '#6e82b6', shade: '#47547e', trim: '#d9eaff' },
    '#bce8ff', 2, 2, 'crescent', 0
  ),
  'Barbarian': warrior(
    { light: '#e2ad78', base: '#9d684d', shade: '#674b48', trim: '#e6c28b' },
    '#dfaa6e', 1, 'axe', 'impact', 2
  ),
  'Destroyer': warrior(
    { light: '#b6c5c6', base: '#6e7e87', shade: '#465365', trim: '#eca660' },
    '#e6a75b', 0, 'hammer', 'impact', 0
  ),
  'Mystic Knight': warrior(
    { light: '#b99bd4', base: '#715487', shade: '#433652', trim: '#9ee9cd' },
    '#9be7c8', 1, 2, 'orb', 1
  ),
  'Grand Master': warrior(
    { light: '#fff3c3', base: '#b7a883', shade: '#6b7187', trim: '#fff1a4' },
    '#fff0a8', 2, 0, 'rain', 1
  ),
  'Dark Avenger': warrior(
    { light: '#b35b68', base: '#603747', shade: '#302b3d', deep: '#211e2c', trim: '#ef645c' },
    '#f15d59', 1, 1, 'flame', 1
  ),
  'Paradox Warrior': warrior(
    { light: '#d4bdd1', base: '#856880', shade: '#503e59', trim: '#ffd2a1' },
    '#ffb58e', 2, 1, 'slash', 0
  ),
  'Sniper': archer(
    { light: '#c0d39a', base: '#718c62', shade: '#415c52', trim: '#e6d299' },
    '#e4d39c', 0, 0, 'arrow', 2
  ),
  'Artillery': archer(
    { light: '#d4b0ed', base: '#8e6aae', shade: '#554574', trim: '#f4d38d' },
    '#e6a8ff', 2, 0, 'orb', 0
  ),
  'Tempest': archer(
    { light: '#b5e5bd', base: '#60a68d', shade: '#3e6d68', trim: '#d5f0a9' },
    '#9df0ce', 1, 1, 'wind', 2
  ),
  'Wind Walker': archer(
    { light: '#b7e2eb', base: '#6aa7b6', shade: '#41677d', trim: '#edf6ce' },
    '#c8f9f3', 2, 1, 'wind', 1
  ),
  'Silver Hunter': archer(
    { light: '#f4f7ec', base: '#aabbd0', shade: '#667994', trim: '#e8f8ff' },
    '#e5fbff', 0, 2, 'arrow', 1
  ),
  'Saleana': sorceress(
    { light: '#ffbc81', base: '#c45f4e', shade: '#793e50', trim: '#ffe098' },
    '#ff9b58', 1, 0, 'flame', 2
  ),
  'Elestra': sorceress(
    { light: '#d2f7ff', base: '#75b8d5', shade: '#4d7299', trim: '#e8ffff' },
    '#a8efff', 2, 2, 'ice', 1
  ),
  'Smasher': sorceress(
    { light: '#efbaf5', base: '#a36bb7', shade: '#654582', trim: '#ffe0fb' },
    '#f8a9ff', 0, 1, 'beam', 2
  ),
  'Majesty': sorceress(
    { light: '#b5a8e7', base: '#6c5c9a', shade: '#40375e', trim: '#dabaff' },
    '#bc9cff', 2, 1, 'orb', 0
  ),
  'Black Mara': sorceress(
    { light: '#a979b4', base: '#5b3b68', shade: '#302a43', deep: '#211d31', trim: '#ef91dc' },
    '#dc82e8', 1, 2, 'orb', 1
  ),
  'Guardian': cleric(
    { light: '#e3ecf5', base: '#a3b4c6', shade: '#657b94', trim: '#f3d48d' },
    '#a8c9e8', 0, 0, 'orb', 0
  ),
  'Crusader': cleric(
    { light: '#fff4c5', base: '#d9c48c', shade: '#9b876c', trim: '#fff2a2' },
    '#ffd978', 2, 1, 'holy', 1
  ),
  'Saint': cleric(
    { light: '#fffaf0', base: '#c7dfd2', shade: '#7da69e', trim: '#f6e9ae' },
    '#bcf3d7', 0, 0, 'holy', 1
  ),
  'Inquisitor': cleric(
    { light: '#e8e7ff', base: '#a1a6d5', shade: '#686b9a', trim: '#f8e7a2' },
    '#c5baff', 2, 0, 'lightning', 2
  ),
  'Arch Heretic': cleric(
    { light: '#b395aa', base: '#665064', shade: '#352e43', deep: '#242231', trim: '#d77b9b' },
    '#db82af', 1, 1, 'slash', 1
  ),
  'Shooting Star': academic(
    { light: '#f8d295', base: '#c5885d', shade: '#805868', trim: '#fff0ad' },
    '#ffbd6d', 0, 0, 'burst', 2
  ),
  'Gear Master': academic(
    { light: '#d9d4a7', base: '#9b956f', shade: '#64665c', trim: '#f6c974' },
    '#f0cb7a', 2, 1, 'burst', 0
  ),
  'Adept': academic(
    { light: '#f1c6bb', base: '#c98283', shade: '#805d79', trim: '#b7f2f2' },
    '#ffad79', 1, 3, 'flame', 2
  ),
  'Physician': academic(
    { light: '#cef0b8', base: '#78ad80', shade: '#4b776b', trim: '#f4efae' },
    '#adf18e', 0, 4, 'bubble', 0
  ),
  'Ray Mechanic': academic(
    { light: '#c4f2f4', base: '#68aebf', shade: '#40687f', trim: '#e6ffff' },
    '#8ef8ff', 2, 2, 'beam', 1
  )
};
