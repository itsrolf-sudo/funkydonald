import { portals, belvedere, parasol, jewel as drop } from "./palmBeach.js";
import { salonPainting, poolMosaic } from "./villaCraft.js";
// Reusable profiles for plaster, carved wood, and cut-glass ornament.
// Profiles are stamped into the same opaque batches as the building.
import * as T from "three";
const gold = 0xffc45d,
  ochre = 0xc18148,
  limestone = 0xffe7be,
  teak = 0x703722,
  walnut = 0x462222,
  iron = 0x231b1b,
  jade = 0x154344,
  ruby = 0x861a2e,
  ivory = 0xfff4d5;
const pi = Math.PI,
  tau = pi * 2;

const pipe = new T.CylinderGeometry(1, 1, 1, 7, 1, true);
function profile(a, n = 10) {
  const g = new T.LatheGeometry(
    a.map(([x, y]) => new T.Vector2(x, y)),
    n,
  );
  // Discard the zero-area triangles that lathe caps create along their axis.
  const indices = [],
    count = a.length,
    src = g.index.array;
  for (let i = 0; i < src.length; i += 3) {
    const j = src[i],
      k = src[i + 1],
      l = src[i + 2];
    if (j % count === k % count && a[j % count][0] === 0) continue;
    if (k % count === l % count && a[k % count][0] === 0) continue;
    if (j % count === l % count && a[j % count][0] === 0) continue;
    indices.push(j, k, l);
  }
  return g.setIndex(indices);
}
const capital = profile(
  [
    [0.87, 0],

    [1.18, 0.5],
    [1.58, 0.76],
    [1.13, 1],
  ],
  12,
);
const cornice = profile([
  [0.95, 0],
  [1, 0.11],

  [0.68, 0.59],
  [0.65, 1],
]);
const lamp = profile(
  [
    [0, 0],
    [0.82, 0.17],
    [1, 0.82],
    [0.65, 1],
    [0, 1],
  ],
  6,
);
const finial = profile(
  [
    [0, 0],
    [0.7, 0.07],
    [1, 0.28],
    [0.78, 0.65],
    [0.14, 1],
  ],
  7,
);
const coupe = profile(
  [
    [0, 0],
    [0.66, 0.184],
    [0.963, 0.526],
    [1, 1],
    [0.898, 0.95],
    [0.733, 0.49],
    [0, 0.325],
  ],
  7,
);
// Flatware has a broad blade and a narrow stem. Inlay the tops
// at table height alongside each place setting, without hidden faces.
const cutlery = new T.ShapeGeometry(
  new T.Shape(
    [
      [-0.015, -0.25],
      [0.015, -0.25],
      [0.021, -0.212],
      [0.012, 0.056],
      [0.036, 0.109],
      [0.028, 0.232],
      [0.01, 0.263],
      [-0.018, 0.264],
      [-0.011, 0.069],
      [-0.022, -0.22],
    ].map((v) => new T.Vector2(...v)),
  ),
);
const cup = profile(
  [
    [0, 0],
    [1, 0.41],
    [0.68, 0.69],
    [0, 1],
  ],
  6,
);
export function loggia(b) {
  const { box, stamp, rod } = b;
  // The two entrances sit on opposite approaches. Match their hood moulds.
  for (const s of [-1, 1]) {
    // The ochre impost and glazed belt follow the limestone shafts below
    // the capitals of the motor court, clear of the hanging lanterns.
    for (const x of [2.71, 6.4]) {
      const r = x < 3 ? 0.246 : 0.342;
      for (const [y, h, tint] of [
        [0.382, 0.221, jade],
        [0.527, 0.067, ochre],
        [3.827, 0.138, ochre],
      ])
        stamp(
          pipe,
          tint,
          tint === jade ? 3 : 20,
          x * s,
          y,
          x < 3 ? -12.24 : -12.2,
          r,
          h,
          r,
        );
    }
    for (const x of [2.71, 6.4, 13.9, 20.6]) {
      for (const z of x < 3 ? [-12.24] : [-12.2, 12.2]) {
        const r = x < 3 ? 0.22 : 0.31;
        stamp(capital, limestone, 20, s * x, 3.89, z, r, 0.66, r);
        box(ochre, 20, s * x, 4.28, z, 3 * r, 0.1, 3 * r);
        box(limestone, 20, s * x, 0.13, z, 3.25 * r, 0.26, 3.25 * r);
      }
    }
    for (const x of [1.65, 4.95]) {
      // Green glazed encaustic collars below the limestone capitals.
      for (const [y, r, tint, h] of [
        [0.42, 0.316, ochre, 0.092],
        [0.523, 0.283, jade, 0.115],
        [1.878, 0.269, jade, 0.146],
        [1.984, 0.295, ochre, 0.066],
      ])
        stamp(pipe, tint, tint === jade ? 3 : 8, x * s, y, 14.5, r, h, r);
      for (const side of [-1, 1]) {
        const u = x * s + side * 0.212;
        stamp(
          drop,
          0xf1b96f,
          20,
          u,
          2.343,
          14.808,
          0.092,
          0.229,
          0.073,
          0,
          0,
          -side * 0.424,
        );
        stamp(drop, jade, 3, u, 2.413, 14.87, 0.042, 0.059, 0.037);
      }
      stamp(capital, limestone, 20, x * s, 1.91, 14.5, 0.25, 0.64, 0.25);
      box(ochre, 20, x * s, 2.55, 14.5, 0.83, 0.12, 0.83);
      box(limestone, 20, x * s, 0.19, 14.5, 0.76, 0.37, 0.76);
    }
    // Paneled entrance doors with bronze hinges and raised diamond inlays.
    for (const y of [0.65, 1.93, 3.21]) {
      box(walnut, 7, 1.87 * s, y, 11, 0.095, 1.12, 1.76);
      box(ochre, 8, 1.818 * s, y, 11, 0.046, 0.98, 1.65);
      box(teak, 18, 1.79 * s, y, 11, 0.034, 0.89, 1.56);
      stamp(drop, gold, 8, 1.77 * s, y, 11, 0.063, 0.36, 0.4);
    }
    for (const x of [2.23, 4.37]) {
      box(walnut, 7, s * x, 2.21, 12.22, 0.25, 4.42, 0.16);
      box(limestone, 20, s * x, 2.21, 12.33, 0.12, 4.42, 0.1);
    }
    // Ruby and amber glazing in the blind bays on either side of the ballroom.
    const x = s * 3.3;
    box(teak, 18, x, 2.44, 12.209, 2.08, 3.44, 0.112);
    box(jade, 3, x, 2.4, 12.284, 1.87, 3.11, 0.064);
    for (let i = -3; i <= 3; i++) {
      b.post(ochre, 8, x + i * 0.271, 2.42, 12.331, 0.035, 3.07, 0.04);
      box(ochre, 8, x, 2.42 + i * 0.42, 12.336, 1.93, 0.042, 0.049);
    }
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        stamp(
          drop,
          i === 0 || j === 0 ? 0xd88b48 : 0x84152c,
          3,
          x + i * 0.544,
          2.42 + j * 0.844,
          12.329,
          0.206,
          0.34,
          0.104,
        );
    box(limestone, 20, x, 0.794, 12.36, 2.39, 0.21, 0.32);
    box(ochre, 20, x, 4.079, 12.39, 2.54, 0.165, 0.41);
  }
  portals(b);
  for (const s of [-1, 1])
    for (const x of [2.71, 6.4]) {
      const u = x * s,
        z = -12.493;
      box(iron, 0, u, 2.26, z, 0.074, 1.41, 0.191);
      rod(iron, 0, [u, 2.93, z], [u, 2.93, z - 0.49], 0.05, true);
      rod(iron, 0, [u, 2.56, z], [u, 2.93, z - 0.31], 0.04, true);
      stamp(pipe, iron, 8, u, 2.87, z - 0.4, 0.034, 0.15, 0.034);
      stamp(lamp, 0xffbd56, 9, u, 2.03, z - 0.4, 0.19, 0.58, 0.19);
      stamp(cover, iron, 8, u, 2.68, z - 0.4, 0.28, 0.31, 0.28);
      stamp(drop, gold, 8, u, 2.03, z - 0.4, 0.121, 0.2, 0.121);
    }
  // The back and upper faces of each rafter die into the eave.
  const rafter = new T.BoxGeometry();
  rafter.setIndex([
    ...rafter.index.array.slice(0, 12),
    ...rafter.index.array.slice(18, 30),
  ]);
  // Expand once, so the shared stamp builder drops the unused normals.
  const cutRafter = rafter.toNonIndexed();
  // Decorative red clay ridge caps and dentils beneath projecting eaves.
  for (const s of [-1, 1]) {
    for (const x of [-14, 0, 14]) {
      const y = x === 0 ? 5.57 : 5.14,
        w = x === 0 ? 15.6 : 16;
      box(ochre, 7, x, y, 12.53 * s, w - 0.54, 0.115, 0.31);
      for (let i = -9; i <= 9; i++)
        stamp(
          cutRafter,
          teak,
          7,
          x + i * 0.787,
          y - 0.21,
          12.35 * s,
          0.19,
          0.28,
          0.56,
          0.27,
          s > 0 ? 0 : pi,
        );
    }
    for (let j = -2; j <= 2; j++) {
      box(limestone, 20, j * 1.12, 17.56, -3 + 2.86 * s, 0.42, 0.54, 0.37);
      box(limestone, 20, 2.86 * s, 17.56, -3 + j * 1.12, 0.37, 0.54, 0.42);
    }
    for (const u of [-1.68, 0, 1.68]) {
      for (const y of [9.9, 12.28]) {
        box(
          limestone,
          20,
          u,
          y + (y > 11 ? 1.06 : 0.87),
          -3 + 3.22 * s,
          1.12,
          0.16,
          0.32,
        );
        box(
          limestone,
          20,
          3.22 * s,
          y + (y > 11 ? 1.06 : 0.87),
          -3 + u,
          0.32,
          0.16,
          1.12,
        );
        box(ochre, 20, u, y, -3 + 3.24 * s, 0.058, 1.65, 0.08);
        box(ochre, 20, 3.24 * s, y, -3 + u, 0.08, 1.65, 0.058);
      }
    }
  }
}
// A pyramidal brass boss is flush on its rear where the iron bars meet.
const brassBoss = new T.ConeGeometry(1, 1, 4, 1, true)
  .rotateX(pi / 2)
  .translate(0, 0, 0.5);
