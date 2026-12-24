// Federal district, local ground elevation. The arcade and three doors are
// kept at grade so the camera and player can cross the threshold together.
import * as T from "three";

const bone = 0xf7eedb,
  lime = 0xd6c6ad,
  shadow = 0x887766,
  pewter = 0x8ea09c,
  iron = 0x253139,
  verde = 0x325552,
  bronze = 0x956134,
  amber = 0xf1bd65,
  marble = 0xefe5ce,
  glass = 0x203f50,
  bulb = 0xffe2a2,
  oak = 0x724128,
  ink = 0x0b1423,
  navy = 0x173856,
  red = 0x9c2b36,
  sides = [-1, 1],
  half = Math.PI / 2;

// Leave the unit depth on flat stamps so rotations transform normals, too.
const plane = (b) => (c, k, x, y, z, w, h, rx, ry, rz) =>
  b.panel(c, k, x, y, z, w, h, 1, rx, ry, rz);

// The returns of a trim piece sit inside the masonry. Keeping the front
// and two side faces is enough to give the reveal its actual depth.
function folded(trim) {
  const base = new T.BoxGeometry(),
    g = new T.BufferGeometry();
  for (const attr of ["position", "normal"]) {
    const vs = trim.flatMap((side) =>
      Array.from(base.attributes[attr].array.slice(12 * side, 12 * side + 12)),
    );
    g.setAttribute(attr, new T.Float32BufferAttribute(vs, 3));
  }
  g.setIndex(trim.flatMap((_, i) => [0, 2, 1, 2, 3, 1].map((v) => v + 4 * i)));
  return g;
}
const vertical = folded([0, 1, 4]),
  horizontal = folded([2, 3, 4]),
  underside = folded([0, 1, 3, 4]);
const wedge = new T.OctahedronGeometry(1);
const bud = new T.SphereGeometry(1, 4, 2);
const gleam = new T.CircleGeometry(1, 8);
const laptop = folded([0, 1, 4, 5, 2]);
const lower = folded([0, 1, 4, 5, 3]);
const caps = folded([0, 1, 4, 5]);
const buttons = folded([0, 1, 2, 4]);
const guides = folded([0, 1, 3]);
const strut = folded([4, 5]);
const ornament = new T.PlaneGeometry(1, 1, 2, 2);
ornament.attributes.position.setZ(4, 0.683);
ornament.computeVertexNormals();

// The adjacent blocks retain the original collision and mission footprints.
// Tall narrow piers, a different stone palette and setbacks distinguish the
// older limestone, brick and bronze curtain-wall offices.
const lots = [
  [85, -104, 7, 8, 17, 0xbe8d71, 0xf3d1a7],
  [85, -113, 8, 8, 23, 0xa8a393, 0xf4e4c6],
  [92, -117, 6, 6, 17, 0xb6836e, 0xe1b790],
  [102, -115, 11, 10, 29, 0x9db2b8, 0xeadfca],
  [113, -115, 8, 9, 19, 0x8f7168, 0xd6b492],
  [117, -105, 7, 8, 25, 0xa5b4b1, 0xece9d9],
  [118, -95, 7, 9, 19, 0xb09573, 0xdbc9ac],
  [87, -92, 8, 9, 12, 0xa47b68, 0xe9d8b9],
];

