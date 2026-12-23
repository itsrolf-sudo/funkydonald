import * as T from "three";
import { shared } from "./light.js";

// Architectural materials use a shared linear noise tile and a per-vertex finish
// code. Surface coordinates stay in metres, including across adjacent blocks.
export function finishes(instrument) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.7,
    metalness: 0,
  });
  const vault = !instrument;
  if (instrument) instrument(mat, "estate");
  const original = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => (vault ? "treasury-v1" : "villa-v1");
  mat.onBeforeCompile = (s, r) => {
    original(s, r);
    s.uniforms.estateTime = shared.time;
    s.uniforms.grainMap = shared.macro;
    s.vertexShader =
      "attribute float finish; varying float fKind; varying vec3 fP, fN; uniform float estateTime;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
     #include <begin_vertex>
     fP=position;fN=normal; fKind=finish;
     if(finish>11.5 && finish<12.5) transformed.x+=.124*sin(position.x*.54+position.y*1.26+position.z*.36+estateTime*1.7);
     if(finish>9.5 && finish<10.5) transformed.y+=.024*sin(position.x*2.+position.z*1.2+estateTime*3.)+.017*sin(position.z*2.9+position.x*.58-estateTime*2.);
    `,
      );
    s.fragmentShader =
      "varying float fKind; varying vec3 fP, fN; uniform float estateTime; uniform sampler2D grainMap;\n" +
      s.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `
    #include <normal_fragment_maps>
    vec3 fd=abs(fN);
    vec2 plan=fd.y>max(fd.x,fd.z)?fP.xz:(fd.z>fd.x?fP.xy:fP.zy);
    vec2 gr=texture2D(grainMap,plan*.27).rg;
    float grain=gr.x+.52*gr.y;
    float ft=floor(fKind+.5);
    float line;
    vec3 pigment=diffuseColor.rgb;
    if(ft==1.){
       // Spanish barrel tiles, mortar shadow and graduated clay.
       vec2 barrel=(fd.z>fd.x?plan:plan.yx)*vec2(5.,3.);
       float roll=sin(barrel.x*6.28318);
       pigment*=.74+.19*roll+.29*fract(barrel.y)+gr.y*.37;
       pigment*=1.-.37*smoothstep(.84,.98,fract(barrel.y));
       normal=normalize(normal+.34*vec3(cos(barrel.x*6.28318),0.,0.));
    } else if(ft==2. || ft==11.){
       vec2 tile=plan*(ft==11.?1.25:.98);
       vec2 edge=abs(fract(tile)-.5);
       float seam=smoothstep(.477,.5,max(edge.x,edge.y));
       float alt=mod(floor(tile.x)+floor(tile.y),2.);
       float vein=abs(sin(plan.x*1.45+plan.y*2.7+grain*8.+sin(plan.y)));
       pigment*=.88+.24*grain-.12*alt-.35*seam-.22*pow(vein,30.);
       roughnessFactor=ft==11.?.75:.26;
    }else if(ft==3.){
       roughnessFactor=.12;metalnessFactor=.42;
       totalEmissiveRadiance+=vec3(.09,.18,.23)*(.34+.36*sin(plan.y));
    }else if(ft==4.){
       pigment*=.78+.52*grain;
       normal=normalize(normal+vec3(gr-.25,0.)*.09);
    }else if(ft==5.||ft==6.){
       vec2 q=fract(plan*.74)-.5;
       float a=atan(q.y,q.x+.0001);
       float medallion=length(q)+.08*cos(8.*a);
       float detail=1.-smoothstep(.005,.031,abs(medallion-.31));
       pigment=mix(pigment,vec3(.84,.46,.092),detail*.69);
       pigment*=.73+grain*.58;
    }else if(ft==7.){
       pigment*=.85+.38*grain-.23*smoothstep(.96,1.,fract(plan.x*1.57));
       roughnessFactor=.32;
    }else if(ft==8.){
       metalnessFactor=.78;roughnessFactor=.24;
       totalEmissiveRadiance+=pigment*(.19+.20*grain);
    }else if(ft==9.){
       totalEmissiveRadiance+=pigment*3.;
    }else if(ft==10.){
       vec2 r1=texture2D(grainMap,plan*.17+estateTime*vec2(.023,.014)).xy;
       vec2 r2=texture2D(grainMap,plan*.3+estateTime*vec2(.026,-.04)).yx;
       vec3 waves=vec3(r1.x+r2.x-.52,0.,r1.y+r2.y-.55);
       normal=normalize(normal+mat3(viewMatrix)*waves*.41);
       float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
       pigment=mix(pigment,vec3(.25,.42,.55),rim*.85);
       float surf=1.-smoothstep(0.,.38,abs(fP.x-35.+waves.x*2.+sin(fP.z*1.5+estateTime)*.87));
       pigment=mix(pigment,vec3(.83,.9,.88),surf);
       roughnessFactor=.18;metalnessFactor=.15;
    }else if(ft==12.||ft==13.){
       pigment*=.7+.76*grain;
       totalEmissiveRadiance+=pigment*.095;
    }
    diffuseColor.rgb=pigment;
    totalEmissiveRadiance+=pigment*(${vault ? ".13" : ".095*(1.-smoothstep(3.,5.,fP.y))"});
    `,
      );
  };
  return mat;
}

// Stamp primitive meshes directly into a single indexed vertex stream per
// visibility group. No per-column, window, moulding or railing draw calls.
export function builder(material) {
  const box = new T.BoxGeometry(1, 1, 1),
    round = new T.SphereGeometry(1, 9, 6),
    pin = new T.CylinderGeometry(1, 1, 1, 12),
    taper = new T.CylinderGeometry(0.65, 1, 1, 10),
    disk = new T.CylinderGeometry(1, 1, 1, 28),
    ring = new T.TorusGeometry(1, 0.075, 5, 24),
    m = new T.Matrix4(),
    n = new T.Matrix3(),
    p = new T.Vector3(),
    q = new T.Quaternion(),
    norm = new T.Vector3(),
    c = new T.Color(),
    rot = new T.Euler(),
    unit = new T.Vector3(0, 1, 0);
  let v = [],
    f = [],
    color = [],
    indices = [],
    ns = [];
  function stamp(
    g,
    tint,
    k,
    x,
    y,
    z,
    w = 1,
    h = 1,
    d = 1,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const base = f.length;
    if (typeof rx === "object") q.copy(rx);
    else q.setFromEuler(rot.set(rx, ry, rz, "YXZ"));
    m.compose(p.set(x, y, z), q, norm.set(w, h, d));
    n.getNormalMatrix(m);
    const { position, normal } = g.attributes;
    c.set(tint);
    for (let j = 0; j < position.count; j++) {
      p.fromBufferAttribute(position, j).applyMatrix4(m);
      norm.fromBufferAttribute(normal, j).applyNormalMatrix(n);
      v.push(p.x, p.y, p.z);
      ns.push(norm.x, norm.y, norm.z);
      color.push(c.r, c.g, c.b);
      f.push(k);
    }
    if (g.index) for (const i of g.index.array) indices.push(base + i);
    else for (let i = 0; i < position.count; i++) indices.push(base + i);
  }
  function rod(tint, k, a, b, r, square = false) {
    norm.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const length = norm.length();
    q.setFromUnitVectors(unit, norm.normalize());
    stamp(
      square ? box : pin,
      tint,
      k,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      r,
      length,
      r,
      q,
    );
  }
  function flush(parent, name, shadow = true) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(ns, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
    g.setAttribute("finish", new T.Float32BufferAttribute(f, 1));
    g.setIndex(indices);
    v = [];
    ns = [];
    f = [];
    indices = [];
    color = [];
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    parent.add(mesh);
    return mesh;
  }
  return {
    stamp,
    rod,
    flush,
    box: (...a) => stamp(box, ...a),
    pin: (...a) => stamp(pin, ...a),
    taper: (...a) => stamp(taper, ...a),
    disk: (...a) => stamp(disk, ...a),
    ring: (...a) => stamp(ring, ...a),
    orb: (...a) => stamp(round, ...a),
  };
}
