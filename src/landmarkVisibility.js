import * as T from "three";
import { SUN } from "./land.js";

// The fixed sun and PCF cascades draw the back faces of opaque masonry.
// Strip only triangles guaranteed to be culled by the depth pass. Keep
// grazing faces and the wind-deformed flags, and leave the colour indices
// intact. No camera-dependent shadow rebuild or per-frame normal work.
// The same shader displaces water and flags at the resort and banners
// in the city. Neither the rest plane nor its winding is a safe bound.
function fixedFace(id) {
  return id !== 10 && id !== 12 && id < 27;
}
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
    if (fixedFace(finish.getX(j))) {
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

// A repeated column, sill or cornice can share a shorter index range
// across both shadow cascades if all copies face away from the same ray.
// Transform the sun into each copy's space once. Never alter colour winding.
export function optimizeShaftShadows(mesh) {
  const g = mesh.geometry;
  if (
    !g.index ||
    mesh.material.side !== T.FrontSide ||
    mesh.material.shadowSide != null ||
    !mesh.count ||
    !g.attributes.finish.array.every(fixedFace)
  )
    return;
  const m = new T.Matrix4();
  const rays = [];
  const known = new Set();
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m);
    if (m.determinant() <= 0) return;
    const ray = SUN.clone().transformDirection(m.invert());
    const key = ray.toArray().join(",");
    if (!known.has(key)) {
      known.add(key);
      rays.push(ray);
    }
  }
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  const p = g.attributes.position,
    ids = g.index.array,
    shadow = [];
  for (let i = 0; i < ids.length; i += 3) {
    a.fromBufferAttribute(p, ids[i]);
    b.fromBufferAttribute(p, ids[i + 1]).sub(a);
    c.fromBufferAttribute(p, ids[i + 2]).sub(a);
    b.cross(c).normalize();
    if (rays.some((ray) => b.dot(ray) <= 0.018))
      shadow.push(ids[i], ids[i + 1], ids[i + 2]);
  }
  if (shadow.length === ids.length) return;
  const both = new ids.constructor(ids.length + shadow.length);
  both.set(ids);
  both.set(shadow, ids.length);
  g.setIndex(new T.BufferAttribute(both, 1));
  g.setDrawRange(0, ids.length);
  g.userData.shadowRange = { start: ids.length, count: shadow.length };
  mesh.onBeforeShadow = () => g.setDrawRange(ids.length, shadow.length);
  mesh.onAfterShadow = () => g.setDrawRange(0, ids.length);
}

