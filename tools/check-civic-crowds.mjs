// Exercise the rig against the real booths, patrol lanes and doorway tests.
import * as T from "three";
import assert from "node:assert/strict";
import { createCivic } from "../src/civic.js";
import { pose, appearance, stride } from "../src/crowdMotion.js";
import { actorClock, actorRate } from "../src/protestCues.js";
import { SUN } from "../src/land.js";
const parent = new T.Group();
parent.position.y = 2;
const camera = new T.PerspectiveCamera(38, 16 / 9, 0.065, 3500);
const walls = [];
const { staff, meshes, update } = createCivic(
  parent,
  (m) => m,
  camera,
  (x, z, w, d, h = 5, y = 2) => walls.push({ x, z, w, d, h, y }),
);
const { people, root } = staff;
assert.equal(people.length, 30);
assert.equal(people.filter((a) => a.atDesk).length, 6);
assert.equal(people.filter((a) => a.route).length, 4);
const bodies = root.children.filter((m) => m.name.startsWith("District"));
assert.equal(bodies.length, 15);
assert.equal(new Set(bodies.map((m) => m.material)).size, 1);
// Keep the combined v91 budget across the five costumes, including the
// actual multi-instance buffers, compact shadow batch and shoe contacts.
const tiers = [0, 0, 0];
let bytes = 0;
for (const m of root.children) {
  const g = m.geometry;
  bytes += g.index.array.byteLength + m.instanceMatrix.array.byteLength;
  for (const a of Object.values(g.attributes)) bytes += a.array.byteLength;
}
assert(bytes <= 653606);
const hands = {};
for (const m of bodies) {
  const [, , role, lod] = m.name.split(" ");
  const { index, attributes: g } = m.geometry;
  tiers[+lod] += index.count / 3;
  assert(index.count / 3 < [4500, 700, 270][+lod], m.name);
  assert(g.position.array.every(Number.isFinite));
  assert(g.crowdFlags.array.every((v, i) => v <= [19, 13, 8][i % 3]));
  assert(index.array.every((i) => i < g.position.count));
  if (+lod || !["trader", "broker"].includes(role)) continue;
  const samples = (hands[role] = []);
  for (let i = 0; i < g.position.count; i++) {
    const joint = g.crowdFlags.getY(i);
    if (joint !== 11 && joint !== 12) continue;
    samples.push({
      joint,
      position: new T.Vector3().fromBufferAttribute(g.position, i),
    });
  }
}
assert(tiers[0] <= 20467 && tiers[1] <= 2974 && tiers[2] <= 1177);
const rig = new Float32Array(stride * 4),
  matrix = new T.Matrix4(),
  hand = new T.Vector3(),
  feet = new Map();
function joint(i) {
  return matrix.set(...rig.subarray(i * 12, i * 12 + 12), 0, 0, 0, 1);
}
const viewer = new T.Vector3(102, 2, -111);
let planted = 0,
  reply = 0,
  radio = 0,
  rush = 0;
