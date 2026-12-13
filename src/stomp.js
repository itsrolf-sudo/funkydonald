import {height,normal} from "./palaceFloor.js";
import * as T from "three";
import {rng} from "./land.js";

const crush = .145;
const rise = crush + 3;
const duration = rise + 1.16;
const flat = .044;
const smooth = T.MathUtils.smoothstep;
const up = new T.Vector3(0,1,0);

// Each lobe starts at rest and has zero velocity at the next turning point.
const springs = [
  [0,flat], [.27,1.23], [.43,.84], [.59,1.105],
  [.735,.943], [.88,1.032], [1.02,.988], [1.16,1],
];
function inflation(time) {
  for (let i=1; i<springs.length; i++) {
    const [end,to]=springs[i];
    if (time>end) continue;
    const [start,from]=springs[i-1];
    return T.MathUtils.lerp(from,to,smooth(time,start,end));
  }
  return 1;
}

// Test the relative sweep across the crown, including travel during the substep.
const stompRadius = .75; // Include landings where only the edge of a foot overlaps the crown.
export function landsOnHead(start, end, previous, current, top, size=1) {
  const above=start.y-previous.y-top;
  const below=current.y+top-end.y;
  if (end.y>=start.y || above<0 || below<0 || above+below<=0) return false;
  const f=above/(above+below);
  const dx=T.MathUtils.lerp(start.x-previous.x,end.x-current.x,f);
  const dz=T.MathUtils.lerp(start.z-previous.z,end.z-current.z,f);
  return dx*dx+dz*dz <= (stompRadius*size)**2;
}

function grassBurst(scene,instrument) {
  const random=rng(750);
  const chips=new T.InstancedMesh(new T.OctahedronGeometry(1),
    instrument(new T.MeshStandardMaterial({roughness:.94})),22);
  const chip=new T.Object3D();
  const paths=[];
  for (let i=0;i<chips.count;i++) {
    const angle=i*2.4;
    paths.push({x:Math.sin(angle),z:Math.cos(angle),
      lift:.08+.24*random(), travel:.28+.52*random(), life:.27+.22*random()});
    chips.setColorAt(i,new T.Color([0xd5af57,0x889329,0xb7b64b][i%3]));
  }
  chips.visible=false;
  chips.frustumCulled=false;
  scene.add(chips);
  return (pos,time)=>{
    chips.visible=time>=0 && time<.49;
    if (!chips.visible) return;
    paths.forEach(({x,z,lift,travel,life},i)=>{
      const t=Math.min(1,time/life);
      const radius=.46+travel*t*(2-t);
      const px=pos.x+x*radius,pz=pos.z+z*radius;
      chip.position.set(px,height(px,pz)+.04+lift*4*t*(1-t),pz);
      chip.rotation.set(t*8,i,t*6+i);
      const size=1-smooth(t,.45,1);
      chip.scale.set(.012*size,.047*size,.008*size);
      chip.updateMatrix();
      chips.setMatrixAt(i,chip.matrix);
    });
    chips.instanceMatrix.needsUpdate=true;
  };
}

export function squashMotion(scene,instrument,walker,model) {
  const burst=grassBurst(scene,instrument);
  const scale=walker.scale.x;
  const original=new T.Quaternion(), slope=new T.Quaternion();
  const wobble=new T.Quaternion(), angles=new T.Euler();
  const head=model.getObjectByName("Head");
  const restHead=new T.Quaternion();
  let time=duration, yaw=0, final=false;
  return {
    get active(){return time<duration;},
    get moving(){return time<crush || (time>rise && time<duration);},
    get pressure(){return 1-Math.min(1,walker.scale.y/scale);},
    get solidity(){return smooth(time-rise,0,.26);},
    get settled(){return final && time>=.68;},
    reset(){
      time=duration;
      final=false;
      walker.scale.setScalar(scale);
      walker.rotation.set(0,0,0);
      head.quaternion.copy(restHead);
    },
    start(defeat=false){
      final=defeat;
      time=0;
      yaw=walker.rotation.y;
      original.copy(walker.quaternion);
      restHead.copy(head.quaternion);
      slope.setFromUnitVectors(up,normal(walker.position.x,walker.position.z));
    },
    advance(dt,occupied){
      const previous=time;
      // Hold at the end of the three-second rest without accumulating catch-up time.
      const hold=(final || occupied) && time<=rise;
      if (hold && time===rise) return false;
      time=Math.min(hold ? rise : duration,time+dt);
      const recovery=Math.max(0,time-rise);
      const compress=smooth(time,0,crush);
      const vertical=time<rise ? 1-(1-flat)*compress : inflation(recovery);
      const spread=1-vertical;
      const recoil=Math.max(0,time-crush);
      const ripple=Math.sin(recoil*33)*Math.exp(-recoil*13)*.08;
      const sway=Math.sin(recovery*21)*Math.exp(-recovery*3.6)*(1-smooth(recovery,.8,1.16));
      const extra=final ? .18*compress + .14*ripple : 0;
      walker.scale.set(1+.38*spread+ripple+extra,vertical,1+.27*spread-ripple+extra).multiplyScalar(scale);
      walker.quaternion.identity().slerp(slope,Math.max(0,spread)).multiply(original);
      angles.set(.052*sway,0,-.095*sway);
      walker.quaternion.multiply(wobble.setFromEuler(angles));
      head.quaternion.copy(restHead).multiply(wobble.setFromAxisAngle(up,.18*sway));
      burst(walker.position,time-crush+.035);
      if (time===duration) {
        walker.scale.setScalar(scale);
        walker.rotation.set(0,yaw,0);
        head.quaternion.copy(restHead);
      }
      return previous <= rise && time > rise && time < duration;
    }
  };
}
