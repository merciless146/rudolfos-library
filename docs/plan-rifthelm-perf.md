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
   (Put back to the 14 m pieces: see Built.)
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

### Part 8. What fills the screen
The owner, 2026-12-21: "Set scheduled tasks to finish the remaining optimization work on Rifthelm and Flashpoint."
Part 1's station scene is the slowest (about 10 frames a second in software) with the fewest draws (11) and points
(24k), so its cost is in full-screen work.
1. Debug-only switches in `render.js` (`F.debugOff`) leave out one piece of the frame at a time: the clear, the sky
   (stars), the glows, the sprites (far worlds), the solid items, the faded items, the running lights, the
   sharpening/upscale pass, and the multisampled frame with its resolve. No game sets them.
2. Each piece's share of the frame, on the bench's five scenes, from the frame's time with and without it.
3. Fixes are built only where the picture stays the same, pixel for pixel, on the bench's five scenes: a pass that
   changes nothing on screen skipped, the sky drawn after the solid items, cheaper but exact shader math, no clearing of
   what is fully drawn over.
4. Fixes that would change the picture (a glow at lower resolution, fewer stars, a cheaper atmosphere) are not built.
   They are described in the pull request, with pictures side by side and their measured gain, for the owner to choose.
5. Check: `tests/rifthelm_fill_browser_t.js` (port 8953): the same picture with every switch false as with none, each
   switch taking out its own piece, and the shares measured.

