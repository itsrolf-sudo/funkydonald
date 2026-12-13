#!/bin/sh
# Run from the repo root. The heraldry texture is already included.
# Optional argument: refresh the heraldic UV patch from the supplied PNG.
set -eu
if [ "$#" -gt 0 ]; then
  convert "$1" -crop 600x300+540+140 +repage -quality 98 dist/assets/heraldry.webp
fi
python3 tools/bridge_maps.py
tmp=$(mktemp -d)
for suffix in '' '-far'; do
  flag=""
  if test "$suffix" = '-far'; then flag=--far; fi
  node tools/bridge.mjs "$tmp/bridge$suffix.glb" $flag
  gltfpack -i "$tmp/bridge$suffix.glb" -o "dist/assets/bridge$suffix.glb" -cc -kn -km -kv -vp 16 -vtf -vt 16 -vn 10
done