// Recessed bays and trim lie in the plane of each high-rise. The primary
// shaft material supplies the individual recessed glass panes.
function skyline({ b, wall, batch }, far) {
  const { post, box, stamp } = b,
    panel = plane(b);
  const spire = new T.CylinderGeometry(0.04, 0.57, 3.5, 6, 1, true);
  for (const [x, z, w, d, h, tint, edge] of lots) {
    const tier = h > 20,
      peak = h >= 25;
    if (!far) wall(x, z, w, d, h);
    const foot = far ? 0 : 3.1;
    box(tint, 23, x, (foot + h) * 0.5, z, w, h - foot, d);
    if (!far) box(edge, 15, x, 1.55, z, w, 3.1, d);
    box(edge, 20, x, h + 0.18, z, w + 0.29, 0.36, d + 0.29);
    box(
      tier ? tint : verde,
      tier ? 23 : 8,
      x,
      h + (tier ? 1.44 : 0.94),
      z,
      w - 1.08,
      tier ? 2.16 : 1.16,
      d - 1.08,
    );
    if (tier) {
      box(edge, 15, x, h + 2.56, z, w - 0.9, 0.23, d - 0.9);
      box(
        peak ? verde : tint,
        peak ? 8 : 23,
        x,
        h + 3.41,
        z,
        w - 2.73,
        1.53,
        d - 2.73,
      );
      if (peak) {
        box(edge, 20, x, h + 4.25, z, w - 2.55, 0.25, d - 2.55);
        stamp(spire, verde, 8, x, h + 6.12, z);
        post(amber, 8, x, h + 8.35, z, 0.042, 1.1, 0.042);
      }
    }
  }
  if (far) return;
  batch("towers", "Wall Street · setback skyline");
  for (const [x, z, w, d, h, tint, edge] of lots) {
    const tall = h > 20;
    for (let j = 0; j < 4; j++) {
      const yaw = j * half,
        u = Math.cos(yaw),
        v = Math.sin(yaw),
        span = j % 2 ? d : w,
        mid = (j % 2 ? w : d) * 0.5;
      function face(offset, y, a, width, height, c, k) {
        panel(
          c,
          k,
          x + u * offset + v * (mid + a),
          y,
          z - v * offset + u * (mid + a),
          width,
          height,
          0,
          yaw,
        );
      }
      // A dark reveal, two masonry pilasters, backlit transoms and a pair
      // of doors. Service elevations have a simpler tripartite rhythm.
      const show =
        (x < 95 ? j === 1 : j === 3) || (z < -109 ? j === 0 : j === 2);
      face(0, 1.46, 0.021, span - 0.72, 2.64, iron, 8);
      face(0, 1.45, 0.026, span - 0.98, 2.44, show ? glass : verde, 3);
      for (const s of sides) {
        const offset = s * (span * 0.25 + 0.44);
        face(offset, 1.49, 0.034, span * 0.5 - 1.66, 2.21, tint, 23);
        face(s * 1.06, 1.57, 0.048, 0.29, 2.98, edge, 20);
        face(
          s * (span * 0.5 - 0.31),
          (h + 3.1) * 0.5,
          0.04,
          0.22,
          h - 3.11,
          edge,
          15,
        );
      }
      if (show) {
        // Bronze sunburst transoms, recessed frames and low shop lamps.
        for (let m = -2; m <= 2; m++) {
          const t = 0.53 * m;
          panel(
            amber,
            8,
            x + u * 0.383 * Math.sin(t) + v * (mid + 0.058),
            2.382 + 0.109 * Math.cos(t),
            z - v * 0.383 * Math.sin(t) + u * (mid + 0.058),
            0.023,
            0.287,
            0,
            yaw,
            -t,
          );
        }
        for (const s of sides) {
          const m = s * (span * 0.25 + 0.407);
          const centerX = x + u * m + v * (mid + 0.103),
            centerZ = z - v * m + u * (mid + 0.103);
          stamp(
            horizontal,
            iron,
            8,
            centerX,
            0.291,
            centerZ,
            span * 0.5 - 1.751,
            0.464,
            0.196,
            0,
            yaw,
          );
          face(m, 1.375, 0.144, 0.071, 1.697, iron, 8);
          face(m, 1.76, 0.137, span * 0.5 - 1.774, 0.043, bronze, 8);
          face(m, 2.349, 0.183, span * 0.5 - 1.756, 0.387, verde, 8);
          face(m, 2.434, 0.191, span * 0.5 - 1.844, 0.029, amber, 8);
          face(m, 2.202, 0.191, span * 0.5 - 1.844, 0.025, amber, 8);
          face(1.071 * s, 1.776, 0.068, 0.164, 0.685, iron, 8);
          face(1.071 * s, 1.788, 0.079, 0.114, 0.496, bulb, 9);
        }
        face(0, 1.17, 0.043, 0.065, 2.23, amber, 8);
        face(0, 2.427, 0.041, 1.85, 0.378, 0x543924, 7);
        face(0, 2.224, 0.052, 1.82, 0.043, amber, 8);
        face(0, 2.595, 0.052, 1.82, 0.038, amber, 8);
        for (const s of sides) {
          face(s * 0.84, 1.16, 0.05, 0.064, 2.26, amber, 8);
          face(s * 0.161, 1.09, 0.057, 0.036, 0.51, amber, 8);
        }
        // Canopy lies inside the lot sidewalk, well above eye level.
        box(
          verde,
          8,
          x + v * (mid + 0.29),
          2.71,
          z + u * (mid + 0.29),
          2.94,
          0.17,
          0.768,
          0,
          yaw,
        );
        face(0, 2.69, 0.679, 2.85, 0.045, amber, 9);
      }
      face(0, 2.95, 0.07, span, 0.22, shadow, 20);
      face(0, h - 0.48, 0.05, span, 0.58, edge, 20);
      if (show) {
        // Profiled spandrels and vertical bronze ribs below the setbacks.
        for (const side of sides) {
          const dx = side * (span * 0.5 - 0.74);
          face(dx, h - 0.49, 0.081, 0.548, 0.332, verde, 8);
          face(dx, h - 0.48, 0.092, 0.286, 0.225, bronze, 8);
        }
        if (tall) face(0, h - 1.138, 0.045, span - 0.87, 0.14, verde, 8);
      }
      for (const y of [3.25, h - 0.85]) face(0, y, 0.066, span, 0.16, edge, 20);
      // A few continuous terra-cotta or limestone fins give the distant
      // striped rhythm real silhouettes under grazing light.
      for (const s of sides) {
        const offset = s * (tall ? 0.174 : 0.243) * span;
        stamp(
          vertical,
          edge,
          tall ? 4 : 15,
          x + u * offset + v * (mid + 0.058),
          h * 0.5 + 1.24,
          z - v * offset + u * (mid + 0.058),
          0.216,
          h - 3.92,
          0.16,
          0,
          yaw,
        );
      }
    }
    box(edge, 20, x, 3.12, z, w + 0.32, 0.24, d + 0.32);
    box(verde, 8, x, h - 0.09, z, w + 0.22, 0.16, d + 0.22);
  }
  batch("highrise", "Broad Street · bronze storefronts and limestone mullions");
}

