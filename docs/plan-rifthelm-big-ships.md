# Rifthelm: flying the big ships (plan)

Ships of the sizes L, XL and Capital stop being flown like fighters. A small ship (XS, S, M) is flown by hand from its
cockpit, as in Elite. A big ship is commanded: seen from outside, told where to go and what to shoot with the mouse, its
weapons and modules on the number keys, as in EVE Online. With it come an Orbital Strike Suite for supporting Flashpoint's
ground battles, a box of damage text for every ship, and cheaper insurance. Part of [plan-rifthelm.md](plan-rifthelm.md).

**Status (2026-12-30): Parts 1 to 6 are built** (Part 6's items 2 and 6 moved to Part 7, below) (insurance at 2%, #454; the damage box, #455; the helm, the view, the pointer,
the orders' menu, the speed bar and the two categories of controls, #456; the overview, the locked targets, the slots and the
wheel, Part 5). **Parts 3 to 9 were built behind a switch** (`big` in the game's address), **which is on for everyone
since 2026-12-31** (see "The switch is on", below). **Part 6, so far:** a weapon group that is
on fires at the active target by itself, each shot's hit worked out (combat.js `fireWorked`; its table of *start* values and the
balance are printed by tests/rifthelm_worked_t.js); the mining lasers' slot works on the rock that is selected. Every gun of a
big ship already fires as a turret there, whatever its mount, with the weapon's own damage. **Item 2's refund and outfitting's
one mount, and item 6's tractor refund, change a pilot's saved ship, so they are done in Part 7 with the switch,** not before:
until then a big ship flown the old way keeps its mounts and its tractor. **Part 6, item 5, the collector drones, is built**
(drones.js, tests/rifthelm_drones_t.js): the bay (`collector`, internal, size 2, only on L, XL and Capital hulls, offered only
with the switch), its slot, "Collector drones: automatic", the loss in cruise, rebuilding, the filter window (the slot's
right button, the orders' menu and the wheel) and "Latch on to its hatch" on a locked ship. Differing from the plan's words:
the game's modules have the grades C, B and A, not E to A, so the bay has those three (2 drones and 1.5 km, 5 and 3.75 km,
8 and 6 km); a drone carries one canister or one piece of ore at a time; a ship that can fire downs drones on its hatch by a
chance (*start* 4% a second each) and not by aimed shots; the bay's drones are all aboard after a load. The computer's big
miners get drones in Part 8, with the rest of the computer's big ships. **Part 7, items 1 to 3, are built** (play.js `helmGo`, tests/rifthelm_helmgo_browser_t.js): Dock (or Land), Cruise to
and Jump as orders from the menu and the keys, carried out by the helm with no Autopilot Computer aboard; and outfit.js
`bigRefit` (tests/rifthelm_bigrefit_t.js), which is written and checked but **run for no save yet**: it runs once for each
pilot when the switch is turned on. **Part 7, item 4, is built** (play.js `helmBreak`, tests/rifthelm_helmbreak_t.js with its table): Break,
from the wheel (a big ship has no key for it), turns the ship on to a ship in cruise, keeps pace with it and fires; the contest is flown
by the helm from both seats with the hand the computer's pilots have (cruisers.js `chase` and `slip`, at 1, *start*), so it is
worked out from the two ships' turning, the breaker's grade and their sizes, with the same ends as today. Evading is the
helm's own, without an order: the cruise key yields, or lets go, as for any pilot. **Part 7 is done.**

**Part 8 is built** (play.js `npcHelm`, `npcWorked`; tests/rifthelm_npcbig_browser_t.js): with the switch, an L, XL or
Capital ship of the computer's that fights is flown by its helm, which keeps it at 0.55 of its longest gun's reach (*start*)
with its nose on its target, and all its guns are worked-out turrets; what it chooses stays combat.js's `think`. Tried in
the page: a Large pirate on the pilot, and two big ships on each other. **Not yet tried one kind at a time, as item 2 asks:**
patrols, raids and the story's big ships (they go through the same step); an assault's fleet keeps its own steering (its
stations in the line) and has the worked-out turrets. The computer's big miners keep collecting as they do today: drones for
them are not built. 

