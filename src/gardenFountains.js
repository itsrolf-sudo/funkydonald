// Local models have a radius of one. Reuse each pair of geometry buffers across
// matching courts. Only the opaque stone casts a shadow, and only up close.
import * as T from "three";
import { reflectionGLSL, reflections } from "./roomReflections.js";
import { architecturalMaterial, residenceNight } from "./architecture.js";
import { waterline, impact, jets, motion, flowing } from "./fountainCues.js";
import { gardenPlan } from "./gardenPlan.js";

const tau = Math.PI * 2;
const cream = 0xe9d4ae,
  travertine = 0xc6ad8a,
  wet = 0x7a7763,
  bright = 0xffedcf,
  gold = 0xe6a238,
  glaze = 0x1e7180;
const compact = (a) =>
  new T.Int16BufferAttribute(
    a.map((v) => Math.round(32767 * v)),
    3,
    true,
  );

// All basin vertices and spray parameters live in a compact local frame.
// Half precision keeps submillimetre detail around the waterline.
const local = (a) =>
  new T.Float16BufferAttribute(
    a.map((v) => T.DataUtils.toHalfFloat(v)),
    3,
  );

function stone(tiers, level) {
  const near = level === 0,
    far = level === 2;
  const p = [],
    n = [],
    color = [],
    index = [],
    finish = [];
  const c = new T.Color();
  // Radius, elevation, facing material and cavity shading. The separate
  // sections keep the moulding highlights sharp along the lip and steps.
  function lathe(points, count, reed = 0) {
    for (let i = 1; i < points.length; i++) {
      const [r0, h0, , t0 = 1] = points[i - 1],
        [r1, h1, pigment = cream, t1 = 1, cap = false] = points[i];
      const mat = pigment === gold ? 8 : pigment === travertine ? 4 : 2;
      const scale = 1 / Math.hypot(h1 - h0, r1 - r0);
      const horizontal = (h1 - h0) * scale,
        vertical = (r0 - r1) * scale;
      const base = finish.length;
      // Cut-stone voussoirs take slightly different mineral hues.
      // The coastal frieze alternates ivory glaze and cobalt lozenges.
      const band = pigment === glaze;
      // Alternating limestone keystones along the coping and a dark
      // green patinated reveal below the brass edging in Washington.
      const apron = near && !coastal && h1 === 0.157;
      const crest = near && r1 === 0.99 && h1 === 0.221;
      // Flutes turn the normal as the radius falls and rises. A narrow
      // lobed underside emerges in alternating light and shade.
      const lobed = reed > 0 && r1 > 0.106;
      const taper = lobed ? 0.31 : 0;
      c.setHex(pigment);
      for (let j = 0; j < count; j++) {
        const a = (tau * j) / count,
          x = Math.cos(a),
          z = Math.sin(a);
        const ridge = j % 2 === 0 ? 1 : 1 - reed;
        const stoneTone = cap
          ? 0.915 + 0.05 * Math.cos(3 * a + 1.31) + 0.034 * Math.sin(j * 2.41)
          : 1;
        const cut = j % 2 === 0 ? 1 : -1;
        for (let k = 0; k < 2; k++) {
          const r = (k ? r1 : r0) * ridge,
            ao =
              (k ? t1 : t0) * ridge * stoneTone * (lobed && cut < 0 ? 0.77 : 1);
          if (band)
            c.setHex((k + j) % 2 ? 0x12435e : j % 4 < 2 ? 0x2b9997 : 0xffe3a3);
          if (apron) c.setHex((j + k) % 2 ? 0x30483f : 0xc0a172);
          if (crest) c.setHex(k ? bright : coastal ? 0x9d6543 : 0xa49073);
          // The blue frieze is recessed below a rounded fillet.
          // Flared spill bowls alternate between wide lobes and narrow
          // valleys, with each adjoining course meeting at one height.
          let y = k ? h1 : h0;
          if (reed > 0 && near && r > 0.183 && cut < 0)
            y -= Math.min(0.008, (r - 0.183) * 0.082);
          p.push(x * r, y, z * r);
          // A second gilded highlight on the scalloped undercut.
          const relief = (band || apron ? 0.257 : taper) * cut * (k ? 0.71 : 1);
          const q = 1 / Math.sqrt(1 + relief * relief);
          n.push(
            (x * horizontal + z * relief) * q,
            vertical * q,
            (z * horizontal - x * relief) * q,
          );
          finish.push(mat);
          color.push(c.r * ao, c.g * ao, c.b * ao);
        }
        const u = base + 2 * j,
          v = base + 2 * ((j + 1) % count);
        // Stitch opposed diagonals into a repeated chevron. The pole of
        // the bronze crown uses one triangle per segment rather than two.
        if ((band || apron) && j % 2 === 0)
          index.push(u, u + 1, v + 1, u, v + 1, v);
        else {
          index.push(u, u + 1, v);
          if (r1 > 0) index.push(v, u + 1, v + 1);
        }
      }
    }
  }
  const round = near ? 32 : far ? 12 : 18;
  const coastal = tiers > 1;
  const cut = near ? 14 : far ? 8 : 10;
  lathe(
    near
      ? [
          [0.986, -0.016, 0, 0.38],
          [1, 0.037, travertine, 0.76],
          [0.982, 0.052, bright, 1],
          [0.948, 0.064, wet, 0.49],
          [0.943, 0.157, coastal ? glaze : travertine, 0.95],
          [0.966, 0.171, gold, 0.95],
          [0.99, 0.189, travertine, 0.67],
          [0.99, 0.221, cream, 1],
          [0.978, 0.234, bright],
          [0.894, 0.234, cream, 1, true],
          [0.881, 0.22, bright],
          [0.87, 0.059, wet, 0.43],
        ]
      : [
          [1, -0.014, 0, 0.48],
          [0.98, 0.052, travertine, 0.71],
          [0.945, 0.16, coastal ? 0x91b6aa : cream, 0.87],
          [0.99, 0.198, travertine],
          [0.976, 0.234, bright],
          [0.88, 0.234, cream],
          [0.87, 0.062, wet],
        ],
    round,
  );
  // Visible bed when Washington shuts down its fountains.
  if (tiers === 1 || far)
    lathe(
      [
        [0.87, 0.062, 0, 0.51],
        [0.095, 0.062, wet, 0.33],
      ],
      round,
    );
  const step = tiers === 2 ? 0.283 : 0.222;
  const bowls = [];
  let h = waterline;
  // Broad, low water table on Pennsylvania Avenue. The bronze
  // nozzles stay visible in the empty basin after a campaign cut.
  if (tiers === 1) {
    lathe(
      [
        [0.172, 0.04],
        [0.144, 0.183, wet],
        [0.114, 0.202, travertine],
        [0.089, 0.208, gold],
        [0.068, 0.245, wet],
        [0.038, 0.266, gold],
        [0, 0.251, wet],
      ],
      near ? 12 : 8,
    );
  }
  for (let i = 0; tiers > 1 && i < tiers; i++) {
    const r = 0.395 - 0.092 * i;
    const y = h + step;
    bowls.push([r, y]);
    if (near) {
      lathe(
        [
          [i === 0 ? 0.215 : 0.117, i === 0 ? 0.04 : h - 0.026, 0, 0.48],
          [0.157, h + 0.031, travertine, 0.79],
          [0.113, h + 0.054, gold, 0.85],
          [0.068, h + step * 0.46, cream, 0.52],
          [0.114, y - 0.083, travertine, 0.65],
          [r * 0.71, y - 0.069, bright, 0.93],
          [r, y - 0.028, gold],
          [r, y, bright],
          [r * 0.87, y + 0.001, cream],
          [0.069, y - 0.018, wet, 0.71],
        ],
        cut,
        0.093,
      );
    } else {
      lathe(
        [
          [0.153, i === 0 ? 0.04 : h - 0.023, 0, 0.63],
          [0.086, y - 0.078, cream, 0.75],
          [r, y - 0.024, travertine],
          [r, y, bright],
          [0.069, y - 0.018, wet, 0.72],
        ],
        cut,
      );
    }
    h = y;
  }
  if (tiers > 1)
    lathe(
      near
        ? [
            [0.082, h - 0.024, 0, 0.6],
            [0.093, h + 0.016, gold],
            [0.056, h + 0.034, cream, 0.64],
            [0.081, h + 0.08, cream],
            [0.055, h + 0.117, bright],
            [0.052, h + 0.14, gold],
            [0.032, h + 0.154, gold],
            [0, h + 0.191, gold],
          ]
        : [
            [0.082, h - 0.021],
            [0.079, h + 0.099, cream],
            [0, h + 0.184, gold],
          ],
      near ? 10 : 8,
      0.063,
    );

  const g = new T.BufferGeometry();
  g.setAttribute("position", local(p));
  g.setAttribute("normal", compact(n));
  g.setAttribute(
    "color",
    new T.Uint8BufferAttribute(
      color.map((v) => Math.round(v * 255)),
      3,
      true,
    ),
  );
  g.setAttribute("finish", new T.Uint8BufferAttribute(finish, 1));
  g.setIndex(index);
  g.computeBoundingSphere();
  return { g, top: tiers === 1 ? 0.253 : h + 0.134, bowls };
}

