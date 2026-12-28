# Rifthelm: fleet carriers and the orrery (plan)

Player-owned fleet carriers, and the orrery they are moved with. Asked for by the owner on 2026-12-08: "Fleet-carriers
will be stationary objects that can be moved by the player to different star systems and stellar bodies. Stellar
bodies can be viewed in an orrery-style map that is in a separate tab from the galaxy map accessed by default with the
G key. The orrery of a system shows the planetary bodies in that system only if that system has been visited and the
planets themselves have been discovered by the player - otherwise, only the main and secondary stars are visible on
it." Part of [plan-rifthelm.md](plan-rifthelm.md).

**Status** (read from the code, 2026-12-27): **Parts 1 and 2 are built** (the orrery's data, 0.9.13, PR #169; its tab and
drawing, 0.9.16, PR #175; its controls, 0.9.20), with the orrery's **Move carrier here**. **Part 3 is built:** owning one
(0.9.96: buying, naming, one to a pilot, services fitted, selling back, the save; `carriers.js`), its model and its hold
(0.9.100), its pads, the flown docking and its solid hull (plan-rifthelm-drydock-sectors.md Part 9), and what its services do
aboard ("As built: the services" under Part 3); the market is standard and free. **Part 4 is built:** the jump from the
star map, the move within a system from the orrery, the star map's mark of where it is, a route of several jumps given at
once (item 2) and the power's notice on arrival (item 5). **Part 5 is built:** nothing attacks it, the system's
security patrols about it (item 1), free traders work its market, it is a depot for the pilot's colonies, and a wing's
guests see the host's carrier, dock on it and are
carried along, may use the services open to a guest, have it on their star map and orrery, and the owner's list says who
may dock (item 3). **Parts 6 and 7 are not
built. Part 8 is built** (track rd, 2026-12-28): the Lorentzian Drive, a carrier's own crossing between the galaxy and the
Rift, by the owner's name and numbers of 2026-12-28. Numbers marked *start* are
starting values, to be tuned in play. The owner's decisions of 2026-12-08 are in (see "Decided" at the end).

## What the game has already

- **The galaxy map** (`map.js`), opened with G (`play.js` binding `map`): the galaxy, a cluster, or the stars nearby;
  pick a star for its details; plot a route. It has no tabs and no view of a system's own bodies.
- **Systems** (`scene.js`, `galaxy.js`): a star, often a companion star (named "… B", with worlds of its own), planets,
  moons, belts and rings, all from the galaxy's seed, at 1/12 scale.
- **Discovery** (`explore.js`): on arrival an 8-second sweep charts the system (`P.explore.sys[starId]`), and with it,
  today, every planet's type and orbit. A survey (12 s within 6 radii) records one planet (`P.explore.pl`). There is
  no record of a planet being *found* apart from its system being charted.
- **Carriers that already exist:** small factions' fleet carriers (`factions.js`: nomads and prospector guilds) that
  keep their own sites and move each season (`whereIs`); one can be rented as a depot for a colony build
  (`colonies.js`: haulage 30% cheaper and twice as fast). They are drawn as capital hulls (Bastion, 1.6 km).
- **What a carrier would serve:** storage and transfers of ships and modules (`hangar.js`), fuel in cells and Fuel
  as a commodity, refined from Water ice and Coal (`fuel.js`, 0.9.1), markets (`economy.js`), docking and pads
  (`scene.js` STATION), the wing over the network (`net.js`, `wing.js`).

## How Elite Dangerous does it (for reference)

Rifthelm's colonies plan started from Elite Dangerous's; its fleet carriers are the obvious comparison.
- **Cost and pads:** a base carrier costs 5 billion credits, one per commander, with 16 pads of mixed sizes.
- **Jumps:** up to 500 ly per jump, scheduled by the owner; it burns Tritium by distance and by the carrier's mass.
- **Waiting:** an hour's preparation before a jump and an hour's cooldown after (later shortened).
- **Upkeep:** weekly upkeep and a fixed wear-and-tear fee each jump; owners set tariffs to pay for it.
- **What players disliked:** the upkeep, which drains the owner's money even while not playing, and the long
  waits between jumps.

Rifthelm is single-player and offline first: its carrier should be a base the player enjoys owning, not a bill.

## The design

- **One carrier per pilot**, bought at a capital's great port (a Halo) or a shipyard that sells capital ships. A
  carrier is a place, not a ship you fly: it is a stationary object, parked in orbit of a body, until you order it to
  move.
- **Moving it** is an order you give from the orrery: another body in the same system (a short move), or a body in
  another system within its range (a jump). It prepares, goes, and arrives on its own; you may be aboard (docked:
  you go with it) or anywhere else.
- **It goes only where you have been:** a body it parks at must show on the orrery, so the system must have been
  visited and the body discovered. A system you have never visited shows only its stars, so the carrier can jump
  there only to park by a star (by the main star or the companion).
- **Its fuel is Fuel:** the same commodity as the ships' (0.9.1), held in the carrier's own tank and bought, hauled in or
  refined (its own refinery takes Water ice and Coal from its hold, as a ship's does).
- **What it offers:** docking for your ships (and your wing's), storage of ships and modules (a hangar like a port's,
  that moves with it), refuelling, repair and restocking, and a market whose prices you set. A depot for your colonies,
  as a rented carrier is today.
- **What it costs:** a price to buy, and the services' prices to fit them. No upkeep (the owner). One per pilot.
- **Safe:** never attacked; patrolled by the security of the system it is parked in, as that system's stations are.
- **Handed on:** a Hardcore pilot's belongings, the carrier and colonies with them, may pass to a new pilot of the same
  starting faction (a beneficiary); contraband modules may not.

## The plan

### Part 1. The orrery's data: what a pilot has found
**Built in 0.9.13 (#169)** (`explore.js`; 17 checks in `tests/rifthelm_orrery_t.js`). As built: the reach is in AU of the
system's own model (a planet's `a`; 1/12 of that in flight), measured from the ship; a long sweep runs by itself
while the ship holds still (under 5 m/s, out of cruise) for 30 s, reaching twice as far, once from each place; the
cartographic sensor is now sold in grades C, B and A. A record of everything found is kept as 1 rather than the list.
1. Discovery by body, not by system. Recorded in the save as `P.explore.seen = {starId: [names]}` (planets, moons,
   belts), beside `P.explore.sys`; `1` when every body is found. Old saves: every system already charted counts as all
   its bodies seen (nothing a pilot had is lost).
2. **A system with a nav beacon** (any port at all: space port, surface port, outpost or camp; `travel.js`'s rule for
   a system that is not wild) is charted all at once by the arrival sweep, as today: every body found. **A wild
   system** (no port, so no beacon: uninhabited, uncolonised) is found body by body: the arrival sweep finds every
   body within its reach, larger with better sensors (*start*: a C sensor 40 AU at 1/12 scale, B 80, A everything in
   the system); bodies past it are found by flying within reach, or by a second, longer sweep (*start* 30 s,
   stationary) from further out. (The owner, 2026-12-08.) A wild system that gets a port later (your colony) is
   charted in full when you next arrive.
3. Moons are found with their planet when within the sweep's reach of it; belts and rings with their host.
4. What cartographic data you buy or sell does not count as having found a body (the owner's rule: visited and
   discovered by the player).
5. Tests: the record, the migration of old saves, a beacon system charted in full on arrival, a wild one by reach and
   sensor grade, a planet past the reach unseen until approached.

### Part 2. The orrery
**The tab and its drawing built in 0.9.16 (#175)** (`orrery.js`, `map.js`; 14 checks in
`tests/rifthelm_orrery_map_t.js`, 10 in `tests/rifthelm_orrery_map_browser_t.js`): items 1 (the tab bar, Tab), 2, 3
and 4's details. **Its controls built in 0.9.20 (Part 2's second PR)** (`map.js`, `orrery.js`, `play.js`; 17 checks in
`tests/rifthelm_orrery_map_t.js`, 13 in `tests/rifthelm_orrery_course_browser_t.js`): "Show in orrery" (the galaxy
panel's button, or O), the controller's shoulder buttons, the d-pad stepping through the bodies, a course to a body
(Enter, Course or A), picking again to zoom, and the same by touch (item 5). **Move carrier here** came with
Part 4 (see "As built: the move within a system" there). As built: Tab is the target key (rebindable); docked at a port, its system counts as found whole (the
nav beacon's data); the shoulder buttons are the yaw buttons (so A and D switch the tabs too); a course to a body in
another system is a route there, the body the navigation target on arrival (not kept in the save).
1. A second tab in the map. G opens the map on the Galaxy tab, as now; a tab bar at the top (Galaxy | Orrery), a key to
   switch (*start*: Tab, and the controller's shoulder buttons), and the orrery opens on the current system, or the
   system picked in the galaxy tab ("Show in orrery").
2. What it shows, for a system **not visited**: the main star and the companion star (if any), each by its class and
   colour, and nothing else: no planets, no count of them, no belts, ports or colonies.
3. For a **visited** system: the stars, and each body you have found, on its orbit, top-down by default and turnable as
   the galaxy map is; distances compressed (a log scale) so the inner planets and the outer ones fit; a companion's
   worlds about the companion. Moons about their planets when zoomed in. Ports, your colonies and carriers (yours, and
   the small factions' if they are there that day) at their bodies.
4. Picking a body: its details (as the galaxy map's star details: class, gravity, temperature, survey state, ports),
   and the actions: plot a course there (the ship's autopilot, where it has one), and **Move carrier here**.
5. On a phone or a touch screen: the same tab bar and picking by touch (`touch.js`).
6. Tests: the hidden-planets rule (a system never visited shows two stars at most and nothing else, in data and in a
   picture); found bodies only; the tab and its key; touch; no errors on all three engines (Chromium is the baseline).

### Part 3. Owning a carrier
**Its first PR built in 0.9.96** (`carriers.js`, the shipyard's "Fleet carrier" card in `port.js`, `save.js`; 17 checks in
`tests/rifthelm_carrier_t.js`): items 1 (buying and naming; sold wherever capital ships are built, in the port's coin, not to
a pilot at odds with its power), 4 as far as fitting goes (each service bought once, where the carrier is parked; what they
do aboard is built since: "As built: the services" below), 5 and 6. As built: it is sold back, and its services fitted, at the port it is parked by
(docked aboard, once it has a dock); the record is `P.carrier`.
**Its second PR built in 0.9.100** (13 checks in `tests/rifthelm_carrierdeck_browser_t.js`, 9 more in
`tests/rifthelm_carrier_t.js`, 5 in `tests/rifthelm_yardmodels_t.js`): item 2 (`meshes.js` ownCarrier: two hulls, a deck
across them with twelve pads, a dock for big hulls between the bows, a tower aft, the racks of its hold, the pilot's power's
colour; drawn where it is parked, 5 radii from its world, a navigation target with its picture), item 3 **in its first
form** (N within 3 km of it, under 60 m/s, takes the ship aboard: no pads are flown to yet, and the ship passes through
its hull), and item 7 (the hold: loaded and unloaded aboard and at the port it is parked by; the depot: N at a constructor
in its system hands over from its hold, and haulage there is quoted as with a rented carrier). Aboard is its own screen
(the hold, the services fitted, Launch), not a port's; a save made aboard has the pilot flying beside it.
Its pads, the flown docking and its hull as something solid came with plan-rifthelm-drydock-sectors.md Part 9.
**The market is standard** (the owner, 2026-12-26: "Market services are standard on a carrier and do not have to be paid for.
Market buy/sell amounts and prices are set by the owning player. Bought/sold commodities are stored on the carrier itself and
take up space in the carrier's capacity."): it is on every carrier from the day it is bought, with nothing to fit and nothing
to pay (it was 21 million SU); the five other services are bought as before (45.5 million SU for all five; with Part 8's Lorentzian Drive, 25 more, 70.5). Its orders and its
goods are as built below: the pilot's prices and amounts, the goods in the carrier's own 25,000 t hold.

**As built: the services** (the owner, 2026-12-26: "Services that work"; `carriers.js`, `port.js` `deck()` / `deckClick`, `play.js`
`openCarrier`; 34 checks in `tests/rifthelm_carriersvc_t.js`, 21 in `tests/rifthelm_carriersvc_browser_t.js`). Docked on the
deck of their own carrier, the pilot has each fitted service on the carrier's screen: a services row as a port's (Refuel,
Repair, Rearm, Refine Fuel) and, along the bottom, the screens Deck, Market, Hangar, Outfitting and Cartographics (only those
fitted). The port's own screens are used where it has them, with the carrier as a port no power holds. Where this plan was
silent, the simplest rule consistent with a starport's was taken, and is recorded here:
- **Hangar.** Ships and modules are kept aboard as at a port with storage (`hangar.js`): the place is the carrier's own berth,
  which goes where the carrier goes (after a jump everything stowed is where it is). The Hangar screen is the shipyard's list
  of stored ships (fly one, the one you came in stowed in its place; send for one kept at a port); Outfitting is the port's
  screen with nothing sold, bought, recycled or loaded: modules are taken out to storage aboard and fitted from it. Transfers
  to and from the carrier cost what they do between ports (a flat 100 SU within a system, by distance and size from farther).
  The carrier is not sold back while a ship or a module is stowed (as with goods in its hold): they are sent for first.
- **Refuel.** The ship's tanks are filled from the Fuel in the carrier's hold, a tonne a cell, as from the ship's own hold
  (`fuel.js` transfer). No charge. (The jump burns Fuel from the hold too: the record's separate `fuel` tank is unused.)
- **Repair and rearm.** Repairs at a port's rate (8% of the ship's value for a wreck from full: `trade.js` repairCost), paid in
  SU as at a port no power holds (free traders: the coin you hold most of, at their 8% cut). Rearming takes Munitions from the
  carrier's hold in whole tonnes, all that is missing or none; no charge.
- **Refinery.** The Water and Coal in the carrier's hold are made into Fuel there, two tonnes to one (a ship's refinery's
  ratio), at once, at a button; what the ores cost is carried into the Fuel's cost.
- **Market.** Standing orders, good by good, in SU a tonne: a price it pays (until so many tonnes are aboard) and a price it
  asks (keeping so many back), never asking less than it pays. Once a day, at midnight, free traders work the orders while it
  is parked in a system with a port: they sell to it where it pays no less than that port's price for a good the port has in
  stock, and buy from it where it asks no more for a good the port wants; *start* 1,000 t a day each way, never more than that
  port has or wants, nor than the pilot can pay for or the hold has room for; at most 30 days are made up after an absence; in
  a system with no port nobody comes. The pilot pays and is paid in SU through free traders (their 8% cut each way), which
  with the port's own price as the bound leaves no profit in trading against the same port. The traders' day is told as a
  message. The port's own stock and demand are not moved by it. (This is Part 5, item 2's traffic in its first form: there is
  no "open to them" switch yet, an order is the switch.)
- **Cartographics.** Survey data is sold aboard as at a port no power holds (`explore.js` sell: in the pilot's home coin, at
  92%), and discoveries are named there.
A wing guest's use of the services and the permission list are under Part 5, item 3 ("As built: who may dock"). The record's separate `fuel`
tank (`CARRIER.tank`) is kept in the save and used by nothing: its Fuel is the Fuel in its hold.
1. Buying: at a great port's shipyard, 250,000,000 SU (the owner, 2026-12-26; it began at 3,000,000,000), one
   per pilot, named by the pilot. It is delivered to the port's system and parks by the port's world.
2. Its model: its own design, not a Bastion (the small factions' carriers keep theirs); about 1.8 km, flat deck with
   pads, a dock for big hulls; the pilot's colours (the great power they flew for, or their own choice) and its running
   lights (0.9.4).
3. Pads and docking: *start* 4 S, 4 M, 4 L, and a capital berth; docking as at a port (`scene.js` STATION with its own
   dock).
4. Services (each fitted for a price, once; no upkeep): hangar (ships and modules, as `hangar.js`, moving with the
   carrier), refuel, repair and rearm, a refinery (Fuel from Water ice and Coal), cartographics (sell survey data there);
   and a market (you set what it buys and sells and at what price), which is standard since 2026-12-26: on every carrier,
   nothing to fit or pay.
5. No upkeep (the owner, 2026-12-08): it costs its price and its services' prices, and nothing while it sits or
   moves (its Fuel aside). One per pilot: a second cannot be bought while one is owned. Selling it back: half its
   price, at any time, docked aboard (what is stored aboard must be moved off first, or goes to the nearest port's
   storage). As built: sold at the shipyard of the port it is parked by (not from its own deck), and refused while goods are in its hold or a ship or
   module in its hangar; nothing is sent to a port's storage for the pilot.
6. Tests: buying and naming; one per pilot; the save; services and their prices; selling it back.
7. Its hold, for a colony's goods (the owner, 2026-12-23: "Demonstrate the use of player-owned carriers to facilitate the
   transport of the large amounts of cargo necessary"): *start* 25,000 t (a station's whole 8,000 t and more; a great port's
   25,000 t in one load). Loaded from your ship's hold docked aboard, or bought straight into it at the market of the port
   it is parked by; it moves with the carrier (Part 4). Parked in a system where you are building, it is the depot: N at
   the constructor hands over from the carrier's hold as well as your ship's, and hired haulage to that colony gets what a
   rented carrier gives (30% less, half the days). Tests: loading and its limit; the hold in the save; delivery from it to
   a build; selling back refused while it holds goods (built in 0.9.96).

### Part 4. Moving a carrier
**Built in part** (2026-12-26, on the owner's word that the carrier should move so that it can be loaded and parked at a build
site): the jump to another system (`carriers.js` `MOVE`, `canMove`, `orderMove`, `cancelMove`, `moveTick`), ordered from the star
map's card ("Move carrier here"), 40 pc a jump, ten hours of the clock making ready and five resting, Fuel burnt from its own hold
(a tonne a parsec empty, twice that full) in place of items 2's cells and weights, going with it when docked aboard, the forbidden
places of item 4 but the safety distance, and the save. **The short move within a system and the orrery's button (item 1)**
built next (the owner, 2026-12-26: "Moves within a system"; see "As built: the move within a system" below). **A route of
several jumps given at once (item 2) and the power's notice on arrival (item 5)** are built (track C, 2026-12-27: "As built:
the route" and "As built: the power's notice" below). **The star map's mark of where it
is** is built (track C, 2026-12-27; `map.js` `M.carrierAt`, `play.js` `mapCarrier`; 6 checks in
`tests/rifthelm_carriermark_t.js`, 12 in `tests/rifthelm_carriermark_browser_t.js`): a green diamond with its name under the
star it is parked at and, ordered to jump, a hollow one under the star it is bound for, joined to it by a dashed line; each
picks its star; drawn only in the galaxy the carrier is in (the map shows the galaxy or the Rift). The star's card says "Your
carrier NAME is parked here" (", under orders"), in nine languages.
Of item 3: a pilot flying nearby is not told beforehand to land; they are told when it has gone ("without you"). Item 6's
tests: `tests/rifthelm_carriermove_t.js`, `tests/rifthelm_carriermove_browser_t.js`, and the route's and the notice's below.

**As built: the route** (`carriers.js` `planRoute`, `orderRoute`, `routeTick`, `ROUTE`; `play.js` `carrierOrder`,
`carrierMoveStep`; `map.js`; `port.js`; 19 checks in `tests/rifthelm_carrierroute_t.js`, 11 in
`tests/rifthelm_carrierroute_browser_t.js`):
- **Move carrier here** on a star farther than one jump orders a route to it: stops each within 40 pc of the last, each the
  star that makes the most way towards the end (looked for in a small ball at the far edge of the jump's reach, as a ship's
  route is), never the Maw, a front, or the home system of a power the pilot is at odds with; *start* sixteen jumps at most.
  The ship is told the jumps, the parsecs, the Fuel in all, the first stop and its hour, and the hour it is at the end.
- One jump at a time, by the jump's own rules: ten hours making ready, five resting, then the next is ordered by itself.
  The record is `c.route = {stops: [{star, p, name}], world}`, the end last; the jump in hand is `c.move` as ever. At a stop
  it parks by the star; at the end by the world a single jump would have chosen.
- **Fuel:** refused unless the Fuel for the whole route is in its hold at the order (reckoned by its load then); set aside
  jump by jump. A jump that cannot be ordered when its turn comes ends the route where the carrier is, and says why.
- On a route it takes no other order, of either kind, also while resting at a stop. Withdrawn from the star map (the same
  button on the end star) or from the carrier's screen, the jump in hand's Fuel is given back and the route given up.
- The star map joins the stops in turn from the carrier's mark, a dot at each, the hollow mark at the end. The carrier's
  screen says the jump in hand, how many follow and where it ends; at a stop, when its drive is rested and what comes next.
- **Choices where the plan was silent.** The route is the fewest stops this search finds, not the least Fuel. It does not
  go round a hostile power's space: each arrival there is fined (below). A wing's guests are told of each jump as it is
  ordered, as of any jump, not of the route. The route is found in the galaxy the pilot's map shows; a carrier in the other
  one is refused as before (it has no phaser).

**As built: the power's notice** (`carriers.js` `notice`, `NOTICE`; `play.js` `carrierMoveStep`; the same tests): when it
has jumped into a system in a great power's space, that power says so. *Start:* a welcome where the pilot is Friendly or
better, or of that power's own people; a note where Neutral; "it is watched" where Unfriendly; and where the pilot is Hostile
(-500 or below, or commissioned by its enemy) **a fine of 50,000 SU in that power's coin, owed as a bounty there is** (paid at
its ports; its patrols treat the pilot as wanted), once for each arrival. None in space no power holds, on a front (it cannot
park there), or in the Rift; a move within a system is no arrival. The capital's own system is still refused to a pilot at
odds with that power (item 4). Choices where the plan was silent: the fine is a bounty because the game has no other debt to
a power; an Unfriendly pilot is warned and not fined ("a fine in a hostile one's space").

**As built: the move within a system** (`carriers.js` `SHIFT`, `canShift`, `orderShift`; `orrery.js`'s panel button; `play.js`
`carrierShift`, `carrierMoveStep`; `carrierwords.js`; 19 checks in `tests/rifthelm_carriershift_t.js`, 16 in
`tests/rifthelm_carriershift_browser_t.js`):
- In the orrery, with the carrier in the system shown, a body picked has the button **Move carrier here** under its details: a
  star (the main star or the companion), a world or a moon; not a belt. Only bodies the pilot has found can be picked, as the
  orrery shows no others. The orrery marks where the carrier is (a green diamond with its name) and, hollow, where it is
  bound; its lines say "Your carrier: NAME, by WORLD", and at a body "parked here" or "under orders to move here".
- Time and Fuel, in the spirit of the jump's, shorter (*start*): two hours of the clock to make ready (two minutes of play,
  as item 1 had it), one hour's rest after, and **5 t of Fuel** from its own hold, up to 10 t with its hold full (the jump's rule
  for its load). Item 1 first said "no Fuel"; the owner's word of 2026-12-26 asks for a time and a Fuel cost, so it has one.
  The Fuel is set aside at the order and given back if it is withdrawn.
- One order at a time, of either kind: no move while a jump is ordered, no jump while a move is; neither while its drive
  rests. The record is the jump's own (`c.move`) with `local: true`; a save's is believed only when it names the carrier's own
  system.
- Shown and withdrawn like a jump: the carrier's screen says "Under orders: it moves to WORLD, in this system, at day …" with
  **Withdraw the order**; in the orrery the same button on the body it is bound for reads **Withdraw the carrier's order**.
- At its hour it is by the new body: 5 radii from a world or a moon, 20 of its radii from a star (the companion too). It stays
  parked by the same port for fitting and selling (only the body changes). Docked aboard, the pilot goes with it and its
  screen stays open; flying beside it they are left where they were ("without you"), their pad given up; a navigation target
  set on it follows it. What is stowed in its hangar stays aboard.
- The button's and the orrery's new words are in all nine languages (`carrierwords.js`; the star map's "Move carrier here" too).
  It has no key or controller button of its own, as the star map's has none: mouse and touch.

1. The order, from the orrery's **Move carrier here**: a body in the same system (a short move: *start* 2 minutes'
   preparation, no Fuel; as built, 5 t of Fuel: see above), or a body in another system within range (a jump).
2. Jump range and Fuel: *start* 40 pc per jump (8 times a light ship's), Fuel by distance and by what it carries (as
   0.9.1's weight: the hold, the hangar's ships, the tank), about 1 cell a parsec empty. Several jumps make a route, one
   at a time, as Elite's.
3. Timing: *start* 10 minutes of play preparing, the jump, and 5 minutes before the next. Docked aboard you go with
   it; flying nearby you are told to land or be left behind; anywhere else it goes on without you (its arrival is a
   message, and the map shows where it is).
4. Where it may not go: into the Maw; the Rift, but by its Lorentzian Drive (Part 8); a contested system's front;
   a capital's own system without that power's standing; inside a body's safety distance (it parks in a high orbit,
   *start* 5 radii, or a star's 20).
5. Arrival: in orbit of the chosen body, the scene builds it there like a port; the local power notices (its
   reputation's rules for a large armed object, *start*: none for friendly powers, a fine in a hostile one's space).
6. Tests: range and Fuel, timing with the clock, going with it docked, being left behind, the forbidden places, the
   parking orbit, the save mid-jump (it resumes).

### Part 5. In the world
**Built.** Item 1: nothing attacks it (no ship targets it and its hull takes no damage; fighting near it is under
the system's own rules), and the security patrols about it are built ("As built: the patrols", below). Item 2: free traders work its market by the
pilot's standing orders (an order is the switch: "As built: the services", Market), and parked in a system where the pilot
builds it is the depot (Part 3, item 7). Item 3: built, below (seen, docked at, carried along; who may dock and a guest's
services). Item 4's tests: the depot and the traffic in
`tests/rifthelm_carrier_t.js` and `tests/rifthelm_carriersvc_t.js`, the wing's docking in `tests/rifthelm_carrierwing_t.js`
and its browser test.
1. Never attacked (the owner, 2026-12-08): no NPC targets it or its market, and its hull takes no damage. It is
   patrolled by the security of the system it is parked in, as that system's stations are (`encounters.js`: the
   holder's patrols, by the system's security, now also about the carrier); a wild or lawless system has none, so
   a ship that waits for you there is on its own. Fighting near it is as near a port: the system's rules on firing.
   **As built: the patrols** (track rl, 2026-12-28; `patrols.js`, `play.js` `carrierGuard` / `guardStep`, `port.js` `patrolLine`;
   11 checks in `tests/rifthelm_carrierpatrol_t.js`, 9 in its browser test):
   - **Whose:** the great power that holds the space the carrier is parked in; in space nobody claims, the power that sponsors
     the colony there, if that power's port has a patrol of its own. None in space no power holds, on a front, at the Maw, or in the
     Rift, nor where the port is a small faction's.
   - **How many:** as at the system's port: one or two of the power's navy hulls up to Medium, in its capital's system one more and
     up to Large; one ship where it holds the space and there is no port (*start*). They are besides the port's own patrol.
   - **Where:** round the carrier in the plane of its deck, 4.5 km off its middle (6 km for a Large one; *start*), so never in the
     way of a ship coming down on a pad, never through the carrier, and not near enough to hold up a jump by their mass.
   - **What they do** is any patrol's: they go for pirates, the power's enemies at war, and a pilot that power wants or holds
     hostile, that pilot at their own carrier too (the power's notice of arrival said so already); a shot at one is a crime.
     After a chase they take up their round again.
   - **When it moves** while the pilot is there, those about the old place stand down and leave, and others are at the new one.
   - **In a wing** the game that keeps the system has them, about the host's carrier. Its deck, and a guest's screen, say whose
     security patrols where it is parked, or that there is none.
2. NPC traffic: haulers and traders use its market when you open it to them; your colonies use it as a depot (the
   rented carrier's 30% and half the days) when it is parked in their system.
3. The wing: a wingmate may dock and use its services (the owner's permission list: wing only, friends, everyone);
   in a network game its owner's game is the host for it.
   **Built in its first form** (the owner, 2026-12-26: "Wing guests"; `wing.js` `packCarrier` / `unpackCarrier` /
   `carrierMoved`, `play.js` `wingCarrierTell` / `wingCarrierIn` / `carrierPutOff`, `port.js` `guestDeck`; 13 checks in
   `tests/rifthelm_carrierwing_t.js`, 16 in `tests/rifthelm_carrierwing_browser_t.js`, two pages through the relay):
   - **Seen where it is.** The host's game tells the wing of its carrier (a message `fc`) when a pilot joins and whenever it
     changes: its name, the system and the body it is parked by, its colour, its orders, and the day the host's scene of that
     system is reckoned from. Nothing of its hold, its services or its price travels. A guest's game draws it in the same
     place the host's does (the parking place is worked out from the name, the system and the body alone), in the host's
     colour, as a navigation target named "The wing's fleet carrier" (in all nine languages), and says whose it is.
   - **A pad, and docking.** N within 10 km asks its deck for a pad, as at the pilot's own; the pad held goes to the rest of
     the wing as a port's does (`[port, pad]`, the port being `carrier`), so the host's controller holds it for the guest and
     no two of the wing are given the same one. Set down, the guest is aboard on a guest's screen: whose carrier it is, its
     orders ("Under orders: it jumps to … at day …"), and Launch. **No hold, no services for a guest** (not asked for yet;
     the permission list above is not built).
   - **Carried along.** Aboard when it jumps, or moves within its system, the guest goes with it: into the other system,
     still docked on its pad, its screen open, told "… has jumped to …, and you with it". Flying beside it, a guest is left
     ("without you") and their pad is given up. The host aboard its own carrier now goes with it in a wing too (it was left
     behind before, while a wing was on), and tells of the carrier before telling where the wing went, so a guest aboard is
     never asked to rejoin a wing they never left.
   - **The host's clock rules.** Being carried adds no time of a guest's own: a guest's travel never moves the wing's clock
     (the owner, 2026-12-26), and the carrier's ten hours of making ready are the host's.
   - **Choices where the plan was silent.** A guest's *own* carrier stays in their own galaxy while they are in a wing: it is
     not drawn in the host's, and not ordered about from the map there (its record still follows its own orders). If the
     carrier is sold, or the wing ends, a guest aboard is put off where they were, flying free. In a system away from the
     host (a guest carried there alone), the wing's roaming rules apply as after any jump of the guest's own.
   **As built: who may dock, and a guest's services** (track C, 2026-12-27; `carriers.js` `setAllow` / `mayDock` / `guestFuel` /
   `guestArm`, `wing.js` `packCarrier`'s `dk`, `sv`, `st` and `askOk` / `ansOk`, `play.js` `wingCarrierAsk` / `wingCarrierServe`,
   `port.js` `dockCard` / `guestDeck`; 20 checks in `tests/rifthelm_carrierguest_t.js`, 13 in
   `tests/rifthelm_carrierguest_browser_t.js`, two pages through the relay):
   - **The list** is on the owner's Deck screen: **Wing only** (every pilot of the owner's wing: as it was, and what a carrier
     starts with), **Friends** (only the pilots named, up to sixteen, by the name the wing shows, whatever its case; the pilots
     flying with the owner are offered with one press) or **Everyone**. The host's game works out which seats of the wing may
     dock and tells them with the carrier; a pilot left out is given no pad, in their own game and by the host's controller.
   - **Choices where the plan was silent.** The three are sets, not rungs: with Friends, a wing pilot who is not named is left
     out. "Everyone" admits the same pilots as "Wing only" today, since only a wing's pilots share a galaxy; it is kept so that
     it means what it says when others can. There is no "nobody": Friends with an empty list is that. A pilot already aboard
     when the list changes is not thrown off, but the hold answers them no more.
   - **A guest's services,** of those the owner has fitted: **Refuel** and **Rearm** from the Fuel and Munitions in the owner's
     hold, at no charge (the guest's game asks, the host's game takes the tonnes out of its hold and answers, and only then
     are the tanks or magazines filled; rearming is all that is missing in whole tonnes, or none); **Repair**, paid by the
     guest in SU as at a port no power holds; **Cartographics**, for the guest's own data. The owner is told who took what.
   - **The stores** can be kept for the owner with one button: guests still dock, repair and sell data, and draw nothing.
   - **Not a guest's:** the hold, the market and its orders, the hangar and outfitting (a berth in another pilot's galaxy would
     strand a guest's ships there), the refinery. A guest trading with the carrier's market would move money between two
     pilots, which nothing in the game does yet: left for the owner to ask for.
   - Only the seats, the open services and whether the stores are open travel: no friends' names, no hold, no prices. A host
     running an older game says none of it, and is taken as before (the whole wing may dock, no services).
   **As built: the host's carrier on a guest's maps** (track C, 2026-12-27; the same tests as the star map's mark): a guest's
   star map marks the host's carrier as it marks a pilot's own, and the guest's orrery shows it by its world, both as "the
   wing's carrier" (in nine languages), with where it is bound; they follow the host's orders as they are told. A guest has no
   "Move carrier here" on either map. The guest's own carrier is on their maps again when they leave the wing.
4. Tests: depot savings at a colony, traffic using the market, the wing's docking.

### Part 6. Handed on: a Hardcore pilot's beneficiary
1. When a Hardcore pilot is lost for good (`play.js` hardcoreLost), the player may name a beneficiary: a new pilot,
   made then, with the same starting faction (the same great power, `P.origin`).
2. What passes to the beneficiary: the pilot's belongings: money (each currency), ships and modules in storage
   (anywhere), the fleet carrier with everything aboard it (its hold, its hangar, its Fuel), where it is parked, and
   the pilot's colonies (the owner, 2026-12-08: "Pass colonies"): each with its ports, facilities, builds under way,
   haulage on its way and its share of trade, as it stood. A colony's sponsor stays its sponsor; the beneficiary is
   its architect from then on.
   The beneficiary starts as any new pilot (a starter ship at the home port, the faction's standing a new pilot's).
3. What does not pass: contraband modules (`contraband.js`), wherever they are (stored, fitted to a stored ship, or
   aboard the carrier): they are lost with the pilot.
4. The beneficiary is a new pilot in every other way: its own difficulty and Hardcore choice, no reputation or ranks
   carried over, nothing of the lost pilot's records.
5. Tests: inheritance of money, storage, the carrier and the colonies (their income now the beneficiary's; a build
   under way still finishing); contraband left behind (stored, fitted, aboard); the same faction only; refusing (no
   beneficiary) leaves things as today: the carrier gone with the pilot, the colonies independent (`save.js` orphan).
6. The colonies' budget (`colonies.js`: one, plus one for every 100 reputation above Friendly with the sponsor): the
   inherited colonies are kept even past the beneficiary's budget, but no new claim is open to them until their
   budget is above what they hold.

### Part 7. Release
1. The plan entries, the help pages, the version, the CHANGELOG-style notes in plan-rifthelm.md.
2. The whole Library suite; pictures of the orrery (visited and not) and the carrier, looked at, Chromium first.
3. The owner's checklist: buy one, move it within a system and to another, dock aboard while it jumps, on the Vivobook
   and the Dell.

### Part 8. The Lorentzian Drive: a carrier's own crossing

The owner, 2026-12-26: "Player-carriers should have a module that allows the carriers themselves to jump between the Rift
and normal space regardless of where they are in either galaxy, but doing so should take several in-game days compared to
the single day it takes for a normal ship to jump between the Rift and normal space via black-hole. This module's price
should be appropriately determined alongside the other optional service modules provided by a carrier."

The owner's answers, 2026-12-28: its name is **"Lorentzian Drive"** (this plan had proposed "Rift drive"); **"25 million SU, 5
days (120 minutes) and 300 t of fuel per crossing."** A ship's own crossing by a black hole stays at two hours of the clock
(`travel.js` `CLOCK.phaseHours`).

**Built** (track rd, 2026-12-28; `carriers.js` `CROSS`, `crossStar`, `canCross`, `orderCross`, `moveTick`; `port.js` `crossRow`;
`play.js` `carrierWent`, `carriedAcross`; `map.js`; `wing.js`; 22 checks in `tests/rifthelm_carriercross_t.js`, 9 in
`tests/rifthelm_carriercross_browser_t.js`, and 12x in `tests/rifthelm_carrierwing_browser_t.js`, two pages through the relay).

1. **A sixth optional service, the Lorentzian Drive** (`carriers.js` `CARRIER.services` `lorentz`; the seventh service with
   the market, which is standard and free on every carrier since 2026-12-26), fitted like the others where the carrier is
   parked at a shipyard that builds capital ships. **Price: 25 million SU**, the dearest of the services (the refinery is 16.5,
   the hangar 12.5, repair and rearm 8.5, refuel and cartographics 4 each: 45.5 for those five, 70.5 with it; the carrier
   itself 250): it is the one service that takes the carrier, and everything and everyone aboard, somewhere no other
   road leads a carrier.
2. **What it does:** from wherever the carrier is parked, in either galaxy, it crosses to the other: no black hole to
   reach, and none of a jump's 40 parsecs. Without it a carrier cannot cross at all.
3. **Where it arrives:** at the star nearest the same place in the other galaxy (the Rift lies over the galaxy at three
   quarters of its width, upside down: `galaxy.js` `toRift`, `fromRift`), parked by that star, or by the world of the
   pilot's colony there if there is one. Never the Maw or its counterpart.
4. **How long:** five days of the game's clock making ready (120 minutes of play), where a jump takes ten hours; then it
   is there, and its drive rests a day before any other order. The order is given from the carrier's own screen
   ("Cross to the Rift" / "Cross to the galaxy"), shown there with its hour, and withdrawn there, like a jump.
5. **Fuel:** 300 t a crossing from its own hold, set aside at the order and given back if it is withdrawn.
6. **Aboard, the pilot crosses with it**, in a ship with no phaser of its own; so do the ships and modules in its
   hangar, its hold and its market's orders. Flying beside it, the pilot is left behind. In a wing, the host's carrier
   takes the docked guests with it as a jump does.
7. **What stays forbidden:** arriving on a front, or in the home system of a power the pilot is at odds with: the
   nearest star that is neither is taken.
8. Tests: not without the service; the price; from a far corner of each galaxy to the matching place in the other;
   five days and a day's rest by the clock; the Fuel set aside and given back; the pilot aboard goes and one beside it
   stays; the hangar and hold cross; the save mid-crossing.

**Choices where the plan was silent:**
- **The Fuel is 300 t whatever is in the hold.** The first plan's doubled with a full hold; the owner's words give one number.
- The star it will arrive at is named on the screen before the order is given. As with a ship's crossing, it is a star
  proper, not a black hole or a neutron star. Of 40,000 places tried, it is never more than about 6 pc from the matching
  place, a front passed over included.
- The way back is not always to the star it left: half the galaxy's stars have no counterpart in the Rift, so it may come home
  to a near neighbour (as ships do by the black holes).
- A crossing can be withdrawn from the star map too, where the star it is bound for is picked in the galaxy it is bound for.
  That map has the hollow mark where it will be. A crossing is not ordered from the map: sending the carrier to a star of the
  other galaxy is refused, saying how it is done.
- Where it comes home into a power's space, the power's notice (Part 4, item 5) is given as for a jump.
- Aboard at a pilot's first sight of the Rift, the Rift is told and counted as by a black hole. A route plotted in the galaxy
  left is dropped.
- A pilot left in the Rift by their carrier, in a ship with no phaser, has no way home until they fit one, or wake at a port of the insurer's; the screen says
  beforehand that such a ship cannot follow.
- Days that pass in the galaxy while a pilot is not playing (another pilot's, or a wing's host's) no longer run out a carrier's
  order or its rest (`save.js` `shiftDays`); before, they did, for jumps too.

## The order

Parts 1 and 2 first (the orrery is useful on its own: it ships before carriers exist), then 3, 4, 5, 6, 7. One PR a
part (Part 2 may be two: the data view, then touch and polish).

## Decided (the owner, 2026-12-08)

1. **Discovery:** body by body in a wild system (no nav beacon: uninhabited, uncolonised); all at once in a system with
   a nav beacon (any port). Part 1, item 2.
2. **Attacks:** never attacked, but patrolled by the system's security as its other stations are. Part 5, item 1.
3. **Upkeep:** none, but one carrier per pilot. A Hardcore pilot's belongings, the carrier with them, may pass to a
   beneficiary (a new pilot of the same starting faction); contraband modules cannot. Parts 3 and 6.
4. **How many:** one per pilot.
5. **Colonies** pass to the beneficiary too ("Pass colonies"). Part 6.
