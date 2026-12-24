// Run with node tools/check-fountain-audio.mjs from the repository root.
import assert from "node:assert/strict";
import * as T from "three";
import { gardens } from "../src/gardens.js";
import { reception } from "../src/receptions.js";
import { fountainAudio } from "../src/fountainAudio.js";
import {
  advance,
  ctx,
  requests,
  live,
  played,
  loops,
  flush,
  ramps,
} from "./mock-audio.mjs";

const identity = (m) => m;
const camera = new T.PerspectiveCamera(),
  p = new T.Vector3();
const sites = [true, false].map((dc) => {
  const root = new T.Group();
  root.position.set(...(dc ? [0, 2, 0] : [54, 1, 64]));
  const update = gardens(root, identity, dc, camera, () => {});
  const streams = root.children[0].children.filter(
    (m) => m.geometry?.attributes.flow,
  );
  assert.equal(streams.length, dc ? 2 : 3);
  const arrivals = reception(root, identity, dc, camera);
  return { fountains: update.fountains, arrivals, streams, update };
});
const fx = fountainAudio(...sites, () => ctx);
const state = { bank: 0, safe: true, mute: 30 };
let t = 0;
function step(dt = 0.05) {
  t += dt;
  advance(t, dt);
  fx.update(t, p, camera, state);
}
async function visit(x, y, z) {
  p.set(x, y, z);
  camera.position.copy(p);
  camera.updateMatrixWorld();
  for (const site of sites) site.update(t, p, state);
  step();
  await flush();
  step();
  step();
  step();
}
const flow = () => loops("flow");
const spray = () => loops("spray");
await visit(52.8, 2, -87);
ctx.state = "running";
for (const flag of ["news", "underground", "ending"]) {
  state[flag] = true;
  step();
  state[flag] = false;
}
await visit(0, 0, 0);
assert.equal(requests.length, 0);

// Each splash must coincide with a droplet hitting the actual rendered pool.
// Read seeds from the vertex attributes, independent of the audio code.
function verifyImpact(mesh, at, dt) {
  const { flow } = mesh.geometry.attributes;
  const x = mesh.matrixWorld.elements[12];
  for (let i = 0; i < flow.count; i++) {
    if (flow.getX(i) !== 2) continue;
    const seed = flow.getY(i);
    const rate = 1.63 + seed * 0.74;
    const age = ((at * rate + seed * 12 + x * 0.13) % 1) / rate;
    if (age <= dt + 1e-6) return;
  }
  assert.fail("Splash between visible impacts");
}

for (const [index, site] of sites.entries()) {
  state.bank = index ? 1e6 : 0;
  for (const [i, mesh] of site.streams.entries()) {
    const { r, center } = site.fountains[i];
    const actual = mesh.localToWorld(new T.Vector3(0, 0.196, 0));
    assert(center.distanceTo(actual) < 1e-6);
    await visit(center.x + r + 0.75, index ? 1 : 2, center.z);
    assert(mesh.visible);
    assert.equal(flow().length, 1);
    assert.equal(spray().length, 1);
    const [bed] = flow(),
      [jets] = spray();
    assert(bed.pan.value < 0 && jets.pan.value < 0);
    camera.rotation.y = Math.PI;
    camera.updateMatrixWorld();
    step();
    assert(bed.pan.value > 0 && jets.pan.value > 0);
    camera.rotation.y = 0;
    camera.updateMatrixWorld();
    const start = played.length;
    let min = 1,
      max = 0;
    const fps = i ? 24 : 60;
    for (let j = 0; j < fps * 9; j++) {
      step(1 / fps);
      min = Math.min(min, jets.level.value);
      max = Math.max(max, jets.level.value);
      assert(live.size <= 3);
    }
    assert(max > min * 1.02);
    const hits = played.slice(start);
    assert(hits.length >= 3 && hits.length <= 16);
    assert(new Set(hits.map((h) => h.offset)).size >= 3);
    for (const h of hits) {
      assert(h.buffer.includes("fountain-drops"));
      verifyImpact(mesh, h.t, Math.ceil(0.04 * fps) / fps);
    }
    if (!index) {
      state.bank = 1e6;
      site.update(t, p, state);
      assert(!mesh.visible);
      for (let j = 0; j < 4; j++) step();
      assert.equal(live.size, 0);
      state.bank = 0;
    }
  }
}
assert.equal(requests.length, 3);

await visit(54, 1, 88.08);
assert.equal(flow().length, 2);
assert(flow()[0].pan.value * flow()[1].pan.value < 0);
assert.equal(spray().length, 0);
await visit(27, 1, 54.6);
const clear = flow()[0].level.value,
  bright = flow()[0].filter.value;
await visit(36, 1, 63.6);
assert(
  flow()[0].level.value < clear * 0.3 && flow()[0].filter.value < bright * 0.3,
);

state.bank = 0;
await visit(59.3, 2, -87.02);
let prev = flow()[0].level.value;
while (p.x < 80) {
  step();
  const gain = flow()[0]?.level.value ?? 0;
  assert(gain <= prev && prev - gain < 0.04);
  if (p.x > 66) assert(!spray().length);
  prev = gain;
  p.x += 0.2;
}
assert.equal(prev, 0);
await visit(68, 2, -87.02);
const count = ramps;
for (let j = 0; j < 120; j++) step(1 / 120);
assert(ramps - count > 0 && ramps - count <= 25 * 3);
fx.stop();
advance(t, 0.2);
assert.equal(live.size, 0);
await visit(52.8, 2, -87);
assert.equal(requests.length, 3);
for (const flag of ["news", "underground", "ending"]) {
  state[flag] = true;
  step();
  advance(t, 0.2);
  assert.equal(live.size, 0);
  state[flag] = false;
  step();
  assert.equal(flow().length, 1);
}
await visit(0, 0, 0);
step(13);
assert.equal(live.size, 0);
await visit(31, 1, 63.6);
assert.equal(requests.length, 6);
assert.equal(flow().length, 1);
console.log(
  "Five fountains passed timing, stereo, attenuation, campaign, pause, buffer and voice limits.",
);
