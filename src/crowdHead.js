// Original adult portraits. Points are in millimetres relative to the line of
// the eyes. The head, lashes, lips and brows follow the same articulation at
// every distance. Colours here are local occlusion and pigment multipliers.
import { chant, protestStyle } from "./protestHead.js";
import * as T from "three";

const white = 0xffffff,
  tau = Math.PI * 2,
  { sin, cos, abs, pow } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = T.MathUtils.smoothstep;
const bell = (x, w) => Math.exp((-x * x) / (w * w));
const mm = 0.001,
  eyeLine = 1.622;

// Eye-line height, half breadth, forward extent, rear extent. The pointed
// chin leads into a broad masseter, cheekbones, orbits and a rounded temple.
const profile = [
  [-162, 14, 102, 69],
  [-156, 43, 124, 24],
  [-140, 70, 134, -24],
  [-118, 91, 129, -61],
  [-99, 103, 133, -84],
  [-86, 108, 134, -93],
  [-69, 114, 132, -109],
  [-51, 120, 130, -122],
  [-32, 127, 129, -132],
  [-16, 130, 126, -137],
  [0, 130, 124, -141],
  [17, 129, 128, -143],
  [30, 128, 133, -142],
  [48, 128, 134, -140],
  [82, 124, 127, -126],
  [111, 108, 108, -105],
  [138, 79, 77, -72],
  [154, 46, 41, -43],
  [163, 10, 7, -13],
];
function cross(y, i) {
  let a = profile[0];
  for (let j = 1; j < profile.length; j++) {
    const z = profile[j];
    if (y <= z[0]) return lerp(a[i], z[i], (y - a[0]) / (z[0] - a[0]));
    a = z;
  }
  return a[i];
}

