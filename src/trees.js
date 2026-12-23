import {district} from "./regions.js";
import {riparian,axis,radius,FX,impact,end} from "./riverbed.js";
import {approach} from "./bridgeFloor.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { treeShadowMaterial } from "./light.js";
import { height, rng, noise } from "./land.js";

const TAU = Math.PI * 2,
  V = (x, y, z) => new T.Vector3(x, y, z),
  dummy = new T.Object3D();
function limb(points, radii, seed, sides = 15) {
  const random = rng(seed),
    curve = new T.CatmullRomCurve3(points),
    steps = Math.max(4, points.length * (sides < 9 ? 2 : 5)),
    p = [],
    uv = [],
    idx = [];
  const frames = curve.computeFrenetFrames(steps, false),
    a0 = random() * TAU,
    length = curve.getLength(),
    trunk = radii[0] > 0.8,
    wraps = Math.max(1, Math.round(TAU * radii[0] / 1.65)),
    grooves = Array.from({ length: sides }, () => random() * 0.17 - 0.085);
  for (let j = 0; j <= steps; j++) {
    const t = j / steps,
      idxCurve = t * (radii.length - 1),
      k = Math.min(radii.length - 2, Math.floor(idxCurve)),
      radius = T.MathUtils.lerp(radii[k], radii[k + 1], idxCurve - k),
      point = curve.getPointAt(t);
    for (let i = 0; i <= sides; i++) {
      const th = (i / sides) * TAU,
        rad =
          radius *
          (1 + grooves[i % sides] + 0.076 * Math.sin(th * 5 + t * 4 + a0) +
            (trunk ? Math.exp(-7*t) * (0.32 * Math.cos(5*th + t*4) + 0.12 * Math.cos(3*th - t*6 + a0)) +
              0.09 * Math.exp(-((t-.34)**2)/.008) * Math.cos(3*th + 1.1) : 0));
      const q = point
        .clone()
        .addScaledVector(frames.normals[j], Math.cos(th) * rad)
        .addScaledVector(frames.binormals[j], Math.sin(th) * rad);
      p.push(...q.toArray());
      uv.push(
        (i / sides) * wraps + a0 / TAU + .035 * Math.sin(th*2 + 5*t + a0),
        t * length * .64 + .055 * Math.cos(th + 3*t + a0),
      );
      if (i < sides && j < steps) {
        const a = j * (sides + 1) + i;
        idx.push(a, a + 1, a + sides + 1, a + 1, a + sides + 2, a + sides + 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const normals = g.attributes.normal, seam = new T.Vector3(), other = new T.Vector3();
  for (let row = 0; row <= steps; row++) {
    const first = row * (sides + 1), last = first + sides;
    seam.fromBufferAttribute(normals, first).add(other.fromBufferAttribute(normals,last)).normalize();
    normals.setXYZ(first,seam.x,seam.y,seam.z);
    normals.setXYZ(last,seam.x,seam.y,seam.z);
  }
  return g;
}
// Bake a subtle moss tint into sheltered root flutes and upward-facing forks.
function tintBark(geometry, toTreeSpace, treeHeight) {
  const {position, normal} = geometry.attributes;
  const colors = new Uint8Array(position.count * 3), point = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position,i).applyMatrix4(toTreeSpace);
    const h = point.y/treeHeight;
    let moss = 0;
    if (h < .58) {
      const flute = .5 + .5*Math.sin(5*Math.atan2(point.z,point.x) + h*13);
      const shelf = Math.max(0,normal.getY(i));
      const base = 1 - T.MathUtils.smoothstep(h,.014,.14);
      const fork = Math.exp(-((h-.36)**2)/.009) * shelf*shelf;
      moss = Math.min(1,base*(.28+.58*flute+.30*shelf) + .48*fork);
    }
    colors[i*3] = 255*(1-.43*moss);
    colors[i*3+1] = 255*(1-.02*moss);
    colors[i*3+2] = 255*(1-.65*moss);
  }
  geometry.setAttribute("color",new T.Uint8BufferAttribute(colors,3,true));
}
function leafGeo() {
  const g = new T.BufferGeometry(),
    p = [],
    uv = [],
    idx = [];
  const lengths = [0, 0.19, 0.46, 0.76, 1],
    widths = [0.02, 0.74, 1, 0.69, 0.01];
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 3; i++) {
      const t = lengths[j],
        side = i - 1;
      p.push(
        side * widths[j] * 0.038,
        -t * t * 0.032 + Math.sin(t * Math.PI) * 0.011 - (i === 1 ? 0 : 0.003),
        t * 0.142,
      );
      // One broad leaf sampled from the scanned compound-leaf atlas.
      uv.push(0.269 + t * 0.123, 0.406 + t * 0.024 + side * 0.028 * widths[j]);
      if (j < 4 && i < 2) {
        let a = j * 3 + i;
        idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
      }
    }
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function foregroundOak(scene, instrument, bark, leafMap, colliders) {
  const random = rng(46192),
    patches = [],
    leaves = [],
    base = V(-4.14, height(-4.14, -3.2) - 0.07, -3.2);
  const add = (points, rad, n = 15) =>
    patches.push(
      limb(
        points.map((a) => a.clone().add(base)),
        rad,
        Math.floor(random() * 2147483647),
        n,
      ),
    );
  const trunk = [
    V(0, -0.23, 0),
    V(-0.1, 0.46, 0.04),
    V(-0.19, 1.2, 0.03),
    V(0.02, 2.03, -0.08),
    V(0.29, 2.77, -0.03),
    V(0.59, 3.44, 0.09),
    V(0.9, 4.43, 0.22),
    V(0.71, 5.8, 0.37),
    V(1.03, 6.94, 0.5),
  ];
  add(trunk, [0.94, 0.63, 0.46, 0.42, 0.36, 0.3, 0.23, 0.145, 0.055], 33);
  // Follow the leaning trunk from its flared base through the fork.
  for (let i=0; i<trunk.length-1; i++) {
    const center=trunk[i].clone().lerp(trunk[i+1],.5);
    colliders.push({tree:true,x:base.x+center.x,z:base.z+center.z,
      y:base.y+trunk[i].y,r:[.77,.58,.47,.42,.36,.30,.23,.15][i],
      h:trunk[i+1].y-trunk[i].y});
  }
  for (let i = 0; i < 10; i++) {
    let a = (i * TAU) / 10 + random() * 0.4,
      len = 1.02 + random() * 1.19;
    add(
      [
        V(-0.07, 0.88, 0.04),
        V(Math.cos(a) * 0.51, 0.29, Math.sin(a) * 0.54),
        V(
          Math.cos(a + 0.15) * len * 0.68,
          0.04,
          Math.sin(a + 0.15) * len * 0.68,
        ),
        V(Math.cos(a) * len, -0.08, Math.sin(a) * len),
      ],
      [0.34, 0.245, 0.10, 0.009],
      12,
    );
  }
  const limbs = [
    [
      V(0.14, 2.32, 0),
      V(0.51, 2.71, 0.05),
      V(1.16, 2.91, 0.12),
      V(1.92, 3.12, -0.19),
      V(2.88, 3.24, -0.31),
    ],
    [
      V(0.53, 3.47, 0.11),
      V(0.37, 3.81, -0.31),
      V(0.08, 4.29, -1.04),
      V(-0.69, 4.76, -1.51),
    ],
    [
      V(0.64, 3.63, 0.09),
      V(1.33, 3.96, 0.29),
      V(2.04, 4.03, 0.71),
      V(2.95, 4.21, 0.89),
    ],
    [
      V(-0.04, 2.03, -0.07),
      V(-0.64, 2.53, -0.13),
      V(-1.19, 3.04, 0.25),
      V(-2.11, 3.22, 0.59),
    ],
    [
      V(0.87, 4.34, 0.23),
      V(0.22, 4.74, 1.01),
      V(-0.12, 5.28, 1.57),
      V(-0.46, 5.77, 2.44),
    ],
    [
      V(0.84, 5.18, 0.38),
      V(1.82, 5.37, -0.61),
      V(2.66, 5.88, -0.99),
      V(3.39, 6.25, -1.52),
    ],
  ];
  function twig(start, dir, len, rad, levels) {
    const bend = V(
      (random() - 0.5) * 0.34,
      (random() - 0.52) * 0.2,
      (random() - 0.5) * 0.34,
    );
    const mid = start
        .clone()
        .addScaledVector(dir, len * 0.48)
        .addScaledVector(bend, 0.3),
      end = start.clone().addScaledVector(dir, len).add(bend);
    add([start, mid, end], [rad, rad * 0.67, rad * 0.26], levels > 1 ? 8 : 5);
    if (levels > 0) {
      for (let k = 0; k < 3; k++) {
        let nd = dir
          .clone()
          .multiplyScalar(0.52)
          .add(
            V(
              (random() - 0.5) * 1.55,
              (random() - 0.57) * 1.17,
              (random() - 0.5) * 1.65,
            ),
          )
          .normalize();
        twig(
          k === 0 ? mid : end,
          nd,
          len * (0.51 + random() * 0.2),
          rad * 0.46,
          levels - 1,
        );
      }
    } else {
      for (let k = 0; k < 19; k++) {
        const t = (k + random() * 0.7) / 19;
        const clusterT = 0.12 + 0.88 * Math.pow(t, 0.76);
        const position = start.clone().lerp(end, clusterT).add(base);
        // Leaves alternate on the terminal shoot and fan toward its tip.
        const yaw =
          Math.atan2(dir.x, dir.z) +
          (k % 2 ? 1 : -1) * (0.46 + random() * 0.54) +
          0.52 * Math.sin(t * 5.1 + dir.y * 3);
        leaves.push({ position, yaw, tip: t });
      }
    }
  }
  for (const ls of limbs) {
    add(
      ls,
      ls.map((_, k) => 0.31 * Math.pow(1 - k / ls.length, 1.35)),
      17,
    );
    for (let j = 1; j < ls.length; j++)
      for (let sub = 0; sub < 3; sub++) {
        const pt = ls[j - 1]
            .clone()
            .lerp(ls[j], sub / 3)
            .add(base),
          radius = 0.24 * (1 - (j - 1 + sub / 3) / ls.length);
        colliders.push({
          tree: true, x: pt.x,
          z: pt.z,
          y: pt.y - radius,
          r: radius + 0.065,
          h: 2 * radius,
        });
      }
    for (let j = 1; j < ls.length; j++)
      for (let a = 0; a < 3; a++) {
        let dir = ls[j]
          .clone()
          .sub(ls[j - 1])
          .normalize()
          .multiplyScalar(0.5)
          .add(
            V(
              (random() - 0.45) * 1.2,
              (random() - 0.52) * 0.62,
              (random() - 0.5) * 1.45,
            ),
          )
          .normalize();
        twig(
          ls[j].clone().lerp(ls[j - 1], random() * 0.55),
          dir,
          0.5 + random() * 0.44,
          0.042 + random() * 0.03,
          2,
        );
      }
  }
  const wood = new T.Mesh(mergeGeometries(patches), bark);
  tintBark(wood.geometry,new T.Matrix4().makeTranslation(-base.x,-base.y,-base.z),6.94);
  wood.customDepthMaterial = treeShadowMaterial("branch");
  wood.castShadow = wood.receiveShadow = true;
  scene.add(wood);
  patches.forEach((g) => g.dispose());
  const lm = instrument(
      new T.MeshStandardMaterial({
        map: leafMap,
        color: 0xc9d49a,
        roughness: 0.66,
        side: T.DoubleSide,
      }),
      "leaf",
    ),
    m = new T.InstancedMesh(leafGeo(), lm, leaves.length);
  leaves.forEach(({ position: pos, yaw, tip }, i) => {
    dummy.position.copy(pos);
    dummy.rotation.set(
      (random() - 0.28) * 0.94,
      yaw,
      (random() - 0.5) * 1.65,
      "YXZ",
    );
    let s = (0.86 + random() * 0.45) * (1.16 - tip * 0.38);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
    const exposed = T.MathUtils.smoothstep(pos.y - base.y, 2.6, 6.4);
    const rim = Math.min(1, Math.hypot(pos.x - base.x, pos.z - base.z) / 3.2);
    const v = 0.48 + 0.24 * exposed + 0.24 * rim + random() * 0.15;
    m.setColorAt(i, new T.Color(v * (0.86 + 0.20 * tip + 0.13 * exposed), v, v * 0.78));
  });
  m.customDepthMaterial = treeShadowMaterial("leaf");
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
  return new T.Vector4(base.x, base.y + 3, base.z, 1 / 15);
}
function sprayGeometry(data, distant) {
  const p = [],
    uv = [],
    col = [],
    ind = [],
    f = new T.Vector3(),
    side = new T.Vector3(),
    n = new T.Vector3(),
    center = new T.Vector3(),
    q = new T.Vector3();
  const rows = distant ? 2 : 3;
  const normals = [];
  const envelope = new T.Vector3();
  const normal = new T.Vector3();
  for (let i = 0; i < data.length; i += 7) {
    const [x, y, z, angle, pitch, length, shade] = data.subarray(i, i + 7);
    f.set(
      Math.cos(angle) * Math.cos(pitch),
      -Math.sin(pitch),
      Math.sin(angle) * Math.cos(pitch),
    );
    side.set(-Math.sin(angle), 0, Math.cos(angle));
    n.crossVectors(side, f).normalize();
    center.set(x, y, z);
    // Shape each spray around its local bough and shade the crown as a volume.
    const radius = Math.hypot(x, z);
    const exposure = T.MathUtils.smoothstep(radius + (y - 2) * 0.36, 0.55, 2.1);
    const lobe = Math.sin(x * 3.2 + z * 1.5) * Math.cos(y * 3.7 - z);
    envelope.set(x, 0.55 + (y - 2.3) * 0.6, z).normalize();
    const first = p.length / 3;
    for (let j = 0; j < rows; j++)
      for (let k = 0; k < 3; k++) {
        const t = j / (rows - 1),
          s = k - 1;
        q.copy(center)
          .addScaledVector(f, (t - 0.5) * length)
          .addScaledVector(side, s * length * (0.20 + 0.024 * lobe))
          .addScaledVector(
            n,
            -Math.abs(s) * length * 0.061 - t * t * length * 0.08,
          );
        p.push(q.x, q.y, q.z);
        uv.push(k * 0.5, t);
        const crown = T.MathUtils.smoothstep(y + 0.2 * x, 1.8, 4.3);
        const light = shade * (0.48 + crown * 0.22 + exposure * 0.40 + t * 0.12 + 0.07 * lobe);
        normal.copy(n).addScaledVector(side, s * 0.24).lerp(envelope, 0.43).normalize();
        normals.push(normal.x, normal.y, normal.z);
        col.push(light * (0.96 + 0.17 * crown), light, light * 0.82);
        if (j < rows - 1 && k < 2) {
          let a = first + j * 3 + k;
          ind.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
        }
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.setIndex(ind);
  g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  return g;
}

// Short sprays growing in groups along the wet edge reuse the canopy material.
function bankShrubs(scene, material) {
  const random = rng(6718), leaves = [], clumps = [];
  for (let j=0;j<34;j++) {
    const a=j*2.4, r=.12+random()*.52;
    leaves.push(Math.cos(a)*r, .73-r*.54+random()*.17, Math.sin(a)*r, a,
      r-.69+random()*.41, .56+random()*.61, .82+random()*.59);
  }
  const model = sprayGeometry(new Float32Array(leaves),true);
  for(let j=0;j<58;j++){
    const z=impact+1+random()*(end-impact-5);
    if(Math.abs(z+146)<6)continue;
    const side=random()<.5?-1:1;
    for(let k=0;k<3;k++){
      const tz=z+k*.56, tx=axis(tz)+side*(radius(tz)+.72+random()*1.05);
      clumps.push([tx,tz,.31+random()*.67]);
    }
  }
  for(const side of [-1,1])for(let j=0;j<22;j++){
    clumps.push([FX+side*(6+random()*15),impact+3.5+random()*7,.71+random()]);
  }
  const bankCount=clumps.length, limit=40;
  const shrubs = new T.InstancedMesh(model,material,bankCount+limit);
  shrubs.receiveShadow=true;
  scene.add(shrubs);
  const transforms = clumps.map(([x,z,s])=>{
    dummy.position.set(x,height(x,z)-.32*s,z);
    dummy.rotation.set(.04,random()*TAU,.12);
    dummy.scale.set(s,1.23*s,s);
    dummy.updateMatrix();
    return dummy.matrix.clone();
  });
  const update = (x,z)=>{
    shrubs.count=0;
    clumps.forEach(([tx,tz],i)=>{
      if((x-tx)**2+(z-tz)**2<(i<bankCount || i%2 ? 67**2 : 40**2))shrubs.setMatrixAt(shrubs.count++,transforms[i]);
    });
    shrubs.visible=shrubs.count>0;
    if(shrubs.visible){shrubs.instanceMatrix.needsUpdate=true;shrubs.computeBoundingSphere()}
  };
  update.setLedges = (ledges)=>{
    for(const [x,y,z,s] of ledges.slice(0,limit)){
      clumps.push([x,z,s]);
      dummy.position.set(x,y-.41*s,z);
      dummy.rotation.set(.14,random()*TAU,.12);
      dummy.scale.set(1.28*s,s,.9*s);
      dummy.updateMatrix();
      transforms.push(dummy.matrix.clone());
    }
  };
  return update;
}

export async function woodland(scene, instrument, loader, colliders, camera, bark) {
  const sources = await Promise.all(
    ["near", "mid", "far"].map((n) =>
      loader.loadAsync("assets/meadow-oak/" + n + ".glb"),
    ),
  );
  const levels = ["near", "mid", "far"];
  const sprays = await Promise.all(
    levels.map(async (n) => {
      const response = await fetch("assets/meadow-oak/" + n + "-leaves.bin");
      return sprayGeometry(
        new Float32Array(await response.arrayBuffer()),
        n !== "near",
      );
    }),
  );
  const leafTexture = await new T.TextureLoader().loadAsync(
    "assets/leaf-spray.png",
  );
  leafTexture.colorSpace = T.SRGBColorSpace;
  leafTexture.anisotropy = 4;
  const sprayMat = instrument(
    new T.MeshStandardMaterial({
      map: leafTexture,
      alphaTest: 0.34,
      side: T.DoubleSide,
      vertexColors: true,
      roughness: 0.84,
    }),
    "leaf",
  );
  const updateShrubs=bankShrubs(scene,sprayMat);
  const leafDepth = treeShadowMaterial("leaf"), woodDepth = treeShadowMaterial("branch");
  const layers = sources.map(({ scene: g }, lod) => {
    g.updateMatrixWorld(true);
    const wood = g.getObjectByProperty("isMesh", true);
    tintBark(wood.geometry,wood.matrixWorld,4.4);
    const parts = [
      { mesh: new T.InstancedMesh(wood.geometry, bark, 650), base: wood.matrixWorld.clone() },
      { mesh: new T.InstancedMesh(sprays[lod], sprayMat, 650), base: new T.Matrix4() },
    ];
    for (const {mesh} of parts) {
      mesh.count = 0;
      mesh.customDepthMaterial = mesh.material === sprayMat ? leafDepth : woodDepth;
      mesh.castShadow = lod < 2;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
    return parts;
  });
  let px = Infinity,
    pz = Infinity,
    lastYaw = Infinity;
  const routeTrees = [];
  let treeColliders = [];
  const nearbyGroves = [new T.Vector4(),new T.Vector4()];
  const matrix = new T.Matrix4();
  function update(x, z, force = false) {
    const view = camera.getWorldDirection(new T.Vector3()),
      yaw = Math.atan2(view.x, view.z);
    if (
      !force &&
      Math.hypot(x - px, z - pz) < 5 &&
      Math.abs(yaw - lastYaw) < 0.13
    )
      return;
    lastYaw = yaw;
    px = x;
    pz = z;
    const cone = Math.min(
      0.94,
      Math.cos(
        Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect) +
          0.35,
      ),
    );
    const counts = [0, 0, 0];
    routeTrees.length = 0;
    treeColliders = [];
    function plant(tx, tz, s, angle) {
    if(district(tx,tz,2)>=0||approach(tx,tz)||riparian(tx,tz,1.2))return;
      const d = Math.hypot(x - tx, z - tz);
      if (d < 50) routeTrees.push({x:tx,z:tz,r:.25*s});
      if (d > 395) return;
      if (d > 24 && ((tx - x) * view.x + (tz - z) * view.z) / d < cone - 16 / d)
        return;
      const lod = d < 54 ? 0 : d < 98 ? 1 : 2,
        i = counts[lod]++;
      if (i >= 650) return;
      dummy.position.set(tx, height(tx, tz) - 0.04, tz);
      dummy.scale.set(s * (1.16 + 0.19 * Math.sin(angle * 2)), s, s * 1.03);
      dummy.rotation.set(0, angle, 0);
      dummy.updateMatrix();
      if (d < 18)
        treeColliders.push({
          tree: true, x: tx,
          z: tz,
          y: dummy.position.y,
          r: 0.25 * s,
          h: s * 4,
        });
      for (const el of layers[lod]) {
        matrix.multiplyMatrices(dummy.matrix, el.base);
        el.mesh.setMatrixAt(i, matrix);
      }
    }
    visitTrees(x,z,plant);
    updateShrubs(x,z);
    const nearby = treeColliders.slice().sort((a,b) =>
      Math.hypot(a.x-x,a.z-z) - Math.hypot(b.x-x,b.z-z));
    nearbyGroves.forEach((v,i) => {
      const tree = nearby[i];
      if (tree) v.set(tree.x, tree.y + tree.h*.4, tree.z, 1/(tree.h*2.2));
      else v.set(0, -10000, 0, 1);
    });
    layers.forEach((a, j) =>
      a.forEach(({ mesh }) => {
        mesh.count = Math.min(650, counts[j]);
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
      }),
    );
  }
  update(0, 0, true);
  return { update, setLedges:updateShrubs.setLedges, nearbyGroves, routeTrees, colliders: () => treeColliders };
}
export async function rocks(scene, instrument, loader, colliders) {
  const { scene: g } = await loader.loadAsync(
    "assets/rock_moss_set_01/rock_moss_set_01.gltf",
  );
  const shapes = [];
  g.traverse((o) => {
    if (o.isMesh) {
      instrument(o.material, "rock");
      shapes.push(o);
    }
  });
  const sites = [
    [-2.06, 0.77, 0.54, 0],
    [-1.31, 2.33, 0.4, 1],
    [-3.26, -0.9, 0.72, 3],
    [-3.92, -1.69, 0.9, 4],
    [-0.98, 2.54, 0.23, 2],
    [2.68, -1.66, 0.29, 3],
    [3.19, -2.05, 0.16, 1],
    [-2.63, 0.41, 0.29, 4],
    [-0.83, 2.56, 0.1, 4],
    [2.04, 1.79, 0.143, 5],
    [-3.56, -3.73, 0.63, 5],
  ];
  const r = rng(23861);
  for (let i = 0; i < 40; i++) {
    let a = r() * TAU,
      d = 12 + r() ** 0.72 * 98;
    sites.push([
      Math.cos(a) * d,
      Math.sin(a) * d,
      0.13 + r() ** 2 * 1.03,
      i % 6,
    ]);
  }
  const groups = new Map();
  sites.forEach((s) => {
    if(district(s[0],s[1],1)>=0)return;
    let id = [s[3], Math.floor(s[0] / 14), Math.floor(s[1] / 14)].join("/");
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(s);
  });
  const bins = [...groups.values()];
  for (let k = 0; k < bins.length; k++) {
    const m = new T.InstancedMesh(
      shapes[bins[k][0][3]].geometry,
      shapes[bins[k][0][3]].material,
      bins[k].length,
    );
    bins[k].forEach(([x, z, s], i) => {
      let y = height(x, z);
      dummy.position.set(x, y - 0.065 * s, z);
      dummy.rotation.set(r() * 0.31, r() * TAU, r() * 0.23);
      dummy.scale.set(s * 1.1, s * 0.81, s);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      colliders.push({ x, z, y, r: s * 0.9, h: s * 0.64 });
    });
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }
}

  const landmarks = [
    [-113,-209,1.48,.51],[-119,-201,1.35,1.13],[-91,-207,1.35,3.41],
    [-84,-198,1.14,2.3],[-115,-184,1.53,.71],[-108,-180,.98,2.3],
    [-90,-186,1.27,1.62],[-97,-173,.85,.4],[-70,-156,1.12,.5],
    [-59,-119,.96,3],[-31,-104,1.3,2.1],[-58,-79,1.05,1.43],
    [-15.8, -32, 1.34, 0.83],
    [18.4, -34, 1.91, 2.15],
    [-24, -57, 1.08, -0.96],
    [9, -66, 0.99, 0.4],
    [-11, -73, 0.78, 2.6],
    [32, -59, 1.19, -0.22],
    [-31, -18, 1.61, 1.68],
    [15, 29, 1.51, 2.56],
    [-22, 34, 1.77, 1.3],
  ];
export function visitTrees(x,z,plant,radius=15) {
    for (const l of landmarks) plant(...l);
    const step = 29,
      ox = Math.floor(x / step),
      oz = Math.floor(z / step);
    for (let iz = oz - radius; iz <= oz + radius; iz++)
      for (let ix = ox - radius; ix <= ox + radius; ix++) {
        const r = rng(
          Math.imul(ix + 1233, 73856093) ^ Math.imul(iz + 757, 19349669),
        );
        let tx = (ix + 0.12 + r() * 0.77) * step,
          tz = (iz + 0.12 + r() * 0.77) * step;
        let dist = Math.hypot(tx, tz);
        if (dist < 67 || r() < 0.27) continue;
        let n = noise(tx * 0.012 + 17, tz * 0.012 + 26),
          num = n > 0.57 ? 2 : 1;
        for (let k = 0; k < num; k++) {
          if (k) {
            tx += (r() - 0.5) * 23;
            tz += (r() - 0.5) * 23;
          }
          plant(tx, tz, 0.72 + r() * 1.14, r() * TAU);
        }
      }
}
