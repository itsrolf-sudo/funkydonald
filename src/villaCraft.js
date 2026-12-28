// Palm Beach decorative arts. The club's waterfront photographs inform the
// stepped chimneys, the clay hips and the light/dark rhythm of the loggia.
// These templates are stamped into static visibility batches at bake time.
import * as T from "three";
import { jewel } from "./palmBeach.js";

const pi = Math.PI,
  half = pi * 0.5,
  gold = 0xffcf71,
  ochre = 0xbd7536,
  ivory = 0xfff1d7,
  limestone = 0xffdfb1,
  walnut = 0x4a211a,
  teak = 0x7c3520,
  iron = 0x241e16,
  jade = 0x145450,
  clay = 0xc65b35,
  ruby = 0x901f29,
  sides = [-1, 1],
  crescent = new T.ShapeGeometry(
    new T.Shape(
      [
        [1, 0],
        [0.707, 0.707],
        [0, 1],
        [-0.707, 0.707],
        [-1, 0],
        [-0.62, 0],
        [0, 0.606],
        [0.62, 0],
      ].map((v) => new T.Vector2(...v)),
    ),
  ),
  roundel = new T.CircleGeometry(1, 10),
  ogee = new T.Shape();
ogee
  .moveTo(-1.43, 0)
  .lineTo(-1.43, 1.02)
  .bezierCurveTo(-1.38, 1.63, -0.415, 1.13, -0.415, 2.43)
  .lineTo(-0.415, 3.18)
  .lineTo(0.415, 3.18)
  .lineTo(0.415, 2.43)
  .bezierCurveTo(0.415, 1.13, 1.38, 1.63, 1.43, 1.02)
  .lineTo(1.43, 0)
  .closePath();
const chimney = new T.ExtrudeGeometry(ogee, {
  depth: 0.67,
  bevelEnabled: false,
  curveSegments: 7,
}).translate(0, 0, -0.335);

function gables({ stamp, box, panel, rod }) {
  for (const a of sides)
    for (const s of sides) {
      const x = 6.78 * a,
        z = 10.34 * s,
        yaw = s === 1 ? 0 : pi;
      stamp(chimney, limestone, 4, x, 5.86, z);
      // Profiled face with recessed terra cotta, pale drip caps and ball finials.
      stamp(chimney, 0xf5bc86, 4, x, 5.91, z, 0.85, 0.934, 1.12);
      box(ochre, 20, x, 8.76, z, 1.02, 0.105, 0.795);
      box(limestone, 20, x, 8.879, z, 1.183, 0.129, 0.964);
      box(0x61382a, 7, x, 9.069, z, 0.698, 0.277, 0.632);
      for (const k of sides)
        box(limestone, 20, x + 0.34 * k, 9.08, z, 0.119, 0.298, 0.76);
      box(clay, 1, x, 9.25, z, 1.085, 0.156, 1.019);
      for (const k of sides) {
        const u = x + k * 0.292;
        box(ivory, 20, u, 9.503, z, 0.108, 0.383, 0.138);
        stamp(jewel, limestone, 20, u, 9.712, z, 0.106, 0.148, 0.106);
        box(ochre, 20, x + k * 1.27, 6.899, z, 0.457, 0.115, 0.788);
        stamp(jewel, ivory, 20, x + k * 1.29, 7.086, z, 0.173, 0.228, 0.167);
      }
      for (const [r, depth, tint] of [
        [0.414, 0.385, ivory],
        [0.33, 0.395, ochre],
        [0.26, 0.401, jade],
      ])
        stamp(roundel, tint, 20, x, 7.16, z + s * depth, r, r, 1, 0, yaw);
      panel(ivory, 20, x, 7.16, z + 0.41 * s, 0.291, 0.291, 1, 0, yaw, pi / 4);
      rod(
        clay,
        1,
        [3.56 * a, 18.4, -3 + s * 3.56],
        [0, 22.18, -3],
        0.144,
        true,
      );
    }
}

