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
  rng
} from './boss-kit.js';

export const PALETTES = {
  frost: {
    colors: ['#172B48', '#30587B', '#568DB0', '#9CCDDC'],
    accent: '#8CEBFF'
  },
  bone: {
    colors: ['#2A2620', '#6E6656', '#BDB39A', '#EAE2CA'],
    accent: '#68EF87'
  }
};

const WHITE = '#F4FFFF';
const BONE_WHITE = '#E4E5D2';

function shifted(points, dx = 0, dy = 0) {
  return points.map(([x, y]) => [x + dx, y + dy]);
}

function poly(ctx, fill, points, dx = 0, dy = 0) {
  outlined(ctx, fill, shifted(points, dx, dy));
}

function facet(ctx, color, points, dx = 0, dy = 0) {
  polygon(ctx, color, shifted(points, dx, dy));
}

function bar(ctx, color, x, y, w, h, dx = 0, dy = 0) {
  rect(ctx, color, x + dx, y + dy, w, h);
}

function stroke(ctx, color, x1, y1, x2, y2, width = 1, dx = 0, dy = 0) {
  line(ctx, color, x1 + dx, y1 + dy, x2 + dx, y2 + dy, width);
}

function frostWing(ctx, colors, dx, dy, sway, rear = false) {
  const [dark, mid, light, pale] = colors;

  if (rear) {
    poly(ctx, dark, [
      [55, 49], [53, 30], [58, 8], [64, 3],
      [64, 20], [76, 10], [74, 25], [88, 19],
      [83, 34], [92, 33], [79, 50], [66, 55]
    ], dx, dy + sway);

    facet(ctx, mid, [
      [58, 42], [58, 28], [61, 12], [62, 25],
      [72, 15], [69, 30], [82, 23], [77, 38],
      [85, 36], [75, 46], [65, 50]
    ], dx, dy + sway);

    stroke(ctx, light, 60, 45, 61, 14, 2, dx, dy + sway);
    stroke(ctx, light, 61, 32, 72, 16, 1, dx, dy + sway);
    stroke(ctx, light, 64, 39, 81, 25, 1, dx, dy + sway);
    bar(ctx, pale, 60, 12, 2, 6, dx, dy + sway);
    return;
  }

  poly(ctx, dark, [
    [49, 55], [42, 43], [42, 25], [48, 5],
    [52, 1], [53, 19], [65, 7], [65, 22],
    [80, 12], [77, 28], [91, 25], [84, 40],
    [92, 43], [79, 54], [65, 58]
  ], dx, dy + sway);

  facet(ctx, mid, [
    [47, 45], [46, 27], [50, 10], [51, 27],
    [62, 13], [61, 29], [76, 18], [72, 35],
    [85, 30], [79, 42], [86, 44], [76, 51],
    [63, 54]
  ], dx, dy + sway);

  facet(ctx, light, [
    [49, 40], [49, 18], [52, 30], [61, 18],
    [59, 36], [72, 24], [68, 42], [78, 35],
    [73, 47], [61, 50]
  ], dx, dy + sway);

  facet(ctx, mid, [
    [52, 34], [58, 41], [53, 47], [48, 44]
  ], dx, dy + sway);

  stroke(ctx, dark, 49, 49, 50, 11, 2, dx, dy + sway);
  stroke(ctx, dark, 50, 38, 62, 14, 2, dx, dy + sway);
  stroke(ctx, dark, 52, 44, 75, 19, 2, dx, dy + sway);
  stroke(ctx, dark, 57, 49, 84, 31, 2, dx, dy + sway);

  stroke(ctx, pale, 49, 26, 50, 12, 1, dx, dy + sway);
  stroke(ctx, pale, 53, 34, 61, 17, 1, dx, dy + sway);
  stroke(ctx, pale, 62, 37, 73, 23, 1, dx, dy + sway);
  bar(ctx, pale, 49, 7, 2, 4, dx, dy + sway);
}