function lathe(points, segments) {
  return new T.LatheGeometry(
    points.map(([r, y]) => new T.Vector2(r, y)),
    segments,
  );
}
const gable = new T.ExtrudeGeometry(
  new T.Shape([
    new T.Vector2(-7.7, 0),
    new T.Vector2(7.7, 0),
    new T.Vector2(0, 2.29),
  ]),
  { depth: 0.396, bevelEnabled: false },
);
const front = -97.131;
// Long tapered marble shafts. The civic finish shader cuts the fine
// flutes into these normals, keeping a simple silhouette in shadow maps.
function shell({ b, wall, art }, far) {
  const { box, stamp, post } = b,
    panel = plane(b);
  const column = far
    ? lathe(
        [
          [0.36, 0],
          [0.29, 6.6],
        ],
        6,
      )
    : lathe(
        [
          [0.332, 0.368],
          [0.284, 5.99],
        ],
        16,
      );
  const plinth = lathe(
    [
      [0.42, 0.27],
      [0.42, 0.34],
      [0.29, 0.44],
    ],
    10,
  );
  const capital = lathe(
    [
      [0.26, 5.935],
      [0.32, 6.14],
      [0.437, 6.48],
    ],
    12,
  );
  if (far) {
    box(lime, 15, 102, 3.46, -104, 15, 6.92, 8);
    panel(glass, 3, 102, 3.38, -99.947, 12.86, 6.28);
  } else {
    // Deep lintels leave a wide central passage and two cross-street exits.
    for (const s of sides) {
      const side = 102 + 7.33 * s,
        bay = 102 + 4.56 * s;
      box(lime, 15, bay, 3.375, -100.17, 5.88, 6.75, 0.34);
      wall(bay, -100.17, 5.88, 0.34, 7);
      for (const d of sides) {
        box(lime, 15, side, 3.375, -104 + d * 2.53, 0.34, 6.75, 2.38);
        wall(side, -104 + d * 2.53, 0.34, 2.38, 7);
      }
      box(lime, 15, side, 4.88, -104, 0.34, 3.74, 2.69);
      wall(side, -104, 0.34, 2.68, 3.74, 5.01);
      // Backlit clerestories on the inside, cool glass from the pavement.
      for (const sign of sides) {
        panel(
          sign > 0 ? glass : 0x6f99a3,
          sign > 0 ? 3 : 17,
          bay,
          3.61,
          -100.17 + 0.181 * sign,
          5.29,
          5.52,
          0,
          sign > 0 ? 0 : Math.PI,
        );
      }
      for (let j = 0; j < 5; j++)
        panel(iron, 8, bay + (j - 2) * 0.91, 3.6, -99.973, 0.046, 5.54);
      for (let j = 0; j < 6; j++)
        panel(iron, 8, bay, 1.32 + 0.916 * j, -99.97, 5.3, 0.05);
      box(lime, 15, 102 + s * 6, 6.85, -104, 3.01, 0.42, 8.08);
      box(lime, 15, 102, 6.85, -104 + s * 3, 9, 0.42, 2.01);
    }
    box(lime, 15, 102, 4.875, -100.17, 3.24, 3.75, 0.34);
    wall(102, -100.17, 3.24, 0.34, 3.75, 5);
    box(lime, 15, 102, 3.375, -107.83, 15, 6.75, 0.34);
    wall(102, -107.83, 15, 0.34, 7);
    box(marble, 2, 102, -0.054, -102.55, 15, 0.21, 10.9);
    wall(102, -102.5, 15, 11, 0.9, 8.59);
    // Rusticated base and narrow banking windows continue around the
    // service elevation. The two side entrances open onto the same floor.
    box(shadow, 20, 102, 0.406, -108.05, 15.09, 0.8, 0.186);
    box(lime, 20, 102, 6.284, -108.064, 15.14, 0.163, 0.19);
    for (let j = -4; j <= 4; j++) {
      const x = 102 + j * 1.611;
      panel(verde, 3, x, 3.45, -108.011, 1.237, 4.677, 0, Math.PI);
      post(iron, 8, x, 3.45, -108.04, 0.067, 4.669, 0.093);
      stamp(
        horizontal,
        lime,
        20,
        x,
        1.078,
        -108.078,
        1.408,
        0.14,
        0.169,
        0,
        Math.PI,
      );
      for (let h of [2.551, 4.236])
        panel(iron, 8, x, h, -108.06, 1.213, 0.071, 0, Math.PI);
    }
    for (const s of sides) {
      const x = 102 + 7.501 * s;
      box(lime, 20, x, 3.331, -104, 0.296, 0.152, 8.035);
      box(bone, 20, x, 6.365, -104, 0.29, 0.144, 8.105);
      box(verde, 8, x, 4.087, -104, 0.227, 0.821, 2.921);
      box(amber, 8, x, 3.636, -104, 0.246, 0.065, 3.058);
      for (const t of sides) {
        const end = -104 + t * 2.52;
        box(shadow, 20, x, 0.351, end, 0.327, 0.702, 2.302);
        post(iron, 8, x, 1.822, end, 0.043, 2.023, 1.252);
        panel(verde, 3, x + 0.045 * s, 1.818, end, 1.12, 1.886, 0, s * half);
        box(marble, 20, x, 2.877, end, 0.263, 0.192, 1.498);
        post(amber, 8, x + s * 0.068, 1.843, end, 0.079, 1.984, 0.05);
        box(
          iron,
          8,
          x + s * 0.143,
          2.176,
          -104 + t * 1.593,
          0.278,
          0.793,
          0.214,
        );
        post(
          bulb,
          9,
          x + s * 0.271,
          2.202,
          -104 + t * 1.593,
          0.103,
          0.546,
          0.15,
        );
      }
    }
    box(verde, 8, 102, 7.1, -104, 9.25, 0.22, 4.24);
    panel(0x9ab8bb, 17, 102, 6.628, -104, 8.98, 3.98, half);
  }
  for (let j = -2.5; j <= 2.5; j++) {
    const x = 102 + 2.38 * j;
    stamp(column, bone, 20, x, 0, -97.89);
    if (!far) {
      stamp(plinth, bone, 20, x, 0, -97.89);
      stamp(capital, bone, 20, x, 0, -97.89);
      box(lime, 20, x, 0.154, -97.89, 0.928, 0.308, 0.928);
      box(bone, 20, x, 6.545, -97.89, 0.976, 0.136, 0.976);
      wall(x, -97.89, 0.832, 0.832, 6.77);
    }
  }
  box(bone, 20, 102, 7.018, -98.68, 15.35, 0.91, 3.55);
  box(lime, 20, 102, 7.57, -98.67, 15.58, 0.227, 3.85);
  stamp(gable, lime, 20, 102, 7.663, front);
  // Keep the broad flag on the distant shell so the red and white
  // stripes remain legible as the ornament group leaves the view.
  art("flag", 102, 4.92, -99.86, 10.1, 3.48);
  // The animated LED face is a shared game object that remains centered here.
  if (!far) box(ink, 8, 102, 6.27, -97.471, 13.84, 0.66, 0.177);
}

