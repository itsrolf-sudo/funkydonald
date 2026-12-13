import {surfaceAt} from "./riverbed.js";
import {Vector3} from "three";

let audio;
const samples = [];
const effects = new Map();
function unlock() {
  if (!audio) {
    audio = new AudioContext({latencyHint:"interactive"});
    for (const name of ["stomp","spring","wade","grass-step-1","grass-step-2","grass-step-3"]) {
      fetch(`assets/${name}.wav`)
        .then(response => response.arrayBuffer())
        .then(bytes => audio.decodeAudioData(bytes))
        .then(buffer => name.startsWith("grass-") ? samples.push(buffer) : effects.set(name,buffer))
        .catch(error => console.warn("Sound unavailable",name,error));
    }
  }
  if (audio.state !== "running") audio.resume().catch(() => {});
}
if (typeof window !== "undefined" && window.AudioContext) {
  for (const event of ["keydown","touchend","pointerup","click"]) {
    window.addEventListener(event,unlock,{capture:true,passive:true});
  }
  document.addEventListener("visibilitychange",()=>{
    if (document.hidden) audio?.suspend();
    else if (audio) unlock();
  });
}

const right = new Vector3();
const offset = new Vector3();
let previous = -1;
export function step(position,listener,camera,strength,side) {
  if (!samples.length || audio.state !== "running" || document.hidden) return;
  if(position.y<surfaceAt(position.x,position.z) && effects.has("wade")){
    play(effects.get("wade"),position,listener,camera,strength*.39,.86+Math.random()*.27,side);
    return;
  }
  previous = (previous+1+Math.floor(Math.random()*Math.max(1,samples.length-1)))%samples.length;
  play(samples[previous],position,listener,camera,strength*(.38+Math.random()*.07),
    (position.equals(listener) ? 1.03 : .94) + Math.random()*.11 - .055,side);
}

export function visitorSound(name,position,listener,camera) {
  const buffer = effects.get(name);
  if (!buffer || audio.state !== "running" || document.hidden) return;
  // Keep the pitch sweep locked to the authored recovery peaks.
  const impact = name === "stomp";
  play(buffer,position,listener,camera,impact ? .66 : .32,
    impact ? .98+Math.random()*.04 : 1,0);
}

function play(buffer,position,listener,camera,gain,rate,side) {
  offset.subVectors(position,listener);
  const distance = offset.length();
  if (distance >= 20) return;
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  const volume = audio.createGain();
  volume.gain.value = gain*Math.pow(1-distance/20,2)/(1+distance*.14);
  const pan = audio.createStereoPanner();
  right.setFromMatrixColumn(camera.matrixWorld,0);
  pan.pan.value = distance ? .84*offset.normalize().dot(right) : side*.085;
  source.connect(volume).connect(pan).connect(audio.destination);
  source.start();
}

// Detect a crossing even when a frame spans the clip's loop boundary.
export function contact(action,before,phases) {
  const duration=action.getClip().duration;
  const end=action.time+(action.time<before ? duration : 0);
  return phases.findIndex(phase=>{
    const time=phase*duration;
    return (time<=before ? time+duration : time)<=end;
  });
}

export function coinChime(){
  if(audio?.state!=="running")return;
  for(const [hz,delay] of [[987.77,0],[1480,.068]]){
    const tone=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+delay;
    tone.frequency.value=hz;
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.055,t+.005);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.34);
    tone.connect(gain).connect(audio.destination);
    tone.start(t);
    tone.stop(t+.35);
  }
}
export const audioContext = () => audio;