const ironBar = new T.CylinderGeometry(0.699, 0.699, 1, 3, 1, true);
const cover = new T.ConeGeometry(1, 1, 6);
export function fanlight(b, x, z, s) {
  const { box, stamp } = b;
  for (const k of [-1, 1]) {
    const u = x + k * 1.35;
    b.panel(
      0x345b3c,
      7,
      u,
      2.47,
      z + 0.145 * s,
      0.53,
      3.23,
      1,
      0,
      s < 0 ? pi : 0,
    );
    // Pitch the louvres into the light. The broad rails occupy every
    // fourth slot, so no extra vanes are hidden underneath them.
    for (let i = 1; i < 12; i++)
      if (i % 4)
        b.panel(
          i % 2 ? 0x254c3c : 0x224230,
          7,
          u,
          1.062 + 0.229 * i,
          z + 0.184 * s,
          0.424,
          0.149,
          1,
          -0.46,
          s < 0 ? pi : 0,
        );
    for (const y of [1.06, 1.96, 2.88, 3.78])
      b.panel(
        0x1c382b,
        7,
        u,
        y,
        z + 0.168 * s,
        0.52,
        0.094,
        1,
        0,
        s < 0 ? pi : 0,
      );
    b.post(ochre, 20, x + 1.076 * k, 2.43, z + 0.17 * s, 0.118, 3.39, 0.24);
  }
  box(ochre, 20, x, 4.07, z + 0.23 * s, 2.6, 0.115, 0.34);
  box(limestone, 20, x, 4.37, z + 0.23 * s, 2.83, 0.093, 0.51);
  stamp(drop, gold, 8, x, 4.24, z + 0.4 * s, 0.17, 0.21, 0.08);
  // Iron balcony lozenges with aged brass bosses.
  for (let i = -2; i <= 2; i++) {
    const u = x + i * 0.48;
    stamp(
      brassBoss,
      ochre,
      8,
      u,
      1.033,
      z + 0.738 * s,
      0.1,
      0.12,
      0.047,
      0,
      s > 0 ? 0 : pi,
    );
    for (const a of [-1, 1])
      stamp(
        ironBar,
        iron,
        0,
        u,
        1.06,
        z + 0.727 * s,
        0.026,
        0.77,
        0.027,
        0,
        0,
        a * 0.69,
      );
  }
}
function swags(b, x, z, facing, color) {
  // One continuous pleated panel, narrower at the cords. Correct normals on both walls.
  const { stamp, box } = b;
  const panel = new T.PlaneGeometry(1, 1, 14, 3),
    p = panel.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / 15),
      col = i % 15,
      w = [0.95, 0.54, 0.36, 0.64][row];
    p.setXYZ(
      i,
      w * (col / 14 - 0.5),
      [4.19, 2.4, 1.7, 0.15][row],
      (col % 2) * 0.11,
    );
  }
  panel.computeVertexNormals();
  for (const side of [-1, 1]) {
    const u = x + side * 1.381;
    stamp(panel, color, 14, u, 0, z, 0.98, 1, 1, 0, facing < 0 ? pi : 0);
    box(gold, 8, u, 1.71, z, 0.42, 0.09, 0.243);
    stamp(
      drop,
      gold,
      8,
      u - side * 0.164,
      1.5,
      z + facing * 0.11,
      0.056,
      0.2,
      0.056,
    );
  }
  box(teak, 7, x, 4.21, z, 3.86, 0.25, 0.32);
  box(gold, 8, x, 4.07, z, 3.92, 0.055, 0.31);
  // Each gathered silk valance follows a scalloped hem.
  for (let j = -1; j <= 1; j++) {
    const u = x + j * 1.27;
    b.panel(
      color,
      14,
      u,
      3.979,
      z + 0.133 * facing,
      1.264,
      0.228,
      1,
      0,
      facing < 0 ? pi : 0,
    );
    stamp(
      disc,
      ochre,
      8,
      u,
      3.943,
      z + 0.138 * facing,
      0.63,
      0.239,
      1,
      0,
      facing < 0 ? pi : 0,
    );
    stamp(
      disc,
      color,
      14,
      u,
      3.951,
      z + 0.145 * facing,
      0.626,
      0.21,
      1,
      0,
      facing < 0 ? pi : 0,
    );
    stamp(drop, gold, 8, u, 3.654, z + 0.137 * facing, 0.047, 0.108, 0.046);
  }
}
export function salonWindow(b, x, z) {
  swags(b, x, z > 0 ? 11.5 : -11.5, z > 0 ? -1 : 1, x > 0 ? jade : ruby);
}
export function ballroom(b) {
  const { stamp, post, box } = b;
  // Hand-painted ceiling panels set into a carved hardwood coffer grid.
  for (let k = -4; k <= 4; k++) {
    const z = k * 2.61;
    box(walnut, 7, 0, 4.77, z, 13.69, 0.19, 0.23);
    box(ochre, 8, 0, 4.656, z, 13.58, 0.056, 0.105);
    for (const x of [-4.9, -1.63, 1.63, 4.9]) {
      stamp(cup, ochre, 8, x, 4.58, z, 0.275, 0.154, 0.275);
      stamp(drop, gold, 8, x, 4.58, z, 0.167, 0.081, 0.167);
    }
  }
  for (const x of [-6.49, -3.27, 3.27, 6.49]) {
    box(teak, 7, x, 4.79, 0, 0.214, 0.202, 23.92);
    box(gold, 8, x, 4.666, 0, 0.105, 0.05, 23.86);
  }
  for (const s of [-1, 1]) {
    // Scalloped capitals and pilaster bases, gilded cove and soft wall fixtures.
    for (const z of [-10.8, -5.4, -2.54, 2.54, 5.4, 10.8]) {
      const x = s * 6.61;
      stamp(capital, limestone, 20, x, 3.79, z, 0.297, 0.683, 0.297);
      stamp(cornice, limestone, 20, x, 0.28, z, 0.477, 0.37, 0.477);
      box(teak, 7, x, 0.14, z, 0.91, 0.28, 0.91);
      // Long cut-brass backplate and two tapered pendants behind each sconce.
      stamp(drop, 0xb87432, 8, 6.339 * s, 2.534, z, 0.068, 0.66, 0.181);
      stamp(drop, jade, 3, 6.286 * s, 2.079, z, 0.058, 0.157, 0.077);
      stamp(cup, gold, 8, 6.11 * s, 2.43, z, 0.204, 0.147, 0.204);
      stamp(drop, gold, 8, 6.11 * s, 2.29, z, 0.066, 0.19, 0.066);
    }
    for (const z of [-8, 0, 8]) {
      for (const a of [-1, 1]) {
        const u = z + a * 1.42;
        box(teak, 18, 6.78 * s, 1.51, u, 0.26, 3.02, 0.19);
        box(gold, 8, 6.63 * s, 1.51, u, 0.045, 3.02, 0.065);
      }
      box(teak, 7, 6.72 * s, 3.04, z, 0.38, 0.14, 3.14);
      box(ochre, 8, 6.72 * s, 3.83, z, 0.36, 0.092, 3.14);
      stamp(drop, gold, 8, 6.57 * s, 4.08, z, 0.105, 0.27, 0.32);
    }
    for (const x of [1.17, 1.36, 1.96, 5.7])
      box(
        x === 1.36 ? teak : ochre,
        8,
        x * s,
        0.044,
        0.11,
        x === 1.17 ? 0.026 : 0.083,
        0.01,
        23.81,
      );
    for (let k = -7; k <= 7; k++)
      stamp(drop, teak, 7, 1.699 * s, 0.041, k * 1.505, 0.19, 0.004, 0.31);
  }
  // Richly patterned verde-antique dados reinforce the base of the
  // pilasters on both sides of the gallery. Brass fillets cap the stone.
  for (const a of [-1, 1])
    for (const z of [-10.8, -5.4, -2.54, 2.54, 5.4, 10.8]) {
      stamp(pipe, jade, 2, a * 6.61, 0.784, z, 0.331, 0.286, 0.331);
      stamp(pipe, gold, 8, a * 6.61, 0.949, z, 0.336, 0.044, 0.336);
      stamp(drop, ochre, 8, a * 6.307, 0.786, z, 0.024, 0.103, 0.073);
    }
  // Murano glass teardrops around each chandelier on two tiers of gilded hoops.
  const halfRing = new T.TorusGeometry(1, 0.026, 3, 16);
  for (const z of [-5.2, 0, 5.2]) {
    // A cut crystal pendant and ruby collar anchor the central spindle.
    stamp(drop, ivory, 3, 0, 3.361, z, 0.189, 0.336, 0.189);
    stamp(pipe, 0xb54422, 3, 0, 3.603, z, 0.139, 0.147, 0.139);
    stamp(drop, gold, 8, 0, 3.043, z, 0.055, 0.081, 0.055);
    stamp(cornice, gold, 8, 0, 4.65, z, 0.48, 0.18, 0.48, pi);
    stamp(pipe, gold, 8, 0, 4.15, z, 0.072, 1.14, 0.072);
    for (let i = 0; i < 2; i++) {
      const y = 4.036 - i * 0.41,
        r = 1.125 - i * 0.47;
      stamp(halfRing, gold, 8, 0, y, z, r, r, r, pi / 2);
      for (let j = 0; j < 16; j++) {
        const angle = (tau * j) / 16,
          x = Math.cos(angle) * r,
          v = z + Math.sin(angle) * r;
        if (j % 2 === 0) {
          // Each square arm joins the hub and hoop. Both end caps are buried.
          post(
            gold,
            8,
            x * 0.5,
            (4.58 + y) * 0.5,
            (v + z) * 0.5,
            0.036,
            Math.hypot(r, 4.58 - y),
            0.036,
            -Math.atan2(r, 4.58 - y),
            half - angle,
          );
          stamp(cup, gold, 8, x, y - 0.072, v, 0.107, 0.133, 0.107);
          if (!i)
            stamp(
              drop,
              0xc97531,
              8,
              x * 0.54,
              (4.58 + y) * 0.5,
              z + (v - z) * 0.54,
              0.066,
              0.093,
              0.066,
            );
          stamp(drop, 0xffda99, 9, x, y + 0.148, v, 0.067, 0.169, 0.067);
        }
        stamp(
          drop,
          j % 2 ? ivory : 0xffbc83,
          j % 2 ? 8 : 9,
          x,
          y - 0.194,
          v,
          0.078,
          j % 2 ? 0.25 : 0.151,
          0.078,
        );
      }
    }
    stamp(finial, gold, 8, 0, 3.24, z, 0.305, 0.52, 0.305);
    stamp(drop, 0xffd49a, 9, 0, 3.205, z, 0.131, 0.209, 0.131);
  }
}
export function salonDetail(b) {
  const { stamp, box } = b;
  // Four-poster tester bed, pleated canopy and bedside lamps.
  for (const s of [-1, 1]) {
    for (const z of [-11.43, -8.36]) {
      const x = -17.5 + 1.79 * s;
      stamp(pipe, teak, 7, x, 1.879, z, 0.067, 3.1, 0.067);
      stamp(cup, gold, 8, x, 3.43, z, 0.135, 0.15, 0.135);
      stamp(finial, gold, 8, x, 3.55, z, 0.096, 0.27, 0.096);
    }
    stamp(cornice, 0xffd595, 9, -17.5 + 2.4 * s, 1.3, -10.68, 0.36, 0.39, 0.36);
    box(walnut, 7, -17.5 + 1.79 * s, 3.43, -9.9, 0.127, 0.146, 3.21);
    box(ruby, 14, -17.5 + 1.79 * s, 3.28, -9.9, 0.107, 0.29, 3.22);
  }
  box(teak, 7, -17.5, 3.48, -9.9, 3.72, 0.105, 3.3);
  box(ruby, 14, -17.5, 3.31, -8.307, 3.66, 0.26, 0.069);
  box(gold, 8, -17.5, 3.18, -8.3, 3.68, 0.034, 0.08);
  for (let i = -3; i <= 3; i++)
    stamp(drop, gold, 8, -17.5 + i * 0.44, 3.091, -8.27, 0.043, 0.15, 0.043);
  for (const x of [-17.5, -10.5]) {
    const inner = x === -10.5;
    if (inner) {
      // A writing set on the walnut desk in the executive office.
      box(jade, 19, x, 1.043, -1.68, 1.58, 0.023, 0.747);
      for (let i = 0; i < 3; i++)
        box(
          ivory,
          0,
          x + 0.6 + i * 0.08,
          1.063 + i * 0.015,
          -1.64,
          0.46,
          0.009,
          0.56,
          0,
          i * 0.154,
        );
      for (let i = 0; i < 4; i++)
        box(
          [teak, ruby, jade, ivory][i],
          7,
          x - 1.8,
          1.097 + i * 0.122,
          -1.7,
          0.546,
          0.112,
          0.61,
          0,
          i * 0.12,
        );
    } else {
      swags(b, -17.5, 4.583, 1, ruby);
    }
  }
  // A different view on each wall in a salon. Pair works across the two
  // separate dining rooms and reserve the wide frames for the entrance.
  for (const [id, x, z, s] of [
    [2, -10.5, -4.25, -1],
    [0, 10.5, -4.25, -1],
    [1, 17.5, 4.25, 1],
    [0, 17.5, 3.75, -1],
    [1, 10.5, -3.75, 1],
    [2, 10.5, 3.75, -1],
    [2, 17.5, -3.75, 1],
  ])
    salonPainting(b, id, x, 2.7, z, 2.66, s);
  // Fitted seats with tapered spindles leave the center aisle clear.
  for (const [x, z] of [
    [17.45, -8],
    [17.45, 0],
    [10.52, 0],
  ]) {
    for (const s of [-1, 1])
      for (const k of [-1, 0, 1]) {
        const a = x + 1.33 * k,
          v = z + s * 3.02;
        b.post(teak, 7, a, 0.244, v, 0.414, 0.439, 0.41);
        stamp(
          pipe,
          gold,
          8,
          a - 0.39,
          0.976,
          z + s * 1.855,
          0.017,
          0.216,
          0.017,
        );
        stamp(
          coupe,
          0xb78565,
          3,
          a - 0.39,
          1.049,
          z + s * 1.855,
          0.109,
          0.137,
          0.109,
        );
        box(jade, 14, a, 0.48, v, 0.75, 0.167, 0.62);
        box(walnut, 7, a, 0.81, v + s * 0.28, 0.747, 0.907, 0.119);
        b.panel(
          jade,
          14,
          a,
          0.895,
          v + s * 0.201,
          0.614,
          0.58,
          1,
          0,
          s > 0 ? pi : 0,
        );
        box(ochre, 8, a, 1.24, v + s * 0.28, 0.78, 0.08, 0.144);
        stamp(drop, gold, 8, a, 0.905, v + s * 0.15, 0.084, 0.1, 0.049);
        for (const d of [-1, 1])
          stamp(
            cutlery,
            0xeee2c1,
            8,
            a + d * 0.435,
            0.856,
            z + s * 2.16,
            1,
            1,
            1,
            -half,
            s > 0 ? 0 : pi,
          );
      }
  }
}

