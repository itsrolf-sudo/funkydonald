import { rng } from "./land.js";

export const waterline = 0.196;
export const impact = 0.764;
export const motion = {
  rate: 1.63,
  variation: 0.74,
  stagger: 12,
  position: 0.13,
  wave: 32,
  speed: 14,
};

// The eight streams share a local layout at all five basins. Build the
// spray seeds once so a change to an arc moves its sound with it.
const rand = rng(469);
export const jets = Array.from({ length: 8 }, (_, i) => {
  const angle = (i * Math.PI * 2) / 8;
  return {
    angle,
    x: Math.cos(angle) * impact,
    z: Math.sin(angle) * impact,
    beads: Array.from({ length: 6 }, () => ({
      phase: Math.fround(rand()),
      radius: 0.004 + 0.006 * rand(),
      direction: rand() * Math.PI * 2,
    })),
  };
});

export function flowing(dc, bank) {
  return !(dc && bank >= 1e6);
}
