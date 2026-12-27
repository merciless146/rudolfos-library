# Fly over a battle: pilots in Rifthelm hold the orbit over a Flashpoint battle
Raises: Flashpoint

Stage D, Part D8, the second of three (docs/plan-flashpoint-stage-d.md). "Fly over a battle", in Rifthelm's pause menu: up to four pilots join a Flashpoint room by its code and fly
the assault over it on one side, against the computer's pilots. What they shoot down moves the orbit's control below, and an enemy capital ship stripped of its shields takes more from
the cannon. The ship is lent and the pilot's own game is untouched. It has a page of its own (`?orbit`), as duels have. Rooms take pilots from now on, where their relay carries them;
online that waits for the relay's address, and on a home network for a later Rudolf OS.

`tools/release.py` writes Flashpoint's version into `airfight.js` too, since a room lets in its own version only.

Tests: `rifthelm_airfight_t.js` (21), `rifthelm_airfight_browser_t.js` (26, three pages through the Node relay). Not played by people.
