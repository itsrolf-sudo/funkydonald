// Fitted separates for the Hill and the Exchange. Cloth, trim and shirt
// pigments are per wearer. Insignia use the same atlas as the base fabrics.
import { legs, sleeves, shell, limb } from "./crowdBody.js";

const white = 0xffffff,
  gold = 0xefbe73,
  dark = 0x1b212c,
  silver = 0xb6c5cb;
const coat = [white, 3],
  seam = [0x777785, 3],
  satin = [white, 5],
  shirt = [white, 6],
  leather = [0x252932, 7];
const sides = [-1, 1],
  halfPi = Math.PI / 2;
const curve = (u) => Math.sign(u) * Math.abs(u) ** 0.82;

// Measured cross-sections, from hem to collar. The more fitted coats
// narrow at the waist. The uniform is drawn in tightly by the duty belt.
function cut(b, lod, tailored, guard, market) {
  const fine = lod === 0,
    far = lod === 2;
  const hem = guard ? 0.809 : market ? 0.798 : tailored ? 0.786 : 0.754;
  const rings = [
    [hem, tailored ? 0.196 : 0.209, 0.134, -0.002, 0.61],
    [hem + 0.027, tailored ? 0.201 : 0.211, 0.136, -0.002, 0.9],
    [0.926, tailored ? 0.184 : 0.196, 0.132, -0.003, 0.95],
    [1.002, guard ? 0.18 : tailored ? 0.154 : 0.19, 0.12, 0, 0.83],
    [1.061, tailored ? 0.15 : 0.182, 0.118, 0, 0.78],
    [1.139, tailored ? 0.17 : 0.193, 0.131, 0.003, 0.97],
    [1.237, tailored ? 0.191 : 0.207, 0.137, tailored ? 0.011 : 0.004, 1],
    [1.304, tailored ? 0.211 : 0.22, 0.132, 0.002, 0.97],
    [1.354, guard ? 0.246 : 0.231, 0.117, -0.004, 1],
    [1.421, 0.083, 0.084, -0.002, 0.87],
  ];
  const rows = fine
    ? rings
    : (far ? [0, 4, 8, 9] : [0, 4, 7, 8, 9]).map((i) => rings[i]);
  if (fine) rows.splice(9, 0, [1.374, 0.193, 0.107, -0.004, 1]);
  const n = fine ? 14 : far ? 6 : 8;
  b.part(0);
  shell(
    b,
    coat,
    n,
    rows,
    ([y, w, d, z, l], a) => {
      const side = Math.sin(a),
        front = Math.cos(a);
      // Bias wrinkles run up from the closed button towards the arms.
      // A pressed centre and gathered side seams keep the trim clear.
      const flank = side * side;
      const tension = Math.max(0, 1 - Math.abs(y - 1.096) * 5);
      const fold = fine
        ? flank *
          (0.024 * Math.sin(5 * a - y * 7) +
            tension * 0.048 * Math.cos(y * 43 - Math.abs(front) * 4))
        : 0;
      const split = !guard && y === hem ? 0.03 * front ** 12 : 0;
      return [
        w * curve(side) * (1 + fold),
        y + split - (fine ? 0.012 * tension * flank : 0),
        z + d * curve(front) * (1 + fold),
        l * (0.955 + 2.8 * fold - 0.1 * flank * tension),
      ];
    },
    fine ? 1 : 2,
  );
  // Dark undercollar and a neck under the chin.
  b.rod(
    0xd6c2b5,
    1,
    [0, 1.38, 0],
    [0, 1.544, 0],
    0.068,
    0.071,
    fine ? 7 : far ? 3 : 5,
    false,
  );
  if (!far)
    // Roll the band downward into the V. Shade under the chin more
    // deeply than at the two pressed points of the spread collar.
    shell(
      b,
      guard ? coat : [0xdbd9d7, 6],
      fine ? 8 : 6,
      [
        [1.412, 0.1, 0.69],
        [1.437, 0.079, 0.78],
      ],
      ([height, radius, value], a) => {
        const front = Math.max(0, Math.cos(a));
        return [
          radius * Math.sin(a),
          height - 0.016 * front ** 3,
          radius * Math.cos(a) - 0.002,
          value - 0.19 * front,
        ];
      },
    );
  // Follow the changing section of the torso in both directions, so
  // narrow trim and printed panels don't disappear into the fabric.
  function point(x, y, e = 0.005, back = false) {
    let j = 1;
    while (j + 1 < rows.length && y > rows[j][0]) j++;
    const lo = rows[j - 1],
      hi = rows[j],
      t = Math.max(0, Math.min(1, (y - lo[0]) / (hi[0] - lo[0])));
    const mix = (i) => lo[i] * (1 - t) + hi[i] * t;
    const c = Math.max(0, 1 - Math.abs(x / mix(1)) ** (2 / 0.82)) ** 0.41;
    return [x, y, mix(3) + (back ? -1 : 1) * (mix(2) * c + e)];
  }
  function patch(material, pts, back = false) {
    const p = pts.map(([x, y, e]) => point(x, y, e, back));
    const [a, c, d] = p;
    const clockwise =
      (c[0] - a[0]) * (d[1] - a[1]) < (d[0] - a[0]) * (c[1] - a[1]);
    if (clockwise !== back) p.reverse();
    if (p.length === 3) b.tri(...material, ...p);
    else b.quad(...material, ...p);
  }
  function band(m, x, y, X, Y, w = 0.002, e = 0.008, back = false) {
    const f = w / Math.hypot(X - x, Y - y),
      dx = (Y - y) * f,
      dy = (x - X) * f;
    patch(
      m,
      [
        [x - dx, y - dy, e],
        [x + dx, y + dy, e],
        [X + dx, Y + dy, e],
        [X - dx, Y - dy, e],
      ],
      back,
    );
  }
  function panel(tile, x, y, w, h, e = 0.025) {
    const L = x - w / 2,
      R = x + w / 2,
      B = y - h / 2,
      T = y + h / 2;
    b.quad(
      white,
      0,
      point(L, B, e),
      point(R, B, e),
      point(R, T, e),
      point(L, T, e),
      tile,
    );
  }
  return { point, patch, band, panel };
}