function frostTail(ctx, colors, dy, sway) {
  const [dark, mid, light, pale] = colors;

  poly(ctx, dark, [
    [69, 57], [80, 58], [86, 65], [91, 67 + sway],
    [95, 63 + sway], [93, 73 + sway], [87, 77 + sway],
    [79, 72], [69, 72]
  ], 0, dy);

  facet(ctx, mid, [
    [72, 60], [79, 61], [85, 68], [91, 70 + sway],
    [87, 73 + sway], [78, 68], [72, 68]
  ], 0, dy);

  facet(ctx, light, [
    [84, 66], [90, 63 + sway], [89, 68 + sway],
    [95, 64 + sway], [92, 72 + sway], [87, 74 + sway]
  ], 0, dy);

  stroke(ctx, pale, 86, 67, 90, 65 + sway, 1, 0, dy);
  bar(ctx, light, 76, 62, 3, 2, 0, dy);
}

function frostLeg(ctx, colors, x, y, front = false) {
  const [dark, mid, light, pale] = colors;
  const w = front ? 13 : 15;

  poly(ctx, dark, [
    [x + 2, y], [x + w - 2, y - 1],
    [x + w, y + 9], [x + w - 4, y + 15],
    [x + w - 2, y + 21], [x + w + 1, y + 23],
    [x + w, y + 26], [x - 3, y + 26],
    [x - 5, y + 23], [x - 1, y + 19],
    [x - 1, y + 10]
  ]);

  facet(ctx, mid, [
    [x + 2, y + 2], [x + w - 3, y + 1],
    [x + w - 2, y + 9], [x + w - 6, y + 15],
    [x + w - 4, y + 21], [x - 1, y + 22],
    [x + 2, y + 17], [x + 1, y + 10]
  ]);

  facet(ctx, light, [
    [x + 3, y + 3], [x + 8, y + 2],
    [x + 7, y + 10], [x + 3, y + 14]
  ]);

  bar(ctx, pale, x - 3, y + 23, 3, 2);
  bar(ctx, pale, x + 2, y + 24, 3, 2);
  bar(ctx, pale, x + 7, y + 24, 3, 2);
  bar(ctx, dark, x + 3, y + 12, 5, 2);
}

function frostHead(ctx, colors, accent, dx, dy, open) {
  const [dark, mid, light, pale] = colors;

  poly(ctx, dark, [
    [36, 49], [30, 43], [27, 35], [29, 27],
    [35, 22], [43, 23], [46, 29], [44, 39],
    [50, 48], [47, 58], [39, 59]
  ], dx, dy);

  facet(ctx, mid, [
    [36, 47], [32, 41], [31, 33], [35, 27],
    [41, 26], [42, 37], [47, 48], [44, 53], [39, 53]
  ], dx, dy);

  poly(ctx, light, [
    [32, 30], [28, 22], [29, 14], [35, 21],
    [37, 26]
  ], dx, dy);

  poly(ctx, mid, [
    [38, 27], [37, 17], [41, 10], [43, 20],
    [46, 16], [46, 29]
  ], dx, dy);

  facet(ctx, pale, [
    [29, 16], [33, 23], [32, 26], [30, 22]
  ], dx, dy);

  facet(ctx, light, [
    [40, 19], [41, 14], [42, 24], [40, 25]
  ], dx, dy);

  poly(ctx, mid, [
    [34, 31], [26, 30], [21, 33], [12, 34],
    [8, 39], [10, 45], [17, 47], [28, 45],
    [34, 42], [38, 37]
  ], dx, dy);

  facet(ctx, light, [
    [31, 32], [25, 32], [20, 35], [13, 36],
    [10, 39], [19, 39], [24, 37], [31, 38],
    [35, 35]
  ], dx, dy);

  facet(ctx, pale, [
    [13, 36], [20, 35], [23, 33], [29, 33],
    [26, 35], [17, 38], [11, 39]
  ], dx, dy);

  if (open) {
    poly(ctx, dark, [
      [11, 44], [19, 44], [27, 42], [34, 41],
      [32, 47], [24, 51], [14, 52], [9, 49]
    ], dx, dy);
    facet(ctx, accent, [
      [14, 46], [22, 46], [28, 44], [25, 48],
      [16, 49]
    ], dx, dy);
    bar(ctx, WHITE, 15, 45, 2, 2, dx, dy);
    bar(ctx, WHITE, 23, 44, 2, 2, dx, dy);
    bar(ctx, pale, 12, 50, 7, 2, dx, dy);
  } else {
    stroke(ctx, dark, 11, 44, 21, 45, 1, dx, dy);
    stroke(ctx, dark, 21, 45, 29, 42, 1, dx, dy);
    bar(ctx, pale, 15, 45, 2, 1, dx, dy);
  }

  bar(ctx, dark, 12, 39, 2, 2, dx, dy);
  bar(ctx, dark, 25, 34, 7, 4, dx, dy);
  bar(ctx, accent, 26, 35, 4, 2, dx, dy);
  bar(ctx, WHITE, 27, 35, 1, 1, dx, dy);

  facet(ctx, pale, [
    [34, 42], [38, 39], [37, 46], [34, 48]
  ], dx, dy);
  facet(ctx, light, [
    [38, 48], [42, 44], [42, 51], [39, 53]
  ], dx, dy);
}

