import {
  SIZE,
  OUTLINE,
  polygon,
  rect,
  shape,
  outlined,
  sparkle,
  line,
  ellipse,
  rng,
} from './boss-kit.js';

export const PALETTES = {
  rcr: {
    colors: ['#29252A', '#66513C', '#A77D42', '#D3B876'],
    accent: '#58CFFF',
  },
  empress: {
    colors: ['#352638', '#72505B', '#B78582', '#E1C2AD'],
    accent: '#F08EAF',
  },
};

const WHITE = '#FFF7EB';
const ICE = '#B6D5DF';
const FOX_LIGHT = '#F8E8D6';

function poly(ctx, color, points, dx = 0, dy = 0) {
  polygon(
    ctx,
    color,
    points.map(([x, y]) => [x + dx, y + dy]),
  );
}

function edge(ctx, color, points, dx = 0, dy = 0) {
  outlined(
    ctx,
    color,
    points.map(([x, y]) => [x + dx, y + dy]),
  );
}

function box(ctx, color, x, y, w, h, dx = 0, dy = 0) {
  rect(ctx, color, x + dx, y + dy, w, h);
}

function stroke(ctx, color, x1, y1, x2, y2, width = 1, dx = 0, dy = 0) {
  line(ctx, color, x1 + dx, y1 + dy, x2 + dx, y2 + dy, width);
}

function gem(ctx, x, y, size, accent) {
  edge(ctx, accent, [
    [x, y - size],
    [x + size, y],
    [x, y + size],
    [x - size, y],
  ]);
  box(ctx, WHITE, x - 1, y - Math.max(1, size - 1), 1, Math.max(1, size - 1));
}

function drawCrystal(ctx, points, accent, glint = false) {
  edge(ctx, accent, points);
  const [tip, left, bottom, right] = points;
  poly(ctx, '#2285B5', [left, bottom, right]);
  poly(ctx, ICE, [tip, left, bottom]);
  stroke(ctx, WHITE, tip[0], tip[1] + 1, bottom[0], bottom[1] - 2);
  if (glint) {
    sparkle(ctx, tip[0] + 1, tip[1] + 1, WHITE, 2);
  }
}

function crystalBreath(ctx, frame, accent) {
  if (frame === 0) {
    edge(ctx, accent, [
      [20, 48], [16, 44], [13, 46], [15, 50], [20, 51],
    ]);
    box(ctx, WHITE, 15, 46, 2, 2);
    return;
  }

  if (frame === 3) {
    poly(ctx, '#2285B5', [
      [21, 48], [15, 45], [10, 47], [13, 51], [20, 51],
    ]);
    box(ctx, accent, 12, 47, 5, 2);
    sparkle(ctx, 7, 45, ICE, 2);
    return;
  }

  const peak = frame === 2;
  const start = peak ? 0 : 7;

  edge(ctx, '#2285B5', [
    [24, 44],
    [17, 40],
    [12, 42],
    [peak ? 6 : 10, 36],
    [peak ? 7 : 11, 43],
    [start, 41],
    [start + 3, 47],
    [start, 52],
    [peak ? 8 : 11, 51],
    [peak ? 5 : 10, 58],
    [13, 54],
    [19, 55],
    [25, 51],
  ]);

  poly(ctx, accent, [
    [22, 46],
    [15, 43],
    [9, 46],
    [start + 2, 45],
    [start + 5, 49],
    [start + 2, 52],
    [12, 50],
    [17, 53],
    [23, 50],
  ]);

  poly(ctx, ICE, [
    [21, 47], [14, 46], [peak ? 2 : 9, 48],
    [13, 49], [17, 51], [22, 49],
  ]);
  box(ctx, WHITE, peak ? 2 : 10, 47, peak ? 10 : 6, 1);
  box(ctx, WHITE, 16, 46, 5, 2);

  const random = rng(730 + frame);
  for (let i = 0; i < (peak ? 9 : 5); i += 1) {
    const x = Math.floor(random() * 20);
    const y = 33 + Math.floor(random() * 28);
    const s = 1 + Math.floor(random() * 2);
    poly(ctx, i % 2 ? accent : ICE, [
      [x, y - s], [x + s, y], [x, y + s + 1], [x - s, y],
    ]);
  }
}

