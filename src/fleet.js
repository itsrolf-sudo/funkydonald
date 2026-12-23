import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { covers } from "./landmarkVisibility.js";
import { fleetBuilder } from "./fleetTools.js";
import { limousine } from "./limousine.js";
import { rotorcraft, mainHub, tailHub } from "./rotorcraft.js";

export const westPad = [34.26, -119.25];
// These are also the six origins for tools/vehicle_probes.py.
const [hx, hz] = westPad;
export const berths = [
  [43, 3, -92.8],
  [67, 3, -92.8],
  [hx, 3.8, hz],
  [49.8, 2, 85.6],
  [58.2, 2, 85.6],
  [40, 2.8, 43.54],
];
const livery = { value: null },
  surroundings = { value: null };
export async function loadFleet(texLoad) {
  const maps = Promise.all([
    texLoad("motorcade.ktx2", true),
    texLoad("motor-paint.ktx2"),
  ]);
  // Build during the preloader so that first approach never tessellates a body.
  for (const air of [false, true])
    for (const lod of [2, 1, 0]) {
      await new Promise((r) => setTimeout(r, 0));
      geometry(air, lod);
    }
  const [art, light] = await maps;
  art.flipY = false;
  art.anisotropy = 4;
  art.needsUpdate = true;
  light.flipY = false;
  light.needsUpdate = true;
  livery.value = art;
  surroundings.value = light;
}

// Store a second index range for the shadow pass. Keep a closed hull for
// back-face shadow rendering. Neither rivets nor painted signs cast shadows.
function silhouette(air) {
  const b = fleetBuilder();
  if (!air) {
    b.box(0, 0, 0, 0.646, 0, 1.904, 0.696, 5.454);
    b.box(0, 0, 0, 1.234, -0.138, 1.615, 0.734, 2.927);
    for (const s of [-1, 1]) {
      b.box(0, 0, 0, 1.248, -0.138 + s * 1.54, 1.576, 0.73, 0.512, s * 0.61);
      for (const k of [-1, 1])
        b.rod(
          0,
          0,
          [s * 0.784, 0.376, k * 1.815],
          [s * 1.014, 0.376, k * 1.815],
          0.373,
          0.373,
          8,
        );
    }
  } else {
    b.stamp(
      new T.SphereGeometry(1, 10, 6),
      0,
      0,
      0,
      1.622,
      0.175,
      1.09,
      1.182,
      2.637,
    );
    b.rod(0, 0, [0, 1.774, -1], [0, 2.015, -5.872], 0.615, 0.163, 6);
    b.box(0, 0, 0, 2.33, -5.69, 0.253, 1.54, 0.55, -0.4);
    for (const s of [-1, 1]) {
      b.box(0, 0, s * 0.958, 0.8, 0.524, 0.413, 0.4, 1.614);
      b.box(0, 0, s * 0.957, 0.309, 0.827, 0.249, 0.615, 0.362);
    }
    b.box(0, 0, 0, 0.404, -2.383, 0.194, 0.801, 0.274);
    b.rotor(1);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4 + 0.27;
      b.box(
        0,
        0,
        2.53 * Math.cos(a),
        mainHub[1] - 0.043,
        -2.53 * Math.sin(a),
        5.06,
        0.048,
        0.207,
        0,
        a,
        -0.017,
      );
    }
    b.rotor(2);
    const [x, y, z] = tailHub;
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4 + 0.73;
      b.box(
        0,
        0,
        x,
        y + 0.34 * Math.cos(a),
        z + 0.34 * Math.sin(a),
        0.033,
        0.68,
        0.097,
        a,
      );
    }
  }
  return b.finish();
}

const cache = [];
function geometry(air, level) {
  const key = (air ? 3 : 0) + level;
  if (cache[key]) return cache[key];
  const b = fleetBuilder();
  (air ? rotorcraft : limousine)(b, level);
  const visible = b.finish();
  if (!air) return (cache[key] = visible);
  const shadow = silhouette(true);
  const g = mergeGeometries([visible, shadow]);
  ranges(g, visible.index.count, visible.index.count);
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 2, -0.73), 6.16);
  return (cache[key] = g);
}
function ranges(g, count, start) {
  g.setDrawRange(0, count);
  g.userData.mainCount = count;
  g.userData.shadowRange = { start, count: g.index.count - start };
}
function beginShadow() {
  const g = this.geometry,
    { start, count } = g.userData.shadowRange;
  g.setDrawRange(start, count);
}
function endShadow() {
  const g = this.geometry;
  g.setDrawRange(0, g.userData.mainCount);
}

