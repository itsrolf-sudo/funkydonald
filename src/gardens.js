import { courtShadows } from "./fleet.js";
import * as T from "three";
import { rng } from "./land.js";
import { builder } from "./estateFinish.js";
import { gardenPlan } from "./gardenPlan.js";
import { gardenTrim, plantedMaterial } from "./gardenMaterials.js";
import { gardenFountains } from "./gardenFountains.js";
import { landmarkVisibility } from "./landmarkVisibility.js";

const tau = Math.PI * 2;
const lathe = (profile, n) =>
  new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    n,
  );
const globe = lathe(
  [
    [0, -1],
    [0.69, -0.78],
    [0.99, -0.23],
    [0.987, 0.36],
    [0.65, 0.82],
    [0, 1],
  ],
  9,
);
const crown = new T.IcosahedronGeometry(1);
const pine = lathe(
  [
    [0, 0],
    [0.91, 0.02],
    [1, 0.17],
    [0.74, 0.54],
    [0.37, 0.82],
    [0, 1],
  ],
  8,
);
const trunk = new T.CylinderGeometry(0.59, 1, 1, 6, 1, true);
const urn = lathe(
  [
    [0.4, 0],
    [0.4, 0.1],
    [0.23, 0.16],
    [0.18, 0.26],
    [0.47, 0.48],
    [0.53, 0.68],
    [0.48, 0.77],
    [0.57, 0.79],
    [0.57, 0.86],
    [0, 0.86],
  ],
  9,
);
const pole = lathe(
  [
    [0.126, 0],
    [0.126, 0.1],
    [0.087, 0.14],
    [0.089, 0.24],
    [0.044, 0.28],
    [0.035, 0.91],
    [0.1, 0.96],
    [0.13, 1],
  ],
  6,
);
const shade = lathe(
  [
    [0.2, 0],
    [0.12, 0.13],
    [0.055, 0.15],
    [0, 0.26],
  ],
  6,
);
const bulb = new T.CylinderGeometry(0.169, 0.117, 0.34, 6, 1, true);
const lime = 0xe6d7b3,
  bronze = 0x493721,
  black = 0x23302c,
  gilt = 0xecab49,
  bark = 0x67432b;

function blooms(material, records, parent) {
  // Folded sprays are stationary in world space. Each cluster has its own
  // scale, rotation, lean and botanical swatch. One submission per district.
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        -0.5, 0, -0.11, 0, 0, 0.09, 0.5, 0, -0.11, -0.5, 1, 0.045, 0, 1, 0.19,
        0.5, 1, 0.045,
      ],
      3,
    ),
  );
  geo.setAttribute(
    "uv",
    new T.Float32BufferAttribute([0, 0, 0.5, 0, 1, 0, 0, 1, 0.5, 1, 1, 1], 2),
  );
  geo.setIndex([0, 1, 3, 1, 4, 3, 1, 2, 4, 2, 5, 4]);
  geo.computeVertexNormals();
  const tags = new T.InstancedBufferAttribute(
    new Float32Array(records.length * 2),
    2,
  );
  geo.setAttribute("finish", tags);
  const m = new T.InstancedMesh(geo, material, records.length),
    o = new T.Object3D();
  records.forEach(([x, y, z, angle, pitch, w, h, tile, shading], i) => {
    o.position.set(x, y, z);
    o.scale.set(w, h, w);
    o.rotation.set(pitch, angle, 0, "YXZ");
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    tags.setXY(i, tile, shading);
  });
  m.name = "Botanical borders";
  m.receiveShadow = true;
  m.computeBoundingSphere();
  parent.add(m);
  return m;
}