const keyboard = new Map();
// Keep the lens off the actors to sample each animation once at full detail.
camera.position.set(102, 3.5, -84);
camera.lookAt(102, 3.5, -70);
camera.updateMatrixWorld();
for (let frame = 0; frame < 1440; frame++) {
  const t = frame / 60,
    crash = t > 12 && t < 17 ? 1 : 0;
  staff.update(t, viewer, { crash }, false);
  const talking = new Set();
  for (const a of people) {
    if (frame === 0 || (a.mobile && frame % 5 === 0)) {
      const { x, y, z } = a.pos;
      for (const w of walls) {
        if (w.y > y + 1.82 || w.y + w.h < y + 0.07) continue;
        const dx = Math.max(0, Math.abs(x - w.x) - w.w / 2),
          dz = Math.max(0, Math.abs(z - w.z) - w.d / 2);
        assert(
          dx * dx + dz * dz > 0.23 ** 2,
          a.role + " overlaps a wall or desk",
        );
      }
    }
    appearance(rig, 0, a);
    pose(rig, 0, a, t, 0);
    a.last = t;
    if (frame % 30 === 0) {
      assert(rig.every(Number.isFinite), a.role);
      assert(rig[252] < 0, "missing civic material");
      // Verify continuity of the skeleton through both LOD transitions.
      const other = new Float32Array(rig);
      for (let level = 1; level < 3; level++) {
        pose(other, 0, a, t, level);
        for (const k of [0, 1, 2, 3, 4, 5, 6, 7, 11, 12])
          for (let i = k * 12; i < k * 12 + 12; i++)
            assert(Math.abs(rig[i] - other[i]) < 0.0001, "LOD pose snap");
      }
    }
    if (a.route) {
      for (let foot = 0; foot < 2; foot++) {
        const key = 2 * a.id + foot,
          cycle = (a.phase / Math.PI + (foot ? 1.5 : 0.5)) % 2;
        if (a.walk !== 1 || cycle > 1) {
          feet.delete(key);
          continue;
        }
        const p = new T.Vector3()
          .applyMatrix4(joint(3 + foot))
          .applyMatrix4(a.matrix);
        p.y = 0;
        if (feet.has(key)) {
          assert(p.distanceTo(feet.get(key)) < 0.0001, "sliding planted foot");
          planted++;
        }
        feet.set(key, p);
      }
    } else if (a.atDesk) {
      if (a.urgency > 0.9) rush++;
      // Reach is measured in the scale of each wearer, from the wrist
      // through the fingertips. The brass keyboard tray pitches 0.093 rad.
      let closest = Infinity;
      for (const j of [11, 12]) {
        joint(j);
        for (const sample of hands[a.role]) {
          if (sample.joint !== j) continue;
          const p = hand
            .copy(sample.position)
            .applyMatrix4(matrix)
            .multiply(a.scale);
          p.y += 0.051;
          if (Math.abs(p.x) < 0.188 && p.z > 0.368 && p.z < 0.541)
            closest = Math.min(closest, p.y - (1.038 + (p.z - 0.454) * 0.093));
          if (p.z > 0.24) assert(p.y > 0.959, "arm through the desk");
          if (p.y > 1.157 && p.y < 1.65)
            assert(p.z < 0.64, "arm through the display");
        }
      }
      assert(closest > -0.001, "through the keys");
      keyboard.set(a, Math.min(closest, keyboard.get(a) ?? Infinity));
    } else if (a.role === "security") {
      const tip = new T.Vector3(0.249, 0.664, 0.119).applyMatrix4(joint(12));
      const ear = new T.Vector3(
        0.163 * rig[254],
        1.46 + 0.148 * rig[255],
        0.007,
      ).applyMatrix4(joint(7));
      if (tip.distanceTo(ear) < 0.005) radio++;
    } else {
      // During the crash both traders may gasp at the board together.
      if (a.ring != null && t - a.ring < 1.73) continue;
      const delta = joint(9).elements[13] - joint(7).elements[13];
      if (Math.abs(delta) > 0.0008) {
        const pair =
          a.pair + (a.role === "trader" || a.role === "broker" ? "b" : "a");
        assert(!talking.has(pair), "both speakers talking at once");
        talking.add(pair);
        reply++;
      }
    }
  }
}
assert(planted > 1000 && reply > 1000 && radio > 30 && rush > 300);
assert.equal(keyboard.size, 6);
for (const d of keyboard.values()) assert(d < 0.004, "hands miss keyboard");

// Inspect the actual head transform, independent of the look target.
function yawAt(actor, t) {
  appearance(rig, 0, actor);
  pose(rig, 0, actor, t, 0);
  return Math.atan2(rig[86], rig[94]);
}
for (const actor of people.filter((a) => a.atDesk)) {
  const t =
    (7.69 + 11.3 * 8 - (actorClock(actor.seed, 0) + 19)) /
    actorRate(actor.seed);
  const dir = yawAt(actor, t);
  const peers = people.filter(
    (a) => a.atDesk && a !== actor && a.pos.distanceTo(actor.pos) < 2.5,
  );
  assert(
    Math.abs(dir) > 0.5 &&
      peers.some((a) => {
        const angle = Math.atan2(a.pos.x - actor.pos.x, a.pos.z - actor.pos.z);
        return Math.sin(angle - actor.yaw) * dir > 0;
      }),
    "operator glances away from the station",
  );
}
for (const a of people.filter((a) => a.route)) {
  const { end, speed, turn } = a.route;
  const travel = end / speed + 0.48;
  for (const j of [0, 1]) {
    const t = travel + 0.18 + (travel + turn) * (20 + j) - a.seed * 2.481;
    staff.update(t, viewer, {}, false);
    assert(
      yawAt(a, t) * (j ? -1 : 1) > 0.15,
      "patrol failed to anticipate turn",
    );
  }
}

