// The press corps uses one batch per profession. Each vertex carries a rigid
// part number so the shoes, arms, head and equipment can share a walk cycle.
import * as T from "three";
import { height } from "./palaceFloor.js";
import { obstruction, pushOut, refuge } from "./regions.js";
import { audioContext } from "./footsteps.js";
import { riparian } from "./riverbed.js";
import { onSpan } from "./bridgeFloor.js";

const TAU = Math.PI * 2,
  black = 0x12151e,
  white = 0xfff9e7,
  red = 0xd2222d,
  navy = 0x142449,
  sky = 0x398bbb,
  gold = 0xffb925,
  silver = 0xb9c5cd,
  oak = 0x743c22;
const cube = new T.BoxGeometry(),
  globe = new T.SphereGeometry(0.5, 10, 8),
  dome = new T.SphereGeometry(0.5, 15, 10),
  post = new T.CylinderGeometry(0.5, 0.5, 1, 12),
  cone = new T.CylinderGeometry(0.43, 0.5, 1, 12),
  ring = new T.TorusGeometry(0.5, 0.069, 5, 19),
  stud = new T.SphereGeometry(0.5, 7, 5);

// Bake a coloured, indexed model once, including the normal transform of
// every ellipsoid. No bones, texture downloads, per-character or per-frame meshes.
function sculpt() {
  const position = [],
    normal = [],
    color = [],
    part = [],
    index = [];
  const ob = new T.Object3D(),
    v = new T.Vector3(),
    n = new T.Matrix3(),
    c = new T.Color();
  let section = 0;
  function add(g, x, y, z, w, h, d, hex, rz = 0, rx = 0, ry = 0) {
    ob.position.set(x, y, z);
    ob.rotation.set(rx, ry, rz, "YXZ");
    ob.scale.set(w, h, d);
    ob.updateMatrix();
    n.getNormalMatrix(ob.matrix);
    c.setHex(hex);
    const offset = part.length,
      a = g.attributes;
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i);
      const tint = 0.88 + 0.22 * v.y;
      v.applyMatrix4(ob.matrix);
      position.push(v.x, v.y, v.z);
      v.fromBufferAttribute(a.normal, i).applyNormalMatrix(n);
      normal.push(v.x, v.y, v.z);
      color.push(c.r * tint, c.g * tint, c.b * tint);
      part.push(section);
    }
    for (const j of g.index.array) index.push(offset + j);
  }
  function pack() {
    const g = new T.BufferGeometry();
    for (const [k, list, dim] of [
      ["position", position, 3],
      ["normal", normal, 3],
      ["color", color, 3],
      ["piece", part, 1],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(list, dim));
    g.setIndex(index);
    g.computeBoundingSphere();
    return g;
  }
  return {
    add,
    pack,
    set: (i) => {
      section = i;
    },
    box: (...values) => add(cube, ...values),
    orb: (...values) => add(globe, ...values),
    dot: (...values) => add(stud, ...values),
  };
}

