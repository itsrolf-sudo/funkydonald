// Local frame uses +Z forward, Y up. Animation moves the two rotor groups
// in the vertex shader so the entire aircraft stays in a single draw.
import * as T from "three";
export const mainBlades = 5,
  mainAngle = 0.27;
export const mainHub = [0, 3.57, 0];
export const tailHub = [0.214, 2.91, -5.95];

const green = 0x0a362e,
  white = 0xf6f4e8,
  gold = 0xf2bc51,
  black = 0x151b22,
  steel = 0x87929a,
  dark = 0x364353,
  glass = 0x0b2130,
  decal = 0xffffff;
const pi = Math.PI,
  rad = pi / 2,
  sin = Math.sin,
  cos = Math.cos;
const paint = [green, 0],
  ivory = [white, 1],
  tint = [glass, 3],
  rubber = [black, 4],
  metal = [steel, 11],
  trim = [dark, 5];

// Build a surface from successive transverse rings. Split by finish only
// after smoothing the complete hull so reflections follow the livery.
function skin(b, rows, material) {
  const n = rows[0].length;
  const geometry = new T.BufferGeometry();
  const pos = rows.flat(2);
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  const faces = new Map(),
    indices = [];
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const a = i * n + j,
        d = i * n + ((j + 1) % n);
      const f = [a, a + n, d, d, a + n, d + n];
      const key = material(i, j, n);
      if (!faces.has(key)) faces.set(key, []);
      faces.get(key).push(...f);
      indices.push(...f);
    }
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  for (const [[color, kind], idx] of faces) {
    const remap = new Map(),
      positions = [],
      normals = [];
    const subset = idx.map((i) => {
      if (!remap.has(i)) {
        remap.set(i, remap.size);
        for (let j = 3 * i; j < 3 * i + 3; j++) {
          positions.push(pos[j]);
          normals.push(geometry.attributes.normal.array[j]);
        }
      }
      return remap.get(i);
    });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    g.setIndex(subset);
    b.stamp(g, color, kind, 0, 0, 0);
  }
}

