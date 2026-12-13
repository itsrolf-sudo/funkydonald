import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const pi = Math.PI,
  tau = pi * 2;
const V = (...xyz) => new T.Vector3(...xyz);
const gold = 0xffc050,
  blue = 0x0b235f,
  red = 0xc71229,
  ivory = 0xf9f4ec,
  glass = 0x142335,
  iron = 0x202532;

// Each side uses its own half of the atlas, including reversed artwork on
// the port half. Body-space +X points at the mooring cap.
function envelope(level) {
  const profile = new T.CatmullRomCurve3(
    [
      [-21, 1.01],
      [-18.48, 2.12],
      [-14.7, 3.77],
      [-10.08, 5.98],
      [-5.88, 7.68],
      [-0.42, 8.84],
      [3.78, 9.2],
      [7.56, 9.03],
      [11.76, 8.28],
      [15.54, 6.81],
      [18.48, 4.86],
      [20.15, 2.99],
      [20.8, 1.65],
      [21, 0.24],
    ].map(([x, y]) => V(x, y, 0)),
  );
  const nx = [62, 38, 20][level],
    ny = [40, 24, 12][level];
  const pos = [],
    norm = [],
    uv = [],
    indices = [];
  for (const side of [1, -1]) {
    for (let i = 0; i <= nx; i++) {
      const { x, y: r } = profile.getPoint(i / nx);
      const tangent = profile.getTangent(i / nx);
      for (let j = 0; j <= ny; j++) {
        const angle = (j / ny - 0.5) * pi,
          sy = Math.sin(angle),
          sz = side * Math.cos(angle);
        const k = pos.length / 3;
        pos.push(x, r * sy, r * sz);
        norm.push(-tangent.y, tangent.x * sy, tangent.x * sz);
        uv.push(
          (x + 21) / 42,
          (side > 0 ? 0.5 : 0) + 0.5 * (0.001 + (0.998 * j) / ny),
        );
        if (i && j) {
          const a = k - ny - 2;
          if (side > 0) indices.push(a, k - 1, k, a, k, a + 1);
          else indices.push(a, k, k - 1, a, a + 1, k);
        }
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setIndex(indices);
  for (const [name, a, n] of [
    ["position", pos, 3],
    ["normal", norm, 3],
    ["uv", uv, 2],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(a, n));
  return g;
}

// Merge painted castings, bracing, and trim once per detail level. The
// two rotors are the only moving pieces relative to the envelope.
function fittings(level, rotor = false) {
  const parts = [],
    fine = level === 0,
    far = level === 2,
    n = [20, 12, 8][level];
  let roll = 0;
  function add(g, color) {
    if (g.index) g = g.toNonIndexed();
    if (roll) g.rotateX(roll);
    g.deleteAttribute("uv");
    const c = new T.Color(color),
      arr = new Float32Array(g.attributes.position.count * 3);
    // Bake sky tint into the upper panes using existing window vertices.
    if (color === glass) {
      const sky = new T.Color(0x799cbb),
        tint = new T.Color();
      for (let i = 0; i < arr.length; i += 3) {
        const h = g.attributes.position.getY(i / 3);
        tint
          .copy(c)
          .lerp(sky, T.MathUtils.smoothstep(h, -11.4, -10.2))
          .toArray(arr, i);
      }
    } else {
      for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
    }
    g.setAttribute("color", new T.BufferAttribute(arr, 3));
    parts.push(g);
  }
  function panel(poly, z, d, color, b = 0) {
    const shape = new T.Shape(poly.map(([x, y]) => new T.Vector2(x, y)));
    const g = new T.ExtrudeGeometry(shape, {
      depth: d,
      bevelEnabled: fine && b > 0,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 1,
    });
    add(g.translate(0, 0, z - d / 2), color);
  }
  function spindle(x, y, r1, r2, w, color) {
    add(
      new T.CylinderGeometry(r2, r1, w, n).rotateZ(-pi / 2).translate(x, y, 0),
      color,
    );
  }
  function brace(a, b, r, color) {
    const d = V(...b).sub(V(...a)),
      mid = V(...a).lerp(V(...b), 0.5);
    const q = new T.Quaternion().setFromUnitVectors(
      V(0, 1, 0),
      d.clone().normalize(),
    );
    add(
      new T.CylinderGeometry(r, r, d.length(), 6)
        .applyQuaternion(q)
        .translate(...mid),
      color,
    );
  }
  if (rotor) {
    for (let i = 0; i < 3; i++) {
      roll = (tau * i) / 3;
      add(
        new T.SphereGeometry(1, 8, 6)
          .scale(0.068, 1.01, 0.212)
          .rotateY(0.41)
          .rotateX(0.093)
          .translate(0, 1.02, 0),
        iron,
      );
      add(
        new T.SphereGeometry(1, 6, 4)
          .scale(0.046, 0.115, 0.104)
          .rotateY(0.41)
          .translate(0, 1.916, 0.085),
        gold,
      );
    }
    return mergeGeometries(parts);
  }

  // Polished nose cone, rear drive housing, main screw and shaft.
  spindle(20.93, 0, 1.86, 0.88, 0.52, gold);
  spindle(21.29, 0, 0.89, 0.11, 0.27, gold);
  spindle(-20.96, 0, 1.05, 1.36, 0.8, gold);
  spindle(-21.6, 0, 0.59, 1.05, 0.52, iron);
  spindle(-22.15, 0, 0.38, 0.58, 0.74, gold);
  spindle(-22.63, 0, 0.16, 0.39, 0.26, gold);
  if (!far)
    for (let i = 0; i < 5; i++)
      spindle(
        -21.35 + 0.142 * i,
        0,
        1.14 + 0.051 * i,
        1.14 + 0.051 * i,
        0.052,
        i % 2 ? iron : gold,
      );

  for (let i = 0; i < 4; i++) {
    roll = (i * pi) / 2;
    // Each fin has a single painted surface per side at every LOD.
    const edge = [
      [-20.3, 1],
      [-21.7, 8.15],
      [-21.52, 8.37],
      [-16.44, 8.37],
      [-15.94, 8.21],
      [-9.35, 2.07],
    ];
    const star = Array.from({ length: 10 }, (_, j) => {
      const a = (j * pi) / 5,
        r = j % 2 ? 0.354 : 0.856;
      return [-18.01 + r * Math.sin(a), 5.51 + r * Math.cos(a)];
    });
    // Adjacent color regions share boundaries, never depth samples.
    const inset = (k) =>
      edge.map(([x, y]) => [-17 + (x + 17) * k, 4.3 + (y - 4.3) * k]);
    const points = (loop) => loop.map(([x, y]) => new T.Vector2(x, y));
    const loops = [edge, inset(0.967), inset(0.842), inset(0.785), star];
    const half = 0.225;
    for (const [j, paint] of [gold, red, ivory, blue, ivory].entries()) {
      const shape = new T.Shape(points(loops[j]));
      if (loops[j + 1]) shape.holes.push(new T.Path(points(loops[j + 1])));
      const front = new T.ShapeGeometry(shape).translate(0, 0, half);
      const back = front.clone().scale(1, 1, -1);
      const indices = back.index.array;
      for (let k = 0; k < indices.length; k += 3) {
        const tmp = indices[k];
        indices[k] = indices[k + 1];
        indices[k + 1] = tmp;
      }
      add(front, paint);
      add(back, paint);
    }
    // Close just the outside rim. Internal paint edges need no sidewalls.
    const rim = [];
    for (let j = 0; j < edge.length; j++) {
      const a = edge[j],
        b = edge[(j + 1) % edge.length];
      rim.push(
        ...a,
        -half,
        ...a,
        half,
        ...b,
        half,
        ...a,
        -half,
        ...b,
        half,
        ...b,
        -half,
      );
    }
    const wall = new T.BufferGeometry();
    wall.setAttribute("position", new T.Float32BufferAttribute(rim, 3));
    wall.computeVertexNormals();
    add(wall, gold);
    if (fine) {
      for (const s of [-1, 1]) {
        brace([-20.43, 7.67, s * 0.237], [-19.35, 2.5, s * 0.237], 0.034, gold);
        brace([-20.3, 1.72, s * 0.23], [-15.8, 3.14, s * 0.23], 0.121, gold);
      }
    }
  }
  roll = 0;
  // Streamlined cabin, suspended by four triangulated struts.
  const shell = [
    [-3.94, -11.04],
    [-3.59, -10.1],
    [-3.24, -9.92],
    [3.33, -9.92],
    [4.92, -10.12],
    [6.24, -11.39],
    [6.24, -12.12],
    [5.74, -12.69],
    [-3.55, -12.69],
    [-4.35, -12.14],
    [-4.35, -11.53],
  ];
  panel(shell, 0, 2.16, blue, 0.102);
  panel(
    [
      [-4.32, -11.88],
      [6.32, -11.88],
      [6.28, -12.27],
      [-4.32, -12.27],
    ],
    0,
    2.392,
    red,
    0.016,
  );
  panel(
    [
      [-4.34, -12.28],
      [6.29, -12.28],
      [5.76, -12.84],
      [-3.48, -12.84],
    ],
    0,
    2.37,
    gold,
    0.022,
  );
  spindle(6.28, -11.93, 0.617, 0.21, 0.55, gold);
  spindle(-4.79, -11.76, 0.65, 0.81, 1.62, blue);
  spindle(-5.64, -11.76, 0.43, 0.65, 0.34, gold);
  spindle(-6.13, -11.76, 0.16, 0.36, 0.99, gold);
  for (const s of [-1, 1]) {
    for (const x of [-3.04, 4.46]) {
      for (const u of [-1, 1])
        brace(
          [x, -10.54, s * 0.88],
          [x + u * 1.45, -7.56, s * 2.66],
          far ? 0.095 : 0.058,
          gold,
        );
      if (!far) brace([x, -10.55, s * 0.93], [x, -7.72, s * 4.68], 0.057, iron);
    }
    const z = (fine ? 1.2 : 1.09) * s;
    if (far) {
      panel(
        [
          [-3.21, -10.28],
          [4.82, -10.28],
          [5.86, -11.4],
          [-3.25, -11.4],
        ],
        z,
        0.04,
        glass,
      );
      continue;
    }
    for (let i = 0; i < 6; i++) {
      const x = -3.14 + 1.37 * i;
      const win = [
        [x, -10.256],
        [x + 1.083, -10.256],
        [x + (i === 5 ? 2.08 : 1.083), -11.312],
        [x, -11.312],
      ];
      panel(win, z, 0.055, gold, 0.045);
      panel(
        win.map(([a, b]) => [
          x + 0.552 + (a - x - 0.552) * 0.91,
          -10.78 + (b + 10.78) * 0.9,
        ]),
        z + s * 0.052,
        0.052,
        glass,
        0.016,
      );
      if (fine)
        brace(
          [x + 0.1, -10.45, z + s * 0.098],
          [x + 0.9, -10.45, z + s * 0.098],
          0.024,
          i === 2 ? gold : 0xa5c3ce,
        );
    }
    for (const y of [-11.846, -12.29])
      brace([-4.35, y, z], [6.31, y, z], 0.046, gold);
    brace([4.915, -10.15, s * 0.93], [6.31, -11.46, s * 0.93], 0.062, gold);
  }
  if (!far) {
    for (const s of [-1, 1]) {
      panel(
        [
          [4.92, -10.17],
          [6.18, -11.4],
          [6.29, -11.4],
          [5.03, -10.17],
        ],
        0.49 * s,
        0.9,
        glass,
      );
    }
    brace([5, -10.16, 0], [6.25, -11.43, 0], 0.055, gold);
    brace([3.09, -12.81, 0], [3.09, -13.43, 0], 0.102, iron);
    add(
      new T.TorusGeometry(0.326, 0.134, 6, 14).translate(3.09, -13.45, 0),
      iron,
    );
    add(
      new T.CylinderGeometry(0.225, 0.225, 0.22, 12)
        .rotateX(pi / 2)
        .translate(3.09, -13.45, 0),
      gold,
    );
  }
  return mergeGeometries(parts);
}

const period = 368;
function flight(t, ship) {
  const a = (t * tau) / period - 0.142;
  // A closed orbit. Harmonics keep the wind, attitude, and climb continuous
  // across the lap boundary, with the nose following the horizontal tangent.
  const x = 151 * Math.sin(a) + 3 * Math.sin(3 * a);
  const z = -113 * Math.cos(a) + 2.4 * Math.sin(4 * a);
  const y =
    24.25 +
    1.55 * Math.sin(3 * a) +
    0.64 * Math.sin(13 * a) +
    0.19 * Math.sin(31 * a);
  const dx = 151 * Math.cos(a) + 9 * Math.cos(3 * a),
    dz = 113 * Math.sin(a) + 9.6 * Math.cos(4 * a);
  const dy =
    4.65 * Math.cos(3 * a) + 8.32 * Math.cos(13 * a) + 5.89 * Math.cos(31 * a);
  ship.position.set(x, y, z);
  ship.rotation.set(
    -0.058 + 0.021 * Math.sin(2 * a) + 0.011 * Math.sin(19 * a),
    -Math.atan2(dz, dx),
    0.48 * Math.atan2(dy, Math.hypot(dx, dz)),
    "YZX",
  );
}

export async function airship(scene, instrument, texLoad, camera) {
  const [map, normalMap] = await Promise.all([
    texLoad("airship.webp", true),
    texLoad("airship-surface.webp"),
  ]);
  map.anisotropy = 4;
  const ship = new T.Group();
  ship.name = "Airship";
  ship.scale.setScalar(0.765);
  const hull = instrument(
    new T.MeshStandardMaterial({
      map,
      normalMap,
      normalScale: new T.Vector2(0.71, 0.71),
      roughness: 0.31,
      metalness: 0.46,
    }),
    "airshipHull",
  );
  const trim = instrument(
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.62,
      roughness: 0.266,
    }),
    "airshipTrim",
  );
  for (const material of [hull, trim]) {
    material.envMap = scene.environment;
    material.envMapIntensity = 1.06;
    const compile = material.onBeforeCompile;
    material.onBeforeCompile = (shader, r) => {
      compile(shader, r);
      if (material === hull)
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <normal_fragment_maps>",
          `
      vec3 finish=texture2D(normalMap,vNormalMapUv).rgb;
      vec2 dent=(finish.rg*2.-1.)*normalScale;
      normal=normalize(tbn*vec3(dent,sqrt(max(.001,1.-dot(dent,dent)))));
      roughnessFactor=finish.b;`,
        );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
       vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       float stripe=exp(-110.*(ray.y-.176)*(ray.y-.176));
       outgoingLight+=diffuseColor.rgb*(.08+.52*stripe)*(.5+.5*sunlightAt(vSite));
       #include <opaque_fragment>`,
      );
    };
  }
  const levels = [0, 1, 2].map((i) => {
    const layer = new T.Group();
    layer.add(new T.Mesh(envelope(i), hull), new T.Mesh(fittings(i), trim));
    ship.add(layer);
    return layer;
  });
  const screws = new T.InstancedMesh(fittings(0, true), trim, 2);
  screws.instanceMatrix.setUsage(T.DynamicDrawUsage);
  screws.boundingSphere = new T.Sphere(V(-14, -6, 0), 13);
  ship.add(screws);
  scene.add(ship);
  const matrix = new T.Matrix4(),
    sphere = new T.Sphere(),
    frustum = new T.Frustum();
  let last = -Infinity,
    interval = 0;
  return function update(t) {
    if (t - last >= interval || t < last) {
      flight(t, ship);
      const d = camera.position.distanceTo(ship.position);
      interval = d > 360 ? 1 / 12 : d > 225 ? 1 / 24 : 0;
      last = t;
      const lod = d < 142 ? 0 : d < 289 ? 1 : 2;
      for (let i = 0; i < 3; i++) levels[i].visible = i === lod;
      screws.visible = d < 330;
      if (screws.visible) {
        screws.setMatrixAt(
          0,
          matrix.makeRotationX(t * 14.8).setPosition(-21.92, 0, 0),
        );
        screws.setMatrixAt(
          1,
          matrix
            .makeRotationX(-t * 20.6)
            .scale(small)
            .setPosition(-5.91, -11.76, 0),
        );
        screws.instanceMatrix.needsUpdate = true;
      }
    }
    sphere.center.copy(ship.position);
    sphere.radius = 24 * ship.scale.x;
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    );
    ship.visible = frustum.intersectsSphere(sphere);
  };
}
const small = V(0.51, 0.51, 0.51);
