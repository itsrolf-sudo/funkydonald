import * as T from "three";
import { actorRate } from "./protestCues.js";
import { ensemble } from "./crowd.js";
import { covers } from "./landmarkVisibility.js";

const uniforms = {
  delegate: [0x1c2c46, 0x3a404b, 0x28334d, 0x363036],
  member: [0x235a72, 0x883347, 0x394f8e, 0xd8c7b6, 0x552949],
  trader: [0x1b5598, 0x1e446a, 0x226857, 0x214780, 0x264357],
  broker: [0x226a6d, 0x355e93, 0x84383e, 0x325581],
  security: [0x18293f, 0x20314a],
};
const ties = [0x9e1c3d, 0x2262a6, 0xc89851, 0x7d2e46, 0x3e678f, 0x165451];
const silver = [0xb7aea4, 0x847470, 0x67605d, 0x484544, 0xcebfaa];
const eyes = [0x85563b, 0x658697, 0x875d36, 0x788563, 0x6c4325, 0x546674];
const shirts = [0xd3e2f2, 0xfaf6ed, 0xe7e4ef, 0xeddcd5, 0xdae6e7];
const TAU = Math.PI * 2;

// Split the old twelve-triangle contact spot between the shoes. Contract
// it on the swing leg and shift the centre toward the loaded heel or toe.
// A stationary pair keeps its instance slots until the visible set changes.
function contacts(root, people) {
  const geo = new T.CircleGeometry(1, 6, Math.PI / 2).rotateX(-Math.PI / 2);
  const color = new Float32Array(geo.attributes.position.count * 4);
  color[3] = 0.52;
  geo.setAttribute("color", new T.BufferAttribute(color, 4));
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    toneMapped: false,
  });
  const shade = new T.InstancedMesh(geo, mat, people.length * 2);
  shade.frustumCulled = false;
  shade.name = "Civic foot contact";
  shade.count = 0;
  shade.visible = false;
  shade.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const slots = new Int16Array(people.length).fill(-1);
  const footprint = new T.Matrix4();
  const matrix = new T.Matrix4();
  root.add(shade);
  return () => {
    let changed = false,
      pairs = 0;
    for (const person of people) {
      if (!person.contact) continue;
      const slot = pairs++;
      if (!person.mobile && slots[slot] === person.id) continue;
      slots[slot] = person.id;
      const shins = person.shins;
      for (let j = 0; j < 2; j++) {
        const k = j * 12;
        const pitch = shins ? shins[k + 9] : 0;
        const lift = shins ? shins[k + 7] - 0.048 * pitch : 0;
        const z = shins ? shins[k + 11] + 0.048 * shins[k + 10] : 0.048;
        const size = 1 - 0.59 * T.MathUtils.smoothstep(lift, 0, 0.14);
        footprint.makeScale(0.184 * size, 1, 0.268 * size);
        footprint.setPosition(j ? 0.119 : -0.119, 0.004, z + 0.107 * pitch);
        shade.setMatrixAt(
          2 * slot + j,
          matrix.multiplyMatrices(person.matrix, footprint),
        );
      }
      changed = true;
    }
    shade.count = pairs * 2;
    shade.visible = pairs > 0;
    if (changed) shade.instanceMatrix.needsUpdate = true;
  };
}

function place(a, offset) {
  a.matrix
    .makeRotationY(a.yaw)
    .scale(a.scale)
    .setPosition(a.pos.x, a.pos.y - offset.y, a.pos.z);
  a.box.min.set(a.pos.x - 0.54, a.pos.y - 0.02, a.pos.z - 0.54);
  a.box.max.set(a.pos.x + 0.54, a.pos.y + 2.03, a.pos.z + 0.54);
}

// Walk the clear stretch of pavement, check the crossing, turn and leave.
// Integral of the trapezoidal speed profile drives the distance and the
// feet, so the stride survives skipped animation frames and visibility cuts.
function patrol(a, t, p, offset) {
  const { x, z, end, speed, turn, angle } = a.route;
  const ramp = 0.48,
    travel = end / speed + ramp,
    leg = travel + turn;
  const beat = (t + a.seed * 2.481) % (leg * 2),
    returning = beat >= leg;
  const time = returning ? beat - leg : beat;
  const remaining = Math.max(0, travel - time);
  const turnWeight = T.MathUtils.smootherstep(
    time,
    travel + 0.19,
    travel + 1.13,
  );
  const distance =
    time < ramp
      ? (speed * 0.5 * time * time) / ramp
      : remaining < ramp
        ? end - (speed * 0.5 * remaining * remaining) / ramp
        : speed * (time - 0.5 * ramp);
  const along = returning ? end - distance : distance;
  a.walk = Math.min(1, time / ramp, remaining / ramp);
  // Look along the next leg before pivoting, then settle into the new stride.
  a.turnGaze =
    (returning ? -1 : 1) *
    T.MathUtils.smoothstep(time, travel - 0.34, travel + 0.18) *
    (1 - T.MathUtils.smoothstep(time, travel + 0.58, travel + 1.09));
  a.phase = (distance * TAU) / (1.24 * a.scale.z);
  a.yaw = angle + Math.PI * (returning ? 1 - turnWeight : turnWeight);
  a.pos.set(x + a.route.dx * along, offset.y + a.floor, z + a.route.dz * along);
  const dx = p.x - a.pos.x,
    dz = p.z - a.pos.z;
  const d2 = dx * dx + dz * dz;
  a.gaze =
    d2 < 9
      ? 0.41 *
        Math.sin(Math.atan2(dx, dz) - a.yaw) *
        (1 - T.MathUtils.smoothstep(d2, 1, 9))
      : 0;
  place(a, offset);
}

