# Rifthelm duels over a network: the protocol

Rifthelm 0.5.2. Two people's games in one duel, on a LAN or online. Both games connect to a **relay**, a
WebSocket server that pairs them and passes their messages between them. A browser page can't accept connections,
so even on a LAN one computer runs a relay:

- **Online:** the duel relay (`tools/duel-relay`): `relay.mjs` (Node, on any host) or `worker.mjs` (Cloudflare
  Workers, a Durable Object per match). It has room codes and a quick-match queue. The game's address for it is
  `RELAY` in `apps/rudolf-rifthelm/www/net.js`; while that's empty, Online shows as "not set up yet".
- **LAN:** Rudolf OS's duel service (`rudolf-duel`, Rudolf OS 1.6.1). The host's game asks for it through the game
  kit (`RG.lan.host`). It runs only while that player hosts, holds one room, and is announced on the network by
  mDNS (`_emberduel._tcp`). The other player's game finds it there (`RG.lan.find`) and joins.

The protocol is the same everywhere, and so is the game's code (`net.js`). Only where the relay is differs.

## The relay's part

Every message is one WebSocket text frame holding a JSON object, at most 8 KB.

The first message from a player:

    {"t":"hello", "proto":1, "game":"rifthelm", "ver":"0.5.2", "want":"host" | "join" | "quick", "code":"ABC234"}

- `host`: the relay makes a room and answers `{"t":"room","code":"ABC234"}`. On a LAN service the room's code is
  fixed when it starts.
- `join` with `code`: joins that room. Answers `{"t":"error","why":"room"}` if no such room is waiting,
  `"full"` if it already has two, `"version"` (with the room's `ver`) if the game or version differs.
- `quick`: the first waiting quick-match room of the same game and version, or a new one. Answers `{"t":"wait"}`
  while it waits.

Once two are in a room, each gets `{"t":"paired","role":"host"}` or `{"t":"paired","role":"guest"}`. From then on,
every message beginning `{"t":"g"` passes to the other as it is. When one goes (closes, or is dropped), the other
gets `{"t":"left"}` and the relay closes it too. The room goes with them; nothing is kept.

Errors are `{"t":"error","why":...,"text":...}`, then the relay closes the connection. `why` is one of `bad`
(not a hello the relay knows), `version`, `room`, `full`, `busy` (too many rooms; or a LAN service already
hosting), `limit` (too big or too fast) and `time` (no hello within 10 s, nobody joined in 10 minutes, or a paired
player silent for 60 s).

**Limits:** 8 KB a message; 90 messages a second with a burst of 180 (a game sends 30, and a ping a second); 2,000
rooms; 20 connections from one address at once (the Node relay; Cloudflare's own limits cover the Worker).

**Privacy:** the relay never tells a player the other's address, and logs nothing about players. The game sends
nothing anywhere but the relay the player picked for a match.

### Protocol 2: co-op wings of up to four (Rifthelm 0.6.0)

For Rifthelm's co-op wing (docs/plan-rifthelm-pilots.md, P5). The same relays (Node, the Worker and Rudolf OS's
`rudolf-duel`) take both protocols; protocol 1 (duels) is exactly as above.

    {"t":"hello", "proto":2, "game":"rifthelm", "ver":"0.6.0", "want":"host", "size":2-4}
    {"t":"hello", "proto":2, "game":"rifthelm", "ver":"0.6.0", "want":"join", "code":"ABC234"}

- `host` with `size` (2 to 4: the host and up to three guests): answered `{"t":"room","code":...}` as before.
- `join`: each guest is given the lowest free seat, `{"t":"paired","role":"guest","id":1-3,"size":N}`, and the host
  is told `{"t":"joined","id":N}`. `"full"` once every seat is taken; `"room"` for a duel's room (or a wing's code
  given in protocol 1).
