// Static occluder voxelisation for tools/residence_lighting.py. Coordinates
// in metres match the residenceLight grid in the runtime shader.
import { depthProjector } from "./floor-depth.mjs";
import * as T from "three";
import { estate } from "../src/estate.js";
import { washington } from "../src/dc.js";
const W = 160,
  D = 112,
  H = 24;
// Project the static triangles along two directions. Store the height
// of the nearest surface over the floor and the first blocker looking
// back towards the sun. Three samples per axis resolve thin chair legs.
const floorMaps = [],
  lightMaps = [];
function ceilingLamps(dc) {
  if (dc)
    return [
      [0, 3.74, -3.67],
      [-13.5, 3.37, -4],
      [-8.5, 3.29, 0.29],
      [8.5, 3.37, -5],
      [13.48, 3.37, -3.84],
      ...[-10, 0, 10].map((x) => [x, 3.55, 2.5]),
      [-13, 3.37, 6.5],
      [-6.8, 3.11, 8.18],
      [0, 3.37, 6.59],
      ...[6.1, 10, 14].map((x) => [x, 3.37, 6.55]),
    ];
  return [
    [0, 3.38, 0],
    [0, 3.38, -5.2],
    [0, 3.38, 5.2],
    ...[-17.5, -10.5, 10.5, 17.5].flatMap((x) =>
      [-8, 0, 8].map((z) => [x, 4.25, z]),
    ),
  ];
}
const sw = (W * 2 - 2) * 3,
  sh = (D * 2 - 2) * 3;
function floorDepth(dc) {
  const triangle = depthProjector(sw, sh, dc ? 32 : 42, dc ? 18 : 24, 0, 0, 50);
  const ceiling = new Uint8Array(sw * sh).fill(255);
  const sunlight = new Uint8Array(sw * sh).fill(255);
  floorMaps.push(ceiling, sunlight);
  // Perspective shadows from each chandelier. The extra maps are only
  // intermediate data for the bake, never uploaded or stored in-game.
  const lamps = ceilingLamps(dc).map(([x, y, z]) => {
    const depth = new Uint8Array(sw * sh).fill(255);
    lightMaps.push(new Float32Array([x, y, z]), depth);
    return { x, y, z, depth };
  });
  function project(p, lamp, out) {
    const k = (lamp.y - 0.04) / (lamp.y - p.y);
    out.x = lamp.x + (p.x - lamp.x) * k;
    out.z = lamp.z + (p.z - lamp.z) * k;
    out.y = p.y;
    return out;
  }
  const P = {},
    Q = {},
    R = {};
  return (a, b, c) => {
    triangle(a, b, c, ceiling, 0, 0);
    triangle(a, b, c, sunlight, 0.294 / 0.261, -1 / 0.261);
    const top = Math.max(a.y, b.y, c.y);
    if (top > 3.94) return;
    const x0 = Math.min(a.x, b.x, c.x) - 5.5,
      x1 = Math.max(a.x, b.x, c.x) + 5.5;
    const z0 = Math.min(a.z, b.z, c.z) - 5.5,
      z1 = Math.max(a.z, b.z, c.z) + 5.5;
    for (const lamp of lamps) {
      if (
        top > lamp.y - 0.67 ||
        lamp.x < x0 ||
        lamp.x > x1 ||
        lamp.z < z0 ||
        lamp.z > z1
      )
        continue;
      triangle(
        project(a, lamp, P),
        project(b, lamp, Q),
        project(c, lamp, R),
        lamp.depth,
        0,
        0,
      );
    }
  };
}
for (const dc of [true, false]) {
  const trace = floorDepth(dc);
  const data = new Uint8Array(W * D * H);
  const scene = new T.Scene();
  const site = (dc ? washington : estate)(scene, (m) => m);
  const origin = new T.Vector3(dc ? 56 : 54, dc ? 2 : 1, dc ? -108 : 64);
  site.update(0, 0, origin, { chapter: 1, bank: 0, guests: 0, scrutiny: 0 });
  scene.updateMatrixWorld(true);
  const M = new T.Matrix4(),
    A = new T.Vector3(),
    B = A.clone(),
    C = A.clone(),
    P = A.clone(),
    Q = A.clone(),
    R = A.clone();
  function touch(a, b, c, flag) {
    const lo = Math.min(a.y, b.y, c.y),
      hi = Math.max(a.y, b.y, c.y);
    if (
      hi < 0.16 ||
      lo > 5.68 ||
      Math.min(a.x, b.x, c.x) > 24 ||
      Math.max(a.x, b.x, c.x) < -24 ||
      Math.min(a.z, b.z, c.z) > 16 ||
      Math.max(a.z, b.z, c.z) < -16
    )
      return;
    if (flag !== 2 && lo < 4.2) trace(a, b, c);
    // Ignore the ground and fine surface ornament. Sample the other
    // triangles at a higher frequency than the lighting grid.
    const steps = Math.max(
      1,
      Math.ceil(8 * Math.max(a.distanceTo(b), a.distanceTo(c))),
    );
    for (let j = 0; j <= steps; j++) {
      P.lerpVectors(a, b, j / steps);
      Q.lerpVectors(a, c, j / steps);
      const n = Math.max(1, Math.ceil(P.distanceTo(Q) * 8));
      for (let k = 0; k <= n; k++) {
        R.lerpVectors(P, Q, k / n);
        const x = Math.floor(((R.x + 24) * W) / 48),
          y = Math.floor((R.y + 0.25) * 4),
          z = Math.floor(((R.z + 16) * D) / 32);
        if (x >= 0 && x < W && y > 0 && y < H && z >= 0 && z < D)
          data[x + z * W + y * W * D] |= flag;
      }
    }
  }
  // Reflectance groups feed the two-bounce diffuse bake. Warm surfaces
  // include walnut, parquet and brass. Pale plaster and marble return sky.
  const warm = new Set([1, 5, 6, 7, 8, 14, 16, 18, 19, 22]);
  const pale = new Set([0, 2, 4, 11, 15, 20, 21]);
  scene.traverse((mesh) => {
    if (
      !mesh.isMesh ||
      mesh.parent?.userData.outdoorLighting ||
      mesh.name === "Dinner guests" ||
      mesh.material.isMeshBasicMaterial
    )
      return;
    const g = mesh.geometry,
      { position, finish } = g.attributes;
    if (!finish) return;
    for (let i = 0; i < (mesh.isInstancedMesh ? mesh.count : 1); i++) {
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(i, M);
        M.premultiply(mesh.matrixWorld);
      } else M.copy(mesh.matrixWorld);
      function vertex(j, out) {
        return out
          .fromBufferAttribute(position, g.index ? g.index.getX(j) : j)
          .applyMatrix4(M)
          .sub(origin);
      }
      const limit = Math.min(
        g.drawRange.count,
        g.index?.count ?? position.count,
      );
      for (let k = 0; k < limit; k += 3) {
        const f = finish.getX(
          finish.isInstancedBufferAttribute ? i : g.index ? g.index.getX(k) : k,
        );
        if ([10, 12, 13, 17, 23, 24].includes(f)) continue;
        touch(
          vertex(k, A),
          vertex(k + 1, B),
          vertex(k + 2, C),
          f === 9 ? 2 : warm.has(f) ? 5 : pale.has(f) ? 9 : 1,
        );
      }
    }
  });
  process.stdout.write(data);
}
for (const channel of [...floorMaps, ...lightMaps])
  process.stdout.write(new Uint8Array(channel.buffer));
