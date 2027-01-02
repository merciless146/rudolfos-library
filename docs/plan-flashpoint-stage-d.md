# Flashpoint, Stage D: together and finished (plan)

**Versions and notes (the owner, 2026-12-24), before anything a task's prompt says of them:** a pull request changes no version
number and adds nothing to `docs/plan-rifthelm.md`. It adds one file of its own to `apps/rudolf-rifthelm/notes/`, whose README.md
says how; the numbers are counted from those files when the Library is published. GitHub's check "notes" refuses the old way.

Asked for by the owner, 2026-12-24 ("Draft the stage D plan"). It is entry 8 of "The next items" in
[plan-flashpoint.md](plan-flashpoint.md) and covers what that plan leaves for Stage D: Part 6 (rooms), Part 2c items 6 and
8 (Contraband drops, the black market between players), Part 5 item 10 (pilots in orbit) and Part 7 (the finish).
The owner's choices are under "Decided". Chat (Part D11) is for both games. **Nothing here is built yet.** Numbers marked
*start* are tuned in play.

## Where things stand
Read in the code on 2026-12-24 (Flashpoint 0.35.0, Rifthelm 0.9.104):

- **The battle** (`fp-battle.js`) steps 30 times a second and is already sixteen soldiers, but it knows one player: side
  A's second place, one set of controls (`step(S, I)`), one fitting, one pay slip.
- **The relay** (`tools/duel-relay`, protocols 1 and 2) seats four at most. The host sends once and the relay copies it to
  every guest; a guest is heard by the host only; seats cannot be forged (0.9.83, 0.9.85).
- **No online relay runs.** `RELAY` in `net.js` is empty, so duels and wings work on a LAN only. It waits for an account
  of the owner's (`tools/duel-relay/README.md`).
- **The LAN service** (`rudolf-duel`, in Rudolf OS) holds one room of four, and six connections.
- **The languages** are nine, not the five plan-flashpoint.md speaks of: English and Rudolf OS's other eight.

