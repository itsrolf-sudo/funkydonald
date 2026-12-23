// Walkable satellite districts. Units are metres. Collider centers share the
// world coordinates used for geometry so displaced course markers cannot drift.
import * as T from "three";
import { rng } from "./land.js";
import { shared } from "./light.js";
const pi = Math.PI,
  tau = 2 * pi,
  sin = Math.sin,
  cos = Math.cos;
const brass = 0xe5af48,
  pearl = 0xf7edda,
  marine = 0x1a3850,
  teal = 0x277f86,
  glass = 0x32647c,
  steel = 0x495666,
  red = 0xca3831,
  terracotta = 0xb65328,
  sand = 0xd9bb89,
  dark = 0x262732,
  wood = 0x8c572e;
const lettering = [
  "PALM ROYALE",
  "CUSTOMS",
  "TARIFF LINE",
  "DUTY FREE",
  "MADE OVERSEAS",
  "TRUMP",
  "DUBAI",
  "T",
  "R",
  "U",
  "M",
  "P",
  "TRUMP NATIONAL",
  "CAYMAN TRUST",
  "OFFSHORE",
  "PUBLIC SCHOOL",
  "CLOSED",
  "FAMILY MARKET",
  "MAIN STREET",
  "FOR LEASE",
  "COMMUNITY POOL",
  "BUDGET CUTS",
  "THE EVERGLADES",
  "PRIVATE EQUITY",
  "U.S. MAIL",
  "EXIT",
  "PALM BEACH",
  "MILK  $4",
  "MILK  $8",
  "HELD AT CUSTOMS",
  "ROOMS  $350",
  "ROOMS  $700",
  "DELIVERY DELAYED",
  ...Array.from({ length: 18 }, (_, i) => String(i + 1)),
];
function signs() {
  if (typeof document === "undefined") return new T.Texture();
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 1024;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lettering.forEach((word, i) => {
    const x = ((i % 4) + 0.5) * 512,
      y = (Math.floor(i / 4) + 0.5) * 76;
    ctx.font = "900 67px Arial, sans-serif";
    ctx.save();
    const width = ctx.measureText(word).width;
    ctx.translate(x, y);
    ctx.scale(Math.min(1, 472 / width), 1);
    ctx.fillText(word, 0, 5);
    ctx.restore();
  });
  // Store just the antialiased sign mask. Colour is supplied per vertex.
  const pixels = ctx.getImageData(0, 0, c.width, c.height).data;
  const alpha = new Uint8Array(c.width * c.height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = pixels[4 * i + 3];
  const tex = new T.DataTexture(alpha, c.width, c.height, T.RedFormat);
  tex.flipY = true;
  tex.needsUpdate = true;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  return tex;
}

// Opaque surfaces share a light-aware material. Per-vertex finish selects the
// reflection response. A single tile supplies grain and ripples at two scales.
function surfaces(instrument, rand) {
  const bytes = new Uint8Array(128 * 128);
  for (let i = 0; i < bytes.length; i++) bytes[i] = rand() * 256;
  const grain = new T.DataTexture(bytes, 128, 128, T.RedFormat);
  grain.magFilter = T.LinearFilter;
  grain.minFilter = T.LinearMipMapLinearFilter;
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.generateMipmaps = true;
  grain.needsUpdate = true;
  const decline = { value: 0 };
  function make(kind, extra = {}) {
    const mat = instrument(
      new T.MeshStandardMaterial({ vertexColors: true, ...extra }),
      kind,
    );
    if (kind === "districtSign") {
      const compile = mat.onBeforeCompile;
      mat.onBeforeCompile = (s, r) => {
        compile(s, r);
        s.fragmentShader = s.fragmentShader.replace(
          "#include <alphamap_fragment>",
          "diffuseColor.a*=texture2D(alphaMap,vAlphaMapUv).r;",
        );
      };
      return mat;
    }
    const compile = mat.onBeforeCompile;
    mat.onBeforeCompile = (s, r) => {
      compile(s, r);
      s.uniforms.detailTex = { value: grain };
      s.uniforms.districtTime = shared.time;
      s.uniforms.decline = decline;
      s.vertexShader =
        "attribute float finish;varying float coating;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\ncoating=finish;\n" +
            (kind === "district"
              ? `
     if(finish<-.5)transformed.xz+=vec2(.11,.045)*sin(position.z*1.22+position.x*.59+worldTime*1.8);
   `
              : ""),
        );
      s.fragmentShader =
        "uniform float decline;uniform sampler2D detailTex; uniform float districtTime; varying float coating;\n" +
        s.fragmentShader.replace(
          "#include <normal_fragment_maps>",
          kind === "tidal"
            ? `
   vec2 wuv=vSite.xz*.038;
   float tm=districtTime;
   vec2 wr=vec2(sin(vSite.x*2.+tm*1.4)+sin(vSite.z*2.-tm),sin(vSite.z*4.+tm*2.1)+sin(vSite.x*2.-tm));
   vec2 slope=vec2(texture2D(detailTex,wuv+tm*.018).r,texture2D(detailTex,wuv*.46-tm*.012).r)-.5;
   vec3 ripple=vec3(wr.x,0.,wr.y)*.047+vec3(slope.x,0.,slope.y)*.18;
   normal=normalize(normal+mat3(viewMatrix)*ripple);
   float skim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
   diffuseColor.rgb=mix(diffuseColor.rgb*(.88+.25*slope.y),vec3(.29,.54,.62),skim*.55);
   roughnessFactor=.16; metalnessFactor=.22;
   `
            : `
   float polish=max(coating,0.);
   roughnessFactor=.86-.66*polish;metalnessFactor=polish*.72;
   if(dot(vViewPosition,vViewPosition)<2500.){
     vec2 uvSite=vSite.xz+vec2(.81,-.89)*vSite.y;
     float fleck=texture2D(detailTex,uvSite*.38).r;
     float stain=texture2D(detailTex,uvSite*.021).r;
     diffuseColor.rgb*=1.+(.19*(fleck-.5)+.16*(stain-.5))*(1.-polish);
     if(vSite.z>109.&&vSite.x<0.) {
       float wear=decline*smoothstep(.20,.74,stain+.17*fleck);
       roughnessFactor=mix(roughnessFactor,.94,wear);
       vec3 worn=vec3(dot(diffuseColor.rgb,vec3(.24,.56,.2)))*vec3(.42,.33,.25);
       diffuseColor.rgb=mix(diffuseColor.rgb,worn,wear);
     }
   }
   `,
        );
    };
    return mat;
  }
  return {
    decline,
    body: make("district"),
    water: make("tidal"),
    label: make("districtSign", {
      alphaMap: signs(),
      alphaTest: 0.32,
      side: T.DoubleSide,
    }),
  };
}

