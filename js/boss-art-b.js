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
  black: {
    colors: ['#101015', '#29252C', '#4D4141', '#806B50'],
    accent: '#E64936',
  },
  gold: {
    colors: ['#272132', '#574047', '#8D6C37', '#C6A254'],
    accent: '#A56AE0',
  },
};

const WHITE = '#FFF6DA';
const BLACK_GOLD = '#B39B70';
const PALE_GOLD = '#F2D991';

function frameIndex(frame) {
  return ((Math.floor(frame || 0) % 4) + 4) % 4;
}

function movePoints(points, dx, dy) {
  return points.map(([x, y]) => [x + dx, y + dy]);
}

function poly(ctx, color, points, dx = 0, dy = 0) {
  polygon(ctx, color, movePoints(points, dx, dy));
}

function edged(ctx, color, points, dx = 0, dy = 0) {
  outlined(ctx, color, movePoints(points, dx, dy));
}

function box(ctx, color, x, y, w, h, dx = 0, dy = 0) {
  rect(ctx, color, x + dx, y + dy, w, h);
}

function stroke(ctx, color, x0, y0, x1, y1, width = 1, dx = 0, dy = 0) {
  line(ctx, color, x0 + dx, y0 + dy, x1 + dx, y1 + dy, width);
}

function star(ctx, x, y, color, size = 2, dx = 0, dy = 0) {
  sparkle(ctx, x + dx, y + dy, color, size);
}

/*
 * Broken, faceted arcs leave the center transparent and read as a
 * rotating barrier without erasing any part of the sprite.
 */
function barrierArc(ctx, cx, cy, rx, ry, color, width, phase = 0) {
  const points = [
    [-rx, 0],
    [-rx + 2, -Math.round(ry * 0.55)],
    [-Math.round(rx * 0.65), -ry + 2],
    [0, -ry],
    [Math.round(rx * 0.65), -ry + 2],
    [rx - 2, -Math.round(ry * 0.55)],
    [rx, 0],
    [rx - 2, Math.round(ry * 0.55)],
    [Math.round(rx * 0.65), ry - 2],
    [0, ry],
    [-Math.round(rx * 0.65), ry - 2],
    [-rx + 2, Math.round(ry * 0.55)],
    [-rx, 0],
  ];

  for (let i = 0; i < points.length - 1; i++) {
    if ((i + phase) % 5 === 0) continue;
    const a = points[i];
    const b = points[i + 1];
    stroke(ctx, color, cx + a[0], cy + a[1], cx + b[0], cy + b[1], width);
  }
}

function blackWing(ctx, c, dx, dy, lift) {
  const wingY = dy + lift;

  // The far wing is a broad, low, jagged shield over the back.
  edged(ctx, c[0], [
    [43, 48], [47, 32], [54, 18], [59, 8], [64, 20],
    [73, 12], [75, 22], [85, 18], [83, 30], [93, 32],
    [86, 43], [91, 49], [76, 48], [69, 55], [57, 54],
  ], dx, wingY);

  poly(ctx, c[1], [
    [48, 43], [57, 22], [60, 14], [63, 29], [73, 19],
    [71, 33], [83, 24], [79, 37], [89, 34], [82, 45],
    [72, 43], [65, 49], [55, 48],
  ], dx, wingY);

  poly(ctx, c[2], [
    [53, 39], [59, 22], [61, 34], [69, 25], [66, 39],
    [77, 30], [72, 42], [62, 45],
  ], dx, wingY);

  stroke(ctx, c[3], 48, 47, 59, 15, 2, dx, wingY);
  stroke(ctx, c[0], 59, 16, 62, 39, 2, dx, wingY);
  stroke(ctx, c[3], 60, 39, 73, 20, 2, dx, wingY);
  stroke(ctx, c[0], 62, 41, 70, 33, 2, dx, wingY);
  stroke(ctx, c[3], 64, 44, 83, 25, 2, dx, wingY);
  stroke(ctx, c[1], 70, 45, 87, 35, 2, dx, wingY);

  poly(ctx, BLACK_GOLD, [
    [57, 21], [59, 15], [60, 25], [59, 29],
  ], dx, wingY);
  box(ctx, c[2], 73, 36, 3, 2, dx, wingY);
  box(ctx, c[2], 78, 34, 3, 2, dx, wingY);
}