// All pools, jets, overflow and airborne beads in one draw. The two
// parameters after type encode the stream coordinate and phase.
function basin(top, level, bowls) {
  const near = level === 0;
  const p = [],
    n = [],
    flow = [],
    index = [];
  function put(x, y, z, nx, ny, nz, type, u, v) {
    p.push(x, y, z);
    n.push(nx, ny, nz);
    flow.push(type, u, v);
  }
  function disk(r, y, count) {
    const first = p.length / 3;
    // The disk radius occupies a spare flow component on flat water.
    // It lets each spill bowl shade its own shallow rim.
    put(0, y, 0, 0, 1, 0, 0, r, 0);
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count;
      put(r * Math.cos(a), y, r * Math.sin(a), 0, 1, 0, 0, r, 0);
      index.push(first, first + 1 + ((i + 1) % count), first + i + 1);
    }
  }
  disk(0.901, waterline, near ? 28 : 18);
  if (near) for (const [r, y] of bowls) disk(0.87 * r, y - 0.002, 14);
  // Accelerating parabolas. Parallel tangent frames give even highlights
  // around each stream and keep the short overflows attached to the bowls.
  function arch(
    a,
    start,
    r0,
    r1,
    lift,
    radius,
    steps,
    sides,
    end = waterline,
    plume = false,
  ) {
    const base = p.length / 3,
      x = Math.cos(a),
      z = Math.sin(a);
    for (let k = 0; k <= steps; k++) {
      const u = k / steps,
        r = r0 + (r1 - r0) * u;
      const y = start + (end - 0.012 - start) * u + lift * u * (1 - u);
      const dy = end - 0.012 - start + lift * (1 - 2 * u),
        dr = r1 - r0;
      const speed = Math.hypot(dr, dy);
      const width = radius / Math.sqrt(0.36 + speed);
      for (let j = 0; j < sides; j++) {
        const b = (j * tau) / sides;
        const tilt = Math.cos(b) / speed;
        const nx = tilt * x * dy - z * Math.sin(b),
          ny = -tilt * dr,
          nz = tilt * z * dy + x * Math.sin(b);
        put(
          x * r + nx * width,
          y + ny * width,
          z * r + nz * width,
          nx,
          ny,
          nz,
          plume ? 1.25 : 1,
          u,
          a,
        );
        if (k === steps) continue;
        const f = base + k * sides + j,
          g = base + k * sides + ((j + 1) % sides);
        index.push(f, f + sides, g, g, f + sides, g + sides);
      }
    }
  }
  for (const [i, { angle, x, z, beads }] of jets.entries()) {
    // A tall irregular column, with fine aerated falls converging on
    // the centre and eight low jets landing at the existing sound cues.
    if (!bowls.length) {
      const t = i * 2.39996;
      arch(
        t,
        top,
        0.021,
        0.118 + 0.142 * (i % 3) * 0.5,
        4.37 - 0.96 * (i % 3),
        0.036,
        near ? 8 : 5,
        3,
        waterline,
        true,
      );
      if (near) arch(angle, top, 0.032, impact, 0.91, 0.012, 6, 3);
    } else
      arch(
        angle,
        top,
        0.032,
        impact,
        1.69 + (top - 0.769) * 1.4,
        0.017,
        near ? 10 : 5,
        near ? 4 : 3,
      );
    if (!near) continue;
    for (let j = 0; j < bowls.length; j++) {
      if (j > 0 && (i + j) % 2 === 0) continue;
      const [r, y] = bowls[j];
      const lower = j === 0 ? waterline : bowls[j - 1][1];
      // Upper spills land just inside the lower lip, while the final
      // curtain drops directly onto the main pool's annular foam field.
      const landing = j === 0 ? r + 0.116 : bowls[j - 1][0] * 0.914;
      arch(
        angle + tau / 16,
        y + 0.001,
        r * 0.931,
        landing,
        y - lower + 0.183,
        0.012,
        4,
        3,
        lower,
      );
    }
    for (const { phase, radius, direction } of beads) {
      const base = p.length / 3;
      for (const [u, v, w] of [
        [1, 1, 1],
        [1, -1, -1],
        [-1, 1, -1],
        [-1, -1, 1],
      ]) {
        put(
          x + radius * u,
          waterline + radius * v * 1.45,
          z + radius * w,
          u * 0.577,
          v * 0.577,
          w * 0.577,
          2,
          phase,
          direction,
        );
      }
      for (const f of [0, 1, 2, 2, 1, 3, 0, 2, 3, 0, 3, 1])
        index.push(base + f);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", local(p));
  g.setAttribute("normal", compact(n));
  g.setAttribute("flow", local(flow));
  g.setIndex(index);
  g.computeBoundingSphere();
  g.boundingSphere.radius += 0.18;
  return g;
}

const flowMotion = `
  vFlow=flow;
  localPool=position.xz;
  if(flow.x>1.5){
    float f=fract(worldTime*(${motion.rate}+flow.y*${motion.variation})+flow.y*${motion.stagger.toFixed(1)}+modelMatrix[3].x*${motion.position});
    transformed.y+=f*(1.-f)*(.22+.39*flow.y);
    transformed.xz+=vec2(cos(flow.z),sin(flow.z))*(.012+.124*f);
  }else if(flow.x>.5){
    float pressure=sin(flow.y*${motion.wave.toFixed(1)}-worldTime*${motion.speed.toFixed(1)}+flow.z);
    float mist=step(1.12,flow.x);
    float fall=flow.y*(1.-flow.y)*4.;
    transformed+=normal*(pressure*(.0027+.011*mist)*fall);
    transformed.y+=(.014+.038*mist)*sin(worldTime*3.7+flow.z*7.)*fall;
    transformed.xz+=mist*fall*vec2(.026*sin(pressure*2.+flow.z),.023*cos(flow.z+worldTime*3.));
  }
`;

const ripples = `
  vec3 eyeDir=normalize(vViewPosition);
  if(vFlow.x<.5){
    float radius=length(localPool);
    float a=atan(localPool.y,localPool.x+.00001);
    float sector=(fract(a*1.2732395+.5)-.5)*.785398;
    vec2 dp=vec2(radius-${impact},sector*${impact});
    float dist=length(dp);
    vec2 swell=texture2D(meadowMacro,localPool*.49+worldTime*vec2(.022,-.038)).xy;
    vec2 chop=texture2D(meadowMacro,localPool*.89+worldTime*vec2(-.047,.013)).yx;
    vec2 slope=(swell+chop-vec2(.54,.55))*.32;
    float foam=(1.-smoothstep(.018,.129,dist+.115*slope.x));
    float inner=vSite.z<0.?.197:.507;
    float froth=1.-smoothstep(.01,.099,abs(radius-inner+.26*slope.y));
    foam=max(foam,froth*(.53+.39*smoothstep(.04,.25,swell.x)));
    // Reuse the two surface normal samples to break the foam into
    // feathery striations and carry the ripple from each impact outward.
    float bubbles=smoothstep(.097,.384,swell.x*.61+chop.x*.7);
    foam*=.446+.554*bubbles;
    float ring=cos(dist*113.-worldTime*10.+slope.y*8.);
    float pattern=sin(53.*radius+worldTime*8.);
    // Resolve ripples about the actual nozzle impact instead of
    // offsetting both axes identically along the world diagonal.
    vec2 outward=localPool/max(.0001,radius);
    vec2 tangent=vec2(-outward.y,outward.x);
    vec2 wake=(outward*dp.x+tangent*dp.y)/max(.024,dist);
    slope+=outward*pattern*.036+wake*ring*.087*max(.0,1.-dist*2.);
    normal=normalize(normal + mat3(viewMatrix)*vec3(slope.x,0.,slope.y));
    vec3 reflected=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
    float facing=clamp(dot(normal,eyeDir),0.,1.);
    float fresnel=.05+.87*pow(1.-facing,4.);
    vec3 horizon=galleryLight(vSite,reflected,.13+.18*foam,false);
    horizon+=vec3(.09,.184,.265)*smoothstep(.01,.46,reflected.y)*(1.-dusk);
    float glint=pow(max(0.,dot(reflected,normalize(vec3(.294,.261,-1.)))),220.);
    float caustic=1.-smoothstep(.012,.204,abs(swell.x-chop.y+.109*pattern));
    caustic*=.48+.52*bubbles;
    float lip=radius/max(vFlow.y,.01);
    float rim=1.-smoothstep(.895,.998,lip);
    float bowl=1.-step(.5,vFlow.y);
    // Light transmitted through the shell of each tier. Let the spill
    // brighten at the rim and keep the pool beneath the stand shaded.
    float shelf=smoothstep(.82,.964,lip);
    foam=max(foam,bowl*shelf*(.244+.477*bubbles));
    vec3 turquoise=mix(vSite.z<0.?vec3(.039,.133,.137):vec3(.016,.157,.173),
      vec3(.11,.416,.394),caustic);
    turquoise*=.66+.34*smoothstep(.082,.349,lip);
    turquoise+=vec3(.135,.145,.089)*(bowl*.66+shelf*.39);
    // The dark blue band below the coping refracts with each wave.
    float tileRow=smoothstep(.735,.799,radius+slope.x*.143);
    vec2 tile=vec2(a*12.73,radius*14.)+slope*.52;
    float grout=smoothstep(.42,.5,max(abs(fract(tile.x)-.5),abs(fract(tile.y)-.5)));
    turquoise=mix(turquoise,vec3(.015,.112,.186)+grout*.171,tileRow);
    foam=max(foam,(1.-bowl)*.327*bubbles*smoothstep(.854,.87,radius+slope.x*.145));
    diffuseColor.rgb=mix(turquoise,vec3(.74,.88,.82),foam)*(.36+.64*rim)*(1.-.63*fresnel);
    totalEmissiveRadiance+=fresnel*horizon*.84+vec3(2.2,1.64,.81)*glint*sunlightAt(vSite)
      +vec3(.07,.43,.44)*(.11+.72*dusk)*(foam+.32*caustic+.48*radius);
    roughnessFactor=.155+.31*foam;
  }else{
    float pulse=sin(vFlow.y*91.-worldTime*25.+vFlow.z*4.)*.5+.5;
    float shine=1.-abs(dot(normal,eyeDir));
    vec3 skyRay=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
    float spark=pow(max(0.,dot(skyRay,normalize(vec3(.294,.261,-1.)))),32.);
    totalEmissiveRadiance+=vec3(2.71,2.26,1.482)*spark*(1.-dusk)*(.83+.17*pulse);
    float bead=smoothstep(1.3,1.8,vFlow.x);
    float aeration=clamp(vFlow.y*vFlow.y+.3*bead,0.,1.);
    diffuseColor.rgb=mix(vec3(.112,.319,.386),vec3(.77,.899,.962),.4*pulse+.43*aeration+.16*shine);
    totalEmissiveRadiance+=vec3(.22,.48,.64)*(.18+shine*shine*.66+.18*pulse+dusk*.86)
      +vec3(.81,.7,.48)*(.27*bead+pulse*pulse*.24);
    if(vFlow.x>1.13&&vFlow.x<1.4){
      float bubble=texture2D(meadowMacro,vSite.xy*.76-worldTime*vec2(.092,.41)).g;
      float air=smoothstep(.067,.42,bubble+.117*pulse);
      diffuseColor.rgb=mix(vec3(.33,.57,.61),vec3(.945,.974,1.),air);
      totalEmissiveRadiance+=vec3(.38,.36,.31)*air;
    }
    roughnessFactor=.14;
  }
`;

function waterMaterial(instrument) {
  const m = instrument(
    new T.MeshStandardMaterial({ roughness: 0.18 }),
    "fountainWater",
  );
  const setup = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    setup(s, r);
    s.uniforms.dusk = residenceNight;
    s.uniforms.evening = residenceNight;
    s.uniforms.galleriesMap = reflections;
    const fields = "varying vec3 vFlow; varying vec2 localPool;\n";
    s.vertexShader =
      "attribute vec3 flow;\n" +
      fields +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n" + flowMotion,
      );
    s.fragmentShader =
      "uniform float dusk,evening;\n" +
      reflectionGLSL +
      fields +
      s.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\n" + ripples,
      );
  };
  return m;
}

