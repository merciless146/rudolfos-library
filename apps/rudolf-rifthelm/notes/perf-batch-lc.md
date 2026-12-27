# Each instanced copy's own light in the instance buffer; Flashpoint's halls back in 14 m pieces
Raises: Flashpoint

Frame-rate plan, Part 5's follow-up (docs/plan-rifthelm-perf.md). `render.js` now carries each instanced copy's own
light and ambient colours (`lc`/`ac`) in the instance buffer (22 floats a copy: offset, rotation, light, ambient, lc,
ac), so solid items that have them join the batches: the soldiers' parts and guns, and what else is lit where it
stands. `fp-hallview.js` puts Flashpoint's halls back to 14 m pieces: Part 5 had merged them into 42 m pieces, which
raised team deathmatch's points from 123k to 215k a frame.

Tests here: `rifthelm_batch_browser_t.js` 10/10 (port 8947; its new check draws four boxes, three with their own
light, in one batch, compares the picture pixel for pixel, checks each own-light box differs from the frame-coloured
one, that an item with `lc` alone uses the frame's ambient colour, and that a different `ac` with the same `lc`
changes the picture, and the halls' 14 m pieces are checked), bench 8/8, perf 8/8, the place browser tests (team
deathmatch 10/10, Galleries 9/9, Habitat 10/10, Night Market 8/8, Bulwark 11/11, gates and walls 8/8), and the node
tests whose halls' piece counts changed: bulwark 35/35, galleries 28/28, habitat 31/31, nightmarket 24/24, tdm 38/38,
walls 21/21. The hall piece-count checks in those tests expect over 20 pieces a place again.
