// Run with node tools/check-campaign.mjs after npm ci.
// Use production geometry, collectible triggers, objective selection, timers,
// collision maps, upgrades, save data and dialogs. Step between locations
// directly, without requiring WebGL, audio, or character assets.
import assert from "node:assert/strict";
import * as T from "three";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { bridge } from "../src/bridge.js";
import { BX, BZ, onSpan } from "../src/bridgeFloor.js";
import { campaign, chapters, rewards } from "../src/campaign.js";
import { washington } from "../src/dc.js";
import { districts } from "../src/districts.js";
import { estate } from "../src/estate.js";
import { trail } from "../src/trail.js";
import { atlas, navigatorFor } from "../src/atlas.js";
import {
  installBuildings,
  walkable,
  obstruction,
  pushOut,
} from "../src/regions.js";
import { height } from "../src/palaceFloor.js";

const scene = new T.Scene(),
  instrument = (material) => material;
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const updateBridge = await bridge(
  scene,
  {
    async loadAsync(path) {
      const file = await readFile(new URL("../dist/" + path, import.meta.url));
      return loader.parseAsync(
        file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
        "",
      );
    },
  },
  () => new T.Texture(),
  instrument,
);
const house = estate(scene, instrument);
const places = [
  house,
  washington(scene, instrument),
  districts(scene, instrument),
];
installBuildings(places);
const P = Object.assign({}, ...places.map((place) => place.points));
const storage = {
  entries: new Map(),
  getItem(key) {
    return this.entries.get(key) ?? null;
  },
  setItem(key, value) {
    this.entries.set(key, value);
  },
};
const pos = new T.Vector3();
let dialog;
const api = {
  notify() {},
  clear() {},
  fanfare() {},
  warp(point) {
    move(point);
  },
  dialog(kind) {
    dialog = kind;
  },
};
const resume = () => campaign(P, api, storage);
const game = resume(),
  { s } = game;
const nav = navigatorFor(P);

// Supply only the 2D tools needed to paint the card textures. World meshes
// above use their native headless paths. All pickup logic runs unchanged.
const noop = () => {};
const context = {
  createLinearGradient: () => ({ addColorStop: noop }),
  fillRect: noop,
  strokeRect: noop,
  fillText: noop,
};
globalThis.document = { createElement: () => ({ getContext: () => context }) };
const collect = trail(scene, new T.Texture(), game, P);
const map = atlas(P);
delete globalThis.document;

function move(point) {
  const [x, z, y] = point;
  const ground = height(x, z);
  const floor = walkable(x, z, s.underground ? -12 : (y ?? ground), ground);
  if (y != null)
    assert(
      Math.abs(y - floor) < 0.01,
      `Surface missing at ${point}, received ${floor}`,
    );
  assert(!obstruction(x, floor + 0.64, z, 0.32), `Blocked target ${point}`);
  pos.set(x, floor, z);
}
function tick(dt = 1 / 60) {
  game.tick(dt, pos);
  updateBridge({ position: pos }, s, s.time);
  for (const place of places) place.update(dt, s.time, pos, s);
  const goal = game.mission().at;
  assert(goal.every(Number.isFinite), "Missing objective coordinates");
  assert(nav(pos, goal).every(Number.isFinite), "Invalid waypoint");
  collect(dt, s.time, pos, goal);
}
function visit(point) {
  move(point);
  tick();
}
function interact(at) {
  if (at) visit(at);
  assert(
    game.interaction(pos),
    `No interaction at ${pos.toArray()}, chapter ${s.chapter}`,
  );
  game.act();
}
function goal(at) {
  assert.deepEqual(game.mission().at, at);
}
function settle(chapter) {
  assert.equal(s.chapter, chapter);
  assert.equal(s.phase, 9);
  goal(P.vaultDoor);
  const before = s.bank;
  assert(game.carried() > 0);
  game.deposit();
  assert.equal(s.bank, before, "Remote deposit allowed");
  interact(P.vaultDoor);
  assert(s.underground);
  assert.equal(s.bank, before, "Automatic deposit on entrance");
  tick();
  assert.equal(s.safe, "Golden vault");
  goal(P.vault);
  interact();
  assert(s.bank > before);
  assert.equal(game.carried(), 0);
  assert.equal(s.chapter, Math.min(chapter + 1, 8));
  const reloaded = resume();
  assert.equal(reloaded.s.bank, s.bank);
  assert.equal(reloaded.s.chapter, s.chapter);
  assert.equal(reloaded.carried(), 0);
  assert.deepEqual(reloaded.s.claims, s.claims);
  if (chapter < 8) {
    assert.equal(s.phase, 0);
    assert.equal(s.progress, 0);
    interact();
    assert(!s.underground);
    assert.equal(pos.x, P.vaultDoor[0]);
    assert.equal(pos.z, P.vaultDoor[1]);
    tick();
    assert.equal(s.safe, "Mar-a-Lago");
  }
  console.log(chapter, chapters[chapter - 1], s.bank);
}