function correspondent(role) {
  const { add, pack, set, box, orb, dot } = sculpt();
  const press = role === 0,
    agent = role === 1;
  const hair = press ? 0x793822 : agent ? 0x271918 : 0xe2d9cc;
  const skin = press ? 0xe3a377 : agent ? 0xac6544 : 0xf0aa81;
  const cheek = press ? 0xd78b64 : agent ? 0x914e34 : 0xe99972;
  const jacket = press ? 0x31567f : agent ? 0x2d363b : navy;
  const shirt = agent ? 0x99b9c3 : white;
  const pants = press ? 0x82644b : agent ? 0x22242b : 0x232840;
  const tie = agent ? black : red;
  add(cone, 0, 0.692, 0, 0.512, 0.512, 0.361, jacket);
  orb(0, 0.791, 0.005, 0.557, 0.33, 0.368, jacket);
  orb(0, 0.584, 0.007, 0.513, 0.29, 0.371, jacket);
  box(0, 0.785, 0.178, 0.168, 0.27, 0.036, shirt);
  dot(0, 0.838, 0.211, 0.074, 0.067, 0.044, tie);
  box(0, 0.724, 0.204, 0.05, 0.176, 0.041, tie);
  for (let i = 0; i < 2; i++)
    dot(0, 0.586 - 0.075 * i, 0.187, 0.028, 0.028, 0.021, gold);
  orb(0, 0.961, 0.01, 0.237, 0.22, 0.24, skin);
  for (const side of [-1, 1]) {
    box(0.095 * side, 0.764, 0.18, 0.082, 0.348, 0.049, jacket, -side * 0.387);
    box(0.068 * side, 0.869, 0.199, 0.083, 0.089, 0.037, shirt, -side * 0.42);
    // Thigh and shin pivot separately, the heel folds on the backswing.
    set(side < 0 ? 1 : 2);
    orb(0.126 * side, 0.387, 0, 0.211, 0.314, 0.206, pants);
    set(side < 0 ? 3 : 4);
    orb(0.126 * side, 0.203, 0, 0.187, 0.284, 0.174, pants);
    orb(0.126 * side, 0.088, 0.043, 0.217, 0.163, 0.356, black);
    orb(
      0.126 * side,
      0.048,
      0.043,
      0.221,
      0.069,
      0.359,
      press ? 0x4e301d : 0x171418,
    );
    box(
      0.126 * side,
      0.149,
      0.102,
      0.124,
      0.024,
      0.056,
      press ? white : 0x413d3f,
    );
    set(side < 0 ? 5 : 6);
    const forward = press || side > 0;
    orb(
      0.273 * side,
      0.745,
      0.038,
      0.188,
      0.31,
      0.196,
      jacket,
      side * 0.233,
      forward ? -0.48 : 0,
    );
    if (forward) {
      orb(0.287 * side, 0.727, 0.205, 0.171, 0.344, 0.183, jacket, 0, 0.91);
      orb(0.283 * side, 0.814, 0.317, 0.159, 0.081, 0.149, shirt, 0, 0.81);
      orb(0.282 * side, 0.853, 0.361, 0.165, 0.159, 0.164, skin);
      dot(0.218 * side, 0.896, 0.353, 0.086, 0.088, 0.102, skin);
    } else {
      orb(-0.29, 0.533, 0.018, 0.168, 0.279, 0.161, jacket, 0, -0.18);
      orb(-0.28, 0.452, 0.048, 0.152, 0.087, 0.148, shirt);
      orb(-0.282, 0.392, 0.069, 0.165, 0.184, 0.189, skin);
      box(
        -0.355,
        0.246,
        0.067,
        0.125,
        0.314,
        0.438,
        agent ? 0x58322a : 0x36373e,
      );
      box(-0.355, 0.376, 0.067, 0.136, 0.043, 0.444, oak);
      for (const j of [-1, 1])
        box(-0.432, 0.341, 0.071 + j * 0.146, 0.027, 0.061, 0.046, gold);
    }
    set(0);
  }
  set(7);
  const w = press ? 0.737 : agent ? 0.711 : 0.789;
  add(dome, 0, 1.256, 0, w, 0.74, 0.678, skin);
  orb(0, 1.106, 0.074, w * 0.889, 0.432, 0.533, skin);
  dot(0, 1.189, 0.337, 0.143, 0.121, 0.151, cheek);
  orb(0, 1.069, 0.328, 0.181, 0.063, 0.034, 0x59261d, agent ? -0.1 : 0.085);
  if (press) orb(0, 1.079, 0.336, 0.159, 0.035, 0.033, white, 0.085);
  orb(0, 1.424, -0.076, w * 1.039, 0.486, 0.614, hair);
  orb(0, 1.531, 0.087, w, 0.292, 0.471, hair);
  orb(0.143, 1.565, 0.156, 0.467, 0.244, 0.336, hair, -0.279);
  for (const side of [-1, 1]) {
    dot(side * w * 0.488, 1.191, 0, 0.147, 0.193, 0.128, cheek);
    dot(side * w * 0.5, 1.209, 0.041, 0.107, 0.158, 0.089, skin);
    orb(
      side * w * 0.426,
      1.345,
      -0.036,
      0.155,
      0.31,
      0.323,
      hair,
      side * 0.237,
    );
    dot(side * 0.197, 1.165, 0.237, 0.16, 0.121, 0.087, cheek);
    if (agent) {
      orb(
        side * 0.148,
        1.304,
        0.289,
        0.304,
        0.167,
        0.117,
        black,
        -side * 0.111,
        0,
        side * 0.251,
      );
      box(
        side * 0.166,
        1.339,
        0.336,
        0.089,
        0.014,
        0.011,
        0x577d99,
        -0.24,
        0,
        side * 0.32,
      );
      box(0, 1.326, 0.327, 0.13, 0.021, 0.027, black);
    } else {
      orb(
        side * 0.132,
        1.272,
        0.274,
        0.173,
        0.193,
        0.131,
        white,
        -side * 0.127,
      );
      orb(side * 0.114, 1.258, 0.326, 0.099, 0.128, 0.047, 0x3b281d);
      dot(side * 0.113, 1.251, 0.341, 0.071, 0.097, 0.029, black);
      dot(side * 0.113 + 0.014, 1.277, 0.358, 0.026, 0.032, 0.016, white);
      orb(side * 0.136, 1.378, 0.283, 0.23, 0.056, 0.065, hair, side * 0.224);
      if (!press)
        add(ring, 0.14 * side, 1.273, 0.345, 0.216, 0.209, 0.213, gold);
    }
    if (!press && !agent)
      for (let k = 0; k < 3; k++)
        orb(side * 0.293, 1.502 - 0.07 * k, -0.124, 0.272, 0.179, 0.319, hair);
  }
  if (press) {
    // A broad-brimmed press hat with a tucked credential.
    orb(0, 1.531, 0.021, 1.014, 0.089, 0.926, 0x68452a);
    add(cone, 0, 1.643, -0.033, 0.706, 0.259, 0.617, 0xb3814e);
    orb(0, 1.765, -0.033, 0.612, 0.101, 0.554, 0xb3814e);
    add(post, 0, 1.599, -0.033, 0.713, 0.101, 0.616, 0x39251d);
    box(0.114, 1.662, 0.296, 0.242, 0.142, 0.03, white, 0.112);
    for (let j = -2; j <= 2; j++)
      box(
        0.112 + j * 0.034,
        1.669 + 0.004 * j,
        0.319,
        0.018,
        0.058,
        0.014,
        red,
        0.11,
      );
    set(8);
    box(0, 0.898, 0.385, 0.516, 0.312, 0.229, black);
    box(0, 0.963, 0.461, 0.478, 0.117, 0.104, 0x4c5969);
    for (const [z, r, d, c] of [
      [0.528, 0.301, 0.142, black],
      [0.597, 0.304, 0.031, red],
      [0.623, 0.299, 0.057, black],
      [0.657, 0.244, 0.025, silver],
      [0.675, 0.226, 0.03, 0x142336],
    ])
      add(post, 0, 0.922, z, r, d, r, c, 0, TAU / 4);
    dot(0.018, 0.943, 0.694, 0.148, 0.137, 0.046, 0x306f90);
    dot(-0.034, 0.972, 0.712, 0.061, 0.054, 0.031, white);
    box(0, 1.114, 0.421, 0.261, 0.119, 0.137, black);
    box(0, 1.114, 0.496, 0.232, 0.088, 0.031, white);
  } else {
    if (agent) {
      box(-0.16, 0.764, 0.154, 0.088, 0.115, 0.044, gold, -0.114);
      dot(-0.16, 0.769, 0.185, 0.059, 0.061, 0.027, navy);
      box(0.184, 0.862, 0.162, 0.12, 0.061, 0.037, black);
    } else {
      box(0.168, 0.838, 0.159, 0.077, 0.049, 0.018, red);
      box(0.147, 0.85, 0.177, 0.034, 0.024, 0.012, sky);
      box(-0.167, 0.737, 0.164, 0.099, 0.037, 0.032, white);
      box(0, 1.295, 0.345, 0.065, 0.018, 0.015, gold);
    }
    set(8);
    box(0.241, 0.867, 0.42, 0.335, 0.412, 0.04, agent ? oak : navy, -0.16);
    box(0.241, 0.867, 0.451, 0.293, 0.368, 0.018, white, -0.16);
    box(0.267, 1.037, 0.466, 0.124, 0.049, 0.026, silver, -0.16);
    for (let i = 0; i < 6; i++)
      box(
        0.249 - i * 0.007,
        0.967 - i * 0.043,
        0.465,
        i === 0 ? 0.124 : 0.226,
        i === 0 ? 0.043 : 0.016,
        0.008,
        i === 0 ? red : agent ? black : navy,
        -0.16,
      );
    dot(0.348, 0.832, 0.45, 0.069, 0.12, 0.071, skin);
  }
  return pack();
}

