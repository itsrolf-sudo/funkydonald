import * as T from "three";
import { shared } from "./light.js";
import { SUN, height, rng, smooth } from "./land.js";
import { BX, BZ } from "./bridgeFloor.js";
import {
  axis,
  waterY,
  radius,
  FX,
  lip,
  impact,
  drop,
  crest,
  headwater,
  end,
} from "./riverbed.js";
import { riverRocks } from "./riverRocks.js";
import { riverAudio } from "./riverAudio.js";
import * as shader from "./riverShaders.js";

function grid(columns, rows, sheets, point) {
  const geom = new T.BufferGeometry(),
    vertices = [],
    coords = [],
    flow = [],
    indices = [];
  for (let k = 0; k < sheets; k++) {
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= columns; i++) {
        const idx = vertices.length / 3;
        const [x, y, z, u, v, a, b, c, d] = point(i / columns, j / rows, k);
        vertices.push(x, y, z);
        coords.push(u, v);
        flow.push(a, b, c, d);
        if (i && j) {
          const prev = idx - columns - 2;
          indices.push(prev, idx - 1, idx, prev, idx, prev + 1);
        }
      }
  }
  geom.setIndex(indices);
  geom.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geom.setAttribute("uv", new T.Float32BufferAttribute(coords, 2));
  geom.setAttribute("reach", new T.Float32BufferAttribute(flow, 4));
  geom.computeBoundingSphere();
  geom.boundingSphere.radius += 0.45;
  return geom;
}

function surface(z0, z1, high, rocks, spring = false) {
  const steps = Math.ceil((z1 - z0) * (high ? 3 : 1));
  let center, width, slope, z, h, local, travel;
  const strip = grid(high ? 38 : 16, steps, 1, (u, v) => {
    if (u === 0) {
      z = z0 + (z1 - z0) * v;
      h = spring ? headwater(z) : waterY(z);
      center = axis(z);
      width = spring ? 5.1 : radius(z) + 1.05;
      slope = axis(z + 0.5) - axis(z - 0.5);
      local = rocks.filter((r) => Math.abs(z - r.z) < r.r + 2.4);
      travel =
        z +
        20 * smooth(-175, -154, z) +
        3 * smooth(-192, -175, z) +
        7 * smooth(-66, -43, z);
    }
    const dx = (2 * u - 1) * width,
      x = center + dx;
    const depth = h - height(x, z);
    let wake = 0;
    for (const rock of local) {
      const dz = z - rock.z,
        offset = Math.max(0, dz) * 0.45;
      const distance =
        Math.hypot(x - rock.x - slope * offset, dz - offset) - rock.r;
      wake = Math.max(wake, 1 - smooth(0, 0.86, distance));
    }
    if (Math.abs(z - BZ) < 6)
      wake = Math.max(wake, smooth(6.72, 7.92, Math.abs(x - BX)));
    const splash = 1 - smooth(0.35, 1, Math.hypot(dx / 7, (z - impact) / 3.72));
    return [
      x,
      h,
      z,
      dx / Math.sqrt(1 + slope * slope),
      travel,
      depth,
      wake,
      slope,
      splash,
    ];
  });
  return strip;
}

function waterfall(high) {
  return grid(high ? 54 : 20, high ? 29 : 15, high ? 4 : 2, (u, v, k) => {
    const seed = k * 0.37,
      x = (2 * u - 1) * (4.13 + 0.31 * k);
    const t = v * 1.021;
    const side = Math.sin(4 * x + seed) + 0.4 * Math.sin(10 * x + 3 * seed);
    const z = lip - 0.19 + (5.25 + 0.43 * side - 0.76 * k) * t - 0.076 * k;
    const y = crest + 0.017 - drop * t * t;
    return [
      FX + x * (1 + 0.102 * t * t) + 0.13 * t * Math.sin(x * 4 + seed),
      y,
      z,
      x,
      t,
      Math.min(u, 1 - u) * 3,
      k === 0 ? 1 : k === 1 ? 0.76 : 0.49,
      seed,
      0,
    ];
  });
}

