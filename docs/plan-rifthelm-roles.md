# Rifthelm: ships' role and size profiles in the shipyard

The owner, 2026-12-20: a three-point chart of every ship's effectiveness at combat, trade and exploration, each ship a
triangle whose points reach towards the edge for what it does well and towards the centre for what it doesn't; then "Show me
concept art of how this feature would look as part of the shipyard tab's screen in Rifthelm, and make a video showing its use
in comparing the user's current ship to several other purchaseable ships", and then (01:37): "Create the plan to implement it,
but make "role profile" a tab and put a tab next to it called "size profile". Size profile switches the role profile view and
specs for a rotatable and zoomable 3D wireframe image of both the user's ship and the selected purchaseable ship. Apply the
same gold and blue coloration for the wireframes and give x/y/z size measurements for both. Give the player a dropmenu for
size reference objects (drawn in green wireframe), such as a human figure, an elephant, a blue whale, etc. and select such
size references to add as would be most appropriate for establishing scale."

The concept (a still and a video, sent in that conversation) was drawn into the real shipyard screen (`port.js`'s
`shipyard()`): a **Role profile** panel on the selected ship's card, between its numbers and the buy buttons, with the ship
for sale's triangle in gold over the pilot's own ship's triangle as a dashed outline, its three ratings with what each gains or
loses against the pilot's ship; and a small triangle beside each ship's name in the list. This plan builds that, as the first
of two tabs on that panel, **Role profile** and **Size profile** (Part 2): the second swaps the triangle and its three boxes
for a 3D wireframe of the two ships, the same gold and blue, with their sizes and a reference object in green for scale.

Rifthelm only (`apps/rudolf-rifthelm/www`); Flashpoint is untouched. Three PRs (Parts 1 to 3), each bumping Rifthelm's
version as the others do (PKGINFO, play.js's BUILD, a note in plan-rifthelm.md).

## Decided by this plan (for the owner to overrule)
- **Rated within its size class** (1.0 is the best of its size, as in the concept): a pilot comparing ships they can
  afford sees what each is *for*. Item 4 of Part 3 adds the other view as a choice, not instead.
- **From the ship as sold, not as fitted:** the stock numbers with the yard's variation (`ships.js`'s `ships()`: a maker's
  hull, shields, agility and the rest). A fitted ship's own profile is Part 3, item 3.
- **The ratings are worked out, not written by hand:** one formula for all 40 ships and the 4 Precursor ships, so a ship
  added or retuned later is rated with no further work.
- **Mining counts as trade** (it is rated by the hold).
- **The tabs swap only the panel:** the card's own numbers (yard, quote, hull and shields, hold, jump) and the buy buttons
  stay on both tabs; "the role profile view and specs" are taken to be the triangle and its three boxes.
- **Every ship is the same shape today.** `meshes.js`'s `ship(length)` draws one wedge for every ship, scaled to its length
  (0.72 × 0.28 × 1.0 of it, nose on +z, with fins and engines). So the size profile compares sizes truly but not shapes. Its
  wireframes are drawn from that same mesh, so they always match what flies; if ships get their own shapes later (Part 2,
  item 9), the size profile shows them with no further work.
- **The wireframe is drawn on a 2D canvas** with its own small projection, not by `render.js`: the game's renderer draws
  triangles only, and a few hundred lines a frame are cheap on a canvas, the same on a graphics card, a software renderer
  and in low-power mode.

## Parts

