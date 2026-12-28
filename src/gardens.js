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

// Raked shoulders on the limestone bed coping. The broad arris catches
// the light while the lower face remains below the soil level.
function kerb() {
  const p = [],
    n = [],
    index = [];
  for (const x of [-0.5, 0.5]) {
    for (const [y, z, ny, nz] of [
      [-0.02, -0.053, 0.12, -0.99],
      [0.069, -0.043, 0.87, -0.493],
      [0.069, 0.043, 0.87, 0.493],
      [-0.02, 0.053, 0.12, 0.99],
    ]) {
      p.push(x, y, z);
      n.push(0, ny, nz);
    }
  }
  for (let i = 0; i < 3; i++) index.push(i, i + 1, i + 4, i + 1, i + 5, i + 4);
  index.push(0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7);
  return new T.BufferGeometry()
    .setAttribute("position", new T.Float32BufferAttribute(p, 3))
    .setAttribute("normal", new T.Float32BufferAttribute(n, 3))
    .setIndex(index);
}
const edging = kerb();
const hedge = boxwood();

const globe = lathe(
  [
    [0, -1],
    [0.755, -0.657],
    [1.023, 0.071],
    [0.727, 0.717],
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
    [1, -0.021],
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
// Hollowed-out leaf fans meet a shaded crown at each branch elbow.
// Two staggered, uneven whorls give the outer tips a softer silhouette.
const fan = lathe(
  [
    [0, -0.84],
    [0.926, -0.32],
    [0.99, 0.375],
    [0, 0.97],
  ],
  4,
);
const fanP = fan.attributes.position;
for (let i = 0; i < fanP.count; i++) {
  const y = fanP.getY(i);
  if (Math.abs(y) > 0.8) continue;
  const a = Math.atan2(fanP.getX(i), fanP.getZ(i)) + (y > 0 ? 0.748 : 0);
  const r = 1.04 + 0.126 * Math.cos(a * 3);
  fanP.setXYZ(
    i,
    r * Math.sin(a),
    y + 0.116 * Math.sin(2.5 * a),
    r * Math.cos(a),
  );
}
fan.computeVertexNormals();
const twig = mergeVertices(
  new T.CylinderGeometry(0.51, 1, 1, 3, 1, true).deleteAttribute("uv"),
);
// Outward-curving, lobed stone urns. Open courses meet on the same
// ring. This avoids the coincident bands that previously broke the glaze.
const foot = lathe(
  [
    [0.411, 0],
    [0.404, 0.076],
    [0.221, 0.148],
    [0.167, 0.252],
    [0.392, 0.402],
  ],
  12,
);
const urnGirdle = lathe(
  [
    [0.392, 0.402],
    [0.478, 0.487],
  ],
  12,
);
const rib = lathe(
  [
    [0.478, 0.487],
    [0.519, 0.614],
  ],
  12,
);
const neck = lathe(
  [
    [0.519, 0.614],
    [0.506, 0.696],
  ],
  12,
);
const lip = lathe(
  [
    [0.506, 0.696],
    [0.486, 0.743],
    [0.57, 0.785],
  ],
  12,
);
const curl = lathe(
  [
    [0.57, 0.785],
    [0.559, 0.862],
    [0, 0.854],
  ],
  12,
);
// Triangular wrought section. The back splays at the floor then follows
// the incline of the back slats. A turned return flows into the front leg.
function seatEnd() {
  const xyz = [],
    faces = [];
  const path = [
    [-0.262, -0.016, 0.05],
    [-0.178, 0.39, 0.038],
    [-0.238, 0.655, 0.036],
    [-0.296, 0.982, 0.034],
  ];
  const arm = [
    [-0.234, 0.657, 0.038],
    [-0.117, 0.68, 0.043],
    [0.154, 0.68, 0.042],
    [0.239, 0.625, 0.038],
    [0.195, 0.424, 0.041],
    [0.183, 0.246, 0.028],
    [0.253, -0.017, 0.048],
  ];
  for (const line of [path, arm]) {
    for (let i = 0; i < line.length; i++) {
      const [z, y, r] = line[i],
        [z0, y0] = line[Math.max(0, i - 1)],
        [z1, y1] = line[Math.min(line.length - 1, i + 1)];
      const a = Math.atan2(y1 - y0, z1 - z0),
        b = xyz.length / 3;
      for (let j = 0; j < 3; j++) {
        const t = (j * tau) / 3;
        xyz.push(
          r * Math.sin(t),
          y + Math.cos(a) * r * Math.cos(t),
          z - Math.sin(a) * r * Math.cos(t),
        );
        if (i) {
          const m = b + j,
            n = b + ((j + 1) % 3);
          faces.push(m - 3, m, n, n, n - 3, m - 3);
        }
      }
    }
  }
  // Cast upper tip softened into a closed triangular end.
  faces.push(9, 11, 10);
  const g = new T.BufferGeometry()
    .setAttribute("position", new T.Float32BufferAttribute(xyz, 3))
    .setIndex(faces);
  g.computeVertexNormals();
  return g;
}
const wrought = seatEnd();
// The timbers share normals around the soft arris, while sawn ends
// remain flat. Bevel the silhouette along the seat and upper back.
function seatRail(bevel) {
  const pos = [],
    normal = [],
    indices = [];
  const contour = [
    [-0.5, -0.5, -0.707, -0.707],
    [0.5, -0.5, 0.707, -0.707],
    [0.5, 0.286, 1, 0],
    [0.244, 0.5, 0, 1],
    [-0.5, 0.5, -0.707, 0.707],
  ];
  if (!bevel) contour.splice(2, 2, [0.5, 0.5, 0.707, 0.707]);
  const count = contour.length;
  for (const x of [-0.5, 0.5]) {
    for (const [y, z, ny, nz] of contour) {
      pos.push(x, y, z);
      normal.push(0, ny, nz);
    }
  }
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    indices.push(i, j, i + count, j, j + count, i + count);
  }
  for (const x of [-0.5, 0.5]) {
    const k = pos.length / 3;
    for (const [y, z] of contour) {
      pos.push(x, y, z);
      normal.push(2 * x, 0, 0);
    }
    for (let i = 1; i < count - 1; i++)
      if (x < 0) indices.push(k, k + i + 1, k + i);
      else indices.push(k, k + i, k + i + 1);
  }
  return new T.BufferGeometry()
    .setAttribute("position", new T.Float32BufferAttribute(pos, 3))
    .setAttribute("normal", new T.Float32BufferAttribute(normal, 3))
    .setIndex(indices);
}
const rail = seatRail(true),
  slat = seatRail(false);
const boss = lathe(
  [
    [0.052, 0],
    [0, 0.039],
  ],
  5,
);
// Ruffled stamens around a warm heart. Alternating petal heights and
// rolled outer edges catch direct light even from a grazing view.
function roseCup(n) {
  const xyz = [0, 0.118, 0],
    indices = [];
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n,
      r = i % 2 ? 0.71 : 1;
    xyz.push(Math.cos(a) * r, 0.37 + 0.36 * (i % 2), Math.sin(a) * r);
    indices.push(0, ((i + 1) % n) + 1, i + 1);
  }
  const g = new T.BufferGeometry()
    .setAttribute("position", new T.Float32BufferAttribute(xyz, 3))
    .setIndex(indices);
  g.computeVertexNormals();
  return g;
}
const rose = roseCup(8),
  stamens = roseCup(6);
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
// Tightly folded juvenile leaf. One convex side is visible on
// either face of the central rib, including at grazing angles.
const spearLeaf = (() => {
  const g = new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        0, 0, 0, -0.205, 0.314, 0.359, 0.011, 0.511, 0.423, 0.192, 0.26, 0.421,
        -0.071, 0.791, 1,
      ],
      3,
    ),
  );
  const front = [0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3];
  g.setIndex(front);
  g.computeVertexNormals();
  // The two basal underside facets face the stem cluster. Keep
  // the outer two faces on both sides where the leaf lifts clear.
  g.setIndex([...front, 2, 4, 1, 3, 4, 2]);
  return g;
})();
// A purple tongue and a pointed orange sepal rise from the folded
// green spathe at the side of each Strelitzia inflorescence.
const sepal = (() => {
  const g = new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [0, 0, 0, -0.15, 0.37, 0.23, 0.11, 0.39, 0.18, 0.06, 1, 0.39],
      3,
    ),
  );
  const face = [0, 1, 2, 2, 1, 3];
  g.setIndex(face);
  g.computeVertexNormals();
  g.setIndex([...face, ...face.reverse()]);
  return g;
})();
// Slender cast-iron standards with tapered glazing. The mitred hips and
// metal corner lights land on the same vertices as the glass lantern.
const pole = lathe(
  [
    [0.137, -0.01],
    [0.137, 0.085],
    [0.06, 0.164],
    [0.035, 0.94],
    [0.099, 1],
  ],
  5,
);
const quadrant = Math.PI / 4;
const stile = lathe(
  [
    [0.011, 0],
    [0.016, 0.337],
  ],
  3,
);
// The backs of the four brass uprights sit inside the lantern.
// Keep their outer arrises and omit the two concealed triangles.
stile.setIndex(
  Array.from(stile.index.array.slice(0, 6)).concat(
    Array.from(stile.index.array.slice(-6)),
  ),
);
const carriage = lathe(
  [
    [0.166, 0],
    [0.239, 0.019],
    [0.047, 0.16],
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
// Alternate the two side coordinates to mirror the fanlights on
// adjacent faces. Store them in the unused pigment of the lit panes.
glass.userData.print = Array.from({ length: 8 }, (_, i) => [
  i & 2 ? 65535 : 0,
  i & 1 ? 65535 : 0,
  0,
]).flat();
const finial = lathe(
  [
    [0.051, 0],
    [0.071, 0.046],
    [0, 0.184],
  ],
  4,
);
const transom = lathe(
  [
    [0.168, 0],
    [0.171, 0.021],
  ],
  4,
);
const postCuff = lathe(
  [
    [0, -0.062],
    [0.088, -0.062],
    [0.145, 0],
  ],
  4,
);

// A single open-backed run of stone. Both kerb and plants follow the
// actual circumference of the bed instead of overlapping rectangular cuts.
function curb(radius, span, height, width) {
  const p = [],
    n = [],
    faces = [];
  const steps = width > 0.1 ? 4 : 5;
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
  // A flared irregular upper silhouette reduces the repeated clipped
  // edges on close rose and croton sprays without adding geometry.
  if (parent.userData.residentialBed) {
    const p = geo.attributes.position;
    p.setXYZ(3, -0.563, 0.897, 0.105);
    p.setXYZ(4, -0.028, 1.011, 0.244);
    p.setXYZ(5, 0.544, 0.934, -0.061);
    geo.computeVertexNormals();
  }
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
    if (parent.userData.residentialBed) {
      // Pale gold and cherry-blossom high points over cooler understory.
      // Break the striping of highlights with a broad crown-scale drift.
      const crown = tile === 11 || tile === 14;
      const tissue = Math.sin(x * 2.17 + z * 0.88 + y * 1.405);
      shading *=
        (crown ? 1.041 : tile === 0 ? 0.911 : 0.967) +
        tissue * (crown ? 0.056 : 0.119);
    }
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
  root.userData.residentialBed = true;
  parent.add(root);
  const water = gardenFountains(root, instrument, dc, plot.springs);
  const b = builder(gardenTrim(instrument));
  const { stamp, box, flush } = b;
  const shoots = [];
  // Arrange lobed flower heads along a branching spray. The inner
  // cup turns slightly away from the outer petals and sits above them.
  function camellia(x, y, z, r, yaw, pitch, ivory) {
    const petal = ivory ? 0xffdfbf : 0xbc1935;
    const heart = ivory ? 0xffb564 : 0xff6751;
    const rise = 0.219 * r;
    stamp(rose, petal, 8, x, y, z, r, r * 0.92, r, pitch, yaw);
    stamp(
      stamens,
      heart,
      8,
      x + rise * Math.sin(pitch) * Math.sin(yaw),
      y + rise * Math.cos(pitch),
      z + rise * Math.sin(pitch) * Math.cos(yaw),
      r * 0.595,
      r * 1.12,
      r * 0.631,
      pitch,
      yaw + 0.25,
      0.14,
    );
  }
  const plant = (x, y, z, w, h, tile, n = 2, pitch = 0.16, shade = 1) => {
    const yaw = seed() * tau;
    for (let i = 0; i < n; i++) {
      const a = yaw + (i * Math.PI) / n + 0.321 * seed();
      // The two sprays spring from one clump and lean away from the
      // crown. Narrower, shaded secondaries keep the lower growth legible.
      const offset =
        n === 1 ? 0 : (tile === 6 || tile === 7 ? 0.088 : 0.057) * w;
      const skirt = i & 1;
      shoots.push([
        x + Math.sin(a) * offset,
        y,
        z + Math.cos(a) * offset,
        a,
        pitch * (0.33 + seed() + 0.17 * skirt),
        w * (1 - 0.087 * skirt),
        h * (1 - 0.124 * skirt),
        tile,
        (0.957 + 0.195 * seed() - 0.121 * skirt) * shade,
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
      stamp(crown, 0xb6ba9c, 1, x, y, z, 1.027, 0.749, 0.99);
      for (let i = 0; i < 5; i++) {
        const a = (i * tau) / 5 + seed() * 0.3;
        const u = Math.sin(a),
          v = Math.cos(a),
          r = 0.509 + seed() * 0.273;
        // A low mixed spray breaks the bare line of the trained stem.
        shoots.push([
          x + 0.34 * r * u,
          y - 1.034 + 0.079 * i,
          z + 0.34 * r * v,
          a,
          0.72 + 0.096 * i,
          0.71,
          0.85,
          i % 2 ? 11 : 14,
          0.88 + 0.041 * i,
        ]);
        branches.push([
          x,
          y - 1.27 + i * 0.101,
          z,
          x + r * u,
          y - 0.528,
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
            1.53,
            1.28 + seed() * 0.34,
            i % 2 === 0 ? 11 : 14,
            1.015,
          ],
          [
            x + 0.99 * r * u,
            y - 0.564,
            z + 0.99 * r * v,
            a + 0.476,
            i % 2 ? 0.49 : 1.94,
            0.856,
            (i % 2 ? 0.923 : 0.642) + seed() * 0.159,
            i % 2 ? 11 : 14,
            i % 2 ? 1.066 : 0.916,
          ],
        );
      }
      plant(x, y - 0.532, z, 1.686, 1.57, 14, 3, 0.199, 1.105);
    } else if (h > 1.75) {
      stamp(pine, dc ? 0xc7d7a8 : 0xd8e3a1, 1, x, 0, z, r, h, r);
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
    limb(x, -0.04, z, x + lean, h * 0.47, z, 0.151);
    wall(x, z, 0.34, 0.34, 2.25);
    stamp(
      crown,
      leaf === 14 ? 0xadb497 : 0xa3ae85,
      1,
      x + lean,
      0.678 * h,
      z,
      h * (leaf === 14 ? 0.305 : 0.302),
      h * (leaf === 14 ? 0.168 : 0.212),
      h * 0.298,
      0,
      lean * 1.65,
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
              0xbad087,
              1,
              x + u * 0.89,
              0,
              z + v * 0.54,
              2.16,
              0.62,
              0.23,
              0,
              u * v * 0.545,
            );
      }
  // Open, spreading blossom boughs against denser and more upright
  // shade trees. Forks emerge from the elbow of the scaffold branches.
  // Pendulous tips and crown fans share the established botanical atlas.
  for (const [x, z, h, leaf, lean] of mature) {
    const cherry = leaf === 14;
    const r = h * (cherry ? 0.357 : 0.327);
    const offset = x * 0.71 + z * 0.63;
    // Differentiate the five strong scaffolds of the dark evergreens
    // from the six higher flowering limbs of the cherries.
    for (let i = 0; i < (cherry ? 6 : 5); i++) {
      const a = i * 2.39996 + offset,
        side = i % 2 === 0 ? 1 : -1;
      const spread =
        r *
        (0.925 +
          0.197 * Math.sin(x * 0.46 + z * 1.8 + a) +
          0.139 * Math.sin(3.17 * a));
      const u = Math.cos(a) * spread,
        v = Math.sin(a) * spread;
      const y =
        h *
        ((cherry ? 0.548 : 0.585) +
          0.075 * (i % 3) +
          0.047 * Math.cos(x * 0.6 + a));
      const ax = x + lean + u * 0.344 - side * 0.093 * v,
        az = z + v * 0.344 + side * 0.093 * u;
      const by = (0.724 + 0.091 * (i % 2) + 0.06 * Math.sin(a)) * y;
      const start = 0.231 + 0.038 * i;
      limb(x + (lean * start) / 0.47, h * start, z, ax, by, az, 0.079);
      limb(ax, by, az, x + u * 0.781, y, z + v * 0.781, 0.05);
      stamp(
        fan,
        cherry ? 0xbaac95 : 0x99ab80,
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
          y - r * (0.437 + 0.067 * j),
          z0,
          yaw + Math.sin(offset + a) * 0.217,
          j === 0 ? 0.353 : 0.128 + j * 0.165,
          r * (1.153 + 0.136 * j),
          r * (cherry ? 0.963 + 0.14 * j : 1.018 - 0.089 * j),
          cherry && j < 0 && i % 3 === 1 ? 11 : leaf,
          0.784 + 0.073 * j + 0.039 * i + seed() * 0.122 + 0.063 * Math.cos(a),
        ]);
      }
      shoots.push([
        x + u * 0.947,
        y - r * 0.377,
        z + v * 0.947,
        Math.PI * 0.5 - a,
        cherry ? 0.739 : 0.426,
        r * 1.024,
        r * (i % 2 ? 0.793 : 0.673),
        cherry ? (i % 3 ? 14 : 11) : i % 2 ? 13 : 12,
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
          2.494 - 0.06 * i + lean * 0.5,
          r * 0.703,
          r * (0.79 + 0.056 * i),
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
    // Shaded lower bloom spurs follow the forks of the cherry scaffold.
    if (cherry)
      for (const side of [-1, 1]) {
        const turn = offset + 0.61 + side * 1.34;
        const dx = Math.sin(turn) * r * 0.571,
          dz = Math.cos(turn) * r * 0.571;
        const y = h * (0.417 + 0.039 * side);
        limb(x + lean * 0.687, h * 0.323, z, x + lean + dx, y, z + dz, 0.044);
        shoots.push(
          [
            x + lean + dx,
            y - 0.02,
            z + dz,
            turn,
            0.557,
            r * 0.754,
            r * 0.478,
            14,
            0.922,
          ],
          [
            x + lean + dx,
            y + 0.013,
            z + dz,
            turn + side * 0.722,
            1.983,
            r * 0.543,
            r * 0.357,
            11,
            0.884,
          ],
        );
      }
    plant(x + lean, h * 0.49, z, r * 2.04, h * 0.511, leaf, 3, 0.24);
    plant(x, 0.013, z, r * 0.81, 0.76, 8, 3);
  }
  // Dressed limestone and a narrow contrasting inlay follow the circular
  // plaza at each fountain. Keep their tops flush with the walkway.
  const lancet = new T.ShapeGeometry(
    new T.Shape([
      new T.Vector2(0, 0.202),
      new T.Vector2(-0.086, 0.049),
      new T.Vector2(0, -0.19),
      new T.Vector2(0.086, 0.049),
    ]),
  );
  for (const [x, z, r] of plot.springs) {
    const rim = r + 1.63;
    const divisions = r < 2 ? 28 : 32;
    stamp(
      lathe(
        [
          [rim, -0.013],
          [rim - 0.032, 0.036],
          [rim - 0.158, 0.036],
          [rim - 0.183, -0.013],
        ],
        divisions,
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
        divisions,
      ),
      dc ? 0x807255 : 0x913c23,
      0,
      x,
      0,
      z,
    );
    // Compound compass roses point along each approach. Terracotta and
    // blue majolica at Palm Beach, green marble and brass in Washington.
    // Each arm is a separate inlay with a thin limestone joint.
    for (let k = 0; k < 4; k++) {
      const az = (k * tau) / 4;
      const cx = x + Math.sin(az) * (rim - 0.851),
        cz = z + Math.cos(az) * (rim - 0.851);
      for (let j = 0; j < 8; j++) {
        const q = az + (j * tau) / 8,
          small = j % 2,
          span = small ? 0.161 : 0.241;
        stamp(
          lancet,
          small ? (dc ? 0xd5ad66 : 0xc46a3d) : dc ? 0x38524a : 0x16576a,
          small ? 4 : 7,
          cx + span * 0.57 * Math.sin(q),
          0.016,
          cz + span * 0.57 * Math.cos(q),
          small ? 0.302 : 0.486,
          span / 0.392,
          1,
          -Math.PI / 2,
          q,
        );
      }
    }
    // Keep the DC quadrants open for the planted beds.
    for (let i = 0; i < 16; i++) {
      if (dc || i % 4 === 0) continue;
      const a = (tau * i) / 16;
      const stone = i % 2 === 0;
      const radius = rim - 0.515;
      stamp(
        lancet,
        stone ? 0x235566 : 0xb77740,
        stone ? 7 : 0,
        x + radius * Math.sin(a),
        0.014,
        z + radius * Math.cos(a),
        stone ? 1.15 : 0.85,
        stone ? 1 : 0.74,
        1,
        -Math.PI / 2,
        a,
      );
    }
  }
  for (const [x, z, w, d] of plot.beds) {
    if (Math.max(w, d) < 2.68) continue;
    const horizontal = w >= d;
    for (const side of [-1, 1]) {
      const shift = side * (Math.min(w, d) * 0.5 - 0.026);
      stamp(
        edging,
        dc ? lime : 0xe7c398,
        0,
        x + (horizontal ? 0 : shift),
        0,
        z + (horizontal ? shift : 0),
        Math.max(w, d) - 0.37,
        1,
        1,
        0,
        horizontal ? 0 : Math.PI / 2,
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
    stamp(
      carriage,
      dc ? 0x304042 : 0x365751,
      3,
      x,
      a + 0.327,
      z,
      1,
      1,
      1,
      0,
      angle,
    );
    for (let j = 0; j < 4; j++) {
      const dir = angle + j * Math.PI * 0.5;
      stamp(
        stile,
        f,
        3,
        x + 0.124 * Math.sin(dir),
        a,
        z + 0.124 * Math.cos(dir),
        1,
        1,
        1,
        0.163,
        dir,
      );
    }
    stamp(finial, gilt, 4, x, a + 0.475, z, 1, 1, 1, 0, angle);
    // A gilded horizontal transom between the dark corner mullions.
    stamp(transom, gilt, 4, x, a + 0.242, z, 1, 1, 1, 0, angle);
    wall(x, z, 0.21, 0.21, h);
  }

  const timber = dc
    ? [0x8e4c29, 0x9c562b, 0x934f28, 0x985a32]
    : [0xa25932, 0xb17544, 0x9d5c34, 0xae6c42];
  for (const [x, z, a] of plot.benches) {
    const u = Math.sin(a),
      v = Math.cos(a);
    const frame = dc ? 0x224036 : bronze;
    // A warm brass shell covers each arm pin. The timber slats rest
    // on narrow rails where the two ends of the casting meet.
    for (const k of [-1, 1]) {
      const bx = x + v * k * 0.727,
        bz = z - u * k * 0.727;
      stamp(wrought, frame, 3, bx, 0, bz, 1, 1, 1, 0, a);
      b.post(frame, 3, bx, 0.403, bz, 0.069, 0.412, 0.057, Math.PI / 2, a);
      stamp(
        boss,
        gilt,
        4,
        bx - 0.231 * u + v * k * 0.024,
        0.654,
        bz - 0.231 * v - u * k * 0.024,
        1,
        1,
        1,
        Math.PI / 2,
        a + (k * Math.PI) / 2,
      );
    }
    for (let i = 0; i < 4; i++) {
      const d = (i - 1.5) * 0.134,
        back = 0.178 + i * 0.025;
      const wood = timber[i],
        plank = i === 3 ? rail : slat;
      stamp(
        plank,
        wood,
        6,
        x + d * u,
        0.447 + 0.0035 * (i - 1.5) ** 2,
        z + d * v,
        1.84,
        0.059,
        0.118,
        (1.5 - i) * 0.036,
        a,
      );
      stamp(
        plank,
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
    // The plaque and the dark inlay are seated on the reclined top rail.
    b.panel(
      gilt,
      4,
      x - 0.229 * u,
      0.938,
      z - 0.229 * v,
      0.281,
      0.06,
      1,
      -0.2,
      a,
    );
    b.panel(
      frame,
      3,
      x - 0.226 * u,
      0.938,
      z - 0.226 * v,
      0.175,
      0.016,
      1,
      -0.2,
      a,
    );
    wall(
      x,
      z,
      Math.abs(v) > 0.5 ? 1.86 : 0.51,
      Math.abs(u) > 0.5 ? 1.86 : 0.51,
      0.86,
    );
  }
  for (const [x, z, r] of plot.pots) {
    const body = dc ? 0xe5d7bd : 0xa55a39;
    stamp(foot, body, 0, x, 0.06, z, r, r, r);
    stamp(neck, body, 0, x, 0.06, z, r, r, r);
    stamp(curl, body, 0, x, 0.06, z, r, r, r);
    stamp(urnGirdle, dc ? 0xcebb96 : 0x1c6480, 7, x, 0.06, z, r, r, r);
    stamp(lip, dc ? 0xf9e3bd : 0xf3c263, 4, x, 0.06, z, r, r, r);
    stamp(rib, dc ? lime : 0xddd48e, dc ? 0 : 7, x, 0.06, z, r, r, r);
    // Recessed diamonds follow the splayed lower course. Six inlays
    // sit flat against alternating facets of each glazed jar.
    for (let k = 0; k < 6; k++) {
      const a = (tau * (k * 2 + 0.5)) / 12;
      stamp(
        lancet,
        dc ? 0xc39956 : 0x226f80,
        dc ? 4 : 7,
        x + 0.485 * r * Math.sin(a),
        0.06 + 0.551 * r,
        z + 0.485 * r * Math.cos(a),
        0.49 * r,
        0.29 * r,
        1,
        -0.301,
        a,
      );
    }
    // Small white alyssum falls over the raised urns at the portico.
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5 + x;
      shoots.push([
        x + 0.39 * r * Math.sin(a),
        0.897 * r,
        z + 0.39 * r * Math.cos(a),
        a,
        2.372 + Math.sin(x + a) * 0.206,
        0.49 * r,
        (0.279 + 0.24 * seed()) * r,
        dc ? (i % 2 ? 8 : 3) : i % 2 ? 4 : 8,
        1.076,
      ]);
    }
    box(lime, 0, x, 0.05, z, 0.84 * r, 0.11, 0.84 * r);
    plant(x, 0.764 * r, z, 1.237 * r, 0.936 * r, dc ? 0 : 4, 3, 0.23, 1.04);
    plant(x, 0.743 * r, z, 1.356 * r, 0.585 * r, dc ? 8 : 9, 3, 0.392);
    // Glossy recurved leaves pushing over the urn lip. These bridge
    // the upright spears and the trailing strands on the outer face.
    for (let k = 0; k < 4; k++) {
      const a = k * 2.39996 + x;
      stamp(
        bract,
        k % 2 ? 0x769044 : 0x447133,
        8,
        x + 0.23 * r * Math.sin(a),
        0.06 + 0.838 * r,
        z + 0.23 * r * Math.cos(a),
        r * 0.571,
        r * 0.29,
        r * 0.496,
        0.21 + 0.144 * k,
        a,
        0.23 * Math.sin(z + a),
      );
    }
    // A taller spear and two arching strands emerge over the rim.
    for (let k = -1; k <= 1; k++) {
      const t = k * 2.4 + x;
      shoots.push([
        x + 0.218 * r * Math.sin(t),
        0.06 + 0.84 * r,
        z + 0.218 * r * Math.cos(t),
        t,
        0.34 + 0.26 * Math.abs(k),
        0.537 * r,
        (k ? 0.694 : 1.113) * r,
        dc ? (k ? 1 : 2) : k ? 8 : 6,
        1.084,
      ]);
    }
    wall(x, z, 0.7, 0.7, 1.09);
  }
  if (!dc) {
    // A few sprays trained along the arcade cornices and spilling over
    // the return walls. Use the same two-sided folded mesh as the beds.
    function trail(x, z, y, side, reach) {
      for (let k = 0; k < 4; k++) {
        const a = 0.21 * seed() - 0.1;
        const length =
          reach * [1, 0.611, 0.79, 0.332][k] * (0.888 + 0.234 * seed());
        const px = x - Math.sign(x) * k * 0.386;
        for (let j = 0; j < 2; j++)
          shoots.push([
            px,
            y + 0.025 * j,
            z + side * (0.04 + j * 0.065),
            (side < 0 ? Math.PI : 0) + a + (j ? -0.39 : 0.33),
            Math.PI - 0.18,
            0.69 + 0.22 * seed(),
            length * (j ? 0.88 : 1),
            j ? (k === 2 ? 5 : 4) : 13,
            0.847 + 0.18 * seed() + 0.067 * j,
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
          b.panel(
            0x245b6a,
            7,
            x * side,
            0.823,
            12.85 * face,
            1.226,
            0.092,
            1,
            0,
            face < 0 ? Math.PI : 0,
          );
          plant(x * side, 0.88, 12.68 * face, 1.34, 0.853, 4, 3, 0.238);
          for (const k of [-1, 1])
            shoots.push([
              x * side + k * 0.438,
              0.886,
              12.875 * face,
              (face < 0 ? Math.PI : 0) + k * 0.27,
              2.688,
              0.524,
              0.426,
              k === side ? 8 : 5,
              1.02,
            ]);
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
          const h =
            0.314 + 0.231 * Math.sin(i * Math.PI * 0.1) + 0.044 * seed();
          plant(
            cx + u * (r + 0.629),
            0.115,
            cz + v * (r + 0.629),
            0.581,
            h,
            i === 0 || i === 10 ? 1 : 0,
            2,
            0.15,
            1.06,
          );
          // Close scarlet florets rise just above the blossom mass.
          // A pale head marks the end of each crescent.
          if (i === 2 || i === 6 || i === 9) {
            const x = cx + u * (r + 0.684),
              z = cz + v * (r + 0.684);
            camellia(
              x,
              h + 0.079,
              z,
              0.082 + 0.012 * (i % 2),
              a,
              0.63 + 0.27 * Math.cos(a),
              i === 9,
            );
          }
          // Face the fine outer alyssum towards the viewer.
          shoots.push([
            cx + u * (r + 0.877),
            0.026,
            cz + v * (r + 0.877),
            a,
            0.24,
            0.449,
            h * 0.624,
            i === 5 ? 2 : 3,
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
          stamp(twig, 0x5e5a2e, 2, px, 0.56, z, 0.029, 1.09, 0.029);
          stamp(crown, 0xa3b572, 1, px, 1.13, z, 0.33, 0.257, 0.33);
          plant(px, 0.924, z, 0.856, 0.672, side === 1 ? 1 : 0, 4, 0.45, 1.08);
          for (let i = 0; i < 5; i++) {
            const a = i * 2.39996 + px,
              r = 0.321 - i * 0.043;
            const bx = px + r * Math.sin(a),
              by = 1.235 + 0.046 * i,
              bz = z + r * Math.cos(a);
            if (i === 1 || i === 3) {
              camellia(
                bx,
                by,
                bz,
                0.104 - 0.006 * i,
                a,
                1.02 - 0.14 * i,
                side === 1,
              );
              continue;
            }
            stamp(
              rose,
              side === 1
                ? i % 2
                  ? 0xffd49a
                  : 0xffefc9
                : i % 2
                  ? 0xac1b37
                  : 0xe74651,
              8,
              bx,
              by,
              bz,
              0.094 - i * 0.006,
              0.098,
              0.094 - i * 0.006,
              1.04 - i * 0.17,
              a,
            );
          }
        }
      }
  } else {
    function rosette(x, y, z, size) {
      const rotation = seed() * tau;
      // Lean toward the clearing and vary the height along the wall.
      size *= 0.965 + 0.143 * Math.sin(x * 1.46 + z * 0.81);
      for (let i = 0; i < 6; i++) {
        const reach = size * (0.67 + 0.351 * seed()),
          a = rotation + i * 2.39996;
        const fold = i * 0.13;
        // Narrow young leaves next to the flower use just the central
        // crease. Keep the rolled shoulders on the two broad outer leaves.
        const spear = i >= 2;
        stamp(
          spear ? spearLeaf : blade,
          [0x598832, 0x235932, 0x43772b, 0x325b27, 0x688e33, 0xa1b84d][i],
          8,
          x,
          y,
          z,
          reach * (spear ? 0.544 : 0.89 + fold * 0.22),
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
      const fire = Math.cos(x * 0.37 + z) > -0.31;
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
      const base = y + rise * 1.006;
      // Bronze-red boat bract turns almost horizontal. The petals
      // fan upward on one side, anchored along its keel.
      stamp(
        bract,
        fire ? 0xb74121 : 0xb4173d,
        8,
        x,
        base - 0.075 * size,
        z,
        size * 0.386,
        size * 0.223,
        size * 0.352,
        0.196,
        yaw,
      );
      for (let i = 0; i < 5; i++) {
        const along = (0.031 + i * 0.039) * size;
        const tint = (
          fire
            ? [0xf5610c, 0xff9910, 0x6140b1, 0xffc521, 0xff7620]
            : [0xce1e39, 0xf2521a, 0x6140b1, 0xff9a1a, 0xeb3724]
        )[i];
        stamp(
          sepal,
          tint,
          8,
          x + along * Math.sin(yaw),
          base + along * 0.213,
          z + along * Math.cos(yaw),
          size * (i === 2 ? 0.123 : 0.15),
          size * (i === 2 ? 0.17 : 0.243 + 0.042 * Math.sin(i)),
          size * 0.119,
          -0.66 + 0.279 * i,
          yaw + 0.246 * Math.cos(i),
          0.17 * Math.sin(i * 2.19),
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
      // Fan-shaped silver-green understorey along the glazed pool
      // coping. All roots stay in the two original planting beds.
      for (const end of [-1, 1]) {
        const x = 24.088,
          z = 6.69 * end;
        if (end === sign)
          for (let i = -2; i <= 2; i++) {
            const a = i * 0.548 + Math.PI * (end < 0 ? 1 : 0);
            stamp(
              spearLeaf,
              i % 2 ? 0x488753 : 0x839743,
              8,
              x,
              0.037,
              z,
              0.61,
              0.693 + 0.159 * Math.cos(i),
              0.482,
              0.141 - 0.152 * Math.abs(i),
              a,
              0.121 * i,
            );
          }
      }
      // Dune tufts and compact sea grapes in the uncultivated strip
      // between the canopied terrace and the water.
      for (let i = 0; i < 17; i++) {
        const z = sign * (8.96 + i * 0.911);
        const x = 32.93 + seed() * 0.84;
        const h = 0.39 + 0.37 * seed();
        plant(x, 0, z, 1.024, h, i % 4 === 1 ? 7 : 10, 2, 0.47, 0.89);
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
      // Paired blue-green tesserae flank each pool paver seam.
      for (let i = 0; i < 6; i++) {
        if (sign > 0 && i === 0) continue;
        const dx = 24.612 + i * 0.954;
        for (const k of [-1, 1])
          stamp(
            lancet,
            i % 2 ? 0x14546a : 0xb46634,
            7,
            dx,
            0.035,
            sign * (7.934 + k * 0.227),
            1.12,
            0.804,
            1,
            -Math.PI / 2,
            k > 0 ? Math.PI : 0,
          );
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
    // Upright white floribunda sprays and pink hydrangea infill at
    // the focal points. Deep tropical borders climb in staggered tiers
    // behind the crotons, with fans leaning towards the sunlit opening.
    if (formal || palms) {
      const pairs = formal ? 2 : 5;
      for (let i = 0; i < pairs; i++) {
        const run = ((i - 0.5 * (pairs - 1)) * length) / (pairs + 0.61);
        const dx = x + run;
        const dz =
          z +
          (palms
            ? 0.16 * depth * (z < 24 ? 1 : -1)
            : 0.058 * Math.sin(x + run));
        const rise =
          h *
          (formal ? 1.399 : 1.315) *
          (0.977 + 0.113 * Math.cos(run * 2.04 + z));
        for (let k = -1; k <= 1; k++) {
          const a = k * 1.72 + x * 0.03;
          shoots.push([
            dx + 0.098 * k,
            0.027,
            dz,
            a,
            0.152 + 0.124 * Math.abs(k),
            rise * (formal ? 0.688 : 0.824),
            rise * (1 - 0.332 * Math.abs(k)),
            formal ? (k ? 14 : 11) : k ? 9 : i % 2 ? 7 : 6,
            1.045 - 0.093 * Math.abs(k),
          ]);
        }
      }
    }
    const rows = palms ? 2 : Math.max(1, Math.round(depth / (0.77 * h + 0.17)));
    const steps = Math.ceil(length / (h * (palms ? 0.873 : 0.688) + 0.083));
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < steps; i++) {
        // Offset alternating ranks to fill the sight gaps between
        // foliage fans without increasing the number of plant instances.
        const skew = (j % 2 ? 0.144 : -0.144) * Math.min(1, i, steps - 1 - i);
        const t = ((i + 0.401 + seed() * 0.198 + skew) / steps - 0.5) * length;
        const u = ((j + 0.5 + seed() * 0.28 - 0.14) / rows - 0.5) * depth;
        const edge = rows > 1 && (j === 0 || j === rows - 1);
        // Low, symmetrical edge planting frames the white standards and
        // keeps the taller roses and heliconias clear of the walkway.
        const distance = Math.abs(t);
        const swell = 0.5 + 0.5 * Math.cos(2.79 * distance);
        const size =
          h *
          (0.867 + seed() * 0.256) *
          (formal
            ? edge
              ? 0.55 + 0.178 * swell
              : north
                ? 1.064 + 0.273 * swell
                : 0.945 + 0.232 * swell
            : palms
              ? 0.948 + 0.211 * Math.cos(1.433 * t + 0.63 * j)
              : rows > 2 && !edge
                ? 1.162
                : 0.94);
        const drift = Math.floor(
          Math.abs(t + Math.sin(u * 1.731 + x) * 0.43) * 0.823,
        );
        let tile = flowers[(drift + 2 * j) % flowers.length];
        if (parterre) {
          // Lavender sweeps around the knot, with white edging and
          // dark red roses visible between the ends of the hedges.
          tile = edge
            ? distance < 0.89 || distance > 2.44
              ? 3
              : 2
            : distance < 1.34
              ? 1
              : 0;
        } else if (north) {
          tile = edge
            ? distance > 2.744
              ? 2
              : 3
            : distance < 1.29 || distance > 2.38
              ? 0
              : 1;
        } else if (palms) {
          // Broad leaves behind paired birds of paradise, croton and
          // hibiscus. Reverse the rows along the opposite pool border.
          const fore = z < 24 ? j : rows - 1 - j;
          // Draw repeated cues from the paired palms and push cooler
          // greens into the back row behind warm crotons and blooms.
          const band = (drift + Math.floor(Math.abs(x) * 0.42 + z * 0.97)) % 6;
          tile =
            fore === 0 ? [7, 9, 7, 4, 7, 9][band] : [6, 5, 6, 6, 4, 5][band];
        }
        const px = x + (horizontal ? t : u),
          pz = z + (horizontal ? u : t);
        plant(
          px,
          -0.02,
          pz,
          size * (formal ? 1.279 : 1.221),
          size * (palms ? (tile === 7 ? 1.193 : tile === 6 ? 0.948 : 0.86) : 1),
          tile,
          // Closely spaced ranks share foliage. Keep crossed pairs at
          // every bed end and stagger the singles down each inner row.
          rows > 1 && i > 0 && i < steps - 1 && (i + j) % 2 === 1 ? 1 : 2,
          dc ? 0.222 : tile === 6 ? 0.186 : 0.421,
          0.968 + 0.101 * Math.sin(t * 1.27 + u + x) + (edge ? 0.061 : 0),
        );
        if ((i + j) % 3 === 1 && !formal && (i + 2 * j) % 5 !== 0)
          plant(
            px + 0.13,
            -0.01,
            pz - 0.14,
            size * 1.58,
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
    dc ? 0.128 : 0.177,
    3,
    true,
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
