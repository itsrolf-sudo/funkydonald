// Street clothes use the same palette slots and skeleton as the formal cast.
// Cut each panel on the body surface, so stitching stays with the garment.
const white = 0xffffff,
  shirt = [white, 6],
  accent = [white, 5],
  welt = [0x989897, 3],
  seam = [0x59545b, 3];
export function streetJacket(b, v, lod, { front, patch, line, limb, shell }) {
  const fine = lod === 0,
    far = lod === 2;
  const jean = v === 0,
    hood = v === 1,
    flannel = v === 2,
    letter = v === 3,
    parka = v === 4;
  const snap = (x, y, offset = 0.022, r = 0.008) => b.disc(0xc9b59b, 8, -1, ...front(x, y, offset), r, 0, 0, 0, 7);
  const flap = (x, y, w, h, m, e) =>
    patch(m, [
      [x - w, y - h, e],
      [x + w, y - h, e],
      [x + w, y, e],
      [x - w, y, e],
    ]);
  const neck = (mat, base, peak, dx, dz) =>
    limb(
      b,
      mat,
      fine ? 12 : 7,
      [0, base, -0.008],
      [0, peak, -0.013],
      fine
        ? [
            [0, dx, dz, 0.6],
            [0.43, dx + 0.004, dz + 0.009],
            [1, dx * 0.88, dz * 0.88, 0.89],
          ]
        : [
            [0, dx, dz],
            [1, dx * 0.91, dz * 0.91],
          ],
      2,
    );
  if (far) {
    if (parka) b.rod(...accent, [0, 1.329, 0.01], [0, 1.442, 0.01], 0.122, 0.105, 5, false);
    if (jean || flannel) flap(0, 1.394, 0.068, 0.557, shirt, 0.017);
    return;
  }
  if (hood || parka) {
    // Drawn-down hood, fuller and longer behind the neck.
    shell(
      b,
      [0xcacaca, 3],
      fine ? 13 : 7,
      fine
        ? [
            [1.329, 0.143, 0.127, 0.75],
            [1.371, 0.159, 0.147, 0.97],
            [1.414, 0.141, 0.128, 1],
            [1.437, 0.082, 0.083, 0.62],
          ]
        : [
            [1.319, 0.159, 0.142, 0.83],
            [1.43, 0.111, 0.111, 1],
          ],
      ([y, w, d, l], a) => {
        const rear = (1 - Math.cos(a)) * 0.5;
        return [w * Math.sin(a), y - (1.44 - y) * 1.35 * rear ** 3, -0.015 + d * Math.cos(a) - 0.049 * rear, l];
      },
      3,
    );
  }
  if (parka) {
    neck(accent, 1.331, 1.444, 0.123, 0.141);
    patch(accent, [
      [-0.067, 1.151, 0.024],
      [0.005, 1.173, 0.028],
      [0.102, 1.359, 0.029],
      [0.025, 1.362, 0.029],
    ]);
    patch(accent, [
      [-0.067, 1.151, 0.029],
      [0.005, 1.173, 0.032],
      [0.057, 1.258, 0.034],
      [-0.022, 1.258, 0.035],
    ]);
    patch(
      [0xcccccb, 5],
      [
        [0.039, 1.222, 0.031],
        [0.102, 1.247, 0.022],
        [0, 1.357, 0.016],
        [-0.087, 1.37, 0.019],
      ],
    );
    if (fine) {
      for (let i = 0; i < 6; i++)
        line(accent, -0.063 + 0.012 * i, 1.156 + 0.0037 * i, -0.068 + 0.012 * i, 1.13 + 0.0037 * i, 0.003, 0.024);
      flap(-0.007, 1.189, 0.034, 0.008, [0xd3b59d, 5], 0.037);
    }
  } else if (letter) {
    neck(welt, 1.366, 1.432, 0.113, 0.127);
    if (fine)
      limb(
        b,
        accent,
        12,
        [0, 1.394, -0.01],
        [0, 1.403, -0.012],
        [
          [0, 0.118, 0.137],
          [1, 0.119, 0.138],
        ],
      );
  } else if (!hood) {
    neck(shirt, 1.37, 1.412, 0.084, 0.094);
  }
  if (jean || flannel) {
    const cuts = [
      [0.811, 0.065],
      [0.872, 0.056],
      [0.95, 0.048],
      [1.031, 0.043],
      [1.143, 0.044],
      [1.265, 0.048],
      [1.339, 0.066],
      [1.383, 0.077],
      [1.414, 0.053],
    ];
    for (const s of [-1, 1]) {
      const rows = fine ? cuts : [cuts[0], cuts[3], cuts[6], cuts[8]];
      for (let j = 1; j < rows.length; j++) {
        const [y, a] = rows[j - 1],
          [Y, c] = rows[j];
        patch(shirt, [
          [0, y, 0.009],
          [s * a, y, 0.01],
          [s * c, Y, 0.011],
          [0, Y, 0.009],
        ]);
        line(welt, s * a, y, s * c, Y, 0.008, 0.014);
        if (fine) line(seam, s * a, y, s * c, Y, 0.0015, 0.017);
      }
      patch(welt, [
        [0.055 * s, 1.365, 0.021],
        [0.105 * s, 1.291, 0.026],
        [0.141 * s, 1.348, 0.023],
        [0.071 * s, 1.417, 0.022],
      ]);
      if (fine) {
        const x = 0.112 * s;
        patch(
          [0xbbb8bd, 3],
          [
            [x - 0.044, 1.219, 0.009],
            [x, 1.194, 0.016],
            [x + 0.044, 1.219, 0.009],
            [x + 0.044, 1.285, 0.009],
            [x - 0.044, 1.285, 0.009],
          ],
        );
        patch(welt, [
          [x, 1.241, 0.021],
          [x + 0.044, 1.252, 0.013],
          [x + 0.044, 1.28, 0.014],
          [x - 0.044, 1.28, 0.014],
          [x - 0.044, 1.252, 0.013],
        ]);
        snap(x, 1.257, 0.025);
        if (s > 0) for (let k = 0; k < 4; k++) snap(0.045 + (k === 0 ? 0.011 : 0), 0.88 + k * 0.103, 0.021, 0.006);
        if (jean) {
          line(welt, x, 1.19, s * 0.093, 0.86, 0.005, 0.008);
          line(accent, x + 0.003, 1.177, s * 0.096, 0.876, 0.0008, 0.009);
          for (let i = 0; i < 2; i++) flap(s * (0.083 + i * 0.054), 0.851, 0.027, 0.008, welt, 0.011);
        } else {
          // Tonal windowpane checks wrap the front in separate yoke panels.
          for (let k = 0; k < 5; k++) {
            for (let j = 0; j < 2; j++)
              flap(s * (0.081 + j * 0.054), 0.9 + 0.066 * k, 0.027, 0.009, [0xb4a4a2, 3], 0.009);
          }
          for (const x of [0.088, 0.143])
            for (let i = 1; i < 6; i++) line([0x86898a, 3], x * s, cuts[i][0], x * s, cuts[i + 1][0], 0.006, 0.011);
        }
      }
    }
  }
  if (letter || parka) {
    for (const s of [-1, 1]) {
      line(welt, 0.078 * s, 0.941, 0.157 * s, 1.036, 0.015, 0.012);
      line(parka ? seam : shirt, 0.078 * s, 0.941, 0.157 * s, 1.036, 0.006, 0.016);
    }
    if (fine) {
      for (const [y, Y] of [
        [0.82, 0.93],
        [0.93, 1.1],
        [1.1, 1.254],
        [1.254, 1.373],
      ]) {
        line(welt, 0, y, 0, Y, 0.013, 0.009);
        if (parka) line([0x827f80, 8], 0, y, 0, Y, 0.002, 0.012);
      }
      if (letter) {
        for (let j = 0; j < 6; j++) snap(0.003, 0.89 + 0.085 * j, 0.015, 0.007);
        for (const y of [0.809, 0.834]) {
          const w = y > 0.82 ? 0.204 : 0.199;
          shell(b, accent, 16, [0, 0.009], (d, a) => {
            const p = (t) => Math.sign(t) * Math.abs(t) ** 0.802;
            return [w * p(Math.sin(a)), y + d, w * 0.66 * p(Math.cos(a))];
          });
        }
        // A stitched, two-tone star patch on the varsity coat.
        for (const [r, mat, e] of [
          [0.059, shirt, 0.015],
          [0.048, accent, 0.019],
        ]) {
          const point = (k) => [
            0.107 + r * (k % 2 ? 0.49 : 1) * Math.sin((k * Math.PI) / 5),
            1.253 + r * (k % 2 ? 0.49 : 1) * Math.cos((k * Math.PI) / 5),
            e,
          ];
          for (let i = 0; i < 10; i++) patch(mat, [[0.107, 1.253, e], point(i), point(i + 1)]);
        }
      } else {
        flap(-0.117, 1.232, 0.048, 0.011, welt, 0.016);
        snap(-0.143, 1.223, 0.023, 0.006);
      }
    }
  }
  if (hood)
    for (const s of [-1, 1]) {
      patch(
        [0xd6d7d9, 3],
        [
          [0, 0.89, 0.007],
          [0.129 * s, 0.89, 0.006],
          [0.091 * s, 1.044, 0.007],
          [0, 1.044, 0.008],
        ],
      );
      line(welt, 0.134 * s, 0.904, 0.089 * s, 1.045, 0.007, 0.013);
      const top = front(0.059 * s, 1.36, 0.02),
        end = front(0.043 * s, 1.178 + 0.022 * s, 0.024);
      b.rod(...accent, top, end, 0.0038, 0.0034, 4, false);
      if (fine) {
        snap(0.059 * s, 1.36, 0.018, 0.009);
        b.rod(0xc9bead, 8, end, [end[0], end[1] - 0.018, end[2]], 0.004, 0.004, 5, false);
      }
    }
}
