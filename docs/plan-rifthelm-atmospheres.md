# Rifthelm: landing on worlds with air (plan)

Today a ship can land only on airless worlds; the safety holds it off every world with air. This plan opens them in
three stages: thin air first (A1), then thick, dry air (A2), then worlds with seas and life, the great powers' homes
among them (A3). It takes the place of the outline "Worlds with atmospheres" in
[plan-rifthelm-core.md](plan-rifthelm-core.md) and builds on [plan-rifthelm-landing.md](plan-rifthelm-landing.md) and
[plan-rifthelm-ultra-worlds.md](plan-rifthelm-ultra-worlds.md). Part of [plan-rifthelm.md](plan-rifthelm.md).

**Status (2026-12-28): nothing is built.** The owner, asked whether to start on worlds with air, chose **"Plan only,
for now"**. Building starts only when the owner says so. The questions for the owner are at the end, each with a
recommendation. Numbers marked *start* are starting values, to be tuned in play.

## In short

- **A1, thin air** (under 0.1 bar): about 1.1 million worlds, one or more in 29% of the systems that have worlds. They
  have no seas, no life and next to no clouds, so A1 waits for neither the world maps nor the clouds. A light drag, a
  coloured sky and haze. On the slowest computers measured it costs about a sixth of the frame rate at High and
  nothing measurable at Low.
- **A2, thick dry air** (0.1 to 30 bar, no water): nearly eight times as many worlds. Real drag, heat for those who
  fly faster than is safe, weather overhead.
- **A3, water and life:** 11 of the great powers' 12 home worlds lie under 2 bar, the twelfth at 27. It needs the
  world maps and the largest modelling job, cities.
- **Three findings that shape the plan:**
  1. **Simply allowing the landing would move things that exist.** Ports, ruins, wrecks and Flashpoint's battles are
     all placed by the same question, "can a ship land there?" (Part 1).
  2. **A world's ground does not match its picture from orbit.** The blue of a sea lies on high ground as often as on
     low. Nobody sees it today; A3 cannot be built until the maps settle it (Part 9).
  3. **The ground must be the same at every graphics setting,** and the maps plan reads the maps at Ultra only (Part
     9, question 7).

## Where things stand

Read from the code of main on 2026-12-28 (`0f5b9e7`).

- **The rule** (`landing.js` `landable`): any air at all means no. Then no gas giants, 30 to 700 K, at most 2.5 g.
- **The safety** (`scene.js` `SAFE`, `play.js` `safety`, `holdOff`): ships are held 12% of the radius up over a world
  with air. That is about 64 km over an Earth-sized one, far above where its gravity begins (13 km), so nobody has
  flown in air yet.
- **Every world has its air already** (`galaxy.js`): its pressure (`bars`, 0.05 to 90), its temperature and, since
  track W, what the air is made of (`air`). Nothing new has to be drawn from the galaxy's seed.
- **The ground exists for them too:** `terrain.js` makes heights for any solid world. Only the drawing and the contact
  rules leave worlds with air out (about ten places in `play.js` and `scene.js` that read `atmo`).
- **Haze exists:** the shared renderer has fog by distance (`F.fog`, made for Flashpoint), set for each thing drawn.
- **A sky exists:** Flashpoint's `fp-sky.js` works out the sky of a place on a world at a moment: sun, moons, dusk,
  stars at night, weather by climate. It uses Rifthelm's own `scene.js`, and node runs it.
- **A heat gauge exists** (`combat.js`): it cools by 0.12 a second, locks the guns past 1 and harms modules past 1.15.
  Lasers, cloaking and stars feed it.
- **Not there, though the landing plan describes them:** heat on a hot world's day side, and the higher fuel use on
  very cold ones. This plan does not depend on them.

### How many worlds, by their air

60,000 sampled systems of the normal galaxy (46,745 with worlds), 200,194 solid worlds and moons with air. "Can open":
30 to 700 K and at most 2.5 g, as for airless worlds.

