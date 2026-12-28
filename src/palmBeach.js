// The club's HABS photographs and public beachfront views inform the stone
// arcade, shaded tower gallery, striped canvas, and carved Moorish screens.
// All stamps join the existing static visibility batches and light probes.
import * as T from "three";

const pi = Math.PI,
  half = pi / 2,
  sides = [-1, 1],
  honey = 0xcf8747,
  coral = 0xe3a176,
  coralLight = 0xffdbb6,
  fossil = 0xffedcf,
  cedar = 0x642b1c,
  walnut = 0x411914,
  bronze = 0x925325,
  iron = 0x2a2023,
  jade = 0x174d4d,
  indigo = 0x172e3a,
  blue = 0x307983,
  silk = 0xfff7df,
  gold = 0xffce66,
  garnet = 0x871926,
  medallion = new T.CircleGeometry(1, 12),
  top = new T.CircleGeometry(1, 8, 0, pi),
  arc = new T.RingGeometry(0.83, 1, 10, 1, 0, pi),
  cove = new T.RingGeometry(0.948, 1, 14, 1, 0, pi);

function surface(p, indices) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
// The polished cabochons have a sharp girdle and two smooth crowns.
// Sharing the rim within each crown keeps ten vertices instead of 24
// across more than a thousand pieces of cut glass and bronze hardware.
export const jewel = surface(
  [
    0, 0, 1, 1, 0, 0, 0, 1, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 1, 0, 0, 0, 1, 0,
    -1, 0, 0, 0, -1, 0,
  ],
  [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 5, 7, 6, 5, 8, 7, 5, 9, 8, 5, 6, 9],
);
function spire(p, n) {
  return new T.LatheGeometry(
    p.map(([x, y]) => new T.Vector2(x, y)),
    n,
  );
}
function foil(count, inside) {
  const p = [0, 0, 0.135],
    indices = [];
  for (let i = 0; i < count * 2; i++) {
    const r = i % 2 ? inside : 1,
      a = (i * pi) / count;
    p.push(r * Math.cos(a), r * Math.sin(a), 0);
    indices.push(0, i + 1, ((i + 1) % (2 * count)) + 1);
  }
  return surface(p, indices);
}
const cross = foil(4, 0.48),
  bloom = foil(8, 0.61);
function tile({ stamp, panel }, x, y, z, r, yaw) {
  const dx = Math.sin(yaw) * 0.008,
    dz = Math.cos(yaw) * 0.008;
  panel(bronze, 20, x, y, z, r * 1.61, r * 1.61, 1, 0, yaw, pi / 4);
  panel(jade, 3, x + dx, y, z + dz, r * 1.51, r * 1.51, 1, 0, yaw, pi / 4);
  stamp(bloom, coralLight, 20, x + 2 * dx, y, z + 2 * dz, r, r, r, 0, yaw);
  stamp(
    cross,
    blue,
    3,
    x + 3 * dx,
    y,
    z + 3 * dz,
    r * 0.71,
    r * 0.71,
    r,
    0,
    yaw,
    pi / 4,
  );
  stamp(
    jewel,
    gold,
    8,
    x + 4 * dx,
    y,
    z + 4 * dz,
    r * 0.27,
    r * 0.27,
    r * 0.27,
  );
}

