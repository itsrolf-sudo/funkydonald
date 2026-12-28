// Minimal controllable Web Audio graph for the spatial audio tests.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

export const requests = [],
  played = [],
  live = new Set();
globalThis.fetch = async (path) => {
  requests.push(path);
  const bytes = readFileSync("dist/" + path);
  if (path.endsWith(".wav")) {
    assert.equal(bytes.readUInt16LE(22), 1);
    assert.equal(bytes.readUInt32LE(24), 32000);
    const seconds = path.endsWith("civic-fx.wav")
      ? 5.3
      : path.endsWith("fountain-drops.wav")
        ? 1.25
        : 3;
    assert.equal(bytes.readUInt32LE(40), 32000 * 2 * seconds);
  }
  return { ok: true, arrayBuffer: async () => path };
};
export let ramps = 0;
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
export const ctx = {
  currentTime: 0,
  state: "suspended",
  decodeAudioData: async (path) => path,
  createBufferSource: () => ({
    ...node,
    playbackRate: param(),
    start(time, offset, duration) {
      assert(time === ctx.currentTime);
      if (this.loop) assert(offset >= this.loopStart && offset < this.loopEnd);
      else if (this.buffer.endsWith("exchange-orders.mp3")) {
        assert(duration > 0 && offset >= 0 && offset + duration <= 24.758);
      } else if (this.buffer.endsWith("civic-fx.wav")) {
        const radio = offset < 3.375;
        assert.equal(duration, radio ? 1.125 : 0.175);
        assert(offset >= 0 && offset + duration <= 5.3 + 1e-7);
        const slot = (offset - (radio ? 0 : 3.375)) / duration;
        assert(Math.abs(Math.round(slot) - slot) < 1e-6);
      } else {
        const drop = this.buffer.includes("fountain-drops.wav");
        assert.equal(duration, drop ? 0.25 : 0.375);
        assert(offset >= 0 && offset + duration <= (drop ? 1.25 : 3));
      }
      this.offset = offset;
      this.end = time + (duration ?? Infinity) / this.playbackRate.value;
      this.t = ctx.simulationTime;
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

export function advance(t, dt) {
  ctx.currentTime += dt;
  ctx.simulationTime = t;
  for (const voice of live)
    if (voice.end <= ctx.currentTime) {
      voice.onended();
      assert(!voice.output);
      live.delete(voice);
    }
}
export const flush = () => new Promise((resolve) => setImmediate(resolve));
export const loops = (name) =>
  [...live].filter(
    (n) => n.loop && n.buffer.includes(name) && n.level.value > 0,
  );
