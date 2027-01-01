# Rifthelm and Flashpoint: fights by class, mass and cruise, and the look of ports, ships and weapons

The owner's handwritten notes of 2026-12-30 (four photographs), and the answers given the same day. Built after the big
ships' plan (docs/plan-rifthelm-big-ships.md) is done: the owner, "Plan now, build after big ships".

**Status (2026-12-31): Parts 1 to 3 are built** (the rules). Parts 4 to 6 (the art) are not.
- **Part 1** (encounters.js `WARFIGHT`, `fightClasses`, `fightStrikes`; tests/rifthelm_noterules_t.js): an Encounter draws XS
  and S hulls, a Skirmish XS to L, a Battle every class; a player may bring any. Orbital strikes are for skirmishes and
  battles: today they are asked for only at an assault, which is a battle. A conflict zone of the wars has no ground of its
  own yet, so there is nothing there to show or refuse; Flashpoint's side (a leader asking only under a skirmish or a battle)
  waits on the link the big ships' plan names (its Part 10, item 4).
- **Part 2** (masslock.js `belt`, play.js `beltAt`): inside a ring's sheet (2 km of it) or a field's site (6 km of its middle),
  no cruise or jump charges for the pilot's ship, whatever its class, and a ship in cruise that enters one is dropped out.
  **Item 4 is not built:** the computer's ships are not held to it, since they do not yet know to fly clear first.
- **Part 3 is built** (the owner, 2026-12-31, after it was held back: "Build"; scene.js `SOI`, `sphereOf`, `sphereAt`,
  `cruiseLimit`; tests/rifthelm_noterules_t.js, rifthelm_cruisespheres_browser_t.js). Inside a body's sphere the cap is what it
  was, the distance from its surface. Past the edge the body lets go: over two more of the sphere's width the cap rises
  smoothly to three times the distance (`SOI.free`, `SOI.ramp`, *start*), and stays so. No run is slower; runs between the
  home system's worlds are a quarter to a third quicker. The HUD says "Slowed in the sphere of NAME" in cruise.
  **Why not the cube** first tried: ships in cruise see, scan and catch one another by how near their speeds are, and a limit
  that leapt past a sphere left ships a little apart blind to each other. This one keeps the limit's shape.
  **The cruise's own two scenario checks** (rifthelm_cruise_browser_t, rifthelm_cruisecontest_browser_t) are flown with the
  freeing switched off: their scenes were laid out for the old limit and check the meetings, not the limit. The same meetings
  (sight, the warrant scanner's three seconds, Low profile, a cruisebreaker's contest) are checked under the new limit, inside
  a sphere and in free space, in rifthelm_cruisespheres_browser_t.
  **Item 3's second half is not built:** the autopilot and the computer's ships use the new limit as they fly, but none of
  their planning was changed for it.

## The owner's words

Note 1:
- "Encounters are restricted to XS & S ships"
- "Skirmishes are restricted to L, M, S, & XS ships"
- "Battles are open to all ship classes"
- "Conflict zones only show/allow orbital strikes for skirmishes & battles"

Note 2:
- "Conflict zone class restrictions only apply to NPCs, not players."
- "Asteroids & planetary rings cause masslock for all ship classes"
- "Cruise speed maximum is affected by proximity to/within a celestial body's sphere of influence"

Note 3:
- "Starport designs will be completely overhauled, with skins/models being refined."
- "Models will have different features/structures depending on the orbited planet's economy. (hab. rings for agricultural,
  computer racks & tesla coils for high-tech, blast furnaces for industrial, etc.)"

Note 4:
- "Re-drawn ship & port skins will better reflect positioning of core, internal, external, & utility modules."
- "Weapon visuals, beams, projectiles, etc. will be more pronounced & produce impact effects on a target's shields or armor."
- "Ships will have cascading explosions before blowing up when destroyed."

The answers:

| Asked | The owner |
|---|---|
| How hard is the lock inside a field or a ring? | Full stop: no cruise or jump can charge there, for any class. Fly clear first. |
| Cruise's top speed and a sphere of influence? | Slower the deeper: full speed between worlds; the cap falls steadily inside a sphere, lowest at low orbit. Bigger bodies reach farther. |
| Skins that reflect the modules' positions? | Drawn where they are: each hull re-drawn so its reactor, drives, bays, hardpoints and utility mounts are seen in fixed places that match its slots. (Not changing with what is fitted.) |
| When? | Plan now, build after big ships. |

## What there is today
- A conflict zone is an Encounter, a Skirmish or a Battle (play.js `FIGHT`); the computer's ships in it are not chosen by class.
- Mass lock (masslock.js): a port's or a world's stops a jump outright; ships and rocks add weight that slows a charge and
  stops it at 10; a big ship's drive divides what it feels (L 1.59, XL 2, Capital 2.71).
- Eight economies (economy.js `ECON`): extraction, refinery, agriculture, industrial, hightech, military, tourism, contraband.
- A port's model is made by meshes.js `station` from scene.js's parts; a destroyed ship goes in one blast.

## The parts

