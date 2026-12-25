# Music: three quiet pieces for travel and three fast ones for fights

The owner, 2026-12-25: "Create some ambient, nostalgic synthwave music tracks appropriate for idle or travel segments of Rifthelm's
gameplay, as well as some faster-paced combat-appropriate synthwave music tracks for fights and battles. Add a checkbox and sliders in
the audio settings for ambient music and music volume."

- **Six pieces, written for the game** and played by synthesisers made in code (`music.js`), as the game's sounds are: no sound files, so
  nothing more to download, and nothing of anyone else's.
  - Quiet, for docked, flying and cruise, each with instruments and a form of its own: *Long Way Home* (84 beats a minute: an
    electric piano and a saw lead over a soft kit), *Parking Orbit* (72: a harp, a whistle and hollow drums, no kit), *Night Side*
    (92: a muted pluck, a square lead and a swaying kit). Each runs about six minutes, then 22 to 40 s of none, then another. Each
    comes in on its low instruments (a drone, low pads, the bass; nothing above the G over middle C through its first fifth); the
    bells, the snare taps and the melody arrive towards the middle, for the first chorus; then a verse, a bridge with an airy pad
    and a riser, the chorus again with the melody in harmony, and out low as it came in.
  - Fast, for fights, darker and played as a rock band would (the owner's third request): *Burn Vector* (128), *Hard Dock* (120),
    *Red Line* (136): double-tracked distorted guitars (palm-muted chugs and power chords low on the neck), a lead guitar, a driven
    picked bass, rock and punk beats, over low pads; the synth arpeggio is kept for the top of the highest level. One starts within
    a second of a fight, at its first full section, and goes round (over three minutes a round) until 10 s after the fight; then a
    breath, and a quiet piece from its beginning.
- **A fight's music has three levels** (the owner, 2026-12-25): **low** (low pads, a held bass, half-time drums, hollow drums, a slow
  chug), **medium** (the band: driving bass, chug, power chords, its kit and claps, the lead guitar in some sections) and **high**
  (the lead throughout and in harmony, a faster kit, more chug and chords, the arpeggio over the top). The level follows your
  **jeopardy**, from 0 to 1, worked out each bar from: how many enemies are within 10 km (each one
  more adds less); how well equipped they are on average against your own ship (guns' damage a second, and hull and shields, each as a
  share of yours, from a fifth to three times); and the mass lock you feel (a port's or a world's hold counts as the most). Under 0.34
  is low, from 0.67 high. It rises at the next bar, with a crash; it falls a level at a time, only after two bars that ask for less.
- **A fight** is: a hostile ship within 9 km or one after you, a hit in the last 8 s, a war's fight or an assault's ships about you, a
  duel, a cruisebreaker's contest.
- **Settings, Audio:** a Music checkbox, and sliders for Music volume (60% at first), Ambient music and Combat music (each at nothing
  turns that kind off). Sound off, or the master volume, silences it with the rest. In nine languages.
- The music is not muffled with the cockpit's sounds under g, and stops with everything else while the game is paused.

Tests: `rifthelm_music_t.js` (30: every note in its key and range, the forms, the low lead-ins, each piece's own instruments, the band's
parts, the three levels, the jeopardy, the player's choices) and `rifthelm_music_browser_t.js` (10: it is heard, quiet to fighting and back, the jeopardy in the game, the
settings), both new.