// Notched lapels with a folded roll, concealed placket, collar points,
// enamel pin, pocket welts and a striped silk knot or wrap scarf.
function blazer(b, lod, tailored, market, { point, patch, band, panel }) {
  const fine = lod === 0,
    low = tailored ? 1.174 : 1.076;
  const bosom = [0xebe8e4, 6];
  const lapel = [market ? 0xc5cee2 : 0xd2d6dc, 3];
  const facing = [0x969db0, 3];
  for (const s of sides) {
    const x = 0.079 * s;
    const first = fine ? 1.237 : 1.304;
    const width = (x * (first - low)) / (1.304 - low);
    const roll = x * ((1.218 - low) / (1.304 - low));
    patch(shirt, [
      [0, low, 0.01],
      [width, first, 0.01],
      [0, first, 0.01],
    ]);
    if (fine)
      patch(shirt, [
        [0, first, 0.01],
        [width, first, 0.01],
        [x, 1.304, 0.01],
        [0, 1.304, 0.01],
      ]);
    patch(bosom, [
      [0, 1.304, 0.01],
      [x, 1.304, 0.01],
      [x, 1.379, 0.015],
      [0, 1.379, 0.013],
    ]);
    if (lod === 2) continue;
    patch(
      [0xc2bdba, 6],
      [
        [0, 1.379, 0.013],
        [x, 1.379, 0.015],
        [s * 0.054, 1.418, 0.016],
        [0, 1.411, 0.012],
      ],
    );
    patch(lapel, [
      [0, low - 0.028, 0.011],
      [0.108 * s, 1.218, 0.012],
      [roll, 1.218, 0.021],
    ]);
    patch(lapel, [
      [roll, 1.218, 0.021],
      [0.108 * s, 1.218, 0.012],
      [0.161 * s, 1.321, 0.015],
      [0.079 * s, 1.302, 0.025],
    ]);
    patch(facing, [
      [0.079 * s, 1.302, 0.025],
      [0.113 * s, 1.316, 0.022],
      [0.148 * s, 1.354, 0.013],
      [0.066 * s, 1.412, 0.022],
    ]);
    patch(
      [0xfaf9f6, 6],
      [
        [0.013 * s, 1.416, 0.033],
        [0.061 * s, 1.345, 0.033],
        [0.084 * s, 1.382, 0.023],
        [0.055 * s, 1.428, 0.021],
      ],
    );
    if (!fine) continue;
    band(seam, 0, low - 0.026, 0.108 * s, 1.218, 0.002, 0.015);
    band(seam, 0.108 * s, 1.218, 0.161 * s, 1.321, 0.002, 0.015);
    // The rolled edge casts a narrow shadow on the shirt. The notch
    // separates it from the darker, bias-cut collar.
    band(facing, 0, low - 0.024, roll, 1.218, 0.005, 0.024);
    band(coat, roll, 1.218, 0.079 * s, 1.302, 0.004, 0.027);
    band(seam, 0.079 * s, 1.302, 0.157 * s, 1.321, 0.002, 0.025);
    band([0xb8b2a8, 6], 0.013 * s, 1.416, 0.061 * s, 1.345, 0.0015, 0.034);
    // Split the pocket flap to follow the curved front quarters.
    for (let j = 0; j < 2; j++) {
      const start = s * (0.052 + 0.055 * j),
        end = start + s * 0.055,
        y = 0.97 - 0.01 * j;
      patch(lapel, [
        [start, y - 0.034, 0.009],
        [end, y - 0.044, 0.009],
        [end, y - 0.01, 0.012],
        [start, y, 0.012],
      ]);
      band(seam, start, y - 0.034, end, y - 0.044, 0.002, 0.012);
    }
    // Rear shoulder yoke, darts and a pair of vented tails.
    band(seam, s * 0.17, 1.298, s * 0.11, 1.25, 0.002, 0.006, true);
    band(seam, s * 0.11, 1.25, s * 0.078, 1.061, 0.002, 0.006, true);
    band(seam, s * 0.078, 1.061, s * 0.102, 0.83, 0.002, 0.006, true);
  }
  if (lod === 2) {
    patch(satin, [
      [-0.04, 1.365, 0.026],
      [0.04, 1.365, 0.026],
      [0.016, 1.308, 0.024],
      [-0.016, 1.308, 0.024],
    ]);
    band(satin, 0, 1.319, tailored ? 0.041 : 0, low + 0.014, 0.016, 0.024);
    if (market) panel(20, -0.081, 1.128, 0.095, 0.126, 0.035);
    return;
  }
  if (tailored) {
    // An asymmetric cravat and folded hanging tails.
    patch(satin, [
      [-0.049, 1.347, 0.036],
      [0.012, 1.325, 0.034],
      [0.082, 1.396, 0.045],
      [0.019, 1.383, 0.043],
    ]);
    patch(satin, [
      [-0.06, 1.379, 0.042],
      [-0.042, 1.341, 0.041],
      [0.003, 1.339, 0.034],
      [-0.015, 1.366, 0.039],
    ]);
    patch(satin, [
      [-0.035, 1.345, 0.036],
      [-0.023, 1.233, 0.028],
      [0.009, 1.258, 0.033],
      [-0.007, 1.338, 0.037],
    ]);
    patch(
      [0xc4c1cb, 5],
      [
        [-0.025, 1.34, 0.035],
        [0.023, 1.275, 0.026],
        [0.041, 1.293, 0.031],
        [-0.002, 1.341, 0.034],
      ],
    );
    if (fine) {
      band([0xb39981, 5], -0.018, 1.339, 0.068, 1.388, 0.003, 0.045);
      band([0xbaae9f, 5], -0.022, 1.329, -0.019, 1.244, 0.003, 0.039);
      b.disc(gold, 12, -1, ...point(-0.021, 1.342, 0.049), 0.016, 0, 0, 0, 7);
      b.disc(
        0xf9ebe0,
        14,
        -1,
        ...point(-0.021, 1.342, 0.051),
        0.01,
        0,
        0,
        0,
        6,
      );
    }
  } else {
    patch(satin, [
      [-0.016, 1.358, 0.034],
      [0.016, 1.358, 0.034],
      [0.023, 1.415, 0.023],
      [-0.023, 1.415, 0.023],
    ]);
    patch(satin, [
      [-0.022, 1.304, 0.022],
      [0.022, 1.304, 0.022],
      [0.016, 1.358, 0.034],
      [-0.016, 1.358, 0.034],
    ]);
    patch(satin, [
      [-0.029, 1.237, 0.022],
      [0.029, 1.237, 0.022],
      [0.022, 1.304, 0.022],
      [-0.022, 1.304, 0.022],
    ]);
    patch(satin, [
      [0, 1.083, 0.022],
      [0.029, 1.237, 0.022],
      [-0.029, 1.237, 0.022],
    ]);
    if (fine) {
      patch(
        [0xb3a4a8, 5],
        [
          [0.003, 1.358, 0.035],
          [0.016, 1.358, 0.035],
          [0.023, 1.415, 0.024],
        ],
      );
      patch(
        [0xa38382, 5],
        [
          [-0.023, 1.415, 0.024],
          [0.023, 1.415, 0.024],
          [0, 1.421, 0.01],
        ],
      );
      band([0xd6c5c2, 5], -0.005, 1.353, 0.002, 1.273, 0.003, 0.027);
      band([gold, 8], -0.031, 1.222, 0.031, 1.225, 0.004, 0.029);
      band([0x983f23, 8], -0.031, 1.217, 0.031, 1.22, 0.001, 0.029);
    }
  }
  if (!market) panel(3, 0.109, 1.291, 0.048, 0.03, 0.026);
  if (fine) {
    const vent = market ? 0.83 : tailored ? 0.816 : 0.785;
    band(seam, 0.005, low, -0.002, 0.923, 0.003, 0.01);
    band(seam, -0.002, 0.923, -0.008, vent, 0.003, 0.008);
    for (const y of [1.037, 0.962])
      b.disc(
        tailored ? gold : silver,
        8,
        -1,
        ...point(0.004, y, 0.014),
        0.009,
        0,
        0,
        0,
        6,
      );
    if (!market) {
      band([gold, 8], 0.083, 1.291, 0.135, 1.291, 0.017, 0.023);
      patch(
        [0xc1c9d3, 6],
        [
          [-0.144, 1.235, 0.017],
          [-0.143, 1.257, 0.019],
          [-0.09, 1.232, 0.02],
        ],
      );
      patch(shirt, [
        [-0.153, 1.237, 0.013],
        [-0.118, 1.26, 0.021],
        [-0.079, 1.246, 0.024],
        [-0.093, 1.23, 0.022],
      ]);
      band(seam, -0.163, 1.232, -0.081, 1.22, 0.006, 0.025);
    }
  }
}