// The tiles have a dark throat and a separate sunlit folded lip. Use a single
// front course and continue the same pitch into the slope's normal field.
function eave(b, x, y, z, w, s) {
  const { stamp, box } = b;
  const n = Math.round(w / 0.254),
    pitch = w / n,
    yaw = s === 1 ? 0 : pi;
  box(0x7a3627, 1, x, y - 0.17, z, w, 0.102, 0.091);
  // The continuous shaded throat lies just behind the curved clay ends.
  b.panel(0x451e14, 0, x, y - 0.083, z + s * 0.047, w, 0.081, 1, 0, yaw);
  for (let i = 0; i < n; i++) {
    const u = x + (i + 0.5 - n / 2) * pitch;
    stamp(
      crescent,
      [0xe88449, 0xe59a5f, 0xcc693c, 0xd16c47, 0xd78050][
        (i * 7 + Math.floor(i / 3) + Math.floor(Math.abs(x))) % 5
      ],
      20,
      u,
      y - 0.123 + 0.009 * Math.cos(i * 2.41),
      z + s * 0.053,
      pitch * 0.505,
      0.141,
      1,
      0,
      yaw,
    );
  }
}

// Scalloped striped canvas shades above the French windows. Leave clear
// headroom on the pool walk and clearance for both shutter leaves.
function shades({ stamp, panel, box, rod }) {
  const fringe = new T.CircleGeometry(1, 5, pi, pi);
  for (const s of sides)
    for (const z of [-10, -2, 2, 10]) {
      const x = 21.879 * s,
        yaw = half * s;
      for (let i = -5; i <= 5; i++) {
        const v = z + i * 0.279,
          tint = i % 2 === 0 ? ivory : 0xd49636;
        panel(tint, 14, x, 4.17, v, 0.28, 1.167, 1, -1.055, yaw);
        panel(tint, 14, x, 4.164, v, 0.28, 1.167, 1, 1.055, -yaw);
        panel(tint, 14, 22.382 * s, 3.802, v, 0.281, 0.17, 1, 0, yaw);
        stamp(fringe, tint, 14, 22.382 * s, 3.719, v, 0.14, 0.138, 1, 0, yaw);
      }
      box(walnut, 7, s * 21.393, 4.454, z, 0.127, 0.087, 3.115);
      for (const a of sides)
        rod(
          iron,
          8,
          [s * 21.37, 3.165, z + a * 1.438],
          [22.369 * s, 3.872, z + a * 1.438],
          0.047,
          true,
        );
    }
}
// Projected courses at the overlaps of the barrel tiles. A narrow fired edge
// and the shaded underside run to the hip rolls, following the true roof pitch.
function courses({ panel }, x, y, z, w, h, d, count) {
  const run = Math.min(w, d) * 0.5,
    pitch = -Math.atan2(run, h),
    cs = Math.cos(pitch),
    sn = Math.sin(pitch);
  for (let i = 1; i < count; i++) {
    const f = i / count,
      r = f * run;
    for (const side of sides) {
      for (const yaw of [side > 0 ? 0 : pi, half * side]) {
        const axial = Math.abs(yaw) !== half,
          length = (axial ? w : d) - 2 * r,
          inset = (axial ? d : w) * 0.5 - r;
        // Bias along the slope normal so grazing views stay stable.
        for (const [offset, tint, width] of [
          [-0.027, 0x85351f, 0.055],
          [0.038, i % 3 === 0 ? 0xe78b57 : 0xd2784c, 0.073],
        ]) {
          const v = inset + 0.023 * cs + offset * sn;
          panel(
            tint,
            1,
            x + (axial ? 0 : v * side),
            y + f * h + 0.015 - sn * 0.023 + offset * cs,
            z + (axial ? v * side : 0),
            length,
            width,
            1,
            pitch,
            yaw,
          );
        }
      }
    }
  }
}
export function tileFronts(b) {
  courses(b, 0, 18.4, -3, 7.16, 3.76, 7.16, 11);
  courses(b, 0, 5.27, 13.48, 10.95, 1.26, 3.82, 6);
  courses(b, 0, 6.07, 0, 15.6, 3.38, 25.7, 11);
  for (const x of [-14, 14]) courses(b, x, 5.64, 0, 16, 2.6, 25.7, 10);
  gables(b);
  shades(b);
  for (const s of sides) {
    for (const x of [-14.91, 14.91]) eave(b, x, 5.64, 12.887 * s, 14.174, s);
    eave(b, 0, 6.07, 12.887 * s, 15.6, s);
  }
  eave(b, 0, 5.27, 15.434, 10.95, 1);
}

