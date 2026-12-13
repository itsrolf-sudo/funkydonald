// node tools/bridge.mjs output.glb [--far], then gltfpack -cc -kn -km -kv -vp 16 -vtf -vt 16 -vn 10
import * as T from "three";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { profile } from "../src/bridgeFloor.js";
import { rng } from "../src/land.js";
import fs from "node:fs";
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((b) => {
      this.result = b;
      this.onloadend();
    });
  }
};
const far = process.argv.includes("--far"),
  rand = rng(764),
  pi = Math.PI,
  scene = new T.Scene();
const parts = { stone: [], arms: [] },
  V = (...p) => new T.Vector3(...p);
function add(g, c = 0xffffff, kind = "stone", warp = null) {
  const { position: p, normal: n, uv } = g.attributes,
    C = new T.Color(c),
    colors = [];
  const u = rand(),
    v = rand();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    if (warp) {
      [x, y, z] = warp(x, y, z);
      p.setXYZ(i, x, y, z);
    }
    if (kind === "stone") {
      const horizontal = Math.abs(n.getY(i)) > 0.63,
        side = Math.abs(n.getX(i)) > 0.63;
      uv.setXY(i, u + (side ? z : x) * 0.48, v + (horizontal ? z : y) * 0.48);
    }
    const ao =
      kind === "arms"
        ? 1
        : Math.min(1, 0.52 + 0.22 * Math.max(0, y - 1.2)) *
          (n.getY(i) < -0.45 ? 0.64 : 1);
    colors.push(C.r * ao, C.g * ao, C.b * ao);
  }
  if (warp) g.computeVertexNormals();
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  parts[kind].push(g.index ? g.toNonIndexed() : g);
}
const tones = [
  0xc7b69f, 0xd5c9ba, 0xe3d1b3, 0xb9afa2, 0xcabfb2, 0xf2e4cf, 0xc3b9a4,
];
const tint = () => tones[Math.floor(rand() * tones.length)];
// A flat chamfer around each edge with just one triangle per corner.
function chamfer(w, h, d, b) {
  const points = [];
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [-1, 1]) {
        points.push(
          V((x * w) / 2, y * (h / 2 - b), z * (d / 2 - b)),
          V(x * (w / 2 - b), (y * h) / 2, z * (d / 2 - b)),
          V(x * (w / 2 - b), y * (h / 2 - b), (z * d) / 2),
        );
      }
  const g = new ConvexGeometry(points);
  g.setAttribute(
    "uv",
    new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2),
  );
  return g;
}
function block(x, y, z, w, h, d, b = 0.045, c = tint(), warp = null) {
  const g = b && !far ? chamfer(w, h, d, b) : new T.BoxGeometry(w, h, d);
  add(g.translate(x, y, z), c, "stone", warp);
}
const bend = (x, y, z) => [x, y + profile(x), z];
function oval(x, y, z, w, h, d, c, rot = 0) {
  add(
    new T.SphereGeometry(
      1,
      w > 0.6 ? (far ? 9 : 16) : far ? 5 : 8,
      w > 0.6 ? (far ? 6 : 11) : far ? 3 : 5,
    )
      .scale(w, h, d)
      .rotateZ(rot)
      .translate(x, y, z),
    c,
  );
}
// Continuous vault core and mortar bed behind the individually dressed stones.
let outline = [
  [-20, 0.4],
  [-7.94, 0.4],
];
for (let i = 0; i <= 48; i++) {
  const a = pi * (1 - i / 48);
  outline.push([7.94 * Math.cos(a), 2.15 + 7.1 * Math.sin(a)]);
}
outline.push([20, 0.4]);
for (let i = 80; i >= 0; i--)
  outline.push([-20 + i * 0.5, profile(-20 + i * 0.5) - 0.145]);
const solid = new T.Shape(outline.map((p) => new T.Vector2(...p)));
add(
  new T.ExtrudeGeometry(solid, { depth: 6.25, bevelEnabled: false }).translate(
    0,
    0,
    -3.125,
  ),
  0x877866,
);
// Wedge-shaped arch stones run all the way through the barrel.
const count = 29;
for (let i = 0; i < count; i++) {
  const a = pi / count;
  block(0.5, 0.5, 0, 0.993, 1, 6.84, 0.029, tint(), (u, v, z) => {
    const theta = (i + 1 - u) * a;
    return [
      (7.9 + v * 1.17) * Math.cos(theta),
      2.15 + (7.05 + v * 1.17) * Math.sin(theta),
      z,
    ];
  });
}
for (const s of [-1, 1]) {
  for (let i = 0; i < 3; i++)
    block(s * 8.52, 1 + i * 0.46, 0, 1.26, 0.46, 6.89);
  block(s * 8.5, 2.07, 0, 1.44, 0.26, 7.06, 0.04, 0xe1ceb3);
}
// Continuous backing beneath jointed cobbles. Collision follows their finished surface.
for (let j = 0; j < 80; j++)
  block(-19.75 + j * 0.5, -0.112, 0, 0.5, 0.18, 6.45, 0, 0x867968, bend);
