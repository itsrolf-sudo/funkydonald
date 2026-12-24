import { height } from "./palaceFloor.js";
import { axis, radius } from "./riverbed.js";
import { foundations, obstruction } from "./regions.js";
import { distance } from "./campaign.js";
// One breadth-first search when the next indoor destination changes.
// A cached direction field provides a visible waypoint around blind corners.
function route(rect, dest) {
  const x0 = rect[0] - 3,
    z0 = rect[2] - 3,
    w = (rect[1] - x0 + 3) * 2,
    h = (rect[3] - z0 + 3) * 2;
  const index = (x, z) =>
    Math.round((z - z0) * 2) * w + Math.round((x - x0) * 2);
  const X = (i) => x0 + (i % w) * 0.5,
    Z = (i) => z0 + Math.floor(i / w) * 0.5;
  const q = new Int32Array(w * h),
    next = new Int32Array(w * h).fill(-1);
  let i = index(...dest),
    n = 1;
  q[0] = i;
  next[i] = i;
  const directions = [1, -1, w, -w],
    y = rect[4] + 0.65;
  for (let k = 0; k < n; k++) {
    const j = q[k];
    if (!(j % w) || j % w === w - 1 || j < w || j >= w * (h - 1)) continue;
    for (const step of directions) {
      const b = j + step;
      if (next[b] !== -1) continue;
      if (obstruction(X(b), y, Z(b), 0.32)) {
        next[b] = -2;
        continue;
      }
      next[b] = j;
      q[n++] = b;
    }
  }
  return (p) => {
    let j = index(p.x, p.z);
    if (next[j] < 0) {
      let score = Infinity,
        nearest = -1;
      for (const a of [0, 1, -1, w, -w])
        for (const b of [1, -1, w, -w]) {
          const k = j + a + b;
          if (!(next[k] >= 0)) continue;
          const d =
            Math.hypot(X(k) - p.x, Z(k) - p.z) +
            0.12 * Math.hypot(X(k) - dest[0], Z(k) - dest[1]);
          if (d < score) {
            score = d;
            nearest = k;
          }
        }
      if (nearest < 0) return dest;
      j = nearest;
    }
    for (let k = 0; k < 17 && j !== i; k++) {
      const b = next[j];
      if (b < 0) break;
      let clear = true;
      for (let l = 1; l <= k + 1; l++) {
        if (
          obstruction(
            p.x + ((X(b) - p.x) * l) / (k + 1),
            y,
            p.z + ((Z(b) - p.z) * l) / (k + 1),
            0.295,
          )
        ) {
          clear = false;
          break;
        }
      }
      if (!clear) break;
      j = b;
    }
    return j === i || Math.hypot(p.x - X(j), p.z - Z(j)) < 0.46
      ? dest
      : [X(j), Z(j)];
  };
}
export function navigatorFor(P) {
  let cached, key;
  return (p, to) => {
    if (distance(p, to) < 0.77 || p.y < -6) return to;
    let rect;
    if (p.x >= 79 && p.x < 125 && p.z < -82 && p.z > -154) {
      // Both sites now have open doors. Route through actual street gaps
      // instead of following the exchange wall into a trading desk.
      rect = [79, 125, -154, -82, 2];
      if (to[1] > -82) to = [102, -81];
      else if (to[0] < 79) to = to[1] < -123 ? [77, -128] : [78, -105.5];
      else if (to[0] > 125) to = [126, -110];
      else if (to[1] < -154) to = [99, -155];
    } else if (p.x > 34 && p.x < 79 && p.z > -123 && p.z < -82) {
      rect = [33, 80, -124, -81, 2];
      if (to[1] > -81 || to[1] < -124 || to[0] < 33 || to[0] > 80)
        to = to[0] > 82 ? [80, -105.5] : to[0] < 33 ? [33, -105.5] : [52, -81];
    } else if (p.x > 24 && p.x < 82 && p.z > 43 && p.z < 97) {
      rect = [23, 83, 42, 98, 1];
      if (to[1] < 42 || to[1] > 98 || to[0] < 23 || to[0] > 83)
        to =
          to[1] < 42
            ? [49.5, 42]
            : to[1] > 98
              ? [54, 98]
              : to[0] < 23
                ? [23, 79]
                : [83, 79];
    } else if (p.x > 29 && p.x < 87 && p.z > 106 && p.z < 160) {
      rect = [28, 88, 105, 161, 0];
      if (to[1] < 105 || to[1] > 161 || to[0] < 28 || to[0] > 88)
        to = [54, 105];
    } else if (to === P.desk && p.z >= -82) return [52, -85];
    else if (to === P.vaultDoor && p.z <= 43) return [49.6, 49];
    else if ((to === P.vaultDoor || to === P.hotel) && p.z >= 97)
      return [54, 93];
    else return to;
    const id = rect[0] + ":" + to[0] + ":" + to[1];
    if (key !== id) {
      cached = route(rect, to);
      key = id;
    }
    return cached(p);
  };
}
export function atlas(P) {
  const locations = [
    ["Mar-a-Lago", P.vaultDoor],
    ["White House", P.desk],
    ["Capitol Hill", P.capitol],
    ["Wall Street", P.market],
    ["Palm Beach", P.palm],
    ["Trade Port", P.port],
    ["Dubai", P.dubai],
    ["Golf Club", P.tees[0]],
    ["Middle Class", P.suburb],
    ["Everglades", P.pads[0]],
    ["Cayman Is.", P.cayman],
    ["Meadow", [0, 0]],
    ["Falls", [-100, -185]],
    ["Bridge", [-52, -146]],
    ["Throne", [-16, -97]],
    ["Gift shop", P.store],
    ["Hotel", P.hotel],
  ];
  const x = (v) => ((v + 218) / 412) * 100,
    z = (v) => ((v + 222) / 403) * 100;
  const map = document.createElement("canvas");
  map.width = 824;
  map.height = 806;
  let built = false;
  function paint() {
    if (built) return;
    built = true;
    const c = map.getContext("2d");
    c.scale(2, 2);
    c.translate(218, 222);
    for (let a = -218; a < 194; a += 2)
      for (let b = -222; b < 181; b += 2) {
        const v = height(a, b);
        c.fillStyle =
          v > 10
            ? "#d5c293"
            : v > 5
              ? "#b1b875"
              : v > 1
                ? "#9db367"
                : v > -2
                  ? "#82a765"
                  : "#6b9460";
        c.fillRect(a, b, 2, 2);
      }
    c.fillStyle = "#238ba8";
    for (let i = -199; i < -32; i += 0.3)
      c.fillRect(axis(i) - radius(i), i, 2 * radius(i), 1);
    for (const [i, [a, b, k, l]] of foundations.entries()) {
      c.fillStyle =
        i === 7
          ? "#3195ae"
          : i === 4
            ? "#529251"
            : i === 6
              ? "#287987"
              : "#dfce98";
      c.fillRect(a, k, b - a, l - k);
    }
    c.fillStyle = "#2796b6";
    c.fillRect(88, 37, 106, 62);
    c.fillStyle = "#efcf8a";
    c.beginPath();
    c.ellipse(-169, 64, 22, 17, 0, 0, 7);
    c.fill();
    c.fillStyle = "#dfcfaf";
    c.fillRect(-72, -149, 40, 6);
    c.fillStyle = "#ae8759";
    for (let i = 0; i < 6; i++) c.fillRect(-89 + i * 10, 116, 7, 9);
    c.fillRect(33, 52, 42, 24);
    c.fillRect(40, -117, 32, 18);
    c.strokeStyle = "#fff6cc44";
    c.lineWidth = 0.65;
    for (let i = -200; i < 201; i += 40) {
      c.beginPath();
      c.moveTo(i, -222);
      c.lineTo(i, 181);
      c.moveTo(-218, i);
      c.lineTo(194, i);
      c.stroke();
    }
  }
  function draw(container, p, game, chosen) {
    paint();
    container.replaceChildren(map);
    function pin(a, cls, word) {
      const dot = document.createElement("b");
      dot.className = cls;
      dot.style.left = x(a[0]) + "%";
      dot.style.top = z(a[1]) + "%";
      dot.textContent = word;
      container.append(dot);
      return dot;
    }
    locations.forEach(([name, a], i) => {
      if (i >= 15) return;
      const d = pin(
        a,
        "spot" +
          (chosen === a ? " pin" : "") +
          (i === 4 || i === 1 || i === 12 ? " above" : ""),
        name,
      );
      d.dataset.loc = i;
    });
    if (game.s.radar > 0)
      P.budgets.forEach((v, i) => {
        if (!game.s.claims.includes("budget" + i)) pin(v, "loot", "$");
      });
    pin(game.mission().at, "target", "★");
    pin([p.x, p.z], "you", "●");
  }
  return { locations, draw };
}