// A soft cushion with rounded seams. Share the profile across all the sofas.
export const upholstered = (() => {
  const shape = new T.BufferGeometry(),
    pos = [],
    idx = [];
  const profile = [
    [-0.415, -0.5],
    [0.415, -0.5],
    [0.5, -0.35],
    [0.5, 0.35],
    [0.415, 0.5],
    [-0.415, 0.5],
    [-0.5, 0.35],
    [-0.5, -0.35],
  ];
  for (const [z, w] of [
    [-0.5, 0.8],
    [-0.38, 1],
    [0.38, 1],
    [0.5, 0.8],
  ]) {
    for (const [x, y] of profile) pos.push(x * w, y * w, z);
  }
  for (let v = 0; v < 24; v++) {
    const k = v % 8 === 7 ? v - 7 : v + 1;
    idx.push(v, k, k + 8, v, k + 8, v + 8);
  }
  for (let i = 1; i <= 6; i++) idx.push(0, i + 1, i, 24, 24 + i, 25 + i);
  shape.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  shape.setIndex(idx);
  shape.computeVertexNormals();
  return shape;
})();

const half = pi / 2,
  disc = new T.CircleGeometry(1, 16);
// Gold parasols, woven chaises and a glazed tile waterline along the Beach Club.
// Set the supports beyond the playable lip of the pool, out of the swim lane.
export function poolDeck(b) {
  poolMosaic(b);
  const { stamp, box, panel } = b;
  const water = new T.PlaneGeometry(6.7, 13.04, 10, 16).rotateX(-half);
  box(0xe5d2b3, 20, 26.9, 0.071, 0, 7.26, 0.248, 13.68);
  stamp(water, 0x23abc5, 10, 26.9, 0.245, 0);
  for (const s of [-1, 1]) {
    box(0x1c516a, 3, 26.9 + s * 3.375, 0.214, 0, 0.094, 0.112, 13.12);
    box(0x1c516a, 3, 26.9, 0.214, 6.545 * s, 6.756, 0.112, 0.094);
    box(ivory, 20, 26.9 + s * 3.5, 0.242, 0, 0.237, 0.124, 13.685);
    box(ivory, 20, 26.9, 0.242, 6.705 * s, 6.77, 0.124, 0.272);
    for (let i = -7; i < 8; i++)
      panel(
        0xaf9464,
        20,
        26.9 + s * 3.5,
        0.305,
        i * 0.85,
        0.241,
        0.014,
        1,
        -half,
      );
    for (let i = -3; i < 4; i++)
      panel(
        0xaf9464,
        20,
        26.9 + i * 0.85,
        0.305,
        6.7 * s,
        0.014,
        0.276,
        1,
        -half,
      );
    // Curved chrome rails returning into the coping.
    for (const u of [0, 0.91]) {
      const a = 25.2 + u;
      stamp(
        ladderRail,
        0xcecbc0,
        8,
        a,
        0.572,
        6.53 * s,
        0.31,
        0.385,
        0.315,
        0,
        half,
      );
      stamp(pipe, 0xcecbc0, 8, a, 0.425, 6.84 * s, 0.034, 0.31, 0.034);
      stamp(pipe, 0xcecbc0, 8, a, 0.41, 6.22 * s, 0.034, 0.35, 0.034);
    }
    const x = 32.09,
      z = 4.27 * s;
    stamp(pipe, teak, 7, x, 1.5, z, 0.052, 3, 0.052);
    stamp(cup, limestone, 20, x, 0, z, 0.29, 0.2, 0.29);
    parasol(b, x, z);
    stamp(finial, gold, 8, x, 2.975, z, 0.072, 0.18, 0.072);
    for (const k of [-1, 1]) {
      const v = z + k * 0.806;
      for (const sign of [-1, 1]) {
        box(teak, 7, x + 0.71 * sign, 0.194, v, 0.119, 0.388, 0.77);
        box(teak, 7, x, 0.355, v + sign * 0.345, 2.23, 0.104, 0.089);
      }
      stamp(upholstered, ivory, 14, x - 0.373, 0.461, v, 1.55, 0.166, 0.809);
      stamp(
        upholstered,
        ivory,
        14,
        x + 0.697,
        0.709,
        v,
        0.88,
        0.166,
        0.809,
        0,
        0,
        0.624,
      );
      for (let i = -3; i <= 3; i++)
        panel(
          0xd69a35,
          14,
          x - 0.372,
          0.546,
          v + i * 0.099,
          1.47,
          0.037,
          1,
          -half,
        );
    }
  }
}
const ladderRail = new T.TorusGeometry(1, 0.102, 5, 10, pi);

