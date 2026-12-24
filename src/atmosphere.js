import {civicProbes} from "./civicLight.js";
import * as T from "three";
import { SUN } from "./land.js";
import { residenceProbes, residenceNight } from "./architecture.js";
const screenVS = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const atmosphereFS = `
precision highp sampler3D;
varying vec2 vUv;
uniform sampler3D clouds,detail,roomLight,civicGrid;
uniform float evening;
uniform sampler2D geometryDepth, cloudShadow, nearShadow, farShadow;
uniform mat4 invP,camWorld,nearLight,farLight;
uniform vec3 eye,sun;
uniform vec4 groves[3];
uniform vec2 res;
uniform float uTime,cNear,cFar;
uniform int cloudSteps,airSteps;
float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float linearZ(float d){return cNear*cFar/(cFar-(cFar-cNear)*d);}
vec2 motion(){return vec2(.10,.035)*uTime;}
vec3 cloudUVW(vec3 p){
 vec2 q=(p.xz+motion())/512.+.5;
 float h=(p.y-24.)/94.;
 float stratum=smoothstep(.46,.68,h);
 q+=stratum*.0025*vec2(sin(uTime*.035),cos(uTime*.027)-1.);
 return vec3(q.x,clamp(h,.001,.999),q.y);
}
vec3 field(vec3 p){
 vec3 v=texture(clouds,cloudUVW(p)).rgb;
 if(v.r>.001){float erosion=texture(detail,(p+vec3(motion().x,uTime*.015,motion().y))*.051).r;
   v.r=max(0.,v.r*(1.+(erosion-.5)*.18)-(1.-erosion)*.024);v.g*=.90+.13*erosion;}
 return v;
}
float cloudSun(vec3 p){
 return texture2D(cloudShadow,(p.xz-sun.xz/sun.y*p.y+motion())/512.+.5).r;
}
float readPackedDepth(vec4 c){return dot(c,vec4(.99609375,.0038909912,.00001519918,.0000000596046));}
float groveHaze(vec3 p,vec4 grove){
 vec3 d=(p-grove.xyz)*vec3(1.,1.8,1.)*grove.w;
 float coverage=max(0.,1.-dot(d,d));return coverage*coverage;
}
float nearVisibility(vec3 q){
 vec2 size=vec2(textureSize(nearShadow,0)),xy=q.xy*size-.5;
 ivec2 cell=ivec2(floor(xy));vec2 f=fract(xy);
 vec4 vis=vec4(readPackedDepth(texelFetch(nearShadow,cell,0)),
   readPackedDepth(texelFetch(nearShadow,cell+ivec2(1,0),0)),
   readPackedDepth(texelFetch(nearShadow,cell+ivec2(0,1),0)),
   readPackedDepth(texelFetch(nearShadow,cell+ivec2(1),0)));
 vis=smoothstep(q.z-.00016,q.z+.00004,vis);
 return mix(mix(vis.x,vis.y,f.x),mix(vis.z,vis.w,f.x),f.y);
}
float localShadow(vec3 p){
 vec4 a=nearLight*vec4(p,1.);vec3 q=a.xyz/a.w;
 if(all(lessThan(abs(q.xy-.5),vec2(.494))) && q.z>0. && q.z<1.)
  return nearVisibility(q);
 a=farLight*vec4(p,1.);q=a.xyz/a.w;
 if(all(lessThan(abs(q.xy-.5),vec2(.494))) && q.z>0. && q.z<1.)
  return smoothstep(q.z-.0014,q.z+.0002,readPackedDepth(texture2D(farShadow,q.xy)));
 return 1.;
}
float hg(float mu,float g){return (1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);}
vec3 sky(vec3 rd,float mu){
 float hz=exp(-max(0.,rd.y)*4.1);
 vec3 c=mix(vec3(.057,.129,.232),vec3(.29,.36,.445),hz*.76);
 c+=vec3(.35,.185,.069)*pow(max(mu,0.),72.);
 float disc=smoothstep(cos(.0097),cos(.0081),mu);
 return c+vec3(15.,10.7,5.5)*disc+vec3(1.5,.84,.31)*exp(-acos(clamp(mu,-1.,1.))*37.);
}
void main(){
 vec4 r=invP*vec4(vUv*2.-1.,1.,1.);vec3 view=normalize(r.xyz/r.w);
 vec3 rd=normalize(mat3(camWorld)*view);
 float dep=texture2D(geometryDepth,vUv).r;
 bool openSky=dep>=.999999;
 float end=openSky?2700.:linearZ(dep)/max(.001,-view.z);
 float mu=clamp(dot(rd,sun),-1.,1.);
 float jitter=hash(gl_FragCoord.xy);
 // For a segment wholly inside a building, integrate the local light
 // field. Views through open doors still get the full outdoor atmosphere.
 if(eye.x>79.5 && eye.x<119. && end<41. && eye.y>1.86 && eye.z< -99.8){
   bool hill=eye.z< -127.;
   vec3 origin=hill?vec3(99.,2.,-136.5):vec3(102.,2.,-104.);
   vec3 bound=hill?vec3(19.,3.82,7.14):vec3(7.55,3.56,4.14);
   vec3 start=eye-origin-vec3(0.,bound.y-.065,0.);
   vec3 segment=rd*end;
   vec3 extent=max(abs(start),abs(start+segment));
   if(all(lessThan(extent,bound)) || (hill && extent.x<5.91 && extent.z<6.06 && extent.y<14.61)){
     vec3 glow=vec3(0.);
     // Follow the same local arrival directions as the baked daylight,
     // including the west and east chamber windows on the Hill.
     vec3 axis=hill && abs(start.x)>10.?vec3(sign(start.x)*.82,.478,-.299):hill?vec3(.273,.828,-.489):vec3(.301,.875,-.381);
     float towards=max(0.,dot(rd,axis));
     towards*=towards;
     vec3 shaft=(hill?vec3(1.,.827,.597):vec3(.797,.919,1.))*
       (.00397+.0287*towards*towards*towards)*(1.-evening);
     vec3 lamps=vec3(.0026,.00136,.00062)*(1.+.38*evening);
     vec3 fill=vec3(.0007,.00093,.00115)*(1.-evening);
     for(int i=0;i<6;i++){
       vec3 coord=(eye+segment*((float(i)+jitter)/6.)-vec3(76.,1.75,-148.)).xzy/vec3(48.,66.,20.);
       // Match civicLighting's vertical grid and exclude the floor panels.
       coord.z=min(25.5/36.,coord.z-.5*max(coord.z-16./36.,0.));
       vec4 probe=texture(civicGrid,coord);
       // Fade out of corners blocked from the upper hemisphere.
       // Keep a soft aureole around the brighter shafts while allowing
       // deep shade to separate their projected bars in the trading pit.
       float scatter=probe.a*(.583+.917*probe.a);
       glow+=(lamps*probe.g*probe.g+shaft*scatter+fill*probe.b*probe.b)*(.337+.663*probe.r);
     }
     gl_FragColor=vec4(glow*end/6.,exp(-.00245*end));
     return;
   }
 }
 if(end<48. && eye.y<6.6 && eye.y>.9){
   bool dc=eye.z<0.;
   vec3 cp=eye-(dc?vec3(56.,2.,-108.):vec3(54.,1.,64.));
   vec3 bound=dc?vec3(16.16,2.29,9.12):vec3(21.2,2.56,12.14);
   vec3 start=cp-vec3(0.,bound.y-.04,0.);
   vec3 segment=rd*end;
   if(all(lessThan(max(abs(start),abs(start+segment)),bound))){
     vec3 glow=vec3(0.);
     // Match the baked window direction. Keep the shaft distinct from
     // the lower-contrast halo of the gallery lanterns after sunset.
     float phase=max(0.,mu);
     phase*=phase;
     vec3 shaft=(dc?vec3(1.,.884,.705):vec3(1.,.814,.569))*
        (.00413+.0231*phase*phase*phase)*(1.-evening);
     vec3 lampFog=vec3(.00256,.00156,.00083)*(1.+.44*evening);
     vec3 skyFog=vec3(.0006,.00075,.00093)*(1.-evening);
     for(int i=0;i<6;i++){
       // The last four layers of each half are floor tiles. Keep
       // volumetric scattering in the continuous part of the field.
       vec3 uv=(cp+segment*((float(i)+jitter)/6.)).xzy/vec3(48.,32.,12.)+vec3(.5,.5,0.);
       uv.z=clamp(uv.z,.5/48.,19.5/48.)+(dc?0.:.5);
       vec4 f=texture(roomLight,uv);
       glow+=(lampFog*f.g*f.g+shaft*f.a*(.785+.68*f.a)+skyFog*f.b*f.b)*(.39+.61*f.r);
     }
     gl_FragColor=vec4(glow*end/6.,exp(-.00215*end));
     return;
   }
 }
 float Tair=1.;vec3 L=vec3(0.);
 float cloudA=rd.y>.0001?max(0.,(24.-eye.y)/rd.y):10000.;
 float cloudB=rd.y>.0001?max(0.,(118.-eye.y)/rd.y):10000.;
 if(eye.y>24. && rd.y<-.0001){cloudA=max(0.,(118.-eye.y)/rd.y);cloudB=(24.-eye.y)/rd.y;}
 float airEnd=min(end,min(1450.,cloudA));
 // Exponential spacing resolves the player's contact region and distant valley haze.
 float airPhase=min(24.,hg(mu,.75));
 float canopyPhase=.12+.115*min(60.,hg(mu,.84));
 float nearEnd=min(airEnd,18.);
 float nearFraction=mix(.38,1.,nearEnd/max(airEnd,.001));
 float prev=0.;
 for(int i=0;i<44;i++){
  if(i>=airSteps)break;
  float u=float(i+1)/float(airSteps),beyond=max(0.,(u-nearFraction)/max(.0001,1.-nearFraction));
  float next=nearEnd*min(1.,u/nearFraction)+(airEnd-nearEnd)*beyond*(.42+.58*beyond);
  float stepLen=next-prev;vec3 p=eye+rd*(prev+stepLen*jitter);prev=next;
  float valley=(.58+.42*sin(p.z*.029+sin(p.x*.047+uTime*.026)))*exp(-abs(p.y+1.3)*.16)*smoothstep(16.,75.,length(p.xz));
  float suspended=exp(-pow((p.y-20.)/11.5,2.));
  float dens=.00040*exp(-max(0.,p.y)*.032)+.0035*suspended+.0017*valley+.00012;
  float dust=0.;
  if(prev<60.)dust=.010*max(groveHaze(p,groves[0]),max(groveHaze(p,groves[1]),groveHaze(p,groves[2])));
  float lit=cloudSun(p);
  if(lit>.05 && prev<150.)lit*=localShadow(p);
  vec3 inscatter=vec3(.15,.185,.24)+lit*vec3(1.76,1.09,.55)*(.15+(.04+.19*suspended)*airPhase);
  float extinction=dens+dust;
  inscatter=(dens*inscatter+dust*(vec3(.11,.14,.18)+lit*vec3(1.45,.94,.45)*canopyPhase))/extinction;
  float att=exp(-extinction*stepLen);L+=Tair*(1.-att)*inscatter;Tair*=att;
 }
 float a=cloudA,b=min(min(end,cloudB),2200.);
 if(b>a && Tair>.008){
  // Give the lower, broken cloud bank more samples within the same budget.
  float split=clamp((46.-eye.y)/max(.0001,rd.y),a,b);
  float ratio=(split-a)/(b-a);
  float lower=clamp(floor(float(cloudSteps)*sqrt(ratio)+.5),1.,float(cloudSteps)-1.);
  float lenLow=(split-a)/lower,lenHigh=(b-split)/(float(cloudSteps)-lower);
  if(ratio<=0. || ratio>=1.){lower=float(cloudSteps);lenLow=(b-a)/lower;}

  float phase=.115+.018*min(142.,hg(mu,.90));
  vec3 sunlitMist=vec3(1.64,1.02,.53)*(.16+.15*airPhase);
  for(int j=0;j<164;j++){
   if(j>=cloudSteps || Tair<.013)break;
   float stepIndex=float(j);float len=stepIndex<lower?lenLow:lenHigh;
   float t=stepIndex<lower?a+(stepIndex+jitter)*len:split+(stepIndex-lower+jitter)*len;
   vec3 p=eye+rd*t;vec3 f=field(p);float extinction=max(0.,f.r)*1.7*.88;
   float aerosol=.000085+.0025*exp(-pow((p.y-25.)/11.5,2.));
   float sigma=extinction+aerosol;
   vec3 cloudLight=vec3(0.);
   if(extinction>.0004){
    float direct=f.g;
    float edge=clamp(.52+3.2*(f.r-texture(clouds,cloudUVW(p+sun*2.9)).r),.16,1.35);
    vec3 ambient=mix(vec3(.031,.043,.063),vec3(.235,.283,.37),f.b*.88);
    vec3 gold=vec3(2.30,1.46,.71);
    cloudLight=ambient*(.42+.46*f.b+.12*edge)+gold*(pow(direct,1.46)*phase*(.46+.57*edge)+pow(direct,.73)*.066);
    cloudLight=mix(cloudLight,vec3(.285,.328,.38),smoothstep(350.,1550.,t)*.68);
   }
   // Aerosol scattering continues between the real cloud surfaces, including
   // empty density voxels. Their sun transmittance records the cloud shadow.
   vec3 airLight=vec3(.135,.166,.217)+f.g*sunlitMist;
   vec3 source=(cloudLight*extinction+airLight*aerosol)/sigma;
   float scatter=1.-exp(-sigma*len);L+=Tair*scatter*source;Tair*=1.-scatter;

  }
 }
 if(openSky){L+=Tair*sky(rd,mu);Tair=0.;}
 gl_FragColor=vec4(L,Tair);
}`;
const compositeFS = `
varying vec2 vUv;
uniform sampler2D beauty,atmo,geometryDepth;
uniform vec2 fluidRes,screenRes;uniform mat4 invP;uniform float focusDistance;uniform vec3 weather;
uniform float cNear,cFar;
float zdepth(vec2 uv){float d=texture2D(geometryDepth,uv).r;return cNear*cFar/(cFar-(cFar-cNear)*d);}
vec3 viewPos(vec2 uv,float z){vec4 r=invP*vec4(uv*2.-1.,1.,1.);return r.xyz*(z/-r.z);}
float occlusion(vec2 uv,float z){
 vec3 p=viewPos(uv,z),dx=dFdx(p),dy=dFdy(p);
 vec3 n=normalize(cross(dx,dy));if(z>46.)return 1.;
 float ao=0.;float ang=fract(sin(dot(floor(uv*screenRes*.5),vec2(12.9898,78.233)))*43758.5453)*6.28318;
 for(int k=0;k<10;k++){
  float t=(float(k)+.6)/10.,a=ang+float(k)*2.39996;
  float radius=mix(.025,.29,t);
  vec2 nearUV=uv+vec2(cos(a)*screenRes.y/screenRes.x,sin(a))*radius/(max(z,.2)*.70);
  vec3 d=viewPos(nearUV,zdepth(nearUV))-p;float dist=length(d);
  ao+=max(0.,dot(d,n)/max(.001,dist)-.1)*(1.-smoothstep(radius*.40,radius*1.8,dist));
 }
 return 1.-clamp(ao*.16,0.,.45);
}
vec4 medium(float z){
 vec2 xy=vUv*fluidRes-.5,cell=floor(xy),f=fract(xy);float total=0.;vec4 s=vec4(0.);
 for(int j=0;j<2;j++)for(int i=0;i<2;i++){
  vec2 o=vec2(i,j),uv=(cell+o+.5)/fluidRes;float d=zdepth(uv);
  float w=mix(1.-f.x,f.x,o.x)*mix(1.-f.y,f.y,o.y)*exp(-min(12.,abs(d-z)/max(.04,z*.08)));
  total+=w;s+=texture2D(atmo,uv)*w;
 }
 if(total>.002)return s/total;
 // Recover a matching background sample beside thin foreground silhouettes.
 for(int j=-1;j<=2;j++)for(int i=-1;i<=2;i++){
  vec2 offset=vec2(i,j),uv=(cell+offset+.5)/fluidRes;
  float dz=abs(zdepth(uv)-z)/max(.04,z*.08);
  if(dz<2.){float w=exp(-dz)/(1.+dot(offset-f,offset-f));s+=texture2D(atmo,uv)*w;total+=w;}
 }
 if(total>.002)return s/total;
 // A subpixel sky opening can miss every sample in the first footprint.
 if(z>cFar*.95){
  for(int k=0;k<8;k++){
   float a=float(k)*.785398;
   vec2 uv=(cell+floor(vec2(cos(a),sin(a))*3.5+.5)+.5)/fluidRes;
   if(zdepth(uv)>cFar*.95)return texture2D(atmo,uv);
  }
  return vec4(.34,.35,.36,0.);
 }
 return vec4(0.,0.,0.,1.);
}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 float z=zdepth(vUv);vec4 a=medium(z);vec4 surface=texture2D(beauty,vUv);vec3 c=surface.rgb;
 // A shallow focus falloff affects only nearby blades and very distant details.
 float coc=clamp((1./max(.2,z)-1./focusDistance)*6.2,0.,1.2)+.15*smoothstep(100.,420.,z);vec2 px=1./screenRes;
 if(coc>.1){vec3 diffuse=c;float weight=1.;for(int k=0;k<4;k++){float an=float(k)*1.570796+.38;vec2 uv=vUv+vec2(cos(an),sin(an))*px*coc*2.2;float w=1.-smoothstep(.01,.08,abs(zdepth(uv)-z)/z);diffuse+=texture2D(beauty,uv).rgb*w;weight+=w;}c=mix(c,diffuse/weight,coc*.41);}
 c=c*occlusion(vUv,z)*a.a+a.rgb;
 // Small-angle optical bloom is restricted to HDR highlights.
 vec3 glow=vec3(0.);if(z>8.)for(int k=0;k<8;k++){float an=float(k)*.785398;vec2 uv=vUv+vec2(cos(an),sin(an))*px*8.;glow+=max(texture2D(atmo,uv).rgb-vec3(2.),vec3(0.));}
 c+=glow*.003*smoothstep(8.,35.,z);
 // Blue-hour fill and the short flash of a passing tropical storm.
 vec3 moon=vec3(.115,.23,.53)*c/(1.+.58*c)+vec3(.002,.004,.013);
 c=mix(c,moon,weather.x*(1.-.84*clamp(surface.a-1.,0.,1.)));
 c=mix(c,c*.58+vec3(.047,.062,.085)*smoothstep(0.,46.,z),weather.y);
 c+=weather.z*vec3(.34,.48,.68);
 c=aces(c*.95);c=pow(c,vec3(1./2.2));
 float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
 gl_FragColor=vec4(c+dither/255.,1.);
}`;
export async function loadCloudVolume() {
  const response = await fetch("assets/cloudfield.bin.gz");
  if (!response.ok) throw Error("Cloud volume failed to load.");
  const data = new Uint8Array(
    await new Response(
      response.body.pipeThrough(new DecompressionStream("gzip")),
    ).arrayBuffer(),
  );
  const rgba = new Uint8Array(384 * 80 * 384 * 4);
  for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
    rgba[j] = data[i];
    rgba[j + 1] = data[i + 1];
    rgba[j + 2] = data[i + 2];
    rgba[j + 3] = 255;
  }
  const v = new T.Data3DTexture(rgba, 384, 80, 384);
  v.format = T.RGBAFormat;
  v.type = T.UnsignedByteType;
  v.minFilter = v.magFilter = T.LinearFilter;
  v.wrapS = v.wrapR = T.RepeatWrapping;
  v.unpackAlignment = 1;
  v.needsUpdate = true;
  const fine = new Uint8Array(
    await (await fetch("assets/cloud-erosion.bin")).arrayBuffer(),
  );
  const d = new T.Data3DTexture(fine, 64, 64, 64);
  d.format = T.RedFormat;
  d.minFilter = d.magFilter = T.LinearFilter;
  d.wrapS = d.wrapT = d.wrapR = T.RepeatWrapping;
  d.unpackAlignment = 1;
  d.needsUpdate = true;
  return { volume: v, detail: d };
}
export function atmosphere(
  renderer,
  camera,
  csm,
  volume,
  transmission,
  preset,
  groves,
) {
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    samples: 0,
  });
  const volumeTarget = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthBuffer: false,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  });
  const screen = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fxWeather=new T.Vector3();
  const uniform = (v) => ({ value: v });
  const u = {
    roomLight: residenceProbes,
    civicGrid: civicProbes,
    evening: residenceNight,
    groves: uniform(groves),
    clouds: uniform(volume.volume),
    detail: uniform(volume.detail),
    geometryDepth: uniform(target.depthTexture),
    cloudShadow: uniform(transmission),
    nearShadow: uniform(null),
    farShadow: uniform(null),
    invP: uniform(camera.projectionMatrixInverse),
    camWorld: uniform(camera.matrixWorld),
    nearLight: uniform(csm.lights[0].shadow.matrix),
    farLight: uniform(csm.lights[1].shadow.matrix),
    eye: uniform(camera.position),
    sun: uniform(SUN),
    res: uniform(new T.Vector2()),
    uTime: uniform(0),
    airSteps: uniform(preset.air),
    cloudSteps: uniform(preset.cloud),
    cNear: uniform(camera.near),
    cFar: uniform(camera.far),
  };
  const v = {
    weather: uniform(fxWeather),focusDistance: uniform(3.86),
    invP: u.invP,
    beauty: uniform(target.texture),
    geometryDepth: uniform(target.depthTexture),
    atmo: uniform(volumeTarget.texture),
    fluidRes: u.res,
    screenRes: uniform(new T.Vector2()),
    cNear: u.cNear,
    cFar: u.cFar,
  };
  const mat = (fs, un) =>
    new T.ShaderMaterial({
      vertexShader: screenVS,
      fragmentShader: fs,
      uniforms: un,
      depthTest: false,
      depthWrite: false,
    });
  const atmosphereMat = mat(atmosphereFS, u),
    compositeMat = mat(compositeFS, v);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), atmosphereMat);
  screen.add(quad);
  function resize(p) {
    const n = renderer.getDrawingBufferSize(v.screenRes.value);
    if (target.samples !== p.samples) {
      target.samples = p.samples;
      target.dispose();
    }
    target.setSize(n.x, n.y);
    const w = Math.max(2, Math.round(n.x * p.vol)),
      h = Math.max(2, Math.round(n.y * p.vol));
    volumeTarget.setSize(w, h);
    u.res.value.set(w, h);
    u.airSteps.value = p.air;
    u.cloudSteps.value = p.cloud;
  }
  function render(scene, t, focusDistance, weather) {
    if(weather) fxWeather.copy(weather);
    v.focusDistance.value = focusDistance;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    u.nearShadow.value = csm.lights[0].shadow.map?.texture;
    u.farShadow.value = csm.lights[1].shadow.map?.texture;
    u.uTime.value = t;
    quad.material = atmosphereMat;
    renderer.setRenderTarget(volumeTarget);
    renderer.render(screen, ortho);
    quad.material = compositeMat;
    renderer.setRenderTarget(null);
    renderer.render(screen, ortho);
  }
  // Warm one representative of each indoor program against the actual HDR
  // target. No reparenting or extra render pass. Restore the target before
  // yielding in case the screen rotates while programs are linking.
  async function prepareRooms(scene) {
    const programs = new Map();
    scene.traverse((mesh) => {
      const m = mesh.material;
      if (!mesh.isMesh || !m?.userData?.residence) return;
      const id = m.customProgramCacheKey() + (mesh.isInstancedMesh ? "/instances" : "/static");
      if (!programs.has(id)) programs.set(id, mesh);
    });
    for (const mesh of programs.values()) {
      const previous = renderer.getRenderTarget();
      let ready;
      try {
        renderer.setRenderTarget(target);
        ready = renderer.compileAsync(mesh, camera, scene);
      } finally {
        renderer.setRenderTarget(previous);
      }
      await ready;
    }
  }
  return { resize, render, prepareRooms };
}
