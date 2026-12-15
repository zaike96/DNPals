import { CLASS_GROUPS } from './config.js';

export const ICON_SIZE = 16;

export const EMBLEM_NAMES = CLASS_GROUPS.flatMap(({ base, jobs }) => [
  base,
  ...jobs,
]);

const OUTLINE = '#1b1726';
const SPIN_OFFS = new Set([
  'Dark Avenger',
  'Paradox Warrior',
  'Silver Hunter',
  'Black Mara',
  'Arch Heretic',
  'Ray Mechanic',
  'Oracle Elder',
  'Bleed Phantom',
  'Vena Plaga',
  'Beastia Reina',
  'Lux Ascendant',
]);

// Each pair of digits is an x/y point in a 10×10 symbol area.
// Spaces separate paths; points within a path are joined with pixel lines.
const SYMBOLS = {
  Warrior: ['17263443526170 4354 5364', '6374'],
  Gladiator: ['18273645546372 4556 6574', '102031'],
  Moonlord: ['1020304152637382 18273645546372 4556', '8171'],
  Barbarian: ['192837465564 1222324353 122333 3243', '707172'],
  Destroyer: ['192837465564 1121516152 1222', '788899'],
  'Mystic Knight': ['19283746556473 4657 6574 10203120', '807182'],
  'Grand Master': ['19283746556473 4657 6574 102131 706181', '4042'],
  'Dark Avenger': ['19283746556473 4657 6574 1020312223 80718172', '091827'],
  'Paradox Warrior': ['19283746556473 4657 6574 102030 706080', '08182736'],

  Archer: ['1021324354657687 1020304050607080 192837465564', '6566'],
  Sniper: ['1021324354657687 1020304050607080 19283746556473', '726373'],
  Artillery: ['1021324354657687 1020304050607080 293847566574', '706182 7181'],
  Tempest: ['1020304152637382 1727364554 647586', '607080'],
  'Wind Walker': ['1020304152637382 192939485766 16263746', '718293'] ,
  'Silver Hunter': ['1021314253 8090716253 5345372919 5365778999', '435463'],

  Sorceress: ['19283746556473 1021314051 414243 314151', '7080'],
  Saleana: ['192837263524 24354655463728 28394a596877665544', '4354'],
  Elestra: ['5059 1525354555657585 21324354657687 81927364554637', '445566'],
  Smasher: ['223242526273 122131405061728293 303132 707172', '3344556677'],
  Majesty: ['223242526273 122131405061728293 34445464', '102030 798999'],
  'Black Mara': ['1021314253 8090716253 223242526273 34445464', '0818'],

  Cleric: ['4051627382928171604f3e2d1c1b2a3940 424648', '2434'],
  Guardian: ['203040506070817261504f3e2d1c2b20 425262 425466', '3344'],
  Crusader: ['192837465564 203041516171 324252 606162', '708091'],
  Saint: ['403f 4049 23344565 26364767 465666', '102030 708090'],
  Inquisitor: ['403f 4049 23344565 26364767 718263728394', '1020'],
  'Arch Heretic': ['4049 23344565 26364767 122130 728190', '465564'],

  Academic: ['203040506070 213141516171 223242526272 233343536373 445566', '708091'],
  'Shooting Star': ['192939495969 2838586878 1727374757 78899a', '102030'],
  'Gear Master': ['30405060 213171 223242526272 233373 34445464 414243 607080', '7181'],
  Adept: ['304050 314151 323353 243444546474 253545556575 263646566676', '384859 6879'],
  Physician: ['304050 314151 323353 243444546474 253545556575 263646566676', '384858 4859'],
  'Ray Mechanic': ['192939495969 2838586878 1727374757 5060708090', '718191'],

  Kali: ['102131425364758697 102030405060708090 22334455667788', '435363'],
  'Dark Summoner': ['1928374655 0918273645 2938475645 65748392 55647382', '4454'],
  'Soul Eater': ['203040506070 213171 223242526272 233373 34445464 34455667', '3343'],
  'Blade Dancer': ['1021314253 5364758697 8090716253 5342312019', '4455'],
  'Spirit Dancer': ['405162 42536475 243444 45566778 25364758', '1020 8090'],
  'Oracle Elder': ['1021324354657687 8091726354453627 34445464 435363', '4050'],

  Assassin: ['102131425364758697 809071625344352617 4455', '7080'],
  Ripper: ['19283746556473 1223344556 70807162736455', '081827'],
  Raven: ['1021324354657687 809071625344352617 42536475', '3031'],
  'Light Fury': ['4049 1525354555657585 21324354657687 81927364554637', '445566'],
  'Abyss Walker': ['1223344556 3243546576 5263748596 091827', '708090'],
  'Bleed Phantom': ['1021314253647586 8090716253443526 1728394a', '697989'],

  Lancea: ['192837465564738291 4657 6574', '102030'],
  Flurry: ['192837465564738291 4657 6574 11223344 33445566', '7080'],
  'Sting Breezer': ['192837465564738291 4657 6574 102030 506070', '8191'],
  Avalanche: ['192837465564738291 4657 6574 102030 112131 203040', '7181'],
  Randgrid: ['192837465564738291 4657 6574 102030 122232 142434', '7080'],
  'Vena Plaga': ['192837465564738291 4657 6574 1021324354 758697', '3141'],

  Machina: ['2030405060 213141516171 223242526272 233343536373 34445464', '435363'],
  Defensio: ['203040506070 213171 223242526272 233373 34445464 435363', '1020'],
  Ruina: ['2030405060 213141516171 223242526272 233343536373 34445464', '708090 728292'],
  Impactor: ['192939495969 2838586878 1727374757 718293 728191', '8090'],
  Luster: ['192939495969 2838586878 1727374757 718293 8090', '728292'],
  'Beastia Reina': ['19283746 39485766 59687786 102131 708191', '445464'],

  Vandar: ['19283746556473 4657 6574 1021324354 7080', '8191'],
  Duelist: ['1928374655647382 4657 6574 1020314253', '7080'],
  Trickster: ['1928374655647382 4657 6574 102131 708191', '3141 5060'],
  Revenant: ['1827364554637281 1928374655647382 4657 6574', '1020'],
  Maverick: ['1827364554637281 1928374655647382 4657 6574 102030', '708090'],
  'Lux Ascendant': ['1021314253 8090716253 5345372919 5365778999 435363', '4050'],

  Arta: ['2030405060 213171 223242526272 233373 34445464 1020', '708090'],
  Ringmaster: ['1021314253 8090716253 2030405060 213171 223242526272', '34445464'],
};

