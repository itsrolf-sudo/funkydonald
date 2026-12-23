import {district} from "./regions.js";
import {riparian} from "./riverbed.js";
import {approach} from "./bridgeFloor.js";
import * as T from "three";
import { height, rng, smooth } from "./land.js";
import { visitTrees } from "./trees.js";
import spots from "./spots.json";

const tau = Math.PI * 2;
// One indexed surface per LOD. The crown is mapped as a disc, so the
// ivory patches keep their relief through the polar seam and the apex.
function geometry(lod) {
  const xyz = [],
    uv = [],
    rgb = [],
    ix = [],
    seams = [];
  const sides = [96, 32, 12][lod],
    rings = [29, 10, 5][lod];
  function strip(n, rows, fn) {
    for (let row = 0; row <= rows; row++) {
      const first = xyz.length / 3;
      for (let i = 0; i <= n; i++) {
        const a = (i * tau) / n;
        const [r, h, u, v, shade] = fn(a, row, i / n);
        const k = xyz.length / 3;
        const bend = Math.min(1, Math.max(0, h / 0.68));
        xyz.push(
          Math.cos(a) * r + 0.061 * bend * bend,
          h,
          Math.sin(a) * r * 0.962 + 0.014 * bend,
        );
        uv.push(u / 2048, 1 - v / 2048);
        rgb.push(shade, shade, shade);
        if (i && row) ix.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1);
      }
      seams.push([first, first + n]);
    }
  }
  const wave = (a) =>
    0.017 * Math.sin(3 * a) +
    0.011 * Math.sin(5 * a + 1) +
    0.006 * Math.cos(9 * a);
  const lip = (a) =>
    0.034 * Math.cos(a) + 0.008 * Math.cos(4 * a) + 0.003 * Math.sin(9 * a);
  const relief = spots.map(([x, y, s, k, a]) => [
    x,
    y,
    s,
    k,
    Math.cos(a),
    Math.sin(a),
  ]);
  strip(sides, rings, (a, j) => {
    const t = j / rings,
      theta = t * 1.96,
      x = t * Math.cos(a),
      z = t * Math.sin(a);
    let raised = 0;
    if (!lod)
      for (const [cx, cz, s, k, c, b] of relief) {
        const dx = x - cx,
          dz = z - cz;
        if (Math.abs(dx) > s * k || Math.abs(dz) > s * k) continue;
        const d =
          ((dx * c + dz * b) ** 2 + ((dx * b - dz * c) / k) ** 2) / (s * s);
        if (d < 1) raised = 0.011 * Math.sqrt(1 - d);
      }
    const r = (0.505 + wave(a) * t + raised) * Math.sin(theta);
    const h = 0.7 + (0.3 + raised) * Math.cos(theta) + lip(a) * Math.sin(theta);
    return [r, h, 672 + x * 641, 672 + z * 641, 1 - 0.26 * smooth(0.84, 1, t)];
  });
  // Carry the cap profile into the gill edge and tuck the center into the stalk.
  const ribs = [192, 32, 12][lod];
  strip(ribs, lod === 0 ? 5 : 3, (a, j, u) => {
    const t = j / (lod === 0 ? 5 : 3);
    const r = (0.505 + wave(a)) * Math.sin(1.96) * (1 - t) + 0.075 * t;
    const h =
      (0.7 + 0.3 * Math.cos(1.96) + lip(a) * Math.sin(1.96)) * (1 - t) +
      0.685 * t -
      0.031 * Math.sin(Math.PI * t) +
      (lod ? 0 : 0.008 * Math.cos(96 * a) * Math.sin(Math.PI * t));
    return [
      r,
      h,
      12 + 2024 * u,
      1364 + 661 * (1 - t),
      0.54 + 0.39 * Math.sin(Math.PI * t),
    ];
  });
  const stem =
    lod === 2
      ? [
          [0.09, 0.7],
          [0.105, 0.39],
          [0.153, 0.09],
          [0.134, -0.12],
        ]
      : [
          [0.095, 0.71],
          [0.09, 0.6],
          [0.1, 0.48],
          [0.107, 0.41],
          [0.116, 0.32],
          [0.14, 0.2],
          [0.15, 0.1],
          [0.146, 0.03],
          [0.126, -0.13],
        ];
  strip([56, 24, 10][lod], stem.length - 1, (a, j, u) => {
    const [r, h] = stem[j];
    const occlusion =
      0.38 +
      0.59 * smooth(0.01, 0.19, h) * (1 - smooth(0.46, 0.66, h)) -
      0.28 * Math.exp(-(((h - 0.4) / 0.045) ** 2));
    return [
      r * (1 + wave(a) + 0.013 * Math.cos(13 * a)),
      h,
      1360 + 670 * u,
      22 + 1290 * Math.min(1, 1 - h / 0.76),
      occlusion,
    ];
  });
  if (lod < 2) {
    const skirt = [
      [0.086, 0.61],
      [0.109, 0.531],
      [0.147, 0.45],
      [0.168, 0.421],
      [0.162, 0.41],
      [0.092, 0.444],
    ];
    strip(lod ? 40 : 128, skirt.length - 1, (a, j, u) => {
      const [r, h] = skirt[j],
        f = Math.sin(17 * a + 0.8 * Math.sin(5 * a)),
        k = Math.min(j / 3, 1);
      return [
        r + 0.008 * f * k,
        h + k * (0.011 * f + 0.013 * Math.sin(3 * a)),
        1360 + 670 * u,
        164 + j * 136,
        0.83 + 0.14 * f - (j >= 4 ? 0.35 : 0),
      ];
    });
  }
  const g = new T.BufferGeometry();
  g.setIndex(ix);
  for (const [name, data, n] of [
    ["position", xyz, 3],
    ["uv", uv, 2],
    ["color", rgb, 3],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(data, n));
  g.computeVertexNormals();
  const normals = g.attributes.normal,
    v = new T.Vector3(),
    w = v.clone();
  for (const [a, b] of seams) {
    v.fromBufferAttribute(normals, a)
      .add(w.fromBufferAttribute(normals, b))
      .normalize();
    for (const i of [a, b]) normals.setXYZ(i, v.x, v.y, v.z);
  }
  for (let i = 0; i <= sides; i++) normals.setXYZ(i, 0, 1, 0);
  return g;
}

