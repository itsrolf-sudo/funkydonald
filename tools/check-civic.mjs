// Geometry, atlas, streaming ranges and campaign states with no GPU.
import assert from "node:assert/strict";
import * as T from "three";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createCivic, readCivicInk } from "../src/civic.js";
import { arcadeEyes, marketCrash } from "../src/civicLight.js";
import { tiles } from "../src/civicTiles.js";
// Keep the moving actors and haze out of the last ten layers, which
// form two tiled, filtered paving maps. Verify the paired edge texels
// along each seam, including the four-way corners.
{
  const grid = gunzipSync(readFileSync("dist/assets/civic.bin.gz"));
  assert.equal(grid.length, 112 * 152 * 36 * 4);
  const offset = (layer, x, z) => ((layer * 152 + z) * 112 + x) * 4;
  const same = (a, b, length) =>
    assert.deepEqual(grid.subarray(a, a + length), grid.subarray(b, b + length));
  for (const [base, columns] of [[26, 3], [32, 2]]) {
    let bright = 0, shadow = 255, shafts = 0;
    for (let cell = 0; cell < 2 * columns; cell++) {
      const k = base + cell;
      if (cell < columns)
        same(offset(k, 0, 150), offset(k + columns, 0, 0), 2 * 112 * 4);
      if ((cell + 1) % columns !== 0)
        for (let z = 0; z < 152; z++)
          same(offset(k, 110, z), offset(k + 1, 0, z), 8);
      for (let p = offset(k, 0, 0); p < offset(k + 1, 0, 0); p += 4) {
        bright = Math.max(bright, grid[p]);
        shadow = Math.min(shadow, grid[p]);
        if (grid[p + 3] > 120) shafts++;
      }
    }
    assert(bright - shadow > 100 && shafts > 500, "Missing floor lighting");
  }
}
const root = new T.Group(),
  camera = new T.PerspectiveCamera(38, 16 / 9, 0.065, 3500);
root.position.y = 2;
const { meshes, update } = createCivic(
  root,
  (m) => m,
  camera,
  () => {},
);
const fittings = [];
root.traverse((m) => {
  if (m.name === "Civic lanterns, benches and bollards") fittings.push(m);
});
assert.equal(arcadeEyes.length, 12);
assert.equal(new Set(arcadeEyes.map((eye) => eye.join(","))).size, 12);
for (const [name, [x, y, w, h]] of Object.entries(tiles)) {
  assert.ok(x >= 6 && y >= 6 && x + w <= 1530 && y + h <= 1018, name);
  for (const [other, [u, v, du, dv]] of Object.entries(tiles)) {
    if (name === other) continue;
    assert(
      x + w + 12 <= u ||
        u + du + 12 <= x ||
        y + h + 12 <= v ||
        v + dv + 12 <= y,
      name + " overlaps " + other,
    );
  }
}
const prints = new Set(),
  originals = new Map();
for (const m of [...meshes, ...fittings]) {
  const g = m.geometry,
    { position, color, finish } = g.attributes;
  assert(position.array.every(Number.isFinite));
  assert(g.index.array.every((i) => i < position.count));
  assert.equal(color.count, position.count);
  assert(g.userData.civicInk);
  assert(color.normalized);
  assert.equal(
    color.array.BYTES_PER_ELEMENT,
    finish.array.includes(27) ? 2 : 1,
  );
  for (let i = 0; i < finish.count; i++) {
    const id = finish.getX(i);
    if (id < 24) continue;
    const ink = [color.getX(i), color.getY(i), color.getZ(i)];
    readCivicInk(ink, 0, id);
    const x = ink[0] * 1536,
      y = ink[1] * 1024;
    if (id < 27) {
      assert.equal(x * 2, Math.round(x * 2), "u half-texel alignment");
      assert.equal(y * 2, Math.round(y * 2), "v half-texel alignment");
    } else {
      assert(ink[2] >= 0 && ink[2] <= 1, "flag wind weight");
    }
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
// The eye crosses the distance cutoff on the way in. Through the entrance
// and against both jambs, a warm interior must remain in the colour pass.
for (const [x, z, name] of [
  [99, -137, "Rotunda"],
  [102, -104, "Trading floor"],
]) {
  for (const aspect of [16 / 9, 2.2, 4 / 3])
    for (const d of [36, 34, 24, 15, 9, 7, 6, 5, 4, 2, 1, 3, 8, 16, 28, 34]) {
      pose(x + Math.sin(d) * 0.45, z + d, 0, aspect);
      const active = meshes.find(
        (m) => m.userData.zone === "room" && m.name.includes(name),
      );
      assert.equal(active.visible, d < 35);
      // At 34 m the exchange and an office tower screen the Rotunda.
      if (name === "Rotunda" && d === 34)
        assert.equal(active.geometry.drawRange.count, 0);
      else if (d < 35) assert(active.geometry.drawRange.count > 0);
    }
}
// Looking through the inner drum at the fresco must not submit Freedom
// or the outer ribs. A turn back outside restores the exterior and the
// shadow silhouettes stay identical across both views.
const crown = meshes.find((m) => m.name.startsWith("Liberty,"));
const vault = meshes.find((m) => m.name.startsWith("Rotunda,"));
function upperView(z, targetY) {
  camera.position.set(99, 3.6, z);
  camera.lookAt(99, targetY, -137);
  camera.updateMatrixWorld();
  const room = update(7, player.copy(camera.position), { crash: 0 }, false);
  const g = crown.geometry;
  let highest = 0;
  for (let i = 0; i < g.drawRange.count; i++)
    highest = Math.max(highest, g.attributes.position.getY(g.index.getX(i)));
  return { room, highest };
}
for (let i = 0; i < 2; i++) {
  const inside = upperView(-135, 18);
  assert.equal(inside.room, 1);
  assert(inside.highest < 17);
  assert(vault.visible && vault.geometry.drawRange.count > 0);
  const outside = upperView(-118, 17);
  assert.equal(outside.room, 0);
  assert(outside.highest > 22);
}
// A sealed room can omit the other district's colour work. Check the
// transitions in both directions, including repeated visits to a single
// camera position, where a stale zero count could hide the whole facade.
for (const [name, x, z, otherX, otherZ] of [
  ["Capitol masonry", 99, -119, 102, -102],
  ["New York Stock Exchange", 102, -89, 99, -133],
]) {
  const masonry = meshes.find((m) => m.name.startsWith(name));
  for (const aspect of [4 / 3, 16 / 9, 2.2]) {
    pose(x, z, 0, aspect);
    const colour = masonry.geometry.drawRange.count;
    assert(colour > 0);
    pose(otherX, otherZ, 0, aspect);
    assert.equal(masonry.geometry.drawRange.count, 0);
    assert(masonry.visible && masonry.castShadow);
    pose(x, z, 0, aspect);
    assert.equal(masonry.geometry.drawRange.count, colour);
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
