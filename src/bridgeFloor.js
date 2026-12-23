// Shared by the offline masonry builder and the runtime contact solver.
export const BX = -52,
  BZ = -146,
  halfSpan = 20,
  width = 3.25;
export const profile = (x) => 5 + 7.3 * Math.cos((Math.PI * x) / 40);
// The center keyway drops out only during the last audit. Drawing, support,
// camera clearance and the faces inside the breach share these cut planes.
export const halfGap = 0.97;
let breached = false;
export function setBreach(active) {
  breached = active;
}
export const onSpan = (x, z) =>
  Math.abs(x - BX) <= halfSpan &&
  Math.abs(z - BZ) <= width &&
  (!breached || Math.abs(x - BX) >= halfGap);
export const approach = (x, z) => Math.abs(x - BX) < 24 && Math.abs(z - BZ) < 5;
export function channel(x, z, h) {
  const a = Math.abs(x - BX),
    b = Math.abs(z - BZ);
  if (a >= 40 || b >= 33) return h;
  const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const bank = 1.22 + 3.78 * smooth((a - 6) / 14);
  const ramp = a < 20 ? bank : 5 - 0.012 * smooth((a - 20) / 2);
  return (
    h + (ramp - h) * (1 - smooth((a - 23) / 17)) * (1 - smooth((b - 5) / 28))
  );
}
export function solidAt(x, y, z) {
  const a = Math.abs(x - BX),
    b = Math.abs(z - BZ);
  if (a > 20.72 || b > 4.04 || (breached && a < halfGap)) return false;
  const top = profile(a);
  if (y > top - 0.15)
    return b > 2.3 && y < top + (Math.abs(a - 13) < 1 || a > 19 ? 2.6 : 1.28);
  return a >= 7.9 || y > 2.15 + 7.05 * Math.sqrt(1 - (a / 7.9) ** 2) - 0.18;
}
// Distinguish the walk under the vault from the raised path over it.
export function bridgeWalls(p, v, r) {
  const x = p.x - BX,
    z = p.z - BZ,
    a = Math.abs(x),
    b = Math.abs(z);
  if (a > 20.9 || b > 4.4) return;
  const sx = Math.sign(x),
    sz = Math.sign(z);
  function stop(axis, side, value) {
    p[axis] = (axis === "x" ? BX : BZ) + side * value;
    if (v[axis] * side < 0) v[axis] = 0;
  }
  if (p.y >= profile(Math.min(20, a)) - 0.58 && b < 2.82) {
    const edge = 2.23 - r;
    if (a <= 20.7 && b > edge) {
      p.z = BZ + sz * edge;
      if (v.z * sz > 0) v.z = 0;
    }
    return;
  }
  const clear =
    7.9 *
      Math.sqrt(Math.max(0, 1 - (Math.max(0, p.y + 1.65 - 2.15) / 7.05) ** 2)) -
    r -
    0.16;
  // The river remains open beneath the arch. A late jumper slides down
  // the broken edge instead of being pushed through the deck or trapped.
  const opening = breached ? Math.max(clear, halfGap - r - 0.025) : clear;
  if (a < opening) return;
  const outside = (Math.abs(a - 13) < 1.28 || a > 18.36 ? 4.02 : 3.65) + r;
  if (b >= outside) return;
  if (a < 7.95 && b < outside - 0.26) {
    p.x = BX + sx * Math.max(0, opening);
    if (v.x * sx > 0) v.x = 0;
  } else if (a > 20.56 && b < 3.5) stop("x", sx, 20.7 + r);
  else stop("z", sz, outside);
}

// Slope in the camera's direction, eased back to level over the approaches.
export function bridgePitch(p, orbit) {
  const x = p.x - BX,
    a = Math.abs(x);
  if (
    a >= 24 ||
    Math.abs(p.z - BZ) > 2.7 ||
    p.y < profile(Math.min(a, 20)) - 0.6
  )
    return 0;
  return (
    Math.atan(-0.57334 * Math.sin((x * Math.PI) / 40) * Math.sin(orbit)) *
    Math.min(1, (24 - a) / 5)
  );
}
