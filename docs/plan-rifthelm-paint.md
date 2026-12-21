# Rifthelm: faction paint and paintjobs

The owner, 2026-12-20: "Overhaul the ship artwork with variations for the different superpowers' security forces and
other factions within the galaxy. Give the player the option to customize their ship's appearance with purchaseable
paintjobs. Make it so that enlisting with a superpower in a war gives free access to that faction's paintjobs and using
them grants a small reputation bonus for the faction on every mission completed and battle won."

The owner's choices (2026-12-20):
- **New skin sheets.** The variations are new plating art, a sheet for each faction or group, built by the skin tool as
  today's four are. They are not colours painted over today's plating.
- **A plan first**, then each part as a pull request of its own.
- **The bonus is +10%** of the reputation a mission or battle earns.

This plan is built here, part by part, unless the owner gives a part to another agent.

## Where it starts (Rifthelm 0.9.57)

- **Skins:** a ship of its own shape wears one of four skins: military, trade, civic, or own (the player's and their
  wing's). Each skin is a 2048 px atlas built by `tools/rifthelm-skins` from one of the owner's four painted sheets.
  - The ship takes its skin's light and dark plating and its engine art (`meshes.js` `plate`).
  - On top, the shader paints a power's two colours over its outer half and a stripe across its stern (`liveryFit`,
    `uLivG`).
  - Stations and buildings wear the same four skins.
- **Who wears which skin** (`play.js` `skinOfShip`): navies (marshals) the military skin, pirates the trade skin, and
  every other ship its faction's skin.
- **The factions:**
  - 12 great powers (`factions.js` `majors`). Each has a flag, an emblem and two colours (`flags.js`), chosen so that
    no two powers at war look alike.
  - 12 minor factions (`minors`) of four kinds: nomads, criminal groups, prospectors and free ports.
  - Pirates have no faction of their own.
  - A power's security forces are its ships with the roles marshal, patrol and flagship.
- **Commissions:** a player Friendly with a great power may enlist with it (`reputation.js` `enlist`). A commission
  doubles their war effort.
- **Reputation:** a mission earns its issuer +30 (+45 for a war mission). A ground battle or an assault won earns war
  effort (`assaults.js`).

## Terms

- **A paint:** one of the new sheets. It sets a ship's look: its plating, its trim, its insignia and its engines.
  - A **paintjob** is a paint the player has bought, or been given, for their ship.
- **A power's service colours:** the paint of a great power's security forces.
- **A power's fleet colours:** the paint of its other ships (traders, haulers, colony ships, its citizens').
- **Yard paints:** neutral paints that any shipyard sells.

## Decided by this plan (for the owner to overrule)

1. **Who paints the sheets.** The tool makes every sheet itself, as original art. Each sheet starts from the owner's
   own plating in today's four sheets and adds:
   - the faction's colours (`flags.js`) and its insignia: the power's own emblem, or a mark of the faction's own made
     from its kind and name;
   - a pattern of its own. For example: a navy's panel lines and hull bands, a criminal group's scarring and hazard
     marks, a free port's patchwork.

   No outside art, fonts or logos are used. The tool writes a template for every sheet (`out/paint-*.svg`): the owner
   can paint over any sheet, as they did the first four, and the tool takes their painting in its place.
2. **Which sheets** (about 40 in all):
   - Each great power's service colours and fleet colours: 24 sheets.
   - Each minor faction's own: 12 sheets. Its ships wear it, and its ports sell it.
   - Pirates: 2 sheets (a ship picks one by its own number).
   - Yard paints: 6 sheets. These are neutral designs: plain white, gunmetal, a survey orange, a racing two-tone, a
     hazard yellow, and a matte black (stealth).
   - Today's own skin stays the player's free starting paint.
   - Stations, buildings and pads keep today's four skins.
3. **Size on the graphics card.** The paints are a second texture array: one 512 px square per paint, apart from the
   four 2048 px atlases. The layout of each square:
   - a light and a dark plating patch;
   - a trim strip (for the stern stripe and the edges);
   - the insignia;
   - the engine art.

   40 paints take about 56 MB with their smaller copies, and 14 MB on low power (256 px). The download grows by about
   3 MB.
4. **Insignia** (new): a ship wears its paint's insignia once on each side near its bow, and once on its top, on its
   largest faces there. The decals are drawn just off the hull.
5. **The shader's livery overlay** (today's two colours over the outer half) stays only for ships with no paint of
   their own (the old wedge, the orbit's ships). A painted ship's colours are in its paint, so sides at war still look
   apart. Their sheets are made from the `flags.js` colours, which are already kept apart.
6. **Who wears what:**
   - a power's marshals, patrols and flagships wear its service colours;
   - its traders and its other ships wear its fleet colours;
   - a minor faction's ships wear its own paint, and pirates a pirate paint;
   - your wing wears the paint of the ship you fly;
   - Precursors, Riftborn and sentinels stay as they are.
7. **The paint shop:** a "Paint" tab in the shipyard, after "Role profile" and "Size profile".
   - It lists the paints this port sells and the ones you own. Each has a preview of your own ship wearing it, drawn
     by the game's renderer turning slowly in the panel, with a still picture on low power.
   - **What is sold where:**
     - yard paints: at any shipyard;
     - a power's fleet colours: at its ports, to a player Neutral or better with it;
     - a minor faction's paint: at its ports. A criminal group's paint is sold only at its own ports.
     - Service colours are never sold.
   - **Price:** a share of your hull's price (`priceSU`, in the port's currency).
     - Yard paints cost 2%, fleet colours 3%, a minor faction's paint 2.5% and a criminal group's paint 4%.
     - Every paint costs at least 400 SU.
   - **Owning a paint:** it belongs to you, for every ship you own. Putting on a paint you own is free at any shipyard.
     Each of your ships keeps its own paint.
