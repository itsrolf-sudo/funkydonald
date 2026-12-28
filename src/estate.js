import { carvedHall, suites, jewel as stud, strongRoom } from "./palmBeach.js";
import {
  grandSalon,
  tileFronts,
  carvedArms,
  suiteDrapes,
  vaultFrame,
} from "./villaCraft.js";
import { reception } from "./receptions.js";
import { fleet } from "./fleet.js";
import * as T from "three";
import { gardens as plantGardens } from "./gardens.js";
import { landmarkVisibility } from "./landmarkVisibility.js";
import {
  loggia,
  fanlight,
  salonWindow,
  ballroom,
  salonDetail,
  clubCeilings,
  clubFurnishing,
  vaultDetail,
  poolDeck,
  bellTower,
  terrace,
  arches,
  upholstered,
} from "./villaDetails.js";
import { rng } from "./land.js";
import { builder, finishes } from "./estateFinish.js";

const cream = 0xf5c196,
  stone = 0xffedc5,
  clay = 0xb65235,
  gold = 0xffb532,
  maple = 0x733723,
  dark = 0x311c1b,
  glass = 0x163742,
  green = 0x294e27,
  red = 0x8f1523,
  pearl = 0xffffee,
  ink = 0x181822,
  aqua = 0x1397a8;
const cx = 54,
  cz = 64,
  tau = 2 * Math.PI,
  rad = Math.PI / 2;
