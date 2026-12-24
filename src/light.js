import { gardenLight } from "./gardenMaterials.js";
import {roomLighting} from "./architecture.js";
import * as T from "three";
import { CSM } from "three/addons/csm/CSM.js";
import { SUN, height } from "./land.js";

export const shared = {
  time: { value: 0 },
  cloud: { value: null },
  macro: { value: null },
  enemyGround: { value: new T.Vector3(10000,10000,0) },
  visitorGround: { value: new T.Vector3() },
  hero: { value: new T.Vector3() },
};
const common = `
uniform sampler2D cloudMap;uniform sampler2D meadowMacro;uniform vec3 playerPos;
uniform float worldTime;
varying vec3 vSite;
float sunlightAt(vec3 p){
 vec2 wind=vec2(.10,.035)*worldTime;
 vec2 uv=(p.xz-vec2(.294,-1.)/.261*p.y+wind)/512.+.5;
 return texture2D(cloudMap,uv).r;
}`;
const wind = `
float wave(vec2 xz){return sin(dot(xz,vec2(.91,.41))+worldTime*1.62)*.49+sin(dot(xz,vec2(.37,-.23))+worldTime*.94)*.32+sin(xz.y*3.1+worldTime*2.2)*.13;}
`;
function treeProject(kind) {
  return `
    vSite += vec3(.017,.003,.006) * ${kind === "branch" ? ".37" : "1."}
      * wave(vSite.xz+vSite.y*.7)*min(2.,vSite.y*.25+.4);
    vec4 mvPosition=viewMatrix*vec4(vSite,1.);
    gl_Position=projectionMatrix*mvPosition;`;
}
export function treeShadowMaterial(kind) {
  const mat = new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  mat.onBeforeCompile = shader => {
    shader.uniforms.worldTime = shared.time;
    shader.vertexShader = "uniform float worldTime;\n" + wind + shader.vertexShader.replace(
      "#include <project_vertex>", `
      vec4 local = vec4(transformed,1.);
      #ifdef USE_INSTANCING
      local=instanceMatrix*local;
      #endif
      vec3 vSite=(modelMatrix*local).xyz;
      ${treeProject(kind)}`);
  };
  mat.customProgramCacheKey = () => "tree-depth-" + kind;
  return mat;
}
const footprints = { value: Array.from({length:6}, () => new T.Vector4(0,0,0,0)) };

// Keep the last ground contact fixed as pressure fades during the swing.
export function trackFeet(model, offset, radius) {
  const feet = ["Left","Right"].map(side => ({
    ankle: model.getObjectByName(side+"Foot"),
    toe: model.getObjectByName(side+"ToeBase"),
  }));
  const ankle = new T.Vector3(), toe = new T.Vector3();
  return function updateFeet(dt, grounded = true) {
    for (let i=0; i<feet.length; i++) {
      const foot = feet[i], print = footprints.value[offset+i];
      foot.ankle.getWorldPosition(ankle);
      foot.toe.getWorldPosition(toe);
      const clearance = Math.min(ankle.y-height(ankle.x,ankle.z)-.09,
        toe.y-height(toe.x,toe.z));
      const pressure = grounded ? 1-T.MathUtils.smoothstep(clearance,.015,.105) : 0;
      if (pressure > print.w || pressure > .55) {
        ankle.lerp(toe,.56);
        print.set(ankle.x,ankle.z,1/(radius*radius),print.w);
      }
      print.w = T.MathUtils.damp(print.w,pressure,pressure>print.w ? 39 : 13,dt);
    }
  };
}

const contactShader = `
uniform vec4 footprints[6];
uniform vec3 visitorGround, enemyGround;
vec3 footLean(vec2 root, vec4 foot) {
  vec2 delta = root-foot.xy;
  float d2 = dot(delta,delta);
  float weight = foot.w*(1.-smoothstep(.035,1.,d2*foot.z));
  vec2 push = delta*inversesqrt(max(.0016,d2));
  return vec3(push.x*.76,-.68,push.y*.76)*weight;
}`;
const grassBend = `
    vec3 root=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
    float lever=max(0.,transformed.y);
    vec3 worldLean=vec3(wave(root.xz)*.26,0.,wave(root.zx*.6)*.115)*lever*lever*3.;
    vec2 heroDelta=root.xz-playerPos.xz, visitorDelta=root.xz-visitorGround.xy;
    vec2 enemyDelta=root.xz-enemyGround.xy;
    float enemyD2=dot(enemyDelta,enemyDelta);
    if (min(enemyD2,min(dot(heroDelta,heroDelta),dot(visitorDelta,visitorDelta)))<1.44) {
      vec3 bend = vec3(0.);
      for (int i=0;i<6;i++) {
        vec3 candidate = footLean(root.xz, footprints[i]);
        if (candidate.y < bend.y) bend = candidate;
      }
      float pressed = visitorGround.z * (1.-smoothstep(.62,1.26,dot(visitorDelta,visitorDelta)));
      pressed=max(pressed,enemyGround.z*(1.-smoothstep(.76,1.42,enemyD2)));
      bend.y = min(bend.y,-.99*pressed);
      transformed.y += lever*bend.y;
      worldLean.xz += bend.xz*lever*length(instanceMatrix[1].xyz);
    }
    transformed+=transpose(mat3(instanceMatrix))*worldLean/max(.02,dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz));`;