const walkShader = `
attribute float piece;
attribute vec4 gait;
mat2 spin(float t){return mat2(cos(t),sin(t),-sin(t),cos(t));}
void animateChase(inout vec3 v,inout vec3 n){
  float angle=gait.x,amp=gait.y,alarm=gait.z,dizzy=gait.w;
  float beat=sin(angle),side=mod(piece,2.)<.5?1.:-1.;
  float leg=-side*beat*.69*amp;
  float bounce=amp*.044*abs(cos(angle));
  v.y+=bounce;
  if(piece>.5&&piece<4.5){
    if(piece>2.5){
      mat2 knee=spin(-max(0.,side*cos(angle))*.68*amp);
      v.yz=knee*(v.yz-vec2(.274,0.))+vec2(.274,0.);
      n.yz=knee*n.yz;
    }
    mat2 hip=spin(leg);
    v.yz=hip*(v.yz-vec2(.489,0.))+vec2(.489,0.);
    n.yz=hip*n.yz;
  }
  if(piece>4.5&&piece<6.5){
    mat2 arm=spin(-leg*.32-alarm*.34);
    v.yz=arm*(v.yz-vec2(.833,0.))+vec2(.833,0.);
    n.yz=arm*n.yz;
  }
  if(piece>6.5 && piece<7.5){
    mat2 tilt=spin(beat*amp*.053+dizzy*.34);
    v.xy=tilt*(v.xy-vec2(0.,1.01))+vec2(0.,1.01);
    n.xy=tilt*n.xy;
    v.y-=.6*bounce;
  }
  if(piece>7.5)v.y+=alarm*.113+.018*beat;
}`;
function team(scene, instrument, role, max) {
  const geom = correspondent(role);
  const gait = new T.InstancedBufferAttribute(new Float32Array(4 * max), 4);
  gait.setUsage(T.DynamicDrawUsage);
  geom.setAttribute("gait", gait);
  const m = instrument(
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 }),
    "pursuers",
  );
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prev(s, r);
    s.vertexShader =
      walkShader +
      "\n" +
      s.vertexShader
        .replace(
          "#include <beginnormal_vertex>",
          "#include <beginnormal_vertex>\nvec3 stridePosition=position; animateChase(stridePosition,objectNormal);",
        )
        .replace("#include <begin_vertex>", "vec3 transformed=stridePosition;");
  };
  const crowd = new T.InstancedMesh(geom, m, max);
  crowd.frustumCulled = false;
  crowd.receiveShadow = crowd.castShadow = true;
  crowd.customDepthMaterial = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
  });
  crowd.customDepthMaterial.onBeforeCompile = (s) => {
    s.vertexShader =
      walkShader +
      "\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvec3 unusedNormal=normal;animateChase(transformed,unusedNormal);",
      );
  };
  crowd.customDepthMaterial.customProgramCacheKey = () => "pursuitDepth";
  crowd.count = 0;
  scene.add(crowd);
  return crowd;
}

