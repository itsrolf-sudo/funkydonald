import { readCivicInk } from "../src/civic.js";
import { SUN } from "../src/land.js";
import {
  landmarkVisibility,
  optimizeShaftShadows,
} from "../src/landmarkVisibility.js";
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

// Swap two equal-size cells in front of a stable pair, then remove both
// and come back. The three instance streams have different strides.
{
  const eye = new T.OrthographicCamera(-3.5, 3.5, 3, -3, .1, 20);
  const g = new T.BoxGeometry(.16, .16, .16);
  const batch = new T.InstancedMesh(g, new T.MeshStandardMaterial(), 4);
  const xs = [-4, 4, 0, 1];
  const tag = new T.InstancedBufferAttribute(new Float32Array([1, 2, 3, 4]), 1);
  g.setAttribute("finish", tag);
  for (const [i, x] of xs.entries()) {
    batch.setMatrixAt(i, new T.Matrix4().makeTranslation(x, 0, 0));
    batch.setColorAt(i, new T.Color(i + 1, 0, 0));
  }
  const compact = landmarkVisibility(eye, new T.Vector3(), [batch], [], 0, .5);
  for (const [x, expected, short] of [
    [-1, [1, 3, 4]], [1, [2, 3, 4], true], [0, [3, 4]],
    [-1, [1, 3, 4]], [9, []], [1, [2, 3, 4]],
  ]) {
    eye.position.set(x, 0, 5);
    eye.updateMatrixWorld();
    compact();
    assert.equal(batch.count, expected.length);
    for (const [i, id] of expected.entries()) {
      assert.equal(batch.instanceMatrix.array[i * 16 + 12], xs[id - 1]);
      assert.equal(batch.instanceColor.getX(i), id);
      assert.equal(tag.getX(i), id);
    }
    for (const attr of [batch.instanceMatrix, batch.instanceColor, tag]) {
      if (short) assert.equal(attr.updateRanges[0].count, attr.itemSize);
      attr.clearUpdateRanges();
    }
  }
}

