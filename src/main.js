import { loadPlacards } from "./protest.js";
import { loadPeople } from "./crowd.js";
import { loadFleet } from "./fleet.js";
import { loadGardens } from "./gardenMaterials.js";
import {loadArchitecture} from "./architecture.js";
import {resolveWorld} from "./contact.js";
import {adventure, prepareResidences} from "./adventure.js";
import {river} from "./river.js";
import {bridge} from "./bridge.js";
import { airship } from "./airship.js";
import {ballots} from "./ballots.js";
import { palace } from "./palace.js";
import { mushrooms } from "./mushrooms.js";
import {coinTrail} from "./coins.js";
import {KTX2Loader} from "three/addons/loaders/KTX2Loader.js";
import {thomas} from "./thomas.js";
import {mobile, blocked, touchControls} from "./touch.js";
import { meadowWalker } from "./visitor.js";
import { swampSign } from "./sign.js";
import { jointOverlay } from "./joints.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { height, groundMesh, rng, SUN } from "./land.js";
import { setupLights, shared, trackFeet } from "./light.js";
import { loadCloudVolume, atmosphere } from "./atmosphere.js";
import { meadow } from "./meadow.js";
import { woodland, foregroundOak, rocks } from "./trees.js";
import { character, focusHeight } from "./player.js";

