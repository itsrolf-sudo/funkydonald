import * as T from "three";

// Coachwork in metres. The origin is centred between the two axles, road at
// y = 0, nose at +Z. Every finish and badge is merged into a single draw.
const paint = 0x101722,
  rubber = 0x171a1d,
  gasket = 0x0b0e12;
const chrome = 0xd2dbe4,
  glass = 0x112537,
  alloy = 0x919aa5;
const white = 0xffffff,
  gold = 0xf7b049,
  red = 0xe91622;
const half = Math.PI / 2,
  tau = Math.PI * 2,
  axle = 1.815,
  radius = 0.377;
const lerp = (a, b, q) => a + (b - a) * q;
const range = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);

// Loft a continuous, smooth shell through the stations in each row. Preserve
// independent normals at panel boundaries, e.g. glazing to windscreen frame.
function loft(b, rows, reverse, color = paint, kind = 0, tile = -1) {
  const g = new T.BufferGeometry(),
    p = [],
    uv = [],
    index = [];
  const n = rows[0].length;
  for (let j = 0; j < rows.length; j++)
    for (let i = 0; i < n; i++) {
      const [x, y, z, u = i / (n - 1), v = j / (rows.length - 1)] = rows[j][i];
      p.push(x, y, z);
      uv.push(u, v);
      if (!i || !j) continue;
      const c = j * n + i,
        a = c - n - 1;
      if (reverse) index.push(a, c - 1, a + 1, a + 1, c - 1, c);
      else index.push(a, a + 1, c - 1, a + 1, c, c - 1);
    }
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  b.stamp(g, color, kind, 0, 0, 0, 1, 1, 1, 0, 0, 0, tile);
}

