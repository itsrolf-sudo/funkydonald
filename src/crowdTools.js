import { fleetBuilder } from "./fleetTools.js";

// Pack palette key, joint and atlas tile into one three-byte attribute.
export function crowdBuilder() {
  const b = fleetBuilder("crowdFlags");
  b.part = b.rotor;
  return b;
}