// The cars never move. Append their closed silhouettes to an existing
// static ground-level caster so both cars cost zero extra cascade draws.
export function courtShadows(builder, dc, center) {
  const proxy = silhouette(false);
  const first = dc ? 0 : 3;
  for (let id = first; id < first + 2; id++) {
    const [x, , z] = berths[id];
    builder.stamp(
      proxy,
      0,
      0,
      x - center.x,
      0,
      z - center.z,
      1,
      1,
      1,
      0,
      dc ? Math.PI / 2 : 0,
    );
  }
  return function bind(mesh) {
    const g = mesh.geometry;
    ranges(g, g.index.count - 2 * proxy.index.count, 0);
    mesh.onBeforeShadow = beginShadow;
    mesh.onAfterShadow = endShadow;
  };
}
const turn = `
attribute vec3 fleetFlags;
uniform vec4 bladeAngle;
void turnBlade(inout vec3 p,float point){
 if(fleetFlags.y>.5){
   if(fleetFlags.y<1.5){
     vec3 o=vec3(${mainHub.map((x) => x.toFixed(4))})*point;
     p-=o;
     p.xz=mat2(bladeAngle.x,-bladeAngle.y,bladeAngle.y,bladeAngle.x)*p.xz;
     p+=o;
   }else{
     vec3 o=vec3(${tailHub.map((x) => x.toFixed(4))})*point;
     p-=o;
     p.yz=mat2(bladeAngle.z,bladeAngle.w,-bladeAngle.w,bladeAngle.z)*p.yz;
     p+=o;
   }
 }
}`;
function blades(shader, phase) {
  shader.uniforms.bladeAngle = phase;
  shader.vertexShader =
    turn +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nturnBlade(transformed,1.);",
    );
}

