// Portraits use the same millimetre scale and part IDs as crowdHead.
// The two overlapping bands stay sealed over 13 mm of lower-jaw travel.
const { sin, cos, abs, PI } = Math,
  white = 0xffffff;
export function chant({ b, variant, near, far, surface, face }) {
  const w = [45, 42, 45, 39, 48][variant],
    n = near ? 10 : far ? 2 : 4;
  function band(kind, tint, span, depth, fn, count = n, rows = 1) {
    surface(kind, tint, count, rows, (u, v, i) => {
      const k = (2 * u - 1) * span,
        f = 1 - k * k,
        x = w * k;
      const [y, z = 0, c = 1] = fn(v, f, k, i);
      return [x, -88 + y + (variant - 2) * k * k, face(x, -88) + depth + z + 3 * f, c];
    });
  }
  if (far) {
    band(0, 0x451b1c, 1, 3, (v, f) => [(v - 0.5) * (19 * f + 2)]);
    return;
  }
  band(0, 0x35131a, 0.91, 2, (v, f) => [-9 + v * (10 + 3 * f)]);
  band(
    0,
    0xffedcf,
    0.74,
    2.9,
    (v, f, k, i) => [-4.2 * f + v * (1.2 + 5.1 * f) + (i % 2 === 0 ? 0.7 : 0), 0.6 * f, 0.5 + 0.42 * f],
    near ? 12 : 4,
  );
  band(
    15,
    0xce7d77,
    1,
    3.4,
    (v, f, k) => [
      1 + 1.85 * f + v * (2 + f * 6 - 2 * Math.exp(-k * k * 25)),
      4 * sin(PI * v) * f - 3 * v,
      0.77 + 0.19 * v,
    ],
    n,
    near ? 2 : 1,
  );
  b.part(9);
  band(0, 0x381420, 0.91, 1, (v, f) => [-4 * f + v * (3 + 9 * f)]);
  if (near) band(0, 0xb4545c, 0.74, 3, (v, f, k) => [-1 * f + v * (1 + 2 * f), 0, 0.53 + 0.3 * v]);
  band(
    15,
    0xf7978a,
    0.944,
    4.4,
    (v, f) => [1.4 * f - (1 - v) * (1 + 9 * f), 3 * sin(PI * v) * f - 3 * (1 - v), 0.59 + 0.37 * v],
    n,
    near ? 2 : 1,
  );
  b.part(7);
}