function blackTail(ctx, c, dx, dy, sway) {
  // Thick tail emerges behind the body and curls upward at the right edge.
  edged(ctx, c[1], [
    [70, 61], [79, 61], [85, 66], [88, 65], [88, 57 + sway],
    [92, 53 + sway], [94, 59 + sway], [94, 69], [90, 75],
    [82, 77], [72, 73], [67, 70],
  ], dx, dy);

  poly(ctx, c[2], [
    [75, 64], [82, 66], [87, 70], [91, 68],
    [91, 60 + sway], [93, 57 + sway], [93, 68],
    [89, 72], [82, 73], [74, 70],
  ], dx, dy);

  edged(ctx, c[2], [
    [82, 65], [84, 58], [88, 65], [87, 69],
  ], dx, dy);
  edged(ctx, c[2], [
    [87, 58 + sway], [89, 50 + sway], [93, 55 + sway],
    [92, 61 + sway],
  ], dx, dy);
  box(ctx, c[3], 87, 62, 2, 3, dx, dy);
}

function blackLegs(ctx, c, dx, dy, crouch) {
  const legY = dy + crouch;

  // Far legs.
  edged(ctx, c[0], [
    [38, 65], [49, 66], [50, 77], [45, 84], [35, 85],
    [32, 82], [35, 78],
  ], dx, legY);
  edged(ctx, c[1], [
    [67, 64], [78, 66], [80, 78], [76, 85], [65, 86],
    [62, 83], [66, 78],
  ], dx, legY);

  poly(ctx, c[2], [
    [68, 68], [75, 69], [76, 77], [72, 80], [67, 79],
  ], dx, legY);
  box(ctx, c[3], 67, 81, 4, 2, dx, legY);
  box(ctx, BLACK_GOLD, 62, 84, 4, 2, dx, legY);
  box(ctx, BLACK_GOLD, 69, 85, 4, 2, dx, legY);
  box(ctx, BLACK_GOLD, 76, 84, 3, 2, dx, legY);
  box(ctx, c[2], 34, 82, 5, 2, dx, legY);
}

function blackBody(ctx, c, dx, dy) {
  edged(ctx, c[1], [
    [30, 51], [36, 42], [48, 38], [60, 40], [70, 45],
    [77, 53], [79, 65], [75, 73], [66, 77], [52, 76],
    [43, 72], [33, 72], [27, 65],
  ], dx, dy);

  poly(ctx, c[2], [
    [35, 51], [43, 44], [55, 43], [65, 47], [72, 54],
    [74, 62], [69, 68], [59, 70], [47, 67], [37, 68],
    [31, 62],
  ], dx, dy);

  poly(ctx, c[0], [
    [39, 66], [49, 67], [58, 71], [70, 68], [75, 64],
    [74, 71], [67, 75], [52, 74], [43, 70],
  ], dx, dy);

  // Overlapping armour plates.
  const plates = [
    [42, 47], [51, 46], [60, 48], [68, 52],
    [38, 54], [47, 53], [56, 54], [65, 57],
    [43, 61], [52, 60], [61, 62], [69, 64],
  ];
  for (const [x, y] of plates) {
    poly(ctx, c[1], [
      [x, y], [x + 6, y - 1], [x + 8, y + 2],
      [x + 4, y + 5], [x + 1, y + 4],
    ], dx, dy);
    stroke(ctx, c[3], x + 1, y, x + 5, y - 1, 1, dx, dy);
    box(ctx, c[2], x + 2, y + 2, 3, 1, dx, dy);
  }

  // Back spines project beyond the shoulder line.
  edged(ctx, c[2], [[35, 48], [37, 35], [43, 43], [43, 48]], dx, dy);
  edged(ctx, c[2], [[43, 43], [47, 30], [51, 41], [50, 45]], dx, dy);
  edged(ctx, c[2], [[53, 42], [58, 32], [61, 43], [59, 46]], dx, dy);
  box(ctx, c[3], 38, 39, 2, 5, dx, dy);
  box(ctx, c[3], 47, 34, 2, 5, dx, dy);
  box(ctx, BLACK_GOLD, 57, 36, 2, 4, dx, dy);

  // Near foreleg is broad and planted under the neck.
  edged(ctx, c[1], [
    [40, 61], [49, 64], [49, 74], [45, 78], [45, 84],
    [40, 88], [28, 88], [25, 85], [29, 81], [32, 73],
    [32, 66],
  ], dx, dy);
  poly(ctx, c[2], [
    [35, 65], [43, 66], [45, 72], [41, 77], [39, 82],
    [31, 83], [34, 76],
  ], dx, dy);
  stroke(ctx, c[3], 35, 67, 41, 68, 2, dx, dy);
  box(ctx, c[3], 32, 79, 5, 2, dx, dy);
  box(ctx, BLACK_GOLD, 26, 85, 4, 3, dx, dy);
  box(ctx, BLACK_GOLD, 32, 86, 4, 3, dx, dy);
  box(ctx, BLACK_GOLD, 39, 86, 4, 3, dx, dy);
}

