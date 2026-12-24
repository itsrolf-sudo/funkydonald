import * as T from "three";
import { builder } from "./estateFinish.js";
import { architecturalMaterial } from "./architecture.js";
import { gardenTrim, plantedMaterial } from "./gardenMaterials.js";
import { blooms } from "./gardens.js";
import { landmarkVisibility } from "./landmarkVisibility.js";
import { tiles } from "./civicTiles.js";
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
  const g = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    n,
  );
  // Weld both poles and omit the zero-area fans common on street finials.
  const pos = g.attributes.position,
    normal = g.attributes.normal;
  for (let j = 0; j < pos.count; j++)
    if (profile[j % profile.length][0] === 0)
      normal.setXYZ(j, 0, j % profile.length === 0 ? -1 : 1, 0);
  const order = [];
  for (let j = 0; j < g.index.count; j += 3) {
    const a = g.index.getX(j),
      b = g.index.getX(j + 1),
      c = g.index.getX(j + 2);
    if (
      [a, b, c].filter((i) => profile[i % profile.length][0] === 0).length < 2
    )
      order.push(a, b, c);
  }
  return g.setIndex(order);
}
// Open profiles stop where one casting seats in the next. The
// sandstone plinth and tapered bronze shaft on the Hill follow the
// lamps flanking the central Capitol approach.
const districtStem = lathe(
  [
    [0.211, 0],
    [0.149, 0.177],
    [0.157, 0.493],
    [0.083, 0.57],
    [0.047, 2.146],
    [0.137, 2.243],
  ],
  6,
);
const plinth = lathe(
  [
    [0.371, 0],
    [0.292, 0.156],
    [0.248, 0.684],
    [0.297, 0.733],
    [0.291, 0.806],
  ],
  4,
).rotateY(Math.PI / 4);
const federalStem = lathe(
  [
    [0.226, 0.75],
    [0.208, 0.939],
    [0.139, 1.03],
    [0.091, 1.784],
    [0.131, 1.843],
    [0.06, 1.946],
    [0.043, 2.174],
    [0.18, 2.295],
  ],
  6,
);
const collar = lathe(
  [
    [0.16, -0.027],
    [0.12, 0.062],
  ],
  6,
);
// A spun bronze cup flares up from the post. The sockets are left
// open to receive the shaft below and trailing foliage above.
const cup = lathe(
  [
    [0.081, -0.149],
    [0.191, -0.068],
    [0.208, 0.018],
  ],
  7,
);
const navel = lathe(
  [
    [0.166, 0],
    [0.06, 0.069],
    [0, 0.151],
  ],
  5,
);
const finial = new T.OctahedronGeometry(1);
finial.setAttribute("normal", finial.attributes.position);
// A flat enamel badge can be triangulated across the rim. Retain
// the full outline and planar UVs without the centre and its spokes.
function plate(r, n) {
  const geo = new T.CircleGeometry(r, n);
  for (const k of ["position", "normal", "uv"]) {
    const attr = geo.attributes[k],
      d = attr.itemSize;
    geo.setAttribute(
      k,
      new T.Float32BufferAttribute(attr.array.slice(d, (n + 1) * d), d),
    );
  }
  const indices = [];
  for (let i = 1; i < n - 1; i++) indices.push(0, i, i + 1);
  return geo.setIndex(indices);
}
const centerStamp = plate(0.5, 22),
  streetSeal = plate(0.5, 8),
  grate = plate(0.372, 16);
const ring = new T.RingGeometry(0.291, 0.327, 16);
const banner = new T.PlaneGeometry(1, 1, 6, 1),
  sign = new T.PlaneGeometry();
for (let i = 0; i < banner.attributes.position.count; i++) {
  const u = banner.attributes.uv.getX(i),
    v = banner.attributes.uv.getY(i);
  banner.attributes.position.setZ(
    i,
    Math.sin(4 * Math.PI * u) * (0.034 - 0.022 * v),
  );
}
banner.computeVertexNormals();
const streetCap = lathe(
  [
    [0.237, 0],
    [0.336, 0.021],
    [0.102, 0.201],
    [0, 0.267],
  ],
  6,
);
const lantern = lathe(
  [
    [0.14, -0.261],
    [0.245, 0.221],
  ],
  6,
);
const glassBand = lathe(
  [
    [0.225, -0.009],
    [0.229, 0.009],
  ],
  6,
);
const globe = lathe(
  [
    [0.093, -0.267],
    [0.216, -0.128],
    [0.25, 0.014],
    [0.222, 0.143],
    [0.151, 0.215],
  ],
  7,
);
const sideGlobe = lathe(
  [
    [0.113, -0.267],
    [0.247, -0.018],
    [0.219, 0.123],
    [0.138, 0.215],
  ],
  6,
);
const rosebud = lathe(
  [
    [0.139, 0],
    [0.081, 0.076],
    [0, 0.188],
  ],
  4,
);
// A V folded steel channel follows each joint between the panes.
// Running the folded edge towards the street puts the dark return
// against the glass; both ends seat in the lantern caps.
const stile = lathe(
  [
    [0.62, -0.5],
    [0.62, 0.5],
  ],
  3,
);
const foot = plate(0.228, 8);
const rim = new T.RingGeometry(0.228, 0.274, 8);
// Long edges are visible from both sides. The lower surface of the
// seat plank faces the paving, beneath every gameplay camera.
const plank = new T.BoxGeometry();
const seatFaces = new T.BufferGeometry();
for (const key of ["normal", "position"]) {
  const data = [0, 1, 2, 4, 5].flatMap((id) =>
    Array.from(plank.attributes[key].array.slice(12 * id, 12 * (id + 1))),
  );
  seatFaces.setAttribute(key, new T.Float32BufferAttribute(data, 3));
}
seatFaces.setIndex(
  [0, 1, 2, 3, 4].flatMap((i) => [0, 2, 1, 2, 3, 1].map((id) => id + i * 4)),
);
// Blend the polished arris of the seat into its long faces.
// Preserve square-cut end grain. The merged normals let the plank
// share the same top corners along the full length of each slat.
const sp = seatFaces.attributes.position,
  sn = seatFaces.attributes.normal;
