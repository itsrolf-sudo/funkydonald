import {obstruction,refuge} from "./regions.js";
import {height} from "./palaceFloor.js";
import * as T from "three";
import { rng } from "./land.js";
import { body, collide, recoverContact, resolveWorld } from "./contact.js";
import { contact, step, visitorSound } from "./footsteps.js";
import { arrivalMotion } from "./arrival.js";
import { squashMotion, landsOnHead } from "./stomp.js";

const clips = {
  walk: "c3c646b8-c396-43bf-908e-0364da9f18d6",
  run: "3ebf98cf-44b3-4030-a4eb-295e9cc962eb",
  punch: "4ed7e138-d608-4948-9c9d-9909398a4ee7",
};
const size = 1.15;
const scale = 0.82 * size;
const spawnDelay = 40;
const V = () => new T.Vector3();

function animateThomas(gltf) {
  const mixer = new T.AnimationMixer(gltf.scene);
  const actions = {},
    speeds = {};
  for (const [name, id] of Object.entries(clips)) {
    const clip = gltf.animations.find((c) => c.name === id).clone();
    const hips = clip.tracks.find((t) => t.name === "Hips.position");
    const v = hips.values;
    // The run was exported from a different world origin. Remove only that
    // offset and the linear travel, leaving pelvic sway, lift and punch lunge.
    const stride = v[v.length - 1] - v[2];
    const startZ = v[2];
    speeds[name] = (stride * scale) / clip.duration;
    for (let i = 0; i < hips.times.length; i++) {
      v[i * 3 + 2] -= startZ + (stride * hips.times[i]) / clip.duration;
      if (name === "run") {
        v[i * 3] -= 0.61;
        v[i * 3 + 1] -= 0.26;
      }
    }
    actions[name] = mixer.clipAction(clip);
  }
  const { walk, run, punch } = actions;
  punch.setLoop(T.LoopOnce, 1);
  punch.clampWhenFinished = true;
  punch.timeScale = 1.2;
  walk.play();
  run.setEffectiveWeight(0).play();
  mixer.update(0);
  let runWeight = 0,
    attackWeight = 0;
  function update(dt, speed, chasing, attacking, pos, listener, camera) {
    runWeight = T.MathUtils.damp(runWeight, chasing ? 1 : 0, 14, dt);
    attackWeight = T.MathUtils.damp(
      attackWeight,
      attacking ? 1 : 0,
      attacking ? 24 : 16,
      dt,
    );
    const rate = speed / T.MathUtils.lerp(speeds.walk, speeds.run, runWeight);
    walk.timeScale = run.timeScale = rate;
    walk.setEffectiveWeight((1 - attackWeight) * (1 - runWeight));
    run.setEffectiveWeight((1 - attackWeight) * runWeight);
    punch.setEffectiveWeight(attackWeight);
    const gait = runWeight > 0.5 ? run : walk,
      before = gait.time;
    mixer.update(dt);
    if (!attacking && speed > 0.25) {
      const foot = contact(
        gait,
        before,
        gait === run ? runContacts : walkContacts,
      );
      if (foot >= 0)
        step(
          pos,
          listener,
          camera,
          gait === run ? 0.96 : 0.72,
          foot % 2 ? 1 : -1,
        );
    }
  }
  const walkContacts = [0.3, 0.8],
    runContacts = [0.12, 0.36, 0.61, 0.86];
  function reset() {
    mixer.stopAllAction();
    runWeight = attackWeight = 0;
    walk.setEffectiveWeight(1).play();
    run.setEffectiveWeight(0).play();
    mixer.update(0);
  }
  return { update, punch, reset };
}

