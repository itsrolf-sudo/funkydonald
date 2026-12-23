// Washington, the Mall and the Exchange share one small painted detail atlas.
// Heights below are measured from the plaza. Only physical walls and furnishings
// go into the collision list. Cornices, panel mouldings and artwork stay visual.
import * as T from "three";
import { architecturalMaterial } from "./architecture.js";
const TAU = Math.PI * 2;
const ivory = 0xfff5dd,
  stone = 0xe5dfce,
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
function atlas() {
  const a = document.createElement("canvas");
  a.width = a.height = 1024;
  const c = a.getContext("2d");
  const tile = (index, bg) => {
    c.setTransform(1, 0, 0, 1, 256 * (index % 4), 256 * (index >> 2));
    c.fillStyle = bg;
    c.fillRect(0, 0, 256, 256);
  };
  const rect = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  function star(x, y, r) {
    c.beginPath();
    for (let j = 0; j < 10; j++) {
      const t = (j * Math.PI) / 5,
        h = j % 2 ? r * 0.42 : r;
      c.lineTo(x + h * Math.sin(t), y - h * Math.cos(t));
    }
    c.closePath();
    c.fill();
  }
  const text = (s, x, y, size, col, font = "Georgia, serif") => {
    c.fillStyle = col;
    c.font = "bold " + size + "px " + font;
    c.textAlign = "center";
    c.fillText(s, x, y, 236);
  };
  const gilt = "#edbf6d",
    flagBlue = "#132858",
    flagRed = "#c52c3a",
    paper = "#fff7da";
  tile(0, paper);
  for (let j = 0; j < 13; j += 2) rect(0, (256 * j) / 13, 256, 20, flagRed);
  rect(0, 0, 111, 138, flagBlue);
  c.fillStyle = paper;
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 6 - (j % 2); i++)
      star(9 + i * 18 + (j % 2) * 9, 9 + j * 15, 6.6);
  tile(1, flagBlue);
  for (let j = 0; j < 9; j++) {
    c.strokeStyle = j === 4 ? paper : gilt;
    c.lineWidth = j % 3 === 0 ? 3 : 1;
    c.beginPath();
    c.arc(128, 128, 124 - j * 4, 0, TAU);
    c.stroke();
  }
  for (let j = 0; j < 30; j++) {
    const t = (j * TAU) / 30;
    c.fillStyle = paper;
    star(128 + 105 * Math.sin(t), 128 - 105 * Math.cos(t), 6);
  }
  for (let j = 0; j < 2; j++) {
    c.save();
    c.translate(128, 124);
    c.scale(j ? -1 : 1, 1);
    for (let i = 0; i < 9; i++) {
      c.fillStyle = i % 2 ? "#d59836" : gilt;
      c.beginPath();
      c.ellipse(
        41 - i * 2,
        i * 6 - 28,
        49 - i * 2.5,
        6,
        -0.44 + i * 0.12,
        0,
        TAU,
      );
      c.fill();
    }
    c.restore();
  }
  c.fillStyle = paper;
  c.beginPath();
  c.arc(128, 93, 16, 0, TAU);
  c.fill();
  rect(127, 87, 24, 7, gilt);
  rect(132, 84, 4, 4, flagBlue);
  rect(101, 105, 54, 52, paper);
  for (let j = 0; j < 7; j++) rect(102 + 8 * j, 119, 5, 38, flagRed);
  rect(101, 105, 54, 14, flagBlue);
  text("E PLURIBUS", 128, 179, 12, gilt);
  text("DONALD", 128, 194, 14, paper);
  tile(2, "#1e384d");
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 4; i++) {
      const lit = Math.cos(i * 94 + j * 31) > 0.58;
      rect(
        i * 64 + 4,
        j * 42 + 4,
        57,
        36,
        lit ? "#ffd790" : j % 2 ? "#35596a" : "#2f5266",
      );
      rect(i * 64 + 4, j * 42 + 4, 57, 6, lit ? "#bc7750" : "#172a39");
      rect(i * 64 + 11, j * 42 + 10, 2, 29, "#667577");
    }
  tile(3, "#f9ebc9");
  // Tree-lined garden seen through the sash. Cool sky above the warm lawn
  // gives the opaque window recess depth without another world render.
  const sky = c.createLinearGradient(0, 0, 0, 256);
  for (const [f, v] of [
    [0, "#66a6de"],
    [0.55, "#fffcf4"],
    [0.74, "#dae8b2"],
    [0.75, "#8db765"],
    [1, "#657f45"],
  ])
    sky.addColorStop(f, v);
  rect(0, 0, 256, 256, sky);
  let seed = 87;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < 75; j++) {
    const x = rand() * 256,
      h = 13 + rand() * 19 + 48 * ((x - 127) / 125) ** 2;
    rect(x, 190 - h, 0.7, h, "#81735b");
    for (let i = 0; i < 30; i++) {
      c.fillStyle = ["#829953", "#829860", "#608352", "#bdce7b", "#869f54"][
        i % 5
      ];
      c.beginPath();
      c.arc(
        x + (rand() - 0.5) * 0.74 * h,
        190 - h + (rand() - 0.4) * 0.58 * h,
        0.63 + rand() * 0.122 * h,
        0,
        TAU,
      );
      c.fill();
    }
  }
  for (let j = 0; j < 43; j++) {
    const t = rand();
    rect(
      rand() * 256,
      196 + 54 * t,
      4 + rand() * 34,
      0.4 + rand() * 1.5,
      "#eef5976a",
    );
  }
  rect(0, 0, 256, 256, "#fff4d130");
  const names = [
    "CABINET ROOM",
    "OVAL OFFICE",
    "RESIDENCE",
    "SITUATION ROOM",
    "DEAL ROOM",
    "STATE DINING ROOM",
    "PRESS ROOM",
    "EAST ROOM",
    "WALL STREET",
    "THE CAPITOL",
    "PRESS",
    "SAVE OUR PARKS",
  ];
  names.forEach((s, i) => {
    tile(i + 4, i === 11 ? "#b32630" : i === 8 ? "#155648" : flagBlue);
    c.lineWidth = 4;
    c.strokeStyle = gilt;
    c.strokeRect(6, 7, 244, 242);
    text(s, 128, 164, 96, paper);
  });
  const m = new T.CanvasTexture(a);
  m.colorSpace = T.SRGBColorSpace;
  m.anisotropy = 4;
  return m;
}

