# Rifthelm: cruise as its own space, wakes and the cruisebreaker (plan)

Cruise becomes a space of its own, ships leave wakes that can be followed, and a new module pulls another ship out of
cruise through a contest between the two pilots. Asked for by the owner on 2026-12-22, in four pages of handwritten
notes, copied out below word for word. Part of [plan-rifthelm.md](plan-rifthelm.md).

**Status:** planned (2026-12-22), not built. Numbers marked *start* are starting values, to be tuned in play. Lines
marked *chosen* are this plan's own, where the notes leave something open: each is for the owner to overrule.

## The owner's notes

1. "Cruise is a different instance from normal space."
2. "Ships in cruise can directly see eachother if their speeds are similar within a certain range, and targeting another
   cruising ship shows their location on the orrery map. They cannot directly see or target ships in normal space."
3. "If a targeted ship drops from cruise to normal space, it leaves a "Low Wake" that can be Nav-targeted. Arriving at
   the low wake in cruise drops the ship targeting it at the same location the target ship dropped."
4. "Ships jumping from normal space or cruise to a different star system leave a "High Wake" at the point they jumped
   from. High wakes show the other ship's destination system on the galaxy map when targeted.*"
5. "High and low wakes last for 2 minutes, unless the player leaving the system results in zero player pilots being
   present in the system, which causes the wake to either not appear or disappear immediately."
6. "* High and low wakes when targeted do not immediately open the map, but do provide a notification/prompt to open the
   galaxy map or orrery respectively. If the player opens the galmap or the orrery at that time, the target's
   location/destination is highlighted."
7. "An optional internal module called a "cruisebreaker" can be used on cruising ships that are within range, within
   line-of-sight, and going at a similar or lower speed."
8. "When the conditions are met, the ship using its cruisebreaker can target the ship it is looking at and start a
   two-sided minigame, with the offending ship trying to center its crosshair on the defending ship's location, and the
   defending ship trying to avoid the attacker's crosshair alignment, which shows as a red pulsing one over their own
   HUD. The minigame also displays a tug-of-war style meter for both pilots. If the defender wins, the attacker drops
   out of cruise alone + the defender remains in cruise. Both ships drop to norm space if ATKR wins."

## What the game has already

- **Cruise** (`scene.js` `CRUISE`, `cruiseStep`, `dropOut`; `play.js`): a 3-second charge, then flight along the nose
  at a speed limited by the nearest surface (2 km/s up to 200 c). Mass locks hold a ship out of it (`masslock.js`), and
  so do hostile ships within 5 km. Above 300 km/s, leaving it is an emergency drop.
  - **It is not a space of its own.** The ships of normal space stay where they are while you cruise past them.
  - **Only the players cruise.** The computer's ships fly in normal space and leave a system by jumping ("… jumped out
    to hyperspace"). None is ever met in cruise.
- **Targets:** a ship target (`game.tgt`) and a navigation target (`game.nav`, from `navList()`: bodies, ports, sites).
- **The maps** (`map.js`, `orrery.js`): the Galaxy and Orrery tabs of one screen (G; Tab or O switches).
- **Optional internal modules** (`outfit.js`, `cat: 'internal'`): the Autopilot Computer is one.
- **Other pilots** (`net.js`, `wing.js`): a wing of up to four in the host's galaxy. The host's game decides; each guest
  sends its own ship. A guest may roam to another system, which their own game then keeps.
- **Nothing like a wake or an interdiction exists.**

## What this plan chooses where the notes are silent

- **The computer's ships take part.** Without them a pilot alone would meet no one in cruise, see no wake and have no
  use for the module. So traffic, patrols, pirates and bounty targets cruise, leave wakes and (some) carry
  cruisebreakers. Part 2 is this, and it is the largest part.
- **"Similar speed" is a ratio.** Cruise speeds run from 2 km/s to 200 c, so a difference in km/s would mean nothing.
  Two ships see each other when the faster is no more than 3 times the slower (*start*), and within sensor reach.
- **Following a high wake** brings you out beside the ship you followed, if you jump within the wake's 2 minutes.
- **A cruisebreaker used on a lawful ship is a crime** where there is law, as firing on it would be.
- **A wing's own pilots can use it on each other.** It only drops a ship out of cruise; what follows is as today.

## Part 1. Cruise is its own space

1. A ship is in **normal space** or in **cruise**, never both. Entering cruise (after its charge) takes it out of the
   one and into the other; dropping out does the reverse.