### Part 1. The ratings and the shipyard's panel
**Status:** built (Rifthelm 0.9.52): `roles.js`, the panel and the list's triangles in `port.js`, `tests/rifthelm_roles_t.js`
(7 checks) and `tests/rifthelm_roles_browser_t.js` (8 checks; port 8604). Rated against the best ship *sold* in each size
class, so the concept's numbers hold (a Griffin 0.77, 0.22, 0.42); the words in English with the rest of the starport (item 6).
1. **`roles.js`** (new, a plain classic script requireable in node, as the others are), `RiftRoles`:
   - `raw(ship)`:
     - combat: the square root of firepower × (hull + shields), times (0.75 + 0.25 × agility / 120, at most 1); firepower is
       the hardpoints weighted small 1, medium 3, large 8, huge 20, plus 2 a fighter in the hangar;
     - trade: the hold × (0.85 + 0.15 × jump range / 20);
     - exploration: the jump range × (0.7 + 0.15 × sensors' tech / 6 + 0.15 × speed / 420).
   - `rate(ship)`: each of the three divided by the best ship sold in its size class (a Precursor ship against its
     size's, at most 1, so they don't shrink the ships the yards sell), at least
     0.06 so a triangle never folds flat; cached per galaxy.
   - The formula's numbers are *start* values, as the plan's others are.
2. **The panel** (`port.js`'s `shipyard()`):
   - **ROLE PROFILE** with "rated within its size class" on the selected ship's card, after its numbers.
   - The triangle: three rings at 25, 50, 75 and 100%, the axes labelled Combat (top), Trade (lower left) and Exploration
     (lower right). The ship for sale's triangle is in the gold of the selection (`#f6c27a`), filled at 20%. The pilot's
     ship is a dashed outline in a cool blue, filled at 10%. On the pilot's own ship only its triangle, in the blue, marked
     "Your ship".
   - A legend: the two names with their line styles.
   - Three boxes under it, Combat, Trade and Exploration: the rating to two places and the difference from the pilot's
     ship in green (better by more than 0.04), red (worse) or "±0".
   - Drawn as SVG in the page, as the port's other icons are.
3. **The list:** a small triangle (20 by 18 px) before each ship's name, in the row's own colour (gold when selected).
4. **Moving between ships:** the triangle eases from the last ship's shape to the next (0.45 s, ease-out). Off with
   Settings' reduced motion, the game kit's reduced flash, and in low-power mode.
5. **Reading it without the picture:**
   - The triangle has a text alternative ("Griffin: combat 0.77, trade 0.22, exploration 0.42; yours, Dodo: …").
   - The three boxes are real text, so a screen reader, the zoom and the game's own text size reach them.
   - Touch and keyboard: nothing new to press; the panel follows the selected row as the card does.
   - Narrow screens (the port's 600 px layout): the triangle above the legend, the three boxes in a row.
6. **Words:** "Role profile", "rated within its size class", "Combat", "Trade", "Exploration", "Your ship", "Yours: {s}".
   The starport isn't translated yet (`i18n.js`: its menus, HUD and controls are; the starport and the flight messages
   aren't), so these are English like the rest of the shipyard, and join `i18n.js` in all nine languages when the
   starport is translated. (Built so in 0.9.52.)
7. **Tests:**
   - `tests/rifthelm_roles_t.js`:
     - every ship rated, each value in 0.06–1;
     - one ship of each size at 1 on each axis it leads;
     - known shapes: a fighter's combat point the largest, a hauler's trade point, a scout's exploration point;
     - deterministic for a galaxy's seed.
   - `tests/rifthelm_roles_browser_t.js` (Playwright's Chromium, port 8600 and up):
     - the shipyard shows the panel and the list's triangles;
     - selecting a ship changes the triangle and the boxes;
     - the pilot's ship shows only its own;
     - the differences' signs right;
     - the narrow layout;
     - reduced motion draws the end shape at once;
     - no errors.
   - The pictures looked at before the PR.

### Part 2. The size profile
**Status:** built (Rifthelm 0.9.53): `sizeview.js`, the tabs and the size profile in `port.js`, the settings' `yard` (tab,
ref), `tests/rifthelm_sizeview_t.js` (10 checks) and `tests/rifthelm_sizeview_browser_t.js` (12 checks; port 8606). As
built: the view framed to fit what it holds (about 70% of the canvas), the wireframes at about 170 px tall on the card; on
phones and touch screens the tabs and controls 44 px tall; the words in English with the rest of the starport (as Part 1).
1. **The tabs:** the panel's heading becomes two tabs, **Role profile** and **Size profile** (a tab list: the arrow keys
   move between them, Enter or a click chooses, the chosen one marked for screen readers). Role profile is first and the
   default; the tab last chosen is kept while the pilot is in the shipyard and in the save's interface settings
   (`settings.js`, `yardTab`), so it opens as it was left. Each tab keeps the panel's height, so the buy buttons don't jump.
2. **`sizeview.js`** (new, a plain classic script, `RiftSizeView`; its geometry requireable in node):
   - `edges(mesh)`: the wireframe's lines from a mesh's triangles: each edge shared by two faces whose normals differ by
     more than 20°, and every edge used once (the outline, the fins, the engines), duplicates merged;
   - `bounds(mesh)`: its extent in x, y and z;
   - `draw(canvas, scene, view)`: projects the lines (perspective, 35° field of view) and strokes them on a 2D canvas,
     the nearer lines brighter (depth cueing, two steps), with a faint floor grid and a scale bar;
   - the view: yaw, pitch (−10° to 80°) and distance, eased.
3. **The scene:**
   - **The ship for sale in gold** (`#f6c27a`) and **the pilot's own ship in blue** (`#6fc3e8`), the colours of the
     role profile; the pilot's own ship drawn dashed, as its triangle is. On the pilot's own ship, only it, in blue.
   - Side by side on one floor, their bottoms level, both noses the same way (+z), with a gap of a tenth of the larger's
     length; each from `meshes.js`'s own `ship(length, quality)`, so it is the ship that flies.
   - **The reference object in green** (`#7fd1a8`, the game's own "good" green), beside them on the same floor.
   - The view opens at a three-quarter angle (yaw 35°, pitch 20°), framed to hold all of them.
4. **Rotating and zooming:**
   - Mouse: drag to turn; the wheel to zoom; a double click to reset.
   - Touch: one finger to turn, two to pinch; a double tap to reset (`touch.js`'s gestures).
   - Keyboard (the canvas focusable): the arrows turn, + and − zoom, 0 resets.
   - Gamepad: the right stick turns, the triggers zoom, while the canvas has the focus.
   - A **Reset view** button under it. Zoom from all of the scene in view to a tenth of it.
   - Reduced motion: the view jumps instead of easing; no turning by itself at any time.
5. **The measurements**, as text under the view, one row a ship (and one for the reference), in its colour's swatch:
   "**Griffin** X 39.6 m · Y 15.4 m · Z 55.0 m", "**Dodo (yours)** X 6.5 m · Y 2.5 m · Z 9.0 m", "**Blue whale** 30 m
   long". X is the width (beam), Y the height and Z the length (nose to tail), from `bounds()` of the very mesh drawn,
   to one decimal place under 100 m and whole metres above, in metres or kilometres (the game's own `fmt`). And the
   size ratio: "Griffin is 6.1 times your Dodo's length."
6. **The size references** (a drop-down, "Size reference"), each an original low-detail wireframe made in code (no
   models from outside, no brands, nothing of unknown licence), at its real size:

   | Reference | Its size (*start*) |
   |---|---|
   | A person | 1.8 m tall |
   | A car | 4.5 m long |
   | An elephant | 3.2 m tall, 6.5 m long |
   | A city bus | 12 m long |
   | A blue whale | 30 m long |
   | A wide-body airliner | 70 m long, 65 m across the wings |
   | A football pitch | 105 by 68 m |
   | An aircraft carrier | 330 m long |
   | A supertanker | 460 m long |
   | A supertall skyscraper | 830 m tall |

   Plus **Automatic** (the default) and **None**. The ships run from about 8 m (the smallest scouts) to about 2.2 km (the
   dreadnoughts).
7. **Automatic, the reference most fit for scale:** the one whose longest side is nearest a third of the larger ship's
   length (by ratio, so on a log scale), never longer than that ship. With the ships' lengths today: a car beside an XS
   ship, an elephant or a bus beside a small one, a bus or a blue whale beside a medium one, an airliner or a blue whale beside a large one,
   a football pitch or a carrier beside an XL ship, a supertanker or the skyscraper beside a capital ship. When the two ships differ in length by more than eight times,
   a second reference is added for the smaller one (so a Dodo beside a battleship still has a person by it). The drop-down
   says which it picked ("Automatic: a blue whale"). A choice made by hand is kept with `yardTab` until set back.
8. **Performance and other screens:** the canvas is drawn only when the view changes (not every frame), at the screen's
   own pixel ratio; the shipyard's narrow layout (600 px) gives it the card's full width. In the Canvas fallback and
   low-power mode it is the same (it never needed WebGL).
9. **Later, not in this part:** ships of their own shapes (a hull per role or per ship, in `meshes.js`) would show here
   at once; that is a choice for the owner, not part of this plan.
10. **Words** in `i18n.js`, in all nine languages: "Role profile", "Size profile", "Size reference", "Automatic",
    "Automatic: {r}", "None", "Reset view", "(yours)", "{s} is {n} times your {t}'s length", "X", "Y", "Z", "long",
    "tall", "across", and each reference's name.
11. **Tests:**
    - `tests/rifthelm_sizeview_t.js`: `edges()` of a box gives its 12 edges and of the ship's wedge its outline and fins;
      `bounds()` of every ship equals its length in z (within 1%) and 0.72 and 0.28 of it in x and y; each reference at its
      table's size; Automatic's pick for a ship of each size class (a car for the Dodo, a bus for the Griffin, the
      skyscraper for the Tyrant) and the second reference past eight times; the measurements'
      text and rounding.
    - `tests/rifthelm_sizeview_browser_t.js` (Playwright's Chromium, port 8600 and up): the tabs (click and arrow keys,
      kept on leaving and coming back); the size profile's canvas drawn (gold, blue and green pixels where the ships and
      the reference are); dragging turns it, the wheel zooms, Reset view restores; selecting another ship redraws it and
      its measurements; the pilot's own ship alone in blue; the drop-down's choices and Automatic's text; the narrow
      layout; reduced motion; no errors.
    - The pictures looked at before the PR (a still of each size class, and the tabs).

### Part 3. Comparing more ways
**Status:** built (Rifthelm 0.9.54): all five items; `tests/rifthelm_roles_t.js` (now 10 checks) and
`tests/rifthelm_compare_browser_t.js` (11 checks; port 8608). As built:
- the pin is in **lavender** (`#c9a2f5`), a "Compare" button under the panel (and on each stored ship), "Unpin" to clear;
- **against all ships** is on a **logarithmic** scale (log(1 + v) / log(1 + best)): the ships run from a 4 t hold to a
  60,000 t one, and on a straight scale all but the capital ships sat at the floor;
- **as fitted** takes its firepower from the weapons carried (by their size, so an empty hardpoint counts nothing) and the
  rest from the fitted ship's numbers; on Status a triangle over the stock one's dashed outline with what each gains or loses,
  on Outfitting a chip ("Role C 0.77 · T 0.23 · E 0.42"); both follow the yard's scale choice;
- the words in English with the rest of the starport (as Parts 1 and 2).
1. **Pin a ship to compare:** a "Compare" button on the card pins the selected ship. The panel then shows three
   triangles (and, on the size profile, three wireframes): yours dashed, the pinned one in a second colour, the selected one
   in gold. The pin clears on leaving the shipyard.
2. **The stored ships:** the hangar's list (`hangarList()`) gets the same small triangles, and the two tabs for a stored
   ship against the one flown, so a pilot choosing which of their own ships to fly sees their roles and sizes too.
3. **As fitted:** Status's ship page (and Outfitting's summary) shows the pilot's ship's profile *as fitted*, from its
   modules (weapons for combat, cargo racks for trade, the jump drive and scanners for exploration), beside the stock
   profile as a faint outline, so the effect of a fit can be seen. The same formula, reading the fit's numbers.
4. **Against all ships** (a choice in the panel, kept in Settings): the ratings divided by the best of all ships, not the
   ship's size class, so a Griffin's triangle is larger than a Dodo's. Off by default.
5. Words in all nine languages; the tests extended (the pin, the hangar's triangles, a fit that changes the profile, the
   choice).