// Broad Street facade. The shallow statuary and the soffit of the raking
// cornice stand proud of the tympanum to cast their own relief in daylight.
function colonnade({ b, art }) {
  const { box, post, stamp } = b,
    panel = plane(b);

  // Shallow carved reliefs are embedded in the gable. A continuous folded
  // mesh carries shadows down the fabric onto the plinth. Vary the folds,
  // raised limbs and pose of the figures around Integrity in the centre.
  const sleeve = new T.CylinderGeometry(0.75, 1, 1, 3, 1, true, -1.81, 3.62);
  function drapery(phase) {
    const g = new T.PlaneGeometry(1, 1, 8, 5);
    const p = g.attributes.position;
    for (let j = 0; j < 6; j++)
      for (let k = 0; k <= 8; k++) {
        const w = [0.081, 0.185, 0.123, 0.16, 0.21, 0.261][j];
        const u = (k - 4) / 4;
        const fold = Math.sin(k * 2.83 + j * 0.64 + phase);
        const pleat = (j > 1 ? 0.034 : 0.009) * fold;
        p.setXYZ(
          j * 9 + k,
          u * w + Math.sin(phase + j * 0.69) * 0.021,
          [0.85, 0.733, 0.585, 0.448, 0.221, 0.009][j] + 0.009 * fold,
          0.015 + (0.169 - 0.055 * Math.abs(u)) * (1 - u * u) + pleat,
        );
      }
    g.computeVertexNormals();
    return g;
  }
  const carved = [drapery(0), drapery(1.4), drapery(3.7)];
  function figure(x, size, lean) {
    const X = 102 + x,
      y = 7.78,
      z = -96.735;
    const side = Math.sign(x) || 1;
    const dx = -Math.sin(lean),
      dy = Math.cos(lean);
    const style = Math.round(Math.abs(x) * 2) % 3;
    function pose(u, v) {
      return [X + size * (u * dy + v * dx), y + size * (v * dy - u * dx)];
    }
    function limb(a, b, r) {
      const [u, v] = pose(...a),
        [w, h] = pose(...b);
      stamp(
        sleeve,
        bone,
        20,
        (u + w) / 2,
        (v + h) / 2,
        z + 0.145 * size,
        r * size,
        Math.hypot(w - u, h - v) + 0.024,
        r * size,
        0,
        0,
        Math.atan2(w - u, v - h),
      );
    }
    stamp(carved[style], bone, 20, X, y, z, size, size, size, 0, 0, lean);
    const [a, h] = pose(-0.012 * side, 0.9);
    stamp(
      bud,
      bone,
      20,
      a,
      h,
      z + 0.094 * size,
      0.084 * size,
      0.118 * size,
      0.09 * size,
      0,
      -0.24 * side,
    );
    stamp(
      bud,
      lime,
      20,
      a + 0.014 * side * size,
      h + 0.045 * size,
      z + 0.054 * size,
      0.104 * size,
      0.098 * size,
      0.089 * size,
    );
    for (const s of sides) {
      const shoulder = [s * 0.115, 0.736],
        elbow = [s * (x ? 0.226 : 0.249), x ? 0.648 : 0.698];
      const hand = x
        ? s * side < 0
          ? [s * 0.347, style === 1 ? 0.81 : 0.512]
          : [s * 0.104, 0.498]
        : [s * 0.361, 0.808];
      limb(shoulder, elbow, 0.059);
      limb(elbow, hand, 0.043);
      if (!x || style === 1) {
        const [u, v] = pose(...hand);
        stamp(
          wedge,
          bone,
          20,
          u,
          v,
          z + 0.146 * size,
          0.051 * size,
          0.064 * size,
          0.055 * size,
          0,
          0,
          0.519 * s,
        );
      }
      const [a, h] = pose(s * 0.168, 0.389);
      stamp(
        wedge,
        marble,
        20,
        a,
        h,
        z + 0.052 * size,
        0.045 * size,
        0.342 * size,
        0.057 * size,
        0,
        0,
        lean + 0.11 * s,
      );
    }
  }
  // Carved swags beneath the corner bays, above the service entrances.
  const relief = new T.RingGeometry(0.261, 0.379, 10, 1, Math.PI, Math.PI);
  const slope = Math.atan2(2.29, 7.7);
  for (const s of sides) {
    for (const [x, h, a] of [
      [0.82, 1.26, -0.24],
      [1.99, 1.09, 0.204],
      [2.6, 1.033, -0.22],
      [3.592, 0.875, 0.474],
      [4.15, 0.744, -0.617],
    ])
      figure(x * s, h, a * s);
    box(
      lime,
      20,
      102 + s * 3.84,
      8.714,
      -96.644,
      8.09,
      0.11,
      0.265,
      0,
      0,
      -s * slope,
    );
    box(
      bone,
      20,
      102 + s * 3.84,
      8.875,
      -96.86,
      8.28,
      0.135,
      0.96,
      0,
      0,
      -s * slope,
    );
    for (let k = 1; k < 22; k++) {
      const d = k * 0.348;
      stamp(
        underside,
        bone,
        20,
        102 + s * d,
        9.681 - (d * 2.29) / 7.7,
        -96.69,
        0.139,
        0.161,
        0.21,
        0,
        0,
        -s * slope,
      );
    }
    // Two banking standards mounted to the outer returns.
    const pennant = 102 + 6.99 * s;
    stamp(underside, iron, 8, pennant, 4.91, -98.913, 0.085, 0.129, 1.37);
    box(amber, 8, pennant, 4.857, -98.282, 1.083, 0.064, 0.083);
    box(amber, 8, pennant, 2.757, -98.282, 0.988, 0.064, 0.079);
    for (const side of sides) {
      art(
        "post",
        pennant,
        3.803,
        -98.282 + 0.014 * side,
        0.953,
        2.071,
        side > 0 ? 0 : Math.PI,
      );
      stamp(
        relief,
        bone,
        20,
        102 + s * 7.564,
        6.309,
        -104 + side * 0.596,
        1.368,
        1.416,
        1,
        0,
        s * half,
      );
      stamp(
        ornament,
        bone,
        20,
        102 + s * 7.576,
        6.254,
        -104 + side * 0.596,
        0.238,
        0.262,
        0.22,
        0,
        s * half,
      );
      stamp(
        ornament,
        bone,
        20,
        102 + s * 7.571,
        6.305,
        -104 + side * 1.16,
        0.22,
        0.191,
        0.16,
        0,
        s * half,
      );
    }
    stamp(
      underside,
      lime,
      20,
      102 + s * 7.54,
      6.415,
      -104,
      2.946,
      0.093,
      0.254,
      0,
      s * half,
    );
    for (let k = 0; k < 4; k++) {
      const span = 5.01 + k * 0.367;
      stamp(
        wedge,
        bone,
        20,
        102 + s * span,
        7.852,
        -96.641,
        0.394,
        0.28 - k * 0.05,
        0.139,
        0,
        0,
        -s * 0.212,
      );
    }
    box(bone, 20, 102 + 7.16 * s, 3.41, -99.73, 0.72, 6.34, 0.61);
    box(lime, 20, 102 + 7.16 * s, 0.526, -99.69, 0.875, 0.994, 0.85);
    box(iron, 8, 102 + 1.658 * s, 1.555, -100.117, 0.173, 3.11, 0.479);
    box(amber, 8, 102 + 1.624 * s, 1.532, -99.847, 0.057, 3.063, 0.097);
    post(bronze, 8, 102 + 1.868 * s, 2.043, -99.861, 0.195, 0.707, 0.24);
    post(bulb, 9, 102 + 1.868 * s, 2.067, -99.731, 0.159, 0.519, 0.063);
    for (const d of sides) {
      const side = 102 + 7.48 * s;
      box(iron, 8, side, 1.53, -104 + d * 1.285, 0.366, 3.06, 0.152);
      if (d === 1) box(lime, 20, side, 3.212, -104, 0.595, 0.342, 3.181);
      panel(
        verde,
        3,
        102 + 7.522 * s,
        4.941,
        -104 + 2.056 * d,
        2.27,
        2.598,
        0,
        s * half,
      );
      for (let j of [-1, 0, 1])
        panel(
          bone,
          20,
          102 + 7.543 * s,
          4.941,
          -104 + 2.056 * d + 0.619 * j,
          0.049,
          2.639,
          0,
          s * half,
        );
    }
  }
  figure(0, 1.807, 0);
  box(bone, 20, 102, 7.779, -96.595, 1.083, 0.083, 0.302);
  for (const y of [6.723, 7.298, 7.463])
    stamp(
      horizontal,
      y === 7.298 ? shadow : bone,
      20,
      102,
      y,
      -96.835,
      15.422,
      0.048,
      0.197,
    );
  for (const s of sides)
    for (const dx of [4.77, 5.18, 5.59]) {
      stamp(
        wedge,
        shadow,
        20,
        102 + dx * s,
        7.011,
        -96.899,
        0.193,
        0.186,
        0.082,
      );
      stamp(
        wedge,
        bone,
        20,
        102 + dx * s,
        7.011,
        -96.849,
        0.152,
        0.157,
        0.088,
        0,
        0,
        0.755,
      );
    }
  // Thin ceiling ribs and recessed sockets set into the arcade soffit.
  for (let j = -2; j <= 2; j++) {
    const x = 102 + j * 2.38;
    panel(0xe0d1b8, 5, x, 6.556, -98.88, 2.322, 2.601, half);
    stamp(gleam, bronze, 8, x, 6.533, -98.835, 0.244, 0.244, 1, half);
    stamp(gleam, bulb, 9, x, 6.519, -98.835, 0.157, 0.157, 1, half);
    for (const side of sides)
      panel(shadow, 20, x + side * 1.133, 6.546, -98.851, 0.073, 2.605, half);
  }
  box(iron, 8, 102, 3.023, -99.964, 3.518, 0.167, 0.416);
  box(amber, 8, 102, 3.037, -99.748, 3.516, 0.069, 0.056);
  box(bone, 20, 102, 7.704, -96.731, 15.625, 0.145, 0.517);
  for (const a of sides) {
    stamp(
      underside,
      shadow,
      20,
      102 + a * 3.832,
      8.655,
      -96.587,
      7.951,
      0.026,
      0.115,
      0,
      0,
      -a * slope,
    );
    stamp(
      underside,
      bone,
      20,
      102 + a * 3.855,
      8.81,
      -96.637,
      8.129,
      0.054,
      0.218,
      0,
      0,
      -a * slope,
    );
    for (let k = 0; k < 6; k++) {
      const d = 0.555 + k * 0.721;
      stamp(gleam, bronze, 8, 102 + a * d, 7.713, -96.465, 0.049, 0.049);
    }
  }
  for (let j = -21; j <= 21; j++)
    stamp(
      underside,
      bone,
      20,
      102 + 0.349 * j,
      7.401,
      -96.879,
      0.191,
      0.136,
      0.277,
    );
  // Flared acanthus leaves cap each shaft above the tapered neck.
  for (let j = -2.5; j <= 2.5; j++) {
    const x = 102 + 2.38 * j;
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4;
      for (let k = 0; k < 2; k++) {
        const t = a + (k * Math.PI) / 8,
          r = k ? 0.348 : 0.397;
        stamp(
          ornament,
          k ? lime : marble,
          20,
          x + r * Math.sin(t),
          k ? 6.184 : 6.343,
          -97.89 + r * Math.cos(t),
          0.166,
          k ? 0.267 : 0.38,
          0.144,
          0.414,
          t,
        );
      }
    }
    for (const d of sides) {
      stamp(bud, bone, 20, x + d * 0.347, 6.406, -97.534, 0.118, 0.122, 0.09);
      stamp(
        wedge,
        shadow,
        20,
        x + d * 0.347,
        6.406,
        -97.461,
        0.051,
        0.054,
        0.041,
      );
    }
    panel(shadow, 20, x, 0.31, -97.419, 0.893, 0.038);
    if (Math.abs(j) < 1) continue;
    box(lime, 20, x, 0.493, -99.637, 0.276, 0.922, 0.767);
    post(iron, 8, x, 3.513, -99.948, 0.131, 6.02, 0.097);
  }
  for (const s of sides)
    art("nyse", 102 + 7.638 * s, 4.087, -104, 2.744, 0.625, s * half);

  art("exchange", 102, 7.011, -96.88, 8.972, 0.51);
}

