// Voxelize the actual architecture and tell the offline solver where the
// luminaires are. Use local floor heights, z runs south, x runs east.
import { depthProjector } from "./floor-depth.mjs";
import * as T from "three";
import { createCivic } from "../src/civic.js";
import { civicLamps } from "../src/civicGrounds.js";
const root = new T.Group();
root.position.y = 2;
const { meshes } = createCivic(
  root,
  (m) => m,
  null,
  () => {},
);
root.traverse((m) => {
  if (
    [
      "Civic lanterns, benches and bollards",
      "Civic hedges and ornamental trees",
    ].includes(m.name)
  )
    meshes.push(m);
});
// Floor light in each district. The Capitol has two lateral window
// groups and a central drum. Wall Street has a single glazed light well.
const depths = [];
function district(columns, width, depth, cx, cz, rays) {
  const w = (110 * columns + 2) * 3, h = 302 * 3;
  const project = depthProjector(w, h, width, depth, cx, cz, 28);
  const maps = rays.map(() => new Uint8Array(w * h).fill(255));
  depths.push(...maps);
  return (a, b, c) => {
    for (let i = 0; i < rays.length; i++)
      project(a, b, c, maps[i], rays[i][0], rays[i][1]);
  };
}
const hill = district(3, 44, 28, 99, -132, [
  [0, 0], [.33, -.59], [-1 / .54, -.35 / .54], [1 / .54, -.35 / .54],
]);
const market = district(2, 34, 28, 102, -97, [[0, 0], [.344, -.435]]);
const mask = new Uint8Array(112 * 36 * 152);
const a = new T.Vector3(),
  b = a.clone(),
  c = a.clone(),
  d = a.clone();
const off = new T.Vector3(76, -0.25, -148),
  scale = new T.Vector3(112 / 48, 36 / 20, 152 / 66);
// Store reflectance classes beside the occupancy bit for the offline
// diffuse solve. Garden finish numbers belong to a separate palette.
const amber = new Set([5, 6, 7, 8, 14, 16, 18, 19, 22]);
const pearl = new Set([0, 2, 4, 11, 15, 20, 21]);
for (const { geometry: g, userData, name } of meshes) {
  const plants = name === "Civic hedges and ornamental trees";
  if (userData.zone === "far") continue;
  const { position, finish } = g.attributes;
  function read(v, i) {
    v.fromBufferAttribute(position, g.index.array[i]);
  }
  for (let i = 0; i < g.index.count; i += 3) {
    const f = finish.getX(g.index.array[i]);
    if (!plants && f === 27) continue;
    const surface = plants
      ? 65
      : f === 9
        ? 2
        : f === 17
          ? 4
          : f === 25
            ? 8
            : amber.has(f)
              ? 17
              : pearl.has(f)
                ? 33
                : 1;
    read(a, i);
    read(b, i + 1);
    read(c, i + 2);
    const high = Math.max(a.y, b.y, c.y);
    if (high > .095 && Math.min(a.y, b.y, c.y) < 7 && surface !== 4) {
      if (Math.min(a.z, b.z, c.z) < -116) hill(a, b, c);
      else market(a, b, c);
    }
    a.sub(off).multiply(scale);
    b.sub(off).multiply(scale);
    c.sub(off).multiply(scale);
    const steps = Math.ceil(
      1.75 * Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)),
    );
    b.sub(a);
    c.sub(a);
    if (!steps) continue;
    for (let j = 0; j <= steps; j++)
      for (let k = 0; k + j <= steps; k++) {
        d.copy(a)
          .addScaledVector(b, j / steps)
          .addScaledVector(c, k / steps);
        const x = Math.floor(d.x),
          z = Math.floor(d.z),
          y = Math.floor(d.y);
        if (x >= 0 && x < 112 && z >= 0 && z < 152 && y > 0 && y < 36) {
          mask[(y * 152 + z) * 112 + x] |= surface;
        }
      }
  }
}
process.stdout.write(mask);
for (const layer of depths) process.stdout.write(layer);
process.stdout.write(JSON.stringify(civicLamps));
