import * as T from "three";
import { builder, finishes } from "./estateFinish.js";
import { capitol } from "./capitol.js";
import { exchange } from "./exchange.js";
import { civicCast } from "./civicCast.js";
import { civicGrounds } from "./civicGrounds.js";
import { tiles } from "./civicTiles.js";
import { marketCrash } from "./civicLight.js";
import { landmarkVisibility } from "./landmarkVisibility.js";

// Offline exporters and tests use the same vertex decode as the shader.
export function readCivicInk(out, offset, id, resort = false) {
  if (id < (resort ? 23 : 24)) {
    for (let j = offset; j < offset + 3; j++) out[j] *= out[j];
  } else if (id < 27) {
    const low = Math.round(out[offset + 2] * 255);
    out[offset] =
      (Math.round(out[offset] * 255) * 16 + (low >> 4)) /
      (resort ? 4096 : 3072);
    out[offset + 1] =
      (Math.round(out[offset + 1] * 255) * 16 + (low & 15)) / 2048;
    out[offset + 2] = 0;
  }
}

// All paintings, names and screens are in the same opaque indexed draw as
// their frames. UV occupies the colour slot on these vertices only.
function painter(b) {
  const quad = new T.PlaneGeometry(),
    oculus = new T.CircleGeometry(0.5, 48);
  const cloth = new T.PlaneGeometry(1, 1, 12, 3);
  const screen = new Set(["terminal", "nyse", "quotes", "record"]);
  function art(name, x, y, z, w, h, yaw = 0, pitch = 0, flag = false) {
    const [left, top, width, height] =
      tiles[
        name === "terminal" && Math.cos(x * 2.17 + z * 3.87) > 0
          ? "depth"
          : name
      ];
    const g = flag ? cloth : name === "apotheosis" ? oculus : quad;
    const uv = g.attributes.uv,
      packed = [];
    for (let j = 0; j < uv.count; j++) {
      let u = uv.getX(j),
        v = 1 - uv.getY(j);
      if (name === "flag" && h > w) [u, v] = [v, u];
      const a = name === "ticker" ? u : (left + 1 + u * (width - 2)) / 1536;
      packed.push(
        Math.round(a * 65535),
        Math.round(((top + 1 + v * (height - 2)) * 65535) / 1024),
        flag ? Math.round(65535 * (yaw ? 1 - u : u)) : 0,
      );
    }
    g.userData.print = packed;
    const finish = flag
      ? 27
      : name === "ticker"
        ? 26
        : screen.has(name)
          ? 25
          : 24;
    b.stamp(g, 0xffffff, finish, x, y, z, w, h, 1, pitch, yaw);
  }
  function flag(x, y, z, w) {
    b.post(0xd8ac56, 8, x, y - 1.62 * w, z, 0.073, w * 3.39, 0.073);
    b.stamp(new T.OctahedronGeometry(0.124), 0xffdd83, 8, x, y + 0.09 * w, z);
    for (const yaw of [0, Math.PI])
      art("flag", x + w / 2, y - w * 0.275, z, w, w * 0.55, yaw, 0, true);
  }
  return { art, flag };
}

// Only opaque sections may occlude. Leave arches, cross streets, side
// doors and the entire central visitor route outside these intervals.
const blockers = [
  // Wing fronts, inner gallery partitions and closed sides of each
  // passage. The open visitor lanes run down the middle of the gallery.
  [0, -129, 80.4, 89.7, 7.2],
  [0, -129, 108.3, 117.6, 7.2],
  [1, 89.86, -143.1, -138.76, 7.25],
  [1, 89.86, -135.24, -129.05, 7.25],
  [1, 108.14, -143.1, -138.76, 7.25],
  [1, 108.14, -135.24, -129.05, 7.25],
  [0, -135.15, 89.86, 93.34, 7.19],
  [0, -135.15, 104.66, 108.14, 7.19],
  [0, -138.85, 89.86, 93.34, 7.19],
  [0, -138.85, 104.66, 108.14, 7.19],
  [0, -130.65, 90, 97.17, 7],
  [0, -130.65, 100.83, 108, 7],
  [0, -143.25, 80.2, 117.8, 7],
  [0, -107.8, 94.5, 109.5, 6.6],
  [0, -100.17, 94.5, 100.36, 6.6],
  [0, -100.17, 103.64, 109.5, 6.6],
  [0, -115, 96.5, 107.5, 23],
  [0, -113, 81, 89, 18],
  [0, -115, 109, 117, 16],
  [0, -104, 81.5, 88.5, 14],
  [0, -92, 83, 91, 10],
  [0, -105, 113.5, 120.5, 19],
  [0, -95, 114.5, 121.5, 16],
  [1, 80.21, -143.1, -128.9, 7],
  [1, 117.79, -143.1, -128.9, 7],
  [1, 102, -120, -110, 23],
  [1, 113, -119, -111, 16],
  [1, 85, -117, -109, 18],
  [1, 94.67, -102.6, -100.1, 6.6],
  [1, 109.33, -102.6, -100.1, 6.6],
  [1, 94.67, -107.85, -105.4, 6.6],
  [1, 109.33, -107.85, -105.4, 6.6],
  [1, 85, -108, -100, 14],
  [1, 87, -96.5, -87.5, 10],
  [1, 117, -109, -101, 19],
  [1, 118, -99.5, -90.5, 16],
];

