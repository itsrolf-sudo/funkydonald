import {height} from "./palaceFloor.js";
import * as T from "three";
import { rng, smooth, SUN } from "./land.js";
import { coinChime } from "./footsteps.js";

// Two upright strikes, joined by polished bevels and a reeded edge.
// A single geometry and material keep the entire trail in one draw.
function mint(face) {
  const xyz = [],
    uv = [],
    indices = [],
    n = 56;
  for (const side of [1, -1]) {
    const center = xyz.length / 3;
    xyz.push(0, 0, side * 0.102);
    uv.push(0.5, 0.5);
    for (let i = 0; i <= n; i++) {
      const a = (i * Math.PI * 2) / n,
        x = Math.cos(a),
        y = Math.sin(a);
      xyz.push(side * x * 0.964, y * 0.964, side * 0.102);
      uv.push(0.5 + x * 0.481, 0.5 + y * 0.481);
      if (i) indices.push(center, center + i, center + i + 1);
    }
  }
  const profile = [
    [0.964, 0.102],
    [1, 0.069],
    [1, -0.069],
    [0.964, -0.102],
  ];
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i <= n; i++) {
      const a = (i * Math.PI * 2) / n,
        k = xyz.length / 3;
      for (let s = j; s <= j + 1; s++) {
        const [r, z] = profile[s];
        xyz.push(r * Math.cos(a), r * Math.sin(a), z);
        uv.push(i / n, j === 1 ? 2 : 3);
      }
      if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  face.anisotropy = 4;
  const material = new T.ShaderMaterial({
    uniforms: { face: { value: face }, sun: { value: SUN } },
    vertexShader: `
      varying vec2 st;
      varying vec3 N,V;
      void main(){
        st=uv;
        mat4 world=modelMatrix*instanceMatrix;
        vec4 p=world*vec4(position,1.);
        N=normalize(mat3(world)*normal);
        V=cameraPosition-p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec3 N,V;
      uniform vec3 sun;
      uniform sampler2D face;
      void main(){
        vec3 n=normalize(N),v=normalize(V),r=reflect(-v,n);
        float sky=smoothstep(-.45,.6,r.y);
        float flash=pow(max(0.,dot(r,sun)),20.);
        vec3 gold=vec3(1.,.51,.075);
        vec3 c;
        if(st.y<1.5){
          vec3 relief=texture2D(face,st).rgb;
          float sweep=st.x+.42*st.y-.71+r.x*1.35;
          float sheen=exp(-85.*sweep*sweep);
          c=relief*(.84+.58*sky+.4*max(0.,dot(n,sun)))
            +vec3(1.,.72,.32)*(.58*sheen+.86*flash)*(.12+relief.g);
        }else{
          float reeds=st.x*112.;
          float groove=st.y>2.5?1.:.65+.34*cos(6.28318*reeds)*(1.-smoothstep(.18,.75,fwidth(reeds)));
          c=gold*groove*(.38+1.3*sky+1.6*max(0.,dot(n,sun))+4.*flash);
        }
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const mesh = new T.InstancedMesh(g, material, 128);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.count = 0;
  return mesh;
}

// Fixed opening paths lead away from the starting oak, then seeded arcs
// continue in every direction. Only collected IDs survive beyond the local grid.
export function nearbyCoins(px, pz, obstacles, trees, add) {
  function place(id, x, z, phase) {
    if ((px - x) ** 2 + (pz - z) ** 2 > 24 ** 2) return;
    const blocked = (b) => (b.x - x) ** 2 + (b.z - z) ** 2 < (b.r + 0.83) ** 2;
    if (obstacles.some(blocked) || trees.some(blocked)) return;
    add(id, x, z, phase);
  }
  const start = [
    [-1.48, -1.9],
    [-1.94, -3.5],
    [-1.78, -5.15],
    [-1.08, -6.65],
    [0, -8],
    [0.25, -9.8],
    [0, -11.6],
    [0, -2.9],
    [0.12, -4.59],
    [0, -6.25],
    [4, -4],
    [5.6, -5],
    [7, -6.4],
    [8, -8.1],
  ];
  start.forEach(([x, z], i) => place("start" + i, x, z, i * 0.31));
  const cx = Math.round(px / 16),
    cz = Math.round(pz / 16);
  for (let a = cx - 2; a <= cx + 2; a++)
    for (let b = cz - 2; b <= cz + 2; b++) {
      if (!a && !b) continue;
      const rand = rng(Math.imul(a, 73856093) ^ Math.imul(b, 19349663));
      const x = a * 16 + rand() * 5 - 2.5,
        z = b * 16 + rand() * 5 - 2.5;
      const angle = rand() * Math.PI,
        dx = Math.cos(angle),
        dz = Math.sin(angle);
      for (let i = -2; i <= 2; i++) {
        const bend = i * i * 0.24;
        const u = x + dx * i * 1.84 - dz * bend,
          w = z + dz * i * 1.84 + dx * bend;
        if (u * u + w * w > 13 ** 2)
          place(a + "/" + b + "/" + i, u, w, angle + i * 0.35);
      }
    }
}

export function coinTrail(scene, face, obstacles, trees, hud) {
  const batch = mint(face),
    pose = new T.Object3D();
  scene.add(batch);
  const active = new Map(),
    taken = new Set();
  let gx = Infinity,
    gz = Infinity;
  function add(id, x, z, phase) {
    if (!active.has(id) && !taken.has(id))
      active.set(id, {
        x,
        z,
        y: height(x, z) + 0.73,
        phase,
        age: 0,
        pickup: -1,
      });
  }
  // Keep collected IDs independent of the wallet so lost coins stay spent.
  let balance = 0;
  const scattered = [];
  function spill(p, direction) {
    const loss = Math.min(5, balance);
    if (!loss) return;
    balance -= loss;
    hud.querySelector("span").textContent = String(balance);
    hud.animate?.(
      [
        { transform: "translateX(-5px)", color: "#ff7744" },
        { transform: "translateX(4px)" },
        { transform: "translateX(-2px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 320, easing: "ease-out" },
    );
    const heading = Math.atan2(direction.z, direction.x);
    for (let i = 0; i < loss; i++) {
      const a = heading + (i - (loss - 1) / 2) * 1.12;
      const speed = 2.45 + 0.35 * (i % 3);
      scattered.push({
        x: p.x,
        y: p.y + 0.85,
        z: p.z,
        age: 0,
        vx: Math.cos(a) * speed,
        vz: Math.sin(a) * speed,
        vy: 4.25 + 0.64 * (i % 2),
        a,
      });
    }
  }
  function update(p, t, dt) {
    if ((p.x - gx) ** 2 + (p.z - gz) ** 2 > 9) {
      gx = p.x;
      gz = p.z;
      nearbyCoins(gx, gz, obstacles, trees, add);
    }
    let count = 0;
    for (const [id, c] of active) {
      const d2 = (c.x - p.x) ** 2 + (c.z - p.z) ** 2;
      if (d2 > 25 ** 2) {
        active.delete(id);
        continue;
      }
      if (d2 > 18 ** 2) {
        c.age = 0;
        continue;
      }
      c.age += dt;
      let y = c.y + 0.066 * Math.sin(2.8 * t + c.phase * 2);
      if (
        c.pickup < 0 &&
        d2 < 0.74 ** 2 &&
        p.y < y + 0.31 &&
        p.y + 1.5 > y - 0.25
      ) {
        c.pickup = 0;
        taken.add(id);
        hud.querySelector("span").textContent = String(++balance);
        hud.animate?.(
          [
            { transform: "scale(1)" },
            { transform: "scale(1.17)", offset: 0.28 },
            { transform: "scale(1)" },
          ],
          { duration: 300, easing: "ease-out" },
        );
        coinChime();
      }
      const u = Math.min(1, c.age / 0.5);
      let scale =
        (1 + (u - 1) ** 2 * (2.7 * u - 1)) *
        (1 - smooth(16, 18, Math.sqrt(d2)));
      let angle = t * 2.18 + c.phase;
      if (c.pickup >= 0) {
        c.pickup += dt;
        const v = c.pickup / 0.38;
        if (v >= 1) {
          active.delete(id);
          continue;
        }
        y += 1.25 * (1 - (1 - v) ** 2);
        angle += v * 5;
        scale = (1 + 0.24 * Math.sin(v * Math.PI)) * (1 - smooth(0.35, 1, v));
      }
      pose.position.set(c.x, y, c.z);
      pose.rotation.set(0.09, angle, 0.035, "YXZ");
      pose.scale.setScalar(0.265 * scale);
      pose.updateMatrix();
      batch.setMatrixAt(count++, pose.matrix);
    }
    // Reuse the same draw call for the short-lived, non-collectible spill.
    for (let i = scattered.length - 1; i >= 0; i--) {
      const c = scattered[i];
      c.age += dt;
      if (c.age >= 1.22) {
        scattered.splice(i, 1);
        continue;
      }
      c.x += c.vx * dt;
      c.z += c.vz * dt;
      c.y += (c.vy - 7 * dt) * dt;
      c.vy -= 14 * dt;
      const floor = height(c.x, c.z) + 0.21;
      if (c.y < floor) {
        c.y = floor;
        c.vy = Math.abs(c.vy) * 0.42;
        c.vx *= 0.55;
        c.vz *= 0.55;
      }
      pose.position.set(c.x, c.y, c.z);
      pose.rotation.set(
        0.38 * Math.sin(c.age * 8 + c.a),
        c.a + c.age * 11,
        c.age * 3,
        "YXZ",
      );
      pose.scale.setScalar(0.212 * (1 - smooth(0.89, 1.22, c.age)));
      pose.updateMatrix();
      if (count < batch.instanceMatrix.count)
        batch.setMatrixAt(count++, pose.matrix);
    }
    batch.count = count;
    if (count) batch.instanceMatrix.needsUpdate = true;
  }
  return {
    update,
    spill,
    get total() {
      return balance;
    },
  };
}