function look(x, z, X, Z, aspect) {
  camera.position.set(x, 3.53, z);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  camera.lookAt(X, 3.4, Z);
  camera.updateMatrixWorld();
  return update(26, viewer, {}, false);
}
for (const aspect of [4 / 3, 16 / 9, 2.2]) {
  assert.equal(look(99, -134, 99, -128, aspect), 0);
  assert.equal(look(99, -134, 99, -139, aspect), 1);
  assert.equal(look(102, -103, 102, -98, aspect), 0);
  assert.equal(look(102, -103, 109, -104, aspect), 0);
  assert.equal(look(102, -103, 94, -104, aspect), 0);
  assert.equal(look(102, -106, 102, -107, aspect), 2);
  assert.equal(look(99, -122, 99, -130, aspect), 0);
  assert(bodies.some((m) => m.visible && m.name.includes("security")));
}
const shade = root.getObjectByName("Civic foot contact");
assert.equal(shade.geometry.index.count, 18);
let strides = 0;
for (let frame = 0; frame < 90; frame++) {
  const t = 9 + frame / 60;
  camera.position.set(90, 3.7, -119);
  camera.lookAt(90, 3, -124);
  camera.updateMatrixWorld();
  staff.update(t, viewer, {}, false);
  const near = people.filter((a) => a.contact);
  assert.equal(shade.count, 2 * near.length);
  for (const [i, a] of near.entries()) {
    if (!a.mobile || a.walk < 1) continue;
    for (const j of [0, 1]) {
      shade.getMatrixAt(2 * i + j, matrix);
      const spot = new T.Vector3()
        .setFromMatrixPosition(matrix)
        .applyMatrix4(matrix.copy(a.matrix).invert());
      assert(Math.abs(spot.x - (j ? 0.119 : -0.119)) < 0.0001);
      assert(
        Math.abs(
          spot.z -
            a.shins[j * 12 + 11] -
            0.048 * a.shins[j * 12 + 10] -
            0.107 * a.shins[j * 12 + 9],
        ) < 0.0001,
      );
      assert(Math.abs(spot.y - 0.004) < 0.0001);
      strides++;
    }
  }
}
assert(strides > 10, "shoe test never saw a moving patrol");
staff.update(30, viewer, { underground: true }, false);
assert.equal(root.visible, false);

// Every triangle removed from a PCF shadow must already face the sun.
const baseline = createCivic(
  new T.Group(),
  (m) => m,
  null,
  () => {},
);
const a = new T.Vector3(),
  b = a.clone(),
  c = a.clone();
let excluded = 0;
for (let i = 0; i < meshes.length; i++) {
  const mesh = meshes[i],
    g = mesh.geometry;
  if (!g.userData.shadowRange) continue;
  const range = g.userData.shadowRange;
  const original = baseline.meshes[i].geometry;
  const { position, finish } = original.attributes;
  const src = original.index.array,
    dst = g.index.array;
  let j = range.start;
  for (let k = 0; k < src.length; k += 3) {
    if (
      src[k] === dst[j] &&
      src[k + 1] === dst[j + 1] &&
      src[k + 2] === dst[j + 2]
    ) {
      j += 3;
      continue;
    }
    a.fromBufferAttribute(position, src[k]);
    b.fromBufferAttribute(position, src[k + 1]).sub(a);
    c.fromBufferAttribute(position, src[k + 2]).sub(a);
    assert(
      finish.getX(src[k]) < 27 && b.cross(c).normalize().dot(SUN) > 0.017,
      "shadow loss",
    );
    excluded++;
  }
  assert.equal(j, range.start + range.count);
}
assert(excluded > 0);
console.log({ planted, reply, radio, rush, excluded });
