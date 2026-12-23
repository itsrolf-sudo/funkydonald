// Run from the repo root with node tools/check-fleet.mjs.
import * as T from "three";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { berths, westPad, loadFleet } from "../src/fleet.js";
import { estate } from "../src/estate.js";
import { washington } from "../src/dc.js";
import { height } from "../src/land.js";

await loadFleet(async (name) => {
  const data = readFileSync("dist/assets/" + name);
  const [w, h] = name === "motorcade.ktx2" ? [1024, 1024] : [1152, 768];
  assert.equal(data.readUInt32LE(20), w);
  assert.equal(data.readUInt32LE(24), h);
  assert.equal(data.readUInt32LE(40), 11);
  assert.equal(
    readFileSync("dist/assets/" + name.replace(".ktx2", "-lite.webp")).toString(
      "ascii",
      8,
      12,
    ),
    "WEBP",
  );
  return new T.Texture();
});

const variants = new Map();
function verify(vehicle, air, level) {
  const g = vehicle.geometry,
    key = (air ? "aircraft" : "car") + level;
  const count = Math.min(g.drawRange.count, g.index.count);
  assert.equal(g.groups.length, 0);
  assert(count / 3 < (air ? [7300, 2200, 580] : [8300, 1950, 400])[level]);
  if (variants.has(key)) return assert.equal(g, variants.get(key));
  variants.set(key, g);
  const { position, normal, fleetFlags } = g.attributes;
  const moving = new Set(),
    art = new Set();
  let minY = Infinity;
  for (let i = 0; i < count; i++) {
    const j = g.index.getX(i);
    assert(j < position.count);
    const n = new T.Vector3().fromBufferAttribute(normal, j);
    assert(Math.abs(n.length() - 1) < 0.004);
    const v = new T.Vector3().fromBufferAttribute(position, j);
    minY = Math.min(minY, v.y);
    const part = fleetFlags.getY(j);
    moving.add(part);
    if (air) {
      // Conservative culling sphere including both moving tips.
      const bound = g.boundingSphere;
      if (part === 1) v.set(0, v.y, Math.hypot(v.x, v.z));
      if (part === 2)
        v.set(v.x, 2.91, -5.95 - Math.hypot(v.y - 2.91, v.z + 5.95));
      assert(v.distanceTo(bound.center) < bound.radius);
    }
    art.add(fleetFlags.getZ(j) - 1);
  }
  assert(minY >= -0.003 && minY < 0.05);
  if (!level)
    for (const tile of air
      ? [0, 1, 2, 12, 13, 15]
      : [0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14])
      assert(art.has(tile), key + " missing tile " + tile);
  assert.deepEqual(moving, air ? new Set([0, 1, 2]) : new Set([0]));
  console.log(key, count / 3, "triangles");
}
function shadow(mesh) {
  const g = mesh.geometry;
  const beauty = { ...g.drawRange };
  mesh.onBeforeShadow();
  assert.deepEqual(g.drawRange, g.userData.shadowRange);
  assert.equal(g.drawRange.start + g.drawRange.count, g.index.count);
  mesh.onAfterShadow();
  assert.deepEqual(g.drawRange, beauty);
}

for (const dc of [true, false]) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera();
  const site = dc
    ? washington(scene, (m) => m, cam)
    : estate(scene, (m) => m, null, cam);
  const cars = [],
    state = { bank: 5e7, chapter: 2, scrutiny: 0 };
  scene.traverse((m) => {
    if (m.geometry?.attributes.fleetFlags) cars.push(m);
  });
  assert.equal(cars.length, 3);
  const air = cars[2];
  const update = (t) => {
    cam.updateMatrixWorld();
    site.update(1 / 60, t, cam.position, state);
    scene.updateMatrixWorld(true);
  };
  for (let i = 0; i < 3; i++) {
    const [x, y, z] = berths[(dc ? 0 : 3) + i],
      car = cars[i];
    const position = new T.Vector3();
    for (const [lod, dist] of [
      [0, 4],
      [1, 14],
      [2, 36],
    ]) {
      cam.position.set(x, y, z + dist);
      update(18);
      assert(car.visible);
      car.getWorldPosition(position);
      assert(
        Math.abs(position.x - x) < 1e-4 && Math.abs(position.z - z) < 1e-4,
      );
      assert(
        Math.abs(
          position.y - height(x, z) - (i === 2 ? (dc ? 0.066 : 0.112) : 0),
        ) < 1e-4,
      );
      verify(car, i === 2, lod);
      if (i === 2) shadow(air);
      else assert(!car.castShadow);
    }
  }
  shadow(scene.getObjectByName("Box hedges and ornamental trees"));
  cam.position.set(dc ? 56 : 54, 3, dc ? -109 : 65);
  update(18);
  if (dc) {
    // Main rotor radius plus a safety margin against the west facade.
    assert(Math.hypot(39.8 - westPad[0], -117.26 - westPad[1]) > 5.4);
    assert(site.walls.some((w) => w.x === westPad[0] && w.z === westPad[1]));
  } else {
    state.bank = 0;
    update(18);
    assert(air.position.y > 16);
    state.bank = 5e7;
    // The two phase frequencies repeat together after 1000*pi seconds.
    let crossings = 0;
    for (let i = 0; i < 32000; i++) {
      update((i * Math.PI) / 32);
      const { x, y, z } = air.position;
      if (Math.abs(x) < 9 && Math.abs(z + 3) < 9) {
        crossings++;
        assert(y > 23.71, "tower clearance");
      }
    }
    assert(crossings > 0);
  }
}
assert.equal(variants.size, 6);
console.log(
  "Fleet placements, mesh sharing, markings, shadow ranges and flight clearances passed.",
);
