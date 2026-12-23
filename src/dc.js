// Washington, the Mall and the Exchange share one small painted detail atlas.
// Heights below are measured from the plaza. Only physical walls and furnishings
// go into the collision list. Cornices, panel mouldings and artwork stay visual.
import * as T from "three";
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
  for (let j = 0; j < 6; j++) {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#a2c8e3");
    g.addColorStop(0.65, "#fff8da");
    g.addColorStop(1, "#89a47d");
    rect(11 + (j % 2) * 120, 8 + (j >> 1) * 82, 114, 77, g);
  }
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
  const indoor = instrument(
    new T.MeshStandardMaterial({ roughness: 0.61 }),
    "dcRoom",
  );
  // A warm bounce over the panelling drops off at the baseboards.
  const lit = indoor.onBeforeCompile;
  indoor.onBeforeCompile = (shader, r) => {
    lit(shader, r);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      outgoingLight+=diffuseColor.rgb*vec3(.69,.52,.38)*(.35+.65*smoothstep(2.,3.2,vSite.y));
      #include <opaque_fragment>`,
    );
  };
  const unitBox = new T.BoxGeometry(),
    ball = new T.SphereGeometry(0.5, 10, 7);
  const post = new T.CylinderGeometry(0.5, 0.5, 1, 12),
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
  [unitBox, ball, post, conic].forEach(gradient);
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
      const mesh = new T.InstancedMesh(geo, m, list.length);
      list.forEach(([matrix, col], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color.setHex(col));
      });
      mesh.castShadow = cast;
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
  const obj = (geo, x, y, z, w, h, d, c, ry = 0, rz = 0, rx = 0) => {
    if (!(w > 0 && h > 0 && d > 0)) return;
    const m = c === gold ? bronze : mat;
    let set = details.find((b) => b.geo === geo && b.m === m);
    if (!set) details.push((set = { geo, m, list: [] }));
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(rx, ry, rz, "YXZ");
    dummy.updateMatrix();
    set.list.push([dummy.matrix.clone(), c]);
  };
  const box = (...args) => obj(unitBox, ...args);
  const cyl = (...args) => obj(post, ...args);
  const orb = (...args) => obj(ball, ...args);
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

  // North and South porticos, upper residence and both wings.
  begin(56, -108, 244);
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

  // Cross hall and eight doors. Long uninterrupted sightline down both axes.
  begin(56, -108, 51, indoor);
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
  // Velvet drapery surrounds the bowed wall and the garden windows.
  for (let j = -2; j <= 2; j++) {
    const t = -j * 0.392,
      x = 56 - Math.sin(t) * 6,
      z = -110.76 - 5.88 * Math.cos(t);
    box(x, 2.21, z, 2.52, 4.42, 0.124, ivory, t);
    panel(3, x + 0.1 * Math.sin(t), 2.27, z + 0.1 * Math.cos(t), 1.96, 3.41, t);
    for (const k of [-1, 1]) {
      for (let n = 0; n < 5; n++) {
        const dx = k * (0.887 + 0.069 * n);
        orb(
          x + dx * Math.cos(t) + 0.213 * Math.sin(t),
          2.09,
          z - dx * Math.sin(t) + 0.213 * Math.cos(t),
          0.163,
          4.11,
          0.199,
          [0xdca03e, 0xe8b74f, 0xb17a29, 0xf9c35f, 0xbd8030][n],
          t,
          -k * 0.026,
        );
      }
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
      3.91,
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
    box(bx, 0.41, -109.72, 1.02, 0.53, 2.69, 0xad6b3f);
    box(bx + side * 0.39, 0.78, -109.72, 0.31, 0.97, 2.74, walnut);
    for (const dz of [-1.3, 1.3])
      box(bx, 0.69, -109.72, 1.04, 0.68, 0.21, wood);
    for (let j = -1; j <= 1; j++)
      orb(bx, 0.68, -109.72 + j * 0.81, 1.09, 0.23, 1.03, 0xd09861);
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
  orb(56, 1.08, -114.93, 1.18, 1.56, 0.31, 0x874632);
  for (let i = 0; i < 5; i++)
    orb(55.6 + i * 0.2, 1.58, -114.82, 0.057, 0.057, 0.057, gold);
  for (const x of [52, 56, 60]) {
    box(x, 4.338, -112, 0.177, 0.23, 9.8, trim);
    box(x, 4.338, -101.5, 0.177, 0.23, 4.9, trim);
  }
  for (let j = 0; j < 5; j++)
    box(56, 4.317, -115 + j * 3.5, 31.7, 0.196, 0.166, trim);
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
    cyl(x, 0.23, z, 0.116, 0.46, 0.116, walnut);
  }
  function chandelier(x, z) {
    cyl(x, 3.94, z, 0.062, 1.1, 0.062, gold);
    cyl(x, 3.36, z, 0.88, 0.08, 0.88, gold);
    for (let i = 0; i < 8; i++) {
      const t = i * 0.7854;
      orb(
        x + 0.4 * Math.sin(t),
        3.48,
        z + 0.4 * Math.cos(t),
        0.11,
        0.28,
        0.11,
        0xffed9f,
      );
      orb(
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
  const interior = finish(false);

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
        orb(
          x - 2.93 + i * 0.473,
          0.47,
          -96.7 + s * 0.585,
          0.7,
          0.68,
          0.76,
          i % 2 ? 0x345424 : sage,
        );
        for (let j = 0; j < 3; j++)
          orb(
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
    16,
    0.043,
    5,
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
    for (const b of batches) {
      const { x, z, range } = b.userData;
      const d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
      b.visible = d2 < range * range;
      if (!b.visible) continue;
      const shadow = d2 < 69 ** 2;
      if (b.userData.shadow !== shadow) {
        b.userData.shadow = shadow;
        for (const mesh of b.children)
          if (mesh.isInstancedMesh)
            mesh.castShadow = shadow && b !== spray && b !== interior;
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
