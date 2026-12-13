import * as T from "three";
import { BX, BZ } from "./bridgeFloor.js";

export async function bridge(scene, loader, texture, instrument) {
  const [distant, close, map, relief, heraldry] = await Promise.all([
    loader.loadAsync("assets/bridge-far.glb"),
    loader.loadAsync("assets/bridge.glb"),
    texture("limestone.webp", true, true),
    texture("limestone-n.webp", false, true),
    texture("heraldry.webp", true),
  ]);
  // The armorial UVs follow the glTF convention. Stone uses repeating world UVs.
  heraldry.flipY = false;
  heraldry.anisotropy = 4;
  const stone = instrument(
    new T.MeshStandardMaterial({
      map,
      normalMap: relief,
      normalScale: new T.Vector2(0.77, 0.77),
      vertexColors: true,
      roughness: 0.83,
    }),
    "bridgeStone",
  );
  const arms = instrument(
    new T.MeshStandardMaterial({
      map: heraldry,
      roughness: 0.43,
      metalness: 0.29,
    }),
    "bridgeArms",
  );
  const layers = [distant.scene, close.scene];
  for (const layer of layers) {
    layer.position.set(BX, 0, BZ);
    layer.traverse((mesh) => {
      if (!mesh.isMesh) return;
      mesh.material = mesh.material.name === "arms" ? arms : stone;
      mesh.receiveShadow = true;
      mesh.castShadow = mesh.material === stone;
    });
    scene.add(layer);
  }
  let near = false;
  return (camera) => {
    const d2 = (camera.position.x - BX) ** 2 + (camera.position.z - BZ) ** 2;
    near = d2 < (near ? 61 : 54) ** 2;
    layers[0].visible = !near && d2 < 540 ** 2;
    layers[1].visible = near;
  };
}
