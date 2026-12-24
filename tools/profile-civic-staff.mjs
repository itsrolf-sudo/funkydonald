// Isolate the district staff from the building, traffic and mission updates.
// For comparisons, copy this file into the older checkout's tools directory.
import * as T from "three";
import { createCivic } from "../src/civic.js";
import assert from "node:assert/strict";

const camera = new T.PerspectiveCamera(38, 16 / 9, 0.065, 3500);
const parent = new T.Group();
parent.position.y = 2;
const { staff } = createCivic(
  parent,
  (m) => m,
  camera,
  () => {},
);
const viewer = new T.Vector3();
const state = { crash: 0 };
const shots = [
  ["Capitol conversation", 94, -123.8, 94, -125.95, 0],
  ["Portico guard", 97.4, -127.42, 96.92, -129.21, 0],
  ["Patrol", 110, -121.8, 110, -124.34, 0],
  ["Rotunda", 98.5, -136.4, 96.4, -138.1, 1],
  ["House floor", 113.4, -136.6, 114.4, -138.3, 1],
  ["Broad Street", 97.21, -94.2, 97.21, -96.05, 0],
  ["Exchange security", 103.52, -96.94, 104.24, -98.92, 0],
  ["West desk", 101.44, -103.47, 99.3, -103.8, 2],
  ["East desk", 102.75, -103.8, 104.5, -103.8, 2],
];
// Precompute camera transforms so the sample covers staff work only.
const sweep = [];
const detail = new Set();
let calls = 0,
  triangles = 0,
  casters = 0;
for (const [name, x, z, X, Z, inside] of shots) {
  for (let k = 0; k < 60; k++) {
    const t = k / 60;
    camera.position.set(x + 0.65 * Math.sin(t * 2 * Math.PI), 3.53, z);
    camera.lookAt(X, 3.32, Z);
    camera.updateMatrixWorld();
    sweep.push([
      camera.position.clone(),
      camera.matrixWorldInverse.clone(),
      inside,
    ]);
    if (k !== 0) continue;
    viewer.set(x, 2, z);
    staff.update(18, viewer, state, false, inside);
    let drawn = 0;
    for (const m of staff.root.children) {
      if (!m.visible || !m.count) continue;
      if (m.castShadow) {
        casters += m.count;
        continue;
      }
      if (m.name.endsWith(" 0")) detail.add(m.name.split(" ")[2]);
      drawn += (m.geometry.index.count * m.count) / 3;
      calls++;
    }
    assert(drawn > 0, name);
    triangles += drawn;
  }
}
assert.equal(detail.size, 5);
// --audio includes the game's spatial mixer with a controllable Web Audio
// graph. This measures JS scheduling only, not decoding or the audio thread.
const withSound = process.argv.includes("--audio");
const mock = withSound ? await import("./mock-audio.mjs") : null;
const sound = withSound
  ? (await import("../src/civicAudio.js")).civicAudio(staff, () => mock.ctx)
  : null;
let peakSources = 0;
if (sound) {
  mock.ctx.state = "running";
  viewer.set(99, 2, -97);
  sound.update(0, viewer, camera, state);
  await mock.flush();
  assert.equal(mock.requests.length, 2);
}
const samples = [];
for (let batch = 0; batch < 14; batch++) {
  const start = process.cpuUsage();
  for (let i = 0; i < 3; i++) {
    let t = 18;
    for (const [pos, inv, inside] of sweep) {
      camera.position.copy(pos);
      camera.matrixWorldInverse.copy(inv);
      viewer.copy(pos).y = 2;
      t += 1 / 60;
      staff.update(t, viewer, state, false, inside);
      if (sound) {
        mock.advance(t, 1 / 60);
        camera.matrixWorld.copy(inv).invert();
        sound.update(t, viewer, camera, state);
        peakSources = Math.max(peakSources, mock.live.size);
      }
    }
  }
  const { user, system } = process.cpuUsage(start);
  if (batch >= 5) samples.push((user + system) / (3 * sweep.length));
}
samples.sort((a, b) => a - b);
console.log(
  JSON.stringify({
    shots: shots.length,
    calls,
    triangles,
    casters,
    medianMicroseconds: samples[4],
    ...(sound
      ? {
          peakSources,
          starts: mock.played.length,
          fetches: mock.requests.length,
        }
      : {}),
  }),
);