const glades = [
  [-6.6, -10, 5.6],
  [-5.5, -9.05, 2.1],
  [23, -46, 11.4],
  [-11, 17, 7.2],
  [-9.5, 16.5, 2.6],
];
const cell = 31;
export function mushrooms(scene, instrument, map, normalMap, rocks, camera) {
  map.anisotropy = normalMap.anisotropy = 4;
  const mat = instrument(
    new T.MeshStandardMaterial({
      map,
      normalMap,
      vertexColors: true,
      roughness: 0.61,
    }),
    "amanita",
  );
  const layers = [0, 1, 2].map((i) => {
    const mesh = new T.InstancedMesh(geometry(i), mat, [96, 240, 650][i]);
    mesh.count = 0;
    mesh.castShadow = i < 2;
    mesh.receiveShadow = i < 2;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
    return mesh;
  });
  const nearby = [],
    obstacles = [],
    chunks = new Map(),
    oaks = [],
    dummy = new T.Object3D(),
    tint = new T.Color();
  // A small soft footprint grounds the stem even outside the shadow cascades.
  const shade = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p; void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;void main(){gl_FragColor=vec4(.017,.013,.003,.68*(1.-smoothstep(.13,.49,length(p))));}`,
    }),
    96,
  );
  scene.add(shade);
  function chunk(a, b) {
    const list = [];
    function plant(x, z, h) {
    if(district(x,z,2)>=0||approach(x,z)||riparian(x,z,1.4))return;
      h *= 0.5;
      if (
        oaks.some(
          (t) => (t.x - x) ** 2 + (t.z - z) ** 2 < (t.r + 0.36 * h + 0.65) ** 2,
        ) ||
        rocks.some(
          (t) => (t.x - x) ** 2 + (t.z - z) ** 2 < (t.r + 0.18 * h + 0.3) ** 2,
        )
      )
        return;
      const y = height(x, z),
        seed = rng(Math.round(x * 5917 + z * 1379));
      const width = h * (0.8 + seed() * 0.34);
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, seed() * tau, 0);
      dummy.scale.set(width, h, width * (0.9 + seed() * 0.17));
      dummy.updateMatrix();
      const matrix = dummy.matrix.clone();
      const tiltX = height(x - 0.5, z) - height(x + 0.5, z),
        tiltZ = height(x, z - 0.5) - height(x, z + 0.5);
      dummy.position.y += 0.038;
      dummy.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(tiltX, 1, tiltZ).normalize(),
      );
      dummy.scale.setScalar(width * 0.74);
      dummy.updateMatrix();
      list.push({
        x,
        y,
        z,
        h,
        width,
        matrix,
        base: dummy.matrix.clone(),
        t: seed(),
      });
    }
    for (const [x, z, h] of glades)
      if (Math.floor(x / cell) === a && Math.floor(z / cell) === b)
        plant(x, z, h);
    const r = rng(Math.imul(a + 473, 73856093) ^ Math.imul(b - 71, 19349663));
    const x = (a + 0.21 + 0.58 * r()) * cell,
      z = (b + 0.21 + 0.58 * r()) * cell;
    if (x * x + z * z > 53 ** 2 && r() > 0.81) {
      const h = 2.9 + 10 * r() ** 2.1;
      plant(x, z, h);
      const dir = r() * tau,
        n = Math.floor(r() * 3.7);
      for (let i = 0; i < n; i++) {
        const d = h * (0.53 + r() * 0.22) + 0.7;
        plant(
          x + d * Math.sin(dir + i * 1.47),
          z + d * Math.cos(dir + i * 1.47),
          h * (0.2 + 0.32 * r()),
        );
      }
    }
    return list;
  }
  const frustum = new T.Frustum(),
    vp = new T.Matrix4(),
    sphere = new T.Sphere(),
    lastRotation = new T.Quaternion();
  let px = Infinity,
    pz = Infinity,
    cx = Infinity,
    cz = Infinity,
    aspect = 0;
  function update(x, z) {
    if (
      (x - px) ** 2 + (z - pz) ** 2 < 2.25 &&
      lastRotation.angleTo(camera.quaternion) < 0.095 &&
      aspect === camera.aspect
    )
      return;
    px = x;
    pz = z;
    aspect = camera.aspect;
    lastRotation.copy(camera.quaternion);
    const a = Math.floor(x / cell),
      b = Math.floor(z / cell);
    if (cx !== a || cz !== b) {
      cx = a;
      cz = b;
      oaks.length = 0;
      visitTrees(x, z, (x, z, s) => oaks.push({ x, z, r: 0.48 * s }), 10);
      for (const [key, c] of chunks)
        if (Math.abs(c.i - a) > 7 || Math.abs(c.j - b) > 7) chunks.delete(key);
      for (let i = a - 7; i <= a + 7; i++)
        for (let j = b - 7; j <= b + 7; j++) {
          const key = i + "/" + j;
          if (!chunks.has(key)) chunks.set(key, { i, j, list: chunk(i, j) });
        }
    }
    frustum.setFromProjectionMatrix(
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    nearby.length = obstacles.length = shade.count = 0;
    for (const m of layers) m.count = 0;
    for (const { list } of chunks.values())
      for (const f of list) {
        const { x: mx, y, z: mz, h, width } = f,
          d = Math.hypot(mx - x, mz - z);
        if (d > 201 || d > 61 * h) continue;
        if (d < 35)
          nearby.push({ x: mx, z: mz, r: h < 3 ? 0.48 * width : 0.16 * width });
        if (d < 17) {
          obstacles.push({
            x: mx,
            y: y - 0.25,
            z: mz,
            r: 0.15 * width,
            h: h + 0.25,
            tree: true,
          });
          if (h < 3.3)
            obstacles.push({
              x: mx,
              y: y + 0.55 * h,
              z: mz,
              r: 0.47 * width,
              h: h * 0.41,
            });
        }
        if (d > 32) {
          sphere.center.set(mx, y + h * 0.5, mz);
          sphere.radius = 0.8 * h + 5 + d * 0.14;
          if (!frustum.intersectsSphere(sphere)) continue;
        }
        const lod = d < Math.min(21, 3.5 * h) ? 0 : d < 32 ? 1 : 2;
        const mesh = layers[lod];
        if (mesh.count >= mesh.instanceMatrix.count) continue;
        mesh.setMatrixAt(mesh.count, f.matrix);
        mesh.setColorAt(
          mesh.count++,
          tint.setRGB(0.89 + 0.19 * f.t, 0.84 + 0.18 * f.t, 0.78 + 0.19 * f.t),
        );
        if (d < 28 && shade.count < 96)
          shade.setMatrixAt(shade.count++, f.base);
      }
    for (const mesh of [...layers, shade]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }
  update(0, 0);
  function overlaps(x, z) {
    for (const { list } of chunks.values())
      for (const m of list)
        if ((x - m.x) ** 2 + (z - m.z) ** 2 < (1.2 + m.width * 0.56) ** 2)
          return true;
    return false;
  }
  return { update, nearby, obstacles, overlaps };
}