function blackHead(ctx, c, accent, dx, dy, jaw, eyePulse) {
  // Neck plates overlap the body, while the head remains broad and low.
  edged(ctx, c[1], [
    [21, 49], [30, 43], [39, 45], [43, 52], [40, 64],
    [34, 70], [25, 67], [17, 61],
  ], dx, dy);
  poly(ctx, c[2], [
    [26, 49], [34, 47], [39, 51], [36, 60], [30, 64],
    [22, 61],
  ], dx, dy);

  // Rear swept horns and cheek spikes.
  edged(ctx, c[3], [
    [27, 44], [29, 32], [36, 23], [35, 33], [32, 42],
    [34, 47],
  ], dx, dy);
  poly(ctx, BLACK_GOLD, [[30, 37], [35, 26], [33, 36]], dx, dy);
  edged(ctx, c[2], [
    [19, 44], [19, 33], [23, 25], [25, 38], [26, 44],
  ], dx, dy);
  poly(ctx, c[3], [[21, 35], [23, 29], [23, 39]], dx, dy);
  edged(ctx, c[1], [[32, 56], [41, 53], [37, 61], [34, 63]], dx, dy);
  edged(ctx, c[2], [[32, 61], [39, 61], [34, 67], [29, 66]], dx, dy);

  // Lower jaw moves independently when the flare begins.
  edged(ctx, c[1], [
    [8, 58 + jaw], [15, 59 + jaw], [23, 57 + jaw],
    [30, 58], [31, 65], [25, 69], [15, 68 + jaw],
    [8, 65 + jaw],
  ], dx, dy);
  poly(ctx, c[2], [
    [10, 62 + jaw], [18, 63 + jaw], [25, 61 + jaw],
    [28, 63], [24, 66], [15, 66 + jaw], [10, 65 + jaw],
  ], dx, dy);

  if (jaw > 0) {
    poly(ctx, '#5A1C27', [
      [9, 58], [20, 57], [27, 58], [24, 62 + jaw],
      [14, 62 + jaw], [9, 61 + jaw],
    ], dx, dy);
    box(ctx, accent, 13, 60, 9, 2, dx, dy);
    box(ctx, WHITE, 10, 60, 2, 2, dx, dy);
    box(ctx, WHITE, 19, 60, 2, 2, dx, dy);
    box(ctx, WHITE, 15, 62 + jaw, 2, 2, dx, dy);
  }

  edged(ctx, c[1], [
    [9, 47], [16, 44], [25, 42], [32, 46], [34, 53],
    [29, 59], [21, 60], [16, 59], [7, 60], [5, 56],
    [7, 51],
  ], dx, dy);
  poly(ctx, c[2], [
    [9, 49], [17, 46], [25, 45], [30, 48], [29, 54],
    [24, 56], [18, 55], [14, 57], [8, 57], [8, 53],
  ], dx, dy);
  poly(ctx, c[3], [
    [9, 51], [15, 49], [19, 50], [16, 53], [8, 54],
  ], dx, dy);

  // Brow, nostril, eye and face plates.
  stroke(ctx, c[0], 18, 49, 26, 48, 3, dx, dy);
  box(ctx, accent, 19, 50, eyePulse ? 5 : 4, 2, dx, dy);
  if (eyePulse) box(ctx, WHITE, 20, 50, 1, 1, dx, dy);
  box(ctx, c[0], 9, 53, 2, 2, dx, dy);
  box(ctx, BLACK_GOLD, 12, 48, 3, 1, dx, dy);
  stroke(ctx, c[0], 25, 55, 28, 57, 1, dx, dy);
  stroke(ctx, c[3], 30, 51, 32, 54, 1, dx, dy);
  box(ctx, WHITE, 8, 58, 2, 2, dx, dy);
  box(ctx, WHITE, 16, 58, 2, 2, dx, dy);
}