8. **The commission:**
   - **While enlisted:** you own that power's service colours and fleet colours, at no cost. If the commission ends,
     the service colours go: your ship goes back to its last paint the next time you dock. The fleet colours stay
     yours.
   - **The bonus.** It applies while you fly that power's service or fleet colours and hold its commission. Every
     mission you complete, and every battle you win (a ground battle or an assault), earns that power a further 10% of
     the reputation it earned, as reputation with the power. The 10% is of what the mission or battle earned with its
     own issuer or side, and only when that was positive.
     - A mission for the power itself earns +33 instead of +30.
     - A mission for someone else (+30 with them) earns the power +3 as well.
     - A war mission (+45) earns the power +4.5.

     It is shown with the mission's reward ("+3 with the Calia Republic for flying its colours").
   - **Flying a power's service colours without a commission isn't possible:** they can't be bought.
9. **Enemies:** wearing a power's colours doesn't change who attacks you. Your commission already does that.

## Parts

### Part 1. The paint sheets

1. `tools/rifthelm-skins/paints.py` makes every paint's 512 px sheet. It takes each paint's design from
   `paints.json`: its colours, pattern, insignia and the plating it starts from. It writes:
   - `www/paints/*.js` (the sheets, as data, like `www/skins/*.js`);
   - `www/paintlist.js` (the catalogue: id, name, kind, faction, where it is sold, its price share);
   - a template for each sheet, `out/paint-*.svg`.
2. `paints.json` holds the 40 paints. The great powers' and minor factions' entries are made from `factions.js` and
   `flags.js`, so a new faction gets paints too. The patterns are drawn in code, from geometry and noise, and fill the
   sheet's own areas.
3. Tests:
   - every paint has its five areas;
   - every faction has its paints;
   - no two paints of powers at war look alike (their colours as far apart as `flags.js` keeps them).

### Part 2. Ships wearing their paints

1. `render.js`:
   - the second texture array (`uPaintTex`, the layer `uPaint`), loaded from `www/paints`;
   - plating and engines are read from the ship's paint where it has one;
   - the livery overlay stays only for ships with no paint.
2. `meshes.js`: insignia decals on each new hull: both sides near the bow and the top, on the largest faces there.
   Their coordinates point at the paint's insignia area.
3. `play.js`:
   - `paintOfShip(n)` chooses each ship's paint by its faction and role (Decided 6);
   - your wing wears your paint.
4. The settings: on low power, the paints load at 256 px.
5. Tests:
   - every ship in a system has the paint its faction and role call for;
   - the insignia sit on the hull;
   - browser pictures of a power's navy beside its traders, and of two powers at war.

### Part 3. The paint shop

1. `paints.js`: what a port sells, the price, what you own. It saves with the game: `P.paints` (what you own) and
   each ship's paint.
2. The shipyard's "Paint" tab (`port.js`): the paints with their names and prices, a preview of your ship turning in
   each paint, and Buy, Wear and Owned.
   - It works by keyboard and on touch screens, as the other tabs do.
   - The game's other words are translated; the starport's are not.
3. Tests:
   - prices and what each port sells (the shop sells criminal paint only at its own ports, and never service
     colours);
   - buying takes the port's currency, and wearing costs nothing;
   - the saved game keeps what you own;
   - a browser test of the tab.

### Part 4. The commission's paint and bonus

1. `reputation.js`:
   - `enlist` gives you the power's service and fleet colours;
   - when the commission ends, the service colours go (your ship goes back to its last paint the next time it docks);
   - `paintBonus(P, earned, ship)` adds the 10% (Decided 8).
2. The bonus is called where a mission is finished (`encounters.js`, `colonies.js`) and where a battle is won
   (`assaults.js`). The mission's message says what the colours earned.
3. Tests:
   - the bonus on a mission for the power, on one for someone else, on a war mission and on a battle won;
   - none without the commission, none in other colours, and none on a mission that earns nothing;
   - the service colours go when the commission ends.

## Built

- **Part 1:** Rifthelm 0.9.59 (#226). **Part 2:** 0.9.60 (#227). **Part 3:** 0.9.61 (#228). **Part 4:** 0.9.62.
- **A battle won (Decided 8), as built:** an assault in orbit that you take part in, won for your commission's side,
  counts as a war mission's worth (+4.5 with the 10%). Two reasons:
  - An assault earns war effort, not reputation, so there was no amount of its own to take a tenth of.
  - Flashpoint's ground battles are fought by its mercenary, who has a standing of their own and no ship to paint.

## For the owner to look at

- The sheets the tool makes, before Part 2 puts them on ships. Part 1's PR comes with a picture of every paint.
- Whether any sheet should be painted by hand. The templates are there for it.
