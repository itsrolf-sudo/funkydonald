# Residence finishes and lighting

The shipped assets live in dist/assets. Normal builds use the checked-in
files and only need npm ci and npm run build.

- After moving a wall, fixture or piece of furniture, update the light positions
  in tools/residence_lighting.py if needed. From the repository root run
  `python tools/residence_lighting.py` with NumPy, SciPy and the game's Node
  dependencies installed. The script calls residence-probes.mjs to sample
  the actual static meshes.
- After editing a surface swatch, run `python tools/architecture_surfaces.py`.
  This additionally requires Pillow and basisu on PATH. Keep the four channels
  linear and independent. RG stores surface slopes, B modulates pigment and
  A controls decorative inlays. The loader selects either KTX2 or WebP.
- Run `node tools/profile-landmarks.mjs` to reproduce the submission counts
  below. Append `--json` to see each camera pose and the median scene update
  time. The camera frustum and both shadow cascades are evaluated independently.

## Submission counts

Mean counts over seven fixed views per district. Shadow figures assume a full
two-cascade refresh. These measurements exclude the player, the separate
character statue, terrain and unrelated systems.

| District | Build | Main draws | Main triangles | Shadow draws | Shadow triangles |
|---|---|---:|---:|---:|---:|
| Washington | v69 | 42 | 90,141 | 43 | 96,855 |
| Washington | Updated | 38 | 72,209 | 39 | 47,511 |
| Palm Beach | v69 | 10 | 114,545 | 8 | 114,029 |
| Palm Beach | Updated | 9 | 84,403 | 8 | 79,403 |

The geometry and instance buffers together shrink by about 2.69 MB.
The two light grids share a single 3.44 MB RGBA8 3D texture and one
1.17 MB gzip payload. The KTX2 atlas adds a 1.93 MB download. It replaces
the optional WebP download on supported devices. Rendering cost also depends
on overdraw, fill rate and texture bandwidth. This CPU-side check cannot
measure full GPU times or device frame rates.
