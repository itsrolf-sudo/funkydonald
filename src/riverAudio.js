import { Vector3 } from "three";
import { axis, impact, FX, end, waterY } from "./riverbed.js";
import { audioContext } from "./footsteps.js";

// Share the game's gesture-unlocked audio context. Keep distant loops disconnected.
function loop(name, volume, range) {
  let buffer,
    loading = false,
    voice,
    timeout = 0;
  const offset = new Vector3(),
    right = new Vector3();
  return (ctx, listener, camera, source) => {
    offset.subVectors(source, listener);
    const d = offset.length(),
      now = ctx.currentTime;
    if (d > range + 8) {
      if (voice) {
        voice.gain.gain.setTargetAtTime(0, now, 0.08);
        voice.src.stop(now + 0.5);
        voice = null;
      }
      return;
    }
    if (!buffer) {
      if (!loading && now >= timeout) {
        loading = true;
        fetch("assets/" + name + ".mp3")
          .then((r) => r.arrayBuffer())
          .then((data) => ctx.decodeAudioData(data))
          .then((b) => {
            buffer = b;
          })
          .catch(() => {
            timeout = ctx.currentTime + 25;
          })
          .finally(() => {
            loading = false;
          });
      }
      return;
    }
    if (!voice) {
      const src = ctx.createBufferSource(),
        pan = ctx.createStereoPanner(),
        gain = ctx.createGain(),
        tone = ctx.createBiquadFilter();
      src.buffer = buffer;
      src.loop = true;
      gain.gain.value = 0;
      tone.type = "lowpass";
      tone.Q.value = 0.4;
      src.connect(tone).connect(gain).connect(pan).connect(ctx.destination);
      src.start(0, now % buffer.duration);
      src.onended = () => {
        src.disconnect();
        tone.disconnect();
        gain.disconnect();
        pan.disconnect();
      };
      voice = { src, pan, gain, tone };
    }
    const proximity = Math.max(0, 1 - d / range);
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    voice.gain.gain.setTargetAtTime(volume * proximity ** 2, now, 0.13);
    voice.pan.pan.setTargetAtTime(
      (0.82 * offset.dot(right)) / Math.max(6, d),
      now,
      0.095,
    );
    voice.tone.frequency.setTargetAtTime(1200 + 10800 * proximity, now, 0.16);
  };
}
export function riverAudio() {
  const falls = loop("cascade", 0.61, 83),
    stream = loop("brook", 0.38, 23);
  const feet = new Vector3(FX, waterY(impact) + 2, impact),
    source = new Vector3();
  const line = [];
  for (let z = impact; z <= end; z += 2)
    line.push(new Vector3(axis(z), waterY(z), z));
  let next = -1;
  return (p, camera) => {
    const ctx = audioContext();
    if (!ctx || ctx.state !== "running" || ctx.currentTime < next) return;
    next = ctx.currentTime + 0.065;
    falls(ctx, p, camera, feet);
    let sum = 0;
    source.set(0, 0, 0);
    for (const point of line) {
      const w = 1 / (4 + point.distanceToSquared(p)) ** 2;
      source.addScaledVector(point, w);
      sum += w;
    }
    stream(ctx, p, camera, source.multiplyScalar(1 / sum));
  };
}