// Two interpolators carry finish, decal, atlas UV and body height. The
// surface turns in world space relative to a baked octahedral radiance map.
// A first-order parallax correction keeps nearby architecture from sliding.
const vary = `
varying vec4 vFleet;
varying float vSill;
`;
const finish = `
 #include <normal_fragment_maps>
 float finishID=floor(vFleet.x+.5);
 bool painted=finishID<1.5 || finishID==13.;
 bool glazed=finishID==3.;
 bool bright=finishID==2.||finishID==6.;
 bool alloy=finishID==11.;
 bool lamp=(finishID>=7. && finishID<=9.)||finishID==12.;
 if(finishID==0.&&coach.z>.5)diffuseColor.rgb=vec3(.82,.784,.695);
 vec2 dx=clamp(dFdx(vFleet.zw),-.005,.005),dy=clamp(dFdy(vFleet.zw),-.005,.005);
 // Preserve the very wide aircraft title within its square swatch.
 if(abs(vFleet.y-3.)<.5){dx.y*=.14;dy.y*=.14;}
 if(vFleet.y>.5)diffuseColor.rgb*=textureGrad(motorArt,vFleet.zw,dx,dy).rgb;
 float under=mix(.57,1.,smoothstep(.035,.57,vSill));
 diffuseColor.rgb*=under;
 roughnessFactor=bright?.185:glazed?.115:painted?.243:alloy?.365:lamp?.217:finishID==10.?.382:.738;
 metalnessFactor=bright?.945:alloy?.67:painted?.29:.035;
 if(lamp){
   float power=finishID==7.?1.38:.78;
   if(vSill>1.85 && finishID==8.)power+=5.1*smoothstep(.92,1.,cos(worldTime*5.4));
   totalEmissiveRadiance+=diffuseColor.rgb*power*(.38+.97*gardenEvening);
 }
`;
const reflection = `
 if(painted||glazed||bright||alloy||lamp||finishID==10.){
  vec3 V=normalize(vViewPosition);
  vec3 R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
  float grazing=pow(1.-clamp(dot(normal,V),0.,1.),4.);
  // Fade the pad out during takeoff. Open sky and the ocean fill the
  // lower hemisphere in flight. The directional sun and sky light stay live.
  vec3 r=R*mix(4.8,15.,smoothstep(-.8,.05,R.y))+(vSite-probePosition)*(1.-coach.w);
  r/=max(1e-5,dot(abs(r),vec3(1.)));
  vec2 uvOct=r.xz;
  if(r.y<0.)uvOct=(1.-abs(r.zx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),r.xz));
  vec2 atlasUV=(coach.xy+.5+uvOct*(184./384.))/vec2(3.,2.);
  float mip=clamp(roughnessFactor*4.7+.022*length(vViewPosition)-.26,.35,3.);
  vec3 light=textureLod(motorSurround,atlasUV,mip).rgb;
  light*=light*3.;
  light+=vec3(.054,.057,.062)*(.77+.3*R.y);
  vec3 coast=mix(vec3(.075,.189,.206),vec3(.85,1.,1.21),smoothstep(-.28,.045,R.y));
  light=mix(light,coast,coach.w*(1.-smoothstep(.04,.56,R.y)));
  vec3 shine=bright?diffuseColor.rgb*.96:alloy?diffuseColor.rgb*.61:
    vec3(glazed?.126:lamp?.058:finishID==10.?.029:.044);
  shine=mix(shine,vec3(bright?.99:glazed?.79:.48),grazing);
  outgoingLight+=shine*light*under*(1.-.35*gardenEvening);
 }
 #include <opaque_fragment>
`;
function coating(instrument, id, phase, params) {
  const mat = instrument(
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }),
    "motorcade",
  );
  const orig = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    orig(s, r);
    blades(s, phase);
    s.uniforms.motorArt = livery;
    s.uniforms.motorSurround = surroundings;
    s.uniforms.probePosition = { value: new T.Vector3(...berths[id]) };
    s.uniforms.coach = { value: params };
    s.vertexShader =
      vary +
      s.vertexShader.replace(
        "#include <beginnormal_vertex>",
        `
     #include <beginnormal_vertex>
     turnBlade(objectNormal,0.);
     float cell=max(0.,fleetFlags.z-1.);
     vec2 tile=vec2(mod(cell,4.),floor(cell*.25));
     vFleet=vec4(fleetFlags.xz,(tile*256.+5.+246.*vec2(uv.x,1.-uv.y))/1024.);
     vSill=position.y;
   `,
      );
    s.fragmentShader =
      vary +
      `
     uniform vec3 probePosition;
     uniform vec4 coach;
     uniform sampler2D motorArt,motorSurround;
   ` +
      s.fragmentShader
        // Our local radiance lookup replaces both global cube-map lookups.
        // Retain soft sky fill and Three's standard direct BRDF and shadows.
        .replace(
          "#include <lights_fragment_maps>",
          "irradiance+=vec3(.355,.393,.423)*under;",
        )
        .replace("#include <normal_fragment_maps>", finish)
        .replace("#include <opaque_fragment>", reflection);
  };
  mat.customProgramCacheKey = () => "motorcade-clearcoat";
  return mat;
}

