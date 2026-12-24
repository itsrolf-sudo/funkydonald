import { civicProbes, civicArt } from "../src/civicLight.js";
// Node-only validation of the shipped material data and staged startup.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { atmosphere } from "../src/atmosphere.js";
import { setupLights } from "../src/light.js";
import { loadArchitecture, residenceProbes } from "../src/architecture.js";
import { galleries, reflections } from "../src/roomReflections.js";
import { hangArt } from "../src/collection.js";

globalThis.matchMedia = () => ({ matches: false });
const { prepareResidences } = await import("../src/adventure.js");
const asset = (name) => readFileSync("dist/assets/" + name);
const loaded = [],
  uploads = [],
  oils = [];
assert.equal(galleries.length, 28);
for (const [file, w, h] of [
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
globalThis.Image = class {
  async decode() {
    assert.equal(readFileSync("dist/" + this.src).readUInt16BE(0), 0xffd8);
    loaded.push(this.src);
  }
};
globalThis.fetch = async (path) => new Response(readFileSync("dist/" + path));
await loadArchitecture(
  async (path) => {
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
assert.equal(uploads.length, 6);
assert.equal(uploads[3], civicArt.value);
assert.equal(uploads[4], civicProbes.value);
assert.equal(civicProbes.value.image.data.length, 112 * 152 * 36 * 4);
assert.equal(uploads[2], reflections.value);
assert.equal(residenceProbes.value.image.data.length, 160 * 112 * 48 * 4);
assert.equal(new Set(loaded).size, 4);
const canvas = new Proxy(
  {
    drawImage(img, x) {
      oils.push([img.src, x]);
    },
  },
  { get: (obj, key) => obj[key] ?? (() => {}) },
);
hangArt(new T.Texture(), canvas);
assert.deepEqual(
  oils.map((o) => o[1]),
  [514, 642, 770, 898],
);
assert.equal(new Set(oils.map((o) => o[0])).size, 4);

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
          (id) => id <= (mesh.material.userData.civic ? 27 : 22),
        ),
      );
      assert(position.array.every(Number.isFinite));
      assert(mesh.matrixWorld.elements.every(Number.isFinite));
    });
  }
}
console.log(
  "Residence maps, portraits, program warmup and campaign changes passed.",
);