// Cut-stone belfry and tall lantern. The terracotta ridges meet at the
// corner standards, under the pale finial visible above the palms.
export function bellTower(b) {
  belvedere(b);
  const { box, stamp, panel } = b;
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const x = 2.77 * s,
        z = -3 + 2.77 * t;
      for (const y of [8.93, 11.09, 13.13])
        box(0xd6a271, 20, x, y, z, 0.79, 0.19, 0.804);
      stamp(finial, limestone, 20, x, 18.25, z, 0.216, 1.21, 0.216);
      const a = 20.6 * s,
        v = 12 * t;
      box(0xbf865b, 20, a, 7.51, v, 0.867, 0.193, 0.847);
      for (const k of [-1, 1])
        box(limestone, 20, a + 0.318 * k, 7.718, v, 0.175, 0.426, 0.74);
      box(0xb25734, 1, a, 7.98, v, 1.012, 0.169, 0.904);
      stamp(finial, limestone, 20, a, 8.05, v, 0.143, 0.535, 0.143);
    }
    for (const u of [-1.68, 0, 1.68]) {
      for (const y of [9.9, 12.28]) {
        panel(
          ochre,
          20,
          u,
          y,
          -3 + 3.205 * s,
          0.856,
          0.079,
          1,
          0,
          s < 0 ? pi : 0,
        );
        panel(ochre, 20, 3.205 * s, y, -3 + u, 0.856, 0.079, 1, 0, s * half);
      }
    }
    for (const u of [-2.49, -0.84, 0.84, 2.49]) {
      stamp(cup, limestone, 20, u, 16.511, -3 + 2.56 * s, 0.341, 0.24, 0.341);
      if (Math.abs(u) < 2)
        stamp(cup, limestone, 20, 2.56 * s, 16.511, -3 + u, 0.341, 0.24, 0.341);
    }
  }
  stamp(finial, ivory, 20, 0, 21.54, -3, 0.317, 1.77, 0.317);
}