// A compact news helicopter keeps its rotors as the only separate meshes.
function helicopter(scene, instrument) {
  const bird = new T.Group(),
    { pack, add, orb, dot, box } = sculpt();
  const bodyColor = 0xc92930;
  add(dome, 0, 0.05, 0.18, 2.29, 2.07, 4.92, bodyColor);
  add(dome, 0, -0.208, 0.58, 2.266, 1.729, 4.45, white);
  add(dome, 0, 0.194, 1.186, 2.131, 1.68, 3.245, 0x205278);
  box(0, 0.117, 2.757, 0.075, 1, 0.075, white, 0, 0.189);
  box(0, 0.154, -3.87, 0.408, 0.404, 5.03, bodyColor, 0, 0.093);
  box(0, 0.682, -6.025, 0.157, 1.729, 0.809, bodyColor, 0, 0.344);
  box(0, 1.232, -6.186, 0.217, 0.278, 0.826, white, 0, 0.344);
  box(0, 0.432, -5.321, 2.021, 0.126, 0.505, navy);
  orb(0, -1.052, 1.615, 0.73, 0.67, 0.722, black);
  dot(0, -1.091, 1.879, 0.474, 0.431, 0.269, 0x37669e);
  for (const side of [-1, 1]) {
    orb(0.74 * side, 0.027, -0.384, 0.943, 1.614, 2.988, bodyColor);
    orb(1.061 * side, 0.232, -0.481, 0.372, 0.896, 1.297, 0x315e78);
    box(1.194 * side, 0.019, -0.848, 0.09, 0.637, 0.052, silver);
    box(0.825 * side, -1.543, 0.066, 0.144, 0.139, 3.826, black);
    box(0.825 * side, -1.445, 2.097, 0.144, 0.132, 0.418, black, 0, -0.521);
    for (const k of [-1, 1])
      box(
        0.749 * side,
        -1.121,
        k * 1.151,
        0.116,
        0.978,
        0.135,
        black,
        0.245 * side,
      );
    // White "7" on the side of the fuselage.
    box(1.178 * side, 0.068, 0.108, 0.082, 0.095, 0.492, white);
    box(
      1.178 * side,
      -0.184,
      0.13,
      0.082,
      0.669,
      0.099,
      white,
      0,
      side * 0.496,
    );
    orb(0.498 * side, 0.946, -0.724, 0.785, 0.737, 1.818, navy);
    add(
      post,
      0.48 * side,
      0.919,
      -1.556,
      0.422,
      0.741,
      0.422,
      black,
      0,
      TAU / 4,
    );
  }
  add(post, 0, 1.534, 0, 0.213, 0.933, 0.213, silver);
  add(post, 0, 1.936, 0, 0.616, 0.28, 0.616, black);
  const craft = instrument(
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.36,
      metalness: 0.25,
      envMap: scene.environment || null,
    }),
    "pressHelicopter",
  );
  const body = new T.Mesh(pack(), craft);
  bird.add(body);
  const rotor = sculpt();
  for (const yaw of [0, TAU / 4]) {
    rotor.box(0, 0, 0, 10.94, 0.057, 0.236, black, 0, 0, yaw);
    for (const s of [-1, 1])
      rotor.box(
        Math.cos(yaw) * s * 5.46,
        0,
        -Math.sin(yaw) * s * 5.46,
        0.335,
        0.06,
        0.242,
        gold,
        0,
        0,
        yaw,
      );
  }
  const blades = new T.Mesh(rotor.pack(), craft);
  blades.position.y = 2.03;
  bird.add(blades);
  const tail = blades.clone();
  tail.position.set(0.214, 0.853, -6.05);
  tail.rotation.z = Math.PI * 0.5;
  tail.scale.set(0.19, 0.3, 0.19);
  bird.add(tail);
  bird.visible = false;
  scene.add(bird);
  let spin = 0,
    alt = 0;
  function update(dt, t, p, s, stopped) {
    if (stopped || s.scrutiny < 2 || s.mute > 0) {
      bird.visible = false;
      return;
    }
    const first = !bird.visible;
    bird.visible = true;
    spin += dt;
    const a = spin * 0.229 + 2.52;
    const x = (s.decoy > 0 ? s.rally[0] : p.x) + 18 * Math.cos(a),
      z = (s.decoy > 0 ? s.rally[1] : p.z) + 16 * Math.sin(a * 1.36);
    // Gain extra clearance over the city skyline.
    const city = Math.max(
      0,
      Math.min(
        1,
        (x - 40) / 30,
        (-z - 32) / 38,
        (z + 197) / 30,
        (161 - x) / 36,
      ),
    );
    const desired =
      Math.max(height(x, z), p.y) +
      9.81 +
      city * 28 +
      Math.sin(t * 1.53) * 0.91;
    alt = first
      ? desired + 8
      : T.MathUtils.damp(alt, desired, desired > alt ? 4 : 0.72, dt);
    if (first) bird.position.set(x, alt, z);
    const follow = 1 - Math.exp(-2 * dt);
    bird.position.x += (x - bird.position.x) * follow;
    bird.position.z += (z - bird.position.z) * follow;
    bird.position.y = alt;
    bird.rotation.set(
      0.104 + 0.086 * Math.sin(t * 0.61),
      Math.atan2(-Math.cos(a), -Math.sin(a * 1.36)),
      0.116 * Math.sin(a * 2.54),
      "YXZ",
    );
    blades.rotation.y = t * 24.8;
    tail.rotation.x = t * 29.51;
  }
  return update;
}