function blackFlare(ctx, accent, frame, headX, headY) {
  if (frame !== 1 && frame !== 2) return;

  const peak = frame === 2;
  const originX = 8 + headX;
  const originY = 62 + headY;
  const tip = peak ? 0 : 3;

  poly(ctx, '#5A1C27', [
    [originX + 3, originY - 4], [originX - 3, originY - 6],
    [tip + 3, originY - (peak ? 10 : 5)],
    [tip + 5, originY - 3], [tip, originY],
    [tip + 5, originY + 4], [tip + 2, originY + (peak ? 9 : 5)],
    [originX - 3, originY + 6], [originX + 3, originY + 3],
  ]);
  poly(ctx, accent, [
    [originX + 1, originY - 2], [originX - 4, originY - 3],
    [tip + 2, originY - 5], [tip + 4, originY],
    [tip + 1, originY + 4], [originX - 4, originY + 3],
  ]);
  box(ctx, '#FFAA70', Math.max(0, originX - 6), originY - 1, 7, 2);
  if (peak) {
    barrierArc(ctx, 14, originY, 12, 15, accent, 2, frame);
    box(ctx, '#FFAA70', 1, originY - 10, 3, 2);
    box(ctx, WHITE, 4, originY + 7, 2, 2);
  }
}

function drawBlack(ctx, { anim, frame, colors, accent }) {
  const f = frameIndex(frame);
  const attacking = anim === 'attack';
  const bob = attacking ? [1, 0, 2, 1][f] : [0, -1, 0, 1][f];
  const headX = attacking ? [3, -2, -4, 1][f] : [0, 0, 1, 0][f];
  const headY = attacking ? [-1, 0, 2, 1][f] : 0;
  const wingLift = attacking ? [-2, 1, 3, 0][f] : [0, -1, 0, 1][f];
  const tailSway = attacking ? [-2, 1, 2, 0][f] : [0, 1, 0, -1][f];
  const jaw = attacking ? [0, 2, 3, 1][f] : 0;
  const eyePulse = !attacking && (f === 1 || f === 2);

  blackTail(ctx, colors, 0, bob, tailSway);
  blackWing(ctx, colors, 0, bob, wingLift);
  blackLegs(ctx, colors, 0, bob, attacking && f === 2 ? -1 : 0);
  blackBody(ctx, colors, 0, bob);
  blackHead(ctx, colors, accent, headX, bob + headY, jaw, eyePulse);

  if (attacking) {
    blackFlare(ctx, accent, f, headX, bob + headY);
  }
}

