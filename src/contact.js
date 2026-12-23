import {pushOut} from "./regions.js";
import {walls} from "./palaceFloor.js";
import {Vector3} from "three";

// A damped angular response on the visual model leaves the feet and camera anchored.
export function body(root, model, radius, head) {
  const tilt = new Vector3(), rate = new Vector3();
  let cooldown = 0;
  function bump(x,z,speed) {
    if (speed < .65 || cooldown > 0) return;
    cooldown = .26;
    rate.set(x,0,z).multiplyScalar(Math.min(3.4,speed*.95));
  }
  function settle(dt) {
    cooldown -= dt;
    rate.addScaledVector(tilt,-185*dt).multiplyScalar(Math.exp(-16*dt));
    tilt.addScaledVector(rate,dt);
    const c = Math.cos(root.rotation.y), s = Math.sin(root.rotation.y);
    model.rotation.x = tilt.x*s + tilt.z*c;
    model.rotation.z = tilt.z*s - tilt.x*c;
  }
  return {position:root.position,radius,head,bump,settle};
}

export function resolveWorld(actor,velocity,objects) {
  const p = actor.position;
  walls(p,velocity,actor.radius*.72);
  pushOut(p,velocity,actor.radius*.82);
  for (const ob of objects) {
    if (p.y > ob.y + ob.h || p.y + actor.head < ob.y) continue;
    const dx=p.x-ob.x, dz=p.z-ob.z;
    const radius=ob.r+(ob.tree || ob.signBoard ? actor.radius : actor.radius*.64);
    if (dx*dx+dz*dz >= radius*radius) continue;
    const distance=Math.hypot(dx,dz);
    const nx=distance ? dx/distance : 1, nz=distance ? dz/distance : 0;
    p.x=ob.x+nx*radius;
    p.z=ob.z+nz*radius;
    const approach=-(velocity.x*nx+velocity.z*nz);
    if (approach<=0) continue;
    const impulse=approach*(ob.tree && approach>1 ? 1.14 : 1);
    velocity.x+=nx*impulse;
    velocity.z+=nz*impulse;
    if (ob.tree) actor.bump(nx,nz,approach);
  }
}

export function collide(player,velocity,visitor,walking,objects,dt,settlePlayer=true) {
  const a=player.position,b=visitor.position;
  // Recheck the world after pair separation so a trunk can brace either body.
  for (let pass=0;pass<8;pass++) {
    resolveWorld(player,velocity,objects);
    resolveWorld(visitor,walking,objects);
    if (a.y >= b.y+visitor.head) break;
    const dx=a.x-b.x,dz=a.z-b.z;
    const gap=Math.max(0,a.y-b.y-.94,b.y-a.y-.94);
    const radius=player.radius+visitor.radius;
    const distance=Math.hypot(dx,dz);
    if (distance*distance+gap*gap>=radius*radius) break;
    const nx=distance ? dx/distance : 1,nz=distance ? dz/distance : 0;
    const overlap=Math.sqrt(radius*radius-gap*gap)-distance;
    const approach=(walking.x-velocity.x)*nx+(walking.z-velocity.z)*nz;
    const impulse=Math.max(0,approach)*(approach>1 ? 1.18 : 1);
    a.x+=nx*overlap*.4;
    a.z+=nz*overlap*.4;
    b.x-=nx*overlap*.6;
    b.z-=nz*overlap*.6;
    velocity.x+=nx*impulse*.4;
    velocity.z+=nz*impulse*.4;
    walking.x-=nx*impulse*.6;
    walking.z-=nz*impulse*.6;
    player.bump(nx,nz,approach);
    visitor.bump(-nx,-nz,approach);
  }
  resolveWorld(player,velocity,objects);
  resolveWorld(visitor,walking,objects);
  if (settlePlayer) player.settle(dt);
  visitor.settle(dt);
}

// A recovering visitor is anchored. Expand its exclusion radius gradually,
// gently clearing space if the player is still standing on the pancake.
export function recoverContact(player, velocity, visitor, solidity, objects, dt, settlePlayer=true) {
  const a=player.position, b=visitor.position;
  const dx=a.x-b.x, dz=a.z-b.z;
  const distance=Math.hypot(dx,dz);
  const limit=solidity*(player.radius+visitor.radius);
  if (distance<limit && a.y<b.y+visitor.head*solidity) {
    const nx=distance ? dx/distance : 0, nz=distance ? dz/distance : 1;
    a.x=b.x+nx*limit;
    a.z=b.z+nz*limit;
    const inward=Math.min(0,nx*velocity.x+nz*velocity.z);
    velocity.x-=nx*inward;
    velocity.z-=nz*inward;
  }
  resolveWorld(player,velocity,objects);
  if (settlePlayer) player.settle(dt);
  visitor.settle(dt);
}
