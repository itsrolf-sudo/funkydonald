import { MathUtils } from "three";
import { audioContext } from "./footsteps.js";
import { mainAngle, mainBlades } from "./rotorcraft.js";
import { barrier, bearing, clip, startLoop } from "./spatialAudio.js";

const { smoothstep, clamp } = MathUtils;
const interval = 0.04;
const turn = 2 * Math.PI;

// Each rotor recording spans whole revolutions. The slower aircraft has
// 30 individual sweeps and the fast one has 120, including the loop seam.
function bladeTrack(name, source, passes) {
  const track = clip(name, (passes * turn) / (mainBlades * source.rotorSpeed));
  track.encoderDelay = 1105 / 32000;
  return track;
}

function obstruction(walls, q, p, resort) {
  const wall = barrier(walls, q, p, 0);
  if (!resort || q.y < 6) return wall;
  // A ray down from a flyover can cross the roof without touching a wall.
  const u = (6 - p.y - 1.25) / (q.y - p.y - 1.25);
  if (!(u > 0 && u < 1)) return wall;
  const x = p.x + u * (q.x - p.x),
    z = p.z + u * (q.z - p.z);
  const roof = Math.min(21 - Math.abs(x - 54), 12 - Math.abs(z - 64));
  return Math.max(wall, smoothstep(roof, -0.7, 0.7));
}

function vehicleSound(source, walls, engine, rotor) {
  const { id, position, rotorSpeed } = source;
  const resort = id >= 3;
  const flying = rotor && resort;
  const radius = flying ? 86 : rotor ? 48 : 26;
  const falloff = flying ? 15 : rotor ? 7 : 4.4;
  // Distinct offsets and idle speeds avoid comb filtering between parked cars.
  const idleRate = 0.977 + 0.012 * id;
  let motor,
    blades,
    prevDistance = 0,
    lastTime = -1,
    lastMix = 0,
    rotorTime = 0,
    rotorRate = 1;
  function stop() {
    motor?.fade();
    blades?.fade();
    motor = blades = null;
    lastTime = -1;
  }

  function update(ctx, t, p, right) {
    const dx = position.x - p.x,
      dy = position.y - p.y - 1.25,
      dz = position.z - p.z;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > (radius + 9) ** 2) return stop();
    engine.need(ctx);
    rotor?.need(ctx);
    if (d2 >= radius * radius) return stop();
    const now = ctx.currentTime,
      d = Math.sqrt(d2);
    const dt = t - lastTime;
    // Do not interpret warps, unlocking the helipad or resuming as velocity.
    const speed =
      lastTime >= 0 && dt > 0 && dt < 0.25 ? (prevDistance - d) / dt : 0;
    const approach = Math.abs(speed) < 42 ? speed : 0;
    const load = source.load;
    const wall = obstruction(walls, position, p, resort);
    const pan = bearing(position, p, right, d);
    const gain =
      ((1 - smoothstep(d, radius * 0.55, radius)) * (1 - 0.84 * wall)) /
      Math.sqrt(1 + (d / falloff) ** 2);
    const cutoff =
      (1050 + 12900 / (1 + (d / (rotor ? 24 : 9)) ** 2)) * (1 - 0.88 * wall);
    const end = now + interval;

    if (engine.buffer) {
      // Keep the turbine whine separate so changing thrust and Doppler
      // shift the engine without detuning the blade pass frequency.
      const rate = rotor
        ? ((flying ? 0.91 + 0.12 * load : 0.84) * 343) / (343 - approach)
        : idleRate;
      const level = flying ? 0.24 + 0.21 * load : rotor ? 0.29 : 0.65;
      if (!motor)
        motor = startLoop(ctx, engine, t * rate + id * 2.81, pan, cutoff, rate);
      if (rotor) motor.src.playbackRate.linearRampToValueAtTime(rate, end);
      motor.aim(gain * level, pan, cutoff, end);
    }
    if (rotor?.buffer) {
      const phase = t + mainAngle / rotorSpeed;
      if (!blades) {
        rotorTime = phase;
        rotorRate = 1;
        blades = startLoop(ctx, rotor, phase, pan, cutoff, 1);
      } else {
        // Correct small drift between simulation time and the hardware clock.
        // Run the sweeps on the audio thread, even on a slow display.
        rotorTime += (now - lastMix) * rotorRate;
        const pass = turn / (mainBlades * rotorSpeed);
        const drift = phase - rotorTime;
        const error = drift - Math.round(drift / pass) * pass;
        rotorRate = 1 + clamp(error * 1.5, -0.018, 0.018);
        blades.src.playbackRate.linearRampToValueAtTime(rotorRate, end);
      }
      const level = flying ? 0.45 + 0.59 * load : 0.47;
      blades.aim(gain * level, pan, cutoff * (0.68 + 0.32 * load), end);
    }
    prevDistance = d;
    lastMix = now;
    lastTime = t;
  }
  return { update, stop };
}

export function fleetAudio(city, home, getContext = audioContext) {
  const idle = clip("limousine.mp3", 7.5);
  const turbine = clip("turboshaft.mp3", 7);
  const slow = bladeTrack("rotor-idle.mp3", city.motorcade.sources[2], 30);
  const fast = bladeTrack("rotor-flight.mp3", home.motorcade.sources[2], 120);
  const sounds = [idle, turbine, slow, fast];
  const vehicles = [city, home].flatMap((site) =>
    site.motorcade.sources.map((source) =>
      vehicleSound(
        source,
        site.arrivals.walls,
        source.rotorSpeed ? turbine : idle,
        source.rotorSpeed ? (site === city ? slow : fast) : null,
      ),
    ),
  );
  let next = -1;
  function stop() {
    if (next === -1) return;
    for (const vehicle of vehicles) vehicle.stop();
    next = -1;
  }
  function update(t, p, camera, state) {
    const ctx = getContext();
    if (ctx?.state !== "running") return stop();
    const now = ctx.currentTime;
    if (state.news || state.ending || state.underground) {
      stop();
      for (const sound of sounds) sound.release(now);
      return;
    }
    if (now < next) return;
    next = now + interval;
    for (const vehicle of vehicles)
      vehicle.update(ctx, t, p, camera.matrixWorld.elements);
    for (const sound of sounds) sound.release(now);
  }
  return { update, stop };
}
