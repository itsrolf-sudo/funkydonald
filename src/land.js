import * as T from "three";

export const SUN = new T.Vector3(0.294, 0.261, -1).normalize();
export const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(x, z) {
  let n = Math.imul(x, 1597334677) ^ Math.imul(z, 3812015801);
  n = Math.imul(n ^ (n >>> 16), 2246822519);
  return ((n ^ (n >>> 13)) >>> 0) / 4294967295;
}
export function noise(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z);
  let u = x - i,
    v = z - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return (
    (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) +
    (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
  );
}
function shape(x, z) {
  const r = Math.hypot(x, z),
    n = noise(x * 0.023 + 11, z * 0.023 + 31);
  const undulation =
    5.9 * (n - 0.5) +
    1.6 * (noise(x * 0.049 + 8, z * 0.049 - 22) - 0.5) +
    3.2 * Math.sin(0.033 * z + 0.8 * Math.sin(x * 0.039)) +
    0.9 * Math.sin(x * 0.092 + z * 0.059);
  const near =
    -0.014 * x -
    0.018 * z +
    0.035 * Math.sin(x * 1.5 + z * 0.4) +
    0.02 * Math.sin(0.7 * x - 1.07 * z);
  let hills = T.MathUtils.lerp(near, undulation - 2.4, smooth(2, 26, r));
  if (r < 210) {
    const mound = (cx, cz, rx, rz, h) =>
      h * Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));
    hills +=
      mound(18, -35, 16, 9, 1.64) +
      mound(-16, -31, 15, 9, 1.18) +
      mound(4, -59, 25, 11, 2.11) +
      mound(-24, -80, 22, 13, 1.82) +
      mound(41, -84, 16, 19, 2.95);
  }
  const range = smooth(145, 520, r);
  const mass =
    noise(x * 0.0022 + 71, z * 0.0022 - 19) * 0.55 +
    noise(x * 0.0051 - 2, z * 0.0051 + 87) * 0.28 +
    noise(x * 0.011 + 23, z * 0.011 + 6) * 0.13 +
    noise(x * 0.025, z * 0.025) * 0.04;
  const ridge = range * 7.4 * (noise(x * 0.012 + 4, z * 0.008) - 0.3);
  return (
    hills +
    ridge +
    range *
      (2.2 +
        21 * Math.pow(mass, 1.65) +
        5.3 *
          Math.pow(
            1 - Math.abs(noise(x * 0.006 + 4, z * 0.006 - 7) * 2 - 1),
            3,
          )) +
    smooth(520, 1350, r) * (10 + 34 * mass)
  );
}
import {channel} from "./bridgeFloor.js";
import {sculpt,riparian} from "./riverbed.js";
import {landscaped} from "./regions.js";
export const height = (x,z) => landscaped(x,z,sculpt(x,z,channel(x,z,shape(x,z))));
export function normal(x, z) {
  const e = 0.07;
  return new T.Vector3(
    height(x - e, z) - height(x + e, z),
    2 * e,
    height(x, z - e) - height(x, z + e),
  ).normalize();
}
export function groundMesh(scene, material) {
  const N = 252,
    half = N / 2,
    axis = (i) => {
      const a = Math.abs(i);
      return Math.sign(i) * (0.53 * a + Math.pow(a / half, 4.5) * 3300);
    };
  const p = new Float32Array((N + 1) ** 2 * 3),
    norm = new Float32Array(p.length),
    uv = new Float32Array((N + 1) ** 2 * 2),
    col = new Float32Array(p.length),
    ind = [];
  const g = new T.BufferGeometry();
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = j * (N + 1) + i;
      ind.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
    }
  for (const [key, arr, size] of [
    ["position", p, 3],
    ["normal", norm, 3],
    ["uv", uv, 2],
    ["color", col, 3],
  ])
    g.setAttribute(key, new T.BufferAttribute(arr, size));
  g.setIndex(ind);
  let cx = Infinity,
    cz = Infinity;
  function update(px, pz) {
    const ox = Math.round(px / 24) * 24,
      oz = Math.round(pz / 24) * 24;
    if (ox === cx && oz === cz) return;
    cx = ox;
    cz = oz;
    for (let j = 0; j <= N; j++)
      for (let i = 0; i <= N; i++) {
        const k = j * (N + 1) + i,
          x = ox + axis(i - half),
          z = oz + axis(j - half),
          y = height(x, z),
          e = 0.33;
        p.set([x, y, z], k * 3);
        let dx = height(x - e, z) - height(x + e, z),
          dz = height(x, z - e) - height(x, z + e),
          len = Math.hypot(dx, 2 * e, dz);
        norm.set([dx / len, (2 * e) / len, dz / len], k * 3);
        uv.set([x * 0.91, z * 0.91], k * 2);
        const n =
            noise(x * 0.078, z * 0.078) * 0.65 +
            noise(x * 0.27 + 5, z * 0.27) * 0.35,
          s = smooth(0.23, 0.75, n),
          high = smooth(21, 90, y);
        const wet=riparian(x,z,.4);
        col.set(wet ? [1.05,.62,.56] :
          [
            (0.73 + 0.39 * s) * (1 + 0.15 * high),
            (0.89 + 0.22 * s) * (1 - 0.2 * high),
            0.68 + 0.13 * s + 0.18 * high,
          ],
          k * 3,
        );
      }
    for (const a of Object.values(g.attributes)) a.needsUpdate = true;
    g.computeBoundingSphere();
  }
  update(0, 0);
  const mesh = new T.Mesh(g, material);
  mesh.receiveShadow = mesh.castShadow = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return update;
}
