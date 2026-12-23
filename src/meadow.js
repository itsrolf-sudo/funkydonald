import {district} from "./regions.js";
import {riparian} from "./riverbed.js";
import {paved} from "./palaceFloor.js";
import * as T from "three";
import { grassShadowMaterial } from "./light.js";
import { rng, noise, height, smooth } from "./land.js";
const TAU = 2 * Math.PI;
function builder() {
  const p = [],
    c = [],
    idx = [];
  return {
    point(x, y, z, r, g, b) {
      p.push(x, y, z);
      c.push(r, g, b);
      return p.length / 3 - 1;
    },
    tri(a, b, d) {
      idx.push(a, b, d);
    },
    done() {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    },
  };
}
function tuft(seed, tall) {
  const random = rng(seed),
    g = builder();
  for (let j = 0; j < (tall ? 8 : 12); j++) {
    const a = random() * TAU,
      u = Math.cos(a),
      v = Math.sin(a),
      rad = random() * 0.032,
      x = u * rad,
      z = v * rad;
    const w = (0.004 + random() * 0.0074) * (tall ? 0.86 : 1),
      h = (0.038 + random() ** 0.68 * 0.139) * (tall ? 1.65 : 1),
      lean = (0.042 + random() * 0.12) * (tall ? 1.5 : 1),
      twist = (random() - 0.5) * 0.95;
    const hue = random(),
      dry = random() > 0.84;
    let prev = -1;
    for (let i = 0; i < 4; i++) {
      const f = i / 3,
        ww = i === 3 ? w * 0.018 : w * (1 - f * 0.76),
        dx = Math.cos(a + twist * f),
        dz = Math.sin(a + twist * f),
        bx = x + u * lean * f * f,
        bz = z + v * lean * f * f;
      const lit = 0.29 + f * 0.87,
        red = (dry ? 0.32 : 0.105 + 0.075 * hue) * lit,
        green = (dry ? 0.255 : 0.15 + 0.08 * hue) * lit,
        blue = (dry ? 0.076 : 0.028 + 0.02 * hue) * lit;
      const l = g.point(
        bx - dz * ww,
        h * f * (1 - 0.28 * f),
        bz + dx * ww,
        red * 0.88,
        green * 0.9,
        blue * 0.89,
      );
      const rr = g.point(
        bx + dz * ww,
        h * f * (1 - 0.28 * f),
        bz - dx * ww,
        red * 1.09,
        green * 1.08,
        blue,
      );
      if (i) {
        g.tri(prev, l, prev + 1);
        g.tri(l, rr, prev + 1);
      }
      prev = l;
    }
  }
  return g.done();
}
function wildflowers(seed, distant = false) {
  const g = builder(),
    rand = rng(seed);
  const vertex = (p, color) => g.point(p.x, p.y, p.z, ...color);
  const stalk = [0.095, 0.157, 0.024],
    bract = [0.19, 0.24, 0.04];
  function stem(a, b, radius) {
    const rings = [a, b].map((p, j) =>
      Array.from({ length: 3 }, (_, k) => {
        const angle = (k * TAU) / 3,
          r = radius * (1 - 0.32 * j);
        return g.point(
          p.x + r * Math.cos(angle),
          p.y,
          p.z + r * Math.sin(angle),
          ...stalk,
        );
      }),
    );
    for (let k = 0; k < 3; k++) {
      const next = (k + 1) % 3;
      g.tri(rings[0][k], rings[1][k], rings[0][next]);
      g.tri(rings[0][next], rings[1][k], rings[1][next]);
    }
  }
  function head(p, radius, angle, bud) {
    const axis = new T.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const tangent = new T.Vector3(-axis.z, 0, axis.x);
    const tilt = 0.2 + rand() * 0.65;
    axis.multiplyScalar(Math.cos(tilt)).y = Math.sin(tilt);
    const top = vertex(
      p.clone().add(new T.Vector3(0, radius * 0.24, 0)),
      [0.95, 0.56, 0.045],
    );
    const base = vertex(
      p.clone().sub(new T.Vector3(0, radius * 0.33, 0)),
      bract,
    );
    const rays = bud ? 5 : distant ? 8 : 19;
    const point = (angle, length, lift, color) => {
      const v = p
        .clone()
        .addScaledVector(axis, Math.cos(angle) * length * radius)
        .addScaledVector(tangent, Math.sin(angle) * length * radius);
      v.y += lift * radius;
      return vertex(v, color);
    };
    const ring = Array.from({ length: rays }, (_, i) =>
      point(
        (i * TAU) / rays,
        bud ? 0.6 : 0.32,
        0,
        bud ? bract : [0.78, 0.37 + 0.12 * rand(), 0.024],
      ),
    );
    for (let i = 0; i < rays; i++) {
      const a = (i * TAU) / rays,
        b = ((i + 1) * TAU) / rays,
        next = ring[(i + 1) % rays];
      g.tri(top, next, ring[i]);
      g.tri(base, ring[i], next);
      if (bud) continue;
      const length = 0.84 + 0.2 * rand(),
        curl = 0.04 + rand() * 0.19;
      const l = point(a + 0.03, length, curl, [0.88, 0.74, 0.69]);
      const r = point(
        b - 0.05,
        length + 0.02,
        curl + 0.025,
        [0.98, 0.94, 0.84],
      );
      g.tri(ring[i], next, l);
      g.tri(next, r, l);
    }
  }
  for (let i = 0; i < 2; i++) {
    const angle = rand() * TAU + i * 2.4;
    const dir = new T.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const root = dir.clone().multiplyScalar(0.022);
    const h = 0.19 + rand() * 0.15;
    const fork = root.clone().addScaledVector(dir, 0.036);
    fork.y = h * 0.68;
    stem(root, fork, 0.002);
    for (let k = 0; k < 3; k++) {
      const a = angle + k * 2.4,
        origin = root.clone().lerp(fork, 0.18 + k * 0.24);
      const length = 0.049 + 0.035 * rand(),
        width = 0.011 - 0.001 * k;
      const leaf = (f, w, y, color) =>
        g.point(
          origin.x + Math.cos(a) * length * f - Math.sin(a) * w,
          origin.y + y,
          origin.z + Math.sin(a) * length * f + Math.cos(a) * w,
          ...color,
        );
      const b = vertex(origin, stalk),
        mid = leaf(0.52, 0, 0.016, [0.25, 0.32, 0.065]);
      const left = leaf(0.46, width, 0.009, [0.09, 0.16, 0.019]),
        right = leaf(0.55, -width, 0.012, bract);
      const tip = leaf(1, 0, 0.035, [0.21, 0.28, 0.049]);
      g.tri(b, mid, left);
      g.tri(left, mid, tip);
      g.tri(b, right, mid);
      g.tri(mid, right, tip);
    }
    for (let k = 0; k < 3; k++) {
      const a = angle + k * 2.4,
        spread = 0.028 + rand() * 0.037;
      const p = fork
        .clone()
        .add(
          new T.Vector3(
            Math.cos(a) * spread,
            h * (0.17 + 0.19 * rand()),
            Math.sin(a) * spread,
          ),
        );
      stem(fork, p, 0.00135);
      head(p, k === 2 ? 0.006 : 0.011 + rand() * 0.005, a, k === 2);
    }
  }
  return g.done();
}