// Reuse unit shapes, baking transforms and colours directly into per-zone
// batches. Distant views drop the trim, signage, smaller plants and shadows.
function builder(scene, instrument) {
  const rand = rng(4621),
    mats = surfaces(instrument, rand),
    walls = [],
    platforms = [],
    zones = [],
    simulate = [];
  const shapes = {
    box: new T.BoxGeometry(),
    pole: new T.CylinderGeometry(0.5, 0.5, 1, 10),
    disk: new T.CylinderGeometry(0.5, 0.5, 1, 32),
    crown: new T.CylinderGeometry(0.3, 0.5, 1, 12),
    spike: new T.ConeGeometry(0.5, 1, 10),
    ball: new T.SphereGeometry(0.5, 10, 6),
    bush: new T.IcosahedronGeometry(0.5, 0),
    plane: new T.PlaneGeometry(),
  };
  const pos = new T.Vector3(),
    normal = new T.Vector3(),
    scale = new T.Vector3(),
    q = new T.Quaternion(),
    ang = new T.Euler(),
    color = new T.Color();
  let zone,
    batches,
    tag = "main",
    type = "body",
    pivot = [0, 0, 0];
  const zoneAt = (x, z, range = 165) => {
    batches = {};
    zone = { x, z, range, items: [] };
    zones.push(zone);
  };
  function layer(
    name,
    fn,
    {
      origin = [0, 0, 0],
      visible = null,
      move = null,
      range = 90,
      mat = "body",
    } = {},
  ) {
    const prev = [tag, pivot, type];
    tag = name;
    pivot = origin;
    type = mat;
    fn();
    if (batches[tag]) Object.assign(batches[tag], { visible, move, range });
    else if (batches["labels" + tag])
      Object.assign(batches["labels" + tag], { visible, move, range });
    [tag, pivot, type] = prev;
  }
  function add(
    shape,
    c,
    x,
    y,
    z,
    w,
    h,
    d,
    rx = 0,
    ry = 0,
    rz = 0,
    finish = 0,
    label = -1,
  ) {
    const geom = shapes[shape];
    const key = label >= 0 ? "labels" + tag : tag;
    const b = (batches[key] ??= {
      xyz: [],
      norm: [],
      uv: [],
      color: [],
      coat: [],
      ind: [],
      fine: [],
      type: label >= 0 ? "label" : type,
      pivot,
      range: label >= 0 ? 72 : zone.range,
    });
    const { position: p, normal: n, uv } = geom.attributes,
      base = b.xyz.length / 3;
    q.setFromEuler(ang.set(rx, ry, rz));
    scale.set(w, h, d);
    color.set(c);
    for (let i = 0; i < p.count; i++) {
      pos.fromBufferAttribute(p, i).multiply(scale).applyQuaternion(q);
      normal
        .fromBufferAttribute(n, i)
        .divide(scale)
        .normalize()
        .applyQuaternion(q);
      b.xyz.push(
        x + pos.x - pivot[0],
        y + pos.y - pivot[1],
        z + pos.z - pivot[2],
      );
      b.norm.push(normal.x * 32767, normal.y * 32767, normal.z * 32767);
      const ao = 0.84 + 0.16 * (p.getY(i) + 0.5);
      b.color.push(
        color.r * ao * 65535,
        color.g * ao * 65535,
        color.b * ao * 65535,
      );
      b.coat.push(finish * 127);
      if (label >= 0)
        b.uv.push(
          ((label % 4) + uv.getX(i)) / 4,
          1 - ((Math.floor(label / 4) + 1 - uv.getY(i)) * 76) / 1024,
        );
    }
    // Tiny details and shallow trim are appended last. One draw range
    // per district cuts them at distance without duplicating any vertices.
    const fine =
      tag === "main" &&
      label < 0 &&
      ((w * d * h < 0.08 && Math.max(w, d, h) < 3.8) ||
        (shape === "pole" && w < 0.29) ||
        (shape === "bush" && Math.max(w, d, h) < 0.95));
    const indices = fine ? b.fine : b.ind;
    if (geom.index)
      for (let i = 0; i < geom.index.count; i++)
        indices.push(geom.index.getX(i) + base);
    else for (let i = 0; i < p.count; i++) indices.push(i + base);
  }
  function finish() {
    for (const [name, b] of Object.entries(batches)) {
      const g = new T.BufferGeometry();
      for (const [attr, v, size] of [
        ["position", b.xyz, 3],
        ["normal", b.norm, 3],
        ["finish", b.coat, 1],
        ["color", b.color, 3],
        ["uv", b.uv, 2],
      ]) {
        if (v.length) {
          const A =
            attr === "normal"
              ? T.Int16BufferAttribute
              : attr === "color"
                ? T.Uint16BufferAttribute
                : attr === "finish"
                  ? T.Int8BufferAttribute
                  : T.Float32BufferAttribute;
          g.setAttribute(attr, new A(v, size, A !== T.Float32BufferAttribute));
        }
      }
      g.setIndex(b.ind.concat(b.fine));
      g.computeBoundingSphere();
      const mesh = new T.Mesh(g, mats[b.type]);
      mesh.position.set(...b.pivot);
      mesh.name = "District / " + name;
      mesh.receiveShadow = true;
      mesh.visible = false;
      scene.add(mesh);
      const source = b.type === "label" ? batches[name.slice(6)] || b : b;
      zone.items.push({
        mesh,
        base: b.ind.length,
        trim: b.fine.length,
        range: b.range,
        visible: source?.visible,
        move: source?.move,
        shadow: b.type === "body",
      });
    }
    batches = null;
  }
  function update(dt, t, p, s) {
    mats.decline.value = Math.min(1, Math.log10(1 + (s.bank || 0) / 1e4) / 7);
    for (const fn of simulate) fn(s);
    for (const a of zones) {
      const d = Math.hypot(p.x - a.x, p.z - a.z);
      for (const b of a.items) {
        b.mesh.visible =
          !s.underground && d < b.range && (!b.visible || b.visible(s));
        if (b.mesh.visible) {
          b.mesh.castShadow = b.shadow && d < 52;
          if (b.trim)
            b.mesh.geometry.setDrawRange(0, d > 90 ? b.base : b.base + b.trim);
          if (b.move) b.move(b.mesh, t, s, p);
        }
      }
    }
  }
  const box = (c, ...args) => add("box", c, ...args);
  function post(c, x, z, h, w = 0.1, y = 0, metal = 0.15) {
    add("pole", c, x, y + h / 2, z, w, h, w, 0, 0, 0, metal);
  }
  function block(x, z, w, d, h, y = 0) {
    walls.push({ x, z, w, d, h, y });
  }
  function land(x, z, w, d, top) {
    const tile = { x, z, w, d, top };
    platforms.push(tile);
    return tile;
  }
  function text(word, c, x, y, z, w, h, ry = 0) {
    const i = lettering.indexOf(word);
    if (i < 0) throw Error("Missing district sign " + word);
    add("plane", c, x, y, z, w, h, 1, 0, ry, 0, 0, i);
  }
  function sign(word, c, x, y, z, w, h) {
    box(c, x, y, z, w, h, 0.1);
    box(brass, x, y + h / 2, z, w + 0.06, 0.046, 0.11);
    box(brass, x, y - h / 2, z, w + 0.06, 0.046, 0.11);
    text(word, pearl, x, y, z + 0.055, w * 0.95, h * 0.95);
  }
  function palm(x, z, h) {
    const lean = (rand() - 0.5) * 0.3,
      tx = x - h * sin(lean),
      ty = h * cos(lean);
    add(
      "crown",
      wood,
      x + (tx - x) / 2,
      ty / 2,
      z,
      0.42,
      h + 0.1,
      0.4,
      0,
      0,
      lean,
    );
    for (let n = 0; n < 11; n++) {
      const a = n * 2.4,
        L = h * (0.34 + 0.18 * rand()),
        pitch = 0.22 + rand() * 0.68;
      let X = tx,
        Y = ty,
        Z = z;
      for (let j = 0; j < 4; j++) {
        const e = pitch - j * 0.53,
          l = L * 0.283;
        const dx = cos(e) * cos(a) * l,
          dz = -cos(e) * sin(a) * l,
          dy = sin(e) * l;
        // Thin faceted fronds, arranged in alternating whorls.
        add(
          "bush",
          [0x699838, 0x3f762d, 0x94ac3f][n % 3],
          X + dx / 2,
          Y + dy / 2,
          Z + dz / 2,
          l * 1.63,
          0.13,
          l * (j === 3 ? 0.62 : 1.25),
          0,
          a,
          e,
          -1,
        );
        X += dx;
        Y += dy;
        Z += dz;
      }
    }
    for (let i = -1; i <= 1; i++)
      add(
        "bush",
        0x75502c,
        tx + i * 0.21,
        ty - 0.13,
        z + 0.13,
        0.39,
        0.51,
        0.39,
      );
    block(x, z, 0.34, 0.34, h);
  }
  function shrub(x, z, r, y = 0) {
    for (let j = 0; j < 4; j++)
      add(
        "bush",
        [0x345731, 0x647933, 0x749245, 0x83a346][j],
        x + sin(j * 2) * r * 0.26,
        y + r * (0.27 + j * 0.096),
        z + cos(2 * j) * r * 0.26,
        r,
        r * (0.63 + rand() * 0.41),
        r,
        0.1,
        j,
        0.15,
        -1,
      );
  }
  function water(x, z, w, d, c = 0x118b9d, y = 0.041) {
    add("disk", c, x, y - 0.08, z, w, 0.16, d);
  }
  return {
    simulate,
    zoneAt,
    layer,
    add,
    box,
    post,
    block,
    land,
    text,
    sign,
    palm,
    shrub,
    water,
    finish,
    update,
    rand,
    walls,
    platforms,
  };
}
function seaside(b, points) {
  const {
    zoneAt,
    layer,
    add,
    box,
    post,
    block,
    land,
    text,
    sign,
    palm,
    shrub,
    water,
    finish,
  } = b;
  zoneAt(58, 135);
  // Coral and sea-glass Art Deco hotel. The marquee projects over a porte-cochere.
  const coral = 0xe78964,
    ice = 0x77cccd;
  box(0xe0ceaa, 42, 0.005, 122, 20, 0.035, 19);
  for (let i = -1; i <= 1; i++) {
    const x = 42 + i * 6,
      h = i === 0 ? 13 : 9;
    box(coral, x, h / 2, 117, 6, h, 8);
    block(x, 117, 6, 8, h);
    for (let k = 0; k < h / 2 - 1; k++) {
      const y = k * 2 + 1.28;
      box(glass, x, y, 117, 6.045, 1.3, 8.13, 0, 0, 0, 0.8);
      if (i !== 0 || k > 0) box(pearl, x, y - 0.69, 117, 6.18, 0.2, 8.76);
      for (const s of [-1, 1])
        box(ice, x + 1.86 * s, y, 121.1, 0.12, 1.4, 0.17);
    }
    for (const s of [-1, 1])
      box(pearl, x + 2.76 * s, h / 2, 121.15, 0.4, h, 0.5);
    box(ice, x, h, 117, 6.35, 0.46, 8.5);
    box(pearl, x, h + 0.4, 117, 6.17, 0.32, 8.29);
    if (!i) {
      for (let j = -1; j <= 1; j++) {
        box(pearl, 42 + 0.49 * j, 11.65, 121.35, 0.28, 5 - Math.abs(j), 0.32);
        box(pearl, 42 + 0.49 * j, 11.65, 112.73, 0.28, 5 - Math.abs(j), 0.32);
      }
      box(teal, 42, 7.45, 112.51, 9.5, 1.38, 0.18);
      text("PALM BEACH", pearl, 42, 7.45, 112.404, 9.2, 1.22, pi);
      for (let j = -1; j <= 1; j += 2) {
        box(brass, 42, 7.45 + 0.71 * j, 112.51, 9.72, 0.096, 0.24);
        box(pearl, 42 + j * 2.63, 4.65, 112.73, 0.41, 9.3, 0.52);
      }
      sign("PALM ROYALE", teal, 42, 5.5, 121.42, 6.2, 0.95);
    }
  }
  for (const s of [-1, 1]) {
    post(pearl, 42 + s * 2.66, 125, 3, 0.35);
    block(42 + s * 2.66, 125, 0.32, 0.32, 3);
    for (let i = 0; i < 4; i++) shrub(42 + s * (4.5 + i * 1.3), 123.2, 1.22);
    palm(42 + s * 6.8, 125, 6.2);
    palm(42 + s * 8.4, 129, 5);
  }
  box(pearl, 42, 3.12, 123.4, 6.54, 0.37, 4.8);
  box(ice, 42, 3.25, 123.4, 6.61, 0.21, 4.84);
  for (let i = 0; i < 2; i++)
    layer(
      "hotel rate" + i,
      () => {
        sign(
          i ? "ROOMS  $700" : "ROOMS  $350",
          i ? red : teal,
          42,
          3.21,
          125.88,
          4.36,
          0.61,
        );
      },
      { visible: (s) => Boolean(s.tariff) === Boolean(i) },
    );
  box(red, 42, 0.044, 124.6, 2.15, 0.033, 7);
  for (const s of [-1, 1])
    box(brass, 42 + s * 0.98, 0.062, 124.6, 0.05, 0.012, 7);
  // Trade port, with a steel quay and moored container ship.
  box(0x77746f, 59, 0, 137, 48, 0.073, 12.3);
  box(0xa3a49a, 67, 0.004, 123, 29, 0.08, 16.5);
  for (let j = 0; j < 14; j++)
    box(0xffc234, 36 + j * 3.5, 0.046, 140, 1.9, 0.014, 0.11);
  layer("harbour", () => water(60, 148, 48, 18, 0x1e6c81), {
    mat: "water",
    range: 155,
  });
  box(red, 59, 0.42, 148.1, 25, 0.78, 6);
  box(marine, 59, 1.16, 148.1, 25, 1.18, 6.28);
  box(pearl, 59, 1.79, 148.1, 25, 0.11, 6.39);
  block(59, 148.1, 25, 6.3, 1.8);
  for (const s of [-1, 1]) {
    add("disk", marine, 59 + s * 12.45, 0.97, 148.1, 6.2, 1.7, 6.2);
    block(59 + s * 13.92, 148, 2.8, 4.76, 1.83);
  }
  text("MADE OVERSEAS", pearl, 51, 1.18, 144.94, 4.8, 0.68, pi);
  box(pearl, 50, 3.41, 148, 3.7, 3.2, 5.4);
  box(glass, 50, 4.61, 148, 4.23, 0.69, 5.81, 0, 0, 0, 0.7);
  box(pearl, 50, 5.07, 148, 4.56, 0.2, 6);
  post(red, 50, 148, 1.55, 0.86, 5.17);
  post(dark, 50, 148, 0.62, 0.91, 6.34);
  const iso = [teal, red, 0xe09728, 0x3265a3, 0xa53f2b];
  function container(x, y, z, w, h, d, c) {
    box(c, x, y + h / 2, z, w, h, d);
    for (const t of [y + 0.054, y + h - 0.054])
      box(c, x, t, z, w + 0.06, 0.1, d + 0.07);
    for (const s of [-1, 1])
      for (let i = 1; i < 11; i++)
        box(
          c,
          x + w * (i / 11 - 0.5),
          y + h / 2,
          z + s * d * 0.5,
          w * 0.035,
          h,
          0.057,
        );
    for (const s of [-1, 1])
      for (const k of [-1, 1])
        box(
          steel,
          x + s * 0.5 * w,
          y + 0.5 * h,
          z + k * 0.28 * d,
          0.057,
          h,
          0.07,
        );
  }
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 2; i++)
      for (let k = 0; k < ((i + j) % 3) + 1; k++) {
        container(
          54.7 + j * 4.63,
          1.83 + k * 1.83,
          146.67 + 2.84 * i,
          4.58,
          1.8,
          2.71,
          iso[(4 * j + i + k) % 5],
        );
      }
  for (let j = 0; j < 6; j++) {
    const x = 55 + j * 4.71;
    const n = [2, 1, 3, 4, 2, 3][j];
    block(x, 118, 4.45, 2.7, n * 1.8);
    for (let k = 0; k < n; k++)
      container(x, k * 1.8, 118, 4.45, 1.8, 2.7, iso[(3 * j + k) % 5]);
  }
  // Customs holds up the next shipment when tariffs go into effect.
  const backlog = [];
  for (let j = 0; j < 3; j++) {
    block(78.6, 124.45 + j * 2.88, 4.53, 2.74, (4 - j) * 1.81);
    backlog.push(b.walls.at(-1));
    b.walls.at(-1).disabled = true;
  }
  layer(
    "impound",
    () => {
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 4 - j; k++)
          container(
            78.6,
            0.04 + k * 1.81,
            124.45 + j * 2.88,
            4.5,
            1.8,
            2.71,
            iso[(j + k) % 5],
          );
      sign("HELD AT CUSTOMS", red, 78.6, 2.35, 131.75, 4.65, 0.77);
      for (const s of [-1, 1]) post(steel, 78.6 + s * 1.94, 131.75, 2.33, 0.1);
    },
    { visible: (s) => s.tariff, range: 110 },
  );
  // Falling containers lower only after landing. They spring back on a
  // timer so the course can always be retried from the quay.
  points.cargo.forEach((at, i) => {
    const [x, z, top] = at,
      tile = land(x, z, 2.6, 2.47, top);
    const build = () => {
      container(x, 0.03, z, 2.6, top - 0.03, 2.47, iso[i % 5]);
      for (let k = -1; k <= 1; k += 2)
        box(pearl, x + 1.06 * k, top + 0.008, z, 0.092, 0.015, 2.32);
    };
    if (i !== 1 && i !== 3 && i !== 5) {
      build();
      return;
    }
    let start = -20;
    const depth = Math.min(0.73, top - 0.32);
    layer(
      "breakaway" + i,
      () => {
        build();
        for (let a = -3; a <= 3; a++)
          box(dark, x + a * 0.32, top + 0.012, z, 0.13, 0.01, 2.15, 0, 0.18);
      },
      {
        origin: [x, 0, z],
        range: 165,
        move: (mesh, t, s, p) => {
          if (s.chapter !== 5 || s.phase !== 1) start = -20;
          else if (
            t - start > 5.4 &&
            Math.abs(p.x - x) < 1.14 &&
            Math.abs(p.z - z) < 1.17 &&
            Math.abs(p.y - tile.top) < 0.15
          )
            start = t;
          const elapsed = t - start;
          const down = T.MathUtils.smoothstep(elapsed, 1.48, 2.02);
          const up = T.MathUtils.smoothstep(elapsed, 3.36, 4.51);
          const lift = depth * (down - up);
          // Scale around ground to avoid exposing a cutaway at the quay.
          mesh.position.y = 0;
          mesh.scale.y = 1 - lift / top;
          mesh.rotation.z = elapsed < 1.48 ? 0.018 * sin(32 * elapsed) : 0;
          tile.top = at[2] = top - lift;
        },
      },
    );
  });
  b.simulate.push((s) => {
    for (const wall of backlog) wall.disabled = !s.tariff;
  });
  for (const x of [57, 76]) {
    const c = 0xea9c15;
    for (const a of [-1, 1])
      for (const q of [-1, 1]) {
        box(c, x + a * 2, 6.7, 138.25 + q * 2, 0.46, 13.4, 0.51);
        box(dark, x + a * 2, 0.43, 138.25 + q * 2, 0.72, 0.85, 1.46);
        block(x + a * 2, 138.25 + q * 2, 0.56, 0.6, 13.4);
      }
    for (const a of [-1, 1]) {
      box(c, x + a * 2, 12.4, 140, 0.5, 0.72, 24);
      box(c, x + a * 2, 15.3, 139, 0.34, 7, 0.42);
      for (const sign of [-1, 1])
        box(
          steel,
          x + a * 2,
          15.6,
          139 + sign * 5.3,
          0.061,
          12.32,
          0.061,
          sign * 1.05,
        );
      for (let k = 0; k < 8; k++)
        box(
          c,
          x + a * 2,
          11.9,
          129 + 3 * k,
          0.33,
          0.33,
          3.47,
          (-1) ** k * 0.46,
        );
    }
    for (const z of [133, 139, 151]) box(c, x, 12.46, z, 4.74, 0.77, 0.7);
    layer(
      "lift" + x,
      () => {
        box(steel, x, 11.96, 138, 4.7, 0.81, 1.97);
        for (const k of [-1, 1])
          post(dark, x + k * 0.93, 138, 3.44, 0.053, 8.32);
        container(x, 6.6, 138, 3.62, 1.72, 2.12, red);
      },
      { move: (m, t) => (m.position.z = 6.7 * sin(t * 0.33 + x)), range: 160 },
    );
  }
  sign("CUSTOMS", marine, 65, 4.3, 119.46, 5, 0.92);
  finish();
}

