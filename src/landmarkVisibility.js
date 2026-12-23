import * as T from "three";

// Static, opaque, non-shadow-casting ornament. Split a batch into cells
// once, then compact only its *indices* (or its instance records) when
// visibility changes. The mesh, material, draw call and vertex buffers stay
// in place. Keep full bounds for Three's coarse culling on future frames.
function cellsFor(mesh, offset) {
  const g = mesh.geometry;
  const inst = mesh.isInstancedMesh;
  const cells = new Map();
  const box = new T.Box3(),
    center = new T.Vector3();
  const m = new T.Matrix4(),
    pos = g.attributes.position;
  if (inst && !mesh.boundingSphere) mesh.computeBoundingSphere();
  if (inst && !g.boundingBox) g.computeBoundingBox();
  const step = inst ? 1 : 3;
  const length = inst ? mesh.count : g.index.count;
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
      Math.floor(center.x / 3) * 1e5 +
      Math.floor(center.z / 3) * 100 +
      Math.floor(center.y / 3);
    let cell = cells.get(id);
    if (!cell) {
      cell = { box: new T.Box3(), items: [], visible: false };
      cells.set(id, cell);
    }
    cell.box.union(box);
    cell.items.push(i);
  }
  const clusters = Array.from(cells.values());
  // Dinner guests store their finish per vertex, while the architectural
  // instances use a per-instance finish. Only compact the latter.
  const attrs = inst
    ? [
        mesh.instanceMatrix,
        mesh.instanceColor,
        g.attributes.finish.isInstancedBufferAttribute ? g.attributes.finish : null,
      ]
    : [g.index];
  const streams = attrs.filter(Boolean).map((attr) => {
    const stride = attr.itemSize * step,
      src = attr.array.slice();
    attr.setUsage(T.DynamicDrawUsage);
    let p = 0;
    const slices = [];
    for (const cell of clusters) {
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
  return (visible) => {
    let dirty = first;
    first = false;
    for (const cell of clusters) {
      const on = visible(cell.box);
      if (on !== cell.visible) {
        dirty = true;
        cell.visible = on;
      }
    }
    if (!dirty) return;
    let count = 0;
    for (const { slices, attr } of streams) {
      let n = 0;
      for (let i = 0; i < clusters.length; i++)
        if (clusters[i].visible) {
          attr.array.set(slices[i], n);
          n += slices[i].length;
        }
      count = n / attr.itemSize;
      if (n) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, n);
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

export function landmarkVisibility(camera, offset, groups, occluders) {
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
      if (!mesh.isMesh || mesh.castShadow || !mesh.geometry.attributes.finish)
        return;
      batches.push(cellsFor(mesh, offset));
    });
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
    for (const compact of batches) compact(visible);
  };
}