function seedheads(seed) {
  const rand = rng(seed),
    g = builder();
  const count = 3;
  for (let j = 0; j < count; j++) {
    const a = rand() * TAU,
      dx = Math.cos(a),
      dz = Math.sin(a),
      h = (0.11 + rand() * 0.15) * 1.5,
      bx = dx * (0.018 + rand() * 0.045),
      bz = dz * (0.02 + rand() * 0.041);
    let prev = [];
    for (let k = 0; k < 4; k++) {
      let f = k / 3,
        ring = [];
      for (let i = 0; i < 3; i++) {
        let th = (i * TAU) / 3;
        ring.push(
          g.point(
            bx * f * f + Math.cos(th) * 0.0016,
            h * f,
            bz * f * f + Math.sin(th) * 0.0016,
            0.109,
            0.166,
            0.039,
          ),
        );
      }
      if (k)
        for (let i = 0; i < 3; i++) {
          g.tri(prev[i], ring[i], prev[(i + 1) % 3]);
          g.tri(ring[i], ring[(i + 1) % 3], prev[(i + 1) % 3]);
        }
      prev = ring;
    }
    for (let k = 0; k < 3; k++) {
      const th = rand() * TAU,
        ux = Math.cos(th),
        uz = Math.sin(th),
        y = h * (0.18 + k * 0.15),
        x = bx * (y / h) ** 2,
        z = bz * (y / h) ** 2;
      const b = g.point(x, y, z, 0.047, 0.09, 0.02),
        l = g.point(
          x + ux * 0.019 - uz * 0.005,
          y + 0.014,
          z + uz * 0.019 + ux * 0.005,
          0.13,
          0.19,
          0.025,
        ),
        r = g.point(
          x + ux * 0.019 + uz * 0.006,
          y + 0.016,
          z + uz * 0.019 - ux * 0.006,
          0.16,
          0.21,
          0.04,
        ),
        tip = g.point(
          x + ux * 0.051,
          y + 0.032,
          z + uz * 0.051,
          0.18,
          0.2,
          0.04,
        );
      g.tri(b, l, r);
      g.tri(l, tip, r);
    }
    for (let k = 0; k < 12; k++) {
      const th = k * 2.4,
        y = h - 0.06 + k * 0.005,
        x = bx + Math.cos(th) * 0.004,
        z = bz + Math.sin(th) * 0.004;
      let i = g.point(x - 0.002, y, z, 0.23, 0.16, 0.048),
        m = g.point(x + 0.003, y + 0.004, z, 0.42, 0.31, 0.12),
        e = g.point(
          x + Math.cos(th) * 0.009,
          y + 0.017,
          z + Math.sin(th) * 0.009,
          0.65,
          0.51,
          0.22,
        );
      g.tri(i, m, e);
    }
  }
  return g.done();
}
function shortSward() {
  const r = rng(6378),
    g = builder();
  for (let j = 0; j < 150; j++) {
    const radius = Math.sqrt(r()) * 0.205,
      angle = r() * TAU,
      x = Math.cos(angle) * radius,
      z = Math.sin(angle) * radius;
    const t = r() * TAU,
      dx = Math.cos(t),
      dz = Math.sin(t),
      h = 0.028 + r() * 0.066,
      w = 0.0017 + r() * 0.0028,
      lean = 0.016 + r() * 0.059;
    const k = 0.63 + r() * 0.82,
      straw = r() < 0.097;
    const tint = straw
      ? [0.27 * k, 0.232 * k, 0.071 * k]
      : [0.108 * k, 0.154 * k, 0.034 * k];
    const vertex = (xx, yy, zz, light) =>
      g.point(xx, yy, zz, tint[0] * light, tint[1] * light, tint[2] * light);
    const a = vertex(x - dz * w, 0, z + dx * w, 0.29),
      b = vertex(x + dz * w, 0, z - dx * w, 0.35);
    const m = vertex(
      x + dx * lean * 0.37 - dz * w * 0.69,
      h * 0.66,
      z + dz * lean * 0.37 + dx * w * 0.69,
      0.83,
    );
    const n = vertex(
      x + dx * lean * 0.37 + dz * w * 0.69,
      h * 0.66,
      z + dz * lean * 0.37 - dx * w * 0.69,
      0.95,
    );
    const tip = vertex(x + dx * lean, h * 0.93, z + dz * lean, 1.24);
    g.tri(a, m, b);
    g.tri(b, m, n);
    g.tri(m, tip, n);
  }
  return g.done();
}