// Each keystone tapers toward its spring. Three exposed sides carry a
// rebated edge and a deep soffit, with the back seated in the spandrel.
function voussoir(inner, outer, angle, depth) {
  const p = [],
    idx = [];
  for (const a of [-angle, angle])
    for (const [r, z] of [
      [inner, 0],
      [inner, depth * 0.72],
      [inner + 0.023, depth],
      [outer - 0.021, depth],
      [outer, depth * 0.66],
      [outer, 0],
    ])
      p.push(r * Math.cos(a), r * Math.sin(a), z);
  for (let i = 0; i < 5; i++) idx.push(i, i + 1, i + 6, i + 6, i + 1, i + 7);
  return surface(p, idx);
}
// The double-edged tiled archivolt fits the spring points of the
// existing arcade. Each cusp shares its end vertex with its neighbour.
function cuspedBand(n, width, setback) {
  const p = [],
    idx = [];
  for (let i = 0; i <= n * 4; i++) {
    const a = (i * pi) / (n * 4),
      t = 1 - ((i % 4) - 2) ** 2 / 4;
    const r = 1 - setback - 0.085 * (1 - Math.sqrt(t));
    for (const d of [r - width, setback ? r : 1])
      p.push(d * Math.cos(a), d * Math.sin(a), 0.026 * (1 - t));
    if (i) {
      const j = 2 * i;
      idx.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
  }
  return surface(p, idx);
}
// A short return on the back keeps the trim visible while emerging
// from the dark arcade. The shadow side slopes into the masonry.
const reveal = cuspedBand(11, 0.08, 0);
const edge = reveal.attributes.position;
for (let j = 0; j < edge.count; j++) edge.setZ(j, j % 2 ? -0.17 : edge.getZ(j));
reveal.setIndex(Array.from(reveal.index.array).reverse());
reveal.computeVertexNormals();
const zellige = cuspedBand(11, 0.061, 0),
  giltEdge = cuspedBand(11, 0.019, 0.061);
export function portals(b) {
  const { box, stamp, panel } = b;
  for (const face of sides) {
    const yaw = face > 0 ? 0 : pi,
      front = face === 1,
      y = front ? 2.55 : 2.57,
      z = front ? 14.729 : -12.221,
      r = front ? 1.572 : 1.541,
      rise = front ? 1 : 0.94,
      stone = voussoir(r, r + 0.244, pi / 30 - 0.002, 0.124);
    for (const x of front ? [-3.3, 0, 3.3] : [-4.43, 4.43]) {
      // Scalloped green faience edged with a slender gilt bead.
      stamp(reveal, bronze, 20, x, y, z + 0.036 * face, r, r * rise, 1, 0, yaw);
      stamp(zellige, jade, 3, x, y, z + 0.036 * face, r, r * rise, 1, 0, yaw);
      stamp(giltEdge, honey, 8, x, y, z + 0.036 * face, r, r * rise, 1, 0, yaw);
      for (let k = 1; k < 11; k++) {
        const a = (k * pi) / 11;
        stamp(
          jewel,
          gold,
          8,
          x + r * 0.913 * Math.cos(a),
          y + r * 0.913 * rise * Math.sin(a),
          z + 0.065 * face,
          0.042,
          0.071,
          0.037,
          0,
          yaw,
          face * (a - half),
        );
      }
      // A recessed dark fillet below each course makes the carving read edge-on.
      stamp(
        cove,
        bronze,
        20,
        x,
        y,
        z,
        r + 0.012,
        (r + 0.012) * rise,
        1,
        0,
        yaw,
      );
      for (let j = 0; j < 15; j++) {
        const a = ((j + 0.5) * pi) / 15;
        stamp(
          stone,
          j === 7 ? honey : j % 2 ? coralLight : fossil,
          20,
          x,
          y,
          z + 0.004 * face,
          1,
          rise,
          j === 7 ? 1.35 : 1,
          0,
          yaw,
          a,
        );
      }
      stamp(
        jewel,
        gold,
        8,
        x,
        y + (r + 0.12) * rise,
        z + 0.181 * face,
        0.082,
        0.107,
        0.05,
      );
      if (front && x !== 0) tile(b, x, 4.561, 14.742, 0.257, 0);
    }
  }
  // Ceramic roundels in the spandrels and a pair of layered carved screens
  // over the stained-glass bays. Keep the central opening and signs clear.
  for (const a of sides) {
    for (const x of [1.65, 4.95]) {
      const u = a * x;
      stamp(medallion, fossil, 20, u, 3.855, 14.743, 0.32, 0.32, 1);
      stamp(medallion, honey, 20, u, 3.855, 14.755, 0.259, 0.259, 1);
      tile(b, u, 3.855, 14.77, 0.204, 0);
      stamp(arc, bronze, 8, u, 3.856, 14.762, 0.36, 0.36, 1);
    }
    stamp(top, jade, 3, a * 3.3, 4.132, 12.301, 0.97, 0.49, 1);
    stamp(arc, coralLight, 20, a * 3.3, 4.132, 12.316, 1.145, 0.59, 1);
    stamp(cross, gold, 8, a * 3.3, 4.157, 12.339, 0.3, 0.368, 0.31);
    // Recessed panel behind the crest with a pair of glazed tile bands.
    for (const k of sides) {
      const x = 2.058 * a + 0.129 * k;
      panel(
        k === a ? honey : fossil,
        20,
        x,
        2.481,
        -12.292,
        0.104,
        3.342,
        1,
        0,
        pi,
      );
    }
    for (let i = 0; i < 7; i++)
      tile(b, 2.058 * a, 1.096 + i * 0.449, -12.311, 0.163, pi);
    stamp(cove, coralLight, 20, a * 3.3, 2.755, 12.45, 1.143, 1.19, 1);
  }
  // Raked copper ribs below the cathedral fanlights and folded acanthus
  // sprays to either side of the roundel. The leaves emerge from the
  // arch spring rather than crossing the path through the twin doors.
  for (const s of sides) {
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.536;
      panel(
        gold,
        8,
        s * 3.3 + 0.46 * Math.sin(a),
        4.15 + 0.195 * Math.cos(a),
        12.328,
        0.028,
        0.422 * (1 + 0.913 * Math.sin(a) ** 2),
        1,
        0,
        0,
        -Math.atan2(0.97 * Math.sin(a), 0.49 * Math.cos(a)),
      );
      const angle = i * 0.58;
      stamp(
        foliate,
        i % 2 ? gold : honey,
        8,
        s * (1.04 + 0.48 * Math.sin(angle)),
        1.077 + 0.184 * Math.cos(angle),
        -12.262,
        0.634,
        0.837,
        0.722,
        0,
        pi,
        s * angle,
      );
    }
    stamp(
      bloom,
      bronze,
      8,
      s * 1.04,
      1.046,
      -12.268,
      0.185,
      0.174,
      0.384,
      0,
      pi,
    );
    // Thin muntins follow the brass leading on the rectangular bays.
    panel(bronze, 8, 3.3 * s, 4.157, 12.345, 1.956, 0.047);
    for (const x of [2.71, 6.4]) {
      for (const k of sides)
        panel(
          iron,
          8,
          x * s + k * 0.093,
          2.335,
          -13.037,
          0.022,
          0.421,
          1,
          0,
          pi,
          0.075 * k,
        );
      panel(iron, 8, x * s, 2.197, -13.055, 0.31, 0.028, 1, 0, pi);
    }
  }
  const trim = [
    [-12.206, pi, 4.4],
    [14.82, 0, 4.56],
  ];
  for (const [z, yaw, v] of trim) {
    const dir = Math.cos(yaw);
    box(walnut, 7, 0, v, z - 0.076 * dir, 4.645, 0.685, 0.198);
    for (const k of sides) {
      panel(gold, 8, 0, v + 0.309 * k, z + 0.029 * dir, 4.64, 0.031, 1, 0, yaw);
      stamp(jewel, gold, 8, 2.265 * k, v, z + 0.053 * dir, 0.091, 0.15, 0.06);
    }
  }
}

// The corner buttresses flare out under the projecting balcony. All four
// elevations have the same carved triplet of recessed fanlights.
const bracket = new T.Shape()
  .moveTo(-0.38, 0.14)
  .lineTo(0.5, 0.14)
  .lineTo(0.5, -0.04)
  .bezierCurveTo(0.43, -0.26, 0.08, -0.04, -0.16, -0.77)
  .lineTo(-0.38, -0.79)
  .closePath();
const corbel = new T.ExtrudeGeometry(bracket, {
  depth: 0.24,
  bevelEnabled: false,
  curveSegments: 3,
})
  .translate(0, 0, -0.12)
  .rotateY(-half);