function frostBreath(ctx, colors, accent, frame) {
  const [, mid, light, pale] = colors;

  if (frame === 1) {
    facet(ctx, mid, [[8, 43], [0, 39], [0, 52], [9, 48]]);
    facet(ctx, accent, [[8, 44], [0, 42], [0, 49], [8, 47]]);
    bar(ctx, WHITE, 0, 45, 6, 2);
    sparkle(ctx, 3, 36, pale, 2);
  }

  if (frame === 2) {
    facet(ctx, mid, [
      [11, 42], [4, 37], [0, 31], [0, 58], [5, 53], [11, 48]
    ]);
    facet(ctx, light, [
      [9, 43], [2, 39], [0, 36], [0, 54], [4, 51], [10, 47]
    ]);
    facet(ctx, accent, [
      [9, 44], [1, 41], [0, 42], [0, 50], [9, 47]
    ]);
    facet(ctx, WHITE, [[8, 45], [0, 44], [0, 47], [8, 46]]);

    poly(ctx, light, [[1, 88], [4, 72], [8, 64], [9, 87]]);
    poly(ctx, pale, [[7, 88], [12, 70], [16, 64], [17, 88]]);
    poly(ctx, light, [[16, 89], [20, 77], [24, 72], [24, 89]]);
    stroke(ctx, WHITE, 12, 84, 15, 71, 1);
    sparkle(ctx, 4, 28, WHITE, 2);
    sparkle(ctx, 17, 57, accent, 2);
  }

  if (frame === 3) {
    sparkle(ctx, 4, 39, accent, 2);
    sparkle(ctx, 12, 55, pale, 2);
    bar(ctx, light, 1, 49, 3, 2);
  }
}

