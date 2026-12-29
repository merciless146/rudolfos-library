# Flashpoint: a slow computer is no longer dropped from a battle with other people while it opens it
Raises: Flashpoint

Stage D, Part D10, item 3 (docs/plan-flashpoint-stage-d.md): the games check, `flashpoint_quick` 6, red twice on GitHub and not explained till now.

- Opening a battle stops a page for some seconds, on a slow computer for more than ten. The host then took the player for gone: a bot had their
  place, and they were shown "The connection was lost". They have 45 seconds now, until their game has played on for two.
- The same for the host: a host whose computer took that long lost everyone in the room as the battle began. The guests are told that it begins
  before the host's page makes it, and wait as long.
- A page that was stopped itself (in a wing of Rifthelm too) reads what was said meanwhile before it takes anybody for gone.
- Once somebody plays, ten seconds without a word are still ten seconds; a line that closes is told by the relay at once, as before.

Tests: `rifthelm_airpvp` asks whose game runs the orbit, where it took the first pilot's for it. `flashpoint_room_t.js` 31 (28 to 31 are new; 28 and 30 fail without this), `flashpoint_quick_browser_t.js` (6 stops the third player's page for 12 s).
