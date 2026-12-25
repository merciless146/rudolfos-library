# Rifthelm: cruise as its own space, wakes and the cruisebreaker (plan)

**Versions and notes (the owner, 2026-12-24), before anything a task's prompt says of them:** a pull request changes no version
number and adds nothing to `docs/plan-rifthelm.md`. It adds one file of its own to `apps/rudolf-rifthelm/notes/`, whose README.md
says how; the numbers are counted from those files when the Library is published. GitHub's check "notes" refuses the old way.

Cruise becomes a space of its own, ships leave wakes that can be followed, and a new module pulls another ship out of
cruise through a contest between the two pilots. Asked for by the owner on 2026-12-22, in four pages of handwritten
notes, copied out below word for word. Part of [plan-rifthelm.md](plan-rifthelm.md).

**Status:** Parts 1, 2, 5 and 6 built (Rifthelm 0.9.87 to 0.9.90, 2026-12-23; of item 28a, the rule
only: its switch comes with Part 7) and the video (Part 9) made, in the owner's conversation; Parts 3 (0.9.92,
2026-12-23) and 4 (0.9.99, 2026-12-23, which also puts back Part 3's half of `play.js`, lost in a merge) built.
Part 7 built in two PRs: the first (Rifthelm 0.9.104, 2026-12-24) is sight in cruise, both wakes and the last-player rule between
a wing's pilots, and the host's cruising ships for its guests; the second (0.9.118, 2026-12-25) is the breaker safety (item 28a) and
the contest across the wing. Part 8 (words, hints, help and sounds) built, 2026-12-25: with it every part is built.
Numbers marked *start* are starting values, to be tuned in play. Lines marked *chosen* are this plan's own, where the notes leave something open: each is for the
owner to overrule.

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

## The owner's answers (2026-12-22)

To this plan's first three questions: "1. CPU pilots are visible in cruise and take part, both offending
(pirates/police/assassins/riftborne/etc) and defending (smugglers/traders/assassination-targets/etc)
2. Following a high-wake only goes to the same system. 3. An option is added which enables or disables a breaker
safety which prevents/allows this."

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

- **Which of the computer's pilots hunt and which are hunted** is the owner's (Part 2); how many of each, and how
  often they carry a cruisebreaker, are this plan's.
- **"Similar speed" is a ratio** (confirmed by the owner). Cruise speeds run from 2 km/s to 200 c, so a difference in
  km/s would mean nothing. It moves with the module and the two ships in both its uses (the owner, 2026-12-22):
  - *to see another cruising ship* (note 2): item 4a's sight ratio;
  - *to use a cruisebreaker* (note 7): a ratio that moves with the module and the two ships (item 26a).
- **How late a defender may yield, and what being thrown is made of** (items 34 and 34a): the owner's rule, this
  plan's numbers.
- **A cruisebreaker used on a lawful ship is a crime** where there is law, as firing on it would be.
- **The breaker safety** is the owner's (item 28a), and so is that both pilots must have it off; that it starts on is
  this plan's.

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
   - speeds similar: you are going no more than your **sight ratio** times as fast as the other ship (item 4a).
4a. **Slowing down hides you** (the owner, 2026-12-22: "dropping to the lowest cruise speed reduces your profile under
   what can be detected by ships going sufficiently faster"). The ratio moves as the cruisebreaker's does (item 26a),
   so sight is each pilot's own and need not go both ways:
   - your sight ratio is 3 (*start*) times the same mass factor as item 26a's, and, with a cruisebreaker fitted, times
     its number for grade and size (1.10 to 1.60). Never under 1.5, never over 6;
   - a ship going slower than your speed divided by that ratio **does not show to you at all**: no hull, no marker, no
     streak, nothing on the scanner or the orrery;
   - so a pilot who cuts to the lowest cruise speed (2% of the local limit, today's `cruiseStep`) is hidden from
     everyone at ordinary cruise speeds. A hunter who slows down to look can find them, and loses the lanes meanwhile;
   - **a targeted ship that slows out of sight** is held for 3 seconds (*start*), then the target is lost: "Contact
     lost". It leaves no low wake, since it has not left cruise;
   - it is no way out of a contest: the throttles are held while one runs (item 30);
   - the HUD shows "Low profile" while your own speed is low enough to hide you from a ship like yours at the local
     limit;
   - the computer's pilots use it: smugglers often, assassination targets when hunted, traders rarely. Hunters that
     lose a target slow down to look for 20 seconds (*start*), then give up.
5. **A cruising ship in sight** is drawn as its hull with a drive trail, has a HUD marker with its name and speed, and
   can be targeted with the ship-target keys.
   - One going too much **faster** than you (by the same ratio) but within reach shows as a faint, unnamed streak that
     cannot be targeted. It tells you someone is there, and that you must speed up to see them. One too much slower
     shows nothing (item 4a).
6. **Targeting a cruising ship** gives the prompt "Shown in the orrery (O)". Opening the orrery while it is targeted
   highlights where it is, with its heading. The map does not open by itself.
7. **The scanner** in cruise lists cruising ships only.
8. Tests: a normal-space ship is neither drawn nor targetable from cruise, and the reverse; sight just inside and
   just outside the ratio, for a light and a heavy ship and with and without the module; a ship at the lowest speed
   hidden from a faster one and found by a slow one; a target lost after 3 seconds, with no wake; the streak for a
   faster ship only; the orrery's highlight.

## Part 2. The computer's ships cruise

9. A system's ships gain a third state beside "in normal space" and "gone": **cruising** between two places. The
   computer's pilots are seen in cruise and take part on both sides (the owner, 2026-12-22):
   - **Those who use a cruisebreaker:**

     | Who | In the game today | Whom they pull out of cruise |
     | --- | --- | --- |
     | Pirates | `pirate` | ships with cargo, yours included |
     | Police: patrols, marshals, the navy | `patrol`, `marshal`, `navy` | wanted ships, smugglers, a wanted player |
     | Assassins | new here: bounty hunters sent after a price | their target, and you when the price is yours |
     | The Riftborne | `riftborn` | anyone, where they are found |

   - **Those it is used on,** who try to slip it and run:

     | Who | In the game today | What they do |
     | --- | --- | --- |
     | Traders | `trader`, the ports' traffic (`traffic.js`) | cruise between ports, worlds and the jump point |
     | Smugglers | new here as ships: traders carrying contraband | avoid patrolled lanes; run from the police |
     | Assassination targets | missions' and bounties' ships | cruise away when hunted (*start*: half the time, else jump) |

   - **Where they are:** patrols cruise a round of the system's ports; pirates and assassins wait along the lanes
     between ports; the Riftborne only in the systems that have them today.
   - Any of them may be pulled out by a player with a cruisebreaker. A hunter is also prey to another hunter: the
     police pull pirates out, and a player may watch it happen.
10. A cruising computer's ship is a point with a course and a speed (the same `cruiseLimit` a player has), not a
    flown hull, until it drops near a player. This keeps the cost of a busy system small.
11. Their numbers follow the system as today's do (its ports, its law, its wars): *start* 2 to 8 cruising at once.
    - How many hunters carry the module (*start*): every assassin; 6 pirates in 10; 4 police ships in 10; every
      Riftborne ship.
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
21. **Following a high wake only goes to the same system** (the owner, 2026-12-22). You arrive at that system's usual
    point, as from any jump, with nothing to say where in it the ship is. Finding it there is the pilot's own work:
    it may be met in cruise (Part 1), or seen to drop and leave a low wake once targeted (Part 3).
22. **It lasts 2 minutes,** as a low wake does.
23. **No players, no wakes** (note 5). A system that no player is in keeps none:
    - a wake left by the last player to leave never appears;
    - wakes standing when the last player leaves are removed at once.
    - Alone, this means your own wakes are never seen by anyone, and the computer's ships' wakes are gone when you
      leave. In a wing it decides what the pilots left behind can follow.
24. Tests: a wake from normal space and one from cruise; the prompt and the map's highlight; arrival beside the ship
    always at the destination's usual point; the last-player rule, both ways.

## Part 5. The cruisebreaker

25. **An optional internal module** (`outfit.js`, `cat: 'internal'`), sold where the Autopilot Computer is.
    *Start:* sizes 1 to 3, grades C to A; price 18,000 for a size 1 grade C; power draw 0.4.
    - A better grade reaches farther and pulls harder (items 26 and 31). A bigger one is needed for bigger prey:
      a size 1 holds ships up to M, a size 2 up to L, a size 3 any (*start*).
26. **It can be used on a cruising ship when all of these hold** (note 7), shown as three lights beside the target:
    - **in range:** within 8 seconds of flight at your own speed for grade C, 12 for A (*start*);
    - **in line of sight:** no body or ring between the two;
    - **similar or lower speed:** the target is going no more than a ratio of your own speed, which item 26a sets.
26a. **The speed ratio** (the owner, 2026-12-22: "Similar speed is a ratio, yes, and that ratio changes with the
    size/grade of both the cruisebreaker module and the difference in ship mass between the attacker/defender"). The
    target may be going up to this many times your speed (all *start*):
    - **by the module's grade:** C 1.10, B 1.25, A 1.40;
    - **by its size:** +0.10 for a size 2, +0.20 for a size 3;
    - **by the two ships' mass,** counted as mass lock counts it (`masslock.js`: XS 1, S 2, M 4, L 8, XL 16, a capital
      ship 40): the ratio is multiplied by the fifth root of (your weight ÷ the target's), so each class heavier
      than your prey gives about 15% more, and each class lighter about 13% less;
    - never under 1.00 (a ship at your own speed or slower can always be tried) and never over 2.50.

    | You, with | Against a ship two classes lighter | The same class | Two classes heavier |
    | --- | --- | --- | --- |
    | a size 1, grade C | 1.45 | 1.10 | 1.00 |
    | a size 1, grade A | 1.85 | 1.40 | 1.06 |
    | a size 3, grade A | 2.11 | 1.60 | 1.21 |

    - The HUD shows the ratio you have against the targeted ship, and that ship's speed as a share of it, so the
      light for speed is never a guess.
    - The size rule of item 25 still stands: too small a module cannot hold a big ship at any speed.
27. With the three lit and the ship targeted **and within 30° of your nose**, the module's key starts the contest
    (*start*: a key of its own, free today and rebindable; a button on the radial menu and on touch).
28. Using it on a ship that is not hostile or wanted, in a system with law, is a crime: *chosen*, the same as an
    assault on that ship. In lawless space it is nothing.
28a. **The breaker safety** (the owner, 2026-12-22): an option that prevents or allows a cruisebreaker's use between
    a wing's own pilots. "It requires both wing pilots having the safety disabled to occur."
    - It is each pilot's own setting, in Settings and on the radial menu. *Chosen:* it starts **on**.
    - **A contest between two of a wing's pilots starts only when both have it off.** With either one's on, the
      module will not start, and its lights show "Safety on" (yours) or "Their safety is on" (theirs).
    - So a pilot who leaves it on can never be pulled out of cruise by a wing mate, and never pulls one out by a slip.
    - Each pilot's setting is shown beside their name on the Wing screen, and a line tells the wing when one changes.
    - It changes nothing about the computer's ships.
29. Tests: each of the three conditions alone unlit; the size rule; item 26a's table, its floor and its ceiling; the
    crime and where it is none; the safety's four cases between two pilots (only both off starts a contest), and that
    it leaves the computer's ships alone.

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
32. **Three endings** (the last two the owner's, 2026-12-22: "If a defender yields to a cruise break within sufficient
    time before losing the tug-of-war minigame, then both ships drop in the same instance. Dropping either due to a
    forced attacker victory or a successful escape causes the dropping ship(s) to lose control/orientation for a few
    seconds similar to a pilot's over-g effects before regaining control."):

    | Ending | Who drops | How they arrive |
    | --- | --- | --- |
    | The defender escapes (wins) | the attacker, alone | **thrown**: no control for a few seconds |
    | The attacker forces it (wins) | both, together | **both thrown** |
    | The defender yields in time | both, together | **clean**: both in control at once |

33. **Dropping together** (a forced win or a yield): both arrive in the same place in normal space, the defender 3 to
    5 km ahead of the attacker (*start*), each leaving a low wake for anyone who had it targeted.
    - The defender's drive rests 10 seconds before cruise or a jump can charge, then charges as usual. Mass locks
      apply as they always do.
    - After an escape, the attacker's cruisebreaker rests 60 seconds (*start*), and the defender stays in cruise.
34. **Yielding:** the defender holds the cruise key, the one that leaves cruise, for half a second (*start*).
    - **"Within sufficient time"** is (agreed by the owner, 2026-12-22) while the mark has not passed three quarters
      of the way to the attacker's end. Both pilots see that point as a notch on the meter, and the defender sees
      "Hold <key> to yield" until the mark passes it.
    - Past the notch it is too late to yield: the contest is played out, and losing it is a forced drop.
    - A yield is clean for both ships, the attacker's included (the owner, 2026-12-22: "A yielded drop results in both
      ships avoiding the brief loss of control/orientation"): it is the reason to give in early.
34a. **Thrown** (*start*: 4 seconds; "similar to a pilot's over-g effects", `pilot.js`):
    - the ship arrives tumbling, at a spin of 40° to 90° a second about a random axis, off its heading;
    - the controls do not answer: stick, throttle, weapons and the drive. The stick goes neutral, as in a blackout;
    - the view blurs and darkens from the edges, then clears over the last second as control comes back;
    - flight assist, if on, steadies the ship once control returns; with it off, the ship keeps what spin is left;
    - shields and hull are not harmed by it, and it does not count as a blackout for anything that counts them;
    - the computer's pilots are thrown by the same rule, for the same time;
    - when both are thrown, both come round together, so neither gains by it. The attacker's gain from forcing a
      drop is the drop itself.
    - The time follows the pilot's difficulty (*start*): 3 seconds on the easiest, 4 in the middle, 5 on the hardest.
35. **The computer's pilots** play it by their skill, which follows the difficulty: a rookie's aim wanders, an ace
    holds or slips a crosshair well. *Start:* at Normal, an even match in like ships is won by the player 6 times in 10.
    - Each hunter picks its prey as Part 2's table says, and is told by a warning before the contest starts.
    - **The hunted play the defender's part** against a player: a trader steers poorly, a smuggler well, an
      assassination target by its mission's rank.
    - **They may yield** (*start*): a trader 6 times in 10, sooner the worse it is doing; a smuggler 1 in 10; an
      assassination target never. A hunter that is itself pulled out never yields.
36. Tests: the meter's rates and both timings; each of the three endings' places, rests and wakes; a yield before the
    notch and one refused after it; who is thrown in each ending, for how long, and that nothing answers meanwhile;
    the pilots' skill by difficulty over 200 seeded contests; how often each kind of the hunted yields.

## Part 7. Over the network

- **First PR (0.9.104), built:** item 37's space, cruise speed and wakes, and its last line; item 38, as it was; item 39's sight,
  followed wakes and last-player rule. **Second PR (0.9.118), built:** item 28a's switch, item 37's contest, item 39's contests.
- *Chosen:* cruise rides in the wing's own state message, every third one (5 a second), and none of its own: the relay closes a
  connection at 90 messages a second, and a host passing on for three guests in another system already sends about 80.
- *Chosen:* the host makes a pilot's high wake, at the place it last had from them, once they arrive (a jump can go astray): a few
  seconds after they went. Being destroyed, or rejoining the wing, leaves none.
- *Chosen:* one who comes to a system where another of the wing is finds its worlds where the other has them (the day their game
  built it on). Each had them on their own day, so the same port stood in two places.
- *Chosen (second PR):* the game that keeps a system decides the contests in it: the host's where the host is; away from the host, the
  first guest there, as it decides everything else there (0.6.5).
- *Chosen:* away from the host a pilot's nose is sent 15 times a second, not 30: the host passes those on, and the relay would close it.
- *Chosen:* between two pilots there is no crime; both have agreed to it. All thrown are thrown for one time, by the deciding game's
  difficulty (item 34a: "both come round together").
- *Chosen:* the computer's hunters still go only for the pilot whose game keeps the system.

37. The wing's messages carry each ship's space (normal or cruise), its cruise speed, wakes, and the contest.
    - The host's game decides the contest's meter and its end, as it decides a duel's hits; each pilot's steering is
      their own and sent 30 times a second.
    - A guest roaming in another system counts as a player there for item 23, and their own game keeps its wakes.
38. Both pilots must run the same version, as today; an older guest is turned away with the usual message.
39. Tests: `pipe()` rooms of two and four: sight in cruise both ways, a wake followed by a wing mate, a contest
    between two pilots with each ending, and the last-player rule with one pilot roaming.

## Part 8. Words, controls and help

- **Built** (track CB, 2026-12-25; `cruisewords.js`, `sound.js`, `play.js`, `hud.js`, `settings.js`).
- *Chosen:* a hint each for cruise, wakes, your own cruisebreaker, and being what others hunt (cargo, a warrant or a price): a
  small panel under the messages, once each, 10 to 20 seconds by its length, kept with the settings (so for all your pilots),
  its time standing still on the maps and in a contest. Settings, First-time hints: off, and on again to see them all once more.
- *Chosen:* a gamepad has no button left, so in cruise, where nothing fires, its missile button (LT) starts the cruisebreaker, and
  its target button (X) takes a wake in the reticle, as T does; by touch the missile button does it and reads BREAK. The prompts
  name the button of what you are using.
- *Chosen:* the cruisebreaker's key is among the Simple scheme's (it was in the radial menu only), so it can be rebound there.
- The outfitter's words on the module stay in English, as all the starport's are.

40. Every new line in all nine languages; the keys in Settings' bindings (rebindable), on the gamepad and on touch.
41. The game's help on cruise, on wakes and on the cruisebreaker; a first-time hint for each.
42. Sounds: a wake's low hum when targeted; the contest's rising tone as the mark moves; each ending's drop.

## Part 9. The video

43. Asked for by the owner on 2026-12-22: "Once the feature is built, make a video showing a pirate cruisebreaking an
    armed merchant resulting in a battle between the two." Made after Parts 1, 2, 5 and 6 are merged.
44. **Filmed from the game itself,** its own ships, HUD and effects, not drawn separately. Both ships are the
    computer's; a seeded scene, so it can be filmed again the same.
45. *Chosen,* the scenes (about 60 to 90 seconds):
    - the merchant cruising between two ports, and the pirate matching its speed behind it;
    - the three lights coming on, and the contest from both sides: the pirate's ring, then the merchant's HUD with
      the red pulsing crosshair, the meter on both;
    - the pirate forcing it: both dropping and tumbling, thrown, then steadying;
    - the merchant turning to fight with its guns and turrets, and the battle to its end.
46. Track CB makes it in a run of its own and sends it to the owner in that run's conversation, with a notification.
    It is not put in the repository.

## Order, and who builds

- Parts 1 to 8 in order, **one pull request a part**; Part 2 may take two (the hunted first, then the hunters).
- Each part changes Rifthelm's version and its notes in `docs/plan-rifthelm.md`.
- **A scheduled track builds it** (the owner, 2026-12-22: track CB). Part 7's pull request says at its top that it needs
  a review by another Claude session before the owner merges it, since it changes what the wing's host accepts from a
  guest.

## Open questions for the owner

All answered on 2026-12-22: the computer's pilots take part; a high wake leads only to the system; the breaker safety,
which both pilots must have off; the contest's three endings; the yield's notch at three quarters; and that similar
speed is a ratio moving with the module and the ships' mass.

And that the moving ratio also decides which cruising ships are seen, so that a pilot at the lowest cruise speed is
hidden from much faster ships (item 4a). **To be built by a scheduled track** (track CB).
