# Rifthelm's skins

The owner's art for Rifthelm's ships, stations, surface buildings and landing pads (2026-11-29), as four skins.

- `art/` holds the owner's four sheets, lossless: `civic`, `trade`, `own` and `military`. They were painted over the
  game's unfolded templates. The surface buildings use the `civic` sheet's kit in every skin.
- `templates.js` unfolds the game's own models into the flat templates the art was painted on. It writes them to
  `out/` as SVG, PNG and OBJ, with `out/uvkeys.json` holding where each model's triangles fall.
- `skins.py` builds one atlas for each skin and writes the game's `www/skins/*.js` (the atlases, as data) and
  `www/skinuv.js`. Each atlas has a 512 px square for the ship and one for each material.
  - **The ship:** each of its template's pieces is pinned to a sheet piece in `spec.json` ("charts"), upright and
    never mirrored. Its top and its sides are mirrored across the spine ("mirror"), so the two sides match.
  - **The materials** (`spec.json` "materials": boxes cut from the sheets, turned so a strip's length runs down):
    hull, truss, radiator, pod, ring, dock and pad from each sheet; the building materials from the civic sheet's kit.
    The game lays them on its models by shape (`meshes.js` `paint`).
  - **Pods** (0.9.3): a pod's art is a globe unfolded into gores. Its square holds the gores closed up: each row's
    painted pixels drawn out to the full width, and of that the band about the gores' middles, three times down.
  - **Trusses** (0.9.3): a truss's strip is one face of the beam (1 across by 3 along, from the art's first row;
    `spec.json` "rows" says how many rows the sheet drew), four times side by side.

To rebuild:

    node tools/rifthelm-skins/templates.js
    python3 tools/rifthelm-skins/skins.py

You need Node, Python 3 with numpy, scipy, Pillow and OpenCV, and `rsvg-convert`.

The tests are `tests/rifthelm_skins_t.js` and `tests/rifthelm_skins_browser_t.js`. If a model's code changes
how many triangles it makes, or in what order, its skin no longer fits: rebuild, and the first test says which.
