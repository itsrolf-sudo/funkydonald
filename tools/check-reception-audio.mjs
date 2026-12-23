// Run with node tools/check-reception-audio.mjs from the repository root.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { ensemble } from "../src/crowd.js";
import { reception } from "../src/receptions.js";
import { receptionAudio } from "../src/receptionAudio.js";
import { pose, stride } from "../src/crowdMotion.js";
import { pursuit } from "../src/pursuit.js";

const camera = new T.PerspectiveCamera(),
  p = new T.Vector3();
const identity = (x) => x;
const sites = [true, false].map((dc) => {
  const root = new T.Group();
  root.position.set(...(dc ? [0, 2, 0] : [54, 1, 64]));
  return reception(root, identity, dc, camera);
});

const requests = [],
  played = [],
  live = new Set();
globalThis.fetch = async (path) => {
  requests.push(path);
  const bytes = readFileSync("dist/" + path);
  if (path.endsWith(".wav")) {
    assert.equal(bytes.readUInt16LE(22), 1);
    assert.equal(bytes.readUInt32LE(24), 32000);
    assert.equal(bytes.readUInt32LE(40), 32000 * 2 * 3);
  }
  return { ok: true, arrayBuffer: async () => path };
};
let ramps = 0;
function param() {
  return {
    setValueAtTime(v) {
      assert(Number.isFinite(v));
      this.value = v;
    },
    linearRampToValueAtTime(v, end) {
      assert(end > ctx.currentTime);
      this.setValueAtTime(v);
      ramps++;
    },
  };
}
const node = {
  connect(n) {
    this.output = n;
    return n;
  },
  disconnect() {
    this.output = null;
  },
};
const ctx = {
  currentTime: 0,
  state: "suspended",
  decodeAudioData: async (path) => path,
  createBufferSource: () => ({
    ...node,
    playbackRate: {},
    start(time, offset, duration) {
      assert(time === ctx.currentTime);
      if (this.loop) assert(offset >= this.loopStart && offset < this.loopEnd);
      else {
        assert.equal(duration, 0.375);
        assert(offset >= 0 && offset < 3);
      }
      this.offset = offset;
      this.end = time + (duration ?? Infinity);
      this.t = clock;
      this.filter = this.output.frequency;
      this.level = this.output.output.gain;
      this.pan = this.output.output.output.pan;
      played.push(this);
      live.add(this);
    },
    stop(when) {
      this.end = Math.min(this.end, when);
    },
  }),
  createGain: () => ({ ...node, gain: param() }),
  createBiquadFilter: () => ({ ...node, Q: {}, frequency: param() }),
  createStereoPanner: () => ({ ...node, pan: param() }),
};
const fx = receptionAudio(...sites, () => ctx);
let clock = 0;
function step(t, state = {}, dt = 0.06) {
  ctx.currentTime += dt;
  clock = t;
  for (const voice of live)
    if (voice.end <= ctx.currentTime) {
      voice.onended();
      assert(!voice.output);
      live.delete(voice);
    }
  fx.update(t, p, camera, state);
}
function move(x, y, z, state = {}) {
  p.set(x, y, z);
  camera.position.copy(p);
  camera.updateMatrixWorld();
  for (const show of sites) show(clock, p, state);
}
const flush = () => new Promise((resolve) => setImmediate(resolve));
const loops = (name) =>
  [...live].filter(
    (n) => n.loop && n.buffer.includes(name) && n.level.value > 0,
  );
const shots = () => played.filter((n) => !n.loop);
move(48.5, 2, -91);
step(0);
ctx.state = "running";
for (const silent of [{ news: 5 }, { ending: 1 }, { underground: true }])
  step(0, silent);
move(0, 0, 0);
step(0);
assert(!requests.length);

