// Run with node tools/check-river.mjs after npm ci.
import assert from "node:assert/strict";
import * as T from "three";
import { river } from "../src/river.js";
import { setupLights } from "../src/light.js";
import { height } from "../src/land.js";
import { axis, radius, waterY, impact, end, FX } from "../src/riverbed.js";

const scene = new T.Scene();
const camera = new T.PerspectiveCamera(45, 16 / 9, 0.065, 3500);
const { instrument, csm } = setupLights(
  new T.Scene(),
  camera,
  { shadow: 1024 },
  new T.Texture(),
);
const water = await river(scene, async () => new T.Texture(), instrument, csm);
let previous = Infinity;
for (let z = impact; z < end - 4; z += 0.1) {
  const x = axis(z),
    y = waterY(z);
  assert(y < previous, "Downstream grade reversed");
  assert(y > height(x, z), "Dry river center");
  for (const sign of [-1, 1])
    assert(y < height(x + sign * (radius(z) + 1.05), z), "Uncovered bank");
  previous = y;
}

const mist =
  scene.getObjectByName("mist") || scene.children.find((o) => o.isPoints);
const falls = scene.getObjectByName("cascade");
for (const [q, budget] of [
  ["performance", 60],
  ["balanced", 128],
  ["cinematic", 216],
]) {
  camera.position.set(FX, 5, impact + 2);
  water.update(camera, camera.position, q, 720);
  assert(mist.visible && mist.geometry.drawRange.count <= budget);
  const near = falls.geometry.index.count;
  camera.position.set(0, 0.77, 4.6);
  water.update(camera, camera.position, q, 720);
  assert(!mist.visible && falls.geometry.index.count < near);
}
const timings = [];
for (let batch = 0; batch < 45; batch++) {
  const t = performance.now();
  for (let j = 0; j < 600; j++) {
    const v = j / 600;
    camera.position.set(-97 + 39 * v, 7, -187 + 72 * v);
    water.update(camera, camera.position, "cinematic", 720);
  }
  timings.push((performance.now() - t) / 600);
}
const geometries = new Set();
for (let n = 0; n <= 250; n += 5) {
  camera.position.set(FX, 7, -193 + n);
  water.update(camera, camera.position, "cinematic", 720);
  for (const o of scene.children) if (o.geometry) geometries.add(o.geometry);
}
let geometryBytes = 0;
for (const g of geometries) {
  geometryBytes += g.index?.array.byteLength || 0;
  for (const a of Object.values(g.attributes)) {
    assert(a.array.every(Number.isFinite));
    geometryBytes += a.array.byteLength;
  }
}
console.log({
  geometryBytes,
  medianUpdateMs: timings.slice(6).sort((a, b) => a - b)[19],
});
