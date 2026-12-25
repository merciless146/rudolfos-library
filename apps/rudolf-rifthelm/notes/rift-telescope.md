# The telescope: find and observe a system's worlds from where you arrive

The owner, 2026-12-25: "A telescope used from the player's ship thru a toggle keybind which can only be activated while in cruise at
the lowest speed setting. The telescope's magnification can be used to zoom in or out on planets, which give a doppler sound depending
on how far/close the player's mouse is to their current location in the sky, then become pulsing glints that the player can click once
they have both focused the mouse on it and zoomed close enough to fit the telescope's circular inner reticle fully or at least mostly
within the planet's circumference. The planets show a clearer picture when discovered and their full information readout becomes
available to the player on the right-hand side next to the focused view on the planet."

- **Its key** is `[` (Settings, Controls, Navigation: "Telescope (in cruise, at the lowest speed)"). It comes up only in cruise with
  the throttle at nothing, and says why otherwise. Under it the drive holds the ship still; throttling up, leaving cruise, a jump or
  a cruisebreaker stows it. Arriving in a system (in cruise, since the travel change) the ship says how many worlds are not yet observed.
- **Looking:** it starts looking where the ship does. The reticle follows the pointer. The wheel (or the throttle keys) magnifies
  about the pointer, up to 60,000 times, so what is under the reticle stays under it; the pointer at an edge (or the steering keys) pans.
- **The ping:** the unobserved world nearest the reticle pings: low and about once a second from across the sky, higher and quicker
  as the reticle nears it, measured against what the telescope shows (the more it magnifies, the finer the pointing has to be).
- **Observing:** an unobserved world's picture is blurred. An arc round the inner circle shows how much of the circle lies on the
  world's disc; at four fifths the world is a pulsing glint, the circle turns amber, and a click observes it. Its picture is sharp
  from then on and its readout stands at the right: type, distance, radius, mass, gravity, temperature, atmosphere, orbit, year,
  day, Earth similarity, water, life, rings, moons, resources, what its data is worth.
- **What it records:** the world is found (the orrery and the navigator show it) and surveyed, as a survey from close by does, with
  its data to sell and the first discovery's credit. A world with ruins is observed and its ruins told, but its survey, with the
  cache and the sentinels, still waits for a visit.
- Moons count as worlds. In nine languages (the readout's numbers' units are in English).
- Not by touch or gamepad yet.

Tests: `rifthelm_scope_t.js` (16: its rules) and `rifthelm_scope_browser_t.js` (14: in the game), new.