export function limousine(b, lod) {
  const near = lod === 0,
    far = lod === 2;
  const { box, disc } = b;
  // The body sides are lofted over actual semicircular wheel openings.
  const stations = [];
  const curve = near ? 16 : far ? 4 : 8;
  for (const s of [-1, 1]) {
    const z = s * axle;
    if (s < 0) {
      stations.push([-2.711, 0.271], [-2.611, 0.232]);
      if (near) stations.push([-2.419, 0.213]);
    }
    stations.push([z - 0.438, 0.211]);
    for (let i = 0; i <= curve; i++) {
      const t = (Math.PI * i) / curve;
      stations.push([z - 0.432 * Math.cos(t), radius + 0.432 * Math.sin(t)]);
    }
    stations.push([z + 0.438, 0.211]);
    if (s < 0 && near) stations.push([-1.288, 0.211], [-0.036, 0.211], [0.294, 0.211], [1.297, 0.211]);
    if (s > 0) {
      if (near) stations.push([2.413, 0.202]);
      stations.push([2.633, 0.222], [2.742, 0.244]);
    }
  }
  const taper = (z) => Math.max(0, Math.abs(z) - 2.19) ** 2;
  const width = (z) => 0.993 - 0.382 * taper(z);
  const shoulder = (z) => 0.954 - 0.095 * taper(z) - 0.009 * z;
  // Beltline and creased doors.
  for (const s of [-1, 1]) {
    const cross = near
      ? [
          [0, -0.023],
          [0.074, -0.012],
          [0.46, -0.004],
          [0.79, 0],
          [0.893, -0.006],
          [0.949, 0.002],
          [1, -0.021],
        ]
      : far
        ? [
            [0, -0.015],
            [1, -0.012],
          ]
        : [
            [0, -0.023],
            [0.42, -0.004],
            [0.908, 0.002],
            [1, -0.021],
          ];
    loft(
      b,
      cross.map(([v, roll]) => stations.map(([z, h]) => [s * (width(z) + roll), lerp(h, shoulder(z), v), z])),
      s > 0,
    );
    if (!far) {
      loft(
        b,
        [-0.024, -0.212].map((delta) => stations.map(([z, y]) => [s * (width(z) + delta), y + 0.002, z])),
        s < 0,
        rubber,
        4,
      );
      for (const a of [-axle, axle]) {
        // A recessed arch liner prevents daylight above the tire.
        const liner = (r) =>
          range(curve).map((t) => [
            s * 0.799,
            radius + r * Math.sin(t * Math.PI),
            a - r * Math.cos(t * Math.PI),
          ]);
        loft(b, [liner(0.283), liner(0.443)], s > 0, gasket, 4);
        // Narrow flush bead around the wheel opening.
        const arch = (r) =>
          range(curve).map((t) => {
            const z = a - r * Math.cos(t * Math.PI);
            return [s * (width(z) + 0.009), radius + r * Math.sin(t * Math.PI), z];
          });
        loft(b, [arch(0.43), arch(0.452)], s > 0, alloy, 11);
        const lip = [arch(0.451), arch(0.471).map(([x, y, z]) => [x - 0.022 * s, y, z])];
        loft(b, lip, s > 0);
      }
      // Rocker moulding, running board and chrome sill blade.
      box(gasket, 4, 0.96 * s, 0.2, 0, 0.118, 0.088, 2.745);
      box(chrome, 2, 1.019 * s, 0.211, 0, 0.021, 0.035, 2.733);
      box(alloy, 11, 0.997 * s, 0.327, 0, 0.014, 0.019, 2.703);
      const zLines = [-1.288, -0.036, 0.294, 1.297];
      for (const z of zLines) {
        const pts = cross
          .slice(1)
          .map(([v, d]) => [s * (width(z) + d + 0.004), lerp(0.211, shoulder(z), v), z]);
        loft(
          b,
          [-1, 1].map((t) => pts.map(([x, y, z]) => [x, y, z + t * 0.005])),
          s < 0,
          gasket,
          5,
        );
      }
      // Flush door recesses with bright pull handles.
      for (const z of [-1.063, 0.483]) {
        if (near) box(gasket, 5, s * 0.997, 0.785, z, 0.024, 0.07, 0.228);
        box(chrome, 2, s * 1.018, 0.804, z, 0.033, 0.039, 0.208);
        if (near) box(alloy, 11, s * 1.028, 0.803, z - 0.074, 0.019, 0.043, 0.012);
      }
    }
    const sealAngle = s * half;
    disc(white, 10, 0, s * 1.002, 0.586, -0.66, 0.191, 0, sealAngle, 0, near ? 32 : far ? 8 : 14);
    if (near) disc(gold, 6, -1, s * 0.998, 0.586, -0.66, 0.197, 0, sealAngle, 0, 32);
  }
  // Flat undertray stops light leaking through the arches.
  box(gasket, 5, 0, 0.317, 0, 1.63, 0.23, 5.32);
  if (!far) box(gasket, 4, 0, 0.223, 0, 1.935, 0.071, 2.754);
  // Character ridges in the long bonnet and the rear deck lift the centre.
  const deckZ = near
    ? [-2.711, -2.611, -2.419, -2.24, -1.74, 0.745, 1.36, 1.56, 1.91, 2.23, 2.413, 2.633, 2.742]
    : [-2.711, -2.611, -2.23, 1.36, 2.22, 2.633, 2.742];
  const deckX = near
    ? [-1, -0.93, -0.807, -0.68, -0.608, -0.56, -0.08, 0, 0.08, 0.56, 0.608, 0.68, 0.807, 0.93, 1]
    : far
      ? [-1, 0, 1]
      : [-1, -0.85, -0.6, 0, 0.6, 0.85, 1];
  const crown = (u) => {
    const d = Math.abs(u);
    return (
      (1 - d) * 0.074 +
      Math.max(0, 1 - d * 4.8) * 0.01 +
      Math.max(0, 1 - Math.abs(d - 0.944) * 11) * 0.014 +
      Math.max(0, 1 - Math.abs(d - 0.6) * 13) * 0.028
    );
  };
  loft(
    b,
    deckZ.map((z) =>
      deckX.map((u) => [u * (width(z) - (far ? 0.012 : 0.021)), shoulder(z) + crown(u) - 0.005, z]),
    ),
    true,
  );
  for (const s of [-1, 1]) {
    const z = s === 1 ? 2.742 : -2.711;
    loft(
      b,
      [0.24, 0.67, 1].map((h) =>
        deckX.map((u) => [u * (width(z) - 0.019), h === 1 ? shoulder(z) + crown(u) - 0.005 : h, z]),
      ),
      s < 0,
    );
    if (near) {
      for (const k of [-1, 1]) {
        const seam = (dz) =>
          deckZ
            .filter((z) => s * z > 1.3)
            .map((z) => [(width(z) - 0.021) * (0.806 + dz) * k, shoulder(z) + crown(0.806) + 0.001, z]);
        loft(b, [seam(-0.004), seam(0.004)], k < 0, gasket, 5);
      }
    }
  }

  canopy(b, lod);
  wheels(b, lod);
  front(b, lod);
  tail(b, lod);
  if (!far) flags(b, lod);
}

