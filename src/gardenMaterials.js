import * as T from "three";
import { residenceNight } from "./architecture.js";
const paving = { value: null },
  botanical = { value: null };
export async function loadGardens(texLoad) {
  const [ground, plants] = await Promise.all([
    texLoad("parterres.ktx2", true),
    texLoad("botanical.ktx2", true),
  ]);
  for (const t of [ground, plants]) {
    t.flipY = false;
    t.anisotropy = 4;
    t.needsUpdate = true;
  }
  paving.value = ground;
  botanical.value = plants;
}

// Keep surface detail on the existing terrain, with an unlit linear alpha
// channel for the beam footprint of each path lantern and façade uplight.
const atlasGLSL = `
uniform sampler2D gardenMap;
uniform float gardenEvening;
vec3 gardenUV(vec3 p){
  bool dc=p.z<0.;
  vec2 a=p.xz-(dc?vec2(56.,-108.):vec2(54.,64.));
  vec2 b=abs(a-(dc?vec2(0.,-10.):vec2(0.,3.)));
  vec2 margins=dc?vec2(25.,35.):vec2(34.,30.);
  float w=smoothstep(0.,2.35,min(margins.x-b.x,margins.y-b.y));
  return vec3((a+(dc?vec2(36.,46.):vec2(36.,105.)))/vec2(72.,144.),w);
}
vec3 lampGlow(float irradiance) {
  float energy=clamp((irradiance-.15)*1.19,0.,1.);
  return vec3(1.,.52,.181)*energy*(.044+1.18*gardenEvening);
}
`;
export function gardenLight(shader, kind) {
  shader.uniforms.gardenMap = paving;
  shader.uniforms.gardenEvening = residenceNight;
  shader.fragmentShader = atlasGLSL + shader.fragmentShader;
  // Store the local warm-light weight in the existing HDR target. Opaque
  // pixels normally write one. Values above one retain amber at blue hour.
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <opaque_fragment>",
    `
    #include <opaque_fragment>
    gl_FragColor.a=1.+min(1.,gardenWarmth);
  `,
  );
  if (kind === "terrain") {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_maps>",
      `
      #include <normal_fragment_maps>
      float gardenWarmth=0.;
      vec3 location=gardenUV(vSite);
      if(location.z>0.){
        vec4 coat=texture2D(gardenMap,location.xy);
        float turf=smoothstep(.009,.061,coat.g-coat.r);
        vec3 detail=clamp(diffuseColor.rgb*vec3(1.82,1.51,1.69)+.63,.74,1.36);
        vec3 tint=coat.rgb*mix(vec3(1.),detail,.18+.59*turf);
        // Adjacent mowing passes bend the lawn in alternating directions.
        vec2 swath=vSite.z<0.?vec2(.82,.57):vec2(.33,-.94);
        tint*=1.+.049*turf*sin(dot(swath,vSite.xz)*2.64);
        // Resolve the narrow raked joints lost to the distant paving bake.
        // Follow the exact course spacing and the radial fountain paving
        // in garden_ground.py. Reuse the terrain normal for stone pores.
        float course=(1.-turf)*smoothstep(.061,.24,coat.r)*(1.-pasture);
        vec2 relief=vec2(0.);
        if(course>.001){
          bool cap=vSite.z<0.;
          vec2 p=vSite.xz-(cap?vec2(56.,-108.):vec2(54.,64.));
          vec2 island=cap?(p.y>0.?vec2(0.,20.98):vec2(18.,-31.)):
            (p.x<-21.?vec2(-27.,-.4):vec2(sign(p.x)*15.,24.08));
          vec2 delta=p-island;
          float radius=length(delta);
          float apron=cap?4.09:(p.x<-21.?4.8:3.19);
          bool roundPaving=radius<apron;
          if(!cap && abs(p.x)<3.62){
            delta=p-vec2(0.,p.y>0.?19.14:-16.54);
            radius=length(delta);
            roundPaving=radius<(p.y>0.?3.62:2.4);
          }
          vec2 index=p/vec2(.78,.47);
          index.x+=mod(floor(index.y),2.)*.5;
          vec2 seam=(fract(index+.5)-.5)*vec2(.78,.47);
          if(roundPaving)seam=vec2((fract(radius*2.4+.5)-.5)/2.4,.1);
          float pixel=clamp(dot(vViewPosition,vViewPosition)*.000052,.002,.019);
          vec2 cut=1.-smoothstep(vec2(.001),vec2(.014+pixel),abs(seam));
          tint*=1.-course*.26*max(cut.x,cut.y)*(.003/(.003+pixel));
          relief=seam*cut;
          if(roundPaving)relief=delta*relief.x/max(radius,.1);
          relief*=course*(.27/(.003+pixel));
        }
        diffuseColor.rgb=mix(diffuseColor.rgb,tint,location.z);
        normal=normalize(mix(normal,nonPerturbedNormal,location.z*(.75-.46*turf))-mat3(viewMatrix)*vec3(relief.x,0.,relief.y));
        roughnessFactor=mix(roughnessFactor,.68+.24*turf-course*clamp(.36*detail.g-.201,.05,.21),location.z);
        totalEmissiveRadiance+=lampGlow(coat.a)*location.z*(tint+.047);
        gardenWarmth=location.z*max(0.,coat.a-.15)*.81;
      }
    `,
    );
  } else {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      float siteH=vSite.y-(vSite.z<0.?2.:1.);
      float gardenWarmth=0.;
      if(gardenEvening>.01 && siteH>=-.06 && siteH<8.2){
        vec3 gardenSite=gardenUV(vSite);
        if(gardenSite.z>0.){
          vec3 lit=lampGlow(texture2D(gardenMap,gardenSite.xy).a);
          float facing=dot(inverseTransformDirection(normal,viewMatrix),vec3(0.,1.,0.));
          float fall=max(.0,1.-siteH*.12);
          outgoingLight+=lit*gardenSite.z*fall*fall*(.85-.35*facing)*diffuseColor.rgb;
          gardenWarmth=lit.r*gardenSite.z*fall*.69;
          ${kind === "gardenTrim" ? "if(abs(vTrim-5.)<.45)gardenWarmth=1.;" : ""}
        }
      }
      #include <opaque_fragment>`,
    );
  }
}

