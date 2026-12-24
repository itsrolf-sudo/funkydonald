import { civicProbes, civicArt } from "../src/civicLight.js";
// Node-only validation of the shipped material data and staged startup.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { atmosphere } from "../src/atmosphere.js";
import { setupLights } from "../src/light.js";
import { loadArchitecture, residenceProbes } from "../src/architecture.js";
import { galleries, reflections } from "../src/roomReflections.js";
import { collection, museumUV, paintingRect } from "../src/collection.js";

globalThis.matchMedia = () => ({ matches: false });
const { prepareResidences } = await import("../src/adventure.js");
const asset = (name) => readFileSync("dist/assets/" + name);
const uploads = [];
assert.equal(galleries.length, 28);
for (const [file, w, h] of [
  ["collection", 2048, 1024],
  ["arcades", 432, 288],
  ["civic", 1536, 1024],
  ["architecture", 1536, 1536],
  ["galleries", 7 * 144, 4 * 144],
]) {
  const ktx = asset(file + ".ktx2");
  assert.equal(ktx.readUInt32LE(20), w);
  assert.equal(ktx.readUInt32LE(24), h);
  assert(ktx.readUInt32LE(40) >= (file === "arcades" ? 9 : 10));
  assert.equal(asset(file + "-lite.webp").toString("ascii", 8, 12), "WEBP");
}
globalThis.fetch = async (path) => new Response(readFileSync("dist/" + path));
await loadArchitecture(
  async (path, srgb) => {
    if (path === "collection.ktx2") assert.equal(srgb, true);
    const tex = new T.Texture();
    tex.name = path;
    return tex;
  },
  {
    initTexture(tex) {
      uploads.push(tex);
    },
  },
);
assert.equal(uploads.length, 7);
assert.equal(uploads[3], civicArt.value);
assert.equal(uploads[4], civicProbes.value);
assert.equal(civicProbes.value.image.data.length, 112 * 152 * 36 * 4);
assert.equal(uploads[2], reflections.value);
assert.equal(residenceProbes.value.image.data.length, 160 * 112 * 48 * 4);
assert.equal(uploads[6], collection.value);
assert.equal(collection.value.flipY, false);
for (const id of [...Array.from({ length: 24 }, (_, i) => i), 14.5, 15.5]) {
  const [x, y, w, h] = paintingRect(id);
  assert(x >= 0 && x + w <= 2048 && y >= 0 && y + h <= 1024);
  for (const u of [0, 1])
    for (const v of [0, 1]) {
      const [a, b] = museumUV(id, u, v);
      assert(
        a * 2048 > x && a * 2048 < x + w && b * 1024 > y && b * 1024 < y + h,
      );
    }
}
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(38, 16 / 9, 0.065, 3500);
const { instrument, csm } = setupLights(
  scene,
  camera,
  { shadow: 2048 },
  new T.Texture(),
);
const { home, city } = await prepareResidences(
  scene,
  instrument,
  undefined,
  camera,
);
// Every new villa frame and display needs a real atlas region. These
// attributes are normalized integers and carry the UV through vertex colour.
const works = new Set();
scene.traverse((mesh) => {
  if (mesh.material?.userData.museumArt)
    assert.equal(mesh.material.map, collection.value);
  if (!mesh.material?.userData.residence || mesh.material.userData.civic)
    return;
  const { finish, color } = mesh.geometry.attributes;
  if (!finish || finish.isInstancedBufferAttribute) return;
  for (let i = 0; i < finish.count; i++) {
    const f = finish.getX(i);
    if (f !== 23 && f !== 24) continue;
    const u = color.getX(i) * 2048,
      v = color.getY(i) * 1024;
    let id = f === 23 ? 16 : 21;
    for (; id <= (f === 23 ? 20 : 23); id++) {
      const [x, y, w, h] = paintingRect(id);
      if (u > x && u < x + w && v > y && v < y + h) break;
    }
    assert(id <= (f === 23 ? 20 : 23));
    works.add(id);
  }
});
assert.equal(works.size, 8);
assert.equal(home.fountains.length, 3);
assert.equal(city.fountains.length, 2);
const programs = new Set();
let target = null;
const mock = {
  setRenderTarget(t) {
    target = t;
  },
  getRenderTarget() {
    return target;
  },
  async compileAsync(mesh, eye, world) {
    assert(target?.isWebGLRenderTarget);
    assert.equal(eye, camera);
    assert.equal(world, scene);
    assert(mesh.material.userData.residence);
    const variant =
      mesh.material.customProgramCacheKey() + !!mesh.isInstancedMesh;
    assert(!programs.has(variant));
    programs.add(variant);
  },
};
const post = atmosphere(
  mock,
  camera,
  csm,
  {},
  new T.Texture(),
  { air: 16, cloud: 46 },
  [],
);
await post.prepareRooms(scene);
assert.equal(target, null);
assert(programs.size >= 4 && programs.size <= 8);
for (const site of [city, home]) {
  for (const bank of [0, 1e6, 1e8, 1e11, 0]) {
    camera.position.set(...(site === home ? [54, 2.6, 71] : [56, 3.55, -108]));
    camera.lookAt(...(site === home ? [54, 3, 55] : [56, 3, -113]));
    camera.updateMatrixWorld();
    site.update(0.016, 15, camera.position, {
      bank,
      chapter: bank ? 7 : 1,
      guests: 0,
      scrutiny: 0,
    });
    scene.updateMatrixWorld();
    scene.traverseVisible((mesh) => {
      if (!mesh.material?.userData.residence) return;
      const { position, finish } = mesh.geometry.attributes;
      assert(position.count > 0 && finish.count > 0);
      assert(
        finish.array.every(
          (id) => id <= (mesh.material.userData.civic ? 27 : 24),
        ),
      );
      assert(position.array.every(Number.isFinite));
      assert(mesh.matrixWorld.elements.every(Number.isFinite));
    });
  }
}
// Look away and back. Colour visibility can change without altering
// the shared full index range used by either directional shadow cascade.
const shell = scene.getObjectByName("Mar-a-Lago • belvedere and loggia");
const g = shell.geometry,
  range = g.userData.shadowRange;
const original = g.index.array.slice(range.start);
for (const dest of [
  [54, 3, 65],
  [54, 3, 24],
  [40, 4, 60],
  [54, 3, 65],
]) {
  camera.position.set(54, 2.8, 43);
  camera.lookAt(...dest);
  camera.updateMatrixWorld();
  home.update(0.016, 15, camera.position, {
    bank: 5e7,
    chapter: 5,
    guests: 0,
    scrutiny: 0,
  });
  const visible = g.drawRange.count;
  shell.onBeforeShadow();
  assert.deepEqual(g.drawRange, range);
  assert.deepEqual(g.index.array.subarray(range.start), original);
  shell.onAfterShadow();
  assert.deepEqual(g.drawRange, { start: 0, count: visible });
}
console.log(
  "Residence maps, portraits, program warmup and campaign changes passed.",
);
