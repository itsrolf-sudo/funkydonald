import {district} from "./regions.js";
import {riparian} from "./riverbed.js";
import {approach} from "./bridgeFloor.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rng, height, normal } from "./land.js";
import { nearbyCoins } from "./coins.js";
import { visitTrees } from "./trees.js";
import { X, Z, scale as palaceScale } from "./palaceFloor.js";

function ballotMesh(close) {
  const parts = [];
  const front = [10, 9, 541, 430],
    side = [566, 9, 1016, 430],
    plain = [21, 20, 290, 38];
  const four = [8, 455, 544, 573],
    two = [8, 594, 544, 708],
    blue = [576, 462, 1000, 995];
  const paper = [10, 728, 310, 1018],
    edge = [353, 756, 436, 963],
    dark = [521, 763, 539, 781];
  function piece(w, h, d, r, x, y, z, faces, angle = 0) {
    const g =
      close && r
        ? new RoundedBoxGeometry(w, h, d, 2, r)
        : new T.BoxGeometry(w, h, d).toNonIndexed();
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const [l, t, bottomRight, b] =
        faces[Math.floor((i * 6) / uv.count)] || faces[0];
      uv.setXY(
        i,
        (l + uv.getX(i) * (bottomRight - l)) / 1024,
        1 - (b - uv.getY(i) * (b - t)) / 1024,
      );
    }
    g.rotateZ(angle);
    g.translate(x, y, z);
    parts.push(g);
  }
  piece(1.02, 0.8, 0.86, 0.021, 0, 0.36, 0, [
    side,
    side,
    plain,
    plain,
    front,
    front,
  ]);
  // The dark inner tray is visible through the cutout in the enamel top.
  piece(1.06, 0.22, 0.9, 0.019, 0, 0.855, 0, [
    two,
    two,
    blue,
    blue,
    four,
    four,
  ]);
  if (close) {
    for (const s of [-1, 1]) {
      piece(1.044, 0.018, 0.398, 0.007, 0, 0.968, s * 0.245, [blue]);
      piece(0.202, 0.018, 0.097, 0.005, s * 0.421, 0.968, 0, [blue]);
    }
  }
  piece(0.641, 0.003, 0.094, 0, 0, 0.966, 0, [dark]);
  piece(
    0.454,
    0.607,
    0.021,
    0.009,
    0.043,
    1.15,
    0,
    [edge, edge, edge, edge, paper, paper],
    -0.19,
  );
  return mergeGeometries(parts);
}

