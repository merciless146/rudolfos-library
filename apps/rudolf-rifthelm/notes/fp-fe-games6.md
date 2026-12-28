# Flashpoint: what is bought between two pictures is no longer lost; the battle's display fits in wider letters
Raises: Flashpoint

Stage D, Part D10, item 3 (docs/plan-flashpoint-stage-d.md): the games check, red on main since the HUD's own new test (#365).

- In a battle with other people, on a computer that went a tenth of a second or more without drawing, what was bought at the quartermaster's (or
  mended, or "Ready") in that time was forgotten: the room's own clock moved the battle on without it, and let it go. It goes with that step now. And
  where a host catches up on a guest's waiting steps, an order in one let go joins the next one's instead of giving way to it.
- The battle's display in a wider font than Inter: a line across the middle that would come out under half its size stands in two lines; on a phone
  held upright the orbit's lines use the screen's width, clear of the buttons under them; the Hivewalker's bar keeps out of the left column; on a phone
  with a big display, the time and the weather take a line each in Bulwark, clear of "Waves lost".

Tests: `flashpoint_net_t.js` 24 (14b is new), `flashpoint_modes_browser_t.js` 13 (6 buys between two pictures), `flashpoint_hud_browser_t.js` 10 in three
fonts. Five tests made steady: `flashpoint_perf` 4, `flashpoint_talk` 5, `rifthelm_batch` 2, `rifthelm_lights` 4, `rifthelm_airfight` 17.
