import * as T from "three";
import {
  loggia,
  fanlight,
  salonWindow,
  ballroom,
  salonDetail,
} from "./villaDetails.js";
import { rng } from "./land.js";
import { builder, finishes } from "./estateFinish.js";

const cream = 0xf5ce96,
  stone = 0xffedc5,
  clay = 0xb7472b,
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
function arch(r) {
  const s = new T.Shape();
  s.moveTo(-r, 0);
  s.lineTo(-r, r + 0.12);
  s.lineTo(r, r + 0.12);
  s.lineTo(r, 0);
  s.absarc(0, 0, r, 0, Math.PI, false);
  return new T.ExtrudeGeometry(s, {
    depth: 0.43,
    bevelEnabled: false,
    curveSegments: 7,
  }).translate(0, 0, -0.215);
}
function hall(b, root, block) {
  const { box, stamp, orb, ring, flush } = b;
  // Caps on the stepped shafts are buried in their bases and capitals.
  const shaft = new T.CylinderGeometry(1, 1, 1, 12, 1, true);
  const pin = (...a) => stamp(shaft, ...a);
  const arc = arch(1.65),
    hood = new T.TorusGeometry(1.65, 0.112, 5, 20, Math.PI);
  const column = (x, y, z, h, r) => {
    pin(stone, 4, x, y + h / 2, z, r, h, r);
    for (const [e, s] of [
      [0.12, 1.55],
      [0.28, 1.18],
      [h - 0.3, 1.17],
      [h - 0.16, 1.55],
    ])
      pin(cream, 4, x, y + e, z, s * r, 0.16, s * r);
  };
  function wall(x, z, w, d) {
    block(x, z, w, d);
    box(
      cream,
      Math.abs(x) === 21 || Math.abs(z) >= 12 ? 4 : 21,
      x,
      2.55,
      z,
      w,
      5.1,
      d,
    );
    box(maple, 18, x, 0.58, z, w + 0.035, 1.18, d + 0.035);
    box(dark, 7, x, 0.134, z, w + 0.105, 0.26, d + 0.105);
    box(dark, 7, x, 1.12, z, w + 0.094, 0.108, d + 0.094);
    box(stone, 20, x, 4.65, z, w + 0.184, 0.29, d + 0.184);
    box(gold, 8, x, 1.2, z, w + 0.07, 0.055, d + 0.07);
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
  }
  wall(0, -12, 5.7, 0.38);
  // A gilded sunburst marks both north portals from the Washington trail.
  b.disk(maple, 7, 0, 2.47, -12.24, 1.34, 0.1, 1.34, rad);
  ring(gold, 8, 0, 2.47, -12.31, 1.31, 1.31, 0.82);
  ring(gold, 8, 0, 2.47, -12.34, 0.99, 0.99, 0.69);
  box(gold, 8, 0, 2.47, -12.41, 0.25, 1.28, 0.136);
  box(gold, 8, 0, 3.05, -12.41, 1.23, 0.23, 0.136);
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24;
    box(
      gold,
      8,
      Math.cos(a) * 1.16,
      2.47 + Math.sin(a) * 1.16,
      -12.39,
      0.084,
      0.084,
      0.052,
      0,
      0,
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
  function roof(x, y, z, w, h, d) {
    stamp(hip, clay, 1, x, y + h / 2, z, w * 0.7072, h, d * 0.7072);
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
    stamp(hood, stone, 4, x, 2.55, 14.72);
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
  const bell = arch(0.79);
  for (const sign of [-1, 1]) {
    for (const dx of [-2.77, 2.77]) {
      box(stone, 4, dx, 11.2, -3 + sign * 2.77, 0.68, 6.46, 0.7);
      orb(gold, 8, dx, 18.22, -3 + sign * 2.77, 0.31, 0.55, 0.31);
    }
    for (let i = -1; i <= 1; i++) {
      const u = i * 1.68;
      stamp(bell, cream, 4, u, 16.71, -3 + sign * 2.56);
      stamp(bell, cream, 4, sign * 2.56, 16.71, -3 + u, 1, 1, 1, 0, rad);
      for (const y of [9.9, 12.28]) {
        box(glass, 3, u, y, -3 + sign * 3.12, 0.83, 1.69, 0.15);
        box(glass, 3, sign * 3.12, y, -3 + u, 0.15, 1.69, 0.83);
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
    box(maple, 7, x, 2.46, z, 2.28, 3.4, 0.19);
    const face = z + 0.11 * sign;
    box(glass, 3, x, 2.48, face, 1.99, 3.14, 0.06);
    for (const a of [-0.52, 0, 0.52])
      box(stone, 4, x + a, 2.5, face + 0.042 * sign, 0.049, 3.05, 0.06);
    for (const y of [1.62, 2.46, 3.3])
      box(stone, 4, x, y, face + 0.042 * sign, 1.99, 0.058, 0.058);
    for (const y of [0.69, 4.22]) box(stone, 4, x, y, face, 2.56, 0.21, 0.39);
    for (const a of [-1, 1])
      box(green, 7, x + a * 1.35, 2.46, z, 0.54, 3.3, 0.2);
    box(cream, 4, x, 0.57, z + 0.34 * sign, 2.56, 0.16, 0.89);
    for (let i = -5; i <= 5; i++)
      box(ink, 0, x + 0.238 * i, 1.03, z + 0.7 * sign, 0.038, 0.84, 0.046);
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
      box(maple, 7, 21.23 * side, 2.52, z, 0.11, 3.5, 2.6);
      box(glass, 3, 21.31 * side, 2.52, z, 0.08, 3.2, 2.32);
      box(stone, 4, 21.37 * side, 2.52, z, 0.1, 3.22, 0.06);
      box(stone, 4, 21.37 * side, 0.84, z, 0.27, 0.22, 2.8);
    }
  for (const side of [-1, 1]) {
    box(stone, 4, side * 3.44, 13.49, -3, 0.95, 0.14, 6);
    box(stone, 4, 0, 13.49, -3 + side * 3.44, 6, 0.14, 0.95);
    for (let i = -10; i <= 10; i++) {
      box(ink, 0, i * 0.3, 14.03, -3 + side * 3.86, 0.046, 1.06, 0.046);
      box(ink, 0, side * 3.86, 14.03, -3 + i * 0.3, 0.046, 1.06, 0.046);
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
    ctx.fillStyle = "#341214";
    ctx.fillRect(0, i * 64, 512, 64);
    ctx.strokeStyle = "#e8bf66";
    ctx.lineWidth = 2;
    ctx.strokeRect(5, i * 64 + 4, 502, 56);
    ctx.fillStyle = "#fff0ae";
    ctx.font = "bold 39px Georgia, serif";
    ctx.fillText(str, 256, i * 64 + 33, 480);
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
  plate(0, 0, 4.56, 14.746, 4.43);
  plate(0, 0, 4.4, -12.246, 4.39, Math.PI);
  for (const s of [-1, 1]) plate(1, s * 4.43, 4.476, -12.441, 2.57, Math.PI);
  plate(1, 0, 3.86, -11.61, 3.8);
  for (let i = 0; i < 12; i++) {
    const side = i % 6 < 3 ? -1 : 1;
    plate(
      2 + i,
      side * (i < 6 ? 6.83 : 13.83),
      3.45,
      ((i % 3) - 1) * 8,
      2.55,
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
  const { box, pin, ring, rod, disk } = b;
  box(ink, 0, 0, 1.91, z, 4.66, 3.81, 0.19);
  for (const [r, d, c] of [
    [1.81, 0.22, gold],
    [1.67, 0.32, glass],
    [1.58, 0.4, gold],
    [1.48, 0.42, dark],
    [1.41, 0.44, 0x8b6334],
  ])
    disk(c, 8, 0, 1.9, z + 0.04, r, d, r, rad);
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12,
      x = Math.cos(a),
      y = Math.sin(a);
    pin(gold, 8, 1.25 * x, 1.9 + 1.25 * y, z + 0.28, 0.082, 0.13, 0.082, rad);
    if (j % 2 === 0)
      rod(
        gold,
        8,
        [0, 1.9, z + 0.45],
        [x * 0.95, 1.9 + y * 0.95, z + 0.45],
        0.041,
      );
  }
  disk(gold, 8, 0, 1.9, z + 0.38, 0.19, 0.38, 0.19, rad);
  ring(gold, 8, 0, 1.9, z + 0.45, 0.83, 0.83, 0.83);
  box(0x44ffb2, 9, 2.09, 1.6, z + 0.13, 0.22, 0.36, 0.09);
}
function interiors(b, root, block) {
  const { box, pin, orb, ring, taper, stamp, flush } = b;
  const dish = new T.CylinderGeometry(1, 1, 1, 12),
    collar = new T.TorusGeometry(1, 0.067, 3, 14),
    neck = new T.CylinderGeometry(1, 1, 1, 7);
  const disk = (...a) => stamp(dish, ...a);
  const room = group(root, "The Palm Beach Club");
  signs(room);
  safeFace(b, -11.73);
  box(red, 6, 0, 0.038, 2.15, 2.67, 0.012, 24.34);
  for (const side of [-1, 1]) {
    box(gold, 8, side * 1.29, 0.046, 2.15, 0.062, 0.013, 24.34);
    for (const z of [-8, 0, 8]) {
      box(side > 0 ? 0x145357 : red, 6, side * 14, 0.035, z, 12, 0.012, 2.57);
      for (const x of [10.5, 17.5]) {
        const u = x * side;
        box(gold, 8, u, 4.82, z, 6.88, 0.18, 0.16);
        box(gold, 8, u, 4.82, z, 0.16, 0.18, 7.9);
        disk(gold, 8, u, 4.65, z, 0.85, 0.24, 0.85);
        orb(0xffc477, 9, u, 4.52, z, 0.69, 0.24, 0.69);
        // Daylit casements on the inside face.
        if (z !== 0) {
          const a = z > 0 ? 11.76 : -11.76;
          box(maple, 7, u, 2.63, a, 3.26, 2.71, 0.09);
          salonWindow(b, u, z);
          box(0x9abba9, 17, u, 2.62, a * 0.995, 2.89, 2.43, 0.04);
          for (const j of [-1, 0, 1])
            box(stone, 4, u + j * 0.74, 2.6, a * 0.991, 0.082, 2.46, 0.054);
          box(stone, 4, u, 2.55, a * 0.991, 2.97, 0.087, 0.064);
        }
      }
    }
    for (const z of [-10.8, -5.4, -2.54, 2.54, 5.4, 10.8]) {
      pin(stone, 2, side * 6.61, 2.45, z, 0.29, 4.89, 0.29);
      for (const y of [0.22, 4.53])
        pin(gold, 8, side * 6.61, y, z, 0.39, 0.32, 0.39);
      box(gold, 8, side * 6.4, 2.45, z, 0.58, 0.16, 0.19);
      orb(0xffd589, 9, side * 6.11, 2.65, z, 0.13, 0.27, 0.13);
    }
  }
  ballroom(b);
  flush(room, "Gilded arcade and chandeliers", false);
  function desk(x, z, w, d = 1, h = 0.97) {
    block(x, z, w, d, h);
    box(maple, 18, x, h * 0.5, z, w - 0.07, h, d - 0.05);
    box(gold, 8, x, h - 0.09, z, w, 0.075, d);
    box(stone, 2, x, h, z, w + 0.06, 0.115, d + 0.06);
    for (const j of [-0.39, -0.13, 0.13, 0.39])
      box(gold, 8, x + j * w, h * 0.48, z + d * 0.5, 0.07, h * 0.74, 0.043);
  }
  const stud = new T.OctahedronGeometry(1);
  function seats(x, z, w, shade = red) {
    block(x, z, w, 0.88, 1.08);
    box(maple, 18, x, 0.234, z, w - 0.09, 0.336, 0.752);
    box(gold, 8, x, 0.395, z, w, 0.047, 0.76);
    const count = Math.round(w / 1.32);
    for (let i = 0; i < count; i++) {
      const u = x + ((0.5 + i - count * 0.5) * (w - 0.202)) / count;
      box(shade, 14, u, 0.504, z, (w - 0.219) / count, 0.206, 0.834);
      for (const k of [-1, 1])
        stamp(stud, gold, 8, u + 0.22 * k, 0.957, z - 0.27, 0.025, 0.025, 0.02);
    }
    box(shade, 22, x, 0.77, z - 0.39, w, 0.91, 0.21);
    for (const j of [-1, 1]) {
      const u = x + j * (w * 0.5 - 0.079);
      box(maple, 7, u, 0.52, z, 0.168, 0.6, 0.895);
      box(shade, 19, u, 0.839, z, 0.19, 0.112, 0.924);
      box(gold, 8, u, 0.705, z, 0.178, 0.057, 0.898);
    }
  }
  function bottle(x, y, z, j) {
    stamp(neck, j % 2 ? green : red, 3, x, y + 0.18, z, 0.082, 0.37, 0.082);
    stamp(neck, gold, 8, x, y + 0.42, z, 0.038, 0.12, 0.038);
    stamp(neck, stone, 4, x, y + 0.19, z, 0.085, 0.12, 0.085);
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
  // Illuminated trophy cabinets and state-of-the-art presidential cinema.
  for (const z of [5.02, 10.86]) {
    desk(-10.53, z, 5.4);
    for (let i = 0; i < 5; i++) {
      const x = -12.54 + i;
      pin(dark, 0, x, 1.11, z, 0.22, 0.16, 0.22);
      pin(gold, 8, x, 1.37, z, 0.08, 0.48, 0.08);
      taper(gold, 8, x, 1.63, z, 0.24, 0.44, 0.24, Math.PI);
      for (const s of [-1, 1])
        stamp(collar, gold, 8, x + 0.19 * s, 1.65, z, 0.14, 0.16, 0.14);
    }
  }
  box(ink, 0, -17.5, 2.45, 4.25, 5.96, 3.29, 0.16);
  box(0x225776, 9, -17.5, 2.45, 4.36, 5.65, 2.91, 0.04);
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
      box(ink, 0, a, 1.65, -1.94, 1.3, 0.86, 0.14);
      for (let j = 0; j < 8; j++) {
        const h = 0.12 + 0.41 * Math.sin(4.26 * j + a) ** 2;
        box(
          h > 0.31 ? 0x2abf73 : 0xd63242,
          9,
          a + (j - 3.5) * 0.15,
          1.36 + h * 0.5,
          -1.858,
          0.094,
          h,
          0.03,
        );
      }
    }
    seats(x, 2.25, 3.86, glass);
  }
  // Private bedroom, bath and lounge.
  block(-17.5, -9.93, 3.7, 3.34, 0.98);
  box(maple, 7, -17.5, 0.39, -9.93, 3.7, 0.77, 3.34);
  box(red, 22, -17.5, 1.17, -11.43, 3.8, 2.32, 0.23);
  box(maple, 7, -17.5, 2.35, -11.43, 3.84, 0.13, 0.302);
  box(gold, 8, -17.5, 2.282, -11.291, 3.76, 0.037, 0.049);
  for (const s of [-1, 1])
    box(gold, 8, -17.5 + 1.73*s, 1.64, -11.299, 0.038, 1.26, 0.052);
  box(pearl, 0, -17.5, 0.83, -9.93, 3.71, 0.32, 3.35);
  box(red, 6, -17.5, 1, -9.28, 3.74, 0.12, 1.97);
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
        disk(pearl, 2, x + j * 1.33, 0.884, a, 0.38, 0.046, 0.38);
        stamp(collar, gold, 8, x + j * 1.33, 0.909, a, 0.3, 0.3, 0.3, rad);
        bottle(x + j * 1.33 + 0.46, 0.86, a - 0.28, j);
      }
    }
  }
  salonDetail(b);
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
    for (let j = -11; j <= 11; j++) {
      if (Math.abs(j) < 3 && s < 0) continue;
      for (let k = 0; k < 6; k++) {
        box(0x89602d, 8, j, 0.7 + k, 9.8 * s, 0.969, 0.957, 0.1);
        box(gold, 8, j, 0.7 + k, 9.7 * s, 0.34, 0.09, 0.13);
      }
    }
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
  flush(root, "Federal reserve • private branch", false);
  const stock = [];
  for (const x of [-9, 9])
    for (const z of [-5, 0, 5]) {
      for (let k = 0; k < 5; k++)
        for (let i = 0; i < 5 - k; i++)
          for (let j = 0; j < 4; j++) {
            const a = x + (i - (4 - k) / 2) * 0.61,
              h = 0.1 + k * 0.21,
              v = z + (j - 1.5) * 0.85;
            if (x < 0) box(gold, 8, a, h, v, 0.59, 0.2, 0.82);
            else {
              box(0x64874c, 0, a, h, v, 0.59, 0.2, 0.82);
              box(stone, 0, a, h, v, 0.18, 0.208, 0.83);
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

export function estate(scene, instrument, hero) {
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
  const arrivals = guests(b, room);
  const vault = treasury(vaultRoot, walls);
  const grounds = landscape(root, b, block, hero, instrument);
  function update(dt, t, p, s) {
    const d = Math.hypot(p.x - cx, p.z - cz),
      bank = s.bank || 0;
    vault.update(bank, s.underground ? dt : 0);
    root.visible = d < 310;
    arrivals(s.guests || 0, t);
    if (!root.visible) return;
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
  }
  return {
    root,
    vaultRoot,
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
  const point = (u, v) => [v, 0.63 * u - 1.09 * u * u - Math.abs(v) * 0.49, u];
  for (let i = 0; i < nLeaves; i++) {
    const a = i / nLeaves,
      b = (i + 1) / nLeaves;
    for (const s of [-1, 1]) {
      const outer = s * (0.025 + 0.134 * Math.sin(Math.PI * b) ** 0.71);
      const id = positions.length / 3;
      positions.push(
        ...point(a, 0),
        ...point(b, 0),
        ...point(a + 0.099, outer),
        ...point(b + 0.074, outer * 0.92),
      );
      for (const k of [0, 1, 2, 2, 1, 3]) indices.push(id + k);
    }
  }
  const leaf = new T.BufferGeometry();
  leaf.setIndex(indices);
  leaf.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  // Make the fronds two sided, with independent surface normals.
  const f = leaf.index.array;
  for (let i = 0; i < f.length; i += 12)
    for (let j = 0; j < 6; j += 3) {
      const k = i + j;
      [f[k + 1], f[k + 2]] = [f[k + 2], f[k + 1]];
    }
  leaf.computeVertexNormals();
  const other = leaf.clone(),
    faces = Array.from(f);
  for (let i = 0; i < f.length; i += 3)
    faces.push(
      f[i] + positions.length / 3,
      f[i + 2] + positions.length / 3,
      f[i + 1] + positions.length / 3,
    );
  leaf.setAttribute(
    "position",
    new T.Float32BufferAttribute([...positions, ...positions], 3),
  );
  const n = Array.from(other.attributes.normal.array);
  leaf.setAttribute(
    "normal",
    new T.Float32BufferAttribute([...n, ...n.map((x) => -x)], 3),
  );
  leaf.setIndex(faces);
  return leaf;
}

function landscape(root, b, block, hero, instrument) {
  const { box, rod, orb, pin, ring, disk, taper, stamp, flush } = b;
  const random = rng(4512),
    leaf = palmLeaf(12),
    silhouettes = [];
  const nut = new T.IcosahedronGeometry(1),
    bloom = new T.SphereGeometry(1, 6, 3);
  function palm(x, z, h) {
    const angle = random() * tau,
      lean = Math.cos(angle) * 0.93;
    for (let i = 0; i < 5; i++) {
      const start = lean * (i / 5) ** 1.6,
        stop = lean * ((i + 1) / 5) ** 1.6;
      rod(
        0x795034,
        7,
        [x + start, (h * i) / 5 - 0.09, z],
        [x + stop, (h * (i + 1)) / 5, z],
        0.234 - 0.013 * i,
      );
    }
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
        -0.65 + (i % 5) * 0.27,
        a,
      );
    }
    for (let j = 0; j < 3; j++)
      stamp(
        nut,
        0x775720,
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
  const gardens = group(root, "Atlantic promenade");
  // Access on every side, with a broad portico drive on the south lawn.
  box(0xedcfac, 11, 0, -0.049, 23.23, 12, 0.143, 21.37);
  box(0xe9cca3, 11, 0, -0.071, 15.16, 46, 0.17, 5.66);
  box(0xeed6b0, 11, 0, -0.055, -16, 14, 0.144, 8.1);
  for (const s of [-1, 1]) {
    box(clay, 1, s * 5.73, 0.024, 23.37, 0.36, 0.028, 20.82);
    for (const x of [3.58, 21.8]) {
      const a = s * x;
      box(stone, 4, a, 1.77, 31.4, 1.04, 3.58, 1.04);
      box(cream, 4, a, 3.43, 31.4, 1.34, 0.27, 1.34);
      orb(0xffc870, 9, a, 3.95, 31.4, 0.36, 0.45, 0.36);
      block(a, 31.4, 1.04, 1.04, 3.6);
    }
    box(cream, 4, 12.7 * s, 0.32, 31.4, 18, 0.64, 0.45);
    block(12.7 * s, 31.4, 18, 0.45, 2.36);
    for (const y of [0.87, 2.11])
      box(ink, 0, 12.7 * s, y, 31.4, 18, 0.072, 0.08);
    for (let i = 0; i < 38; i++) {
      const x = (4.11 + i * 0.46) * s;
      box(ink, 0, x, 1.55, 31.4, 0.052, 1.9, 0.06);
      box(gold, 8, x, 2.44, 31.4, 0.117, 0.117, 0.117, 0, 0, 0.784);
    }
    for (const z of [19.94, 28.24]) {
      box(green, 13, 15 * s, 0.47, z, 14.8, 1, 0.85);
      box(stone, 4, 15 * s, 0.12, z, 14.97, 0.24, 1.02);
      block(15 * s, z, 14.8, 0.86, 1);
      for (let i = 0; i < 37; i++) {
        const a = 7.95 + i * 0.39;
        stamp(
          bloom,
          [red, 0xe14044, 0xffc786, pearl][i % 4],
          0,
          s * a,
          1 + random() * 0.12,
          z + random() * 0.52 - 0.26,
          0.18,
          0.15,
          0.2,
        );
      }
    }
  }
  // Presidential limousines with brightwork and shaded glass.
  for (const s of [-1, 1]) {
    const x = 4.2 * s,
      z = 21.6;
    box(s < 0 ? pearl : ink, 3, x, 0.64, z, 1.86, 0.78, 5.59);
    box(glass, 3, x, 1.23, z, 1.71, 0.69, 3.58);
    box(ink, 3, x, 1.6, z, 1.72, 0.12, 3.6);
    for (const side of [-1, 1]) {
      for (const d of [-1, 1])
        pin(
          ink,
          0,
          x + side * 0.9,
          0.36,
          z + 1.77 * d,
          0.35,
          0.24,
          0.35,
          0,
          0,
          rad,
        );
      for (const d of [-1, 1])
        pin(
          stone,
          8,
          x + side * 1.016,
          0.36,
          z + 1.77 * d,
          0.23,
          0.04,
          0.23,
          0,
          0,
          rad,
        );
      box(stone, 8, x + 0.92 * side, 0.83, z, 0.036, 0.053, 5.5);
      box(ink, 0, x + 0.853 * side, 1.26, z, 0.08, 0.68, 0.17);
      box(stone, 9, x + 0.654 * side, 0.76, z + 2.81, 0.35, 0.16, 0.039);
      box(red, 9, x + 0.61 * side, 0.73, z - 2.81, 0.43, 0.16, 0.039);
    }
    box(gold, 8, x, 0.64, z + 2.813, 0.79, 0.39, 0.05);
    block(x, z, 1.99, 5.6, 1.7);
  }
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
  // Three-tiered fountain and jets on the west lawn.
  function fountain(finish) {
    const mat = finish === 8 ? gold : stone;
    disk(mat, finish, -27, 0.17, -0.4, 3.16, 0.4, 3.16);
    disk(aqua, 10, -27, 0.397, -0.4, 2.9, 0.09, 2.9);
    for (let i = 0; i < 3; i++) {
      const h = 0.5 + i * 0.76;
      taper(mat, finish, -27, h + 0.33, -0.4, 0.35, 0.87, 0.35);
      taper(
        mat,
        finish,
        -27,
        h + 0.72,
        -0.4,
        1.24 - 0.29 * i,
        0.25,
        1.24 - 0.29 * i,
        Math.PI,
      );
    }
  }
  fountain(4);
  const coral = flush(gardens, "Coral fountain");
  block(-27, -0.4, 5.52, 5.52, 2.6);
  fountain(8);
  const gilded = flush(gardens, "Golden fountain");
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12;
    const point = (t) => [
      -27 + Math.cos(a) * t * 2.7,
      2.9 + 1.52 * t - 4 * t * t,
      -0.4 + Math.sin(a) * t * 2.7,
    ];
    for (let k = 0; k < 7; k++)
      rod(0x91e9ff, 10, point(k / 7), point((k + 1) / 7), 0.034, true);
  }
  const jets = flush(gardens, "Fountain jets", false);
  box(stone, 2, 26.9, 0.097, 0, 7.26, 0.255, 13.68);
  box(0x47b0c7, 10, 26.9, 0.224, 0, 6.79, 0.11, 13.17);
  for (const s of [-1, 1]) {
    box(gold, 8, 26.9 + s * 3.54, 0.273, 0, 0.14, 0.1, 13.61);
    box(pearl, 2, 26.9, 0.26, 6.7 * s, 0.23, 0.053, 0.13);
  }
  const pool = flush(root, "Presidential pool", false);
  const poolFloor = {
    x: cx + 26.9,
    z: cz,
    w: 7.26,
    d: 13.68,
    top: 1.27,
    disabled: true,
  };
  // A resident helicopter at the pad and an occasional flight over the coast.
  const heli = group(root, "Executive One");
  orb(pearl, 3, 0, 0, 0, 1.14, 1.08, 2.39);
  orb(glass, 3, 0, 0.16, 1.15, 1.12, 0.88, 1.58);
  rod(pearl, 0, [0, 0, -1], [0, 0.67, -6.1], 0.29);
  rod(red, 0, [0, 0.68, -6.1], [0, 1.9, -6.7], 0.26, true);
  for (const s of [-1, 1]) {
    rod(ink, 0, [0.77 * s, -1.26, -1.94], [0.77 * s, -1.26, 1.92], 0.069);
    for (const z of [-1, 1])
      rod(ink, 0, [0.77 * s, -1.26, z], [0.55 * s, -0.61, z], 0.062);
  }
  pin(ink, 0, 0, 0.89, -0.06, 0.123, 1.2, 0.123);
  flush(heli, "Executive helicopter");
  for (const a of [0, rad]) box(ink, 0, 0, 1.41, 0, 9.75, 0.055, 0.17, 0, a);
  const rotor = flush(heli, "Rotor", false);
  rotor.matrixAutoUpdate = true;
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
    coral.visible = bank < 1e6;
    gardens.visible = d < 88;
    jets.position.y = 0.03 * Math.sin(t * 4);
    jets.updateMatrix();
    gilded.visible = bank >= 1e6;
    pool.visible = bank >= 1e7;
    poolFloor.disabled = !pool.visible;
    pad.visible = bank >= 5e7;
    const flight = bank >= 5e7 ? Math.max(0, Math.cos(t * 0.136)) ** 2 : 1;
    heli.position.set(
      -14 + (58 + 17 * Math.cos(t * 0.21)) * flight,
      1.43 + flight * (17 + Math.sin(t)),
      -20.46 + flight * (18 + 27 * Math.sin(t * 0.21)),
    );
    heli.rotation.y = 0.2 + flight * Math.sin(t * 0.21);
    rotor.rotation.y = t * 27;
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

// Six families of fictional dinner guests share one instanced mesh each.
function guests(b, room) {
  const { box, stamp, taper, flush } = b;
  const oval = new T.SphereGeometry(1, 7, 4),
    smallPin = new T.CylinderGeometry(1, 1, 1, 7);
  const orb = (...a) => stamp(oval, ...a),
    pin = (...a) => stamp(smallPin, ...a);
  const families = [];
  const body = new T.Object3D();
  const skins = [0xf4be87, 0xa8673d, 0x743b2b, 0xedb88d, 0xba7551, 0xf4cca1];
  const coats = [ink, 0x992038, glass, stone, 0x62228b, 0x39354a];
  const hair = [0xefdfd4, 0x271b13, gold, 0x553127, ink, 0x887875];
  for (let i = 0; i < 6; i++) {
    const skin = skins[i],
      suit = coats[i],
      wig = hair[i];
    const g = new T.Group();
    for (const sign of [-1, 1]) {
      pin(ink, 0, sign * 0.1, 0.32, 0, 0.084, 0.54, 0.083);
      orb(dark, 0, sign * 0.1, 0.095, 0.044, 0.103, 0.081, 0.154);
      pin(
        suit,
        0,
        sign * 0.218,
        0.768,
        0,
        0.076,
        0.395,
        0.08,
        0,
        0,
        0.21 * sign,
      );
      orb(skin, 0, sign * 0.254, 0.565, 0.018, 0.078, 0.09, 0.085);
      orb(skin, 0, sign * 0.25, 1.36, 0, 0.073, 0.084, 0.07);
      orb(ink, 3, sign * 0.116, 1.38, 0.266, 0.093, 0.062, 0.024);
      box(
        wig,
        0,
        sign * 0.114,
        1.46,
        0.248,
        0.146,
        0.032,
        0.032,
        0,
        0,
        0.19 * sign,
      );
      box(pearl, 0, sign * 0.144, 1.4, 0.291, 0.012, 0.015, 0.007);
      box(
        i % 2 ? gold : ink,
        8,
        sign * 0.1,
        0.9,
        0.16,
        0.044,
        0.25,
        0.04,
        0,
        0,
        -sign * 0.52,
      );
      pin(
        pearl,
        0,
        sign * 0.25,
        0.61,
        0.009,
        0.086,
        0.044,
        0.087,
        0,
        0,
        sign * 0.19,
      );
      if (i % 2) orb(gold, 8, sign * 0.284, 1.298, 0.042, 0.036, 0.059, 0.035);
    }
    taper(suit, 0, 0, 0.747, 0, 0.259, 0.532, 0.21);
    for (const y of [0.581, 0.685, 0.783])
      box(gold, 8, 0, y, 0.209, 0.029, 0.03, 0.037);
    box(ink, 0, 0, 1.395, 0.268, 0.11, 0.022, 0.029);
    if (i === 2 || i === 5)
      for (const s of [-1, 1])
        orb(wig, 0, s * 0.059, 1.251, 0.268, 0.073, 0.027, 0.019);
    box(pearl, 0, 0, 0.883, 0.154, 0.125, 0.256, 0.042);
    box(red, 0, 0, 0.96, 0.193, 0.14, 0.046, 0.042);
    b.orb(skin, 0, 0, 1.355, 0, 0.285, 0.315, 0.278);
    orb(wig, 0, 0, 1.57, -0.04, 0.309, 0.152, 0.29);
    orb(skin, 0, 0, 1.311, 0.273, 0.05, 0.05, 0.057);
    box(dark, 0, 0, 1.209, 0.239, 0.068, 0.013, 0.019);
    if (i % 3 === 1) orb(wig, 0, 0, 1.7, -0.15, 0.174, 0.17, 0.17);
    if (i % 3 === 2) {
      pin(ink, 0, 0, 1.641, 0, 0.393, 0.029, 0.393);
      pin(ink, 0, 0, 1.747, 0, 0.212, 0.185, 0.212);
      pin(gold, 8, 0, 1.69, 0, 0.218, 0.072, 0.218);
    }
    const model = flush(g, "Dinner guests", false);
    const count = i < 4 ? 5 : 3;
    const mesh = new T.InstancedMesh(model.geometry, model.material, count);
    for (let j = 0; j < count; j++) {
      if (i < 4)
        body.position.set(
          (i % 2 ? 1 : -1) * (i < 2 ? 3.1 : 4.79),
          0.04,
          (j - 2) * 3.48 + (i < 2 ? 0 : 0.63),
        );
      else body.position.set(8.24 + j * 1.46, 0.04, i === 4 ? -8.91 : -7.04);
      body.rotation.y =
        i < 4
          ? (i % 2 ? 1 : -1) * (i < 2 ? rad : -rad) - 0.27
          : i === 4
            ? 0
            : Math.PI;
      body.scale.setScalar(0.88 + 0.049 * ((i + j) % 4));
      body.updateMatrix();
      mesh.setMatrixAt(j, body.matrix);
    }
    mesh.visible = false;
    mesh.receiveShadow = true;
    room.add(mesh);
    families.push(mesh);
  }
  return (count, t) =>
    families.forEach((mesh, i) => {
      mesh.visible = count >= (i < 4 ? 268 : 297);
      mesh.rotation.y = 0.003 * Math.sin(t * 2.6 + i);
    });
}