function roadblock(scene, instrument) {
  const { box, dot, pack } = sculpt();
  for (const side of [-1, 1]) {
    box(side * 1.456, 0.557, 0, 0.14, 1.144, 0.179, black);
    box(side * 1.456, 0.083, 0, 0.293, 0.158, 0.764, black);
    dot(side * 1.456, 1.192, 0, 0.174, 0.186, 0.174, 0xff6000);
  }
  for (const y of [0.414, 0.877]) {
    box(0, y, 0, 3.852, 0.327, 0.129, white);
    for (let j = -5; j <= 5; j++)
      box(0.343 * j, y, 0, 0.174, 0.279, 0.145, red, -0.529);
  }
  const mesh = new T.Mesh(
    pack(),
    instrument(new T.MeshStandardMaterial({ vertexColors: true }), "pressGate"),
  );
  mesh.visible = false;
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
  let life = 0,
    delay = 3,
    nx = 0,
    nz = 1;
  return function update(dt, p, s, stopped, velocity, flash) {
    if (stopped || s.scrutiny < 4 || s.decoy > 0) {
      mesh.visible = false;
      delay = 3;
      life = 0;
      return;
    }
    delay -= dt;
    const anchor = mesh.position;
    if (!mesh.visible && delay <= 0 && velocity.lengthSq() > 2.25) {
      delay = 1.3;
      const speed = velocity.length();
      nx = velocity.x / speed;
      nz = velocity.z / speed;
      const dist = 13.4 + speed * 0.53;
      const x = p.x + nx * dist,
        z = p.z + nz * dist;
      if (refuge(x, z) || riparian(x, z, 3) || onSpan(x, z)) return;
      const y = height(x, z);
      if (Math.abs(y - p.y) > 3 || obstruction(x, y + 0.5, z, 2.9)) return;
      // Conform the footings to shallow cross slopes. Reject steep drops.
      const pitch =
        (height(x + 1.46 * nz, z - 1.46 * nx) -
          height(x - 1.46 * nz, z + 1.46 * nx)) /
        2.92;
      if (Math.abs(pitch) > 0.15) return;
      anchor.set(x, y - 0.016, z);
      mesh.rotation.set(0, Math.atan2(nx, nz), pitch, "YXZ");
      mesh.visible = true;
      life = 9.6;
      delay = 14 - 0.43 * s.scrutiny;
    }
    if (!mesh.visible) return;
    life -= dt;
    if (life <= 0 || p.distanceToSquared(anchor) > 34 ** 2) {
      mesh.visible = false;
      return;
    }
    mesh.scale.y = Math.min(1, life / 0.37, (9.6 - life) / 0.37);
    const dx = p.x - anchor.x,
      dz = p.z - anchor.z;
    const across = dx * nz - dz * nx,
      side = dx * nx + dz * nz;
    if (
      life > 0.37 &&
      Math.abs(across) < 2.14 &&
      Math.abs(side) < 0.39 &&
      p.y - anchor.y < 1.01 + across * Math.sin(mesh.rotation.z) &&
      p.y > anchor.y - 1
    ) {
      const d = (side > 0 ? 0.391 : -0.391) - side;
      p.x += d * nx;
      p.z += d * nz;
    }
    for (const sign of [-1, 1]) {
      const x = 1.456 * sign;
      flash(
        anchor.x + nz * x,
        anchor.y + mesh.scale.y * 1.19 + x * Math.sin(mesh.rotation.z),
        anchor.z - nx * x,
        0.45 + 0.42 * Math.sin(11 * life + sign),
        1,
      );
    }
  };
}

