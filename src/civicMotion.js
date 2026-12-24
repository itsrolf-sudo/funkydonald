// The civic cast shares the fourteen-joint reception skeleton. Local +Z
// faces the visitor, +X is the hand that operates an earpiece.
import * as T from "three";
import { actorClock, envelope } from "./protestCues.js";

const { sin, cos, max, sqrt } = Math;
const { smoothstep: step } = T.MathUtils;
const tau = Math.PI * 2;
const twist = new T.Matrix4();
const fingerAxis = [
  new T.Vector3(0.012, -0.416, 0.134).normalize(),
  new T.Vector3(-0.012, -0.416, 0.134).normalize(),
];
const wrist = new T.Vector3(),
  pole = new T.Vector3(),
  axis = new T.Vector3(),
  elbow = new T.Vector3(),
  finger = new T.Vector3(),
  shoulder = new T.Vector3(),
  start = new T.Vector3(),
  temp = new T.Vector3();

function rollPalm(fore, j, weight) {
  twist.makeRotationAxis(fingerAxis[j], weight);
  const x = j ? 0.261 : -0.261;
  temp.set(-x, -1.08, 0.015).applyMatrix4(twist);
  twist.setPosition(temp.x + x, temp.y + 1.08, temp.z - 0.015);
  fore.multiply(twist);
}

// A full walking cycle covers 1.24 m. Use a linear support interval so the
// shoe stays planted while its owner advances. The airborne foot reverses
// smoothly with the same speed either side of contact. Roll the shin around
// the heel, then the toe, and fit the trouser leg from the knee up to the hip.
function leg(m, j, phase, amount, weight, bob) {
  let z = 0,
    pitch = 0,
    lift = 0;
  const hipY = 0.846 + bob;
  if (amount > 0) {
    const cycle = phase / tau + (j ? 0.75 : 0.25);
    const u = (cycle - Math.floor(cycle)) * 2;
    if (u <= 1) {
      z = 0.31 - 0.62 * u;
      pitch = -0.375 * max(0, 1 - u / 0.44) + 0.254 * max(0, (u - 0.68) / 0.32);
    } else {
      const t = u - 1;
      z = -0.31 - 0.62 * t + 1.24 * step(t, 0, 1);
      pitch = 0.254 + 0.57 * step(t, 0, 0.32) - 1.199 * step(t, 0.31, 0.9);
      lift = (0.009 + 0.06 * t) * 16 * t * t * (1 - t) * (1 - t) * amount;
    }
    z *= amount;
    pitch *= amount;
  }
  const c = cos(pitch),
    a = sin(pitch);
  const dy = lift + (pitch > 0 ? 0.196 : -0.1) * a;
  const kneeY = 0.45 * c - 0.015 * a + dy;
  const kneeZ = 0.45 * a + 0.015 * c + z;
  const h = hipY - kneeY;
  m[j + 3].makeRotationX(pitch).setPosition(0, dy, z);
  // Map the bind axis (0,.396,-.015) onto the measured upper leg.
  const sy = h / 0.396,
    sz = (0.015 - kneeZ) / 0.396;
  const inv = 1 / sqrt(sy * sy + sz * sz);
  const y = -sz * inv,
    f = sy * inv;
  const lean = weight / 0.396;
  m[j + 1].set(
    1,
    lean,
    0,
    -0.45 * lean,
    0,
    sy,
    y,
    kneeY - 0.45 * sy - 0.015 * y,
    0,
    sz,
    f,
    kneeZ - 0.45 * sz - 0.015 * f,
    0,
    0,
    0,
    1,
  );
}

