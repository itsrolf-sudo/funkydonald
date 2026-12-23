// Run with node tools/check-crowds.mjs from the repository root.
import * as T from "three";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ensemble, loadPeople } from "../src/crowd.js";
import { pose, appearance, stride } from "../src/crowdMotion.js";
import { reception } from "../src/receptions.js";
import { pursuit } from "../src/pursuit.js";

await loadPeople(async (name) => {
  const image = readFileSync("dist/assets/" + name);
  assert.equal(image.readUInt32LE(20), 1024);
  assert.equal(image.readUInt32LE(24), 1024);
  assert.equal(image.readUInt32LE(40), 11);
  assert.equal(
    readFileSync("dist/assets/reception-lite.webp").toString("ascii", 8, 12),
    "WEBP",
  );
  return new T.Texture();
});
const identity = (m) => m,
  root = new T.Group(),
  viewer = new T.Vector3(0, 1, 2);
const cast = ["agent", "press", "gown", "suit", "official"].map((role, i) => ({
  pos: new T.Vector3(),
  active: true,
  role,
  yaw: 0,
  seed: i + 1,
}));
const draw = ensemble(root, identity, cast);
const visible = (root) =>
  root.children.filter((m) => m.visible && !m.castShadow);
const stats = {};
for (let i = 0; i < 3; i++) {
  viewer.z = [2, 9, 26][i];
  draw(i, viewer);
  const models = visible(root);
  assert.equal(models.length, 5);
  for (const mesh of models) {
    const role = mesh.name.split(" ")[2];
    const g = mesh.geometry;
    const n = g.index.count / 3;
    (stats[role] ??= []).push(n);
    assert(n < [4600, 850, 310][i]);
    assert.equal(mesh.name.at(-1), String(i));
    assert(g.attributes.position.array.every(Number.isFinite));
    assert(
      g.attributes.crowdFlags.array.every((v, j) => v <= [19, 13, 8][j % 3]),
    );
    g.computeBoundingBox();
    assert(Math.abs(g.boundingBox.min.y) < 0.003);
    assert(g.boundingBox.max.y > 1.7);
  }
  const shadow = root.children[0];
  assert.equal(shadow.count, i === 2 ? 0 : 5);
  assert.equal(shadow.geometry.drawRange.count, 0);
  shadow.onBeforeShadow();
  assert(shadow.geometry.drawRange.count > 0);
  shadow.onAfterShadow();
  assert.equal(shadow.geometry.drawRange.count, 0);
}
viewer.z = 80;
draw(4, viewer);
assert(!root.children.some((m) => m.visible));
const press = new Float32Array(stride * 4),
  agent = press.slice(),
  guest = press.slice(),
  other = press.slice();
const a = cast[0],
  b = cast[1],
  c = cast[2],
  e = cast[3];
c.pair = e.pair = 0;
e.reply = true;
for (const [data, actor] of [
  [press, b],
  [agent, a],
  [guest, c],
  [other, e],
])
  appearance(data, 0, actor);
const bone = (row, i, point) =>
  point.applyMatrix4(
    new T.Matrix4().set(...row.slice(i * 12, i * 12 + 12), 0, 0, 0, 1),
  );
let shots = 0,
  blinks = 0,
  talks = 0,
  answers = 0,
  checks = 0;