function highlights(scene) {
  // Screen-clamped, depth-tested stars for flash bulbs and barrier beacons.
  const g = new T.BufferGeometry(),
    pos = new T.BufferAttribute(new Float32Array(24), 3);
  const attr = new T.BufferAttribute(new Float32Array(16), 2);
  g.setAttribute("position", pos);
  g.setAttribute("signal", attr);
  const mesh = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec2 signal;
    varying vec2 light;
    void main(){
      light=signal;
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      gl_PointSize=clamp((.45+signal.x)*188./max(.5,gl_Position.w),2.,76.);
    }`,
      fragmentShader: `varying vec2 light;
    void main(){
      vec2 v=abs(gl_PointCoord-.5);
      float glow=exp(-11.*length(v))+.5*exp(-73.*min(v.x,v.y)-11.*max(v.x,v.y));
      gl_FragColor=vec4(mix(vec3(.81,.9,1.),vec3(1.,.264,.038),light.y),glow*light.x*4.);
    }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  scene.add(mesh);
  let count = 0;
  return {
    add(x, y, z, strength, type = 0) {
      if (count >= 8) return;
      pos.setXYZ(count, x, y, z);
      attr.setXY(count++, strength, type);
    },
    finish() {
      g.setDrawRange(0, count);
      mesh.visible = count > 0;
      if (count) pos.needsUpdate = attr.needsUpdate = true;
      count = 0;
    },
  };
}

function shutter(level) {
  const ctx = audioContext();
  if (ctx?.state !== "running") return;
  const time = ctx.currentTime;
  for (const delay of [0, 0.073]) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(delay ? 980 : 1820, time + delay);
    osc.frequency.exponentialRampToValueAtTime(112, time + delay + 0.035);
    gain.gain.setValueAtTime(0, time + delay);
    gain.gain.linearRampToValueAtTime(0.034 * level, time + delay + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.00001, time + delay + 0.056);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time + delay);
    osc.stop(time + delay + 0.061);
  }
}