function skyline(b, points) {
  const {
    zoneAt,
    layer,
    add,
    box,
    post,
    block,
    land,
    text,
    palm,
    water,
    finish,
  } = b;
  zoneAt(136, -31, 320);
  box(sand, 136, 0, -31, 49, 0.05, 43);
  // Nested setbacks carve out a fluted, tapering crown.
  function tower(x, z, h, w, n, shade, spire) {
    block(x, z, w, w, h);
    let y = 0;
    for (let j = 0; j < n; j++) {
      const width = w * (1 - (j * 0.78) / n),
        level = h / n;
      box(shade, x, y + level / 2, z, width, level, width, 0, 0, 0, 0.87);
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          box(
            brass,
            x + width * 0.49 * a,
            y + level / 2,
            z + width * 0.49 * b,
            0.15,
            level,
            0.15,
            0,
            0,
            0,
            0.8,
          );
      for (let k = 1; k <= 4; k++)
        box(
          k === 4 ? brass : pearl,
          x,
          y + level * k * 0.25,
          z,
          width + 0.14,
          k === 4 ? 0.22 : 0.084,
          width + 0.14,
          0,
          0,
          0,
          0.5,
        );
      y += level;
    }
    add(
      "spike",
      brass,
      x,
      h + spire / 2,
      z,
      w * 0.38,
      spire,
      w * 0.38,
      0,
      0,
      0,
      0.84,
    );
  }
  tower(135, -41, 42, 10, 7, 0x287285, 12);
  for (const s of [-1, 1]) {
    tower(135 + s * 7, -40.6, 26, 4, 5, marine, 5);
    tower(135 + s * 17, -43, 18, 7, 5, 0x368f97, 4.5);
    tower(135 + s * 19, -28, 12, 5, 4, 0x3f6c92, 2.5);
    for (let k = 0; k < 6; k++)
      palm(135 + s * (6.7 + k * 2.93), -15 - 0.96 * sin(k), 4.3 + 0.31 * k);
    add("disk", pearl, 135 + s * 10, 0.1, -18.7, 6.8, 0.26, 3.62);
  }
  layer(
    "oases",
    () => {
      for (const s of [-1, 1])
        water(135 + s * 10, -18.7, 6.4, 3.33, 0x12b6b9, 0.24);
    },
    { mat: "water" },
  );
  box(marine, 135, 8.6, -35.3, 17, 3.32, 0.51);
  for (const y of [7, 10.2])
    box(brass, 135, y, -34.98, 17.4, 0.22, 0.26, 0, 0, 0, 0.8);
  text("DUBAI", pearl, 135, 5.4, -35.95, 6.18, 1.54);
  for (let i = 0; i < 5; i++)
    box(0x173049, 129 + 3 * i, 8.6, -35, 2.67, 2.7, 0.13);
  layer(
    "brand",
    () => {
      for (let i = 0; i < 5; i++)
        text("TRUMP"[i], brass, 129 + 3 * i, 8.57, -34.9, 17, 2.65);
    },
    {
      visible: (s) => s.chapter > 6 || (s.chapter === 6 && s.progress > 0),
      move: (mesh, t, s) => {
        mesh.geometry.setDrawRange(
          0,
          s.chapter > 6 ? 30 : Math.min(5, s.progress) * 6,
        );
      },
    },
  );
  // Rooftop licensing course with gold-capped glass podiums.
  points.letters.forEach(([x, z, h], i) => {
    box(i % 2 ? glass : marine, x, h * 0.5, z, 2.32, h, 2.32, 0, 0, 0, 0.87);
    for (let j = 0.25; j < h - 0.1; j += 0.52)
      box(pearl, x, j, z, 2.42, 0.075, 2.42);
    box(brass, x, h - 0.09, z, 2.64, 0.18, 2.64, 0, 0, 0, 0.72);
    box(pearl, x, h + 0.006, z, 2.33, 0.012, 2.33);
    land(x, z, 2.64, 2.64, h);
  });
  for (let j = 0; j < 12; j++)
    box(pearl, 135, 0.029, -10 - 2 * j, 6, 0.02, 1.93);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 12; j++) {
      box(brass, 135 + side * 2.77, 0.054, -10 - 2 * j, 0.11, 0.02, 1.93);
      if (j < 5) {
        box(marine, 135 + side * 4.5, 0.22, -9.5 - j * 2.42, 1.45, 0.52, 1.92);
        b.shrub(135 + side * 4.5, -9.5 - j * 2.42, 1.08, 0.46);
      }
    }
  }
  finish();
}
function fairways(b, points) {
  const {
    zoneAt,
    layer,
    add,
    box,
    block,
    post,
    sign,
    text,
    shrub,
    finish,
    rand,
  } = b;
  zoneAt(-91, 63);
  const grass = 0x568642;
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 6; k++) {
      const i = j * 6 + k;
      const x = [-74, -99, -104][j],
        z = 81 - 8 * (j === 1 ? 5 - k : k);
      const start = [-84, -89, -113][j],
        tz = z + 0.96 * sin(i * 3.41);
      points.holes.push([x, z, 0]);
      points.tees.push([start, tz, 0]);
      add("disk", grass, (start + x) * 0.5, 0.006, z, 15, 0.018, 6.7);
      add("disk", 0x75a048, x, 0.019, z, 5.58, 0.014, 5.17);
      for (const offset of [-1, 1]) {
        add(
          "disk",
          sand,
          (start + x) * 0.5 + offset,
          0.023,
          z + 2.57 * offset,
          3.6,
          0.023,
          1.27,
          0,
          offset * 0.32,
        );
        add(
          "ball",
          offset === 1 ? red : 0xfcfcfa,
          start,
          0.051,
          tz + offset * 0.56,
          0.17,
          0.15,
          0.17,
        );
      }
      add("pole", 0x191b16, x, 0.028, z, 0.26, 0.008, 0.26);
      post(pearl, x, z, 1.65, 0.036);
      post(dark, x, z, 0.49, 0.045);
      add("ball", brass, x, 1.68, z, 0.1, 0.1, 0.1);
      const direction = j === 1 ? 1 : -1;
      box(
        i % 2 ? marine : red,
        x + direction * 0.38,
        1.39,
        z,
        0.78,
        0.5,
        0.043,
      );
      text(
        String(i + 1),
        pearl,
        x + direction * 0.37,
        1.4,
        z + 0.024,
        2.4,
        0.43,
      );
      text(
        String(i + 1),
        pearl,
        x + direction * 0.37,
        1.4,
        z - 0.024,
        2.4,
        0.43,
        pi,
      );
      if (j === 0) {
        for (const tx of [-116, -66]) shrub(tx, z + 0.64, 1.66);
      }
    }
  // Stripe-mown turf and wild rough along the fences.
  layer("mowing", () => {
    for (const x of [-108.5, -94, -79])
      for (let k = 0; k < 6; k++) {
        const z = 81 - k * 8;
        for (let m = -1; m <= 1; m++)
          box(0x629142, x, 0.018, z + 1.57 * m, 5.03, 0.005, 0.76);
      }
  });
  box(pearl, -91, 1.51, 86.7, 12, 3, 4.2);
  block(-91, 86.7, 12, 4.2, 3);
  add("spike", 0x2c5f46, -91, 4.29, 86.7, 15, 2.72, 5.42);
  for (let i = 0; i < 8; i++)
    box(glass, -96.25 + i * 1.5, 1.44, 86.7, 1.18, 1.92, 4.26, 0, 0, 0, 0.65);
  sign("TRUMP NATIONAL", 0x174434, -91, 2.97, 88.88, 8, 0.75);
  text("TRUMP NATIONAL", brass, -91, 2.77, 84.51, 8, 0.73, pi);
  layer(
    "neglect",
    () => {
      for (let j = 0; j < 65; j++) {
        const x = -70 - rand() * 43,
          z = 77 - 8 * (j % 5);
        shrub(x, z, 0.37 + rand() * 0.57);
      }
    },
    { visible: (s) => s.bank >= 5e8, range: 70 },
  );
  finish();
}

