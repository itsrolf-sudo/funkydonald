import { MathUtils } from "three";
import { audioContext } from "./footsteps.js";
import {
  line,
  seeds,
  originX,
  originZ,
  callCue,
  protestPresent,
} from "./protestCues.js";

const smooth = MathUtils.smoothstep;
const path = "assets/park-crowd.mp3";
const padding = 0.25,
  period = 16.5;
// One stereo ambience recording. Send its two channels to the two halves
// of the crowd. Turning the camera changes the bearing of each half.
function start(ctx, buffer, t) {
  const source = ctx.createBufferSource();
  const split = ctx.createChannelSplitter(2);
  const tone = ctx.createBiquadFilter();
  source.buffer = buffer;
  source.loop = true;
  // Matching handles either side of the loop keep MP3 end padding out.
  source.loopStart = padding;
  source.loopEnd = padding + period;
  source.connect(split);
  tone.type = "lowpass";
  tone.Q.value = -3;
  tone.connect(ctx.destination);
  const sides = [0, 1].map((i) => {
    const volume = ctx.createGain(),
      pan = ctx.createStereoPanner();
    volume.gain.setValueAtTime(0, ctx.currentTime);
    split.connect(volume, i, 0);
    volume.connect(pan).connect(tone);
    return { volume, pan };
  });
  source.onended = () => {
    source.disconnect();
    split.disconnect();
    for (const s of sides) {
      s.volume.disconnect();
      s.pan.disconnect();
    }
    tone.disconnect();
  };
  source.start(ctx.currentTime, padding + (t % period));
  return { source, sides, tone };
}

// The front entrance carries much more sound than the solid facade.
function obstruction(p) {
  // Project the player-to-crowd path onto the facade so the sound
  // stays muffled behind the building and opens up around its corners.
  const depth = -99 - p.z;
  const u = Math.max(0, depth) / Math.max(1, originZ - p.z);
  const wallX = p.x + (originX - p.x) * u;
  const inside = Math.min(wallX - 40, 72 - wallX, depth);
  const entrance =
    (1 - smooth(Math.abs(p.x - 56), 1.1, 2.2)) * (1 - smooth(depth, 0.5, 6));
  return smooth(inside, -0.8, 1.8) * (1 - 0.84 * entrance);
}

export function protestAudio(getContext = audioContext) {
  const people = line.map(([x, z], variant) => ({
    x: x + originX,
    z: z + originZ,
    seed: seeds[variant],
    variant,
  }));
  let recording,
    pending = false,
    retry = 0,
    mix = null,
    next = -1,
    release = Infinity;
  function stop() {
    if (!mix) return;
    const now = mix.source.context.currentTime;
    for (const { volume } of mix.sides)
      volume.gain.linearRampToValueAtTime(0, now + 0.11);
    mix.source.stop(now + 0.13);
    mix = null;
    next = -1;
  }
  function update(t, p, camera, state) {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const d2 = (p.x - originX) ** 2 + (p.z - originZ) ** 2;
    const audible = protestPresent(state) && !state.news && !state.ending;
    if (!audible || ctx.state !== "running" || d2 > 49 ** 2) {
      stop();
      if (recording) {
        if (now >= release) recording = undefined;
        else if (release === Infinity) release = now + 12;
      }
      return;
    }
    release = Infinity;
    if (now < next) return;
    next = now + 0.04;
    if (!recording) {
      if (!pending && now >= retry) {
        pending = true;
        fetch(path)
          .then((r) => {
            if (!r.ok) throw new Error("Crowd audio unavailable");
            return r.arrayBuffer();
          })
          .then((bytes) => ctx.decodeAudioData(bytes))
          .then((buffer) => {
            recording = buffer;
          })
          .catch(() => {
            retry = ctx.currentTime + 30;
          })
          .finally(() => {
            pending = false;
          });
      }
      return;
    }
    if (d2 > 46 ** 2) {
      stop();
      return;
    }
    const fresh = !mix;
    if (!mix) mix = start(ctx, recording, t);
    const right = camera.matrixWorld.elements;
    const indoors = obstruction(p);
    let nearest = Infinity;
    for (const person of people) {
      callCue(person, t);
      const x = person.x - p.x,
        z = person.z - p.z,
        y = 2.3 - p.y;
      const d = Math.sqrt(x * x + y * y + z * z);
      nearest = Math.min(nearest, d);
      person.weight = (1 - smooth(d, 21, 42)) / Math.sqrt(1 + (d * d) / 36);
      person.bearing = (x * right[0] + z * right[2]) / Math.max(2, d);
    }
    for (let i = 0; i < 2; i++) {
      let sum = 0,
        activity = 0,
        bearing = 0,
        peak = 0;
      for (let j = 2 * i; j < 2 * i + 3; j++) {
        const a = people[j];
        const weight = a.weight * (j === 2 ? 0.5 : 1);
        // Swell with the same vowel and emphasis cues as the jaw.
        const effort = 0.62 * a.voice + 0.38 * Math.min(1, a.accent);
        activity += effort * weight;
        peak = Math.max(peak, effort * a.weight);
        bearing += a.bearing * weight;
        sum += weight;
      }
      const target =
        ((0.37 * sum) / 2.5 + (0.31 * activity) / 2.5 + 0.29 * peak) *
        (1 - 0.815 * indoors);
      const pan = (0.87 * bearing) / Math.max(0.03, sum);
      const side = mix.sides[i];
      if (fresh) side.pan.pan.setValueAtTime(pan, now);
      side.pan.pan.linearRampToValueAtTime(pan, now + 0.04);
      side.volume.gain.linearRampToValueAtTime(target, now + 0.04);
    }
    const cutoff =
      (1450 + 13700 / (1 + (nearest / 13) ** 2)) * (1 - 0.82 * indoors);
    if (fresh) mix.tone.frequency.setValueAtTime(cutoff, now);
    mix.tone.frequency.linearRampToValueAtTime(cutoff, now + 0.04);
  }
  return { update, stop };
}
