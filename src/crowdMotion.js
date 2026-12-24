import { civicRig } from "./civicMotion.js";
import { actorClock, callCue, envelope } from "./protestCues.js";
import {
  cameraLift,
  conversationPhase,
  flashStrength,
  guestTalk,
  nextFlash,
  photoPhase,
  pressTalk,
} from "./receptionCues.js";
import { grip as gripPoint } from "./placard.js";
import * as T from "three";

// One RGBA32F row holds fourteen affine transforms followed by the actor's
// colour palette. The visible figure and its cheaper shadow share this row.
export const stride = 64;
const { sin, cos } = Math;
const { smoothstep: step } = T.MathUtils;
const m = Array.from({ length: 14 }, () => new T.Matrix4());
const e = new T.Euler(),
  q = new T.Quaternion(),
  v = new T.Vector3(),
  d = new T.Vector3();
const pole = new T.Vector3(),
  axis = new T.Vector3(),
  elbow = new T.Vector3(),
  wrist = new T.Vector3();
function pivot(i, parent, x, y, z, rx, ry, rz) {
  const out = m[i].makeRotationFromEuler(e.set(rx, ry, rz, "YXZ"));
  v.set(-x, -y, -z).applyMatrix4(out);
  out.setPosition(v.x + x, v.y + y, v.z + z);
  if (parent !== null) out.premultiply(m[parent]);
  return out;
}
function segment(id, src, tip, start, end) {
  q.setFromUnitVectors(
    v.subVectors(tip, src).normalize(),
    d.subVectors(end, start).normalize(),
  );
  m[id]
    .makeRotationFromQuaternion(q)
    .setPosition(v.copy(src).applyQuaternion(q).negate().add(start))
    .premultiply(m[0]);
}

const arms = [-1, 1].map((s) => {
  const a = new T.Vector3(0.218 * s, 1.36, 0),
    b = new T.Vector3(0.27 * s, 1.08, 0.142),
    c = new T.Vector3(0.142 * s, 1.206, 0.299);
  return { a, b, c, s, r1: a.distanceToSquared(b), r2: b.distanceToSquared(c) };
});
const upper = new T.Vector3(0.21, 1.35, 0),
  fore = new T.Vector3(0.303, 1.089, 0.108),
  grip = new T.Vector3(...gripPoint);
const staffArm = {
  a: upper,
  b: fore,
  c: grip,
  s: 1,
  r1: upper.distanceToSquared(fore),
  r2: fore.distanceToSquared(grip),
};
// Two-link reach with an outward elbow pole. Palms, grip and shutter
// ride the camera transform, so the viewfinder stays between the hands.
function reach(j, lift, arm = arms[j]) {
  const { a, b, c, s, r1, r2 } = arm;
  wrist.copy(c).applyMatrix4(m[13]);
  axis.subVectors(wrist, a);
  const len = axis.length();
  axis.divideScalar(len);
  const mid = (r1 - r2 + len * len) / (2 * len);
  pole.subVectors(b, a);
  pole.x += s * 0.027 * lift;
  pole.addScaledVector(axis, -pole.dot(axis)).normalize();
  elbow
    .copy(a)
    .addScaledVector(axis, mid)
    .addScaledVector(pole, Math.sqrt(Math.max(0, r1 - mid * mid)));
  segment(5 + j, a, b, a, elbow);
  segment(11 + j, b, c, elbow, wrist);
}
// As the agent leans in to listen, the index finger follows the earpiece
// even when the head turns. Start with the lifted arm's existing elbow pole.
const shoulder = new T.Vector3(),
  finger = new T.Vector3(),
  startElbow = new T.Vector3();
