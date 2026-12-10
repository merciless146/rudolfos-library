# Rifthelm: Flashpoint (plan)

A first-person shooter on the worlds Rifthelm's ships cannot land on. It runs on Rifthelm's engine and is fought in
Rifthelm's galaxy, wars and colonies. Asked for by the owner on 2026-12-09: "a separate first-person shooter using
Rifthelm's same game engine that takes place on the surface of Rifthelm's non-landable worlds, but is similar in concept
to EVE's Dust 514 project that connects it to the gameplay universe of Rifthelm". The name is the owner's, of the same
day. The concept is loosely based on Dust 514. "the mechanics for Flashpoint's infantry load outs taking inspiration
from Rifthelm's ship customization."

This is a plan only: nothing here is built yet. Numbers marked *start* are starting values, to be tuned in play. The
questions for the owner are at the end ("To decide").

## What Rifthelm has already

- **The worlds Flashpoint is fought on.** `landing.js` lands only on worlds that are airless, solid, neither molten
  nor too cold for the gear, and at most 2.5 g. That leaves for Flashpoint:
  - every world with an atmosphere, habitable ones included, with their cities (0.9.2's city lights already place
    them by population, on land only);
  - heavy worlds (over 2.5 g);
  - frozen worlds too cold for a ship's gear.
  Gas giants and molten worlds stay out: there is no ground to stand on.
- **One galaxy for everyone:** systems, worlds and their terrain (`galaxy.js`, `scene.js`, `terrain.js`) come from
  the galaxy's seed. Flashpoint can rebuild the very ground of any world without Rifthelm telling it anything.
- **Wars:** each pair of enemy powers fights over its contested systems. The front moves season by season, and
  players' war effort moves it too (`factions.js`: events of the form `{war, system, side, effort, day}`). Flashpoint's
  battles would be more of that effort.
- **Fighting on the ground already:** surface ports and forward bases with turrets (`surface.js`), pirate raids on
  surface ports (`raids.js`), and colonies with a security level (`colonies.js`).
- **Ship fitting (`outfit.js`, `shipplan.js`, `modules.js`):** the model for Flashpoint's suits.
  - Core modules, one each: power plant, thrusters, manoeuvring thrusters, hyperdrive, life support, fuel tank and
    canopy.
  - Internal slots by size: shields, armour, cargo and others.
  - Hardpoints, small to huge, for the weapons; utility mounts for scanners and sensors.
  - Grades: C (stock), B and A, plus P for Precursor modules built from the Rift's blueprints.
  - Power: the plant must cover what the modules draw.
  - A plan of the ship with every slot where it sits, and modules with health of their own that break.
  - Contraband variants a fifth stronger (`contraband.js`), and the Precursor cloak (`cloak.js`).
- **Insurance** (`insurance.js`): a policy with a great power replaces a lost ship as it was. **Careers**
  (`career.js`): Rookie, Pilot and Admiral, and Hardcore.
- **Playing together** (`net.js`, `wing.js`): rooms of up to four over a relay, online or on a LAN through Rudolf OS's
  duel service.
- **The renderer** (`render.js`): WebGL 2 with a Canvas 2D fallback, low-power mode, and (0.9.12) Auto's low-power mode
  on software renderers.

## How Dust 514 did it (for reference)

CCP's Dust 514 (PlayStation 3, 2013 to 2016) was a free-to-play shooter fought on the planets of EVE Online's
universe.
- **Mercenaries** fought for corporations over districts on planets. Holding a district gave its owner an income.
- **Dropsuits** were fitted like EVE's ships: a frame with high and low slots, equipment and weapon slots, within the
  suit's CPU and power grid.
- **The link:** EVE players in orbit could fire orbital strikes on a battle below, called in by the mercenaries' squad
  leader. The two games shared one universe and one chat.
- **Clones** were a district's reserve of lives: a side that ran out of clones lost the battle.
- **What didn't work:**
  - The link was thin. Few EVE players had a reason to take part, and a battle's outcome barely touched EVE.
  - The game was tied to one aging console.
  - Free-to-play meant grinding for gear.

Flashpoint can do better on all three. It plays in the same browser and on the same Rudolf OS as Rifthelm. Its battles
move Rifthelm's own war fronts. And it is single-player first, with no grind.

## The design