export function poolMosaic({ panel, box, stamp }) {
  const bolster = new T.CylinderGeometry(1, 1, 1, 10);
  // The contrasting woven cuffs lie on a continuous roll of fabric.
  const braid = new T.CylinderGeometry(1, 1, 1, 10, 1, true);
  for (const a of sides)
    for (const k of sides) {
      const x = 26.9 + 3.5 * a,
        z = 6.705 * k;
      for (const [dy, tint, r, roll] of [
        [0, jade, 0.382, 0],
        [0.004, ivory, 0.305, pi / 4],
        [0.008, 0x2d8682, 0.216, 0],
        [0.012, gold, 0.132, pi / 4],
      ])
        panel(tint, 3, x, 0.311 + dy, z, r, r, 1, -half, 0, roll);
    }
  function jewelTile(x, z) {
    panel(jade, 3, x, 0.309, z, 0.146, 0.146, 1, -half, 0, pi / 4);
    panel(0xffc251, 8, x, 0.313, z, 0.074, 0.074, 1, -half);
  }
  for (const a of sides) {
    for (let i = -7.5; i < 8; i++) jewelTile(26.9 + 3.5 * a, i * 0.85);
    for (let i = -3.5; i < 4; i++) jewelTile(26.9 + i * 0.85, 6.705 * a);
    for (const k of sides) {
      const z = a * 4.27 + k * 0.806;
      // Folded pool towels, contrasting woven borders and a rolled headrest.
      box(0xffcb61, 19, 31.388, 0.571, z, 0.52, 0.055, 0.762);
      for (const n of sides)
        panel(ivory, 14, 31.388 + n * 0.178, 0.602, z, 0.046, 0.759, 1, -half);
      panel(jade, 14, 31.388, 0.603, z, 0.17, 0.17, 1, -half, 0, pi / 4);
      panel(ivory, 14, 31.388, 0.606, z, 0.102, 0.102, 1, -half);
      stamp(bolster, ivory, 14, 32.44, 0.688, z, 0.146, 0.688, 0.146, half);
      for (const n of sides)
        stamp(
          braid,
          0x2d8682,
          14,
          32.44,
          0.688,
          z + n * 0.294,
          0.149,
          0.053,
          0.149,
          half,
        );
    }
  }
}

// Carved gilded retables. The paintings sample five individual views from
// the shared atlas, each with its native aspect and a narrow linen slip.
export function salonPainting(b, id, x, y, z, w, s) {
  const { box, stamp, panel } = b,
    h = (w * 324) / 496,
    yaw = s === 1 ? 0 : pi;
  box(walnut, 18, x, y, z, w + 0.471, h + 0.471, 0.193);
  panel(ochre, 8, x, y, z + 0.104 * s, w + 0.422, h + 0.422, 1, 0, yaw);
  panel(teak, 18, x, y, z + 0.11 * s, w + 0.31, h + 0.31, 1, 0, yaw);
  panel(ivory, 14, x, y, z + 0.116 * s, w + 0.079, h + 0.079, 1, 0, yaw);
  b.oil(id, x, y, z + 0.125 * s, w, h, yaw);
  for (const a of sides) {
    for (const [inset, depth, r, tint] of [
      [0.158, 0.144, 0.064, gold],
      [0.052, 0.139, 0.027, ochre],
      [0.219, 0.096, 0.021, ochre],
    ]) {
      box(
        tint,
        8,
        x,
        y + a * (h * 0.5 + inset),
        z + depth * s,
        w + 2 * inset + r,
        r,
        r + 0.031,
      );
      b.post(
        tint,
        8,
        x + a * (w * 0.5 + inset),
        y,
        z + depth * s,
        r,
        h + 2 * inset - r,
        r + 0.031,
      );
    }
    for (const c of sides) {
      const u = x + a * (w * 0.5 + 0.149),
        v = y + c * (h * 0.5 + 0.149);
      stamp(jewel, gold, 8, u, v, z + 0.182 * s, 0.121, 0.121, 0.056);
      stamp(
        jewel,
        ochre,
        8,
        u - a * 0.152,
        v,
        z + 0.178 * s,
        0.135,
        0.041,
        0.042,
      );
      stamp(
        jewel,
        ochre,
        8,
        u,
        v - c * 0.152,
        z + 0.178 * s,
        0.041,
        0.135,
        0.042,
      );
    }
  }
  const crown = y + h * 0.5 + 0.172;
  for (let k = -2; k <= 2; k++) {
    const lean = -0.47 * k;
    stamp(
      jewel,
      gold,
      8,
      x + 0.164 * k,
      crown + 0.065,
      z + 0.151 * s,
      0.097,
      0.191 - 0.025 * Math.abs(k),
      0.076,
      0,
      0,
      lean,
    );
  }
  box(walnut, 7, x, y - h * 0.5 - 0.249, z + 0.107 * s, 0.591, 0.178, 0.084);
  panel(gold, 8, x, y - h * 0.5 - 0.249, z + 0.156 * s, 0.505, 0.13, 1, 0, yaw);
}

