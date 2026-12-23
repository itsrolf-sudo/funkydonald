import * as T from "three";
import { BX, BZ, profile, halfGap, setBreach } from "./bridgeFloor.js";

// Keep the compressed, indexed source mesh. Reorder whole triangles once so
// the undamaged part can be drawn with a single indexed range. Clip the small
// set of crossing triangles, including the heraldry, into light-weight patches.
// Unlike a fragment discard, this changes shadow depth and ray hits as well.
function cut(mesh, layer, falling) {
  const g = mesh.geometry,
    index = g.index.array;
  const { position, normal, color, uv } = g.attributes;
  const m = mesh.matrix;
  const x = (i) => position.getX(i) * m.elements[0] + m.elements[12];
  const vertex = (i) => [
    x(i),
    position.getY(i) * m.elements[5] + m.elements[13],
    position.getZ(i) * m.elements[10] + m.elements[14],
    normal.getX(i),
    normal.getY(i),
    normal.getZ(i),
    uv.getX(i),
    uv.getY(i),
    color.getX(i),
    color.getY(i),
    color.getZ(i),
  ];
  function clip(poly, side, limit) {
    const out = [];
    for (let j = 0; j < poly.length; j++) {
      const a = poly[j],
        b = poly[(j + 1) % poly.length];
      const d = a[0] * side - limit,
        e = b[0] * side - limit;
      if (d >= 0) out.push(a);
      if (d < 0 !== e < 0) {
        const t = d / (d - e);
        out.push(a.map((v, k) => v + t * (b[k] - v)));
      }
    }
    return out;
  }
  const remaining = [],
    center = [],
    removed = [];
  function fan(list, poly) {
    for (let j = 2; j < poly.length; j++)
      list.push(...poly[0], ...poly[j - 1], ...poly[j]);
  }
  let count = 0;
  for (let j = 0; j < index.length; j += 3) {
    const a = index[j],
      b = index[j + 1],
      c = index[j + 2];
    const xa = x(a),
      xb = x(b),
      xc = x(c);
    const lo = Math.min(xa, xb, xc),
      hi = Math.max(xa, xb, xc);
    if (lo >= halfGap || hi <= -halfGap) {
      index[count++] = a;
      index[count++] = b;
      index[count++] = c;
      continue;
    }
    removed.push(a, b, c);
    const poly = [vertex(a), vertex(b), vertex(c)];
    if (hi > halfGap) fan(remaining, clip(poly, 1, halfGap));
    if (lo < -halfGap) fan(remaining, clip(poly, -1, halfGap));
    if (falling) fan(center, clip(clip(poly, 1, -halfGap), -1, -halfGap));
  }
  index.set(removed, count);
  g.index.needsUpdate = true;
  function patch(target, data, dy) {
    if (!data.length) return null;
    const geo = new T.BufferGeometry();
    for (let j = 1; j < data.length; j += 11) data[j] += dy;
    const buf = new T.InterleavedBuffer(new Float32Array(data), 11);
    for (const [name, n, offset] of [
      ["position", 3, 0],
      ["normal", 3, 3],
      ["uv", 2, 6],
      ["color", 3, 8],
    ]) {
      geo.setAttribute(name, new T.InterleavedBufferAttribute(buf, n, offset));
    }
    const section = new T.Mesh(geo, mesh.material);
    section.castShadow = mesh.castShadow;
    section.receiveShadow = true;
    section.visible = target !== layer;
    target.add(section);
    return section;
  }
  const edges = patch(layer, remaining, 0);
  if (falling) patch(falling, center, -11);
  return (active) => {
    g.setDrawRange(0, active ? count : index.length);
    if (edges) edges.visible = active;
  };
}

