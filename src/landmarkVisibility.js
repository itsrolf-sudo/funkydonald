import * as T from "three";
import { SUN } from "./land.js";

// The fixed sun and PCF cascades draw the back faces of opaque masonry.
// Strip only triangles guaranteed to be culled by the depth pass. Keep
// grazing faces and the wind-deformed flags, and leave the colour indices
// intact. No camera-dependent shadow rebuild or per-frame normal work.
function staticCaster(g) {
  const { position, finish } = g.attributes;
  const index = g.index.array;
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  const result = new index.constructor(index.length);
  let n = 0;
  for (let i = 0; i < index.length; i += 3) {
    const j = index[i],
      k = index[i + 1],
      l = index[i + 2];
    if (finish.getX(j) < 27) {
      a.fromBufferAttribute(position, j);
      b.fromBufferAttribute(position, k).sub(a);
      c.fromBufferAttribute(position, l).sub(a);
      const normal = b.cross(c);
      if (normal.dot(SUN) > 0.018 * normal.length()) continue;
    }
    result[n++] = j;
    result[n++] = k;
    result[n++] = l;
  }
  return result.subarray(0, n);
}

// Opaque architectural batches and ornament. Split a batch into cells
// once, then compact only its *indices* (or its instance records) when
// visibility changes. The mesh, material, draw call and vertex buffers stay
// in place. Keep full bounds for Three's coarse culling on future frames.
function cellsFor(mesh, offset, cellSize, guard) {
  const g = mesh.geometry;
  const inst = mesh.isInstancedMesh;
  const cells = new Map();
  let shadowSource;
  if (mesh.castShadow && !inst) {
    // Draw a compact set of camera-facing cells in the colour pass. CSM
    // must still see the whole silhouette, including behind the camera.
    // Keep its immutable indices in the second half of the same buffer.
    const n = g.index.count,
      data = g.index.array;
    const faces =
      mesh.material.userData.civic &&
      mesh.material.side === T.FrontSide &&
      mesh.material.shadowSide == null
        ? staticCaster(g)
        : null;
    const shadowLength = faces ? faces.length : n;
    const dual = new data.constructor(n + shadowLength);
    dual.set(data);
    if (faces) dual.set(faces, n);
    else shadowSource = dual.subarray(n);
    g.setIndex(new T.BufferAttribute(dual, 1));
    g.setDrawRange(0, n);
    g.userData.shadowRange = { start: n, count: shadowLength };
    let visible = n;
    mesh.onBeforeShadow = () => {
      visible = g.drawRange.count;
      g.setDrawRange(n, shadowLength);
    };
    mesh.onAfterShadow = () => g.setDrawRange(0, visible);
  }
  const box = new T.Box3(),
    center = new T.Vector3();
  const m = new T.Matrix4(),
    pos = g.attributes.position;
  if (inst && !mesh.boundingSphere) mesh.computeBoundingSphere();
  if (inst && !g.boundingBox) g.computeBoundingBox();
  // Axis-aligned trim, ceiling panels and shopfronts have a known
  // winding. Keep one visibility test per cell and skip whole runs of
  // back-facing triangles. Wind flags and curved surfaces stay two-way
  // here so the rasterizer still gets the final say.
  const flat =
    !inst && mesh.material.userData.civic && mesh.material.side === T.FrontSide;
  const step = inst ? 1 : 3;
  const length = inst ? mesh.count : Math.min(g.drawRange.count, g.index.count);
  for (let i = 0; i < length; i += step) {
    if (inst) {
      mesh.getMatrixAt(i, m);
      box.copy(g.boundingBox).applyMatrix4(m);
    } else {
      box.makeEmpty();
      for (let j = i; j < i + 3; j++)
        box.expandByPoint(center.fromBufferAttribute(pos, g.index.getX(j)));
    }
    box.translate(offset).getCenter(center);
    const id =
      Math.floor(center.x / cellSize) * 1e5 +
      Math.floor(center.z / cellSize) * 100 +
      Math.floor(center.y / cellSize);
    let cell = cells.get(id);
    if (!cell) {
      cell = { box: new T.Box3(), items: [], visible: false };
      cells.set(id, cell);
    }
    cell.box.union(box);
    if (flat) {
      const id = g.index.array[i];
      let kind = 0;
      if (g.attributes.finish.getX(id) < 27) {
        if (box.min.x === box.max.x) kind = 1;
        else if (box.min.y === box.max.y) kind = 2;
        else if (box.min.z === box.max.z) kind = 3;
        if (kind) {
          const j = g.index.array[i + 1] * 3,
            k = g.index.array[i + 2] * 3;
          const a = id * 3,
            u = kind % 3,
            v = (kind + 1) % 3,
            p = pos.array;
          const face =
            (p[j + u] - p[a + u]) * (p[k + v] - p[a + v]) -
            (p[k + u] - p[a + u]) * (p[j + v] - p[a + v]);
          if (face < 0) kind += 3;
        }
      }
      (cell.items[kind] ??= []).push(i);
    } else cell.items.push(i);
  }
  const clusters = Array.from(cells.values());
  // Dinner guests store their finish per vertex, while the architectural
  // instances use a per-instance finish. Only compact the latter.
  const attrs = inst
    ? [
        mesh.instanceMatrix,
        mesh.instanceColor,
        g.attributes.finish.isInstancedBufferAttribute
          ? g.attributes.finish
          : null,
      ]
    : [g.index];
  const streams = attrs.filter(Boolean).map((attr) => {
    const stride = attr.itemSize * step,
      src = shadowSource || attr.array.slice(0, length * attr.itemSize);
    attr.setUsage(T.DynamicDrawUsage);
    let p = 0;
    const slices = [];
    for (const cell of clusters) {
      if (flat) {
        const runs = [];
        cell.present = 0;
        for (let kind = 0; kind < cell.items.length; kind++) {
          const faces = cell.items[kind];
          if (!faces) continue;
          const start = p;
          for (const i of faces) {
            src[p++] = attr.array[i];
            src[p++] = attr.array[i + 1];
            src[p++] = attr.array[i + 2];
          }
          cell.present |= 1 << kind;
          runs.push({ mask: 1 << kind, indices: src.subarray(start, p) });
        }
        slices.push(runs);
        continue;
      }
      const start = p;
      for (const i of cell.items) {
        const j = i * attr.itemSize;
        for (let k = 0; k < stride; k++) src[p++] = attr.array[j + k];
      }
      slices.push(src.subarray(start, p));
    }
    return { slices, attr };
  });
  for (const cell of clusters) {
    cell.items = null;
    // Includes the slight swaying of dinner guests and the near clip margin.
    cell.box.expandByScalar(0.13);
  }
  let first = true;
  return (visible, eye) => {
    let changed = first ? 0 : clusters.length;
    first = false;
    for (let i = 0; i < clusters.length; i++) {
      const cell = clusters[i];
      let on = visible(cell.box);
      if (flat && on) {
        const { min, max } = cell.box;
        on =
          1 |
          (eye.x + guard >= min.x ? 2 : 0) |
          (eye.y + guard >= min.y ? 4 : 0) |
          (eye.z + guard >= min.z ? 8 : 0) |
          (eye.x - guard <= max.x ? 16 : 0) |
          (eye.y - guard <= max.y ? 32 : 0) |
          (eye.z - guard <= max.z ? 64 : 0);
        on &= cell.present;
      }
      if (on !== cell.visible) {
        if (i < changed) changed = i;
        cell.visible = on;
      }
    }
    if (changed === clusters.length) return;
    let count = 0;
    for (const { slices, attr } of streams) {
      // The visible prefix up to the first changed cell already matches
      // the GPU copy. Rewrite only the suffix that moved.
      let n = 0;
      for (let i = 0; i < changed; i++)
        if (clusters[i].visible)
          n += flat ? clusters[i].count : slices[i].length;
      const start = n;
      for (let i = changed; i < clusters.length; i++)
        if (clusters[i].visible) {
          if (flat) {
            const from = n,
              cell = clusters[i],
              pieces = slices[i];
            for (let k = 0; k < pieces.length; k++) {
              const part = pieces[k];
              if (cell.visible & part.mask) {
                attr.array.set(part.indices, n);
                n += part.indices.length;
              }
            }
            cell.count = n - from;
            continue;
          }
          attr.array.set(slices[i], n);
          n += slices[i].length;
        }
      count = n / attr.itemSize;
      if (n > start) {
        // A hidden mesh can miss an upload. Preserve earlier dirty
        // ranges until Three has actually submitted them.
        const pending = attr.updateRanges[0];
        const lo = pending ? Math.min(start, pending.start) : start;
        const hi = pending ? Math.max(n, pending.start + pending.count) : n;
        attr.clearUpdateRanges();
        attr.addUpdateRange(lo, hi - lo);
        attr.needsUpdate = true;
      }
    }
    if (inst) mesh.count = count;
    else g.setDrawRange(0, count);
  };
}

