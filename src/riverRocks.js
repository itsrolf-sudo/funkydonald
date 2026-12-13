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
      0.074 * Math.sin(x * 5 + y * 6 + z * 2.5) +
      0.036 * Math.sin(x * 8 - y * 4 - z * 7) +
      0.023 * Math.cos(14 * y + 8 * x + 5 * z);
    const cut = Math.max(0, x * 0.64 + z * 0.71 - y * 0.34 - 0.71);
    const joint = Math.max(0, 1 - 6 * Math.abs(y + 0.24 * x - 0.1 * z - 0.24));
    const crag = (a) =>
      Math.sign(a) * Math.abs(a) ** 0.66 * (n - 0.082 * joint);
    p.setXYZ(
      i,
      crag(x) + y * 0.144 - 0.48 * cut,
      crag(y) + x * 0.1,
      crag(z) - 0.54 * cut,
    );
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
   vec3 q=vSite;
   // A dipping bed and secondary joint set break up axis-aligned projection.
   float rangeSq=dot(vViewPosition,vViewPosition);
   vec2 dip=vec2(.26,-.14);
   q.y+=dot(q.xz,dip);
   q.xz+=q.y*vec2(-.12,.17);
   vec3 w=wn*wn;w*=w;w*=w;w/=dot(w,vec3(1.));
   vec3 uvw=q*.148;
   vec4 macro=texture2D(crag,q.xy*.045+q.z*vec2(.022,.033));
   uvw+=.064*(macro.a-.54);
   vec4 slab;
   vec3 relief=vec3(0.);
   if(rangeSq<6400.){
     vec4 yz=texture2D(crag,uvw.zy);
     vec4 xz=texture2D(crag,uvw.xz);
     vec4 xy=texture2D(crag,uvw.xy);
     slab=yz*w.x+xz*w.y+xy*w.z;
     vec2 nx=yz.rg-.5,ny=xz.rg-.5,nz=xy.rg-.5;
     relief=vec3(ny.x*w.y+nz.x*w.z,nx.y*w.x+nz.y*w.z,nx.x*w.x+ny.y*w.y);
     relief-=wn*dot(relief,wn);
     normal=normalize(normal+mat3(viewMatrix)*relief*(1.25*(1.-smoothstep(2600.,6400.,rangeSq))));
   }else slab=texture2D(crag,uvw.xy+vec2(.47,.21)*uvw.z);
   float cavity=smoothstep(.04,.53,slab.b);
   float minerals=clamp(.6*macro.b+.4*slab.a,0.,1.);
   float ledge=wn.y+.65*(macro.a-.5)+.53*(slab.a-.54);
   float moss=smoothstep(.28,.7,ledge+.23*(1.-cavity));
   float lichen=smoothstep(.73,.86,slab.a+.34*(macro.r-.5))*cavity;
   vec3 rock=mix(vec3(.26,.255,.259),vec3(.45,.347,.253),smoothstep(.44,.78,minerals));
   rock*=slab.b*slab.b*(.66+.65*macro.b);
   rock=mix(rock,vec3(.24,.245,.146),.44*lichen);
   rock=mix(rock,vec3(.065,.094,.018)*(.33+slab.b*slab.b*1.84),moss);
   vec2 face=(vSite.xz-vec2(-100.,-194.))*vec2(.111,.126);
   float spray=1.-smoothstep(.23,1.67,dot(face,face)+.48*(macro.b-.5));
   float wet=clamp(spray*(1.-smoothstep(16.,22.,vSite.y))+.36*(1.-cavity),0.,1.);
   float occlusion=(.57+.43*cavity)*(.75+.25*wn.y);
   diffuseColor.rgb*=rock*occlusion*(1.-.54*wet);
   roughnessFactor=clamp(.33+.82*slab.a+.17*moss-.52*wet,.22,.98);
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
      cliff ? (random() - 0.5) * 0.87 : random() * 6,
      (random() - 0.5) * (cliff ? 0.42 : 0.24),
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
  const shapes = [boulder(0), boulder(1), boulder(4)];
  // Anchor foliage to actual upward-facing vertices on the crags once, without
  // raycasts at runtime or advancing the seeded gameplay placement sequence.
  const ledges = [];
  const { position, normal } = shapes[2].attributes;
  const p = new T.Vector3();
  const grow = rng(835);
  for (const m of batches[0]) {
    if (m.elements[5] < 1.78 || Math.abs(m.elements[12] - FX) < 5) continue;
    let best = -1,
      vertex = -1;
    for (let j = 0; j < position.count; j++) {
      if (normal.getY(j) < 0.52 || position.getZ(j) < 0.35) continue;
      const score = position.getZ(j) * 0.47 + grow();
      if (score > best) {
        best = score;
        vertex = j;
      }
    }
    if (vertex < 0) continue;
    p.fromBufferAttribute(position, vertex).applyMatrix4(m);
    if (p.y > height(p.x, p.z) + 0.3 && p.y > waterY(p.z) + 0.5)
      ledges.push([p.x, p.y, p.z, 0.54 + grow() * 0.88]);
  }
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
            ? d < (quality ? 38 : 15)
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
  return { wakes, update, obstacles, ledges };
}