function drawFrost(ctx, { anim, frame, colors, accent }) {
  const f = ((frame % 4) + 4) % 4;
  const attacking = anim === 'attack';
  const bob = attacking ? [1, 0, 1, 0][f] : [0, -1, -2, -1][f];
  const headX = attacking ? [4, -1, -2, 2][f] : [0, 0, 1, 0][f];
  const headY = attacking ? [1, 0, 1, 0][f] : [0, -1, -1, 0][f];
  const wingSway = attacking ? [2, 0, -1, 1][f] : [1, 0, -1, 0][f];
  const tailSway = attacking ? [-2, 1, 2, 0][f] : [0, 1, 0, -1][f];
  const [dark, mid, light, pale] = colors;

  frostWing(ctx, colors, 0, bob, -wingSway, true);
  frostTail(ctx, colors, bob, tailSway);
  frostLeg(ctx, colors, 66, 62 + bob);
  frostLeg(ctx, colors, 43, 63 + bob, true);

  poly(ctx, dark, [
    [34, 51], [40, 42], [50, 39], [65, 41],
    [76, 48], [79, 59], [75, 70], [65, 76],
    [49, 75], [38, 69], [32, 61]
  ], 0, bob);

  facet(ctx, mid, [
    [36, 52], [42, 45], [51, 42], [64, 44],
    [73, 50], [76, 59], [72, 67], [63, 71],
    [50, 71], [40, 66], [35, 60]
  ], 0, bob);

  facet(ctx, light, [
    [41, 49], [49, 44], [59, 45], [66, 49],
    [65, 56], [58, 60], [46, 58], [39, 55]
  ], 0, bob);

  facet(ctx, dark, [
    [39, 61], [49, 64], [60, 64], [70, 60],
    [68, 69], [60, 72], [48, 70], [41, 67]
  ], 0, bob);

  facet(ctx, pale, [[47, 46], [53, 44], [50, 49], [45, 51]], 0, bob);
  facet(ctx, pale, [[57, 46], [63, 48], [59, 52], [54, 51]], 0, bob);
  facet(ctx, light, [[65, 53], [71, 51], [69, 57], [64, 59]], 0, bob);

  for (let i = 0; i < 4; i++) {
    const x = 46 + i * 6;
    bar(ctx, dark, x, 57 + (i % 2), 3, 2, 0, bob);
    bar(ctx, light, x + 1, 59 + (i % 2), 3, 1, 0, bob);
  }

  frostWing(ctx, colors, 0, bob, wingSway);
  frostLeg(ctx, colors, 58, 64 + bob);
  frostLeg(ctx, colors, 35, 64 + bob, true);

  poly(ctx, mid, [
    [37, 48], [43, 46], [48, 52], [47, 61],
    [42, 66], [35, 63], [31, 57]
  ], 0, bob);
  facet(ctx, light, [
    [37, 49], [42, 48], [45, 53], [43, 59], [37, 58]
  ], 0, bob);
  facet(ctx, pale, [[38, 50], [42, 49], [41, 53], [37, 54]], 0, bob);

  frostHead(ctx, colors, accent, headX, bob + headY, attacking && (f === 1 || f === 2));

  if (attacking) {
    frostBreath(ctx, colors, accent, f);
  } else {
    const random = rng(311 + f);
    const x = 15 + Math.floor(random() * 20);
    const y = 19 + Math.floor(random() * 10);
    if (f === 1 || f === 3) sparkle(ctx, x, y, accent, 2);
    if (f === 2) sparkle(ctx, 78, 19 + wingSway, WHITE, 1);
  }
}

// Ash Golem: an open skeleton. Bones are drawn as separate pieces with real
// gaps between them so the background shows through the ribs, wing and tail.
const BONE_GLOW = 'rgba(104, 239, 135, 0.28)';
const MEMBRANE = 'rgba(52, 60, 50, 0.62)';

function boneSeg(ctx, colors, x1, y1, x2, y2, w = 2, dx = 0, dy = 0, far = false) {
  const [, mid, light, pale] = colors;
  stroke(ctx, OUTLINE, x1, y1, x2, y2, w + 2, dx, dy);
  stroke(ctx, far ? mid : light, x1, y1, x2, y2, w, dx, dy);
  if (w >= 2) stroke(ctx, far ? light : pale, x1, y1 - 1, x2, y2 - 1, 1, dx, dy);
}

function knob(ctx, colors, x, y, r = 2, dx = 0, dy = 0, far = false) {
  const [, mid, light, pale] = colors;
  ellipse(ctx, OUTLINE, x + dx, y + dy, r + 1, r + 1);
  ellipse(ctx, far ? mid : light, x + dx, y + dy, r, r);
  bar(ctx, far ? light : pale, x - 1, y - r + 1, 2, 1, dx, dy);
}

function claw(ctx, colors, x, y, dir, dx = 0, dy = 0) {
  const [dark, , , pale] = colors;
  poly(ctx, pale, [[x, y], [x + dir * 4, y + 1], [x + dir * 1, y + 3]], dx, dy);
  bar(ctx, dark, x + (dir > 0 ? 0 : -1), y + 2, 1, 1, dx, dy);
}

