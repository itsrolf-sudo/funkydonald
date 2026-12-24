// Fictional staff in the two civic districts. Use the same articulated
// portrait patches and millimetre scale as the receptions. The table controls
// the underlying skull and features before fitting each person's proportions.
import { head } from "./crowdHead.js";

const { cos, sin, abs, PI } = Math;
const turn = 2 * PI;
const white = 0xffffff;
const casts = {
  // base, jaw width offset, eye spacing, width, upper lid, cant, brow,
  // nose width multiplier, mouth curvature, hairline, crown thickness
  delegate: ["official", 0.044, 47, 26, 11, -1.7, -4, 1.16, -1, 109, 14],
  member: ["gown", -0.042, 50, 28, 13, 2.2, 8, 0.94, 7, 81, 23],
  security: ["suit", 0.094, 51, 26, 10, 1.3, 12, 1.12, 0, 79, 6],
  trader: ["suit", -0.018, 48, 27, 12, 1.4, 10, 0.96, 3, 97, 16],
  broker: ["press", -0.107, 49, 28, 14, 3.2, 12, 0.85, 5, 88, 19],
};
const levels = [
  [-161, -153, -139, -116, -95, -76, -55, -35, -17, 0, 16, 31, 62, 111],
  [-155, -106, -39, 7, 111],
  [-157, -105, 0, 111],
];

export function civicHead(b, role, lod) {
  const [
    base,
    jaw,
    eyeX,
    eyeWidth,
    lid,
    tilt,
    brow,
    nose,
    smile,
    hairline,
    mass,
  ] = casts[role];
  const senior = role === "delegate",
    officer = role === "security";
  const far = lod === 2;
  head(b, base, lod, 0, {
    jaw,
    eyeX,
    eyeWidth,
    lid,
    tilt,
    brow,
    nose,
    smile,
    hairline,
    mass,
    rows: lod === 0 && (role === "member" || role === "broker")
      ? [-161, -156, -147, -134, -116, -95, -76, -55, -35, -17, 0, 16, 31, 62, 111]
      : levels[lod],
    sides: [20, 8, 5][lod],
    eye: fittedEye,
    ear: auricle,
    blendSkin,
    parting(t) {
      const part = Math.exp(-15 * (1 - cos(t - (senior ? -0.52 : 0.55))));
      const notch = Math.exp(-6 * (1 - cos(t + 0.29)));
      if (officer) return 0;
      return (senior ? -6 : 6) * sin(t) + (senior ? 4 : 8) * part -
        (role === "member" ? 14 : 6) * notch + 2 * sin(7 * t);
    },
    nasalProfile: [
      [-57, 17, 129, 0],
      [-53, 27, 149, 6],
      [-47, 31, 159, 11],
      [-39, 32, 166, 7],
      [-31, 28, 164, 1.2],
      [-11, 24, 151, 0],
      [10, 22, 139, 0],
      [27, 22, 132, 0],
    ],
    contour(x, y) {
      // Zygomatic arch, infraorbital pad, nasolabial fold and chin plane.
      if (y > 40 || x > 111) return 0;
      const pad = Math.exp(-(((x - eyeX) / 26) ** 2 + ((y + 16) / 10) ** 2));
      const cheek = Math.exp(-(((x - 66) / 29) ** 2 + ((y + 44) / 27) ** 2));
      const crease = Math.exp(-(((x - 32 + (y + 52) * 0.46) / 10) ** 2 + ((y + 72) / 31) ** 2));
      const chin = Math.exp(-((x / 42) ** 2 + ((y + 138) / 19) ** 2));
      return (senior ? 5 : 2.7) * pad + (officer ? 3 : 5) * cheek -
        (senior ? 5.6 : 2.3) * crease + (officer ? 4 : senior ? 2 : -3) * chin;
    },
    tint(x, y, z) {
      // Contact colour in the eye trough, around the nose and under the
      // cap visor. These pigments stay with the skin as the head turns.
      if (z < 15) return 1;
      const hollow = (abs(x) - eyeX) * 0.033;
      const socket = Math.exp(-hollow * hollow - (y + 18) ** 2 / 115);
      const crease = (abs(x) - 32 + (y + 52) * 0.46) * 0.063;
      const jowl = Math.exp(-crease * crease - (y + 76) ** 2 / 830);
      const shade = officer ? 0.33 * Math.exp(-((y - 52) ** 2) / 2800) : 0;
      return (
        1 -
        (senior ? 0.31 : 0.14) * socket -
        (senior ? 0.26 : 0.12) * jowl -
        shade
      );
    },
    style(mesh) {
      if (officer) return uniformCap(mesh, far);
      coiffure(mesh, role, far);
      if (far) return;
      if (senior || role === "broker") glasses(mesh, senior);
      if (role === "trader") beard(mesh);
      if (senior && mesh.near) expressionLines(mesh);
    },
  });
}

