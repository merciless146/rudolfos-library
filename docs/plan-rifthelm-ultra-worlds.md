# Rifthelm: Ultra graphics and mapped worlds (plan)

An "Ultra" graphics setting, and pre-generated maps for the worlds people could live on. Asked for by the owner on
2026-12-26, after concept pictures made from the game's own screenshots: "Would it be possible to replicate these
visuals as 'ultra' graphics settings for Rifthelm?", then "1,024 pre-generated maps for Earthlike planets, 512
pre-generated maps for other categories of 'living worlds', 512 pre-generated maps for 'worlds with traces of life', and
1,024 pre-generated maps for 'liquid water and close to Earth's conditions'", the map for a planet "narrowed depending
on factors such as heat, light exposure, tidal-locking, atmospheric pressure/composition, sea level, etc", and:

> "Habitable planets in the rift will be more likely to have alien foliage/vegetation while habitable worlds in the
> normal galaxy will be more likely to have green, carbon-based vegetation. mapsets may also show deserts of either tan
> or black/volcanic sand. Clouds will be dependent on atmospheric pressure/composition and will be able to change
> dynamically, but very very slowly, and significant or noticeable changes in cloud/weather patterns will only be
> apparent from orbit as the in-game clock progresses (to give the scope of how the weather on appropriate planets will
> be dynamic but slow)"

Part of [plan-rifthelm.md](plan-rifthelm.md).

**Status:** Part 1, items 1 to 5 and 7 built (2026-12-27, the PR of branch `tw-world-facts`; `galaxy.js` `FACTS`,
`tests/rifthelm_worldfacts_t.js`): every world has `sea`, `air`, `flora` (with `floraCol` and `floraThin`), `sand` and
`ice`, data only, nothing drawn from them yet. What was chosen where this plan was silent is under "Part 1 as built".
Part 8, item 5 (lithium and sodium as materials) built as data (the PR of branch `tw-lithium-sodium`; what was chosen
is in [plan-rifthelm-materials.md](plan-rifthelm-materials.md), "Part 3 as built"); the lights' colours are in the list below.
Part 1, item 6 (but its raids) and Part 9, item 1 as data (not the drawing) built (the PR of branch `tw-rift-living`;
`galaxy.js` `riftLife`, `tests/rifthelm_riftlife_t.js`, `tests/rifthelm_riftlife_browser_t.js`; "Part 9 as built"
below). Part 1, item 6's raids and Part 9, items 3, 4, 7 and 8 (the colony's pace; not the lights' half) built (the PR
of branch `tw-wasteland-rules`; `tests/rifthelm_wasteland_t.js`, `tests/rifthelm_wasteland_browser_t.js`; "Part 9, items
3, 4, 7 and 8 as built" below). Part 9, item 2 (standing ship graveyards) built (2026-12-28, the PR of branch
`rw-graveyards`; `tests/rifthelm_standing_t.js`, `tests/rifthelm_standing_browser_t.js`; "Part 9, item 2 as built" below).
Part 9, item 5 (the ports' markets) built (2026-12-28, the PR of branch `rw-markets`; `tests/rifthelm_wastemarket_t.js`,
`tests/rifthelm_wastemarket_browser_t.js`; "Part 9, item 5 as built" below).
Part 9, item 6 (missions) built (2026-12-28, the PR of branch `rw-missions`; `wastework.js`,
`tests/rifthelm_wastework_t.js`, `tests/rifthelm_wastework_browser_t.js`; "Part 9, item 6 as built" below).
Part 9, item 8's half lights built (2026-12-28, the PR of branch `rw-lights`; "Part 9, item 8's lights as built" below).
The Riftborn as the raiders of colonies in the Rift built (track rr, the PR of branch `rr-raiders`; `encounters.js` `raiders`, `play.js` `raidPorts`; "The raiders in the Rift as built" below).
Part 9, item 1's drawing, with the dark rings about the Riftborn's marks, built (2026-12-29, track rm, the PR of branch `rm-waste`;
`mapworld.js` `WASTE`, `tests/rifthelm_wasteworld_browser_t.js`; "Part 9, item 1's drawing as built" below). **Nothing is open in
Part 9.** Nothing else built but what is listed below this paragraph. Numbers marked *start* are starting values, to be tuned in play. The questions under
"For the owner to decide" come before Part 2 is built; Parts 1, 6, 7 and 8 do not wait on them.
- **Part 7, items 1 to 3 and 6: built** (track U, branch `tu-ultra-setting`; `ultra.js`, `render.js`, `settings.js`): the Ultra
  quality with the offer to go back to High, the seven effects over the frame each with its switch, the nebula band and the
  denser starfield, the words in nine languages. Still to do in Part 7: of item 7 the kept reference
  pictures, the bench at Ultra and the check on the Thinkpad. What was chosen where this plan is silent is under Part 7.
- **Part 7, item 4: built** (track U, branch `tu-particles`; `particles.js`, `meshes.js` `engines`): engine exhaust, sparks,
  dust near stations and ice (or grit) in rings, at Ultra, with a switch of their own. "Item 4 as built" under Part 7.
- **Part 8, items 1, 2, 4, 6 and 7: built** (track U, branch `tu-city-lights`; `lights.js`, `meshes.js` `planetSettle`,
  `render.js`): the lights gathered into towns of many sizes where a world is good to live on, coloured by its materials
  (copper cyan, lithium bright red, sodium yellow-white, coal or none amber), a locked world's in its habitable band, the
  far-off glow in the same colours. At every quality. Item 3 (dimmed under cloud) is built with the clouds, below. "Part 8 as built"
  under Part 8.
- **Part 5, item 5: built** (track U, branch `tu-ring-shadows`; `render.js` `F_RSH`, `meshes.js`): at Ultra a ringed world's
  shadow on its rings and the rings' on the world, each band of the rings shading as much as it is thick. "Item 5 as built"
  under Part 5.
- **Part 6, items 1 to 5 and 7, and item 6's shadows from orbit; Part 8, item 3: built** (track U, branch `tu-clouds`;
  `clouds.js`, `render.js` `F_CLOUD`): at Ultra, clouds by the air's pressure and composition on every world with air but
  the gas giants, in bands by the world's spin, one great storm on a locked world, drifting and re-forming by the game's
  day, their shadow on the ground, and a city's lamps faded to a glow under them. **Not built:** item 6's sky on the
  ground (a later stage, with Part 5 item 6). "Part 6 as built" under Part 6.

**Part 2 (the maps):** the tool is built (the PR of branch `tt-worldmaps`: `tools/worldmaps.py`, `tests/worldmaps_t.py`,
the manifest's format and the first hundred maps as contact sheets: [rifthelm-worldmaps.md](rifthelm-worldmaps.md)).
**The owner's answers of 2026-12-28** (track rm): the faint grid of straight valleys in the land is mended first, then all
3,072 maps are made and put into the game, inside its own files, without another look first. **The grid is mended** (the PR of
branch `rm-grid`; version 2 of the making, a new first hundred for the record, "The grid" in that document). **The full sets are
made, in a package of their own that the game brings along** (the PR of branch `rm-maps`; "Part 3 as built" below), **Each world's
map and its drawing are built** (Part 4; Part 5, items 1 to 4: the PR of branch `rm-draw`; `mapworld.js`, `render.js` `F_MAP`;
"Parts 4 and 5 as built" below). **The Wasteland's look is built** (Part 9, item 1: the PR of branch `rm-waste`). **After those** (the owner, 2026-12-28: "build the rest of
the Ultra graphics plan"): what "Item 5 as built" left, terrain tiles and the ring's asteroids in the shadows, **is built** (the PR of branch
`rm-ring-ground`; "The rest of item 5 as built"). **Part 5, item 6 and Part 6, item 6** (the ground made on landing, and its sky, from the
same map and facts) **wait on the owner:** they can be seen only once ships may land on worlds with air (under item 6). Slow or old computers keep today's worlds.

