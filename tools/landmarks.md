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
| Washington | v70 | 38 | 72,209 | 39 | 47,511 |
| Palm Beach | v69 | 10 | 114,545 | 8 | 114,029 |
| Palm Beach | v70 | 9 | 84,403 | 8 | 79,403 |

The geometry and instance buffers together shrink by about 2.69 MB.
The two light grids share a single 3.44 MB RGBA8 3D texture and one
1.17 MB gzip payload. The KTX2 atlas adds a 1.93 MB download. It replaces
the optional WebP download on supported devices. Rendering cost also depends
on overdraw, fill rate and texture bandwidth. This CPU-side check cannot
measure full GPU times or device frame rates.

## Residence gardens

`src/gardenPlan.js` drives the plantings, paths, fountain locations and
lanterns. Each plot is relative to the middle of the residence. Run
`python tools/garden_ground.py` after editing this plan. Run
`python tools/botanical_atlas.py` after editing a species. The same offline
Python dependencies and basisu CLI apply. The WebP fallback and compressed
KTX2 variants use the same upper-left origin. Ground RGB encodes the paving,
lawn, borders and contact shading. Linear alpha stores the light footprint.

`node tools/check-gardens.mjs` checks assets, terrain heights, collision
positions, the Washington shutdown, the gold conversion and a new term.

| District | Build | Main draws | Main triangles | Shadow draws | Shadow triangles |
|---|---|---:|---:|---:|---:|
| Washington | v70 | 38 | 72,209 | 39 | 47,511 |
| Washington | Gardens | 34 | 39,448 | 34 | 45,727 |
| Palm Beach | v70 | 9 | 84,403 | 8 | 79,403 |
| Palm Beach | Gardens | 12 | 48,159 | 9 | 58,921 |

The two new KTX2 maps total 1.95 MB transferred, about 9.96 MB in
GPU memory for block-compressed RGBA with mips. The alternative WebP
pair downloads about 1.78 MB and requires more GPU memory after decoding.
The Palm Beach view adds three main draw submissions on average while
drawing fewer triangles. Actual frame times require a browser on the
intended hardware.

## Presidential fleet

The six vehicles share three limousine meshes and three helicopter meshes.
All six levels occupy 874,119 bytes of vertex and index buffers in total.
The profile's per-district buffer count covers the meshes initially attached
to the scene, excluding the other detail levels in the shared cache.
Each visible vehicle uses one opaque draw. The stationary cars share their
shadow pass with the gardens. The aircraft have a separate low-detail shadow
range that uses the same rotor angles as the visible blades.

The two UASTC KTX2 textures total 1.62 MB for download and about 2.58 MB
in GPU memory with 8-bit-per-pixel block compression and mipmaps. The WebP
fallback pair downloads 0.55 MB and takes about 10.3 MB after decoding.
Each vehicle samples the corresponding local reflection probe. Moving
characters and temporary props are excluded from the reflection bake.

After editing the insignia or details, run `python tools/vehicle_atlas.py`.
After changing the parking locations or exterior geometry, regenerate the
garden maps, then run `python tools/vehicle_probes.py`. Both scripts use
NumPy, Pillow and basisu on PATH. The livery uses DejaVu fonts and the probe
bake uses ModernGL with EGL and the game's Node dependencies.

Run `node tools/check-fleet.mjs` for placement, gear contact, markings,
detail levels, shadow ranges, and flight clearance. The existing 14 camera
poses in `tools/profile-landmarks.mjs` give these mean submission counts.
Approaching a vehicle activates its full mesh with 7,966 triangles per car
or 6,768 per helicopter. Individual views can cost more than before.

| District | Build | Main draws | Main triangles | Shadow draws | Shadow triangles |
|---|---|---:|---:|---:|---:|
| Washington | Gardens | 34 | 39,448 | 34 | 45,727 |
| Washington | Fleet | 32 | 38,637 | 34 | 44,148 |
| Palm Beach | Gardens | 12 | 48,159 | 9 | 58,921 |
| Palm Beach | Fleet | 12 | 48,188 | 9 | 57,355 |

## Staff, photographers and reception guests

The two residences and the pursuit pool share five original character
meshes in three detail levels. Each visible costume and level uses one
instanced batch. A small RGBA32F texture supplies fourteen joint
transforms, face shape, clothing colours and expression controls per
person. The shadow pass reuses the pose with a 218-triangle silhouette.
Interior guests use the rooms' light field and screen-space occlusion.
Only outdoor characters within 17 m have dynamic shadow casters.

The colour and fabric atlas is stored as linear KTX2 with eleven mips.
Rebuild it with `python -B tools/crowd_atlas.py` from the repo root using
the same tools as the vehicle atlas. The 0.92 MB compressed atlas and
0.28 MB WebP fallback are alternatives. Run `node tools/check-crowds.mjs`
to verify staff visibility, guest unlocks, mute and refuge behavior,
mesh budgets, camera grip, blink and conversation timing, contact with
the radio earpiece and gait grounding.

The full seven-person pursuit pool uses at most 28,133 main-pass
triangles at close range, down from 43,854. Figures approaching the
residences switch from 188–238 triangles to 655–777 around 11 m and
3,797–4,511 around 5 m. The reverse transitions have wider thresholds.
The following are means from the same fourteen landmark views as above.
Across those views the combined main and refreshed shadow passes use
590 draws and 1,305,751 triangles, previously 609 and 1,318,300. Some
individual views have increased workload. These are submission counts
and do not measure device frame times.

| District | Build | Main draws | Main triangles | Shadow draws | Shadow triangles |
|---|---|---:|---:|---:|---:|
| Washington | Reception | 31 | 38,440 | 31 | 41,641 |
| Palm Beach | Reception | 12 | 48,725 | 10 | 57,729 |

## White House protesters

Five individually dressed park advocates occupy the lawn outside the
south drive. The original chapter, scrutiny and deposit conditions
control their visibility. They use the reception pose texture layout,
with a separate row per protester. Each person has a different mesh, so
the index buffer selects the current detail levels for a single draw.
Only changes in visibility or level rebuild that selection. Small shadow
silhouettes share the animation and use the same index buffer.

Rebuild the artwork with `python tools/placards.py` using Pillow, NumPy
and basisu on PATH. Five painted fronts and three weathered backs share
one 1024-square mipmapped atlas. The KTX2 download is 1.11 MB. Devices
using the WebP fallback download 0.36 MB instead. The new crowd geometry
increases total district buffer storage by about 0.97 MB.

Run `node tools/check-protest.mjs` to exercise the campaign gates, right
arm reach, jaw movement, fixed foot positions, level changes, draw ranges
and animation throttling. Use `node tools/profile-landmarks.mjs --protest`
to compare the nine White House camera angles. Totals include the entire
district, with both shadow cascades refreshed at each angle.

| Build | Main and shadow draws | Main and shadow triangles |
|---|---:|---:|
| Reception | 692 | 884,643 |
| Protesters | 627 | 882,314 |

Close views submit more triangles in the main pass. Culling, lower detail
at distance and the simplified shadows offset that increase over the
sampled angles. These counts do not establish GPU time or frame rate.

### Sound at the south drive

The protesters share a 267 KiB stereo crowd recording created with Sound.
Its two channels follow the left and right portions of the line. Each
mix follows the same emphasis and jaw cues as the people in that group.
The soundtrack contains ambient voices without a separate chant track.

The existing audio context decodes the clip on approach, after a player
gesture. The mix updates at most 25 times per second, even if the actors
are outside the camera view. Individual voices fade out by 42 world units.
A low-pass filter softens distant voices and muffles sound through the
White House walls. Playback stops on departure and the game releases the
decoded buffer after 12 seconds away.

Run `node tools/check-protest-audio.mjs` to check the timing, panning,
distance fade, doorway, campaign gates and source lifetime with a mock
audio context. For a listening check, walk along the line, turn around,
move through the front entrance and then travel away from Washington.

### Reception voices and camera shutters

The press line and reception rooms use two mono ambience recordings from
Sound. Each conversational group pans independently. An actor's speaking
envelope controls how much that person contributes to the group's position
and level. Photographers exchange remarks between shots. Guests use the
same alternating turns as the facial animation.

The audio mixer samples the group positions at up to 20 Hz. It tests the
existing room walls and doorways for obstruction. Press chatter fades out
by 18 world units, guests by 23 and shutters by 25. The four camera samples
share a mono WAV with their indoor variants at 375 ms intervals. The first
four slots are dry and the last four include short reflections. Camera
events follow the flash clock every frame, including at reduced detail.
Pursuing photographers use the same samples at their existing flash event.

The three files total about 512 KiB. The game decodes them on demand and
uses at most four reception loops and five concurrent camera sounds. Run
`node tools/check-reception-audio.mjs` to check the flash frames, conversation
timing, mute and guest thresholds, stereo direction, attenuation, playback
limits, fast travel and cleanup. Listen from the south drive, the East
Room and both sides of the Palm Beach reception hall with headphones.

### Engine and rotor sounds

All four cars idle at their parking positions. The hood emitters share one
recording with different offsets and slight differences in idle speed.
Both aircraft use separate turbine and rotor tracks. A changing flight load
and radial velocity affect the turbine. The blade sounds follow the rotor
clock shared by the visible aircraft and its shadow. Marine One has 30 blade
passes per loop at 5 radians per second. Executive One has 120 at 27 radians
per second. The Mar-a-Lago aircraft also flies before the pad unlocks.

