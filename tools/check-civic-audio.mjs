// Run from the project root with node tools/check-civic-audio.mjs.
import assert from "node:assert/strict";
import * as T from "three";
import { civicCast } from "../src/civicCast.js";
import { civicCue } from "../src/civicCues.js";
import { civicAudio } from "../src/civicAudio.js";
import {
  advance,
  ctx,
  flush,
  live,
  loops,
  played,
  requests,
} from "./mock-audio.mjs";

const parent = new T.Group(),
  camera = new T.PerspectiveCamera();
parent.position.y = 2;
const staff = civicCast(parent, (m) => m, camera, []);
const p = new T.Vector3(92, 2, -125.84);
const mix = (people) => civicAudio({ ...staff, people }, () => ctx);

function step(fx, t, state = {}, dt = 0.07) {
  advance(t, dt);
  camera.position.copy(p);
  camera.updateMatrixWorld();
  staff.update(t, p, state, false);
  fx.update(t, p, camera, state);
}
function stop(fx) {
  fx.stop();
  fx.stop();
  advance(ctx.simulationTime, 0.2);
  assert.equal(live.size, 0);
}

// Keep a single conversation audible, even when turning the camera away.
const pair = staff.people.filter((a) => a.pair === 3);
assert.equal(pair.length, 2);
const chatter = mix(pair);
const silent = [{ news: 1 }, { ending: 1 }, { underground: true }];
step(chatter, 1.5);
ctx.state = "running";
for (const state of silent) step(chatter, 1.5, state);
p.set(0, 0, 0);
step(chatter, 1.5);
assert(!requests.length);
p.set(92, 2, -125.84);
step(chatter, 1.5);
await flush();
step(chatter, 1.5);
const [bed] = loops("civic-chatter");
assert(bed && bed.pan.value > 0);
const volume = bed.level.value,
  tone = bed.filter.value;
camera.rotation.y = Math.PI;
step(chatter, 1.5);
assert(bed.pan.value < 0);
staff.walls.push({ x: 1, plane: 93, left: -135, right: -115, y: 2, top: 8 });
step(chatter, 1.5);
assert(bed.level.value < volume * 0.5 && bed.filter.value < tone * 0.5);
staff.walls.pop();
let last = volume;
for (const x of [89, 86, 83]) {
  p.x = x;
  step(chatter, 1.5);
  assert(bed.level.value < last && bed.level.value > 0);
  last = bed.level.value;
}
// The active speaker should shift across the listener as the pair swaps.
p.x = 94.12;
camera.rotation.y = 0;
step(chatter, 1.5);
assert(bed.pan.value < 0);
for (let i = 1; i <= 90; i++) step(chatter, 1.5 + i * 0.07);
assert(bed.pan.value > 0);
for (const state of silent) {
  step(chatter, 7.8);
  assert(loops("civic-chatter").length > 0);
  step(chatter, 7.8, state);
  advance(7.8, 0.2);
  assert(!live.size);
}
stop(chatter);

// Isolate one source so an unrelated hand cannot explain a stray sound.
// Compare every onset to the first mixer tick after contact. These isolated
// gestures have enough spacing that the concurrency cap never drops a hit.
let taps = 0,
  calls = 0;
for (const fps of [24, 60]) {
  const guard = staff.people.find(
    (a) =>
      a.role === "security" &&
      !a.mobile &&
      (fps === 60 ? a.pos.z < -120 : a.pos.z > -120),
  );
  const desk = staff.people.find((a) => a.atDesk && a.role === "broker");
  for (const actor of [guard, desk]) {
    const fx = mix([actor]);
    p.copy(actor.pos);
    p.z += 1;
    step(fx, 0);
    await flush();
    let hits = 0;
    let previous = civicCue(actor, 0, {});
    const framesPerTick = Math.ceil(0.04 * fps);
    for (let i = 1; i <= fps * 16; i++) {
      const n = played.length,
        t = i / fps;
      step(fx, t, {}, 1 / fps);
      const shots = played
        .slice(n)
        .filter((s) => !s.loop && s.buffer.endsWith("civic-fx.wav"));
      if (i % framesPerTick) {
        assert(!shots.length, "sound started between control ticks");
        continue;
      }
      const cue = civicCue(actor, t, {});
      const contact =
        actor === guard
          ? cue.check > 0.85 && previous.radioTime < 0 && cue.radioTime >= 0
          : cue.typing > 0.5 &&
            ["keyLeft", "keyRight"].some(
              (k) => Math.floor(previous[k]) < Math.floor(cue[k]),
            );
      previous = cue;
      assert.equal(
        shots.length,
        Number(contact),
        actor.role + " timing at " + t,
      );
      for (const shot of shots) {
        assert(shot.buffer.endsWith("civic-fx.wav"));
        const firstKey = 3 * 1.125;
        if (actor === guard) {
          assert(shot.offset < firstKey);
          calls++;
        } else {
          assert(shot.offset >= firstKey && shot.offset < firstKey + 9 * 0.175);
          taps++;
        }
        hits++;
      }
    }
    assert(hits >= (actor === guard ? 1 : 12), actor.role);
    if (actor === guard) assert(!live.size, "finished transmission leaked");
    stop(fx);
    if (actor === guard) {
      // Interrupt a second transmission, then resume during the same check.
      const onset = played.at(-1).t;
      step(fx, onset - 0.07);
      step(fx, onset);
      assert.equal(live.size, 1);
      stop(fx);
      step(fx, onset + 0.21);
      assert(!live.size, "replayed an old radio call on resume");
      stop(fx);
    }
  }
}

// Both districts share the two base assets, plus one desk-only sprite.
const fx = mix(staff.people);
step(fx, 17);
await flush();
step(fx, 17.1);
const cached = requests.length;
for (let i = 0; i < 120; i++) {
  step(fx, 17.1 + i / 60, { crash: 30 }, 1 / 60);
  assert(live.size <= 8, "market rush exceeded voice cap");
}
assert(loops("civic-chatter").length >= 2);
assert.equal(requests.length, cached);
p.set(0, 0, 0);
step(fx, 19.2);
step(fx, 33, {}, 14);
assert(!live.size);
p.set(102, 2, -104);
step(fx, 33.1);
await flush();
assert.equal(requests.length, cached + 3);
assert.equal(new Set(requests).size, 3);
step(fx, 33.2);
assert(loops("civic-chatter").length >= 2);
stop(fx);
console.log({ calls, taps });
