# A jump ends in cruise; scoops work only in cruise; routes by the fewest jumps or the least fuel

The owner, 2026-12-25: "Traveling to a new system leaves the player in cruise at the lowest speed setting instead of dropping them
automatically to normal space. Travel in cruise is required for fuel scoops to work. Courses to other stars can be charted but the
line of travel will become perforated after the charted jump on which the player's fuel tank will be too low to make the following
jump. The player can set the course to calculate the path which takes the least total jumps to make, or which uses the least fuel".

- **Arriving:** a jump (or a lane) ends in cruise, with the throttle at nothing: cruise's lowest speed. Throttle up to travel; the
  cruise key drops out. Where there is no cruise to be had (inside a port's or a world's lock, held by other ships' mass, engines
  dead) the ship arrives in normal space as before.
- **Hydrogen scoops gather only in cruise.** In normal space near a star the ship says so, once each approach. Cruise ends three
  radii from a star's centre, so the scoop's figure is now its fill at three radii (it was at two), nothing past six as before, and
  the star's heat begins at four radii (it was three). With a scoop and room in the tanks, cruise to a star no longer drops out at
  the star's own drop point (six radii, the edge of the scooping zone): it goes on in, to gather.
- **Routes by the fewest jumps or the least fuel:** a button on the map's card ("Route by: ...") and Settings, Controls, "Routes
  plotted by". A jump's fuel goes by the square of its length (a parabola, as before), so a least-fuel route takes hops of about two
  fifths of the range, each chosen for the least fuel for the way it makes, and uses the lanes when they burn less: about half the
  fuel for two to three times the jumps. Changing it plots the route in hand again.
- **The map's line is perforated** (dots, hollow marks) from the first leg the fuel in the tanks cannot make, and the card says
  "Fuel for N of M jumps". It follows the tanks as they empty or fill.
- In nine languages.

Tests: `rifthelm_routeby_t.js` (9) and `rifthelm_cruisearrive_browser_t.js` (10), new; `rifthelm_fuel_t.js` and
`rifthelm_fuel_browser_t.js` for scooping in cruise.
