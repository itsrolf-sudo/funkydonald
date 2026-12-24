import * as T from "three";
import { crowdBuilder } from "./crowdTools.js";
import { civicBody } from "./civicBody.js";
import { civicHead } from "./civicHead.js";
import { head } from "./crowdHead.js";
import { body } from "./crowdBody.js";
import { appearance, pose, stride } from "./crowdMotion.js";

const atlas = { value: null },
  models = new Map();
const roles = ["agent", "press", "suit", "gown", "official"];
const offices = ["delegate", "member", "security", "trader", "broker"];
// The viewfinder decal and three tiny badges occupy independent quarters
// of the same tile. Adjust the geometry once so the shader and samplers
// stay shared across all districts.
function insetBadges(g) {
  const { crowdFlags: flags, uv } = g.attributes;
  for (let i = 0; i < flags.count; i++) {
    const tile = flags.getZ(i) - 1;
    const cell = tile === 7 ? 0 : tile - 19;
    if (cell < 0 || cell > 3) continue;
    flags.setZ(i, 8);
    uv.setXY(
      i,
      ((cell & 1) * 128 + 118 * uv.getX(i)) / 246,
      (cell < 2 ? 128 : 0) / 246 + (118 / 246) * uv.getY(i),
    );
  }
}
function model(role, level) {
  const key = role + level;
  if (!models.has(key)) {
    const b = crowdBuilder();
    const civic = offices.includes(role);
    (civic ? civicBody : body)(b, role, level);
    (civic ? civicHead : head)(b, role, level);
    const g = b.finish();
    if (civic || role === "press") insetBadges(g);
    if (civic) {
      // Keep the tiny lid and spectacle offsets in full precision. The
      // badges occupy at most 246 texels and their UVs need just one byte.
      const { normal, uv, position, crowdFlags } = g.attributes;
      // On skin, reuse the badge coordinates for the complexion patch.
      // Front weight goes to zero behind the ears and on the hands.
      for (let i = 0; i < crowdFlags.count; i++) {
        if (crowdFlags.getX(i) !== 1) continue;
        const joint = crowdFlags.getY(i);
        const weight =
          joint >= 7 && joint <= 10
            ? T.MathUtils.smoothstep(position.getZ(i), 0.015, 0.091)
            : 0;
        uv.setXY(i, weight, 0);
      }
      g.setAttribute(
        "normal",
        new T.Int8BufferAttribute(
          Int8Array.from(normal.array, (n) => Math.round((n * 127) / 32767)),
          3,
          true,
        ),
      );
      g.setAttribute(
        "uv",
        new T.Uint8BufferAttribute(
          Uint8Array.from(uv.array, (u) => Math.round(u / 257)),
          2,
          true,
        ),
      );
    }
    models.set(key, g);
  }
  return models.get(key);
}
export async function loadPeople(texLoad) {
  // Yield between fittings during preloading. Geometry and textures are shared
  // by the reception rooms, the exterior crowds and the pursuit system.
  const task = texLoad("reception.ktx2");
  for (const role of [...roles, ...offices]) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    for (let i = 0; i < 3; i++) model(role, i);
  }
  const t = await task;
  t.flipY = false;
  t.needsUpdate = true;
  atlas.value = t;
}

