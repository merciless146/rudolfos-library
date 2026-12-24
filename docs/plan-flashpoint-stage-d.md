# Flashpoint, Stage D: together and finished (plan, draft)

Asked for by the owner, 2026-12-24 ("Draft the stage D plan"). It is entry 8 of "The next items" in
[plan-flashpoint.md](plan-flashpoint.md) and covers what that plan leaves for Stage D: Part 6 (rooms), Part 2c items 6 and
8 (Contraband drops, the black market between players), Part 5 item 10 (pilots in orbit) and Part 7 (the finish).
**Nothing here is built, and none of it is built until the owner has agreed it.** The choices that are the owner's are
together under "To decide", each with a recommendation. Numbers marked *start* are tuned in play.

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
King of the hill by room code. **The first version to play with real people.**

1. **The lobby:** Play together, from the contract board: host (the kind of battle, the place, the difficulty of the bots,
   who may join), join by code, or a LAN game found. Two columns of eight, choose a side, ready; the host starts, and can
   start with bots in the empty places.
2. **Whose galaxy:** the host's contract, world, day and orbit. The battle's mark on the war goes into the host's galaxy
   only; each guest keeps their own.
3. **What a guest takes home**, in their own save: pay, standing, the record, and the stock their lost clones used.
4. **Names and manners:** the pilot names of the players in the room are shown to it. No free text and no voice: a radio
   wheel of set lines, in each listener's own language. The host can remove a player, who cannot return to that room.
   Anyone can hide the names of others.
5. **Different versions** are refused with the message duels give.
6. **Friendly fire** as decided below, with Part 2d's fine if it is on.

## Part D5. The LAN
Rudolf OS's side: `rudolf-duel.c` takes protocol 3, 16 seats and as many connections, and says what it can hold so a game
on an older Rudolf OS says "This computer's Rudolf OS hosts up to four". It keeps its confinement, the firewall rule for
private addresses only, and runs only while hosting. Its fuzz test and host tests grow with it. In RudolfOS, reviewed by
Claude before the owner merges, and in a beta before Part D4's LAN button shows.

## Part D6. The other battles, and quick match
1. Team deathmatch, Dreadnought and king of the hill by quick match and by code. A quick match starts at 16, or after 60 s
   (*start*) with bots, and people may join until three quarters of it is over.
2. **Bulwark's squads** of up to six people; Core Security's soldiers and bots fill in; the waves grow by the squad as
   they already do. The quartermaster's break ends early when all are ready.
3. Tours and security contracts can be hosted: friends join your contract's battle.
4. **The measurements** of Part 6 item 3 (messages, bandwidth, the host's frame time on the Vivobook and the Dell, how
   late a hit feels) written here before any thought of more than sixteen.

## Part D7. Contraband drops
Part 2c item 6 as decided: at most one a match, 1% to 5% by how well you played, none against bots alone. *Start*: at least
four people, on both sides in PvP or one squad in co-op, for at least five minutes. The needle lance comes this way.

**The honest limit:** saves are kept on players' computers and the host's game decides the match, so someone who changes
their game can give themselves anything in their own save. That harms nobody else until items can be sold to others, which
is why the online black market (Part D9) is a separate choice.

## Part D8. Pilots in orbit
Part 5 item 10: up to 8 pilots of Rifthelm, 4 a side, over the ground battle of the same room.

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
Part 2c item 8. This is the one piece that needs a service that **keeps** things: listings, who sold what, and an identity
for each mercenary. The relay keeps nothing today.

1. **The service** holds an item while it is listed, takes the fee, and gives the item and the money to the right people.
   30 days, 2%, as decided.
2. **What it can and cannot promise.** It can make sure an item it holds is sold once. It cannot know that an item was
   truly won, because the game that says so runs on the player's computer. It can only make cheating slow: an item is
   listable if the match's drop was reported the same way by most of the players in it, with a limit a mercenary a week.
3. **What it brings with it:** an identity made by the game for each mercenary, a privacy policy entry (it would store
   data about players, which nothing of Rifthelm does today), backups, and someone to look after it.
4. **The small version instead:** trade inside a room. Two players in one lobby offer items and money and both agree;
   nothing is stored anywhere. It needs only Part D4.

## Part D10. The finish
Runs beside the rest; none of it waits for rooms.

1. **A review of what Part 7 asks for** against what is there, written down first, since the plan does not say what is
   done: sound, captions, HUD, every string in the nine languages, low detail on each model.
2. **The small gaps:** long sights sway more at close range; rockets that lock on; turrets to take or destroy; dirt
   washed off by rain; the bonus that waits at the employer's port; the galaxy's glow, eclipses and coloured haze.
   Vehicles to drive are a plan of their own.
3. **The games check on GitHub** green again on main, so that a red one means something.
4. **The Library's listing:** Flashpoint's own pictures and text, and "against bots" taken out once Part D4 is in.

## The order
One pull request a line, each marking its part here and moving both versions on.

| | What | Who | Waits for |
| --- | --- | --- | --- |
| 1 | D1: a battle of many players | free agent, reviewed by Claude | the plan agreed |
| 2 | D2: protocol 3 in the Library's relays, the load test | Claude | the plan agreed |
| 3 | D3: the match over a network | Claude | 1, 2 |
| 4 | D4: the lobby; king of the hill by code | free agent | 3 |
| 5 | D5: the LAN service (RudolfOS) | Claude | 2 |
| | **The owner and friends play. What they find comes before the next line.** | the owner | 4, and 5 or the relay |
| 6 | D6: the other battles; Bulwark's squads; quick match (two PRs) | free agent | the play test |
| 7 | D7: Contraband drops | free agent | 6 |
| 8 | D8: pilots in orbit (three PRs) | Claude, with a free agent | 6 |
| 9 | D9: trade in a room, or the service | by the choice below | 7 |
| any | D10: the finish (several small PRs) | free agent | nothing |

## To decide (the owner)
1. **An online relay?** Without one, rooms are LAN only. *Recommended:* yes, on Cloudflare's free plan until it runs
   short. The account and the deployment are the owner's own steps, as the relay's README lists them.
2. **The host leaves: what then?** *Recommended:* the battle ends; everyone is paid for the time they fought, no win, no
   loss, no standing moved, no drop. Handing the battle to another computer is possible later but not in the first version.
3. **Friendly fire between people?** *Recommended:* off in co-op and quick match; the host's choice in a room by code, with
   the 100 SU fine.
4. **Better gear against new players.** A Prototype item is 30% stronger than Standard. *Recommended:* quick match caps
   everyone at Advanced; rooms by code are the host's choice.
5. **The black market between players.** *Recommended:* trade in a room first (D9 item 4), and the service only if people
   play enough to want it.
6. **Words.** *Recommended:* set radio lines only, no typed or spoken chat.
