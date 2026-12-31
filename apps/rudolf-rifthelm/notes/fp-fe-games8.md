# Rifthelm: a guest of a wing always hears who may dock on the host's carrier

Stage D, Part D10, item 3 (docs/plan-flashpoint-stage-d.md): the games check on GitHub, red on main at 06ffe6f and ee53c31.

- When a pilot joined a wing and the owner of its fleet carrier closed the deck to them within about a second (several on a slow computer), they were never told, and were still given a pad. The host compared what is so now with what the wing was last told, from before they joined, and found no change. Now the whole wing is told again at the next second after someone joined. It was `rifthelm_carrierguest` 3, red now and then since 2026-12-29.
- `rifthelm_carrierdeck` 9 read the save before it was written: a save asked for while another is under way follows up to a second later. It waits until the game has none left to write; what it checks is as it was. The game's saving is not changed.

Tests: `rifthelm_carrierguest_browser_t.js` 2a (new; fails without the mending), 14; `rifthelm_carrierdeck_browser_t.js` 18.
