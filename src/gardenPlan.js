// Coordinates in metres from the centres of the two residences. The same
// layout is used to bake the hardscape, ground occlusion and pools of light.
export function gardenPlan(dc) {
  const paths = [],
    beds = [],
    rails = [],
    trees = [],
    lanterns = [],
    pots = [],
    forms = [],
    benches = [],
    springs = [],
    uplights = [],
    palms = [];
  const rect = (x, z, w, d, kind = "stone", corner = 0) =>
    paths.push([kind, x, z, w, d, corner]);
  const plaza = (x, z, r) => rect(x, z, 2 * r, 2 * r, "round", r);
  const light = (x, z, h = 2.54) => lanterns.push([x, z, h]);
  const pot = (x, z, size = 1) => pots.push([x, z, size]);
  const form = (x, z, h = 1.7, r = 0.51) => forms.push([x, z, h, r]);
  function border(x, z, w, d, flowers, h = 0.86, hedge = 0) {
    beds.push([x, z, w, d, flowers, h]);
    if (hedge) {
      const offset = hedge < 0 ? -1 : 1;
      if (w > d)
        rails.push([
          x,
          z + (offset * (d - 0.31)) / 2,
          w,
          0.34,
          Math.abs(hedge),
        ]);
      else
        rails.push([
          x + (offset * (w - 0.31)) / 2,
          z,
          0.34,
          d,
          Math.abs(hedge),
        ]);
    }
  }
  function spring(x, z, r) {
    springs.push([x, z, r]);
    plaza(x, z, r + 1.64);
  }
  if (dc) {
    // The cherry walk and double rose parterres flank the portico.
    rect(0, 15.2, 45, 4.24, "drive", 0.48);
    rect(0, 13.43, 5.27, 4.52, "stone", 0.1);
    rect(0, 20.52, 2.66, 8.97);
    rect(-3.55, 21.16, 2.05, 7.36, "stone", 0.55);
    rect(0, -12.72, 34, 2.26, "stone", 0.56);
    rect(0, -21.65, 3.28, 18.65);
    rect(0, -30.99, 36.8, 2.46);
    rect(0, -20.5, 25.7, 1.85, "stone", 0.36);
    rect(0, -22.82, 24.1, 17.4, "ring", 5.7);
    spring(0, 20.98, 2.45);
    spring(18, -31, 2.45);
    // Keep the two ends of the broadcast view framed by blossom.
    trees.push([-11.68, 18.24, 6.94, 14], [14.29, 23.07, 7.38, 14]);
    border(6.82, 23.57, 4.81, 1.88, [0, 1, 3, 2], 0.75, -0.29);
    border(-8.05, 22.07, 3.88, 1.77, [1, 0, 2], 0.81, -0.34);
    for (const s of [-1, 1]) {
      rect(s * 18.11, 1.07, 2.27, 29.33, "stone", 0.45);
      rect(s * 11.33, -21.89, 1.71, 17.26, "stone", 0.53);
      rect(s * 7.11, 20.98, 8.5, 1.53, "stone", 0.43);
      const a = 10.82 * s;
      border(a, 11.19, 7.86, 3.13, [0, 1, 0, 1, 2], 0.94, 0.46);
      rails.push([a, 9.79, 7.86, 0.33, 0.46]);
      for (const k of [-1, 1]) {
        rails.push([a + k * 3.77, 11.2, 0.33, 2.66, 0.46]);
        form(a + k * 3.43, 11.18, 1.99, 0.52);
        uplights.push([a + k * 3.43, 10.13, 1.06]);
      }
      border(s * 19.44, 11.96, 5.01, 1.6, [1, 2, 3], 0.77, 0.31);
      trees.push([s * 20.55, 10.55, 5.54, 14]);
      form(s * 6.85, 12.37, 1.35, 0.44);
      light(s * 5.38, 12.88, 2.83);
      light(s * 15.82, 12.84);
      light(s * 4.61, 18.11, 2.21);
      light(s * 19.52, -3.27);
      light(s * 8.61, -13.94);
      light(s * 10.07, -24.1);
      uplights.push(
        [s * 2.27, 9.62, 1.29],
        [s * 4.25, 12.41, 1.16],
        [s * 11.32, -9.44, 1.21],
        [s * 3.97, -10.51, 1.04],
      );
      // Low crescent beds leave the fountain trail and press positions free.
      border(s * 13.76, 22.87, 7.87, 1.58, [1, 0, 2, 3], 0.76, -0.32);
      border(s * 19.24, 19.84, 4.17, 3.14, [11, 1, 2], 1.18, -0.42);
      trees.push([s * 19.77, 20.34, 6.56, 13]);
      if (s < 0) trees.push([-15.12, 22.92, 4.77, 14]);
      for (const z of [-17.02, -24.25]) {
        const h = z < -20 ? 1.08 : 0.86;
        border(s * 6.22, z, 6.79, 3.1, [0, 1, 2, 3, 0], h, 0.42);
        rails.push([s * 6.22, z - 1.41, 6.79, 0.31, 0.42]);
        for (const k of [-1, 1]) {
          rails.push([s * 6.22 + k * 3.25, z, 0.31, 2.57, 0.42]);
          form(s * 6.22 + k * 2.95, z, 1.18, 0.53);
        }
        form(s * 6.22, z, 2.24, 0.67);
        uplights.push([s * 6.22, z, 0.73]);
      }
      for (const z of [-27.37, -14.49]) {
        pot(s * 2.55, z, 0.9);
        light(s * 2.67, z - 0.86, 2.22);
      }
      benches.push([s * 6.53, -19.21, 0], [s * 6.51, -22, Math.PI]);
      for (const z of [-25.22, -17.04]) {
        trees.push([s * 15.14, z, z < -20 ? 5.72 : 5.33, 14]);
        border(s * 15.14, z, 4.95, 2.5, [11, 3, 2, 8], 1.16, -0.39);
      }
      for (const z of [6.87, -6.74]) {
        if (s < 0 && z < 0) continue;
        border(s * 20.94, z, 2.34, 5.76, [0, 2, 1, 11], 1.02, -s * 0.43);
        trees.push([s * 21.37, z, 5.9, 13]);
        benches.push([s * 19.34, z, (-s * Math.PI) / 2]);
      }
      border(s * 16.49, 5.43, 0.88, 5.86, [8, 1, 2], 0.88, s * 0.37);
      if (s > 0)
        border(s * 16.49, -5.43, 0.88, 5.86, [8, 1, 2], 0.88, s * 0.37);
      for (const x of [6, 16]) {
        trees.push([s * x, -36.32, 6.71, 13]);
        border(s * x, -36.32, 6.17, 2.4, [11, 2, 3], 1.25, 0.48);
      }
    }
    for (const k of [-1, 1]) light(18 + 3.2 * k, -34.31);
  } else {
    // The axis of the Palm Beach court is kept clear from gate to ballroom.
    rect(0, 23.21, 11.98, 21.43, "terrace", 0.58);
    rect(0, 15.17, 46.4, 5.79, "terrace", 0.52);
    rect(0, -16.11, 14.12, 8.34, "terrace", 0.44);
    rect(0, -23.25, 5.26, 7.53, "terrace", 0.31);
    rect(0, -14.62, 47.18, 2.64, "sand", 0.75);
    rect(0, -24.91, 49.65, 1.69, "sand", 0.57);
    rect(0, 24.08, 50.79, 2.89, "sand", 0.3);
    rect(-26.81, 1.3, 2.26, 48.7, "sand", 0.82);
    rect(26, 0, 2.38, 49.27, "sand", 0.65);
    rect(-23.38, -20.22, 8.89, 2.85, "sand", 0.5);
    rect(-23.38, 15.23, 8.89, 3.13, "sand", 0.43);
    rect(0, 19.14, 7.25, 7.25, "compass", 3.62);
    rect(0, -16.54, 4.8, 4.8, "compass", 2.4);
    spring(-27, -0.4, 3.16);
    for (const s of [-1, 1]) {
      spring(s * 15, 24.08, 1.55);
      for (const z of [19.94, 28.24]) {
        border(
          15 * s,
          z,
          14.83,
          1.65,
          [4, 5, 6, 7, 9, 5],
          1.29,
          z < 24 ? 0.62 : -0.62,
        );
        for (const x of [8.14, 21.89]) form(s * x, z, 1.58, 0.57);
      }
      for (const z of [18, 23.4, 28.8]) {
        palms.push([s * 6.87, z]);
        border(s * 6.92, z, 1.72, 2.46, [7, 4, 9, 10], 0.84);
        uplights.push([s * 6.87, z, 0.96]);
        light(s * 6.07, z + 1.12, 1.34);
      }
      for (const x of [12.31, 21.71]) {
        palms.push([s * x, 16]);
        border(s * x, 16, 2.61, 1.77, [7, 9, 5], 0.94);
        uplights.push([s * x, 16, 1.04]);
      }
      for (const z of [-19, -9, 7]) {
        palms.push([s * 24.12, z]);
        border(s * 24.12, z, 2.15, 3.3, [7, 6, 4, 5], 1.44);
        uplights.push([s * 24.12, z, 1.12]);
      }
      for (const x of [8.09, 12.01, 16.67, 19.35]) {
        border(s * x, 12.94, 2.72, 1.24, [7, 4, 5, 9], 0.98);
        border(s * x, -12.87, 2.72, 1.1, [6, 4, 7, 5], 1.14);
      }
      for (const x of [6.4, 13.91, 20.63]) {
        uplights.push([s * x, 12.94, 1.25], [s * x, -12.92, 1.23]);
      }
      pot(s * 2.68, 15.17, 1.01);
      pot(s * 1.92, -13.29, 1.12);
      for (const x of [7.37, 15.31, 19.57]) form(s * x, 13.08, 2.07, 0.51);
      light(s * 6.8, -15.76, 2.34);
      light(s * 3.62, -21.31, 1.83);
      light(s * 20.25, 25.9, 2.12);
      benches.push([s * 19.65, 26.75, Math.PI], [s * 10.38, 21.4, 0]);
      for (const z of [-23.6, 21.41, 26.72]) {
        border(s * 21.95, z, 2.21, 1.91, [7, 5, 6, 9], 1.22);
      }
      for (const x of [3.58, 21.8]) uplights.push([s * x, 31.41, 1.18]);
      border(s * 5.64, -21.96, 3.84, 2.91, [4, 5, 9, 7], 1.03, -0.52);
      form(s * 5.86, -21.87, 2.18, 0.69);
      border(s * 22.03, 1.59, 1.29, 16.76, [6, 5, 7, 8], 1.32, s * 0.45);
      light(s * 22.98, 3.32, 1.9);
    }
    for (const z of [-22, -14, 0, 11, 21, 28]) palms.push([31, z]);
    for (const z of [-6.23, 5.38]) {
      benches.push([-28.18, z, Math.PI * 0.5]);
      light(-25.12, z, 2.31);
      border(-30.18, z, 3.11, 3.11, [6, 7, 4, 10, 5], 1.5);
      form(-30.41, z, 2.33, 0.68);
    }
    for (const z of [-12.1, 12.64]) {
      border(-29.16, z, 2.03, 6.42, [5, 6, 9, 4], 1.53, 0.53);
      border(27.2, z, 1.52, 6.38, [5, 7, 9, 4], 1.25, -0.52);
      light(-28.15, z);
      light(25.21, z);
    }
  }
  return {
    paths,
    beds,
    rails,
    trees,
    lanterns,
    pots,
    forms,
    benches,
    springs,
    uplights,
    palms,
  };
}