const rotate = new T.Matrix4();
function aim(index, anchor, rest, base, target) {
  q.setFromUnitVectors(
    v.subVectors(rest, anchor).normalize(),
    d.subVectors(target, base).normalize(),
  );
  rotate
    .makeRotationFromQuaternion(q)
    .setPosition(v.copy(anchor).applyQuaternion(q).negate().add(base));
  m[index].premultiply(rotate);
}
function monitor(weight, wide, tall, x = 0.163, z = 0.014) {
  shoulder.set(0.218, 1.36, 0).applyMatrix4(m[0]);
  startElbow.set(0.261, 1.08, -0.015).applyMatrix4(m[6]);
  finger.set(0.249, 0.664, 0.119).applyMatrix4(m[12]);
  wrist
    .set(x * wide, 1.46 + 0.148 * tall, z)
    .applyMatrix4(m[7])
    .lerp(finger, 1 - weight);
  const r1 = shoulder.distanceToSquared(startElbow),
    r2 = startElbow.distanceToSquared(finger);
  axis.subVectors(wrist, shoulder);
  const len = axis.length(),
    mid = (r1 - r2 + len * len) / (2 * len);
  axis.divideScalar(len);
  pole.subVectors(startElbow, shoulder);
  pole.addScaledVector(axis, -pole.dot(axis)).normalize();
  elbow
    .copy(shoulder)
    .addScaledVector(axis, mid)
    .addScaledVector(pole, Math.sqrt(Math.max(0, r1 - mid * mid)));
  aim(6, shoulder, startElbow, shoulder, elbow);
  aim(12, startElbow, finger, elbow, wrist);
}
const identity = new T.Matrix4();
function write(data, k, matrix) {
  const a = matrix.elements;
  for (let i = 0; i < 3; i++) {
    data[k++] = a[i];
    data[k++] = a[4 + i];
    data[k++] = a[8 + i];
    data[k++] = a[12 + i];
  }
}