// Y stations swept around the tail and sloped glasshouse. On starboard
// the path runs from the aft seam towards the nose.
function hull(b, lod) {
  const fine = lod === 0,
    far = lod === 2;
  const stations = [
    [0.53, 0.015, -0.98, 1.14, 1.38, -1.12],
    [0.563, 0.32, -1.12, 1.28, 1.97, -1.33],
    [0.66, 0.584, -1.25, 1.54, 2.28, -1.63],
    [0.851, 0.762, -1.31, 1.7, 2.474, -2.08],
    [1.07, 0.859, -1.37, 1.76, 2.575, -2.51],
    [1.26, 0.88, -1.45, 1.755, 2.58, -2.78],
    [1.42, 0.88, -1.47, 1.72, 2.527, -2.86],
    [1.67, 0.88, -1.51, 1.625, 2.39, -2.92],
    [1.98, 0.88, -1.54, 1.49, 2.146, -2.69],
    [2.114, 0.88, -1.52, 1.41, 2.02, -2.56],
    [2.19, 0.862, -1.52, 1.37, 1.944, -2.51],
    [2.337, 0.802, -1.49, 1.28, 1.78, -2.37],
    [2.48, 0.675, -1.412, 1.19, 1.57, -2.12],
    [2.546, 0.46, -1.23, 1.08, 1.33, -1.934],
    [2.596, 0.015, -1.12, 0.93, 1.12, -1.61],
  ];
  const selection = fine ? stations.map((_, i) => i) : far ? [0, 3, 6, 9, 12, 14] : [0, 2, 4, 6, 8, 9, 11, 12, 14];
  const front = fine ? 7 : far ? 2 : 4,
    back = fine ? 5 : far ? 2 : 3;
  const first = back + 1,
    mid = first + 1 + front;
  const rows = selection.map((i) => {
    const [y, w, a, c, tip, tail] = stations[i],
      line = [];
    for (let j = 0; j <= back; j++) {
      const f = (j * rad) / back;
      line.push([w * sin(f), y, a - (a - tail) * cos(f)]);
    }
    line.push([w, y, 0.845]);
    for (let j = 0; j <= front; j++) {
      const f = (j * rad) / front;
      line.push([w * cos(f), y, c + (tip - c) * sin(f)]);
    }
    return line.concat(
      line
        .slice(1, -1)
        .reverse()
        .map(([x, y, z]) => [-x, y, z]),
    );
  });
  skin(b, rows, (i, j, n) => {
    const step = selection[i],
      k = Math.min(j, n - 1 - j);
    if (step >= 9) return ivory;
    if (step >= 6 && k >= first) return tint;
    return paint;
  });
  for (const id of [0, rows.length - 1]) {
    const row = rows[id];
    for (let i = 1; i < mid; i++) {
      const a = row[i - 1],
        d = row[i],
        c = row[row.length - i],
        e = row[(row.length - i + 1) % row.length];
      if (i === 1) b.tri(...(id ? ivory : paint), a, ...(id ? [c, d] : [d, c]));
      else b.quad(...(id ? ivory : paint), ...(id ? [a, e, c, d] : [a, d, c, e]));
    }
    const v = row[mid];
    b.tri(...(id ? ivory : paint), v, ...(id ? [row[mid - 1], row[mid + 1]] : [row[mid + 1], row[mid - 1]]));
  }
  const low = selection.indexOf(6),
    high = selection.indexOf(9);
  for (const side of [-1, 1]) {
    const point = (i, k) => {
      const [x, y, z] = rows[i][k];
      return [x * side * 1.005, y, z + 0.005];
    };
    const ribs = far ? [mid] : [first, first + 1, mid - Math.round(0.56 * front), mid];
    for (const k of ribs) {
      if (k === mid && side < 0) continue;
      for (let i = low; i < high; i++) b.rod(white, 1, point(i, k), point(i + 1, k), 0.029, 0.031, fine ? 6 : 4, false);
    }
    if (!far) {
      // Continue the pinstripe around the curved rear quarters.
      for (let i = back; i > 0; i--) {
        const a = rows[low][i],
          c = rows[low][i - 1];
        const line = (v, t) => [side * v[0] * 1.008, v[1] + t, (v[2] + 1.47) * 1.006 - 1.47];
        b.quad(
          gold,
          6,
          ...(side === 1
            ? [line(a, -0.017), line(c, -0.017), line(c, 0.017), line(a, 0.017)]
            : [line(c, -0.017), line(a, -0.017), line(a, 0.017), line(c, 0.017)]),
        );
      }
      for (const i of [low, high]) {
        for (let k = first; k < mid; k++)
          b.rod(
            i === low ? gold : white,
            i === low ? 6 : 1,
            point(i, k),
            point(i, k + 1),
            i === low ? 0.014 : 0.022,
            i === low ? 0.014 : 0.022,
            fine ? 5 : 3,
            false,
          );
      }
    }
    if (fine) {
      // Inset radome seam and inspection line follow the nose curvature.
      for (let j = first + 1; j < mid; j++) {
        const a = point(4, j),
          c = point(4, j + 1);
        const low = (p) => [p[0], p[1] - 0.004, p[2]],
          high = (p) => [p[0], p[1] + 0.004, p[2]];
        b.quad(...rubber, ...(side > 0 ? [low(c), low(a), high(a), high(c)] : [low(a), low(c), high(c), high(a)]));
      }
      b.rod(black, 5, [0.085 * side, 1.423, 2.54], [0.419 * side, 1.736, 2.294], 0.014, 0.012, 5, false);
      b.rod(black, 5, [0.283 * side, 1.593, 2.427], [0.508 * side, 1.874, 2.119], 0.016, 0.012, 5, false);
    }
  }
}

