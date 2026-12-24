import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { courtShadows } from "./fleet.js";
import * as T from "three";
import { rng } from "./land.js";
import { builder } from "./estateFinish.js";
import { gardenPlan } from "./gardenPlan.js";
import { gardenTrim, plantedMaterial } from "./gardenMaterials.js";
import { gardenFountains } from "./gardenFountains.js";
import { landmarkVisibility } from "./landmarkVisibility.js";

const tau = Math.PI * 2;
function lathe(profile, n) {
  const g = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    n,
  );
  // Omit the zero-area faces at the poles and stitch the duplicated seam.
  const indices = [],
    count = profile.length * n;
  const a = g.index.array.map((i) =>
    profile[i % profile.length][0] === 0 ? i % profile.length : i % count,
  );
  for (let i = 0; i < a.length; i += 3) {
    const p = a[i],
      q = a[i + 1],
      r = a[i + 2];
    if (p !== q && p !== r && q !== r) indices.push(p, q, r);
  }
  for (const name of ["position", "normal"]) {
    const attr = g.attributes[name];
    g.setAttribute(
      name,
      new T.BufferAttribute(attr.array.subarray(0, count * 3), 3),
    );
  }
  g.deleteAttribute("uv");
  if (profile[0][0] === 0) g.attributes.normal.setXYZ(0, 0, -1, 0);
  if (profile.at(-1)[0] === 0)
    g.attributes.normal.setXYZ(profile.length - 1, 0, 1, 0);
  g.setIndex(indices);
  // Drop now-unreferenced copies of a collapsed pole before stamping.
  return profile[0][0] === 0 || profile.at(-1)[0] === 0 ? mergeVertices(g) : g;
}
// A sloping clipped top catches low light. The two short cut ends have
// separate normals so each run reads as a distinct piece of topiary.
function boxwood() {
  const pos = [],
    norm = [],
    faces = [];
  const profile = [
    [-0.5, -0.02, -1, 0],
    [-0.46, 0.82, -0.98, 0.2],
    [-0.34, 0.99, -0.26, 0.966],
    [0.34, 0.99, 0.26, 0.966],
    [0.46, 0.82, 0.98, 0.2],
    [0.5, -0.02, 1, 0],
  ];
  for (const x of [-0.5, 0.5]) {
    for (const [z, y, nz, ny] of profile) {
      pos.push(x, y, z);
      norm.push(0, ny, nz);
    }
  }
  for (let j = 0; j < 5; j++) faces.push(j, j + 1, j + 6, j + 1, j + 7, j + 6);
  for (const x of [-0.5, 0.5]) {
    const base = pos.length / 3;
    for (const [z, y] of profile) {
      pos.push(x, y, z);
      norm.push(x * 2, 0, 0);
    }
    for (let j = base + 1; j < base + 5; j++)
      if (x < 0) faces.push(base, j + 1, j);
      else faces.push(base, j, j + 1);
  }
  return new T.BufferGeometry()
    .setAttribute("position", new T.Float32BufferAttribute(pos, 3))
    .setAttribute("normal", new T.Float32BufferAttribute(norm, 3))
    .setIndex(faces);
}
const hedge = boxwood();
const globe = lathe(
  [
    [0, -1],
    [0.69, -0.78],
    [0.99, -0.23],
    [0.987, 0.36],
    [0.65, 0.82],
    [0, 1],
  ],
  8,
);
// Smooth canopy cores use twelve shared vertices instead of sixty.
// Neither the bark nor the topiary material samples geometry UVs.
const crown = mergeVertices(
  new T.IcosahedronGeometry(1).deleteAttribute("normal").deleteAttribute("uv"),
);
// These are the occluding cores of the branch sprays. Use rounded normals
// across the leaves rather than flat facets between the folded cards.
crown.setAttribute("normal", crown.attributes.position);
function packTrim(mesh) {
  const g = mesh.geometry;
  const rgb = Uint8Array.from(g.attributes.color.array, (v) =>
    Math.round(v / 257),
  );
  g.setAttribute("color", new T.Uint8BufferAttribute(rgb, 3, true));
  return mesh;
}
const pine = lathe(
  [
    [0, 0],
    [1, 0.028],
    [0.96, 0.24],
    [0.59, 0.66],
    [0.23, 0.95],
    [0, 1],
  ],
  8,
);
const trunk = mergeVertices(
  new T.CylinderGeometry(0.59, 1, 1, 6, 1, true).deleteAttribute("uv"),
);
const twig = mergeVertices(
  new T.CylinderGeometry(0.51, 1, 1, 4, 1, true).deleteAttribute("uv"),
);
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
  14,
);
const lip = lathe(
  [
    [0.506, 0.696],
    [0.496, 0.743],
  ],
  14,
);
const urnGirdle = lathe(
  [
    [0.382, 0.402],
    [0.478, 0.487],
  ],
  14,
);
const rib = lathe(
  [
    [0.478, 0.485],
    [0.519, 0.614],
  ],
  14,
);
// A shallow folded, arching blade with an upturned middle vein. Giving
// waxy leaves a silhouette keeps the pool edge readable at ground level.
function lance() {
  const g = new T.BufferGeometry();
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        0, 0, 0, -0.17, 0.43, 0.28, 0, 0.49, 0.29, 0.17, 0.43, 0.28, -0.153,
        0.63, 0.751, 0, 0.675, 0.763, 0.153, 0.63, 0.751, 0, 0.546, 1,
      ],
      3,
    ),
  );
  const upper = [
    0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 5, 2, 5, 3, 3, 5, 6, 4, 7, 5, 5, 7, 6,
  ];
  g.setIndex(upper);
  g.computeVertexNormals();
  // Tops and undersides pick up the same soft ambient light as adjacent
  // rosettes in the botanical atlas, with no additional material pass.
  const normals = g.attributes.normal;
  for (let i = 0; i < normals.count; i++) {
    normals.setY(i, Math.abs(normals.getY(i)));
  }
  g.setIndex([...upper, ...upper.reverse()]);
  return g;
}
const blade = lance();
// The shorter waxy flower bracts taper to a curling point. A single fold
// gives each alternating petal a bright rim and a shaded underside.
function flowerBract() {
  const g = new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        0, 0, 0, -0.26, 0.068, 0.394, 0, 0.463, 0.346, 0.26, 0.068, 0.394, 0,
        0.718, 1,
      ],
      3,
    ),
  );
  const faces = [0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3];
  g.setIndex(faces);
  g.computeVertexNormals();
  g.setIndex([...faces, ...faces.reverse()]);
  return g;
}
const bract = flowerBract();
// Slender cast-iron standards with tapered glazing. The mitred hips and
// metal corner lights land on the same vertices as the glass lantern.
const pole = lathe(
  [
    [0.137, -0.01],
    [0.137, 0.085],
    [0.073, 0.138],
    [0.048, 0.26],
    [0.035, 0.94],
    [0.099, 1],
  ],
  5,
);
const quadrant = Math.PI / 4;
const carriage = lathe(
  [
    [0.171, 0],
    [0.224, 0],
    [0.19, 0.036],
    [0.087, 0.106],
    [0.046, 0.16],
  ],
  4,
);
const glass = lathe(
  [
    [0.124, -0.009],
    [0.178, 0.33],
  ],
  4,
);
const finial = lathe(
  [
    [0.048, 0],
    [0.057, 0.044],
    [0, 0.135],
  ],
  5,
);
const postCuff = lathe(
  [
    [0, -0.065],
    [0.072, -0.065],
    [0.088, -0.035],
    [0.134, 0],
  ],
  4,
);

