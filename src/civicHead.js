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
  [-161, -153, -139, -113, -95, -77, -52, -33, -18, 0, 16, 32, 48, 111],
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
    rows: levels[lod],
    sides: [20, 8, 5][lod],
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
      if (!senior) round(14, 0xffefd3, s * 136, -46, 9, 6, 6, 6, 6, 2);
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
  surface(2, white, near ? 18 : 8, near ? 6 : 2, (u, v) => {
    const a = (u - 0.5) * 2.92,
      f = cos(a);
    const top = -19 - 29 * f - 64 * f ** 6;
    const h = (-87 - 73 * f) * (1 - v) + top * v;
    const t = (a + (near ? 0.22 : 0.14) * sin(a) + turn) % turn;
    const [x, y, z] = skull(t / turn, h);
    const fur =
      6 + sin(48 * u + v) + 9 * sin(PI * v) - 10 * abs(2 * u - 1) ** 13;
    return [
      x + sin(a) * fur,
      y - 6 * (1 - v),
      z + f * fur,
      0.49 + 0.27 * v + 0.11 * cos(43 * u + v),
    ];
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
        [s * 116, 35, 42, 7],
        [s * 125, -20, 39, 10],
        [s * 110, -50, 46, 12],
        [s * 96, -72, 67, 8],
      ]);
    }
}

function coiffure({ near, surface, strand, cap, n, round }, role, far) {
  const wave = role === "member",
    bun = role === "broker",
    grey = role === "delegate";
  const line = near
    ? [0, 0.069, 0.22, 0.46, 0.67, 0.88, 1]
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
      const groove = sin(49 * u + 3 * v + 4 * c * v);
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
      const a = (0.5 - u) * 3.39,
        curl = sin(PI * v);
      const flute = cos(43 * u + 2 * v);
      const r = 114 + 29 * curl + 5 * flute - 22 * v ** 4;
      return [
        sin(a) * r,
        -123 + 241 * v + (7 * flute + 17 * cos(3 * a)) * (1 - v),
        -26 - r * cos(a),
        0.56 + 0.22 * v + 0.14 * flute,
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
          [s * 93, 93, 48, 10],
          [s * 121, 66, 47, 17],
          [s * 127, 24, 47, 12],
          [s * 124, -23, 46, 6],
          [s * 115, wave ? -46 : -34, 49, 1],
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
            [s * 112, 81, -31, 12],
            [s * 132, 29, -30, 20],
            [s * 135, -33, -22, 23],
            [s * 129, -87, -26, 19],
            [s * 109, -119, -14, 11],
            [s * 93, -125, -5, 1],
          ],
          5,
        );
      }
    // Sweep a wide lock up from the low temple, returning both edges
    // into the scalp. The two ends vanish into the side part.
    surface(2, white, 13, 6, (u, v) => {
      const f = sin(PI * u),
        w = sin(PI * v);
      const a = (u - 0.5) * 2.05 + f * 0.16 * w;
      const arc = 0.5 + 0.5 * sin(PI * (u - 0.63));
      const y =
        45 + 30 * arc + (bun ? 24 : 7) * f + (43 + f * 21) * v - 8 * sin(5 * u);
      const curl = cos(16 * v - 3 * u);
      const depth = 116 - 36 * v + f * (55 + 3 * curl) * w;
      return [
        135 * sin(a),
        y - 5 * w + 3 * curl,
        depth * cos(a),
        0.47 + 0.36 * w + 0.11 * curl,
      ];
    });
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
  const navy = 0x1b263d;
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
        return [x * sin(a), y + lift * cos(a), z * cos(a), shade];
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
    const cord = [];
    for (let i = -6; i <= 6; i++) {
      const a = i * 0.249;
      cord.push([138 * sin(a), 85 - 15 * cos(a), 150 * cos(a), 4.8]);
    }
    strand(12, 0xeeb955, cord, 4);
  }
  b.panel(white, 0, 22, 0, 1.758, 0.165, 0.062, 0.076, 0.34);
}
