# Music: three quiet pieces for travel and three fast ones for fights

The owner, 2026-12-25: "Create some ambient, nostalgic synthwave music tracks appropriate for idle or travel segments of Rifthelm's
gameplay, as well as some faster-paced combat-appropriate synthwave music tracks for fights and battles. Add a checkbox and sliders in
the audio settings for ambient music and music volume."

- **Six pieces, written for the game** and played by synthesisers made in code (`music.js`), as the game's sounds are: no sound files, so
  nothing more to download, and nothing of anyone else's.
  - Quiet, for docked, flying and cruise: *Long Way Home* (84 beats a minute), *Parking Orbit* (72, no drums), *Night Side* (92). Each
    runs two to three minutes, then 22 to 40 s of none, then another.
  - Fast, for fights: *Burn Vector* (128), *Hard Dock* (120), *Red Line* (136). One starts within a second of a fight, at its first full
    section, and goes round until 10 s after the fight; then a breath, and a quiet piece from its beginning.
- **A fight** is: a hostile ship within 9 km or one after you, a hit in the last 8 s, a war's fight or an assault's ships about you, a
  duel, a cruisebreaker's contest.
- **Settings, Audio:** a Music checkbox, and sliders for Music volume (60% at first), Ambient music and Combat music (each at nothing
  turns that kind off). Sound off, or the master volume, silences it with the rest. In nine languages.
- The music is not muffled with the cockpit's sounds under g, and stops with everything else while the game is paused.

Tests: `rifthelm_music_t.js` (18: every note in its key and range, the forms, the player's choices) and `rifthelm_music_browser_t.js`
(9: it is heard, quiet to fighting and back, the settings), both new.