// Pin each working hand to the actual keybed. The two-link elbow solution
// keeps the sleeve closed while the torso shifts, even on shorter actors.
function keyStroke(m, aim, j, actor, clock, rest, radio, shock, data, first) {
  const s = j ? 1 : -1;
  const a = actor.matrix?.elements;
  const tall = a ? a[5] : 1;
  const wide = a ? sqrt(a[0] * a[0] + a[2] * a[2]) : 1;
  const click =
    0.5 + 0.5 * sin(clock * 18.3 + 2.8 * j + 1.6 * sin(clock * 3.14));
  const up = 0.034 * rest + 0.018 * click;
  shoulder.set(s * 0.218, 1.36, 0).applyMatrix4(m[0]);
  start.set(s * 0.261, 1.08, -0.015).applyMatrix4(m[5 + j]);
  finger.set(s * 0.249, 0.664, 0.119).applyMatrix4(m[11 + j]);
  wrist.set(
    (s * 0.079 + 0.027 * sin(clock * 4 + j)) / wide,
    (1.013 + 0.055 * (0.99 - tall) + up) / tall,
    (0.448 + 0.028 * sin(clock * 2.7 + s)) / wide,
  );
  // Release keys in an arc above the desk. Keep the elbow pole outside
  // the ribcage as the palm travels from the counter to the ear cup.
  if (radio > 0) {
    temp
      .set(0.167 * data[first + 254], 1.46 + 0.148 * data[first + 255], -0.003)
      .applyMatrix4(m[7]);
    wrist.lerp(temp, radio);
    wrist.z += 0.64 * radio * (1 - radio);
    wrist.x += 0.42 * radio * (1 - radio);
  }
  if (shock > 0) {
    temp.set(s * 0.31, 1.355, 0.455).applyMatrix4(m[0]);
    wrist.lerp(temp, shock);
  }
  axis.subVectors(wrist, shoulder);
  const length = axis.length();
  axis.divideScalar(length);
  const mid = (0.080474 - 0.191156 + length * length) / (2 * length);
  pole.set(s * 0.155, -0.285, -0.1 + 0.412 * radio);
  pole.addScaledVector(axis, -pole.dot(axis)).normalize();
  elbow
    .copy(shoulder)
    .addScaledVector(axis, mid)
    .addScaledVector(pole, sqrt(max(0, 0.080474 - mid * mid)));
  aim(5 + j, shoulder, start, shoulder, elbow);
  aim(11 + j, start, finger, elbow, wrist);
  rollPalm(m[11 + j], j, s * (1 - radio - shock) * 1.37);
}

