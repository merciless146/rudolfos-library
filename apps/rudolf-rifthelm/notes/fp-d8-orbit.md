# The groundwork for pilots in orbit over a battle
Raises: Flashpoint

Stage D, Part D8, the first of three (docs/plan-flashpoint-stage-d.md). A battle's room has a second layer: up to eight pilots over the sixteen on the ground,
by the same code. The relay keeps the two apart; one pilot's game runs the orbit and reports to the battle's host, which decides what a report counts for: the
orbit's control, whose shields are down, a share of a ship's hull. The pilots hear how the battle goes and what its squads call. The HUD and the lobby show who is
up there. Nobody can fly yet: Rifthelm's own side is the next part, and until then a room takes no pilots.

Tests: `flashpoint_air_t.js` (39), `flashpoint_air_browser_t.js` (13, three pages through the Node relay). Not played by people.
