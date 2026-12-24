import * as T from "three";
import { builder } from "./estateFinish.js";
import { architecturalMaterial } from "./architecture.js";
import { gardenTrim, plantedMaterial } from "./gardenMaterials.js";
import { blooms } from "./gardens.js";
import { landmarkVisibility } from "./landmarkVisibility.js";
import { rng } from "./land.js";

// Heights above the two-metre district datum. The lighting bake and the
// actual globes share these positions, including both ends of the passage.
const hillLamps = [
  [81, 2.68, -125.85],
  [117, 2.68, -125.85],
  [93.5, 2.68, -121.54],
  [104.5, 2.68, -121.54],
  [89, 2.68, -144.4],
  [109, 2.68, -144.4],
];
const exchangeLamps = [
  [92.1, 2.91, -98.8],
  [111.9, 2.91, -98.8],
  [92.1, 2.91, -89.35],
  [111.9, 2.91, -89.35],
  [90, 2.91, -107.55],
  [112.1, 2.91, -107.55],
];
export const civicLamps = [...hillLamps, ...exchangeLamps];

const bronze = 0x9e7140,
  iron = 0x283638,
  gold = 0xd8b16d,
  limestone = 0xd2c5ac,
  granite = 0x918f87,
  basalt = 0x535862,
  tau = 2 * Math.PI;
function lathe(profile, n = 7) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    n,
  );
}
const shaft = lathe([
  [0.22, 0],
  [0.22, 0.11],
  [0.15, 0.17],
  [0.135, 0.52],
  [0.077, 0.63],
  [0.05, 2.18],
  [0.12, 2.25],
  [0.12, 2.31],
]);
const collar = lathe([
  [0.055, -0.06],
  [0.106, -0.031],
  [0.106, 0.022],
  [0.057, 0.057],
]);
const streetCap = lathe(
  [
    [0.31, 0],
    [0.32, 0.05],
    [0.125, 0.18],
    [0.076, 0.26],
    [0.04, 0.31],
    [0, 0.35],
  ],
  6,
);
const lantern = lathe(
  [
    [0.137, -0.255],
    [0.234, -0.042],
    [0.253, 0.22],
  ],
  6,
);
const globe = new T.SphereGeometry(1, 8, 5);
const bollard = lathe(
  [
    [0.134, 0],
    [0.134, 0.09],
    [0.1, 0.142],
    [0.092, 0.57],
    [0.121, 0.655],
    [0.096, 0.691],
    [0, 0.708],
  ],
  8,
);
const branch = new T.CylinderGeometry(0.53, 1, 1, 5, 1, true);
const crown = new T.IcosahedronGeometry(1);
crown.setAttribute("normal", crown.attributes.position);