const rows = far ? 2 : 8,
  cols = far ? 40 : 48;
for (let i = 0; i < cols; i++)
  for (let j = 0; j < rows; j++) {
    const w = 40 / cols,
      d = 5.26 / rows;
    block(
      -20 + (i + 0.5) * w,
      -0.066,
      -2.63 + (j + 0.5) * d,
      w - 0.006,
      0.132,
      d - 0.007,
      0.018,
      tint(),
      bend,
    );
  }
const inner = (y) =>
  y < 2.15
    ? 8.92
    : y >= 10.32
      ? 0
      : 8.98 * Math.sqrt(Math.max(0, 1 - ((y - 2.15) / 8.17) ** 2));
const outer = (y) =>
  y < 5 ? 20 : (40 / pi) * Math.acos(Math.min(1, (y - 5) / 7.3));
for (const s of [-1, 1]) {
  // Trim every course back to the stone ring and to the sloped deck.
  for (const dx of [-1, 1])
    for (let row = 0; row < 16; row++) {
      const y = 0.7 + row * 0.74,
        w = outer(y) - inner(y);
      if (w < 0.1) continue;
      const course = rng(324 + row * 17 + dx * 3 + s);
      const n = Math.max(1, Math.round(w / (1.38 + course() * 0.36)));
      for (let i = 0; i < n; i++) {
        const x = inner(y) + (w * (i + 0.5)) / n;
        block(
          dx * x,
          y + 0.37,
          s * (3.148 + 0.012 * course()),
          w / n - 0.013,
          0.733,
          0.19,
          0.04,
          tones[Math.floor(course() * tones.length)],
          (x, y, z) => [
            dx * Math.min(outer(y), Math.max(inner(y), dx * x)),
            y,
            z,
          ],
        );
      }
    }
  for (let i = 0; i < 40; i++) {
    const x = i - 19.5;
    block(x, 0.36, s * 2.917, 0.997, 0.91, 0.69, 0.026, tint(), bend);
    block(x, 0.926, s * 2.917, 0.994, 0.238, 0.9, 0.038, 0xeadbc2, bend);
    if (!far)
      block(x, 0.754, s * 3.22, 0.998, 0.105, 0.214, 0.022, 0xc0ae98, bend);
  }
  // Ball finials, stepped caps and projecting piers.
  for (const dx of [-1, 1])
    for (const a of [13, 19.55]) {
      const x = dx * a,
        h = profile(x),
        z = 3.16 * s;
      block(x, 1.17, z, 2.24, 1.32, 1.58, 0.085);
      const n = Math.round((h - 0.59) / 1.06),
        step = (h - 0.59) / n;
      for (let j = 0; j < n; j++)
        block(x, 1.8 + step * (j + 0.5), z, 1.53, step - 0.009, 1.24, 0.05);
      block(x, h - 2.18, z, 1.96, 0.38, 1.51);
      block(x, h + 1.28, z, 1.99, 0.35, 1.57, 0.055, 0xeadaac);
      block(x, h + 1.59, z, 1.32, 0.29, 1.18);
      oval(x, h + 2.37, z, 0.685, 0.656, 0.685, 0xe2d1b7);
    }
  // UVs sample only the heraldic carving from the supplied reference.
  function relief(points, cx, cy, px, py, scale, depth, bulge) {
    const p = [],
      uv = [],
      idx = [];
    for (const [x, y] of [[0, 0], ...points]) {
      p.push(cx + x, cy + y, s * (depth + (p.length ? 0 : bulge)));
      uv.push(
        (((px + x / scale) * 1984) / 960 - 540) / 600,
        (((py - y / scale) * 793) / 384 - 140) / 300,
      );
    }
    for (let i = 1; i <= points.length; i++)
      idx.push(0, i, (i % points.length) + 1);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (g.attributes.normal.getZ(0) * s < 0) {
      g.setIndex(idx.reverse());
      g.computeVertexNormals();
    }
    add(g, 0xffffff, "arms");
  }
  for (const dx of [-1, 1]) {
    const x = dx * 8.75,
      y = 8.83;
    const shield = [
      [-0.98, 1],
      [0.98, 1],
      [0.94, -0.08],
      [0.68, -0.71],
      [0, -1.32],
      [-0.68, -0.71],
      [-0.94, -0.08],
    ];
    const shape = new T.Shape(shield.map((p) => new T.Vector2(...p)));
    add(
      new T.ExtrudeGeometry(shape, {
        depth: 0.29,
        bevelSegments: 1,
        bevelSize: 0.083,
        bevelThickness: 0.055,
      }).translate(x, y, s * 3.37 - 0.145),
      0x92713d,
    );
    relief(shield, x, y, 297.5, 169.2, 0.047, 3.58, 0.12);
    block(x, y + 1.1, s * 3.44, 2.23, 0.18, 0.52);
  }
  const cy = 11.78;
  add(
    new T.CylinderGeometry(1.29, 1.29, 0.41, 32)
      .rotateX(pi / 2)
      .translate(0, cy, 3.41 * s),
    0x986831,
  );
  add(
    new T.TorusGeometry(1.26, 0.088, 6, 36).translate(0, cy, s * 3.62),
    0xffbf4e,
  );
  relief(
    Array.from({ length: 36 }, (_, i) => [
      1.21 * Math.cos((i * pi) / 18),
      1.21 * Math.sin((i * pi) / 18),
    ]),
    0,
    cy,
    480,
    108,
    0.045,
    3.64,
    0.22,
  );
  for (const dx of [-1, 1])
    for (let i = 0; i < 12; i++) {
      let a = 0.18 + i * 0.167;
      oval(
        dx * 1.76 * Math.sin(a),
        cy - 1.72 * Math.cos(a),
        s * 3.45,
        0.13,
        0.38,
        0.155,
        0xe6c492,
        dx * (a - pi / 2 + (i % 2 ? 0.58 : -0.55)),
      );
    }
  // Cushion moss collected at the foot of the piers.
  for (const dx of [-1, 1])
    for (const a of [8.75, 13, 19.55]) {
      const base = a < 10 ? 1.2 : a < 15 ? 3.91 : 4.96;
      for (let i = 0; i < (far ? 2 : 8); i++) {
        const x = dx * (a + rand() * 1.54 - 0.77);
        oval(
          x,
          base + (Math.abs(x) - a) * (a === 13 ? 0.52 : 0),
          s * (a < 10 ? 3.53 : 3.79),
          0.21 + 0.35 * rand(),
          0.19 + 0.13 * rand(),
          0.37,
          0x758027,
        );
      }
    }
  // Hanging ivy with folded leaves.
  for (const dx of [-1, 1])
    for (const x0 of [10.95, 14.2, 15.12, 18.27]) {
      for (let k = 0; k < (far ? 2 : 5); k++) {
        const x = dx * (x0 + rand() * 0.65 - 0.32),
          y = profile(x) + 0.81;
        const len = 1 + rand() * 3.48;
        for (let j = 0; j < (far ? 6 : 17); j++) {
          const t = j / (far ? 6 : 17),
            a = x + 0.118 * Math.sin(t * 7 + k),
            b = y - t * len;
          const r = (1 - 0.65 * t) * (far ? 0.34 : 0.195);
          const l = (j % 2 ? 1 : -1) * r;
          const g = new T.BufferGeometry();
          g.setAttribute(
            "position",
            new T.Float32BufferAttribute(
              [
                a,
                b,
                s * 3.37,
                a + l * 1.36,
                b + r * 0.1,
                s * 3.41,
                a + l * 1.25,
                b - 1.95 * r,
                s * 3.49,
                a - 0.38 * l,
                b - r,
                s * 3.46,
                a + l * 0.51,
                b - 0.58 * r,
                s * 3.59,
              ],
              3,
            ),
          );
          g.setAttribute(
            "uv",
            new T.Float32BufferAttribute(new Float32Array(10), 2),
          );
          g.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]);
          g.computeVertexNormals();
          if (g.attributes.normal.getZ(0) * s < 0) {
            g.setIndex(Array.from(g.index.array).reverse());
            g.computeVertexNormals();
          }
          add(
            g,
            [0x799932, 0x475b18, 0x9daf3c, 0x61751f][Math.floor(rand() * 4)],
          );
        }
      }
    }
}
for (const [name, arr] of Object.entries(parts)) {
  const g = mergeGeometries(arr);
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++)
    if (n.getX(i) ** 2 + n.getY(i) ** 2 + n.getZ(i) ** 2 < 0.1)
      n.setXYZ(i, 0, 1, 0);
  const mat = new T.MeshStandardMaterial({ vertexColors: true });
  mat.name = name;
  const mesh = new T.Mesh(g, mat);
  mesh.name = name;
  scene.add(mesh);
  console.log(name, g.attributes.position.count / 3);
}
fs.writeFileSync(
  process.argv[2],
  Buffer.from(await new GLTFExporter().parseAsync(scene, { binary: true })),
);
