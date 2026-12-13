import { height as terrain, normal as slope } from "./land.js";
import {onSpan,profile,BX,bridgeWalls} from "./bridgeFloor.js";
import { Vector3 } from "three";

// Local dimensions shared by the mason, carpet and character controllers.
export const scale = 0.4;
export const X = -16,
  Z = -99,
  front = 2.6,
  tread = 0.52,
  rise = 0.23,
  steps = 6;
export const foot = front + steps * tread;
export const deck = terrain(X, Z + foot * scale) + (steps + 0.6) * rise * scale;
export function paved(x, z) {
  if(onSpan(x,z))return true;
  const a = Math.abs(x - X) / scale,
    b = (z - Z) / scale;
  return a <= 5 && b >= -front && b <= (a <= 2.84 ? foot : front);
}
export function height(x, z, y=Infinity) {
  if(onSpan(x,z)){ const h=profile(x-BX);return y<h-.58 ? terrain(x,z) : h; }
  if (!paved(x, z)) return terrain(x, z);
  const depth = Math.max(0, (z - Z) / scale - front);
  const level = Math.min(steps, Math.ceil(depth / tread));
  const textile = Math.abs(x - X) / scale < 1.39 && z > Z - 0.12 * scale;
  return deck + scale * (-level * rise + (textile ? 0.037 : 0));
}
export function normal(x, z, y=Infinity) {
  if(onSpan(x,z))return y<profile(x-BX)-.58?slope(x,z):new Vector3(.57334*Math.sin((x-BX)*Math.PI/40),1,0).normalize();
  return paved(x, z) ? new Vector3(0, 1, 0) : slope(x, z);
}
// Keep a capsule outside high retaining walls. The next riser is always
// reachable from the tread below, including at the transition to the deck.
export function walls(p, v, r) {
  bridgeWalls(p,v,r);
  if (
    Math.abs(p.x - X) > 6 ||
    p.z < Z - 3.6 ||
    p.z > Z + foot + 1 ||
    p.y >= deck - 0.265
  )
    return;
  r /= scale;
  const a = (p.x - X) / scale,
    b = (p.z - Z) / scale;
  if (b < -front - r || Math.abs(a) > 5 + r) return;
  const edge =
    front +
    Math.min(
      steps,
      Math.max(0, Math.ceil((deck - p.y - 0.265) / (rise * scale)) - 1),
    ) *
      tread;
  if (b < -front + r) {
    p.z = Z - (front + r) * scale;
    v.z = Math.min(0, v.z);
  } else if (Math.abs(a) > 5 - r && b < front + r) {
    p.x = X + Math.sign(a) * scale * (5 + r);
    if (v.x * a < 0) v.x = 0;
  } else if (Math.abs(a) > 2.84 - r) {
    if (b < front + r) {
      p.z = Z + (front + r) * scale;
      v.z = Math.max(0, v.z);
    } else if (b < edge + r && Math.abs(a) < 2.84 + r) {
      p.x = X + Math.sign(a) * scale * (2.84 + r);
      if (v.x * a < 0) v.x = 0;
    }
  } else if (b < edge + 0.01) {
    p.z = Z + (edge + 0.01) * scale;
    v.z = Math.max(0, v.z);
  }
}