// A wall hides a box only if every corner projects strictly within that
// wall. Use the minimum and maximum perspective ratios on each axis.
export function covers(w, eye, box) {
  const { min, max } = box;
  const e = w.x ? eye.x : eye.z,
    d = w.plane - e;
  const lo = w.x ? min.x : min.z,
    hi = w.x ? max.x : max.z;
  const near = d >= 0 ? lo - e : e - hi;
  if (Math.abs(d) < 0.38 || near <= Math.abs(d)) return false;
  const far = d >= 0 ? hi - e : e - lo;
  const u = w.x ? eye.z : eye.x;
  const a = (w.x ? min.z : min.x) - u,
    b = (w.x ? max.z : max.x) - u;
  const l = Math.abs(d) / far,
    h = Math.abs(d) / near;
  if (a * (a < 0 ? h : l) + u <= w.left || b * (b < 0 ? l : h) + u >= w.right)
    return false;
  const c = min.y - eye.y,
    f = max.y - eye.y;
  return (
    c * (c < 0 ? h : l) + eye.y > w.y && f * (f < 0 ? l : h) + eye.y < w.top
  );
}

export function landmarkVisibility(
  camera,
  offset,
  groups,
  occluders,
  guard = 0,
  cellSize = 3,
) {
  if (!camera) return () => {};
  const walls = occluders.map(([x, plane, left, right, h]) => ({
    x,
    plane: plane + (x ? offset.x : offset.z),
    left: left + (x ? offset.z : offset.x),
    right: right + (x ? offset.z : offset.x),
    y: offset.y,
    top: offset.y + h,
  }));
  const batches = [];
  for (const root of groups)
    root.traverse((mesh) => {
      if (
        !mesh.isMesh ||
        (mesh.castShadow && !mesh.userData.civicShell) ||
        !mesh.geometry.attributes.finish
      )
        return;
      batches.push(cellsFor(mesh, offset, cellSize, guard));
    });
  if (guard > 0) return streetView(camera, walls, batches, guard);
  const frustum = new T.Frustum(),
    view = new T.Matrix4(),
    last = new T.Matrix4();
  const visible = (box) => {
    if (!frustum.intersectsBox(box)) return false;
    for (const wall of walls)
      if (covers(wall, camera.position, box)) return false;
    return true;
  };
  return () => {
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (last.equals(view)) return;
    last.copy(view);
    frustum.setFromProjectionMatrix(view);
    for (const compact of batches) compact(visible, camera.position);
  };
}