// Use silhouette-preserving profiles where light and shadow change quickly.
const leg = new T.LatheGeometry(
  [
    [0.055, 0],
    [0.082, 0.067],
    [0.046, 0.128],
    [0.091, 0.414],
  ].map(([r, h]) => new T.Vector2(r, h)),
  6,
);
// The button and rail share a join. Cap just the visible ends.
const scroll = new T.CylinderGeometry(1, 1, 1, 10, 1, true);
const endplate = new T.CircleGeometry(1, 10);
export function carvedArms({ box, stamp }, u, z, dir) {
  box(teak, 18, u, 0.54, z, 0.171, 0.481, 0.834);
  stamp(scroll, walnut, 7, u, 0.761, z, 0.123, 0.902, 0.123, half);
  stamp(scroll, ochre, 8, u, 0.761, z + dir * 0.451, 0.113, 0.059, 0.113, half);
  stamp(jewel, gold, 8, u, 0.761, z + dir * 0.483, 0.067, 0.067, 0.057);
  stamp(
    endplate,
    ochre,
    8,
    u,
    0.761,
    z + dir * 0.4805,
    0.113,
    0.113,
    1,
    0,
    dir > 0 ? 0 : pi,
  );
  stamp(
    endplate,
    walnut,
    7,
    u,
    0.761,
    z - dir * 0.451,
    0.123,
    0.123,
    1,
    0,
    dir > 0 ? pi : 0,
  );
  stamp(leg, teak, 7, u, 0.021, z + dir * 0.332);
  stamp(leg, teak, 7, u, 0.021, z - dir * 0.332);
  stamp(jewel, ochre, 8, u, 0.492, z + dir * 0.427, 0.073, 0.147, 0.037);
}