// Patched limestone in staggered courses, with dark mortar visible in the cut.
function exposedStone(stone) {
  const g = new T.BoxGeometry();
  const white = new Float32Array(g.attributes.position.count * 3).fill(1);
  g.setAttribute("color", new T.BufferAttribute(white, 3));
  const faces = new T.InstancedMesh(g, stone, 96);
  const block = new T.Object3D();
  const tint = new T.Color();
  let n = 0;
  for (const side of [-1, 1]) {
    function add(y, z, w, h, d, c, tilt = 0) {
      block.position.set(
        side * (halfGap + 0.5 * w + (w < 0.04 ? 0.012 : 0.0001)),
        y,
        z,
      );
      block.rotation.set(tilt, 0, 0);
      block.scale.set(w, h, d);
      block.updateMatrix();
      faces.setMatrixAt(n, block.matrix);
      faces.setColorAt(n++, tint.set(c));
    }
    add(10.69, 0, 0.02, 3.02, 6.26, 0x524131);
    for (let j = 0; j < 5; j++) {
      const cols = 5 + (j % 2),
        w = 6.44 / cols;
      for (let k = 0; k < cols; k++) {
        const seed = 17 * j + 3 * k + side;
        add(
          9.49 + 0.607 * j,
          (k + 0.5 - cols * 0.5) * w,
          0.21,
          0.591,
          w - 0.016,
          [0x977761, 0xa48973, 0x846751][(j + k) % 3],
          0.022 * Math.sin(seed),
        );
      }
    }
    for (const s of [-1, 1]) {
      add(12.64, s * 2.91, 0.16, 0.9, 0.65, 0x967962);
      add(13.19, s * 2.91, 0.15, 0.23, 0.86, 0xc9af8b);
    }
  }
  faces.count = n;
  faces.receiveShadow = true;
  return faces;
}