// Compare each individual audio onset with the actual flash strength in
// the pose texture, including several photographers firing close together.
const row = new Float32Array(stride * 4);
for (const [i, rate] of [
  [0, 60],
  [1, 24],
]) {
  fx.stop();
  if (!i) move(48.5, 2, -91);
  else move(54, 1, 81, { guests: 267 });
  step(0);
  await flush();
  const start = shots().length;
  const expected = [],
    last = new Set();
  const press = sites[i].people.filter((a) => a.role === "press");
  for (let j = 0; j <= rate * 18; j++) {
    const t = j / rate;
    step(t, {}, 1 / rate);
    for (const a of press) {
      pose(row, 0, a, t, 0);
      if (row[63 * 4] > 0) {
        if (!last.has(a)) expected.push([t, a.inside]);
        last.add(a);
      } else last.delete(a);
    }
  }
  const actual = shots().slice(start);
  assert(expected.length > 6);
  assert.deepEqual(
    actual.map((s) => [s.t, s.offset >= 1.5]),
    expected,
  );
  assert.equal(new Set(actual.map((s) => s.offset % 1.5)).size, 4);
  assert.equal(loops("hall").length, i ? 0 : 1);
}
assert.equal(new Set(requests).size, 3);
// At distance the pose atlas updates less often. Check the rendered lamp
// on the first frame of each flash, even at the coarsest detail level.
for (const distance of [2, 8, 19]) {
  const root = new T.Group();
  const photographer = {
    active: true,
    role: "press",
    seed: 5,
    pos: new T.Vector3(),
    yaw: 0,
  };
  const draw = ensemble(root, identity, [photographer]);
  const shader = { uniforms: {}, vertexShader: "", fragmentShader: "" };
  root.children[1].material.onBeforeCompile(shader, {});
  const table = shader.uniforms.castPose.value.image.data;
  const player = new T.Vector3(0, 1, distance);
  const ref = { ...photographer };
  let previous = 0;
  for (let j = 0; j < 840; j++) {
    const t = j / 60;
    draw(t, player);
    pose(row, 0, ref, t, 0);
    if (row[63 * 4] && !previous) assert.equal(table[63 * 4], row[63 * 4]);
    previous = row[63 * 4];
  }
}
const quiet = { mute: 90, guests: 267 };
move(54, 1, 62, quiet);
step(20, quiet);
step(20.2, quiet, 0.2);
assert(!live.size);
const party = { mute: 90, guests: 268 };
move(54, 1, 62, party);
step(20.3, party);
await flush();
step(20.4, party);
assert.equal(loops("hall").length, 2);
assert(!loops("murmur").length);
const full = { guests: 297 };
move(54, 1, 64, full);
step(20.5, full);
assert.equal(loops("hall").length, 3);
assert.equal(loops("murmur").length, 1);
const count = played.length,
  prior = ramps;
for (let i = 1; i <= 120; i++) step(20.5 + i / 120, full, 1 / 120);
assert(ramps - prior <= 20 * 4 * 3);
assert.equal(played.slice(count).filter((n) => n.loop).length, 0);

// The East Room voices follow the conversation, then darken through the wall.
move(63, 2, -102);
step(23.94);
const east = loops("hall")[0],
  level = east.level.value;
step(24.4);
assert(Math.abs(level - east.level.value) > 0.06);
const pan = east.pan.value;
camera.rotation.y = Math.PI;
camera.updateMatrixWorld();
step(24.4);
assert(Math.abs(pan + east.pan.value) < 0.001 && Math.abs(pan) > 0.15);
const clear = east.filter.value,
  loud = east.level.value;
move(63, 2, -98);
step(24.4);
assert(east.filter.value < clear * 0.3 && east.level.value < loud * 0.4);
for (const z of [-95, -91, -86, -81]) {
  const last = east.level.value;
  move(63, 2, z);
  step(24.4);
  assert(east.level.value < last);
}

fx.stop();
step(100, { underground: true }, 0.2);
assert(!live.size);
const total = shots().length;
move(49, 2, -91);
step(100);
assert.equal(shots().length, total);
move(0, 0, 0);
step(100.2, {}, 0.2);
step(100.4, {}, 0.2);
assert(!live.size);
step(114, {}, 14);
const old = requests.length;
move(47, 2, -90);
step(115);
await flush();
assert(requests.length > old);

// Active pursuit photographers use their own existing flash event.
move(0, 0, 0);
const chase = pursuit(new T.Scene(), identity, {}, camera, fx.snapshot);
const chaseState = { scrutiny: 1 };
const before = shots().length;
for (let i = 0; i < 600; i++) {
  step(116 + i / 60, chaseState, 1 / 60);
  chase.update(1 / 60, 116 + i / 60, p, chaseState);
}
assert(shots().length > before);
step(127, { mute: 1 });
const saved = played.length;
fx.snapshot(p, p, camera, 1);
assert.equal(saved, played.length);
console.log(
  "Reception timing at 24 and 60 Hz, room acoustics, stereo, pursuit, gating, pause, caching and loop budgets passed.",
);