## What the game has already

- **Every world is made from the galaxy's seed** (`galaxy.js`): nothing is stored. A world has its type (`EarthLike`,
  `Forest`, `Terra`, `Ocean`, `Tundra`, `Desert`, `Barren`, `Exotic`, `Gas`), surface temperature (`Ts`, `Teq`), air (`atmo`,
  `bars`), gravity, whether it is tidally locked (`locked`), in the habitable zone (`inHZ`), has liquid water (`water`),
  its likeness to Earth (`esi`), and life (`alive`: a living world; `life`: traces of life). It has **no sea level and no
  air composition**.
- **The Rift's worlds** (`galaxy.js` `riftWorlds`): "nothing lives there": `alive` and `life` are cleared, and a world
  that would be Earth-like, Forest or Terran becomes an Ocean world.
- **How a world is drawn** (`meshes.js`, `render.js`): a sphere of coloured points from a two-colour palette by type and a
  noise of its own, with an air glow at its limb (`uAtmo`) and city lights at night on settled worlds (`uCity`,
  `lights.js`). No clouds, no map, no sea level. The ground when landed is made separately (`terrain.js`, `surface.js`).
- **Graphics settings** (`settings.js`): quality `high` or `low`, resolution, antialiasing, glow, automatic resolution,
  low-power mode.
- **The clock** (`travel.js` `CLOCK`, 0.9.155): a minute of play is an hour of the game's day; it runs flying and docked.
- **How many worlds** (measured on 60,000 sampled systems, 2026-12-26): about 55,000 Earth-like worlds, 230,000 living
  worlds of all types and 347,000 with traces of life in the normal galaxy; none of these in the Rift; worlds with liquid
  water and an ESI of 0.8 or more: about 437,000 in the normal galaxy and 215,000 in the Rift.

## Part 1. What a world needs to know about itself

New facts about a world, each made from a hash of the world's own id (so no existing world's type, orbit or numbers
change, and the same world is always the same).

1. **Sea level** (`sea`, 0 to 1: the share of the surface under water): from the type, the water, the temperature and the
   air. Ocean worlds high (0.85 to 1), Earth-like and Terran in the middle (0.45 to 0.8), Forest lower, a habitable world
   with water but no life anywhere from 0.1 to 0.9.
2. **Air composition** (`air`): one of a small list (nitrogen-oxygen, nitrogen, carbon dioxide, methane, sulphur,
   water vapour, thin), from the type, temperature, mass and life. A living world breathes nitrogen-oxygen.
3. **Vegetation** (`flora`: `green`, `alien` or none). Worlds it applies to: living worlds, worlds with traces of life
   (sparse), and in the Rift the habitable worlds (water and an ESI of 0.7 or more, *start*). Odds (*start*): in the normal
   galaxy 85% green and 15% alien; in the Rift 90% alien and 10% green. Alien vegetation has a colour of its own from the
   star's light (a short list: violet, crimson, rust, teal, near-black under a dim red star).
4. **Sand** (`sand`: `tan` or `black`): black, volcanic sand on worlds that are young, heavy or volcanic (30% of worlds
   with deserts, *start*), tan otherwise.
5. **Ice**: where its ice line lies, from the temperature (the poles of a world with seasons; the night side of a locked
   one).
6. **In the Rift, a world with vegetation is a living world** (the owner, 2026-12-26; it replaces "nothing lives there"
   for these worlds): it counts as one for exploration pay, markets and the population formula. Which of the Rift's
   habitable worlds have vegetation: 70% of them (the owner, 2026-12-26: about 195,000 worlds of the Rift's 279,000 with
   water and an ESI of 0.7 or more), chosen by the world's id; the other 30% are Wasteland worlds (Part 9). The normal
   galaxy's living worlds are as they are.
   **Colonies on them draw the Riftborn:** "colonies on them are more prone to attempted raids by Riftborne due to their
   high value" (the owner): a colony on a living world in the Rift is raided by the Riftborn twice as often (*start*)
   as another colony there (`raids.js`).
7. Tests: every new fact is the same when asked twice, no existing field of any world changes (a sample of 5,000 systems
   compared before and after), the odds come out as set; in the Rift only worlds with vegetation are living, the share as set; the raids on a colony
   there come as much oftener as set.

### Part 1 as built (items 1 to 5 and 7)

- **A world's own id** (`galaxy.js` `worldId`): its star's id (a companion star's worlds have the companion's), its place
  among the star's worlds, and for a moon its place among the moons. Each fact has a draw of its own from it, made after
  everything else about the system.
- **Sea:** only a world with liquid water has one (every other world 0). Ocean 0.85 to 1, Earth-like and Terran 0.45 to
  0.8, Forest 0.3 to 0.6, any other 0.1 to 0.9; a hot world (310 K and up) or one with thin air (under 0.5 bar) stands
  lower in its range.
- **Air:** the seven of item 2, and two this plan did not name: `hydrogen` for a gas giant, and none (`null`) for a world
  without air. `thin` is air under 0.15 bar. A living world breathes nitrogen-oxygen; sulphur is found only on
  scorching or crushing worlds, methane mostly on frozen ones; a light world leans to carbon dioxide, a heavy one to
  nitrogen.
