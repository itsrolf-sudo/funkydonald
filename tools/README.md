# Throne assets

The game uses the prebuilt files in `dist/assets`. The steps below reproduce them if the geometry or materials change.

Run from the repository root after `npm ci`. The mesh packer is gltfpack 1.3.0. Keep `-kv` because the game binds the atlas after loading. The texture generator uses Python 3, NumPy, SciPy and Pillow.

```sh
node tools/throne.mjs /tmp/royal.glb
node tools/throne.mjs /tmp/royal-far.glb --far
for asset in royal royal-far; do
  npx --package=gltfpack@1.3.0 gltfpack -i /tmp/$asset.glb -o dist/assets/$asset.glb -cc -kn -km -noq -kv
done
python3 tools/royal_maps.py
```

The game assembles the steps, runner, platform, ropes' posts and shadow proxy in `src/palace.js`. The surface heights, step dimensions, position and side wall checks are in `src/palaceFloor.js`.