const joints = `
attribute vec3 crowdFlags;
attribute float seat;
uniform highp sampler2D castPose;
vec4 dataAt(int col){
 return texelFetch(castPose,ivec2(col,int(seat)),0);
}
mat3x4 costumeJoint(){
 int i=3*int(crowdFlags.y);
 return mat3x4(dataAt(i),dataAt(i+1),dataAt(i+2));
}
vec3 fitted(vec3 p,vec4 actor){
 if(crowdFlags.y>=7. && crowdFlags.y<=10.){
   // Joint-independent morph keeps brows, glasses and jaw attached.
   vec4 face=dataAt(62);
   float jaw=1.-smoothstep(1.487,1.622,p.y);
   float crown=smoothstep(1.675,1.798,p.y);
   p.x=p.x*actor.z*(1.+face.x*jaw)+crown*face.y;
   p.z*=1.+face.z*jaw;
   p.y+=face.w*crown;
   p.y=1.46+(p.y-1.46)*actor.w;
 }
 return p;
}
`;
const varying = `
varying vec4 vCloth;
varying vec4 vTint;
varying vec2 vDetail;
`;
const figure = `
 mat3x4 joint=costumeJoint();
 vec4 artist=dataAt(63);
 float kind=crowdFlags.x;
 vec4 pigment=dataAt(42+int(kind));
 vec3 rest=fitted(position,artist);
 rest.x+=pigment.w;
 vec3 dressed=vec4(rest,1.)*joint;
 vec3 objectNormal=vec4(normal,0.)*joint;
 vTint=vec4(pigment.rgb,artist.x);
 // Detail coordinates stay fixed to the garment as each limb bends.
 float u=position.x+position.z*.63;
 if(kind==2.) u=position.x+position.z*.69;
 // Uncouple fibre direction, skin markings and tie motifs across instances.
 if(artist.x<0.) u+=artist.x*(kind==2.?position.y*.22:.47);
 vDetail=vec2(u,position.y+position.z*.28);
 // Keep the face within one skin swatch, including both temples.
 if(kind==1. && crowdFlags.y>=7. && crowdFlags.y<=10.){
   vDetail=artist.x<0.? (vec2(.5)+(position.xy-vec2(0.,1.622))/.364)/7.5
                       : vDetail*.29+vec2(.067,.014);
 }
 float swatch=kind==3.?(artist.y>.5?10.:8.):kind==4.?9.:kind==5.?11.:
   kind==2.?12.:kind==1.?13.:kind==6.?14.:kind==7.||kind==13.?15.:-1.;
 vCloth=vec4(kind,crowdFlags.z>.5?crowdFlags.z-1.:swatch,uv);
`;
const fabric = `
 #include <normal_fragment_maps>
 float kind=floor(vCloth.x+.5),swatch=floor(vCloth.y+.5);
 bool skin=kind==1.||kind==15.||kind==17.;
 bool glass=kind==9.||kind==11.||kind==16.||kind>=18.;
 bool metal=kind==8.||kind==12.;
 bool silk=swatch==10.||swatch==11.;
 bool hair=kind==2.;
 vec3 tint=vTint.rgb;
 float weave=.0;
 vec2 xy=swatch<8.?vCloth.zw:vDetail*(silk?4.4:hair?5.:7.5);
 // When the weave becomes sub-pixel, converge to the mean pigment
 // and skip its texture lookup. Preserve legible ID and camera artwork.
 vec2 d1=dFdx(xy)*.24,d2=dFdy(xy)*.24;
 float footprint=max(dot(d1,d1),dot(d2,d2));
 float fidelity=1.-smoothstep(.000006,.00012,footprint);
 #ifdef HAS_PLACARDS
 vec2 paperWidth=vec2(502.,246.)/1024.;
 vec2 px=dFdx(vCloth.zw)*paperWidth;
 vec2 py=dFdy(vCloth.zw)*paperWidth;
 if(swatch>=16.){
    vec2 cell=vec2(mod(swatch,2.),floor((swatch-16.)*.5));
    vec2 pt=cell*vec2(.5,.25)+5./1024.+paperWidth*vec2(vCloth.z,1.-vCloth.w);
    float limiter=inversesqrt(max(1.,max(dot(px,px),dot(py,py))*55000.));
    vec2 slope=vec2(limiter,-limiter);
    vec3 pigment=textureGrad(placards,pt,px*slope,py*slope).rgb;
    tint*=pow(pigment,vec3(2.2));
    // Warm transmission through the paper. The timber and hardware stay opaque.
    totalEmissiveRadiance+=tint*vec3(.115,.099,.081);
 }else
 #endif
 if(swatch>=0. && (swatch<8. || fidelity>0.)){
    float width=inversesqrt(max(1.,footprint*64000.));
    vec2 local=swatch<8.?xy:fract(xy);
    vec2 grid=vec2(mod(swatch,4.),floor(swatch*.25));
    vec2 st=(grid*256.+5.+246.*vec2(local.x,1.-local.y))/1024.;
    vec3 texel=textureGrad(finery,st,d1*vec2(width,-width),d2*vec2(width,-width)).rgb;
    if(swatch<8.)tint*=pow(texel,vec3(2.2));
    else{
      weave=(texel.r-.91)*fidelity;
      if(vTint.w<0.){
        // The same filtered sample carries cloth, strand and pore slopes.
        // Project those onto the screen axes via the actual posed UVs, so
        // turning a head or curling a wrist turns its specular detail too.
        vec2 slope=texel.gb-vec2(128./255.);
        if(skin){
          // The skin tile stores cavity light and vascular colour instead.
          float strength=vCloth.z*fidelity;
          tint*=1.+strength*(slope.x*2.35+slope.y*vec3(.36,-1.18,-.91));
        }else{
          vec2 bend=vec2(dot(slope,d1),dot(slope,d2));
          float gain=-vTint.w*fidelity*inversesqrt(max(footprint,1.e-10));
          normal=normalize(normal+vec3(bend*gain*(hair?1.16:.91),0.));
        }
      }
      tint*=clamp(1.+weave*(hair?2.6:skin?.98:1.9),.48,1.42);
    }
 }
 diffuseColor.rgb*=tint;
 roughnessFactor=metal?.26:glass?.15:kind==7.||kind==13.?.32:skin?.53:hair?.41:silk?.36:.72;
 roughnessFactor=clamp(roughnessFactor-.68*weave,.15,.92);
 metalnessFactor=metal?.75:glass?.19:0.;
 if(kind==10.)totalEmissiveRadiance+=vec3(.09)+max(0.,vTint.w)*vec3(7.,8.,10.);
`;
export function crowdMaterials(instrument, table, signs) {
  const mat = instrument(
    new T.MeshStandardMaterial({ vertexColors: true }),
    "entourage",
  );
  if (signs) {
    mat.defines.HAS_PLACARDS = 1;
    mat.customProgramCacheKey = () => "entourage-placard-v1";
  }
  const base = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    base(s, r);
    s.uniforms.castPose = { value: table };
    s.uniforms.finery = atlas;
    if (signs) s.uniforms.placards = signs;
    s.vertexShader =
      joints +
      varying +
      s.vertexShader
        .replace("#include <beginnormal_vertex>", figure)
        .replace("#include <begin_vertex>", "vec3 transformed=dressed;");
    s.fragmentShader =
      varying +
      (signs ? "uniform sampler2D placards;\n" : "") +
      "uniform sampler2D finery;\n" +
      s.fragmentShader
        .replace("#include <normal_fragment_maps>", fabric)
        .replace(
          "#include <opaque_fragment>",
          `
        float edge=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
        if(hair||silk)outgoingLight+=(.05+.31*diffuseColor.rgb)*edge*edge;
        if(skin)outgoingLight+=vec3(.127,.063,.037)*diffuseColor.rgb*(.67+edge);
        if(glass)outgoingLight+=vec3(.12,.17,.23)*edge*edge;
        if(kind==19.)outgoingLight+=.34*diffuseColor.rgb;
        #include <opaque_fragment>
     `,
        );
  };
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  depth.onBeforeCompile = (s) => {
    s.uniforms.castPose = { value: table };
    s.vertexShader =
      joints +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "vec3 transformed=vec4(fitted(position,dataAt(63)),1.)*costumeJoint();",
      );
  };
  depth.customProgramCacheKey = () => "entourage-shadow-v1";
  return { mat, depth };
}