// Blend the seam of the nose and orbital patches towards the local
// cheek plane once at mesh build. No extra material or per-frame work.
function blendSkin(geometry, face) {
  const { position: p, normal: n } = geometry.attributes;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const distance = p.getZ(i) - face(x, y);
    if (distance > 7) continue;
    const nx = face(x - 5, y) - face(x + 5, y);
    const ny = face(x, y - 5) - face(x, y + 5);
    const t = Math.max(0, distance / 7);
    const k = (1 - t) / Math.hypot(nx, ny, 10);
    const a = n.getX(i) * t + nx * k;
    const b = n.getY(i) * t + ny * k;
    const c = n.getZ(i) * t + 10 * k;
    const length = Math.hypot(a, b, c) || 1;
    n.setXYZ(i, a / length, b / length, c / length);
  }
}

// Curl the outer helix around the scapha and antihelix into the concha.
// The first ring returns behind the skull instead of leaving a free edge.
function auricle(surface, s) {
  const section = [[0.82, -10, 0.51], [1, 0, 0.88], [0.84, 8, 1], [0.59, 1, 0.37], [0.31, 6, 0.78], [0, -2, 0.19]];
  surface(1, 0xffe2d0, 7, 5, (u, v, i, j) => {
    const [r, z, shade] = section[j], a = u * turn;
    const y = r * sin(a);
    const x = r * (19 + 4 * y) * cos(a) + 7 * y - 5 * v;
    return [s * (132 + 0.76 * x + z * 0.65), -16 + 37 * y - 5 * v,
      2 - 0.65 * x + 0.76 * z - 4 * y, shade, shade * (0.85 + 0.14 * r), shade * 0.96];
  }, true, s < 0, true);
}

// Sclera, iris and lid margins share one convex corneal surface. The
// moving pigments stay behind the lashes during blinks and changes of gaze.
function fittedEye(surface, face, s, soft) {
  const { eyeWidth: w, eyeX, lid, tilt } = this;
  const depth = (x, y) => 126.3 - 0.24 * x - 0.013 * x * x - 0.011 * y * y;
  const height = (k, v) => tilt * k + (1 - 0.97 * k * k) * ((lid * 0.91 + 9) * v - 9);
  function point(u, v) {
    const k = 2 * u - 1, x = w * k, y = height(k, v);
    const d = depth(x, y);
    const z = d + abs(k) ** 3 * (face(eyeX + x, y) - d + 1.5);
    return [s * (eyeX + x), y, z];
  }
  surface(11, 0xfff6f0, 8, 3, (u, v) => {
    const shade = 0.56 + 0.39 * sin(PI * v) + 0.05 * (1 - v);
    const duct = Math.exp(-78 * u * u);
    return [...point(u, v), shade, shade * (1 - 0.52 * duct), shade * (1 - 0.48 * duct)];
  }, false, s < 0);
  function pigment(u, radius, z, dx = 0, dy = 0) {
    const x = radius * cos(turn * u) + dx * s;
    const y = Math.min(height(x / w, 1), Math.max(height(x / w, 0), 1.4 + radius * sin(turn * u) + dy));
    return [s * (eyeX + x), y, depth(x, y) + z];
  }
  // Dark limbal rim, coloured lower arc, pupil and wet pinpoint reflection.
  surface(16, white, 10, 2, (u, v, i, j) => {
    const r = j === 0 ? (soft ? 11.35 : 10.75) : j === 1 ? 8.4 : 5;
    const tint = j === 0 ? 0.19 : j === 1 ? 0.74 - 0.23 * sin(turn * u) : 0.48;
    return [...pigment(u, r, 0.85), tint];
  }, true, s < 0);
  surface(18, 0x151117, 10, 1, (u, v) => pigment(u, 5.7 * (1 - v), 1.4), true, s < 0, true);
  surface(19, white, 6, 1, (u, v) => pigment(u, 2.17 * (1 - v), 2.2, 3, 2.9), true, s < 0, true);
  surface(1, 0xeeb6a7, 8, 2, (u, v) => {
    const [x, y, z] = point(u, 1);
    const arc = 1 + 8.7 * sin(PI * u), h = y + arc * v;
    return [x, h, z + 3 + (face(x, h) - z - 4) * v * v, 0.68 + 0.3 * sin(v * PI)];
  }, false, s < 0);
  surface(17, 0xe8bca8, 8, 1, (u, v) => {
    const [x, y, z] = point(u, 0);
    const h = y - 5.8 * sin(PI * u) * (1 - v);
    return [x, h, v ? z + 1.6 : face(x, h) - 0.8, 0.71 + 0.29 * v];
  }, false, s < 0);
  surface(0, 0x321f1c, 8, 1, (u, v) => {
    const [x, y, z] = point(u, 1);
    return [x + s * v * u ** 6 * (soft ? 6 : 2), y - 1.4 + v * (1.2 + (soft ? 4.1 : 2.6) * sin(2.5 * u)), z + 4.1];
  }, false, s < 0);
}