// Opaque architectural batches and ornament. Split a batch into cells
// once, then compact only its *indices* (or its instance records) when
// visibility changes. The mesh, material, draw call and vertex buffers stay
// in place. Keep full bounds for Three's coarse culling on future frames.
function cellsFor(mesh, offset, cellSize, guard, extent) {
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
      mesh.material.userData.residence &&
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
    !inst &&
    mesh.material.userData.residence &&
    mesh.material.side === T.FrontSide;
  // Coplanar trim can use the same facing masks without splitting the
  // instance draw. A rotated panel has an inflated box and stays two-sided
  // in the coarse pass. Only exact axis-aligned planes qualify.
  const sheet =
    inst &&
    !mesh.material.userData.civic &&
    mesh.material.userData.residence &&
    g.attributes.finish.isInstancedBufferAttribute &&
    g.attributes.finish.array.every(fixedFace) &&
    mesh.material.side === T.FrontSide &&
    g.boundingBox.min.z === g.boundingBox.max.z &&
    pos.count === 4 &&
    g.index &&
    g.index.count === 6 &&
    g.attributes.normal.getZ(0) === 1;
  const facing = flat || sheet;
  // A long room can use different pitches across the bays, storeys and
  // entrances. Choose the grid once at build time, not per frame.
  const [dx, dy, dz] = Array.isArray(cellSize)
    ? cellSize
    : [cellSize, cellSize, cellSize];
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
      Math.floor(center.x / dx) * 1e5 +
      Math.floor(center.z / dz) * 100 +
      Math.floor(center.y / dy);
    let cell = cells.get(id);
    if (!cell) {
      cell = { box: new T.Box3(), items: [], visible: false };
      cells.set(id, cell);
    }
    cell.box.union(box);
    if (sheet) {
      let kind = 0;
      if (box.min.x === box.max.x) kind = m.elements[8] > 0 ? 1 : 4;
      else if (box.min.y === box.max.y) kind = m.elements[9] > 0 ? 2 : 5;
      else if (box.min.z === box.max.z) kind = m.elements[10] > 0 ? 3 : 6;
      (cell.items[kind] ??= []).push(i);
    } else if (flat) {
      const id = g.index.array[i];
      let kind = 0;
      if (fixedFace(g.attributes.finish.getX(id))) {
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
      if (facing) {
        const runs = [],
          rangeStart = p;
        cell.present = 0;
        for (let kind = 0; kind < cell.items.length; kind++) {
          const faces = cell.items[kind];
          if (!faces) continue;
          const start = p;
          for (const i of faces) {
            const start = i * attr.itemSize;
            for (let j = 0; j < stride; j++) src[p++] = attr.array[start + j];
          }
          cell.present |= 1 << kind;
          runs.push({ mask: 1 << kind, indices: src.subarray(start, p) });
        }
        // Near the camera (or for irregular silhouettes) the full
        // range is a single copy. Avoid a separate transfer per face.
        slices.push({ runs, full: src.subarray(rangeStart, p) });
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
  const overview = clusters.length > 12 ? new T.Box3() : null;
  for (const cell of clusters) {
    cell.items = null;
    cell.offset = 0;
    // Includes the slight swaying of dinner guests and the near clip margin.
    cell.box.expandByScalar(0.13);
    if (extent) extent.union(cell.box);
    if (overview) overview.union(cell.box);
  }
  let first = true,
    hidden = false,
    cachedCount = length;
  return (visible, eye) => {
    // Entire rooms and perimeter batches often leave the lens together.
    // Keep the last compacted indices intact for a turn back toward them.
    if (overview && !visible(overview)) {
      if (!hidden) {
        if (inst) mesh.count = 0;
        else g.setDrawRange(0, 0);
        hidden = true;
      }
      return;
    }
    if (hidden) {
      if (inst) mesh.count = cachedCount;
      else g.setDrawRange(0, cachedCount);
      hidden = false;
    }
    let changed = first ? 0 : clusters.length;
    let tail = first ? clusters.length : 0;
    first = false;
    for (let i = 0; i < clusters.length; i++) {
      const cell = clusters[i];
      let on = visible(cell.box);
      if (facing && on) {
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
        tail = i + 1;
        cell.visible = on;
      }
    }
    if (changed === clusters.length) return;
    // Cache the packed offset in indices or instances. It is identical
    // across the matrix, colour and finish streams despite their strides.
    // A pan often trades equal-sized cells. In that case the untouched
    // tail is already at the correct offset and need not be uploaded.
    const head = clusters[changed].offset;
    const oldTail = tail < clusters.length ? clusters[tail].offset : -1;
    let count = 0;
    for (const { slices, attr } of streams) {
      const start = head * attr.itemSize;
      let n = start, reuse = false;
      for (let i = changed; i < clusters.length; i++) {
        if (i === tail && n === oldTail * attr.itemSize) {
          reuse = true;
          break;
        }
        const cell = clusters[i];
        cell.offset = n / attr.itemSize;
        if (cell.visible) {
          if (facing) {
            const group = slices[i];
            if (cell.visible === cell.present) {
              attr.array.set(group.full, n);
              n += group.full.length;
            } else
              for (let k = 0; k < group.runs.length; k++) {
                const part = group.runs[k];
                if (cell.visible & part.mask) {
                  attr.array.set(part.indices, n);
                  n += part.indices.length;
                }
              }
            continue;
          }
          attr.array.set(slices[i], n);
          n += slices[i].length;
        }
      }
      count = reuse ? cachedCount : n / attr.itemSize;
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
    cachedCount = count;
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
  trackVisibility = false,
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
  const extent = guard > 0 ? new T.Box3() : null;
  for (const root of groups)
    root.traverse((mesh) => {
      if (
        !mesh.isMesh ||
        (mesh.castShadow && !mesh.userData.civicShell) ||
        !mesh.geometry.attributes.finish
      )
        return;
      const pack = cellsFor(mesh, offset, cellSize, guard, extent);
      if (trackVisibility) pack.mesh = mesh;
      batches.push(pack);
    });
  if (guard > 0)
    return streetView(camera, walls, batches, guard, extent, trackVisibility);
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
function streetView(camera, walls, batches, guard, extent, trackVisibility) {
  const eye = new T.Vector3(Infinity, 0, 0),
    rotation = new T.Quaternion();
  const projection = new T.Matrix4(),
    view = new T.Matrix4(),
    cone = new T.Frustum();
  const arc = 0.048 + guard * 0.08;
  const cosHalf = Math.cos(0.5 * arc);
  let ceiling = Infinity;
  let wideX = 0, wideY = 0;
  function padded(scale) {
    return 1 / Math.tan(Math.min(1.569, Math.atan(1 / scale) + arc));
  }
  const active = [];
  // Only the planes cutting this district need testing on individual
  // cells. The enclosing extent already includes their sway margins.
  const cuts = [];
  for (const w of walls) {
    w.box = new T.Box3(
      new T.Vector3(w.x ? w.plane : w.left, w.y, w.x ? w.left : w.plane),
      new T.Vector3(w.x ? w.plane : w.right, w.top, w.x ? w.right : w.plane),
    );
  }
  function visible(box) {
    const a = box.min,
      b = box.max;
    // A separate, opaque inner shell can hide the upper outer shell.
    // The camera limit never applies to the immutable shadow indices.
    if (a.y > ceiling) return false;
    // Reject exterior cells before projecting them onto the interior
    // partition list. This is the support point along each plane normal.
    for (let i = 0; i < cuts.length; i++) {
      const plane = cuts[i],
        n = plane.normal;
      if (
        n.x * (n.x > 0 ? b.x : a.x) +
          n.y * (n.y > 0 ? b.y : a.y) +
          n.z * (n.z > 0 ? b.z : a.z) <
        -plane.constant
      )
        return false;
    }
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
  // Palm Beach has independent distance and campaign gates for rooms,
  // furnishings and grounds. Skip their index work while closed. A newly
  // opened batch must become current even with a motionless camera.
  const gated = trackVisibility && batches.length <= 31;
  let lastMask = 0;
  const outside = () => false;
  return (visibleHeight = Infinity) => {
    let mask = -1;
    if (gated) {
      mask = 0;
      for (let i = 0; i < batches.length; i++) {
        const m = batches[i].mesh;
        if (m.visible && m.parent?.visible !== false) mask |= 1 << i;
      }
    }
    if (
      visibleHeight === ceiling &&
      !(mask & ~lastMask) &&
      eye.distanceToSquared(camera.position) < guard * guard &&
      Math.abs(rotation.dot(camera.quaternion)) > cosHalf &&
      projection.equals(camera.projectionMatrix)
    )
      return;
    lastMask = mask;
    ceiling = visibleHeight;
    eye.copy(camera.position);
    rotation.copy(camera.quaternion);
    // The eye moves more often than the field of view changes.
    if (!wideX || !projection.equals(camera.projectionMatrix)) {
      projection.copy(camera.projectionMatrix);
      wideX = padded(projection.elements[0]);
      wideY = padded(projection.elements[5]);
    }
    view.copy(projection);
    view.elements[0] = wideX;
    view.elements[5] = wideY;
    cone.setFromProjectionMatrix(view.multiply(camera.matrixWorldInverse));
    cuts.length = 0;
    for (const plane of cone.planes) {
      plane.constant += guard;
      const n = plane.normal,
        lo = extent.min,
        hi = extent.max;
      const least =
        n.x * (n.x > 0 ? lo.x : hi.x) +
        n.y * (n.y > 0 ? lo.y : hi.y) +
        n.z * (n.z > 0 ? lo.z : hi.z);
      if (least < -plane.constant) cuts.push(plane);
    }
    active.length = 0;
    if (!visible(extent)) {
      for (let i = 0; i < batches.length; i++) {
        if (mask & (1 << i)) batches[i](outside, eye);
      }
      return;
    }
    for (const w of walls) {
      const axis = w.x ? eye.x : eye.z,
        d = Math.abs(w.plane - axis);
      // Project only walls between the eye and some part of the batch.
      // The envelope includes the sway margin of every cell in this group.
      const a = extent.min,
        b = extent.max;
      const far =
        w.plane > axis
          ? (w.x ? b.x : b.z) - w.plane
          : w.plane - (w.x ? a.x : a.z);
      if (far <= 0) continue;
      if (d < guard + 0.08 || !cone.intersectsBox(w.box)) continue;
      const u = w.x ? eye.z : eye.x;
      w.positive = w.plane > axis;
      w.l = lower(w.left - u + guard, d);
      w.r = upper(w.right - u - guard, d);
      // The widest possible projected interval contains the near edge
      // and the expanded edge at maximum depth. Reject disjoint blocks.
      if (
        (w.x ? b.z : b.x) < w.left + Math.min(0, w.l * far) ||
        (w.x ? a.z : a.x) > w.right + Math.max(0, w.r * far)
      )
        continue;
      w.b = lower(w.y - eye.y + guard, d);
      w.t = upper(w.top - eye.y - guard, d);
      // Apply the same conservative interval test vertically. Low
      // partitions cannot screen a whole batch above their envelope.
      if (b.y < w.y + Math.min(0, w.b * far) ||
          a.y > w.top + Math.max(0, w.t * far)) continue;
      active.push(w);
    }
    for (let i = 0; i < batches.length; i++) {
      if (mask & (1 << i)) batches[i](visible, eye);
    }
  };
}