export function plantedMaterial(instrument) {
  // Leaflets carry their own relief. Skip the per-fragment microfacet
  // calculation on the overlapping sprays, but retain CSM and transmission.
  const m = instrument(
    new T.MeshLambertMaterial({ side: T.DoubleSide }),
    "gardenLeaf",
  );
  const original = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    original(s, r);
    s.uniforms.botany = botanical;
    const vary = "varying vec4 vBed; varying vec3 vEnergy;\n";
    s.vertexShader =
      "attribute vec2 finish;\n" +
      vary +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      float tile=floor(finish.x+.5);
      float u=uv.x*.986+.007, v=1.-(uv.y*.986+.007);
      vBed=vec4((vec2(mod(tile,4.),floor(tile*.25))+vec2(u,v))*.25,uv);
      vec3 anchor=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;
      float patchTint=fract(dot(anchor.xz,vec2(.744,.561)))-.5;
      vEnergy=finish.y*(vec3(1.)+patchTint*vec3(.18,-.06,-.14));
      if(tile==14.)vEnergy*=vec3(1.,1.1,1.17);
      transformed.x+=(tile>12.?.025:.039)*wave(anchor.xz+anchor.y*.7)*uv.y*uv.y;
    `,
      );
    s.fragmentShader =
      "uniform sampler2D botany;\n" +
      vary +
      s.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
      vec4 petals=texture2D(botany,vBed.xy);
      float vein=dot(petals.rgb,vec3(.26,.59,.15));
      vec2 contour=vec2(dFdx(vein),dFdy(vein));
      vec2 margin=min(vBed.zw,vec2(1.)-vBed.zw);
      if(petals.a*min(1.,min(margin.x,margin.y)*27.)<.285)discard;
      diffuseColor.rgb*=petals.rgb*vEnergy*mix(.54,1.12,vBed.w);
    `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
      #include <normal_fragment_maps>
      vec3 upView=mat3(viewMatrix)*vec3(0.,1.,0.);
      normal=normalize(normal*.53+upView*.82-vec3(clamp(contour,vec2(-.15),vec2(.15)),0.));
      float edge=1.-max(.0,dot(normal,normalize(vViewPosition)));
      // Give waxy upper leaves a cooler sky glint. Retain the direct
      // light's shadowed transmission and darken the clump at the soil.
      float leaf=smoothstep(.012,.14,petals.g-petals.r);
      float crown=smoothstep(.01,.84,vBed.w);
      diffuseColor.rgb*=.83+.17*crown;
      totalEmissiveRadiance+=diffuseColor.rgb*(.048+.124*vBed.w+.09*edge)
        +vec3(.029,.043,.061)*edge*edge*leaf*crown*(.64+.48*vein);
    `,
        );
  };
  return m;
}

// 0 stone, 1 boxwood, 2 bark, 3 painted iron, 4 brass, 5 lantern, 6 cedar
export function gardenTrim(instrument) {
  const m = instrument(
    new T.MeshStandardMaterial({ vertexColors: true }),
    "gardenTrim",
  );
  const original = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    original(s, r);
    s.uniforms.botany = botanical;
    const vary = "varying float vTrim;\n";
    s.vertexShader =
      "attribute float finish;\n" +
      vary +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvTrim=finish;",
      );
    s.fragmentShader =
      "uniform sampler2D botany;\n" +
      vary +
      s.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `
      #include <normal_fragment_maps>
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      vec2 q=vec2(abs(n.z)>abs(n.x)?vSite.x:vSite.z,vSite.y);
      if(abs(n.y)>.73)q=vSite.xz;
      if(abs(vTrim-1.)<.45){
        vec2 b=q*.84;
        vec2 u=.752+fract(b)*.246;
        vec3 hedge=textureGrad(botany,u,dFdx(b)*.246,dFdy(b)*.246).rgb;
        float h=dot(hedge,vec3(.33,.59,.08));
        normal=normalize(normal-vec3(dFdx(h),dFdy(h),0.)*.72);
        diffuseColor.rgb*=hedge*(.71+max(0.,n.y)*.52+min(.14,h));
        totalEmissiveRadiance+=diffuseColor.rgb*.09;
        roughnessFactor=.89;
      }else if(vTrim>7.5){
        // Spherical wrap at the blade's rolled edge, reusing the meadow
        // micro-detail sample for mottling and the damp wax coat.
        float tissue=texture2D(meadowMacro,vSite.xz*vec2(.34,.217)+vec2(0.,vSite.y*.46)).g;
        float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        diffuseColor.rgb*=.74+.53*tissue;
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.32,.33,.12)*(.27+edge*edge);
        roughnessFactor=.47-.2*tissue;
      }else if(vTrim>6.5){
        // Hand-glazed scroll band and gilt slip over blue majolica.
        float scroll=sin((vSite.x+vSite.z)*33.+sin((vSite.x-vSite.z)*23.));
        float slip=smoothstep(.79,.99,scroll)*smoothstep(0.,.43,abs(n.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.54,.18),slip*.68);
        roughnessFactor=.22;
        totalEmissiveRadiance+=diffuseColor.rgb*.075;
      }else if(abs(vTrim-5.)<.45){
        float core=.49+.51*abs(dot(normal,normalize(vViewPosition)));
        totalEmissiveRadiance+=vec3(1.,.59,.178)*core*core*(1.36+gardenEvening*6.);
        roughnessFactor=.15;
      }else if(vTrim>2.5 && vTrim<4.5){
        metalnessFactor=.69;
        roughnessFactor=.28;
        totalEmissiveRadiance+=diffuseColor.rgb*(.13+.28*max(n.y,0.));
      }else{
        vec2 grain=vTrim<.5?q*.42:(vTrim>5.?q.yx:q)*vec2(.53,.061);
        float tex=texture2D(meadowMacro,grain).g;
        diffuseColor.rgb*=.8+min(.43,tex*1.21);
        normal=normalize(normal-vec3(dFdx(tex),dFdy(tex),0.)*.48);
        roughnessFactor=(vTrim<.5?.61:.79)-min(.19,tex*.31);
      }
    `,
      );
  };
  return m;
}