// Dealer islands have an octagonal edge, allowing the screens and task
// lights to follow all four work surfaces. All bezels and fittings batch
// with the room. The screens sample the same chart atlas.
function dealer({ b, art, wall }, x, z) {
  const { box, post, stamp } = b,
    panel = plane(b);
  const chamfer = 0.318,
    w = 1.26,
    d = 1.53;
  const polygon = new T.Shape(
    [
      [-w, -d + chamfer],
      [-w + chamfer, -d],
      [w - chamfer, -d],
      [w, -d + chamfer],
      [w, d - chamfer],
      [w - chamfer, d],
      [-w + chamfer, d],
      [-w, d - chamfer],
    ].map(([u, v]) => new T.Vector2(u, v)),
  );
  const body = new T.ExtrudeGeometry(polygon, {
    depth: 1,
    bevelEnabled: false,
  });
  const rail = body.clone();
  const { start, count: sideCount } = body.groups[1];
  for (const [name, attr] of Object.entries(body.attributes)) {
    const begin = attr.itemSize * start;
    rail.setAttribute(
      name,
      new T.BufferAttribute(
        attr.array.slice(begin, begin + sideCount * attr.itemSize),
        attr.itemSize,
      ),
    );
  }
  function shell(tint, k, base, h, scale) {
    stamp(k === 19 ? body : rail, tint, k, x, base, z, scale, scale, h, -half);
  }
  shell(iron, 8, 0.048, 0.168, 0.952);
  shell(oak, 18, 0.207, 0.571, 0.986);
  shell(bronze, 8, 0.75, 0.129, 1);
  shell(ink, 19, 0.868, 0.092, 1.027);
  shell(amber, 8, 0.892, 0.022, 1.039);
  wall(x, z, 2.56, 3.118, 2.52);
  stamp(caps, iron, 8, x, 1.51, z, 0.93, 1.26, 1.44);
  stamp(caps, ink, 8, x, 2.154, z, 1.811, 0.58, 2.18);
  for (const h of [1.899, 2.404])
    box(h < 2 ? 0xace4eb : amber, h < 2 ? 9 : 8, x, h, z, 1.839, 0.038, 2.214);
  const mast = new T.CylinderGeometry(0.046, 0.046, 1, 6, 1, true);
  // Paired brushed supports carry a shallow secondary ring above each post.
  for (const q of sides) {
    stamp(mast, pewter, 8, x + 0.508 * q, 2.675, z, 0.96, 0.603, 0.96);
    stamp(guides, bronze, 8, x + 0.503 * q, 2.982, z, 0.143, 0.087, 1.096);
  }
  stamp(lower, iron, 8, x, 2.956, z, 1.233, 0.139, 1.231);
  stamp(laptop, bronze, 8, x, 3.033, z, 1.252, 0.035, 1.254);
  box(iron, 8, x, 2.711, z, 0.893, 0.49, 0.876);
  // Wireways below the quotation ring, broken up by brass clamps.
  for (const edge of sides) {
    stamp(caps, bronze, 8, x + 0.467 * edge, 1.455, z, 0.066, 0.986, 1.489);
    for (const i of sides)
      panel(
        pewter,
        8,
        x + i * 0.297,
        1.721,
        z + edge * 0.724,
        0.133,
        0.135,
        0,
        edge > 0 ? 0 : Math.PI,
      );
  }
  for (let j = 0; j < 4; j++) {
    const yaw = j * half,
      u = Math.cos(yaw),
      v = Math.sin(yaw),
      reach = j % 2 ? w : d;
    const X = (du, a) => x + du * u + a * v,
      Z = (du, a) => z - du * v + a * u;
    function part(tint, k, du, h, a, W, H, D, tilt = 0) {
      stamp(
        h > 1.35 ? lower : buttons,
        tint,
        k,
        X(du, a),
        h,
        Z(du, a),
        W,
        H,
        D,
        tilt,
        yaw,
      );
    }
    const count = j % 2 ? 3 : 2;
    const edge = (j % 2 ? 1.09 : 0.906) + 0.013;
    if (j % 2) art("quotes", X(0, edge), 2.148, Z(0, edge), 1.954, 0.432, yaw);
    else art("nyse", X(0, edge), 2.148, Z(0, edge), 1.633, 0.385, yaw);
    // Three sides of each hood carry canted price boards.
    if (j !== (x > 102 ? 0 : 2)) {
      part(iron, 8, 0, 2.695, 0.493, 0.941, 0.479, 0.154, 0.182);
      art(
        "terminal",
        X(0, 0.575),
        2.681,
        Z(0, 0.575),
        0.876,
        0.385,
        yaw,
        0.182,
      );
    }
    for (let k = 0; k < count; k++) {
      const du = 0.707 * (k - 0.5 * (count - 1)),
        a = reach - 0.49;
      panel(pewter, 8, X(du, a), 0.967, Z(du, a), 0.294, 0.219, -half, yaw);
      stamp(
        strut,
        iron,
        8,
        X(du, a),
        1.232,
        Z(du, a),
        0.072,
        0.518,
        0.082,
        0,
        yaw,
      );
      // Overlapping slim stands, tilted displays and laptop-sized keyboards.
      part(ink, 8, du, 1.398, a + 0.066, 0.682, 0.477, 0.087, -0.114);
      art(
        (k + j + (x > 102 ? 1 : 0)) % 3 === 0 ? "record" : "terminal",
        X(du, a + 0.116),
        1.405,
        Z(du, a + 0.116),
        0.62,
        0.42,
        yaw,
        -0.114,
      );
      panel(
        0xa7ffbd,
        9,
        X(du + 0.291, a + 0.136),
        1.195,
        Z(du + 0.291, a + 0.136),
        0.025,
        0.008,
        0,
        yaw,
      );
      part(iron, 8, du - 0.047, 1.007, a + 0.318, 0.381, 0.054, 0.176, 0.093);
      art(
        "keys",
        X(du - 0.046, a + 0.321),
        1.038,
        Z(du - 0.046, a + 0.321),
        0.363,
        0.158,
        yaw,
        -half + 0.093,
      );
      stamp(
        bud,
        ink,
        19,
        X(du + 0.212, a + 0.317),
        0.981,
        Z(du + 0.212, a + 0.317),
        0.042,
        0.037,
        0.069,
        0,
        yaw + 0.165,
      );
      // Paper tickets and handsets punctuate the repeated screen banks.
      if (k === count - 1) {
        const du2 = du + 0.24;
        panel(
          0xe7dbba,
          14,
          X(du2, a + 0.199),
          0.968,
          Z(du2, a + 0.199),
          0.158,
          0.135,
          -half,
          yaw - 0.211,
        );
        panel(
          red,
          14,
          X(du2, a + 0.183),
          0.971,
          Z(du2, a + 0.183),
          0.102,
          0.015,
          -half,
          yaw - 0.211,
        );
      }
      // Keep the slip behind the counter edge, clear of the visitor aisle.
      if (k === 0) {
        const slip = j % 2 ? -0.322 : -0.419;
        panel(
          0xf3ebd6,
          0,
          X(du + slip, a + 0.243),
          0.969,
          Z(du + slip, a + 0.243),
          0.219,
          0.277,
          -half,
          yaw + 0.137,
        );
        panel(
          navy,
          0,
          X(du + slip - 0.011, a + 0.164),
          0.973,
          Z(du + slip - 0.011, a + 0.164),
          0.186,
          0.041,
          -half,
          yaw + 0.137,
        );
        part(iron, 8, du - 0.252, 1.031, a + 0.114, 0.155, 0.132, 0.259, 0.052);
        part(
          pewter,
          8,
          du - 0.279,
          1.109,
          a + 0.107,
          0.064,
          0.058,
          0.275,
          0.052,
        );
        for (const t of sides)
          stamp(
            bud,
            ink,
            19,
            X(du - 0.278, a + 0.107 + 0.098 * t),
            1.099,
            Z(du - 0.278, a + 0.107 + 0.098 * t),
            0.046,
            0.051,
            0.057,
            0,
            yaw,
          );
      }
    }
  }
}