// A pointed archivolt in a single mirrored band, open beneath the spring.
// Use both reveals and paired narrow inlays to catch oblique window light.
function ogeeBand(width, rise, thick) {
  const p = [],
    idx = [];
  for (let i = 0; i <= 16; i++) {
    const a = (i / 8 - 1) * half;
    const u = Math.sin(a),
      v = 1 - Math.pow(1 - Math.cos(a), 0.555);
    p.push(u * width, v * rise, 0, u * (width + thick), v * (rise + thick), 0);
    if (i) {
      const j = i * 2;
      idx.push(j - 2, j, j - 1, j - 1, j, j + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const fan = ogeeBand(1.101, 0.633, 0.127),
  curve = ogeeBand(1.42, 1.225, 0.114);
const inset = ogeeBand(1.284, 1.154, 0.045);
export function terrace(b) {
  const { box, stamp, panel } = b;
  for (const s of [-1, 1]) {
    for (const z of [-10, -6, -2, 2, 6, 10]) {
      const x = 21.395 * s;
      stamp(fan, limestone, 20, x, 3.846, z, 1, 1, 1, 0, half * s);
      for (const u of [-1, 1]) {
        box(0x254937, 7, 21.29 * s, 2.388, z + 1.495 * u, 0.115, 3.1, 0.456);
        for (let j = -4; j <= 4; j++)
          panel(
            0x102822,
            7,
            21.359 * s,
            2.39 + 0.314 * j,
            z + 1.495 * u,
            0.452,
            0.066,
            1,
            0,
            half * s,
          );
        panel(
          limestone,
          4,
          x,
          2.418,
          z + u * 0.54,
          0.047,
          3.009,
          1,
          0,
          half * s,
        );
      }
      for (const v of [1.76, 2.71, 3.58])
        panel(limestone, 4, x, v, z, 2.33, 0.047, 1, 0, half * s);
    }
    const x = 2.71 * s;
    for (const y of [1.46, 2.57, 3.65]) {
      stamp(pipe, 0xc8936b, 20, x, y, -12.24, 0.245, 0.075, 0.245);
    }
  }
  // Gilt rays behind the club insignia.
  for (let k = 0; k < 24; k++) {
    const a = (tau * k) / 24;
    stamp(
      drop,
      k % 2 ? ochre : gold,
      8,
      Math.sin(a) * 1.505,
      2.47 + Math.cos(a) * 1.505,
      -12.263,
      0.061,
      k % 2 ? 0.118 : 0.201,
      0.046,
      0,
      0,
      -a,
    );
  }
}

// Gilded lancets, inset piers and coved plaster echoes of the great hall.
// Leave the signs and all three through-aisles open on each side.
export function arches(b) {
  const { box, stamp, panel } = b;
  for (const s of [-1, 1]) {
    const facing = -half * s;
    for (const k of [-8, 0, 8]) {
      stamp(curve, gold, 8, 6.563 * s, 3.104, k, 1, 0.984, 1, 0, facing);
      stamp(inset, ochre, 8, 6.559 * s, 3.104, k, 1, 0.966, 1, 0, facing);
      for (const sign of [-1, 1]) {
        const z = k + 1.851 * sign;
        panel(0xd7a56d, 18, 6.832 * s, 2.816, z, 0.492, 3.046, 1, 0, facing);
        for (let j = 0; j < 7; j++)
          stamp(
            drop,
            j % 2 ? 0x407172 : gold,
            8,
            6.802 * s,
            1.529 + j * 0.43,
            z,
            0.051,
            0.19,
            0.184,
          );
        for (const u of [-1, 1])
          panel(
            gold,
            8,
            6.8 * s,
            2.847,
            z + u * 0.253,
            0.04,
            3.062,
            1,
            0,
            facing,
          );
      }
    }
    for (const k of [-4, 4]) {
      // Boudoir mirrors above carved dado panels between the portières.
      const x = s * 6.82;
      panel(teak, 18, x, 2.791, k, 1.81, 3.02, 1, 0, facing);
      panel(gold, 8, x - 0.016 * s, 2.791, k, 1.74, 2.954, 1, 0, facing);
      panel(0x3c5354, 3, x - 0.022 * s, 2.791, k, 1.608, 2.819, 1, 0, facing);
      stamp(fan, ochre, 8, x - 0.036 * s, 3.289, k, 0.645, 1.223, 1, 0, facing);
      for (const l of [-1, 1])
        panel(
          ochre,
          8,
          x - 0.032 * s,
          2.416,
          k + l * 0.721,
          0.058,
          1.81,
          1,
          0,
          facing,
        );
      for (let j = 0; j < 6; j++)
        stamp(
          drop,
          gold,
          8,
          x - 0.071 * s,
          1.57,
          k + 0.25 * (j - 2.5),
          0.07,
          0.079,
          0.061,
        );
    }
    box(0x885633, 18, s * 6.638, 4.501, 0, 0.407, 0.156, 23.611);
    box(gold, 8, s * 6.422, 4.497, 0, 0.038, 0.069, 23.615);
    for (let i = -5; i <= 5; i++) {
      const v = i * 2.027;
      // Black and Breccia inlay set flush into the pale marble.
      panel(0x67351d, 7, 4.173 * s, 0.032, v, 2.96, 1.824, 1, -half);
      panel(0xd7b283, 2, 4.173 * s, 0.033, v, 2.856, 1.733, 1, -half);
      panel(ivory, 2, 4.173 * s, 0.034, v, 2.782, 1.672, 1, -half);
      panel(ochre, 8, 4.173 * s, 0.035, v, 0.471, 0.471, 1, -half, pi * 0.25);
    }
  }
  // Add a graduated waterfall of little crystals around each chandelier.
  for (const z of [-5.2, 0, 5.2]) {
    for (let j = 0; j < 24; j++) {
      const a = (tau * j) / 24,
        t = 0.345 + 0.094 * Math.sin(a * 3);
      const x = 0.421 * Math.sin(a),
        v = z + 0.421 * Math.cos(a);
      stamp(
        drop,
        j % 3 ? 0xffe2af : ivory,
        j % 3 ? 8 : 9,
        x,
        3.523 - t * 0.44,
        v,
        0.049,
        t * 0.525,
        0.049,
      );
    }
  }
}

// Small octagonal plaster recesses with a gilt central rose above each salon.
const medallion = new T.CircleGeometry(1, 8, pi / 8);
export function clubCeilings({ panel, stamp }) {
  for (const x of [-17.5, -10.5, 10.5, 17.5])
    for (const z of [-8, 0, 8]) {
      for (const [r, y, c, k] of [
        [2.18, 4.728, 0x824622, 7],
        [2.06, 4.72, gold, 8],
        [1.973, 4.715, ivory, 5],
        [1.151, 4.704, ochre, 8],
      ]) {
        stamp(medallion, c, k, x, y, z, r, r, 1, half);
      }
      for (let i = 0; i < 8; i++) {
        const a = i * pi * 0.25;
        panel(
          0x692e22,
          7,
          x + 1.607 * Math.sin(a),
          4.71,
          z + 1.607 * Math.cos(a),
          0.251,
          0.251,
          1,
          half,
          a + 0.785,
        );
      }
      for (const s of [-1, 1]) {
        panel(gold, 8, x + 2.974 * s, 4.883, z, 0.062, 6.992, 1, half);
        panel(gold, 8, x, 4.883, z + s * 3.466, 5.94, 0.062, 1, half);
      }
    }
}

export function clubFurnishing(b) {
  const { panel, stamp, box } = b;
  // A gallery painting on linen with a stepped gilt slip at reception.
  box(walnut, 18, 10.49, 2.751, 4.242, 3.488, 2.457, 0.142);
  panel(gold, 8, 10.49, 2.751, 4.32, 3.408, 2.377);
  panel(ivory, 14, 10.49, 2.751, 4.325, 3.298, 2.267);
  panel(ochre, 8, 10.49, 2.751, 4.33, 3.084, 2.053);
  b.oil(1, 10.49, 2.751, 4.336, 2.998, 1.958);
  for (const x of [9.6, 11.43]) {
    panel(jade, 3, x, 1.21, 6.049, 0.534, 0.28);
    panel(gold, 8, x, 1.21, 6.056, 0.154, 0.154, 1, 0, 0, pi / 4);
    for (const sign of [-1, 1])
      panel(gold, 8, x + sign * 0.179, 1.21, 6.055, 0.105, 0.019);
  }
  // Marquetry above the trophy gallery. Keep the French windows opposite clear.
  {
    const z = 4.221;
    panel(walnut, 18, -10.53, 2.663, z, 4.498, 1.145);
    panel(gold, 8, -10.53, 2.663, z + 0.008, 4.371, 1.037);
    panel(0x14352d, 14, -10.53, 2.663, z + 0.014, 4.326, 0.986);
    for (let j = -3; j <= 3; j++) {
      const u = -10.53 + j * 0.59;
      stamp(drop, ochre, 8, u, 2.663, z + 0.031, 0.265, 0.327, 0.044);
      panel(ivory, 14, u, 2.663, z + 0.08, 0.124, 0.124, 1, 0, 0, pi / 4);
    }
  }
  // Collected golf caps and quartered walnut display niches behind the shop.
  for (const x of [15.734, 19.24]) {
    box(walnut, 18, x, 2.028, 4.308, 1.006, 3.9, 0.26);
    for (let i = 0; i < 4; i++) {
      const y = 0.641 + i * 0.842;
      box(teak, 7, x, y, 4.467, 1.08, 0.088, 0.513);
      stamp(
        upholstered,
        i % 2 ? 0x103449 : 0x933041,
        14,
        x,
        y + 0.189,
        4.507,
        0.661,
        0.279,
        0.369,
      );
      panel(ivory, 14, x, y + 0.193, 4.693, 0.193, 0.069);
    }
  }
  // Carved tester, bullion braid, pleated valance and layered bolster cushions.
  for (let i = -6; i <= 6; i++) {
    panel(ochre, 8, -17.5 + i * 0.264, 3.315, -8.268, 0.061, 0.273);
    stamp(drop, gold, 8, -17.5 + i * 0.264, 1.84, -11.29, 0.046, 0.046, 0.036);
  }
  for (const k of [-1, 1]) {
    const u = -17.5 + k * 0.676;
    stamp(
      upholstered,
      0xdfb784,
      22,
      u,
      1.303,
      -10.448,
      1.276,
      0.79,
      0.344,
      -0.393,
      0,
      k * 0.083,
    );
    panel(ochre, 8, -17.5, 1.066, -9.32 + k * 0.796, 3.671, 0.068, 1, -half);
  }
  stamp(
    upholstered,
    0x592c34,
    22,
    -17.5,
    1.223,
    -10.136,
    1.31,
    0.422,
    0.342,
    -0.128,
  );
  // Satin rolls, mirrored nickel mixer and a walnut bath bridge.
  box(teak, 7, -9.882, 1.238, -10.11, 0.499, 0.037, 1.807);
  for (const k of [-1, 1])
    stamp(
      pipe,
      ivory,
      14,
      -9.883,
      1.351,
      -10.126 + k * 0.141,
      0.127,
      0.439,
      0.127,
      0,
      0,
      half,
    );
  stamp(ladderRail, 0xe9c57e, 8, -11.67, 1.221, -10.11, 0.392, 0.391, 0.394);
  stamp(pipe, 0xe9c57e, 8, -12.062, 1.027, -10.11, 0.047, 0.431, 0.047);
  // Lower library shelves in the two workrooms.
  for (const x of [-17.5, -10.5]) {
    const z = -3.606;
    box(walnut, 18, x, 2.127, z, 4.94, 3.941, 0.363);
    for (let i = 0; i < 3; i++) {
      box(teak, 7, x, 1.155 + i * 0.892, z + 0.179, 4.891, 0.105, 0.362);
      for (let j = -11; j <= 11; j++) {
        const h = 0.533 + 0.213 * Math.cos(j * 43.9 + i) ** 2;
        panel(
          [0x475144, 0x964521, 0x703634, 0xcd9848][(j + i + 12) % 4],
          19,
          x + j * 0.195,
          1.21 + i * 0.892 + h * 0.5,
          z + 0.211,
          0.177,
          h,
        );
        panel(
          ochre,
          8,
          x + j * 0.195,
          1.328 + i * 0.892,
          z + 0.216,
          0.169,
          0.03,
        );
      }
    }
  }
}
export function vaultDetail({ panel, post, box, stamp }) {
  for (const s of [-1, 1]) {
    panel(gold, 8, s * 4.527, 0.001, 0, 0.135, 18.67, 1, -half);
    panel(gold, 8, s * 4.239, 0.001, 0, 0.052, 18.67, 1, -half);
    for (let i = -4; i <= 4; i++) {
      const v = i * 2;
      panel(0x705027, 8, 11.407 * s, 6.88, v, 1.743, 0.126, 1, 0, -s * half);
      panel(0xffc779, 9, 11.4 * s, 6.843, v, 1.413, 0.029, 1, 0, -s * half);
      panel(
        0x312425,
        7,
        11.491 * s,
        2.158,
        v,
        0.26,
        0.26,
        1,
        0,
        -s * half,
        pi / 4,
      );
      panel(gold, 8, 11.483 * s, 2.158, v, 0.134, 0.134, 1, 0, -s * half);
      panel(
        ochre,
        8,
        11.502 * s,
        2.158,
        v,
        0.461,
        0.461,
        1,
        0,
        -s * half,
        pi / 4,
      );
      for (const k of [-1, 1])
        post(0x997150, 8, 11.572 * s, 4, v + k * 0.791, 0.084, 7.341, 0.07);
    }
    for (let j = -10; j <= 10; j++) {
      if (s < 0 && Math.abs(j) < 3) continue;
      for (let i = 0; i < 6; i++)
        panel(
          0x322120,
          7,
          j,
          0.92 + i,
          9.729 * s,
          0.235,
          0.11,
          1,
          0,
          s > 0 ? pi : 0,
        );
    }
    for (const h of [0.418, 4.181, 7.331])
      if (s > 0 || h > 4)
        box(0x54412d, 8, 0, h, 9.762 * s, 23.708, 0.079, 0.135);
      else
        for (const u of [-1, 1])
          box(0x54412d, 8, u * 7.13, h, 9.762 * s, 9.26, 0.079, 0.135);
  }
  stamp(disc, 0x693622, 7, 0, 0.011, 6.594, 2.112, 2.112, 1, -half);
  stamp(disc, gold, 8, 0, 0.013, 6.594, 1.974, 1.974, 1, -half);
  stamp(disc, 0x362017, 7, 0, 0.015, 6.594, 1.816, 1.816, 1, -half);
  panel(gold, 8, 0, 0.018, 6.594, 0.414, 2.21, 1, -half);
  panel(gold, 8, 0, 0.019, 5.623, 2.025, 0.399, 1, -half);
}