The four original effects from Sound were trimmed, equalized and looped
offline for this game. The 32 kHz mono MP3s total about 293 KiB. Keep the
250 ms loop handles on either side of each file. Spatial updates run at most
25 times per second. Playback fades out by 26 world units for a car, 48
for Marine One and 86 for Executive One. The game releases decoded clips
after 12 seconds away. The camera can turn away without muting the vehicles.

Run `node tools/check-fleet-audio.mjs` to verify the six source positions,
rotor timing, campaign states, distance and wall attenuation, playback
limits and fast travel. Listen along the White House drive, walk behind
the west wing and visit the Palm Beach pad during a departure.

### Fountain audio

Both White House fountains and all three Mar-a-Lago fountains use their
pool meshes for spatial placement. The water shader and audio share the
jet layout, spray seeds, pressure curve, game clock and campaign switch
in `src/fountainCues.js`. The White House fountains turn off at $1 million.
The Palm Beach fountains keep running through the gold upgrade.

The three original effects from Sound were edited offline into a long
cascade loop, a close spray loop and five short splashes (310 KiB total).
Keep the 250 ms handles on the loops. Each nearby basin combines all eight
jets into one stereo spray layer. Only clusters of arriving droplets trigger
an accent, with at most one accent per basin. The game updates the mix at
most 25 times per second, loads the shared clips on approach and releases
decoded audio after 12 seconds out of range.

Run `node tools/check-fountain-audio.mjs` to check the five basins, droplet
timing, stereo, distance fade, walls, travel, pause and campaign changes.
Listen beside the south pool and walk east past the drive. In Palm Beach,
turn between the two parterres and compare the west fountain outside and
from inside the building.

## Residence architecture and art pass

The playable footprints and campaign routes determine the room arrangement.
Public rooms use recognizable furnishings, proportions, colors and trim.
The private suite, service rooms and vault are fictional. The reference
photos below informed the modeling. The four historic paintings displayed
in the game are credited in [the art notes](../licenses/residence-art.txt).

