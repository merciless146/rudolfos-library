# The world maps, a package of their own that comes with the game

The first half of mapped worlds (docs/plan-rifthelm-ultra-worlds.md, Part 3). Nothing looks different yet: the next step draws the worlds
from these maps, at the Ultra quality.

- "Rifthelm: world maps" is a new package in the Library: 3,072 maps of whole worlds, continents, islands, ranges and sea beds, each made
  for this game. 1,024 are for Earth-like worlds, 512 for other living worlds, 512 for worlds with traces of life, 1,024 for worlds with
  water and no life; a quarter of each are made for tidally locked worlds.
- It is 57 MB and comes once. The game itself stays at 4 MB, and its updates do not send the maps again.
- From Rudolf OS 1.6.5 on it is installed with Rifthelm. On an older one it is in the App Store, under Rudolf OS Library; the game plays
  without it as before.
- The game reads only the map it needs, and none at the start.

Tests: `rifthelm_worldmaps_t.js` (18), `rifthelm_worldmaps_browser_t.js` (10), `worldmaps_t.py` (42), `release_t.js` (23).
