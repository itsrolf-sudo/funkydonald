import { arcadeEyes } from "../src/civicLight.js";
// Export each estate in world space for the offline reflection bake.
import { readCivicInk } from "../src/civic.js";
import * as T from "three";
import { estate } from "../src/estate.js";
import { washington } from "../src/dc.js";
import fs from "node:fs";
import { galleries } from "../src/roomReflections.js";
import { berths } from "../src/fleet.js";
import { join } from "node:path";
const temp = process.argv[2];
const civic = process.argv.includes("--civic");
const interiors = process.argv.includes("--interiors");
const locations = civic
  ? arcadeEyes
  : interiors
    ? galleries.map(([x, y, z], i) =>
        i < 12 ? [56 + x, 2 + y, -108 + z] : [54 + x, 1 + y, 64 + z],
      )
    : berths;
fs.writeFileSync(join(temp, "positions.json"), JSON.stringify(locations));

for (const dc of civic ? [true] : [true, false]) {
  const scene = new T.Scene();
  const building = (dc ? washington : estate)(scene, (m) => m);
  const floor = new T.Mesh(new T.PlaneGeometry(72, 72).rotateX(-Math.PI / 2));
  floor.position.set(civic ? 100 : dc ? 56 : 54, dc ? 2 : 1, dc ? -118 : 67);
  floor.name = "gardenFloor";
  scene.add(floor);
  building.update(
    1 / 60,
    12,
    new T.Vector3(...(civic ? [99, 2, -104] : berths[dc ? 0 : 3])),
    {
      bank: dc ? 0 : 5e7,
      chapter: 2,
      guests: 0,
      scrutiny: 0,
    },
  );
  if (interiors && !dc) {
    // Both the room furniture and the high-detail loggia are visible on
    // approach. Exclude campaign-only seal upgrades and mobile actors.
    building.update(0, 12, new T.Vector3(54, 2, 53), {
      bank: 5e7,
      chapter: 2,
      guests: 0,
      scrutiny: 0,
    });
  }
  scene.updateMatrixWorld(true);
  let arrays = [],
    mat = new T.Matrix4(),
    im = new T.Matrix4(),
    nm = new T.Matrix3(),
    rgb = new T.Color(),
    pos = new T.Vector3(),
    norm = new T.Vector3();
  scene.traverseVisible((m) => {
    if (
      !m.isMesh ||
      (!civic && m.material?.userData.civic) ||
      m.userData.crowd ||
      m.geometry.attributes.fleetFlags
    )
      return;
    if (
      civic &&
      !m.material?.userData.civic &&
      !m.parent.userData.outdoorLighting &&
      m !== floor
    )
      return;
    let g = m.geometry,
      a = g.attributes;
    if (!a.normal) return;
    for (let k = 0; k < (m.isInstancedMesh ? m.count : 1); k++) {
      mat.copy(m.matrixWorld);
      im.identity();
      rgb.setHex(a.uv && !a.finish ? 0xffebbc : 0xffffff);
      if (m.isInstancedMesh) {
        m.getMatrixAt(k, im);
        mat.multiply(im);
        if (m.instanceColor) m.getColorAt(k, rgb);
      }
      nm.getNormalMatrix(mat);
      let count = Math.min(
        g.drawRange.count,
        g.index?.count ?? a.position.count,
      );
      let d = new Float32Array(count * 13),
        step = 0;
      for (let i = 0; i < count; i++) {
        let j = g.index ? g.index.getX(i) : i;
        pos
          .fromBufferAttribute(a.position, j)
          .applyMatrix4(mat)
          .toArray(d, step);
        pos
          .fromBufferAttribute(a.position, j)
          .applyMatrix4(im)
          .toArray(d, step + 3);
        norm
          .fromBufferAttribute(a.normal, j)
          .applyNormalMatrix(nm)
          .toArray(d, step + 6);
        rgb.toArray(d, step + 9);
        if (a.color) {
          d[step + 9] *= a.color.getX(j);
          d[step + 10] *= a.color.getY(j);
          d[step + 11] *= a.color.getZ(j);
        }
        d[step + 12] = a.finish
          ? a.finish.getX(a.finish.isInstancedBufferAttribute ? k : j)
          : 20;
        if (g.userData.civicInk) readCivicInk(d, step + 9, d[step + 12]);
        if (g.userData.resortPigment && d[step + 12] < 22.5) {
          for (let ch = 9; ch <= 11; ch++) d[step + ch] **= 2;
        }
        if (m.name === "gardenFloor") d[step + 12] = 30;
        if (m.name === "Botanical borders") {
          d[step + 12] = 40 + a.finish.getX(k);
          d[step + 3] = a.uv.getX(j);
          d[step + 4] = a.uv.getY(j);
          d[step + 5] = a.finish.getY(k);
        }
        if (
          m.name === "Box hedges and ornamental trees" ||
          m.name === "Civic hedges and ornamental trees" ||
          m.name === "Garden lanterns and furniture"
        )
          d[step + 12] += 60;
        if (!civic && m.material.userData.museumArt) {
          const u = a.uv.getX(j),
            v = a.uv.getY(j);
          if (u * 2048 < 510 && v * 1024 > 516 && v * 1024 < 573) {
            d[step + 12] = 17;
          } else {
            d[step + 9] = u;
            d[step + 10] = v;
            d[step + 11] = 0;
            d[step + 12] = u > 0.75 && v > 0.666 ? 24 : 23;
          }
        }
        if (a.flow) d[step + 12] = 31;
        step += 13;
      }
      arrays.push(Buffer.from(d.buffer));
    }
  });
  fs.writeFileSync(
    join(temp, dc ? "capital" : "resort"),
    Buffer.concat(arrays),
  );
}