function damage(scene, layers, stone, instrument) {
  const center = new T.Group(),
    cutouts = [],
    root = new T.Group();
  root.position.set(BX, 0, BZ);
  root.add(center);
  const faces = exposedStone(stone);
  root.add(faces);
  for (const layer of layers) {
    const originals = [];
    layer.traverse((mesh) => {
      if (mesh.isMesh) originals.push(mesh);
    });
    for (const mesh of originals) {
      mesh.updateMatrix();
      cutouts.push(cut(mesh, layer, layer === layers[1] ? center : null));
    }
  }
  const hazard = new T.InstancedMesh(
    new T.BoxGeometry(),
    instrument(new T.MeshStandardMaterial({ roughness: 0.85 })),
    72,
  );
  const block = new T.Object3D(),
    tint = new T.Color();
  let n = 0;
  for (const side of [-1, 1]) {
    const x = side * (halfGap + 0.62);
    for (let j = 0; j < 15; j++) {
      block.position.set(x, profile(x) + 0.014, (j - 7) * 0.296);
      block.rotation.set(
        0,
        0,
        Math.atan(-0.57334 * Math.sin((x * Math.PI) / 40)),
      );
      block.rotateY(0.42 * side);
      block.scale.set(0.34, 0.014, 0.263);
      block.updateMatrix();
      hazard.setMatrixAt(n, block.matrix);
      hazard.setColorAt(n++, tint.set(j % 2 ? 0x2c2723 : 0xf6be36));
    }
  }
  const painted = n;
  // The prefailure fissures lie between the warning lines. They leave with
  // the central voussoir when the bridge opens.
  for (const side of [-1, 1]) {
    let last = side * 0.7;
    for (let j = 0; j < 20; j++) {
      const x = side * (0.62 + 0.155 * Math.sin(17 * j + side));
      const mid = (x + last) / 2;
      block.position.set(mid, profile(mid) + 0.004, (j - 9.5) * 0.226);
      block.rotation.set(
        0,
        0,
        Math.atan(-0.57334 * Math.sin((mid * Math.PI) / 40)),
      );
      block.rotateY(Math.atan2(x - last, 0.226));
      block.scale.set(0.038, 0.013, Math.hypot(0.226, x - last) + 0.021);
      block.updateMatrix();
      hazard.setMatrixAt(n, block.matrix);
      hazard.setColorAt(n++, tint.set(0x241912));
      last = x;
    }
  }
  hazard.count = n;
  hazard.receiveShadow = true;
  root.add(hazard);
  const debris = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.28, 0),
    instrument(
      new T.MeshStandardMaterial({ color: 0xa38a73, roughness: 0.89 }),
    ),
    31,
  );
  debris.frustumCulled = false;
  root.add(debris);
  const spray = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.095, 0),
    instrument(
      new T.MeshStandardMaterial({ color: 0xdaf4f5, roughness: 0.29 }),
    ),
    48,
  );
  spray.frustumCulled = false;
  root.add(spray);
  root.visible = false;
  scene.add(root);
  let broken = false,
    start = 0;
  return (open, t, d2, neglected) => {
    if (broken !== open) {
      broken = open;
      for (const change of cutouts) change(open);
      setBreach(open);
      start = t;
    }
    const age = t - start;
    root.visible = neglected && d2 < 540 ** 2;
    hazard.visible = neglected && d2 < 75 ** 2;
    hazard.count = open ? painted : n;
    faces.visible = open;
    center.visible = open && age < 1.49;
    debris.visible = open && age < 1.86;
    spray.visible = open && age > 1.13 && age < 2.42;
    if (spray.visible) {
      for (let i = 0; i < spray.count; i++) {
        const a = Math.min(1, Math.max(0, (age - 1.13 - 0.012 * i) * 1.4));
        const r = 0.73 + 2.14 * a,
          theta = i * 2.39996;
        block.position.set(
          r * Math.cos(theta),
          1.58 + a * (1 - a) * (3.1 + 5 * Math.sin(i) ** 2),
          r * 1.53 * Math.sin(theta),
        );
        block.scale.setScalar(0.16 + 1.08 * (1 - a));
        block.scale.y *= 1.58;
        block.updateMatrix();
        spray.setMatrixAt(i, block.matrix);
      }
      spray.instanceMatrix.needsUpdate = true;
    }
    if (center.visible) {
      center.position.set(0, 11 - 5.72 * age * age, 0);
      center.rotation.set(0.32 * age, 0.06 * age, 0.09 * age);
    }
    if (debris.visible) {
      for (let i = 0; i < debris.count; i++) {
        const a = Math.max(0, age - i * 0.009);
        block.position.set(
          0.63 * Math.sin(i * 2.78) + a * Math.sin(3.2 * i) * 0.35,
          11.77 +
            1.67 * Math.cos(i) +
            a * (1.4 * Math.sin(i) + 0.44) -
            5.85 * a * a,
          (3.24 + 1.4 * a) * Math.sin(i * 1.24),
        );
        block.rotation.set(i + a * 3, 2 * i - a * 4, a * 5);
        block.scale.setScalar(0.31 + 0.5 * Math.abs(Math.sin(i * 32)));
        block.updateMatrix();
        debris.setMatrixAt(i, block.matrix);
      }
      debris.instanceMatrix.needsUpdate = true;
    }
  };
}
export async function bridge(scene, loader, texture, instrument) {
  const [distant, close, map, relief, heraldry] = await Promise.all([
    loader.loadAsync("assets/bridge-far.glb"),
    loader.loadAsync("assets/bridge.glb"),
    texture("limestone.webp", true, true),
    texture("limestone-n.webp", false, true),
    texture("heraldry.webp", true),
  ]);
  // The armorial UVs follow the glTF convention. Stone uses repeating world UVs.
  heraldry.flipY = false;
  heraldry.anisotropy = 4;
  const stone = instrument(
    new T.MeshStandardMaterial({
      map,
      normalMap: relief,
      normalScale: new T.Vector2(0.77, 0.77),
      vertexColors: true,
      roughness: 0.83,
    }),
    "bridgeStone",
  );
  const arms = instrument(
    new T.MeshStandardMaterial({
      map: heraldry,
      roughness: 0.43,
      metalness: 0.29,
    }),
    "bridgeArms",
  );
  const layers = [distant.scene, close.scene];
  for (const layer of layers) {
    layer.position.set(BX, 0, BZ);
    layer.traverse((mesh) => {
      if (!mesh.isMesh) return;
      mesh.material = mesh.material.name === "arms" ? arms : stone;
      mesh.receiveShadow = true;
      mesh.castShadow = mesh.material === stone;
    });
    scene.add(layer);
  }
  // Prepare the cut during loading. The approach and collapse only toggle
  // draw ranges and animate the few falling pieces, without mesh allocation.
  const collapse = damage(scene, layers, stone, instrument);
  let near = false,
    opened = false;
  setBreach(false);
  return (camera, s = {}, t = 0) => {
    const d2 = (camera.position.x - BX) ** 2 + (camera.position.z - BZ) ** 2;
    near = d2 < (near ? 61 : 54) ** 2;
    layers[0].visible = !near && d2 < 540 ** 2;
    layers[1].visible = near;
    const audit = s.chapter === 8 && s.phase > 0;
    const neglected = s.bank >= 1e10 || audit;
    // Delay the fall until the bridge is in view along the seal route.
    opened = audit && (opened || d2 < 36 ** 2);
    collapse(opened, t, d2, neglected);
  };
}