- [North and south façades](https://commons.wikimedia.org/wiki/File:White_House_north_and_south_sides.jpg) and [the Rose Garden](https://commons.wikimedia.org/wiki/File:White_House_Rose_Garden.jpg)
- [Oval Office in 2017](https://commons.wikimedia.org/wiki/File:View_of_Oval_Office_in_2017.jpg), [East Room](https://commons.wikimedia.org/wiki/File:WHClintonEastroom.jpg) and [Cross Hall](https://commons.wikimedia.org/wiki/File:White-house-floor1-cross-Hall.jpg)
- [Mar-a-Lago Club photographs](https://www.maralagoclub.com/) of the tower, pool terrace, living room and ballroom
- [Historic American Buildings Survey, Mar-a-Lago](https://www.loc.gov/pictures/item/fl0181/) and [living room looking southwest, 1967](https://commons.wikimedia.org/wiki/File:Mar-a-Lago,_Living_Room_looking_southwest_(1967).jpg)

After architectural or lighting edits, run the following in order with
the dependencies listed above. Both reflection bakes require EGL.

1. `python tools/architecture_surfaces.py`
2. `python tools/collection.py` uses the credit list, DejaVu fonts, the four
   portrait JPEGs and the exchange displays from civic-lite.webp. Set
   `MUSEUM_CACHE` to a folder of the five named .img files and land.json
   to work offline.
3. `python tools/residence_lighting.py`
4. `python tools/vehicle_probes.py --interiors`
5. `python tools/vehicle_probes.py`
6. `node tools/check-residences.mjs`

The 28 static panoramas in galleries.ktx2 correspond to the positions in
src/roomReflections.js. They use octahedral mapping and mirrored gutters.
The game corrects their perspective within each room and softens the image
according to material roughness. Moving characters are excluded from these
reflections. The gallery atlas uses one texture unit on reflective materials
and adds no scene passes. The two residence builders and initial texture
uploads run in separate loading tasks. Interior shaders warm up against
the HDR render target before the player gains control.

### Benchmark against the previous public build

Measured with Node 24 using `node tools/profile-landmarks.mjs --json`
and the same seven views per building. CPU times are medians of five
alternating runs per revision. They cover the district update alone.

| District | Build | Draws | Triangles | Shadow draws | Shadow triangles | Update ms |
|---|---|---:|---:|---:|---:|---:|
| Washington | v78 | 30 | 38,042 | 27 | 39,396 | 0.0211 |
| Washington | Architecture pass | 30 | 36,225 | 27 | 27,905 | 0.0151 |
| Palm Beach | v78 | 12 | 48,725 | 10 | 57,729 | 0.0104 |
| Palm Beach | Architecture pass | 12 | 46,962 | 10 | 51,327 | 0.0091 |

Including the nine additional views from `--protest`, main draws fell from
546 to 529, main triangles from 978,461 to 928,157 and shadow triangles
from 1,191,098 to 944,082. Individual views vary. Attached geometry buffers
fell from 8,898,415 to 8,216,097 bytes. The added reflection texture costs
about 756 KiB with 8-bit-per-pixel block compression and mips, or 2.95 MiB
for the decoded RGBA fallback. Changes to the runtime assets add 664,900
bytes on the KTX2 path or 245,231 bytes on the WebP path before transport
compression. These figures exclude the JavaScript bundle. GPU frame times,
actual browser memory and sustained FPS require testing on player hardware.

## Capitol Hill and Wall Street

The public Rotunda, a legislative chamber, Statuary Hall and the exchange
trading floor are walkable interpretations at the scale of the campaign map.
They share existing mission entrances, paths and destinations. The chamber,
desks, bronze and marble statues, compass inlays, gardens and street furniture
were designed for this map. Quoted securities and prices are fictional.
The ribbon turns red during the existing crash event. Looking up near these
landmarks lifts the view over the character so the ceiling is visible.

Public references include the [Architect of the Capitol's Rotunda](https://www.aoc.gov/explore-capitol-campus/buildings-grounds/capitol-building/rotunda),
the [U.S. Capitol](https://en.wikipedia.org/wiki/United_States_Capitol),
[the trading floor and Broad Street elevation](https://en.wikipedia.org/wiki/New_York_Stock_Exchange_Building)
and [Wall Street](https://en.wikipedia.org/wiki/Wall_Street).
Artwork credits and the original federal image URLs are in
[licenses/civic-art.txt](../licenses/civic-art.txt).

### Runtime and asset preparation

The architecture uses a common finish library, a mipmapped art and screen
atlas, twelve local reflection captures and a 112 × 152 × 36 RGBA light field.
The field follows the static meshes and the lighting of the lamps, clerestory
and skylights. It also lights the player and the existing volume pass.
Reflections omit moving actors. The ticker scrolls, the clock above
the bell advances from 10:09 and the desk charts are painted into the atlas.
The game samples the panoramic images directly with no extra scene pass.

For an asset rebuild after npm ci, use Python with Pillow, NumPy, SciPy,
ModernGL with EGL and basisu on PATH. Normal builds require none of these.

1. Run `python tools/civic_atlas.py` to pack the public art, fasciae and
   signs. AOC_CACHE optionally points to downloaded files named with the
   source keys and .img extension in civic-art.txt.
2. Run `python tools/civic_lighting.py` after moving walls or lamps.
3. Run `python tools/vehicle_probes.py --civic` to rebuild the twelve
   padded octahedral maps from that geometry, artwork and lighting.
4. Run `npm run build`, `node tools/check-civic.mjs` and
   `node tools/check-civic-routes.mjs`. The latter exercises the game's
   collision and navigation code on 33 campaign waypoints, 10 local
   triggers, the Capitol wings and three exchange entrances.

### Matched-view benchmark

Compared against 7bc7645 (v79) with Node 24 in the same workspace. Use
`node tools/profile-landmarks.mjs --civic --motion --json`, with the
same profiling script on both revisions. Each sample includes Washington
and surrounding buildings that survive culling. Each shadow refresh covers
both dynamic cascades. Moving camera timings rotate and translate the camera
at every sampled update. Figures are the medians of five alternating runs
of the district update, excluding camera setup and rendering.

| Exterior measure | v79 | Civic upgrade |
|---|---:|---:|
| Views | 14 | 14 |
| Main pass draws, total | 351 | 297 |
| Main pass triangles, total | 375,712 | 322,676 |
| Shadow draws, total | 545 | 314 |
| Shadow triangles, total | 563,756 | 354,680 |
| Stationary camera median, ms | 0.0256 | 0.0080 |
| Moving camera median, ms | 0.0473 | 0.0118 |
| Moving camera 95th percentile, ms | 0.4252 | 0.2545 |
| Attached geometry buffer bytes | 3,003,858 | 4,846,752 |

The seven `--inside` views averaged 12 main draws and 9,281 triangles.
The previous buildings were solid, so there is no matching interior baseline.
Extra assets total 2,206,296 bytes on the KTX2 path and 1,352,356 on the
WebP path before transport compression, excluding JavaScript. The decoded
lighting field is 2.34 MiB. Geometry totals exclude CPU culling tables,
textures and driver allocations. Results vary by view. These measurements
do not establish GPU time, total memory, browser FPS or device thermals.

## Residence detail and lighting benchmark

The Washington changes cover the two porticos, window surrounds, flags,
ceilings, furniture, briefing backdrop and galleries. In Palm Beach, look
for stepped chimneys, clay ridges, shaded balconies, the coffered ballroom,
salon paintings and the tiled pool. Formal rose beds and lamp standards
distinguish the lawns from the coastal beds and tropical rosettes. The
references above inform these visual interpretations. The private rooms
and resort collection are fictional.

The lighting grid now includes emissive fittings and stops tracing at each
daylight opening. A second direction into the existing lawn panoramas
provides the view through the glazing. Reflected furniture and outdoor
scenery remain static while the viewing angle, lighting and shadows change.
The new KTX2 artwork replaces a runtime canvas. Both sites share it. A
1440 × 720 WebP limits fallback memory on devices without block compression.
The scene retains the existing staged construction and shader warmup.

### Comparison with v80

Run `node tools/profile-landmarks.mjs --motion --json` on a5660ee and
the current revision. The same seven camera poses per district include
the title view, exterior approaches, interior rooms, campaign variations
and distant views. Counts below are sums over each set of seven, including
both cascades per shadow refresh. Update times in milliseconds are the
medians of five alternating Node 24 runs with the camera in motion.

| District | Revision | Main draws | Main triangles | Shadow draws | Shadow triangles | Update median | Update p95 |
|---|---|---:|---:|---:|---:|---:|---:|
| Washington | v80 | 188 | 224,517 | 160 | 141,762 | 0.00596 | 0.12547 |
| Washington | New | 175 | 204,000 | 130 | 131,222 | 0.00787 | 0.15235 |
| Palm Beach | v80 | 87 | 328,732 | 67 | 359,292 | 0.08239 | 0.26020 |
| Palm Beach | New | 81 | 263,230 | 67 | 328,564 | 0.00416 | 0.17661 |

The 14 views together submitted 15.5% fewer main triangles and 8.2%
fewer shadow triangles. Results vary by view. The 95th percentile for the
Washington update rose by 0.027 ms and Palm Beach fell by 0.084 ms. The
additional nine protest views dropped from 317,220 to 302,920 main
triangles. Attached geometry increased from 10,058,991 to 10,668,142
bytes. The 2048 × 1024 atlas at 8 bits per pixel with mips saves about
2.67 MiB of GPU storage versus the old 1024 × 1024 RGBA canvas with mips.
Actual texture formats depend on the device. Changed asset downloads add
1,925,935 bytes with KTX2 or 315,259 bytes with WebP before transport
compression, excluding JavaScript.

The CPU benchmark excludes camera setup, rendering, other game systems and
loading. Buffer totals exclude CPU visibility tables and driver allocations.
Full frame times, thermal throttling and sustained FPS need in-browser tests
on the target devices.

## Capitol and Wall Street detail pass

The new photography-based details use the Rotunda and exchange references
above, including the Architect of the Capitol collection. The chamber,
Statuary Hall, and Broad Street offices are adapted to the existing game
map. Prices on the displays are fictional.

The Capitol's fluted shafts and the Exchange's six columns derive groove
direction from the shaft centres in metres. Their silhouettes use smooth
tapers and the shader fades the channels at a distance. The dome rosettes,
chamber seal, motto, street signs, keyboard, and additional monitor layout
share spare space in the original 1536 × 1024 sheet. The large Exchange
banner now samples the same woven material as the smaller flags.

The four indoor panoramas and eight exterior views are baked from the models.
The shader separates transmitted light at windows from reflections on the
glass. The lighting bake traces clerestory, wing and skylight illumination
to their apertures, accumulating shade behind nearby furnishings. The same
light field supplies the existing volumetric pass. It retains its v81 size.
The interior visibility check runs separately and sleeps when the rooms
are out of range.

### Matched views against v81

Run `node tools/profile-landmarks.mjs --civic --motion --json` and
`node tools/profile-landmarks.mjs --inside --motion --json` on 406aa32
and the updated source. Each row totals the fourteen approaches or seven
indoor views, including any other visible parts of the district. Shadow
submissions count both cascades. Timings in milliseconds are medians of
five alternating Node 24 runs, rotating and translating the camera.

| Views | Revision | Main draws | Main triangles | Shadow draws | Shadow triangles | Update median | Update p95 |
|---|---|---:|---:|---:|---:|---:|---:|
| Approaches | v81 | 287 | 298,905 | 281 | 341,888 | 0.01062 | 0.20528 |
| Approaches | v82 | 273 | 274,603 | 281 | 320,984 | 0.01306 | 0.17217 |
| Interiors | v81 | 81 | 59,332 | 152 | 177,876 | 0.00617 | 0.12632 |
| Interiors | v82 | 68 | 47,944 | 152 | 168,404 | 0.01067 | 0.12111 |

Across 21 views the main pass used 27 fewer draws and 10.0% fewer triangles.
The two shadow cascades used 5.8% fewer triangles at the same draw count.
Median moving-camera updates cost an extra 0.00244 ms outside and 0.00450 ms
inside. The 95th percentile fell in both samples. These are CPU times for
the district update only. Full frame time, sustained FPS and GPU cost on
desktop and mobile require device testing.

Attached geometry buffers fell from 4,908,855 to 4,860,157 bytes. The
larger reflection sheet adds about 162 KiB with 8-bit-per-pixel block
compression and mipmaps, or 648 KiB with uncompressed RGBA and mipmaps.
The two sheets and light field together add 162,058 bytes of downloads
with KTX2 or save 21,094 bytes with the WebP fallback, excluding JavaScript.

## Capitol and Wall Street crowds

Thirty fictional characters share five costumes and the same 14-joint
animation system as the residence guests. The Capitol has debating pairs in
the Rotunda, chamber, Statuary Hall and plaza. The Exchange has two pairs
out front and six people at its existing trading stations. Four of the
thirty walk short routes, including two security patrols. Their paths
avoid the trading posts, columns, mission markers and coin locations.
These are ambient roles with no new collision walls or quest state.

The hands follow the tilted keyboards and earpieces. A shared conversation
clock alternates the speakers. The market event offsets each trader's
startle and faster hand movements. Patrol speed integrates to stride phase
through acceleration, pauses and turns. Near faces have articulated lids,
irises and jaws. Wearer-specific shaping and palettes distinguish people
in each instanced batch.

The three LODs use the same material and joint texture, with byte-packed
normal and UV channels. The news decal shares its original tile with the
Exchange credential and two security insignia. The 1024 × 1024 atlas gains
4,070 bytes in KTX2 or 9,836 bytes in the WebP fallback. Regenerate it with
`python tools/crowd_atlas.py` using the motorcade atlas dependencies.

Run `node tools/check-civic-crowds.mjs` for the 24-second pose sweep,
gesture, clearance, budget and doorway checks. The test also verifies the
PCF shadow index reduction against the unfiltered geometry and the game's
fixed sun. A changed sun direction, shadow filter or double-sided material
requires reviewing that optimization.

### Matched views against v82

Same 21 views and five alternating Node 24 runs as above, comparing
`5c48c80` with the crowd build. CPU update times are in milliseconds
during camera movement. Each shadow total assumes both cascades refresh.

| Views | Revision | Main draws | Main triangles | Shadow draws | Shadow triangles | Update median | Update p95 |
|---|---|---:|---:|---:|---:|---:|---:|
| Approaches | v82 | 273 | 274,603 | 281 | 320,984 | 0.01387 | 0.19532 |
| Approaches | v83 | 322 | 276,541 | 297 | 271,714 | 0.03035 | 0.30731 |
| Interiors | v82 | 68 | 47,944 | 152 | 168,404 | 0.01023 | 0.10119 |
| Interiors | v83 | 66 | 58,458 | 98 | 86,938 | 0.02031 | 0.17338 |

The main pass adds 3.9% more triangles overall and averages 2.24 extra
draws per view. Shadow triangles fall 26.7%. The district adds about
0.010–0.0165 ms to median CPU updates. Attached geometry and instance
buffers grow from 4,860,157 to 5,490,831 bytes. The extra pose table uses
30,720 bytes. These figures exclude driver allocations, load time and the
rest of the game. Different passes have different GPU costs. Sustained
frame rate and thermal performance still require device testing.

## Residence lighting and craftsmanship

The new White House South Portico follows the curved bays and projecting
upper balcony in the [façade photographs](https://commons.wikimedia.org/wiki/File:White_House_north_and_south_sides.jpg).
The [East Room](https://commons.wikimedia.org/wiki/File:WHClintonEastroom.jpg)
informed the piano, gilded mantel furniture, tall drapes and chandelier
spacing. The [Oval Office](https://commons.wikimedia.org/wiki/File:View_of_Oval_Office_in_2017.jpg)
informed the window treatment, cabinet woods, paired flags and warm cove.
The gardens combine pruned flowering standards, forked cherry trees, rose
and alyssum crescents, carriage lights and refinished fountain bowls.
One low piano collision box was added clear of mission and guest positions.

The [Mar-a-Lago Club](https://www.maralagoclub.com/) photographs and the
[Library of Congress HABS record](https://www.loc.gov/pictures/item/fl0181/)
informed the tower, arched stone surrounds, roof tile profiles, ironwork,
palms, lounge furniture and arcade details. The ornament inside the
ballroom draws on the [1967 living room survey](https://commons.wikimedia.org/wiki/File:Mar-a-Lago,_Living_Room_looking_southwest_(1967).jpg).
There are twelve furnished salon bays, a pool terrace with scalloped
parasols, folded heliconia leaves and an updated vault. Both locations
preserve the game's compact layout. Private rooms and the vault are
fictional. The linked images served as visual references.

### Materials and rendering

- Rebuild using the [residence bake steps](#residence-architecture-and-art-pass).
  The 1536-square linear finish atlas still packs 16 mipmapped surfaces.
  The revised relief includes foil seams, lime pits, overlapping terracotta
  edges, marble inlay, parquet stringing and distortions in the rolled glass.
- Soft shadows between lamps, partitions and furniture come from tracing
  the static lighting grid at bake time. Window light and warm wall bounce
  share the existing 160 × 112 × 48 texture. Glossy fittings and polished
  floors use the same lamp positions for their moving highlights. Nearby
  windows project the transmitted ray into the room separately from the
  garden reflection. The 28 reflection captures contain static scenery.
- Downloads and decompression overlap staged texture uploads before play.
  The resort packs most vertex tints with a square-root encoding. Printed
  art keeps 16-bit coordinates. Check that new materials using the resort
  builder also decode the vertex tint in the offline probe exporter.
- The visibility pass tests flat trim and correctly wound panels in groups.
  A separate immutable index range drops backface-culled triangles from
  both PCF shadow passes under the fixed sun. Wind and water remain dynamic.
  Run `node tools/check-residences.mjs` to check the instance attribute
  alignment, shadow orientation, map bounds, startup order and campaign
  transitions. Recheck shadow filtering if the sun direction ever moves.


### Matched residence views against v83

Five alternating Node 24 runs of `node tools/profile-landmarks.mjs --motion --json`
compare v83 (`7fd9168`) with this pass. Totals cover seven camera setups
at each residence. Shadow totals include both cascades. The last two
columns are the median across runs of each moving-camera CPU update
statistic, in milliseconds. Buffer sizes include geometry and instances.

| Location | Build | Main draws | Main triangles | Shadow draws | Shadow triangles | Buffer bytes | Median ms | p95 ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| White House | v83 | 174 | 202,674 | 130 | 122,803 | 5,490,831 | 0.01054 | 0.17889 |
| White House | v84 | 174 | 193,951 | 130 | 105,199 | 5,483,744 | 0.00949 | 0.17309 |
| Mar-a-Lago | v83 | 81 | 263,230 | 67 | 328,564 | 5,759,287 | 0.00474 | 0.21820 |
| Mar-a-Lago | v84 | 81 | 232,743 | 67 | 268,924 | 5,246,805 | 0.00515 | 0.25340 |

Across those views main triangles fall 8.4% and shadow triangles fall
17.1%. Draw totals are unchanged. Individual views vary. A separate
nine-camera walk past the rally on the lawn used 210 main draws instead of
207, with 285,373 main triangles instead of 297,612. Its 215 shadow draws
fell from 193,618 to 167,266 triangles.

The new culling and shading have costs. The resort's moving p95 update
increased by 0.0352 ms. The White House p95 fell by 0.0058 ms. Nearby
glazing can sample both sides of the room. The three compressed material
and reflection maps plus the room light field grew by 53,717 bytes on
the KTX2 path or 17,261 bytes with WebP fallback. Map dimensions and
sample counts in the static grids are unchanged.

These measurements exclude the rest of the game, the graphics driver,
GPU frame time, downloads and thermal throttling. The offline material
renders were inspected in software. To assess the 60 FPS target, profile
the same routes in a browser on the target hardware with shadows enabled,
including the transition from the garden to each interior.

## Capitol and Exchange craftsmanship

The [public photographs and artwork credits](#capitol-hill-and-wall-street)
guide both districts. Both retain the campaign's proportions, entrances,
waypoints and interaction geometry. Prices and office layouts are fictional.

- The Capitol has rolled dome seams, a more articulated bronze figure at
  the summit, carved capitals, divided windows and hanging lanterns.
  A brass gallery runs below the Rotunda clerestory. Serpentine and onyx
  bands echo the stone compass. Each framed painting has a warm wash from
  above. Look for the arched lunette in Statuary Hall and the clerk stations,
  green glass lamps and gavel in the chamber.
- The Exchange has bronze entry doors, relief beneath the pediment, a
  folded banner and cantilevered quotation galleries. Desk displays
  alternate between price depth and candlestick charts. Row highlights
  travel down the screens and dim during the campaign's market crash.
  On the surrounding towers, blinds and office partitions move at
  different depths as the player passes.
- Dogwoods, street trees, flowering borders and clipped hedges surround
  the paths. Both districts use shaped iron benches, stone edging and
  cast lamps. The Broad Street shade sits above the walking route.
- Rebuild the assets in the order documented under
  [Runtime and asset preparation](#runtime-and-asset-preparation).
  Ten offline rays per voxel estimate upper hemisphere occlusion at
  three distances. The light field includes blocked paths from lamps
  and bounced light under the apertures. Warm gallery light and cooler
  skylight use the existing six volume samples. Grazing reflections use
  the updated twelve static captures and projected ceiling highlights.
  Moving actors still do not appear in the captures.
- Ordinary tints use three perceptually encoded bytes. The same bytes
  hold two 12-bit half-texel coordinates on printed surfaces. Wind weights
  and flag UVs retain 16 bits per channel. The offline exporter mirrors
  the vertex shader's decoding. The atlas, light field and reflection
  maps retain their original dimensions. Smaller visibility cells
  (2.68 m outside and 2.47 m inside) reduce submissions behind opaque
  partitions. The visibility pass skips walls whose projected extent
  cannot reach the batch.

### Matched civic views against v84

Run `node tools/profile-landmarks.mjs --civic --motion --json` and
`node tools/profile-landmarks.mjs --inside --motion --json`. Each row
covers either 14 exterior cameras or seven interior cameras. Counts are
totals across views. Shadow totals include two cascades. CPU times in
milliseconds are medians of five alternating Node 24 runs per build,
including the 95th percentile within each moving run.

| Cameras | Build | Calls | Triangles | Shadow calls | Shadow triangles | Static CPU | Moving CPU | Moving p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Exterior | v84 (088ae27) | 322 | 257,578 | 299 | 237,562 | 0.02537 | 0.02947 | 0.35755 |
| Exterior | v85 | 323 | 253,449 | 299 | 234,082 | 0.02552 | 0.02692 | 0.27833 |
| Interior | v84 (088ae27) | 66 | 55,311 | 98 | 77,274 | 0.01644 | 0.01432 | 0.14994 |
| Interior | v85 | 66 | 54,804 | 98 | 75,534 | 0.01425 | 0.01563 | 0.13987 |

The DC builder's geometry and instance buffers fell from 5,483,744 to
5,263,325 bytes. The combined civic sheet, light field and reflection
maps fell by 121,107 bytes with KTX2 or 235,615 bytes with WebP. The
main bundle grew by about 18 kB before transfer compression. The final
visibility margins cost one extra exterior draw across 14 views.
The new wall rejection gave the same per-view triangle and draw totals
as the previous rejection logic with identical geometry and visibility
margins in the exterior suite and 240 additional camera poses.

These are CPU update costs and submission counts for the DC builder.
The moving indoor median rose by about 0.0013 ms. Timing noise across
runs exceeds small differences like this. The additional surface shader
work needs testing on physical hardware. These measurements exclude
rasterization, driver time, the rest of the game and mobile thermal
effects. They cannot establish a 60 FPS frame rate.

## White House and Palm Beach finishes

The public source photographs, artwork credits and rebuild order appear in
[Residence architecture and art pass](#residence-architecture-and-art-pass).
This revision also draws on the [White House elevations](https://commons.wikimedia.org/wiki/File:White_House_north_and_south_sides.jpg),
[East Room](https://commons.wikimedia.org/wiki/File:WHClintonEastroom.jpg),
[Oval Office](https://commons.wikimedia.org/wiki/File:View_of_Oval_Office_in_2017.jpg),
[Cross Hall](https://commons.wikimedia.org/wiki/File:White-house-floor1-cross-Hall.jpg),
[Mar-a-Lago Club photographs](https://www.maralagoclub.com/) and the
[Historic American Buildings Survey](https://www.loc.gov/pictures/item/fl0181/).
Both buildings keep the campaign's compact proportions and room arrangements.
The private salons, underground vault and campaign upgrades are fictional.

- At the White House, look up for the returns on the Ionic capitals,
  standing roof seams and radial transoms. In the Oval Office the carved
  drawer faces sit under the flag pair and graduated curtain fringe.
  A palmette fills the centre of the ceiling. The East Room has new
  cut-glass baskets, chains of crystal drops and gilded mirrors. Each
  portrait has an inner gilt liner and a pool of light over the canvas.
- In Palm Beach, fanlights have copper ribs and glazed inserts. Bronze
  pulls, leaf marquetry and the inlaid monogram dress the entry. Inside,
  look for the verde antique marble border, embroidered braid, pleated
  valances, reception bell, guest folio and glassware. The pool terrace
  has adjustable teak loungers. Stamped ingots and Art Deco ceiling ribs
  belong to the vault.
- Both gardens use new flower profiles, shaped benches, stone edging
  and urns. Water wakes follow the existing fountain impact positions.
  All 86 garden collision bounds were checked against the previous build.
- Sculpted and woven finishes use the same 16 mipmapped swatches as
  before. The residence light field traces upper hemisphere occlusion
  over three distances and spreads two bounces from pale and amber
  materials. Sunlight through the fanlights follows their arched shape.
  The same six samples in the existing atmospheric pass pick up sky,
  lamps, direct light and local occlusion. No additional shadow map or
  full-screen pass is required. The 28 gallery and six vehicle reflection
  captures contain static scenery. Glazing projects the transmitted ray
  into a separate room or garden. Movable actors are absent from mirrors.
- Both sets of museum coordinates now share the civic sheet's 12-bit
  packing convention for mixed Palm Beach meshes. The respective widths
  are 2048 and 1536 pixels. The separate White House paintings retain
  their dedicated UVs. Keep the GPU decode in sync with the exporter.
  Existing parallel downloads, staged uploads and room shader warmup
  remain in place. The visibility cache tests the current gates of the
  resort batches and their parents before rebuilding index ranges.
  `node tools/check-residences.mjs` checks the atlas, appearance of
  unlocked items under a stationary camera and the two shadow ranges.

### Matched residence views against v85

Five alternating Node 24 runs of `node tools/profile-landmarks.mjs --motion --json`
compare v85 (`7d5b0a4`) with this pass. Totals cover seven camera setups
at each residence. Shadow totals include both cascades. The last two
columns are the median across runs of each moving-camera CPU update
statistic, in milliseconds. Buffer sizes include geometry and instances.

| Location | Build | Main draws | Main triangles | Shadow draws | Shadow triangles | Buffer bytes | Median ms | p95 ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| White House | v85 | 174 | 193,758 | 130 | 104,959 | 5,263,325 | 0.00875 | 0.18405 |
| White House | v86 | 171 | 172,641 | 130 | 104,383 | 5,348,136 | 0.00782 | 0.19132 |
| Mar-a-Lago | v85 | 81 | 232,743 | 67 | 268,924 | 5,246,805 | 0.00503 | 0.24212 |
| Mar-a-Lago | v86 | 81 | 230,531 | 67 | 264,240 | 4,989,027 | 0.00617 | 0.17204 |

Across the 14 cameras, main triangles declined 5.5% and shadow triangles
declined 1.4%. The DC builder needs 84,811 additional buffer bytes.
Palm Beach saves 257,778 bytes. Together they save 172,967 bytes.
DC moving p95 rose by 0.00727 ms and the resort moving median rose by
0.00114 ms. Small timing differences fluctuate across runs. The nine
texture and lighting outputs retain their original dimensions. Transfer
increased 53,591 bytes on the KTX2 path or 127,067 bytes on the WebP
fallback, before accounting for the application bundle.

These are processor timings for the individual landmark updates. They
exclude GPU and driver work, fragment-shader cost, the remaining game
systems and mobile thermal limits. Ten daylight and ten dusk views were
reviewed using the offline EGL scenery renderer. It omits moving crowds,
the full sky, water animation and the live post-processing chain. A 60 FPS
claim requires full-game measurements on target hardware.

## Capitol and Wall Street lighting and finishes

This pass uses the [public architectural and art references](#capitol-hill-and-wall-street)
and keeps the campaign layouts. The furniture, interior finishes and formal
planting are interpretations for the playable spaces.

[View the ten architectural studies](./civic-v87.webp). The left column
shows the Capitol, the right column Wall Street. These are offline EGL
checks of the game meshes, materials, lighting and reflections. The
standalone renderer omits actors, sky, volumetrics and dynamic shadows.

- At the Capitol, look up from the new garden seal for the coffered
  portico, lined iron window hoods and rolled ribs. Inside, the Rotunda
  has a bronze fanlight, an eagle above the paneled doors, verde marble
  dado panels and beaded picture liners. A ring of 36 stars surrounds
  the fresco. The chamber and Statuary Hall have tailored drapery, new
  trim on the furnishings, upholstery and richer carpet borders.
- Along Broad Street, stepped bronze towers contrast with the stone
  bases and projecting sills of the older blocks. The Exchange has
  sculpted capitals, paired torches and raised entry rails. Look for
  the pitched skylight liners and the bronze grille behind the bell.
  The dealer stations have angled displays with a dark glass edge,
  bid bars and price markings. The glass catches nearby reflections.
- The park has flowering borders, deep green benches and thirteen
  brass stars around a blue seal. The street has a sunburst pavement
  compass, tapered planters and new oak seating. The two sites share
  the existing plant materials, light anchors and collision volumes.

The [asset rebuild](#runtime-and-asset-preparation) also tags pale
stone, warm surfaces and greenery during voxelization. Two offline
diffuse bounces give the galleries reflected window light and warmer
pools under the fixtures. A more directional contact term darkens the
undersides of ledges. The same four channels serve the buildings,
actors and atmosphere. The six existing haze samples now follow the
incoming light in each hall. The trading screens use the existing
reflection sheet within 14 metres. There are no new render targets,
full-screen passes or shadow-casting lights.

The exterior culler skips closed detail batches and refreshes them
as soon as they reopen. When the camera is inside the Capitol with
the entrance out of view, the opaque inner dome hides the upper
outer shell. The colour pass rejects whole exterior cells above
8.8 metres from the floor. Lower window surrounds, the inner vault
and the shadow indices remain active. The cache accounts for the
height limit even if the camera barely moves. Run
`node tools/check-civic.mjs` to test the ceiling and return to the
exterior, as well as door visibility, shadows, atlas coordinates and
the market crash.

### Matched civic views against v86

Run `node tools/profile-landmarks.mjs --civic --motion --json` and
`node tools/profile-landmarks.mjs --inside --motion --json`. Totals
cover 14 exterior and seven interior views, with two shadow cascades.
CPU update times in milliseconds are medians of five alternating
Node 24 runs per build. Moving p95 is the median of the within-run
95th percentiles.

| Cameras | Build | Calls | Triangles | Shadow calls | Shadow triangles | Static CPU | Moving CPU | Moving p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Exterior | v86 (925da17) | 327 | 250,410 | 299 | 233,826 | 0.02829 | 0.02631 | 0.30437 |
| Exterior | v87 | 325 | 245,224 | 299 | 230,466 | 0.02813 | 0.02556 | 0.31047 |
| Interior | v86 (925da17) | 66 | 54,768 | 98 | 75,534 | 0.01667 | 0.01562 | 0.16728 |
| Interior | v87 | 66 | 50,948 | 98 | 73,926 | 0.02250 | 0.01543 | 0.16980 |

Triangle submissions fell 2.1% outside and 7.0% inside. Both
districts submitted less geometry in aggregate, though a few individual
angles gained detail. Geometry and instance buffers for the DC builder
fell from 5,348,136 to 5,312,498 bytes. The three civic assets together
shrank by 140,069 bytes on the KTX2 path. The WebP fallback grew by
28,295 bytes. The JavaScript bundle grew by 9,742 bytes before transfer
compression. Texture dimensions remain unchanged.

The moving median CPU times were slightly lower. The indoor stationary
median and both moving p95 times rose by at most 0.0061 ms. Differences
this small vary between runs. These measurements cover DC scene updates
and render submissions only. They exclude GPU shading, driver overhead,
the rest of the game and thermal limits. Sustained 60 FPS requires a
separate hardware test.

## White House and Mar-a-Lago light and detail

[View twelve studies of the residences](./residences-v88.webp). White House
views are on the left and Mar-a-Lago views on the right. These are offline
EGL renders of the game geometry, materials, baked light and reflections.
They omit the full sky, characters, dynamic shadows, particles and final
post-processing. See [White House and Palm Beach finishes](#white-house-and-palm-beach-finishes)
for reference photographs. Both buildings retain their playable layouts,
with imagined details for private spaces.

### What to look for

- In Washington, follow the portico cornice past the fanlights and the
  hanging lantern. The curved portico and the straight colonnade have
  separate uplight positions. Inside, the Cross Hall, East Room mirrors
  and Oval Office windows pick up light from different directions.
  Gilt frames, marquetry, gathered curtains, brass chair details and
  individual place settings give the rooms a finer scale.
- In Palm Beach, the openwork tower screen, coral stone brackets,
  patterned ceramics and glazed flower boxes carry down to the loggia.
  Look for the ballroom proscenium, inlaid door panels, gilt canopy
  fittings, dining silver and trophy cups. The pool reflects the palms,
  with a narrow waterline against the tiles.
- Follow the rose knots and cherry blossoms in Washington or the
  bougainvillea and layered tropical beds in Palm Beach. The benches,
  urns, fountain aprons and lanterns have new inset details.

### Rendering decisions

The offline bake softens penumbrae with blocker distance and adds contact
shade at cornices, furniture and picture frames. The 28 reflection probes
use a higher resolution bake and a horizon-weighted projection within the
existing atlas dimensions. Daylight on glazing, stone and timber changes
with the eye angle. The haze keeps its six samples. No additional live
reflection cameras or shadow maps are needed.

The resort groups details by storey, with narrower horizontal cells to
separate the arcade from the rooms behind it. In Washington the column shafts skip the main pass when the
player is indoors and the openings are out of view. Both shadow cascades
retain their geometry. The residence tests check the draw ranges when
looking away, back through the entrance and from the lawn. The garden
visibility checks reuse the camera motion threshold.

### Matched residence views against v87

Five alternating Node 24 runs of `node tools/profile-landmarks.mjs --motion --json`
compare v87 (`132defa`) with this pass. Totals cover seven camera setups
at each residence. Shadow totals include both cascades. The last two
columns are the median across runs of each moving-camera CPU update
statistic, in milliseconds. Buffer sizes include geometry and instances.

| Location | Build | Main draws | Main triangles | Shadow draws | Shadow triangles | Buffer bytes | Median ms | p95 ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| White House | v87 | 171 | 172,552 | 131 | 104,879 | 5,312,498 | 0.00776 | 0.18397 |
| White House | v88 | 169 | 157,569 | 131 | 104,099 | 5,294,290 | 0.00735 | 0.17176 |
| Mar-a-Lago | v87 | 81 | 230,531 | 67 | 264,240 | 4,989,027 | 0.00573 | 0.18806 |
| Mar-a-Lago | v88 | 81 | 222,696 | 67 | 260,492 | 4,930,605 | 0.00626 | 0.17367 |

The main pass submits 8.7% fewer triangles in Washington and 3.4% fewer
in Palm Beach across these views. The 95th percentile update time fell at
both sites. The resort median increased by 0.00053 ms, within the variation
between runs. The texture and lighting files grew by 46,953 bytes on the
KTX2 path or 70,937 bytes for WebP. The minified script grew by 11,321
bytes before HTTP compression. The render sheet is outside the game build.

These timings measure the landmark update on the CPU. Graphics hardware,
the full game loop and browser frame pacing are outside this test. No
hardware GPU was available for a device frame-rate measurement.

## Capitol and Wall Street light and detail

[View 14 studies of the two districts](./civic-v89.webp). The Capitol is on the
left and Wall Street on the right. These are offline EGL renders of the game
geometry, materials, baked lighting and reflections. The views omit crowds,
the player, dynamic shadows, the sky renderer, volumetric haze and the final
post-processing. They illustrate the architecture and lighting in isolation.

This pass builds on the [public architectural and art references](#capitol-hill-and-wall-street).
It keeps the game's compressed geography, public interiors and fictional
trading displays. The original 75 Capitol, 28 Exchange and 48 grounds
collision records remain unchanged.

### Architectural details

- **Capitol.** Look up at the shield and staff in the pediment, the
  alternating pediments and arched window hoods, and the collar under the
  dome. Inside, light from the clerestory falls on polished stone and a
  gilt gallery. Gilded acanthus rosettes have recessed dark borders.
  The chamber has new drapery and leather portfolios, and the carved
  figures in Statuary Hall have open books and bronze plinth trim.
- **Wall Street.** The Exchange has raised bronze lettering with a
  bevel, more sculpted relief in the pediment and recessed lights in
  the arcade. Office floors have distinct lighting temperatures and
  shades that vary by window. See the reworked clock surround and
  bell yoke from the entrance. The four faces of each trading post
  now hold their displays flush with the angled hoods.
- **Public spaces.** Branching dogwoods shade the flower beds on the
  Hill. Narrower trees line the sidewalks on Broad Street. Revised
  lamp brackets and globes, framed bench slats, planters, floral
  borders and brass paving details share the existing material sets.

### Lighting and visibility

The [offline build](#runtime-and-asset-preparation) softens lamp and
sun shadows as the gap between receiver and blocker increases. The
light field includes contact shade under the cornices and street furniture,
light reflected from pale paving, warm pools along the paths and a cooler
return from the actual display panels. The indoor atmosphere still samples
the field six times. The 12 reflection probes now resolve higher-resolution
cube faces with coverage at the edges, then store more angular detail near
the horizon. The delivered texture sizes, sampler count and number of live
shadow maps are unchanged.

The exterior visibility cells group details up each half-column. Lower
cells separate furnishings from the balconies indoors. When a camera
inside one landmark cannot see an opening, the other landmark skips its
colour pass. Both shadow cascades keep the original full outline. The
civic regression check revisits the same exterior camera after looking
away from each entrance, across three aspect ratios. It checks the
restored draw counts as well as the shadow indices.

On camera turns the culler compares each frustum plane with the extent of
the whole batch group, including sway and movement margins. Only planes
intersecting that extent need further per-cell comparisons. A group behind
the camera skips wall projection altogether. This shortcut changed none of
the triangle or draw counts in the 21 matched views.

### Matched civic views against v88

Five alternating runs of each build on Node 24 compare 14 approaches
and seven interior views. Use `node tools/profile-landmarks.mjs --civic --motion --json`
and repeat with `--inside` in place of `--civic`. Counts are totals across
the views and include both cascades in the shadow columns. CPU figures
in milliseconds are medians across the five runs. Moving p95 is the median
of the within-run 95th percentiles.

| Cameras | Build | Calls | Triangles | Shadow calls | Shadow triangles | Static CPU | Moving CPU | Moving p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Exterior | v88 (796b37c) | 325 | 244,238 | 299 | 229,450 | 0.02437 | 0.02316 | 0.29306 |
| Exterior | v89 | 325 | 236,046 | 299 | 222,530 | 0.02640 | 0.02214 | 0.26125 |
| Interior | v88 (796b37c) | 66 | 51,035 | 98 | 73,670 | 0.01348 | 0.01584 | 0.17076 |
| Interior | v89 | 65 | 49,178 | 98 | 70,262 | 0.01794 | 0.01535 | 0.14947 |

The main pass submitted 3.4% fewer triangles outside and 3.6% fewer
inside. Across the exterior views the Capitol gained one draw and Wall
Street saved one. The indoor views saved one draw. Geometry and instance
buffers in the DC builder fell from 5,294,290 to 5,267,121 bytes. The
three civic assets grew by 21,863 bytes for KTX2 or 11,633 bytes for
WebP. The minified script grew by 11,633 bytes before transfer compression.
The render studies are outside the runtime build.

The median and 95th percentile moving CPU updates were faster in both
sets. Stationary CPU times rose by 0.00203 ms outside and 0.00446 ms
inside. These small timings vary across runs. The test covers scene
updates and render submissions. GPU shading, full-game frame times and
mobile thermal limits require measurements on physical devices.

## White House and Mar-a-Lago daylight and materials

[View fourteen architectural studies](./residences-v90.webp). The White House
is on the left and Mar-a-Lago on the right. These offline EGL views use
the game geometry, surface shaders, light volumes and reflection captures.
They omit the dynamic sky, actors, moving water effects, shadow cascades
and final camera processing. The public [architectural references](#white-house-and-palm-beach-finishes)
inform both locations. The playable layouts and imagined private rooms
remain intact.

### A walk through the residences

In Washington, follow the cut stone and narrow bands of paving through
the north portico. The pediment has recessed joints, with individually
capped chimneys along the roof. On the other side of the house, caged
lanterns hang below the balcony. The lighting follows the curve of the
south columns. Look for the leather folio, stationery and bound books
in the Oval Office, the upholstered Cabinet Room chairs and the gold
pendants against the south-facing windows.

In Palm Beach, the roof edges show the pitch of the clay courses and
the loggia has new glazed collars. Green marble and narrow brass bands
run through the gallery. The chandeliers have faceted ruby and crystal
drops. The reception painting, marquetry and folded damask at the foot
of the bed bring smaller details into the player's line of sight.

The gardens use lower flowering branches, rose standards, dense tropical
borders, planted urns and tiled pool edges. The fountain bowls have
sculpted profiles and patinated bands. Wet stone darkens the apron.
Concentric paving joints now match the direction of the close-range
surface relief. The lanterns and footings have separate light and shade
footprints. Both garden plans retain the original 86 collision records.
The 300 White House and 141 resort wall records and interaction points
also matched v89.

### How the lighting fits

Two offline projections of the furnished rooms measure the first surface
above the floor and the first obstruction toward the sun. Nine samples per
floor texel resolve chair legs and trim. Low objects cast tight shadows,
while higher furniture produces a broader falloff. The daylight projection
also accounts for the shape of the panes and rails. The result remains
static with the architecture. The shader varies its strength with the
time of day, and moving objects retain their existing shadow maps.

Each residence uses 20 height slices at 25 cm spacing and four tiled
panels for the floor in its existing 24-slice allocation. This trades
some detail above the cornices for a finer 316 × 220 floor map per house.
The shader reads either the floor or the volume in one lookup. Overlapping
texels keep bilinear samples continuous at the panel boundaries.
`tools/check-residences.mjs` verifies the overlaps and light range at both
sites. The six haze samples stay inside the continuous part of the grid.
The 28 building and six vehicle reflection captures have been rebaked.
Texture dimensions, live camera count and shadow map allocations are unchanged.

### Matched residence views against v89

Five alternating Node 24 runs of `node tools/profile-landmarks.mjs --motion --json`
compare v89 (`bf4dadb`) with this pass. Totals cover seven camera setups
at each residence. Shadow totals include both cascades. The last two
columns are the median across runs of each moving-camera CPU update
statistic, in milliseconds. Buffer sizes include geometry and instances.

| Location | Build | Main draws | Main triangles | Shadow draws | Shadow triangles | Buffer bytes | Median ms | p95 ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| White House | v89 | 170 | 157,339 | 130 | 102,751 | 5,267,121 | 0.00765 | 0.20920 |
| White House | v90 | 170 | 156,200 | 130 | 100,831 | 5,251,563 | 0.00758 | 0.20565 |
| Mar-a-Lago | v89 | 81 | 222,696 | 67 | 260,492 | 4,930,605 | 0.00615 | 0.14246 |
| Mar-a-Lago | v90 | 81 | 220,489 | 67 | 252,548 | 4,823,151 | 0.00618 | 0.14570 |

The White House now groups hanging trim with the window bays. Across
the two locations the main pass submitted 3,346 fewer triangles and the
two shadow cascades submitted 9,864 fewer, with the same draw counts.
Individual views vary. The buildings and grounds together used 123,012
fewer bytes of geometry and instance buffers. The changed texture and
lighting files add 53,151 bytes on the KTX2 path or 47,041 bytes on the
WebP path. The bundled script grew by 9,195 bytes before HTTP compression.

The visibility code keeps the previous packed offsets so a pan that
exchanges equal numbers of objects can leave the rest of a buffer
untouched. A separate check on the same updated meshes ran 1,792
Washington and 448 resort frames with and without this optimization.
The active dynamic buffer checksums agreed. The dirty ranges totaled
102,100,756 bytes after the change, down from 102,690,666 bytes.
The residence test covers exchanging, dropping and restoring instances
of different attribute strides.

The CPU measurements cover the landmark update alone. The changes in
p95 are under 0.004 ms in both directions and smaller than run-to-run
variation. Device GPU times, display frame rates and thermal limits still
require testing on physical desktop and mobile hardware.

## Capitol and Wall Street daylight and materials

[View 18 architectural studies](./civic-v91.webp). The Capitol is on
the left, Wall Street on the right. The offline EGL views use the game
meshes, materials, static light field and reflection captures. They omit
characters, shadow cascades, the sky, atmospheric effects and final
post-processing. See the [public references](#capitol-hill-and-wall-street)
for the architecture and the artwork. The levels keep the game's scale,
fictional trading data and playable layouts.

### Inside and outside

- **Capitol.** The portico has new bronze pendant lanterns, shaped
  capitals and a threshold of green stone, brass and an eagle inlay.
  Look for the dark window hoods under the dome, carved coffer centres,
  gilded picture lights and arched glazing in the Rotunda. In the wings
  the long windows cast light over the carpet, framed stone panels,
  walnut joinery and draped rostrum.
- **Wall Street.** The stone relief, bronze lettering, storefronts,
  flag folds and tower crowns have new detail. Inside, the opening
  bell hangs beneath an engraved dial. The trading posts have new
  task lights, display housings, raised keycaps and fittings. A brass
  and green marble compass marks the floor below the skylight.
- **Grounds.** The dogwoods and elms have more layered silhouettes,
  and flowering branches drop over the planted beds. Look for lavender,
  hydrangeas, hanging flower cups, ironwork, bench medallions and inlaid
  paving. The 75 Capitol, 28 Exchange and 48 grounds collision records
  match version 90.

### Lighting and materials

The [floor projector](./floor-depth.mjs) is shared with the two
residences. An offline pass rasterizes the architecture and furniture
at nine samples per floor texel. A vertical projection supplies separate
contact, low and broad shadow terms. Four additional projections follow
the two sets of chamber windows, the Rotunda clerestory and the Exchange
skylight. They account for desks and other obstructions between the
floor and the openings. The steel grid uses the lengths and pitch of
the actual rafters. The direction of the light in the haze follows the
same projection as the sun patches. Daylight fades as the lamps come on.

The 112 × 152 × 36 texture now holds a continuous volume in 26 layers
and two floor maps across the remaining ten. The lower 16 layers retain
their previous spacing. Above them, pairs of layers are averaged. This
trades some vertical light detail high above the accessible floors for
330 × 300 samples on the Hill and 220 × 300 on Wall Street. The shader
selects one lookup, with a two-texel overlap matching across tile edges.
The six atmospheric samples stay inside the continuous volume. There
are no extra live lights, shadow maps, samplers or reflection passes.

All 12 district reflection captures were rebuilt. The new artwork and
relief share the original atlas and mip chain. The changed assets add
72,864 bytes with KTX2 or 68,591 bytes with WebP, including the lighting
field. The bundled script grew by 6,810 bytes before HTTP compression.
The refactored projector reproduced the previous residence export
byte for byte.

### Matched civic views against v90

Five alternating Node 24 runs of each build compare 14 approaches and
seven interiors. Run `node tools/profile-landmarks.mjs --civic --motion --json`
and repeat with `--inside` in place of `--civic`. Counts are summed across
the views and include both cascades in the shadow columns. CPU values
are the median across five runs, in milliseconds. The final column gives
the median of the within-run 95th percentiles.

| Cameras | Build | Calls | Triangles | Shadow calls | Shadow triangles | Static CPU | Moving CPU | Moving p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Exterior | v90 (8fbbd2d) | 325 | 233,537 | 299 | 220,130 | 0.02878 | 0.02460 | 0.42060 |
| Exterior | v91 | 325 | 230,440 | 299 | 219,254 | 0.03383 | 0.02272 | 0.33381 |
| Interior | v90 (8fbbd2d) | 65 | 49,171 | 98 | 69,462 | 0.02246 | 0.01681 | 0.18916 |
| Interior | v91 | 65 | 48,791 | 98 | 68,994 | 0.01681 | 0.01531 | 0.12613 |

The 21 views submitted 3,477 fewer main-pass triangles and 1,344 fewer
shadow triangles in the same number of calls. The measured geometry and
instance buffers used 5,231,018 bytes, down 20,545 bytes. Some views
have more detail than before. Median and 95th-percentile moving-camera
updates were lower in both sets. Static exterior updates increased by
0.00505 ms. CPU timings vary between runs and cover the district update
alone. They do not establish GPU cost or frame rate on desktop or mobile.

## Capitol and Wall Street character detail

[Portraits before](./staff-v91.webp) · [Portraits after](./staff-v92.webp) · [Motion study](./staff-v92.mp4)

These offline studies show five fictional roles from the 30-person cast.
They use the game meshes, poses and material shader with the fallback
atlas under common lighting. The poses are sampled at matching times in
each version. The motion study isolates the two participants in a debate,
a guard answering the radio, a trader at a keyboard and a floor broker.
The set, desk, game camera, environment reflections and shadow maps are
omitted to make the silhouettes and changes of expression easier to see.

### What to look for

- At the Capitol, watch a conversation at the entrance or under the
  Rotunda. The speaker leads with an open palm, the listener follows the
  hand, and their eyes meet again as they exchange turns. The two dress
  styles use rolled collars, fitted lapels, tie knots and a pinned scarf.
- Guards glance into patrol turns and shift their weight over the
  supporting leg. Look for the cap band, rank bars, radio, cuff hardware
  and hand travelling to the earpiece. Each shoe has a separate moving
  contact shadow. Together they use the old spot's twelve triangles.
- On Wall Street, the trading jackets have contrast piping, credentials,
  cuff and pocket details. Operators at all six desks look toward a
  neighbouring worker, check the tape and return to the keys. The market
  event keeps its staggered reaction and faster working rhythm.

### Rendering and checks

Contoured cheeks and noses, fitted eyelids, coloured irises, tear ducts,
ear folds and sculpted hair share the existing facial controls. Two
channels of the material swatches now hold directional slopes for hair
and clothes, or creases and skin colour variation on the face. The same
sample supplies both pigment and relief. Fine detail fades with the pixel
footprint. Rebuild the atlas with `python tools/crowd_atlas.py`.

The 1024 × 1024 atlas keeps its eleven mip levels. KTX2 grew from 923,546
to 958,880 bytes. The alternative WebP fell from 294,514 to 289,230 bytes.
The game loads one format. The portrait and motion studies stay outside
the game build.

Run `node tools/check-civic-crowds.mjs` for the 24-second pose sweep,
coordinated eyelines, foot planting and shadow placement, gesture timing,
desk clearances, detail changes and geometry limits. The visibility
comparison against v91 matched all 31,832 submitted character and shadow
instances across 5,500 camera positions. Fixed posts skip walls outside
the camera-facing quadrant and cache coverage until the camera translates.

### Matched character and district views against v91

The five close models use 20,022 triangles combined, down from 20,467.
The middle and distant models remain at 2,974 and 1,177 triangles.
Geometry and instance buffers for the full cast fell from 653,606 to
637,166 bytes, including the per-shoe contacts. One standard material
still serves all five roles at all three detail levels.

For the nine close approaches, run `node tools/profile-civic-staff.mjs`.
Use the same script in the v91 checkout for comparison. All five roles
reach their nearest detail level. Across these views, staff draws held
at 31 and shadow casters at 11. Visible triangles fell from 72,401 to
70,880. Median CPU time for the staff update rose from 0.01536 ms to
0.01672 ms. This small difference falls within the run-to-run variation
of the five alternating Node runs.

For the wider comparison, use `node tools/profile-landmarks.mjs --civic --motion --json`
and repeat with `--inside` in place of `--civic`. Counts sum 14 exterior
and seven interior views, with both shadow cascades. Times in milliseconds
are medians of five alternating Node 24 runs, including the median of
each run's 95th percentile in the last column.

| Cameras | Build | Calls | Triangles | Shadow calls | Shadow triangles | Static CPU | Moving CPU | Moving p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Exterior | v91 (16487f3) | 325 | 230,440 | 299 | 219,254 | 0.02602 | 0.02419 | 0.38194 |
| Exterior | v92 | 325 | 230,440 | 299 | 219,254 | 0.02305 | 0.02178 | 0.33509 |
| Interior | v91 (16487f3) | 65 | 48,791 | 98 | 68,994 | 0.01987 | 0.01610 | 0.14416 |
| Interior | v92 | 65 | 48,320 | 98 | 68,994 | 0.01657 | 0.01473 | 0.14060 |

The district update took less CPU time in both view sets, with 471 fewer
interior triangles. The tests exclude GPU execution and the remainder
of the game loop. Device frame rates still require hardware testing.

## Capitol and Wall Street spatial sound

At the Capitol, stand between the two people talking near the steps.
Listen for the centre of the murmur to move between them. At either
building, a guard's radio opens as the hand reaches the earpiece. At
the Exchange, walk between the two trading posts and turn to hear
the keyboards switch sides. During the market event, traders break
from typing, reach for their headsets and resume work with more urgency.

The chatter, radio and terminal recordings were created with Sound.
The 15-second stereo conversation loop uses an equal-power overlap
and quarter-second handles. The two districts share the recording.
The gallery, street and two trading posts have separate offsets,
rates and spatial envelopes. The desk layers build up as operators
turn to one another or react to the market. These are indistinct crowd
voices, with level and stereo position driven by the speakers' gestures.
The 32 kHz mono effects file packs three edited radio bursts, nine
keyboard strikes and two headset switches. Both files together take
526,344 bytes. They load by proximity after audio unlock. The mixer
releases its decoded buffers after 12–13 seconds out of range during play.

The rig and sound use the same [gesture timeline](../src/civicCues.js).
The mixer follows the player for distance and the camera for stereo
direction. The wall test follows the openings of both buildings. It
reduces volume and high frequencies through masonry. A control tick at
most 25 times per second drives smooth parameter ramps. A single radio
channel and three short effects at a time limit overlapping transients.
Leaving range, pausing or entering a cutaway clears pending gesture
crossings so they cannot fire late.

### Verification against v92

Run `node tools/check-civic-audio.mjs` for 24 and 60 Hz timing,
distance, wall, stereo, pause and loading checks. The isolated timing
cases covered three radio calls and 146 keystrokes. The market stress
test stayed within eight sources. A separate 36-second stereo Web Audio
render of a walk between sites peaked at −10.55 dBFS for these layers
alone. Sampling 64,800 joint palettes across all three model levels
gave identical poses to v92.

Run `node tools/profile-civic-staff.mjs --audio` for the nine close
views, or omit `--audio` on v92 (a4b3e20). Five alternating Node runs
gave the following median CPU time per frame. The audio measurement
includes scheduling, a mock graph, its bookkeeping and camera inversion.
It excludes hardware playback and decoding.

| Build | Staff update | Draw calls | Visible triangles | Shadow casters |
| --- | ---: | ---: | ---: | ---: |
| v92 | 0.01361 ms | 31 | 70,880 | 11 |
| v93 with audio | 0.02111 ms | 31 | 70,880 | 11 |

The nine-view sweep peaked at five sources and fetched the two files once
each. These measurements do not establish a device frame rate.

### Wall Street orders, phones and market activity

The trader at the front of the west post calls prices across the floor.
The call sequence changes during a sell-off. Once the actor starts to
turn, that phrase finishes even if the market recovers. The three traders
take calls on two different lines. The three brokers look up as ticket
printers feed. A sell-off sounds the brass bell on the rear wall once,
in the same startle window as the market boards.

The [trading cues](../src/tradingCues.js) drive both the poses and the
mixer. Each of ten shouted orders has a jaw curve sampled from the dry
voice at 25 Hz and interpolated at pose time. Each phone stops ringing as
a hand reaches the earpiece. The existing terminal clicks still follow
wrist contact. Occlusion, stereo direction and gain continue to update
during playback, even when an operator is off camera.

Sound provided the dry order calls, phone, ticket mechanism and bell.
The mono [32 kHz MP3](../dist/assets/exchange-orders.mp3) packs 14 regions
with short baked room reflections, individual fades and 100 ms guards.
Only players approaching the desks request the 240,344-byte file. It uses
about 4.54 MiB when decoded at 48 kHz. The buffer follows the district's
normal release policy. The new events share the three existing transient
slots. A pending bell can wait up to 240 ms for a key to finish. The mixer
skips unchanged spatial ramps and drops stale crossings on entry or resume.

Run `node tools/check-trading-floor.mjs` at the repository root. Each of
the 24 and 60 Hz simulations played all 14 regions, including 12 orders
over a quiet minute, 20 over the next minute of market stress, and one
bell. A separate 36-second offline stereo walk through both posts and out
of the doors peaked at −7.60 dBFS for the district mix alone.

Five paired Node runs compared v93 (2811d1d) and v94 using the production
staff update and scheduler with a mock Web Audio graph. Each run covered
14,580 frames across nine viewpoints and 18,900 frames at the west post.
Values are medians across the five runs, in microseconds per frame.

| Scene | v93 elapsed | v94 elapsed | v93 process CPU | v94 process CPU | Peak sources v93 / v94 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Nine viewpoints | 14.39 | 16.76 | 14.73 | 24.22 | 7 / 8 |
| West post | 17.79 | 20.53 | 17.84 | 31.24 | 7 / 7 |

The post test ran five sell-offs over 315 simulated seconds. Source starts
fell from 2,670 to 2,547 as quieter taps yielded to orders. Both versions
released all sources on stop. Render counts stayed at 31 draws, 70,880
visible triangles and 11 shadow casters in the nine-view profile.
Timings include JavaScript and mock graph bookkeeping. Browser decoding,
audio processing and GPU time are outside this benchmark.

## Light through the residences, v95

[Fourteen architectural views](./residences-v95.webp) pair Washington on
the left with Palm Beach on the right. The views use the buildings, gardens,
material shaders, light fields and reflection maps in an offline EGL study.
The live sky, characters, moving water, shadow cascades and camera effects
are omitted. The [public references](#white-house-and-palm-beach-finishes)
guide the visible architectural details. The playable rooms retain their
existing footprints and fictional private spaces.

### White House

The two elevations share 46 instanced sash assemblies with sculpted returns,
projecting sills and rail shadows. Leaf collars, pedestals and gilt entrance
grilles give the porticoes deeper relief. From the office desk, look along
the crescent of windows at the fringe of the drapes. A brass dial sits in
the black telephone on the desk. Silk wall panels, stitched rugs and the
folded coverlet distinguish the adjoining rooms. The garden beds have
cupped flowers, shaded branches and a softer transition into the paving.

### Mar-a-Lago

Both approaches have cusped, bronze-lined arches, jade accents and brass
studs. The tower has recessed fluting and the shutters have sloped louvres.
Fretted transoms, green marble bands and gilt palm consoles frame the
ballroom. A carved shell crowns the bed. A pair of linen shades lights
the reception mural and the flower vases. Blue and orange bird-of-paradise
flowers, spreading poolside fans and glazed fountain steps lead out to
the palms. Lantern panes on both properties have leaded glass.

### Materials, cast shadows and reflections

The material bake shades relief from eight directions and adds variation
to rolled glass, split clay, walnut, brass and calcite. Garden beds, coping,
lamp bases and fountain rims cast contact shadows into the paving atlas.
The existing KTX2 and WebP layouts and texture dimensions stay fixed.

The light bake projects the five angled sashes and the resort fanlights
along the world sun direction. A second solve projects occluders from 29
ceiling sources. Three height bands soften the shadows with increasing
distance from the floor. That work runs during asset generation. The
runtime still reads one room sample for indirect lighting. Reflected
pendants follow the view, and polished floors retain their contact shadows.
The six existing atmospheric samples carry the stronger shafts and dusk
lamp glow. No extra shadow cascade, light list or screen pass is needed.

Each of the 28 room and garden panoramas now resolves four directions
per texel in linear light. The sky in the capture has continuous cloud
detail across cube faces. A highlight shoulder preserves colour in the
existing range. The six motorcade views use the same sky and materials.
Rebuild the architectural and garden atlases, then the lighting, interior
reflections and vehicle reflections in that order. Run
`node tools/check-residences.mjs` to check the angled window patches and
paired sconce spill alongside the map gutters and material checks.

### Matched residence views against v94

Five alternating Node 24 runs of `node tools/profile-landmarks.mjs --motion --json`
compare v94 (`c456bdc`) with this pass. Totals cover seven camera setups
at each residence. Shadow totals include both cascades. The last two
columns are the median across runs of each moving-camera CPU update
statistic, in milliseconds. Buffer sizes include geometry and instances.

| Location | Build | Main draws | Main triangles | Shadow draws | Shadow triangles | Buffer bytes | Median ms | p95 ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| White House | v94 | 170 | 156,186 | 130 | 100,759 | 5,214,578 | 0.00760 | 0.13233 |
| White House | v95 | 168 | 155,466 | 130 | 100,759 | 5,213,566 | 0.00764 | 0.13992 |
| Mar-a-Lago | v94 | 81 | 220,489 | 67 | 252,548 | 4,823,151 | 0.00575 | 0.14304 |
| Mar-a-Lago | v95 | 81 | 218,898 | 67 | 231,188 | 4,729,957 | 0.00597 | 0.13336 |

The 14 views together save two main draws, 2,311 main triangles and
21,360 shadow triangles. The north approach adds a draw. The largest
local triangle increase is 718 in the Oval Office. White House p95 rose
by 0.00759 ms, and resort p95 fell by 0.00968 ms. The compressed map
set plus the packed light field grows by 75,971 bytes on the KTX2 path
or 51,497 bytes with WebP, and the uncompressed bundle grows by 9,606
bytes. The study image stays outside the game download.

The 300 Washington and 141 Palm Beach collision boxes, interaction points
and nine resort platforms matched v94. These measurements cover submitted
work and scene visibility updates. They exclude browser frame scheduling,
GPU shading and device-specific texture decoding.