// Separate silhouettes remain recognizable across the lawn. Strands,
// jewellery, beard ridges and wire rims are reserved for closer views.
export function protestStyle({ variant, near, far, surface, round, strand, face, line, cap, n }) {
  const curly = variant === 0,
    buzz = variant === 1,
    beard = variant === 2,
    puffs = variant === 3,
    senior = variant === 4;
  if (!near && !far) line = [0, 0.24, 0.62, 1];
  surface(
    2,
    white,
    n,
    line.length - 1,
    (u, v, i, j) => {
      const [x, y, z, c = 0.6] = cap(u, line[j]);
      const r = sin(u * PI * 18 + v * 9),
        amp = sin(PI * v),
        side = cos(u * 2 * PI);
      const curl = curly ? 12 : buzz ? 7 : 4;
      const lift = buzz ? 22 * Math.max(0, side) : senior ? 15 * side : 0;
      const rad = 1 + 0.001 * amp * curl * (r + 3);
      return [x * rad, y + amp * (r * curl + lift), z * rad, c * (0.9 + 0.1 * r)];
    },
    true,
    false,
    true,
  );
  if (far) return;
  if (curly) {
    surface(2, white, near ? 14 : 7, near ? 6 : 3, (u, v) => {
      const a = (0.5 - u) * (near ? 2.85 : 3.9),
        k = cos(a);
      const wave = cos(32 * u + v * 4),
        r = 135 + 12 * wave + 12 * sin(PI * v) - 33 * v ** 5;
      return [r * sin(a), -171 + v * 277 + 11 * cos(29 * u), -34 - r * k, 0.62 + 0.21 * v + 0.11 * wave];
    });
    if (near)
      for (const s of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const points = [];
          for (let i = 0; i < 8; i++) {
            const t = i / 7,
              a = t * 10 + j * 2,
              r = 24 + 6 * sin(a);
            const x = 106 + 19 * sin(PI * t) + 12 * cos(a) + j * 10;
            points.push([s * x, 104 - t * (239 + 23 * j), 48 - j * 42 + 15 * sin(a), i === 7 ? 3 : r]);
          }
          strand(2, white, points, 5);
        }
        round(12, 0xfcc963, s * 137, -45, 12, 7, 8, 6, 5, 2);
      }
  }
  if (buzz && near) {
    // Tapered sides, forward-combed textured quiff above the forehead.
    for (let j = -4; j <= 4; j++) {
      const a = j * 0.23,
        x = sin(a) * 128,
        z = 129 * cos(a);
      strand(
        2,
        white,
        [
          [x - 16, 98, 39, 9],
          [x - 13, 144 - j * j * 2, z * 0.71, 24],
          [x, 118 - j * j * 1.9, z, 24],
          [x + 10, 89 - j * j * 0.9 + 7 * sin(j * 3.6), z + 9, 17],
          [x + 19, 65 - j * j * 0.9 + 8 * cos(j), z - 18, 1],
        ],
        6,
      );
    }
  }
  if (beard) {
    surface(2, white, near ? 18 : 7, near ? 6 : 2, (u, v) => {
      const a = (2 * u - 1) * 1.46,
        k = cos(a);
      const h = -158 + 90 * (1 - k),
        top = -28 - 19 * k - 73 * k ** 5;
      const w = 55 + 70 * v + 29 * sin(PI * v),
        x = sin(a) * w;
      const y = h + (top - h) * v + 6 * sin(35 * u) * (1 - v);
      const z = (88 + 74 * sin(PI * v * 0.72)) * k ** 0.72;
      return [x, y, z, 0.51 + 0.28 * v + 0.12 * cos(35 * u)];
    });
    if (near)
      for (const s of [-1, 1]) {
        strand(
          2,
          white,
          [
            [s * 2, -64, 134, 4],
            [s * 19, -65, 137, 9],
            [s * 36, -72, 135, 11],
            [s * 53, -88, 127, 11],
            [s * 63, -112, 122, 8],
          ],
          7,
        );
        strand(
          2,
          white,
          [
            [s * 117, 37, 35, 10],
            [s * 126, -12, 32, 12],
            [s * 113, -57, 43, 13],
            [s * 97, -81, 62, 10],
          ],
          5,
        );
      }
  }
  if (puffs) {
    // A pair of natural puffs modelled with fluted, irregular latitude
    // rings and tightly coiled locks along their sunlit edges.
    for (const s of [-1, 1]) {
      const cx = s * 104,
        cy = 137 + s * 6,
        cz = -52;
      if (near) {
        surface(
          2,
          white,
          14,
          7,
          (u, v) => {
            const a = u * 2 * PI,
              h = (v - 0.49) * PI;
            const curl = cos(30 * u + v * 13) + sin(44 * u - 22 * v);
            const r = 93 + 6 * curl;
            return [cx + r * sin(a) * cos(h), cy + r * sin(h), cz + r * cos(a) * cos(h), 0.67 + 0.13 * curl];
          },
          true,
          false,
          true,
        );
        for (let j = 0; j < 4; j++) {
          const a = j * 2.4;
          round(2, white, cx + 74 * sin(a), cy + 76 * cos(a), cz + 25, 28, 29, 29, 5, 3);
        }
        const ring = [];
        for (let j = 0; j <= 9; j++)
          ring.push([s * (137 + 13 * sin((j * 2 * PI) / 9)), -60 + 18 * cos((j * 2 * PI) / 9), 10, 2.6]);
        strand(12, 0xf9ba53, ring, 3);
      } else round(2, white, cx, cy, cz, 94, 95, 94, 5, 3);
    }
  }
  if (senior) {
    for (const s of [-1, 1]) {
      // Open spectacles with a narrow brow bar expose the eyes during blinks.
      surface(
        0,
        0x402e25,
        near ? 16 : 7,
        1,
        (u, v) => {
          const a = 2 * PI * u,
            dx = cos(a),
            dy = sin(a),
            r = 1 - 0.12 * v;
          const x = s * (55 + r * 42 * Math.sign(dx) * abs(dx) ** 0.77),
            y = r * 31 * Math.sign(dy) * abs(dy) ** 0.77;
          return [x, y, 155 - 0.0026 * x * x + v * 1.8];
        },
        true,
        s < 0,
      );
      if (near) {
        strand(8, 0x5d4e39, [
          [s * 94, 9, 131, 3],
          [s * 113, 10, 108, 3],
          [s * 136, 10, 22, 3],
          [s * 137, -4, -21, 2],
        ]);
        strand(
          2,
          white,
          [
            [s * 98, 84, 50, 8],
            [s * 125, 48, 37, 11],
            [s * 126, 4, 39, 5],
          ],
          5,
        );
        for (let j = 0; j < 2; j++) {
          surface(
            17,
            0xcc9781,
            5,
            1,
            (u, v) => {
              const x = s * (29 + 56 * u),
                y = -15 - 6 * j - 6 * sin(u * PI) + v * 2;
              return [x, y, face(x, y) + 2];
            },
            false,
            s < 0,
          );
        }
      }
    }
    if (!near) surface(8, 0x5d4e39, 1, 1, (u, v) => [32 * u - 16, 6 * v + 5, 157]);
    else
      strand(
        8,
        0x5d4e39,
        [
          [-15, 6, 155, 2.6],
          [0, 9, 157, 3],
          [15, 6, 155, 2.6],
        ],
        4,
      );
    if (near)
      for (let j = 0; j < 3; j++) {
        surface(17, 0xdcb2a4, 8, 1, (u, v) => {
          const x = (u - 0.5) * 127,
            y = 49 + 12 * j + cos(8 * u) + v * 2;
          return [x, y, face(x, y) + 1.5];
        });
      }
  }
}
