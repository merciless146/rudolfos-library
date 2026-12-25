# The navigation list's icons and colours: what each target is, at a glance

The owner, 2026-12-25: "color-code navigator tabs for structures, events, celestial bodies, etc, as well as giving representative icons to
go on the left-hand side of the names/text within the tabs … Planets that have not been cartographed show as blank planet icons instead.
The icons will be in the same wireframe style as the rest of the navigator."

- **`navicons.js`** (new, pure drawing, no DOM or images): 44 icons of thin strokes, 24 px. Stations by class, the Precursors' and the
  Marshals' anchorages, each kind of surface port, your carrier, sites, hulks and wrecks, a fight by its size (one ship against one, two
  against two, three against three with fire between them; an assault over its world's curve), nine types of world, six kinds of star and
  the Maw, rings, both wakes.
- **Colours by group**, the HUD's own, so the colour-blind palettes and high contrast carry over: structures cyan, fights amber, worlds
  and stars white, sites and wrecks purple, wakes grey, yours green (your colony has a pennant on its icon too).
- **A world not found yet is a plain circle, "Planet · not charted"**, whatever it is: explore.js's record of bodies found (`hasSeen`), the
  orrery's own rule. It changes the moment it is found, with the list still up.
- The line under each name says what the icon shows ("Capital port", "Ocean world", "White dwarf"), in the nine languages.

Tests: `rifthelm_navicons_t.js` (18, against the game's own data) and `rifthelm_navicons_browser_t.js` (9), both new.
