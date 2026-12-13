import {height} from "./palaceFloor.js";
import {arrivalMotion} from "./arrival.js";
import {landsOnHead, squashMotion} from "./stomp.js";
import {body, collide, recoverContact, resolveWorld} from "./contact.js";
import {step, contact, visitorSound} from "./footsteps.js";
import * as T from "three";
import {rng} from "./land.js";

export function meadowWalker(scene, instrument, gltf, camera, listener, routeTrees = []) {
  const walker = new T.Group();
  walker.scale.setScalar(.82);
  walker.add(gltf.scene);
  const squash = squashMotion(scene,instrument,walker,gltf.scene);
  scene.add(walker);
  const materials = new Set();
  gltf.scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.castShadow = mesh.receiveShadow = true;
    for (const material of [].concat(mesh.material)) {
      instrument(material,"visitor");
      materials.add(material);
    }
  });

  const clip = gltf.animations[0].clone();
  const hips = clip.tracks.find(track => track.name === "Hips.position");
  const last = hips.values.length - 3;
  const stride = hips.values[last+2] - hips.values[2];
  // Route the authored forward travel along the path, retaining pelvic sway and lift.
  for (let i=0; i<hips.times.length; i++) {
    hips.values[i*3+2] -= stride * hips.times[i] / clip.duration;
  }
  const mixer = new T.AnimationMixer(gltf.scene);
  const walk = mixer.clipAction(clip).play();
  const contacts = [.35,.85];
  const path = new T.CatmullRomCurve3(
    [[-1.4,-5.3],[-3.2,-7.4],[-2,-10],[1.8,-10.5],[4.4,-9.2],[4.8,-5.9],[2,-4.4]]
      .map(([x,z]) => new T.Vector3(x,0,z)), true);
  const p = new T.Vector3(), tangent = new T.Vector3();
  const distancePerSecond = stride * walker.scale.x / clip.duration;
  const length = path.getLength();
  let distance = 0;
  const visitor = body(walker,gltf.scene,.54,1.55);
  const velocity = new T.Vector3();
  const pos = walker.position;
  path.getPointAt(0,pos);
  pos.y=height(pos.x,pos.z,pos.y);
  path.getTangentAt(0,tangent);
  walker.rotation.y=Math.atan2(tangent.x,tangent.z);
  velocity.copy(tangent).multiplyScalar(distancePerSecond);
  mixer.update(0);
  const previous = new T.Vector3();
  // Keep the opening patrol. After passing it, reuse the same rig and rotate
  // a rigid copy of the walk loop so the visitor crosses the new line of travel.
  const random = rng(12749);
  const view = new T.Frustum(), viewProjection = new T.Matrix4();
  const bounds = new T.Sphere(new T.Vector3(),1.65);
  const route = new T.Matrix4();
  const center = new T.Vector3();
  const probe = new T.Vector3();
  let checkIn = 0, unseen = 0, arrival = 1;
  function clearLoop(objects) {
    for (let i=0; i<20; i++) {
      path.getPointAt(i/20,probe).applyMatrix4(route);
      const blocked = o => (probe.x-o.x)**2+(probe.z-o.z)**2 < (o.r+1.35)**2;
      if (routeTrees.some(blocked) || objects.some(blocked)) return false;
      if (Math.abs(height(probe.x,probe.z)-center.y)>1.55) return false;
    }
    return true;
  }
  const popIn = arrivalMotion(walker,gltf.scene,materials);
  function encounters(dt,motion,objects) {
    if (arrival < 1) {
      arrival = Math.min(1,arrival+dt/1.05);
      popIn(arrival);
    }
    checkIn -= dt;
    if (checkIn>0) return;
    checkIn = .25;
    const speed = Math.hypot(motion.x,motion.z);
    const dx=pos.x-listener.x, dz=pos.z-listener.z;
    if (speed<1.4 || dx*dx+dz*dz<14*14 || dx*motion.x+dz*motion.z>0) {
      unseen=0;
      return;
    }
    view.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    bounds.center.copy(pos).y+=.8;
    if (view.intersectsSphere(bounds)) {
      unseen=0;
      return;
    }
    if (++unseen<3) return;
    const fx=motion.x/speed, fz=motion.z/speed;
    for (let i=0;i<5;i++) {
      const ahead=23+random()*8, side=random()*5-2.5;
      center.set(listener.x+fx*ahead-fz*side,0,listener.z+fz*ahead+fx*side);
      center.y=height(center.x,center.z);
      const yaw=Math.atan2(fx,fz)+(random()-.5)*1.25;
      const c=Math.cos(yaw), s=Math.sin(yaw);
      // The local loop is centred near (1,-7.5). Reverse its approach at random.
      const sign=random()<.5 ? -1 : 1;
      const a=c*sign, b=-s*sign;
      route.set(a,0,s,center.x-a+7.5*s, 0,1,0,0, b,0,c,center.z-b+7.5*c, 0,0,0,1);
      if (!clearLoop(objects)) continue;
      const phase=.17+random()*.09;
      distance=length*phase;
      path.getPointAt(phase,pos).applyMatrix4(route);
      pos.y=height(pos.x,pos.z,pos.y);
      path.getTangentAt(phase,tangent).transformDirection(route);
      walker.rotation.y=Math.atan2(tangent.x,tangent.z);
      velocity.copy(tangent).multiplyScalar(distancePerSecond);
      activeRoute.copy(route);
      arrival=0;
      popIn(0);
      unseen=0;
      checkIn=3;
      return;
    }
    // All candidates were blocked. Keep the existing path until the next check.
    checkIn=.75;
  }
  const activeRoute = new T.Matrix4();
  function update(dt,player,playerVelocity,objects,start,animationDt) {
    if (squash.active) {
      // Test foot overlap against the widened pancake and the local slope.
      const feet=player.position;
      const radius=visitor.radius*1.35+player.radius;
      const occupied=(feet.x-pos.x)**2+(feet.z-pos.z)**2 <= radius*radius &&
        feet.y <= height(feet.x,feet.z)+.12;
      if (squash.advance(animationDt,occupied)) visitorSound("spring",pos,listener,camera);
      recoverContact(player,playerVelocity,visitor,squash.solidity,objects,dt);
      return false;
    }
    encounters(dt,playerVelocity,objects);
    previous.copy(pos);
    path.getPointAt(distance/length,p).applyMatrix4(activeRoute);
    if (Math.hypot(pos.x-p.x,pos.z-p.z)<.85) {
      distance=(distance+dt*distancePerSecond)%length;
    }
    path.getPointAt(((distance+.56)%length)/length,p).applyMatrix4(activeRoute);
    tangent.set(p.x-pos.x,0,p.z-pos.z).normalize();
    // Yield to the player and steer around them when the route is occupied.
    const dx=listener.x-pos.x,dz=listener.z-pos.z;
    const ahead=dx*tangent.x+dz*tangent.z;
    const side=dx*tangent.z-dz*tangent.x;
    if (listener.y-pos.y<.4 && ahead>0 && ahead<1.65 && Math.abs(side)<.94) {
      const avoid=(side<0?1:-1)*(1.65-ahead)*1.6;
      tangent.set(tangent.x+avoid*tangent.z,0,tangent.z-avoid*tangent.x).normalize();
    }
    const yaw=Math.atan2(tangent.x,tangent.z)-walker.rotation.y;
    walker.rotation.y+=Math.atan2(Math.sin(yaw),Math.cos(yaw))*(1-Math.exp(-7*dt));
    velocity.lerp(tangent.multiplyScalar(distancePerSecond),1-Math.exp(-6*dt));
    pos.addScaledVector(velocity,dt);
    resolveWorld(visitor,velocity,objects);
    pos.y=height(pos.x,pos.z,pos.y);
    if (landsOnHead(start,player.position,previous,pos,visitor.head)) {
      player.position.y=pos.y+visitor.head;
      velocity.set(0,0,0);
      squash.start();
      visitorSound("stomp",pos,listener,camera);
      recoverContact(player,playerVelocity,visitor,0,objects,dt);
      return true;
    }
    collide(player,playerVelocity,visitor,velocity,objects,dt);
    pos.y=height(pos.x,pos.z,pos.y);
    walk.timeScale=T.MathUtils.clamp(velocity.length()/distancePerSecond,0,1.3);
    const before = walk.time;
    mixer.update(dt);
    if (arrival===1 && contact(walk,before,contacts)>=0) step(walker.position,listener,camera,.78,0);
  }

  update.squash = squash;
  update.body = visitor;
  return update;
}
