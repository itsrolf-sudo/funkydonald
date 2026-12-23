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
        diffuseColor.rgb=mix(diffuseColor.rgb,tint,location.z);
        normal=normalize(mix(normal,nonPerturbedNormal,location.z*(.81-.5*turf)));
        roughnessFactor=mix(roughnessFactor,.65+.27*turf,location.z);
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
    const vary = "varying vec4 vBed; varying float vEnergy;\n";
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
      vEnergy=finish.y;
      vec3 anchor=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;
      transformed.x+=.036*wave(anchor.xz)*uv.y*uv.y;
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
      normal=normalize(normal*.57+upView*.82);
      float edge=1.-max(.0,dot(normal,normalize(vViewPosition)));
      totalEmissiveRadiance+=diffuseColor.rgb*(.105+.12*vBed.w+.085*edge);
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
        diffuseColor.rgb*=hedge*(.88+max(0.,n.y)*.43);
        totalEmissiveRadiance+=diffuseColor.rgb*.09;
        roughnessFactor=.89;
      }else if(abs(vTrim-5.)<.45){
        totalEmissiveRadiance+=vec3(1.,.59,.178)*(1.64+gardenEvening*6.);
        roughnessFactor=.15;
      }else if(vTrim>2.5 && vTrim<4.5){
        metalnessFactor=.69;
        roughnessFactor=.28;
        totalEmissiveRadiance+=diffuseColor.rgb*(.13+.28*max(n.y,0.));
      }else{
        vec2 grain=vTrim<.5?q*.42:(vTrim>5.?q.yx:q)*vec2(.53,.061);
        float tex=texture2D(meadowMacro,grain).g;
        diffuseColor.rgb*=.83+min(.43,tex*1.21);
        roughnessFactor=vTrim<.5?.63:.79;
      }
    `,
      );
  };
  return m;
}
