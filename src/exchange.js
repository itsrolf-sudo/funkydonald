// Federal district, local ground elevation. The arcade and three doors are
// kept at grade so the camera and player can cross the threshold together.
import * as T from "three";
import { tiles } from "./civicTiles.js";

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
const crest = folded([3, 4]);
// Carved highlights only need the front hemisphere on inset reliefs.
const acorn = new T.SphereGeometry(1, 3, 2, 0, Math.PI);

const sill = folded([2, 4]);
const vertical = folded([0, 1, 4]),
  horizontal = folded([2, 3, 4]),
  underside = folded([0, 1, 3, 4]);

// Flat triangular inlays and splayed keystones share an indexed profile.
// Keep the broad face in the same batch as the metalwork around it.
const lancet = new T.ShapeGeometry(
  new T.Shape([
    new T.Vector2(-0.5, -0.5),
    new T.Vector2(0.5, -0.5),
    new T.Vector2(0, 0.5),
  ]),
);
const keyStone = new T.PlaneGeometry();
for (const i of [2, 3])
  keyStone.attributes.position.setX(i, i === 2 ? -0.284 : 0.284);
const bud = new T.SphereGeometry(1, 4, 2);
// Arched shell with one polished ridge. The base is buried in the
// worktop. No bottom surface or coincident trim behind the shell.
const mouse = new T.BufferGeometry();
mouse.setAttribute(
  "position",
  new T.Float32BufferAttribute(
    [
      -0.69, -0.33, -1, 0.69, -0.33, -1, -0.96, -0.33, 0.48, 0.96, -0.33, 0.48,
      -0.63, -0.33, 1, 0.63, -0.33, 1, 0, 0.89, -0.27,
    ],
    3,
  ),
);
mouse.setIndex([0, 6, 1, 1, 6, 3, 3, 6, 5, 5, 6, 4, 4, 6, 2, 2, 6, 0]);
mouse.computeVertexNormals();
const pinLight = new T.CircleGeometry(1, 4);
const gleam = new T.CircleGeometry(1, 6);
const laptop = folded([0, 1, 4, 5, 2]);
const lower = folded([0, 1, 4, 5, 3]);
const caps = folded([0, 1, 4, 5]);
const buttons = folded([0, 1, 2, 4]);

const guides = folded([0, 1, 3]);
const strut = folded([4, 5]);
const web = folded([3, 4, 5]);
const crossbar = folded([2, 3, 4, 5]);
// A folded acanthus leaf, raised along the central vein. Also used for the
// radial marks on the opening bell's clock.
const ornament = new T.BufferGeometry();
ornament.setAttribute(
  "position",
  new T.Float32BufferAttribute(
    [
      0, -0.5, 0, -0.5, 0.134, 0.105, 0, 0.204, 0.69, 0.5, 0.134, 0.105, 0, 0.5,
      0.448,
    ],
    3,
  ),
);
ornament.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]);
ornament.computeVertexNormals();

// The adjacent blocks retain the original collision and mission footprints.
// Tall narrow piers, a different stone palette and setbacks distinguish the
// older limestone, brick and bronze curtain-wall offices.
const lots = [
  [85, -104, 7, 8, 17, 0xba957b, 0xead7bb],
  [85, -113, 8, 8, 23, 0xa8a393, 0xf4e4c6],
  [92, -117, 6, 6, 17, 0xb28c79, 0xdfc9ac],
  [102, -115, 11, 10, 29, 0xa8a6a2, 0xe5dac3],
  [113, -115, 8, 9, 19, 0x8f7168, 0xd6b492],
  [117, -105, 7, 8, 25, 0xa5b4b1, 0xece9d9],
  [118, -95, 7, 9, 19, 0xb09573, 0xdbc9ac],
  [87, -92, 8, 9, 12, 0xb6977e, 0xe5d8bc],
];