function goldTail(ctx, c, dx, dy, sway) {
  // A long, narrow counterweight, separate from the upright torso.
  edged(ctx, c[1], [
    [62, 67], [69, 68], [74, 74], [80, 77], [85, 76],
    [89, 71 + sway], [91, 65 + sway], [94, 63 + sway],
    [94, 73 + sway], [90, 81], [84, 85], [76, 83],
    [68, 79], [59, 77],
  ], dx, dy);
  poly(ctx, c[2], [
    [65, 70], [72, 73], [78, 79], [85, 80],
    [89, 76], [92, 68 + sway], [92, 74 + sway],
    [88, 81], [82, 82], [75, 80], [67, 76],
  ], dx, dy);
  stroke(ctx, c[3], 68, 71, 78, 78, 2, dx, dy);
  stroke(ctx, PALE_GOLD, 79, 79, 85, 79, 1, dx, dy);
  edged(ctx, c[3], [
    [89, 68 + sway], [91, 60 + sway], [94, 56 + sway],
    [94, 65 + sway], [92, 71 + sway],
  ], dx, dy);
}

function goldWing(ctx, c, dx, dy, lift) {
  const wy = dy + lift;

  // A tall sail with a stepped, feather-like trailing edge.
  edged(ctx, c[1], [
    [54, 50], [60, 33], [63, 17], [68, 5], [72, 15],
    [78, 9], [80, 20], [87, 16], [86, 28], [93, 27],
    [89, 39], [94, 41], [86, 51], [80, 49], [75, 57],
    [67, 54], [61, 61],
  ], dx, wy);
  poly(ctx, c[2], [
    [60, 47], [65, 22], [68, 11], [70, 25], [77, 15],
    [77, 30], [84, 22], [82, 36], [89, 31], [85, 43],
    [89, 43], [82, 48], [77, 45], [72, 53], [65, 50],
  ], dx, wy);
  poly(ctx, c[3], [
    [63, 43], [67, 20], [69, 31], [76, 21], [74, 37],
    [82, 28], [78, 42], [71, 48], [66, 47],
  ], dx, wy);

  stroke(ctx, PALE_GOLD, 58, 54, 68, 12, 2, dx, wy);
  stroke(ctx, c[1], 68, 14, 69, 37, 2, dx, wy);
  stroke(ctx, PALE_GOLD, 66, 47, 77, 17, 2, dx, wy);
  stroke(ctx, c[1], 70, 43, 78, 31, 2, dx, wy);
  stroke(ctx, PALE_GOLD, 70, 49, 84, 24, 2, dx, wy);
  stroke(ctx, c[3], 75, 49, 89, 33, 2, dx, wy);
  box(ctx, PALE_GOLD, 67, 16, 2, 4, dx, wy);
  box(ctx, c[3], 82, 39, 3, 2, dx, wy);
}

function goldLegs(ctx, c, dx, dy, stomp) {
  const sy = dy + stomp;

  // Rear digitigrade leg.
  edged(ctx, c[1], [
    [53, 65], [65, 64], [70, 70], [68, 78], [72, 83],
    [70, 88], [58, 89], [54, 86], [58, 82], [57, 77],
    [51, 73],
  ], dx, sy);
  poly(ctx, c[2], [
    [57, 68], [64, 67], [67, 71], [64, 77], [67, 83],
    [63, 85], [58, 83], [60, 78], [56, 74],
  ], dx, sy);
  stroke(ctx, c[3], 59, 69, 64, 69, 2, dx, sy);
  box(ctx, PALE_GOLD, 55, 86, 4, 2, dx, sy);
  box(ctx, PALE_GOLD, 62, 87, 4, 2, dx, sy);
  box(ctx, PALE_GOLD, 68, 86, 3, 2, dx, sy);

  // Near leg anchors the high chest.
  edged(ctx, c[1], [
    [40, 64], [53, 65], [55, 73], [51, 79], [53, 84],
    [50, 89], [36, 90], [32, 87], [36, 83], [37, 77],
    [35, 72],
  ], dx, sy);
  poly(ctx, c[2], [
    [40, 68], [49, 68], [51, 73], [47, 78], [48, 84],
    [42, 86], [37, 85], [40, 80], [39, 74],
  ], dx, sy);
  poly(ctx, c[3], [[40, 69], [48, 69], [49, 73], [43, 75], [40, 73]], dx, sy);
  box(ctx, PALE_GOLD, 33, 87, 4, 2, dx, sy);
  box(ctx, PALE_GOLD, 40, 88, 4, 2, dx, sy);
  box(ctx, PALE_GOLD, 47, 87, 4, 2, dx, sy);
}