// A trading floor jacket has braid along the pocket seam, a credentials
// clip and a coloured ribbon crossing the lapels.
function floorCoat(b, lod, broker, { band, panel }) {
  const x = broker ? 0.061 : -0.061,
    y = 1.109;
  const web = [0x142c51, 0];
  for (const s of sides) {
    const a = 0.091 * s,
      c = 0.078 * s;
    band(web, a, 1.389, c, 1.282, 0.009, lod === 0 ? 0.031 : 0.039);
    band(web, c, 1.282, x, 1.174, 0.009, lod === 0 ? 0.035 : 0.04);
    if (lod === 0) {
      band([0x5bafd3, 0], a, 1.389, c, 1.282, 0.002, 0.033);
      band([0x5bafd3, 0], c, 1.282, x, 1.174, 0.002, 0.037);
      band(shirt, 0.048 * s, 0.975, 0.151 * s, 0.954, 0.003, 0.013);
      // Woven tape marks the floor jackets across the back yoke.
      band(shirt, 0.167 * s, 1.269, 0.039 * s, 1.246, 0.004, 0.014, true);
      band(shirt, 0.039 * s, 1.246, 0, 1.244, 0.004, 0.014, true);
      band(shirt, 0.149 * s, 1.35, 0.196 * s, 1.329, 0.005, 0.017);
      band([0x77ccea, 0], 0.149 * s, 1.337, 0.196 * s, 1.316, 0.003, 0.017);
    }
  }
  panel(20, x, y, 0.093, 0.116, 0.038);
  if (lod === 0) {
    band(web, x, y - 0.064, x, y + 0.063, 0.052, 0.034);
    band([silver, 8], x, 1.161, x, 1.184, 0.016, 0.042);
    band(web, x - 0.009, 1.177, x + 0.009, 1.177, 0.002, 0.044);
    // Two pens seated in the welt opposite the credential.
    const k = broker ? -1 : 1;
    for (let i = 0; i < 2; i++)
      band(
        [i ? gold : silver, 8],
        k * (0.121 + i * 0.016),
        1.209,
        k * (0.116 + i * 0.016),
        1.27,
        0.005,
        0.022,
      );
    band(seam, 0.085 * k, 1.221, 0.17 * k, 1.231, 0.007, 0.026);
    if (!broker) {
      // Curve the laminated sleeve pass around the upper arm.
      b.part(5);
      const edge = (u, v) => [
        -0.31 + 0.012 * v + 0.008 * Math.abs(2 * u - 1),
        1.181 + 0.079 * v,
        -0.006 + 0.063 * (u - 0.5),
        u,
        v,
      ];
      for (const u of [0, 0.5])
        b.quad(
          white,
          0,
          edge(u, 0),
          edge(u + 0.5, 0),
          edge(u + 0.5, 1),
          edge(u, 1),
          20,
        );
    }
  }
}

