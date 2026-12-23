import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { crowdBuilder } from "./crowdTools.js";
import { head } from "./crowdHead.js";
import { body } from "./crowdBody.js";
import { appearance, pose, stride } from "./crowdMotion.js";
import { crowdMaterials } from "./crowd.js";
import { placard, placardSilhouette } from "./placard.js";
import { covers } from "./landmarkVisibility.js";

const signs = { value: null };
const originX = 65.38,
  originZ = -87.79;
// Location, orientation and individual proportions in front of the south drive.
const line = [
  [-4, 0.94, 0.53, 0.962, 0.983],
  [-2.29, 0.46, 0.79, 1.027, 0.977],
  [-0.22, -0.17, 0.46, 1.048, 1.096],
  [1.82, -0.51, 0.91, 0.941, 0.955],
  [4, -1.36, 0.66, 1.008, 1.031],
];
// Skin, hair, jacket, trousers, stitching, shirt.
const dye = [
  [0xd59268, 0x3d281f, 0x447399, 0x8c694b, 0xe6bf79, 0xfff1d8],
  [0xb57251, 0x2c2220, 0xe6a72e, 0x3d526a, 0xf6eee0, 0xcfdbe7],
  [0xeeb792, 0x79442a, 0x9b3433, 0x4c6981, 0xeab895, 0xf5ecdc],
  [0x85482e, 0x241b1e, 0x31526b, 0x3c3841, 0xe3803c, 0xf9efdf],
  [0xe6ab89, 0xa8a7a3, 0x306d68, 0x5f4336, 0xdd6b43, 0xffe6cc],
];
const seeds = [9, 18, 14, 7, 12];

// Lightweight articulated shadow caster with a separate silhouette for the board.
// The real outfit and the proxy share a pose, including both elbows and hands.
const crown = new T.SphereGeometry(1, 6, 4);
function silhouette(b, i) {
  const timber = 0xffffff;
  b.part(0);
  b.box(timber, 0, 0, 1.108, 0, 0.41, 0.65, 0.25);
  b.part(7);
  b.stamp(crown, timber, 0, 0, 1.617, 0, 0.148, i === 3 ? 0.229 : 0.196, 0.163);
  for (const s of [-1, 1]) {
    const j = s === 1 ? 1 : 0;
    b.part(3 + j);
    b.rod(
      timber,
      0,
      [s * 0.11, 0.015, 0.014],
      [s * 0.105, 0.87, 0],
      0.085,
      0.112,
      5,
      false,
    );
    const bend = j ? [0.303, 1.089, 0.108] : [-0.261, 1.08, -0.015];
    b.part(5 + j);
    b.rod(timber, 0, bend, [s * 0.21, 1.35, 0], 0.073, 0.096, 4, false);
    b.part(11 + j);
    b.rod(
      timber,
      0,
      j ? [0.35, 1.263, 0.366] : [-0.262, 0.711, 0.091],
      bend,
      0.057,
      0.073,
      4,
      true,
    );
  }
  placardSilhouette(b, i);
}

function costumes(i) {
  return [0, 1, 2, 3].map((lod) => {
    const b = crowdBuilder();
    if (lod === 3) silhouette(b, i);
    else {
      body(b, "protest", lod, i);
      head(b, "protest", lod, i);
      placard(b, i, lod);
    }
    const g = b.finish();
    g.setAttribute(
      "seat",
      new T.BufferAttribute(
        new Uint8Array(g.attributes.position.count).fill(i),
        1,
      ),
    );
    return g;
  });
}

// Static vertex streams for all five outfits. Keep index slices for the three
// levels, repacking visible triangles only when someone's level changes.
function prepare(sets) {
  const geometry = mergeGeometries(sets.flat());
  const original = geometry.index.array;
  let offset = 0,
    capacity = 0;
  const slices = sets.map((set) => {
    capacity += set[0].index.count + set[3].index.count;
    return set.map((g) => {
      const start = offset;
      offset += g.index.count;
      return original.subarray(start, offset);
    });
  });
  geometry.setIndex(
    new T.BufferAttribute(new original.constructor(capacity), 1).setUsage(
      T.DynamicDrawUsage,
    ),
  );
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 1.52, 0), 5.83);
  geometry.setDrawRange(0, 0);
  return { geometry, slices };
}

let prepared;
export async function loadPlacards(texLoad) {
  const task = texLoad("placards.ktx2");
  const sets = [];
  for (let i = 0; i < line.length; i++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    sets.push(costumes(i));
  }
  prepared = prepare(sets);
  const t = await task;
  t.flipY = false;
  t.needsUpdate = true;
  signs.value = t;
}