function drawNaxil(ctx, { anim, frame, colors, accent }) {
  const [dark, shadow, mid, light] = colors;
  const f = ((frame % 4) + 4) % 4;
  const attacking = anim === 'attack';
  const bob = attacking ? [2, 0, 2, 1][f] : [0, -1, 0, 1][f];
  const headX = attacking ? [4, 0, -2, 1][f] : [0, 0, 1, 0][f];
  const headY = attacking ? [-3, 0, 2, 0][f] : [0, 1, 0, -1][f];
  const wingLift = attacking ? [3, -2, -4, 1][f] : [0, -2, -1, 1][f];
  const tailLift = attacking ? [2, -2, -4, 1][f] : [0, 1, 0, -1][f];

  // Far wing: a short, heavy sail with a torn crystal-edged outline.
  edge(ctx, shadow, [
    [47, 40 + bob],
    [42, 27 + wingLift],
    [47, 12 + wingLift],
    [54, 18 + wingLift],
    [58, 8 + wingLift],
    [64, 18 + wingLift],
    [72, 14 + wingLift],
    [72, 32 + wingLift],
    [65, 45 + bob],
  ]);
  poly(ctx, mid, [
    [48, 31 + wingLift], [49, 17 + wingLift],
    [55, 26 + wingLift], [58, 13 + wingLift],
    [62, 28 + wingLift], [69, 19 + wingLift],
    [67, 34 + wingLift], [60, 40 + bob],
  ]);
  stroke(ctx, dark, 51, 37 + bob, 49, 17 + wingLift, 2);
  stroke(ctx, dark, 54, 38 + bob, 58, 13 + wingLift, 2);
  stroke(ctx, dark, 59, 38 + bob, 69, 19 + wingLift, 2);
  box(ctx, light, 50, 22 + wingLift, 2, 5);
  box(ctx, light, 59, 19 + wingLift, 2, 4);

  // Tail curls down and back up, ending in a crystalline club.
  edge(ctx, shadow, [
    [70, 57 + bob], [79, 58 + bob],
    [84, 64 + tailLift], [87, 72 + tailLift],
    [91, 72 + tailLift], [91, 64 + tailLift],
    [95, 61 + tailLift], [95, 78 + tailLift],
    [90, 82 + tailLift], [83, 80 + tailLift],
    [78, 72 + tailLift], [70, 71 + bob],
    [65, 66 + bob],
  ]);
  poly(ctx, mid, [
    [73, 61 + bob], [79, 62 + bob],
    [83, 70 + tailLift], [87, 77 + tailLift],
    [92, 77 + tailLift], [92, 72 + tailLift],
    [94, 69 + tailLift], [94, 77 + tailLift],
    [90, 80 + tailLift], [85, 78 + tailLift],
    [79, 68 + tailLift], [72, 68 + bob],
  ]);
  stroke(ctx, light, 76, 62 + bob, 81, 67 + tailLift);
  drawCrystal(ctx, [
    [94, 54 + tailLift], [89, 63 + tailLift],
    [93, 69 + tailLift], [95, 62 + tailLift],
  ], accent, false);

  // Rear leg and foot sit behind the torso.
  edge(ctx, dark, [
    [65, 62 + bob], [77, 63 + bob], [80, 72 + bob],
    [77, 80], [81, 85], [80, 90], [65, 90],
    [63, 87], [67, 83], [64, 76 + bob],
    [59, 72 + bob],
  ]);
  poly(ctx, mid, [
    [67, 66 + bob], [75, 66 + bob], [77, 72 + bob],
    [73, 81], [77, 86], [68, 86],
    [70, 81], [67, 75 + bob], [63, 71 + bob],
  ]);
  box(ctx, light, 68, 68 + bob, 5, 3);
  box(ctx, light, 73, 76, 3, 3);
  box(ctx, ICE, 65, 87, 3, 3);
  box(ctx, ICE, 71, 87, 3, 3);
  box(ctx, ICE, 77, 87, 3, 3);

  // Broad armored torso.
  edge(ctx, shadow, [
    [38, 46 + bob], [46, 37 + bob], [61, 34 + bob],
    [73, 38 + bob], [80, 48 + bob], [78, 62 + bob],
    [72, 72 + bob], [58, 76 + bob], [44, 72 + bob],
    [34, 65 + bob], [31, 54 + bob],
  ]);
  poly(ctx, mid, [
    [38, 48 + bob], [47, 40 + bob], [62, 38 + bob],
    [72, 41 + bob], [77, 49 + bob], [75, 60 + bob],
    [69, 67 + bob], [58, 71 + bob], [45, 68 + bob],
    [36, 62 + bob], [34, 54 + bob],
  ]);
  poly(ctx, light, [
    [43, 47 + bob], [51, 41 + bob], [63, 40 + bob],
    [70, 44 + bob], [67, 48 + bob], [56, 47 + bob],
    [48, 52 + bob], [39, 54 + bob],
  ]);
  poly(ctx, shadow, [
    [39, 61 + bob], [48, 63 + bob], [56, 68 + bob],
    [67, 65 + bob], [73, 59 + bob], [72, 68 + bob],
    [60, 73 + bob], [47, 70 + bob],
  ]);

  // Tall, uneven blue crystals make the back recognizable.
  drawCrystal(ctx, [
    [40, 20 + bob], [37, 39 + bob], [44, 44 + bob], [47, 36 + bob],
  ], accent, f === 0);
  drawCrystal(ctx, [
    [51, 13 + bob], [46, 37 + bob], [53, 40 + bob], [57, 34 + bob],
  ], accent, f === 1);
  drawCrystal(ctx, [
    [63, 18 + bob], [58, 36 + bob], [65, 40 + bob], [69, 35 + bob],
  ], accent, f === 2);
  drawCrystal(ctx, [
    [74, 27 + bob], [69, 40 + bob], [76, 45 + bob], [79, 41 + bob],
  ], accent, f === 3);

  // Near forelimb and heavy clawed foot.
  edge(ctx, dark, [
    [42, 57 + bob], [52, 59 + bob], [53, 70 + bob],
    [48, 76], [48, 84], [52, 87], [51, 91],
    [34, 91], [31, 88], [35, 83], [34, 74 + bob],
    [30, 68 + bob],
  ]);
  poly(ctx, mid, [
    [39, 61 + bob], [48, 62 + bob], [49, 69 + bob],
    [44, 75], [44, 85], [47, 88], [36, 88],
    [39, 83], [38, 73 + bob], [34, 68 + bob],
  ]);
  poly(ctx, light, [
    [39, 62 + bob], [45, 62 + bob], [46, 68 + bob],
    [42, 73 + bob], [38, 70 + bob],
  ]);
  box(ctx, ICE, 33, 88, 3, 3);
  box(ctx, ICE, 39, 88, 3, 3);
  box(ctx, ICE, 46, 88, 3, 3);

  // Neck joins a wide, separately animated head.
  edge(ctx, shadow, [
    [28, 43 + bob], [39, 42 + bob], [48, 49 + bob],
    [46, 62 + bob], [37, 68 + bob], [27, 61 + bob],
    [24, 52 + bob],
  ]);
  poly(ctx, mid, [
    [29, 46 + bob], [38, 45 + bob], [44, 51 + bob],
    [42, 60 + bob], [36, 64 + bob], [29, 59 + bob],
  ]);
  stroke(ctx, light, 34, 47 + bob, 39, 52 + bob, 2);
  stroke(ctx, dark, 34, 56 + bob, 39, 59 + bob, 2);

  const hx = headX;
  const hy = headY + bob;

  // Horns and crown crystals.
  edge(ctx, shadow, [
    [28, 36], [29, 23], [34, 16], [34, 28], [38, 35],
  ], hx, hy);
  poly(ctx, light, [
    [30, 30], [33, 21], [32, 31], [35, 35], [30, 35],
  ], hx, hy);
  drawCrystal(ctx, [
    [24 + hx, 21 + hy], [20 + hx, 35 + hy],
    [26 + hx, 39 + hy], [30 + hx, 34 + hy],
  ], accent, f === 2);

  // Open mouth stays visible; the lower jaw flexes during the loop.
  const jaw = attacking ? [0, 2, 3, 1][f] : [1, 0, 1, 2][f];
  edge(ctx, dark, [
    [12, 47], [18, 43], [31, 44], [37, 49],
    [34, 59 + jaw], [27, 64 + jaw], [16, 61 + jaw],
    [11, 56 + jaw],
  ], hx, hy);
  poly(ctx, '#582E38', [
    [13, 49], [25, 47], [33, 49],
    [31, 55 + jaw], [24, 58 + jaw], [15, 56 + jaw],
  ], hx, hy);
  poly(ctx, mid, [
    [12, 56 + jaw], [19, 58 + jaw], [28, 57 + jaw],
    [33, 54 + jaw], [31, 60 + jaw], [26, 63 + jaw],
    [17, 60 + jaw],
  ], hx, hy);
  box(ctx, light, 17, 58 + jaw, 8, 2, hx, hy);

  // Upper muzzle, brow, cheek, and teeth.
  edge(ctx, mid, [
    [10, 39], [17, 36], [22, 30], [30, 31],
    [36, 37], [37, 46], [33, 51], [24, 51],
    [19, 49], [11, 50], [7, 46], [8, 41],
  ], hx, hy);
  poly(ctx, light, [
    [11, 40], [18, 38], [23, 33], [29, 33],
    [33, 37], [27, 38], [23, 42], [14, 44], [9, 44],
  ], hx, hy);
  poly(ctx, shadow, [
    [9, 45], [17, 44], [23, 42], [28, 43],
    [26, 48], [20, 47], [15, 49], [10, 48],
  ], hx, hy);
  box(ctx, dark, 9, 42, 3, 2, hx, hy);
  box(ctx, dark, 24, 38, 7, 4, hx, hy);
  box(ctx, accent, 25, 39, 4, 2, hx, hy);
  box(ctx, WHITE, 25, 39, 1, 1, hx, hy);
  box(ctx, ICE, 13, 49, 2, 3, hx, hy);
  box(ctx, ICE, 19, 49, 2, 4, hx, hy);
  box(ctx, ICE, 27, 50, 2, 3, hx, hy);
  box(ctx, ICE, 17, 55 + jaw, 2, 3, hx, hy);
  box(ctx, ICE, 25, 55 + jaw, 2, 3, hx, hy);

  // Small scales and armor scratches.
  for (const [x, y] of [
    [48, 53], [54, 51], [60, 53], [66, 50], [71, 54],
    [51, 59], [57, 57], [63, 60], [69, 58], [56, 64],
  ]) {
    box(ctx, shadow, x, y + bob, 3, 2);
    box(ctx, light, x + 1, y - 1 + bob, 2, 1);
  }
  box(ctx, light, 39, 76, 3, 2);
  box(ctx, shadow, 43, 80, 3, 2);
  box(ctx, light, 70, 74, 3, 2);

  if (attacking) {
    crystalBreath(ctx, f, accent);
  } else {
    sparkle(ctx, 50, 15 + bob, f % 2 ? accent : WHITE, 2);
    if (f === 2) {
      sparkle(ctx, 75, 30 + bob, ICE, 1);
    }
  }
}

