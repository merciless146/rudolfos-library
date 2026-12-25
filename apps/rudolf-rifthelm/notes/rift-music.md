# Music: three quiet pieces for travel and three fast ones for fights

The owner, 2026-12-25: "Create some ambient, nostalgic synthwave music tracks appropriate for idle or travel segments of Rifthelm's
gameplay, as well as some faster-paced combat-appropriate synthwave music tracks for fights and battles. Add a checkbox and sliders in
the audio settings for ambient music and music volume."

- **Six pieces, written for the game** and played by synthesisers made in code (`music.js`), as the game's sounds are: no sound files, so
  nothing more to download, and nothing of anyone else's.
  - Quiet, for docked, flying and cruise: *Long Way Home* (84 beats a minute), *Parking Orbit* (72, no drum kit), *Night Side* (92). Each
    runs four to five minutes, then 22 to 40 s of none, then another. Verses with bells; choruses with the melody over snare taps and
    hollow drums tuned to the chord; a bridge of its own chords with an airy pad and a riser; a last chorus with the melody in harmony.
  - Fast, for fights: *Burn Vector* (128), *Hard Dock* (120), *Red Line* (136). One starts within a second of a fight, at its first full
    section, and goes round (over two and a quarter minutes a round) until 10 s after the fight; then a breath, and a quiet piece from
    its beginning.
- **A fight's music has three levels** (the owner, 2026-12-25): **low** (pads, a plain bass, half-time drums, hollow drums), **medium**
  (the full bass, arpeggio, drums and claps, the melody in some sections) and **high** (the melody throughout, stabs, a doubled arpeggio,
  driving hats). The level follows your **jeopardy**, from 0 to 1, worked out each bar from: how many enemies are within 10 km (each one
  more adds less); how well equipped they are on average against your own ship (guns' damage a second, and hull and shields, each as a
  share of yours, from a fifth to three times); and the mass lock you feel (a port's or a world's hold counts as the most). Under 0.34
  is low, from 0.67 high. It rises at the next bar, with a crash; it falls a level at a time, only after two bars that ask for less.
- **A fight** is: a hostile ship within 9 km or one after you, a hit in the last 8 s, a war's fight or an assault's ships about you, a
  duel, a cruisebreaker's contest.
- **Settings, Audio:** a Music checkbox, and sliders for Music volume (60% at first), Ambient music and Combat music (each at nothing
  turns that kind off). Sound off, or the master volume, silences it with the rest. In nine languages.
- The music is not muffled with the cockpit's sounds under g, and stops with everything else while the game is paused.

Tests: `rifthelm_music_t.js` (26: every note in its key and range, the forms, the choruses' drums, the three levels, the jeopardy, the
player's choices) and `rifthelm_music_browser_t.js` (10: it is heard, quiet to fighting and back, the jeopardy in the game, the
settings), both new.