function canopy(b, lod) {
  const near = !lod,
    far = lod === 2,
    { box, rod } = b;
  const side = (v) => 0.929 - 0.154 * v - 0.028 * (far ? v : v ** 5);
  const high = (v) => 0.907 + 0.711 * v;
  const end = (s, v) => (s > 0 ? 1.455 - 0.755 * v : -2.198 + 0.539 * v);
  const arc = (s, v, u) => end(s, v) + (far ? 0 : s * (1 - u * u) * (0.078 - 0.039 * v));
  const ys = near ? [0, 0.1, 0.52, 0.89, 0.97, 1] : far ? [0, 1] : [0, 0.89, 1];
  const xs = near
    ? [-1, -0.96, -0.87, -0.61, -0.22, 0, 0.22, 0.61, 0.87, 0.96, 1]
    : far
      ? [-1, 0, 1]
      : [-1, -0.8, 0, 0.8, 1];
  const topZ = near ? [0, 0.057, 0.43, 0.81, 0.961, 1] : [0, 0.5, 1];
  // Bowed roof crown, rolled into the pillars.
  loft(
    b,
    topZ.map((t) =>
      xs.map((u) => [
        side(1) * u,
        high(1) + 0.063 * Math.min(1, Math.min(t, 1 - t) * 12) * (1 - u ** 8),
        lerp(arc(-1, 1, u), arc(1, 1, u), t),
      ]),
    ),
    true,
  );
  for (const s of [-1, 1]) {
    loft(
      b,
      ys.map((v) => xs.map((u) => [side(v) * u, high(v), arc(s, v, u)])),
      s < 0,
    );
    loft(
      b,
      ys.map((v) => [end(-1, v), end(1, v)].map((z) => [s * side(v), high(v), z])),
      s > 0,
    );

    // Windscreens sit between radiused A and C pillars.
    const face = (v, u, offset) => [side(v) * u, high(v), arc(s, v, u) + offset * s];
    const windshield = (a, z, inset, k, color, kind) => {
      loft(
        b,
        ys.map((q) =>
          xs.map((t) => {
            const v = lerp(a, z, q);
            return face(v, t * (inset - 0.041 * Math.abs(2 * q - 1) ** 7), k);
          }),
        ),
        s < 0,
        color,
        kind,
      );
    };
    const base = s > 0 ? 0.154 : 0.212;
    if (!far) windshield(base, 0.946, 0.952, 0.012, chrome, 2);
    if (near) windshield(base + 0.013, 0.932, 0.943, 0.017, gasket, 5);
    windshield(base + 0.029, 0.907, 0.923, 0.022, glass, 3);
    // Framed, flush-fit armour glass with an opaque centre partition.
    const panes = [
      [() => -1.373, () => -0.055, 14],
      [() => 0.254, (v) => end(1, v) - 0.075, -1],
    ];
    for (const [left, right, tile] of panes) {
      function pane(a, z, marg, os, tint, kind, tex = -1) {
        const times = near ? [0, 0.052, 0.47, 0.88, 0.949, 1] : far ? [0, 1] : [0, 0.89, 1];
        loft(
          b,
          times.map((q) => {
            const v = lerp(a, z, q);
            const pad = marg + 0.067 * Math.abs(q * 2 - 1) ** 12;
            return [left(v) + pad, right(v) - pad].map((u, i) => [
              s * (side(v) + os),
              high(v),
              u,
              s > 0 ? 1 - i : i,
              q,
            ]);
          }),
          s > 0,
          tint,
          kind,
          tex,
        );
      }
      if (!far) pane(0.106, 0.93, 0, 0.009, chrome, 2);
      if (near) pane(0.135, 0.91, 0.019, 0.014, gasket, 5);
      pane(0.149, 0.88, 0.031, far ? 0.015 : 0.019, tile < 0 ? glass : white, 3, tile);
    }
    if (far) continue;
    // Satin trim over the B pillar, matching chrome sill on both doors.
    box(chrome, 2, 0.936 * s, 0.979, -0.085, 0.033, 0.029, 2.824);
    box(gasket, 13, 0.867 * s, 1.266, 0.098, 0.042, 0.59, 0.245, 0, 0, s * 0.224);
    box(chrome, 2, 0.884 * s, 1.273, 0.206, 0.017, 0.581, 0.018, 0, 0, s * 0.224);
    box(chrome, 2, 0.884 * s, 1.273, -0.01, 0.017, 0.581, 0.018, 0, 0, s * 0.224);
    if (near) {
      const run = (z, offset) => [s * (side(z) + 0.013), high(z), end(-1, z) + offset];
      for (const shift of [0.112, 0.163, 0.214]) {
        rod(alloy, 11, run(0.365, shift), run(0.576, shift), 0.007, 0.007, 5, false);
      }
      // Pillar-mounted mirrors with bright undersides and dark glass.
      rod(gasket, 5, [0.883 * s, 1.064, 0.907], [1.061 * s, 1.146, 0.87], 0.048, 0.031, 7);
      const mirror = new T.SphereGeometry(1, 10, 6);
      b.stamp(mirror, paint, 0, 1.094 * s, 1.165, 0.868, 0.147, 0.078, 0.083);
      b.stamp(mirror, chrome, 2, 1.093 * s, 1.132, 0.888, 0.143, 0.035, 0.064);
      b.stamp(mirror, 0x6a8296, 3, 1.093 * s, 1.166, 0.823, 0.123, 0.062, 0.047, 0, -0.17 * s);
      // Wipers and washer outlets.
      if (s > 0)
        for (const x of [-0.27, 0.654]) {
          const from = face(0.212, x, 0.044),
            to = face(0.201, x - 0.565, 0.044);
          rod(gasket, 5, from, to, 0.009, 0.009, 5, false);
          rod(gasket, 5, from, face(0.16, x - 0.361, 0.042), 0.01, 0.01, 5, false);
        }
    } else {
      box(paint, 0, 1.039 * s, 1.13, 0.889, 0.29, 0.125, 0.121);
    }
  }
  if (near) {
    for (const s of [-1, 1]) {
      const z = s * 0.9 - 0.42;
      rod(gasket, 5, [0, 1.665, z], [0, 1.738, z - 0.058], 0.043, 0.015, 9);
    }
    rod(gasket, 5, [-0.213, 1.65, -1.438], [-0.217, 1.831, -1.552], 0.009, 0.005, 6);
    box(red, 8, 0, 1.525, -1.813, 0.426, 0.027, 0.028, -0.6);
  }
}