// The brass bell and clock line up with the Broad Street entrance.
// Shallow walnut bays behind the podium flank two inset price boards.
function floor(ctx) {
  const { b, art, wall } = ctx,
    { post, box, stamp, rod } = b,
    panel = plane(b);
  box(oak, 18, 102, 1.124, -107.583, 14.301, 2.199, 0.186);
  box(amber, 8, 102, 2.245, -107.517, 14.302, 0.084, 0.379);
  box(iron, 8, 102, 2.552, -107.527, 14.297, 0.514, 0.33);
  box(amber, 8, 102, 2.838, -107.52, 14.287, 0.081, 0.389);
  box(verde, 8, 102, 4.648, -107.564, 4.17, 3.528, 0.22);
  panel(0x103a40, 8, 102, 4.655, -107.448, 3.897, 3.28);
  // Raised field, lines of brass beading and an ivory fan behind the bell.
  for (const s of sides) {
    panel(amber, 8, 102 + s * 1.923, 4.664, -107.428, 0.034, 3.162);
    panel(amber, 8, 102, 4.665 + s * 1.551, -107.426, 3.852, 0.035);
    for (let i = 0; i < 3; i++)
      panel(
        bronze,
        8,
        102 + s * (0.948 + 0.31 * i),
        5.368,
        -107.431,
        0.024,
        1.319 - 0.273 * i,
      );
  }
  const dial = new T.RingGeometry(0.657, 0.701, 24);
  stamp(dial, bronze, 8, 102, 5.389, -107.295);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    stamp(
      ornament,
      amber,
      8,
      102 + 0.763 * Math.sin(a),
      5.389 + 0.763 * Math.cos(a),
      -107.376,
      0.059,
      0.116,
      0.094,
      0,
      0,
      -a,
    );
  }
  box(oak, 18, 102, 1.2, -107.102, 4.21, 2.338, 1.107);
  box(bronze, 8, 102, 2.386, -107.096, 4.318, 0.101, 1.22);
  box(navy, 8, 102, 2.739, -106.599, 4.157, 0.842, 0.141);
  art("nyse", 102, 2.729, -106.518, 3.8, 0.81);
  box(amber, 8, 102, 3.195, -106.586, 4.312, 0.098, 0.227);
  wall(102, -107.1, 4.313, 1.214, 3.34);
  const bell = lathe(
    [
      [0.081, 0.405],
      [0.142, 0.372],
      [0.186, 0.293],
      [0.205, 0.096],
      [0.277, 0.009],
      [0.367, -0.044],
      [0.351, -0.091],
      [0.251, -0.06],
    ].reverse(),
    12,
  );
  stamp(bell, amber, 8, 102, 3.82, -107.317);
  const rodPin = new T.CylinderGeometry(0.064, 0.064, 1, 8, 1, true);
  stamp(rodPin, bronze, 8, 102, 4.261, -107.317, 1, 0.188, 1);
  stamp(bud, bronze, 8, 102, 3.672, -107.317, 0.078, 0.086, 0.078);
  for (const side of sides) {
    // Historical exchange rostrum with rail posts, desk microphones and
    // indicator lamps above the walnut apron.
    box(bronze, 8, 102 + side * 0.943, 3.281, -106.642, 0.227, 0.065, 0.148);
    rod(
      iron,
      8,
      [102 + side * 0.94, 3.304, -106.647],
      [102 + side * 1.011, 3.552, -106.693],
      0.019,
      true,
    );
    stamp(
      bud,
      iron,
      19,
      102 + side * 1.018,
      3.566,
      -106.703,
      0.035,
      0.048,
      0.05,
    );
    panel(iron, 8, 102 + side * 1.862, 2.728, -106.495, 0.152, 0.768);
    stamp(gleam, amber, 9, 102 + side * 1.862, 2.905, -106.489, 0.043, 0.043);
    stamp(
      gleam,
      0x83ffb1,
      9,
      102 + side * 1.862,
      2.552,
      -106.489,
      0.043,
      0.043,
    );
  }
  stamp(rodPin, amber, 8, 102, 3.74, -107.317, 0.762, 0.177, 0.762);
  box(amber, 8, 102, 4.375, -107.32, 1.179, 0.103, 0.233);
  box(iron, 8, 102, 3.531, -107.319, 1.384, 0.091, 0.407);
  stamp(vertical, bronze, 8, 102, 5.389, -107.417, 1.434, 1.434, 0.198);
  panel(amber, 8, 102, 5.389, -107.307, 1.261, 1.261);
  art("clock", 102, 5.389, -107.298, 1.18, 1.18);
  // Paneled apron, brass bead and recessed walnut beneath the bell.
  for (const h of [0.186, 2.094])
    box(0x4d2c21, 7, 102, h, -106.507, 4.259, 0.193, 0.128);
  for (let j = -2; j <= 2; j++) {
    const x = 102 + j * 0.784;
    panel(0x47251c, 7, x, 1.149, -106.531, 0.698, 1.531);
    panel(bronze, 8, x, 1.149, -106.517, 0.641, 1.457);
    panel(0x813f26, 18, x, 1.149, -106.495, 0.602, 1.423);
  }
  // A small matching brass seal in the polished floor.
  const plate = new T.CircleGeometry(1, 36);
  stamp(plate, verde, 8, 102, 0.057, -104, 1.245, 1.245, 1, -half);
  stamp(plate, amber, 8, 102, 0.062, -104, 1.202, 1.202, 1, -half);
  stamp(plate, marble, 2, 102, 0.067, -104, 1.148, 1.148, 1, -half);
  const ray = new T.ShapeGeometry(
    new T.Shape([
      new T.Vector2(-0.152, 0.198),
      new T.Vector2(0, 1.084),
      new T.Vector2(0.152, 0.198),
    ]),
  );
  for (let k = 0; k < 12; k++)
    stamp(
      ray,
      k % 2 ? bronze : verde,
      8,
      102,
      0.073,
      -104,
      1,
      k % 2 ? 0.733 : 1,
      1,
      -half,
      (k * Math.PI) / 6,
    );
  stamp(plate, amber, 8, 102, 0.079, -104, 0.297, 0.297, 1, -half);
  // Skylight framing, steel rafters and warm strip lamps below the gallery.
  for (const s of sides) {
    panel(bone, 5, 102 + 5.811 * s, 6.624, -104, 2.618, 7.356, half);
    panel(bone, 5, 102, 6.625, -104 + 2.806 * s, 8.976, 1.605, half);
    box(verde, 8, 102 + 4.525 * s, 6.49, -104, 0.156, 0.266, 4.28);
    box(verde, 8, 102, 6.49, -104 + s * 2.011, 9.13, 0.274, 0.171);
    box(bulb, 9, 102, 6.342, -104 + s * 2.011, 8.973, 0.035, 0.113);
    box(amber, 8, 102, 6.529, -104 + s * 3.466, 14.12, 0.154, 0.204);
    // Two mirror-polished brass seams mark the central aisle.
    for (const dx of [2.103, 2.241, 6.57])
      panel(
        dx === 2.241 ? amber : verde,
        8,
        102 + dx * s,
        0.055,
        -103.977,
        dx === 2.241 ? 0.03 : 0.107,
        7.36,
        -half,
      );
    for (const h of [3.178, 6.248]) {
      box(bronze, 8, 102 + 7.016 * s, h, -104, 0.124, 0.138, 2.828);
    }
    const X = 102 + s * 4.65;
    box(iron, 8, X, 4.54, -107.587, 3.855, 1.613, 0.16);
    // Small recessed market ribbon under the exchange gallery.
    art("ticker", X, 2.557, -107.343, 4.233, 0.312);
    panel(verde, 8, X, 5.834, -107.628, 3.629, 0.604);
    for (const d of sides) {
      const u = X + d * 1.254;
      panel(bronze, 8, u, 5.838, -107.605, 0.783, 0.458);
      panel(ink, 8, u, 5.838, -107.596, 0.734, 0.415);
      art("record", u, 5.838, -107.588, 0.674, 0.357);
    }
    art("nyse", X, 5.831, -107.583, 1.46, 0.319);
    art("quotes", X, 4.54, -107.496, 3.6, 1.4);
    box(amber, 8, X, 5.392, -107.604, 3.96, 0.116, 0.225);
    box(bronze, 8, X, 3.68, -107.579, 3.966, 0.128, 0.224);
    box(bulb, 9, X, 3.603, -107.571, 3.68, 0.029, 0.171);
    box(bronze, 8, 102 + s * 0.526, 3.965, -107.317, 0.087, 0.88, 0.099);
    for (const dx of [2.19, 6.858]) {
      post(marble, 2, 102 + s * dx, 3.341, -107.419, 0.428, 6.5, 0.361);
      box(amber, 8, 102 + s * dx, 5.984, -107.41, 0.572, 0.286, 0.515);
      box(iron, 8, 102 + s * dx, 3.548, -107.212, 0.24, 0.659, 0.194);
      post(bulb, 9, 102 + s * dx, 3.547, -107.113, 0.182, 0.575, 0.112);
    }
    for (let dx of [1.031, 1.661]) {
      box(amber, 8, 102 + dx * s, 4.386, -107.222, 0.555, 0.036, 0.078);
      post(amber, 8, 102 + dx * s, 3.892, -107.26, 0.042, 1.702, 0.05);
      panel(red, 14, 102 + dx * s, 3.744, -107.211, 0.509, 1.21);
      art("flag", 102 + dx * s, 3.821, -107.192, 0.465, 1.016);
      panel(amber, 8, 102 + dx * s, 3.209, -107.181, 0.509, 0.047);
    }
    for (const t of sides) {
      const wing = 102 + s * 7.042,
        z = -104 + t * 2.498;
      box(oak, 18, wing, 1.035, z, 0.247, 1.978, 2.174);
      box(amber, 8, wing, 2.059, z, 0.337, 0.087, 2.235);
      panel(
        0x98b9be,
        17,
        wing - s * 0.023,
        4.306,
        z,
        2.059,
        4.048,
        0,
        -s * half,
      );
      for (let dz of [-0.613, 0, 0.613])
        panel(
          verde,
          8,
          wing - s * 0.083,
          4.306,
          z + dz,
          0.067,
          4.158,
          0,
          -s * half,
        );
      for (let h of [2.388, 3.55, 4.61, 5.658, 6.355])
        stamp(
          horizontal,
          verde,
          8,
          wing - s * 0.067,
          h,
          z,
          2.102,
          0.071,
          0.095,
          0,
          -s * half,
        );
    }
    // Pocket doors and the iron grid behind the flag.
    const warp = 102 + 4.56 * s;
    for (let dx = -3; dx <= 3; dx++)
      panel(
        verde,
        8,
        warp + dx * 0.786,
        3.683,
        -100.432,
        0.068,
        5.357,
        0,
        Math.PI,
      );
    for (let k = 0; k < 6; k++)
      stamp(
        horizontal,
        verde,
        8,
        warp,
        1.218 + k * 1.014,
        -100.408,
        5.304,
        0.058,
        0.064,
        0,
        Math.PI,
      );
    box(oak, 18, warp, 0.604, -100.415, 5.404, 1.141, 0.173);
    box(amber, 8, warp, 1.223, -100.405, 5.546, 0.079, 0.197);
    box(oak, 18, 102 + 1.789 * s, 3.198, -100.437, 0.349, 6.264, 0.229);
    // The side doors have their own view across the room. Keep the
    // matching bronze grilles overhead and out of this lane.
    const doorX = 102 + 7.121 * s;
    panel(0x80aab1, 17, doorX, 4.734, -104, 2.393, 2.721, 0, -s * half);
    for (let k = -2; k <= 2; k++)
      panel(
        verde,
        8,
        doorX - 0.096 * s,
        4.734,
        -104 + k * 0.445,
        0.062,
        2.814,
        0,
        -s * half,
      );
    for (let h of [3.412, 4.323, 5.197, 6.102])
      stamp(
        horizontal,
        verde,
        8,
        doorX - 0.076 * s,
        h,
        -104,
        2.474,
        0.065,
        0.086,
        0,
        -s * half,
      );
    dealer(ctx, 102 + s * 4.22, -103.8);
    // Trading standards hang from the existing iron trusses. Two faces so
    // the lettering reads correctly from either side of the floor.
    for (const sign of sides) {
      const x = 102 + s * 5.824,
        z = -104 + sign * 1.952;
      box(iron, 8, x, 5.881, z, 1.013, 0.067, 0.082);
      box(pewter, 8, x, 3.781, z, 0.947, 0.042, 0.061);
      for (const side of sides)
        art(
          "post",
          x,
          4.833,
          z + side * 0.011,
          0.914,
          2.081,
          side > 0 ? 0 : Math.PI,
        );
    }
  }
  for (let t = 0; t < 9; t++)
    stamp(
      guides,
      verde,
      8,
      102 + (t - 4) * 0.991,
      6.538,
      -104,
      0.064,
      0.145,
      4.085,
    );
  for (let j = -2; j <= 2; j++)
    stamp(
      horizontal,
      verde,
      8,
      102,
      6.516,
      -104 + j * 0.668,
      9.051,
      0.075,
      0.056,
    );
  for (let j = -1; j <= 1; j++) {
    const z = -104 + 1.952 * j;
    box(iron, 8, 102, 5.999, z, 14.296, 0.139, 0.131);
    for (let k = -7; k < 7; k++) {
      stamp(
        strut,
        pewter,
        8,
        102.5 + k,
        6.244,
        z,
        1.113,
        0.061,
        0.06,
        0,
        0,
        k % 2 ? -0.386 : 0.386,
      );
      if (k % 2 === 0)
        stamp(bud, bronze, 8, 102 + k, 6.042, z, 0.074, 0.074, 0.057);
    }
    for (const s of sides) {
      stamp(lower, iron, 8, 102 + 4.22 * s, 5.787, z, 2.876, 0.164, 0.39);
      panel(bulb, 9, 102 + 4.22 * s, 5.685, z, 2.734, 0.282, half);
      for (const d of sides)
        stamp(
          gleam,
          bulb,
          9,
          102 + s * (5.76 + 0.624 * d),
          6.579,
          z,
          0.119,
          0.119,
          1,
          half,
        );
    }
  }
  box(verde, 8, 102, 4.607, -100.415, 3.211, 2.811, 0.178);
  art("nyse", 102, 4.534, -100.523, 2.983, 0.668, Math.PI);
}

export function exchange(ctx) {
  skyline(ctx, false);
  shell(ctx, false);
  ctx.batch("core", "New York Stock Exchange · marble arcade");
  colonnade(ctx);
  ctx.batch("dress", "Broad Street · Integrity and the Arts");
  floor(ctx);
  ctx.batch("room", "Trading floor · opening bell, dealing posts and skylight");
  skyline(ctx, true);
  shell(ctx, true);
  ctx.batch("far", "Wall Street · distant skyline");
}