function boneTail(ctx, colors, dy, sway) {
  // A chain of shrinking vertebrae with a thin cord between them.
  const pts = [[71, 62], [76, 64], [81, 65], [85, 64], [89, 65], [92, 67]];
  const sw = (i) => (i > 2 ? sway * (i - 2) * 0.5 : 0);
  for (let i = 0; i < pts.length - 1; i++) {
    stroke(ctx, OUTLINE, pts[i][0], pts[i][1] + sw(i), pts[i + 1][0], pts[i + 1][1] + sw(i + 1), 1, 0, dy);
  }
  pts.forEach(([x, y], i) => {
    const r = i < 2 ? 2 : 1;
    knob(ctx, colors, x, Math.round(y + sw(i)), r, 0, dy);
    // little dorsal spur on each vertebra
    bar(ctx, colors[3], x, Math.round(y + sw(i)) - r - 2, 1, 2, 0, dy);
  });
  const ty = Math.round(67 + sw(5));
  poly(ctx, colors[2], [[93, ty - 1], [96, ty - 4], [95, ty + 2]], 0, dy);
}

function boneWing(ctx, colors, dy, sway) {
  const [dark] = colors;
  const o = dy + sway;
  const wrist = [65, 15];
  const tips = [[76, 4], [88, 12], [93, 26], [86, 39]];

  // Torn membrane: only ragged shreds still hang between the finger bones.
  ctx.fillStyle = MEMBRANE;
  polygon(ctx, MEMBRANE, shifted([[65, 15], [76, 4], [80, 13], [77, 15], [79, 21], [73, 20]], 0, o));
  polygon(ctx, MEMBRANE, shifted([[65, 15], [88, 12], [86, 20], [82, 19], [83, 26], [77, 23], [74, 28]], 0, o));
  polygon(ctx, MEMBRANE, shifted([[66, 17], [93, 26], [88, 30], [89, 35], [83, 32], [80, 38], [72, 30]], 0, o));

  // Arm: shoulder to elbow to wrist, then four long finger bones.
  boneSeg(ctx, colors, 59, 44, 58, 29, 3, 0, o, true);
  knob(ctx, colors, 58, 29, 2, 0, o, true);
  boneSeg(ctx, colors, 58, 29, wrist[0], wrist[1], 2, 0, o, true);
  for (const [x, y] of tips) boneSeg(ctx, colors, wrist[0], wrist[1], x, y, 1, 0, o, true);
  knob(ctx, colors, wrist[0], wrist[1], 2, 0, o, true);
  for (const [x, y] of tips) bar(ctx, dark, x, y, 1, 1, 0, o);
  bar(ctx, colors[3], 64, 8, 1, 4, 0, o); // wrist hook
}

function boneHindLeg(ctx, colors, dy) {
  boneSeg(ctx, colors, 70, 54, 77, 67, 3, 0, dy);
  knob(ctx, colors, 77, 67, 3, 0, dy);
  boneSeg(ctx, colors, 77, 67, 71, 79, 2, 0, dy);
  knob(ctx, colors, 71, 80, 2, 0, dy);
  boneSeg(ctx, colors, 71, 80, 74, 86, 2, 0, dy);
  knob(ctx, colors, 74, 87, 2, 0, dy);
  claw(ctx, colors, 72, 87, -1, 0, dy);
  claw(ctx, colors, 75, 88, -1, 0, dy);
  claw(ctx, colors, 77, 87, 1, 0, dy);
}

