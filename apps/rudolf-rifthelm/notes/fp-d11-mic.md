# The microphone, through Rudolf OS: the game kit's side (docs/plan-flashpoint-stage-d.md Part D11, item 6)
Raises: Flashpoint

Nothing a player sees yet: voice's screens come next.

- **`RG.mic`** (game kit 1.10.0): a game in its closed-off frame can open no microphone, so Rudolf OS (1.6.5, `desktop/gamemic165.js`) asks the
  player, records, and hands the sound over: `can`, `on()`, `talk(yes)`, `off()`, `onsound`, `open`, and the event `mic`. The sound comes
  over a port that ends with the page that asked, and only while the game says the player talks. On an older Rudolf OS, or in a plain
  browser, `can` is false and nothing is asked.
- **`permissions = microphone`** in PKGINFO: without it Rudolf OS lets the game ask for none. It asks nothing by itself.
- Tests: `tests/gamekit_mic_browser_t.js` 10/10 (port 8786), against a stand-in desktop. RudolfOS's own tests load this kit and `voice.js` in the
  real desktop: Chromium 27/27, Lite 11/11, Native 11/11.