export function civicCast(parent, instrument, camera, blockers) {
  const offset = parent.position;
  const root = new T.Group();
  root.name = "Capitol and Exchange staff";
  parent.add(root);
  const people = [];
  function add(
    role,
    seed,
    x,
    z,
    yaw,
    y,
    inside = false,
    pair = seed,
    reply = false,
  ) {
    const height =
      0.944 +
      0.084 * (0.5 + 0.5 * Math.cos(seed * 4.38)) +
      (role === "security" ? 0.017 : 0);
    const width =
      height * (0.945 + 0.121 * (0.5 + 0.5 * Math.sin(6.91 * seed)));
    const coat = uniforms[role][seed % uniforms[role].length];
    const market = role === "trader" || role === "broker";
    const wardrobe = {
      3: coat,
      4: market ? (seed % 2 ? 0x292d37 : 0x202c45) : coat,
      5: ties[seed % ties.length],
      6: shirts[(seed * 3 + (market ? 1 : 0)) % shirts.length],
      16: eyes[(seed + (market ? 2 : 0)) % eyes.length],
    };
    if (role === "security") {
      wardrobe[4] = 0x192332;
      wardrobe[5] = 0x101925;
      wardrobe[6] = 0x2c4665;
    }
    if (role === "delegate") wardrobe[2] = silver[seed % silver.length];
    const a = {
      role,
      seed,
      pair,
      reply,
      yaw,
      inside,
      wardrobe,
      // Vary the weave and parting independently of the uniform dye.
      finish: 0.89 + 0.24 * Math.sin(seed * 3.91),
      pos: new T.Vector3(x, y + offset.y, z),
      scale: new T.Vector3(width, height, width),
      box: new T.Box3(),
      matrix: new T.Matrix4(),
      active: true,
      crash: 0,
      walk: 0,
      phase: 0,
      atDesk: false,
      cueRate: actorRate(seed),
      floorCaller: false,
      sellOffStart: Infinity,
      sellOffEnd: -Infinity,
      mobile: false,
    };
    place(a, offset);
    people.push(a);
    return a;
  }
  // Slightly open stances let speakers turn towards passing foot traffic.
  function talk(r1, r2, i, j, x, z, angle, y, inside) {
    const dx = 0.778 * Math.sin(angle),
      dz = 0.778 * Math.cos(angle);
    add(r1, i, x - dx, z - dz, angle - 0.17, y, inside, i);
    add(r2, j, x + dx, z + dz, angle + Math.PI + 0.12, y, inside, i, true);
  }
  function walk(role, seed, x, z, X, Z, speed, turn) {
    const angle = Math.atan2(X - x, Z - z);
    const y = z > -97 ? 0.022 : z > -120 ? 0.023 : 0.016;
    const a = add(role, seed, x, z, angle, y);
    a.floor = y;
    a.mobile = true;
    a.route = {
      x,
      z,
      angle,
      dx: Math.sin(angle),
      dz: Math.cos(angle),
      speed,
      turn,
      end: Math.hypot(X - x, Z - z),
    };
  }
  // Portico and Mall. Leave the centre stair and mission approach open.
  add("security", 18, 96.92, -129.21, 0.37, 0.037);
  add("security", 5, 101.04, -129.23, -0.42, 0.037);
  talk("delegate", "member", 3, 6, 94.12, -125.84, 1.09, 0.016, false);
  talk("member", "delegate", 2, 9, 103.75, -124.07, 2.03, 0.016, false);
  walk("delegate", 22, 85.65, -123.51, 94.79, -123.51, 1.07, 2.91);
  walk("security", 11, 107.67, -124.34, 115.91, -124.34, 1.13, 4.26);
  // Rotunda, Statuary Hall and the House floor. No fixed posts in portals.
  talk("member", "delegate", 8, 16, 96.36, -138.13, 2.68, 0.041, true);
  add("security", 23, 102.18, -139.18, -0.61, 0.041, true);
  talk("delegate", "member", 10, 15, 84.9, -139.16, 1.24, 0.059, true);
  talk("delegate", "member", 7, 1, 114.38, -138.32, 1.82, 0.056, true);
  add("security", 27, 110.23, -139.05, 0.87, 0.056, true);
  // Broad Street and Wall Street. Keep both event routes clear.
  add("security", 12, 99.8, -98.94, 0.45, 0.051);
  add("security", 25, 104.24, -98.92, -0.33, 0.051);
  talk("broker", "trader", 13, 8, 97.21, -96.05, 1.76, 0.022, false);
  talk("trader", "broker", 11, 16, 107.81, -96.23, 1.12, 0.022, false);
  walk("broker", 27, 96.67, -90.41, 106.22, -90.41, 1.22, 1.75);
  walk("security", 4, 92.13, -100.62, 92.13, -107.56, 1.04, 3.63);
  // Use the actual keyboard layout of each octagonal dealing post. The
  // working hands are solved in local space from the same reach and height.
  function station(role, seed, side, face, k) {
    const yaw = face * Math.PI * 0.5;
    const u = Math.cos(yaw),
      v = Math.sin(yaw);
    const across = 0.707 * (k - (face % 2 ? 1 : 0.5)) - 0.046;
    const reach = (face % 2 ? 1.26 : 1.53) + 0.285;
    const a = add(
      role,
      seed,
      102 + side * 4.22 + across * u + reach * v,
      -103.8 - across * v + reach * u,
      yaw + Math.PI,
      0.051,
      true,
    );
    a.atDesk = true;
    // Direct glances toward the next operator around the octagon.
    a.deskSide = face === 0 ? side : -side;
    return a;
  }
  // Track the floor caller even between visible poses. The final order
  // must be allowed to finish when the ticker returns to normal.
  const caller = station("trader", 5, -1, 0, 1);
  caller.floorCaller = true;
  station("broker", 9, -1, 1, 1);
  station("trader", 12, -1, 2, 0);
  station("broker", 7, 1, 0, 0);
  station("trader", 4, 1, 3, 1);
  station("broker", 14, 1, 2, 1);

  const walls = blockers.map(([x, plane, left, right, h]) => ({
    x,
    plane,
    left,
    right,
    y: offset.y,
    top: offset.y + h,
  }));
  // Full cover requires the wall to cross the line to the actor's centre.
  // For each fixed post, keep only the possible walls in each XZ quadrant.
  // Partition once at setup. The exact corner test still decides visibility.
  for (const a of people) {
    if (a.mobile) continue;
    a.sectors = [0, 1, 2, 3].map((q) =>
      walls.filter((w) => {
        const x =
          q & 1
            ? a.pos.x <= (w.x ? w.plane : w.right)
            : a.pos.x >= (w.x ? w.plane : w.left);
        const z =
          q & 2
            ? a.pos.z <= (w.x ? w.right : w.plane)
            : a.pos.z >= (w.x ? w.left : w.plane);
        return x && z;
      }),
    );
  }
  // Wall coverage is independent of view rotation. Keep the answer for
  // fixed posts until the camera translates. Patrols always retest.
  const lastEye = new T.Vector3(NaN, NaN, NaN);
  let revision = 0;
  const hidden = (a, eye) => {
    if (!a.mobile && a.revision === revision) return a.blocked;
    a.revision = revision;
    const sector = (eye.x >= a.pos.x ? 1 : 0) + (eye.z >= a.pos.z ? 2 : 0);
    const candidates = a.mobile ? walls : a.sectors[sector];
    for (let i = 0; i < candidates.length; i++)
      if (covers(candidates[i], eye, a.box)) return (a.blocked = true);
    return (a.blocked = false);
  };
  const draw = ensemble(root, instrument, people, camera, true);
  const ground = contacts(root, people);
  function update(t, p, s, hide, inside = 0) {
    const eye = camera?.position || p;
    if (s.crash > 0) {
      if (caller.sellOffEnd !== Infinity) {
        caller.sellOffStart = t;
        caller.sellOffEnd = Infinity;
      }
    } else if (caller.sellOffEnd === Infinity) caller.sellOffEnd = t;
    root.visible =
      !hide &&
      !s.underground &&
      Math.abs(eye.x - 101) < 60 &&
      Math.abs(eye.z + 118) < 69;
    if (!root.visible) return;
    if (!eye.equals(lastEye)) {
      lastEye.copy(eye);
      revision++;
    }
    const hill = (eye.x - 99) ** 2 + (eye.z + 137) ** 2 < 35 * 35;
    const market = (eye.x - 102) ** 2 + (eye.z + 104) ** 2 < 35 * 35;
    for (const a of people) {
      a.contact = false;
      a.active =
        (!inside || (a.inside && (a.pos.z < -120 ? 1 : 2) === inside)) &&
        (!a.inside || (a.pos.z < -120 ? hill : market));
      // A patrol near an entrance may still be audible behind the player.
      a.crash = s.crash > 0 ? 1 : 0;
      if (
        a.route &&
        (a.active ||
          (a.role === "security" && a.pos.distanceToSquared(p) < 23 ** 2))
      )
        patrol(a, t, p, offset);
    }
    draw(t, p, hidden);
    ground();
  }
  return { root, people, walls, update };
}
