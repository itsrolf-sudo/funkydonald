// Run with node tools/check-fleet-audio.mjs from the repository root.
import assert from "node:assert/strict";
import * as T from "three";
import { fleet } from "../src/fleet.js";
import { fleetAudio } from "../src/fleetAudio.js";
import { reception } from "../src/receptions.js";
import { mainAngle, mainBlades, mainHub } from "../src/rotorcraft.js";
import {
  advance,
  ctx,
  requests,
  live,
  played,
  loops,
  flush,
  ramps,
} from "./mock-audio.mjs";

const camera = new T.PerspectiveCamera(),
  p = new T.Vector3();
const identity = (m) => m;
const sites = [true, false].map((dc) => {
  const root = new T.Group();
  root.position.set(...(dc ? [0, 2, 0] : [54, 1, 64]));
  const motorcade = fleet(root, identity, dc, camera);
  const vehicles = root.children.slice();
  const arrivals = reception(root, identity, dc, camera);
  return { root, motorcade, arrivals, vehicles };
});
const fx = fleetAudio(...sites, () => ctx);
const state = { bank: 5e7, safe: true, mute: 30 };
let clock = 0;
const close = (a, b) => assert(Math.abs(a - b) < 1e-6, a + " vs " + b);
function step(dt = 0.05, flags = state) {
  clock += dt;
  for (const s of sites) s.motorcade(clock, p, flags);
  advance(clock, dt);
  fx.update(clock, p, camera, flags);
}
async function enter(x, y, z, time = clock, flags = state) {
  p.set(x, y, z);
  camera.position.copy(p);
  camera.updateMatrixWorld();
  clock = time;
  step(0.05, flags);
  await flush();
  step(0.05, flags);
}
// Simulate a decoder that retains MP3 padding only on the DC helicopter.
ctx.decodeAudioData = async (name) => ({
  includes: (s) => name.includes(s),
  duration: name.includes("rotor-idle") ? 8.1 : 0,
});
function verifyRotor(site, clip, passes) {
  const [audio] = loops(clip);
  const { rotorSpeed, position } = site.motorcade.sources[2];
  const mesh = site.vehicles[2];
  const actual = mesh.localToWorld(new T.Vector3(...mainHub));
  close(position.distanceTo(actual), 0);
  const period = audio.loopEnd - audio.loopStart;
  close((period * rotorSpeed * mainBlades) / (2 * Math.PI), passes);
  close(
    audio.offset - audio.loopStart,
    (audio.t + mainAngle / rotorSpeed) % period,
  );
  const s = { uniforms: {}, vertexShader: "", fragmentShader: "" };
  mesh.material.onBeforeCompile(s, {});
  const angle = s.uniforms.bladeAngle.value;
  close(angle.x, Math.cos(clock * rotorSpeed));
  close(angle.y, Math.sin(clock * rotorSpeed));
  return audio;
}
await enter(45, 2, -91);
ctx.state = "running";
for (const gate of [{ news: 5 }, { ending: 3 }, { underground: true }])
  step(0.05, gate);
await enter(0, 0, 0);
assert.equal(requests.length, 0);
await enter(56, 2, -93);
const cars = loops("limousine");
assert.equal(cars.length, 2);
assert.notEqual(cars[0].playbackRate.value, cars[1].playbackRate.value);
assert(cars[0].pan.value < 0 && cars[1].pan.value > 0);
assert.equal(requests.filter((f) => f.includes("limousine")).length, 1);
camera.rotation.y = Math.PI;
camera.updateMatrixWorld();
step();
assert(cars[0].pan.value > 0 && cars[1].pan.value < 0);
camera.rotation.y = 0;
for (const s of sites)
  for (let i = 0; i < 2; i++) {
    const hood = s.vehicles[i].localToWorld(new T.Vector3(0, 0.76, 1.64));
    close(hood.distanceTo(s.motorcade.sources[i].position), 0);
  }
// Mirrored listening points isolate the effect of the facade.
await enter(45, 2, -85.3);
const open = cars[0].level.value,
  hz = cars[0].filter.value;
await enter(45, 2, -100.3);
assert(cars[0].level.value < open * 0.22 && cars[0].filter.value < hz * 0.2);
await enter(45, 2, -91);
let previous = cars[0].level.value;
for (const z of [-89, -85, -81, -77, -73, -69, -66]) {
  p.z = z;
  step();
  assert(cars[0].level.value < previous);
  previous = cars[0].level.value;
}
assert.equal(previous, 0);
await enter(37.5, 2, -119, 15);
const slow = verifyRotor(sites[0], "rotor-idle", 30);
close(slow.loopStart, 0.25 + 1105 / 32000);
assert(!loops("rotor-flight").length);
const count = played.length,
  budget = ramps;
for (let j = 0; j < 120; j++) step(1 / 120);
assert.equal(played.length, count);
assert(ramps - budget <= 8 * 25);
close(slow.playbackRate.value, 1);
fx.stop();
fx.stop();
step(0.15, { underground: true });
assert.equal(live.size, 0);
await enter(52, 1, 87, 18);
assert.equal(loops("limousine").length, 2);
const fast = verifyRotor(sites[1], "rotor-flight", 120);
close(fast.loopStart, 0.25);
assert.equal(loops("rotor-idle").length, 0);
// The fast aircraft is on the pad with the rotor turning, then climbs,
// passes the listening point and travels away. No restart at takeoff.
await enter(44, 1, 43.54, 32);
const turbine = loops("turboshaft")[0],
  idle = turbine.playbackRate.value;
const level = fast.level.value;
let highest = idle;
for (let i = 0; i < 200; i++) {
  step();
  highest = Math.max(highest, turbine.playbackRate.value);
  assert(Math.abs(fast.playbackRate.value - 1) < 0.019);
}
assert(highest > idle + 0.07 && fast.level.value < level);
assert.equal(loops("rotor-flight")[0], fast);
assert(sites[1].motorcade.sources[2].load > 0.95);
await enter(82, 1, 48, 18, { bank: 0 });
assert(
  loops("rotor-flight").length && sites[1].motorcade.sources[2].position.y > 18,
);
await enter(0, 0, -300);
step(0.15);
assert(!live.size);
const old = requests.length;
step(14);
await enter(45, 2, -91);
assert(requests.length > old);
ctx.state = "suspended";
step();
step(0.2);
assert(!live.size);
console.log(
  "Fleet anchors, fast travel, rotor phase, takeoff, stereo, wall filtering, distance, cache and update budgets passed.",
);
