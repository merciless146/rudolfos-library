# Rifthelm's world maps: the tool and the manifest

The tool of [plan-rifthelm-ultra-worlds.md](plan-rifthelm-ultra-worlds.md), Part 2: `tools/worldmaps.py` makes a
height map of a whole world from a seed. **All 3,072 maps are in the Library**, a package of their
own that comes with the game (`apps/rudolf-rifthelm-maps`, below, "The maps' package"); the game draws worlds from them at Ultra (`www/mapworld.js`; six of them: [worldmaps-first-hundred/drawn.jpg](worldmaps-first-hundred/drawn.jpg); the Rift's Wastelands: [worldmaps-first-hundred/wasteland.jpg](worldmaps-first-hundred/wasteland.jpg)). Here are the tool, its test (`tests/worldmaps_t.py`), this description of the
manifest, the full sets' manifest ([rifthelm-worldmaps.json](rifthelm-worldmaps.json)), and the first hundred maps as contact
sheets.

## The first hundred

Made again on 2026-12-28 with version 2 of the making (below, "The grid"): other maps than the first hundred of
version 1, as every seed comes from the version too. The full sets are made without another look first (the owner,
2026-12-28).

The first 25 maps of each of the four sets (so that every set is seen; maps 3, 7, 11, 15, 19 and 23 of each are the
ones made for tidally locked worlds).

- [worldmaps-first-hundred/sheet.jpg](worldmaps-first-hundred/sheet.jpg): **a guess at the look**, for judging the
  shapes: a sea put at each map's natural shore, the land tinted by height and lit from the north-west. The colours are
  the sheet's only. In the game a world brings its own sea level, colours, ice and clouds (the plan's Parts 4 to 6).
- [worldmaps-first-hundred/grey.jpg](worldmaps-first-hundred/grey.jpg): **the heights as they are stored**, black the
  lowest and white the highest.
- [worldmaps-first-hundred/grid.jpg](worldmaps-first-hundred/grid.jpg): land of three maps close up, before the grid was
  mended and after.
- [worldmaps-first-hundred/maps.json](worldmaps-first-hundred/maps.json): their manifest, as the tool wrote it.

Under each small picture: the map's name, continents or islands, whether it is made for a locked world, and its tags.

To make them again, or to look at more:

    python3 tools/worldmaps.py build /tmp/maps --per-set 25 --jobs 2
    python3 tools/worldmaps.py sheet /tmp/maps sheet.jpg
    python3 tools/worldmaps.py sheet /tmp/maps grey.jpg --grey
    python3 tools/worldmaps.py one earthlike 17 /tmp/one.webp       # a single map, its entry printed
    python3 tools/worldmaps.py build /tmp/all --jobs 4              # all 3,072
    python3 tests/worldmaps_t.py                                    # the test, about two minutes

It needs Python with numpy and OpenCV (`pip install numpy opencv-python-headless`).

## What a map is

- A picture of 1024 by 512, 8-bit WebP at quality 85, one height a pixel: 0 the map's lowest point, 255 its highest.
  Land and sea bed together; no sea level, no colour, no cloud.
- Longitude runs left to right (the middle column is longitude 0), latitude top to bottom (north at the top), evenly
  spaced both ways.
- **East joins west**: the last column continues into the first. **Closed at the poles**: the top row is one height and
  so is the bottom row, and the rows next to them draw together towards it.
- A map **made for a tidally locked world** has one great basin or one great highland about the map's middle
  (longitude 0 on the equator): the game turns that point to face the star.
- The same seed always gives the same file. The seed comes from the set's name and the map's number in it, so any map
  can be made again alone.

How it is made, in the order the tool works: plates with a drift each, some carrying continents; where two plates
close, a range (two continents), a coastal range and a trench (a continent and an ocean) or an arc of islands (two
oceans); where they part, a rift or a mid-ocean ridge; old worn ranges, plateaus and hills inside the continents;
chains of volcanoes over hot spots; craters; then rivers, every piece of land draining to the sea by the easiest way
down, over ground harder here and softer there so that they wander, and cutting its valley by the water it gathers; and a last smoothing at the shore.

## The manifest (`maps.json`)

    {
     "format": 1,
     "tool": "worldmaps.py 2",
     "width": 1024, "height": 512,
     "encoding": "webp-q85-8bit",
     "complete": true,
     "sets": {"earthlike": {"count": 1024, "of": 1024, "locked": 256}, "living": {...}, "traces": {...}, "habitable": {...}},
     "maps": [
      {"id":"earthlike-0000","set":"earthlike","file":"earthlike/0000.webp","seed":159801715434945,"form":"continents",
       "locked":null,"volcanic":0.0,"craters":0,"rough":0.371,"high":0.387,"lands":8,"largest":0.324,"shore":106,
       "levels":[37,49,61,78,99,106,113,121,131],"bytes":21088,"sha256":"..."},
      ...
     ]
    }

At the top:

