import * as T from "three";
import { estate } from "./estate.js";
import { washington } from "./dc.js";
import { districts, districtWater } from "./districts.js";
import { installBuildings, refuge } from "./regions.js";
import { campaign } from "./campaign.js";
import { gameUI } from "./interface.js";
import { trail } from "./trail.js";
import { fountainAudio } from "./fountainAudio.js";
import { fleetAudio } from "./fleetAudio.js";
import { civicAudio } from "./civicAudio.js";
import { receptionAudio } from "./receptionAudio.js";
import { protestAudio } from "./protestAudio.js";
import { pursuit } from "./pursuit.js";
import { cue, weatherSystem } from "./weather.js";
import { height } from "./palaceFloor.js";

// Build the large batches on separate loading ticks. A teleport or a saved
// game can reach either residence immediately, including its inner rooms.
export async function prepareResidences(scene, instrument, hero, camera) {
  const yieldFrame = () => new Promise((resolve) => setTimeout(resolve, 0));
  await yieldFrame();
  const home = estate(scene, instrument, hero, camera);
  await yieldFrame();
  const city = washington(scene, instrument, camera);
  await yieldFrame();
  return { home, city };
}

export function adventure(
  scene,
  instrument,
  csm,
  camera,
  hero,
  face,
  avatar,
  coins,
  controls,
  prepared,
) {
  const home = prepared?.home ?? estate(scene, instrument, hero, camera),
    city = prepared?.city ?? washington(scene, instrument, camera),
    world = districts(scene, instrument);
  const P = { ...home.points, ...city.points, ...world.points },
    p = avatar.root.position;
  installBuildings([home, city, world]);
  scene.add(home.vaultRoot);
  const atmosphere = weatherSystem(scene, csm);
  let ui, storage;
  try {
    storage = window.localStorage;
  } catch {}
  function warp(a, yaw = 0) {
    const entrance = a === P.vault;
    avatar.effects.vault = entrance;
    avatar.warp(
      a[0],
      entrance ? home.vaultHeight(...a) : (a[2] ?? height(...a)),
      a[1],
      yaw,
      entrance ? 0.18 : 0.135,
    );
    controls.clear();
  }
  const game = campaign(
    P,
    {
      notify: (...a) => ui.notify(...a),
      clear: () => coins.bank(),
      warp,
      dialog: (name) => ui.open(name),
      fanfare: () => cue("money"),
    },
    storage,
  );
  const { s } = game;
  const water = fountainAudio(city, home);
  const motors = fleetAudio(city, home);
  const crowd = protestAudio();
  const districtSound = civicAudio(city.civic.staff);
  const events = receptionAudio(city.arrivals, home.arrivals);
  const running = pursuit(scene, instrument, game, camera, events.snapshot),
    special = trail(scene, face, game, P);
  ui = gameUI(game, P, avatar, camera, controls);
  const effects = avatar.effects;
  function start() {
    warp(
      s.completed ? P.entrance : s.bank ? P.vaultDoor : P.start,
      s.bank ? Math.PI : 0,
    );
    ui.start();
  }
  function frame(dt, t) {
    if (!s.news && !s.ending && !s.underground) {
      coins.update(p, t, dt);
      if (districtWater(p.x, p.z) && p.y < 0.18 && avatar.grounded) {
        game.damage("Swamp tax");
        s.slow = 0.29;
      }
    }
    game.tick(dt, p);
    effects.dance = s.dance;
    effects.dash = s.dash;
    effects.double = s.bank >= 1e6;
    effects.slow = s.slow;
    effects.immune = s.shield > 0 || !!s.safe || s.grace > 0;
    if (s.ending > 0) {
      const u = T.MathUtils.smoothstep(s.ending, 0, 8);
      camera.position.set(54 + 24 * u, 3 + 42 * u, 83 + 57 * u);
      camera.lookAt(54 + 13 * u, 5 + u * 3, 62 - 52 * u);
      camera.updateMatrixWorld();
    }
    world.update(dt, t, p, s);
    city.update(dt, t, p, s);
    districtSound.update(t, p, camera, s);
    crowd.update(t, p, camera, s);
    home.update(dt, t, p, s);
    events.update(t, p, camera, s);
    motors.update(t, p, camera, s);
    water.update(t, p, camera, s);
    home.vaultRoot.visible = s.underground;
    if (s.underground) home.root.visible = false;
    running.update(dt, t, p, s);
    ui.update(dt);
    special(dt, t, p, ui.goal);
    atmosphere.update(t, p, s);
  }
  function prepare() {
    warp(P.start);
    camera.position.set(66, 6.2, -78);
    camera.lookAt(56, 5.53, -104);
    camera.updateMatrixWorld();
    city.update(0, 0, p, s);
    world.update(0, 0, p, s);
    home.update(0, 0, p, s);
    home.vaultRoot.visible = false;
    running.update(0, 0, p, s);
  }
  return {
    game,
    frame,
    start,
    prepare,
    pauseAmbience() {
      water.stop();
      motors.stop();
      crowd.stop();
      events.stop();
      districtSound.stop();
    },
    weather: atmosphere.weather,
    canChase: () => !s.stun && !s.underground && !refuge(p.x, p.z) && !s.decoy,
    frozen: () => s.news > 0 || s.ending > 0,
  };
}