for (let i = 8; i < sp.count; i++) {
  if (sp.getY(i) > 0) sn.setXYZ(i, 0, 1, sp.getZ(i) * 0.75);
}
const bollard = lathe(
  [
    [0.141, 0],
    [0.095, 0.125],
    [0.084, 0.508],
    [0.117, 0.608],
    [0, 0.698],
  ],
  6,
);
// Flared root collar and a swept, tapering leader. Lean is a shear so
// every scaffold branch still meets the trunk at its exact fork height.
function trunk(lean, split) {
  const stem = lathe(
    [
      [0.239, 0],
      [0.154, 0.269],
      [0.083, split * 1.13],
    ],
    4,
  );
  // Include the shear in the normal matrix at construction time.
  stem.applyMatrix4(new T.Matrix4().makeShear(0, 0, lean / split, 0, 0, 0));
  return stem;
}
const starOutline = new T.Shape();
for (let i = 0; i < 10; i++) {
  const a = (i * tau) / 10,
    r = i % 2 ? 0.403 : 1;
  if (!i) starOutline.moveTo(0, 1);
  else starOutline.lineTo(r * Math.sin(a), r * Math.cos(a));
}
starOutline.closePath();
const star = new T.ShapeGeometry(starOutline);
const planterWall = new T.CylinderGeometry(
  Math.SQRT1_2,
  Math.SQRT1_2,
  1,
  4,
  1,
  true,
).rotateY(Math.PI / 4);
const planter = new T.CylinderGeometry(
  Math.SQRT1_2,
  0.624,
  1,
  4,
  1,
  true,
).rotateY(Math.PI / 4);

const twig = new T.CylinderGeometry(0.556, 1, 1, 3, 1, true);
const leader = lathe(
  [
    [1, -0.5],
    [0, 0.5],
  ],
  3,
);
// The clipped hedge is bedded into masonry on its underside. Folding
// normals towards the sun on the top ridge softens the cut edge.
const hedgeRun = new T.BoxGeometry();
hedgeRun.setIndex([
  ...hedgeRun.index.array.slice(0, 18),
  ...hedgeRun.index.array.slice(24),
]);
const hedgeN = hedgeRun.attributes.normal,
  hedgeP = hedgeRun.attributes.position;
for (let i = 0; i < hedgeN.count; i++) {
  if (hedgeN.getY(i) === 0 && hedgeP.getY(i) > 0) hedgeN.setY(i, 0.114);
}

const crownTip = new T.OctahedronGeometry();
crownTip.setAttribute("normal", crownTip.attributes.position);