export function gardens(parent, instrument, dc, camera, wall) {
  const plot = gardenPlan(dc),
    seed = rng(dc ? 794 : 504);
  const ox = dc ? 56 : 54,
    oz = dc ? -108 : 64;
  const center = new T.Vector3(ox, dc ? 2 : 1, oz),
    root = new T.Group();
  if (dc) root.position.set(ox, 0, oz);
  root.name = dc ? "President’s garden" : "Palm garden";
  root.userData.outdoorLighting = true;
  parent.add(root);
  const water = gardenFountains(root, instrument, dc, plot.springs);
  const b = builder(gardenTrim(instrument));
  const { stamp, box, flush } = b;
  const shoots = [];
  const plant = (x, y, z, w, h, tile, n = 2, pitch = 0.16, shade = 1) => {
    const yaw = seed() * tau;
    for (let i = 0; i < n; i++) {
      const a = yaw + (i * Math.PI) / n + 0.29 * seed();
      shoots.push([
        x,
        y,
        z,
        a,
        pitch * (0.36 + seed()),
        w,
        h,
        tile,
        (0.9 + 0.25 * seed()) * shade,
      ]);
    }
  };
  for (const [x, z, r] of plot.springs) {
    const size = dc ? 3.73 : r > 2 ? 5.52 : 2.4;
    wall(x, z, size, size, dc ? 1.48 : r > 2 ? 2.6 : 1.8);
  }
  // Pruned crowns are shaped in 3D. The silhouetted clippings are much
  // finer than the low-frequency shapes used in the shadow cascades.
  for (const [x, z, w, d, h] of plot.rails) {
    box(0xe5ecba, 1, x, h * 0.47, z, w, h * 0.97, d);
    if (h > 0.55) wall(x, z, w, d, h);
    const len = Math.max(w, d);
    for (let i = 0; i < len * 1.38; i++) {
      const u = i / 1.38 - len / 2 + 0.33;
      plant(
        x + (w > d ? u : 0),
        h - 0.128,
        z + (d >= w ? u : 0),
        0.73,
        0.26,
        12,
        1,
        0.64,
      );
    }
  }
  for (const [x, z, h, r] of plot.forms) {
    if (h > 1.75) {
      stamp(pine, 0xe6eeb8, 1, x, 0.024, z, r, h, r);
      plant(x, h * 0.13, z, r * 2.47, h * 0.51, 12, 2);
    } else {
      stamp(trunk, bark, 2, x, h * 0.31, z, 0.053, h * 0.66, 0.053);
      stamp(globe, 0xcad59e, 1, x, h - r, z, r, r, r);
      plant(x, h - r * 1.89, z, r * 2.36, r * 2.11, 12, 2, 0.08);
    }
  }
  const up = new T.Vector3(0, 1, 0);
  const axis = new T.Vector3(),
    q = new T.Quaternion();
  function limb(x, y, z, xx, yy, zz, r) {
    axis.set(xx - x, yy - y, zz - z);
    const length = axis.length();
    q.setFromUnitVectors(up, axis.normalize());
    stamp(
      trunk,
      bark,
      2,
      (x + xx) * 0.5,
      (y + yy) * 0.5,
      (z + zz) * 0.5,
      r,
      length,
      r,
      q,
    );
  }
  // Only the woody cores of the crowns, hedge bodies and silhouettes
  // contribute to both shadow cascades. Cull branchlets with the furniture.
  const mature = plot.trees.map(([x, z, h, leaf]) => [
    x,
    z,
    h,
    leaf,
    (seed() - 0.5) * 0.64,
  ]);
  for (const [x, z, h, leaf, lean] of mature) {
    limb(x, -0.04, z, x + lean, h * 0.47, z, 0.147);
    wall(x, z, 0.34, 0.34, 2.25);
    stamp(
      crown,
      0xb6c47a,
      1,
      x + lean,
      0.678 * h,
      z,
      h * 0.34,
      h * 0.203,
      h * 0.315,
    );
  }
  const bindCourt = courtShadows(b, dc, center);
  const clipped = flush(root, "Box hedges and ornamental trees");
  bindCourt(clipped);
  for (const [x, z, w, d, h] of plot.rails) {
    box(0xe5ecce, 1, x, h * 0.935, z, w - 0.062, 0.107, d - 0.062);
  }
  for (const [x, z, h, leaf, lean] of mature) {
    const r = h * 0.32;
    for (let i = 0; i < 6; i++) {
      const a = i * 2.39996 + lean,
        u = Math.cos(a) * r,
        v = Math.sin(a) * r;
      const y = h * (0.57 + 0.074 * (i % 3)),
        ax = x + lean + u * 0.32,
        az = z + v * 0.32;
      limb(x + lean * 0.67, h * (0.25 + 0.033 * i), z, ax, y * 0.77, az, 0.076);
      limb(ax, y * 0.77, az, x + u * 0.72, y, z + v * 0.72, 0.058);
      stamp(
        crown,
        leaf === 14 ? 0xcfbda1 : 0xbfc895,
        1,
        x + u * 0.69,
        y,
        z + v * 0.69,
        r * 0.56,
        r * 0.47,
        r * 0.47,
      );
      plant(
        x + u * 0.74,
        y - r * 0.58,
        z + v * 0.74,
        r * 1.63,
        r * 1.11,
        leaf,
        3,
        0.5,
      );
      plant(
        x + u * 0.92,
        y - r * 0.61,
        z + v * 0.92,
        r * 1.2,
        r * 0.76,
        13,
        2,
        0.33,
        0.73,
      );
    }
    plant(x + lean, h * 0.49, z, r * 2.23, h * 0.535, leaf, 4, 0.24);
    plant(x, 0.013, z, r * 0.81, 0.76, 8, 3);
  }
  // Dressed limestone and a narrow contrasting inlay follow the circular
  // plaza at each fountain. Keep their tops flush with the walkway.
  for (const [x, z, r] of plot.springs) {
    const rim = r + 1.63;
    stamp(
      lathe(
        [
          [rim, -0.027],
          [rim, 0.015],
          [rim - 0.032, 0.036],
          [rim - 0.158, 0.036],
          [rim - 0.183, 0.015],
          [rim - 0.183, -0.027],
        ],
        52,
      ),
      dc ? lime : 0xffcf90,
      0,
      x,
      0,
      z,
    );
    stamp(
      lathe(
        [
          [rim - 0.24, -0.01],
          [rim - 0.24, 0.017],
          [rim - 0.281, 0.017],
          [rim - 0.281, -0.01],
        ],
        52,
      ),
      dc ? 0x807255 : 0x913c23,
      0,
      x,
      0,
      z,
    );
  }
  for (const [x, z, w, d] of plot.beds) {
    if (Math.max(w, d) < 2.68) continue;
    const horizontal = w >= d;
    for (const side of [-1, 1]) {
      if (horizontal)
        box(
          lime,
          0,
          x,
          0.028,
          z + side * (d / 2 - 0.026),
          w - 0.37,
          0.089,
          0.096,
        );
      else
        box(
          lime,
          0,
          x + side * (w / 2 - 0.026),
          0.028,
          z,
          0.096,
          0.089,
          d - 0.37,
        );
    }
  }
  // Iron lanterns, timber benches and planted urns share one indexed batch.
  for (const [x, z, h] of plot.lanterns) {
    const f = dc ? black : bronze;
    const a = h - 0.52;
    stamp(pole, f, 3, x, 0, z, 1, a, 1);
    stamp(bulb, 0xffdd8e, 5, x, a + 0.17, z);
    stamp(shade, f, 3, x, a + 0.34, z);
    for (let j = 0; j < 4; j++) {
      const dx = 0.118 * Math.cos(j * 1.571 + 0.58),
        dz = 0.118 * Math.sin(j * 1.571 + 0.58);
      box(f, 3, x + dx, a + 0.16, z + dz, 0.021, 0.36, 0.021);
    }
    box(gilt, 4, x, a + 0.342, z, 0.297, 0.032, 0.297, 0, 0.57);
    box(gilt, 4, x, h + 0.069, z, 0.053, 0.066, 0.053, 0, 0.42, 0.785);
    wall(x, z, 0.21, 0.21, h);
  }
  for (const [x, z, a] of plot.benches) {
    const u = Math.sin(a),
      v = Math.cos(a);
    for (const k of [-1, 1]) {
      box(
        black,
        3,
        x + v * k * 0.72,
        0.227,
        z - u * k * 0.72,
        0.1,
        0.45,
        0.49,
        0,
        a,
      );
      box(
        black,
        3,
        x + v * k * 0.72 - u * 0.221,
        0.67,
        z - u * k * 0.72 - v * 0.221,
        0.074,
        0.58,
        0.077,
        0,
        a,
      );
      box(
        black,
        3,
        x + v * k * 0.72,
        0.614,
        z - u * k * 0.72,
        0.082,
        0.068,
        0.51,
        0,
        a,
      );
    }
    for (let i = 0; i < 4; i++) {
      const d = (i - 1.5) * 0.14;
      box(0xa05a30, 6, x + d * u, 0.457, z + d * v, 1.86, 0.059, 0.118, 0, a);
      box(
        0x884621,
        6,
        x - 0.179 * u,
        0.62 + i * 0.105,
        z - 0.179 * v,
        1.86,
        0.087,
        0.041,
        0,
        a,
      );
    }
    wall(
      x,
      z,
      Math.abs(v) > 0.5 ? 1.86 : 0.51,
      Math.abs(u) > 0.5 ? 1.86 : 0.51,
      0.86,
    );
  }
  for (const [x, z, r] of plot.pots) {
    stamp(urn, dc ? lime : 0xb06137, 0, x, 0.06, z, r, r, r);
    box(lime, 0, x, 0.05, z, 0.84 * r, 0.11, 0.84 * r);
    plant(x, 0.77 * r, z, 1.25 * r, 0.86 * r, dc ? 0 : 4, 3, 0.27);
    plant(x, 0.74 * r, z, 1.59 * r, 0.54 * r, 8, 3, 0.5);
    wall(x, z, 0.7, 0.7, 1.09);
  }
  const iron = flush(root, "Garden lanterns and furniture", false);
  // Drifts of individual species, with lower companion planting along the edge.
  for (const [x, z, w, d, flowers, h] of plot.beds) {
    const horizontal = w >= d,
      length = Math.max(w, d),
      depth = Math.min(w, d);
    const rows = Math.max(1, Math.round(depth / (0.77 * h + 0.17)));
    const steps = Math.ceil(length / (h * 0.688 + 0.083));
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < steps; i++) {
        const t = ((i + 0.41 + seed() * 0.19) / steps - 0.5) * length;
        const u = ((j + 0.5 + seed() * 0.24 - 0.12) / rows - 0.5) * depth;
        const size =
          h * (0.78 + seed() * 0.37) * (rows > 2 && j === 1 ? 1.31 : 1);
        const tile =
          flowers[(Math.floor((i + j) / 3) + 2 * j) % flowers.length];
        const px = x + (horizontal ? t : u),
          pz = z + (horizontal ? u : t);
        plant(px, -0.02, pz, size * 1.25, size, tile, 2, 0.31);
        if ((i + j) % 3 === 1)
          plant(
            px + 0.13,
            -0.01,
            pz - 0.14,
            size * 1.67,
            size * 0.65,
            seed() < 0.6 ? 8 : 10,
            2,
            0.39,
          );
      }
  }
  const leaves = blooms(plantedMaterial(instrument), shoots, root);
  const compact = landmarkVisibility(
    camera,
    center,
    [leaves, iron],
    dc
      ? [
          [0, -9, -16, 16, 7.3],
          [0, 9, -16, -1.75, 7.3],
          [0, 9, 1.75, 16, 7.3],
          [1, 16, -9, 1, 7.3],
          [1, -16, -9, 1, 7.3],
        ]
      : [
          [1, -21, -12, 12, 5],
          [1, 21, -12, 12, 5],
          [0, -12, -21, -6, 5],
          [0, -12, 6, 21, 5],
          [0, 12, -21, -1.75, 5],
          [0, 12, 1.75, 21, 5],
        ],
  );
  function update(t, p, s) {
    const eye = camera?.position || p;
    const d2 = (eye.x - ox) ** 2 + (eye.z - oz) ** 2;
    root.visible = !s.underground && d2 < 131 ** 2;
    if (!root.visible) return;
    water(t, eye, s.bank || 0);
    clipped.castShadow = d2 < 52 ** 2;
    leaves.visible = iron.visible = d2 < 92 ** 2;
    if (leaves.visible) compact();
  }
  return Object.assign(update, { fountains: water.sources });
}
