import { clip, barrier, bearing, voice, startLoop } from "./spatialAudio.js";
import { MathUtils } from "three";
import { audioContext } from "./footsteps.js";
import { actorClock } from "./protestCues.js";
import {
  conversationPhase,
  guestTalk,
  photoNumber,
  photoPhase,
  pressTalk,
} from "./receptionCues.js";

const smooth = MathUtils.smoothstep;
const interval = 0.05;

function attenuation(d, range) {
  return (1 - smooth(d, range * 0.54, range)) / Math.sqrt(1 + (d * d) / 20);
}
function cutoff(d, wall) {
  return (1800 + 12600 / (1 + (d * d) / 80)) * (1 - wall * 0.86);
}

// A single positional loop for each conversational group. Shift the sound
// towards the person currently speaking, even when their mesh is culled.
function group(site, members, recording, headroom, offset, rate) {
  const press = members[0].role === "press";
  const range = press ? 18 : 23;
  let loop = null;
  function stop() {
    loop?.fade();
    loop = null;
  }
  function update(ctx, t, p, right) {
    let power = 0,
      pan = 0,
      tone = 0;
    for (const a of members) {
      if (!a.active) continue;
      const d = a.pos.distanceTo(p);
      if (d > range + 4) continue;
      recording.need(ctx);
      if (d >= range || !recording.buffer) continue;
      const wall = barrier(site.walls, a.pos, p);
      const talk = press
        ? pressTalk(photoPhase(actorClock(a.seed, t)))
        : guestTalk(conversationPhase(a, t));
      const weight =
        (attenuation(d, range) * (1 - 0.85 * wall) * (0.24 + talk * 0.76)) ** 2;
      pan += weight * bearing(a.pos, p, right, d);
      tone += weight * cutoff(d, wall);
      power += weight;
    }
    if (!power) return stop();
    pan /= power;
    tone /= power;
    if (!loop) {
      loop = startLoop(ctx, recording, offset + t * rate, pan, tone, rate);
    }
    loop.aim(
      headroom * Math.sqrt(power / (1 + power)),
      pan,
      tone,
      ctx.currentTime + interval,
    );
  }
  return { update, stop, press };
}

export function receptionAudio(city, home, getContext = audioContext) {
  const press = clip("murmur.mp3", 14),
    hall = clip("hall.mp3", 18);
  // Four different camera bodies, each with a dry and a reflective tail.
  const shutters = clip("shutters.wav");
  const shots = new Set();
  const sites = [city, home].map((site, i) => {
    const guests = site.people.filter(
      (a) => a.role === "gown" || a.role === "suit",
    );
    const cameras = site.people.filter((a) => a.role === "press");
    const groups =
      i === 0
        ? [
            group(
              site,
              cameras.filter((a) => !a.inside),
              press,
              0.39,
              0,
              1,
            ),
            group(
              site,
              cameras.filter((a) => a.inside),
              press,
              0.34,
              6.13,
              0.963,
            ),
            group(site, guests, hall, 0.6, 5.72, 0.976),
          ]
        : [
            group(site, cameras, press, 0.42, 3.55, 1.018),
            group(
              site,
              guests.filter((a) => a.pair < 5),
              hall,
              0.5,
              0,
              1,
            ),
            group(
              site,
              guests.filter((a) => a.pair >= 5 && a.pair < 10),
              hall,
              0.5,
              7.28,
              0.965,
            ),
            group(
              site,
              guests.filter((a) => a.pair >= 10),
              hall,
              0.43,
              13.49,
              1.026,
            ),
          ];
    return { groups, cameras, walls: site.walls };
  });
  let current = null,
    next = -1,
    enabled = false,
    take = 0;

  function silenceShots() {
    for (const shot of shots) shot.fade();
    shots.clear();
  }
  function leave() {
    if (current) {
      for (const g of current.groups) g.stop();
      for (const a of current.cameras) a.lastPhoto = undefined;
      current = null;
    }
    if (shots.size) silenceShots();
    next = -1;
  }
  function stop() {
    enabled = false;
    leave();
  }
  function snapshot(pos, p, camera, seed, inside = false) {
    const ctx = getContext();
    if (
      !enabled ||
      ctx?.state !== "running" ||
      !shutters.buffer ||
      shots.size >= 5
    )
      return;
    const d = pos.distanceTo(p);
    if (d >= 25) return;
    const wall = current ? barrier(current.walls, pos, p) : 0;
    const pan = bearing(pos, p, camera.matrixWorld.elements, d);
    const gain = 0.71 * attenuation(d, 25) * (1 - 0.88 * wall);
    const index = (take++ % 4) + (inside ? 4 : 0);
    const shot = voice(
      ctx,
      shutters.buffer,
      gain,
      pan,
      cutoff(d, wall),
      1 + 0.04 * Math.sin(seed * 3.1 + take * 0.61),
    );
    shots.add(shot);
    shot.src.onended = () => {
      shots.delete(shot);
      shot.dispose();
    };
    shot.src.start(ctx.currentTime, index * 0.375, 0.375);
  }
  function update(t, p, camera, state) {
    const ctx = getContext();
    if (
      !ctx ||
      ctx.state !== "running" ||
      state.news ||
      state.ending ||
      state.underground
    )
      return stop();
    const now = ctx.currentTime;
    const site =
      (p.x - 56) ** 2 + (p.z + 100) ** 2 < 50 ** 2
        ? sites[0]
        : (p.x - 54) ** 2 + (p.z - 68) ** 2 < 50 ** 2
          ? sites[1]
          : null;
    if (site !== current) {
      leave();
      current = site;
    }
    const allow = !(state.mute > 0);
    if (enabled !== allow) {
      if (!allow) silenceShots();
      next = -1;
      enabled = allow;
    }
    const mix = now >= next;
    if (mix) {
      next = now + interval;
      press.release(now);
      hall.release(now);
      shutters.release(now);
      if (enabled && state.scrutiny > 0) shutters.need(ctx);
    }
    if (!site) return;
    if (mix) {
      const right = camera.matrixWorld.elements;
      for (const g of site.groups) {
        if (g.press && !enabled) g.stop();
        else g.update(ctx, t, p, right);
      }
    }
    // Detect a crossing at render cadence, not the slower ambience tick.
    // Clear the baseline on entry and after a pause instead of replaying shots.
    for (const a of site.cameras) {
      if (!enabled || !a.active || a.pos.distanceToSquared(p) > 30 ** 2) {
        a.lastPhoto = undefined;
        continue;
      }
      if (mix) shutters.need(ctx);
      const number = photoNumber(actorClock(a.seed, t));
      if (a.lastPhoto !== undefined && number === a.lastPhoto + 1)
        snapshot(a.pos, p, camera, a.seed, a.inside);
      a.lastPhoto = number;
    }
  }
  return { update, snapshot, stop };
}
