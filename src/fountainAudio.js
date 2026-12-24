import { MathUtils, Vector3 } from "three";
import { audioContext } from "./footsteps.js";
import { flowing, jets, motion } from "./fountainCues.js";
import { barrier, bearing, clip, startLoop, voice } from "./spatialAudio.js";

const interval = 0.04;
const { smoothstep } = MathUtils;
const fade = (d, end) => 1 - smoothstep(d, end * 0.48, end);

function basin({ center, r, tiers, dc }, walls, flow, spray, drops) {
  const reaches = 11 + 5 * r,
    close = 4 + 2.4 * r;
  const speed = 1.08 - 0.04 * tiers + 0.018 * Math.sin(center.x);
  const offset = center.x * 0.73;
  const streams = jets.map((jet) => ({
    pos: new Vector3(center.x + jet.x * r, center.y, center.z + jet.z * r),
    angle: jet.angle,
    beads: jet.beads.map(({ phase }) => ({
      rate: motion.rate + phase * motion.variation,
      offset: phase * motion.stagger + center.x * motion.position,
    })),
  }));
  let cascade,
    mist,
    accent,
    previous = -1,
    ready = 0,
    take = 0;

  function stopNear() {
    mist?.fade();
    accent?.fade();
    mist = accent = null;
    previous = -1;
    ready = 0;
  }
  function stop() {
    cascade?.fade();
    cascade = null;
    stopNear();
  }

  function update(ctx, t, ear, right, bank) {
    if (!flowing(dc, bank)) return stop();
    const d2 = center.distanceToSquared(ear);
    if (d2 > (reaches + 5) ** 2) return stop();
    flow.need(ctx);
    if (d2 >= reaches ** 2) return stop();
    const d = Math.sqrt(d2);
    const wall = barrier(walls, center, ear, 0, 0);
    const now = ctx.currentTime,
      end = now + interval;
    const level =
      (1 - 0.84 * wall) / Math.sqrt(1 + (Math.max(0, d - r) / 4.4) ** 2);
    const tone = (1550 + 12100 / (1 + (d / 10) ** 2)) * (1 - 0.87 * wall);
    if (flow.buffer) {
      const pan = bearing(center, ear, right, d);
      cascade ??= startLoop(ctx, flow, offset + t * speed, pan, tone, speed);
      cascade.aim(
        (0.45 + 0.056 * tiers) * fade(d, reaches) * level,
        pan,
        tone,
        end,
      );
    }
    if (d < close + 4) spray.need(ctx);
    if (d < r + 6) drops.need(ctx);
    if (d >= close || !spray.buffer) return stopNear();

    // Sum the eight impact points into one moving stereo source. The jet's
    // pressure at u=1 and the bead landing times use the shader's clock.
    let power = 0,
      weight = 0,
      pan = 0,
      strongest = 0,
      hit;
    const elapsed = t - previous;
    for (const stream of streams) {
      const range2 = stream.pos.distanceToSquared(ear);
      const proximity = 1 / (0.5 + range2);
      const pressure = Math.sin(
        motion.wave - motion.speed * (t + interval / 2) + stream.angle,
      );
      let landing = 0,
        crossed = false;
      if (range2 < 5 ** 2) {
        for (const bead of stream.beads) {
          const since = ((t * bead.rate + bead.offset) % 1) / bead.rate;
          landing += 1 - smoothstep(since, 0, 0.09);
          if (since < elapsed) crossed = true;
        }
      }
      const energy = proximity * (0.9 + 0.16 * pressure + 0.12 * landing);
      power += energy;
      weight += proximity;
      pan += energy * bearing(stream.pos, ear, right, Math.sqrt(range2));
      if (crossed && landing > 1.65 && proximity * landing > strongest) {
        strongest = proximity * landing;
        hit = stream.pos;
      }
    }
    pan /= power;
    const rate = 1.08 - (r - 1.55) * 0.09;
    mist ??= startLoop(ctx, spray, offset * 0.63 + t * rate, pan, tone, rate);
    mist.aim((0.39 * fade(d, close) * level * power) / weight, pan, tone, end);

    // Only a cluster arriving at the waterline warrants a distinct splash.
    // After a pause or teleport never replay impacts that happened out of range.
    if (
      hit &&
      drops.buffer &&
      !accent &&
      now >= ready &&
      previous >= 0 &&
      elapsed < 0.12
    ) {
      const distance = hit.distanceTo(ear);
      const gain =
        (0.14 * level * fade(distance, 5)) /
        Math.sqrt(1 + distance * distance * 0.27);
      const pitch = 0.83 + 0.15 * Math.sin(offset + take * 2.37);
      const sound = voice(
        ctx,
        drops.buffer,
        gain,
        bearing(hit, ear, right, distance),
        tone,
        pitch,
      );
      accent = sound;
      sound.src.onended = () => {
        sound.dispose();
        if (accent === sound) accent = null;
      };
      sound.src.start(now, (take++ % 5) * 0.25, 0.25);
      ready = now + 0.87 + 0.29 * Math.sin(t * 3.1 + offset);
    }
    previous = t;
  }
  return { update, stop };
}

export function fountainAudio(city, home, getContext = audioContext) {
  const flow = clip("fountain-flow.mp3", 12.5),
    spray = clip("fountain-spray.mp3", 10),
    drops = clip("fountain-drops.wav");
  const sources = [city, home].flatMap((site) =>
    site.fountains.map((item) =>
      basin(item, site.arrivals.walls, flow, spray, drops),
    ),
  );
  const ear = new Vector3();
  let next = -1;
  function stop() {
    if (next === -1) return;
    for (const source of sources) source.stop();
    next = -1;
  }
  function update(t, p, camera, state) {
    const ctx = getContext();
    if (ctx?.state !== "running") return stop();
    const now = ctx.currentTime;
    if (state.news || state.ending || state.underground) stop();
    else {
      if (now < next) return;
      next = now + interval;
      ear.copy(p).y += 1.25;
      for (const source of sources)
        source.update(ctx, t, ear, camera.matrixWorld.elements, state.bank);
    }
    flow.release(now);
    spray.release(now);
    drops.release(now);
  }
  return { update, stop };
}