// A single open-backed run of stone. Both kerb and plants follow the
// actual circumference of the bed instead of overlapping rectangular cuts.
function curb(radius, span, height, width) {
  const p = [],
    n = [],
    faces = [];
  const steps = 6;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps - 0.5) * span,
      u = Math.sin(a),
      v = Math.cos(a);
    for (const [dr, y, ny, nr] of [
      [width, -0.014, 0.02, 1],
      [width * 0.91, height * 0.92, 0.4, 0.9165],
      [width * 0.76, height, 0.975, 0.222],
      [-width, height * 0.96, 0.89, -0.456],
      [-width, -0.01, 0, -1],
    ]) {
      const r = radius + dr;
      p.push(u * r, y, v * r);
      n.push(u * nr, ny, v * nr);
    }
    const k = 5 * i;
    if (i < steps)
      for (let m = k; m < k + 4; m++)
        faces.push(m, m + 5, m + 1, m + 1, m + 5, m + 6);
    else
      for (let m = 1; m < 4; m++) faces.push(0, m, m + 1, k, k + m + 1, k + m);
  }
  return new T.BufferGeometry()
    .setAttribute("position", new T.Float32BufferAttribute(p, 3))
    .setAttribute("normal", new T.Float32BufferAttribute(n, 3))
    .setIndex(faces);
}