**Measured** (bots only, 5 to 13 minutes of each kind of battle, in Node on a two-core cloud machine; to be repeated on
the owner's computers):

| | King of the hill | Team deathmatch | Bulwark | Dreadnought |
| --- | --- | --- | --- | --- |
| Working out one step, median | 0.09 ms | 0.18 ms | 0.16 ms | 0.19 ms |
| ...99 in 100 under | 0.45 ms | 2.7 ms | 3.3 ms | 0.9 ms |
| ...the longest | 8 ms | 24 ms | 18 ms | 8 ms |
| The soldiers, shots and events as text, median | 1.5 KB | 1.5 KB | 1.5 KB | 1.4 KB |
| ...the largest | 3.1 KB | 3.2 KB | 3.7 KB | 3.2 KB |

What follows from it:
- A step has 33 ms, so **the host's game can decide for sixteen**; drawing is the load, not deciding.
- The state fits the relay's 8 KB a message whole, in plain text, with room for the ring, the clock and the mode's own. No binary format is needed to begin with.
- At 15 states a second a guest receives about 22 KB a second (180 kbit/s). The host uploads that once,
  however many guests there are. The relay sends out about 2.7 Mbit/s for a full room.

## Part D1. A battle of many players
**Status:** built (Flashpoint 0.36.0, Rifthelm 0.9.105): `fp-battle.js`; `tests/flashpoint_seats_t.js` (31). Nothing in the
game shows it yet.
- `opts.seats`, `me`; `step(S, controls by soldier)`; `join`, `leave`, `free`, `vacant`, `people`, `order`. A battle with no
  seats takes the one player's options and controls as before.
- **A place asked for** is had at its bot's next clone, 20 s on at the latest (*start*): then the bot is called back, which
  costs its side nothing. Someone who leaves is given back their score and the clones they lost, and `join` takes them again.
  Their bot fights on in their suit until its next clone, or at once in its own if no bot can use their weapon.
- **What a person asks of a mode** (`order`: buying, repairs and ready at Bulwark's quartermaster, a sentry, a charge on the
  Dreadnought) is checked in the battle, since in a room it comes from another computer.
- **Bulwark:** a new person takes a Core Security soldier's place or an empty one, up to six; the waves are the new size from
  the next one. Nobody plays the Riftborn, nor a colony's raiders.
- **For Part D3:** a battle is the same again from its seed only to rounding: two runs drifted in the last digits after 80 s.
  So a guest must be put right by the host's word, never trusted to work out the same battle. And a road's field holds one
  battle's convoy, so a page runs one battle at a time.

No network yet. `fp-battle.js` and the files of its modes only; every battle against bots plays as it does now.

1. **Seats.** Any soldier can be a person's: `opts.seats` names them (`A1`, `B4`), each with its own name, fitting, stock
   and people. `step(S, I)` takes the controls by soldier. Today's single player is the case of one seat.
2. **Joining and leaving.** A bot stands in every empty place. Someone joining takes a bot's place at its next clone;
   someone leaving gives theirs to a bot, which carries on where they stood.
3. **The leader** of each side, who calls strikes and supply drops, is a person if there is one: the first to join, and
   the next when they go.
4. **A pay slip for each seat**, and nothing in the battle that reads "the player" but by seat.
5. **Tests:** the same seed with one seat gives the same battle as today, event for event; sixteen seats driven by
   recorded controls; people coming and going in every mode.

## Part D2. Rooms of sixteen on the relay
**Status:** built in the Library's two relays, items 1 to 3 and 5, and item 4 but for `rudolf-duel` (Part D5);
docs/duel-protocol.md, "Protocol 3". The game does not use it yet (Part D3). Chat's messages come with Part D11.
- A lone host may play on for two hours beside bots. A player removed is kept out of that room by their address, held in
  memory while the room lasts.
- **The load test** (`tools/duel-relay/load.mjs 600`, ten minutes, sixteen connections, all on one two-core cloud machine,
  so without a network's own delay): 240 messages a second in, 450 out, 3.35 Mbit/s out, none lost, nobody let go; states
  0.3 ms late at the median, 0.8 ms for 99 in 100, 5.6 ms at most; 2.6% of one core, 61 MB.
- **Found on the way:** the Node relay let go of a player whose messages arrived together after the line stalled (more than
  16 KB at once), and behind a proxy it took every player for one address (now `--proxy`). On the Worker, a duel's waiting
  room was forgotten if the queue's object was put away meanwhile; rooms now say again every 20 s that they wait.
- **Not tried on Cloudflare itself:** the Worker was run on a stand-in for its runtime.

Protocol 3, beside 1 and 2, which stay as they are.

1. **Hello:** `{"t":"hello","proto":3,"game":"flashpoint","ver",...,"want":"host"|"join"|"quick","size":2-16}`. Guests get
   seats 1 to 15, `"to"` takes one seat, and the forging rules of protocol 2 hold.
2. **Quick match for rooms:** the relay keeps the open rooms of one version and kind of battle and sends a newcomer to the
   fullest with a place. A host marks its room open or closed.
3. **Limits:** protocol 2's for each connection. A guest sends 15 messages a second, each with two steps' controls.
4. **All three relays:** `relay.mjs`, `worker.mjs` and Rudolf OS's `rudolf-duel.c` (Part D5).
5. **A load test:** sixteen connections at full rate for ten minutes: messages, bytes, the relay's processor time, and
   how late messages come.

**What online costs** if it runs on Cloudflare (its published prices, read 2026-12-24; check before choosing). Twenty
messages received are billed as one request, and messages sent out are free ([pricing](https://developers.cloudflare.com/durable-objects/platform/pricing)). A full room sends the relay about 256 a second,
so an hour is about 46,000 requests. The free plan's 100,000 a day is about **two hours of full rooms a day, all
players together**. The paid plan starts at $5 a month with a million requests, about 22 room hours; past that, under a cent an hour a
room.

## Part D3. The match over a network
**Status:** built (Flashpoint 0.37.0, Rifthelm 0.9.106): `fp-net.js`, `net.js`'s rooms of protocol 3, the relay's `side`;
`tests/flashpoint_net_t.js` (23). No screen uses it yet: the lobby (Part D4) does, with the page's own part of item 7 (the
battle going on while the page is not in view, and nothing pausing it).
- **As item 5, changed:** the host tells each side what has changed since it last told it, not the whole each time (the
  connection loses nothing and keeps the order); whoever comes later is told the whole first. Two tellings, one a side, so
  that item 6 holds: an enemy's health, ammunition and gear, and where a cloaked enemy is, are never sent.
- **Item 4:** the host looks back 300 ms at most, not 200, since that includes the 100 ms the others are shown in the past.
- **Item 8:** a guest silent for 10 s is let go and a bot has the place (net.js, `leave`; 45 s while they open the battle, since 2026-12-28); coming back to it within two minutes
  is the lobby's (`join`'s `kept`).
- **Measured** on a pretended line through the relay's own code: at 25, 75 and 150 ms each way the others are shown within 5 to
  8 cm of where they were (99 in 100; 13 cm in Dreadnought); one's own soldier is put right by a few centimetres now and
  then (11 cm at most in 99 of 100). Aiming at a dodging enemy hits 77% at 100 ms each way against 79% beside the host; without
  the looking back, 6%. Sixteen people: the host sends about 52 KB a second (both sides), a guest 2 KB and hears 25 KB; a step
  takes the host under 1 ms. A line stalled for 2.5 s recovers. Real connections were tried on one computer only.

A new file, `fp-net.js`, on `net.js`'s transports.

1. **The host's game decides everything:** movement, hits, captures, the cannon, the pay slip's figures. Guests send
   controls, never results. This is stricter than Rifthelm's wing, where a guest claims its hits.
2. **Your own soldier moves at once.** The guest runs the same movement code on its own controls and is put right,
   smoothly, when the host's answer differs.
3. **Everyone else is shown a little in the past** (*start*: 100 ms), between two states heard, so they move evenly.
4. **Aiming is fair to the shooter.** The host looks at where the targets stood on the shooter's screen, at most 200 ms
   back (*start*). Past that, a slow line has to lead its targets.
5. **What is sent:** the state 15 times a second (each soldier's place, look, health, weapon; new shots and events), the
   whole of it so that one lost or late does no harm. Fittings, names and the field's seed once.
6. **Hidden things stay hidden:** the host does not send a guest a cloaked enemy past 6 m, nor health and ammunition of
   the other side. Positions of enemies behind walls are sent, so a changed game could show them; checking sight for
   sixteen is measured and added if it is cheap enough.
7. **The battle does not stop for one person.** Esc, the fitting screen and a lost keyboard pause nothing in a room; the
   soldier stands still. The host's battle runs in a worker, since a browser slows a page that is not in view.
8. **Silence:** a guest unheard for 10 s gives its place to a bot and may come back to it for 2 minutes.
9. **Tests:** two to sixteen games on a pretended network with delay (50, 150, 300 ms), uneven delay and dropped
   connections: nobody drifts from the host by more than a set distance, and hits agree with what the shooter saw.

## Part D4. The lobby, and the first battles with people
**Status:** built, and waiting for its play test: people have not played it yet. First half, the page playing a match (Flashpoint 0.38.0, Rifthelm 0.9.111): `fp-room.js`, `fp-game.js`,
`fp-hud.js`; `tests/flashpoint_room_t.js` (18), `tests/flashpoint_room_browser_t.js` (15, two pages through the Node relay). Second
half, the lobby (Flashpoint 0.39.0, Rifthelm 0.9.119): `fp-lobby.js`, `flashpoint.js`; `tests/flashpoint_lobby_browser_t.js` (20, by the
screens a player uses, through the Node relay), nine more in `flashpoint_room_t.js`.
- **Play together** is on the mercenary's screen and the contract board: open a room (online for a code, or on this network), join by
  code, or join one found on the network. The host picks the contract, the bots' difficulty, the gear and friendly fire in the room itself,
  so that a second battle needs no second room; a change asks everyone to be ready again. A battle is fought at its contract's hour.
- **Online waits for the relay** (`RELAY` in `net.js`): until then its buttons are off and say why. On a network it needs Rudolf OS
  1.6.4's service, asked for by the game's own name (game kit 1.9.0: `room`, `seats`); an older one says it holds four, for duels and wings.
- **What each takes home** is worked out by their own game, at its own rates, for the side they fought on. The host's figures are held
  to what the time fought allows (`tally`), so a changed host cannot empty a guest's stock. A guest stays at their own port and
  their tour is left alone. Fighting for an enemy of the power that retains you ends the retainer, said in the room beforehand.
- *Start* figures: the time fought is paid at the base fee's share of a full battle (25 min), and points as usual; someone who
  was there for less than nine tenths of a battle has the base fee, and what winning adds to it, for their share.
- **A line lost:** a way back in for two minutes, with one's score; not taken, the time fought is paid. Leaving by choice pays nothing, as alone.
- **Friendly fire** is people's own fire only: shots, slugs, beams and blasts, never the shooter nor someone downed, and not bashes or
  what is called from orbit. Bots never hit their own.
- **Gear capped at Advanced:** a better item is worn as Advanced and not used up.
- **Names** can be hidden in the room or in Settings (Player and a number); the host removes someone in the room or from the battle's menu.
- **Not here:** a list of who may join by name (whoever has the code, or is on the network, may).
- **The room** (`fp-room.js`): the list, sides, ready, the start (a "brief" of plain values from which each game makes the same
  field, sky and colours), coming late on the side with fewer people, a place kept two minutes for whoever brings its key, removal.
- **The page:** "ours" is one's own side's on either side; the menu, the settings and the quartermaster lie over a battle that
  goes on; what is asked of a mode goes to the host as orders. A worker keeps the room's time while the page is not drawn (a timer,
  and the messages heard, where no worker can be had).
- **The relay lost to the host:** the guests are gone, and the host fights on beside bots (item 7 is for a host who leaves).
- Item 4's set radio lines gave way to chat ("Decided" item 6).

King of the hill by room code. **The first version to play with real people.**

1. **The lobby:** Play together, from the contract board: host (the kind of battle, the place, the difficulty of the bots,
   who may join), join by code, or a LAN game found. Two columns of eight, choose a side, ready; the host starts, and can
   start with bots in the empty places.
2. **Whose galaxy:** the host's contract, world, day and orbit. The battle's mark on the war goes into the host's galaxy
   only; each guest keeps their own.
3. **What a guest takes home**, in their own save: pay, standing, the record, and the stock their lost clones used.
4. **Names and manners:** the pilot names of the players in the room are shown to it. A radio wheel of set lines, in each listener's
   own language, beside the chat of Part D11. The host can remove a player, who cannot return to that room. Anyone can
   hide the names of others.
5. **Different versions** are refused with the message duels give.
6. **Friendly fire:** off in co-op and quick match; the host's choice in a room by code, with Part 2d's fine (100 SU).
7. **The host leaves:** the battle ends; everyone is paid for the time they fought, with no win or loss, no standing moved
   and no drop.

## Part D5. The LAN
**Status:** RudolfOS #1509. `lanHost` and `lanFind` take `room` (`flashpoint`), since the two games share a game id, and
`lanHost` answers `seats`; the game kit's side is in 1.9.0 (Part D4).

Rudolf OS's side: `rudolf-duel.c` takes protocol 3, 16 seats and as many connections, and says what it can hold so a game
on an older Rudolf OS says "This computer's Rudolf OS hosts up to four". It keeps its confinement, the firewall rule for
private addresses only, and runs only while hosting. Its fuzz test and host tests grow with it. In RudolfOS, reviewed by
Claude before the owner merges, and in a beta before Part D4's LAN button shows.

## Part D6. The other battles, and quick match
**Status:** first half built (items 3 and 4, and item 1's battles by code): `fp-room.js`, `fp-lobby.js`, `flashpoint.js`; `tests/flashpoint_modes_t.js`
(24), `tests/flashpoint_modes_browser_t.js` (13). Second half built (item 1's quick match, item 2): the same files; `tests/flashpoint_quick_t.js` (21),
`tests/flashpoint_quick_browser_t.js` (21). People have not played either. **To do:** item 5 on the owner's computers.
- **One room, any battle:** the host picks from their contract board (king of the hill, team deathmatch, Dreadnought, Bulwark, a colony's
  defence; their tour's battle first), and the room's kind is the picked battle's. A battle with one side for people puts everyone on it and has no
  friendly fire ("Decided" item 3); the sides chosen before come back with the next battle that has two.
- **More people than it takes** (six in Bulwark, eight in a colony's defence): the host and whoever came first fight, the others wait in the room and
  are let in as places come free. A place dropped out of is kept its two minutes before that; one the host emptied is free at once.
- **Bulwark:** the break ends when every person is ready (Core Security's soldiers are not waited for), and the HUD counts them. What a person
  bought for the mission is theirs again when they come back to it. Each takes the mission's materials home, held to what its Riftborn can leave.
- **What a guest is paid** for Core Security's contract is in their home power's currency, as it is for its host. A colony pays them the raid's
  reward as their own game reckons it, and no more than the treasury has for the host. The treasury itself pays the host only, the defence is
  recorded in the host's galaxy only, and an independent colony, which a guest's galaxy does not have, gives them no scrip and no standing.
- **Measured** in Node on a two-core cloud machine, every place a person's, through the relay's own code:

  | | King of the hill | Team deathmatch | Dreadnought | Big raid | Bulwark, wave 5 |
  | --- | --- | --- | --- | --- | --- |
  | People | 16 | 16 | 16 | 8 | 6 |
  | The host sends, KB a second | 57 | 49 | 63 | 22 | 22 |
  | The longest message (the relay takes 8,192 bytes) | 3,383 | 2,995 | 3,562 | 2,781 | 2,977 |
  | A step of the host's, on average | 0.6 ms | 0.6 ms | 0.6 ms | 0.4 ms | 0.6 ms |
- **Quick match** (Play together › Find a battle; online only, so off until `RELAY` is set, and it says why). The player picks king of the hill, team
  deathmatch or Dreadnought. The relay sends them to the fullest open room of that kind, or their own game hosts a new one and is told so:
  if it leaves, the battle ends ("Decided" item 2). It starts by itself at sixteen people, or 60 s after the host is in the room.
- **Three quarters over** is by the clock or by whatever ends the battle sooner: a ship's hull, the kills, the Dreadnought's road, its hull or its
  defenders' clones. From then on the relay sends nobody more to it; whoever dropped out may still come back.
- **Sides are given,** evened before the start, and nobody changes theirs. So a quick match ends no tour and no retainer, whichever power it was
  fought for (*start*). Standing and pay are as for the side fought on; nobody is moved to another port.
- **The battle** is on one of the wars' fronts in the host's galaxy, the host's own power's first, whatever their port's board has. It is outside any
  assault, so that both carriers start whole; its mark on the war is the host's, as item 2 of Part D4 has it.
- **The next battle** begins a minute after the host is back in the room; nobody is sent there meanwhile. Whoever still reads their pay slip is
  not pulled in, and comes in once they are back.
- **Typed chat in a quick match is off until a player turns it on** (the owner, 2026-12-27), each for themselves: *Typed chat in quick matches*, a box
  in the match's room and in Settings › Language and accessibility, which says that the others may be strangers and stays as it was left. Off, no line is
  shown, kept or written there. On, it is an ordinary room's: Instance and Team, the filter, mute, block, the host's silencing. The relay sends the lines to
  every page of the room, and a page with it off throws them away. No voice there (`fp-room.js` `QUICKVOICE`). There is no Report yet in any room (Part D11 item 8).
- **A room that fills on the way** (the Worker's relay finds a room in one place and asks at another): asked again once, then a room of one's own,
  opened to others. That also serves someone removed from the fullest room, whom the Worker would send back to it each time.
- **Measured** in the same way, sixteen people by quick match: 55, 49 and 62 KB a second sent by the host (king of the hill, team deathmatch,
  Dreadnought), its longest message 4,054 bytes, a step 0.7 to 0.9 ms.

1. Team deathmatch, Dreadnought and king of the hill by quick match and by code. A quick match starts at 16, or after 60 s
   (*start*) with bots, and people may join until three quarters of it is over.
2. **Gear:** quick match caps every item at Advanced (a better one counts as Advanced there, and is not used up); in a
   room by code the host chooses.
3. **Bulwark's squads** of up to six people; Core Security's soldiers and bots fill in; the waves grow by the squad as
   they already do. The quartermaster's break ends early when all are ready.
4. Tours and security contracts can be hosted: friends join your contract's battle.
5. **The measurements** of Part 6 item 3 (messages, bandwidth, the host's frame time on the Vivobook and the Dell, how
   late a hit feels) written here before any thought of more than sixteen.

## Part D7. Contraband drops
**Status:** built: `fp-drop.js`, `flashpoint.js` (`payout`), `fp-game.js` (how long enough people were there); `tests/flashpoint_trade_t.js` (1 to 6 of its 22),
`tests/flashpoint_trade_browser_t.js` (9 to 11 of its 14). People have not played it. The figures are all *start*.
- **When:** four people in the battle together, on both sides (in a squad's battle, four on it), for five minutes of the player's own time in it. A line
  lost and gone back into counts as one battle. None from a battle left or cut short; one at most from any.
- **The chance** goes from 1% to 5%: four fifths of the way by place on the scoreboard (the share of the others with fewer points, bots among them; in a
  squad's battle, one's own side only), one fifth for the win, half of that for a draw. Someone who scored nothing at all has none.
- **What:** any of the 44 items as likely as another, the needle lance among them, by any of its makers. The pay slip says what was found, or that it was none and
  what the chance was, or what it takes.
- **Who rolls:** each player's own game, for its own mercenary, by the scoreboard as `fp-room.js` `tally()` holds it.

Part 2c item 6 as decided: at most one a match, 1% to 5% by how well you played, none against bots alone. *Start*: at least
four people, on both sides in PvP or one squad in co-op, for at least five minutes. The needle lance comes this way.

**The honest limit:** saves are kept on players' computers and the host's game decides the match, so someone who changes
their game can give themselves anything in their own save. That harms nobody else until items can be sold to others, which
is why the online black market (Part D9) is a separate choice.

## Part D8. Pilots in orbit
Part 5 item 10: up to 8 pilots of Rifthelm, 4 a side, over the ground battle of the same room.

**Status:** first of its three pull requests built: item 1, and item 3 but for what pilots do for the ground (item 4). `tools/duel-relay/protocol.mjs`, `net.js`,
`fp-air.js` (new), `fp-room.js` (the host's side, and `pilot()`), the HUD and the lobby; `tests/flashpoint_air_t.js` (39), `tests/flashpoint_air_browser_t.js` (13).
Second built: item 2's first half, Rifthelm's side: `airfight.js` (new), `airwords.js` (new), `play.js`; `tests/rifthelm_airfight_t.js` (21), `tests/rifthelm_airfight_browser_t.js` (26:
a page of Flashpoint and two of Rifthelm through the Node relay).
Third built: item 2's second half (both sides in one orbit) and item 4 but for landing a squad: `airfight.js`, `play.js`, `fp-strike.js` (`RUN`), `fp-air.js`, `fp-room.js`;
`tests/flashpoint_air_t.js` (50), `tests/rifthelm_airfight_t.js` (35), `tests/rifthelm_airpvp_browser_t.js` (13: two pilots, one a side). People have not played any of it.
- **Four a side:** whoever comes is put where fewer are, and may change sides in the room, not while flying. Each side's computer pilots fly beside them.
- **Pilot against pilot, the lead's game decides.** A hit is claimed by the shooter's game and looked at by the lead's: a gun that lent ship has, no harder than it hits, no
  more than it can fire, within its reach and in front of it. The lead keeps its own account of every other pilot's ship, a little in their favour: one that should be lost and
  whose game never says so is held for lost, and hits nobody, for as long as a new ship takes (8 s). A pilot shot down moves the control as a fighter does.
- **The honest limit:** the lead's game is a player's, so a changed one could favour its own side in orbit. What that is worth below is bounded as before (`fp-air.js` `over`), and it
  reaches nobody's save.
- **However much is hit,** the lead sends no more messages for it: hits, flares and pilots shot down go with its next state, 15 times a second.
- **Runs for the ground:** a squad leader who marks a strafing run or a supply drop while it is still charging (or for want of the orbit) asks their pilots for it. The request
  stands for 60 s, with a mark in the pilots' orbit, 6 km under the fight. Whoever flies there and holds their nose on the battlefield for 2.5 s has flown it. It comes down where it
  was marked, and takes nothing from the squads' own charges; a side's next run is 45 s later at the soonest. A bots' leader asks too. Nobody comes: nothing is lost by it.
- **Dreadnought's strike:** once it is seven tenths charged, a defenders' pilot may fire it the same way, and then the attackers' hold on the orbit does not delay it.
- **Orbital strikes** stay the capital ship's. All of these figures are *start*.
- **Balance,** bots below, stand-ins above who shoot as before and fly each run 22 s after it is asked:

  | | Runs not flown | Flown |
  | --- | --- | --- |
  | King of the hill, four a side: side A won, of 16 (minutes) | 9 (12.4) | 8 (12.2) |
  | ...four for side A only | 10 (12.5) | 10 (13.2) |
  | ...four for side B only | not run | 5 (13.7) |
  | Dreadnought (A escorts it), four a side: side A won, of 14 | 8 (15.7) | 10 (15.8) |

  With nobody above, side A won 8 of 16 (16.4 minutes). About 11 to 13 runs a side are flown in a battle, and they decide little by themselves. **To look at in play.**
- **Measured** with eight pilots: the host's step stays at 0.4 ms, and the orbit is told the ground in 0.5 KB a second.
- **Fly over a battle** is in Rifthelm's pause menu: a page of its own (`?orbit`), as duels have. A pilot types the battle's code, or picks one found on the network, and waits
  in the room; the fight begins with the battle, or at once if it is on. The host's room says that pilots may come with the same code.
- **A lent ship** (*start*: the four of duels, evened out). The pilot's own game is not read but for their name, and never written: nothing is earned, nothing lost, and nothing another
  computer says can reach a save. A ship lost is replaced in 8 s; beside one's own capital ship one is repaired and rearmed.
- **The fight is Rifthelm's assault** at the battle's world: both capital ships, their escorts, fighters and waves, the computer's pilots on both sides, up to four people on one. The
  lead's game runs it, as a wing's host does its system; the others are its wing, over the orbit's own line. The lead gone, the next takes the ships over where they are, and whose shields are down.
- **The ground is the battle's:** the cannon, its pulses, both hulls and the control are as its host says, never the page's own reckoning. The HUD has the battle's clock and what one's own
  squads have called, and when it is due. A ship sunk below goes down above. Guns alone never sink one.
- **A battle outside any assault has no orbit:** a pilot in the room is told so and waits for the next (a world whose assault was just won, too).
- **Its version:** a room goes by Flashpoint's number, which `airfight.js` holds a copy of; `tools/release.py` writes both.
- **Measured:** the lead's game sends 70 to 79 KB a second to one other pilot, in 20 messages, the longest 6.4 KB; the relay copies it to each of the others. The battle's host sends what it did (0.5 KB a second).
- **One room, one code, 16 + 8.** Pilots have seats of their own (16 to 23), so a full battle still takes them. Neither layer hears the other's own
  messages; one pilot's game runs the orbit (the lead: the longest there, then the next), and tells the ground's host what came of it.
- **Where:** battles joined to an assault only (king of the hill and Dreadnought), since only those have an orbit; so not in quick match.
- **The ground's host decides what a report counts for** (all *start*). A loss moves the control as in Rifthelm (a fighter 0.02, an escort 0.06, turrets
  0.1, a shield generator 0.15), only so fast, and by 0.3 at most in a battle. People's guns take at most a quarter of a capital ship and never its last
  tenth: the cannon sinks it. A stripped ship takes half again from the cannon, as before.
- **While people fly, the computer's orbit does not drift;** when the last is gone, or nothing is heard for 5 s, it goes on from there, and a stripped ship
  has its shields back in two minutes. What pilots did goes into the host's war with the rest.
- **Chat:** a pilot is in Instance and in their side's Team.
- **On a home network** `rudolf-duel` carries pilots from Rudolf OS 1.6.5 on (RudolfOS #1621): a relay says that it has an orbit (`"orbit":1`), and one that does not is not asked.
- **Measured** in Node on a two-core cloud machine: the ground is told to the pilots in 0.5 KB a second, whoever is there; a step of the host's stays at 0.7 ms.
- **Balance,** bots below and a stand-in for the pilots' doings above (a fighter lost every 20 s for each pilot, now and then an escort, a ship stripped most of
  the time), from an even orbit:

  | | No pilots | As many for both | Four for side A | Four for side B |
  | --- | --- | --- | --- | --- |
  | King of the hill: side A won, of 16 | 5 | 7 | 11 | 1 |
  | ...minutes a battle | 16.3 | 8.8 | 10.5 | 9.0 |
  | Dreadnought (A escorts it): side A won, of 12 | 11 | 8 | 11 | 12 |

  So pilots on one side alone go far towards winning a king of the hill (11 and 15 of 16 for the side that has them), and stripped ships nearly halve it; a
  Dreadnought hardly feels them. Sixteen battles say only roughly how much. **To look at in play.**
- **Next:** landing a squad (item 4's last) is a piece of its own, after people have played this.

1. **Two layers in a room** (protocol 3): the ground's host and the orbit's host, each heard by its own layer, and a line
   between the two hosts. Pilots and mercenaries run the same version of the same app.
2. **Orbit first with people on one side** against the computer's pilots, then both sides.
3. **Between the layers**, 4 times a second: the orbit's control, the ships' shields and hulls; the cannon's hits; strikes,
   drops and strafing runs called and flown; the leader's marks on the pilots' HUD. With no pilots, the simulated orbit
   goes on as today, and takes over again when the last leaves.
4. **A pilot's part:** fly a strafing run on a mark, drop supplies, fire Dreadnought's strike. Landing a squad comes last,
   as a piece of its own.
5. **Tests:** both layers on a pretended network; the ground's balance with pilots absent, even and one-sided.

## Part D9. The black market between players
**Status:** the trade inside a room is built: `fp-trade.js` (the rules, and the change in the save), `fp-room.js` (what the host passes on), `fp-lobby.js` (its
screen), `merc.js` (`trades`); `tests/flashpoint_trade_t.js` (7 to 22), `tests/flashpoint_trade_browser_t.js` (four pages through the Node relay). People have not used it.
- **Trade** is beside each name in a room by code or on the network. Each offers up to eight kinds of item above Standard and one sum in a power's
  currency (a colony's scrip is known in its own galaxy only). A changed offer undoes both agreements, and can be agreed to two seconds later at the soonest (*start*).
- **Not in a quick match,** whose people are strangers (*start*; `fp-room.js` `deal`). A trade cut off before is settled there too.
- **The change is made in two steps,** each saved before the next word is said: one side puts what it gives aside, the other makes the trade, the first
  takes what it gets. Cut off before the second step, neither has lost anything, or the goods put aside come back when the two next meet; after it, the
  trade is finished then. Tried with the line cut, or a page lost, at sixteen moments, 448 times: done for both or for neither, nothing lost or there twice.
- **Never met again:** what was put aside comes back after 30 days of the game (*start*), so that nobody can keep another's goods by staying away. If
  the other had made the trade just then, the goods are there twice; that takes a line cut within a fraction of a second.
- **What the two saves keep** of a trade is its number and, until it is settled, what was put aside. Nothing is stored anywhere else.
- **Through the host:** between two guests the host's game passes the words on, checked and bounded (6 a second from one guest, 30 in all), with the number of whoever really
  sent them. A changed host could lie to both; each still gives and gets only what their own screen showed. The same limit as Part D7's holds: a changed
  game can offer what it made up.
- **Measured:** a trade's longest message is under 1 KB, two a second at most while offers change; nothing of it is sent in a battle, whose figures are Part D6's.

**Trade inside a room** (the owner, 2026-12-24): two players in one lobby offer items and money, both agree, and each
game changes its own save. Nothing is stored anywhere. A trade broken off half way leaves both as they were, or, where a
connection is lost at the last step, is finished or undone when the two next meet. No fee: nothing is listed.

**Later, only if people play enough to want it:** Part 2c item 8's service, with listings of 30 days. It would have to
keep data about players (listings, an identity for each mercenary), and it cannot know that an item was truly won, since the
game that says so runs on the player's own computer. It gets a plan of its own.

## Part D10. The finish
Runs beside the rest; none of it waits for rooms.

1. **A review of what Part 7 asks for** against what is there, written down first, since the plan does not say what is
   done: sound, captions, HUD, every string in the nine languages, low detail on each model.
2. **The small gaps:** long sights sway more at close range; rockets that lock on; turrets to take or destroy; dirt
   washed off by rain; the bonus that waits at the employer's port; the galaxy's glow, eclipses and coloured haze.
   Vehicles to drive are a plan of their own.
3. **The games check on GitHub** green again on main, so that a red one means something.
4. **The Library's listing:** Flashpoint's own pictures and text, and "against bots" taken out once Part D4 is in.

**Status:** item 3 built (Rifthelm 0.9.109, 2026-12-24), and again on 2026-12-25, twice on the 26th, on the 27th (`notes/fp-fe-games6.md`) and twice on the 28th (two tests; then `notes/fp-fe-opening.md`) on the 31st (`notes/fp-fe-games8.md`) on 2027-01-01 (`notes/fp-fe-games9.md`) and on the 2nd (a test; faults of the game's own among them: see its tables). Item 1: reviewed, and its words built (Flashpoint 0.38.1,
Rifthelm 0.9.113, 2026-12-24), then its sound and captions (2026-12-25, `notes/fp-fe-sound.md`) its HUD (2026-12-27, `notes/fp-fe-hud.md`) and its low detail (2026-12-28, `notes/fp-fe-afar.md`): **item 1 is done.** Item 2: long sights (2026-12-29, `notes/fp-fe-sway.md`) dirt washed off by rain (2026-12-29, `notes/fp-fe-rain.md`), rockets that lock on (2026-12-30, `notes/fp-fe-lock.md`), turrets to take or destroy (2026-12-30, `notes/fp-fe-turrets.md`) and the bonus that waits at the employer's port (2026-12-31, `notes/fp-fe-bonus.md`), the galaxy's glow at night and eclipses (2027-01-01, `notes/fp-fe-sky.md`) and coloured haze (2027-01-02, `notes/fp-fe-haze.md`), all below: **item 2 is done.** Next, item 4, the Library's listing (scheduled track FE).

### Item 1: the review (2026-12-24, of Flashpoint 0.38.0)
How it was looked at: every event a battle makes, against what the page plays, shows and captions for it; the game played through with
every translated text swapped for marked letters, so that English left over shows (home, travel, fittings, market, settings, contracts, and a
battle of each kind but a raid, whose words were read in the code); the HUD's texts measured for overlaps, in the nine languages, at
1280 by 720 and on a phone (740 by 360), in the same battles; each model's size, and whether it has a lighter version.

| Part 7 asks for | There | Missing |
| --- | --- | --- |
| **Every string in the nine languages** | 881 strings, each with its eight translations | **Built in 0.38.1.** English only: "Attack at" and "Defend" on the contracts' board, "The raiders", the gamepad's prompt. **Wrong in every language:** two of the radio's lines were written twice under one key, so a cannon lost was told as "The beacon is lost. Fall back.", and Bulwark's waves as a raid's "coming down!". A screen reader heard a slider as "graphics.res", and a list without a name. Left in English on purpose: names (powers, peoples, worlds, makers, soldiers) and keys as keyboards have them |
| **Sound** | every weapon, hits, blasts, the cannon, the ring, pods, clones, the Riftborn, the convoy, strikes, the weather, the voices; a volume for each of six kinds | **Built 2026-12-25** (a thrown grenade's landing too). It was silent: changing weapon, throwing a grenade, climbing a ledge, shots stopped by the Dreadnought's shield, a Seedbearer taking up the seed; the battle's end had only the radio's click |
| **Captions** | 26 kinds of sound, with where they come from; the radio always written | **Built 2026-12-25** (and for the new sounds). Heard but not captioned were: the Dreadnought's turrets, sentries, a lance loosed, a Harrow's scream itself, a glob's burst, claws near by, a neutron lancer charged, a grenade bouncing |
| **HUD** | every kind of battle; its size, opacity, contrast, sights and colour-blind colours | **Built 2026-12-27** (below). It was: Bulwark: "Waves lost" runs into the line about the quartermaster, in every language but Chinese. Dreadnought: the uplinks' and the cannon's labels lie on each other from afar. On a phone, the Scores button covers the world and its weather, and Night vision the end of the Dreadnought's bar |
| **Low detail on each model** | the ground and rocks, the halls (also from afar), the sky, rain and snow, bullet trails | **Built 2026-12-28** (below). It was: none for soldiers (1,824 points each), their weapons (660 for the sidearm to 4,908 for the lever shotgun, drawn whole at any distance), the Riftborn (1,278 to 2,094), the Dreadnought (2,484; its wreck 3,132), its carriers (648), the capital ships overhead (936), the cannon (852) |

`tests/flashpoint_words_t.js` keeps the words so: a line written twice, a battle saying another's, or a new text without its eight
translations fails it.

**The HUD, measured again (2026-12-27).** The first look had three overlaps, from battles as they happened to stand.
`tests/flashpoint_hud_browser_t.js` draws fifteen moments at their fullest instead (an assault's orbit with pilots, stripped ships and the leader's
calls; a wave with a seed carried, a Hivewalker, hurt walls and haze; downed, dead, the host not heard), in nine languages, on a computer,
three phones, a phone left-handed, one held upright, a tablet, and with the HUD or the buttons at 150%, and it measures every text. More came out, and all are mended:
the top buttons on a phone lay over the hulls' bars and the strike's, drop's and strafing run's over the time; the thumb's lay over the kill feed
and the orbit's lines; the frame rate's line ran through the middle's in five languages; the reinforcements lay on the orbit's lines; at 150% the orbit's lines
left the screen, and the first row of touch buttons too. The rules since: the left column's lines go on downwards (`colY`), what stands under the
middle's lines asks how far they reach (`low`), the orbit's lines go under the middle where they do not fit beside it, a line across the middle is drawn smaller where it would reach what stands at the sides (`obs`, `room`: how wide a line is depends on the computer's fonts too, which GitHub's machine showed, so the test also sets the letters wider), and `touchTop` places the top buttons and tells the
HUD where all of them are. **Anything new on the HUD** goes into one of those, and its moment into the test.
**Small text on a phone** is as it was (about 6 px high at a HUD size of 100%): not an overlap, so not changed here.

**Low detail on each model (2026-12-28).** `fp-afar.js` makes a lighter model out of any of the battle's own, so a new weapon or a maker's look
has one without being drawn twice: small pieces left out, round ones with fewer sides, and what lies inside the model's own boxes. How small is one
number for each kind (`FAR` in `fp-view.js`: 4 cm of a weapon, 8 cm of a body, 5% of a Riftborn's part, 3 m of a capital ship). It is drawn once
that number is under a pixel of the screen (a pixel and a half at low quality), not at a set distance: from 32 m for a weapon at 1080 lines, from 63 m
on a 4K screen, and from 124 m through a sight that shows 20 degrees.

| Model | Points in full | From afar |
| --- | --- | --- |
| Weapons | 384 (sidearm) to 3,420 (launcher) | 138 to 1,242 |
| Soldiers' bodies, by people and frame | 1,608 to 2,076 | 1,146 to 1,758 |
| Riftborn, by kind | 1,278 to 2,094 | 432 to 918 |
| Capital ship overhead | 936 | 690 |
| The cannon | 852 | 720 (its lit rings are kept whole) |
| The Dreadnought, its wreck, its carriers | 2,484, 3,132, 648 | 2,352, 2,838, 624, at any distance: too big to be far enough for less, only what lies inside them is left out |

**Anything new drawn in a battle** goes to the renderer by `both(V, id, mesh, size)` and has its lighter model by that; `tests/flashpoint_afar_t.js` holds them to it.

### Item 2: the small gaps, as built
**Long sights sway more at close range (2026-12-29).** Choices, for the owner to overrule:
- *how much:* 1.2° through the 4× scope, 0.45° through the 2× optic (`OPTICS` `sway`), whole at 8 m, less by the metre, none from 40 m on
  (`SWAY`). Over open ground nothing is changed. Held on a head without steering against it, two shots in three
  still strike it at 12 m and nearly half at 20 m; most of the rest strike the body;
- *what is near:* the first wall, rock, ground or enemy on the sight's own line. A cloaked enemy is not counted (it would give them away), nor
  a comrade;
- *no weapon has a rule of its own* (Part 4c item 4): a carbine with a 4× scope sways as the coil marksman does. Crouching doesn't steady it;
- *who:* whoever a person plays. The battle works out how much (`u.sway`, in `fp-net.js`'s `OWN`) and the view moves by it; the shot goes where
  the sight is, so over a network it is as honest as the recoil is, which each player's own page adds too. The bots' aim is a roll that knows no
  sight, and is as it was: so are the battles weighed with them.

**Dirt washed off by rain (2026-12-29).** `fp-soil.js`, new. The plan gives no numbers for it; these are the session's, for the owner to overrule:
- *a level of each kind for each soldier* (mud, snow, dust, ash), as Part 2b item 8 has it; there was one level, of the kind the battle began with. What
  is drawn is the kind there is most of, not several at once: each look is a model of its own, and every mix would be one more;
- *rain,* under open sky: a whole coat of dust or ash gone in 120 s, of snow in 90 s, 1.4 times as fast in a storm. Mud still builds from the ground
  up in it (coated in about eight minutes, as before), but after a minute in the rain what is above the knees is drawn thinned to under half. Mud gathered
  later, out of the rain, covers that again;
- *under a roof* nothing is washed, and snow melts off in 150 s, so soldiers in Drift Shafts carry less of it than they did;
- *when the weather turns* what is gathered turns with it, and after a minute of rain dusty ground stays wet: mud, not dust;
- *who sees it:* the battle works it out for every soldier alike, and the level, the kind and whether it is rinsed are told to everyone (`fp-net.js`).
  Bots and numbers know nothing of it: a battle with dirt and one without go the same, step for step.

**Rockets that lock on (2026-12-30).** `fp-lock.js`, new. The plan gives no numbers for it; these are the session's, for the owner to overrule:
- *what:* an enemy machine (the Dreadnought and its carriers, for its defenders) and the Riftborn's giants (Carapace, Harrow, Hivewalker). **Never a soldier**:
  a rocket kills whoever it strikes for good, so against people it stays a matter of aim. What else is to be locked goes into `all()` (the turrets below are in it);
- *how:* braced (aimed), the target within 5° of the sight and in clear view for 1.2 s, out to 180 m, or as far as the weather lets one see. Then it holds within 12°,
  and for 0.4 s through what comes between. It ends with the aim, another weapon, or a broken visor. Darkness is no matter to it;
- *the rocket:* turns 50° a second at most, keeps its speed and does not fall. Its damage and blast are as they were. From 170 m, held on a carrier's middle, an unguided one falls short;
- *told:* four corners closing on the target, red with a diamond once locked, and in words under the sights; one note as it begins, two as it has it. The one locked on to is not warned: none of them is a person;
- *who:* whoever holds the tube. The host's battle decides which rocket steers, and tells its flight as it did. Bots carry no rocket tube, so the battles weighed with them are as they were.

**Turrets to take or destroy (2026-12-30).** `fp-turret.js`, new. The plan gives no numbers for it; these are the session's, for the owner to overrule:
- *where:* on the roofs of two of Frostgate Crag's four bunkers, one on each side's half and each the other's mirror, so neither side is favoured, and the ground is as it
  was. King of the hill only: Dreadnought has the convoy's own, Bulwark its sentries. A colony's port has none yet: a raid's sides were weighed without them;
- *taking:* both begin idle, nobody's. Use held beside the bunker for 3 s takes one; the enemy's takes 6 s. It waits while an enemy stands as near, and runs back when let go;
- *held:* it fires at the nearest enemy it sees within 42 m, with the numbers of the Dreadnought's flank turrets (7 a hit, some 5 a second), so it wears people down more than it
  kills. Fog, the dark and a cloak hide one from it as from a soldier. Its kills are its taker's, as a sentry's are; taking or wrecking one pays nothing of itself;
- *destroying:* 500 of armour, hurt by everything that hurts armour: a magazine and a half of a carbine, six slugs of the coil marksman, three rockets (which lock on to it), an orbital
  strike. A wreck stays a wreck for that battle. One that is nobody's can be wrecked too, before the enemy has it;
- *the bots take none,* so a battle of bots goes as it did, step for step, and the battles weighed with them stand. The enemy's they fire at when they see no soldier. So only a side
  with people on it has turrets: a small help to people against bots. To have the bots take them as well, the battles would be weighed again.

**The bonus that waits at the employer's port (2026-12-31).** `merc.js` `owe` and `collect`; Part 2d item 5 as written: "waiting at the next port of the employer if the
mercenary has moved on". Choices, for the owner to overrule:
- *moved on* is being at a port the employer doesn't hold when the tour's end is told. A battle for the employer leaves the mercenary at a port of theirs, so whoever stays is paid
  at once, as before;
- *where:* any port of that power, its capital (on Travel's list) or one behind a front (after a battle for it). Paid on arriving, once, with a card that says so;
- *how much:* 1,500 SU at the rate of the day the tour's end is told, fixed then: waiting neither gains nor loses by the currency;
- *how long:* for good. A power the mercenary is Hostile with keeps it until they may land there again, or until a battle for it takes them there;
- *told* on the tour's last card, on the mercenary's own screen and beside the port on Travel. A retainer's stipend is paid weekly wherever they are, as Part 2d has it.

**The galaxy's glow at night, and eclipses (2027-01-01).** `fp-sky.js` `glow`, `glowSeen`, `cover`; `fp-models.js` `sky`; `fp-view.js`; Part 1c items 4 and 5 as written.
Decided here, for the owner to overrule:
- **The glow** is a band along the galaxy's flattened plane, as Rifthelm's Ultra sky has it, from the system's place alone; its patches are its own, not that sky's to
  the last one. Near white, as the eye sees it, warmer at the centre. It shows at every quality. Its strength (`GLOW.k` 0.52) is a start.
- **An eclipse is reckoned by the discs as they are drawn** (a sun never under 0.2 degrees across its half): one that looks whole is whole. They come of the orbits, and are
  rare: of some 5,600 moments tried on moons, 3 in 100 had the planet before the sun (by night too); moons before the sun of a planet, under 1.
- **In play** it is as the night is: a battle begun in the dark of one is dark to its end (30 m unlit, lamps); one that darkens later only looks so, as at dusk.
- The contract does not say that there will be one. Could come with words in the nine languages.
- **The cost:** the dome at night has 1,872 squares for 576 and is made anew every two seconds: 4.7 ms each time here for 2.2 to 3.1 (low quality 1.2 for 0.6); nothing more is drawn.

**Coloured haze (2027-01-02).** `fp-sky.js` `AIR`, `HAZE`, `weather` (`W.air`), `wxAt` (`tint`, `tintK`, `hazeK`); Part 1c item 6, "on worlds with odd air, coloured
hazes". Until now a haze was white everywhere, under an exotic world's green sky too. Decided here, for the owner to overrule:
- **The colour is the world's own air's,** the one Rifthelm already gives it at the world's edge seen from above (`mapworld.js` `AIR`): carbon dioxide a dusty rose,
  methane orange, sulphur yellow. Nitrogen (with oxygen or without), water vapour and thin air keep the white haze. So the kind of air decides, not the
  kind of world: a desert under carbon dioxide has a coloured one too.
- **How often** is as before: a haze comes where it came (exotic worlds most, hot dry ones, thick air). How much of its colour the sky, the distance and the light
  take (`HAZE`) are starts.
- **In play nothing changes:** it is seen through as far as a white one. The bots do not know of it.
- **A clear day on an exotic world keeps its green sky,** whatever its air is. From above, that air's edge is orange or yellow. *For the owner:* should its clear sky
  take the air's colour too?
- On an orange sky the enemy's red bar and name at the top stand out less than on others; the HUD's contrast setting helps.
- Mended with it: where a dust storm was still to come, or over, the distance was already, or still, a little grey from it. It comes and goes with the dust now.
- **The cost:** nothing more is drawn; the sky's reckoning, twice a second, takes the same 0.04 ms as before.

### Item 3: the games check

What was red on main, and whose fault it was (nine runs of 2026-12-23 and 24 read):

| Test | How often | At fault | What was done |
| --- | --- | --- | --- |
| `rifthelm_phone` 2, 6, 10 | since 0.9.100 | the game: the carrier's new tables' width rule took in the outfitting list too, wider than its column | mended |
| `rifthelm_settings` 6 | since 0.9.101 | the game: seven short names of the flight panel in English only | translated |
| `rifthelm_skins` 1 | always | the test: one skin's data is kept on purpose, for the paint shop's preview | it expects that one, and no other |
| `rifthelm_highwake` 6, 8 | always there, one run in four elsewhere | the test: which system the ship fled to, and whether a trader took fright and hid, were chance | it looks from the side with room, and nobody hides; passes in ten systems of ten |
| `rifthelm_index` 6, 9 | most runs | the test: it counted only the ground uploaded after a pause, and there it was all up by then | everything since arriving counts |
| `rifthelm_index` 4, 5 | 2 runs, 1 frame each | the runner: a pixel or two one shade off in one frame of hundreds (none in 4,225 here) | a pixel counts when it differs in all three redraws, not in any; a corner misplaced on purpose still fails it |
| `rifthelm_paints_game` 3 | 1 run | the test: the ship flew on between the pictures compared | the clock stands still; the same figures each time |
| `flashpoint_arms2` 40 | 2 runs | the test: 64 looks at a moving picture, too few on a slow machine | it looks until all is seen, for 40 s at most |
| `flashpoint_bulwark` 10 | 1 run | the test: it asked once whether a round was in the air | it watches every frame |
| `rifthelm_mouse` 1 | never there, always on a quicker machine | the test: it told the game where the pointer was, and Chromium then said where the mouse really rested | the mouse itself is moved there |

**Again, 2026-12-25** (red on main at three merges after that; eleven failed runs read, main's and branches'):

| Test | How often | At fault | What was done |
| --- | --- | --- | --- |
| `rifthelm_index` 5, `rifthelm_fill` 5, `rifthelm_batch` 2 | 6 runs of 11, a pixel or two | **the game**, not the runner as the table above had it: the blur of a ship's plating was worked out inside a branch, which GLSL leaves undefined, so pixels at its edges sparkled | worked out before any branch (`render.js`); 88 frames of 4,371 differed from themselves on GitHub's machines before, none of 5,587 after. `rifthelm_index` counts every difference again; `rifthelm_shaders_t` reads the shaders |
| `flashpoint_room` 9 (and 4, 7 on a busy computer) | 1 run | the test: it read the radio between the battle's step and the frame that writes the line; it held W for a set time, and counted its own delays as the battle's | it waits for the line; until the soldier has moved and fired, then stands; each battle's time against its own page's clock |
| `flashpoint_battle` 5 | 1 run | the test: a slow machine's first frames took longer than its second and a half | it waits until the battle runs |
| `rifthelm_wingcruise` 3 | 2 runs | the test, most likely: a ship the host told of just before its system was emptied stays a second and a half with a guest | it waits for none in sight, as long as for the rest; if one stays, the failure names it |
| `flashpoint_lobby` 17 | 5 runs | the test | track FM's, in #303 |

**A third time, 2026-12-25** (red on main from #309 on, the only failure of four runs): `rifthelm_save` 3, always. The game: the music's settings,
after the hints' and the wing's, took a new pilot's save past the 1,500 bytes the test allows. Settings groups that are as they begin are left
out of a save now (`settings.js` slim), and the limit stands.

**A fourth time, 2026-12-26** (red on main from #315 and #316 on; fourteen runs read, main's and branches'):

| Test | How often | At fault | What was done |
| --- | --- | --- | --- |
| `rifthelm_navicons` 13 | always | **the game**: the drydock is a new kind of target in the navigation list, and had the port's own icon and words | an icon and words of its own, in nine languages; the test knows eleven kinds, and checks the drydock's at every class of port (2a) |
| `rifthelm_groundcolony` 8 | always since #323 | the test: the port's screen says an unclaimed system by its sector's name now, and it compared the generated one | it compares with the name as it is shown |
| `rifthelm_voice` 5 | 2 runs | **the game**: the listener's wait grew by too little on an uneven line, so the latest pieces went on being lost (`voice.js`) | the 80 ms a piece is taken ahead are counted; too late from the third second on: 6.6 in 100 before, under 1 after. `rifthelm_voice_t` 5f2 checks it over 300 lines |
| `rifthelm_strobes` 2 | 1 run | the test: the strobe is lit for some 66 ms at a time, and a slow machine's frames could miss it for all of 3.2 s | it looks on until each light was seen, for 20 s at most |
| `rifthelm_wingcruise` 3 | 1 run (and most likely the two above) | the test: it wants both ships looked for and not seen, and could ask before the game had looked | it waits until the game has looked for both |

`rifthelm_deskfocus` 2 (1 run) was a branch's own, mended there before its merge (#326).

**A fifth time, 2026-12-26** (since the clock with hours, #339 and #343; seventeen failed runs read, main's and branches'):

| Test | How often | At fault | What was done |
| --- | --- | --- | --- |
| `flashpoint_quick` 8 | always since #343 | **the game**: a battle was drawn from the day, and contracts take two hours now, so the next one that day was the same battle again, on the port's board too | drawn from the battles the mercenary has fought as well (`flashpoint.js` seedOf) |
| `flashpoint_orbit` (stopped before 7) | always since #343 | the test: its first battle wins the assault outright, and it looked for another on that world, which can open the next day | it waits for the next day; 6b checks that the same day's board has other battles |
| `rifthelm_duel` 4 | 2 runs | the test: a shot of the rival's still in the air landed on top of the crash (seen here: 27 with one, 17.4 in each of 40 crashes without) | the rival is turned away and the air cleared before the crash |
| `flashpoint_words` 6 | always since #347 (found here) | the test: voice's words are kept in `voiceui.js`, where it did not look | it reads them too, and knows Insert as a key's name |
| `rifthelm_assault` 5 | always since #339 | the test: the orbit drifts now that the clock runs | mended in #343 already |

**For the owner, not changed:** an assault won outright (the enemy's ship sunk) leaves its system on the board for the rest of that day, as a
front outside any assault: it can be fought there again, both ships whole, for the same pay, until a new assault may open the next day.

**A sixth time, 2026-12-27** (the last fifteen runs on main, 639d838 to ac65ad1, all read; the first row alone made all of them red):

| Test | How often | At fault | What was done |
| --- | --- | --- | --- |
| `flashpoint_hud` 2, 8 | always since #365 | **the game**: with GitHub's font (wider than Inter) a line across the middle was made no smaller than half its size and reached the walls' lines; held upright, the orbit's lines came one too many and lay on the buttons | two lines where one would be under half its size; the orbit's lines as wide as an upright screen. Seen here with DejaVu alone, the same two; with Liberation Mono, wider still, three more, mended too. The test's wide letters are 0.16 em apart, no longer 0.09, so Inter shows it |
| `flashpoint_modes` 6 | 1 run | **the game**: what a guest bought in a tenth of a second without a picture was let go by the room's own clock (`fp-game.js` beat) | it goes with that step; the test buys between two pictures, which failed every time before. `fp-net.js` carry kept only the later of two steps' orders: both now (`flashpoint_net` 14b) |
| `flashpoint_perf` 4 | 1 run | the test: Chromium's software renderer begins at low quality, so it compared low with low, of two moments: chance | high and low set, of one held moment (67k points to 57k), and at least a twentieth fewer |
| `flashpoint_talk` 5 | 2 runs | the test: it asked once how fast the soldier runs; a page that draws nothing for a second leaves its soldier standing meanwhile | watched for as long as it talks |
| `rifthelm_batch` 2 | 2 runs | the test: draws averaged over three views, where none to a thousand lamps are lit from moment to moment | one frame drawn both ways, the one with the most lamps of thirty (1,099 draws to 34) |
| `rifthelm_lights` 4 | 2 runs | the test: the music's Now Playing card, with an amber line, came up over the world in one of its two pictures | the scene alone is in the pictures: 94 warm points with the lights on, 94 without |
| `rifthelm_airfight` 17 | 2 runs, and #399's own | the test: it shot down the first enemy ship in the list and waited for a fighter lost; the first can be an escort, counted apart | it takes a fighter. (With an escort chosen on purpose, none was counted as a fighter, and it passed only because the computer's ships shot two down meanwhile) |

**A seventh time, 2026-12-28** (main at 060e493, the first run with the sixth's mends in it: two failures, neither the game's):

| Test | How often | At fault | What was done |
| --- | --- | --- | --- |
| `rifthelm_lights` 10 | 2 runs of 2 | the test: the automatic resolution goes by the real clock, and on a slow machine it fell towards half between two of the pictures compared, where most of the towns' small lamps are gone (seen here with the resolution set to half: the same failure) | automatic resolution off in it, as in the other tests that compare pictures |
| `flashpoint_talk` 5 | 1 run | the test: a speaker's name goes from the others' screens 0.4 s after the last piece of voice, and the test looked once, which could fall into a slow machine's pause (seen here with the speaker's page held up for a second: the old test fails, the new one passes) | every name either page shows is kept while Ada talks: hers alone to her own side, none to the other |

**An eighth time, 2026-12-28** (main was green at 7c90b91, 115532b and 1e699ed, red at c71a694; every failed run after 060e493 read, main's and branches'):

| Test | How often | At fault | What was done |
| --- | --- | --- | --- |
| `flashpoint_quick` 6, and 8 and 9 after it | 3 runs (12f2b49, d75d2ec, main at c71a694) | **the game**: opening a battle stops a page for as long as it takes to make its field and its models (3.7 s here, with three pages on two cores), and after ten seconds without a word the host gave the newcomer up for lost. It worked the other way too: a host whose page stopped so long lost everyone in the room as the battle began. (Seen here with the page stopped on purpose: the same failure, to the tenth of a second of battle time) | whoever opens a battle has 45 s, until their game has played on for two; the host says that the battle begins before its page makes it; and a page that was stopped itself first reads what was said meanwhile. After that, ten seconds are ten seconds. `flashpoint_quick` 6 stops the third page for 12 s on purpose now; `flashpoint_room_t` 28 to 31 |
| `rifthelm_airpvp` 2, 7, 12 | 1 run (main at c71a694) | the test: it took the first pilot to come for the one whose game runs the orbit, and on a slow machine the other's page can have the orbit in front of it sooner, and is given it, as it should be (seen here with the first pilot's page stopped as it opens) | it asks whose game runs the orbit; and it waits for the line it reads, where a run that a bot asked for can stand first |
| `rifthelm_ultra` 8 | 1 run (d75d2ec; green on main at c71a694) | **not known**: with Reduce motion on, two pictures of the sky one after the other differed at 95% of their points. None of 330 pairs here did, 105 of them with the clock made to jump | not mended; the failure prints both pictures' size and light and where the ship looked |

**Read on 2026-12-29:** main was red once more, at 9a7f481, and green at the next four runs that finished (0cf00b3, 23c23e2, 93d66f6, f5cf236). Its three failures
are other tracks': one of voice's (a touch button missing beside the talk mark; track FC), `rifthelm_carrierguest` 3 (known), and `rifthelm_padnav` 21 (track rt).

**Read on 2026-12-30:** green at the last three runs that finished (4903d35, 5022ed6, 2093f2a); the ones between were ended by the next merge.

**A ninth time, 2026-12-31** (green at 7011a28, 7705697 and ec0a521, red at 06ffe6f and ee53c31; both failed runs read; `notes/fp-fe-games8.md`):

| Test | How often | At fault | What was done |
| --- | --- | --- | --- |
| `rifthelm_carrierdeck` 9 | 2 runs of 2 | the test: a save asked for while another is under way follows it up to a second later, and the test read the last one 0.15 s after asking (seen here with its waits before that made shorter: the old test fails 2 times of 2, the new one passes) | it waits until the game has no save left to write, then checks what it did |
| `rifthelm_carrierguest` 3 | 1 run of 2, and now and then since 2026-12-29 | **the game**: one who joins a wing is told alone who may dock on the host's carrier. If the owner closed the deck before the wing's next word (once a second), that was the same as the last word from before they joined, so it was not sent, and the guest was still given a pad | after someone is told alone, the wing is told whole again; `rifthelm_carrierguest` 2a does the three things in a row, and fails without it |

The others red in those runs were each a branch's own or already mended: `rifthelm_graveyards` 2 (#406), `rifthelm_carrierguest` 3 (once at 2d11613,
green on main since), `flashpoint_controls` 1b (#400), a port taken for a folder (#411).

**A tenth time, 2027-01-01** (red at a94e02c, 3e61c35, ed45460 and 188ce64, all four read; a94e02c's third failure, `rifthelm_carrierdeck` 9, is the ninth's):

| Test | How often | At fault | What was done |
| --- | --- | --- | --- |
| `rifthelm_prologuewords` 2 | 4 runs of 4, since #478 | **the game**: on the school's bulletin board the kind of a job had a column of 88 px, and with GitHub's font, wider than Inter, the French "récupération" is 95 px (seen here with DejaVu alone) | the column is as wide as its word, and 88 px at least. Found with it, with DejaVu alone and the HUD at 150%: in German a task's count ran 2 px past her panel; it goes under the task where there is no room beside it |
| `rifthelm_wingcontest` 11, 12 | 3 runs of 3, since #480 | the test: under the limit by spheres a ship three seconds ahead in the open has more room, so it goes faster by the moment (here 2.2 to 3.0 million km/s in a second and a half), and the test's pilot stayed at 45% throttle, with speed to spare, and fell behind | the pilot keeps pace with it, 8% faster than it goes and never over the limit. The new limit stays on in the test |

**An eleventh time, 2027-01-01** (green at 4a68c53, red at 481b4d6 and d48d9cd, one test each):

| Test | How often | At fault | What was done |
| --- | --- | --- | --- |
| `rifthelm_duel` 4 | 1 run (d48d9cd) | the test: two ships of the same weight lose the same share of their shields in a ram, and it wanted yours to be the same or more, to the last of sixteen digits (17.345823790855547 against 17.34582379085566) | of the same weight, the same share within a thousand-millionth; of different weights, the lighter more, as before |
| `flashpoint_talk` 12 | 1 run (481b4d6), and 1 before (the sixth's) | **not known**: on a phone in a battle the mark said TALKING, and the other page heard nothing for three seconds. Green in the two runs after | not mended; voice's (track FC) |

**A twelfth time, 2027-01-02** (green at d7598e3, red at 1c064a0):

| Test | How often | At fault | What was done |
| --- | --- | --- | --- |
| `flashpoint_talk` 5, and 14 with it | 1 run (1c064a0; its like once before) | the test. The soldier stood still while Ada talked. A page that has drawn nothing for a second leaves its soldier standing, as it should (`fp-game.js` `beat`), and the test gave it six seconds, by the clock. That GitHub's machine drew nothing for so long is read from the failure, not seen: with the frames held back for 15 s here every value of it came out the same. 14, an error, was the test's own timer, left running after 5 failed | the soldier must run within ninety frames drawn while it talks, and 45 s at most. With the frames held back it passes; with a soldier who really does not run it fails; how many were drawn is now in the failure's line. The timer always stops |

Not mended in the sixth: `rifthelm_airfight` 17b (1 run), pilots' (track FM), and `flashpoint_talk` 12 (1), voice's (track FC). None of them in the five
runs from 0ac6c03 on.

"focus-without-user-activation is not allowed" is Chromium's own notice, not the kit's fault: any framed page that calls `focus()` before
the first click there gets it, a blank one too, and the games' dialogs rightly put the keyboard on their first button. It shows in
the sessions' browser, not on GitHub. `tests/notices.js` has its exact words, and only they are left out of the "no errors" checks.

## Part D11. Chat, typed and spoken, in both games
The owner, 2026-12-24: "Typed and voice chat for both Rifthelm and Flashpoint, with separate channels for system/instance
and team. Galaxy chat channel is available while docked at a port or in the Flashpoint lobby."

**Status:** step 1 built (Rifthelm 0.9.110; RudolfOS's `rudolf-duel` in a pull request of its own): typed chat in System or
Instance and Team at all three relays, `net.js`, `chat.js`, the filter; docs/duel-protocol.md, "Typed chat". Step 2's first half built (Rifthelm 0.9.112): Rifthelm's screens, for wings and
duels. Step 3's groundwork built (Rifthelm 0.9.116): the microphone tested (below), voice at the Library's two relays, in `net.js` and
`voice.js`. Step 2's second half built: Flashpoint's screens (`fp-chat.js`), so typed chat is whole in both games. Voice in `rudolf-duel` built (RudolfOS, 1.6.5): a home network
carries speech as the Library's two relays do. The microphone from Rudolf OS built (item 6; RudolfOS, 1.6.5, `desktop/gamemic165.js`, in a pull
request a fresh Claude session reviews before the merge; the game kit's `RG.mic`, 1.10.0). Next: voice's screens in both games, kept off where
typed chat was off then (quick match; it has typed chat by choice since 2026-12-27, and no voice); then Galaxy.
**Voice's screens built** (`voiceui.js`, both games), so steps 1 to 3 are whole. Next: Galaxy (step 4), which waits for the online relay and for
the question under "Still open".
Mended after it: speech broke up on a computer that draws slowly (`voice.js`, below).
- **May a game in its closed-off frame open the microphone? No, so the desktop records** (item 6). Measured on 2026-12-24 with a page served
  and framed as rudolfd and the desktop do a Library game (a sandbox without an origin), in Chromium 159.0.8154.112 and in
  WebKitGTK 2.52.6, the latter in `rudolf-webkit` (Lite) and in `capprobe163` (Native's capture setup):

  | | Chromium | Lite | Native |
  | --- | --- | --- | --- |
  | as games are framed today | refused | refused | refused |
  | the frame allowed `microphone` | **refused**: "Invalid security origin" | refused | refused |
  | the frame allowed `microphone *` | **refused**, the same | opens, but gave only silence | opens, with sound |
  | `microphone` taken from the frame again while it records | | goes on recording | goes on recording |
  | the frame closed | | stops | stops |
  | the desktop's own page opens it, and stops its track | opens, stops | opens with sound, stops | opens with sound, stops |
  | Opus coded and decoded inside the game's frame | yes | yes | yes |

  Chromium refuses any page without an origin, whatever it is allowed, and giving a game an origin would give it the desktop's
  storage. On WebKit it could be opened, but taking the permission back would not close it. So, on all three alike: the desktop opens the
  microphone, only for the game that was allowed and only while that game has voice on, and hands it the sound through the game kit (a piece
  of 48,000 Hz, one channel, as `voice.js`'s `feed()` takes it); refusing in Settings, closing the game or locking the
  screen stops the desktop's own track, which closes it at once. *Not measured:* a real microphone, and Chromium's sound from this
  machine's made-up one (it opened, and gave silence; with Chromium's own stand-in microphone the sound arrived whole).
- **The microphone, as built:** the desktop asks "Rifthelm wants to use the microphone", once, only for a game the Library signed whose PKGINFO says
  `permissions = microphone`, after a click or a key (a gamepad's button is not one to a browser, so turning voice on wants a click or key; talking
  by a gamepad's button then works). It opens as voice is turned on, hands over sound only while the player talks, and is closed after 60 s
  (*start*) without a word, by the lock, the screen saver, the window minimised or on another workspace: the next word opens it again. Taken
  back in Settings, or the game closed or its frame gone to another page (from one game to the other too), it is over and must be turned on again.
  Flashpoint and Rifthelm are one package, so one answer is for both. Tried in all three engines with a made-up microphone: a tone arrived whole,
  48,000 a second, and `voice.js` packed it. *Not tried:* a real microphone, and what its echo cancelling does on Lite and Native.
- **Voice at the relay** (docs/duel-protocol.md, "Voice"): the channels, places, sides and the host's word are typed chat's, by the same code. Off
  until a player turns it on: until then the relay sends them no sound and passes none on from them. Four speak at once in a
  channel (*start*). Speech has a limit of its own, so it never costs a game its messages; somebody whose line is behind is sent none.
- **On a home network** (`rudolf-duel`): the Library's own voice checks for a relay (`tests/rifthelm_voice_t.js` 1a to 1p) were run against it and pass
  unchanged, 16 of 16; RudolfOS's `duelvoice165_t.sh` runs `tests/rifthelm_voice_browser_t.js` through it (so a change to how that
  test starts or stops its relay wants one there).
- **`voice.js`:** 60 ms pieces of about 180 bytes; the first of a spell waits 0.12 s, more (0.4 at most) where they come unevenly; a key
  held for a minute lets go by itself. Played in all three engines through the Node relay: whole on an even line, and over 50 to 300 ms with
  5 in 100 lost, 83 to 98 of 100 of it heard.
- **On a page that draws slowly** (a weak computer in a big battle) speech broke up, since a page looks for what is to be played only
  between two pictures: at 0.1 s a picture 93 of 100 was heard, at 0.2 s 48, at 0.3 s 29. `pace()` measures the page's pauses, takes pieces
  sooner and lets speech wait longer (0.9 s at most), only while it is that slow: now 100, 98 and 96.
- **The screens** (`chatui.js`, made for both games): / opens the line and \ opens it on the other channel (both free in the two
  games, and in Settings › Controls); Tab changes it in the open line; a CHAT button on touch, a Chat button in port, on the map and on a duel's
  result card. A wing opens on Team. The last six lines (two on a phone) stay 9 seconds. Mute and Block are on every name in the
  open line and on the Wing screen, where the host can also silence one for everyone. The checkbox is in Settings › Language and
  accessibility, with the names blocked. Nothing shows where the relay does not carry chat.
- **Voice's screens** (`voiceui.js`, made for both games): *Turn voice on* is in chat's open panel, with a sentence saying who hears
  whom; it is off again when the wing, the duel or the room is left. Hold ] or Mouse 4 for Team, Insert or Mouse 5 for System or Instance (in
  Settings › Controls, a gamepad's button too, none at first; the letters are all taken in Rifthelm); a TALK button on touch, on the channel typed chat is on. The mark, MIC OPEN
  or TALKING: Team, stands at the foot of chat's lines and over every card, with the names of those who talk beside it. A name in the panel has a
  loudness of its own (0 to 200%, kept by name); Mute and Block silence the voice too. Settings › Language and accessibility: How to
  talk (a key held, or the microphone open) and the volume, which is apart from the game's own sound. Without a microphone, or refused one, a
  player may still listen.
- **The open microphone** sends only what is well over the quietest of the last five seconds, and always to Team (in a duel, the other
  pilot), never by itself to the other side.
- **Not tried:** a real microphone or headset, voice between two real computers, Lite and Native with these screens.
- **Flashpoint's** (`fp-chat.js`): the lobby opens on Instance, a battle on Team; the channel chosen since stays until the next battle or lobby.
  Over a battle the lines stand at the left, between the radio's and the suit's figure; on a card (the lobby, the fitting, the slip) they stay, at
  its foot or beside it. The mouse is let go of while the line is open, so a name can be clicked, and taken again after. The host's
  Silence is on the names in the open line. The checkbox is in Settings › Language and accessibility. The filter also hides rude names in the
  room's list, over soldiers, in the scores and in the kill feed.
- **Sides from the lobby on:** the relay learned a guest's side only once their page drew the battle. The host's game now tells it as soon as one is
  chosen, its own too, so Team works in the lobby; somebody waiting without a place in a battle has no Team. Only a relay with chat is told so.
- **Keys:** while the line is open none reaches the ship, and mouse flight lets go of the mouse. The keys Rudolf OS's Chromium
  desktop sends on, when the keyboard is off the game's frame, are written into the line; a language that composes its characters (Chinese, Japanese,
  Korean) needs the keyboard in the frame itself, which is to be tried on a computer.
- **Found on the way:** a star's id has signs the relay refuses as a place, so every pilot was "nowhere" and a System line would have
  reached the whole wing: the game now sends a code made from the id (`placeOf`). And a guest was not told who joined after them,
  nor who had left: the host tells the whole wing now.
- **Left for later:** removing a pilot from a wing (item 8; Flashpoint's rooms have it at the relay); names on the HUD's ships are not
  filtered, only those in chat, on the Wing screen and in "joined" and "left". A duel's pilots have no names, so there it is mute only.
- **Who hears what:** a guest hears and writes nothing until the host's game has welcomed them, so a changed game that joins with
  the code and says nothing does not listen in. The writer gets their own line back from the relay, so all see one order.
- **System in a wing:** each game says which system it is in, and the relay compares. A wing's System line reaches those in it only.
- **The honest limit:** sides are the host's word (item 5), so a host who changes their game can put themselves on the other
  side and read its Team lines. Their game decides the whole battle, so they know the rest already.
- **A block is by name,** all that one game knows of another's player: somebody who takes a new name is not known again.
- **The filter** uses all nine lists whatever language the player reads. A word that is ordinary in another of the nine (the French
  *con*, the German *dick*) is hidden only for players of the language where it is rude. Mild words (damn, hell, crap) are left,
  as are three-letter names with digits (A55, F4G). Checked against dictionaries of the nine languages, some 1.8 million words, and every
  string of both games.

1. **The channels:**

   | | Rifthelm | Flashpoint | Typed | Spoken |
   | --- | --- | --- | --- | --- |
   | **System / Instance** | everyone of the room in your star system (a duel: the other pilot) | everyone in the battle, both sides | yes | yes |
   | **Team** | your wing, wherever they are | your side (Bulwark: the squad) | yes | yes |
   | **Galaxy** | everyone online who is docked or in a lobby, of either game | the same | yes | no (the owner, 2026-12-24) |

   Over an assault with pilots (Part D8), Instance is the ground and the orbit together, and Team is your side of both. A
   ship that undocks and a mercenary whose battle starts leave Galaxy; what was said meanwhile is not shown on return.
2. **Typed:** a key opens the line (*start*: a key free in both games, set in Controls; a button on touch), and another
   changes the channel. The game goes on behind it and the keys typed do not fly the ship. 200 characters, 1 line a second.
   The last lines stay a few seconds over the HUD, coloured and named by channel. Shown as plain text only: no links
   opened, no HTML.
3. **Spoken:** push to talk (*start*), or open microphone by choice; a key for each channel. The microphone is off until
   the player turns voice on, and a mark shows whenever it is open. Each speaker's name shows as they talk, with their own
   loudness and a mute. Others' voices lower the game's sound a little.
4. **How voice travels:** through the relay, never straight between players, because a direct connection would show each
   the other's address, which the relay promises not to do. Sound is packed small (Opus, about 24 kbit/s) and sent 17
   times a second only while someone talks; one person talking adds about 7% to what a full room sends the relay.
5. **Who hears what is the relay's to enforce,** not the games': the host tells the relay who is on which side, and the
   relay sends a team's words to that team only, with the sender's seat written by the relay as it is for the game's
   messages. Chat passes the host by, so a host's game cannot alter it.
6. **The microphone on Rudolf OS:** through the desktop's own permission for an app's microphone, which Rifthelm must ask
   for, and which can be taken back in Settings. *To test first:* whether a game in its closed-off frame may open the
   microphone itself, on Chromium, Lite and Native; if not, the desktop records and hands the sound to the game that was
   allowed. That would be a new way in to the microphone, so Claude builds and reviews it.
7. **On a LAN:** System, Instance and Team, through Rudolf OS's duel service. Galaxy needs the online relay.
8. **Keeping it decent.** Team and Instance reach strangers in quick match, and Galaxy always does. With the first version:
   - Galaxy, and voice with strangers, are off until the player turns them on, with a sentence saying who can hear;
   - mute and block on every name, kept in the player's settings; the host can silence or remove someone in their room;
   - **a profanity filter** (the owner, 2026-12-24) for typed chat: a checkbox in each game's Settings, "Filter profanity in
     chat", on at first (*start*). It hides the words on the screen of whoever has it on, in every channel, and changes
     nothing for others or for the writer. A word list for each of the nine languages, our own, matched on whole words so
     that ordinary words holding one are left alone, and through the usual disguises (digits for letters, spaces,
     repeats). Player names go through it too;
   - limits on how fast anyone writes, and none for links since none are drawn;
   - the relay can shut someone out of Galaxy. It knows only an address and a mark the game makes for itself, and either
     can be changed, so this slows a troublemaker and does not stop one.

   **Report** waits for the first major patch after launch (the owner, 2026-12-24). It would send what the reporter's own
   screen showed (the last two minutes of typed lines, no sound) to an address the owner chooses, telling the reporter what
   is sent. Until then the owner hears of trouble only if a player writes to them.
9. **Nothing is kept:** the relay stores no words and no sound. The privacy policy says so.
10. **What Galaxy costs:** hundreds of players may sit connected saying little. The relay on Cloudflare must use its
    sleeping connections for this channel (it does not use them today): kept awake all day, that one channel would take
    about five sixths of the free plan's daily time by itself. *Start*: 200 people a channel, then a second one.
11. **Tests:** nobody hears another team, a wing or a room they are not in, checked at all three relays with forged
    messages; markup in a line shows as text; the keys typed do not reach the ship; the microphone closes when the game
    does; the filter's checkbox in both games, and ordinary words in nine languages that it must leave alone; voice with 50 to 300 ms of delay and lost packets.

## The order
One pull request a line, each marking its part here and moving both versions on.

| | What | Who | Waits for |
| --- | --- | --- | --- |
| 1 | D1: a battle of many players | Claude (the owner, 2026-12-24: "Build that part here") | the plan agreed |
| 2 | D2: protocol 3 in the Library's relays, the load test | Claude | the plan agreed |
| 3 | D3: the match over a network | Claude | 1, 2 |
| 4 | D4: the lobby; king of the hill by code | free agent | 3 |
| 5 | D5: the LAN service (RudolfOS) | Claude | 2 |
| | **The owner and friends play. What they find comes before the next line.** | the owner | 4, and 5 or the relay |
| 6 | D6: the other battles; Bulwark's squads; quick match (two PRs) | free agent | the play test |
| 7 | D7: Contraband drops; D9: trade in a room (built) | free agent | 6 |
| 8 | D8: pilots in orbit (three PRs, built) | Claude, with a free agent | 6 |
| C1 | D11: typed chat, System or Instance and Team, in both games; mute, block, the profanity filter and its checkbox | Claude (the relays), free agent (the screens) | 2, 4 |
| C2 | D11: voice in the same channels; the microphone's permission (built) | Claude | C1, 5 |
| C3 | D11: Galaxy | Claude | C1, the online relay, "Still open" below |
| later | D11: Report | Claude | the first major patch after launch |
| any | D10: the finish (several small PRs) | free agent | nothing |

C1 is in before the play test if it can be, since people playing together will want it first.

## Decided (the owner, 2026-12-24)
1. **An online relay:** yes, on Cloudflare's free plan until it runs short. The account and the deployment are the owner's
   own steps (`tools/duel-relay/README.md`), once Part D2's protocol 3 is merged.
2. **The host leaves:** the battle ends; paid for the time fought, no win or loss.
3. **Friendly fire:** off in co-op and quick match; the host's choice in a room by code, with the fine.
4. **Gear:** quick match capped at Advanced; rooms by code are the host's choice.
5. **The black market between players:** trade in a room first; the service only if it is wanted later.
6. **Chat:** typed and spoken, in both games, with System or Instance, Team and Galaxy channels (Part D11). This took the
   place of the draft's set radio lines only.

7. **Reports** wait for the first major patch after launch; **a profanity filter** with a checkbox in each game's Settings
   comes with typed chat; **Galaxy is typed only.**

## Still open (it does not hold up Parts D1 to D6)
**The law on chat between strangers.** Some countries put duties on whoever runs such a service, more so where children may
use it (an age limit, a way to complain, records); a way to complain may be one of them, which bears on when Report comes.
Claude is not a lawyer: the owner should have this checked before Galaxy and quick match's chat open to the public. Rooms by
code among friends come first either way.
Since 2026-12-27 a quick match carries typed chat for those who turn it on (Part D6). Nobody can reach it yet, as quick match needs the online relay
(`RELAY` in `net.js` is empty): have this checked before that is set.