function site(parent, camera, wall, market, surfaces, hedge, leaf, blockers) {
  const root = new T.Group();
  root.name = market ? "Broad Street plaza" : "Capitol grounds";
  root.userData.outdoorLighting = true;
  parent.add(root);
  const b = builder(surfaces),
    g = builder(hedge),
    seed = rng(market ? 13219 : 8503),
    plants = [];
  // Lay out the stones in neighbouring fields. Tread heights stay within
  // the thickness of the district's existing walkways and portico sills.
  function pave(tint, finish, x, z, w, d, y = 0.016) {
    b.panel(tint, finish, x, y, z, w, d, 1, -Math.PI / 2);
  }
  function frame(x, z, w, d, r, color, finish, y) {
    for (const dir of [-1, 1]) {
      pave(color, finish, x, z + dir * (d - r) * 0.5, w, r, y);
      pave(color, finish, x + dir * (w - r) * 0.5, z, r, d - 2 * r, y);
    }
  }
  function rose(x, z, r, y) {
    // An eight-point compass rose cut into the granite at the crossing.
    b.stamp(
      new T.CircleGeometry(r, 40),
      basalt,
      20,
      x,
      y,
      z,
      1,
      1,
      1,
      -Math.PI / 2,
    );
    for (const [size, width] of [
      [1, 0.043],
      [0.893, 0.017],
      [0.427, 0.027],
    ]) {
      b.stamp(
        new T.RingGeometry(r * (size - width), r * size, 40),
        gold,
        8,
        x,
        y + 0.006,
        z,
        1,
        1,
        1,
        -Math.PI / 2,
      );
    }
    for (const half of [-1, 1]) {
      const p = new T.Shape();
      p.moveTo(0, 0);
      p.lineTo(0.109 * half, 0.282);
      p.lineTo(0, 0.842);
      p.closePath();
      const face = new T.ShapeGeometry(p);
      for (let i = 0; i < 8; i++) {
        const size = i % 2 ? r * 0.74 : r;
        b.stamp(
          face,
          half === 1 ? gold : limestone,
          half === 1 ? 8 : 20,
          x,
          y + 0.012,
          z,
          size,
          size,
          1,
          -Math.PI / 2,
          (i * tau) / 8,
        );
      }
    }
  }
  if (market) {
    // Wall-to-wall shared street, a dark cobbled carriageway, granite
    // sidewalks, brass drainage grilles and a banded forecourt.
    pave(granite, 15, 101, -103, 42, 34);
    pave(0xb4ac9d, 11, 102, -92.8, 21.8, 8.6, 0.022);
    frame(102, -92.8, 21.75, 8.54, 0.31, basalt, 20, 0.029);
    frame(102, -92.8, 20.83, 7.62, 0.054, bronze, 8, 0.029);
    for (const s of [-1, 1]) {
      const x = 102 + s * 10.2;
      pave(0x76777b, 11, x, -103.55, 3.39, 12.9, 0.023);
      for (const side of [-1, 1]) {
        pave(0xc4bdaf, 20, x + side * 1.62, -103.55, 0.18, 12.9, 0.03);
        pave(0x535254, 8, x + side * 1.46, -103.55, 0.066, 12.9, 0.03);
        for (const z of [-99.88, -106.1]) {
          const a = x + side * 1.28;
          pave(iron, 8, a, z, 0.28, 0.78, 0.03);
          for (let j = -4; j <= 4; j++)
            pave(0x665e53, 8, a, z + j * 0.075, 0.264, 0.029, 0.036);
        }
      }
      for (let i = 0; i < 3; i++) {
        const a = 102 + s * (4.41 + i * 2.04);
        pave(0x8e827a, 20, a, -92.8, 0.173, 7.3, 0.03);
        for (const z of [-95.62, -89.98])
          pave(0xc99e60, 8, a, z, 0.15, 0.15, 0.036);
      }
    }
    rose(102, -92.8, 2.53, 0.03);
    // Western spur joins the Mall without introducing a kerb across the route.
    pave(limestone, 15, 77.8, -109.31, 4.4, 25.82);
    pave(limestone, 15, 79, -97.56, 2, 2.3, 0.022);
  } else {
    // Limestone front walk and rear carriage drive. Preserve the broad
    // unobstructed forecourt along the full width of the west front.
    pave(limestone, 15, 99, -123.92, 43.2, 3.4);
    pave(limestone, 15, 76.5, -123.92, 1.8, 3.4);
    pave(0xd9ccba, 11, 99, -126.37, 16.5, 1.5);
    pave(0xd9ccba, 11, 99, -121.1, 5.9, 2.24);
    pave(0xd9ccba, 11, 99, -123.92, 5.9, 3.4, 0.023);
    pave(limestone, 15, 99, -145.55, 41.6, 1.95);
    for (const side of [-1, 1]) {
      const wing = 99 + side * 12.27;
      pave(granite, 20, wing, -122.34, 18.66, 0.16, 0.024);
      pave(granite, 20, 99 + side * 14.92, -125.52, 13.3, 0.16, 0.024);
      pave(0xc1b7a8, 15, 99 + side * 20.52, -135.1, 1.85, 18.96);
      pave(0xc1b7a8, 15, 99 + side * 6, -144.08, 3, 0.99);
      pave(granite, 20, 99 + side * 2.82, -123.56, 0.18, 7.1, 0.031);
      pave(0xb2a392, 20, 99 + side * 2.53, -123.56, 0.06, 7.1, 0.031);
    }
    rose(99, -123.92, 1.41, 0.03);
  }
  b.flush(root, "Civic paving", false);
  function spray(x, y, z, w, h, tile, n = 2, tilt = 0.24, power = 1) {
    const yaw = seed() * Math.PI;
    for (let k = 0; k < n; k++) {
      plants.push([
        x,
        y,
        z,
        yaw + (k * Math.PI) / n,
        (seed() - 0.5) * tilt * 2,
        w,
        h,
        tile,
        power,
      ]);
    }
  }
  const up = new T.Vector3(0, 1, 0),
    axis = new T.Vector3(),
    q = new T.Quaternion();
  function limb(x, y, z, a, b, c, r) {
    axis.set(a - x, b - y, c - z);
    const h = axis.length();
    g.stamp(
      branch,
      0x61412b,
      2,
      (x + a) / 2,
      (y + b) / 2,
      (z + c) / 2,
      r,
      h,
      r,
      q.setFromUnitVectors(up, axis.normalize()),
    );
  }
  function tree(x, z, h, flowering = false) {
    const a = x + (seed() - 0.5) * 0.34,
      scale = h * (market ? 0.219 : 0.275),
      tile = flowering ? 14 : 13;
    wall(x, z, 0.3, 0.3, 2.4);
    limb(x, -0.015, z, a, h * 0.63, z, 0.143);
    g.stamp(
      crown,
      flowering ? 0xceca99 : 0xc3ce87,
      1,
      a,
      h * 0.704,
      z,
      scale,
      h * 0.225,
      scale * 0.88,
    );
    const angle = seed() * tau;
    for (let i = 0; i < 6; i++) {
      const u = angle + 2.4 * i,
        r = scale * (0.58 + seed() * 0.38);
      const xx = a + Math.cos(u) * r,
        zz = z + Math.sin(u) * r,
        y = (0.56 + i * 0.037) * h;
      limb(a, h * (0.346 + 0.039 * i), z, xx, y, zz, 0.059);
      spray(
        xx,
        y - 0.64 * scale,
        zz,
        scale * 1.62,
        scale * (1.4 + seed() * 0.34),
        tile,
        2,
        0.56,
        1.19,
      );
    }
    spray(a, h * 0.62, z, scale * 2.02, h * 0.43, tile, 3, 0.36, 1.28);
  }
  function boxwood(x, z, width, depth, raised, tile) {
    const y = raised ? 0.47 : 0.14,
      w = width - 0.15,
      d = depth - 0.15;
    const stone = raised ? basalt : limestone;
    b.post(stone, 20, x, y / 2, z, width - 0.052, y, depth - 0.052);
    b.box(raised ? granite : 0xbbae93, 20, x, y - 0.035, z, width, 0.07, depth);
    if (raised) {
      b.post(iron, 8, x, 0.081, z, width - 0.028, 0.115, depth - 0.028);
      b.post(bronze, 8, x, y - 0.111, z, width - 0.04, 0.026, depth - 0.04);
      wall(x, z, width - 0.05, depth - 0.05, y + 0.17);
    }
    g.box(0xbac592, 1, x, y + 0.078, z, w, 0.2, d);
    const count = Math.ceil(w / 0.45);
    for (let i = 0; i < count; i++) {
      const a = x + ((i + 0.5) / count - 0.5) * w;
      spray(
        a,
        y + 0.053,
        z + (seed() - 0.5) * 0.33,
        0.59,
        0.43 + seed() * 0.16,
        i % 4 ? tile : 0,
        2,
        0.23,
        1.13,
      );
      for (const s of [-1, 1]) {
        spray(
          a,
          y + 0.031,
          z + s * (d / 2 - 0.061),
          0.66,
          0.245 + seed() * 0.09,
          12,
          1,
          0.34,
        );
      }
    }
  }
  function bench(x, z, direction) {
    for (const s of [-1, 1]) {
      const xx = x + s * 0.716;
      b.post(iron, 8, xx, 0.24, z, 0.087, 0.415, 0.46);
      b.post(
        iron,
        8,
        xx,
        0.685,
        z - 0.221 * direction,
        0.073,
        0.584,
        0.063,
        -0.158 * direction,
      );
      b.box(bronze, 8, xx, 0.63, z, 0.064, 0.052, 0.503);
      b.post(iron, 8, xx, 0.528, z + 0.18 * direction, 0.047, 0.185, 0.048);
    }
    for (let i = 0; i < 4; i++) {
      b.box(0xa16b45, 7, x, 0.448, z + (i - 1.5) * 0.119, 1.89, 0.051, 0.103);
      b.box(
        0x815033,
        7,
        x,
        0.53 + 0.112 * i,
        z - direction * (0.166 + i * 0.019),
        1.89,
        0.09,
        0.042,
        -0.158 * direction,
      );
    }
    wall(x, z, 1.81, 0.48, 0.92);
  }
  for (const [x, y, z] of market ? exchangeLamps : hillLamps) {
    const foot = market ? 0.033 : 0.014;
    b.stamp(shaft, iron, 8, x, foot, z, 1, (y - 0.25 - foot) / 2.31, 1);
    b.stamp(collar, bronze, 8, x, y - 0.444, z);
    b.stamp(collar, bronze, 8, x, 0.696, z, 0.88, 0.58, 0.88);
    if (market) {
      b.stamp(lantern, 0xffcf85, 9, x, y, z);
      b.stamp(streetCap, iron, 8, x, y + 0.217, z);
      for (let i = 0; i < 6; i++) {
        const u = (i * tau) / 6;
        b.post(
          iron,
          8,
          x + 0.203 * Math.sin(u),
          y - 0.016,
          z + 0.203 * Math.cos(u),
          0.028,
          0.51,
          0.03,
          0.238,
          u,
        );
      }
    } else {
      b.stamp(globe, 0xffdc99, 9, x, y, z, 0.248, 0.281, 0.248);
      b.stamp(globe, bronze, 8, x, y + 0.264, z, 0.091, 0.051, 0.091);
    }
    wall(x, z, 0.292, 0.292, y + 0.236);
  }
  if (market) {
    for (const x of [93.6, 95.65, 97.7, 99.75, 104.25, 106.3, 108.35, 110.4]) {
      b.stamp(bollard, iron, 8, x, 0.032, -89.34);
      b.stamp(collar, bronze, 8, x, 0.594, -89.34, 1.04, 0.46, 1.04);
      wall(x, -89.34, 0.19, 0.19, 0.68);
    }
    for (const side of [-1, 1]) {
      const x = 102 + side * 7.1;
      boxwood(x, -86.6, 3.39, 1.03, true, 2);
      tree(x, -86.6, 4.18 + seed() * 0.51);
      bench(x - side * 3, -86.6, -1);
      boxwood(side < 0 ? 91.44 : 113.52, -97.52, 1.04, 0.89, true, 1);
    }
    for (const [x, z] of [
      [90.13, -101.74],
      [111.87, -101.74],
      [79.3, -113.28],
      [119.71, -88.14],
    ]) {
      boxwood(x, z, 1.29, 1.29, true, 10);
      tree(x, z, 3.79 + seed() * 0.68);
    }
  } else {
    for (const side of [-1, 1]) {
      const x = 99 + side * 14;
      boxwood(x, -126.13, 5.65, 0.768, false, 1);
      boxwood(99 + side * 10.4, -121.38, 4.8, 0.95, false, 2);
      boxwood(x, -144.022, 6.57, 0.73, false, 0);
      bench(99 + side * 6.94, -121.64, -1);
      bench(99 + side * 9.82, -147.15, 1);
      tree(99 + side * 15.83, -121.12, 4.36, true);
      tree(99 + side * 16.63, -149.06, 6.5);
      tree(99 + side * 6.24, -149.87, 5.86, true);
      tree(99 + side * 22.22, -132.55, 4.88);
    }
  }
  const fittings = b.flush(root, "Civic lanterns, benches and bollards", false);
  const woody = g.flush(root, "Civic hedges and ornamental trees");
  const foliage = blooms(leaf, plants, root);
  // Cull tiny fittings and individual sprays as the camera moves behind
  // a façade. Branch cores cast the only dynamic vegetation shadows.
  const compact = landmarkVisibility(
    camera,
    new T.Vector3(0, 2, 0),
    [fittings, foliage],
    blockers,
    market ? 0.42 : 0.51,
  );
  return (p, s, hide) => {
    const eye = camera?.position || p;
    const dx = eye.x - (market ? 101 : 99),
      dz = eye.z + (market ? 103 : 134),
      d2 = dx * dx + dz * dz;
    root.visible = !hide && !s?.underground && d2 < 84 * 84;
    if (!root.visible) return;
    woody.castShadow = d2 < 39 * 39;
    foliage.visible = d2 < 60 * 60;
    fittings.visible = d2 < 54 * 54;
    if (foliage.visible) compact();
  };
}

export function civicGrounds(parent, instrument, camera, wall, blockers = []) {
  const surfaces = architecturalMaterial(instrument, "civic"),
    hedge = gardenTrim(instrument),
    leaf = plantedMaterial(instrument);
  const park = site(
    parent,
    camera,
    wall,
    false,
    surfaces,
    hedge,
    leaf,
    blockers,
  );
  const plaza = site(
    parent,
    camera,
    wall,
    true,
    surfaces,
    hedge,
    leaf,
    blockers,
  );
  return (t, p, s, hide) => {
    park(p, s, hide);
    plaza(p, s, hide);
  };
}