function group(parent, name) {
  const g = new T.Group();
  g.name = name;
  parent.add(g);
  return g;
}
function arch(r, n = 7) {
  const s = new T.Shape();
  s.moveTo(-r, 0);
  s.lineTo(-r, r + 0.12);
  s.lineTo(r, r + 0.12);
  s.lineTo(r, 0);
  s.absarc(0, 0, r, 0, Math.PI, false);
  return new T.ExtrudeGeometry(s, {
    depth: 0.43,
    bevelEnabled: false,
    curveSegments: n,
  }).translate(0, 0, -0.215);
}
// Woodwork seated against a wall and cornices meeting the ceiling
// need no buried back or top face. Keep the crisp bevel normals.
function moulding(...sides) {
  const block = new T.BoxGeometry(),
    p = [],
    n = [],
    ix = [];
  for (const side of sides) {
    let j = p.length / 3;
    p.push(...block.attributes.position.array.slice(side * 12, side * 12 + 12));
    n.push(...block.attributes.normal.array.slice(side * 12, side * 12 + 12));
    ix.push(j, j + 2, j + 1, j + 2, j + 3, j + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
  g.setIndex(ix);
  return g;
}
const frontTrim = moulding(0, 1, 4),
  corniceTrim = moulding(0, 1, 3, 4, 5),
  rearTrim = moulding(0, 1, 5),
  shelved = moulding(0, 1, 2, 4, 5);

// A turned-in taper beneath each wrought-iron balcony.
const consoleBlock = new T.CylinderGeometry(
  Math.SQRT1_2,
  0.278,
  1,
  4,
  1,
  true,
).rotateY(Math.PI / 4);
function hall(b, root, block) {
  const { box, stamp, orb, ring, flush } = b;
  // Caps on the stepped shafts are buried in their bases and capitals.
  const roofRoll = new T.CylinderGeometry(1, 1, 1, 7, 1, true);
  const axial = new T.Vector3(0, 1, 0),
    direct = new T.Vector3(),
    turn = new T.Quaternion();
  const shaft = new T.CylinderGeometry(1, 1, 1, 12, 1, true);
  const pin = (...a) => stamp(shaft, ...a);
  const arc = arch(1.65),
    hood = new T.RingGeometry(1.52, 1.735, 18, 1, 0, Math.PI);

  // The front arcade has carved abaci and solid limestone plinths in
  // the near model. The flared shafts seat directly between them.
  const flared = new T.CylinderGeometry(0.863, 1, 1, 14, 1, true);
  const column = (x, y, z, h, r) => {
    const ceiling = h < 3 ? 2.63 : h;
    stamp(flared, stone, 20, x, y + ceiling * 0.5, z, r, ceiling, r);

    if (h > 3) box(stone, 20, x, y + h - 0.15, z, r * 2.81, 0.307, r * 2.81);
  };
  function wall(x, z, w, d) {
    block(x, z, w, d);
    b.post(
      cream,
      Math.abs(x) === 21 || Math.abs(z) >= 12 ? 4 : 21,
      x,
      2.55,
      z,
      w,
      5.1,
      d,
    );
    b.post(maple, 18, x, 0.58, z, w + 0.035, 1.18, d + 0.035);
    stamp(shelved, dark, 7, x, 0.134, z, w + 0.105, 0.26, d + 0.105);
    box(dark, 7, x, 1.12, z, w + 0.094, 0.108, d + 0.094);
    box(stone, 20, x, 4.65, z, w + 0.184, 0.29, d + 0.184);
    // The baseboard meets the narrower gold chair rail above.
    stamp(shelved, gold, 8, x, 1.2, z, w + 0.07, 0.055, d + 0.07);
  }
  // The central arcade is open to a long, vaulted ballroom.
  for (const side of [-1, 1]) {
    wall(side * 21, 0, 0.42, 24);
    wall(side * 13.5, 12, 15, 0.39);
    for (const x of [7, 14])
      for (const z of [-10.65, -4, 4, 10.65]) {
        wall(x * side, z, 0.3, Math.abs(z) > 9 ? 2.7 : 5.4);
      }
    for (const z of [-4, 4]) wall(side * 14, z, 14, 0.32);
    for (const z of [-12.2, 12.2]) {
      box(stone, 4, side * 13.5, 4.78, z, 15.4, 0.3, 0.35);
      for (const x of [6.4, 13.9, 20.6]) column(side * x, 0, z, 4.8, 0.31);
    }
    // Two principal doors, held open either side of the red runner.
    box(maple, 18, side * 2, 1.95, 10.95, 0.21, 3.9, 2.2);
    block(side * 2, 10.95, 0.21, 2.2);
    box(gold, 8, side * 1.86, 1.7, 10, 0.14, 0.37, 0.09);
    // Brass kickplates, escutcheons and a hand-forged vertical pull on
    // the leaf backs visible when approaching from the ballroom.
    const yaw = rad * side;
    // Inlaid Tuscan walnut on the inner faces, seen along the red runner.
    for (const y of [1.069, 2.84]) {
      b.panel(0x38160c, 7, 1.89 * side, y, 10.95, 1.714, 1.532, 1, 0, -yaw);
      b.panel(0xce8d4e, 8, 1.885 * side, y, 10.95, 1.615, 1.426, 1, 0, -yaw);
      b.panel(0x84472d, 18, 1.879 * side, y, 10.95, 1.552, 1.367, 1, 0, -yaw);
      b.panel(
        gold,
        8,
        1.874 * side,
        y,
        10.95,
        0.65,
        0.65,
        1,
        0,
        -yaw,
        Math.PI / 4,
      );
      b.panel(
        0x2e4342,
        3,
        1.868 * side,
        y,
        10.95,
        0.557,
        0.557,
        1,
        0,
        -yaw,
        Math.PI / 4,
      );
      stamp(stud, 0xffd185, 8, 1.859 * side, y, 10.95, 0.065, 0.271, 0.191);
    }
    b.panel(0x994b24, 8, side * 2.111, 0.227, 10.949, 2.063, 0.36, 1, 0, yaw);
    for (const y of [0.995, 2.43, 3.389]) {
      b.panel(
        0x311917,
        18,
        side * 2.112,
        y,
        10.95,
        1.817,
        y > 3 ? 0.588 : 1.171,
        1,
        0,
        yaw,
      );
      b.panel(
        0x905333,
        18,
        side * 2.119,
        y,
        10.95,
        1.728,
        y > 3 ? 0.51 : 1.074,
        1,
        0,
        yaw,
      );
      stamp(stud, 0xffce73, 8, side * 2.124, y, 10.95, 0.058, 0.174, 0.212);
    }
    for (const y of [1.233, 1.943])
      box(0xbd7739, 8, side * 2.157, y, 10.134, 0.111, 0.059, 0.073);
    b.post(gold, 8, side * 2.192, 1.59, 10.134, 0.049, 0.71, 0.052);
  }
  wall(0, -12, 5.7, 0.38);
  // A gilded sunburst marks both north portals from the Washington trail.
  b.disk(maple, 7, 0, 2.47, -12.24, 1.34, 0.1, 1.34, rad);
  const giltRim = new T.RingGeometry(0.927, 1.053, 32);
  stamp(giltRim, gold, 8, 0, 2.47, -12.321, 1.31, 1.31, 1, 0, Math.PI);
  stamp(giltRim, gold, 8, 0, 2.47, -12.34, 0.99, 0.99, 1, 0, Math.PI);
  box(gold, 8, 0, 2.47, -12.41, 0.25, 1.28, 0.136);
  box(gold, 8, 0, 3.05, -12.421, 1.23, 0.23, 0.136);
  // Book-matched marquetry inside the north roundel, with a serifed
  // monogram and twenty-four brass leaves set in the outer annulus.
  const boss = new T.CircleGeometry(1, 32);
  stamp(boss, 0x233839, 3, 0, 2.47, -12.307, 0.938, 0.938, 1, 0, Math.PI);
  const ray = new T.CircleGeometry(1, 4);
  box(0xffcf62, 8, 0, 1.839, -12.418, 0.647, 0.104, 0.137);
  for (const s of [-1, 1]) {
    box(gold, 8, s * 0.572, 2.965, -12.427, 0.116, 0.289, 0.137);
    stamp(
      ray,
      0xbd7136,
      8,
      s * 0.195,
      1.955,
      -12.467,
      0.112,
      0.114,
      1,
      0,
      Math.PI,
    );
  }
  const silk = 0xffe6ac;
  for (let i = 0; i < 24; i++) {
    const angle = (i * tau) / 24;
    stamp(
      ray,
      i % 2 ? 0xffdc8c : 0xb47039,
      8,
      Math.cos(angle) * 1.14,
      2.47 + Math.sin(angle) * 1.14,
      -12.33,
      0.144,
      0.078,
      1,
      0,
      Math.PI,
      -angle,
    );

    const a = (i * tau) / 24;
    // The radial field alternates sea-green and bronze under the monogram.
    b.panel(
      i % 2 === 0 ? 0x447176 : 0x936128,
      8,
      0.71 * Math.cos(a),
      2.47 + 0.71 * Math.sin(a),
      -12.317,
      0.344,
      0.054,
      1,
      0,
      Math.PI,
      -a,
    );
    b.panel(
      silk,
      8,
      Math.cos(a) * 1.16,
      2.47 + Math.sin(a) * 1.16,
      -12.39,
      0.052,
      0.052,
      1,
      0,
      Math.PI,
      0.78,
    );
  }
  for (const side of [-1, 1]) {
    wall(13.5 * side, -12, 15, 0.38);
    stamp(arc, cream, 4, side * 4.43, 2.57, -12, 0.965, 0.88, 1);
    box(cream, 4, side * 4.43, 4.57, -12, 3.19, 0.98, 0.38);
    column(side * 2.71, 0, -12.24, 4.92, 0.219);
    box(red, 6, side * 4.43, 0.038, -13.72, 2.57, 0.022, 4.17);
    for (const a of [-1.22, 1.22])
      box(gold, 8, side * 4.43 + a, 0.051, -13.72, 0.055, 0.014, 4.17);
  }
  for (const side of [-1, 1]) wall(side * 3.99, 12, 4.5, 0.38);
  for (const z of [-8, 0, 8])
    for (const side of [-1, 1])
      for (const x of [7, 14]) {
        box(cream, 4, x * side, 4.1, z, 0.32, 2, 2.68);
        box(gold, 8, x * side, 3.05, z, 0.38, 0.12, 2.68);
      }
  box(cream, 4, 0, 4.62, 12, 3.6, 1, 0.41);
  box(stone, 2, 0, -0.036, 0, 42.32, 0.127, 24.38);
  box(cream, 5, 0, 5, 0, 42, 0.21, 24);
  // Interlocking terracotta hip roofs. Their longer eaves project beyond the walls.
  const hip = new T.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4);
  // Keep a genuine ridge on the longer roofs. Each facet has its own
  // normal, allowing the barrel-tile grain to follow the slope.
  const slopes = new T.BufferGeometry();
  const ridge = [];
  function roof(x, y, z, w, h, d) {
    if (w === d)
      stamp(hip, clay, 1, x, y + h / 2, z, w * 0.7072, h, d * 0.7072);
    else {
      const hw = w * 0.5,
        hd = d * 0.5,
        m = Math.max(0, hw - hd),
        n = Math.max(0, hd - hw);
      const a = [-hw, 0, -hd],
        b1 = [hw, 0, -hd],
        c = [hw, 0, hd],
        e = [-hw, 0, hd],
        f = [-m, h, -n],
        g = [m, h, n];
      ridge.length = 0;
      if (n)
        ridge.push(
          ...a,
          ...f,
          ...b1,
          ...b1,
          ...f,
          ...g,
          ...g,
          ...c,
          ...b1,
          ...c,
          ...g,
          ...e,
          ...e,
          ...g,
          ...f,
          ...f,
          ...a,
          ...e,
        );
      else
        ridge.push(
          ...a,
          ...f,
          ...g,
          ...g,
          ...b1,
          ...a,
          ...b1,
          ...g,
          ...c,
          ...c,
          ...g,
          ...f,
          ...f,
          ...e,
          ...c,
          ...e,
          ...f,
          ...a,
        );
      slopes.setAttribute("position", new T.Float32BufferAttribute(ridge, 3));
      slopes.computeVertexNormals();
      stamp(slopes, x === 0 ? clay : 0xb45132, 1, x, y, z);
      const at = ([u, v, k]) => [x + u, y + v + 0.02, z + k];
      for (const [from, to] of [
        [a, f],
        [b1, n ? f : g],
        [c, g],
        [e, n ? g : f],
        [f, g],
      ]) {
        const [u, v, r] = at(from),
          [u1, v1, r1] = at(to);
        direct.set(u1 - u, v1 - v, r1 - r);
        const length = direct.length();
        turn.setFromUnitVectors(axial, direct.normalize());
        stamp(
          roofRoll,
          0xc96243,
          1,
          (u + u1) / 2,
          (v + v1) / 2,
          (r + r1) / 2,
          0.103,
          length,
          0.103,
          turn,
        );
      }
    }
    box(clay, 1, x, y - 0.1, z, w, 0.23, d);
    box(stone, 4, x, y - 0.37, z, w - 0.65, 0.32, d - 0.65);
    box(cream, 4, x, y - 0.63, z, w - 1.12, 0.22, d - 1.12);
  }
  for (const s of [-1, 1]) {
    roof(s * 14, 5.64, 0, 16, 2.6, 25.7);
    for (const z of [-12, 12]) {
      box(cream, 4, s * 20.6, 6.02, z, 0.87, 2.6, 0.76);
      box(stone, 4, s * 20.6, 7.28, z, 1.09, 0.28, 1.02);
    }
  }
  roof(0, 6.07, 0, 15.6, 3.38, 25.7);
  for (let i = -1; i <= 1; i++) {
    const x = i * 3.3;
    stamp(arc, cream, 4, x, 2.55, 14.5);
    stamp(hood, stone, 4, x, 2.55, 14.728);
    box(cream, 4, x, 4.55, 14.5, 3.3, 0.71, 0.43);
  }
  for (const x of [-4.95, -1.65, 1.65, 4.95]) {
    column(x, 0, 14.5, 2.7, 0.245);
    block(x, 14.5, 0.57, 0.57);
  }
  roof(0, 5.27, 13.48, 10.95, 1.26, 3.82);
  // Signature square belvedere with a castellated loggia, striped corner piers and spire.
  box(cream, 15, 0, 10, -3, 6.2, 9.88, 6.2);
  for (const y of [8.35, 13.4, 14.45, 17.9]) {
    box(stone, 4, 0, y, -3, 6.85, 0.32, 6.85);
    box(maple, 7, 0, y - 0.24, -3, 6.48, 0.19, 6.48);
  }
  const bell = arch(0.79, 5);
  for (const sign of [-1, 1]) {
    for (const dx of [-2.77, 2.77]) {
      box(stone, 4, dx, 11.2, -3 + sign * 2.77, 0.68, 6.46, 0.7);
      stamp(
        roofRoll,
        stone,
        20,
        dx,
        18.28,
        -3 + sign * 2.77,
        0.194,
        0.87,
        0.194,
      );
    }
    for (let i = -1; i <= 1; i++) {
      const u = i * 1.68;
      stamp(bell, cream, 4, u, 16.71, -3 + sign * 2.56);
      stamp(bell, cream, 4, sign * 2.56, 16.71, -3 + u, 1, 1, 1, 0, rad);
      for (const y of [9.9, 12.28]) {
        b.panel(
          glass,
          3,
          u,
          y,
          -3 + sign * 3.192,
          0.83,
          1.69,
          1,
          0,
          sign < 0 ? Math.PI : 0,
        );
        b.panel(
          glass,
          3,
          sign * 3.192,
          y,
          -3 + u,
          0.83,
          1.69,
          1,
          0,
          rad * sign,
        );
        box(stone, 4, u, y - 0.84, -3 + sign * 3.24, 1.2, 0.13, 0.3);
      }
    }
    for (const a of [-2.5, -0.84, 0.84, 2.5]) {
      pin(stone, 4, a, 15.74, -3 + sign * 2.56, 0.17, 2.36, 0.17);
      if (Math.abs(a) < 2)
        pin(stone, 4, sign * 2.56, 15.74, -3 + a, 0.17, 2.36, 0.17);
    }
  }
  roof(0, 18.4, -3, 7.16, 3.76, 7.16);
  pin(gold, 8, 0, 22.44, -3, 0.08, 2, 0.08);
  orb(gold, 8, 0, 23.4, -3, 0.25, 0.31, 0.25);
  flush(root, "Mar-a-Lago • belvedere and loggia");
  const facade = group(root, "Fanlights and ironwork");
  loggia(b);
  function casement(x, z, sign) {
    fanlight(b, x, z, sign);
    const yaw = sign > 0 ? 0 : Math.PI,
      trim = sign > 0 ? frontTrim : rearTrim;
    stamp(trim, maple, 7, x, 2.46, z, 2.28, 3.4, 0.19);
    const face = z + 0.11 * sign;
    b.panel(
      glass,
      3,
      x,
      2.48,
      face + 0.03 * sign,
      1.99,
      3.14,
      1,
      0,
      sign > 0 ? 0 : Math.PI,
    );
    for (const a of [-0.52, 0, 0.52])
      b.panel(
        stone,
        4,
        x + a,
        2.5,
        face + 0.078 * sign,
        0.049,
        3.05,
        1,
        0,
        sign < 0 ? Math.PI : 0,
      );
    for (const y of [1.62, 2.46, 3.3])
      b.panel(
        stone,
        4,
        x,
        y,
        face + 0.075 * sign,
        1.99,
        0.058,
        1,
        0,
        sign < 0 ? Math.PI : 0,
      );
    for (const y of [0.69, 4.22]) box(stone, 4, x, y, face, 2.56, 0.21, 0.39);
    for (const a of [-1, 1])
      stamp(trim, green, 7, x + a * 1.35, 2.46, z, 0.54, 3.3, 0.2);
    box(cream, 4, x, 0.57, z + 0.34 * sign, 2.56, 0.16, 0.89);
    // The central lozenges already have diagonal tracery. End stays
    // and alternating square balusters carry the projecting handrail.
    for (let i = -5; i <= 5; i += 2)
      b.post(
        0x272222,
        8,
        x + 0.238 * i,
        1.03,
        z + 0.7 * sign,
        0.042,
        0.84,
        0.046,
      );
    for (const a of [-1, 1]) {
      b.panel(
        0x634126,
        8,
        x + a * 0.924,
        2.486,
        face + 0.081 * sign,
        0.035,
        2.966,
        1,
        0,
        sign < 0 ? Math.PI : 0,
      );
      b.panel(
        0xbd9559,
        8,
        x + a * 1.858 * 0.5,
        2.473,
        face + 0.088 * sign,
        0.074,
        0.26,
        1,
        0,
        sign < 0 ? Math.PI : 0,
      );
    }
    // Console brackets taper into the coral stone. Give each lintel a
    // recessed turquoise ceramic frieze with a pale glazed lozenge.
    for (const k of [-1, 1]) {
      const u = x + k * 0.871;
      stamp(
        consoleBlock,
        0xcc8a5c,
        20,
        u,
        0.343,
        z + 0.32 * sign,
        0.263,
        0.308,
        0.612,
      );
      b.panel(
        0x18575a,
        3,
        x + k * 0.705,
        4.219,
        z + 0.331 * sign,
        0.962,
        0.126,
        1,
        0,
        yaw,
      );
      b.panel(
        stone,
        20,
        x + k * 0.705,
        4.219,
        z + 0.337 * sign,
        0.094,
        0.094,
        1,
        0,
        yaw,
        0.785,
      );
    }
    for (const y of [0.78, 1.37])
      box(ink, 0, x, y, z + 0.7 * sign, 2.57, 0.065, 0.068);
  }
  for (const x of [8.36, 11.87, 15.98, 19.01])
    for (const s of [-1, 1]) {
      casement(s * x, 12.23, 1);
      casement(s * x, -12.23, -1);
    }
  for (const side of [-1, 1])
    for (const z of [-10, -6, -2, 2, 6, 10]) {
      stamp(
        frontTrim,
        maple,
        7,
        21.23 * side,
        2.52,
        z,
        2.6,
        3.5,
        0.11,
        0,
        side * rad,
      );
      b.panel(glass, 3, 21.35 * side, 2.52, z, 2.32, 3.2, 1, 0, side * rad);
      b.panel(stone, 4, 21.414 * side, 2.52, z, 0.066, 3.22, 1, 0, side * rad);
      box(stone, 4, 21.37 * side, 0.84, z, 0.27, 0.22, 2.8);
      // A sage tile ribbon runs the length of the ocean terrace.
      b.panel(
        0x315354,
        3,
        21.22 * side,
        0.601,
        z,
        2.796,
        0.176,
        1,
        0,
        side * rad,
      );
      for (const k of [-1, 0, 1])
        b.panel(
          0xe7c18f,
          20,
          21.227 * side,
          0.601,
          z + k * 0.87,
          0.123,
          0.123,
          1,
          0,
          side * rad,
          0.785,
        );
    }
  bellTower(b);
  terrace(b);
  tileFronts(b);
  for (const side of [-1, 1]) {
    box(stone, 4, side * 3.44, 13.49, -3, 0.95, 0.14, 6);
    box(stone, 4, 0, 13.49, -3 + side * 3.44, 6, 0.14, 0.95);
    for (let i = -10; i <= 10; i++) {
      // Two-sided wrought straps faced with gilded diamond joints.
      for (const yaw of [side * rad, side > 0 ? 0 : Math.PI]) {
        const u = Math.sin(yaw),
          v = Math.cos(yaw),
          x = i * 0.3 * v + u * 3.86,
          z = -3 - i * 0.3 * u + v * 3.86;
        b.panel(ink, 8, x, 14.03, z, 0.051, 1.06, 1, 0, yaw);
        b.panel(ink, 8, x, 14.03, z, 0.051, 1.06, 1, 0, yaw + Math.PI);
        if (i % 5 === 0)
          b.panel(
            0xe5b467,
            8,
            x + u * 0.008,
            14.066,
            z + v * 0.008,
            0.156,
            0.156,
            1,
            0,
            yaw,
            0.785,
          );
      }
    }
    box(ink, 0, 0, 14.5, -3 + side * 3.86, 6.1, 0.09, 0.09);
    box(ink, 0, side * 3.86, 14.5, -3, 0.09, 0.09, 6.1);
  }
  flush(facade, "Palm Beach balconies", false);
  return facade;
}
// All wayfinding lettering uses one canvas atlas, independently mipmapped.
function signs(parent) {
  if (typeof document === "undefined") return;
  const labels = [
    "MAR-A-LAGO",
    "PRIVATE VAULT",
    "PRESIDENTIAL SUITE",
    "EXECUTIVE OFFICE",
    "GOLF TROPHIES",
    "THE 29 CLUB",
    "STATE DINING",
    "RECEPTION",
    "GOLD SPA",
    "TRADING FLOOR",
    "PRIVATE CINEMA",
    "PALM ROOM",
    "OCEAN GRILL",
    "GIFT SHOP",
  ];
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  labels.forEach((str, i) => {
    const row = i * 64;
    // Enamel and burnished gilt under an inset rim. All the lining,
    // pin heads and lettering share the existing mipmapped sign sheet.
    function band(stops) {
      if (!ctx.createLinearGradient) return stops[0];
      const gradient = ctx.createLinearGradient(0, row, 0, row + 64);
      stops.forEach((t, k) => gradient.addColorStop(k / (stops.length - 1), t));
      return gradient;
    }
    const gold = band(["#b6692b", "#ffe192", "#ffc568", "#915527", "#f8cd74"]);
    ctx.fillStyle = band(["#210f11", "#5e241d", "#361319", "#230e0f"]);
    ctx.fillRect(0, row, 512, 64);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.strokeRect(4, row + 4, 504, 56);
    ctx.lineWidth = 1;
    ctx.strokeRect(8, row + 8, 496, 48);
    ctx.fillStyle = gold;
    for (const x of [14, 494])
      for (const y of [13, 47]) ctx.fillRect(x, row + y, 4, 4);
    ctx.font = "bold 39px Georgia, serif";
    ctx.fillStyle = "#160907";
    ctx.fillText(str, 257, row + 35, 458);
    ctx.fillStyle = band([
      "#efc37b",
      "#fff6d1",
      "#ffeaac",
      "#ffd683",
      "#bb7225",
    ]);
    ctx.fillText(str, 256, row + 33, 458);
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const m = new T.MeshBasicMaterial({ map });
  const v = [],
    uv = [],
    idx = [];
  function plate(i, x, y, z, width, dir = 0) {
    const u = (Math.cos(dir) * width) / 2,
      d = (-Math.sin(dir) * width) / 2,
      h = width / 16,
      j = v.length / 3;
    v.push(
      x - u,
      y - h,
      z - d,
      x + u,
      y - h,
      z + d,
      x + u,
      y + h,
      z + d,
      x - u,
      y + h,
      z - d,
    );
    const top = 1 - i / 16,
      bottom = 1 - (i + 1) / 16;
    uv.push(0, bottom, 1, bottom, 1, top, 0, top);
    idx.push(j, j + 1, j + 2, j, j + 2, j + 3);
  }
  plate(0, 0, 4.445, 14.975, 4.43);
  plate(0, 0, 4.4, -12.312, 4.39, Math.PI);
  for (const s of [-1, 1]) plate(1, s * 4.43, 4.476, -12.441, 2.57, Math.PI);
  plate(1, 0, 3.86, -11.539, 3.8);
  for (let i = 0; i < 12; i++) {
    const side = i % 6 < 3 ? -1 : 1;
    plate(
      2 + i,
      side * (i < 6 ? 6.83 : 13.83),
      i < 6 ? 3.365 : 3.45,
      ((i % 3) - 1) * 8,
      i < 6 ? 2.16 : 2.55,
      -side * rad,
    );
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  parent.add(new T.Mesh(g, m));
}
function safeFace(b, z) {
  const { box, stamp, ring, rod, disk } = b;
  const hex = new T.CylinderGeometry(0.896, 1, 1, 6);
  const barrel = new T.CylinderGeometry(1, 1, 1, 32, 1, true);
  box(0x4a251d, 18, 0, 1.91, z, 4.66, 3.81, 0.19);
  for (const [r, d, c] of [
    [1.81, 0.22, gold],
    [1.67, 0.32, glass],
    [1.58, 0.4, gold],
    [1.48, 0.42, dark],
    [1.41, 0.44, 0x8b6334],
  ]) {
    // Only the forward shoulder is visible once these offsets nest.
    stamp(barrel, c, 8, 0, 1.9, z + 0.04 + d * 0.25, r, d * 0.5, r, rad);
    if (r === 1.41)
      stamp(new T.CircleGeometry(r, 32), c, 8, 0, 1.9, z + 0.04 + d * 0.5);
    else {
      const inner =
        r === 1.81 ? 1.66 : r === 1.67 ? 1.57 : r === 1.58 ? 1.47 : 1.4;
      stamp(new T.RingGeometry(inner, r, 32), c, 8, 0, 1.9, z + 0.04 + d * 0.5);
    }
  }
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12,
      x = Math.cos(a),
      y = Math.sin(a);
    stamp(
      hex,
      0xf3b547,
      8,
      1.25 * x,
      1.9 + 1.25 * y,
      z + 0.28,
      0.095,
      0.13,
      0.095,
      rad,
    );
    b.panel(
      dark,
      8,
      1.25 * x,
      1.9 + 1.25 * y,
      z + 0.348,
      0.098,
      0.019,
      1,
      0,
      0,
      a + 0.2618,
    );
    if (j % 2 === 0)
      rod(
        gold,
        8,
        [0, 1.9, z + 0.45],
        [x * 0.95, 1.9 + y * 0.95, z + 0.45],
        0.072,
        true,
      );
  }
  disk(gold, 8, 0, 1.9, z + 0.38, 0.19, 0.38, 0.19, rad);
  ring(gold, 8, 0, 1.9, z + 0.45, 0.83, 0.83, 0.83);
  // Brass keypad and illuminated status window.
  box(dark, 7, 2.031, 1.59, z + 0.148, 0.28, 0.499, 0.102);
  b.panel(0x44ffb2, 9, 2.031, 1.753, z + 0.201, 0.224, 0.096);
  for (let row = 0; row < 4; row++)
    for (let col = -1; col <= 1; col++)
      b.panel(
        row === 3 ? 0xd08339 : 0xf7d49f,
        8,
        2.031 + col * 0.072,
        1.653 - row * 0.077,
        z + 0.203,
        0.054,
        0.047,
      );
}
function interiors(b, root, block) {
  const { box, orb, ring, stamp, flush } = b;
  // Open-ended shafts and low-sided stems end inside their own fittings.
  const shaft = new T.CylinderGeometry(1, 1, 1, 12, 1, true);
  const pin = (c, k, x, y, z, r, h, d) =>
    stamp(
      r < 0.16 ? neck : r < 0.23 || r > 0.35 ? dish : shaft,
      c,
      k,
      x,
      y,
      z,
      r,
      h,
      d,
    );
  const rim = new T.RingGeometry(0.93, 1, 16),
    globe = new T.SphereGeometry(
      1,
      12,
      3,
      0,
      Math.PI * 2,
      Math.PI * 0.466,
      Math.PI * 0.534,
    );
  const dish = new T.CylinderGeometry(1, 1, 1, 12),
    collar = new T.TorusGeometry(1, 0.082, 3, 9),
    neck = new T.CylinderGeometry(1, 1, 1, 8, 1, true),
    // A continuous shell shares the shoulder and neck vertices and
    // avoids hairline cracks between the three sections of the bottle.
    decanter = new T.LatheGeometry(
      [
        [0.083, 0],
        [0.083, 0.296],
        [0.036, 0.378],
        [0.036, 0.469],
      ].map((v) => new T.Vector2(...v)),
      8,
    );
  const disk = (...a) => stamp(dish, ...a);
  const porcelain = new T.CircleGeometry(1, 16);
  const socket = new T.CylinderGeometry(0.68, 1, 1, 10, 1, true);
  const sconce = new T.LatheGeometry(
    [
      [0.033, 0],
      [0.136, 0.149],
      [0.104, 0.385],
      [0.007, 0.524],
    ].map(([x, y]) => new T.Vector2(x, y)),
    8,
  );
  // Reuse the same cross section for the deep gilded necks, with a
  // brass fillet and a cooler green sliver reflected below the lamp.
  const cuff = new T.LatheGeometry(
    [
      [0.275, 0],
      [0.355, 0.035],
      [0.393, 0.126],
      [0.308, 0.175],
    ].map(([r, y]) => new T.Vector2(r, y)),
    10,
  );
  const gem = new T.CircleGeometry(1, 4);
  const moon = new T.CircleGeometry(1, 9, Math.PI, Math.PI);
  const room = group(root, "The Palm Beach Club");
  signs(room);
  safeFace(b, -11.73);
  vaultFrame(b, -11.73);
  b.panel(red, 6, 0, 0.044, 2.15, 2.67, 24.34, 1, -rad);
  // Narrow woven edge and paired silk knots align with the brass stars
  // along the sides of the reception runner. The aisle remains open.
  for (const side of [-1, 1]) {
    b.panel(0x542338, 22, 1.107 * side, 0.049, 2.15, 0.199, 24.34, 1, -rad);
    for (let i = -6; i < 10; i++) {
      const z = 1.505 * i;
      b.panel(
        0xe29a5a,
        14,
        side * 1.107,
        0.052,
        z,
        0.112,
        0.112,
        1,
        -rad,
        0.785,
      );
    }
  }
  for (const side of [-1, 1]) {
    b.panel(gold, 8, side * 1.29, 0.0525, 2.15, 0.062, 24.34, 1, -rad);
    for (const z of [-8, 0, 8]) {
      b.panel(
        side > 0 ? 0x145357 : red,
        6,
        side * 14,
        0.041,
        z,
        12,
        2.57,
        1,
        -rad,
      );
      for (const x of [10.5, 17.5]) {
        const u = x * side;
        stamp(corniceTrim, gold, 8, u, 4.82, z, 6.88, 0.18, 0.16);
        stamp(corniceTrim, gold, 8, u, 4.82, z, 0.16, 0.18, 7.9);
        stamp(socket, 0xc68a42, 8, u, 4.65, z, 0.85, 0.24, 0.85);
        stamp(rim, gold, 8, u, 4.525, z, 0.859, 0.859, 1, rad);
        stamp(porcelain, 0xb78442, 8, u, 4.529, z, 0.82, 0.82, 1, rad);
        stamp(globe, 0xffc477, 9, u, 4.52, z, 0.69, 0.24, 0.69);
        // Daylit casements on the inside face.
        if (z !== 0) {
          const a = z > 0 ? 11.76 : -11.76;
          const trim = z > 0 ? rearTrim : frontTrim,
            yaw = z > 0 ? Math.PI : 0;
          stamp(trim, maple, 7, u, 2.63, a, 3.26, 2.71, 0.09);
          salonWindow(b, u, z);
          b.panel(0x9abba9, 17, u, 2.62, a * 0.9933, 2.89, 2.43, 1, 0, yaw);
          for (const j of [-1, 0, 1])
            stamp(
              trim,
              stone,
              4,
              u + j * 0.74,
              2.6,
              a * 0.991,
              0.082,
              2.46,
              0.054,
            );
          box(stone, 4, u, 2.55, a * 0.991, 2.97, 0.087, 0.064);
          b.panel(0xbd8640, 8, u, 2.55, a * 0.9877, 2.867, 0.016, 1, 0, yaw);
        }
      }
    }
    for (const z of [-10.8, -5.4, -2.54, 2.54, 5.4, 10.8]) {
      pin(stone, 2, side * 6.61, 2.45, z, 0.29, 4.89, 0.29);
      // The lower cap is buried in the carved limestone socle and
      // the upper cap terminates in the ceiling. A flared gilt cuff
      // echoes the wave-shaped carving above the light.
      stamp(shaft, 0xc38e4b, 8, side * 6.61, 4.53, z, 0.39, 0.32, 0.39);
      stamp(cuff, gold, 8, side * 6.61, 0.362, z);
      stamp(neck, 0x195252, 3, side * 6.61, 0.526, z, 0.307, 0.051, 0.307);
      box(gold, 8, side * 6.4, 2.45, z, 0.58, 0.16, 0.19);
      stamp(sconce, 0xffd589, 9, side * 6.11, 2.398, z);
      stamp(stud, gold, 8, side * 6.11, 2.91, z, 0.046, 0.076, 0.046);
    }
  }
  // Articulated verde-antique plinths between the north portals.
  for (const s of [-1, 1]) {
    b.panel(0x184c47, 2, s * 2.317, 2.157, -11.558, 0.135, 3.23);
    for (let i = -3; i <= 3; i++) {
      const y = 2.158 + i * 0.436;
      stamp(gem, i % 2 ? gold : stone, 8, s * 2.317, y, -11.551, 0.047, 0.132);
    }
  }
  ballroom(b);
  arches(b);
  grandSalon(b);
  carvedHall(b);
  flush(room, "Gilded arcade and chandeliers", false);
  function desk(x, z, w, d = 1, h = 0.97) {
    block(x, z, w, d, h);
    b.post(maple, 18, x, h * 0.5, z, w - 0.07, h, d - 0.05);
    stamp(corniceTrim, gold, 8, x, h - 0.09, z, w, 0.075, d);
    box(stone, 2, x, h, z, w + 0.06, 0.115, d + 0.06);
    for (const j of [-0.477, 0, 0.477])
      b.panel(0xf0bd65, 8, x + j * w, h * 0.48, z + d * 0.5, 0.043, h * 0.74);
    // Walnut stringing and stepped fielded drawer fronts.
    for (const s of [-1, 1]) {
      const vz = z + s * d * 0.506;
      for (const u of [-0.247, 0.247]) {
        b.panel(
          0x422016,
          7,
          x + w * u,
          h * 0.49,
          vz,
          w * 0.426,
          h * 0.6,
          1,
          0,
          s < 0 ? Math.PI : 0,
        );
        b.panel(
          0x965537,
          18,
          x + w * u,
          h * 0.49,
          vz + s * 0.005,
          w * 0.401,
          h * 0.55,
          1,
          0,
          s < 0 ? Math.PI : 0,
        );
        stamp(
          stud,
          gold,
          8,
          x + w * u,
          h * 0.63,
          vz + s * 0.041,
          0.057,
          0.054,
          0.063,
        );
      }
    }
  }
  function seats(x, z, w, shade = red) {
    block(x, z, w, 0.88, 1.08);
    stamp(corniceTrim, maple, 18, x, 0.234, z, w - 0.09, 0.336, 0.752);
    b.post(gold, 8, x, 0.395, z, w, 0.047, 0.76);
    const count = Math.round(w / 1.32),
      dir = z < 0 ? 1 : -1;
    for (let i = 0; i < count; i++) {
      const u = x + ((0.5 + i - count * 0.5) * (w - 0.202)) / count;
      stamp(
        upholstered,
        shade,
        14,
        u,
        0.504,
        z,
        (w - 0.219) / count,
        0.206,
        0.834,
      );
      for (const k of [-1, 1])
        stamp(
          stud,
          gold,
          8,
          u + 0.22 * k,
          0.957,
          z - dir * 0.27,
          0.025,
          0.025,
          0.02,
        );
    }
    stamp(
      upholstered,
      shade,
      22,
      x,
      0.77,
      z - dir * 0.39,
      w,
      0.91,
      0.21,
      -0.102 * dir,
    );
    for (const j of [-1, 1]) {
      const u = x + j * (w * 0.5 - 0.079);
      carvedArms(b, u, z, dir);
      box(shade, 19, u, 0.839, z, 0.19, 0.112, 0.924);
      box(gold, 8, u, 0.705, z, 0.178, 0.057, 0.898);
    }
  }
  // A foil shoulder, wax seal and engraved paper label are all part
  // of the salon draw. Open bands end at the adjacent glass.
  const seal = new T.CircleGeometry(1, 6);
  const topper = new T.CircleGeometry(1, 8);
  // Open underneath, with a splayed rim and a black interior below it.
  const cup = new T.LatheGeometry(
    [
      [0.062, 0],
      [0.193, 0.16],
      [0.243, 0.398],
      [0.204, 0.404],
    ].map(([r, y]) => new T.Vector2(r, y)),
    9,
  );
  const lip = new T.CircleGeometry(0.205, 9);

  function bottle(x, y, z, j) {
    const shade = j % 2 ? 0x18371c : 0x571633;
    stamp(decanter, shade, 3, x, y, z);
    stamp(neck, j % 3 ? gold : red, 8, x, y + 0.473, z, 0.042, 0.036, 0.042);
    stamp(
      topper,
      j % 3 ? gold : red,
      8,
      x,
      y + 0.491,
      z,
      0.042,
      0.042,
      1,
      -rad,
    );
    stamp(
      neck,
      j % 3 ? stone : 0xdaaf74,
      4,
      x,
      y + 0.154,
      z,
      0.086,
      0.121,
      0.086,
    );
    stamp(
      seal,
      j % 2 ? 0x872330 : 0x1e4133,
      8,
      x,
      y + 0.164,
      z + 0.087,
      0.037,
      0.034,
    );
    b.panel(dark, 7, x, y + 0.112, z + 0.087, 0.064, 0.008);
  }
  // Gilded reception, boutique, and on-site souvenir concession.
  desk(10.49, 6, 4.11);
  desk(17.49, 6, 4.19);
  for (let j = 0; j < 5; j++) {
    const x = 15.89 + j * 0.8;
    orb(j === 3 ? glass : red, 0, x, 1.16, 6, 0.26, 0.2, 0.23);
    disk(j === 3 ? glass : red, 0, x, 1.1, 6.16, 0.25, 0.05, 0.25);
    box(pearl, 0, x, 1.18, 6.2, 0.17, 0.057, 0.06);
  }
  for (const x of [9.6, 11.43]) box(gold, 8, x, 1.21, 6, 0.62, 0.36, 0.08);
  // A bronze service bell and open guest folio beneath the reception lamps.
  stamp(socket, 0xc7823e, 8, 10.038, 1.069, 6, 0.109, 0.072, 0.109);
  stamp(stud, gold, 8, 10.038, 1.125, 6, 0.04, 0.044, 0.04);
  box(0x602016, 18, 10.833, 1.046, 6.083, 0.773, 0.038, 0.497);
  for (const s of [-1, 1]) {
    const u = 10.833 + 0.185 * s;
    box(0xffebc9, 14, u, 1.084, 6.083, 0.352, 0.037, 0.464);
    for (let i = -2; i <= 2; i++)
      b.panel(
        0x675246,
        7,
        u,
        1.104,
        6.083 + i * 0.063,
        0.253,
        0.008,
        1,
        -rad,
        0,
        0,
      );
  }
  // Illuminated trophy cabinets and state-of-the-art presidential cinema.
  for (const z of [5.02, 10.86]) {
    desk(-10.53, z, 5.4);
    for (let i = 0; i < 5; i++) {
      const x = -12.54 + i;
      stamp(neck, dark, 7, x, 1.11, z, 0.22, 0.16, 0.22);
      stamp(porcelain, dark, 7, x, 1.19, z, 0.22, 0.22, 1, -rad);
      pin(gold, 8, x, 1.37, z, 0.08, 0.48, 0.08);
      b.panel(
        0xe3a559,
        8,
        x,
        1.111,
        z + (z > 8 ? -0.222 : 0.222),
        0.226,
        0.096,
        1,
        0,
        z > 8 ? Math.PI : 0,
      );
      stamp(cup, 0xefaf4a, 8, x, 1.407, z);
      stamp(lip, 0x60261b, 8, x, 1.806, z, 1, 1, 1, -rad);
      for (const s of [-1, 1])
        stamp(collar, gold, 8, x + 0.19 * s, 1.65, z, 0.14, 0.16, 0.14);
    }
  }
  stamp(frontTrim, ink, 0, -17.5, 2.45, 4.25, 5.96, 3.29, 0.16);
  b.panel(0x193e57, 9, -17.5, 2.45, 4.38, 5.65, 2.91);
  // Stepped theatre proscenium and hand-applied gold edge.
  for (const s of [-1, 1]) {
    b.panel(0x862131, 22, -17.5 + 2.48 * s, 2.45, 4.412, 0.401, 3.131);
    b.panel(0xeaad5f, 8, -17.5 + 2.271 * s, 2.45, 4.418, 0.032, 3.131);
    for (let k = 0; k < 3; k++) {
      const x = -17.5 + s * (0.478 + k * 0.926);
      stamp(moon, gold, 8, x, 3.977, 4.419, 0.48, 0.243);
      stamp(moon, red, 22, x, 3.982, 4.427, 0.48, 0.215);
      stamp(gem, gold, 8, x, 3.763, 4.438, 0.029, 0.064);
    }
  }
  disk(gold, 8, -17.5, 2.45, 4.41, 1.19, 0.08, 1.19, rad);
  ring(stone, 8, -17.5, 2.45, 4.49, 0.95, 0.95, 0.95);
  for (const x of [-19.5, -17.5, -15.5])
    for (const z of [9.52, 10.94]) seats(x, z, 1.56);
  // Trading desks with rising and falling quote boards.
  for (const x of [-17.5, -10.5]) {
    desk(x, -1.94, 4.87, 1.34);
    for (let i = -1; i <= 1; i++) {
      const a = x + i * 1.47;
      pin(ink, 0, a, 1.26, -1.94, 0.07, 0.47, 0.07);
      box(ink, 0, a, 1.65, -1.94, 1.3, i === 0 ? 0.495 : 0.86, 0.14);
      if (i === 0) b.screen(0, a, 1.65, -1.858, 1.196, 0.365);
      else b.screen(i === 1 ? 1 : 2, a, 1.65, -1.858, 1.196, 0.757);
      if (i !== 0) continue;
      box(ink, 0, a, 1.084, -1.456, 0.785, 0.055, 0.244);
      for (const del of [-0.071, 0, 0.071])
        b.panel(0x84958c, 8, a, 1.115, -1.456 + del, 0.725, 0.047, 1, -rad);
    }
    seats(x, 2.25, 3.86, glass);
  }
  // Private bedroom, bath and lounge.
  block(-17.5, -9.93, 3.7, 3.34, 0.98);
  b.post(maple, 7, -17.5, 0.39, -9.93, 3.7, 0.77, 3.34);
  box(red, 22, -17.5, 1.17, -11.43, 3.8, 2.32, 0.23);
  box(maple, 7, -17.5, 2.35, -11.43, 3.84, 0.13, 0.302);
  box(gold, 8, -17.5, 2.282, -11.291, 3.76, 0.037, 0.049);
  for (const s of [-1, 1])
    box(gold, 8, -17.5 + 1.73 * s, 1.64, -11.299, 0.038, 1.26, 0.052);
  stamp(shelved, pearl, 14, -17.5, 0.83, -9.93, 3.71, 0.32, 3.35);
  stamp(upholstered, 0xa42933, 14, -17.5, 1, -9.28, 3.74, 0.12, 1.97);
  // Half-tester canopy with a silk inner lining, shadowed marquetry
  // panels and a brass boss between the gathered twin drapes.
  b.panel(0x88401e, 18, -17.5, 3.11, -9.84, 3.508, 2.909, 1, rad);
  b.panel(0x973044, 22, -17.5, 3.096, -9.84, 3.276, 2.768, 1, rad);
  stamp(moon, gold, 8, -17.5, 3.379, -8.081, 0.334, 0.39);
  stamp(moon, 0x533a2f, 18, -17.5, 3.396, -8.076, 0.296, 0.364);
  stamp(gem, gold, 8, -17.5, 3.203, -8.067, 0.111, 0.15);
  for (const j of [-1, 1]) {
    b.panel(0xe3b95d, 8, -17.5 + j * 1.551, 3.09, -9.846, 0.045, 2.703, 1, rad);
    b.panel(0xd9af6a, 8, -17.5 + j * 0.992, 1.952, -11.286, 1.353, 0.062);
  }
  for (const s of [-1, 1]) {
    orb(stone, 0, -17.5 + s * 0.84, 1.08, -10.79, 0.78, 0.29, 0.39);
    desk(-17.5 + s * 2.4, -10.68, 0.76);
    pin(gold, 8, -17.5 + s * 2.4, 1.22, -10.68, 0.094, 0.41, 0.094);
    orb(0xffebac, 9, -17.5 + s * 2.4, 1.47, -10.68, 0.22, 0.22, 0.22);
  }
  block(-10.46, -10.11, 3.68, 1.7, 0.85);
  orb(pearl, 2, -10.46, 0.55, -10.11, 1.84, 0.62, 0.85);
  orb(aqua, 3, -10.46, 0.98, -10.11, 1.64, 0.26, 0.72);
  desk(10.47, -10, 4.92);
  for (let k = 0; k < 11; k++) bottle(8.4 + k * 0.4, 1.03, -10, k);
  seats(10.47, -5.17, 4.48, glass);
  for (const [x, z] of [
    [17.45, -8],
    [17.45, 0],
    [10.52, 0],
  ]) {
    for (const s of [-1, 1]) {
      const a = z + s * 2.16;
      desk(x, a, 4.25, 1.28, 0.79);
      for (let j = -1; j <= 1; j++) {
        stamp(
          socket,
          stone,
          2,
          x + j * 1.33,
          0.884,
          a,
          0.38,
          0.046,
          0.38,
          Math.PI,
        );
        stamp(porcelain, pearl, 2, x + j * 1.33, 0.907, a, 0.38, 0.38, 1, -rad);
        stamp(rim, gold, 8, x + j * 1.33, 0.91, a, 0.3, 0.3, 1, -rad);
        bottle(x + j * 1.33 + 0.46, 0.86, a - 0.28, j);
        // Folded linen with a gilt band and cabochon.
        const place = x + j * 1.33;
        stamp(stud, 0x285050, 14, place, 0.939, a, 0.119, 0.045, 0.275);
        stamp(stud, 0xf3c37a, 8, place, 0.965, a, 0.127, 0.033, 0.056);
      }
    }
  }
  suiteDrapes(b);
  salonDetail(b);
  clubCeilings(b);
  clubFurnishing(b);
  suites(b);
  const salons = flush(room, "Twelve salons • gallery floor", false);
  for (const s of [-1, 1]) {
    box(gold, 8, s * 6.28, 4.46, 0, 0.25, 0.55, 23.58);
    for (const z of [-10.8, -5.4, -2.54, 2.54, 5.4, 10.8])
      pin(gold, 8, s * 6.61, 2.4, z, 0.303, 4.1, 0.303);
  }
  for (const z of [-10, -7, -4, -1, 2, 5, 8, 11])
    box(gold, 8, 0, 4.7, z, 12.52, 0.19, 0.14);
  const gilt = flush(room, "Gold-plated ballroom", false);
  orb(gold, 8, -10.46, 0.55, -10.11, 1.86, 0.64, 0.869);
  ring(gold, 8, -10.46, 1.023, -10.11, 1.65, 0.71, 1, rad);
  box(gold, 8, -10.5, 0.038, -8, 6.51, 0.014, 7.4);
  const bath = flush(room, "24-karat bath", false);
  return { room, bath, gilt, salons };
}
function treasury(root, walls) {
  const b = builder(finishes()),
    { box, flush } = b;
  const rngGold = rng(914);
  const seal = (x, z, w, d, h = 8) =>
    walls.push({ x: cx + x, z: cz + z, w, d, y: -12, h });
  box(0x52636b, 2, 0, -0.13, 0, 24.34, 0.25, 20.42);
  box(ink, 0, 0, 8.1, 0, 24.34, 0.2, 20.42);
  for (const s of [-1, 1]) {
    seal(12 * s, 0, 0.3, 20);
    seal(0, 10 * s, 24, 0.3);
    box(ink, 0, 12 * s, 4, 0, 0.3, 8, 20);
    box(ink, 0, 0, 4, 10 * s, 24, 8, 0.3);
    strongRoom(b, s);
    for (let j = -4; j <= 4; j++) {
      box(0x314453, 0, 11.8 * s, 4, j * 2, 0.4, 8, 1.89);
      box(0xf4b949, 9, 11.52 * s, 4, j * 2, 0.11, 6, 0.092);
      box(0xffc479, 9, 6 * s, 7.93, j * 2, 8.28, 0.06, 0.16);
    }
    for (const x of [-10, 10]) {
      box(gold, 8, x, 4, 8.92 * s, 0.47, 8, 0.47);
      box(0xffb54b, 9, x, 4, 8.67 * s, 0.09, 8, 0.09);
    }
  }
  safeFace(b, -9.8);
  vaultDetail(b);
  flush(root, "Federal reserve • private branch", false);
  // Cast ingots have raked sides and a smaller stamped crown. The
  // binding strips on the banknotes wrap around just the four faces.
  const ingot = new T.BoxGeometry(1, 1, 1);
  const shape = ingot.attributes.position;
  for (let i = 0; i < shape.count; i++) {
    if (shape.getY(i) < 0) continue;
    shape.setX(i, shape.getX(i) * 0.851);
    shape.setZ(i, shape.getZ(i) * 0.912);
  }
  ingot.computeVertexNormals();
  const wrap = new T.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1, true)
    .rotateY(Math.PI / 4)
    .rotateZ(rad);
  const stock = [];
  for (const x of [-9, 9])
    for (const z of [-5, 0, 5]) {
      for (let k = 0; k < 5; k++)
        for (let i = 0; i < 5 - k; i++)
          for (let j = 0; j < 4; j++) {
            const a = x + (i - (4 - k) / 2) * 0.61,
              h = 0.1 + k * 0.21,
              v = z + (j - 1.5) * 0.85;
            if (x < 0) {
              b.stamp(
                ingot,
                (i + j) % 2 ? 0xecaa3a : 0xffbb37,
                8,
                a,
                h,
                v,
                0.59,
                0.2,
                0.82,
              );
              if (i === 0 || i === 4 - k) {
                b.panel(
                  0xb56b24,
                  8,
                  a,
                  h + 0.101,
                  v,
                  0.192,
                  0.192,
                  1,
                  -rad,
                  0.785,
                );
                b.panel(
                  0xffde77,
                  8,
                  a,
                  h + 0.102,
                  v,
                  0.102,
                  0.102,
                  1,
                  -rad,
                  0.785,
                );
              }
            } else {
              box(0x64874c, 0, a, h, v, 0.59, 0.2, 0.82);
              b.stamp(
                wrap,
                j % 2 ? stone : 0xdbb778,
                0,
                a,
                h,
                v,
                0.18,
                0.208,
                0.83,
              );
            }
          }
      const mesh = flush(root, x < 0 ? "Bullion" : "Treasury notes");
      const w = { x: x + cx, z: z + cz, y: -12, w: 3, d: 3.4, h: 1.1 };
      walls.push(w);
      stock.push([mesh, w]);
    }
  const pile = group(root, "Compounded interest");
  const g = new T.CylinderGeometry(0.132, 0.132, 0.045, 10);
  const treasure = new T.InstancedMesh(
    g,
    new T.MeshStandardMaterial({
      color: gold,
      metalness: 0.78,
      roughness: 0.26,
      emissive: 0x8c4c03,
    }),
    1850,
  );
  const temp = new T.Object3D();
  function profile(x, z) {
    return Math.max(0, 1 - ((x * x) / 45 + (z + 2) ** 2 / 35)) ** 1.8;
  }
  const mound = new T.PlaneGeometry(13.6, 12.2, 48, 44)
    .rotateX(-rad)
    .translate(0, 0, -2);
  const pos = mound.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setY(
      i,
      profile(pos.getX(i), pos.getZ(i)) * 3.8 - 0.065 - 0.048 * rngGold(),
    );
  mound.computeVertexNormals();
  pile.add(
    new T.Mesh(
      mound,
      new T.MeshStandardMaterial({
        color: 0xe89b1a,
        metalness: 0.57,
        emissive: 0x7a4509,
        roughness: 0.39,
      }),
    ),
  );
  for (let i = 0; i < treasure.count; i++) {
    const r = Math.sqrt(rngGold()),
      a = rngGold() * tau,
      x = 6.75 * Math.cos(a) * r,
      z = 5.95 * Math.sin(a) * r - 2;
    temp.position.set(x, 3.8 * profile(x, z) + rngGold() * 0.12, z);
    temp.rotation.set(rngGold() * 0.42 - 0.21, i, rngGold() * 0.4 - 0.2);
    temp.scale.setScalar(0.77 + rngGold() * 0.91);
    temp.updateMatrix();
    treasure.setMatrixAt(i, temp.matrix);
    treasure.setColorAt(i, new T.Color().setScalar(0.62 + rngGold() * 0.66));
  }
  treasure.computeBoundingSphere();
  treasure.receiveShadow = true;
  pile.add(treasure);
  let level = 0,
    lastBank = -1;
  let target = 0;
  function update(bank, dt = 0) {
    if (bank !== lastBank) {
      lastBank = bank;
      target = T.MathUtils.clamp(Math.log10(1 + bank / 1e3) / 9, 0, 1);
      stock.forEach(([m, w], i) => {
        m.visible = bank >= 1e5 * 10 ** i;
        w.disabled = !m.visible;
      });
    } else if (level === target && pile.visible === bank > 0) return;
    // Grow the collision surface and the visible mound together.
    level =
      dt && Math.abs(target - level) > 0.0005
        ? T.MathUtils.damp(level, target, 2.75, dt)
        : target;
    pile.visible = bank > 0;
    pile.scale.set(0.27 + 0.73 * level, level, 0.27 + 0.73 * level);
    treasure.count = Math.floor(180 + 1670 * level);
  }
  function vaultHeight(x, z) {
    const r = 0.27 + 0.73 * level;
    return -12 + 3.8 * level * profile((x - cx) / r, (z - cz) / r);
  }
  update(0);
  return { update, vaultHeight };
}

export function estate(scene, instrument, hero, camera) {
  const root = group(scene, "Mar-a-Lago"),
    vaultRoot = new T.Group();
  root.position.set(cx, 1, cz);
  vaultRoot.position.set(cx, -12, cz);
  const walls = [];
  function block(x, z, w, d, h = 5) {
    const o = { x: x + cx, z: z + cz, w, d, y: 1, h };
    walls.push(o);
    return o;
  }
  const points = {
    vaultDoor: [54, 54],
    vault: [54, 71],
    ballroom: [54, 62],
    vip: [67, 58],
    hotel: [38, 58],
    store: [70, 72],
    entrance: [54, 78],
  };
  const b = builder(finishes(instrument));
  const facade = hall(b, root, block);
  const { room, bath, gilt, salons } = interiors(b, root, block);
  const arrivals = reception(root, instrument, false, camera);
  const grounds = landscape(root, b, block, hero, instrument);
  // Static shell meshes use the visible cell list for color and their complete index for shadows.
  const shells = [
    "Mar-a-Lago • belvedere and loggia",
    "Royal palms",
    "Motor court and gates",
  ].map((name) => root.getObjectByName(name));
  for (const mesh of shells) mesh.userData.civicShell = true;
  const cullDetails = landmarkVisibility(
    camera,
    root.position,
    [
      ...shells,
      facade,
      room,
      root.getObjectByName("Presidential pool"),
      root.getObjectByName("Florida coast"),
    ],
    [
      [1, -21, -12, 12, 5],
      [1, 21, -12, 12, 5],
      [0, -12, -21, -6, 5],
      [0, -12, 6, 21, 5],
      [0, -12, -2.85, 2.85, 5],
      [0, 12, -21, -1.75, 5],
      [0, 12, 1.75, 21, 5],
      [0, -4, -21, -7, 5],
      [0, -4, 7, 21, 5],
      [0, 4, -21, -7, 5],
      [0, 4, 7, 21, 5],
      ...[-14, -7, 7, 14].flatMap((x) => [
        [1, x, -11.95, -9.3, 4.85],
        [1, x, -6.69, -1.31, 4.85],
        [1, x, 1.31, 6.69, 4.85],
        [1, x, 9.31, 11.95, 4.85],
      ]),
    ],
    // Group a storey vertically, but separate the shallow arcade
    // from salon furnishings on the other side of its openings.
    0.268,
    [3.48, 5.8, 2.65],
    true,
  );
  const vault = treasury(vaultRoot, walls);
  const motorcade = fleet(root, instrument, false, camera);
  const gardenUpdate = plantGardens(root, instrument, false, camera, block);
  function update(dt, t, p, s) {
    const d = Math.hypot(p.x - cx, p.z - cz),
      bank = s.bank || 0;
    vault.update(bank, s.underground ? dt : 0);
    root.visible = d < 310;
    if (!root.visible) return;
    arrivals(t, p, s);
    // The solid perimeter screens both salon wings. Through the north and south
    // portals only the central arcade is visible from the two lawns.
    const localX = Math.abs(p.x - cx),
      localZ = Math.abs(p.z - cz);
    room.visible = d < 39;
    salons.visible = localZ < 16 && localX < 24;
    facade.visible = d < 88 && (localZ > 8 || localX > 17 || s.ending > 0);
    bath.visible = bank >= 1e6;
    gilt.visible = bank >= 1e8;
    grounds(t, d, bank, s);
    cullDetails();
    gardenUpdate(t, p, s);
    motorcade(t, p, s);
  }
  return {
    root,
    vaultRoot,
    arrivals,
    motorcade,
    fountains: gardenUpdate.fountains,
    walls,
    points,
    vaultHeight: vault.vaultHeight,
    platforms: grounds.platforms,
    update,
  };
}

// Curved leaves are stamped from a shared set of paired, tapering pinnae.
function palmLeaf(nLeaves = 14) {
  const positions = [],
    indices = [];
  // Fold around one continuous midrib. Its ends are shared by all four
  // neighbouring pinnae, so we keep the narrow splits without duplicate tips.
  const point = (u, v) => [v, 0.83 * u - 1.27 * u * u - Math.abs(v) * 0.66, u];
  for (let i = 0; i <= nLeaves; i++) positions.push(...point(i / nLeaves, 0));
  for (let i = 0; i < nLeaves; i++) {
    const t = i / nLeaves,
      t1 = (i + 1) / nLeaves;
    for (const side of [-1, 1]) {
      const outer = side * (0.021 + 0.155 * Math.sin(Math.PI * t1) ** 0.73);
      const id = positions.length / 3,
        shift = 0.089 + 0.029 * Math.sin(i * 0.85 + side * 0.61);
      // Split pinnae taper to points where the frond joins its stem
      // and at the wind-torn tip. The midrib stays continuous.
      if (i === nLeaves - 1 || (nLeaves > 3 && (i < 2 || i === nLeaves - 2))) {
        positions.push(...point(i < 2 ? t + shift : t1 + shift - 0.026, outer));
        if (side > 0) indices.push(i, i + 1, id);
        else indices.push(i, id, i + 1);
        continue;
      }
      positions.push(
        ...point(t + shift, outer),
        ...point(t1 + shift - 0.026, outer * 0.93),
      );
      if (side > 0) indices.push(i, i + 1, id, id, i + 1, id + 1);
      else indices.push(i, id, i + 1, id, id + 1, i + 1);
    }
  }
  const leaf = new T.BufferGeometry();
  leaf.setIndex(indices);
  leaf.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  leaf.computeVertexNormals();
  return leaf;
}

function landscape(root, b, block, hero, instrument) {
  const { box, rod, orb, pin, ring, disk, taper, stamp, flush } = b;
  const random = rng(4512),
    leaf = palmLeaf(12),
    silhouettes = [];
  const nut = new T.SphereGeometry(1, 6, 2);
  const shape = new T.LatheGeometry(
    [
      [0.38, 0],
      [0.265, 0.06],
      [0.231, 0.23],
      [0.182, 0.56],
      [0.165, 0.87],
      [0.227, 0.96],
      [0.175, 1],
    ].map((v) => new T.Vector2(...v)),
    9,
  );
  const trunk = shape.clone();
  function palm(x, z, h) {
    const angle = random() * tau,
      lean = Math.cos(angle) * 0.93;
    // One continuous trunk with a swollen root and tapering crown.
    // Previously five overlapping closed cylinders with exposed seams.
    const stem = trunk.attributes.position,
      axis = shape.attributes.position;
    for (let k = 0; k < axis.count; k++) {
      const v = axis.getY(k);
      stem.setXYZ(
        k,
        axis.getX(k) + lean * v ** 1.6,
        h * v - 0.062,
        axis.getZ(k),
      );
    }
    trunk.computeVertexNormals();
    const normals = trunk.attributes.normal;
    // The duplicated longitude at u=0 and u=1 must shade identically.
    for (let j = 0; j < 7; j++) {
      const k = j + 63;
      const x = normals.getX(j) + normals.getX(k),
        y = normals.getY(j) + normals.getY(k),
        z = normals.getZ(j) + normals.getZ(k);
      const mag = Math.hypot(x, y, z);
      normals.setXYZ(j, x / mag, y / mag, z / mag);
      normals.setXYZ(k, x / mag, y / mag, z / mag);
    }
    stamp(trunk, 0x906346, 7, x, 0, z);
    for (let i = 0; i < 10; i++) {
      const a = angle + i * 2.4,
        r = h * (0.31 + random() * 0.13);
      stamp(
        leaf,
        [0x2f601f, 0x446a20, 0x719129, 0x4b832d][i % 4],
        12,
        x + lean,
        h,
        z,
        r,
        r,
        r,
        -0.71 + (i % 5) * 0.276 + 0.124 * Math.sin(i + angle),
        a,
        0.197 * Math.cos(a * 2),
      );
    }
    for (let j = 0; j < 3; j++)
      stamp(
        nut,
        [0x8a5c2b, 0xaba33d, 0x705321][j],
        0,
        x + lean + Math.sin(j * 2.1) * 0.22,
        h - 0.14,
        z + Math.cos(j * 2.1) * 0.22,
        0.19,
        0.26,
        0.19,
      );
    if (x < 34) {
      block(x, z, 0.42, 0.42, h);
      silhouettes.push({ x, z, h, angle, lean });
    }
  }
  for (const s of [-1, 1]) {
    for (const z of [18, 23.4, 28.8]) palm(s * 6.87, z, 6.2 + random() * 2.1);
    for (const x of [12.31, 21.71]) palm(s * x, 16, 6.85 + random() * 1.44);
    for (const z of [-19, -9, 7]) palm(s * 24.12, z, 6.65 + random() * 1.6);
  }
  for (const z of [-22, -14, 0, 11, 21, 28]) palm(31, z, 7.7 + random() * 1.47);
  const palms = flush(root, "Royal palms");
  palms.material = finishes(instrument);
  palms.material.side = T.DoubleSide;
  // At distance trade individual leaflets for six broad lobes per crown.
  const farLeaf = palmLeaf(3);
  for (const { x, z, h, angle, lean } of silhouettes) {
    rod(0x795034, 7, [x, 0, z], [x + lean, h, z], 0.38, true);
    for (let i = 0; i < 6; i++) {
      const r = 0.41 * h;
      stamp(
        farLeaf,
        i % 2 ? 0x477428 : 0x416524,
        12,
        x + lean,
        h,
        z,
        r * 1.5,
        r,
        r,
        -0.55 + (i % 3) * 0.39,
        angle + i * 1.047,
      );
    }
  }
  const farPalms = flush(root, "Palms on the horizon", false);
  farPalms.material = palms.material;
  const gardens = group(root, "Atlantic promenade");
  // Etched glass carriage lanterns on each entrance pier.
  const carriage = new T.LatheGeometry(
    [
      [0.128, 0],
      [0.331, 0.16],
      [0.29, 0.649],
      [0.065, 0.777],
    ].map(([r, y]) => new T.Vector2(r, y)),
    6,
  );
  // Access on every side, with a broad portico drive on the south lawn.
  for (const s of [-1, 1]) {
    b.panel(clay, 1, s * 5.73, 0.038, 23.37, 0.36, 20.82, 1, -rad);
    for (const x of [3.58, 21.8]) {
      const a = s * x;
      b.post(stone, 4, a, 1.77, 31.4, 1.04, 3.58, 1.04);
      box(cream, 4, a, 3.43, 31.4, 1.34, 0.27, 1.34);
      stamp(carriage, 0xffcf91, 9, a, 3.56, 31.4);
      stamp(
        consoleBlock,
        0x59402b,
        8,
        a,
        4.267,
        31.4,
        0.732,
        0.198,
        0.732,
        Math.PI,
      );
      b.panel(0x59402b, 8, a, 4.366, 31.4, 0.29, 0.29, 1, -rad);
      stamp(stud, 0xe7b15b, 8, a, 4.431, 31.4, 0.084, 0.144, 0.084);
      for (const face of [-1, 1]) {
        const yaw = face > 0 ? 0 : Math.PI;

        b.panel(
          0xd5986b,
          4,
          a,
          1.904,
          31.4 + face * 0.535,
          0.706,
          2.397,
          1,
          0,
          yaw,
        );
        b.panel(
          0x154e51,
          3,
          a,
          2.549,
          31.4 + face * 0.541,
          0.41,
          0.41,
          1,
          0,
          yaw,
          0.785,
        );
        b.panel(
          0xf6cd8f,
          8,
          a,
          2.549,
          31.4 + face * 0.547,
          0.269,
          0.269,
          1,
          0,
          yaw,
          0.785,
        );
      }
      block(a, 31.4, 1.04, 1.04, 3.6);
    }
    stamp(shelved, cream, 4, 12.7 * s, 0.32, 31.4, 18, 0.64, 0.45);
    block(12.7 * s, 31.4, 18, 0.45, 2.36);
    for (const y of [0.87, 2.11])
      box(ink, 0, 12.7 * s, y, 31.4, 18, 0.072, 0.08);
    for (let i = 0; i < 38; i++) {
      const x = (4.11 + i * 0.46) * s;
      b.post(ink, 0, x, 1.55, 31.4, 0.052, 1.9, 0.06);
      stamp(stud, 0xfbc35d, 8, x, 2.479, 31.4, 0.111, 0.209, 0.082);
      if (i % 5 === 0) {
        b.post(0xa96532, 8, x, 2.185, 31.4, 0.112, 0.092, 0.104);
        b.post(0xa96532, 8, x, 0.778, 31.4, 0.112, 0.095, 0.104);
      }
    }
  }
  for (const x of [-4.2, 4.2]) block(x, 21.6, 1.99, 5.6, 1.7);
  flush(gardens, "Motor court and gates");
  // This sloped strand meets the waterline and the terrain cut on the east side.
  box(0xecd69f, 4, 30.97, -0.08, 3.45, 6.3, 0.19, 60.71);
  box(0xe5cb89, 4, 34.54, -0.286, 3.45, 1.48, 0.125, 60.71, 0, 0, -0.43);
  const sea = new T.PlaneGeometry(77.34, 62.2, 48, 36).rotateX(-rad);
  stamp(sea, 0x0c6e88, 10, 72.3, -0.093, 4);
  const beach = flush(root, "Florida coast", false);
  const horizon = new T.PlaneGeometry(77.34, 62.2, 10, 9).rotateX(-rad);
  stamp(horizon, 0x0c6e88, 10, 72.3, -0.093, 4);
  const seaFar = flush(root, "Distant Atlantic", false);
  poolDeck(b);
  const pool = flush(root, "Presidential pool", false);
  const canopies = [-1, 1].map((side) =>
    block(32.09, side * 4.27, 0.122, 0.122, 2.26),
  );
  const poolFloor = {
    x: cx + 26.9,
    z: cz,
    w: 7.26,
    d: 13.68,
    top: 1.27,
    disabled: true,
  };
  // A resident helicopter at the pad and an occasional flight over the coast.
  disk(ink, 11, -14, 0.044, -20.46, 5.29, 0.135, 5.29);
  ring(pearl, 0, -14, 0.12, -20.46, 4.31, 4.31, 0.18, rad);
  box(pearl, 0, -14, 0.12, -20.46, 2.74, 0.02, 0.56);
  for (const x of [-15.3, -12.7])
    box(pearl, 0, x, 0.12, -20.46, 0.55, 0.02, 4.34);
  const pad = flush(root, "Helipad", false);
  const yacht = group(root, "Tax haven");
  taper(ink, 3, 0, -0.13, 0, 2.45, 2.96, 9.44, Math.PI);
  for (let i = 0; i < 3; i++) {
    box(
      pearl,
      0,
      0,
      1.35 + i * 1.56,
      -0.82 * i,
      4.68 - i * 0.89,
      0.44,
      15.32 - i * 3,
    );
    box(
      glass,
      3,
      0,
      2.05 + i * 1.56,
      -0.82 * i,
      4.24 - i * 0.89,
      1.04,
      12.68 - i * 3,
    );
  }
  pin(pearl, 0, 0, 6.74, -0.82, 0.13, 3.09, 0.13);
  orb(pearl, 0, 0, 8.43, -0.82, 0.51, 0.49, 0.51);
  flush(yacht, "Private yacht");
  const statue = group(root, "The gilded age");
  box(stone, 2, 14, 1.53, -19, 5.64, 3.16, 5.64);
  box(gold, 8, 14, 3.1, -19, 6, 0.39, 6);
  flush(statue, "Pedestal");
  const pedestal = block(14, -19, 5.64, 5.64, 3.21);
  const model = (hero?.scene || hero)?.getObjectByProperty(
    "isSkinnedMesh",
    true,
  );
  if (model) {
    const effigy = new T.Mesh(
      model.geometry,
      instrument(
        new T.MeshStandardMaterial({
          color: gold,
          metalness: 0.79,
          roughness: 0.28,
          emissive: 0x633201,
        }),
        "estateStatue",
      ),
    );
    effigy.position.set(14, 3.27, -19);
    effigy.scale.setScalar(6.41);
    effigy.rotation.y = 2.36;
    statue.add(effigy);
  }
  const villa = root.children.find((o) => o.name.startsWith("Mar-a-Lago •"));
  const goldHouse = instrument(
    new T.MeshStandardMaterial({
      color: gold,
      metalness: 0.78,
      roughness: 0.29,
      emissive: 0x6a3002,
    }),
    "estateGold",
  );
  const original = villa.material;
  // The island is reached by a short line of stepping stones.
  const island = group(root, "Offshore");
  const steps = [];
  for (let i = 0; i <= 6; i++) {
    const x = 35.9 + i * 2.77,
      z = -13 + Math.sin(i) * 0.48;
    pin(stone, 4, x, 0.04, z, 0.84, 0.55, 0.84);
    steps.push({
      x: x + cx,
      z: z + cz,
      w: 1.45,
      d: 1.45,
      top: 1.32,
      disabled: true,
    });
  }
  disk(0xeccb79, 4, 60, 0.09, -13, 7.89, 0.52, 7.89);
  for (const a of [0, 1.9, 3.7])
    palm(60 + Math.cos(a) * 4, -13 + Math.sin(a) * 4, 5.6);

  flush(island, "Offshore haven");
  steps.push({
    x: 60 + cx,
    z: cz - 13,
    w: 12.04,
    d: 12.04,
    top: 1.35,
    disabled: true,
  });
  const update = (t, d, bank, s) => {
    const built = bank >= 1e10;
    palms.visible = d < 59;
    palms.castShadow = palms.visible && d < 42;
    farPalms.visible = !palms.visible;
    beach.visible = d < 65;
    seaFar.visible = !beach.visible;
    gardens.visible = d < 88;
    pool.visible = bank >= 1e7;
    poolFloor.disabled = !pool.visible;
    canopies[0].disabled = canopies[1].disabled = !pool.visible;
    pad.visible = bank >= 5e7;
    yacht.visible = bank >= 5e8;
    yacht.position.set(
      46,
      0.04 * Math.sin(t * 1.3),
      9.6 + 3 * Math.cos(t * 0.14),
    );
    yacht.rotation.z = 0.04 * Math.sin(t * 0.89);
    statue.visible = bank >= 1e9 && d < 130;
    pedestal.disabled = !statue.visible;
    villa.material = bank >= 1e11 ? goldHouse : original;
    island.visible = built;
    steps.forEach((k) => (k.disabled = !built));
  };
  update.platforms = [poolFloor, ...steps];
  return update;
}
