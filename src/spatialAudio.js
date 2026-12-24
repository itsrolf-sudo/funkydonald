import { MathUtils } from "three";
const smooth = MathUtils.smoothstep;

// Request only the recordings in earshot. Keep a short grace period for
// crossing a doorway and let the decoded PCM go after leaving the area.
export function clip(name, period = 0) {
  let pending = false,
    retry = 0,
    last = 0;
  return {
    period,
    buffer: null,
    need(ctx) {
      last = ctx.currentTime;
      if (this.buffer || pending || last < retry) return;
      pending = true;
      fetch("assets/" + name)
        .then((r) => {
          if (!r.ok) throw new Error(name);
          return r.arrayBuffer();
        })
        .then((bytes) => ctx.decodeAudioData(bytes))
        .then((buffer) => {
          this.buffer = buffer;
        })
        .catch(() => {
          retry = ctx.currentTime + 30;
        })
        .finally(() => {
          pending = false;
        });
    },
    release(now) {
      if (this.buffer && now - last > 12) this.buffer = null;
    },
  };
}

// Test the source-to-ear segment against the same openings used by the
// renderer. Feather the edges of each doorway over a shoulder width.
export function barrier(
  walls,
  from,
  to,
  sourceHeight = 1.55,
  earHeight = 1.25,
) {
  let coverage = 0;
  for (const wall of walls) {
    const a = wall.x ? from.x : from.z;
    const b = wall.x ? to.x : to.z;
    if ((a - wall.plane) * (b - wall.plane) >= 0) continue;
    const u = (wall.plane - a) / (b - a);
    const cross = wall.x
      ? from.z + u * (to.z - from.z)
      : from.x + u * (to.x - from.x);
    const y =
      from.y + sourceHeight + u * (to.y + earHeight - from.y - sourceHeight);
    if (y > wall.top || y < wall.y) continue;
    coverage = Math.max(
      coverage,
      smooth(Math.min(cross - wall.left, wall.right - cross), -0.55, 0.55),
    );
    if (coverage === 1) break;
  }
  return coverage;
}
export function bearing(a, p, right, d) {
  return (
    (0.86 * ((a.x - p.x) * right[0] + (a.z - p.z) * right[2])) /
    Math.max(1.45, d)
  );
}
export function voice(ctx, buffer, level, pan, frequency, rate) {
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter();
  const volume = ctx.createGain(),
    stereo = ctx.createStereoPanner();
  src.buffer = buffer;
  src.playbackRate.value = rate;
  filter.type = "lowpass";
  filter.Q.value = -3;
  filter.frequency.setValueAtTime(frequency, ctx.currentTime);
  stereo.pan.setValueAtTime(pan, ctx.currentTime);
  volume.gain.setValueAtTime(level, ctx.currentTime);
  src.connect(filter).connect(volume).connect(stereo).connect(ctx.destination);
  function dispose() {
    src.disconnect();
    filter.disconnect();
    volume.disconnect();
    stereo.disconnect();
  }
  src.onended = dispose;
  return {
    src,
    dispose,
    aim(level, pan, frequency, end) {
      volume.gain.linearRampToValueAtTime(level, end);
      stereo.pan.linearRampToValueAtTime(pan, end);
      filter.frequency.linearRampToValueAtTime(frequency, end);
    },
    fade() {
      const now = ctx.currentTime;
      volume.gain.linearRampToValueAtTime(0, now + 0.092);
      src.stop(now + 0.1);
    },
  };
}

// The quarter-second handles exclude codec padding from the loop.
export function startLoop(ctx, recording, offset, pan, frequency, rate) {
  const loop = voice(ctx, recording.buffer, 0, pan, frequency, rate);
  const src = loop.src;
  src.loop = true;
  // Some MP3 decoders preserve the encoder delay. Account for it on the
  // 32 kHz fleet tracks so the first blade pass lands at the same instant.
  const untrimmed = recording.buffer.duration > recording.period + 0.55;
  const delay = untrimmed ? (recording.encoderDelay ?? 0) : 0;
  src.loopStart = 0.25 + delay;
  src.loopEnd = src.loopStart + recording.period;
  src.start(ctx.currentTime, src.loopStart + (offset % recording.period));
  return loop;
}
