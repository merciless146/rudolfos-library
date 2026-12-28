# Flashpoint: soldiers, weapons, the Riftborn and ships drawn with lighter models from afar
Raises: Flashpoint

Stage D, Part D10, item 1's last (docs/plan-flashpoint-stage-d.md): low detail on each model.

- What stands far enough away in a battle is drawn with a lighter model, made from its own: without the parts that would be smaller than a pixel of
  your screen, and with fewer sides on round ones. The heaviest weapons go from some 2,700 to 3,400 points to between a fifth and two fifths of that, the Riftborn to half or less,
  a soldier's body by a sixth to a quarter.
- It goes by size on the screen, not by a set distance: a sharper screen, or a sight that magnifies, shows the full model from further off. At low
  quality it comes sooner.
- What lies hidden inside the Dreadnought and its carriers is no longer drawn at all.

With a row of soldiers at 45 m, a quarter fewer points and 17 pixels of 186,624 not the same. In the bench's battles 12% fewer points on the open field
and 3% in the halls, for three to seven more draws; the frame's time is the same on a software renderer, which is held up by pixels, not points.

Tests: `flashpoint_afar_t.js` 7 (new), `flashpoint_perf_browser_t.js` 9 (4a is new). Two made steady for the games check: `rifthelm_lights` 10, `flashpoint_talk` 5.
