import { streetJacket } from "./protestBody.js";
import * as T from "three";

// Pattern pieces in metres. Y is up, the wearer faces +Z. Light neutral
// cloth and skin take the wearer's palette after the baked fold shading.
const white = 0xffffff,
  ink = 0x111620,
  steel = 0x8995a7,
  gilt = 0xf1bd68;
const suit = [white, 3],
  shirt = [white, 6],
  trim = [white, 5],
  pants = [white, 4],
  skin = [white, 1],
  leather = [0x251e20, 7],
  sole = [0x15151a, 13];
const tau = 2 * Math.PI,
  up = new T.Vector3(0, 1, 0);
const power = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);

// Stitched elliptical sections, ordered from hem to collar. Darken the
// valleys of creases and the underside of cuffs, preserve smooth normals.
function shell(b, mat, n, rows, point, caps = 0) {
  const p = [],
    indices = [],
    tints = [];
  for (let j = 0; j < rows.length; j++) {
    for (let i = 0; i < n; i++) {
      const [x, y, z, l = 1] = point(rows[j], (i * tau) / n);
      p.push(x, y, z);
      tints.push(l, l, l);
      const a = j * n + i,
        next = j * n + ((i + 1) % n);
      if (j) indices.push(a - n, next - n, a, a, next - n, next);
    }
  }
  for (const top of [0, 1]) {
    if (!(caps & (1 << top))) continue;
    const a = top ? (rows.length - 1) * n : 0;
    for (let i = 1; i < n - 1; i++) indices.push(a, a + i + 1 - top, a + i + top);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  b.stamp(g, ...mat, 0, 0, 0);
}

function limb(b, mat, n, lower, upper, rows, caps = 0) {
  const start = new T.Vector3(...lower);
  const delta = new T.Vector3(...upper).sub(start);
  const q = new T.Quaternion().setFromUnitVectors(up, delta.clone().normalize());
  const p = new T.Vector3();
  shell(
    b,
    mat,
    n,
    rows,
    ([t, rx, rz = rx, lum = 1], a) => {
      p.set(rx * Math.sin(a), 0, rz * Math.cos(a))
        .applyQuaternion(q)
        .add(start)
        .addScaledVector(delta, t);
      return [p.x, p.y, p.z, lum];
    },
    caps,
  );
}

// A notched lapel lies on a curved jacket. Follow the rolled front edge
// of the cloth instead of placing a flat chestplate over the shoulders.
function jacket(b, role, lod, street) {
  const fine = lod === 0,
    far = lod === 2,
    gown = role === "gown",
    press = role === "press",
    blackTie = role === "suit";
  const shape = gown
    ? [
        [0.785, 0.195, 0.128, -0.007, 0.71],
        [0.842, 0.188, 0.123, -0.009, 0.85],
        [0.948, 0.156, 0.108, -0.007, 0.89],
        [1.046, 0.135, 0.101, -0.002, 0.81],
        [1.087, 0.141, 0.106, 0, 0.95],
        [1.159, 0.159, 0.118, 0.009, 0.8],
        [1.239, 0.175, 0.143, 0.014],
        [1.293, 0.174, 0.129, 0.005],
        [1.351, 0.219, 0.107, -0.004],
        [1.412, 0.085, 0.079, 0, 0.85],
      ]
    : [
        [0.763, 0.214, 0.141, -0.004, 0.71],
        [0.794, 0.217, 0.141, -0.005, 0.85],
        [0.905, 0.202, 0.127, -0.004, 0.93],
        [1.002, 0.182, 0.117, -0.001, 0.86],
        [1.059, 0.18, 0.117, 0, 0.79],
        [1.162, 0.195, 0.13, 0.002, 0.91],
        [1.265, 0.211, 0.137, 0.004],
        [1.339, 0.222, 0.132, 0],
        [1.383, 0.196, 0.105, -0.006],
        [1.419, 0.089, 0.088, -0.005, 0.87],
      ];
  if (street >= 0) {
    // A soft hem gathered just under the waist, fuller through the ribcage.
    const loose = street === 1 || street === 4;
    shape[0] = [street === 4 ? 0.78 : 0.804, 0.193, 0.125, 0, 0.63];
    shape[1] = [street === 4 ? 0.82 : 0.841, 0.194, 0.126, 0, 0.91];
    shape[2] = [0.874, 0.208, 0.138, -0.003, 0.97];
    shape[3] = [0.946, 0.2, 0.129, -0.005, 0.83];
    shape[4] = [1.031, loose ? 0.202 : 0.187, loose ? 0.136 : 0.124, 0, 0.95];
    shape[5] = [1.143, 0.203, 0.133, 0.002, 0.92];
  }
  const chosen = far ? [0, 7, 9] : fine ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [0, 4, 7, 8, 9];
  const rows = chosen.map((i) => shape[i]),
    p = gown ? 0.985 : 0.802;
  b.part(0);
  shell(
    b,
    suit,
    fine ? 16 : far ? 6 : 8,
    gown ? rows.slice(0, -1) : rows,
    ([y, w, d, z, lum = 1], a) => {
      const fold = gown ? 1 : 1 + 0.013 * Math.sin(a * 6 + y * 1.32) * Math.cos(y * 12);
      return [power(Math.sin(a), p) * w, y, z + power(Math.cos(a), p) * d * fold, lum];
    },
    gown ? 0 : fine ? 3 : 2,
  );
  function front(x, y, e = 0.005) {
    let i = 1;
    while (i + 1 < rows.length && y > rows[i][0]) i++;
    const a = rows[i - 1],
      c = rows[i],
      t = T.MathUtils.clamp((y - a[0]) / (c[0] - a[0]), 0, 1);
    const mix = (j) => a[j] * (1 - t) + c[j] * t;
    return [x, y, mix(3) + mix(2) * Math.max(0.002, 1 - Math.abs(x / mix(1)) ** (2 / p)) ** (p * 0.5) + e];
  }
  const patch = (mat, points) => {
    const q = points.map(([x, y, z]) => front(x, y, z));
    for (let i = 2; i < q.length; i++) {
      const a = q[0],
        c = q[i - 1],
        d = q[i];
      const cw = (c[0] - a[0]) * (d[1] - a[1]) < (d[0] - a[0]) * (c[1] - a[1]);
      b.tri(...mat, a, cw ? d : c, cw ? c : d);
    }
  };
  const line = (mat, x, y, X, Y, w, e) =>
    patch(mat, [
      [x - w, y, e],
      [x + w, y, e],
      [X + w, Y, e],
      [X - w, Y, e],
    ]);
  // A separate throat rises behind the collar and moves with the chest.
  if (!far)
    limb(
      b,
      skin,
      fine ? 9 : 5,
      [0, 1.364, 0],
      [0, 1.545, -0.002],
      fine
        ? [
            [0, 0.096, 0.087, 0.67],
            [0.52, 0.068, 0.068, 0.71],
            [1, 0.075, 0.071, 0.54],
          ]
        : [
            [0, 0.082, 0.076, 0.73],
            [1, 0.072, 0.065, 0.62],
          ],
    );
  else b.rod(...skin, [0, 1.344, 0], [0, 1.539, 0], 0.087, 0.072, 4, false);
  const panel = (x, y, w, h, tile, e = 0.014, kind = 0) => {
    const f = (u, v) => front(x + u * w * 0.5, y + v * h * 0.5, e);
    b.quad(white, kind, f(-1, -1), f(1, -1), f(1, 1), f(-1, 1), tile);
  };
  if (street >= 0) {
    streetJacket(b, street, lod, { front, patch, line, limb, shell });
    return;
  }
  if (gown) {
    // Boat neck with a satin border and individual pearls.
    const segmentCount = fine ? 16 : far ? 6 : 8;
    const neckline = [shape[8], shape[9], [1.473, 0.07, 0.074, 0, 0.83]];
    if (far) neckline[0] = shape[7];
    shell(b, skin, segmentCount, neckline, ([y, w, d, z, l = 1], a) => [w * Math.sin(a), y, z + d * Math.cos(a), l]);
    if (far) return;
    shell(
      b,
      [0xd2d8e6, 3],
      segmentCount,
      [
        [1.337, 0.216, 0.113],
        [1.355, 0.221, 0.109],
      ],
      ([y, w, d], a) => [w * Math.sin(a), y, -0.004 + d * Math.cos(a)],
    );
    for (const s of [-1, 1]) {
      line([gilt, 12], 0, 1.259, s * 0.077, 1.304, 0.0026, 0.018);
      line([gilt, 12], s * 0.077, 1.304, s * 0.103, 1.386, 0.0026, 0.018);
      if (fine) {
        for (let k = 0; k <= 7; k++) {
          const x = s * (0.006 + 0.011 * k),
            y = 1.261 + 0.044 * Math.abs(x / 0.084) ** 1.15;
          b.disc(0xfef2d0, 14, -1, ...front(x, y, 0.019), 0.0055, 0, 0, 0, 6);
        }
        for (let j = 0; j < 2; j++) {
          const y = 1.108 + j * 0.032;
          patch(
            [0xcdcdd9, 3],
            [
              [0, y],
              [s * 0.076, y + 0.021],
              [s * 0.143, y + 0.1],
              [s * 0.081, y + 0.036],
            ],
          );
        }
      }
    }
    if (!far) b.disc(gilt, 12, -1, ...front(0, 1.257, 0.015), 0.012, 0, 0, 0, 8);
    if (fine)
      limb(
        b,
        [0xb4bac6, 3],
        14,
        [0, 1.016, 0],
        [0, 1.063, 0],
        [
          [0, 0.144, 0.106],
          [1, 0.144, 0.106],
        ],
      );
    return;
  }
  for (const s of [-1, 1]) {
    const lapel = [blackTie ? 0xaaaaae : 0xe4e6eb, 3];
    patch(shirt, [
      [0, 1.09, 0.009],
      [s * 0.069, 1.29, 0.009],
      [0, 1.29, 0.009],
    ]);
    patch(shirt, [
      [0, 1.29, 0.009],
      [s * 0.069, 1.29, 0.009],
      [s * 0.079, 1.34, 0.009],
      [0, 1.34, 0.009],
    ]);
    patch(shirt, [
      [0, 1.34, 0.009],
      [s * 0.079, 1.34, 0.009],
      [s * 0.083, 1.382, 0.009],
      [0, 1.382, 0.009],
    ]);
    patch(shirt, [
      [0, 1.382, 0.012],
      [s * 0.083, 1.382, 0.011],
      [s * 0.067, 1.419, 0.014],
      [0, 1.419, 0.014],
    ]);
    if (far) continue;
    patch(lapel, [
      [0, 1.061, 0.011],
      [s * 0.083, 1.202, 0.01],
      [s * 0.038, 1.202, 0.014],
    ]);
    patch(lapel, [
      [s * 0.038, 1.202, 0.014],
      [s * 0.083, 1.202, 0.01],
      [s * 0.155, 1.318, 0.01],
      [s * 0.071, 1.313, 0.016],
    ]);
    patch(lapel, [
      [s * 0.071, 1.313, 0.016],
      [s * 0.119, 1.321, 0.014],
      [s * 0.139, 1.347, 0.01],
      [s * 0.067, 1.411, 0.008],
    ]);
    patch(
      [0xbcc8da, 6],
      [
        [s * 0.017, 1.383, 0.022],
        [s * 0.063, 1.307, 0.028],
        [s * 0.082, 1.375, 0.018],
        [s * 0.051, 1.416, 0.02],
      ],
    );
    patch(shirt, [
      [s * 0.018, 1.388, 0.026],
      [s * 0.061, 1.321, 0.028],
      [s * 0.08, 1.379, 0.022],
      [s * 0.05, 1.417, 0.02],
    ]);
    if (fine) {
      line([0x7e828b, 3], 0, 1.061, s * 0.083, 1.202, 0.002, 0.012);
      line([0x7e828b, 3], s * 0.083, 1.202, s * 0.152, 1.317, 0.002, 0.012);
      line([0xc8cad1, 3], s * 0.038, 1.202, s * 0.071, 1.313, 0.0025, 0.017);
      for (let i = 0; i < 2; i++) {
        const x = s * (0.051 + 0.052 * i),
          xx = s * (0.103 + 0.052 * i);
        const y = 0.955 - i * 0.009;
        patch(
          [0xabafb4, 3],
          [
            [x, y - 0.034],
            [xx, y - 0.043],
            [xx, y - 0.009],
            [x, y],
          ],
        );
      }
      line([0x797e8d, 3], 0.005, 1.028, s * 0.011, 0.841, 0.002, 0.004);
    }
  }
  if (far) return;
  if (fine)
    limb(
      b,
      shirt,
      10,
      [0, 1.381, -0.005],
      [0, 1.446, -0.009],
      [
        [0, 0.095, 0.109, 0.76],
        [1, 0.079, 0.082, 0.94],
      ],
    );
  if (blackTie) {
    for (const s of [-1, 1])
      patch(trim, [
        [0, 1.356, 0.026],
        [s * 0.067, 1.393, 0.03],
        [s * 0.069, 1.333, 0.033],
      ]);
    b.box(...trim, 0, 1.36, 0.153, 0.038, 0.036, 0.037);
  } else {
    patch(trim, [
      [-0.016, 1.337, 0.025],
      [0.016, 1.337, 0.025],
      [0.031, 1.378, 0.023],
      [-0.031, 1.378, 0.023],
    ]);
    patch(trim, [
      [-0.024, 1.197, 0.014],
      [0.024, 1.197, 0.014],
      [0.016, 1.337, 0.019],
      [-0.016, 1.337, 0.019],
    ]);
    patch(trim, [
      [0, 1.104, 0.017],
      [0.024, 1.197, 0.014],
      [-0.024, 1.197, 0.014],
    ]);
    if (fine) b.box(steel, 8, 0, 1.229, 0.165, 0.055, 0.007, 0.006);
  }
  if (fine) {
    for (let j = 0; j < 2; j++) b.disc(0xb6b9c4, 8, 5, ...front(0.002, 1.053 - 0.078 * j, 0.01), 0.012, 0, 0, 0, 8);
    if (!press) {
      patch(shirt, [
        [0.086, 1.229, 0.014],
        [0.159, 1.231, 0.014],
        [0.138, 1.252, 0.013],
        [0.106, 1.246, 0.01],
      ]);
      patch(
        [0xc9cdda, 3],
        [
          [0.079, 1.214, 0.014],
          [0.162, 1.22, 0.014],
          [0.162, 1.233, 0.017],
          [0.079, 1.227, 0.017],
        ],
      );
    }
  }
  if (role === "agent") panel(-0.116, 1.219, 0.05, 0.062, 2, 0.02);
  if (role === "official") panel(-0.108, 1.286, 0.042, 0.028, 3, 0.024);
  if (press) {
    for (const s of [-1, 1]) {
      line(trim, 0.087 * s, 1.388, 0.08 * s, 1.272, 0.007, 0.03);
      line(trim, 0.08 * s, 1.272, -0.016 + 0.052 * s, 1.146, 0.007, 0.028);
      line(trim, -0.016 + 0.052 * s, 1.146, -0.021, 1.092, 0.007, 0.021);
    }
    panel(-0.021, 1.035, 0.083, 0.12, 0, 0.024);
  }
}

function footwear(b, s, lod, street = -1) {
  const trainers = street === 1 || street === 3;
  const upper = street < 0 ? leather : trainers ? [0xd8d8d5, 13] : [street === 4 ? 0x50312a : 0x81502d, 7];
  const fine = lod === 0,
    far = lod === 2;
  // Rounded derby shoe and a separate welt, the heel resting on the floor.
  const ring = ([y, w, d, z, lum], a) => {
    const x = w * power(Math.sin(a), 0.78) * (1 + 0.11 * Math.cos(a));
    const f = z + d * power(Math.cos(a), 0.84);
    return [x + s * (0.115 + f * 0.098), y, f, lum];
  };
  shell(
    b,
    upper,
    fine ? 10 : far ? 3 : 6,
    fine
      ? [
          [0.022, 0.068, 0.143, 0.049, 0.64],
          [0.052, 0.069, 0.143, 0.049, 0.86],
          [0.077, 0.066, 0.134, 0.046, 1],
          [0.104, 0.06, 0.097, 0.019, 0.92],
          [0.135, 0.058, 0.077, 0.002, 0.76],
        ]
      : [
          [0, 0.07, 0.152, 0.054, 0.63],
          [0.097, 0.064, 0.119, 0.039, 1],
        ],
    ring,
    fine ? 0 : 2,
  );
  if (!fine) return;
  shell(
    b,
    trainers ? [0xf6eed9, 13] : sole,
    10,
    [
      [0, 0.072, 0.148, 0.048, 0.52],
      [0.027, 0.072, 0.148, 0.048, 0.93],
    ],
    ring,
    1,
  );
  if (trainers) {
    for (const side of [-1, 1]) {
      const p = (z, y) => [s * (0.115 + 0.098 * z) + side * (0.072 + 0.029 * z), y, z];
      const a = p(-0.037, 0.053),
        d = p(0.045, 0.054),
        e = p(0.112, 0.076),
        f = p(0.014, 0.066);
      if (side > 0) b.quad(...trim, a, d, e, f);
      else b.quad(...trim, f, e, d, a);
    }
  } else if (street >= 0) {
    limb(
      b,
      [0x352222, 7],
      8,
      [s * 0.115, 0.071, 0.006],
      [s * 0.115, 0.137, 0.002],
      [
        [0, 0.069, 0.084, 0.68],
        [0.67, 0.082, 0.09],
        [1, 0.081, 0.088, 0.77],
      ],
      2,
    );
  }
  for (let j = 0; j < 3; j++) {
    const y = 0.104 + 0.008 * j,
      z = 0.116 - 0.012 * j;
    b.quad(
      street < 0 ? 0x514133 : trainers ? 0x49464a : 0xd9b784,
      7,
      [s * 0.123 - 0.033, y, z],
      [s * 0.123 + 0.033, y, z],
      [s * 0.123 + 0.033, y + 0.004, z - 0.004],
      [s * 0.123 - 0.033, y + 0.004, z - 0.004],
    );
  }
}
function legs(b, lod, street) {
  const fine = lod === 0,
    far = lod === 2;
  for (const s of [-1, 1]) {
    const hip = [s * 0.105, 0.846, 0],
      knee = [s * 0.11, 0.45, 0.015],
      ankle = [s * 0.115, 0.094, 0];
    b.part(s < 0 ? 1 : 2);
    limb(
      b,
      pants,
      fine ? 8 : far ? 3 : 5,
      knee,
      hip,
      fine
        ? [
            [-0.132, 0.052, 0.071, 0.83],
            [0.027, 0.08, 0.084, 0.99],
            [0.172, 0.082, 0.083, 0.78],
            [0.39, 0.087, 0.093, 1],
            [0.701, 0.093, 0.101, 0.88],
            [0.894, 0.084, 0.08, 0.65],
            [1.001, 0.076, 0.073, 0.55],
          ]
        : [
            [-0.105, 0.077, 0.087, 0.9],
            [1.03, 0.084, 0.081, 0.72],
          ],
      fine ? 1 : 0,
    );
    b.part(s < 0 ? 3 : 4);
    limb(
      b,
      pants,
      fine ? 8 : far ? 3 : 5,
      ankle,
      knee,
      fine
        ? [
            [-0.079, 0.074, 0.087, 0.58],
            [-0.012, 0.076, 0.082, 0.91],
            [0.088, 0.067, 0.077, 0.71],
            [0.167, 0.071, 0.079, 0.97],
            [0.406, 0.066, 0.071, 0.87],
            [0.774, 0.078, 0.086, 1],
            [0.887, 0.074, 0.075, 0.73],
            [1.09, 0.072, 0.08, 0.94],
          ]
        : far
          ? [
              [0, 0.076, 0.069, 0.69],
              [1.076, 0.078, 0.077, 0.92],
            ]
          : [
              [0, 0.072, 0.086, 0.68],
              [0.771, 0.079, 0.084, 0.94],
              [1.087, 0.074, 0.08, 0.91],
            ],
      fine ? 3 : 0,
    );
    if (street >= 0 && fine) {
      limb(
        b,
        [0xc9c7be, 4],
        8,
        ankle,
        knee,
        [
          [0.087, 0.072, 0.082, 0.68],
          [0.11, 0.077, 0.085, 1],
          [0.169, 0.073, 0.081, 0.87],
        ],
        0,
      );
    }
    footwear(b, s, lod, street);
  }
}
function skirt(b, lod) {
  const fine = lod === 0,
    far = lod === 2;
  const hem = [
    [far ? 0 : 0.057, 0.294, 0.255, -0.047, 0.66],
    [0.101, 0.292, 0.256, -0.047, 0.94],
    [0.167, 0.274, 0.249, -0.046, 0.91],
    [0.411, 0.227, 0.191, -0.029, 1],
    [0.647, 0.2, 0.148, -0.02, 0.95],
    [0.793, 0.203, 0.143, -0.01, 0.88],
    [0.895, 0.196, 0.128, -0.005, 0.95],
    [1.043, 0.139, 0.108, -0.001, 0.81],
  ];
  // Fluting fades out towards the waist to form shallow, irregular darts.
  b.part(0);
  shell(
    b,
    suit,
    fine ? 28 : far ? 7 : 12,
    fine ? hem : (far ? [0, 7] : [0, 4, 6, 7]).map((i) => hem[i]),
    ([y, w, d, z, l], a) => {
      const e = Math.cos(a * 11 + y * 0.28) * 0.73 + Math.cos(a * 6 + 0.8) * 0.27;
      const f = 1 + (1 - y) * e * 0.13;
      const shade = fine ? l * (0.916 + (1 - y) * 0.19 * e) : l;
      return [w * f * Math.sin(a), y + (far ? 0 : 0.008) * (1 - y) * e, z + d * f * Math.cos(a), Math.min(1, shade)];
    },
    0,
  );
  if (!far)
    for (const s of [-1, 1]) {
      b.part(s < 0 ? 3 : 4);
      footwear(b, s, lod === 0 ? 1 : 2);
    }
}

function hands(b, s, press, fine) {
  const x = s * (press ? 0.116 : 0.262);
  const lower = press ? [s * 0.094, 1.263, 0.372] : [x, 0.715, 0.095];
  const upper = press ? [s * 0.146, 1.199, 0.294] : [x, 0.837, 0.055];
  if (!fine) {
    limb(
      b,
      skin,
      5,
      press ? lower : [x, 0.681, 0.095],
      upper,
      [
        [0, 0.031, 0.043, 0.81],
        [1, 0.035, 0.044, 1],
      ],
      1,
    );
    return;
  }
  limb(
    b,
    skin,
    6,
    lower,
    upper,
    [
      [-0.05, 0.028, 0.041, 0.88],
      [0.28, 0.031, 0.055, 1],
      [0.69, 0.038, 0.047, 0.96],
      [1.14, 0.031, 0.041, 0.72],
    ],
    1,
  );
  for (let i = 0; i < 4; i++) {
    const reach = [0.066, 0.075, 0.071, 0.058][i];
    const z = 0.12 - i * 0.019,
      y = 1.278 - 0.019 * i;
    const start = press ? [s * 0.118, y, 0.369] : [x, 0.749, z - 0.005];
    const tip = press ? [s * (0.122 - reach * 0.73), y - 0.007, 0.4] : [x - 0.013 * s, 0.739 - reach, z + 0.018];
    limb(
      b,
      skin,
      5,
      tip,
      start,
      [
        [0, 0.007, 0.008, 0.73],
        [0.34, 0.012, 0.011, 1],
        [1, 0.012, 0.012, 0.82],
      ],
      1,
    );
  }
  if (press)
    limb(
      b,
      skin,
      5,
      [s * 0.067, 1.28, 0.298],
      [s * 0.133, 1.247, 0.317],
      [
        [0, 0.012, 0.012, 0.89],
        [1, 0.021, 0.021, 1],
      ],
      1,
    );
  else
    limb(
      b,
      skin,
      5,
      [s * 0.232, 0.744, 0.141],
      [x, 0.796, 0.087],
      [
        [0, 0.013, 0.013, 0.84],
        [0.44, 0.018, 0.017, 1],
        [1, 0.02, 0.018, 0.84],
      ],
      1,
    );
}
function sleeves(b, lod, press, gown, street, setIn = false) {
  const fine = lod === 0,
    far = lod === 2;
  for (const s of [-1, 1]) {
    const picket = street >= 0 && s === 1;
    const upper = street === 3 ? shirt : suit;
    const shoulder = picket ? [0.21, 1.35, 0] : [s * 0.204, 1.35, 0],
      elbow = picket ? [0.303, 1.089, 0.108] : press ? [s * 0.27, 1.08, 0.142] : [s * 0.261, 1.08, -0.015];
    const wrist = picket ? [0.346, 1.214, 0.302] : press ? [s * 0.142, 1.206, 0.299] : [s * 0.262, 0.823, 0.063];
    // Scye, elbow and cuff overlap at both bends to conceal the joints.
    b.part(s < 0 ? 5 : 6);
    limb(
      b,
      upper,
      fine ? 9 : far ? 3 : 5,
      elbow,
      shoulder,
      fine
        ? [
            [-0.146, 0.039, 0.051, 0.72],
            [0.031, 0.066, 0.07, 0.84],
            [0.17, 0.061, 0.071, 1],
            [0.58, 0.073, 0.085, 0.94],
            [0.859, 0.077, 0.091, 1],
            setIn ? [0.968, 0.065, 0.08, 1] : [1.042, 0.062, 0.073, 0.95],
            setIn ? [1.026, 0.042, 0.052, 1] : [1.113, 0.023, 0.034, 0.94],
          ]
        : far
          ? [
              [-0.11, 0.059, 0.076],
              ...(setIn ? [[.76,.081,.085],[1.008, 0.042, 0.048]] : [[1.034, 0.076, 0.084]]),
            ]
          : [
              [-0.111, 0.063, 0.073, 0.79],
              [0.812, 0.08, 0.092],
              setIn ? [1.021, 0.053, 0.062] : [1.066, 0.061, 0.058],
            ],
      3,
    );
    b.part(s < 0 ? 11 : 12);
    limb(
      b,
      gown || street === 2 ? skin : upper,
      fine ? 8 : far ? 3 : 5,
      wrist,
      elbow,
      fine
        ? [
            [0.024, 0.051, 0.056, 0.79],
            [0.072, 0.052, 0.057, 1],
            [0.206, 0.049, 0.055, 0.91],
            [0.576, 0.059, 0.064, 1],
            [0.732, 0.054, 0.063, 0.71],
            [0.856, 0.06, 0.068, 0.9],
            [1.131, 0.052, 0.058, 0.7],
          ]
        : [
            [0, 0.049, 0.054, 0.88],
            [1.13, 0.061, 0.066, 0.85],
          ],
      fine || setIn ? 3 : 0,
    );
    if (street >= 0) {
      if (fine) {
        const cuff = street === 3 ? trim : [0xbdb9b7, 3];
        if (street === 2) {
          limb(
            b,
            cuff,
            8,
            wrist,
            elbow,
            [
              [0.584, 0.061, 0.065, 0.74],
              [0.63, 0.068, 0.073],
              [0.76, 0.069, 0.075, 0.78],
              [1.064, 0.07, 0.075],
            ],
            1,
          );
          limb(b, [0x2e2624, 7], 8, wrist, elbow, [
            [0.073, 0.057, 0.06],
            [0.151, 0.056, 0.061],
          ]);
        } else {
          limb(
            b,
            cuff,
            8,
            wrist,
            elbow,
            [
              [-0.045, 0.046, 0.048, 0.74],
              [0.091, 0.053, 0.055],
              [0.157, 0.054, 0.056, 0.92],
            ],
            1,
          );
          if (street === 3)
            limb(b, shirt, 8, wrist, elbow, [
              [0.031, 0.052, 0.054],
              [0.066, 0.053, 0.056],
            ]);
        }
      }
      // The sign carrier's other hand is attached to the pole assembly.
      if (!picket) {
        if (far) b.rod(...skin, [-0.255, 0.714, 0.099], wrist, 0.042, 0.038, 3, false);
        else if (!fine || street === 0 || street === 3) hands(b, s, false, fine);
        else fist(b, wrist);
      }
      continue;
    }
    if (fine) {
      limb(
        b,
        gown ? [gilt, 12] : shirt,
        8,
        wrist,
        elbow,
        [
          [-0.054, 0.043, 0.048, 0.94],
          [0.067, 0.045, 0.049, 0.82],
        ],
        1,
      );
      if (!press && !gown)
        for (let j = 0; j < 3; j++) {
          b.disc(
            0x817c73,
            8,
            5,
            s * (0.316 + j * 0.0002),
            0.861 + 0.021 * j,
            0.042 - 0.006 * j,
            0.008,
            0,
            (s * Math.PI) / 2,
            0,
            6,
          );
        }
    }
    if (press) b.part(13);
    if (!far) hands(b, s, press, fine);
    else b.rod(...skin, press ? [s * 0.092, 1.26, 0.37] : [s * 0.255, 0.7, 0.096], wrist, 0.036, 0.039, 3, false);
  }
}

// Fold the four fingers into the palm with the thumb laid over the first two.
function fist(b, wrist) {
  limb(
    b,
    skin,
    7,
    [-0.26, 0.73, 0.096],
    wrist,
    [
      [0, 0.032, 0.041, 0.7],
      [0.3, 0.043, 0.056],
      [0.78, 0.038, 0.052],
      [1.16, 0.034, 0.039, 0.76],
    ],
    3,
  );
  for (let i = 0; i < 4; i++) {
    const y = 0.73 + Math.abs(1 - i) * 0.003,
      z = 0.128 - i * 0.023;
    limb(
      b,
      skin,
      5,
      [-0.277, y + 0.031, z],
      [-0.211, y + 0.044, z - 0.004],
      [
        [0, 0.02, 0.013, 0.86],
        [0.36, 0.023, 0.014],
        [0.72, 0.022, 0.014, 0.89],
        [1, 0.015, 0.011, 0.74],
      ],
      3,
    );
  }
  limb(
    b,
    skin,
    6,
    [-0.245, 0.794, 0.125],
    [-0.21, 0.759, 0.092],
    [
      [0, 0.021, 0.021],
      [0.57, 0.017, 0.018],
      [1, 0.013, 0.014, 0.78],
    ],
    3,
  );
}

function camera(b, lod) {
  const fine = lod === 0;
  b.part(13);
  b.box(ink, 0, 0, 1.25, 0.335, 0.224, 0.138, 0.095);
  if (lod === 2) {
    b.panel(white, 10, -1, 0, 1.313, 0.385, 0.108, 0.04);
    b.disc(white, 9, 1, 0, 1.245, 0.386, 0.069, 0, 0, 0, 6);
    return;
  }
  b.box(0x252a33, 0, 0, 1.368, 0.363, 0.112, 0.061, 0.097);
  b.panel(0xe6f4ff, 10, -1, 0, 1.375, 0.412, 0.098, 0.037);
  if (fine) {
    b.box(ink, 0, 0, 1.326, 0.344, 0.061, 0.057, 0.056);
    b.box(0x292f36, 0, -0.085, 1.256, 0.358, 0.059, 0.14, 0.074);
    b.rod(0x454751, 8, [-0.079, 1.307, 0.346], [-0.079, 1.335, 0.346], 0.022, 0.019, 9);
    b.panel(white, 9, 4, 0, 1.247, 0.286, 0.125, 0.083, 0, Math.PI);
    b.panel(white, 0, 7, 0, 1.368, 0.313, 0.045, 0.045, 0, Math.PI);
    for (let j = 0; j < 3; j++) b.disc(steel, 8, -1, 0.081, 1.22 + j * 0.021, 0.286, 0.007, 0, Math.PI, 0, 6);
  }
  const lens = [0, 1.245, 0.508];
  const sections = fine
    ? [
        [0.38, 0.074, ink],
        [0.399, 0.076, steel],
        [0.409, 0.072, 0x252932],
        [0.463, 0.072, ink],
        [0.47, 0.072, 0xc52727],
        [0.477, 0.069, ink],
        [0.505, 0.068, ink],
      ]
    : [
        [0.379, 0.074, ink],
        [0.505, 0.067, ink],
      ];
  for (let i = 1; i < sections.length; i++) {
    const [z, r, c] = sections[i],
      prev = sections[i - 1];
    b.rod(c, c === steel ? 8 : 0, [0, 1.245, prev[0]], [0, 1.245, z], prev[1], r, fine ? 12 : 7, false);
  }
  b.disc(white, 9, 1, ...lens, 0.068, 0, 0, 0, fine ? 14 : 8);
}

export function body(b, role, lod, variant = 0) {
  const street = role === "protest" ? variant : -1;
  const press = role === "press",
    gown = role === "gown";
  jacket(b, role, lod, street);
  if (gown) skirt(b, lod);
  else legs(b, lod, street);
  sleeves(b, lod, press, gown, street);
  if (press) camera(b, lod);
  b.part(0);
}

// Reuse the limb pattern and skeleton for the congressional and trading floors.
export { legs, sleeves, shell, limb };