// A shared call with individual replies. Each phrase has preparation,
// emphasis and release. The board trails the lifting hand at the peak.
const waveAxis = new T.Vector3(-0.001, -0.257, 0.078).normalize();
const twist = new T.Matrix4();
const intensity = [0.87, 1, 0.82, 0.96, 0.76];
function call(actor, t, clock) {
  callCue(actor, t, clock);
  const { variant: i, bar, main, second, answer } = actor;
  actor.raise =
    intensity[i] *
    Math.max(
      envelope(bar, 0.02, 0.63, 1.63, 2.58),
      0.81 * envelope(answer, 5.92, 6.76, 7.71, 8.32),
      0.36 * envelope((clock + 24) % 7.4, 1, 1.8, 2.3, 3.3),
    );
  actor.settle =
    main * sin((bar - 0.53) * 10.9) * Math.exp(-1.85 * Math.max(0, bar - 0.53));
  actor.beat =
    (0.84 + 0.16 * sin(clock * 1.47)) *
    Math.max(envelope(bar, 0.26, 0.77, 1.22, 1.94), second * 0.92);
  actor.weight =
    0.026 * sin(clock * 1.14) +
    0.015 * sin(0.73 * clock + 0.5) +
    0.008 * actor.accent;
}
function liftPlacard(actor, clock) {
  const { variant: i, raise, weight, beat, accent, settle } = actor;
  const lift = 0.421 * raise + 0.026 * accent + 0.041 * settle;
  const poleRoll = (i - 2) * 0.036 + 0.036 * sin(clock * 1.91) + 0.037 * settle;
  const hold = pivot(
    13,
    null,
    grip.x,
    grip.y,
    grip.z,
    0.018 * sin(clock * 1.7) - 0.054 * settle,
    0.098 * sin(clock * 0.9) - actor.gaze * 0.15,
    poleRoll,
  );
  hold.elements[12] += 0.026 * sin(clock * 1.22) + 0.016 * raise;
  hold.elements[13] += lift + 0.019 * sin(clock * 1.74);
  hold.elements[14] += 0.021 * cos(clock * 1.24) - 0.066 * raise;
  reach(1, raise, staffArm);
  hold.premultiply(m[0]);
  const open = i === 0 || i === 3;
  const energy = open
    ? i === 0
      ? 0.97
      : 1.09
    : i === 4
      ? 0.55
      : i === 1
        ? 1.24
        : 1.13;
  const wave = energy * beat * (1 + 0.19 * accent);
  pivot(
    5,
    0,
    -0.218,
    1.36,
    0,
    -0.085 - 0.69 * wave + 0.052 * sin(clock * 2),
    0.065 - 0.12 * beat,
    -0.072 - 0.098 * wave - 0.094 * beat * sin(clock * 3.51),
  );
  pivot(
    11,
    5,
    -0.261,
    1.08,
    -0.015,
    -0.11 - 0.23 * (0.5 + 0.5 * cos(clock * 1.43)) - wave * 1.41,
    0,
    (open ? 0.1 : 0.18) * wave,
  );
  // Twist about the forearm itself. The elbow and wrist stay in place
  // as the palm turns outward to wave.
  if (open) {
    twist.makeRotationAxis(waveAxis, -1.39 * beat);
    v.set(0.261, -1.08, 0.015).applyMatrix4(twist);
    twist.setPosition(v.x - 0.261, v.y + 1.08, v.z - 0.015);
    m[11].multiply(twist);
  }
  // Rock between hips with the two soles planted on the paving.
  for (let j = 0; j < 2; j++) {
    const side = j ? 1 : -1;
    pivot(1 + j, null, 0.11 * side, 0.45, 0.015, 0, 0, -weight * 2.48);
    m[3 + j].identity();
  }
}
const stagedJoint = new T.Matrix4();
const civicPose = civicRig(m, pivot, aim, monitor, write);
// Movement state is based on distance travelled. Idle motion is sampled in
// absolute seconds, so a culled person can return without a pose reset.
export function pose(data, id, actor, t, lod) {
  const { role, seed } = actor;
  const first = id * stride * 4;
  if (
    role === "delegate" ||
    role === "member" ||
    role === "security" ||
    role === "trader" ||
    role === "broker"
  )
    return civicPose(data, first, actor, t, lod);
  const live = actor.mobile,
    march = role === "protest",
    press = role === "press",
    guard = role === "agent";
  const pace = actor.pace || 0,
    phase = actor.phase || 0,
    stun = actor.stun || 0;
  const clock = actorClock(seed, t);
  const breath = sin(clock * 1.93) * 0.0041 + sin(clock * 2.75) * 0.0011;
  const nod = sin(clock * 3.1) * 0.018;
  const sway = 0.013 * sin(clock * 1.16) + 0.009 * cos(clock * 2.6);
  if (march) call(actor, t, clock);
  const conversation = conversationPhase(actor, t);
  const shot = photoPhase(clock);
  if (press && !live) actor.nextFlash = nextFlash(seed, shot, t);
  const talk = march
    ? actor.voice
    : guard || live
      ? 0
      : press
        ? pressTalk(shot)
        : guestTalk(conversation);
  const listen =
    march || guard || press || live
      ? 0
      : envelope(conversation, 4.78, 5.07, 5.48, 5.97);
  const lift = press ? (live ? actor.lift : cameraLift(shot)) : 0;
  const flash = press ? (live ? actor.flash : flashStrength(shot)) : 0;
  const scan = (clock + 21) % 9;
  const check = guard && !live ? envelope(scan, 5.9, 6.55, 7.35, 8.12) : 0;
  const alert = actor.warning || 0;
  const glance =
    0.21 * sin(clock * 0.945) +
    0.12 * sin(clock * 1.7) +
    0.061 * sin(clock * 2.6);
  const turn = guard
    ? 0.27 *
      (step(scan, 0.4, 1.71) -
        2 * step(scan, 3.1, 4.47) +
        step(scan, 6.91, 8.13))
    : 0;
  const exchange = march
    ? (1 - actor.voice) *
      0.39 *
      sin(clock * 0.87) *
      envelope((clock + 17) % 7.7, 1.2, 1.73, 3.03, 3.65)
    : 0;
  const look =
    ((live ? 0.19 : 0.62) * glance + turn + actor.gaze + exchange) * (1 - lift);
  const gait = sin(phase) * pace,
    bob = pace * (0.034 * Math.abs(sin(phase)) - 0.037);
  const roll =
    sway -
    0.026 * gait +
    (march ? actor.weight * 0.65 + 0.022 * actor.raise : 0);
  const torso = pivot(
    0,
    null,
    0,
    0.847,
    0,
    pace * 0.125 + talk * 0.041 + check * 0.08,
    look * 0.29 + actor.gaze * lift * 0.78 - 0.113 * gait + talk * 0.049,
    roll,
  );
  torso.elements[13] += breath + bob;
  if (march) {
    torso.elements[12] += actor.weight;
    torso.elements[13] += 0.013 * actor.raise - 0.012 * actor.accent;
    liftPlacard(actor, clock);
  }
  // A tilted head, small pitch leads and occasional double blinks.
  pivot(
    7,
    0,
    0,
    1.456,
    0,
    nod +
      listen * (0.06 + 0.08 * sin(conversation * 12.1)) +
      check * 0.21 +
      (march ? -0.14 * actor.voice + 0.064 * actor.accent : 0) +
      lift * 0.052 -
      0.064 * pace +
      0.023 * sin(clock * 0.8),
    look * 0.71,
    -roll * 0.66 + 0.036 * sin(clock * 0.86) + stun * 0.31,
  );
  const blinkTime = (clock + 33) % 4.82;
  const blink = Math.max(
    envelope(blinkTime, 0.13, 0.191, 0.216, 0.301),
    sin(clock * 0.73) > 0.63
      ? envelope(blinkTime, 0.42, 0.481, 0.497, 0.586)
      : 0,
  );
  const opening = march
    ? 0.26 * actor.voice + 0.74 * actor.accent
    : talk * (0.48 + 0.32 * sin(18 * clock) + 0.19 * sin(26.6 * clock));
  const eyeY = 1.46 + 0.162 * data[first + 63 * 4 + 3];
  m[8]
    .makeScale(1, 1 - 0.982 * blink, 1)
    .setPosition(0, eyeY * 0.982 * blink, -0.001 * blink)
    .premultiply(m[7]);
  m[9]
    .makeTranslation(0, (march ? -0.013 : -0.0059) * opening, -0.001 * opening)
    .premultiply(m[7]);
  m[10]
    .makeTranslation(0, 0.0039 * (talk + listen) - 0.0027 * blink, 0)
    .premultiply(m[7]);
  if (press) {
    m[13].makeTranslation(
      0.042 * lift,
      0.314 * lift - 0.003 * flash,
      -0.035 * lift,
    );
  }
  const forward = actor.forward ?? 1,
    side = actor.sideways || 0;
  for (let j = 0; !march && j < 2; j++) {
    const s = j ? 1 : -1;
    if (live) {
      const pulse = pace * Math.max(0, -s * cos(phase));
      const bend = 0.62 * pulse + 0.08 * pace;
      const swing = s * gait * 0.434;
      const hip = pivot(
        1 + j,
        null,
        s * 0.105,
        0.846,
        0,
        -swing * forward - 0.47 * bend,
        0,
        side * swing,
      );
      hip.elements[13] += bob;
      pivot(3 + j, 1 + j, s * 0.11, 0.45, 0.015, bend, 0, 0);
    }
    if (press) reach(j, lift);
    else {
      const say =
        talk *
        (j === actor.lead ? 0.87 : 0.24) *
        (0.8 + 0.21 * sin(clock * 5.1));
      const toRadio = j === 1 ? check : 0;
      const warn = j === 0 ? alert : 0;
      pivot(
        5 + j,
        0,
        s * 0.218,
        1.36,
        0,
        s * gait * 0.44 -
          0.36 * say -
          0.69 * toRadio -
          0.77 * warn +
          0.033 * cos(clock * 0.82 + s),
        -s * (say * 0.18 + toRadio * 0.31),
        s * (0.023 + 0.091 * say + 0.03 * sin(clock + s) + 0.11 * toRadio),
      );
      pivot(
        11 + j,
        5 + j,
        s * 0.261,
        1.08,
        -0.015,
        -say * 1.24 -
          0.015 * (1 + sin(clock * 1.67 + s)) -
          toRadio * 2.29 -
          0.52 * pace -
          warn * 0.68,
        0,
        -s * (toRadio * 0.22 + say * 0.18),
      );
    }
  }
  if (check > 0.42)
    monitor(
      step(check, 0.42, 1),
      data[first + 63 * 4 + 2],
      data[first + 63 * 4 + 3],
    );
  if (press) m[13].premultiply(torso);
  if (live && pace > 0.0001) {
    // Follow the lower shoe as it rolls from heel to toe. Apply the
    // correction once to the full skeleton, never to the pursuit collider.
    let floor = Infinity;
    for (let j = 0; j < 2; j++) {
      const a = m[3 + j].elements;
      const x = j ? 0.115 : -0.115;
      const heel = x * a[1] - 0.099 * a[9],
        toe = x * a[1] + 0.195 * a[9];
      floor = Math.min(
        floor,
        a[13] + Math.min(heel, toe) - 0.043 * Math.abs(a[1]),
      );
    }
    for (let k = 0; k < 14; k++) m[k].elements[13] -= floor;
  }
  for (let k = 0; k < 14; k++) {
    if (k > 0 && k <= 4 && !live && !march) continue;
    if (k === 13 && !press && !march) continue;
    const joint = lod !== 0 && k >= 8 && k <= 10 ? m[7] : m[k];
    // The picket line shares one indexed draw, so include each person's
    // local placement in the palette instead of an instance matrix.
    write(
      data,
      first + k * 12,
      march ? stagedJoint.multiplyMatrices(actor.matrix, joint) : joint,
    );
  }
  // Short changes of fixation precede the turn. The iris, pupil and
  // catchlight move together but the whites and eyelids remain in place.
  const fix = (clock + 11) % 3.86;
  const shift =
    lod === 0 && !guard
      ? 0.0035 *
        (1 - lift) *
        (envelope(fix, 0.09, 0.17, 0.62, 0.72) -
          0.8 * envelope(fix, 2.26, 2.33, 2.92, 3.01))
      : 0;
  data[first + 58 * 4 + 3] =
    data[first + 60 * 4 + 3] =
    data[first + 61 * 4 + 3] =
      shift;
  data[first + 63 * 4] = flash;
}