export function head(b, role, lod, variant = 0, portrait = null) {
  const protest = role === "protest";
  const near = lod === 0,
    far = lod === 2,
    agent = role === "agent",
    official = role === "official",
    gown = role === "gown",
    press = role === "press",
    soft = gown || press || (protest && (variant === 0 || variant === 3));
  // A small indexed patch. Wrap cylindrical surfaces across the seam before
  // computing normals. Tint varies smoothly along the hair, cheeks and lids.
  function surface(kind, hex, nu, nv, fn, wrap = false, reverse = false, pole = false) {
    const g = new T.BufferGeometry(),
      p = [],
      col = [],
      idx = [];
    const width = wrap ? nu : nu + 1;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i < (j === nv && pole ? 1 : width); i++) {
        const [x, y, z, w = 1, r = w, h = r] = fn(i / nu, j / nv, i, j);
        p.push(x, y, z);
        col.push(w, r, h);
        if (j < nv && i < nu) {
          const a = j * width + i,
            q = j * width + ((i + 1) % width);
          if (pole && j === nv - 1) idx.push(a, ...(reverse ? [nv * width, q] : [q, nv * width]));
          else if (reverse) idx.push(a, a + width, q, q, a + width, q + width);
          else idx.push(a, q, a + width, q, q + width, a + width);
        }
      }
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (portrait && near && !wrap && kind === 1) portrait.blendSkin(g, face);
    b.stamp(g, hex, kind, 0, eyeLine, 0, mm, mm, mm);
  }
  function round(kind, c, x, y, z, w, h, d, n = 6, k = 3, rx = 0, ry = 0, rz = 0) {
    b.stamp(
      new T.SphereGeometry(1, n, k),
      c,
      kind,
      x * mm,
      eyeLine + y * mm,
      z * mm,
      w * mm,
      h * mm,
      d * mm,
      rx,
      ry,
      rz,
    );
  }
  function strand(kind, hex, points, sides = 4) {
    // A tapered, swept lock or wire, with shared normals at bends.
    const rows = points.map(([x, y, z, r, t = r], i) => {
      const tangent = new T.Vector3()
        .fromArray(points[Math.min(points.length - 1, i + 1)])
        .sub(new T.Vector3().fromArray(points[Math.max(0, i - 1)]))
        .normalize();
      const across = new T.Vector3().crossVectors(tangent, new T.Vector3(0, 0, 1)).normalize();
      const up = tangent.clone().cross(across);
      return [x, y, z, r, t, across, up];
    });
    surface(
      kind,
      hex,
      sides,
      rows.length - 1,
      (u, v, i, j) => {
        const [x, y, z, r, t, a, h] = rows[j],
          p = r * cos(tau * u),
          q = t * sin(tau * u);
        return [x + p * a.x + q * h.x, y + p * a.y + q * h.y, z + p * a.z + q * h.z, 0.84 + 0.15 * sin(tau * u)];
      },
      true,
    );
  }
  const jaw = portrait ? portrait.jaw : protest
    ? [-0.105, -0.03, 0.095, -0.05, 0.037][variant]
    : agent
      ? 0.065
      : soft
        ? -0.094
        : official
          ? 0.042
          : 0;
  const width = (y) => {
    const w = cross(y, 1) * (1 + bell(y + 102, 57) * jaw);
    if (!portrait || !near) return w;
    return w - (gown ? 7 : soft ? 3.5 : 1.5) * bell(y + 117, 36)
      + (soft ? -3.2 : 3) * bell(y + 142, 13);
  };
  const eyeX = portrait ? portrait.eyeX : protest ? [49, 47, 51, 52, 48][variant] : soft ? 49 : 50;
  function face(x, y) {
    const z = cross(y, 2),
      xx = abs(x),
      side = Math.min(1, xx / width(y));
    // Squared-off cheek and brow planes, an inset orbital cavity and a
    // shallow bridge. The nose tip has its own curved patch further below.
    return (
      z * Math.sqrt(1 - Math.pow(side, 2.44)) +
      8 * bell(xx - 73, 32) * bell(y + 31, 24) -
      10 * bell(xx - eyeX, 30) * bell(y, 17) +
      6 * bell(xx - 47, 37) * bell(y - 30, 15) +
      10 * bell(xx, 17) * bell(y + 14, 37) -
      3 * bell(xx - 39, 12) * bell(y + 80, 22) +
      (portrait && near ? portrait.contour(xx, y) : 0)
    );
  }
  const heights = portrait ? portrait.rows : near
    ? profile.slice(0, 16).map((p) => p[0])
    : far
      ? [-159, -103, -5, 111]
      : protest
        ? [-161, -116, -48, 0, 34, 111]
        : [-161, -135, -96, -48, 0, 34, 111];
  const n = portrait ? portrait.sides : protest ? (near ? 20 : far ? 6 : 10) : near ? 23 : far ? 7 : 12;
  const fringe = (t) =>
    (portrait ? portrait.hairline : protest ? [84, 81, 99, 89, 116][variant] : official ? 104 : agent ? 88 : 83) -
    18 * sin(t) ** 2 -
    21 * (1 - cos(t)) -
    100 * smooth(1 - cos(t), 0.51, 1.42) +
    (portrait && near ? portrait.parting(t) : (agent ? 3 : 11) * sin(3 * t)) -
    (soft ? 7 : 15) * bell(cos(t) - 0.16, 0.16) -
    (!agent && !official ? 10 : 0) * bell(Math.min(t, tau - t), 0.39);
  const angle = (u) => u * tau - (near ? 0.22 : far ? 0.06 : 0.14) * sin(u * tau);
  const skull = (u, h) => {
    const t = angle(u),
      a = cos(t),
      base = fringe(t);
    // Concentrate samples on the face and end each radial meridian at
    // the hairline. Both meshes share this boundary at every distance.
    const bend = Math.min(base - 32, 48);
    const y = h <= bend ? h : lerp(bend, base, (h - bend) / (111 - bend)),
      x = width(y) * sin(t);
    const front = cross(y, 2),
      back = cross(y, 3),
      roundZ = lerp(back, front, 0.5 + 0.5 * a);
    return [x, y, lerp(roundZ, a >= 0 ? face(x, y) : back * -a, smooth(y, -144, -90))];
  };
  b.part(7);
  surface(
    1,
    white,
    n,
    heights.length - 1,
    (u, v, i, j) => {
      const [x, y, z] = skull(u, heights[j]);
      const blush = bell(abs(x) - 77, 34) * bell(y + 35, 29);
      const orbit = bell(abs(x) - eyeX, 29) * bell(y, 21);
      const stubble = soft ? 0 : smooth(-58 - y, 0, 65) * smooth(z, 0, 90);
      const ao =
        (portrait ? portrait.tint(x, y, z) : 1) *
        (0.74 + 0.26 * smooth(y, -160, -129)) *
        (1 - 0.41 * orbit - 0.22 * bell(y + 95, 9) * bell(x, 40) - 0.14 * bell(y + 57, 12) * bell(x, 20)) *
        (1 - 0.21 * stubble);
      if (portrait && near) {
        const flush = blush + 0.29 * orbit + 0.18 * bell(y + 145, 23);
        const warmth = bell(abs(x) - 50, 30) * bell(y + 21, 10);
        return [x, y, z, ao, ao * (1 - 0.28 * flush), ao * (1 - 0.19 * flush + 0.09 * warmth)];
      }
      return [x, y, z, ao * 0.994, ao * (1 - 0.23 * blush), ao * (1 - 0.14 * blush)];
    },
    true,
  );
  // Under-chin closure, behind the high shirt collar.
  surface(1, 0xb68271, n, 1, (u, v) => (v ? [0, heights[0] - 1, 84] : skull(u, heights[0])), true, true, true);

  // Bridge, nasal tip and alae. Blend both edges back into the cheek.
  const nose = near
    ? portrait ? portrait.nasalProfile : [
        [-58, 13, 126, 0],
        [-52, 23, 150, 7],
        [-46, 29, 160, 11],
        [-38, 26, 166, 6],
        [-30, 21, 162, 2],
        [-12, 16, 152, 0],
        [14, 14, 140, 0],
        [31, 16, 129, 0],
      ]
    : far
      ? [
          [-58, 25, 133, 0],
          [-40, 26, 164, 0],
          [20, 12, 131, 0],
        ]
      : [
          [-56, 16, 133, 0],
          [-42, 27, 164, 0],
          [-13, 16, 152, 0],
          [27, 16, 130, 0],
        ];
  surface(1, white, near ? (portrait ? 8 : 10) : far ? 2 : 4, nose.length - 1, (u, v, i, j) => {
    const [y, w, d, a] = nose[j],
      q = 2 * u - 1,
      x = q * w * (portrait ? portrait.nose : protest ? [0.82, 0.96, 1.03, 1.04, 1.01][variant] : soft ? 0.87 : 1),
      k = abs(q);
    if (portrait && near) {
      const fold = bell(k - 0.49, 0.16) * bell(y + 47, 7);
      const depth = lerp(face(x, y) - 2, d - (soft ? 3 : 0), (1 - k * k) ** 2)
        + a * bell(k - 0.71, 0.21);
      const socket = bell(abs(x) - eyeX, 29) * bell(y, 21);
      const light = (0.41 + 0.58 * smooth(y, -54, -36) - 0.31 * fold) *
        (1 - 0.41 * socket) * portrait.tint(x, y, depth);
      const tip = bell(y + 37, 13) * (1 - k * k);
      return [x, y + 6 * k * k * bell(y + 53, 10) + (soft ? 2 : -1) * tip,
        depth - 2 * fold + tip * (official ? 5 : soft ? -1 : 1),
        light, light * (0.96 - 0.09 * tip), light * (0.94 - 0.05 * tip)];
    }
    const z = lerp(face(x, y) - 5, d - (soft ? 4 : 0), 1 - Math.pow(k, 1.5)) + a * bell(k - 0.72, 0.26);
    const light = 0.58 + 0.4 * smooth(y, -54, -38);
    return [x, y + 5 * k * k * bell(y + 55, 12), z, light, light * 0.936, light * 0.93];
  });
  if (near)
    for (const s of [-1, 1])
      round(
        17,
        portrait ? 0x502a22 : 0x6f3d34,
        s * (portrait ? 14.5 * portrait.nose : soft ? 11 : 13),
        -49.2,
        portrait ? (soft ? 145.8 : 148.1) : soft ? 147 : 149.5,
        portrait ? 6.6 : 5.8,
        portrait ? 2.8 : 2.3,
        3,
        5,
        2,
        -0.55,
        -s * 0.36,
        s * 0.32,
      );

  if (protest) chant({ b, variant, near, far, surface, face });
  else {
    // Curved lips with a cupid's bow, lower vermilion and shadowed corners.
    const smile = portrait ? portrait.smile : agent ? 1 : official ? -2 : gown ? 8 : press ? 6 : 4;
    const lipPoint = (u) => {
      const k = u * 2 - 1,
        x = k * (portrait ? (official ? 39 : soft ? 44 : 42) : gown ? 40 : 42),
        arc = smile * k * k + (portrait ? k * (soft ? 1.7 : -1.2) - 1.4 * bell(abs(k) - 0.42, 0.28) : 0);
      const y = -88 + arc + 1.3 * bell(k, 0.19);
      return [x, y, face(x, y) + 1.85 + 3.5 * (1 - k * k), Math.max(0.025, 1 - k * k), k];
    };
    const lipN = near ? 10 : far ? 2 : 4;
    surface(15, 0x773e37, lipN, 1, (u, v) => {
      const [x, y, z, f] = lipPoint(u);
      // Keep a dark oral cavity behind the longer opening in animated speech.
      if (portrait && near) return [x, y + f * (-11 + v * 13), z - .9 - f * 2.1 * (1 - v)];
      return [x, y + f * (-5 + v * 7), z - 0.6];
    });
    if (!far) {
      surface(15, gown ? 0xbb474d : press ? 0xd57874 : 0xdc9281, lipN, near ? 2 : 1, (u, v) => {
        const [x, y, z, f, k] = lipPoint(u);
        return [
          x,
          y + f * (0.65 + v * (5.6 + 2.2 * bell(abs(k) - 0.26, 0.17))),
          z + 1.1 + f * (1.6 * sin(Math.PI * v) - v * 4),
          portrait && near ? 0.58 + 0.31 * v + 0.11 * f : 0.84 + 0.15 * v,
        ];
      });
      b.part(9);
      surface(15, gown ? 0xe26169 : press ? 0xf78c83 : 0xf5ad99, lipN, near ? 2 : 1, (u, v) => {
        const [x, y, z, f] = lipPoint(u);
        return [
          x,
          y - f * (1.2 + (1 - v) * (soft ? 8 : 6.5)),
          z + 0.36 + f * (2.15 * sin(Math.PI * v) - 4.2 * (1 - v)),
          portrait && near ? 0.53 + 0.21 * v + 0.33 * sin(Math.PI * v) : 0.63 + 0.37 * v,
        ];
      });
      b.part(7);
    }
  }
  for (const s of [-1, 1]) {
    if (!far) {
      if (near && portrait) portrait.ear(surface, s);
      else {
        round(
          1,
          0xffddce,
          s * 128,
          -18,
          -2,
          19,
          36,
          16,
          near ? 7 : protest || portrait ? 4 : 5,
          near ? 4 : 2,
          0.13,
          0.18 * s,
          -s * 0.28,
        );
        if (near) {
          round(1, 0xd69282, s * 133, -15, 8, 11, 21, 8, 5, 3, 0.19, s * 0.58, -s * 0.26);
          round(1, 0xffe7d5, s * 130, -23, 13, 7, 9, 6, 5, 2);
        }
      }
      if (near && (gown || (press && !portrait))) {
        round(12, 0xf8ce7d, s * (portrait ? 128 : 137), -45, portrait ? 11 : 9, 6, 6, 5, 5, 2);
        round(14, 0xfff4dc, s * (portrait ? 128 : 137), -53, portrait ? 11 : 9, 6, 8, 6, 5, 3);
      }
    }
    b.part(10);
    // The expression remains legible on the middle and far heads.
    surface(
      2,
      0xba9d8b,
      near ? 7 : far ? 1 : 3,
      1,
      (u, v) => {
        const x = s * lerp(16, 92, u),
          y =
            lerp(soft ? 23 : 18, 19, u) +
            9.3 * sin(u * Math.PI) +
            v * (2 + (soft ? 6.5 : 9.5) * sin((u * 0.7 + 0.29) * Math.PI)) +
            (portrait ? (u - 0.5) * portrait.brow + s * 1.5 : protest ? (u - 0.5) * [16, 15, 11, 13, 8][variant] + s * 1.5 : agent ? 7 : 0);
        if (near && portrait) {
          const lift = (soft ? 3.6 : 2) * sin(u * tau - 0.5) * (s > 0 ? -1 : -0.5);
          return [x, y + lift, face(x, y + lift) + 4.3, 0.46 + 0.25 * v + 0.26 * u];
        }
        return [x, y, face(x, y) + 4.3, 0.69 + 0.27 * v];
      },
      false,
      s < 0,
    );
    b.part(7);
    if (agent) {
      // Rounded wire-frame shades, opaque polarized lenses, temples.
      const lens = (kind, hex, w, h, z) =>
        surface(
          kind,
          hex,
          near ? 14 : 7,
          near ? 2 : 1,
          (u, v) => {
            const a = tau * u,
              r = 1 - 0.96 * v,
              du = cos(a),
              dv = sin(a),
              sgn = Math.sign;
            const x = s * (54 + r * w * sgn(du) * pow(abs(du), 0.71)),
              y = -2 + r * h * sgn(dv) * pow(abs(dv), 0.72) + 4 * r * du;
            const q = abs(x) / 107;
            return [x, y, z - 30 * q * q + v * 4];
          },
          true,
          s < 0,
          true,
        );
      if (near) lens(8, 0x333032, 47, 31, 153);
      if (!far) lens(9, 0x15232e, 44, 28, 156);
      else surface(9, 0x15232e, 1, 1, (u, v) => [s * (7 + 97 * u), -30 + 56 * v, 163 - u * 29], false, s < 0);
      if (near) {
        strand(8, 0x251f1e, [
          [s * 91, 13, 131, 5],
          [s * 112, 14, 113, 5],
          [s * 132, 14, 33, 4],
          [s * 132, 5, -18, 3],
        ]);
        round(8, 0xb4a395, s * 97, 11, 134, 3, 2, 2, 5, 2);
      }
      continue;
    }
    const w = portrait ? portrait.eyeWidth : soft ? 29 : 27;
    const curve = (u, v) => {
      const k = u * 2 - 1,
        x = s * (eyeX + k * w),
        f = 1 - 0.96 * k * k;
      const y = portrait ? k * portrait.tilt + f * lerp(-10, portrait.lid, v) : k * 2.2 + f * lerp(-10, soft ? 15 : 13, v);
      return [x, y, face(x, y) + (near ? 3.2 : 4.8) + f * (5.8 + 5.9 * sin(v * Math.PI))];
    };
    b.part(8);
    if (near && portrait) {
      portrait.eye(surface, face, s, soft);
      continue;
    }
    if (far) {
      if(portrait){
        surface(11,0xf2e3d6,2,1,(u,v)=>{
          const [x,y,z]=curve(u,v);
          return [x,y,z+4];
        },false,s<0);
        surface(11,0x36221b,2,1,(u,v)=>[
          s*(eyeX-12+24*u), (v-.5)*(u===.5?24:13), 144-u*7
        ],false,s<0);
      }else surface(11, 0x2b1917, 1, 1, (u, v) => [s * (37 + 25 * u), -9 + 22 * v, 139 - u * 9], false, s < 0);
      continue;
    }
    surface(
      11,
      0xfff3eb,
      near ? 8 : 3,
      near ? 4 : 2,
      (u, v) => {
        const [x, y, z] = curve(u, v);
        return [x, y, z, 0.69 + 0.31 * sin(v * 2.85)];
      },
      false,
      s < 0,
    );
    const disk = (kind, tint, r, z, offX = 0, offY = 0) => {
      surface(
        kind,
        tint,
        near ? 10 : protest || portrait ? 5 : 6,
        1,
        (u, v) => {
          const a = tau * u,
            q = (1 - v) * r,
            xx = q * cos(a) + offX,
            yy = q * sin(a) + offY;
          return [s * eyeX + xx, 2 + yy, z - 0.21 * s * xx + v * 0.89, 0.84 + 0.15 * v];
        },
        true,
        false,
        true,
      );
    };
    disk(16, white, soft ? 11.4 : 10.3, near ? 130 : 133);
    disk(18, 0x191314, near ? 6.1 : 8.3, near ? 132 : 135);
    if (near) {
      // Raised upper lids and a narrow lid crease, matching the eye arc.
      surface(
        1,
        0xe2a092,
        8,
        2,
        (u, v) => {
          const [x, y, z] = curve(u, 1);
          return [x, y + 1 + v * 8, z + 3.6 - 7 * v * v, 0.85 + 0.12 * v];
        },
        false,
        s < 0,
      );

      disk(19, white, 2.32, 134, 2.6, 3);
      surface(
        0,
        0x34201d,
        8,
        1,
        (u, v) => {
          const [x, y, z] = curve(u, 1);
          return [x, y - 1.55 + (soft ? 4.94 : 3.9) * v, z + 4.18];
        },
        false,
        s < 0,
      );
    }
  }
  b.part(7);
  if (agent) {
    if (!far) b.box(0x372d2a, 8, 0, eyeLine + 0.011, 0.152, 0.032, 0.006, 0.005);
    if (near) {
      round(0, 0x302523, 144, -15, 7, 6, 12, 7);
      const coil = [];
      for (let i = 0; i <= 21; i++) {
        const t = i / 21,
          a = t * tau * 5;
        coil.push([144 - 75 * t * t + 3.6 * cos(a), -17 - 113 * t, 6 - 42 * t + 3.5 * sin(a), 1.7]);
      }
      strand(0, 0xc5b6a5, coil, 3);
    }
  }

  // Scalp fitted to the cranial rings. The front hairline falls toward the
  // sideburns. A swept part runs over the crown and down the occipital ridge.
  const mass = portrait ? portrait.mass : protest ? [42, 22, 13, 21, 14][variant] : agent ? 8 : official ? 11 : press ? 21 : 17;
  const line = near ? [0, 0.055, 0.17, 0.36, 0.6, 0.79, 0.93, 1] : far ? [0, 0.34, 1] : [0, 0.17, 0.52, 0.79, 1];
  function cap(u, v) {
    const t = angle(u);
    if (v === 0) return skull(u, 111);
    if (v === 1) return [agent ? 1 : 11, 163 + mass * 0.9, -16, 0.82];
    const base = fringe(t),
      a = t + (agent ? 0.04 : official ? -0.08 : portrait && near ? 0.31 : 0.48) * sin(Math.PI * v),
      q = Math.min(1, v * 1.54);
    const top = sin((v * Math.PI) / 2),
      y = lerp(base, 162, top);
    const ripple = (near ? (portrait ? 1.45 : 2.2) : 0) * sin(9 * t + 0.5) * (1 - v);
    const extent = (mass + ripple) * smooth(v, 0, 0.12) + 4 * (1 - v);
    const r = width(y) + extent * (1 - top * 0.82);
    const x = sin(a) * r + (agent ? 1 : 11) * top;
    const z = cos(a) >= 0 ? face(sin(a) * width(y), y) : cross(y, 3) * -cos(a);
    const c = 0.74 + 0.16 * sin(t * 9) + 0.086 * cos(t * 11) - 0.21 * (1 - q);
    return [
      x,
      y + mass * 0.9 * top + smooth(v, 0, 0.22) * (1 - v) * mass * 0.43,
      z + extent * (1 - top * 0.82) * cos(a) - 14 * top,
      c,
    ];
  }
  if (portrait) {
    portrait.style({ b, near, surface, round, strand, face, cap, skull, n });
    return;
  }
  if (protest) {
    protestStyle({ b, variant, near, far, surface, round, strand, face, line, cap, n });
    return;
  }
  surface(2, white, n, line.length - 1, (u, v, i, j) => cap(u, line[j]), true, false, true);
  if (press && !far) {
    // The bob ends in a rolled, uneven hem behind the ears.
    surface(2, white, near ? 11 : 5, near ? 6 : 4, (u, v) => {
      const a = (0.5 - u) * 2.36,
        k = cos(a);
      const y = lerp(-115, 90, v) + (1 - v) * (14 * cos(3 * a) + 7 * sin(11 * a));
      const curl = sin(Math.PI * v);
      const x = sin(a) * (105 + 29 * curl + 9 * v);
      return [x, y, -24 - k * (63 + 68 * curl + 18 * v + 3 * sin(14 * a)), 0.54 + 0.21 * v + 0.1 * cos(13 * a)];
    });
  }
  if (gown && !far) {
    round(2, white, 5, 46, -137, 75, 77, 56, near ? 9 : 5, near ? 5 : 3);
    if (near) round(12, 0xf2c876, 0, 32, -150, 77, 13, 24, 8, 2, 0.1, 0, -0.31);
  }
  if (near) {
    if (!agent && !official) {
      // A broad folded wave over the part, with tips seamlessly buried.
      const wave = (u, v) => {
        const a = lerp(-0.94, 1.02, u),
          f = sin(u * Math.PI),
          d = sin(v * Math.PI);
        const arc = sin((u - 0.44) * Math.PI);
        const y = 77 + v * (24 + f * 19) + arc * (gown ? 25 : 18) + (press ? -19 : 7) * f + 7 * sin(1.6 * Math.PI * u);
        const z = lerp(136, 111, v) + f * (11 + 13 * d + 3 * sin(4 * v * Math.PI + u));
        return [127 * sin(a), y, z * cos(a) - 14 * (1 - f), 0.65 + 0.17 * d + 0.11 * cos(5 * Math.PI * v + u)];
      };
      surface(2, white, 11, 6, wave);
      // Roll the forelock back into the forehead along its lower edge.
      surface(2, white, 11, 2, (u, v) => {
        const [x, y, z] = wave(u, 0);
        return [x, y - 4 * sin(Math.PI * v) + 3 * v, lerp(face(x, y) - 8, z, v), 0.37 + 0.28 * v];
      });
    }
    if (press || gown)
      for (const s of [-1, 1]) {
        if (press)
          strand(
            2,
            white,
            [
              [s * 101, 101, -22, 8],
              [s * 123, 57, -57, 25],
              [s * 123, 3, -78, 24],
              [s * 111, -55, -81, 23],
              [s * 102, -97, -69, 15],
              [s * 113, -127, -57, 2],
            ],
            6,
          );
        strand(
          2,
          white,
          [
            [s * 100, 98, 61, 9],
            [s * 123, 62, 46, 15],
            [s * 127, 25, 41, 11],
            [s * 123, -13, 45, 5],
            [s * 117, -41, 55, 0.8],
          ],
          5,
        );
      }
    if (official)
      for (const s of [-1, 1]) {
        strand(
          2,
          0xd2ccc2,
          [
            [s * 1, -72, 138, 3],
            [s * 13, -77, 136, 7],
            [s * 29, -80, 132, 9],
            [s * 45, -92, 125, 1],
          ],
          6,
        );
      }
  }
}
