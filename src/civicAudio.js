// Capitol conversations, the security detail and the two dealing posts.
// All cues follow simulation time. Only gain/filter ramps use the audio clock.
import { MathUtils } from "three";
import { audioContext } from "./footsteps.js";
import { clip, barrier, bearing, startLoop, voice } from "./spatialAudio.js";
import { civicCue } from "./civicCues.js";
import { bell, ticket, spriteSeconds } from "./tradeSamples.js";

const { smoothstep } = MathUtils;
const tick = 0.04;
const radioLength = 1.125,
  keyLength = 0.175,
  keysStart = 3 * radioLength;
function falloff(d, range) {
  return (1 - smoothstep(d, range * 0.49, range)) / Math.sqrt(1 + (d * d) / 14);
}

function bed(rate, offset, level) {
  return { rate, offset, level, source: null, power: 0, pan: 0, tone: 0 };
}
function silence(b) {
  b.source?.fade();
  b.source = null;
}

export function civicAudio(staff, getContext = audioContext) {
  const chatter = clip("civic-chatter.mp3", 15);
  const details = clip("civic-fx.wav");
  const floor = clip("exchange-orders.mp3");
  const caller = staff.people.find((a) => a.floorCaller);
  // Same space as the cast brass opening bell in exchange.js.
  const bellPos = caller?.pos.clone().set(102, caller.pos.y, -107.317);
  const brass = { gain: 0, pan: 0, tone: 0 };
  // A single gallery conversation field, a quicker one on Broad Street
  // and two separately localized clusters around the trading keyboards.
  const hall = bed(0.975, 2.64, 0.46),
    street = bed(1.038, 6.91, 0.36);
  const west = bed(1.067, 1.42, 0.32),
    east = bed(1.018, 10.19, 0.32);
  const beds = [hall, street, west, east];
  const emitters = [];
  for (const a of staff.people) {
    const guard = a.role === "security",
      desk = a.atDesk;
    if (a.mobile && !guard) continue;
    const post = desk
      ? a.pos.x < 102
        ? west
        : east
      : a.role === "trader" || a.role === "broker"
        ? street
        : hall;
    // Each station is fixed. Project its measured left and right wrist
    // landings once so a desk click comes from the keys, not the torso.
    const keys = desk
      ? [-0.079, 0.079].map((x) => {
          const pos = a.pos.clone();
          pos.x += Math.sin(a.yaw) * 0.448 + Math.cos(a.yaw) * x;
          pos.z += Math.cos(a.yaw) * 0.448 - Math.sin(a.yaw) * x;
          return pos;
        })
      : null;
    emitters.push({
      keys,
      keyPan: 0,
      keyGain: 0,
      radioTime: 0,
      a,
      desk,
      guard,
      post,
      range: guard ? 12 : desk ? 13 : 17,
      cue: {},
      ready: false,
      previous: 0,
      left: 0,
      right: 0,
      check: 0,
      pan: 0,
      tone: 0,
      gain: 0,
      close: 0,
    });
  }
  let call = null,
    next = -1,
    active = false,
    releaseAt = 0,
    marketStart = null;
  let transmission = 0,
    stroke = 0,
    lastTap = -1;
  const short = new Set();
  // The floor borrows from the existing three transient voices. Reserve a
  // slot for the upcoming order, and an open line for a phone or slip.
  let incoming = false,
    ringing = null,
    printing = null,
    strikingBell = null,
    pendingBell = false,
    lastPhone = -1,
    lastFloorTick = -1;
  function floorShot(ctx, e, sample, level, rate = 1) {
    if (!floor.buffer || short.size >= 3 || e.gain < 0.033) return;
    const shot = voice(ctx, floor.buffer, level * e.gain, e.pan, e.tone, rate);
    shot.emitter = e;
    shot.level = level;
    shot.gain = e.gain;
    shot.pan = e.pan;
    shot.tone = e.tone;
    short.add(shot);
    if (sample === ticket) printing = shot;
    else if (sample === bell) strikingBell = shot;
    else if (!sample.jaw) {
      ringing = shot;
      lastPhone = ctx.currentTime;
    }
    shot.src.onended = () => {
      if (ringing === shot) ringing = null;
      if (printing === shot) printing = null;
      if (strikingBell === shot) strikingBell = null;
      short.delete(shot);
      shot.dispose();
    };
    // A decoder may keep the MP3's leading 1,105 samples. All regions
    // have separate 100 ms guards, including the final bell decay.
    const delay =
      floor.buffer.duration > spriteSeconds + 0.03 ? 1105 / 32000 : 0;
    shot.src.start(ctx.currentTime, sample.offset + delay, sample.duration);
  }
  function stop() {
    if (!active) return;
    active = false;
    for (const b of beds) silence(b);
    for (const e of emitters) e.ready = false;
    if (call) call.fade();
    call = null;
    for (const s of short) s.fade();
    short.clear();
    ringing = printing = strikingBell = null;
    lastPhone = -1;
    lastFloorTick = -1;
    pendingBell = false;
    next = lastTap = -1;
  }
  function radio(ctx, e) {
    // One shared channel. Do not stack two loud squelches at the door.
    if (call || e.gain < 0.028 || !details.buffer) return;
    const slot = transmission++ % 3;
    const shot = voice(
      ctx,
      details.buffer,
      0.53 * e.gain,
      e.pan,
      Math.min(e.tone, 4900),
      0.968 + 0.053 * Math.sin(e.a.seed * 1.7 + transmission),
    );
    shot.emitter = e;
    call = shot;
    shot.src.onended = () => {
      if (call === shot) call = null;
      shot.dispose();
    };
    shot.src.start(ctx.currentTime, slot * radioLength, radioLength);
  }
  function strike(ctx, e, headset) {
    const gain = headset ? e.close : e.keyGain;
    if (!details.buffer || short.size >= (incoming ? 2 : 3) || gain < 0.025)
      return;
    // Cap the clatter even with all six operators working simultaneously.
    if (!headset && ctx.currentTime - lastTap < 0.058) return;
    if (!headset) lastTap = ctx.currentTime;
    const shape = Math.sin(++stroke * 7.41 + e.a.seed);
    const slot = headset ? 9 + (stroke % 2) : (5 * stroke + e.a.seed) % 9;
    const level = headset
      ? 0.255
      : (0.178 + 0.039 * shape + 0.056 * e.cue.rush) * e.cue.typing;
    const shot = voice(
      ctx,
      details.buffer,
      level * gain,
      headset ? e.pan : e.keyPan,
      e.tone,
      1 + 0.085 * shape,
    );
    short.add(shot);
    shot.src.onended = () => {
      short.delete(shot);
      shot.dispose();
    };
    shot.src.start(ctx.currentTime, keysStart + slot * keyLength, keyLength);
  }
  function update(t, p, camera, s) {
    const ctx = getContext();
    if (!ctx || ctx.state !== "running" || s.news || s.ending || s.underground)
      return stop();
    const now = ctx.currentTime;
    if (now >= releaseAt) {
      chatter.release(now);
      details.release(now);
      floor.release(now);
      releaseAt = now + 1;
    }
    if (s.crash > 0) marketStart ??= t;
    else marketStart = null;
    if (p.x < 63 || p.x > 137 || p.z < -163 || p.z > -74) return stop();
    if (now < next) return;
    next = now + tick;
    active = true;
    const right = camera.matrixWorld.elements;
    for (const b of beds) b.power = b.pan = b.tone = 0;
    let order = null,
      nextRing = false,
      phone = null,
      slip = null,
      nearFloor = false;
    incoming = false;
    let nearest = null,
      key = null;
    for (const e of emitters) {
      const { a, guard, desk, post, range, cue } = e;
      const d2 = a.pos.distanceToSquared(p);
      if (d2 > (range + 4) ** 2) {
        e.ready = false;
        e.gain = 0;
        continue;
      }
      if (desk && !nearFloor) {
        floor.need(ctx);
        nearFloor = true;
      }
      if (!guard) chatter.need(ctx);
      if (guard || ((desk || a.role === "trader") && d2 < 12 * 12))
        details.need(ctx);
      if (d2 >= range * range) {
        e.ready = false;
        e.gain = 0;
        continue;
      }
      const d = Math.sqrt(d2),
        wall = barrier(staff.walls, a.pos, p);
      const gain = falloff(d, range) * (1 - 0.89 * wall);
      e.gain = gain;
      e.pan = bearing(a.pos, p, right, d);
      e.tone = (1450 + 12400 / (1 + d2 / 66)) * (1 - 0.86 * wall);
      e.close = falloff(d, 8) * (1 - 0.94 * wall);
      civicCue(a, t, cue, marketStart);
      if (!guard) {
        // The apparent centre of each group moves toward its speaker.
        // The dealing room swells at the staggered shock, then settles
        // into faster activity for the rest of the market event.
        const focus = desk
          ? 0.42 +
            0.31 * cue.confer +
            0.25 * cue.call +
            0.13 * cue.alert +
            0.21 * cue.check +
            0.37 * cue.rush +
            0.55 * cue.jolt
          : 0.21 + 0.79 * cue.speak + 0.32 * cue.jolt;
        const power = (gain * focus) ** 2;
        post.power += power;
        post.pan += power * e.pan;
        post.tone += power * e.tone;
      }
      const left = Math.floor(cue.keyLeft),
        r = Math.floor(cue.keyRight);
      // Only a fresh crossing can make a transient. Loading, returning
      // from a dialog or entering mid-gesture never replays an old hit.
      const dt = t - e.previous;
      if (e.ready && dt > 0 && dt < 0.19) {
        if (desk && floor.buffer && gain > 0.033) {
          if (cue.order && cue.orderTime >= -0.245 && cue.orderTime < dt) {
            incoming = true;
            if (cue.orderTime >= 0) order = e;
          }
          if (
            cue.phone &&
            cue.phoneTime >= -0.24 &&
            cue.phoneTime < dt &&
            !ringing &&
            (lastPhone < 0 || now - lastPhone > 2.34)
          ) {
            if (cue.phoneTime < 0) incoming = nextRing = true;
            else if (!phone || gain > phone.gain) phone = e;
          }
          if (
            a.role === "broker" &&
            cue.printTime >= 0 &&
            cue.printTime < dt &&
            (!slip || gain > slip.gain)
          )
            slip = e;
        }
        if (
          guard &&
          cue.radioTime >= 0 &&
          e.radioTime < 0 &&
          cue.check > 0.85
        ) {
          if (!nearest || gain > nearest.gain) nearest = e;
        } else if (a.role === "trader" && cue.check >= 0.97 && e.check < 0.97) {
          strike(ctx, e, true);
        } else if (desk && cue.typing > 0.5 && (left > e.left || r > e.right)) {
          // When operators hit the keys together, retain the clearest
          // audible stroke rather than favouring the first booth.
          const pos = e.keys[left > e.left ? 0 : 1];
          const kd = pos.distanceTo(p);
          e.keyGain = falloff(kd, 8) * (1 - 0.94 * wall);
          if (!key || e.keyGain * cue.typing > key.keyGain * key.cue.typing) {
            e.keyPan = bearing(pos, p, right, kd);
            key = e;
          }
        }
      }
      e.ready = true;
      e.previous = t;
      e.left = left;
      e.right = r;
      e.check = cue.check;
      e.radioTime = cue.radioTime;
    }
    // A change on the market boards strikes the bell once. Never ring
    // retrospectively on entry, resume, or a late audio fetch.
    const onset =
      marketStart != null &&
      marketStart > lastFloorTick &&
      lastFloorTick >= 0 &&
      t - lastFloorTick < 0.19;
    lastFloorTick = t;
    // If a key is still decaying, take its slot on the next free tick
    // during the initial startle. Never catch up after a suspension.
    if (onset && floor.buffer && nearFloor) pendingBell = true;
    if (marketStart == null || t - marketStart > 0.24) pendingBell = false;
    if (bellPos && nearFloor && (pendingBell || strikingBell)) {
      const d = bellPos.distanceTo(p);
      const wall = barrier(staff.walls, bellPos, p, 3.82);
      brass.pan = bearing(bellPos, p, right, d);
      brass.gain = falloff(d, 13) * (1 - 0.89 * wall);
      brass.tone = (1700 + 11500 / (1 + (d * d) / 66)) * (1 - 0.86 * wall);
    } else brass.gain = 0;
    // Re-aim the longer shots through the same walls as the murmurs.
    // A listener may rotate or walk outside mid-phrase.
    for (const shot of short)
      if (shot.emitter) {
        const e = shot.emitter;
        // No automation events for an unchanged listener and emitter.
        if (shot.gain === e.gain && shot.pan === e.pan && shot.tone === e.tone)
          continue;
        shot.gain = e.gain;
        shot.pan = e.pan;
        shot.tone = e.tone;
        shot.aim(shot.level * e.gain, e.pan, e.tone, now + tick);
      }
    if (order) floorShot(ctx, order, order.cue.order, 0.48);
    if (pendingBell && short.size < 3) {
      floorShot(ctx, brass, bell, 0.5);
      pendingBell = false;
    }
    if (phone && !printing && short.size < (incoming && !nextRing ? 2 : 3))
      floorShot(ctx, phone, phone.cue.phone, 0.217);
    if (slip && !printing && !ringing && short.size < (incoming ? 2 : 3))
      floorShot(ctx, slip, ticket, 0.39, 0.952 + 0.012 * slip.a.seed);
    if (call) {
      const e = call.emitter;
      call.aim(0.53 * e.gain, e.pan, Math.min(e.tone, 4900), now + tick);
    }
    if (key) strike(ctx, key, false);
    if (nearest) radio(ctx, nearest);
    for (const b of beds) {
      if (b.power < 0.000002 || !chatter.buffer) {
        if (b.source) silence(b);
        continue;
      }
      const pan = b.pan / b.power,
        tone = b.tone / b.power;
      if (!b.source)
        b.source = startLoop(
          ctx,
          chatter,
          b.offset + t * b.rate,
          pan,
          tone,
          b.rate,
        );
      b.source.aim(
        b.level * Math.sqrt(b.power / (1 + b.power)),
        pan,
        tone,
        now + tick,
      );
    }
  }
  return { update, stop };
}