for (const [name, a] of map.locations) assert(a?.every(Number.isFinite), name);
for (const a of [
  ...P.budgets,
  ...P.pads,
  ...P.marketRun,
  ...P.invites,
  ...P.cargo,
  ...P.letters,
  ...P.tees,
])
  move(a);
assert.equal(P.tees.length, 18);
assert.equal(P.holes.length, 18);
assert.equal(P.letters.length, 5);
assert.equal(P.budgets.length, 9);
assert.equal(P.marketRun.length, 6);
assert.equal(P.invites.length, 11);

// Check the indoor turns with a player-sized collider. Every leg follows
// the live waypoint vector rather than teleporting across a wall.
function follow(from, to) {
  const nav = navigatorFor(P);
  const p = new T.Vector3(from[0], height(...from), from[1]);
  for (let i = 0; i < 850; i++) {
    if (Math.hypot(p.x - to[0], p.z - to[1]) < 1.55) return;
    const [x, z] = nav(p, to);
    const dir = new T.Vector3(x - p.x, 0, z - p.z).normalize();
    p.addScaledVector(dir, 0.1);
    pushOut(p, dir, 0.32);
    p.y = height(p.x, p.z);
  }
  assert.fail(`Blocked route from ${from} to ${to} near ${p.toArray()}`);
}
follow(P.start, P.exit);
follow(P.desk, P.market);
follow([49.6, 49], P.vaultDoor);
follow(P.entrance, P.ballroom);
follow(P.ballroom, P.vip);
follow(P.vip, P.vaultDoor);
follow(P.vaultDoor, P.hotel);
follow(P.vaultDoor, P.store);

// Chapter one. Repeated contacts should never duplicate the opening payout.
visit(P.start);
assert.equal(s.safe, "White House");
game.damage("Test");
assert.equal(s.health, 5);
for (let i = 0; i < 5; i++) {
  goal(P.trail[i]);
  visit(P.trail[i]);
  tick();
  assert.equal(s.progress, i + 1);
  assert.equal(s.cash, 10000 * (i + 1));
}
assert.equal(resume().carried(), 0);
settle(1);

// Branch from the first deposit to test death, loss and executive powers
// without changing the main playthrough's difficulty or payout.
{
  const branch = resume();
  const road = new T.Vector3(0, 0, 0);
  branch.tick(0.1, road);
  branch.pickup("brief", "test-brief");
  branch.damage("Punch", true);
  assert.equal(branch.s.cash, 1e7 - 5000);
  assert.equal(branch.s.health, 4);
  branch.damage("Repeat punch", true);
  assert.equal(branch.s.health, 4, "Hit during grace interval");
  for (let i = 0; i < 4; i++) {
    branch.tick(3, road);
    branch.damage("Investigation");
  }
  assert.equal(branch.s.health, 5);
  assert.equal(branch.s.bank, s.bank);
  assert.equal(branch.carried(), 0);
  branch.power(5);
  assert.equal(branch.s.boost, 0, "Unlocked an unaffordable power");
  branch.enact(1);
  branch.tick(4, road);
  branch.damage("Immune");
  assert.equal(branch.s.health, 5);
  branch.enact(4);
  assert(branch.s.radar > 0);
  branch.enact(6);
  assert(branch.s.paper > 0);
  assert(!resume().s.claims.includes("test-brief"));
}