2. **In cruise you see:** the stars, bodies, rings and ports as today, and other cruising ships (item 4).
3. **In cruise you do not see, and cannot target:** ships, shots, canisters, wrecks and rocks of normal space. They do
   not see or target you. A ship target held when cruise begins is let go, with a line saying so.
   - Mass locks and the hostile-ships rule still decide whether cruise can *begin*, as today.
   - Rings, surfaces and ports still stop cruise, as today: they are places, not ships.
4. **Other cruising ships** are seen when both hold:
   - within sensor reach (*start*: 30 seconds of flight at your own speed, never less than 500 km);
   - speeds similar: the faster no more than 3 times the slower (*start*).
5. **A cruising ship in sight** is drawn as its hull with a drive trail, has a HUD marker with its name and speed, and
   can be targeted with the ship-target keys.
   - One out of the speed band but within reach shows as a faint, unnamed streak that cannot be targeted. It tells
     you someone is there, and whether to speed up or slow down to see them.
6. **Targeting a cruising ship** gives the prompt "Shown in the orrery (O)". Opening the orrery while it is targeted
   highlights where it is, with its heading. The map does not open by itself.
7. **The scanner** in cruise lists cruising ships only.
8. Tests: a normal-space ship is neither drawn nor targetable from cruise, and the reverse; two cruising ships at
   2.9 times and 3.1 times each other's speed; the streak; the orrery's highlight.

## Part 2. The computer's ships cruise

9. A system's ships gain a third state beside "in normal space" and "gone": **cruising** between two places.
   - **Traffic** (`traffic.js`) leaves a port, cruises to another port, a world or the jump point, and arrives.
   - **Patrols** cruise a round of the system's ports. **Pirates** wait in cruise along the lanes between ports.
   - **Bounty targets and missions' ships** that run cruise away instead of always jumping (*start*: half the time).
10. A cruising computer's ship is a point with a course and a speed (the same `cruiseLimit` a player has), not a
    flown hull, until it drops near a player. This keeps the cost of a busy system small.
11. Their numbers follow the system as today's do (its ports, its law, its wars): *start* 2 to 8 cruising at once.
12. They follow Part 1's rules of sight exactly as players do.
13. Tests: a trader seen leaving a port is met again in cruise on its course and seen to arrive; counts by system;
    the frame cost of 8 cruising ships (the bench).

## Part 3. Low wakes

14. **A ship you have targeted that drops out of cruise leaves a low wake** where it dropped: a marker in cruise, and
    an entry in the navigation targets ("Low wake: <ship>").
    - The prompt reads "Low wake. Shown in the orrery (O)", and the orrery highlights it while it is targeted.
15. **Arriving at it in cruise with it as your navigation target drops you where that ship dropped** (*start*: within
    2 km of the point, facing it), in normal space, with whatever is there.
    - Cruise assist (the Autopilot Computer) flies to it as to any navigation target.
16. **It lasts 2 minutes** from the drop, with its time left shown beside its name, then fades.
17. Only a *targeted* ship's drop leaves one for you. Another pilot who had it targeted gets their own.
18. Tests: the wake appears only for a targeted ship; arriving puts the two within 2 km; it is gone at 2 minutes.

## Part 4. High wakes

19. **A ship that jumps to another system leaves a high wake** where it jumped from, whether it jumped from normal
    space or from cruise. It is seen from whichever of the two you are in.
20. **Targeting it** gives the prompt "High wake: bound for <system>. Shown in the galaxy map (G)". Opening the galaxy
    map while it is targeted highlights the destination. The map does not open by itself.
    - If the destination is within your jump range, the map's panel offers the jump as for any star.
21. *Chosen:* **jumping there while the wake still stands brings you out within 20 km of where that ship arrived**
    (*start*). After it has faded, you arrive at the system's usual point.
22. **It lasts 2 minutes,** as a low wake does.
23. **No players, no wakes** (note 5). A system that no player is in keeps none:
    - a wake left by the last player to leave never appears;
    - wakes standing when the last player leaves are removed at once.
    - Alone, this means your own wakes are never seen by anyone, and the computer's ships' wakes are gone when you
      leave. In a wing it decides what the pilots left behind can follow.
24. Tests: a wake from normal space and one from cruise; the prompt and the map's highlight; arrival beside the ship
    inside 2 minutes and at the usual point after; the last-player rule, both ways.

## Part 5. The cruisebreaker

25. **An optional internal module** (`outfit.js`, `cat: 'internal'`), sold where the Autopilot Computer is.
    *Start:* sizes 1 to 3, grades C to A; price 18,000 for a size 1 grade C; power draw 0.4.
    - A better grade reaches farther and pulls harder (items 26 and 31). A bigger one is needed for bigger prey:
      a size 1 holds ships up to M, a size 2 up to L, a size 3 any (*start*).
