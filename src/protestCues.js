import { MathUtils } from "three";
const { sin, cos } = Math,
  { smoothstep: step } = MathUtils;
export const originX = 65.38,
  originZ = -87.79;
// Location, orientation and individual proportions in front of the south drive.
export const line = [
  [-4, 0.94, 0.53, 0.962, 0.983],
  [-2.29, 0.46, 0.79, 1.027, 0.977],
  [-0.22, -0.17, 0.46, 1.048, 1.096],
  [1.82, -0.51, 0.91, 0.941, 0.955],
  [4, -1.36, 0.66, 1.008, 1.031],
];
export const seeds = [9, 18, 14, 7, 12];
const timing = [0.31, 1.85, 3.23, 1.63, 3.42];

export function protestPresent(s) {
  return !s.underground && (s.bank >= 1e4 || s.scrutiny > 1 || s.chapter === 1);
}
export function actorRate(seed) {
  return 0.92 + 0.14 * sin(seed * 1.717);
}
export function actorClock(seed, t) {
  return t * actorRate(seed) + seed * 1.717;
}
export function envelope(t, a, b, c, d) {
  return step(t, a, b) * (1 - step(t, c, d));
}

// Shared simulation time keeps the calls and group replies independent
// of frame rate, render distance and visibility of any particular face.
export function callCue(actor, t, clock = actorClock(actor.seed, t)) {
  const i = actor.variant;
  const bar = (t + 12.6 - timing[i] + 0.079 * sin(clock * 0.9)) % 12.6;
  const answer = (t + 10.6 - 0.127 * i + 0.145 * cos(clock * 0.52)) % 10.6;
  const main = envelope(bar, 0.14, 0.46, 1.37, 2.01);
  const second = envelope(answer, 6.07, 6.49, 7.24, 7.81);
  actor.voice = Math.max(main, 0.85 * second);
  actor.accent =
    main * (0.5 + 0.5 * cos(10.9 * bar - 0.58)) +
    second * (0.5 + 0.5 * sin(12 * answer + 1.52));
  actor.bar = bar;
  actor.main = main;
  actor.second = second;
  actor.answer = answer;
}
