# No asteroids in a port's or a drydock's lanes; no music while docked

The owner, 2026-12-26: "Asteroids should never obstruct the traffic lanes for a starport or drydock. Also, the music should stop for
a pilot when they dock and play from the beginning of a random non-combat track when they exit."

- **Asteroids:** a field's or a ring's rocks are never in a port's or its drydock's hull (with 260 m to spare) nor in the space its
  lanes take: from the mouth out to 400 m past the last lane light, as wide at each distance as the two rows of lights and 150 m
  more, and never less than the old approach (420 m about the axis, 1,500 m out). A rock counts by its whole size. Before, only the
  port's own approach was kept clear, a narrow one, and only where the port was counted as in the field; a drydock's was not at
  all (the plan's Part 4, item 1).
- **Music:** docking lets the piece go and none plays in port. On leaving, a quiet piece begins at once from its first bar, one
  of the three at random and not the one last heard, even if a rest between pieces was running.

Tests: `rifthelm_strobes_t.js` (24: three new), `rifthelm_drydock_browser_t.js` (14: one new, at an asteroid port),
`rifthelm_music_t.js` (33: three new), `rifthelm_music_browser_t.js` (11: one new).
