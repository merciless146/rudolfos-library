# Rifthelm: the drydock and the sectors, what is left (plan)

What was left undone when the Drydock (PR #316) and the Sectors (PR #317) were built on 2026-12-25, asked for by the owner
the same day: "Write the plan for the items above that haven't been done yet." Part of [plan-rifthelm.md](plan-rifthelm.md).

**Status** (2026-12-27, judged from the code in main, part by part; it replaces the line of 2026-12-25, which said only Part 8's
item 1 was built):

- **Part 1, the drydock's controller and traffic: built** (PR #321), and the save (item 0's last point; track rl, 2026-12-28:
  `save.js` `dry`, `play.js` `resume`): a ship saved docked at a drydock is docked there again, its berth held by the drydock's own
  controller. A save from before does not say; a ship only the drydock takes is put there.

- **Part 2, by hand: built** (PR #322: items 2 and 4, and item 6's test of docking and of the refusal), and the rest
  (track rl, 2026-12-28; `tests/rifthelm_drydockleft_t.js`, 5 checks, and its browser test, 8). The cues (items 1 and 6) were
  wrong for a big hull and are put right: they said "cleared to enter" to one too high for the mouth, counted the distance from its
  middle, and once its middle was through said to get in front of the mouth (`play.js` `dockCues`). A launch (item 3) goes past
  a ship that waits outside (`launchClear`: in a wing; otherwise the system's ships are placed after it). Cruise (item 5) ends 8 km or
  more off both, on the side it came from, from every side: nothing to mend.

- **Part 3, the sector name everywhere: built.** Items 1, 2 and 5 (PR #323); item 3, chat's line for the System channel, which
  names the system it is read in, and item 4, the Wing screen's "at ..." and "Your wing is at ..." (track D, `play.js`
  `placeShown`, `starMet`; `chatui.js`). The word "Sector" was found in all eight other languages wherever it is written
  (the system's name, the map's grid and card): nothing was missing. Item 6 needs nothing until a search exists.

- **Part 4, loose ends:** items 1 (PR #327), 2 and 4 (PR #333) and 3 (PR #328) built. Item 5 (the cost of a frame) goes with the
  owner's checks: it cannot be measured without a graphics card.

- **Part 5:** the owner's own checks, open.

- **Part 6, the anchorages' drydock: built** (PR #322). The rest (track rl, 2026-12-28): the faint lane (item 2; `strobes.js`
  `precLane`): the lane lights' places, in one pale green, no red; the glow runs towards the mouth on the side ships come in by,
  and outwards, dimmer, on the other; still where flashing is reduced. The Marshals' anchorage at the Maw (item 4) has a drydock of the
  powers' kind, tried now (a wanted pilot refused, an X-Large ship docked), with the same faint lane, as it shows none of the powers'
  lights either; the star map and the orrery say it has one.

- **Part 7, names of one's own: built.** The star, the worlds and moons and the port (PR #331); the belts and the colony's
  finished facilities, and the naming list's words in the other eight languages (track D: `naming.js` `facilities`, `facName`,
  `WORDS`; `port.js` `namesBlock`). A facility is a line of the colony's books, no place in space: its name heads it in the
  colony's list and shows nowhere else. An asteroid port is named for its field, which the game knew only once it had
  been there in the session; it is worked out now (track rl, 2026-12-28: `naming.js` `fieldPort`), so it can be named from anywhere.

- **Part 8, where drydocks are: built** (PRs #319 and #330), the 5% lift to the port's trade too (item 3; track D:
  `colonies.js` `tradeLift`, `FAC.drydock.trade`, in place of the little wealth it gave; it counts for a drydock built alongside
  the port as well, which gave nothing before; the colony's card has a Trade line that says so).

- **Part 9, carriers and construction ships:** the pads, their controller, landing by hand and by autopilot, and the carrier as a
  solid are built for the carrier (PRs #335 to #337), a wing's guests on the host's carrier too (PR #362). Docking at a
  constructor ship in the game and its build screen (item 5) are built (track D: `play.js` `siteAsk`, `siteStep`, `siteAboard`,
  `openBuild`; `port.js` `openBuild`). The constructor as a solid, its pads shared among a wing's pilots (item 4) and the decks'
  edge lights (item 6) are built (track rl, 2026-12-28: "Built since" under Part 9); who may dock at another pilot's carrier
  (item 7) is built with the carriers (track C, plan-rifthelm-carriers.md). Nothing is left of this part.

- **Part 10, the Rift as a way across: built** (PRs #329 and #334), the list of the black holes within reach too (track D:
  `travel.js` `holesNear`, `map.js` `holesPanel`, the map's Holes button with the phaser).

Part 5 is the owner's own checks. Numbers marked *start* are starting values, to be tuned in play. The owner's
decisions of 2026-12-25 are in (see "Decided" at the end).

## What the game has already

- **The drydock** (`scene.js` `DRYDOCK`, `drydockOf`, `mouthTakes`; `play.js` `dd`, `dockAt`, `needsDry`): a hall 1.75 km to
  the side of every space port but the Precursor anchorage, its mouth (560 m by 320 m) looking away from the port. A pilot's
  hull that does not pass the port's own mouth is cleared to it, flown there by the autopilot, docked there with the port's
  services, and launched from it. It carries a port's mouth lights and lane lights, is solid, and is in the navigation list.
- **Traffic** (`traffic.js`, `play.js` `trafficEvent`, `trafficHull`, `mouthOthers`; `autopilot.js` `dockStation`,
  `departStation`, `laneOf`, `mouthFree`): the controller's arrivals and departures are flown as ships near the pilot, each
  by its pad's size. All of them, the Large and X-Large too, fly to and from the port's own mouth, which those hulls do not
  fit: they are flown through its wall.
- **Sectors** (`sectors.js`): 144 named cubes of 100 pc; the map's Grid button; an unclaimed system shown as
  "Canis Sector 4512-0731-9980" by writing that name in place of the generated one where text is drawn (`show`), in the
  ship's messages, the HUD, the navigation list, the telescope, the star map and the orrery. A save keeps the generated names.
- **Where the generated name still shows:** the port screens (`port.js`, built as HTML: 4 places set it, 55 use names), which a
  pilot sees in an unclaimed system only at a colony of their own or a lone outpost; chat (`chat.js`, `chatui.js`); what a
  wing's pilots are told of each other's whereabouts (`wing.js`).

## Part 1. The drydock's own controller, and its traffic

The owner, 2026-12-25: "Yes, the drydock has separate air-traffic control since the ships docking there are in different
weight-classes." And of Small and Medium ships using it when the port is full: "No, it may be in proximity to the starport but
it's a separate structure."

0. **A controller of its own** (`traffic.js` `make`): the drydock's berths (its port's Large and X-Large counts today:
   `STATION_PADS`, moved to a `DRYDOCK_PADS` table by the port's class) are held and queued by the drydock's controller, with
   its own queue, its own five-minute window and its own arrivals and departures. The port's controller keeps Small and Medium
   pads only. `game.atc` holds both, keyed `orbital` and `drydock`.
   - **Asking:** N within 10 km asks the controller of the structure the hull fits: the drydock's for a hull the port's mouth
     does not take, the port's otherwise. The answer is in that controller's name ("... Halo Drydock: clearance granted,
     berth 3").
   - **Never the other's:** a Small or Medium ship is never given a berth in the drydock, however full the port (it queues at
     the port); a Large or X-Large ship is never given a pad at the port. Today a small ship can be handed a larger pad when
     its own size is full (`allowed`): at a space port that stops at Medium.
   - **Docked:** a ship docked at the drydock is docked at its port (the same screens, storage and contacts), but holds a
     berth of the drydock's controller, and is released by it on launch.
   - **The save:** a ship saved docked at a drydock comes back docked there (`dockedAt` goes into the save).

1. **Which mouth a ship uses** follows from which controller sent it: the drydock's arrivals and departures are Large and
   X-Large hulls and use the drydock; the port's are Small and Medium and use the port.
2. **Arrivals** spawn round the drydock's axis as they do round the port's (800 to 3,300 m off, *start*), and are flown in with
   `Ap.dockStation(n.s, dd, ...)`; gone when through its mouth.
3. **Departures** leave from the drydock's outgoing lane (`Ap.laneOf(dd, ...)`), only when its mouth is free
   (`Ap.mouthFree(dd, ...)`), and are flown out with `Ap.departStation(n.s, dd, ...)`.
4. **Giving way:** `mouthOthers` takes the structure it is asked about (the ships within 6 km of *that* mouth), so the pilot's
   autopilot at the drydock gives way to the drydock's traffic and no longer to the port's.
5. **The controller's word:** "traffic leaving the mouth" names the drydock when it is the drydock's.
6. **A wing's guests** see the same ships (the host's game flies them: nothing new to send, the ships' places already go).
7. Tests: the two controllers' pads and queues are apart (a full port does not send a small ship to the drydock, nor the
   other way); a Large and an X-Large arrival and departure go by the drydock and never touch a wall; a Small one by the
   port; the pilot's autopilot holds for a departure in the drydock's mouth; a save docked at the drydock.

## Part 2. Docking at the drydock by hand

1. **The target card's cues** (`dockCues`) for the drydock: distance off its axis, nose, speed, "get in front of the mouth",
   as for a port, with the mouth's own size. (They work from the structure targeted today; this checks them against a
   700 m hull, whose centre must be well back from the mouth plane.)
2. **Where a big hull is "through":** today a ship is docked when its *centre* crosses the mouth's plane. For an 800 m hull
   that is with half its length still outside. Dock when the centre is a quarter of the hull's length inside (*start*), for
   the drydock only, so it looks like a ship going in.
3. **Launching:** a big hull is put its own half-length clear of the mouth (done); check that a ship launched while another
   waits outside is not put inside it.
4. **Refusals said in the drydock's name** (too fast, nose off the axis): the message says "the drydock" there.
5. **The approach by cruise:** with the drydock as the navigation target, cruise drops out at the port's lock edge on the
   drydock's side; check from each side that the ship is not dropped into the port or the drydock.
6. Tests, in the browser with the keys, not the autopilot: an X-Large hull flown in by hand docks; too fast is refused and
   bounced without a wall hit; the cues read right at three places.

## Part 3. The sector name everywhere

1. **Port screens:** pass what `port.js` writes through `RiftSectors.show` at one place, where the finished HTML's *text* is
   set, not through `esc` (which also writes attributes that are used as keys, and must keep the generated names). The way:
   after `render()`, walk the screen's text nodes once and rewrite those that change. Covers a colony's screens in an
   unclaimed system and a lone outpost's.
2. **A colony's and an outpost's own names** ("Vesh c Outpost") follow from item 1, as they are text.
3. **Chat:** the system a pilot is in, where chat shows it, by the sector name; what pilots type is never rewritten.
4. **A wing:** "your wing's host jumped to ..." and the like already pass through the ship's messages; check each, and
   send nothing new (both games work with the generated names and show the sector's).
5. **The word "Sector"** in the other eight languages, in the system's name and on the map (`travelwords.js`); the genus
   stays as it is in all of them.
6. **Typing a name:** nowhere in the game is a system found by typing its name today. If a search comes, it must take
   both names.
7. Tests: a colony's port screens in an unclaimed system show no generated name; its `data-` attributes still hold them;
   chat's place line; the word in Japanese.

## Part 4. Loose ends

1. **An asteroid port's drydock** stands in the same field as the port. Clear the field's rocks from a ball round the
   drydock and from its approach (out to its last lane light), as is done for the port.
2. **The drydock on the orrery and the map's card:** the port's line says "with a drydock"; no marker of its own.
3. **Its icon in the navigation list:** a port's icon with a bar under it (`navicons.js`), and its words "Drydock · L and XL".
4. **Capital ships:** unchanged (a heavy landing field); the controller's refusal names the nearest one in the system.
5. **Cost:** time a frame by a port with and without its drydock (its mesh and 16 more lamps), on the low-power settings;
   and the name getter's cost in the game itself, where the heavy test showed about 5% (`docs/plan-rifthelm-perf.md`'s way
   of measuring).

## Part 5. The owner's checks (on a real computer)

- Dock an X-Large ship at a drydock with the autopilot, and by hand; launch again.
- Look at a port and its drydock from a few kilometres: the two sets of lane lights, by day and in a world's shadow.
- An asteroid port's drydock: is it clear of rocks?
- The map's Grid at three distances; an unclaimed system's name on the HUD, the map and the orrery; is the name too long
  anywhere (the navigation list's tabs, the target card)?
- A save made before the sectors: its surveys and landings in unclaimed systems are still there.

## Part 6. The anchorages' drydock

The owner, 2026-12-25: "The Anchorage will have a Drydock constructed nearby."

1. **A Precursor anchorage gets a drydock** (`scene.js` `hasDrydock`): placed as any port's, 1.75 km to its side, mouth away.
2. **In the Precursors' style:** cut, not assembled, as the anchorage is (six-sided hall, stepped stelae for gantries, no
   radiators or pods), with their stone, circuits and lights (`render.js`'s `prec` look) and none of the powers' running
   lights or lane lights: the anchorage shows none today. To decide in the build: a faint lane of their own glow in place of
   the red and green, so a pilot can still tell the way in.
3. **Its controller** (Part 1): berths for Large and X-Large (2 and 1, *start*: an anchorage is a small outpost).
4. **The Marshals' anchorage at the Maw** has one too, with the Marshals' refusals as the port gives them.
5. Tests: an anchorage's scene has a drydock; an X-Large ship docks there; its look is the Precursors' (no red or green lamps).

## Part 7. Names of one's own: ports, stars, worlds

The owner, 2026-12-25: "Yes, colonizing pilots may name/rename their owned ports, stars, planets, etc so long as the name is
not already taken or profane in nature. A random name generator function will be added to the name-changing interface."

Today a pilot may name only a living world or a ruin they discovered first (`explore.js` `rename`: 2 to 24 letters, digits,
spaces, apostrophes, hyphens), and their carrier (`carriers.js`).

1. **What may be named:** in a system where the pilot has a colony (`colonies.js`: any stage from a finished port on): the
   star (so the system), each of its worlds and moons, its belts, and each port and facility of the pilot's own. The names
   already allowed (first discoveries, the carrier) stay.
2. **Whose name it is:** the name is the pilot's record (`P.explore.names`, keyed by the generated names as now, with new keys
   for a star and a port), shown through the same place the sector name is (`sectors.js` `show`: a pilot's name for a star
   comes before its sector name, and its worlds follow it: "Haven b" unless the world has a name of its own). A save and the
   world's seeds keep the generated names.
3. **Not already taken:** against the galaxy's own names in the pilot's game (the generated name of any star within 50 pc,
   *start*, the powers', their capitals', the clusters', the sectors' genera, "The Maw"), against the pilot's other names, and,
   in a shared galaxy, against other pilots' names (`save.js`'s shared records, where first discoveries already go:
   `X.taken`). Compared without case, accents or spacing.
4. **Not profane:** the chat's filter (`chat.js` `marks`, `chatwords.js`, in every language it knows, with its look-alike
   letters): a name it would hide is refused, whatever the pilot's own chat setting.
