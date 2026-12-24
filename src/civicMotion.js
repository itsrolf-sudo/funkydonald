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
function leg(m, j, phase, amount) {
  let z = 0,
    pitch = 0,
    lift = 0;
  // Follow the moving hip socket on each side of the pelvis, including
  // counter-rotation over a planted foot and the drop of the loaded hip.
  const root = m[0].elements,
    hipX = j ? 0.105 : -0.105;
  const dx = root[12] + 0.846 * root[4] + hipX * (root[0] - 1);
  const hipY = root[13] + 0.846 * root[5] + hipX * root[1];
  const hipZ = root[14] + 0.846 * root[6] + hipX * root[2];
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
  const shin = amount ? m[j + 3].makeRotationX(pitch) : m[j + 3].identity();
  const c = shin.elements[5],
    a = shin.elements[6];
  const dy = lift + (pitch > 0 ? 0.196 : -0.1) * a;
  const kneeY = 0.45 * c - 0.015 * a + dy;
  const kneeZ = 0.45 * a + 0.015 * c + z;
  shin.setPosition(0, dy, z);
  // Keep the normal to the seam at full scale, then account for the
  // knee's 15 mm forward offset when fitting the upper leg to the hip.
  const h = hipY - kneeY,
    depth = hipZ - kneeZ;
  const inv = 1 / sqrt(h * h + depth * depth);
  const y = -depth * inv,
    f = h * inv;
  const sy = (h + 0.015 * y) / 0.396,
    sz = (depth + 0.015 * f) / 0.396;
  const lean = dx / 0.396;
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
function keyStroke(
  m,
  aim,
  j,
  actor,
  clock,
  keyBeat,
  rest,
  radio,
  shock,
  data,
  first,
) {
  const s = j ? 1 : -1;
  const tall = actor.scale?.y ?? 1;
  const wide = actor.scale?.x ?? 1;
  const click = 0.5 + 0.5 * sin(keyBeat + 2.8 * j);
  const up = 0.034 * rest + 0.018 * click * (1 - rest);
  shoulder.set(s * 0.218, 1.36, 0).applyMatrix4(m[0]);
  start.set(s * 0.261, 1.08, -0.015).applyMatrix4(m[5 + j]);
  finger.set(s * 0.249, 0.664, 0.119).applyMatrix4(m[11 + j]);
  wrist.set(
    (s * 0.079 + 0.027 * (1 - rest) * sin(clock * 4 + j)) / wide,
    (1.013 + 0.055 * (0.99 - tall) + up) / tall,
    (0.448 + 0.028 * (1 - rest) * sin(clock * 2.7 + s)) / wide,
  );
  // Release keys in an arc above the desk. Keep the elbow pole outside
  // the ribcage as the palm travels from the counter to the ear cup.
  if (radio > 0) {
    temp
      .set(0.167 * data[first + 254], 1.46 + 0.148 * data[first + 255], -0.003)
      .applyMatrix4(m[7]);
    wrist.lerp(temp, radio);
    const arc = radio * (1 - radio);
    wrist.z += 0.64 * arc;
    wrist.x += 0.63 * arc;
    wrist.y += 0.3 * arc;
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
    const stride = walk ? sin(phase) : 0;
    const gait = stride * walk;
    const breath = sin(clock * 1.51 + 0.31 * sin(clock * 0.72));
    const dominant = actor.lead ?? seed % 2;
    const side = dominant ? 1 : -1;
    const period = (clock + 19) % 11.3;
    // Dialogue uses a pair clock for turn-taking but individual clocks for
    // syllables, blinks and hand rhythms. Neither partner has to be on screen.
    const pair = actor.pair ?? seed;
    const debate = guard || desk || actor.mobile ? 0 : 1 - walk;
    const line =
      debate &&
      (t * ((floor ? 1.16 : 0.97) + 0.127 * sin(pair * 1.4)) +
        pair * 3.29 +
        (actor.reply ? 5.3 : 0)) %
        10.6;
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
    // Blend a market alert into an ongoing headset check without a
    // reversal of wrist velocity as the two signals cross.
    let check = 0;
    if (guard) check = envelope(period, 6.89, 7.73, 9.06, 9.87);
    else if (role === "trader") {
      check = envelope(period, 3.38, 4.24, 5.96, 6.82);
      if (actor.ring != null)
        check += (1 - check) * envelope(t - actor.ring, 0.08, 0.78, 1.31, 2.14);
    }
    check *= 1 - walk;
    // Eyes acquire a new point before the chin and shoulders follow. Keep
    // each scan as a held fixation, with quiet periods between actions.
    let glance = 0,
      focus = 0,
      address = 0,
      watch = 0,
      confer = 0,
      listen = 0;
    if (guard) {
      const left = envelope(period, 0.65, 1.33, 2.79, 3.66);
      const right = envelope(period, 4.16, 4.97, 6.19, 7.14);
      glance = side * (0.57 * left - 0.69 * right) * (1 - 0.36 * walk);
      if (!lod)
        focus =
          side *
          (envelope(period, 0.54, 0.64, 2.79, 3.01) -
            left -
            envelope(period, 4.05, 4.15, 6.19, 6.41) +
            right);
    } else if (desk) {
      // Check the other side of the post, turn up toward the tape, then
      // find the keys again. The hands hover while attention is elsewhere.
      const neighbor = actor.deskSide ?? side;
      const read = envelope(period, 0.76, 1.14, 1.62, 2.14);
      confer = envelope(period, 6.97, 7.44, 7.97, 8.49);
      watch = envelope(period, 8.31, 8.92, 10.17, 10.68);
      glance = neighbor * (0.73 * confer - 0.29 * read - 0.18 * watch);
      if (!lod)
        focus = neighbor * (envelope(period, 6.84, 6.95, 7.97, 8.14) - confer);
    } else if (debate) {
      // Look at the partner's gesturing hand, then re-establish eye
      // contact and take a breath just before claiming the next turn.
      const away = envelope(line, 4.23, 4.72, 4.98, 5.54);
      listen = envelope(line, 7.52, 7.91, 8.23, 8.63);
      address = envelope(line, 0.04, 0.58, 3.96, 4.94);
      glance =
        (actor.reply ? -0.12 : 0.17) * (1 + 1.83 * away) + side * 0.09 * listen;
      focus = side * 0.46 * listen;
    }
    const gaze = actor.gaze || 0;
    const turn = actor.turnGaze || 0;
    const look =
      gaze +
      glance * (1 - 0.89 * Math.abs(gaze) - 0.65 * Math.abs(turn)) +
      0.64 * turn +
      0.044 * sin(clock * 1.1) -
      0.089 * check;
    const talk = max(speak, guard || desk ? 0.8 * check : 0, jolt);
    const beat = speak ? sin(clock * 5.2 + 0.69 * sin(clock * 2.8)) : 0;
    // Settle onto a supporting leg, letting the shoulder and neck oppose
    // the hip. Stick to distance-based sway during the walking cycle.
    const settle = step(sin(clock * 0.76 + 0.46 * breath), -0.58, 0.58) - 0.5;
    const weight =
      (1 - walk) *
        ((desk ? 0.031 : 0.056) * settle +
          side * 0.012 * address +
          0.012 * check) -
      (walk ? walk * 0.019 * cos(phase) : 0);
    const bob = -0.018 * gait * stride;
    const roll = weight * 0.64 + 0.009 * breath - 0.017 * gait + 0.021 * check;
    const torso = pivot(
      0,
      null,
      0,
      0.846,
      0,
      (desk ? 0.135 + 0.023 * rush - 0.068 * confer - 0.049 * watch : 0.012) +
        0.048 * emphasis +
        0.019 * reply +
        0.009 * breath +
        0.05 * walk -
        0.166 * jolt +
        0.037 * check,
      look * 0.27 - 0.116 * gait - side * (0.096 * emphasis + 0.032 * address),
      roll,
    );
    torso.elements[12] += weight;
    torso.elements[13] += 0.0043 * breath + bob + 0.011 * jolt - 0.0026 * reply;
    pivot(
      7,
      0,
      0,
      1.456,
      0,
      0.019 * sin(clock * 2.91) +
        0.14 * reply +
        0.137 * listen +
        0.093 * check +
        0.046 * speak * beat -
        0.051 * walk -
        0.094 * jolt +
        (desk ? 0.157 - 0.49 * watch - 0.24 * confer - 0.176 * jolt : 0),
      0.73 * look + side * 0.082 * emphasis + 0.067 * gait,
      -0.68 * roll +
        0.027 * settle +
        (actor.reply ? -0.066 : 0.066) * (reply + listen) -
        0.109 * check,
    );
    let shift = 0;
    if (lod === 0) {
      const beatTime = (clock + 39) % 4.64;
      // Decide on a second blink at the start of the cycle. Testing the
      // live clock on every sample could cut the eyelid travel short.
      const blink =
        beatTime < 0.56
          ? 0.982 *
            max(
              envelope(beatTime, 0.09, 0.153, 0.189, 0.29),
              sin((clock - beatTime) * 1.37) > 0.5
                ? envelope(beatTime, 0.39, 0.45, 0.47, 0.56)
                : 0,
            )
          : 0;
      const opening =
        talk &&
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
          0.0034 * (talk + reply) +
            0.0016 * emphasis -
            0.0019 * listen +
            0.004 * jolt -
            0.0026 * blink +
            0.0013 * breath,
          0,
        )
        .premultiply(m[7]);
      const fix = (clock + 21) % 3.58;
      shift =
        0.0035 *
        (0.44 * look +
          0.87 * focus +
          0.52 *
            (envelope(fix, 0.12, 0.19, 0.67, 0.78) -
              envelope(fix, 1.56, 1.63, 2.15, 2.24)));
    }
    // Iris and catchlight use the alpha channels of palette rows 58, 60, 61.
    data[first + 235] = data[first + 243] = data[first + 247] = shift;
    const open = role === "member" || role === "broker";
    // Palm rotates open a fraction after the elbow leads. The off hand
    // joins the second phrase, while the listener holds a smaller pose.
    const gestureWeight =
      (0.51 * address + 0.5 * emphasis + 0.054 * speak * (beat + 1)) *
      (1 - 0.8 * jolt);
    const offer =
      debate &&
      envelope(line, 0.51, 0.99, 1.11, 1.97) -
        0.79 * envelope(line, 2.54, 2.91, 3.14, 3.83);
    // The reach solver itself accelerates through its middle. Ease the
    // source motion there so the fingers do not snap past the cheek.
    const lift = desk
      ? check
      : check + 1.42 * check * (1 - check) * (0.6 - check);
    const rest = desk && 1 - (1 - check) * (1 - watch) * (1 - confer);
    const keys =
      desk && (rush ? clock + 0.032 * rush * sin(12 * clock) : clock);
    const keyBeat = desk && keys * 18.3 + 1.6 * sin(keys * 3.14);
    for (let j = 0; j < 2; j++) {
      leg(m, j, phase, walk);
      const s = j ? 1 : -1;
      const radio = j ? lift : 0;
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
          keys,
          keyBeat,
          rest,
          radio,
          shock,
          data,
          first,
        );
        continue;
      }
      const lead = j === dominant;
      const support = lead
        ? 1
        : (open ? 0.39 : 0.22) + 0.42 * step(line, 1.86, 2.97);
      const gesture =
        (1 - radio) *
        (support * gestureWeight + (lead ? 0.11 * listen : 0.06 * reply));
      const present = (lead ? offer : -0.38 * offer) * gesture;
      // Floor crews signal above the desk line, whereas legislators
      // keep their explanatory gestures lower and closer to the body.
      const signal = floor && lead ? emphasis * gesture * (1 + 0.25 * rush) : 0;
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
          0.151 * present -
          0.21 * signal -
          0.88 * radio -
          0.54 * shock +
          0.08 * ready +
          0.016 * breath +
          0.031 * (1 - walk) * s * settle,
        -s * (0.27 * gesture + 0.31 * radio + 0.31 * ready),
        s *
          (0.038 +
            (open ? 0.158 : 0.088) * gesture +
            0.101 * radio +
            0.12 * signal +
            0.18 * shock),
      );
      const fore = pivot(
        11 + j,
        5 + j,
        s * 0.261,
        1.08,
        -0.015,
        -0.046 -
          1.14 * gesture +
          0.19 * present -
          0.071 * signal -
          0.88 * shock -
          2.13 * radio -
          0.42 * ready -
          0.28 * walk +
          0.14 * swing,
        -s * (0.12 * gesture + 0.19 * ready),
        -s * (0.19 * gesture + 0.19 * radio + 0.32 * ready),
      );
      if (gesture > 0)
        rollPalm(
          fore,
          j,
          -s * ((open ? 1.08 : 0.75) * gesture + 0.32 * present),
        );
    }
    if (!desk && lift > 0.26)
      monitor(
        step(lift, 0.26, 1),
        data[first + 254],
        data[first + 255],
        guard ? 0.163 : 0.167,
        guard ? 0.007 : -0.003,
      );
    for (let k = 0; k < 13; k++)
      write(data, first + k * 12, lod && k >= 8 && k <= 10 ? m[7] : m[k]);
  };
}