// Rounded frames and seals sit on the flat cabin flanks. Width is axial.
function cabin(b, lod, s) {
  const fine = lod === 0,
    far = lod === 2;
  const panel = (tile, x, y, z, w, h) => b.panel(decal, 10, tile, x * s, y, z, w, h, 0, s * rad);
  function pane(color, kind, x, y, z, w, h, r) {
    const points = [];
    for (const [a, c, t] of [
      [1, 1, 0],
      [-1, 1, 1],
      [-1, -1, 2],
      [1, -1, 3],
    ]) {
      for (let i = 0; i <= (fine ? 2 : 1); i++) {
        const f = (t + i / (fine ? 2 : 1)) * rad;
        points.push([s * x, y + c * (h * 0.5 - r) + r * sin(f), z - s * (a * (w * 0.5 - r) + r * cos(f))]);
      }
    }
    if (fine && kind === 3) {
      // Bow the glazing a little so the reflected horizon rolls off
      // towards the seals instead of reflecting as one large flat strip.
      const g = new T.BufferGeometry(),
        v = [s * (x + 0.011), y, z],
        n = [s, 0, 0],
        idx = [];
      points.forEach(([a, c, d], i) => {
        v.push(a, c, d);
        n.push(s, ((c - y) * 0.38) / h, ((d - z) * 0.28) / w);
        idx.push(0, i + 1, ((i + 1) % points.length) + 1);
      });
      g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
      g.setIndex(idx);
      b.stamp(g, color, kind, 0, 0, 0);
    } else for (let j = 2; j < points.length; j++) b.tri(color, kind, points[0], points[j - 1], points[j]);
  }
  for (const z of [-1.203, -0.69, -0.177, 0.394]) {
    if (far) b.panel(glass, 3, -1, 0.889 * s, 1.691, z, 0.353, 0.396, 0, s * rad);
    else {
      if (fine) pane(0x789283, 11, 0.887, 1.69, z, 0.427, 0.453, 0.128);
      pane(...rubber, 0.893, 1.69, z, 0.405, 0.434, 0.116);
      pane(...tint, 0.903, 1.69, z, 0.36, 0.377, 0.098);
    }
  }
  if (far) return;
  panel(2, 0.893, 2.009, -0.301, 2.192, 0.157);
  b.panel(gold, 6, -1, 0.883 * s, 1.419, -0.31, 2.32, 0.032, 0, s * rad);
  b.disc(decal, 10, 0, 0.892 * s, 1.229, 0.41, 0.15, 0, s * rad, 0, fine ? 24 : 12);
  if (!fine) return;
  const stroke = (y, z, w, h, c = black, k = 5) => b.panel(c, k, -1, 0.887 * s, y, z, w, h, 0, s * rad);
  for (const z of [-1.445, 0.089, 0.699, 0.824]) stroke(1.58, z, 0.009, 0.866);
  for (const z of [-0.981, -0.437]) stroke(1.422, z, 0.006, 0.624, 0x26493c);
  stroke(1.133, 0.394, 0.624, 0.014);
  stroke(1.369, 0.394, 0.58, 0.006);
  b.box(steel, 2, 0.904 * s, 1.516, 0.775, 0.031, 0.034, 0.113);
  b.box(steel, 2, 0.901 * s, 1.317, 0.168, 0.027, 0.027, 0.078);
  panel(15, 0.887, 1.259, -0.156, 0.199, 0.199);
  // Aft boarding rail with fold-out step, clear of the gear pod.
  b.box(black, 5, 0.91 * s, 0.793, -0.824, 0.28, 0.052, 0.641);
  b.box(...metal, 1.052 * s, 0.797, -0.824, 0.018, 0.029, 0.642);
  for (const z of [-1.083, -0.567]) {
    b.rod(...metal, [s * 0.824, 1.087, z], [s * 0.966, 0.791, z], 0.019, 0.019, 5, false);
    b.rod(...metal, [s * 0.718, 0.823, z], [s * 0.966, 0.791, z], 0.025, 0.025, 5, false);
  }
  stroke(1.13, -0.814, 1.194, 0.014);
  b.box(...metal, 0.895 * s, 1.297, -1.251, 0.03, 0.033, 0.162);
  for (let j = 0; j < 19; j++) stroke(1.47, -1.392 + 0.077 * j, 0.012, 0.015, steel, 11);
}

