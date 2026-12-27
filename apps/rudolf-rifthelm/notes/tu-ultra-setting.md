# An Ultra graphics quality: bloom, a lens flare, light shafts, a nebula and a denser starfield

The owner, 2026-12-26: "Would it be possible to replicate these visuals as 'ultra' graphics settings for Rifthelm?"
(docs/plan-rifthelm-ultra-worlds.md, Part 7, items 1 to 3 and 6.)

- Settings, Graphics, Quality now reads Low, High, Ultra. The game never chooses Ultra for you: a new pilot starts on High as before.
- At Ultra the finished picture gets a wide range of light (a star, engines, windows and running lights are brighter than white and
  glow), bloom, a lens flare on the star, light shafts when the star stands at the edge of a world, colour grading, a slight vignette
  and film grain. Each has its own switch under Quality while Ultra is chosen.
- Reduce flashing and Reduce motion turn the flare's flicker and the film grain off.
- The sky at Ultra has a nebula band along the galaxy's plane, brightest towards its centre, and many more faint far stars. The
  same place always has the same sky; the Rift's nebula has colours of its own.
- If the frame rate stays under 30 for six seconds with automatic resolution already at its lowest, a small card offers to go back
  to High. "Keep Ultra" keeps it, and the card does not come back until the game is next started.
- Low and High look as they did, and low-power mode still draws its own Low whatever Quality says. Ultra needs WebGL: on the
  Canvas fallback it changes nothing.

Tests: `rifthelm_ultra_t.js` (20) and `rifthelm_ultra_browser_t.js` (17); `rifthelm_settings_t.js` (30, two of them brought up to date:
"ultra" is now a quality a save may hold).
