// Run with node tools/profile-landmarks.mjs after npm ci. The counts cover
// the capital and resort builders, including their grounds. Excludes textures,
// the player, the separate statue built from the player mesh and other systems.
// A shadow refresh draws both cascades. Static frames often reuse one or both.
// No GPU is involved. This measures submitted work, not frame rate.
import assert from "node:assert/strict";
import * as T from "three";
import { washington } from "../src/dc.js";
import { estate } from "../src/estate.js";
import { setupLights } from "../src/light.js";

const camera = new T.PerspectiveCamera(38, 16 / 9, 0.065, 3500);
const scene = new T.Scene();
const { instrument, csm } = setupLights(
  scene,
  camera,
  { shadow: 2048 },
  new T.Texture(),
);
const eye = new T.Frustum();
const view = new T.Matrix4();
const player = new T.Vector3();
const s = { chapter: 1, bank: 0, scrutiny: 0, guests: 0, underground: false };

// [shot, camera position, aim, player position (optional), vault balance]
const capital = [
  ["Title", [66, 6.2, -78], [56, 5.53, -104], [56, 2, -109.1]],
  ["South lawn", [53, 3.5, -87], [56, 6, -106]],
  ["Oval Office", [56, 3.485, -108], [56, 2.75, -113], [56, 2, -109.1]],
  ["Hall", [57, 3.6, -105.4], [47, 3.3, -105.45]],
  ["Cabinet", [42.5, 3.6, -108.1], [42.5, 3.25, -115]],
  ["North approach", [64, 3.6, -133], [56, 6, -110]],
  ["DC distant", [56, 8, 4], [56, 7, -108]],
];
const resort = [
  ["First visit", [49, 2.75, 39], [54, 5, 60]],
  ["South arcade", [59, 3.6, 94], [54, 6, 64]],
  ["Ballroom", [54, 2.6, 71], [54, 3.2, 55]],
  ["Suite", [38, 2.6, 59.2], [36, 2.45, 54.7]],
  ["Dinner", [54, 2.6, 71], [54, 3.2, 55], null, 1e8],
  ["Gold villa", [75, 4, 89], [54, 7, 65], null, 1e11],
  ["Resort distant", [54, 8, -50], [54, 7, 64]],
];

function submissions(frustum, shadow = false) {
  let calls = 0,
    triangles = 0;
  scene.traverseVisible((mesh) => {
    if (
      !mesh.isMesh ||
      !mesh.layers.test(camera.layers) ||
      (shadow && !mesh.castShadow)
    )
      return;
    if (mesh.frustumCulled && !frustum.intersectsObject(mesh)) return;
    const g = mesh.geometry,
      instances = mesh.isInstancedMesh ? mesh.count : 1;
    if (!instances) return;
    const count = g.index?.count ?? g.attributes.position.count;
    // Vehicles and the picket line select a compact silhouette in onBeforeShadow.
    const { start, count: length } =
      shadow && g.userData.shadowRange ? g.userData.shadowRange : g.drawRange;
    function draw(mat, groupStart = 0, groupSize = count) {
      if (!mat?.visible) return;
      const size =
        Math.min(count, start + length, groupStart + groupSize) -
        Math.max(start, groupStart);
      if (size <= 0) return;
      const passes =
        !shadow &&
        mat.transparent &&
        mat.side === T.DoubleSide &&
        !mat.forceSinglePass
          ? 2
          : 1;
      calls += passes;
      triangles += passes * instances * Math.floor(size / 3);
    }
    if (Array.isArray(mesh.material)) {
      for (const g1 of g.groups)
        draw(mesh.material[g1.materialIndex], g1.start, g1.count);
    } else draw(mesh.material);
  });
  return { calls, triangles };
}

