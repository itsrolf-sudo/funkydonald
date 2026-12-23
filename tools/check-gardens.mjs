// Run with node tools/check-gardens.mjs. No rendering context required.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { gardenPlan } from "../src/gardenPlan.js";
import { gardens } from "../src/gardens.js";
import { height } from "../src/land.js";
for (const [asset, width, height] of [
  ["parterres", 1280, 2560],
  ["botanical", 2048, 2048],
]) {
  const buf = readFileSync("dist/assets/" + asset + ".ktx2");
  assert.equal(buf.readUint32LE(20), width);
  assert.equal(buf.readUint32LE(24), height);
  assert(buf.readUint32LE(40) >= 11);
  const fallback = readFileSync("dist/assets/" + asset + "-lite.webp");
  assert.equal(fallback.toString("ascii", 8, 12), "WEBP");
}
for (const dc of [true, false]) {
  const parent = new T.Group(),
    camera = new T.PerspectiveCamera(38, 1.8, 0.05, 3500);
  const walls = [];
  const plan = gardenPlan(dc);
  parent.position.set(...(dc ? [0, 2, 0] : [54, 1, 64]));
  const update = gardens(
    parent,
    (m) => m,
    dc,
    camera,
    (...w) => walls.push(w),
  );
  parent.updateMatrixWorld(true);
  const root = parent.children[0],
    center = root.getWorldPosition(new T.Vector3());
  const leaves = root.getObjectByName("Botanical borders");
  const channels = root.children.filter((m) => m.geometry?.attributes.flow);
  assert.equal(channels.length, dc ? 2 : 3);
  assert(leaves.isInstancedMesh);
  assert.equal(
    leaves.geometry.attributes.finish.count,
    leaves.instanceMatrix.count,
  );
  const marble = root.getObjectByName("Coral fountain");
  for (const [i, [x, z, r]] of plan.springs.entries()) {
    const world = channels[i].getWorldPosition(new T.Vector3());
    assert.equal(world.y, height(world.x, world.z));
    assert.equal(world.x, x + center.x);
    assert.equal(world.z, z + center.z);
    assert(walls.some(([a, b, w, d]) => a === x && b === z && w > r && d > r));
    camera.position.copy(world).add(new T.Vector3(0, 1.64, 5));
    camera.lookAt(world);
    camera.updateMatrixWorld();
    for (const bank of [0, 1e6, 0]) {
      update(3, camera.position, { bank });
      assert.equal(channels[i].visible, !(dc && bank >= 1e6));
      assert.equal(channels[i].castShadow, false);
      if (marble && i === 0)
        assert.equal(
          marble.geometry.attributes.finish.array.every((k) => k === 8),
          bank >= 1e6,
        );
      assert(leaves.count <= leaves.instanceMatrix.count);
    }
  }
  for (let i = 0; i < 40; i++) {
    camera.position
      .copy(center)
      .add(new T.Vector3(Math.cos(i) * 36, 2, Math.sin(i) * 36));
    camera.lookAt(center);
    camera.updateMatrixWorld();
    update(i, camera.position, { bank: 0 });
    for (let k = 0; k < leaves.count; k++) {
      const a = leaves.geometry.attributes.finish;
      assert(a.getX(k) >= 0 && a.getX(k) < 15 && a.getY(k) > 0);
    }
  }
  update(4, center, { underground: true });
  assert(!root.visible);
  console.log(
    dc ? "Washington" : "Palm Beach",
    channels.length,
    "fountains,",
    leaves.instanceMatrix.count,
    "botanical instances passed",
  );
}
