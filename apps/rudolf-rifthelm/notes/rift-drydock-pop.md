# Drydocks only where a system has enough people

The owner, 2026-12-25: "Drydocks will only appear in systems with a sufficient population count by default, or as a separately
constructed assets by pilots in their colonies."

- A port has a drydock only in a system of **100,000 people or more** (a first figure): the capitals', the system ports', the
  colony ports' and the asteroid ports' systems do; the small outposts', with a few thousand, do not. (Since 0.9.131 every space
  port had one.)
- **A pilot's own colony has none** until one is built there. Building one is planned, not built
  (`docs/plan-rifthelm-drydock-sectors.md`), so for now a pilot's colony port takes no Large or X-Large ship in orbit.
- Where there is none, a Large or X-Large ship asking for clearance is told so, and to try a port in a system of more people or
  a surface starport's field.

Tests: `rifthelm_drydock_t.js` (one more: 13) and `rifthelm_drydock_browser_t.js` (one more: 8).