function foxTail(ctx, base, tip, width, fill, stripe, sway, curl) {
  const dx = tip[0] + sway - base[0];
  const dy = tip[1] - base[1];
  const length = Math.sqrt(dx * dx + dy * dy);
  const nx = -dy / length;
  const ny = dx / length;
  const point = (along, across) => [
    Math.round(base[0] + dx * along + nx * across),
    Math.round(base[1] + dy * along + ny * across),
  ];
  const points = (pairs) => pairs.map(([along, across]) => point(along, across));

  // Rounded shoulders and a hooked end keep each plume soft and curved.
  edge(ctx, fill, points([
    [0, -2], [0.22, -width * 0.42], [0.48, -width * 0.52],
    [0.72, -width * 0.46], [0.89, -width * 0.25],
    [1, curl], [0.92, curl + width * 0.22],
    [0.78, width * 0.46], [0.53, width * 0.5],
    [0.27, width * 0.35], [0, 2],
  ]));
  poly(ctx, stripe, points([
    [0.16, -1], [0.4, -width * 0.22], [0.65, -width * 0.22],
    [0.83, -width * 0.08], [0.75, width * 0.14],
    [0.52, width * 0.18], [0.29, width * 0.12],
  ]));
  poly(ctx, FOX_LIGHT, points([
    [0.76, -width * 0.32], [0.89, -width * 0.25],
    [1, curl], [0.92, curl + width * 0.22],
    [0.78, width * 0.46], [0.81, width * 0.18],
    [0.74, width * 0.08], [0.8, -0.02 * width],
  ]));
  poly(ctx, WHITE, points([
    [0.86, -width * 0.15], [0.97, curl],
    [0.9, curl + width * 0.14], [0.83, width * 0.2],
  ]));
}