| Pressure | Share of those with air | Can open | With water | Living |
|---|---|---|---|---|
| under 0.1 bar | 9% | 16,532 | 0 | 0 |
| 0.1 to 0.15 | 5% | 9,386 | 511 | 197 |
| 0.15 to 0.5 | 16% | 28,719 | 1,562 | 617 |
| 0.5 to 3 | 25% | 44,479 | 2,304 | 919 |
| 3 to 10 | 16% | 27,552 | 1,532 | 611 |
| 10 to 30 | 15% | 24,623 | 1,406 | 562 |
| over 30 | 14% | 23,098 | 1,251 | 546 |

- **0.1 bar is a natural line:** the galaxy gives a world water only above it. So under it there is no sea and no
  life, always.
- **For comparison:** 189,912 airless worlds in the sample can be landed on today. A1 adds 9% to them, A2 another 67%,
  A3 4%.
- **New ground:** in 2.5% of systems a thin-air world would be the first place to land at all.
- **Heavier than moons:** half of the thin-air worlds pull more than 1.06 g. A ship on its landing jets alone (the
  Deinotherium, the Brontosaur, the capital ships) can land on 44% of them; every ship with strong thrusters on nearly
  all.
- **The Rift is alike:** 9% under 0.1 bar. Its Wasteland worlds all have water, so they come with A3.

## What each stage opens

| Stage | Worlds | Needs first | New for the pilot |
|---|---|---|---|
| **A1** | under 0.1 bar | nothing | sky, haze, light drag, landing, ground scan, first-landing pay |
| **A2** | 0.1 to 30 bar without water, Titan-like moons included | A1 played | strong drag, heat that matters, weather overhead, wind |
| **A3** | 0.1 to 30 bar with water | A2; the world maps in the game (track rm) and their ground (Ultra worlds, Part 5 item 6) | seas, living ground, the powers' cities |
| stays shut | gas giants, over 30 bar, over 700 K, over 2.5 g | | the target card says which |

## Principles

- **Nothing that exists moves.** No port, ruin, wreck, assault, contract or saved landing changes place. New things
  come from new draws with their own seeds.
- **The same world for everyone.** The ground, the air's drag and heat, and the weather come from the world and the
  game's clock, never from the graphics setting. Graphics change only how richly it is drawn.
- **Slow computers can do all of it.** Every stage can be flown at Low, in low-power mode and on a software renderer.
- **Flight assist flies the air for you.** A pilot who has only landed on moons must be able to land here with the
  same keys and not burn up. Danger is for those who switch the assist off.
- **One set of numbers:** a new file, `air.js`, holds the air's rules, pure, so that node tests them and the HUD, the
  flight and the autopilot read the same figure.
- **No version number is chosen here,** and no stage needs a new save format.

## A1: thin air

### Part 1. Two questions in place of one

`landable(p)` is asked for two different things: "may this ship set down here?" and "could someone have built here?".
Opening the first must not change the second.

1. `landable(p)` keeps today's meaning and its name (airless ground), and all that places things goes on asking it:
   `surface.js` (ports, lone outposts), `sites.js` (ruins, hulks, wrecks), `colonies.js` (ground colonies),
   `contracts.js` (survey work) and `assaults.js` (`groundOnly`: Flashpoint's worlds are those where ships can **not**
   land).
2. A new `opened(p)` in `landing.js`: `landable`, or a world whose air's stage is built. What the pilot does asks it:
   contact, gear, landing assist, ground scan, automatic spotlights, the safety, the cruise's drop point, terrain
   drawing, `canLand` and the target card. Each stage raises one constant.
3. **Why it matters, measured.** 20,000 systems compared before and after letting `landable` itself say yes:

   | What would move | thin air let in | all air let in |
   |---|---|---|
   | A port system's surface ports | 31% of systems with any | 92% |
   | Lone outposts and camps | 17% | 67% |
   | Ruins, hulks and wrecks | 17% | 69% |
   | Flashpoint's assaults (12 seasons, 281 in all) | 34 moved, 8 of them gone | 280 moved, 260 of them gone |

4. Tests: a digest of the ports, sites, contracts and assaults of 5,000 systems is the same as before, in both
   galaxies.

### Part 2. The air's numbers (`air.js`)

1. **At the ground:** density from the pressure, the temperature and the gas (the ideal gas law; carbon dioxide for
   `thin`).
