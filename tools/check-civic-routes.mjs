// Run with node tools/check-civic-routes.mjs. No WebGL context or asset downloads.
import assert from "node:assert/strict";
import { Scene, Vector3 } from "three";
import { navigatorFor } from "../src/atlas.js";
import { installBuildings, obstruction, pushOut } from "../src/regions.js";
import { height } from "../src/land.js";
import { washington } from "../src/dc.js";
import { estate } from "../src/estate.js";
import { districts } from "../src/districts.js";

const scene = new Scene();
const places = [estate, washington, districts].map((create) =>
  create(scene, (m) => m),
);
installBuildings(places);
const P = Object.assign({}, ...places.map((a) => a.points));
const radius = 0.32 * 0.82; // player.js collider and contact.js building scale
const player = new Vector3(P.start[0], 2, P.start[1]);
const direction = new Vector3();

// Walk the shipping waypoint field in campaign order. Preserve the destination
// objects since navigatorFor uses their identity to select district exits.
const next = navigatorFor(P);
const goals = [
  [56, -105.4],
  [56, -101.5],
  [56, -95],
  [53, -90],
  [52, -85],
  P.vaultDoor,
  P.desk,
  ...P.marketRun,
  P.vaultDoor,
  P.entrance,
  P.ballroom,
  P.vip,
  P.vaultDoor,
  P.hotel,
  P.palm,
  P.hotel,
  P.vaultDoor,
  P.desk,
  P.port,
  P.vaultDoor,
  P.dubai,
  P.vaultDoor,
  P.tees[0],
  P.vaultDoor,
  P.capitol,
  [-34, -146],
  [-70, -146],
  P.vaultDoor,
];
for (const dest of goals) {
  let steps = 0;
  while (Math.hypot(player.x - dest[0], player.z - dest[1]) >= 0.8) {
    assert(
      ++steps < 3000,
      `Blocked approaching ${dest} near ${player.toArray()}`,
    );
    const [x, z] = next(player, dest);
    direction.set(x - player.x, 0, z - player.z).normalize();
    player.addScaledVector(direction, 0.15);
    player.y = height(player.x, player.z);
    pushOut(player, direction, radius);
  }
}

// Every coin and hidden budget in the two new sites must remain collectible.
const pickups = [
  P.market,
  P.capitol,
  ...P.marketRun,
  ...P.budgets.filter(([x]) => x > 80),
];
for (const [x, z] of pickups) {
  assert(!obstruction(x, 2.68, z, radius), `Pickup obstructed at ${x},${z}`);
}

// Verify the full approach and a continuous body-width lane on the floor,
// including the actual gaps between columns and dealer islands. Check both
// shin and head height so a raised lintel or canopy cannot block the route.
function clearPath(name, ...points) {
  for (let j = 1; j < points.length; j++) {
    const [a, b] = points[j - 1],
      [x, z] = points[j];
    const n = Math.ceil(Math.hypot(x - a, z - b) * 12);
    for (let i = 0; i <= n; i++) {
      const u = a + ((x - a) * i) / n,
        v = b + ((z - b) * i) / n;
      assert(
        Math.abs(height(u, v) - 2) < 0.02,
        `${name} has uneven ground at ${u}, ${v}`,
      );
      for (const y of [2.31, 3.18]) {
        assert(
          !obstruction(u, y, v, 0.31),
          `${name} obstructed at ${u}, ${y}, ${v}`,
        );
      }
    }
  }
}

const rotunda = [99, -137];
clearPath("Capitol portico", [99, -121], P.capitol, rotunda);
clearPath("Statuary Hall", rotunda, [85, -137]);
clearPath("Chamber", rotunda, [113, -137]);
clearPath("Broad Street", [102, -86], P.market, [102, -105.9]);
for (const side of [-1, 1]) {
  const gate = 102 + side * 9.4,
    lane = 102 + side * 6.22;
  clearPath(
    "Exchange side entrance",
    [gate, -104],
    [lane, -104],
    [lane, -101.35],
    [102, -101.35],
  );
}
console.log(
  `${goals.length} campaign waypoints, ${pickups.length} triggers, both Capitol wings and all three Exchange entrances passed.`,
);