function goldTorso(ctx, c, accent, dx, dy, pulse) {
  // Upright, narrow waist and raised, plated breast.
  edged(ctx, c[1], [
    [37, 32], [48, 28], [57, 31], [63, 39], [64, 51],
    [61, 61], [65, 68], [58, 74], [45, 73], [37, 67],
    [35, 57], [31, 49], [32, 39],
  ], dx, dy);

  poly(ctx, c[2], [
    [38, 35], [47, 32], [55, 34], [60, 41], [60, 51],
    [56, 60], [59, 66], [54, 69], [44, 68], [40, 62],
    [39, 53], [35, 47], [35, 40],
  ], dx, dy);

  // Bright ventral armour forms an unmistakable vertical column.
  edged(ctx, c[3], [
    [35, 36], [43, 34], [48, 38], [49, 45], [46, 51],
    [48, 58], [46, 64], [41, 68], [37, 63], [37, 56],
    [33, 49], [32, 42],
  ], dx, dy);
  poly(ctx, PALE_GOLD, [
    [36, 39], [42, 37], [46, 40], [45, 44], [36, 45],
    [34, 43],
  ], dx, dy);
  stroke(ctx, c[2], 35, 48, 46, 47, 2, dx, dy);
  stroke(ctx, c[2], 38, 54, 46, 53, 2, dx, dy);
  stroke(ctx, c[2], 39, 60, 46, 59, 2, dx, dy);
  box(ctx, PALE_GOLD, 37, 49, 6, 2, dx, dy);
  box(ctx, PALE_GOLD, 40, 55, 5, 2, dx, dy);

  // One coherent corruption patch cuts through the shoulder plating.
  edged(ctx, c[0], [
    [49, 36], [55, 35], [60, 40], [60, 47], [56, 51],
    [51, 49], [48, 44],
  ], dx, dy);
  poly(ctx, c[1], [
    [51, 38], [55, 37], [58, 41], [58, 46],
    [55, 48], [52, 46], [50, 42],
  ], dx, dy);
  stroke(ctx, accent, 52, 39, 55, 42, pulse ? 2 : 1, dx, dy);
  stroke(ctx, accent, 55, 42, 53, 47, 1, dx, dy);
  if (pulse) box(ctx, WHITE, 54, 42, 1, 1, dx, dy);

  // Facets at the hip and back.
  poly(ctx, c[3], [[57, 53], [61, 50], [60, 57], [56, 61], [54, 58]], dx, dy);
  poly(ctx, c[2], [[49, 62], [54, 60], [57, 64], [54, 68], [49, 67]], dx, dy);
  stroke(ctx, PALE_GOLD, 50, 63, 54, 62, 1, dx, dy);
}

