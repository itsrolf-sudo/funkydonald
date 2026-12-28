// Common timeline for the Capitol and the Exchange. The rig and the mixer
// each own a scratch record. Sound never advances the animation or needs
// a joint palette, including when the speaker is outside the camera view.
import { sampleTrade } from "./tradingCues.js";
import { MathUtils } from "three";
import { actorClock, actorRate, envelope } from "./protestCues.js";

const { max, sin } = Math;
const cycle = 11.3;
const guardOn = 7.73,
  guardOff = 9.06,
  traderOn = 4.24,
  traderOff = 5.96;
const rightOffset = 2.8;
const tau = 2 * Math.PI;

export function keyLift(beat, hand) {
  return 0.5 + 0.5 * sin(beat + rightOffset * hand);
}

function sample(actor, t, out, animate, marketStart) {
  const { role, seed } = actor;
  const guard = role === "security";
  const floor = role === "trader" || role === "broker";
  const desk = floor && actor.atDesk;
  const clock = actorClock(seed, t);
  const period = (clock + 19) % cycle;
  const walk = actor.walk || 0;

  // One clock per conversation, half a cycle apart. Each speaker gets
  // two phrases with a short breath between them.
  const debate = guard || desk || actor.mobile ? 0 : 1 - walk;
  const pair = actor.pair ?? seed;
  const line =
    debate &&
    (t * ((floor ? 1.16 : 0.97) + 0.127 * sin(pair * 1.4)) +
      pair * 3.29 +
      (actor.reply ? 5.3 : 0)) %
      10.6;
  const speak =
    debate &&
    max(
      envelope(line, 0.21, 0.49, 2.09, 2.31),
      envelope(line, 2.34, 2.62, 4.04, 4.48),
    );

  // The first visible pose owns the staggered startle and damped urgency.
  // If the operator hasn't rendered yet, audio can use the market onset
  // in simulation seconds. Reading ahead between poses never changes state.
  let rush = 0,
    jolt = 0,
    ring = actor.ring;
  if (
    floor &&
    (actor.crash ||
      actor.alarm ||
      actor.urgency ||
      ring != null ||
      marketStart != null)
  ) {
    const stagger = (seed % 6) * 0.081;
    if (animate) {
      if (actor.crash && !actor.alarm) actor.ring = ring = t + stagger;
      actor.alarm = actor.crash;
    } else if (marketStart != null && (ring == null || ring < marketStart)) {
      ring = marketStart + stagger;
    }
    const elapsed = t - (ring ?? t);
    const target = (actor.crash || marketStart != null) && elapsed > 0 ? 1 : 0;
    const dt = Math.min(1, max(0, t - (actor.last ?? t)));
    rush =
      ring !== actor.ring
        ? MathUtils.damp(0, target, 4, max(0, elapsed))
        : MathUtils.damp(actor.urgency || 0, target, 4, dt);
    jolt = envelope(elapsed, 0, 0.49, 0.64, 1.73);
    if (animate) {
      actor.urgency = rush;
      if (!actor.crash && elapsed > 1.73 && rush < 0.003) {
        actor.ring = ring = null;
        actor.urgency = 0;
      }
    }
  }
  // Moving patrols keep their arms free. Blend a market alert into a
  // trader's periodic headset check without reversing the reaching hand.
  let check = 0;
  if (guard) check = envelope(period, 6.89, guardOn, guardOff, 9.87);
  else if (role === "trader") {
    check = envelope(period, 3.38, traderOn, traderOff, 6.82);
    if (ring != null)
      check += (1 - check) * envelope(t - ring, 0.08, 0.78, 1.31, 2.14);
  }
  check *= 1 - walk;
  const confer = desk ? envelope(period, 6.97, 7.44, 7.97, 8.49) : 0;
  const watch = desk ? envelope(period, 8.31, 8.92, 10.17, 10.68) : 0;
  const rest = desk ? 1 - (1 - check) * (1 - watch) * (1 - confer) : 0;
  const keys = desk
    ? rush
      ? clock + 0.032 * rush * sin(12 * clock)
      : clock
    : 0;
  out.clock = clock;
  out.period = period;
  out.debate = debate;
  out.line = line;
  out.speak = speak;
  out.check = check;
  out.rush = rush;
  out.jolt = jolt;
  out.talk = max(speak, guard || desk ? 0.8 * check : 0, jolt);
  out.confer = confer;
  out.watch = watch;
  out.rest = rest;
  out.keys = keys;
  out.keyBeat = desk ? keys * 18.3 + 1.6 * sin(keys * 3.14) : 0;
  out.call = out.syllable = out.answer = out.alert = 0;
  // Keep one stable record layout for the rig and the mixer. In
  // particular, a reused record must never inherit another desk's edge.
  out.order = out.phone = null;
  out.orderTime = out.phoneTime = out.printTime = -Infinity;
  if ((!animate || desk) && (guard || role === "trader")) {
    const rate = actor.cueRate ?? actorRate(seed);
    out.radioTime = (period - (guard ? guardOn : traderOn)) / rate;
    out.radioDuration =
      ((guard ? guardOff : traderOff) - (guard ? guardOn : traderOn)) / rate;
    out.radioCycle = Math.floor((clock + 19) / cycle);
  } else out.radioTime = out.radioDuration = out.radioCycle = 0;
  if (desk) sampleTrade(actor, t, out);
  return out;
}

export function advanceCivic(actor, t, out) {
  return sample(actor, t, out, true);
}

export function civicCue(actor, t, out, marketStart) {
  sample(actor, t, out, false, marketStart);
  // A key bottoms out at the minimum of keyLift. Count integer crossings
  // instead of looking for zeroes which a low-frequency mixer can miss.
  out.keyLeft = actor.atDesk ? (out.keyBeat + Math.PI / 2) / tau : 0;
  out.keyRight = actor.atDesk
    ? (out.keyBeat + rightOffset + Math.PI / 2) / tau
    : 0;
  out.typing = actor.atDesk ? (1 - out.rest) * (1 - out.jolt) : 0;
  return out;
}