export function gardenFountains(
  parent,
  instrument,
  dc,
  springs = gardenPlan(dc).springs,
) {
  const stoneFinish = architecturalMaterial(instrument, "dcFacade");
  const water = waterMaterial(instrument);
  const stock = new Map();
  const sources = [];
  const items = springs.map(([x, z, r]) => {
    const tiers = dc ? 1 : r > 2 ? 3 : 2;
    if (!stock.has(tiers)) {
      stock.set(
        tiers,
        [0, 1, 2].map((level) => {
          const { g, top, bowls } = stone(tiers, level);
          return {
            stone: g,
            water: level === 2 ? null : basin(top, level, bowls),
          };
        }),
      );
    }
    const lod = stock.get(tiers);
    const base = new T.Mesh(lod[0].stone, stoneFinish),
      stream = new T.Mesh(lod[0].water, water);
    base.name =
      tiers === 1
        ? "Rose garden fountain"
        : tiers === 3
          ? "Coral fountain"
          : "Parterre fountain";
    stream.name = "Pool, jets and spray";
    for (const mesh of [base, stream]) {
      mesh.receiveShadow = true;
      mesh.position.set(x, 0, z);
      mesh.scale.setScalar(r);
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    const center = stream.getWorldPosition(new T.Vector3());
    center.y += waterline * r;
    sources.push({ center, r, tiers, dc });
    return { base, stream, lod, x: center.x, z: center.z, r };
  });
  // The campaign gold conversion changes only the west fountain's packed
  // colours and finish IDs. Keep the original channels to allow a new term.
  let gilded = false;
  function gild(enable) {
    for (const { stone } of stock.get(3)) {
      const { color, finish } = stone.attributes;
      const data = stone.userData;
      if (!data.original)
        data.original = [color.array.slice(), finish.array.slice()];
      const [tints, kinds] = data.original;
      if (enable) {
        finish.array.fill(8);
        for (let i = 0; i < tints.length; i += 3) {
          color.array[i] = tints[i];
          color.array[i + 1] = tints[i] * 0.495;
          color.array[i + 2] = tints[i] * 0.064;
        }
      } else {
        color.array.set(tints);
        finish.array.set(kinds);
      }
      color.needsUpdate = finish.needsUpdate = true;
    }
    gilded = enable;
  }
  function update(t, p, bank) {
    const upgraded = bank >= 1e6;
    if (!dc && gilded !== upgraded && stock.has(3)) gild(upgraded);
    for (const { base, stream, lod, x, z, r } of items) {
      const d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
      base.visible = d2 < 109 ** 2;
      stream.visible = base.visible && d2 < (24 * r) ** 2 && flowing(dc, bank);
      if (!base.visible) continue;
      const level = d2 < (10 * r) ** 2 ? 0 : d2 < (24 * r) ** 2 ? 1 : 2;
      base.geometry = lod[level].stone;
      if (stream.visible) stream.geometry = lod[level].water;
      base.castShadow = level === 0;
    }
  }
  return Object.assign(update, { sources });
}