// Recessed bays and trim lie in the plane of each high-rise. The primary
// shaft material supplies the individual recessed glass panes.
function skyline({ b, wall, batch }, far) {
  const { box, stamp } = b,
    panel = plane(b);
  const spire = new T.CylinderGeometry(0.04, 0.57, 3.5, 6, 1, true);
  for (const [x, z, w, d, h, tint, edge] of lots) {
    const tier = h > 20,
      peak = h >= 25;
    if (!far) wall(x, z, w, d, h);
    const foot = far ? 0 : 3.1;
    stamp(caps, tint, 23, x, (foot + h) * 0.5, z, w, h - foot, d);
    if (!far) stamp(caps, edge, 15, x, 1.55, z, w, 3.1, d);
    box(edge, 20, x, h + 0.18, z, w + 0.29, 0.36, d + 0.29);
    stamp(
      tier ? caps : laptop,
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
      stamp(
        peak ? caps : laptop,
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
        stamp(strut, amber, 8, x, h + 8.35, z, 0.042, 1.1, 0.042);
      }
    }
  }
  if (far) return;
  batch("towers", "Wall Street · setback skyline");
  for (const [x, z, w, d, h, tint, edge] of lots) {
    const tall = h > 20,
      beauxArts = h === 12 || h === 17 || h === 19;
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
      // The older office blocks have a rusticated two-storey base and
      // a piano nobile behind a continuous sill. The taller towers have
      // patinated stepped fins, inlaid with brass at the crowns.
      const belt = beauxArts ? 5.027 : 6.198;
      const recessed =
        x === 85 && ((h === 17 && j === 2) || (h === 23 && j === 0));
      // Omit storefronts on the mutually facing service walls in
      // the narrow north alley. Keep the masonry and upper windows.
      if (recessed) continue;
      if (!show) {
        face(0, 1.676, 0.028, span - 0.986, 1.72, verde, 3);
        face(0, 0.75, 0.043, span - 0.765, 0.183, shadow, 20);
        // Service casements face the side streets, with paired jambs.
        for (const sign of sides)
          face(sign * 0.17 * span, 1.683, 0.052, 0.083, 1.709, edge, 20);
        face(0, 2.618, 0.043, span - 0.765, 0.152, edge, 20);
        face(0, h - 0.494, 0.061, span, 0.62, edge, 20);
        continue;
      }
      stamp(
        crest,
        edge,
        20,
        x + v * (mid + 0.091),
        belt,
        z + u * (mid + 0.091),
        span,
        0.245,
        0.226,
        0,
        yaw,
      );
      face(0, belt - 0.169, 0.146, span, 0.076, beauxArts ? shadow : verde, 8);
      if (beauxArts) {
        face(0, h - 2.014, 0.056, span, 0.359, edge, 20);

        for (const s of sides) {
          const dx = s * (span * 0.5 - 0.436);
          face(dx, (3.13 + belt) / 2, 0.128, 0.782, belt - 3.13, edge, 15);
          face(dx, belt - 0.342, 0.137, 0.84, 0.148, tint, 20);
        }
      } else {
        for (const s of sides) {
          const dx = s * (span * 0.5 - 0.328);
          face(dx, h - 0.243, 0.152, 0.41, 2.298, verde, 8);
          face(dx, h - 0.162, 0.164, 0.182, 1.761, amber, 8);
        }
      }
      face(0, 1.46, 0.021, span - 0.72, 2.64, iron, 8);
      face(0, 1.45, 0.026, span - 0.98, 2.44, glass, 3);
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
      {
        // Bronze sunburst transoms, recessed frames and low shop lamps.
        for (let m = -2; m <= 2; m++) {
          const t = 0.573 * m;
          stamp(
            lancet,
            amber,
            8,
            x + u * 0.383 * Math.sin(t) + v * (mid + 0.058),
            2.382 + 0.109 * Math.cos(t),
            z - v * 0.383 * Math.sin(t) + u * (mid + 0.058),
            0.101,
            0.261,
            1,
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
            sill,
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
          face(
            m,
            2.349,
            0.183,
            span * 0.5 - 1.756,
            0.387,
            beauxArts ? 0x3d2a21 : verde,
            8,
          );
          if (beauxArts) {
            // Splayed keys in the limestone spring over the shop windows.
            stamp(
              keyStone,
              edge,
              20,
              x + u * m + v * (mid + 0.199),
              2.586,
              z - v * m + u * (mid + 0.199),
              0.267,
              0.446,
              1,
              0,
              yaw,
            );
          } else {
            stamp(
              keyStone,
              bronze,
              8,
              x + u * m + v * (mid + 0.198),
              2.405,
              z - v * m + u * (mid + 0.198),
              0.221,
              0.243,
              1,
              0,
              yaw,
            );
          }
          face(m, 2.202, 0.191, span * 0.5 - 1.844, 0.025, amber, 8);
          face(1.071 * s, 1.776, 0.068, 0.164, 0.685, iron, 8);
          face(1.071 * s, 1.788, 0.079, 0.114, 0.496, bulb, 9);
        }
        face(0, 1.17, 0.043, 0.065, 2.23, amber, 8);
        face(
          0,
          2.427,
          0.041,
          1.85,
          0.378,
          beauxArts ? 0x42261d : 0x0b302e,
          beauxArts ? 7 : 8,
        );
        // Enamel door plates sit under the sunburst. The stone banks
        // have a deep green kick plate and the dark towers have brass.
        face(0, 0.163, 0.055, 1.654, 0.19, beauxArts ? verde : bronze, 8);
        face(0, 0.267, 0.064, 1.671, 0.02, amber, 8);
        if (!beauxArts) {
          // The patinated brass valance shades the shop glazing.
          face(0, 2.589, 0.662, 2.882, 0.108, iron, 8);
          face(0, 2.547, 0.675, 2.908, 0.018, bronze, 8);
        }
        face(0, 2.224, 0.052, 1.82, 0.057, amber, 8);

        for (const s of sides) {
          face(s * 0.84, 1.16, 0.05, 0.064, 2.26, amber, 8);
          face(s * 0.161, 1.09, 0.057, 0.036, 0.51, amber, 8);
        }
        // Canopy lies inside the lot sidewalk, well above eye level.
        stamp(
          underside,
          beauxArts ? 0x133347 : verde,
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
        if (beauxArts) {
          // The valance and suspension wires meet the masonry
          // belt above the glazed entry.
          face(0, 2.566, 0.659, 2.894, 0.103, 0x1e293b, 14);
          for (const e of sides)
            panel(
              bronze,
              8,
              x + u * 1.26 * e + v * (mid + 0.356),
              2.927,
              z - v * 1.26 * e + u * (mid + 0.356),
              0.032,
              0.596,
              -0.97,
              yaw,
            );
        }
      }
      face(0, 2.911, 0.07, span, 0.18, shadow, 20);
      face(0, h - 0.48, 0.05, span, 0.58, edge, 20);
      {
        // Profiled spandrels and vertical bronze ribs below the setbacks.
        for (const side of sides) {
          const dx = side * (span * 0.5 - 0.74);
          face(dx, h - 0.49, 0.081, 0.548, 0.332, verde, 8);
          stamp(
            lancet,
            beauxArts ? edge : bronze,
            8,
            x + u * dx + v * (mid + 0.092),
            h - 0.47,
            z - v * dx + u * (mid + 0.092),
            0.346,
            0.244,
            1,
            0,
            yaw,
            Math.PI,
          );
        }
        if (tall) face(0, h - 1.138, 0.045, span - 0.87, 0.14, verde, 8);
      }
      // The projecting belt already covers the sill at 3.25 m.
      face(0, h - 0.85, 0.066, span, 0.16, edge, 20);
      // A few continuous terra-cotta or limestone fins give the distant
      // striped rhythm real silhouettes under grazing light.
      for (const s of sides) {
        const offset = s * (tall ? 0.174 : 0.243) * span;
        // Two-tone stepped spandrels tie the corner pilasters into the
        // copper crown. The side facing the alley needs only the reveal.
        face(offset, h - 1.04, 0.146, 0.314, 0.72, verde, 8);
        stamp(
          lancet,
          amber,
          8,
          x + u * offset + v * (mid + 0.153),
          h - 1.084,
          z - v * offset + u * (mid + 0.153),
          0.142,
          0.516,
          1,
          0,
          yaw,
          Math.PI,
        );
        stamp(
          vertical,
          edge,
          tall ? 4 : 15,
          x + u * offset + v * (mid + 0.058),
          h * 0.5 + 1.24,
          z - v * offset + u * (mid + 0.058),
          beauxArts ? 0.365 : 0.172,
          h - 3.92,
          0.16,
          0,
          yaw,
        );
      }
    }
    box(edge, 20, x, 3.12, z, w + 0.32, 0.24, d + 0.32);
    stamp(caps, verde, 8, x, h - 0.09, z, w + 0.22, 0.16, d + 0.22);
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
      [0.278, 5.762],
      [0.462, 6.48],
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
      stamp(caps, lime, 15, bay, 3.375, -100.17, 5.88, 6.75, 0.34);
      wall(bay, -100.17, 5.88, 0.34, 7);
      for (const d of sides) {
        stamp(caps, lime, 15, side, 3.375, -104 + d * 2.53, 0.34, 6.75, 2.38);
        wall(side, -104 + d * 2.53, 0.34, 2.38, 7);
      }
      stamp(lower, lime, 15, side, 4.88, -104, 0.34, 3.74, 2.69);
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
      // The flag and the paired bronze doors screen the centre
      // panes. Continue the steel lattice up each exposed sidelight.
      for (const offset of [0.767, 1.792, 2.273])
        panel(iron, 8, bay + s * offset, 4.86, -99.973, 0.074, 3.108);
      for (let j = 0; j < 4; j++)
        panel(iron, 8, bay + 1.641 * s, 3.42 + 0.916 * j, -99.97, 1.977, 0.05);
      box(lime, 15, 102 + s * 6, 6.85, -104, 3.01, 0.42, 8.08);
      box(lime, 15, 102, 6.85, -104 + s * 3, 9, 0.42, 2.01);
    }
    stamp(lower, lime, 15, 102, 4.875, -100.17, 3.24, 3.75, 0.34);
    wall(102, -100.17, 3.24, 0.34, 3.75, 5);
    stamp(caps, lime, 15, 102, 3.375, -107.83, 15, 6.75, 0.34);
    wall(102, -107.83, 15, 0.34, 7);
    stamp(laptop, marble, 2, 102, -0.054, -102.55, 15, 0.21, 10.9);
    wall(102, -102.5, 15, 11, 0.9, 8.59);
    // Rusticated base and narrow banking windows continue around the
    // service elevation. The two side entrances open onto the same floor.
    stamp(
      horizontal,
      shadow,
      20,
      102,
      0.406,
      -108.05,
      15.09,
      0.8,
      0.186,
      0,
      Math.PI,
    );
    stamp(
      horizontal,
      lime,
      20,
      102,
      6.284,
      -108.064,
      15.14,
      0.163,
      0.19,
      0,
      Math.PI,
    );
    for (let j = -4; j <= 4; j++) {
      const x = 102 + j * 1.611;
      panel(verde, 3, x, 3.45, -108.011, 1.237, 4.677, 0, Math.PI);
      panel(iron, 8, x, 3.45, -108.055, 0.064, 4.669, 0, Math.PI);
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
      stamp(
        horizontal,
        lime,
        20,
        x,
        3.331,
        -104,
        8.035,
        0.152,
        0.296,
        0,
        s * half,
      );
      stamp(
        horizontal,
        bone,
        20,
        x,
        6.365,
        -104,
        8.105,
        0.144,
        0.29,
        0,
        s * half,
      );
      stamp(
        horizontal,
        verde,
        8,
        x,
        4.087,
        -104,
        2.921,
        0.821,
        0.227,
        0,
        s * half,
      );
      stamp(
        horizontal,
        amber,
        8,
        x,
        3.636,
        -104,
        3.058,
        0.065,
        0.246,
        0,
        s * half,
      );
      for (const t of sides) {
        const end = -104 + t * 2.52;
        stamp(
          buttons,
          shadow,
          20,
          x,
          0.351,
          end,
          2.302,
          0.702,
          0.327,
          0,
          s * half,
        );
        panel(iron, 8, x + 0.031 * s, 1.822, end, 1.252, 2.023, 0, s * half);
        panel(verde, 3, x + 0.045 * s, 1.818, end, 1.12, 1.886, 0, s * half);
        stamp(
          horizontal,
          marble,
          20,
          x,
          2.877,
          end,
          1.498,
          0.192,
          0.263,
          0,
          s * half,
        );
        panel(amber, 8, x + s * 0.09, 1.843, end, 0.055, 1.984, 0, s * half);
        stamp(
          underside,
          iron,
          8,
          x + s * 0.143,
          2.176,
          -104 + t * 1.593,
          0.214,
          0.793,
          0.278,
          0,
          s * half,
        );
        post(
          bulb,
          9,
          x + s * 0.271,
          2.202,
          -104 + t * 1.593,
          0.118,
          0.588,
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
      stamp(laptop, lime, 20, x, 0.154, -97.89, 0.928, 0.308, 0.928);
      stamp(lower, bone, 20, x, 6.545, -97.89, 0.976, 0.136, 0.976);
      wall(x, -97.89, 0.832, 0.832, 6.77);
    }
  }
  box(bone, 20, 102, 7.018, -98.68, 15.35, 0.91, 3.55);
  box(lime, 20, 102, 7.57, -98.67, 15.58, 0.227, 3.85);
  stamp(gable, 0xc9b69d, 20, 102, 7.663, front);
  // Keep the broad flag on the distant shell so the red and white
  // stripes remain legible as the ornament group leaves the view.
  if (far) art("flag", 102, 4.92, -99.534, 10.1, 3.48);
  else {
    // A heavy banner pinned at the top, billowing toward the street. Lift
    // its free hem clear of the bronze mullions and the entrance lintel.
    const flag = new T.PlaneGeometry(1, 1, 24, 2);
    const { position, uv } = flag.attributes;
    const [left, top, width, height] = tiles.flag;
    const print = [];
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i),
        v = 1 - uv.getY(i);
      const crest =
        Math.sin(38 * u + v * 1.16) + 0.55 * Math.cos(65 * u - 0.714 * v);
      position.setZ(i, (0.052 + 0.094 * v) * crest);
      position.setY(i, 0.5 - v - 0.018 * Math.sin(u * Math.PI) + 0.004 * crest);
      print.push(
        Math.round(((left + 1 + u * (width - 2)) * 65535) / 1536),
        Math.round(((top + 1 + v * (height - 2)) * 65535) / 1024),
        0,
      );
    }
    flag.userData.print = print;
    flag.computeVertexNormals();
    stamp(flag, 0xffffff, 24, 102, 4.91, -99.535, 10.1, 3.39, 1);
  }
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
  // Stone hair and cloak folds are cut into the tympanum. Their rear
  // hemispheres would be buried inside the relief.
  const curl = new T.SphereGeometry(1, 3, 2, 0, Math.PI);
  function drapery(phase) {
    const steps = phase ? 4 : 5;
    const g = new T.PlaneGeometry(1, 1, steps, 5);
    const p = g.attributes.position;
    for (let j = 0; j < 6; j++)
      for (let k = 0; k <= steps; k++) {
        const w = [0.081, 0.185, 0.123, 0.16, 0.21, 0.261][j];
        const u = (2 * k) / steps - 1;
        const fold = Math.sin(k * 2.83 + j * 0.64 + phase);
        const pleat = (j > 1 ? 0.034 : 0.009) * fold;
        p.setXYZ(
          j * (steps + 1) + k,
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
    // The centre figure wears a mantle gathered in a raised brooch;
    // her neighbours hold a tablet and a scroll at opposing angles.
    if (!x) {
      stamp(
        ornament,
        marble,
        20,
        X,
        y + 0.685 * size,
        z + 0.159 * size,
        0.436,
        0.452,
        0.144,
        0,
        0,
        0.402,
      );
      stamp(
        gleam,
        bone,
        20,
        X - 0.032,
        y + 0.718 * size,
        z + 0.223 * size,
        0.067,
        0.067,
      );
      stamp(
        keyStone,
        bone,
        20,
        X,
        y + 0.967 * size,
        z + 0.149 * size,
        0.21,
        0.099,
        1,
      );
    } else if (size > 1.04) {
      const [px, py] = pose(0.091 * side, 0.478);
      stamp(
        crest,
        marble,
        20,
        px,
        py,
        z + 0.211 * size,
        0.19,
        0.246,
        0.071,
        0,
        0.267 * side,
        lean + 0.359 * side,
      );
    }
    const [a, h] = pose(-0.012 * side, 0.9);
    stamp(
      acorn,
      bone,
      20,
      a,
      h,
      z + 0.094 * size,
      0.088 * size,
      0.118 * size,
      0.09 * size,
      0,
      -0.24 * side,
    );
    stamp(
      curl,
      lime,
      20,
      a + 0.014 * side * size,
      h + 0.045 * size,
      z + 0.054 * size,
      0.11 * size,
      0.116 * size,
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
          acorn,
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
        curl,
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
  const relief = new T.RingGeometry(0.261, 0.379, 7, 1, Math.PI, Math.PI);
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
    stamp(
      horizontal,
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
    // Modillions cast a deep line under the raking cornice. The
    // adjoining fascia closes their upper and rear faces.
    for (let k = 1; k < 20; k++) {
      const d = k * 0.381;
      stamp(
        crest,
        marble,
        20,
        102 + s * d,
        9.681 - (d * 2.29) / 7.7,
        -96.69,
        0.182,
        0.173,
        0.234,
        0,
        0,
        -s * slope,
      );
    }
    // Paired bronze doors behind each side bay. Their kick plates and
    // gilded glazing bars sit behind the portico, outside the clear aisle.
    for (const dx of [3.57, 5.788]) {
      const span = dx < 4 ? 2.066 : 1.682,
        x = 102 + s * dx;
      stamp(underside, iron, 8, x, 1.565, -99.921, span, 3.026, 0.146);
      panel(verde, 8, x, 1.452, -99.838, span - 0.138, 2.598);
      stamp(horizontal, bronze, 8, x, 2.591, -99.796, span, 0.115, 0.147);
      panel(amber, 8, x, 2.669, -99.803, span, 0.033);
      panel(bronze, 8, x, 0.284, -99.824, span - 0.107, 0.233);
      for (const d of sides) {
        const leaf = x + span * 0.229 * d;
        panel(glass, 3, leaf, 1.567, -99.824, 0.416 * span, 1.742);
        panel(bronze, 8, leaf, 1.687, -99.81, 0.413 * span, 0.051);
        panel(amber, 8, x + 0.103 * d, 1.135, -99.793, 0.042, 0.408);
        panel(0x172b2d, 8, leaf, 2.864, -99.834, 0.403 * span, 0.287);
        art("rose", leaf, 2.872, -99.83, 0.267, 0.267);
        for (const tip of sides)
          stamp(
            lancet,
            amber,
            8,
            leaf + tip * 0.209,
            2.864,
            -99.819,
            0.14,
            0.153,
            1,
            0,
            0,
            -half * tip,
          );
      }
    }
    // Splayed brackets and a row of light wells break the deep shadow
    // below the lintel at the main doors.
    stamp(
      vertical,
      bronze,
      8,
      102 + 1.92 * s,
      1.517,
      -99.933,
      0.307,
      3.023,
      0.263,
    );
    stamp(
      underside,
      iron,
      8,
      102 + 1.87 * s,
      2.476,
      -99.728,
      0.329,
      0.093,
      0.298,
    );
    art("rose", 102 + 1.919 * s, 2.744, -99.786, 0.223, 0.223);
    // Two banking standards mounted to the outer returns.
    const pennant = 102 + 6.99 * s;
    stamp(underside, iron, 8, pennant, 5.84, -98.851, 0.085, 0.129, 1.43);
    stamp(crossbar, amber, 8, pennant, 5.787, -98.282, 1.083, 0.064, 0.083);
    stamp(crossbar, amber, 8, pennant, 3.687, -98.282, 0.988, 0.064, 0.079);
    for (const side of sides) {
      art(
        "post",
        pennant,
        4.733,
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
        acorn,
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

    // Raised sill mouldings, rails and bright bars on the bronze doors.
    for (const dx of [3.57, 5.788]) {
      const x = 102 + dx * s,
        w = dx < 4 ? 2.066 : 1.682;
      stamp(crest, shadow, 20, x, 3.098, -99.878, w + 0.146, 0.153, 0.252);
      stamp(crest, marble, 20, x, 3.212, -99.838, w + 0.217, 0.13, 0.345);
      for (const d of sides) {
        const a = x + w * 0.229 * d;
        panel(amber, 8, a, 1.532, -99.803, 0.033, 1.851);
        panel(bronze, 8, a, 0.583, -99.806, 0.43 * w, 0.055);
        panel(bronze, 8, a, 2.462, -99.806, 0.43 * w, 0.06);
        panel(bronze, 8, a, 2.058, -99.806, 0.43 * w, 0.044);
      }
    }

    stamp(caps, iron, 8, 102 + 1.658 * s, 1.555, -100.117, 0.173, 3.11, 0.479);
    stamp(caps, amber, 8, 102 + 1.624 * s, 1.532, -99.847, 0.057, 3.063, 0.097);
    post(bronze, 8, 102 + 1.868 * s, 2.043, -99.776, 0.195, 0.707, 0.24);
    post(bulb, 9, 102 + 1.868 * s, 2.067, -99.656, 0.159, 0.519, 0.063);
    for (const d of sides) {
      const side = 102 + 7.48 * s;
      stamp(caps, iron, 8, side, 1.53, -104 + d * 1.285, 0.366, 3.06, 0.152);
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
  for (const s of sides) {
    // Gilt cap on the pediment's sloping drip rail catches sunset.
    stamp(
      crest,
      0xfbe9b8,
      20,
      102 + s * 3.84,
      8.891,
      -96.371,
      8.192,
      0.049,
      0.054,
      0,
      0,
      -s * slope,
    );
    // Shallow scales of justice suspended from Integrity’s hands.
    const arm = 102 + s * 0.653;
    panel(shadow, 20, arm, 9.121, -96.44, 0.023, 0.234);
    stamp(ornament, bone, 20, arm, 9.002, -96.441, 0.284, 0.09, 0.09);
  }
  figure(0, 1.807, 0);
  stamp(sill, bone, 20, 102, 7.779, -96.595, 1.083, 0.083, 0.302);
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
  for (const s of sides) {
    // Narrow panels under the cornice read as a turned fascia
    // outside the marble columns from the pavement below.
    const flank = 102 + s * 7.124;
    panel(shadow, 20, flank, 7.01, -96.868, 0.45, 0.458);
    panel(lime, 20, flank, 7.01, -96.856, 0.409, 0.416);
    stamp(ornament, bone, 20, flank, 7.012, -96.843, 0.218, 0.319, 0.123);
    // The corner blocks carry the frieze around the return,
    // with a rosette on the axis of the inner pilaster.
    const returnX = 102 + s * 7.693;
    panel(shadow, 20, returnX, 7.03, -98.624, 2.946, 0.526, 0, s * half);
    panel(
      marble,
      20,
      returnX + s * 0.008,
      7.03,
      -98.624,
      2.9,
      0.475,
      0,
      s * half,
    );
    art("rose", returnX + s * 0.018, 7.031, -98.624, 0.379, 0.379, s * half);
    // Carved rosettes, ribbon, and a pair of patterned limestone
    // end bays frame the inscription and continue down to the curb.
    for (const dx of [4.842, 5.421, 6.0, 6.579]) {
      const x = 102 + s * dx;
      art("rose", x, 7.013, -96.883, 0.392, 0.392);
    }
    const pier = 102 + s * 7.16;
    stamp(underside, bone, 20, pier, 6.491, -99.783, 1.19, 0.154, 1.079);
    stamp(caps, lime, 15, pier, 3.305, -99.739, 0.804, 6.214, 0.712);
    stamp(laptop, bone, 20, pier, 0.354, -99.69, 0.875, 0.646, 0.85);
    stamp(horizontal, bone, 20, pier, 0.691, -99.696, 0.954, 0.134, 0.924);
    stamp(underside, marble, 20, pier, 6.241, -99.766, 1.051, 0.33, 0.947);
    panel(shadow, 20, pier, 3.405, -99.371, 0.572, 4.946);
    panel(marble, 20, pier, 3.404, -99.362, 0.515, 4.853);
    art("rose", pier, 5.542, -99.352, 0.421, 0.421);
    // Paired torch sconces and brass louvres at the portico ends.
    stamp(underside, verde, 8, pier, 2.869, -99.302, 0.367, 1.164, 0.19);
    panel(bulb, 9, pier, 2.914, -99.198, 0.276, 0.912);
    for (const d of sides) {
      panel(amber, 8, pier + 0.061 * d, 2.903, -99.186, 0.014, 0.936);
      stamp(
        horizontal,
        bronze,
        8,
        pier,
        2.881 + 0.473 * d,
        -99.232,
        0.438,
        0.091,
        0.179,
      );
      stamp(
        ornament,
        bronze,
        8,
        pier,
        2.877 + 0.786 * d,
        -99.269,
        0.243,
        0.545,
        0.128,
        0,
        0,
        d < 0 ? Math.PI : 0,
      );
    }
  }
  // Paired bronze rails frame an eagle plaque over each lantern.
  for (const side of sides) {
    const px = 102 + side * 7.16;
    art("eagle", px, 4.282, -99.322, 0.469, 0.469);
    for (const h of [3.91, 4.659])
      panel(bronze, 8, px, h, -99.341, 0.498, 0.039);
  }
  // Patinated bronze sides and polished brass edges frame the
  // electronic tape without covering the live price band.
  for (const side of sides) {
    const x = 102 + side * 6.829;
    panel(bronze, 8, x, 6.269, -97.352, 0.056, 0.613);
    panel(amber, 8, 102, 6.27 + side * 0.301, -97.366, 13.749, 0.026);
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
  // The steel screen has recessed spandrels over the bronze
  // doors and an eagle keystone on the central lintel.
  for (const sign of sides) {
    const x = 102 + sign * 4.49;
    stamp(crest, verde, 8, x, 3.117, -99.681, 4.337, 0.273, 0.183);
    panel(amber, 8, x, 3.173, -99.577, 4.27, 0.029);
    for (const a of [3.57, 5.788]) {
      const pier = 102 + sign * a;
      stamp(keyStone, bronze, 8, pier, 3.044, -99.564, 0.364, 0.355, 1);
      art("rose", pier, 3.073, -99.551, 0.207, 0.207);
    }
    // A deep bronze stop separates the two door leaves.
    stamp(
      vertical,
      verde,
      8,
      102 + sign * 4.728,
      1.52,
      -99.826,
      0.204,
      2.94,
      0.201,
    );
    panel(amber, 8, 102 + sign * 4.728, 1.52, -99.717, 0.047, 2.88);
  }
  stamp(keyStone, bronze, 8, 102, 3.137, -99.681, 0.61, 0.337, 1);
  art("eagle", 102, 3.149, -99.674, 0.301, 0.301);
  // Metalwork frames the full-width flag below its suspension rail.
  stamp(horizontal, bronze, 8, 102, 6.558, -99.57, 10.41, 0.087, 0.159);
  for (const s of sides) {
    stamp(
      vertical,
      verde,
      8,
      102 + 5.177 * s,
      4.895,
      -99.579,
      0.106,
      3.266,
      0.12,
    );
    stamp(
      crest,
      bronze,
      8,
      102 + 5.175 * s,
      3.262,
      -99.557,
      0.244,
      0.124,
      0.212,
    );
  }
  panel(bulb, 9, 102, 2.932, -99.957, 3.082, 0.084, half);
  stamp(underside, iron, 8, 102, 3.023, -99.964, 3.518, 0.167, 0.416);
  stamp(horizontal, amber, 8, 102, 3.037, -99.748, 3.516, 0.069, 0.056);
  stamp(underside, bone, 20, 102, 7.704, -96.731, 15.625, 0.145, 0.517);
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
      panel(
        bronze,
        8,
        102 + a * d,
        7.713,
        -96.465,
        0.075,
        0.075,
        0,
        0,
        Math.PI / 4,
      );
    }
  }
  for (let j = -19; j <= 19; j++)
    stamp(
      crest,
      bone,
      20,
      102 + 0.384 * j,
      7.401,
      -96.879,
      0.208,
      0.136,
      0.277,
    );
  // The shaded neck ring and rolled foot are visible below the tape.
  const collar = lathe(
    [
      [0.291, 5.682],
      [0.339, 5.774],
      [0.284, 5.795],
    ],
    8,
  );
  const torus = lathe(
    [
      [0.361, 0.406],
      [0.362, 0.475],
      [0.326, 0.498],
    ],
    8,
  );
  // Flared acanthus leaves cap each shaft above the tapered neck.
  for (let j = -2.5; j <= 2.5; j++) {
    const x = 102 + 2.38 * j;
    stamp(collar, lime, 20, x, 0, -97.89);
    // Reeded impost above the bell of the capital, and a dark
    // fillet separating the plinth from the spreading attic base.
    stamp(crest, marble, 20, x, 6.54, -97.37, 0.986, 0.074, 0.095);
    stamp(crest, shadow, 20, x, 0.318, -97.435, 0.919, 0.034, 0.073);
    stamp(torus, lime, 20, x, 0, -97.89);
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4;
      for (let k = 0; k < 2; k++) {
        const t = a + (k * Math.PI) / 8,
          r = k ? 0.302 : 0.382;
        stamp(
          ornament,
          k ? 0xf1e1c4 : marble,
          20,
          x + r * Math.sin(t),
          k ? 5.819 : 6.145,
          -97.89 + r * Math.cos(t),
          0.202,
          k ? 0.423 : 0.495,
          0.182,
          0.414,
          t,
        );
      }
    }
    for (const d of sides) {
      stamp(acorn, bone, 20, x + d * 0.288, 5.862, -97.643, 0.144, 0.157, 0.12);
      art("rose", x + d * 0.288, 5.862, -97.515, 0.15, 0.15);
    }
    // Central carved anthemion with paired lobes. Carry the tips
    // down beneath the live ticker, as seen from across the plaza.
    for (const d of sides)
      stamp(
        ornament,
        marble,
        20,
        x + 0.121 * d,
        5.811,
        -97.56,
        0.149,
        0.319,
        0.131,
        0.18,
        d * 0.224,
        -d * 0.441,
      );
    stamp(
      ornament,
      bone,
      20,
      x,
      5.768,
      -97.52,
      0.151,
      0.345,
      0.079,
      0.33,
      0,
      Math.PI,
    );
    // Split volutes at the abacus and a shadow cut in the square base.
    for (const side of sides) {
      stamp(
        ornament,
        marble,
        20,
        x + side * 0.274,
        6.284,
        -97.574,
        0.256,
        0.362,
        0.147,
        0,
        side * 0.417,
        -side * 0.401,
      );
      art("rose", x + 0.295 * side, 6.408, -97.478, 0.192, 0.182);
    }
    panel(shadow, 20, x, 0.172, -97.421, 0.831, 0.154);
    panel(marble, 20, x, 0.174, -97.413, 0.805, 0.126);
    panel(shadow, 20, x, 0.31, -97.419, 0.893, 0.038);
    if (Math.abs(j) < 1) continue;
    stamp(laptop, lime, 20, x, 0.493, -99.637, 0.276, 0.922, 0.767);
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
  const { stamp } = b,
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
  shell(0x24343d, 19, 0.868, 0.092, 1.027);
  shell(amber, 8, 0.892, 0.022, 1.039);
  wall(x, z, 2.56, 3.118, 2.52);
  stamp(caps, iron, 8, x, 1.51, z, 0.93, 1.26, 1.44);
  stamp(caps, ink, 8, x, 2.154, z, 1.811, 0.58, 2.18);
  for (const h of [1.899, 2.404])
    stamp(
      h < 2 ? lower : laptop,
      h < 2 ? 0xace4eb : amber,
      h < 2 ? 9 : 8,
      x,
      h,
      z,
      1.839,
      0.038,
      2.214,
    );
  const mast = new T.CylinderGeometry(0.046, 0.046, 1, 4, 1, true);
  // Paired brushed supports carry a shallow secondary ring above each post.
  for (const q of sides) {
    stamp(mast, pewter, 8, x + 0.508 * q, 2.675, z, 0.96, 0.603, 0.96);
    // Trunnion collars touch both the mast and the secondary ring.
    stamp(caps, bronze, 8, x + 0.508 * q, 2.874, z, 0.133, 0.108, 0.132);
  }
  stamp(caps, iron, 8, x, 2.956, z, 1.233, 0.139, 1.231);
  stamp(laptop, bronze, 8, x, 3.033, z, 1.252, 0.035, 1.254);
  stamp(caps, iron, 8, x, 2.711, z, 0.893, 0.49, 0.876);
  // Two vertical blue indicators at each end of the upper quote board
  // identify each trading post from the two incoming aisles.
  for (const side of sides) {
    const a = x + side * 0.827;
    panel(0x5fbfcb, 9, a, 4.147, z + 0.792, 0.034, 0.64, 0, side * half);
    panel(0x5fbfcb, 9, a, 4.147, z - 0.792, 0.034, 0.64, 0, side * half);
  }
  // A tensioned riser carries the power and tape feeds up to the truss.
  // The wraparound light box reads from both side entrances and the aisle.
  stamp(caps, 0x3d4c4e, 8, x, 4.397, z, 0.196, 2.73, 0.188);
  stamp(caps, bronze, 8, x, 3.36, z, 0.395, 0.678, 0.394);
  stamp(lower, ink, 8, x, 4.093, z, 1.621, 0.838, 1.622);
  stamp(laptop, pewter, 8, x, 4.542, z, 1.661, 0.078, 1.659);
  panel(0xc9f6f8, 9, x, 3.664, z, 1.13, 1.129, half);
  stamp(caps, pewter, 8, x, 3.368, z, 0.429, 0.476, 0.428);
  stamp(caps, amber, 8, x, 3.194, z, 0.458, 0.042, 0.463);
  // Recessed divider in each overhead softbox. Keep the work
  // light in four small diffusers above the dealers.
  panel(iron, 8, x, 1.866, z, 1.828, 0.093, half);
  panel(iron, 8, x, 1.867, z, 0.088, 2.18, half);
  // Wireways below the quotation ring, broken up by brass clamps.
  for (const edge of sides) {
    panel(bronze, 8, x + 0.475 * edge, 1.455, z, 1.439, 0.09, 0, edge * half);
    panel(
      pewter,
      8,
      x,
      1.721,
      z + edge * 0.724,
      0.821,
      0.064,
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
    function part(tint, k, du, h, a, W, H, D, tilt = 0, profile = buttons) {
      stamp(profile, tint, k, X(du, a), h, Z(du, a), W, H, D, tilt, yaw);
    }
    const count = j % 2 ? 3 : 2;
    art(
      j % 2 ? "quotes" : "terminal",
      X(0, 0.824),
      4.158,
      Z(0, 0.824),
      1.51,
      0.553,
      yaw,
    );
    panel(
      x > 102 ? 0x5de0ba : 0xffa942,
      9,
      X(0, 0.825),
      3.787,
      Z(0, 0.825),
      1.522,
      0.046,
      0,
      yaw,
    );
    // A blue enamel field surrounds the porcelain
    // exchange crest on each return of the telescoping wire race.
    panel(0x142536, 8, X(0, 0.224), 3.379, Z(0, 0.224), 0.329, 0.342, 0, yaw);
    art("eagle", X(0, 0.233), 3.379, Z(0, 0.233), 0.263, 0.263, yaw);
    // Small shoulder monitors on diagonal brackets, individually
    // angled towards the dealers. Clear of the keyboard and walkway.
    const bracket = (j % 2 ? 1 : -1) * 0.757;
    const turn = yaw - 0.394 * Math.sign(bracket);
    stamp(
      strut,
      iron,
      8,
      X(bracket, 0.648),
      2.683,
      Z(bracket, 0.648),
      0.641,
      0.487,
      0.017,
      0.14,
      turn,
    );
    art(
      "record",
      X(bracket, 0.648) + Math.sin(turn) * 0.018,
      2.683,
      Z(bracket, 0.648) + Math.cos(turn) * 0.018,
      0.585,
      0.431,
      turn,
      0.14,
    );
    panel(
      bronze,
      8,
      X(bracket, 0.695),
      2.419,
      Z(bracket, 0.695),
      0.076,
      0.209,
      0,
      turn,
    );
    // Plinth vents and brass access plates under the keyboard ledge.
    panel(
      iron,
      8,
      X(0, 0.996 * reach),
      0.461,
      Z(0, 0.996 * reach),
      0.635,
      0.263,
      0,
      yaw,
    );
    panel(
      amber,
      8,
      X(0, 1.006 * reach),
      0.464,
      Z(0, 1.006 * reach),
      0.553,
      0.184,
      0,
      yaw,
    );
    panel(
      ink,
      8,
      X(0, 1.011 * reach),
      0.462,
      Z(0, 1.011 * reach),
      0.396,
      0.073,
      0,
      yaw,
    );
    const edge = (j % 2 ? 0.906 : 1.09) + 0.013;
    if (j % 2) art("quotes", X(0, edge), 2.148, Z(0, edge), 1.954, 0.432, yaw);
    else art("nyse", X(0, edge), 2.148, Z(0, edge), 1.633, 0.385, yaw);
    // All four faces of the hood carry canted price boards.
    {
      part(iron, 8, 0, 2.695, 0.493, 0.941, 0.479, 0.154, 0.182, vertical);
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
      panel(0x657582, 8, X(du, a), 0.967, Z(du, a), 0.296, 0.215, -half, yaw);
      panel(
        iron,
        8,
        X(du, a + 0.031),
        1.098,
        Z(du, a + 0.031),
        0.081,
        0.277,
        0,
        yaw,
      );
      // Overlapping slim stands, tilted displays and laptop-sized keyboards.
      // A thin chin and an inset power lamp sit below the display.
      part(
        0x405467,
        8,
        du,
        1.398,
        a + 0.066,
        0.682,
        0.477,
        0.087,
        -0.114,
        buttons,
      );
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
      // The tray seals the shallow bezel from above.
      part(
        0x172330,
        8,
        du - 0.047,
        1.005,
        a + 0.318,
        0.381,
        0.061,
        0.176,
        0.093,
      );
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
        mouse,
        ink,
        19,
        X(du + 0.212, a + 0.317),
        0.967,
        Z(du + 0.212, a + 0.317),
        0.042,
        0.037,
        0.069,
        0,
        yaw + 0.165,
      );
      // A silver desk plaque and tape above the cable lid
      // behind the screen bank facing the central thoroughfare.
      if (j % 2 && k === 1) {
        panel(
          pewter,
          8,
          X(du, a + 0.14),
          1.181,
          Z(du, a + 0.14),
          0.157,
          0.019,
          0,
          yaw,
        );
        panel(
          0x315261,
          8,
          X(du, 0.477),
          1.77,
          Z(du, 0.477),
          0.832,
          0.15,
          0,
          yaw,
        );
        art("ticker", X(du, 0.483), 1.77, Z(du, 0.483), 0.794, 0.087, yaw);
      }
      // The narrow exchange slips attach
      // to the side of the display, never to the walking lane.
      if (k === 0 && j % 2) {
        panel(
          0xecd486,
          14,
          X(du + 0.219, a + 0.145),
          1.193,
          Z(du + 0.219, a + 0.145),
          0.134,
          0.066,
          0,
          yaw,
          0.042,
        );
        panel(
          0xa84539,
          14,
          X(du + 0.219, a + 0.151),
          1.203,
          Z(du + 0.219, a + 0.151),
          0.107,
          0.015,
          0,
          yaw,
          0.042,
        );
      }
      // Yellow limit orders are clipped to alternate matte bezels.
      if ((k + j) % 3 === 0) {
        panel(
          0xedd985,
          14,
          X(du - 0.247, a + 0.144),
          1.172,
          Z(du - 0.247, a + 0.144),
          0.105,
          0.091,
          0,
          yaw,
          -0.102,
        );
        panel(
          oak,
          7,
          X(du - 0.251, a + 0.149),
          1.179,
          Z(du - 0.251, a + 0.149),
          0.066,
          0.01,
          0,
          yaw,
          -0.102,
        );
      }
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
            acorn,
            ink,
            19,
            X(du - 0.278, a + 0.107 + 0.098 * t),
            1.099,
            Z(du - 0.278, a + 0.107 + 0.098 * t),
            0.046,
            0.051,
            0.057,
            -half,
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
    { box, stamp, rod } = b,
    panel = plane(b);
  stamp(horizontal, oak, 18, 102, 1.124, -107.583, 14.301, 2.199, 0.186);
  stamp(crest, amber, 8, 102, 2.245, -107.517, 14.302, 0.084, 0.379);
  stamp(crest, iron, 8, 102, 2.552, -107.527, 14.297, 0.514, 0.33);
  stamp(horizontal, amber, 8, 102, 2.838, -107.52, 14.287, 0.081, 0.389);
  stamp(horizontal, verde, 8, 102, 4.648, -107.564, 4.17, 3.528, 0.22);
  panel(0x103a40, 8, 102, 4.655, -107.448, 3.897, 3.28);
  // Framed verde-antique stone and brass grille behind the rostrum.
  // The radial lines sit under the raised clock case.
  for (const s of sides) {
    const x = 102 + s * 1.357;
    panel(bronze, 8, x, 5.369, -107.444, 1.037, 1.573);
    panel(0x102c32, 8, x, 5.369, -107.438, 0.986, 1.518);
    for (const d of sides) {
      panel(amber, 8, x, 5.372 + d * 0.552, -107.417, 0.885, 0.029);
      panel(
        amber,
        8,
        x + d * 0.173,
        5.368,
        -107.41,
        0.025,
        1.204,
        0,
        0,
        d * 0.264,
      );
    }
    // Cast sunrise in polished champagne brass centred on a porcelain
    // medallion. Narrow vanes surround the dark verde-antique field.
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.39;
      stamp(
        lancet,
        i % 2 ? amber : bronze,
        8,
        x + 0.316 * Math.sin(a),
        5.303 + 0.321 * Math.cos(a),
        -107.415,
        0.109,
        0.436,
        1,
        0,
        0,
        -a,
      );
    }
    art("rose", x, 5.366, -107.406, 0.314, 0.314);
    // Matching legs beneath the dark stone rosettes.
    stamp(
      lancet,
      bronze,
      8,
      x,
      5.057,
      -107.409,
      0.114,
      0.386,
      1,
      0,
      0,
      Math.PI,
    );
    stamp(crest, bronze, 8, x, 4.504, -107.362, 1.222, 0.074, 0.194);
  }
  // Brass beading around the grille.
  for (const s of sides) {
    panel(amber, 8, 102 + s * 1.923, 4.664, -107.428, 0.034, 3.162);
    panel(amber, 8, 102, 4.665 + s * 1.551, -107.426, 3.852, 0.035);
  }
  // A stepped brass bezel stands above the clock case. Place the
  // radial markers on the visible side of the case at oblique angles.
  const dial = new T.RingGeometry(0.614, 0.675, 24);
  stamp(dial, bronze, 8, 102, 5.389, -107.295);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    stamp(
      lancet,
      amber,
      8,
      102 + 0.682 * Math.sin(a),
      5.389 + 0.682 * Math.cos(a),
      -107.283,
      0.072,
      0.096,
      1,
      0,
      0,
      -a,
    );
  }
  stamp(vertical, oak, 18, 102, 1.2, -107.102, 4.21, 2.338, 1.107);
  stamp(laptop, bronze, 8, 102, 2.386, -107.096, 4.318, 0.101, 1.22);
  stamp(caps, navy, 8, 102, 2.739, -106.599, 4.157, 0.842, 0.141);
  art("nyse", 102, 2.729, -106.518, 3.8, 0.81);
  stamp(buttons, amber, 8, 102, 3.195, -106.586, 4.312, 0.098, 0.227);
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
  stamp(bell, 0xffcb63, 8, 102, 3.82, -107.317);
  // Only the front half of the cast ribs is exposed. The bell sits
  // in a deep, backlit niche against the green bronze escutcheon.
  // A turned bronze foot, gold rim and relief below the cast lip.
  const bead = new T.CylinderGeometry(
    0.215,
    0.221,
    0.031,
    8,
    1,
    true,
    -half,
    Math.PI,
  );
  stamp(bead, 0xbd7529, 8, 102, 3.952, -107.317);
  stamp(bead, 0xffe390, 8, 102, 3.925, -107.317, 1.022, 0.483, 1.022);
  stamp(ornament, bronze, 8, 102, 4.064, -107.129, 0.131, 0.125, 0.031);
  const rodPin = new T.CylinderGeometry(0.064, 0.064, 1, 6, 1, true);
  stamp(rodPin, bronze, 8, 102, 4.261, -107.317, 1, 0.188, 1);
  stamp(bud, bronze, 8, 102, 3.672, -107.317, 0.078, 0.086, 0.078);
  for (const side of sides) {
    // Historical exchange rostrum with rail posts, desk microphones and
    // indicator lamps above the walnut apron.
    stamp(
      buttons,
      bronze,
      8,
      102 + side * 0.943,
      3.281,
      -106.642,
      0.227,
      0.065,
      0.148,
    );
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
    stamp(
      pinLight,
      amber,
      9,
      102 + side * 1.862,
      2.905,
      -106.489,
      0.043,
      0.043,
    );
    stamp(
      pinLight,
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
  stamp(crest, amber, 8, 102, 4.375, -107.32, 1.179, 0.103, 0.233);
  for (const side of sides) {
    // Swept brass brackets under the bell yoke and walnut cap.
    stamp(
      ornament,
      amber,
      8,
      102 + side * 0.406,
      4.224,
      -107.224,
      0.127,
      0.386,
      0.058,
      0,
      0,
      side * 0.726,
    );
    panel(bronze, 8, 102 + side * 0.515, 3.651, -107.231, 0.224, 0.144);
    stamp(
      keyStone,
      amber,
      8,
      102 + side * 0.531,
      4.394,
      -107.177,
      0.182,
      0.193,
      1,
    );
    stamp(
      pinLight,
      bronze,
      8,
      102 + side * 0.531,
      4.394,
      -107.169,
      0.044,
      0.044,
    );
    for (const d of sides) {
      // Quartered medallions form spandrels outside the circular dial.
      stamp(
        lancet,
        bronze,
        8,
        102 + side * 0.604,
        5.389 + d * 0.604,
        -107.292,
        0.203,
        0.144,
        1,
        0,
        0,
        Math.atan2(side, -d),
      );
      panel(
        amber,
        8,
        102 + side * 0.621,
        5.389 + d * 0.621,
        -107.283,
        0.059,
        0.059,
        0,
        0,
        0.785,
      );
    }
  }
  stamp(horizontal, iron, 8, 102, 3.531, -107.319, 1.384, 0.091, 0.407);
  stamp(vertical, bronze, 8, 102, 5.389, -107.417, 1.434, 1.434, 0.198);
  panel(amber, 8, 102, 5.389, -107.307, 1.261, 1.261);
  art("clock", 102, 5.389, -107.298, 1.18, 1.18);
  // Paneled apron, brass bead and recessed walnut beneath the bell.
  for (const h of [0.186, 2.094])
    stamp(horizontal, 0x4d2c21, 7, 102, h, -106.507, 4.259, 0.193, 0.128);
  for (let j = -2; j <= 2; j++) {
    const x = 102 + j * 0.784;
    panel(0x47251c, 7, x, 1.149, -106.531, 0.698, 1.531);
    panel(bronze, 8, x, 1.149, -106.517, 0.641, 1.457);
    panel(0x813f26, 18, x, 1.149, -106.495, 0.602, 1.423);
  }
  // Mahogany fielding with a raised bronze cartouche. The profiles sit
  // proud of the panel, well inside the existing opening bell footprint.
  stamp(horizontal, bronze, 8, 102, 1.161, -106.468, 1.004, 1.111, 0.093);
  panel(navy, 14, 102, 1.161, -106.412, 0.96, 1.052);
  art("eagle", 102, 1.161, -106.405, 0.912, 0.912);
  for (const s of sides) {
    for (const dx of [0.755, 1.565]) {
      stamp(
        ornament,
        amber,
        8,
        102 + dx * s,
        1.139,
        -106.493,
        0.292,
        0.56,
        0.096,
      );
      for (const t of sides)
        panel(
          bronze,
          8,
          102 + s * dx,
          1.14 + t * 0.502,
          -106.484,
          0.058,
          0.344,
        );
    }
    panel(amber, 8, 102, 1.139 + s * 0.922, -106.434, 4.096, 0.026);
    // Brass fan ends and a recessed brass rosette tie the door
    // medallions to the panelled walnut face.
    for (const h of [0.464, 1.819]) {
      for (const dx of [0.755, 1.565])
        stamp(
          lancet,
          amber,
          8,
          102 + s * dx,
          h,
          -106.472,
          0.181,
          0.121,
          1,
          0,
          0,
          h > 1 ? 0 : Math.PI,
        );
    }
    stamp(
      vertical,
      bronze,
      8,
      102 + s * 1.978,
      1.129,
      -106.468,
      0.13,
      1.802,
      0.176,
    );
  }
  // The centre section projects in front of the side market boards.
  // Warm the apron with a raised, shallow ribbon and dark moulded feet.
  for (const side of sides) {
    const x = 102 + side * 1.978;
    stamp(crest, amber, 8, x, 2.041, -106.366, 0.239, 0.088, 0.129);
    stamp(sill, bronze, 8, x, 0.257, -106.363, 0.245, 0.161, 0.135);
    panel(amber, 8, x, 1.155, -106.368, 0.031, 1.523);
  }
  // A small matching brass seal in the polished floor.
  const plate = new T.CircleGeometry(1, 20);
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
  stamp(
    new T.CircleGeometry(1, 12),
    amber,
    8,
    102,
    0.079,
    -104,
    0.297,
    0.297,
    1,
    -half,
  );
  art("rose", 102, 0.084, -104, 0.397, 0.397, 0, -half);
  // Lightwells within the outer coffers carry a separate ivory
  // lining. Keep the steel underframe distinct from the lit pane.
  for (const sign of sides) {
    const dx = 102 + sign * 5.527;
    for (const sz of sides) {
      const z = -104 + sz * 2.947;
      panel(verde, 8, dx, 6.558, z, 1.034, 0.641, half);
      panel(amber, 8, dx, 6.541, z, 0.937, 0.557, half);
      panel(marble, 5, dx, 6.528, z, 0.836, 0.461, half);
      stamp(pinLight, bulb, 9, dx, 6.51, z, 0.148, 0.148, 1, half);
    }
  }
  // Skylight framing, steel rafters and warm strip lamps below the gallery.
  for (const s of sides) {
    panel(bone, 5, 102 + 5.811 * s, 6.624, -104, 2.618, 7.356, half);
    panel(bone, 5, 102, 6.625, -104 + 2.806 * s, 8.976, 1.605, half);
    stamp(guides, verde, 8, 102 + 4.525 * s, 6.49, -104, 0.156, 0.266, 4.28);
    stamp(web, verde, 8, 102, 6.49, -104 + s * 2.011, 9.13, 0.274, 0.171);
    stamp(web, bulb, 9, 102, 6.342, -104 + s * 2.011, 8.973, 0.035, 0.113);
    stamp(web, amber, 8, 102, 6.529, -104 + s * 3.466, 14.12, 0.154, 0.204);
    // Pitched brass liners, rosette coffers and
    // dark steel backing are all visible from the trading lane.
    panel(
      bronze,
      8,
      102,
      6.44,
      -104 + s * 2.201,
      8.97,
      0.391,
      half - s * 0.697,
    );
    panel(amber, 8, 102, 6.559, -104 + s * 2.373, 8.97, 0.059, half);
    panel(verde, 8, 102, 6.592, -104 + s * 2.941, 8.97, 0.827, half);
    for (let j = -3; j <= 3; j++) {
      const dx = 102 + j * 1.26;
      panel(bone, 5, dx, 6.582, -104 + s * 2.941, 1.164, 0.701, half);
      art("rose", dx, 6.569, -104 + s * 2.941, 0.524, 0.524, 0, half);
      if (j % 2 === 0)
        stamp(
          pinLight,
          bulb,
          9,
          dx,
          6.551,
          -104 + s * 2.941,
          0.113,
          0.113,
          1,
          half,
        );
    }
    // Turn the marble of the centre aisle back toward each doorway,
    // leaving a clear border of pale stone around the compass.
    const axis = -104 + 2.842 * s;
    panel(verde, 8, 102, 0.056, axis, 3.972, 0.17, -half);
    for (const d of sides) {
      const x = 102 + 1.816 * d;
      panel(
        verde,
        8,
        x,
        0.057,
        -104 + s * 2.488,
        0.634,
        0.623,
        -half,
        Math.PI / 4,
      );
      panel(
        amber,
        8,
        x,
        0.061,
        -104 + s * 2.488,
        0.53,
        0.521,
        -half,
        Math.PI / 4,
      );
      art("rose", x, 0.066, -104 + s * 2.488, 0.428, 0.428, 0, -half);
    }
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
      stamp(guides, bronze, 8, 102 + 7.016 * s, h, -104, 0.124, 0.138, 2.828);
    }
    const X = 102 + s * 4.65;
    stamp(horizontal, iron, 8, X, 4.54, -107.587, 3.855, 1.613, 0.16);
    // Paired recessed broker stations beneath the wall boards. A deep
    // bronze reveal and toe lights read below the ticker on approach.
    panel(iron, 8, X, 1.364, -107.478, 3.832, 1.172);
    panel(verde, 8, X, 1.36, -107.47, 3.738, 1.095);
    for (const d of sides) {
      panel(bronze, 8, X + d * 0.923, 1.364, -107.462, 1.798, 0.894);
      art(
        d * s < 0 ? "terminal" : "quotes",
        X + d * 0.923,
        1.36,
        -107.45,
        1.732,
        0.836,
      );
    }
    stamp(horizontal, oak, 18, X, 0.707, -107.403, 3.964, 0.141, 0.297);
    panel(bulb, 9, X, 0.612, -107.357, 3.799, 0.024);
    // Black granite returns and narrow vertical brass splines break
    // the exposed masonry between the live tape and the quote boards.
    panel(0x294647, 8, X, 3.227, -107.614, 3.846, 0.603);
    for (const t of sides) {
      panel(amber, 8, X, 3.228 + t * 0.246, -107.592, 3.763, 0.033);
      panel(bronze, 8, X + t * 1.583, 3.224, -107.582, 0.473, 0.279);
      art("rose", X + t * 1.583, 3.222, -107.576, 0.246, 0.246);
    }
    art("nyse", X, 3.228, -107.574, 1.77, 0.368);
    // Small recessed market ribbon under the exchange gallery.
    art("ticker", X, 2.557, -107.343, 4.233, 0.312);
    panel(verde, 8, X, 5.834, -107.628, 3.629, 0.604);
    for (const d of sides) {
      const u = X + d * 1.254;
      panel(bronze, 8, u, 5.838, -107.605, 0.783, 0.458);
      panel(ink, 8, u, 5.838, -107.596, 0.734, 0.415);
      art("record", u, 5.838, -107.588, 0.674, 0.357);
    }
    art("depth", X, 5.831, -107.583, 1.56, 0.329);
    art("quotes", X, 4.54, -107.496, 3.6, 1.4);
    stamp(crest, amber, 8, X, 5.392, -107.604, 3.96, 0.116, 0.225);
    stamp(crest, bronze, 8, X, 3.68, -107.579, 3.966, 0.128, 0.224);
    stamp(crest, bulb, 9, X, 3.603, -107.571, 3.68, 0.029, 0.171);
    stamp(
      caps,
      bronze,
      8,
      102 + s * 0.526,
      3.965,
      -107.317,
      0.087,
      0.88,
      0.099,
    );
    for (const dx of [2.19, 6.858]) {
      stamp(
        vertical,
        marble,
        2,
        102 + s * dx,
        3.341,
        -107.419,
        0.428,
        6.5,
        0.361,
      );
      stamp(
        underside,
        amber,
        8,
        102 + s * dx,
        5.984,
        -107.41,
        0.572,
        0.286,
        0.515,
      );
      stamp(
        underside,
        iron,
        8,
        102 + s * dx,
        3.548,
        -107.212,
        0.24,
        0.659,
        0.194,
      );
      stamp(
        vertical,
        bulb,
        9,
        102 + s * dx,
        3.547,
        -107.113,
        0.182,
        0.575,
        0.112,
      );
    }
    for (let dx of [1.031, 1.661]) {
      stamp(
        crest,
        amber,
        8,
        102 + dx * s,
        4.386,
        -107.222,
        0.555,
        0.036,
        0.078,
      );
      stamp(strut, amber, 8, 102 + dx * s, 3.892, -107.26, 0.042, 1.702, 0.05);
      panel(red, 14, 102 + dx * s, 3.744, -107.211, 0.509, 1.21);
      art("flag", 102 + dx * s, 3.821, -107.192, 0.465, 1.016);
      panel(amber, 8, 102 + dx * s, 3.209, -107.181, 0.509, 0.047);
    }
    for (const t of sides) {
      const wing = 102 + s * 7.042,
        z = -104 + t * 2.498;
      stamp(
        vertical,
        oak,
        18,
        wing,
        1.035,
        z,
        2.174,
        1.978,
        0.247,
        0,
        -s * half,
      );
      stamp(
        buttons,
        amber,
        8,
        wing,
        2.059,
        z,
        2.235,
        0.087,
        0.337,
        0,
        -s * half,
      );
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
      for (let h of [2.388, 4.61, 5.658, 6.355])
        panel(verde, 8, wing - s * 0.094, h, z, 2.102, 0.071, 0, -s * half);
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
    for (let k = 1; k < 6; k++)
      panel(
        verde,
        8,
        warp,
        1.218 + k * 1.014,
        -100.445,
        5.304,
        0.058,
        0,
        Math.PI,
      );
    stamp(
      crest,
      oak,
      18,
      warp,
      0.604,
      -100.415,
      5.404,
      1.141,
      0.173,
      0,
      Math.PI,
    );
    stamp(
      horizontal,
      amber,
      8,
      warp,
      1.223,
      -100.405,
      5.546,
      0.079,
      0.197,
      0,
      Math.PI,
    );
    stamp(caps, oak, 18, 102 + 1.789 * s, 3.198, -100.437, 0.349, 6.264, 0.229);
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
    for (let h of [4.323, 5.197, 6.102])
      panel(verde, 8, doorX - 0.107 * s, h, -104, 2.474, 0.065, 0, -s * half);
    // Cast-iron quotation galleries cantilever over the two side exits.
    // Light diffusers and two market ribbons face the interior. The
    // underside stays above the original door's unobstructed height.
    const gallery = 102 + 6.686 * s;
    const yaw = -s * half;
    stamp(
      horizontal,
      iron,
      8,
      gallery,
      3.356,
      -104,
      7.098,
      0.408,
      0.961,
      0,
      yaw,
    );
    stamp(
      horizontal,
      bronze,
      8,
      gallery,
      3.583,
      -104,
      7.138,
      0.08,
      1.023,
      0,
      yaw,
    );
    panel(0xffdd9f, 9, gallery, 3.139, -104, 0.19, 6.872, half);
    for (const d of sides)
      art(
        "ticker",
        gallery - s * 0.493,
        3.353,
        -104 + d * 1.749,
        3.412,
        0.249,
        yaw,
      );
    stamp(
      horizontal,
      bronze,
      8,
      gallery - 0.403 * s,
      4.116,
      -104,
      7.07,
      0.076,
      0.127,
      0,
      yaw,
    );
    panel(verde, 8, gallery - 0.42 * s, 3.724, -104, 7.046, 0.162, 0, yaw);
    for (let n = -5; n <= 5; n++) {
      panel(
        iron,
        8,
        gallery - 0.437 * s,
        3.85,
        -104 + n * 0.679,
        0.063,
        0.516,
        0,
        yaw,
      );
      if (n % 2 === 0)
        art(
          "rose",
          gallery - 0.451 * s,
          3.869,
          -104 + n * 0.679,
          0.188,
          0.188,
          yaw,
        );
    }
    for (const t of sides) {
      stamp(
        crossbar,
        bronze,
        8,
        gallery,
        2.89,
        -104 + t * 2.622,
        1.113,
        0.13,
        0.11,
        0,
        0,
        -s * 0.697,
      );
    }
    panel(amber, 8, 102 + s * 1.786, 3.211, -100.574, 0.049, 6.139, 0, Math.PI);
    dealer(ctx, 102 + s * 4.22, -103.8);
    // Trading standards hang from the existing iron trusses. Two faces so
    // the lettering reads correctly from either side of the floor.
    for (const sign of sides) {
      const x = 102 + s * 5.824,
        z = -104 + sign * 1.952;
      stamp(strut, iron, 8, x, 5.881, z, 1.013, 0.067, 0.082);
      stamp(strut, pewter, 8, x, 3.781, z, 0.947, 0.042, 0.061);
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
    stamp(web, verde, 8, 102, 6.516, -104 + j * 0.668, 9.051, 0.075, 0.056);
  for (let j = -1; j <= 1; j++) {
    const z = -104 + 1.952 * j;
    stamp(web, iron, 8, 102, 5.999, z, 14.296, 0.139, 0.131);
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
        stamp(keyStone, bronze, 8, 102 + k, 6.036, z + 0.068, 0.147, 0.146, 1);
    }
    for (const s of sides) {
      stamp(web, iron, 8, 102 + 4.22 * s, 5.787, z, 2.876, 0.164, 0.39);
      panel(bulb, 9, 102 + 4.22 * s, 5.697, z, 2.734, 0.282, half);
      for (const d of sides)
        panel(
          bulb,
          9,
          102 + s * (5.76 + 0.624 * d),
          6.579,
          z,
          0.261,
          0.261,
          half,
        );
    }
  }
  stamp(
    horizontal,
    verde,
    8,
    102,
    4.607,
    -100.415,
    3.211,
    2.811,
    0.178,
    0,
    Math.PI,
  );
  art("nyse", 102, 4.534, -100.523, 2.983, 0.668, Math.PI);
  // A gilt sunrise fan on the inside transom and quote ribbon above the exit.
  art("ticker", 102, 3.577, -100.536, 2.898, 0.326, Math.PI);
  for (const h of [3.337, 3.832, 4.14, 4.926, 5.899])
    stamp(
      horizontal,
      bronze,
      8,
      102,
      h,
      -100.52,
      3.195,
      0.057,
      0.163,
      0,
      Math.PI,
    );
  for (let i = -6; i <= 6; i++) {
    const a = i * 0.24;
    panel(
      amber,
      8,
      102 + 1.181 * Math.sin(a),
      4.941 + 0.605 * Math.cos(a),
      -100.539,
      0.049,
      0.626,
      0,
      Math.PI,
      Math.atan2(1.181 * Math.sin(a), 0.605 * Math.cos(a)),
    );
  }
  stamp(
    new T.CircleGeometry(1, 12, 0, Math.PI),
    bronze,
    8,
    102,
    4.971,
    -100.561,
    0.479,
    0.432,
    1,
    0,
    Math.PI,
  );
  for (const s of sides) {
    stamp(
      vertical,
      iron,
      8,
      102 + 1.786 * s,
      2.116,
      -100.629,
      0.228,
      0.984,
      0.236,
      0,
      Math.PI,
    );
    panel(bulb, 9, 102 + 1.786 * s, 2.132, -100.757, 0.169, 0.806, 0, Math.PI);
  }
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