2. **How fast it thins:** by its scale height (temperature and gas against gravity), divided by √12 because the game's
   worlds are a twelfth of real size, and never more than a sixth of the height of the world's line, so that it is as
   good as gone at the top. The second rule is needed on about a third of worlds. Below the world's mean level the
   density stays as at that level.
3. **Its top is the line where gravity begins** (`karman`: 13 km for an Earth, 6 to 57 km for nine worlds in ten, more on
   the heaviest). It is already the line where flight joins the world's turning frame and cruise locks, so no height in
   the game changes.
4. **Drag:** against the ship's speed through the air, which turns with the world: ½ × density × speed² ÷ 2,500 kg/m²
   (*start*: the hull's own mass from `fuel.js` over a front of 0.12 length², a coefficient of 0.5). A laden ship is
   slowed less. Broadside three times as much (*start*).
5. Cost: about 16 billionths of a second a ship a step, measured: nothing.
6. Tests: density at the ground, halfway and at the line for known worlds; none above the line; drag never turns a
   ship round; it does not depend on the frame rate.

| Air at the ground | Density (kg/m³) | A ship with no thrust falls at |
|---|---|---|
| thin, typical (0.07 bar, 185 K, 1.06 g) | 0.20 | 510 m/s |
| 1 bar, 288 K, 1 g | 1.2 | 201 m/s |
| 3 bar, 260 K | 3.9 | 115 m/s |
| 30 bar, 400 K | 40 | 36 m/s |

Thin air varies more than its pressure says: from 0.07 to 1.36 kg/m³ (the middle 90%), because the coldest worlds' air
is dense. So the rules go by density, never by the stage.

### Part 3. Flying and landing in it

1. **Drag** goes into `flight.js` beside gravity (`s.air`, set by the caller as `s.grav` is). Flight assist leans
   against it as it does with the open hatch, so the speed asked for is the speed flown, as far as the drive allows.
2. **What a pilot notices in thin air: little,** and that is right for a first stage. Flown with `flight.js` and this
   drag, from the line straight down to 300 m:

   | Ship | Time, no air | Time, thin air | Strongest drag |
   |---|---|---|---|
   | Dodo | 63 s | 63 s | 0.04 g |
   | Jackalope (the fastest) | 34 s | 34 s | 0.10 g |
   | Griffin | 67 s | 67 s | 0.02 g |
   | Mammoth | 97 s | 97 s | 0.04 g |

3. **Heat:** Part 6's rule and flight assist's safe speed are in from the start, but in typical thin air only four
   hulls can fly fast enough to feel them.
4. **Touchdown:** the same limits, gear, landing assist, crash rule and insurance. No heat shield is needed.
5. **The safety:** over an opened world it holds 300 m above the terrain with the gear up and lets go with it down, as
   on a moon. A closed world keeps today's 12%.
6. **NPC ships** keep 450 m off this ground as they do off a moon's, and feel the same drag. Canisters rest on the
   terrain.
7. **The HUD:** the surface panel gains one line, AIR, with the pressure outside, and the safe speed once it is near.
   The target card says "Landable · 0.07 bar · 1.06 g · lift 9.4 g" or "Not landable: too much air (3.0 bar)". In all
   nine languages.
8. **Sound:** a rush of wind that grows with density and speed, made in the game.
9. Landing data, first landings, the ground scan and its deposits work as they do now (they ask only for a world and a
   place).

### Part 4. Sky, haze and ground

1. **The sky** is a dome of a few hundred triangles, coloured at its corners: overhead, at the horizon, towards the
   sun, dusk and night. The colours come from the air: its make-up, its density above the ship and the sun's height.
   It fades to black as the ship climbs to the line.
2. **One sky for both games:** the colours are `fp-sky.js`'s, so a world has the same sky in Rifthelm and in
   Flashpoint. Flashpoint's thin air is dark blue today; a dusty, dry world's should be tan. That goes into
   `fp-sky.js` once, with Flashpoint's sky tests run.
3. **Order of drawing:** the dome first and without depth, then the stars dimmed by the sky's brightness, then the
   star's glow, then everything else. (In the trial the dome was an ordinary object and hid the sun and the moons
   behind it.)