const near = stats.agent[0] * 3 + stats.press[0] * 2 + stats.official[0] * 2;
for (let i = 0; i < 720; i++) {
  const t = i / 60;
  for (const [data, actor] of [
    [press, b],
    [agent, a],
    [guest, c],
    [other, e],
  ]) {
    pose(data, 0, actor, t, 0);
    assert(data.every(Number.isFinite));
  }
  if (press[252] > 0.6) {
    shots++;
    assert(bone(press, 13, new T.Vector3(0, 1.206, 0.299)).y > 1.46);
  }
  for (const s of [-1, 1]) {
    const j = s < 0 ? 0 : 1;
    const joint = new T.Vector3(0.27 * s, 1.08, 0.142);
    const wrist = new T.Vector3(0.142 * s, 1.206, 0.299);
    assert(
      bone(press, 5 + j, joint.clone()).distanceTo(bone(press, 11 + j, joint)) <
        0.0001,
    );
    assert(
      bone(press, 11 + j, wrist.clone()).distanceTo(bone(press, 13, wrist)) <
        0.0001,
    );
  }
  if (guest[8 * 12 + 5] < 0.18) blinks++;
  const speaking = (row) =>
    bone(row, 7, new T.Vector3()).distanceTo(bone(row, 9, new T.Vector3())) >
    0.001;
  if (speaking(guest)) talks++;
  if (speaking(other)) answers++;
  assert(!(speaking(guest) && speaking(other)));
  const finger = bone(agent, 12, new T.Vector3(0.249, 0.664, 0.119));
  const ear = bone(
    agent,
    7,
    new T.Vector3(0.144 * agent[254], 1.46 + 0.147 * agent[255], 0.007),
  );
  if (finger.distanceTo(ear) < 0.028) checks++;
}
assert(shots && blinks && talks && answers && checks);
for (const forward of [-1, 0, 1])
  for (let i = 0; i < 100; i++) {
    pose(
      agent,
      0,
      {
        ...a,
        mobile: true,
        pace: 1,
        phase: i * 0.063,
        forward,
        sideways: forward ? 0 : 1,
      },
      i / 60,
      0,
    );
    let floor = Infinity;
    for (const j of [0, 1])
      for (const z of [-0.099, 0.195]) {
        floor = Math.min(
          floor,
          bone(agent, 3 + j, new T.Vector3(j ? 0.115 : -0.115, 0, z)).y,
        );
      }
    assert(floor > -0.001 && floor < 0.028);
  }

for (const dc of [true, false]) {
  const site = new T.Group();
  site.position.set(...(dc ? [0, 2, 0] : [54, 1, 64]));
  const cam = new T.PerspectiveCamera(76, 1.65, 0.05, 500);
  const update = reception(site, identity, dc, cam);
  const group = site.children[0];
  const collect = (guests, mute = 0) => {
    const seats = new Set();
    for (const [x, z] of dc
      ? [
          [56, -94],
          [49, -101],
          [56, -111],
          [66, -102],
        ]
      : [
          [0, 18],
          [0, -18],
          [0, 0],
          [10, -6],
        ]) {
      cam.position.copy(site.position).add(new T.Vector3(x, 1.6, z));
      for (let k = 0; k < 8; k++) {
        cam.rotation.y = (Math.PI * k) / 4;
        cam.updateMatrixWorld();
        update(1, cam.position, { guests, mute });
        for (const m of visible(group))
          for (let j = 0; j < m.count; j++)
            seats.add(m.geometry.attributes.seat.getX(j));
      }
    }
    return seats.size;
  };
  if (dc) {
    assert.equal(collect(0), 14);
    assert.equal(collect(0, 1), 8);
  } else {
    assert.equal(collect(267), 7);
    assert.equal(collect(268), 27);
    assert.equal(collect(297), 33);
    assert.equal(collect(297, 1), 30);
  }
  update(2, cam.position, { underground: true });
  assert(!group.visible);
}
const scene = new T.Scene(),
  player = new T.Vector3(),
  state = { scrutiny: 6, shield: 10 };
const chase = pursuit(scene, identity, {
  damage() {
    assert.fail("damage while shielded");
  },
});
function visiblePursuers() {
  let n = 0;
  scene.traverseVisible((m) => {
    if (m.userData.crowd && !m.castShadow) n += m.count;
  });
  return n;
}
for (let i = 0; i < 265; i++) chase.update(1 / 60, i / 60, player, state);
assert.equal(visiblePursuers(), 7);
chase.update(1 / 60, 5, player, { ...state, mute: 1 });
assert.equal(visiblePursuers(), 5);
chase.update(1 / 60, 6, player, { ...state, safe: true });
assert.equal(visiblePursuers(), 0);
console.log({ stats, near, shots, blinks, talks, answers, checks });