const urn = spire(
  [
    [0.119, 0],
    [0.212, 0.072],
    [0.122, 0.189],
    [0.229, 0.344],
    [0.209, 0.505],
    [0.077, 0.619],
    [0.038, 0.804],
  ],
  8,
);
export function belvedere(b) {
  const { panel, stamp, box } = b;
  for (let i = 0; i < 4; i++) {
    const yaw = i * half,
      co = Math.cos(yaw),
      si = Math.sin(yaw);
    const point = (u, y, r) => [u * co + r * si, y, -3 + r * co - u * si];
    for (const u of [-1.68, 0, 1.68]) {
      stamp(
        top,
        indigo,
        3,
        ...point(u, 13.026, 3.195),
        0.419,
        0.278,
        1,
        0,
        yaw,
      );
      stamp(
        arc,
        coralLight,
        20,
        ...point(u, 13.026, 3.207),
        0.516,
        0.334,
        1,
        0,
        yaw,
      );
      stamp(
        cove,
        coralLight,
        20,
        ...point(u, 16.713, 2.783),
        0.815,
        0.88,
        1,
        0,
        yaw,
      );
      // Bronze keystones below the bell tower cornice with a cobalt inset.
      stamp(
        jewel,
        honey,
        20,
        ...point(u, 17.473, 2.855),
        0.131,
        0.184,
        0.102,
        0,
        yaw,
      );
      panel(
        blue,
        3,
        ...point(u, 17.465, 2.963),
        0.089,
        0.089,
        1,
        0,
        yaw,
        pi / 4,
      );
      panel(fossil, 20, ...point(u, 17.579, 2.84), 1.692, 0.11, 1, 0, yaw);
      for (const y of [9.9, 12.28]) {
        panel(honey, 20, ...point(u, y, 3.247), 0.844, 0.054, 1, 0, yaw);
      }
      // Deep-turquoise fanlight infill with a shell motif, visible
      // through the shadow of the projecting observation balcony.
      panel(jade, 3, ...point(u, 11, 3.22), 1.158, 0.208, 1, 0, yaw);
      stamp(
        cross,
        coralLight,
        20,
        ...point(u, 11, 3.239),
        0.309,
        0.195,
        0.09,
        0,
        yaw,
      );
      panel(gold, 8, ...point(u, 11, 3.269), 0.118, 0.118, 1, 0, yaw, pi / 4);
      // Glazed cobalt accents on the ashlar above each opening.
      stamp(
        fan,
        blue,
        3,
        ...point(u, 13.061, 3.22),
        0.364,
        0.234,
        0.055,
        0,
        yaw,
      );
      panel(bronze, 8, ...point(u, 13.153, 3.244), 0.044, 0.23, 1, 0, yaw);
      // Reveal each arch behind its outer molding. The hollow upper storey
      // remains visible from both axes in the silhouette.
      for (const k of sides) {
        for (const y of [9.9, 12.28])
          panel(
            coralLight,
            20,
            ...point(u + k * 0.45, y, 3.226),
            0.077,
            1.719,
            1,
            0,
            yaw,
          );
        stamp(
          corbel,
          coralLight,
          20,
          ...point(u + k * 0.491, 13.275, 3.381),
          1,
          0.697,
          1,
          0,
          yaw,
        );
        panel(
          iron,
          0,
          ...point(u + 0.197 * k, 14.037, 3.89),
          0.051,
          0.912,
          1,
          0,
          yaw,
          k * 0.449,
        );
      }
      panel(bronze, 20, ...point(u, 10.999, 3.2), 1.342, 0.259, 1, 0, yaw);
      for (const j of sides)
        panel(
          fossil,
          20,
          ...point(u + j * 0.435, 10.999, 3.227),
          0.18,
          0.18,
          1,
          0,
          yaw,
          pi / 4,
        );
    }
    box(
      coralLight,
      20,
      ...point(2.794, 15.88, 2.8),
      0.426,
      2.73,
      0.445,
      0,
      yaw,
    );
    stamp(urn, coralLight, 20, ...point(3.411, 18.404, 3.411), 1, 1.304, 1);
    stamp(jewel, gold, 8, ...point(3.411, 19.456, 3.411), 0.093, 0.184, 0.093);
    box(
      fossil,
      20,
      ...point(3.392, 14.009, 3.414),
      0.305,
      0.997,
      0.335,
      0,
      yaw,
    );
    box(cedar, 7, ...point(0, 17.876, 3.39), 6.818, 0.101, 0.114, 0, yaw);
  }
}

// Molded lambrequins on the living-room cornice, inspired by the rows of
// descending cusps in the HABS southwest view. Solid folds and a shadowed
// central keel preserve the profiles from the two lateral corridors.
const pendant = surface(
  [
    -0.54, 0, 0, -0.268, -0.177, 0.056, 0, -0.71, 0.194, 0.268, -0.177, 0.056,
    0.54, 0, 0, 0, 0, 0.299,
  ],
  [0, 1, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5],
);
const foliate = surface(
  [
    -0.24, 0, 0, -0.113, 0.242, 0.046, -0.236, 0.48, 0, 0, 0.401, 0.119, 0.236,
    0.48, 0, 0.113, 0.242, 0.046, 0.24, 0, 0, 0, 0, 0.094,
  ],
  [0, 7, 1, 1, 7, 3, 1, 3, 2, 3, 7, 5, 3, 5, 4, 5, 7, 6],
);
const draped = surface(
  [
    -1, 0, 0, -0.58, -0.29, 0.124, 0, -0.379, 0.139, 0.58, -0.29, 0.124, 1, 0,
    0, -0.56, -0.163, 0.169, 0, -0.234, 0.189, 0.56, -0.163, 0.169, 0, 0, 0,
  ],
  [
    0, 1, 5, 5, 1, 2, 5, 2, 6, 6, 2, 3, 6, 3, 7, 7, 3, 4, 0, 5, 8, 5, 6, 8, 6,
    7, 8, 7, 4, 8,
  ],
);
const scallop = new T.CircleGeometry(1, 10, pi, pi);
const pearl = spire(
  [
    [0.042, 0],
    [0.156, 0.149],

    [0.116, 0.36],
    [0.059, 0.424],
  ],
  8,
);
const fan = surface(
  [
    -1, 0, 0, -0.898, 0.454, 0, -0.501, 0.817, 0, 0, 1, 0, 0.501, 0.817, 0,
    0.898, 0.454, 0, 1, 0, 0, 0, 0, 0.207,
  ],
  [7, 1, 0, 7, 2, 1, 7, 3, 2, 7, 4, 3, 7, 5, 4, 7, 6, 5],
);
const verde = new T.RingGeometry(0.937, 1.0135, 4),
  mosaicLine = new T.RingGeometry(0.88, 0.903, 4);