function glasses({ near, surface, strand, round }, senior) {
  // Open metal rims. The eyes blink independently inside them. The younger
  // broker wears higher, upswept frames with a thicker tortoiseshell brow.
  const frame = senior ? 0xc39462 : 0x432831;
  const kind = senior ? 12 : 0;
  for (const s of [-1, 1]) {
    surface(
      kind,
      frame,
      near ? 16 : 7,
      near ? 2 : 1,
      (u, v) => {
        const a = turn * u,
          c = cos(a),
          d = sin(a);
        const radius = 1 - v * (senior ? 0.12 : 0.16 + 0.05 * d);
        const x = s * (54 + radius * 43 * Math.sign(c) * abs(c) ** 0.78);
        const y =
          radius * 28 * Math.sign(d) * abs(d) ** 0.84 +
          (senior ? -7 : c * 8 - 2);
        return [x, y, 151 - 0.0034 * x * x + 2 * sin(v * PI), 0.84 + 0.13 * d];
      },
      true,
      s < 0,
    );
    if (near) {
      const h = senior ? 3 : 16;
      strand(kind, frame, [
        [s * 92, h, 123, 4.3],
        [s * 116, h + 1, 90, 3.2],
        [s * 134, 14, 25, 3],
        [s * 133, 4, -19, 2],
      ]);
      round(12, 0xedd09d, s * 93, h, 124, 3, 3, 2.9, 4, 2);
      if (!senior) round(14, 0xffefd3, s * 127, -45, 12, 6, 6, 6, 6, 2);
    }
  }
  if (near)
    strand(kind, frame, [
      [-15, 5, 151, 3.2],
      [0, 8, 153, 3.5],
      [15, 5, 151, 3.2],
    ]);
  else surface(kind, frame, 1, 1, (u, v) => [32 * u - 16, 6 * v + 3, 153]);
}

function expressionLines({ face, surface }) {
  // Fine, tapered folds. Avoid painting lines across the animated mouth.
  function furrow(n, path, s = 1) {
    surface(
      17,
      0xe5b69e,
      n,
      1,
      (u, v) => {
        const [x, y] = path(u);
        return [
          x,
          y + (0.22 + 1.9 * sin(u * PI)) * v,
          face(x, y) + 1.2,
          0.68 + 0.32 * v,
        ];
      },
      false,
      s < 0,
    );
  }
  for (const s of [-1, 1]) {
    furrow(6, (u) => [s * (25 + 57 * u), -14 - sin(PI * u) * 8 + 1.3 * u], s);
    furrow(3, (u) => [s * (79 + 19 * u), 3 - u * 9], s);
  }
  for (let i = 0; i < 2; i++)
    furrow(8, (u) => [
      (u - 0.5) * 134,
      56 + 12 * i + 3.5 * cos(8 * u + i * 0.6),
    ]);
}

