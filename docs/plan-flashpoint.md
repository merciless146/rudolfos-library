# Rifthelm: Flashpoint (plan)

A first-person shooter on the worlds Rifthelm's ships cannot land on. It runs on Rifthelm's engine and is fought in
Rifthelm's galaxy, wars and colonies. Asked for by the owner on 2026-12-09: "a separate first-person shooter using
Rifthelm's same game engine that takes place on the surface of Rifthelm's non-landable worlds, but is similar in concept
to EVE's Dust 514 project that connects it to the gameplay universe of Rifthelm". The name is the owner's, of the same
day. The concept is loosely based on Dust 514. "the mechanics for Flashpoint's infantry load outs taking inspiration
from Rifthelm's ship customization."

This is a plan only: nothing here is built yet. Numbers marked *start* are starting values, to be tuned in play. The
owner's decisions of 2026-12-09 are in (see "Decided" at the end).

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
move Rifthelm's own war fronts. And there is no grind: gear is bought with the game's own money.

## Tremulous (for the look)

The owner, 2026-12-09: Tremulous "can be used for visual inspiration on models, weapons, structures, and maps." It is a
free, open-source team shooter with elements of a strategy game (2006, on ioquake3): humans against bug-like aliens, each
side building and defending a base. Its code is GPL; its art, models and sounds are under Creative Commons
Attribution-ShareAlike 2.5.

- **What it is for** (the owner, 2026-12-09): "The inspiration provided by Tremulous will be primarily to make the
  humanoid and Riftborne models/structures/weapons/etc more graphically realistic and impressive." It sets how
  Flashpoint looks, not how it plays: the war battles keep their own design, and Bulwark keeps Mann vs. Machine's
  formula.
- **Inspiration only:** Flashpoint takes ideas of shape and feel from it, and copies none of its models, textures, maps
  or sounds. Bringing in any of its media would need its attribution and share-alike terms, and is the owner's
  decision.
- **What to look at:**
  - **The aliens, for the Riftborn on foot:** organic, bug-like bodies with real weight; small fast biters, and large
    ones that pounce or charge. The Riftborn do not climb walls or ceilings (the owner): they stay on the ground.
    The aliens' living structures (a central mind, eggs, growths) are the model for how the Rift tear and its
    surroundings look in Bulwark: scenery, not new objectives.
  - **The humans, for Core Security and the mercenaries:** armour that looks worn and built for a job; jetpacks (jump
    jets); a heavy battlesuit (the heavy frame); a base of reactor, spawn pads, turrets and medical stations (the
    anchor installations, the sentries and the quartermaster).
  - **Weapons:** chunky, readable silhouettes in a few clear roles, with moving parts and real detail. Flashpoint's
    families (pulse, gatling, mass driver, missiles, needle) keep Rifthelm's names.
  - **Maps:** compact bases joined by corridors, vents and open yards, for Bulwark's anchor installations and indoor
    fights beside the war battles' open ground.