export function carvedHall(b) {
  const { stamp, panel } = b;
  for (const s of sides) {
    const yaw = -half * s;
    for (let j = -11; j <= 11; j++) {
      const z = j * 1.004;
      stamp(pendant, cedar, 18, 6.455 * s, 4.49, z, 0.953, 0.916, 1, 0, yaw);
      stamp(pendant, gold, 8, 6.439 * s, 4.49, z, 0.79, 0.791, 1.2, 0, yaw);
      stamp(jewel, honey, 8, 6.249 * s, 3.928, z, 0.048, 0.105, 0.049);
    }
    for (const z of [-10.8, -5.4, -2.54, 2.54, 5.4, 10.8]) {
      // Carved acanthus at the spring of each column.
      for (let j = -2; j <= 2; j++) {
        const a = yaw + j * 0.656;
        stamp(
          foliate,
          gold,
          8,
          6.61 * s + 0.301 * Math.sin(a),
          3.866,
          z + 0.301 * Math.cos(a),
          0.72,
          0.988,
          1.53,
          0,
          a,
        );
      }
      stamp(pearl, bronze, 8, 6.108 * s, 2.158, z, 0.51, 0.881, 0.51);
    }
    for (const z of [-8, 0, 8]) {
      // A fretted transom picks up the profile of the outer arcade.
      // Keep its low point above the enamel room signs.
      stamp(giltEdge, gold, 8, s * 6.575, 3.77, z, 1.33, 0.704, 0.72, 0, yaw);
      // Leave the enamel room labels in the central band visible.
      stamp(fan, walnut, 18, s * 6.76, 3.727, z, 1.47, 0.719, 0.44, 0, yaw);
      stamp(fan, jade, 3, s * 6.739, 3.728, z, 1.382, 0.659, 0.459, 0, yaw);
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.416;
        stamp(
          foliate,
          i % 2 ? honey : gold,
          8,
          s * 6.613,
          3.773 + 0.253 * Math.cos(a),
          z + 0.892 * Math.sin(a),
          0.409,
          0.683,
          0.756,
          0,
          yaw,
          -s * a,
        );
      }
    }
    for (const z of [-4, 4]) {
      // Paired gilded palm fronds form a console below the triptych.
      for (const j of sides) {
        stamp(
          foliate,
          gold,
          8,
          s * 6.717,
          1.335,
          z + j * 0.257,
          0.974,
          1.058,
          1.24,
          0,
          yaw,
          -s * j * 0.622,
        );
        stamp(
          draped,
          honey,
          8,
          s * 6.732,
          1.681,
          z + j * 0.315,
          0.341,
          0.601,
          0.484,
          0,
          yaw,
        );
      }
      stamp(pendant, bronze, 8, s * 6.744, 1.681, z, 0.58, 0.91, 0.694, 0, yaw);
      stamp(pendant, gold, 8, s * 6.707, 1.677, z, 0.391, 0.807, 0.744, 0, yaw);
      // Three miniature panes reflect the warm lamps on each side.
      for (const j of [-1, 0, 1]) {
        panel(
          bronze,
          8,
          s * 6.773,
          2.569,
          z + j * 0.426,
          0.398,
          1.711,
          1,
          0,
          yaw,
        );
        panel(
          0x324648,
          3,
          s * 6.764,
          2.569,
          z + j * 0.426,
          0.354,
          1.657,
          1,
          0,
          yaw,
        );
      }
      stamp(foliate, gold, 8, s * 6.706, 3.474, z, 1.282, 0.886, 0.833, 0, yaw);
      stamp(jewel, gold, 8, s * 6.667, 3.586, z, 0.11, 0.244, 0.106);
    }
    for (let i = -5; i <= 5; i++) {
      const x = s * 4.173,
        z = i * 2.027;
      // Interlocking Carrara and verde lozenges under the pier bays.
      // Four shared corners make continuous mitres without overlapping strips.
      stamp(verde, jade, 2, x, 0.034, z, 1, 1, 1, -half);
      stamp(mosaicLine, 0xc58d58, 2, x, 0.034, z, 1, 1, 1, -half);
      stamp(
        i % 2 ? cross : bloom,
        0x763824,
        7,
        x,
        0.036,
        z,
        0.711,
        0.711,
        0.01,
        -half,
      );
      stamp(
        i % 2 ? cross : bloom,
        0xefbe70,
        8,
        x,
        0.038,
        z,
        0.635,
        0.635,
        0.01,
        -half,
      );
      stamp(cross, jade, 2, x, 0.04, z, 0.513, 0.513, 0.01, -half, 0, pi / 4);
      stamp(cross, coralLight, 2, x, 0.042, z, 0.319, 0.319, 0.01, -half);
    }
  }
  // Swagged brocade lambrequins in the arcade bays. The top edge
  // tucks into the carved capitals, clear of the mirror and enamel.
  for (const s of sides) {
    const yaw = -half * s;
    for (const z of [-4, 4]) {
      for (const k of sides) {
        stamp(
          draped,
          bronze,
          8,
          6.508 * s,
          4.039,
          z + 0.581 * k,
          0.643,
          1.29,
          0.674,
          0,
          yaw,
        );
        stamp(
          draped,
          garnet,
          22,
          6.492 * s,
          4.079,
          z + 0.581 * k,
          0.648,
          1.259,
          0.708,
          0,
          yaw,
        );
      }
      stamp(pendant, gold, 8, 6.462 * s, 4.08, z, 0.462, 0.668, 0.397, 0, yaw);
    }
    for (let i = -5; i <= 5; i++) {
      const z = i * 2.027;
      // Slim rhombus-shaped verde antique tesserae join the gilt border.
      panel(jade, 2, 2.238 * s, 0.036, z, 0.284, 0.284, 1, -half, pi / 4);
      panel(bronze, 8, 2.238 * s, 0.038, z, 0.156, 0.156, 1, -half, pi / 4);
      for (const k of sides)
        panel(
          0x693f29,
          2,
          2.238 * s,
          0.036,
          z + k * 0.524,
          0.031,
          0.783,
          1,
          -half,
        );
    }
  }
  for (const z of [-5.2, 0, 5.2]) {
    // Individual colored glass pendants and a rising gilded fan crown
    // link the outer ring visually to the canopy at the ceiling.
    for (let i = 0; i < 8; i++) {
      const a = i * pi * 0.25 + 0.393;
      stamp(
        foliate,
        i % 2 ? honey : gold,
        8,
        0.876 * Math.sin(a),
        4.041,
        z + 0.876 * Math.cos(a),
        0.724,
        0.639,
        0.666,
        -0.53,
        a,
      );
      stamp(
        jewel,
        i % 2 ? 0xffddad : 0xffbe72,
        9,
        1.121 * Math.sin(a),
        3.844,
        z + 1.121 * Math.cos(a),
        0.037,
        0.119,
        0.037,
      );
    }
    // A cut-crystal central bulb and pierced lower crown.
    stamp(pearl, 0xffde9f, 9, 0, 3.756, z, 1.179, 1.39, 1.179);
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6;
      stamp(
        foliate,
        gold,
        8,
        0.318 * Math.sin(a),
        3.392,
        z + 0.318 * Math.cos(a),
        0.52,
        0.527,
        0.84,
        0,
        a,
      );
    }
  }
}