function goldHead(ctx, c, accent, dx, dy, eyePulse) {
  // A long neck supports the small crowned head.
  edged(ctx, c[1], [
    [34, 37], [32, 29], [30, 23], [34, 18], [42, 19],
    [46, 26], [47, 35], [43, 40],
  ], dx, dy);
  poly(ctx, c[3], [
    [35, 35], [34, 29], [33, 24], [36, 21], [41, 22],
    [43, 29], [43, 35], [40, 38],
  ], dx, dy);
  stroke(ctx, PALE_GOLD, 35, 26, 40, 25, 1, dx, dy);
  stroke(ctx, c[2], 35, 30, 42, 29, 2, dx, dy);
  stroke(ctx, c[2], 36, 34, 42, 33, 2, dx, dy);

  // Crown prongs deliberately create a different profile from the black boss.
  edged(ctx, c[2], [
    [25, 19], [26, 7], [31, 14], [34, 5], [38, 14],
    [44, 9], [43, 21], [38, 25], [29, 24],
  ], dx, dy);
  poly(ctx, c[3], [
    [27, 18], [28, 11], [31, 17], [34, 9], [37, 17],
    [42, 13], [40, 21], [31, 22],
  ], dx, dy);
  box(ctx, PALE_GOLD, 33, 12, 2, 6, dx, dy);
  box(ctx, PALE_GOLD, 28, 15, 2, 4, dx, dy);
  box(ctx, accent, 36, 19, 2, 3, dx, dy);

  edged(ctx, c[2], [
    [21, 20], [27, 18], [35, 19], [39, 23], [38, 28],
    [33, 31], [27, 29], [23, 28], [16, 28], [14, 25],
    [17, 22],
  ], dx, dy);
  poly(ctx, c[3], [
    [20, 21], [27, 20], [34, 21], [36, 24], [33, 27],
    [27, 27], [23, 26], [17, 26], [17, 24],
  ], dx, dy);
  poly(ctx, PALE_GOLD, [[18, 22], [24, 21], [27, 22], [23, 24], [17, 24]], dx, dy);
  stroke(ctx, c[0], 25, 22, 31, 22, 2, dx, dy);
  box(ctx, accent, 26, 23, 4, 2, dx, dy);
  if (eyePulse) box(ctx, WHITE, 27, 23, 1, 1, dx, dy);
  box(ctx, c[1], 18, 25, 2, 1, dx, dy);
  stroke(ctx, c[1], 16, 28, 25, 29, 1, dx, dy);
  box(ctx, PALE_GOLD, 19, 28, 2, 2, dx, dy);
}

function goldArm(ctx, c, dx, dy, pose, near) {
  const poses = {
    rest: {
      upper: [[47, 39], [54, 41], [53, 49], [47, 55], [42, 53], [44, 47]],
      lower: [[43, 51], [48, 53], [45, 61], [39, 66], [35, 64], [39, 57]],
      hand: [[35, 61], [40, 62], [40, 67], [36, 70], [31, 68], [32, 64]],
    },
    raised: {
      upper: [[46, 38], [53, 39], [53, 45], [47, 48], [41, 44], [41, 39]],
      lower: [[41, 42], [47, 44], [43, 38], [39, 32], [34, 33], [35, 39]],
      hand: [[32, 29], [37, 29], [40, 33], [38, 37], [33, 36], [30, 33]],
    },
    strike: {
      upper: [[45, 40], [52, 42], [50, 49], [43, 51], [37, 48], [39, 43]],
      lower: [[38, 45], [44, 48], [37, 54], [30, 58], [26, 55], [31, 50]],
      hand: [[24, 52], [30, 53], [32, 58], [28, 62], [22, 60], [21, 56]],
    },
    stomp: {
      upper: [[46, 42], [53, 44], [52, 52], [46, 58], [41, 56], [42, 49]],
      lower: [[42, 54], [48, 56], [44, 65], [39, 73], [34, 71], [37, 62]],
      hand: [[33, 68], [40, 69], [41, 75], [37, 79], [30, 77], [29, 73]],
    },
  };
  const p = poses[pose];
  const base = near ? c[2] : c[1];
  const light = near ? c[3] : c[2];

  edged(ctx, base, p.upper, dx, dy);
  edged(ctx, base, p.lower, dx, dy);
  edged(ctx, light, p.hand, dx, dy);

  const u = p.upper;
  const l = p.lower;
  const h = p.hand;
  stroke(ctx, light, u[0][0] + 1, u[0][1] + 2, u[1][0] - 1, u[1][1] + 2, 2, dx, dy);
  stroke(ctx, c[3], l[0][0] + 1, l[0][1] + 2, l[1][0] - 1, l[1][1] + 1, 1, dx, dy);
  box(ctx, PALE_GOLD, h[4][0], h[4][1] - 1, 2, 2, dx, dy);
  box(ctx, PALE_GOLD, h[3][0] - 1, h[3][1] - 1, 2, 2, dx, dy);
}