// Elliptical longitudinal lofts for the tail, sponsons, transmission and
// engine nacelles. Rings are ordered from the tail toward the nose.
function fairing(b, x, profile, n, material) {
  const rows = profile.map(([z, y, w, h]) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i * 2 * pi) / n;
      return [x + cos(a) * w, y - sin(a) * h, z];
    }),
  );
  skin(b, rows, () => material);
}

function tail(b, lod) {
  const fine = lod === 0,
    far = lod === 2;
  fairing(
    b,
    0,
    [
      [-5.94, 1.966, 0.125, 0.133],
      [-5.61, 1.908, 0.164, 0.181],
      [-3.07, 1.709, 0.321, 0.323],
      [-2.52, 1.665, 0.541, 0.444],
      [-1.64, 1.567, 0.628, 0.571],
    ],
    fine ? 14 : far ? 6 : 8,
    paint,
  );
  const fin = [
    [1.743, -5.42],
    [2.79, -5.519],
    [3.348, -5.822],
    [3.351, -6.103],
    [1.918, -6.124],
    [1.761, -6.012],
  ];
  const p = (i, s) => [s * 0.095, ...fin[i % 6]];
  for (let i = 0; i < 6; i++) b.quad(...(i === 2 ? ivory : paint), p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1));
  for (const s of [-1, 1]) {
    for (let i = 1; i < 5; i++) b.tri(...paint, p(0, s), p(s === 1 ? i + 1 : i, s), p(s === 1 ? i : i + 1, s));
    if (!far) {
      b.panel(decal, 10, 1, s * 0.101, 2.59, -5.829, 0.436, 0.235, 0, s * rad);
      b.panel(gold, 6, -1, s * 0.101, 3.227, -5.941, 0.309, 0.051, 0, s * rad);
      b.quad(
        gold,
        6,
        ...(s > 0
          ? [
              [s * 0.313, 1.696, -3.21],
              [s * 0.163, 1.899, -5.64],
              [s * 0.164, 1.933, -5.64],
              [s * 0.314, 1.739, -3.21],
            ]
          : [
              [s * 0.163, 1.899, -5.64],
              [s * 0.313, 1.696, -3.21],
              [s * 0.314, 1.739, -3.21],
              [s * 0.164, 1.933, -5.64],
            ]),
      );
    }
  }
  b.box(...paint, -0.455, 2.096, -5.679, 1.23, 0.089, 0.454, 0, 0.105, -0.047);
  if (far) return;
  b.box(0xff392a, 8, 0, 3.392, -5.969, 0.082, 0.067, 0.094);
  b.rod(...metal, [-0.138, 2.91, -5.95], tailHub, 0.106, 0.089, fine ? 12 : 6);
  b.box(0xffbc55, 9, -1.076, 2.121, -5.61, 0.049, 0.083, 0.157);
  if (!fine) return;
  b.rod(...trim, [-0.138, 2.91, -5.95], [-0.157, 2.91, -5.95], 0.079, 0.063, 10);
  b.rod(...metal, [-0.157, 2.91, -5.95], [-0.177, 2.91, -5.95], 0.042, 0.026, 6);
  for (const v of [0, 0.16, 0.54, 0.91]) {
    const z = -5.62 + v * 2.55,
      y = 1.908 - v * 0.199,
      r = 0.17 + 0.159 * v;
    b.rod(steel, 11, [0, y, z], [0, y - 0.002, z + 0.021], r, r + 0.002, 14, false);
  }
  for (const i of [-1, 1]) {
    b.rod(...metal, [i * 0.105, 1.77, -5.67], [i * 0.13, 1.298, -5.33], 0.021, 0.017, 6, false);
    b.rod(...metal, [i * 0.161, 1.775, -5.07], [i * 0.13, 1.298, -5.33], 0.021, 0.017, 6, false);
  }
  b.rod(...metal, [0, 1.592, -4.04], [0, 1.157, -4.26], 0.022, 0.013, 6, true);
}

