// Offline model builder. Run from the repository root with Node and Three.js.
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import fs from "node:fs";
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((b) => {
      this.result = b;
      this.onloadend();
    });
  }
};
const tau = Math.PI * 2,
  pi = Math.PI,
  V = (...p) => new T.Vector3(...p);
const scene = new T.Scene(),
  parts = new Map();
const gold = "gold",
  red = "velvet",
  rock = "stone",
  cloth = "cloth";
let ox = 0,
  oz = 0,
  group = "main";
const low = process.argv.includes("--far");
const colors = {
  gold: 0xffbe4d,
  velvet: 0xb00721,
  stone: 0xc1aa91,
  cloth: 0xffffff,
};
function put(m, g, x = 0, y = 0, z = 0, rot = [], color = 0xffffff) {
  const key = group + "_" + m;
  if (!parts.has(key)) parts.set(key, []);
  g.rotateX(rot[0] || 0);
  g.rotateY(rot[1] || 0);
  g.rotateZ(rot[2] || 0);
  g.translate(x + ox, y, z + oz);
  const c = new T.Color(color),
    arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
  g.setAttribute("color", new T.BufferAttribute(arr, 3));
  parts.get(key).push(g.index ? g.toNonIndexed() : g);
}
function box(m, x, y, z, w, h, d, b = 0.03, col, rot = []) {
  put(
    m,
    b && !low
      ? new RoundedBoxGeometry(w, h, d, 1, b)
      : new T.BoxGeometry(w, h, d),
    x,
    y,
    z,
    rot,
    col,
  );
}
function oval(m, x, y, z, w, h, d, rz = 0, col, ry = 0, rx = 0, n = 12) {
  const N = low ? 6 : n;
  put(
    m,
    new T.SphereGeometry(1, N, Math.max(4, N / 2)).scale(w, h, d),
    x,
    y,
    z,
    [rx, ry, rz],
    col,
  );
}
function turned(m, x, z, profile, n = 16, col) {
  put(
    m,
    new T.LatheGeometry(
      profile.map(([y, r]) => new T.Vector2(r, y)),
      low ? 8 : n,
    ),
    0 + x,
    0,
    z,
    [],
    col,
  );
}
function cord(m, pts, r, col, loop = false, n = 6) {
  const curve = new T.CatmullRomCurve3(
    pts.map((p) => V(...p)),
    loop,
  );
  put(
    m,
    new T.TubeGeometry(curve, (low ? 1 : 3) * pts.length, r, low ? 4 : n, loop),
    0,
    0,
    0,
    [],
    col,
  );
}
function plate(m, poly, z, d, b = 0.02, col) {
  const shape = new T.Shape(poly.map(([x, y]) => new T.Vector2(x, y)));
  put(
    m,
    new T.ExtrudeGeometry(shape, {
      depth: d,
      bevelEnabled: !low && !!b,
      bevelSegments: 2,
      bevelSize: b,
      bevelThickness: b,
    }),
    0,
    0,
    z,
    [],
    col,
  );
}
function star(x, y, z, r) {
  const points = Array.from({ length: 10 }, (_, i) => [
    x + Math.sin((i * pi) / 5) * r * (i % 2 ? 0.44 : 1),
    y + Math.cos((i * pi) / 5) * r * (i % 2 ? 0.44 : 1),
  ]);
  plate(gold, points, z, 0.025, 0.006);
  if (!low)
    for (let i = 0; i < 10; i++) {
      const a = points[i],
        b = points[(i + 1) % 10];
      const g = new T.BufferGeometry();
      g.setAttribute(
        "position",
        new T.Float32BufferAttribute(
          [x, y, z + r * 0.35, ...b, z + 0.03, ...a, z + 0.03],
          3,
        ),
      );
      g.setAttribute(
        "uv",
        new T.Float32BufferAttribute([0.5, 0.5, 1, 0, 0, 0], 2),
      );
      g.computeVertexNormals();
      put(gold, g);
    }
}
function disc(x, y, z, r) {
  put(
    gold,
    new T.CylinderGeometry(r, r, 0.12, low ? 12 : 36),
    x,
    y,
    z,
    [pi / 2],
    0xbc762c,
  );
  put(gold, new T.TorusGeometry(r, 0.041, 6, low ? 12 : 36), x, y, z + 0.065);
}
function flower(x, y, z, r) {
  disc(x, y, z, r);
  if (!low)
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      oval(
        gold,
        x + r * 0.61 * Math.sin(a),
        y + r * 0.61 * Math.cos(a),
        z + 0.094,
        r * 0.135,
        r * 0.32,
        r * 0.15,
        -a,
        undefined,
        0,
        0,
        8,
      );
    }
  oval(gold, x, y, z + 0.1, 0.32 * r, 0.32 * r, 0.32 * r);
}
function scroll(x, y, z, r, s) {
  if (low) return;
  const path = [];
  for (let k = 0; k <= 14; k++) {
    const a = k * 0.45,
      f = r * (1 - k * 0.061);
    path.push([
      x + s * Math.sin(a) * f,
      y - Math.cos(a) * f,
      z + (0.026 * k) / 14,
    ]);
  }
  cord(gold, path, 0.095 * r + 0.022);
  oval(gold, ...path.at(-1), 0.19 * r, 0.22 * r, 0.15 * r);
  for (let i = 0; i < 4; i++) {
    const a = i * 0.52 + 0.26;
    oval(
      gold,
      x + s * Math.sin(a) * r * 1.04,
      y - Math.cos(a) * r * 1.04,
      z,
      0.3 * r,
      0.085 * r,
      0.13 * r,
      s * (a + 0.24),
    );
  }
}
function grid(m, n, k, sample, col) {
  const p = [],
    u = [],
    idx = [];
  for (let j = 0; j <= k; j++)
    for (let i = 0; i <= n; i++) {
      const a = i / n,
        b = j / k,
        l = p.length / 3;
      p.push(...sample(a, b));
      u.push(a, b);
      if (i && j) idx.push(l - n - 2, l - n - 1, l, l - n - 2, l, l - 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(u, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  put(m, g, 0, 0, 0, [], col);
}
// Chair, cabriole feet and the carved seat rail
ox = 1.77;
oz = -0.44;
for (const s of [-1, 1]) {
  for (const z of [-1.23, 1.24]) {
    const x = s * 1.62;
    box(gold, x, 0.13, z, 0.85, 0.25, 0.85, 0.05);
    turned(
      gold,
      x,
      z,
      [
        [0.21, 0.35],
        [0.29, 0.41],
        [0.37, 0.4],
        [0.41, 0.31],
        [0.47, 0.34],
        [0.53, 0.26],
        [0.6, 0.21],
        [0.96, 0.255],
        [1.32, 0.39],
        [1.48, 0.39],
      ],
      16,
    );
    if (!low)
      for (let k = 0; k < 10; k++) {
        const a = (k * tau) / 10;
        oval(
          gold,
          x + 0.26 * Math.cos(a),
          0.36,
          z + 0.26 * Math.sin(a),
          0.119,
          0.135,
          0.119,
        );
        oval(
          gold,
          x + 0.24 * Math.cos(a),
          1.1,
          z + 0.24 * Math.sin(a),
          0.072,
          0.32,
          0.073,
        );
      }
  }
}
box(gold, 0, 1.56, 0, 3.98, 0.61, 3.31, 0.1, 0xde9636);
for (const y of [1.28, 1.82]) box(gold, 0, y, 0, 4.08, 0.096, 3.37);
for (const s of [-1, 1]) {
  flower(s * 1.62, 1.55, 1.69, 0.214);
  scroll(0.99 * s, 1.44, 1.71, 0.29, s);
  cord(
    gold,
    [
      [0, 1.21, 1.69],
      [s * 0.46, 1.34, 1.72],
      [s * 0.96, 1.68, 1.72],
      [s * 1.42, 1.23, 1.69],
    ],
    0.069,
  );
  if (!low)
    for (let i = 0; i < 6; i++)
      oval(
        gold,
        s * (0.17 + i * 0.16),
        1.54 + 0.12 * Math.sin(i * 0.7),
        1.72,
        0.082,
        0.22,
        0.084,
        -s * (0.4 + i * 0.24),
      );
}
flower(0, 1.45, 1.79, 0.265);
box(red, 0, 2.15, 0.06, 3.32, 0.61, 3.05, 0.23);
oval(red, 0, 2.4, 0.04, 1.67, 0.175, 1.51, 0, undefined, 0, 0, 32);
for (const y of [1.96, 2.37])
  cord(
    red,
    [
      [-1.5, y, 1.54],
      [0, y, 1.596],
      [1.5, y, 1.54],
    ],
    0.029,
    0xff8f67,
  );
// Swept, double-piped arched back with individually pinched velvet diamonds
const top = (x) => 6.1 + 0.74 * Math.cos(x * 0.91) ** 2;
const outline = [
  [-1.74, 1.78],
  [1.74, 1.78],
];
for (let i = 0; i <= 32; i++) {
  let x = 1.74 - (i * 3.48) / 32;
  outline.push([x, top(x) + 0.21]);
}
plate(gold, outline, -1.56, 0.42, 0.073);
const pad = (u, v) => {
  const x = (u - 0.5) * 3.22,
    y = 2.34 + (top(x) - 2.34) * v;
  const a = (u * 5.5 + v * 4.5) * pi,
    b = (u * 5.5 - v * 4.5) * pi;
  const p = Math.abs(Math.sin(a) * Math.sin(b));
  const depth =
    0.255 * Math.pow(p, 0.32) +
    0.016 * Math.sin(14 * (a + b)) * Math.exp(-p * 9);
  return [x, y, -1.067 + depth + 0.085 * (1 - (2 * u - 1) ** 2)];
};
grid(red, low ? 18 : 110, low ? 18 : 126, pad);
if (!low)
  for (let j = 1; j < 9; j++)
    for (let i = 1; i < 11; i++)
      if ((i + j) % 2 === 0) {
        const [x, y, z] = pad(i / 11, j / 9);
        oval(gold, x, y, z + 0.043, 0.056, 0.056, 0.085, 0, undefined, 0, 0, 8);
      }
for (const r of [0.044, 0.092]) {
  const edge = [[-1.64, 2.23, -1.05]];
  for (let i = 0; i <= 16; i++) {
    const x = (i * 3.28) / 16 - 1.64;
    edge.push([x, top(x) + r, -1.06 + r * 1.5]);
  }
  edge.push([1.64, 2.23, -1.05]);
  cord(gold, edge, r, r > 0.05 ? 0xffedaf : 0xba742e);
}
for (const s of [-1, 1]) {
  const x = s * 1.82;
  box(gold, x, 4, -1.3, 0.44, 4.59, 0.62, 0.12);
  box(gold, x, 4.41, -0.979, 0.3, 2.61, 0.07, 0.03, 0xd1842c);
  for (const k of [-1, 1])
    box(gold, x + k * 0.154, 4.41, -0.935, 0.051, 2.75, 0.071);
  if (!low)
    for (let j = 0; j < 7; j++)
      oval(
        gold,
        x,
        3.5 + j * 0.295,
        -0.91,
        0.077,
        0.135,
        0.048,
        j % 2 ? 0.6 : -0.6,
      );
  for (const y of [5.78, 6.39]) box(gold, x, y, -1.31, 0.76, 0.126, 0.84);
  flower(x, 6.09, -0.898, 0.31);
  turned(gold, x, -1.3, [
    [6.41, 0.22],
    [6.49, 0.21],
    [6.58, 0.3],
    [6.75, 0.26],
    [6.96, 0.052],
    [7.05, 0.003],
  ]);
  if (!low)
    for (let i = 0; i < 10; i++)
      oval(
        gold,
        x + 0.2 * Math.sin((i * tau) / 10),
        6.65,
        -1.3 + 0.2 * Math.cos((i * tau) / 10),
        0.111,
        0.199,
        0.106,
      );
  box(red, s * 1.615, 2.53, 0, 0.55, 1.21, 2.77, 0.19);
  const arm = [
    [-1.26, 3.39],
    [-0.63, 3.02],
    [0.44, 3.02],
    [1.27, 3.32],
  ];
  for (const k of [-1, 1])
    cord(
      gold,
      arm.map(([z, y]) => [s * 1.63 + k * 0.24, y - 0.05, z]),
      0.064,
    );
  cord(
    red,
    arm.map(([z, y]) => [s * 1.63, y + 0.06, z]),
    0.247,
    undefined,
    false,
    16,
  );
  plate(
    gold,
    [
      [s * 1.34, 1.82],
      [s * 1.93, 1.82],
      [s * 1.93, 2.24],
      [s * 1.79, 2.69],
      [s * 1.94, 3.29],
      [s * 1.36, 3.29],
      [s * 1.44, 2.67],
      [s * 1.34, 2.19],
    ],
    1.13,
    0.46,
    0.062,
  );
  disc(s * 1.64, 3.28, 1.63, 0.354);
  scroll(s * 1.64, 3.28, 1.74, 0.28, s);
  scroll(s * 1.64, 2.21, 1.68, 0.236, -s);
  cord(
    gold,
    [
      [s * 1.68, 2.24, 1.7],
      [s * 1.52, 2.69, 1.71],
      [s * 1.69, 3, 1.72],
    ],
    0.069,
  );
  // pierced acanthus crest
  cord(
    gold,
    [
      [0, 7.42, -1.28],
      [s * 0.8, 7.23, -1.27],
      [s * 1.34, 6.57, -1.3],
      [s * 1.78, 6.19, -1.3],
    ],
    0.168,
  );
  scroll(s * 0.95, 6.93, -1.001, 0.35, s);
  scroll(s * 1.44, 6.54, -1.073, 0.234, -s);
  scroll(s * 0.48, 7.44, -1.087, 0.243, -s);
  oval(gold, s * 0.164, 7.856, -1.24, 0.123, 0.261, 0.13, -s * 0.68);
}
oval(gold, 0, 8, -1.24, 0.132, 0.316, 0.166);
disc(0, 7.349, -1.167, 0.611);
put(gold, new T.TorusGeometry(0.546, 0.023, 6, 36), 0, 7.349, -1.082);
plate(
  gold,
  [
    [-0.319, 7.625],
    [0.319, 7.625],
    [0.33, 7.459],
    [0.287, 7.459],
    [0.238, 7.548],
    [0.067, 7.548],
    [0.067, 7.065],
    [0.164, 7.033],
    [0.164, 6.992],
    [-0.164, 6.992],
    [-0.164, 7.033],
    [-0.067, 7.065],
    [-0.067, 7.548],
    [-0.238, 7.548],
    [-0.287, 7.459],
    [-0.33, 7.459],
  ],
  -1.08,
  0.119,
  0.013,
);
// Fluted stone pillar and suspended pennant
ox = -2.67;
oz = -0.96;
for (const [y, w, h] of [
  [0.16, 2.79, 0.32],
  [0.39, 2.52, 0.16],
  [0.54, 2.39, 0.18],
  [3.62, 2.064, 6.18],
  [6.52, 2.34, 0.23],
  [6.72, 2.58, 0.22],
  [6.91, 2.7, 0.21],
  [7.15, 2.94, 0.33],
])
  box(rock, 0, y, 0, w, h, w, 0.064);
for (let s of [-1, 1]) {
  for (let i = -3; i <= 3; i++) {
    box(rock, i * 0.312, 3.57, 1.055 * s, 0.154, 5.91, 0.136, 0.063);
    box(rock, 1.055 * s, 3.57, i * 0.312, 0.136, 5.91, 0.154, 0.063);
  }
}
cord(
  gold,
  [
    [-1.15, 6.59, 1.53],
    [1.15, 6.59, 1.53],
  ],
  0.059,
);
for (const s of [-1, 0, 1]) {
  oval(gold, s * 1.11, 6.59, 1.53, 0.103, 0.103, 0.103);
  cord(
    gold,
    [
      [s * 1.07, 6.94, 1.36],
      [s * 1.07, 6.84, 1.51],
      [s * 1.07, 6.59, 1.53],
    ],
    0.036,
  );
}
const flag = (x, y) => [x, y, 1.48 + 0.043 * Math.sin(x * 10 + y * 0.75)];
const end = (x) => 3.19 + Math.abs(x) * 0.7;
for (let i = 0; i < 9; i++) {
  const x = (i - 4.5) * 0.2;
  grid(
    cloth,
    5,
    8,
    (a, b) => flag(x + 0.2 * a, end(x + 0.2 * a) * (1 - b) + 6.56 * b),
    i % 2 ? 0xffefcd : 0xaf0720,
  );
}
grid(
  cloth,
  24,
  12,
  (a, b) => {
    const x = (a - 0.5) * 1.8,
      p = flag(x, (4.81 + 0.68 * Math.abs(x)) * (1 - b) + 6.56 * b);
    p[2] += 0.033;
    return p;
  },
  0x102351,
);
for (let s of [-1, 1]) {
  cord(gold, [flag(0, 3.19), flag(s * 0.9, 3.82)], 0.049);
  cord(
    gold,
    [flag(s * 0.9, 3.82), flag(s * 0.9, 5.2), flag(s * 0.9, 6.59)],
    0.035,
  );
  if (!low)
    for (let j = 0; j < 22; j++) {
      const x = s * j * 0.041;
      cord(gold, [flag(x, end(x)), flag(x, end(x) - 0.176)], 0.019);
    }
  for (const [x, y] of [
    [0.57, 6.33],
    [0.67, 5.98],
    [0.59, 5.51],
  ])
    star(s * x, y, 1.56, 0.086);
}
star(0, 5.85, 1.57, 0.486);
star(0, 5.145, 1.57, 0.086);
// Eagle with hooked beak and layered primaries, perched on the cornice.
oval(gold, 0, 8.14, 0.07, 0.54, 0.695, 0.49, -0.0, 0xebac4e);
oval(gold, -0.26, 8.59, 0.19, 0.367, 0.508, 0.353, 0.49);
oval(gold, -0.48, 8.96, 0.265, 0.355, 0.275, 0.301);
for (const s of [-1, 1]) {
  oval(
    gold,
    -0.601,
    8.995,
    0.273 + s * 0.259,
    0.074,
    0.054,
    0.041,
    0.18,
    0x38210e,
  );
  oval(gold, -0.592, 9.066, 0.273 + s * 0.24, 0.169, 0.043, 0.062, 0.27);
}
plate(
  gold,
  [
    [-0.68, 9.02],
    [-0.92, 8.981],
    [-1.004, 8.903],
    [-1.004, 8.795],
    [-0.948, 8.852],
    [-0.76, 8.854],
    [-0.666, 8.888],
  ],
  0.15,
  0.213,
  0.025,
);
oval(gold, -0.783, 8.798, 0.249, 0.15, 0.03, 0.101, 0.07);
for (const s of [-1, 1]) {
  const x = s * 0.367;
  oval(gold, x, 7.826, 0.23, 0.19, 0.339, 0.21, s * -0.26);
  cord(
    gold,
    [
      [x, 7.77, 0.27],
      [x, 7.469, 0.42],
      [x, 7.395, 0.67],
    ],
    0.08,
  );
  for (let k = -1; k <= 1; k++)
    cord(
      gold,
      [
        [x, 7.414, 0.557],
        [x + 0.154 * k, 7.407, 0.789],
        [x + 0.189 * k, 7.319, 0.88],
      ],
      0.044,
    );
  oval(gold, 0.42, 8.375, s * 0.32, 0.4, 0.833, 0.226, 0.42);
  for (let i = 0; i < 8; i++) {
    const a = 0.47 + i * 0.096;
    oval(
      gold,
      0.62 + 0.38 * Math.sin(a),
      8.174 + 0.069 * i,
      s * (0.428 - 0.051 * i),
      0.136,
      0.94 + 0.038 * i,
      0.105,
      a,
      0xfbc158,
    );
  }
  if (!low)
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 6; i++) {
        oval(
          gold,
          0.194 + i * 0.112 + j * 0.116,
          8.607 - 0.197 * j + 0.044 * i,
          s * (0.548 - i * 0.028),
          0.09,
          0.25,
          0.061,
          0.43 + 0.04 * i,
        );
      }
}
if (!low)
  for (let j = 0; j < 5; j++)
    for (let i = -3; i <= 3; i++) {
      oval(
        gold,
        -0.33 + j * 0.05 + i * 0.092,
        8.716 - 0.155 * j + 0.019 * Math.abs(i),
        0.552 - i * i * 0.014,
        0.071,
        0.145,
        0.054,
        0.143 + i * 0.11,
      );
    }
// Swag ropes between the turned brass posts
ox = oz = 0;
for (const s of [-1, 1]) {
  for (const z of [-1.99, 0])
    cord(
      red,
      [
        [s * 4.61, 1.61, z],
        [s * 4.61, 1.057, z + 0.995],
        [s * 4.61, 1.61, z + 1.99],
      ],
      0.073,
    );
  cord(
    red,
    [
      [s * 4.61, 1.61, 1.99],
      [s * 3.94, 1.23, 1.99],
      [s * 3.27, 1.61, 1.99],
    ],
    0.071,
  );
}
group = "post";
turned(
  gold,
  0,
  0,
  [
    [0, 0],
    [0, 0.295],
    [0.086, 0.295],
    [0.121, 0.246],
    [0.148, 0.233],
    [0.249, 0.13],
    [0.29, 0.146],
    [0.322, 0.093],
    [1.486, 0.093],
    [1.523, 0.127],
    [1.572, 0.137],
    [1.61, 0.107],
    [1.673, 0.14],
    [1.705, 0.08],
  ],
  20,
);
oval(gold, 0, 1.834, 0, 0.17, 0.17, 0.17, 0, undefined, 0, 0, 16);
group = "block";
box(rock, 0, 0, 0, 1, 1, 1, 0.048);
for (const [key, array] of parts) {
  const matName = key.split("_")[1],
    color = colors[matName];
  const mat = new T.MeshStandardMaterial({
    color,
    vertexColors: true,
    roughness: matName === gold ? 0.27 : 0.81,
    metalness: matName === gold ? 0.86 : 0,
  });
  mat.name = key;
  const g = mergeGeometries(array),
    mesh = new T.Mesh(g, mat);
  mesh.name = key;
  scene.add(mesh);
  console.log(key, g.attributes.position.count / 3);
}
const file = await new GLTFExporter().parseAsync(scene, { binary: true });
fs.writeFileSync(process.argv[2], Buffer.from(file));
