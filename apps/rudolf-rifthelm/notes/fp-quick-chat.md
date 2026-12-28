# Typed chat in quick matches, off until a player turns it on
Raises: Flashpoint

Stage D, Parts D6 and D11 (docs/plan-flashpoint-stage-d.md), the owner's answer of 2026-12-27. A box, Typed chat in quick matches, stands in the match's room
and in Settings › Language and accessibility: the others may be strangers, and those who have it on too read each other. Until it is on, no line is shown,
kept or written there. On, it is as in any other room: Instance and Team, the profanity filter, mute, block and the host's silencing. No voice in quick
matches. Quick match itself still waits for an online relay.
Mended with it: whoever lost the line in a quick match and went back into it asked the relay for voice, as a room among friends does.

Tests: `flashpoint_quick_t.js` (21; 6 is new in what it asks), `flashpoint_quick_browser_t.js` (21; 4 to 4d, 6b and 6c are new). `rifthelm_airfight_browser_t.js` 17b made
steady: the hulls fall while the two pages are asked. Not played by people.