function foxFire(ctx, frame, accent, mouthX, mouthY) {
  if (frame === 0) return;

  if (frame === 1) {
    edge(ctx, '#A74E82', [
      [mouthX, mouthY], [mouthX - 4, mouthY + 2],
      [mouthX - 7, mouthY - 1], [mouthX - 6, mouthY - 5],
      [mouthX - 4, mouthY - 3], [mouthX - 2, mouthY - 7],
      [mouthX, mouthY - 3],
    ]);
    poly(ctx, accent, [
      [mouthX - 1, mouthY - 1], [mouthX - 5, mouthY],
      [mouthX - 4, mouthY - 4], [mouthX - 3, mouthY - 2],
      [mouthX - 2, mouthY - 5],
    ]);
    box(ctx, WHITE, mouthX - 4, mouthY - 2, 2, 2);
    return;
  }

  if (frame === 3) {
    poly(ctx, accent, [
      [mouthX - 2, mouthY], [mouthX - 6, mouthY - 1],
      [mouthX - 5, mouthY - 4], [mouthX - 3, mouthY - 2],
    ]);
    sparkle(ctx, mouthX - 9, mouthY - 4, FOX_LIGHT, 1);
    return;
  }

  edge(ctx, '#A74E82', [
    [mouthX + 1, mouthY - 2], [mouthX - 3, mouthY - 5],
    [7, mouthY - 5], [3, mouthY - 9], [4, mouthY - 4],
    [0, mouthY - 5], [2, mouthY - 1], [0, mouthY + 3],
    [5, mouthY + 2], [7, mouthY + 5], [mouthX - 3, mouthY + 3],
    [mouthX + 1, mouthY + 1],
  ]);
  poly(ctx, accent, [
    [mouthX, mouthY - 2], [mouthX - 4, mouthY - 3],
    [4, mouthY - 3], [6, mouthY], [3, mouthY + 2],
    [8, mouthY + 1], [mouthX - 3, mouthY + 2],
  ]);
  poly(ctx, FOX_LIGHT, [
    [mouthX, mouthY - 1], [mouthX - 4, mouthY - 2],
    [5, mouthY], [mouthX - 4, mouthY + 1], [mouthX, mouthY + 1],
  ]);
  box(ctx, WHITE, 5, mouthY, Math.max(1, mouthX - 6), 1);
  sparkle(ctx, 4, mouthY - 8, accent, 1);
  sparkle(ctx, 7, mouthY + 6, FOX_LIGHT, 1);
}