// Fitted brocade wall panels keep the transverse paths and collision
// footprints intact, including the open salon doors and their labels.
function screen(b, x, y, z, dir, width, material) {
  const { panel, stamp } = b,
    yaw = dir > 0 ? 0 : pi;
  for (const [w, h, d, color, kind] of [
    [1, 3.056, 0, walnut, 18],
    [0.94, 2.962, 0.009, gold, 8],
    [0.867, 2.846, 0.019, material, 21],
  ]) {
    panel(color, kind, x, y, z + d * dir, width * w, h, 1, 0, yaw);
  }
  stamp(
    fan,
    bronze,
    8,
    x,
    y + 0.812,
    z + 0.033 * dir,
    width * 0.396,
    0.541,
    0.167,
    0,
    yaw,
  );
  stamp(
    fan,
    material,
    21,
    x,
    y + 0.812,
    z + 0.041 * dir,
    width * 0.345,
    0.48,
    0.18,
    0,
    yaw,
  );
  stamp(
    foliate,
    gold,
    8,
    x,
    y + 0.721,
    z + 0.087 * dir,
    0.793,
    0.9,
    0.34,
    0,
    yaw,
  );
  stamp(
    bloom,
    honey,
    8,
    x,
    y - 0.824,
    z + 0.044 * dir,
    width * 0.268,
    0.369,
    0.3,
    0,
    yaw,
  );
  stamp(
    cross,
    coralLight,
    20,
    x,
    y - 0.824,
    z + 0.085 * dir,
    width * 0.148,
    0.192,
    0.1,
    0,
    yaw,
  );
  for (const k of sides)
    panel(
      honey,
      8,
      x + width * 0.375 * k,
      y - 0.182,
      z + dir * 0.047,
      0.047,
      1.989,
      1,
      0,
      yaw,
    );
}
const cupola = spire(
  [
    [0.112, 0],
    [0.19, 0.06],
    [0.14, 0.167],
    [0.234, 0.314],
    [0.249, 0.49],
    [0.156, 0.556],
    [0.18, 0.617],
  ],
  9,
);
const spray = surface(
  [
    -0.069, 0.006, 0, 0.047, 0.197, 0.021, 0.335, 0.338, 0.059, 0.442, 0.297,
    0.022, 0.269, 0.292, -0.027, 0.033, -0.027, 0,
  ],
  [0, 5, 1, 1, 5, 4, 1, 4, 2, 4, 3, 2],
);
// Cupped corollas with folded outer petals, viewed from above the
// desk as well as from the entrance. Wrap the edges around the bud.
const flower = (() => {
  const p = [0, 0, -0.344],
    idx = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6,
      r = i % 2 ? 0.643 : 1;
    p.push(r * Math.cos(a), r * Math.sin(a), i % 2 ? 0.204 : 0.587);
    idx.push(0, i + 1, ((i + 1) % 12) + 1);
  }
  return surface(p, idx);
})();
function posy({ stamp }, x, y, z, scale) {
  stamp(cupola, jade, 3, x, y, z, scale, scale, scale);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39996;
    stamp(
      spray,
      i % 2 ? 0x356138 : 0x618039,
      19,
      x,
      y + 0.604 * scale,
      z,
      scale,
      scale,
      scale,
      0,
      a,
      Math.sin(i * 1.37) * 0.78,
    );
    if (i > 5) continue;
    const petal = i % 2 ? 0xc63748 : 0xffc298;
    stamp(
      flower,
      petal,
      22,
      x + 0.212 * scale * Math.sin(a),
      y + scale * (1.032 - 0.043 * i),
      z + 0.212 * scale * Math.cos(a),
      0.174 * scale,
      0.169 * scale,
      0.149 * scale,
      -0.965 + 0.098 * i,
      a,
      i,
    );
    stamp(
      jewel,
      gold,
      8,
      x + 0.258 * scale * Math.sin(a),
      y + scale * (1.107 - 0.048 * i),
      z + 0.258 * scale * Math.cos(a),
      0.048 * scale,
      0.081 * scale,
      0.046 * scale,
      0,
      a,
    );
    stamp(
      jewel,
      i % 2 ? garnet : coralLight,
      22,
      x + 0.21 * scale * Math.sin(a),
      y + scale * (1.023 - 0.043 * i),
      z + 0.21 * scale * Math.cos(a),
      0.109 * scale,
      0.076 * scale,
      0.092 * scale,
      0,
      a,
    );
  }
}
export function suites(b) {
  const { stamp, panel, box } = b;
  for (const s of sides) {
    for (const x of [-17.5, -10.5, 10.5, 17.5]) {
      for (const z of [-8, 0, 8]) {
        const u = x + 2.455 * s;
        let color = jade;
        if (z === 8) color = x < 0 ? garnet : cedar;
        else if (x < 0) color = z === 0 ? walnut : x === -17.5 ? garnet : blue;
        for (const a of sides) {
          if (z === 0 && a === -1 && x < 0) continue;
          if (z === 8 && a === -1 && (x === 17.5 || x === -17.5)) continue;
          const w = z === 0 ? 1.193 : 1.028;
          screen(
            b,
            u,
            2.85,
            z + a * (Math.abs(z + a * 4) === 12 ? 3.79 : 3.825),
            -a,
            w,
            color,
          );
        }
        // Deep crown band around the silk panels.
        box(bronze, 8, x, 4.413, z + 3.8 * s, 6.76, 0.124, 0.14);
        panel(
          cedar,
          18,
          x,
          4.315,
          z + 3.752 * s,
          6.749,
          0.068,
          1,
          0,
          s > 0 ? pi : 0,
        );
      }
    }
    for (const z of [-8, 0, 8]) {
      for (const x of [-14, 14, -7, 7]) {
        if (Math.abs(x) === 7 && x * s < 0) continue;
        const yaw = half * s;
        // Match the frame to the height of the outer corridor labels.
        const label = Math.abs(x) === 14 && s * x < 0;
        const u = x + 0.177 * s;
        for (const k of sides) {
          const v = z + k * 1.404;
          panel(
            walnut,
            18,
            u + 0.017 * s,
            label ? 1.884 : 1.701,
            v,
            0.203,
            label ? 3.633 : 3.27,
            1,
            0,
            yaw,
          );
          panel(gold, 8, u + 0.012 * s, 1.677, v, 0.055, 3.244, 1, 0, yaw);
        }

        const y = label ? 3.683 : 3.101,
          h = label ? 0.65 : 1;
        stamp(fan, walnut, 18, u, y, z, 1.506, 1.071 * h, 0.216, 0, yaw);
        stamp(
          fan,
          bronze,
          8,
          u + 0.024 * s,
          y + 0.017,
          z,
          1.369,
          0.903 * h,
          0.224,
          0,
          yaw,
        );
        stamp(
          fan,
          jade,
          21,
          u + 0.039 * s,
          y + 0.04,
          z,
          1.257,
          0.808 * h,
          0.263,
          0,
          yaw,
        );
        stamp(
          bloom,
          gold,
          8,
          u + 0.114 * s,
          y + 0.586 * h,
          z,
          0.216,
          0.206 * h,
          0.183,
          0,
          yaw,
        );
      }
    }
    // Writing desk cabinets and accents on the campaign memorabilia.
    for (const x of [-17.5, -10.5]) {
      box(cedar, 18, x + 2.43 * s, 2.056, -3.47, 0.159, 3.897, 0.419);
      panel(honey, 8, x + 2.43 * s, 2.086, -3.25, 0.055, 3.629);
    }
    for (const z of [5.023, 10.86]) {
      const u = -10.53 + 2.477 * s;
      box(cedar, 18, u, 1.661, z, 0.107, 1.26, 0.117);
      box(gold, 8, u, 2.224, z, 0.176, 0.107, 0.213);
    }
    // Slender gilded borders and palm-leaf ornaments on the theater wall.
    box(cedar, 18, -17.5 + s * 2.892, 2.474, 4.395, 0.181, 3.35, 0.213);
    panel(gold, 8, -17.5 + s * 2.892, 2.474, 4.51, 0.071, 3.35);
    for (const y of [1.184, 3.443])
      stamp(foliate, gold, 8, -17.5 + s * 2.61, y, 4.487, 0.976, 0.835, 0.419);
    // Pleated damask gathered over the four-poster.
    const u = -17.5 + 0.897 * s;
    stamp(draped, honey, 8, u, 3.369, -8.239, 0.913, 1.36, 0.984);
    stamp(draped, garnet, 22, u, 3.387, -8.226, 0.926, 1.31, 1);
    stamp(draped, garnet, 22, u, 3.407, -8.182, 0.937, 1.018, 1);
    stamp(draped, garnet, 22, u, 3.445, -8.138, 0.943, 0.808, 1);
    const v = -17.5 + 1.695 * s;
    stamp(jewel, gold, 8, v, 3.186, -8.158, 0.073, 0.311, 0.061);
    box(cedar, 18, -17.5 + 1.857 * s, 1.912, -11.347, 0.072, 1.045, 0.146);
    // Twin vases in reception and the spa, clear of usable counters.
    posy(b, 10.49 + 1.641 * s, 1.029, 6, 0.8);
    posy(b, -10.46 + 1.641 * s, 1.222, -11.601, 0.535);
    box(fossil, 2, -10.46 + 1.641 * s, 1.127, -11.574, 0.638, 0.19, 0.55);
    for (const x of [15.734, 19.24]) {
      box(cedar, 18, x + s * 0.493, 2.207, 4.431, 0.079, 3.608, 0.42);
      panel(gold, 8, x + s * 0.493, 2.207, 4.65, 0.024, 3.496);
    }
  }
  for (const x of [-17.5, -10.5]) {
    box(cedar, 18, x, 4.061, -3.548, 5.209, 0.178, 0.493);
    box(gold, 8, x, 3.941, -3.359, 5.19, 0.041, 0.099);
  }
  for (const z of [5.023, 10.86]) {
    box(cedar, 18, -10.53, 2.31, z, 5.222, 0.089, 0.637);
    box(gold, 8, -10.53, 2.284, z, 5.193, 0.073, 0.69);
  }
  for (const [x, z] of [
    [10.52, 0],
    [17.45, 0],
    [17.45, -8],
  ]) {
    for (const a of sides) {
      const v = z + a * 2.16;
      for (const j of [-1, 0, 1]) {
        const u = x + 1.33 * j;
        // A folded napkin set inside each gold-rimmed plate.
        stamp(scallop, garnet, 22, u, 0.933, v, 0.198, 0.23, 1, -half, 0.42);
        stamp(jewel, gold, 8, u, 0.948, v + 0.059, 0.079, 0.037, 0.042);
        stamp(
          draped,
          honey,
          8,
          u,
          0.804,
          v - 0.648 * a,
          0.634,
          0.413,
          0.158,
          0,
          a > 0 ? pi : 0,
        );
        stamp(
          draped,
          a > 0 ? jade : indigo,
          22,
          u,
          0.812,
          v - 0.659 * a,
          0.631,
          0.353,
          0.161,
          0,
          a > 0 ? pi : 0,
        );
      }
    }
  }
  // The shell above the padded tester is assembled from fluted
  // lobes, each tipped in bronze, on a deep walnut ground.
  stamp(fan, walnut, 18, -17.5, 2.407, -11.37, 1.666, 0.569, 0.641);
  stamp(fan, gold, 8, -17.5, 2.402, -11.328, 1.578, 0.512, 0.656);
  stamp(fan, garnet, 22, -17.5, 2.399, -11.301, 1.497, 0.473, 0.689);
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.316;
    stamp(
      foliate,
      i % 2 ? honey : gold,
      8,
      -17.5 + 1.039 * Math.sin(a),
      2.41,
      -11.161,
      0.619,
      0.819 * Math.cos(a) + 0.026,
      0.442,
      0,
      0,
      -a * 0.653,
    );
  }
  stamp(bloom, bronze, 8, -17.5, 2.316, -11.114, 0.327, 0.308, 0.42);
  stamp(
    cross,
    gold,
    8,
    -17.5,
    2.316,
    -11.051,
    0.264,
    0.249,
    0.36,
    0,
    0,
    pi / 4,
  );
  stamp(jewel, jade, 3, -17.5, 2.316, -11.012, 0.076, 0.127, 0.097);
  // Wall-mounted linen shades add two points of light beside the
  // reception painting. No dynamic lights are allocated for fixtures.
  for (const k of sides) {
    const u = 10.49 + 2.052 * k;
    stamp(jewel, bronze, 8, u, 2.512, 4.21, 0.147, 0.593, 0.163);
    stamp(pearl, bronze, 8, u, 2.184, 4.461, 0.794, 1, 0.794);
    box(gold, 8, u, 2.376, 4.324, 0.065, 0.079, 0.33);
    stamp(drink, 0xffdea2, 9, u, 2.714, 4.461, 0.174, 0.478, 0.174);
    for (const j of sides) {
      stamp(
        drink,
        gold,
        8,
        u,
        2.714 + 0.232 * j,
        4.461,
        j === 1 ? 0.179 : 0.14,
        0.035,
        j === 1 ? 0.179 : 0.14,
      );
      stamp(
        lime,
        honey,
        8,
        u,
        2.714 + 0.245 * j,
        4.461,
        j === 1 ? 0.165 : 0.129,
        j === 1 ? 0.165 : 0.129,
        1,
        -j * half,
      );
    }
    stamp(jewel, gold, 8, u, 2.17, 4.461, 0.044, 0.197, 0.044);
  }
  // Embroidered throw with a wide scalloped silk braid and concentric
  // blossoms. Gold piping follows the tester across the top.
  for (let i = -4; i <= 4; i++) {
    const u = -17.5 + i * 0.38;
    stamp(
      i % 2 ? cross : bloom,
      0xda9749,
      19,
      u,
      1.066,
      -9.227,
      0.177,
      0.249,
      0.009,
      -half,
    );
    stamp(
      cross,
      garnet,
      22,
      u,
      1.071,
      -9.227,
      0.111,
      0.165,
      0.002,
      -half,
      pi / 4,
    );
    panel(honey, 8, u, 3.259, -8.257, 0.125, 0.125, 1, 0, 0, pi / 4);
  }
  for (const s of sides) {
    const u = -17.5 + s * 0.456;
    stamp(draped, 0xcd935a, 22, u, 1.396, -9.967, 0.213, 0.595, 0.052);
    stamp(jewel, gold, 8, u, 1.281, -9.958, 0.045, 0.083, 0.027);
  }
  // Gold liner and chain of light under each plaster salon cornice.
  for (const x of [-17.5, -10.5, 10.5, 17.5]) {
    for (const z of [-8, 0, 8]) {
      for (const k of sides) {
        panel(
          0xfde7b6,
          9,
          x,
          4.353,
          z + k * 3.72,
          6.717,
          0.028,
          1,
          0,
          k > 0 ? pi : 0,
        );
      }
    }
  }
  // A sunburst on the private cinema's screen, echoing the entrance.
  stamp(bloom, bronze, 8, -17.5, 2.45, 4.57, 0.816, 0.816, 0.442);
  stamp(bloom, walnut, 18, -17.5, 2.45, 4.59, 0.703, 0.703, 0.47);
  panel(gold, 8, -17.5, 2.45, 4.689, 0.155, 0.728);
  panel(gold, 8, -17.5, 2.757, 4.687, 0.714, 0.129);
}

