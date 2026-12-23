import * as T from "three";
import { mint } from "./coins.js";
import { height } from "./palaceFloor.js";
import { distance } from "./campaign.js";
import { coinChime } from "./footsteps.js";
import { obstruction } from "./regions.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const yOf = (a) => a[2] ?? height(a[0], a[1]);
function printCard(type) {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 256;
  const ctx = c.getContext("2d");
  const invite = type === "invitation",
    ink = invite ? "#682a0d" : "#172644";
  const g = ctx.createLinearGradient(0, 0, 350, 240);
  g.addColorStop(0, invite ? "#ffd343" : "#fff7df");
  g.addColorStop(0.45, "#fffee0");
  g.addColorStop(1, invite ? "#e09010" : "#f7d798");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 384, 256);
  ctx.lineWidth = 6;
  ctx.strokeStyle = ink;
  for (const j of [9, 18]) ctx.strokeRect(j, j, 384 - 2 * j, 256 - 2 * j);
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.font = "bold 38px Georgia";
  ctx.fillText("★   ★   ★", 192, 67);
  ctx.font = "bold 58px Georgia";
  ctx.fillText(
    invite ? "VIP × 27" : type === "pardon" ? "PARDON" : "ORDER",
    192,
    145,
  );
  ctx.fillStyle = "#ad2420";
  ctx.font = "bold 28px Georgia";
  ctx.fillText(invite ? "PALM BEACH" : "THE WHITE HOUSE", 192, 204);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(
    new T.BoxGeometry(0.83, 0.55, 0.045),
    new T.MeshStandardMaterial({ map, roughness: 0.3, metalness: 0.3 }),
  );
}
function briefcase() {
  const box = (x, y, w, h, d) => new T.BoxGeometry(w, h, d).translate(x, y, 0);
  return new T.Mesh(
    mergeGeometries([
      box(0, 0, 0.79, 0.54, 0.24),
      box(0, 0.38, 0.25, 0.044, 0.07),
      ...[-1, 1].flatMap((k) => [
        box(k * 0.11, 0.325, 0.038, 0.13, 0.063),
        box(k * 0.27, 0, 0.045, 0.57, 0.257),
        box(k * 0.2, 0.03, 0.08, 0.088, 0.268),
      ]),
    ]),
    new T.MeshStandardMaterial({
      color: 0xffb424,
      metalness: 0.85,
      roughness: 0.23,
    }),
  );
}
function letter(ch) {
  // Extruded gold slab capitals with raised edge highlights.
  const strokes = {
    T: [
      [0, 0.45, 0.84, 0.16],
      [0, 0, 0.18, 1],
    ],
    R: [
      [-0.3, 0, 0.16, 1],
      [0, 0.43, 0.61, 0.15],
      [0, 0, 0.6, 0.16],
      [0.26, 0.22, 0.17, 0.5],
      [0.17, -0.24, 0.16, 0.63, 0.68],
    ],
    U: [
      [-0.3, 0.06, 0.16, 0.93],
      [0.3, 0.06, 0.16, 0.93],
      [0, -0.43, 0.64, 0.15],
    ],
    M: [
      [-0.39, 0, 0.17, 1],
      [0.39, 0, 0.17, 1],
      [-0.19, 0.16, 0.16, 0.76, 0.51],
      [0.19, 0.16, 0.16, 0.76, -0.51],
    ],
    P: [
      [-0.28, 0, 0.16, 1],
      [0, 0.43, 0.65, 0.16],
      [0, 0, 0.55, 0.16],
      [0.28, 0.22, 0.16, 0.52],
    ],
  };
  return new T.Mesh(
    mergeGeometries(
      strokes[ch].map(([x, y, w, h, a = 0], i) =>
        new T.BoxGeometry(w, h, 0.16 + i * 0.008).rotateZ(a).translate(x, y, 0),
      ),
    ),
    new T.MeshStandardMaterial({
      color: 0xffd825,
      metalness: 0.71,
      roughness: 0.25,
      emissive: 0x522802,
    }),
  );
}
export function trail(scene, face, game, P) {
  const { s } = game,
    group = new T.Group(),
    batch = mint(face),
    dummy = new T.Object3D();
  scene.add(group);
  group.add(batch);
  const loot = [],
    special = [];
  function add(type, at, id, show = () => true) {
    const item = { type, at, id, show };
    if (["pardon", "order", "invitation", "brief"].includes(type)) {
      let mesh = special.find((q) => q.type === type)?.mesh.clone();
      if (!mesh) mesh = type === "brief" ? briefcase() : printCard(type);
      group.add(mesh);
      item.mesh = mesh;
      special.push(item);
    }
    loot.push(item);
  }
  P.trail = [
    [56, -105.4],
    [56, -101.5],
    [56, -95],
    [53, -90],
    [52, -85],
    [53, -82],
    [54, -79],
    [55, -76],
    [56, -73],
  ];
  P.trail.forEach((a, i) => add("tax", a, "avenue" + i));
  P.budgets.forEach((a, i) => add("president", a, "budget" + i));
  P.marketRun.forEach((a, i) =>
    add(
      "crypto",
      a,
      null,
      () => s.chapter === 2 && s.phase === 1 && s.progress === i,
    ),
  );
  P.invites = Array.from({ length: 11 }, (_, i) => [
    54 + 9 * Math.sin((i * Math.PI) / 5),
    83 - 6 * Math.cos((i * Math.PI) / 5),
  ]);
  // Complete the guest list at the central ballroom doors.
  P.invites[0] = [54, 78.5];
  P.invites[10] = [54, 80.5];
  P.invites.forEach((a, i) => {
    a[2] = 1;
    if (obstruction(a[0], 1.5, a[1], 0.52)) {
      for (let k = 0; k < 60; k++) {
        const x = a[0] + Math.cos(k) * k * 0.14,
          z = a[1] + Math.sin(k) * k * 0.14;
        if (!obstruction(x, 1.5, z, 0.52)) {
          a[0] = x;
          a[1] = z;
          break;
        }
      }
    }
    add(
      "invitation",
      a,
      null,
      () => s.chapter === 3 && !s.phase && s.progress / 27 === i,
    );
  });
  P.pads.forEach((a, i) =>
    add(i === P.pads.length - 1 ? "brief" : "president", a, "swamp" + i),
  );
  for (let i = 0; i < 17; i++) add("tax", [-68 + i * 2, -146], "bridge" + i);
  for (let i = 0; i < 10; i++) add("tax", [-82 + 4 * i, 129], "town" + i);
  for (let i = 0; i < 16; i++)
    add("tariff", [40 + 2 * i, 135], "dock" + i, () => s.tariff);
  for (const [i, a] of [
    [-100, -185],
    [-16, -97],
    [111, -130],
    [-169, 64],
  ].entries())
    add("brief", a, "case" + i);
  [
    [54, -64],
    [74, 32],
    [-43, -142],
    [-101, 88],
  ].forEach((a, i) => add("pardon", a, "pardon" + i));
  [
    [60, -94],
    [54, 29],
    [92, -83],
    [-19, -75],
  ].forEach((a, i) => add("order", a, "order" + i));
  const alphabet = [..."TRUMP"].map((ch) => letter(ch));
  group.add(...alphabet);
  const ring = new T.Mesh(
    new T.TorusGeometry(0.69, 0.033, 7, 44),
    new T.MeshBasicMaterial({ color: 0xffdd28 }),
  );
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  const ball = new T.Mesh(
    new T.SphereGeometry(0.113, 12, 8),
    new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0x666655 }),
  );
  group.add(ball);
  const ribbon = [];
  // Reuse the pickup instance buffer while the outside world is hidden.
  let seenBank = s.bank,
    shower = 2;
  const origin = new T.Vector3();
  function depositBurst(dt, p) {
    if (seenBank !== s.bank) {
      seenBank = s.bank;
      shower = 0;
      origin.copy(p);
    }
    shower += dt;
    group.visible = shower < 1.64;
    if (!group.visible) return;
    for (const o of group.children) o.visible = o === batch;
    const level = T.MathUtils.clamp(Math.log10(1 + s.bank / 1e3) / 9, 0, 1);
    let n = 0;
    for (let i = 0; i < 52; i++) {
      const a = 2.4 * i,
        u = (shower - i * 0.011) / 1.05;
      if (u <= 0 || u >= 1) continue;
      const r = (0.22 + (0.78 * (i % 13)) / 13) * (0.91 + level * 3.7);
      const h =
        level * 3.8 * Math.max(0, 1 - (r / (1.67 + 4.5 * level)) ** 2) ** 1.8;
      dummy.position.set(
        T.MathUtils.lerp(origin.x, 54 + r * Math.cos(a), u),
        T.MathUtils.lerp(origin.y + 0.74, -12 + h, u) +
          (2.3 + 0.45 * Math.cos(a)) * 4 * u * (1 - u),
        T.MathUtils.lerp(origin.z, 62 + r * Math.sin(a), u),
      );
      dummy.rotation.set(a + 12 * u, 4 * u + a, 0.5);
      dummy.scale.setScalar(0.14 * Math.min(1, 10 * u, 10 * (1 - u)));
      dummy.updateMatrix();
      batch.setMatrixAt(n++, dummy.matrix);
    }
    batch.count = n;
    batch.instanceMatrix.needsUpdate = true;
  }
  return (dt, t, p, goal) => {
    if (s.underground) {
      depositBurst(dt, p);
      return;
    }
    group.visible = !s.ending;
    if (!group.visible) return;
    let n = 0;
    function render(a, size, angle, y) {
      if (n >= 128) return;
      dummy.rotation.set(0.1, angle, 0.04);
      dummy.position.set(a[0], y, a[1]);
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      batch.setMatrixAt(n++, dummy.matrix);
    }
    for (let i = 0; i < loot.length; i++) {
      const { mesh, type, at, id, show } = loot[i],
        d = distance(p, at);
      if (mesh) mesh.visible = false;
      if (d > 42 || !show() || (id && s.claims.includes(id))) continue;
      const y = yOf(at),
        spin = 2.1 * t + i * 0.37,
        bob = 0.72 + 0.065 * Math.cos(spin);
      if (d < 0.92 && p.y >= y - 0.34 && p.y < y + 1.22) {
        game.pickup(type, id, 27);
        coinChime();
        continue;
      }
      if (mesh) {
        mesh.visible = true;
        mesh.position.set(at[0], y + bob, at[1]);
        mesh.rotation.y =
          type === "brief"
            ? spin
            : Math.atan2(p.x - at[0], p.z - at[1]) + 0.26 * Math.sin(spin);
      } else
        render(
          at,
          type === "crypto" ? 0.48 : type === "president" ? 0.39 : 0.29,
          spin,
          y + bob,
        );
    }
    for (let i = 0; i < 5; i++) {
      const m = alphabet[i],
        a = P.letters[i];
      m.visible =
        s.chapter === 6 &&
        s.phase === 1 &&
        s.progress <= i &&
        distance(p, a) < 58;
      if (m.visible) {
        m.position.set(a[0], a[2] + 0.96 + 0.08 * Math.cos(3 * t + i), a[1]);
        m.rotation.y = -0.96 + 0.39 * Math.cos(2 * t);
      }
    }
    if (s.chapter === 8 && s.phase === 1) {
      const a = game.mission().at;
      if (distance(p, a) < 55)
        render(a, 0.63, 1.36 * t, yOf(a) + 1.27 + 0.12 * Math.sin(t * 2));
    }
    if (s.chapter === 5 && s.phase === 1) {
      const a = P.cargo[s.progress];
      if (distance(p, a) < 36) render(a, 0.34, 2 * t, yOf(a) + 0.75);
    }
    if (s.dash > 0) ribbon.push([p.x, p.z, p.y, t]);
    while (ribbon[0] && t - ribbon[0][3] > 0.48) ribbon.shift();
    for (let i = 0; i < ribbon.length; i += 2) {
      const a = ribbon[i];
      render(a, 0.17 * (1 - (t - a[3]) / 0.5), t * 6, a[2] + 0.39);
    }
    batch.count = n;
    batch.instanceMatrix.needsUpdate = !!n;
    ball.visible =
      s.chapter === 7 &&
      s.progress < 18 &&
      distance(p, P.tees[s.progress]) < 25;
    if (ball.visible) {
      let a = P.tees[s.progress],
        b = P.holes[s.progress],
        u = s.shot ? 1 - (s.shot / 1.3) ** 2 : 0;
      ball.position.set(
        a[0] + (b[0] - a[0]) * u,
        0.16 + 0.38 * Math.sin(u * Math.PI),
        a[1] + (b[1] - a[1] + (s.miss ? 1.7 : 0)) * u,
      );
    }
    ring.visible = !!goal && distance(p, goal) < 32;
    if (ring.visible) {
      ring.position.set(goal[0], yOf(goal) + 0.12, goal[1]);
      ring.scale.setScalar(1.14 + 0.12 * Math.sin(t * 4));
    }
  };
}