function beard({ near, skull, surface, strand }) {
  // Close-trimmed beard. Leave a gap around the animated lip and roll
  // the bottom of the beard under the chin, back towards the collar.
  function whisker(u, v) {
    const a = (u - 0.5) * 2.92,
      f = cos(a);
    const top = -10 - 41 * f - 58 * f ** 7 + 2.5 * cos(14 * a);
    const h = (-115 - 45 * f) * (1 - v) + top * v;
    const t = (a + (near ? 0.22 : 0.14) * sin(a) + 0.27 * sin(a) * (1 - v) + turn) % turn;
    const [x, y, z] = skull(t / turn, h);
    const fur =
      4 + sin(48 * u + v) + 8 * sin(PI * v) - (1 + 5 * v) * abs(2 * u - 1) ** 13;
    return [
      x + sin(a) * (fur + 3 * (1 - v)),
      y - 8 * (1 - v),
      z + f * (fur - 10 * (1 - v) ** 4),
      0.36 + 0.47 * v + 0.13 * cos(43 * u + v),
    ];
  }
  surface(2, white, near ? 16 : 8, near ? 6 : 2, whisker);
  if (near) surface(17, 0xe0c2b9, 16, 1, (u, v) => {
    const [x, y, z] = whisker(u, 1);
    const a = (u - 0.5) * 2.92;
    const inset = v ? 5.8 : 0.2;
    return [x - sin(a) * inset, y + v * (8 + 2 * sin(31 * u)), z - cos(a) * inset, v ? 0.94 : 0.08];
  });
  if (near)
    for (const s of [-1, 1]) {
      strand(2, white, [
        [0, -106, 133, 5],
        [s * 13, -111, 133, 7],
        [s * 19, -117, 130, 4],
      ]);
      strand(
        2,
        white,
        [
          [s, -67, 134, 4],
          [s * 19, -67, 137, 8],
          [s * 36, -73, 133, 9],
          [s * 51, -88, 123, 9],
          [s * 57, -104, 116, 8],
        ],
        5,
      );
      strand(2, white, [
        [s * 116, 59, 43, 5],
        [s * 125, 0, 40, 12],
        [s * 118, -37, 40, 12],
        [s * 94, -64, 52, 5],
      ]);
    }
}

function coiffure({ near, surface, strand, cap, n, round }, role, far) {
  const wave = role === "member",
    bun = role === "broker",
    grey = role === "delegate";
  const line = near
    ? wave || bun
      ? [0, 0.029, 0.075, 0.14, 0.23, 0.35, 0.52, 0.69, 0.85, 1]
      : [0, 0.062, 0.18, 0.35, 0.56, 0.79, 1]
    : far
      ? [0, 0.44, 1]
      : [0, 0.34, 1];
  // Combed channels run from the part towards each temple.
  surface(
    2,
    white,
    n,
    line.length - 1,
    (u, v, i, j) => {
      const [x, y, z, shade = 0.6] = cap(u, line[j]);
      const w = sin(v * PI),
        c = cos(turn * u);
      const groove = sin(turn * 7 * u + 2 * v + 1.8 * c * v);
      // A winding part with a root shadow, and raised silvery temples on
      // the delegate. Keep the seam continuous around the back of the head.
      if (near) {
        const t = turn * u, lift = Math.max(c, 0);
        const ridge = sin(PI * Math.min(1, v * 1.42));
        const part = Math.exp(-21 * (1 - cos(t + (grey ? -0.63 : 0.63) + 0.25 * v)));
        const quiff = lift * ridge * (1 - 0.76 * part);
        const curl = wave || bun ? Math.exp(-((line[j] - 0.14) ** 2) / 0.019)
          * Math.min(1, line[j] * 25) * lift * (1 - part) : 0;
        const channel = 0.012 * groove - 0.037 * part;
        const r = 1 + (0.038 + channel) * w;
        const sheen = 0.93 + 0.17 * groove + 0.27 * ridge - 0.38 * part;
        return [
          x * r + quiff * (grey ? -11 : 7) + 5 * curl,
          y + w * (3 * groove - 6 * part - (grey ? 6 : 1)) + quiff * (bun ? 4 : wave ? 8 : 11) - curl * (bun ? 3 : 14),
          z * r + quiff * (wave ? 9 : grey ? 7 : 11) + 16 * curl,
          shade * sheen * (0.89 + 0.14 * ridge),
        ];
      }
      const radius = 1 + w * (0.02 * groove + 0.04);
      const sweep = w * Math.max(0, c);
      return [
        radius * x + sweep * (grey ? -17 : 15),
        y + w * (4 * groove + (grey ? -6 : 0)) + sweep * (bun ? 4 : 14),
        z * radius + sweep * (wave ? 13 : 6),
        shade * (0.9 + 0.1 * groove),
      ];
    },
    true,
    false,
    true,
  );
  if (far) return;
  if (wave) {
    // A curled bob with broad fluted locks sweeping under the ears.
    surface(2, white, near ? 16 : 6, near ? 6 : 3, (u, v) => {
      const a = (0.5 - u) * (3.1 + 0.24 * (1 - v)),
        curl = sin(PI * v);
      const flute = cos(44 * u + 2 * v);
      const r = 97 + 45 * curl + 5 * flute - 8 * v ** 4;
      return [
        sin(a) * r,
        -124 + 242 * v + (5 * flute + 15 * cos(3 * a)) * (1 - v),
        -30 - r * cos(a),
        0.55 + 0.22 * v + 0.2 * flute,
      ];
    });
  }
  if (bun) {
    // A coiled knot held by a narrow brass clasp.
    round(2, white, 0, 26, -137, 67, 74, 63, near ? 10 : 5, near ? 6 : 3);
    if (near) round(12, 0xdeae62, 3, 35, -156, 71, 9, 48, 9, 3, 0, 0, -0.37);
  }
  if (!near) return;
  if (wave || bun) {
    for (const s of [-1, 1]) {
      strand(
        2,
        white,
        [
          [s * 90, 89, 50, 8],
          [s * 112, 63, 57, 20],
          [s * 119, 23, 45, 13],
          [s * 124, -9, 34, 6],
          [s * 124, wave ? -26 : -18, 20, 1],
        ],
        5,
      );
    }
    if (wave)
      for (const s of [-1, 1]) {
        strand(
          2,
          white,
          [
            [s * 111, 86, -31, 13],
            [s * 127, 24, -28, 20],
            [s * 127, -37, -30, 27],
            [s * 119, -90, -21, 25],
            [s * 102, -115, -7, 19],
            [s * 66, -112, 11, 5],
          ],
          5,
        );
      }
  }
  if (grey)
    for (const s of [-1, 1])
      for (let j = 0; j < 3; j++) {
        strand(2, j === 2 ? 0xa59a92 : 0xece3db, [
          [s * (92 + j * 7), 90, 61 - j * 12, 5],
          [s * (117 + j * 4), 61, 57 - j * 11, 10],
          [s * (126 + j * 3), 35, 34 - j * 11, 9],
          [s * (124 + j * 4), 3 + j * 8, 21 - j * 10, 1],
        ]);
      }
}