const skin = [
  0xe6a17c, 0x8b5038, 0xf2b794, 0xbb754e, 0xe2a27e, 0x70402f, 0xce865b,
  0xf3bfa1,
];
const hair = [
  0x372419, 0x211c1a, 0x835237, 0x251b19, 0x4b3023, 0x231b1d, 0x403b3b,
  0xc49654,
];
const coats = {
  agent: [0x152236, 0x252937, 0x1f2731, 0x121c29],
  press: [0x465974, 0x574b42, 0x293543, 0x314c55],
  suit: [0x192135, 0x3a303c, 0x1c3437, 0x172438, 0x42445a, 0x182131, 0x343739],
  official: [0x212d44, 0x2b3546, 0x38333a],
  gown: [0xa62644, 0x107670, 0x34265f, 0x3063a9, 0x8a336d, 0xb06634, 0x233259],
};
const colors = new T.Color();
export function appearance(data, id, actor) {
  const { role, seed } = actor;
  const offset = id * stride * 4;
  for (let i = 0; i < 14; i++) write(data, offset + i * 12, identity);
  const n = (seed * 3 + 1) % skin.length,
    coat = actor.wardrobe?.[3] ?? coats[role][seed % coats[role].length];
  const hairColor =
    role === "official"
      ? [0xaaa6a3, 0xc9bcb0, 0x78716c][seed % 3]
      : role === "agent" && n === 7
        ? 0x503328
        : hair[n];
  const accent =
    role === "agent"
      ? 0x1a2741
      : role === "official"
        ? 0xad1830
        : role === "press"
          ? 0x1e598c
          : [0x7c152b, 0x16172a, 0x305387, 0xac8336, 0x165052][seed % 5];
  const palette = [
    0xffffff,
    skin[n],
    hairColor,
    coat,
    role === "press" ? 0x30343e : coat,
    accent,
    seed % 3 === 1 ? 0xe1e9f5 : 0xfaf6ec,
  ];
  for (let k = 0; k < 20; k++) {
    const hex =
      k === 16
        ? [0x46301e, 0x324957, 0x4b3725, 0x474b32][seed % 4]
        : k === 15 || k === 17
          ? skin[n]
          : (palette[k] ?? 0xffffff);
    colors
      .setHex(actor.wardrobe?.[k] ?? hex)
      .toArray(data, offset + (42 + k) * 4);
  }
  // Vary the jaw, swept part, chin and crown without duplicating a mesh.
  data[offset + 62 * 4] = 0.118 * sin(seed * 2.4);
  data[offset + 62 * 4 + 1] = 0.029 * cos(seed * 1.82);
  data[offset + 62 * 4 + 2] = 0.058 * sin(seed * 1.12);
  data[offset + 62 * 4 + 3] = 0.024 * sin(seed * 4.11);
  // Press strobes occupy the positive half. Civic personnel use the
  // negative half to drive surface relief in the same shader.
  data[offset + 63 * 4] = -(actor.finish ?? 0);
  data[offset + 63 * 4 + 1] = role === "gown" ? 1 : 0;
  data[offset + 63 * 4 + 2] = 0.96 + 0.077 * (0.5 + 0.5 * sin(seed * 5.1));
  data[offset + 63 * 4 + 3] = 0.95 + 0.09 * (0.5 + 0.5 * cos(seed * 1.61));
}