function wheels(b, lod) {
  const near = lod === 0,
    far = lod === 2;
  const n = near ? 28 : far ? 8 : 14;
  for (const sign of [-1, 1])
    for (const z of [-axle, axle]) {
      const ring = (x, r) =>
        range(n).map((q) => [sign * x, radius + r * Math.cos(q * tau), z + r * Math.sin(q * tau)]);
      const sideAngle = sign * half;
      const face = (kind, tile, x, r, c = white) =>
        b.disc(c, kind, tile, x * sign, radius, z, r, 0, sideAngle, 0, n);
      if (far) {
        loft(b, [ring(0.76, radius), ring(1.004, radius)], sign < 0, rubber, 4);
        face(4, 10, 1.005, radius);
        face(11, 8, 1.013, 0.257);
        continue;
      }
      // Tread, rolled sidewall and an inset, polished multi-spoke wheel.
      if (near) {
        const tread = range(n);
        loft(
          b,
          tread.map((t) =>
            [0.772, 0.969].map((x, j) => [
              sign * x,
              radius + radius * Math.cos(t * tau),
              z + radius * Math.sin(t * tau),
              j,
              t,
            ]),
          ),
          sign > 0,
          white,
          4,
          11,
        );
        loft(
          b,
          [ring(0.96, 0.377), ring(0.993, 0.365), ring(1.018, 0.328), ring(1.014, 0.254)],
          sign < 0,
          rubber,
          4,
        );
        loft(b, [ring(0.744, 0.268), ring(0.742, 0.338), ring(0.778, 0.377)], sign < 0, rubber, 4);
      } else loft(b, [ring(0.762, radius), ring(0.973, radius), ring(1.014, 0.347)], sign < 0, rubber, 4);
      face(4, 10, 1.02, near ? 0.342 : 0.347);
      if (near) {
        loft(b, [ring(1.013, 0.264), ring(1.032, 0.25), ring(1.022, 0.231)], sign < 0, chrome, 2);
        face(11, 8, 1.026, 0.238);
        for (let i = 0; i < 12; i++) {
          const a = (tau * (i + 0.5)) / 12;
          const v = (ang, r, x) => [sign * x, radius + r * Math.cos(ang), z + r * Math.sin(ang)];
          const pts = [
            v(a - 0.083, 0.076, 1.034),
            v(a - 0.038, 0.221, 1.03),
            v(a + 0.038, 0.221, 1.03),
            v(a + 0.083, 0.076, 1.034),
          ];
          b.quad(chrome, 2, ...(sign > 0 ? pts : pts.reverse()));
        }
        face(2, -1, 1.038, 0.079, alloy);
        face(10, 9, 1.04, 0.061);
      } else face(11, 8, 1.027, 0.253);
      b.disc(rubber, 4, -1, 0.745 * sign, radius, z, 0.344, 0, -sideAngle, 0, n);
    }
}

