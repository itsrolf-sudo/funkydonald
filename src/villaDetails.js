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
const drop = new T.OctahedronGeometry(1);
const pipe = new T.CylinderGeometry(1, 1, 1, 7, 1, true);
const profile = (a, n = 10) =>
  new T.LatheGeometry(
    a.map(([x, y]) => new T.Vector2(x, y)),
    n,
  );
const capital = profile(
  [
    [0.87, 0],
    [1.17, 0.08],
    [0.94, 0.19],
    [1.18, 0.5],
    [1.58, 0.76],
    [1.62, 0.91],
    [1.13, 1],
  ],
  12,
);
const cornice = profile([
  [0.95, 0],
  [1, 0.11],
  [0.88, 0.23],
  [0.86, 0.37],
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
const cup = profile(
  [
    [0, 0],
    [1, 0.35],
    [1, 0.47],
    [0.61, 0.47],
    [0.61, 0.78],
    [0, 1],
  ],
  6,
);
export function loggia(b) {
  const { box, stamp, rod } = b;
  // The two entrances sit on opposite approaches. Match their hood moulds.
  for (const s of [-1, 1]) {
    for (const x of [2.71, 6.4, 13.9, 20.6]) {
      for (const z of x < 3 ? [-12.24] : [-12.2, 12.2]) {
        const r = x < 3 ? 0.22 : 0.31;
        stamp(capital, limestone, 20, s * x, 3.89, z, r, 0.66, r);
        box(ochre, 20, s * x, 4.28, z, 3 * r, 0.1, 3 * r);
        box(limestone, 20, s * x, 0.13, z, 3.25 * r, 0.26, 3.25 * r);
      }
    }
    for (const x of [1.65, 4.95]) {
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
      box(ochre, 8, x + i * 0.271, 2.42, 12.331, 0.035, 3.07, 0.04);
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
  for (const [x, y, z, r, sign] of [
    [-3.3, 2.55, 14.72, 1.65, 1],
    [0, 2.55, 14.72, 1.65, 1],
    [3.3, 2.55, 14.72, 1.65, 1],
    [-4.43, 2.57, -12.27, 1.48, -1],
    [4.43, 2.57, -12.27, 1.48, -1],
  ]) {
    for (let j = 0; j < 15; j++) {
      const a = ((j + 0.5) * pi) / 15,
        u = r + 0.09;
      box(
        j === 7 ? ochre : j % 2 ? 0xf3d6a1 : limestone,
        20,
        x + u * Math.cos(a),
        y + u * Math.sin(a),
        z + sign * 0.057,
        j === 7 ? 0.41 : 0.184,
        u * 0.205,
        0.18,
        0,
        0,
        a,
      );
    }
  }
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
  // Decorative red clay ridge caps and dentils beneath projecting eaves.
  for (const s of [-1, 1]) {
    for (const x of [-14, 0, 14]) {
      const y = x === 0 ? 5.57 : 5.14,
        w = x === 0 ? 15.6 : 16;
      box(ochre, 7, x, y, 12.53 * s, w - 0.54, 0.115, 0.31);
      for (let i = -9; i <= 9; i++)
        box(
          teak,
          7,
          x + i * 0.787,
          y - 0.21,
          12.35 * s,
          0.19,
          0.28,
          0.56,
          0.27 * s,
        );
    }
    for (let j = -2; j <= 2; j++) {
      box(limestone, 20, j * 1.12, 17.56, -3 + 2.86 * s, 0.42, 0.54, 0.37);
      box(limestone, 20, 2.86 * s, 17.56, -3 + j * 1.12, 0.37, 0.54, 0.42);
    }
    for (const u of [-1.68, 0, 1.68]) {
      for (const y of [9.9, 12.28]) {
        box(limestone, 20, u, y + 0.87, -3 + 3.22 * s, 1.12, 0.16, 0.32);
        box(limestone, 20, 3.22 * s, y + 0.87, -3 + u, 0.32, 0.16, 1.12);
        box(ochre, 20, u, y, -3 + 3.24 * s, 0.058, 1.65, 0.08);
        box(ochre, 20, 3.24 * s, y, -3 + u, 0.08, 1.65, 0.058);
      }
    }
  }
}
const cover = new T.ConeGeometry(1, 1, 6);
export function fanlight(b, x, z, s) {
  const { box, stamp } = b;
  for (const k of [-1, 1]) {
    const u = x + k * 1.35;
    box(0x345b3c, 7, u, 2.47, z + 0.12 * s, 0.53, 3.23, 0.05);
    for (const y of [1.06, 1.96, 2.88, 3.78])
      box(0x1c382b, 7, u, y, z + 0.16 * s, 0.52, 0.094, 0.069);
    box(ochre, 20, x + 1.076 * k, 2.43, z + 0.17 * s, 0.118, 3.39, 0.24);
  }
  box(ochre, 20, x, 4.07, z + 0.23 * s, 2.6, 0.115, 0.34);
  box(limestone, 20, x, 4.37, z + 0.23 * s, 2.83, 0.093, 0.51);
  stamp(drop, gold, 8, x, 4.24, z + 0.4 * s, 0.17, 0.21, 0.08);
  // Iron balcony lozenges with aged brass bosses.
  for (let i = -2; i <= 2; i++) {
    const u = x + i * 0.48;
    stamp(drop, ochre, 8, u, 1.033, z + 0.738 * s, 0.1, 0.12, 0.045);
    for (const a of [-1, 1])
      box(iron, 0, u, 1.06, z + 0.727 * s, 0.026, 0.77, 0.027, 0, 0, a * 0.69);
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
}
export function salonWindow(b, x, z) {
  swags(b, x, z > 0 ? 11.5 : -11.5, z > 0 ? -1 : 1, x > 0 ? jade : ruby);
}
export function ballroom(b) {
  const { stamp, rod, box } = b;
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
  // Murano glass teardrops around each chandelier on two tiers of gilded hoops.
  const halfRing = new T.TorusGeometry(1, 0.026, 4, 24);
  for (const z of [-5.2, 0, 5.2]) {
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
          rod(gold, 8, [0, 4.58, z], [x, y, v], 0.036, true);
          stamp(cup, gold, 8, x, y - 0.072, v, 0.107, 0.133, 0.107);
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
  // One gilt framed tile over the marble bath.
  for (const [x, z, s] of [
    [-10.5, -4.25, -1],
    [10.5, -4.25, -1],
    [17.5, 4.25, 1],
    [17.5, 3.75, -1],
    [10.5, -3.75, 1],
    [10.5, 3.75, -1],
    [17.5, -3.75, 1],
  ]) {
    box(teak, 7, x, 2.7, z, 3.1, 2.05, 0.146);
    box(gold, 8, x, 2.7, z + s * 0.085, 2.94, 1.92, 0.091);
    box(jade, 6, x, 2.7, z + s * 0.16, 2.73, 1.71, 0.087);
    stamp(drop, gold, 8, x, 2.7, z + s * 0.222, 0.48, 0.64, 0.05);
    stamp(drop, ruby, 14, x, 2.7, z + s * 0.268, 0.339, 0.5, 0.045);
    for (const k of [-1, 1])
      stamp(drop, gold, 8, x + 0.79 * k, 2.7, z + s * 0.222, 0.32, 0.41, 0.079);
  }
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
        box(teak, 7, a, 0.28, v, 0.414, 0.43, 0.41);
        box(jade, 14, a, 0.48, v, 0.75, 0.167, 0.62);
        box(walnut, 7, a, 0.81, v + s * 0.28, 0.747, 0.907, 0.119);
        box(jade, 14, a, 0.895, v + s * 0.201, 0.614, 0.58, 0.072);
        box(ochre, 8, a, 1.24, v + s * 0.28, 0.78, 0.08, 0.144);
        stamp(drop, gold, 8, a, 0.905, v + s * 0.15, 0.084, 0.1, 0.049);
        for (const d of [-1, 1])
          box(
            0xc9c6ae,
            8,
            a + d * 0.418,
            0.884,
            z + s * 2.16,
            0.039,
            0.018,
            0.56,
          );
      }
  }
}