const pond = [-143, -59, 41, 43];
export function districtWater(x, z) {
  const [cx, cz, w, d] = pond;
  return (((x - cx) * 2) / w) ** 2 + (((z - cz) * 2) / d) ** 2 < 1;
}
function bayou(b, points) {
  const {
    zoneAt,
    layer,
    add,
    box,
    post,
    block,
    land,
    sign,
    shrub,
    water,
    finish,
    rand,
  } = b;
  zoneAt(-143, -59);
  layer("bayou", () => water(...pond, 0x315a43), { mat: "water", range: 155 });
  // Bald cypress, Spanish moss, water lilies and seed heads.
  for (let j = 0; j < 22; j++) {
    const a = 0.39 + j * 0.249,
      r = 17 + rand() * 3,
      x = -143 + r * cos(a),
      z = -59 + r * sin(a),
      h = 4.5 + rand() * 4.1;
    if ((x > -137 && z > -59) || (x < -157 && z < -64)) continue;
    add("crown", 0x544632, x, h * 0.5, z, 0.66, h, 0.64);
    add("spike", wood, x, 0.95, z, 1.33, 2.08, 1.33);
    block(x, z, 0.82, 0.82, h);
    for (let i = 0; i < 6; i++) {
      const th = i * 2.4,
        u = x + cos(th) * 1.35,
        v = z + sin(th) * 1.35;
      add(
        "bush",
        [0x52703e, 0x345636, 0x788b35][i % 3],
        u,
        h + sin(i * 1.1) * 0.55,
        v,
        3.47,
        2.9,
        3.11,
        0.1,
        i,
        0.04,
        -1,
      );
      add(
        "spike",
        0x72834c,
        u,
        h - 1.18,
        v,
        0.31,
        2.1 + rand() * 2,
        0.39,
        pi,
        i,
        0.03,
        -1,
      );
    }
    shrub(x + 0.4, z, 1.45);
  }
  layer("lilies", () => {
    for (let j = 0; j < 145; j++) {
      const a = rand() * tau,
        r = rand() * 16,
        x = -143 + r * cos(a),
        z = -59 + r * sin(a);
      add("pole", 0x819344, x, 0.052, z, 0.31 + rand() * 0.53, 0.013, 0.45);
      if (j % 5 === 0)
        add("crown", 0xf7dac1, x, 0.136, z, 0.21, 0.14, 0.22, pi);
    }
    for (let j = 0; j < 64; j++) {
      const a = rand() * tau,
        x = -143 + 19.5 * cos(a),
        z = -59 + 20.3 * sin(a);
      for (let k = 0; k < 6; k++) {
        add(
          "spike",
          0x968435,
          x + sin(k) * 0.36,
          0.51,
          z + cos(k) * 0.34,
          0.13,
          0.75 + rand() * 0.8,
          0.1,
          0,
          k,
          0.26,
          -1,
        );
      }
    }
  });
  for (const [i, [x, z, h]] of points.pads.entries()) {
    const w = i === points.pads.length - 1 ? 3.9 : 2.2;
    add("pole", 0x4f3927, x, h * 0.5, z, w * 1.2, h, w * 1.2);
    add("pole", 0xc59158, x, h - 0.008, z, w * 1.12, 0.02, w * 1.12);
    add("pole", 0x9c754d, x, h + 0.003, z, w * 0.82, 0.012, w * 0.82);
    land(x, z, w, w, h);
  }
  sign("THE EVERGLADES", 0x574032, -136, 1.46, -40, 4.82, 0.79);
  for (const s of [-1, 1]) post(wood, -136 + s * 1.8, -40, 1.55, 0.14);
  finish();
}

