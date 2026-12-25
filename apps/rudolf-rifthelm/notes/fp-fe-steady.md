# A ship's plating no longer sparkles at its edges, and the games check's unsteady tests are cured

Stage D, Part D10, item 3 again (docs/plan-flashpoint-stage-d.md). "Check the games" was red on main now and then: "the same picture, pixel
for pixel" (`rifthelm_index_browser_t` 5, `rifthelm_fill_browser_t` 5, `rifthelm_batch_browser_t` 2) had a pixel or two different, in an
assault's frames only. It was taken for the test machine's doing; it was the game's. `render.js` worked out how much to blur a ship's
plating (`dFdx`, `dFdy`) inside an `if` that some of four neighbouring pixels take and others do not. GLSL leaves the answer undefined
there: it was whatever the memory held, so pixels at the edges of a hull's plates and of its trim could change from frame to frame with
nothing moving. The same was so of the engine art, the insignia, a hull's skin, Precursor stone and a world's city lights at the edge of
its night. All of it is worked out before any branch now.

Measured on GitHub's machines, one renderer drawing one frame twelve times over: 88 of 4,371 frames differed from themselves before, none
of 5,587 after. Never seen where the games are written, whose browser draws with another software renderer. The pictures are otherwise the
same: in an assault a few pixels a frame, by 6 shades of 255 at most; beside the station, over a surface and in Flashpoint's battles none.
The bench's frame rates are as before.

Tests: `rifthelm_shaders_t.js` (3, new) reads every shader the renderer makes and refuses such a use in a branch; it fails the old file.
`rifthelm_index_browser_t` counts every difference again (it had been letting one go that a redraw did not show). Four more waited a set
time for what a busy machine does later, and now wait for the thing itself: `flashpoint_room_browser_t` 4, 7, 9 and 10,
`flashpoint_battle_browser_t` 5, `rifthelm_wingcruise_browser_t` 3.
