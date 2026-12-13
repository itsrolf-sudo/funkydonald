# Waterfall performance check

The baseline is f4f5186. Run `node tools/check-river.mjs` from the repository root after installing dependencies to check downhill grade, bank coverage, finite buffers, spray budgets and level selection. The script measures the river update in isolation, with audio inactive. The camera follows the same route for each of 39 measured batches of 600 updates after six warmup batches.

| Measurement | Baseline | Upgrade |
| --- | ---: | ---: |
| Median JavaScript update, ms | 0.00076 | 0.00065 |
| Geometry index and attribute bytes seen along the route | 1,458,440 | 993,948 |
| Maximum simultaneous spray points | 296 | 216 |

The new KTX2 maps transfer about 1.03 MB together, compared with 0.16 MB for the original flow map. With 8-bit-per-pixel block compression and mipmaps, both textures together occupy approximately 1 MiB of GPU texture storage. The WebP fallback uses smaller images. Neither estimate covers the rest of the scene.

## Offscreen comparison

The test host provided only Mesa llvmpipe. A 640 × 360 OpenGL harness used two software raster threads, the exported meshes and water shaders, source texture data before Basis encoding, the rock material calculations and simplified lighting. It omitted gameplay, vegetation, the full atmosphere and postprocessing. Values below are median CPU milliseconds consumed across rendering threads over 25 frames after five warmups. These are software rendering costs. Hardware GPU time and full-game FPS remain unmeasured.

| Camera | Baseline | Upgrade |
| --- | ---: | ---: |
| Bank | 215.6 | 195.1 |
| Bridge | 133.1 | 127.3 |
| Pool close-up | 236.7 | 176.0 |
| Distant view | 55.3 | 46.8 |

Wall-clock time varied with host scheduling. In a separate 17-frame run the bridge and pool medians improved while the bank and distant medians increased. The software driver's timer queries did not track frame completion reliably. Check frame pacing on a physical device before drawing conclusions about 60 FPS.

## Material source

The packed cliff texture uses [Marble Cliff 04 from Poly Haven](https://polyhaven.com/a/marble_cliff_04) under CC0. See `river_textures.py` for the channel packing, procedural streak generation and compression settings.