export function civicRig(m, pivot, aim, monitor, write) {
  return function civicPose(data, first, actor, t, lod) {
    const { role, seed } = actor;
    const guard = role === "security";
    const floor = role === "trader" || role === "broker";
    const desk = floor && actor.atDesk;
    const clock = actorClock(seed, t);
    const walk = actor.walk || 0,
      phase = actor.phase || 0;
    const gait = sin(phase) * walk;
    const breath = sin(clock * 1.7) + 0.3 * sin(clock * 2.94);
    const period = (clock + 19) % 11.3;
    // Dialogue uses a pair clock for turn-taking but individual clocks for
    // syllables, blinks and hand rhythms. Neither partner has to be on screen.
    const pair = actor.pair ?? seed;
    const rhythm =
      t * ((floor ? 1.16 : 0.97) + 0.127 * sin(pair * 1.4)) + pair * 3.29;
    const line = (rhythm + (actor.reply ? 5.3 : 0)) % 10.6;
    const debate = guard || desk || actor.mobile ? 0 : 1 - walk;
    const speak =
      debate &&
      max(
        envelope(line, 0.21, 0.49, 2.09, 2.31),
        envelope(line, 2.34, 2.62, 4.04, 4.48),
      );
    const reply =
      debate &&
      envelope(line, 6.06, 6.34, 6.43, 6.71) +
        0.68 * envelope(line, 6.76, 6.93, 7, 7.19) +
        0.84 * envelope(line, 9.12, 9.45, 9.53, 9.98);
    const emphasis =
      debate &&
      envelope(line, 0.38, 0.87, 1.08, 1.83) +
        0.87 * envelope(line, 2.3, 2.74, 2.97, 3.64) +
        0.46 * envelope(line, 3.57, 3.85, 3.92, 4.28);
    // A staggered startle gives way to a sustained, brisker trading rhythm.
    let rush = 0,
      jolt = 0;
    if (
      floor &&
      (actor.crash || actor.alarm || actor.urgency || actor.ring != null)
    ) {
      if (actor.crash && !actor.alarm) actor.ring = t + (seed % 6) * 0.081;
      const dt = Math.min(1, max(0, t - (actor.last ?? t)));
      actor.alarm = actor.crash;
      const elapsed = t - (actor.ring ?? t);
      const target = actor.crash && elapsed > 0 ? 1 : 0;
      rush = actor.urgency = T.MathUtils.damp(
        actor.urgency || 0,
        target,
        4,
        dt,
      );
      jolt = envelope(elapsed, 0, 0.49, 0.64, 1.73);
      if (!actor.crash && elapsed > 1.73 && rush < 0.003) {
        actor.ring = null;
        actor.urgency = 0;
      }
    }
    const check =
      (1 - walk) *
      (guard
        ? envelope(period, 6.89, 7.73, 9.06, 9.87)
        : role === "trader"
          ? max(
              envelope(period, 3.38, 4.24, 5.96, 6.82),
              actor.ring == null
                ? 0
                : envelope(t - actor.ring, 0.08, 0.78, 1.31, 2.14),
            )
          : 0);
    const glance = guard
      ? 0.57 * envelope(period, 0.65, 1.33, 2.79, 3.66) -
        0.69 * envelope(period, 4.16, 4.97, 6.19, 7.14)
      : desk
        ? 0.31 * envelope(period, 6.97, 7.32, 7.97, 8.43) -
          0.32 * envelope(period, 0.76, 1.14, 1.62, 2.14)
        : debate *
          ((actor.reply ? -0.12 : 0.17) +
            0.27 *
              envelope(line, 4.23, 4.72, 4.98, 5.54) *
              (actor.reply ? -1 : 1));
    const gaze = actor.gaze || 0;
    const look =
      gaze +
      glance * (1 - 0.89 * Math.abs(gaze)) +
      0.063 * sin(clock * 1.1) +
      0.061 * sin(clock * 1.76);
    const talk = max(speak, guard || desk ? 0.8 * check : 0, jolt);
    const beat = 0.5 + 0.5 * sin(clock * 5.2 + 0.69 * sin(clock * 2.8));
    const weight =
      (1 - walk) * (0.022 * sin(clock * 0.95) + 0.012 * sin(clock * 1.52)) -
      walk * 0.019 * cos(phase);
    const bob = walk * (-0.009 + 0.009 * cos(phase * 2));
    const roll = weight * 0.55 + 0.012 * breath - 0.017 * gait;
    const torso = pivot(
      0,
      null,
      0,
      0.846,
      0,
      (desk ? 0.135 + 0.023 * rush : 0.012) +
        0.048 * emphasis +
        0.05 * walk -
        0.166 * jolt +
        0.037 * check,
      look * 0.27 - 0.116 * gait + (actor.lead ? 1 : -1) * 0.09 * emphasis,
      roll,
    );
    torso.elements[12] += weight;
    torso.elements[13] += 0.0043 * breath + bob + 0.011 * jolt;
    const watch = desk ? envelope(period, 8.37, 8.92, 10.17, 10.68) : 0;
    pivot(
      7,
      0,
      0,
      1.456,
      0,
      0.027 * sin(clock * 2.91) +
        0.14 * reply +
        0.093 * check +
        0.046 * speak * (2 * beat - 1) -
        0.051 * walk +
        (desk ? 0.157 - 0.54 * watch - 0.27 * jolt : 0),
      0.73 * look,
      -0.68 * roll +
        0.038 * sin(clock * 0.8) +
        (actor.reply ? -0.073 : 0.073) * reply -
        0.109 * check,
    );
    let shift = 0;
    if (lod === 0) {
      const beatTime = (clock + 39) % 4.64;
      const blink =
        0.982 *
        max(
          envelope(beatTime, 0.09, 0.153, 0.189, 0.29),
          sin(clock * 1.37) > 0.5
            ? envelope(beatTime, 0.39, 0.45, 0.47, 0.56)
            : 0,
        );
      const opening =
        talk * (0.52 + 0.29 * sin(18.66 * clock) + 0.18 * sin(27.4 * clock));
      const eyeY = 1.46 + 0.162 * data[first + 255];
      m[8]
        .makeScale(1, 1 - blink, 1)
        .setPosition(0, eyeY * blink, -0.001 * blink)
        .premultiply(m[7]);
      m[9]
        .makeTranslation(0, -0.009 * opening, -0.001 * opening)
        .premultiply(m[7]);
      m[10]
        .makeTranslation(
          0,
          0.004 * (talk + reply) +
            0.004 * jolt -
            0.0026 * blink +
            0.0013 * breath,
          0,
        )
        .premultiply(m[7]);
      const fix = (clock + 21) % 3.58;
      shift =
        0.0035 *
        (0.54 * look +
          envelope(fix, 0.12, 0.19, 0.67, 0.78) -
          envelope(fix, 1.56, 1.63, 2.15, 2.24));
    }
    // Iris and catchlight use the alpha channels of palette rows 58, 60, 61.
    data[first + 235] = data[first + 243] = data[first + 247] = shift;
    const open = role === "member" || role === "broker";
    const gestureWeight =
      debate &&
      0.53 * envelope(line, 0.04, 0.58, 3.96, 4.94) +
        0.51 * emphasis +
        0.11 * speak * beat;
    for (let j = 0; j < 2; j++) {
      leg(m, j, phase, walk, weight, bob);
      const s = j ? 1 : -1;
      const radio = j ? check : 0;
      const shock = j ? (role === "broker" ? jolt * 0.62 : 0) : jolt;
      if (desk) {
        // Start in the neutral pose. One solve supplies the entire arm chain.
        m[5 + j].copy(torso);
        m[11 + j].copy(torso);
        keyStroke(
          m,
          aim,
          j,
          actor,
          clock + 0.032 * rush * sin(12 * clock),
          max(watch, check),
          radio,
          shock,
          data,
          first,
        );
        continue;
      }
      const lead = j === (actor.lead ?? seed % 2);
      const support = lead
        ? 1
        : (open ? 0.39 : 0.22) + 0.42 * step(line, 1.86, 2.97);
      const gesture = support * (1 - radio) * (1 - 0.8 * jolt) * gestureWeight;
      const swing = s * gait;
      const ready = guard ? (1 - walk) * (1 - radio) : 0;
      pivot(
        5 + j,
        0,
        0.218 * s,
        1.36,
        0,
        0.363 * swing -
          0.36 * gesture -
          0.68 * radio -
          0.54 * shock +
          0.08 * ready +
          0.024 * sin(clock + j),
        -s * (0.27 * gesture + 0.31 * radio + 0.31 * ready),
        s *
          (0.038 +
            (open ? 0.158 : 0.088) * gesture +
            0.101 * radio +
            0.18 * shock),
      );
      const fore = pivot(
        11 + j,
        5 + j,
        s * 0.261,
        1.08,
        -0.015,
        -0.046 -
          1.14 * gesture -
          0.88 * shock -
          2.25 * radio -
          0.42 * ready -
          0.28 * walk +
          0.14 * swing,
        -s * (0.12 * gesture + 0.19 * ready),
        -s * (0.19 * gesture + 0.19 * radio + 0.32 * ready),
      );
      if (gesture > 0) rollPalm(fore, j, -s * (open ? 1.21 : 0.79) * gesture);
    }
    if (!desk && check > 0.42)
      monitor(
        step(check, 0.42, 1),
        data[first + 254],
        data[first + 255],
        guard ? 0.163 : 0.167,
        guard ? 0.007 : -0.003,
      );
    for (let k = 0; k < 13; k++)
      write(data, first + k * 12, lod && k >= 8 && k <= 10 ? m[7] : m[k]);
  };
}
