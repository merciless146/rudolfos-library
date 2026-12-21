# Rifthelm and Flashpoint: frame rate

The owner, 2026-12-20: "What else can be done to optimize framerate and performance for Rifthelm and Flashpoint?", and
then: "Write it as a plan."

This plan is built part by part, each part a pull request of its own. Under AGENTS.md's "Who does what", none of it
touches security, so the owner may give any part to Freebuff. Part 1 comes first, because every later part is judged
by its numbers.

## Where it starts (Rifthelm 0.9.63, Flashpoint 0.23.0)

**Already built:**
- **Culling:** `render.js`, shared by both games, leaves out whatever is wholly off the screen (0.9.34).
- **Automatic resolution:**
  - Rifthelm (`play.js` `sizeCanvas`, the automatic resolution below it) lowers the resolution under 28 fps, then the
    terrain's triangle budget.
  - Flashpoint (`fp-settings.js`) lowers it under 30 fps, to no less than 70%.
- **Low-power mode:** in both games (`LOWPOWER` in `play.js`; Flashpoint's at most 60% resolution and 30 fps).
- **Distant pieces:**
  - The open field's ground and rocks are drawn in squares, fine near and coarse far.
  - The halls' pieces have far versions, drawn past 28 m (Flashpoint 0.11.2).
  - Ships have a low version too, but only the Quality setting chooses it.
- **Antialiasing:** off on a software renderer (`render.js` `software`).
- **The voices' takes:** made a slice at a time between frames.

**Measured, 2026-12-20:**
- **Where:** this workspace has no graphics chip, so Chromium draws in software. The frame rates there mean nothing;
  the shares and counts do.

| | King of the hill | Team deathmatch |
| --- | --- | --- |
| Game code (everything in JavaScript) | about 10% of the main thread | about 10% |
| Building one frame's drawing (`R.frame`) | 1.3 ms | 1.6 ms |
| Draws | 276 | 260 |
| Setting changes (uniforms) | about 3,700 | about 3,900 |
| Points drawn | 67,000 | 237,000 |

- **What that says:** the time goes to the graphics side, not the game's code.
- **What `render.js` does per frame:**
  - One draw per item, no instancing, and each running light a draw of its own.
  - Solid items in the order they were given.
  - One shader for every solid item, carrying every feature: skins, paints, livery, city lights, atmosphere, fog, the
    spotlight.
  - Every mesh without indices (`drawArrays`, three corners for each triangle).
- **The HUDs:** each is a 2D canvas, cleared and redrawn every frame. Text was about 1% of the main thread.

## Terms

- **A frame's time:** milliseconds from one frame to the next, as the page measures it. The plan reports the median
  and the slowest 1% of frames, not an average frame rate.
- **The bench:** Part 1's fixed scenes, each run the same way every time.
- **The same picture:** a frame read back pixel for pixel, before and after a change, at a fixed resolution with
  automatic resolution off, as `flashpoint_perf_browser_t.js` does today.

## Decided by this plan (for the owner to overrule)

1. **Nothing changes how the games look.** Every part is checked by "the same picture" on the bench's scenes, except:
   - Part 6 (a distant ship's simpler version), whose limit is set in it;
   - Part 7 (the HUD drawn less often), which is compared after it settles.

   No part lowers quality on its own to win frames.
2. **A part must earn its place.** Each PR gives the bench's numbers before and after, here and on one of the owner's
   computers, measured by the hardware session. A part that gains nothing on the owner's computer is closed, not
   merged, and the plan says so.
3. **The 2D-canvas fallback** (`render.js` `canvas2d`, `?canvas`) keeps working in every part. Its own speed isn't a
   goal.
4. **Order:** measure first (Part 1), then the parts with the most to gain for the least risk.
5. **Versions:** `render.js` is shared, so a part that changes it bumps both games: Rifthelm's version and
   Flashpoint's `BUILD`.

## Parts

### Part 1. The bench, and which renderer
1. A bench page, `tests/rifthelm_bench_browser_t.js`, with fixed seeds, a fixed camera path, automatic resolution off
   and a fixed size. Its scenes:
   - Rifthelm in flight by a station with traffic;
   - an assault in orbit with a fleet;
   - low over a planet's surface;
   - Flashpoint's king of the hill;
   - Flashpoint's team deathmatch in the halls;
   - the open field.
2. For each scene it reports:
   - frame times (median and slowest 1%);
   - time spent building the frame;
   - draws, setting changes and points drawn per frame;
   - the renderer's name.

   It writes JSON, so two runs can be compared.
3. Both games show the slowest 1% beside their frame rate ("Show frame rate"), and the renderer's name in Settings: what
   `software()` already finds, shown so the owner can see it.
4. **The owner's computers** (hardware session):
   - Run the bench on the Dell and the Vivobook, in Rudolf OS's Chromium.
   - Record the renderer each one uses. If either uses software rendering (SwiftShader or llvmpipe), finding out why
     comes before Part 2, in Rudolf OS's own repository, since nothing below would matter as much.

### Part 2. The nearest drawn first
1. Sort the solid items nearest first, by their distance from the camera, before drawing them. A covered pixel is then
   rejected by the depth test before its colouring runs.
2. Keep the program as the first key where it changes little: group by program, then nearest first within each.
3. Check: the same picture on every scene, and draws unchanged.

### Part 3. Simpler shading for plain items
1. Build the solid items' shader as a few versions, chosen per item by what it uses: skin, paint, livery, city lights,
   atmosphere, spotlight. A rock, a wall or debris gets the version with none of them.
2. Compile the versions once at the start, not mid-battle, so changing version never stalls a frame.
3. Draw items grouped by version, with Part 2's ordering kept within each group.
4. Check: the same picture on every scene.

### Part 4. Corners shared between triangles
1. `render.js` `upload` merges a mesh's repeated corners (same position, normal, colour and texture point) and draws
   with `drawElements`.
2. Only meshes that gain from it are indexed. Smooth shapes gain the most (planets, terrain, bodies, the field's ground);
   flat-sided hulls gain little.
3. Check: the same picture, and points drawn before and after.

### Part 5. Repeated things in one draw
1. Running lights (`F.lamps`), bullets and tracers, rocks and debris drawn with instancing: one draw per kind of
   shape, each copy's place and colour in a buffer.
2. The halls' fixed scenery merged into a few large meshes, by area and by Part 3's version, still culled by area.
3. Check: the same picture, and the draws and setting changes per frame (the aim: 260 draws down to a few dozen).

### Part 6. Simpler distant ships in Rifthelm
1. Each hull's low version, already made at Quality Low, is also drawn for a ship that covers fewer than a set number
   of pixels on screen, at any quality.
2. The limit is set where the bench's pictures show no difference that anyone would notice, and given in the PR with
   the pictures side by side.

### Part 7. The HUD only when it changes
1. Each HUD (`hud.js`, `fp-hud.js`) keeps its last drawing. It redraws a part only when what it shows has changed: a
   number, a marker that moved a pixel, a flash.
2. Text that changes rarely is drawn once to a small canvas and copied from there.
3. Check: the HUD the same once settled, and the HUD's time per frame before and after.

## Not in this plan

- Moving the game's code to a worker: it is about a tenth of the frame.
- Another renderer (WebGPU): the gains above come first, and the Native engine would need it too.
- Lowering quality, resolution or the limits of automatic resolution: those are settings the owner already has.

## Built

- **Part 1:** Rifthelm 0.9.64, Flashpoint 0.23.1.
  - **The meter:** `www/bench.js` (RiftBench), shared by both games and the bench:
    - frame times, and their median and slowest 1%;
    - a meter that counts what each frame asks of the graphics chip;
    - the renderer's name (`render.js` `probe`).
  - **The bench:** `tests/rifthelm_bench_browser_t.js` (8 checks; port 8890).
    - Five scenes, at 1280×720, from three views each (a second to settle, three measured).
    - The open field is king of the hill's, so Flashpoint has two scenes, not three.
    - Flashpoint runs with `?gpu`: on a software renderer it would otherwise draw at 60% of the size.
    - A second argument writes the numbers as JSON. `CHROME=/path/to/chromium` runs it in that browser, in a window, on
      the graphics chip.
  - **In the games (item 3):** Rifthelm already had "Show frame rate", so item 3 became:
    - both games show the slowest 1% of the last 300 frames beside the frame rate;
    - both games' Settings name the renderer under it, and say when it draws in software.
  - **The first numbers** (this workspace, software drawing, so for comparing only):

    | Scene | Frames a second | Slowest 1% | Draws | Points |
    | --- | --- | --- | --- | --- |
    | Rifthelm, by the station | 10.5 | 200 ms | 11 | 24k |
    | Rifthelm, an assault | 44 | 50 ms | 225 | 26k |
    | Rifthelm, over a surface | 28 | 50 ms | 44 | 66k |
    | Flashpoint, king of the hill | 14 | 100 ms | 111 | 31k |
    | Flashpoint, team deathmatch | 12 | 133 ms | 95 | 120k |

    The station is the slowest scene with the fewest draws, so its cost is in whatever covers the whole screen (the sky,
    the glow, the world behind). Part 2 looks there first.
  - **Item 4 (the owner's computers), for the hardware session:**
    1. In each game, Settings ▸ Graphics: read the "Drawn by" line on the Dell and the Vivobook.
    2. Turn on "Show frame rate". Hold still for ten seconds by a station, in an assault, low over a world, and in
       Flashpoint's two battles, and read the frame rate and the slowest 1%.
    3. Where Node and Playwright are installed: `CHROME=<Rudolf OS's Chromium> node tests/rifthelm_bench_browser_t.js
       8890 bench-<machine>.json`, for the exact numbers.

- **Part 5:** Rifthelm 0.9.65, Flashpoint 0.23.2.
  - **`render.js`:**
    - `F.lamps` in one `drawArraysInstanced`; each light's centre, size, colour, alpha and depth in an instance buffer.
    - Solid items that share a mesh id and need none of the per-item extras (`lc/ac`, `liv`, `city`, `paint`, `atmo`,
      `prec`, `vein`, `fade`; the same skin and fog) draw in one `drawArraysInstanced` per batch: each copy's offset,
      rotation, light and ambient in an instance buffer, the copies nearest first, the batch drawn where its first copy
      stood. The caller's order of solid items is kept (Parts 2-3's grouping and nearest-first order when they are in).
    - `F.batch false` draws every item and every lamp on its own as before, for the picture check.
  - **Flashpoint's halls** (`fp-hallview.js`): the fixed scenery's pieces 14 m → 42 m square, merged by area into 8 meshes
    (one plain shader version), still culled by area (`Hv.ahead`), the far versions kept and drawn past 28 m.
  - **The test:** `tests/rifthelm_batch_browser_t.js` (9 checks; port 8947): the bench's five scenes from its three views
    each, batching off and on, the same picture pixel for pixel on every view; draws and settings before and after; the
    halls; the 2D-canvas fallback.
  - **Before and after** (bench, software drawing, this workspace; frame rates there mean nothing):

    | Scene | Draws | Settings | Points |
    | --- | --- | --- | --- |
    | Rifthelm, by the station | 12 → 11 | 143 → 125 | 25k → 24k |
    | Rifthelm, an assault | 217 → 26 | 1,190 → 235 | 26k → 26k |
    | Rifthelm, over a surface | 42 → 39 | 504 → 512 | 61k → 66k |
    | Flashpoint, king of the hill | 103 → 65 | 1,385 → 787 | 29k → 29k |
    | Flashpoint, team deathmatch | 100 → 64 | 1,410 → 982 | 123k → 215k |

    The new test's own run (live game, the same three views): station 12 → 12 draws; assault 211 → 25; surface 38 → 34;
    king of the hill 100 → 66; team deathmatch 78 → 59.
  - **What is left:** team deathmatch falls from 100 to 64 draws a frame, not to a few dozen: in the halls' front view the
    remaining draws are the soldiers' parts, each with its own light (`lc/ac`) and per-unit extras, which item 1 leaves
    out of the batches by its rule. Its points rise (123k → 215k) because the 42 m merged areas are farther from the
    camera before their far versions take over (28 m from the piece's edge). The hall piece-count checks in the tests were
    written for the old 14 m pieces (over 20 a place); they now accept the few large area meshes (4 to 12 a place).

## For the owner to look at

- Part 1's numbers from the Dell and the Vivobook, and which renderer each uses.
- Which parts go to Freebuff.