// Independent seeds keep discoveries stationary on return visits. A margin
// inside each cell prevents adjacent occupied cells from forming clusters.
const cell = 84;
export function candidate(i, j) {
  const random = rng(
    Math.imul(i + 411, 73856093) ^ Math.imul(j - 581, 19349663),
  );
  if (random() > 0.63) return;
  const x = (i + 0.23 + 0.54 * random()) * cell,
    z = (j + 0.23 + 0.54 * random()) * cell;
  if (x * x + z * z < 58 ** 2) return;
  return { x, z, yaw: random() * Math.PI * 2 };
}
export async function ballots(
  scene,
  instrument,
  texLoad,
  camera,
  colliders,
  fungi,
) {
  const [map, normalMap] = await Promise.all([
    texLoad("ballot.webp", true),
    texLoad("ballot-finish.webp"),
  ]);
  map.anisotropy = normalMap.anisotropy = 4;
  const paint = instrument(
    new T.MeshStandardMaterial({
      map,
      normalMap,
      normalScale: new T.Vector2(0.47, 0.47),
      metalness: 0.12,
    }),
    "ballot",
  );
  const bins = [true, false].map((close) => {
    const batch = new T.InstancedMesh(ballotMesh(close), paint, 36);
    batch.castShadow = close;
    batch.receiveShadow = true;
    scene.add(batch);
    return batch;
  });
  const shadow = new T.InstancedMesh(
    new T.PlaneGeometry(1.64, 1.48).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p; void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;void main(){vec2 a=abs(p);gl_FragColor=vec4(.014,.009,.005,.72*(1.-smoothstep(.26,.49,max(a.x,a.y)+.06*length(p))));}`,
    }),
    36,
  );
  scene.add(shadow);
  const obstacles = [],
    cache = new Map(),
    up = new T.Vector3(0, 1, 0),
    obj = new T.Object3D();
  function place(c) {
    if (!c) return;
    const { x, z, yaw, size = 1 } = c;
    obj.scale.setScalar(size);
    if(district(x,z)>=0||approach(x,z)||riparian(x,z,1.4))return;
    let blocked = colliders.some(
      (o) => (x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + 1.17) ** 2,
    );
    visitTrees(
      x,
      z,
      (a, b, s) => {
        if ((x - a) ** 2 + (z - b) ** 2 < (1.6 + 0.5 * s) ** 2) blocked = true;
      },
      2,
    );
    nearbyCoins(x, z, [], [], (_, a, b) => {
      if ((x - a) ** 2 + (z - b) ** 2 < 2.2 ** 2) blocked = true;
    });
    if (blocked || fungi.overlaps(x, z)) return;
    const n = normal(x, z);
    if (n.y < 0.957) return;
    obj.position.set(x, height(x, z), z);
    obj.quaternion.setFromUnitVectors(up, n);
    obj.rotateY(yaw);
    obj.updateMatrix();
    const matrix = obj.matrix.clone();
    obj.position.addScaledVector(n, 0.027);
    obj.updateMatrix();
    return {
      x,
      z,
      matrix,
      shadow: obj.matrix.clone(),
      obstacle: { x, z, y: height(x, z) - 0.05, r: 0.56 * size, h: 1.04 * size },
    };
  }
  let lastX = Infinity,
    lastZ = Infinity;
  const view = new T.Frustum(),
    vp = new T.Matrix4(),
    rotation = new T.Quaternion(),
    sphere = new T.Sphere();
  function update(x, z) {
    if (
      (x - lastX) ** 2 + (z - lastZ) ** 2 < 4 &&
      rotation.angleTo(camera.quaternion) < 0.1
    )
      return;
    lastX = x;
    lastZ = z;
    rotation.copy(camera.quaternion);
    view.setFromProjectionMatrix(
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    obstacles.length = bins[0].count = bins[1].count = shadow.count = 0;
    const cx = Math.floor(x / cell),
      cz = Math.floor(z / cell);
    for (const [key, b] of cache)
      if (Math.abs(b.i - cx) > 2 || Math.abs(b.j - cz) > 2) cache.delete(key);
    function submit(id, i, j, point) {
      if (!point || Math.hypot(point.x - x, point.z - z) > 108) return;
      if (!cache.has(id)) cache.set(id, { i, j, box: place(point) });
      const b = cache.get(id).box;
      if (!b) return;
      const d = Math.hypot(x - b.x, z - b.z);
      if (d < 16) obstacles.push(b.obstacle);
      sphere.center.set(b.x, b.obstacle.y + 0.7, b.z);
      sphere.radius = 4 + d * 0.14;
      if (d > 26 && !view.intersectsSphere(sphere)) return;
      const batch = bins[d < 26 ? 0 : 1];
      batch.setMatrixAt(batch.count++, b.matrix);
      if (d < 26) shadow.setMatrixAt(shadow.count++, b.shadow);
    }
    submit("throne", Math.floor(X / cell), Math.floor(Z / cell), {
      x: X + 9.4 * palaceScale, z: Z + 7.4 * palaceScale,
      yaw: -0.36, size: palaceScale / 0.5,
    });
    for (let i = cx - 2; i <= cx + 2; i++)
      for (let j = cz - 2; j <= cz + 2; j++)
        submit(i + "/" + j, i, j, candidate(i, j));
    for (const b of [bins[0], bins[1], shadow]) {
      b.visible = b.count > 0;
      if (b.visible) {
        b.instanceMatrix.needsUpdate = true;
        b.computeBoundingSphere();
      }
    }
  }
  update(0, 0);
  return { update, obstacles };
}