// The cached frustum includes all positions in a small eye box, and all
// rotations inside a short arc. Occlusion uses the opposite rule. A wall
// hides an object only if it covers it from every corner of the eye box.
function streetView(camera, walls, batches, guard) {
  const eye = new T.Vector3(Infinity, 0, 0),
    rotation = new T.Quaternion();
  const projection = new T.Matrix4(),
    view = new T.Matrix4(),
    cone = new T.Frustum();
  const arc = 0.048 + guard * 0.08;
  const cosHalf = Math.cos(0.5 * arc);
  const active = [];
  for (const w of walls) {
    w.box = new T.Box3(
      new T.Vector3(w.x ? w.plane : w.left, w.y, w.x ? w.left : w.plane),
      new T.Vector3(w.x ? w.plane : w.right, w.top, w.x ? w.right : w.plane),
    );
  }
  function visible(box) {
    if (!cone.intersectsBox(box)) return false;
    const a = box.min,
      b = box.max;
    for (let i = 0; i < active.length; i++) {
      const w = active[i];
      const lo = w.x ? a.x : a.z,
        hi = w.x ? b.x : b.z;
      const d = w.positive ? lo - w.plane : w.plane - hi;
      if (d <= 0) continue;
      const far = d + hi - lo;
      if (
        (w.x ? a.z : a.x) <= w.left + w.l * (w.l > 0 ? far : d) ||
        (w.x ? b.z : b.x) >= w.right + w.r * (w.r < 0 ? far : d)
      )
        continue;
      if (
        a.y > w.y + w.b * (w.b > 0 ? far : d) &&
        b.y < w.top + w.t * (w.t < 0 ? far : d)
      )
        return false;
    }
    return true;
  }
  const lower = (n, d) => n / (n > 0 ? d - guard : d + guard);
  const upper = (n, d) => n / (n < 0 ? d - guard : d + guard);
  return () => {
    if (
      eye.distanceToSquared(camera.position) < guard * guard &&
      Math.abs(rotation.dot(camera.quaternion)) > cosHalf &&
      projection.equals(camera.projectionMatrix)
    )
      return;
    eye.copy(camera.position);
    rotation.copy(camera.quaternion);
    projection.copy(camera.projectionMatrix);
    view.copy(projection);
    // Add a guard angle to each side of the symmetric perspective lens.
    for (const i of [0, 5]) {
      const half = Math.atan(1 / projection.elements[i]);
      view.elements[i] = 1 / Math.tan(Math.min(1.569, half + arc));
    }
    cone.setFromProjectionMatrix(view.multiply(camera.matrixWorldInverse));
    for (const plane of cone.planes) plane.constant += guard;
    active.length = 0;
    for (const w of walls) {
      const axis = w.x ? eye.x : eye.z,
        d = Math.abs(w.plane - axis);
      if (d < guard + 0.08 || !cone.intersectsBox(w.box)) continue;
      const u = w.x ? eye.z : eye.x;
      w.positive = w.plane > axis;
      w.l = lower(w.left - u + guard, d);
      w.r = upper(w.right - u - guard, d);
      w.b = lower(w.y - eye.y + guard, d);
      w.t = upper(w.top - eye.y - guard, d);
      active.push(w);
    }
    for (const compact of batches) compact(visible, eye);
  };
}
