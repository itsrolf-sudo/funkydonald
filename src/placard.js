import * as T from "three";

// The sign, thumb and curled fingers live on joint 13, from the wrist up.
// These measurements also define the right arm's inverse-kinematics target.
export const grip = [0.346, 1.214, 0.302];
const x = 0.346,
  y = 1.27,
  z = 0.376;
const hide = 0xffffff;
const sphere = new T.SphereGeometry(1, 7, 5);

function hand(b, lod) {
  if (lod === 2) {
    b.box(hide, 1, x, y, z - 0.017, 0.117, 0.121, 0.11);
    return;
  }
  b.rod(
    hide,
    1,
    grip,
    [x + 0.019, y, z - 0.014],
    0.041,
    0.056,
    lod ? 5 : 8,
    false,
  );
  if (lod) {
    b.box(hide, 1, x + 0.008, y, z + 0.009, 0.096, 0.095, 0.081);
    return;
  }
  b.stamp(sphere, hide, 1, x + 0.028, y, z - 0.009, 0.038, 0.067, 0.054, -0.2);
  // Fingers wrap across the front of the stake, the thumb opposes on the back.
  for (let j = 0; j < 4; j++) {
    const h = y + 0.033 - 0.021 * j,
      depth = z + 0.032 - 0.003 * j;
    const knuckle = [x + 0.043, h, depth - 0.012],
      phalanx = [x - 0.009, h - 0.003, depth + 0.003];
    b.rod(
      hide,
      1,
      [x + 0.047, h - 0.007, z - 0.024],
      knuckle,
      0.013,
      0.0135,
      6,
      false,
    );
    b.rod(hide, 1, knuckle, phalanx, 0.0134, 0.0116, 6, false);
    b.rod(
      hide,
      1,
      phalanx,
      [x - 0.034 + 0.003 * j, h - 0.009, z + 0.002],
      0.0118,
      0.0098,
      6,
    );
  }
  b.rod(
    hide,
    1,
    [x + 0.014, y - 0.012, z - 0.047],
    [x - 0.039, y + 0.033, z - 0.017],
    0.022,
    0.0145,
    7,
  );
  b.rod(
    hide,
    1,
    [x - 0.039, y + 0.031, z - 0.018],
    [x - 0.035, y + 0.056, z + 0.019],
    0.015,
    0.0115,
    6,
  );
}

const sizes = [1.275, 1.21, 1.323, 1.17, 1.34];
const heights = [2.314, 2.27, 2.357, 2.283, 2.341];
const stake = 0xa47242;
const paper = 0xffffff;
const tin = 0xd6d1bb;
export function placard(b, id, lod) {
  b.part(13);
  const w = sizes[id],
    h = w * 0.5,
    cy = heights[id],
    cz = z + 0.034;
  const lo = cy - h / 2,
    hi = cy + h / 2,
    top = hi - 0.085;
  const back = 5 + [0, 1, 2, 0, 1][id];
  // An actual cut pine lath goes behind each panel.
  b.box(stake, 0, x, (top + 0.736) / 2, z, 0.045, top - 0.736, 0.044);
  hand(b, lod);
  if (lod === 2) {
    b.panel(paper, 0, 16 + id, x, cy, cz + 0.008, w, h);
    b.panel(paper, 0, 16 + back, x, cy, cz - 0.008, w, h, 0, Math.PI);
    return;
  }
  const nx = lod ? 3 : 8,
    ny = lod ? 1 : 4;
  const rows = [];
  for (let j = 0; j <= ny; j++) {
    const v = j / ny,
      row = [];
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        k = 2 * u - 1,
        r = 2 * v - 1;
      const curl =
        k * k * (0.027 * Math.sin(id * 2.7 + 1) + 0.014 * r + 0.016 * k);
      const corner = Math.abs(k * r);
      const px =
        x +
        w * (u - 0.5) -
        k * corner ** 6 * (0.011 + 0.005 * Math.sin(id + j));
      const py =
        lo +
        v * h +
        0.005 * Math.sin(i * 7 + id + 0.7 * v) * Math.abs(k) -
        r * corner ** 5 * 0.008;
      const pz = cz + curl + 0.006 * Math.sin(k * 10) * Math.abs(k);
      row.push([
        [px, py, pz + 0.009, u, v],
        [px, py, pz - 0.009, 1 - u, v],
      ]);
    }
    rows.push(row);
  }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = rows[j][i],
        d = rows[j + 1][i],
        c = rows[j + 1][i + 1],
        f = rows[j][i + 1];
      b.quad(paper, 0, a[0], f[0], c[0], d[0], 16 + id);
      b.quad(paper, 0, f[1], a[1], d[1], c[1], 16 + back);
      // Warm laminated end grain and worn dark lower edge.
      if (!i) b.quad(0xae8b5a, 0, a[1], a[0], d[0], d[1]);
      if (i === nx - 1) b.quad(0xcfa676, 0, f[0], f[1], c[1], c[0]);
      if (!j) b.quad(0x76502c, 0, a[1], f[1], f[0], a[0]);
      if (j === ny - 1) b.quad(0xe7c79c, 0, d[0], c[0], c[1], d[1]);
    }
  if (lod) return;
  // Splits and highlights along the pole, nail heads, tape wrapped over
  // the cleat. Nothing is coplanar with the artwork.
  for (let i = 0; i < 7; i++) {
    const sy = 0.78 + 0.208 * (i % 5),
      vx = x + 0.017 * Math.sin(i * 1.74);
    const length = 0.13 + 0.08 * Math.cos(id + i * 2.2);
    const c = i % 2 ? 0xd3a775 : 0x69492f;
    for (const s of [-1, 1]) {
      const f = z + s * 0.02235;
      b.tri(
        c,
        0,
        [vx - s * 0.0016, sy, f],
        [vx + s * 0.002, sy + 0.006, f],
        [vx + 0.002, sy + length, f],
      );
    }
  }
  for (const py of [lo + 0.072, top - 0.062]) {
    b.box(0xe0c89e, 0, x, py, z - 0.024, 0.064, 0.05, 0.005, 0, 0, 0.025);
    for (const s of [-1, 1]) {
      const edges = [
        [x + s * 0.026, py - 0.024, z - 0.026],
        [x + s * 0.107, py - 0.019, z + 0.018],
        [x + s * 0.112, py + 0.025, z + 0.019],
        [x + s * 0.026, py + 0.026, z - 0.026],
      ];
      b.quad(0xd7bb88, 0, ...(s > 0 ? edges.reverse() : edges));
    }
    b.rod(tin, 8, [x, py, z - 0.027], [x, py, z - 0.031], 0.009, 0.007, 7);
    b.box(0xa9977d, 8, x, py, cz + 0.01, 0.019, 0.003, 0.003, 0, 0, -0.13);
  }
  b.box(0x65462a, 0, x, lo - 0.009, z + 0.021, 0.041, 0.019, 0.004);
}

export function placardSilhouette(b, id) {
  b.part(13);
  b.box(0xffffff, 0, x, 1.39, z, 0.046, 1.306, 0.045);
  b.box(
    0xffffff,
    0,
    x,
    heights[id],
    z + 0.034,
    sizes[id],
    sizes[id] * 0.5,
    0.022,
  );
}
