# Ember Reach's skins

The owner's art for Ember Reach's ships, stations, surface buildings and landing pads (2026-11-29), as four skins.

- `art/` holds the owner's four sheets, lossless: `civic`, `trade`, `own` and `military`. They were painted over the
  game's unfolded templates. The surface buildings use the `civic` sheet's kit in every skin.
- `templates.js` unfolds the game's own models into the flat templates the art was painted on. It writes them to
  `out/` as SVG, PNG and OBJ, with `out/uvkeys.json` holding where each model's triangles fall.
- `skins.py` cuts each piece out of a sheet and fits it onto its template piece; `spec.json` says which sheet pieces
  may stand for which model. It writes the game's `www/skins/*.js` (the atlases, as data) and `www/skinuv.js`.

To rebuild:

    node tools/emberreach-skins/templates.js
    python3 tools/emberreach-skins/skins.py

You need Node, Python 3 with numpy, scipy, Pillow and OpenCV, and `rsvg-convert`.

The tests are `tests/emberreach_skins_t.js` and `tests/emberreach_skins_browser_t.js`. If a model's code changes
how many triangles it makes, or in what order, its skin no longer fits: rebuild, and the first test says which.