- **Where:** a battle is fought on a world's ground, at a place Rifthelm already knows:
  - a city on a habitable world;
  - a colony, or a forward base on a front;
  - a mining camp on a frozen world;
  - a Precursor ruin.
  The world's gravity, air and cold change how it plays (Part 1).
- **Why:**
  - **War fronts:** a contested system's worlds are fought over, as its space already is.
  - **Raids:** pirates on a colony's ground.
  - **Contracts:** a power's, or a smaller faction's.
  A battle won adds war effort for its side, the same events Rifthelm's missions make, so the front moves in both
  games.
- **Who you are:** a mercenary, contracted by a great power as a pilot is. Money, standing and insurance work as they
  do in Rifthelm. Whether the mercenary is one of your Rifthelm pilots or a person of their own is for the owner to
  decide.
- **The suit is your ship.** A suit is fitted the way a ship is (Part 2): a frame, its core modules, its slots, its
  weapon mounts, its utility mounts, grades and a power budget. It is drawn as a plan with every slot where it sits.
  What a pilot knows about fitting a ship, a mercenary knows about fitting a suit.
- **Orbit above:** a Rifthelm pilot in the same room can fly overhead (Part 5):
  - strafe the enemy;
  - drop supplies;
  - land troops where a ship can land;
  - fire an orbital strike that a squad marks.
  On your own, an allied ship of the power you fight for does this, on a cooldown.
- **Single-player first:** bots fight on both sides, as Rifthelm's AI ships fly. Co-op rooms of four use Rifthelm's
  relay; larger battles come later.
- **No grind and no shop for real money:** gear is bought with the game's own money, as ships are.

### The suit, beside the ship

| Ship (`outfit.js`) | Suit (Flashpoint) |
|---|---|
| Hull: size, mass, slots | **Frame:** light, medium, heavy, sized by its slots and its mass |
| Power plant | **Power cell:** what the modules may draw (W instead of MW) |
| Thrusters | **Servos:** run and sprint speed, carrying capacity |
| Manoeuvring thrusters | **Jump jets:** jump height and air control; weak on heavy worlds |
| Hyperdrive | **Drop beacon:** where and how fast you can redeploy in a battle |
| Life support (and its oxygen reserve) | **Seal and rebreather:** the reserve on toxic or thin air; B and A hold longer |
| Fuel tank | **Battery:** how long jets, cloak and shields run |
| Canopy | **Visor:** HUD, zoom, and hold against flashbangs |
| Internal slots (shields, armour, cargo…) | **Internal slots:** shield emitters, armour plates, ammo racks, medical kit |
| Hardpoints (small to huge) | **Mounts:** sidearm (small), primary (medium), heavy weapon (large, heavy frames only) |
| Utility (scanners, sensors) | **Utility:** motion scanner, grenade belt, repair tool, nanohive, cloak |
| Grades C, B, A; P (Precursor) | The same grades, and the same factors: B ×1.15, A ×1.3, P ×1.6 |
| Contraband variants (+20%) | The same, from the Contraband Merchant, Hardcore only |
| Modules break (`modules.js`) | **The same:** shot servos slow you; a broken seal draws on the rebreather's reserve |
| Insurance replaces the ship | Insurance replaces the suit as it was fitted; uninsured, a standard-issue suit |

## The parts

### Part 0. One engine, two games
1. Make Flashpoint its own app (`apps/rudolf-flashpoint`), with its own PKGINFO, plan and tests.
2. Move the modules both games use into a shared place so that neither copies the other:
   - `galaxy.js`, `scene.js`'s worlds, `terrain.js`, `factions.js`;
   - `render.js`, `meshes.js`, `sound.js`, `i18n.js`, `settings.js`, `touch.js`, `net.js`;
   - `lib/gamekit` already holds what both need from Rudolf OS.
   Rifthelm keeps working unchanged, checked by its whole suite.
3. Keep one galaxy seed and one game day, so that a world, its war and its weather agree in both games.

### Part 1. On foot
1. A first-person body: walk, sprint, crouch, jump and mantle, with collisions against terrain, buildings and other
   bodies.
2. The ground at walking scale: `terrain.js` detail down to a metre near the player, with surface ports' and cities'
   buildings as solid places to fight through.