4. **Haze:** the renderer's fog in the horizon's colour, its rate set for each ground tile from the air's mean density
   between the ship and the tile. So the ground clears as the ship climbs, and no shader changes. If tile edges show,
   the rate moves to the corners of the triangles. **Moons, planets and stations outside the air get none of it:** by
   distance alone they would vanish; they take a share of the sky's colour instead.
5. **The change from globe to ground** (at 0.3 radii, far above the air): the ground's tiles get the haze at the limb
   that the globe has, so the air does not go out at the change.
6. **The ground:** `terrain.js` as it is, with fewer small craters where there is air, since small stones burn up on
   the way (*start*: half as many of the four smallest sizes). **This is fixed before A1 ships:** afterwards ports and
   landed ships stand on that ground, and it may not change.
7. **Dust:** a dry world's haze is thicker on some days than others, by the world and the game's day. Looks only.
8. **World maps and clouds give A1 nothing, and it needs nothing from them:** the maps are for worlds with water; the
   clouds' own rule gives a thin-air world 2% cover (4% at most).

![Left: the ground of a thin-air world as the game would draw it today. Middle: with the dome and haze. Right: with a sky worked out at every pixel. A trial with rough colours, 600 m up.](atmospheres/sky-trial.jpg)

*A trial in a scratch copy, 600 m over Ixorvin h (0.098 bar): as the game would draw it today; with the dome and haze;
with a sky worked out at every pixel, using Earth's air. The colours are rough.*

### Part 5. Something to find there

A pull request of its own after the landing works, so that landing can be judged first (question 3).

1. **Colonies** may put a camp, an outpost or a settlement on a thin-air world (`colonies.js` asks `opened`). A new
   choice for the player; no colony moves.
2. **Lone outposts and camps:** a new draw, 4% of systems with a thin-air world and no port in space (*start*), added
   after the ones that exist.
3. **Ruins:** about two in three of the galaxy's ruins lie on worlds with air; where the system had other ground, a
   smaller site was put there instead. Those stay. Where the ruin's own world has thin air (8 of 154 in the sample),
   it gets its field as well.
4. **Hulks and wrecks:** a new draw for thin-air worlds only.
5. Tests: Part 1's digest is still the same with the new places left out; none stands inside another.

## A2: thick, dry air

### Part 6. Safe speed and heat

1. **Heat grows with the cube of the speed and the square root of the density** (the usual rule for entry). *Start*: 7
   × 10⁻⁹ × √density × speed³ of the gauge a second, against the 0.12 it sheds.
2. **So every height has a safe speed,** where the two balance: 250 m/s in Earth's air at the ground, 337 in typical
   thin air, 206 at 3 bar, 140 at 30.
3. **Flight assist keeps under it.** With the assist off, nothing does: the gauge climbs, the guns lock, then modules
   burn. A dive in the Jackalope from the line to 300 m:

   | Air | Assist holding: time, heat | Full speed: time, heat |
   |---|---|---|
   | 1 bar | 36 s, 0.06 | 33 s, 1.41 (modules burning) |
   | 3 bar | 41 s, 0.07 | 33 s, 4.0 |
   | 30 bar | 65 s, 0.08 | 42 s, 8.1 |

   The Dodo, the Griffin and the Mammoth are too slow to burn at any pressure tried.
4. **This is a game's heat.** Real air would warm a ship at these speeds by under 100 degrees; real entries are twenty
   times as fast. The game's ships do not orbit, so the danger is put where they do fly.
5. **Thick air is a brake:** at 30 bar a Dodo's top speed falls from 220 to 85 m/s, a Mammoth's from 150 to 52. The
   HUD shows the top speed the air allows. A full-speed dive at 3 bar brakes a Dodo at 2 g and a Jackalope at 6; at 30
   bar, 7 and 14 g. With the canopy broken the pilot feels it.
6. **No lift from wings.** Hulls differ too much (a whale of a freighter, a wedge), and flight assist already holds
   height. Lift would be a second flight model for a small gain.
7. **Entry glow:** a few glows round the ship as the heat rises, softened by Reduce flashing.
8. **A shield module** is question 5.

### Part 7. Weather overhead

1. **From the clouds that exist** (`clouds.js`): the field gives the cover over any place on any day. One look a
   second sets the sky: clear, broken or overcast, the sun dimmed, the light flat under a full veil. At every graphics
   setting, since the weather is the same for a whole wing.