// Uniform breast pockets, polished badge, epaulets and a compact radio
// on a gathered leather belt. Gold piping only survives at close range.
function officer(b, lod, { point, band, panel, patch }) {
  const fine = lod === 0;
  const under = [0x151e30, 0],
    flap = [0xd5d7dd, 3];
  for (const s of sides) {
    patch(shirt, [
      [0, 1.252, 0.022],
      [s * 0.044, 1.395, 0.025],
      [0, 1.395, 0.026],
    ]);
    if (lod === 2) continue;
    patch(flap, [
      [0.019 * s, 1.397, 0.049],
      [0.074 * s, 1.303, 0.029],
      [0.086 * s, 1.368, 0.034],
      [0.065 * s, 1.423, 0.034],
    ]);
    if (fine) {
      patch(flap, [
        [s * 0.061, 1.108, 0.009],
        [s * 0.161, 1.12, 0.009],
        [s * 0.161, 1.224, 0.011],
        [s * 0.061, 1.219, 0.011],
      ]);
      patch(seam, [
        [s * 0.061, 1.196, 0.015],
        [s * 0.161, 1.2, 0.015],
        [s * 0.16, 1.228, 0.015],
        [s * 0.062, 1.224, 0.015],
      ]);
      b.disc(
        gold,
        8,
        -1,
        ...point(s * 0.112, 1.204, 0.019),
        0.006,
        0,
        s * 0.33,
        0,
        6,
      );
      b.box(
        0x141e2a,
        0,
        s * 0.149,
        1.396,
        -0.013,
        0.097,
        0.014,
        0.084,
        0,
        0,
        -s * 0.36,
      );
      b.box(
        gold,
        8,
        s * 0.113,
        1.416,
        -0.012,
        0.012,
        0.006,
        0.063,
        0,
        0,
        -s * 0.36,
      );
      // Double rank braid and the pleat in each buttoned pocket.
      for (const x of [0.157, 0.176]) {
        const edge = (dx, z, drop = 0) => [
          s * x + dx,
          1.405 - (x + dx * s - 0.149) * 0.376 - drop,
          z,
        ];
        b.quad(
          gold,
          8,
          edge(-0.005, 0.03),
          edge(0.005, 0.03),
          edge(0.005, -0.051),
          edge(-0.005, -0.051),
        );
        b.quad(
          gold,
          8,
          edge(-0.005, 0.03, 0.014),
          edge(0.005, 0.03, 0.014),
          edge(0.005, 0.03),
          edge(-0.005, 0.03),
        );
      }
      band([silver, 8], s * 0.053, 1.348, s * 0.073, 1.359, 0.003, 0.044);
      band([silver, 8], s * 0.058, 1.339, s * 0.078, 1.35, 0.003, 0.044);
      band(seam, s * 0.103, 1.111, s * 0.103, 1.194, 0.0025, 0.013);
      band(coat, s * 0.115, 1.112, s * 0.115, 1.194, 0.009, 0.014);
      patch(seam, [
        [s * 0.061, 1.197, 0.016],
        [s * 0.111, 1.18, 0.019],
        [s * 0.161, 1.201, 0.016],
      ]);
      b.disc(silver, 8, -1, s * 0.165, 0.991, 0.131, 0.007, 0, s * 0.67, 0, 6);
      band(under, s * 0.095, 0.953, s * 0.12, 0.819, 0.002, 0.006, true);
      band(under, s * 0.169, 1.33, 0, 1.299, 0.002, 0.006, true);
    }
  }
  if (lod === 2) return;
  panel(22, 0.111, 1.272, 0.061, 0.077, 0.015);
  band([gold, 8], -0.148, 1.252, -0.072, 1.248, 0.009, 0.015);
  limb(
    b,
    leather,
    fine ? 16 : 8,
    [0, 0.938, -0.002],
    [0, 1.003, 0],
    [
      [0, 0.211, 0.147, 0.75],
      [1, 0.196, 0.134, 0.98],
    ],
  );
  if (fine) {
    patch(under, [
      [-0.029, 1.407, 0.047],
      [0.029, 1.407, 0.047],
      [0.015, 1.345, 0.04],
      [-0.015, 1.345, 0.04],
    ]);
    patch(under, [
      [-0.015, 1.345, 0.04],
      [0.015, 1.345, 0.04],
      [0, 1.256, 0.026],
    ]);
    band(under, 0, 1.248, 0, 1.008, 0.007, 0.009);
    for (let j = 0; j < 3; j++)
      b.disc(
        silver,
        8,
        -1,
        ...point(0, 1.222 - 0.075 * j, 0.014),
        0.006,
        0,
        0,
        0,
        6,
      );
    b.box(silver, 8, 0, 0.971, 0.141, 0.08, 0.047, 0.016);
    b.panel(dark, 7, -1, 0, 0.971, 0.151, 0.059, 0.03);
    b.panel(silver, 8, -1, 0.018, 0.971, 0.152, 0.028, 0.006);
    // Leather utility pockets facing outward, radio with speaker slots.
    for (const s of sides) {
      b.box(
        0x20242e,
        7,
        0.144 * s,
        0.951,
        0.105,
        0.084,
        0.123,
        0.049,
        0,
        s * 0.67,
      );
      b.box(dark, 7, 0.156 * s, 0.991, 0.119, 0.085, 0.043, 0.026, 0, s * 0.67);
      b.box(
        0x181a25,
        7,
        0.097 * s,
        0.968,
        -0.128,
        0.083,
        0.108,
        0.041,
        0,
        -s * 0.367,
      );
    }
    b.box(0x222935, 0, -0.091, 1.243, 0.156, 0.062, 0.078, 0.03, 0, -0.25);
    for (let i = 0; i < 4; i++)
      b.panel(
        0x070e11,
        0,
        -1,
        -0.095,
        1.23 + i * 0.01,
        0.173,
        0.046,
        0.004,
        0,
        -0.25,
      );
    b.panel(0x69c8a2, 14, -1, -0.081, 1.271, 0.177, 0.013, 0.005, 0, -0.25);
    band([silver, 8], -0.159, 1.299, -0.128, 1.296, 0.007, 0.017);
    band([gold, 8], -0.158, 1.284, -0.128, 1.281, 0.006, 0.017);
    b.rod(
      dark,
      0,
      [-0.103, 1.28, 0.155],
      [-0.116, 1.343, 0.146],
      0.005,
      0.004,
      5,
    );
  }
  // Arm patches follow the shoulder bones as the officer reaches up.
  for (const s of sides) {
    b.part(s < 0 ? 5 : 6);
    const edge = (u, v) => [
      s * ((fine ? 0.308 : 0.311) - 0.01 * v - 0.006 * Math.abs(2 * u - 1)),
      1.194 + 0.082 * v,
      -0.006 - 0.068 * s * (u - 0.5),
      u,
      v,
    ];
    for (const u of [0, 0.5])
      b.quad(
        white,
        0,
        edge(u, 0),
        edge(u + 0.5, 0),
        edge(u + 0.5, 1),
        edge(u, 1),
        21,
      );
  }
  if (fine) {
    b.part(7);
    b.rod(
      dark,
      0,
      [0.131, 1.607, 0.007],
      [0.162, 1.609, 0.007],
      0.021,
      0.014,
      8,
      false,
    );
    b.disc(silver, 8, -1, 0.163, 1.609, 0.007, 0.01, 0, halfPi, 0, 7);
    let last = [0.152, 1.612, -0.001];
    for (const v of [
      [0.151, 1.587, -0.026],
      [0.131, 1.534, -0.024],
      [0.108, 1.493, -0.038],
      [0.069, 1.407, -0.044],
    ]) {
      b.rod(0x635a51, 13, last, v, 0.004, 0.004, 4, false);
      last = v;
    }
  }
}

