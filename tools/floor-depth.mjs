// Offline orthographic projection. Project each point down its light ray
// to the 4 cm paving plane. Store the nearest blocker height per sample.
// A one-texel border around the solve becomes the tiled field's gutters.
export function depthProjector(sw, sh, width, depth, x, z, units) {
  const sx = (sw - 6) / width, sz = (sh - 6) / depth;
  return function triangle(a, b, c, target, dx, dz) {
    const ax = (a.x - x - (a.y - 0.04) * dx) * sx + sw / 2 - 0.5;
    const az = (a.z - z - (a.y - 0.04) * dz) * sz + sh / 2 - 0.5;
    const bx = (b.x - a.x - (b.y - a.y) * dx) * sx;
    const bz = (b.z - a.z - (b.y - a.y) * dz) * sz;
    const cx = (c.x - a.x - (c.y - a.y) * dx) * sx;
    const cz = (c.z - a.z - (c.y - a.y) * dz) * sz;
    const det = bx * cz - bz * cx;
    if (Math.abs(det) < 1e-7) return;
    const x0 = Math.max(0, Math.ceil(ax + Math.min(0, bx, cx)));
    const x1 = Math.min(sw - 1, Math.floor(ax + Math.max(0, bx, cx)));
    const z0 = Math.max(0, Math.ceil(az + Math.min(0, bz, cz)));
    const z1 = Math.min(sh - 1, Math.floor(az + Math.max(0, bz, cz)));
    for (let z = z0; z <= z1; ++z)
      for (let x = x0; x <= x1; ++x) {
        const s = ((x - ax) * cz - (z - az) * cx) / det;
        const t = ((z - az) * bx - (x - ax) * bz) / det;
        if (s < 0 || t < 0 || s + t > 1) continue;
        const h = a.y + s * (b.y - a.y) + t * (c.y - a.y);
        if (h <= 0.095) continue;
        const i = z * sw + x;
        target[i] = Math.min(target[i], Math.round(h * units));
      }
  };
}