export function meadow(scene, instrument, quality) {
  const depth = grassShadowMaterial();
  const grassMat = instrument(
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.9,
    }),
    "grass",
  );
  const floraMat = instrument(
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.8,
    }),
    "flower",
  );
  const meshes = [
    tuft(117, false),
    tuft(237, true),
    wildflowers(91),
    seedheads(301),
    shortSward(),
  ];
  const distantBlooms = wildflowers(91, true);
  const cache = new Map(),
    dummy = new T.Object3D(),
    cell = 6;
  let previous = "",
    preset = quality;
  function tile(ix, iz, lod) {
    const r = rng(((ix + 193) * 73856093) ^ ((iz - 52) * 19349663)),
      g = new T.Group(),
      x0 = ix * cell,
      z0 = iz * cell;
    const density = [1, 0.42, 0.115][lod],
      counts = [
        Math.round(960 * density * preset.grass),
        Math.round(185 * density * preset.grass),
        Math.round(26 * density),
        Math.round(29 * density),
        Math.round(
          (lod === 0 ? 675 : lod === 1 ? 190 : 33) * Math.sqrt(preset.grass),
        ),
      ];
    for (let type = 0; type < 5; type++) {
      let m = new T.InstancedMesh(
        type === 2 && lod > 0 ? distantBlooms : meshes[type],
        type < 2 || type === 4 ? grassMat : floraMat,
        counts[type],
      );
      let used = 0;
      m.receiveShadow = true;
      m.castShadow = lod === 0 && type < 4;
      m.customDepthMaterial = depth;
      for (let i = 0; i < counts[type]; i++) {
        let x = x0 + r() * cell,
          z = z0 + r() * cell,
          patch =
            noise(x * 0.36 + 3, z * 0.36) * 0.7 + noise(x * 1.3, z * 1.3) * 0.3;
        const mod = 0.69 + patch * 0.75;
        if (type === 2 && patch < 0.38) continue;
        let scale = (0.55 + r() * 0.83) * mod * (1 + lod * 0.31),
          hscale = 0.65 + r() * 0.71;
        if (type === 4) {
          scale = (0.83 + r() * 0.45) * (1 + lod * 0.44);
          hscale = 0.84 + r() * 0.45;
        }
        if(district(x,z)>=0||paved(x,z)||riparian(x,z,.11))continue;
        const foot = Math.min(1, Math.hypot(x, z) * 1.25 + 0.33);
        dummy.position.set(x, height(x, z) - 0.012, z);
        dummy.rotation.set((r() - 0.5) * 0.12, r() * TAU, (r() - 0.5) * 0.12);
        dummy.scale.set(scale, scale * hscale * foot, scale);
        dummy.updateMatrix();
        m.setMatrixAt(used, dummy.matrix);
        let brightness = 0.71 + r() * 0.38;
        m.setColorAt(
          used,
          new T.Color(
            brightness * (0.95 + patch * 0.16),
            brightness,
            brightness * (0.76 + 0.2 * r()),
          ),
        );
        used++;
      }
      m.count = used;
      m.computeBoundingSphere();
      g.add(m);
    }
    scene.add(g);
    return g;
  }
  function remove(g) {
    scene.remove(g);
    g.children.forEach((c) => c.dispose());
  }
  function update(x, z, force = false) {
    let tx = Math.floor(x / cell),
      tz = Math.floor(z / cell),
      id = tx + "," + tz;
    if (id === previous && !force) return;
    previous = id;
    let needed = new Set();
    for (let iz = tz - 4; iz <= tz + 4; iz++)
      for (let ix = tx - 4; ix <= tx + 4; ix++) {
        let d = Math.hypot(ix - tx, iz - tz);
        if (d > 4.7) continue;
        let lod = d < 1.8 ? 0 : d < 3.2 ? 1 : 2,
          k = ix + "/" + iz + "/" + lod;
        needed.add(k);
        if (!cache.has(k)) cache.set(k, tile(ix, iz, lod));
      }
    for (const [k, g] of cache)
      if (!needed.has(k)) {
        remove(g);
        cache.delete(k);
      }
  }
  function setQuality(p) {
    preset = p;
    for (const g of cache.values()) remove(g);
    cache.clear();
    previous = "";
  }
  // Close flower clusters at the frame edges remain authored landmarks during exploration.
  const extras = new T.InstancedMesh(meshes[2], floraMat, 82),
    r = rng(452);
  let j = 0;
  for (let k = 0; k < 9; k++) {
    let x = [-1.5, 1.04, 1.74, -2.15, 0.99, -0.94, 2.13, -3.02, 2.4][k],
      z = [1.51, 1.16, 1.62, 0.47, 1.99, 1.98, 0.42, -1.5, -0.9][k];
    for (let i = 0; i < 9; i++) {
      let px = x + (r() - 0.5) * 0.45,
        pz = z + (r() - 0.5) * 0.4;
      dummy.position.set(px, height(px, pz), pz);
      dummy.rotation.set(0, r() * TAU, 0);
      dummy.scale.setScalar(0.69 + r() * 0.68);
      dummy.updateMatrix();
      extras.setMatrixAt(j++, dummy.matrix);
    }
  }
  extras.count = j;
  extras.receiveShadow = true;
  extras.castShadow = true;
  scene.add(extras);
  return { update, setQuality };
}
