# The drydock's own icon in the navigation list; speech keeps up with an uneven line

Stage D, Part D10, item 3 (docs/plan-flashpoint-stage-d.md): "Check the games", red on main since 2026-12-26, read test by test. Two of the
five faults were the game's.

**The drydock in the navigation list** (hold 5, turn the wheel) had the port's own icon and words beside it, "System port" twice. It has an icon
of its own now, a hall open at one end with a long hull run in, and says "Drydock", or "Precursor drydock" at an anchorage, in all nine
languages; at your colony it is yours, with the pennant.

**Speech over an uneven line** (voice.js; no game's screens offer it yet): a listener waits a little before playing, and longer once a piece
comes too late. It grew by too little, because pieces are taken 80 ms before their time to be decoded and that was not counted: the latest
pieces went on being lost, about 6 in 100 on a line of 50 to 300 ms, and in the worst speech 11 of 47. Counted now: under 1 in 100, and 3 of
47 at worst, for 0.03 s more wait on average and never more than the 0.4 s it was.

The other three were the tests' (the plan's table says each).

Tests: `rifthelm_navicons_t` 2a (new; 19), `rifthelm_voice_t` 5f2 (new; 50; fails on the code before).