**Part 9 is built** (play.js `helmPad`, `helmHold`, `helmTouchBar`; tests/rifthelm_helmpad_browser_t.js). Touch: a tap selects,
two taps order, a drag turns the view, two fingers pinch it, a long press (0.45 s) opens the orders where the finger is (on the
drones' slot, what they take); the slots and the speed bar are pressed where they are, and a row of 44 px buttons has Orders,
Lock, Stop, List, Cruise, Dock, Menu, Map and pause. A small ship's stick and FIRE buttons are not shown on a commanded ship.
A controller: the left stick moves a pointer, A clicks (held: the orders), the right stick turns the view, the triggers are
the speed, LB and RB walk the slots and D-pad up works the one chosen; B is Stop, X Lock, D-pad down the next locked target,
left Approach, right the overview; with the orders or the overview open the D-pad walks them, A presses and B closes.
Item 3: the prologue's ship is a small one, so nothing of its words changes.
**The switch is on** (the owner, 2026-12-31: "Build it."): big ships are commanded for everyone, with nothing in the address.
play.js `refundBig` runs `bigRefit` once for each pilot (P.bigRefit) over the ship in hand and those in the hangar, pays what
it finds back in the home currency and says so. A big hull's own stock fit has no gimballed gun, tractor or Autopilot Computer.
**Breaks:** flying an L, XL or Capital ship by hand; its turrets' modes (Manual, Auto, Forward) and the trigger; a tractor,
an Autopilot Computer and gimballed guns on one. In the notes' short list, with what to do instead. A check that is about
something else and uses a big hull may ask for the old way with `big=0` beside `debug`; it is not a way to play.


**Part 10, items 1 to 3, are built** (orbit.js `OSS`, play.js `ossOrder` and `ossStep`; tests/rifthelm_oss_t.js and
rifthelm_oss_browser_t.js, over a real assault): the module (`oss`, internal, size 1, 400,000 SU, big hulls only, one grade),
its slot, the requests of the side that does not hold the cannon as markers on the world and lines in the overview, the
Strike order (Aligning, Aimed, then the weapons that bear fire), its strength from those weapons, their 30 s of heat, the pay
(15,000 SU), the standing, and what it does to the ground (that side's strike: its push for the cannon follows 85 times in
100) and to the orbit (0.06, an escort's worth). The plan's "tech 4" is not kept: a port stocks it as it stocks any module.
**Part 10, item 4, is not built:** a ship's strike arriving in a Flashpoint battle of people, asked for by a player who
leads there. It needs a link between a pilot's game and a ground battle's that does not exist yet; it is Flashpoint's work.
**Part 11 is built:** the Controls screen of a commanded ship lists its own actions and has its own paragraphs (commanding,
weapons, going places, drones, the strike suite, a controller, touch); the shipyard says how each hull is helmed; every new
line is in the eight languages already (the game's check asks it, so there is no pull request "after").
**Also:** a big ship's guns pace themselves under their heat (HELMV.heat, 78%), found by the demonstration: groups left on
locked the guns up hot within seconds.
**What is left of this plan:** Part 10, item 4; Part 8's patrols, raids and story ships tried one kind at a time, and drones
for the computer's big miners; a real controller and a real touch screen (the owner's hardware). Before a release is called stable: a real controller and a real touch screen (the owner's hardware).

**The owner's answers of 2026-12-30 to "For the owner to decide"** (they replace what Parts 6 and 7 say where they differ):
1. The switch is turned on **after Part 9**, not with Part 7, so that no one is left without controls: "After Part 9".
2. The gimbal's extra price is paid back once: "Gimbal extra refunded once". A gimballed gun becomes its plain kind, which
   trains by itself on a commanded ship; a turreted kind stays what it is. Outfitting then offers a big hull no gimballed gun.
3. The tractor: "Tractor removed and refunded", at its full price.
4. The Autopilot Computer: "L, XL, and Cap ships don't require an autopilot since their order-based flight mechanics fill
   the gap." So it is taken out of a big hull's fit and paid back in full with the rest, and not offered to one after.
5. Flying a big ship by hand: "No, orders only". No setting brings it back. It is this plan's "Breaks:". To know of what is built: the first-time lesson is one of the game's own
first-time hints; a second click within 0.4 s is the "double click"; touch and a controller for big ships are Part 9, and
cruise by the pointer Part 7; the helm's speed is against the port or the world the ship is at, as flight assist's is; a
weapon group turned on in its slot stays on but fires nothing until Part 6; missiles, flares and the scans work from their
slots now.

## The owner's words

Handwritten notes, 2026-12-29 ("Rifthelm: L/XL Ship Gameplay"):

> - L/XL ships will have flight mechanics & elements that are fundamentally different from those used for M, S, & XS ships.
> - Where M-class & below plays and handles similar to Elite & Elite: Dangerous, L & XL-class will have a UI & experience
>   similar to Eve-Online.
> - Camera mode for L/XL ships will be exclusively third-person, able to toggle between Chase & Free-Look.
> - Controls in settings will have a separate category for L/XL ships that only applies to gameplay for them. The existing
>   flight controls will be renamed to "Non-Capital Ship Controls".
> - Left and right click, MMB, click-dragging, etc. will be used to navigate/fly/operate L/XL ships. L & XL ships will
>   still have combat mode & analysis mode toggle. Weapons & other active modules will be bound to number keys & the "~"
>   wheel menu.
> - L/XL ships will have the "Orbital Strike Suite" that is used to provide support for RH:FP ground battles. The OSS will
>   be a size-1 internal module only available to L/XL ships.
> - Ships with an OSS will see requested strike locations on a planet's surface. Targeting these locations aligns your
>   ship and weapons, then once aligned & aimed fires at the targeted location.
> - Successful hits on targets show text feedback in a textbox in the upper right (opposite from the chat box), along
>   with the amount of damage done to either shields (cyan) or armor (red) with a cyan arrow pointing to the right to
>   indicate outgoing damage. A red arrow pointing left by contrast means incoming damage. Misses either way show as gray
>   text.
> - Insurance is reduced to a value of 2% instead of 5%.

Answered the same day, before this was written:

| Asked | The owner's answer |
|---|---|
| Which sizes get the new controls (the game has a sixth size, Capital)? | **L, XL and Capital** |
| How is a big ship moved? | **Clicking in space, orders on a target** (approach, orbit, keep at range, align, dock, jump) **and a speed bar.** Keyboard steering was offered and not chosen. |
| How do its weapons decide a hit? | **Mixed:** turrets and beams are worked out (a chance from range, tracking, and the target's size and speed); missiles and torpedoes still fly. |
| Which "5%" becomes 2%? | **Both:** the weekly premium (10% of the ship's value today) and the share used for moving a stored ship (5% today). |
| Who flies by the new rules? | **Players and the computer's ships.** |
| Which ships show the damage box? | **Every ship, with a setting.** |
| Orbital strikes: who asks, and what fires? | **The computer's squad leaders and players on the ground ask; the ship's own weapons fire.** |
| Lights, night vision, cloak and the cruisebreaker are on 1 to 4 today. | On big ships they go **onto the ~ wheel**; the number keys are for weapons and modules. |
| The names of the two categories of controls | **"XS/S/M Ship Controls"** and **"L/XL/Capital Controls"** (2026-12-29, in place of the note's "Non-Capital Ship Controls"). |

### Decided since (2026-12-30)

The owner, asked whether the new way changes cruisebreaking and mining for these ships (it does: both were steered by hand),
and offered this plan's answers: "Go with your recommended fixes for everything except add a small change to the "collect"
order - add an internal module that sends small drones designed specifically for retrieving cargo/ore/escape-pods/etc to
automatically retrieve cargo within a certain proximity (higher range and more drones at better grades). Make the modules
exclusive to L/XL/Cap ships and have them replace the tractor beam system used for Medium and below ships."

- **The cruisebreaker's contest is flown by the helm.** Today the one who breaks keeps the other's marker in a ring and the
  one caught steers a crosshair off the middle: both by hand. In a big ship the pilot gives the order (**Break** on a ship in
  cruise; **Evade** when caught; yielding stays a key) and how it goes is worked out from the two ships' agility and how well
  their speeds match, as a turret's hit is. Part 7, item 4.
- **Collector drones.** An internal module, only for L, XL and Capital hulls: small drones that fetch what floats near the
  ship by themselves (cargo canisters, ore, escape pods and the like) and bring it to the hold. Better grades reach farther
  and fly more drones. It is the big ships' way of gathering: **tractor beams are for M and smaller**, and a big hull is no
  longer offered one (one already fitted: Part 6, item 6). Part 6, items 5 and 6.
  Then: "Add the option to open a filter window that allows the pilot to select what cargo is targeted and retrieved by
  the drones when they are deployed", and answers to four questions:
  - **Sent out** both ways: a numbered slot deploys and recalls them, and a setting sends them by themselves. "If the ship
    goes into cruise before a drone completes its collection and returns to the ship, the drone is destroyed."
  - **The filter window:** each good by name, and legal or not. "For piracy, add an option to send drones to target and
    latch onto an opposing ship's cargo hatch directly to force a malfunction that drops cargo from the targeted ship."
    (Kinds of thing, and whose a thing is, were offered and not chosen: the drones take what the list says, whoever's it was,
    with what follows from taking another's as it follows today.)
  - **Losses:** drones can be destroyed, and a lost one is rebuilt aboard after a few minutes, free.
  - **A tractor beam already on a big hull** is taken off and its price paid back.
- **Mining** by a big ship: a rock is selected, the ship told to approach or keep at range, the mining lasers' slot turned on
  in Analysis mode (on a rock they always land), and the drones gather the ore.

## Terms

- **Small ship:** XS, S or M. **Big ship:** L, XL or Capital (`ships.js` `SIZES`). Today: seven L hulls, four XL, three
  Capital, and the Precursors' Dunkleosteus (L) and Arthropleura (XL).
- **The helm:** what flies a big ship from its orders.
- **An order:** one thing the helm is told to do, which it goes on doing until it is done or another replaces it.
- **Armour:** the note's word for what the game calls the **hull**. The game has shields and hull, and no third layer;
  this plan adds none. The box's red numbers are damage to the hull.
- **A pilot's own fleet carrier** ([plan-rifthelm-carriers.md](plan-rifthelm-carriers.md)) is a base that is moved by
  its own crossings, not a ship that is flown: nothing here changes it.

## What stands today

- Every ship, whatever its size, is flown the same way (`flight.js`, flight assist, `play.js`): pitch, roll, yaw and
  thrust by keys, mouse flight, a controller or touch, from the cockpit or a third-person view (`toggleView`).
- The computer's pilots fly that same model through the same controls (`combat.js`).
- The Autopilot Computer (`autopilot.js`, a size-1 module) already flies a ship by making inputs for flight assist:
  cruise assist, docking in space, docking on the ground. The helm is built the same way.
- Weapons (`combat.js` `WEAPONS`): lasers land at once; gatlings, the mass driver and the disruptor fire rounds that
  fly; missiles and torpedoes home on a lock. Mounts are fixed, gimballed or, on flagships, turrets.
- Combat mode and Analysis mode (`toggleMode`), the ~ wheel (`RADIAL`), and the Controls page's five groups
  (`settings.js` `GROUPS`: Flight, Combat and analysis, Navigation, Ship, Interface).
- Flashpoint's orbital strikes (`flashpoint/fp-strike.js`): a side's squad leader marks a point and its capital ship
  overhead sends a lance; pilots of a side in the orbit can already fly a run that a leader asks for.
- Insurance: `insurance.js` `INSURE.weekly` 0.10 of the ship's value a week; `hangar.js` `HANGAR.insureShare` 0.05 of a
  stored ship's value to move it from another system.

## How a big ship is flown

### The view
Third-person only. **Chase** keeps the camera behind the ship, turning with it. **Free-look** leaves the camera where
the pilot puts it, circling the ship. The view key (and the middle mouse button) toggles the two; dragging with the left
button turns the camera in either; the wheel zooms, from close on the hull out to *start* 40 ship lengths. There is no
cockpit view on a big ship.

### The pointer
The mouse is never locked on a big ship: it is a pointer over space.
- **Left click** on a ship, a port, a world or a marker selects it. **Left click on empty space** clears the selection.
- **Double left click on empty space:** fly that way (the direction from the ship through the point clicked).
- **Double left click on a thing:** approach it.
- **Right click** on a thing opens its orders; on empty space, the ship's own (stop, fly this way, cruise, jump).
- **Left drag:** turn the camera. **Middle click:** Chase and Free-look. **Wheel:** zoom.
- **Ctrl + left click:** lock it as a target (below).

### Orders
Each is carried out by the helm as inputs for flight assist, with the ship's own speed and turning: a big ship turns as
slowly as its hull says.

| Order | What the helm does |
|---|---|
| Fly this way | Turns onto the direction and holds the speed bar's speed |
| Approach | Flies to within *start* 500 m of the thing (a ship's length more for big things) and holds there |
| Orbit | Circles it at a distance chosen from a short list (*start* 1, 2.5, 5, 10 km), at the speed bar's speed |
| Keep at range | Holds a chosen distance, backing off or closing as it moves |
| Align | Turns onto it and holds the speed bar's speed, ready for cruise or a jump |
| Stop | Brings the ship to rest |
| Dock, Land | Asks for clearance and flies the docking as the Autopilot Computer does |
| Cruise to | Aligns, starts cruise, flies it by cruise assist and drops out at the thing |
| Jump to | Aligns on the star, charges and jumps |
| Follow | (in a wing) Keeps station on the leader |

The order in hand is shown beside the speed bar ("Orbiting Warden, 5 km").

### The speed bar
A bar at the bottom of the screen: a click or a drag sets the speed wanted, from rest to the ship's most. The throttle
keys move it; the stop key empties it. In cruise it sets cruise's speed the same way.

### The overview
A list at the right of the screen of what is in space near by: each thing's kind, name, distance and standing (the
colours scanning already uses). It can be sorted and filtered (ships, ports and worlds, markers). A click selects, a
double click approaches, a right click gives the orders. The thing selected has a small panel of its own with its
shields and hull, once scanned or locked, and the orders as buttons.

### Targets
A big ship locks several targets at once: *start* L 4, XL 6, Capital 8. A lock takes time, longer on a small or a
distant ship (*start* 2 s for a ship its own size at 5 km). One of the locked is **the active target**: the next-target
key steps through them, and a click on its mark makes it so. Weapons fire at the active target.

### Weapons and modules
- Every weapon on a big ship is a turret: it trains on the active target by itself, within the arc its place on the
  hull gives. Fixed and gimballed mounts do not exist on a big ship (item 2 of Part 6 says what becomes of those fitted).
- Weapons of a kind are one group. Groups and active modules sit in a row of numbered slots, **1 to 0**, shown above the
  speed bar. Pressing a slot's key turns it on: a weapon group fires at the active target, again and again, until it is
  turned off, the target is lost or the group cannot fire (heat, ammunition, power). A module does what it does (a
  shield cell, the pulse scanner, a mining laser, the Orbital Strike Suite).
- **Turrets and beams are worked out.** Each time a turret fires, its chance to hit comes from three things: the range
  against the weapon's own (full chance out to *start* 60% of its range, falling to nothing at *start* 130%); how fast
  the target crosses the turret's line of sight against how fast a turret of that size can follow (a huge turret cannot
  follow a fighter passing close); and the target's size (its hull's length: a big ship is easy to hit, a small one
  hard). A hit does the weapon's damage as today; a miss does none. Both are said in the damage box. A beam is drawn to
  the target on a hit, and past it on a miss.
- **Missiles and torpedoes fly** as they do today: they home on the active target, can be decoyed by flares, and hit or
  do not.
- A small ship's own shots at a big ship are real, as today. A big ship's turrets against a small ship are worked out:
  the small ship's pilot spoils them by crossing fast and close, not by leaving the path of a round.
- **Combat mode and Analysis mode** stay on their key. In Analysis mode the weapon slots are safe but the mining
  lasers', and the slots for scans come forward.

### The ~ wheel
On a big ship the wheel holds what the number keys no longer do: lights, night vision, the cloak, the cruisebreaker, and
what it holds today (the cargo hatch, the turrets' hold-fire, fuel). The landing gear is the helm's own: it goes down for
a docking and up after.

### Controls in Settings
The Controls page has two categories, each with its own keys:
- **XS/S/M Ship Controls:** today's groups Flight, Combat and analysis, Navigation and Ship, unchanged.
- **L/XL/Capital Controls:** the orders (approach, orbit, keep at range, align, stop, dock, cruise, jump), lock, unlock,
  next target, the ten slots, the speed bar's keys, Chase and Free-look, the overview, combat and analysis.
- **Interface** (the wheel, the map, chat, help, pause) is shared.
A key may be used once in each category: `1` is lights in a small ship and slot 1 in a big one.

### A controller, and touch
- **A controller:** the left stick moves the pointer (as `padnav.js` does in menus), A selects, a second press of A
  approaches or flies that way, X opens the orders, the right stick turns the camera, the triggers move the speed bar,
  the bumpers step through the locked targets, the D-pad steps along the slots and Y turns the slot on.
- **Touch:** a tap selects, a double tap approaches or flies that way, a long press opens the orders, a drag turns the
  camera, a pinch zooms; the slots and the speed bar are buttons on the screen.

### The computer's big ships
They are flown by the same helm with the same orders (approach, orbit, keep at range, align and leave) and fire the same
worked-out turrets. What a pirate raider or a navy cruiser chooses to do stays `combat.js`'s; how it moves and hits is
this plan's.

## The Orbital Strike Suite

- **The module:** "Orbital Strike Suite", an internal module of size 1, light draw, fitted only to L, XL and Capital
  hulls. *start* price 400,000 SU, tech 4.
- **Where it works:** over a world with a ground battle that an assault is joined to (`assaults.js`; Flashpoint's king
  of the hill and Dreadnought), from low orbit: *start* under 300 km.
- **Requests:** a side's leader on the ground asks for a strike on a point. The computer's squad leaders ask as they
  already do for a pilot's run (`fp-strike.js`); a player leading on the ground asks by marking the point. A ship with
  the suite, of that side or hired by it, sees each request as a marker on the world's surface and as a line in the
  overview, with the seconds it stays open (*start* 45).
- **The strike:** the pilot selects a marker and gives the order **Strike** (or presses the suite's slot with the marker
  selected). The helm turns the ship until the marker is inside its weapons' arcs and the weapons train on it; the HUD
  shows "Aligning", then "Aimed". Once aligned and aimed the ship fires by itself. On the ground the point is marked for
  the warning time strikes already have, then it lands.
- **Its strength is the ship's weapons':** from the damage a second of its turrets and beams that bear (missiles and
  torpedoes are not used). *start*: a strike of a ship with today's lance's worth is today's strike (lethal inside 6 m,
  nothing past 12 m); the circle grows with the square root of the weapons' damage, up to twice that for a Capital
  ship's full broadside. The weapons that fired are hot and cannot fire again for *start* 30 s.
- **What it costs and gives:** a strike brought by a ship takes nothing from the side's own charge, as a pilot's run
  takes none. The ship's pilot is paid by the side for each request answered (*start* 15,000 SU) and gains standing with
  it. A strike spares its own side, as on the ground. The other side's ships in the orbit see a ship that is aligning.
- **Without a battle of people:** in the single-player game a ground battle under an assault is the assault's own
  reckoning. Its side's requests still come (*start* one each 60 to 120 s while it is pressed), and each one answered
  moves the ground's share of the assault its way (*start* by what a strike is worth in `assaults.js`).

## The damage box

- **Where:** the upper right of the screen, opposite the chat box. On a big ship the overview sits under it.
- **A line:** an arrow, the amount, who, and with what.
  - Outgoing: a **cyan arrow pointing right**. Incoming: a **red arrow pointing left**.
  - The amount is **cyan** when it met shields and **red** when it met the hull (the note's armour). A hit that broke the
    shields and reached the hull is two amounts on one line.
  - A **miss, either way, is grey** text.
- **Not a flood:** a gatling fires fourteen rounds a second. Hits of one weapon group on one target within *start* half
  a second are one line, their amounts added, with their count ("×7"). The box holds the last *start* 8 lines; a line
  fades after *start* 6 s.
- **For every ship**, small ones too, with a setting on the HUD page: **Damage box: on / off**, on at first. With reduced
  motion the lines do not slide.
- It says what is known: a small ship's round that flies past its target is a miss when it has gone past, not before.

## Insurance

- The weekly premium becomes **2%** of the ship's value (`INSURE.weekly` 0.10 to 0.02).
- The share of a stored ship's value paid to move it from another system becomes **2%** (`HANGAR.insureShare` 0.05 to
  0.02); its charge by distance and mass stays.
- For every ship, at once; a pilot already insured pays the new rate from the next premium. The words in the port's
  screens that give the figures follow.

## What stops working, and what to do instead

For each of these the pull request that makes the change says "Breaks:" near its top, and its note says it in plain
words.
- **The cockpit view of an L, XL or Capital ship** is gone. A pilot in one finds the ship in Chase view, with one
  message that says so. (The owner's note: "exclusively third-person".)
- **Flying a big ship by hand** (keys, mouse flight, a stick, touch) is gone: it is flown by orders and the speed bar.
  The first time a pilot is in a big ship after the update, a short lesson shows the pointer, the orders, the speed bar
  and the slots; it can be opened again from the help.
- **Fixed and gimballed weapons on a big ship** become turrets (Part 6, item 2).
- **Keys 1 to 4 in a big ship** are slots; lights, night vision, the cloak and the cruisebreaker are on the ~ wheel.
- **A tractor beam on a big hull** is taken off and paid back; its work is the collector drones' (Part 6, items 5 and 6).
- Small ships lose nothing. Saves are read as they are: nothing in a save needs changing for a big ship to be flown the
  new way, and a save from after can be opened by the game before only as far as any newer save can.

## The parts

Each part is one pull request (or a few, where said), with its own note. A part's numbered points are its items.

### Part 1. Insurance at 2%
1. `INSURE.weekly` and `HANGAR.insureShare` to 0.02; every text and test that gives the figures.

### Part 2. The damage box
1. `damagelog.js`, without a page: what was hit, by whom, with what, how much to shields and to the hull, or a miss;
   the joining of a burst into one line; what a line reads as.
2. The box on the HUD (upper right; where it goes when the target's panel or touch buttons are there), its colours and
   arrows, the setting, reduced motion.
3. Fed from every place damage is done or a shot is spent: the player's weapons, weapons on the player, missiles,
   torpedoes, collisions (a line of their own).

### Part 3. The helm
1. `helm.js`, without a page: each order as inputs for flight assist, for a hull's own speed and turning. Fly this way,
   approach, orbit, keep at range, align, stop, follow.
2. Tested without a page for every big hull: it arrives, it holds its distance within a tenth, it does not overshoot
   into what it approaches, it stops.

### Part 4. The view, the pointer and the speed bar
1. A big ship has only the third-person view: Chase and Free-look, the drag and the zoom. **Breaks** the cockpit view.
2. The pointer: select, double click, right click and the orders' menu, on things and on empty space.
3. The speed bar and the order in hand.
4. The switch: boarding or buying a big ship puts the game in the big ships' way of playing, and a small ship puts it
   back. **Breaks** flying a big ship by hand. The first-time lesson.
5. The Controls page: "XS/S/M Ship Controls", "L/XL/Capital Controls", the shared Interface; a key once in each.

### Part 5. The overview, targets and slots
1. The overview and the selected thing's panel.
2. Locking: several targets by size, the time a lock takes, the active target.
3. The row of slots on 1 to 0; weapon groups and active modules in them; turning one on and off.
4. The ~ wheel for a big ship. **Breaks** keys 1 to 4 there.

### Part 6. Worked-out turrets
1. The chance to hit (range, crossing speed against the turret's size, the target's size), without a page, with its
   table of *start* values; its hits and misses into the damage box; the beam or the tracer drawn to match.
2. Mounts: a big ship's weapons are turrets. One that was fixed stays as it is but for the mount; one that was gimballed
   gets back the gimbal's extra price (half again) in the coin it was bought in, once, with a message. Outfitting offers
   a big ship one mount. **Breaks** fixed and gimballed mounts there.
3. Missiles and torpedoes on the active target, as today. Mining lasers on a rock always land.
4. A balance pass: a big ship against its like, against a wing of small ships, and small ships against it, so that none
   of the three is settled before it begins.
5. **Collector drones** (the owner, 2026-12-30): `collector`, an internal module of size 2, only on L, XL and Capital hulls, in
   grades E to A. *start*: reach 1.5 km at E to 6 km at A; 2 drones at E to 8 at A; a drone flies at 150 m/s and carries one
   canister, a tonne of ore or one pod. Without a page first (which drone fetches what, how long it takes), then the game.
   - **Out and back:** its slot deploys and recalls them; with Settings' "Collector drones: automatic" they go out by
     themselves when something on the list is in reach and there is room. Recalled, each comes home with what it holds.
   - **Cruise:** a drone not back aboard when the ship enters cruise is destroyed (what it held is left where it was). The
     HUD says how many are out before cruise is engaged.
   - **Lost drones** (shot, or left by cruise) are rebuilt aboard, one at a time, *start* 3 minutes each, free.
   - **The filter window,** opened from the slot (a long press, or the right button) and from the wheel: every good by name
     with a tick (and escape pods and salvage as lines of their own, being no goods), "all" and "none", and a switch
     **"Leave what is illegal here"**. The list is kept with the pilot. The drones take only what is ticked.
   - **Piracy: "Latch on to its hatch".** An order on a ship that is locked: drones fly to it and fasten on its cargo hatch;
     *start* each drone fastened for 8 s forces the hatch to fail and a share of its cargo to spill (as a hatch broken by
     fire spills it today), which the drones then gather by the filter. It is an attack: the ship and the law take it as
     one, and its guns and its friends can shoot the drones on the way. Not on a ship with its shields up past *start* a
     half: the shields are brought down first.
6. **Tractor beams and big hulls** (the owner: refunded): outfitting offers a big hull no tractor beam. One already fitted is
   taken off when the save is opened and its price paid back in the coin it was bought in, with a message that says so and
   points to the drones; the computer's big miners are fitted with drones instead. **Breaks:** a tractor beam on an L, XL or
   Capital hull.

### Part 7. Going places by order
1. Dock and Land by order: clearance, then the Autopilot Computer's own flying. A big ship needs no Autopilot Computer
   for this: the helm has it. One already fitted stays and can be sold at what it cost; outfitting stops offering it to
   big ships.
2. Cruise to, and cruise by the pointer and the speed bar; the telescope and the cruisebreaker from the wheel.
3. Jump to. Following a wing's leader.
4. **The cruisebreaker by order** (the owner, 2026-12-30): Break on a ship in cruise, from the wheel or its orders; Evade when
   one takes hold; the contest worked out from the two ships (*start*: the share of the meter a side gains each second from
   its agility against the other's, and from how near their speeds are), with the same ends as today (pulled out, slipped,
   yielded, both thrown). A big ship against a small ship's pilot who steers by hand is one side worked out and one steered.

### Part 8. The computer's big ships
1. Flown by the helm, firing worked-out turrets; what they choose stays `combat.js`'s.
2. Traffic, patrols, raids, the assaults' fleets and the story's ships that are L or larger, tried one kind at a time.

### Part 9. A controller, and touch
1. The controller's pointer, orders, speed, targets and slots.
2. Touch: taps, the long press, the drag and the pinch; the slots and the speed bar as buttons.
3. The prologue teaches a small ship; its words about controls stay right for it.

### Part 10. The Orbital Strike Suite
1. The module: only on big hulls, in outfitting, its slot.
2. Requests as markers on a world and lines in the overview; the Strike order; aligning, aiming and firing; the strike's
   strength from the weapons that bear; the heat after.
3. Single-player: the assault's requests and what an answered one does to the ground's share (`assaults.js`).
4. Flashpoint: a ship's strike arriving in a battle of people as a strike of `fp-strike.js`, asked for by the
   computer's leaders and by a player who leads; pay and standing. Marked as Flashpoint's work in its note.

### Part 11. Words and languages
1. Every new text through i18n keys, English first; the other languages in a pull request after it.
2. The help's page for big ships; the port's and outfitting's texts where a big ship differs.

**Order:** Parts 1 and 2 stand alone and can be built at once. Parts 3 to 7 follow one another and make a big ship
playable the new way; until Part 7 is in, a big ship keeps today's flying, and the switch of Part 4, item 4 is turned on
with Part 7's merge, not before. Parts 8 to 11 follow in any order.

## For the owner to decide

1. **The switch waits for Part 7** (above), so that no update leaves a big ship half flown by hand and half by orders.
   The other way is to turn it on with Part 4 and let docking, cruise and jumps be done by key for a while.
2. **Gimballed weapons on big ships:** the extra price is given back (Part 6, item 2). The other way is to leave it paid.
3. **The Autopilot Computer on big ships:** no longer needed (Part 7, item 1).
4. **The numbers of locks** (4, 6, 8) and **the suite's price and pay.**
5. **Whether a pilot may still choose the old flying for a big ship** in Settings. The notes say no ("exclusively",
   "fundamentally different"), and this plan follows them; it is asked because it takes away something that works today.