// A tapered, bright grille with a recessed woven insert. All light housings
// and chrome surrounds follow the same crease as the bonnet shoulders.
function front(b, lod) {
  const near = !lod,
    far = lod === 2;
  const { box, panel, quad } = b;
  const grille = (h, z, w, y, c, k, tile = -1) => {
    quad(c, k, [-w * 0.83, y, z], [w * 0.83, y, z], [w, y + h, z], [-w, y + h, z], tile);
  };
  const surround = (x, y, z, w, h, c, k = 2) => panel(c, k, -1, x, y, z, w, h);
  grille(0.432, 2.759, 0.623, 0.495, chrome, 2);
  grille(0.371, 2.768, 0.574, 0.524, white, 11, 7);
  if (near) {
    // Polished return around the chamfered grille opening.
    const edge = (w, y, z) => [
      [-w * 0.828, y, z],
      [w * 0.828, y, z],
      [w, y + 0.432, z],
      [-w, y + 0.432, z],
      [-w * 0.828, y, z],
    ];
    loft(b, [edge(0.624, 0.495, 2.758), edge(0.637, 0.495, 2.733)], true, alloy, 11);
  }
  if (!far) {
    box(paint, 0, 0, 0.411, 2.739, 1.637, 0.121, 0.073);
    grille(0.119, 2.77, 0.513, 0.246, gasket, 5);
    box(chrome, 2, 0, 0.216, 2.697, 1.52, 0.029, 0.132);
    if (near) {
      for (let i = 0; i < 5; i++) {
        const w = 0.891 + 0.047 * i;
        box(chrome, 2, 0, 0.548 + i * 0.078, 2.777, w, 0.012, 0.012);
      }
      box(alloy, 11, 0, 0.727, 2.777, 0.015, 0.381, 0.019);
      box(chrome, 2, 0, 0.304, 2.778, 0.875, 0.014, 0.015);
      box(chrome, 2, 0, 0.254, 2.778, 0.846, 0.014, 0.015);
      box(chrome, 2, 0, 0.958, 2.75, 0.216, 0.014, 0.021);
    }
    surround(0, 0.392, 2.782, 0.415, 0.202, gasket, 5);
    panel(white, 10, 6, 0, 0.392, 2.788, 0.381, 0.179);
  }
  panel(white, 10, 9, 0, 0.737, 2.79, 0.221, 0.145);
  for (const s of [-1, 1]) {
    surround(s * 0.745, 0.694, 2.751, 0.23, 0.418, chrome);
    panel(white, 7, 4, s * 0.745, 0.694, 2.764, 0.203, 0.406);
    if (far) continue;
    surround(s * 0.695, 0.303, 2.777, 0.212, 0.116, gasket, 5);
    surround(s * 0.695, 0.286, 2.78, 0.209, 0.016, chrome);
    surround(s * 0.824, 0.529, 2.772, 0.026, 0.327, 0xe9fbff, 7);
    surround(s * 0.665, 0.878, 2.768, 0.148, 0.021, white, 7);
    surround(s * 0.738, 0.333, 2.78, 0.087, 0.024, white, 7);
    if (near) {
      // Body-coloured wraparound bumper and a satin lower blade.
      const curve = (h, bias) => [
        [s * 0.744, h, 2.773 + bias],
        [s * (0.832 + bias), h, 2.763 + bias],
        [s * (0.873 + bias), h, 2.72],
        [s * (0.932 + bias), h, 2.615],
        [s * (0.954 + bias), h, 2.472],
      ];
      loft(b, [curve(0.368, 0), curve(0.393, 0.009), curve(0.456, 0.006), curve(0.469, 0)], s < 0);
      loft(b, [curve(0.218, 0), curve(0.246, 0.002), curve(0.368, 0)], s < 0);
      loft(b, [curve(0.205, 0.004), curve(0.229, 0.004)], s < 0, chrome, 2);
      loft(
        b,
        [0.491, 0.895].map((h) => [
          [s * 0.842, h, 2.754],
          [s * 0.863, h, 2.747],
          [s * 0.88, h, 2.714],
          [s * 0.9, h, 2.652],
        ]),
        s < 0,
        alloy,
        11,
      );
      box(alloy, 11, s * 0.762, 0.421, 2.736, 0.203, 0.024, 0.03);
      box(0xff9934, 9, s * 0.9, 0.747, 2.659, 0.03, 0.044, 0.149, 0, s * -0.34);
    }
  }
}

