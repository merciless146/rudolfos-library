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

Tests: `rifthelm_navpick_t.js` (11) and `rifthelm_navpick_browser_t.js` (10, with a real key and wheel), both new.

**A war's fights are navigation targets** (the owner, the same day: "their nomenclature should follow whether they are a small/medium/large
battle as encounter/skirmish/battle"). The game had the three sizes and said so on arrival, but a fight could not be targeted. Now it can,
from your arrival to its end: "Encounter: Nyarmos – Isharroias", "Skirmish: …" or "Battle: …", with its ships counted, by `5`, by `.` and
by touch. Cruise slows for it and drops out at its edge, about 5 km off; with one side gone it is over, and leaves the list. An assault over a world keeps its
name and is marked a battle. A wing's guests do not have it: the ships are the host's, and their game is not told of the fight.

Tests: `rifthelm_fightnav_browser_t.js` (7, new); `rifthelm_war_browser_t.js` has one more.