### Part 9. The halls' culling
The owner, 2026-12-21: "Set scheduled tasks to finish the remaining optimization work on Rifthelm and Flashpoint."
Part 5 first merged the halls' fixed scenery into 42 m pieces: team deathmatch went from about 120k points a frame to
208k, because a larger piece is drawn whole where only a corner of it is on the screen, and is near for longer. That
merge is put back (Part 5's Built): the halls are in 14 m pieces again. Measured while the 42 m pieces were in main:
1. Split the merged pieces into smaller squares (`fp-hallview.js` `PIECE`), so culling leaves out more of what is off the
   screen, while the draws stay low.
2. Near or far is still chosen by the 42 m area each piece lies in, as Part 5 chose it, so the picture stays the same.
   Choosing it by each smaller piece would recover more points but change the picture: measured, offered, not built.
3. Several sizes measured (21, 14, 10.5 and 7 m) with the bench and a frame drawn again with each size; the size with
   the best frame time built, or, if none beats Part 5's 42 m, recorded as measured and not built (the second decision).
4. Check: `tests/rifthelm_hallcull_browser_t.js` (port 8955): every size the same picture, pixel for pixel, as the 42 m
   pieces, in three views of team deathmatch; the points, draws and time of each.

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
- **Part 3:** Rifthelm 0.9.66, Flashpoint 0.23.3.
  - **The versions:** `render.js` builds the solid items' shader with one `#define` per feature: `F_SKIN`, `F_PAINT`,
    `F_LIV`, `F_CITY` (and `F_CITY_GLOW`, low power's glow-only city lights), `F_ATMO`, `F_SPOT`, `F_FADE`; and
    `F_PREC`, `F_VEIN` as before.
  - **Compiled once:** the versions the games use (the plain one, each feature alone, the combinations ships, worlds,
    stations, rings and cloaked hulls make with and without the spotlights, and all features together) are compiled at
    `create()`, each with its own uniform locations. Nothing compiles mid-battle. Any other combination draws with
    the smallest compiled version that has all its features (the extras off through their uniforms).
  - **Each item:** its version has only the features it uses (`skinOf`, `paintOf`, `it.liv`, `it.city`, `it.atmo`,
    `F.spot`, `it.fade`; `it.prec`, `it.vein`); a rock, a wall or debris gets the plain version.
  - **Drawing:** the solid items are grouped by version, nearest the camera first within each group (Part 2's order:
    a stable sort on lists of its own, `F.items` unchanged; `F.order === false` keeps the order given); the faded
    items last, as before. The canvas 2D fallback is untouched.
  - **The check:** `tests/rifthelm_shaders_browser_t.js` (17 checks; port 8943): `render.js` alone with one item per
    feature and one with all of them; the bench's five scenes; each frame compared pixel for pixel against the same
    frame drawn with every feature switch on (`F.allFeatures`); the order within each version group (nearest first,
    `F.order` false the given order).
  - **Item 4 (the owner's computers), for the hardware session:**
    1. In each game, Settings ▸ Graphics: read the "Drawn by" line on the Dell and the Vivobook.
    2. Turn on "Show frame rate". Hold still for ten seconds by a station, in an assault, low over a world, and in
       Flashpoint's two battles, and read the frame rate and the slowest 1%.
    3. Where Node and Playwright are installed: `CHROME=<Rudolf OS's Chromium> node tests/rifthelm_bench_browser_t.js
       8890 bench-<machine>.json`, for the exact numbers.

- **Part 2:** Rifthelm 0.9.65, Flashpoint 0.23.2.
  - **The order:** `www/render.js` `frame` sorts the solid items before drawing them into groups by program
    (`progOf`), nearest the camera first within each group by squared distance from `F.cam.p`. The faded items
    stay last, as before.
    - The sort works on a copy: the caller's `F.items` is never changed.
    - It is a stable sort, so coplanar pieces (equal distance) keep their given order.
    - `F.order === false` keeps today's order, for the test (like `F.cull`).
  - **The check:** `tests/rifthelm_order_browser_t.js` (4 checks; port 8941): the same picture pixel for pixel
    with the sort on and off, and the draws per frame unchanged.
    - `render.js` alone, with overlapping boxes given far-first.
    - Flashpoint's king of the hill and team deathmatch, each frame drawn twice with `preserveDrawingBuffer`.
- **Part 4:** Rifthelm 0.9.67, Flashpoint 0.23.4.
  - **The merge** (`render.js` `upload`): corners whose 48 bytes are equal (position, normal, colour, texture point) are
    merged; a mesh is indexed when that saves at least 30% of its corners, drawn with `drawElements` (Uint16 under
    65,536 corners, else Uint32), otherwise `drawArrays` as before. `create`'s `index` option is the test's switch
    (off uploads every corner). The canvas 2D fallback is unchanged.
  - **The test:** `tests/rifthelm_index_browser_t.js` (11 checks; port 8945). render.js alone with a sphere, a box and a
    hull: the same picture pixel for pixel with indexing on and off; the sphere merges 15,360 -> 2,562 corners, the
    box and the hull stay `drawArrays`; 66,000 unique corners use Uint32 indices. On the bench's five scenes every frame
    is the same picture pixel for pixel with indexing on and off (48, 82, 49, 35 and 27 frames).
  - **Unique corners uploaded, before (every corner) and after (merged corners)** (one run; the tiles and traffic
    streamed differ a little from run to run):

    | Meshes | Before | After | Saved |
    | --- | --- | --- | --- |
    | Planets (17) | 249,216 | 44,116 | 82% |
    | Terrain (49) | 94,080 | 17,297 | 82% |
    | Ground (128) | 49,152 | 9,856 | 80% |
    | Bodies (88) | 16,608 | 12,064 | 27% |
    | Hulls (21) | 13,110 | 13,110 | 0% |

  - **Upload time:** the open field 278 uploads, 63.8 ms in all, slowest 7.6 ms; the halls 171 uploads, 82.3 ms in all,
    slowest 4.0 ms.
  - **The bench, before and after** (this workspace, software drawing, so for comparing only; points count indices,
    so they do not fall):

    | Scene | Draws before / after | Points before / after |
    | --- | --- | --- |
    | Rifthelm, by the station | 11 / 11 | 25k / 24k |
    | Rifthelm, an assault | 201 / 154 | 26k / 26k |
    | Rifthelm, over a surface | 45 / 42 | 67k / 62k |
    | Flashpoint, king of the hill | 117 / 113 | 32k / 31k |
    | Flashpoint, team deathmatch | 98 / 101 | 122k / 124k |

    (Draws and points differ a little between runs as traffic and terrain streaming differ; both runs passed all 8 checks.)
- **Parts 3-5 put together** (the owner, 2026-12-21: "Do it all in one pass"). Parts 3, 4 and 5 were built at once,
  each from main as it was after Part 1, so each lacked Part 2 and the others. One pull request merged them, and
  Flashpoint 0.24.0's orbit overhead, onto main in order:
  - Part 3's versions keep Part 2's nearest-first order, so Part 2's own sort went (it would have sorted twice).
  - Part 4's indexed meshes are drawn with `drawElements` in every version, and their instanced copies with
    `drawElementsInstanced`.
  - Part 5's batches now come from Part 3's groups. A batch is made only in a group whose version has an instanced
    program: plain or skinned, with or without the spotlights (`'i' + version`). Elsewhere each item draws on its own.
  - Part 5 took Rifthelm 0.9.69 and Flashpoint 0.24.1, after the orbit overhead's 0.9.68 and 0.24.0.
  - Parts 2 and 3's tests count indexed draws too, and leave Part 5's batching off (`batch: false`), since they check
    the order.
  - **The bench after all of it** (software drawing, this workspace): draws per frame 11, 27, 39, 66 and 60 (Part 1's
    11, 225, 44, 111 and 95). Team deathmatch drew 208k points, against 120k, with the halls' 42 m pieces; those are
    put back to 14 m below (points 125k).
- **Part 5:** Rifthelm 0.9.69, Flashpoint 0.24.1.
  - **`render.js`:**
    - `F.lamps` in one `drawArraysInstanced`; each light's centre, size, colour, alpha and depth in an instance buffer.
    - Solid items that share a mesh id and need none of the extras the instance buffer does not carry (`liv`, `city`,
      `paint`, `atmo`, `prec`, `vein`, `fade`; the same skin and fog) draw in one instanced call per batch: each copy's
      offset, rotation, light, ambient and own light and ambient colours (`lc`/`ac`, 22 floats a copy) in an instance
      buffer, the copies nearest first, the batch drawn where its first copy stood. The caller's order of solid items is
      kept (Parts 2-3's grouping and nearest-first order when they are in).
    - `F.batch false` draws every item and every lamp on its own as before, for the picture check.
  - **Flashpoint's halls** (`fp-hallview.js`): the fixed scenery stays in 14 m pieces (47 or 48 a place, 30 in the market; one
    plain shader version each), still culled by area (`Hv.ahead`), the far versions kept and drawn past 28 m. Part 5
    first merged them into 42 m pieces (8 a place, 4 in the market); that was put back: with 42 m, team deathmatch's
    points rose from 123k to 215k a frame. The hall piece-count checks in the tests expect over 20 pieces a place again.
  - **The test:** `tests/rifthelm_batch_browser_t.js` (10 checks; port 8947): the bench's five scenes from its three views
    each, batching off and on, the same picture pixel for pixel on every view; draws and settings before and after; items
    with their own light (`lc/ac`) in one instanced batch, the same picture, each own-light box different from the
    frame-coloured one, an item with `lc` alone using the frame's ambient colour, a different `ac` with the same `lc`
    changing the picture; the halls' 14 m pieces; the 2D-canvas fallback.
  - **Before and after** (bench, software drawing, this workspace; frame rates there mean nothing; the after column from
    a run after the put-back, traffic and terrain streaming differ a little run to run):

    | Scene | Draws | Settings | Points |
    | --- | --- | --- | --- |
    | Rifthelm, by the station | 12 → 13 | 143 → 123 | 25k → 26k |
    | Rifthelm, an assault | 217 → 26 | 1,190 → 227 | 26k → 26k |
    | Rifthelm, over a surface | 42 → 40 | 504 → 260 | 61k → 67k |
    | Flashpoint, king of the hill | 103 → 70 | 1,385 → 310 | 29k → 32k |
    | Flashpoint, team deathmatch | 100 → 53 | 1,410 → 261 | 123k → 125k |

    The new test's own run (live game, the same three views): station 21 → 12 draws; assault 220 → 26; surface 41 → 36;
    king of the hill 118 → 77; team deathmatch 105 → 61 (settings 662 → 285; 9 instanced draws over its views).
  - **What is left:** with `lc/ac` in the instance buffer, the soldiers' parts and everything else lit where it stands
    join the batches (main before the put-back: team deathmatch 97 → 68 draws and 622 → 470 settings, 5 instanced draws;
    now 105 → 61 and 662 → 285, 9 instanced). The halls' 14 m pieces cost a few more draws than 42 m but draw fewer points
    (125k against 215k).

- **Parts 6 and 7: measured, and not built** (2026-12-21). By the plan's second decision, a part that gains nothing is
  closed. Both were measured first, and neither has anything to gain.
  - **Part 6 (simpler distant ships):**
    - A hull's low version is nearly the high one: the 40 stock hulls have 30,708 corners high and 30,168 low (2% fewer).
      The big hulls (bulwark, citadel, leviathan, sovereign, ark) are the same in both.
    - Only the Riftborn hull (1,980 → 510) and a few others (pilgrim 1,086 → 870) differ.
    - After Parts 3-5 an assault draws about 27k points in 27 draws, so the ships' corners aren't what costs. Making
      truly simpler distant hulls would change how ships look, for no measured gain.
  - **Part 7 (the HUD only when it changes):**
    - Rifthelm's HUD takes 0.59 ms a frame and Flashpoint's 0.46 ms.
    - Neither HUD was the same two frames running: Rifthelm 0 of 176 frames sitting still and 0 of 178 moving,
      Flashpoint 0 of 63 in a battle. Their clocks, blinks, radar and markers move every frame.
    - Redrawing only on change would never skip a frame, and caching the text could save at most part of half a
      millisecond.
  - **Where the time is:** Part 1's station scene. It is the slowest scene (about 10 frames a second here) with the
    fewest draws (11) and points (24k), so its cost is in what fills the screen: the sky, the glow and the sharpening
    passes, and the planet behind. Finding which is the next step, on the owner's computers' numbers.

- **Part 8:** Rifthelm 0.9.72, Flashpoint 0.26.1. Measured; nothing built that keeps the same picture and gains.
  - **The switches** (`render.js` `F.debugOff`): `clear`, `sky`, `glows`, `sprites`, `solids`, `faded`, `lamps`,
    `upscale`, `msaa`. For measuring only; every switch false draws the same picture as none.
  - **The test:** `tests/rifthelm_fill_browser_t.js` (10 checks; port 8953). `render.js` alone (each switch takes out its
    own piece; the multisampled frame's switch; the 2D-canvas fallback), and the bench's five scenes (the same picture;
    each piece's share). `CHROME=<Rudolf OS's Chromium>` runs it on a graphics chip, for the hardware session.
  - **Each piece's share of the frame** (this workspace, software drawing, antialiasing off; the frame drawn and
    finished, median of 15 rounds; a share under about 5% is noise):

    | Scene | Frame | Clear | Sky | Glows | Sprites | Solid items | Faded | Lamps | Upscale | MSAA |
    | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
    | Rifthelm, by the station | 63 ms | 5% | 1% | 0% | 7% | **94%** | 3% | 0% | none | none |
    | Rifthelm, an assault | 7.7 ms | 10% | 13% | 4% | 4% | **71%** | 0% | 8% | none | none |
    | Rifthelm, over a surface | 18 ms | 10% | 0% | 0% | 0% | **81%** | 0% | 0% | none | none |
    | Flashpoint, king of the hill | 49 ms | 2% | 0% | 0% | 0% | **51%** | 0% | 0% | **45%** | off |
    | Flashpoint, team deathmatch | 78 ms | 0% | 0% | 0% | 0% | **71%** | 0% | 0% | **16%** | off |

    Rifthelm draws straight onto its canvas, so it has no upscale pass and its multisampling is the canvas's own
    (Settings ▸ Graphics ▸ Antialiasing); both are off in software.
  - **By the station, the solid items** (each left out in turn, same method): the world behind the station about 25 ms
    (its city lights about 16 ms, its air about 7 ms), though the station covers most of it; the station's skin about
    25 ms. The sky, the glows and the clear are a few per cent between them: nothing to gain there.
  - **Why covered pixels still cost:** every solid item's shader writes its own depth (the logarithmic depth, for
    worlds millions of metres off and a cockpit half a metre away), so the depth test comes only after the colouring.
    Part 2's nearest-first order can't save a covered pixel's work, and the sky drawn after the solid items wouldn't
    either.
  - **Tried, and not built:**
    - *A depth pass* (each solid item's depth drawn first into a texture; each pixel farther than it let go before its
      colouring): the same picture, but slower in software (64 → 87 ms by the station), and not possible in a
      multisampled frame. Not built.
    - *The city lights' two cell sizes worked out once each* (they appear twice in the shader): no change (21 → 22 ms for
      the world alone). Not built.
    - *The sharpening pass as two programs* (one for a picture at the canvas's size or under, one for a larger one, each
      without the other's branch): the same picture (checked pixel for pixel, six scales and strengths, antialiasing on
      and off), no measured change. Not built.
    - *The sharpening pass reading the nearest pixel* at 100% (where blending weighs nothing): 1 to 9 pixels differ in a
      320 × 200 frame. Not the same picture; not built.
  - **For the owner to choose** (changes a few pixels; pictures in the pull request): **the faces turned away.** A mesh's
    closed shells (each edge met by one other triangle, the other way round) seen from outside their box need not draw
    their faces turned away: every one lies behind a face of the same shell. `render.js` would find the shells when a
    mesh is uploaded and draw them with face culling.
    - Gain (same method): by the station 63.7 → 27.9 ms; an assault 7.7 → 5.2 ms; over a surface 15.8 → 15.9 ms; king of
      the hill 49.2 → 48.1 ms; team deathmatch 89.9 → 86.9 ms.
    - What changes: 0 to 4 pixels a frame, at an outline where a face turned away had won a depth tie with the face in
      front (today a stray speck of the far side shows there; culled, the near side does). Found on the soldier's own
      body in Flashpoint and on a station's rim in Rifthelm.

- **Part 9: measured, and not built** (2026-12-22). Smaller pieces draw the same picture with far fewer points, but no
  faster here, so by the plan's second decision the part is closed. The code is kept, unmerged, on the branch
  `perf-hallcull-measured`, for the hardware session. (Measured with Part 5's 42 m pieces in main; the halls are back at
  14 m, the 14 m row's numbers below.)
  - **How it was made the same picture:**
    - Each smaller piece's corners are given round its 42 m area's middle, the very numbers Part 5's pieces had then.
      Pieces made round their own middles differed by 26 to 91 pixels a frame, from the corners' rounding.
    - Near or far is chosen by that area, as before.
    - `render.js` keeps a second, tighter reach for culling, from the middle of each mesh's box. A mesh is off the screen
      when either reach says so, since both hold every point.
  - **The check:** `tests/rifthelm_hallcull_browser_t.js` (8 checks; port 8955; on the branch). In three views of team
    deathmatch (the shafts), a frame captured from the live game is drawn again with the halls in each size. Every size
    is the same picture as the 42 m pieces, pixel for pixel; the 2D-canvas fallback draws them.
  - **Each size** (this workspace, software drawing; points a frame, the three views' mean; draws in the three views;
    the frame drawn and read back, the three views' medians added, 25 rounds, two runs):

    | Pieces | Meshes | Points | Draws | Frame, run 1 | Frame, run 2 |
    | --- | --- | --- | --- | --- | --- |
    | 42 m (Part 5 then, put back) | 8 | 212k | 184 / 22 / 22 | 200 ms | 207 ms |
    | 21 m | 24 | 169k | 198 / 23 / 26 | 199 ms | 201 ms |
    | 14 m (today) | 48 | 150k | 218 / 26 / 29 | 201 ms | 200 ms |
    | 10.5 m | 79 | 145k | 243 / 29 / 36 | 202 ms | 198 ms |
    | 7 m | 140 | 142k | 297 / 34 / 45 | 200 ms | 204 ms |

    In the second view the points fall from 191k to 89k at 14 m; the frame's time stays within about 3%, run to run.
  - **The bench, team deathmatch** (whole game; main then with 42 m pieces, and 14 m pieces, run in turn): main 11.9,
    12.7, 12.6 and 12.7 frames a second at about 210k points and 62 draws; 14 m pieces 11.2, 13.9, 14.0, 13.2 and 11.8
    at about 130k points and 73 draws. The difference is within the bench's own spread.
  - **Why nothing is gained here:** software drawing spends its time colouring pixels, not on points (Part 8: the solid
    items' colouring is most of the frame). A graphics chip that is held back by points might gain, so the hardware
    session can run the test from the branch: `CHROME=<Rudolf OS's Chromium> node tests/rifthelm_hallcull_browser_t.js`.
  - **Not built, changes the picture:** near or far chosen by each 10.5 m piece itself. It draws about 125k points
    against 212k, changes 60,000 to 99,000 pixels a frame (the far versions' plainer walls, nearer the camera), and
    gains about 2 to 8% of the frame (the most in the widest view).

## For the owner to look at

- Part 1's numbers from the Dell and the Vivobook, and which renderer each uses.
- Which parts go to Freebuff.
- Part 8: whether to build the faces turned away (above), which changes 0 to 4 pixels a frame for up to half the
  station scene's time.
- Part 9: whether the hardware session's numbers make the smaller hall pieces worth building (the branch
  `perf-hallcull-measured`; the same picture, about 30% fewer points, no gain in software; 14 m are the halls' pieces
  today, 42 m having been put back).
