# Rifthelm: materials for crafting (plan)

What the game's materials are for, and the new ones, ahead of the crafting work. The owner's decisions of 2026-12-26,
gathered here so the crafting plan, the markets and the worlds agree. Part of [plan-rifthelm.md](plan-rifthelm.md); the
lights that some of these colour and the Wasteland worlds' ship graveyards are in
[plan-rifthelm-ultra-worlds.md](plan-rifthelm-ultra-worlds.md) (Parts 8 and 9).

**Status:** Part 3 built as data (2026-12-27, the PR of branch `tw-lithium-sodium`; "Part 3 as built" below): lithium and
sodium are goods, in the worlds' and rings' materials and in the markets. The lights' colours from them are the Ultra
worlds plan's Part 8 (another piece of work). The rest of Part 3 (asteroid belts, hotspots, deposits in the ground)
built (2026-12-28, track rr, the PR of branch `rr-lodes`; "The rest as built" below). Nothing else built. Crafting itself (recipes, where things are made) has no plan yet: this one fixes the
materials it will draw on. Numbers marked *start* are starting values, to be tuned in play.

**Status of Part 2:** items 1 to 4 built (2026-12-27, the PR of branch `tm-plutonium`; "Part 2 as built" below):
plutonium is a good, high-tech markets buy uranium and make plutonium of what they receive. Item 5 built for ended wars
in both galaxies (2026-12-27, the PR of branch `tm-graveyards`; "Item 5 as built" below). Not built: Wasteland systems'
standing graveyards (the Ultra worlds plan, Part 9, item 2: the Wasteland type they waited for is in main since
2026-12-27, so they can be started as a piece of their own; they can use `canisters.js`'s wrecks and cargo); item 6,
which waits for the crafting plan.

## What the game has already

- **Mined materials** (`economy.js` `MINED`): Iron, Copper, Coal, Lead, Aluminum, Titanium, Uranium, Beryllium, Jade, Gold,
  Diamond; the Rift's own Nullite, Voidglass and Aetherium (`galaxy.js`).
- **How common** (measured on 60,000 sampled systems, 2026-12-26, the same in both galaxies): Iron on 85% of worlds,
  Copper 70%, Uranium 48%, Titanium 44%, Beryllium 33% (on barren worlds only, and in ice rings), the rest about 29 to
  30%.
- **Markets** (`economy.js` `ECON`): a high-tech economy makes Electronics and Medicine and uses Beryllium and Gold. No
  economy uses Uranium today. A market moves with what a player buys and sells and comes back 5% a day.
- **Fitting recipes that use materials** (`outfit.js`): the alien fitting (Artefacts, Beryllium, Electronics) and the
  phaser (Artefacts, Uranium, Diamond, Electronics).
- **No plutonium, no lithium, no sodium, no crafting, and no ship graveyards** anywhere. Wars between powers are in the
  game (`factions.js`, `assaults.js`): a system's war begins and ends on the galaxy's own days.

## Part 1. Beryllium

1. **It stays as common as it is** (the owner: "Beryllium can stay it's current values").
2. **What it is for** (the owner): "Beryllium will be used in the construction of internal modules, particularly power
   plants." In the crafting work every internal module's recipe may call for it, and every power plant's does, in
   amounts that grow with the module's size and class.

## Part 2. Plutonium

The owner, 2026-12-26: "Plutonium is a resource that will be produced in very low amounts by high-tech markets that are
buying/demanding uranium. The market which uranium is sold to in a weekly period shows an amount of plutonium the
following week proportionate to the amount it receives. Plutonium can also be recovered from ship graveyards in both
normal space and the rift, and it will be an essential crafting material for precursor ships, weapons, and modules."

1. **A new good, never mined:** no world, ring or asteroid holds it.
2. **High-tech markets want uranium.** A high-tech economy gains Uranium among what it uses (it uses none today), so
   those markets buy it at a good price.
3. **Made from the uranium a market receives:** the uranium a high-tech market receives during one week of the game's
   clock (7 game days) puts plutonium on that market's shelf the following week: **1 unit of plutonium for every 128
   units of uranium** (the owner, 2026-12-26), what is left under 128 counted towards the next week. It is sold there at
   a high price: **1,800 SU a tonne** (the owner: "not cheap but not necessarily prohibitive"; uranium is 30) until bought or until four weeks have passed (*start*).
4. **Whose uranium:** what pilots sell there counts in full (the pilot's, and in a wing the host's and guests' at the
   host's market). The market's own background trade counts too, at a quarter: "Background trades can still count
   towards it but will only cause 25% of the value change that player trading does" (the owner). So every high-tech
   market that takes uranium shows a little plutonium now and then, and a market pilots supply shows much more.
5. **From ship graveyards, in both galaxies** (the owner, 2026-12-26): "Ship graveyards for both normal and Rift space will
   appear in systems exiting/recovering from war and they will persist for up to two weeks. Graveyards in the Rift will
   produce some of the Rift's own unique commodities and have a slightly higher occurrence of Plutonium cargo canisters.
   Plutonium will be the rarest commodity produced by ship graveyards in normal space."
   - **Where and when:** when a war in a system ends, one to three graveyards appear there (fields of wrecks of the
     sides that fought, with canisters to scoop) and last up to 14 game days, thinning as they are picked over; then
     they are gone. The same for every pilot, from the war's own record.
   - **Normal space:** the canisters hold what the fleets carried (munitions, fuel, machinery, electronics, metals);
     plutonium is the rarest thing found, in about one canister in forty (*start*).
   - **The Rift:** the same, with some canisters of the Rift's own goods (Nullite, Voidglass, Aetherium), and plutonium
     a little oftener, about one canister in thirty (*start*).
   - **Wasteland systems** (the Ultra worlds plan, Part 9, item 2) keep their own standing graveyards, refilled over 30
     game days: those are the old ruin of those systems, not a war's (the owner, 2026-12-26: "Wasteland systems get
     permanent graveyards, yes").
6. **What it is for:** "an essential crafting material for precursor ships, weapons, and modules": every Precursor
   ship, weapon and module made in the crafting work needs it.
7. Tests: no world holds it; a high-tech market buys uranium; the uranium sold in a week gives its share the week after
   and not before; none where no uranium was sold; a market without a high-tech economy makes none; the save keeps what
   is owed and what is on the shelf; background trade counts a quarter; a graveyard appears when a system's war ends
   and is gone 14 days later; plutonium is the rarest find in normal space and a little commoner in the Rift, whose
   graveyards also give the Rift's own goods.

### Part 2 as built (items 1 to 4)

- **The good** (`economy.js` `PU`, `GOODS.Plutonium`): 1,800 SU a tonne, the same at every port (no stock, people or
  war moves it). Nothing in `galaxy.js`, `rings.js`, `mining.js` or `surface.js` holds it, and no ordinary wreck spills
  it (`canisters.js` `wreck`).
- **High tech uses uranium** (`capacities`): a share of the economy as large as one of its two own goods (beryllium,
  gold), on top of them, so no port's demand for anything it bought before moved. A port that mines uranium itself
  nets the two, as with any good.
- **Which markets make it:** every market with a high-tech share that ends up buying uranium (`market().pu`): 51 of the
  228 ports round four capitals. A colony's port with a high-tech facility counts as any other.
- **The week:** week n is game days 7n to 7n + 7. What a market counted by the end of a week, divided by 128 and rounded
  down, less the same a week before, is what it puts on the shelf at the start of the next week; so what is under 128
  is carried, for ever.
- **Pilots' uranium** counts in full, by the week it was sold in (`record`). In a wing the host's game records the
  guests' sales as it records every trade of theirs, so everyone's counts at the host's market and every pilot of the
  wing sees the same shelf.
- **Background trade** (the plan was silent on how much a market receives by itself): a market's own trade is taken as
  its usual demand for uranium once a week (*start*), counted a quarter. A capital's port (about 200 t of demand) makes
  a tonne every two or three weeks by itself; a small high-tech port one in several months to two years. It is the same for every
  pilot, from the port's own seed.
- **The shelf:** a tonne stays until bought, or four weeks (the week it appears and the three after). What is bought
  comes off the oldest first. The ports that make it also buy it back, at the same 1,800 SU, 6 t at their usual level
  (*start*; the plan was silent: without it, plutonium salvaged before crafting exists could be sold nowhere).
- **The save and the wing:** one more record beside a market's own, `P.markets[key + '#pu']`, of the same shape (`d`:
  the uranium by week and what older weeks left under 128; `s`: the plutonium bought by week), so the save, the
  galaxy's shared record and the wing carry it with no change to them. Weeks older than ten are folded into what is
  carried.
- **The market screen** (`port.js` `plutoniumNote`): under Plutonium and Uranium, what the port has counted this week,
  what that makes next week, when the week ends, and how long each tonne on the shelf stays.
- Tests: `tests/rifthelm_plutonium_t.js` (27), `tests/rifthelm_plutonium_browser_t.js` (8).

### Item 5 as built (the graveyards of ended wars)

- **When a system's war ends** (`canisters.js` `warEnded`): a system in a contested zone is fought over while the
  front's key system nearest to it is (`factions.js` `contestedHolder`, `fighting`). The first day that is no longer
  so, its war has ended. Without pilots that happens as a season begins (about three key systems a season across the
  sixteen wars, each with the systems of its part of the front); pilots' war effort can end it on the day it is made
  (sinking a capital ship in an assault often does: the graveyards then lie beside that ship's own wreck).
  If the fighting comes back within the 14 days, the graveyards are gone.
- **The Rift** has no powers and no wars of its own (the plan was silent on what "a war" is there): a star of the Rift
  has graveyards when its other self in the normal galaxy does, on the same days, of the same two sides' ships.
- **What appears** (`graveyards`): one to three fields, each over a different world of the system where it has that
  many (none in a system without planets), of three to five wrecks of the two sides. A wreck holds 6 to 20 t as the
  fighting ends (*start*), the first of each field, a larger ship, up to 32 t.
- **Thinning** (`graveLeft`): others pick each wreck over evenly, clean after 7 to 14 days (*start*; one wreck of the
  first field lasts the whole 14), and what this galaxy's pilots took is gone too (`P.mined`, as for a sunk capital
  ship's wreck). A wreck picked clean is no longer there on the next arrival; after 14 days none is.
- **The cargo** (`graveGood`): munitions (3 in 12), fuel, machinery and iron (2 each), electronics, titanium and
  aluminum (1 each); plutonium in 1 canister in 40. In the Rift plutonium in 1 in 30, and three in ten of the rest are
  the Rift's own (Nullite twice as often as Voidglass or Aetherium; never the Precursors' relics).
- **In the game** (`play.js` `gyHere`): the wrecks are set out over the world where an assault's ships would fly, 1.5
  to 5 km from the field's middle; each is a wreck as a sunk capital ship's is (a navigation target, drawn, salvaged
  within 5 km with the hatch open). The pilot is told on arriving. A wing's guests see and salvage them in their own
  games.
- **Not built:** nothing on the star map or at a port says where graveyards are (a pilot finds them by going where a
  front has gone quiet); no salvagers or scavengers fly there; the wrecks do not show whose ships they were but by
  name.
- Tests: `tests/rifthelm_graveyards_t.js` (19), `tests/rifthelm_graveyards_browser_t.js` (11).

## Part 3. Lithium and sodium

From the Ultra worlds plan, Part 8, items 4 and 5: two new mined materials, added without changing any world's present
materials. Lithium colours a world's city lights bright red and "will be used for crafting recipes in energy-based
modules later on in development" (the owner); sodium colours them yellow-white and is a trade good.

### Part 3 as built

- **The goods** (`economy.js` `GOODS`, `MINED`): Lithium 26 SU a tonne (*start*: between titanium's 14 and uranium's 30),
  Sodium 5 SU (*start*: a bulk good, as lead). The basket that defines the SU is unchanged.
- **Which worlds hold them** (`galaxy.js` `FACTS.lithium`, `FACTS.sodium`; from the world's own draws, added last to its
  `res`, *start*): lithium on 40% of Desert worlds, 20% of Barren, 25% of Exotic, 15% of Tundra, 12% of Terran, Forest
  and Earth-like, 8% of Ocean worlds; sodium on 60% of Ocean worlds, 45% of Desert, 40% of Terran, Forest and
  Earth-like, 30% of Tundra and Exotic, 25% of Barren. A world that lost its water (dried out or frozen) is half again
  as likely to hold each. One moon in ten holds each (not a moon with Titan's air); no gas giant does. In all, about
  23% of rocky worlds hold lithium and 30% sodium, in both galaxies.
- **Rings** (a ringed world's new `ringRes`): lithium in 20% of stone rings, 15% of metal rings, 5% of ice rings; sodium
  in 30% of ice rings, 20% of stone, 5% of metal. In such a ring one asteroid in twelve (for each material, by the
  asteroid's own draw) carries a lode of it, 15 to 35% of what the asteroid holds, its other goods in the proportions
  they had (`rings.js` `LODE`). Every other asteroid, and every ring without them, is as it was.
- **Markets:** a port with an extraction economy sells them beside its other ores, each as much as one of those, on top
  of what it sold (no other ore's stock shrinks). A high-tech economy buys lithium and an industrial one sodium
  (`ALSO_USES`), on top of what they bought. No market's price, stock or demand of any other good moved (325 ports
  compared with before).
- **Not built here:** asteroid belts, the deposits found on the ground (colonies' surface mines) and hotspots (the next
  section); the city lights' colours (Ultra worlds plan, Part 8, items 1 to 4, 6 and 7).
- Tests: `tests/rifthelm_lithium_t.js`, `tests/rifthelm_lithium_browser_t.js`; that no world's other materials moved is
  `tests/rifthelm_worldfacts_t.js` 1 and 2 (5,000 systems, the two new materials left out of each list).

### The rest as built

- **Belts** (`rings.js` `beltRes`, `mining.js`): a belt holds each as often as a ring of its make: a rocky belt lithium
  in 20% and sodium in 20%, a metallic one lithium in 15% and sodium in 5% (*start*), by draws of its own, all its sites
  alike. In such a belt one asteroid in twelve (for each) carries a lode, 15 to 35% of what it holds. The lode is on top:
  the asteroid holds more, and every other good keeps its tonnes. (A ring's lodes, built before, take their share.)
- **Hotspots** (`rings.js` `lodeHotspots`): a ring that holds one of them has a hotspot of it 35% of the time, as often
  as a ring has any hotspot: one, 5 km across, after the ring's others and 10 km or more from them. About half of what is
  mined there is it, again on top of what each asteroid held. Seen with a prospecting array, like the others.
- **In the ground** (`explore.js` `deposits`, not `surface.js`): a world that holds one has deposits of it, 200 to
  5,000 t, by draws of their own, about as many as of another of its materials; the ground scan marks them and a colony's
  surface mine works them.
- **Two faults found and mended here:**
  - Since the two goods joined the worlds' lists, the ground of every world that holds one had changed: a deposit takes
    its good from that list, so a longer list gave many of them another good. Each is again what it was before (20,346
    deposits compared with the game before Part 3). One already in a pilot's record is put right by the next scan there;
    a mine already on one keeps the good it works.
  - Over low ground of an airless world (what lies under the radius the world is reckoned by: 64% of it, measured) the
    flight's step broke off before the ground scan, the hatch and the fighting, so no deposit in a valley could be found,
    landed or not (`play.js`, after `Sc.collide`). The ground there is held by the safety and the touchdown, as before.
- No other good's place or amount moved: every belt's asteroids, every mining site and every hotspot compared with main
  before.
- Tests: `tests/rifthelm_lodes_t.js` (17), `tests/rifthelm_lodes_browser_t.js` (4).

## Order of building

1. Part 3 (lithium and sodium) with the city lights' colours.
2. Part 2, items 1 to 4 (plutonium from high-tech markets).
3. Part 2, item 5: the graveyards of ended wars, in both galaxies.
4. Parts 1 and 2, item 6 with the crafting work, which has its own plan to come.

## For the owner to decide

Nothing open.

## Decided

- 2026-12-26: beryllium keeps its present abundance and goes into internal modules, power plants above all; plutonium is
  made in very low amounts by high-tech markets from the uranium they received the week before, is recovered from ship
  graveyards in both galaxies, and is essential to Precursor ships, weapons and modules.
- 2026-12-26: 128 units of uranium make 1 of plutonium; background trade counts a quarter of what pilots' trade does.
  Ship graveyards appear in systems coming out of a war, in both galaxies, and last up to two weeks; the Rift's give
  some of the Rift's own goods and plutonium a little oftener; in normal space plutonium is the rarest thing they give.
- 2026-12-26: Wasteland systems keep their permanent graveyards, beside the two-week graveyards of ended wars;
  plutonium sells at 1,800 SU a tonne.