3. The world's own conditions:
   - gravity from the world (heavier worlds: slower, lower jumps);
   - air (none, thin, thick or toxic; a seal is needed where it can't be breathed);
   - cold, the day and night (city lights at night), and the weather.
4. Mouse and keyboard, gamepad and touch, and the Settings screen Rifthelm already has.
5. Low-power mode and the software-renderer rule from the start.

### Part 2. Suits and fitting
1. Frames: light, medium and heavy (*start*: 3 of each, one per role: assault, scout, support), each with its slots, mass
   and power cell, and a stock fit as ships have.
2. The modules in the table above, in the catalogue form `outfit.js` uses: category, sizes, grades, price, draw and a
   line of text. A suit's stats are derived from its frame and modules as a ship's are.
3. The fitting screen: a plan of the suit (front and back) with every slot where it sits, as `shipplan.js` draws a
   ship.
4. Where to fit: at any port of the power you fight for, and in the field from a supply drop (Part 5).
5. Storing suits and modules, as `hangar.js` stores ships.
6. Insurance, with the same rules as ships': a power's policy, a weekly premium, and the suit replaced as it was fitted.

### Part 3. Weapons and damage
1. Infantry weapons for each mount size, in the same families as ships':
   - pulse lasers (better against shields);
   - gatlings and rifles (better against armour);
   - a mass driver (charged, long range);
   - missiles, as rockets.
   Precursor needle weapons come from ruins.
2. Shields, then armour, then the suit's modules, as a ship's damage goes (`combat.js`). A module at zero health stops
   working until it's repaired.
3. Projectiles that feel the world: drop by gravity, and drag in thick air.
4. Turrets and vehicles that already exist on the ground (forward bases' turrets) as things to take or destroy.

### Part 4. Battles
1. Kinds of battle:
   - **Assault:** take a forward base or a city district's points.
   - **Defence:** hold a colony against a raid, as `raids.js` decides when raids come.
   - **Skirmish:** on a front's contested world.
   - **Salvage:** in a Precursor ruin, against what guards it.
2. Bots on both sides, with Rookie, Pilot and Admiral setting how well they fight, as for ships.
3. Reinforcements as the side's reserve. A side that runs out loses, as Dust's clones did; the reserve comes from the
   world's population and its owner's war footing.
4. Hardcore: one life per mercenary, and Hardcore's 1.5× rewards, as in Rifthelm.

### Part 5. The link to Rifthelm
1. **War effort:** a battle won adds effort for its side in that system, the same events Rifthelm's missions make.
   Both games read the same record and show the same front.
2. **Colonies:** your colony's raids can be fought on the ground as well as from the air, and a colony's ground
   defence counts towards its security.
3. **Orbital support in a room:** a Rifthelm pilot and up to three mercenaries in one room, through `net.js`:
   - the pilot sees the squad's marks on the HUD;
   - strafing runs and orbital strikes, at a squad leader's mark, with a cooldown;
   - supply drops (ammo, a fitting point) and extraction where a ship can land.
4. **On your own:** an allied ship does the same on a longer cooldown.
5. **One account of money and standing:** the mercenary's earnings and standing in the same currencies and with the
   same powers as Rifthelm's (how they are shared depends on "To decide", 1).

### Part 6. Playing together
1. Co-op rooms of four (Rifthelm's relay and protocol), against bots.
2. Larger battles, 8 against 8 *start*, on the relay, with the host's game deciding hits as `duel.js` does.
3. Rudolf OS's LAN service, the same code online and on a LAN.

### Part 7. Finish
1. Sound, captions and the HUD, in Rifthelm's style, in all five languages.
2. Original art only: suits, frames and weapons designed for the game, with each great power's colours and emblem
   (Rifthelm's flags and liveries) on its troops. No art of unknown licence and no known characters.
3. Tests as Rifthelm's: unit tests for fitting, damage and war effort; browser tests on foot, fitting and a battle;
   the power test for low-power mode.
4. The Library listing, its screenshots and its version, 0.1.0 for the first playable battle.

## To decide

1. **The mercenary and the pilot:** one person in both games (one save, the same money and standing), or a mercenary
   of their own (a separate save, linked only through the war and through rooms)? Dust's mercenaries were separate
   from EVE's pilots.
2. **The first battle to build:** an assault on a forward base on a front (the clearest link to the wars), or a colony's
   defence against a raid (the clearest link to your own colonies)?
3. **Online:** co-op and the orbital link only, or competitive battles between people too?
