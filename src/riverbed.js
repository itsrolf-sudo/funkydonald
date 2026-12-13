import { BX, BZ } from "./bridgeFloor.js";

// A section of river is shared by terrain, water, vegetation and the audio listener.
// Positive Z runs downstream. Keep the approaches and the vault footings intact.
export const FX = -100,
  lip = -199,
  drop = 17.5,
  impact = lip + 5.1,
  end = -32;
const S = (a, b, v) => {
  const u = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
export function axis(z) {
  if (z < -175) return FX + 12 * S(-192, -175, z);
  if (z < -154) return FX + 12 + 36 * S(-175, -154, z);
  if (z < -137) return BX;
  if (z < -115) return BX + 12 * S(-137, -115, z);
  if (z < -87) return -40 - 11 * S(-115, -87, z);
  if (z < -66) return -51 + 5 * S(-87, -66, z);
  return -46 - 22 * S(-66, -43, z);
}
export function waterY(z) {
  return (
    1.65 -
    0.014 * (z - BZ) +
    1.44 * S(-153, -195, z) -
    2.3 * S(-132, -82, z) -
    4.34 * S(-88, -43, z)
  );
}
export const crest = waterY(impact) + drop;
export function radius(z) {
  const span = S(15, 6, Math.abs(z - BZ));
  const curve = axis(z + 0.5) - axis(z - 0.5);
  const w =
    4.13 +
    0.69 * Math.sin(z * 0.44) +
    0.35 * Math.sin(z * 1.14) +
    0.22 * Math.cos(z * 2.8);
  return (
    (w * Math.sqrt(1 + 0.76 * curve * curve) * (1 - span) +
      7.96 * span +
      6.35 * S(13, 4, Math.abs(z - impact)) +
      8.8 * S(15, 2, Math.abs(z + 45))) *
    S(end, end - 10, z)
  );
}
export function headwater(z) {
  return crest + 0.039 * (lip - z);
}
export function riparian(x, z, margin = 0) {
  if (z > end + 1 || z < lip - 16 || x < -118 || x > -24) return false;
  return Math.abs(x - axis(z)) < (z < lip ? 5 : radius(z)) + margin;
}
export function sculpt(x, z, ground) {
  if (x < -157 || x > -13 || z < -274 || z > end + 6) return ground;
  let h = ground;
  if (z < -175) {
    const lateral = Math.abs(x - FX);
    const shelf = S(53, 14, lateral) * S(-274, -222, z) * S(-175, -204, z);
    const ridge =
      crest +
      1.1 +
      2.4 * Math.sin(x * 0.184 + z * 0.04) +
      1.77 * Math.sin(z * 0.3 + x * 0.11);
    h += (ridge - h) * shelf;
    // A narrow spring runs out over the lip. Leave an abrupt scarp behind the spill.
    const plateau = S(25, 6, lateral) * S(lip - 27, lip - 12, z);
    const top =
      headwater(z) -
      0.43 +
      1.35 * S(3.2, 6, lateral) +
      0.83 * S(lip - 9, lip - 16, z);
    h += (top - h) * plateau * S(lip + 1, lip - 0.7, z);
    if (z < lip - 0.7) return h;
  }
  if (x < -134 || z >= end + 6) return h;
  const d = Math.abs(x - axis(z)),
    w = radius(z),
    edge = d - w;
  if (edge > 18) return h;
  const center = S(13, 4, Math.abs(z - BZ));
  const ripple =
    0.034 * Math.sin(2.1 * x + 0.7 * z) * Math.sin(z * 1.7 - x * 0.35);
  const depth =
    0.46 + 0.16 * Math.cos(0.33 * z) + 0.11 * S(13, 4, Math.abs(z - impact));
  const bottom =
    waterY(z) -
    depth +
    (0.92 + depth) * S(-Math.min(2.6, w * 0.66), 3.8, edge) +
    ripple;
  const under = waterY(z) - 0.43 + 0.95 * S(-1.43, 1.88, edge);
  const bed = bottom + (under - bottom) * center + 1.3 * S(end - 4, end + 1, z);
  const blend =
    (1 - S(2.2, 18, edge)) *
    (1 - center * S(0.08, 1.62, edge)) *
    S(lip - 0.7, lip + 2.1, z) *
    S(end + 5, end - 2, z);
  return h + (bed - h) * blend;
}

// The deck is a second walkable surface directly above the water.
export function surfaceAt(x, z) {
  if (!riparian(x, z)) return -Infinity;
  return z < lip ? headwater(z) : waterY(z);
}