function boneArm(ctx, colors, x, y, raised, near = false) {
  const far = !near;
  if (raised) {
    boneSeg(ctx, colors, x + 8, y + 6, x + 1, y - 2, 3, 0, 0, far);
    knob(ctx, colors, x + 1, y - 2, 2, 0, 0, far);
    boneSeg(ctx, colors, x + 1, y - 2, x + 3, y - 11, 2, 0, 0, far);
    knob(ctx, colors, x + 3, y - 11, 2, 0, 0, far);
    // splayed talons reaching up
    boneSeg(ctx, colors, x + 3, y - 11, x - 3, y - 15, 1, 0, 0, far);
    boneSeg(ctx, colors, x + 3, y - 11, x + 2, y - 18, 1, 0, 0, far);
    boneSeg(ctx, colors, x + 3, y - 11, x + 8, y - 16, 1, 0, 0, far);
    bar(ctx, colors[3], x - 4, y - 16, 2, 1);
    bar(ctx, colors[3], x + 2, y - 19, 1, 2);
    bar(ctx, colors[3], x + 8, y - 17, 2, 1);
    return;
  }
  // shoulder at (x+7, y), elbow, wrist, then claws planted on the floor
  boneSeg(ctx, colors, x + 7, y, x + 2, y + 11, 3, 0, 0, far);
  knob(ctx, colors, x + 2, y + 11, 2, 0, 0, far);
  boneSeg(ctx, colors, x + 2, y + 11, x + 5, y + 21, 2, 0, 0, far);
  knob(ctx, colors, x + 5, y + 22, 2, 0, 0, far);
  claw(ctx, colors, x + 3, y + 23, -1);
  claw(ctx, colors, x + 6, y + 24, -1);
  claw(ctx, colors, x + 8, y + 23, 1);
}
function boneSkull(ctx, colors, accent, dx, dy, jawOpen) {
  const [dark, mid, light, pale] = colors;

  poly(ctx, dark, [
    [34, 48], [30, 40], [30, 30], [35, 23],
    [43, 23], [46, 29], [45, 40], [49, 48],
    [46, 56], [38, 57]
  ], dx, dy);

  facet(ctx, mid, [
    [35, 47], [33, 39], [33, 31], [37, 26],
    [42, 26], [43, 39], [47, 48], [43, 52], [38, 51]
  ], dx, dy);

  poly(ctx, light, [
    [31, 30], [25, 25], [23, 17], [26, 11],
    [28, 19], [34, 22], [37, 28]
  ], dx, dy);

  poly(ctx, mid, [
    [38, 26], [38, 18], [42, 10], [45, 7],
    [44, 17], [47, 22], [45, 29]
  ], dx, dy);

  stroke(ctx, pale, 25, 16, 27, 22, 2, dx, dy);
  stroke(ctx, pale, 41, 19, 43, 12, 2, dx, dy);

  poly(ctx, mid, [
    [35, 29], [28, 28], [22, 31], [15, 32],
    [10, 36], [11, 43], [17, 46], [28, 45],
    [35, 42], [39, 36]
  ], dx, dy);

  facet(ctx, light, [
    [32, 30], [27, 30], [22, 33], [16, 34],
    [12, 37], [15, 39], [22, 38], [25, 40],
    [32, 39], [36, 35]
  ], dx, dy);

  facet(ctx, pale, [
    [17, 34], [22, 33], [25, 31], [29, 31],
    [27, 34], [20, 36], [14, 37]
  ], dx, dy);

  facet(ctx, dark, [
    [24, 33], [31, 32], [34, 34], [32, 39],
    [26, 39], [23, 37]
  ], dx, dy);
  bar(ctx, accent, 26, 35, 5, 2, dx, dy);
  bar(ctx, BONE_WHITE, 27, 35, 1, 1, dx, dy);
  bar(ctx, dark, 13, 38, 3, 3, dx, dy);

  if (jawOpen) {
    poly(ctx, dark, [
      [12, 43], [20, 44], [29, 42], [34, 41],
      [33, 47], [25, 52], [15, 52], [10, 49]
    ], dx, dy);
    facet(ctx, mid, [
      [13, 49], [21, 49], [29, 46], [31, 46],
      [25, 50], [15, 51]
    ], dx, dy);
    bar(ctx, pale, 15, 44, 2, 3, dx, dy);
    bar(ctx, pale, 21, 44, 2, 3, dx, dy);
    bar(ctx, pale, 27, 43, 2, 3, dx, dy);
  } else {
    poly(ctx, mid, [
      [11, 42], [20, 43], [30, 41], [34, 40],
      [32, 46], [24, 48], [15, 47], [11, 45]
    ], dx, dy);
    stroke(ctx, dark, 13, 43, 29, 43, 1, dx, dy);
    bar(ctx, pale, 16, 43, 2, 3, dx, dy);
    bar(ctx, pale, 22, 43, 2, 3, dx, dy);
    bar(ctx, pale, 28, 42, 2, 3, dx, dy);
  }

  bar(ctx, dark, 35, 40, 3, 4, dx, dy);
  bar(ctx, pale, 36, 43, 2, 3, dx, dy);
  bar(ctx, light, 39, 47, 3, 3, dx, dy);
}