function cayman(b) {
  const {
    zoneAt,
    layer,
    add,
    box,
    post,
    block,
    sign,
    palm,
    shrub,
    water,
    finish,
    rand,
  } = b;
  zoneAt(-167, 65);
  layer(
    "lagoon",
    () => {
      water(-167, 65, 56, 55, 0x177b94);
      water(-167, 65, 42, 40, 0x2fb5b6, 0.054);
    },
    { mat: "water", range: 160 },
  );
  add("disk", 0xefd79d, -167, 0.05, 65, 31, 0.06, 28);
  add("disk", 0x92ab58, -167, 0.069, 65, 25, 0.052, 22);
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4;
    if (cos(a) > 0.6 && Math.abs(sin(a)) < 0.31) continue;
    const x = -167 + cos(a) * 12.4,
      z = 65 + sin(a) * 11.5;
    palm(x, z, 4.2 + rand() * 3.51);
    shrub(x + cos(a), z, 1.29);
  }
  for (let i = 0; i < 23; i++) {
    const x = -160 + i * 0.82;
    box(wood, x, 0.073, 65, 0.774, 0.076, 2.61);
    if (i % 4 === 0)
      for (const s of [-1, 1]) post(wood, x, 65 + s * 1.2, 0.64, 0.16);
  }
  box(pearl, -169, 2.64, 56.4, 12, 5.24, 6.4);
  block(-169, 56.4, 12, 6.4, 5.3);
  box(0x0b6671, -169, 2.61, 56.4, 12.13, 4.72, 6.53, 0, 0, 0, 0.67);
  for (let i = 0; i < 6; i++) {
    const x = -174.3 + i * 2.12;
    post(pearl, x, 60.69, 5.5, 0.57);
    for (const y of [0.27, 5.13])
      add("disk", brass, x, y, 60.69, 0.83, 0.23, 0.83, 0, 0, 0, 0.83);
    block(x, 60.69, 0.54, 0.54, 5.2);
  }
  box(pearl, -169, 5.51, 57.36, 13, 0.77, 8.2);
  box(brass, -169, 5.99, 57.36, 13.33, 0.22, 8.47, 0, 0, 0, 0.89);
  add("ball", teal, -169, 6.04, 57.36, 6.73, 4.45, 6.71, 0, 0, 0, 0.73);
  post(brass, -169, 57.36, 1.5, 0.12, 8.16);
  sign("CAYMAN TRUST", marine, -169, 5.58, 61.51, 7.8, 0.95);
  const villas = [];
  for (const z of [56, 74]) {
    block(-188, z, 4.54, 4.4, 3.6);
    villas.push(b.walls.at(-1));
    b.walls.at(-1).disabled = true;
  }
  b.simulate.push((s) => {
    for (const wall of villas) wall.disabled = s.bank < 1e10;
  });
  layer(
    "second residence",
    () => {
      for (const d of [-1, 1]) {
        add("disk", 0xeacf85, -188, 0.057, 65 + 9 * d, 8.9, 0.05, 10.2);
        box(pearl, -188, 1.1, 65 + d * 9, 4.5, 2, 4.3);
        add("spike", brass, -188, 3.11, 65 + d * 9, 7, 2.26, 7, 0, 0, 0, 0.85);
        box(glass, -188, 1.11, 65 + d * 9, 4.66, 1.6, 4.38);
      }
    },
    { visible: (s) => s.bank >= 1e10, range: 158 },
  );
  finish();
}
function mainStreet(b) {
  const {
    zoneAt,
    layer,
    add,
    box,
    post,
    block,
    sign,
    text,
    shrub,
    water,
    finish,
    rand,
  } = b;
  zoneAt(-63, 134);
  box(0x4a4948, -63, 0.008, 134, 60, 0.035, 6.68);
  for (let j = 0; j < 19; j++)
    box(0xffc740, -91 + j * 3, 0.03, 134, 1.8, 0.012, 0.087);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 30; j++)
      box(0xb8b0a5, -92 + j * 2, 0.03, 134 + s * 4.14, 1.96, 0.077, 1.45);
    for (let j = 0; j < 7; j++) {
      const x = -89 + j * 8.67,
        z = 134 + s * 3.81;
      post(steel, x, z, 3.66, 0.095);
      if (j % 2 === 0) {
        box(steel, x, 3.55, z - s * 0.57, 0.14, 0.12, 1.22);
        box(0xffcb6f, x, 3.43, z - s * 1.12, 0.32, 0.16, 0.7);
      }
    }
  }
  layer(
    "municipal power",
    () => {
      for (const side of [-1, 1])
        for (let j = 1; j < 7; j += 2) {
          const x = -89 + j * 8.67,
            z = 134 + side * 3.81;
          box(steel, x, 3.55, z - side * 0.57, 0.14, 0.12, 1.22);
          box(0xffcb6f, x, 3.43, z - side * 1.12, 0.32, 0.16, 0.7);
        }
    },
    { visible: (s) => s.bank < 5e7 },
  );
  layer(
    "brownout",
    () => {
      for (const side of [-1, 1])
        for (let j = 1; j < 7; j += 2) {
          const x = -89 + j * 8.67,
            z = 134 + side * 3.81;
          box(steel, x, 3.04, z - side * 0.36, 0.14, 0.12, 1.22, -1.02 * side);
          box(dark, x, 2.51, z - side * 0.65, 0.32, 0.16, 0.7, -1.02 * side);
        }
    },
    { visible: (s) => s.bank >= 5e7 },
  );
  // Weatherboard cottages with contrasting shutters, chimneys and white fences.
  for (let i = 0; i < 4; i++) {
    const x = -86 + 13.7 * i,
      z = 148.3 + rand() * 3,
      c = [0x7ca18e, 0xa4473b, 0xd6ad66, 0x6397bb][i];
    block(x, z, 9, 10, 4.3);
    box(c, x, 1.84, z, 9, 3.67, 10);
    box(pearl, x, 0.23, z, 9.35, 0.45, 10.3);
    box(pearl, x, 3.51, z, 9.35, 0.25, 10.28);
    box(c, x, 3.27, z, 5.97, 5.97, 9.89, 0, 0, pi / 4);
    for (const s of [-1, 1]) {
      box(marine, x + s * 2.44, 5.63, z, 5.94, 0.24, 10.75, 0, 0, -s * 0.61);
      box(
        pearl,
        x + s * 2.44,
        5.63,
        z - 5.39,
        5.98,
        0.21,
        0.095,
        0,
        0,
        -s * 0.61,
      );
      box(pearl, x + 2.68 * s, 1.94, z - 5, 1.93, 1.91, 0.17);
      box(glass, x + 2.68 * s, 1.94, z - 5.1, 1.73, 1.76, 0.065, 0, 0, 0, 0.73);
      box(pearl, x + 2.68 * s, 1.94, z - 5.14, 0.065, 1.73, 0.074);
      box(pearl, x + 2.68 * s, 1.94, z - 5.14, 1.81, 0.067, 0.075);
      for (const k of [-1, 1])
        box(marine, x + 2.68 * s + k * 1.15, 1.94, z - 5.052, 0.39, 1.96, 0.17);
      shrub(x + s * 3.21, z - 5.66, 1.18);
      box(pearl, x + s * 3.48, 0.62, 140, 4.8, 0.14, 0.11);
      for (let j = 0; j < 12; j++)
        box(pearl, x + s * (1.39 + j * 0.39), 0.48, 140, 0.22, 0.97, 0.095);
    }
    box(terracotta, x + 2.89, 5.36, z + 0.86, 0.92, 3.92, 0.91);
    box(wood, x, 1.32, z - 5.065, 1.57, 2.66, 0.14);
    box(glass, x, 1.88, z - 5.15, 1.21, 0.96, 0.062);
    box(0xb9af97, x, 0.011, 142.25, 1.88, 0.041, 6.3);
  }
  // Main Street landmarks provide visible stages of disinvestment.
  for (const [x, c, w] of [
    [-84, 0x97543a, 14],
    [-66, teal, 12],
  ]) {
    box(c, x, 2.61, 119.3, w, 5.22, 12);
    block(x, 119.3, w, 12, 5.3);
    box(pearl, x, 5.27, 119.3, w + 0.56, 0.38, 12.54);
    for (let j = 0; j < 6; j++) {
      box(pearl, x + (j - 2.5) * 1.82, 2.09, 125.36, 1.72, 2.88, 0.2);
      box(
        glass,
        x + (j - 2.5) * 1.82,
        2.09,
        125.44,
        1.58,
        2.71,
        0.12,
        0,
        0,
        0,
        0.8,
      );
    }
    sign(
      x === -84 ? "PUBLIC SCHOOL" : "FAMILY MARKET",
      marine,
      x,
      4.49,
      125.5,
      9,
      0.92,
    );
    for (let j = 0; j < 18; j++)
      box(
        j % 2 ? red : pearl,
        x + (j - 8.5) * 0.63,
        3.64,
        126,
        0.63,
        0.11,
        1.61,
        0.28,
      );
  }
  post(steel, -73, 128, 3.31, 0.096);
  sign("MAIN STREET", 0x297236, -73, 3.12, 128, 3.15, 0.62);
  box(pearl, -45, 0.051, 120, 14, 0.11, 10);
  sign("COMMUNITY POOL", teal, -45, 1.33, 116, 8, 0.82);
  for (let s of [-1, 1]) post(wood, -45 + s * 3.84, 116, 1.27, 0.11);
  add("disk", 0xb29f85, -54, 0.13, 127, 4, 0.26, 4);
  post(pearl, -54, 127, 1.43, 0.38);
  add("crown", pearl, -54, 1.44, 127, 1.64, 0.31, 1.64, pi);
  layer(
    "clean water",
    () => {
      add("disk", 0x5ec0c4, -54, 0.263, 127, 3.75, 0.026, 3.75);
      for (let j = 0; j < 12; j++) {
        const a = (j * tau) / 12;
        add(
          "pole",
          0x9cdee1,
          -54 + cos(a) * 0.96,
          0.91,
          127 + sin(a) * 0.96,
          0.056,
          1.39,
          0.062,
          0,
          -a,
          0.43,
        );
      }
    },
    { visible: (s) => s.bank < 1e6, mat: "water" },
  );
  layer("pool", () => box(0x169fac, -45, 0.107, 120, 13, 0.037, 9), {
    visible: (s) => s.bank < 1e7,
    mat: "water",
  });
  layer(
    "no swimming",
    () => {
      box(steel, -45, 0.12, 120, 13, 0.024, 9);
      for (let j = 0; j < 18; j++)
        box(0xefb931, -51 + j * 0.69, 1.07, 125, 0.43, 0.3, 0.082, 0, 0, -0.45);
      sign("CLOSED", red, -45, 1.27, 125.2, 3, 0.84);
    },
    { visible: (s) => s.bank >= 1e7 },
  );
  const busX = -78;
  layer(
    "bus",
    () => {
      box(0xf2ae27, busX, 1.39, 131.91, 7, 2.23, 2.05);
      box(glass, busX, 1.77, 131.91, 7.055, 0.86, 2.09);
      for (let j = 0; j < 8; j++)
        box(0xe9b830, busX + j - 0.5 * 7, 1.77, 131.91, 0.094, 0.89, 2.12);
      for (const s of [-1, 1])
        add(
          "pole",
          dark,
          busX + 2.34 * s,
          0.48,
          131.91,
          0.96,
          2.19,
          0.96,
          pi / 2,
        );
    },
    {
      origin: [busX, 0.45, 131.91],
      move: (m, t, s) => (m.rotation.z = s.bank >= 5e7 ? -0.143 : 0),
    },
  );
  block(busX, 131.91, 7, 2, 2.43);
  for (const [x, cap, label] of [
    [-84, 1e8, "BUDGET CUTS"],
    [-66, 5e8, "FOR LEASE"],
  ]) {
    layer(
      label,
      () => {
        for (let j = -2; j <= 2; j++)
          for (const s of [-1, 1])
            box(
              wood,
              x + j * 2,
              2.12,
              125.64 + 0.067 * s,
              0.32,
              3.42,
              0.115,
              0,
              0,
              s * 0.58,
            );
        sign(label, red, x, 2.29, 125.88, 5, 0.82);
      },
      { visible: (s) => s.bank >= cap },
    );
  }
  for (let k = 0; k < 2; k++)
    layer(
      "milk prices" + k,
      () => {
        sign(
          k ? "MILK  $8" : "MILK  $4",
          k ? red : teal,
          -70.19,
          1.96,
          125.91,
          2.3,
          0.83,
        );
      },
      { visible: (s) => Boolean(s.tariff) === Boolean(k) },
    );
  layer(
    "repairs",
    () => {
      for (let j = 0; j < 14; j++) {
        const x = -89 + j * 4.1,
          z = 133 + sin(j * 4) * 1.46;
        add("pole", 0x222129, x, 0.039, z, 2.15, 0.024, 1.75);
        for (let k = 0; k < 8; k++)
          add(
            "bush",
            0x554d47,
            x + cos(k * 0.785),
            0.092,
            z + 0.88 * sin(k * 0.785),
            0.58,
            0.21,
            0.65,
            0,
            k,
          );
      }
    },
    { visible: (s) => s.bank >= 1e9 },
  );
  finish();
}

