# Rifthelm: the drydock and the sectors, what is left (plan)

What was left undone when the Drydock (PR #316) and the Sectors (PR #317) were built on 2026-12-25, asked for by the owner
the same day: "Write the plan for the items above that haven't been done yet." Part of [plan-rifthelm.md](plan-rifthelm.md).

**Status:** nothing here is built. Parts 1 to 4 can each be one PR, in any order; Part 5 is the owner's own checks. Numbers
marked *start* are starting values, to be tuned in play.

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

## Part 1. Traffic through the drydock

1. **Which mouth a ship uses** is decided once, by its hull: `Sc.mouthTakes(port.def, hull.length)`, as it is for the pilot.
   An arrival or departure whose hull does not pass goes by the drydock; a port with no drydock (an anchorage) gets no such
   traffic at all (`trafficHull` gives none for those sizes there).
2. **Arrivals** spawn round the drydock's axis as they do round the port's (800 to 3,300 m off, *start*), and are flown in with
   `Ap.dockStation(n.s, dd, ...)`; gone when through its mouth.
3. **Departures** leave from the drydock's outgoing lane (`Ap.laneOf(dd, ...)`), only when its mouth is free
   (`Ap.mouthFree(dd, ...)`), and are flown out with `Ap.departStation(n.s, dd, ...)`.
4. **Giving way:** `mouthOthers` takes the structure it is asked about (the ships within 6 km of *that* mouth), so the pilot's
   autopilot at the drydock gives way to the drydock's traffic and no longer to the port's.
5. **The controller's word:** "traffic leaving the mouth" names the drydock when it is the drydock's.
6. **A wing's guests** see the same ships (the host's game flies them: nothing new to send, the ships' places already go).
7. Tests: a Large and an X-Large arrival and departure go by the drydock and never touch a wall; a Small one by the port; no
   Large traffic at an anchorage; the pilot's autopilot holds for a departure in the drydock's mouth.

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

## Open questions for the owner

1. Should the drydock have its own controller and queue (its berths counted apart from the port's pads), or stay as now,
   the port's Large and X-Large pads?
2. Should Small and Medium ships be let into the drydock when the port's own pads are full?
3. The Precursor anchorages have no drydock: should the big ships have somewhere to dock in the Rift?
4. May a pilot rename an unclaimed system they colonise (the sector name being its "default name")?