function tail(b, lod) {
  const { box, panel } = b,
    far = lod === 2,
    near = lod === 0;
  panel(chrome, 2, -1, 0, 0.738, -2.728, 1.41, 0.069, 0, Math.PI);
  panel(white, 10, 9, 0, 0.777, -2.752, 0.184, 0.128, 0, Math.PI);
  if (!far) {
    box(paint, 0, 0, 0.367, -2.717, 1.655, 0.181, 0.107);
    box(chrome, 2, 0, 0.432, -2.774, 1.693, 0.021, 0.014);
    box(gasket, 5, 0, 0.588, -2.717, 0.576, 0.25, 0.041);
    panel(white, 10, 6, 0, 0.588, -2.741, 0.386, 0.19, 0, Math.PI);
    box(chrome, 2, 0, 0.946, -2.715, 1.37, 0.022, 0.029);
    box(gasket, 5, 0, 0.278, -2.739, 1.703, 0.081, 0.088);
  }
  for (const s of [-1, 1]) {
    const x = s * 0.79;
    panel(alloy, 11, -1, x, 0.712, -2.718, 0.184, 0.502, 0, Math.PI);
    panel(white, 8, 5, x, 0.712, -2.723, 0.167, 0.488, 0, Math.PI);
    if (far) continue;
    box(chrome, 2, s * 0.572, 0.29, -2.77, 0.27, 0.091, 0.033);
    panel(gasket, 5, -1, s * 0.572, 0.29, -2.791, 0.229, 0.061, 0, Math.PI);
    box(red, 8, s * 0.682, 0.39, -2.773, 0.223, 0.022, 0.016);
    if (near) {
      const strip = (h, off) => [
        [s * 0.793, h, -2.772 - off],
        [s * 0.869, h, -2.756 - off],
        [s * (0.895 + off), h, -2.698],
        [s * (0.94 + off), h, -2.588],
      ];
      loft(b, [strip(0.293, 0), strip(0.318, 0.009), strip(0.438, 0.006), strip(0.46, 0)], s > 0);
      loft(b, [strip(0.421, 0.011), strip(0.442, 0.011)], s > 0, chrome, 2);
      // Wrap each rear lamp lens onto the swept quarter panel.
      const lens = (h, d) => [
        [s * 0.862, h, -2.72 - d],
        [s * (0.89 + d), h, -2.694],
        [s * (0.943 + d), h, -2.555],
      ];
      loft(b, [lens(0.486, 0), lens(0.932, 0)], s > 0, alloy, 11);
      loft(b, [lens(0.503, 0.006), lens(0.915, 0.006)], s > 0, white, 8, 5);
      for (let j = 0; j < 5; j++) box(chrome, 2, s * (0.43 + 0.036 * j), 0.619, -2.729, 0.024, 0.027, 0.023);
      box(alloy, 11, s * 0.555, 0.555, -2.721, 0.128, 0.014, 0.016);
    }
  }
}

function flags(b, lod) {
  for (const s of [-1, 1]) {
    const x = s * 0.827,
      z = 2.416;
    b.rod(alloy, 11, [x, 0.93, z], [x, 1.503, z], 0.009, 0.007, lod ? 4 : 7, false);
    if (!lod) {
      b.rod(gold, 6, [x, 1.503, z], [x, 1.541, z], 0.019, 0.006, 7);
      b.rod(chrome, 2, [x, 0.933, z], [x, 0.999, z], 0.038, 0.018);
    }
    const n = lod ? 3 : 8;
    const stripe = (u, v) => [
      x + s * (u * 0.093 + u * 0.041 * Math.sin(u * 8.91 + v * 0.44 + s)),
      1.29 + v * 0.201 - 0.054 * u + 0.012 * Math.sin(u * 5 + v),
      z - 0.012 - u * (s < 0 ? 0.377 : 0.328),
      u,
      v,
    ];
    const grid = [0, 1].map((v) => range(n).map((u) => stripe(u, v)));
    const tile = s < 0 ? 1 : 3;
    loft(b, grid, false, white, 10, tile);
    loft(b, grid, true, white, 10, tile);
  }
}