function bindFeet(shader) {
  shader.uniforms.footprints = footprints;
  shader.uniforms.enemyGround = shared.enemyGround;
  shader.uniforms.visitorGround = shared.visitorGround;
  shader.vertexShader = contactShader + "\n" + shader.vertexShader;
}
export function grassShadowMaterial() {
  const mat = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    bindFeet(s);
    s.uniforms.playerPos = shared.hero;
    s.uniforms.worldTime = shared.time;
    s.vertexShader =
      "uniform vec3 playerPos;uniform float worldTime;\n" +
      wind +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n" + grassBend,
      );
  };
  return mat;
}
export function setupLights(scene, camera, preset, transmission) {
  shared.cloud.value = transmission;
  scene.add(new T.HemisphereLight(0xd2dff3, 0xa69c68, 0.89));
  const csm = new CSM({
    camera,
    parent: scene,
    cascades: 2,
    maxFar: 115,
    shadowMapSize: preset.shadow,
    mode: "custom",
    customSplitsCallback: (n, a, b, arr) => arr.push(0.115, 1),
    lightDirection: SUN.clone().negate(),
    lightIntensity: 4.2,
    shadowBias: -0.00012,
    lightMargin: 75,
    lightNear: 0.1,
    lightFar: 470,
  });
  csm.lights.forEach((l) => {
    l.color.set(0xffdfa7);
    l.shadow.normalBias = 0.009;
    l.shadow.bias = -0.00011;
    l.shadow.radius = 2;
  });
  function instrument(mat, kind = "solid") {
    if (mat.userData.fieldReady) return mat;
    mat.userData.fieldReady = true;
    csm.setupMaterial(mat);
    const orig = mat.onBeforeCompile;
    mat.onBeforeCompile = (s, r) => {
      orig(s, r);
      s.uniforms.worldTime = shared.time;
      s.uniforms.cloudMap = shared.cloud;
      s.uniforms.meadowMacro = shared.macro;
      s.uniforms.playerPos = shared.hero;
      s.vertexShader =
        "varying vec3 vSite; uniform float worldTime;uniform vec3 playerPos;\n" +
        wind +
        s.vertexShader;
      if (kind === "grass" || kind === "flower") bindFeet(s);
      const bend = kind === "grass" || kind === "flower" ? grassBend : "";
      s.vertexShader = s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n" + bend,
      );
      s.vertexShader = s.vertexShader.replace(
        "#include <project_vertex>",
        `
    vec4 siteLocal=vec4(transformed,1.);
    #ifdef USE_INSTANCING
    siteLocal=instanceMatrix*siteLocal;
    #endif
    vSite=(modelMatrix*siteLocal).xyz;
    ${kind === "leaf" || kind === "branch" ? treeProject(kind) : "#include <project_vertex>"}
   `,
      );
      s.fragmentShader = common + "\n" + s.fragmentShader;
      // Distant arrivals dissolve into the meadow while keeping opaque depth writes.
      if (kind === "visitor") {
        s.fragmentShader = s.fragmentShader.replace("#include <clipping_planes_fragment>", `
          #include <clipping_planes_fragment>
          if (opacity < 1.0 && fract(52.982 * fract(dot(gl_FragCoord.xy,
              vec2(.06711056,.00583715)))) >= opacity) discard;
        `);
      }
      let lights = T.ShaderChunk.lights_fragment_begin.replaceAll(
        "getDirectionalLightInfo( directionalLight, directLight );",
        "getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= .065 + .935 * sunlightAt(vSite);",
      );
      if (["grass", "leaf", "flower", "gardenLeaf"].includes(kind)) {
        // Wrapped transmission contributes only when direct light survives both occluders.
        lights = lights.replaceAll(
          /RE_Direct\( directLight, geometryPosition([^;]+);/g,
          `{ reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color * (.065 + .24*pow(max(0.,dot(normalize(cameraPosition-vSite),-normalize(vec3(.294,.261,-1.)))),3.)); RE_Direct( directLight, geometryPosition$1; }`,
        );
      }
      if(kind==="amanita"){
        lights=lights.replaceAll(/RE_Direct\( directLight, geometryPosition([^;]+);/g,
          `{ float through = max(0.,-dot(geometryNormal,directLight.direction));
             reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color *
                vec3(.11,.063,.035) * through * through;
             RE_Direct( directLight, geometryPosition$1; }`);
      }
      if (kind === "character") {
        // Bind-pose height keeps the single-atlas material mask attached throughout animation.
        s.vertexShader = "varying float vRestHeight;\n" + s.vertexShader.replace(
          "#include <begin_vertex>", "#include <begin_vertex>\nvRestHeight = position.y;"
        );
        s.fragmentShader = "varying float vRestHeight;\n" + s.fragmentShader;
        lights = lights.replaceAll(
          /RE_Direct\( directLight, geometryPosition([^;]+);/g,
          `{
            float gold = smoothstep(.03, .22, diffuseColor.r - diffuseColor.b);
            float hair = smoothstep(1.30, 1.56, vRestHeight) * gold;
            float feather = smoothstep(.24, .60, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)))
              * (1. - smoothstep(.85, 1.06, vRestHeight));
            float nl = dot(geometryNormal, directLight.direction);
            float nv = saturate(dot(geometryNormal, geometryViewDir));
            float backlight = saturate(dot(-directLight.direction, geometryViewDir));
            float edge = (1. - nv) * (1. - nv);
            float scatter = smoothstep(-.55, .30, nl) * backlight * backlight * (.08 + .92 * edge);
            reflectedLight.directDiffuse += directLight.color * scatter *
              (hair * vec3(.24,.15,.058) + feather * .11 * diffuseColor.rgb);
            RE_Direct( directLight, geometryPosition$1;
          }`,
        );
      }
      s.fragmentShader = s.fragmentShader
        .replace("#include <lights_fragment_begin>", lights)
        .replace(
          "#include <lights_fragment_end>",
          ["civic","dcRoom","dcFacade","dcArt","dcMetal","estate","entourage","motorcade","gardenLeaf","gardenTrim","fountainWater"].includes(kind) ? "#include <lights_fragment_end>" :
          `#include <lights_fragment_end>
    float bounce=.55*sunlightAt(vSite+vec3(2.,0.,3.))+.45*sunlightAt(vSite-vec3(4.,0.,1.));
    reflectedLight.indirectDiffuse*=mix(vec3(.89,.94,1.05),vec3(1.15,1.06,.92),bounce);`,
        );
      if (kind === "bridgeStone" || kind === "ballot" || kind === "branch" || kind === "amanita" || kind.startsWith("royal_")) {
        // The scanned bark stores tangent-space X/Y and roughness in one sample.
        s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", `
          vec3 relief = texture2D(normalMap, vNormalMapUv).rgb;
          vec2 slope = relief.rg * 2. - 1.;
          normal = normalize(tbn * vec3(slope * normalScale, sqrt(max(.001, 1. - dot(slope,slope)))));
          roughnessFactor = relief.b;`);
      }
      if (["character","dcArt","dcMetal","entourage"].includes(kind)) roomLighting(s,kind);
      if (kind === "royal_gold") {
        // A soft reflected horizon and sky rim on the curved gilt carvings.
        s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `
          vec3 horizonRay = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
          float glint = exp(-95.0 * pow(abs(horizonRay.y - .15), 2.0));
          outgoingLight += diffuseColor.rgb * (.09 + .54*glint) *
            (.65 + .35*sunlightAt(vSite));
          #include <opaque_fragment>`);
      }
      if (kind === "terrain")
        s.fragmentShader = s.fragmentShader.replace(
          "#include <map_fragment>",
          `#include <map_fragment>
    vec2 macroUV=vSite.xz*.044+vec2(.23,-.37);
    vec3 big=texture2D(meadowMacro,macroUV).rgb;vec3 crossGrain=texture2D(meadowMacro,mat2(.83,-.56,.56,.83)*macroUV*.37).rgb;
    float field=dot(big,vec3(.45,.50,.05));
    float dry=smoothstep(.1,.82,sin(vSite.x*.061+sin(vSite.z*.081))*cos(vSite.z*.048)+.15);
    diffuseColor.rgb*=mix(vec3(.81,.92,.70),vec3(1.06,.99,.74),dry);
    diffuseColor.rgb*=clamp(.45+4.0*field+2.3*dot(crossGrain,vec3(.45,.50,.05)),.50,1.80);
    float pasture=smoothstep(7.,24.,distance(cameraPosition,vSite));
    diffuseColor.rgb=mix(diffuseColor.rgb,big*vec3(.79,1.23,.72),pasture*.66);
    float exposed=smoothstep(.15,.34,field)*smoothstep(9.,43.,vSite.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,big*.70,exposed*.72);
    vec2 gorgeXZ=(vSite.xz-vec2(-100.,-199.))*vec2(.023,.031);
    if(dot(gorgeXZ,gorgeXZ)<1.){
      float incline=1.-abs(dot(normalize(vNormal),viewMatrix[1].xyz));
      float edgeFade=1.-smoothstep(.53,1.,dot(gorgeXZ,gorgeXZ));
      float bare=smoothstep(.08,.58,incline+.21*(field-.36));
      vec3 ledge=mix(crossGrain*vec3(.44,.48,.21),big*vec3(.57,.51,.44),bare);
      diffuseColor.rgb=mix(diffuseColor.rgb,ledge,edgeFade*smoothstep(.02,.29,incline));
    }
   `,
        );
      if(["dcFacade","estate","terrain","character","entourage","motorcade","gardenLeaf","gardenTrim"].includes(kind)) gardenLight(s,kind);
    };
    mat.customProgramCacheKey = () => kind + "-field-v2";
    return mat;
  }
  return { csm, instrument };
}