// Each of twelve canvas gores rises from a shallow scallop to a crowned
// centre. Concavity at the seams catches highlights from the low Florida sun.
function gore(reverse) {
  const p = [0, 0.42, 0],
    idx = [];
  for (const [r, h] of [
    [0.721, 0.276],
    [1.161, 0.075],
    [1.62, -0.328],
    [1.62, -0.403],
  ]) {
    for (let i = -2; i <= 2; i++) {
      const a = (i * pi) / 24,
        t = 1 - 0.25 * i * i;
      p.push(
        r * Math.sin(a),
        h + t * (h < -0.4 ? -0.093 : 0.052),
        r * Math.cos(a),
      );
    }
  }
  for (let i = 0; i < 4; i++) {
    idx.push(0, i + 1, i + 2);
    for (let j = i + 1; j <= i + 11; j += 5)
      idx.push(j, j + 5, j + 1, j + 1, j + 5, j + 6);
  }
  if (reverse) idx.reverse();
  return surface(p, idx);
}
const outer = gore(false),
  inner = gore(true);
const trim = surface(
  [
    -0.42, -0.394, 1.563, -0.212, -0.464, 1.606, 0, -0.487, 1.619, 0.212,
    -0.464, 1.606, 0.42, -0.394, 1.563, -0.42, -0.435, 1.563, -0.212, -0.505,
    1.606, 0, -0.528, 1.619, 0.212, -0.505, 1.606, 0.42, -0.435, 1.563,
  ],
  [0, 5, 1, 5, 6, 1, 1, 6, 2, 6, 7, 2, 2, 7, 3, 7, 8, 3, 3, 8, 4, 8, 9, 4],
);
const tray = new T.CylinderGeometry(1, 1, 1, 16);
const drink = new T.CylinderGeometry(1, 0.768, 1, 10, 1, true);
const lime = new T.CircleGeometry(1, 8);
export function parasol({ stamp, rod }, x, z) {
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6;
    stamp(outer, i % 2 ? 0xe9ac38 : 0xfac158, 14, x, 2.582, z, 1, 1, 1, 0, a);
    stamp(inner, i % 2 ? 0xffd47f : 0xe1ab59, 14, x, 2.582, z, 1, 1, 1, 0, a);
    stamp(trim, silk, 19, x, 2.582, z, 1.005, 1, 1.005, 0, a);
    const theta = a + pi / 12;
    rod(
      coralLight,
      7,
      [x, 2.837, z],
      [x + 1.615 * Math.sin(theta), 2.254, z + 1.615 * Math.cos(theta)],
      0.026,
      true,
    );
  }
  // Laminated teak seat-support rails with brass adjusting pins.
  for (const k of sides) {
    const centre = z + k * 0.806;
    for (const s of sides) {
      const v = centre + s * 0.377;
      rod(cedar, 7, [x + 0.286, 0.357, v], [x + 1.138, 0.974, v], 0.057, true);
      rod(honey, 8, [x + 0.803, 0.358, v], [x + 0.917, 0.796, v], 0.039, true);
      stamp(
        lime,
        gold,
        8,
        x + 0.907,
        0.813,
        v + s * 0.035,
        0.048,
        0.048,
        1,
        0,
        s > 0 ? 0 : pi,
      );
    }
  }
  // Table fitted to the existing support pole, clear of both loungers.
  stamp(tray, cedar, 7, x, 0.621, z, 0.367, 0.068, 0.367);
  stamp(tray, fossil, 2, x, 0.661, z, 0.354, 0.026, 0.354);
  for (const k of sides) {
    const u = x + 0.203 * k;
    stamp(drink, blue, 3, u, 0.785, z, 0.073, 0.226, 0.073);
    stamp(
      lime,
      k > 0 ? 0xe98944 : 0xfece6c,
      3,
      u,
      0.898,
      z,
      0.073,
      0.073,
      1,
      -half,
    );
    stamp(lime, 0x86aa35, 19, u, 0.906, z - 0.061, 0.052, 0.052, 1, 0, 0);
    stamp(lime, 0xffee88, 19, u, 0.906, z - 0.06, 0.042, 0.042, 1, 0, 0);
    stamp(lime, 0x86aa35, 19, u, 0.906, z - 0.063, 0.052, 0.052, 1, 0, pi);
    rod(
      silk,
      0,
      [x + 0.203 * k, 0.899, z],
      [x + 0.249 * k, 1.019, z + 0.04],
      0.012,
      true,
    );
  }
}