- **Vegetation:** `flora` is `green`, `alien` or `null`; `floraCol` its colour (`green`, or the alien's: `violet`,
  `crimson`, `rust`, `teal`, `black`), by the star's temperature (under 3,300 K near-black or rust; to 5,200 K crimson,
  rust or violet; to 6,000 K violet, teal or crimson; hotter teal or violet); `floraThin` on worlds with traces of life.
  Moons have none. In the Rift the 70% of item 6 are chosen here already (`riftGrown`, by the world's id), so the
  worlds that become living worlds with item 6 are the ones that have vegetation now.
- **Sand:** every world with ground has one. Black on about 30% of worlds (moons a little under): a base chance of 17%,
  20% more round a star younger than 2 billion years, 15% more on a heavy world (over 1.3 g), 25% more on a volcanic
  one (hotter than 500 K, or locked within 0.1 AU of its star).
- **Ice** (`ice`, degrees; none without air or on a gas giant): on a world that turns, the latitude where ice begins (90
  none, 0 ice all over; 230 K and under all ice, 300 K and over none: a world as warm as Earth about 75); on a locked
  world, the angle from the point under the star (180 none, 90 the whole night side, 0 all over; 200 K to 330 K). A
  moon counts as a world that turns.
- **The test of item 7** compares 5,000 sampled systems with a digest of every field their worlds had in main before
  this, in the normal galaxy and in the Rift. Not in it yet: the Rift's living worlds and the raids (item 6).

## Part 2. The mapsets

1. **Four sets, 3,072 maps** (the owner's numbers): `earthlike` 1,024; `living` 512 (Forest, Terran and Ocean living
   worlds); `traces` 512; `habitable` 1,024 (liquid water, close to Earth's conditions, no life).
2. **What a map is:** a height map of the whole world (longitude by latitude), land and sea bed together, with no sea
   level, no colour and no clouds in it. Colour, sea, ice, vegetation, sand and clouds are put on by the game (Parts 4
   and 5), so one map serves many worlds.
3. **Tags with each map** (a manifest, `maps.json`): how rough, how much of it is high ground, continents or islands,
   whether it is made for a tidally locked world (one hemisphere's basin or highland at the sub-stellar point), how
   volcanic, how many craters. A share of each set is made for locked worlds (a quarter, *start*: red dwarfs' habitable
   worlds are locked).
4. **Made by a tool in the repository** (`tools/worldmaps.py`): from a seed per map, with plate-like continents,
   mountain chains, erosion and coasts. Nothing is drawn by hand or taken from outside, so there is no licence to check,
   and any map can be made again from its seed. The tool also writes the manifest and a contact sheet of small pictures
   for review.
5. **Size and format** (measured 2026-12-26 on eight test worlds with fine detail, as 8-bit WebP at quality 85): at
   1024 by 512 about 19 KB a map, 58 MB for all 3,072; at 2048 by 1024 about 43 KB, 135 MB; at 4096 by 2048 about 95 KB,
   298 MB. Exact PNG is about seven times these. **Chosen: 1024 by 512** (the owner, 2026-12-26, from pictures of the same
   places at the three sizes): about 58 MB for all the maps. A height in 8 bits has 256 steps, which show as terraces in the shading from close orbit:
   the game smooths the map as it reads it (as the test pictures do), or the tool stores finer steps if that proves too
   soft.
6. Tests: the tool makes the same file from the same seed; every map's edges join east to west and close at the poles;
   the counts and tags are as the manifest says.

**Status of Part 2:** the tool, its test and the manifest are built (items 2 to 6, [rifthelm-worldmaps.md](rifthelm-worldmaps.md)).
Item 1's full sets are made, and are in the repository (`apps/rudolf-rifthelm-maps`, Part 3 as built); the first hundred (25
of each set) are under `docs/worldmaps-first-hundred/` as pictures. Measured with the tool as built: a map comes to about 18 KB,
all 3,072 to 56.5 MB (the plan estimated 58), and the full sets took a little under three hours to make on two processors, beside
other work (about 4.2 seconds a map on one alone, version 2). The stored heights come back in about 218 steps, not 256 (a
WebP's grey runs from 16 to 235): see "Found in the making" there.

## Part 3. Getting the maps to the player

1. **Inside the game's own files** (the owner, 2026-12-26): every player has all the maps with the game, with nothing to
   fetch while playing and nothing missing offline. The game's download grows by the whole set (about 58 MB at the size
   chosen), and so does every update that changes the maps; the maps are kept in files of their own so that an
   update to the game's code does not send them again where the Library's updates allow it. *(They do not: hence a package of
   their own, the owner, 2026-12-28; below.)*
2. **Without Ultra** (the Low and High settings): the maps are not read and a world is drawn as it is today, from the
   same facts.
3. The maps are built by the tool in the Library's release workflow with the game; no session handles a key. *(Built
   otherwise: see below.)*

### Part 3 as built

The PR of branch `rm-maps`, 2026-12-28 (track rm; `apps/rudolf-rifthelm-maps`, `worldmaps.js`, `tools/worldmaps.py` `ship` and
`check`; `tests/rifthelm_worldmaps_t.js`, `tests/rifthelm_worldmaps_browser_t.js`, `tests/worldmaps_t.py`).

- **A package of their own, which Rifthelm brings along** (the owner, 2026-12-28, shown that the Library fetches a package
  whole, so that inside the game's own the maps would come again with every update: "Do the first now, and then write the second
  one (Rudolf fetching only what changed) as a later part of 1.6.5's plan"). `rudolf-rifthelm-maps`, an add-on: the game's PKGINFO
  says `with = rudolf-rifthelm-maps`, the maps' says `for = rudolf-rifthelm`, and from Rudolf OS 1.6.5 on (its plan's Part 20) they
  are installed together. On an older Rudolf OS the maps are a row of their own in the App Store, got by hand.
- **Sizes** (made by `tools/publish.sh`): the game 4.0 MB to download, as before (3,985,480 bytes, now 4,001,864); the maps
  56.5 MB (56,545,352), once, and again only when a map changes. A map is 18.4 KB on average, the largest 28 KB.
- **Kept in the repository**, a file each, not built in the release workflow (item 3): that takes hours at every publish, when the
  Library is published many times a day, and another version of the WebP writer would give other bytes, so everyone's
  package would change for nothing. What is tested is what is shipped.
- **Only the one needed is read.** `worldmaps.js` reads a map when it is asked for it by name (about 18 KB, some 15 to 50 ms
  here, the picture unpacked beside the game and not in its way), keeps the last six, and reads the list the choice is made
  from (`list.json`, the tags alone) the first time it is needed. At the start of the game nothing is read. It looks in the maps'
  package, then in `maps/` beside the page. Where there is none, or a map cannot be read, it gives nothing, and the world stays
  as it is drawn today.
- **Said where Ultra is chosen, when there are none:** a line under Ultra's effects in Settings, in the nine languages, naming the
  package. It waited behind one switch (`worldmaps.js` `USED`) until worlds were drawn from the maps; Part 5's
  pull request turned it on, and took "in an update still to come" out of the package's description (its version 1.0.1).

## Part 4. Which map a world gets

1. **Narrow, then pick.** The world's set comes from what it is (Part 2, item 1). Within the set, the tags narrow the
   pool: locked or not, its sea level against the map's share of low ground, its gravity and age against roughness and
   craters, volcanic or not. The world's id picks one of what is left, and a turn and a mirroring of it.
2. The same world always gets the same map, on every device and for a wing's host and guests alike.
3. With about 55,000 Earth-like worlds on 1,024 maps, a map is used about 53 times; the turn, the mirroring, the sea
   level and the colours of Part 5 make each use look its own. A test measures how alike two worlds on one map are.

## Part 5. Drawing a mapped world (Ultra)

1. **Land and sea:** the sea at the world's own level on the height map, shallows lighter, an ocean's glint towards the
   star.
2. **Colour by climate:** from height, latitude, the temperature and the air: ice, tundra, vegetation, desert, rock.
   Vegetation in the world's own colour (green, or its alien colour), thick or sparse by its life; deserts in tan or
   black sand.
3. **A locked world:** its day side and night side for good, ice on the night side, the living band at the edge between.
4. **Light:** a true day and night line, the air's glow at the limb and its colour by composition, city lights at night
   (Part 8).
5. **Rings and shadows:** a ringed world's shadow on its rings and the rings' shadow on the world, worked out exactly (a
   sphere and a flat ring).
   **Item 5 as built, where the plan was silent:** at Ultra only (Part 5 is Ultra's drawing; Low and High are unchanged),
   on a world drawn as a model and on its rings (a far-off world drawn as one dot has no shadows). The world's shadow on the
   rings is soft over 1.5% of its radius at the edge, as the star is not a point. A dense band keeps 0.72 of the light from
   the world under it, a moderate one 0.52, a sparse one 0.32, a gap none. The rings in the world's shadow keep a little of
   their own scattered light. (The terrain tiles and the ring's asteroids: below.)
   **The rest of item 5 as built** (2026-12-29, track rm, the PR of branch `rm-ring-ground`; `render.js` `uRshO`, `meshes.js`
   `nearRings`, `play.js` `ringShade`; `tests/rifthelm_ringground_browser_t.js`; without and with it, in software:
   [worldmaps-first-hundred/ring-shadows-near.jpg](worldmaps-first-hundred/ring-shadows-near.jpg)). Where the plan was silent:
   - **The ground** of an airless ringed world (about one ringed world in four) takes the shadow for every pixel, with the same sums and the same darkness as
     the world from afar, so nothing changes as the tiles take the sphere's place. The light through a gap is a bright strip.
   - **What is small beside a world** takes one shade for the whole of it, by where its middle is: the asteroids of the rings, and with them
     ships, containers, stations, ports, ruins and wrecks, which would else be the only bright things in the dark. It goes into
     their light's own colour, so they are drawn in batches as before.
   - **In the world's shadow** an asteroid keeps 6% of the star's light and all of the faint starlight: nearly black. The ship's own
     lights and night vision show it, and a ring's floating ice or grit is dimmed alike.
   - **The rings do not shade their own asteroids:** their shadow comes on over a sheet's thickness below them.
   - **At night near the ground nothing changes:** the world's own shadow is counted out at the rings only (from 1.1 to 1.3 radii). Past
     2.4 radii both end softly, by 3.2.
6. **Landing:** the ground made on landing (`terrain.js`) takes its height, sea, sand and vegetation colour from the same
   map and facts, so what was seen from orbit is what is landed on. A stage of its own, after the view from orbit.
   **Waits on the owner (2026-12-29):** every world with a map has air, and no ship can land or fly low over a world with air
   yet, so nobody would see it. It belongs to the third stage (A3) of [plan-rifthelm-atmospheres.md](plan-rifthelm-atmospheres.md), of which
   nothing is built until the owner says so; question 7 there (the maps read at every quality when landing) must be answered first,
   since the ground has to be the same for everyone. The same holds for Part 6, item 6's sky.

### Parts 4 and 5 as built (Part 5, items 1 to 4)

The PR of branch `rm-draw`, 2026-12-28 (track rm; `mapworld.js`, `render.js` `F_MAP` and `setMap`, `play.js` `WMAPS`;
`tests/rifthelm_mapworld_t.js`, `tests/rifthelm_mapworld_browser_t.js`; six worlds as drawn:
[worldmaps-first-hundred/drawn.jpg](worldmaps-first-hundred/drawn.jpg)). Where the plan was silent:

- **Which worlds:** planets with liquid water: a living world, one with traces of life (whatever its type: a hot one is called
  Desert, a cold one Tundra), and a lifeless one with an ESI of 0.7 or more, the line the Rift's habitable worlds go by. Every water
  world of the normal galaxy has at least traces of life, so in practice **the `habitable` set is the Wastelands'**, drawn in
  colours of their own since (Part 9, item 1's drawing as built). Moons and dry worlds have no maps (as decided).
- **Which map:** those made for a locked world, or not, and of these the quarter that suits the world best (the sea most, then
  roughness, craters, volcanoes); the world's id picks one, a turn, and a mirroring each way. The maps are on average half as far
  from the world's own share of sea as at random. A locked world's map is not turned (its middle faces the star), only mirrored, so
  two of those on one map are told apart by that and by sea, ice and colours.
- **The sea's height** is found from the map itself, so that exactly the world's own share of it is under water.
- **Climate, simply:** ice from the world's own ice line, sooner on high ground; rain at the equator and in the middle latitudes with
  a dry belt about 26 degrees, more by the sea; on a locked world none under the star and more towards the night side. The colours
  are worked out for every pixel, so a coast stays sharp from close by; finer hills and ragged coasts are added by a noise where the
  map holds no more.
- **When a map is read:** once the world is 24 pixels in radius (it is a dot under 48 across). Its heights are smoothed and its
  slopes worked out in some forty pieces with the game going on between them (50 to 90 ms of work here, no piece over about 20). Until then the world is drawn as at High; its dot has the colour its
  surface will have. At most six are on the graphics card, 5.6 MB each.
- **Nothing is added to the start:** the shader for mapped worlds is made when the first map comes, so Low, High and Flashpoint start
  as before.
- **The air's glow by composition** (item 4) is on every world with air but the gas giants, at Ultra, as "Other worlds" below asks.
- **Towns and clouds** follow the map (Part 8, item 2; Part 6): lamps on its coasts and lowlands, cloud over its high ground. An ocean
  world's towns stand on its islands and ice, so one with neither shows hardly any.
- **Not tried on a real graphics card:** all pictures were made in software. How fast it is there belongs to Ultra's check on the
  Thinkpad (Part 7, item 7).

## Part 6. Clouds and slow weather

1. **How much cloud** from the air's pressure: none under 0.05 bar, wisps to 0.3, an Earth-like cover (40 to 60%) about
   1 bar, heavy cover over 3, a whole veil over 10 (*start*). Warm, wet worlds have more; a dry one fewer.
2. **What they look like** from the composition: white water clouds; pale yellow sulphur veils; orange methane haze;
   thin white carbon-dioxide ice clouds high up; dust on a dry world with wind.
3. **Their pattern** from the world itself: bands by latitude with the world's spin (a fast spinner has more bands),
   swirls along the bands' edges, cloud heaped against high ground, and on a locked world one great storm under the
   star.
4. **Slow, by the game's clock:** the clouds are a function of the world's id and the game's day, nothing stored. Bands
   drift round the world once in about 12 game days (*start*); a storm forms and fades over 2 to 4 game days. In an hour of
   play (two and a half game days) a pilot in orbit sees the pattern has changed; in a minute, nothing. Coming back a
   week of game time later, the weather is different.
5. The same for everyone: a wing's guests see the host's clock, so the same clouds. Paused or closed, the weather waits
   with the clock (as the owner decided for the clock, open to change with online play).
6. Clouds cast soft shadows on the ground from orbit. On the ground the sky follows the same cloud field over the
   landing place (clear, broken or overcast): a later stage, with Part 5, item 6.
   **Part 6 as built, where the plan was silent:**
   - **At Ultra only**, with a ninth switch, "Clouds" (Low and High are to stay as they are; a world far enough off to be
     drawn as one dot takes its clouds' colour as far as they cover it, so it does not change colour as it is neared).
   - **How much:** straight lines by the logarithm of the pressure through 0 at 0.05 bar, 15% at 0.3, 50% at 1, 75% at 3
     and all of it at 10. A world with water between 285 and 330 K has 15% more; one without water 40% fewer, the dryness
     counting for less from 3 bars up and for nothing at 10 (thick air veils any world).
   - **What:** water clouds for nitrogen-oxygen, nitrogen and water-vapour air where there is water; dust for dry nitrogen
     air and for dry carbon-dioxide air over 1 bar; ice clouds for other carbon-dioxide air; wisps for thin air. Gas giants
     have none of these: their bands are already their own surface.
   - **Bands:** three on a world that turns once a day, up to seven on a fast one, one on a slow or locked one.
   - **Cloud heaped against high ground:** the world's model does not carry height to the drawing, only how good each
     place is to live on (Part 8); so there is more cloud over land where that is low: the mountains and the cold country
     of a living world. When the maps (Part 5) bring heights, this should use them.
   - **Slow:** the whole pattern turns once round the world in 12 game days, rigidly (winds that differ by band would wind
     the pattern up without end, as nothing is kept from day to day); the storms are sets that last 3 game days each, one
     fading out as the next fades in.
   - **Shadows:** the ground is darkened by the cloud that stands a little towards the star from it. Soft, and from orbit
     only, as the plan says.
   - **Part 8, item 3:** under cloud a city's lamps keep 15% of themselves, the rest becoming the region's soft glow.
7. Tests: the same world and day give the same clouds; cover follows pressure; an hour of game time moves a cloud by
   less than a hundredth of the way round; ten game days change the picture measurably.

## Part 7. The Ultra setting and the frame's effects

1. **Settings, Graphics, Quality: Low, High, Ultra.** Ultra is never chosen by itself: off by default. If the frame rate
   stays under 30 with automatic resolution at its lowest, the game offers to go back to High.
2. **Effects over the finished frame:** a wide range of light kept through the frame and brought down at the end, bloom,
   a lens flare on the star, light shafts when the star is near a limb, colour grading, a slight vignette, film grain.
   Each can be turned off on its own; Reduce flashing and Reduce motion turn the flare's flicker and the grain off.
3. **The sky:** a nebula band and a denser starfield, made in code from the place in the galaxy (the same sky from the
   same place).
4. **Particles:** engine exhaust and sparks, dust near stations, ice in rings.
5. **Not in this plan:** hardware ray tracing (a browser game cannot use it; reflections and shadows between ships would
   be approximations, a plan of their own), and more detailed ships and stations (new models and materials, a plan of
   their own).
6. Low-power mode and the Low and High settings are unchanged. The words in all nine languages.

   **As built (items 1 to 3 and 6), where the plan was silent:**
   - The offer comes after six seconds together under 30 frames a second while automatic resolution is at its lowest (or
     is switched off, when it has nothing lower to go to). It is a small card over the view that stops nothing: "Go back to
     High" or "Keep Ultra"; kept, it is not offered again until the game is next started.
   - Low-power mode wins over Ultra (it keeps its Low), and so does the Canvas fallback, which has no passes.
   - The wide range of light: the frame is kept in half floats; a star, engines, windows, running lights and glows are
     drawn twice as bright as at High, and the range is brought down at the end (as it is up to 0.6 of white, eased
     above). A browser that cannot draw into a half-float frame gets the other effects without it.
   - How much of the star shows, for the flare and the shafts, is read from the finished frame, so a world, a station, a
     hull or a hill hides it alike. The shafts need the star's corona (Glow effects on).
   - The galaxy is an elliptical one, with no disc: the nebula band lies along its flattened plane (across its short
     axis), is brightest towards its centre and thicker near it, and has colder colours in the Rift. It and the far stars
     depend only on where the pilot is, and change little from a star to its neighbour.
   - Film grain and the flare's flicker are off with Reduce flashing or with Reduce motion, as the plan says; the other
     effects stay.
   **Item 4 as built (particles), where the plan was silent:**
   - At Ultra only, with an eighth switch, "Particles", beside the frame's seven.
   - **Exhaust:** from where a hull's own nozzles are (found in its model), as much as its throttle is open; one's own is
     drawn in the outside view only; other ships' within 2.6 km; none in cruise, none from a cloaked ship or the Riftborn
     (whose hulls have no engines).
   - **Sparks:** once from each blast of a fire's colour (a ship lost, a missile's burst); an arrival's cool flash throws none.
     The game has no mark of its own for a gun's hit on a hull, so those throw none yet.
   - **Dust near stations:** motes within 3 km of the port, the same motes in the same places every time. **Ice in rings:**
     in an ice ring's sheet, glinting; a stone or metal ring has grit there, duller and steady.
   - Reduce motion: no dust or ice streams past (exhaust and sparks stay). Reduce flashing: sparks at half strength, and the
     ice does not glint.
   - At most 700 at once; they move by the game's clock, so a pause holds them.
7. Tests: pictures of set scenes at each setting compared with kept references; the bench (`bench.js`) run at Ultra;
   no errors at Low and High, which read no maps. Before Ultra is called finished it is checked on the Thinkpad (the
   machine the development link is on now; the owner, 2026-12-26).

## Part 8. City lights

The owner, 2026-12-26, after pictures of the night sides: the placement below, and "Planets may show yellow-white, amber,
bright red, or cyan lights depending on the planet's available materials/resources (copper would produce cyan, lithium
produces red, etc)".

1. **How many stays as it is** (`lights.js`): by the system's head count on a logarithmic scale (nothing under about
   3,000 people, everything at 3 billion), times the world's kind (a living world all of it, traces of life 0.8, another
   habitable one 0.6); a colony's own world counts as settled.
2. **Where, adjusted:** today lamps fill patches evenly. Instead they gather into towns of many sizes (a few great
   cities, many small towns), likeliest on coasts and lowlands and in mild, watered country, and absent from high
   mountains, ice and deep desert. With a map (Part 5) the towns follow its coasts; without one they follow the world's
   own land and ice as today. The same world always has the same towns.
3. **Under cloud** (Part 6) the points fade into a soft glow.
4. **Colour by the world's materials** (its `res`):
   - **cyan** where the world has copper;
   - **bright red** where it has lithium;
   - **yellow-white** where it has sodium;
   - **amber** where it has coal, and on any world with none of the others (the owner: "Coal or (when no other metals
     appropriate for electric light filament are present ...)").
   A world with several of these shows each, its towns shared among the colours (equal shares, *start*).
5. **Two new materials: lithium and sodium.** Neither is in the game today (`economy.js` `MINED`, the worlds' `res`).
   Both are added as mined goods with prices, to the worlds and rings that would hold them, each from a hash of the
   world's own id so that no world's present materials change. Lithium "will be used for crafting recipes in
   energy-based modules later on in development" (the owner); until then both are trade goods. Sodium follows from the
   owner's "yellow-white will be when sodium is present".
6. **A tidally locked world** (the owner: "Tidally-locked worlds should still have lights where they are habitable"): its
   towns stand in its habitable band, where the star never sets, so there is no night to show them. Their lights are
   drawn there all the same, at full strength in the dusk towards the night side and fading towards the full day; the
   frozen night side beyond the band stays dark.
7. The far-off glow of a settled world takes the same colours. Low-power mode keeps its glow only.
   **Part 8 as built (items 1, 2, 4, 6 and 7), where the plan was silent:**
   - **At every quality**, not only Ultra (the plan: "it needs no maps and no Ultra setting"). Low-power mode keeps its
     glow of whole regions, now in the lights' average colour.
   - **Towns:** a field of noise at four sizes over the world, and a town wherever it stands above a level that falls as
     the world fills; so there are a few great cities and many small towns, thick with lamps in the middle and thinning to
     the edge. The level was set so that a world shows about as many lamps as it did for the same head count (within a
     quarter at every thickness: `tests/rifthelm_lights_t.js` 12).
   - **Where:** a world's model now says how good each place is to live on: on a living world the coasts and lowlands
     most, less with height and towards the cold, none on the high mountains, the ice or the sea; on a desert, tundra,
     barren or exotic world the low country, none on the high ground (a desert's deep dunes); an ocean world its ice caps,
     as before. The world's model is a sphere of a few thousand points, so a coast is followed as closely as it is drawn.
   - **Colours:** a world with several light-giving materials shares its towns among them by district (a town is one
     colour; a great city can have quarters of two), equal shares.
   - **A locked world:** all of its lights from the edge of day to about 15 degrees into the night side, fading out by 25
     degrees into it and by 20 degrees into the day.
   - **A Wasteland world's half lights** (Part 9, item 8; built since, with Part 9) and the dark rings about the Riftborn's marks (Part 9, item 1)
     are not built here: they belong to Part 9's drawing.
8. Tests: the thickness for a head count is unchanged; the same world gives the same towns; no lamp on sea, ice or high
   mountain; a copper world's are cyan, a lithium world's red, a sodium world's yellow-white, a coal world's and a plain
   world's amber, a world with two shows both; a locked world has lamps in its band and none on its night ice; adding
   the two materials changes no world's other materials (5,000 systems compared).

## Part 9. Wasteland worlds (the Rift only)

The owner, 2026-12-26: the 30% of the Rift's habitable worlds without vegetation are "Wasteland Worlds - A new type of
planet specific to only the Rift that the Riftborne have supposedly occupied and ruined" (about 84,000 worlds). What
follows is for a system with at least one of them. Numbers are *start*.

1. **The world:** a type of its own (`Wasteland`), with its name, icon and scan text in every language. It is drawn from
   the `habitable` mapset in wasteland colours (the owner, 2026-12-26): "The seas of Wasteland planets will be brown or
   brownish-gray (depending on what contrasts best with the majority of the present landmass) and the land itself will
   be dried or de-saturated." The rule (the owner, 2026-12-26, from pictures of both: "The new sea rule can stay"): a
   brownish-grey sea where the land is brown or tan in tone, a brown sea where the land is grey or black (black sand,
   or mostly ice). (The first rule, whichever colour stood further from the land's average, gave brown every time.) the land keeps its map's
   shapes with its colours dried and drained; a thick haze; no vegetation.
   **The Riftborn's marks** (the owner, 2026-12-26: "To more heavily imply Riftborne presence, there will be a handful of
   small black or blackish-purple splotches on wasteland planets as well, usually in areas of high elevation. City lights
   will not develop in close proximity to them."): three to seven to a world (*start*), each small (1.5 to 2.5
   hundredths of the world's width: the owner, 2026-12-26, "1.5-2.5% is good"), black or blackish-purple with a ragged edge, placed from the world's id, most on its
   high ground and a few lower. No town and no lamp stands within three times a mark's own width of it (*start*), so the
   lights leave a dark ring about each.
2. **Ship graveyards:** "fields of debris with destroyed/mangled ships of both Humanoid and Riftborne origin, spawning
   cargo canisters of high-value/rare crafting resources that refresh over a month of in-game time". One to three fields
   in the system, each a place to fly to (on the navigation list once found), with wrecks of both makes and canisters to
   scoop. What a pilot has taken comes back over 30 game days (12 hours of play by the clock); the same field for every
   pilot, each pilot's own takings. The crafting materials are those of the crafting work to come (lithium among them,
   Part 8); until then the canisters hold the rarest trade goods.
3. **Precursor sites and structures** "in higher amounts than systems without at least one wasteland world": twice as
   many (`sites.js`).
4. **Colonies:** such a system "can still be colonized but will be considerably more prone to attacks by Riftborne":
   three times as often as another colony in the Rift (a colony on a living world in the Rift: twice, Part 1, item 6).
5. **Markets:** "guaranteed to have the widest shipyard/outfitting markets with cutting-edge human and precursor gear":
   a port in such a system, a colony's included once it has a shipyard or outfitter, stocks every hull and module the
   game has, and the Precursors' gear.
6. **Missions:** "more missions specifically designed for research and anti-riftborne combat": the boards there carry
   these kinds oftener, and new missions of both kinds are written for them.
7. **Exploration data** from such a system "will also pay 150%".
8. **People come slowly** (the owner, 2026-12-26: "Population in the system and city lights on the surface of the
   wasteland planets will grow less quickly"): a colony in such a system gains people at half the usual pace
   (`colonies.js`), and a Wasteland world shows half the lights another world would for the same head count (Part 8,
   item 1), so its night side fills in late.
9. Each item is built on what the game has when it is built (the Riftborn's raids, sites, canisters, contracts, the
   shipyard and outfitter); what is not there yet (crafting, the Precursors' gear on sale) waits for its own work, and
   this part says so in its PRs.
10. Tests: the share is 30% of the Rift's habitable worlds and none in the normal galaxy; a system with one has its
   graveyards, the same for everyone, refilled in 30 days; twice the sites; raids three times as often; the full
   shipyard and outfitter; exploration pay at 150%; the sea is brownish-grey beside brown-toned land and brown beside grey or black land; three to seven marks, the same each time, most on high ground,
   and no lamp near one; a colony's
   people and a Wasteland world's lights grow at half pace; nothing changes in a system without one.

### Part 9 as built (with Part 1, item 6)

- **Which worlds:** a habitable world of the Rift is a planet (never a moon) with liquid water and an ESI of 0.7 or
  more. The world's own draw that gives it vegetation (Part 1 as built) makes it a living world; without it, it is a
  Wasteland. Measured on 20,000 sampled systems: 71% and 29%.
- **A living world of the Rift** is `alive`, breathes nitrogen-oxygen and takes a living world's type, since the
  markets and the exploration pay go by type: Earth-like from an ESI of 0.9, otherwise a Forest, Terran or Ocean world,
  a third each, by the world's id. (It was an Ocean or Tundra world before.) Exploration pay, the first finder's
  naming, a port's economy over it, the population formula and the lights' count take it as any living world, with no
  rule of their own.
- **A Wasteland** has the type `Wasteland`, keeps its water (so it has a sea level) and has no life. Its survey data is
  worth 500 SU by type (*start*; an ocean world's is 450), before the Rift's doubling. A port over one mines
  (extraction) until item 5's markets are built. It counts as "another habitable world" for people and lights.
  `galaxy.js` `wasteland(star)` says whether a system has one.
- **Its words:** "Wasteland world" in the navigation list, with an icon of its own (a world cracked across, with two dark
  marks); the telescope's Life line reads "Laid waste"; the survey says "A wasteland: the Riftborn are said to have held
  this world and ruined it." All in the nine languages; "Riftborn" is left as a name, as everywhere in the game.
- **Not built with these:** the drawing (built since, the next section; at Low and High it keeps the plain rock colours), and
  items 2, 5 and 6 (graveyards, markets, missions; built since, below).

### Part 9, item 1's drawing as built

The PR of branch `rm-waste`, 2026-12-29 (track rm; `mapworld.js` `WASTE`, `hazeOf`, `marks`; `render.js`; `clouds.js`;
`tests/rifthelm_mapworld_t.js` 31 to 36, `tests/rifthelm_wasteworld_browser_t.js`; as drawn, in software:
[worldmaps-first-hundred/wasteland.jpg](worldmaps-first-hundred/wasteland.jpg)). Where the plan was silent (every number *start*):

- **At Ultra, with the maps**, as every mapped world. At Low and High a Wasteland keeps its plain rock colours, without marks.
- **The land:** the sand and rock of any world, 45% of the way to grey and a tenth darker; where another world would have plants, dead
  ground, a duller brown (or grey among black sand). Its ice is soiled.
- **The sea's rule:** "mostly ice" is read as more than half of the globe past the world's ice line. None of 711 sampled Wastelands is;
  black sand is about one in four.
- **The haze** is dust with a fifth of the air's own colour in it. Looking straight down it hides about a fifth of the ground at 1
  bar, up to about three tenths in the heaviest air, and most of it near the world's edge. The glow at the edge is the same dust.
- **Its clouds** are soiled by the same dust, and cover at most 45% of it. By Part 6 a Wasteland's air, often heavy (2.3 bars in the
  middle of the sample), would veil many of them whole, and neither the ruin nor the marks would be seen. The haze stands for the rest.
- **The marks:** "the world's width" is read as its width as seen, its diameter: a mark is 3 to 5 hundredths of its radius across. "High
  ground" is the highest three tenths of the land; about seven marks in ten stand there, always more than half and never all. They are
  placed when the map has been read, in the map's own frame, so they lie with its mountains.
- **The dark rings:** no lamp within three of a mark's widths of its edge; from there the lamps come back over another three
  quarters of a width.

### Part 9, items 3, 4, 7 and 8 as built (with Part 1, item 6's raids)

- **Twice the Precursor sites** (`sites.js` `SITES.wasteland`): where a system with a Wasteland world has a Precursor
  site, it has a second: as large, with its own guardians, sealed vault and cache (so twice the structures too). It
  stands on another body that can be landed on where the system has one (by a draw of its own), else elsewhere on the
  same world, and is placed after every other site, so none of those moves. A Wasteland system without a Precursor
  ruin still has none: the galaxy's ruins (one system in ten) were not moved.
- **Raids** (`raids.js` `RAID.rift`, `riftRate`): a colony's surface port is raided three times as often in a system
  with a Wasteland world, twice as often on a living world of the Rift (three times where both hold), on the same
  daily roll, so a day that was a raid day stays one. The rate is worked out in `raids.js` from the port's star and
  world, so Rifthelm and Flashpoint roll the same days without either passing it. The raiders themselves: the next
  section.
- **Exploration data at 150%** (`explore.js` `EXPLORE.wasteland`, `sites.js` `SURVEY.waste`): the system's chart (60 SU
  for 40), its worlds' and moons' survey and landing data (each knows through a new `wastes` mark from `galaxy.js`),
  and its sites' data. On top of the Rift's doubling. Not the inscriptions and relics found there, which are goods.
- **People at half pace** (`colonies.js` `COL.wastelandPace`): the gap to the colony's cap closes by 30% in two seasons
  where another colony's closes in one. The cap is unchanged.
- **Not built with these:** a Wasteland world's half lights (item 8's second half): built since, below.

### The owner's answers of 2026-12-28 (what is left of Part 9)

- **Precursor gear** "is sold at Wasteland ports only, for SU, very dear." This settles it against the Core plan's "never
  sold"; that plan's question 6 stays as it is for patrons: they sell none.
- **Finding graveyards:** a star map mark once visited; rumours sold at ports; and missions to salvage or rescue at
  existing graveyards, found with the telescope as a "distress signal". They are a track of their own (`rg-` branches),
  not built with item 2.
- **Riftborn raiders** for the colonies there, and how a Wasteland world is drawn, are other tracks' too (`rr-`, `rm-`).

### Part 9, item 2 as built (standing ship graveyards)

- **Where** (`canisters.js` `YARD`, `standing`): every system with a Wasteland world has one to three fields for good, by a
  draw from the star alone, so every pilot finds the same. The first lies over a Wasteland world, the others each over
  another world of the system while it has any. `graveyards` lists them with a war's (`standing: true`, no end, no days
  left), so whatever asks for a system's graveyards finds these too.
- **What:** four to seven wrecks to a field (*start*), about half of each make: ships of one great power's fleet, by a draw,
  and Riftborn hulls, a large one of each first. A Riftborn wreck is its own model (`meshes.js` `wreck`): the hull broken in
  two as any capital ship's is, its near-black skin gone ash grey so it can be seen, what still glows in it violet.
- **The cargo** (`yardGood`): 8 to 24 t to a wreck, up to 38 in a large one (*start*). The living's hold the materials the
  crafting is to use and the dearest goods (titanium, beryllium, lithium and electronics twice as often as gold or
  diamond); the Riftborn's hold Nullite (twice as often), Voidglass and Aetherium; plutonium in one canister in fifteen
  of either (a war's graveyard in the Rift: one in thirty). Never the Precursors' relics, which stay the ruins' and the
  Riftborn's own. A canister of the living's is worth about 160 SU on average (most of it the plutonium's), one of the
  Riftborn's about 340.
- **Coming back** (`yardGone`, `yardLeft`): nobody else picks them over. What a pilot takes is counted by the day under a
  key with that pilot's id, in the same record as every other wreck's (`P.mined`), and comes back evenly, all of it 30
  game days later. Another pilot of the same galaxy finds the wreck whole. The cargo drawn changes from one month to the
  next, so what comes back is not the same again.
- **In the game** (`play.js` `gyHere`): as a war's graveyards: each wreck a navigation target from the moment of arrival
  ("once found" in the plan was read so, as #381 was built), the pilot told in one line, salvaged within 5 km with the
  hatch open. A system whose war has just ended can have both kinds.
- **Finding them from afar** and who waits there are the materials plan's ("Finding graveyards", Part 2; the `rg-` branches,
  built the same day): they take these graveyards with a war's.

### Part 9, item 5 as built (the ports' markets)

- **Which ports** (`travel.js` `portsAt`, `colonies.js` `groundPorts`: `waste`; `hangar.js` `WASTE`): any port in a system
  with a Wasteland world that keeps a yard or outfitters of its own kind: a Precursor anchorage (93 of the Rift's 1,603
  stand in such a system) and a colony's, in space or on the ground. A mining camp, a surface outpost and a forward base
  have neither, there as elsewhere, and the Maw's anchorage is not in such a system.
- **What:** every hull there is, the living's forty at their usual price, and every module in every size and grade. And
  the Precursors' gear: their four hulls; each core module, shield, armour and relay booster in the sizes the blueprints
  come in (up to 6); the needle, its gimballed version and the lance. "Every module the game has" was read to take in the
  two alien ones (the relay booster and the dimensional phaser), which were made from ruins' blueprints only. Not for
  sale: the cloaking device (a pilot's own), contraband (its merchant's), a pilot's fleet carrier (a power's great yards).
- **The prices of the Precursors' and the alien work** (`outfit.js` `DEAR`, *start*): the dearer of five times what its
  blueprint's making costs (the broker's fee and the goods at base value) and three times its worth in the books. A
  needle is 620,280 SU, a size 3 power plant 2.4 million, a size 6 one 12.9 million, a lance 9.3 million, the phaser 2.7
  million; the hulls from 7.8 million (Opabinia) through 40 and 206 to 2,012 million (Arthropleura). What a pilot gets for
  one, in part-exchange, by selling or by recycling, has not moved, so nothing bought there can be sold on at a gain.
- **For SU:** those ports trade in SU, through the free traders, who take the pilot's own coin at their usual 8% cut. The
  yard's Buy buttons asked for a purse of SU, which nobody has; they ask now whether the pilot can pay as everything else
  there is paid (this mends an independent colony's own yard this side of the Maw too).
- **On screen:** the station screen says what the port is; the yard's heading and a line under each module say what is the
  Precursors'.

### Part 9, item 6 as built (the boards' missions)

- **Where** (`wastework.js` `posts`): no port of the Rift posted any work, since a board is a great power's and no power
  holds a port there. So "oftener" is read as: in a system with a Wasteland world the ports that keep a yard or outfitters
  have a board of their own, every day, and the Rift's other ports still have none (item 10: nothing changes there).
- **Who posts:** two bodies the game has that serve no power: Universal Cartographics (research) and the Interstellar
  Marshals (against the Riftborn). Nobody's standing moves by their work, done or failed. It is paid in the pilot's own
  coin at the free traders' rate (8% less), wherever the pilot is when it is done.
- **Research:** two surveys of worlds in uncharted systems and, seven days in ten, a survey of a Precursor ruin: the kinds
  the game had, at twice their pay, as the Rift's data is worth twice as much. New:
  - **a graveyard to record** (8 days in 10): four wrecks of one standing graveyard (item 2), within 2 km of each for 8
    seconds; 6,000 SU and 200 a parsec. The wreck's card says how, and the game counts them.
  - **samples** (one or two a day): 2 to 5 t of plutonium, 4 to 16 t of a good of the Rift's, or 20 to 50 t of lithium, brought
    to any port of the system; 1.8 to 2.4 times their worth and 500 SU.
- **Against the Riftborn**, both new:
  - **a hunt** (one or two a day): two to four Riftborn ships up to size M, waiting at the system it names; 8,000 SU each
    and 200 a parsec. Any Riftborn destroyed there counts; those left are there again on coming back.
  - **a warship** (6 days in 10): one named Riftborn warship, a copy of a large navy's or raider's hull at the Riftborn's
    three times the strength, with an escort of two; 1.5% of the hull's list price (about 71,000 to 120,000 SU) and 200 a
    parsec. Only the warship itself counts.
- **All of them** (*start*, every number): within 14 pc of the port, 20 days, among the three missions a pilot can hold; a
  new board each day, the same for every pilot but for what each has charted and done; what was paid for is not offered
  again the same day. A wing can share them.
- **Found on the way and mended:** 5 t of munitions in the hold at any port of its system finished a surface delivery
  contract, whatever it asked for.

### Part 9, item 8's lights as built

- **Half the lights** (`lights.js` `half`) is read as half the lamps lit, not half of the number the lights' thickness is
  given by: at half the thickness both the towns' reach and their fullness fall, and a world would show a fifth to a third
  of the lamps. The thickness that lights half as many is fitted to the towns' own field over many worlds.
- **For any head count:** half, within a tenth, from about a million people; with fewer the towns are so few that half of
  them cannot be told, and the world keeps the faintest lights there are rather than none.
- **Which worlds:** those of type `Wasteland` alone, a colony's own among them; the other worlds of the system are as they
  were. Its people come at half pace already (above), so its night side fills in late on both counts.

### The raiders in the Rift as built

- **Riftborn ships** (`encounters.js` `raiders`): the raiders of a colony in the Rift are Riftborn, of small to medium
  hulls, as strong as any met there, and as many as in any raid. They fire on the pilot and on the port's traffic. There
  is no bounty on them; the port's defence reward is as for any raid, and what they carried (the Rift's own goods) drifts
  where they fell. So are the two ships that may circle a port being built there, and the news says "The Riftborn" where
  haulers bound for such a colony are raided. The rest of the galaxy keeps its pirates.
- **Round the port in space** (`play.js` `raidPorts`): found while building this: a colony in the Rift has its port in
  space, always (`colonies.js`: "The Rift has no surface ports"), and raids came only to surface ports, so until now no
  colony in the Rift was ever raided, whatever its rate. A raid there is now fought round the port, by the rules of any
  other: found coming within 20 km on a day the port's roll says so, no clearance while it lasts, driven off for the
  reward, or the port looted after three minutes or when the pilot leaves. Two ships at an outpost, three at a station or
  an asteroid port, four at a great port (`RAID.space`, *start*).
- **The way to such a colony:** also found: the colonial office at an anchorage of the Rift had everything it needs to file
  an independent claim there, but its button was shut wherever no power holds the port, so no pilot could open it. It
  opens now in the Rift, at an anchorage and at the pilot's own colony, where its panel is.
- **The days:** no port's raid days moved (`rifthelm_riftraiders_t.js` 8). Flashpoint gives no battle for such a raid, as
  before: the colony has no ground port to hold. The colony's panel leaves the ground's half out.
- Colonies in space in the normal galaxy are still not raided at their port: that was not asked for.
- Tests: `tests/rifthelm_riftraiders_t.js` (9), `tests/rifthelm_riftraiders_browser_t.js` (10).

## Order of building

1. Part 1 (the facts) and Part 7, items 1 to 3 (the setting and the frame's effects): no download, and visible at once.
   Part 8 (city lights and the two materials) can be built at any time: it needs no maps and no Ultra setting.
2. Part 6 (clouds) on today's worlds: needs no maps.
3. Part 2 (the tool and a first hundred maps for review), then the full sets.
4. Parts 3, 4 and 5, items 1 to 5 (the maps in the game's files, the choice, the drawing).
5. Part 5, item 6 and Part 6, item 6 (the ground and its sky).
6. Part 9 (Wasteland worlds): the type and its look with Part 1; its graveyards, sites, raids, markets, missions and pay
   each as a PR of its own, in that order.

## Other worlds (Desert, Tundra, Barren, Exotic, moons)

The owner, 2026-12-26: no map sets for them ("keep today's look"), "but give them the same atmospheric/weather/climate
variety. This may change later on." So they keep today's surface, and get what does not need a map: clouds by the air's
pressure and composition and their slow weather (Part 6), the air's glow by composition, ice by temperature, dust on dry
windy worlds, tan or black sand (Part 1), Ultra's light (Part 7) and city lights where settled (Part 8).

## For the owner to decide

Nothing open: the map size and the Rift's shares were decided on 2026-12-26 (below).

## Decided

- 2026-12-29, the worlds at the lower settings (the owner, shown the same worlds at Low, High and Ultra: "Go with the
  recommended fixes for 1, 2, and 3"): (1) a world that has a map is drawn from it **at High as well**, from a map half as
  fine each way (512 by 256 on the graphics card, a quarter of the memory), without Ultra's clouds, effects, ring shadows
  or its sky; never at Low, in low-power mode or without a graphics card. (2) **Without its map** (at Low; while the map
  is on its way; where the maps' package is not installed) such a world has the map's own colours and as much sea as the
  world says (meshes.js `plainWorld`: mapworld.js's `look` and `ground` on the model's own noise), so a living desert with
  seas is not a tan ball at one setting and a sea world at another; where its coasts run is the map's alone. (3) **The
  clouds are thinned** over a world drawn from a map: never more than 28% of its sky (clouds.js `CLOUD.clear`; a fifth at
  1 bar; a locked world half of that, its one storm standing over the middle of its lit side), so its ground always
  shows. Before, cover reached the whole sky from 10 bar, and about four in ten of these worlds were plain white at
  Ultra. The other worlds with air keep their veils.
- 2026-12-26, city lights (Part 8): the adjusted placement goes in; amber is coal's, and the light of a world with no
  other light-giving material; yellow-white is sodium's; lithium is added as a material (bright red), for crafting
  recipes in energy-based modules later; tidally locked worlds have lights where they are habitable.
- 2026-12-26, the questions: the maps ship inside the game's own files; a Rift world with vegetation counts as a living
  world, and colonies on such worlds are raided more by the Riftborn; no map sets for the other kinds of world, which get
  the same air, weather and climate variety (this may change later); Ultra is checked on the Thinkpad, the machine the
  development link is on now.
- 2026-12-26: the maps are 1024 by 512; 70% of the Rift's habitable worlds have vegetation and are living worlds, the
  other 30% are Wasteland worlds (Part 9).
