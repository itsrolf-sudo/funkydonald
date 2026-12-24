// Geometry, atlas, streaming ranges and campaign states with no GPU.
import assert from "node:assert/strict";
import * as T from "three";
import { createCivic } from "../src/civic.js";
import { marketCrash } from "../src/civicLight.js";
import { tiles } from "../src/civicTiles.js";
const root = new T.Group(),
  camera = new T.PerspectiveCamera(38, 16 / 9, 0.065, 3500);
root.position.y = 2;
const { meshes, update } = createCivic(
  root,
  (m) => m,
  camera,
  () => {},
);
const prints = new Set(),
  originals = new Map();
for (const m of meshes) {
  const g = m.geometry,
    { position, color, finish } = g.attributes;
  assert(position.array.every(Number.isFinite));
  assert(g.index.array.every((i) => i < position.count));
  assert.equal(color.count, position.count);
  for (let i = 0; i < finish.count; i++) {
    const id = finish.getX(i);
    if (id < 24) continue;
    const x = color.getX(i) * 1536,
      y = color.getY(i) * 1024;
    const tile = Object.entries(tiles).find(
      ([k, [u, v, w, h]]) =>
        (id === 26 ? k === "ticker" : x > u && x < u + w) && y > v && y < v + h,
    );
    assert(tile, "Art coordinate outside any tile");
    prints.add(tile[0]);
  }
  if (m.castShadow)
    originals.set(m, g.index.array.slice(g.userData.shadowRange.start));
}
assert.deepEqual(prints, new Set(Object.keys(tiles)));
const player = new T.Vector3();
function pose(x, z, crash = 0, w = 16 / 9, hidden = false) {
  camera.position.set(x, 3.54, z);
  camera.aspect = w;
  camera.updateProjectionMatrix();
  camera.lookAt(x, 4.27, z - 6);
  camera.updateMatrixWorld();
  update(7, player.set(x, 2, z), { crash }, hidden);
  for (const [m, outline] of originals) {
    const g = m.geometry;
    const visible = { ...g.drawRange };
    m.onBeforeShadow();
    assert.deepEqual(g.drawRange, g.userData.shadowRange);
    assert.deepEqual(g.index.array.subarray(g.drawRange.start), outline);
    m.onAfterShadow();
    assert.deepEqual(g.drawRange, visible);
  }
}
for (const aspect of [16 / 9, 2.2, 4 / 3]) {
  for (const [x, z] of [
    [99, -134],
    [102, -101],
  ]) {
    pose(x, z, 1, aspect);
    assert.equal(marketCrash.value, 1);
    const room = meshes.filter(
      (m) =>
        m.userData.zone === "room" &&
        m.visible &&
        m.geometry.drawRange.count > 0,
    );
    assert(room.length >= 1);
    assert(
      room.some((m) => m.name.includes(x === 99 ? "Rotunda" : "Trading floor")),
    );
    for (let k = 0; k < 10; k++) pose(x + 0.04 * k, z + 0.012 * k, 0, aspect);
    assert.equal(marketCrash.value, 0);
  }
}
pose(90, -30);
assert.equal(
  meshes.filter((m) => m.visible && m.userData.zone === "far").length,
  2,
);
assert(!meshes.some((m) => m.visible && m.userData.zone !== "far"));
pose(99, -121, 0, 16 / 9, true);
assert(meshes.every((m) => !m.visible));
console.log(
  "Civic room visibility, LODs, printed details, shadow ranges and market crash passed.",
);