function drawEmpress(ctx, { anim, frame, colors, accent }) {
  const [dark, shadow, mid, light] = colors;
  const f = ((frame % 4) + 4) % 4;
  const attacking = anim === 'attack';
  const bob = attacking ? [0, 1, 0, 0][f] : [0, -1, 0, 1][f];
  const headX = attacking ? [0, 1, -1, 0][f] : [0, 0, 1, 0][f];
  const flare = attacking ? [0, 2, 4, 1][f] : 0;
  const wave = [-2, 0, 2, 0];

  // Back plumes are darker; the nearer plumes gradually become lighter.
  const tails = [
    { base: [62, 62], tip: [48, 12], width: 13, curl: -2 },
    { base: [63, 62], tip: [59, 5], width: 13, curl: -2 },
    { base: [64, 63], tip: [70, 5], width: 14, curl: -2 },
    { base: [65, 63], tip: [81, 9], width: 14, curl: -2 },
    { base: [66, 64], tip: [90, 18], width: 14, curl: -2 },
    { base: [66, 65], tip: [93, 30], width: 14, curl: -2 },
    { base: [66, 66], tip: [93, 43], width: 13, curl: -2 },
    { base: [65, 67], tip: [92, 56], width: 13, curl: -2 },
    { base: [64, 68], tip: [89, 69], width: 12, curl: -2 },
  ];

  for (let i = 0; i < tails.length; i += 1) {
    const tail = tails[i];
    const sway = wave[(f + i) % 4];
    const tip = [
      tail.tip[0] - Math.round(flare * (1 - i / 12)),
      tail.tip[1] - Math.round(flare * i / 10),
    ];
    foxTail(
      ctx,
      [tail.base[0], tail.base[1] + bob],
      tip,
      tail.width,
      i < 3 ? shadow : mid,
      i < 3 ? mid : light,
      sway,
      tail.curl,
    );
  }

  // Far legs taper into dark stockings and small paws.
  edge(ctx, shadow, [
    [43, 63 + bob], [49, 64 + bob], [50, 73 + bob],
    [47, 80], [47, 87], [49, 89], [48, 91],
    [42, 91], [41, 89], [43, 86], [42, 77 + bob],
    [40, 70 + bob],
  ]);
  poly(ctx, dark, [
    [43, 78], [47, 79], [46, 86], [48, 89],
    [43, 89], [45, 86],
  ]);
  edge(ctx, shadow, [
    [62, 62 + bob], [68, 63 + bob], [70, 70 + bob],
    [66, 77], [65, 84], [67, 88], [66, 90],
    [60, 90], [59, 88], [61, 84], [61, 77],
    [58, 70 + bob],
  ]);
  poly(ctx, dark, [
    [62, 77], [66, 78], [64, 84], [66, 88],
    [61, 88], [63, 84],
  ]);

  // A deep chest leads into a narrow waist and rounded haunch.
  edge(ctx, shadow, [
    [30, 52 + bob], [37, 48 + bob], [46, 49 + bob],
    [53, 52 + bob], [60, 52 + bob], [66, 50 + bob],
    [72, 54 + bob], [73, 61 + bob], [69, 67 + bob],
    [63, 69 + bob], [57, 66 + bob], [51, 65 + bob],
    [46, 68 + bob], [40, 72 + bob], [33, 69 + bob],
    [29, 63 + bob],
  ]);
  poly(ctx, mid, [
    [32, 54 + bob], [38, 51 + bob], [46, 51 + bob],
    [53, 54 + bob], [61, 54 + bob], [66, 52 + bob],
    [70, 56 + bob], [71, 61 + bob], [68, 65 + bob],
    [63, 66 + bob], [57, 63 + bob], [50, 63 + bob],
    [44, 67 + bob], [38, 69 + bob], [33, 65 + bob],
  ]);
  poly(ctx, light, [
    [33, 54 + bob], [39, 51 + bob], [46, 52 + bob],
    [53, 55 + bob], [59, 55 + bob], [55, 57 + bob],
    [46, 56 + bob], [39, 59 + bob], [33, 60 + bob],
  ]);

  // The near hind leg bends forward before its dark lower leg.
  edge(ctx, shadow, [
    [61, 59 + bob], [68, 59 + bob], [70, 64 + bob],
    [68, 70 + bob], [63, 76], [64, 84], [67, 88],
    [66, 91], [59, 91], [58, 89], [60, 85],
    [59, 77], [56, 70 + bob], [57, 64 + bob],
  ]);
  poly(ctx, mid, [
    [61, 62 + bob], [67, 62 + bob], [68, 66 + bob],
    [65, 71 + bob], [61, 75], [59, 70 + bob],
  ]);
  poly(ctx, dark, [
    [60, 76], [63, 76], [63, 84], [66, 88],
    [65, 90], [59, 90], [61, 85],
  ]);

  // A slender foreleg leans forward from the chest.
  edge(ctx, shadow, [
    [34, 61 + bob], [40, 62 + bob], [41, 70 + bob],
    [38, 77], [37, 85], [39, 88], [38, 91],
    [31, 91], [30, 89], [33, 85], [33, 77],
    [31, 70 + bob],
  ]);
  poly(ctx, mid, [
    [34, 64 + bob], [39, 64 + bob], [39, 70 + bob],
    [36, 76], [34, 75], [33, 69 + bob],
  ]);
  poly(ctx, dark, [
    [33, 76], [37, 77], [36, 85], [38, 88],
    [37, 90], [31, 90], [34, 85],
  ]);

  const hx = headX;
  const hy = bob;
  const twitch = !attacking && f === 1 ? -2 : 0;
  const breath = !attacking && (f === 1 || f === 2) ? 1 : 0;

  // Tall ears with dark tips and pink inner fur.
  edge(ctx, mid, [
    [23, 42], [22, 25 + twitch], [26, 12 + twitch],
    [31, 29], [32, 40],
  ], hx, hy);
  poly(ctx, dark, [
    [22, 25 + twitch], [26, 12 + twitch],
    [28, 20 + twitch], [25, 22 + twitch],
  ], hx, hy);
  poly(ctx, accent, [
    [24, 31], [25, 23 + twitch], [26, 19 + twitch],
    [29, 32], [28, 36],
  ], hx, hy);
  edge(ctx, mid, [
    [32, 41], [33, 25], [39, 15], [41, 31], [40, 42],
  ], hx, hy);
  poly(ctx, dark, [
    [33, 25], [39, 15], [40, 23], [37, 22],
  ], hx, hy);
  poly(ctx, accent, [
    [35, 32], [37, 24], [38, 22], [39, 33], [37, 37],
  ], hx, hy);

  // Short swept horns sit between the ears.
  edge(ctx, light, [
    [28, 34], [30, 28], [35, 24], [33, 30], [32, 35],
  ], hx, hy);
  edge(ctx, light, [
    [36, 35], [39, 30], [44, 27], [41, 33], [40, 37],
  ], hx, hy);
  box(ctx, FOX_LIGHT, 31, 29, 2, 2, hx, hy);
  box(ctx, FOX_LIGHT, 39, 30, 2, 2, hx, hy);

  // Raised head, long muzzle, and breathing cream chest ruff.
  edge(ctx, shadow, [
    [27, 40], [35, 37], [41, 40], [43, 47],
    [40, 53], [44 + breath, 58], [40, 58],
    [42 + breath, 64], [37, 62], [34, 68 + breath],
    [30, 63], [26, 65], [24, 57], [20, 53],
    [14, 52], [10, 49], [11, 46], [20, 44],
  ], hx, hy);
  poly(ctx, mid, [
    [23, 44], [29, 40], [35, 39], [40, 42],
    [41, 48], [37, 54], [40, 59], [35, 57],
    [33, 63], [29, 58], [26, 60], [24, 54],
    [20, 51], [13, 50], [12, 48], [16, 46],
  ], hx, hy);
  poly(ctx, light, [
    [12, 47], [20, 45], [25, 42], [30, 42],
    [31, 45], [27, 49], [23, 50], [18, 50], [12, 49],
  ], hx, hy);
  poly(ctx, FOX_LIGHT, [
    [13, 50], [20, 50], [25, 52], [28, 56],
    [31, 61], [34, 64 + breath], [35, 59],
    [39 + breath, 61], [37, 56], [40, 52],
    [36, 50], [32, 53], [29, 51], [27, 54],
    [23, 51], [19, 52], [14, 51],
  ], hx, hy);
  poly(ctx, light, [
    [29, 53], [32, 55], [35, 53], [34, 58],
    [36, 60], [33, 59], [32, 62], [30, 58],
  ], hx, hy);
  box(ctx, dark, 11, 46, 3, 2, hx, hy);
  stroke(ctx, dark, 15, 51, 20, 52, 1, hx, hy);

  // Glowing eye, forehead jewel, chain, and tassel.
  poly(ctx, dark, [
    [24, 44], [30, 42], [32, 44], [29, 47], [25, 47],
  ], hx, hy);
  box(ctx, accent, 26, 44, 4, 2, hx, hy);
  box(ctx, WHITE, 27, 44, 1, 1, hx, hy);
  stroke(ctx, accent, 23, 49, 26, 51, 1, hx, hy);
  gem(ctx, 32 + hx, 38 + hy, 3, accent);
  stroke(ctx, '#D5AD72', 28, 38, 25, 40, 1, hx, hy);
  stroke(ctx, '#D5AD72', 35, 38, 39, 40, 1, hx, hy);
  box(ctx, '#D5AD72', 39, 40, 2, 5, hx, hy);
  box(ctx, accent, 38, 45, 4, 2, hx, hy);
  box(ctx, light, 38, 47, 1, 4, hx, hy);
  box(ctx, accent, 40, 47, 2, 5, hx, hy);

  if (attacking) {
    foxFire(ctx, f, accent, 11 + hx, 50 + hy);
  } else {
    const orbit = [[19, 34], [17, 31], [20, 29], [22, 32]][f];
    edge(ctx, accent, [
      [orbit[0], orbit[1] - 3], [orbit[0] + 2, orbit[1]],
      [orbit[0], orbit[1] + 3], [orbit[0] - 2, orbit[1]],
    ]);
    box(ctx, WHITE, orbit[0], orbit[1] - 1, 1, 2);
    if (f % 2 === 0) {
      sparkle(ctx, 76, 17, FOX_LIGHT, 1);
    }
  }
}

export const ART_PART = {
  rcr: drawNaxil,
  empress: drawEmpress,
};