26. **It can be used on a cruising ship when all of these hold** (note 7), shown as three lights beside the target:
    - **in range:** within 8 seconds of flight at your own speed for grade C, 12 for A (*start*);
    - **in line of sight:** no body or ring between the two;
    - **similar or lower speed:** the target is going no more than 1.25 times your speed (*start*).
27. With the three lit and the ship targeted **and within 30° of your nose**, the module's key starts the contest
    (*start*: a key of its own, free today and rebindable; a button on the radial menu and on touch).
28. Using it on a ship that is not hostile or wanted, in a system with law, is a crime: *chosen*, the same as an
    assault on that ship. In lawless space it is nothing.
29. Tests: each of the three conditions alone unlit; the size rule; the crime and where it is none.

## Part 6. The contest

30. **Both pilots are told at once** and stay in cruise while it runs. Their throttles are held; they steer freely.
    - **The attacker** sees the defender's marker and a ring in the middle of the HUD: keep the marker in the ring.
    - **The defender** sees the attacker's aim as a **red pulsing crosshair** over their own HUD, drifting towards the
      centre as the attacker lines up: steer so that it slides away.
    - **Both** see one tug-of-war meter, a bar with a mark that starts in the middle.
31. **The meter** (*start*):
    - the mark moves towards the attacker's end while the defender is within 6° of the attacker's nose, and towards
      the defender's end while it is not;
    - a grade A cruisebreaker pulls 30% faster than a grade C. A heavier defender is harder to hold: each class of
      size above the attacker's slows the attacker's pull by 15%;
    - evenly matched and held, the attacker wins in 8 seconds; fully evaded, the defender wins in 8;
    - after 25 seconds without a winner, the defender wins.
32. **The defender wins:** the attacker drops out of cruise alone, as an emergency drop, and its cruisebreaker rests
    for 60 seconds. The defender stays in cruise.
33. **The attacker wins:** both drop to normal space, the defender 3 to 5 km ahead of the attacker (*start*).
    - The defender's drive rests 10 seconds before cruise or a jump can charge, then charges as usual. Mass locks
      apply as they always do.
    - Each leaves a low wake for anyone who had it targeted.
34. **Giving in:** *chosen*, the defender may cut the throttle to zero to yield. Both drop as in item 33 without the
    emergency drop's wear on the defender.
35. **The computer's pilots** play it by their skill, which follows the difficulty: a rookie's aim wanders, an ace
    holds or slips a crosshair well. *Start:* at Normal, an even match in like ships is won by the player 6 times in 10.
    - **Pirates** with a cruisebreaker pick ships with cargo; **patrols** pick wanted ships; **bounty hunters** pick you
      when there is a price on you. Each is told by the lights of Part 5 and a warning before the contest starts.
36. Tests: the meter's rates and both timings; each ending's places, rests and wakes; yielding; the pilots' skill by
    difficulty over 200 seeded contests.

## Part 7. Over the network

37. The wing's messages carry each ship's space (normal or cruise), its cruise speed, wakes, and the contest.
    - The host's game decides the contest's meter and its end, as it decides a duel's hits; each pilot's steering is
      their own and sent 30 times a second.
    - A guest roaming in another system counts as a player there for item 23, and their own game keeps its wakes.
38. Both pilots must run the same version, as today; an older guest is turned away with the usual message.
39. Tests: `pipe()` rooms of two and four: sight in cruise both ways, a wake followed by a wing mate, a contest
    between two pilots with each ending, and the last-player rule with one pilot roaming.

## Part 8. Words, controls and help

40. Every new line in all nine languages; the keys in Settings' bindings (rebindable), on the gamepad and on touch.
41. The game's help on cruise, on wakes and on the cruisebreaker; a first-time hint for each.
42. Sounds: a wake's low hum when targeted; the contest's rising tone as the mark moves; each ending's drop.

## Order, and who builds

- Parts 1 to 8 in order, **one pull request a part**; Part 2 may take two (traffic first, then pirates and patrols).
- Each part changes Rifthelm's version and its notes in `docs/plan-rifthelm.md`.
- It is long, well-defined building from this plan: a free agent's work, or a scheduled track's. Part 7 is read by
  Claude before the owner merges it, since it changes what the wing's host accepts from a guest.

## Open questions for the owner

1. **Do the computer's ships take part** (Part 2), or is this for players in a wing only?
2. **Following a high wake:** arrive beside the ship (item 21), or only learn where it went?
3. **The speed band:** is a ratio the right reading of "similar within a certain range", and is 3 times about right?
4. **A wing's own pilots:** may they use the cruisebreaker on each other?
5. **Yielding** (item 34): wanted, or must every contest be played out?
