import { museumUV } from "./collection.js";
import * as T from "three";
export { architecturalMaterial as finishes } from "./architecture.js";

// Stamp primitive meshes directly into a single indexed vertex stream per
// visibility group. No per-column, window, moulding or railing draw calls.
// Procedural cylinders repeat a centre vertex for every end-cap sector.
// Textured mouldings derive coordinates from local position, so duplicate
// normals at UV seams can also be welded once per source primitive.
const profiles = new WeakMap();
function profile(g) {
  if (profiles.has(g)) return profiles.get(g);
  const { position, normal } = g.attributes;
  const ids = [],
    unique = [],
    local = new Map();
  for (let i = 0; i < position.count; i++) {
    let key = "";
    for (const a of [position, normal])
      for (let k = 0; k < 3; k++)
        key += Math.round(a.getComponent(i, k) * 1e6) + "/";
    if (!local.has(key)) {
      local.set(key, unique.length);
      unique.push(i);
    }
    ids.push(local.get(key));
  }
  const result = {
    unique,
    order: g.index ? Array.from(g.index.array, (i) => ids[i]) : ids,
  };
  profiles.set(g, result);
  return result;
}
export function builder(material) {
  const box = new T.BoxGeometry(1, 1, 1),
    panel = new T.PlaneGeometry(),
    post = new T.CylinderGeometry(
      Math.SQRT1_2,
      Math.SQRT1_2,
      1,
      4,
      1,
      true,
    ).rotateY(Math.PI / 4),
    round = new T.SphereGeometry(1, 9, 6),
    pin = new T.CylinderGeometry(1, 1, 1, 12),
    taper = new T.CylinderGeometry(0.65, 1, 1, 10),
    disk = new T.CylinderGeometry(1, 1, 1, 28),
    ring = new T.TorusGeometry(1, 0.075, 5, 24),
    m = new T.Matrix4(),
    n = new T.Matrix3(),
    p = new T.Vector3(),
    q = new T.Quaternion(),
    norm = new T.Vector3(),
    c = new T.Color(),
    rot = new T.Euler(),
    unit = new T.Vector3(0, 1, 0);
  // Encode pigment in perceptual space. Stage printed UVs at 16 bits
  // until the batch is complete and its atlas format is known.
  const civic = material.userData.civic;
  const packed = material.userData.resortPigment || civic;
  const channel = packed
    ? (v) => Math.round(Math.sqrt(v) * 65535)
    : (v) => Math.round(v * 65535);
  let prints = false;
  let v = [],
    f = [],
    color = [],
    indices = [],
    ns = [];
  function stamp(
    g,
    tint,
    k,
    x,
    y,
    z,
    w = 1,
    h = 1,
    d = 1,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const base = f.length;
    if (typeof rx === "object") q.copy(rx);
    else q.setFromEuler(rot.set(rx, ry, rz, "YXZ"));
    m.compose(p.set(x, y, z), q, norm.set(w, h, d));
    n.getNormalMatrix(m);
    const { position, normal } = g.attributes;
    c.set(tint);
    // Pack only bounded channels. Vertex fetch expands both normalized
    // formats back to linear floats before shading, preserving dark finishes.
    const red = channel(c.r),
      green = channel(c.g),
      blue = channel(c.b);
    if (g.userData.print) prints = true;
    const { unique, order } = profile(g);
    for (const j of unique) {
      p.fromBufferAttribute(position, j).applyMatrix4(m);
      norm.fromBufferAttribute(normal, j).applyNormalMatrix(n);
      v.push(p.x, p.y, p.z);
      ns.push(
        Math.round(norm.x * 127),
        Math.round(norm.y * 127),
        Math.round(norm.z * 127),
      );
      const print = g.userData.print;
      if (print) color.push(print[3 * j], print[3 * j + 1], print[3 * j + 2]);
      else color.push(red, green, blue);
      f.push(k);
    }
    for (const i of order) indices.push(base + i);
  }
  function rod(tint, k, a, b, r, square = false) {
    norm.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const length = norm.length();
    q.setFromUnitVectors(unit, norm.normalize());
    stamp(
      square ? box : pin,
      tint,
      k,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      r,
      length,
      r,
      q,
    );
  }
  function flush(parent, name, shadow = true) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.setAttribute("normal", new T.Int8BufferAttribute(ns, 3, true));
    if (civic) {
      // Fixed art fits in two 12-bit coordinates, aligned to half-texels
      // on the 1536 x 1024 atlas. Split each into eight high and four
      // low bits. Flags also carry wind weights, so keep those batches
      // at 16 bits and leave the flag's three channels untouched.
      const flags = f.includes(27);
      const scale = flags ? 257 : 1;
      for (let i = 0; i < f.length; i++) {
        const j = i * 3;
        if (f[i] >= 24 && f[i] < 27) {
          const u = Math.round((color[j] * 3072) / 65535);
          const v = Math.round((color[j + 1] * 2048) / 65535);
          color[j] = (u >> 4) * scale;
          color[j + 1] = (v >> 4) * scale;
          color[j + 2] = ((u & 15) * 16 + (v & 15)) * scale;
        } else if (!flags) {
          for (let k = j; k < j + 3; k++) color[k] = Math.round(color[k] / 257);
        }
      }
      const Attr = flags ? T.Uint16BufferAttribute : T.Uint8BufferAttribute;
      g.setAttribute("color", new Attr(color, 3, true));
      g.userData.civicInk = true;
    } else if (packed && !prints) {
      for (let i = 0; i < color.length; i++)
        color[i] = Math.round(color[i] / 257);
      g.setAttribute("color", new T.Uint8BufferAttribute(color, 3, true));
    } else {
      g.setAttribute("color", new T.Uint16BufferAttribute(color, 3, true));
    }
    prints = false;
    if (packed && !civic) g.userData.resortPigment = true;
    g.setAttribute("finish", new T.Uint8BufferAttribute(f, 1));
    g.setIndex(indices);
    v = [];
    ns = [];
    f = [];
    indices = [];
    color = [];
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    parent.add(mesh);
    return mesh;
  }
  function print(id, x, y, z, w, h, yaw = 0) {
    const packed = [],
      uv = panel.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const [u, v] = museumUV(id, uv.getX(i), uv.getY(i));
      packed.push(Math.round(u * 65535), Math.round(v * 65535), 0);
    }
    panel.userData.print = packed;
    stamp(panel, 0xffffff, id >= 21 ? 24 : 23, x, y, z, w, h, 1, 0, yaw);
    panel.userData.print = null;
  }
  return {
    oil: (id, ...a) => print(16 + id, ...a),
    screen: (id, ...a) => print(21 + id, ...a),
    stamp,
    rod,
    flush,
    // Fine inlays rest flush against a solid backing. Open spindles
    // terminate inside their rails. Neither needs hidden end caps.
    panel: (...a) => stamp(panel, ...a),
    post: (...a) => stamp(post, ...a),
    box: (...a) => stamp(box, ...a),
    pin: (...a) => stamp(pin, ...a),
    taper: (...a) => stamp(taper, ...a),
    disk: (...a) => stamp(disk, ...a),
    ring: (...a) => stamp(ring, ...a),
    orb: (...a) => stamp(round, ...a),
  };
}