function goldSpear(ctx, accent, frame) {
  if (frame !== 1 && frame !== 2) return;

  const peak = frame === 2;
  const shift = peak ? -14 : 0;
  const x = 20 + shift;
  const y = 36;

  // A thrown light spear travels left, with a violet corruption wake.
  stroke(ctx, '#574047', x + 2, y, x + 35, y - 5, 3);
  stroke(ctx, PALE_GOLD, x + 1, y - 1, x + 35, y - 6, 2);
  stroke(ctx, WHITE, x + 4, y - 1, x + 18, y - 3, 1);
  edged(ctx, PALE_GOLD, [
    [Math.max(0, x - 9), y + 1], [x + 3, y - 5],
    [x + 7, y - 2], [x + 3, y + 2],
  ]);
  stroke(ctx, WHITE, Math.max(0, x - 7), y, x + 3, y - 2, 1);
  poly(ctx, accent, [
    [x + 29, y - 6], [x + 38, y - 12], [x + 35, y - 6],
    [x + 40, y - 3], [x + 30, y - 4],
  ]);
  star(ctx, Math.max(1, x + 3), y - 2, WHITE, 2);

  const random = rng(0x601D + frame);
  for (let i = 0; i < (peak ? 7 : 4); i++) {
    const px = Math.floor(random() * 24);
    const py = 25 + Math.floor(random() * 23);
    box(ctx, i % 2 ? accent : PALE_GOLD, px, py, 2, 2);
  }
}

function goldStomp(ctx, accent) {
  // Segmented ground shockwave keeps the transparent gaps intact.
  stroke(ctx, PALE_GOLD, 14, 88, 28, 85, 2);
  stroke(ctx, PALE_GOLD, 42, 86, 57, 88, 2);
  stroke(ctx, WHITE, 21, 83, 27, 80, 2);
  stroke(ctx, accent, 9, 91, 20, 89, 2);
  stroke(ctx, accent, 52, 90, 65, 91, 2);
  box(ctx, WHITE, 29, 82, 3, 3);
  box(ctx, PALE_GOLD, 13, 84, 2, 3);
  box(ctx, PALE_GOLD, 56, 83, 2, 3);
}

function drawGold(ctx, { anim, frame, colors, accent }) {
  const f = frameIndex(frame);
  const attacking = anim === 'attack';
  const bob = attacking ? [0, -1, 1, 0][f] : [0, -1, 0, 1][f];
  const wingLift = attacking ? [-2, -1, 2, 0][f] : [0, -1, 0, 1][f];
  const tailSway = attacking ? [-1, 0, 2, 1][f] : [0, 1, 0, -1][f];
  const pose = attacking ? ['raised', 'strike', 'stomp', 'rest'][f] : 'rest';
  const farPose = attacking ? ['raised', 'raised', 'stomp', 'rest'][f] : 'rest';
  const pulse = attacking ? f === 2 : f === 1 || f === 2;

  goldTail(ctx, colors, 0, bob, tailSway);
  goldWing(ctx, colors, 0, bob, wingLift);
  goldArm(ctx, colors, 5, bob - 1, farPose, false);
  goldLegs(ctx, colors, 0, bob, attacking && f === 2 ? -1 : 0);
  goldTorso(ctx, colors, accent, 0, bob, pulse);
  goldHead(ctx, colors, accent, 0, bob, pulse);
  goldArm(ctx, colors, 0, bob, pose, true);

  if (attacking) {
    goldSpear(ctx, accent, f);
    if (f === 2) goldStomp(ctx, accent);
  } else if (pulse) {
    star(ctx, 57, 43 + bob, accent, 2);
  }
}

export const ART_PART = {
  black: drawBlack,
  gold: drawGold,
};