5. **The interface:** where naming is done now (a port's cartographers), and on the pilot's own port's screen: a list of what
   may be named, each with its present name, a box, **Random** and **Keep**. Random offers a name made by the galaxy's own
   name maker (`galaxy.js` `starName`, seeded by the clock), already checked against items 3 and 4, a new one each press.
   Clearing the box gives the default back (the sector name, or the generated one).
6. **Others see it:** in a shared galaxy the name goes with the shared records, and other pilots see it on the map and on
   arrival (as first discoveries are shared).
7. Tests: naming a star renames its worlds on the HUD and the map; a taken name and a profane one are refused (in two
   languages, and with look-alike letters); Random never offers a refused name in 500 tries; the default comes back; a save
   round trip; a name does not change a world's orbit.

## Part 8. Where drydocks are: by population, and built by pilots

The owner, 2026-12-25: "Drydocks will only appear in systems with a sufficient population count by default, or as a separately
constructed assets by pilots in their colonies. If constructed by players, it will be required to be built either on an existing
starport or alongside it simultaneously during initial construction."

1. **By default, by population** (built, PR #319: `scene.js` `drydockBy`, `DRY.pop`): a port has a drydock in a system of
   100,000 people or more (*start*). Capitals, system ports, colony ports and asteroid ports pass; small outposts do not. A
   pilot's own colony has none until item 2.
2. **A colony facility, "Drydock"** (`colonies.js` `FAC`): in orbit, tier 2, 4,000 t (*start*: more than an industrial yard,
   less than a surface port), with the usual haulage and season. It may be ordered only:
   - **on an existing starport:** the colony's space port is built and open (any class: outpost, colony port, asteroid port
     and up); or
   - **alongside it:** in the colony's first order, with the port itself; the two are built together, the drydock's tonnes
     added to the port's, and both open the same day. A drydock is never built alone, before or without a space port, and never
     for a colony whose only port is on the ground.
   One to a space port.
3. **What it gives:** the drydock in the scene (`port.drydock`, which `play.js` already passes to `drydockBy`), its controller
   and berths (Part 1; 2 Large and 1 X-Large, *start*, more with the port's class), and so Large and X-Large ships at the
   pilot's colony: their own, and the traffic's, which brings the port's market its big freighters (a small lift to the
   port's trade, *start* +5%).
4. **Shown:** on the colony's screen with the other facilities; on the map's card ("with a drydock"); on the orrery.
5. **If the port is lost** (a syndicate, a front), its drydock goes with it.
6. **The Precursor anchorages** (Part 6) get theirs whatever the head count: it is the Precursors' own.
7. Tests: the facility cannot be ordered without a space port, can be with one and in the first order; built, the scene has
   the drydock and an X-Large ship docks; a save round trip; a colony with only a surface port is refused.

## Part 9. Carriers and construction ships take the big ships

The owner, 2026-12-25: "Player-owned carriers and construction ships will be able to dock large or XL ships on their main pads,
with auxiliary pad access for Medium ships and below."

Today a pilot goes aboard their own carrier within 3 km of it (`carriers.js` `PARK.board`, N), with no pads, and a
constructor ship (`meshes.js` `constructorShip`, 600 m) cannot be docked at; the carriers plan's Part 3 has "its model, pads and
docking" still to build ([plan-rifthelm-carriers.md](plan-rifthelm-carriers.md)).

1. **Main pads:** on the carrier's deck, two (*start*), each taking a Large or an X-Large hull. On a constructor ship, one.
2. **Auxiliary pads:** four on a carrier, two on a constructor ship (*start*), in the deck's sides, for Medium ships and
   smaller. A Medium or smaller ship is given an auxiliary pad and never a main one; a Large or X-Large ship a main pad and
   never an auxiliary one. Capital ships, none.
3. **Docking** is by pad, as at a surface port (`landing.js`'s touch-down on a ring: slow, level, inside it), not through a
   mouth: these are decks. With the autopilot: flown to the pad given.
4. **A controller** of the carrier's own (`traffic.js` `make`, with these pads): N within 10 km (or within reach, as now) asks
   it; the pilot's own ship always has a pad kept; a wing's guests take the others.
5. **Aboard:** as now for a carrier (its services, hold, hangar). Aboard a constructor ship: the colony's build screen
   (deliveries to the build straight from the ship's hold, with no fall to a surface site).
6. **Lights:** pad rings lit by size, green for free and red for taken; the deck's edge marked with the lane lights' two
   faces on the approach side.
7. **Other pilots' carriers** (a shared galaxy): their owner decides who may dock (the wing, anyone, no one).
8. Tests: an X-Large ship is given a main pad and a Small one an auxiliary pad, on each; never the other's; a full deck
   queues; docking by autopilot on each; a save docked aboard.

**Built** (2026-12-26, the first stage): the pads of both decks (`meshes.js` `DECK`, on the models), their controller
(`traffic.js` `DECK_PADS`: mains for Large and X-Large, auxiliary pads for Medium and smaller, never the other's, none for a
capital ship, no traffic of its own, a pad kept for the owner), where a pad is and when a ship is down on it (`carriers.js`
`padAt`, `touch`), and on the pilot's carrier in the game: N within 10 km for a pad, flown down by hand, lifted off from the pad,
the pads' lamps. **The carrier's design** (the owner, 2026-12-26: "the carriers should have a pontoon-style construction which the cargo containers
fit between inside of a lattice of trusses instead of a barge-style hull. The carrier should also have the pads on both sides, not
just the top, so as to appear almost symmetrical except for the comms arrays and the bridge. This should allow the carrier to keep
its 2 XL (able to dock L and XL ships) pads while having 8 M (able to dock M, S, and XS ships) pads"): built so; item 1's "two on
the deck" and item 2's "four" are now one main and four auxiliary pads on each of its two faces.
And (the owner, later that day): "Have the Medium landing pads lined-up along the pontoons on the sides, then shift the bridge back
so that it's slightly behind the engines. Move the large pads back so that they are directly in front of the bridge (top-side) and
the comms array (bottom-side). The cargo containers will occupy the front of the ship in the open space left. The space forward of
the XL pads and the tips of the pontoons will be where the cargo containers go.": built so.

**Built next** (the second stage): the autopilot's deck landing (`autopilot.js` `dockDeck`), and the carrier as a solid
(`carriers.js` `SOLID`, `hit`). **Built last** (item 5, track D): docking at a constructor ship in the game, and its build screen. N within
10 km of a colony's constructor asks its controller for a pad (the mooring for a Large or an X-Large hull, an auxiliary pad for a
smaller one, none for a capital ship); set down by hand, or by the autopilot with N again, the ship is moored and the build's own
screen opens (what the build needs, has, and what the hold has of it; Hand over; Cast off), over a site on the ground too, where
the constructor turns with the world. The old way stays: within 3 km and under 60 m/s N hands over without setting down.

**Built since** (track rl, 2026-12-28; `tests/rifthelm_constructorsolid_t.js`, 9 checks, and its browser test, 8;
`tests/rifthelm_constructorwing_browser_t.js`, 7, two pages through the relay):
- **The constructor is solid** (`carriers.js` `SOLID.constructor`, `BEAMS`, `hit`; `play.js` `update`): a hull that flies into it is
  stopped, and a hard meeting is a crash, by the speed against the constructor's own (over a site on the ground it turns with the
  world). Most of it is open framework, so what is open to the eye stays open: its beams are lines with a thickness, and a small
  ship can pass between its rings and its mooring. The autopilot was flown to each pad from all round it and never touches it.
- **Its pads in a wing** (`play.js` `siteOfHost`, `siteHeard`, `wingSiteTell`): a guest sees the constructor of the host's colony,
  which was drawn in the host's game only, asks it for a pad and is moored; each pad is held by one of the wing at a time, and the
  build's progress is told as it goes on. *Chosen:* whoever asks first has the one mooring (no pad is kept for the host, who would
  else keep it from the wing for as long as they flew a big ship); and a guest hands nothing over: goods given from one pilot to
  another's build is a thing for the owner to ask for, as trading with another pilot's carrier is.
- **The edge lights** (`carriers.js` `edgeLights`, `play.js` `edgeLamps`): along both edges of the constructor's platform, and its
  mooring's rail: green to a ship on the side the pads are come to from, red to one on the wrong side. A carrier has pads on both
  faces, so there is no wrong side of it: each face's edge shows green to its own side, and nothing to the other.
- Seen on the way, not changed: in the constructor's model the struts between its two rings stand a twelfth of a turn off the
  rings' corners, a few metres clear of them (`meshes.js` `constructorShip`: `V` against `torus`). The solid follows the model.

## Part 10. The Rift as a way across the galaxy

The owner, 2026-12-25, asked whether black hole travel to and from the Rift works and how fast it makes crossing the main
galaxy; told that the Rift is entered and left only at the Maw, so that it shortens nothing, and that the missing piece is a
way out other than the Maw: "Yes, that's the intention."

Today (`play.js` `requestPhase`, `phaseOut`; `galaxy.js` `toRift`, `fromRift`): with an alien dimensional phaser, the Maw
leads to the Rift's Maw and back, a day each way and no fuel; any other black hole throws the ship to a random star of the
galaxy it is in. The Rift is the galaxy turned over at three quarters of its width, with half its stars. About 1 star in 600 is
a black hole (some 6,400 in the galaxy, half of them in the Rift too); the nearest is 4 pc off near the centre, 18 pc far out.

1. **Every black hole crosses over, to the matching place.** A black hole in the galaxy leads to the Rift, to the star nearest
   the same place there (`toRift`); one in the Rift leads to the galaxy, to the star nearest the matching place (`fromRift`).
   The Maw is the one case of this already. No more random throws: where a wormhole leads can be known before it is taken.
   A day, no fuel, the phaser, as now.
2. **The map shows it:** a black hole's card names where it leads ("to the Rift: Htevak, 91 pc from the Maw"); with the
   phaser fitted, black holes are marked on the map in both galaxies.
3. **How much it shortens.** By item 1 alone the gain is only the Rift's size: a trip of 400 pc is 300 pc in the Rift, a
   quarter less, less two days for the crossings and the detours to a black hole at each end, through space where everything
   attacks. For it to be worth taking, travel in the Rift must itself be quicker. To choose (see the question below):
   - **(a) The phaser carries a jump further in the Rift:** jump range times 3 (*start*) there, fuel as for the shorter jump.
     A 400 pc trip of 67 jumps becomes about 17 in the Rift, plus 2 crossings. Simple, and every Rift trip gains.
   - **(b) Black hole to black hole:** in the Rift a ship phases from one black hole straight to another within 60 pc
     (*start*), a day each. A 400 pc trip is about 5 phases in the Rift, plus 2 crossings: a week instead of two months.
     The fastest, and it makes the black holes the Rift's lanes.
   - **(c) A smaller Rift:** `RIFT_SCALE` from 0.75 to 0.25. Changes every place in the Rift, and with it every save there.
     Not advised.
4. **Routes** (`travel.js` `route`): with the phaser fitted, a route may go through the Rift when that is fewer jumps (or less
   fuel), drawn on the map in the Rift's colour, the crossings marked. Never without the phaser; and a setting to forbid it.
5. **The danger stays:** the Rift's ships attack on sight, and there is nothing there but the anchorages (and, Part 6, their
   drydocks). The shortcut is for a ship that can fight or run.
6. **Arriving** from a wormhole is in normal space, well out from the black hole (as now), not in cruise.
7. Tests: a black hole leads to the same star every time, and its match leads back to within a few parsecs; the Maw as now;
   a trip across by the Rift takes fewer days than by the lanes; no route through the Rift without the phaser.

**Decided** (the owner, 2026-12-26): "Both." **Built** (items 1, 2, 3(a), 3(b), 6): `travel.js` `WORM`, `across`, `phaseLane`,
`rangeIn`; in the Rift a phase lane is plotted as a route from one black hole to another (the map, Enter) and taken by phasing
there. **Built later** (item 4): `travel.js` `riftRoute`, `nearestHole`, `betterRoute`: with the phaser, a route of 8 jumps or more is
also tried by way of the Rift and taken when it is fewer legs (or less fuel); between the two galaxies it is the only route; the
setting "Routes through the Rift (with a phaser)" forbids it. **Built last** (the list of the black holes within reach, track D):
with the phaser the star map's Holes button lists the black holes within `WORM.reach` (60 pc) of the ship, the ten nearest, each
with its distance, how it is reached (one phase from a black hole of the Rift, else about so many jumps) and the star its wormhole
leads to; a line picks it on the map, and Route plots to it. The nearest are listed, not the farthest: near the centre thousands
lie within reach, and finding the farthest means reading every star within 60 pc. To choose later, if wanted: the list ordered
toward a destination picked.

## Decided (the owner, 2026-12-25)

1. **The drydock has its own traffic control**, its ships being of other weight classes (Part 1, item 0).
2. **Small and Medium ships are not let into the drydock** when the port is full: it is a separate structure (Part 1, item 0).
3. **The anchorages get a drydock** nearby (Part 6).
4. **Colonising pilots may name and rename what they own** (ports, stars, planets and the rest), unless the name is taken or
   profane; the naming interface gets a random name generator (Part 7).
5. **Drydocks stand by default only where a system has enough people**, or are built by pilots in their colonies (Part 8).
6. **A pilot's drydock is built on an existing starport, or alongside it in the first construction** (Part 8, item 2).
7. **Carriers and construction ships take Large and X-Large ships on their main pads, and Medium ships and smaller on
   auxiliary pads** (Part 9).
8. **The Rift is meant as a way across the galaxy:** black holes are to lead between the two at matching places (Part 10).
9. **Both ways of making the Rift quicker** (2026-12-26): the longer jumps there, and black hole to black hole (Part 10).