// A crash that reaches zero makes the entire crypto route replayable.
for (let attempt = 0; attempt < 2; attempt++) {
  goal(P.desk);
  interact(P.desk);
  for (const [i, point] of P.marketRun.entries()) {
    goal(point);
    visit(point);
    assert.equal(s.crypto, i + 1);
  }
  assert(s.crash > 0);
  assert.equal(s.phase, 9);
  if (!attempt) {
    tick(s.crash + 0.01);
    assert.equal(s.crypto, 0);
    assert.equal(s.phase, 0);
  }
}
settle(2);
assert(s.bank >= 1e6);

for (const [i, a] of P.invites.entries()) {
  goal(a);
  visit(a);
  assert.equal(s.progress, (i + 1) * 27);
}
goal(P.ballroom);
interact(P.ballroom);
assert.equal(s.guests, 268);
goal(P.vip);
interact(P.vip);
assert.equal(dialog, "vip");
game.deal(dialog, false);
assert.equal(s.guests, 297);
settle(3);
assert.equal(resume().s.guests, 297);
// A detour through the Everglades and the Cayman Islands cannot bypass the vault.
const saved = s.bank;
for (const a of P.pads) visit(a);
assert(s.cash >= 1e7);
interact(P.cayman);
assert.equal(dialog, "offshore");
const loose = s.cash;
game.deal(dialog, false);
assert.equal(s.cash, Math.round(loose * 1.25));
assert.equal(resume().s.bank, saved);
assert.equal(resume().carried(), 0);

for (const point of [P.hotel, P.palm, P.hotel, P.palm]) {
  goal(point);
  interact(point);
  assert(s.auditor > 0);
}
settle(4);

// Tariff containers and tower blocks require height as well as proximity.
goal(P.desk);
interact(P.desk);
assert(s.tariff);
for (const [chapter, course] of [
  [5, P.cargo],
  [6, P.letters],
]) {
  if (chapter === 6) {
    goal(P.dubai);
    interact(P.dubai);
  }
  const [x, z] = course[0];
  pos.set(x, height(x, z), z);
  tick();
  assert.equal(s.progress, 0);
  for (const [i, a] of course.entries()) {
    goal(a);
    visit(a);
    assert.equal(s.progress, i + 1);
    if (chapter === 5 && i === 1) {
      const top = a[2];
      tick(2.2);
      assert(a[2] < top, "Breakaway platform stayed raised");
      tick(2.5);
      assert.equal(a[2], top);
    }
  }
  settle(chapter);
}

// Deliberately miss once. A retry should neither duplicate nor skip a hole.
interact(P.tees[0]);
tick(0.64);
interact();
tick(1.4);
assert.equal(s.progress, 0);
assert(!s.teed);
for (const [i, a] of P.tees.entries()) {
  goal(a);
  interact(a);
  tick(0.05);
  interact();
  assert(s.shot > 0);
  tick(1.4);
  assert.equal(s.progress, i + 1);
}
settle(7);

goal(P.capitol);
interact(P.capitol);
tick();
assert.equal(s.scrutiny, 6);
interact(P.vaultDoor);
assert(!s.underground, "Skipped audit seals");
assert(onSpan(BX, BZ));
for (const x of [-34, -70]) {
  const seal = game.mission().at;
  assert.equal(seal[0], x);
  assert.equal(seal[1], -146);
  visit(seal);
  assert(onSpan(x, BZ));
  assert(!onSpan(BX, BZ));
}
settle(8);
assert.equal(s.bank, 1e12);
assert(s.completed && s.ending > 0 && !s.underground);
assert(resume().s.completed);
assert.equal(game.approval(), 3);
for (const [bank] of rewards) {
  house.update(0, 0, pos, { bank });
  assert(house.vaultHeight(...P.vault) === -12);
  assert(house.vaultHeight(54, 62) > -12);
}
game.newTerm();
const fresh = resume();
assert.equal(fresh.s.term, 2);
assert.equal(fresh.s.bank, 0);
assert.equal(fresh.s.chapter, 1);
assert.equal(fresh.s.completed, false);
assert.deepEqual(fresh.s.claims, []);
console.log("All chapter transitions, deposits and the new term passed.");