function headset(b, lod) {
  // The boom, ear pads and sprung headband participate in the head morph.
  b.part(7);
  const fine = lod === 0;
  for (const s of sides) {
    b.rod(
      dark,
      7,
      [0.128 * s, 1.607, -0.003],
      [0.166 * s, 1.607, -0.003],
      0.046,
      0.038,
      fine ? 8 : 5,
      false,
    );
    b.disc(
      0x323942,
      8,
      -1,
      0.166 * s,
      1.607,
      -0.003,
      0.038,
      0,
      s * halfPi,
      0,
      fine ? 8 : 5,
    );
    if (!fine) continue;
    b.disc(
      0x242833,
      0,
      -1,
      0.167 * s,
      1.607,
      -0.003,
      0.031,
      0,
      s * halfPi,
      0,
      9,
    );
    b.disc(silver, 8, -1, 0.168 * s, 1.607, -0.003, 0.014, 0, s * halfPi, 0, 7);
    let last = [0.156 * s, 1.634, -0.006];
    for (let i = 1; i <= 6; i++) {
      const t = (i * halfPi) / 6,
        next = [
          0.156 * s * Math.cos(t),
          1.637 + 0.169 * Math.sin(t),
          -0.006 - 0.012 * Math.sin(t),
        ];
      b.rod(dark, 7, last, next, 0.01, 0.01, 4, false);
      last = next;
    }
  }
  let last = [0.158, 1.593, 0.005];
  if (!fine) {
    b.rod(silver, 8, last, [0.112, 1.55, 0.119], 0.005, 0.005, 3, false);
    b.rod(
      dark,
      0,
      [0.112, 1.55, 0.119],
      [0.043, 1.537, 0.161],
      0.005,
      0.013,
      3,
      false,
    );
    return;
  }
  for (const next of [
    [0.135, 1.56, 0.07],
    [0.094, 1.55, 0.135],
    [0.064, 1.54, 0.153],
  ]) {
    b.rod(silver, 8, last, next, 0.004, 0.004, 4, false);
    last = next;
  }
  b.rod(dark, 0, [0.073, 1.544, 0.148], [0.043, 1.537, 0.161], 0.011, 0.013, 7);
}