export function districts(scene, instrument) {
  const b = builder(scene, instrument);
  const points = {
    palm: [42, 126],
    port: [52, 131],
    dubai: [122, -22],
    suburb: [-64, 134],
    swamp: [-150, -64],
    cayman: [-169, 64],
    tees: [],
    holes: [],
    cargo: [
      [54, 131, 0.76],
      [57, 130, 1.54],
      [60, 129, 2.33],
      [63, 129, 3.11],
      [66, 130, 2.32],
      [69, 131, 1.63],
      [72, 132, 2.4],
    ],
    letters: [
      [125, -22, 0.8],
      [128, -22, 1.6],
      [131, -23, 2.4],
      [134, -24, 3.2],
      [137, -25, 4],
    ],
    pads: [
      [-123, -57, 0.45],
      [-126, -57, 0.81],
      [-129, -58, 0.52],
      [-132, -59, 0.89],
      [-135, -59, 0.45],
      [-138, -60, 0.78],
      [-141, -61, 0.63],
      [-144, -62, 0.8],
      [-147, -63, 0.55],
      [-150, -64, 0.73],
    ],
  };
  seaside(b, points);
  skyline(b, points);
  fairways(b, points);
  bayou(b, points);
  cayman(b);
  mainStreet(b);
  return { update: b.update, points, walls: b.walls, platforms: b.platforms };
}