// Each row describes a pool slot. Scrutiny expands the active pursuit from a
// lone photographer to a coordinated task force with two congressional whips.
const force = [
  // profession, activation level, run speed, staggered arrival
  [0, 1, 3.66, 0],
  [0, 2, 3.51, 0.7],
  [1, 3, 3.02, 0.2],
  [1, 4, 3.16, 1.8],
  [2, 5, 3.26, 0.9],
  [1, 5, 3.49, 2.7],
  [2, 6, 3.41, 2.1],
];
const angleDelta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export function pursuit(scene, instrument, game) {
  const root = new T.Group();
  root.name = "Public scrutiny";
  scene.add(root);
  const actors = force.map(([role, level, speed, delay], i) => ({
    role,
    level,
    speed,
    delay,
    active: false,
    phase: i * 1.73,
    wait: delay,
    pos: new T.Vector3(),
    velocity: new T.Vector3(),
    side: i % 2 ? 1 : -1,
    lane: i * 0.738,
    aim: 0,
    retry: 0,
    warning: 0,
    flash: 0,
  }));
  const teams = [2, 3, 2].map((count, i) => team(root, instrument, i, count));
  const heli = helicopter(root, instrument),
    gate = roadblock(root, instrument),
    lights = highlights(root);
  const marker = new T.Object3D(),
    velocity = new T.Vector3(),
    last = new T.Vector3(),
    vector = new T.Vector3();
  let mercy = 0,
    ready = false;
  function dispatch(a, p, t) {
    const moving = velocity.lengthSq() > 1.4;
    const heading = moving ? Math.atan2(velocity.x, velocity.z) : t * 0.213;
    for (let j = 0; j < 10; j++) {
      const dir =
        heading +
        a.side * (a.role ? 1.2 + 0.31 * Math.sin(a.lane + t) : 0.94) +
        j * 2.4;
      const r = (a.role ? 11.2 : 7.6) + 2.7 * Math.sin(a.lane + 1.3 * j);
      const x = p.x + r * Math.sin(dir),
        z = p.z + r * Math.cos(dir),
        y = height(x, z);
      if (
        Math.abs(p.y - y) > 4.4 ||
        refuge(x, z) ||
        obstruction(x, y + 0.86, z, 0.61) ||
        (riparian(x, z, 0.5) && !onSpan(x, z))
      )
        continue;
      if (
        actors.some(
          (o) =>
            o !== a && o.active && Math.hypot(o.pos.x - x, o.pos.z - z) < 2.45,
        )
      )
        continue;
      a.pos.set(x, y, z);
      a.velocity.set(0, 0, 0);
      a.yaw = dir + Math.PI;
      a.age = 0;
      a.retry = 0;
      a.blocked = 0;
      a.shot = 0.83;
      a.warning = 0;
      a.active = true;
      return;
    }
    a.wait = 0.77;
  }
  function update(dt, t, p, s) {
    const hidden = Boolean(s.safe || s.underground || s.ending || !s.scrutiny);
    const paused = s.stun > 0,
      decoy = s.decoy > 0;
    if (!ready || last.distanceToSquared(p) > 36) {
      velocity.set(0, 0, 0);
      ready = true;
    } else {
      vector.subVectors(p, last);
      vector.y = 0;
      vector.divideScalar(Math.max(dt, 0.001)).clampLength(0, 6);
      velocity.lerp(vector, 1 - Math.exp(-dt * 6));
    }
    last.copy(p);
    root.visible = !hidden;
    mercy = Math.max(0, mercy - dt);
    gate(dt, p, s, hidden || paused, velocity, lights.add);
    heli(dt, t, p, s, hidden || paused);
    for (const team of teams) team.count = 0;
    for (const a of actors) {
      const press = a.role === 0;
      if (hidden || s.scrutiny < a.level || (press && s.mute > 0)) {
        a.active = false;
        a.wait = a.delay;
        continue;
      }
      if (!a.active) {
        if (paused || decoy) continue;
        a.wait -= dt;
        if (a.wait <= 0) dispatch(a, p, t);
        if (!a.active) continue;
      }
      const q = a.pos,
        v = a.velocity;
      const dx = (decoy ? s.rally[0] : p.x) - q.x,
        dz = (decoy ? s.rally[1] : p.z) - q.z;
      const range = Math.hypot(dx, dz);
      if ((!decoy && range > 32) || a.blocked > 2.7) {
        a.active = false;
        a.wait = 0.32 + 0.21 * a.lane;
        continue;
      }
      a.age += dt;
      a.retry = Math.max(0, a.retry - dt);
      a.flash = Math.max(0, a.flash - dt);
      const speed = a.speed * (1 + 0.04 * Math.max(0, s.scrutiny - 3));
      const bearing = Math.atan2(dx, dz);
      a.yaw += angleDelta(bearing, a.yaw) * (1 - Math.exp(-dt * 8));
      const canAttack =
        !decoy &&
        !paused &&
        !press &&
        range < 1.35 &&
        Math.abs(q.y - p.y) < 1.05 &&
        mercy <= 0 &&
        !(s.shield > 0 || s.grace > 0 || s.dash > 0) &&
        a.age > 1.24 &&
        a.retry === 0;
      if (!canAttack) a.warning = 0;
      else {
        // A windup gives the player time to jump or sidestep the audit.
        a.warning += dt;
        if (
          a.warning >= 0.38 &&
          range < 1.04 &&
          !obstruction(q.x + dx * 0.5, q.y + 0.75, q.z + dz * 0.5, 0.08)
        ) {
          game.damage(
            a.role === 1 ? "Financial audit" : "Congressional subpoena",
          );
          a.retry = 2.42;
          a.warning = 0;
          mercy = velocity.lengthSq() > 2.25 ? 14 : 4.8;
          if (refuge(p.x, p.z)) break;
        }
      }
      // Photographers hold position in a loose ring. Auditors split left and
      // right around corners, backing away briefly after an inspection.
      let advance = press
        ? T.MathUtils.clamp((range - 2.86) * 0.91, -0.97, 1)
        : a.retry > 1
          ? -1
          : T.MathUtils.clamp((range - 0.64) * 2, -1, 1);
      let strafe =
        a.side * (press ? 0.36 : 0.158) * Math.sin(t * 1.72 + a.phase * 0.15);
      if (paused) {
        advance = 0;
        strafe = 0;
      } else if (a.warning > 0) {
        // On the highest levels, the committee occasionally surges forward.
        // Ordinary walking then needs a sidestep, a jump or a burst of speed.
        const surge =
          s.scrutiny >= 5 && Math.sin(t * 0.39 + a.lane * 1.8) > 0.31;
        advance = surge ? 1 : 0;
        strafe = 0;
      } else if (
        obstruction(
          q.x + 0.73 * Math.sin(bearing),
          q.y + 0.73,
          q.z + 0.73 * Math.cos(bearing),
          0.325,
        )
      ) {
        advance = 0.12;
        strafe = a.side * 0.94;
      }
      let vx = advance * Math.sin(bearing) + strafe * Math.cos(bearing);
      let vz = advance * Math.cos(bearing) - strafe * Math.sin(bearing);
      if (!paused) {
        for (const other of actors) {
          if (other === a || !other.active) continue;
          const x = q.x - other.pos.x,
            z = q.z - other.pos.z,
            d = x * x + z * z;
          if (d < 1.32) {
            const push = (0.66 * (1.32 - d)) / Math.max(0.1, Math.sqrt(d));
            vx += x * push;
            vz += z * push;
          }
        }
      }
      const prevX = q.x,
        prevZ = q.z;
      vector.set(vx, 0, vz).clampLength(0, 1).multiplyScalar(speed);
      v.lerp(vector, 1 - Math.exp(-dt * 8));
      if (paused) v.set(0, 0, 0);
      q.addScaledVector(v, dt);
      if (refuge(q.x, q.z)) {
        q.x = prevX;
        q.z = prevZ;
      }
      pushOut(q, v, 0.3);
      const y = height(q.x, q.z, q.y);
      if (Math.abs(y - q.y) > 1.12) {
        q.x = prevX;
        q.z = prevZ;
      } else q.y = y;
      const travel = Math.hypot(q.x - prevX, q.z - prevZ);
      if (travel < dt * 0.53 && range > 3.6 && !paused && !decoy)
        a.blocked += dt;
      else a.blocked = 0;
      const pace = Math.min(1, travel / Math.max(0.001, dt * 3.01));
      a.phase += travel * 4.94;
      if (press && !paused && !decoy && range < 5.39) {
        a.shot -= dt;
        if (a.shot <= 0) {
          a.flash = 0.168;
          a.shot = 2.19 + Math.sin(a.age + t + a.lane) * 0.6;
          shutter(1 - range / 8);
        }
      }
      const action = Math.min(1, press ? a.flash * 7 : a.warning * 3);
      const scale =
        T.MathUtils.smoothstep(a.age, 0, 0.365) *
        (decoy ? 1 : T.MathUtils.smoothstep(32 - range, 0, 4));
      marker.position.copy(q);
      marker.scale.setScalar(scale * (a.role === 2 ? 1.066 : 0.974));
      marker.rotation.set(0, a.yaw, 0);
      marker.updateMatrix();
      const who = teams[a.role];
      who.setMatrixAt(who.count, marker.matrix);
      who.geometry.attributes.gait.setXYZW(
        who.count++,
        a.phase,
        pace,
        action,
        paused ? Math.sin(t * 5.3 + a.lane) : 0,
      );
      if (press && a.flash > 0 && !paused)
        lights.add(
          q.x + Math.sin(a.yaw) * 0.66,
          q.y + 1.227,
          q.z + Math.cos(a.yaw) * 0.66,
          action,
        );
      else if (paused)
        lights.add(
          q.x + 0.315 * Math.sin(7 * t),
          q.y + 1.94,
          q.z + 0.291 * Math.cos(7 * t),
          0.535,
          1,
        );
    }
    for (const team of teams) {
      team.visible = team.count > 0;
      if (team.visible) {
        team.instanceMatrix.needsUpdate = true;
        team.geometry.attributes.gait.needsUpdate = true;
      }
    }
    lights.finish();
  }
  return { update, walls: [] };
}
