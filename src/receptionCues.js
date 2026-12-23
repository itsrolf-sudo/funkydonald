import { actorRate, envelope } from "./protestCues.js";

// The visual pose and the listener sample these clocks independently.
// Offscreen actors can be heard without updating their skeletons.
export function conversationPhase(actor, t) {
  return (t + actor.pair * 2.42 + (actor.reply ? 4.4 : 0)) % 8.8;
}
export function guestTalk(phase) {
  return envelope(phase, 0.06, 0.54, 3.31, 3.94);
}
export const photoPeriod = 6.37;
const flashStart = 1.55;
export function photoPhase(clock) {
  return (clock + 37) % photoPeriod;
}
export function cameraLift(phase) {
  return envelope(phase, 0.38, 0.99, 2.23, 3.08);
}
export function flashStrength(phase) {
  return envelope(phase, flashStart, 1.59, 1.625, 1.73);
}
export function nextFlash(seed, phase, t) {
  const remaining = (flashStart - phase + photoPeriod) % photoPeriod;
  return t + remaining / actorRate(seed);
}
export function photoNumber(clock) {
  return Math.floor((clock + 37 - flashStart) / photoPeriod);
}
export function pressTalk(phase) {
  return envelope(phase, 3.16, 3.57, 5.56, 6.23);
}
