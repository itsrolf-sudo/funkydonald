import { createCivic } from "./civic.js";
import { demonstration } from "./protest.js";
import { reception } from "./receptions.js";
import { fleet, westPad } from "./fleet.js";
// Washington, the Mall and the Exchange share one small painted detail atlas.
// Heights below are measured from the plaza. Only physical walls and furnishings
// go into the collision list. Cornices, panel mouldings and artwork stay visual.
import * as T from "three";
import { collection, museumUV } from "./collection.js";
import { gardens } from "./gardens.js";
import {
  landmarkVisibility,
  optimizeShaftShadows,
} from "./landmarkVisibility.js";
import { architecturalMaterial } from "./architecture.js";
const TAU = Math.PI * 2;
const ivory = 0xfffbef,
  stone = 0xe8e4d9,
  trim = 0xb5ae96,
  wood = 0x753c26,
  walnut = 0x452116,
  gold = 0xe8ae50,
  red = 0x9a2332,
  navy = 0x13284a,
  blue = 0x26497a,
  glass = 0x244056,
  black = 0x181c23,
  sage = 0x374f23;
export function washington(scene, instrument, camera) {
  const walls = [],
    points = {
      start: [56, -109.1],
      desk: [56, -112.8],
      exit: [56, -95],
      capitol: [99, -126],
      market: [102, -95],
      marketRun: [
        [93, -94.5],
        [97, -91.75],
        [101, -95],
        [105, -91.75],
        [109, -95],
        [112, -91.75],
      ],
      budgets: [
        [41.1, -115.65],
        [48, -109],
        [65, -110],
        [70, -115],
        [41, -101.5],
        [69, -101.5],
        [74, -106],
        [106, -126],
        [112, -98],
      ],
    };
  const group = new T.Group();
  group.position.y = 2;
  group.name = "Capital district";
  scene.add(group);
  const paint = collection.value;
  const plaster = instrument(
    new T.MeshStandardMaterial({ roughness: 0.78 }),
    "dcStone",
  );
  const bronze = instrument(
    new T.MeshStandardMaterial({
      metalness: 0.54,
      roughness: 0.33,
      envMap: scene.environment || null,
    }),
    "dcMetal",
  );
  const painted = instrument(
    new T.MeshStandardMaterial({
      map: paint,
      side: T.DoubleSide,
      roughness: 0.62,
    }),
    "dcArt",
  );
  painted.userData.museumArt = true;
  const indoor = architecturalMaterial(instrument, "dcRoom");
  const facade = architecturalMaterial(instrument, "dcFacade");
  const unitBox = new T.BoxGeometry(),
    ball = new T.SphereGeometry(0.5, 8, 5);
  // Share the side seam and triangulate each flat cap from its perimeter.
  // Keep a separate ring for the hard edge, with no duplicate cap centres.
  function turned(n, top) {
    const p = [],
      normals = [],
      indices = [];
    for (let i = 0; i < n; i++) {
      const sn = Math.sin((i * TAU) / n),
        cs = Math.cos((i * TAU) / n);
      const slope = 0.5 - top;
      const r = 1 / Math.hypot(1, slope);
      p.push(
        0.5 * sn,
        -0.5,
        0.5 * cs,
        top * sn,
        0.5,
        top * cs,
        0.5 * sn,
        -0.5,
        0.5 * cs,
        top * sn,
        0.5,
        top * cs,
      );
      for (let k = 0; k < 2; k++) normals.push(sn * r, slope * r, cs * r);
      normals.push(0, -1, 0, 0, 1, 0);
      const a = 4 * i,
        b = 4 * ((i + 1) % n);
      indices.push(a, b, a + 1, b, b + 1, a + 1);
      if (i > 0 && i < n - 1) indices.push(2, b + 2, a + 2, 3, a + 3, b + 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    g.setIndex(indices);
    return g;
  }
  const post = turned(9, 0.5),
    conic = turned(14, 0.43);
  const plane = new T.PlaneGeometry(),
    saucer = new T.CircleGeometry(0.5, 18),
    circle = new T.CircleGeometry(0.5, 48);
  const gradient = (g) => {
    const p = g.attributes.position,
      v = [];
    for (let i = 0; i < p.count; i++) {
      const c = 0.77 + 0.23 * (p.getY(i) + 0.5);
      v.push(c, c, c);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(v, 3));
  };
  gradient(saucer);
  const crystal = new T.OctahedronGeometry(0.5);
  const blossom = new T.SphereGeometry(0.5, 5, 3);
  // Sewn profile, with a broad rolled welt between the two padded panels.
  // Coincident seam vertices share normals, 48 triangles per cushion.
  function upholstery() {
    const p = [0, -0.542, 0, 0, 0.542, 0],
      normals = [0, -1, 0, 0, 1, 0],
      indices = [];
    for (const [height, radius] of [
      [-0.464, 0.418],
      [0, 0.526],
      [0.464, 0.418],
    ]) {
      for (let j = 0; j < 8; j++) {
        const a = ((j + 0.5) * TAU) / 8;
        const sn = Math.sin(a),
          cs = Math.cos(a);
        const x = Math.sign(sn) * Math.min(Math.abs(sn) * 2.11, 1);
        const z = Math.sign(cs) * Math.min(Math.abs(cs) * 2.11, 1);
        p.push(x * radius, height, z * radius);
        normals.push(
          ...new T.Vector3(sn, height * 3.54, cs).normalize().toArray(),
        );
      }
    }
    for (let i = 0; i < 8; i++) {
      const a = i + 2,
        b = ((i + 1) % 8) + 2;
      indices.push(0, b, a, 1, a + 16, b + 16);
      for (const k of [0, 8])
        indices.push(a + k, b + k, a + 8 + k, b + k, b + 8 + k, a + 8 + k);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    g.setIndex(indices);
    return g;
  }
  const cushion = upholstery();
  [unitBox, ball, post, conic, crystal, blossom, cushion, circle].forEach(
    gradient,
  );
  const shades = new Set([0xffed9f, 0xffebcf, 0xffdf90]);
  function finishFor(c, w, h, d) {
    if (c === gold) return 8;
    if (c === glass) return 3;
    if (c === walnut || c === wood) return 7;
    if (shades.has(c)) return 9;
    if (mat === facade)
      return c === stone && h > 2 && Math.max(w, d) > 3 ? 15 : 20;
    if (c === 0xb67b47) return 16;
    if (c === ivory && h > 4) return 21;
    if (c === stone && h === 0.93) return 18;
    if (c === red || c === blue || c === navy) return h < 0.035 ? 6 : 14;
    return 0;
  }
  // Repeated profiles, tabletops, fabrics and frames share a single draw
  // per shape. Preserve the finish ID across each instance, including gold.
  function instanceShapes(geo, list) {
    const g = new T.BufferGeometry();
    g.index = geo.index;
    Object.assign(g.attributes, geo.attributes);
    // Architectural UVs are generated in world space.
    g.deleteAttribute("uv");
    g.setAttribute(
      "finish",
      new T.InstancedBufferAttribute(
        Uint8Array.from(list, (t) => t[2]),
        1,
      ),
    );
    return g;
  }
  for (const m of [indoor, plaster, bronze]) m.vertexColors = true;
  const batches = [],
    flags = [];
  let bucket, mat, panels, details;
  const dummy = new T.Object3D(),
    color = new T.Color();
  function begin(x, z, range, material = plaster) {
    mat = material;
    panels = { p: [], uv: [], n: [], i: [] };
    details = [];
    bucket = new T.Group();
    bucket.userData = { x, z, range };
    group.add(bucket);
    batches.push(bucket);
  }
  // The stock InstancedMesh accessors assume unnormalized Float32 data.
  // Keep the public accessors in linear colour for the reflection baker.
  function readTint(i, out) {
    out.fromBufferAttribute(this.instanceColor, i);
  }
  function setTint(i, tint) {
    this.instanceColor.setXYZ(i, tint.r, tint.g, tint.b);
  }
  function finish(cast = true) {
    // Combine small runs (lamp finals, window hoods, and individual
    // ornament profiles) into one static mesh. Large runs stay instanced.
    const rare = details.filter(
      ({ geo, m, list }) =>
        (m === indoor || m === facade) &&
        geo !== shaftProfile &&
        (geo.userData.carvedRoll ||
          geo.attributes.position.count * list.length < 1100),
    );
    if (rare.length > 1) {
      const p = [],
        n = [],
        colors = [],
        ids = [],
        tri = [];
      const point = new T.Vector3(),
        nm = new T.Matrix3(),
        tint = new T.Color();
      for (const { geo, list } of rare) {
        const a = geo.attributes;
        for (const [matrix, col, id] of list) {
          const base = ids.length;
          nm.getNormalMatrix(matrix);
          tint.setHex(col);
          for (let k = 0; k < a.position.count; k++) {
            point
              .fromBufferAttribute(a.position, k)
              .applyMatrix4(matrix)
              .toArray(p, p.length);
            point.fromBufferAttribute(a.normal, k).applyNormalMatrix(nm);
            n.push(
              Math.round(point.x * 127),
              Math.round(point.y * 127),
              Math.round(point.z * 127),
            );
            colors.push(
              tint.r * a.color.getX(k),
              tint.g * a.color.getY(k),
              tint.b * a.color.getZ(k),
            );
            ids.push(id);
          }
          if (geo.index) for (const v of geo.index.array) tri.push(base + v);
          else for (let k = 0; k < a.position.count; k++) tri.push(base + k);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("normal", new T.Int8BufferAttribute(n, 3, true));
      // The static ornaments share one normalised colour format.
      // Keep the full dynamic range on instanced woods and leather.
      const rgb = Uint8Array.from(colors, (c) =>
        Math.round(255 * Math.min(c, 1)),
      );
      g.setAttribute("color", new T.BufferAttribute(rgb, 3, true));
      g.setAttribute("finish", new T.Uint8BufferAttribute(ids, 1));
      g.setIndex(tri);
      // Both room and facade use the same world-space finish library.
      const mesh = new T.Mesh(g, facade);
      mesh.name = "Architectural ornaments";
      mesh.receiveShadow = true;
      mesh.userData.caster = mesh.castShadow = cast;
      bucket.add(mesh);
    }
    for (const item of details) {
      if (rare.length > 1 && rare.includes(item)) continue;
      const { geo, m, list } = item;
      const geom =
        m === indoor || m === facade ? instanceShapes(geo, list) : geo;
      const mesh = new T.InstancedMesh(geom, m, list.length);
      if (m === indoor || m === facade) {
        const Tint = m === indoor && geo !== crystal ? Uint16Array : Uint8Array;
        mesh.instanceColor = new T.InstancedBufferAttribute(
          new Tint(list.length * 3),
          3,
          true,
        );
        mesh.getColorAt = readTint;
        mesh.setColorAt = setTint;
      }
      list.forEach(([matrix, col], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color.setHex(col));
      });
      if (cast && m === facade && geo !== shaftProfile)
        optimizeShaftShadows(mesh);
      if (geo === shaftProfile) installPorticoLod(mesh);
      mesh.userData.caster = mesh.castShadow = cast;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      bucket.add(mesh);
    }
    const { p, uv, n, i } = panels;
    if (i.length) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute(
        "normal",
        new T.Int8BufferAttribute(
          Int8Array.from(n, (v) => Math.round(v * 127)),
          3,
          true,
        ),
      );
      g.setAttribute(
        "uv",
        new T.Uint16BufferAttribute(
          Uint16Array.from(uv, (v) => Math.round(v * 65535)),
          2,
          true,
        ),
      );
      g.setIndex(i);
      const mesh = new T.Mesh(g, painted);
      mesh.receiveShadow = true;
      bucket.add(mesh);
    }
    return bucket;
  }
  const obj = (
    geo,
    x,
    y,
    z,
    w,
    h,
    d,
    c,
    ry = 0,
    rz = 0,
    rx = 0,
    kind = finishFor(c, w, h, d),
  ) => {
    if (!(w > 0 && h > 0 && d > 0)) return;
    const m = c === gold && mat !== indoor && mat !== facade ? bronze : mat;
    let set = details.find((b) => b.geo === geo && b.m === m);
    if (!set) details.push((set = { geo, m, list: [] }));
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(rx, ry, rz, "YXZ");
    dummy.updateMatrix();
    set.list.push([dummy.matrix.clone(), c, kind]);
  };
  const box = (...args) => obj(unitBox, ...args);
  // Splayed reveals have a central flat and two sloping returns. Keep
  // the cross-section continuous along the exposed edge. The ends seat
  // inside the adjoining mouldings and the back meets the masonry.
  const bead = new T.PlaneGeometry(1, 1, 3, 1);
  {
    const a = bead.attributes.position;
    const tone = [];
    for (let i = 0; i < a.count; i++) {
      const k = i % 4;
      const light = [0.61, 0.963, 1, 0.62][k];
      a.setXYZ(
        i,
        [-0.5, -0.39, 0.39, 0.5][k],
        a.getY(i),
        k === 1 || k === 2 ? 0.5 : -0.5,
      );
      tone.push(light, light, light);
    }
    bead.computeVertexNormals();
    bead.setAttribute("color", new T.Float32BufferAttribute(tone, 3));
  }
  const fillet = (...a) => obj(bead, ...a);
  // Flat moulding and lead strips share a two-triangle profile. The tapered
  // pins in the room set terminate inside a candle, collar or table top.
  const pin = new T.CylinderGeometry(0.512, 0.429, 1, 5, 1, true);
  gradient(pin);
  gradient(plane);
  const halfPI = Math.PI / 2;
  const relief = (
    x,
    y,
    z,
    w,
    h,
    c,
    yaw = 0,
    roll = 0,
    pitch = 0,
    id = finishFor(c, w, h, 0.03),
  ) => obj(plane, x, y, z, w, h, 1, c, yaw, roll, pitch, id);
  const cyl = (...args) =>
    obj(
      mat === indoor && args[3] < 0.155 && args[4] > args[3] ? pin : post,
      ...args,
    );

  // The small cut brass finials share the faceted crystal casting.
  const orb = (...args) =>
    obj(mat === indoor && args[3] < 0.28 ? crystal : ball, ...args);
  const pad = (...a) => obj(cushion, ...a);
  const gem = (...a) => obj(crystal, ...a);
  const wall = (x, z, w, d, h = 4.9, y = 2) => walls.push({ x, z, w, d, h, y });
  function block(x, z, w, d, h, c) {
    box(x, h / 2, z, w, h, d, c);
    wall(x, z, w, d, h);
  }
  function panel(
    idx,
    x,
    y,
    z,
    w,
    h,
    yaw = 0,
    pitch = 0,
    geo = plane,
    repeatX = 1,
    repeatY = 1,
  ) {
    const { p, n, i, uv } = panels;
    const q = new T.Quaternion().setFromEuler(
      new T.Euler(pitch, yaw, 0, "YXZ"),
    );
    const v = new T.Vector3(),
      normal = new T.Vector3(),
      a = geo.attributes;
    for (let row = 0; row < repeatY; row++)
      for (let col = 0; col < repeatX; col++) {
        const base = p.length / 3;
        for (let j = 0; j < a.position.count; j++) {
          v.fromBufferAttribute(a.position, j);
          v.x = ((v.x + col + 0.5 - repeatX / 2) * w) / repeatX;
          v.y = ((v.y + row + 0.5 - repeatY / 2) * h) / repeatY;
          v.applyQuaternion(q);
          p.push(x + v.x, y + v.y, z + v.z);
          normal
            .fromBufferAttribute(a.normal, j)
            .set(normal.x / w, normal.y / h, normal.z)
            .normalize()
            .applyQuaternion(q);
          n.push(normal.x, normal.y, normal.z);
          uv.push(...museumUV(idx, a.uv.getX(j), a.uv.getY(j)));
        }
        for (const k of geo.index.array) i.push(base + k);
      }
  }
  function column(x, z, h, r) {
    if (mat === facade) {
      obj(shaftProfile, x, 0, z, r * 2, h, r * 2, ivory);
      box(x, 0.07, z, r * 3.18, 0.14, r * 3.18, stone);
      box(x, 0.984 * h, z, r * 2.94, 0.036 * h, r * 2.94, ivory);
      return;
    }
    obj(conic, x, h * 0.49, z, r * 2, h * 0.95, r * 2, ivory);
    for (const [t, wr, hr] of [
      [0.024, 2.75, 0.048],
      [0.065, 2.39, 0.035],
      [0.921, 2.23, 0.03],
      [0.956, 2.4, 0.04],
    ])
      cyl(x, t * h, z, wr * r, h * hr, wr * r, stone);
    box(x, 0.987 * h, z, r * 2.62, h * 0.032, r * 2.62, ivory);
  }
  function nationalFlag(x, y, z, w) {
    const g = new T.PlaneGeometry(w, w * 0.55, 12, 4);
    g.translate(w * 0.5, -w * 0.275, 0);
    const { uv } = g.attributes;
    for (let j = 0; j < uv.count; j++)
      uv.setXY(j, ...museumUV(0, uv.getX(j), uv.getY(j)));
    if (w === 1.42) {
      cyl(x, y - 1.64 * w, z, 0.033 * w, w * 3.4, 0.033 * w, gold);
      orb(x, y + 0.08 * w, z, 0.1 * w, 0.16 * w, 0.1 * w, gold);
      const f = new T.PlaneGeometry(1, 1, 6, 1);
      const { position: p } = f.attributes;
      for (let j = 0; j < p.count; j++) {
        const u = p.getX(j) + 0.5;
        p.setZ(j, 0.18 * u * Math.sin(7 * u + x));
      }
      panel(0, x + w * 0.5, y - w * 0.275, z, w, w * 0.55, 0, 0, f);
      return;
    }
    // Include the maximum excursion of the shader-animated cloth.
    g.computeBoundingSphere();
    g.boundingSphere.radius += 0.162 * w;
    const flag = new T.Mesh(g, painted);
    flag.position.set(x, y, z);
    bucket.add(flag);
    flags.push(flag);
    cyl(x, y - 1.64 * w, z, 0.033 * w, w * 3.4, 0.033 * w, gold);
    orb(x, y + 0.08 * w, z, 0.1 * w, 0.16 * w, 0.1 * w, gold);
  }
  function windowFrame(x, y, z, dir, w = 1.14, h = 2.35) {
    // The glass and the limestone reveal sit against a solid wall.
    // Only the projecting surround needs a return, built in the trim pass.
    const yaw = dir < 0 ? Math.PI : 0;
    relief(x, y, z + dir * 0.057, w + 0.23, h + 0.22, ivory, yaw);
    relief(x, y, z + dir * 0.122, w, h, glass, yaw);
  }
  function pediment(x, y, z, w, dir) {
    const s = new T.Shape();
    s.moveTo(-0.5, 0);
    s.lineTo(0.5, 0);
    s.lineTo(0, 0.17);
    s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
    gradient(g);
    obj(g, x, y, z - 0.28, w, w, 0.56, ivory);
    obj(
      g,
      x,
      y + 0.159,
      z + dir * 0.32 - 0.025,
      w * 0.84,
      w * 0.84,
      0.05,
      stone,
    );
    for (const side of [-1, 1])
      box(
        x + side * w * 0.25,
        y + 0.1 + w * 0.085,
        z,
        w * 0.542,
        0.176,
        0.77,
        ivory,
        0,
        -side * 0.328,
      );
    if (mat !== facade)
      panel(
        1,
        x,
        y + w * 0.074,
        z + dir * 0.39,
        w * 0.084,
        w * 0.084,
        dir === 1 ? 0 : Math.PI,
        0,
        circle,
      );
  }

  // One pre-shaped profiled shaft for every full-height portico column.
  const shaftProfile = new T.LatheGeometry(
    [
      [0.65, 0.014],
      [0.65, 0.038],
      [0.577, 0.049],
      [0.5, 0.06],
      [0.448, 0.92],
      [0.5, 0.927],
      [0.46, 0.939],
      [0.586, 0.96],
      [0.61, 0.98],
    ].map(([r, h]) => new T.Vector2(r, h)),
    12,
  );
  gradient(shaftProfile);
  const tone = shaftProfile.attributes.color;
  for (let j = 0; j < tone.count; j++) {
    const value = [0.61, 0.86, 0.94, 0.77, 0.93, 0.76, 0.59, 0.86, 0.69][j % 9];
    tone.setXYZ(j, value, value, value);
  }
  // A second strip skips the fine capital rings in both shadow maps and
  // beyond the motor court. Share all profile vertices and instance data.
  let porticoLevel;
  function installPorticoLod(mesh) {
    const g = mesh.geometry;
    const indices = Array.from(g.index.array),
      beauty = indices.length;
    for (let i = 0; i < 12; i++) {
      for (const [bottom, top] of [
        [0, 3],
        [3, 4],
        [4, 8],
      ]) {
        const a = 9 * i + bottom,
          b = a + 9,
          c = 9 * i + top,
          d = c + 9;
        indices.push(a, b, c, d, c, b);
      }
    }
    g.setIndex(indices);
    const outline = (g.userData.shadowRange = {
      start: beauty,
      count: indices.length - beauty,
    });
    let far = false,
      enclosed = false;
    mesh.name = "White House portico shafts";
    const compact = () => g.setDrawRange(outline.start, outline.count);
    function select() {
      if (enclosed) g.setDrawRange(0, 0);
      else if (far) compact();
      else g.setDrawRange(0, beauty);
    }
    porticoLevel = (distance2, behindWalls) => {
      const low = distance2 > (far ? 42 : 48) ** 2;
      if (low === far && enclosed === behindWalls) return;
      far = low;
      enclosed = behindWalls;
      select();
    };
    select();
    mesh.onBeforeShadow = compact;
    mesh.onAfterShadow = select;
  }
  // One continuous south balcony and cap. Keep the curve tangent to the
  // rear wall and out of the Oval Office ceiling.
  const terrace = new T.CylinderGeometry(
    0.5,
    0.5,
    1,
    28,
    1,
    false,
    Math.PI / 2,
    Math.PI,
  );
  gradient(terrace);
  // The UV seam on each fan triangle inserts its own centre vertex.
  // The stone has world-space UVs, so share the centres of each cap.
  {
    const index = terrace.index.array;
    const centres = new Map();
    const { position, normal } = terrace.attributes;
    const remap = [],
      order = [];
    for (let i = 0; i < position.count; i++) {
      if (position.getX(i) === 0 && position.getZ(i) === 0) {
        const key = normal.getY(i);
        if (centres.has(key)) {
          remap.push(centres.get(key));
          continue;
        }
        centres.set(key, order.length);
      }
      remap.push(order.length);
      order.push(i);
    }
    for (let i = 0; i < index.length; i++) index[i] = remap[index[i]];
    for (const attr of ["position", "normal", "color"]) {
      const a = terrace.attributes[attr];
      const values = order.flatMap((i) => [a.getX(i), a.getY(i), a.getZ(i)]);
      terrace.setAttribute(attr, new T.Float32BufferAttribute(values, 3));
    }
    terrace.deleteAttribute("uv");
  }
  // North and South porticos, upper residence and both wings.
  begin(56, -108, 244, facade);
  for (const dir of [-1, 1]) {
    const z = -108 + dir * 9;
    for (const s of [-1, 1]) {
      const x = 56 + s * 8.85;
      box(x, 4.17, z, 14.3, 8.34, 0.32, stone);
      wall(x, z, 14.3, 0.32, 7.35);
      box(x, 0.28, z, 14.3, 0.52, 0.45, ivory);
    }
    box(56, 5.97, z, 3.4, 4.7, 0.32, stone);
    if (dir > 0) windowFrame(56, 5.996, z + dir * 0.18, dir, 1.2, 2.126);
    for (const [h, d, c] of [
      [4.13, 0.52, trim],
      [4.29, 0.56, ivory],
      [7.87, 0.53, ivory],
      [8.1, 0.81, ivory],
      [8.38, 0.69, stone],
    ])
      box(56, h, z, 32.4, 0.17, d, c);
    for (let j = -6; j <= 6; j++) {
      if (j === 0) continue;
      windowFrame(56 + 2.4 * j, 2.08, z + dir * 0.18, dir, 1.14, 2.513);
      if (dir > 0 || Math.abs(j) > 2)
        windowFrame(56 + 2.4 * j, 5.996, z + dir * 0.18, dir, 1.2, 2.126);
    }
    for (const side of [-1, 1]) {
      for (const u of [6, 15.63])
        box(56 + side * u, 4.219, z + dir * 0.21, 0.41, 7.45, 0.15, ivory);
    }
  }
  // The office ends at a curved bay, with the garden accessible via both side galleries.
  block(56, -117, 3.41, 0.32, 3.71, stone);
  windowFrame(56, 2.08, -117.18, -1, 1.14, 2.513);
  for (const s of [-1, 1]) {
    const x = 56 + s * 16;
    // Lateral doors line up with the cross-hall.
    box(x, 4.17, -111.98, 0.32, 8.34, 10.04, stone);
    wall(x, -111.98, 0.32, 10.04, 7.39);
    box(x, 4.17, -101.5, 0.32, 8.34, 5, stone);
    wall(x, -101.5, 0.32, 5, 7.39);
    box(x, 5.97, -105.5, 0.32, 4.7, 3, stone);
    for (let j = -3; j <= 3; j++) {
      const z = -108 + j * 2.49;
      if (j !== 1)
        relief(x + s * 0.284, 2.08, z, 1.07, 2.51, glass, s * halfPI);
      relief(x + s * 0.284, 5.996, z, 1.07, 2.126, glass, s * halfPI);
    }
    const wing = 56 + s * 19.3;
    box(wing, 3.64, -105.5, 6.7, 0.4, 6, ivory);
    for (let j = 0; j < 3; j++)
      for (const dir of [-1, 1]) {
        const a = x + s * (1 + 2.3 * j),
          b = -105.5 + dir * 2.62;
        column(a, b, 3.52, 0.16);
        wall(a, b, 0.37, 0.37);
      }
    for (let j = 0; j < 2; j++) {
      const a = 56 + s * (7.7 + j * 5);
      box(a, 9.23, -109, 1.18, 2, 1.02, ivory);
      box(a, 10.16, -109, 1.29, 0.16, 1.14, trim);
      box(a, 10.291, -109, 1.39, 0.12, 1.21, ivory);
    }
  }
  box(56, 4.54, -108, 32.3, 0.18, 18, stone);
  wall(56, -108, 32.3, 18, 3.25, 6.42);
  box(56, 8.22, -108, 32.3, 0.32, 18.41, stone);
  box(56, 8.78, -108, 29.65, 0.86, 15.5, 0xd9d4c9);
  box(56, 9.234, -108, 29.98, 0.13, 15.76, 0x575e62);
  for (let j = 0; j < 6; j++) {
    const x = 50.25 + j * 2.3;
    column(x, -95.81, 7.84, 0.375);
    wall(x, -95.81, 0.69, 0.69, 7);
    const t = (j / 5 - 0.5) * 2.48,
      a = 56 + Math.sin(t) * 5.81,
      b = -117 - Math.cos(t) * 5.81;
    column(a, b, 7.82, 0.333);
    wall(a, b, 0.66, 0.66, 7);
  }
  box(56, 7.89, -97.28, 12.6, 0.51, 4.1, ivory);
  box(56, 8.02, -95.16, 12.91, 0.15, 0.31, trim);
  pediment(56, 8.172, -95.6, 12.6, 1);
  obj(terrace, 56, 7.856, -117, 12.6, 0.61, 12.6, ivory);
  obj(terrace, 56, 8.213, -117, 12.85, 0.16, 12.85, stone);
  obj(terrace, 56, 4.229, -117, 11.54, 0.24, 11.54, ivory);
  // The Yellow Oval Room projects into the South Portico. Five tangent
  // bays follow the curve above the balcony, leaving the path below free.
  function southBow(j, across, y, out, w, h, d, c) {
    const a = 0.319 * j,
      sn = Math.sin(a),
      cs = Math.cos(a);
    const x = 56 + sn * (7.38 + out) + across * cs;
    const z = -111.91 - cs * (7.38 + out) + across * sn;
    if (d) box(x, y, z, w, h, d, c, -a);
    else relief(x, y, z, w, h, c, Math.PI - a);
  }
  for (let j = -2; j <= 2; j++) {
    southBow(j, 0, 5.993, -0.14, 2.435, 3.33, 0.28, ivory);
    southBow(j, 0, 5.859, 0.018, 1.53, 2.833, 0, trim);
    southBow(j, 0, 5.859, 0.034, 1.38, 2.688, 0, glass);
  }
  nationalFlag(56, 14.45, -108, 2.44);
  finish();
  // Shallow relief is culled as a single layer. Keep it out of both
  // shadow cascades, with darker reveals providing local contact.
  begin(56, -108, 70, facade);
  // Fabricate one painted sash and its sandstone surround, repeated
  // across both storeys. All dimensions relative to the glazed opening.
  // The stepped profiles return into the reveal. Shadow lines and
  // reflected light along the inner lips travel with the shaped jambs.
  const sash = new T.BufferGeometry();
  {
    const p = [],
      rgb = [],
      tri = [];
    function mould(u, v, width, height, across, ...section) {
      for (let j = 0; j < section.length; j++) {
        const [offset, depth, shade] = section[j],
          i = p.length / 3;
        const x = u + (across ? 0 : offset),
          y = v + (across ? offset : 0);
        if (across) p.push(x - width / 2, y, depth, x + width / 2, y, depth);
        else p.push(x, y + height / 2, depth, x, y - height / 2, depth);
        for (let k = 0; k < 2; k++)
          rgb.push(shade, shade * 0.982, shade * 0.94);
        if (j) tri.push(i - 2, i - 1, i, i, i - 1, i + 1);
      }
    }
    for (const d of [-1, 1]) {
      mould(
        0.196 * d,
        0,
        0,
        1,
        false,
        [-0.021, 0.039, 0.67],
        [0.021, 0.048, 0.97],
      );
      mould(
        0.62 * d,
        0,
        0,
        1.049,
        false,
        [-0.092, 0.016, 0.19],
        [-0.058, 0.083, 0.98],
        [0.045, 0.083, 0.96],
        [0.095, -0.079, 0.35],
      );
      mould(
        0.46 * d,
        -0.578,
        0.149,
        0,
        true,
        [-0.046, 0.03, 0.31],
        [0.009, 0.134, 0.91],
        [0.042, 0.133, 0.97],
      );
    }
    // The meeting rail casts onto the lower light.
    for (const d of [-1, 0, 1]) {
      const w = d ? 0.009 : 0.015;
      mould(0, 0.25 * d, 1.159, 0, true, [-w, 0.052, 0.68], [w, 0.055, 1]);
    }
    mould(0, 0, 1.135, 0, true, [-0.031, 0.022, 0.16], [-0.015, 0.023, 0.51]);
    mould(
      0,
      -0.56,
      1.412,
      0,
      true,
      [-0.036, 0.021, 0.47],
      [0.024, 0.022, 0.18],
    );
    mould(
      0,
      -0.519,
      1.55,
      0,
      true,
      [-0.027, -0.058, 0.25],
      [-0.019, 0.146, 0.87],
      [0.016, 0.152, 1],
      [0.029, -0.031, 0.83],
    );
    mould(
      0,
      0.493,
      1.16,
      0,
      true,
      [-0.032, 0.027, 0.23],
      [0.018, 0.026, 0.063],
    );
    mould(
      0,
      0.537,
      1.39,
      0,
      true,
      [-0.028, 0.027, 0.44],
      [0.006, 0.082, 0.96],
      [0.025, 0.076, 0.57],
    );
    mould(
      0,
      0.578,
      1.591,
      0,
      true,
      [-0.03, -0.043, 0.19],
      [-0.016, 0.134, 0.85],
      [0.018, 0.134, 1],
      [0.028, -0.021, 0.92],
    );
    mould(0, 0.529, 0.172, 0, true, [-0.037, 0.087, 0.61], [0.033, 0.13, 1]);
    sash.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    sash.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    sash.setIndex(tri);
    sash.computeVertexNormals();
  }
  for (const dir of [-1, 1]) {
    const face = -108 + dir * 9.29;
    for (let i = -6; i <= 6; i++) {
      const x = 56 + i * 2.4;
      for (const [y, h] of [
        [2.08, 2.513],
        [5.996, 2.126],
      ]) {
        if (i === 0 && y < 3 && dir > 0) continue;
        if (dir < 0 && y > 3 && Math.abs(i) <= 2) {
          for (const s of [-1, 1]) {
            southBow(i, s * 0.234, 5.858, 0.066, 0.046, 2.714, 0, ivory);
            southBow(i, s * 0.764, 5.858, 0.065, 0.141, 2.901, 0.17, stone);
          }
          for (let j = -2; j <= 2; j++)
            southBow(
              i,
              0,
              5.858 + j * 0.448,
              0.074,
              1.423,
              j ? 0.041 : 0.079,
              0,
              ivory,
            );
          southBow(i, 0, 7.343, 0.102, 1.923, 0.148, 0.295, ivory);
          southBow(i, 0, 7.451, 0.124, 2.015, 0.063, 0.317, stone);
          continue;
        }
        obj(
          sash,
          x,
          y,
          face,
          y < 3 ? 1 : 1.019,
          h,
          1,
          ivory,
          dir > 0 ? 0 : Math.PI,
        );
      }
      if (Math.abs(i) > 2) {
        if (i % 2) {
          for (const s of [-1, 1])
            fillet(
              x + s * 0.39,
              3.716,
              face,
              0.095,
              0.854,
              0.27,
              ivory,
              dir === 1 ? 0 : Math.PI,
              halfPI - s * dir * 0.28,
            );
        } else {
          // Alternating low segmental and triangular pediments.
          for (let j = -3; j <= 3; j++) {
            const a = j * 0.093;
            fillet(
              x + 2.56 * Math.sin(a),
              1.14 + 2.57 * Math.cos(a),
              face,
              0.119,
              0.247,
              0.253,
              ivory,
              dir === 1 ? 0 : Math.PI,
              halfPI - dir * a,
            );
          }
        }
        for (const s of [-1, 1]) {
          fillet(
            x + s * 0.582,
            3.402,
            face + dir * 0.089,
            0.138,
            0.273,
            0.122,
            ivory,
            dir === 1 ? 0 : Math.PI,
          );
          relief(
            x + s * 0.582,
            3.413,
            face + dir * 0.156,
            0.054,
            0.164,
            trim,
            dir < 0 ? Math.PI : 0,
          );
        }
      }
    }
    // A deep joint under the belt course and a narrow projecting fillet
    // connect the alternating Palladian bays on either side of the bow.
    for (const side of [-1, 1]) {
      const length = dir > 0 ? 16.02 : 10.052;
      const x = 56 + side * (16.02 - 0.5 * length);
      relief(
        x,
        4.021,
        face + 0.017 * dir,
        length,
        0.108,
        0x9c9588,
        dir > 0 ? 0 : Math.PI,
      );
      fillet(
        x,
        4.439,
        face,
        0.082,
        length,
        0.191,
        ivory,
        dir > 0 ? 0 : Math.PI,
        halfPI,
      );
      for (let k = 0; k < 4; k++) {
        const u = 56 + side * 2.4 * (k + 3);
        const a = dir > 0 ? 0 : Math.PI;
        // Under the alternating window heads the recessed field and
        // raised central key read at a distance from the house.
        relief(u, 3.561, face + 0.024 * dir, 1.209, 0.163, 0xc7beaa, a);
        relief(
          u,
          3.558,
          face + 0.073 * dir,
          0.131,
          0.131,
          ivory,
          a,
          Math.PI / 4,
        );
      }
    }
    // The recessed dentil band is at the same depth as the fascia.
    const yaw = dir > 0 ? 0 : Math.PI;
    relief(56, 7.966, face + dir * 0.017, 32.02, 0.143, 0xa9a492, yaw);
    for (let j = -32; j <= 32; j++) {
      const x = 56 + j * 0.493;
      relief(x, 7.957, face + dir * 0.077, 0.205, 0.126, ivory, yaw);
      relief(x, 7.894, face, 0.205, 0.154, stone, 0, 0, halfPI);
    }
    for (const y of [8.446, 8.931])
      box(56, y, face - dir * 0.5, 31.95, 0.094, 0.271, ivory);
    // The attic masks the returns. Set the small balusters further
    // into the rail than the square stone piers at each fifth bay.
    for (let j = -26; j <= 26; j++) {
      const x = 56 + 0.593 * j;
      if (j % 5)
        fillet(x, 8.702, face - dir * 0.51, 0.156, 0.46, 0.17, ivory, yaw);
      else box(x, 8.702, face - dir * 0.5, 0.39, 0.458, 0.211, stone);
    }
  }
  // Attic clerestory and recessed shadow band above the balustrade.
  for (const d of [-1, 1]) {
    box(56, 8.213, -108 + d * 9.213, 32.54, 0.058, 0.373, trim);
    for (let j = -5; j <= 5; j++) {
      if (d === 1 && Math.abs(j) < 3) continue;
      const x = 56 + 2.4 * j;
      box(x, 9.01, -108 + d * 7.792, 0.91, 0.39, 0.123, ivory);
      relief(
        x,
        9.01,
        -108 + d * 7.892,
        0.765,
        0.323,
        glass,
        d > 0 ? 0 : Math.PI,
      );
      for (const c of [-1, 0, 1])
        relief(
          x + c * 0.183,
          9.01,
          -108 + d * 7.912,
          c ? 0.021 : 0.049,
          0.319,
          stone,
          d > 0 ? 0 : Math.PI,
        );
    }
    for (const y of [8.083, 8.429, 8.925])
      box(56 + 16 * d, y, -108, 0.61, 0.123, 18.34, ivory);
    for (let j = -13; j <= 13; j++) {
      const z = -108 + j * 0.667;
      if (j % 4 === 0) box(56 + 16 * d, 8.685, z, 0.417, 0.471, 0.34, stone);
      else fillet(56 + 16 * d, 8.685, z, 0.153, 0.471, 0.29, ivory, d * halfPI);
    }
  }
  // The curved south gallery and the two offset courses of the Truman
  // Balcony. Straight rails are tangent to the arc, with overlapping ends.
  for (let j = -11; j <= 11; j++) {
    const angle = (Math.PI * j) / 23,
      sn = Math.sin(angle),
      cs = -Math.cos(angle);
    const rail = (d, y, w, h, depth, c) =>
      box(56 + d * sn, y, -117 + d * cs, w, h, depth, c, -angle);
    rail(5.345, 4.939, 0.775, 0.091, 0.133, ivory);
    rail(5.345, 4.407, 0.775, 0.071, 0.127, stone);
    for (const u of [-0.032, 0.032]) {
      const a = angle + u;
      box(
        56 + 5.345 * Math.sin(a),
        4.686,
        -117 - 5.345 * Math.cos(a),
        0.101,
        0.48,
        0.098,
        stone,
        -a,
      );
    }
    rail(6.251, 7.712, 0.876, 0.09, 0.192, trim);
    rail(6.226, 8.733, 0.887, 0.096, 0.127, ivory);
    rail(6.226, 8.51, 0.197, 0.411, 0.18, stone);
  }
  // The paired Ionic volutes run back into the abacus. Each roll has
  // a shaded return and a raised spiral curling into the central eye.
  // Bake the spiral's relief and occlusion into the two repeated casts.
  const volute = turned(10, 0.5);
  volute.userData.carvedRoll = true;
  {
    const { position: p, normal: n } = volute.attributes;
    const colors = [];
    for (let j = 0; j < p.count; j++) {
      const v = n.getY(j) > 0.9 ? 0.644 : 0.82;
      colors.push(v, v, v);
    }
    volute.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const spiral = new T.PlaneGeometry(1, 1, 12, 1);
    const pos = spiral.attributes.position,
      tint = [];
    for (let i = 0; i < pos.count; i++) {
      const t = pos.getX(i) + 0.5;
      const a = 0.81 - 2.6 * t * Math.PI;
      const r = 0.422 - 0.34 * t + pos.getY(i) * (0.137 - 0.041 * t);
      pos.setXYZ(
        i,
        r * Math.cos(a),
        0.52 - 0.021 * t + 0.005 * pos.getY(i),
        -r * Math.sin(a),
      );
      const b = i < 13 ? 1 : 0.613;
      tint.push(b, b, b);
    }
    spiral.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
    spiral.computeVertexNormals();
    const n0 = p.count;
    const joined = [
      ...volute.index.array,
      ...spiral.index.array.map((i) => i + n0),
    ];
    for (const key of ["position", "normal", "color"]) {
      const attr = volute.attributes[key];
      volute.setAttribute(
        key,
        new T.Float32BufferAttribute(
          [...attr.array, ...spiral.attributes[key].array],
          3,
        ),
      );
    }
    volute.setIndex(joined);
    volute.deleteAttribute("uv");
  }
  for (let j = 0; j < 6; j++) {
    const a = (j / 5 - 0.5) * 2.48;
    for (const [x, z, yaw] of [
      [50.25 + 2.3 * j, -95.81, 0],
      [56 + Math.sin(a) * 5.81, -117 - Math.cos(a) * 5.81, Math.PI - a],
    ]) {
      for (const s of [-1, 1]) {
        const u = x + 0.319 * s * Math.cos(yaw),
          v = z - 0.319 * s * Math.sin(yaw);
        obj(volute, u, 7.455, v, 0.301, 0.721, 0.301, ivory, yaw, 0, halfPI);
      }
    }
  }
  // Leaf collars and long paired flutes just inside the volutes.
  // Each shallow channel is cut into the neck, below the abacus.
  for (let i = 0; i < 6; i++) {
    const a = (i / 5 - 0.5) * 2.48;
    for (const [x, z, yaw, r] of [
      [50.25 + i * 2.3, -95.81, 0, 0.375],
      [56 + Math.sin(a) * 5.81, -117 - Math.cos(a) * 5.81, Math.PI - a, 0.333],
    ]) {
      for (const sign of [-1, 1]) {
        const t = yaw + sign * 0.415;
        relief(
          x + Math.sin(t) * r * 0.979,
          7.354,
          z + Math.cos(t) * r * 0.979,
          0.094,
          0.178,
          0xb6aa90,
          t,
          sign * 0.452,
        );
      }
    }
  }
  // Five recessed ceiling panels behind the South Portico. The
  // trim is centred on the door so it can also be seen from the garden.
  for (let j = -2; j <= 2; j++) {
    const a = j * 0.455;
    const x = 56 + Math.sin(a) * 5.187,
      z = -117 - Math.cos(a) * 5.187;
    relief(x, 3.991, z, 2.008, 0.672, 0xada597, -a, 0, halfPI);
    relief(x, 3.983, z, 1.877, 0.567, ivory, -a, 0, halfPI);
    if (j % 2 === 0) {
      // Pierced hanging lanterns tucked into alternate balcony coffers.
      // The glass core sits behind a cage, clear of the floor below.
      const metal = 0x34302a;
      box(x, 3.827, z, 0.039, 0.532, 0.039, metal, -a);
      box(x, 3.391, z, 0.269, 0.461, 0.269, 0xffdf90, -a);
      for (const d of [-1, 1]) {
        box(x, 3.391 + 0.232 * d, z, 0.362, 0.06, 0.362, metal, -a);
        box(x, 3.391 + 0.275 * d, z, 0.272, 0.041, 0.272, gold, -a);
        for (const k of [-1, 1]) {
          const u = 0.137 * (d * Math.cos(a) - k * Math.sin(a));
          const v = 0.137 * (d * Math.sin(a) + k * Math.cos(a));
          box(x + u, 3.391, z + v, 0.029, 0.454, 0.029, metal, -a);
        }
      }
    }
  }
  // The pediment return and egg-and-dart frieze turn the corner over
  // the outer columns. The shallow shadow grooves stay within the ledge.
  for (const s of [-1, 1]) {
    box(56 + s * 6.284, 8.058, -97.223, 0.255, 0.175, 4.079, stone);
    box(56 + s * 6.244, 7.658, -97.223, 0.225, 0.101, 4.005, ivory);
    for (let i = 0; i < 8; i++)
      relief(
        56 + s * 6.314,
        7.853,
        -98.645 + i * 0.442,
        0.266,
        0.14,
        trim,
        s * halfPI,
      );
  }
  box(56, 7.659, -95.214, 12.625, 0.089, 0.198, stone);
  relief(56, 7.831, -95.213, 12.49, 0.222, 0xd8d2c3);
  for (let j = -13; j <= 13; j++) {
    const x = 56 + j * 0.453;
    relief(x, 7.831, -95.192, 0.176, 0.21, ivory);
    relief(x + 0.219, 7.831, -95.188, 0.092, 0.092, ivory, 0, Math.PI / 4);
  }
  // Cut sandstone pavers laid on the north portico. Keep the paired
  // inner borders in line with the passage and outside the threshold.
  for (let j = -6; j <= 6; j++)
    relief(
      56 + 1.003 * j,
      0.079,
      -97.152,
      0.013,
      4.023,
      0x948976,
      0,
      0,
      -halfPI,
    );
  for (let j = 0; j < 5; j++)
    relief(
      56,
      0.08,
      -95.579 - j * 0.772,
      13.133,
      0.016,
      0x958978,
      0,
      0,
      -halfPI,
    );
  for (const d of [-1, 1]) {
    relief(
      56 + 1.612 * d,
      0.081,
      -97.002,
      0.135,
      3.784,
      0x938271,
      0,
      0,
      -halfPI,
    );
    relief(
      56 + 1.612 * d,
      0.083,
      -97.002,
      0.077,
      3.784,
      0xe4dac8,
      0,
      0,
      -halfPI,
    );
  }
  // Broad voussoirs and a deep keyed lintel mark the carriage entrance.
  for (const s of [-1, 1]) {
    box(56 + s * 1.854, 0.281, -98.582, 0.454, 0.548, 0.374, stone);
    box(56 + s * 1.854, 0.588, -98.582, 0.477, 0.103, 0.381, ivory);
    for (let j = 0; j < 5; j++)
      relief(
        56 + s * 1.793 + (j - 2) * 0.034,
        1.954,
        -98.553,
        0.013,
        2.489,
        trim,
      );
    for (let j = 0; j < 3; j++)
      box(
        56 + s * 1.811,
        3.241 + j * 0.084,
        -98.549,
        0.308 + j * 0.051,
        0.062,
        0.344,
        stone,
      );
  }
  box(56, 3.755, -98.658, 4.347, 0.103, 0.579, ivory);
  box(56, 3.871, -98.597, 4.477, 0.125, 0.583, stone);
  // Sandstone archivolt below the carriage lantern, with a deep fan
  // and small bronze stars between the spring line and the door lintel.
  fillet(56, 3.552, -98.473, 0.063, 3.798, 0.142, trim, 0, halfPI);
  for (const d of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const x = 56 + d * (0.487 + 0.423 * k);
      relief(x, 3.489, -98.731, 0.106, 0.106, gold, 0, Math.PI / 4);
    }
    fillet(56 + d * 2.179, 2.517, -98.674, 0.465, 0.886, 0.187, stone);
    for (const side of [-1, 1])
      relief(
        56 + d * 2.179 + side * 0.131,
        2.476,
        -98.381,
        0.029,
        0.535,
        black,
        0,
        side * 0.428,
      );
  }
  // Sidelight grilles, small lions' eyes and recessed blue-black
  // leaves turned into the entry. Keep the full mission passage clear.
  for (const d of [-1, 1]) {
    const x = 56 + d * 2.079;
    box(x, 1.728, -98.781, 0.294, 2.118, 0.135, 0x232e35);
    for (const y of [1.06, 1.739, 2.407]) {
      fillet(x, y, -98.689, 0.243, 0.573, 0.065, 0x53605f);
      relief(x, y, -98.649, 0.182, 0.503, 0x1d3033);
      relief(x, y, -98.642, 0.096, 0.096, gold, 0, Math.PI / 4);
    }
    const u = 56 + d * 2.079;
    fillet(u, 1.365, -98.612, 0.083, 0.288, 0.076, gold);
    gem(u, 1.372, -98.539, 0.099, 0.099, 0.113, gold);
  }
  // The broad entrance portico has a single carriage lantern on axis,
  // a recessed soffit grid and three steps of raking cornice moulding.
  box(56, 6.871, -96.92, 0.037, 1.58, 0.037, black);
  obj(conic, 56, 5.683, -96.92, 0.691, 0.848, 0.691, 0xffed9f, 0, 0, Math.PI);
  for (const y of [5.25, 6.129]) {
    cyl(56, y, -96.92, 0.761, 0.086, 0.761, black);
    cyl(56, y + 0.051, -96.92, 0.746, 0.026, 0.746, gold);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8,
      dx = Math.sin(a),
      dz = Math.cos(a);
    box(
      56 + dx * 0.342,
      5.69,
      -96.92 + dz * 0.342,
      0.043,
      0.902,
      0.046,
      black,
      a,
      0,
      0.054,
    );
    box(
      56 + dx * 0.174,
      6.312,
      -96.92 + dz * 0.174,
      0.045,
      0.471,
      0.048,
      black,
      a,
      0,
      -0.826,
    );
  }
  orb(56, 5.139, -96.92, 0.144, 0.191, 0.144, gold);
  for (let j = 0; j < 6; j++) {
    const x = 50.25 + j * 2.3;
    box(x, 7.574, -97.233, 0.16, 0.13, 3.38, stone);
    if (j < 5) {
      relief(x + 1.15, 7.613, -97.23, 2.026, 2.249, trim, 0, 0, halfPI);
      relief(x + 1.15, 7.607, -97.23, 1.911, 2.134, ivory, 0, 0, halfPI);
    }
  }
  // Raking shadow bed beneath the modillions. A pair of recessed
  // courses follows the triangular stone face of the north portico.
  for (const side of [-1, 1]) {
    const a = -side * 0.328;
    relief(56 + 3.025 * side, 9.003, -95.225, 6.337, 0.123, 0xaaa18d, 0, a);
    fillet(
      56 + 2.617 * side,
      8.982,
      -95.241,
      0.103,
      5.543,
      0.095,
      ivory,
      0,
      halfPI + a,
    );
    fillet(
      56 + 2.447 * side,
      8.382,
      -95.242,
      0.062,
      4.906,
      0.098,
      ivory,
      0,
      halfPI,
    );
    box(56 + side * 3.09, 9.139, -95.205, 6.56, 0.069, 0.153, trim, 0, a);
    box(56 + side * 3.065, 9.041, -95.178, 6.511, 0.106, 0.194, ivory, 0, a);
    for (let j = 0; j < 14; j++)
      fillet(
        56 + side * (0.202 + j * 0.414),
        9.973 - j * 0.1407,
        -95.199,
        0.153,
        0.133,
        0.126,
        stone,
        0,
        a,
      );
    // Recessed masonry joints in the plain sandstone tympanum.
    for (let j = 0; j < 4; j++) {
      const w = 3.891 - 1.054 * j;
      relief(
        56 + (side * w) / 2,
        8.635 + j * 0.358,
        -95.219,
        w,
        0.019,
        0xbab09c,
      );
      for (let i = 0; i < Math.floor(w); i++)
        relief(
          56 + side * (i + (j % 2 ? 0.797 : 0.323)),
          8.468 + j * 0.358,
          -95.216,
          0.016,
          0.325,
          0xbab09c,
        );
    }
    // Shallow slate roof, leaded ridge and chimney pots. Standing seams
    // fold down over the eaves and stop short of the lead ridge cap.
    for (let j = -14; j <= 14; j++) {
      const x = 56 + 1.016 * j;
      relief(
        x,
        9.612,
        -108 + side * 3.881,
        0.041,
        7.706,
        0x989ca0,
        0,
        0,
        -halfPI + side * 0.081,
        8,
      );
    }
    for (const v of [-1, 1]) {
      const x = 56 + side * 6;
      const z = -108 + v * 9.307;
      const yaw = v > 0 ? 0 : Math.PI;
      for (let i = -2; i <= 2; i++) {
        relief(x + i * 0.067, 6.087, z, 0.029, 2.821, 0xc4bcaa, yaw);
        relief(x + i * 0.067, 2.273, z, 0.029, 2.836, 0xc4bcaa, yaw);
      }
      for (const y of [3.849, 7.612]) {
        fillet(x, y, z, 0.127, 0.63, 0.194, ivory, yaw, halfPI);
        relief(x, y - 0.122, z + 0.031 * v, 0.517, 0.084, trim, yaw);
      }
    }
    box(
      56,
      9.568,
      -108 + side * 3.881,
      29.86,
      0.078,
      7.82,
      0x596068,
      0,
      0,
      side * 0.081,
    );
    for (const u of [7.7, 12.7]) {
      const x = 56 + side * u;
      // Stepped flaunching, dark throat and dressed sandstone cap.
      box(x, 10.391, -109, 1.214, 0.094, 1.083, 0x958875);
      for (const d of [-1, 1]) {
        const a = x + d * 0.299;
        box(a, 10.567, -109, 0.336, 0.285, 0.393, 0xb4a58d);
        box(a, 10.717, -109, 0.402, 0.088, 0.444, ivory);
        relief(a, 10.765, -109, 0.278, 0.331, 0x393430, 0, 0, -halfPI);
      }
    }
  }
  box(56, 9.923, -108, 30, 0.095, 0.139, 0x888d90);
  for (let j = -15; j <= 15; j++)
    fillet(56 + j * 0.401, 8.138, -95.202, 0.19, 0.133, 0.18, stone);
  for (const side of [-1, 1]) {
    const x = 56 + side * 2.18,
      z = -98.605;
    // Burnished caps, bright brass studs and blackened iron hoods.
    for (const k of [-1, 1]) {
      fillet(
        x + k * 0.095,
        2.873,
        z + 0.123,
        0.049,
        0.271,
        0.293,
        black,
        0,
        k * 0.885,
      );
      gem(x, 2.491 + 0.413 * k, z + 0.071, 0.118, 0.149, 0.118, gold);
    }
    box(x, 2.515, z - 0.16, 0.122, 0.65, 0.37, black);
    box(x, 2.491, z + 0.07, 0.271, 0.512, 0.271, 0xffdf90);
    for (const a of [-1, 1]) {
      box(x, 2.49 + a * 0.296, z + 0.07, 0.392, 0.083, 0.392, black);
      box(x + a * 0.137, 2.49, z + 0.21, 0.027, 0.54, 0.029, black);
    }
    box(x, 2.86, z + 0.07, 0.216, 0.094, 0.216, gold);
    box(56 + side * 1.79, 1.811, -98.728, 0.264, 3.64, 0.309, ivory);
    box(56 + side * 1.797, 3.43, -98.674, 0.413, 0.193, 0.36, ivory);
    box(56 + side * 1.776, 1.775, -98.568, 0.04, 3.27, 0.033, trim);
    // Quoins at the return of the two-storey elevation, separated by
    // narrow recessed joints. The equal bands wrap around both corners.
    const end = 56 + side * 16.179;
    for (const d of [-1, 1]) {
      const yaw = d < 0 ? Math.PI : 0;
      for (let j = 0; j < 16; j++) {
        const y = 0.747 + j * 0.451,
          width = j % 2 ? 0.64 : 0.905;
        if (j === 8) continue;
        relief(
          56 + side * (16.176 - width / 2),
          y,
          -108 + d * 9.297,
          width,
          0.424,
          ivory,
          yaw,
        );
        relief(
          end,
          y,
          -108 + d * (9.295 - width / 2),
          width,
          0.424,
          ivory,
          side * halfPI,
        );
      }
    }
    const wing = 56 + side * 19.3;
    for (const d of [-1, 1]) {
      const z = -105.5 + d * 2.803;
      box(wing, 3.424, z, 6.711, 0.101, 0.482, trim);
      box(wing, 3.814, z, 6.885, 0.118, 0.53, ivory);
      box(wing, 4.325, z, 6.731, 0.091, 0.188, ivory);
      for (let j = 0; j < 17; j++)
        box(
          wing + 0.403 * (j - 8),
          4.064,
          z,
          j % 4 ? 0.108 : 0.251,
          0.428,
          0.131,
          stone,
        );
    }
    box(wing + side * 3.259, 4.325, -105.5, 0.191, 0.091, 5.67, ivory);
    for (let j = -6; j <= 6; j++)
      box(
        wing + side * 3.259,
        4.064,
        -105.5 + j * 0.407,
        0.128,
        0.428,
        j % 4 ? 0.107 : 0.232,
        stone,
      );
    // The side-gallery apertures are open to the garden.
    for (const j of [-3, -2, -1, 0, 1, 2, 3]) {
      for (const y of [2.08, 5.996]) {
        if (y < 3 && j === 1) continue;
        const x = 56 + 16.31 * side,
          z = -108 + 2.49 * j;
        const h = y < 3 ? 2.51 : 2.126;
        for (const k of [-1, 1]) {
          relief(x, y, z + k * 0.173, 0.037, h, ivory, side * halfPI);
          fillet(
            x,
            y,
            z + k * 0.579,
            0.102,
            h + 0.142,
            0.146,
            ivory,
            side * halfPI,
          );
        }
        for (let r = -1; r <= 1; r++)
          relief(
            x + side * 0.009,
            y + r * h * 0.25,
            z,
            1.08,
            0.042,
            stone,
            side * halfPI,
          );
        for (const k of [-1, 1])
          fillet(
            x,
            y + k * (h * 0.5 + 0.062),
            z,
            0.145,
            1.339,
            0.21,
            stone,
            side * halfPI,
            halfPI,
          );
      }
    }
  }
  box(56, 0.03, -97.125, 13.18, 0.095, 4.29, stone, 0, 0, 0, 2);
  box(56, 0.059, -95.014, 13.34, 0.061, 0.173, ivory);
  for (const side of [-1, 1]) {
    const x = 56 + side * 5.75;
    wall(x, -96.76, 1.03, 1.03, 1.82);
    box(x, 0.112, -96.76, 1.052, 0.205, 1.052, trim);
    box(x, 0.39, -96.76, 0.74, 0.4, 0.74, stone);
    box(x, 0.61, -96.76, 0.912, 0.142, 0.912, ivory);
    cyl(x, 0.853, -96.76, 0.391, 0.365, 0.391, stone);
    obj(conic, x, 1.095, -96.76, 1.063, 0.447, 1.063, ivory, 0, 0, Math.PI);
    cyl(x, 1.295, -96.76, 1.144, 0.081, 1.144, trim);
    orb(x, 1.532, -96.76, 1.258, 0.713, 1.258, 0x445a25);
    for (let j = 0; j < 11; j++) {
      const t = (TAU * j) / 11;
      obj(
        blossom,
        x + 0.454 * Math.cos(t),
        1.769 + 0.077 * Math.cos(t * 5),
        -96.76 + 0.438 * Math.sin(t),
        0.214,
        0.191,
        0.212,
        j % 3 ? 0xb52533 : ivory,
      );
    }
  }
  box(56, 3.63, -98.714, 4.02, 0.155, 0.45, ivory);
  for (const s of [-1, 1]) {
    const x = 56 + s * 1.661;
    box(x, 1.357, -98.893, 0.094, 2.696, 0.312, 0x253537);
    relief(x, 1.335, -98.73, 0.019, 2.581, gold);
    for (let i = 0; i < 7; i++) {
      const a = ((i + 0.5) * Math.PI) / 14;
      relief(
        56 + s * 1.352 * Math.sin(a),
        2.748 + 0.582 * Math.cos(a),
        -98.775,
        0.307,
        0.022,
        gold,
        0,
        -s * Math.atan2(0.582 * Math.sin(a), 1.352 * Math.cos(a)),
      );
    }
  }
  panel(1, 56, 2.981, -98.761, 0.559, 0.559, 0, 0, circle);
  box(56, 3.135, -98.901, 3.391, 0.94, 0.182, navy);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const t = ((j + 0.5) * Math.PI) / 14;
      const dx = 1.554 * Math.sin(t),
        dy = 0.746 * Math.cos(t);
      relief(
        56 + side * dx * 0.5,
        2.731 + dy * 0.5,
        -98.787,
        Math.hypot(dx, dy),
        0.024,
        ivory,
        0,
        side * Math.atan2(dy, dx),
      );
      relief(
        56 + side * dx,
        2.731 + dy,
        -98.779,
        0.231 * Math.hypot(1.554 * Math.cos(t), 0.746 * Math.sin(t)),
        0.051,
        gold,
        0,
        -side * Math.atan2(0.746 * Math.sin(t), 1.554 * Math.cos(t)),
      );
    }
  }
  box(56, 2.692, -98.84, 3.54, 0.123, 0.271, ivory);
  const exteriorTrim = finish(false);

  // The four historical oils share the last two cells with independent
  // half-width UVs. The frame has a dark shadow reveal and raised gilt lip.
  const washingtonOil = 14,
    lincolnOil = 14.5,
    jeffersonOil = 15,
    adamsOil = 15.5;
  function oil(tile, x, y, z, w, h, angle = 0) {
    const u = Math.sin(angle),
      v = Math.cos(angle);
    box(
      x + u * 0.041,
      y,
      z + v * 0.041,
      w + 0.287,
      h + 0.287,
      0.082,
      walnut,
      angle,
    );
    // The glazing and canvas recess behind the four raised gilded rails.
    // The darker red-bole ground peeks through along the inner edge.
    relief(
      x + u * 0.086,
      y,
      z + v * 0.086,
      w + 0.226,
      h + 0.226,
      0x623818,
      angle,
      0,
      0,
      7,
    );
    for (const side of [-1, 1]) {
      const dx = side * (w / 2 + 0.062),
        dy = side * (h / 2 + 0.062);
      fillet(
        x + dx * v + u * 0.132,
        y,
        z - dx * u + v * 0.132,
        0.121,
        h + 0.233,
        0.109,
        gold,
        angle,
      );
      fillet(
        x + u * 0.132,
        y + dy,
        z + v * 0.132,
        0.121,
        w + 0.008,
        0.109,
        gold,
        angle,
        halfPI,
      );
    }
    // Recessed fillet and corner palmettes in the gilt moulding.
    for (const side of [-1, 1]) {
      const a = side * (w / 2 + 0.113);
      relief(
        x + a * v + 0.175 * u,
        y,
        z - a * u + 0.175 * v,
        0.022,
        h + 0.209,
        0x9c6439,
        angle,
        0,
        0,
        8,
      );
      for (const sign of [-1, 1]) {
        const b = side * (w / 2 + 0.074);
        gem(
          x + b * v + 0.192 * u,
          y + sign * (h / 2 + 0.074),
          z - b * u + 0.192 * v,
          0.084,
          0.111,
          0.044,
          0xffd785,
          angle,
          -sign * side * 0.714,
          0,
          8,
        );
      }
    }
    panel(tile, x + 0.157 * u, y, z + 0.157 * v, w, h, angle);
    box(
      x + 0.193 * u,
      y - h / 2 - 0.092,
      z + 0.193 * v,
      w * 0.31,
      0.059,
      0.064,
      0xf2cd80,
      angle,
      0,
      0,
      8,
    );
  }
  // Cross hall and eight doors. Long uninterrupted sightline down both axes.
  begin(56, -108, 39, indoor);
  // Bronze kick plates and door surrounds catch the light on the escape route.
  for (const sign of [-1, 1]) {
    box(56 + sign * 1.74, 1.836, -98.998, 0.182, 3.71, 0.56, trim);
    box(56 + sign * 1.69, 1.836, -98.93, 0.046, 3.71, 0.57, gold);
    for (const j of [0, 1]) {
      const x = 56 + sign * 1.576,
        z = -99 + j * 0.208;
      box(x, 1.764, z, 0.136, 3.53, 0.059, walnut);
      box(x, 0.164, z, 0.15, 0.328, 0.082, gold);
    }
    for (const x of [53.17, 58.83]) {
      const z = -101.47 + sign * 1.39;
      orb(x, 0.536, z, 0.82, 0.92, 0.82, 0x416255);
      cyl(x, 0.342, z, 0.77, 0.149, 0.77, gold);
      orb(x, 1.055, z, 1.059, 1.189, 1.059, sage);
      orb(x, 1.463, z, 0.716, 0.645, 0.716, 0x637c34);
      wall(x, z, 0.726, 0.726, 1.42);
    }
  }
  box(56, 3.65, -99.03, 3.67, 0.139, 0.56, gold);
  panel(1, 56, 3.977, -99.281, 0.5, 0.5, Math.PI, 0, circle);

  box(56, -0.064, -108, 32, 0.16, 18, 0xb67b47);
  box(56, 0.025, -105.5, 32, 0.01, 2.28, 0x961322, 0, 0, 0, 14);
  for (const s of [-1, 1]) {
    box(56, 0.033, -105.5 + 1.05 * s, 32, 0.012, 0.082, 0xc58547, 0, 0, 0, 6);
    box(56, 0.035, -105.5 + 0.948 * s, 32, 0.01, 0.021, 0xe6a45b, 0, 0, 0, 14);
  }
  for (const s of [-1, 1]) box(56, 0.031, -105.5 + s, 32, 0.006, 0.034, gold);
  function partition(a, b, z) {
    const w = b - a,
      x = (a + b) / 2;
    block(x, z, w, 0.18, 4.46, ivory);
    box(x, 0.47, z, w, 0.93, 0.21, stone);
    for (const y of [0.09, 0.94, 3.92, 4.29])
      box(x, y, z, w, 0.108, 0.29, y === 0.94 ? gold : trim);
  }
  function gallery(z, rooms, side) {
    let left = 40;
    for (const [x, index] of rooms) {
      const r = x === 56 ? 1.8 : 1.07;
      partition(left, x - r, z);
      left = x + r;
      box(x, 3.965, z, r * 2, 0.99, 0.18, ivory);
      for (const s of [-1, 1]) box(x + s * r, 1.79, z, 0.15, 3.58, 0.33, stone);
      box(x, 3.53, z, r * 2 + 0.4, 0.16, 0.38, gold);
      if (index > 0)
        panel(
          index,
          x,
          3.94,
          z + side * 0.16,
          1.63,
          0.42,
          side === 1 ? 0 : Math.PI,
        );
    }
    partition(left, 72, z);
  }
  gallery(
    -107,
    [
      [42.5, 4],
      [47.5, 6],
      [56, 5],
      [64.5, 7],
      [69.5, 8],
    ],
    1,
  );
  gallery(
    -104,
    [
      [43, 9],
      [49, 10],
      [56, 0],
      [66, 11],
    ],
    -1,
  );
  for (const x of [45, 50, 62, 67]) block(x, -112, 0.19, 10, 4.46, ivory);
  for (const x of [46, 52, 60]) block(x, -101.5, 0.19, 5, 4.46, ivory);
  for (const [x, w] of [
    [43, 5.69],
    [49, 5.71],
    [66, 11.71],
  ]) {
    for (const sign of [-1, 1]) {
      const a = x + sign * (w / 4 + 0.571);
      box(a, 2.352, -103.814, w / 2 - 1.326, 2.341, 0.093, stone);
      box(a, 2.352, -103.758, w / 2 - 1.491, 2.164, 0.046, ivory, 0, 0, 0, 21);
    }
  }
  // Fluted pilasters, picture rails, wall panels and warm bracket lamps.
  for (const z of [-106.838, -104.162]) {
    const side = z < -105 ? 1 : -1;
    const doors = side > 0 ? [42.5, 47.5, 56, 64.5, 69.5] : [43, 49, 56, 66];
    for (let x = 40.8; x < 72; x += 1.36) {
      if (doors.some((a) => Math.abs(a - x) < (a === 56 ? 2.45 : 1.75)))
        continue;
      const yaw = side === 1 ? 0 : Math.PI;
      // Recessed plaster fields with a dark inner reveal and glazed,
      // raked returns around each pair of gallery sconces.
      fillet(x, 0.45, z, 1.25, 0.67, 0.049, trim, yaw);
      relief(x, 0.45, z + 0.051 * side, 1.14, 0.57, stone, yaw, 0, 0, 18);
      fillet(x, 2.3, z, 1.21, 2.27, 0.046, 0xc5b99f, yaw);
      relief(x, 2.3, z + 0.044 * side, 1.132, 2.192, ivory, yaw, 0, 0, 21);
      if ((side === 1 && x < 50) || (side === -1 && x > 57 && x < 63)) {
        oil(
          side === 1 ? jeffersonOil : adamsOil,
          x,
          2.396,
          z + 0.046 * side,
          0.781,
          1.03,
          side === 1 ? 0 : Math.PI,
        );
        continue;
      }
      relief(x, 2.282, z + 0.064 * side, 0.219, 0.428, gold, yaw, Math.PI / 4);
      box(x, 2.23, z + 0.136 * side, 0.053, 0.064, 0.236, gold);
      box(x, 2.24, z + 0.212 * side, 0.394, 0.039, 0.047, gold);
      for (const k of [-1, 1]) {
        const u = x + k * 0.181;
        gem(u, 2.245, z + 0.217 * side, 0.122, 0.157, 0.127, gold);
        cyl(u, 2.382, z + 0.217 * side, 0.067, 0.224, 0.067, ivory);
        gem(u, 2.57, z + 0.217 * side, 0.101, 0.212, 0.096, 0xffed9f);
      }
      gem(x, 2.104, z + 0.217 * side, 0.098, 0.269, 0.098, gold);
    }
    for (const x of doors) {
      for (const k of [-1, 1]) {
        const post = x + k * (x === 56 ? 1.91 : 1.17);
        box(post, 1.77, z, 0.24, 3.55, 0.202, ivory);
        for (const u of [-0.053, 0, 0.053])
          relief(
            post + u,
            1.77,
            z + 0.107 * side,
            0.023,
            3.148,
            0xc9c1ad,
            side === 1 ? 0 : Math.PI,
          );
        box(post, 3.413, z, 0.37, 0.122, 0.29, trim);
        box(post, 0.153, z, 0.318, 0.29, 0.298, stone);
      }
      box(x, 3.62, z, x === 56 ? 4.35 : 2.87, 0.085, 0.282, ivory);
      if (x !== 56) {
        for (const k of [-1, 1]) {
          const u = x + k * 1.166;
          gem(u, 3.671, z + 0.155 * side, 0.192, 0.196, 0.076, gold);
          relief(
            x + k * 0.903,
            3.936,
            z + 0.052 * side,
            0.054,
            0.346,
            trim,
            side === 1 ? 0 : Math.PI,
          );
        }
        relief(
          x,
          3.936,
          z + 0.04 * side,
          1.965,
          0.479,
          walnut,
          side === 1 ? 0 : Math.PI,
        );
      }
    }
  }
  // Glazed, radial transoms crown the smaller Cross Hall doorways.
  // Each arched fan terminates inside the stepped lintel.
  for (const dir of [-1, 1]) {
    const z = dir > 0 ? -106.767 : -104.233;
    const yaw = dir > 0 ? 0 : Math.PI;
    for (const x of dir > 0 ? [42.5, 47.5, 64.5, 69.5] : [43, 49, 66]) {
      relief(x, 3.919, z, 1.678, 0.351, 0x413420, yaw, 0, 0, 3);
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.383,
          dx = 0.796 * Math.sin(a),
          dy = 0.321 * Math.cos(a);
        relief(
          x + dx * 0.5,
          3.763 + dy * 0.5,
          z + dir * 0.008,
          0.019,
          Math.hypot(dx, dy),
          gold,
          yaw,
          -dir * Math.atan2(dx, dy),
          0,
          8,
        );
      }
      gem(x, 3.791, z + dir * 0.025, 0.217, 0.142, 0.074, gold);
    }
  }
  // Satinwood casing and keystone below each fanlight. The
  // central openings have a horizontal transom instead of a fan.
  for (const sign of [-1, 1]) {
    const z = sign === 1 ? -106.722 : -104.278;
    const yaw = sign === 1 ? 0 : Math.PI;
    for (const x of sign === 1 ? [42.5, 47.5, 64.5, 69.5] : [43, 49, 66]) {
      fillet(x, 4.109, z, 0.076, 1.902, 0.079, ivory, yaw, halfPI);
      relief(
        x,
        4.113,
        z + sign * 0.051,
        0.117,
        0.117,
        0xe6ba74,
        yaw,
        Math.PI / 4,
        0,
        8,
      );
    }
  }
  // Bordered red Cross Hall runner and sunken gold-leaf ceiling coffers.
  for (const x of [44, 50, 56, 62, 68]) {
    for (const d of [-1, 1]) {
      relief(x + d * 2.73, 4.22, -105.5, 0.051, 2.154, gold, 0, 0, halfPI);
      for (const s of [-1, 1]) {
        relief(
          x + s * 2.28,
          4.212,
          -105.5 + d * 0.772,
          0.317,
          0.317,
          0xbba37e,
          Math.PI / 4,
          0,
          halfPI,
        );
        relief(
          x + s * 2.28,
          4.204,
          -105.5 + d * 0.772,
          0.247,
          0.247,
          ivory,
          Math.PI / 4,
          0,
          halfPI,
        );
      }
    }

    box(x, 4.377, -105.5, 5.84, 0.145, 2.56, ivory);
    box(x, 4.308, -105.5, 5.66, 0.071, 2.29, stone);
    box(x, 4.264, -105.5, 5.54, 0.061, 2.12, ivory);
    for (const z of [-106.55, -104.45])
      box(x, 4.228, z, 5.71, 0.045, 0.051, gold);
  }
  // The lower panel wraps the room doors. Small highlights distinguish
  // the inset, ovolo and painted rail even in deep shade.
  for (const side of [-1, 1]) {
    for (const x of [2.66, 3.89, 5.12]) {
      const a = 56 + side * x;
      fillet(a, 0.459, -107.158, 1.11, 0.622, 0.078, trim, Math.PI);
      relief(a, 0.459, -107.204, 1.035, 0.547, ivory, Math.PI);
      relief(a, 0.459, -107.243, 0.955, 0.462, stone, Math.PI);
    }
    box(56 + side * 2.148, 1.818, -107.179, 0.276, 3.57, 0.228, ivory);
    for (const x of [2.72, 3.85, 4.931]) {
      const a = 56 + side * x;
      relief(a, 2.356, -107.172, 1.051, 2.264, 0xb8a783, Math.PI);
      relief(a, 2.356, -107.181, 0.986, 2.195, 0xf7efd8, Math.PI, 0, 0, 21);
    }
    box(56 + side * 2.148, 1.78, -107.313, 0.157, 3.236, 0.051, trim);
    box(56 + side * 2.148, 1.78, -107.349, 0.118, 3.198, 0.026, stone);
    box(56 + side * 2.148, 0.172, -107.301, 0.396, 0.284, 0.239, stone);
    box(56 + side * 2.148, 3.371, -107.301, 0.383, 0.148, 0.239, gold);
    box(56 + side * 5.225, 2.257, -107.397, 0.069, 1.089, 0.217, gold);
    for (const sign of [-1, 1]) {
      const x = 56 + side * 5.225;
      box(x + 0.141 * sign, 2.249, -107.694, 0.039, 0.306, 0.041, gold);
      box(x + 0.141 * sign, 2.436, -107.694, 0.176, 0.064, 0.169, gold);
      gem(x + 0.144 * sign, 2.608, -107.694, 0.137, 0.298, 0.141, 0xffed9f);
    }
    box(56 + side * 5.225, 2.121, -107.604, 0.417, 0.066, 0.284, gold);
  }
  box(56, 3.675, -107.197, 4.86, 0.13, 0.437, stone);
  box(56, 3.791, -107.243, 5.03, 0.107, 0.422, ivory);
  box(56, 4.13, -107.277, 2.34, 0.524, 0.107, walnut);
  panel(5, 56, 4.13, -107.345, 2.17, 0.42, Math.PI);
  for (const x of [40.226, 44.83, 45.17, 49.83, 62.17, 66.83, 67.17, 71.774]) {
    const n = [40.226, 45.17, 62.17, 67.17].includes(x) ? 1 : -1;
    box(x, 0.596, -112, 0.113, 1.126, 9.878, stone, 0, 0, 0, 18);
    box(x, 1.201, -112, 0.187, 0.11, 9.842, ivory);
    box(x, 1.121, -112, 0.156, 0.047, 9.864, trim);
    box(x, 0.124, -112, 0.165, 0.169, 9.838, trim);
    fillet(
      x + n * 0.062,
      3.906,
      -112,
      0.088,
      9.866,
      0.077,
      trim,
      n * halfPI,
      halfPI,
    );
    box(x, 4.072, -112, 0.238, 0.204, 9.876, ivory);
    for (let k = -2; k <= 2; k++) {
      const z = -112 + 1.876 * k;
      const yaw = n * halfPI;
      relief(x + n * 0.074, 0.641, z, 1.61, 0.706, trim, yaw);
      relief(x + n * 0.096, 0.641, z, 1.537, 0.631, ivory, yaw);
      relief(x + n * 0.068, 2.537, z, 1.601, 2.197, trim, yaw);
      // Silk inset panels in the warm Cabinet palette, Federal blue
      // guest suite and quieter green and pearl meeting rooms.
      const silk =
        x < 45 ? 0xe5caa5 : x < 50 ? 0xbdced8 : x < 67 ? 0xc8d6c2 : 0xddd6c1;
      relief(x + n * 0.087, 2.537, z, 1.524, 2.113, silk, yaw, 0, 0, 21);
      for (const d of [-1, 1])
        relief(
          x + n * 0.094,
          2.537 + 1.008 * d,
          z,
          1.431,
          0.022,
          0xc89b59,
          yaw,
          0,
          0,
          8,
        );
      if (k % 2) {
        if (k === n) {
          const oilId =
            x < 45
              ? washingtonOil
              : x < 50
                ? lincolnOil
                : x < 67
                  ? adamsOil
                  : jeffersonOil;
          oil(
            oilId,
            x + n * 0.109,
            2.533,
            z,
            0.912,
            oilId === washingtonOil ? 1.42 : 1.148,
            n * Math.PI * 0.5,
          );
        } else {
          box(x + n * 0.164, 2.53, z, 0.096, 1.27, 0.745, gold);
          relief(x + n * 0.242, 2.53, z, 0.641, 1.172, 0x7b7260, yaw, 0, 0, 3);
          for (const dir of [-1, 1]) {
            const k = z + dir * 0.318;
            box(x + n * 0.304, 2.19, k, 0.248, 0.041, 0.056, gold);
            cyl(x + n * 0.384, 2.292, k, 0.055, 0.218, 0.055, ivory);
            gem(x + n * 0.384, 2.466, k, 0.082, 0.161, 0.082, 0xffdf90);
          }
        }
      }
    }
  }
  // Painted timber inside the outer stonework. Each room gets an
  // individually sized dado, cornice, chair rail and deep baseboard.
  function lining(x, z, w, angle, tint) {
    const u = Math.sin(angle),
      v = Math.cos(angle);
    for (const [y, h, d, col, kind] of [
      [2.22, 4.414, 0.044, tint, 21],
      [0.513, 1.027, 0.071, stone, 18],
      [0.158, 0.186, 0.099, ivory, 20],
      [1.042, 0.093, 0.123, ivory, 20],
      [1.114, 0.027, 0.115, 0xcea764, 8],
      [3.942, 0.071, 0.105, trim, 20],
      [4.083, 0.19, 0.176, ivory, 20],
      [4.205, 0.048, 0.214, 0xe2cc99, 20],
      [4.326, 0.169, 0.283, ivory, 20],
    ])
      if (h > 1 || h < 0.03) {
        relief(
          x + u * d * 0.97,
          y,
          z + v * d * 0.97,
          w,
          h,
          col,
          angle,
          0,
          0,
          kind,
        );
      } else {
        fillet(
          x + u * d * 0.61,
          y,
          z + v * d * 0.61,
          h,
          w,
          d * 0.78,
          col,
          angle,
          halfPI,
          0,
          kind,
        );
      }
  }
  for (const x of [42.5, 47.5, 64.5, 69.5])
    lining(x, -116.84, 4.82, 0, x === 47.5 ? 0xbbc8c4 : ivory);
  for (const [x, w] of [
    [43, 5.72],
    [49, 5.77],
    [66, 11.672],
  ])
    lining(x, -99.162, w, Math.PI, ivory);
  for (const [x, theta] of [
    [40.166, 1],
    [45.895, -1],
    [46.105, 1],
    [51.897, -1],
    [60.104, 1],
    [71.831, -1],
  ])
    lining(x, -101.5, 4.81, theta * Math.PI * 0.5, x < 46 ? 0xd3c6a3 : ivory);
  // A pleated, cinched fabric strip costs fewer triangles than stacked ellipsoids.
  function drapery(side, swag) {
    const fold = new T.PlaneGeometry(1, 1, swag ? 10 : 12, 4),
      { position: p } = fold.attributes;
    const cols = [];
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5,
        v = 0.5 - p.getY(i);
      const pleat = Math.sin(25.133 * u + 0.44 * v + 0.297 * Math.sin(7 * u)),
        pull = Math.sin(Math.PI * v * 0.826) ** 2;
      if (swag) {
        const sag = 1 - (2 * u - 1) ** 2;
        p.setXYZ(
          i,
          (u - 0.5) * 2.44,
          4.031 - 0.27 * v - 0.465 * sag * (0.135 + v * 0.865),
          0.411 +
            0.023 * pleat * (1 - sag) -
            (0.032 + 0.044 * sag) * Math.cos(4 * Math.PI * v),
        );
      } else {
        // A gathered hem relaxes below the tie. Bow the inner edge
        // and fan the four folds into the skirt rather than shearing it.
        const width =
          0.786 - 0.494 * pull + 0.037 * Math.cos(5.6 * v) + 0.079 * v * v * v;
        p.setXYZ(
          i,
          side * (1.197 - width * (side === 1 ? 1 - u : u)),
          4.035 - 3.89 * v + 0.045 * pleat * v,
          0.221 +
            (0.151 - 0.078 * pull) * pleat +
            0.059 * pull +
            0.052 * v * v * v,
        );
      }
      const light = swag
        ? 0.826 - 0.406 * Math.cos(v * 4 * Math.PI) - 0.104 * pleat
        : 0.872 + 0.387 * pleat - 0.095 * v - 0.058 * pull;
      const braid = swag ? v === 1 : side === 1 ? u === 0 : u === 1;
      cols.push(
        light,
        light * (braid ? 0.811 : 0.983),
        light * (braid ? 0.518 : 0.941),
      );
    }
    fold.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    fold.computeVertexNormals();
    return fold;
  }
  const curtains = [drapery(-1, false), drapery(1, false)],
    swag = drapery(0, true);
  // Low bowls of magnolia and garden roses, staggered around the
  // porcelain rim to keep the arrangement open from every direction.
  const bowl = new T.LatheGeometry(
    [
      [0.113, 0],
      [0.097, 0.024],
      [0.066, 0.049],
      [0.122, 0.079],
      [0.161, 0.147],
      [0.143, 0.172],
    ].map(([w, h]) => new T.Vector2(w, h)),
    10,
  );
  gradient(bowl);
  function flowers(x, y, z, r, colour) {
    obj(bowl, x, y, z, r, r, r, 0xd4e0d4, 0, 0, 0, 2);
    cyl(x, y + 0.172 * r, z, 0.293 * r, 0.022 * r, 0.293 * r, gold);
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.39996,
        distance = Math.sqrt(i / 12);
      const u = Math.sin(angle) * distance * r,
        v = Math.cos(angle) * distance * r;
      gem(
        x + u * 0.174,
        y + 0.223 * r,
        z + v * 0.174,
        0.096 * r,
        0.241 * r,
        0.092 * r,
        i % 2 ? 0x467447 : 0x72844a,
        angle,
        0,
        1.16,
      );
      const h = y + (0.378 - 0.117 * distance + 0.026 * Math.sin(i * 3.2)) * r;
      gem(
        x + u * 0.243,
        h,
        z + v * 0.243,
        0.151 * r,
        0.171 * r,
        0.157 * r,
        i % 3 ? colour : 0xffeedc,
        angle,
        0,
        0.487,
      );
      gem(
        x + u * 0.263,
        h + 0.041 * r,
        z + v * 0.263,
        0.172 * r,
        0.084 * r,
        0.152 * r,
        i % 3 ? colour : 0xffeedc,
        angle + 0.785,
        0,
        -0.239,
      );
    }
  }
  // Velvet drapery surrounds the bowed wall and the garden windows.
  for (let j = -2; j <= 2; j++) {
    const t = -j * 0.392,
      x = 56 - Math.sin(t) * 6,
      z = -110.76 - 5.88 * Math.cos(t);
    box(x, 2.21, z, 2.52, 4.42, 0.124, ivory, t);
    const bay = (a, b) => [
      x + a * Math.cos(t) + b * Math.sin(t),
      z - a * Math.sin(t) + b * Math.cos(t),
    ];
    const detail = (a, y, b, w, h, d, c, k = 20) => {
      const [u, v] = bay(a, b);
      if (w < 0.1) fillet(u, y, v, w, h, d, c, t, 0, 0, k);
      else if (h < 0.1) fillet(u, y, v, h, w, d, c, t, halfPI, 0, k);
      else box(u, y, v, w, h, d, c, t, 0, 0, k);
    };
    detail(0, 2.204, 0.084, 1.958, 3.57, 0.033, 0xfff7dd, 17);
    // Gilt fastenings at the corners of the embroidered folds.
    for (const k of [-1, 1]) {
      const [qx, qz] = bay(k * 1.128, 0.469);
      gem(qx, 3.739, qz, 0.18, 0.219, 0.104, gold, t);
    }
    // Graduated fringe. Follow the hanging hem in each bay, with
    // sewn rosettes at the two ties and raised gold-thread cords.
    for (let i = -6; i <= 6; i++) {
      const f = i / 6;
      const [u, v] = bay(f * 0.898, 0.433);
      relief(
        u,
        3.267 + 0.248 * f * f,
        v,
        0.059,
        0.093,
        gold,
        t,
        0.31 * f,
        0,
        8,
      );
    }
    // Raised pairs of acanthus leaves over the two embroidered
    // knots. Each pendant falls forward clear of the gathered fabric.
    for (const d of [-1, 1]) {
      const [u, v] = bay(d * 0.971, 0.48);
      for (const k of [-1, 1])
        gem(
          u + k * 0.048 * Math.cos(t),
          3.751,
          v - k * 0.048 * Math.sin(t),
          0.084,
          0.237,
          0.075,
          gold,
          t,
          -k * 0.606,
        );
      const [tx, tz] = bay(0.922 * d, 0.383);
      gem(tx, 1.431, tz, 0.137, 0.127, 0.071, 0xe2a849, t);
    }
    const [px, pz] = bay(0, 0.114);
    panel(3, px, 2.204, pz, 1.905, 3.49, t);
    for (const k of [-1, 1]) {
      obj(curtains[k > 0 ? 1 : 0], x, 0, z, 1, 1, 1, 0xffd479, t, 0, 0, 14);
      detail(k * 0.94, 2.24, 0.14, 0.079, 3.56, 0.083, ivory);
      detail(k * 0.308, 2.24, 0.14, 0.036, 3.56, 0.058, ivory);
      detail(k * 1.025, 1.484, 0.281, 0.418, 0.081, 0.166, gold, 8);
      detail(k * 0.839, 1.273, 0.339, 0.023, 0.41, 0.023, gold, 8);
      const [dx, dz] = bay(k * 0.839, 0.339);
      gem(dx, 1.05, dz, 0.086, 0.215, 0.083, gold);
    }
    for (let n = 0; n < 6; n++)
      detail(
        0,
        0.433 + n * 0.706,
        0.158,
        1.912,
        n === 3 ? 0.086 : 0.041,
        0.042,
        ivory,
      );
    obj(swag, x, 0, z, 1, 1, 1, 0xffcf77, t, 0, 0, 14);
    // A second, drooping chain of bullion with a larger pendant at
    // each bay centre casts a silhouette against the south glazing.
    for (let i = -4; i <= 4; i++) {
      const u = i * 0.243,
        k = u / 1.22;
      const [ax, az] = bay(u, 0.441);
      const h = 3.31 + 0.465 * k * k;
      const l = i === 0 ? 0.172 : 0.075 + 0.028 * Math.abs(k);
      gem(ax, h - 0.45 * l, az, i === 0 ? 0.106 : 0.054, l, 0.059, gold, t);
    }
    // The narrow piping tracks the curved lower edge of each fabric swag.
    for (let i = -5; i <= 5; i++) {
      const s = i / 5.5,
        slope = 0.762 * s;
      const [ax, az] = bay(1.22 * s, 0.427);
      relief(
        ax,
        3.304 + 0.465 * s * s,
        az,
        0.23 * Math.hypot(1, slope),
        0.028,
        gold,
        t,
        Math.atan(slope),
      );
    }
    for (const k of [-1, 1]) {
      const [ax, az] = bay(k * 0.997, 0.445);
      gem(ax, 3.599, az, 0.069, 0.269, 0.069, gold);
      detail(k * 0.997, 3.791, 0.444, 0.026, 0.242, 0.026, gold, 8);
    }
    for (const y of [0.22, 4.12])
      box(
        x + 0.15 * Math.sin(t),
        y,
        z + 0.15 * Math.cos(t),
        2.58,
        0.3,
        0.29,
        stone,
        t,
      );
    box(
      x + 0.33 * Math.sin(t),
      4.09,
      z + 0.33 * Math.cos(t),
      2.44,
      0.28,
      0.14,
      gold,
      t,
    );
    // Collision approximates the curve with short overlapping spans.
    for (let k = -2; k <= 2; k++)
      wall(x + k * 0.49 * Math.cos(t), z - k * 0.49 * Math.sin(t), 0.54, 0.48);
  }
  for (const side of [-1, 1]) {
    const x = 56 + side * 5.37;
    block(x, -113, 1.16, 3.75, 4.46, stone);
    for (let i = 1; i < 3; i++) {
      const z = -112 + i * 1.7;
      for (const k of [-1, 1])
        box(56 + side * 5.71, 1.822, z + k * 0.793, 0.354, 3.652, 0.104, wood);
      for (const [y, h] of [
        [0.371, 0.104],
        [3.139, 0.115],
        [3.628, 0.172],
      ])
        box(56 + side * 5.684, y, z, 0.393, h, 1.69, wood);
      box(56 + side * 5.67, 3.732, z, 0.457, 0.067, 1.69, gold);
      box(56 + side * 5.87, 1.89, z, 0.26, 3.79, 1.48, wood);
      for (let j = 0; j < 6; j++)
        box(56 + side * 5.78, 0.46 + j * 0.53, z, 0.34, 0.073, 1.56, walnut);
      for (let j = 0; j < 32; j++) {
        const height = 0.352 + 0.086 * Math.sin(j * 7),
          row = 0.5 + Math.floor(j / 8) * 0.53;
        relief(
          56 + side * 5.599,
          row + 0.72 * height,
          z - 0.577 + (j % 8) * 0.164,
          0.13,
          0.016,
          0xeacc80,
          -side * halfPI,
        );
        const az = z - 0.577 + (j % 8) * 0.164;
        const leather = [
          0x391d21,
          navy,
          0x796852,
          0x645449,
          0x40504a,
          0xad7330,
          wood,
        ][(j + i) % 7];
        fillet(
          56 + side * 5.704,
          row + height * 0.5,
          az,
          0.156,
          height,
          0.201,
          leather,
          -side * halfPI,
          0,
          0,
          7,
        );
        relief(
          56 + side * 5.713,
          row + height,
          az,
          0.137,
          0.211,
          0xd8c19e,
          -side * halfPI,
          0,
          -halfPI,
          19,
        );
        if (!(j % 3))
          relief(
            56 + side * 5.599,
            row + 0.25 * height,
            az,
            0.117,
            0.019,
            0xc0944c,
            -side * halfPI,
            0,
            0,
            8,
          );
      }
    }
    const fx = 56 + side * 2.34;
    // Gilt edging and marble tops on the low consoles beside the standards.
    const ax = 56 + side * 3.184;
    box(ax, 0.509, -113.903, 0.726, 0.688, 0.518, walnut);
    for (const s of [-1, 1]) {
      box(ax + 0.295 * s, 0.106, -113.903, 0.093, 0.201, 0.379, wood);
      relief(ax + 0.343 * s, 0.509, -113.631, 0.018, 0.622, gold);
    }
    box(ax, 0.889, -113.903, 0.792, 0.075, 0.569, 0xe4d9c2, 0, 0, 0, 2);
    relief(ax, 0.506, -113.638, 0.635, 0.611, gold);
    relief(ax, 0.506, -113.634, 0.584, 0.568, wood);
    gem(ax, 0.558, -113.609, 0.089, 0.076, 0.097, gold);
    // Diamond match veneer and a narrow gilt border on the two
    // marble-topped commodes beside the executive desk.
    relief(ax, 0.506, -113.627, 0.353, 0.353, 0xc99c50, 0, Math.PI / 4, 0, 8);
    relief(ax, 0.506, -113.622, 0.321, 0.321, walnut, 0, Math.PI / 4);
    for (const t of [-1, 1])
      relief(ax, 0.506 + t * 0.219, -113.62, 0.547, 0.013, gold);
    flowers(ax, 0.928, -113.908, 1.267, side === 1 ? 0xe4c49b : 0x9b3948);
    cyl(fx, 1.91, -114.58, 0.06, 3.82, 0.06, gold);
    cyl(fx, 0.11, -114.58, 0.45, 0.18, 0.45, walnut);
    orb(fx, 3.87, -114.58, 0.22, 0.37, 0.22, gold);
    // Gather the top of the ceremonial standard towards the pole. The seal
    // and fringe use the same parameterization as the hanging fabric.
    function drape(u, v) {
      const across = side < 0 ? 1 - u : u;
      const span = 0.12 + 0.895 * Math.sin(1.42 * v) ** 0.7;
      return [
        side * (across * span - 0.467),
        0.5 -
          v -
          (0.019 + 0.18 * (1 - v) ** 4) * across +
          0.013 * Math.sin(u * 8) * v,
        0.043 +
          0.103 * Math.sin(5.1 * Math.PI * u + 0.46 * v) * (0.31 + 0.69 * v) -
          0.067 * v,
      ];
    }
    const standard = new T.PlaneGeometry(1, 1, 16, 7);
    const cloth = standard.attributes.position;
    for (let i = 0; i < cloth.count; i++)
      cloth.setXYZ(i, ...drape(cloth.getX(i) + 0.5, 0.5 - cloth.getY(i)));
    standard.computeVertexNormals();
    const cx = fx + 0.467 * side;
    if (side < 0) panel(13, cx, 2.19, -114.562, 1, 2.868, 0, 0, standard);
    else {
      gradient(standard);
      obj(standard, cx, 2.19, -114.562, 1, 2.868, 1, navy, 0, 0, 0, 14);
      const seal = new T.PlaneGeometry(1, 1, 14, 2);
      const p = seal.attributes.position;
      for (let i = 0; i < p.count; i++) {
        // Match the knots in the cloth exactly, so no fragment of
        // the seal can disappear behind a fold as the camera moves.
        const [u, v, w] = drape(
          0.5 + p.getX(i) * 0.875,
          (4 - 2 * p.getY(i)) / 7,
        );
        p.setXYZ(i, u, v, w + 0.025);
      }
      seal.computeVertexNormals();
      panel(1, cx, 2.19, -114.562, 1, 2.868, 0, 0, seal);
    }
    for (let j = 0; j < 18; j++) {
      const [u, v, w] = drape((j + 0.5) / 18, 1);
      gem(cx + u, 2.145 + 2.868 * v, -114.562 + w, 0.061, 0.237, 0.062, gold);
    }
    // Paired gilt lamps, leather settees, recessed side panels.
    const lx = 56 + side * 4;
    cyl(lx, 0.79, -112.93, 0.091, 1.55, 0.091, gold);
    cyl(lx, 0.12, -112.93, 0.5, 0.23, 0.5, walnut);
    obj(conic, lx, 1.65, -112.93, 0.84, 0.53, 0.84, 0xffdf90);
    orb(lx, 1.99, -112.93, 0.14, 0.23, 0.14, gold);
    const bx = 56 + side * 3.7;
    box(bx, 0.181, -109.72, 0.89, 0.168, 2.688, walnut);
    box(bx - 0.414 * side, 0.313, -109.72, 0.124, 0.043, 2.68, 0xc69e63);
    for (const dir of [-1, 1])
      pad(
        bx,
        0.968,
        -109.72 + dir * 1.3,
        1.042,
        0.208,
        0.277,
        0xf1dfbf,
        0,
        0,
        0,
        14,
      );
    pad(bx, 0.41, -109.72, 0.941, 0.48, 2.49, 0xd8c7a5, 0, 0, 0, 14);
    box(bx + side * 0.39, 0.78, -109.72, 0.31, 0.97, 2.74, walnut);
    for (const dz of [-1.3, 1.3])
      box(bx, 0.69, -109.72, 1.04, 0.68, 0.21, 0xe1cca7, 0, 0, 0, 14);
    for (let j = -1; j <= 1; j++) {
      const a = -109.72 + j * 0.81;
      pad(
        bx - side * 0.094,
        0.673,
        a,
        0.898,
        0.207,
        0.714,
        0xf9edd9,
        0,
        0,
        0,
        19,
      );
      pad(
        bx + side * 0.233,
        0.972,
        a,
        0.164,
        0.59,
        0.767,
        0xe9d9bb,
        0,
        -side * 0.183,
        0,
        19,
      );
      for (let i = -1; i <= 1; i++)
        gem(
          bx + side * 0.122,
          0.959,
          a + i * 0.218,
          0.039,
          0.039,
          0.039,
          walnut,
        );
      if (j)
        pad(
          bx - side * 0.018,
          0.981,
          a + j * 0.064,
          0.297,
          0.439,
          0.398,
          j === 1 ? navy : blue,
          0,
          -side * 0.233,
          j * 0.285,
          14,
        );
    }
    wall(bx, -109.72, 1.18, 2.82, 1.08);
  }
  for (const [w, h, c] of [
    [9, 0.031, navy],
    [8.67, 0.035, gold],
    [8.55, 0.039, blue],
    [7.5, 0.043, ivory],
    [7.39, 0.047, navy],
  ]) {
    obj(circle, 56, h, -111.69, w, w * 0.94, 1, c, 0, 0, -Math.PI * 0.5);
  }
  panel(1, 56, 0.055, -111.69, 5.95, 5.95, 0, -Math.PI * 0.5, circle);
  // The border of the custom carpet follows the elliptical seat grouping.
  for (let j = 0; j < 26; j++) {
    const t = (TAU * j) / 26;
    const x = 56 + 3.979 * Math.sin(t),
      z = -111.69 + 3.742 * Math.cos(t);
    relief(
      x,
      0.047,
      z,
      0.123,
      0.123,
      0xefd6a2,
      t + Math.PI / 4,
      0,
      -halfPI,
      14,
    );
    relief(x, 0.05, z, 0.066, 0.066, navy, t + Math.PI / 4, 0, -halfPI, 14);
  }
  // The carved Resolute desk is the first mission interaction.
  block(56, -113.94, 3.39, 1.15, 1.06, walnut);
  for (const [y, w, h, d, c] of [
    [0.12, 3.46, 0.14, 1.22, wood],
    [0.22, 3.43, 0.06, 1.21, wood],
    [0.91, 3.43, 0.07, 1.22, wood],
    [1.02, 3.51, 0.09, 1.28, walnut],
    [1.09, 3.55, 0.087, 1.32, wood],
  ])
    box(56, y, -113.94, w, h, d, c);
  for (let j = -2; j <= 2; j++) {
    box(56 + 0.652 * j, 0.563, -113.339, 0.54, 0.61, 0.095, wood);
    box(56 + 0.652 * j, 0.563, -113.285, 0.414, 0.47, 0.032, walnut);
    for (const side of [-1, 1])
      cyl(
        56 + 0.652 * j + side * 0.268,
        0.563,
        -113.264,
        0.058,
        0.65,
        0.058,
        gold,
      );
  }
  panel(1, 56, 0.56, -113.245, 0.53, 0.53, 0, 0, circle);
  for (const x of [54.705, 55.352, 56.648, 57.295]) {
    box(x, 0.557, -113.262, 0.305, 0.351, 0.016, wood);
    for (const s of [-1, 1]) {
      fillet(
        x,
        0.557 + s * 0.201,
        -113.252,
        0.026,
        0.374,
        0.037,
        gold,
        0,
        halfPI,
      );
      fillet(x + s * 0.181, 0.557, -113.252, 0.024, 0.391, 0.033, gold);
    }
    // Raised acanthus carving within the four recessed oak drawer faces.
    for (const side of [-1, 1]) {
      relief(
        x + side * 0.119,
        0.575,
        -113.239,
        0.022,
        0.154,
        0xb57438,
        0,
        0,
        0,
        7,
      );
      for (const dir of [-1, 1])
        relief(
          x + side * 0.098,
          0.575 + dir * 0.126,
          -113.237,
          0.096,
          0.031,
          gold,
          0,
          -side * dir * 0.718,
        );
    }
    gem(x, 0.575, -113.236, 0.171, 0.222, 0.063, gold);
    for (let j = 0; j < 4; j++) {
      const a = 0.5 * Math.PI * j;
      gem(
        x + 0.092 * Math.sin(a),
        0.575 + 0.124 * Math.cos(a),
        -113.232,
        0.067,
        0.114,
        0.077,
        0xcca46d,
        0,
        -a,
        0,
        7,
      );
    }
    box(x, 0.823, -113.232, 0.153, 0.025, 0.043, gold);
    for (const sign of [-1, 1]) {
      gem(x + sign * 0.068, 0.837, -113.227, 0.038, 0.048, 0.036, gold);
      relief(
        x + sign * 0.154,
        0.557,
        -113.239,
        0.019,
        0.304,
        0xb0703c,
        0,
        0,
        0,
        7,
      );
    }
  }
  // Cast bronze escutcheon with projecting laurel tips around the seal.
  for (let j = 0; j < 24; j++) {
    const a = (TAU * j) / 24;
    relief(
      56 + 0.245 * Math.sin(a),
      0.56 + 0.263 * Math.cos(a),
      -113.231,
      0.024,
      0.071,
      gold,
      0,
      -a + 0.52,
      0,
      8,
    );
  }
  for (let i = -14; i <= 14; i++)
    relief(56 + i * 0.114, 0.947, -113.309, 0.059, 0.046, 0xaf7849, 0, 0, 0, 7);
  {
    box(56.159, 1.172, -114.151, 0.343, 0.052, 0.106, wood);
    for (const d of [-1, 1]) {
      const x = 56.159 + d * 0.119;
      cyl(x, 1.245, -114.151, 0.062, 0.105, 0.062, gold);
      box(
        x + d * 0.034,
        1.376,
        -114.151,
        0.018,
        0.242,
        0.018,
        black,
        0,
        -d * 0.259,
      );
    }
  }

  for (const s of [-1, 1]) {
    const x = 56 + s * 1.509;
    box(x, 1.069, -113.884, 0.188, 0.083, 1.21, wood);
    box(x, 0.15, -113.263, 0.384, 0.13, 0.129, walnut);
  }
  box(57.329, 1.164, -113.927, 0.385, 0.068, 0.548, navy, -0.132);
  box(57.329, 1.204, -113.927, 0.328, 0.016, 0.498, ivory, -0.132);
  for (let j = 0; j < 6; j++)
    box(
      57.311 + 0.0065 * j,
      1.218,
      -113.811 - 0.045 * j,
      0.226,
      0.009,
      0.008,
      trim,
      -0.132,
    );
  box(56.159, 1.178, -113.731, 0.267, 0.024, 0.028, gold, 0.234);
  cyl(54.968, 1.367, -114.271, 0.052, 0.42, 0.052, gold);
  pad(54.968, 1.57, -114.271, 0.549, 0.178, 0.233, 0x29704e, 0, 0, 0, 3);
  cyl(54.968, 1.158, -114.271, 0.244, 0.063, 0.244, gold);
  for (const d of [-1, 1]) {
    gem(54.968 + d * 0.279, 1.571, -114.271, 0.093, 0.087, 0.087, gold);
    box(54.968 + d * 0.262, 1.506, -114.271, 0.025, 0.154, 0.026, gold);
    box(54.968 + d * 0.128, 1.422, -114.271, 0.279, 0.024, 0.026, gold);
  }

  box(54.968, 1.482, -114.271, 0.53, 0.015, 0.202, 0xffebcf);
  // Desk blotter and folded leather writing pad. A small gilt mantel
  // frame, turned toward the visitor, balances the banker’s lamp.
  const photoX = 56.986,
    photoZ = -114.173;
  box(photoX, 1.361, photoZ, 0.369, 0.453, 0.041, walnut, -0.176, 0, -0.139);
  box(
    photoX - 0.005,
    1.364,
    photoZ + 0.023,
    0.339,
    0.427,
    0.018,
    gold,
    -0.176,
    0,
    -0.139,
  );
  panel(
    washingtonOil,
    photoX - 0.007,
    1.366,
    photoZ + 0.038,
    0.292,
    0.381,
    -0.176,
    -0.139,
  );
  box(photoX, 1.244, photoZ - 0.083, 0.037, 0.264, 0.031, walnut, 0, 0, 0.571);
  box(56, 1.14, -113.88, 1.43, 0.03, 0.75, sage);
  for (const side of [-1, 1])
    relief(
      56 + side * 0.653,
      1.157,
      -113.88,
      0.023,
      0.635,
      gold,
      0,
      0,
      -halfPI,
    );
  box(55.86, 1.163, -113.88, 0.39, 0.014, 0.57, ivory, -0.17);
  // Hand laid executive stationery in a leather folio, with a blue
  // letterhead, an embossed eagle and uneven lines of correspondence.
  panel(1, 55.893, 1.172, -114.077, 0.074, 0.074, -0.17, -halfPI, saucer);
  for (let i = 0; i < 7; i++) {
    const b = i * 0.041 - 0.122;
    relief(
      55.86 - b * 0.169,
      1.172,
      -113.88 + 0.986 * b,
      i === 0 ? 0.131 : i === 6 ? 0.18 : 0.284,
      i === 0 ? 0.013 : 0.006,
      i ? 0xb5a68f : navy,
      -0.17,
      0,
      -halfPI,
      19,
    );
  }
  for (const side of [-1, 1]) {
    relief(
      56,
      1.157,
      -113.88 + side * 0.317,
      1.322,
      0.011,
      gold,
      0,
      0,
      -halfPI,
    );
    fillet(
      56 + 0.667 * side,
      1.16,
      -113.88,
      0.069,
      0.743,
      0.043,
      0x62351d,
      0,
      0,
      -halfPI,
      7,
    );
  }
  // Bakelite telephone with a flared handset, a brass dial and
  // recessed finger holes. The face tilts toward the executive chair.
  {
    const x = 56.73,
      z = -113.736;
    pad(x, 1.192, z, 0.417, 0.119, 0.367, 0x251b18);
    fillet(x, 1.253, z - 0.037, 0.369, 0.266, 0.075, black, Math.PI, 0, -1.33);
    obj(
      saucer,
      x,
      1.294,
      z - 0.043,
      0.201,
      0.201,
      1,
      gold,
      Math.PI,
      0,
      -1.33,
      8,
    );
    for (let j = 0; j < 10; j++) {
      const a = j * 0.524,
        v = 0.074 * Math.cos(a);
      relief(
        x + 0.074 * Math.sin(a),
        1.297 + 0.238 * v,
        z - 0.043 + 0.972 * v,
        0.023,
        0.026,
        black,
        Math.PI,
        a,
        -1.33,
      );
    }
    obj(saucer, x, 1.298, z - 0.043, 0.079, 0.079, 1, ivory, Math.PI, 0, -1.33);
    for (const d of [-1, 1]) {
      const u = x + d * 0.17;
      cyl(u, 1.291, z + 0.119, 0.117, 0.102, 0.112, black);
      cyl(u, 1.249, z + 0.119, 0.127, 0.02, 0.122, gold);
    }
    pad(x, 1.344, z + 0.119, 0.418, 0.063, 0.079, black);
  }
  // Leather-bound volumes. The page blocks are recessed between
  // overhanging covers, with gilt raised bands and a spine label.
  for (let j = 0; j < 3; j++) {
    const a = -0.13 * j,
      y = 1.18 + j * 0.09,
      c = [red, navy, 0x632b1a][j];
    const local = (u, v) => [
      54.75 + u * Math.cos(a) + v * Math.sin(a),
      -114 - u * Math.sin(a) + v * Math.cos(a),
    ];
    box(54.75, y, -114, 0.497, 0.068, 0.644, 0xf2dcae, a);
    for (const d of [-1, 1]) {
      box(54.75, y + d * 0.039, -114, 0.526, 0.012, 0.661, c, a, 0, 0, 19);
      for (const u of [0.153, 0.203]) {
        const [x, z] = local(u * d, 0.338);
        fillet(x, y, z, 0.016, 0.087, 0.009, gold, a);
      }
    }
    const [x, z] = local(0, 0.327);
    fillet(x, y, z, 0.089, 0.521, 0.02, c, a, halfPI, 0, 19);
    const [tx, tz] = local(0, 0.34);
    for (const k of [-1, 1])
      relief(tx, y + k * 0.01, tz, k < 0 ? 0.088 : 0.163, 0.007, gold, a);
  }
  box(56, 1.09, -115.09, 1.18, 1.53, 0.32, walnut);
  pad(56, 1.08, -114.93, 1.17, 1.46, 0.324, 0x874632, 0, 0, 0, 22);
  for (let i = 0; i < 5; i++)
    gem(55.6 + i * 0.2, 1.717, -114.811, 0.052, 0.052, 0.036, gold);
  for (let k = -2; k <= 2; k++) {
    const x = 56 + 0.182 * k;
    gem(x, 1.556, -114.771, 0.032, 0.039, 0.036, gold);
    if (k < 2) gem(x + 0.091, 1.411, -114.755, 0.032, 0.039, 0.036, gold);
  }
  for (const x of [52, 56, 60]) {
    box(x, 4.338, -112, 0.177, 0.23, 9.8, trim);
    box(x, 4.338, -101.5, 0.177, 0.23, 4.9, trim);
  }
  for (let j = 0; j < 5; j++)
    box(56, 4.317, -115 + j * 3.5, 31.7, 0.196, 0.166, trim);
  for (const s of [-1, 1]) {
    box(56 + s * 0.543, 1.241, -114.859, 0.058, 1.013, 0.093, wood);
    orb(56 + s * 0.539, 1.776, -114.883, 0.096, 0.107, 0.094, gold);
    for (let i = 0; i < 4; i++) {
      const a = 56 + s * (0.471 + 0.113 * i);
      box(a, 1.222, -114.219, 0.079, 0.164, 0.361, walnut);
      box(a, 1.298, -114.219, 0.052, 0.026, 0.368, i % 2 ? gold : ivory);
    }
  }
  // Limit the fill cost above the player to a single ceiling disk.
  // The fine annular stepped mouldings use only narrow, downward-facing
  // ribbons on the outer rim, with a small rosette at the centre.
  for (const [diameter, y, col, kind] of [
    [8.7, 4.111, 0xfff8e7, 5],
    [2.67, 4.098, 0xe7cc97, 20],
    [2.49, 4.084, 0xfce7bb, 5],
  ])
    obj(
      circle,
      56,
      y,
      -111.59,
      diameter,
      diameter,
      0.1,
      col,
      0,
      0,
      halfPI,
      kind,
    );
  // The Oval ceiling's central palmette is a ring of overlapping
  // acanthus leaves, picked out in ochre against ivory plaster.
  for (let j = 0; j < 24; j++) {
    const t = (TAU * j) / 24,
      r = j % 2 ? 0.93 : 0.73;
    relief(
      56 + r * Math.sin(t),
      4.076,
      -111.59 + r * Math.cos(t),
      0.142,
      0.364,
      j % 2 ? 0xeccd8b : 0xdcb468,
      t + 0.369,
      0,
      halfPI,
      20,
    );
  }
  panel(1, 56, 4.072, -111.59, 1.121, 1.121, 0, halfPI, circle);
  for (let j = 0; j < 40; j++) {
    const t = (j * TAU) / 40;
    for (const [r, y, depth, col] of [
      [4.59, 4.18, 0.142, ivory],
      [4.501, 4.162, 0.049, 0xc3a265],
      [4.434, 4.14, 0.102, ivory],
      [4.352, 4.129, 0.104, 0xffdf90],
    ]) {
      relief(
        56 + Math.sin(t) * r,
        y,
        -111.59 + Math.cos(t) * r,
        r * 0.163,
        depth,
        col,
        t,
        0,
        halfPI,
      );
    }
  }
  for (const side of [-1, 1]) {
    const x = 56 + side * 3.82;
    for (let j = 0; j < 3; j++) {
      const z = -112.778;
      cyl(
        56 + side * 4,
        0.458 + j * 0.351,
        z - 0.15,
        0.162,
        0.083,
        0.162,
        walnut,
      );
    }
    // Pair of portraits in the Oval doorway return.
    oil(
      side === 1 ? lincolnOil : washingtonOil,
      x,
      2.365,
      -107.121,
      1.183,
      1.564,
      Math.PI,
    );
    box(x, 3.416, -107.338, 0.72, 0.091, 0.175, gold);
    box(x, 3.36, -107.338, 0.627, 0.04, 0.143, 0xffebcf);
  }
  // Private rooms use distinct silhouettes and colours for navigation.
  function table(x, z, w, d, c) {
    box(x, 0.84, z, w, 0.13, d, c);
    box(x, 0.733, z, w * 0.97, 0.078, d * 0.97, gold);
    for (const side of [-1, 1])
      for (const dir of [-1, 1])
        cyl(
          x + side * w * 0.42,
          0.35,
          z + dir * d * 0.42,
          0.14,
          0.71,
          0.14,
          walnut,
        );
    wall(x, z, w, d, 0.91);
  }
  function chair(x, z, ry = 0, c = red) {
    box(x, 0.35, z, 0.584, 0.071, 0.597, walnut, ry);
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        const q = 0.226 * s * Math.cos(ry) + k * 0.21 * Math.sin(ry),
          r = k * 0.21 * Math.cos(ry) - s * 0.226 * Math.sin(ry);
        cyl(x + q, 0.168, z + r, 0.063, 0.346, 0.063, walnut, ry);
      }
    }
    box(x, 0.445, z, 0.59, 0.17, 0.64, c, ry, 0, 0, 19);
    for (const a of [-1, 1]) {
      const u = x + a * 0.291 * Math.cos(ry) + 0.263 * Math.sin(ry);
      const v = z - a * 0.291 * Math.sin(ry) + 0.263 * Math.cos(ry);
      box(u, 0.741, v, 0.048, 0.631, 0.136, walnut, ry, 0, 0.051);
      gem(u, 1.077, v, 0.071, 0.091, 0.072, gold, ry);
    }
    box(
      x + 0.26 * Math.sin(ry),
      0.73,
      z + 0.26 * Math.cos(ry),
      0.59,
      0.6,
      0.12,
      c,
      ry,
      0,
      0,
      22,
    );
    // The Cabinet chairs have a recessed leather backrest framed in
    // walnut. A raised arched crest sits over three nailhead bosses.
    if (c === 0x673826) {
      const sn = Math.sin(ry),
        cs = Math.cos(ry);
      fillet(
        x + 0.194 * sn,
        0.77,
        z + 0.194 * cs,
        0.489,
        0.348,
        0.051,
        0x7d4124,
        ry + Math.PI,
        0,
        0,
        22,
      );
      for (let k = -1; k <= 1; k++) {
        const u = x + 0.165 * sn + 0.154 * cs * k;
        const v = z + 0.165 * cs - 0.154 * sn * k;
        relief(
          u - 0.014 * sn,
          k ? 0.798 : 0.847,
          v - 0.014 * cs,
          0.024,
          0.024,
          gold,
          ry + Math.PI,
          0.785,
        );
      }
      for (const s of [-1, 1])
        fillet(
          x + 0.191 * sn + 0.129 * cs * s,
          1.054,
          z + 0.191 * cs - 0.129 * sn * s,
          0.064,
          0.274,
          0.042,
          wood,
          ry + Math.PI,
          halfPI + 0.186 * s,
        );
    }
    // Brass name plaque on the back of each state chair.
    if (c !== navy) {
      const u = x + 0.327 * Math.sin(ry),
        v = z + 0.327 * Math.cos(ry);
      relief(u, 0.899, v, 0.189, 0.059, gold, ry);
    }
    box(
      x + 0.269 * Math.sin(ry),
      1.04,
      z + 0.269 * Math.cos(ry),
      0.61,
      0.058,
      0.137,
      walnut,
      ry,
    );
    // Two strips of gold leaf are inlaid just below the top rail.
    for (const d of [-1, 1]) {
      const f = 0.26 + d * 0.067;
      relief(
        x + f * Math.sin(ry),
        0.989,
        z + f * Math.cos(ry),
        0.541,
        0.024,
        gold,
        ry + (d < 0 ? Math.PI : 0),
      );
    }
  }
  // Pair of gilt baskets with graduated crystal drops, tracery at the
  // crown and staggered cut glass around each arm.
  function chandelier(x, z, grand = false) {
    if (grand) {
      const tone = 0xffe8b1;
      for (const [y, r, h, c] of [
        [4.258, 0.828, 0.039, stone],
        [4.22, 0.643, 0.045, ivory],
        [4.178, 0.277, 0.081, gold],
        [3.932, 0.373, 0.079, gold],
        [3.614, 0.262, 0.054, gold],
        [3.268, 0.784, 0.047, gold],
        [3.011, 0.446, 0.078, gold],
      ])
        cyl(x, y, z, r, h, r, c);
      for (let j = 0; j < 12; j++) {
        const a = ((j + 0.5) * TAU) / 12;
        const v = (r, y, w, h, col, pitch = 0) =>
          gem(
            x + r * Math.sin(a),
            y,
            z + r * Math.cos(a),
            w,
            h,
            w,
            col,
            a,
            0,
            pitch,
          );
        v(0.252, 3.672, 0.093, 0.57, j % 2 ? 0xffebcf : tone, -0.408);
        v(0.328, 3.159, 0.107, 0.406, tone, 0.488);
        v(0.441, 3.321, 0.081, 0.178, j % 2 ? ivory : 0xffdf90);
      }
      gem(x, 2.899, z, 0.215, 0.329, 0.215, 0xffebcf);
    }
    cyl(x, 3.94, z, 0.062, 1.1, 0.062, gold);
    if (grand) {
      // Dress the crown with three flared courses of gilt and crystal.
      // The arms curve outward into the longer pendant drops below.
      for (let j = 0; j < 16; j++) {
        const a = (TAU * j) / 16,
          dx = Math.sin(a),
          dz = Math.cos(a);
        gem(
          x + 0.28 * dx,
          3.979,
          z + 0.28 * dz,
          0.075,
          0.274,
          0.071,
          j % 2 ? 0xffdf90 : gold,
          a,
          0,
          -0.715,
        );
        gem(
          x + 0.395 * dx,
          3.269,
          z + 0.395 * dz,
          0.084,
          0.376,
          0.081,
          j % 2 ? 0xe2eff2 : 0xfbe7c6,
          a,
          0,
          0.581,
        );
      }
      // Crystal chains descend in a scallop between the candle cups.
      for (let j = 0; j < 24; j++) {
        const t = (j * TAU) / 24;
        const h = j % 3 ? 3.077 : 3.215;
        gem(
          x + 0.581 * Math.sin(t),
          h,
          z + 0.581 * Math.cos(t),
          0.085,
          0.203,
          0.085,
          j % 3 === 2 ? 0xffebcf : 0xffe8c9,
          t,
          j % 3 === 1 ? -0.793 : 0.793,
        );
      }
    }
    cyl(x, 3.36, z, 0.88, 0.08, 0.88, gold);
    for (let i = 0; i < 8; i++) {
      const t = i * 0.7854;
      const dx = Math.sin(t),
        dz = Math.cos(t);
      box(
        x + 0.39 * dx,
        3.38,
        z + 0.39 * dz,
        0.049,
        0.045,
        0.558,
        gold,
        t,
        0,
        -0.188,
      );
      cyl(
        x + 0.615 * dx,
        3.499,
        z + 0.615 * dz,
        0.049,
        0.193,
        0.049,
        0xfbe0b8,
        t,
      );
      gem(x + 0.615 * dx, 3.67, z + 0.615 * dz, 0.087, 0.195, 0.087, 0xffed9f);
      gem(x + 0.528 * dx, 3.187, z + 0.528 * dz, 0.122, 0.278, 0.122, 0xfcebbe);
      // Link the lower basket to the crown with two angled crystal drops.
      gem(
        x + 0.539 * dx,
        3.496,
        z + 0.539 * dz,
        0.069,
        0.189,
        0.069,
        gold,
        t,
        0,
        -0.7,
      );
      gem(
        x + 0.465 * dx,
        3.621,
        z + 0.465 * dz,
        0.052,
        0.148,
        0.052,
        0xffebcf,
        t,
        0,
        -0.39,
      );
      if (grand) {
        gem(
          x + 0.573 * dx,
          3.203,
          z + 0.573 * dz,
          0.074,
          0.314,
          0.074,
          0xffebcf,
        );
        gem(
          x + 0.528 * dx,
          2.997,
          z + 0.528 * dz,
          0.049,
          0.125,
          0.054,
          0xfbf0da,
        );
      }

      gem(
        x + 0.4 * Math.sin(t),
        3.48,
        z + 0.4 * Math.cos(t),
        0.11,
        0.28,
        0.11,
        0xffed9f,
      );
      gem(
        x + 0.32 * Math.sin(t),
        3.185,
        z + 0.32 * Math.cos(t),
        0.102,
        0.32,
        0.102,
        0xffebcf,
      );
    }
    orb(x, 3.11, z, 0.27, 0.78, 0.27, gold);
  }
  // The cabinet table carries its brass microphone wells and leather
  // writing pads. Smaller meeting rooms have open folios and live displays.
  function meetingEquipment(x, z) {
    const cabinet = x === 42.5;
    const display = x === 64.5 ? 2 : 21;
    for (const s of [-1, 1]) {
      const b = z + s * (cabinet ? 2.61 : 1.303);
      if (cabinet) {
        const u = x + s * 0.136;
        cyl(u, 0.954, b, 0.155, 0.079, 0.155, black);
        cyl(
          u,
          1.091,
          b - s * 0.051,
          0.019,
          0.259,
          0.019,
          black,
          0,
          0,
          -0.417 * s,
        );
        gem(
          u,
          1.214,
          b - s * 0.105,
          0.061,
          0.114,
          0.076,
          black,
          0,
          0,
          -0.576 * s,
        );
      } else {
        box(x, 0.935, b, 0.469, 0.045, 0.327, 0x566171);
        const tilt = s * 0.236;
        box(x, 1.081, b + 0.153 * s, 0.477, 0.289, 0.031, black, 0, 0, tilt);
        panel(
          display,
          x,
          1.081,
          b + 0.133 * s,
          0.446,
          0.254,
          s === 1 ? Math.PI : 0,
          -0.236,
        );
        for (let k = 0; k < 3; k++)
          relief(
            x,
            0.962,
            b + 0.055 * (k - 1),
            0.351,
            0.036,
            black,
            0,
            0,
            -halfPI,
          );
      }
    }
    if (cabinet) {
      box(x, 0.914, z, 0.392, 0.017, 5.242, walnut);
      for (const s of [-1, 1])
        relief(x + 0.184 * s, 0.928, z, 0.012, 5.239, gold, 0, 0, -halfPI);
      for (const k of [-1, 0, 1]) {
        const a = x + 0.168 * k;
        cyl(a, 1.064, z, 0.152, 0.279, 0.152, 0x41695e, 0, 0, 0, 3);
        cyl(a, 1.236, z, 0.057, 0.091, 0.057, 0x64877e, 0, 0, 0, 3);
        gem(a, 1.298, z, 0.091, 0.067, 0.091, gold);
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const a = x + 0.084 * Math.sin(4 * i);
        const b = z + (i - 1) * 0.423;
        box(a, 0.944, b, 0.349, 0.051, 0.329, i % 2 ? red : wood, 0.11 * i);
        relief(a, 0.974, b, 0.206, 0.034, ivory, 0.11 * i, 0, -halfPI);
      }
    }
  }
  for (const [x, z, w, d, c] of [
    [42.5, -112, 1.55, 5.53, wood],
    [64.5, -113, 1.77, 3.15, navy],
    [69.48, -111.84, 1.64, 3.35, walnut],
    [43, -101.5, 2.94, 1.13, ivory],
  ]) {
    table(x, z, w, d, c);
    if (x !== 43) meetingEquipment(x, z);
    if (x === 43) {
      box(x, 0.919, z, w - 0.07, 0.019, 0.45, red);
      for (const s of [-1, 1])
        for (let j = -1; j <= 1; j++) {
          const a = x + j * 0.899,
            b = z + s * 0.364;
          obj(saucer, a, 0.929, b, 0.369, 0.369, 1, gold, 0, 0, -halfPI, 8);
          cyl(a, 0.948, b, 0.327, 0.029, 0.327, ivory);
          // Each place has a folded linen napkin and polished silverware.
          obj(saucer, a, 0.964, b, 0.296, 0.296, 1, 0xeac895, 0, 0, -halfPI, 8);
          box(a - 0.272, 0.943, b, 0.073, 0.022, 0.208, 0xf8e9dc, 0, 0, 0, 19);
          box(a - 0.272, 0.959, b, 0.082, 0.012, 0.041, gold);
          for (const k of [-1, 1])
            box(a + k * 0.215, 0.93, b, 0.021, 0.02, 0.191, gold);
          cyl(a + 0.196, 0.993, b - s * 0.12, 0.075, 0.139, 0.075, 0xffefda);
        }
    } else {
      for (const s of [-1, 1])
        for (let j = 0; j < Math.ceil(d); j++) {
          const a = x + s * (w * 0.5 - 0.337),
            b = z - d * 0.5 + ((j + 0.5) * d) / Math.ceil(d);
          fillet(
            a,
            0.921,
            b,
            0.498,
            0.619,
            0.022,
            c === navy ? walnut : navy,
            0,
            0,
            -halfPI,
            22,
          );
          relief(a, 0.944, b, 0.322, 0.413, ivory, 0.071, 0, -halfPI, 19);
          for (const edge of [-1, 1])
            relief(
              a + 0.226 * edge,
              0.934,
              b,
              0.009,
              0.574,
              0xd4b16b,
              0,
              0,
              -halfPI,
              8,
            );
          fillet(
            a + 0.086,
            0.951,
            b,
            0.024,
            0.296,
            0.012,
            gold,
            0.171,
            0,
            -halfPI,
          );
          // Embossed stationery, name tents and individual water glasses.
          for (const row of [-1, 0, 1])
            relief(
              a - 0.033,
              0.946,
              b + 0.058 * row,
              0.141,
              0.009,
              0x9c917d,
              0.071,
              0,
              -halfPI,
            );
          if (x === 42.5) {
            const u = x + s * 0.134;
            box(
              u,
              0.979,
              b + 0.219,
              0.115,
              0.128,
              0.022,
              0xf0e7cc,
              0,
              0,
              -0.234,
            );
            cyl(u, 1.011, b - 0.229, 0.103, 0.167, 0.103, 0xa8b6b2, 0, 0, 0, 3);
            relief(u, 0.923, b - 0.229, 0.126, 0.126, wood, 0, 0, -halfPI);
          }
        }
    }
    box(x, 0.032, z, w + 2.34, 0.018, d + 2, c === wood ? red : navy);
    // A narrow chain of diamonds at each end of the woven meeting rugs.
    const edge = w + 2.13;
    for (const k of [-1, 1]) {
      const v = z + k * (d * 0.5 + 0.894);
      relief(x, 0.043, v, edge, 0.035, 0xb9915e, 0, 0, -halfPI, 6);
      relief(
        x + k * edge * 0.5,
        0.043,
        z,
        0.035,
        d + 1.731,
        0xb9915e,
        0,
        0,
        -halfPI,
        6,
      );
      for (let j = -3; j <= 3; j++) {
        const u = x + (j * edge) / 8;
        relief(
          u,
          0.044,
          v - 0.101 * k,
          0.085,
          0.085,
          j % 2 ? 0x98603b : 0xe7b869,
          0,
          0.785,
          -halfPI,
          6,
        );
      }
    }
    if (x === 43) {
      for (const side of [-1, 1])
        for (const j of [-1, 0, 1])
          chair(
            x + j * 0.899,
            z + side * 0.878,
            side < 0 ? Math.PI : 0,
            0x587165,
          );
    } else
      for (const side of [-1, 1])
        for (let j = 0; j < Math.ceil(d); j++)
          chair(
            x + side * (w * 0.5 + 0.44),
            z - d * 0.5 + ((j + 0.5) * d) / Math.ceil(d),
            side * 1.57,
            x === 42.5 ? 0x673826 : x === 64.5 ? 0x233750 : 0x702e36,
          );
    chandelier(x, z);
  }
  box(47.5, 0.44, -114.7, 2.9, 0.77, 3.84, walnut);
  box(47.5, 0.78, -114.7, 3, 0.32, 3.9, ivory);
  box(47.5, 0.92, -114.1, 3, 0.23, 2.74, blue);
  // A folded silk coverlet with a scalloped hem and a woven double border.
  pad(47.5, 1.049, -113.292, 2.974, 0.071, 0.703, 0xd5b36b, 0, 0, 0, 14);
  for (const d of [-1, 1]) {
    const x = 47.5 + 1.502 * d;
    fillet(
      x,
      0.868,
      -113.292,
      0.739,
      0.357,
      0.057,
      0xc89c58,
      d * halfPI,
      0,
      0,
      14,
    );
    relief(x + d * 0.033, 0.754, -113.292, 0.647, 0.026, 0x815732, d * halfPI);
    for (const k of [0.184, 0.235])
      relief(
        47.5,
        1.089,
        -113.292 + d * k,
        2.553,
        0.021,
        0x755324,
        0,
        0,
        -halfPI,
      );
    fillet(
      47.5 + 1.455 * d,
      0.917,
      -114.294,
      0.087,
      2.145,
      0.279,
      0x243864,
      d * halfPI,
      halfPI,
      0,
      14,
    );
  }
  for (let i = -5; i <= 5; i++)
    relief(
      47.5 + i * 0.211,
      1.091,
      -113.292,
      0.093,
      0.093,
      navy,
      0,
      0.785,
      -halfPI,
      14,
    );
  box(47.5, 1, -116.54, 3.04, 1.84, 0.22, wood);
  wall(47.5, -114.7, 3, 4, 1.05);
  for (const k of [-1, 1]) {
    pad(
      47.5 + k * 0.682,
      1.027,
      -116.021,
      1.113,
      0.294,
      0.714,
      ivory,
      0,
      0,
      0.09,
    );
    box(47.5 + k * 1.896, 0.376, -116.227, 0.662, 0.773, 0.671, walnut);
    cyl(47.5 + k * 1.896, 1.107, -116.227, 0.1, 0.682, 0.1, gold);
    obj(conic, 47.5 + k * 1.896, 1.488, -116.227, 0.52, 0.32, 0.52, 0xffdf90);
    box(47.5 + k * 1.444, 1.486, -116.587, 0.143, 1.375, 0.141, gold);
  }
  pad(47.5, 1.544, -116.382, 2.716, 0.682, 0.171, 0x355476, 0, 0, 0, 22);
  for (const side of [-1, 1]) {
    const u = 47.5 + side * 1.896;
    for (let i = 0; i < 3; i++) {
      box(u, 0.171 + i * 0.226, -115.877, 0.574, 0.187, 0.042, wood);
      gem(u, 0.171 + i * 0.226, -115.843, 0.084, 0.071, 0.072, gold);
    }
    pad(
      47.5 + side * 0.454,
      1.234,
      -115.653,
      0.661,
      0.461,
      0.273,
      0xc5a979,
      0,
      side * 0.111,
      -0.114,
      19,
    );
  }
  // Fielded mahogany footboard, brass rosettes and bed valance.
  for (const s of [-1, 1]) {
    const x = 47.5 + s * 1.452;
    box(x, 0.543, -112.811, 0.116, 1.023, 0.129, wood);
    gem(x, 1.093, -112.811, 0.127, 0.176, 0.127, gold);
    gem(47.5 + s * 1.444, 2.249, -116.587, 0.165, 0.216, 0.168, gold);
    box(
      47.5 + s * 1.896,
      0.775,
      -116.214,
      0.682,
      0.064,
      0.732,
      0xf2e0bd,
      0,
      0,
      0,
      2,
    );
    cyl(47.5 + s * 1.896, 0.836, -116.214, 0.235, 0.046, 0.235, gold);
  }
  for (const j of [-1, 0, 1]) {
    const x = 47.5 + j * 0.924;
    relief(x, 0.429, -112.771, 0.891, 0.567, wood);
    relief(x, 0.429, -112.767, 0.775, 0.457, 0xbf8659, 0, 0, 0, 7);
    relief(x, 0.429, -112.763, 0.744, 0.425, walnut);
    gem(x, 0.429, -112.749, 0.091, 0.132, 0.043, gold);
  }
  box(47.5, 0.769, -112.721, 3.012, 0.057, 0.093, wood);
  relief(47.5, 0.054, -112.256, 3.994, 1.677, 0x426282, 0, 0, -halfPI, 6);
  for (const k of [-1, 1]) {
    relief(
      47.5,
      0.062,
      -112.256 + k * 0.753,
      3.876,
      0.024,
      0xe7cf98,
      0,
      0,
      -halfPI,
      14,
    );
    relief(
      47.5 + k * 1.924,
      0.062,
      -112.256,
      0.024,
      1.512,
      0xe7cf98,
      0,
      0,
      -halfPI,
      14,
    );
  }
  box(47.5, 1.062, -113.496, 3.108, 0.066, 0.647, red);
  for (let j = 0; j < 5; j++)
    box(47.5, 1.096, -113.774 + j * 0.134, 3.116, 0.014, 0.021, gold);
  for (const x of [42.5, 47.5]) {
    box(x, 2.765, -116.691, 2.807, 2.462, 0.117, trim);
    panel(3, x, 2.765, -116.573, 2.704, 2.339);
    for (let k = -2; k <= 2; k++)
      fillet(x + k * 0.536, 2.777, -116.535, 0.033, 2.393, 0.059, ivory);
    for (let j = -1; j <= 1; j++)
      fillet(
        x,
        2.745 + j * 0.566,
        -116.535,
        0.048,
        2.704,
        0.062,
        ivory,
        0,
        halfPI,
      );
    for (const side of [-1, 1]) {
      obj(
        curtains[side === 1 ? 1 : 0],
        x,
        0.078,
        -116.773,
        1.428,
        0.985,
        1.314,
        x === 42.5 ? 0x773133 : 0x324e6b,
        0,
        0,
        0,
        14,
      );
      const u = x + side * 1.451;
      fillet(u, 1.534, -116.382, 0.084, 0.615, 0.134, gold, 0, halfPI);
      fillet(
        u - side * 0.123,
        1.367,
        -116.294,
        0.036,
        0.361,
        0.056,
        gold,
        0,
        side * 0.186,
      );
      gem(u - side * 0.155, 1.142, -116.271, 0.106, 0.205, 0.104, gold);
      // Bronze rosettes hide the ends of the curtain poles.
      gem(u, 3.891, -116.142, 0.24, 0.23, 0.134, gold);
    }
    obj(
      swag,
      x,
      0.095,
      -116.787,
      1.431,
      0.996,
      1.416,
      x === 42.5 ? 0x9d4846 : 0x4f6783,
      0,
      0,
      0,
      14,
    );
    box(x, 4.125, -116.586, 3.513, 0.119, 0.334, ivory);
    // Extend the gold braid down the folded valance in the Cabinet Room
    // and guest suite. Follow the draped mesh rather than a straight rail.
    for (let j = -6; j <= 6; j++) {
      const a = j / 6,
        y = 0.095 + 0.996 * (3.761 - 0.465 * (1 - a * a));
      relief(
        x + a * 1.746,
        y - 0.029,
        -116.172,
        0.078,
        0.135,
        gold,
        0,
        a * 0.235,
      );
      if (j % 3 === 0)
        gem(x + a * 1.746, y - 0.136, -116.172, 0.067, 0.114, 0.067, 0xd9ad56);
    }
  }
  for (const x of [43, 62, 66, 70]) {
    box(x, 2.372, -99.304, 2.16, 3.125, 0.163, trim);
    panel(3, x, 2.372, -99.399, 2.075, 3.012, Math.PI);
    for (const side of [-1, 1]) {
      box(x + side * 0.353, 2.37, -99.418, 0.041, 3.018, 0.055, ivory);
      obj(
        curtains[side === 1 ? 1 : 0],
        x,
        0.184,
        -99.209,
        1.143,
        0.963,
        1.13,
        0xe3ab44,
        Math.PI,
        0,
        0,
        14,
      );
      box(x + side * 1.152, 1.615, -99.538, 0.479, 0.074, 0.182, gold);
    }
    obj(
      swag,
      x,
      0.191,
      -99.208,
      1.135,
      0.963,
      1.188,
      0xd69a3b,
      Math.PI,
      0,
      0,
      14,
    );
    box(x, 4.103, -99.361, 2.972, 0.168, 0.412, ivory);
    box(x, 4.072, -99.577, 2.822, 0.057, 0.086, gold);
    for (let i = -2; i <= 2; i++)
      fillet(
        x,
        2.365 + i * 0.507,
        -99.422,
        0.047,
        2.061,
        0.061,
        ivory,
        Math.PI,
        halfPI,
      );
    // A fluted upper pelmet with chased gold corner blocks.
    fillet(x, 3.937, -99.647, 0.105, 2.82, 0.154, gold, Math.PI, halfPI);
    for (const side of [-1, 1]) {
      const u = x + side * 1.313;
      fillet(u, 3.791, -99.66, 0.155, 0.363, 0.162, gold, Math.PI);
      relief(
        u,
        3.809,
        -99.745,
        0.097,
        0.097,
        0x844d2b,
        Math.PI,
        Math.PI / 4,
        0,
        8,
      );
    }
    // The silk swags face the visitor. A scalloped gold braid
    // follows the hem, with bullion drops at each tied end.
    for (let j = -4; j <= 4; j++) {
      const t = j / 4.5;
      const slope = 0.646 * t;
      relief(
        x + 1.385 * t,
        3.368 + 0.448 * t * t,
        -99.691,
        0.313 * Math.hypot(1, slope),
        0.039,
        gold,
        Math.PI,
        -Math.atan(slope),
      );
    }
    for (const d of [-1, 1]) {
      gem(x + d * 1.166, 3.765, -99.767, 0.158, 0.168, 0.122, gold);
      gem(x + d * 1.166, 3.61, -99.764, 0.109, 0.274, 0.094, gold);
    }
  }
  for (const x of [64.5, 69.5]) {
    box(x, 2.34, -116.71, 3.74, 1.89, 0.16, black);
    for (const d of [-1, 1]) {
      box(x, 2.341 + d * 0.931, -116.584, 3.78, 0.065, 0.126, 0x47505a);
      box(x + d * 1.854, 2.347, -116.587, 0.071, 1.818, 0.11, 0x47505a);
    }
    // The Situation and Deal rooms each get their own recessed display.
    panel(x === 64.5 ? 2 : 21, x, 2.343, -116.606, 3.579, 1.698);
    relief(x, 1.411, -116.513, 0.037, 0.015, 0xffdf90);
    for (const d of [-1, 1]) {
      const u = x + d * 2.091;
      box(u, 2.34, -116.68, 0.216, 1.818, 0.164, walnut);
      relief(u, 2.327, -116.584, 0.102, 1.589, 0xffebcf);
      for (const s of [-1, 1])
        relief(u, 2.343 + s * 0.794, -116.579, 0.155, 0.036, gold);
    }
    box(x, 0.596, -116.502, 3.687, 0.982, 0.473, walnut);
    box(x, 1.13, -116.491, 3.842, 0.097, 0.561, 0xe6dcc7, 0, 0, 0, 2);
    for (let j = -2; j <= 2; j++) {
      const u = x + j * 0.728;
      relief(u, 0.611, -116.258, 0.678, 0.881, wood);
      relief(u, 0.611, -116.25, 0.603, 0.809, walnut);
      box(u, 0.862, -116.209, 0.134, 0.029, 0.077, gold);
    }
  }
  block(49, -103.21, 1.22, 0.76, 1.26, wood);
  panel(1, 49, 0.81, -102.777, 0.692, 0.692, 0, 0, circle);
  box(49, 1.232, -103.192, 1.347, 0.112, 0.858, walnut);
  box(49, 0.107, -103.205, 1.323, 0.18, 0.811, walnut);
  box(49, 0.713, -102.805, 1.081, 0.954, 0.043, navy);
  // Suspend the briefing insignia above the existing open passage.
  box(49, 3.002, -103.801, 3.772, 1.266, 0.174, 0x113d6e);
  box(49, 2.355, -103.804, 3.845, 0.054, 0.218, gold);
  obj(circle, 49, 2.965, -103.694, 2.15, 1.175, 1, ivory);
  panel(12, 49, 2.965, -103.679, 2.1, 1.124, 0, 0, circle);
  for (const d of [-1, 1]) {
    box(49 + d * 0.55, 0.69, -102.779, 0.049, 0.906, 0.059, walnut);
    box(49 + d * 1.292, 1.361, -103.803, 0.374, 2.253, 0.168, 0x113d6e);
    relief(49 + d * 1.284, 1.394, -103.714, 0.022, 2.087, gold);
  }

  for (const x of [47, 47.78, 50.22, 51])
    for (const z of [-101.41, -100.38]) chair(x, z, 0, navy);
  for (const x of [62.1, 66, 70]) chandelier(x, -101.45, true);
  // Locate the paired engaged columns between the windows so the
  // garden light and the long axis of the East Room stay clear.
  for (const x of [64, 68]) {
    for (const d of [-1, 1]) {
      const u = x + d * 0.395;
      column(u, -99.451, 4.3, 0.124);
      relief(u, 2.15, -99.586, 0.062, 3.58, 0xeee0cc, Math.PI);
    }
    box(x, 4.222, -99.49, 1.237, 0.204, 0.57, ivory);
    relief(x, 2.513, -99.351, 0.482, 2.114, gold, Math.PI);
    relief(x, 2.513, -99.366, 0.399, 2.025, 0x92724f, Math.PI, 0, 0, 3);
    box(x, 0.397, -99.584, 1.043, 0.166, 0.464, wood);
    pad(x, 0.557, -99.586, 1.061, 0.193, 0.497, 0xd9b05f, 0, 0, 0, 19);
    for (const d of [-1, 1])
      box(
        x + d * 0.393,
        0.177,
        -99.692,
        0.086,
        0.354,
        0.131,
        wood,
        0,
        d * 0.113,
      );
  }

  // The East Room concert grand has a curved case and an open lid, both
  // formed from the same outline. The ebony keys sit above the ivory bed.
  {
    const x = 69.996,
      z = -103.067,
      ebony = 0x291916;
    const rim = new T.Shape();
    rim.moveTo(0, 0);
    rim.lineTo(1.365, 0);
    rim.bezierCurveTo(1.966, -0.024, 1.903, -0.608, 1.501, -0.709);
    rim.bezierCurveTo(0.739, -0.838, 0.978, -1.236, 0.334, -1.288);
    rim.lineTo(0, -1.288);
    rim.closePath();
    const casing = new T.ExtrudeGeometry(rim, {
      curveSegments: 6,
      bevelEnabled: false,
    });
    gradient(casing);
    for (const [y, thickness, c, angle] of [
      [0.683, 0.271, 0x693526, 0],
      [0.948, 0.024, gold, 0],
      [0.978, 0.043, ebony, 0.583],
    ])
      obj(
        casing,
        x,
        y,
        z,
        0.912,
        1,
        thickness,
        c,
        0,
        0,
        -halfPI - angle,
        c === gold ? 8 : 7,
      );
    // Veneered fallboard, gilt manufacturer’s cartouche and the
    // fine shadow line over the ivory keys.
    fillet(
      x - 0.006,
      0.867,
      z + 0.644,
      0.143,
      1.227,
      0.041,
      ebony,
      -halfPI,
      halfPI,
      0,
      7,
    );
    relief(x - 0.03, 0.865, z + 0.644, 0.175, 0.029, gold, -halfPI);
    // Three carved gilt legs, braces and the lyre with its pedals.
    for (const [u, v] of [
      [0.038, 0.111],
      [0.038, 1.17],
      [1.438, 0.287],
    ]) {
      cyl(x + u, 0.392, z + v, 0.094, 0.611, 0.094, gold);
      gem(x + u, 0.111, z + v, 0.167, 0.125, 0.168, gold);
      for (const sign of [-1, 1])
        gem(
          x + u + sign * 0.077,
          0.526,
          z + v,
          0.093,
          0.336,
          0.211,
          gold,
          0,
          -sign * 0.476,
        );
    }
    box(x + 0.096, 0.402, z + 0.638, 0.062, 0.553, 0.087, ebony);
    for (let k = -1; k <= 1; k++)
      box(x + 0.036, 0.141, z + 0.638 + k * 0.051, 0.192, 0.034, 0.039, gold);
    box(x + 0.542, 1.218, z + 0.839, 0.037, 0.738, 0.032, ebony, 0, 0, -0.528);
    box(x - 0.113, 0.721, z + 0.644, 0.286, 0.084, 1.311, ebony);
    box(x - 0.12, 0.768, z + 0.644, 0.233, 0.041, 1.219, ivory);
    for (let i = 0; i < 51; i++) {
      const b = z + 0.058 + i * 0.02346;
      relief(x - 0.128, 0.791, b, 0.214, 0.002, 0x5e4938, 0, 0, -halfPI);
      if (i % 7 !== 1 && i % 7 !== 4)
        relief(x - 0.068, 0.803, b, 0.129, 0.014, black, 0, 0, -halfPI);
    }
    // Open score, brass music rack and soundboard strings.
    for (const k of [-1, 1]) {
      box(
        x - 0.054,
        1.017,
        z + 0.644 + k * 0.135,
        0.016,
        0.286,
        0.269,
        ivory,
        k * 0.113,
        0,
        0,
        0,
      );
      gem(x - 0.02, 0.859, z + 0.641 + k * 0.204, 0.063, 0.094, 0.076, gold);
    }
    for (let i = 0; i < 16; i++)
      relief(
        x + 0.705,
        0.977,
        z + 0.087 + 0.032 * i,
        1.265,
        0.009,
        0x956335,
        0,
        0,
        -halfPI,
        8,
      );
    wall(70.682, -102.443, 1.771, 1.265, 1.064);
  }
  // East Room. Overmantel mirrors, paired marble fireplaces and the
  // full-length Washington portrait occupy the same sight line as
  // the three crystal chandeliers. Leave the centre aisle clear.
  oil(washingtonOil, 71.756, 2.253, -101.5, 1.45, 2.292, -Math.PI / 2);
  oil(adamsOil, 60.197, 2.359, -101.5, 1.389, 1.685, Math.PI / 2);
  for (const sign of [-1, 1]) {
    const x = 66 + sign * 3.3;
    box(x, 0.596, -103.741, 2.2, 1.192, 0.281, 0xf7eada, 0, 0, 0, 2);
    fillet(x, 0.523, -103.579, 1.599, 1.049, 0.043, 0x3d3530);
    relief(x, 0.482, -103.538, 1.424, 0.954, black);
    box(x, 1.21, -103.721, 2.378, 0.126, 0.456, ivory, 0, 0, 0, 2);
    box(x, 1.125, -103.558, 2.293, 0.046, 0.131, gold);
    box(x, 1.303, -103.62, 2.533, 0.083, 0.364, 0xead7b5, 0, 0, 0, 2);
    box(x, 2.612, -103.775, 1.758, 2.538, 0.233, gold);
    relief(x, 2.612, -103.621, 1.609, 2.381, 0x6a5340);
    relief(x, 2.612, -103.588, 1.542, 2.315, 0xa79775, 0, 0, 0, 3);
    // Antique mirrored panels, divided by fine gilt glazing bars.
    for (const d of [-1, 1]) {
      relief(
        x + d * 0.568,
        2.621,
        -103.581,
        0.016,
        2.276,
        0xe4c16e,
        0,
        0,
        0,
        8,
      );
      relief(
        x,
        2.621 + d * 0.903,
        -103.577,
        1.514,
        0.019,
        0xe4c16e,
        0,
        0,
        0,
        8,
      );
      for (const k of [-1, 1])
        relief(
          x + d * 0.661,
          2.621 + k * 1.014,
          -103.572,
          0.017,
          0.249,
          gold,
          0,
          k * d * 0.682,
        );
    }
    box(x, 3.902, -103.636, 1.964, 0.113, 0.324, gold);
    gem(x, 4.012, -103.631, 0.639, 0.213, 0.272, gold);
    // Mirror crowns have an alternating row of gilt lambrequins with
    // a fan of palm leaves at each corner and a bead on the jamb.
    for (const side of [-1, 1]) {
      const u = x + side * 0.837;
      fillet(u, 2.597, -103.588, 0.085, 2.424, 0.143, gold);
      for (const dir of [-1, 1]) {
        const y = 2.579 + dir * 1.087;
        relief(u, y, -103.503, 0.14, 0.14, 0x996a2a, 0, Math.PI * 0.25, 0, 8);
        gem(u, y, -103.494, 0.09, 0.111, 0.067, gold);
      }
      for (let i = 0; i < 5; i++) {
        const a = side * (0.23 * i + 0.19);
        gem(
          x + side * 0.598 + 0.112 * Math.sin(a),
          3.919 + 0.137 * Math.cos(a),
          -103.539,
          0.081,
          0.263,
          0.104,
          gold,
          0,
          -a,
        );
      }
    }
    for (let j = -6; j <= 6; j++)
      relief(
        x + j * 0.122,
        3.777,
        -103.573,
        0.084,
        0.142 + (j % 2 ? 0.048 : 0),
        gold,
        0,
        0,
        0,
        8,
      );
    // Mantel clock and bracket feet. Hands are individual blued-steel inlays.
    box(x, 1.408, -103.581, 0.603, 0.115, 0.19, walnut);
    cyl(x, 1.651, -103.588, 0.398, 0.172, 0.398, gold, 0, 0, halfPI);
    obj(saucer, x, 1.651, -103.497, 0.326, 0.326, 1, 0xf8edcf);
    for (let k = 0; k < 12; k++) {
      const a = (k * TAU) / 12;
      relief(
        x + 0.131 * Math.sin(a),
        1.651 + 0.131 * Math.cos(a),
        -103.493,
        0.009,
        0.032,
        walnut,
        0,
        -a,
      );
    }
    relief(x - 0.036, 1.681, -103.487, 0.014, 0.101, black, 0, 0.903);
    relief(x + 0.051, 1.682, -103.485, 0.011, 0.133, black, 0, -1.023);
    gem(x, 1.885, -103.591, 0.107, 0.119, 0.104, gold);
    for (const s of [-1, 1]) {
      gem(
        x + s * 0.226,
        1.527,
        -103.578,
        0.127,
        0.233,
        0.17,
        gold,
        0,
        s * 0.317,
      );
      relief(x + s * 0.226, 1.387, -103.481, 0.084, 0.091, gold);
    }
    for (const j of [-1, 1]) {
      box(
        x + j * 0.944,
        0.569,
        -103.539,
        0.172,
        1.123,
        0.129,
        ivory,
        0,
        0,
        0,
        2,
      );
      box(x + j * 0.81, 2.607, -103.565, 0.048, 2.517, 0.091, gold);
      const a = x + j * 0.984;
      cyl(a, 1.392, -103.534, 0.201, 0.101, 0.201, gold);
      cyl(a, 1.611, -103.534, 0.066, 0.461, 0.066, gold);
      gem(a, 1.639, -103.534, 0.139, 0.262, 0.139, gold);
      box(a, 1.837, -103.534, 0.384, 0.032, 0.042, gold);
      for (const k of [-1, 0, 1]) {
        const u = a + k * 0.184,
          h = k ? 1.962 : 2.041;
        cyl(u, h, -103.534, 0.054, k ? 0.249 : 0.413, 0.054, ivory);
        gem(
          u,
          h + (k ? 0.183 : 0.252),
          -103.534,
          0.072,
          0.148,
          0.072,
          0xffdf90,
        );
      }
    }
    // Brass fire dogs, darkened herringbone fireback and inset hearth.
    relief(x, 0.494, -103.512, 1.311, 0.839, 0x38271d, 0, 0, 0, 15);
    box(x, 0.053, -103.385, 2.073, 0.095, 0.579, 0xdeceb0, 0, 0, 0, 2);
    for (const d of [-1, 1]) {
      const u = x + d * 0.476;
      box(u, 0.342, -103.229, 0.048, 0.469, 0.062, gold);
      gem(u, 0.58, -103.229, 0.105, 0.155, 0.112, gold);
      box(u, 0.175, -103.349, 0.086, 0.055, 0.307, gold);
      box(u, 0.093, -103.213, 0.153, 0.149, 0.08, walnut);
      box(
        x,
        0.22 + d * 0.051,
        -103.382,
        1.06,
        0.115,
        0.145,
        d > 0 ? wood : walnut,
        0,
        0.131 * d,
      );
    }
    for (let j = -4; j <= 4; j++)
      box(
        x + j * 0.099,
        0.23,
        -103.243,
        0.028,
        0.237,
        0.025,
        black,
        0,
        0,
        -0.186,
      );
    box(x, 0.345, -103.242, 0.924, 0.026, 0.028, gold);
    // Gilt uprights either side of the hearth.
    for (const u of [-1.544, 1.544]) {
      box(x + u, 2.402, -103.787, 0.279, 2.776, 0.204, stone);
      fillet(x + u, 2.402, -103.672, 0.133, 2.521, 0.063, ivory);
      box(x + u, 3.832, -103.778, 0.401, 0.143, 0.279, gold);
    }
  }
  for (const y of [4.055, 4.237]) {
    for (const d of [-1, 1])
      box(
        66,
        y,
        -101.5 + 2.119 * d,
        11.688,
        0.086,
        0.171,
        y > 4.1 ? gold : ivory,
      );
  }
  for (const x of [62.1, 66, 70]) {
    box(x, 4.36, -101.5, 3.74, 0.139, 4.136, ivory);
    relief(x, 4.248, -101.5, 3.56, 3.948, stone, 0, 0, halfPI);
    relief(x, 4.207, -101.5, 3.43, 3.826, ivory, 0, 0, halfPI);
    for (const d of [-1, 1]) {
      relief(x + 1.52 * d, 4.184, -101.5, 0.051, 3.301, gold, 0, 0, halfPI);
      relief(x, 4.184, -101.5 + d * 1.645, 3.052, 0.051, gold, 0, 0, halfPI);
      for (const s of [-1, 1]) {
        relief(
          x + d * 1.278,
          4.177,
          -101.5 + s * 1.404,
          0.687,
          0.044,
          gold,
          d * s * Math.PI * 0.25,
          0,
          halfPI,
        );
      }
    }
    // Rays on the plaster rosette around each suspension point.
    for (let i = 0; i < 16; i++) {
      const t = (i * TAU) / 16;
      relief(
        x + 0.879 * Math.sin(t),
        4.164,
        -101.5 + 0.879 * Math.cos(t),
        0.087,
        0.311,
        ivory,
        t,
        0,
        halfPI,
      );
    }
    obj(
      circle,
      x,
      4.187,
      -101.5,
      2.169,
      2.169,
      1,
      0xdecaa2,
      0,
      0,
      Math.PI / 2,
      5,
    );
  }
  box(66, 0.032, -101.5, 11, 0.018, 3.016, 0xd4b575, 0, 0, 0, 6);
  box(66, 0.049, -101.5, 10.72, 0.016, 2.731, 0xeee0c6, 0, 0, 0, 6);
  for (const d of [-1, 1])
    box(66, 0.062, -101.5 + d * 1.258, 10.39, 0.012, 0.027, 0x9c7944);
  // The state dining room has sea-green panelling and an oil over each console.
  for (const d of [-1, 1]) {
    const x = 43 + d * 2.742;
    oil(
      d > 0 ? jeffersonOil : lincolnOil,
      x,
      2.508,
      -101.483,
      1.061,
      1.361,
      (-d * Math.PI) / 2,
    );
    box(x, 1.024, -101.483, 0.339, 0.099, 1.872, walnut);
    for (const s of [-1, 1]) {
      const b = -101.483 + s * 0.621;
      const u = x - 0.054 * d;
      flowers(u, 1.077, b, 0.914, 0xc24b47);
      gem(u, 0.873, b, 0.121, 0.141, 0.121, gold);
    }
    relief(x - d * 0.173, 0.958, -101.483, 1.811, 0.043, gold, -d * halfPI);
    for (const dz of [-0.742, 0.742]) {
      cyl(x, 0.513, -101.483 + dz, 0.111, 0.958, 0.111, wood);
      cyl(x, 0.924, -101.483 + dz, 0.145, 0.079, 0.145, gold);
    }
  }
  for (const d of [-1, 1]) {
    for (const i of [-1, 0, 1]) {
      const a = 43 + 0.899 * i;
      const z = -101.5 + d * 0.366;
      // Reveal a porcelain salad plate inside the gilt-rimmed charger.
      // Keep the folded linen and cutlery at the sides clear of the rim.
      cyl(a, 0.978, z, 0.242, 0.027, 0.242, ivory, 0, 0, 0, 2);
      relief(a, 0.995, z, 0.133, 0.133, 0x94aca3, Math.PI / 4, 0, -halfPI, 19);
      relief(a, 0.998, z, 0.041, 0.041, gold, Math.PI / 4, 0, -halfPI, 8);
      cyl(
        a + 0.196,
        1.079,
        -101.5 + d * 0.244,
        0.097,
        0.112,
        0.097,
        0xefe3cd,
        0,
        0,
        0,
        3,
      );
    }
  }
  // State dining room rose bowls and tapered candles.
  for (let j = 0; j < 3; j++) {
    const x = 43 + (j - 1) * 0.789;
    if (j === 1) {
      obj(conic, x, 1.07, -101.5, 0.291, 0.235, 0.291, 0xd5ece1, 0, 0, Math.PI);
      cyl(x, 0.949, -101.5, 0.191, 0.061, 0.191, gold);
      for (let k = 0; k < 14; k++) {
        const a = k * 2.39996,
          r = 0.242 * Math.sqrt(k / 14);
        gem(
          x + r * 0.793 * Math.sin(a),
          1.213,
          -101.5 + r * 0.793 * Math.cos(a),
          0.158,
          0.208,
          0.098,
          0x567246,
          a,
          0,
          0.809,
        );
        gem(
          x + r * Math.sin(a),
          1.326 - 0.476 * r,
          -101.5 + r * Math.cos(a),
          0.131,
          0.147,
          0.146,
          k % 3 === 2 ? 0xfffaf2 : 0xc84943,
          a,
        );
      }
      continue;
    }

    cyl(x, 1.074, -101.5, 0.062, 0.314, 0.062, gold);
    cyl(x, 1.233, -101.5, 0.071, 0.181, 0.071, ivory);
    gem(x, 1.361, -101.5, 0.062, 0.108, 0.062, 0xffdf90);
  }
  // Live briefing screens on the side walls, two hanging flags at
  // the lectern and inward-aimed studio lights above the seats.
  for (const d of [-1, 1]) {
    const x = 49 + 2.74 * d,
      yaw = -d * halfPI;
    box(x, 2.626, -101.367, 0.136, 1.157, 1.966, black);
    panel(d === 1 ? 21 : 2, x - d * 0.074, 2.626, -101.367, 1.817, 1.014, yaw);
    relief(x - d * 0.079, 2.094, -101.292, 0.061, 0.019, 0xffebcf, yaw);
    box(49 + 1.586 * d, 4.128, -101.469, 0.109, 0.392, 1.927, black);
    for (const s of [-1, 1]) {
      const u = 49 + 1.586 * d,
        z = -101.469 + s * 0.771;
      box(u, 3.891, z, 0.566, 0.217, 0.347, black, -d * 0.451, 0, 0.236);
      box(
        u,
        3.777,
        z - 0.032,
        0.493,
        0.037,
        0.281,
        0xffebcf,
        -d * 0.451,
        0,
        0.236,
      );
    }
    const a = 49 + 1.596 * d;
    cyl(a, 1.501, -103.213, 0.037, 2.981, 0.037, gold);
    gem(a, 3.086, -103.213, 0.149, 0.252, 0.155, gold);
    cyl(a, 0.117, -103.213, 0.286, 0.122, 0.286, walnut);
    const banner = new T.PlaneGeometry(1, 1, 10, 3);
    const p = banner.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = 0.5 - p.getY(i),
        u = p.getX(i) + 0.5;
      const span = 0.129 + 0.863 * Math.sqrt(v);
      p.setXYZ(
        i,
        d * ((d < 0 ? 1 - u : u) * span - 0.421),
        0.5 - v - 0.138 * (1 - v) ** 3 * (d < 0 ? 1 - u : u),
        0.067 * Math.sin(u * 15 + v * 0.17),
      );
    }
    banner.computeVertexNormals();
    panel(13, a + d * 0.307, 1.681, -103.181, 0.704, 2.443, 0, 0, banner);
  }
  // Press briefing backdrop, blue curtain, gold cord and lectern microphones.
  for (const d of [-1, 1]) {
    obj(
      curtains[d > 0 ? 1 : 0],
      49,
      0,
      -103.782,
      1.977,
      0.999,
      0.791,
      0x153b63,
      0,
      0,
      0,
      14,
    );
    box(49 + d * 2.007, 1.486, -103.51, 0.629, 0.067, 0.132, gold);
    cyl(
      49 + d * 0.128,
      1.375,
      -103.162,
      0.032,
      0.278,
      0.032,
      black,
      0,
      0,
      0.381,
    );
    orb(49 + d * 0.128, 1.5, -103.102, 0.071, 0.083, 0.104, black);
  }
  box(49, 3.927, -103.717, 2.475, 0.776, 0.081, navy);
  panel(10, 49, 3.905, -103.662, 2.084, 0.429);
  for (const x of [46.0, 56, 66]) {
    // Cross Hall lanterns. The moulded collar tucks into the coffer.
    cyl(x, 3.899, -105.5, 0.053, 0.786, 0.053, gold);
    cyl(x, 3.521, -105.5, 0.619, 0.063, 0.619, gold);
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      const u = x + 0.366 * Math.sin(a),
        v = -105.5 + 0.366 * Math.cos(a);
      box(
        x + 0.239 * Math.sin(a),
        3.501,
        -105.5 + 0.239 * Math.cos(a),
        0.038,
        0.036,
        0.316,
        gold,
        a,
      );
      cyl(u, 3.607, v, 0.044, 0.212, 0.044, gold);
      gem(u, 3.778, v, 0.094, 0.186, 0.094, 0xffed9f);
      gem(u, 3.372, v, 0.131, 0.245, 0.131, 0xffebcf);
      gem(
        x + 0.154 * Math.sin(a),
        3.7,
        -105.5 + 0.154 * Math.cos(a),
        0.065,
        0.419,
        0.076,
        ivory,
        a,
        0,
        -0.471,
      );
    }
    gem(x, 3.291, -105.5, 0.269, 0.531, 0.269, gold);
  }
  chandelier(56, -101.41);
  const rooms = finish(false);

  // Opaque sections of the perimeter and office partitions. Keep the entire
  // cross hall, front entrance and side doorways open to sight lines.
  const sightlines = [
    [0, -117, 40, 72, 7.3],
    [0, -99, 40, 54.25, 7.3],
    [0, -99, 57.75, 72, 7.3],
    [1, 40, -117, -107, 7.3],
    [1, 40, -104, -99, 7.3],
    [1, 72, -117, -107, 7.3],
    [1, 72, -104, -99, 7.3],
    ...[
      [40, 41.43],
      [43.57, 46.43],
      [48.57, 54.2],
      [57.8, 63.43],
      [65.57, 68.43],
      [70.57, 72],
    ].map(([a, b]) => [0, -107, a, b, 4.45]),
    ...[
      [40, 41.93],
      [44.07, 47.93],
      [50.07, 54.2],
      [57.8, 64.93],
      [67.07, 72],
    ].map(([a, b]) => [0, -104, a, b, 4.45]),
    ...[45, 50, 62, 67].map((x) => [1, x, -117, -107, 4.45]),
    ...[46, 52, 60].map((x) => [1, x, -104, -99, 4.45]),
    // When looking west from the new district, avoid submitting the
    // residence behind the Capitol wings and the first row of towers.
    [1, 80.24, -143.1, -129, 7],
    [1, 85, -108, -100, 14],
    [1, 85, -117, -109, 18],
    [1, 87, -96.5, -87.5, 10],
  ];
  // Re-evaluate trim outside the house less frequently than fine indoor
  // geometry. Each batch still covers the full camera motion guard band.
  const cullTrim = landmarkVisibility(
    camera,
    group.position,
    [exteriorTrim],
    sightlines,
    0.386,
    3.49,
  );
  // Keep the curtains, hanging cords and sash in the same vertical
  // cell. The horizontal grid still separates neighbouring rooms.
  const cullRooms = landmarkVisibility(
    camera,
    group.position,
    [rooms],
    sightlines,
    0.242,
    [3.07, 4.41, 3.07],
  );

  // The upper storey and south elevation have opaque glass. The only
  // clear sight lines between the public rooms and the lawn pass through
  // the front entrance and Cross Hall doors. Pad the jambs and lintels
  // generously so a turn on the threshold can never clip nearby trim.
  const outsideView = new T.Frustum(),
    doorMatrix = new T.Matrix4();
  const openings = [
    new T.Box3(new T.Vector3(54, 1.85, -99.5), new T.Vector3(58, 6.05, -98.5)),
    ...[40, 72].map(
      (x) =>
        new T.Box3(
          new T.Vector3(x - 0.5, 1.85, -107.4),
          new T.Vector3(x + 0.5, 6.05, -103.6),
        ),
    ),
  ];
  const outsideVisible = (door) => outsideView.intersectsBox(door);
  const houseCount = batches.length;
  begin(58, -141, 276);
  const shaft = new T.CylinderGeometry(1.45, 2.13, 1, 4);
  gradient(shaft);
  const point = new T.ConeGeometry(1.45, 1, 4);
  gradient(point);
  obj(shaft, 58, 12.7, -141, 1, 25.4, 1, ivory, 0.7854);
  obj(point, 58, 26.86, -141, 1, 3, 1, stone, 0.7854);
  block(58, -141, 3.9, 3.9, 0.87, trim);
  wall(58, -141, 3.1, 3.1, 25);
  for (let i = 0; i < 10; i++) {
    const t = (i * TAU) / 10;
    nationalFlag(58 + 6.9 * Math.sin(t), 4.5, -141 + 6.9 * Math.cos(t), 1.42);
  }
  finish();

  const east = new T.Group();
  east.name = "Capitol and Wall Street";
  east.position.copy(group.position);
  scene.add(east);
  const civic = createCivic(east, instrument, camera, wall);

  begin(56, -101, 132);
  for (const side of [-1, 1])
    box(56, 0.031, -92.8 + side * 2.08, 45, 0.069, 0.22, trim);
  for (const x of [43, 67]) wall(x, -92.8, 5.36, 2.01, 0.86);
  // Keep the entire rotor disc clear of the north-west corner.
  const [hx, hz] = westPad;
  cyl(hx, -0.106, hz, 9.75, 0.344, 9.75, 0x6a7661);
  for (const s of [-1, 1]) box(hx + s, 0.07, hz, 0.42, 0.036, 3.38, ivory);
  box(hx, 0.073, hz, 2, 0.036, 0.4, ivory);
  wall(hx, hz, 4.9, 2.42, 2.95);
  finish();
  const protest = demonstration(group, instrument, camera);
  const arrivals = reception(group, instrument, true, camera);
  const motorcade = fleet(group, instrument, true, camera);
  const gardenUpdate = gardens(
    group,
    instrument,
    true,
    camera,
    (x, z, w, d, h) => wall(56 + x, -108 + z, w, d, h),
  );
  const fountains = [
    [56, -87.02],
    [74, -139],
  ];
  // Blighted gardens and a barricaded fountain after the first few deposits.
  begin(56, -91, 113);
  for (const [x, z] of fountains) {
    for (const s of [-1, 1])
      box(x + s * 0.85, 0.61, z + 2.4, 0.117, 1.22, 0.119, walnut);
    box(x, 1.13, z + 2.41, 2.21, 0.49, 0.093, gold);
    for (let j = -3; j <= 3; j++)
      box(x + j * 0.31, 1.13, z + 2.47, 0.132, 0.49, 0.031, black, 0, 0.36);
  }
  const barriers = finish();
  function update(dt, t, p, s) {
    group.visible = east.visible =
      !s.underground && (p.x - 77) ** 2 + (p.z + 117) ** 2 < 310 ** 2;
    if (!group.visible) return;
    // Deep in the offices the opaque back wall and perpendicular
    // gallery mask the skyline. The exterior title shot uses dt=0.
    const inBackOffice =
      dt > 0 && p.x > 41 && p.x < 71 && p.z < -108.6 && p.z > -116.85;
    const openAxis = Math.abs(p.x - 56) < 5.92;
    for (let i = 0; i < batches.length; i++) {
      const b = batches[i];
      if (inBackOffice && i >= houseCount && (!openAxis || i === houseCount)) {
        b.visible = false;
        continue;
      }
      const { x, z, range } = b.userData;
      const d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
      b.visible = d2 < range * range;
      if (!b.visible) continue;
      const shadow = d2 < 69 ** 2;
      if (b.userData.shadow !== shadow) {
        b.userData.shadow = shadow;
        for (const mesh of b.children)
          if (mesh.userData.caster) mesh.castShadow = shadow;
      }
    }
    const eye = camera?.position || p;
    // Retain the column silhouettes in both shadow cascades. The colour
    // pass can skip all 24 outside shafts when no doorway is in view.
    let enclosed = false;
    if (
      camera &&
      eye.x > 40.58 &&
      eye.x < 71.42 &&
      eye.y > 2.11 &&
      eye.y < 6.18
    ) {
      if (eye.z < -117.6) rooms.visible = false;
      else if (eye.z > -116.4 && eye.z < -99.6 && exteriorTrim.visible) {
        outsideView.setFromProjectionMatrix(
          doorMatrix.multiplyMatrices(
            camera.projectionMatrix,
            camera.matrixWorldInverse,
          ),
        );
        enclosed = !openings.some(outsideVisible);
        exteriorTrim.visible = !enclosed;
      }
    }
    porticoLevel((eye.x - 56) ** 2 + (eye.z + 108) ** 2, enclosed);
    if (rooms.visible) cullRooms();
    if (exteriorTrim.visible) cullTrim();
    const closed = s.bank >= 1e6;
    gardenUpdate(t, p, s);
    barriers.visible = barriers.visible && closed;
    protest(t, p, s, inBackOffice);
    motorcade(t, p, s);
    arrivals(t, p, s);
    for (const flag of flags)
      flag.visible = flag.position.distanceToSquared(p) < 154 ** 2;
    // Keep updating the audio sources, even when opaque walls screen
    // the residence and grounds from the camera inside the other halls.
    if (civic.update(t, p, s, inBackOffice)) group.visible = false;
  }
  update(0, 0, new T.Vector3(points.start[0], 2, points.start[1]), {
    chapter: 1,
    bank: 0,
  });
  return {
    walls,
    points,
    civic,
    update,
    arrivals,
    motorcade,
    fountains: gardenUpdate.fountains,
  };
}