export function washington(scene, instrument) {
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
  const paint = typeof document !== "undefined" ? atlas() : null;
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
  const indoor = architecturalMaterial(instrument, "dcRoom");
  const facade = architecturalMaterial(instrument, "dcFacade");
  const unitBox = new T.BoxGeometry(),
    ball = new T.SphereGeometry(0.5, 8, 5);
  const post = new T.CylinderGeometry(0.5, 0.5, 1, 9),
    conic = new T.CylinderGeometry(0.43, 0.5, 1, 14);
  const plane = new T.PlaneGeometry(),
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
  const crystal = new T.OctahedronGeometry(0.5);
  const blossom = new T.IcosahedronGeometry(0.5);
  const cushion = new T.BoxGeometry(1, 1, 1, 3, 3, 3);
  // Rounded cushion corners and a flatter, padded crown.
  const cv = cushion.attributes.position;
  for (let j = 0; j < cv.count; j++) {
    const p = new T.Vector3().fromBufferAttribute(cv, j);
    const center = p.clone().multiplyScalar(2.45).clampScalar(-0.4, 0.4);
    cv.setXYZ(
      j,
      ...p.sub(center).normalize().multiplyScalar(0.148).add(center).toArray(),
    );
  }
  cushion.computeVertexNormals();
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
    flags = [],
    rotors = [];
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
  function finish(cast = true) {
    for (const { geo, m, list } of details) {
      const geom =
        m === indoor || m === facade ? instanceShapes(geo, list) : geo;
      const mesh = new T.InstancedMesh(geom, m, list.length);
      list.forEach(([matrix, col], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color.setHex(col));
      });
      mesh.userData.caster = mesh.castShadow = cast;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      bucket.add(mesh);
    }
    const { p, uv, n, i } = panels;
    if (i.length) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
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
  const cyl = (...args) => obj(post, ...args);
  const orb = (...args) => obj(ball, ...args);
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
      normal = new T.Vector3(0, 0, 1).applyQuaternion(q),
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
          n.push(...normal.toArray());
          uv.push(
            ((idx % 4) + 0.013 + a.uv.getX(j) * 0.974) / 4,
            1 - ((idx >> 2) + 0.987 - a.uv.getY(j) * 0.974) / 4,
          );
        }
        for (const k of geo.index.array) i.push(base + k);
      }
  }
  function column(x, z, h, r) {
    if (mat === facade && r > 0.2) {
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
      uv.setXY(j, uv.getX(j) * 0.242 + 0.004, 0.754 + 0.242 * uv.getY(j));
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
    const flag = new T.Mesh(g, painted);
    flag.position.set(x, y, z);
    bucket.add(flag);
    flags.push(flag);
    cyl(x, y - 1.64 * w, z, 0.033 * w, w * 3.4, 0.033 * w, gold);
    orb(x, y + 0.08 * w, z, 0.1 * w, 0.16 * w, 0.1 * w, gold);
  }
  function windowFrame(x, y, z, dir, w = 1.14, h = 2.35) {
    box(x, y, z, w + 0.23, h + 0.22, 0.13, ivory);
    box(x, y, z + dir * 0.08, w, h, 0.09, glass);
    box(x, y, z + dir * 0.15, 0.052, h, 0.04, stone);
    for (const t of [-0.233, 0, 0.233])
      box(x, y + t * h, z + dir * 0.137, w, 0.042, 0.04, stone);
    box(x, y - h * 0.5 - 0.05, z, w + 0.29, 0.12, 0.37, trim);
    box(x, y + h * 0.5 + 0.11, z, w + 0.3, 0.12, 0.27, stone);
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
      [0.68, 0],
      [0.68, 0.04],
      [0.57, 0.048],
      [0.57, 0.07],
      [0.5, 0.079],
      [0.433, 0.91],
      [0.482, 0.917],
      [0.482, 0.93],
      [0.57, 0.95],
      [0.61, 0.965],
      [0.55, 0.98],
    ].map(([r, h]) => new T.Vector2(r, h)),
    14,
  );
  gradient(shaftProfile);
  const tone = shaftProfile.attributes.color;
  for (let j = 0; j < tone.count; j++) {
    const value = [
      0.59, 0.84, 0.58, 1, 0.76, 0.89, 0.66, 0.78, 0.97, 0.8, 0.67,
    ][j % 11];
    tone.setXYZ(j, value, value, value);
  }
  // North and South porticos, upper residence and both wings.
  begin(56, -108, 244, facade);
  for (const dir of [-1, 1]) {
    const z = -108 + dir * 9;
    for (const s of [-1, 1]) {
      const x = 56 + s * 8.85;
      block(x, z, 14.3, 0.32, 7.35, stone);
      box(x, 0.28, z, 14.3, 0.52, 0.45, ivory);
    }
    box(56, 5.49, z, 3.4, 3.72, 0.32, stone);
    for (const [h, d, c] of [
      [3.93, 0.52, trim],
      [4.09, 0.56, ivory],
      [6.96, 0.53, ivory],
      [7.19, 0.81, ivory],
      [7.47, 0.69, stone],
    ])
      box(56, h, z, 32.4, 0.17, d, c);
    for (let j = -6; j <= 6; j++) {
      if (j === 0) continue;
      windowFrame(56 + 2.4 * j, 1.97, z + dir * 0.18, dir);
      windowFrame(56 + 2.4 * j, 5.49, z + dir * 0.18, dir, 1.2, 1.74);
    }
    for (let j = -5; j <= 5; j++) {
      if (Math.abs(j) < 2) continue;
      box(56 + j * 2.75, 4.02, z + dir * 0.21, 0.29, 6.09, 0.15, ivory);
    }
  }
  // The office ends at a curved bay, with the garden accessible via both side galleries.
  block(56, -117, 3.41, 0.32, 3.71, stone);
  for (const s of [-1, 1]) {
    const x = 56 + s * 16;
    // Lateral doors line up with the cross-hall.
    block(x, -111.98, 0.32, 10.04, 7.39, stone);
    block(x, -101.5, 0.32, 5, 7.39, stone);
    box(x, 5.49, -105.5, 0.32, 3.8, 3, stone);
    for (let j = -3; j <= 3; j++) {
      if (j !== 1)
        box(
          x + s * 0.22,
          2.05,
          -108 + j * 2.49,
          0.13,
          2.3,
          1.07,
          j === 1 ? stone : glass,
        );
      box(x + s * 0.22, 5.59, -108 + j * 2.49, 0.13, 1.75, 1.07, glass);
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
      box(a, 8, -109, 1.27, 2, 1.02, ivory);
      box(a, 9, -109, 1.39, 0.16, 1.14, trim);
    }
  }
  box(56, 4.54, -108, 32.3, 0.18, 18, stone);
  wall(56, -108, 32.3, 18, 3.25, 6.42);
  box(56, 7.31, -108, 32.3, 0.32, 18.41, stone);
  box(56, 7.66, -108, 29.65, 0.46, 16.78, 0x76766d);
  for (let j = 0; j < 6; j++) {
    const x = 50.25 + j * 2.3;
    column(x, -95.81, 6.96, 0.347);
    wall(x, -95.81, 0.69, 0.69, 7);
    const t = (j / 5 - 0.5) * 2.48,
      a = 56 + Math.sin(t) * 5.81,
      b = -117 - Math.cos(t) * 5.81;
    column(a, b, 6.91, 0.318);
    wall(a, b, 0.66, 0.66, 7);
  }
  box(56, 7.06, -97.28, 12.6, 0.61, 4.1, ivory);
  box(56, 7.15, -95.16, 12.91, 0.15, 0.31, trim);
  pediment(56, 7.29, -95.6, 12.6, 1);
  cyl(56, 7.02, -117, 12.6, 0.54, 12.6, ivory);
  cyl(56, 7.35, -117, 12.75, 0.14, 12.75, stone);
  cyl(56, 4.08, -117, 11.23, 0.28, 11.23, ivory);
  cyl(56, 4.51, -117, 11.03, 0.72, 11.03, stone);
  nationalFlag(56, 13, -108, 2.44);
  finish();
  // Shallow relief is culled as a single layer. Keep it out of both
  // shadow cascades, with darker reveals providing local contact.
  begin(56, -108, 70, facade);
  for (const dir of [-1, 1]) {
    const face = -108 + dir * 9.29;
    for (let i = -6; i <= 6; i++) {
      if (!i) continue;
      const x = 56 + i * 2.4;
      for (const [y, h] of [
        [1.97, 2.35],
        [5.49, 1.74],
      ]) {
        for (const s of [-1, 1]) {
          box(x + s * 0.615, y, face, 0.075, h + 0.08, 0.14, ivory);
          box(
            x + s * 0.685,
            y,
            face - 0.055 * dir,
            0.048,
            h + 0.22,
            0.11,
            trim,
          );
          box(
            x + s * 0.5,
            y + h * 0.5 + 0.03,
            face + dir * 0.035,
            0.107,
            0.24,
            0.155,
            stone,
          );
        }
        box(x, y + h * 0.5 + 0.075, face, 0.963, 0.077, 0.16, trim);
        box(x, y + h * 0.5 + 0.205, face, 1.64, 0.082, 0.236, ivory);
      }
      if (Math.abs(i) > 2) {
        if (i % 2) {
          for (const s of [-1, 1])
            box(
              x + s * 0.39,
              3.51,
              face,
              0.854,
              0.095,
              0.27,
              ivory,
              0,
              -s * 0.28,
            );
        } else box(x, 3.49, face, 1.66, 0.103, 0.26, stone);
      }
    }
    for (let j = -32; j <= 32; j++)
      box(56 + j * 0.493, 7.046, face, 0.205, 0.126, 0.154, stone);
    for (const y of [7.536, 7.894])
      box(56, y, face - dir * 0.5, 31.95, 0.094, 0.271, ivory);
    for (let j = -26; j <= 26; j++)
      box(
        56 + 0.593 * j,
        7.718,
        face - dir * 0.5,
        j % 5 ? 0.152 : 0.39,
        0.361,
        0.194,
        stone,
      );
  }
  for (let j = -15; j <= 15; j++)
    box(56 + j * 0.401, 7.269, -95.202, 0.192, 0.127, 0.18, stone);
  for (const side of [-1, 1]) {
    const x = 56 + side * 2.18,
      z = -98.605;
    box(x, 2.515, z - 0.16, 0.122, 0.65, 0.37, black);
    box(x, 2.491, z + 0.07, 0.271, 0.512, 0.271, 0xffdf90);
    for (const a of [-1, 1]) {
      box(x, 2.49 + a * 0.296, z + 0.07, 0.392, 0.083, 0.392, black);
      box(x + a * 0.137, 2.49, z + 0.21, 0.027, 0.54, 0.029, black);
    }
    box(x, 2.86, z + 0.07, 0.216, 0.094, 0.216, gold);
    box(56 + side * 1.79, 1.811, -98.728, 0.264, 3.64, 0.309, ivory);
    box(56 + side * 1.797, 3.43, -98.674, 0.413, 0.193, 0.36, ivory);
    box(56 + side * 1.776, 1.775, -98.55, 0.04, 3.27, 0.033, trim);
    // The side-gallery apertures are open to the garden.
    for (const j of [-3, -2, -1, 0, 1, 2, 3]) {
      for (const y of [2.05, 5.59]) {
        if (y < 3 && j === 1) continue;
        const x = 56 + 16.31 * side,
          z = -108 + 2.49 * j;
        box(x, y, z, 0.066, y < 3 ? 2.34 : 1.8, 0.053, ivory);
        for (let r = -1; r <= 1; r++)
          box(x, y + r * 0.48, z, 0.057, 0.042, 1.08, stone);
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
  panel(1, 56, 3.08, -98.761, 0.75, 0.75, 0, 0, circle);
  box(56, 3.135, -98.901, 3.391, 0.94, 0.182, navy);
  for (const side of [-1, 1]) {
    box(56 + side * 1.03, 3.086, -98.799, 1.048, 0.045, 0.049, gold);
    for (let j = 0; j < 3; j++)
      box(
        56 + side * (0.669 + j * 0.364),
        3.08,
        -98.797,
        0.034,
        0.601,
        0.051,
        stone,
      );
  }
  box(56, 2.692, -98.84, 3.54, 0.123, 0.271, ivory);
  finish(false);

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
  for (let j = 0; j < 45; j++)
    box(56, 0.018, -116.8 + 0.4 * j, 32, 0.004, 0.009, wood);
  box(56, 0.025, -105.5, 32, 0.01, 2.28, red);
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
  // Fluted pilasters, picture rails, wall panels and warm bracket lamps.
  for (const z of [-106.838, -104.162]) {
    const side = z < -105 ? 1 : -1;
    const doors = side > 0 ? [42.5, 47.5, 56, 64.5, 69.5] : [43, 49, 56, 66];
    for (let x = 40.8; x < 72; x += 1.36) {
      if (doors.some((a) => Math.abs(a - x) < (a === 56 ? 2.45 : 1.75)))
        continue;
      box(x, 0.45, z, 1.25, 0.67, 0.049, trim);
      box(x, 0.45, z + 0.03 * side, 1.14, 0.57, 0.041, stone);
      box(x, 2.3, z, 1.21, 2.27, 0.046, trim);
      box(x, 2.3, z + 0.026 * side, 1.145, 2.2, 0.034, ivory);
      box(x, 2.3, z + 0.054 * side, 0.107, 0.53, 0.172, gold);
      box(x, 2.52, z + 0.17 * side, 0.22, 0.38, 0.224, 0xffdf90);
      box(x, 2.304, z + 0.17 * side, 0.255, 0.055, 0.262, gold);
    }
    for (const x of doors) {
      for (const k of [-1, 1]) {
        const post = x + k * (x === 56 ? 1.91 : 1.17);
        box(post, 1.77, z, 0.24, 3.55, 0.202, ivory);
        box(post, 1.77, z + 0.117 * side, 0.112, 3.32, 0.037, stone);
        box(post, 3.413, z, 0.37, 0.122, 0.29, trim);
        box(post, 0.153, z, 0.318, 0.29, 0.298, stone);
      }
      box(x, 3.62, z, x === 56 ? 4.35 : 2.87, 0.085, 0.282, ivory);
    }
  }
  for (const x of [44, 50, 56, 62, 68]) {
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
      box(a, 0.459, -107.158, 1.11, 0.622, 0.078, trim);
      box(a, 0.459, -107.204, 1.035, 0.547, 0.053, ivory);
      box(a, 0.459, -107.243, 0.955, 0.462, 0.035, stone);
    }
    box(56 + side * 2.148, 1.818, -107.179, 0.276, 3.57, 0.228, ivory);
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
    box(x, 3.906, -112, 0.136, 0.088, 9.866, trim);
    box(x, 4.072, -112, 0.238, 0.204, 9.876, ivory);
    for (let k = -2; k <= 2; k++) {
      const z = -112 + 1.876 * k;
      box(x + n * 0.066, 0.641, z, 0.028, 0.706, 1.61, trim);
      box(x + n * 0.087, 0.641, z, 0.02, 0.631, 1.537, ivory);
      box(x + n * 0.04, 2.537, z, 0.056, 2.197, 1.601, trim);
      box(x + n * 0.086, 2.537, z, 0.042, 2.113, 1.524, ivory, 0, 0, 0, 21);
      if (k % 2) {
        box(x + n * 0.136, 2.537, z, 0.087, 1.359, 1.148, walnut);
        box(x + n * 0.187, 2.537, z, 0.055, 1.287, 1.081, gold);
        box(x + n * 0.222, 2.537, z, 0.032, 1.16, 0.941, navy);
        panel(
          1,
          x + n * 0.246,
          2.537,
          z,
          0.816,
          0.816,
          n * Math.PI * 0.5,
          0,
          circle,
        );
      }
    }
  }
  // A pleated, cinched fabric strip costs fewer triangles than stacked ellipsoids.
  function drapery(side, swag) {
    const fold = new T.PlaneGeometry(1, 1, 22, swag ? 2 : 5),
      { position: p } = fold.attributes;
    const cols = [];
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5,
        v = 0.5 - p.getY(i);
      const pleat = Math.sin(31.4 * u),
        pull = Math.sin(Math.PI * v * 0.86);
      if (swag) {
        const sag = 1 - (2 * u - 1) ** 2;
        p.setXYZ(
          i,
          (u - 0.5) * 2.44,
          4.017 - 0.237 * v - 0.294 * sag * (0.57 + v * 0.43),
          0.344 + 0.028 * pleat - 0.02 * v,
        );
      } else {
        const width = 0.65 - 0.336 * pull;
        p.setXYZ(
          i,
          side * (1.197 - width * (side === 1 ? 1 - u : u)),
          4.035 - 3.89 * v + 0.045 * pleat * v,
          0.214 + 0.068 * pleat + 0.07 * pull,
        );
      }
      const light = (swag ? 0.84 : 0.76) + 0.19 * pleat - 0.1 * v;
      cols.push(light, light, light);
    }
    fold.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    fold.computeVertexNormals();
    return fold;
  }
  const curtains = [drapery(-1, false), drapery(1, false)],
    swag = drapery(0, true);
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
      box(u, y, v, w, h, d, c, t, 0, 0, k);
    };
    detail(0, 2.204, 0.084, 1.958, 3.57, 0.033, 0xfff7dd, 17);
    const [px, pz] = bay(0, 0.114);
    panel(3, px, 2.204, pz, 1.905, 3.49, t);
    for (const k of [-1, 1]) {
      obj(curtains[k > 0 ? 1 : 0], x, 0, z, 1, 1, 1, 0xeabd62, t, 0, 0, 14);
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
    obj(swag, x, 0, z, 1, 1, 1, 0xe0ad4d, t, 0, 0, 14);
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
    for (let i = 0; i < 3; i++) {
      const z = -112 + i * 1.7;
      box(56 + side * 5.87, 1.89, z, 0.26, 3.79, 1.48, wood);
      for (let j = 0; j < 6; j++)
        box(56 + side * 5.78, 0.46 + j * 0.53, z, 0.34, 0.073, 1.56, walnut);
      for (let j = 0; j < 32; j++)
        box(
          56 + side * 5.72,
          0.69 + Math.floor(j / 8) * 0.53,
          z - 0.577 + (j % 8) * 0.164,
          0.23,
          0.352 + 0.086 * Math.sin(j * 7),
          0.135,
          [red, navy, sage, wood][j % 4],
        );
    }
    const fx = 56 + side * 2.55;
    cyl(fx, 1.91, -114.58, 0.06, 3.82, 0.06, gold);
    cyl(fx, 0.11, -114.58, 0.45, 0.18, 0.45, walnut);
    orb(fx, 3.87, -114.58, 0.22, 0.37, 0.22, gold);
    box(
      fx + 0.45 * side,
      2.18,
      -114.61,
      0.97,
      2.76,
      0.053,
      side < 0 ? 0xcd3e37 : navy,
    );
    if (side < 0)
      panel(0, fx - 0.44, 2.18, -114.56, 0.98, 2.72, 0, 0, verticalFlag());
    else panel(1, fx + 0.45, 2.29, -114.563, 0.91, 0.91, 0, 0, circle);
    for (let j = 0; j < 12; j++)
      box(fx + 0.086 * side * j, 0.74, -114.58, 0.047, 0.16, 0.056, gold);
    // Paired gilt lamps, leather settees, recessed side panels.
    const lx = 56 + side * 4;
    cyl(lx, 0.79, -112.93, 0.091, 1.55, 0.091, gold);
    cyl(lx, 0.12, -112.93, 0.5, 0.23, 0.5, walnut);
    obj(conic, lx, 1.65, -112.93, 0.84, 0.53, 0.84, 0xffdf90);
    orb(lx, 1.99, -112.93, 0.14, 0.23, 0.14, gold);
    const bx = 56 + side * 3.7;
    pad(bx, 0.41, -109.72, 0.941, 0.48, 2.49, 0xad6b3f, 0, 0, 0, 19);
    box(bx + side * 0.39, 0.78, -109.72, 0.31, 0.97, 2.74, walnut);
    for (const dz of [-1.3, 1.3])
      box(bx, 0.69, -109.72, 1.04, 0.68, 0.21, wood);
    for (let j = -1; j <= 1; j++) {
      const a = -109.72 + j * 0.81;
      pad(
        bx - side * 0.094,
        0.673,
        a,
        0.898,
        0.207,
        0.714,
        0xcf9867,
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
        0xc28858,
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
  function verticalFlag() {
    const g = new T.PlaneGeometry(1, 1).rotateZ(-Math.PI * 0.5);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    return g;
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
  // The carved Resolute desk is the first mission interaction.
  block(56, -113.94, 3.39, 1.15, 1.06, walnut);
  for (const [y, w, h, d, c] of [
    [0.12, 3.46, 0.14, 1.22, wood],
    [0.22, 3.43, 0.06, 1.21, gold],
    [0.91, 3.43, 0.07, 1.22, wood],
    [1.02, 3.51, 0.09, 1.28, gold],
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
      box(x, 0.557 + s * 0.201, -113.252, 0.362, 0.019, 0.037, gold);
      box(x + s * 0.181, 0.557, -113.252, 0.017, 0.387, 0.033, gold);
    }
    gem(x, 0.575, -113.236, 0.171, 0.222, 0.063, gold);
    box(x, 0.838, -113.224, 0.163, 0.021, 0.032, gold);
  }
  for (let i = -14; i <= 14; i++)
    box(56 + i * 0.114, 0.947, -113.301, 0.059, 0.046, 0.031, walnut);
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
  box(54.968, 1.57, -114.271, 0.549, 0.178, 0.233, 0x346e4c, 0, 0, 0, 3);
  box(54.968, 1.482, -114.271, 0.53, 0.015, 0.202, 0xffebcf);
  box(56, 1.14, -113.88, 1.43, 0.03, 0.75, sage);
  box(55.86, 1.163, -113.88, 0.39, 0.014, 0.57, ivory, -0.17);
  box(56.73, 1.16, -113.67, 0.35, 0.051, 0.23, walnut);
  box(56.73, 1.21, -113.67, 0.45, 0.09, 0.109, black);
  for (let j = 0; j < 3; j++)
    box(
      54.75,
      1.18 + 0.09 * j,
      -114,
      0.52,
      0.088,
      0.66,
      [red, navy, gold][j],
      -0.13 * j,
    );
  box(56, 1.09, -115.09, 1.18, 1.53, 0.32, walnut);
  pad(56, 1.08, -114.93, 1.17, 1.46, 0.324, 0x874632, 0, 0, 0, 22);
  for (let i = 0; i < 5; i++)
    orb(55.6 + i * 0.2, 1.58, -114.82, 0.057, 0.057, 0.057, gold);
  for (const x of [52, 56, 60]) {
    box(x, 4.338, -112, 0.177, 0.23, 9.8, trim);
    box(x, 4.338, -101.5, 0.177, 0.23, 4.9, trim);
  }
  for (let j = 0; j < 5; j++)
    box(56, 4.317, -115 + j * 3.5, 31.7, 0.196, 0.166, trim);
  // Rosette ceiling trim follows the axes of the rug and bowed office.
  for (const [r, y, w, col] of [
    [9.3, 4.178, 0.14, ivory],
    [9.07, 4.149, 0.065, gold],
    [8.865, 4.111, 0.08, stone],
    [8.73, 4.08, 0.03, gold],
  ]) {
    // Stamp each annular border as a narrow strip of coffer moulding.
    for (let j = 0; j < 32; j++) {
      const t = (j * TAU) / 32;
      box(
        56 + (r / 2) * Math.sin(t),
        y,
        -111.59 + (r / 2) * Math.cos(t),
        r * 0.099,
        0.078,
        w,
        col,
        t,
      );
    }
  }
  obj(
    circle,
    56,
    4.088,
    -111.59,
    8.83,
    8.83,
    1,
    0xeacf98,
    0,
    0,
    -Math.PI * 0.5,
    5,
  );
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
    box(x, 2.365, -107.179, 1.49, 1.88, 0.113, walnut);
    box(x, 2.365, -107.243, 1.408, 1.809, 0.078, gold);
    box(x, 2.365, -107.309, 1.27, 1.669, 0.057, ivory);
    panel(
      side === 1 ? 1 : 0,
      x,
      2.365,
      -107.343,
      1.183,
      1.564,
      Math.PI,
      0,
      side === 1 ? plane : verticalFlag(),
    );
    for (const sx of [-1, 1])
      box(x + sx * 0.666, 2.365, -107.324, 0.044, 1.728, 0.048, gold);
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
        box(x + q, 0.168, z + r, 0.054, 0.346, 0.054, walnut, ry);
      }
    }
    box(x, 0.445, z, 0.59, 0.17, 0.64, c, ry);
    box(
      x + 0.26 * Math.sin(ry),
      0.73,
      z + 0.26 * Math.cos(ry),
      0.59,
      0.6,
      0.12,
      c,
      ry,
    );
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
    box(
      x + 0.269 * Math.sin(ry),
      0.989,
      z + 0.269 * Math.cos(ry),
      0.6,
      0.032,
      0.126,
      gold,
      ry,
    );
  }
  function chandelier(x, z) {
    cyl(x, 3.94, z, 0.062, 1.1, 0.062, gold);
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
      box(x + 0.615 * dx, 3.499, z + 0.615 * dz, 0.055, 0.193, 0.055, gold, t);
      gem(x + 0.615 * dx, 3.67, z + 0.615 * dz, 0.087, 0.195, 0.087, 0xffed9f);
      gem(x + 0.528 * dx, 3.187, z + 0.528 * dz, 0.122, 0.278, 0.122, 0xfcebbe);
      gem(x + 0.52 * dx, 3.743, z + 0.52 * dz, 0.061, 0.091, 0.061, gold);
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
  for (const [x, z, w, d, c] of [
    [42.5, -112, 1.55, 5.53, wood],
    [64.5, -113, 1.77, 3.15, navy],
    [69.48, -111.84, 1.64, 3.35, walnut],
    [43, -101.5, 2.94, 1.13, ivory],
  ]) {
    table(x, z, w, d, c);
    if (x === 43) {
      box(x, 0.919, z, w - 0.07, 0.019, 0.45, red);
      for (const s of [-1, 1])
        for (let j = -1; j <= 1; j++) {
          const a = x + j * 0.899,
            b = z + s * 0.364;
          cyl(a, 0.928, b, 0.352, 0.038, 0.352, gold);
          cyl(a, 0.948, b, 0.327, 0.029, 0.327, ivory);
          for (const k of [-1, 1])
            box(a + k * 0.215, 0.93, b, 0.021, 0.02, 0.191, gold);
          cyl(a + 0.196, 0.993, b - s * 0.12, 0.075, 0.139, 0.075, 0xffefda);
        }
    } else {
      for (const s of [-1, 1])
        for (let j = 0; j < Math.ceil(d); j++) {
          const a = x + s * (w * 0.5 - 0.337),
            b = z - d * 0.5 + ((j + 0.5) * d) / Math.ceil(d);
          box(a, 0.921, b, 0.498, 0.022, 0.619, c === navy ? walnut : navy);
          box(a, 0.937, b, 0.322, 0.015, 0.413, ivory, 0.071);
          box(a + 0.086, 0.951, b, 0.024, 0.012, 0.296, gold, 0.171);
        }
    }
    box(x, 0.032, z, w + 2.34, 0.018, d + 2, c === wood ? red : navy);
    for (const side of [-1, 1])
      for (let j = 0; j < Math.ceil(d); j++)
        chair(
          x + side * (w * 0.5 + 0.44),
          z - d * 0.5 + ((j + 0.5) * d) / Math.ceil(d),
          side * 1.57,
          side === 1 ? red : blue,
        );
    chandelier(x, z);
  }
  box(47.5, 0.44, -114.7, 2.9, 0.77, 3.84, walnut);
  box(47.5, 0.78, -114.7, 3, 0.32, 3.9, ivory);
  box(47.5, 0.92, -114.1, 3, 0.23, 2.74, blue);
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
    box(47.5 + k * 1.444, 1.486, -116.531, 0.143, 1.375, 0.141, gold);
  }
  box(47.5, 1.062, -113.496, 3.108, 0.066, 0.647, red);
  for (let j = 0; j < 5; j++)
    box(47.5, 1.096, -113.774 + j * 0.134, 3.116, 0.014, 0.021, gold);
  for (const x of [42.5, 47.5]) {
    box(x, 2.765, -116.691, 2.807, 2.462, 0.117, trim);
    panel(3, x, 2.765, -116.604, 2.704, 2.339);
    for (let k = -2; k <= 2; k++)
      box(x + k * 0.536, 2.777, -116.558, 0.033, 2.393, 0.059, ivory);
    for (let j = -1; j <= 1; j++)
      box(x, 2.745 + j * 0.566, -116.56, 2.704, 0.048, 0.062, ivory);
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++)
        box(
          x + side * (1.29 + 0.118 * i),
          2.6,
          -116.474,
          0.126,
          3.246,
          0.16,
          i % 2 ? navy : blue,
          0,
          -side * 0.041,
        );
  }
  for (const x of [43, 62, 66, 70]) {
    box(x, 2.372, -99.304, 2.16, 3.125, 0.163, trim);
    panel(3, x, 2.372, -99.399, 2.075, 3.012, Math.PI);
    for (const side of [-1, 1]) {
      box(x + side * 0.353, 2.37, -99.418, 0.041, 3.018, 0.055, ivory);
      for (let i = 0; i < 4; i++)
        box(
          x + side * (1.02 + i * 0.086),
          2.165,
          -99.486,
          0.114,
          3.526,
          0.117,
          i % 2 ? 0xd19b44 : 0xeec277,
          0,
          side * 0.041,
          0,
          14,
        );
    }
    for (let i = -2; i <= 2; i++)
      box(x, 2.365 + i * 0.507, -99.422, 2.061, 0.047, 0.061, ivory);
  }
  for (const x of [64.5, 69.5]) {
    box(x, 2.34, -116.71, 3.74, 1.89, 0.16, black);
    for (let i = 0; i < 22; i++) {
      const h = 0.89 + 0.53 * Math.sin(i * 0.52) + 0.42 * Math.cos(i * 0.84);
      box(
        x - 1.66 + 0.157 * i,
        1.49 + 0.5 * h,
        -116.61,
        0.129,
        h,
        0.052,
        i % 4 === 1 ? red : 0x41b097,
      );
    }
  }
  block(49, -103.21, 1.22, 0.76, 1.26, wood);
  panel(1, 49, 0.81, -102.806, 0.72, 0.72, 0, 0, circle);
  for (const x of [47, 47.78, 50.22, 51])
    for (const z of [-101.41, -100.38]) chair(x, z, 0, navy);
  for (const x of [62.1, 66, 70]) {
    chandelier(x, -101.45);
    for (const s of [-1, 1]) column(x, -101.5 + s * 2.066, 4.3, 0.15);
  }
  box(66, 0.032, -101.5, 11, 0.018, 3.1, red);
  chandelier(56, -101.41);
  finish(false);

  const houseCount = batches.length;
  // The Capitol's low wings and ribbed lantern stay visible across the river.
  begin(99, -137, 276);
  block(99, -137, 37.5, 13.1, 7.42, stone);
  for (const side of [-1, 1]) {
    const x = 99 + side * 14;
    block(x, -136, 10, 14.6, 8.62, ivory);
    box(x, 8.7, -136, 10.61, 0.48, 15.4, trim);
    box(x, 9.02, -136, 10.84, 0.28, 15.6, ivory);
    for (let j = -2; j <= 2; j++) {
      const a = x + 1.88 * j;
      for (const y of [2.12, 5.67]) windowFrame(a, y, -128.51, 1, 1, 2.32);
    }
    nationalFlag(x, 12.88, -135, 1.8);
    box(99, 6.96, -137 + side * 6.56, 37.6, 0.47, 0.49, trim);
    box(99, 7.38, -137 + side * 6.56, 37.89, 0.47, 0.56, ivory);
  }
  for (let j = -4; j <= 4; j++) {
    const x = 99 + j * 1.94;
    box(x, 3.3, -130.377, 1.27, 5.66, 0.25, glass);
    for (const y of [2.13, 4.3]) box(x, y, -130.16, 1.4, 0.121, 0.27, gold);
  }
  for (let j = 0; j < 8; j++) {
    const x = 92 + 2 * j;
    column(x, -127.92, 7.32, 0.37);
    wall(x, -127.92, 0.76, 0.76, 7.32);
  }
  box(99, 7.45, -129, 16.24, 0.72, 4.6, ivory);
  box(99, 7.81, -129, 16.6, 0.28, 4.9, trim);
  pediment(99, 7.91, -126.99, 16.66, 1);
  panel(13, 99, 7.39, -126.67, 5.1, 0.54);
  for (const [y, h, d, col] of [
    [8.86, 3, 10.19, stone],
    [10.7, 3.1, 9.25, trim],
    [9.72, 0.39, 11.39, ivory],
    [13.21, 1.5, 8.98, stone],
    [12.74, 0.39, 11.39, ivory],
    [14.17, 0.38, 9.46, ivory],
    [14.58, 0.42, 9.22, trim],
    [18.96, 0.28, 2.52, ivory],
    [20.02, 2, 1.6, trim],
    [20.8, 0.34, 2.41, ivory],
    [21.1, 0.33, 2, stone],
  ])
    cyl(99, y, -137, d, h, d, col);
  const dome = new T.SphereGeometry(0.5, 38, 14, 0, TAU, 0, TAU / 4);
  gradient(dome);
  obj(dome, 99, 14.69, -137, 9, 9, 9, ivory);
  const rib = new T.TorusGeometry(4.51, 0.064, 4, 12, 1.49);
  rib.rotateY(-TAU / 4);
  gradient(rib);
  for (let j = 0; j < 28; j++) {
    const t = (j * TAU) / 28,
      dx = Math.sin(t),
      dz = Math.cos(t);
    cyl(99 + dx * 5, 11.23, -137 + dz * 5, 0.41, 2.87, 0.41, ivory);
    box(99 + dx * 4.47, 13.54, -137 + dz * 4.47, 0.41, 0.64, 0.09, glass, t);
    if (j % 2 === 0) cyl(99 + dx, 19.93, -137 + dz, 0.109, 1.4, 0.109, ivory);
    obj(rib, 99, 14.69, -137, 1, 1, 1, stone, t);
  }
  // Finial and a tapering memorial obelisk at the end of the mall.
  obj(conic, 99, 21.2, -137, 1.45, 0.73, 1.45, glass);
  orb(99, 22.1, -137, 0.54, 1.49, 0.54, glass);
  orb(99, 22.87, -137, 0.44, 0.45, 0.44, gold);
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

  // Deliberately compressed skyline, running ticker board and exchange portico.
  begin(102, -98, 220);
  const towers = [
    [85, -104, 7, 8, 17],
    [85, -113, 8, 8, 23],
    [92, -117, 6, 6, 17],
    [102, -115, 11, 10, 29],
    [113, -115, 8, 9, 19],
    [117, -105, 7, 8, 25],
    [118, -95, 7, 9, 19],
    [87, -92, 8, 9, 12],
  ];
  for (const [x, z, w, d, h] of towers) {
    block(x, z, w, d, h, glass);
    for (let j = 0; j < 4; j++) {
      const t = (j * TAU) / 4,
        distance = (j % 2 ? w : d) / 2 + 0.027;
      panel(
        2,
        x + distance * Math.sin(t),
        h * 0.5,
        z + distance * Math.cos(t),
        (j % 2 ? d : w) - 0.44,
        h - 0.63,
        t,
        0,
        plane,
        2,
        Math.ceil(h / 8),
      );
      box(
        x + distance * Math.sin(t),
        h * 0.543,
        z + distance * Math.cos(t),
        j % 2 ? d : w,
        0.19,
        0.29,
        stone,
        t,
      );
    }
    for (const s of [-1, 1])
      for (const sign of [-1, 1])
        box(
          x + s * w * 0.5,
          h * 0.5,
          z + sign * d * 0.5,
          0.52,
          h + 0.46,
          0.52,
          trim,
        );
    for (let j = 0; j < 3; j++)
      box(
        x,
        h + j * 0.9,
        z,
        w + 0.5 - 1.52 * j,
        0.96,
        d + 0.5 - 1.52 * j,
        j === 0 ? stone : glass,
      );
    if (h > 19) cyl(x, h + 3.5, z, 0.15, 6, 0.15, gold);
  }
  block(102, -104, 15, 8, 7.4, stone);
  for (let j = 0; j < 7; j++)
    windowFrame(96 + 2 * j, 3.89, -99.83, 1, 1.48, 4.9);
  for (let j = 0; j < 6; j++) {
    column(96 + 2.4 * j, -97.89, 6.91, 0.34);
    wall(96 + 2.4 * j, -97.89, 0.73, 0.73, 7);
  }
  box(102, 7.07, -98.69, 14.94, 0.68, 3.84, ivory);
  pediment(102, 7.32, -97.04, 15.18, 1);
  panel(12, 102, 7.05, -96.729, 4.33, 0.62);
  panel(0, 102, 4.14, -99.47, 9, 4.74);
  box(102, 6.22, -97.73, 14, 0.81, 0.46, black);
  const tape = new T.Group();
  bucket.add(tape);
  const sticks = new T.InstancedMesh(unitBox, plaster, 72);
  sticks.frustumCulled = false;
  tape.add(sticks);
  box(102, 0, -96, 17, 0.065, 15, trim);
  for (let i = 0; i < 17; i++)
    box(94 + i, 0.039, -96, 0.039, 0.014, 14.86, stone);
  // Walkways that connect the Mall and the market.
  box(99, 0, -117, 4, 0.055, 19.4, trim);
  box(92, 0.005, -123.9, 18, 0.064, 3.9, stone);
  box(77, 0, -111, 3, 0.066, 28.5, trim);
  box(81.601, 0, -123.93, 9.23, 0.068, 3.9, stone);
  for (let j = 0; j < 9; j++) {
    const x = 93 + j * 2.1;
    for (const z of [-89.1, -102]) cyl(x, 0.42, z, 0.248, 0.91, 0.248, black);
  }
  const market = finish();

  begin(56, -101, 132);
  function limo(x, z) {
    block(x, z, 5.36, 2.01, 0.86, black);
    box(x, 1.08, z, 3.57, 0.558, 1.89, glass);
    box(x, 1.42, z, 3.45, 0.16, 1.93, black);
    box(x, 0.22, z, 5.49, 0.13, 2.08, trim);
    for (const s of [-1, 1]) {
      for (const j of [-1, 1]) {
        cyl(
          x + s * 1.77,
          0.38,
          z + j * 1.016,
          0.73,
          0.17,
          0.73,
          black,
          0,
          0,
          1.57,
        );
        cyl(
          x + s * 1.77,
          0.38,
          z + j * 1.118,
          0.42,
          0.064,
          0.42,
          trim,
          0,
          0,
          1.57,
        );
        box(
          x + s * 2.703,
          0.68,
          z + j * 0.696,
          0.08,
          0.25,
          0.46,
          s === 1 ? ivory : red,
        );
      }
      box(x, 0.876, z + s * 0.975, 5.2, 0.04, 0.086, trim);
      box(x, 1.12, z + s * 0.942, 0.2, 0.63, 0.05, black);
      panel(
        1,
        x - 0.47,
        0.653,
        z + s * 1.01,
        0.448,
        0.448,
        s > 0 ? 0 : 3.14159,
        0,
        circle,
      );
    }
  }
  box(56, -0.015, -92.8, 45, 0.061, 4.2, 0x655f59);
  for (const side of [-1, 1])
    box(56, 0.031, -92.8 + side * 2.08, 45, 0.069, 0.22, trim);
  box(56, 0.027, -94.99, 5.23, 0.041, 8.03, stone);
  limo(43, -92.8);
  limo(67, -92.8);
  // Marine One, parked on the west lawn.
  const hx = 39,
    hz = -118;
  cyl(hx, 0.025, hz, 10, 0.082, 10, 0x6a7661);
  for (const s of [-1, 1]) box(hx + s, 0.07, hz, 0.42, 0.036, 3.38, ivory);
  box(hx, 0.073, hz, 2, 0.036, 0.4, ivory);
  orb(hx, 1.66, hz, 4.78, 2.33, 2.49, 0x18362d);
  orb(hx - 0.14, 2.23, hz, 4.46, 1.48, 2.38, ivory);
  orb(hx - 1.37, 2.04, hz, 2.32, 1.41, 2.12, glass);
  box(hx + 3.5, 1.84, hz, 4.43, 0.46, 0.45, 0x18362d, 0, 0.12);
  box(hx + 5.35, 2.67, hz, 0.79, 1.91, 0.28, 0x18362d, 0, -0.25);
  wall(hx, hz, 4.9, 2.42, 2.95);
  for (const s of [-1, 1]) {
    box(hx, 0.31, hz + s * 0.89, 3.76, 0.17, 0.18, black);
    for (const j of [-1, 1])
      box(hx + j * 1.42, 0.68, hz + s * 0.89, 0.14, 0.86, 0.12, trim);
    for (let j = 0; j < 3; j++)
      box(hx + 0.67 * j - 0.28, 2.09, hz + s * 1.113, 0.53, 0.61, 0.086, glass);
  }
  cyl(hx, 3.14, hz, 0.21, 0.91, 0.21, black);
  const rotor = new T.Group();
  rotor.position.set(hx, 3.59, hz);
  for (const yaw of [0, TAU / 4]) {
    const blade = new T.Mesh(
      new T.BoxGeometry(10.46, 0.074, 0.18),
      new T.MeshStandardMaterial({ color: black }),
    );
    blade.rotation.y = yaw;
    rotor.add(blade);
  }
  rotors.push(rotor);
  bucket.add(rotor);
  function person(x, z, press) {
    const skin = x % 2 > 0.87 ? 0x8e513a : 0xe7b17c;
    const suit = press ? navy : red;
    for (const side of [-1, 1]) {
      box(x + side * 0.115, 0.366, z, 0.176, 0.72, 0.226, black);
      box(x + side * 0.29, 1.096, z, 0.159, 0.58, 0.19, suit, 0, -side * 0.31);
      orb(x + side * 0.365, 0.852, z - 0.083, 0.2, 0.23, 0.18, skin);
    }
    obj(conic, x, 0.997, z, 0.63, 0.73, 0.42, suit);
    orb(x, 1.56, z, 0.449, 0.539, 0.444, skin);
    orb(x, 1.719, z, 0.479, 0.26, 0.465, walnut);
    if (press) {
      panel(14, x, 1.094, z + 0.26, 0.423, 0.22);
      box(x, 1.36, z - 0.48, 0.69, 0.34, 0.36, black);
      cyl(x, 1.36, z - 0.76, 0.336, 0.346, 0.336, glass, 0, 0, 1.57);
      for (const s of [-1, 1])
        box(
          x + s * 0.17,
          0.63,
          z - 0.51,
          0.036,
          1.33,
          0.036,
          black,
          0,
          s * 0.26,
        );
    } else {
      box(x + 0.358, 1.56, z, 0.051, 1.59, 0.051, walnut);
      box(x + 0.358, 2.32, z, 1.35, 0.74, 0.08, ivory);
      for (const s of [-1, 1])
        panel(
          15,
          x + 0.358,
          2.32,
          z + s * 0.055,
          1.33,
          0.736,
          s > 0 ? 0 : Math.PI,
        );
    }
  }
  for (let i = 0; i < 4; i++)
    person(46 + i * 1.54, -89 + 0.67 * Math.sin(i * 6), true);
  finish();
  begin(56, -96, 97);
  for (let i = 0; i < 5; i++)
    person(61.38 + i * 2, -87.79 + 0.53 * Math.cos(i * 5), false);
  const march = finish();

  begin(56, -98, 85);
  for (const x of [46, 66]) {
    box(x, 0, -96.7, 7, 0.083, 3.01, 0x536535);
    for (const s of [-1, 1]) {
      box(x + s * 3.36, 0.238, -96.7, 0.318, 0.49, 2.98, sage);
      box(x, 0.247, -96.7 + 1.34 * s, 6.93, 0.53, 0.37, sage);
      for (let i = 0; i < 13; i++) {
        obj(
          blossom,
          x - 2.93 + i * 0.473,
          0.47,
          -96.7 + s * 0.585,
          0.7,
          0.68,
          0.76,
          i % 2 ? 0x345424 : sage,
        );
        for (let j = 0; j < 3; j++)
          obj(
            blossom,
            x - 2.93 + i * 0.473 + 0.163 * Math.sin(i + j * 22),
            0.798 + 0.085 * Math.sin(i * 39 + j),
            -96.7 + s * 0.61 + 0.21 * Math.cos(j * 2),
            0.164,
            0.14,
            0.19,
            j === 0 ? ivory : 0xc81e45,
          );
      }
    }
  }
  const fountains = [
    [56, -87.02],
    [74, -139],
  ];
  for (const [x, z] of fountains) {
    cyl(x, 0.217, z, 4.9, 0.458, 4.9, trim);
    cyl(x, 0.496, z, 4.74, 0.151, 4.74, stone);
    cyl(x, 0.588, z, 4.39, 0.052, 4.39, 0x468799);
    obj(conic, x, 0.97, z, 0.47, 1.06, 0.47, ivory);
    cyl(x, 1.49, z, 1.55, 0.162, 1.55, ivory);
    orb(x, 1.57, z, 0.491, 0.727, 0.491, stone);
    wall(x, z, 3.73, 3.73, 1.48);
  }
  finish();
  begin(56, -110, 84);
  const jetPath = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    jetPath.push(
      new T.Vector3(0, 1.93 - 1.291 * u + 4.11 * u * (1 - u), 1.75 * u),
    );
  }
  const jet = new T.TubeGeometry(
    new T.CatmullRomCurve3(jetPath),
    12,
    0.043,
    4,
    false,
  );
  gradient(jet);
  for (const [x, z] of fountains)
    for (let j = 0; j < 8; j++) {
      const t = (j * TAU) / 8;
      obj(jet, x, 0, z, 1, 1, 1, 0x8dbdd9, t);
      const u = 1.71 + 0.11 * Math.sin(j);
      orb(
        x + u * Math.sin(t),
        0.646,
        z + u * Math.cos(t),
        0.31,
        0.18,
        0.28,
        0xdbf3ff,
      );
      orb(
        x + (u + 0.1) * Math.sin(t),
        0.799,
        z + (u + 0.1) * Math.cos(t),
        0.092,
        0.19,
        0.097,
        0xdbf3ff,
      );
    }
  const spray = finish(false);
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
    group.visible =
      !s.underground && (p.x - 77) ** 2 + (p.z + 117) ** 2 < 310 ** 2;
    if (!group.visible) return;
    // Deep in the offices the opaque back wall and perpendicular
    // gallery mask the skyline. The exterior title shot uses dt=0.
    const inBackOffice =
      dt > 0 && p.x > 41 && p.x < 71 && p.z < -108.6 && p.z > -116.85;
    const openAxis = Math.abs(p.x - 56) < 5.92;
    for (let i = 0; i < batches.length; i++) {
      const b = batches[i];
      if (
        inBackOffice &&
        i >= houseCount &&
        (!openAxis || i < houseCount + 2)
      ) {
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
          if (mesh.isInstancedMesh)
            mesh.castShadow = shadow && mesh.userData.caster;
      }
    }
    const closed = s.bank >= 1e6;
    spray.visible = spray.visible && !closed;
    if (spray.visible) spray.position.y = 0.056 * Math.sin(8 * t);
    barriers.visible = barriers.visible && closed;
    march.visible =
      march.visible && (s.bank >= 1e4 || s.scrutiny > 1 || s.chapter === 1);
    march.position.x = 0.147 * Math.sin(1.28 * t);
    if (rotor.parent.visible) rotor.rotation.y = t * 5;
    for (const flag of flags) {
      flag.visible = flag.position.distanceToSquared(p) < 154 ** 2;
      if (
        !flag.visible ||
        !flag.parent.visible ||
        flag.position.distanceToSquared(p) > 110 ** 2
      )
        continue;
      const attr = flag.geometry.attributes.position;
      for (let j = 0; j < attr.count; j++) {
        const x = attr.getX(j);
        attr.setZ(
          j,
          x *
            (0.073 * Math.sin(x * 5 - t * 4.92 + flag.position.x) +
              0.089 * Math.sin(x * 2 - t * 3.67 + attr.getY(j))),
        );
      }
      attr.needsUpdate = true;
    }
    tape.visible =
      market.visible && (p.x - 102) ** 2 + (p.z + 97) ** 2 < 78 ** 2;
    if (tape.visible) {
      for (let i = 0; i < 72; i++) {
        const phase = 3.8 * t + 0.274 * i,
          h = 0.353 + Math.sin(phase) * 0.187 + 0.109 * Math.cos(phase * 1.46);
        dummy.position.set(95.34 + i * 0.188, 5.883 + h * 0.5, -97.45);
        dummy.scale.set(0.143, h, 0.071);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        sticks.setMatrixAt(i, dummy.matrix);
        sticks.setColorAt(
          i,
          color.setHex(
            s.crash > 0 || Math.cos(phase) < -0.1 ? 0xe72839 : 0x48ef76,
          ),
        );
      }
      sticks.instanceMatrix.needsUpdate =
        sticks.instanceColor.needsUpdate = true;
    }
  }
  update(0, 0, new T.Vector3(points.start[0], 2, points.start[1]), {
    chapter: 1,
    bank: 0,
  });
  return { walls, points, update };
}