// Cut glass swags, sagging in a catenary between adjacent candle arms.
// One longitudinal ribbon per tier keeps the little highlights connected
// at range. Only the terminal glass prisms need full solid geometry.
function swag(radius, drop) {
  const v = [],
    idx = [];
  for (let i = 0; i <= 32; i++) {
    const t = (i % 4) / 4,
      a = (i * pi) / 16,
      y = drop * 4 * t * (t - 1),
      r = radius * (1 - 0.056 * 4 * t * (1 - t));
    v.push(
      Math.cos(a) * r,
      y - 0.021,
      Math.sin(a) * r,
      Math.cos(a) * r,
      y + 0.021,
      Math.sin(a) * r,
    );
    if (i) {
      const n = i * 2;
      idx.push(
        n - 2,
        n - 1,
        n,
        n - 1,
        n + 1,
        n,
        n - 2,
        n,
        n - 1,
        n - 1,
        n,
        n + 1,
      );
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.setIndex(idx.slice().filter((_, i) => i % 12 < 6));
  g.computeVertexNormals();
  g.setIndex(idx);
  return g;
}
const swags = [swag(1.119, 0.304), swag(0.65, 0.213)];
const crownArch = new T.RingGeometry(1, 1.134, 28, 1, 0, pi),
  trimArch = new T.RingGeometry(1, 1.021, 28, 1, 0, pi),
  star = new T.Shape();
for (let k = 0; k < 16; k++) {
  const a = (k * pi) / 8,
    r = k % 2 ? 0.61 : 1;
  if (!k) star.moveTo(r, 0);
  else star.lineTo(r * Math.cos(a), r * Math.sin(a));
}
star.closePath();
const estrella = new T.ShapeGeometry(star);

export function grandSalon(b) {
  const { stamp, box, panel } = b;
  for (const a of sides) {
    const x = 4.43 * a;
    salonPainting(b, a === 1 ? 3 : 4, 4.275 * a, 2.591, 11.787, 2.851, -1);
    // Paired voussoirs and fluted jambs flanking the north vault.
    for (const [geom, tint, w, h, z] of [
      [crownArch, walnut, 1.59, 1.46, -11.769],
      [trimArch, gold, 1.62, 1.49, -11.745],
      [trimArch, ochre, 1.755, 1.61, -11.745],
    ])
      stamp(geom, tint, tint === walnut ? 18 : 8, x, 2.57, z, w, h, 1);
    for (let i = 1; i < 14; i++) {
      const angle = (i * pi) / 14;
      stamp(
        jewel,
        i === 7 ? ivory : gold,
        8,
        x + 1.699 * Math.cos(angle),
        2.57 + 1.562 * Math.sin(angle),
        -11.733,
        0.052,
        i === 7 ? 0.239 : 0.12,
        0.059,
        0,
        0,
        angle - half,
      );
    }
    for (const k of sides) {
      const u = x + k * 1.672;
      box(walnut, 18, u, 1.31, -11.784, 0.178, 2.576, 0.171);
      box(ochre, 8, u, 1.309, -11.689, 0.056, 2.574, 0.042);
      box(gold, 8, u, 2.574, -11.751, 0.315, 0.128, 0.298);
      box(ochre, 8, u, 0.158, -11.748, 0.29, 0.26, 0.281);
    }
    // Recessed velvet wall fields and dark carved dado below the pictures.
    const u = 4.206 * a;
    panel(ruby, 21, u, 2.49, 11.794, 3.98, 4.44, 1, 0, pi);
    box(walnut, 18, u, 0.598, 11.741, 3.992, 1.171, 0.171);
    box(ochre, 8, u, 1.206, 11.716, 4.029, 0.059, 0.25);
    for (let k = -2; k <= 2; k++) {
      panel(ochre, 8, u + 0.749 * k, 0.627, 11.644, 0.7, 0.973, 1, 0, pi);
      panel(teak, 18, u + 0.749 * k, 0.627, 11.627, 0.622, 0.894, 1, 0, pi);
      stamp(
        estrella,
        gold,
        8,
        u + 0.749 * k,
        0.627,
        11.611,
        0.152,
        0.189,
        1,
        0,
        pi,
      );
    }
  }
  // Mudejar ceiling with inset eight-point stars and gilt spandrels.
  for (let i = -4; i <= 3; i++)
    for (const x of [-4.889, -1.629, 1.629, 4.889]) {
      const z = (i + 0.5) * 2.61;
      stamp(estrella, walnut, 18, x, 4.877, z, 1.366, 1.093, 1, half);
      stamp(estrella, ochre, 8, x, 4.865, z, 1.269, 0.984, 1, half);
      stamp(estrella, teak, 18, x, 4.853, z, 1.181, 0.919, 1, half);
      stamp(estrella, gold, 8, x, 4.84, z, 0.581, 0.581, 1, half);
      stamp(jewel, ochre, 8, x, 4.798, z, 0.251, 0.12, 0.251);
    }
  for (const z of [-5.2, 0, 5.2]) {
    for (let i = 0; i < 2; i++) {
      const y = 4.036 - i * 0.41;
      stamp(swags[i], i ? ivory : gold, 8, 0, y, z);
      for (let j = 0; j < 8; j++) {
        const a = ((j + 0.5) * pi) / 4,
          r = i ? 0.614 : 1.056;
        stamp(
          jewel,
          ivory,
          8,
          r * Math.cos(a),
          y - (i ? 0.263 : 0.369),
          z + r * Math.sin(a),
          0.045,
          0.119,
          0.045,
        );
      }
    }
  }
}

// Molded Breccia surround, inlaid corners and a bronze sun dial. Leave
// the brass sign, turning handle, route triggers and door jambs exposed.
export function vaultFrame({ box, stamp, panel }, z) {
  const ring = new T.RingGeometry(0.95, 1, 34);
  for (const s of sides) {
    box(0xb67244, 2, 2.317 * s, 2.066, z + 0.036, 0.385, 4.041, 0.256);
    box(ochre, 8, 2.317 * s, 0.27, z + 0.074, 0.496, 0.426, 0.361);
    box(ivory, 2, 2.317 * s, 3.984, z + 0.045, 0.517, 0.279, 0.354);
    for (const n of sides)
      box(
        gold,
        8,
        (2.317 + n * 0.095) * s,
        2.161,
        z + 0.176,
        0.045,
        3.293,
        0.041,
      );
    for (const n of sides) {
      const y = 1.897 + n * 1.473;
      stamp(estrella, ochre, 8, 1.811 * s, y, z + 0.11, 0.266, 0.299, 1);
      stamp(jewel, gold, 8, 1.811 * s, y, z + 0.12, 0.158, 0.165, 0.062);
    }
  }
  for (const [y, w, r, tint] of [
    [4.135, 5.253, 0.117, ochre],
    [4.24, 5.451, 0.092, ivory],
    [4.396, 5.225, 0.216, walnut],
    [4.525, 5.574, 0.079, gold],
  ]) {
    box(tint, tint === gold ? 8 : 18, 0, y, z + 0.023, w, r, 0.289);
  }
  for (let j = -8; j <= 8; j++)
    stamp(
      jewel,
      j % 2 ? gold : ivory,
      8,
      0.292 * j,
      4.399,
      z + 0.173,
      0.077,
      0.096,
      0.061,
    );
  stamp(ring, ochre, 8, 0, 1.9, z + 0.268, 1.105, 1.105, 1);
  for (let j = 0; j < 48; j++) {
    const a = (pi * j) / 24;
    panel(
      j % 4 ? ochre : gold,
      8,
      1.095 * Math.sin(a),
      1.9 + 1.095 * Math.cos(a),
      z + 0.275,
      j % 4 ? 0.022 : 0.044,
      j % 4 ? 0.088 : 0.18,
      1,
      0,
      0,
      -a,
    );
  }
}

const drape = new T.LatheGeometry(
  [
    [0.199, 0],
    [0.176, 0.127],
    [0.113, 0.758],
    [0.161, 1.867],
    [0.191, 2.303],
  ].map(([r, h]) => new T.Vector2(r, h)),
  7,
);
const braiding = new T.CylinderGeometry(1, 1, 1, 9, 1, true);
export function suiteDrapes({ box, stamp, panel }) {
  // Folded damask at the foot of the bed, with a woven bullion border.
  panel(0xf4d6ab, 22, -17.5, 1.072, -8.966, 3.608, 0.633, 1, -half);
  for (const k of sides) {
    panel(
      0x782e39,
      14,
      -17.5,
      1.076,
      -8.966 + k * 0.254,
      3.609,
      0.061,
      1,
      -half,
    );
    panel(gold, 8, -17.5, 1.08, -8.966 + k * 0.243, 3.611, 0.012, 1, -half);
  }
  for (let j = -3; j <= 3; j++) {
    stamp(
      estrella,
      ochre,
      8,
      -17.5 + j * 0.482,
      1.083,
      -8.966,
      0.172,
      0.172,
      1,
      -half,
    );
    panel(
      ruby,
      14,
      -17.5 + j * 0.482,
      1.087,
      -8.966,
      0.102,
      0.102,
      1,
      -half,
      0,
      pi / 4,
    );
  }
  for (const k of sides) {
    for (let j = 0; j < 3; j++) {
      const x = -17.5 + k * (1.56 + 0.136 * j),
        z = -8.307 - 0.066 * Math.sin(j * 2);
      stamp(drape, j === 1 ? 0x741623 : ruby, 14, x, 0.931, z, 0.749, 1, 0.706);
    }
    const x = -17.5 + 1.695 * k;
    stamp(braiding, ochre, 8, x, 1.701, -8.32, 0.247, 0.112, 0.179);
    stamp(jewel, gold, 8, x - 0.117 * k, 1.61, -8.161, 0.063, 0.155, 0.062);
    const u = -17.5 + 2.396 * k;
    for (const [y, r] of [
      [1.309, 0.357],
      [1.686, 0.236],
    ])
      stamp(braiding, ochre, 8, u, y, -10.68, r, 0.033, r);
    stamp(jewel, gold, 8, u, 1.773, -10.68, 0.053, 0.091, 0.053);
  }
  for (let j = -5; j <= 5; j++) {
    const x = -17.5 + j * 0.263;
    panel(ochre, 8, x, 0.5, -8.251, 0.239, 0.561);
    panel(teak, 18, x, 0.5, -8.247, 0.198, 0.505);
    stamp(jewel, gold, 8, x, 0.5, -8.237, 0.069, 0.135, 0.026);
  }
}