function boneScan(ctx, accent, frame, eyeX, eyeY) {
  if (frame === 1) {
    stroke(ctx, '#285C3A', 0, eyeY + 3, eyeX, eyeY, 3);
    stroke(ctx, accent, 0, eyeY + 3, eyeX, eyeY, 1);
    sparkle(ctx, 5, eyeY + 3, accent, 1);
  }

  if (frame === 2) {
    stroke(ctx, '#285C3A', 0, eyeY + 5, eyeX, eyeY, 5);
    stroke(ctx, accent, 0, eyeY + 5, eyeX, eyeY, 3);
    stroke(ctx, '#D4FFDC', 0, eyeY + 5, eyeX, eyeY, 1);
    sparkle(ctx, 2, eyeY + 5, WHITE, 2);
    bar(ctx, accent, 0, eyeY - 1, 2, 3);
    bar(ctx, accent, 0, eyeY + 9, 2, 3);
  }

  if (frame === 3) {
    bar(ctx, accent, 2, eyeY + 4, 4, 1);
    sparkle(ctx, 8, eyeY + 3, accent, 1);
  }
}

function boneCore(ctx, colors, accent, dy, pulse) {
  // Floating soul core: drawn before the ribs so the bones cage it.
  ellipse(ctx, BONE_GLOW, 58, 55 + dy, pulse ? 12 : 10, pulse ? 11 : 9);
  ellipse(ctx, BONE_GLOW, 58, 55 + dy, pulse ? 8 : 6, pulse ? 7 : 6);
  poly(ctx, '#123322', [
    [58, 47], [63, 51], [64, 58], [58, 64], [52, 58], [53, 51]
  ], 0, dy);
  facet(ctx, accent, [[58, 48], [62, 52], [63, 58], [58, 62], [53, 58], [54, 52]], 0, dy);
  if (pulse) {
    facet(ctx, '#C6FFD2', [[58, 51], [61, 54], [61, 58], [58, 60], [55, 58], [55, 54]], 0, dy);
    bar(ctx, WHITE, 57, 52, 2, 2, 0, dy);
  } else {
    bar(ctx, '#C6FFD2', 57, 53, 2, 3, 0, dy);
  }
}

