// Each foundation has a level interior, then a smooth skirt into the meadow.
// Rectangle order: west, east, north, south, floor.
export const foundations = [
  [31, 123, -153, -83, 2],
  [20, 166, 37, 99, 1],
  [31, 85, 110, 158, 0],
  [110, 163, -54, -7, 0],
  [-118, -64, 37, 89, 0],
  [-94, -32, 110, 158, 0],
  [-166, -120, -83, -35, 0],
  [-196, -138, 37, 94, 0],
];
export function district(x, z, r = 0) {
  if (x < -196 - r || x > 166 + r || z < -153 - r || z > 158 + r) return -1;
  for (let i = 0; i < foundations.length; i++) {
    const f = foundations[i];
    if (x >= f[0] - r && x <= f[1] + r && z >= f[2] - r && z <= f[3] + r)
      return i;
  }
  return -1;
}
export function landscaped(x, z, h) {
  if (x < -208 || x > 178 || z < -165 || z > 170) return h;
  let best = 12,
    base = 0;
  for (let i = 0; i < foundations.length; i++) {
    const f = foundations[i],
      d = Math.max(0, f[0] - x, x - f[1], f[2] - z, z - f[3]);
    if (d >= best) continue;
    base = i === 1 ? 1 - 0.5 * Math.min(1, Math.max(0, x - 88)) : f[4];
    if (!d) return base;
    best = d;
  }
  if (best === 12) return h;
  const u = best / 12;
  return base + (h - base) * u * u * (3 - 2 * u);
}
export function refuge(x, z) {
  if (x > 35 && x < 77 && z > -125 && z < -86) return "White House";
  if (x > 20 && x < 88 && z > 37 && z < 98) return "Mar-a-Lago";
  return "";
}
// Frozen AABBs use a 6 m grid. Moving doors and platforms are queried separately.
const grid = new Map(),
  key = (i, j) => i * 10000 + j,
  cell = (v) => Math.floor(v / 6);
const none = [];
let platforms = [],
  vaultFloor = null;
export function installBuildings(places, extra = []) {
  grid.clear();
  platforms = places.flatMap((g) => g.platforms || []);
  vaultFloor = places.find((g) => g.vaultHeight)?.vaultHeight;
  for (const b of [...places.flatMap((g) => g.walls || []), ...extra]) {
    if (![b.x, b.z, b.y, b.w, b.d, b.h].every(Number.isFinite))
      throw Error("Invalid wall " + JSON.stringify(b));
    const w = b.w / 2 + 0.75,
      d = b.d / 2 + 0.75;
    for (let i = cell(b.x - w); i <= cell(b.x + w); i++)
      for (let j = cell(b.z - d); j <= cell(b.z + d); j++) {
        const id = key(i, j);
        if (!grid.has(id)) grid.set(id, []);
        grid.get(id).push(b);
      }
  }
}
const near = (x, z) => grid.get(key(cell(x), cell(z))) || none;
export function obstruction(x, y, z, r = 0.13) {
  for (const b of near(x, z))
    if (
      !b.disabled &&
      y >= b.y - r &&
      y < b.y + b.h + r &&
      Math.abs(x - b.x) < b.w * 0.5 + r &&
      Math.abs(z - b.z) < b.d * 0.5 + r
    )
      return true;
  return false;
}
export function pushOut(p, v, r) {
  for (const b of near(p.x, p.z)) {
    if (b.disabled || p.y >= b.y + b.h - 0.02 || p.y + 1.38 < b.y) continue;
    const dx = p.x - b.x,
      dz = p.z - b.z;
    const a = b.w * 0.5 + r - Math.abs(dx),
      c = b.d * 0.5 + r - Math.abs(dz);
    if (a <= 0 || c <= 0) continue;
    const axis = a < c ? "x" : "z",
      sign = Math.sign(a < c ? dx : dz) || 1;
    p[axis] += sign * Math.min(a, c);
    if (v[axis] * sign < 0) v[axis] = 0;
  }
}
export function walkable(x, z, y, base) {
  if (y < -5 && x > 36 && x < 72 && z > 47 && z < 81 && vaultFloor)
    return vaultFloor(x, z);
  for (const b of platforms) {
    if (
      !b.disabled &&
      y >= b.top - 0.31 &&
      b.top > base &&
      Math.abs(x - b.x) <= b.w * 0.5 + 0.08 &&
      Math.abs(z - b.z) <= b.d * 0.5 + 0.08
    )
      base = b.top;
  }
  return base;
}
