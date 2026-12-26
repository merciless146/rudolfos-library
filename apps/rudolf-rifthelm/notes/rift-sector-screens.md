# The sector name on the port screens, and the word Sector in every language

docs/plan-rifthelm-drydock-sectors.md, Part 3 (items 1, 2 and 5).

- **Port screens** in an unclaimed system (a pilot's colony there, a lone outpost) now show the system and its worlds by the sector
  name, as the HUD and the map do: the screens' text only. What the screens keep in their attributes, and what is typed in a box,
  stay the generated names, as the game works with those.
- **The word "Sector"** is in the game's language, in a system's name ("Canis セクター 4512-0731-9980"), on the map's grid and
  on a star's card. The genus and the numbers are the same in every language.

Not done of Part 3: chat (it shows no system's name today: nothing to change), and a wing's messages were not each checked.

Tests: `rifthelm_sectors_browser_t.js` (12: two new).
