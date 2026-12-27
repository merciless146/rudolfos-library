# Clouds and slow weather at Ultra

The owner, 2026-12-26: "Clouds will be dependent on atmospheric pressure/composition and will be able to change dynamically, but very
very slowly, and significant or noticeable changes in cloud/weather patterns will only be apparent from orbit as the in-game clock
progresses". (docs/plan-rifthelm-ultra-worlds.md, Part 6; Part 8, item 3.)

- At the Ultra quality every world with air (but the gas giants) has clouds. How much depends on its air's pressure: none under
  0.05 bar, wisps to 0.3, about half the sky at 1 bar, heavy over 3, and the whole world veiled over 10. A warm world with water
  has more, a dry one fewer.
- What they look like depends on what the air is: white water clouds, pale yellow sulphur veils, orange methane haze, thin white
  carbon-dioxide ice clouds, or tan dust on a dry world.
- They lie in bands, more of them the faster the world spins. A tidally locked world has one great storm under its star.
- The weather is slow, and runs by the game's clock: the pattern drifts once round the world in twelve game days and its storms
  form and fade over three. Watch for a minute and nothing moves; come back after an hour of play and it has changed. The same
  world on the same day has the same clouds for every pilot of a wing.
- Clouds cast soft shadows on the ground below, and a city's lights fade to a glow under them.
- A new switch, Clouds, under Quality beside Ultra's other effects. Nothing changes at Low or High.

Tests: `rifthelm_clouds_t.js` (23) and `rifthelm_clouds_browser_t.js` (8).
