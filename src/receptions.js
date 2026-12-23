import * as T from "three";
import { ensemble } from "./crowd.js";
import { covers } from "./landmarkVisibility.js";

// Coordinates are in the local frame of each building. Officers posted at
// the residences have no pursuit or damage state. Keep the player lanes open.
export function reception(parent, instrument, dc, camera) {
  const people = [],
    state = new T.Object3D();
  function post(
    role,
    x,
    z,
    yaw,
    seed,
    y = 0,
    unlock = 0,
    pair = seed,
    reply = false,
  ) {
    state.position.set(x, y, z);
    state.rotation.y = yaw;
    const h =
      0.955 +
      0.072 * (0.5 + 0.5 * Math.sin(6.87 * seed)) +
      (role === "agent" ? 0.02 : role === "gown" ? -0.025 : 0);
    const w = h * (0.954 + 0.105 * (0.5 + 0.5 * Math.sin(seed * 2.83)));
    state.scale.set(w, h, w);
    state.updateMatrix();
    const pos = state.position.clone().add(parent.position);
    const box = new T.Box3().setFromCenterAndSize(
      pos.clone().add(new T.Vector3(0, 1, 0)),
      new T.Vector3(1.45, 2.04, 1.45),
    );
    people.push({
      role,
      seed,
      yaw,
      pos,
      box,
      inside: dc ? z < -99 : Math.abs(z) < 12,
      unlock,
      pair,
      reply,
      matrix: state.matrix.clone(),
      active: false,
    });
  }
  if (dc) {
    // Photographers on the press line face the arrival lane.
    for (let i = 0; i < 4; i++)
      post(
        "press",
        46 + i * 1.54,
        -89 + 0.67 * Math.sin(i * 6),
        2.14 + 0.106 * i,
        5 + i,
      );
    post("press", 47.31, -102.18, 2.14, 19, 0.016);
    post("press", 50.82, -102.18, -2.21, 29, 0.016);
    post("agent", 53.38, -97.85, 0.42, 18, 0.0775);
    post("agent", 58.62, -97.85, -0.38, 15, 0.0775);
    post("agent", 53.54, -108.52, 0.89, 20, 0.039);
    post("agent", 58.46, -108.52, -0.97, 17, 0.039);
    // A reception in the East Room, clear of the cross-hall doorway.
    post("gown", 63.1, -101.09, 1.94, 3, 0.041, 0, 1);
    post("suit", 64.64, -101.49, -1.09, 4, 0.041, 0, 1, true);
    post("suit", 68.06, -101.78, 1.09, 7, 0.041, 0, 3);
    post("gown", 69.48, -101.06, -1.89, 12, 0.041, 0, 3, true);
  } else {
    post("agent", -2.98, 13.27, 0.51, 7);
    post("agent", 2.98, 13.27, -0.47, 19);
    post("agent", -1.96, -14.85, 2.94, 16);
    post("agent", 1.96, -14.85, -2.97, 25);
    post("press", -4.94, 16.58, 2.02, 22);
    post("press", -4.21, 17.15, 2.34, 30);
    post("press", 5.02, 16.95, -2.24, 11);
    // Preserve both campaign gates and the 20+6 representative guests.
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const z = 3.48 * (i - 2),
          j = side === 1 ? 5 + i : i;
        const first = j % 3 === 0 ? "gown" : "suit";
        post(first, side * 3.1, z, side * 1.22, 11 + j, 0.0275, 268, j);
        post(
          first === "suit" ? "gown" : "suit",
          side * 4.79,
          z + 0.63,
          -side * 1.96,
          25 + j,
          0.0275,
          268,
          j,
          true,
        );
      }
    for (let j = 0; j < 3; j++) {
      const x = 8.24 + 1.46 * j;
      post(
        j === 1 ? "suit" : "gown",
        x,
        -8.91,
        0.16,
        34 + j,
        0.041,
        297,
        12 + j,
      );
      post(
        j === 1 ? "gown" : "suit",
        x,
        -7.04,
        Math.PI - 0.19,
        39 + j,
        0.041,
        297,
        12 + j,
        true,
      );
    }
  }
  const offset = parent.position;
  const walls = (
    dc
      ? [
          [0, -117, 40, 72],
          [0, -99, 40, 54.25],
          [0, -99, 57.75, 72],
          [1, 40, -117, -107],
          [1, 72, -117, -107],
          [1, 40, -104, -99],
          [1, 72, -104, -99],
          [1, 52, -104, -99],
          [1, 60, -104, -99],
          [0, -107, 48.57, 54.2],
          [0, -107, 57.8, 63.43],
          [0, -104, 50.07, 54.2],
          [0, -104, 57.8, 64.93],
          [0, -104, 67.07, 72],
        ]
      : [
          [0, 12, -21, -1.75],
          [0, 12, 1.75, 21],
          [0, -12, -21, -6],
          [0, -12, 6, 21],
          [0, -12, -2.85, 2.85],
          [1, -21, -12, 12],
          [1, 21, -12, 12],
          [0, 4, 7, 21],
          [0, -4, 7, 21],
        ]
  ).map(([x, d, l, r]) => ({
    x,
    plane: d + (x ? offset.x : offset.z),
    left: l + (x ? offset.z : offset.x),
    right: r + (x ? offset.z : offset.x),
    y: offset.y - 0.06,
    top: offset.y + 4.38,
  }));
  const hidden = (a, eye) => {
    for (const wall of walls) if (covers(wall, eye, a.box)) return true;
    return false;
  };
  const root = new T.Group();
  root.name = dc ? "White House detail" : "Palm Beach detail";
  parent.add(root);
  const draw = ensemble(root, instrument, people, camera);
  function update(t, p, s) {
    const eye = camera?.position ?? p;
    root.visible =
      !s.underground &&
      (eye.x - (dc ? 56 : 54)) ** 2 + (eye.z - (dc ? -108 : 64)) ** 2 < 86 ** 2;
    if (!root.visible) return;
    for (const a of people) {
      a.active =
        (s.guests || 0) >= a.unlock && !(a.role === "press" && s.mute > 0);
    }
    draw(t, p, hidden);
  }
  return Object.assign(update, { people, walls });
}
