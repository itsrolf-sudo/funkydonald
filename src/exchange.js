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
        for (let m = -3; m <= 3; m++) {
          const t = 0.388 * m;
          panel(
            amber,
            8,
            x + u * 0.383 * Math.sin(t) + v * (mid + 0.058),
            2.263 + 0.109 * Math.cos(t),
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
          box(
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
          post(iron, 8, centerX, 1.32, centerZ, 0.09, 1.713, 0.123, 0, yaw);
          face(m, 2.349, 0.183, span * 0.5 - 1.756, 0.387, verde, 8);
          face(m, 2.434, 0.191, span * 0.5 - 1.844, 0.029, amber, 8);
          face(m, 2.202, 0.191, span * 0.5 - 1.844, 0.025, amber, 8);
          face(1.071 * s, 1.776, 0.068, 0.164, 0.685, iron, 8);
          face(1.071 * s, 1.788, 0.079, 0.114, 0.496, bulb, 9);
        }
        face(0, 1.17, 0.043, 0.065, 2.23, amber, 8);
        face(0, 2.46, 0.041, 1.85, 0.37, bronze, 8);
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
      for (const y of [3.25, h - 0.85]) face(0, y, 0.066, span, 0.16, edge, 20);
      // A few continuous terra-cotta or limestone fins give the distant
      // striped rhythm real silhouettes under grazing light.
      for (const s of sides) {
        const offset = s * (tall ? 0.174 : 0.243) * span;
        post(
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
// Narrow concave channels across the shaft catch a moving sun without
// an alpha decal. Both ends tuck into the base and capital profiles.
function flutedShaft() {
  const g = lathe(
    [
      [0.33, 0.379],
      [0.28, 5.99],
    ],
    64,
  );
  const { position, normal } = g.attributes;
  for (let i = 0; i < position.count; i++) {
    const a = ((i % 65) * Math.PI) / 32,
      s = Math.sin(a),
      c = Math.cos(a);
    const r = (i < 65 ? 0.33 : 0.28) - [0, 0.017, 0.023, 0.017][(i % 65) % 4];
    const slope = [0, 0.41, 0, -0.41][(i % 65) % 4];
    position.setX(i, r * s);
    position.setZ(i, r * c);
    normal.setXYZ(i, s + slope * c, 0.009, c - slope * s);
  }
  return g;
}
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
    : flutedShaft();
  const plinth = lathe(
    [
      [0.42, 0.27],
      [0.42, 0.34],
      [0.29, 0.44],
    ],
    12,
  );
  const capital = lathe(
    [
      [0.26, 5.935],
      [0.312, 6],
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
      box(lime, 20, x, 1.078, -108.078, 1.408, 0.14, 0.169);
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
  art("usa", 102, 4.92, -99.86, 10.1, 3.48);
  // The animated LED face is a shared game object that remains centered here.
  if (!far) box(ink, 8, 102, 6.27, -97.471, 13.84, 0.66, 0.177);
}

// Broad Street facade. The shallow statuary and the soffit of the raking
// cornice stand proud of the tympanum to cast their own relief in daylight.
function colonnade({ b, art }) {
  const { box, post, stamp } = b,
    panel = plane(b);
  const bud = new T.IcosahedronGeometry(1),
    sleeve = new T.CylinderGeometry(0.78, 1, 1, 6, 1, true),
    robe = lathe(
      [
        [0.255, 0.004],
        [0.158, 0.42],
        [0.129, 0.57],
        [0.19, 0.749],
        [0.067, 0.81],
      ],
      9,
    );
  function figure(x, size, lean) {
    const X = 102 + x,
      y = 7.78,
      z = -96.707;
    stamp(robe, bone, 20, X, y, z, size, size, size * 0.64, 0, 0, lean);
    const dx = -Math.sin(lean) * size,
      dy = Math.cos(lean) * size;
    stamp(
      bud,
      bone,
      20,
      X + dx * 0.89,
      y + dy * 0.89,
      z + 0.02,
      0.086 * size,
      0.122 * size,
      0.091 * size,
    );
    stamp(
      bud,
      lime,
      20,
      X + dx * 0.887,
      y + dy * 0.923,
      z - 0.004,
      0.114 * size,
      0.102 * size,
      0.091 * size,
    );
    // Small folds dissolve into the lower hem of the drapery.
    for (let k = -2; k <= 2; k++)
      stamp(
        sleeve,
        marble,
        20,
        X + dx * 0.29 + 0.068 * k * size,
        y + dy * 0.265,
        z + 0.104 * size,
        0.032 * size,
        0.505 * size,
        0.031 * size,
        0,
        0,
        lean + 0.127 * k,
      );
    for (const s of sides) {
      const offset = x === 0 ? 0.33 : x * s < 0 ? 0.26 : 0.18;
      stamp(
        sleeve,
        bone,
        20,
        X + dx * 0.697 + s * 0.221 * size,
        y + dy * 0.704,
        z + 0.061 * size,
        0.069 * size,
        0.258 * size,
        0.081 * size,
        0,
        0,
        s * (x === 0 ? 1.32 : 0.73),
      );
      stamp(
        sleeve,
        bone,
        20,
        X + dx * 0.7 + s * offset * size,
        y + dy * (x === 0 ? 0.727 : 0.56),
        z + 0.078 * size,
        0.044 * size,
        0.207 * size,
        0.055 * size,
        0,
        0,
        s * (x === 0 ? -1.11 : 1.24),
      );
    }
  }
  const slope = Math.atan2(2.29, 7.7);
  for (const s of sides) {
    for (const [x, h, a] of [
      [1.07, 1.43, 0.14],
      [1.93, 1.185, -0.162],
      [2.79, 1.033, 0.29],
      [3.54, 0.74, -0.43],
      [4.33, 0.68, 0.62],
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
      post(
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
  figure(0, 1.837, 0);
  box(iron, 8, 102, 3.023, -99.964, 3.518, 0.167, 0.416);
  box(amber, 8, 102, 3.037, -99.748, 3.516, 0.069, 0.056);
  box(bone, 20, 102, 7.704, -96.731, 15.625, 0.145, 0.517);
  for (let j = -21; j <= 21; j++)
    post(bone, 20, 102 + 0.349 * j, 7.401, -96.879, 0.191, 0.136, 0.277);
  // Flared acanthus leaves cap each shaft above the tapered neck.
  for (let j = -2.5; j <= 2.5; j++) {
    const x = 102 + 2.38 * j;
    for (let i = 0; i < 10; i++) {
      const a = Math.PI * i * 0.2;
      stamp(
        bud,
        marble,
        20,
        x + 0.365 * Math.sin(a),
        6.32,
        -97.89 + 0.365 * Math.cos(a),
        0.117,
        0.241,
        0.095,
        0.472,
        a,
      );
    }
    if (Math.abs(j) < 1) continue;
    box(lime, 20, x, 0.493, -99.637, 0.276, 0.922, 0.767);
    post(iron, 8, x, 3.513, -99.948, 0.131, 6.02, 0.097);
  }
  for (const s of sides)
    art("nyse", 102 + 7.638 * s, 4.087, -104, 2.744, 0.625, s * half);

  art("exchange", 102, 7.011, -96.88, 7.95, 0.52);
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
  function shell(tint, k, base, h, scale) {
    stamp(body, tint, k, x, base, z, scale, scale, h, -half);
  }
  shell(iron, 8, 0.048, 0.168, 0.952);
  shell(oak, 18, 0.207, 0.571, 0.986);
  shell(bronze, 8, 0.75, 0.129, 1);
  shell(ink, 19, 0.868, 0.092, 1.027);
  shell(amber, 8, 0.892, 0.022, 1.039);
  wall(x, z, 2.56, 3.118, 2.52);
  box(iron, 8, x, 1.51, z, 0.93, 1.26, 1.44);
  box(ink, 8, x, 2.154, z, 1.811, 0.58, 2.18);
  for (const h of [1.899, 2.404])
    box(h < 2 ? 0xace4eb : amber, h < 2 ? 9 : 8, x, h, z, 1.839, 0.038, 2.214);
  for (let j = 0; j < 4; j++) {
    const yaw = j * half,
      u = Math.cos(yaw),
      v = Math.sin(yaw),
      reach = j % 2 ? w : d;
    const X = (du, a) => x + du * u + a * v,
      Z = (du, a) => z - du * v + a * u;
    function part(tint, k, du, h, a, W, H, D, tilt = 0) {
      box(tint, k, X(du, a), h, Z(du, a), W, H, D, tilt, yaw);
    }
    const count = j % 2 ? 3 : 2;
    const edge = (j % 2 ? 1.09 : 0.906) + 0.013;
    if (j % 2) art("quotes", X(0, edge), 2.148, Z(0, edge), 1.954, 0.432, yaw);
    else art("nyse", X(0, edge), 2.148, Z(0, edge), 1.633, 0.385, yaw);
    for (let k = 0; k < count; k++) {
      const du = 0.707 * (k - 0.5 * (count - 1)),
        a = reach - 0.49;
      part(iron, 8, du, 0.976, a, 0.32, 0.038, 0.204);
      post(iron, 8, X(du, a), 1.232, Z(du, a), 0.064, 0.518, 0.082, 0, yaw);
      // Overlapping slim stands, tilted displays and laptop-sized keyboards.
      part(ink, 8, du, 1.398, a + 0.066, 0.682, 0.477, 0.087, -0.114);
      art(
        "terminal",
        X(du, a + 0.116),
        1.405,
        Z(du, a + 0.116),
        0.62,
        0.42,
        yaw,
        -0.114,
      );
      part(0xa7ffbd, 9, du + 0.291, 1.195, a + 0.136, 0.025, 0.008, 0.019);
      part(iron, 8, du - 0.047, 1.007, a + 0.318, 0.381, 0.054, 0.176, 0.093);
      panel(
        pewter,
        8,
        X(du - 0.046, a + 0.32),
        1.038,
        Z(du - 0.046, a + 0.32),
        0.348,
        0.127,
        -half + 0.093,
        yaw,
      );
      for (let t = -1; t <= 1; t++)
        panel(
          iron,
          8,
          X(du - 0.046, a + 0.32 + 0.034 * t),
          1.042 - 0.003 * t,
          Z(du - 0.046, a + 0.32 + 0.034 * t),
          0.334,
          0.021,
          -half + 0.093,
          yaw,
        );
      part(ink, 19, du + 0.212, 0.987, a + 0.317, 0.071, 0.059, 0.099);
      // Rotated deal tickets, binder strips and phone handsets
      // break up the otherwise identical workstations.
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
    16,
  );
  stamp(bell, amber, 8, 102, 3.82, -107.317);
  b.pin(bronze, 8, 102, 4.261, -107.317, 0.069, 0.188, 0.069);
  b.pin(amber, 8, 102, 3.74, -107.317, 0.078, 0.177, 0.078);
  box(amber, 8, 102, 4.375, -107.32, 1.179, 0.103, 0.233);
  box(iron, 8, 102, 3.531, -107.319, 1.384, 0.091, 0.407);
  box(bronze, 8, 102, 5.389, -107.417, 1.402, 1.402, 0.198);
  box(amber, 8, 102, 5.389, -107.363, 1.291, 1.291, 0.105);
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
        post(verde, 8, wing - s * 0.054, 4.306, z + dz, 0.075, 4.158, 0.057);
      for (let h of [2.388, 3.55, 4.61, 5.658, 6.355])
        box(verde, 8, wing - s * 0.067, h, z, 0.095, 0.071, 2.102);
    }
    // Pocket doors and the iron grid behind the flag.
    const warp = 102 + 4.56 * s;
    for (let dx = -3; dx <= 3; dx++)
      post(verde, 8, warp + dx * 0.786, 3.683, -100.397, 0.06, 5.357, 0.06);
    for (let k = 0; k < 6; k++)
      box(verde, 8, warp, 1.218 + k * 1.014, -100.408, 5.304, 0.058, 0.064);
    box(oak, 18, warp, 0.604, -100.415, 5.404, 1.141, 0.173);
    box(amber, 8, warp, 1.223, -100.405, 5.546, 0.079, 0.197);
    box(oak, 18, 102 + 1.789 * s, 3.198, -100.437, 0.349, 6.264, 0.229);
    // The side doors have their own view across the room. Keep the
    // matching bronze grilles overhead and out of this lane.
    const doorX = 102 + 7.121 * s;
    panel(0x80aab1, 17, doorX, 4.734, -104, 2.393, 2.721, 0, -s * half);
    for (let k = -2; k <= 2; k++)
      post(
        verde,
        8,
        doorX - 0.058 * s,
        4.734,
        -104 + k * 0.445,
        0.071,
        2.814,
        0.062,
      );
    for (let h of [3.412, 4.323, 5.197, 6.102])
      box(verde, 8, doorX - 0.076 * s, h, -104, 0.086, 0.065, 2.474);
    dealer(ctx, 102 + s * 4.22, -103.8);
  }
  for (let t = 0; t < 9; t++)
    box(verde, 8, 102 + (t - 4) * 0.991, 6.538, -104, 0.064, 0.145, 4.085);
  for (let j = -2; j <= 2; j++)
    box(verde, 8, 102, 6.516, -104 + j * 0.668, 9.051, 0.075, 0.056);
  for (let j = -1; j <= 1; j++) {
    const z = -104 + 1.952 * j;
    box(iron, 8, 102, 5.999, z, 14.296, 0.139, 0.131);
    for (let k = -7; k < 7; k++) {
      const rise = k % 2 ? 6.447 : 6.041;
      rod(
        pewter,
        8,
        [102 + k, rise, z],
        [103 + k, 12.488 - rise, z],
        0.053,
        true,
      );
    }
    for (const s of sides) {
      box(iron, 8, 102 + 4.22 * s, 5.787, z, 2.876, 0.164, 0.39);
      box(bulb, 9, 102 + 4.22 * s, 5.685, z, 2.734, 0.054, 0.282);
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
