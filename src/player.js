import {walkable,obstruction} from "./regions.js";
import {surfaceAt} from "./riverbed.js";
import {body} from "./contact.js";
import {step, contact} from "./footsteps.js";
import * as T from "three";
import {solidAt,bridgePitch} from "./bridgeFloor.js";
import { height as floorAt, normal as slopeAt } from "./palaceFloor.js";
const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const characterScale = 0.8;
export const focusHeight = 0.94 * characterScale;
export function character(scene, instrument, gltf, camera, obstacles, onPunch) {
  const root = new T.Group(),
    model = gltf.scene;
  const effects={vault:false,dash:0,dance:0,double:false,immune:false,slow:0};
  const height=(x,z)=>walkable(x,z,root.position.y,floorAt(x,z,root.position.y)), normal=(x,z)=>root.position.y< -5 ? v3(0,1,0):slopeAt(x,z,root.position.y);
  let extra=false;
  model.scale.multiplyScalar(characterScale);
  root.add(model);
  scene.add(root);
  root.rotation.y = Math.PI;
  model.traverse((o) => {
    if (o.isMesh) {
      o.frustumCulled = false;
      o.castShadow = o.receiveShadow = true;
      for (const mat of [].concat(o.material)) instrument(mat, "character");
    }
  });
  const mixer = new T.AnimationMixer(model),
    hips = model.getObjectByName("Hips"),
    hipRest = hips.position.clone();
  // Horizontal travel from each authored hip track becomes controller motion.
  // Keep all original files intact and extract in-place runtime copies.
  const copy = (i, name) => {
    const c = gltf.animations[i].clone();
    c.name = name;
    for (const tr of c.tracks) {
      if (tr.name === "Hips.position")
        for (let j = 0; j < tr.values.length; j += 3) {
          tr.values[j] = hipRest.x;
          tr.values[j + 2] = hipRest.z;
        }
    }
    // The idle clip lifts the pelvis and curls the webbed toes. Keep its
    // upper-body motion while the terrain solver controls the standing legs.
    if (name === "Idle") {
      c.tracks = c.tracks.filter(track =>
        !/^(Hips|(?:Left|Right)(?:UpLeg|Leg|Foot|ToeBase))\./.test(track.name)
      );
    }
    return c;
  };
  const gait = mixer.clipAction(copy(1, "Walking")),
    jump = mixer.clipAction(copy(0, "Jumping")),
    idle = mixer.clipAction(copy(2, "Idle"));
  jump.timeScale = .74;
  jump.loop = T.LoopOnce;
  jump.clampWhenFinished = true;
  let active = null;
  function animate(action) {
    if (active === action) return;
    action.reset().setEffectiveWeight(1).fadeIn(0.18).play();
    if (active) active.fadeOut(0.2);
    active = action;
  }
  const legs = ["Left", "Right"].map((side) =>
    ["UpLeg", "Leg", "Foot", "ToeBase"].map((n) =>
      model.getObjectByName(side + n),
    ),
  );
  root.updateMatrixWorld(true);
  const rests = new Map(legs.map(([, , foot]) => [foot, {
    ankle: root.worldToLocal(foot.getWorldPosition(v3())),
    rotation: root.getWorldQuaternion(new T.Quaternion()).invert().multiply(foot.getWorldQuaternion(new T.Quaternion()))
  }]));
  let stance = 0;
  const originals = new Map(),
    q0 = new T.Quaternion(),
    qp = new T.Quaternion();
  function orient(bone, a, b) {
    if (a.lengthSq() < 0.000001 || b.lengthSq() < 0.000001) return;
    q0.setFromUnitVectors(a.normalize(), b.normalize());
    bone.parent.getWorldQuaternion(qp);
    q0.premultiply(qp.clone().invert()).multiply(qp);
    bone.quaternion.premultiply(q0);
    bone.updateWorldMatrix(false, true);
  }
  function placeFeet() {
    // Lower the pelvis on cross-slopes so the downhill leg can reach its sole target.
    let drop = 0;
    for (const {ankle} of rests.values()) {
      const point = root.localToWorld(ankle.clone());
      drop = Math.min(drop, height(point.x, point.z) - root.position.y);
    }
    model.position.y = stance * (Math.max(-0.16, drop) - 0.012);
    root.updateMatrixWorld(true);
    for (const [upper, lower, foot, toe] of legs) {
      if (!upper || !lower || !foot || !toe) continue;
      const hip = upper.getWorldPosition(v3()),
        knee = lower.getWorldPosition(v3()),
        ankle = foot.getWorldPosition(v3()),
        toePos = toe.getWorldPosition(v3());
      // Keep the authored lift in swing, adding local ground variation under each foot.
      const variation =
        height(ankle.x, ankle.z) - height(root.position.x, root.position.z);
      const floor = Math.max(
        variation,
        height(toePos.x, toePos.z) + 0.008 - toePos.y,
      );
      const delta = T.MathUtils.clamp(floor, -0.11, 0.24);
      const goal = ankle.clone().add(v3(0, delta, 0));
      const rest = rests.get(foot);
      const planted = root.localToWorld(rest.ankle.clone());
      planted.y = height(planted.x, planted.z) + rest.ankle.y;
      goal.lerp(planted, stance);
      const axis = goal.clone().sub(hip),
        l1 = hip.distanceTo(knee),
        l2 = knee.distanceTo(ankle);
      const dist = T.MathUtils.clamp(
        axis.length(),
        Math.abs(l1 - l2) + 0.0001,
        l1 + l2 - 0.0001,
      );
      axis.normalize();
      const bend = knee.clone().sub(hip);
      bend.addScaledVector(axis, -bend.dot(axis)).normalize();
      const along = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
      const targetKnee = hip
        .clone()
        .addScaledVector(axis, along)
        .addScaledVector(bend, Math.sqrt(Math.max(0, l1 * l1 - along * along)));
      [upper, lower, foot].forEach((b) =>
        originals.set(b, b.quaternion.clone()),
      );
      orient(upper, knee.clone().sub(hip), targetKnee.clone().sub(hip));
      const newKnee = lower.getWorldPosition(v3());
      orient(
        lower,
        foot.getWorldPosition(v3()).sub(newKnee),
        goal.clone().sub(newKnee),
      );
      const forward = toe
          .getWorldPosition(v3())
          .sub(foot.getWorldPosition(v3())),
        n = normal(ankle.x, ankle.z),
        flat = forward.clone().addScaledVector(n, -forward.dot(n));
      const plant =
        1 -
        T.MathUtils.smoothstep(
          toePos.y - height(toePos.x, toePos.z),
          0.08,
          0.23,
        );
      orient(foot, forward.clone(), forward.lerp(flat, plant * 0.82));
      if (stance > 0) {
        const tilt = new T.Quaternion().setFromUnitVectors(v3(0,1,0), normal(planted.x, planted.z));
        const target = tilt.multiply(root.quaternion).multiply(rest.rotation);
        foot.quaternion.slerp(foot.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(target), stance);
      }
    }
  }
  let sprintBlend = 0;
  const input = new Set(),
    velocity = v3(),
    focus = v3(),
    desired = v3(),
    dir = v3();
  let orbit = 0,
    pitch = 0.005,
    distance = 4.6,
    air = 0,
    vy = 0,
    grounded = true,
    camRadius = distance,
    turn = 0,
    queuedJump = false;
  let axisX = 0,
    axisY = 0;
  const impactPoint = v3();
  let stompView = 0, combatView = 0, grade = 0;
  const recoil=v3(), baseScale=model.scale.clone();
  let hitAge=2, rebounds=0;
  let collider;
  function reset() {
    hitAge=2; rebounds=0;
    collider = body(root,model,.32,1.51);
    input.clear();
    velocity.set(0, 0, 0);
    sprintBlend = 0;
    root.position.set(0, height(0, 0), 0);
    root.rotation.set(0, Math.PI, 0);
    orbit = 0;
    pitch = 0.005;
    distance = 4.6;
    camRadius = distance;
    stompView = combatView = 0;
    air = 0;
    vy = 0;
    grounded = true;
    queuedJump = false;
    for (const [bone, q] of originals) bone.quaternion.copy(q);
    originals.clear();
    mixer.stopAllAction();
    active = idle.reset().setEffectiveWeight(1).play();
    mixer.update(0);
    model.rotation.set(0, 0, 0);
    focus.copy(root.position).y += focusHeight;
    updateCamera(1, true);
    turn = Math.PI;
    stance = 1;
    placeFeet();
  }
  function updateCamera(dt, instant = false) {
    desired.copy(root.position);
    const lift = Math.min(2.5,Math.max(0,air));
    desired.y += focusHeight - lift*.48;
    desired.y = Math.max(desired.y, surfaceAt(desired.x,desired.z)+.46);
    focus.lerp(desired, instant ? 1 : 1 - Math.exp(-dt * 10));
    // Leave room for both silhouettes on the rebound, then reveal the grass below.
    grade = instant ? 0 : T.MathUtils.damp(grade,bridgePitch(root.position,orbit),8,dt);
    const followPitch = Math.min(1.35,pitch + grade + lift*.055 + combatView*.59 +
      stompView*.32*(1-T.MathUtils.smoothstep(lift,0,1.65)));
    dir.set(
      Math.sin(orbit) * Math.cos(followPitch),
      Math.sin(followPitch),
      Math.cos(orbit) * Math.cos(followPitch),
    );
    // Looking up used to drive the boom into the pavement, forcing the view
    // back to horizontal. At the two tall landmarks allow an over-the-head
    // look toward the lantern, dome or skylight on a deliberate upward drag.
    const civicEdge=Math.max(Math.abs(focus.x-100)-21, Math.abs(focus.z+118)-31);
    const gaze=(1-T.MathUtils.smoothstep(civicEdge,0,4))*
      T.MathUtils.smoothstep(-followPitch,.11,.74);
    const framing = (root.position.y< -5?3.4:distance) + lift*.91 + stompView*.46 + combatView*.85;
    let allowed = framing;
    const all = obstacles();
    for (let d = 0.18; d <= framing; d += 0.14) {
      const x = focus.x + dir.x * d,
        y = focus.y + dir.y * d,
        z = focus.z + dir.z * d;
      if (
        (effects.vault && y > -4.22) || obstruction(x,y,z) || solidAt(x,y,z) || y < Math.max(height(x, z),surfaceAt(x,z)) + 0.15 ||
        all.some(
          (o) =>
            y >= o.y - 0.1 &&
            y < o.y + o.h + 0.14 &&
            (x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + 0.13) ** 2,
        )
      ) {
        allowed = Math.max(0.36, d - 0.17);
        break;
      }
    }
    camRadius =
      allowed < camRadius
        ? allowed
        : T.MathUtils.lerp(
            camRadius,
            allowed,
            instant ? 1 : 1 - Math.exp(-dt * 6),
          );
    camera.position.copy(focus).addScaledVector(dir, camRadius);
    if (gaze > 0) {
      // Blend from the ordinary clipped follow shot. The final eye remains
      // on the collision-tested side of the wall, above the player's hair.
      const t=1-T.MathUtils.smoothstep(camRadius,.55,2.55);
      camera.position.y+=1.26*t;
      desired.copy(focus).addScaledVector(dir,-t*2.46);
      desired.y=focus.y+.13*t;
      const normalTilt=Math.atan2(desired.y-camera.position.y,
        Math.hypot(desired.x-camera.position.x,desired.z-camera.position.z));
      const tilt=T.MathUtils.lerp(normalTilt,-followPitch*1.64,gaze);
      camera.position.y=T.MathUtils.lerp(camera.position.y,focus.y+1.26,gaze);
      desired.set(-Math.sin(orbit)*Math.cos(tilt), Math.sin(tilt),
        -Math.cos(orbit)*Math.cos(tilt)).add(camera.position);
      camera.lookAt(desired);
      camera.updateMatrixWorld();
      return;
    }
    // Above a compressed camera boom, look over the head instead of through it.
    if(camRadius<2.55){
      const top=1-T.MathUtils.smoothstep(camRadius,.55,2.55);
      camera.position.y+=top*1.26;
      if(effects.vault)camera.position.y=Math.min(-4.23,camera.position.y);
      desired.copy(focus).addScaledVector(dir,-top*2.46);
      desired.y=focus.y+.13*top;
      camera.lookAt(desired);
      camera.updateMatrixWorld();
      return;
    }
    camera.lookAt(focus);
    camera.updateMatrixWorld();
  }
  const contacts = [.15,.40,.65,.90];
  const previousFeet = v3();
  function update(dt, updateVisitor, animationDt = dt, enemy) {
    hitAge+=dt;
    if(hitAge<1+dt) model.scale.copy(baseScale);
    const wasGrounded = grounded;
    for (const [bone, q] of originals) bone.quaternion.copy(q);
    originals.clear();
    const x =
      Number(input.has("KeyD") || input.has("ArrowRight")) -
      Number(input.has("KeyA") || input.has("ArrowLeft")) +
      axisX;
    const f =
      Number(input.has("KeyW") || input.has("ArrowUp")) -
      Number(input.has("KeyS") || input.has("ArrowDown")) +
      axisY;
    const sprint = input.has("ShiftLeft") || input.has("ShiftRight");
    sprintBlend = T.MathUtils.damp(sprintBlend, sprint ? 1 : 0, 12, dt);
    const speed = effects.dash>0 ? 10 : (effects.slow>0?.6:1)*T.MathUtils.lerp(2.7, 3.8 * (f > 0 ? 1.15 : 1), sprintBlend);
    const move = v3(
      x * Math.cos(orbit) - f * Math.sin(orbit),
      0,
      -x * Math.sin(orbit) - f * Math.cos(orbit),
    );
    if(effects.dash>0&&move.lengthSq()<.01)move.set(-Math.sin(orbit),0,-Math.cos(orbit));
    if (move.lengthSq() > 1) move.normalize();
    velocity.lerp(
      move.multiplyScalar(speed),
      1 - Math.exp(-dt * (grounded ? 9 : 4) * T.MathUtils.smoothstep(hitAge,.09,.49)),
    );
    const pos = root.position;
    previousFeet.copy(pos);
    pos.addScaledVector(velocity, dt);
    if(grounded)extra=effects.double;
    if (queuedJump && (grounded||extra)) {
      if(!grounded){extra=false;jump.reset();}
      vy = 6.45;
      grounded = false;
      animate(jump);
    }
    queuedJump = false;

    if (!grounded) {
      vy -= 10.6 * dt;
      pos.y += vy * dt;
      // Keep an executive jump from the top of the coin pile under the vault roof.
      if(effects.vault && pos.y > -5.45){pos.y=-5.45;vy=Math.min(0,vy)}
    }
    const objects=obstacles();
    const visitorStomp = updateVisitor(dt,collider,velocity,objects,previousFeet,animationDt);
    const result=enemy?.update(dt,animationDt,collider,velocity,objects,previousFeet,!grounded && vy<0 && !visitorStomp);
    const stomped=visitorStomp || result==="stomp";
    if(result==="hit" && !effects.immune && !stomped && hitAge>1){
      hitAge=0;
      turn=root.rotation.y;
      rebounds=1;
      recoil.subVectors(pos,enemy.root.position).setY(0).normalize();
      onPunch?.(pos,recoil);
      velocity.multiplyScalar(.2).addScaledVector(recoil,5.75);
      grounded=false;
      vy=3.35;
      animate(jump);
    }
    if (stomped) {
      rebounds=0;
      impactPoint.copy(pos);
      vy = 2.55;
      jump.time = .34;
    }
    const ground = height(pos.x, pos.z);
    if(grounded && pos.y-ground>.32){ grounded=false; vy=0; animate(jump); }
    if (!grounded) {
      air = pos.y - ground;
      if (air <= 0 && vy < 0) {
        air = 0;
        if(rebounds>0){
          rebounds--;
          vy=1.22;
          velocity.multiplyScalar(.62);
          step(pos,pos,camera,1,0);
        }else{
          grounded=true;
          vy=0;
        }
        pos.y = ground;
      }
    } else pos.y = ground;
    const v = velocity.length();
    // Keep the impact heading through both bounces. Only input can steer
    // during recovery, even if residual knockback is still moving Donald.
    if (hitAge < 1.4) {
      if (grounded && move.lengthSq() > .01) turn = Math.atan2(move.x,move.z);
    } else if (v > 0.1 && velocity.dot(move) > 0) {
      turn = Math.atan2(velocity.x, velocity.z);
    }
    let delta = Math.atan2(
      Math.sin(turn - root.rotation.y),
      Math.cos(turn - root.rotation.y),
    );
    root.rotation.y += delta * (1 - Math.exp(-dt * (13 - 2 * sprintBlend)));
    if (grounded) {
      if (v < 0.19) animate(idle);
      else {
        animate(gait);
        // Both speeds use the same authored cycle. Preserve its phase through
        // Shift changes, with a longer stride as speed builds.
        const stride = T.MathUtils.lerp(2.4, 3.1, T.MathUtils.smoothstep(v, 2.7, 4.37));
        gait.timeScale = T.MathUtils.damp(gait.timeScale, Math.max(0.43, v / stride), 12, dt);
      }
    }
    const before = gait.time;
    mixer.update(dt);
    if (grounded && !wasGrounded) {
      step(pos,pos,camera,1.42,0);
    } else if (grounded && active === gait) {
      const foot = contact(gait,before,contacts);
      if (foot >= 0) step(pos,pos,camera,0.75 * (0.72 + 0.32 * sprintBlend),foot%2 ? 1 : -1);
    }
    stance = T.MathUtils.damp(stance, grounded ? 1 - T.MathUtils.smoothstep(v, 0.08, 0.48) : 0, 15, dt);
    if (grounded) placeFeet();
    else model.position.y = 0;
    if(hitAge<1){
      const lean=Math.sin(hitAge*10)*Math.exp(-4.4*hitAge)*.95*(1-T.MathUtils.smoothstep(hitAge,.75,1));
      const yaw=root.rotation.y;
      model.rotation.x+=lean*(recoil.z*Math.cos(yaw)+recoil.x*Math.sin(yaw));
      model.rotation.z-=lean*(recoil.x*Math.cos(yaw)-recoil.z*Math.sin(yaw));
      const stretch=-.24*Math.sin(hitAge*28)*Math.exp(-6*hitAge);
      model.scale.set(1-stretch*.5,1+stretch,1-stretch*.5).multiply(baseScale);
    }
    if(effects.dance>0){
      model.rotation.z+=.29*Math.sin(effects.dance*12);
      model.rotation.y=Math.sin(effects.dance*6)*1.2;
      model.position.y+=.13*Math.abs(Math.sin(effects.dance*12));
    }else model.rotation.y=0;
    // Raise the follow camera as Thomas closes so Donald doesn't hide the windup.
    const fighting=enemy?.root.visible && enemy.state!=="defeated";
    const close=fighting ? 1-T.MathUtils.smoothstep(Math.hypot(pos.x-enemy.root.position.x,pos.z-enemy.root.position.z),2.6,7.5) : 0;
    combatView=T.MathUtils.damp(combatView,close,4,dt);
    const nearby = (updateVisitor.squash?.active || enemy?.state==="squashed" || enemy?.state==="flattening")
      ? 1-T.MathUtils.smoothstep(Math.hypot(pos.x-impactPoint.x,pos.z-impactPoint.z),1.5,4) : 0;
    stompView = T.MathUtils.damp(stompView,nearby,6,dt);
    updateCamera(dt);
    return v;
  }
  reset();
  return {
    root, effects,
    warp(x,y,z,yaw=0,tilt=.13){
      root.position.set(x,y,z);
      velocity.set(0,0,0); vy=air=axisX=axisY=0;
      hitAge=2; rebounds=0; grounded=true;queuedJump=false;input.clear();
      orbit=yaw; pitch=tilt; turn=yaw+Math.PI;
      root.rotation.y=turn;
      updateCamera(0,true);
    },
    input,
    reset,
    update,
    look(dx, dy) {
      orbit -= dx;
      pitch = T.MathUtils.clamp(pitch + dy, -0.93, 1.24);
    },
    zoom(delta) {
      distance = T.MathUtils.clamp(distance + delta, 1.75, 8);
    },
    jump() {
      queuedJump = true;
    },
    release() {
      input.clear();
      axisX = axisY = 0;
      queuedJump = false;
    },
    stick(x, y) {
      axisX = x;
      axisY = y;
    },
    get grounded() { return grounded; },
    get state() {
      return {
        position: root.position.toArray(),
        camera: camera.position.toArray(),
        grounded,
        action: active === gait && velocity.length() >= 2.55 ? "Running" : active.getClip().name,
        speed: velocity.length(),
        pitch,
        orbit,
        air,
      };
    },
  };
}
