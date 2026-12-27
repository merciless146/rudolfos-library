# Voice stays whole on a computer that draws slowly (Stage D, Part D11)
Raises: Flashpoint

Found by GitHub's games check on main after voice's screens (#347): two of `flashpoint_talk`'s checks heard nothing on a slow
machine. A page looks for speech to play only between two pictures, and took what was due in the next 0.08 s: where a picture takes longer than that,
the rest was past and was left out. `voice.js` `pace()` now measures how long the page's pauses are; pieces are taken sooner, and speech
waits longer (0.9 s at most), only while the page is that slow.
