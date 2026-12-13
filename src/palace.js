import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  scale,
  X,
  Z,
  deck,
  front,
  tread,
  rise,
  steps,
  foot,
} from "./palaceFloor.js";

// Follow both the vertical faces and horizontal treads, rolling the textile
// over each nose. Separate strips let the metallic thread catch the light.
function runner(gilt) {
  const profile = [[0, 0.035]];
  for (let i = 0; i <= steps; i++) {
    const z = front + tread * i,
      y = -rise * i;
    for (let k = 0; k <= 5; k++) {
      const a = (k * Math.PI) / 10;
      profile.push([
        z - 0.034 + 0.065 * Math.sin(a),
        y - 0.03 + 0.065 * Math.cos(a),
      ]);
    }
    for (let k = 0; k <= 4; k++) {
      const a = (k * Math.PI) / 8;
      profile.push([
        z + 0.073 - 0.042 * Math.cos(a),
        y - rise + 0.077 - 0.042 * Math.sin(a),
      ]);
    }
  }
  profile.push([foot + 0.24, -1.605], [foot + 0.42, -1.66]);
  const p = [],
    uv = [],
    idx = [],
    colors = [];
  const strips = gilt
    ? [
        [-1.39, -1.31],
        [-1.278, -1.26],
        [1.26, 1.278],
        [1.31, 1.39],
      ]
    : [[-1.39, 1.39]];
  for (const [l, r] of strips) {
    for (let j = 0; j < profile.length; j++) {
      const [z, y] = profile[j],
        k = p.length / 3;
      const recess = j > 0 && (j - 1) % 11 >= 6 ? 0.69 : 1;
      for (const x of [l, r]) {
        p.push(x, y + (gilt ? 0.007 : 0), z + (gilt ? 0.006 : 0));
        uv.push((x + 1.4) / 2.8, j / (profile.length - 1));
        colors.push(recess, recess, recess);
      }
      if (j) idx.push(k - 2, k, k + 1, k - 2, k + 1, k - 1);
    }
  }
  const g = new T.BufferGeometry();
  for (const [key, a, n] of [
    ["position", p, 3],
    ["color", colors, 3],
    ["uv", uv, 2],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(a, n));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const posts = [-1, 1].flatMap((s) => [
  [s * 4.61, -1.99],
  [s * 4.61, 0],
  [s * 4.61, 1.99],
  [s * 3.27, 1.99],
]);
export async function palace(scene, loader, texLoad, instrument) {
  const [near, far, map, normalMap] = await Promise.all([
    loader.loadAsync("assets/royal.glb"),
    loader.loadAsync("assets/royal-far.glb"),
    texLoad("royal-color.webp", true),
    texLoad("royal-surface.webp"),
  ]);
  map.anisotropy = normalMap.anisotropy = 4;
  const root = new T.Group();
  root.scale.setScalar(scale);
  root.position.set(X, deck, Z);
  const materials = {};
  const palette = {
    gold: 0xffbd47,
    velvet: 0xc30722,
    stone: 0xd1bda4,
    cloth: 0xffffff,
  };
  for (const [kind, color] of Object.entries(palette)) {
    const metal = kind === "gold";
    const mat = new T.MeshStandardMaterial({
      color,
      map,
      normalMap,
      metalness: metal ? 0.83 : 0,
      vertexColors: true,
      normalScale: new T.Vector2().setScalar(metal ? 0.31 : 0.74),
    });
    if (metal) {
      mat.envMap = scene.environment;
      mat.envMapIntensity = 1.46;
    }

    materials[kind] = instrument(mat, "royal_" + kind);
  }
  function prepare(g, kind) {
    const tile = Object.keys(palette).indexOf(kind);
    const uv = g.attributes.uv;
    // Convert imported coordinates to normalized atlas space.
    const coords = new Float32Array(uv.count * 2);
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i);
      // Bevelled extrusions use object-space UVs; allow them to repeat.
      coords[2 * i] =
        (tile % 2) * 0.5 +
        0.009 +
        (u < 0 || u > 1 ? u - Math.floor(u) : u) * 0.482;
      coords[2 * i + 1] =
        (tile < 2 ? 0.5 : 0) +
        0.009 +
        (v < 0 || v > 1 ? v - Math.floor(v) : v) * 0.482;
    }
    g.setAttribute("uv", new T.BufferAttribute(coords, 2));
    if (!g.attributes.color)
      g.setAttribute(
        "color",
        new T.BufferAttribute(new Float32Array(uv.count * 3).fill(1), 3),
      );
    return g;
  }
  const layers = [near, far].map(({ scene: model }) => {
    const group = new T.Group();
    root.add(group);
    for (const kind of Object.keys(palette)) {
      const source = model.getObjectByName("main_" + kind);
      const mesh = new T.Mesh(prepare(source.geometry, kind), materials[kind]);
      mesh.receiveShadow = true;
      // A single merged depth proxy handles both levels.
      mesh.castShadow = false;
      group.add(mesh);
    }
    return group;
  });
  // A low-detail depth pass avoids drawing the sculpted frame in both cascades.
  const proxyGeometry = mergeGeometries(
    layers[1].children.map(({ geometry: g }) => {
      const geom = new T.BufferGeometry();
      geom.setAttribute("position", g.attributes.position);
      geom.setIndex(g.index);
      return geom;
    }),
  );
  const proxy = new T.Mesh(
    proxyGeometry,
    new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  );
  proxy.castShadow = true;
  root.add(proxy);
  const matrix = new T.Matrix4(),
    q = new T.Quaternion();
  const instances = (name, kind, entries) => {
    const mesh = new T.InstancedMesh(
      prepare(near.scene.getObjectByName(name).geometry, kind),
      materials[kind],
      entries.length,
    );
    entries.forEach(([x, y, z, w = 1, h = 1, d = 1, angle = 0], i) => {
      q.setFromAxisAngle(new T.Vector3(1, 0, 0), angle);
      mesh.setMatrixAt(
        i,
        matrix.compose(new T.Vector3(x, y, z), q, new T.Vector3(w, h, d)),
      );
      if (kind === "stone")
        mesh.setColorAt(
          i,
          new T.Color().setScalar(0.82 + 0.15 * Math.cos(i * 4.81)),
        );
    });
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };
  const postsMesh = instances(
    "post_gold",
    "gold",
    posts.map(([x, z]) => [x, 0, z]),
  );
  const blocks = [];
  for (let row = 0; row < 4; row++) {
    const n = row % 2 ? 6 : 5,
      h = row === 0 ? 0.28 : 0.55,
      w = (row === 0 ? 10 : 9.87) / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 3; j++)
        blocks.push([
          (i + 0.5 - n / 2) * w,
          row === 0 ? -0.14 : -0.28 - (row - 0.5) * h,
          ((j - 1) * 5.2) / 3,
          w - 0.006,
          h,
          5.2 / 3 - 0.005,
        ]);
  }
  for (let i = 1; i <= steps; i++) {
    const z = front + (i - 0.5) * tread,
      H = 1.94 - i * rise;
    for (let j = -1; j <= 1; j++)
      blocks.push([j * 1.69, -rise * i - H / 2, z, 1.686, H, tread]);
    for (const s of [-1, 1])
      blocks.push([
        2.68 * s,
        -rise * i - H / 2 + 0.082,
        z,
        0.353,
        H + 0.164,
        tread,
      ]);
  }
  for (const s of [-1, 1])
    blocks.push([
      2.68 * s,
      (-rise * steps) / 2 + 0.092,
      front + (tread * steps) / 2,
      0.373,
      0.166,
      Math.hypot(tread, rise) * steps,
      Math.atan2(rise, tread),
    ]);
  blocks.push([0, -rise * 7 - 0.096, foot + 0.114, 2.74, 0.188, 0.254]);
  const masonry = instances("block_stone", "stone", blocks);
  for (const gilt of [false, true]) {
    const kind = gilt ? "gold" : "velvet";
    const cloth = new T.Mesh(prepare(runner(gilt), kind), materials[kind]);
    cloth.receiveShadow = true;
    root.add(cloth);
  }
  // Contact darkening beneath broad objects and turned brass feet.
  const feet = [
    [1.77, -0.44, 5, 4.35],
    [-2.67, -0.96, 4.15, 4.15],
    ...posts.map(([x, z]) => [x, z, 0.92, 0.92]),
  ];
  const ao = new T.InstancedMesh(
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;void main(){vec2 b=abs(p);gl_FragColor=vec4(.035,.013,.006,.65*(1.-smoothstep(.245,.5,max(b.x,b.y)+.07*length(p))));}`,
    }),
    feet.length,
  );
  feet.forEach(([x, z, w, d], i) =>
    ao.setMatrixAt(i, matrix.makeScale(w, 1, d).setPosition(x, 0.012, z)),
  );
  root.add(ao);
  const obstacles = [];
  function solid(x, z, r, h) {
    obstacles.push({
      x: x * scale + X,
      y: deck,
      z: z * scale + Z,
      r: r * scale,
      h: h * scale,
      tree: true,
    });
  }
  for (const [x, z] of posts) solid(x, z, 0.18, 2);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1])
      solid(-2.67 + s * 0.66, -0.96 + t * 0.66, 0.72, 7.36);
    for (const z of [-1.37, -0.46, 0.46])
      solid(1.77 + 1.03 * s, z, 0.96, z < 0 ? 6.86 : 3.36);
  }
  solid(1.77, -1, 0.92, 7.8);
  solid(1.77, 0.48, 0.89, 2.54);
  scene.add(root);
  return {
    obstacles,
    update(camera) {
      const d = camera.position.distanceTo(root.position);
      root.visible = d < 235;
      layers[0].visible = d < 51;
      layers[1].visible = d >= 51;
      proxy.visible = d < 83;
      masonry.castShadow = postsMesh.castShadow = ao.visible = d < 64;
    },
  };
}