function profile(build, shots) {
  const existing = new Set(scene.children);
  const place =
    build === estate
      ? estate(scene, instrument, undefined, camera)
      : washington(scene, instrument, camera);
  const roots = scene.children.filter((o) => !existing.has(o));
  const buffers = new Set();
  for (const root of roots)
    root.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const g = mesh.geometry;
      for (const a of [
        g.index,
        ...Object.values(g.attributes),
        mesh.instanceColor,
        mesh.instanceMatrix,
      ]) {
        if (a) buffers.add(a.array.buffer);
      }
    });
  const bytes = [...buffers].reduce((sum, b) => sum + b.byteLength, 0);
  function position([, from, to, avatar, bank = 0]) {
    camera.position.fromArray(from);
    camera.lookAt(...to);
    camera.updateMatrixWorld();
    eye.setFromProjectionMatrix(
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    player.fromArray(avatar || from);
    if (!avatar) player.y = build === estate ? 1 : 2;
    s.bank = bank;
    s.chapter = bank ? 7 : 1;
    s.guests = bank ? 297 : 0;
  }
  const rows = [];
  for (const pose of shots) {
    const [shot] = pose;
    position(pose);
    csm.update();
    place.update(1 / 60, 18, player, s);
    scene.updateMatrixWorld();
    const main = submissions(eye);
    assert(main.triangles > 0, shot);
    const row = {
      shot,
      calls: main.calls,
      triangles: main.triangles,
      shadowCalls: 0,
      shadowTriangles: 0,
    };
    for (const light of csm.lights) {
      const { shadow } = light;
      shadow.updateMatrices(light);
      const pass = submissions(shadow.getFrustum(), true);
      row.shadowCalls += pass.calls;
      row.shadowTriangles += pass.triangles;
    }
    rows.push(row);
  }
  // Warm up before timing just the builder's per-frame update, including
  // the animated flags, rotors and any camera-distance visibility changes.
  const samples = [];
  for (let batch = 0; batch < 30; batch++) {
    let elapsed = 0;
    for (const pose of shots) {
      position(pose);
      const start = performance.now();
      for (let i = 0; i < 90; i++) place.update(1 / 60, 18 + i / 60, player, s);
      elapsed += performance.now() - start;
    }
    if (batch >= 7) samples.push(elapsed / (90 * shots.length));
  }
  scene.remove(...roots);
  const medianUpdateMs = +samples.sort((a, b) => a - b)[11].toFixed(6);
  const mean = (k) =>
    Math.round(rows.reduce((v, r) => v + r[k], 0) / rows.length);
  return {
    bytes,
    medianUpdateMs,
    meanCalls: mean("calls"),
    meanTriangles: mean("triangles"),
    meanShadowCalls: mean("shadowCalls"),
    meanShadowTriangles: mean("shadowTriangles"),
    rows,
  };
}
// --protest samples both sides of the lawn as well as the close approach.
const rally = [
  ["Arrival", [56, 3.68, -95.2], [66, 3.7, -87.8]],
  ["Close", [63.2, 3.54, -90.17], [64.7, 3.65, -87.6]],
  ["Press", [51, 3.51, -89.1], [65, 3.45, -87.5]],
  ["Motorcade", [72, 3.65, -91.4], [65, 3.47, -87.2]],
  ["Street", [67, 3.3, -81.2], [65, 3.56, -87.7]],
  ["Across", [77, 4, -74], [64, 3.81, -88]],
  ["Side", [69.92, 3.48, -87.76], [62, 3.6, -87.91]],
  ["Distance", [58, 6, -48], [65, 3.74, -87.95]],
  ["On foot", [64.38, 3.76, -92.3], [65, 3.48, -87.9]],
];
const results = process.argv.includes("--protest")
  ? { DC: profile(washington, rally) }
  : {
      DC: profile(washington, capital),
      Resort: profile(estate, resort),
    };
if (process.argv.includes("--json")) console.log(JSON.stringify(results));
else
  for (const [name, { rows, ...stats }] of Object.entries(results)) {
    console.log(name, stats);
    console.table(rows);
  }