// Shape the existing skinned pattern before it is packed. Only the
// freshly cut, tinted cloth and hand meshes pass through stamp. Shared
// button and shoe primitives keep their cached geometry. No pose-time work.
function fitLimbs(b, tailored, guard, fine) {
  let joint = 0;
  return {
    ...b,
    part(id) {
      joint = id;
      b.part(id);
    },
    stamp(geometry, hex, kind, ...transform) {
      const { position, color } = geometry.attributes;
      if (color && (kind === 3 || (fine && (kind === 4 || kind === 1)))) {
        for (let i = 0; i < position.count; i++) {
          const x = position.getX(i),
            y = position.getY(i),
            z = position.getZ(i);
          let shade = 1;
          if (kind === 3) {
            const upper = joint === 5 || joint === 6;
            const side = Math.sign(x);
            const axis = upper ? 0.261 - (y - 1.08) * 0.211 : 0.262;
            const radius = Math.abs(x) - axis;
            const axisZ = (1.08 - y) * (upper ? 0.056 : 0.304) - 0.015;
            const depth = z - axisZ;
            const elbow = Math.max(0, 1 - Math.abs(y - 1.056) * 9);
            // Offset the two creases crossing the inside of the elbow.
            const ripple = fine
              ? Math.sin(84 * (y + 0.46 * radius) + side) * elbow
              : 0;
            const roll = Math.max(0, Math.min(1, (y - 1.284) / 0.062));
            const taper = tailored && y > 0.92 ? 0.949 : 1;
            // The coarser arm has a single ring across the bend. Let the
            // lower sleeve cover its join without a pointed elbow.
            const tuck = fine
              ? upper
                ? 0
                : Math.min(0.12, Math.max(0, (y - 1.035) * 4))
              : (upper ? 0.105 : -0.07) * elbow;
            const fullness = taper + 0.047 * ripple - tuck;
            position.setXYZ(
              i,
              side * (axis + radius * fullness),
              y + 0.006 * ripple + roll * (0.012 - 0.215 * radius),
              axisZ + depth * fullness,
            );
            shade =
              0.97 + 0.21 * ripple + 0.06 * roll + Math.min(0, radius * 3);
          } else if (kind === 4) {
            // Pressed centre creases and a slight break over the shoe.
            const axis = 0.115 - (y - 0.094) * 0.013;
            const dx = Math.abs(x) - axis;
            const crease = Math.max(0, 1 - Math.abs(dx) * 21);
            const fold =
              Math.sin(y * 63 + dx * 23) *
              Math.max(0, 1 - Math.abs(y - 0.475) * 8);
            position.setZ(
              i,
              z + Math.sign(z) * (crease * 0.005 + 0.004 * fold),
            );
            shade =
              0.886 + crease * 0.11 + 0.139 * fold + Math.min(0, dx * 2.4);
          } else {
            // Warm occlusion beneath the cuff and between curled fingers.
            // Leave the contact points on the keys and earpiece exact.
            const cuff = Math.max(0, Math.min(1, (y - 0.774) * 24));
            const palm = Math.max(0, (0.259 - Math.abs(x)) * 4.8);
            shade = 1 - 0.25 * cuff - palm;
          }
          const l = color.getX(i) * shade;
          color.setXYZ(
            i,
            l,
            kind === 1 ? l * 0.95 : l,
            kind === 1 ? l * 0.915 : l,
          );
        }
        if (kind !== 1) geometry.computeVertexNormals();
      }
      b.stamp(geometry, hex, kind, ...transform);
    },
    disc(hex, kind, tile, x, y, z, r, rx, ry, rz, n) {
      // Gilt or steel cuff studs catch the key light as the wrists turn.
      if (joint === 11 || joint === 12)
        b.disc(
          guard || tailored ? gold : silver,
          kind,
          -1,
          Math.sign(x) * 0.314,
          y,
          z,
          r,
          rx,
          ry,
          rz,
          5,
        );
      else b.disc(hex, kind, tile, x, y, z, r, rx, ry, rz, n);
    },
  };
}

export function civicBody(b, role, lod) {
  const market = role === "trader" || role === "broker",
    tailored = role === "broker" || role === "member",
    guard = role === "security";
  const fit = lod === 2 ? b : fitLimbs(b, tailored, guard, lod === 0);
  legs(fit, lod, -1);
  sleeves(fit, lod, false, false, -1, true);
  const pattern = cut(b, lod, tailored, guard, market);
  if (guard) officer(b, lod, pattern);
  else {
    blazer(b, lod, tailored, market, pattern);
    if (market && lod !== 2) {
      floorCoat(b, lod, tailored, pattern);
      if (!tailored) headset(b, lod);
    }
  }
  b.part(0);
}