### Part 1. Conflict zones by class
1. The computer's ships in a zone, both sides and those that come later: an Encounter draws only XS and S hulls; a
   Skirmish XS to L; a Battle any class. Without a page first (who is drawn for each), then the game.
2. A player may fly any class into any of them: nothing is refused, said or charged.
3. Orbital strikes (the big ships' plan, Part 10) are offered and shown only in a Skirmish or a Battle: no request from
   the ground, and no strike marker, in an Encounter. Flashpoint's side of it: a squad leader, the computer's or a
   player, can ask for one only when the fight overhead is a Skirmish or a Battle.
4. The map and the navigation list say the zone's kind as they do today.

### Part 2. Mass lock in fields and rings
1. Inside an asteroid field's bands or a planet's rings, cruise and a jump cannot charge, for every class: no discount
   for a big drive there. The message says why and which way is clear. A ship already in cruise that enters one is
   dropped as by a world's lock (as today for a world).
2. Outside them, ships' and lone rocks' weight works as today.
3. **Breaks:** charging slowly inside a field or a ring, which worked; and a big ship's shrugging off a field. In the
   notes' short list, with what to do instead (fly clear of the band).
4. The computer's ships obey the same lock (a miner leaves the band before it cruises).

### Part 3. Cruise's top speed by sphere of influence
1. Each star, world and moon has a sphere of influence, from its mass and its distance from what it orbits (without a
   page first, with a table for the home system).
2. Between spheres: today's top speed. Inside one: the cap falls steadily with depth, lowest at low orbit; *start* a
   tenth of the full cap at the sphere's edge down to today's lowest cruise speed at low orbit, on a log scale.
3. The HUD shows the cap when it is the sphere's, and whose sphere it is. Autopilot and the computer's ships plan with it.
4. Travel times are checked against today's for the common runs (port to port in one system), so none grows by more
   than *start* a quarter.

### Part 4. Starports, overhauled
1. Every port's model re-made and its skin refined, at every quality setting, its docking mouth, drydock and pads
   where they are today (what worked keeps working: approach and docking are not changed).
2. Structures by the orbited world's economy, one set each, seen from far off:
   agriculture, habitat rings and glasshouses; hightech, computer racks and tesla coils; industrial, blast furnaces and
   stacks; extraction, ore hoppers and conveyors; refinery, tanks and flare towers; military, armour, gun galleries and
   hangars; tourism, promenades and viewing domes; contraband, patched plating and hidden berths.
3. Pictures of each for the owner before the pull request.

### Part 5. Ships' skins by their modules
1. Each hull re-drawn so that its core modules (reactor, drives, thrusters), internal bays, external hardpoints and
   utility mounts are seen in fixed places that match its slots in outfitting. They do not change with what is fitted.
2. Ports' skins the same for their own parts.
3. Hull by hull, smallest first; pictures of each batch for the owner.

### Part 6. Weapons seen and felt
1. Beams, bolts and tracers made more pronounced, each weapon its own look, at every quality setting; the reduced-motion
   setting keeps them calm.
2. A hit shows where it lands: on shields, a ripple on the shield's surface at that point; on armour, sparks and a
   scorch. In Flashpoint too, for its own weapons.
3. A destroyed ship breaks up in a run of blasts along its hull before the last one; *start* 1 s for an XS hull up to
   10 s for a Capital ship. It is out of the fight from the first blast (no more damage to deal or take), its cargo and
   pods leave during the run, and what it is worth is settled at the first blast, as today at the only one.

## Decided since (2026-12-30)
- A star's own sphere slows cruise as a world's does: the owner, "A star's sphere slows cruise too" (Part 3).
- The last blast of a ship that breaks up hurts ships close by: the owner, "A ship's last blast hurts ships close by"
  (Part 6, item 3, which said no). *Start*: damage falling to nothing at three hull lengths, by the hull's size; the
  ship's own pods and cargo are not harmed by it.

### Decided on the starports' first pictures (2026-12-31)
The first draft put one works behind each port's hub, in plain flat shapes. The owner's answers:
- "Spread over the whole port": an economy's structures go on the arms, the ring and the hull too, not only behind the hub.
- "Much finer": many small parts, lit windows, pipes and trusses; plainer at Low quality.
- Every one of the first eight looks is re-drawn (agriculture, high-tech, industrial, extraction and ice, refinery,
  military, tourism, contraband), and "Asteroid bases depending on if they are in icy/rocky/metallic rings": an
  asteroid port takes its rock and its structures from the ring it is in.
- "Lit like the port": shaded by the sun; only lamps, furnaces and windows glow.
- "Ports first": the ports' own models and skins are re-made, then the structures are fitted to them.
- "The two largest": a port carries its world's main economy's structures and a smaller set of the second's.
Order of building: the ports one kind at a time (Trefoil, Bloom, Lantern, Geode by its ring, Halo), a picture of each
to the owner; then the structures, economy by economy. The docking mouth, the lane, the drydock and the pads stay
where they are. The first draft (branch `rift-ports-by-economy`) is kept for its places and colours only.

## Open points for the owner
1. Part 3's numbers.
2. The order of the parts. The plan's is the rules first (1 to 3), then the art (4 to 6).