// One draw per visible costume and level, no materials per person. The
// compact depth batch includes off-camera people who can cast into view.
function group(root, source, capacity, mat, depth) {
  const g = new T.BufferGeometry();
  for (const [name, attr] of Object.entries(source.attributes))
    g.setAttribute(name, attr);
  g.setIndex(source.index);
  const seat = new T.InstancedBufferAttribute(new Uint8Array(capacity), 1);
  seat.setUsage(T.DynamicDrawUsage);
  g.setAttribute("seat", seat);
  const m = new T.InstancedMesh(g, mat, capacity);
  m.userData.crowd = true;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.count = 0;
  m.visible = false;
  m.frustumCulled = false;
  if (depth) {
    m.name = "Staff shadow silhouettes";
    m.castShadow = true;
    m.customDepthMaterial = depth;
    g.setDrawRange(0, 0);
    g.userData.shadowRange = { start: 0, count: g.index.count };
    m.onBeforeShadow = () => g.setDrawRange(0, g.index.count);
    m.onAfterShadow = () => g.setDrawRange(0, 0);
  } else m.receiveShadow = true;
  root.add(m);
  return m;
}
function append(m, a) {
  const i = m.count++;
  const seat = m.geometry.attributes.seat;
  if (
    a.mobile ||
    seat.array[i] !== a.id ||
    !m.userData.ready ||
    i >= m.userData.lastCount
  ) {
    m.setMatrixAt(i, a.matrix);
    seat.setX(i, a.id);
    m.userData.changed = true;
  }
}