function spray(material) {
  const random = rng(1653),
    count = 296,
    g = new T.BufferGeometry(),
    p = [],
    attributes = [];
  for (let i = 0; i < count; i++) {
    const splash = random() > 0.47;
    p.push(
      FX + (random() - 0.5) * 10.1,
      waterY(impact) + random() * 0.55,
      impact - random() * 1.55,
    );
    attributes.push(
      random(),
      random() * 2 - 1,
      splash ? 1 : 0,
      (splash ? 1.05 : 0.28) * (1 + random() * 0.47),
    );
  }
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("seed", new T.Float32BufferAttribute(attributes, 4));
  g.computeBoundingSphere();
  g.boundingSphere.radius += 4;
  return new T.Points(g, material);
}

export async function river(scene, texture, instrument, csm) {
  const [flow, bed] = await Promise.all([
    texture("rapids.webp", false, true),
    texture("limestone.webp", true, true),
  ]);
  flow.anisotropy = 2;
  const rocks = riverRocks(scene, instrument, bed),
    sound = riverAudio();
  const uniform = (value) => ({ value }),
    near = csm.lights[0].shadow,
    far = csm.lights[1].shadow;
  const uniforms = {
    flow: uniform(flow),
    clouds: shared.cloud,
    sun: uniform(SUN),
    clock: shared.time,
    hero: shared.hero,
    quality: uniform(1),
    bed: uniform(bed),
    pixels: uniform(900),
    shade: uniform(null),
    wide: uniform(null),
    lightMatrix: uniform(near.matrix),
    wideMatrix: uniform(far.matrix),
  };
  function material(name) {
    const m = new T.ShaderMaterial({
      uniforms,
      vertexShader: shader.common + shader[name + "VS"],
      fragmentShader: shader.common + shader[name + "FS"],
      transparent: true,
      side: T.DoubleSide,
      depthWrite: name === "stream",
    });
    m.name = name;
    m.forceSinglePass = true;
    return m;
  }
  const stream = material("stream"),
    falls = material("cascade"),
    fog = material("mist");
  const sections = [];
  function section(a, b, mat, cutoff) {
    const mesh = new T.Mesh(a, mat);
    mesh.name = mat.name;
    mesh.renderOrder = mat === stream ? 3 : 4;
    scene.add(mesh);
    sections.push({ mesh, a, b, cutoff });
  }
  // Coincident end rows and common current coordinates keep adjacent reaches continuous.
  const splits = [lip + 1, -174, -153, -125, -88, -60, end + 1];
  for (let i = 1; i < splits.length; i++) {
    const start = splits[i - 1],
      stop = splits[i];
    const build = (high) => surface(start, stop, high, rocks.wakes);
    section(build(false), build(true), stream, 205);
  }
  const spring = surface(lip - 13, lip, false, [], true);
  section(spring, spring, stream, 220);
  section(waterfall(false), waterfall(true), falls, 450);
  const mist = spray(fog);
  mist.renderOrder = 5;
  scene.add(mist);
  return {
    obstacles: rocks.obstacles,
    update(camera, player, quality, pixels) {
      const q = quality === "performance" ? 0 : quality === "cinematic" ? 2 : 1;
      rocks.update(camera, player, q);
      uniforms.pixels.value =
        pixels * camera.projectionMatrix.elements[5] * 0.5;
      uniforms.quality.value = q;
      uniforms.shade.value = near.map?.texture || null;
      uniforms.wide.value = far.map?.texture || null;
      for (const { mesh, a, b, cutoff } of sections) {
        const d = a.boundingSphere.distanceToPoint(camera.position);
        mesh.visible = d < cutoff;
        mesh.geometry = d < 34 + q * 18 ? b : a;
      }
      const d = mist.geometry.boundingSphere.distanceToPoint(camera.position);
      mist.visible = d < 110 + 45 * q;
      mist.geometry.setDrawRange(
        0,
        Math.round(
          (q === 0 ? 74 : q === 1 ? 166 : 296) *
            (1 - 0.77 * smooth(12, 105, d)),
        ),
      );
      sound(player, camera);
    },
  };
}