- No `quick` in protocol 2 (`"bad"`): quick match stays duels-only.
- **Messages:** the host's `{"t":"g"...}` go to every guest, or to one when they begin `{"t":"g","to":N,`. A guest's go
  to the host only, the relay adding the seat: `{"t":"g","f":N, ..., "t":"g","f":N}`. The seat is written first and last: the
  guest's own text lies between, and written only first, a guest's own `"f"` was the one read (Rifthelm 0.9.83). The
  kind (`"t"`) is written last for the same reason: a guest's own `"t":"left","id":1` was read as the relay's word (0.9.85). The
  game also refuses a message whose `"f"` or `"t"` is not the one at the start of its text. Guests never hear each other directly: the
  host's game passes on what they need.
- **Leaving:** a guest gone (closed, or dropped) frees their seat, the host gets `{"t":"left","id":N}`, and the room
  stays open for another; a room left empty waits 10 minutes again. The host gone: every guest gets `{"t":"left"}`
  and is closed, and the room goes.
- The limits are protocol 1's, per connection. The host's game sends once for the whole wing.

The games' own part (net.js `room()`): each guest says `{"k":"hi","proto":2,"ver","pilot"}`; the host answers
`{"k":"welcome","id"}` or `{"k":"bye","why"}` (`version`, or its own rule: `hardcore`, a Hardcore host taking only
Hardcore pilots) and the relay frees the seat when the guest closes. Pings go both ways as in duels; a guest silent
for 10 s is let go by the host, and a host silent for 10 s ends the guest's session. In a Flashpoint battle's room whoever is
opening the battle has longer: 45 s, until their game has played on for two seconds, and for a minute at most (`opening()`, `opened()`);
a page that was stopped itself blames nobody for that time.

### Rifthelm's wing messages (0.6.1, `wing.js`)

Over protocol 2, after the welcome. Coordinates are relative to each message's centre `o` (the sender's ship), so
they stay within the relay's reach however far the system's worlds are.

