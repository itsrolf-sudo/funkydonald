import {architecturalNight} from "./architecture.js";
import * as T from "three";
import { audioContext } from "./footsteps.js";
import { district } from "./regions.js";
import { rng } from "./land.js";

export function cue(type) {
  const ac = audioContext();
  if (!ac || ac.state !== "running") return;
  const notes =
    type === "alert"
      ? [294, 277, 185]
      : type === "flash"
        ? [93, 55]
        : [523, 659, 784, 1046];
  notes.forEach((f, i) => {
    const v = ac.createGain(),
      o = ac.createOscillator(),
      at = ac.currentTime + i * 0.093;
    o.type = type === "alert" ? "triangle" : "sine";
    o.frequency.value = f;
    v.gain.setValueAtTime(0, at);
    v.gain.linearRampToValueAtTime(0.082, at + 0.01);
    v.gain.exponentialRampToValueAtTime(0.00001, at + 0.66);
    o.connect(v).connect(ac.destination);
    o.start(at);
    o.stop(at + 0.72);
  });
}
function shower(count, kind) {
  const g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry());
  const data = [],
    r = rng(777);
  for (let i = 0; i < count; i++) data.push(r(), r(), r(), r());
  g.setAttribute(
    "seed",
    new T.InstancedBufferAttribute(new Float32Array(data), 4),
  );
  g.instanceCount = count;
  const time = { value: 0 },
    uniforms = { time };
  const m = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `
 attribute vec4 seed;
 varying vec2 v;varying float bright;
 uniform float time;
 void main(){
   v=uv;float t=time*(.73+.54*seed.w);
   vec3 p=position;
   float phi=seed.z*36.+t*2.7;
   bright=.65+.35*abs(cos(phi));
   ${
     kind === "paper"
       ? `
   p.xy*=vec2(.31,.43);
   p.yz=mat2(cos(phi),sin(phi),-sin(phi),cos(phi))*p.yz;
   p.xz=mat2(cos(phi*.7),sin(phi*.7),-sin(phi*.7),cos(phi*.7))*p.xz;
   p+=vec3((seed.x-.5)*80.+sin(phi*.5)*2.,fract(seed.y-t*.148)*33.,(seed.z-.5)*74.+cos(phi));
   `
       : kind === "rain"
         ? `
   p.xy*=vec2(.012,.63);p.x+=p.y*.17;
   p+=vec3((seed.x-.5)*23.,fract(seed.y-t*1.6)*18.-2.,(seed.z-.5)*23.);
   `
         : `
   p.xy*=vec2(.047,.16);p.z*=.16;
   p+=vec3((seed.x-.5)*12.,fract(seed.y-t*.25)*7.,(seed.z-.5)*11.);
   p.x+=sin(phi);
   `
   }
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `varying vec2 v;varying float bright;
 void main(){${
   kind === "paper"
     ? `
   float ink=step(.09,v.x)*step(v.x,.9)*step(.13,v.y)*step(v.y,.84)*step(.34,fract(v.y*11.));
   gl_FragColor=vec4(mix(vec3(1.2,1.11,.9)*bright,vec3(.01),ink),1.);
 `
     : kind === "rain"
       ? "gl_FragColor=vec4(.52,.63,.87,.32*bright);"
       : "gl_FragColor=vec4(2.,1.05,.035,1.);"
 }}`,
    transparent: kind === "rain",
    depthWrite: kind !== "rain",
  });
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.onBeforeRender = () => {
    time.value = mesh.userData.time;
  };
  return mesh;
}
function fireworks() {
  const v = [],
    r = rng(7878);
  for (let k = 0; k < 9; k++)
    for (let i = 0; i < 116; i++) v.push(k, r(), r(), r());
  const g = new T.BufferGeometry();
  g.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array((v.length / 4) * 3), 3),
  );
  g.setAttribute("seed", new T.Float32BufferAttribute(v, 4));
  const m = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
   uniform float clock;attribute vec4 seed;varying vec3 tint;
   void main(){
     float k=seed.x,f=fract(clock*.48+k*.39),a=seed.y*6.283,h=seed.z*2.-1.,l=sqrt(max(0.,1.-h*h));
     vec3 p=vec3(53.+k*9.,19.+13.*sin(k*41.),34.+8.*sin(k*17.));
     p+=vec3(l*cos(a),h,l*sin(a))*sqrt(f)*(4.+6.*seed.w);p.y-=7.*f*f;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=(1.-f)*6.;
     tint=(1.-f)*mix(vec3(4.,1.7,.15),vec3(.24,1.68,4.),step(.5,sin(k*38.)));
   }`,
    fragmentShader: `varying vec3 tint; void main(){ gl_FragColor=vec4(tint,1.-smoothstep(.1,.5,length(gl_PointCoord-.5))); }`,
  });
  const mesh = new T.Points(g, m);
  mesh.frustumCulled = false;
  return mesh;
}
export function weatherSystem(scene, csm) {
  const weather = new T.Vector3(),
    papers = shower(1840, "paper"),
    rain = shower(830, "rain"),
    party = shower(460, "party"),
    show = fireworks();
  scene.add(papers, rain, party, show);
  show.visible = false;
  const ambient = scene.children.find((q) => q.isHemisphereLight);
  let thunder = false;
  function update(t, p, s) {
    const home = district(p.x, p.z) === 1,
      inside =
        s.underground ||
        (home && p.x >= 32 && p.x <= 76 && p.z >= 51 && p.z <= 77) ||
        (p.x > 39 && p.x < 73 && p.z > -118 && p.z < -98);
    const night = T.MathUtils.smoothstep(-Math.cos(t * 0.011), 0.14, 0.88);
    architecturalNight(night);
    const wet =
      home && !s.ending
        ? T.MathUtils.smoothstep(-Math.cos(t * 0.042), 0.49, 0.87)
        : 0;
    const flash = wet > 0.5 && t % 9.3 < 0.17;
    if (flash && !thunder) cue("flash");
    thunder = flash;
    weather.set(
      s.underground ? 0 : s.ending ? 0.65 : night * (inside ? 0.27 : 1),
      inside ? 0 : wet,
      flash ? 0.76 : 0,
    );
    for (const l of csm.lights)
      l.intensity = 4.2 * (1 - 0.48 * weather.x - 0.43 * weather.y);
    ambient.intensity = s.underground ? 2.75 : inside ? 1.44 : 0.89;
    rain.visible = weather.y > 0.16;
    rain.position.copy(p);
    rain.userData.time = t;
    papers.visible = s.paper > 0 && !s.underground;
    papers.position.set(
      s.news > 0 || (s.chapter === 1 && p.z < -82) ? 60 : p.x,
      1,
      s.news > 0 || (s.chapter === 1 && p.z < -82) ? -109 : p.z,
    );
    papers.userData.time = t;
    party.visible = s.news > 3.9;
    party.position.set(56, 2, -110);
    party.userData.time = t;
    show.visible = s.ending > 0;
    if (show.visible) show.material.uniforms.clock.value = t;
  }
  return { weather, update };
}
