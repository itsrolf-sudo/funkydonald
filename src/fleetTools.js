import * as T from "three";

// Build one indexed mesh per vehicle and detail level. Dimensions are in
// metres, +Z is the nose. The last two colour-independent channels identify
// moving parts and painted markings without splitting the draw into groups.
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry();
const discs = new Map(),
  shafts = new Map();
export function fleetBuilder(attribute = "fleetFlags") {
  const pos = [],
    nor = [],
    col = [],
    tag = [],
    uv = [],
    index = [];
  const p = new T.Vector3(),
    n = new T.Vector3(),
    v = new T.Vector3(),
    delta = new T.Vector3();
  const up = new T.Vector3(0, 1, 0),
    q = new T.Quaternion(),
    e = new T.Euler(),
    m = new T.Matrix4(),
    nm = new T.Matrix3(),
    c = new T.Color();
  let motion = 0;
  function vertex(kind, tile, u, w, tint, i) {
    pos.push(p.x, p.y, p.z);
    nor.push(
      Math.round(32767 * n.x),
      Math.round(32767 * n.y),
      Math.round(32767 * n.z),
    );
    col.push(
      Math.round(T.MathUtils.clamp(c.r * (tint ? tint.getX(i) : 1), 0, 1) * 65535),
      Math.round(T.MathUtils.clamp(c.g * (tint ? tint.getY(i) : 1), 0, 1) * 65535),
      Math.round(T.MathUtils.clamp(c.b * (tint ? tint.getZ(i) : 1), 0, 1) * 65535),
    );
    tag.push(kind, motion, tile + 1);
    uv.push(
      Math.round(65535 * T.MathUtils.clamp(u, 0, 1)),
      Math.round(65535 * T.MathUtils.clamp(w, 0, 1)),
    );
  }
  function stamp(
    g,
    hex,
    kind,
    x,
    y,
    z,
    sx = 1,
    sy = 1,
    sz = 1,
    rx = 0,
    ry = 0,
    rz = 0,
    tile = -1,
  ) {
    const first = pos.length / 3;
    if (typeof rx === "object") q.copy(rx);
    else q.setFromEuler(e.set(rx, ry, rz, "YXZ"));
    m.compose(p.set(x, y, z), q, v.set(sx, sy, sz));
    nm.getNormalMatrix(m);
    if (!g.attributes.normal) g.computeVertexNormals();
    const { position, normal, uv: coord } = g.attributes;
    c.set(hex);
    const tint = attribute === "crowdFlags" && g.attributes.color;
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(m);
      n.fromBufferAttribute(normal, i).applyNormalMatrix(nm);
      vertex(kind, tile, coord?.getX(i) ?? 0, coord?.getY(i) ?? 0, tint, i);
    }
    const count = g.index?.count ?? position.count;
    for (let i = 0; i < count; i += 3) {
      let a = g.index ? g.index.getX(i) : i,
        b = g.index ? g.index.getX(i + 1) : i + 1,
        d = g.index ? g.index.getX(i + 2) : i + 2;
      if (sx * sy * sz < 0) index.push(first + a, first + d, first + b);
      else index.push(first + a, first + b, first + d);
    }
  }
  function rod(hex, kind, A, B, r, rTop = r, sides = 8, caps = true) {
    const key = [rTop / r, sides, caps].join("/");
    if (!shafts.has(key))
      shafts.set(key, new T.CylinderGeometry(rTop / r, 1, 1, sides, 1, !caps));
    const len = delta.fromArray(B).sub(v.fromArray(A)).length();
    if (len < 0.00001) return;
    q.setFromUnitVectors(up, delta.normalize());
    stamp(
      shafts.get(key),
      hex,
      kind,
      (A[0] + B[0]) * 0.5,
      (A[1] + B[1]) * 0.5,
      (A[2] + B[2]) * 0.5,
      r,
      len,
      r,
      q,
    );
  }
  function patch(hex, kind, A, B, C, D, tile) {
    const first = pos.length / 3;
    c.set(hex);
    n.fromArray(B)
      .sub(p.fromArray(A))
      .cross(v.fromArray(D || C).sub(p))
      .normalize();
    function corner(a, u, t) {
      p.fromArray(a);
      vertex(kind, tile, a[3] ?? u, a[4] ?? t);
    }
    corner(A, 0, 0);
    corner(B, 1, 0);
    corner(C, 1, 1);
    index.push(first, first + 1, first + 2);
    if (D) {
      corner(D, 0, 1);
      index.push(first + 2, first + 3, first);
    }
  }
  return {
    stamp,
    rod,
    box: (hex, kind, ...rest) => stamp(cube, hex, kind, ...rest),
    panel: (hex, kind, tile, x, y, z, w, h, rx = 0, ry = 0, rz = 0) =>
      stamp(plane, hex, kind, x, y, z, w, h, 1, rx, ry, rz, tile),
    disc: (hex, kind, tile, x, y, z, r, rx = 0, ry = 0, rz = 0, sides = 24) => {
      if (!discs.has(sides)) discs.set(sides, new T.CircleGeometry(1, sides));
      stamp(discs.get(sides), hex, kind, x, y, z, r, r, 1, rx, ry, rz, tile);
    },
    quad: (hex, kind, A, B, C, D, tile = -1) =>
      patch(hex, kind, A, B, C, D, tile),
    tri: (hex, kind, A, B, C, tile = -1) =>
      patch(hex, kind, A, B, C, null, tile),
    rotor(id) {
      motion = id;
    },
    finish() {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new T.Int16BufferAttribute(nor, 3, true));
      g.setAttribute("color", new T.Uint16BufferAttribute(col, 3, true));
      g.setAttribute(attribute, new T.Uint8BufferAttribute(tag, 3));
      g.setAttribute("uv", new T.Uint16BufferAttribute(uv, 2, true));
      g.setIndex(index);
      g.computeBoundingSphere();
      return g;
    },
  };
}