globalThis.matchMedia = () => ({ matches: false });
const { prepareResidences } = await import("../src/adventure.js");
const asset = (name) => readFileSync("dist/assets/" + name);
const uploads = [];
assert.equal(galleries.length, 28);
for (const [file, w, h] of [
  ["collection", 2048, 1024],
  ["arcades", 576, 432],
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
// The floor has four panels per house. Both texels across each
// boundary must match, including the gutter used by the linear sampler.
{
  const pixels = residenceProbes.value.image.data;
  const offset = (layer, x, z) => ((layer * 112 + z) * 160 + x) * 4;
  const same = (a, b, size) =>
    assert.deepEqual(pixels.subarray(a, a + size), pixels.subarray(b, b + size));
  for (const base of [20, 44]) {
    for (let i = 0; i < 2; i++) {
      for (let z = 0; z < 112; z++) {
        const left = base + 2 * i;
        same(offset(left, 158, z), offset(left + 1, 0, z), 8);
      }
      same(offset(base + i, 0, 110), offset(base + i + 2, 0, 0), 1280);
    }
    let dark = 255, bright = 0, direct = 0;
    for (let i = offset(base, 0, 0); i < offset(base + 4, 0, 0); i += 4) {
      dark = Math.min(dark, pixels[i]);
      bright = Math.max(bright, pixels[i]);
      direct = Math.max(direct, pixels[i + 3]);
    }
    assert(bright - dark > 100 && direct > 90, "Missing floor light or contact");
  }

  // Follow the same room coordinates as the shader. Check the two
  // outer bays independently of the large central office window.
  for (const [x0, x1] of [[105, 132], [174, 197]]) {
    let lit = 0;
    for (let z = 12; z < 66; ++z)
      for (let x = x0; x < x1; ++x) {
        const east = x >= 160;
        const index = offset(east ? 21 : 20, east ? x - 160 : x, z);
        if (pixels[index + 3] > 45) lit++;
      }
    assert(lit > 250, "Missing raking sun through an angled office bay");
  }
  // The linen shades frame the reception painting. Each must add
  // local lamplight without washing out the centre of the painting.
  const reception = (x) => pixels[offset(24 + 10, Math.floor(80 + x / 0.3), 71) + 1];
  for (const side of [-1, 1]) {
    assert(reception(10.49 + side * 2.052) > reception(10.49) + 44);
  }
}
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
    const ink = [color.getX(i), color.getY(i), color.getZ(i)];
    readCivicInk(ink, 0, f, true);
    const u = ink[0] * 2048,
      v = ink[1] * 1024;
    assert(Number.isInteger(u) && Number.isInteger(v));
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
for (const name of [
  "Palm Beach balconies",
  "Royal palms",
  "Gilded arcade and chandeliers",
  "Twelve salons • gallery floor",
]) {
  const geometry = scene.getObjectByName(name).geometry;
  assert(geometry.userData.resortPigment);
  const { color, finish } = geometry.attributes;
  assert(color.normalized);
  assert.equal(color.array.BYTES_PER_ELEMENT, 1);
}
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
// The shafts sit beyond the glazed exterior. A room with no visible
// opening should use only their shadow range. Moving back to the lawn
// must restore the modelling on the shafts and all the capital rings.
const shafts = scene.getObjectByName("White House portico shafts");
assert(shafts?.isInstancedMesh);
for (const [eye, aim, shown] of [
  [[56, 3.48, -108], [56, 3, -113], false],
  [[56, 3.48, -108], [56, 3, -99], true],
  [[42.5, 3.6, -108.1], [42.5, 3, -115], false],
  [[53, 3.5, -87], [56, 6, -106], true],
]) {
  camera.position.fromArray(eye);
  camera.lookAt(...aim);
  camera.updateMatrixWorld();
  city.update(1 / 60, 15, camera.position, {
    bank: 0,
    chapter: 1,
    guests: 0,
    scrutiny: 0,
  });
  const geo = shafts.geometry;
  const beauty = { ...geo.drawRange };
  assert.equal(beauty.count > 0, shown);
  for (let i = 0; i < 2; i++) {
    shafts.onBeforeShadow();
    assert.deepEqual(geo.drawRange, geo.userData.shadowRange);
    assert(geo.drawRange.count > 0);
    shafts.onAfterShadow();
    assert.deepEqual(geo.drawRange, beauty);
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
// Verify shadow compaction against a world-space triangle test, including
// scaled and reversed copies. Every rasterizable PCF face must survive.
{
  const g = new T.BoxGeometry();
  const finish = new T.InstancedBufferAttribute(new Uint8Array([4, 15, 20]), 1);
  g.setAttribute("finish", finish);
  const material = new T.MeshStandardMaterial();
  const columns = new T.InstancedMesh(g, material, 3);
  const m = new T.Matrix4();
  for (let i = 0; i < 3; i++)
    columns.setMatrixAt(
      i,
      m.makeRotationY(i * Math.PI * 0.5).scale(new T.Vector3(0.15, 1.1, 0.23)),
    );
  const ids = g.index.array.slice();
  optimizeShaftShadows(columns);
  const range = g.userData.shadowRange;
  assert(range.count < ids.length);
  columns.onBeforeShadow();
  assert.deepEqual(g.drawRange, range);
  const kept = new Set();
  const tri = (a, index) => a.slice(index, index + 3).join("/");
  for (let i = range.start; i < range.start + range.count; i += 3)
    kept.add(tri(g.index.array, i));
  for (let i = 0; i < 3; i++) {
    columns.getMatrixAt(i, m);
    const point = (k) =>
      new T.Vector3()
        .fromBufferAttribute(g.attributes.position, ids[k])
        .applyMatrix4(m);
    for (let k = 0; k < ids.length; k += 3) {
      const a = point(k);
      if (
        point(k + 1)
          .sub(a)
          .cross(point(k + 2).sub(a))
          .dot(SUN) <= 0
      )
        assert(kept.has(tri(ids, k)));
    }
  }
  columns.onAfterShadow();
  assert.deepEqual(g.drawRange, { start: 0, count: ids.length });
  assert.deepEqual(g.index.array.slice(0, ids.length), ids);
}
// Move the eye between window bays. Check that matrix, colour and finish
// streams stay paired even when only a suffix of the batch is rebuilt.
{
  const g = new T.PlaneGeometry(),
    material = new T.MeshBasicMaterial();
  material.userData.residence = true;
  const panes = new T.InstancedMesh(g, material, 8);
  const finishes = new T.InstancedBufferAttribute(new Uint8Array(8), 1);
  g.setAttribute("finish", finishes);
  for (let i = 0; i < 8; i++) {
    const m = new T.Matrix4().makeTranslation(i * 4, 0, 0);
    if (i % 2) m.multiply(new T.Matrix4().makeScale(-1, 1, -1));
    panes.setMatrixAt(i, m);
    panes.setColorAt(i, new T.Color(i / 8, 0.5, 0.5));
    finishes.setX(i, i);
  }
  const view = new T.PerspectiveCamera(43, 1.75, 0.1, 100);
  const compact = landmarkVisibility(
    view,
    new T.Vector3(),
    [panes],
    [],
    0.09,
    2,
  );
  for (const z of [9, -9, 9]) {
    for (let x = 0; x <= 28; x += 4) {
      view.position.set(x, 0, z);
      view.lookAt(x, 0, 0);
      view.updateMatrixWorld();
      compact();
      let hit = false;
      for (let i = 0; i < panes.count; i++) {
        const id = finishes.getX(i);
        assert.equal(panes.instanceMatrix.array[i * 16 + 12], 4 * id);
        assert.equal(panes.instanceColor.getX(i), id / 8);
        if (4 * id === x) hit = true;
      }
      assert.equal(hit, ((x / 4) % 2 === 0) === z > 0);
    }
  }
}
// Unlock a room with the camera stationary after looking away from
// the geometry. Both a hidden mesh and a hidden parent must wake up.
{
  const view = new T.PerspectiveCamera(40, 1, 0.1, 60);
  const wing = new T.Group();
  const panel = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial(),
  );
  panel.geometry.setAttribute(
    "finish",
    new T.Uint8BufferAttribute([1, 1, 1, 1], 1),
  );
  wing.add(panel);
  const update = landmarkVisibility(
    view,
    new T.Vector3(),
    [wing],
    [],
    0.255,
    3.62,
    true,
  );
  view.position.z = 4;
  for (const item of [panel, wing]) {
    view.lookAt(0, 0, 8);
    view.updateMatrixWorld();
    update();
    assert.equal(panel.geometry.drawRange.count, 0);
    item.visible = false;
    view.lookAt(0, 0, 0);
    view.updateMatrixWorld();
    update();
    assert.equal(panel.geometry.drawRange.count, 0);
    item.visible = true;
    update();
    assert.equal(panel.geometry.drawRange.count, 6);
  }
}
console.log(
  "Residence maps, portraits, program warmup, visibility, shadow ranges and campaign changes passed.",
);