function vehicle(root, instrument, id) {
  const air = id % 3 === 2,
    dc = id < 3;
  const [x, , z] = berths[id],
    phase = { value: new T.Vector4(1, 0, 1, 0) };
  const params = new T.Vector4(
    id % 3,
    dc ? 0 : 1,
    id === 3 || id === 5 ? 1 : 0,
    0,
  );
  const mesh = new T.Mesh(
    geometry(air, 2),
    coating(instrument, id, phase, params),
  );
  mesh.name = air
    ? dc
      ? "Marine One"
      : "Executive One"
    : "Presidential limousine";
  mesh.receiveShadow = true;
  mesh.position.set(
    x - root.position.x,
    air ? (dc ? 0.066 : 0.112) : 0,
    z - root.position.z,
  );
  mesh.rotation.y = dc ? ((air ? -1 : 1) * Math.PI) / 2 : air ? 0.2 : 0;
  if (air) {
    mesh.onBeforeShadow = beginShadow;
    mesh.onAfterShadow = endShadow;
    const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    depth.onBeforeCompile = (s) => blades(s, phase);
    depth.customProgramCacheKey = () => "motorcade-rotor-depth";
    mesh.customDepthMaterial = depth;
  }
  root.add(mesh);
  // Cars parked beyond the opaque wings are hidden from the opposite
  // approach. Test the full car including mirrors, flags and the aerial.
  const at = new T.Vector3();
  const parked = new T.Box3().setFromCenterAndSize(
    new T.Vector3(x, root.position.y + 1, z),
    dc ? new T.Vector3(5.8, 2, 2.6) : new T.Vector3(2.6, 2, 5.8),
  );
  const walls = dc
    ? [{ plane: -117, left: 40, right: 72, y: 2, top: 9.3 }]
    : [
        { plane: 52, left: 33, right: 48, y: 1, top: 6 },
        { plane: 52, left: 60, right: 75, y: 1, top: 6 },
        { plane: 76, left: 33, right: 52.25, y: 1, top: 6 },
        { plane: 76, left: 55.75, right: 75, y: 1, top: 6 },
      ];
  let current = 2;
  const close = air ? 11 : 7.4,
    mid = air ? 26 : 17;
  // Acoustic anchors stay in world space even when the camera culls the mesh.
  // Both cars point down local +Z, with the engine just behind the front axle.
  const source = {
    id,
    position: mesh.position.clone().add(root.position),
    rotorSpeed: air ? (dc ? 5 : 27) : 0,
    load: 0,
  };
  if (!air)
    source.position.add(
      new T.Vector3(0, 0.76, 1.64).applyQuaternion(mesh.quaternion),
    );
  function update(t, eye, s) {
    if (air && !dc) {
      const flight = s.bank >= 5e7 ? Math.max(0, Math.cos(t * 0.136)) ** 2 : 1;
      // Lift vertically before crossing the roofline.
      const travel = flight * T.MathUtils.smoothstep(flight, 0, 0.45);
      const lift = T.MathUtils.smoothstep(flight, 0, 0.33);
      const cruising = T.MathUtils.smoothstep(flight, 0.48, 1);
      mesh.position.set(
        -14 + (58 + 17 * Math.cos(t * 0.21)) * travel,
        0.112 + lift * (26 - cruising * (9 - Math.sin(t))),
        -20.46 + travel * (18 + 27 * Math.sin(t * 0.21)),
      );
      mesh.rotation.y = 0.2 + flight * Math.sin(t * 0.21);
      params.w = T.MathUtils.smoothstep(flight, 0, 0.25);
    }
    const d = at.copy(mesh.position).add(root.position).distanceToSquared(eye);
    if (air) {
      source.position.copy(at);
      source.position.y += mainHub[1];
      source.load = params.w;
    }
    mesh.visible = d < (air ? 162 : 112) ** 2;
    if (!mesh.visible) return;
    if (!air)
      for (const w of walls) {
        if (covers(w, eye, parked)) {
          mesh.visible = false;
          return;
        }
      }
    mesh.castShadow = air && d < 46 ** 2;
    const level =
      d < (close * (current === 0 ? 1.12 : 1)) ** 2
        ? 0
        : d < (mid * (current <= 1 ? 1.1 : 1)) ** 2
          ? 1
          : 2;
    if (level !== current) {
      current = level;
      mesh.geometry = geometry(air, level);
    }
    if (air) {
      const a = t * source.rotorSpeed,
        b = a * 3.27;
      phase.value.set(Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b));
    }
  }
  return { update, source };
}
export function fleet(root, instrument, dc, camera) {
  const vehicles = [0, 1, 2].map((i) =>
    vehicle(root, instrument, dc ? i : i + 3),
  );
  function update(t, p, s) {
    const eye = camera?.position ?? p;
    for (const v of vehicles) v.update(t, eye, s);
  }
  return Object.assign(update, { sources: vehicles.map((v) => v.source) });
}
