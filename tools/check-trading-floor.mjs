// Run at the game root. Compare animation and audio at two different
// control-tick cadences, then leave the room in the middle of a phrase.
import assert from "node:assert/strict";
import * as T from "three";
import { civicAudio } from "../src/civicAudio.js";
import { civicCast } from "../src/civicCast.js";
import { civicCue } from "../src/civicCues.js";
import {
  orders,
  rings,
  ticket,
  bell,
  spriteSeconds,
} from "../src/tradeSamples.js";
import { advance, ctx, flush, live, played, requests } from "./mock-audio.mjs";

const clips = [...orders, ...rings, ticket, bell];
for (const [i, s] of clips.entries()) {
  assert(
    s.offset + s.duration + 0.09 <= (clips[i + 1]?.offset ?? spriteSeconds),
  );
  if (s.jaw) {
    assert(s.jaw.length * 0.04 < s.duration);
    assert(/[a-f]/.test(s.jaw) && s.jaw.endsWith("0"));
  }
}

const camera = new T.PerspectiveCamera(),
  group = new T.Group();
group.position.y = 2;
const staff = civicCast(group, (m) => m, camera, []);
const desks = staff.people.filter((a) => a.atDesk);
const caller = desks.find((a) => a.floorCaller);
const p = new T.Vector3(102, 2, -103.8);
const floor = "assets/exchange-orders.mp3";
ctx.state = "running";
let peak = 0;
for (const fps of [24, 60]) {
  const mix = civicAudio(staff, () => ctx);
  const step = (t, state = {}) => {
    advance(t, 1 / fps);
    camera.position.copy(p);
    camera.updateMatrixWorld();
    staff.update(t, p, state, false, 2);
    mix.update(t, p, camera, state);
    peak = Math.max(peak, live.size);
    assert(live.size <= 8);
  };
  step(0);
  await flush();
  let calm = 0,
    busy = 0,
    ringsHeard = 0,
    slips = 0,
    bells = 0;
  const set = new Set();
  const tick = Math.ceil(fps * 0.04) / fps + 0.0001;
  for (let i = 1; i <= fps * 120; i++) {
    const t = i / fps,
      crash = t >= 60;
    const start = played.length;
    step(t, { crash: crash ? 145 : 0 });
    for (const shot of played.slice(start)) {
      if (shot.buffer !== floor) continue;
      const sample = clips.find((s) => s.offset === shot.offset);
      assert(sample);
      set.add(sample);
      if (sample.jaw) {
        const cue = civicCue(caller, t, {});
        assert.equal(cue.order, sample);
        assert(cue.orderTime >= 0 && cue.orderTime < tick);
        assert.equal(cue.call, 1);
        assert(shot.pan.value < 0);
        if (crash) busy++;
        else calm++;
      } else if (sample === bell) {
        assert(t >= 60 && t <= 60.24);
        bells++;
      } else if (sample === ticket) {
        assert(
          desks.some((a) => {
            if (a.role !== "broker") return false;
            const c = civicCue(a, t, {});
            return (
              c.printTime >= 0 &&
              c.printTime < tick &&
              civicCue(a, t + 0.3, {}).alert > 0.93
            );
          }),
        );
        slips++;
      } else {
        assert(
          desks.some((a) => {
            const c = civicCue(a, t, {});
            if (c.phone !== sample || c.phoneTime < 0 || c.phoneTime >= tick)
              return false;
            const contact = civicCue(a, t - c.radioTime, {});
            return contact.check > 0.99 && contact.answer > 0.95;
          }),
        );
        ringsHeard++;
      }
    }
  }
  assert(calm >= 10 && busy >= 18 && busy > calm);
  assert.equal(bells, 1);
  assert(ringsHeard >= 10 && slips >= 10);
  assert.equal(set.size, clips.length);
  console.log({ fps, calm, busy, ringsHeard, slips, bells, peak });
  mix.stop();
  advance(121, 0.2);
  assert.equal(live.size, 0);
}
assert.equal(requests.filter((a) => a === floor).length, 2);
// Start with just the order caller. Test rotation and occlusion of an
// already playing order, then ensure it won't retrigger after an overlay.
const one = civicAudio({ ...staff, people: [caller] }, () => ctx);
function update(t, state = {}) {
  advance(t, 0.05);
  camera.updateMatrixWorld();
  one.update(t, p, camera, state);
}
update(2.49);
await flush();
for (let i = 0; i < 8; i++) update(2.54 + i * 0.05);
const shout = [...live].find((s) => s.buffer === floor);
assert(shout && shout.pan.value < 0);
const vol = shout.level.value,
  freq = shout.filter.value;
camera.rotation.y = Math.PI;
staff.walls.push({ x: 1, plane: 100, left: -106, right: -100, y: 2, top: 10 });
update(3);
assert(
  shout.level.value < vol * 0.15 &&
    shout.filter.value < freq * 0.2 &&
    shout.pan.value > 0,
);
update(3.05, { news: 1 });
advance(3.1, 0.2);
assert.equal(live.size, 0);
update(3.25);
update(3.3);
assert(![...live].some((s) => s.buffer === floor));
one.stop();
advance(3.4, 0.2);
assert.equal(live.size, 0);