function boneCage(ctx, colors, dy) {
  // Spine arching from the neck to the hips, with dorsal spines.
  const spine = [[45, 46], [51, 42], [58, 40], [65, 42], [71, 49]];
  for (let i = 0; i < spine.length - 1; i++) {
    boneSeg(ctx, colors, spine[i][0], spine[i][1], spine[i + 1][0], spine[i + 1][1], 3, 0, dy);
  }
  spine.forEach(([x, y], i) => {
    if (i === 0) return;
    poly(ctx, colors[2], [[x - 1, y - 2], [x + 1, y - 7 + (i > 2 ? 1 : 0)], [x + 2, y - 2]], 0, dy);
  });

  // Ribs curve down and forward to a sternum, leaving open gaps.
  const ribs = [
    [[49, 44], [44, 53], [46, 62], [51, 66]],
    [[56, 41], [51, 50], [51, 61], [55, 67]],
    [[63, 41], [64, 50], [65, 59], [64, 65]],
    [[69, 46], [70, 53], [70, 58]]
  ];
  for (const rib of ribs) {
    for (let i = 0; i < rib.length - 1; i++) {
      stroke(ctx, OUTLINE, rib[i][0], rib[i][1], rib[i + 1][0], rib[i + 1][1], 3, 0, dy);
    }
  }
  for (const rib of ribs) {
    for (let i = 0; i < rib.length - 1; i++) {
      stroke(ctx, colors[2], rib[i][0], rib[i][1], rib[i + 1][0], rib[i + 1][1], 2, 0, dy);
    }
    bar(ctx, colors[3], rib[0][0] - 2, rib[0][1] + 2, 1, 4, 0, dy);
  }
  // sternum bar
  boneSeg(ctx, colors, 51, 66, 55, 67, 2, 0, dy);
  boneSeg(ctx, colors, 61, 67, 64, 65, 2, 0, dy);

  // Pelvis blade at the hip.
  poly(ctx, colors[2], [[67, 48], [74, 46], [76, 52], [72, 56], [67, 54]], 0, dy);
  bar(ctx, colors[3], 70, 48, 3, 1, 0, dy);
  bar(ctx, OUTLINE, 71, 51, 2, 2, 0, dy);
}

function boneNeck(ctx, colors, accent, dy) {
  // Shoulder blade anchoring the front arms, plus neck vertebrae.
  poly(ctx, colors[2], [[41, 52], [48, 47], [52, 51], [49, 60], [43, 61]], 0, dy);
  facet(ctx, colors[3], [[43, 52], [48, 49], [49, 51], [44, 55]], 0, dy);
  bar(ctx, OUTLINE, 45, 56, 3, 2, 0, dy);
  bar(ctx, accent, 46, 56, 1, 1, 0, dy);
  knob(ctx, colors, 45, 46, 2, 0, dy);
}

function drawBone(ctx, { anim, frame, colors, accent }) {
  const f = ((frame % 4) + 4) % 4;
  const attacking = anim === 'attack';
  const bob = attacking ? [0, -1, 1, 0][f] : [0, -1, 0, 1][f];
  const headX = attacking ? [3, 1, -1, 1][f] : [0, 1, 0, -1][f];
  const headY = attacking ? [-2, -1, 1, 0][f] : [0, 0, -1, 0][f];
  const sway = attacking ? [1, -1, 1, 0][f] : [0, -1, 0, 1][f];
  const raised = attacking && (f === 0 || f === 1);

  boneTail(ctx, colors, bob, sway);
  boneWing(ctx, colors, bob, sway);

  if (raised) boneArm(ctx, colors, 36, 55 + bob, true);
  else boneArm(ctx, colors, 44, 61 + bob, false);

  boneCore(ctx, colors, accent, bob, f === 1 || f === 2);
  boneCage(ctx, colors, bob);
  boneHindLeg(ctx, colors, bob);
  boneNeck(ctx, colors, accent, bob);

  const skull = ['#4A4436', colors[2], colors[3], BONE_WHITE];
  boneSkull(ctx, skull, accent, headX, bob + headY, attacking && f === 2);

  if (raised) boneArm(ctx, colors, 42, 57 + bob, true, true);
  else boneArm(ctx, colors, 35, 62 + bob, false, true);

  if (attacking) {
    boneScan(ctx, accent, f, 27 + headX, 36 + bob + headY);
    if (f === 2) {
      bar(ctx, colors[3], 26, 89, 4, 2);
      bar(ctx, colors[2], 42, 90, 4, 2);
      bar(ctx, colors[1], 21, 87, 3, 2);
      bar(ctx, colors[1], 47, 88, 3, 2);
    }
  } else if (f === 1 || f === 3) {
    const random = rng(727 + f);
    const x = 52 + Math.floor(random() * 12);
    const y = 48 + Math.floor(random() * 14) + bob;
    sparkle(ctx, x, y, accent, 1);
  }
}

export const ART_PART = {
  frost: drawFrost,
  bone: drawBone
};