| Field | Meaning |
|---|---|
| `format` | 1. Raised when a field changes its meaning. |
| `tool` | The tool and the version of its making. The version is raised when the same seed would give another map. |
| `width`, `height`, `encoding` | The same for every map. |
| `complete` | `true` when every set is whole; `false` for a part (`--per-set`), like the first hundred. |
| `sets` | For each set: `count` maps here, `of` how many the set has, `locked` how many here are made for locked worlds. The sets: `earthlike` 1,024; `living` 512 (Forest, Terran and Ocean living worlds); `traces` 512 (traces of life); `habitable` 1,024 (liquid water, close to Earth's conditions, no life). |
| `maps` | One entry a map, set by set, in order of number. |

A map's entry:

| Field | Meaning |
|---|---|
| `id`, `set`, `file` | Its name (`SET-NNNN`), its set, and its file beside the manifest. |
| `seed` | What it was made from. |
| `form` | `continents` or `islands`: how it was made (few plates and much land, or many plates and little). |
| `locked` | `null`, or `basin` or `highland`: made for a tidally locked world, with that under the star. Every fourth map of a set (numbers 3, 7, 11 ...), a quarter. |
| `volcanic` | 0 to 1: how volcanic it was made (0 none; 1 about fourteen chains of volcanoes). |
| `craters` | How many craters were put on it. |
| `rough` | 0 to 1, measured: how steep the high ground is on average. |
| `high` | 0 to 1, measured: the share of the surface that is high ground, that is, above the map's natural shore. |
| `lands`, `largest` | Measured: how many separate pieces of high ground there are (each over a 2000th of the surface), and the largest one's share of the surface. |
| `shore` | 0 to 255: the map's **natural shore**, the height at which the continents' edge lies as the map was made. A world whose sea stands there has the coasts, shelves and beaches the map was shaped for. |
| `levels` | Nine heights: the heights below which a tenth, two tenths ... nine tenths of the surface lie. With them the game can put a world's sea at any share of the surface (the plan's Part 1, `sea`) without reading the picture first, and can choose maps whose natural shore is near the world's own sea. |
| `bytes`, `sha256` | The file's size and checksum. |

## The maps' package

`apps/rudolf-rifthelm-maps/www/` holds `SET/NNNN.webp`, every map as the tool wrote it, and `list.json`. `list.json` is the
manifest's tags alone, for the game to choose from: a map is a row, its place in its set's list its number, and the row's numbers
are named by `fields` (`form` 0 continents, 1 islands; `locked` 0 no, 1 basin, 2 highland; `levels` the row's last nine).
Rifthelm's `www/worldmaps.js` reads both (`list()`, `load(id)`), at `/pkg/rudolf-rifthelm-maps/www/`.

**Its version** is its own, in its PKGINFO, raised by hand and only when something in the package changes (a map, the list, the
PKGINFO), since every raise sends all of it to every player again. It takes no note, and Rifthelm's version does not
follow it. GitHub refuses a change without a higher number (`tools/release.py byhand rudolf-rifthelm-maps`).

The full sets were made on one computer, in one go, with numpy 2.5.3 and opencv-python-headless 5.0.0. To make them again after a
change to the making (raise `VERSION`, then all of them, never a few):

    python3 tools/worldmaps.py build /tmp/all --jobs 4
    python3 tools/worldmaps.py ship /tmp/all apps/rudolf-rifthelm-maps/www docs/rifthelm-worldmaps.json
    python3 tools/worldmaps.py check apps/rudolf-rifthelm-maps/www docs/rifthelm-worldmaps.json

Each new making adds about 56 MB to the repository's history for good, and is a new download of all of it for every player.

## How the tags are to be used

The shares are of the sphere's surface, not of the picture's pixels (a row near a pole counts for little).

How the game uses the tags (the plan's Part 4, `mapworld.js` `choose`): the set from what the world is; `locked` from whether
it is locked; the world's sea level against `high` and `levels`; its gravity and age against `rough` and `craters`;
volcanic or not against `volcanic`.

## The grid (version 2)

Version 1's land had a faint grid of straight ridges and valleys, along the map's rows and columns. Three causes, the
first the greatest:

- **The relief's noise.** Each octave is read from a lattice of cubes, and every lattice stood square to the map, so its
  planes showed as lines. Now each octave's lattice is turned its own way (`turned`).
- **The rivers.** Water ran to one of eight neighbours, by distances that counted eight directions only: the slopes it
  cut faced along the rows or columns about 30% oftener than their share. Now the ways are found over sixteen neighbours, water
  leaves a pixel straight down the slope at any slant (shared between the two neighbours beside that line), and uneven ground makes
  the ways wander.
- **Cliffs one pixel wide**, up to a kilometre and more high: where three plates meet, and along coasts, where a small
  step at the shore was made a great one by the relief. Both now run smoothly.

Measured on eight maps by the test, away from the poles (0: no way oftener than another; 1: all along the rows and
columns): ridges and valleys **0.10 before, 0.02 after**; the rivers' own cuts 0.05 before, -0.02 after; cliff pixels
about 450 a map before, about 20 after. The test fails if they come back.

Seeds have 48 bits from version 2 on (32 before): with 32, two of its 3,072 maps had the same one.

## Found in the making

- **8 bits come out as about 218 steps, not 256.** A WebP of quality 85 stores a grey picture's brightness in the range
  16 to 235, so two neighbouring heights can come back as one. The plan (Part 2, item 5) already has the game smooth the
  map as it reads it; if the shading from close orbit proves too soft, the next step is the one named there, finer
  steps from the tool.
- **The same heights on another computer.** The making uses only whole-number hashing and exactly rounded arithmetic,
  with its few sines and cosines rounded, so that the heights do not depend on the computer; the test keeps the
  checksums of two maps' heights and GitHub's check makes them again. The WebP file itself can differ in its bytes from
  one version of OpenCV's WebP writer to another, which is why the sets are kept in the repository as they were made
  once, and nobody is to mix files from two computers into one manifest.
- **Near the poles** a pixel is a thin sliver from east to west. The tool evens each row there over as many pixels as
  make it as wide as it is tall, so the map is no finer one way than the other, and rivers cut nothing in the last
  degrees.