2. **Cloud as a layer to fly through:** at Ultra on a graphics card only (its cost is below). Elsewhere, passing its
   height whitens the view for a moment, by the haze.
3. **Dust, methane haze, sulphur veils:** the haze's colour and rate from the air. Sight falls to a few kilometres at
   10 bar and over; the pads' lights and the approach cone show through it.
4. **Wind:** question 6.
5. **Titan-like moons** come here: 1 to 3 bar, cold, orange.
6. Tests: the same place and day, the same weather for host and guest; the sky's cover over a place is the globe's.

### Part 8. The heavy end

1. Up to 30 bar for every hull (question 4). Over it the safety holds as today; the card says "Crushing air".
2. The terrain has large, worn craters only, and softer slopes, fixed before the stage ships.
3. Heat on the ground past 450 K (the landing plan's own rule, never built) goes in here: the gauge rests higher the
   hotter the air. 700 K stays the limit.

## A3: seas and life

### Part 9. Ground that matches the globe

1. **Today it does not.** On 100 worlds with seas, the blue of the globe lies over 65% of the lower half of
   `terrain.js`'s ground and 65% of the upper half: no relation at all. The colours are one noise, the heights
   another.
2. **The maps mend it:** the Ultra worlds plan, Part 5 item 6, takes the ground's height, sea and plants from the
   world's map. A3 waits for it.
3. **At every quality.** That plan reads the maps at Ultra only. For the look from orbit that can stay, but the ground
   may not differ between two pilots of a wing, or between today's setting and tomorrow's: ports and landed ships
   stand on it. So **coming within reach of a mapped world, every setting reads its one map**. Measured: 19 to 21 KB,
   7 to 10 ms to decode here.
4. **A map is coarse:** one of its points covers about 3 km of an Earth-sized world here. It gives the coasts and the
   ranges; `terrain.js`'s finer noise is added to it, less near coasts.
5. **Decoding must agree.** Browsers may differ by a step of brightness. A landed ship and a port are kept by their
   height over the ground, so a small difference does no harm; the wing's test compares two browsers' heights all the
   same.
6. **At Low and High from orbit** the globe keeps today's colours, which do not fit the map. Either the globe is
   coloured from the map at every setting (one picture per world, once), or it changes on the way down. Recommended:
   coloured from the map whenever it has been read. Track rm should know of this before it builds Parts 3 to 5.

### Part 10. Seas

1. **Drawn as ground:** where the terrain is under the sea's level, the tile is drawn at that level, flat and in the
   sea's colour. No second layer, so it costs nothing more to fill. (The globe's own sphere cannot serve: with 5,120
   triangles its faces lie up to 300 m under a true sphere.) The star's glint at Ultra.
2. **The level:** the height with the world's share of water (`sea`) beneath it. Found from 4,000 points in about 7
   ms, once.
3. **No landing on water:** the safety holds the ship 20 m above it, gear up or down (question 8).
4. Ports and sites stand on dry land, clear of the shore.

### Part 11. Living ground, and the powers' homes