function engines(b, lod) {
  const fine = lod === 0,
    far = lod === 2;
  if (far) {
    fairing(
      b,
      0,
      [
        [-1.77, 2.48, 0.43, 0.15],
        [0, 2.636, 0.691, 0.379],
        [1.04, 2.58, 0.18, 0.17],
      ],
      6,
      ivory,
    );
    return;
  }
  fairing(
    b,
    0,
    [
      [-1.954, 2.4, 0.14, 0.091],
      [-0.883, 2.571, 0.471, 0.29],
      [0, 2.714, 0.393, 0.354],
      [0.56, 2.48, 0.31, 0.253],
    ],
    fine ? 12 : 8,
    ivory,
  );
  for (const s of [-1, 1]) {
    const x = s * 0.492;
    fairing(
      b,
      x,
      [
        [-1.864, 2.467, 0.076, 0.103],
        [-1.151, 2.531, 0.285, 0.285],
        [0.189, 2.589, 0.314, 0.318],
        [0.86, 2.61, 0.261, 0.274],
        [1.11, 2.648, 0.202, 0.216],
      ],
      fine ? 14 : 8,
      ivory,
    );
    const n = fine ? 15 : 7;
    b.rod(...metal, [x, 2.637, 1.05], [x, 2.654, 1.14], 0.222, 0.219, n, false);
    b.disc(decal, 10, 12, x, 2.654, 1.143, 0.221, 0, 0, 0, n);
    if (fine) {
      b.rod(...metal, [x, 2.654, 1.14], [x, 2.654, 1.192], 0.053, 0.025, 10);
      b.rod(...metal, [x, 2.654, 1.106], [x, 2.654, 1.14], 0.232, 0.224, 18, false);
    }
    b.rod(...trim, [x, 2.565, -1.097], [x + s * 0.074, 2.673, -1.74], 0.217, 0.15, n, false);
    b.disc(decal, 10, 12, x + s * 0.074, 2.673, -1.745, 0.151, 0, pi, 0, n);
    b.panel(decal, 10, 13, s * 0.813, 2.584, -0.389, 0.644, 0.224, 0, s * rad);
    if (!fine) continue;
    b.rod(...metal, [x + s * 0.071, 2.66, -1.698], [x + s * 0.074, 2.673, -1.744], 0.161, 0.158, n, false);
    for (const z of [-0.79, 0.101, 0.429]) {
      const r = z < 0 ? 0.304 : 0.317;
      b.rod(0x958b79, 11, [x, 2.578, z], [x, 2.578, z + 0.016], r, r, 16, false);
    }
    b.rod(...rubber, [s * 0.761, 2.214, -1.534], [s * 0.765, 2.28, 1.32], 0.019, 0.019, 5, false);
    b.box(...ivory, s * 0.741, 2.272, -1.301, 0.096, 0.046, 0.437);
    // Flush thermal grille surrounds and paired access fasteners.
    for (const side of [-1, 1]) {
      b.box(...metal, s * 0.803, 2.584, -0.389 + side * 0.32, 0.027, 0.233, 0.018);
      b.box(...metal, s * 0.798, 2.584 + side * 0.103, -0.389, 0.039, 0.019, 0.64);
    }
    b.box(0xe84426, 8, s * 0.794, 2.296, -1.372, 0.045, 0.068, 0.086);
  }
  b.rod(...trim, [0, 2.501, -1.41], [0, 3.019, -1.751], 0.041, 0.01, 6);
  b.rod(...metal, [0, 2.62, -1.42], [0, 2.734, -1.761], 0.041, 0.01, 6);
}

