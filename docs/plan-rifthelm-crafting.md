# Rifthelm: crafting (plan)

The artificer: a contact at a system's main port, where its technology allows, who makes the Precursors' modules, weapons
and ships from the pilot's blueprints and upgrades modules the pilot owns. Part of [plan-rifthelm.md](plan-rifthelm.md);
what each material is for is in [plan-rifthelm-materials.md](plan-rifthelm-materials.md), Parts 1 to 3.

**Status:** all four parts are built. The plan is merged (#421), **Part 1, the artificer** (#429, 2026-12-29), **Part 2, for
which ship** (#447, 2026-12-30), and **Part 3, upgrades** (#453, 2026-12-30). **Part 4, finding one**, is built (2026-12-30, branch
`rk-finding`) and waits for its merge. What was chosen is under "Part 1 as built" to "Part 4 as built". Numbers marked *start* are
starting values, to be tuned in play.
Four questions for the owner are at the end; each has a recommendation, which is what gets built if nothing is said.

## The owner's words (2026-12-28)

- **Where:** "A system's main port will have an "artificer" contact, and whether or not one is present depends on the
  system's technology level."
- **What:** Precursor modules and weapons, Precursor ships, and upgrades to modules the pilot owns. Ordinary modules made
  new were offered and not chosen.
- **Recipes:** ordinary ones are known to everyone; Precursor ones come from the blueprints already in the game.
- **Beryllium** (2026-12-26): "Beryllium will be used in the construction of internal modules, particularly power plants."
- **Plutonium** (2026-12-26): "an essential crafting material for precursor ships, weapons, and modules."
- **Lithium** (2026-12-26): "will be used for crafting recipes in energy-based modules later on in development."
- **Precursor gear for sale** (2026-12-28): at Wasteland ports only, for SU, very dear.

Reading taken: since ordinary modules are not made new, the "ordinary recipes" everyone knows are the upgrades'.

## What the game has already

Read from the code, main at a2d4bcd.

- **Blueprints** (`P.blueprints`): a relay booster or a phaser from a ruin; a Precursor module, weapon or hull from the
  Rift's ruins and vaults. Used up in the making; recycling the thing made gives it back with half its goods.
- **The artifact broker** (`port.js` `broker`, `outfit.js` `RECIPES`, `build`) makes all of them, at lanterns, blooms and
  halos, for goods from the hold and a fee, at once. The broker also buys and studies finds (`artifacts.js`): a studied
  device takes a quarter off the next making's fee (`P.study`).
- **Strength** (`outfit.js` `kOf`): grade C 1, B 1.15, A 1.3, Precursor 1.6; contraband a fifth over its grade (A: 1.56).
- **No recipe holds plutonium or lithium**, and beryllium is only in the relay booster's.
- **A system has no technology level.** Only a colony has one (`colonies.js` `stats().tech`, shown as a share).

### Faults found in today's recipes

1. **A core module's price ignores its size.** The blueprint has no size of its own (it is made to the hull), and the
   recipe then counts it as size 4: 43 t and 480,000 SU, whether for an XS hull or a capital ship. By its own rule size 1
   is 12 t and 120,000 SU, size 6 is 64 t and 720,000 SU.
2. **Most small ships cannot have one at all.** The ship it is for has to be the one that brings the goods. As they leave the
   yard, no XS hull holds more than 10 t and seven of the nine S hulls hold 40 t or less, against those 43 t.
3. **A Precursor hull always takes the ship you came in** in part-exchange: usually the freighter that brought its 166 to
   415 t of goods.

Part 1 mends the first, Part 2 the other two.

## Part A. The technology level

**A number from 1 to 5** for each system, that of its **main port**. It is worked out, never saved, and the same for
every pilot.

1. **The main port** is the port in space where there is one, else the port with the most people. (Measured on 480 systems
   with ports near the twelve capitals: 477 have a port in space, and it is the most peopled in every one of them.)
2. **A power's or free traders' port:** from its high-tech share (`economy.js` `portEconomy`) and its people, *start*:
   `1 + round(2 × min(1, share / 0.3) + 2 × min(1, (log10(people) − 3) / 6))`, never under 1 or over 5.
3. **A colony's port:** from its own technology, so that what the pilot builds counts, *start*: under 0.4 level 2; from
   0.4 level 3 (a station); from 0.5 level 4 (a station with a research station, or a great port); from 0.7 level 5 (a
   great port with two research stations, say).
4. **The Rift's anchorages and the Maw's port:** level 1, since nobody lives there to know how. A colony in the Rift goes by 3.
5. **A Wasteland system's port** (`port.waste`, #416): level 5, since the owner has them hold "cutting-edge human and
   precursor gear". *(Question 1.)*

**What it gives**, measured on the same 480 systems:

| Level | Which main ports | Systems | The artificer |
|---|---|---|---|
| 1, 2 | outposts, asteroid ports, camps | 348 (72%) | none |
| 3 | outposts on exotic worlds, where high tech has settled | 39 (8%) | upgrades to step 2; the ruins' alien modules |
| 4 | most living worlds' stations | 65 (14%) | and Precursor modules and weapons; upgrades to step 4 |
| 5 | the twelve capitals, living worlds' stations on high-tech worlds | 28 (6%) | and Precursor ships; upgrades to step 5 |

So about one system in four near the powers has an artificer. **Every port of a power where a broker makes things today is
level 4 or 5**: Precursor modules can still be made at each of them. Precursor ships move to level 5.

**Shown:** "Technology level 4 · artificer" on the Station screen, on Contacts, and in the star map's panel for a system
the pilot has visited or that a power holds. At a port without one, Contacts names the nearest system known to the pilot
that has one, with a button that plots the route.

## Part B. What becomes of the artifact broker

1. **The making moves to the artificer**, all of it: Precursor work, the relay booster and the phaser.
2. **The broker stays** where it is, for finds: buying relics and lodestones, returning inscriptions, studying and recycling
   devices. Where the making was there is a line that says who does it now, and where.
3. **Nothing a pilot owns is lost.** Every blueprint in a save is kept as it is and works at any artificer of the level
   for it. A studied device's quarter off (`P.study`) counts at the artificer. Everything already made stays as it is.
4. **What does change for somebody:** a pilot's own colony station with no research station is level 3, so it no longer
   makes Precursor modules until one is built; living worlds' stations of level 4 no longer make Precursor ships. The
   note for players says both.

## Part C. Making Precursor work

**Needs:** the blueprint, the goods in the hold, the fee in the port's coin, an artificer of the level. Made at once, as
today *(question 4)*. A module goes to storage at that port.

### Recipes

`z` is the size: a core module's is its hull's, a weapon's its hardpoint's (small 1, large 3), a ship's 2 (S) to 5 (XL).
New in bold, *start*. Fees are as they are: 120,000 SU × z; a ship, half its value.

| | Today's goods | New and changed |
|---|---|---|
| Any Precursor module or weapon | Relics 1 + z/2 (rounded up), Nullite 3z, Voidglass z, Electronics 2z, Titanium 4z | Titanium 2z; **Plutonium z/2 (rounded up)** |
| and a hyperdrive or a lance | Aetherium 2z | |
| and a power plant | | **Beryllium 2z** |
| and an internal module (shield, armour, relay booster) | | **Beryllium z** |
| and an energy module: power plant, hyperdrive, shield, relay booster, needle, lance | | **Lithium 2z** |
| A Precursor ship | Relics 4z, Nullite 20z, Voidglass 8z, Aetherium 6z, Electronics 12z, Diamond 3z, Titanium 30z | Titanium 24z; **Plutonium 2z, Beryllium 4z, Lithium 4z** |
| Relay booster, phaser (the ruins') | as they are | nothing: they are not the Precursors' |

- **Titanium goes down** so that the loads hardly grow: a size 4 power plant is 53 t (43 today), a size 4 set of
  thrusters 37 t, an M ship 261 t (249 today).
- **Plutonium is the thing to look for**, not the thing to pay for: at 1,800 SU a tonne it adds at most 1.5% to a module's
  fee, but a capital's market makes about a tonne every two or three weeks. A small module needs 1 t, the largest core
  module 3 t, ships 4 t (S), 6 t (M), 8 t (L) and 10 t (XL). It comes from several markets, from uranium the pilot
  hauls to one (128 t for each tonne), or from ship graveyards. *(Question 2.)*
- **It still takes both galaxies:** relics and the three Rift ores from there; plutonium, beryllium and electronics from
  here.
- **A Wasteland port's prices follow by themselves:** #416 reckons them from these recipes (`outfit.js` `making`). The
  changed recipes add to them little.

### For which ship

1. **A core module** can be made for the ship the pilot flies or for **any ship stored at that port**. The screen asks
   which, with the size, goods and fee for each. So a freighter brings the goods for a scout.
2. **A Precursor ship:** trade in the ship you came in, as today, or **store it here** and take the new one. A full storage
   (20 ships) or cargo that does not fit the new hold is said before paying.
3. **Recycling** a core module gives back half the goods of the size it is, by the same rule.

### The screen

A card on Contacts, "Artificer · technology level 4", with three lists: **Precursor work**, **Upgrades** and **Ships**.
Each row shows what it makes and what it is better than, the goods with what is in the hold (have 2 of 8), the fee, and
one button, or in words what is missing: the goods, the money, or "Precursor ships are made at technology level 5".
Blueprints that cannot be used here are listed too. Without any blueprint, it says where they are found.

## Part D. Upgrades

**An upgrade makes a module the pilot owns a little stronger, in steps.** The recipes are known to everyone; no blueprint is
needed. The module keeps its size, grade and slot, fitted or stored at that port.

1. **Each step adds 3%** of the module's own strength (*start*), kept on the module as `up: 1` to `5`.
2. **Limits:**

   | | Steps | Strength as sold | Fully upgraded |
   |---|---|---|---|
   | Grade C | 5 | 1.00 | 1.15 (a B is 1.15) |
   | Grade B | 5 | 1.15 | 1.32 (an A is 1.30) |
   | Grade A | 5 | 1.30 | 1.50 (contraband A 1.56, Precursor 1.60) |
   | Precursor | 3 | 1.60 | 1.74 |
   | Contraband | none | 1.56 at most | bound to its pilot; no artificer will touch it |

   So five steps are worth about one grade, and **nothing upgraded passes Precursor work but Precursor work**.
   *(Question 3: whether Precursor modules can be upgraded at all.)*
3. **It draws more power:** 2% a step (*start*). The power plant is the limit, and a plant can itself be upgraded. A step
   the plant cannot carry is refused before anything is paid. (Measured: with every graded module at A and every module
   five steps up, all 40 stock ships still have power enough.)
4. **Which modules:** those whose strength is a number the game already scales: power plant, thrusters, manoeuvring
   thrusters, hyperdrive, life support, fuel tank (the core one), canopy; shield, armour, relay booster, hydrogen scoop;
   and guns, whose damage goes up. **Not:** cargo racks, extra fuel tanks, refinery, autopilot, cruisebreaker, mining
   lasers, tractor beams, missile racks, scanners and sensors, the ruins' alien modules, the cloaking device.
5. **The fee** of step n: 15% of the module's price × n, and never under 2,000 SU × n × its size (*start*). All five come to 2.25
   times the price. The next grade up is always the cheaper way to the same strength where there is one, so upgrades are
   for the best a pilot can buy, and for guns, which have no grades.

   | | Its price | All its steps |
   |---|---|---|
   | Pulse laser | 4,000 SU | 30,000 SU |
   | Shield generator 4A | 197,683 SU | 444,787 SU |
   | Power plant 4P | 746,496 SU | 671,846 SU (three steps) |

6. **The goods** of step n, each rounded up, by size z (*start*):
   - every module: Electronics z × n / 4;
   - internal modules and power plants: Beryllium z × n / 3;
   - energy modules (power plant, hyperdrive, shield, relay booster, lasers and Precursor weapons): Lithium z × n / 2;
   - all others: Titanium z × n / 2;
   - Precursor modules: Plutonium 1 t a step, besides.

   A shield generator 4A takes 67 t over its five steps, the last of them 22 t.
7. **Steps by technology level:** level 3 to step 2, level 4 to step 4, level 5 to step 5. A Precursor module: steps 1 and 2 at
   level 4, step 3 at level 5.
8. **What it is worth:** the fees paid count in the module's price, so insurance gives the module back with its steps, and
   a sale or trade-in pays the usual 80% of it: never a gain, since the goods are gone. **Recycling** gives nothing for the
   steps, and a Precursor module recycled to a blueprint loses them. The button says so first.
9. **Its name:** "Shield generator 4A +3", everywhere a module is named.
10. **Duels:** ranked duels use the duel's own ships, with stock fits, so upgrades do not reach them. In a wing and in
    ordinary flight they count as any module does.

**Found on the way:** a torpedo's damage takes no account of its rack (`combat.js` `launch`), so a contraband torpedo rack,
sold as a fifth stronger, hits no harder than an ordinary one. Part 3 mends it, since upgraded racks need the same line.

## Part E. The save

- `up` is a whole number on a module, in `P.ship.fit`, `P.stored` and `P.hangar[].ship.fit`. On loading, anything else, or a step
  over the module's limit, is **brought down to what is allowed; it never makes the fit unsound**. (A fit found unsound is
  replaced by the stock one, which would lose modules.)
- `P.blueprints`, `P.study` and `P.artifacts` do not change shape.
- A save made with upgrades and opened in an older version of the game still loads: the steps do nothing there.
- The technology level is never saved.

## Where it goes in the code

A new file **`artificer.js`** (node and browser alike): the technology level, who does what at which level, the upgrades'
steps, fees and goods, making and upgrading, and the card's text. In shared files, only: `outfit.js` (the recipes, `kOf`,
`drawOf`, `price`, `valid`), `port.js` (the card in place of the broker's making; the act), `map.js` (one line of the panel),
`combat.js` (`launch`), `save.js` (`up`). English first, as the rest of the starport is; words on screens that are
translated go in all nine languages.

## The parts, in order

| | Part | What the player sees | Needs |
|---|---|---|---|
| 1 | **The artificer** (A, B, C's recipes) | the contact by technology level; Precursor work and the alien modules made there; the new recipes; a core module priced by its size | this plan merged |
| 2 | **For which ship** (C) | core modules for stored ships; a Precursor ship without giving up your own | 1 |
| 3 | **Upgrades** (D, E) | the steps, on fitted and stored modules; torpedo racks mended | 1 |
| 4 | **Finding one** (A) | the star map's line; the nearest artificer from any port; on the Status screen, the blueprints with what each still needs and which visited port has it | 1 |

Part 1 joins cleanly with #416 (Wasteland ports) whichever is merged first; if #416 is not in by then, A5 waits for it.
The release number is the owner's.

### Part 1 as built

- `artificer.js`: the main port, the level, who makes what, the quote for a blueprint and the making. The recipes stay in
  `outfit.js`; the card is in `port.js`; the level is on the Station screen too.
- **Measured again** on 514 systems with ports near the capitals: level 1 or 2 in 370 (72%), 3 in 44, 4 in 71, 5 in 29.
  Every one of the 88 living worlds' stations is level 4 or 5, and every capital 5.
- **Question 1 is built as recommended:** a Wasteland system's anchorage or station with the Precursors' gear is level 5. A
  camp or outpost there with no outfitters goes by the ordinary rule.
- **No artificer at a port that keeps nothing in storage**, since a module made goes there. No main port measured is one at
  level 3 or over; a forward base built up with research could be.
- A module made is in storage at once. Before, it had no place until the pilot docked again.
- The card's lists are "Modules and weapons" and "Ships"; "Upgrades" comes with Part 3. The nearest artificer, the star
  map's line and the Status screen's list are Part 4's: until then a port without one says where they are usually found.
- The Wasteland ports' prices for a Precursor core module follow its size, as the recipe now does.

### Part 2 as built

- **The screen does not ask which ship; it shows them all.** A core module's blueprint has a row for each size of ship the
  pilot has there: the one flown first, then those stored at the port, smallest first, each row with its ships, goods, fee
  and button. Ships of one size share a row, since the module fits any of them.
- A ship stored at another port, or still on its way, does not count: it is sent for first.
- The module goes to storage at that port, and is fitted once the pilot flies the ship it is for.
- **A Precursor ship has two buttons:** "Make, trading yours in" and "Make, and store yours here", at the same fee. The ship
  stored keeps its fit, its fuel and its modules' health; the cargo left after the making comes along, as when a yard's ship
  is bought and the old one stored.
- With 20 ships in storage only trading in is offered, and the row says why.

### Part 3 as built

- The steps, fees and goods are in `outfit.js` (`UP`, `upFee`, `upGoods`), who does how many at which level in `artificer.js`
  (`UPS`, `upgradable`, `upQuote`, `upgrade`). All numbers are the plan's.
- **Question 3 is built as recommended:** Precursor modules take three steps.
- **What is listed:** the modules of the ship flown and those in storage at that port. A stored ship's own modules are not:
  fly it first, or take them out. Like modules share a row ("Pulse laser (fixed) 1 × 2") and go up one at a time.
- The upgrades come last on the card, after the ships, since the list is the longest: each row has the step, what it gains,
  its goods, its fee and one button. A module with all its steps stays listed as "Fully upgraded".
- **A torpedo rack counts as a gun** and can be upgraded; a missile rack cannot.
- **A studied device's quarter off** is for making, as before, and not for upgrades.
- A module salvaged from a wreck is made whole at the outfitter before it can be upgraded.
- The power plant itself can always be raised, even on a ship that is short of power.
- A step no module can have, from a changed save or another player's game, counts for no more than the last one allowed.
- The steps show in the name at the outfitter, on the ship plan and at the artificer.

### Part 4 as built

- `artfind.js` works it out; nothing is saved. The map's line is in `map.js`, the rest in `port.js`.
- **"Known to the pilot"** is as in Part A: a system a power holds, or one the pilot has been to. In the Rift only those been to
  count, so a pilot there who knows of none is given the nearest outside it.
- **Left out:** the ports of powers at war with the pilot's own (they deny docking), and those whose language the ship cannot
  translate, since nothing can be made there.
- **Two rows where one is not enough:** the nearest of all, and the nearest that can do what the pilot's blueprints need. The second
  is shown at an artificer of too low a level too.
- **"Which visited port has it" is read as the goods:** for each of the goods missing, the nearest port the pilot has been to with
  enough of it today for at least one blueprint, else the nearest with any. The nearest 80 systems with ports are asked. The
  artificer is named on each blueprint's own row.
- The list is on the Status screen only while blueprints are held. Blueprints alike share a row; a core module is reckoned for the
  ship flown.
- Far from every power's space the nearest is looked for along the ways to the three nearest capitals, so it may not be the very
  nearest there.
- The map's line is in all nine languages; Contacts and Status are English, as the rest of the starport is.
- **Seen, not changed:** no port has any of the Rift's three ores to sell. The anchorages' markets count as selling what is mined
  round them (`economy.js`), but always with 0 t in stock, so the ores have to be mined.

### Tests

- **`tests/rifthelm_artificer_t.js`** (node): the levels of the twelve capitals, of a sample of stations, outposts and
  colonies, and the share of systems that have one; who makes what at which level; every Precursor recipe holds plutonium,
  every power plant's and internal module's beryllium, every energy module's lithium; a core module's recipe by its hull's
  size, and recycling the same; the goods, fee and blueprint are taken once, and nothing is taken when it is refused.
- **`tests/rifthelm_upgrades_t.js`** (node): each step's strength, draw, fee and goods; no upgraded C, B or A module reaches Precursor strength;
  contraband refused; not enough power refused before paying; selling, trading in, insuring and recycling never gain.
- **The save** (in both node tests): old saves with blueprints and a studied device keep them; `up` out of bounds is brought down and the
  fit stays; a round trip.
- **`tests/rifthelm_artificer_browser_t.js`**: the card at a level 5, a level 3 and a level 1 port; one making,
  one Precursor ship with the old one stored; the broker's finds still work.
- **`tests/rifthelm_upgrades_browser_t.js`**: a fitted module, a stored one and a gun raised a step; the focus; the
  outfitter's names; level 3's limit; a phone's screen.
- **`tests/rifthelm_artfind_t.js`** (node): the map's level only for what is known; the nearest of each level against a look at every
  star; closed ports left out; far from every power; the Rift; a colony of the pilot's own; the blueprints' needs, and each port
  named has the goods. **`tests/rifthelm_artfind_browser_t.js`**: Contacts, Status and the map, with their routes.
- The tests that build at the broker today (`rifthelm_outfit_t.js`, `rifthelm_rift_t.js`, `rifthelm_precursor_browser_t.js`)
  are moved to the artificer, and keep what they check.

## Not in this plan

- Ordinary modules made new (offered, not chosen), and new kinds of module or blueprint.
- Paint, ammunition, carriers' and colonies' goods.
- What Precursor work sells for. **For the owner to know:** the outfitters pay 80% of a Precursor module's listed price,
  which is far over what making one costs. A lance is made for 360,000 SU and its goods and sells for 2,488,320 SU. That is so
  today; each one uses up a blueprint, so it is a reward for finding it, and this plan leaves it alone.

## Questions for the owner

None holds up the building: without an answer, the recommendation is built.

1. **Wasteland ports: does the artificer work there too, at level 5?** *Recommended: yes.* It fits "cutting-edge human and
   precursor gear", and gives the Rift a place to make things without crossing home. The other way, only the rule by
   people and high tech, would leave most of them without one.
2. **Is the plutonium right: 1 to 3 t for a module, 4 to 10 t for a ship?** *Recommended: yes.* A module is then one or a few markets away, a
   ship is a project. Twice as much would make every ship a matter of hauling 1,000 t of uranium or more.
3. **May Precursor modules be upgraded, up to three steps (9%)?** *Recommended: yes.* It gives a pilot who has everything
   something to work towards. The other way keeps the strongest ships as strong as they are today.
4. **Is Precursor work ready at once, or after some days?** *Recommended: at once,* as today and as everything else at a port. A
   ship that took five days, say, would feel more like an order, but the pilot would have to come back for it.

## Decided

- 2026-12-28 (the owner): the artificer, at a system's main port by its technology level; Precursor modules, weapons and
  ships, and upgrades; Precursor recipes from the blueprints in the game, ordinary ones known.
- 2026-12-26 (the owner): beryllium in internal modules, power plants above all; plutonium in every Precursor ship, weapon
  and module; lithium in energy modules.