1. **Plants** as colour first (the map's), then low, simple clumps near a landed ship at High and Ultra.
2. **The homes, as they are:** 0.13 to 26.9 bar, 0.34 to 1.21 g, 283 to 327 K. Four pull more than 1 g, so a ship on
   its jets alone cannot land there; it keeps to the port in space.
3. **One surface starport on each home world first,** from `surface.js`'s parts, under open sky (no domes), with a
   skyline of simple blocks that fits the city lights. Real cities are a plan of their own.
4. **Rules of the port** as on any: clearance, pads, the queue, wanted pilots refused.
5. **Flashpoint** keeps its battles on these worlds. A port and a battle never share a place.
6. Living worlds of the Rift and Wastelands open with this stage; the Rift still has no surface ports.

## What it costs to draw

**How it was measured (2026-12-28).** A scratch copy of the game with thin-air worlds let through, 600 m and 6 km over
Ixorvin h; 1280 × 720, automatic resolution off, no limit on the frame rate, three views, twice over. Chromium drawing
in software (llvmpipe, two processors): the slowest kind of computer the game runs on. **No graphics card was
measured,** as this workspace has none.

| At 600 m | High, full resolution | Low, half resolution |
|---|---|---|
| The ground, as for a moon | 42 fps (23.5 ms) | 82 fps (11.8 ms) |
| + haze | 40 (24.5) | 74 (12.6) |
| **+ dome and haze (A1)** | **35 (28.6)** | **77 (12.4)** |
| A sky worked out at every pixel, and haze | 14 (70) | 39 (25) |
| Dome, haze and a cloud layer over the whole view | 19 (52) | 51 (20) |
| Dome, haze and one more full layer (a separate sea) | 29 (35) | 65 (15) |

- **6 km up the shares are the same** (High: 46 fps, 38 with dome and haze, 15 with a sky at every pixel).
- **A1 costs 5 ms at High** and is lost in the noise at Low. It stays over the landing plan's 30 fps for a landed
  ship.
- **A cloud layer costs 23 ms, a sky at every pixel 42 ms** more than the dome: graphics cards only, as the core plan
  guessed. Both cost more than it guessed: the sky takes nearly two thirds of the frame rate (a third to a half
  expected), a cloud layer over the whole view up to 45% (a quarter to a third).
- **A sea as a layer costs 6 ms,** which is why Part 10 draws it as ground.

### What each computer sees

| | Sky | Haze | Clouds | Sea | Ground |
|---|---|---|---|---|---|
| **2D fallback** (no WebGL) | one flat colour | none | the sky's colour only | flat colour | the globe, as for moons today |
| **Low, low power** | dome, fewer triangles | yes | the sky's colour only | flat | tiles, half as fine |
| **High** | dome | yes | the sky's colour, dimmed sun | flat | tiles |
| **Ultra** (graphics card) | dome; at every pixel if the card has room | yes | a layer to fly through, shadows | glint | tiles, plants |

Automatic resolution works as now. Ultra's sky at every pixel is optional and comes last.

## Order of building

Each line is one pull request, playable by itself.

| Stage | Pull request | Parts | Size |
|---|---|---|---|
| **A1** | 1. The two questions, and the digest test (nothing changes for the player) | 1 | small |
| | 2. `air.js`; drag and the safe speed in `flight.js`, not yet reached | 2, 3 (item 1), 6 (items 1 to 3) | medium |
| | 3. Thin air opened: landing, safety, NPCs, HUD, dome, haze, ground | 3, 4 | large |
| | 4. Colonies, outposts, ruins and wrecks there | 5 | medium |
| **A2** | 5. Dry worlds up to 30 bar opened: heat, glow, the shield if wanted, worn ground | 6, 8 | large |
| | 6. Weather overhead, wind if wanted; the cloud layer at Ultra | 7 | medium |
| **A3** | 7. The ground from the maps, at every setting | 9 | large |
| | 8. Seas; water worlds opened | 10 | medium |
| | 9. Plants; the homes' starports | 11 | large |

- **Beside the other tracks:** pull request 3 touches `play.js` and `scene.js` where crash sites (rc) and the maps
  (rm) do as well. Best after rc's pieces in flight are merged.
- **After pull request 3: stop, and let the owner fly it.** A2 follows only if A1 is liked.

## Tests

- **Node:** `rifthelm_air_t.js` (Part 2's numbers; drag; safe speed; assist never past it over 200 worlds and every
  hull; no ship burns with the assist on); `rifthelm_opened_t.js` (Part 1's digests in both galaxies; which worlds
  each stage opens; none has water in A1). The landing, terrain, scene, sites, surface, colonies, contracts and
  assaults tests unchanged and passing.
- **Browser:** a Dodo lands on a thin-air world and takes off; its save loads with it landed. The sky is black above
  the line and not below it; the stars return at night; a moon in the sky is not lost in the haze; no seam at tile
  edges (pixels compared). The same at Low, in low power and on the 2D fallback, without errors.
- **A wing:** host and guest stand on the same ground within half a metre and see the same weather. A guest on an
  older version, still held off that world, is told so.
- **Flashpoint:** its sky, assault and strike tests, since `fp-sky.js` and the renderer are shared.
- **The bench** (`rifthelm_bench_browser_t.js`) gets a scene over a thin-air world. A pull request that takes more
  than 6 ms a frame at High here is not merged.
- **On the owner's computer** (the hardware session): the same scene at High and Ultra on the ThinkPad's graphics; a
  landing with keyboard, controller and touch.

## Risks, and what to do about them

| Risk | What to do |
|---|---|
| Opening the worlds moves ports, ruins or battles | Part 1 comes first, with its digest test. |
| The ground changes after people have landed on it | Craters and slopes fixed before each stage ships; A3's worlds stay shut until the maps are in. |
| Thin air feels like a moon with a coloured sky | It nearly is. Stop after A1 and ask the owner before A2. |
| Heat punishes new pilots | Flight assist keeps under the safe speed. |
| Haze or weather hides a pad | The approach cone and pad lights show through; sight never under 3 km within 5 km of a port. |
| Two skies for one world in the two games | One source, `fp-sky.js`. |
| Too slow on old computers | Dome and haze only; the bench's limit; everything heavier is for graphics cards. |

## Questions for the owner

1. **Build it, and when?** (a) Not at all. (b) A1 alone, then play it and decide. (c) All three stages in a row.
   **Recommended: (b),** once the crash sites are in. A1 is the cheapest stage and tests everything the others need.
2. **Where "thin" ends.** (a) 0.1 bar: no seas and no life, always. (b) 0.15 bar, the game's own word "thin": half as
   many worlds again, but a few have seas and life that A1 cannot draw. **Recommended: (a).**
3. **What stands on thin-air worlds.** (a) Nothing: land, scan, be paid for the first landing. (b) Also colonies, lone
   outposts, ruins and wrecks, all newly added, nothing moved. **Recommended: (b),** as the pull request after the
   landing itself.
4. **How thick is too thick?** (a) 10 bar: 71% of worlds with air, but it shuts out one power's home (27 bar). (b) 30
   bar: 86%, and every home. (c) No limit. **Recommended: (b).** Over 30 bar nine in ten are "exotic", hot or
   crushing; it is good that some worlds stay out of reach.
5. **A heat shield to buy?** (a) None: every ship may enter air, flight assist holding it to the safe speed. (b) An
   optional module that raises the safe speed by half. (c) Thick air only with a shield. **Recommended: (a) for A1,
   (b) for A2.** (c) would close the worlds again for new pilots.
6. **Wind that pushes the ship?** (a) No, looks and sound only. (b) Gentle gusts in A2, none under 100 m over a pad,
   held by flight assist. **Recommended: (b),** with a switch in Settings.
7. **The maps read at every graphics setting when landing** (A3 only). It changes the maps plan's "without Ultra the
   maps are not read". (a) Yes: one map of about 20 KB as you come near. (b) No: water worlds can be landed on at
   Ultra only. **Recommended: (a).** It is worth settling now, as track rm is about to build that part.
8. **Water.** (a) The safety holds you 20 m over it. (b) Touching it is a crash. (c) Ships float. **Recommended:
   (a).** The core plan said (b); losing a ship to a surface that looks flat and safe would be unkind.
9. **The powers' homes in A3.** (a) One surface starport each, with a simple skyline. (b) Real cities, planned by
   themselves. **Recommended: (a) first.**

## How the figures were made

By small scripts and a scratch copy of the game, none of them kept; each can be made again from this list.

- **Worlds:** `galaxy.js`'s `sampleGalaxy(60000, 311)`, the Rift's through `riftOf`. The galaxy's totals are the
  sample times 4 million ÷ 60,000.
- **What would move:** `sampleGalaxy(20000, 311)`, each system asked for its ports as if it had each class of port,
  for its lone ports and for its sites in season 3, with `landable` as it is and with it changed; the assaults of
  every war in seasons 1 to 12.
- **Flights:** `flight.js` itself, 60 steps a second, the nose straight down, slowing with the retros to stop at 300
  m. Ships whose retros are weaker than the world's pull come down level on their thrusters instead; they were not
  flown.
- **Home worlds:** `factions.js` `majors()`.
- **The rules behind heat and per-corner skies** are the sources named in the core plan (atmospheric entry; GPU Gems
  2, chapter 16).
