import * as T from "three";

// Capitol Hill is condensed to the existing mission footprint. Two transverse
// galleries connect a full-height Rotunda to Statuary Hall and the chamber.
const pi = Math.PI,
  turn = 2 * pi,
  half = pi / 2;
const ivory = 0xfff9e9,
  stone = 0xe1d9c5,
  shadow = 0xa99e88,
  warm = 0xeeddb5,
  honey = 0xeec36d,
  gold = 0xc9903a,
  bronze = 0x285047,
  ink = 0x222832,
  brass = 0x91632c,
  navy = 0x213957,
  wine = 0x822335,
  elm = 0x714025,
  walnut = 0x442014,
  jade = 0x293b39,
  glass = 0x1b3549,
  milk = 0xffdd96;
// A lathed cap ends at a pole, leaving one zero-area triangle
// per meridian in the final strip. Keep the fan, skip those indices.
const lathe = (n, points) => {
  const g = new T.LatheGeometry(
    points.map(([u, v]) => new T.Vector2(u, v)),
    n,
  );
  if (points[0][0] === 0 || points.at(-1)[0] === 0) {
    const keep = [],
      indices = g.index.array;
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i],
        b = indices[i + 1],
        c = indices[i + 2];
      // Each triangle starts with two neighbours on a single ring.
      if (points[a % points.length][0] === 0) continue;
      keep.push(a, b, c);
    }
    g.setIndex(keep);
  }
  return g;
};
const tube = (n, ratio = 1) => new T.CylinderGeometry(ratio, 1, 1, n, 1, true);
const limbRod = tube(4),
  round8 = tube(8),
  round12 = tube(12),
  tapered = tube(12, 0.848);
const glint = new T.OctahedronGeometry(1);
const leaf = (() => {
  const g = new T.BufferGeometry();
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [0, 0, 0, -0.5, 0.67, 0.1, 0, 0.49, 0.24, 0.5, 0.67, 0.1, 0, 1, 0],
      3,
    ),
  );
  g.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]);
  g.computeVertexNormals();
  return g;
})();
// Open profiles remove faces buried in the masonry or timber joinery.
// Faces are the same outward-wound planes used in BoxGeometry.
function profile(...faces) {
  const g = new T.BoxGeometry(),
    p = g.attributes.position,
    n = g.attributes.normal;
  const out = new T.BufferGeometry(),
    pos = [],
    norm = [],
    indices = [];
  for (const f of faces) {
    const base = pos.length / 3;
    for (let j = 4 * f; j < 4 * f + 4; j++) {
      pos.push(p.getX(j), p.getY(j), p.getZ(j));
      norm.push(n.getX(j), n.getY(j), n.getZ(j));
    }
    indices.push(base, base + 2, base + 1, base + 2, base + 3, base + 1);
  }
  out.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new T.Float32BufferAttribute(norm, 3));
  out.setIndex(indices);
  return out;
}
const cornice = profile(2, 3, 4),
  engaged = profile(0, 1, 4),
  reveal = profile(0, 1, 3, 4);
// Stone bells have a flared abacus and curved reflected normals. The
// spring of the foot is cut into the edges between the bottom drums.
const columnTop = lathe(8, [
  [0.84, 0],
  [1.39, 0.8],
  [1.3, 1],
]);
const columnFoot = lathe(8, [
  [1.348, 0],
  [1, 1],
]);
// Keep the smooth roll of the Corinthian bell, even at grazing angles.
// The two bottom rings turn from a shallow sweep to a flared shoulder.
for (const form of [columnTop, columnFoot]) {
  const normals = form.attributes.normal,
    p = form.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const slope =
      form === columnFoot ? 0.47 - 0.34 * p.getY(i) : -0.146 - 0.54 * p.getY(i);
    const scale = 1 / Math.sqrt(1 + slope * slope);
    const length = Math.hypot(p.getX(i), p.getZ(i));
    normals.setXYZ(
      i,
      (p.getX(i) * scale) / length,
      slope * scale,
      (p.getZ(i) * scale) / length,
    );
  }
}
const skin = [
  [4.53, 14.08],
  [4.54, 14.62],
  [4.37, 15.63],
  [3.97, 16.74],
  [3.34, 17.63],
  [2.58, 18.36],
  [1.72, 18.85],
  [1.07, 19.07],
];
// Cast-iron seam covers. Let each rolled edge catch the light separately;
// the flared crown meets the conical lantern foot above the last course.
const rib = new T.LatheGeometry(
  skin.map(([r, y]) => new T.Vector2(r + 0.042, y + (0.037 * (y - 14.08)) / 5)),
  1,
  -0.022,
  0.044,
);
for (let i = 0; i < rib.attributes.position.count; i++) {
  const a = rib.attributes.normal,
    edge = i < skin.length ? -1 : 1;
  const n = new T.Vector3(edge * 0.84, a.getY(i), a.getZ(i)).normalize();
  a.setXYZ(i, n.x, n.y, n.z);
}
const dome = lathe(32, skin);
const metalShell = 0xc4cbd0;
const octant = pi / 4;
const ring = (ri, ro, segments = 32) =>
  new T.RingGeometry(ri, ro, segments).rotateX(-half);
const disc = new T.CircleGeometry(1, 32).rotateX(-half);
const clerestory = (() => {
  // The fan root is coplanar with the sill. Triangulate from the
  // spring line to keep the same arched edge with fewer vertices.
  const s = new T.Shape();
  s.moveTo(1, 0);
  for (let j = 1; j <= 5; j++)
    s.lineTo(Math.cos((j * pi) / 5), Math.sin((j * pi) / 5));
  s.closePath();
  return new T.ShapeGeometry(s);
})();
// Stepped, inlaid plaques and cut stone, with clipped corners.
function lozenge(inset) {
  const s = new T.Shape();
  const edge = 0.5 - inset;
  s.moveTo(-edge, -0.5);
  s.lineTo(edge, -0.5);
  s.lineTo(0.5, -edge);
  s.lineTo(0.5, edge);
  s.lineTo(edge, 0.5);
  s.lineTo(-edge, 0.5);
  s.lineTo(-0.5, edge);
  s.lineTo(-0.5, -edge);
  s.closePath();
  return new T.ShapeGeometry(s);
}
const octagon = lozenge(0.119);
const archCap = new T.CircleGeometry(1, 8, 0, pi);
const socket = tube(4, 0.412);
const caseCap = profile(0, 1, 2, 4),
  capMould = profile(3, 4);
const deskBody = profile(0, 1, 4, 5),
  seatBack = profile(0, 1, 2, 4, 5);
// A return profile for a stone hood viewed from below. The lower face
// sweeps out over the opening rather than stopping at a box edge.
const hood = profile(3, 4);
for (let i = 0; i < hood.attributes.position.count; i++) {
  const p = hood.attributes.position;
  if (p.getY(i) < 0 && p.getZ(i) > 0) p.setZ(i, 0.185);
}
hood.computeVertexNormals();
// Tall hooded lights on the iron shell between the ribs.
const lanternSpindle = tube(4, 0.78);
const lancet = (() => {
  const cut = new T.Shape();
  cut.moveTo(-0.5, 0);
  cut.lineTo(0.5, 0);
  cut.lineTo(0.5, 0.725);
  cut.bezierCurveTo(0.5, 1.077, -0.5, 1.077, -0.5, 0.725);
  cut.closePath();
  return new T.ShapeGeometry(cut, 3);
})();
const triangle = (() => {
  const g = new T.BufferGeometry();
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0], 3),
  );
  g.computeVertexNormals();
  return g;
})();
const figure = [
  [0.255, 0],
  [0.189, 0.277],
  [0.123, 0.53],
  [0.206, 0.698],
  [0.077, 0.78],
  [0.099, 0.819],
  [0.135, 0.877],
  [0.104, 0.97],
  [0.047, 1],
];
const finial = lathe(7, figure);
// The pediment is a shallow relief. Omit the buried half of every figure.
const relief = new T.LatheGeometry(
  figure
    .filter((_, i) => ![1, 5].includes(i))
    .map(([r, y]) => new T.Vector2(r, y)),
  2,
  -half,
  pi,
);