function undercarriage(b, lod) {
  const fine = lod === 0,
    far = lod === 2;
  for (const s of [-1, 1]) {
    const x = s * 0.961;
    if (far)
      fairing(
        b,
        x,
        [
          [-0.361, 0.773, 0.059, 0.058],
          [0.731, 0.842, 0.269, 0.281],
          [1.32, 0.853, 0.039, 0.041],
        ],
        5,
        paint,
      );
    else {
      fairing(
        b,
        x,
        [
          [-0.516, 0.804, 0.013, 0.02],
          [-0.179, 0.795, 0.171, 0.142],
          [0.57, 0.802, 0.243, 0.228],
          [1.034, 0.831, 0.229, 0.214],
          [1.344, 0.871, 0.131, 0.129],
          [1.423, 0.867, 0.012, 0.025],
        ],
        fine ? 12 : 6,
        paint,
      );
      b.rod(...metal, [s * 0.834, 1.134, 0.146], [s * 1.108, 0.872, 0.266], 0.036, 0.036, fine ? 7 : 4, false);
      b.box(s > 0 ? 0x13d896 : 0xff2421, s > 0 ? 12 : 8, s * 1.196, 0.883, 0.552, 0.047, 0.059, 0.104);
      if (fine) {
        b.rod(gold, 6, [s * 1.202, 0.797, 0.558], [s * 1.193, 0.819, 0.989], 0.013, 0.013, 6, false);
        b.rod(gold, 6, [s * 1.202, 0.797, 0.558], [s * 1.132, 0.807, -0.169], 0.013, 0.013, 6, false);
        b.rod(...trim, [s * 0.542, 0.742, 0.827], [s * 0.934, 0.341, 0.793], 0.045, 0.029, 6, true);
        b.rod(...trim, [s * 0.609, 0.798, 0.223], [s * 0.934, 0.341, 0.793], 0.045, 0.026, 6, true);
      }
    }
  }
  const n = fine ? 15 : far ? 5 : 8;
  for (const [x, z, r, y] of [
    [-0.957, 0.827, 0.213, 0.589],
    [0.957, 0.827, 0.213, 0.589],
    [0, -2.383, 0.164, 1.214],
  ]) {
    const s = Math.sign(x) || 1;
    b.rod(...metal, [x, y + 0.153, z], [x, r, z], 0.059, 0.038, fine ? 8 : 4, false);
    for (let j = 0; j < (fine && x ? 2 : 1); j++) {
      const w = fine ? 0.118 : 0.223;
      const a = x + (fine && x ? (0.076 - j * 0.149) * s : 0);
      b.rod(...rubber, [a - w / 2, r, z], [a + w / 2, r, z], r, r, n);
      if (!far)
        for (const t of fine ? [-1, 1] : [s]) {
          b.disc(decal, 4, 10, a + t * (w / 2 + 0.002), r, z, r * 0.977, 0, t * rad, 0, n);
          b.rod(0xaaa9a4, 11, [a + t * (w / 2 + 0.002), r, z], [a + t * (w / 2 + 0.023), r, z], r * 0.52, r * 0.47, n, false);
          b.disc(decal, 11, 8, a + t * (w / 2 + 0.026), r, z, r * 0.487, 0, t * rad, 0, n);
        }
    }
  }
  if (far) return;
  b.rod(...trim, [0, 1.521, -3.31], [0, 0.497, -2.379], 0.056, 0.033, fine ? 6 : 4);
  if (fine) b.rod(...trim, [0, 0.592, 0.41], [0, 0.269, 0.306], 0.029, 0.015, 5);
  const count = fine ? 12 : 6;
  for (const s of [-1, 1]) {
    const x = 0.119 * s;
    b.rod(...trim, [x, 0.663, 2.206], [x, 0.728, 2.412], 0.119, 0.094, count, false);
    if (fine) b.rod(...metal, [x, 0.728, 2.403], [x, 0.728, 2.435], 0.103, 0.09, count, false);
    b.disc(0xffebbd, 7, -1, x, 0.728, fine ? 2.436 : 2.415, 0.087, 0, 0, 0, count);
  }
  if (fine) {
    b.rod(...trim, [0, 0.66, 2.118], [0, 0.727, 2.38], 0.146, 0.099, 10);
    const x = 0.957;
    for (const s of [-1, 1]) {
      b.rod(...trim, [s * x, 0.662, 0.827], [s * x, 0.463, 0.827], 0.086, 0.072, 9);
      b.rod(...metal, [s * x, 0.456, 0.827], [s * x, 0.287, 0.827], 0.062, 0.061, 8);
      b.rod(...metal, [s * x, 0.329, 0.827], [s * (x + 0.066), 0.208, 0.837], 0.039, 0.033, 6);
    }
    b.rod(...trim, [0, 1.143, -2.383], [0, 0.661, -2.383], 0.09, 0.057, 8);
    b.rod(...metal, [0, 0.677, -2.383], [0, 0.438, -2.383], 0.064, 0.056, 8);
  }
}

