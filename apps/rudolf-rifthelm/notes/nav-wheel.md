# The navigation list: hold a key, turn the wheel, let go

The owner, 2026-12-25: "Create a hold keybind to show a list of navigation targets within a system on the center-left side of the
screen, which scrolls up and down with the mousewheel and sets the nav-target to whatever the middle/selected nav-target on the list upon
the key's release. The middle of the list will have a wireframe arrow to the left of it, which points at the selection tab. The middle
of the arrow will have an inset static compass icon in the same wireframe style."

- **Hold 5** (Settings, Controls, Navigation: "Navigation list (hold + wheel)", in both schemes): the system's ports, worlds, rings, sites,
  wakes and stars, nearest first, with what each is and how far; the one you have now has the diamond it has in the view. The ship flies
  on and is steered meanwhile, in cruise and out of it. `navpick.js`.
- The list opens at your navigation target, and does not reorder while it is up; a wake that fades leaves it. Let go without turning, or
  with a pause, the map or a line of chat opened meanwhile, and nothing changes. A trackpad's small moves add up to a step.
- `.` (the next target) is as it was.
- A surface port far off was called "STAR, CLASS" on the target's card: it says "Surface port" now.

Tests: `rifthelm_navpick_t.js` (14) and `rifthelm_navpick_browser_t.js` (13, with a real key and wheel), both new.

**A war's fights are navigation targets** (the owner, the same day: "their nomenclature should follow whether they are a small/medium/large
battle as encounter/skirmish/battle"). The game had the three sizes and said so on arrival, but a fight could not be targeted. Now it can,
from your arrival to its end: "Encounter: Nyarmos – Isharroias", "Skirmish: …" or "Battle: …", with its ships counted, by `5`, by `.` and
by touch. Cruise slows for it and drops out at its edge, about 5 km off; with one side gone it is over, and leaves the list. An assault over a world keeps its
name and is marked a battle. A wing's guests have both too: whoever keeps the system tells them, once a second, where it is and who is left.

**By gamepad:** hold the target button (X) for a third of a second and the list opens; the D-pad's up and down turn it (held, it repeats);
let go to take it. A short press still targets what is in the reticle. The Controls screen says both ways.

Tests: `rifthelm_fightnav_browser_t.js` (7, new), `rifthelm_wingfight_browser_t.js` (5, new: two pilots through the relay); `rifthelm_war_browser_t.js` has one more.