// Cast safe-deposit doors. Two pressed rims with one broad face sit into
// the solid walls. Only the exposed edges need normals or triangle indices.
function embossed(edge) {
  const p = [],
    idx = [];
  for (const [width, z] of [
    [1, 0],
    [edge, 0.76],
    [edge * 0.951, 1],
  ]) {
    const r = width * 0.5;
    p.push(-r, -r, z, r, -r, z, r, r, z, -r, r, z);
  }
  for (let i = 0; i < 8; i++) {
    const j = i % 4 === 3 ? i - 3 : i + 1;
    idx.push(i, j, i + 4, i + 4, j, j + 4);
  }
  idx.push(8, 9, 10, 10, 11, 8);
  return surface(p, idx);
}
const vaultDoor = embossed(0.924);
const pull = surface(
  [
    -0.18, -0.044, 0, 0.18, -0.044, 0, 0.18, 0.044, 0, -0.18, 0.044, 0, -0.135,
    -0.036, 0.091, 0.135, -0.036, 0.091, 0.135, 0.036, 0.091, -0.135, 0.036,
    0.091,
  ],
  [
    0, 1, 4, 4, 1, 5, 1, 2, 5, 5, 2, 6, 2, 3, 6, 6, 3, 7, 3, 0, 7, 7, 0, 4, 4,
    5, 6, 6, 7, 4,
  ],
);
export function strongRoom({ stamp, box, panel }, s) {
  const yaw = s > 0 ? pi : 0;
  for (let j = -11; j <= 11; j++) {
    if (Math.abs(j) < 3 && s < 0) continue;
    for (let k = 0; k < 6; k++) {
      const y = 0.7 + k;
      stamp(
        vaultDoor,
        (j + k) % 2 === 0 ? 0x89602d : 0x79542f,
        8,
        j,
        y,
        9.855 * s,
        0.969,
        0.957,
        0.105,
        0,
        yaw,
      );
      stamp(pull, gold, 8, j, y, 9.742 * s, 1, 1, 1, 0, yaw);
      panel(
        0x271b18,
        7,
        j,
        y - 0.173,
        9.743 * s,
        0.08,
        0.08,
        1,
        0,
        yaw,
        pi / 4,
      );
    }
  }
  // Deco chevrons on the ceiling and a central rib inside each
  // side pilaster pick up the continuous working lights.
  for (const j of [-4, -2, 0, 2, 4]) {
    const v = j * 2;
    panel(0xaf8241, 8, s * 11.585, 4.488, v, 0.474, 3.883, 1, 0, -s * half);
    stamp(
      bloom,
      gold,
      8,
      s * 11.54,
      5.953,
      v,
      0.294,
      0.365,
      0.245,
      0,
      -s * half,
    );
    for (const k of sides) {
      panel(
        bronze,
        8,
        s * 3.14,
        7.773,
        v + 0.425 * k,
        1.827,
        0.118,
        1,
        half,
        s * k * 0.446,
      );
    }
  }
  // Broad coffer rails, a continuous amber reveal and a fluted dado.
  for (const j of [-3, -1, 1, 3]) {
    box(0x84572d, 8, j * 2.31, 7.863, 4.87 * s, 0.09, 0.202, 9.74);
    box(indigo, 0, 0, 7.823, (4.87 + j * 1.008) * s, 23.27, 0.202, 0.209);
  }
  for (const x of [-10.005, 10.005]) {
    for (const y of [1, 6.9]) {
      box(bronze, 8, x, y, 8.923 * s, 0.644, 0.139, 0.643);
      stamp(bloom, gold, 8, x, y, 8.568 * s, 0.224, 0.224, 0.256, 0, yaw);
    }
  }
}