const UNKNOWN_SYMBOL = ['30405060 213171 223242526272 233373 34445464', '4353'];

const CLASS_LOOKUP = new Map();
for (const group of CLASS_GROUPS) {
  CLASS_LOOKUP.set(group.base, { color: group.color, base: true });
  for (const job of group.jobs) {
    CLASS_LOOKUP.set(job, { color: group.color, base: false });
  }
}

function mix(hex, target, amount) {
  const source = hex.replace('#', '');
  const destination = target.replace('#', '');
  const channels = [0, 2, 4].map((offset) => {
    const a = parseInt(source.slice(offset, offset + 2), 16);
    const b = parseInt(destination.slice(offset, offset + 2), 16);
    return Math.round(a + (b - a) * amount)
      .toString(16)
      .padStart(2, '0');
  });
  return `#${channels.join('')}`;
}

function pixelLine(ctx, x0, y0, x1, y1) {
  let x = x0;
  let y = y0;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let error = dx - dy;

  for (;;) {
    ctx.fillRect(x + 3, y + 3, 1, 1);
    if (x === x1 && y === y1) break;
    const doubled = error * 2;
    if (doubled > -dy) {
      error -= dy;
      x += sx;
    }
    if (doubled < dx) {
      error += dx;
      y += sy;
    }
  }
}

function drawPaths(ctx, paths, color) {
  ctx.fillStyle = color;
  for (const path of paths.trim().split(/\s+/)) {
    const points = path.match(/../g) || [];
    let previous = null;
    for (const point of points) {
      // Hex digits allow points at coordinate 10 for a few edge accents.
      const current = [parseInt(point[0], 16), parseInt(point[1], 16)];
      if (previous) {
        pixelLine(ctx, previous[0], previous[1], current[0], current[1]);
      } else {
        ctx.fillRect(current[0] + 3, current[1] + 3, 1, 1);
      }
      previous = current;
    }
  }
}

export function drawEmblem(canvas, name, { size = 16 } = {}) {
  // The backing bitmap stays 16×16; callers can scale it with CSS.
  void size;
  canvas.width = ICON_SIZE;
  canvas.height = ICON_SIZE;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, ICON_SIZE, ICON_SIZE);

  const info = CLASS_LOOKUP.get(name);
  const color = info?.color || '#9295a3';
  const spinOff = SPIN_OFFS.has(name);
  const trim = spinOff ? '#d9a84b' : mix(color, '#ffffff', 0.3);
  const body = spinOff ? '#30243c' : mix(color, OUTLINE, 0.43);
  const shadow = spinOff ? '#201a2a' : mix(color, OUTLINE, 0.63);

  // A stepped shield, including its single-pixel outline.
  const rows = [
    [5, 6], [3, 10], [2, 12], [1, 14],
    [1, 14], [1, 14], [1, 14], [1, 14],
    [1, 14], [1, 14], [2, 12], [2, 12],
    [3, 10], [4, 8], [5, 6], [7, 2],
  ];
  ctx.fillStyle = OUTLINE;
  rows.forEach(([x, width], y) => ctx.fillRect(x, y, width, 1));

  ctx.fillStyle = trim;
  ctx.fillRect(5, 1, 6, 1);
  ctx.fillRect(3, 2, 10, 1);
  ctx.fillRect(2, 3, 12, 7);
  ctx.fillRect(3, 10, 10, 2);
  ctx.fillRect(4, 12, 8, 1);
  ctx.fillRect(5, 13, 6, 1);
  ctx.fillRect(7, 14, 2, 1);

  ctx.fillStyle = shadow;
  ctx.fillRect(3, 4, 10, 6);
  ctx.fillRect(4, 10, 8, 2);
  ctx.fillRect(5, 12, 6, 1);

  ctx.fillStyle = body;
  ctx.fillRect(3, 3, 10, 6);
  ctx.fillRect(4, 9, 8, 2);
  ctx.fillRect(5, 11, 6, 1);

  ctx.fillStyle = mix(trim, '#ffffff', 0.35);
  ctx.fillRect(4, 2, 5, 1);
  ctx.fillRect(2, 4, 1, 3);

  if (spinOff) {
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(7, 0, 2, 2);
    ctx.fillRect(5, 1, 1, 1);
    ctx.fillRect(10, 1, 1, 1);
    ctx.fillStyle = '#f6d47a';
    ctx.fillRect(7, 0, 2, 1);
    ctx.fillRect(6, 1, 4, 1);
  }

  const symbol = SYMBOLS[name] || UNKNOWN_SYMBOL;
  drawPaths(ctx, symbol[0], '#fff3d1');
  drawPaths(ctx, symbol[1], spinOff ? '#f495a8' : '#ffffff');

  if (info && !info.base && !spinOff) {
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(11, 2, 3, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(12, 3, 1, 1);
  }
}