function rotors(b, lod) {
  const fine = lod === 0,
    far = lod === 2;
  const mast = (mat, y, h, r, t) => b.rod(...mat, [0, y, 0], [0, y + h, 0], r, t, fine ? 13 : far ? 5 : 7);
  mast(trim, 2.936, 0.647, 0.131, 0.086);
  if (!far) {
    mast(metal, 2.951, 0.18, 0.304, 0.168);
    mast(trim, 3.18, 0.065, 0.229, 0.242);
    if (fine) mast(metal, 3.25, 0.039, 0.24, 0.231);
    mast(metal, 3.307, 0.231, 0.101, 0.107);
  }
  b.rotor(1);
  if (!far) mast(trim, 3.471, 0.166, 0.181, 0.197);
  if (fine) {
    mast(metal, 3.636, 0.086, 0.206, 0.148);
    mast(trim, 3.715, 0.047, 0.131, 0.076);
  }
  for (let i = 0; i < mainBlades; i++) {
    const a = (i * 2 * pi) / mainBlades + mainAngle;
    function spar(mat, r1, r2, width, height) {
      const r = (r1 + r2) / 2;
      b.box(...mat, r * cos(a), mainHub[1] - 0.017 * r, -r * sin(a), r2 - r1, height, width, 0, a, -0.017);
    }
    if (fine) {
      spar(trim, 0.146, 0.524, 0.168, 0.124);
      spar(metal, 0.364, 0.631, 0.137, 0.113);
      const at = (r, h, offset = 0) => [r * cos(a) + offset * sin(a), h, -r * sin(a) + offset * cos(a)];
      b.rod(...metal, at(0.304, 3.487), at(0.304, 3.65), 0.052, 0.061, 7);
      b.rod(...metal, at(0.165, 3.266, 0.113), at(0.435, 3.545, 0.114), 0.019, 0.017, 5, false);
      b.rod(...trim, at(0.424, 3.534), at(0.435, 3.545, 0.133), 0.027, 0.019, 5, false);
    }
    spar(rubber, fine ? 0.569 : 0, far ? 5.08 : 4.928, 0.207, 0.048);
    if (!far) spar([gold, 6], 4.928, 5.08, 0.207, 0.048);
    if (fine) spar([white, 1], 4.792, 4.85, 0.21, 0.051);
  }
  b.rotor(2);
  const [x, y, z] = tailHub;
  if (!far) b.rod(...metal, tailHub, [x + 0.105, y, z], 0.111, 0.067, fine ? 10 : 5);
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * pi) / 5 + 0.73;
    function blade(mat, start, end) {
      const r = (start + end) / 2;
      b.box(...mat, x, y + r * cos(a), z + r * sin(a), 0.033, end - start, 0.097, a);
    }
    blade(rubber, 0, far ? 0.698 : 0.598);
    if (fine) {
      blade(ivory, 0.598, 0.629);
      blade([0xba2c20, 1], 0.629, 0.664);
      blade(ivory, 0.664, 0.698);
    } else if (!far) blade(ivory, 0.598, 0.698);
  }
  b.rotor(0);
}

export function rotorcraft(b, lod) {
  hull(b, lod);
  for (const s of [-1, 1]) cabin(b, lod, s);
  tail(b, lod);
  engines(b, lod);
  undercarriage(b, lod);
  rotors(b, lod);
}