function site(parent, camera, wall, market, surfaces, hedge, leaf, blockers) {
  const root = new T.Group();
  root.name = market ? "Broad Street plaza" : "Capitol grounds";
  root.userData.outdoorLighting = true;
  parent.add(root);
  const b = builder(surfaces),
    g = builder(hedge),
    seed = rng(market ? 13219 : 8503),
    plants = [];

  const botany = rng(market ? 33145 : 7963);
  const bud = rng(market ? 1314 : 691);
  const branch = rng(market ? 3145 : 1932);
  // Printed enamel street blades and the folds of the Capitol pennants
  // share UV-packed vertex colours with the civic art material.
  function print(name, x, y, z, w, h, yaw, shape = sign, pitch = 0) {
    const [l, t, width, height] = tiles[name];
    const { uv } = shape.attributes;
    const color = [];
    for (let i = 0; i < uv.count; i++) {
      color.push(
        Math.round((65535 * (l + 1 + uv.getX(i) * (width - 2))) / 1536),
        Math.round((65535 * (t + 1 + (1 - uv.getY(i)) * (height - 2))) / 1024),
        0,
      );
    }
    shape.userData.print = color;
    b.stamp(shape, 0xffffff, 24, x, y, z, w, h, 1, pitch, yaw);
    shape.userData.print = null;
  }
  function blades(x, y, z) {
    // Keep the street corner clear, with both blades over the kerb.
    const s = x < 102 ? 1 : -1;
    for (const k of [0, 1]) {
      const yaw = (k * Math.PI) / 2,
        h = y - 0.515 - k * 0.301;
      const tx = x + (k ? 0 : s * 0.661),
        tz = z + (k ? (z < -100 ? 0.661 : -0.661) : 0);
      b.box(0x1f3432, 8, tx, h, tz, 1.253, 0.285, 0.053, 0, yaw);
      for (const side of [-1, 1])
        print(
          k ? "broadSt" : "wallSt",
          tx + k * side * 0.03,
          h,
          tz + (1 - k) * side * 0.03,
          1.225,
          0.266,
          yaw + (side < 0 ? Math.PI : 0),
        );
    }
  }
  function standard(x, y, z) {
    const offset = x < 99 ? 0.379 : -0.379;
    for (const h of [y - 0.454, y - 1.665])
      b.post(
        bronze,
        8,
        x + offset,
        h,
        z,
        0.036,
        0.839,
        0.041,
        0,
        0,
        Math.PI * 0.5,
      );
    b.stamp(finial, gold, 8, x + offset * 2, y - 0.454, z, 0.074, 0.068, 0.068);
    for (const side of [-1, 1])
      print(
        "hillPenant",
        x + offset,
        y - 1.059,
        z + side * 0.003,
        0.596,
        1.207,
        side < 0 ? Math.PI : 0,
        banner,
      );
  }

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
    // Separate the Hill’s blue seal from the compass on Broad Street.
    b.stamp(
      plate(r, market ? 36 : 28),
      market ? 0x3a4248 : 0x283951,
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
      [market ? 0.427 : 0.516, 0.027],
    ]) {
      b.stamp(
        new T.RingGeometry(
          r * (size - width),
          r * size,
          size < 0.5 ? 18 : market ? 36 : 28,
        ),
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
    // Engraved centre medallion and alternating brass ticks. Cut the
    // emblem into the stone with the same atlas as the nearby signage.
    print(
      market ? "rose" : "eagle",
      x,
      y + 0.017,
      z,
      r * (market ? 0.363 : 0.985),
      r * (market ? 0.363 : 0.985),
      0,
      centerStamp,
      -Math.PI / 2,
    );
    if (!market) {
      // The thirteen founding states surround the eagle on blue stone.
      for (let j = 0; j < 13; j++) {
        const a = (j * tau) / 13;
        b.stamp(
          star,
          0xffd789,
          8,
          x + r * 0.691 * Math.sin(a),
          y + 0.009,
          z - r * 0.691 * Math.cos(a),
          r * 0.122,
          r * 0.122,
          1,
          -Math.PI / 2,
          -a,
        );
      }
      return;
    }
    // Travertine wedges and brass sun rays alternate between the
    // compass points. A single stone triangle narrows to each tip.
    const ray = new T.Shape();
    ray.moveTo(-0.026, 0);
    ray.lineTo(0.026, 0);
    ray.lineTo(0, 1);
    ray.closePath();
    const lancet = new T.ShapeGeometry(ray);
    for (let j = 0; j < 64; j++) {
      const k = j % 8;
      if (!k) continue;
      const angle = (j * tau) / 64;
      const d = Math.abs(k - 4);
      const height = [0.361, 0.252, 0.141, 0.069][d] * r;
      b.stamp(
        lancet,
        k % 2 ? 0xc69a55 : k === 4 ? 0xe7daca : 0xaaa69c,
        k % 2 ? 8 : 20,
        x + Math.sin(angle) * r * 0.85,
        y + 0.009,
        z + Math.cos(angle) * r * 0.85,
        r * (k % 2 ? 0.666 : 1),
        height,
        1,
        -Math.PI / 2,
        angle,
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
    for (const side of [-1, 1]) {
      // Contrasting granite voussoirs and gridded cast covers in the
      // carriage lanes. All inlaid below the player's ankle height.
      const a = 102 + side * 10.19;
      b.stamp(grate, iron, 8, a, 0.032, -103.2, 1, 1, 1, -Math.PI / 2);
      b.stamp(ring, 0x85817a, 8, a, 0.037, -103.2, 1, 1, 1, -Math.PI / 2);
      for (let j = -3; j <= 3; j++)
        pave(
          0x656266,
          8,
          a,
          -103.2 + 0.067 * j,
          0.47 - 0.018 * j * j,
          0.031,
          0.036,
        );
      for (const dz of [-1, 1]) {
        const z = -92.8 + dz * 3.33;
        for (let i = 1; i <= 16; i++)
          pave(
            i % 2 ? granite : 0x645d52,
            20,
            102 + side * (i - 0.5) * 0.621,
            z,
            0.58,
            0.22,
            0.036,
          );
        for (const k of [1, 2, 3]) {
          const x = 102 + side * (k * 2.039 + 2.366);
          pave(basalt, 20, x, z, 0.321, 0.321, 0.04);
          b.panel(
            gold,
            8,
            x,
            0.045,
            z,
            0.167,
            0.167,
            1,
            -Math.PI / 2,
            Math.PI / 4,
          );
        }
      }
    }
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
        pave(0x8e827a, 20, a, -92.8, 0.161, 7.3, 0.03);
        for (const z of [-95.62, -89.98])
          pave(0xc99e60, 8, a, z, 0.15, 0.15, 0.036);
      }
    }
    // Paired stepped reveals trace the outline of the four corner
    // stones, echoing the fluted bronze gates of the trading floor.
    for (const side of [-1, 1])
      for (const end of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const edge = 4.221 - 0.193 * j,
            run = 1.304 - 0.331 * j;
          const tint = j === 1 ? bronze : 0x72685e;
          const x = 102 + side * edge,
            z = -92.8 + end * (edge - 1.16);
          pave(
            tint,
            j === 1 ? 8 : 20,
            x,
            z - (end * run) / 2,
            0.071,
            run,
            0.031,
          );
          pave(
            tint,
            j === 1 ? 8 : 20,
            x - (side * (run + 0.071)) / 2,
            z - end * 0.0355,
            run,
            0.071,
            0.031,
          );
        }
      }
    rose(102, -92.8, 2.53, 0.03);
    // Granite sett field at the edge of the pedestrian precinct.
    // Gold bands turn back to frame both sitting areas, leaving clear
    // lines of sight through the centre of the square.
    for (const s of [-1, 1]) {
      const x = 102 + s * 5.872;
      pave(0xad9d8b, 15, x, -86.762, 6.946, 1.778, 0.023);
      frame(x, -86.762, 6.945, 1.776, 0.087, basalt, 20, 0.028);
      frame(x, -86.762, 6.706, 1.568, 0.031, bronze, 8, 0.028);
      for (let i = 0; i < 6; i++) {
        const a = 102 + s * (2.813 + i * 1.197);
        pave(0x716962, 20, a, -87.961, 1.158, 0.136, 0.022);
      }
      for (let i = 0; i < 4; i++) {
        const a = 102 + s * (2.249 + i * 2.05);
        b.stamp(foot, basalt, 20, a, 0.029, -89.34, 1, 1, 1, -Math.PI / 2);
        b.stamp(rim, 0x7b776d, 8, a, 0.029, -89.34, 1, 1, 1, -Math.PI / 2);
      }
    }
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
    // An inlaid limestone fan spreads from the seal along the walk.
    // The dark tips point to the banner standards, framing the approach.
    for (const side of [-1, 1]) {
      const path = new T.Shape();
      path.moveTo(0, 0);
      path.lineTo(0.186, 0.476);
      path.lineTo(0, 0.35);
      path.closePath();
      const wing = new T.ShapeGeometry(path);
      for (let i = -3; i <= 3; i++) {
        const yaw = side * Math.PI * 0.5 + i * 0.22;
        b.stamp(
          wing,
          i % 2 === 0 ? 0x8b7e72 : 0xb89c69,
          i % 2 === 0 ? 20 : 8,
          99 + 1.516 * Math.sin(yaw),
          0.033,
          -123.92 - 1.516 * Math.cos(yaw),
          1,
          1,
          1,
          -Math.PI * 0.5,
          -yaw,
        );
      }
    }
    // Slate diamonds with matching brass stars at the four corners.
    for (const side of [-1, 1]) {
      for (const v of [-1, 1]) {
        const x = 99 + side * 2.195,
          z = -123.92 + v * 1.347;
        b.panel(
          basalt,
          20,
          x,
          0.033,
          z,
          0.406,
          0.406,
          1,
          -Math.PI / 2,
          Math.PI / 4,
        );
        b.stamp(star, gold, 8, x, 0.039, z, 0.181, 0.181, 1, -Math.PI / 2);
        pave(0x918574, 20, 99 + side * 1.618, z, 0.543, 0.052, 0.033);
        pave(0x918574, 20, x, z - v * 0.648, 0.052, 0.697, 0.033);
      }
      for (let j = 0; j < 8; j++)
        pave(
          j % 2 ? 0x958d80 : 0xc3b39d,
          20,
          99 + side * (4.065 + j * 1.73),
          -124.996,
          1.69,
          0.143,
          0.027,
        );
    }
    // Flagstone footings meet the walk at the front benches; the rear
    // footings start at the carriageway. Raised enough to clear the lawn.
    for (const s of [-1, 1]) {
      for (const [x, z, d] of [
        [99 + s * 6.94, -121.58, 1.238],
        [99 + s * 9.82, -147.155, 1.265],
      ]) {
        pave(0xcbbea3, 15, x, z, 2.428, d, 0.018);
        frame(x, z, 2.416, d - 0.012, 0.073, 0x8e806e, 20, 0.023);
        for (const side of [-1, 1]) {
          const u = x + side * 1.024;
          b.panel(
            0x414f53,
            20,
            u,
            0.024,
            z,
            0.166,
            0.166,
            1,
            -Math.PI * 0.5,
            Math.PI * 0.25,
          );
          b.panel(
            0xca9b58,
            8,
            u,
            0.028,
            z,
            0.073,
            0.073,
            1,
            -Math.PI * 0.5,
            Math.PI * 0.25,
          );
        }
      }
    }
    rose(99, -123.92, 1.41, 0.03);
  }
  const paving = b.flush(root, "Civic paving", false);
  function spray(x, y, z, w, h, tile, n = 2, tilt = 0.24, power = 1) {
    const yaw = seed() * Math.PI;
    for (let k = 0; k < n; k++) {
      const a = yaw + (k * Math.PI) / n + 0.213 * branch();
      const bias = k === 0 ? 1 : -1;
      plants.push([
        x + 0.068 * Math.sin(a) * bias,
        y,
        z + 0.068 * Math.cos(a) * bias,
        a,
        (seed() - 0.37) * tilt * 2,
        w * (k ? 0.837 : 1),
        h * (k ? 0.771 : 1),
        tile,
        power * (k ? 0.784 : 0.949 + 0.107 * branch()),
      ]);
    }
  }
  // Reach along the branch, lateral offset, turn, lean, width, height,
  // drop and sky exposure for the four overlapping leaf fans.
  const fans = [
    [0.401, -0.156, 0.572, 0.392, 1.282, 0.901, 0.432, 0.694],
    [0.703, 0.171, -0.896, 0.749, 1.264, 0.926, 0.266, 1.053],
    [0.845, 0.135, 1.318, 0.188, 1.193, 1.042, 0.249, 0.907],
    [0.962, -0.087, -0.211, 1.699, 0.849, 0.573, 0.065, 0.843],
  ];
  const up = new T.Vector3(0, 1, 0),
    axis = new T.Vector3(),
    q = new T.Quaternion();
  function limb(x, y, z, a, b, c, r, tip = false) {
    axis.set(a - x, b - y, c - z);
    const h = axis.length();
    g.stamp(
      tip ? leader : twig,
      tip ? 0x61443b : 0x745949,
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
    const lean = (botany() - 0.5) * 0.54,
      angle = botany() * tau,
      r =
        h *
        (market ? 0.275 : flowering ? 0.382 : 0.348) *
        (0.918 + 0.159 * bud()),
      tile = flowering ? 14 : 13;
    wall(x, z, 0.3, 0.3, 2.4);
    // Four scaffold branches grow from a tapered, leaning trunk. The
    // closed centre casts the canopy shadow behind the folded leaves.
    // A broad dogwood and a tighter sidewalk tree share the same budget.
    const split = h * (market ? 0.598 : 0.512);
    g.stamp(trunk(lean, split), market ? 0x746354 : 0x675046, 2, x, 0, z);
    g.stamp(
      crownTip,
      flowering ? 0xafd2a1 : 0x9db496,
      1,
      x + lean,
      h * (market ? 0.754 : 0.698),
      z,
      r * 0.63,
      h * (flowering ? 0.135 : 0.165),
      r * 0.723,
      0,
      angle,
    );
    for (let k = 0; k < 4; k++) {
      const u = angle + k * 1.507 + 0.348 * botany(),
        reach = r * (0.704 + botany() * 0.387);
      const dx = Math.cos(u) * reach,
        dz = Math.sin(u) * reach;
      // Arched dogwoods carry a broad low fan. Sidewalk trees keep
      // a narrower vase with space for passers-by under the first fork.
      const fork = (market ? 0.785 : 0.646) + k * (market ? 0.055 : 0.098);
      const y =
        h *
        ((market ? 0.644 : flowering ? 0.555 : 0.527) +
          (flowering ? 0.053 : 0.071) * k +
          botany() * 0.048);
      const ax = x + lean + dx * 0.49 - dz * 0.082,
        az = z + dz * 0.49 + dx * 0.082,
        ay = y * (market ? 0.887 : flowering ? 0.927 : 0.878);
      const cx = x + lean + dx,
        cz = z + dz;
      limb(x + lean * fork, split * fork, z, ax, ay, az, 0.103);
      limb(ax, ay, az, cx, y, cz, 0.064, true);
      if (k & 1)
        limb(
          ax,
          ay,
          az,
          cx + dz * 0.234,
          y + h * 0.059,
          cz - dx * 0.234,
          0.037,
          true,
        );
      // Heavier, cooler leaves sit below the twigs. The outermost
      // spray rolls forward into a hanging skirt, while slimmer sprays
      // rise at the ends of the windward branches.
      const curl = branch() - 0.5;
      for (let j = 0; j < 4; j++) {
        const [f, offset, turn, pitch, width, height, drop, light] = fans[j];
        const lateral = offset + (bud() - 0.5) * 0.131;
        const h0 = height * (0.858 + 0.217 * botany());
        // Separate the windward fans, curl the outside tips below
        // the wood and overlap the innermost foliage across the trunk.
        const tilt =
          pitch + 0.316 * (bud() - 0.5) + curl * (j === 3 ? 0.813 : 0.226);
        const petal =
          flowering && (j === 1 || j === 2 || (j === 3 && k % 2 === 0));
        plants.push([
          x + lean + dx * f + dz * lateral,
          y - r * drop,
          z + dz * f - dx * lateral,
          Math.PI * 0.5 - u + turn + 0.337 * curl,
          tilt,
          r * width * (0.982 + 0.205 * curl),
          r * h0 * (flowering ? 0.953 : 1.055),
          petal ? 14 : j === 1 || j === 3 ? 13 : 12,
          light * (0.917 + 0.212 * bud()),
        ]);
      }
    }
    // The lower, shaded boughs bridge the trunk and the great fans.
    // Narrow sprays lean downwards to break the line of the canopy.
    for (let j = 0; j < 4; j++) {
      const a = angle + j * 1.571 + branch() * 0.346;
      const reach = 0.299 + 0.175 * branch();
      plants.push([
        x + lean + Math.cos(a) * r * reach,
        h * (market ? 0.73 : 0.629) + branch() * 0.192,
        z + Math.sin(a) * r * reach,
        Math.PI * 0.5 - a + 0.529 * (branch() - 0.5),
        1.852 + branch() * 0.487,
        r * (0.7 + branch() * 0.282),
        r * (0.441 + branch() * 0.181),
        j === 1 && flowering ? 14 : j === 2 ? 13 : 12,
        0.623 + branch() * 0.225,
      ]);
    }
    // Splay the upper branches separately so the crown is irregular
    // from the portico as well as street level.
    for (let i = 0; i < 3; i++) {
      const a = angle + (i * tau) / 3;
      plants.push([
        x + lean + 0.18 * r * Math.sin(a),
        h * (flowering ? 0.647 : 0.697),
        z + 0.18 * r * Math.cos(a),
        a,
        0.126 + bud() * 0.503,
        r * (1.372 + 0.239 * bud()),
        h * (flowering ? 0.247 : 0.309) + r * bud() * 0.122,
        i === 0 ? tile : 12,
        1.074 + 0.107 * bud(),
      ]);
    }
    // Underplant the boulevard elms with a drift following the curve
    // between the trunk and the pedestrian route.
    if (!market)
      for (let j = 0; j < 3; j++) {
        const u = angle + j * 2.097;
        spray(
          x + Math.sin(u) * 0.367,
          0.007,
          z + Math.cos(u) * 0.367,
          0.981,
          0.39 + botany() * 0.199,
          j === 0 ? 11 : flowering ? 3 : 10,
          1,
          0.225,
          1.06,
        );
      }
  }
  function boxwood(x, z, width, depth, raised, tile) {
    const y = raised ? 0.47 : 0.14,
      w = width - 0.15,
      d = depth - 0.15;
    const stone = raised ? 0x26373b : 0xbaa386;
    // A projecting granite cap, with the centre packed with clipped
    // boxwood. Use open profiles where the soil fills the top and bottom.
    b.stamp(
      raised ? planter : planterWall,
      stone,
      raised ? 20 : 15,
      x,
      y / 2,
      z,
      width - 0.052,
      y,
      depth - 0.052,
    );
    b.post(
      raised ? 0x656159 : 0xc8b798,
      20,
      x,
      y - 0.031,
      z,
      width,
      0.062,
      depth,
    );
    // A sliver of pale coping around the hedge.
    frame(x, z, width, depth, 0.086, raised ? 0xc7b699 : 0xd4bc9a, 20, y);
    if (raised) {
      b.post(
        iron,
        8,
        x,
        0.081,
        z,
        (width - 0.052) * 0.92,
        0.115,
        (depth - 0.052) * 0.92,
      );
      b.post(bronze, 8, x, y - 0.079, z, width - 0.025, 0.033, depth - 0.025);
      wall(x, z, width - 0.05, depth - 0.05, y + 0.17);
    }
    g.stamp(
      hedgeRun,
      raised ? 0x97ac87 : 0xb6c39d,
      1,
      x,
      y + 0.064,
      z,
      w,
      0.157,
      d,
    );
    if (raised) {
      // Follow the rake of the casting with a horizontal brass trim
      // and a raised enamel diamond at the centre of each long face.
      const rake = ((depth - 0.052) * (0.5 - 0.624 * Math.SQRT1_2)) / y;
      for (const s of [-1, 1]) {
        const u = z + s * ((depth - 0.052) * 0.5 - rake * (y - 0.256) + 0.003);
        const angle = s < 0 ? Math.PI : 0;
        const tilt = -Math.atan(rake);
        b.panel(0x174249, 8, x, 0.256, u, w * 0.926, 0.197, 1, tilt, angle);
        for (const j of [-1, 1]) {
          const h = j * 0.081;
          b.panel(
            bronze,
            8,
            x,
            0.256 + h,
            u + s * (h * rake + 0.003),
            w * 0.898,
            0.014,
            1,
            tilt,
            angle,
          );
        }
        b.panel(
          0xd8a85f,
          8,
          x,
          0.256,
          u + s * 0.006,
          0.17,
          0.17,
          1,
          tilt,
          angle,
          Math.PI / 4,
        );
        // Brass pin heads and dark recessed enamel on the long sides.
        if (w > 1.2)
          for (const sign of [-1, 1]) {
            b.panel(
              gold,
              8,
              x + sign * w * 0.416,
              0.256,
              u + s * 0.008,
              0.077,
              0.077,
              1,
              tilt,
              angle,
              Math.PI * 0.25,
            );
            b.panel(
              iron,
              8,
              x + sign * w * 0.416,
              0.256,
              u + s * 0.012,
              0.042,
              0.042,
              1,
              tilt,
              angle,
              Math.PI * 0.25,
            );
          }
        print(
          "rose",
          x,
          0.256,
          u + 0.012 * s,
          0.153,
          0.153,
          angle,
          streetSeal,
          tilt,
        );
      }
    } else {
      // Raised hydrangeas trained above the low knot garden at each end.
      for (const s of [-1, 1]) {
        const a = x + s * (w * 0.5 - 0.258);
        limb(a, y, z, a + 0.02, y + 0.571, z, 0.044);
        g.stamp(crownTip, 0xabc99b, 1, a, y + 0.612, z, 0.282, 0.303, 0.272);
        spray(a, y + 0.295, z, 0.963, 0.583, 12, 2, 0.406, 0.887);
        spray(
          a,
          y + 0.531,
          z,
          0.836,
          0.512,
          tile === 0 ? 0 : tile === 1 ? 1 : 11,
          2,
          0.281,
          1.213,
        );
      }
    }
    // The outer flower beds have two overlapping crescents, with a
    // single tall group at each turn. In the raised boxes the bronze
    // grass fans and orange daylilies repeat the trim of the canopy.
    const n = Math.ceil(w / (raised ? 0.489 : 0.509));
    // Overhang the brass coping in a few places. These small ferns
    // attach below the central flowers and tilt past horizontal.
    if (raised)
      for (const side of [-1, 1]) {
        plants.push([
          x + side * w * 0.281,
          y + 0.09,
          z + side * d * 0.472,
          (side === 1 ? 0 : Math.PI) + bud() * 0.25 - 0.125,
          1.97 + 0.125 * bud(),
          0.368 + bud() * 0.178,
          0.278 + bud() * 0.115,
          side === 1 ? 8 : 12,
          0.98 + bud() * 0.182,
        ]);
      }
    const phase = botany() * tau;
    const accents = raised
      ? tile === 10
        ? [11, 5, 10, 5]
        : [10, 4, 5, 11]
      : tile === 0
        ? [14, 1, 0, 0]
        : tile === 1
          ? [2, 2, 11, 0]
          : [0, 0, 3, 2];
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n - 0.5;
      const a = x + u * w + 0.109 * (branch() - 0.5);
      const wave = phase + u * (raised ? 6.2 : 13.4);
      const lift = 0.5 + 0.5 * Math.sin(wave);
      const height = 0.336 + 0.176 * botany() + (raised ? 0.421 : 0.405) * lift;
      const flower = accents[Math.min(3, Math.floor(lift * 4))];
      const drift = 0.235 * d * Math.cos(wave);
      spray(a, y + 0.054, z + drift, 0.834, height, flower, 2, 0.227, 1.073);
      if (i % 2 === 0) {
        // Smaller groups offset the mass of the main drifts.
        const spike = raised
          ? tile === 10
            ? 10
            : i % 4 === 0
              ? 6
              : 9
          : tile === 0
            ? 11
            : i % 4 === 0
              ? 2
              : 10;
        spray(
          a - 0.065,
          y + 0.119,
          z - drift,
          0.385 + 0.275 * botany(),
          0.538 + 0.297 * lift + botany() * 0.127,
          spike,
          1,
          0.347,
          1.07,
        );
      }
      for (const s of [-1, 1]) {
        const sunny = s === 1;
        const outer = drift * s > 0;
        const t = raised
          ? outer
            ? i % 2 === 0
              ? 8
              : 5
            : 12
          : outer
            ? tile === 0
              ? 0
              : 3
            : i % 3 === 0
              ? 8
              : 12;
        plants.push([
          a + 0.124 * (botany() - 0.5),
          y + 0.061,
          z + s * (d * 0.5 - 0.134),
          (sunny ? 0 : Math.PI) + 1.036 * (botany() - 0.5),
          0.418 + (outer ? 0.828 : 0.647) * botany(),
          0.661 + 0.221 * botany(),
          0.261 + 0.194 * botany(),
          t,
          (sunny ? 1.139 : 0.984) * (outer ? 1.043 : 0.873),
        ]);
      }
    }
  }
  // A single forged iron loop forms each leg and arm. Continuous rails
  // and eased corners replace separate box ends around the grip.
  const forearm = new T.BufferGeometry();
  {
    const vs = [],
      idx = [];
    for (const [z, y, dz, dy] of [
      [0.211, 0.003, 0.044, 0],
      [0.154, 0.404, 0.042, 0.012],
      [0.225, 0.542, 0.032, -0.008],
      [0.187, 0.641, 0.017, 0.033],
      [-0.16, 0.641, -0.016, 0.033],
      [-0.186, 0.418, -0.043, 0.01],
      [-0.213, 0.003, -0.042, 0],
    ]) {
      const j = vs.length / 3;
      vs.push(
        -0.031,
        y - dy,
        z - dz,
        0.031,
        y - dy,
        z - dz,
        0.031,
        y + dy,
        z + dz,
        -0.031,
        y + dy,
        z + dz,
      );
      if (!j) continue;
      for (let n = 0; n < 4; n++) {
        const k = j + n,
          t = j + ((n + 1) % 4);
        idx.push(k - 4, k, t - 4, k, t, t - 4);
      }
    }
    forearm.setAttribute("position", new T.Float32BufferAttribute(vs, 3));
    forearm.setIndex(idx);
    forearm.computeVertexNormals();
  }
  function bench(x, z, direction) {
    const turn = direction < 0 ? Math.PI : 0;
    for (const s of [-1, 1]) {
      const xx = x + s * 0.716;
      b.stamp(forearm, iron, 8, xx, 0, z, 1, 1, 1, 0, turn);
      b.post(0x544c3f, 8, xx, 0.411, z, 0.084, 0.051, 0.435);
      b.post(
        iron,
        8,
        xx,
        0.685,
        z - 0.211 * direction,
        0.057,
        0.583,
        0.054,
        -0.194 * direction,
      );
      b.stamp(
        streetSeal,
        gold,
        8,
        xx,
        0.876,
        z - 0.189 * direction,
        0.052,
        0.052,
        1,
        0,
        turn,
      );
      b.panel(0xb88e5e, 8, xx, 0.678, z, 0.048, 0.289, 1, -Math.PI / 2);
      b.panel(
        0xcb9355,
        8,
        xx,
        0.57,
        z - 0.135 * direction,
        0.032,
        0.036,
        1,
        -0.19,
        turn,
        Math.PI * 0.25,
      );
    }
    const slats = market
      ? [0x815232, 0x7d492b, 0x9f613f, 0x99653e]
      : [0x356157, 0x325449, 0x335642, 0x38544a];
    for (let i = 0; i < 4; i++) {
      const p = i - 1.5;
      b.stamp(
        seatFaces,
        slats[i],
        7,
        x,
        0.454 + p * p * 0.009,
        z + p * 0.116,
        1.92,
        0.043,
        0.105,
        -p * 0.094,
      );
      b.stamp(
        seatFaces,
        slats[3 - i],
        7,
        x,
        0.544 + 0.112 * i,
        z - direction * (0.157 + 0.019 * i),
        1.92,
        0.097,
        0.042,
        -0.182 * direction,
      );
    }
    b.stamp(
      seatFaces,
      market ? 0x824524 : 0x25483c,
      7,
      x,
      0.961,
      z - direction * 0.231,
      1.974,
      0.064,
      0.068,
    );
    b.panel(
      bronze,
      8,
      x,
      0.881,
      z - direction * 0.185,
      0.409,
      0.079,
      1,
      -0.177,
      turn,
    );
    b.panel(
      0x60462f,
      8,
      x,
      0.881,
      z - direction * 0.18,
      0.358,
      0.065,
      1,
      -0.177,
      turn,
    );
    print(
      market ? "rose" : "eagle",
      x,
      0.881,
      z - direction * 0.174,
      0.073,
      0.073,
      turn,
      streetSeal,
      -0.177,
    );
    // The back is the first face seen from the approach. Trace a
    // pair of brass diamond stops into the top rail at either side.
    const rear = turn + Math.PI;
    b.panel(
      0x996839,
      8,
      x,
      0.878,
      z - direction * 0.241,
      0.196,
      0.097,
      1,
      0.182,
      rear,
    );
    b.panel(
      0x23373f,
      8,
      x,
      0.878,
      z - direction * 0.244,
      0.172,
      0.082,
      1,
      0.182,
      rear,
    );
    for (const s of [-1, 1]) {
      b.panel(
        market ? 0xd8ae75 : 0xc7a86b,
        8,
        x + s * 0.378,
        0.878,
        z - direction * 0.239,
        0.484,
        0.016,
        1,
        0.182,
        rear,
      );
      b.panel(
        0xc9a160,
        8,
        x + s * 0.128,
        0.878,
        z - direction * 0.241,
        0.043,
        0.043,
        1,
        0.182,
        rear,
        Math.PI * 0.25,
      );
    }
    print(
      market ? "rose" : "eagle",
      x,
      0.878,
      z - direction * 0.248,
      0.077,
      0.077,
      rear,
      streetSeal,
      0.182,
    );
    wall(x, z, 1.81, 0.48, 0.92);
  }
  // A navy and oyster canvas shade, like those along Broad Street,
  // supported from the back of the western bench. Raised above walkers.
  function shade(x, z) {
    const y = 2.476;
    b.post(0x514435, 8, x, 1.811, z, 0.043, 1.951, 0.043);
    b.stamp(finial, bronze, 8, x, y + 0.402, z, 0.065, 0.115, 0.065);
    // Paired faces share each gore's silhouette, sagging towards
    // the middle. Bronze ribs terminate beneath the stitched valance.
    const gore = new T.BufferGeometry(),
      v = [];
    const profile = [
      [0, 0.371, 0],
      [0.58, 0.27, 0.239],
      [0.58, 0.27, -0.239],
      [1.201, 0.057, 0.497],
      [1.171, 0.025, 0],
      [1.201, 0.057, -0.497],
      [1.201, -0.067, 0.497],
      [1.171, -0.129, 0],
      [1.201, -0.067, -0.497],
    ];
    for (const [u, h, v0] of profile) v.push(u, h, v0);
    const top = [
      0, 1, 2, 1, 3, 4, 1, 4, 2, 4, 5, 2, 3, 6, 7, 7, 4, 3, 7, 8, 5, 5, 4, 7,
    ];
    v.push(...v);
    gore.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    gore.setIndex([...top, ...top.map((i) => i + 9).reverse()]);
    gore.computeVertexNormals();
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * Math.PI * 0.25;
      b.stamp(gore, i % 2 ? 0x1c4059 : 0xeacfa2, 14, x, y, z, 1, 1, 1, 0, a);
      // A sewn gold chevron follows each of the deep blue gores.
      if (i % 2)
        for (const side of [-1, 1]) {
          const u = 1.194,
            v = 0.234 * side;
          b.panel(
            0xffcb74,
            14,
            x + Math.cos(a) * u + Math.sin(a) * v,
            y - 0.063,
            z - Math.sin(a) * u + Math.cos(a) * v,
            0.471,
            0.019,
            1,
            0,
            a + Math.PI * 0.5 + 0.06 * side,
            -0.125 * side,
          );
        }
      const rib = a - Math.PI / 8;
      b.post(
        bronze,
        8,
        x + 0.612 * Math.sin(rib),
        y + 0.156,
        z + 0.612 * Math.cos(rib),
        0.015,
        1.275,
        0.018,
        1.822,
        rib,
      );
    }
  }
  // A cast collar supports a bowl of geraniums. Stagger the leaf sprays
  // around the rim so the trailing growth falls away from the spindle.
  function basket(x, y, z) {
    b.stamp(cup, market ? 0x594531 : 0x465445, 8, x, y, z);
    const spin = branch() * tau;
    for (let j = 0; j < 5; j++) {
      const a = spin + (j * tau) / 5;
      plants.push([
        x + 0.103 * Math.sin(a),
        y - 0.039,
        z + 0.103 * Math.cos(a),
        a,
        0.323 + branch() * 0.742,
        0.406 + 0.169 * branch(),
        0.243 + 0.148 * branch(),
        j === 0 ? 3 : j === 3 ? (market ? 5 : 1) : market ? 4 : 0,
        0.974 + 0.186 * branch(),
      ]);
      if (j % 2 === 0) {
        plants.push([
          x + 0.174 * Math.sin(a),
          y + 0.018,
          z + 0.174 * Math.cos(a),
          a + 0.114,
          2.008 + branch() * 0.409,
          0.276,
          0.226 + branch() * 0.157,
          j === 0 ? 8 : 12,
          0.847,
        ]);
      }
    }
  }
  for (const [x, y, z] of market ? exchangeLamps : hillLamps) {
    const foot = market ? 0.033 : 0.014;
    if (market) {
      b.stamp(
        districtStem,
        iron,
        8,
        x,
        foot,
        z,
        1,
        (y - 0.239 - foot) / 2.243,
        1,
      );

      if (z === -89.35 || z === -107.55) blades(x, y, z);
      else basket(x, 2.092, z);
      b.stamp(lantern, 0xffdba8, 9, x, y, z);
      // Slim gaslight transom between the inclined corner rails.
      b.stamp(glassBand, 0x41362a, 8, x, y + 0.117, z);
      b.stamp(collar, bronze, 8, x, y - 0.247, z, 1.138, 0.59, 1.138);
      for (const d of [-1, 1]) {
        // Narrow brass stops are let into the flared base.
        b.panel(
          0xb39056,
          8,
          x,
          0.389,
          z + d * 0.155,
          0.03,
          0.177,
          1,
          0.022,
          d < 0 ? Math.PI : 0,
        );
      }
      b.stamp(finial, gold, 8, x, y + 0.52, z, 0.057, 0.113, 0.057);
      b.stamp(streetCap, iron, 8, x, y + 0.217, z);
      for (let i = 0; i < 6; i++) {
        const u = (i * tau) / 6;
        b.stamp(
          stile,
          iron,
          8,
          x + 0.196 * Math.sin(u),
          y - 0.016,
          z + 0.196 * Math.cos(u),
          0.026,
          0.51,
          0.027,
          0.214,
          u,
        );
      }
    } else {
      const founding = x === 93.5 || x === 104.5;
      b.stamp(plinth, 0xc1ac8b, 15, x, foot, z);
      b.stamp(
        federalStem,
        0x4b4641,
        8,
        x,
        foot,
        z,
        1,
        (y - 0.259 - foot) / 2.295,
        1,
      );
      b.stamp(collar, bronze, 8, x, foot + 0.814, z, 1.529, 0.949, 1.529);

      b.stamp(globe, 0xffdfa9, 9, x, y, z);
      b.stamp(navel, bronze, 8, x, y + 0.207, z);
      for (const d of [-1, 1]) {
        const angle = d < 0 ? Math.PI : 0;
        b.panel(
          0x735c4b,
          8,
          x,
          0.438,
          z + 0.198 * d,
          0.272,
          0.319,
          1,
          0.058,
          angle,
        );
        print(
          "eagle",
          x,
          0.438,
          z + 0.203 * d,
          0.226,
          0.226,
          angle,
          streetSeal,
          0.058,
        );
      }
      if (founding) {
        // Paired outer globes on bronze arms share the existing warm
        // lamp volume. Their risers and banner rail are above head level.
        for (const d of [-1, 1]) {
          const u = z + 0.407 * d;
          b.post(
            bronze,
            8,
            x,
            y - 0.452,
            z + 0.198 * d,
            0.046,
            0.442,
            0.051,
            1.287 * d,
          );
          b.stamp(
            rosebud,
            bronze,
            8,
            x,
            y - 0.196,
            u,
            0.79,
            1.184,
            0.79,
            Math.PI,
          );
          b.stamp(sideGlobe, 0xffdea4, 9, x, y - 0.067, u, 0.556, 0.566, 0.556);
          b.stamp(rosebud, bronze, 8, x, y + 0.047, u, 0.547, 0.738, 0.547);
        }
      }
      // Keep the approach pennants and eagle medallions unobstructed.
      if (!founding && z === -125.85) basket(x, 0.954, z);
      standard(x, y, z);
    }
    wall(x, z, 0.292, 0.292, y + 0.236);
  }
  if (market) {
    for (const x of [93.6, 95.65, 97.7, 99.75, 104.25, 106.3, 108.35, 110.4]) {
      b.stamp(bollard, iron, 8, x, 0.032, -89.34);
      b.stamp(collar, 0xbc8e4e, 8, x, 0.599, -89.34, 0.899, 0.651, 0.899);
      wall(x, -89.34, 0.19, 0.19, 0.68);
    }
    for (const side of [-1, 1]) {
      const x = 102 + side * 7.1;
      boxwood(x, -86.6, 3.39, 1.03, true, 2);
      tree(x, -86.6, 4.18 + seed() * 0.51);
      bench(x - side * 3, -86.6, -1);
      if (side < 0) shade(x - side * 3, -86.366);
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
  woody.userData.civicShell = true;
  // Cull tiny fittings and individual sprays as the camera moves behind
  // a façade. Branch cores cast the only dynamic vegetation shadows.
  const compact = landmarkVisibility(
    camera,
    new T.Vector3(0, 2, 0),
    [fittings, foliage, woody, paving],
    blockers,
    market ? 0.483 : 0.451,
    // The short axis splits the long planting beds from the walkway.
    // The vertical bins still keep the tree crowns above the seating.
    [2.68, 3.32, 2.576],
    true,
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
    compact();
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