const $ = (id) => document.getElementById(id);
const presets = {
  performance: {
    shadow: 768,
    cloud: 46,
    air: 15,
    vol: 0.44,
    grass: 0.34,
    dpr: 0.85,
    samples: 0,
  },
  balanced: {
    shadow: 1536,
    cloud: 84,
    air: 27,
    vol: 0.58,
    grass: 0.72,
    dpr: 1.12,
    samples: 2,
  },
  cinematic: {
    shadow: 2048,
    cloud: 144,
    air: 40,
    vol: 0.76,
    grass: 1.13,
    dpr: 1.55,
    samples: 4,
  },
};
function fillEnv(renderer, scene) {
  const w = 128,
    h = 64,
    buffer = new Float32Array(w * h * 4),
    dir = new T.Vector3();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const lat = ((y + 0.5) / h) * Math.PI - Math.PI / 2,
        lon = ((x + 0.5) / w - 0.5) * Math.PI * 2;
      dir.set(
        Math.cos(lat) * Math.cos(lon),
        Math.sin(lat),
        Math.cos(lat) * Math.sin(lon),
      );
      const sky = Math.max(0, dir.y),
        ground = Math.max(0, -dir.y),
        mu = Math.max(0, dir.dot(SUN));
      buffer.set(
        [
          0.45 + 0.19 * sky - 0.31 * ground + 3.0 * mu ** 45,
          0.48 + 0.26 * sky - 0.3 * ground + 2.1 * mu ** 45,
          0.48 + 0.39 * sky - 0.39 * ground + 1.2 * mu ** 45,
          1,
        ],
        (y * w + x) * 4,
      );
    }
  const data = new T.DataTexture(buffer, w, h, T.RGBAFormat, T.FloatType);
  data.mapping = T.EquirectangularReflectionMapping;
  data.needsUpdate = true;
  const pm = new T.PMREMGenerator(renderer),
    map = pm.fromEquirectangular(data);
  scene.environment = map.texture;
  scene.environmentIntensity = 0.32;
  pm.dispose();
  data.dispose();
}
function pollen(scene) {
  const n = 142,
    r = rng(1962),
    p = new Float32Array(n * 3),
    a = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    p.set([(r() - 0.5) * 13, r() * 4.5, (r() - 0.5) * 13], i * 3);
    a[i] = r();
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(p, 3));
  g.setAttribute("seed", new T.BufferAttribute(a, 1));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: shared.time, hero: shared.hero, cloudMap: shared.cloud },
    vertexShader: `attribute float seed;uniform float uTime;uniform vec3 hero;uniform sampler2D cloudMap;varying float strength;void main(){vec3 p=position;p.xz+=vec2(.11,.037)*uTime;p.xz=mod(p.xz-hero.xz+6.5,13.)-6.5+hero.xz;p.y+=hero.y+sin(uTime*.48+seed*48.)*.3;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((5.+seed*4.)/-mv.z,.65,2.6);float tr=texture2D(cloudMap,(p.xz-vec2(.294,-1.)/.261*p.y+vec2(.10,.035)*uTime)/512.+.5).r;strength=tr*(.23+seed*.53)*smoothstep(.4,1.2,-mv.z);}`,
    fragmentShader: `varying float strength;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(2.2,1.7,.89,strength*(1.-smoothstep(.10,.5,d)));}`,
  });
  const mesh = new T.Points(g, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);
}
async function start() {
  const canvas = $("view"),
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
  renderer.info.autoReset = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.setClearColor(0x000000, 1);
  const gl = renderer.getContext(),
    ext = gl.getExtension("WEBGL_debug_renderer_info"),
    software =
      ext &&
      /swiftshader|llvmpipe|software/i.test(
        gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      );
  // Restricted storage must not block a session on mobile or in an embedded tab.
  function preference(name) {
    try { return localStorage.getItem(name); } catch { return null; }
  }
  let current =
    preference("astra-quality-v1") ||
    (matchMedia("(pointer:coarse)").matches
      ? "performance"
      : software
        ? "balanced"
        : "cinematic");
  if (!presets[current]) current = "balanced";
  let preset = presets[current];
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38, 1, 0.065, 3500);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false);
  const manager = new T.LoadingManager();
  manager.onProgress = (url, loaded, total) => {
    $("progress").style.width = 15 + (68 * loaded) / total + "%";
  };
  const tex = new T.TextureLoader(manager);
  const textures = new Map();
  function texLoad(path,srgb=false,repeat=false){
    const key=[path,srgb,repeat].join("|");
    if(!textures.has(key))textures.set(key,loadTexture(path,srgb,repeat));
    return textures.get(key);
  }
  async function loadTexture(path,srgb,repeat) {
    let t;
    if(path.endsWith(".ktx2")){
      const caps=basis.workerConfig;
      if(caps.astcSupported || caps.bptcSupported || caps.dxtSupported || caps.etc2Supported){
        t=await basis.loadAsync("assets/"+path).catch(()=>null);
      }
      if(!t)t=await tex.loadAsync("assets/"+path.replace(".ktx2","-lite.webp"));
    }else t=await tex.loadAsync("assets/" + path);
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    if (repeat) {
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = 8;
    }
    return t;
  };
  const loader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
  const basis = new KTX2Loader(manager).setTranscoderPath("assets/").setWorkerLimit(2).detectSupport(renderer);
  loader.setKTX2Loader(basis);
  const [
    transmission,
    volume,
    grassColor,
    grassNormal,
    barkColor,
    barkNormal,
    leaf,
    hero,
    macro,
    enemyAsset,
    coinFace, mushroomColor, mushroomRelief,
  ] = await Promise.all([
    texLoad("sun-transmission.png"),
    loadCloudVolume(),
    texLoad("meadow-floor.jpg", true, true),
    texLoad("meadow-normal.jpg", false, true),
    texLoad("oak-bark-color.jpg", true, true),
    texLoad("oak-bark-relief.jpg", false, true),
    texLoad("tree_small_02/textures/tree_small_02_leaves_diff_1k.jpg", true),
    fetch("assets/Character.bin").then(r=>new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()).then(b=>loader.parseAsync(b,"assets/")),
    texLoad("aerial_grass_rock_color.jpg", true, true),
    loader.loadAsync("assets/thomas.glb"),
    texLoad("trump-coin.webp",true),
    texLoad("amanita.webp",true),texLoad("amanita-surface.webp"),loadArchitecture(texLoad,renderer),loadGardens(texLoad),loadFleet(texLoad),loadPeople(texLoad),loadPlacards(texLoad),
  ]);
  shared.macro.value = macro;
  transmission.flipY = false;
  transmission.wrapS = transmission.wrapT = T.RepeatWrapping;
  transmission.needsUpdate = true;
  $("load-text").textContent = "Growing the meadow";
  const { instrument, csm } = setupLights(scene, camera, preset, transmission);
  fillEnv(renderer, scene);
  const terrainMat = instrument(
    new T.MeshStandardMaterial({
      map: grassColor,
      normalMap: grassNormal,
      normalScale: new T.Vector2(0.55, 0.55),
      roughness: 0.93,
      vertexColors: true,
    }),
    "terrain",
  );
  const terrain = groundMesh(scene, terrainMat),
    colliders = [];
  const meadowSystem = meadow(scene, instrument, preset);
  const bark = instrument(
    new T.MeshStandardMaterial({
      vertexColors: true,
      map: barkColor,
      normalMap: barkNormal,
      normalScale: new T.Vector2(1.12, 1.12),
      roughness: 0.91,
    }),
    "branch",
  );
  const oakGrove = foregroundOak(scene, instrument, bark, leaf, colliders);
  const [trees, visitor, royal, fly, updateBridge, water] = await Promise.all([
    woodland(scene, instrument, loader, colliders, camera, bark),
    loader.loadAsync("assets/visitor.glb"),
    palace(scene,loader,texLoad,instrument),
    airship(scene,instrument,texLoad,camera),
    bridge(scene,loader,texLoad,instrument),
    river(scene,texLoad,instrument,csm),
    rocks(scene, instrument, loader, colliders),
    swampSign(scene, instrument, texLoad, colliders),
  ]);
  trees.setLedges(water.ledges);
  basis.dispose();
  const fungi=mushrooms(scene,instrument,mushroomColor,mushroomRelief,colliders,camera);
  colliders.push(...royal.obstacles);
  const boxes=await ballots(scene,instrument,texLoad,camera,colliders,fungi);
  let routeX=0,routeZ=0;
  const routes=[...trees.routeTrees,...fungi.nearby];
  let story;
  const coins=coinTrail(scene,coinFace,colliders,routes,()=>story.game.pickup("gold"));
  const avatar = character(scene, instrument, hero, camera, () => [
    ...colliders,
    ...water.obstacles, ...trees.colliders(), ...fungi.obstacles, ...boxes.obstacles,
  ], (p,recoil)=>{coins.spill(p,recoil,story.game.s.coins);story.game.damage("Thomas filed a complaint",true);});
  const updateVisitor = meadowWalker(scene, instrument, visitor, camera, avatar.root.position, routes);
  const enemy = thomas(scene,instrument,enemyAsset,camera,avatar.root.position,updateVisitor);
  const enemyFeet = trackFeet(enemyAsset.scene,4,.26);
  // Upload texture mip chains before play. The visitor shares the same PBR shader.
  const mat=enemyAsset.scene.getObjectByProperty("isSkinnedMesh",true).material;
  for(const map of new Set([mat.map,mat.normalMap,mat.roughnessMap,mat.metalnessMap])) {
    if(map) renderer.initTexture(map);
  }
  const playerFeet = trackFeet(hero.scene, 0, .32);
  const visitorFeet = trackFeet(visitor.scene, 2, .26);
  function updateGrassContacts(dt) {
    const pos = visitor.scene.parent.position;
    shared.visitorGround.value.set(pos.x,pos.z,updateVisitor.squash.pressure);
    if(enemy.root.visible){
      const p=enemy.root.position;
      shared.enemyGround.value.set(p.x,p.z,enemy.squash.pressure);
      if(enemy.state!=="defeated") enemyFeet(dt,!enemy.squash.active && enemy.state!=="arrival");
    }
    playerFeet(dt,avatar.grounded);
    visitorFeet(dt,!updateVisitor.squash.active);
  }
  updateGrassContacts(1);
  meadowSystem.update(0, 0);
  pollen(scene);
  const post = atmosphere(renderer, camera, csm, volume, transmission, preset, [oakGrove, ...trees.nearbyGroves]);
  let autoScale = 1;
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, preset.dpr) * autoScale);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    csm.updateFrustums();
    post.resize(preset);
  }
  function setQ(q) {
    if (!presets[q]) return;
    current = q;
    preset = presets[q];
    try { localStorage.setItem("astra-quality-v1", q); } catch {}
    autoScale = 1;
    csm.shadowMapSize = preset.shadow;
    for (const l of csm.lights) {
      l.shadow.mapSize.set(preset.shadow, preset.shadow);
      if (l.shadow.map) {
        l.shadow.map.dispose();
        l.shadow.map = null;
      }
    }
    meadowSystem.setQuality(preset);
    meadowSystem.update(avatar.root.position.x, avatar.root.position.z);
    resize();
    showQuality();
    render();
  }
  function showQuality() {
    document
      .querySelectorAll("[data-q]")
      .forEach((el) =>
        el.setAttribute("aria-pressed", String(el.dataset.q === current)),
      );
  }
  addEventListener("resize", () => {
    resize();
    if (story && mobile && paused && !blocked()) render();
  });
  resize();
  showQuality();
  let pressedAt = null,
    wasLocked = false;
  let paused = true,
    t = 0,
    last = performance.now(),
    drag = false,
    sens = Number(preference("astra-sensitivity")) || 1;
  const joints = jointOverlay(avatar.root);
  const prepared = await prepareResidences(scene,instrument,hero,camera);
  story=adventure(scene,instrument,csm,camera,hero,coinFace,avatar,coins,{
    pause(){paused=true;drag=false;pressedAt=null;updateTouch?.clear?.()},
    resume(){canvas.focus();paused=false;last=performance.now();if(!mobile)canvas.requestPointerLock?.()?.catch?.(()=>{})},
    clear(){updateTouch?.clear?.()}
  },prepared);
  const {s}=story.game;
  const ignore=(e)=>paused||blocked()||story.frozen();
  const moveOnly=(dt,actor,v,obs)=>{resolveWorld(actor,v,obs);actor.settle(dt);return false};
  const keys = [
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "ShiftLeft",
    "ShiftRight",
    "Space",
  ];
  addEventListener("keydown", (e) => {
    if (e.defaultPrevented || ignore()) return;
    if (e.code === "KeyJ" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (!e.repeat) joints.toggle();
      return;
    }
    if (!keys.includes(e.code)) return;
    e.preventDefault();
    avatar.input.add(e.code);
    if (e.code === "Space" && !e.repeat) avatar.jump();

  });
  addEventListener("keyup", (e) => avatar.input.delete(e.code));
  addEventListener("blur", () => {
    avatar.release();
    drag = false;
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (ignore()) return;
    canvas.focus();
    drag = true;
    pressedAt = [e.clientX, e.clientY];
    if (document.pointerLockElement !== canvas)
      canvas.setPointerCapture(e.pointerId);

  });
  canvas.addEventListener("pointermove", (e) => {
    if (ignore()) return;
    if (drag || document.pointerLockElement === canvas) {
      avatar.look(e.movementX * 0.0042 * sens, e.movementY * 0.0033 * sens);
    }
  });
  const up = () => {
    drag = false;
  };
  canvas.addEventListener("pointerup", (e) => {
    if (
      e.pointerType === "mouse" &&
      e.button === 0 &&
      pressedAt &&
      Math.hypot(e.clientX - pressedAt[0], e.clientY - pressedAt[1]) < 3 &&
      !paused &&
      document.pointerLockElement !== canvas
    ) {
      try {
        canvas.requestPointerLock?.()?.catch?.(() => {});
      } catch {}
    }
    pressedAt = null;
    up();
  });
  document.addEventListener("pointerlockchange", () => {
    const locked = document.pointerLockElement === canvas;
    if (wasLocked && !locked) avatar.release();
    wasLocked = locked;
  });
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("lostpointercapture", up);
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (ignore()) return;
      e.preventDefault();
      avatar.zoom(e.deltaY * 0.0023);
    },
    { passive: false },
  );
  canvas.oncontextmenu = (e) => e.preventDefault();
  let updateTouch;
  let lastShadow = -1,
    shadowFrame = 0;
  const shadowPosition = new T.Vector3(Infinity, 0, 0),
    shadowRotation = new T.Quaternion();
  function render() {
    royal.update(camera);
    updateBridge(camera,s,t);
    renderer.info.reset();
    shared.time.value = t;
    camera.updateMatrixWorld();
    fly(t);
    csm.update();
    water.update(camera,avatar.root.position,current,canvas.height);
    const moving = enemy.moving || updateVisitor.squash.moving || avatar.state.speed > 0.05 || !avatar.state.grounded;
    const cameraMoved =
      shadowPosition.distanceToSquared(camera.position) > 0.0005 ||
      shadowRotation.angleTo(camera.quaternion) > 0.004;
    const refresh =
      moving || cameraMoved || t < lastShadow || t - lastShadow > 0.11;
    csm.lights.forEach((l, i) => {
      l.shadow.autoUpdate = false;
      l.shadow.needsUpdate =
        !l.shadow.map ||
        (refresh && (i === 0 || cameraMoved || shadowFrame % 3 === 0));
    });
    if (refresh) {
      lastShadow = t;
      shadowFrame++;
      shadowPosition.copy(camera.position);
      shadowRotation.copy(camera.quaternion);
    }
    post.render(
      scene,
      t,
      camera.position.distanceTo(
        avatar.root.position.clone().add(new T.Vector3(0, focusHeight, 0)),
      ), story.weather,
    );
    joints.render(renderer, camera);
  }
  let fps = 0,
    frame = 0,
    acc = 0;
  document.addEventListener("visibilitychange", () => {
    last = performance.now();
    if (document.hidden) story.pauseAmbience();
  });
  function loop(now) {
    requestAnimationFrame(loop);
    let elapsed = Math.max(0, (now - last) / 1000);
    last = now;
    if (paused || blocked() || document.hidden) {
      story.pauseAmbience();
      return;
    }
    const dt = Math.min(elapsed, 0.09);
    updateTouch?.(dt);
    t += dt;
    // Short physics substeps preserve contacts on slow frames.
    const steps = Math.max(1, Math.ceil(dt / 0.022));
    const chase=story.canChase();
    if(!story.frozen()){
      for(let i=0;i<steps;i++) avatar.update(dt/steps,s.underground||s.safe?moveOnly:updateVisitor,Math.min(elapsed,.18)/steps,chase?enemy:null);
    }
    story.frame(dt,t);
    if(!chase)enemy.root.visible=false;
    visitor.scene.parent.visible=!s.underground&&!s.safe;
    const p = avatar.root.position;
    updateGrassContacts(dt);
    shared.hero.value.copy(p);
    terrain(p.x, p.z);
    meadowSystem.update(p.x, p.z);
    trees.update(p.x, p.z);
    fungi.update(p.x,p.z);
    boxes.update(p.x,p.z);
    if((routeX-p.x)**2+(routeZ-p.z)**2>1){
      routes.length=0;
      routes.push(...trees.routeTrees,...fungi.nearby);
      routeX=p.x;routeZ=p.z;
    }

    render();
    acc += elapsed;
    frame++;
    if (frame >= 40) {
      fps = frame / Math.max(0.01, acc);
      if (fps < 45 && autoScale > 0.73) {
        autoScale = Math.max(0.73, autoScale - 0.07);
        resize();
      } else if (fps > 57 && autoScale < 1) {
        autoScale = Math.min(1, autoScale + 0.025);
        resize();
      }
      frame = 0;
      acc = 0;
    }
  }
  $("load-text").textContent = "Lighting the landscape";
  $("progress").style.width = "98%";
  story.prepare();
  await post.prepareRooms(scene);
  terrain(avatar.root.position.x,avatar.root.position.z);
  trees.update(avatar.root.position.x,avatar.root.position.z);
  meadowSystem.update(avatar.root.position.x,avatar.root.position.z);
  render();
  const loading = $("loading");
  loading.classList.add("ready");
  const startButton = $("start-game");
  startButton.hidden = false;
  startButton.addEventListener("click", event => {
    if (blocked()) return;
    loading.remove();
    story.start();
    if (mobile) updateTouch=touchControls(avatar);
    canvas.focus();
    paused = false;
    last = performance.now();
    if (!mobile && event.pointerType === "mouse") {
      try {
        canvas.requestPointerLock?.()?.catch?.(() => {});
      } catch {}
    }
  });
  // Read-only scene telemetry permits verification without changing the simulation.
  window.astra = {
    get status() {
      return {
        ...avatar.state,
        coins:s.coins, campaign:{chapter:s.chapter,phase:s.phase,progress:s.progress,bank:s.bank,carried:story.game.carried(),scrutiny:s.scrutiny,health:s.health,goal:story.game.mission(),underground:s.underground},
        thomas: {state:enemy.state, stomps:enemy.stomps,position:enemy.root.position.toArray()},
        quality: current,
        paused: paused || blocked(),
        fps,
        time: t,
        software,
        triangles: renderer.info.render.triangles,
      };
    },
  };
  last = performance.now();
  requestAnimationFrame(loop);
}
start().catch((err) => {
  console.error(err);
  $("load-text").textContent = "Could not open the meadow. " + err.message;
  $("progress").style.width = "0%";
});