const lime = 0xe6d7b3,
  bronze = 0x493721,
  black = 0x23302c,
  gilt = 0xecab49,
  bark = 0x67432b;

export function blooms(material, records, parent) {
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
    stamp(
      hedge,
      0xe5ecba,
      1,
      x,
      0,
      z,
      Math.max(w, d),
      h,
      Math.min(w, d),
      0,
      w > d ? 0 : Math.PI / 2,
    );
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
  const branches = [];
  for (const [x, z, h, r] of plot.forms) {
    if (dc && z < -14 && h > 2) {
      // White flowering standards trained above the knots. Their crowns
      // clear the beds, preserving the view down the axis of the garden.
      const y = h * 1.24;
      stamp(trunk, 0x775333, 2, x, y * 0.42, z, 0.079, y * 0.86, 0.079);
      stamp(crown, 0xabb087, 1, x, y, z, 1.16, 0.81, 1.07);
      for (let i = 0; i < 5; i++) {
        const a = (i * tau) / 5 + seed() * 0.3;
        const u = Math.sin(a),
          v = Math.cos(a),
          r = 0.52 + seed() * 0.2;
        branches.push([
          x,
          y - 1.18 + i * 0.053,
          z,
          x + r * u,
          y - 0.6,
          z + r * v,
          0.043,
        ]);
        // Wrap the crown with outward-facing fans. Underplant with
        // compact sprays of white so the lower scaffold stays visible.
        shoots.push(
          [
            x + 0.81 * r * u,
            y - 0.695,
            z + 0.81 * r * v,
            a,
            0.17 + seed() * 0.15,
            1.56,
            1.38 + seed() * 0.26,
            14,
            1.085,
          ],
          [
            x + 0.99 * r * u,
            y - 0.462,
            z + 0.99 * r * v,
            a + 0.476,
            0.28,
            0.92,
            1.03 + seed() * 0.11,
            11,
            1.066,
          ],
        );
      }
      plant(x, y - 0.532, z, 1.716, 1.74, 14, 3, 0.12, 1.16);
    } else if (h > 1.75) {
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
      r < 0.08 ? twig : trunk,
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
  const clipped = packTrim(flush(root, "Box hedges and ornamental trees"));
  bindCourt(clipped);
  for (const branch of branches) limb(...branch);
  // The diamond knots in the Kennedy-era Rose Garden frame the centre
  // standards. Keep the geometry within the existing raised box borders.
  if (dc)
    for (const sign of [-1, 1])
      for (const z of [-17.02, -24.25]) {
        const x = sign * 6.22;
        for (const u of [-1, 1])
          for (const v of [-1, 1])
            stamp(
              hedge,
              0xc8dd8c,
              1,
              x + u * 0.89,
              0,
              z + v * 0.54,
              2.16,
              0.62,
              0.23,
              0,
              -u * v * 0.545,
            );
      }
  // Open, spreading blossom boughs against denser and more upright
  // shade trees. Forks emerge from the elbow of the scaffold branches.
  // Pendulous tips and crown fans share the established botanical atlas.
  for (const [x, z, h, leaf, lean] of mature) {
    const cherry = leaf === 14;
    const r = h * (cherry ? 0.357 : 0.309);
    const offset = x * 0.71 + z * 0.63;
    for (let i = 0; i < 6; i++) {
      const a = i * 2.39996 + offset,
        side = i % 2 === 0 ? 1 : -1;
      const spread = r * (0.97 + 0.21 * Math.sin(x * 0.46 + z * 1.8 + a));
      const u = Math.cos(a) * spread,
        v = Math.sin(a) * spread;
      const y =
        h *
        ((cherry ? 0.548 : 0.585) +
          0.075 * (i % 3) +
          0.047 * Math.cos(x * 0.6 + a));
      const ax = x + lean + u * 0.344 - side * 0.093 * v,
        az = z + v * 0.344 + side * 0.093 * u;
      const by = (0.753 + 0.074 * (i % 2)) * y;
      const start = 0.231 + 0.038 * i;
      limb(x + (lean * start) / 0.47, h * start, z, ax, by, az, 0.079);
      limb(ax, by, az, x + u * 0.781, y, z + v * 0.781, 0.05);
      stamp(
        crown,
        cherry ? 0xd5b595 : 0xaabd8a,
        1,
        x + u * 0.715,
        y,
        z + v * 0.715,
        r * 0.562,
        r * (cherry ? 0.326 : 0.47),
        r * 0.466,
        0,
        -a,
      );
      // Splay the atlas cards across the branch. The outer rim is
      // irregular and illuminated, the inner sprays shaded by the crown.
      for (let j = -1; j <= 1; j++) {
        const yaw = Math.PI / 2 - a + j * 1.146;
        const x0 = x + u * 0.684 + r * 0.218 * Math.sin(yaw);
        const z0 = z + v * 0.684 + r * 0.218 * Math.cos(yaw);
        shoots.push([
          x0,
          y - r * 0.497,
          z0,
          yaw,
          j === 0 ? 0.278 : 0.131,
          r * 1.31,
          r * (cherry ? 0.913 : 1.097),
          leaf,
          0.88 + seed() * 0.228,
        ]);
      }
      shoots.push([
        x + u * 0.947,
        y - r * 0.377,
        z + v * 0.947,
        Math.PI * 0.5 - a,
        0.526,
        r * 1.024,
        r * 0.68,
        cherry ? 14 : 13,
        0.86 + seed() * 0.2,
      ]);
      if (cherry && i % 2 === 0) {
        const tipX = x + u * 0.975 - v * 0.289,
          tipZ = z + v * 0.975 + u * 0.289;
        limb(ax, by, az, tipX, y - r * 0.087, tipZ, 0.036);
        shoots.push([
          tipX,
          y - r * 0.131,
          tipZ,
          Math.PI * 0.5 - a,
          2.37,
          r * 0.77,
          r * 0.533,
          14,
          0.88,
        ]);
        shoots.push([
          tipX,
          y - r * 0.251,
          tipZ,
          1 - a,
          0.12,
          r * 0.63,
          r * 0.455,
          11,
          1.1,
        ]);
      }
    }
    plant(x + lean, h * 0.49, z, r * 2.23, h * 0.535, leaf, 3, 0.24);
    plant(x, 0.013, z, r * 0.81, 0.76, 8, 3);
  }
  // Dressed limestone and a narrow contrasting inlay follow the circular
  // plaza at each fountain. Keep their tops flush with the walkway.
  for (const [x, z, r] of plot.springs) {
    const rim = r + 1.63;
    stamp(
      lathe(
        [
          [rim, -0.013],
          [rim - 0.032, 0.036],
          [rim - 0.158, 0.036],
          [rim - 0.183, -0.013],
        ],
        40,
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
          [rim - 0.24, 0.017],
          [rim - 0.281, 0.017],
        ],
        40,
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
    const a = h - 0.57;
    const angle = dc ? quadrant : 0;
    stamp(pole, f, 3, x, 0, z, 1, a - 0.029, 1);
    stamp(postCuff, gilt, 4, x, a, z, 1, 1, 1, 0, angle);
    stamp(glass, dc ? 0xffe6ad : 0xffca76, 5, x, a, z, 1, 1, 1, 0, angle);
    stamp(carriage, f, 3, x, a + 0.327, z, 1, 1, 1, 0, angle);
    for (let j = 0; j < 4; j++) {
      const dir = angle + j * Math.PI * 0.5;
      // Open metal corner channels hold the slanted panes at both ends.
      b.post(
        f,
        3,
        x + 0.15 * Math.sin(dir),
        a + 0.16,
        z + 0.15 * Math.cos(dir),
        0.022,
        0.347,
        0.022,
        0.16,
        dir,
      );
    }
    stamp(finial, gilt, 4, x, a + 0.475, z);
    wall(x, z, 0.21, 0.21, h);
  }
  for (const [x, z, a] of plot.benches) {
    const u = Math.sin(a),
      v = Math.cos(a);
    const frame = dc ? 0x224036 : bronze;
    // Forked feet, inclined arms and reclined hardwood slats. All shoe
    // bottoms are buried and the open rod ends terminate within rails.
    for (const k of [-1, 1]) {
      const bx = x + v * k * 0.727,
        bz = z - u * k * 0.727;
      box(frame, 3, bx, 0.403, bz, 0.072, 0.057, 0.476, 0, a);
      for (const j of [-1, 1])
        b.post(
          frame,
          3,
          bx + j * u * 0.194,
          0.216,
          bz + j * v * 0.194,
          0.067,
          0.407,
          0.073,
          -0.23 * j,
          a,
        );
      box(
        frame,
        3,
        bx - 0.25 * u,
        0.711,
        bz - 0.25 * v,
        0.069,
        0.564,
        0.06,
        -0.2,
        a,
      );
      b.post(
        frame,
        3,
        bx + 0.207 * u,
        0.565,
        bz + 0.207 * v,
        0.062,
        0.21,
        0.05,
        0.31,
        a,
      );
      box(
        frame,
        3,
        bx + 0.019 * u,
        0.661,
        bz + 0.019 * v,
        0.084,
        0.056,
        0.518,
        0,
        a,
      );
    }
    for (let i = 0; i < 4; i++) {
      const d = (i - 1.5) * 0.134,
        back = 0.178 + i * 0.025;
      const wood = [0x98522a, 0xb06936, 0x965426, 0xa66036][i];
      box(wood, 6, x + d * u, 0.454, z + d * v, 1.84, 0.059, 0.118, 0, a);
      box(
        wood,
        6,
        x - back * u,
        0.573 + i * 0.12,
        z - back * v,
        1.84,
        0.102,
        0.043,
        -0.2,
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
    stamp(urn, dc ? lime : 0xae603c, 0, x, 0.06, z, r, r, r);
    stamp(urnGirdle, dc ? 0xcebb96 : 0x1c6480, 7, x, 0.06, z, r, r, r);
    stamp(lip, dc ? 0xf9e3bd : 0xf3c263, 4, x, 0.06, z, r, r, r);
    if (!dc) stamp(rib, 0xddd48e, 7, x, 0.06, z, r, r, r);
    // Small white alyssum falls over the raised urns at the portico.
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5;
      shoots.push([
        x + 0.39 * r * Math.sin(a),
        0.897 * r,
        z + 0.39 * r * Math.cos(a),
        a,
        2.51,
        0.38 * r,
        (0.179 + 0.175 * seed()) * r,
        dc ? 3 : 4,
        1.11,
      ]);
    }
    box(lime, 0, x, 0.05, z, 0.84 * r, 0.11, 0.84 * r);
    plant(x, 0.77 * r, z, 1.25 * r, 0.86 * r, dc ? 0 : 4, 3, 0.27);
    plant(x, 0.74 * r, z, 1.59 * r, 0.54 * r, 8, 3, 0.5);
    wall(x, z, 0.7, 0.7, 1.09);
  }
  if (!dc) {
    // A few sprays trained along the arcade cornices and spilling over
    // the return walls. Use the same two-sided folded mesh as the beds.
    function trail(x, z, y, side, reach) {
      for (let k = 0; k < 4; k++) {
        const a = 0.21 * seed() - 0.1;
        const length = reach * (1 - k * 0.219) * (0.81 + 0.33 * seed());
        const px = x - Math.sign(x) * k * 0.36;
        for (let j = 0; j < 2; j++)
          shoots.push([
            px,
            y + 0.025 * j,
            z + side * (0.04 + j * 0.065),
            (side < 0 ? Math.PI : 0) + a + (j ? -0.39 : 0.33),
            Math.PI - 0.18,
            0.69 + 0.22 * seed(),
            length * (j ? 0.88 : 1),
            j ? 4 : 13,
            0.82 + 0.18 * seed(),
          ]);
        if (k < 2) plant(px, y - 0.16, z + 0.07 * side, 0.85, 0.45, 4, 2, 0.37);
      }
    }
    for (const side of [-1, 1]) {
      trail(4.97 * side, 14.89, 4.83, 1, 1.49);
      trail(6.4 * side, -12.49, 5.63, -1, 1.72);
      for (const face of [-1, 1]) {
        trail(20.6 * side, 12.49 * face, 5.22, face, 2.15);
        for (const x of [8.36, 15.98]) {
          box(0xb96443, 0, x * side, 0.79, 12.66 * face, 1.25, 0.29, 0.37);
          plant(x * side, 0.88, 12.68 * face, 1.32, 0.77, 4, 3, 0.28);
        }
      }
    }
  }
  if (dc) {
    // North Lawn fountain. A split crescent of scarlet flowers runs inside
    // a creamy stone kerb. Four straight lanes continue to the approaches.
    for (const [cx, cz, r] of plot.springs) {
      const span = cz > 0 ? 0.91 : 0.97;
      const cut = curb(r + 0.701, span, 0.19, 0.222);
      const border = curb(r + 1.032, span + 0.036, 0.107, 0.061);
      for (let corner = 0; corner < 4; corner++) {
        const a0 = (tau * (corner + 0.5)) / 4;
        stamp(cut, 0xd3da98, 1, cx, 0, cz, 1, 1, 1, 0, a0);
        stamp(border, lime, 0, cx, 0, cz, 1, 1, 1, 0, a0);
        for (let i = 0; i < 11; i++) {
          const a = a0 + span * (i / 10 - 0.5),
            u = Math.sin(a),
            v = Math.cos(a);
          const h = 0.35 + 0.133 * Math.sin(i * Math.PI * 0.1) + 0.032 * seed();
          plant(
            cx + u * (r + 0.629),
            0.115,
            cz + v * (r + 0.629),
            0.619,
            h,
            0,
            2,
            0.15,
            1.06,
          );
          // Face the fine outer alyssum towards the viewer.
          shoots.push([
            cx + u * (r + 0.877),
            0.026,
            cz + v * (r + 0.877),
            a,
            0.24,
            0.449,
            h * 0.63,
            3,
            0.95 + seed() * 0.16,
          ]);
        }
      }
    }
    // Trained rose standards punctuate the low clipped borders with
    // smaller individual crowns and hanging sprays on the inside corners.
    for (const sign of [-1, 1])
      for (const z of [-24.25, -17.02, 11.1]) {
        const x = sign * (z > 0 ? 10.82 : 6.22);
        for (const side of [-1, 1]) {
          const px = x + side * 1.79;
          stamp(trunk, 0x5e5a2e, 2, px, 0.56, z, 0.029, 1.09, 0.029);
          stamp(crown, 0xa3b572, 1, px, 1.13, z, 0.33, 0.257, 0.33);
          plant(px, 0.924, z, 0.856, 0.672, side === 1 ? 1 : 0, 4, 0.45, 1.08);
        }
      }
  } else {
    function rosette(x, y, z, size) {
      const rotation = seed() * tau;
      for (let i = 0; i < 6; i++) {
        const reach = size * (0.67 + 0.351 * seed()),
          a = rotation + i * 2.39996;
        const fold = i * 0.13;
        // Narrow young leaves next to the flower use just the central
        // crease. Keep the rolled shoulders on the four broad outer leaves.
        const spear = i >= 4;
        stamp(
          spear ? bract : blade,
          [0x598832, 0x235932, 0x43772b, 0x325b27, 0x688e33, 0xa1b84d][i],
          8,
          x,
          y,
          z,
          reach * (spear ? 0.467 : 0.84 + fold * 0.22),
          reach * (spear ? 1.076 : 1.02 + fold * 0.622),
          reach * 0.886,
          0.123 - fold,
          a,
          0.31 * (seed() - 0.5),
        );
      }
      // Stagger orange and scarlet bracts on a single ascending stem.
      // Keep the final golden tip just above the supporting stem.
      const rise = size * (0.993 + 0.231 * seed());
      const yaw = rotation + 0.51;
      stamp(
        twig,
        0x628631,
        8,
        x,
        y + rise * 0.524,
        z,
        0.024,
        rise * 1.048,
        0.024,
      );
      for (let i = 0; i < 4; i++) {
        const floret = size * (0.258 - 0.023 * i);
        stamp(
          bract,
          [0xab3317, 0xe44813, 0xff8012, 0xffb932][i],
          8,
          x,
          y + rise * (0.885 + 0.05 * i),
          z,
          floret * 1.082,
          floret * 0.955,
          floret,
          -0.047 - i * 0.16,
          yaw + 2.861 * i,
          0.19 * Math.cos(i),
        );
      }
    }
    // Monstera, bird of paradise and shadow-receiving spear leaves in the
    // existing planting pockets. Keep the pool and cabana lanes open.
    for (const sign of [-1, 1]) {
      for (const z of [18, 23.4, 28.8])
        rosette(sign * 6.84, 0.036, z + 0.27, 1.11);
      for (const z of [-19, -9, 7])
        rosette(sign * 24.03, 0.058, z - 0.13, 1.34);
      for (const z of [-4.7, -1.62, 1.15, 3.91, 6.07]) {
        rosette(sign * 22.15, 0.111, z, 1.37);
        plant(sign * 22.25, 0.159, z - 0.27, 1.1, 1.34, 6, 2, 0.27, 1.09);
      }
      // Dune tufts and compact sea grapes in the uncultivated strip
      // between the canopied terrace and the water.
      for (let i = 0; i < 21; i++) {
        const z = sign * (8.96 + i * 0.735);
        const x = 32.93 + seed() * 0.84;
        const h = 0.39 + 0.37 * seed();
        plant(x, 0, z, 0.94, h, i % 4 === 1 ? 7 : 10, 2, 0.47, 0.89);
        if (i % 4 === 0) plant(x - 0.52, 0.003, z, 0.67, 0.45, 5, 2, 0.18);
      }
      for (let i = 0; i < 11; i++) {
        const z = sign * (0.37 + 0.61 * i);
        const x = 33.81;
        plant(x, 0.004, z, 0.64, 0.28 + 0.151 * seed(), 10, 2, 0.45);
      }
      // Turf joints between individual honed limestone pool pavers.
      for (const x of [24.612, 25.566, 26.52, 27.474, 28.428, 29.382]) {
        for (const z of [7.504, 8.364]) {
          if (sign > 0 && x < 25.45) continue;
          b.panel(
            seed() > 0.43 ? 0xe5d8b7 : 0xefe2cd,
            0,
            x,
            0.029,
            sign * z,
            0.914,
            0.829,
            1,
            -Math.PI / 2,
          );
        }
      }
      // A pair of plumbago beds behind the garden arcade framed by
      // the umber of the outer wall. Vary the height of each plume.
      for (let i = 0; i < 16; i++) {
        const x = sign * (7.47 + 0.748 * i);
        const reach = 0.72 + 0.33 * seed();
        plant(x, 0.105, 29.01, 0.95, reach, i % 3 === 0 ? 4 : 7, 2, 0.2);
      }
    }
  }
  const iron = packTrim(flush(root, "Garden lanterns and furniture", false));
  // Drifts of individual species, with lower companion planting along the edge.
  for (const [x, z, w, d, flowers, h] of plot.beds) {
    const horizontal = w >= d,
      length = Math.max(w, d),
      depth = Math.min(w, d);
    const parterre = dc && z < -14 && Math.abs(x) < 10;
    const north = dc && z > 10 && z < 12 && Math.abs(x) < 13;
    const formal = parterre || north;
    const palms = !dc && horizontal && length > 14;
    const rows = palms ? 2 : Math.max(1, Math.round(depth / (0.77 * h + 0.17)));
    const steps = Math.ceil(length / (h * (palms ? 0.873 : 0.688) + 0.083));
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < steps; i++) {
        const t = ((i + 0.41 + seed() * 0.19) / steps - 0.5) * length;
        const u = ((j + 0.5 + seed() * 0.24 - 0.12) / rows - 0.5) * depth;
        const edge = rows > 1 && (j === 0 || j === rows - 1);
        // Low, symmetrical edge planting frames the white standards and
        // keeps the taller roses and heliconias clear of the walkway.
        const size =
          h *
          (0.867 + seed() * 0.256) *
          (formal
            ? edge
              ? 0.61
              : north
                ? 0.984
                : 0.842
            : palms
              ? 0.91 + 0.16 * Math.cos(t * 1.74)
              : rows > 2 && !edge
                ? 1.162
                : 0.94);
        const drift = Math.floor(
          Math.abs(t + Math.sin(u * 1.731 + x) * 0.43) * 0.823,
        );
        let tile = flowers[(drift + 2 * j) % flowers.length];
        if (parterre) {
          tile = edge
            ? Math.abs(t) > 2.5
              ? 3
              : 2
            : Math.abs(t) < 1.26
              ? 1
              : 0;
        } else if (north) {
          tile = edge ? 3 : Math.abs(t) < 1.24 || Math.abs(t) > 2.43 ? 0 : 1;
        } else if (palms) {
          // Broad leaves behind paired birds of paradise, croton and
          // hibiscus. Reverse the rows along the opposite pool border.
          const fore = z < 24 ? j : rows - 1 - j;
          tile = fore === 0 ? [7, 9, 7, 4][drift % 4] : [6, 5, 5, 6][drift % 4];
        }
        const px = x + (horizontal ? t : u),
          pz = z + (horizontal ? u : t);
        plant(
          px,
          -0.02,
          pz,
          size * (formal ? 1.33 : 1.25),
          size,
          tile,
          2,
          dc ? 0.24 : 0.39,
        );
        if ((i + j) % 3 === 1 && !formal)
          plant(
            px + 0.13,
            -0.01,
            pz - 0.14,
            size * 1.67,
            size * 0.65,
            seed() < 0.6 ? 8 : 10,
            1,
            0.39,
          );
      }
  }
  const leaves = blooms(plantedMaterial(instrument), shoots, root);
  // The tree and topiary draw shares its depth pass with two vehicle
  // silhouettes. Keep that full index range immutable while camera culling
  // compacts only the tree and hedge indices at the front of the buffer.
  if (camera) {
    const geo = clipped.geometry;
    const count = geo.userData.mainCount;
    const full = geo.index.array;
    const indices = new full.constructor(full.length + count);
    indices.set(full.subarray(0, count));
    indices.set(full, count);
    geo.setIndex(new T.BufferAttribute(indices, 1));
    geo.userData.shadowRange.start = count;
    const pre = clipped.onBeforeShadow;
    let saved = count;
    clipped.onBeforeShadow = function () {
      saved = geo.drawRange.count;
      pre.call(this);
    };
    clipped.onAfterShadow = () => geo.setDrawRange(0, saved);
    clipped.castShadow = false;
  }
  const compact = landmarkVisibility(
    camera,
    center,
    [leaves, iron, clipped],
    dc
      ? [
          [0, -9, -16, 16, 7.3],
          [0, 9, -16, -1.75, 7.3],
          [0, 9, 1.75, 16, 7.3],
          [1, 16, -9, 1, 7.3],
          [1, -16, -9, 1, 7.3],
          [1, 24.24, -35, -21, 7],
          [1, 29, 0, 8, 14],
          [1, 29, -9, -1, 18],
          [1, 31, 11.5, 20.5, 10],
        ]
      : [
          [1, -21, -12, 12, 5],
          [1, 21, -12, 12, 5],
          [0, -12, -21, -6, 5],
          [0, -12, 6, 21, 5],
          [0, 12, -21, -1.75, 5],
          [0, 12, 1.75, 21, 5],
        ],
    dc ? 0.084 : 0.177,
  );
  function update(t, p, s) {
    const eye = camera?.position || p;
    const d2 = (eye.x - ox) ** 2 + (eye.z - oz) ** 2;
    root.visible = !s.underground && d2 < 131 ** 2;
    if (!root.visible) return;
    water(t, eye, s.bank || 0);
    clipped.castShadow = d2 < 52 ** 2;
    leaves.visible = iron.visible = d2 < 92 ** 2;
    compact();
  }
  return Object.assign(update, { fountains: water.sources });
}
