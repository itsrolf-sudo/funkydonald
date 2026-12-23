// Run from the repository root with node tools/check-protest-audio.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Matrix4 } from "three";
import { protestAudio } from "../src/protestAudio.js";
import { callCue, seeds, originX, originZ } from "../src/protestCues.js";
import { pose, stride } from "../src/crowdMotion.js";

// Sample the actual animated joints' call envelopes at multiple levels of detail.
const data = new Float32Array(stride * 4);
for (const [variant, seed] of seeds.entries()) {
  const actor = {
    variant,
    seed,
    matrix: new Matrix4(),
    role: "protest",
    gaze: 0,
    pair: 0,
  };
  const sound = { variant, seed };
  for (let i = 0; i < 460; i++) {
    const t = i * 0.071;
    pose(data, 0, actor, t, i % 3);
    callCue(sound, t);
    assert.equal(sound.voice, actor.voice);
    assert.equal(sound.accent, actor.accent);
  }
}

let requests = 0,
  decodes = 0,
  ramps = 0,
  disposed = 0;
const nodes = [],
  gains = [],
  pans = [],
  filters = [];
function param() {
  return {
    setValueAtTime(v) {
      this.value = v;
    },
    linearRampToValueAtTime(v, t) {
      assert(Number.isFinite(v) && t > ctx.currentTime);
      ramps++;
      this.value = v;
    },
  };
}
function node(properties = {}) {
  return {
    context: ctx,
    connect(n) {
      return n;
    },
    disconnect() {
      disposed++;
    },
    ...properties,
  };
}
const ctx = {
  state: "suspended",
  currentTime: 0,
  createBufferSource() {
    const a = node({
      start(t, offset) {
        this.offset = offset;
      },
      stop(t) {
        this.end = t;
      },
    });
    nodes.push(a);
    return a;
  },
  createChannelSplitter(n) {
    assert.equal(n, 2);
    return node();
  },
  createGain() {
    const gain = param();
    gains.push(gain);
    return node({ gain });
  },
  createStereoPanner() {
    const pan = param();
    pans.push(pan);
    return node({ pan });
  },
  createBiquadFilter() {
    const frequency = param();
    filters.push(frequency);
    return node({ frequency, Q: {} });
  },
  async decodeAudioData() {
    decodes++;
    return {};
  },
};
globalThis.fetch = async (path) => {
  assert.equal(path, "assets/park-crowd.mp3");
  const bytes = readFileSync("dist/" + path);
  assert(bytes.length > 200000 && bytes.length < 300000);
  requests++;
  return { ok: true, arrayBuffer: async () => bytes.buffer };
};
const crowd = protestAudio(() => ctx);
const hear = { chapter: 1 },
  cam = { matrixWorld: new Matrix4() };
const flush = () => new Promise((resolve) => setImmediate(resolve));
function sample(t, x = 0, z = 0, state = hear, elapsed = 0.05) {
  ctx.currentTime += elapsed;
  crowd.update(t, { x: x + originX, y: 2, z: z + originZ }, cam, state);
  return {
    left: gains.at(-2)?.value,
    right: gains.at(-1)?.value,
    cutoff: filters.at(-1)?.value,
  };
}
sample(0);
ctx.state = "running";
for (const gate of [
  { chapter: 2 },
  { ...hear, news: 5 },
  { ...hear, ending: 2 },
  { ...hear, underground: true },
])
  sample(0, 0, 0, gate);
sample(0, 55);
assert.equal(requests, 0);
sample(0, 48);
sample(0, 10);
await flush();
assert.equal(requests, 1);
assert.equal(decodes, 1);
assert.equal(nodes.length, 0);
const rest = sample(0, 0, -2);
assert.equal(nodes.length, 1);
assert.equal(nodes[0].loop, true);
assert.equal(nodes[0].loopEnd - nodes[0].loopStart, 16.5);
assert.equal(nodes[0].offset, nodes[0].loopStart);
assert(pans[0].value < 0 && pans[1].value > 0);
cam.matrixWorld.makeRotationY(Math.PI);
const call = sample(1, 0, -2);
assert(pans[0].value > 0 && pans[1].value < 0);
assert(call.left > rest.left * 1.25 && call.right === rest.right);
const reply = sample(7, 0, -2);
assert(reply.left > rest.left && reply.right > rest.right);
const nearLeft = sample(0, -5);
const nearRight = sample(0, 5);
assert(nearLeft.left > nearLeft.right && nearRight.right > nearRight.left);
for (const direction of [-1, 1]) {
  let prev = rest;
  for (const z of [6, 12, 22, 30, 38, 44]) {
    const distant = sample(0, 0, direction * z);
    assert(distant.left < prev.left && distant.right < prev.right);
    assert(distant.cutoff < prev.cutoff || distant.left === 0);
    prev = distant;
  }
  assert.equal(prev.left + prev.right, 0);
}
const door = sample(0, 56 - originX, -101 - originZ);
const wall = sample(0, 65 - originX, -101 - originZ);
assert(door.cutoff > 2 * wall.cutoff && door.left > 2 * wall.left);
const before = ramps;
for (let i = 0; i < 120; i++) sample(i / 120, 0, 0, hear, 1 / 120);
assert(ramps - before <= 125);
assert.equal(nodes.length, 1);
sample(2, 0, 0, { chapter: 1, news: 4 });
assert.equal(gains.at(-1).value, 0);
assert(nodes[0].end > ctx.currentTime);
nodes[0].onended();
assert.equal(disposed, 7);
sample(21);
assert.equal(nodes[1].offset, 4.75);
crowd.stop();
crowd.stop();
sample(22);
assert.equal(nodes.length, 3);
assert.equal(requests, 1);
sample(25, 150);
assert(nodes.at(-1).end > ctx.currentTime);
sample(39, 150, 0, hear, 14);
sample(40);
await flush();
assert.equal(decodes, 2);
console.log(
  "Protest audio cues, stereo placement, falloff, doorway filtering, update budget, pause and distance cleanup passed.",
);