export function demonstration(root, instrument, camera) {
  const { geometry: g, slices } =
    prepared ?? prepare(line.map((_, i) => costumes(i)));
  prepared = undefined;
  const data = new Float32Array(stride * 4 * line.length);
  const table = new T.DataTexture(
    data,
    stride,
    line.length,
    T.RGBAFormat,
    T.FloatType,
  );
  const { mat, depth } = crowdMaterials(instrument, table, signs);
  const mesh = new T.Mesh(g, mat);
  mesh.name = "Save Our Parks";
  mesh.position.set(originX, 0, originZ);
  mesh.userData.crowd = true;
  mesh.customDepthMaterial = depth;
  mesh.receiveShadow = true;
  mesh.visible = false;
  root.add(mesh);
  const shadows = (g.userData.shadowRange = { start: 0, count: 0 });
  let beauty = 0;
  mesh.onBeforeShadow = () => g.setDrawRange(shadows.start, shadows.count);
  mesh.onAfterShadow = () => g.setDrawRange(0, beauty);
  const people = line.map(([x, z, angle, h, w], i) => {
    const yaw = Math.PI + angle;
    const matrix = new T.Matrix4()
      .makeRotationY(yaw)
      .scale(new T.Vector3(w, h, w))
      .setPosition(x, 0, z);
    const pos = new T.Vector3(x + originX, root.position.y, z + originZ);
    const box = new T.Box3(
      new T.Vector3(pos.x - 1.32, pos.y - 0.004, pos.z - 1.23),
      new T.Vector3(pos.x + 0.78, pos.y + 3.44, pos.z + 0.61),
    );
    const [skin, hair, coat, pants, trim, shirt] = dye[i];
    const wardrobe = {
      1: skin,
      2: hair,
      3: coat,
      4: pants,
      5: trim,
      6: shirt,
      15: skin,
      17: skin,
    };
    const who = {
      role: "protest",
      variant: i,
      seed: seeds[i],
      pair: 0,
      gaze: 0,
      wardrobe,
      matrix,
      pos,
      yaw,
      box,
      level: -1,
      cast: false,
      next: -1,
      last: 0,
    };
    appearance(data, i, who);
    return who;
  });
  const view = new T.Matrix4(),
    frustum = new T.Frustum(),
    castArea = new T.Box3();
  const front = {
    x: 0,
    plane: -99,
    left: 57.75,
    right: 72,
    y: root.position.y - 0.06,
    top: root.position.y + 4.38,
  };
  function submit() {
    const index = g.index;
    let cursor = 0;
    for (const a of people)
      if (a.level >= 0) {
        const piece = slices[a.variant][a.level];
        index.array.set(piece, cursor);
        cursor += piece.length;
      }
    beauty = cursor;
    for (const a of people)
      if (a.cast) {
        const proxy = slices[a.variant][3];
        index.array.set(proxy, cursor);
        cursor += proxy.length;
      }
    index.clearUpdateRanges();
    if (cursor) {
      index.addUpdateRange(0, cursor);
      index.needsUpdate = true;
    }
    mesh.castShadow = cursor > beauty;
    shadows.start = beauty;
    shadows.count = cursor - beauty;
    g.setDrawRange(0, beauty);
  }
  return (t, p, s, indoors) => {
    const eye = camera?.position ?? p;
    if (
      indoors ||
      s.underground ||
      !(s.bank >= 1e4 || s.scrutiny > 1 || s.chapter === 1) ||
      (eye.x - originX) ** 2 + (eye.z - originZ) ** 2 > 97 ** 2
    ) {
      mesh.visible = false;
      return;
    }
    if (camera)
      frustum.setFromProjectionMatrix(
        view.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
    let changed = false,
      posed = false;
    for (const a of people) {
      const dist =
        (eye.x - a.pos.x) ** 2 +
        (eye.y - a.pos.y - 1.16) ** 2 +
        (eye.z - a.pos.z) ** 2;
      const outside = eye.z >= -99 || !covers(front, eye, a.box);
      const visible = outside && (!camera || frustum.intersectsBox(a.box));
      let cast = outside && dist < 17 ** 2;
      if (cast && !visible) {
        // Allow a person just outside the frame to cast into the view.
        castArea.copy(a.box);
        castArea.min.x -= 3.7;
        castArea.max.z += 12.8;
        cast = frustum.intersectsBox(castArea);
      }
      const level = !visible
        ? -1
        : dist < (a.level === 0 ? 4.41 : 3.79) ** 2
          ? 0
          : dist < (a.level === 0 || a.level === 1 ? 11.85 : 10.41) ** 2
            ? 1
            : 2;
      const swap = a.level !== level || a.cast !== cast;
      changed ||= swap;
      a.level = level;
      a.cast = cast;
      if (level < 0 && !cast) continue;
      if (!swap && t >= a.last && t < a.next) continue;
      const dx = p.x - a.pos.x,
        dz = p.z - a.pos.z;
      const angle = Math.atan2(dx, dz) - a.yaw;
      const gaze =
        T.MathUtils.clamp(
          Math.atan2(Math.sin(angle), Math.cos(angle)),
          -0.6,
          0.6,
        ) *
        T.MathUtils.smoothstep(Math.cos(angle), -0.45, 0.2) *
        (1 - T.MathUtils.smoothstep(dx * dx + dz * dz, 2, 33));
      a.gaze = T.MathUtils.damp(a.gaze, gaze, 4.7, Math.max(0, t - a.last));
      pose(data, a.variant, a, t, level < 0 ? 2 : level);
      posed = true;
      a.last = t;
      a.next = t + (level === 0 ? 0 : level === 1 ? 0.032 : 0.098);
    }
    if (changed) submit();
    if (posed) table.needsUpdate = true;
    mesh.visible = beauty > 0 || mesh.castShadow;
  };
}
