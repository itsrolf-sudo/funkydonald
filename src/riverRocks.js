import * as T from "three";
import { height, rng } from "./land.js";
import {
  axis,
  radius,
  waterY,
  crest,
  impact,
  lip,
  FX,
  end,
} from "./riverbed.js";
import { BZ } from "./bridgeFloor.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

function boulder(lod) {
  const g = new T.IcosahedronGeometry(1, lod);
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  const stone = mergeVertices(g),
    p = stone.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const n =
      1 +
      0.055 * Math.sin(x * 5 + y * 6 + z * 2.5) +
      0.036 * Math.sin(x * 8 - y * 4 - z * 7) +
      0.023 * Math.cos(14 * y + 8 * x + 5 * z);
    const crag = (a) => Math.sign(a) * Math.abs(a) ** 0.72 * n;
    p.setXYZ(i, crag(x) + y * 0.12, crag(y) + x * 0.075, crag(z));
  }
  stone.computeVertexNormals();
  return stone;
}

// World-space stone projection keeps the grain scale constant from pebbles to cliff faces.
function granite(instrument, map) {
  const mat = instrument(
    new T.MeshStandardMaterial({ roughness: 0.91 }),
    "gorge",
  );
  const compile = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    compile(s, r);
    s.uniforms.crag = { value: map };
    s.fragmentShader =
      "uniform sampler2D crag;\n" +
      s.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `
   vec3 wn=inverseTransformDirection(normal,viewMatrix);
   vec3 weights=pow(abs(wn),vec3(4.));weights/=dot(weights,vec3(1.));
   vec3 q=vSite*.34;
   vec3 grain=texture2D(crag,q.zy).rgb*weights.x+texture2D(crag,q.xz).rgb*weights.y+texture2D(crag,q.xy).rgb*weights.z;
   float veins=texture2D(crag,q.xy*.44+q.z*.23).g;
   float moss=smoothstep(.49,.91,wn.y*.72+.9*veins-.52*grain.r+.12*sin(q.x*3.+q.z*2.));
   vec3 stone=grain*mix(vec3(.48,.49,.51),vec3(.97,.87,.76),veins);
   float fissure=1.-smoothstep(.0,.045,abs(veins+.22*grain.g-.61));
   diffuseColor.rgb*=mix(stone,grain*vec3(.17,.29,.038),moss)*(.82-.21*fissure);
   float relief=grain.g*.037+veins*.043;
   vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
   vec3 r1=cross(py,normal),r2=cross(normal,px);
   float det=dot(px,r1);
   normal=normalize(max(abs(det),1e-8)*normal-sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2));
  `,
      );
  };
  return mat;
}
export function riverRocks(scene, instrument, texture) {
  const random = rng(8412),
    material = granite(instrument, texture),
    batches = [[], [], [], [], []],
    hits = [],
    wakes = [];
  const dummy = new T.Object3D();
  function place(x, y, z, w, h, d, cliff = false) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(
      (random() - 0.5) * 0.23,
      cliff ? (random() - 0.5) * 0.54 : random() * 6,
      (random() - 0.5) * (cliff ? 0.32 : 0.24),
    );
    dummy.updateMatrix();
    const batch = cliff ? 0 : Math.min(4, 1 + Math.floor((z + 200) / 45));
    batches[batch].push(dummy.matrix.clone());
    if (h > 0.56 && w > 0.4)
      hits.push({ x, z, y: y - h, r: Math.min(w, d) * 0.91, h: 2 * h });
    if (y + h > waterY(z) - 0.08 && (!cliff || z > lip + 1))
      wakes.push({ x, z, r: Math.min(w, d) * 0.94 });
  }
  // Broken vertical buttresses and talus flank the free-falling sheet.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const a = 7.85 + j * 3.55,
        x = FX + side * a,
        z = lip + 1 + random() * 2 - j * 0.32;
      const base = Math.min(height(x, z), waterY(impact)) - 0.96,
        top = crest + random() * 2.6 - Math.max(0, j - 2) * 1.8;
      place(
        x,
        (base + top) / 2,
        z,
        3.54 + random(),
        (top - base) / 2,
        3 + random() * 1.34,
        true,
      );
      for (let k = 0; k < 3; k++) {
        const h = 1.85 + random() * 1.86,
          py = base + 1.1 + k * 4.5;
        if (py > top - 1) continue;
        const px = x + side * (random() - 0.5) * 2;
        place(
          px,
          py,
          z + 2.95 - k * 0.78,
          2.21 + random() * 1.75,
          h,
          2.94 + random() * 1.2,
          true,
        );
      }
    }
    for (let j = 0; j < 8; j++) {
      const x = FX + side * (7 + j * 3.3),
        z = impact + 1.1 - j * 0.35;
      const y = height(x, z) - 1;
      if (y < 8) place(x, (y + 8) / 2, z, 3, (8 - y) / 2, 3.4, true);
    }
    for (let i = 0; i < 27; i++) {
      let x = FX + side * (5.8 + random() * 16.5),
        z = impact + random() * 7.2,
        w = 0.3 + random() ** 2 * 1.85;
      place(
        x,
        height(x, z),
        z,
        w,
        w * (0.47 + random() * 0.54),
        w * 0.96,
        true,
      );
    }
  }
  for (let j = -2; j <= 2; j++)
    place(FX + j * 2.43, crest - 9.38, lip - 1, 2.17, 9, 1.61, true);
  for (let j = 0; j < 202; j++) {
    const z = impact + 4 + random() * (end - impact - 7);
    if (Math.abs(z - BZ) < 5.2) continue;
    const side = random() > 0.5 ? 1 : -1;
    const x = axis(z) + side * (radius(z) + random() * 1.4 - 0.84);
    const size = 0.15 + random() ** 3 * 0.96;
    place(
      x,
      height(x, z) - size * 0.1,
      z,
      size,
      size * (0.48 + random() * 0.4),
      size * 0.9,
    );
    if (j % 2 === 0)
      place(
        x - side * 0.6,
        height(x - side * 0.6, z + 0.31),
        z + 0.31,
        size * 0.42,
        size * 0.31,
        size * 0.37,
      );
  }
  for (let j = 0; j < 96; j++) {
    const z = impact + random() * (end - impact - 6),
      x = axis(z) + (random() - 0.5) * 1.6 * radius(z);
    if (Math.abs(z - BZ) < 5) continue;
    const size = 0.14 + random() ** 3 * 0.61;
    place(x, height(x, z), z, size, size * 0.7, size * 0.85);
  }
  const shapes = [boulder(0), boulder(2), boulder(5)];
  const groups = batches.map((list, i) => {
    const m = new T.InstancedMesh(
      shapes[i === 0 ? 2 : 1],
      material,
      list.length,
    );
    list.forEach((m4, j) => m.setMatrixAt(j, m4));
    m.receiveShadow = true;
    m.computeBoundingSphere();
    scene.add(m);
    return m;
  });
  const obstacles = [];
  let lastX = Infinity,
    lastZ = Infinity;
  function update(camera, player, quality) {
    groups.forEach((m, i) => {
      const d = m.boundingSphere.distanceToPoint(camera.position);
      m.visible = d < (i ? 112 : 420);
      m.castShadow = d < 46;
      m.geometry =
        shapes[
          i === 0
            ? quality > 0 && d < 42
              ? 2
              : 1
            : quality > 0 && d < 29
              ? 1
              : 0
        ];
    });
    if (Math.abs(lastX - player.x) + Math.abs(lastZ - player.z) < 3) return;
    lastX = player.x;
    lastZ = player.z;
    obstacles.length = 0;
    for (const rock of hits)
      if ((rock.x - player.x) ** 2 + (rock.z - player.z) ** 2 < 18 ** 2)
        obstacles.push(rock);
  }
  return { wakes, update, obstacles };
}