function uniformCap({ b, near, surface, skull, n, round, strand }, far) {
  // The guard's cap has a structured wool crown, patent visor, an oval
  // sweatband and a gold cord anchored at the two brass side buttons.
  const sides = near ? 16 : far ? 6 : 8;
  const navy = 0x21314d;
  surface(
    2,
    white,
    n,
    1,
    (u, v) =>
      v ? [132 * sin(turn * u), 82, 142 * cos(turn * u)] : skull(u, 111),
    true,
  );
  function crown(rows, kind, tint) {
    surface(
      kind,
      tint,
      sides,
      rows.length - 1,
      (u, v, i, j) => {
        const [x, z, y, lift, shade] = rows[j];
        const a = u * turn;
        const dart = near && j === 3 ? 0.6 + 0.4 * sin(3 * a) ** 2 : 1;
        return [x * sin(a), y + lift * cos(a), z * cos(a), shade * dart];
      },
      true,
      false,
      rows.at(-1)[0] === 0,
    );
  }
  crown(
    near
      ? [
          [134, 144, 39, 14, 0.61],
          [137, 147, 49, 14, 0.96],
          [136, 147, 96, 10, 0.75],
          [171, 182, 154, 37, 0.87],
          [172, 181, 166, 37, 1],
          [156, 170, 178, 30, 0.99],
          [0, 0, 185, 0, 0.79],
        ]
      : [
          [136, 147, 39, 14, 0.78],
          ...(far ? [] : [[136, 147, 96, 10, 0.75]]),
          [171, 182, 170, 33, 1],
          [0, 0, 185, 0, 0.89],
        ],
    0,
    navy,
  );
  // Both faces of the visor are visible from a player's eye level.
  for (const back of [false, true])
    surface(
      7,
      back ? 0x111321 : 0x23212b,
      near ? 9 : far ? 2 : 4,
      1,
      (u, v) => {
        const a = (u - 0.5) * 2.48,
          f = sin(PI * u);
        return [
          138 * sin(a),
          64 - 9 * (1 - f) - 23 * f * v,
          (139 + 66 * v) * cos(a),
        ];
      },
      false,
      back,
    );
  if (far) return;
  if (near) {
    for (const s of [-1, 1])
      round(12, 0xd19752, 138 * s, 83, 11, 5, 9, 9, 6, 3);
    // Thin brass piping follows the outer edge of the visor.
    surface(12, 0xe1a74b, 9, 1, (u, v) => {
      const a = (u - 0.5) * 2.48, f = sin(PI * u);
      return [138 * sin(a), 55 - f * 14 + 2.2 * v, (206 - 0.5 * v) * cos(a), 0.55 + 0.4 * v];
    });
    const cord = [];
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.3;
      cord.push([138 * sin(a), 85 - 15 * cos(a), 150 * cos(a), 4.8]);
    }
    strand(12, 0xeeb955, cord, 4);
  }
  b.panel(white, 0, 22, 0, 1.758, 0.165, 0.062, 0.076, 0.34);
}
