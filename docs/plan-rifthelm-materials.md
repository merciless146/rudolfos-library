# Rifthelm: materials for crafting (plan)

What the game's materials are for, and the new ones, ahead of the crafting work. The owner's decisions of 2026-12-26,
gathered here so the crafting plan, the markets and the worlds agree. Part of [plan-rifthelm.md](plan-rifthelm.md); the
lights that some of these colour and the Wasteland worlds' ship graveyards are in
[plan-rifthelm-ultra-worlds.md](plan-rifthelm-ultra-worlds.md) (Parts 8 and 9).

**Status:** a plan; nothing built. Crafting itself (recipes, where things are made) has no plan yet: this one fixes the
materials it will draw on. Numbers marked *start* are starting values, to be tuned in play.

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
- **No plutonium, no lithium, no sodium, no crafting, and no ship graveyards** anywhere.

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
3. **Made from the uranium a market receives:** the uranium sold to a high-tech market during one week of the game's
   clock (7 game days) puts plutonium on that market's shelf the following week, in proportion: 1 t of plutonium for
   every 250 t of uranium received (*start*; "very low amounts"), less than a tonne counted towards the next week. It
   is sold there at a high price (2,500 SU a tonne, *start*; uranium is 30) until bought or until four weeks have
   passed (*start*).
4. **Whose uranium:** what the pilot sells there, and in a wing what the host and guests sell at the host's market. The
   market's own trade with nobody flying adds none, so a market shows plutonium only where pilots have brought uranium.
   (With online play and servers this becomes every pilot's uranium at that market: open to change then.)
5. **From ship graveyards, in both galaxies:** a graveyard's canisters may hold plutonium (rarely, and a few tonnes at
   most). The Rift's graveyards are those of Wasteland systems (the Ultra worlds plan, Part 9, item 2). **The normal
   galaxy has no graveyards yet**: they are added as sites of old battles, in systems where wars have been fought or
   pirates hold a port (question 1), on the same rules (found, flown to, scooped, refilled over 30 game days).
6. **What it is for:** "an essential crafting material for precursor ships, weapons, and modules": every Precursor
   ship, weapon and module made in the crafting work needs it.
7. Tests: no world holds it; a high-tech market buys uranium; the uranium sold in a week gives its share the week after
   and not before; none where no uranium was sold; a market without a high-tech economy makes none; the save keeps what
   is owed and what is on the shelf; a graveyard's canisters hold it at the set odds.

## Part 3. Lithium and sodium

From the Ultra worlds plan, Part 8, items 4 and 5: two new mined materials, added without changing any world's present
materials. Lithium colours a world's city lights bright red and "will be used for crafting recipes in energy-based
modules later on in development" (the owner); sodium colours them yellow-white and is a trade good.

## Order of building

1. Part 3 (lithium and sodium) with the city lights' colours.
2. Part 2, items 1 to 4 (plutonium from high-tech markets).
3. Part 2, item 5 with the graveyards (the Rift's first, with Wasteland worlds; the normal galaxy's after question 1).
4. Parts 1 and 2, item 6 with the crafting work, which has its own plan to come.

## For the owner to decide

1. **Where the normal galaxy's ship graveyards are** (Part 2, item 5): proposed, in systems where the game's wars have
   been fought and where pirates hold a port; about one system in fifty (*start*).
2. **The plutonium a market makes** (Part 2, item 3): 1 t for every 250 t of uranium, at 2,500 SU a tonne, are proposed.

## Decided

- 2026-12-26: beryllium keeps its present abundance and goes into internal modules, power plants above all; plutonium is
  made in very low amounts by high-tech markets from the uranium they received the week before, is recovered from ship
  graveyards in both galaxies, and is essential to Precursor ships, weapons and modules.