export function capitol({ b, wall, batch, art, flag }) {
  const X = 99,
    Z = -137;
  const shift =
    (fn) =>
    (color, id, x, y, z, ...args) =>
      fn(color, id, X + x, y, Z + z, ...args);
  const box = shift(b.box),
    panel = (c, k, x, y, z, w, h, ...args) =>
      b.panel(c, k, X + x, y, Z + z, w, h, 1, ...args);
  function put(g, color, id, x, y, z, ...args) {
    b.stamp(g, color, id, X + x, y, Z + z, ...args);
  }
  const hit = (x, z, w, d, h = 7, y = 0) => wall(X + x, Z + z, w, d, h, 2 + y);
  function picture(name, x, y, z, ...args) {
    art(name, X + x, y, Z + z, ...args);
  }
  function floor(color, id, x, y, z, w, d) {
    panel(color, id, x, y, z, w, d, -half);
  }
  function shell(x, z, w, d, h, c = stone) {
    put(seatBack, c, 15, x, h / 2, z, w, h, d);
    hit(x, z, w, d, h);
  }
  function band(r, y, h, c, m = 20, n = 24) {
    put(n === 24 ? drum : round12, c, m, 0, y, 0, r, h, r);
  }
  const drum = tube(24),
    drumColumn = tube(6, 0.867);
  // The far silhouette includes a separate lantern, spaced drum uprights,
  // the portico and both pavilions. No open rooms or glazing behind the walls.
  box(stone, 15, 0, 3.77, 0, 37.5, 7.54, 13.12);
  for (const s of [-1, 1]) {
    box(ivory, 15, 14 * s, 4.33, 1, 10, 8.66, 14.6);
    box(ivory, 20, 14 * s, 8.86, 1, 10.86, 0.62, 15.35);
    for (let i = -2; i <= 2; i++)
      for (const side of [-1, 1]) {
        const x = 14 * s + 1.88 * i;
        panel(
          glass,
          3,
          x,
          4.12,
          1 + side * 7.32,
          1.08,
          5.8,
          0,
          side === 1 ? 0 : pi,
        );
      }
  }
  for (let i = -7; i <= 7; i += 2)
    put(round8, ivory, 20, i, 3.7, 9.08, 0.37, 7.4, 0.37);
  box(ivory, 20, 0, 7.52, 8.02, 16.5, 0.67, 4.42);
  put(triangle, stone, 20, 0, 7.85, 10.24, 16.64, 2.36, 1);
  band(4.8, 10.76, 6.47, shadow, 20, 12);
  band(5.07, 13.89, 0.57, ivory, 20, 12);
  band(5.52, 9.42, 0.44, ivory, 20, 12);
  for (let i = 0; i < 20; i++) {
    const a = (i * turn) / 20;
    panel(
      ivory,
      20,
      5.04 * Math.sin(a),
      11.16,
      5.04 * Math.cos(a),
      0.43,
      3.43,
      0,
      a,
    );
  }
  put(
    lathe(
      16,
      skin.filter((_, i) => [0, 2, 4, 5, 7].includes(i)),
    ),
    metalShell,
    20,
    0,
    0,
    0,
  );
  band(1.03, 19.94, 1.97, stone, 20, 12);
  put(finial, bronze, 8, 0, 20.79, 0, 1.4, 2.31, 1.4);
  batch("far", "Capitol skyline");

  // A clear central bay leads from the mission prompts to the Rotunda.
  for (const s of [-1, 1]) {
    shell(18.8 * s, 1, 0.4, 14.6, 8.54);
    for (const d of [-1, 1]) {
      shell(14 * s, 1 + 7.1 * d, 9.64, 0.4, 8.54);
      shell(9.14 * s, d > 0 ? 5 : -4, 0.36, d > 0 ? 6.6 : 4.6, 7.91);
    }
    for (const d of [-1, 1]) shell(s * 7.35, d * 1.85, 3.5, 0.3, 7.31);
    shell(5.42 * s, 6.36, 7.24, 0.4, 7.31);
    box(ivory, 20, 14 * s, 8.56, 1, 10.57, 0.51, 15.08);
    box(stone, 20, 14 * s, 8.97, 1, 10.83, 0.34, 15.46);
    put(deskBody, stone, 20, 14 * s, 7.42, 1, 9.98, 0.42, 14.35);
    box(stone, 15, 9.14 * s, 6.39, 1, 0.36, 4.05, 14.56);
    hit(9.14 * s, 1, 0.36, 14.56, 4.05, 4.365);
    flag(X + 14 * s, 12.88, Z + 2, 1.8);
  }
  shell(0, -6.36, 18.4, 0.4, 7.43);
  box(stone, 15, 0, 5.82, 6.36, 3.6, 2.99, 0.4);
  hit(0, 6.36, 3.6, 0.4, 3, 4.325);
  for (let i = -7; i <= 7; i += 2) {
    put(tapered, ivory, 20, i, 3.61, 9.08, 0.364, 6.86, 0.364);
    hit(i, 9.08, 0.76, 0.76, 7.32);
  }
  floor(stone, 2, 0, 0.037, 8.18, 16.52, 3.42);
  box(stone, 20, 0, 7.45, 8.05, 16.42, 0.73, 4.46);
  box(ivory, 20, 0, 7.91, 8.05, 16.84, 0.26, 4.82);
  put(triangle, stone, 15, 0, 8.02, 10.39, 16.6, 2.1, 1);
  put(triangle, stone, 15, 0, 8.02, 5.72, 16.6, 2.1, 1, 0, pi);
  for (const s of [-1, 1]) {
    box(ivory, 20, 4.16 * s, 9.075, 8.05, 8.68, 0.307, 4.87, 0, 0, -s * 0.246);
    box(stone, 20, 7.546 * s, 7.34, 0, 3.508, 0.41, 13.64);
    box(stone, 20, 0, 7.34, 6.285 * s, 11.62, 0.41, 0.983);
  }
  // A square roof around an octagonal void leaves the interior dome visible.
  for (let j = 0; j < 8; j++) {
    const a = j * octant,
      u = Math.sin(a),
      v = Math.cos(a);
    box(warm, 0, u * 6.25, 6.03, v * 6.25, 5.22, 2.43, 0.92, 0, a);
    if (j % 2 === 0 && j !== 4) continue;
    box(warm, 0, u * 6.02, 2.54, v * 6.02, 5.01, 5.08, 0.34, 0, a);
    if (j !== 4) {
      for (let k = -3; k <= 3; k++) {
        const t = 0.676 * k;
        hit(u * 6.12 + v * t, v * 6.12 - u * t, 0.545, 0.545, 5.11);
      }
    }
  }
  put(
    lathe(32, [
      [6.322, 7.12],
      [6.322, 7.787],
      [5.44, 8.5],
      [5.43, 9.67],
      [4.638, 9.75],
      [4.62, 12.54],
      [4.755, 14.14],
      [4.43, 14.43],
    ]),
    stone,
    20,
    0,
    0,
    0,
  );
  for (let k = 0; k < 28; k++) {
    const a = (turn * k) / 28;
    put(
      drumColumn,
      ivory,
      20,
      5.045 * Math.sin(a),
      11.072,
      5.045 * Math.cos(a),
      0.191,
      2.974,
      0.191,
    );
  }
  put(dome, metalShell, 20, 0, 0, 0);
  put(
    lathe(12, [
      [1.23, 19.01],
      [1.25, 19.33],
      [0.72, 19.48],
      [0.72, 20.7],
      [1.09, 20.8],
      [1.09, 21],
      [0.442, 21.21],
      [0, 21.21],
    ]),
    stone,
    20,
    0,
    0,
    0,
  );
  put(finial, bronze, 8, 0, 21.16, 0, 1.3, 1.89, 1.3);

  batch("core", "Capitol masonry and cast-iron dome");

  // Local wall frame: x along the wall and positive depth toward the viewer.
  function face(x, z, a = 0) {
    const s = Math.sin(a),
      c = Math.cos(a);
    return (color, k, u, y, d, w, h, t = 0) => {
      const cx = x + c * u + s * d,
        cz = z - s * u + c * d;
      if (t)
        put(
          w >= 2.2 || (w > 1.4 && h < 0.21)
            ? y > 4.1
              ? capMould
              : cornice
            : h > 1.8
              ? engaged
              : reveal,
          color,
          k,
          cx,
          y,
          cz,
          w,
          h,
          t,
          0,
          a,
        );
      else panel(color, k, cx, y, cz, w, h, 0, a);
    };
  }
  function front(x, z, a, count) {
    const trim = face(x, z, a),
      spacing = count === 7 ? 1.914 : 1.91,
      span = count * spacing;
    for (let i = 0; i < count; i++) {
      const u = spacing * (i - (count - 1) / 2);
      const proj = (depth) => [
        x + Math.cos(a) * u + Math.sin(a) * depth,
        z - Math.sin(a) * u + Math.cos(a) * depth,
      ];
      // Recess, stone surround, two sash tiers, transom and ledge.
      for (const [y, h, w] of [
        [1.33, 1.49, 0.88],
        [4.72, 3.62, 1.05],
      ]) {
        trim(ivory, 20, u, y, 0.009, w + 0.23, h + 0.22);
        trim(shadow, 20, u, y, 0.023, w + 0.09, h + 0.09);
        trim(glass, 3, u, y, 0.037, w, h);
        // Glazing carries the divided lights. The transom and sill have
        // separate thickness, so their rebates remain visible in profile.
      }
      // Projecting window heads cast a fine shadow line over each upper sash.
      const [tx, tz] = proj(0.104),
        [ux, uz] = proj(0.12);
      put(hood, ivory, 20, tx, 6.754, tz, 1.576, 0.164, 0.194, 0, a);
      trim(0x807767, 20, u, 6.601, 0.052, 1.356, 0.14);
      if (i % 2 === 0) {
        put(triangle, ivory, 20, tx, 6.822, tz, 1.655, 0.266, 1, 0, a);
        put(triangle, shadow, 20, ux, 6.823, uz, 1.155, 0.156, 1, 0, a);
      } else {
        // Segmental hoods alternate with the triangular pediments.
        put(clerestory, warm, 20, tx, 6.826, tz, 0.72, 0.222, 1, 0, a);
        picture("rose", ux, 6.934, uz, 0.168, 0.168, a);
      }
      // A darker throat casts a convincing shadow beneath the drip.
      if (count === 5 && a === 0) {
        trim(stone, 20, u, 2.834, 0.12, 1.285, 0.1);
        trim(warm, 20, u, 2.789, 0.178, 1.39, 0.059);
      }
      if (count === 3) continue; // Central portico conceals the smaller wings' attic.
      trim(shadow, 20, u, 7.57, 0.023, 1.22, 0.56);
      trim(ink, 3, u, 7.57, 0.041, 1.088, 0.445);
      // Venetian top sash and carved stone modillion above its lintel.
      trim(stone, 20, u, 7.57, 0.052, 0.055, 0.45);
      if (count === 5 || i % 2 === 0)
        trim(ivory, 20, u, 8.141, 0.063, 0.396, 0.201);
    }
    for (const [y, h, t] of [
      [0.28, 0.32, 0.25],
      [2.44, 0.22, 0.34],
      [2.67, 0.074, 0.22],
      [7.073, 0.24, 0.35],
      [7.957, 0.08, 0.2],
    ])
      if (count !== 3 || y < 7.2)
        trim(ivory, 20, 0, y, 0.03, span + 0.26, h, t);
    for (let i = 0; i <= count; i++) {
      if (count === 5 && a === 0) continue; // On the east front the freestanding order occupies this line.
      const u = (i - count / 2) * spacing;
      const [px, pz] = [
        x + u * Math.cos(a) + 0.091 * Math.sin(a),
        z - u * Math.sin(a) + 0.091 * Math.cos(a),
      ];
      put(engaged, ivory, 20, px, 4.84, pz, 0.337, 4.36, 0.205, 0, a);
      trim(stone, 20, u, 6.813, 0.219, 0.521, 0.253);
    }
  }
  for (const s of [-1, 1]) {
    front(s * 14, 8.3, 0, 5);
    front(s * 14, -6.3, pi, 5);
    front(19 * s, 1, half * s, 7);
    front(s * 5.32, 6.56, 0, 3);
    put(seatBack, shadow, 20, 14 * s, 9.196, 1, 9.83, 0.14, 14.48);
    put(seatBack, stone, 20, 14 * s, 9.349, 1, 6.5, 0.176, 8.6);
    // Bronze ridge and sloping lead roof over the two chamber skylights.
    for (const d of [-1, 1]) {
      panel(
        0x60777a,
        8,
        14 * s + d * 1.474,
        9.636,
        1,
        8.122,
        3.022,
        -half - 0.166,
        -d * half,
      );
      put(
        triangle,
        0x586e73,
        8,
        14 * s,
        9.431,
        1 + 4.053 * d,
        5.9,
        0.478,
        1,
        0,
        d < 0 ? pi : 0,
      );
    }
    box(brass, 8, 14 * s, 9.894, 1, 0.145, 0.081, 8.231);
  }
  // Side temple fronts and raised attic parapets on the House and Senate wings.
  for (const d of [-1, 1]) {
    const cx = d * 14;
    put(triangle, stone, 20, cx, 9.129, 8.682, 10.79, 1.059, 1);
    put(triangle, shadow, 20, cx, 9.16, 8.69, 9.67, 0.869, 1);
    put(triangle, ivory, 20, cx, 9.175, 8.697, 8.39, 0.663, 1);
    for (const k of [-1, 1]) {
      put(
        cornice,
        ivory,
        20,
        cx + 2.68 * k,
        9.681,
        8.711,
        5.587,
        0.161,
        0.188,
        0,
        0,
        -0.198 * k,
      );
      put(
        seatBack,
        stone,
        20,
        cx + k * 3.74,
        9.45,
        -3.711,
        0.818,
        0.779,
        0.865,
      );
      put(
        seatBack,
        ivory,
        20,
        cx + k * 3.74,
        9.832,
        -3.711,
        0.959,
        0.111,
        1.018,
      );
    }
    picture("rose", cx, 9.46, 8.726, 0.523, 0.523);
    // Carved anthemia run out from the raised central boss.
    for (const t of [-1, 1]) {
      for (const j of [0, 1, 2, 3]) {
        put(
          leaf,
          j % 2 ? warm : ivory,
          20,
          cx + t * (0.305 + j * 0.531),
          9.218,
          8.739,
          0.256,
          0.763 - j * 0.078,
          0.273,
          0,
          0,
          -t * (0.567 + 0.282 * j),
        );
      }
      put(hood, ivory, 20, cx + 4.756 * t, 9.059, 8.716, 0.72, 0.195, 0.414);
    }
    for (let i = -5; i <= 5; i += 2) {
      const x = cx + i * 0.954;
      put(drumColumn, ivory, 20, x, 5.661, 8.635, 0.219, 5.519, 0.219);
      put(engaged, stone, 20, x, 2.849, 8.635, 0.481, 0.278, 0.481);
      put(engaged, ivory, 20, x, 8.239, 8.634, 0.576, 0.318, 0.523);
      panel(shadow, 20, x, 8.114, 8.904, 0.502, 0.041);
      picture("rose", x, 8.244, 8.91, 0.224, 0.213);
    }
    put(cornice, ivory, 20, cx, 2.59, 8.593, 10.17, 0.314, 0.658);
  }
  box(stone, 20, 0, 7.756, -6.11, 18.292, 0.964, 0.89);
  box(ivory, 20, 0, 8.329, -6.127, 18.51, 0.217, 1.464);
  front(0, -6.56, pi, 9);
  const archRim = new T.RingGeometry(1, 1.139, 12, 1, 0, pi);
  put(archRim, ivory, 20, 0, 2.879, 6.76, 1.928, 1.778, 1);
  put(archRim, gold, 8, 0, 2.879, 6.781, 1.886, 1.745, 1);
  put(archRim, ivory, 20, 0, 2.879, 6.799, 1.853, 1.712, 1);
  for (const s of [-1, 1]) {
    put(engaged, stone, 20, s * 1.944, 1.478, 6.651, 0.306, 2.852, 0.424);
    box(ivory, 20, s * 1.944, 2.891, 6.735, 0.506, 0.198, 0.465);
    box(ivory, 20, s * 1.944, 0.291, 6.695, 0.44, 0.546, 0.409);
    put(engaged, walnut, 18, s * 2.401, 1.828, 6.578, 0.575, 3.527, 0.113);
    for (const y of [0.646, 1.829, 3.017]) {
      panel(gold, 8, 2.401 * s, y, 6.644, 0.468, 0.976);
      panel(elm, 18, 2.401 * s, y, 6.659, 0.423, 0.935);
    }
    // Faceted glass carriage lanterns and their wall straps.
    put(tube(6, 0.85), milk, 9, 2.823 * s, 2.303, 6.917, 0.164, 0.433, 0.164);
    put(glint, brass, 8, 2.823 * s, 2.062, 6.917, 0.23, 0.113, 0.23);
    for (const rail of [-1, 1])
      put(
        limbRod,
        brass,
        8,
        2.823 * s + rail * 0.113,
        2.312,
        7.017,
        0.016,
        0.495,
        0.016,
        0,
        0,
        0.073 * rail,
      );
    panel(brass, 8, 2.823 * s, 2.471, 6.581, 0.144, 0.789);
    box(brass, 8, 2.823 * s, 2.738, 6.738, 0.068, 0.049, 0.433);
    put(glint, brass, 8, 2.823 * s, 2.62, 6.917, 0.284, 0.169, 0.284);
  }
  box(ivory, 20, 0, 4.799, 6.769, 0.42, 0.53, 0.337);
  for (const k of [-1, 1]) {
    for (const y of [0.65, 1.83, 3.014])
      picture("rose", k * 2.401, y, 6.691, 0.288, 0.288);
    const a = k * 0.739;
    for (const j of [1, 2, 3]) {
      const t = a * j * 0.52;
      panel(
        shadow,
        20,
        1.989 * Math.sin(t),
        2.878 + 1.84 * Math.cos(t),
        6.815,
        0.034,
        0.266,
        0,
        0,
        -t,
      );
    }
  }
  panel(shadow, 20, 0, 5.849, 6.636, 4.998, 0.881);
  panel(ivory, 5, 0, 5.849, 6.661, 4.879, 0.739);
  picture("eagle", 0, 5.85, 6.684, 0.654, 0.654);
  for (let i = -7; i <= 7; i++) panel(ivory, 20, i, 6.831, 6.635, 0.697, 0.302);
  panel(stone, 5, 0, 7.068, 8.258, 16.201, 3.532, half);

  // Recess the panels of the portico ceiling between projecting ashlar
  // ribs and edge each long course with a bronze fillet.
  const girder = profile(3, 4, 5),
    crossBeam = profile(0, 1, 3);
  for (const z of [6.96, 8.31, 9.76]) {
    put(girder, ivory, 20, 0, 7.006, z, 16.19, 0.157, 0.136);
    panel(brass, 8, 0, 6.923, z, 16.14, 0.045, half);
  }
  for (let i = -7; i <= 7; i += 2) {
    put(crossBeam, stone, 20, i, 7.014, 8.36, 0.153, 0.125, 2.846);
    if (i === 7) break;
    for (const z of [7.634, 9.045]) {
      picture("rose", i + 1, 7.048, z, 0.788, 0.788, 0, half);
    }
  }
  // Stepped eagle tablet and acanthus keystone over the East Doors.
  put(capMould, ivory, 20, 0, 6.346, 6.692, 5.35, 0.111, 0.3);
  put(capMould, warm, 20, 0, 5.366, 6.692, 5.32, 0.141, 0.352);
  for (const d of [-1, 1]) {
    picture("frieze", d * 1.381, 5.848, 6.695, 1.893, 0.429);
    put(
      leaf,
      gold,
      8,
      d * 0.038,
      4.635,
      6.948,
      0.185,
      0.377,
      0.189,
      0,
      0,
      -d * 0.294,
    );
    put(engaged, brass, 8, d * 2.231, 1.29, 6.732, 0.047, 0.518, 0.122);
    for (const y of [1.022, 1.562])
      picture("rose", d * 2.231, y, 6.804, 0.133, 0.133);
  }
  // The bronze door opens over a verde-antique threshold with brass
  // pinstripes and diamond-set pieces of red-veined marble.
  for (const sign of [-1, 1]) {
    floor(jade, 2, sign * 1.61, 0.045, 8.254, 0.214, 3.26);
    floor(honey, 8, sign * 1.418, 0.048, 8.254, 0.039, 3.26);
    floor(jade, 2, sign * 4.21, 0.045, 7.872, 4.983, 0.113);
    for (let i = 0; i < 4; i++) {
      floor(stone, 20, sign * (2.523 + i * 1.5), 0.045, 8.454, 0.038, 2.84);
      panel(
        0x8c5946,
        2,
        sign * (2.523 + i * 1.5),
        0.051,
        7.872,
        0.211,
        0.211,
        -half,
        octant,
      );
    }
  }
  put(octagon, jade, 2, 0, 0.049, 8.202, 1.237, 1.237, 1, -half);
  put(octagon, warm, 2, 0, 0.053, 8.202, 1.128, 1.128, 1, -half);
  picture("eagle", 0, 0.057, 8.202, 0.937, 0.937, 0, -half);
  // Raised jamb relief and long stiles on the folded bronze doors.
  for (const d of [-1, 1]) {
    for (const u of [2.168, 2.636]) {
      panel(honey, 8, d * u, 1.836, 6.677, 0.027, 3.389);
    }
    for (const y of [1.218, 2.426])
      put(engaged, brass, 8, d * 2.401, y, 6.677, 0.467, 0.093, 0.081);
  }
  for (let i = -7; i <= 7; i += 2) {
    put(seatBack, stone, 20, i, 0.187, 9.08, 1.046, 0.32, 1.046);
    put(columnFoot, ivory, 20, i, 0.346, 9.08, 0.366, 0.318, 0.366);
    // A narrow undercut separates the bell from its fluted shaft.
    put(round8, shadow, 20, i, 6.461, 9.08, 0.342, 0.069, 0.342);
    put(columnTop, ivory, 20, i, 6.47, 9.08, 0.363, 0.575, 0.363);
    put(seatBack, ivory, 20, i, 7.009, 9.08, 1.051, 0.159, 1.051, pi);
    // Two ranks of acanthus fan out under the Ionic scrolls.
    for (let k = -2; k <= 2; k++) {
      const a = k * 0.514;
      put(
        leaf,
        k % 2 ? ivory : warm,
        20,
        i + Math.sin(a) * 0.345,
        6.492,
        9.08 + Math.cos(a) * 0.345,
        0.221,
        0.351,
        0.252,
        0.33,
        a,
      );
    }
    for (const d of [-1, 1]) {
      put(glint, stone, 20, i + d * 0.284, 6.814, 9.353, 0.196, 0.213, 0.196);
      picture("rose", i + d * 0.271, 6.847, 9.553, 0.244, 0.244);
    }
  }
  // Bronze pendant lamps suspended behind the portico, visible through
  // the column pairs on approach. Individual glass facets catch dusk.
  for (const sign of [-1, 1]) {
    const x = 4 * sign;
    put(limbRod, bronze, 8, x, 6.188, 8.306, 0.029, 1.489, 0.029);
    put(glint, bronze, 8, x, 5.411, 8.306, 0.348, 0.168, 0.348);
    put(lanternSpindle, milk, 9, x, 5.071, 8.306, 0.257, 0.526, 0.257);
    put(glint, bronze, 8, x, 4.791, 8.306, 0.301, 0.236, 0.301);
    for (const d of [-1, 1])
      panel(
        bronze,
        8,
        x + d * 0.126,
        5.076,
        8.552,
        0.028,
        0.574,
        0,
        0,
        d * 0.088,
      );
  }
  // Double fillet and raised relief medallions mark the portico
  // entablature, with a deep return below the name tablet.
  put(hood, stone, 20, 0, 7.185, 10.328, 16.462, 0.091, 0.311);
  panel(ivory, 20, 0, 7.468, 10.301, 5.974, 0.522);
  picture("capitol", 0, 7.467, 10.322, 5.69, 0.48);
  for (const d of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const u = (3.942 + j * 1.737) * d;
      picture("rose", u, 7.467, 10.311, 0.331, 0.331);
      for (const sign of [-1, 1])
        panel(shadow, 20, u + sign * 0.492, 7.467, 10.298, 0.492, 0.031);
    }
  }
  for (let k = -20; k <= 20; k++)
    panel(ivory, 20, k * 0.397, 7.74, 10.315, 0.178, 0.149);
  for (const s of [-1, 1]) {
    put(
      capMould,
      shadow,
      20,
      4.16 * s,
      8.913,
      10.416,
      7.996,
      0.073,
      0.109,
      0,
      0,
      -s * 0.246,
    );
    put(
      cornice,
      ivory,
      20,
      4.16 * s,
      9.017,
      10.476,
      8.77,
      0.135,
      0.146,
      0,
      0,
      -s * 0.246,
    );
  }
  // Sculpted figures in shallow relief beneath the tympanum cornice.
  for (let j = -6; j <= 6; j++) {
    const h =
        (1.604 - Math.abs(j) * 0.211) *
        (j % 3 === 0 ? 1 : j % 2 === 0 ? 0.82 : 0.94),
      x = j * 0.96;
    put(
      relief,
      ivory,
      20,
      x,
      8.038,
      10.408,
      1.34 * h,
      h,
      0.617,
      0,
      0,
      Math.sin(j * 2.6) * 0.128,
    );
    for (const d of [-1, 1]) {
      const lean = 0.82 + 0.45 * Math.sin(3 * j + d * 1.8);
      put(
        leaf,
        ivory,
        20,
        x + 0.106 * d * h,
        8.038 + 0.621 * h,
        10.496,
        0.154 * h,
        0.443 * h,
        0.271,
        0,
        0,
        -d * (pi - lean),
      );
      put(
        triangle,
        warm,
        20,
        x + 0.221 * d * h,
        8.068,
        10.481,
        0.278 * h,
        0.549 * h,
        1,
        0,
        0,
        d * 0.317,
      );
    }
  }
  put(octagon, ivory, 20, 0.474, 8.576, 10.569, 0.516, 0.811, 1, 0, 0, -0.111);
  for (const sign of [-1, 1])
    put(
      leaf,
      stone,
      20,
      0.471 + sign * 0.104,
      8.42,
      10.581,
      0.163,
      0.363,
      0.191,
      0,
      0,
      0.223 * sign,
    );
  panel(ivory, 20, -0.433, 8.756, 10.556, 0.061, 1.41, 0, 0, -0.123);
  put(leaf, ivory, 20, -0.337, 9.39, 10.532, 0.226, 0.316, 0.27);
  for (const [r, y, h, c] of [
    [6.392, 7.69, 0.212, ivory],
    [5.79, 8.39, 0.164, ivory],
    [5.61, 9.37, 0.337, ivory],
    [5.57, 9.72, 0.123, 0x918780],
    [5.477, 12.531, 0.223, stone],
    [5.566, 12.771, 0.279, ivory],
    [4.91, 13.015, 0.139, shadow],
    [4.947, 14.14, 0.27, ivory],
  ])
    band(r, y, h, c);
  put(ring(4.66, 5.57, 24), shadow, 20, 0, 12.431, 0, 1, 1, 1, pi);
  put(ring(4.69, 5.56, 24), ivory, 20, 0, 12.906, 0);
  // Undercut drip edge under the oculus course and two bands under
  // Freedom's lantern. All profiles turn around the actual dome axis.
  put(ring(4.51, 4.94), warm, 20, 0, 14.008, 0, 1, 1, 1, pi);
  put(ring(0.78, 1.14, 16), warm, 20, 0, 20.735, 0, 1, 1, 1, pi);
  put(round12, shadow, 20, 0, 19.223, 0, 1.271, 0.088, 1.271);
  for (let i = 0; i < 28; i++) {
    const a = (turn * (i + 0.5)) / 28,
      f = face(0, 0, a);
    f(0x736b65, 20, 0, 11.077, 4.649, 0.853, 2.446);
    f(glass, 3, 0, 11.083, 4.658, 0.66, 2.24);
    f(warm, 20, 0, 11.884, 4.684, 0.674, 0.075);
    f(ivory, 20, 0, 11.083, 4.697, 0.048, 2.262);
    f(
      i % 2 === 0 ? brass : ink,
      i % 2 === 0 ? 8 : 3,
      0,
      13.58,
      4.766,
      0.5,
      0.659,
    );
    if (i % 2 === 0)
      picture(
        "rose",
        4.776 * Math.sin(a),
        13.578,
        4.776 * Math.cos(a),
        0.425,
        0.425,
        a,
      );
    f(ink, 3, 0, 8.871, 5.46, 0.883, 0.644);
    f(ivory, 20, 0, 8.871, 5.48, 0.057, 0.667);
    // Crown the high colonnade with a returned capital above each shaft.
    const cap = (turn * (i + 1)) / 28;
    put(
      hood,
      ivory,
      20,
      5.107 * Math.sin(cap),
      12.328,
      5.107 * Math.cos(cap),
      0.539,
      0.222,
      0.401,
      0,
      cap,
    );
    f(ivory, 20, 0, 12.277, 4.698, 1.034, 0.121);
  }
  for (let i = 0; i < 32; i++) {
    put(rib, ivory, 20, 0, 0, 0, 1, 1, 1, 0, (turn * i) / 32);
    const a = (turn * (i + 0.5)) / 32;
    const u = Math.sin(a),
      v = Math.cos(a);
    put(
      lancet,
      stone,
      20,
      4.622 * u,
      14.509,
      4.622 * v,
      0.588,
      1.286,
      1,
      -0.151,
      a,
    );
    put(
      lancet,
      glass,
      3,
      4.629 * u,
      14.566,
      4.629 * v,
      0.355,
      1.037,
      1,
      -0.151,
      a,
    );
    // Dark arched lights sit in cast hoods with divided fanlights.
    // Keep muntins parallel to the raked glass to avoid depth shimmer.
    panel(ivory, 20, 4.578 * u, 15.053, 4.578 * v, 0.043, 0.91, -0.151, a);
    panel(ivory, 20, 4.535 * u, 15.34, 4.535 * v, 0.386, 0.056, -0.151, a);
    put(
      triangle,
      stone,
      20,
      4.473 * u,
      15.67,
      4.473 * v,
      0.727,
      0.282,
      1,
      -0.274,
      a,
    );
  }
  for (let i = 0; i < 12; i++) {
    const a = (turn * i) / 12;
    put(
      lanternSpindle,
      ivory,
      20,
      0.874 * Math.sin(a),
      20.064,
      0.874 * Math.cos(a),
      0.097,
      1.28,
      0.097,
    );
    face(0, 0, a + pi / 12)(glass, 3, 0, 20.1, 0.728, 0.244, 1.068);
  }
  for (const s of [-1, 1])
    put(
      glint,
      bronze,
      8,
      0.197 * s,
      22.207,
      0,
      0.104,
      0.379,
      0.119,
      0,
      0,
      s * 0.324,
    );
  // Freedom's helmet, crest, bronze mantle and Union shield.
  put(glint, bronze, 8, 0, 23.017, 0, 0.228, 0.243, 0.24);
  for (let i = -2; i <= 2; i++)
    put(
      glint,
      0x365950,
      8,
      0.073 * i,
      23.221,
      0,
      0.056,
      0.204,
      0.082,
      0,
      0,
      -i * 0.335,
    );
  put(
    glint,
    0x326659,
    8,
    0.254,
    21.94,
    0.187,
    0.214,
    0.371,
    0.092,
    0,
    0.29,
    -0.084,
  );
  put(
    limbRod,
    bronze,
    8,
    -0.29,
    21.827,
    0.183,
    0.038,
    0.951,
    0.038,
    0,
    0,
    -0.231,
  );
  batch("dress", "Liberty, pediments, portico and clerestory");

  // Marble pavement, inlaid wind rose and inset brass fillets.
  floor(ivory, 2, 0, 0.041, 0, 18.73, 13.17);
  for (const x of [-14, 14]) floor(stone, 2, x, 0.041, 1, 9.68, 14.43);
  const pavement = [
    [0.488, 0.58],
    [1.5, 1.541],
    [1.584, 1.698],
    [4.612, 4.686],
    [4.79, 4.97],
    [4.97, 5.01],
  ];
  for (const [r, R] of pavement)
    put(
      ring(r, R, R < 2 ? 24 : 32),
      R === 4.97 || R === 1.698 ? jade : gold,
      R === 4.97 || R === 1.698 ? 20 : 8,
      0,
      0.049,
      0,
    );
  put(disc, jade, 2, 0, 0.051, 0, 0.488, 1, 0.488);
  for (let i = 0; i < 16; i++) {
    const a = (turn * i) / 16,
      u = Math.sin(a),
      v = Math.cos(a);
    put(
      triangle,
      i % 2 ? brass : jade,
      i % 2 ? 8 : 20,
      u * 0.52,
      0.054,
      v * 0.52,
      0.187,
      i % 2 ? 0.547 : 0.935,
      1,
      -half,
      pi + a,
    );

    panel(gold, 8, u * 4.88, 0.052, v * 4.88, 0.132, 0.132, -half, a + octant);
  }

  // Concentric stone compass insets in the pale Tennessee marble.
  for (let k = 0; k < 16; k++) {
    const a = (turn * (k + 0.5)) / 16;
    const x = Math.sin(a),
      z = Math.cos(a);
    for (const sign of [-1, 1]) {
      const reach = sign === 1 ? 0.296 : 0.381;
      put(
        triangle,
        sign === 1 ? 0x77513e : jade,
        2,
        3.991 * x,
        0.048,
        3.991 * z,
        0.236,
        reach,
        1,
        -half,
        a + (sign === 1 ? pi : 0),
      );
    }
  }
  picture("eagle", 0, 0.057, 0, 0.612, 0.612, 0, -half);

  // Each return sits in the inner angle between two thick sections
  // of masonry. Clip the back quarter of the shaft and the collars.
  const niche = (n, taper = 1) =>
    new T.CylinderGeometry(taper, 1, 1, n, 1, true, -pi * 0.75, pi * 1.5);
  const scape = niche(6),
    neck = niche(5, 0.867);
  // Chamfer-wall canvases and their layered gilt frames.
  const paintings = ["trumbull", "surrender", "embarkation", "baptism"];
  function frame(name, x, z, a, y, w, h) {
    const f = face(x, z, a);
    f(walnut, 7, 0, y, 0, w + 0.39, h + 0.4, 0.123);
    f(gold, 8, 0, y, 0.063, w + 0.348, h + 0.348, 0.05);
    f(brass, 8, 0, y, 0.095, w + 0.248, h + 0.247);
    f(honey, 8, 0, y, 0.11, w + 0.145, h + 0.144);
    f(ink, 7, 0, y, 0.121, w + 0.036, h + 0.05);
    picture(name, x + 0.137 * Math.sin(a), y, z + 0.137 * Math.cos(a), w, h, a);
    for (const s of [-1, 1]) {
      f(honey, 8, 0, y + s * (h / 2 + 0.121), 0.128, w + 0.296, 0.031);
      f(honey, 8, s * (w / 2 + 0.119), y, 0.128, 0.031, h + 0.208);
      for (const t of [-1, 1]) {
        const u = s * (w * 0.5 + 0.097);
        picture(
          "rose",
          x + u * Math.cos(a) + 0.139 * Math.sin(a),
          y + t * (h * 0.5 + 0.097),
          z - u * Math.sin(a) + 0.139 * Math.cos(a),
          0.137,
          0.137,
          a,
        );
      }
    }
  }
  // Stone spandrel closes the rectangular opening above a rounded arch.
  const spandrel = (() => {
    // Two fans meet at the crown. A single top vertex on each
    // half avoids projecting a separate full-height quad per stone.
    const shape = new T.Shape();
    shape.moveTo(1, 1.15);
    shape.lineTo(-1, 1.15);
    for (let i = 12; i >= 0; i--)
      shape.lineTo(Math.cos((pi * i) / 12), Math.sin((pi * i) / 12));
    shape.closePath();
    return new T.ShapeGeometry(shape);
  })();
  put(spandrel, stone, 20, 0, 2.879, 6.639, 1.86, 1.769, 1);
  for (let j = 0; j < 8; j++) {
    const a = octant * j,
      s = Math.sin(a),
      c = Math.cos(a);
    const f = face(5.78 * s, 5.78 * c, a + pi);
    if (j % 2 === 1) {
      frame(
        paintings[(j - 1) / 2],
        s * 5.74,
        c * 5.74,
        pi + a,
        2.65,
        3.45,
        2.2,
      );
      // Set a second bronze relief into the marble tablet above each canvas.
      f(shadow, 20, 0, 4.582, 0.057, 3.715, 0.651);
      f(ivory, 20, 0, 4.582, 0.073, 3.642, 0.572);
      picture("frieze", s * 5.682, 4.58, c * 5.682, 3.514, 0.483, pi + a);
      for (const d of [-1, 1]) {
        const x = d * 2.109;
        f(stone, 20, x, 2.79, 0.054, 0.215, 3.669);
        // Pinstriped marble pilasters flank the gilded frames.
        f(0xd3ba87, 8, x, 2.863, 0.067, 0.035, 3.227);
        f(warm, 20, x, 4.602, 0.066, 0.338, 0.18);
      }
      // Gilt picture lights and lower incandescent apertures.
      const lampRadius = 5.505;
      put(
        hood,
        brass,
        8,
        s * lampRadius,
        4.018,
        c * lampRadius,
        1.063,
        0.086,
        0.303,
        0,
        a + pi,
      );
      f(milk, 9, 0, 3.991, 0.431, 0.978, 0.036);
      for (const t of [-1, 1]) {
        f(brass, 8, t * 0.604, 1.192, 0.169, 0.075, 0.364);
        f(honey, 8, t * 0.604, 1.276, 0.191, 0.124, 0.117);
      }
      // Verdigris and Carrara dado panels run beneath the gallery.
      for (const u of [-1.478, 0, 1.478]) {
        f(jade, 2, u, 0.61, 0.107, 1.377, 0.538);
        f(ivory, 2, u, 0.61, 0.12, 1.311, 0.472);
        picture(
          "rose",
          s * 5.637 - c * u,
          0.61,
          c * 5.637 + s * u,
          0.268,
          0.268,
          a + pi,
        );
      }
      f(brass, 8, 0, 1.176, 0.168, 1.578, 0.208);
      f(ink, 7, 0, 1.176, 0.189, 1.525, 0.176);
      f(honey, 8, 0, 1.199, 0.209, 1.086, 0.027);
      f(honey, 8, 0, 1.144, 0.207, 0.726, 0.017);
      for (const d of [-1, 1]) {
        const t = d * 1.379;
        // Paired serpentine marble brackets beneath each canvas.
        put(
          hood,
          warm,
          2,
          5.611 * s - c * t,
          1.201,
          5.611 * c + s * t,
          0.288,
          0.256,
          0.224,
          0,
          a + pi,
        );
      }
      // Recessed wall washers above the top moulding.
      f(walnut, 7, 0, 4.036, 0.199, 1.665, 0.091);
      for (const d of [-1, 1]) {
        const t = d * 1.704;
        // Cast fan ornament at the lower corners of the frame.
        put(
          leaf,
          honey,
          8,
          5.519 * s - c * t,
          1.413,
          5.519 * c + s * t,
          0.154,
          0.348,
          0.12,
          0,
          a + pi,
          d * 0.984,
        );
      }
      f(milk, 9, 0, 4.002, 0.205, 1.622, 0.032);
    } else {
      const r = j === 0 ? 1.804 : 1.704;
      put(
        spandrel,
        stone,
        20,
        s * 5.785,
        2.963,
        c * 5.785,
        r,
        1.71,
        1,
        0,
        pi + a,
      );
      put(
        archRim,
        ivory,
        2,
        s * 5.669,
        2.963,
        c * 5.669,
        r,
        1.71,
        1,
        0,
        pi + a,
      );
      f(honey, 8, 0, 4.781, 0.136, 0.231, 0.349, 0.174);
      // Stone acanthus carried across the two triangular spandrels.
      for (const d of [-1, 1]) {
        const q = d * 1.571;
        picture(
          "rose",
          s * 5.72 - c * q,
          4.553,
          c * 5.72 + s * q,
          0.448,
          0.448,
          a + pi,
        );
      }
      // Tapered radial joints separate the arch stones beneath the keystone.
      for (let k = -3; k <= 3; k++) {
        if (!k) continue;
        const pitch = k * 0.389;
        const t = Math.sin(pitch) * r * 1.063;
        panel(
          shadow,
          20,
          s * 5.649 + c * t,
          2.963 + 1.82 * Math.cos(pitch),
          c * 5.649 - s * t,
          0.028,
          0.208,
          0,
          a + pi,
          pitch,
        );
      }
      picture("rose", s * 5.541, 4.768, c * 5.541, 0.173, 0.173, pi + a);
      for (const d of [-1, 1]) {
        f(ivory, 2, (r + 0.1) * d, 1.485, 0.095, 0.222, 2.95, 0.321);
        f(warm, 20, (r + 0.1) * d, 2.968, 0.123, 0.363, 0.128, 0.39);
      }
      if (j === 4) {
        put(archCap, glass, 17, s * 5.823, 2.96, c * 5.823, 1.769, 1.79, 1);
        f(walnut, 18, 0, 1.485, -0.144, 3.68, 3.005, 0.485);
        f(ink, 8, 0, 1.495, 0.121, 0.049, 2.98);
        f(honey, 8, 0, 2.946, 0.156, 3.686, 0.083, 0.117);
        for (let l = -3; l <= 3; l++) {
          const a = (l * pi) / 8;
          panel(
            brass,
            8,
            0.85 * Math.sin(a),
            2.97 + 0.85 * Math.cos(a),
            -5.694,
            0.043,
            1.696,
            0,
            0,
            -a,
          );
        }
        // A radial fanlight picked out in bronze, with the eagle set into
        // a circular boss. The reveals step forward from the muntins.
        put(archRim, brass, 8, 0, 2.966, -5.68, 0.904, 0.903, 1);
        put(archCap, walnut, 7, 0, 2.967, -5.664, 0.649, 0.636, 1);
        picture("eagle", 0, 3.246, -5.624, 0.539, 0.513);
        for (const d of [-1, 1]) {
          // Hand-worn grip with octagonal backplate at each end.
          for (const y of [0.853, 1.496]) {
            put(octagon, brass, 8, d * 0.114, y, -5.54, 0.146, 0.184, 1);
            f(honey, 8, d * 0.114, y, 0.255, 0.084, 0.066);
          }
          f(gold, 8, d * 0.114, 1.179, 0.19, 0.071, 0.61, 0.132);
          for (const y of [0.751, 2.146]) {
            f(brass, 8, d * 0.915, y, 0.118, 1.397, 1.147);
            f(elm, 18, d * 0.915, y, 0.126, 1.318, 1.074);
            f(honey, 8, d * 0.915, y, 0.139, 1.128, 0.897);
            f(walnut, 18, d * 0.915, y, 0.153, 1.091, 0.856);
            picture("rose", d * 0.915, y, -5.606, 0.402, 0.402);
          }
        }
      }
    }
    if (j % 2 === 1) {
      f(stone, 20, 0, 0.499, 0.085, 4.821, 0.969);
      f(jade, 2, 0, 0.121, 0.151, 4.836, 0.154);
      f(ivory, 2, 0, 1.033, 0.088, 4.843, 0.124, 0.19);
    }
    f(warm, 20, 0, 5.203, 0.041, 4.82, 0.177, 0.423);
    f(ivory, 20, 0, 5.38, 0.083, 4.854, 0.125, 0.556);
    // Gilt bosses over a recessed, blue-grey grisaille band.
    f(0xa39984, 5, 0, 5.947, 0.023, 4.761, 0.825);
    f(honey, 8, 0, 5.573, 0.053, 4.754, 0.045);
    f(0xffecce, 20, 0, 6.311, 0.053, 4.749, 0.06);
    picture("rose", 5.71 * s, 5.947, 5.71 * c, 0.681, 0.681, pi + a);
    f(gold, 8, 0, 6.473, 0.193, 4.783, 0.092);
    f(0xe9e1d2, 20, 0, 7.201, 0.031, 4.867, 1.454);
    picture("frieze", 5.72 * s, 7.195, 5.72 * c, 4.71, 1.068, pi + a);
    f(shadow, 20, 0, 7.837, 0.134, 4.83, 0.137);
    for (let i = -3; i <= 3; i++) {
      const axle = 0.637 * i;
      f(ivory, 20, axle, 5.092, 0.205, 0.223, 0.113);
    }
    // Brass visitor gallery below the upper rotunda drum.
    f(jade, 20, 0, 8.009, 0.199, 4.773, 0.038);
    for (let k = -2; k <= 2; k++)
      f(k % 2 ? brass : jade, 8, 0.91 * k, 7.934, 0.191, 0.082, 0.181);
    for (const d of [-1, 1]) {
      const t = d * 1.321;
      picture(
        "rose",
        s * 5.702 - c * t,
        5.953,
        c * 5.702 + s * t,
        0.499,
        0.499,
        pi + a,
      );
    }
    const u = Math.sin(a + pi / 8),
      v = Math.cos(a + pi / 8);
    const corner = pi + a + pi / 8;
    put(
      scape,
      ivory,
      2,
      5.986 * u,
      2.679,
      5.986 * v,
      0.207,
      4.95,
      0.207,
      0,
      corner,
    );
    put(
      neck,
      stone,
      20,
      5.986 * u,
      4.924,
      5.986 * v,
      0.293,
      0.251,
      0.293,
      0,
      corner,
    );
    put(
      neck,
      shadow,
      20,
      5.986 * u,
      0.29,
      5.986 * v,
      0.267,
      0.421,
      0.267,
      0,
      corner,
    );
  }

  // Inner cast-iron shell: inward-facing profile, clerestory lanterns and
  // recessed gilt coffers opening onto a circular ceiling fresco.
  const vault = [
    [2.025, 17.79],
    [2.61, 17.47],
    [3.18, 16.99],
    [3.66, 16.41],
    [4.026, 15.665],
    [4.23, 14.814],
    [4.299, 13.967],
  ];
  put(
    lathe(24, [
      ...vault,

      [4.074, 13.348],
      [4.384, 13.23],
      [4.366, 9.51],
      [4.11, 9.21],
      [4.857, 8.963],
      [5.188, 8.43],
      [5.742, 8.313],
      [5.742, 7.693],
    ]),
    warm,
    20,
    0,
    0,
    0,
  );
  picture("apotheosis", 0, 17.812, 0, 4.141, 4.141, 0, half);
  for (const [r, y, h] of [
    [4.307, 9.654, 0.078],
    [4.32, 12.64, 0.169],
    [5.657, 8.147, 0.089],
    [4.243, 13.88, 0.13],
    [2.054, 17.763, 0.092],
  ])
    put(
      lathe(24, [
        // Trim high in the lantern exposes just the lower bevel to the floor.
        [r - 0.046, y],
        [r + 0.025, y - h],
      ]),
      h > 0.1 ? ivory : gold,
      h > 0.1 ? 20 : 8,
      0,
      0,
      0,
    );
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) * turn) / 24,
      s = Math.sin(a),
      c = Math.cos(a);
    const f = face(0, 0, pi + a);
    // Cast-iron coffers follow the curved shelf under the clerestory.
    // Their opening angles face the floor, rather than the opposite bay.
    picture("rose", s * 4.61, 9.014, c * 4.61, 0.729, 0.583, a + pi, 1.326);
    f(shadow, 20, 0, 10.939, -4.336, 0.778, 2.355);
    f(ivory, 17, 0, 10.97, -4.305, 0.674, 2.259);
    put(
      clerestory,
      ivory,
      17,
      4.299 * s,
      12.091,
      4.299 * c,
      0.326,
      0.318,
      1,
      0,
      a + pi,
    );
    f(0xa38b63, 20, 0, 11.021, -4.291, 0.041, 2.325);
    f(0xa38b63, 20, 0, 11.21, -4.281, 0.683, 0.056);
    f(gold, 8, 0.504, 10.974, -4.207, 0.045, 2.478);
    f(ivory, 20, 0.504, 11.024, -4.225, 0.203, 2.66);
    f(ivory, 20, 0.504, 12.292, -4.198, 0.326, 0.178);
    f(0x416264, 2, 0, 12.986, -4.18, 0.847, 0.423);
    picture("rose", s * 4.165, 12.982, c * 4.165, 0.288, 0.288, a + pi);
    for (let j = 1; j < vault.length; j++) {
      const [r, y] = vault[j],
        [r0, y0] = vault[j - 1];
      const rho = 0.499 * (r + r0) - 0.057,
        alt = (y + y0) / 2;
      const pitch = Math.atan2(r - r0, y0 - y);
      const w = rho * 0.233,
        h = Math.hypot(r - r0, y0 - y) * 0.828;
      // Repoussé medallions follow the true pitch of each iron vault course.
      picture(
        "rose",
        s * (rho - 0.018),
        alt - 0.018,
        c * (rho - 0.018),
        w - 0.027,
        h - 0.015,
        a + pi,
        pitch,
      );
    }
  }

  // Pleated silk returns and bowed valances. The hem narrows into
  // the tie band before opening into a wider skirt.
  function curtain(sign) {
    const g = new T.PlaneGeometry(1, 1, 4, 2),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        v = p.getY(i);
      p.setXYZ(
        i,
        u * (v === 0 ? 0.47 : 1) + (v === 0 ? 0.19 : 0) * sign,
        v === 0 ? -0.204 : v,
        ((i % 5) % 2 ? 0.079 : -0.063) * (v === 0 ? 0.45 : 1),
      );
    }
    g.computeVertexNormals();
    return g;
  }
  const silk = [curtain(-1), curtain(1)];
  // Work gathered cloth into scallops. Both the face and the stitched
  // edge share the same curve, leaving the light below the transom clear.
  function swag(hem) {
    const g = new T.PlaneGeometry(1, 1, 3, 1),
      p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j),
        gather = 1 - 4 * x * x;
      const lip = -0.116 - 0.308 * gather;
      const top = p.getY(j) > 0;
      p.setXYZ(
        j,
        x,
        top ? (hem ? lip : 0) : lip - (hem ? 0.052 : 0),
        (Math.abs(x) > 0.26 ? 0.025 : -0.034) +
          (top && !hem ? 0 : 0.06 * gather),
      );
    }
    g.computeVertexNormals();
    return g;
  }
  // A cut-back hem lets sunlight past the gathered edge of the silk.
  // The selvage and the tie wrap follow the same folds.
  function drop(hand) {
    const g = new T.PlaneGeometry(1, 1, 1, 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        middle = p.getY(i) === 0;
      p.setXYZ(
        i,
        middle ? x * 0.61 + hand * 0.173 : x,
        middle ? -0.191 : p.getY(i),
        middle ? 0.074 : 0.111 + 0.055 * x * hand,
      );
    }
    g.computeVertexNormals();
    return g;
  }
  const drops = [drop(-1), drop(1)];
  const valance = swag(false),
    braid = swag(true);
  // Hand-cut crystal pendants terminate in a single downward point.
  const facet = new T.ConeGeometry(1, 1, 4, 1, true).rotateX(pi);
  // Shared wing joinery and bowed chandeliers. All panes, fillets and
  // suspension rods are stamped into the same visibility batch.
  for (const s of [-1, 1]) {
    const x = 14 * s;
    panel(ivory, 5, x, 7.185, 1, 9.37, 13.854, half);
    for (const t of [-1, 1]) {
      put(
        capMould,
        warm,
        20,
        x + t * 4.403,
        6.956,
        1,
        13.876,
        0.495,
        0.377,
        0,
        -t * half,
      );
      put(
        capMould,
        gold,
        8,
        x + t * 4.296,
        6.742,
        1,
        13.882,
        0.065,
        0.237,
        0,
        -t * half,
      );
      const z = t === 1 ? 7.89 : -5.89;
      put(
        capMould,
        warm,
        20,
        x,
        6.956,
        z - 0.23 * t,
        9.333,
        0.505,
        0.466,
        0,
        t < 0 ? 0 : pi,
      );
      put(
        capMould,
        gold,
        8,
        x,
        6.746,
        z - 0.28 * t,
        9.336,
        0.067,
        0.346,
        0,
        t < 0 ? 0 : pi,
      );
      // Galleries and entry passage.
      const y = t > 0 ? 4.81 : 3.804;
      const u = x - s * 4.655;
      const f = face(u, 1.7 * t, s * half);
      const side = t * s;
      f(
        s === 1 ? walnut : stone,
        s === 1 ? 18 : 2,
        -side * (y - 1.7),
        0.643,
        0.03,
        2 * y - 3.4,
        1.215,
      );
      f(gold, 8, -side * (y - 1.7), 1.265, 0.062, 2 * y - 3.4, 0.052);
      const tone = s > 0 ? navy : wine;
      const axis = -side * (y - 1.7);
      f(ivory, 20, axis, 5.77, 0.077, 2 * y - 3.4, 0.306, 0.211);
      f(gold, 8, axis, 5.576, 0.078, 2 * y - 3.4, 0.036);
      for (const sign of [-1, 1]) {
        const point = axis + sign * (y - 2.113);
        f(stone, 2, point, 3.462, 0.067, 0.337, 6.536, 0.219);
        f(honey, 8, point, 5.373, 0.123, 0.487, 0.133, 0.219);
        const dz = axis + sign * 0.49;
        put(
          silk[sign > 0 ? 1 : 0],
          tone,
          14,
          u + 0.101 * s,
          3.414,
          1.7 * t - dz * s,
          0.841,
          3.468,
          1,
          0,
          s * half,
        );
        f(honey, 8, dz + sign * 0.143, 2.72, 0.147, 0.446, 0.114);
      }
      f(gold, 8, axis, 5.221, 0.067, 1.943, 0.066);
      f(tone, 14, axis, 3.446, 0.029, 1.55, 3.554);
      f(honey, 8, axis, 1.823, 0.066, 1.767, 0.068);
      f(honey, 8, axis, 3.541, 0.061, 0.459, 0.458);
      put(glint, milk, 9, u + s * 0.269, 3.531, t * y, 0.109, 0.214, 0.109);
      const l = face(7.387 * s, 1.691 * t, t > 0 ? pi : 0);
      l(elm, 18, 0, 0.616, 0.011, 3.229, 1.161);
      l(gold, 8, 0, 1.206, 0.036, 3.242, 0.047);
      l(warm, 5, 0, 2.854, 0.015, 3.229, 2.993);
      for (const d of [-1, 1])
        l(stone, 20, 1.268 * d, 2.423, 0.067, 0.231, 4.811, 0.176);
    }
    panel(warm, 5, s * 7.421, 4.99, 0, 3.554, 3.5, half);
    put(limbRod, brass, 8, s * 7.457, 4.714, 0, 0.044, 0.689, 0.044);
    picture("eagle", s * 7.46, 2.956, -1.603, 1.47, 1.47);
    picture("eagle", s * 7.46, 2.956, 1.603, 1.47, 1.47, pi);
    put(glint, milk, 9, s * 7.457, 4.301, 0, 0.233, 0.304, 0.233);
    const side = face(s * 18.578, 1, -s * half);
    side(
      s === 1 ? walnut : ivory,
      s === 1 ? 18 : 2,
      0,
      0.703,
      0.02,
      13.818,
      1.332,
    );
    side(brass, 8, 0, 1.39, 0.051, 13.833, 0.069, 0.091);
    side(warm, 20, 0, 5.712, 0.119, 13.821, 0.241, 0.262);
    for (let i = -3; i <= 3; i++) {
      const offset = i * 1.914;
      side(ink, 20, offset, 3.586, 0.017, 1.226, 3.821);
      side(ivory, 17, offset, 3.612, 0.053, 1.034, 3.578);
      side(warm, 20, offset, 3.641, 0.068, 0.065, 3.553);
      for (const y of [2.799, 3.72, 4.54])
        side(stone, 20, offset, y, 0.073, 1.041, 0.063);
      for (const d of [-1, 1]) {
        const u = offset + d * 0.705;
        const xp = s * 18.578;
        put(
          drops[d > 0 ? 1 : 0],
          s === 1 ? navy : wine,
          14,
          xp - s * 0.077,
          3.569,
          1 + s * u,
          0.432,
          4.003,
          1,
          0,
          -s * half,
        );
        side(honey, 8, u + 0.072 * d, 2.811, 0.18, 0.288, 0.103);
      }
      side(honey, 8, offset, 5.563, 0.243, 1.855, 0.072);
      const z = 1 + s * offset;
      put(
        valance,
        s === 1 ? 0x263d61 : 0x951730,
        14,
        s * 18.421,
        5.559,
        z,
        1.812,
        1,
        1,
        0,
        -s * half,
      );
      put(braid, honey, 8, s * 18.421, 5.559, z, 1.812, 1, 1, 0, -s * half);
    }
    // The walnut benches face a richly veined wall dado. Pair the
    // interior gold valance braid with a stippled highlight below.
    side(gold, 8, 0, 5.761, 0.253, 13.811, 0.043);
    for (let j = -3; j <= 3; j++) {
      const u = 1.914 * j;
      side(s === 1 ? elm : jade, s === 1 ? 18 : 2, u, 0.766, 0.045, 1.65, 0.79);
      side(
        s === 1 ? walnut : ivory,
        s === 1 ? 18 : 2,
        u,
        0.766,
        0.054,
        1.58,
        0.717,
      );
    }
    // A recessed gilt sunburst at the centre of the ceiling.
    picture("rose", x, 7.169, 1, 2.231, 2.231, 0, half);
    // Radial coffers and the brass chain mount pick up the skylight.
    for (const sign of [-1, 1]) {
      panel(honey, 8, x + sign * 1.324, 7.165, 1, 0.047, 13.611, half);
      for (const dz of [-3.9, 3.9])
        panel(warm, 20, x + sign * 2.821, 7.115, 1 + dz, 2.912, 0.15, half);
    }
    put(limbRod, brass, 8, x, 6.584, 1, 0.035, 1.26, 0.035);
    put(glint, honey, 8, x, 5.441, 1, 0.239, 0.622, 0.239);
    put(ring(0.756, 0.897, 12), gold, 8, x, 5.171, 1, 1, 1, 1, pi);
    put(round12, brass, 8, x, 5.217, 1, 0.897, 0.102, 0.897);
    for (let k = 0; k < 8; k++) {
      const a = (k * turn) / 8,
        u = Math.sin(a),
        v = Math.cos(a);
      put(
        glint,
        honey,
        8,
        x + 0.426 * u,
        5.358,
        1 + 0.426 * v,
        0.061,
        0.509,
        0.061,
        -1.12,
        a,
        0,
      );
      put(
        glint,
        milk,
        9,
        x + 0.817 * u,
        5.355,
        1 + 0.817 * v,
        0.091,
        0.222,
        0.091,
      );
      put(
        facet,
        honey,
        8,
        x + 0.805 * u,
        5.047,
        1 + 0.805 * v,
        0.072,
        0.248,
        0.072,
      );
    }
    put(glint, milk, 9, x, 4.951, 1, 0.143, 0.237, 0.143);
  }

  // The chamber: a curved fan of benches, inset blue carpet, public
  // gallery, clerk's station and a marble-backed rostrum.
  floor(brass, 8, 14, 0.052, 1.47, 8.448, 11.737);
  floor(navy, 6, 14, 0.056, 1.47, 8.354, 11.647);
  // Paired brass bindings and small patinated rosettes inset in the
  // central runner leave the original clear aisle and desks untouched.
  for (const d of [-1, 1]) {
    floor(honey, 8, 14 + d * 0.583, 0.061, 3.761, 0.034, 6.81);
    floor(gold, 8, 14 + d * 4.062, 0.061, 1.47, 0.051, 11.641);
    floor(honey, 8, 14, 0.061, 1.47 + d * 5.679, 8.14, 0.042);
  }
  for (let j = 0; j < 5; j++)
    picture("rose", 14, 0.067, 1.086 + j * 1.283, 0.343, 0.343, 0, -half);
  const senate = face(14, -5.876);
  senate(walnut, 18, 0, 1.128, 0.006, 9.246, 2.167);
  senate(elm, 18, 0, 3.794, 0.03, 3.46, 5.528);
  senate(ink, 20, 0, 4.421, 0.048, 2.891, 4.042);
  senate(stone, 2, 0, 4.451, 0.069, 2.689, 3.819);
  senate(honey, 8, 0, 5.876, 0.146, 1.977, 0.074, 0.144);
  picture("flag", 14, 4.69, -5.698, 1.465, 2.136);
  senate(walnut, 18, 0, 6.231, 0.172, 3.061, 0.463, 0.132);
  senate(honey, 8, 0, 6.233, 0.253, 2.959, 0.368);
  picture("motto", 14, 6.232, -5.604, 2.917, 0.321);
  for (const d of [-1, 1]) {
    const x = d * 3.027;
    put(
      silk[d > 0 ? 1 : 0],
      navy,
      14,
      14 + d * 2.383,
      4.178,
      -5.625,
      0.434,
      4.023,
      1,
    );
    senate(honey, 8, x, 5.399, 0.207, 1.42, 0.095);
    senate(brass, 8, x, 2.491, 0.164, 1.494, 0.109);
    // A fillet of carved gold surrounds each marble fasces tablet.
    senate(brass, 8, x, 3.917, 0.087, 1.391, 2.948);
    picture("rose", 14 + x, 5.743, -5.729, 0.44, 0.44);
    for (const side of [-1, 1]) {
      senate(honey, 8, x + side * 0.589, 3.919, 0.105, 0.044, 2.671);
      put(
        leaf,
        gold,
        8,
        14 + x + side * 0.081,
        2.724,
        -5.668,
        0.213,
        0.431,
        0.237,
        0,
        0,
        -0.631 * side,
      );
    }
    // Fasces with the gold double axe interrupting the central rods.
    put(
      triangle,
      honey,
      8,
      14 + x - 0.228 * d,
      4.948,
      -5.576,
      0.692,
      0.241,
      1,
      0,
      0,
      d * 0.527,
    );
  }
  for (const d of [-1, 1]) {
    senate(navy, 14, d * 3.082, 4.147, 0.05, 2.659, 4.367);
    for (const t of [1.851, 3.974]) {
      put(round8, 0x655440, 2, 14 + d * t, 3.471, -5.471, 0.238, 6.34, 0.238);
      for (const y of [0.59, 6.38])
        senate(gold, 8, d * t, y, 0.393, 0.593, 0.299, 0.639);
    }
    senate(stone, 2, 3.021 * d, 3.919, 0.098, 1.28, 2.817);
    senate(gold, 8, 3.021 * d, 4.115, 0.122, 0.4, 2.008);
    for (let i = -2; i < 3; i++)
      senate(brass, 8, 3.021 * d + i * 0.088, 4.125, 0.136, 0.039, 1.974);
    for (const y of [3.397, 4.14, 4.84])
      senate(honey, 8, 3.021 * d, y, 0.156, 0.536, 0.089);
    put(deskBody, gold, 8, 14 + d * 1.632, 1.985, -5.021, 0.029, 3.816, 0.029);
    put(glint, honey, 8, 14 + d * 1.632, 3.922, -5.021, 0.091, 0.173, 0.091);
    put(
      silk[d > 0 ? 1 : 0],
      d === 1 ? navy : wine,
      14,
      14 + d * 1.853,
      2.634,
      -5.036,
      0.429,
      2.332,
      1,
    );
    panel(honey, 8, 14 + d * 1.919, 2.164, -4.966, 0.277, 0.077);
  }
  function desk(x, y, z, w, h, d, a = 0) {
    put(deskBody, walnut, 18, x, y + h / 2, z, w, h, d, 0, a);
    put(seatBack, elm, 7, x, y + h, z, w + 0.098, 0.109, d + 0.094, 0, a);
    face(x, z, a)(gold, 8, 0, y + h - 0.091, d / 2 + 0.006, w - 0.048, 0.037);
  }
  desk(14, 0.05, -4.249, 4.941, 1.775, 1.095);
  desk(14, 0.05, -3.159, 6.557, 1.031, 0.921);
  desk(14, 1.827, -4.24, 1.527, 0.564, 0.782);
  hit(14, -4.291, 6.61, 3.192, 2.412);
  put(caseCap, navy, 22, 14, 2.517, -5.115, 0.832, 1.459, 0.152);
  put(octagon, brass, 8, 14, 2.859, -5.021, 0.786, 0.759, 1);
  put(octagon, navy, 22, 14, 2.859, -5.013, 0.749, 0.723, 1);
  picture("rose", 14, 3.051, -4.997, 0.214, 0.214);
  picture("eagle", 14, 2.128, -3.835, 0.469, 0.469);
  for (const d of [-1, 1]) {
    put(caseCap, walnut, 7, 14 + d * 0.456, 2.569, -5.121, 0.094, 1.504, 0.243);
    put(glint, honey, 8, 14 + d * 0.456, 3.374, -5.121, 0.087, 0.117, 0.087);
    put(
      limbRod,
      ink,
      20,
      14 + d * 0.203,
      2.591,
      -4.207,
      0.011,
      0.322,
      0.011,
      -0.365,
    );
    put(glint, ink, 20, 14 + d * 0.203, 2.751, -4.268, 0.034, 0.038, 0.078);
    // Clerk stations, green-glass reading lamps and the bill register.
    const lamp = 14 + d * 2.529;
    put(tube(6, 0.59), gold, 8, lamp, 1.178, -3.334, 0.088, 0.059, 0.088);
    put(limbRod, brass, 8, lamp, 1.317, -3.334, 0.016, 0.246, 0.016);
    put(caseCap, 0x135346, 3, lamp, 1.427, -3.334, 0.34, 0.113, 0.172);
    put(cornice, milk, 9, lamp, 1.361, -3.334, 0.278, 0.035, 0.154);
    const folio = 14 + d * 1.338;
    put(
      caseCap,
      d === 1 ? 0x364259 : 0x733b25,
      7,
      folio,
      1.173,
      -3.091,
      0.46,
      0.07,
      0.496,
    );
    panel(ivory, 0, folio, 1.211, -3.091, 0.424, 0.465, -half);
    picture("eagle", folio, 1.214, -3.079, 0.144, 0.144, 0, -half);
    put(caseCap, navy, 19, 14 + d * 1.687, 1.986, -4.603, 0.486, 0.273, 0.118);
    panel(milk, 9, 14 + d * 1.687, 1.99, -4.541, 0.415, 0.214);
    for (let i = 0; i < 3; i++) {
      const x = 14 + d * (0.547 + i * 1.012);
      panel(gold, 8, x, 0.572, -2.686, 0.872, 0.727);
      panel(elm, 18, x, 0.572, -2.68, 0.819, 0.682);
      put(octagon, walnut, 18, x, 0.564, -2.667, 0.721, 0.577, 1);
      picture("rose", x, 0.565, -2.656, 0.221, 0.221);
      panel(ink, 20, x, 0.936, -2.665, 0.547, 0.107);
      panel(honey, 8, x, 0.936, -2.657, 0.429, 0.022);
      if (i !== 1)
        panel(ivory, 0, x, 1.15, -3.071, 0.292, 0.425, -half, 0.117 * i);
    }
  }
  // Gilt-edged silk bunting and raised marble courses across the rostrum.
  for (const hand of [-1, 1]) {
    const x = 14 + hand * 0.832;
    put(valance, navy, 14, x, 6.075, -5.562, 1.638, 0.632, 1);
    put(braid, honey, 8, x, 6.075, -5.562, 1.638, 0.632, 1);
    panel(honey, 8, 14 + hand * 1.318, 4.38, -5.762, 0.056, 3.294);
    panel(brass, 8, 14 + hand * 3.107, 1.397, -5.802, 1.278, 0.582);
    panel(walnut, 18, 14 + hand * 3.107, 1.397, -5.789, 1.176, 0.493);
  }
  // Stepped walnut backing and polished gavel on the speaker's desk.
  for (const d of [-1, 1]) {
    // A row of raised walnut tablets continues around the presiding desk.
    panel(gold, 8, 14 + d * 1.858, 1.494, -3.689, 0.967, 0.514);
    panel(elm, 18, 14 + d * 1.858, 1.494, -3.684, 0.917, 0.462);
    panel(honey, 8, 14 + d * 0.542, 2.117, -3.837, 0.341, 0.407);
    panel(elm, 18, 14 + d * 0.542, 2.117, -3.83, 0.318, 0.371);
    panel(honey, 8, 14 + d * 0.697, 1.494, -3.689, 1.226, 0.513);
    panel(walnut, 18, 14 + d * 0.697, 1.494, -3.684, 1.167, 0.456);
    picture("rose", 14 + d * 0.697, 1.495, -3.678, 0.229, 0.229);
  }
  put(caseCap, walnut, 7, 14.41, 2.471, -4.073, 0.249, 0.052, 0.195);
  put(limbRod, elm, 7, 14.329, 2.555, -4.091, 0.026, 0.337, 0.024, 0, 0, half);
  put(round8, walnut, 7, 14.427, 2.554, -4.091, 0.061, 0.151, 0.061, half);
  put(capMould, walnut, 18, 14, 4.691, 7.405, 9.335, 1.397, 0.993, 0, pi);
  floor(elm, 7, 14, 5.39, 7.405, 9.335, 0.99);
  put(capMould, gold, 8, 14, 4.182, 6.876, 9.335, 0.116, 0.122, 0, pi);
  put(capMould, elm, 7, 14, 5.433, 6.876, 9.335, 0.122, 0.143, 0, pi);
  for (let i = -4; i <= 4; i++) {
    panel(ink, 20, 14 + i, 5.98, 7.848, 0.887, 0.992, 0, pi);
    panel(honey, 8, 14 + i, 6.076, 7.838, 0.551, 0.513, 0, pi);
    picture("rose", 14 + i, 6.076, 7.827, 0.505, 0.462, pi);
  }
  for (const i of [-3, -2, -1, 0, 1, 2, 3]) {
    panel(brass, 8, 14 + i, 4.812, 6.879, 0.849, 0.818, 0, pi);
    panel(navy, 14, 14 + i, 4.812, 6.87, 0.809, 0.773, 0, pi);
    picture("rose", 14 + i, 4.824, 6.86, 0.464, 0.464, pi);
  }
  for (const d of [-1, 1]) {
    put(tapered, stone, 2, 14 + d * 3.291, 2.051, 7.324, 0.207, 4.043, 0.207);
    hit(14 + d * 3.291, 7.324, 0.419, 0.419, 4.001);
    for (let j = 0; j < 3; j++) {
      const x = 14 + d * (j === 0 ? 1.55 : 1.937);
      const z = 1.727 + j * 1.713;
      const a = -d * 0.167,
        w = j === 0 ? 1.624 : 2.312;
      desk(x, 0.061, z, w, 0.89, 0.599, a);
      hit(x, z + 0.34, w, 1.365, 1.331);
      for (const t of [-1, 1]) {
        const p = x + t * w * 0.236,
          q = z + t * d * w * 0.042;
        put(caseCap, elm, 7, p, 0.502, q + 0.751, 0.576, 0.094, 0.556, 0, a);
        put(
          seatBack,
          navy,
          22,
          p,
          0.91,
          q + 0.945,
          0.632,
          0.792,
          0.157,
          0.093,
          a,
        );
        // A bound blue or oxblood folio wraps around each voting slip.
        panel(
          t > 0 ? wine : navy,
          22,
          p,
          1.008,
          q,
          0.327,
          0.397,
          -half,
          0.23 * t,
        );
        panel(stone, 20, p, 1.01, q, 0.255, 0.338, -half, 0.23 * t);
        // Bolted foot and centre spindle prevent the upholstered seats
        // floating above the carpet. The paper and brass pencil lie flush.
        put(socket, brass, 8, p, 0.257, q + 0.751, 0.183, 0.418, 0.183, 0, a);
        panel(
          gold,
          8,
          p + 0.071 * Math.sin(a),
          0.722,
          q + 0.945 + 0.071 * Math.cos(a),
          0.521,
          0.055,
          0.093,
          a,
        );
        // Brass badges and hand-rail inlays turn with each tilted seat.
        picture(
          "rose",
          p + 0.1 * Math.sin(a),
          1.102,
          q + 0.945 + 0.1 * Math.cos(a),
          0.171,
          0.171,
          a,
          0.093,
        );
        picture("eagle", p, 1.013, q - 0.065, 0.105, 0.105, 0.23 * t, -half);
        panel(brass, 8, p + 0.219, 1.009, q, 0.015, 0.269, -half, 0.34 * t);
      }
    }
  }

  // Statuary Hall: a red velvet colonnade with pedestal sculptures.
  const gallery = face(-14, -5.87);
  gallery(wine, 14, 0, 3.437, 0.031, 9.276, 6.78);
  gallery(gold, 8, 0, 5.979, 0.137, 9.243, 0.097, 0.211);
  gallery(elm, 18, 0, 3.521, 0.109, 2.885, 1.849);
  gallery(honey, 8, 0, 3.521, 0.137, 2.704, 1.605);
  picture("flag", -14, 3.52, -5.693, 2.52, 1.437);
  for (const d of [-1, 1]) {
    put(
      silk[d > 0 ? 1 : 0],
      0xae2835,
      14,
      -14 + d * 2.89,
      3.457,
      -5.594,
      1.553,
      5.216,
      1,
    );
    gallery(honey, 8, d * 3.162, 2.393, 0.324, 0.805, 0.122);
    gallery(gold, 8, d * 3.162, 2.383, 0.34, 0.797, 0.049);
  }
  // The lunette opens from a gilded eagle between breccia columns.
  put(archCap, 0x49231e, 18, -14, 4.561, -5.555, 3.607, 2.128, 1);
  put(archRim, warm, 2, -14, 4.561, -5.543, 3.432, 1.904, 1);
  put(archRim, gold, 8, -14, 4.561, -5.517, 3.318, 1.842, 1);
  put(archRim, stone, 20, -14, 4.561, -5.511, 3.118, 1.749, 1);
  put(archCap, wine, 14, -14, 4.561, -5.486, 1.116, 1.384, 1);
  for (const d of [-1, 1]) {
    for (let i = 1; i < 4; i++) {
      const angle = i * 0.347;
      picture(
        "rose",
        -14 + 2.81 * d * Math.sin(angle),
        4.553 + 1.441 * Math.cos(angle),
        -5.469,
        0.315,
        0.304,
      );
    }
    put(
      leaf,
      honey,
      8,
      -14 + 0.89 * d,
      4.687,
      -5.452,
      0.214,
      0.935,
      0.228,
      0,
      0,
      -0.96 * d,
    );
    put(
      leaf,
      brass,
      8,
      -14 + 1.126 * d,
      4.654,
      -5.447,
      0.218,
      0.783,
      0.146,
      0,
      0,
      -1.345 * d,
    );
  }
  put(cornice, honey, 8, -14, 4.537, -5.488, 7.594, 0.085, 0.257);
  picture("eagle", -14, 5.167, -5.433, 1.107, 1.107);
  // Draped marble dado with a red-veined sill, below the flag.
  gallery(0x682526, 2, 0, 0.885, 0.189, 9.26, 1.701);
  gallery(stone, 2, 0, 0.892, 0.205, 9.243, 1.445);
  gallery(honey, 8, 0, 1.735, 0.209, 9.231, 0.065);
  gallery(warm, 2, 0, 1.824, 0.252, 9.218, 0.116, 0.202);
  for (let k = -2; k <= 2; k++) {
    gallery(walnut, 18, 1.43 * k, 0.889, 0.247, 1.192, 1.074);
    gallery(jade, 2, 1.43 * k, 0.889, 0.264, 1.135, 1.011);
    picture("rose", -14 + 1.43 * k, 0.889, -5.584, 0.459, 0.459);
  }
  for (const d of [-1, 1]) {
    const xx = -14 + d * 2.87;
    picture("frieze", xx, 4.157, -5.42, 1.243, 0.381);
    gallery(honey, 8, d * 2.87, 3.904, 0.448, 1.311, 0.047);
    gallery(honey, 8, d * 2.87, 4.401, 0.448, 1.311, 0.047);
    for (const dx of [1.698, 1.776]) {
      floor(honey, 8, -14 + d * dx, 0.063, 1, dx > 1.7 ? 0.048 : 0.019, 11.124);
    }
  }
  frame("surrender", -14, 7.819, pi, 3.31, 4.233, 2.731);
  floor(wine, 6, -14, 0.059, 1, 3.732, 11.126);
  for (const d of [-1, 1]) {
    for (const u of [1.931, 3.859]) {
      const x = -14 + u * d;
      put(tapered, 0xa76048, 2, x, 3.349, -5.263, 0.272, 6.516, 0.272);
      put(seatBack, warm, 20, x, 0.326, -5.263, 0.762, 0.521, 0.771);
      put(seatBack, warm, 20, x, 6.427, -5.263, 0.762, 0.521, 0.771, pi);
      panel(brass, 8, x, 6.337, -4.872, 0.651, 0.054);
      picture("rose", x, 6.465, -4.861, 0.223, 0.223);
      hit(x, -5.263, 0.76, 0.76);
    }
    const seat = -14 + d * 2.887;
    put(deskBody, elm, 7, seat, 0.469, 2, 0.736, 0.164, 2.483);
    put(seatBack, 0x572b22, 22, seat, 0.569, 2, 0.748, 0.074, 2.497);
    for (const t of [-1, 0, 1]) {
      floor(walnut, 22, seat, 0.611, 2 + t * 0.809, 0.704, 0.776);
      floor(honey, 8, seat, 0.614, 2 + t * 0.809, 0.028, 0.028);
    }
    panel(brass, 8, seat - d * 0.371, 0.471, 2, 2.452, 0.031, 0, -d * half);
    for (const t of [-1, 1])
      put(
        deskBody,
        brass,
        8,
        -14 + d * 2.887,
        0.25,
        2 + t * 0.913,
        0.574,
        0.414,
        0.174,
      );
    hit(-14 + d * 2.887, 2, 0.786, 2.485, 0.681);
  }
  // Chiselled silhouettes, some in bronze coats with scrolls, others in
  // marble drapery. Cull these with the gallery and its furnishings.
  const bust = lathe(7, [
    [0.221, 0],
    [0.296, 0.471],
    [0.316, 0.586],
    [0.113, 0.679],
    [0.103, 0.812],
  ]);
  // The mouth and chin project past the neckline. A narrow contracting
  // ring below the brow leaves the eye sockets in relief.
  const faceForm = lathe(8, [
    [0.075, 0],
    [0.133, 0.065],
    [0.153, 0.132],
    [0.146, 0.174],
    [0.159, 0.202],
    [0.141, 0.271],
  ]);
  const jaw = faceForm.attributes.position;
  for (let i = 0; i < jaw.count; i++) {
    const y = jaw.getY(i),
      z = jaw.getZ(i);
    if (y < 0.123) jaw.setZ(i, z + (0.123 - y) * 0.603);
  }
  faceForm.computeVertexNormals();
  const hair = lathe(6, [
    [0.174, -0.054],
    [0.147, 0.055],
    [0, 0.109],
  ]);
  const robe = lathe(7, [
    [0.459, 0],
    [0.329, 0.543],
    [0.253, 1.159],
  ]);
  const limb = tube(5);
  const sleeve = lathe(5, [
    [0.893, -0.515],
    [1, 0.251],
    [0.621, 0.485],
    [0, 0.536],
  ]);
  const wrist = lathe(5, [
    [0.61, -0.49],
    [1, 0.382],
    [0.411, 0.644],
  ]);
  const hairRoll = lathe(6, [
    [0.151, -0.034],
    [0.129, 0.037],
    [0, 0.082],
  ]);
  // The raised forearms break the silhouette. Softly taper fingers
  // toward the scroll or open book, with the thumb curled up over it.
  const palm = lathe(4, [
    [0, -1],
    [1.04, -0.18],
    [0.425, 1],
  ]);
  for (const d of [-1, 1]) {
    for (const z of [-3.392, 5.427]) {
      const x = -14 + d * 2.87;
      put(seatBack, stone, 2, x, 0.211, z, 1.284, 0.323, 1.238);
      put(deskBody, jade, 2, x, 0.725, z, 1.018, 0.81, 0.97);
      box(ivory, 2, x, 1.223, z, 1.208, 0.197, 1.149);
      const a = (z > 0 ? pi : 0) + (z > 0 ? 1 : -1) * 0.665 * d;
      const plaque = face(x, z, z > 0 ? pi : 0);
      plaque(gold, 8, 0, 0.799, 0.501, 0.61, 0.32);
      plaque(walnut, 7, 0, 0.799, 0.511, 0.577, 0.282);
      for (const line of [0.715, 0.819, 0.867])
        plaque(honey, 8, 0, line, 0.514, line === 0.715 ? 0.166 : 0.453, 0.023);
      // Polished bronze return lines on the Tennessee marble plinths.
      for (const k of [-1, 1]) {
        plaque(honey, 8, 0.381 * k, 0.724, 0.493, 0.022, 0.763);
        plaque(honey, 8, 0.421 * k, 0.724, 0.493, 0.014, 0.763);
        plaque(gold, 8, 0, 0.725 + k * 0.358, 0.495, 0.811, 0.036);
      }
      hit(x, z, 1.304, 1.262, 3.61);
      const tint = d > 0 === z > 0 ? bronze : ivory;
      const k = tint === bronze ? 8 : 2;

      const s = Math.sin(a),
        c = Math.cos(a);
      function carve(g, u, y, v, w, h, r, ax = 0, ay = 0, az = 0) {
        put(
          g,
          tint,
          k,
          x + c * u + s * v,
          y,
          z - s * u + c * v,
          w,
          h,
          r,
          ax,
          a + ay,
          az,
        );
      }
      const side = z > 0 ? -1 : 1,
        marble = tint === ivory;
      if (marble) {
        carve(robe, 0, 1.304, -0.025, 1, 1, 0.715);
        for (let i = -2; i <= 2; i++) {
          const v = i * 0.502;
          carve(
            glint,
            0.327 * Math.sin(v),
            1.82,
            0.218 * Math.cos(v) - 0.014,
            0.061,
            0.646,
            0.064,
            0.159,
            -v,
            v * 0.173,
          );
        }
        carve(
          glint,
          -side * 0.174,
          2.636,
          0.186,
          0.113,
          0.397,
          0.084,
          0,
          0,
          -side * 0.47,
        );
      } else {
        for (const t of [-1, 1]) {
          carve(
            limb,
            0.141 * t,
            1.849,
            0.046 * t,
            0.118,
            1.027,
            0.121,
            0.089 * t,
            0,
            t * 0.052,
          );
          carve(
            glint,
            0.154 * t,
            1.392,
            0.104 + 0.102 * t,
            0.161,
            0.112,
            0.251,
          );
        }
        carve(robe, 0, 2.033, -0.046, 0.721, 0.294, 0.695);
      }
      carve(bust, 0, 2.297, -0.02, 1, 1.066, 0.689);
      carve(faceForm, 0, 3.101, 0.033, 0.947, 1.069, 1.038, 0, 0.137 * side);
      carve(glint, 0.025 * side, 3.246, 0.19, 0.034, 0.061, 0.049, -0.194);
      carve(glint, 0.023 * side, 3.195, 0.188, 0.042, 0.014, 0.028);
      carve(
        hair,
        0,
        3.348,
        0.015,
        0.992,
        1.077,
        1.074,
        -0.319,
        0,
        side * 0.097,
      );
      if (marble)
        carve(hairRoll, 0, 3.294, -0.127, 0.706, 1.348, 0.699, -0.883);
      for (const r of [-1, 1]) {
        // Shaped brow, ear and folded lapel.
        carve(
          glint,
          0.024 * side + r * 0.065,
          3.295,
          0.179 - r * side * 0.009,
          0.057,
          0.025,
          0.027,
          0,
          r * 0.361,
          r * 0.081,
        );
        carve(
          glint,
          0.023 * side + 0.063 * r,
          3.265,
          0.172 - r * side * 0.009,
          0.031,
          0.012,
          0.024,
          0,
          r * 0.33,
        );
        carve(glint, r * 0.143, 3.248, 0.032, 0.024, 0.043, 0.033);
        carve(
          triangle,
          0.091 * r,
          2.677,
          0.187,
          0.122,
          0.345,
          1,
          0,
          0.13 * r,
          -0.246 * r,
        );
      }
      for (const t of [-1, 1]) {
        const raised = t === side;
        carve(
          sleeve,
          0.281 * t,
          2.697,
          0.034,
          0.118,
          0.474,
          0.133,
          -0.228,
          0,
          0.257 * t,
        );
        carve(
          wrist,
          0.316 * t,
          raised ? 2.603 : 2.415,
          0.231,
          0.089,
          0.402,
          0.089,
          raised ? -2.088 : -1.19,
          0,
          -0.225 * t,
        );
        carve(
          palm,
          0.268 * t,
          raised ? 2.701 : 2.338,
          0.413,
          0.112,
          0.137,
          0.102,
          -1.47,
          0,
          t * 0.142,
        );
        carve(
          glint,
          t * 0.208,
          raised ? 2.733 : 2.393,
          0.417,
          0.043,
          0.068,
          0.073,
          0.452,
        );
      }
      if (!marble)
        carve(
          limb,
          side * 0.257,
          2.658,
          0.42,
          0.067,
          0.476,
          0.069,
          0.063,
          0,
          0.991,
        );
      else {
        // The open codex rests against the upturned palm.
        for (const sign of [-1, 1])
          carve(
            seatBack,
            side * 0.254 + sign * 0.104,
            2.793,
            0.424,
            0.213,
            0.264,
            0.052,
            0.247,
            sign * 0.411,
            -side * 0.104,
          );
      }
    }
  }
  batch("room", "Rotunda, Congress and Statuary Hall");
}