// Both halls use opaque window glass. If an indoor camera cannot see
// a doorway, the exterior grounds and neighbouring district cannot
// contribute pixels. Expand the openings to include both jambs and lintel.
function sealedRoom(camera) {
  if (!camera) return () => 0;
  const frustum = new T.Frustum(),
    view = new T.Matrix4();
  const portal = (x, z, width, depth) =>
    new T.Box3(
      new T.Vector3(x - width, 1.92, z - depth),
      new T.Vector3(x + width, 6.55, z + depth),
    );
  const capitol = portal(99, -130.64, 2.02, 0.38);
  const doors = [
    portal(102, -100.17, 1.8, 0.36),
    portal(94.67, -104, 0.36, 1.68),
    portal(109.33, -104, 0.36, 1.68),
  ];
  return () => {
    const { x, y, z } = camera.position;
    if (y <= 2 || y >= 8.4) return 0;
    const hill = x > 80.56 && x < 117.44 && z > -142.76 && z < -131.05;
    const floor = x > 95 && x < 109 && z > -107.55 && z < -100.56;
    if (!hill && !floor) return 0;
    frustum.setFromProjectionMatrix(
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    if (hill) return frustum.intersectsBox(capitol) ? 0 : 1;
    for (const door of doors) if (frustum.intersectsBox(door)) return 0;
    return 2;
  };
}

export function createCivic(parent, instrument, camera, wall) {
  const b = builder(finishes(instrument, "civic"));
  const { art, flag } = painter(b);
  const meshes = [];
  function building(make, x, z, hill) {
    const groups = {};
    function batch(kind, name) {
      if (kind === "dress" && !hill)
        art("ticker", 102, 6.27, -97.37, 13.58, 0.54);
      const mesh = b.flush(parent, name, kind === "core" || kind === "towers");
      mesh.userData.zone = kind;
      mesh.userData.civicShell = mesh.castShadow;
      meshes.push(mesh);
      (groups[kind] ??= []).push(mesh);
    }
    make({ b, wall, batch, art, flag });
    // Keep the street bays narrow while sharing one test up each
    // half-column. A lower pitch inside separates the balcony and desks.
    const compact = landmarkVisibility(
      camera,
      parent.position,
      [
        ...groups.core,
        ...(groups.towers || []),
        ...groups.dress,
        ...(groups.highrise || []),
      ],
      blockers,
      hill ? 0.441 : 0.515,
      [2.1, 3.25, 2.05],
      true,
    );
    // The outer façades stay active beyond the last sight lines into
    // either building. Keep the cached indoor batches asleep until then.
    const roomView = landmarkVisibility(
      camera,
      parent.position,
      groups.room,
      blockers,
      0.195,
      [2.2, 2.3, 2.06],
    );
    // A closed room in the other district has no sightline to this
    // building. Keep the immutable shadow index ranges available. Save
    // the current colour prefix so an unchanged view can reuse its cache.
    const shells = [...groups.core, ...(groups.towers || []), ...groups.room];
    const savedCounts = new Float64Array(shells.length);
    let masked = false;
    let near = true;
    return (eye, hide, inside) => {
      const dx = eye.x - x,
        dz = eye.z - z,
        r2 = dx * dx + dz * dz;
      if (near ? r2 > 62 ** 2 : r2 < 57 ** 2) near = !near;
      const on = near && !hide;
      const blocked = inside === (hill ? 2 : 1);
      if (blocked !== masked) {
        masked = blocked;
        for (let i = 0; i < shells.length; i++) {
          const g = shells[i].geometry;
          if (blocked) savedCounts[i] = g.drawRange.count;
          g.setDrawRange(0, blocked ? 0 : savedCounts[i]);
        }
      }
      for (const m of groups.far)
        m.visible = !near && !hide && !blocked && r2 < (hill ? 276 : 220) ** 2;
      for (const m of groups.core) m.visible = on;
      for (const m of groups.dress) m.visible = on && !blocked && r2 < 54 ** 2;
      if (!hill) {
        for (const m of groups.towers) m.visible = on;
        for (const m of groups.highrise)
          m.visible = on && !blocked && r2 < 49 ** 2;
      }
      // Open portals are also visible obliquely. Keep the floor and
      // furnishings active out to the last sight line through a doorway.
      const room = on && r2 < 35 ** 2 && (hill ? dz >= -7 : dz >= -4.15);
      for (const m of groups.room) m.visible = room;
      // The public galleries have a continuous inner vault. Once the
      // door is out of view the upper cast-iron skin is fully behind it.
      // Keep the lower dresswork around the internal window reveals.
      if (blocked) return;
      if (on)
        compact(hill && inside === 1 ? parent.position.y + 8.8 : Infinity);
      if (room) roomView();
    };
  }
  const rotunda = building(capitol, 99, -137, true);
  const market = building(exchange, 102, -104, false);
  const grounds = civicGrounds(parent, instrument, camera, wall, blockers);
  const enclosure = sealedRoom(camera);
  const staff = civicCast(parent, instrument, camera, blockers);
  return {
    staff,
    meshes,
    update(t, p, s, hide) {
      const eye = camera?.position || p;
      const inside = hide ? 0 : enclosure();
      rotunda(eye, hide, inside);
      market(eye, hide, inside);
      marketCrash.value = s.crash > 0 ? 1 : 0;
      grounds(t, p, s, hide || inside !== 0);
      staff.update(t, p, s, hide, inside);
      return inside;
    },
  };
}
