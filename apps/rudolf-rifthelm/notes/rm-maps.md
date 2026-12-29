# The 3,072 world maps come with the game

The first half of mapped worlds (docs/plan-rifthelm-ultra-worlds.md, Part 3). Nothing looks different yet: the next step draws the worlds
from these maps, at the Ultra quality.

- The game now carries 3,072 maps of whole worlds, continents, islands, ranges and sea beds, each made for this game: 1,024 for
  Earth-like worlds, 512 for other living worlds, 512 for worlds with traces of life, 1,024 for worlds with water and no life. A quarter of
  each are made for tidally locked worlds.
- They are inside the game, so nothing is fetched while you play and nothing is missing offline. The download grows from 4 MB to 60 MB.
- The game reads only the map it needs, and none at the start: it opens as fast as before.

Tests: `rifthelm_worldmaps_t.js` (15), `rifthelm_worldmaps_browser_t.js` (8), `worldmaps_t.py` (42).