- `{k:'wing', star, at, name, day, o, names}`: the host to a guest just welcomed, and to all when its system changes.
- `{k:'st', n, star, at, name, day, o, ps, np, sh}` (the host, 15 a second): every member's ship (`ps`: seat, flight
  state, model, name, condition, cloak 0/1/2, docked), the NPCs near any member (`np`: details when first sent and
  every 3 s), and the shots in flight (`sh`: `tg` the target's seat, `fr` the guest whose shot it was). Kept under
  the relay's 8 KB by dropping shots, then NPCs.
- `{k:'in', n, star, o, me, m, nm, c, ck, d, sh, ev}` (a guest, 15 a second): its ship, shots, and claims
  (`ev`: `{e:'hitN', i, dmg, kind}`).
- `{k:'hit', dmg, kind}` (the host to one guest): an NPC's shot hit them. `{k:'kill', i}`: their claim destroyed it.
- `{k:'jump', to, at, name}` (the host to all): its jump, for the guests to follow.
- (0.6.2) `wing` also carries `mk` (the host's market records for the system's ports) and `cl` (its colonies there);
  `ps` and `in` carry `pd`, the pad a member holds (`[port, pad]`).
- (0.6.2) `{k:'mkt', key, e}` (the host to all): a market record changed. `{k:'trade', key, good, qty, sold, day}` (a
  guest to the host): their trade, for the host to record in its market.
- (0.6.3) `{k:'shares', ms}` (the host to all when anything in it changes, and to a guest just welcomed): the
  missions it shares (`ms`, `wing.js` packMission: what each is, its deadline, the work done `p` as `{k, s, d, v, u}`:
  kills, seconds in the system, the depot, delivered, surveyed; `done` once it's over, sent once more). `{k:'mp', id,
  p}` (a guest to the host, when it changes): the work done on a copy the guest took, merged into the host's (never
  undone; kills only as the host's game counted them).
- (0.6.4) Roaming: `{k:'world?', star}` (a guest to the host, on entering any system) asks for the host's galaxy's
  records there; `{k:'world', star, mk, cl}` (the host to that guest) answers, as `wing`'s `mk` and `cl`. `in`
  carries `sn`, the guest's system's name; `st` carries `wh` every 3 s, `[[seat, system name]]` for the wing. A
  guest's `trade` is taken for the system it's in, wherever that is; `mp`'s kills are taken where the host isn't (a
  roaming guest's game keeps that system).
- (0.6.5) Together away from the host: `st`'s `wh` is sent every second as `[seat, system's name, system, keeps]`;
  in a system the host isn't in, the guest with `keeps` 1 (the first there) keeps it. Its game sends `{k:'fw', to,
  m}` to the host: `m` its `st` (`to` null), or a `hit` or `kill` for one seat; the host passes it on, from that
  keeper only, to the others in its system (`st` as `{k:'kst', kp, ...}`, the keeper's seat in `kp`). The others'
  `in` goes on from the host to the keeper as `{k:'kin', fs, ...}` (`fs`: whose).
- (0.9.104) Cruise (`wingcruise.js`): `in` carries `sp` (1 in cruise, 2 in a jump's tunnel; absent in normal space) and, in cruise,
  `cz`, the speed; `sa`, where its star is, for 3 s after arriving by a jump; `wk`, the id of a computer's ship whose low wake the
  guest has come to. `st` carries, every third time, `cr`: `{s, d, h}`, the ships in cruise (`w` the seat, for a pilot), those of the
  computer's that dropped out in the last 2 s, and the high wakes standing; whoever is in cruise is not in `ps`. `{k:'hw', star, h}`
  (the host to each pilot left in a system): one of the wing jumped away from it. `st`, `wing`, `jump`, `in` and `wh`'s fifth item
  carry `sd`, the day the system's worlds stand at in that game. A ship or a shot far from the message's centre has a centre of its
  own (`o`; `at` for an NPC).
- (0.9.118) The cruisebreaker (`wingcruise.js`). The game that keeps the system decides. `in` carries `so: 1` while the pilot's breaker
  safety is off (absent: on); `cb`, `{n, on, b}`, an asking to start (their count of askings, the ship's id, the module's size and
  grade), sent for a second and a half or until it starts; and `cs`, `{x, f, y, l}`, their part in contest `x` (their nose; giving in;
  letting go). In the host's system `{k:'cs', star, cs}` goes once between two `in`s, so a nose is sent 30 times a second; away from
  the host 15 times, with `in` only. `st` carries `ct`, at most four contests: `{x, a, d, m, t, b, g, v, p, fa, fd}` (the two ships'
  ids, the meter, its time, the line between them, how far apart, the speed, the defender's place, the two noses), and for two seconds
  after one ends `o` (`escape`, `forced`, `yield` or `gone`), `s` (seconds without control) and `pa`, `pd` (where each comes out).
  `wh`'s sixth item is 1 for a pilot whose safety is off. A pilot's own game has no part in a contest with a wing mate while its own
  safety is on, nor in one it did not ask for as the attacker.

### Protocol 3: rooms of up to sixteen (Flashpoint)

For Flashpoint's battles (docs/plan-flashpoint-stage-d.md, Part D2). In the Node relay and the Worker; Rudolf OS's
`rudolf-duel` has it since 1.6.4 (Part D5). Protocols 1 and 2 are exactly as above.

    {"t":"hello", "proto":3, "game":"flashpoint", "ver":"0.36.0", "want":"host", "size":2-16, "mode":"koth"}
    {"t":"hello", "proto":3, "game":"flashpoint", "ver":"0.36.0", "want":"quick", "size":2-16, "mode":"koth"}
    {"t":"hello", "proto":3, "game":"flashpoint", "ver":"0.36.0", "want":"join", "code":"ABC234"}

- `mode` is the kind of battle, 2 to 12 small letters. The relay only compares it. It matters to quick match only: a room joined by its
  code may fight any kind, one after another, as the host tells its guests.
- `host`: answered `{"t":"room","code","open":false,"size"}`. The room is closed to quick match until the host opens it.
- `join`: `{"t":"paired","role":"guest","id":1-15,"size","code","mode"}`, and the host `{"t":"joined","id"}`, as protocol 2.
- `quick`: the fullest open room of the same game, version and mode with a place, as a `join`. With none, the player hosts
  a new one, open: `{"t":"room","code","open":true,"size"}`. On the Worker the room may fill or close on the way: then
  `"full"` or `"busy"`, and the game asks again: once more by `quick`, then as `host`, opening that room itself (`fp-room.js` `quick()`).
  The game closes its room to quick match when three quarters of the battle are over, and while nobody of its own is there to start the next.
- **The host's word to the relay:** `{"t":"open","on":true|false}` opens or closes the room to quick match (its code works
  either way). `{"t":"kick","id":N}` removes a player: they get `{"t":"error","why":"removed"}`, the host gets their
  `left`, and their address cannot join that room again. Others behind the same router are kept out by it too, unless
  they are in already. A guest sending either is let go.
- **Sides:** `{"t":"side","id":N,"side":"A"|"B"|null}` from the host says whose side a guest is on. A message of the host's that
  begins `{"t":"g","to":"A",` goes to that side's guests only. So the host sends each side what that side may know, once.
- **Messages and leaving** are protocol 2's, with `"to"` 1 to 15 and the same rules against forging.
- **Time:** a host may play on alone for two hours (beside bots). Anyone silent for 60 s is let go, the lone host too.
- **A slow line:** the Node relay lets go a player with more than 1 MB waiting to be sent to them.
- **The Worker's address** carries the routing: `?want=quick&proto=3&ver=...&mode=koth`; `host` and `join` as before.

#### The orbit over a room (Flashpoint's Part D8)

A second layer in a room of protocol 3: up to eight pilots of Rifthelm over the battle, on seats 16 to 23, beside the sixteen below. In the
Node relay, the Worker and Rudolf OS's `rudolf-duel` (1.6.5). A relay that has it says `"orbit":1` in its `{"t":"room"}` to a host
of protocol 3; the game says nothing of pilots to one that does not, which would take it for an error.

    {"t":"hello", "proto":3, "game":"flashpoint", "ver":..., "want":"join", "code":"ABC234", "layer":"orbit"}

- **Let in** while the host says so: `{"t":"air","on":true|false}`, off at first; whoever is up there stays. Else `{"t":"error","why":"air"}`.
  `"layer"` with another `want`, value or protocol is `"bad"`.
- **Answered** `{"t":"paired","role":"guest","layer":"orbit","id":16-23,"size":8,"code","mode"}`; the host gets `{"t":"joined","id","layer":"orbit"}`
  and, when they go, `{"t":"left","id"}`.
  A pilot answered without `"layer":"orbit"` is at a relay that has no second layer and took them for a soldier: their game leaves before it says
  hello to the host (`net.js`, `bnoair`).
- **The lead:** one pilot's game runs the orbit for the others: whoever has been there longest, or whom the host names with `{"t":"lead","id"}`.
  The host and every pilot get `{"t":"lead","id","ids":[who is there]}` whenever either changes (`"id":null`, nobody left).
- **Messages:** a pilot's `{"t":"g"...}` go to the lead; the lead's to every other pilot, or to one that begin `{"t":"g","to":16-23,`; anyone's
  that begin `{"t":"g","to":0,` to the host. All with `"f"` and the kind written first and last, as a guest's. The host's go to the ground
  only, as before; to the whole orbit when they begin `{"t":"g","to":"O",`, to one pilot by seat. A side's (`"to":"A"`) never reach pilots.
- `kick`, `side` and `talk` take a pilot's seat too, and chat and voice count them in: Instance is everyone, Team one's own side above and below.

What the two layers say (`fp-air.js`), four times a second: `{"k":"gr","T","c","h":[A,B],"x":[A,B],"g","q":[[side, age]],"m":[marks],"o","w"}` from the
ground's host to all of the orbit (the control, side A's way; the capital ships' hulls; whose shields are down; who holds the cannon; its pulses
rising; what the squads have called: `{n, s, k: strike | strafe | drop, x, z, l (seconds left), dx, dz}`; over, and who won; and `r`, the runs squads ask of their pilots: `[n, side, strafe | drop | dread, seconds left]`), and from the lead to
the ground's host `{"k":"ob","u":[seats flying],"l":[[fighters, escorts, shield generators, turrets], [...]],"d":[A,B],"x":[A,B]}`: what each side has lost, the share of each
hull people's guns took (both since that game took the orbit over) and whose shields are down; and `r`, the runs flown lately, `[[n, seat]]`, said again until they are off the list: each counts once, for a pilot of the side that
asked. The host's game bounds what a report does.

Among the pilots (`airfight.js`, over the wing's messages) `in` also carries, in `ev`, `{e:'hitN', i:'w2'}` (a hit on the pilot in that seat of the orbit's wing, 0 the lead), `{e:'flare'}` and
`{e:'run', n}`; `tg` in a shot is the pilot a missile is after. The lead looks at each of them. What came of it goes with its next
state (`st`), so that a hot fight sends no more messages: `pv: {h: [[seat hit, kind, damage]], f: [seats that let a flare go], k: [[who did it, who was shot down]]}`; hits by the
computer's ships go there too, in place of the wing's `hit`.

### Typed chat (every protocol)

For Rifthelm and Flashpoint (docs/plan-flashpoint-stage-d.md, Part D11). In the Node relay, the Worker and Rudolf OS's `rudolf-duel`
(1.6.5). A game that wants it says `"chat":1` in its hello, and a relay that has it says `"chat":1` in its `room`, `wait` and
`paired`. Without both, everything is as above: an older relay is never sent a message it does not know, and an older game hears
nothing of chat.

    {"t":"chat","ch":"room"|"team","s":"on my way"}                 from a player
    {"t":"chat","f":SEAT,"ch":"room"|"team","s":"on my way"}        to each who may hear it, the writer too
    {"t":"chat","no":"long"|"fast"|"channel"|"side"|"silenced"|"wait"}   to the writer: not passed on, and why

- **The relay writes the line anew,** with the seat it knows (0 the host, 1 a duel's guest) and no other field of the writer's. It passes
  the host's game by. A game's own message always begins `{"t":"g"`, so a game takes a line only from a text that begins
  `{"t":"chat",` (`net.js` `seatOk`).
- **`room`** is everyone in the room. In a wing (protocol 2) it is those at the writer's place: `{"t":"at","at":"1234"}` says where a
  player is (1 to 24 letters, digits and `._:-`, only compared; nothing said is a place too). Rifthelm sends a code made from
  the star's id (`chatui.js` `placeOf`): the id itself has signs a place may not have.
- **`team`** is the whole wing; in protocol 3 the writer's side, as the host told it with `side` (`"id":0` for the host's own; no side:
  `"side"`). Flashpoint's host tells it from the lobby on, at each change (`fp-room.js`). A duel has none (`"channel"`).
- **The host's word on a guest** (protocols 2 and 3): `{"t":"talk","id":N,"may":"all"|"hear"|"none"}`. A guest starts at `none`, hearing
  and writing nothing (`"wait"`), until the host's game has welcomed them. `hear` is silenced. A guest who sends it is let go.
- **Limits:** 200 characters (`"long"`), a line a second and three at once after a pause (`"fast"`), besides the connection's own. Control
  characters and line ends become spaces. No line is kept or logged.

### Voice (every protocol)

For the same games (Part D11, step 3). In the Node relay, the Worker and Rudolf OS's `rudolf-duel` (1.6.5). A game that wants it says
`"voice":1` in its hello, and a relay that has it says `"voice":1` in its `room`, `wait` and `paired`. Without both, nothing of it is sent.

    {"t":"v","on":true|false}                                       a player's voice on or off (off at first)
    {"t":"v","ch":"room"|"team","n":N,"a":"BASE64","e":1}           a piece of speech; e: the last of a spell (a may then be empty)
    {"t":"v","f":SEAT,"ch":...,"n":N,"a":"BASE64","e":1}            to each who may hear it, never the speaker
    {"t":"v","no":"long"|"fast"|"channel"|"side"|"silenced"|"wait"|"off"|"busy"}   to the speaker: not passed on, and why

- **A piece** is one Opus packet of 60 ms (48,000 Hz, one channel, 24 kbit/s: about 180 bytes). The relay looks only at its size
  (480 bytes at most) and that it is base64. `n` counts up by one a piece, for the hearer to put them in order.
- **Who hears** is as for typed chat: the same channels, places (`at`), sides (`side`) and host's word (`talk`: `hear` silences voice too, `none`
  neither hears nor speaks), and besides, only those who have turned voice on. The relay writes the piece anew with the seat it knows, and
  a game takes one only from a text that begins `{"t":"v",` (`net.js` `seatOk`).
- **Limits:** 20 pieces a second and 40 at once, apart from the connection's own limit (what is over counts there); four speakers at once
  in a channel (each side's and each system's counted apart), a place free 0.6 s after the last piece or at `e`. One `no` a second for each
  reason. The Node relay and `rudolf-duel` send no speech to a player with more than 32 KB still waiting to go out.
- **No sound is kept or logged.** The pieces go through the relay, so no player learns another's address.

**Where the sound comes from:** Rudolf OS's desktop, which alone opens the microphone, for a game that was allowed it (the game kit's `RG.mic`,
1.10.0; Rudolf OS 1.6.5). A relay and the other players' games see nothing of that.

## The game's part

All of these are `{"t":"g","k":...}` messages.

- `hi` `{proto, ver, ship}`: each says it on being paired. If the `proto` or the `ver` differs from its own, a
  game answers `{"k":"bye","why":"version","ver":...}` and both show "The other pilot runs Rifthelm 0.5.1 and you
  run 0.5.2: both need the same version to duel."
- `start` `{seed, ships: [host's, guest's]}` (host): a match begins. The arena (`duel.js` `arena(seed)`) is built from
  the seed on both sides, so no rock travels.
- `st` (host, 30 a second): `n`, `me` (its ship: `p` relative to the arena's centre, `v`, `q`, `w`), `c`
  (`thr`, the throttle), `m` (the match: round, wins, phase, clock, damage done, ships, the last round's result),
  `cond` ([the host's, the guest's] shields, hull and `dead`), `sh` (the shots it fired since the last), `ev`
  (what happened: `said` a round won, `sudden`, `next` the next round, `hit` on the guest with the shield and hull it
  cost, `kick` a ram's change to the guest's velocity, `flare`).
- `in` (guest, 30 a second): `n`, `me`, `c`, `sh`, `ev` (`rock` with the damage a rock did it, `flare`).
- `again` `{ship}`: ready for another match (Rematch, or Ready after choosing a ship). The host starts it once both
  are.
- `ping` / `pong` `{at}`: once a second each way; the round trip shows beside the duel's clock.
- `bye` `{why}`: leaving.

**The host decides:** `duel.js`'s match runs only in the host's game. It decides hits (its own shots on the guest's
ship and the guest's shots on its own), kills, collisions between the ships and the clock. The guest flies its own
ship at once, takes its shields, hull and the match from the host, and shows the host's shots without deciding
anything. A rock the guest hits is felt in its own game, which tells the host the damage.

**Smoothing:** each game shows the other's ship as a ghost of the last state heard (`net.js` `ghostStep`). It is
carried on by its own velocity every step, eased towards where that state says it is now (extrapolated half a second
at most), and snapped there if it is more than 400 m off.

**Ending:** a connection closed, 10 s without a word from the other, a version mismatch or leaving ends the match
cleanly on both sides with a message. The other ship goes, the clock stops, and the duel screen is a press away. A
LAN host's game asks Rudolf OS to stop the duel service as the duel ends (and the service stops by itself when the
host's connection closes).

## Rudolf OS's duel service (LAN)

The game kit's messages to the desktop (gamekit 1.3.0):

- `lanHost {ver}` returns `{url, code}`. Rudolf OS starts the service for this match and gives the address the
  host's game joins (on this computer) and the room's code.
- `lanFind` returns `{games: [{name, url, code, ver}]}`, the duels hosted on the local network (an mDNS search).
- `lanStop` stops this computer's service.

The service runs as the signed-in account's own Linux user, never root, and only while hosting. It listens on one
port that the firewall opens to the local network (private addresses, never a cellular link) only while it runs,
and closes again after. The desktop asks for it as it makes its other system calls (rudolfd's token and peer check).
