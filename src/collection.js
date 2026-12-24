// Pixel coordinates in the common 2:1 museum atlas. The original panel
// numbers are part of the room builders. All artwork uses top-left UVs.
export const collection = { value: null };
export async function prepareCollection(texLoad) {
  const atlas = await texLoad("collection.ktx2", true);
  atlas.flipY = false;
  atlas.anisotropy = 4;
  atlas.needsUpdate = true;
  collection.value = atlas;
  return atlas;
}
export function paintingRect(id) {
  if (id === 0 || id === 13) return [8, 8, 496, 248];
  if (id === 1) return [568, 8, 396, 396];
  if (id === 2) return [520, 420, 240, 148];
  if (id === 12) return [776, 420, 240, 148];
  if (id === 3) return [8, 520, 496, 48];
  if (id >= 4 && id <= 11)
    return [8 + 256 * (id % 2), 270 + Math.floor((id - 4) / 2) * 60, 240, 48];
  if (id >= 14 && id <= 15.5) return [8 + 512 * (id - 14), 584, 240, 432];
  if (id >= 16 && id < 21)
    return [
      1032 + 512 * (id % 2),
      8 + 340 * Math.floor((id - 16) / 2),
      496,
      324,
    ];
  if (id === 21) return [1544, 688, 496, 152];
  if (id === 22 || id === 23) return [1544 + 256 * (id - 22), 856, 240, 156];
  throw new Error("Unmapped collection tile " + id);
}
export function museumUV(id, u, v) {
  const [x, y, w, h] = paintingRect(id);
  if (id === 13) [u, v] = [1 - v, 1 - u];
  return [(x + 1 + (w - 2) * u) / 2048, (y + 1 + (h - 2) * (1 - v)) / 1024];
}