export function thomas(scene, instrument, gltf, camera, listener, visitor) {
  const root = new T.Group(),
    model = gltf.scene,
    materials = new Set();
  root.scale.setScalar(scale);
  root.add(model);
  root.visible = false;
  scene.add(root);
  root.updateMatrixWorld(true);
  model.traverse((mesh) => {
    if (!mesh.isMesh) return;
    mesh.castShadow = mesh.receiveShadow = true;
    // Meshopt stores vertices in quantized units. Convert the full animation
    // envelope from model space into the mesh space used by frustum culling.
    const modelToMesh = mesh.matrixWorld.clone().invert().multiply(model.matrixWorld);
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.94, 0), 1.65)
      .applyMatrix4(modelToMesh);
    instrument(mesh.material, "visitor");
    materials.add(mesh.material);
  });
  const rig = animateThomas(gltf);
  const head = model.getObjectByName("Head"),
    crown = V(),
    lastCrown = V();
  const fist = model.getObjectByName("LeftHandMiddle2");
  const pop = arrivalMotion(root, model, materials);
  const squash = squashMotion(scene, instrument, root, model);
  let actor = body(root, model, 0.5 * size, 1.51 * size);
  const pos = root.position,
    previous = V(),
    velocity = V(),
    hand = V(),
    home = V(),
    goal = V(),
    dir = V();
  const random = rng(43175);
  let state = "waiting",
    clock = 0,
    arrival = 0,
    stomps = 0,
    cooldown = 0,
    seek = 0,
    roam = 0;
  let away = 0, connected = false,
    alert = false,
    near = false;
  function spawn(objects) {
    if (stomps === 2) {
      // Reuse the frozen rig and its existing GPU resources for the next life.
      root.traverse((node) => {
        node.matrixAutoUpdate = true;
        node.matrixWorldAutoUpdate = true;
      });
      squash.reset();
      rig.reset();
      actor = body(root, model, actor.radius, actor.head);
      model.rotation.set(0, 0, 0);
      velocity.set(0, 0, 0);
      arrival = stomps = cooldown = seek = roam = 0;
      alert = connected = near = false;
    }
    away = arrival = seek = roam = 0;
    connected = alert = false;
    velocity.set(0, 0, 0);
    camera.getWorldDirection(dir);
    const yaw = Math.atan2(dir.x, dir.z);
    let best = -Infinity;
    for (let i = 0; i < 24; i++) {
      const angle = yaw + (i % 2 ? -1 : 1) * (0.49 + 0.13 * Math.floor(i / 2));
      const d = 7.6 + random() * 1.6;
      const x = listener.x + Math.sin(angle) * d,
        z = listener.z + Math.cos(angle) * d;
      const y = height(x, z);
      let score = -0.15 * i - Math.abs(y - listener.y) * 0.4;
      if(obstruction(x,y+.6,z,.51)||refuge(x,z))score-=100;
      if (
        Math.hypot(x - visitor.body.position.x, z - visitor.body.position.z) <
        2.5
      )
        score -= 20;
      for (const o of objects) {
        if ((x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + 1.6) ** 2) score -= 30;
      }
      if (score > best) {
        best = score;
        pos.set(x, y, z);
      }
    }
    home.copy(pos);
    root.rotation.y = Math.atan2(listener.x - pos.x, listener.z - pos.z);
    root.visible = true;
    state = "arrival";
    pop(0);
  }
  function steer(o) {
    const dx = o.x - pos.x,
      dz = o.z - pos.z;
    if (dx * dx + dz * dz > 12 || o.y > pos.y + actor.head) return;
    const forward = dx * dir.x + dz * dir.z,
      side = dx * dir.z - dz * dir.x;
    const clearance = o.r + actor.radius + 0.21;
    if (forward <= 0 || forward > 2.1 || Math.abs(side) > clearance) return;
    const turn = (side >= 0 ? -1 : 1) * (clearance - Math.abs(side)) * 2.4;
    dir.set(dir.x + turn * dir.z, 0, dir.z - turn * dir.x).normalize();
  }
  const otherBody = { x: 0, y: 0, z: 0, r: visitor.body.radius };
  function chooseRoute(objects, dist, airborne) {
    if (!alert && dist < 10.5) alert = true;
    if (alert && dist > 17) {
      alert = false;
      roam = 0;
      home.copy(pos);
    }
    if (alert) goal.copy(listener);
    else if (roam <= 0 || Math.hypot(goal.x - pos.x, goal.z - pos.z) < 0.6) {
      const angle = random() * Math.PI * 2,
        radius = 3 + random() * 6;
      goal.set(
        home.x + Math.sin(angle) * radius,
        0,
        home.z + Math.cos(angle) * radius,
      );
      roam = 6 + random() * 6;
    }
    dir.set(goal.x - pos.x, 0, goal.z - pos.z).normalize();
    // Short forward probes steer the runner around trunks, rocks and the sign.
    for (const o of objects) steer(o);
    if (!visitor.squash.active && dist > 1.6) {
      const p = visitor.body.position;
      otherBody.x = p.x;
      otherBody.y = p.y;
      otherBody.z = p.z;
      steer(otherBody);
    }
    state = alert ? "chase" : "roam";
    if (
      alert &&
      !airborne &&
      cooldown <= 0 &&
      dist < 1.15 * size &&
      Math.cos(root.rotation.y - Math.atan2(dir.x, dir.z)) > 0.89
    ) {
      state = "attack";
      connected = false;
      rig.punch.reset().play();
    }
  }
  function update(dt, elapsed, player, momentum, objects, start, canStomp) {
    // Count active gameplay from the finishing stomp, including compression.
    if (state === "waiting" || stomps === 2) clock += elapsed;
    if (state === "waiting" || state === "defeated") {
      if (clock + 1e-8 < spawnDelay) return;
      spawn(objects);
      return;
    }
    if (state === "arrival") {
      arrival = Math.min(1, arrival + dt / 1.05);
      pop(arrival);
      if (arrival === 1) state = "roam";
      return;
    }
    if (squash.active) {
      if (squash.advance(elapsed, false))
        visitorSound("spring", pos, listener, camera);
      if (stomps === 2) {
        if (squash.settled) {
          state = "defeated";
          root.updateMatrixWorld(true);
          root.traverse((node) => {
            node.matrixAutoUpdate = false;
            node.matrixWorldAutoUpdate = false;
          });
        }
      } else {
        recoverContact(
          player,
          momentum,
          actor,
          squash.solidity,
          objects,
          dt,
          false,
        );
        if (!squash.active) {
          state = "chase";
          alert = true;
          seek = 0;
          cooldown = 0.55;
        }
      }
      return;
    }
    const dist = Math.hypot(listener.x - pos.x, listener.z - pos.z);
    near = dist < 12;
    if (dist > 55) {
      root.visible = false;
      // Rejoin a long campaign route without loading a second rig.
      away += dt;
      if(away>12)spawn(objects);
      return;
    }
    away=0;
    root.visible = true;
    const airborne = listener.y > pos.y + 0.65;
    cooldown -= dt;
    seek -= dt;
    roam -= dt;
    if (
      state === "attack" &&
      rig.punch.time >= rig.punch.getClip().duration - 0.04
    ) {
      state = "chase";
      cooldown = 1;
      seek = 0;
    }
    if (
      state !== "attack" &&
      (seek <= 0 || dist < 2 || (!alert && dist < 10.5))
    ) {
      chooseRoute(objects, dist, airborne);
      seek = alert ? 0.06 : 0.22;
    }
    const attacking = state === "attack";
    if (!attacking) {
      const delta = Math.atan2(dir.x, dir.z) - root.rotation.y;
      root.rotation.y +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-14 * dt));
    }
    const speed = attacking
      ? 0
      : alert
        ? Math.min(
            3.32,
            Math.max(0, dist - (airborne ? 0.45 : 0.99 * size)) * 6,
          )
        : 0.77;
    velocity.lerp(
      previous.set(
        Math.sin(root.rotation.y) * speed,
        0,
        Math.cos(root.rotation.y) * speed,
      ),
      1 - Math.exp(-dt * (attacking ? 30 : 14)),
    );
    previous.copy(pos);
    pos.addScaledVector(velocity, dt);
    if (!visitor.squash.active) {
      const other = visitor.body.position;
      const d = Math.hypot(pos.x - other.x, pos.z - other.z);
      const separation = actor.radius + visitor.body.radius;
      if (d < separation) {
        const push = (separation - d) / (d || 1);
        pos.x += (pos.x - other.x) * push;
        pos.z += (pos.z - other.z) * push;
      }
    }
    resolveWorld(actor, velocity, objects);
    pos.y = height(pos.x,pos.z,pos.y);
    // In a lunge his head travels ahead of his hips. Only sample the bone
    // when the descending soles cross the crown plane.
    const crossing =
      canStomp &&
      start.y >= previous.y + actor.head &&
      listener.y <= pos.y + actor.head;
    if (crossing) {
      head.getWorldPosition(crown);
      crown.y = pos.y;
      lastCrown.subVectors(previous, pos).add(crown);
    }
    if (
      crossing &&
      landsOnHead(start, listener, lastCrown, crown, actor.head, size)
    ) {
      listener.y = pos.y + actor.head;
      velocity.set(0, 0, 0);
      stomps++;
      if (stomps === 2) clock = 0;
      squash.start(stomps === 2);
      state = stomps === 2 ? "flattening" : "squashed";
      visitorSound("stomp", pos, listener, camera);
      return "stomp";
    }
    collide(player, momentum, actor, velocity, objects, dt, false);
    pos.y = height(pos.x,pos.z,pos.y);
    const travel = Math.hypot(pos.x - previous.x, pos.z - previous.z);
    rig.update(
      dt,
      Math.min(3.5, travel / Math.max(dt, 0.001)),
      alert,
      attacking,
      pos,
      listener,
      camera,
    );
    // Frames 12–17 of the 30 Hz clip: the left knuckles sweep out and retract.
    // Contact is against the player's vertical capsule, once per swing.
    if (
      attacking &&
      !connected &&
      rig.punch.time >= 12 / 30 &&
      rig.punch.time <= 17 / 30
    ) {
      fist.getWorldPosition(hand);
      const y = T.MathUtils.clamp(hand.y, listener.y + 0.22, listener.y + 1.2);
      if (
        (hand.x - listener.x) ** 2 +
          (hand.z - listener.z) ** 2 +
          (hand.y - y) ** 2 <
        0.43 ** 2
      ) {
        connected = true;
        visitorSound("stomp", hand, listener, camera);
        return "hit";
      }
    }
  }
  return {
    root,
    update,
    squash,
    get state() {
      return state;
    },
    get stomps() {
      return stomps;
    },
    get moving() {
      return (
        root.visible &&
        state !== "defeated" &&
        (state === "arrival" || (squash.active ? squash.moving : near))
      );
    },
  };
}
