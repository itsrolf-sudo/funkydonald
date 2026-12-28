// The west post has a single floor caller. Read the voice envelope on the
// simulation clock so a turn, a culled face or a late decode can't shift it.
import { actorRate, envelope } from "./protestCues.js";
import { orders, rings } from "./tradeSamples.js";

// Mix isolated prices and pairs of quick orders. Gaps leave room for
// incoming lines and the brokers' replies. Use a separate sell-off cycle.
const normal = [
  0, 1, -1, 5, -1, 2, 3, -1, 6, -1, 4, -1, 5, -1, 0, 6, -1, 2, -1, 4, 1, -1, 3,
  -1, 6, -1, 2, 1, -1, 0, -1, 5, -1, 3, -1, 4, -1,
];
const urgent = [8, 7, 6, 1, 5, 9, 2, 7, 3, 8, 6, 5, 1, 9, 7, 2, 6];
// Store pre-analysed energy in 4 bits per frame in the bundle.
const mouths = orders.map((s) =>
  Uint8Array.from(s.jaw, (digit) => parseInt(digit, 16)),
);

export function sampleTrade(actor, t, cue) {
  const seed = actor.seed;
  if (actor.role === "trader") {
    // The last trill dies as the hand reaches the ear. Leave some checks
    // silent, and alternate the incoming line cadence at each station.
    const line = cue.radioCycle + seed;
    if (!actor.floorCaller || line % 3 !== 1) {
      const phone = rings[line % 2];
      cue.phone = phone;
      cue.phoneTime = cue.radioTime + phone.duration - 0.12;
      cue.answer = envelope(cue.radioTime, -0.25, 0.02, 0.16, 0.48);
    }
    if (!actor.floorCaller) return;
    // Permit an extra urgent call in the gaps during a sell-off. Decide
    // at the start of the turn so a mid-word crash can't swap recordings.
    const slot = Math.floor((t + 0.69) / 2.94);
    const onset = slot * 2.94 + 0.273 * Math.sin(slot * 4.03);
    const age = t - onset;
    const decision = onset - 0.32;
    const rush = actor.sellOffStart <= decision && actor.sellOffEnd > decision;
    const index = rush
      ? urgent[slot % urgent.length]
      : normal[slot % normal.length];
    if (index < 0) return;
    const jaw = mouths[index];
    const end = (jaw.length - 1) * 0.04;
    cue.order = orders[index];
    cue.orderTime = age;
    cue.call = envelope(age, -0.31, 0, end, end + 0.35);
    const phase = age * 25;
    if (phase >= 0 && phase < jaw.length - 1) {
      const i = phase | 0;
      cue.syllable =
        (cue.call * (jaw[i] + (jaw[i + 1] - jaw[i]) * (phase - i))) / 15;
    }
  } else {
    // A slip feeds just as the broker looks up at the tape. Stagger the
    // feed across the three terminals by using each operator's clock.
    cue.printTime = (cue.period - 8.49) / (actor.cueRate ?? actorRate(seed));
    cue.alert = envelope(cue.printTime, -0.01, 0.205, 0.59, 0.92);
  }
}
