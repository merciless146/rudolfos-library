# The Maw drawn as a black hole looks, and the Core as a place: its sky, chart packs, rich veins, crowded light and heat

The Core plan's step M6.1 (docs/plan-rifthelm-core.md, "Polish for the Core and the Maw"; track K of the owner's tracks of 2026-12-26).

- **The Maw, and every black hole, drawn right.** The dark shadow is 2.6 times as wide as the horizon itself, with a thin bright
  ring of light at its edge. Round it lies a disc of glowing gas that begins three radii out and turns as you watch, the inner
  rings fastest. The side of the disc turning towards you is bright and blue-white, the side turning away dim and red. From the
  safety's hold at three radii the shadow fills 45 degrees of the sky each way.
- **Light bends round it** on a computer with a graphics card (High quality, low-power mode off): the stars behind are drawn out
  into arcs, and the far side of the disc shows arched over the top of the shadow and under its bottom. On a computer without a
  graphics card, on Low quality or in low-power mode, the shadow, the ring and the disc are drawn without the bending, and cost
  next to nothing; the Canvas fallback draws the same three.
- **Reduce motion** (Settings, Accessibility) turns the disc an eighth as fast.
- From far off a black hole is the dark point in its glow, as before; the glow fades as the hole grows in view.
- **The Core's sky is a wall of light:** more of the nearest stars, each brighter, on a warm glow from every side that is
  strongest towards the centre. On Low quality there are fewer stars and the glow is brighter instead.
- **Crowded light:** a neighbouring star under 0.02 pc is a small disc in its own glow, not a point. In about a tenth of the
  Core's systems in any season a neighbour is passing close: it stands large in the sky and lights the far side of every world
  in its own colour, most strongly in the middle of the season.
- **Chart packs.** The cartographers of every port in the Glow (the region round the Core, where the Hearth's powers live)
  sell charts of the Core at 5,000 SU a pack: six packs a season, and the one round the end of your plotted route when that is
  in the Core. A pack charts the Core's systems within half a parsec of its point. A jump to a charted system misjumps a
  quarter as often; the star map's figure for a star shows it. Packs are kept in the save.
- **Rich veins.** About half of the Core's rings now have a mineral hotspot (a third elsewhere), and about half of its belts
  have one more hidden site, richer than a belt's others. No hotspot or site that was there before has moved.
- **Heat.** In open space in a Core system the heat gauge creeps up to a twentieth and rests there, and the ship cools a
  little slower: lasers overheat a little sooner. Nothing cooks.

**What was chosen where the plan was silent**
- The plan has nomad carriers and prospector guilds sell the packs. The game has no dock on either yet, so the Glow's ports
  sell them. When those carriers can be docked at, `core.js` `sells()` is the one place to change.
- A pack's point: one of a lattice of 343 points over the Core, 0.58 pc apart, so every Core system is within half a parsec of
  one. Each pack is named for the star nearest its point.
- The passing star's light is the starlight the renderer already puts on a world's side away from its sun, made stronger and
  given the star's colour: no new light in the shader that track U is also changing. So it is the far side that is lit,
  wherever the passing star stands in the sky. Terrain seen from close above the ground does not show it yet.
- Heat: "a twentieth of a laser's heat" is taken as 0.0066 of the gauge a second (a pulse laser makes 0.13). The ship's own
  cooling is 0.12 a second, so that alone would never show: the gauge also has a floor of a twentieth it creeps up to.
- Every black hole is drawn this way, not the Maw alone: the 283 others in the Core and the rest are the same thing, smaller.
- A hole's disc lies near its system's plane, tilted 12 to 28 degrees by its own seed.
- Not built: tidal flares (the plan marks them optional), and time running slow near the Maw (the owner's answer 3: it is not
  in M6.1's list, and it changes the calendar).

**Tests**
- `tests/rifthelm_core_t.js`, 27: the shadow's size from afar and from close in, the disc's speed and its two sides, the bent
  rays against the true bend at 5, 10 and 20 radii (within 3%), no seam where the two ways of reckoning meet, the far side of
  the disc found by a ray over the top; the Core's bounds, the packs' lattice, buying, what a pack charts, the quarter in
  `travel.js`, who sells and when, the save; the veins' shares and that nothing of before moved; the neighbours, the pass, the
  heat, the sky; nothing changed outside the Core.
- `tests/rifthelm_maw_browser_t.js`, 19, in Chromium: the Maw's picture drawn plain, with the lens (`?lens=1`) and on the Canvas
  fallback (the shadow dark, the ring bright, one side of the disc brighter, the disc turning, 45 degrees from three radii, the
  far side arched over with the lens only, the old glow from far off); a Core system's sky, discs, pass and heat, and none of
  them at home; a pack bought at a port in the Glow and the misjump chance after it.