- **What "more realistic and impressive" means for the models:**
  - more shape than Rifthelm's faceted ships: bevelled armour plates, seams, vents, cables and hoses on the
    humanoids and their weapons; plated, ridged segments and jointed limbs on the Riftborn;
  - surfaces with detail of their own (wear, scratches, frost and grime on armour; the Riftborn's veins and sheen);
  - skeletal animation: gaits that carry weight, recoil, reloads, the Riftborn's leg cycles, deaths that fall
    properly;
  - lighting that sells it: muzzle flashes and beams that light their surroundings, glowing veins and visors,
    particles for sparks, frost, smoke and spores;
  - all of it with a low-detail fallback for low-power mode and software renderers (0.9.12's rule).

## The design

- **The first battles: king of the hill over a particle cannon** (the owner). A particle cannon stands in the middle
  of the battlefield, and taking it is the whole fight.
  - The side that holds the cannon fires it into orbit, at the other side's capital ship.
  - The ground battle is won by firing the cannon until the enemy's capital ship is destroyed.
  - Progress reports on the capital ship come over the radio to both sides on the ground. One side hears its shots
    landing; the other hears its ship failing.
  - More kinds of battle come after this one (Part 4).
- **Team deathmatch** (the owner, 2026-12-10): a simple mode of kills, side against side, in confined places: halls,
  sheds, tunnels and streets rather than open fields (Part 4c).
- **Dreadnought** (the owner, 2026-12-10): one side escorts a slowly moving convoy across the map to its target, the
  other tries to stop it, after the Walker Assault mode of Star Wars Battlefront (2015), its rules only (Part 4d).
- **Bulwark, the co-op mode** (the owner, 2026-12-09): Core security forces against the Riftborn, on the ground, in
  waves, closer to Team Fortress 2's Mann vs. Machine than to the war battles (Part 4b).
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
- **Who you are:** a mercenary, not a pilot (the owner): a character of Flashpoint's own, in a save of its own, in the
  same universe. Mercenaries are contracted by the great powers. Money works as it does in Rifthelm, kept for the
  mercenary; standing moves only with the battles they fight for a side (Part 2c, item 3); gear comes in tiers and is
  kept as stock rather than insured (Part 2c). The two games meet through the galaxy they share (the war, the
  calendar, colonies, names) and through rooms.
- **The suit is your ship.** A suit is fitted the way a ship is (Part 2): a frame, its core modules, its slots, its
  weapon mounts, its utility mounts, tiers and a power budget. It is drawn as a plan with every slot where it sits.
  What a pilot knows about fitting a ship, a mercenary knows about fitting a suit.
- **One battle, two layers** (the owner, 2026-12-13; Part 5): an assault on a world in a contested system is fought
  on its ground in Flashpoint and in its orbit in Rifthelm, at the same time and in the same record.
  - In orbit, the two sides' capital ships face each other over the world, and their fighters dogfight in the gap
    between them. Rifthelm's pilots fly that fight for real, online in the same room or alone in Rifthelm.
  - Orbit weighs strongly on the ground: whoever holds it gets faster strikes and supply drops, and a capital ship
    whose shields the pilots have stripped takes more from each cannon shot.
  - The ground weighs on orbit: the cannon's hits land on the ship in Rifthelm, and a ship sunk from the ground
    explodes there too and leaves its wreck.
  - Whichever layer nobody is playing is simulated, so each game works alone.
- **One app, one galaxy** (the owner, 2026-12-13): Flashpoint ships inside Rifthelm's app as its second game and
  shares its galaxy record on the computer: one war, one calendar, the same colonies and names (Part 0).
- **Co-op and PvP online, 16 players a lobby to start** (the owner): 8 against 8 in PvP; in co-op, people together
  against bots, which fill any empty places. Sixteen is the first test of scale. Bots fight as Rifthelm's AI ships fly,
  so the game can also be played alone.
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
| Utility (scanners, sensors) | **Utility:** motion scanner, grenade belt, repair tool, nanohive, nanite injector (light and medium), cloak |
| Grades C, B, A; P (Precursor) | **Tiers** (the owner): Standard, Advanced, Prototype and Contraband, each item made by a power or a corporation (Part 2c) |
| Contraband variants (+20%) | **Contraband**, the top tier: never sold, only won at a match's end, and traded on the black market (Part 2c) |
| Modules break (`modules.js`) | **The same:** shot servos slow you; a broken seal draws on the rebreather's reserve |
| Insurance replaces the ship | **Stock:** Standard items never run out; other tiers are bought by the copy, and a clone lost uses up the copies it wore (Part 2c) |

## The parts

### Part 0. One engine, two games, one app
**Status:** items 1, 3 and 4 built (the build order's Stage A, item 1: Rifthelm 0.9.15, Flashpoint 0.0.1, PR #174):
the choice of games, `www/flashpoint/`, the mercenaries' six slots, `assaults` reserved in the
record, the revision and the merge. Item 2 (moving the shared modules) is left for later: Flashpoint's page loads
Rifthelm's modules from `www/` as they are, so nothing is copied. Item 5 built with the contracts (Flashpoint 0.1.0): a
contract moves the galaxy's day on by one.
1. **One app** (the owner, 2026-12-13): Flashpoint is the second game in Rifthelm's app (`apps/rudolf-rifthelm`), so
   both reach the same saves without any Rudolf OS change (the desktop keeps a package's saves together, under any game
   id the package uses). The app opens on a choice of the two games, remembered; the Library listing describes both.
   Flashpoint keeps its own pages, modules and tests inside the app (`www/flashpoint/`, `tests/flashpoint_*`).
2. Move the modules both games use into a shared place so that neither copies the other:
   - `galaxy.js`, `scene.js`'s worlds, `terrain.js`, `factions.js`;
   - `render.js`, `meshes.js`, `sound.js`, `i18n.js`, `settings.js`, `touch.js`, `net.js`;
   - `lib/gamekit` already holds what both need from Rudolf OS.
   Rifthelm keeps working unchanged, checked by its whole suite.
3. **One galaxy record** (`save.js`'s, the "galaxy" value): the galaxy's day, its war events, markets, colonies,
   firsts and names, read and written by both games. Mercenaries get six slots of their own beside the six pilots
   (`mercs`), known by ids (`m1`, `m2`…) as pilots are, their own deadlines moved on by `shiftDays` as a pilot's are.
   Its new parts: `assaults` (Part 5) and the mercenaries' war events, tagged as ground battles.
4. **Both open at once:** the two games can be open in two windows. The galaxy record carries a sequence number; a
   game that finds it moved since it loaded reads it again and merges before saving (war events and assaults by id,
   colonies by id, the day the later of the two), so neither undoes the other.
5. **The same day:** a contract takes the mercenary a game day (*start*) to reach the battle and fight it, as a jump
   takes a pilot time; the galaxy's day moves on with it.

### Part 1. On foot
**Status:** the least of it built (Stage A, item 2: Flashpoint 0.1.0, `fp-field.js`, `fp-battle.js`, `fp-input.js`,
`fp-view.js`): walking, sprinting, crouching, jumping and mantling onto chest-high cover; first person and over the
shoulder; the field at Frostgate Crag on half-metre grids (the ground, and the top of whatever stands there), line of
sight, shots and feet all stopped by the same list of what stands on the field (item 6). Keyboard and mouse, a
controller and touch. Buildings, `terrain.js`'s worlds and the rest wait for Stage B.
1. A first-person body: walk, sprint, crouch, jump and mantle, with collisions against terrain, buildings and other
   bodies.
2. The ground at walking scale: `terrain.js` detail down to a metre near the player, with surface ports' and cities'
   buildings as solid places to fight through.
3. The world's own conditions:
   - gravity from the world (heavier worlds: slower, lower jumps);
   - air (none, thin, thick or toxic; a seal is needed where it can't be breathed);
   - cold, the day and night (city lights at night), and the weather.
4. Mouse and keyboard, gamepad and touch, and the Settings screen Rifthelm already has.
   **Built (Flashpoint 0.9.0; the owner, 2026-12-17: "Add graphics/audio/controls settings to Flashpoint's escape menu similar
   to how they appear in Rifthelm's, but designed for Flashpoint's own gameplay. Keep setting selections for Rifthelm and
   Flashpoint separate." and "Resolve the existing issues with Flashpoint's firing, aiming, and movement functions"):**
   `fp-settings.js`, Flashpoint's own three pages in the pause menu and on the mercenary's screen, kept in their own save; every
   key, mouse button, the wheel and gamepad button rebound; presses and quick clicks no longer lost between the battle's steps.
5. Low-power mode and the software-renderer rule from the start.
6. **Line of sight, cover and solid ground** (the owner, 2026-12-10: "it appears at certain points from a person's
   perspective that the NPCs are able to view and fire at each other thru solid objects and the ground itself"):
   - one list of what stands on a field (rocks, ice, walls, bunkers, the cannon's plinth, buildings), each with its
     shape and height; the renderer draws exactly that list, so what is seen and what blocks are the same thing;
   - a bot sees an enemy only along a clear line from its eyes to the enemy's body: the ground (rises, the crag,
     crevasse walls) and anything standing on it block it; it targets the nearest enemy it can see, not the nearest
     there is;
   - every shot, a bot's or a player's, is a ray stopped by the first thing it meets: ground, cover or a body; a miss
     lands on what it hits (snow, rock, a wall) and shows it;
   - feet are kept out of solid things: bots walk round rocks, walls and the plinth rather than through them;
   - cover is chest high on purpose (*start*: 1.2 to 1.35 m): standing, you see and shoot over it; crouched behind it,
     you can't be seen or hit through it;
   - a test runs a whole battle and fails if any shot passes through the ground or cover (the concept battle: 0 of 309).

### Part 1b. Clones: respawns, phase relays and revives
**Status:** built for king of the hill (Stage A, item 4: Flashpoint 0.1.0): downed and terminated (an explosive, the
head, a second downing, finished while downed), VITAL SIGNS FAILING for 20 s, the nanite injector (2 s, 40%, four
doses), giving up, clones after 10 s at a relay of the side's (the base's, or the forward one with the cannon) within
25 m and out of enemy sight where it can be, or a drop pod at the base; 2 s phase-shifted (no ring, ended by firing).
The other battles' relays come with them.
The owner, 2026-12-13. Mercenaries are clones by default: when a body is lost, the mercenary's consciousness transfers
to a new, available clone. In every kind of battle a fallen mercenary comes back that way, and one not yet gone can be
revived. Numbers marked *start* are tuned in play.
1. **Two ways back:**
   - **dropped from orbit** in a pod from the side's capital ship, onto its drop zone or a point the mercenary picks on
     ground the side holds (*start*: 4 s from the pick to the landing; longer when the side has lost orbit, Part 5,
     item 6);
   - **phased in** on the ground beside a **phase relay** the side controls: beamed in on the spot, with no fall.
2. **Phase relays:** structures standing on the field (drawn and solid as cover is, Part 1, item 6), each held by one
   side. Their control follows the battle: as an objective is taken, or as a battle moves on in the modes that move.
   - **King of the hill:** a relay at each side's drop zone, always its own; a forward relay beside the cannon's ring
     goes with the cannon.
   - **Dreadnought:** the defenders' relays along the road fall to the attackers as the convoy passes each phase; the
     escort carriers carry the attackers' relays with them (lost while a carrier is down).
   - **Team deathmatch:** relays at each end of the field, fixed (Part 4c's spawn points are these). **Built** (0.10.0).
   - **Bulwark:** the defenders' relays inside the base; a tear-side relay is the Riftborn's way in and no one's to use.
3. **A wide spawn radius** round a relay (*start*: 25 m): the clone appears at the point in it farthest from any enemy,
   and out of every enemy's line of sight when there is such a point, so a relay can't be watched to the spot.
4. **Phase-shift:** a clone that has just phased in, or just climbed out of its pod, is out of phase for a couple of
   seconds (*start*: 2 s), shimmering and translucent: it can't be hurt, and it can't contest or take an objective. It
   ends early if the clone fires or uses an item. It is there so that clones coming in can't be kill-camped.
5. **Downed or terminated.** A blow that would kill decides what happens:
   - from an **explosive** weapon, a **shot to the head**, or a mercenary **downed a second time** in the same life:
     the respawn screen reads **VITALS TERMINATED**, and no one can revive them;
   - from any other weapon fire, anywhere but the head: they fall **downed**, and the respawn screen reads **VITAL
     SIGNS FAILING**, with a timer counting down from 20 s; at zero it reads VITALS TERMINATED.
   While downed they lie where they fell, can't move or fire, and can call for a medic. They may give up and respawn
   before the timer runs out (*start*, a proposal: once the mode's respawn delay has passed).
6. **Finishing:** an enemy who shoots a downed mercenary in the head cancels the timer, and the screen turns to VITALS
   TERMINATED. Bots do this when it's safe to.
7. **Seeing who can be saved:** friendly mercenaries see an icon over each revivable ally, with the timer as a ring
   round it (*start*: within 60 m, and on the minimap), never over enemies.
8. **The nanite injector:** a utility item for light and medium frames (the medic's), not for heavy ones. Held next to a
   downed ally (*start*: 2 s, broken if the medic is hit hard or moves away), it brings them back where they fell, with
   some health (*start*: 40%) and empty shields. It holds a few doses (*start*: 4), refilled at supply drops and
   nanohives. A revived mercenary is on their second life's last chance: downed again, they are terminated.
9. **What it counts:** a down counts as the kill for whoever did it; a revive scores the medic a point; a revive costs
   no reinforcement where a mode counts them (Dreadnought), and a clone does. Bots carry injectors in the same frames
   and revive their own.
10. **No Hardcore for mercenaries** (the owner, 2026-12-13): a mercenary is a clone by default, and their
    consciousness never ends: at VITALS TERMINATED it transfers to the next available clone. So there is no one-life
    rule and no Hardcore mode for mercenaries, unlike pilots; VITALS TERMINATED only means that body can't be saved.
11. **The suit:** a clone comes back in the fitting it fell in, or another of its saved fittings, chosen on the respawn
    screen with where to come back (a relay or a pod point). **Built** (0.10.0), in every kind of battle; before it, the place
    picked on that screen was not taken either.
12. **The look and sound:** the phase-in as a column of light folding into a body, the pod's fall and the dust it
    raises, the shimmer of phase-shift, a downed body's failing vitals in the HUD; captions and voices in all five
    languages.

### Part 1c. The sky: time of day, suns, moons, stars and weather
**Status:** built (Stage B, item 6: Flashpoint 0.2.0, `fp-sky.js`, with Rifthelm's renderer gaining the light's and
the ambient's colours and fog): items 1 to 9. The place from the contract's seed (a locked world's near the
terminator); the sun, a companion, moons in their phases and, from a moon, its planet, all from `scene.js` at the
battle's moment, moving as the world turns; the light from them (a star's tint kept at a quarter, as the eye balances
it); the sky's colour from the air (black without it), dusk's glow, the stars of that system turning overhead; the
weather drawn from the climate, latitude and season, at most one slow change (a fifth of battles), fog, snow, dust
and storms shortening sight (to 60 m in thick fog), lightning and thunder, rain and wind heard; at night soldiers see
30 m (the owner, 2026-12-14) unless the other shows a lamp or fires (bots light lamps, all but every third), suit lamps (L) and night vision
(N). The contract shows the local time and weather; the fitting offers dawn, midday, dusk or midnight. Low-power: a
coarser dome, fewer stars and flakes. The galaxy's own glow at night and eclipses: Stage D, Part D10 (2027-01-01). A haze
in the colour of the world's own air, where that is odd: Stage D, Part D10 (2027-01-02).
The owner, 2026-12-13: a ground battle's sky is the sky of that place at that time, worked out as Rifthelm works out
its worlds, and at night its stars are Rifthelm's.
1. **Where and when:** every battlefield has a place on its world (a latitude and longitude, from its site, as
   `surface.js` places ports) and the battle a moment: the galaxy's day and hour (Part 0, item 5). From them and the
   world's own spin (`scene.js`'s axis, tilt, length of day and phase, the same numbers Rifthelm flies by), the game
   works out where everything in the system stands in that place's sky.
2. **The star (or stars):** the system's star is up or down, and where, from the battlefield: its height above the
   horizon and its bearing along it, rising and setting as the world turns during the battle (on most worlds a battle
   of 12 to 20 minutes moves it a little; on a fast-turning world, visibly). Its colour and size in the sky are its
   own (a red dwarf large and dim-red, a white star small and harsh). A companion star (`scene.js`'s companion) is a
   second sun with its own place in the sky, and can make a "night" with one sun still up.
   - The light follows it: the direction and colour of the sunlight and the shadows, dawn and dusk as the star nears
     the horizon (long shadows, a reddened light where there's air), and the dark when it's down.
3. **Tidally locked worlds:** the star never moves in their sky. A battlefield on the day side has it fixed overhead or
   low as its place has it; on the night side, endless night; near the terminator, where most of them are (as Rifthelm
   puts their ports), a sun fixed on the horizon and a permanent dusk.
4. **Moons:** each of the world's moons is in the sky where its orbit (`scene.js`'s moons) puts it at that hour,
   rising and setting, in its phase as the star lights it (full, half, a crescent), at its true size for its
   distance, giving moonlight at night by its phase; seen by day as a pale disc where there's air. Eclipses happen
   when the geometry says so.
   - **On a moon:** its planet hangs fixed in the sky (moons are locked to their planets), a great disc in its own
     phase, lighting the night by planetshine; a gas giant fills a wide part of the sky.
5. **The stars at night:** the sky Rifthelm draws from that system: every star at its true direction and brightness
   from the system's place in the galaxy (`render.js`'s sky at infinity), the galaxy's own glow, and the system's
   other planets as bright points where they stand. It turns overhead as the world turns.
   - **No air, no blue:** on airless worlds the sky is black by day too, with the stars out beside the sun; on worlds
     with air, the sky's colour comes from the air (thin air darker, thick air paler), and stars show only when the
     star is down.
6. **Weather:** each world's weather drawn from its climate (the galaxy model's surface temperature, air, water and
   type), its latitude and season, deterministic from the place and the day, so every player in a room has the same:
   - clear; scattered cloud; overcast; fog or haze; rain; snow; storms (thunder and lightning); blizzards; dust and
     sand storms; on worlds with odd air, coloured hazes; on airless worlds, none at all;
   - **at night, weather hides the sky:** thin or scattered cloud hides part of it (stars dimmed and gaps between the
     clouds, a moon blurred into a halo behind thin cloud); overcast, fog, a storm or a blizzard hides it entirely, with
     only a moon's or the planet's glow through the cloud, if any;
   - by day, cloud softens the light and shadows, and the star shows as a bright patch or not at all;
   - weather can change once during a battle (*start*: at most once, slowly), and lightning lights the field for an
     instant;
   - what it changes in play: fog, snow, dust and storms shorten how far a soldier sees and bots spot (*start*: down to
     60 m in thick fog), and rain and wind are heard; nothing else (the owner, 2026-12-13).
7. **Night in play** (the owner, 2026-12-13): suit lamps and night vision (Rifthelm's night vision, in the
   suit's HUD); a lamp or a muzzle flash shows a soldier from far off; moonlight and planetshine light the field by
   their phase.
8. **Choosing when** (the owner, 2026-12-13): a contract shows the battle's local time and weather before it's taken; offline, a battle may be
   played at the galaxy's own hour, or at a chosen one for a quick battle (Part 4, item 3).
9. **Low-power mode and software renderers:** the same sky with fewer stars, moons and the planet as flat discs, and
   cloud as one moving layer.

### Part 2. Suits and fitting
**Status:** items 1 to 3, 5 and 6 built (Stage B, item 7: Flashpoint 0.3.0, `fp-gear.js`, PR #179): the nine
frames (light, medium and heavy for assault, scout and support; a heavy weapon's mount on heavy frames, empty until
Part 3's heavy weapons), the core, internal, utility and weapon modules of the table, a suit's numbers derived from
them, the power cell's watts; the fitting screen with a plan of the suit, front and back, every slot where it sits;
up to six fittings kept with the mercenary (no insurance: Standard never runs out, the rest is stock). In the battle:
armour, shield and its return, speed and jumps, grenades, injector doses, the weapons' damage, rounds and spread, the
clone's wait, the medical kit, the nanohive, the repair tool (Use beside a hurt ally), the motion scanner (moving
enemies marked through cover) and the cloak (light frames: crouched, still and not firing, seen only within 6 m while
the battery lasts). Bots still wear the medium assault frame's stock fit (0.1.0's soldier) until the frames' own
models come (Part 2b). Item 4: a mercenary is at a port since 0.4.0 (Part 2d, item 6), and fits there; from a supply
drop waits for Part 5. The seal's reserve counts since 0.7.0, once the seal is broken (Part 3, item 2).
1. Frames: light, medium and heavy (*start*: 3 of each, one per role: assault, scout, support), each with its slots, mass
   and power cell, and a stock fit as ships have.
2. The modules in the table above, in the catalogue form `outfit.js` uses: category, sizes, tier, maker, price, draw
   and a line of text. A suit's stats are derived from its frame and modules as a ship's are.
3. The fitting screen: a plan of the suit (front and back) with every slot where it sits, as `shipplan.js` draws a
   ship.
4. Where to fit: at any port of the power you fight for, and in the field from a supply drop (Part 5).
5. Storing suits and modules, as `hangar.js` stores ships.
6. No insurance: a suit is never lost as a ship is, because Standard items never run out and the other tiers are
   kept as stock (Part 2c).

### Part 2c. Tiers, makers and markets
**Status:** items 1, 2, 4 and 5 built (Stage B, item 7: Flashpoint 0.3.0, `fp-gear.js`), with item 3 from 0.1.0: the four
tiers on every item's strengths; the makers (each great power, and three corporations a cluster, each based in a
great power of its cluster); their variants within ±8% a stat, traded; standing opening the tiers; the stock, counted copies used up as clones are lost (shown on the pay slip), a fitting falling back to
Standard item by item, the fitting screen showing how many clones' worth it has left; a new mercenary's five clones'
worth of an Advanced fitting from a home maker (Part 2d, item 8), given too to a mercenary saved before 0.3.0. The
market (Flashpoint 0.4.0, `fp-market.js`: Part 2d, item 6), and item 7, the black market's menu, between the mercenaries
of one galaxy on one computer: listings in the galaxy record, the 2% fee, 30 days, the seller paid when next played. The
makers' own looks on the models (item 4; Flashpoint 0.33.0, Rifthelm 0.9.86, `fp-look.js`: "The next items" entry 6). Contraband
drops (item 6) and trade between two people of a room: Stage D, Parts D7 and D9 ([its plan](plan-flashpoint-stage-d.md)). Not yet:
the service between players (item 8).
The owner, 2026-12-13.
1. **Four tiers,** for every item a mercenary wears or carries (frames, modules, weapons, optics and utility items),
   each better than the one before (*start*: Standard ×1, Advanced ×1.15, Prototype ×1.3, Contraband ×1.45 on the
   item's strengths):
   - **Standard:** free and never runs out; every mercenary can field it at any time.
   - **Advanced** and **Prototype:** bought from the market between battles, one at a time or in bulk. Prototype is
     the highest tier regular market access gives.
   - **Contraband:** never sold on the market; won at a match's end, or bought from other players on the black
     market (items 6 and 7).
2. **Standing opens the tiers,** with the power or corporation that makes the item (Rifthelm's reputation steps):
   Standard for anyone not Hostile; Advanced at Friendly (*start*); Prototype at Allied (*start*). A corporation's
   standing follows the power it is based in.
3. **How a mercenary's standing moves** (the owner, 2026-12-13), unlike a pilot's:
   - only with the power or faction the mercenary fights **for**: up when that side wins the battle, down when it
     loses (*start*: +20 and −10 on Rifthelm's −1000 to 1000 scale, Bulwark's waves and team deathmatch at half);
   - fighting **against** a power or faction never lowers standing with it: a mercenary is hired, not an enemy;
   - but **executing** a downed, revivable soldier of the other side (the headshot that turns VITAL SIGNS FAILING to
     VITALS TERMINATED, Part 1b, item 6) lowers standing with the power or faction that soldier fights for
     (*start*: −5 each), bots' soldiers included; killing a soldier outright, or one already terminated, does not;
   - none of it spreads to a power's allies, as a pilot's deeds do in Rifthelm; a corporation's standing follows its
     power's as before.
4. **Makers and their variations:** within a tier, an item comes in variants by the great power or corporation that
   makes it, each with its own look (the power's colours, emblem and shapes, or the corporation's) and slightly
   different strengths and weaknesses (*start*: within ±8% on each stat, traded so that no variant is better at
   everything), while keeping the same battlefield role and way of being used: a maker's scout rifle is still a scout
   rifle. Each great power makes its own line; a few corporations (*start*: 2 to 4 a cluster, from the galaxy's seed,
   among Rifthelm's smaller factions or new ones) make theirs and sell across borders.
5. **Stock, used up as clones are lost:** Advanced, Prototype and Contraband items are kept as counted stock. A clone
   lost (VITALS TERMINATED, Part 1b) uses up one copy of each such item it wore; a revive loses nothing. A fitting
   whose stock runs out falls back to the Standard item in that slot, and the fitting screen shows how many clones'
   worth each fitting has left. (Read from the owner's "purchased individually or in bulk"; to be confirmed.)
6. **Contraband drops:** at a match's end, a mercenary may be given one Contraband item, picked at random, with a low
   chance that rises with how well they played (*start*: 1% at the bottom of the scoreboard to 5% at the top, from the
   match's score: kills, revives, objective time and the side's result). At most one a match; none in matches against
   bots alone (*start*), so it can't be farmed offline.
7. **The black market,** a menu beside the market:
   - a mercenary pays a small fee (*start*: 2% of the asking price) to list a Contraband item at a price of their
     choosing, for up to 30 days;
   - any other player can buy it while it is listed; the money goes to the seller, the item to the buyer;
   - an item still unsold after 30 days goes back to the seller's stock, and the fee is not refunded.
8. **What the black market needs:** trading between players needs a service online that holds the listings and is
   the only record of an item while it is listed: listing moves the item out of the seller's save into the service,
   and a sale moves it into the buyer's. Saves are kept on players' own computers, so the service must decide what a
   save may claim (the drops it granted, the sales it made) or Contraband could be copied. Until that service exists,
   Contraband is kept and used but can't be sold; on one computer, the mercenaries of the same galaxy can trade with
   each other through the black market's menu (*start*).

### Part 2d. Pay: contracts, battles and spending
**Status:** the least of it built (Stage A, item 5: Flashpoint 0.1.0): the contract board (offers from the home
power's wars, or at peace the powers that think best of the mercenary: front systems, a world there, the pay in the
currency and in SU), the queue against bots, and the pay slip (base fee, the result, performance at 4 SU a point, the
objective share, the difficulty), paid into the wallet; standing +20 or −10 with the side fought for, −5 with the
victims' side for each execution; leaving pays nothing and counts as a loss. Friendly fire is off against bots, so no
fines yet. The battle's mark on the war (the war effort) is left to Stage C. Items 4 and 6 (Flashpoint 0.4.0,
`fp-market.js`, `fp-shop.js`): a mercenary is at a port (their home capital at first; after a battle, their side's port
behind that front; a day takes them to any capital not Hostile to them, or a free port), and buys there at item 6's
prices; a fitting is restocked at once; the exchange at Rifthelm's spreads, 8% at a free port and 15% on the black
market. Looks come with Part 2b's models; tours, retainers and security with Stage B's item 9.
(Flashpoint 0.20.0, Stage B item 9) **Security** (the owner's choices of 2026-12-19: both kinds of battle, loot and
security, a colony treasury): on a day `raids.js` has a sponsored ground colony's port raided (its odds from the colony's
security, now counting its ground defences), the board offers its defence through the sponsor, the base the defence reward for
the raiders' number, no more than the colony's treasury holds. A small raid (two raiders) is fought at the colony's port
(`colonyport`, `fp-raid.js`): the militia hold the stockpile while the raiders come down by pod in waves (3, 5 and 8 of them),
a fallen raider staying down; raiders at the stockpile with no militia there load it (about 110 s, faster with more of them).
Every wave down drives the raid off (+100%); the battle's limit reached, the raiders give up (+50%); fully loaded, they get
away with it. Each defence is a record in the galaxy's `world.defence` (won or lost, its pay taken from the treasury); held,
the colony's security is up for the season; lost, the port's stock is looted as a raid in Rifthelm loots it (`Rr.loot` from
the colony's own market). (Flashpoint 0.21.0, Rifthelm 0.9.50) A raid of three or four ships is a team battle over the port's
three points (`F.POINTS`: the landing control by the raiders' field, the stockpile, the warehouse by the colony's buildings;
the first the raiders' at the start, the others the militia's). A side alone at a point turns it its way (10 s from the
other's to its own, faster with more of them; both there, nobody turns it); each point held scores a point a second. The
militia drive the raid off at 600; the raiders strip the port at 600 (540 for four ships). Both sides come back as often as
they fall, the militia at their buildings, the raiders by pod on the landing field; at the battle's limit the side nearer
its goal wins. The offer says the ships (`Hold {s}'s port against a big raid ({n} ships)`), its base the bigger reward
(1,500 SU a ship, as ever no more than the treasury holds). In the bots' battles, about six minutes each with the points
changing hands ten to twenty times, the militia won 3 of 6 against three ships and 2 of 6 against four. (Flashpoint 0.22.0,
Rifthelm 0.9.58, "The next items" entry 1) **Independent colonies:** an independent colony (no sponsor) raided on its ground hires
its own defence: the offer under the colony's own name (its militia in work colours of their own, a dome for an emblem), paid
in its scrip (`c.scrip`, at colonies.js `scripRate`'s day rate; Flashpoint registers the galaxy's scrips with the economy) from
its treasury (25% of its trade), with no power's standing asked or moved. A held defence gives +20 standing with the colony, a
loss or leaving −10, kept in the mercenary's record (`m.cols`, `fp-colony.js`; up to 200 colonies, within ±1,000) and shown on
the board's offer. The mercenary stays at the port they left from (no power's transports). The scrip is a currency like any
other in the wallet and at the exchange, at a free port's 8% wherever it is changed (15% on the black market), listed under
its colony's name. **Part 2d's security is done.** Tested in `tests/flashpoint_colony_t.js` (14 checks) and
`tests/flashpoint_indep_browser_t.js` (10 checks; port 8905).
Tested in `tests/flashpoint_raid_t.js` (22 checks) and `tests/flashpoint_security_browser_t.js` (10 checks; port 8904).
(Flashpoint 0.18.0, Stage B item 9's ninth part) Contracts joined to the assaults (Part 5, items 1, 2 and 4) and item 1's
**tours**: the board offers a battle in each assault under way in the mercenary's wars (its day, and both capital ships' hulls
where the assault left them), and the front's systems with none on a world a ship can't land on, where taking one opens an
assault (`RiftAssaults.open`); a king of the hill battle starts with the assault's hulls and leaves them where it ended
(`RiftAssaults.battle`), and every battle of the war, a Dreadnought's too, adds its war effort (+18 won, +4 lost), shown on the
slip. A tour of each assault is offered beside its battle: taken (asked first), its battle comes first on the board, each paid
as a contract; when the assault ends, the completion bonus (1,500 SU in the employer's currency at the day's rate) if the
employer won it, shown at the next visit home or to the board; another contract, or Leave the tour, ends it (asked first) and
the bonus with it. Item 2: a Dreadnought's base ×1 (600 SU, it was 900) and its objective share (the Dreadnought destroyed, or
the cannon wrecked), as a carrier sunk's.
(Flashpoint 0.19.0, Stage B item 9's tenth part) Item 1's **retainers**: at Allied standing (500) the board offers one from the
power the mercenary stands best with, while none is held; taken (asked first), 300 SU a game week in its currency (paid, and
said, at the next visit home or to the board) and 15% more on every battle for it (a line of the slip); a contract for a
power at war with it ends it (asked first), as does Ending it on the board, and it lapses when the standing falls below Allied.
Kept in the mercenary's save.
Item 1's **security**, the owner's choices of 2026-12-19: both kinds of battle (waves at the colony's port for a raid of two
raiders, a team battle over three points for three or four), loot and security (lost: the port's stock looted, as Rifthelm's
raids do; either way the colony's security counts it), and a colony treasury paying the defenders. Its first part, Rifthelm
0.9.46: the treasury (a share of each season's trade) and the galaxy's record of ground defences (`world.defence`), counted
towards the colony's security. Not yet: security's contracts and battles; hazard pay (with orbit, Part 5 item 6); fines
(friendly fire is off against bots). (Since Stage D, Part D10, a tour's
bonus waits at the employer's port if the mercenary has moved on: `merc.js` `owe`, `collect`.)
Proposed 2026-12-13 for the owner's word, on Rifthelm's money (its "Money" section): every amount is reckoned in SU
and paid in a currency at the day's rate. Numbers marked *start* are tuned in play.
1. **Contracts are how a mercenary is hired.** A power's or a faction's contract board (at its ports, and on the war
   map for any battle in reach) offers contracts; each names the employer, the battle (the assault, the world, the
   kind of battle), the side, the currency, the base pay, the terms below and any standing it asks for. Taking one is
   free and takes the mercenary to the battle (Part 0, item 5).
   - **A battle contract:** one battle.
   - **A tour:** every battle of one assault, as long as it runs (Part 5, item 2), with a completion bonus (*start*:
     1,500 SU) if the assault ends in the employer's favour; leaving a tour early forfeits the bonus, not the pay
     already earned.
   - **A retainer,** offered at Allied standing: a power pays a stipend (*start*: 300 SU a game week) and 15% more on
     every battle while the mercenary takes only its contracts; taking an enemy of it's contract ends the retainer.
   - **Security:** a colony's owner hires defenders against a raid, paying from the colony's treasury in its sponsor's
     currency or its own scrip (Part 5, item 11); on one computer, the galaxy's pilot's colony can hire its mercenary.
   - **Core Security** hires for Bulwark and pays in SU through free traders, as it is no power's (Part 4b, item 7).
2. **A battle's pay,** itemised on a pay slip at the battle's end:
   - **base fee** for fighting to the end (*start*: 600 SU), by the kind of battle: king of the hill and Dreadnought
     ×1, Bulwark ×0.75 (and its Rift materials), team deathmatch ×0.5 (Part 4c, item 8);
   - **the result:** won +100% of the base, held to time +50%, lost nothing more;
   - **performance:** points for kills, assists, revives (Part 1b, item 9), objective time (the cannon's ring, a
     beacon, a relay taken), vehicles and carriers destroyed, strikes and drops called that landed, and spotting,
     paid per point (*start*: 4 SU; a kill 10 points, a revive 8, a minute on the objective 20);
   - **objective shares:** a share of a bonus pool split among the side by points when its side sinks the capital
     ship, destroys the Dreadnought or wrecks the cannon (*start*: 3,000 SU a side);
   - **hazard pay:** +25% when the side has lost orbit (past −0.6, Part 5, item 6), and +30% on the attack against a
     cut-off system, as Rifthelm's war missions pay;
   - **the difficulty:** Rookie ×0.75, Pilot ×1, Admiral ×1.25 against bots, as `career.js` scales a pilot's rewards;
     no Hardcore factor (Part 1b, item 10);
   - **fines:** friendly kills (*start*: 100 SU each), taken from the slip; executing a downed enemy costs standing
     (Part 2c, item 3), never money;
   - **leaving a battle early** pays nothing for it, and counts as a loss for standing (*start*).
   A middling mercenary on a won 15-minute battle earns about 2,000 to 3,000 SU (*start*, the target).
3. **The currency:** pay comes in the employer's currency at the day's rate, as Rifthelm's war missions do; the
   contract board shows each offer in that currency and in SU, so a strong currency's offer is seen to be worth more.
   Nomads pay in fuel scrip, syndicates in any currency at their cut, a colony in its currency or scrip. Contested
   systems' own trade stays in SU (Rifthelm's rule); a contract's pay doesn't.
4. **Holding many currencies:** a mercenary keeps a balance in each currency, as a pilot does. Because mercenaries may
   fight for both sides of a war (Part 2c, item 3), they will hold coins their next station refuses: an enemy's coin is
   refused, so it goes through a free port or a black market's exchange (8 to 15%); otherwise Rifthelm's spreads (1.5%
   a station's own coin, 3% an ally's, 5% a neutral's).
5. **When it's paid:** a battle's slip at its end, into that currency's balance; a tour's completion bonus when its
   assault ends, waiting at the next port of the employer if the mercenary has moved on; a retainer's stipend weekly.
6. **What money buys:**
   - **gear stock** of Advanced and Prototype items (Part 2c), from the market menu between battles, one at a time or
     in bulk (*start*: 10% off ten or more of one item, 15% off fifty); each item has a value in SU (*start*: a frame
     250 to 350, a weapon 40 to 200, a module or utility item 30 to 75), sold as Advanced at that value and as
     Prototype at three times it, priced as Rifthelm prices ships: list in the maker's own space, +10% at an ally's
     port, +25% elsewhere, +40% near a front, in the station's currency; an enemy maker's gear isn't sold;
   - **Contraband** from other players on the black market, at their price (Part 2c, items 6 and 7);
   - **the black market's listing fee** (2%) to sell one's own;
   - **exchange,** at the spreads above;
   - **looks:** paints, emblems and visors for a frame, for money only (never real money; no shop for real money).
   Standard gear, clones, the ride to a battle and the suit's repair between battles cost nothing: the employer
   provides them.
7. **What it means:** a lost clone costs the stock it wore (*start*: an Advanced medium fitting about 650 SU, a
   Prototype one about 2,000), so a mercenary weighs their fitting against their pay, as Dust 514 did: Standard is
   free and always there; Advanced pays its way for a mercenary who dies three or four times in a won battle;
   Prototype pays for a careful one.
8. **Starting out:** money worth 20,000 SU in the home power's currency, as a new pilot gets, and five clones' worth of
   one Advanced fitting from a home maker.
9. **The pilot's money stays the pilot's** (Part 5, item 12): the two never pay each other, except as above, a
   colony hiring defenders.

### Part 2b. The mercenaries' models, movement and voices
**Status:** items 1 to 4, 7 and 8 built (Stage B, item 8's second part: Flashpoint 0.6.0, `fp-body.js`; the makers' looks of
item 4 in Flashpoint 0.33.0, `fp-look.js`, "The next items" entry 6), every soldier
on the field, the bots too: the three peoples by their power's species (the light-built taller and slimmer with their
wings folded down the back, the balanced, the heavy-built shorter and broader) in the three frames (light: the undersuit
showing; medium: shaped plates and banded waist; heavy: a battlesuit with a boxed helmet, leg braces and a bulky
pack); the look of item 4 (the flag's stripe and emblem stencilled, the power cell lit, sooted jet nozzles, a lit
wrist screen, soled boots); a split body (the legs to the movement, backpedalling, stepping round under a standing
soldier; the upper body and head to the aim); both hands on the weapon's grips by two bones in every pose (the weapon
drawn in where a grip is out of reach); idle breathing, walking and running, crouching, a jump's tuck and a landing's
dip, flinches, reloads and swaps, three deaths; dirt kept by the battle per soldier (its kind by the place and
weather, *start* rate as item 8; a new clone clean, a revive keeping it), drawn from the boots up in four steps. Choices:
every people's hit boxes are the same (the bodies are looks only, as dirt is); bots wear medium frames, as their stock
fit is. (Flashpoint 0.8.0, Stage B item 8's last part, `fp-voice.js`) Item 5's voices: made by a worked-out
throat rather than recorded (no one's voice is in it), one for each people; pain in four sets of three, never the same twice
in a row; the shield's hit the suit's tone; efforts, three deaths; heavy frames through the suit; calls (the cannon taken,
rounds wanted, man down) in each people's own tongue, captioned with the caller's name. Items 2 and 8 in first person: the
wearer's own arms on the grips, dirtied with the weapon from the hands up. Item 3's bash (*start*): 55 damage within 1.9 m,
every 0.9 s, landing after 0.15 s; what it kills is downed; bots do it too. Dirt changing with the weather
(washed off, melted) came with Stage D (Part D10, `fp-soil.js`); each maker's own look with 0.33.0. Not yet: snow melting by
fires.
The owner, 2026-12-09: "Consider the humanoid models in Tremulous and how their joints/movement/controls work, along with
their vocal responses to impacts or damage. Overhaul the appearance of Flashpoint's humanoid player models." Ideas only;
nothing of Tremulous's is copied.
1. **A split body, as Tremulous's (Quake III's) player models are built:** a lower body (pelvis, legs) that runs,
   strafes, crouches and jumps towards where the player is going; an upper body (torso, arms, weapon) that turns on its
   own, within limits, to where the player aims; a head that follows the look. Running one way and shooting another
   reads true from outside.
2. **Arms that hold the weapon by its grips** wherever it points (two-bone reach to a grip and a foregrip), so one
   weapon model serves every pose; the same arms and weapon are the first-person view.
3. **Animations:** idle, walk, run and backpedal, strafe, crouch and crouch-walk, jump, jump-jet burst and landing,
   flinches by where the hit came from, and several deaths; upper-body ones (fire, reload, swap, melee bash) play over
   whatever the legs are doing.
4. **The look:** armour that is worn and built for a job: a shaped chest plate over a dark undersuit, segmented
   abdomen bands, thigh, knee and shin plates, a jump-jet pack, gauntlets with a wrist screen, boots with soles. The
   flag's layout inlaid on the chest, the emblem on it, the power cell glowing in the sun's colour; each people's
   shoulders and build; visors tinted for their eyes. The heavy frame is a battlesuit: a boxed helmet, leg braces, a
   rotary cannon at the hip.
5. **Voices, original, recorded for each people:**
   - pain by health in four sets (above 75%, 50 to 75, 25 to 50, below 25), several takes each, never the same twice
     in a row;
   - a shield hit is the suit's tone, not a voice; an armour hit, a grunt (removed in Flashpoint 0.19.3, the owner, 2026-12-19:
     no cry for a hit, only for going down and for death);
   - effort: jump-jet bursts, hard landings, falls; three deaths;
   - each people a voice of its own (the winged lighter and quicker, the mountain's deep); heavy frames through a suit
     filter;
   - radio callouts (the cannon taken, need ammo, man down), captioned.
6. Concept renders: `flashpoint-mercs` (the frames, three peoples, six poses, first person).
7. **The finish: dulled metal with a sheen** (the owner, 2026-12-13: the concept renders' armour looked "far too new
   and shiny"). Armour and weapons are used equipment:
   - a low, broad sheen rather than a gloss or a mirror: rough, brushed metal and matt paint (*start*: roughness 0.55
     to 0.7, no clear coat), so a highlight is a soft band across a plate, never a sharp glint;
   - wear where wear happens: paint chipped to bare metal on edges and corners, scuffs on knees, elbows, gauntlets
     and the weapon's grips and stock, scratches across the chest plate, soot round the jump-jet's vents and the
     muzzle;
   - the powers' colours kept but muted (*start*: a quarter less saturated), the emblem and the flag's inlay
     stencilled and worn, not enamelled;
   - weapons parkerised and oiled rather than polished; optics' glass stays clean and coated;
   - every tier is used gear: Prototype and Contraband look better made, not newer.
8. **Dirt that builds up through a battle** (the owner, 2026-12-13), from the place and its weather (Part 1c):
   - **what:** mud on wet ground and in rain; snow and frost on cold worlds and in snowfall; dust and sand on dry
     worlds and in dust storms; ash and soot on volcanic ground and near fires and explosions; little of anything
     indoors or on clean decking;
   - **where, in first person:** on the hands, wrists and forearms and on the weapon (the stock, the fore-end, round
     the muzzle), building from spatters to a coat;
   - **where, in third person:** on the rest of the model, from the ground up: boots and shins first, then knees
     and thighs, then the torso, pack, arms and helmet, heaviest where the body meets the ground;
   - **how fast:** with time alive in the battle, and faster for what a soldier does: sprinting and sliding
     through mud, crouching and going to ground, hard landings, being near explosions, and heavier weather
     (*start*: a clean clone is visibly dirty in two minutes and coated in about eight in the worst of it);
   - **a new clone comes in clean** (Part 1b): how dirty a soldier is shows how long they have stayed alive; a
     revive keeps the dirt;
   - **it changes with the weather:** rain washes dust off and thins mud above the knees; snow melts off indoors
     and by fires; frost builds on a soldier who stands still in the cold;
   - **looks only:** it never changes how well a soldier is seen by bots, or any stat;
   - **how it's kept:** one level per soldier for each kind, and a seed for its pattern, sent with the soldier's
     state so everyone sees the same; drawn by a shared mask on each frame's model; in low-power mode, a tint from
     the boots up.

### Part 3. Weapons and damage
**Status:** items 1 and 3 built (Stage B, item 8's first part: Flashpoint 0.5.0, `fp-arms.js`), with grenades, shields
before armour and the doubled headshot from 0.1.0. The weapons: the pulse pistol; the pulse carbine, the rotary rifle,
the coil marksman, the capacitor rifle and the needle lance as primaries; the rotary cannon and the rocket tube on heavy
frames. Item 2 built (Stage B, item 8's third part: Flashpoint 0.7.0, `fp-damage.js`): what reaches the armour also lands on
one of the suit's modules (a head shot on the visor or the seal, a blast spread over several): the power cell, servos, jump
jets, battery, visor, seal and the utility items carried. Broken (*start* healths, tougher by tier): servos halve the speed and
stop sprinting, jets halve jumps, the battery keeps the shield from coming back, the visor loses the marks and widens the aim, the seal
runs the rebreather's 60 s reserve down where there is no life to have made the air breathable, the power cell takes all but the
seal with it. Repaired by a repair tool (an ally's, or one's own on oneself), by a medical kit once the armour is whole, to a
quarter by a revive, and by a new clone. Bots' suits break the same. Their families (*start*, milder than ships'): pulse ×1.15 on shields and ×0.9 on armour, gatlings ×0.75 and ×1.2,
30% of a needle through a shield, the rest the same against both. Slugs and rockets fall with the world's gravity and
are slowed by its air; pulses and needles go straight. The needle lance is found only (Contraband copies, never
sold), so none can be had until drops (Part 6) or ruins (Part 4, item 2) come. Bots carry the rotary rifle, the coil
marksman and the capacitor rifle beside the carbine. Not yet: vehicles
to take or destroy (item 4). Since Stage D, Part D10 (docs/plan-flashpoint-stage-d.md) rockets lock on to machines and giants (`fp-lock.js`), and two
bunkers of Frostgate Crag have turrets to take or destroy (`fp-turret.js`).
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

### Part 3b. Recoil, sights and the capacitor rifle
**Status:** recoil and sights for the carbine and pistol (Stage A, item 3: Flashpoint 0.1.0): each shot kicks the view
up (40% less aiming down the sights), most of it settling back, and drifts it a little sideways; the spread blooms
with quick fire; aiming moves the camera in (1.4 m) and narrows the view (62° to 52°); either shoulder. (0.5.0, Stage B item 8's first part) Items 1, 2
and 4: each weapon's own kick, seen in the weapon and the shoulders too; each weapon's own sight, the weapon raised to
the eye on it in first person (iron, reflex, the 4× scope as a scope view from either camera, the needle's ring, the
capacitor's 2× optic), the heavy ones braced at the hip; the capacitor rifle with item 4's numbers. (0.7.0, Stage B item 8's
third part) Optics are modules for a sight mount: iron sights, a reflex, a 2× optic and a 4× scope, tiered, made and sold as the
rest; a sidearm takes the first two, a primary any; the closer, the steadier and the slower to the eye (*start*: 0.14 to 0.36 s),
the aimed spread reached only as the weapon comes up. The needle lance keeps its ring, the heavy weapons stay braced.
The owner, 2026-12-09: "Give the weapons more visible recoil and the ability to aim with mounted sights and optics. Add a
weapon called a capacitor rifle that charges with holding left click up to 1.5 seconds, and then fires on release - doing
more damage the longer it's held."
1. **Recoil you can see:** each shot kicks the view up (with a little sideways drift) and the weapon kicks back and up
   harder still; the view settles back on its own. Each weapon its own kick (*start*): the coil marksman's large and slow
   to settle, the pistol's sharp, the carbine's and rotary rifle's small but climbing in a burst, the needle lance's
   almost none. In third person, the shoulders and weapon kick too.
2. **Aiming through sights and optics** (right mouse, or the left trigger): the weapon comes up to the eye on its
   sight; aimed, the spread tightens, the kick is less (*start*: 40% less on the view, half on the weapon), the view
   zooms a little and movement slows.
   - pulse pistol: iron sights (a notch and a glowing front post);
   - pulse carbine: a reflex sight (glass, a red dot);
   - rotary rifle: a reflex sight (an amber dot);
   - coil marksman: a 4× scope, seen as a scope view;
   - needle lance: a Precursor ring sight;
   - capacitor rifle: a 2× optic whose ring shows the charge;
   - rocket tube and rotary cannon: none; braced at the hip, the heavy frame's spread tightens instead.
   Optics are modules for the weapon's sight mount, tiered like the rest.
3. **An over-the-shoulder third-person view** (the owner, 2026-12-09: "an over-the-shoulder third-person view that uses
   the reticle to aim by default, with aiming down the sights in third-person causing the screen to zoom in slightly"):
   - the camera sits behind and to the right of the mercenary (*start*: 1.9 m back, 0.6 m right, a little above the
     head), and the reticle at the screen's centre is the aim: shots go where it points, the weapon turning to meet it;
   - aiming down the sights brings the weapon up to the eye on its sight and the camera in closer (*start*: 1.4 m
     back), with a slight zoom (*start*: field of view 62° to 52°); the reticle stays;
   - the shoulder can be swapped (a key), for corners on the left;
   - first person stays one key away; each player picks either view, and its reticle and charge colours are the same.
4. **The capacitor rifle** (a primary, medium mount):
   - Hold the trigger to charge, up to 1.5 s; it fires when released. The longer the charge, the more damage
     (*start*: 15 at a tap, rising to 70 at full charge).
   - At full charge (1.5 s) the reticle turns from white to yellow at once, with a small audible blip.
   - Held on, from 1.8 s to 3 s the reticle turns slowly from yellow to orange to red.
   - At 3 s still held, the rifle surges: it overheats, burns its holder (*start*: 8 health), and vents into a forced
     cooldown (*start*: 2.5 s) in which it cannot fire.
   - A full-charge shot brings an unarmoured soldier from full health to 30% (70 of 100); shields and armour take
     their share first, as with every weapon.
   - Heat: every shot makes heat, a longer charge more (*start*: 10% for a tap, 25% at full charge); holding past full
     charge warms it further (*start*: 6% a second); heat bleeds away once it has rested (*start*: 15% a second after
     0.6 s). At 100%, the same forced vent as a surge.
   - The cells along its side and the rings at its muzzle light with the charge, in the reticle's colour; red cells
     and steam while it vents.
5. Concept films: `flashpoint-recoil-capacitor` (with sound: the shots, the blip, the surge and the vent) and
   `flashpoint-over-the-shoulder`.

### Part 3c. Five new weapons
**Status:** built, by the scheduled task track A, a PR at a time. Built (Flashpoint 0.27.0, Rifthelm 0.9.74): the burst
rifle and the magnum revolver (items 1, 3 and 6; their parts of 11 to 14). Built (Flashpoint 0.28.0, Rifthelm 0.9.75, in a
conversation with the owner): the lever-action shotgun (items 4, 7 and 8; its parts of 11 to 14). Built (Flashpoint 0.29.0,
Rifthelm 0.9.78): the rotary grenade launcher (items 2 and 9; its parts of 11 to 14). Built (Flashpoint 0.30.0, Rifthelm 0.9.80): the
neutron lancer (items 5 and 10; its parts of 11 to 14). Filmed (2026-12-23, with Part 3d's rifle): the concept film
`flashpoint-new-arms` (item 14's film; Flashpoint 0.35.0 as it stands, sent to the owner, not in the repository; its script
`tools/flashpoint-concepts/film-new-arms.js`).
- *The neutron lancer as built, for the owner to overrule:*
  - after a shot it loads the next cell at once (no key to press); a swap before the round is in loses the charge, and a pull
    with none in starts it again;
  - price 200, the rocket tube's (the plan's "as the rocket tube's or a little above"); kept off 240 so that no weapon is dearer
    than the rest's 40 to 200 SU;
  - its beam is instant (traced the moment it fires, not flown), 1.6° from the hip, 0.5° braced and still; a body's head in its
    line takes double, as every head does; a downed enemy in its line is finished, and counts as one of its four;
  - a Carapace's plates are neither worn nor stop it (the shield likewise);
  - bots carry it in **team deathmatch**, not king of the hill: each side's seventh (a carbine there) on a heavy frame (125 and 40)
    with a carbine beside it. King of the hill, Bulwark, Dreadnought and raids keep their bots: their old checks hold every bot of
    a king-of-the-hill battle to the medium frame, and their battles were weighed with it. A lancer bot draws it for two or more
    enemies in its line (within 0.25 m of the beam past each body), or one with 300 or more health, never past 260 m nor at a lone
    light suit past 60 m; it puts it away 0.5 s after firing, and its coils charge while the carbine is in hand;
  - the HUD's charge: a bar in six parts, violet filling, white with "Ready"; "Feet on the ground to fire" when it is braced in vain.
- *The grenade launcher as built, for the owner to overrule:*
  - the gate opens in 0.25 s before the first round (0.55 s each after), and shuts in 0.15 s before it can fire; a bot reloads
    all six in 3.6 s;
  - drag 0.06, so that the longest throw (at about 42°) is 120 m on level ground;
  - a grenade that bounced stays on its fuse (1.5 s from firing) wherever it rolls, even past 6 m; struck by an unarmed one, a
    body is only bounced off;
  - an armed grenade striking a body bursts at that body's middle, so a direct hit does the whole 85;
  - its blast in a Dreadnought battle counts as a hand grenade's against the convoy (not as a rocket's);
  - bots carry it in king of the hill only, the seventh of each side in the carbine's place, with a pulse pistol. "Behind
    cover" is a target seen but whose lower body is hidden, or one unseen within 15 to 70 m with the air clear above them;
    anyone else, or anyone nearer than 15 m, gets the pistol (kept at least 1.5 s before it changes back);
  - price 160; its spread 2.4° from the hip, 0.9° aimed; kick 0.05.
- *Two older checks changed how they count, not what they ask:* `flashpoint_arms2_t.js` 22 and `flashpoint_strikes_t.js` 31
  counted shots and supply pods in the battle's event log, which keeps only its last 400 or so; with the grenadiers' events
  the earlier ones had scrolled out. They now count every event as it comes, with the same limits.
- *The shotgun as built, for the owner to overrule:*
  - its cone is the weapon's own spread (4.5° from the hip, 2.5° aimed, a little less through a reflex), and moving widens it
    as it does every weapon's;
  - its recoil: 0.062 a shell (under the coil marksman's 0.07, the primaries' largest), settling at 4.5;
  - closing the action after loading takes 0.2 s before it can fire;
  - a bot's shell is one bolt carrying the pellets that would land at that distance (all eight within 4.5 m, seven at 8 m,
    four at 20 m), each with its fall-off; a bot reloads the whole tube in 3.3 s;
  - bots carry it in team deathmatch only, the fifth of each side. A colony's raids keep 0.26's weapons, as 0.27.0 left them,
    until their sides are weighed again;
  - price 130.
- *Its look, from 0.28.1* (the owner, 2026-12-21: "The shotgun should be a bit more sci-fi styled in its appearance, but still being
  lever-action"): a slab-sided receiver with a lit strip over the loading gate, the barrel in a vented shroud with a
  ported brake, a ribbed fore-end, a skeleton stock of two struts, and six amber pips along the tube, one lit for each
  shell in it. The lever is as it was.
- **Weapons with no magazine** (the owner, 2026-12-21: "for weapons with cylinder/tubular/single-shot ammo feeding
  (non-magazine), the magazine size enhancements on advanced/prototype/contraband versions should be replaced with reload
  speed instead"). Built with 0.28.1 (`fp-arms.js` `feed`, `fp-gear.js` `quick`):
  - such a weapon holds the same rounds, and the same reserve, in every tier;
  - its better tiers load faster instead, by the share of the tier that a magazine's size has: about 6% Advanced, 15%
    Prototype, 24% Contraband, a little more or less by the maker;
  - its makers' variants trade "reload speed" where others trade "magazine";
  - it applies to the magnum revolver (`feed: 'cylinder'`) and the lever-action shotgun (`'tube'`), and **will apply to
    the rotary grenade launcher (`'cylinder'`) and the neutron lancer (`'single'`) when they are built**: their rows take
    `feed` and `vary: [..., 'reload', ...]`, never `'mag'`;
  - the rocket tube is left as it was (its four rockets counted as a magazine), for the owner to say otherwise.
- *As built, for the owner to overrule:* bots carry them in king of the hill and team deathmatch only (the last of each side's
  eight the burst rifle; the marksman's sidearm the magnum, drawn for an enemy within 20 m and put away past 30 m).
  Dreadnought's and a colony's defence keep 0.26's bots: a different weapon in any one bot's hands turned their weighed
  battles of bots one-sided (7 to 1 in eight Dreadnought battles), so they wait to be weighed again with the new weapons.
- A pull of the burst rifle made while a burst is still firing, or in the 0.42 s after, is kept and fires as soon as it can; a
  pull that starts a reload isn't. Prices (Standard's list): the burst rifle 150, the magnum 70.

The owner, 2026-12-21: "Design a few new weapons for Flashpoint - a three-round burst rifle w/ 24 rounds per magazine, a
6-round rotary grenade-launcher, a magnum revolver with a 5-shot cylinder, a 6-shot lever-action shotgun that loads
individual rounds thru the breech, and for the heavy weaponry a single-shot neutron lancer that takes 4 seconds to reload
but kills almost anything in a single hit and penetrates thru multiple enemies and shields."

Every new weapon is a row of `fp-arms.js`' ARMS, in the same terms as today's: mount, family, how it is fired, what
flies, recoil, sight, a bot's use. All numbers are *start*, a Standard copy's. Tiers and makers move them as
`fp-gear.js` moves the rest, and the market sells them as the rest (the neutron lancer as the rocket tube is).

**For comparison, today's targets:**
- A light suit has 55 health and 40 shield; a medium 72 and 38; a heavy 125 and 40.
- A head shot does double.
- Today's weapons: the pulse carbine does 12 a round, 0.11 s apart; the pulse pistol 24; the coil marksman 90 charged;
  the rocket tube 185 in a 5 m blast.

1. **Burst rifle** (`burst`; a primary, medium mount; family `driver`, the same against shields and armour):
   - Three rounds a pull of the trigger (*start*: 0.07 s apart), then 0.42 s before the next burst. Holding the trigger
     doesn't fire again: each burst is its own pull.
   - Magazine 24: eight bursts, each counted on the HUD as a group of three. Reserve 144; reload 2.3 s.
   - 17 a round, so 51 a burst: two bursts end a light suit, three a medium, four a heavy. It deals a little less damage a
     second than the carbine (about 91 against 109), and is steadier for it.
   - Slugs (speed 400 m/s, falling and slowed as the rotary rifle's are); reach 230 m.
   - Recoil climbs within a burst and settles between them (*start*: kick 0.016 a round, settle 8). Its spread is
     tighter than the carbine's (hip 1.9, aimed 0.35).
   - A reflex sight; takes any optic.
   - Bots fire it in bursts, at 160 m or less.
2. **Rotary grenade launcher** (`launcher`; a primary, medium mount; family `missile`):
   - A six-round cylinder turned by a spring, as the rotary cannon's barrels are turned by a motor.
   - One grenade a pull (*start*: 0.6 s apart).
   - Reload: one round at a time through the loading gate, 0.55 s each, the cylinder turned a click each time (item 7
     below). Reserve 18.
   - The grenade flies in an arc: speed 38 m/s, the world's whole gravity, a little drag. It arms after 6 m:
     - armed, it bursts on striking anything;
     - before that, it bounces like a hand grenade and bursts 1.5 s after firing, so a shot into a wall at your feet
       isn't certain death.
   - Its blast: 3.5 m and 85 at the middle, less to the edge, and cover between stops it, as a hand grenade's does.
     Half the rocket tube's, so a heavy suit lives through one; two at a light suit's feet end it.
   - Reach about 120 m before it falls. A flip-up ladder sight marked at 25, 50 and 75 m: the only weapon whose sight
     shows where the arc lands. No other optic fits it.
   - Bots fire it at groups of two or more, and at anyone behind cover, from 15 to 90 m. Never closer than its blast.
3. **Magnum revolver** (`magnum`; a sidearm, small mount; family `driver`):
   - A five-shot cylinder, one shot a pull (*start*: 0.42 s apart).
   - 48 a shot: two body shots end a light suit, and so does one head shot (96 against its 40 and 55). Twice the
     pulse pistol's damage, at less than half its rate and five rounds against twelve.
   - Reload: all five at once with a speedloader (*start*: 2.2 s). Unlike the shotgun, a half-spent cylinder is
     emptied and filled whole: what was left goes back to the reserve, so no rounds are lost. Reserve 30.
   - A heavy kick (*start*: 0.06, settle 5): the muzzle flips up and comes back down. Slugs at 380 m/s; reach 140 m.
   - Iron sights (a notch and a gold bead); takes a reflex.
   - Bots: one shot at a time, at 70 m or less.
4. **Lever-action shotgun** (`lever`; a primary, medium mount; family `gatling`, a little better against armour):
   - Six shells in a tube. Each pull fires one shell, and the lever is worked before the next (*start*: 0.75 s, seen
     and heard: the lever swings down and up, the spent hull ejects).
   - A shell is 8 pellets of 11 each, in a 4.5° cone (2.5° aimed): 88 if all land.
     - Up close, a light suit's shield and most of its armour in one shell.
     - Each pellet's damage falls off from 12 m to a quarter at 32 m. The pellets are slugs (300 m/s, heavy drag), and
       reach no further than 40 m.
   - **Loading through the breech, one shell at a time:**
     - the action opens (0.3 s), then each shell goes in through the breech (0.5 s);
     - a pull of the trigger stops the loading after the shell in hand and fires;
     - the HUD shows the six shells, filled one by one.
   - Iron sights (a ghost ring); takes a reflex only.
   - Bots carry it in the halls (team deathmatch, raids), fire at 20 m or less, and close the distance.
5. **Neutron lancer** (`neutron`; heavy weaponry, large mount, heavy frames only; a family of its own, `neutron`):
   - **One shot, 4 s to load the next.** One round in the chamber, a reserve of five cells.
   - The shot is a straight beam of light (as pulses are: no fall), out to 260 m, seen as a white-violet line that hangs
     in the air for 0.4 s with a faint ionised trail.
   - **400 damage.**
     - It ends any soldier with one hit (a heavy suit's 125 and 40 many times over), and every Riftborn up to the
       swellback: a plateholder's 170, a lancer's 140, a sporecaster's 150.
     - The swellback (520), harrow (900), carapace (1,600), hivewalker and the Dreadnought's convoy take it as a heavy
       blow, not an end: "almost anything".
   - **Through shields:** none of it is held by a personal shield. All of it goes to the armour, and the shield is left
     as it was. It also goes through Riftborn shells and plates (`fp-bulwark.js`' `taken`) without being reduced.
   - **Through enemies:** the beam doesn't stop at the first body. It goes on through up to four, each keeping 85% of
     what reached the one before (400, 340, 289, 246): all four lethal to any soldier.
     - Allies in its line are hurt only as other friendly fire is (today: not at all).
   - **Not through walls:** the beam stops at the first wall, floor, rock or hull it meets, as every other shot does.
     That's a choice for the owner to overrule. Through walls too, it would reach players who can't see the shooter.
   - **Carrying it:** braced at the hip; it slows its carrier as the rotary cannon does (*start*: carry 0.85).
     - It fires as the trigger is pressed. The coils along its barrel glow and whine, rising through the 4 s reload,
       so everyone near hears it's ready.
     - Very heavy kick (0.14), seen in the suit's shoulders. It can't be fired while sprinting, or in the air on jump
       jets.
   - **Bots** carry it only on heavy frames, rarely (*start*: one bot in eight that carries a heavy weapon). They fire
     when two or more enemies are in line, or at a target with 300 or more health. Never at a lone light suit beyond
     60 m, so it isn't a sniper rifle.
   - Price as the rocket tube's or a little above (*start*: 240); sold only in a Standard tier and up.

**What's new to build for them** (each named in `fp-arms.js` and read where shots are fired, in `fp-battle.js`):
6. **Bursts:** a burst count and gap (`burst: {n, gap}`). One pull fires n rounds; the next pull waits for the burst
   and the rate.
7. **Loading a round at a time** (`load: {open, each}`):
   - the lever shotgun and the grenade launcher fill one round per `each` seconds after `open`;
   - firing stops the loading after the round in hand;
   - switching weapons or sprinting stops it, keeping what's in;
   - the revolver's speedloader is today's whole-magazine reload.
8. **Pellets** (`pellets: {n, cone, coneAds, near, far, min}`): one shell, n slugs, each its own hit and its own fall-off.
   The hit marker and the voice's "hit" counted once a shell.
9. **Grenades from a launcher** (`arm: {d, fuse}`): today's rocket flight with the world's whole gravity and bounces
   before arming. The blast is today's `blast()` (cover stops it), at the launcher's radius and damage.
10. **Piercing** (`pierce: {n, keep}`) and the `neutron` family (`FAM.neutron = {sh: 1, hp: 1, through: 1}`). `hurt`'s
    `through` (the needle's 30%) already sends that share past the shield without draining it, so at 1 the whole
    shot does. The beam is traced once through every body in its line, up to the first wall.
11. **The HUD:**
    - bursts in threes;
    - shells and grenades as a row of rounds that fills as each is loaded;
    - the revolver's cylinder as five chambers;
    - the lancer's charge as a bar filling over the 4 s, white when ready.
12. **Models** (`fp-models.js` GUNS, original shapes in the house style, nothing copied from any real or known
    weapon's design):
    - the burst rifle: a bullpup body with a short reflex;
    - the launcher: a fat six-chamber drum ahead of the grip, its ladder sight folded on top;
    - the revolver: a long-barrelled frame with an exposed cylinder that swings out to load;
    - the shotgun: a long tube under the barrel, a lever loop under the grip, a side loading gate;
    - the neutron lancer: a long slab of a barrel ringed with coils that light, carried on a sling across the heavy
      suit.

    Each weapon's own sounds (`fp-sound.js`, made in code as the rest are):
    - the burst's triple crack;
    - the launcher's hollow thump and the cylinder's click;
    - the revolver's boom and the cylinder's spin;
    - the shotgun's blast, the lever's two clacks and each shell's push;
    - the lancer's rising whine, the shot's deep crack and hiss.
13. **Words** in all nine languages (`fp-strings.js`): each weapon's name and line, and the HUD's.
14. **Tests:**
    - **node** (`tests/flashpoint_arms2_t.js`), each weapon's rules in `fp-battle.js`:
      - a burst is three rounds a pull;
      - one shell is loaded at a time and a shot interrupts it;
      - a pellet's fall-off;
      - a grenade bounces before it arms and bursts after;
      - the revolver's reload loses nothing;
      - the lancer skips shields, goes through four bodies keeping 85% each and stops at a wall, and a heavy suit dies
        to one hit while a swellback doesn't;
      - the bots use each as described.
    - **browser** (`tests/flashpoint_arms2_browser_t.js`): each weapon's model, HUD and sounds, in first and third
      person.
    - **Concept film** `flashpoint-new-arms`: each weapon fired, loaded and seen from both views.

**Choices for the owner to overrule:**
- which mount each goes on (the launcher and the shotgun as primaries, not heavy weapons);
- the families (the burst rifle and revolver even, the shotgun anti-armour, the lancer its own);
- the lancer stopping at walls;
- grenades not arming within 6 m;
- every *start* number.

### Part 3d. A sixth weapon: the owner's rifle
**Status:** built, by the scheduled task track A. Built (Flashpoint 0.32.0, Rifthelm 0.9.84): the Retro Carbine, items 1 to 13
and 15 to 18. Built (Flashpoint 0.34.0, Rifthelm 0.9.93): the armoury's cutaway view (item 14; `fp-armview.js`). Filmed
(2026-12-23): the concept film `flashpoint-new-arms`, the rifle fired on automatic and single, aimed, loaded both ways and
seen from both views, and its cutaway running in the armoury (Part 3c's status says where it is).
- *As built, for the owner to overrule:*
  - **its key is M**, not B: B has been the orbital strike's since 0.25.0, and every gamepad button is taken (the D-pad's left is the
    strike's too). On a gamepad the weapon button held 0.3 s changes the way it fires (a tap still changes weapon, now on its release),
    until the fire mode is given a button of its own in the settings; on touch, a Mode button while it is in hand;
  - the second push at 52 ms (the table's), not 45 ms; a quarter of the kick;
  - its makers vary its damage and spread only: its tiers' magazines and reloads are the table's exactly (no faster loading by tier);
  - a run on automatic is shots no further apart than 1.6 cycles; the riding sight's cost starts with its second shot;
  - a pull on an empty chamber clicks the hammer and starts the reload from empty (2.9 s, ending with the charging handle); with
    nothing left, only the click;
  - bots carry it in **team deathmatch only**, each side's first (a carbine before). King of the hill keeps its bots: with the rifle
    in any of its carbines' places its battles of bots came out under the 12 minutes on average its checks hold them to. Rifle bots
    look for a target out to 120 m (the others to 70 m), so that its single shots past 80 m happen; automatic every 0.19 to 0.29 s,
    single shots every 0.36 to 0.64 s;
  - the drawing's black top edge and the white under it to the shroud are read as one tall forward assembly enclosing the rod; the
    optics stand on a bridge over it, on the fixed shroud; the selector's two places are single and automatic (no safe);
  - (0.34.0, item 14) **the fitting shows every weapon turning,** not the Retro Carbine alone: there was no turning view to put the
    switch in, so the fitting's slot of a weapon now has one (a renderer of its own, as the starport's paint preview). Its **Cutaway**
    is a flat section drawn from the blueprint's own pixels, not a cut through the 3D model: the drawing brought to life, as asked.
    It runs 30 times slower than it fires (4 s a shot, 1.5 s rest), names each step of the cycle under it (Part 3d's eight, then
    Ready), and where motion is reduced stands still with a Next step button. Its timings: the forward assembly 4 cm back from 6 to
    30 ms and home at 112 ms (the table's); the rear assembly free for the first centimetre, pushed to 30 ms, on alone to 5 cm at
    52 ms, met again at 82 ms; the hammer cocked again by 30 ms; the case thrown up at 42 ms; the next round risen 56 to 80 ms;
  - (0.34.0) the selector and trigger are now built where they sit: they had been built about the frame's origin, so in a battle
    the trigger was drawn inside the grip, 10 cm behind its guard;
  - colours: the stock and handguard a dark olive polymer, the receiver and shroud grey, the moving cover blued black, the rod and
    front sight bare grey, the case brass.

The owner, 2026-12-21, with a blueprint: "This is a blueprint for a concept weapon I'd drawn for a fictional setting more
than a decade ago. I would like a thorough analysis of how it would operate as a semi/full automatic rifle, with that
function being applied to its firing animations as a sixth new weapon for Flashpoint. The weapon's standard magazine
capacity will be 28 rounds."

The owner, 2026-12-22, correcting this part's first reading (a one-piece carrier on a long-stroke piston, with the gray
bar over the magazine as its charging handle): "Re-assess the weapon's action. The rear bolt assembly has the firing
pin and is pushed back by the forward bolt assembly. Both of the pieces create a hybrid between a short and long-stroke
system (a mid-stroke, if you will). The ejector is on the forward bolt assembly and the weapon charges by pulling back
on the rugged rear sight assembly, which reciprocates with each shot as part of the front bolt assembly. The gray
reciprocating rod is connected to a spring housed within the rear bolt assembly's upper section, which dampens the felt
recoil caused by the action. It's stylistically similar to a cross between an STG-44 and an AK-107, but the internals
are much more intricate."

The owner, 2026-12-22, after that re-reading (confirming it, and that the gray bar is the ejector and the drawing shows
the rifle at rest): "Yes, optics can be mounted over the forward shroud. Rounds eject upwards between the shroud/trunion
and the rear-sight/charging-handle. Because of this, the gray rod and the bolt assembly are forked at the point of
clearance/ejection and the ejection port is on top instead of on the weapon's side. The prototype variants of this
weapon have 56-round drum magazines and contraband variants of this weapon have 84-round cassette magazines."

The blueprint is the owner's own drawing, kept as `docs/flashpoint-arms/rifle-blueprint.png`. The same drawing with its
parts numbered as this part reads them is `docs/flashpoint-arms/rifle-blueprint-labelled.png`. The numbers below are
that picture's. Its name is the **Retro Carbine** (the owner, 2026-12-22: "We'll call the new rifle the "Retro Carbine"";
key `retro`). "Mid-stroke" stays the word for its action.

**What the drawing shows** (a cutaway from the right side, muzzle to the right). Lines marked *(the owner)* are the
owner's own words above; the rest is this part's reading:
- **The forward bolt assembly (16, with 10 and 11)** *(the owner)*: the long black piece along the top of the receiver,
  from the rear sight to the wedge over the handguard. The rear sight (11) is part of it and moves with it at every
  shot; pulling the rear sight back charges the weapon. It carries the ejector.
  - *(the owner)* It is forked where the case leaves: two arms with an opening between them, ahead of the rear sight
    and behind the fixed shroud and trunnion. That opening is the ejection port, on top of the weapon.
  - Read here: the black block under it, over the round (10), is part of this assembly, and the gray bar in it is the
    ejector.
- **The rear bolt assembly (3)** *(the owner)*: the black mass over the grip. It holds the firing pin, and the forward
  assembly pushes it back. Its upper section houses a spring that the gray rod is connected to.
  - Read here: its stepped lower part is the bolt itself, with the extractor, and the hammer (4) strikes the firing pin
    at its back.
- **The reciprocating rod (12)** *(the owner)*: the gray rod from the gas block (14) back over the barrel into the rear
  assembly's upper section, where its spring softens what the shooter feels of the action.
  - Read here: the rod is the gas piston, its arrowhead the piston's head in the block, and it moves with the forward
    assembly.
  - *(the owner)* The rod is forked at the same place, an arm each side of the opening, so the case passes up between
    them. The side view shows the two arms as one line.
- **The return spring (1, 2):** the zigzag spring inside the top of the stock, pinned at its back end (1) and pressing
  forward on the rear assembly. A gray guide rod runs under it.
- **The firing parts (4, 5, 6):** a hammer on a pivot (4), cocked, above a curved trigger (5), with a small spring and
  a sear between them (6).
- **The magazine (7, 8):** curved forward and ribbed, held by a lever at its back (7): it hooks in at the front and
  rocks back to lock.
- **The rounds (9):** one on the line of the bore behind the barrel, the next under it.
- **The front sight (14):** a hooded post on the gas block.
- **The barrel and handguard (13, 15):** the barrel runs the length of the fore-end under a stepped top shroud, with
  open struts near the muzzle where the rod can be seen.

**The moment drawn** (changed from the first reading, which took the action to be fully back): the rifle is at rest and
ready to fire. The rod's head is forward in the gas block, the return spring is long, the two assemblies sit one behind
the other, the hammer is cocked under the firing pin, and the top round is in the chamber with the next in the magazine
under it.

**Why "mid-stroke":**
- In a long-stroke action the piston and the bolt's carrier are one piece and travel the whole way together. In a
  short-stroke one the piston gives the carrier a short knock and stops.
- Here the piston's rod and the forward assembly travel together for about half the action's travel, pushing the rear
  assembly ahead of them. Then they stop, and the rear assembly goes the rest of the way on its own.
- The push is never metal on metal at first: the rod's end bears on the spring inside the rear assembly, so the gas's
  blow is spread over a few milliseconds. The same spring catches the rear assembly when it comes forward again. Both
  blows that a one-piece carrier gives the shooter are softened.

**What the drawing leaves open, and what this part chooses** (each for the owner to overrule):
- **How the bolt locks.** No lugs are drawn. Chosen: the forward assembly locks the rear one. At rest a cam on its
  underside holds the bolt shut. Its first centimetre of travel, before it meets the rear assembly solidly, frees it.
  That free centimetre is the gap drawn between the two.
- **Where the forward assembly stops.** Chosen: against a shoulder in the receiver, at a little over half the rear
  assembly's travel. Pulled by hand, the rear sight pushes the rear assembly far enough to pick up a round.
- **How the case leaves.** Upwards, through the port on top *(the owner)*. Chosen for the rest: the rear assembly's
  extractor draws the case back under the forward assembly, which has stopped with its fork over the case. The ejector
  on it tips the case up between the fork's arms and the rod's, and it leaves straight up, a little forward.
- **What brings the forward assembly home.** Chosen: the rear assembly, coming forward under the return spring, gathers
  it through the spring in its upper section, and they close together.
- **The selector.** None is drawn. Chosen: a lever above the grip on the right, with safe, single and automatic.
- **The scale.** The stock's spring leaves the rear assembly about 5 cm of travel, and the rounds as drawn are about
  12 cm. Chosen: the drawing is a diagram with its rounds enlarged. The model's round is short enough to clear in that
  travel, in two columns, so 28 fit the magazine's drawn depth.
- **The last round.** No hold-open is drawn. Chosen: the bolt closes on an empty chamber, so an empty reload ends with
  a pull of the rear sight.
- **Optics.** Over the forward shroud, which does not move *(the owner)*. Chosen: the reflex or the 2× optic there, not
  the 4× scope, as this part first had it. Nothing is mounted on the moving cover.
- **The cassette** is a twin drum (the owner, 2026-12-22, with a picture of one: "The cassette-style magazine on the
  contraband version is supposed to be similar to cassette magazines for M4 rifles"): a straight tower into the well
  with a drum each side of it, and a bar across the front clamping the two to the tower. It hooks in and rocks back
  as the magazine does. (This part first guessed a broad flat box, and it was built so before the owner's word.)
- **The drum lies along the barrel,** as its rounds do: its round faces to the muzzle and to the shooter, a slab from
  the side (the owner, 2026-12-22: "Check the direction the drum magazine is facing … It needs to be fixed"; it was
  first built with its axis across the rifle).

**How it works, a shot at a time** (the cycle the animations follow):
1. **Fire.** The trigger lets the hammer go. It strikes the firing pin in the rear assembly.
2. **Gas.** As the bullet passes the port at the gas block, gas drives the rod's head back. The rod and the forward
   assembly start back together, and the rear sight with them.
3. **Cushion and unlock.** The rod's end squeezes the spring in the rear assembly's upper section, and the forward
   assembly's cam frees the bolt.
4. **Push.** The forward assembly meets the rear one and pushes it back. The rear assembly rides over the hammer and
   cocks it, drawing the spent case with it.
5. **Part.** The forward assembly stops at its shoulder. The rear assembly carries on alone against the return spring,
   and the spring in its upper section, now stretched, slows it.
6. **Eject.** The ejector on the forward assembly tips the case up through the fork, and it is thrown out of the top
   of the weapon, between the rear sight and the shroud.
7. **Return and feed.** The return spring drives the rear assembly forward. The next round has risen, and the bolt
   pushes it into the chamber.
8. **Gather and lock.** The rear assembly meets the forward one through the spring, and both close. The forward
   assembly's cam locks the bolt, and its last movement trips the automatic sear.
9. **Single shots or automatic:**
   - **Single:** the disconnector holds the hammer until the trigger is let go and pulled again.
   - **Automatic:** the automatic sear lets the hammer go as soon as the bolt has locked, for as long as the trigger is
     held.

**In the game** (a primary, medium mount; family `gatling`, as rifles are: ×0.75 on shields, ×1.2 on armour; all *start*):
1. **Two ways to fire,** changed with a key (*start*: B; the D-pad's left on a gamepad; a touch button), with the HUD
   showing which. A new mechanic: `modes: ['auto', 'semi']`.
   - **Automatic:** 0.135 s a shot (about 445 a minute). Slow for an automatic, as two assemblies in turn make it.
   - **Single:** a shot a pull, no quicker than the cycle allows; tighter (aimed 0.3 against 0.5), with less kick.
2. **28 rounds;** reserve 140. 19 a round, so about 141 a second on automatic against the pulse carbine's 109. Against
   shields it does 14.
   - Three shots end a light suit once its shield is down (23 each to its 55); a magazine holds 532 damage against
     the carbine's 384.
3. **Slugs:** 520 m/s, falling and slowed as the rotary rifle's; reach 260 m.
4. **A soft, rolling recoil,** from the mechanism: a kick little above the carbine's (*start*: 0.014; the carbine's is
   0.012), rising over 20 ms instead of all at once, and a faint second push 45 ms later as the rear assembly stops.
   On automatic it is the steadiest of the rifles to hold on a target.
5. **What it pays for that: its sight moves.** The rear sight rides back about 4 cm towards the eye and forward again
   at every shot. Aimed down its own sights, the peep blurs and steadies once a shot; on automatic it never quite
   settles (*start*: aimed spread grows by a fifth while firing automatic through the irons). An optic on the fixed
   shroud does not move, and has no such cost.
   - **The cases cross the view.** They leave the top between the eye and an optic on the shroud, so each one flicks
     up through the sight picture for a frame or two (*start*: seen, never hiding the target; thrown a little forward
     and to the right so none lands on the shooter).
6. **Reloading** (*start*):
   - with a round still chambered, 2.4 s: the catch pressed, the magazine rocked forward and out, the new one hooked in
     at the front and rocked back until it clicks;
   - from empty, 2.9 s: the same, then the hand takes the rear sight, pulls it back and lets it fly forward.
7. **Bots** carry it as they carry the carbine. They fire single shots beyond 80 m and automatic inside it.
8. Price 150; makers as the other primaries. **Its tiers' magazines are its own** (the owner, 2026-12-22; all else of
   a tier as the other primaries'):

   | Tier | Holds | Fed from | Reload, round chambered / from empty (*start*) |
   | --- | --- | --- | --- |
   | Standard | 28 | the curved magazine | 2.4 s / 2.9 s |
   | Advanced | 30 (*start*: the usual share) | the curved magazine | 2.4 s / 2.9 s |
   | Prototype | 56 | a drum | 3.1 s / 3.6 s |
   | Contraband | 84 | a cassette | 3.6 s / 4.1 s |

   - Reserve (*start*): five magazines' worth for Standard and Advanced (140, 150); three drums (168); two
     cassettes (168).
   - What the bigger ones cost (*start*): the drum raises to the eye 10% slower, the cassette 20%, and a mercenary
     carrying the cassette moves 4% slower with the rifle in hand.
   - A bot with a drum or cassette fires automatic out to 110 m instead of 80 m.

**The animations, from the mechanism** (first person, third person and the armoury's turning view):
9. **Every shot,** over the 135 ms cycle:

   | Time | What moves |
   | --- | --- |
   | 0 ms | The muzzle flash, and a small puff of gas from the block under the front sight. |
   | 6 to 30 ms | The top cover and rear sight slide back about 4 cm; the rod slides back behind the handguard's struts. |
   | 30 ms | The cover stops. |
   | about 42 ms | The spent case flies up out of the top, between the rear sight and the shroud, turning, with a wisp of smoke. |
   | 52 ms | The rear assembly stops in the stock: the faint second push. |
   | 82 to 112 ms | The cover and rear sight run forward again and close. |

10. **Single shots:** the trigger finger lets go and takes up again between shots, with the disconnector's small click.
11. **The selector:** the right thumb moves the lever, with a click, and the HUD's mark changes.
12. **The last round:** the cover closes on nothing, and the next pull gives the hammer's dry click.
13. **The reloads** of item 6, the magazine's rock-in seen and heard, and the rear sight pulled back and let go as one
    movement. The drum and the cassette hook in and rock back the same way, slower and with a heavier knock; the
    cassette needs the left hand flat under it.
14. **The inside, in the armoury:** the fitting screen's turning view gets a "cutaway" switch for this weapon. It
    shows the blueprint's own section with the cycle running slowly: the hammer, the two assemblies meeting and
    parting, the rod and its spring, the return spring in the stock, the rounds rising. It is the owner's drawing
    brought to life.
15. **Sounds:** a deeper crack than the carbine's, then two softer knocks a moment apart (the cover stopping, the rear
    assembly stopping) and a third as they close; on automatic a rolling, sewing-machine rattle. The case's ring on
    the ground; the magazine's rock and click; the rear sight's pull and release.
16. **The model** follows the blueprint: the looped stock and grip in one piece, the moving top cover with its rugged
    rear sight, the port on top between that sight and the shroud (the forked arms seen through it, and the round
    below when the action is back), the stepped shroud ahead of it with its optic, the open struts by the muzzle, the
    hooded front post, and the ribbed magazine curving forward. A Prototype's drum and a Contraband's cassette are
    modelled in the magazine's place.
17. **Its name in the game** is "Retro Carbine" wherever weapons are named (the shop, the fitting screen, the HUD, the
    kill feed). In the other eight languages "Retro" is kept and "carbine" takes the word the pulse carbine's name uses.
18. **Words** in all nine languages; **tests** as Part 3c's (`flashpoint_arms2_t.js`: the two ways of firing, the two
    reloads, the recoil's numbers, the moving sight's cost and an optic's freedom from it, each tier's rounds (28, 30, 56,
    84) and reloads, the bots' choice; the
    browser test: the cover and rear sight, the case leaving upwards and the selector seen to move, the drum and
    cassette seen on their tiers, the cutaway view).

### Part 4. Battles
**Status:** item 1, king of the hill at Frostgate Crag, against bots (Stage A, item 4: Flashpoint 0.1.0): the ring
(10 s from unheld for one soldier, faster with more, contested stops it), the cannon (a pulse every 20 s while held,
5.5 s to climb, 1/30 of the carrier's hull), the radio's reports, 25 minutes at most, decided on the hulls; battles of
bots run 12 to 22 minutes (about 16 on average) with several turnovers. The carrier's death as a cascade of
explosions waits for Part 5's orbit.
1. **The first battle, king of the hill** (the owner):
   - The map: one world's ground around a particle cannon in the middle, the two sides' drop zones at opposite edges.
   - Taking the cannon: stand within its control ring with no enemy inside it. The ring turns to your side over a few
     seconds (*start*: 10 s), faster with more of your side in it. A contested ring stops turning.
   - The cannon fires while held, on a charge cycle (*start*: a shot every 20 s). Each shot takes a small share of
     the enemy capital ship's hull (*start*: 1/30, so 30 hits), so a match lasts 12 to 20 minutes on average with the
     cannon changing hands several times (the owner, 2026-12-09). Ten minutes of unbroken holding is the shortest
     possible match. The share is tuned against bot-only matches at each difficulty until the average lands in that
     range.
   - Each shot is a pulse that climbs from the cannon to the ship in orbit, taking 5.5 s (at least 5 to 6 s; the
     owner) and visible all the way: a launch flash and shock ring at the cannon, a bright orb with a fading ion trail,
     and a faint flare on the ship when it lands. The hit, its hull loss and its radio report come when the pulse
     lands, not when it is fired; a pulse in flight still lands if the cannon changes hands.
   - The capital ship: each side's own, in orbit beyond the atmosphere, small, faint and barely visible against the
     sky (the owner), of its great power's class and livery (Rifthelm's capital hulls, such as the Bastion).
   - The war overhead (the owner, 2026-12-10; cosmetic, no effect on the battle): weapons fire streaks across the sky
     between the two capital ships, each side's bolts in its colour, with heavy broadsides from the carriers, and small
     explosions in the gap between them, the dogfight of smaller ships too far off to see except by its fire. Both
     carriers hang low in the same quarter of the sky, so the fight between them is in view from the ground. It thins
     out after a carrier is destroyed. Drawn as particles only, cheap enough for low-power mode (which halves it).
   - Its destruction (the owner): a cascade of small explosions around the hull for 2 to 3 s, then one slightly larger
     explosion with an expanding ring, and the ship is gone from the sky. Heard on the ground as distant rumbles.
   - Radio reports to both sides: the cannon taken or lost, every shot that lands, and the ship's hull at 75%, 50%, 25%
     and 10%, then destroyed. Each side hears its own version, in all five languages and in the captions.
   - Won when the enemy's capital ship is destroyed. Neither destroyed by a time limit (*start*: 25 minutes, past the
     12–20 minute average): the side whose ship has more hull left wins.
2. Later kinds of battle:
   - **Defence:** hold a colony against a raid, as `raids.js` decides when raids come.
   - **Assault:** take a forward base's points on a front.
   - **Salvage:** in a Precursor ruin, against what guards it.
3. Bots on both sides, with Rookie, Pilot and Admiral setting how well they fight, as for ships.
4. Respawns as clones, by pod or at a phase relay, after a delay (*start*: 10 s), with revives in between (Part 1b);
   no Hardcore: a mercenary's consciousness always transfers to a new clone (Part 1b, item 10).

### Part 4b. Bulwark: Core Security against the Riftborn (co-op)
**Status:** built (Stage B, item 9's fifth and sixth parts: Flashpoint 0.14.0 and 0.15.0, `fp-bulwark.js`, `fp-rift.js`; the gates
and walls, "The next items" entry 7: Flashpoint 0.35.0, Rifthelm 0.9.95), but for item 6's squads of more than one (Part 6 brings
them). **Corewatch Beacon**, 64 by 110 m: the beacon at the
north end with Core Security's three relays and the quartermaster's console behind it; a wall 4 m high and walked on, two gates
10 m wide and a sally port; a courtyard with a low inner line, a bunker whose roof is walked on and a gantry tower; outside, three
roads between outcrops of rock (a ruined outpost on one) down to the basin where the tear in the Rift opens; cliffs round it.
Waves come out of the tear a few at a time (at most 9 + 3 a squad member about at once) along the roads, the giants by the gates';
for a squad of one each count is 70% of the table's, and 55% more for each more of the squad (the Hivewalker's strength 40% and
60% for each). The seed: taken up in 1.5 s beside it, carried at no more than 1.6 m/s, planted in 5 s within 4.5 m of the beacon;
when its carrier falls the nearest takes it up (never a giant); left 25 s it goes home and a new Seedbearer brings it. A lost wave
takes back the residue gathered in it and comes again; three lost, or the Hivewalker at the beacon, and the mission is lost. The
kinds built: Skitters (some red-veined runners), Shardlings, Plateholders (their shell stops shots from in front, not blasts or a
bash, which knock it loose: they walk back for it), Swellbacks (bursting, 6 m, Riftborn too), the Carapace (pulse fire mostly
glances off its plates until gatling fire, a slug or a blast cracks them, three times as fast as pulses wear them), the Seedbearer
and the Hivewalker (1 m/s along a gate's road, nothing slows it; two Skitters from its belly every 12 s, more for a bigger squad).
Residue drifts to the nearest of the squad within 8 m, and each member gets all of it (and a bonus for each wave held); the
quartermaster (Use at its console between waves; the battle waits) raises any module worn a tier, Standard to Advanced 110 to 300
by its slot, Advanced to Prototype twice that, made by Core Security for the mission only (the stock untouched; a clone lost still
uses it). Breaks: 45 s before the first wave, 30 between, Ready sooner. Pay: the base (900 SU) and a sixth of it for each wave
held, the base again for holding all six, and the points; standing with Core Security +25 for a mission held, else 2 a wave held
less 5. The contract: on the board every day, at a world of one of the 16 systems nearest the Maw (airless first), in the home
power's currency. The squad's bots (the tests' and the balance's only: none fill a lobby) stand in for people, hitting 1.6 times as
often and 2.5 times as hard as a war's bots, throwing grenades over shells and shooting the seed's carrier and the Hivewalker
first. With them, eight missions each: a squad of four held the beacon in all eight, two in five, one alone in three.
(0.15.0) The rest of the kinds: the **Lancer** (2.6 m; stops within 60 m of a target in sight and charges its lance two seconds,
its tip glowing and the HUD warning whoever it's aimed at, losing the charge if the target leaves its sight; then one shot of 40,
sure at all but its longest reach of 75 m; every 4.5 s), the **Sporecaster** (1.8 m, a sac on its back; stops within 38 m of
the nearest of the squad or a sentry and lobs a glob in a three-second arc over whatever is between, at where its target will
be: a splash of 2.4 m and 16, every 4.5 s), the **Pilferer** (1.7 m, green-veined; weaves as it comes and leaps aside when one
of the squad aims at it; makes for a downed mercenary, taking the weapon in their hands (never their last), or a sentry none of
the squad is within 6 m of; then for the tear: killed on the way it drops what it took, and its owner walks over it to have it
back; at the tear it's gone for the mission, a sentry bought again) and the **Harrow** (4.5 m, red-veined, only on a surge;
drifts towards the nearest of the squad, braces two seconds and screams: in a cone of 26° each way and 40 m, the squad is
stunned three seconds (nothing done, the screen washed white) and its sentries four). The waves have them from the second on.
**Conditions,** from the world's weather (the world now the system's nearest 1 g, air or none): fog or haze makes a **haze**
(past 22 m only what is lit or firing is seen, by either side; the HUD rings where the Riftborn are heard), a storm, blizzard or
dust a **storm** (nobody runs, the Riftborn kept to 4.4 m/s; the squad's spread half as wide again, the Riftborn's aim worse),
and in waves 2 to 5, one in eight, a **Rift surge** (a keening from the tear; every one of them 30% quicker, their veins red, and
a Harrow). **Sentry turrets**, the support frames' only: 250 residue at the quartermaster, made better for 300 and 400 (250, 350
and 480 strong; a gatling's rounds of 5, 7 and 9, eight a second, within 32 m and sight); Use sets one down a step ahead (one
each) and, beside it, picks it up; wrecked, one can be set down again 15 s later; Swellbacks make for any within 40 m, the
Riftborn's fire and globs reach them, a burst hurts them three times over. **Materials**: a Rift material from a Carapace, two
from a Harrow, three and a Precursor find from the Hivewalker, the mercenary's to keep (m.mats; what they buy comes later).
The squad's bots (one of them, A0, in a support frame, with a sentry), eight missions each: a squad of four held the beacon in
all eight, two in six, one alone in three; in haze two held it in four of six, in a storm in three of six.
The owner, 2026-12-09: "A co-op gamemode called "Bulwark" will be added, which plays from the perspective of the
core-security forces fighting against the Riftborn in ground combat. The Riftborn are arthropod-like in appearance and
share similarities with the artstyle of their ships and structures. The gameplay will be closer to that of Team Fortress
2's "Mann Vs Machine" content."
1. **The defenders:** Core Security, a joint force that keeps the Core's ground, in colours of its own (slate, white and
   amber; its emblem a wall), not a power's. The same frames and fitting as the war battles.
2. **The field:** the Riftborn come out of a tear in the Rift and make for the anchor, the Core's installation on that
   ground (a relay, a reactor or a beacon), by two or more roads, through gates.
3. **Waves** (*start*: 6 a mission, the last a boss wave). A wave is lost if a Seedbearer plants its Rift seed at the
   anchor; when one falls, the nearest Riftborn takes the seed up (Mann vs. Machine's bomb). The mission is lost if
   the Hivewalker reaches the anchor, or after three lost waves (*start*).
4. **The Riftborn on foot,** grown like their ships (`meshes.js` riftShape, `render.js`'s veins): dark skin, nothing
   quite even, horns trailing back, knuckles down the spine, no eyes, veins of light pulsing head to tail; arthropods,
   with jointed legs and plated segments. Their kinds follow Holiday Holdout's elves (the owner, 2026-12-09), with
   Mann vs. Machine's bomb carrier and tank added:

   | Riftborn | Holiday Holdout | What it does |
   |---|---|---|
   | **Skitter** (0.7 m) | crawlers, sprinters | Low, fast swarms; some skip from road to road; red-veined ones dash the whole way. |
   | **Shardling** (1.9 m) | shamblers | The line troops: bolts of light from open palms; some weave from cover to cover; from the middle waves they take up fallen shells. |
   | **Plateholder** (2.1 m) | shielders | A grown shell that stops shots, not blasts or blows; a melee bash or a rocket knocks it loose; it walks back for its own. |
   | **Lancer** (2.6 m) | (none) | Snipers: a spine-lance that glows for two seconds as it charges. |
   | **Sporecaster** (1.8 m) | spitters | Stops out of reach and lobs globs in a high arc over walls and gates, onto defenders and sentries. |
   | **Swellback** (2.4 m) | bloaters | Slow and tough; bursts when it falls, hurting walls, gates, mercenaries and other Riftborn. With a sentry up, it makes for the sentry (MvM's sentry buster). |
   | **Pilferer** (1.7 m) | muggers (looters) | Weaves between roads and leaps aside when aimed at; steals a sentry, a supply drop or a fallen mercenary's weapon and runs for the tear. Killed before it gets there, what it took is dropped. |
   | **Carapace** (3.6 m) | brutes; the foreman's set nights | The giant: pulse fire glances off until a gatling or rocket cracks a plate. One leads the second and fourth waves. |
   | **Seedbearer** (1.6 m) | (MvM's bomb carrier) | Carries the Rift seed to the anchor; if it falls, the nearest Riftborn takes the seed up. |
   | **Harrow** (4.5 m) | the wendigo | Only on a Rift surge. A keening from the tear warns of it. It drifts towards the nearest mercenary, braces, and screams a wave down its path that stuns the squad and its sentries. |
   | **Hivewalker** (22 m) | (MvM's tank) | The last wave: walks one road to the anchor and can't be slowed, only killed; Skitters drop from its belly. |

   - **Tells:** an elf's eye colour says its kind; the Riftborn have no eyes, so their veins do. Teal and violet for
     the ordinary ones; red for runners and the Harrow; amber for Swellbacks; green for Pilferers; cyan-white for
     Plateholders; violet for Sporecasters and the seed.
   - **Conditions,** as Holiday Holdout's weather, from the world's own: **haze** (only what lamps light is seen; sounds
     show as ripples on the HUD), **storm** (nothing runs; aim suffers), and the rare **Rift surge** (every one of
     them running, veins red, and a Harrow).
5. **Upgrades between waves:** the Riftborn leave Rift residue; at the quartermaster the squad spends it on a module's
   tier for this mission only (Standard to Advanced to Prototype), and on sentry turrets for the support frame. The loop is Rifthelm's
   outfitting, compressed into one mission, as Mann vs. Machine's upgrade station is.
6. **Squads:** 1 to 6 people (*start*), bots filling nothing (the waves scale with the squad instead), on the same relay
   and lobbies as Part 6.
7. **Rewards:** money and standing with Core Security for the mercenary; Precursor and Rift materials from the boss
   waves.

### Part 4c. Team deathmatch
**Status:** the mode and all four of its places built (Stage B, item 9's first part: Flashpoint 0.10.0, `fp-tdm.js`,
`fp-halls.js`, `fp-hallview.js`, PR #193): items 1, 3 (the suit changed at a respawn in every kind of battle) and 5 to 8; of item 2,
Drift Shafts, 64 by 84 m on three levels (a crusher hall with a walkway, a sorting shed and a bunkhouse at each end with conveyor
gantries to it, ice tunnels under the yards, shafts in the hall's floor), the same turned half round for the two sides; of item 4,
heavy frames slower in doorways, narrow passages and on stairs (*start*: ×0.75). Battles of bots last 5 to 7 minutes, and side A wins 108 of 200 (54%).
Item 2's second place built (Stage B, item 9's second part: Flashpoint 0.11.0): the **Night Market**, 60 by 80 m on three levels, a city's
covered market hall at night (stalls on its floor, a gallery along each long wall, a cellar under it with a hatch in the floor each side
and a ramp down from each plaza), alleys and a row of shops whose roofs are walked on (a footbridge from the gallery, stairs from the
street), plazas of stalls under awnings and string lights, a row of two-storey houses across each end with an archway, screening the
relays; paved, no snow, the city's façades round it with lit windows, street lamps and signs. Battles of bots there last about 5½ minutes,
and side A wins 109 of 200 (54.5%). Choices: each war's skirmish is at one of the places by the day (with two wars, both); the Night
Market on the war's living world with air (else one with air nearest 15 °C, else the coldest), fought at its local night unless the
world is locked; half Drift Shafts' dirt (indoors and paved).
Choices: a skirmish is offered on the contract board at the coldest world of one of the war's systems, another each day; the
camp's floodlights mean night doesn't shorten sight there (nor do the market's lamps); a win on the clock pays half the bonus (as king of the hill's) and a draw
moves no standing; bots see only ahead of them there, or within 6 m.
Item 2's third place built (Stage B, item 9's third part: Flashpoint 0.12.0): **the Galleries**, 60 by 84 m on three levels, a Precursor
ruin's halls lit by their own circuits (strips of teal light along the walls and round the core, violet in the undercroft, every doorway's
frame lit): the Great Gallery (25 m square, 9 m high, its core in the middle, a ledge 3.5 m up fallen in on one side of each half, its roof
fallen in over each half), an undercroft under it reached down a ramp from each court and, one way only, through a floor fallen in on each
side; the Hall of Circuits across each end, two floors, its upper floor joined to the ledge by a bridge over the court and fallen through
in one place; a reliquary along each side, its roof walked on, a bridge to it from the ledge; lanes of broken columns; three relays a side
screened by fallen blocks; cliffs round it. No sightline from end to end longer than 34 m. Battles of bots there last about 5⅓ minutes,
and side A wins 103 of 200 (51.5%). Choices: the three places go round by the day (with two wars, two of the three); the Galleries on a
world of the war's systems with ruins (Rifthelm's ruins are the older peoples'; the plan calls this one the Precursors'), else an airless
one nearest -50 °C (a ruin Rifthelm's charts don't show), by day or night as the contract falls, the circuits lighting it either way;
dust underfoot, 0.7 of outdoor dirt; at a world's low gravity a runner can clear a fallen gap (down to 0.4 g, a 3 m one).
Item 2's fourth place built (Stage B, item 9's fourth part: Flashpoint 0.13.0): **Habitat Ring**, 60 by 84 m on three levels, a colony's
pressurised decks: the hydroponics bay in the middle (22 by 26 m, 7 m high, planters under pink grow lights, a catwalk 3.5 m up along each
end, reached by stairs), its far wall with doors and windows; the corridor round it and, over the corridor, a control room looking down
into the bay; a maintenance tunnel under the bay (green lights) reached by a stair from each corridor and, one way only, by a 3 by 4 m
hatch in the bay's floor; the crew quarters and a docking hall at each end with a mezzanine, three relays a side under it; and on each
side a breached section, two bulkheads with their doors out of line, a gash in the hull opening onto the regolith outside: no air there
(`vacuum` in `fp-halls.js`), so a whole seal holds and a broken one runs on the reserve, shown on the HUD; bots with a broken seal keep
out of the breach and, short of air there, make for the nearest air. No sightline from end to end longer than 24 m. Battles of bots there
last about 5⅓ minutes, and side A wins 98 of 200 (49%). Choices: the four places go round by the day (with two wars, two of the four);
Habitat Ring on the airless world of the war's systems nearest 1 g, its decks breathable whatever the world (only the breach is not);
deck plates underfoot, 0.3 of outdoor dirt.
(Stage D, Part D10) **Long optics sway at close range** (`fp-battle.js` `SWAY`, item 4): the plan gave no numbers, so these are *start*
ones: up to 1.2° through the 4× scope and 0.45° through the 2× optic at 8 m and nearer to what the sight is on (a wall or an enemy),
less with distance, none from 40 m on.
The owner, 2026-12-10: "one focused on a simple team deathmatch mode usually taking place in more confined spaces."
1. **The rules:** two sides, 8 against 8 in a lobby of 16 (bots fill empty places). A kill scores a point for the
   killer's side; the first to the score limit wins (*start*: 75), or whoever leads when time runs out (*start*: 10
   minutes; a tie plays one more minute, then stands). Nothing to hold, no capital ship and no cannon.
2. **Confined places:** fields of 60 to 120 m across, built on more than one level, with doors, stairs, windows and
   corridors as the lanes, and short sightlines. The first four:
   - **Drift Shafts:** a mining camp's sheds, conveyor gantries and ice tunnels on a frozen world.
   - **Night Market:** a covered market hall and the alleys and rooftops round it, in a city at night.
   - **The Galleries:** a Precursor ruin's halls, lit by their own circuits, with collapsed floors to drop through.
   - **Habitat Ring:** a colony's pressurised corridors and its hydroponics bay; a breached section loses its air and
     needs a sealed suit.
   Each has a mirror or a fair balance of routes for the two sides, checked by bot-only matches (each side wins 45 to
   55% of them).
3. **Respawns** (*start*: 5 s), as clones at one of several phase relays at each end (Part 1b), chosen away from
   enemies and from where the last death happened; if one side pushes deep into the other's end, the spawns move to
   the other side's safer points rather than giving spawn kills. Phase-shift (*start*: 2 s) after a respawn, ended by
   firing; downed mercenaries can be revived, as everywhere. The suit may be changed at each respawn, from the saved
   fittings.
4. **Fitting for close quarters:** pistols, carbines, the needle gun and grenades come into their own; heavy frames are
   slower through doors and on stairs, and the long optics sway more at close range. Nothing in the rules changes per
   weapon: the place does it.
5. **What carries over:** line of sight, cover and solid ground (Part 1, item 6) hold indoors as outside; footsteps
   and gunfire carry through walls, muffled; the motion scanner sees through walls but not floors.
6. **The radio** stays light: the lead changing, ten kills to go, the last minute. A kill feed and a scoreboard of
   kills, deaths and assists.
7. **Bots** find their way by a navigation mesh made for each map (floors, stairs, doors and drops), which the open
   fields don't need; they use corners and doors as cover and check them as they go.
8. **Rewards:** money and standing for the mercenary, less than a battle (*start*: half), and no war effort: a
   skirmish, not a front.

### Part 4d. Dreadnought: the convoy
The owner, 2026-12-10: "another focusing on defending or attacking a slowly moving vehicle convoy similar to the Star
Wars Battlegrounds "Walker Assault" mode. Call the latter mode "Dreadnought"." Its rules follow Walker Assault (Star
Wars Battlefront, 2015); nothing of Star Wars (names, vehicles, art or sound) is used.
**Status:** the first part built (Stage B, item 9's seventh part: Flashpoint 0.16.0, `fp-road.js`, `fp-dread.js`,
`fp-convoy.js`): items 1 to 9 on the first field, **Hollow Reach**, a frozen valley (1,165 m of road from the drop zone to the
cannon; the outskirts 62 m wide, the pass 28, the cannon's ground 58), with rocks, ice, walls, bunkers and the two uplink masts of
each phase walled about. One Dreadnought contract a day on the board, from the first of the home power's wars, in the system
nearest to changing hands: the mercenary escorts it when their side is behind there, else defends (900 SU base). Figures as tuned:
the hull 10,500 (heavy weapons in full, a rocket's blast at half, the gatling at 15%, anything else nothing; a charge 650, one a
defender each window, 3 s fuse); the strike charged in 140 s by one uplink, 70 by both, landing 6 s after it's called; the turrets
42 m, 7 a hit; carriers 1,400 (light fire a quarter); the siege gun every 10 s. Bots: the defenders at the hull from the strike's
call (one with the coil gun from 32 m, the rest planting charges), else at the uplinks; five attackers in eight at the uplinks, the
rest with the convoy. Of 16 bot battles the defenders win 8, in 8 to 16 minutes, each with three or four windows.
The second part (Flashpoint 0.17.0): item 10's second field, **Harbourgate**, a city's: the boulevard (44 m between its
buildings' fronts, planters, kiosks, cars), the old town's street (32 m, kiosks, cars, barriers) and the docks (84 m of quay,
containers stacked one or two high, gantry cranes, warehouses), buildings of 8 to 26 m lining it all, each phase's uplinks in a
square opening off the street. The board's Dreadnought goes between the two fields by the day, Harbourgate on the system's world
with life (else air) nearest 15 °C. Of 16 bot battles there the defenders win 9, in 10 to 16 minutes, with three to six windows.
Also: the open fields' turned walls are drawn where they block (they were drawn turned the other way).
Item 11's war effort came with Flashpoint 0.18.0 (Part 2d's tours). Not yet: a Rifthelm pilot firing the strike (Part 5).
1. **The convoy:** the attackers' Dreadnought, a siege crawler of their power's (*start*: 34 m long, 15 m tall, on six
   tracks, with a siege gun along its spine), and two escort carriers (10 m) beside it. It drives a fixed road across a
   long map (*start*: 1.2 km) at walking pace (*start*: 1.2 m/s, about 17 minutes end to end), and nothing stops it:
   it can only be destroyed.
2. **The target:** the defenders' particle cannon at the end of the road, the same as king of the hill's. If the
   Dreadnought reaches it, it stops and fires its siege gun; three shots and the cannon is wrecked and the attackers
   win.
3. **Three phases along the road:** the outskirts, a pass, and the cannon's own ground. In each phase the defenders
   have two uplink beacons near the road. A beacon is taken as the cannon's ring is (Part 4, item 1) and charges an
   orbital strike while held; with both held it charges twice as fast.
4. **The strike and the window:** when the charge is full, the defenders' ship in orbit (or a Rifthelm pilot in the
   lobby, Part 5) fires on the convoy and knocks down the Dreadnought's shield for a window (*start*: 25 s; 30 s since Flashpoint 0.20.1). Only in
   that window can its hull be hurt, by heavy weapons (the rocket tube, the coil gun, charges planted on its tracks)
   and by bots' heavy weapons. Its hull is tuned so that it takes three good windows to destroy, and the defenders win
   about half of bot-only matches.
5. **The attackers:** keep the defenders off the beacons (a beacon held by the attackers is shut and charges nothing),
   and escort. Their reinforcements are unlimited. The escort carriers are their moving spawn points; a carrier can be
   destroyed (without a window) and comes back after a delay (*start*: 60 s), and meanwhile its side spawns at the
   drop zone behind the convoy.
6. **The defenders:** limited reinforcements (*start*: 150 respawns between them, shown on the HUD), spawning ahead of
   the convoy, their spawns moving back as it passes each phase. They win by destroying the Dreadnought; they lose when
   it reaches and wrecks the cannon, or when their reinforcements run out.
7. **The Dreadnought fights back:** turrets on its flanks fire at defenders near the road (run by the game, not a
   player), so the road itself is dangerous and the beacons are fought for off it.
8. **Its end:** destroyed, it stops, burns and goes down in a cascade of explosions along its hull and a last, larger
   one, as a capital ship does (Part 4, item 1), and its wreck stays on the road. At the cannon: the siege gun's three
   shots and the cannon falling.
9. **The radio:** phases reached, beacons taken and lost, the strike called and landing, the shield down and back up,
   and the Dreadnought's hull at 75%, 50% and 25%, each side hearing its own version.
10. **The field:** long and narrow, a road through varied ground with cover on both sides of it; the first maps on the
    battlefields' worlds (a tundra valley, a city's boulevards to its docks).
11. **Rewards** as a battle's, with war effort for the side that wins.

### Part 5. Space and ground: one battle
**Status:** items 1 to 4 built in the galaxy record (track R's first PR, Rifthelm 0.9.21, `assaults.js`): the
offensives' assaults (3 days each, on a world Flashpoint can be fought on), ground battles' war events, the hull carried
over and worn on the days nobody fights, the ends (+30 sunk, +10 on hull) and the wrecks. Flashpoint's contracts and pay
slip are joined to them in Flashpoint 0.18.0 (Part 2d's tours: the board, the hulls a battle starts and ends with, the war effort). Item 5 built in the record
(track R's second PR, #186, Rifthelm 0.9.25): each assault's orbit control, its level, its drift and the computer's pilots' war
missions, tilting the simulated days; `RiftAssaults.push` is there for what a pilot's fight in orbit (item 8) and a
Flashpoint battle (item 9) do to it. Item 8's encounter, with items 3, 6 and 7 as Rifthelm shows them, built (track R's third
PR, #190, Rifthelm 0.9.28, `orbit.js`): the two capital ships, escorts and fighters over the world, the ground battle run beside the
pilot with its pace set by the orbit, the pulses climbing, stripped shields, the ship going down and its wreck to salvage.
The rest of item 8 built (track R's fourth PR, Rifthelm 0.9.32): the orbital-cover mission (`assaults.js` `COVER`,
`coverOffers`; `encounters.js`), the map's marks, and the news of the ends on arriving and in the war office. Item 6's numbers are in
`assaults.js` (`effects`, `hitShare`) for Flashpoint to use. Item 9's first half built (Flashpoint 0.24.0, Rifthelm 0.9.68,
`flashpoint/fp-orbit.js`; "The next items" entry 2): a king-of-the-hill or Dreadnought battle in an assault simulates its orbit from the
record (the control on its day, side A's way; item 5's drift towards that day's level, a battle's second the world's; each landed pulse
+0.02 for the side that fired), and gives what its pulses moved back to the record at its end (`push`, as the mercenary). The sky shows
both capital ships at their places (king of the hill's carriers'; on a Dreadnought road over each end, the defenders' over the cannon),
1 to 4 escorts and 2 to 10 fighters a side by its share of the orbit, tracer fire in bursts (more from the side holding it) flashing on
the shields, the fighters in chasing pairs with their trails, the shields' shimmer; behind thick cloud none of it, as the carriers. The
HUD's orbit bar beside the hull. Low-power, low quality and software drawing: silhouettes, no fighters, half the tracers. Item 6 built
(Flashpoint 0.25.0, Rifthelm 0.9.70, `flashpoint/fp-strike.js`; "The next items" entry 3), in king of the hill and Dreadnought battles under
an assault's orbit: each side's squad leader (the player on their side, while standing; on a side of bots, its lowest-numbered bot standing)
calls an orbital strike on a marked point (B, the D-pad's left, a touch button; on the ground the sights are on, within 150 m: a 12 m circle
in the caller's colour for 3 s, its 6 m core in red, the lance's light falling, then a column of light: lethal inside 6 m, falling off to
nothing at 12 m, 400 at 6 m; an explosive, so what it kills is terminated and the downed in it are finished; its own side spared, as a
grenade spares it; 120 s) and a supply drop (H, the D-pad's right: a pod that lands 4 s later and stands open 45 s; each soldier of the side
takes from it once: the magazines, reserves and grenades topped up and the shield full; its one injector dose to the first who carries an
injector; 90 s). Each side starts with half of each charged. The cooldowns run x (1 - 0.5c) for the side holding orbit and x (1 + 0.5c) for
the other (`assaults.js` effects); past -0.6 a side's strike neither charges nor can be called, and its pods (its clones' and its drops)
land 3 s later. A capital ship whose shields pilots have stripped (Rifthelm's encounter now keeps it in the record: `inOrbit`'s `x`; read
for the battle's day by `assaults.js` `stripped`, as the last entry of that day, a pilot's visit) takes 1/20 of its hull a pulse, flies without
its shimmer and is named on the HUD. In Dreadnought the defenders' own strike charges at 1 / (1 - 0.5c) of its rate with their control c
and, while the attackers hold orbit, lands 10 s x their control later. The bots' leader strikes the thickest knot of enemies its side can
see (three or more within 9 m of one) and drops beside three or more of its own when one is short (its shield under half, a reserve under
half, a grenade spent); a bot inside an enemy's marked circle notices it half the time and runs; a bot so short goes to its side's open pod
within 30 m. The bots' battles (six seeds a level, `tests/flashpoint_strikes_t.js`): at +0.8 the side holding orbit won 6 of 6, at -0.8 the
other 6 of 6, even 2 to 4, 12.6 to 13.5 minutes on average (18.2 before, with no calls: the strikes' kills turn the ring sooner). Item 6's strafing run and
item 7 in Flashpoint built (Flashpoint 0.26.0, Rifthelm 0.9.71, `fp-strike.js`; "The next items" entry 4's first part): the side holding
the orbit past +0.4 (as it sees it) has a strafing run (J; on a gamepad the strike's button while aiming down the sights; a touch button):
a 40 m line centred on the point the sights are on and running the way the caller faces, marked on the ground in its colour with an
arrowhead at its far end; a fighter comes in for 2 s, then dives along it 25° down while its fire walks the line's length in 2 s, each
soldier of the other side within 3 m of it hit once as the fire passes (120 on the line, 60 at 3 m; rounds, so what it fells is downed,
not terminated; its own side spared); every 180 s, charging only while the orbit is held so and not hastened by more of it. A bots'
leader strafes the line through the most enemies its side sees (two or more); a bot on an enemy's marked line, ahead of the fire,
notices it half the time and steps off sideways. The HUD gives its charge (or "hold more of the orbit") and warns a soldier on an
enemy's line. A carrier sunk from the ground (king of the hill, with or without an assault) goes down overhead as in Rifthelm: `orbit.js`'s
own `sinkFx` (loaded by Flashpoint's page), its cascade of blasts over the hull for 2.6 s (drawn at twice Rifthelm's size, seen from
2.6 km below), then the larger blast and its ring, the ship gone; its escorts scatter outward and away from it, it and they fall silent
and nothing fires at it once gone (the fighters fight on); the sounds and captions; the pay slip waits 8 s for it (5 before). The bots'
battles with the runs (`tests/flashpoint_strikes_t.js`): still 6 of 6 for the side holding orbit at ±0.8, 12.3 to 14.1 minutes on average.
Item 7's other half built (Rifthelm 0.9.79, Flashpoint 0.29.1, `assaults.js` `tale`/`story`, `orbit.js` `ground`; "The next items" entry 4's
second part): a king-of-the-hill battle in an assault keeps its cannon's story (fp-battle.js `S.story`: who holds the cannon from when, and
each pulse fired, the first 240, with the hulls it began with and its length), which goes into the record's entry for the battle the
attacker's way (its log entry's `b`; only the assault's latest battle keeps one, and none once the assault is settled). A pilot coming to the
assault that day, before any visit since, sees that battle below from its start instead of the computer's: the ships at the hulls it began
with, the console saying so, the cannon taken and lost and its pulses fired when they were and climbing, each landing pulse taking its share
of what the battle took of that ship (what it took, shared among the pulses that landed before it ended), so the hulls end where the battle
left them; then the computer's battle goes on from there, the console saying so. The record is never given back hull: a visit's entry is the
hulls less what the story still owes (`orbit.js` `owed`), so leaving half-way records the battle's ends. Item 11 built (Rifthelm 0.9.81,
Flashpoint 0.31.0, `raids.js` `both`; "The next items" entry 5): a colony's raid is one raid on its day, fought from the air in Rifthelm and on
its ground in Flashpoint, and the galaxy record keeps both sides: the air's in `world.raids` (one record a colony's raid day, `{id, col, day, n,
won, got}`, written by Rifthelm's flight screen when its pilot fights a raid on a colony's own port, beaten when every raider is down or gone,
lost when it loots the port or the pilot leaves it to them; merged by id, the first of a day kept), the ground's in `world.defence` as before.
Both games roll the day on the colony's security as it stood before that day, so a defence that day changes neither's answer (Rifthelm now
counts anyone's colony, as Flashpoint does). Beaten in the air, half as many raiders' ships come down (rounded down: two or three ships leave
one, four leave two; none, no offer), the board saying so, and a raid of one ship is fought in two waves (3 and 5). Lost in the air, the board
says the port was looted; held on the ground after it, half of what the air's raiders took goes back to the port's stock (on the record as the
defence's `back` and on the slip); lost on the ground after it, nothing more is taken. In Rifthelm, a raid lost in the air after the port was
held on the ground takes half the loot, and after it was lost there, none (the port is looted once). The colony panel shows its ground
defence (or that none was fought) and its last three raid days from both sides. Item 10 to come (Stage D).
The owner, 2026-12-13: Rifthelm's battles in space and Flashpoint's on the ground are one war and, over a world under
assault, one battle. Decided: one app sharing one galaxy (Part 0); pilots fly a real orbital battle, not only support;
orbit weighs strongly on the ground; and assaults happen in Rifthelm on their own, playable from orbit without
Flashpoint.
1. **The war is one record.** A ground battle adds war effort for its side, in the galaxy record both games read, as
   Rifthelm's missions and kills do (`factions.js`'s events, tagged `ground` with the world). Each battle counts:
   won (*start*) +18, lost +4 for having fought; team deathmatch and Bulwark count nothing. An assault carried to its
   end counts again (item 3). Both games then show the same front, and Rifthelm's front plays it by its own rules
   (chains, supply, depth).
2. **Assaults.** Each season the side on the offensive in a war opens assaults on 1 to 3 enemy systems it can reach
   (the seasons' offensives already choose them), each on a world there that Flashpoint can be fought on, at its city,
   colony, forward base or mining camp. An assault runs a few game days (*start*: 3). A mercenary taking a contract on
   a contested world that has none opens one. The galaxy record keeps each (the last 40) as: the war, the system, the
   world and the place, the attacker, the two capital ships (their class and hull, from the side's power), the orbit's
   control, the days it runs and its result.
3. **How an assault ends:** a side's capital ship sunk (by the cannon from the ground, or in orbit) ends it for the
   other side, worth +30 more war effort to the winner; if neither is sunk when its days run out, the side with more
   hull left wins it, worth +10. The sunk ship's wreck stays in that system's orbit in Rifthelm for the rest of the
   season, to salvage.
4. **The capital ships' hull carries over.** A Flashpoint battle starts with each ship's hull where the assault left
   it, worn by earlier battles and by pilots in orbit; a battle that sinks neither leaves the hull where it ended. (The
   film's battle joining with a ship at 13% is that.)
5. **The orbit: control from −1 to +1,** from the fight in orbit: escorts and fighters destroyed, and each capital
   ship's shield generators and turrets put out. With nobody flying it, it drifts towards a level set by the war in
   that system (who holds it, supplied or cut off) and the side's fleet strength (*start*: a tenth of the way each
   game hour). A season's war missions by the computer's own pilots in that system (blockade, strike, orbital cover)
   push it a step (*start*: 0.1 each) towards their side.
6. **What orbit does to the ground (strongly):**
   - the side holding orbit calls its strikes and supply drops faster, the other slower (*start*: cooldowns × 1 − 0.5c
     for the holder, × 1 + 0.5c for the other, where c is the control's size);
   - a capital ship whose shields the pilots have stripped takes half again from each cannon shot (*start*: 1/20 of
     its hull instead of 1/30) until its shields are back;
   - a side that has lost orbit badly (past −0.6) can't call strikes at all, and its drop pods land farther back
     (*start*: 3 s more to respawn);
   - in Dreadnought, the defenders' strikes come from their own capital ship: their charge runs faster with orbit, and
     attackers holding orbit can delay a strike (not stop it).
7. **What the ground does to orbit:** each cannon pulse climbs out of the atmosphere and lands on the capital ship in
   Rifthelm, seen there; a ship sunk from the ground goes down in Rifthelm as it does from below (the cascade of small
   explosions, then the larger ringed one), its escorts scattering; while a side holds the cannon, the enemy ship turns
   its point defence on the pulses, and fires less at the pilots.
8. **In Rifthelm, an assault is a place to fight** (without Flashpoint):
   - arriving in its system brings a new encounter: the two capital ships over the world, with escorts, and wings of
     fighters fighting between them (`encounters.js`, beside the war wings);
   - the ground battle runs as a simulation beside the pilot, its cannon's shots seen climbing from the surface, its
     pace set by the orbit as in item 6, so what the pilot does in orbit changes how the ground goes;
   - a new war mission from a power's stations: **orbital cover for the assault on** a world (*start*: +12 effort, pay
     ×1.8), held by keeping orbit control past a mark for a while;
   - the map marks assaults, and the news reports their ends.
9. **In Flashpoint alone,** the orbit is simulated: the war overhead (the dogfight and the two ships' fire) shows it,
   the HUD shows its control, and it moves by item 5's drift and the battle's own events (the cannon's hits).
10. **Online, one room, two layers:** a room holds up to 16 mercenaries on the ground and up to 8 pilots in orbit (4 a
    side, *start*; a second test of scale). The ground's host keeps the assault's state (the hull, the shields, the
    control); the orbit's host decides what happens in orbit and sends its changes (kills, shields, damage to the
    ships), and the ground's host sends the cannon's hits and the strikes called, a few times a second. A squad
    leader's marks show on the pilots' HUD; a pilot can fly a strafing run onto a mark, drop supplies, or land a squad
    where a ship can land. Pilots of the two sides can fight each other in orbit, as in PvP on the ground.
11. **Colonies:** a raid on your colony (`raids.js`) can be fought on its ground as well as from the air, and a
    colony's ground defence counts towards its security.
12. **What stays separate** (the owner, 2026-12-09): the mercenary and the pilot are different characters, each with
    their own money, standing and gear, in the same currencies and with the same powers. They meet through the
    galaxy (the war, the calendar, colonies, names) and in rooms.

### Part 6. Playing together
1. **Lobbies of 16** (the owner): PvP, 8 against 8; co-op, people against bots, with bots filling empty places. On
   Rifthelm's relay, with room codes and a quick-match queue, and on a LAN through Rudolf OS's duel service, the same code
   either way.
2. The host's game decides hits, captures and the cannon's shots, as `duel.js` decides a duel. The relay passes messages
   and never tells anyone another's address.
3. Sixteen is a test of scale: measure what the relay and the host carry (messages a second, bandwidth, the host's
   frame time) before going larger.
4. Both games' versions must match, or the room is refused with a message, as Rifthelm's duels are.

### Part 7. Finish
1. Sound, captions and the HUD, in Rifthelm's style, in all five languages.
2. Art direction from Tremulous (above): more detailed, more realistic models than Rifthelm's, with a low-detail fallback.
   Original art only: suits, frames and weapons designed for the game, with each great power's colours and emblem
   (Rifthelm's flags and liveries) on its troops. No art of unknown licence and no known characters.
3. Tests as Rifthelm's: unit tests for fitting, damage and war effort; browser tests on foot, fitting and a battle;
   the power test for low-power mode.
4. The Library listing, its screenshots and its version, 0.1.0 for the first playable battle.

## The order (the owner, 2026-12-13)
Built by Claude Code's scheduled tasks (the owner's choice), one pull request a run, a playable first battle first.
Two tracks: **F** builds Flashpoint, **R** builds Rifthelm's side, and R waits for F's Stage A item 1 (the shared
galaxy record) so the two never edit the same save code at once. Each PR marks its part's status here.

**Stage A: a playable first battle** (Flashpoint 0.1.0), offline against bots. **Built:** item 1 in Rifthelm 0.9.15
(PR #174), items 2 to 5 in Rifthelm 0.9.17 (Flashpoint 0.1.0, PR #176); each part's status says what of it is built:
1. Part 0: the two games in one app (the choice screen, `www/flashpoint/`), the galaxy record shared with the sequence
   number and the merge, the mercenaries' six slots.
2. Part 1: on foot (moving, jumping, crouching, sprinting, the first-person and over-the-shoulder views), the ground
   and what stands on it, line of sight, cover and solid ground (item 6).
3. Parts 2, 2b and 3 in their least: one medium frame in Standard gear, its model and animations, the pulse carbine,
   a pistol and grenades, Part 3b's recoil and sights for them.
4. Part 4, item 1: king of the hill at Frostgate Crag against bots (the cannon, the ring, the carriers' hull, the
   pulses), with Part 1b's clones, relays, downs and revives, and the HUD.
5. Part 2d in its least: the contract board, the queue screen for a battle against bots, and the pay slip; the
   Library listing and version 0.1.0 (Part 7, item 4).

**Stage B: the rest of the ground game:**
6. Part 1c: the sky, time of day and weather. **Built** (Flashpoint 0.2.0, Rifthelm 0.9.18, PR #177).
7. Parts 2 and 2c in full: frames, modules, tiers and makers, the market, stock used by lost clones. **Built**: frames,
   modules, fitting, tiers, makers and stock (Flashpoint 0.3.0, Rifthelm 0.9.19, PR #179); the market, the exchange and the
   black market's menu (Flashpoint 0.4.0, Rifthelm 0.9.22, PR #182).
8. Parts 2b, 3 and 3b in full: the three peoples' models and voices, every weapon, the capacitor rifle. **Built:** every
   weapon, their sights and the capacitor rifle (Flashpoint 0.5.0, Rifthelm 0.9.24, PR #185); the peoples' and frames' bodies
   (with the bots in them) and dirt (Flashpoint 0.6.0, Rifthelm 0.9.26, PR #187); optics as modules and the suit's modules
   damaged (Flashpoint 0.7.0, Rifthelm 0.9.27, PR #189); the voices, first-person arms and the bash (Flashpoint 0.8.0, Rifthelm
   0.9.29, PR #191). **Item 8 is done.**
9. Parts 4b, 4c and 4d: Bulwark, team deathmatch, Dreadnought; Part 2d in full (tours, retainers, security). **Built:** team
   deathmatch with the first of its places, Drift Shafts (Flashpoint 0.10.0, Rifthelm 0.9.31, PR #193); its second, the Night Market
   (Flashpoint 0.11.0, Rifthelm 0.9.33, PR #195); its third, the Galleries (Flashpoint 0.12.0, Rifthelm 0.9.36, PR #198); its fourth, Habitat Ring (Flashpoint 0.13.0,
   Rifthelm 0.9.37, PR #199). **Part 4c is done.** Bulwark's first part: the mode at Corewatch Beacon with seven of the
   Riftborn's kinds, the seed, residue and the quartermaster (Flashpoint 0.14.0, Rifthelm 0.9.38, PR #200); its second, the other
   four kinds, the conditions, sentries and materials (Flashpoint 0.15.0, Rifthelm 0.9.39, PR #201). **Part 4b is done** but for Part 6's squads.
   Dreadnought's first part, at Hollow Reach (Flashpoint 0.16.0, Rifthelm 0.9.40, PR #202); its second, Harbourgate (Flashpoint
   0.17.0, Rifthelm 0.9.41, PR #203). **Part 4d is done** but for Part 5's pilot (its war effort came with 0.18.0).
   Part 2d's tours, with the contracts joined to the assaults (Flashpoint 0.18.0, Rifthelm 0.9.42, PR #205); its retainers
   (Flashpoint 0.19.0, Rifthelm 0.9.43); its security, the colonies' treasuries (Rifthelm 0.9.46, PR #209) and the
   wave defence of a colony's port (Flashpoint 0.20.0, Rifthelm 0.9.47); the three-point battle for big raids next.
   Dreadnought's ground (Flashpoint 0.20.1, Rifthelm 0.9.48; the owner, 2026-12-19): each phase's two uplinks moved towards
   its far end, the defenders' side (120 and 70 m from it, from 38 m either side of its middle); the defenders' ground at the
   back of their phase (15 m from its end; the last phase's behind the cannon), no longer following 80 m ahead of the convoy,
   and on both sides of the road (11 to 24 m off it), not in the middle of it. With the walk to the hull longer, a strike's
   window is 30 s (from 25): the bots' eight battles in `tests/flashpoint_dread_t.js` come out 3 to 5 (2 to 6 before the
   change; 7 to 1 with the new ground and the old window).
   Bulwark's CoreSec soldiers (Flashpoint 0.20.2, Rifthelm 0.9.49; the owner, 2026-12-19: "Bulwark battles need NPC CoreSec
   soldiers that fill at least three empty player slots in order to make solo play more feasible"): three of Core Security's
   own soldiers fill the squad's empty slots after its players (`opts.npc`, flashpoint.js's NPCS). They wear the stock fittings
   (one a support frame, for its sentry), are never upgraded at the quartermaster, and aim and hit a little less surely than a
   player (fp-bulwark.js's NPC: 1.1 and 1.5 times a war bot, against 1.6 and 2.5 for a player's stand-in); the waves grow by
   half a member for each (NPC_K). In the bots' missions a lone member with them held the beacon in 5 of 6 (3 of 6 alone);
   the soldiers with the player standing idle lost all 4.
   Part 2d's security done but for independent colonies: big raids, the three-point battle (Flashpoint 0.21.0, Rifthelm 0.9.50).
   Independent colonies' security, in their scrip (Flashpoint 0.22.0, Rifthelm 0.9.58). **Item 9 and Stage B are done.**

**Stage C: space and ground** (Part 5): assaults in the galaxy record (**built**, track R: Rifthelm 0.9.21) and their
orbit's control (**built**, track R: Rifthelm 0.9.25, PR #186); Flashpoint's simulated orbit (**built**: Flashpoint 0.24.0,
Rifthelm 0.9.68), strikes and supply drops (**built**: Flashpoint 0.25.0, Rifthelm 0.9.70), strafing runs and the ship going down
overhead (**built**: Flashpoint 0.26.0, Rifthelm 0.9.71), the ground's pulses shown in Rifthelm (**built**: Flashpoint 0.29.1, Rifthelm
0.9.79), and landed ships. Track R in Rifthelm: the assault encounter over a world, the simulated
ground battle and the wrecks (**built**: Rifthelm 0.9.28, PR #190); the orbital-cover mission, the map's marks and the news
(**built**: Rifthelm 0.9.32); colonies' ground defence (**built** by track F: Rifthelm 0.9.46, Flashpoint 0.20.0 and 0.21.0); raids from both sides (**built** by track F: Flashpoint 0.31.0, Rifthelm 0.9.81).

**Stage D: together and finished:** Part 6 (rooms of 16 and up to 8 pilots), the black market's service (Part 2c,
item 8), Part 7.

## The next items (the owner, 2026-12-20: "Create a plan for the next items to build")
What is left, in the order it is built: one pull request an entry, each marking its part's status above and bumping
Flashpoint's and Rifthelm's versions. Entries 1 to 7 finish Stages B and C offline against bots; entry 8 starts Stage D,
which gets a plan of its own before any of it is built.

Built outside this list:
- **Travel** (the owner, 2026-12-20; Flashpoint 0.23.0, Rifthelm 0.9.63). The market's go-to is now a screen of its own,
  Travel, which lists the ports a mercenary can go to and who hires at each. Going takes a day, as before.
  - **A port's contracts** (`fp-market.js` hosts): the board is the port's own. Its holder offers its contracts in full.
    Its allies, then the powers nearest it (the two nearest within 20 pc), offer up to 2 each, 4 in all, none against
    the holder and none from a power the mercenary is Hostile with. At a free port, which no power holds, only the
    nearest powers hire. A tour or a retainer the mercenary holds is theirs wherever they are. The board says whose it
    is and tags the others' contracts.
  - **The background:** the screens behind the cards take the holder's look, from Rifthelm's paints: its fleet colours
    (a free port, its own paint) as the walls and the floor, its trim along the horizon, its emblem or mark either side
    as banners, and the light in its flag's colour.
  - **Tests:** flashpoint_travel_t.js (8) and flashpoint_travel_browser_t.js (9).

1. **Security for independent colonies** (Part 2d, Stage B item 9's last; **built**: Flashpoint 0.22.0, Rifthelm 0.9.58): an independent colony (`colonies.js`'s
   `independent`, no sponsor) hires its own defence. The offer comes from the colony itself, not a power: on the board
   under its name, paid in its scrip (`c.scrip`, at `scripRate`'s day rate), from its treasury (25% of its trade). The
   mercenary needs no standing with any power for it; a held defence gives +20 standing with the colony (kept in the
   mercenary's record, shown on the board), a loss −10. The scrip is a currency like any other in the wallet and at the
   exchange (Part 2d, item 4), at a free port's 8% spread. Tests: the offer, the scrip pay, the treasury, the standing.
2. **The orbit overhead** (Part 5, item 9's first half; **built**: Flashpoint 0.24.0, Rifthelm 0.9.68, `fp-orbit.js`): on a battle joined to an assault (Part 2d's tours, and every
   Dreadnought and king-of-the-hill battle on an assaulted world), the orbit is simulated from the assault's record: its
   control `c` (−1 to +1), drifting by item 5's rules and moved by the battle (each cannon hit +0.02 for its side). In the
   sky (`fp-sky.js`), the two capital ships at their places over the field, their escorts, tracer fire and fighters'
   trails between them, more on the side holding orbit; a ship's shields shown while up. The HUD shows the control as a
   bar beside the hull. No effects on the ground yet. Low-power: the ships as silhouettes, no fighters.
3. **What orbit does to the ground** (Part 5, item 6, and the strikes; **built**: Flashpoint 0.25.0, Rifthelm 0.9.70, `fp-strike.js`): each side's squad leader (the player when they
   lead, else a bot) calls an **orbital strike** on a marked point (a 12 m circle, 3 s of warning on the ground, then a
   lance from the ship: lethal inside 6 m, falling off to 12 m; *start* cooldown 120 s) and a **supply drop** (a pod with
   ammunition, a shield charge and one nanite injector; *start* cooldown 90 s). Cooldowns × (1 − 0.5c) for the holder,
   × (1 + 0.5c) for the other; past −0.6 a side calls no strikes and its pods land 3 s later. Stripped shields (from the
   assault's record) make each cannon pulse 1/20 of the hull, not 1/30. Dreadnought's defenders' strike charges faster
   with orbit; the attackers holding orbit delay it up to 10 s. Bots call strikes on enemy clusters. Balanced against the
   bots' battles at each control level (−0.8, 0, +0.8), as Part 4's were.
4. **Strafing runs and the ship going down** (Part 5, items 6 and 7, and Part 4's waiting cascade; the first part **built**: Flashpoint
   0.26.0, Rifthelm 0.9.71, the strafing runs and the ship going down over the field; the second, Rifthelm's pulses from the record, **built**: Flashpoint 0.29.1, Rifthelm 0.9.79): the side holding orbit
   past +0.4 gets a **strafing run** (a fighter's pass along a line the leader marks: *start* 40 m, 2 s, every 180 s). A
   carrier sunk from the ground goes down in the sky over the field as it does in Rifthelm: the cascade of small
   explosions, the larger ringed one, its escorts scattering, before the slip. In Rifthelm, a ground battle's pulses climb
   to the ship (item 7), from the record the battle leaves.
5. **Raids from both sides** (Part 5, item 11; **built**: Flashpoint 0.31.0, Rifthelm 0.9.81, `raids.js` `both`): a colony's raid in Rifthelm can be fought from the air (`raids.js`'s
   encounter) and, the same day, on the ground in Flashpoint (security, entry 1 and Part 2d): the raid's record keeps
   both. A raid beaten in the air sends half as many raiders to the ground (rounded down; none, no ground battle); a port
   held on the ground cuts the loot of a raid lost in the air by half. Rifthelm's colony panel shows the ground defence.
6. **Makers' looks** (Part 2c, Part 2b item 4; **built**: Flashpoint 0.33.0, Rifthelm 0.9.86, `fp-look.js`): each great power's and corporation's items worn with their own look: a
   maker's colour band and stencilled mark on plates, packs and weapons (from Rifthelm's liveries, original shapes only),
   tiers by finish (Standard plain, Advanced trimmed, Prototype with lit seams, Contraband scuffed and unmarked). The
   fitting screen shows them. No new hit boxes.
   - **As built:** a great power's colour is its flag's field, its mark its flag's second colour in the shape of its
     emblem's device (wings, a mountain or an orbit, as a stencil of plain blocks); a corporation's colour its own hue,
     its mark one of six stencils of its own (by its name). The band and the tag (a square in the maker's colour, the
     mark on it) go on the plates (the frame's maker: round the left pauldron, the tag on the left of the chest; the
     first-person sleeves banded below the elbow), the pack (the jump jets' maker: round it, the tag on its back) and
     each weapon (round it ahead of the receiver, the tag on both sides of the receiver's largest flat face). Advanced
     adds bright-metal rims (the chest plate's, the pauldrons', the pack's, the tag's, the band's edges); Prototype those
     and lit seams in its maker's colour lifted towards white (down the chest plate, along the gauntlets, down the pack,
     along the weapon's side); Contraband no band and no tag, the plates, the pack and the weapon darkened, scuffed to the
     metal and scratched. Standard is drawn as before. The bots wear the stock fits in Standard, so they stay plain; a
     fitting that has run out of stock falls back to Standard's look with its items. The fitting screen: a small plate in
     each slot's row and each choice (its finish named on hover), and the plan of the suit with the frame's maker on the
     front and the pack's on the back (a Contraband one scratched).
   - **Tests:** flashpoint_looks_t.js (23) and flashpoint_looks_browser_t.js (8, port 8967).
7. **Bulwark's walls and gates** (Part 4b, item 6's last; **built**: Flashpoint 0.35.0, Rifthelm 0.9.95): the gates and the wall's two weakest stretches take damage
   from the Riftborn's giants and bursts (*start*: a gate 4,000, a stretch 6,000), shown in three steps of wear; broken,
   they open (the grid changes in the battle for the first time: `fp-field.js` gains a cell list to clear). The
   quartermaster repairs them between waves for residue (*start*: 1 residue a 50 points).
   - **As built:** the gates, open gaps until now, stand **closed**: slabs of plate 1.2 m thick between their posts, 4.2 m
     high, ribbed, banded in amber, Core Security's wall of white blocks on the outer face. The weakest stretches are 4 m of
     old blockwork either side of the sally port (x 2.5 to 6.5 each way), under the walkway, which is carried over them on a
     grate and stays when they fall (an opening 3.75 m high). The cell list is in `fp-halls.js` (Corewatch is a confined
     place, not `fp-field.js`'s open ground): `breakable()` in a place's plan, `BREAKS`, `setBroken(id, on)` taking its spans
     out of their cells or putting them back. The bots' ways are worked out once with everything broken; while one stands,
     the places a body would overlap it are shut (`nav.shut`) and no way is worked through them, so the ways go round.
   - **Who hurts them:** a giant (the Carapace) on a gate's road goes to that gate while it stands and batters it, its blow
     4 times as hard on plate (180 a blow: about 35 s for a gate), shooting whoever it sees, and goes in once it falls; a
     Swellback's burst hurts what lies within its 6 m, 10 times its blast (up to 950, less with distance); the Hivewalker
     smashes through a gate at once (it is never slowed). The squad's own fire does not hurt them. The rest of a closed
     gate's road go round by the sally port (or a breach). Wear: whole above two thirds, worn (scorched, ribs bent, chips and
     cracks), badly worn below a third (holed, its top torn; blocks fallen out, rods showing), broken (the leaves or the
     blocks lying at its foot, nothing that stops feet).
   - **Repairs:** at the quartermaster's console between waves, listed first, as far as the residue goes (a broken gate 80);
     a broken one stands again whole in the grid, whoever stands where it closes put out on the beacon's side. Damage
     carries from wave to wave. The squad's bots mend first at each break. The radio: a gate battered, a gate down, the wall
     breached, the Hivewalker through, and at a wave's end that there is mending to do; the HUD lists each one hurt.
   - **The bots' missions** (`tests/flashpoint_bulwark_t.js`'s seeds 10 to 13, its checks 27 and 28 unchanged): a squad of
     four held the beacon in all four, one alone in two (two before, on other seeds); the gates fell to the Carapaces in
     waves 2, 4 and 5 (three to six times a mission) and were mended between, the Hivewalker smashing through one in two
     of the lone member's last waves. The stretches were hurt by bursts but none fell.
   - **Tests:** flashpoint_walls_t.js (21) and flashpoint_walls_browser_t.js (8, port 8969); flashpoint_bulwark_t.js's
     check 4 now says a closed gate stops sight too.
8. **Stage D's plan** (agreed with the owner 2026-12-24: [plan-flashpoint-stage-d.md](plan-flashpoint-stage-d.md);
   Parts 6 and 7, Part 2c items 6 and 8, Part 5 item 10): written and agreed with the owner before
   building: the relay's messages for rooms of 16 (on Rifthelm's relay and the duel service), the host's state and what is
   sent a second, the measurements of item 3, the pilots in orbit, the black market's service, Contraband drops, and
   Part 7's finish.

Who builds them (AGENTS.md, the owner, 2026-11-29): entries 1 to 7 are long, well-defined building, for track F's
scheduled task or a free agent; entry 3's and 5's balance and entry 8's plan for Claude, with the owner.

## Decided (the owner, 2026-12-09)

1. **A different character:** Flashpoint is a separate game, instanced separately, in the same universe. You play a
   mercenary, not a pilot.
2. **The first battles:** king of the hill over a particle cannon in the middle of the battlefield. It fires on the
   enemy's capital ship in space. The ground battle is won by firing the cannon enough to destroy that ship. Progress
   reports on the capital ship come over the radio to both sides on the ground.
3. **Online:** both co-op and PvP, starting with 16-player lobbies as a test of scale.
4. **Bulwark** (the same day): a co-op mode in which Core Security fights the Riftborn on the ground, arthropods in
   their ships' style, played like Mann vs. Machine (Part 4b).
5. **The cannon's pace** (the same day): matches of 12 to 20 minutes on average, with several turnovers; pulses that
   take at least 5 to 6 s to reach a capital ship beyond the atmosphere, barely visible; and the ship's end as a cascade
   of small explosions, then a slightly larger ringed one, and the ship gone (Part 4, item 1).
6. **Two more kinds of battle** (2026-12-10): team deathmatch in confined places (Part 4c), and Dreadnought, a slowly
   moving convoy attacked and defended as in Walker Assault (Part 4d).
7. **Space and ground** (2026-12-13): one app with both games, sharing one galaxy (Part 0); an assault on a world is
   fought in its orbit in Rifthelm and on its ground in Flashpoint at once; pilots fly a real orbital battle; orbit
   weighs strongly on the ground; and assaults happen in Rifthelm on their own, playable from orbit (Part 5).
8. **Clones** (2026-12-13): the fallen come back as clones, dropped from orbit or phased in beside a phase relay whose
   control follows the battle, with a wide spawn radius and a couple of seconds' phase-shift against kill-camping; an
   explosive blow, a headshot or a second downing reads VITALS TERMINATED, anything else VITAL SIGNS FAILING for 20 s,
   revivable with a nanite injector (light and medium frames), unless an enemy's headshot finishes them (Part 1b).
   No Hardcore for mercenaries: they are clones, and their consciousness transfers to a new clone, never ending.
9. **Tiers** (2026-12-13): Standard, Advanced, Prototype and Contraband; Prototype the highest the market sells,
   opened by standing; variants by the power or corporation that makes them, each looking its own and slightly
   different in strength, within the same role; tiers above Standard bought between battles, singly or in bulk;
   Contraband only as a rare end-of-match drop by performance, sold between players on the black market for a small
   fee, listings of up to 30 days returned unsold without the fee (Part 2c).
10. **Standing** (2026-12-13): a mercenary's standing moves only with the side they fight for, up on a win and down on a
    loss; fighting against a power never lowers it, but executing a downed, revivable soldier of the other side does
    (Part 2c, item 3).
11. **The sky** (2026-12-13): a battle's time of day, its star or stars, its moons (or, on a moon, its planet) and, at
    night, Rifthelm's stars as seen from that system, all where they truly are from that place; tidally locked
    worlds' fixed suns; weather from the world's climate that partly or wholly hides the night sky (Part 1c).
12. **Weather and night in play** (2026-12-13): fog, snow, dust and storms shorten how far soldiers and bots see (to
    60 m in thick fog); suits carry lamps and night vision, and a lamp or a muzzle flash gives a soldier away; a
    contract shows its battle's local time and weather before it's taken (Part 1c, items 6 to 8).
13. **Worn armour and dirt** (2026-12-13): armour and weapons finished as dulled metal with a low sheen, worn and
    scuffed, never new and shiny; and mud, snow, dust or soot building up through a battle from the place and its
    weather, on the hands, arms and weapon in first person and the whole model in third (Part 2b, items 7 and 8).

Concept sheets of the battlefields, suits, weapons, the cannon and Bulwark: `node tools/flashpoint-concepts/all.js
OUTDIR`.
