// Run from the repository root with node tools/check-protest.mjs.
import * as T from "three";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { demonstration, loadPlacards } from "../src/protest.js";
import { grip } from "../src/placard.js";
import { stride } from "../src/crowdMotion.js";
import { height } from "../src/land.js";

await loadPlacards(async (name) => {
  const bytes = readFileSync("dist/assets/" + name);
  assert.equal(bytes.readUInt32LE(20), 1024);
  assert.equal(bytes.readUInt32LE(24), 1024);
  assert.equal(bytes.readUInt32LE(40), 11);
  assert.equal(
    readFileSync("dist/assets/placards-lite.webp").toString("ascii", 8, 12),
    "WEBP",
  );
  return new T.Texture();
});
const root = new T.Group();
root.position.y = 2;
const show = demonstration(root, (m) => m);
assert.equal(root.children.length, 1);
const mesh = root.children[0],
  g = mesh.geometry;
root.updateMatrixWorld();
const shader = { vertexShader: "", fragmentShader: "", uniforms: {} };
mesh.material.onBeforeCompile(shader, {});
const table = shader.uniforms.castPose.value;
assert.equal(table.image.height, 5);
assert(shader.uniforms.placards.value.isTexture);
const row = table.image.data;
const player = new T.Vector3(65, 2, -90);
for (const [state, expected] of [
  [{ chapter: 2 }, false],
  [{ scrutiny: 2 }, true],
  [{ bank: 9999 }, false],
  [{ bank: 10000 }, true],
  [{ bank: 10000, underground: true }, false],
  [{ chapter: 1 }, true],
]) {
  show(0, player, state, false);
  assert.equal(mesh.visible, expected);
}
const first = { chapter: 1 };
show(0.1, player, first, true);
assert(!mesh.visible);
const { position, seat, crowdFlags } = g.attributes;
const headlines = new Set(),
  backs = new Set();
for (let j = 0; j < position.count; j++) {
  assert(seat.getX(j) < 5 && crowdFlags.getY(j) < 14);
  const tile = crowdFlags.getZ(j) - 1;
  if (tile >= 16) {
    assert.equal(crowdFlags.getY(j), 13);
    assert(tile < 24);
    if (tile < 21) {
      assert.equal(tile, seat.getX(j) + 16);
      headlines.add(tile);
    } else backs.add(tile);
  }
}
assert.equal(headlines.size, 5);
assert.equal(backs.size, 3);
function apply(i, k, xyz) {
  const start = i * stride * 4 + k * 12;
  return new T.Vector3(...xyz).applyMatrix4(
    new T.Matrix4().set(...row.subarray(start, start + 12), 0, 0, 0, 1),
  );
}
const elbow = [0.303, 1.089, 0.108];
for (let i = 0; i < 5; i++) {
  // Use the actual lower-leg pose to locate each marcher.
  show(1, player, first, false);
  const base = apply(i, 3, [0, 0, 0]).applyMatrix4(mesh.matrixWorld);
  assert(Math.abs(height(base.x, base.z) - base.y) < 0.003);
  player.copy(base).add(new T.Vector3(0, 0, -1.77));
  let range = Infinity,
    peak = -Infinity,
    speech = 0,
    pause = 0;
  const fixed = apply(i, 3, [-0.115, 0, 0.08]);
  for (let j = 0; j < 900; j++) {
    show(j / 60, player, first, false);
    assert(apply(i, 6, elbow).distanceTo(apply(i, 12, elbow)) < 0.00001);
    const handle = apply(i, 13, grip);
    assert(apply(i, 12, grip).distanceTo(handle) < 0.00001);
    assert(apply(i, 3, [-0.115, 0, 0.08]).distanceTo(fixed) < 0.00001);
    const jaw = apply(i, 7, [0, 1.53, 0.14]).distanceTo(
      apply(i, 9, [0, 1.53, 0.14]),
    );
    if (jaw > 0.008) speech++;
    if (jaw < 0.001) pause++;
    peak = Math.max(peak, handle.y);
    range = Math.min(range, handle.y);
  }
  assert(row.every(Number.isFinite));
  assert(peak - range > 0.29 && peak - range < 0.62);
  assert(speech > 0 && pause > 0);
}
const close = g.drawRange.count / 3;
assert(close > 4500 && close < 20000);
const saved = { ...g.drawRange };
mesh.onBeforeShadow();
assert.equal(g.drawRange.start, saved.count);
assert(g.drawRange.count > 0 && g.drawRange.count <= 5 * 140 * 3);
mesh.onAfterShadow();
assert.deepEqual(g.drawRange, saved);
player.set(65, 2, -95);
show(20, player, first, false);
const mid = g.drawRange.count / 3;
player.set(65, 2, -62);
show(21, player, first, false);
const far = g.drawRange.count / 3;
assert(!mesh.castShadow);
assert(far > 0 && far < mid && mid < close && far <= 1250);
const uploads = table.version,
  index = g.index.version;
show(21.01, player, first, false);
assert.equal(table.version, uploads);
assert.equal(g.index.version, index);
player.set(65, 2, 30);
show(22, player, first, false);
assert(!mesh.visible);
assert.equal(table.version, uploads);
console.log(
  "Placards, five grips, planted feet, chanting, campaign gates, LODs and shadow budget passed.",
  { close, mid, far },
);