export function ensemble(root, instrument, actors, camera, civic = false) {
  const data = new Float32Array(stride * 4 * actors.length);
  const table = new T.DataTexture(
    data,
    stride,
    actors.length,
    T.RGBAFormat,
    T.FloatType,
  );
  const { mat, depth } = crowdMaterials(instrument, table);
  const groups = [],
    levels = {};
  const shadow = group(root, model("suit", 2), actors.length, mat, depth);
  groups.push(shadow);
  for (const role of civic ? offices : roles) {
    const n = actors.filter((a) => a.role === role).length;
    if (!n) continue;
    levels[role] = [0, 1, 2].map((i) => {
      const m = group(root, model(role, i), n, mat);
      m.name = (civic ? "District • " : "Reception • ") + role + " " + i;
      groups.push(m);
      return m;
    });
  }
  actors.forEach((a, i) => {
    a.id = i;
    a.seed ??= i + 1;
    a.gaze = 0;
    a.pair ??= a.seed;
    a.lead = a.seed % 2;
    a.next = -1;
    a.lod = 2;
    a.matrix ??= new T.Matrix4();
    appearance(data, i, a);
    // A view of the two shin joints, shared with the moving shoe shadows.
    if (civic && a.mobile) {
      const shin = i * stride * 4 + 3 * 12;
      a.shins = data.subarray(shin, shin + 24);
    }
  });
  const view = new T.Matrix4(),
    frustum = new T.Frustum();
  const bounds = new T.Sphere(new T.Vector3(), 1.19);
  // Bound the full cast along the low afternoon sun, including off-screen feet.
  const castArea = new T.Box3();
  function shadowInView(a) {
    if (!camera) return true;
    const { x, y, z } = a.pos;
    castArea.min.set(x - 2.92, y - 0.15, z - 0.69);
    castArea.max.set(x + 0.69, y + 2.08, z + 7.9);
    return frustum.intersectsBox(castArea);
  }
  const detailed = civic ? 4.12 ** 2 : 5.05 ** 2;
  const keepDetail = civic ? 4.52 ** 2 : 5.65 ** 2;
  const medium = civic ? 10.4 ** 2 : 11.1 ** 2;
  const keepMedium = civic ? 11.5 ** 2 : 12.3 ** 2;
  let visible = false;
  return (t, p, occluded) => {
    let changed = false,
      any = false;
    const eye = camera?.position ?? p;
    if (camera)
      frustum.setFromProjectionMatrix(
        view.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
    for (const m of groups) m.count = 0;
    for (const a of actors) {
      if (!a.active) continue;
      const center = bounds.center.copy(a.pos);
      center.y += 0.93;
      const d2 = eye.distanceToSquared(center);
      if (d2 > (civic ? 42 * 42 : 68 * 68)) continue;
      const inView = !camera || frustum.intersectsSphere(bounds);
      const cast = !a.inside && d2 < 17 ** 2 && (inView || shadowInView(a));
      if ((!inView && !cast) || (occluded && occluded(a, eye))) continue;
      // Hysteresis keeps figures near a threshold in the same batch.
      const level = !inView
        ? 2
        : d2 < (a.lod === 0 ? keepDetail : detailed)
          ? 0
          : d2 < (a.lod < 2 ? keepMedium : medium)
            ? 1
            : 2;
      if (inView) {
        append(levels[a.role][level], a);
        if (civic && level < 2) a.contact = true;
      }
      if (cast) append(shadow, a);
      if (
        a.mobile ||
        level < a.lod ||
        t >= a.next ||
        a.next > t + 0.25 ||
        level === 0
      ) {
        if (
          !a.mobile &&
          (a.role === "agent" || a.role === "security" || a.role === "press")
        ) {
          const x = p.x - a.pos.x,
            z = p.z - a.pos.z;
          const r2 = x * x + z * z;
          let target = 0;
          if (r2 < 75) {
            const delta = Math.atan2(x, z) - a.yaw;
            const cosine = Math.cos(delta);
            target =
              T.MathUtils.clamp(
                Math.atan2(Math.sin(delta), cosine),
                -0.72,
                0.72,
              ) *
              T.MathUtils.smoothstep(cosine, -0.8, 0.03) *
              (1 - T.MathUtils.smoothstep(r2, 6, 75));
          }
          const dt = Math.max(0, t - (a.last ?? t - 0.016));
          a.gaze = T.MathUtils.damp(a.gaze, target, 4.8, dt);
        }
        pose(data, a.id, a, t, level);
        a.last = t;
        a.next = t + (level === 0 ? 0 : level === 1 ? 0.032 : 0.098);
        // The first bright frame must coincide with the shutter even at low LOD.
        if (inView && a.nextFlash < a.next) a.next = a.nextFlash;
        changed = true;
      }
      a.lod = level;
      any = true;
    }
    if (changed) table.needsUpdate = true;
    if (!visible && !any) return;
    visible = any;
    for (const m of groups) {
      m.visible = m.count > 0;
      if (m.visible && m.userData.changed) {
        m.geometry.attributes.seat.needsUpdate =
          m.instanceMatrix.needsUpdate = true;
        m.userData.changed = false;
        m.userData.ready = true;
      }
      m.userData.lastCount = m.count;
    }
  };
}
