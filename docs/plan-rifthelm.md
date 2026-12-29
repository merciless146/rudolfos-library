# Rifthelm: plan

A 3D open-world spaceflight game about **combat, trade and exploration**, set inside a scale model of a compact
elliptical galaxy. Every one of its 4 million stars (0.2.0; there were ~8 billion before) exists and can be visited. Each star, its planets and their
habitability come from the astrophysics below, not from hand-placed content. Named **Rifthelm** since 0.9.0 (2026-12-05); it was
Ember Reach, a working title, until another game was found with that name.

- **Package:** `rudolf-rifthelm` (a Library game), in `apps/rudolf-rifthelm/` since the **Single-Player Alpha
  Build (SPAB), 0.1.0** (named just **Rifthelm** from 0.7.0, the owner's choice, now that it has co-op): the publish workflow builds and signs it with the rest, and it's in the App Store's
  Library tab. Its browser test, as the desktop opens it, is `tests/rifthelm_t.js`; the models' tests are
  `tests/rifthelm_*_t.js`.
- **Status:** the models are done and checked; the game itself is the milestones below.
  - The galaxy: `apps/rudolf-rifthelm/www/galaxy.js` (`tests/rifthelm_galaxy_t.js`, 25 checks).
  - Factions, front-line wars, money and reputation: `factions.js`, `economy.js`, `reputation.js`
    (`tests/rifthelm_factions_t.js`, 51 checks).
  - The 40 stock ships: `ships.js` (`tests/rifthelm_ships_t.js`, 15 checks).
  - Flight, with flight assist: `flight.js` (`tests/rifthelm_flight_t.js`, 19 checks).
  - Modules, damage and HUD alerts: `modules.js` (`tests/rifthelm_modules_t.js`, 15 checks).
  - The pilot under g, with the canopy broken: `pilot.js` (`tests/rifthelm_pilot_t.js`, 10 checks).
  - A system to fly in, its ports, docking, cruise and collisions: `scene.js` (`tests/rifthelm_scene_t.js`, 23
    checks).
  - The save: `save.js` (`tests/rifthelm_save_t.js`, 12 checks).
  - Trade: wallet, cargo, markets, exchange, services, shipyards: `trade.js` (`tests/rifthelm_trade_t.js`, 18
    checks). The starport: `port.js`.
  - Travel between stars: fuel, misjumps, ports, lanes and routes: `travel.js` (`tests/rifthelm_travel_t.js`, 16
    checks). The star map: `map.js`.
  - **The flight screen (M1):** `index.html` (it was `index.html`), with `play.js`, `render.js`, `meshes.js` and
    `hud.js`. To open it from a checkout, copy `lib/gamekit/gamekit.js` beside it (the Library's build does); `?port=trefoil|bloom|lantern|halo`, `?ship=kestrel`, `?power=N`,
    `?canvas` for the fallback, `?debug` to break modules.
  - `apps/rudolf-rifthelm/www/viewer.html` draws them, the north in 3D.

## Exceptions to the games plan's rules

- **Drawing (rule 3):** this game uses **WebGL**, with a **Canvas 2D fallback**. With a graphics card it gets lit,
  textured ships and planets. Without one, including the Vivobook on the Lite desktop, it draws flat-shaded,
  low-poly 3D on the processor in the style of early space sims, and still targets 60 frames a second. Both paths
  run the same game; only the renderer differs. On start-up the game times a few frames and picks the path, and
  Settings can override that choice.
- Every other rule stands: one input layer (`rudolf-gamekit`), any window shape, under about 2 MB, saves through
  rudolfd, pausing, and fully offline. The galaxy is generated, not stored, so its size costs nothing. The 2 MB
  goes on ship models, sound and code.

## The galaxy

### What it is

A **compact elliptical**, after M32, the prototype of the class. M32 holds mostly old, faint red and yellow stars,
with practically no dust or gas and so no current star formation. Half its stars sit inside an effective radius
of about 100 pc. Compact ellipticals sit at the low-mass end of early-type galaxies, with stellar masses of 10^8
to 10^10 suns and sizes under about 0.7 kpc. Rifthelm's galaxy sits in the upper part of that range, so it has
room for an open world:

| | Model | Notes |
|---|---|---|
| Stellar mass | 3×10^9 suns (2.7×10^9 inside the model's edge at 3 kpc) | upper part of the range for a compact elliptical |
| Effective radius Re | 300 pc | half the light inside this (projected) |
| Shape | triaxial, axes 1 : 0.85 : 0.7 | an E3 seen from the side |
| Profile | Hernquist (1990), a = Re / 1.8153 = 165 pc | projects close to de Vaucouleurs' r^1/4 law |
| Stars and remnants | **7.9 billion** (mean mass 0.34 suns today) | from the initial mass function, aged |
| Central black hole | 5 million suns | M32's is a few million |
| Velocity dispersion | 54 km/s | M32's central value is 76; σ² scales with mass over size, so this lighter galaxy of the same size is slower |
| Populations | old (10 Gyr) and younger (3 Gyr; 30% at the centre, falling outwards) | M32 shows an intermediate-age population, younger and more metal-rich at the centre |
| Metals | [Fe/H] +0.15 at the centre, falling outwards, ±0.15 between stars | |

**Density.** The Hernquist profile is ρ(r) = M a / (2π r (r + a)^3). The mass inside r is M r^2 / (r + a)^2, and
the effective radius is Re = 1.8153 a. In the model, r is the *ellipsoidal* radius, so the galaxy is triaxial.
What that means for flying around:

| Distance from the centre | Stars per pc³ | Typical nearest neighbour |
|---|---|---|
| 5 pc | 16,000 | 0.02 pc (4,500 AU) |
| 30 pc | 1,750 | 0.05 pc |
| 300 pc (Re) | 13 | 0.24 pc |
| 1 kpc | 0.25 | 0.9 pc |
| 2 kpc | 0.02 | 2.1 pc |
| 3 kpc (the edge) | 0.004 | 3.5 pc |

The Sun's neighbourhood has about 0.1 stars per pc³; here that density comes at about 1.3 kpc. Inside it, space is
crowded by our standards; beyond it, the Outer Clouds are sparser than home. The core is a wall of light.

**Reaching the edge.** In a random scatter of stars, a ship can hop anywhere once the average star has about 2.7
others within its jump range (3D continuum percolation). That takes about 3.6 pc around the Rim cluster and 5.4 pc
at the edge. Most jump-capable stock ships have 5 pc or more (up to 20 pc), so all of the galaxy can be reached;
the outskirts are for long-range ships, and the powers' relay lanes carry the rest.

### How every star exists without being stored

Space is cut into 4-pc cells. A cell's expected star count is the density averaged over 27 points inside it, times
its volume. A cell expecting more than 48 stars splits into eight (up to ten times), so the dense middle gets small
cells. Each leaf cell draws its stars from a Poisson count seeded by a hash of the cell's address. Each star's mass,
age, metals, companion, name and planets are seeded by its own id. The same place always gives the same stars;
nothing is saved except what the player changes. Finding the ~7,500 stars within 15 pc of a point in the
outskirts takes under 0.1 s.

### Stars

- **Masses:** the Kroupa initial mass function, 0.08–120 suns.
- **Lives:** main-sequence lifetime 10 Gyr × M^−2.5. Luminosity and radius come from the usual power laws.
  Temperature follows from both, and the spectral class from the temperature: O, B, A, F, G, K, M, and **L** below
  2,400 K. The lowest-mass stars cool steeply towards the hydrogen-burning limit (about 2,900 K at 0.1 suns, 1,800 K
  at 0.08), so the last of them are L dwarfs, dim and red-brown.
- **Deaths:** older than its lifetime, a star is a giant for a short while; the heaviest (25 suns and up) are
  instead **Wolf-Rayet** stars, stripped by their own winds to hot (50,000–150,000 K), blinding (100,000–600,000
  suns) cores. After that a star becomes a white dwarf (initial-final mass relation, then cooling), a neutron star
  (8–25 suns at birth) or a black hole.
- **Nurseries:** a sliver of stars (0.4% at the centre, fewer outward), drawn on their own so the rest of the
  galaxy is untouched, formed in the last 0.5–5 million years, from the top of the mass function (8–120 suns): the
  only O and B stars still burning, and the Wolf-Rayets. They're too young for companions or life.
- **Companions:** about 20% + 25% × mass, so roughly 44% for Sun-like stars and a quarter of red dwarfs.
- **The class mix:** about half the stars are red dwarfs. A share (27%) of the M dwarfs the mass function makes are
  instead K, G, F and a few A stars of a later generation, young enough to still burn (their own draw; the great
  powers' home stars are kept as they are).
- **What comes out**, over 60,000 stars: M dwarfs 49.5%, K 22%, G 8.7%, white dwarfs 8%, L dwarfs 6.7%, F 3.2%, A
  0.6%, giants 0.55%, neutron stars 0.5%, black holes 0.15%; O and B stars about 0.1% and Wolf-Rayets a few in
  100,000, all from the nurseries.
- **Legacy galaxy:** the great powers, the Drake equation and the ruins' frequency are measured on the galaxy as it
  was before the class mix and the habitability rules, so every power, home and border stays where it was. Five
  powers' homes orbit red dwarfs: they're the rare exceptions below.
- **What the class does to its planets:** the luminosity and temperature set each world's heat, the habitable zone
  (Kopparapu, by temperature), the snow line, and so which types form. Tidal locking goes by the despinning time
  (a^6 / M*^2): a world locks inside about 0.45 AU × M*^(1/3) × (age / 4.5 Gyr)^(1/6), so Mercury's distance for the
  Sun and every habitable-zone world of an M or L dwarf. L dwarfs have planets half the time, and their flares strip
  the air from close worlds (60% inside 0.05 AU); Wolf-Rayets keep planets a tenth of the time, and they and pulsars
  strip every world bare. Changing these left the great powers' homes where they were.
- **Water worlds are a K, G or F star's:** around anything else (flares and locked days for M and L dwarfs, short
  lives and fierce light for A, B and O stars, the dead and the dying) a water world keeps its water only 3% of the
  time; otherwise it dries to a desert or freezes to tundra. Over 90% of ocean, terra, forest and Earth-like worlds
  orbit K, G and F stars. (The five red-dwarf homeworlds are kept.)
- **Companion stars have worlds:** half as often as a lone star of their class, one to three, inside 2 AU of the
  companion, with its own habitable zone; the same rules apply (so a K, G or F companion can hold a water world).
- **Rings** (on gas giants and some rocky worlds): icy where the world's equilibrium temperature is under 150 K,
  never warmer; closer in rocky or metallic, metallic more often around metal-rich stars and close to them. Each
  is moderately or densely strewn (dense: 45% of gas giants' rings, 30% of others'): a dense ring's mining site holds
  96 asteroids instead of 64, still a kilometre and more apart.
- **Moons:** gas giants have one to five, other worlds of 5 Earths and up none to two: small (Earth's Moon's mass and
  down), tidally locked, 5 to 60 planetary radii out, and airless, except a few (under 2% of moons, where it's cold
  enough) with a thick, hazy air like Titan's. They're bodies in their systems: targetable and surveyable, with the
  proximity safety at their surfaces.

### Planets

- **How many:** most stars have planets (95% of Sun-like, 80% of red dwarfs, 50% of L dwarfs, 15% of white dwarfs,
  10% of Wolf-Rayets, 2% of neutron stars). The *number* per system follows the WOS map (below): 1 to 13, mean 6.7. That's richer than Kepler counts
  but better for a game.
- **Where:** the innermost at 0.025–0.075 AU × M^(1/3), each next 1.4–2.3 times further out.
- **What:** rocky inside the snow line (2.7 AU × √L), ice worlds and giants outside it. Giant planets get commoner
  with metals (about 10^(2[Fe/H])) and with star mass.
- **Radius from mass:** Chen & Kipping (2017) found R ∝ M^0.28 for Terran worlds, M^0.59 for Neptunian worlds and
  M^−0.04 for Jovian worlds. Density, escape velocity and gravity follow from mass and radius.
- **Temperature:** equilibrium temperature from the star's light (albedo 0.3), then a greenhouse effect from the
  atmosphere's thickness. An atmosphere stays where escape velocity beats what the heat would boil off (Earth 11.2
  km/s keeps one; Mars at 5 km/s is a toss-up).
- **Habitable zone:** Kopparapu et al. (2014). The inner edge is the runaway greenhouse; the outer edge is the
  maximum greenhouse. Both are fits in the star's temperature. For the Sun they give 0.95–1.67 AU.
- **Earth Similarity Index:** Schulze-Makuch et al. (2011), from radius, density, escape velocity and surface
  temperature. The weight exponents are 0.57, 1.07, 0.7 and 5.58, so temperature counts most. The model gives Mars
  0.70.
- **Planet types:** from the physics, using WOS's names for the kinds of world: Gas, Barren, Exotic (crushing or
  very hot), Desert, Tundra, Ocean, and the living ones (Terra, Forest, and EarthLike for ESI 0.9 and up).
- **Rings, atmospheres by type, and resources** follow the WOS statistics. Resources other than iron and copper
  are scaled by the star's metals, so the metal-rich middle is richer.

### The galactic habitable zone: close passes

A planet's climate, and any life on it, needs its orbit left alone for billions of years. A star passing within
about 20 AU (scaled by √L) can wreck it. The model counts such passes from the local density and speeds, including
gravitational focusing, and takes the chance of none in 4 Gyr. For a Sun-like star, that chance is:
- **under 1%** inside 60 pc of the centre;
- **50%** at 160 pc;
- **90%** at 315 pc;
- **99%** at 650 pc.

27% of all stars sit inside the 50% line. So the bright middle is sterile and full of metals, and the quiet
outskirts are where life is. That fits the debate on whether ellipticals are good for life. Dayal et al. (2015)
argued that metal-rich giant ellipticals could host ten thousand times as many habitable planets as the Milky Way.
Whitmire (2020) answered that large ellipticals were much more compact in the past, and that their high metals
favour gas giants. The model has both effects: metals raise giant-planet rates, and density sets the quiet zone.

### The Drake equation

The equation is N = R* · fp · ne · fl · fi · fc · L. An old elliptical makes almost no stars now, so the model
counts stars rather than a formation rate: N = N* · fp · ne · fl · fi · fc · (L / T). It measures fp and ne on the
galaxy itself and chooses the rest. For comparison, Kepler-era work puts fp near 1 and ne around 0.4 for Sun-like
stars.

| Term | Value | From |
|---|---|---|
| N* | 7.95×10^9 | the model |
| fp | 0.76 | the model (stars with planets) |
| ne | 0.40 | the model: liquid-water worlds with ESI ≥ 0.8 that stay undisturbed for 4 Gyr, per star with planets |
| fl, fi, fc | 0.5, 0.01, 0.2 | chosen (nobody knows them) |
| L / T | 180,000 years / 10 Gyr | chosen |
| **N, alive now** | **≈ 43** | |
| Earlier civilisations | ≈ 2.4 million | N × T / L |

- **Factions:** the civilisations alive now are the game's great powers: 12 of them, in two clusters of six (see
  "The great powers"). L, the lifetime, is set at 110 million years to give about that many among 4 million stars
  (0.2.0; 180,000 years gave 46 among 8 billion). The number of
  earlier civilisations (N × T / L) doesn't depend on L, so the ruins are unchanged.
- **Ruins:** the earlier civilisations left ruins. Each one is counted in about ten systems, giving a ruin in about
  1 star system in 330.

The Drake factors are the main tuning knob. Changing fi, fc or L changes how crowded the galaxy is.

## What the WOS Galaxy Map gives (statistics only)

`tools/wos-stats.py` reads the WOS Galaxy Map's data (Waste of Space's universe, in RudolfOS's desktop). It writes
only distributions to `apps/rudolf-rifthelm/www/wos-stats.js`: no names, coordinates or individual objects. Every name in
Rifthelm is made by its own name generator.

| From WOS | Used for |
|---|---|
| Planets per system (987 systems: 1–13, mean 6.7) | how many planets a system has |
| Rings by type: gas giants 71%, rocky 18–22%; ice or stone | rings |
| Resources by type: iron and copper on every world, uranium on about 63%, most others 38–46%, beryllium only and always on barren worlds | what can be mined where |
| Gravity per type: 0.15–1.53 g (Roblox's 196.2 is one Earth g) | a sanity range for the physics |
| Temperature per type (WOS's own scale: EarthLike 60, tundra −30…30, desert 80…150, gas −400…−100) | matching type to temperature; roughly WOS° ≈ 1.65 × (K − 288) + 60 |
| Machine worlds (RobotDepot and RobotFactory: 1.5% of planets) | compared only; ruins use the Drake rate instead |
| Star mix (red 33%, orange 21%, yellow 15%, blue 13%, asteroid fields 10%, black holes 6%, neutron 2%) | compared only: an old elliptical has almost no blue stars, so physics decides |

**Where the physics departs from WOS.** WOS gives every planet type about 10%. The physics makes airless barren
worlds about half of all planets and living worlds about 2%. The game keeps the physics: a living world is a find.
WOS's flat mix stays available as a "rich galaxy" setting if playtests find the galaxy too bare.

## The game

### Three scales of travel

1. **Flight:** Newtonian under the hood, flown like Oolite with flight assist; for combat, docking and landing
   approaches. Speeds in m/s to km/s. See "Flight" below.
2. **Cruise:** within a system, a warp whose speed is the distance to the nearest surface per second (up to 200 c),
   so it spools up in open space, slows on its own near planets, stars and ports, and never hits one; crossing an
   AU takes about a minute. It needs 3 s to charge, can't engage within a port's 20 km mass lock, and drops out
   at the target (or near anything it gets too close to, a star from three of its radii). Dropping out above
   300 km/s is an emergency drop that knocks the ship's modules. (`scene.js`.)
3. **Jump:** star to star. Range 1–10 pc (up to 20 on the longest-legged ships), depending on the drive and its
   fuel. Fuel is a tank: a jump at full range burns a quarter of it, a shorter one less, by the square of the
   distance; a lane leg burns 8%. (`travel.js`.)
   - In the outskirts a jump crosses one or two neighbours. In the Glow there are dozens within reach. In the core
     there are thousands.
   - Jump accuracy suffers where stars crowd: the core is hard to navigate. A misjump locks onto a neighbour of the
     target, with a chance set by how many stars sit within 0.05 pc of it: about 56% in the core, 9% in the Glow,
     practically never in the outskirts.
   - **Ports** (`travel.js`): a capital has a Halo; a power's other systems with a living world a Lantern; most
     others with planets a Trefoil outpost, and most contested ones a Trefoil forward base under today's holder.
     Unclaimed space has none. An enemy's port won't let you dock.
   - **Routes:** hops of best progress, each within range (fast even in the Glow, where tens of thousands of stars
     are within reach), or through the lanes when that takes fewer jumps.

   - **Lanes:** the great powers keep relay beacons that allow long jumps (up to about 50 pc) between their own
     systems and their allies'. As built: a power's capital and hubs about 25 pc apart through its own space, never
     in contested space (so the fronts cut them): 499 beacons in all. Within a cluster, capitals are from 4.5 pc (the Hearth) to 171 pc (the Rim) apart,
     so lane travel is quick. Enemies' lanes are closed to you, and fronts cut lanes.
   - **The long lanes:** between clusters (677–1,714 pc apart), old relay chains make jumps of about 100 pc, so
     a crossing takes 7–17 jumps. Free ports, nomads and syndicates live along them; whoever keeps a long lane
     open is worth knowing.

### Flight

Ships fly like Oolite: pitch and roll on the stick, a little yaw, and a throttle that sets a speed. Underneath,
the physics is Newtonian. Every ship, the player's and every NPC's, has **flight assist (FA)** as standard. FA
drives the ship's RCS (linear thrusters) and ACS (attitude thrusters) so that it handles as if it were swimming in
a fluid, not floating in empty space. Pilots who want raw Newtonian flight can switch it off.
(`apps/rudolf-rifthelm/www/flight.js`, 19 checks in `tests/rifthelm_flight_t.js`.)

**FA on: swimming.**
- **Stick:** sets a turn rate, reached in a fraction of a second. Let go and the turn stops.
- **Throttle:** sets a speed, from 30% in reverse to 100% ahead. Throttle to zero and the ship comes to rest.
- **The path follows the nose:** FA kills side-slip as it happens, like a keel or a fish's body. In a hard turn the
  slip stays under 2°.
- **Turns widen with speed:** FA can't use more thrust than the thrusters have. Above the best turning speed it
  holds pitch and yaw to what the side thrusters can bend the path through (radius = speed² / side thrust), so
  the ship carves wider arcs rather than sliding. Roll isn't held back, because it doesn't bend the path.
- **Strafing:** up to 30% of top speed sideways or vertically, for docking and dodging.
- **Spinning frames:** near a station, FA flies relative to it, matching its drift and, on the run in to a spinning mouth (0.9.103), its spin (with
  feed-forward for the centripetal and Coriolis terms). So at a spinning port, "hold still" means "turn with the
  port". The thrusters still set the limits, which is what makes a fast-spinning Trefoil harder to dock at than a
  Halo with its still dock (see the station classes on the design canvas).

**FA off: Newton.**
- The stick fires the ACS directly: a turn keeps spinning until you counter it.
- The throttle fires the main drive (or the retros); the strafe controls fire the RCS. With no thrust the ship
  coasts, and turning the nose doesn't change where it's going.
- **The trade:** the full turn rate is there at any speed, so you can point the guns anywhere while sliding past.
  Coasting costs nothing, where FA keeps working the thrusters (FA reports its `effort`, which may feed heat and
  fuel later).
- Switching FA back on catches a drifting, tumbling ship and brings it to the commanded state.

**The thrusters, from the ship's stats.** The stock ships' speed, agility and length set everything, so all 40
fly correctly without hand tuning:
- **Main drive:** reaches top speed in 4 s × (length / 10 m)^0.3. **Retros:** half the main drive, so braking
  takes about twice as long as speeding up.
- **Turn rates:** pitch = agility, roll = 2 × agility, yaw = ½ × agility (Oolite's balance: roll and pitch to
  manoeuvre, yaw to fine-tune). The ACS reaches full rate in 0.3 s × (length / 10 m)^0.3.
- **Side thrust:** sized so that every ship turns best at **40% of its top speed** (its "blue zone"): full pitch
  rate up to there, wider turns above. The turning thrusters are strong; the main drive (speeding up) and the
  retros (braking) are what's short.
- The physics steps at a fixed 60 Hz and is deterministic, so NPCs, replays and any later multiplayer agree.

How some stock ships handle:

| Ship | Length | Top speed | Main drive | Side thrust | 0 → 95% | Stop | Best turn | 180° there | Turn radius at top | 180° at top |
|---|---|---|---|---|---|---|---|---|---|---|
| Dodo (shuttle) | 9 m | 220 m/s | 5.8 g | 12.9 g | 4.5 s | 10 s | 88 m/s | 2.6 s | 450 m | 6.4 s |
| Thylacine (fighter) | 12 m | 320 m/s | 7.7 g | 28.4 g | 4.9 s | 12 s | 128 m/s | 1.7 s | 432 m | 4.2 s |
| Microraptor (interceptor) | 10 m | 380 m/s | 9.7 g | 39.1 g | 4.6 s | 11 s | 152 m/s | 1.5 s | 443 m | 3.7 s |
| Quagga (light hauler) | 28 m | 210 m/s | 3.9 g | 7.9 g | 6.3 s | 14 s | 84 m/s | 4.0 s | 668 m | 10 s |
| Chimera (battlecruiser) | 520 m | 170 m/s | 1.3 g | 1.7 g | 15 s | 34 s | 68 m/s | 15 s | 2.0 km | 37 s |
| Hydra (battleship) | 1.9 km | 85 m/s | 0.4 g | 0.2 g | 22 s | 47 s | 34 m/s | 60 s | 4.1 km | 2.5 min |

**Controls.** On keyboard and mouse, controller and touch alike: pitch and roll on the stick (or mouse), yaw on
a pair of keys or a second axis, the throttle on an axis or keys, strafe on a hat or keys, and one button to switch
FA, shown on the HUD. NPCs fly with FA on, through the same model and the same controls. As built (`play.js`):

| Keyboard | Gamepad | Touch | |
|---|---|---|---|
| ↑ ↓ or W S, ← → | left stick | the stick, bottom left | pitch (↑ noses down), roll |
| A D | right stick, LB / RB | the YAW slider under the stick | yaw |
| R F, X | triggers | the THR slider, bottom right | throttle up / down; X to zero |
| J L I K | right stick (vertical), d-pad | VERT, beside THR (up and down) | strafe |
| Z | B | FA | flight assist |
| C | Y | CRUISE | cruise |
| T or Tab | X | TARGET (what's nearest the crosshair) | next target |
| N | A | DOCK | docking clearance |
| ; and ', K | RT, LT | FIRE, FIRE 2, MSL | fire primary, secondary, missile |
| ~ | | MENU (tapped open, an item tapped) | the radial menu |
| V, O, M, H, P or Esc | Back, Start | the radial menu, MAP, II | chase view, internal systems, mouse flight, help, pause |
| mouse flight | | a drag anywhere else | look around (touch: the view eases back when let go) |

**Touch (0.5.3, `touch.js`):** see "Phones" under Settings.

**Docking** (`scene.js`): ask for clearance within 10 km (a pad is assigned), then fly through the dock mouth on
the port's axis, nose in, under 60 m/s. At a spinning port (Trefoil, Bloom) the ship must also turn with it, within
0.08 rad/s; flight assist does that inside 8 km of the port. Without clearance, too fast, off the axis or not
turning with the port, the mouth turns you away (and hitting it hard hurts). The port's parts are solid, its ring
and spokes turning, and collisions damage modules by how hard they are.

### Regions

Distances are ellipsoidal radius from the centre. **Galactic north** is the short axis, the pole.
- **The Core** (inside 30 pc): stars a few thousand AU apart, constant close passes, the black hole. The endgame:
  the richest resources and the most ruins, from an earlier era when the centre may have been calmer. The most
  dangerous flying.
- **The Glow** (30–450 pc): dense and metal-rich, sterile at its heart (inside about 160 pc). Many white dwarfs and old giants, rich mining,
  little law. Criminal syndicates and prospectors, and one cluster against the odds: the Hearth, at 60 pc.
- **The Inner Reach** (450–1,000 pc): quiet enough for life, still busy. Prospectors' claims, frontier, and one
  cluster (a Reach, at 812 pc).
- **The Middle Reach** (1,000–2,000 pc): quiet, living worlds. Three clusters (the North and two Reaches).
  Elsewhere, wide open: nomads, ruins, unclaimed living worlds.
- **The Outer Clouds** (beyond 2,000 pc): a thin halo of old stars, 2 to 3.5 pc apart. Nomad fleets, deep
  ruins, the loneliest flying, and the Rim cluster at 2,157 pc.

### Exploration

`apps/rudolf-rifthelm/www/explore.js` (13 checks in `tests/rifthelm_explore_t.js`).

- **The sweep:** arriving in a system, the sensors sweep it for 8 s and chart it: the star and every planet's type.
- **Surveys:** fly within 6 radii of a targeted planet for 12 s to survey it: gravity, temperature, atmosphere,
  Earth similarity (ESI), resources, life and ruins. The target panel shows the progress, then the findings.
  Both need working sensors and power.
- **First discoveries:** the great powers have charted their own claimed and contested space, and every system with
  a port. Elsewhere the first survey is yours, and so is any ruin away from a port, even in claimed space. A living
  world or a ruin you found first can be named (2 to 24 letters, digits, spaces, apostrophes and hyphens) at any
  port's Universal Cartographics; the name shows wherever the planet does.
- **Selling data:** Universal Cartographics buys each chart and survey once, in the port's coin (in SU through free
  traders at contested ports, at their 8% cut). A system chart is 40 SU. A survey pays by type, from 90 SU (barren)
  to 900 SU (forest and terra worlds), times (1 + ESI). Life adds 1,500 SU, ruins 6,000 SU, and a first discovery
  pays 2.5 times. Selling pleases the port's holder a little.
- **Ruins** (about one system in 330): coming within 25 radii of a ruin's world wakes its old defences, two to four
  sentinels that attack anyone. Surveying a ruin turns up a cache: two to four canisters of Artefacts drift up, to
  scoop through the hatch.
- **Contracts:** a port's cartographers offer surveys of worlds in nearby systems you haven't charted (within
  8 pc), and now and then a ruin rumoured within 20 pc. Each is due in 20 days, paid in their coin, and they count
  towards the three missions you can hold.
- **Bodies found (0.9.13, the orrery's data):** a system with a nav beacon (any port) is found whole when charted;
  a wild one body by body, by the cartographic sensor's reach (C 40 AU, B 80 AU, A everything), by flying within
  that reach, or by a long sweep (30 s holding still, twice as far). See
  [plan-rifthelm-carriers.md](plan-rifthelm-carriers.md), Part 1.
- The star map says which systems you've charted, and which unclaimed ones are uncharted.
- The record is in the save (charts, surveys, what's sold, names).

### Trade

- **Goods:** the WOS resource set (iron, copper, coal, lead, titanium, uranium, jade, gold, diamond, beryllium,
  aluminium), plus refined and manufactured goods, food from living worlds, and artefacts from ruins.
- **Prices:** set by supply and demand per faction and station. Metals are cheap in the Glow and dear in the
  Middle Reach; food is the reverse. Each great power prices in its own currency (see "Money"). Distance and danger make the margins.

### Combat

`apps/rudolf-rifthelm/www/combat.js` (15 checks in `tests/rifthelm_combat_t.js`) and `encounters.js` (14 checks in
`tests/rifthelm_encounters_t.js`).

- **Weapons,** one per hardpoint, by size, fixed forward with a 5° gimbal (capital ships' are turrets):

  | Size | Weapon | Damage × rate | Speed, range | Notes |
  |---|---|---|---|---|
  | Small | Pulse laser | 1.2 × 6/s | 4 km/s, 2.5 km | heat; 1.2× against shields, 0.7× against hulls |
  | Medium | Mass driver | 4.5 × 2/s | 1.5 km/s, 3 km | 150 rounds; 0.6× shields, 1.3× hulls; and a pylon of 4 missiles |
  | Large | Heavy laser | 9 × 1.5/s | 3.5 km/s, 4 km | heat |
  | Huge | Torpedo rack | 150 × 0.2/s | 0.4 km/s, homing | 8 torpedoes, launched with the missiles |
  | (pylon) | Missile | 30 | 0.6 km/s, homing | needs a lock: the target 2 s inside a 15° cone |

  Tuned so a duel between fighters lasts about a minute. (0.5.4) Each weapon is **energy** (the lasers), **ballistic**
  (the gatlings, torpedoes and missiles) or **hybrid** (the mass driver and the Marshals' disruptor, energy-driven
  rounds): ballistic weapons make no heat at all, energy and hybrid ones do (`combat.js`'s `type` and `shotHeat`).
  Lasers heat the ship: past full the guns lock until it
  falls to 60%, and staying past 115% cooks the modules. Six **flares**: each decoys a missile chasing you with a
  70% chance.
- **Shields and hull:** hits meet the shields first; they come back over 15 s after 2.5 s without a hit, if the
  shield generator and power plant work. What gets through hits the hull, and 60% of it lands on the modules. At no
  hull the ship is lost. The hull's health and the magazines carry over between flights; ports repair and restock.
- **AI pilots** fly the same flight model with flight assist, through the same controls: attack (lead the target,
  roll into the turn, match its speed near 600 m, fire when the nose is on), jink when hit, break off when too close,
  flee when badly hurt (pirates at 30% hull, navies at 15%; traders always), patrol, trade, or hold station
  (flagships, with turrets).
- **Who you meet** on arriving in a system, drawn from the star, the day and the visit:
  - a port's patrol of its own navy (more at a capital) and some traders;
  - pirates: 50% of arrivals in unclaimed space, 45% on the fronts, 18% in claimed space, 4% at capitals, and 90%
    where a criminal gang's dreadnought lies that season;
  - war wings of both sides in contested systems where the fighting is (and sometimes elsewhere on the front),
    which fight each other;
  - small factions' fleet carriers and dreadnoughts, where they are that season;
  - what your war missions bring: three enemy ships to destroy, or a depot and its guard.
- **Who shoots:** pirates attack anyone not Allied with their gang; a power's ships attack its enemies (Unfriendly
  pilots, and pilots commissioned against it); patrols attack the wanted; anyone attacks who's been shot at, and
  their wing with them. Firing on a ship that wasn't hostile is a crime.
- **What it costs:** a pirate's death pays a bounty of 1% of its value in the local currency and pleases the space's
  owner (the gang minds). Killing anyone else angers their faction and, if they never shot first, puts a bounty on
  you, and a wanted pilot can't dock where the patrol is. In a contested system, killing a side's ships counts as war
  effort for the other.
- **Controls:** L or the left mouse button fires; K launches a missile at a locked target; B drops a flare; U
  targets the nearest hostile. A gamepad's RT fires and LT launches (the right stick's other axis is now the
  throttle); touch has FIRE, MSL, FLARE and HOSTILE buttons.
- **The HUD:** the scanner (ships within 8 km, hostile red, friendly green, civilian grey, missiles white, on
  stalks above and below your plane; gone with the sensors), shields, hull and heat with rounds, missiles and
  flares, red brackets and a lead pip on a hostile target, its shields and hull, the missile lock closing in, a red
  edge when you're hit, and a MISSILE warning.
- Hostile ships within 5 km hold you out of cruise.
- **Old defences around ruins:** sentinels (see "Exploration").

### Cargo hatch and canisters

`apps/rudolf-rifthelm/www/canisters.js`, with the trim in `flight.js` (11 checks in `tests/rifthelm_canisters_t.js`).

- **Canisters:** goods loose in space are cargo canisters, one tonne of one good each, drifting and tumbling. They
  break up after 15 minutes. Wrecks leave them: a trader 3 to 8 (mostly one good, up to half its hold), a pirate up
  to 3, a navy ship sometimes a tonne of Munitions, a depot 4 to 8 tonnes of Munitions. They show on the scanner and
  can be targeted.
- **The hatch:** every ship with a hold has a cargo hatch on its belly, opened and shut by the pilot (I, or HATCH on
  touch). Open, the ship drops into its **scooping trim**:
  - the hatch's drag slows the ship (it loses 63% of its speed in 1.5 s, flight assist or not);
  - flight assist holds it to 12% of top speed (pushing against the drag, so the set speed is the speed);
  - the stick turns at 40% of its rates, for fine work.
  A canister that drifts into the hatch at under 20 m/s relative to the ship comes aboard if the hold has room.
  Scooped goods cost nothing, so they lower the hold's average price. The hatch shuts itself for cruise and jumps.
- **In combat** it's the hatch that takes hits, not the hold. A broken hatch is stuck open: the ship stays in its
  scooping trim, it can't scoop (the mechanism is wrecked), and the hold spills a tonne every 8 s, the commonest good
  first, as canisters drifting off behind. Ports repair it.

### Outfitting

`apps/rudolf-rifthelm/www/outfit.js` (21 checks in `tests/rifthelm_outfit_t.js`). A ship is its hull plus its modules, in
four categories; its hold, shields, hull, jump range, fuel, speed and guns come from them.

- **Core modules**, one each, sized to the hull (XS 1 … Capital 6) and graded C (stock), B or A: power plant,
  thrusters, manoeuvring thrusters, hyperdrive (on hulls with a drive), life support, fuel tank (B holds 45% more,
  A 90%) and canopy (reinforced canopies take more punishment).
- **Internal modules** in the hull's internal slots (three on an XS to seven on a capital ship, sizes 1–8; hulls
  built for holds get every bay a size bigger): cargo racks (2.5 t at size 1, four times more each size up),
  shield generators, armour plating, refineries (for mining), relay boosters (+0.35 pc a size, more by grade), and
  two alien modules no outfitter sells: alien relay boosters (+1.5 pc a size) and the alien dimensional phaser
  (size 3, for wormholes). They're built from blueprints (see "Alien blueprints").
- **External modules** on the hardpoints (small, medium, large, huge; a module fits its size or bigger): pulse
  lasers, mass drivers, missile racks (four missiles each), heavy lasers, torpedo racks, mining lasers and tractor
  beams.
- **Utility mounts** (two on an XS to eight on a capital ship): active scanners (warrant, manifest, resource) and
  passive sensors (nav beacon receiver, cartographic sensor, linguistic decoder).
- **Power:** each module draws power; the plant must cover the total, or the fit is refused.
- **Stock loadouts** match the hull's figures: its shields exactly, its hold as near as the racks allow, its guns
  (small pulse lasers, medium mass drivers with the last of two or more a missile rack, large heavy lasers, huge
  torpedo racks), and utility of a nav receiver, a cartographic sensor and, on warships, a warrant scanner.
- **The market:** outposts sell sizes up to 3 (racks 4) in grades C and B; lanterns and blooms to size 5 in all
  grades; halos everything. Prices rise 2.4 times a size and 2.6 / 6.5 times for grades B / A. A module taken out
  goes to storage (any port) or sells for 80%; modules beyond stock add 80% of their price when trading in a ship.
- **Nav beacons:** every system with a port has one, near its main planet on the sunward side. With a working nav
  beacon receiver, a hyperspace jump comes out at the beacon and takes the system's data (charted at once). Without
  one, or with the sensors down, or in a system with no port, you come out near the main star, a safe way off.
- **The cartographic sensor** charts wild systems (the 8 s sweep) and surveys planets; without it you can do
  neither (populated systems still chart from their beacon).
- **Scanners:** a warrant or manifest scanner reads a targeted ship within 3 km in 3 s. A warrant scan shows its
  bounties; killing a wanted ship is no crime, and its warrant pays only if you scanned it (on pirates, a scan adds
  half again from other jurisdictions). A manifest scan shows its cargo, which its wreck leaves. The resource
  scanner reads asteroids (see "Mining").
- **Languages:** each great power's species speaks its own language; small factions speak their species' (mixed
  crews speak trade pidgin, which everyone knows). A linguistic decoder holds 2, 4 or 8 languages by grade (2,500
  SU each to load). Untranslated, a faction's comms are garbled (the docking computer still gets the pad), and its
  ports' market, contracts, yards, outfitting, cartographics, colonial office, repairs and restocking are closed;
  fuel is still sold.
- Saves keep the fit (checked against the hull; a bad one falls back to stock) and the storage.

### Black holes are wormholes

Tested in `tests/rifthelm_wormholes_t.js` (16 checks, with the safety and blueprints).

- A black hole (about 0.1% of stars) is a body with its horizon (2.95 km a
  sun), drawn as a dark disc in a ring of glowing accretion.
- It's a **wormhole**: a ship with an **alien dimensional phaser** fitted (and powered) can target it and press J
  within 2,500 km; after an 8 s charge it phases through to a random star anywhere the galaxy has stars, drawn by
  the galaxy's own density, so most often towards the centre, sometimes far out. You come out near that star
  (wormholes have no nav beacons), a day later, with no route. Without a phaser the wormhole is closed.
- The galaxy's central black hole, **the Maw**, is a wormhole of its own: it leads only to the Rift (below).

### Proximity safety

The ship won't go dangerously close: it holds 2,000 km off a black hole (three horizon radii off the Maw), 1.6 radii off a star, and at the top of a
world's atmosphere (1.12 radii); at an airless world it stops 300 m above the surface. No landing yet: surface
ports and outposts come later. (Before this, flying into a planet or star lost the ship.)

### Alien blueprints, the artifact broker and recycling

(Since 2026-12-29 the artificer makes these, at main ports of technology level 3 and over, and the broker keeps the finds:
[plan-rifthelm-crafting.md](plan-rifthelm-crafting.md), which has the recipes as they are now.)

- Surveying a ruin sometimes turns up a **blueprint**: an alien relay booster (30%, size 2 to 4) or an alien
  dimensional phaser (15%). Blueprints are materials, kept with the ship's records.
- An **artifact broker** (a station contact, on Contacts, at lanterns, blooms and halos) builds the module from a
  blueprint plus goods from the hold and a fee: a relay booster takes 3 t of Artefacts, 2 t of Beryllium and 1 t of
  Electronics a size, and 60,000 SU a size; a phaser 12 t of Artefacts, 6 t of Uranium, 2 t of Diamond, 4 t of
  Electronics and 250,000 SU. The **blueprint is used up** in the build; the module goes to storage.
- **Recycling** (at the outfitter, from storage) breaks any module into materials for the hold: an alien module
  gives its blueprint back with half its recipe's goods; others give metals and electronics by category, size and
  grade. Each station recycles **3 modules in any 7 days**.

### The Rift

Tested in `tests/rifthelm_rift_t.js` (35 checks). End-game play, beyond the Maw.

- **The Maw** is the black hole at the galaxy's centre: about 2,500 suns (0.2.0, scaled with the galaxy; five million
  before), its horizon about 7,400 km across. It's on the
  map and the route planner like any star (id `heart`), though no power holds it and it has no port or worlds.
  The ship's safety holds three horizon radii off it (any black hole: 2,000 km, or three radii if that's more), and
  a phaser works within 1.25 times that. Riftborn slip through to this side now and then (half of visits).
- With a **dimensional phaser**, J at the Maw crosses into **the Rift**, and J at the Rift's own Maw crosses home.
  Other black holes in the Rift are wormholes to random Rift stars.
- **The galaxy upside down.** Every Rift star is a normal star turned over (its height above the galactic plane
  the other way), the same in class, mass and age, its name written backwards (Kaveth becomes Htevak); its id is
  the normal one after `R:`. Its worlds are drawn afresh, so they're its own. Nothing lives on any of them (until 2026-12-27: its habitable
  worlds are living worlds or Wastelands now, [plan-rifthelm-ultra-worlds.md](plan-rifthelm-ultra-worlds.md), Part 9).
- **Its riches.** Rocky worlds hold **nullite** (40%) and **voidglass** (15%); gas giants **aetherium** (50%). Its
  rings and belts carry the same ores as well as the usual. In about one system in ten with a rocky world lie
  **Precursor ruins**, guarded by Precursor guardians (Riftborn-strong). Surveying one yields **Precursor relics**
  and, more often than not, a **Precursor blueprint**. Rift charts and surveys sell for twice as much, and a
  Precursor ruin's survey for three times a ruin's.
  | Good | Base value (SU) |
  |---|---|
  | Nullite | 180 |
  | Voidglass | 320 |
  | Aetherium | 260 |
  | Precursor relics | 1,500 |
  This side of the Maw, every market buys them at a premium (+25%) and none sells them.
- **No powers, no lanes.** Nobody holds anything there and there are no lanes. The only ports are **Precursor
  anchorages**, independent of every power (0.2.0): one at the Maw, the way home, and about 1,600 more spread
  loosely and far apart through the Rift. They offer fuel, repairs and trade in SU, pay half for the Rift's goods,
  and build nothing (no shipyard). Any other haven is a player's own: an **independent colony**, filed at a Rift
  anchorage (no power sponsors anything there; nothing can be built at the Maw).
- **The Riftborn** crew every ship there. They fly copies of the living's warships and pirate hulls (up to L; up
  to XL at the Maw) with three times the hull and shields, 2.2 times the damage and 15% more speed and agility.
  They attack everyone, never flee, and their wrecks drop the Rift's goods (8% chance of a relic).
- **Precursor work** is stronger than anything sold. Grade **P** (×1.6, against A's ×1.3) comes in:
  - core: power plants, thrusters, manoeuvring thrusters, hyperdrives;
  - internal: shields, armour, relay boosters;
  - external: two weapons, the **needle** (small, 3 dmg × 6/s, runs cool) and the **lance** (large, 26 dmg ×
    1.5/s).

  A Precursor ruin's survey gives a hull blueprint 10% of the time, a weapon 15% and a module 45%. An artifact
  broker builds them on this side.

  | Blueprint | Recipe |
  |---|---|
  | Module | Precursor relics, nullite, voidglass (and aetherium for lances and hyperdrives) from the Rift; titanium and electronics from this side; 120,000 SU a size |
  | Hull | Relics, all three Rift ores, titanium, electronics and diamonds; half the hull's value |

  Further rules:
  - A core module is made at the size of the hull you're flying.
  - A hull takes your ship in part-exchange.
  - Recycling Precursor work gives its blueprint back.
- **Precursor hulls**, sold only by the yards of the Rift's Wasteland systems and very dear (2026-12-28), named (like their makers) for the oldest extinct things. Each beats every stock
  hull of its size:

  | Hull | Size | Role |
  |---|---|---|
  | Opabinia | S | scout |
  | Anomalocaris | M | hunter |
  | Dunkleosteus | L | warship |
  | Arthropleura | XL | freighter |

- Saves keep the Rift star you're at, Precursor blueprints and hulls, and the day of your first crossing.

### Mining

`apps/rudolf-rifthelm/www/mining.js` (16 checks in `tests/rifthelm_mining_t.js`).

- **Fields:** every ringed planet's rings (stone or ice), and asteroid belts: none in about a third of systems, one
  or two in the rest, in the gaps between the planets' orbits (rocky, or metallic around metal-rich stars). Each
  field has a **mining site**, a target to cruise to and drop out at.
- **Asteroids:** at a site, 64 asteroids (30 to 240 m across) in a flattened swarm 15 km wide, the same every visit.
  Each holds two or three goods by its field (stone rings: iron, copper, coal, lead, aluminium, a little titanium,
  jade and diamond; ice rings: water, beryllium, some coal and uranium; rocky belts: base metals and some uranium
  and jade; metallic belts: iron, titanium, aluminium, copper, with gold, uranium and diamond) and a yield of 5 to
  80 t. What's mined is kept in the save. Asteroids are solid: hitting one at speed hurts.
- **Mining lasers** (small external modules, fired with the guns, 600 m): every sixth hit breaks off a chunk of ore
  (0.25–0.6 t of one of its goods), drifting back towards the miner. Other weapons just stop at the rock.
- **The resource scanner** (utility) reads a targeted asteroid within 3 km in 3 s: its goods in proportion and the
  tonnes left. Without one, it's "composition unknown".
- **The refinery** (internal; 2 bins plus 1 a size): ore scooped through the hatch goes into a bin per good; each
  full tonne goes to the hold. No refinery, no ore aboard. When every bin is in use a new good is refused; bins can
  be emptied on the starport's Status screen.
- **Tractor beams** (small external modules) pull canisters and ore within 600 m to an open hatch, fast far out and
  slowing to scooping speed at the hatch.
- **Stock miners** (the Glyptodon, Megatherium, Mammoth and Deinotherium) come with a mining laser, a tractor beam where there's a
  second small hardpoint, a refinery, and a resource scanner where there's a mount for it.

### Modules and damage

Every ship carries the same core modules, each with its own health pool, shown on the **internal-systems HUD**
(`apps/rudolf-rifthelm/www/modules.js`, 15 checks in `tests/rifthelm_modules_t.js`). A pool is a share of the hull's
points (at least 10), and a hit lands on a module in proportion to its size. A module at zero health is
**inoperable** until it's repaired at a station (or by a repair tender).

| Module | Share of hull | When it's inoperable |
|---|---|---|
| **Power plant** (critical) | 16% | Everything powered goes dark: no thrust, no turning, no jump, no shields. The ship drifts. |
| **Engines** (critical) | 14% | No main drive. The RCS can still push, at strafe speed. |
| **Hyperspace drive** (critical) | 12% | No jumps. |
| Canopy | 6% | The pilot feels g-forces (below). |
| RCS thrusters | 8% | No strafing or braking, and flight assist can't hold the path: turns at speed slide. |
| ACS thrusters | 8% | No turning; a spin already going can't be stopped, even with flight assist. |
| Shield generator | 10% | No shields: they take no hits and don't come back. |
| Life support | 8% | (Later: a clock before the pilot passes out.) |
| Sensors | 6% | No scanner. |
| Weapons (armed ships) | 6% | The guns and missiles don't fire. |
| Cargo hatch (ships with a hold) | 6% | Jammed open: the ship is held to its scooping trim, can't scoop, and the hold spills a tonne every 8 s (see "Cargo hatch and canisters"). |

So a Dodo's canopy has 10 points and its engines 13; a Thylacine's 10 and 18; a Hydra's 6,480 and 15,120.

**G-forces.** The canopy is more than glass: while it holds, its field takes the g-forces and the pilot feels
none, which is why fighters can turn at up to 39 g (see "Flight"). Once the canopy breaks, the pilot feels everything
the thrusters do (`gForce`), and above 4 g strain builds (`apps/rudolf-rifthelm/www/pilot.js`, 10 checks in
`tests/rifthelm_pilot_t.js`):
1. **The view blurs.**
2. **It goes dark from the edges inward.**
3. **The pilot blacks out.** The steering, throttle and every other control stop answering: the stick goes
   neutral and the throttle stays where it was. With flight assist on, the ship stops turning and flies straight
   on at that speed; with it off, it keeps tumbling and thrusting.
4. **The pilot comes round** once the g has eased off and they've been out at least 4 s, waking groggy: blurred,
   dark at the edges, clearing over a couple of seconds.

How fast strain builds depends on how hard the pull is: (felt g − 4) / 16 per second, so 8 g blacks a pilot out
in 4 s, 12 g in 2 s and 20 g in 1 s. Below 4 g the strain falls by 0.15 a second. For example, a Thylacine with a
broken canopy pulling full pitch at 128 m/s (25 g) blurs at 0.3 s, darkens at 0.5 s and blacks out at 1.0 s;
the pilot wakes at 5.0 s and sees clearly again at 7 s. At 48 m/s (9 g) a pilot who lets go after 2.5 s gets
the blur and dark edges but stays awake. Repair the canopy and the protection comes back. These are starting
values for playtests.

**The alert.** When a module breaks, the HUD shows it at once:
- **Top left:** a screen with the ship's 2D side profile, the broken module flashing on it.
- **Below it:** a textbox in the style of a command console: `> CANOPY INOPERABLE`.
- **The icon:** an `!` in a triangle. **Orange** for most modules; **red** for the critical ones (power plant,
  engines, hyperspace drive).
- With several modules down, critical alerts come first. The mockup is on the design canvas ("Ship HUD").

### Factions

See "Factions, wars and money" below.

### Saves

Only the player's own changes are saved: ship, cargo, credits, reputation, discoveries and names, visited systems,
and market drift. The galaxy is rebuilt from the model every time. (0.5.5) The changes are kept in two parts: the
galaxy's (shared by up to six pilots) and each pilot's; see [plan-rifthelm-pilots.md](plan-rifthelm-pilots.md). Saves go through rudolfd with export and import,
like every Library game.

**Planned:** six pilots in one galaxy shared by them, difficulty, Hardcore, the Contraband Merchant, the Precursor
cloaking device and co-op for four: [plan-rifthelm-pilots.md](plan-rifthelm-pilots.md).

## Factions, wars and money

The model is in `apps/rudolf-rifthelm/www/factions.js`, `economy.js`, `reputation.js` and `ships.js` (51 checks in
`tests/rifthelm_factions_t.js`, 15 in `tests/rifthelm_ships_t.js`). The viewer's first panel shows each
cluster in 3D.

### The great powers: two clusters

**0.2.0:** 12 great powers in **two clusters** of six, the North and the Hearth, each holding **250–400 systems**.
Counted by sampling they hold about 3,000 systems and contest about 1,000 more, about 0.1% of the galaxy. The North
is 119 pc out (stars there about 1.4 pc apart), the Hearth 5.6 pc from the centre; they are 82 pc apart, with one
long lane between them. Claims are about 9–14 pc across in the North and 0.6 pc in the Hearth. Six per cluster is
the fewest the alliance rules allow: every power needs at least two allies and two enemies in its own cluster. The
rest of this section describes the 0.1 galaxy (46 powers, six clusters, 8,000–14,000 systems each); the rules are
the same, the numbers are smaller.

- **How many (0.1):** 46 great powers in **six clusters** of six to eight (at least six per cluster, `MIN_CIVS`). That
  agrees with the Drake equation's ≈ 43. All are interstellar.
- **Why clusters:** in the lore, each cluster is a shared cradle. Its peoples arose within a few dozen parsecs of
  each other, which is why they met, traded and went to war. Between the clusters lie hundreds of parsecs of space
  where nobody lives: nomads, ruins, prospectors, criminals and the unexplored.
- **Where the clusters are:**
  - **the North:** around the North Point, straight up the pole, 1,500 pc out. This is the northern Middle Reach,
    midway between the Core and the Outer Clouds.
  - **the Hearth:** 60 pc from the centre, just outside the Core (which ends at 30 pc). It sits in the crowded,
    harsh Glow, where stars are about 14,000 AU apart.
  - **the Rim:** 2,157 pc out in the Outer Clouds. Stars there are about 2.3 pc apart: within reach of most jump
    drives, and the powers' relay lanes cover their own space.
  - **three Reaches:** 812, 1,556 and 1,645 pc out.
  - A seeded search placed them so the distances between clusters are as even as the Hearth and the Rim allow:
    677–1,714 pc, varying by about 22%.
- **How much they hold:** each power's space is sized by its **systems**: 8,000–14,000 by its age, not a
  distance. So territories are a couple of parsecs across in the Hearth, and tens of parsecs at the Rim.
  - A power on the outside of its cluster would otherwise sprawl into the empty side, so claims are re-sized until
    each power's space comes to its count.
  - A power with fewer than two neighbours to fight aims for a fifth more each round until it has them (today none
    needs it).
  - Counted by sampling, the 46 powers hold about **392,000 systems** and contest **129,000** more: **521,000 in
    all**, 0.007% of the galaxy's 7.9 billion. Each power has 8,543–13,995.
- **Homes:** each power is a **species** of its own. Its home is a real star, one a player can fly to, on a living
  world with ESI ≥ 0.75. There's a fallback where life is too hard: a water world that held on, or a rocky world
  with air (a people who built their own shelter). Today every home found a living world, even in the Hearth.
  - Homes sit at least 0.85 claims apart, within about 1.6 claims of their cluster's centre, so neighbours' claims
    meet.
  - Some chance in the pick makes the homes differ: 0.5 g to 1.4 g, 6 °C to 46 °C in the North alone.
- **What a home shapes:**
  - its world's gravity sets ship build (heavy, balanced or light);
  - its sun sets senses (infrared under red and orange suns, ultraviolet under hot ones);
  - a seeded military and economy set strength.
- **Space:** each power's claim is strongest at home and fades to nothing at the edge. Every point belongs to **one
  power at most**: the strongest claim there. Borders never overlap, allies' included. Borders are surfaces in three
  dimensions.
- **Contested space: a quarter of each power, along its enemy borders.** Exactly 25% of each power's systems are
  contested: the systems on its side of its borders with its enemies, from the border inward.
  - **Measuring depth from the border:** for each point in a power's space, the model takes its strongest rival in
    the cluster, counting that rival's pull even beyond its reach. If the rival is an enemy, the point's depth is
    how far it lies from the surface where the two would be equal.
  - **Each side has its own depth,** solved by bisection (on a fixed, star-weighted sample of the cluster) so that
    side's power comes to 25%.
  - **The contested systems are the contested region:** a war's zone is its two sides' contested systems together.
  - **No zone outgrows its fighters:** no zone holds more systems than either power fighting over it holds outright.
    A zone that would is trimmed on its larger side, and that power's depth is solved again with its other borders.
  - The result: all 46 powers at 25% (21–29% in an independent recount), and no zone over its cap.

| Cluster | Where | Stars per pc³ | Powers | Homes span | Wars | Systems held | Contested | Contested share |
|---|---|---|---|---|---|---|---|---|
| **North** | 1500 pc out, 90° N | 0.056 | 8 | 97 pc | 13 | 67,258 | 21,865 | 25% |
| **Hearth** | 60 pc out, 9° N | 5.7e+2 | 8 | 4.5 pc | 11 | 67,251 | 21,862 | 25% |
| **Rim** | 2157 pc out, 42° N | 0.014 | 8 | 171 pc | 11 | 65,698 | 21,505 | 25% |
| **Ulensenilon Reach** | 812 pc out, 33° S | 0.516 | 8 | 55 pc | 11 | 74,687 | 24,768 | 25% |
| **Gemenveo Reach** | 1645 pc out, 18° N | 0.040 | 8 | 134 pc | 13 | 65,454 | 22,590 | 26% |
| **Draulon Reach** | 1556 pc out, 17° N | 0.049 | 6 | 92 pc | 9 | 51,752 | 16,782 | 24% |
| **All six** | | | 46 | | 68 | **392,099** | **129,372** | **25%** |

The North's powers, as the model makes them today (names and numbers come from the seed):

| Power | Species | Home | Currency, coins per SU (day 0) | Allies | Enemies |
|---|---|---|---|---|---|
| Roarvorum Compact | Roarvorumese (light, ultraviolet) | Terra, 0.49 g, 13 °C | roarvorum mark (ROA), 5.50 | Gemiagemaeth Theocracy, Torakaiax Concord | Othumfaax Throne, Astutis Concord, Junenk Throne, Mariaishath Throne, Nyefaorlon Theocracy |
| Othumfaax Throne | Othumfaaxen (heavy, infrared) | Forest, 1.36 g, 43 °C | othumfaax crown (OTH), 3.58 | Junenk Throne, Mariaishath Throne, Nyefaorlon Theocracy | Roarvorum Compact, Gemiagemaeth Theocracy, Astutis Concord, Torakaiax Concord |
| Gemiagemaeth Theocracy | Gemiagemaethese (heavy, visible) | Terra, 1.21 g, 6 °C | gemiagemaeth bead (GEM), 1.41 | Roarvorum Compact, Junenk Throne, Torakaiax Concord, Mariaishath Throne, Nyefaorlon Theocracy | Othumfaax Throne, Astutis Concord |
| Astutis Concord | Astutisians (balanced, infrared) | EarthLike, 1.13 g, 22 °C | astutis sol (AST), 9.32 | Junenk Throne, Torakaiax Concord, Mariaishath Throne | Roarvorum Compact, Othumfaax Throne, Gemiagemaeth Theocracy, Nyefaorlon Theocracy |
| Junenk Throne | Junenkari (light, infrared) | EarthLike, 0.67 g, 24 °C | junenk shard (JUN), 0.57 | Othumfaax Throne, Gemiagemaeth Theocracy, Astutis Concord | Roarvorum Compact, Torakaiax Concord, Mariaishath Throne |
| Torakaiax Concord | Torakaiaxese (balanced, infrared) | EarthLike, 0.90 g, 46 °C | torakaiax talent (TOR), 5.98 | Roarvorum Compact, Gemiagemaeth Theocracy, Astutis Concord, Nyefaorlon Theocracy | Othumfaax Throne, Junenk Throne, Mariaishath Throne |
| Mariaishath Throne | Mariaishathen (balanced, infrared) | EarthLike, 1.03 g, 6 °C | mariaishath sol (MAR), 8.48 | Othumfaax Throne, Gemiagemaeth Theocracy, Astutis Concord, Nyefaorlon Theocracy | Roarvorum Compact, Junenk Throne, Torakaiax Concord |
| Nyefaorlon Theocracy | Nyefaorlonese (balanced, infrared) | EarthLike, 0.83 g, 9 °C | nyefaorlon ingot (NYE), 12.39 | Othumfaax Throne, Gemiagemaeth Theocracy, Torakaiax Concord, Mariaishath Throne | Roarvorum Compact, Astutis Concord |

### Alliances and enmities

- **The rule:** every great power has **at least two allies and at least two enemies** among the others.
- **Enemies must share a border:** at least 15% of the surface where their claims are equal must be theirs alone,
  not buried inside a third power's space.
- **How the arrangement is chosen:** the model searches the possible arrangements in seeded order. It keeps the one
  that meets the rules with the longest borders between enemies and the widest spread between allies.
- **When geography won't fit:** a power with too few neighbours to fight reaches further (its claim grows) until
  the rules can be met. This keeps working if the galaxy changes.
- **Within each cluster:** alliances and wars are among a cluster's own powers. Powers in different clusters are
  too far apart to be allies or enemies; they are neutral.
- **Today:** 68 wars among 46 powers (9 to 13 per cluster); each power has two or more allies and two or more
  enemies.

### Wars: front lines

- **The front:** each pair of enemies is at war over the contested zone between them: hundreds to thousands of
  systems. **24 key systems** with planets, drawn from across the zone in three dimensions, carry the war.
  **Every other contested system goes with its nearest key system:** it's held by whoever holds that key system,
  and fought over while that is. So the map and the markets agree across the whole zone. Each system is linked to its nearest neighbours in the zone. Each has a
  **depth** across the zone, from 0 at one side's rear to 1 at the other's. The fifth of systems nearest each side
  touch that side's own space: its **rear**.
- **Control:** each system's control runs from −1 to +1 (one side to the other). Its sign says who holds it; under
  0.3 either way, it's being fought over.
- **Claims chain from the rear:** a side can take a system only from its rear, or from a system next to it that the
  side holds and supplies. Effort against a system out of reach can wear it down but never take it.
- **Supply and cut-off claims:** a held system is **supplied** while a chain of systems held by the same side runs
  back to its rear. A **cut-off** system is logistically isolated: it defends at a third of its strength, and
  attacks on it count three times. It wears away by 0.18 a season, while supplied systems dig in (up to 0.7).
- **The depth multiplier:** pushing past the middle of the zone towards the enemy's rear gets harder and harder.
  An attacker's push is multiplied by (1 − q)³, where q runs from 0 at the middle to 1 at the enemy's rear. That's
  full strength to the middle, about 1/8 three quarters of the way across, and almost nothing at the far edge. **No
  side loses all of its contested space.**
  - In the checks, one player threw 500 points of effort at every enemy system, every season, for 100 seasons. The
    losing side still kept its rearmost systems.
- **The seasons (natural development):** a season is 30 game days. Each season:
  - supplied systems dig in and cut-off ones wear away;
  - then either a truce (about one season in ten), or one side's offensive (the stronger military more often) on
    1–3 enemy systems it can reach, cut-off ones first.
  - So the front moves for as long as the game runs, both ways. Over 30,000 game days no front collapsed: every
    side kept at least two systems.
- **Players move the front.** Every war mission and every kill in a contested system is kept in the save as dated
  war effort. The front plays it through in the season it happened, under the same rules: chains, supply, depth.
  - **War missions** come from each power's stations:
    - attacks on enemy systems it can reach: recon (+5), blockade (+10), strike (+14), sabotage (+16). Attacks on
      cut-off systems count half again and pay 30% more.
    - defence of its own systems that are being fought over or cut off: supply runs (+6), escorts (+9), holding the
      line (+12).
    - Missions pay in the issuer's currency.
  - **Fighting directly:** each enemy ship destroyed in a contested system adds +3 for the player's side.
  - **A commission** (Friendly or better, and not with that power's enemy) doubles the player's effort for that
    side. The other side then treats the player as a combatant.
- **What a war changes:** who holds a contested system (through its nearest key system) decides its currency, its
  laws and who docks there. A front
  pays up to 60% more for munitions, medicine, fuel and food, and ships cost 40% more there.
- **Speed:** the war without players is cached season by season. Players' effort replays from the season of their
  first deed, in well under a millisecond per season.
- **Multiplayer (later, optional):** the galaxy and the wars are deterministic, so a shared front is only everyone's
  dated war effort played through the same rules. An optional online service could collect it, for a war the
  community moves. Offline, each save's war is its own.
- **Ground battles and assaults** (the owner, 2026-12-13): Flashpoint, the ground game in this app, fights the same
  wars on worlds' ground and writes its war effort into the same galaxy record. An assault on a world is fought in
  its orbit here and on its ground there at once: two capital ships over the world, fighters between them, a new
  encounter and an "orbital cover" war mission, with the ground simulated when nobody plays it
  ([plan-flashpoint.md](plan-flashpoint.md), Part 5).

### The map

The star map is **three-dimensional**. You turn it, zoom it, and move from the whole galaxy down to one system.
- Each great power's space is drawn in its colour. No two powers ever share a place.
- **Peaceful borders** between neighbours are drawn as solid surfaces.
- **Contested space** between enemies is drawn with **dashed lines**: the two edges of the zone, as dashed surfaces.
- Inside contested space, the front's systems are drawn in the colour of today's holder, linked along their supply
  chains: solid where supplied, dashed where cut off.
- The viewer's first panel (`viewer.html`) is a working version, one cluster at a time: drag to turn, wheel to
  zoom.
- **Two tabs (0.9.16):** Galaxy, and the **Orrery** (`orrery.js`): one system's stars and the bodies you have found,
  on their orbits as they stand that day, on a log scale, top-down to start and turnable. A system never visited shows
  its stars only. Tab switches; the orrery opens on the system you are in. See
  [plan-rifthelm-carriers.md](plan-rifthelm-carriers.md), Part 2. (0.9.20) A star picked in the galaxy shows in the
  orrery ("Show in orrery", or O); the controller's shoulder buttons switch the tabs and its d-pad steps through the
  bodies; Enter, Course or A plots a course to the body picked; picking it again zooms to it.

### Smaller factions

44 of them, made from the seed. Most belong to one of the great powers' species; some are mixed.

| Kind | How many | Where | How they move | Flagship |
|---|---|---|---|---|
| **Nomads** | 8 | anywhere in the Middle Reach and Outer Clouds | **nomadic:** 5–8 stops, travelling for 6 days each season, then staying | a fleet carrier (most) |
| **Criminal syndicates** | 16 | on the war fronts (60%) and in the Glow | **rotating:** a new hideout each season, from 2–5 | a dreadnought |
| **Prospector guilds** | 8 | the Glow and the Inner Reach (metal-rich) | **semi-permanent:** a claim held 3–6 seasons, then the next | a fleet carrier |
| **Free ports** | 12 | two in each cluster, between its powers | **fixed** | a station |

- **Flagships** keep their factions self-sustaining:
  - **fleet carriers** (about 1.1–2.1 km long, 12–48 ships in the hangar) carry a market, refinery, repairs, fuel
    and a shipyard;
  - **dreadnoughts** (about 1.5–2.9 km) carry repairs, fuel, a hangar, a black market and an armoury.
  - A nomad fleet's carrier *is* its home, and a syndicate's dreadnought is its moving fortress.
- **Stances:** syndicates are hostile to the great powers; nomads are friendly to their parent species; prospectors
  are sometimes friendly with a power; free ports are neutral.
- **Privateers:** some syndicates are privately backed by a great power and hostile to its enemies.
- **Money:** nomads deal in **fuel scrip**, backed by fuel. Syndicates take any currency, at a cut. Free ports
  change any currency, enemies' included.

### Ships

Forty stock designs that NPCs fly, and players can buy where a yard sells them (`apps/rudolf-rifthelm/www/ships.js`, 15
checks in `tests/rifthelm_ships_t.js`). They range from one-seat shuttles to fleet carriers and dreadnoughts.
- **Who builds them:** a great power's yards in each of the six clusters (two in the North), and three independent
  yards (Brask & Orrel Free Yards,
  the Tamsin Mining Cooperative, Greyhook Salvage Works).
- **Species:** a great power's yards build to its species' bodies. Heavy-bodied builders add 15% armour and lose
  10% agility; light ones lose 10% armour, gain 10% shields and turn 12% faster.
- **Who flies what:** every design lists its pilots (navies, pirates, traders, miners, explorers, nomads, couriers,
  passengers, prospectors, salvagers, bounty hunters, smugglers), so the game puts the right ships in the right
  places. The small factions' fleet carriers and dreadnoughts are the Leviathan, Kraken and Hydra classes.

**Price from the stats.** A ship's list value in SU is:

  120 × toughness^0.95 × √(1 + firepower/20) × (1 + cargo/250)^0.45 × (1 + 0.12 × jump)
  × (speed/200)^0.25 × (turn/40)^0.15 × 1.35^(tech − 1) × (1 + hangar/40)

- **Toughness** is hull + 1.4 × shields. **Firepower** counts hardpoints by size: small 1, medium 3, large 9, huge
  27.
- So twice the armour and shields costs nearly twice as much, each tech level costs 35% more, and range, cargo,
  speed and hangars all add.
- **Yards:** great powers' yards charge 5–15% for their name; independents sell 10% under value. The range runs
  from 90% to 115% of that.
- **In the shops:** prices are in the station's currency at the day's rate. A ship costs list price in its maker's
  own space, +10% at an ally's yard, +25% elsewhere and +40% near a front. Enemies' designs aren't sold.

The catalogue, with prices in SU and in the Roarvorum Compact's mark at home on day 0 (5.50 marks per SU):

**Names:** every ship is named for a cryptid, a hybrid beast or an animal that's died out, one word or two joined by a
hyphen, chosen for what it does: fighters and warships after predators (Thylacine, Smilodon, Tyrannosaur), haulers
after beasts of burden (Quagga, Aurochs, Woolly-Rhino), explorers after far-ranging or far-off things (Thunderbird,
Roc, Mokele-Mbembe), miners after diggers and tuskers (Glyptodon, Mammoth), pirates after things that prey in the dark
(Wendigo, Megalodon). Each keeps its first, working name as its id in saves and code.

| Ship | Size | Role | Yard | Hull / shields | Speed m/s, turn °/s | Cargo t | Jump pc | Guns S/M/L/H | Crew | Tech | Price, SU | In ROA at home |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Dodo | XS | shuttle | Brask & Orrel Free Yards | 90 / 40 | 220, 70 | 4 | 2 | 0/0/0/0 | 1 | 1 | 15 k – 20 k | 85 k – 108 k |
| Thylacine | XS | fighter | Roarvorum Compact yards | 126 / 99 | 320, 106 | 0 | – | 2/0/0/0 | 1 | 2 | 46 k – 58 k | 251 k – 321 k |
| Microraptor | XS | interceptor | Ixemos Directorate yards | 99 / 88 | 380, 123 | 0 | – | 2/0/0/0 | 1 | 3 | 53 k – 67 k | 289 k – 369 k |
| Glyptodon | XS | mining pod | Tamsin Mining Cooperative | 160 / 30 | 150, 50 | 12 | 1.5 | 1/0/0/0 | 1 | 1 | 18 k – 23 k | 98 k – 126 k |
| Jackalope | XS | racer | Ulis Concord yards | 92 / 60 | 420, 95 | 2 | 3 | 0/0/0/0 | 1 | 3 | 54 k – 68 k | 295 k – 376 k |
| Terror-Bird | XS | bomber | Mariajunumos Republic yards | 180 / 110 | 240, 67 | 0 | – | 0/1/0/0 | 2 | 2 | 48 k – 61 k | 263 k – 336 k |
| Mothman | XS | scout | Greyhook Salvage Works | 70 / 50 | 300, 90 | 1 | 4 | 0/0/0/0 | 1 | 2 | 27 k – 34 k | 146 k – 187 k |
| Hippocamp | XS | repair tender | Astevin Dominion yards | 150 / 70 | 200, 60 | 6 | 2 | 0/0/0/0 | 2 | 2 | 41 k – 52 k | 225 k – 288 k |
| Chupacabra | S | courier | Ixemos Directorate yards | 270 / 242 | 330, 84 | 20 | 6 | 1/0/0/0 | 2 | 3 | 217 k – 278 k | 1.2 m – 1.5 m |
| Quagga | S | light hauler | Brask & Orrel Free Yards | 380 / 150 | 210, 45 | 120 | 4 | 2/0/0/0 | 2 | 1 | 80 k – 102 k | 437 k – 559 k |
| Dire-Wolf | S | gunship | Othumfaax Throne yards | 598 / 300 | 260, 50 | 10 | 4 | 2/2/0/0 | 3 | 2 | 233 k – 298 k | 1.3 m – 1.6 m |
| Thunderbird | S | explorer | Ulis Concord yards | 379 / 260 | 250, 50 | 30 | 9 | 1/0/0/0 | 2 | 3 | 276 k – 352 k | 1.5 m – 1.9 m |
| Megatherium | S | miner | Tamsin Mining Cooperative | 480 / 180 | 170, 40 | 160 | 4 | 1/1/0/0 | 3 | 1 | 100 k – 127 k | 547 k – 699 k |
| Smilodon | S | heavy fighter | Roarvorum Compact yards | 378 / 352 | 300, 78 | 5 | 5 | 3/1/0/0 | 2 | 3 | 316 k – 403 k | 1.7 m – 2.2 m |
| Wendigo | S | raider | Greyhook Salvage Works | 400 / 250 | 310, 68 | 40 | 5 | 2/1/0/0 | 3 | 2 | 163 k – 209 k | 898 k – 1.1 m |
| Bunyip | S | stealth scout | Astevin Dominion yards | 280 / 300 | 290, 65 | 10 | 8 | 1/0/0/0 | 2 | 4 | 362 k – 463 k | 2.0 m – 2.5 m |
| Passenger-Pigeon | S | passenger shuttle | Voru Collective yards | 315 / 220 | 240, 50 | 30 | 5 | 0/0/0/0 | 2 | 2 | 135 k – 172 k | 741 k – 947 k |
| Aurochs | M | hauler | Brask & Orrel Free Yards | 1,100 / 500 | 180, 30 | 600 | 5 | 2/1/0/0 | 5 | 1 | 348 k – 445 k | 1.9 m – 2.4 m |
| Griffin | M | multirole | Mariajunumos Republic yards | 1,260 / 990 | 240, 47 | 150 | 6 | 2/2/1/0 | 6 | 3 | 1.2 m – 1.5 m | 6.5 m – 8.3 m |
| Manticore | M | corvette | Othumfaax Throne yards | 2,415 / 1,300 | 230, 34 | 60 | 6 | 3/3/1/0 | 18 | 3 | 1.7 m – 2.2 m | 9.3 m – 11.9 m |
| Roc | M | long-range explorer | Ulis Concord yards | 1,150 / 1,100 | 220, 36 | 120 | 14 | 1/1/0/0 | 5 | 4 | 1.8 m – 2.3 m | 10.0 m – 12.8 m |
| Mammoth | M | miner | Tamsin Mining Cooperative | 1,600 / 600 | 150, 28 | 700 | 5 | 2/1/0/0 | 8 | 2 | 624 k – 797 k | 3.4 m – 4.4 m |
| Ankylosaur | M | armoured trader | Voru Collective yards | 1,620 / 880 | 170, 34 | 500 | 6 | 2/2/0/0 | 7 | 2 | 981 k – 1.3 m | 5.4 m – 6.9 m |
| Hyaenodon | M | strike craft | Ixemos Directorate yards | 1,080 / 1,210 | 290, 56 | 40 | 7 | 2/3/0/0 | 6 | 4 | 1.5 m – 1.9 m | 8.3 m – 10.6 m |
| Sea-Cow | M | liner | Astevin Dominion yards | 1,300 / 1,000 | 200, 30 | 200 | 7 | 1/0/0/0 | 30 | 3 | 943 k – 1.2 m | 5.2 m – 6.6 m |
| Teratorn | M | salvager | Greyhook Salvage Works | 1,500 / 500 | 170, 32 | 450 | 5 | 2/1/0/0 | 8 | 1 | 384 k – 491 k | 2.1 m – 2.7 m |
| Basilisk | L | frigate | Roarvorum Compact yards | 4,680 / 3,520 | 190, 27 | 300 | 7 | 4/4/2/0 | 60 | 3 | 5.5 m – 7.0 m | 30.3 m – 38.7 m |
| Woolly-Rhino | L | freighter | Brask & Orrel Free Yards | 4,200 / 1,600 | 150, 18 | 3,000 | 6 | 2/2/0/0 | 20 | 1 | 2.2 m – 2.7 m | 11.8 m – 15.1 m |
| Cerberus | L | patrol cruiser | Mariajunumos Republic yards | 7,020 / 4,620 | 180, 22 | 250 | 7 | 4/4/3/0 | 90 | 3 | 7.1 m – 9.1 m | 39.1 m – 49.9 m |
| Deinotherium | L | mining refinery | Tamsin Mining Cooperative | 6,500 / 2,000 | 120, 14 | 4,000 | 5 | 2/2/1/0 | 40 | 2 | 4.5 m – 5.8 m | 24.9 m – 31.8 m |
| Mokele-Mbembe | L | deep explorer | Ulis Concord yards | 4,370 / 3,800 | 170, 18 | 600 | 20 | 2/2/0/0 | 30 | 5 | 14.0 m – 17.9 m | 76.9 m – 98.2 m |
| Megalodon | L | raider | Greyhook Salvage Works | 5,000 / 2,600 | 210, 24 | 800 | 7 | 4/3/2/0 | 45 | 2 | 3.8 m – 4.8 m | 20.8 m – 26.6 m |
| Paraceratherium | L | fuel tanker | Astevin Dominion yards | 4,500 / 1,800 | 140, 15 | 2,500 | 8 | 2/1/0/0 | 25 | 2 | 3.7 m – 4.8 m | 20.6 m – 26.3 m |
| Tyrannosaur | XL | destroyer (4 in hangar) | Othumfaax Throne yards | 20,700 / 11,000 | 160, 11 | 800 | 8 | 6/6/4/1 | 320 | 4 | 47.5 m – 60.7 m | 261.2 m – 333.8 m |
| Brontosaur | XL | bulk freighter | Brask & Orrel Free Yards | 15,000 / 5,000 | 110, 8 | 30,000 | 6 | 3/3/1/0 | 120 | 1 | 18.7 m – 23.9 m | 102.8 m – 131.4 m |
| Chimera | XL | battlecruiser (6 in hangar) | Voru Collective yards | 23,400 / 17,600 | 170, 12 | 1,000 | 8 | 6/8/5/2 | 600 | 4 | 85.1 m – 108.7 m | 467.9 m – 597.8 m |
| Elephant-Bird | XL | colony ship (2 in hangar) | Astevin Dominion yards | 20,000 / 9,000 | 100, 7 | 12,000 | 10 | 2/2/1/0 | 3,000 | 3 | 50.1 m – 64.0 m | 275.5 m – 352.0 m |
| Leviathan | Capital | fleet carrier (36 in hangar) | Brask & Orrel Free Yards | 90,000 / 40,000 | 90, 4 | 60,000 | 12 | 8/8/4/2 | 8,000 | 4 | 1.63 bn – 2.08 bn | 8.96 bn – 11.44 bn |
| Kraken | Capital | dreadnought (24 in hangar) | Roarvorum Compact yards | 144,000 / 77,000 | 80, 3 | 8,000 | 10 | 12/12/8/4 | 12,000 | 4 | 1.33 bn – 1.70 bn | 7.31 bn – 9.34 bn |
| Hydra | Capital | battleship (12 in hangar) | Mariajunumos Republic yards | 108,000 / 66,000 | 85, 3 | 5,000 | 9 | 10/10/8/4 | 9,000 | 5 | 854.3 m – 1.09 bn | 4.70 bn – 6.00 bn |

**Starting out:** a new player gets the cheapest jump-capable design their home yards sell under 100,000 SU (the
Ulis Concord Jackalope, the Astevin Dominion Hippocamp), or the independent Dodo (44 of the 46 powers). They also get money worth 20,000 SU in their
home currency.

### Money

- **The Standard Unit (SU)** is the game's measure of value: the cost of a fixed basket of goods (iron, copper,
  food, water, fuel, machinery, electronics) at base values. Nobody carries SU.
- **Each great power has its own currency.** Its rate is **coins per SU**, so every currency is tied to what goods
  cost. Today's rates run from 0.45 to 17 coins per SU. A rate moves with:
  - its economy: a base level and a slow drift of up to 2% a year;
  - **trade cycles:** two waves of 180–700 days, each up to ±7%;
  - **its wars:** winning contested systems strengthens it, losing them weakens it, up to 10% per war;
  - **shocks** that fade with a half-life: events, and what players do, such as raiding a power's convoys, flooding
    its markets or completing big contracts.
- **Cross rates** come from the rates (coins of B per coin of A = rate B / rate A). Going round three currencies
  returns exactly what you started with, so there's no arbitrage. The only cost is the exchange's spread:
  - 1.5% for a station's own coin; 3% for an ally's; 5% for a neutral's;
  - an enemy's coin is refused. Free ports and black markets take anything, at a cut of about 8–15%.
- **Prices:** a good's price at a station is its base value in SU × the system's supply and demand × the holder's
  rate.
  - **Supply and demand:** what the planets mine and grow, cheaper ore around metal-rich stars, a seasonal swing,
    and what a front needs.
  - **Contested systems** trade in the currency of whoever holds them that day; while they're fought over, only in
    SU, through free traders.

### Settings

**Controls, 0.2.5.**
- **Two control schemes** (Settings › Controls):
  - **Simple** (a new pilot's default) lists only the core keys, keeps flight assist on, and turns the assists on.
  - **Full** (kept by anyone from before) lists every key and leaves flight assist to the pilot.
  - Any key can be rebound in either.
- **The radial menu (hold ~):** landing gear, cargo hatch, spotlights, night vision, internal systems, flare, mouse
  flight and flight assist. Point at one, or step round with ← → (or A D); let go to switch it. Steering waits while
  it's open.
- **M switches Combat and Analysis mode.** Steering, thrust and navigation stay the same; five keys change:

  | Key | Combat | Analysis |
  |---|---|---|
  | ; | weapons | mining lasers only (weapons safe) |
  | K | missile | scan the target now |
  | B | flare | pulse scanner (the scanner reaches 25 km for 10 s, every 15 s) |
  | T | next target | next target that isn't a ship |
  | U | nearest hostile | nearest point of interest |

- **The assists,** each on or off whatever the scheme:
  - **automatic landing gear;**
  - **automatic spotlights** over a world's night side under 5 km;
  - **landing assist:** under 300 m with the gear down and flight assist on, the descent is held to three quarters of
    the touchdown limit, or a tenth of the height;
  - **automatic jumps along a route,** 4 s after each arrival (J stops it).
- Mouse flight moved from M into the radial menu (it can still be bound to a key).


In the game since 0.1.1 (`settings.js`, `i18n.js`; tested in `tests/rifthelm_settings_t.js`, 20
checks, and the browser test's checks 9 and 9b). Opened from the pause screen's **Settings** button. Three pages:

- **Graphics, audio and HUD**
  - **Graphics:** quality (high/low), (0.5.3) low-power mode (Auto, On, Off: see "Phones" below), resolution (50–100% of the screen's), field of view (50–100°), glow
    effects, and a frame-rate counter.
  - **Audio:** sound on/off, and four volumes: master, engines and ambience, effects, and alerts and warnings.
    Alerts are the warning, critical, clearance, refused, lock, incoming and blackout cues.
  - **HUD:** size (75–150%; the panels scale, the markers stay where they point), opacity, how many messages
    and for how long, and the scanner, velocity marker and lead marker on or off.
- **Controls**
  - Every action has two keys and a gamepad button, rebound by pressing what you want. Esc cancels;
    Backspace or Delete unbinds.
  - A key already taken is moved, and the menu says from which action.
  - Also: mouse sensitivity and inverted pitch, gamepad inverted pitch and dead zone, and a reset.
  - The controls help (H) lists the bindings as they are.
  - **Defaults:** the landing gear is on **L** and fire on **;**. The rest are unchanged.
- **Language and accessibility**
  - **Languages:** the nine Rudolf OS offers in its own settings, with its codes and names: English, Español,
    Português, Français, Deutsch, Русский, 中文, 日本語, 한국어.
    - The menus, the HUD, the controls and the sound captions are translated. The starport and the flight
      messages are still in English.
    - **Follow Rudolf OS** (the default, first in the list): the language Rudolf OS shares with apps (Rudolf OS 1.5.9,
      Settings › Date, time and language › Share my language with apps, passed as the game kit's `RG.lang`). It
      changes with Rudolf OS while the game runs. Not shared, or outside Rudolf OS, it is the browser's language if
      it's one of these, else English. Choosing a language yourself keeps it whatever Rudolf OS says.
  - **Accessibility:**
    - reduce flashing: as Rudolf OS says (the default), on, or off;
    - reduce motion: no hyperspace streaks, no blinking alerts;
    - a colour-blind palette: red–green (blue for good, yellow and orange for warnings) or blue–yellow;
    - a high-contrast HUD;
    - captions for the sounds.

The save keeps the settings, clamped and cleaned (`St.sanitise`), and a new game keeps them. Older saves'
quality and sound carry over.

**Phones: touch flight (0.5.3, `touch.js`; tested in `tests/rifthelm_touch_t.js`).**
- **Shown** only while touch is what's in use: on a phone (a coarse pointer) from the start, on a laptop's touch screen
  from the first touch; a key, a click or a gamepad hides them again. Settings › Controls › Touch controls: **Auto**
  (that), **On** (always: also for a touch screen that reaches the game as a mouse, as Rudolf OS 1.6.1's X11 phone
  build passes touches), **Off**.
- **The controls,** laid out for the screen (portrait or landscape, from 360 px wide; every tap target at least 44 px;
  smaller when they wouldn't fit; inside the safe area of a phone's notch):
  - the **stick** (pitch and roll, as the gamepad's left stick) and the **YAW** slider under it, both back to the
    middle when let go;
  - the **THR** slider (the throttle: it stays where it's left; the keys and the autopilot still move it) and the
    **VERT** slider beside it (the vertical thrusters, back to the middle);
  - **FIRE** (the primary guns) and **FIRE 2** (the secondary), held; **MSL** (a missile, or a scan in Analysis mode);
  - **TARGET** (what's nearest the crosshair, within 20°; a world or port within 8°; else the next target), **DOCK**,
    **CRUISE**, **GEAR**, **FA**, **MENU**, **MAP** and **II**, lit when what they switch is on;
  - **MENU** opens the radial menu as a sheet of buttons: tap an item, or outside to close. Touch's has Nearest hostile
    (or point of interest), Flare, Jump and Combat / analysis mode, and leaves out what has its own button;
  - a **drag anywhere else looks around** (the reticle follows the nose); let go and the view eases back.
  - Several fingers at once: fly, yaw, set the throttle and fire together.
- **Settings:** size (75–150%), a left-handed layout (mirrored: the stick on the right), opacity (20–100%) and
  sensitivity (25–300%, the stick, the yaw slider and looking round). Kept in the save's settings (`touch`).
- **Boost:** the game has none (flight is Newtonian, the throttle sets the speed); a BOOST button comes if boost does.
- A tap is no longer also a left click (which fires): touch's pointer events stop the mouse events after them.

**Phones: small screens (0.5.3; tested in `tests/rifthelm_phone_t.js`).** From about 360 px wide, portrait and
landscape, tap targets at least 44 px and text at least 10 px:
- **The HUD round the touch controls** (on a screen under 700 px wide or 500 px tall, with the controls up): each panel
  has its place (`touch.js`'s `places`), clear of the controls, of the other panels and of the reticle. Portrait: the
  console beside MAP and II (each message wrapped), the target, the combat panel and the scanner (where it fits above
  the reticle) from the top down, the flight panel just above the controls. Landscape: the flight panel low between
  the stick and the triggers, the console, the combat panel and the target at the top, the scanner where it fits.
  The panels keep their sizes; the jump card takes the target's place when nothing is targeted.
- **The starport** (index.html's CSS, under 600 px wide or 500 px tall): a compact header, the three services in one
  row, rows of 44 px, the function bar's buttons smaller (and without icons in landscape); under 600 px wide the
  market's table shows the good, the price, stock or demand, and what you hold (the value in SU and the price paid on
  the selected good's card). The bulletin board's missions wrap.
- **A phone's home bar:** the starport's function bar leaves room for it (the safe area's bottom); the colonial
  office's site plans keep their labels at 10 px (both from #100, the other draft of this step).
- **The cards and settings:** narrower padding; the Controls page's keys as a row of three buttons under each action.
- **The star map:** its buttons narrower, the scale under them, the panel's long lines set smaller (down to 10 px).
- **The duel menu:** its ships one to a row, the opponents' choices 44 px tall.
- **Low-power mode (Settings › Graphics; tested in `tests/rifthelm_power_t.js`):** Auto (on for a phone: a touch
  screen as the main pointer, its short side under 600 px), On, Off. It draws the 3D view at the screen's CSS pixels
  times 0.8 instead of its device pixels (a fourteenth of the pixels on a 3× phone), at most 30 frames a second by
  the clock, also on a 120 Hz screen (the game still steps 60 times a second), the low-detail models, no glow,
  asteroids within 15 km instead of 40 (the small ones, under 40 m, within 5 km), and the terrain's detail on half the
  budget, split sooner (less fine detail far off). (The 30 frames by the clock, no glow and the small asteroids came
  from #101, the other draft of this step.) Measured in Chromium with the CPU slowed four times on a
  390 × 844 phone at 3×: off, 4.6 frames a second; on, 32 (16 drawn), the game keeping time. A desktop is as before.
- **The desktop is untouched:** all of it is under those sizes; checked by drawing the HUD from one state with the old
  and new code (identical at 1280 × 720 and 1920 × 1080) and screenshots of every starport screen and the settings.

### Ship insurance

In the game since this change (`insurance.js`; tested in `tests/rifthelm_insurance_t.js`, 15 checks).

- **The policy.** A ship is insured with a great power, at one of its ports (the Contacts screen's Insurance
  desk), and paid for in its currency.
  - The premium is **10% of the ship's whole value a week**, a week in advance. The value counts the hull and
    every module fitted beyond the stock ones.
  - Every pilot starts with **the starter's cover**: their home power's policy, the first week paid.
  - A policy can be switched to another power at its ports, or cancelled.
- **Premiums fall due weekly.** One that can't be paid is **owed**, and it is taken as soon as there's money in
  that currency.
- **Losing the ship.** The pilot wakes at the first of these, searched by priority:
  1. the nearest port within **1,000 ly** that trades in the policy's currency;
  2. else, the nearest port within 1,000 ly whose exchange takes that currency (any great power's port that
     isn't at war with the currency's issuer);
  3. else, the station they started the game at.

  (This rule may change.) Lost in the Rift, the search starts from the Maw on this side. The search looks at
  every power's capitals and lane hubs, your colonies, your last port, your start, and every port within 6 pc.
- **Settling up.** Anything owed on the policy is settled at that port: first from the policy's currency, then
  the port's exchange changes the pilot's other money into it, largest holdings first.
  - **Paid up:** the insurer replaces the ship as it was, the same hull with the same fit. The cargo is lost, but for what lies at
    the wreck of a ship lost over an airless world, for 7 days (plan-rifthelm-sites.md, L4.6b).
  - **Short of money in every currency, or not insured:** the pilot starts again at their starting station in a
    basic starter ship, with the starter's cover.
- Crashing on the ground (see `plan-rifthelm-landing.md`) is a loss like any other.
- Saves keep the policy. A cancelled policy stays cancelled. Saves from before this get the starter's cover.

### Reputation and alignment

- **Origin:** a new player chooses which great power to come from, and so which species to play. They start:
  - at its home world, flying with its species' build and senses;
  - with a starter ship (see "Ships") and money worth 20,000 SU in its currency;
  - with standing that follows their people's feuds: Friendly at home (+350), +150 with its allies, −150
    (Unfriendly) with its enemies, neutral elsewhere.
  - Its offshoot nomads like them (+100); syndicates don't (−200), unless their sponsor is the origin.
- **Reputation:** one number per faction, from −1000 to +1000, in five steps: Hostile, Unfriendly, Neutral, Friendly
  and Allied. Actions change it (trade, missions, war missions, kills, smuggling, raids, rescues, surveys). The news
  spreads:
  - the target's allies feel it the same way (40%), and its enemies the other way (40%);
  - small factions feel it by their own stance (25%);
  - syndicates warm to crimes.
- **Alignment:** which great power a player leans to and how far (their share of positive standing), and a second
  axis from **lawful** through **grey** to **outlaw** (bounties earned against crimes committed). Commissions are
  part of alignment too.
- **Bounties:** crimes in a power's space earn a bounty, in its currency.
- **Hostility:** Hostile factions shoot on sight, and so do enemies of the player's commission.
- **Fading:** standing drifts back towards the start, 5% of the gap a season, so old deeds fade.

## Technical

- **Coordinates:** galaxy positions in parsecs, a system's in AU, and flight in metres around a floating origin.
  Each scale is its own frame, so 32-bit floats on the graphics card never see a large number.
- **Renderer:** WebGL 2 with lit, textured meshes, a skybox built from the actual stars around the player (brightness
  from luminosity and distance), and planets with procedural textures from type and colour. The Canvas 2D fallback
  draws flat-shaded polygons, sorted back to front, and a point starfield.
- **The star map:** in 3D (see "The map"). With WebGL, drawn on the graphics card; on the Canvas fallback, as
  lines and points sorted back to front, like the viewer.
- **The sky:** the nearest few thousand stars as points from `starsNear`. Farther away, the galaxy's integrated light
  as a precomputed sky texture: in the Glow, the core fills half the sky.
- **Level of detail, to keep the frame rate up** (`play.js`, `render.js`):
  - **planets and stars** are drawn as one lit sprite (a quad shaded as a sphere; a star flat and bright) until they
    are 48 pixels across, then as a mesh;
  - **stations** are a detailed mesh within 20 km, a simplified one (coarser curves, no trusses, radiators or lit
    windows) out to 500 km, and a sprite beyond;
  - **ships** are always drawn in full, at the player's graphics setting (High or Low, in the pause menu), however
    far away they are. The setting also sets how fine the planet meshes are and how many stars the sky shows.
- **Depth:** logarithmic, with positions kept in doubles and made relative to the camera, so a 9 m ship, a 1.8 km
  port and a planet an AU away draw in one pass.
- **Performance:**
  - generating a system takes under 1 ms;
  - finding the stars within 15 pc takes under 0.1 s, run off the frame loop (a worker where available);
  - with WebGL, 60 fps on any graphics card;
  - on the Canvas fallback on the Vivobook, under about 3,000 polygons per frame.
- **Size:** code and ship models a few hundred KB, sound about 1.5 MB, within 2 MB. In practice the sound is made in
  Web Audio, so it costs a few KB; the flight screen and every model together are about 200 KB.

## Milestones

1. **M0 (this plan):** the galaxy model; the great powers, alliances, front-line wars, small factions, money,
   reputation and the 40 stock ships as models; their checks and the 3D viewer. Done.
2. **M1:** fly a ship in one system, with WebGL and the Canvas fallback; planets, a star and a station to dock at.
   Gamekit controls. **Playable** (`apps/rudolf-rifthelm/www/play.html`): the home system of any great power from the model,
   its port in any of the four classes, flight with FA, cruise, docking, collisions and module damage, the HUD (with
   the alerts, internal systems and g-strain vision), and level of detail. **Done** with:
   - **sound** (`sound.js`), all made in Web Audio, so nothing to download:
     - the main drive's roar, the thrusters' hiss with every correction FA makes, a cruise drone and the cockpit hum;
     - cues for alerts (orange two tones, red three fast), clearance, docking, collisions, cruise and FA;
     - under g the sound muffles and a heartbeat comes in, and it's nearly silent while blacked out;
     - on and off in the pause menu;
   - **saves** (`save.js`, through gamekit):
     - where you are and how you're moving, the ship's module damage, docked or not, and the settings;
     - saved every 15 s, on docking, launching and pausing;
     - saving to and loading from a file, and New game, in the pause menu;
     - a damaged save starts a new game rather than breaking;
   - **planets** that turn (tidally locked worlds once per orbit, others in 0.4 to 3 days, gas giants faster), tilted,
     with **rings** (Ice or Stone, as the galaxy model gives them) and a rim of **haze** on worlds with air. Ports orbit
     their power's own homeworld, clear of any rings.
3. **M2:** the 3D star map and jumping: the whole galaxy, zoom to a region, plot a route; borders and contested
   space; lanes. The sky from real neighbours. **Playable** in `index.html`:
   - **The map** (G, `map.js`):
     - zooms from the whole galaxy (its shape, a scatter of its stars, the six clusters, the long lanes) to a
       cluster (each power's space in its colour, peaceful borders as solid grids, contested space as dashed
       grids, the fronts' systems and supply chains, the powers' lanes) to the real stars around you, with your
       jump range;
     - pick a star to see who holds it, its port, its planets, its distance and the risk of a misjump;
     - Enter plots a route; turn, zoom and pick by mouse, touch (pinch) or keys.
   - **Jumping** (J): 5 s to charge, out of a port's mass lock, with fuel for the leg; then the tunnel, and you
     arrive near the new star, facing its port. A jump takes a day, a lane leg half a day. A misjump re-plots the
     route.
   - **Systems everywhere:** every star you reach is built from the model, with its port (or none) and its own sky
     of real neighbours. Docking refuels and repairs. A lost ship is replaced under its insurance (see "Ship insurance").
   - **Saves** keep the system you're in, your fuel, your last port and your route's destination (save version 2;
     M1 saves still load).
4. **M3:** trade: markets, cargo, prices, currencies and exchanges, the factions' stations; choosing an origin.
   **Playable** in `index.html`:
   - **Choosing an origin:** a new game opens on the 12 great powers (46 before 0.2.0), by cluster, with each one's species, currency,
     capital, allies, enemies and starter ship. You start docked at its capital with 20,000 SU in its currency.
   - **The starport** (`port.js`), the design canvas's layout working for real:
     - the status strip, the services row (refuelling and repairs, paid at the market's prices; restocking waits
       for weapons in M4) and the F1–F9 bar;
     - **Market:** the economy model's prices in the holder's currency, buying and selling (up to what fits and
       what you can pay), with what you paid and the profit if sold here;
     - **Shipyard:** the yard's stock by port class (outposts XS and S, Lanterns up to M, Halos everything; never
       an enemy's designs), bought with your ship in part-exchange, your cargo transferred if it fits;
     - **Contacts:** the authority (bounties), the war office (fronts, enlisting) and the exchange (spreads by
       relation, enemies' coin refused);
     - **Bulletin board:** today's war contracts (taken from M4);
     - **Status:** wallet in every currency, worth, hold, reputation;
     - **Station**, **Outfitting** and **Carto & lounges** screens, the last two pointing to M4 and M5.
   - **Trade** (`trade.js`, 18 checks): wallets in many currencies; free traders at contested systems taking SU
     at an 8% cut; trade reputation; fuel tanks of a few tonnes; repairs at 8% of a ship's value from wrecked;
     ships lost replaced under their insurance (see "Ship insurance"), the cargo lost with them.
   - **Saves** (version 3) carry the player: money, cargo, reputation, bounties, commission.
5. **M4:** combat and war: weapons, shields, heat, pirates, patrols; war missions, commissions, moving fronts;
   carriers and dreadnoughts. **Playable** in `index.html` (see "Combat"):
   - **Combat** (`combat.js`): weapons by hardpoint, shields, hull damage reaching the modules, heat, homing
     missiles and flares, and AI pilots on the flight model.
   - **Encounters** (`encounters.js`): every system's cast (patrols, traders, pirates, war wings, flagships), who's
     hostile, and what kills cost or pay: bounties, crimes and war effort.
   - **War missions:** taken at a port's bulletin board (up to three, due in 10 days): strike, blockade, defend and
     escort (destroy three enemy ships in the mission's system), recon (30 s there), sabotage (destroy a depot) and
     supply (bring 5 t of Munitions and dock there). Done, they pay in the issuer's coin and their effort moves the
     front (double with a commission); late, they fail and the issuer minds.
   - **The starport:** restocking (munitions at the market's price), repairs that mend the hull too, contracts on
     the bulletin board, the loadout on Outfitting, missions on Status.
   - **Saves** carry the hull's health, the magazines and the missions in hand.
   - **Cargo hatch and canisters** (`canisters.js`): wrecks leave canisters; the hatch (I) opens into the scooping
     trim to collect them; a broken hatch jams open and spills the hold.
   - **Sound:** gunfire, hits on shields and hull, explosions, the missile lock and the incoming-missile warning.
6. **M5:** exploration in full: scanning, surveys, ruins, naming, missions. The package moves to `apps/` and
   reaches the App Store. **Exploration is playable** in `index.html` (see "Exploration"): the sweep, surveys, first
   discoveries and naming, Universal Cartographics, ruins with their sentinels and caches, and survey contracts.
   The move to `apps/` is its own step.
7. **M5b:** colonies: claiming systems and building ports and facilities, after Elite Dangerous's Trailblazers
   (see [plan-rifthelm-colonies.md](plan-rifthelm-colonies.md)). **Playable in full (M5b-1 to -3):** claims, the
   beacon, the primary port's goods, haulage, and the finished port; slots, facilities, points, links and the market,
   population and the architect's pay; forward bases on the fronts, raids, independent colonies with their scrip,
   and rented carriers.
8. **M6:** the Core, the black hole, polish; phones (1.6.0). **The Maw and the Rift are playable** (see "The Rift").
   **Phones:** touch flight, the small-screen layout and low-power mode in 0.5.3 ("Phones" under Settings); left
   for the owner's real phone: the checks in 0.5.3's pull requests.
   The phone's own interface is Rudolf OS 2.0's (Wayland); the game runs in an app's page there, full screen, which
   keeps its own touches (docs/plan-1.6.1.md Part 2 in RudolfOS).

**Released: the Single-Player Alpha Build (SPAB), 0.1.0**, in the Rudolf OS Library (`rudolf-rifthelm`). It has
everything through M5b, and the Maw and the Rift from M6. The release brought these fixes:
- **Saves no longer fail in long games.** gamekit keeps a save up to 256 KB, and a long game's records
  (systems charted, asteroids mined) grew past that. The save now trims the least needed records first; the
  game's own records in memory are untouched. Saves no longer drop one asked for while another is under way.
- **The alpha is labelled** on the origin and pause screens.
- **A browser test** (`tests/rifthelm_t.js`) plays it in the desktop's sandboxed frame: a new game, the
  starport, flight, the map, a jump, pausing, the Rift, and resuming from the save.

**0.1.1** adds:
- ship insurance and respawn ("Ship insurance");
- real years, months and days, with worlds turning in real time;
- gravity below each world's Kármán line;
- docking clearance revoked after 5 minutes unused, as the traffic controller's rules have it.
- the landing gear on L (down only below 100 m/s; landing itself comes later);
- a settings menu on the pause screen: graphics, audio and HUD; controls, with every key and gamepad button
  rebindable; languages (the nine Rudolf OS offers) and accessibility (reduced flashing and motion, colour-blind
  palettes, a high-contrast HUD, sound captions) ("Settings");
- **Follow Rudolf OS**, the new default language: the language Rudolf OS shares with apps (from Rudolf OS 1.5.9),
  else the browser's.

**0.1.2** fixes:
- **Memory grew with every jump.** Each system's planet, star and station meshes were kept after leaving it:
  about 10 MB of memory and 8 MB of graphics memory a jump (over 300 MB after 30 jumps). They are now freed on
  arrival, so memory stays level however far you travel.

**0.2.0** makes the galaxy smaller, so every system and its data could fit within a free cloud server:
- **4 million stars** (from 7.95 billion), with M32's crowding kept: every length times 0.0796, the masses times
  0.0005. Stars are as far apart as before, so jump ranges, travel and the sky are unchanged; the galaxy is 239 pc
  out (regions: the Core to 2.4 pc, the Glow to 36, the Inner Reach to 80, the Middle Reach to 159, the Outer
  Clouds to 239). The speed spread used for close passes stays at 54 km/s, so the crowded middle is still sterile
  (a galaxy this small would have about 4 km/s).
- **12 great powers** in two clusters of six (the North and the Hearth), each holding 250–400 systems; small
  factions cut to match (12, from 44); lanes drawn in (hubs 8 pc apart, lanes up to 16 pc, relays every 30 pc).
- **The Rift: 2 million stars**, 75% as wide as the galaxy: each Rift star is a star here turned over and drawn in
  to 75% of its distance, for one star in two. It is the endgame: only the Riftborn live there. Its only havens
  are the Precursors' anchorages, independent of every power: one at the Maw (the way home) and about 1,600 more
  (1,603) spread loosely through its whole volume, at least 8 pc apart, one per 20-pc cube by a seeded draw, found
  as you go. Any other haven there is a player's own: independent colonies can be filed at a Rift anchorage.
- **Saves** from the old galaxy keep only their settings: a new game starts, and the origin screen says why.

**0.2.1** adds **the Interstellar Marshals** (`encounters.js`, tested in `tests/rifthelm_marshals_t.js`, 19 checks,
and the browser test's 9c and 10b):
- **Who they are:** a galactic police force, neutral (no power's, no faction's). They keep the anchorage at the
  Rift's side of the Maw, the way home: two guards always hold it, and nobody's guns fire within 10 km of it but
  theirs. A wanted pilot is refused docking there.
- **Whom they hunt:** in the main galaxy only, a pilot whose bounties come to over **50,000 SU** across every
  power's currency, or who has destroyed **10 police ships** (a port's patrols, or the Marshals' own) within
  **10 game days**. Arriving in a system while wanted, they find you six times in ten, 15-40 s after you arrive;
  crossing the line mid-system brings them 30-60 s later. A wing of two or three appears 6-9 km off.
- **Their ships:** navy hulls rebuilt to 90% of the Precursor hull of their size (hull and shields), so just below
  Precursor strength and above any navy's. **Disruptors** cut a twenty-fifth of the shield generator with every
  hit, shields up or not: a wing puts shields out in seconds. A **tractor beam** within 3 km drags a ship to a
  quarter of its top speed and holds it out of hyperspace (a jump charging is cut off).
- **Surviving them:** they can be beaten, but hardly without Precursor work. The best chance is to jump soon after
  they appear, before they close to 3 km. Destroying one counts as a police ship.

**0.2.2 to 0.2.9** built landing (L1, in `docs/plan-rifthelm-landing-work.md`) and the controls:
- **0.2.2 to 0.2.4:** the surface readout below a world's line, the gear, touchdown, crashes and lift-off, terrain
  (relief and craters on a cube-sphere of tiles), and spotlights (1) and night vision (2).
- **0.2.5:** Simple and Full control schemes, a radial menu on ~, Combat and Analysis modes on M, and the assists
  (automatic gear, spotlights, landing assist, jumps along a route).
- **0.2.6:** performance: antialiasing off by default on software renderers, no drawing while docked, and automatic
  resolution and terrain detail.
- **0.2.7:** the approach: cruise drops out above a targeted world, the world's lock, the ground scan and first
  landings.
- **0.2.8:** systems at 1/12 scale, as Kerbal Space Program does it (the same surface gravity, times by the square
  root).
- **0.2.9:** AI ships below a line, touch's VERT slider and GEAR button, the gamepad's A held for the gear, and the
  landing help.

**Released: 0.3.0, landing on airless worlds** (L1), with all of the above.

**0.3.1** reworks the weapons (`combat.js`, tested in `tests/rifthelm_combat_t.js` checks 16-26 and the browser
test's 9q):
- **Lasers are hitscan** (pulse, heavy, the Precursor needle and lance, mining): the beam lands the instant it fires,
  on the first thing in its way out to its range. Still better against shields, still heat.
- **Gatlings**, small, medium and large (light, standard and heavy): streams of rounds on ammunition, better against
  hulls (×1.4, ×0.6 against shields).
- **The mass driver** is now equal against shields and hulls, and charges: hold the trigger to charge it (0.6 s), let
  go to fire. A shot let go early hits for its share of the charge (nothing under 15%); held past full, it heats the
  ship (0.3 of its heat capacity a second), which can lock the guns and, past that, cook the modules.
- **Mounts:** lasers, gatlings and needles come fixed or gimballed. Fixed guns fire along the nose, and the HUD shows
  where to aim (one point for each shot speed fitted; a laser's is the target itself). Gimballed guns track a target
  by themselves within a dashed circle 40% of the screen's height across (15.6° at a 70° field of view), marked when
  they have it, for 15% less damage and half again the price. The mass driver, lance, missiles and torpedoes have one
  mount each. Ships' existing guns are fixed; AI ships' guns are gimballed.
- **Aim prediction:** projectile guns aim from the target's distance, relative velocity and its acceleration
  (tracked from its velocity, so a turning target is led along its curve).
- **Heat gives you away:** missile and torpedo locks on a hot ship reach further and come sooner, up to twice as far
  in half the time at full heat.

**0.3.2 to 0.3.4** began surface ports (L2): many ports to a system, ports placed on worlds, and their models. 0.3.4
also arms the first ships and adds fire groups:
- **Armed starters:** the starter hulls have external slots now (the Dodo one, the Jackalope and the Hippocamp two).
  Stock fits put pulse lasers and light gatlings turn about in small slots, so a first ship has a pulse laser, and
  with two slots a light gatling too.
- **Fire groups:** Fire (; and the left mouse button) fires the primary guns (lasers), Fire secondary (' and the right
  button) the secondary (gatlings, mass drivers). With guns in one group only, either fires them; touch's FIRE and a
  gamepad's trigger fire every gun.
- **Mouse bindings:** mouse buttons (left, middle, right, the side buttons) and the wheel (up, down) can be bound in
  Settings (gamekit 1.2.0, `RG.mouse` and `RG.wheel`). A save whose Fire was rebound before keeps the left button on
  it.

**0.3.5 to 0.3.11** finished surface ports (L2); the details are in `docs/plan-rifthelm-landing-work.md`:
- **0.3.5:** the traffic controller: pads by size, a first-come, first-served queue shared with NPC traffic, five
  minutes to dock, and docking on a surface port's pad.
- **0.3.6:**
  - **The Autopilot Computer:** it docks in space and on pads, and assists cruise.
  - **Targets:** navigation targets and instance targets.
  - **Mass locks:** ports' locks of 10 km, and a world's lock at its Kármán line.
  - **Jumps:** a jump needs the nose on the system's star, with a panel for it (distance, government,
    superpower, population).
  - **The ship:** a reboot on the radial menu, and an oxygen reserve.
  - **Systems:** a population formula, and wild systems. A power's uninhabited systems stay uninhabited.
- **0.3.7:** markets: each port's own, from its kind, its world and its people, with stock and demand that drift
  and recover.
- **0.3.8 and 0.3.9:** shipyards and outfitters by port size, ship and module storage, and transfers (capped at 5
  weeks' insurance).
- **0.3.10:** surface contracts: deliveries to surface ports and ground surveys.
- **0.3.11:** NPC traffic flown in and out of pads, and forward bases' turrets.

**Released: 0.4.0, surface ports** (L2), with all of the above.

**0.4.1 to 0.4.3:**
- **0.4.1:** rings made of asteroids, and mineral hotspots seen with a prospecting array.
- **0.4.2:** the resource scanner reads asteroids.
- **0.4.3:**
  - **Gun mounts:** guns fire from their mounts on the hull: one under the nose, or pairs under the wings,
    further out and back for each pair. Fixed guns converge on the nose's line at the target's distance (150 m to
    3 km), or 800 m with none ahead; gimballed guns aim from their mounts.
  - **A new pilot's first ship** carries the gimballed versions of its stock guns.
  - **Third person** (V, or the radial menu) puts the camera 2.2 ship lengths behind and 0.55 above, looking where
    the ship looks.
- **0.4.5:** outfitting shows the ship's plan (`shipplan.js`): a 2D drawing of the hull from the side or from above
  (a button switches them), with every core module, internal slot, hardpoint and utility mount where it sits.
  - **Markers:** coloured by kind, filled when fitted and hollow when empty. Core markers carry their module's
    letter, and the picked slot is ringed.
  - **Picking:** clicking a marker picks that slot.
  - **Guns** now fire from their own hardpoint's mount, kept under the wing.
- **0.4.4:** starter ships (a new pilot's first, and insurance's starter ship) come with an Autopilot Computer
  (docking and cruise assist), in a free internal slot or in place of the smallest cargo rack.
- **0.4.6, flying in a ring (L3.2):**
  - **Mining anywhere in it:** a ring's asteroids are there to mine wherever you are in its bands, not only at its
    site. They're loaded 7.5 km round the ship, and again each time it has come 2.5 km; those already loaded stay as
    they were (hits, scans, a target). A hotspot is announced (with a prospecting array) as you fly into it.
  - **A navigation target:** each ring follows its world in the navigation list (.). It's the point of the ring
    nearest you, in its plane, in the nearest band that isn't a gap, so it moves as you do. Cruise drops out 4 km
    from it, and slows for a ring as it does for a world (no faster than the distance to the sheet allows). Its
    card gives the ring's kind, how densely it's strewn and its bands, and, in it, the band you're in.
  - **The flat bands fade up close:** nothing of them within 6 km of the camera, fading in out to 50 km, so in the
    ring you see its asteroids round you and the band stretching away.
- **0.4.7:** mining planetary surfaces is part of colonization: a deposit's card says so (the plan folds L3.4
  into L3.5, colonies on the ground).
- **0.4.8, belts (L3.3):** each asteroid belt has 2 or 3 mining sites round its orbit. The first is charted, as
  before; the others show only to a ship with a resource scanner, and are charted (remembered in the save) once
  you've visited them with one. They're dense, 96 asteroids, and their asteroids hold a third more.
- **0.4.9, surface mines (L3.5):** a colony builds surface mines at deposits the ground scan found on its worlds.
  Each works its deposit at 25 t a day and feeds that good to the colony port's market until the deposit runs out.
- **0.5.1, colonies on the ground (L3.5):** a claim can put the primary port on an airless world: a surface outpost
  or settlement (`surface.js`'s kinds), at the outpost's and the station's fees, built like the others. Built, it
  stands on its world as a surface port with pads, the traffic controller and its market in the sponsor's coin, and
  an outpost grows into a settlement, and a settlement into a surface starport with its heavy landing field, at
  the colonial office. Its planner draws the site (pads and buildings) before and while building, and marks where
  the colony's surface mines lie. (`plan-rifthelm-landing-work.md`, L3.5.)

- **0.5.0, duels (first stage):** a two-pilot duel mode beside the single-player game (`?duel`, or Duels on the
  pause menu), with its own `duel.js`.
  - **Ships:** four built for it from the ordinary yards (no Precursor work), guns gimballed: a heavy fighter (the
    all-rounder), a raider (gatling and mass driver), a gunship (missiles, the thickest hull, slow to turn) and a
    medium strike craft (five hardpoints, heavy shields, a wide turn). Their hull, shields and damage are scaled so
    each one's fighting power (a minute's damage times what it takes to destroy it) meets the stock heavy fighter's,
    times a handicap tuned by AI duels: every ship wins 20-80% of its AI fights against the others.
  - **Arena:** three dense asteroid swarms in a row (45 km), seeded so both fly the same rocks, far out from a
    portless star. The two start 20 km apart, facing each other, red on each other's radar (25 km in a duel).
  - **Rounds:** 300 s at most, the clock at the top centre (with the round, the score and the damage each has done).
    Destroying the other wins the round; at 5:00 the more damage wins it; level, it's sudden death, and the next
    damage done wins. Best of three, 6 s between rounds; then Rematch, Choose ship or Leave.
  - **Collisions, in duels and the single-player game:** hitting an asteroid or a ship hurts in proportion to the
    speed (0.6 a m/s over 5 m/s), through shields and then the hull (before, an asteroid only hurt modules). Between
    ships both take it, the lighter more, and they bounce apart.
  - **Opponents:** the AI pilot now. Online (WebSocket) and LAN come next (below).
  - Tested in `tests/rifthelm_duel_t.js` (node) and `tests/rifthelm_duel_browser_t.js` (a match in Chromium).
- **Duels online and on a LAN:** the player picks either (0.5.2, below: LAN with Rudolf OS 1.6.1; online once the
  relay is put up).
  - **The protocol:** one pilot's game hosts (it decides hits, kills, collisions and the clock: `duel.js`'s match);
    the other sends its controls and its own ship's state 30 times a second, flies its own ship at once, and smooths
    the host's updates. The arena is seeded, so only the ships and the shots travel. Both run the same version.
  - **WebSocket (online):** a small relay service with room codes ("join ABC123") and a quick-match queue, on
    Cloudflare Workers with a Durable Object per match (or any host running the same few hundred lines of Node). It
    needs an account to deploy; players never see each other's addresses. Later the match itself could run there.
  - **LAN:** a browser can't take connections, so one computer on the network runs the relay: a small Rudolf OS
    service the host's game asks for (through the game kit), found by the other on the network (mDNS). Nothing goes
    over the internet.
- **0.5.2, duels over a network:** a duel against a pilot on this network or online, from the duel screen. The
  protocol is in `docs/duel-protocol.md`.
  - **`net.js`:** the relay's handshake and the session (both say hello; the same version or it's refused with a
    message), what travels (ships relative to the arena's centre, shots, the match swapped for the guest's side), and
    smoothing (the other's ship carried on by its velocity and eased to where its last state says it is, snapped if
    400 m off). Transports are one interface: LAN and online are the same code, a WebSocket to a relay.
  - **In the game (`play.js`, its own functions):** the host's game decides, as against the AI (duel.js's match: hits
    both ways, kills, rams, the clock); the guest flies its own ship at once and takes its shields, hull and the match
    from the host; 30 messages a second each way; a rock the guest hits is felt there and its damage sent. The duel
    goes on while a window is hidden or a menu is up. Rematch when both are ready (the host starts it), Choose ship
    and Ready, Leave. A closed connection, 10 s of silence, a version mismatch or leaving ends it cleanly on both
    sides with a message. The round trip shows beside the clock.
  - **The duel screen:** AI; LAN (host on this computer, or join a duel found on the network; needs Rudolf OS 1.6.1,
    through the game kit 1.3.0's `RG.lan`); Online (quick match, host with a code, join with one). Online shows
    "not set up yet" until the relay has an address (`RELAY` in `net.js`).
  - **The relay (`tools/duel-relay`):** room codes, the quick-match queue, both versions checked, no addresses passed
    on, limits on size, rate and time; in Node (`relay.mjs`) and for Cloudflare Workers with a Durable Object per
    match (`worker.mjs`), the same `protocol.mjs`. **Online status: not deployed.** It waits for the owner: an
    account, then the steps in `tools/duel-relay/README.md`, then `RELAY` set to its `wss://` address.
  - **LAN status:** Rudolf OS 1.6.1's duel service (`rudolf-duel`: the same protocol, one room; run as the account's
    own user only while hosting, the firewall opened to the local network for its port only then; mDNS). A duel
    between two computers on a home network is on the owner's checklist.
  - Tested in `tests/rifthelm_duel_t.js` (the protocol, the version check, smoothing, disconnects) and
    `tests/rifthelm_duel_net_browser_t.js` (two Chromium pages dueling through the relay: online with a code, the
    rounds, a kill, the clock and sudden death, a rematch; quick match; LAN; versions; a dropped connection).

- **0.5.3, phones (M6):** touch flight (`touch.js`, "Phones" under Settings): the stick, yaw, throttle and vertical
  sliders, FIRE and FIRE 2 held together with the stick, TARGET, DOCK, CRUISE, GEAR, FA, the radial menu by touch,
  MAP and pause, looking round by a drag; shown only while touch is in use; size, left-handed, opacity and
  sensitivity in Settings. Tested in `tests/rifthelm_touch_t.js` (a game flown, docked and traded in by taps on a
  390 × 844 phone). The small-screen layout: the HUD placed round the touch controls, the starport's screens,
  the cards, the settings, the star map and the duel menu from 360 px wide (`tests/rifthelm_phone_t.js`). Low-power
  mode, on by itself on phones (`tests/rifthelm_power_t.js`).
- **0.9.13, the orrery's data: bodies found one by one (the owner, 2026-12-13: build the orrery;
  [plan-rifthelm-carriers.md](plan-rifthelm-carriers.md), Part 1):**
  - The exploration record keeps the bodies a pilot has found in each system (`P.explore.seen`: the planets, moons
    and belts by name, or 1 for all of them), what the orrery (Part 2) will show.
  - A system with a nav beacon (any port at all) is found whole when it is charted, by the beacon's data or the
    sweep. A wild system is found body by body: the arrival sweep finds what lies within the cartographic sensor's
    reach (C 40 AU, B 80 AU, A the whole system, in the system's own AU), flying within that reach of a body finds it
    (checked each second), and holding still for 30 s runs a long sweep twice as far (the HUD shows LONG SWEEP; once
    from each place). Moons are found with their planet, rings with their world; a surveyed or landed-on world is
    found. A wild system with a port later (a colony) is found whole on the next arrival. Selling data finds nothing.
  - The cartographic sensor is sold in grades C, B and A (6,000, 15,600 and 39,000 SU).
  - Old saves: every system already charted counts as found whole. Trimming a long save forgets a system's bodies
    with its chart.
  - With these starting figures a C sensor at arrival finds nearly every world of a system's main star (only 3 of
    2,317 planets near one capital lie past 40 AU); the body-by-body finding is mostly a companion star's worlds
    (20 to 200 AU out). To be tuned in play.
  - Tested in `tests/rifthelm_orrery_t.js` (17 checks) and, in the game, `tests/rifthelm_orrery_browser_t.js` (7 checks; port 8840).
- **After 0.9.119 the notes are files of their own,** one for each pull request, in `apps/rudolf-rifthelm/notes/` (its README.md says
  how; `python3 tools/release.py list rudolf-rifthelm` shows them with their versions). Add nothing here.
- **0.9.119: Flashpoint 0.39.0, playing together** (docs/plan-flashpoint-stage-d.md Part D4, its second half): king of the hill with
  up to sixteen people, by a room code online (once the owner sets up the relay) or on a home network with Rudolf OS 1.6.4. The room:
  sides, ready, the host's contract, bots, gear and friendly fire; everyone's own pay, standing and record; a way back in after a lost
  line. Game kit 1.9.0. `tests/flashpoint_lobby_browser_t.js` (20). Not yet played by people.
  And in Rifthelm's wings: a guest arriving in a system another guest keeps was now and then taken for the first there, for a second,
  and the keeper's ships vanished; found by `tests/rifthelm_wing_together_browser_t.js`, which now looks at that moment.
- **0.9.118: the cruisebreaker across a wing** (docs/plan-rifthelm-cruise.md, Part 7, its second PR).
  - **The breaker safety:** each pilot's own, in Settings (Controls) and on the radial menu while in a wing, on at first. A contest
    between two of a wing starts only when both have it off; the lights say "Safety on" or "Their safety is on". The Wing screen shows
    each pilot's, and a line tells the wing when one changes. It changes nothing about the computer's ships.
  - **The contest between two of a wing,** and a guest's on one of the host's ships: the game that keeps the system decides the meter
    and its end, each pilot steers their own ship, and all three endings are as they are alone. Others near see the line of light.
  - **Every pilot is thrown for the same time,** by the difficulty of the game that decides, so that neither gains by it.
  - **Found on the way, and mended:** ships turned in a contest as if their turning rate were in degrees, when it is in radians: every
    computer's ship at the least rate there is (3 degrees a second), and your own weight against theirs wrong. They now turn as their
    hulls can, which is what the odds were tuned to; hunters and prey are livelier for it. One of the wing who changed ships at a port
    kept the old hull on the others' screens. A jump could be charged and made from within a contest: it can't now.
  - `tests/rifthelm_wingcontest_t.js` (26), `tests/rifthelm_wingcontest_browser_t.js` (15; three pilots; ports 8793 and 8794).
- **0.9.116: the groundwork of voice** (docs/plan-flashpoint-stage-d.md Part D11, step 3), for Rifthelm and Flashpoint: the relay's
  part, `net.js`'s, and `voice.js` (push to talk, Opus, pieces put in order and played, each speaker's loudness and mute). Nothing
  shows or listens yet: Rudolf OS must record the microphone for a game first, which the plan's measurements explain.
  `tests/rifthelm_voice_t.js` (49), `tests/rifthelm_voice_browser_t.js` (11).
- **0.9.113: Flashpoint 0.38.1, the words put right** (docs/plan-flashpoint-stage-d.md Part D10, item 1, whose review of sound,
  captions, HUD, words and low detail is there as a table): a cannon lost is told as one again, not as "The beacon is lost. Fall back.",
  and Bulwark's waves are the Riftborn's; the contracts' "Attack at" and "Defend", "The raiders" and the gamepad's prompt in all nine
  languages; the settings' sliders and lists named for a screen reader. `tests/flashpoint_words_t.js` (7).
- **0.9.112: typed chat, on the screen** (docs/plan-flashpoint-stage-d.md Part D11, step 2): in a wing, System (those of it in your
  star system) and Team (all of it); in a duel over a network, the other pilot. / opens the line, \ on the other channel, CHAT on
  touch; the ship flies on and no key typed reaches it. "Filter profanity in chat" in Settings, on at first; Mute and Block on every
  name; the host can silence one. A wing's guests are now told who joins and leaves after them. `tests/rifthelm_chat_browser_t.js` (27).
- **0.9.111: Flashpoint 0.38.0, the page plays a battle with other people** (docs/plan-flashpoint-stage-d.md Part D4, its first
  PR): a room of people (`fp-room.js`), the battle drawn from either side, by the host's game or a guest's copy, and paused by
  nobody. Groundwork still: the lobby that opens a room comes next, and nothing new shows until then.
- **0.9.110: the groundwork of typed chat** (docs/plan-flashpoint-stage-d.md Part D11, step 1), for Rifthelm and Flashpoint: the
  relay's part (who hears what is its to decide), `net.js`'s, and `chat.js` with the profanity filter (`chatwords.js`, our own
  words in nine languages). Nothing shows yet: the screens come next. `tests/rifthelm_chat_t.js` (51).
- **0.9.109: the outfitting list fits its column; the flight panel's short names in every language** (docs/plan-flashpoint-stage-d.md
  Part D10, item 3: what "Check the games" had found). On a phone the starport's outfitting list ran 26 px past the screen's edge
  (2 px past its column on a computer), and its power figures now keep to one line. GEAR, LT, LOW, CHG, M-LOCK, AP and RBT, the names
  the flight panel takes when its row is full (0.9.101), were in English whatever the language. The rest of the change is in the
  tests.
- **0.9.106: Flashpoint 0.37.0, a battle over a network** (docs/plan-flashpoint-stage-d.md Part D3): the host's game decides,
  everyone else's shows and steers. Groundwork: the lobby that starts one comes next. `net.js`'s rooms take the relay's
  protocol 3; duels and wings are as they were.
- **0.9.105: Flashpoint 0.36.0, a battle of many players** (docs/plan-flashpoint-stage-d.md Part D1): any soldier in a battle
  can be a person's, joining and leaving as it goes on. Groundwork for rooms: nothing shows yet, and battles against bots
  play as they did.
- **0.9.104: cruise across a wing** (docs/plan-rifthelm-cruise.md, Part 7, its first PR). Until now a wing's pilots in cruise
  vanished from each other, and a guest met no ships there at all.
  - **Wing mates in cruise** see each other by the same rules as any ship (speed, reach, worlds between), each in their own game:
    with a name, the wing's colour, the ship-target keys and the orrery. From normal space they are not seen, nor the reverse.
  - **The host's cruising ships** are on its guests' screens too, the same ships. A guest's cruisebreaker does not hold them, nor
    anyone's a wing mate, until the second PR.
  - **Low wakes:** a wing mate or a ship of the host's you had targeted leaves you yours; followed, you come out by them. The
    keeper of the system puts its ship there when a guest comes for it, if it did drop there and the guest is there.
  - **High wakes:** a pilot who jumps away leaves one for those of the wing still in the system; a ship's jump leaves one for
    everyone there, and for whoever comes within its two minutes. The last pilot to leave leaves none.
  - **Found on the way, and mended:** with the host in cruise, normal space stood still for guests in it (it goes on now, as it
    does while the host is docked); a guest across the system from the host was sent no ships near them (a place more than 160 km
    from the message's centre now has a centre of its own); worlds stood on each pilot's own day, so a port was in two places
    for two pilots; the first guest to reach a system was not always the one to keep it; a pilot without a name was "You" on the
    others' screens; and a guest keeping a system could have the host send another guest the relay's own "left", ending the wing
    for them (`net.js` sendTo).
  - The rules and checks are `wingcruise.js`, plain data. Tested in `tests/rifthelm_wingcruise_t.js` (25 checks: what is refused, the
    last-player rule, rooms of two and four over the relay's protocol) and, in the game with three pilots,
    `tests/rifthelm_wingcruise_browser_t.js` (17; port 8791).
- **0.9.103: ports in orbit go at a twentieth of their speed** (the owner, 2026-12-24: "Orbital starports are traveling in
  orbit too fast. They need to go about a twentieth of the speed they are currently set to orbit at"). A port holds still
  and its world turns under it, so its speed over the ground is the world's turning: up to 8,672 m/s in the 56 ports
  measured, 434 now. `scene.js` `PACE` (1/20) slows every world's turning while you fly, ground ports' worlds too; the
  galaxy's days still count in full, so day lengths from one day to the next and locked worlds' faces are as they were.
  Found on the way: within 8 km of a spinning port (Trefoil, Bloom, the Precursor anchorage) flight assist chased the
  port's spin and flung a ship holding still round it at up to 1,000 m/s, which looks like the port racing round. The
  spin is now matched only on the run in to the mouth and inside (`nearFrame`). A save made low over a world by an
  earlier version, now under a hill, is put 300 m over the ground. 8 checks in `tests/rifthelm_portorbit_t.js`.
- **0.9.102: mouse flight keeps the mouse on the Chromium desktop when the keyboard is off the game's frame** (the owner,
  2026-12-23: "Mouse capture between Native and Chromium seem to still be inconsistent and having issues. Rifthelm on
  Chromium is now not capturing the mouse when mouse flight is toggled on"). Found by replaying the real desktop page with
  the real game: with the mouse held by the desktop, the keyboard leaving the game's frame (the desktop's own notes say it
  does on the real computer) paused the game through the kit, the Paused dialog let go of the mouse, and no key could
  reach the game after that. Game kit 1.8.1: that no longer pauses while the desktop holds the mouse (the pause comes when
  the desktop lets go with the keyboard still away); a key the desktop relays counts as the person's key for a second
  when the capture is asked for; `RG.mouseHold.byDesktop` and `.why`. Rifthelm no longer lets go for a missing keyboard
  where the desktop holds the mouse, and the "Click to fly with the mouse again" line carries the desktop's reason when
  it refused. 6 checks in `tests/rifthelm_deskfocus_browser_t.js` (2 and 3 fail without the change), 5 more in
  `tests/gamekit_shelllock_browser_t.js`. **Not established:** that this is what the owner's computer did: the read-only
  question sent to it (development link 000920) was not answered. The Native desktop uses the engine's own capture and
  is not changed here.
- **0.9.101: the flight panel's row fits its box, and ships keep clear of each other at a port's mouth** (the owner, 2026-12-23:
  "The stats in the bottom left need to fit neatly inside of the box... Also, the autopilot will cause an incoming player to
  fly into outgoing ships from a port, and vice versa").
  - **The row of states** (COMBAT, FA ON, MASS LOCKED, AUTOPILOT, FUEL...) ran past the flight panel and under the target
    display. It is fitted to the panel, short of the throttle bar (`hud.js` fitChips): smaller type first (10 px), then short
    names, as few as will do (AP, M-LOCK, the fuel's figures alone, CBT), then the least needed left out (the g felt, MASS
    LOCKED, the lights). The mode, the flight assist, the autopilot and the fuel always stay.
  - **Lanes** (`autopilot.js` laneOf): through a wide mouth (a Halo's or a Geode's slot, 140 m) ships coming in keep a quarter
    of its width to one side and ships going out to the other; a hull too wide for a side takes the middle. The pilot's
    autopilot, the port's own traffic and a launch all use them.
  - **Giving way** (giveWay, mouthFree): where two ships cannot pass (a wide hull, or a narrow iris: a Trefoil's, a Bloom's,
    a Lantern's), the one coming in waits to one side of the run in for the one going out ("Autopilot: holding for traffic
    leaving..."); the port does not send one out while one is in the last 250 m of its run in; and no ship runs into a
    slower one ahead in its lane. A pilot flying by hand with a clearance is told "traffic leaving the mouth".
  - Before, flown in the test with nothing else changed, one coming in and one going out met head on. 15 checks in
    `tests/rifthelm_lanes_t.js`. Not here: pads on the ground, where ships come and go by different ways already.
- **0.9.100: your fleet carrier in the sky, boarded, and carrying a colony's goods** (docs/plan-rifthelm-carriers.md Part 3, its
  second PR: items 2, 3 in a first form, and 7). 0.9.99 is #282's.
  - **Seen:** a model of its own (`meshes.js` ownCarrier, 1.8 km): two hulls, a flight deck across them with twelve pads, a dock
    for big hulls between the bows, a command tower aft, the racks of its hold, a band of your power's colour. It is parked 5
    radii from its world, is a navigation target with its picture, and cruise drops at it as at a port.
  - **Boarded:** N within 3 km of it, under 60 m/s. Aboard is its own screen: its hold, its services, Launch. A first form: no
    pad is flown to, and its hull is not solid yet.
  - **Its hold** (25,000 t): goods move between it and your ship aboard, and at the port it is parked by (the shipyard's card).
  - **The depot:** parked in a system where you are building, N at the constructor hands over from its hold as well as your
    ship's, and hired haulage there is 30% cheaper and takes half the days, as with a rented carrier.
  - It cannot be moved yet (the plan's Part 4, next), so today it is a depot only where it was bought.
- **0.9.99: high wakes, and the low wakes back** (docs/plan-rifthelm-cruise.md, Part 4). 0.9.98 is #281's.
  - **The low wakes (0.9.92) had been missing since 0.9.93:** merging main into #275 kept that branch's own `play.js` whole,
    and #273's part of it was lost. The same lines are back; nothing else was lost by that merge.
  - **A ship that jumps to another system leaves a high wake** where it jumped from, from normal space or from cruise, for two
    minutes: a shaft of light the way it went, and a mark. It is seen from either space, as far as sensors reach (500 km, or 30
    seconds of your own flight in cruise). The navigation key reads a new one first, and the radial menu has "Read the high
    wake", for a gamepad and touch: "High wake: bound for <system>. Shown in the galaxy map (G)".
  - **The galaxy map,** opened while you read it, has that system picked, ringed and joined to you, and its panel says whether
    one jump goes there.
  - **Followed,** you arrive where any jump arrives. The ship is out in cruise across the system, the same one, as damaged as
    it left, for ten minutes (*start*); nothing says where.
  - **Who jumps from cruise** (*start*): a quarter of the traders, somewhere on their way; half the hunted ships once a hunter
    is after them (you too, close behind with a cruisebreaker), eight seconds later. In normal space, those that flee, as before.
  - *Chosen:* a high wake is read, not flown to (cruise and its assist keep to where you were going, since nobody is there); a
    jump within 10 km, or your target's, is told of, one farther off only marked; twelve at once; ships jump to stars within
    their own range, traders and police mostly to a port, those who avoid the law mostly to space nobody holds.
  - No players, no wakes: entering a system there are none, your own included. Between a wing's pilots: with Part 7.
  - Tested in `tests/rifthelm_cruisers_t.js` (36 checks) and, in the game, `tests/rifthelm_highwake_browser_t.js` (13; port 8789).
- **0.9.98: asteroid ports** (the owner, 2026-12-23: "Add asteroid ports to the game (starports built using large asteroids as the
  shell and typically found within asteroid fields), as well as the ability to build them within colony systems that have
  suitable ringed planets"). 0.9.96 is #279's, 0.9.97 #280's.
  - **The port** (`scene.js` STATION.geode, the Geode): a hollowed asteroid some 900 m across that does not turn, flown against
    as an ellipsoid and drawn rough inside it (`meshes.js` shellRock), rows of viewports glowing in it; the dock a slot in a
    collar on its upper face; a habitat ring turning round its waist; domes, a mast and radiators. A starport: ships up to L
    and modules up to size 5 (as a surface starport), pads S, M and L, 300,000 people, a market that mines, refines and builds.
  - **Where found** (`travel.js` portFor, asteroidSite): where a system's small port would be a Trefoil and the system has a
    field that can hold one, two times in five it is a Geode in that field instead: in the ring of a world whose ring of
    stone or metal has a band clear of the world's hold (never ice), or failing that at its first belt's charted site. About
    a fifth of the small ports. Never on a front. In a ring it lies in the sheet, mouth out of it; in a belt it is named
    for the belt and has no world. The field's asteroids where it sits, and before its mouth, are cleared (`play.js`
    clearOfPort).
  - **Colonies** (`colonies.js`): a fourth port to claim in the planner, the asteroid port: 6,400 t (less metal than a
    station's 8,000 t, more machinery), tier 2, only in a system with such a ringed world, which becomes its world. And a
    facility, Asteroid port (tier 2, 6,400 t, in orbit of such a world): for a colony whose port is on the ground it is
    the colony's port in space, which it had not had.
  - Not here: the constructor of an asteroid port still holds by its world, not in the ring; a colony with a station cannot
    yet grow it into, or add, a second port in space (a system has one). 20 checks in `tests/rifthelm_geode_t.js`.
- **0.9.97: the construction ship and the fleet carrier remodelled** (the owner, 2026-12-23: "overhaul the models and artwork for
  carriers and construction ships"). 0.9.96 is #279's.
  - The construction ship over a colony's site had been the old plain wedge. It has a model of its own (`meshes.js`
    constructorShip): a truss spine from engines to bridge, two six-sided assembly rings in hazard yellow with a floodlight at
    each corner, four crane booms holding a hull plate, containers of building stock, tanks and radiators. It lies level with
    the world it builds over (it had lain as the galaxy's axes fell), and its target picture is drawn from the same model.
  - The small factions' fleet carrier (`HULLS.carrier`): a flight deck its whole length and width, lit along both edges, with a
    line of dashes and four pads; a hangar deck under it, its bays lit along both sides and at the bow; a stepped island to
    starboard with its bridge and mast; tanks under the keel; six engines. Its outline (what it collides with) is a quarter
    taller (H 0.12 to 0.15) so the island has room; every vertex is still inside it.
  - 11 checks in `tests/rifthelm_yardmodels_t.js`. A pilot's own carrier gets its model with its docking (the carriers plan,
    Part 3, items 2 and 3).
- **0.9.96: a fleet carrier of your own, to buy** (docs/plan-rifthelm-carriers.md Part 3, its first PR; the owner, 2026-12-23).
  At a shipyard that builds capital ships, a "Fleet carrier" card: 250,000,000 SU in the port's coin (the owner, 2026-12-26; 3,000,000,000 at first), named
  by the pilot, one to a pilot, no upkeep; six services fitted once each for a price; sold back for half. Kept in the save.
  It cannot be seen, docked at, loaded or moved yet: those are the plan's next PRs (`carriers.js`; 17 checks in
  `tests/rifthelm_carrier_t.js`).
- **0.9.95: Flashpoint 0.35.0, Bulwark's gates and walls** (docs/plan-flashpoint.md Part 4b item 6's last; "The next items",
  entry 7). 0.9.94 is #276's.
  - Corewatch Beacon's two gates now stand closed (plate 1.2 m thick between their posts, 4,000 each), and the wall's two weakest
    stretches, either side of the sally port, are old blockwork under the walkway (6,000 each). A Carapace on a gate's road goes to
    that gate while it stands and batters it (its blow four times as hard on plate: 180), a Swellback's burst hurts what is within
    its 6 m (ten times its blast), and the Hivewalker smashes through a gate at once. Each shows three steps of wear (scorched,
    then holed or with blocks fallen out) and, at nothing, falls: the grid changes in the battle for the first time
    (`fp-halls.js` BREAKS and setBroken), and the ways go through. While a gate stands, the rest of its road's Riftborn go round
    by the sally port. The quartermaster mends them between waves, a residue for each 50 points (a broken gate 80); the HUD lists
    what is hurt.
  - Tested in `tests/flashpoint_walls_t.js` (21 checks) and `tests/flashpoint_walls_browser_t.js` (8 checks; port 8969).
- **0.9.94: colonies can be built again** (two faults found filming the colonies; no new feature). Since 0.9.82 the target display
  kept its ship pictures in a plain `{}` by role: a colony's constructor ship has the role `constructor`, which found Object's own
  constructor there, and the HUD failed on every frame from the moment a beacon was dropped, so no goods could be handed over
  (tests/rifthelm_groundcolony_t.js checks 5 and 6, red on GitHub since). The cache now has no prototype. And the colonial office's
  "Start building" failed on every click: the click handler's `pick` (a marker on the ship plan, 0.4.5) hid the office's own
  `pick`; it is `slotPick` now, and the colony test presses the button (check 10b).
- **0.9.93: Flashpoint 0.34.0, the armoury's view and the Retro Carbine's cutaway** (docs/plan-flashpoint.md Part 3d, item 14). 0.9.92 is #273's.
  - The fitting screen shows the weapon in the slot looked at turning slowly (`fp-armview.js`, a renderer of its own as the
    starport's paint preview has), as fitted: its sight, and the Retro Carbine's magazine, drum or cassette by its tier. Still where
    motion is reduced or power is low.
  - The Retro Carbine's view has a **Cutaway** switch: the owner's blueprint's own section, in its pixels, with the mid-stroke cycle
    running 30 times slower than it fires (4 s a shot, 1.5 s between): the hammer let go and cocked again, the forward assembly and
    its rod driven back 4 cm to the shoulder, the rear assembly pushed on alone 5 cm against the stock's spring and caught again,
    the rod's spring squeezed then stretched, the case drawn back and thrown up out of the top, the rounds rising and the top one
    pushed home. The step is named under it (Part 3d's nine: Fire to Gather and lock, then Ready); where motion is reduced a
    Next step button steps through them.
  - Tested in `tests/flashpoint_arms2_t.js` (checks 111 to 116) and `tests/flashpoint_arms2_browser_t.js` (checks 39 to 41).
- **0.9.92: low wakes** (docs/plan-rifthelm-cruise.md, Part 3). A ship you have targeted that drops out of cruise leaves one
  where it dropped, for two minutes: rings of light and a mark in cruise with its time left, and a navigation target. The
  navigation key takes a new one first (and the radial menu has "Follow the low wake", for a gamepad and touch); the orrery
  shows it while it is targeted. Come to it in cruise and you drop out 1.2 km short of the point, facing it, with the ship
  there and your target again. A contest's ends leave them too: whichever of the two you had targeted, if it dropped.
  - Nothing slows a ship in the open, so the way to a low wake does, as a surface would (`scene.js` `cruiseLimitTo`): less
    the further off the nose, and not once past it.
  - *Chosen:* the ship is as it was when it dropped until you come within 25 km, and flies on from there; a wake never takes
    the navigation target's place by itself, and used or faded, it gives it back to what it was; cruise assist lets go when
    the wake it flies to fades.
  - A target that slows out of sight on its way in is a lost contact (item 4a), and leaves none: match its speed.
  - Between a wing's pilots: with Part 7.
  - Tested in `tests/rifthelm_cruisers_t.js` (28 checks) and, in the game, `tests/rifthelm_lowwake_browser_t.js` (port 8786).
- **0.9.91: Flashpoint 0.33.1, the game kit 1.8.0: the mouse held for as long as the game wants it** (the owner, 2026-12-23:
  Flashpoint's mouse capture lost again, on the Chromium desktop). Found with real keys in Chromium, shell, desktop and game
  together: Chromium gives the mouse back to no one for about a second after Esc, and never for Esc itself. A battle asked
  once as it went on, the one refusal counted twice, and after two the keys never asked again: the battle ran with the pointer
  loose. Rifthelm's mouse flight gave up for good after one refused click. Now a game says that it wants the mouse
  (`RG.holdMouse`) and the kit sees to it, ten times a second and at each click and key, with no last try; "Click to take the
  mouse" shows whenever it is loose. Also: a late answer to the kit's hello is taken (without it the mouse was asked of the
  wrong place all session), and a mouse the desktop holds unknown to the game is taken or given back.
  - Its other half is the desktop's (RudolfOS `shell26.js`): a capture's end that arrives late, taken for the next one's.
  - Tested in `tests/gamekit_mousehold_browser_t.js` (port 8785).
- **0.9.90: the cruisebreaker's contest** (docs/plan-rifthelm-cruise.md, Part 6), played by you or by the computer's pilots on
  either side. The two are held at one speed; the attacker keeps the marker in a 6° ring, the defender steers a red
  crosshair (where the attacker's nose points) off the middle, and both watch one meter: 8 seconds held wins it, 8 evaded
  loses it, and after 25 the defender has it. An escape throws the attacker out alone; a forced win throws both; holding
  the cruise key for half a second before the notch at three quarters yields, and both drop clean. Thrown: 3, 4 or 5
  seconds by difficulty, tumbling, with the view blurred and dark and nothing answering.
  - Hunters come for you when you have cargo (pirates), a bounty here (the police) or bounties of 2,000 SU (bounty
    hunters); the Riftborn always. They warn you for three seconds, not in your first 25 in cruise, nor for two minutes
    after a contest. Two of the computer's ships may be seen at it, a line of light between them.
  - The defender's turning swings the line between the two with a lag of about four seconds, longer for a nimble ship held
    by a slow one, so the hulls alone do not decide it. An attacker who presses the cruise key lets go, and is thrown.
    Too near a world, a port or the star, both drop there, clean.
  - Filming it (the plan's Part 9) showed two faults, mended here: one against one, two of the computer's ships fought for
    ever, their shields back between passes, so rivals pulled out together are fitted as a war's ships are and their hits on
    each other count three times; and the ring, markers and lights of 0.9.87 to 0.9.90 were misplaced at any HUD size but 100%.
  - Known: the balance was set against a stand-in pilot (it wins a little over 6 in 10 at Normal), not yet a person.
  - Tested in `tests/rifthelm_cruisers_t.js` and, in the game, `tests/rifthelm_cruisecontest_browser_t.js` (port 8784).
- **0.9.89: the Cruisebreaker** (docs/plan-rifthelm-cruise.md, Part 5). An internal module, sizes 1 to 3, grades C to A,
  from 18,000: size 1 holds ships up to M, 2 up to L, 3 any. By a targeted ship in cruise, three lights: in range (8, 10
  or 12 seconds of flight by grade), in line of sight, slow enough (its share of your speed beside the most you can hold,
  which moves with the module and the two ships' mass). With all three lit and the ship within 30° of the nose, its key (4,
  or the radial menu) pulls it out: until the contest (0.9.90) both simply drop together. On a ship that has done nothing,
  where there is law, it is an assault. The one pulled out rests its drive for 10 seconds; a merchant with two guns or
  more turns and fights.
  - Known: the breaker safety between a wing's pilots is a rule here (`RiftCruisers.safety`, tested) with no switch in
    Settings yet: wing pilots cannot be targeted for it until the plan's Part 7 sends contests over the network.
  - Tested in `tests/rifthelm_cruisers_t.js` and, in the game, `tests/rifthelm_cruisebreaker_browser_t.js` (port 8783).
- **0.9.88: the computer's ships cruise** (docs/plan-rifthelm-cruise.md, Part 2). Two to eight at once by the system's ports,
  law and wars: traders, smugglers and hunted ships between its port and worlds; pirates, patrols, the navy, marshals and
  bounty hunters along the same lanes, at most half of them; only the Riftborn in the Rift. A trader seen leaving a port
  goes on in cruise, the same ship, and one that arrives at the port you are by comes into normal space and goes in to dock.
  - Known: smugglers and hunted ships pass for traders until scanned; a hunted ship's hull is an explorer's.
  - Tested in `tests/rifthelm_cruisers_t.js` and, in the game, `tests/rifthelm_cruise_traffic_browser_t.js` (port 8782).
- **0.9.87: cruise is a space of its own** (docs/plan-rifthelm-cruise.md, Part 1). `cruisers.js`: who sees whom in
  cruise (the sight ratio, sensor reach, worlds and rings in the way) and, for the parts that follow, how the computer's
  ships fly there, the cruisebreaker's conditions and the contest. From cruise, normal space's ships, rocks, canisters and
  shots are neither drawn, targeted nor on the scanner; from normal space, nothing in cruise is. Ships in cruise are drawn
  in their direction at a few of their lengths off, with a drive trail; one going too much faster is a streak.
  - Known: a wing's pilots are told apart by their speed (over 1.8 km/s is cruise), and a wing's guest meets none of the
    computer's ships in cruise yet: they come from the host's game (the plan's Part 7).
  - A debug session's clock can be stopped and stepped (`RiftDebug.step`), for `tests/cruise_harness.js`.
  - Tested in `tests/rifthelm_cruisers_t.js` and, in the game, `tests/rifthelm_cruise_browser_t.js` (port 8781).
- **0.9.86: Flashpoint 0.33.0, makers' looks** (docs/plan-flashpoint.md Part 2c item 4 and Part 2b item 4, "The next items"
  entry 6). Every item above Standard is worn with its maker's colour band and stencilled tag (a great power's from its flag:
  the field's colour, its emblem's device as the mark; a corporation's its own hue and one of six marks), and every tier
  with its finish: Standard plain, Advanced trimmed in bright metal, Prototype with lit seams, Contraband scuffed and
  unmarked; on the plates (the frame's maker), the pack (the jump jets') and each weapon, in first person too. The fitting
  screen shows each item's look. Looks only: no new hit boxes, nothing in Rifthelm's own game changes.
  - Tested in `tests/flashpoint_looks_t.js` (23 checks) and `tests/flashpoint_looks_browser_t.js` (8 checks; port 8967).
- **0.9.85: a wing's guest cannot say that another pilot has left** (the owner, 2026-12-22: "Fix the Rifthelm issue"; found while
  reviewing Rudolf OS's LAN relay, RudolfOS #1460, which has the same fix). A guest's message with a second `"t"` in it, `"left"`,
  `"joined"` or `"error"`, was read by the host as the relay's own word. The online relay (`tools/duel-relay`) writes the kind last too;
  the game hears no pilot's message whose kind is not the one at its start, so a host is safe with an older relay as well.
  - Tested in `tests/rifthelm_duel_relay_t.js` (22c, 22d), with the real relay.
  - A relay already online needs deploying again.
- **0.9.84: Flashpoint 0.32.0, the Retro Carbine** (docs/plan-flashpoint.md Part 3d, the owner's rifle from their own blueprint;
  items 1 to 13 and 15 to 18; the armoury's cutaway view, item 14, is the next PR). 0.9.83 is #263's.
  - The rifle (`retro`, a primary of the gatling family): two ways to fire (`modes`; M, the weapon button held on a gamepad, or the
    touch Mode button), 0.135 s a shot either way, 19 a round, 28 rounds and 140 more; slugs at 520 m/s to 260 m. Single shots aimed
    at 0.3 (0.5 on automatic) with 70% of the kick; on automatic through its own riding rear sight, a fifth wider after a run's first
    shot (an optic on the fixed shroud, reflex or 2×, has no such cost). A rolling recoil (0.014, rising over 20 ms, a quarter again at
    52 ms). Two reloads: 2.4 s with a round chambered, 2.9 s from empty (the hammer's dry click, then the charging handle 0.45 s before
    the end). Its tiers' own magazines: 28, 30, 56 (a drum: 10% slower to the eye), 84 (a cassette: 20%, and 4% slower to carry).
  - The model follows the blueprint point by point; apart: the tall forward bolt assembly with its rugged rear sight (forked over the
    port on top), the rod, the selector, the trigger, the magazine, drum or cassette. Its animation is Part 3d's table: the gas puff,
    the cover and rod back 4 cm from 6 to 30 ms and home from 82 to 112 ms, the brass case up out of the top at 42 ms with a wisp, the
    selector, the trigger, the magazine rocked forward and out and the new one rocked in, the rear sight pulled to charge it.
  - Bots: each side's first in team deathmatch (king of the hill keeps its bots: its battles came out too short); single shots past
    80 m (110 with a drum or cassette), automatic inside; it looks for a target out to 120 m.
  - Tested in `tests/flashpoint_arms2_t.js` (checks 91 to 110) and `tests/flashpoint_arms2_browser_t.js` (checks 29 to 38).
  - Mended before its merge, at the owner's word (2026-12-22): the Prototype's drum now lies along the barrel (it was built
    with its axis across the rifle), and the Contraband's cassette is a twin drum, a tower with a drum each side, after the
    picture the owner gave (it was a flat box, the plan's guess). `tests/flashpoint_arms2_t.js` 107a and 107b.

- **0.9.83: what a targeted ship tells you, by scan; passengers** (the owner, 2026-12-22: "Wingmates and friendly ships
  will show their detailed information immediately when targeted, where neutral/hostile ships have to be passively scanned
  for it. Full information, specifically bounties, cargo, passenger info, etc will only immediately be available for
  wingmates, while friendly/neutral/hostile ships will have to be actively scanned." And, answering what each means: "An
  unscanned neutral/hostile ship only shows the colored wireframe/orientation and closing-speed/distance (no health, cargo,
  bounty, etc)"; "A passive scan is conducted over a brief period of selecting the target ship while holding it within the
  targeting FOV (4 seconds)"; the active scan is the warrant and manifest scanners; passengers "on the manifest scanner in
  a separate tab from cargo, with wanted passengers showing a red wanted icon").
  - **Three depths** (`manifest.js` `tier`):

    | A targeted ship | Shows |
    | --- | --- |
    | a contact: neutral, hostile or a wingmate's foe, not yet scanned | its wireframe in its colour, its distance, its closing speed |
    | identified: after a passive scan; a friendly ship at once | also its name, its kind, its shields and armour, its modules to aim at |
    | in full: after an active scan; a wingmate at once | also its bounty (warrant scanner), its cargo and passengers (manifest scanner) |

  - **A contact** is named "Unidentified ship" in the target panel and in the "Target:" line. Its half rings, its bars
    and its sub-target are not drawn. The brackets, the lead marks and the scanner's blip are as before.
  - **Three arrows round an identified ship** (the owner, 2026-12-22: "When a ship has been passive scanned or is
    friendly/in-wing, the ship itself shows in the player's view with three small arrows of the same color as the wireframe
    surrounding it in a 3D space, sharing the ship's orientation. These three arrows are viewed by the targeting pilot as one
    triangle directly in front of the ship, with two diagonally offset behind the ship on either side. The gaps between the
    pilot's HUD triangles and the targeted ship are small but proportionate to the size of the ship being targeted").
    - They are placed in the ship's own frame (`wire.js` `arrows`) and turn with it: one ahead of the nose, two behind
      the stern off each side, all pointing the way the ship does. Each is a small arrowhead of six edges, so it reads
      from any side.
    - The forward arrow is solid and the two behind are outlines, fainter (the owner, 2026-12-22: "The forward arrow
      will be solid/filled, with the rear arrows remaining wireframe. They will also be a bit more faded"): at 55% of
      the forward one's strength, to start with.
    - An arrow is 14% of the ship's length, and the gap 16%; off the sides, a third of its length and the gap. A ship
      too far for that to be seen has them at 9 px and 5 px.
    - *Chosen:* they take the place of the corner brackets on an identified ship; a contact, a port and everything else
      keep the brackets. The name and distance beside them, and the missile lock's ring, are as before.
  - **The passive scan:** the ship targeted and held inside the targeting circle, a fifth of the view's height round
    the reticle (about 15.6° from the nose at a 70° view; the gimbals' circle), for 4 seconds. The circle is drawn while
    a contact is targeted, with the scan's progress round it, and the panel counts it up. Out of the circle, or with
    another target taken, it starts again from nothing. It needs working sensors and does not run in cruise. Once
    identified a ship stays so until the system is left.
  - **The active scan** is the scanners as they were: within 3 km for 3 seconds. Each gives its own part, to a
    friendly ship too. It identifies a contact as well, with no passive scan first.
  - **Mended on the way:** the scanners had stopped running. Their step read the navigation target, which is never a
    ship since ship and navigation targets were parted. They read the ship target again.
  - **Passengers** (`manifest.js` `passengers`): a ship built for passengers or colonists carries half to all of what its
    size seats (2, 4, 12, 30, 60); a smuggler's ship sometimes carries one to three; a freighter one time in four takes one
    or two; warships, pirates and the Riftborn none. About one in twenty is wanted, one in three aboard a smuggler, for
    200 to 5,000 in the system's currency. They are made from the ship itself, so everyone who scans it finds the same
    people. Their names are made up from syllables.
  - **The manifest** is a panel above the target's, with two tabs, "Cargo" and "Passengers", each with its total; a key
    turns between them (`manifest`, the comma key to start with, rebindable; also on the radial menu). A wanted passenger
    has a red wanted icon (a pair of justice scales in outline; the owner, 2026-12-22: "a set of wireframe justice scales,
    similar to ⚖️ but simplified") and their bounty in red, and is listed first; the Passengers tab's name carries the icon when
    anyone aboard is wanted, whichever tab is open. On a phone there is no room for the panel: the target's box has one
    line with the cargo and how many are aboard and wanted.
  - **A wingmate** is known in full the moment they are targeted. Each pilot's game tells the wing, every 3 seconds,
    what its own ship owes and carries (its bounties and the twelve largest lots of its cargo: `manifest.js` `about`,
    riding with the member's state). What arrives is checked whole and refused if anything in it is not sound; the
    host passes on only what it checked, one pilot's record a time in turn.
  - **Reviewed by a second Claude session before the merge, and mended from what it found:**
    - *A guest could end the wing.* Sizes were counted in characters, and the relay counts bytes and closes whoever
      sends more than 8,192. A record of long names in three-byte letters passed every check and pushed the host's
      next message over. Now a record is held to 900 bytes; a name with markup or a control character is refused; the
      limits are what an honest game sends (8 currencies, 12 lots, no passengers yet); the wing's state is fitted in
      bytes (`wing.js` `fit`, `net.js` `send`), and what the ships carry is the first thing left out.
    - *A guest could speak as another pilot of the wing* (there before this version, in every relay). The relay wrote
      the guest's seat before the guest's own text, and a guest's own `"f"` after it was the one read. The relay now
      writes the seat first and last (`tools/duel-relay/protocol.mjs`), and the game refuses a message whose seat is
      not the one at the start of its text (`net.js` `seatOk`), which holds with a relay not yet mended. **A relay
      already put online must be put out again, and Rudolf OS's own LAN relay has the same fault** (its own pull
      request there).
    - A good named "constructor" no longer garbles the cargo's rows.
  - Chosen here, for the owner to overrule: a duel's rival counts as identified; a passive scan has no range limit
    beyond being targetable; a wanted passenger is shown and nothing more follows from it yet; players carry no
    passengers yet, so a wingmate's tab is empty.
  - Tested in `tests/rifthelm_manifest_t.js` (34 checks) and, in the game, `tests/rifthelm_scan_browser_t.js` (24
    checks; port 8770); `tests/rifthelm_wire_t.js` (28) and `tests/rifthelm_targetscope_browser_t.js` (16) follow it. The relay's test,
    `tests/rifthelm_duel_relay_t.js`, has the forged seat (28 checks).
- **0.9.82: the target display** (the owner, 2026-12-22: "Targeted ships, ports, and other assets will be displayed in the
  bottom-left of the screen alongside the nav-target indicator and the radar show their wireframe models in the orientation
  that they are facing relative to the player's own view. If the asset has a health pool, it displays in two semi-circular
  bars on either side of the target display (cyan on the left for shields, red on the right for armor). The health values for
  shields/armor will also be numerically displayed ranging from 0-100 percent by small numbers in an LCD-style font above
  and slightly offset from both semi-circular health bars").
  - **The wireframe** (`wire.js`) is made from the model the renderer draws, once for each kind of target and kept: a
    ship's own hull, a port (its spun and unspun parts each turning as they do), an asteroid, a wreck, a canister, a
    constructor; a world or a star is a globe of circles round its own axis, a ring or mining site flat circles, anything
    else an eight-sided marker. Only a model's rims and creases are kept, the longest 360 of them. Each frame the lines are
    turned by the target's own heading and then by the pilot's view, so it is seen as it lies to the pilot: nose away when
    it flies the pilot's way, and rolling as the pilot rolls. Far lines are faint and near ones bright.
  - **Where:** beside the flight panel, between it and the scanner, with the navigation target's name and distance on a
    line above it. Where the scanner leaves no room (a window under about 1,240 px wide), it stands above the panels at
    the left. On a phone it is in the target's own box, which is wider for it. With no ship targeted it shows the
    navigation target.
  - **The half rings:** only a target with a health pool has them, which today is a ship. Shields fill the left one in
    cyan and the hull, as its armour, the right one in red, each from the bottom up. A ship with no shields has the
    armour's ring alone. Their percentages (0 to 100) stand above the rings at their outer shoulders, in seven-segment
    digits drawn by the game, with the unlit segments showing faintly. The target panel's two straight bars are gone
    where the rings are shown; its other lines stay.
  - **The wireframe's colour is what the ship is to you** (the owner, 2026-12-22: "targeted wingmates show as cyan,
    friendly/allied ships show as green, neutral ships show as amber, and hostile ships show as red. Ships that are hostile
    towards a wingmates but not towards you (such as if a wingmate has a bounty and system police scan and attack them)
    show as purple when targeted").
    - Friendly or allied: of your own power, or of one your power is on good terms with, as the scanner's green is.
    - Hostile to you: by your own record, in a duel, or a ship that is after you.
    - Purple, the wing's foe: after a wingmate and not you. For a guest this also covers a ship hostile by the host's
      record alone. The host now tells its guests whom each ship is after (one more number with each ship, the seat;
      `wing.js` `packNpc`, checked on arrival), since a guest could not tell before. The target panel reads "HOSTILE TO
      THE WING".
    - What is not a ship stays cyan. The colour-blind palettes keep the five apart.
    - Nothing else that "hostile" decides has changed: the brackets, the scanner, the nearest-hostile key and cruise.
  - Chosen here, for the owner to overrule: the display's size (50 px radius, 38 in a small window, 30 on a phone); the
    hull counted as the armour; ports, worlds and the rest in cyan; the ring for shields left out when a ship has none.
  - Cost: turning the largest wireframe to the view takes under 0.1 ms a frame.
  - Tested in `tests/rifthelm_wire_t.js` (21 checks) and, in the game, `tests/rifthelm_targetscope_browser_t.js` (16
    checks; port 8764).
- **0.9.81: Flashpoint 0.31.0, raids from both sides** (docs/plan-flashpoint.md Part 5 item 11, "The next items" entry 5).
  - A colony's raid is one raid on its day, fought from the air here and on its ground in Flashpoint. The galaxy record keeps
    both: the air's side in `world.raids` (`raids.js` `keep`; `{id, col, day, n, won, got}`, one a colony's raid day, the first
    kept; merged by id, read by Flashpoint, the last 200; joined into the pilot as `P.raids` and kept out of the pilot's own
    save), the ground's in `world.defence` as before. A merge now also brings the other game's ground defences into the pilot.
  - A raid on a colony's own port, beaten in the air (every raider down or gone, with or without the pilot's help), is
    recorded as won; looted, or left to the raiders, as lost with what it took. Lost in the air after the port was held on the
    ground, it takes half the loot; after the port was lost on the ground, nothing (a port is looted once a raid).
  - The day's roll counts the colony's ground defences of the days before it, as Flashpoint's does, and anyone's colony.
  - In Flashpoint: beaten in the air, half as many raiders' ships come down (rounded down; a raid of one ship is fought in two
    waves, 3 and 5); lost in the air, the board says the port was looted, a defence held gives half the air's loot back to
    the port's stock, one lost takes nothing more.
  - The colony panel: its ground defence (or that none was fought this season) and its last three raid days from both sides.
  - Tested in `tests/flashpoint_bothraids_t.js` (23 checks), `tests/flashpoint_bothraids_browser_t.js` (7 checks; port 8963)
    and `tests/rifthelm_bothraids_browser_t.js` (7 checks; port 8965).
- **0.9.80: Flashpoint 0.30.0, the neutron lancer** (docs/plan-flashpoint.md Part 3c, items 5, 10 and 11 to 14 for it).
  - The lancer (a heavy weapon, heavy frames only, a family of its own, `neutron`): one round in the chamber and five cells
    besides; after each shot it loads the next at once, 4 s while its six coils light and whine rising, then chime. No
    magazine (`feed: 'single'`), so its better tiers charge faster. Braced at the hip, it slows its carrier to 0.85, kicks
    hard (0.14, seen in the suit's shoulders), and can't be fired sprinting or off the ground on jump jets.
  - Its shot (`fp-battle.js` `beam`): a straight beam traced at once to the first wall, floor, rock or hull, or 260 m, that
    hangs 0.4 s, white-violet with a faint ionised glow. 400 a hit, none of it held by a shield (`FAM.neutron`, `through: 1`:
    the shield left as it was), through Riftborn shells and plates whole (`fp-bulwark.js` `taken`), and through up to four
    bodies, each taking 85% of what reached the one before (400, 340, 289, 246). Allies in its line are passed unhurt; a
    downed enemy in it is finished. Against the Dreadnought's convoy it is a heavy weapon.
  - In the halls (team deathmatch) each side's seventh bot wears a heavy frame and carries it beside its carbine: drawn for
    two or more enemies in its line, or one with 300 or more health, never at a lone light suit past 60 m; its coils charge
    in the background.
  - `fp-tdm.js`: a bot stuck in the halls is moved toward another way only to where it fits (the old move could put a body in
    a wall; a lancer's path on the habitat found it).
  - Tested in `tests/flashpoint_arms2_t.js` (checks 69 to 89) and `tests/flashpoint_arms2_browser_t.js` (checks 23 to 27).
- **0.9.79: Flashpoint 0.29.1, a ground battle's pulses in Rifthelm** (docs/plan-flashpoint.md, "The next items" entry 4's
  second part; Part 5, item 7's other half).
  - A king-of-the-hill battle in an assault keeps its cannon's story (`fp-battle.js` `S.story`: who holds it from when, each
    pulse fired; the hulls it began with; its length), put in the record's entry for the battle the attacker's way
    (`assaults.js` `tale`, its log entry's `b`; only the latest battle's kept, none once the assault is settled; `taleOk` checks it).
  - A pilot coming to the assault that day (no visit since: `story`) sees that battle below from its start: the ships at the
    hulls it began with, the cannon taken and lost and its pulses fired when they were, each landing pulse taking its share of
    what the battle took of that ship, so they end where it left them; then the computer's battle goes on (`orbit.js` `ground`).
  - The record never gets back hull the battle took: a visit's hulls are recorded less what the story still owes (`owed`).
  - Tested: `flashpoint_pulses_t.js` (22 checks), `rifthelm_pulses_browser_t.js` (9; port 8961).
- **0.9.78: Flashpoint 0.29.0, the rotary grenade launcher** (docs/plan-flashpoint.md Part 3c, items 2, 9 and 11 to 14 for it; 0.9.77 was PR #252's, which became 0.9.79).
  - The launcher (a primary): six grenades in a drum turned a click by its spring at each shot and each round loaded; one a pull,
    0.6 s apart; loaded a round at a time through its gate (0.55 s each, as the shotgun's `load`); no magazine, so its better
    tiers load faster.
  - A grenade (`arm`): a slug with the world's whole gravity and a little drag (its longest throw about 120 m); armed past
    6 m it bursts on what it strikes; before that it bounces as a hand grenade and bursts 1.5 s after it was fired. Its blast
    is today's `blast()`: 85 at the middle in 3.5 m, less to the edge, stopped by cover.
  - Its flip-up ladder sight, marked at 25, 50 and 75 m for the battle's own gravity (`fp-arms.js` `ladderOf`); no other
    sight fits it.
  - In king of the hill each side's seventh bot carries it with a pulse pistol: grenades at two or more together or at one
    behind cover, from 15 to 90 m; the pistol for anyone else.
  - Its model (drum, gate and ladder apart), the HUD's row of grenades and ladder marks, its sounds (thump, the drum's click,
    the gate, each grenade going in, a bounce), its words in nine languages.
  - Tested: `flashpoint_arms2_t.js` (68 checks), `flashpoint_arms2_browser_t.js` (21).
- **0.9.76: Flashpoint 0.28.1, the shotgun's look, and weapons with no magazine** (the owner, 2026-12-21; #249 was merged
  before this reached it).
  - The lever-action shotgun looks more of the setting: a vented shroud and ported brake, lit strips, a ribbed fore-end, a
    skeleton stock, and a pip lit for each shell in the tube. Still lever-action; the wood is gone.
  - Weapons with no magazine (`fp-arms.js` `feed`: the revolver's cylinder, the shotgun's tube): their Advanced, Prototype
    and Contraband copies hold no more rounds and load faster instead (`fp-gear.js` `quick`; `vary` 'reload').
  - Tested: `flashpoint_arms2_t.js` (47 checks).
- **0.9.75: Flashpoint 0.28.0, the lever-action shotgun** (docs/plan-flashpoint.md Part 3c, items 4, 7, 8 and 11 to 14 for it).
  - The shotgun (a primary): six shells, each eight pellets of 11 that fall off from 12 m to a quarter at 32 m; the lever
    worked for 0.75 s between shots; a ghost-ring sight, and a reflex at most.
  - Loading a round at a time (`load`): the action opened, then a shell every 0.5 s; a pull of the trigger stops it after
    the shell in hand and fires; a sprint or a swap stops it where it is.
  - Pellets (`pellets`): each a slug of its own; one shot counted and one hit told for the shell.
  - In the halls each side's fifth bot carries it in the carbine's place, fires within 20 m and goes to its enemy.
  - Its model with the lever apart (swung after each shot, held open while loading), the HUD's row of shells, its sounds,
    its words in nine languages.
  - Tested: `flashpoint_arms2_t.js` (43 checks), `flashpoint_arms2_browser_t.js` (16).
- **0.9.74: Flashpoint 0.27.0, the burst rifle and the magnum revolver** (docs/plan-flashpoint.md Part 3c, items 1, 3, 6
  and 11 to 14 for these two; 0.9.72 is the frame-rate plan's Part 8, 0.9.73 PR #244's keys).
  - The burst rifle (a primary): three rounds a pull, 0.07 s apart, then 0.42 s; a pull made meanwhile waits for it; 17 a round,
    24 a magazine. The magnum revolver (a sidearm): 48 a shot, five in the cylinder; its speedloader empties the cylinder into the
    reserve and fills it whole, so no round is lost; `flashpoint/fp-arms.js`, `fp-battle.js`.
  - Their models (a bullpup; a long-barrelled revolver whose cylinder turns a fifth a shot and swings out to load), sounds, the
    HUD's rounds (bursts in threes; the five chambers), words in nine languages; the market sells them as the rest.
  - Bots: in king of the hill and team deathmatch the last of each side's eight carries the burst rifle (fired in bursts, never
    past 160 m) and the marksman a magnum, drawn for an enemy within 20 m (fired a shot at a time, never past 70 m).
    Dreadnought and a colony's defence keep 0.26's bots until their sides are weighed again.
  - Tested in `tests/flashpoint_arms2_t.js` and, in the game, `tests/flashpoint_arms2_browser_t.js` (port 8957).
- **0.9.73: Flashpoint 0.26.2, the game kit 1.7.1: a battle keeps its keys** (the owner's third report, 2026-12-21:
  aiming stopped the movement keys again on the Chromium desktop).
  - The kit's `RG.wantKeys(on)` asks the desktop to send on each key that lands outside the game's frame; the kit makes
    the `keydown` or `keyup` in the game (`relayedKey`). Rudolf OS's side is RudolfOS #1418.
  - Flashpoint asks for its keys for as long as a battle's controls are on (`fp-input.js` `setActive`).
  - The input readout marks such keys "(sent on)".
  - Tested: `flashpoint_input_browser_t.js` check 6c (9 checks).
- **0.9.72: Flashpoint 0.26.1, what fills the screen** (docs/plan-rifthelm-perf.md, Part 8).
  - `render.js`'s `F.debugOff` switches (for measuring only) leave out one piece of a frame at a time: the clear, the sky,
    the glows, the sprites, the solid items, the faded items, the running lights, the sharpening pass, the multisampled
    frame. No game sets them; the picture is unchanged.
  - Measured on the bench's five scenes: the solid items are 51% to 94% of the frame, Flashpoint's sharpening pass 16% to
    45%, the sky, glows and clear a few per cent. Nothing that keeps the same picture gained; the faces turned away (up to
    half the station's frame, 0 to 4 pixels changed) wait on the owner's choice.
  - `tests/rifthelm_fill_browser_t.js` (10 checks; port 8953).
- **0.9.71: Flashpoint 0.26.0, strafing runs and the ship going down** (docs/plan-flashpoint.md, "The next items" entry 4's
  first part; Part 5, items 6 and 7).
  - In a battle under an assault's orbit, the side holding it past +0.4 gets a strafing run (J; on a gamepad the strike's
    button while aiming; a touch button): a fighter diving along a 40 m line its leader marks, its fire walking the line in 2 s,
    120 to each enemy on it (60 at 3 m off it); every 180 s, charging only while the orbit is held so; `flashpoint/fp-strike.js`.
  - A carrier sunk from the ground goes down overhead as in Rifthelm (`orbit.js` `sinkFx`, now loaded by Flashpoint's page):
    the cascade, the larger ringed blast, the ship gone; its escorts scatter. The pay slip waits for it (8 s).
  - Rifthelm's side, a ground battle's pulses climbing to the ship in Rifthelm from the record the battle leaves, is the
    entry's second part, still to come.
  - Tested in `tests/flashpoint_strafe_t.js` and, in the game, `tests/flashpoint_strafe_browser_t.js` (port 8959).
- **0.9.70: Flashpoint 0.25.0, what orbit does to the ground** (docs/plan-flashpoint.md, "The next items" entry 3; Part 5, item 6).
  - In a battle under an assault's orbit (king of the hill and Dreadnought), each side's squad leader (the player on their
    side; else the lowest-numbered bot standing) calls an orbital strike on a marked point (a 12 m circle shown for 3 s, then a
    lance lethal inside 6 m, falling off to 12 m; 120 s) and a supply drop (a pod with ammunition, a shield charge and one
    injector dose; 90 s), on B and H (the D-pad's left and right; touch buttons); `flashpoint/fp-strike.js`.
  - The orbit weighs on them (`assaults.js` effects): cooldowns x (1 - 0.5c) for the holder, x (1 + 0.5c) for the other; past
    -0.6 no strikes and the pods 3 s later. The Dreadnought defenders' own strike charges with their orbit and lands up to
    10 s later under the attackers'.
  - Rifthelm's side: a pilot's visit to an assault now keeps whose shields are stripped (`inOrbit`'s `x`, `assaults.js`
    `stripped`), so a Flashpoint battle that day finds that ship open to the cannon (1/20 of its hull a pulse, not 1/30).
  - Tested in `tests/flashpoint_strikes_t.js` (37 checks, with the bots' battles at -0.8, 0 and +0.8) and, in the game,
    `tests/flashpoint_strikes_browser_t.js` (12 checks; port 8957).
- **0.9.69: Flashpoint 0.24.1, repeated things in one draw** (docs/plan-rifthelm-perf.md, Part 5).
  - Running lights in one instanced draw; items that share a mesh id and need no per-item extras (bullets, debris, rocks,
    relays) drawn instanced from a buffer of offset, rotation, light and ambient; the solid items keep their order.
  - Flashpoint's halls' fixed scenery in 42 m pieces: a few large meshes, far versions past 28 m and culling by area kept.
  - The 2D-canvas fallback unchanged; `tests/rifthelm_batch_browser_t.js` (9 checks; port 8947): the same picture pixel
    for pixel on the bench's five scenes.
- **0.9.68: Flashpoint 0.24.0, the orbit overhead** (docs/plan-flashpoint.md, "The next items" entry 2; Part 5, item 9's first
  half; 0.9.66 and 0.9.67 are taken by the frame-rate plan's open pull requests).
  - A Flashpoint battle in an assault simulates its orbit from the assault's record (`flashpoint/fp-orbit.js`): the control on
    the battle's day, drifting by item 5's rules, each landed cannon pulse +0.02 for its side; what the pulses moved goes back
    into the record at the battle's end (`assaults.js` push), as a pilot's fight does.
  - The sky shows it: both capital ships, their escorts, tracer fire and fighters' trails, more on the side holding orbit; the
    shields shimmering. Low-power and software drawing: silhouettes, no fighters. The HUD's orbit bar beside the hull.
- **0.9.67: Flashpoint 0.23.4, shared corners on the graphics chip** (docs/plan-rifthelm-perf.md, Part 4).
  - `render.js` `upload` merges a mesh's corners whose position, normal, colour and texture point are byte-equal. A mesh
    is indexed and drawn with `drawElements` when merging saves at least 30% of its corners, with Uint16 indices under
    65,536 unique corners and Uint32 above; otherwise it stays `drawArrays`. Flat-sided hulls mostly stay as they are.
    The canvas 2D fallback is unchanged. `create`'s `index` option turns indexing off for the test.
  - New test `tests/rifthelm_index_browser_t.js` (11 checks; port 8945): the same picture pixel for pixel with indexing
    on and off on render.js alone (a sphere, a box, a hull) and on the bench's five scenes; unique corners uploaded before
    and after for planets, terrain, ground, bodies and hulls; `upload()` timed for the open field and the halls.
- **0.9.66: Flashpoint 0.23.3, simpler shading for plain items** (docs/plan-rifthelm-perf.md, Part 3).
  - `render.js` builds the solid items' shader with a `#define` for each feature (skin, paint, livery, city lights,
    atmosphere, spotlight, fade; Precursor stone and veins as before) and compiles the versions it uses once, at
    `create()`, each with its own uniform locations: nothing compiles mid-battle.
  - Each item draws with the version that has only its features; a rock, a wall or debris draws the plain one.
  - The solid items are grouped by version (the program changes once a group), nearest the camera first within each
    group (Part 2's order, a stable sort on lists of its own; `F.order` false keeps the order given); the faded items
    last, as before.
  - The 2D-canvas fallback is unchanged. The check: `tests/rifthelm_shaders_browser_t.js` (17 checks; port 8943).
- **0.9.65: Flashpoint 0.23.2, the nearest drawn first** (docs/plan-rifthelm-perf.md, Part 2).
  - `render.js` `frame` draws the solid items grouped by program, nearest the camera first within each group
    (squared distance from `F.cam.p`), sorting a copy; the faded items stay last, and `F.order` false keeps the
    given order.
  - Tested in `tests/rifthelm_order_browser_t.js` (4 checks; port 8941): the same picture pixel for pixel with the
    sort on and off, and draws unchanged.
- **0.9.64: Flashpoint 0.23.1, the bench** (docs/plan-rifthelm-perf.md, Part 1).
  - `bench.js` (RiftBench), shared by both games: frame times and their slowest 1%, and a meter that counts what a frame
    asks of the graphics chip.
  - Both games show the slowest 1% beside the frame rate, and Settings name the renderer, saying when it draws in
    software.
  - The bench itself: `tests/rifthelm_bench_browser_t.js` (8 checks; port 8890).
- **0.9.63: Flashpoint 0.23.0, travel** (docs/plan-flashpoint.md, "Built outside this list"; the owner, 2026-12-20).
  - Flashpoint's market go-to is now its own Travel screen.
  - A port's board is its holder's contracts, with a few from its allies and the powers near it (only the nearest powers
    at a free port).
  - The screens' background takes the port holder's paint, trim and emblem.
- **0.9.62: a commission's colours** (docs/plan-rifthelm-paint.md, Part 4: the plan done).
  - **What enlisting gives** (reputation.js enlist): the power's fleet colours, yours to keep, and its service colours,
    yours to wear while you hold its commission (paints.js owns). Both are free, and the shop lists them as owned.
  - **The bonus** (reputation.js paintBonus): flying either of them, every mission you complete earns the power a
    further tenth of the reputation it earned. That is +33 for one of its own (+30 and +3), +3 for someone else's, and
    +4.5 for a war mission. A colony finished for a sponsor counts too.
    - A **battle won** is an assault you take part in that is won for your commission's side. It counts as a war
      mission's worth (+4.5), as an assault earns war effort and no reputation of its own.
    - The mission's message says what the colours earned.
  - **When the commission ends,** its service colours go at the next dock (play.js portSeen, paints.js settle). Each
    of your ships goes back to the paint it wore before them, or to its own colours, and the save keeps that paint.
  - **Tests:** rifthelm_paints_t.js 23-30; rifthelm_paintshop_browser_t.js 9-10.
- **0.9.61: the paint shop** (docs/plan-rifthelm-paint.md, Part 3).
  - **The tab:** the shipyard's third tab, Paint, is for your own ship. It lists your own colours, the paints you own
    and the ones this port sells, each with its swatch and price.
  - **What a port sells** (paints.js): the yards' paints anywhere; a great power's fleet colours at its ports, to a
    pilot Neutral or better with it; a minor faction's paint at its own ports. Service colours and the pirates' paints
    are never sold.
  - **Prices:** a paint's share of the hull's value (2%; fleet colours 3%; a minor faction's 2.5%; a criminal group's
    4%), at least 400 SU, in the port's coin.
  - **Buying and wearing:** "Buy and wear" takes the price from the port's coin. Wearing a paint you own is free, on any
    ship, at any shipyard. Each ship keeps its own paint (P.ship.paint), and the save keeps the paints you own
    (P.paints).
  - **The preview:** the paint you choose is drawn on your ship, turning, by a renderer of its own in the panel (still
    where motion is reduced or power is low).
  - **The list** works by keyboard (Up, Down, Home, End) and on touch screens.
  - **Tests:** rifthelm_paints_t.js 16-22; rifthelm_paintshop_browser_t.js (8).
- **0.9.60: ships wear their paints** (docs/plan-rifthelm-paint.md, Part 2).
  - **Who wears what** (paints.js): a great power's marshals, patrols, flagships and navy wear its service colours,
    and its other ships its fleet colours. A minor faction's ships wear its own paint, a criminal group's raiders
    included. A pirate of no gang wears one of the pirates' two paints. Your wing wears your paint.
  - **What a painted ship shows** (render.js): its plating from its paint's plates, the band across its stern from its
    trim, its engines from its engine art, and its insignia. A painted ship no longer gets the two-colour overlay,
    since its colours are its paint's.
  - **Insignia** (meshes.js insignia): once on each side near the bow and once on top, on the largest face there.
    They read the right way round from outside, and there are none on an unpainted ship.
  - **Loading:** the 44 sheets load as a second texture array, at 256 px on low power.
  - **Tests:** rifthelm_paints_t.js 10-15; rifthelm_paints_game_browser_t.js (8): in the game, two powers' navies are
    told apart, and a navy from its traders.
- **0.9.59: the factions' paints** (docs/plan-rifthelm-paint.md, Part 1; the owner, 2026-12-20): 44 paint sheets,
  made by tools/rifthelm-skins (paintspec.js, paints.py) as original art.
  - **Great powers:** each has its service colours (its security forces': panelled, chevroned trim) and its fleet
    colours (a stripe of its second colour). Both are made from its flag's colours and carry its emblem (flags.js).
    Their lightness follows the flag, so powers at war stay apart: the closest enemies are 22 apart in CIE Lab.
  - **Minor factions:** each has a paint of its kind. Nomads' is patchwork, criminal groups' scarred charcoal,
    prospectors' high-visibility with hazard stripes, and free ports' checks. Each has a mark drawn from its kind.
  - **Others:** two pirates' paints and six yard paints.
  - **Each sheet:** light and dark plating from the owner's own (repeating without a seam), a trim strip, the owner's
    engine art in the paint's glow, and an insignia.
  - **Files:** www/paints/*.js (about 1 MB in all) and www/paintlist.js. Each sheet has a template for painting by
    hand.
  - Ships don't wear the paints yet (Part 2).
  - Tests: rifthelm_paints_t.js (9) and rifthelm_paints_browser_t.js (7).
- **0.9.58: Flashpoint 0.22.0, security for independent colonies** (docs/plan-flashpoint.md "The next items" entry 1, Part
  2d): an independent colony raided on its ground hires its own defence, under its own name, paid in its scrip from its
  treasury; the mercenary's standing with the colony (+20 held, −10 lost); the scrip at Flashpoint's exchange at 8%.
  Rifthelm's own code unchanged.
- **0.9.57: the skins fitted to the new hulls** (the owner, 2026-12-20, after a look at how the skins and lights sat on
  the new hulls: "Go ahead with the fixes"). The new hulls had worn pieces of the old wedge's painting: its top down
  every hull, its cockpit and "07" on every face looking ahead or astern, its engines' glow gone to whatever art fell
  on them. Now a hull of its own shape wears its skin's plating (meshes.js plate): a light and a dark plate cut by
  tools/rifthelm-skins from each skin's own plain hull plating (spec.json "plates": no emblem, number or rust), made
  to tile and set in the ship square's empty corner (skinuv.js plates); repeated by the shader over every face at a
  size of its own (6 to 30 times along a hull), its seams along the ship, light over it and dark under it. Its engines
  take the skin's engine art again, its glass and lights their own colours. Its power's colours follow its own shape
  (meshes.js liveryFit, render.js uLivG): its outer parts, about half of it, and a stripe where its stern has the most
  to show (they had covered 12-71% by the wedge's rule, and missed 15 sterns). Its weapons rest on its own hull
  (combat.js mounts, meshes.js onHull: they had hung up to 6% of its length off it). The Mokele-Mbembe's booms and
  dish are fitted to its outline by its own size (120 of its triangles had been squashed flat). The running lights
  were already right. The four skins' atlases were rebuilt by the tool (re-encoded: every pixel within a few levels of
  before). Tests: rifthelm_hullshapes_t.js 8 and 15-18.
- **0.9.56: the lookalikes set apart** (the owner, 2026-12-20, after 0.9.55: "do the follow-up work on those particular
  ships"): the warships that still shared a silhouette each have an outline and a layout of their own (hullshape.js
  ROLE_OUTLINE): the Kraken (dreadnought) a tall, blunt brick with a city of towers aft and three great turrets rising at
  its bow; the Hydra (battleship) low, with three prows (a central hull and two outriggers on cross-spars); the
  Tyrannosaur (destroyer) a narrow dagger with a tall spine and missile cells; the Megalodon (raider) twin jaws with gill
  slits and a dorsal fin; the Chimera (battlecruiser) a head with a mane-like collar, a body of turrets and a tail boom
  between two engine pods; the Basilisk (frigate) compact and blunt. The small fighters, all one delta before, each have
  a planform: the Microraptor (interceptor) forward-swept wings and canards; the Jackalope (racer) two great nacelles with
  tall fins like ears; the Smilodon (heavy fighter) twin booms and two cannon under its nose like fangs; the Hyaenodon
  (strike craft) gull wings with missile pods. The Thylacine keeps the delta. Tests: rifthelm_hullshapes_t.js 13 and 14
  (each a tenth of its length from the others somewhere; each its own outline).
- **0.9.55: ships of their own shapes** (the owner, 2026-12-20: "The shapes of Rifthelm's ships seem to be almost
  identical in some cases. More variety is needed"; the owner chose families with variation): every ship's hull is built
  by meshes.js's hullMesh from its family (fighter, gunship, hauler, industrial, explorer, passenger, warship, freighter,
  carrier, colony, Precursor: eleven, by its role and size) and varied within it from its own numbers (its id, length,
  cargo, hardpoints, crew): a bomber's flying wing, a gunship's twin pods, a raider's prongs, a miner's hopper and drills,
  a tanker's tubes, a refinery's towers, a carrier's deck and island, a colony ship's ring, a battleship's stepped decks
  and great turrets, a Precursor's blades. No two ships share a shape, and each is exactly as long as before. A large
  ship (100 m and up) has its family's outline (hullshape.js), which its collisions (duel.js), the weapons' rays
  (combat.js) and its weapon mounts use, so you meet its hull where it is drawn; small ships keep their ball. Running
  lights sit at each hull's own extremes (strobes.js). The shipyard's size profile measures the new shapes. Tests:
  rifthelm_hullshapes_t.js (12), and rifthelm_hulls_t.js, the size profile's and the compare tests measure the new
  outlines.
- **0.9.54: comparing ships more ways** (docs/plan-rifthelm-roles.md Part 3): a ship pinned to compare (from the yard's list or
  your stored ships) in lavender in both profile tabs; the ratings against all ships on a log scale as a choice (`yard.scale`);
  your ship's role profile as fitted on Status and as a chip on Outfitting.
- **0.9.53: the shipyard's size profiles** (docs/plan-rifthelm-roles.md Part 2; the owner, 2026-12-20): the card's Role profile
  and Size profile tabs; the size profile draws the ship for sale (gold) and yours (blue, dashed) as wireframes from the
  ships' own meshes, with a reference object in green for scale (`sizeview.js`: ten of them, Automatic choosing), their sizes
  in x, y and z, turned and zoomed by mouse, touch, keys or a controller. The tab and reference kept in the settings (`yard`).
- **0.9.52: the shipyard's role profiles** (docs/plan-rifthelm-roles.md Part 1; the owner, 2026-12-20): `roles.js` rates every
  ship's combat, trade and exploration within its size class; the shipyard's card shows the ship for sale's triangle in gold
  over yours as a dashed blue outline, with its three ratings and what each gains or loses; a small triangle before each
  ship's name in the list.
- **0.9.51: Flashpoint 0.21.1, the input readout as a setting** (the owner, 2026-12-19: F8 didn't open it on their laptop):
  Settings, Controls, "Show the input readout (F8)" keeps it on in every battle. Rifthelm's own code unchanged.
- **0.9.50: Flashpoint 0.21.0, big raids** (docs/plan-flashpoint.md Part 2d's security, its third part): a colony's raid of
  three or four ships is offered too, fought as a team battle over its port's three points. Rifthelm's own code unchanged.
- **0.9.49: Flashpoint 0.20.2, Bulwark's CoreSec soldiers** (the owner, 2026-12-19): three of Core Security's own soldiers fill
  a Bulwark squad's empty slots, to make playing alone feasible. Rifthelm's own code unchanged.
- **0.9.48: Flashpoint 0.20.1, Dreadnought's ground** (the owner, 2026-12-19): each phase's uplinks nearer the defenders'
  end, the defenders' spawn further back and on both sides of the road, and a strike's window 30 s. Rifthelm's own code unchanged.
- **0.9.47: Flashpoint 0.20.0, security contracts** (docs/plan-flashpoint.md Part 2d's security, its second part): a
  sponsored colony's ground defence, on a day `raids.js` has its port raided, is offered on Flashpoint's contract board, paid from
  its treasury (0.9.46). Rifthelm's own code is unchanged; the package carries Flashpoint 0.19.3 and 0.20.0.
- **0.9.46: colonies' treasuries and ground defence** (docs/plan-flashpoint.md Part 2d's security, its first part, the owner's
  choice of 2026-12-19: a treasury, loot and security): a finished colony opens with 3,000 SU in its treasury and puts a share of
  each season's trade into it (15%; an independent colony 25%) (`colonies.js` treasury). Flashpoint's security contracts (the
  next part) pay a colony's ground defenders from it, each defence a record in the galaxy's `world.defence` (appended by
  Flashpoint, merged by id, read here: neither game overwrites the other's). A ground defence counts towards the colony's
  security for a season (+5% held, -5% lost, 15% at most either way), raid odds included; the colony panel shows the treasury and
  the season's ground defences. Tested in `tests/rifthelm_colonies_t.js` (T1 to T3) and `tests/rifthelm_save_t.js` (D1, D2).
- **0.9.45, Flashpoint 0.19.2: a sharper battle** (the owner's report of 2026-12-19: soft even at 100% resolution): on a
  graphics card the battle's canvas is the screen's own pixels (it was capped at 1,600 across and stretched by the browser), the
  scene drawn at the resolution's share of them in a frame of its own (multisampled as the canvas is) and brought to the canvas
  through a contrast-adaptive sharpening pass (`render.js` F.scale and F.sharpen; Rifthelm, passing neither, draws as before).
  The resolution goes to 150% (drawn larger, brought down); automatic resolution never goes under 70% of the player's (it went
  to 50%); Settings' Sharpening (Auto, Off, Low, High); the frame rate shown with the resolution drawn at. A software renderer
  keeps its small canvas. Tested in `tests/flashpoint_sharp_browser_t.js`.
- **0.9.44, Flashpoint 0.19.1: an input readout** (the owner's report of 2026-12-19, again: on the Chromium desktop, aiming
  with the right button still stopped the movement keys until Esc): F8 in a battle shows whether the game has the keyboard,
  the keys it holds, what it reads (and how the mercenary moves), any touch stick or gamepad, and its last input events,
  trusted or relayed by the desktop's mouse capture. Rudolf OS's shell stops Chromium's own right-click menu during a game's
  capture (RudolfOS PR #1362). Tested in `tests/flashpoint_input_browser_t.js` (its walks now timed by the battle's clock).
- **0.9.43, Flashpoint 0.19.0: retainers** (docs/plan-flashpoint.md Part 2d item 1; Stage B, item 9's tenth part): offered at
  Allied standing, a stipend each game week and 15% more on every battle for the power, ended by a contract for its enemy or by
  the standing falling (`flashpoint.js`, `merc.js` retainer). Rifthelm unchanged. Tested in `tests/flashpoint_retainer_t.js` and
  `tests/flashpoint_retainer_browser_t.js`.
- **0.9.42, Flashpoint 0.18.0: contracts joined to the assaults, and tours** (docs/plan-flashpoint.md Part 2d item 1; Part 5 items 1,
  2 and 4; Stage B, item 9's ninth part): the board's battles in the assaults under way, a battle opening one on a contested world,
  the hulls carried in and out, the war effort of every battle of the war; tours and their completion bonus (`flashpoint.js`,
  `merc.js` tour). A Dreadnought paid ×1 with its objective share. Rifthelm unchanged; the assaults' record (`assaults.js`) is the
  one it keeps. Tested in `tests/flashpoint_tours_t.js` and `tests/flashpoint_tours_browser_t.js`.
- **0.9.41, Flashpoint 0.17.0: Dreadnought's second field, Harbourgate** (docs/plan-flashpoint.md Part 4d, item 10; Stage B, item 9's
  eighth part): a city's boulevard, old town and docks (`fp-road.js` city, `fp-models.js` its buildings, cars, kiosks, planters,
  containers and cranes); the board's Dreadnought between the two fields by the day. The open fields' turned walls drawn where they
  block. Rifthelm unchanged. Tested in `tests/flashpoint_dread2_t.js` and `tests/flashpoint_dread2_browser_t.js`.
- **0.9.40, Flashpoint 0.16.0: Dreadnought, the convoy** (docs/plan-flashpoint.md Part 4d; Stage B, item 9's seventh part): the
  mode on its first field, Hollow Reach, a frozen valley 1.2 km long (`fp-road.js`); the Dreadnought, its turrets and carriers, the
  uplinks, the orbital strike and its window, charges, the siege gun and the cascade (`fp-dread.js`, `fp-convoy.js`); the HUD, the
  radio and the board's offer. In every battle a unit is kept within its field's own reach (a road field's is longer than 240 m).
  Rifthelm unchanged. Tested in `tests/flashpoint_dread_t.js` and `tests/flashpoint_dread_browser_t.js`.
- **0.9.39, Flashpoint 0.15.0: Bulwark's second part** (docs/plan-flashpoint.md Part 4b; Stage B, item 9's sixth part): the
  Lancer, Sporecaster, Pilferer and Harrow; haze, storm and the Rift surge; sentry turrets for the support frames; Rift and
  Precursor materials (`fp-bulwark.js`, `fp-rift.js`, `merc.js` mats). A bot left with its pistol can fire it (fp-arms.js).
  Rifthelm unchanged. Tested in `tests/flashpoint_bulwark2_t.js` and `tests/flashpoint_bulwark_browser_t.js`.
- **0.9.38, Flashpoint 0.14.0: Bulwark, Core Security against the Riftborn** (docs/plan-flashpoint.md Part 4b; Stage B, item 9's
  fifth part): the co-op mode at Corewatch Beacon (`fp-bulwark.js`, `fp-halls.js`), six waves of the Riftborn on foot (`fp-rift.js`:
  grown like their ships, on jointed legs, their veins in each kind's colour), the Rift seed, residue and the quartermaster. In
  Rifthelm, only the renderer: a Riftborn's veins may take a colour of their own (render.js uVeinC; Rifthelm's ships keep theirs).
  In every confined place, a body that lands overlapping what's beside it is put out where it fits; and "seal holding" is shown
  only in a place with airless stretches, no longer all through a battle on an airless world. Tested in
  `tests/flashpoint_bulwark_t.js` and `tests/flashpoint_bulwark_browser_t.js`.
- **0.9.37, Flashpoint 0.13.0: team deathmatch's fourth place, Habitat Ring** (docs/plan-flashpoint.md Part 4c, item 2; Stage B,
  item 9's fourth part): a colony's pressurised decks round its hydroponics bay, 60 by 84 m on three levels, with a maintenance tunnel,
  a hatch, a control room, a docking hall and a breached section without air on each side (`fp-halls.js`, `fp-hallview.js`; air in
  `fp-battle.js`, the HUD's NO AIR line, bots keeping out with a broken seal in `fp-tdm.js`). Rifthelm unchanged. Tested in
  `tests/flashpoint_habitat_t.js` and `tests/flashpoint_habitat_browser_t.js`.
- **0.9.36, Flashpoint 0.12.0: team deathmatch's third place, the Galleries** (docs/plan-flashpoint.md Part 4c, item 2; Stage B,
  item 9's third part): a Precursor ruin's halls, 60 by 84 m on three levels, lit by their own circuits, with floors fallen in to
  drop through (`fp-halls.js`, `fp-hallview.js`); the skirmish's place goes round the three by the day, the Galleries on a world of
  the war's with ruins, else an airless one. Rifthelm unchanged. Tested in `tests/flashpoint_galleries_t.js` and
  `tests/flashpoint_galleries_browser_t.js`.
- **0.9.35, Flashpoint 0.11.2: the halls' far pieces (after 0.9.34's frame work):** the halls (team deathmatch) are 240,000
  to 310,000 points, detailed throughout. Each piece is now also made as it is seen from afar (`fp-hallview.js` far: tops and
  undersides in 2 m squares where all one, sides in one face from foot to top, none of the small things; lit windows and lamps
  kept), a third of the points, and drawn past 28 m (12 at low quality or in low-power mode); the near pieces as before. The
  heaviest heading in Drift Shafts draws 235,000 points where it drew 348,000. Rifthelm unchanged. Tested in
  `tests/flashpoint_perf_browser_t.js`.
- **0.9.34, Flashpoint 0.11.1: the frame's work cut (the owner, 2026-12-18: "There seems to be severe lag and framerate drops
  regardless of how I set the settings in Flashpoint. Is this something that can be resolved and can the same issue be resolved
  or prevented within Rifthelm?"):** what a battle asked of the graphics was the most of it, and no setting lessened it: the
  open field's ground and rocks were one mesh each, 230,000 points drawn every frame (with software drawing, halving the
  resolution saved a quarter of the time). Now `render.js` (Rifthelm's renderer too) leaves out whatever is wholly off the
  screen, each mesh's reach kept as it's uploaded (the picture the same pixel for pixel), and uploads a mesh value by value
  (0.9.33 made three small arrays a point); the field's ground and rocks are 8 by 8 squares, fine near and coarse far (sooner at
  low quality or in low-power mode), and the halls' pieces made round their own middles. King of the hill draws 27,000 points
  where it drew 287,000, and its frame took half as long with software drawing (35 to 18 ms; 12 at low settings). And the
  stalls: the voices' takes, 15 to 60 ms of work each, were made whole in the battle (one every 120 ms for its first minute):
  now a slice at a time in each frame's spare 3 ms; the soldiers' clean bodies made before the battle, a dirtier one every
  other frame. Still to do: the halls (team deathmatch) are detailed throughout, 240,000 to 310,000 points, and want a coarse
  version for far pieces. Tested in `tests/flashpoint_perf_browser_t.js` (port 8885).
- **0.9.33, Flashpoint 0.11.0: the Night Market (Flashpoint's plan, Part 4c item 2; the build order's Stage B, item 9, its second
  part):** Rifthelm itself is unchanged. Team deathmatch's second place, a city's covered market hall at night, its gallery, cellar,
  alleys, shop roofs, plazas and the houses across each end (`flashpoint/fp-halls.js`); a place now has its own ground, snow or none,
  night and dirt, and `fp-hallview.js` draws the city's façades with lit windows. The contract board offers each war's skirmish at one
  of the two places by the day, on a world that suits it, the market at its local night. Tested in `tests/flashpoint_nightmarket_t.js`
  and `tests/flashpoint_nightmarket_browser_t.js` (port 8888).
- **0.9.32, orbital cover, assaults on the map and in the news (Flashpoint's plan, Part 5, item 8's rest; track R's fourth
  PR):** `assaults.js` (`COVER`, `coverOffers`), `encounters.js` (the mission: `cover`, `coverWon`), `play.js`, `port.js`,
  `map.js`, `hud.js`.
  - **Orbital cover for the assault on a world:** a power's war office offers it, first on its bulletin board, for each of its
    assaults under way (two at most, the nearest first), +12 war effort and pay ×1.8 of a war mission's base, due the day its
    assault ends (or in 10 days if sooner). It is held by keeping the orbit's control at 30% or more on the power's side for
    2 minutes in the fight, the seconds counted while it is held and kept while it isn't; the assault won by that side while you
    fly it holds it at once. While it is in hand the enemy's ships in that assault turn on you. The HUD's panel marks the 30% on
    the orbit and counts the time down (COVER, in every language).
  - **The map:** each assault under way is a diamond over its system in the attacker's colour, crossed, ringed in gold where you
    fly its cover, named close in; one ended this season a grey cross. A star's panel says how its assault stands (day, hulls,
    orbit) or how it ended.
  - **The news:** arriving after a jump, the ends of assaults since you left (in your power's or your commission's wars, within
    25 pc, or kept in the galaxy's record because someone took part), three told and the rest counted. A port's war office lists
    its power's assaults under way and ended this season.
  - Tested in `tests/rifthelm_cover_t.js` (22 checks) and `tests/rifthelm_cover_browser_t.js` (12 checks; port 8886).
- **0.9.31, Flashpoint 0.10.0: team deathmatch (Flashpoint's plan, Part 4c; the build order's Stage B, item 9, its first part):**
  In Rifthelm, choosing mouse flight in the radial menu no longer opens the escape menu now and then: the mouse was asked for twice,
  and Chromium's "not locked" of a lock never yet held was taken for Esc (`tests/rifthelm_mouselock_browser_t.js`, check 3c).
  Otherwise Rifthelm is unchanged. Skirmishes on the contract board: eight against eight, a point a kill, first to 75 or ahead at
  ten minutes, half a battle's base pay and standing, nothing for the war. Fought in Drift Shafts, a mining camp on three levels:
  `flashpoint/fp-halls.js` (a place as a list of boxes on a half-metre grid whose solid spans stop feet, heads, sight, shots and
  grenades alike; the bots' ways round, by floors, stairs, doors and drops), `fp-hallview.js` (its meshes from the same spans,
  lit by its own lamps), `fp-tdm.js` (the rules, the relays, the bots). The next clone's fitting is chosen on the respawn screen
  in every battle, and so is where it comes back (that choice was lost before). `render.js` gains a near plane per frame
  (`near`) and an item's own light (`lc`, `ac`), both unused by Rifthelm. Tested in `tests/flashpoint_tdm_t.js` and
  `tests/flashpoint_tdm_browser_t.js` (port 8884).
- **0.9.30, Flashpoint 0.9.0: Flashpoint's settings, and its controls mended (the owner, 2026-12-17):** Rifthelm itself is
  unchanged. `flashpoint/fp-settings.js` gives Flashpoint's pause menu (and the mercenary's screen) three pages like Rifthelm's,
  made for the ground battle: graphics (quality, resolution and automatic resolution, field of view, antialiasing, low-power
  mode, the frame rate), the sound by what makes it, the HUD (size, opacity, the sights' shape and colour, hit marks, where hits
  come from, radio lines, kill feed, names, hints); every key, mouse button, the wheel and gamepad button rebound, crouch, aim
  and sprint held or toggled, mouse, aiming, gamepad and touch sensitivity, inversion, dead zone, touch layout; Flashpoint's own
  language, reduced flashing and motion, a colour-blind palette, a high-contrast HUD, captions. Kept in their own save
  (`fp-settings`): Rifthelm's settings and Flashpoint's never change each other. The controls: presses (jump, reload, weapons,
  grenade, bash) and quick clicks of the trigger were lost between the battle's 30 steps a second (at 60 frames a second, 2
  jumps of 12, 2 shots of 12 quick clicks, 1 reload of 8); kept now until a step takes them. Crouch moved off Ctrl (Ctrl+W
  closes a browser's window) to C and Z; the mouse's Back and Forward buttons no longer leave the battle; a fast turn of the
  mouse is no longer dropped; the sprint key held standing still no longer stops aiming; the hints and prompts name the keys as
  bound. Tested in `tests/flashpoint_settings_t.js` and `tests/flashpoint_controls_browser_t.js` (port 8882).
- **0.9.29, Flashpoint 0.8.0: the mercenaries' voices, first-person arms and the bash (Flashpoint's plan, Part 2b items 2, 3, 5
  and 8; the build order's Stage B, item 8, its last part):** Rifthelm itself is unchanged. `flashpoint/fp-voice.js` makes every
  voice from nothing (folds, breath and four moving resonances; no recordings), one for each people, and decides who says
  what from the battle's events; `fp-sound.js` plays it from where it is. `fp-body.js` has the wearer's own arms and the
  bash's swing, `fp-battle.js` the bash. Tested in `tests/flashpoint_voice_t.js` (29 checks) and
  `tests/flashpoint_voice_browser_t.js` (9 checks; port 8880).
- **0.9.28, assaults fought from orbit (Flashpoint's plan, Part 5, item 8's encounter, with items 3, 6 and 7 as seen from
  orbit; track R's third PR):** `orbit.js` (the model), `encounters.js` (`assaultFleet`, `assaultWave`), `play.js` (game.as).
  - **The place:** a system under assault says so as you arrive, and its assault is a navigation target over the world,
    above its lock and air: the two powers' capital ships 13 km apart, two escorts and six fighters a side between them, and
    more out of hyperspace as they fall (fewer in low-power mode).
  - **The ground battle beside you:** the computer's sides take and lose the cannon; it fires a pulse every 20 s at the
    other side's ship, seen climbing for 5.5 s, worth 1/30 of its hull. The orbit's control sets its pace: strikes come
    sooner to the side holding it and not at all past -0.6, so that side holds the cannon more (about 0.8 of the time at most).
  - **What you do:** ships destroyed move the orbit (a fighter 0.02, an escort 0.06), and so do a capital ship's shield
    generator (0.15) and turrets (0.1), sub-targets with 1,500 points each behind 6,000 of shields; its crew has them back after
    two minutes. Stripped, it loses 1/20 to a hit. While the cannon fires on it, its point defence is on the pulses and it
    fires half as much at pilots. The computer's ships do a tenth of their damage to a capital ship.
  - **The end:** a ship sunk, from the ground or by pilots, settles the assault (+30), goes down in small explosions and then
    a larger one with a ring, and its escorts scatter. Its wreck lies there for the season with 40 t to salvage, a few canisters
    adrift at a time, counted in the galaxy's record.
  - **The record:** kept from the moment a pilot comes to it: the orbit as it moves, the hulls at each save (`inOrbit`).
  - In a wing it is the host's: the others see its ships, pulses and panel. A panel on the HUD, in every language, shows both
    hulls, the orbit and who holds the cannon.
  - Over an assault, shots and explosions are drawn over the world below (glows are drawn behind everything solid).
  - Low-power mode's 30 frames a second are kept by due times: a browser giving 32 a second had every frame drawn, and one
    giving 35 only every other.
  - Tested in `tests/rifthelm_orbit_t.js` (29 checks) and `tests/rifthelm_assault_browser_t.js` (13 checks; port 8876) and, in a
    wing, `tests/rifthelm_assault_wing_browser_t.js` (6 checks; port 8878).
- **0.9.27, Flashpoint 0.7.0: sights as modules, and the suit's modules damaged (Flashpoint's plan, Part 3b item 2 and Part 3
  item 2; the build order's Stage B, item 8):** Rifthelm itself is unchanged. `fp-arms.js` has the sights a weapon's mount
  takes (iron, reflex, 2× optic, 4× scope), `fp-gear.js` makes them modules of a fitting, tiered and sold as the rest, and
  `fp-models.js` builds each weapon with any of them. `fp-damage.js` is a suit's modules, as `modules.js` is a ship's: hit by
  what reaches the armour, broken at nothing until repaired, on the HUD as a figure with what is hurt. Tested in
  `tests/flashpoint_damage_t.js` (33 checks) and `tests/flashpoint_damage_browser_t.js` (9 checks; port 8872).
- **0.9.26, Flashpoint 0.6.0: the mercenaries' bodies (Flashpoint's plan, Part 2b items 1 to 4 and 8; the build order's
  Stage B, item 8):** Rifthelm itself is unchanged. `flashpoint/fp-body.js` builds every soldier, the bots too, in the
  body of their people (their power's species' build: light, balanced or heavy) and their frame (light, medium,
  heavy), poses them with a split body and two-bone arms on the weapon's grips, and draws dirt from the boots up in four
  steps; the battle keeps each soldier's dirt (looks only). Tested in `tests/flashpoint_body_t.js` (17 checks).
- **0.9.25, the orbit's control over an assault (Flashpoint's plan, Part 5, item 5; track R's second PR):** nothing new on
  screen yet (the assault encounter is track R's next PR). In `assaults.js`, loaded by both games:
  - **Control** from -1 (the defender holds the orbit) to +1 (the attacker does), 0 as an assault begins. With nobody
    flying it drifts a tenth of the way each game hour towards a level: half of it how firmly the system is held and by
    whom (a cut-off holder's counting a third), half the two powers' fleet strength.
  - **The computer's own pilots** fly war missions there (blockade, strike, orbital cover; only cover for the side that
    holds the system; none in a truce), about two a day a side, each a step of 0.1 towards their side.
  - All of it follows from the seed and the war's record as each day began, so it isn't stored, and a later battle never
    changes a day gone by. What people do there is stored (`push`): summed by the hour and by who did it.
  - The simulated days of the ground battle are tilted by the day's mean control (they were even before).
  - Two games' copies of one assault now merge their orbits too: a pilot's fight in orbit and a mercenary's battle below
    both count. Tested in `tests/rifthelm_assaults_t.js` (51 checks).
- **0.9.24, Flashpoint 0.5.0: every weapon (Flashpoint plan Parts 3 and 3b; Stage B, item 8's first part):** the rotary
  rifle, the coil marksman, the capacitor rifle and the needle lance beside the carbine and pistol, the rotary cannon and
  the rocket tube for heavy frames (`fp-arms.js`), each with its model, sight, recoil and sound; slugs and rockets that
  fall and slow with the world's gravity and air; bots armed with four primaries. Rifthelm itself is unchanged.
  Tested in `tests/flashpoint_weapons_t.js` (30 checks) and `tests/flashpoint_weapons_browser_t.js` (9; port 8868).
- **0.9.23, Flashpoint 0.4.1: the mouse in battle, and the escape menu in port (the owner's report on Rudolf OS's native desktop, 2026-12-15):**
  the mouse was never locked in a battle (clicks fired and aimed, but moving it didn't look). `fp-input.js` now asks
  for the lock on mousedown and on a key, as Rifthelm's own `mouseLock` does (WebKit grants it only within a click or
  a key); and where an engine still refuses it, the mouse looks without the lock: its movement turns the view, and
  held at a window's edge the view keeps turning. The HUD says "Click to take the mouse" until the first try.
  Tested in `tests/flashpoint_battle_browser_t.js` (7b: locked in Chromium, and with the lock refused).
  And Rifthelm's escape menu in port (the owner, 2026-12-15: "the escape menu needs to be accessible while in port the
  same way that it is available while flying"): the starport took every key, so Esc did nothing there. Esc, P and a
  controller's Menu now open the escape menu over the starport, as in flight, and the port's header has a Menu
  button for the mouse and touch; Resume goes back to the starport's screen. Typing in a field there is still typing.
  Tested in `tests/rifthelm_portmenu_browser_t.js`.
- **0.9.22, Flashpoint 0.4.0: the market, the exchange and the black market's menu (Flashpoint's plan, Parts 2c and 2d;
  the build order's Stage B, item 7, its second part):** Rifthelm itself plays as before. A mercenary is now at a port (a
  capital, a port behind a front after a battle, or a free port; another is a day away), and buys Advanced and Prototype
  gear there, priced as `ships.js` prices ships and paid as `trade.js` pays, changes money at `economy.js`'s spreads, and
  lists Contraband on the black market (`flashpoint/fp-market.js`, its screens in `flashpoint/fp-shop.js`). The galaxy
  record gains `world.listings` (`save.js`), which Rifthelm keeps and merges by id, each listing where it got furthest
  (open, sold, done); a galaxy saved before has none. Tested in `tests/flashpoint_market_t.js` (35 checks) and
  `tests/flashpoint_market_browser_t.js` (15 checks; port 8866).
- **0.9.21, assaults in the galaxy record (Flashpoint's plan, Part 5, items 1 to 4; track R's first PR):** nothing
  new on screen yet (the assault encounter, the orbital-cover mission and the map's marks come in track R's next PRs).
  `assaults.js`, loaded by both games:
  - **Assaults:** each season the side on the offensive in a war opens an assault on each enemy system its offensive
    goes for (`factions.js` `warState(...).offensive`, the 1 to 3 systems `stepSeason` already chose), on a world there
    Flashpoint can be fought on, at its city (a living world), colony, mining camp (too cold for a ship's gear) or forward
    base; 3 game days each, at a seeded day of the season; one capital ship a side, of its power's class (Leviathan,
    Kraken or Hydra). They follow from the seed and the war record, so both games see the same ones; the galaxy record
    (`world.assaults`, the last 40, the ended dropped first) keeps those someone took part in, with a log of their
    battles' hulls, and those a mercenary's contract opened on a contested world with none.
  - **War effort from the ground:** a ground battle's war event, tagged `ground` with its world and carrying an id:
    won +18, lost +4, team deathmatch and Bulwark nothing.
  - **Hull carried over:** a battle starts with the ships' hull where the assault left it and leaves it where it ended;
    a day nobody fights is simulated (each ship loses up to 0.4 of its hull a day by how long the other side held the
    cannon, which the orbit's control will tilt).
  - **Its end:** a ship sunk ends it for the other side, +30; days run out, the side with more hull wins, +10 (for the
    assaults the record keeps; the offensive already moved the front for the rest). The sunk ship's wreck stays in that
    system for the rest of the season (`wrecks`).
  - Two games' copies of one assault merge as a settled one over one still open, else the one with more fighting in its
    log. Tested in `tests/rifthelm_assaults_t.js` (32 checks).
- **0.9.20, the orrery's controls (the owner, 2026-12-13: build the orrery;
  [plan-rifthelm-carriers.md](plan-rifthelm-carriers.md), Part 2, items 1, 4 and 5; Part 2's second PR):**
  - **Show in orrery:** a star picked in the galaxy tab has a "Show in orrery" button in its panel (clicked or tapped),
    or O (rebindable: "Map: show in orrery"): the orrery opens on that star, its stars only unless you have been there.
    Tab, or the tab bar, keeps the star shown; Here goes back to your own system.
  - **The controller:** the shoulder buttons (LB and RB, the yaw buttons, so A and D too) switch the tabs; in the
    orrery the d-pad's left and right (Q and E) step through what is shown: the stars, each world out from its star
    with its moons after it, then the belts; A (newly bound to Plot route) plots a course.
  - **A course** (Enter, the orrery's new Course button, or A) to the body picked: in your system it becomes the
    navigation target (cruise flies there, and the Autopilot Computer flies cruise when it is on); in another system a
    route is plotted there and, on arrival, the body becomes the navigation target (kept while the game runs, not in
    the save; a new route forgets it, a misjump's new route keeps it).
  - **Picking again zooms:** a body picked a second time (a click or a tap) zooms to it, its moons coming into view
    (Enter did this in 0.9.16; it plots a course now).
  - Three new strings in the nine languages. Tested in `tests/rifthelm_orrery_map_t.js` (17 checks) and, in the game,
    `tests/rifthelm_orrery_course_browser_t.js` (13 checks; port 8846; a controller stood in for by
    `navigator.getGamepads`, touch by Chromium's).
- **0.9.19, Flashpoint 0.3.0: suits, their modules, tiers and makers (Flashpoint's plan, Parts 2 and 2c; the build
  order's Stage B, item 7, its first part):** Rifthelm itself is unchanged. Flashpoint's `fp-gear.js` holds the nine
  frames and their modules in `outfit.js`'s catalogue form, a suit's numbers derived from them as a ship's are, the
  four tiers and the makers (the great powers, and three corporations a cluster drawn from the galaxy), and the stock
  that lost clones use up; the mercenary's save (`merc-1` to `merc-6`) gains their fittings and stock, and one saved
  before loads with the starting gear. Tested in `tests/flashpoint_gear_t.js` (30 checks) and
  `tests/flashpoint_gear_browser_t.js` (11 checks; port 8864).
- **0.9.18, Flashpoint 0.2.0: the sky and the weather (Flashpoint's plan, Part 1c; the build order's Stage B, item
  6):** `render.js` takes three new things in a frame, for Flashpoint, which Rifthelm doesn't pass and so doesn't
  see: the light's colour and the ambient's (`lightCol`, `ambCol`, white when not given) and fog (`fog: {col, k}`, on
  every mesh but one marked `nofog`). Flashpoint's `fp-sky.js` works out a battle's sky from `scene.js`'s worlds (where
  the battlefield is, its sun, moons and stars at the battle's moment, the light, the sky's colours) and its weather from
  the world's climate. Tested in `tests/flashpoint_sky_t.js` (26 checks); Rifthelm's own rendering tests unchanged.
- **0.9.17, Flashpoint 0.1.0: its first battle (Flashpoint's plan, the build order's Stage A, items 2 to 5; the
  owner, 2026-12-14):** Rifthelm itself is unchanged; the app's second game gains a battle, built on Rifthelm's own
  renderer (`render.js`, `meshes.js`) in `www/flashpoint/`: the field and its grids (`fp-field.js`), the battle
  (`fp-battle.js`: soldiers, bots, the ring and cannon, clones and revives, the pay slip), the models (`fp-models.js`),
  the view (`fp-view.js`), the controls (`fp-input.js`), the HUD (`fp-hud.js`), the sound (`fp-sound.js`) and the battle
  played on the page (`fp-game.js`); the mercenary's screen gains Contracts, the fitting, the queue and the pay slip, and
  the mercenary record their battles and settings. Its strings in the nine languages. Tested in
  `tests/flashpoint_battle_t.js` (32 checks, whole battles of bots among them) and, in Chromium,
  `tests/flashpoint_battle_browser_t.js` (17 checks, a phone among them; port 8862).
- **0.9.16, the orrery: the map's second tab (the owner, 2026-12-13: build the orrery;
  [plan-rifthelm-carriers.md](plan-rifthelm-carriers.md), Part 2, items 1 to 4 in part):**
  - G opens the map on the Galaxy tab, as before; a tab bar at the top (Galaxy | Orrery), clicked or tapped, and Tab
    (the target key, rebindable) switch. The orrery opens on the system you are in. Its buttons: Close, Here (back to
    your system), zoom out and in.
  - A system never visited: its main star and its companion (if any), by class and colour, and nothing else (no
    planets, no count of them, no belts, ports or colonies). A visited one: the stars and every body you have found
    (0.9.13's record), each on its orbit where it stands that day, distances on a log scale (log10(1 + AU/0.05)) so the
    inner worlds and the outer ones fit; a companion's worlds about the companion (at 0.4 of the scale); belts as
    rings; moons about their planet once zoomed in; ports (amber), a colony (green) and the small factions' fleet
    carriers in the system that day (cyan) at their worlds. Top-down to start; it turns and zooms as the galaxy map
    does (drag, wheel, pinch, the arrow keys, the stick); it keeps the whole system in view until you zoom or turn.
  - Picking a star or a body: its class or type, mass or gravity, temperature, distance from its star, rings and moons
    found, your survey and landing, and what is at it. Enter zooms to it.
  - Docked at a port (a new pilot's first port too) its system is known whole, as the nav beacon's data: the orrery
    shows it (charting it for the cartographers is still the sweep's, or the beacon's on arrival).
  - Low-power mode draws the orbits with fewer segments. The tab names and the orrery's two status lines in the nine
    languages.
  - Next (Part 2's second PR): "Show in orrery" from the galaxy tab, the controller's shoulder buttons, plotting a
    course to a body, touch polish.
  - Tested in `tests/rifthelm_orrery_map_t.js` (14 checks) and, in the game, `tests/rifthelm_orrery_map_browser_t.js`
    (10 checks; port 8844).
- **0.9.14, mouse flight from the radial menu holds the mouse at once (the owner, 2026-12-13, on Rudolf OS's Native
  desktop: it held the mouse only after a click):** the radial menu closes in the next frame, after its key is let go,
  and an engine lets a page lock the mouse only in a click or a key, or a moment after one (WebKit about a second; the
  menu is often held longer). The lock is now asked for in the key's release itself, whenever the ship flies by the
  mouse once the menu has closed (mouse flight chosen there, or on already). "Click to fly with the mouse again" is
  also said when the engine has refused twice, so a wait for a click is never silent. Tested in Chromium
  (`tests/rifthelm_mouselock_browser_t.js` 3b) and, for WebKitGTK's rule, by hand in a WebKitGTK 2.52 window (a key's
  release locks after a 4 s hold).
- **0.9.15, two games in one app (Flashpoint's plan, Part 0; its build order's Stage A, item 1):** the app opens on a
  choice of Rifthelm and Rifthelm: Flashpoint (`chooser.js`), remembered in the record `app`; `?game=` picks one, and
  any other setting in the address (the tests' `?debug`, `?duel`, `?pilots`, a set start) keeps Rifthelm without asking.
  The pause menu has Play Flashpoint. Flashpoint lives in `www/flashpoint/` under the same game id and saves. The galaxy
  record gains the mercenaries' six slots (`mercs`, ids `m1`… counted by `mseq`, `mcur`), `world.assaults` (Part 5's,
  the last 40) and a revision (`rev`, also in the small record `galaxy-rev`). The galaxy's records moved from `play.js`
  into `galstore.js`, which both games use: before each save it reads the revision afresh (the game kit 1.6.0's
  `RG.load(slot, {fresh: true})`; the kit had kept its own copy) and, if the other game saved meanwhile, reads the
  galaxy again and merges (`save.js` `mergeGalaxy`: war events by id, or as many of each as either side holds; colonies
  by owner; markets by the later trade; the later day) and takes in what came (`absorb`). Wiping the galaxy wipes the
  mercenaries too. Galaxies saved before load with six empty mercenary slots. Tested in `tests/flashpoint_galaxy_t.js`
  (29 checks) and `tests/flashpoint_app_browser_t.js` (16 checks, two windows of the app on one set of saves; port 8860).
- **0.9.12, the cities' glow at the vertices (found 2026-12-09, bisecting on GitHub's runner):** 0.9.11 still failed
  the low-power test there. The cause is not the older Chromium but the renderer the runner's Chromium falls back to:
  SwiftShader (its Vulkan device, "Subzero"), where this machine's Chromium had Mesa's llvmpipe. With llvmpipe's
  driver turned off here (`VK_LOADER_DRIVERS_DISABLE='*lvp*'`) the failure shows on this machine too. A bisection on
  the runner, one merge after another, put most of the fall at 0.9.2's city lights (7.8 frames a second to 2.9,
  throttled; the rest at 0.9.7's liveries and 0.9.8's anchorage); taking parts out of today's code there showed the
  city lights' shader alone: without it, unthrottled 41 frames a second where with it 8. SwiftShader works the lamps
  out for every pixel even where the shader's own branch (low-power mode's glow) turns them off.
  - Low-power mode's worlds get a program of their own (meshCityGlow) with no lamp code in it at all, and its
    regions' share worked out at the planet's vertices (a few hundred) instead of at every pixel: on SwiftShader
    here, unthrottled, 7 frames a second to 21 (23 with no cities at all). The glow looks as before, a little softer.
  - The city lights' browser test checks the glow (warmer than without cities, no lamps).
  - Not changed: low-power mode off, on a software renderer, still draws every lamp (1 frame a second here at four
    times throttled, 4 without cities). Auto could turn low-power mode on when WebGL reports SwiftShader or
    llvmpipe: the owner's choice.
- **0.9.11, one shader for each effect (found after 0.9.10's merge, 2026-12-09):** 0.9.10's check on GitHub still
  failed the low-power test, at 6 frames a second where this machine draws 58. The runner's history told why: its
  setup never changed (the same image, Playwright 1.49.1 pinned, so the same older Chromium), and its frame rate
  (four times throttled, low-power off) fell with each merge: 9.1 at 0.9.0, 7.6 at 0.9.1, about 3 after 0.9.2 to
  0.9.4, 1.8 after 0.9.8, 1.3 at 0.9.10. A newer Chromium (this machine's) shows no such fall. The older software
  renderer works every branch of one large shader for every pixel, even one its uniform turns off, so each effect
  added for some objects (a world's cities, a power's livery, Precursor stone, a Riftborn hull's veins) cost every
  object. Now (`render.js`) the mesh shader is built five times, each effect only in its own program; an item is
  drawn with its effect's program or the plain one. Nothing drawn changes. Measured on the runner by the PR's check.
- **0.9.10, a profiling pass (the owner, 2026-12-09: "do the profiling pass as a PR"):** the Library's games check had
  failed on `main` since 0.9.1: the low-power test (`rifthelm_power_t.js`, its 30 fps cap) needs the browser to offer
  over 45 frames a second, and on GitHub's runner it got 31 to 45. Profiled in that test's own scene (a phone, the
  home port, software rendering):
  - **Where the time went:** about 90% in drawing, about 10% in the game's script. Switching each newer effect off
    in turn: the city lights cost the most (44 frames a second with them, 58 without), then the running lights (a
    few frames); the anchorage's stone, the Riftborn's veins and the liveries little.
  - **City lights** (`render.js` cityLights): no work outside the lit regions; the glow alone where the lamps are
    too small to see; one size of cells where the next has all but faded; an unlit cell left after its first draw.
    In low-power mode each region's glow without its lamps (as the far-off view already drew). Low-power mode is
    back to about 58 frames a second there, and the test passes again (three runs of three). At full quality, on a
    phone's full resolution in software, the lights still cost about a quarter of the frame on the night side: a
    real GPU does this easily.
  - **Sound** (`sound.js`): while the browser holds sound back (before the first click or key), the game asked it to
    resume on every frame (5% of the script's time); now at most once a second.
- **Next, planned: fleet carriers and the orrery** (the owner, 2026-12-08): [plan-rifthelm-carriers.md](plan-rifthelm-carriers.md). Not built yet.
- **Planned, a game of its own: Rifthelm: Flashpoint** (the owner, 2026-12-09): a first-person shooter on the worlds ships can't land on, in Rifthelm's galaxy and wars, loosely after Dust 514, its suits fitted as ships are: [plan-flashpoint.md](plan-flashpoint.md). Not built yet.
- **0.9.9, crash damage (the owner, 2026-12-08 02:36: "crashing at full-speed on Admiral difficulty kills a pilot
  immediately. The impact damage from crashes should be at most 15% hull or 40% shields for a crash at a relative
  impact velocity of 350 m/sec. If a ship's shields are low ... the leftover impact damage is rolled-over and calculated
  under the lower multiplier used for hull damage"):** a crash cost a fixed 0.6 points a m/s past 5 (doubled for the
  lighter of two ships, and 1.3 times on Admiral), so a small hull at full speed was gone in one. Now (`combat.js`
  crash):
  - **A share of the ship's own shields and hull:** at 350 m/s (relative to what was struck) 40% of the shields, or
    15% of the hull; in between in proportion to the speed past a 5 m/s scrape; no faster crash costs more. The same
    for every hull.
  - **Shields first, the rest rolled over:** where the shields hold less than the 40% asked, they take what they have
    and the rest of the impact goes to the hull at its 15% share (shields at 10%: the hull takes three quarters of
    15%). Shields that are down or unpowered take none.
  - **Difficulty:** those are an Admiral's figures; a Pilot takes 1/1.3 of them, a Rookie 0.7/1.3.
  - **Two ships** share an impact by weight as before (the heavier takes less), never more than the whole share.
  - **Everywhere:** ships, big hulls, asteroids, stations' walls (which before reached only the modules), and NPCs'
    crashes alike; a duel over the network sends the speed, the host's game applies the rule.
  - **The ground:** a crash on landing (three times past the gear's limits) is no longer the end: it costs the
    hardest crash (40% of the shields, rolling over to 15% of the hull), wrecks the gear, and the ship rests where it
    struck if the hull holds. A hard landing costs at most that 15% of the hull.
  - Tests: `tests/rifthelm_crash_t.js` (10).
- **0.9.8, the Precursors' anchorages in their own style (the owner, 2026-12-08 02:08: "Remake the anchorage in a style
  fitting the Precursors, a dark jade-green lithographic appearance with streaming circuit-board-like patterns and
  gently pulsing light-panels"):** an anchorage was drawn as a Trefoil, the powers' small outpost, bare grey.
  - **Its shape** (`scene.js` STATION.anchorage) is cut, not assembled: a six-sided hub, three stepped stelae standing
    out from it, a six-sided ring behind and a spire aft. Its dock is the Trefoil's own (place, size and turn), so
    docking, pads and services are as they were: the port is a small outpost in every other way, and only the scene
    uses the new shape. The Marshals' anchorage at the Maw keeps its own look.
  - **Its stone** (`render.js` uPrec) is dark jade, grained and banded like a printing stone.
  - **Circuits** run over it in straight runs, corners and pads, cell by cell (5.5 m), cut into the stone, with a
    bright head of light streaming along each run, every row and column in its own time; each anchorage's pattern
    is its own.
  - **Panels of light**, about one cell in fourteen, swell and fade slowly, each in its own time.
  - It still carries no running lights (nobody is aboard); its dock's lit frame stays.
  - Tests: `tests/rifthelm_anchorage_browser_t.js` (4, port 8728).
- **0.9.6, the great powers' flags and emblems (the owner, 2026-12-07 13:04: "Create flags and matching symbols for
  the in-game superpowers in Rifthelm, accurate to their respective cultures/history"):** every great power has a flag
  and a matching emblem, drawn from what the galaxy says of its people (`flags.js`), so they follow the galaxy and no
  two are alike:
  - **The emblem:** their sun in its own colour (a red dwarf's ember, a K star's orange or amber, a G star's gold) and
    as large as it stands in their sky (a cool star's world orbits close, so its sun looms large); about it their own
    shape, from the world that made them (wings for a light world's flyers, a mountain for a heavy world's builders,
    their world's orbit for the peoples between); above it their years, one mark for each ten thousand years of their
    history, each the shape of their coin (a dram's drop, a crown, an ingot, a shard, a sol's little sun, a quill, a
    bead), joined into a constellation where the air is thin enough to see stars by day (under 0.4 bar).
  - **The flag's colours:** the field is their world (sea blue for an ocean world, green for a land world, deep green
    for a forest world, terracotta where it is hot, a pale haze under very thick air); the second colour is their
    sight (maroon for infrared eyes, violet for ultraviolet, white otherwise). Two dark colours are parted by a pale
    line.
  - **The flag's layout** is how they are ruled: a Republic three equal bands; a Hegemony one field over a subject
    band; a Compact two halves bound by a roundel; an Assembly a hall's walls about a full circle of marks; a
    Theocracy one pillar with the sun at its head; a Directorate a spearhead (arms before trade) or a road (trade
    before arms); a Collective a border of equal blocks; a Throne a stepped dais.
  - **Where they show:** beside each power's name in the port (Relations, Reputation) and in the origin picker; in
    the HUD's next-system panel (the superpower's row); the emblem on each capital on the galaxy map.
  - No real flag, faith's sign or trademark is used; the drawings are the game's own. `tools/rifthelm-flags/sheet.js`
    draws them all on one sheet with their facts. Not yet on hulls or ports (the skins are painted sheets).
  - **Refined (the owner, 2026-12-07 14:39):** the wings are four fanned feathers a side, the mountain has shaded
    flanks, the sun a thin halo, the marks are larger; drawn small (under 40 px: the map's capitals) the emblem is the
    sun and the shape alone.
  - **Concepts, not in the game** (the same ask: "create some concept ship skins and military uniforms for each
    power"): `tools/rifthelm-flags/concepts.js` draws, for each power, a livery on the game's own hull (from above and
    the side) and a service uniform, from the same facts. The hull's paint is for their eyes (dark for infrared, pearl
    for ultraviolet, grey otherwise) with the ridge and fin tips in their sun's colour; the flag's layout runs down
    the hull and across the tunic; the emblem sits to port and on the breast, the years to starboard and at the
    collar; the figure's frame is their build (tall and slight, middling, broad and short) with feathered or plated
    shoulders or a ring collar; short sleeves for a hot world, a breather for thin air, a sealed collar for thick.
    Turning a livery into a skin (an atlas like the four the game has) is a step of its own.
  - **Told apart in a fight (the owner, 2026-12-07 18:45; released as 0.9.7: #139 was merged before it reached it):** asked whether ships of like colours could end up fighting
    each other. They could, twice over:
    - *The designs:* three pairs of powers at war had the same two colours (Nyarmos and Isharroias; Zeuth and
      Routoraetis; Routoraetis and Roumx) and several more the same field. Now each world and each kind of sight has
      a family of shades, all true to it (a sea world: deep water, shallows, the abyss, lagoon; a hot one: terracotta,
      sand, baked earth, dune...), and the powers' colours are chosen together so that every pair of enemies' fields
      are far apart (CIE Lab 42 and more) and differ in lightness (16 and more, so it holds for eyes that confuse red
      and green), straying as little as can be from the plain shades, an elder's straying counting for more. Flags,
      emblems, liveries and uniforms all follow.
    - *The game:* ships wore one of four skins by their kind of government, so three of the sixteen wars were fought
      between ships in the same skin (two Directorates in the military skin, a Republic and an Assembly in the civic,
      a Collective and a Compact in the trade). Now a great power's ships (traders, patrols, navy) wear its colours
      over their skin: the outer half of each wing and the stern in its field colour, one stripe across the stern
      in its second. Pirates, small factions, wingmates, the Rift's and the Precursors' wear none.
  - Tests: `tests/rifthelm_flags_t.js` (15), `tests/rifthelm_livery_browser_t.js` (4, port 8722).
- **0.9.7 (with the colours above: #139 was merged before they reached it), the Riftborn's own look (the owner, 2026-12-07 19:23 and 19:27: shown the Riftborn as they were, a
  plain grey copy of an ordinary hull with dots of light, and asked for "truly alien"):** the Riftborn fly copies of the
  living's ships, and the copy has gone wrong (`meshes.js` `riftborn`, the veins in `render.js`):
  - **The hull** is the length and span of the hull it copies, but grown, not built: a flattened body swelling behind
    the nose, curved leading edges, wingtips trailing back past the stern as two horns (the left a little longer:
    nothing about it is even), a row of knuckles down the spine. No canopy, engines, fins or guns to see.
  - **The skin** is near black, with a violet sheen at its edges.
  - **Veins of light** branch over it, teal and violet, each ship's its own; a slow pulse runs down them from nose to
    stern (3.4 s), never going out. The lights of 0.9.4 sit on the new hull's spine, edges and horn tips.
  - Its flight, its hits and its strength are the copied hull's, as before: only what is seen changed.
  - Tests: `tests/rifthelm_strobes_t.js` (18).
- **0.9.5, running lights seen from afar (found filming the port's traffic, 2026-12-07):** a running light far off was
  drawn under a pixel across, so a port's entrance lights were lost a few kilometres out and a ship's beyond a few
  hundred metres. Every light is now at least about 0.75% of the screen's height across (5 px at 720p), its bright core
  half of that; up close they grow with the hull as before.
- **0.9.4, running lights (the owner, 2026-12-07 02:35):** ships and ports carry lights that come on by themselves when
  it is dark enough to need them, and go out in daylight (`strobes.js`; a lamp pass in `render.js`):
  - **Dark** is: in a world's shadow or on its night side (a world between the place and the star), far out (the
    star's light under 4% of the Sun's at 1 AU: past 5 AU of a Sun, half an AU of a red dwarf), or by a black hole.
    The lights fade in and out over about a second.
  - **Ships:** red on the left wingtip and green on the right, a short flash together every 1.3 s (each ship at its
    own moment); a white strobe on the ridge's peak, a double flash; two comms lights on the fin tips, blinking
    steadily in turn. All on the hull's rear corners and tips, clear of the markings the skins paint on the wing and
    flanks. Seen to 30 km (60 km for the big hulls); none on a cloaked ship or a Precursor craft.
  - **A port's entrance:** three green lights down its right side coming in and three red down its left, steady
    (with the mouth facing you and the port's own up above, right is the port's -x; on a mouth that turns, they turn).
  - **Ports:** a white strobe on a ring's rim at each joint between its panels (so none sits on a panel's art),
    flashing one after another round it; an amber beacon on each pod's outer end; four white strobes round the hub's
    far end; a red beacon on each radiator's and mast's tip. The Rift's anchorages carry none.
  - **Surface ports:** a red beacon on top of everything tall (masts, towers, cranes, silos, plants' stacks).
  - **The Riftborn** carry none of that: their hulls glow of themselves, teal and violet, in slow pulses that run from
    nose to tail along the ridge and both leading edges, never going out; in daylight too, dimmer. (Their hulls wear
    no skin: the glow is their only marking.)
  - The Canvas fallback draws the lights as glows (a hull does not hide them there).
  - Tests: `tests/rifthelm_strobes_t.js` (15), `tests/rifthelm_strobes_browser_t.js` (7, port 8720).
- **0.9.3, the skins reviewed (the owner, 2026-12-07 02:03: "The artwork for ships, starports, and other assets in the
  game may be rough or incorrectly applied to their in-game models"):** every material was drawn on its shapes and
  looked at, in each skin. What was wrong, and what was done (`meshes.js` `paint`, `surface.js`, `tools/rifthelm-skins`):
  - **Pods** (the stations' habitats) wore their art as a globe's map, but the art is a globe unfolded into gores: the
    sheet between the gores showed as grey wedges, and the few triangles swirled at the poles. The atlas now holds
    the gores closed up (their whole middle band, joined), and a pod takes it flat from its six sides, on a finer globe.
    Tanks and the other small globes take theirs the same way.
  - **Domes and greenhouses** wore a plan (a settlement seen from above) wrapped round like a globe's map: a smear.
    They take it from above now, as it was painted. A bunker's dome takes its material's roof.
  - **Buildings** (plants, hangars) had their walls' art lying on its side, along the box's longest edge, and a wall
    for a roof. Their walls stand upright now, repeated along a long wall, under the material's roof.
  - **Trusses** had their strip (one, two or three faces, by the sheet) drawn out once along a whole spoke or beam: a
    brown smear. Every skin's strip is now one face four times side by side; a beam's face takes one column and a
    spoke the four round it, repeated along its length.
  - **Left as they are:** the hulls, hubs, rings, radiators, dock mouths, pads, habs, silos and solar panels fit. The
    ship's pieces fit its model; its art is about 290 texels across the wing, which is what the chase view shows it
    at. Its two sides mirror each other by design (0.7.7), so a number on a wing reads backwards on one side.
  - No art was redrawn: the same four sheets, cut and laid differently. Tests: `tests/rifthelm_skins_t.js` (12).
- **0.9.2, city lights (the owner, 2026-12-07 01:55, 01:58 and 01:59):** the night side of a settled world shows its
  cities (`lights.js`; the mesh's shader in `render.js`):
  - **Which worlds:** in a system with people, every world people could live on in the open (a living world, one with
    traces of life, another habitable one: the population formula's three kinds), never a gas giant; and a colony's own
    world whatever its kind.
  - **How many:** by the system's population, on a logarithmic scale: nothing under about 3,000 people, all of it at 3
    billion (a living world all of that, traces of life 0.8, another habitable one 0.6). Sparse lights in a few regions
    with few people; most of the land lit with billions.
  - **Where:** on land only, never on seas; ice caps stay dark, except on an ocean world, which has no land: there the
    cities stand on the ice caps (the owner, 01:58 and 01:59). Only on the night side, fading in across the dusk line.
  - **Drawing:** lamps scattered in seeded cells that coarsen with distance, over a faint glow of their region; a
    far-off world (a sprite) shows one faint glow. The Canvas fallback draws none, and an airless colony world's
    lights give way to its terrain up close (under 200 km).
  - Tests: `tests/rifthelm_lights_t.js` (11), `tests/rifthelm_lights_browser_t.js` (5, port 8718).
- **0.9.1, fuel cells, refined fuel and hydrogen scoops (the owner, 2026-12-06 19:11, and the choices of 19:18):** ships
  could only refuel at a port; now they can keep themselves going (`fuel.js`):
  - **Cells:** fuel is kept in cells, one cell a unit of the Fuel commodity. The core fuel tank holds the hull's own
    (its stock tank of before: a 24 m Shrike 8 cells, a 140 m Bulwark 49; grade B and A hold more), and **Fuel tank**
    modules (internal, sizes 1-7) add more, the bigger the slot (2, 8, 32, 128... cells: 0.8 of a cargo rack's tonnes).
    Tanks hold only fuel. Jumps and lanes cost cells (a full-range jump a quarter of the hull's stock tank). Saves from
    before keep their share of the tank.
  - **Weight** (the owner chose jump range and handling): what the ship carries (the hold's tonnes, ore in the refinery,
    the tanks' cells at a quarter of a tonne each, against the hull's dry weight of 0.15 t per square metre of its
    length) shortens its jump range (a full hauler about a third) and slows its acceleration and turning (a full hauler
    to about two thirds), never its top speed. Fuel in the tanks weighs a quarter of fuel in the hold.
  - **From the hold to the tanks:** Fuel bought or refined goes into the tanks a unit a cell (the radial menu's "Fuel to
    the tanks", or the port's service), never back.
  - **Refineries make Fuel** (the owner chose Water ice and Coal): the radial menu's "Refinery fuel mode" turns mined
    Water and Coal into Fuel, two tonnes to a unit, and works the hold's Water and Coal too (a quarter tonne a second per
    refinery bin).
  - **Hydrogen scoops** (internal, sizes 1-6, grades C to A; explorers come with one): within six of a star's radii the
    cells fill, faster the closer (a size-1 C scoop a quarter cell a second at two radii); within three, the star heats
    the ship (the owner chose heat), more with the scoop open and more from a hotter star, and past its limit the
    modules cook as with the guns (around two and a half radii the heat holds steady). Never at a white dwarf, a
    neutron star or a black hole.
  - **HUD:** the fuel chip shows cells and a gauge; the status line shows scooping and the refinery's fuel mode.
  - Tests: `tests/rifthelm_fuel_t.js` (20), `tests/rifthelm_fuel_browser_t.js` (9, port 8716).
- **0.9.0, Ember Reach becomes Rifthelm (the owner, 2026-12-05):** a game called Ember Reach is already on Steam, so the
  owner chose a new name, and the full rename:
  - **The package** is `rudolf-rifthelm` (`apps/rudolf-rifthelm`), with `replaces = rudolf-emberreach` in its PKGINFO. Rudolf OS
    1.6.2 (its Part 41) puts it in Ember Reach's place on Update and moves the pilots' saves, the taskbar pin and the desktop
    icon. On 1.6.1 it installs as a new game beside Ember Reach and starts empty: the old pilots stay under the old name until
    Rudolf OS is updated.
  - **The game id** is `rifthelm` (`RG.init('rifthelm', {formerly: ['ember-reach']})`): game kit 1.5.0 finds a save under the
    old id in a browser and moves it, Rudolf OS 1.6.2 does in the desktop, and old save files (`ember-reach-save.json`) still
    import. The network game id (duels and wings) is `rifthelm`: it plays with 0.9.0 and later only.
  - **Everything else** follows: the title, the store text ("Formerly Ember Reach"), the docs (`docs/plan-rifthelm*.md`), the
    tests (`tests/rifthelm_*`), the skins tool (`tools/rifthelm-skins`), the online relay's worker (`rifthelm-duel-relay`, not
    deployed yet) and the code's module names (`EmberCombat` and the rest are `RiftCombat` and so on). Rudolf OS's LAN
    service name (`_emberduel._tcp`) is the duel service's own, shared by all Library games, and stays.
  - Tests: `tests/gamekit_formerly_browser_t.js` (6, port 8714).
- **0.8.2, guns you can see and hear, and targeting by the reticle (the owner asked 2026-12-01 08:46, 08:50, 08:51):**
  - **Models on the hardpoints** (`arms.js`): every gun is drawn where its hardpoint is, by family (pulse and burst
    lasers, heavy lasers, gatlings with a barrel cluster, the mass driver with coils that glow while it charges,
    mining lasers), grown with its ship so a capital's turrets read as turrets. A turret sits on a ring and swings
    to where it aims at its own speed (160°/s; gimbals 240°/s), holds there a moment after its last shot, then goes
    back to rest; a fixed gun points along the nose. A flash at the muzzle with each shot. Drawn for ships within
    1.6 km (4 km for big ones) and for your own ship in the third-person view; not on Low quality.
  - **Gatlings spool:** asked to fire, the barrels turn for 0.3 s before the first round (kept spun while you keep
    firing, within a quarter second), then run down over about a second; the barrels on the model turn with it.
  - **What flies:** rounds leave a tracer back along their path; mass-driver slugs a longer trail; missiles and
    torpedoes an exhaust trail; a laser's beam is a hot white core in a coloured halo. A hit on shields is a blue
    ripple, on a hull orange sparks.
  - **Sound** (`sound.js`): each family layered for weight (a crack, a body, a tail): lasers rise in pitch as the
    ship's heat rises; a gatling's spool-up whine before it fires and its spin-down after; a heavy laser's recharge
    whine; the mass driver's charging hum, then crack, ring, a vent and the clack of the next slug; the missile
    rack's reload; a torpedo's launch thump. Other ships' are placed in space like the rest (0.8.0).
  - **T targets what's in your reticle** (the nearest to its centre within 5°, or the thing's own size seen from
    here if bigger), not the next in a list; nothing there, the target stays and it says so. **Holding T and turning
    the wheel** steps through the target ship's modules (power plant, engines, jump drive, shields, sensors,
    weapons and the rest), then the whole ship again: your guns, and turrets on Manual, aim at that module (where it
    sits in the hull), and 70% of the damage that reaches modules goes to it. Shown in the target panel and as a
    small diamond on the ship. Turrets on Auto and Forward pick their own targets as before.
  - `tests/rifthelm_arms_t.js` (9), `tests/rifthelm_arms_browser_t.js` (7, port 8712).
- **0.8.1, a hit marker (the owner asked 2026-11-30 07:13):** when your shot lands on another ship you hear a very
  short tick under the gunfire, like the one under Elite Dangerous's multi-cannon fire the owner pointed to (a video
  this session couldn't open, so the tick is made from that description): a high, glassy one while its shields hold,
  a lower, drier one once you're into its hull. From the middle (it's for you), on the effects volume, at most 25 a
  second; none for mining or for other ships' hits. A wing guest hears theirs on the host's ships too (`sound.js`
  `hitmark`). `tests/rifthelm_sound_browser_t.js` (8).
- **0.8.0, sound in space (the owner asked 2026-11-30 05:49):** sounds heard from where they are (`sound.js`).
  - **Placed:** another ship's gunfire, its turrets', explosions, collisions and the hits on your own ship (from the
    side the shot came from) are each heard from their place, through a Web Audio panner that follows the camera's
    facing (in the cockpit and in the third-person view).
  - **3D sound** (Settings, Audio): *Headphones (all round)*, HRTF, which gives left and right, ahead and behind,
    above and below; *Speakers (left and right)*, the default; *Off*, from the middle as before.
  - **Distance:** quieter and duller farther off (a low-pass closing with distance), each kind with its own reach:
    gunfire a few hundred metres, explosions much farther.
  - **Doppler:** something closing sounds higher, going away lower (within a fifth).
  - **Engines:** the four nearest ships within 2.5 km are heard all the time from where they are, louder with their
    throttle, deeper for a bigger ship.
  - **The cockpit:** a faint resonance of its own (a short convolution), none in the third-person view.
  - **Light:** at most 24 placed sounds at once; past that a sound plays from the middle.
  - **New words:** 3D sound, Headphones (all round), Speakers (left and right), in all eight languages.
  - **Tests:** `tests/rifthelm_sound_browser_t.js` (6).
- **0.7.9, turrets (the owner asked 2026-11-29 16:53):** a third kind of mount beside fixed and gimballed.
  - **The turrets** (`outfit.js`, `combat.js` `TURRETED`): turreted pulse lasers and light gatlings (small
    hardpoints), turreted burst lasers and gatlings (medium), a turreted mining laser and a turreted tractor beam. A
    turret turns to aim anywhere in its arc (100° round the way its hardpoint faces) for 30% less damage than a fixed
    gun. The burst laser is new: the medium hardpoint's laser (2.2 × 5/s), fixed, gimballed or turreted.
  - **The big hulls' hardpoints** (`outfit.js` `POINTS`; `ships.js`): the L and XL hulls have many more small and
    medium hardpoints, round their flanks, top, belly and back, for defence, support and mining. Warships (frigate,
    patrol cruiser, raider, destroyer, battlecruiser) keep their large and huge hardpoints on the spine, facing ahead.
    The utility hulls (freighters, the tanker, the explorer, the miner, the colony ship) gave theirs up for medium
    ones. A hardpoint facing anywhere but ahead takes only a turret or a missile rack; the outfitter offers only those
    there. The stock fits turret the flanks; the Atlas's mining lasers and tractor are turreted, with two more mining
    turrets on its belly.
  - **Modes** (the radial menu's Turrets item, on a ship with turrets; saved): *Manual* (the trigger fires them at
    your target, each that can bear), *Auto* (each fires by itself at the nearest hostile it can bear on; in Analysis
    mode the mining turrets mine the nearest asteroid), *Forward* (along the nose, with the trigger, as fixed guns).
    NPC turrets are always on Auto, at the nearest enemy each can bear on.
  - **Tractors:** a turreted tractor reaches 1.2 km (a fixed one 600 m) and pulls harder.
  - **Mass lock:** a big ship feels less of it: the lock is divided by the cube root of half its own weight (M 1.26,
    L 1.59, XL 2, capital 2.71). A lone escort barely slows an L ship; a crowd still slows or stops it.
  - **Old saves:** a ship fitted before its hull's hardpoints changed keeps its modules, moved onto the new hardpoints
    (a gun sent to a flank turned into its turreted version). What finds no place is refunded at its full price in
    the home currency, with a message (`outfit.js` `reslot`, `save.js` `shipFit`).
  - **Tests:** `tests/rifthelm_turrets_t.js` (17), `tests/rifthelm_turrets_browser_t.js` (4).
- **0.7.8, war fights, pilots who mind their skins, mass lock and big hulls (2026-11-29):** the work that reached
  0.7.7's pull request after it was merged, and the mouse locked in mouse flight.
  - **The mouse held in mouse flight (the owner asked 2026-11-29 15:55):** with mouse flight on, the pointer is
    locked to the game (Pointer Lock) and hidden, so nothing sits over the crosshair. The mouse's movement moves a
    virtual pointer, a small mark on the HUD with a faint line to it from the reticle, which steers as the real
    pointer did (off the centre, the ship turns).
    - **Freed** whenever something needs the pointer: the radial menu, the escape menu and any screen over the flight
      (the map, the starport, settings), or touch controls on screen. Held again when that goes.
    - **Esc** frees the mouse (the browser's own rule for a locked mouse) and opens the escape menu.
    - **The browser's rule:** a page can lock the mouse only just after a click or a key. Past that, the HUD says
      "Click to fly with the mouse again", and that click doesn't fire.
    - **Where the host refuses the lock** (a frame without `allow-pointer-lock`; Rudolf OS's games frame allows it),
      mouse flight works as before: the pointer seen, steering from where it is.
    - `tests/rifthelm_mouselock_browser_t.js` (8).
  - **Liveries:** a power's navy wears its power's livery (not *military* for every navy), so two sides at war look
    apart. `tests/rifthelm_skins_t.js` (7).
  - **War fights (the owner asked 2026-11-29 10:16):** a contested system's fight now comes in one of three sizes
    (`encounters.js` `warFight`):
    - **An encounter:** two or three light ships a side (XS to M), close together; no more come.
    - **A skirmish:** five to seven a side, up to L, spread over a few km. One to three waves of two or three ships
      drop out of hyperspace as it goes on; a side is kept to nine. Never a capital ship.
    - **A battle:** twenty and more a side, up to XL, often with a capital ship each, in five groups a side over
      about 20 km. Four to six waves of three to six ships keep it above 40 ships in all (a side is kept to 25).
    - **Which size:** where the front is fought over, 35% encounters, 40% skirmishes, 25% battles. Where it is quiet,
      a fight on about a third of the days: 75% encounters, 25% skirmishes, never a battle.
    - **On arrival** the HUD names the fight, its sides, its size and how far ahead it is. Reinforcements arrive with
      a blue-white flash and a message.
  - **The fighting itself** (`combat.js` `think`'s `war`, only between two ships neither of them the player's or the
    wing's; nothing changes against the player or in duels). Before, two war ships passed once and then circled a
    few hundred metres apart, all but never firing (60 s, no kills):
    - a light ship that can't bring its nose round breaks away for up to 4 s and comes back for a pass; the other has
      it ahead as it goes;
    - a heavy ship (a Halberd and up) doesn't dogfight: it closes to about 1.4 km, slows and turns its guns on the
      target;
    - each fires once its target fills its sights, and minds its heat: past 80% only the gatlings fire, until 45%;
    - a wing piles onto a ship whose shields are down and stays on it, since shields come back 2.5 s after the
      last hit;
    - navies at war fit their lasers and gatlings gimballed (`warFit`; also against the player, if the player joins
      in).
    - **Measured** (node, the game's own flight and guns): a skirmish loses four or five ships in three minutes; a
      battle about a dozen in four, L ships among them; an encounter of light ships one to three in four minutes.
      A battle ran at full speed in the browser test.
  - **Tests:** `tests/rifthelm_war_t.js` (14), `tests/rifthelm_war_browser_t.js` (5).
  - **Pilots who mind their skins (the owner asked 2026-11-29 11:10 and 11:11):** every NPC pilot, fighting the player
    or another ship (not in duels), now sees the fight round it (`combat.js` `senseOf`, think's `sense`):
    - **Dodging:** an enemy's nose held on it within 3 km, noticed after a moment, and it breaks hard. A good pilot
      with its own shot lined up, shields above 40% and only one gun on it holds its shot instead. Heavy ships don't
      dodge.
    - **Flying round ships:** a ship it's closing on, within a second or few, is steered round.
    - **Time on target:** in a close turning fight a good pilot comes off the throttle to turn inside its target.
    - **Fleeing:** nearly dead (as before) or with no gun it can fire (weapons or power out, ammunition gone), it runs
      from where its enemies are, dodging. Its hyperspace drive charges as it runs (8 s, slowed by mass lock), and
      it jumps out with a flash and a message. XS ships have no drive; ships that never run still don't.
    - **By difficulty** (the player's Rookie, Pilot or Admiral, for every NPC now, not only those fighting the
      player): an Admiral's pilots notice guns on them sooner (0.15 s to Rookie's 0.55), dodge likelier (85% to
      15%), look further ahead for ships in the way (3 s to 1.5 s) and alone press their shot and corner.
    - **A fix on the way:** a Rookie's wandering aim moved its target's own position (the player's ship included)
      when its lead gun was a laser. It aims at a copy now.
  - **Mass lock from ships and asteroids (`masslock.js`):** each ship weighs by class (XS 1, S 2, M 4, L 8, XL 16,
    capital 40), each asteroid by size (a 60 m one 1, a 240 m one 8). Each pulls out to a reach growing with its
    weight (2.5 km for 1, 5 km for 8, 8.5 km for a capital ship), less the farther off. Under a total of 1 nothing;
    above it a jump or cruise charges half again as long per point; at 10 it can't charge. The HUD's charge shows
    the factor (JUMP 9 ×2.4) and MASS LOCKED when it's blocked; a refusal names what holds you. Your own wing doesn't
    count. A port's or world's lock and hostiles within 5 km holding you out of cruise are unchanged.
  - **Tests:** `tests/rifthelm_npcpilots_t.js` (15), `tests/rifthelm_masslock_browser_t.js` (5).
  - **Big hulls collide by their shape (the owner asked 2026-11-29 11:51):** collisions were balls of half a ship's
    length, so a capital ship's reached 800 m to 1.1 km out from its middle, far past its hull (it is 0.72 of its
    length across at the stern, a point at the nose). Now L, XL and capital ships (100 m and over) collide by their
    hull's wedge (`duel.js` `contact`, `shipRock`, `hullNear`), with the player, with asteroids, and with the other
    NPC ships (a fighter bounces off a capital ship instead of passing through it; small ships still pass each
    other). The knock is split by mass, as before. Ships under 100 m keep their ball.
    Weapons hit them by the same hull (the owner asked 12:28; `combat.js` `hullRay`): lasers, rounds, missiles and
    torpedoes, so a shot 400 m over a capital ship's middle misses and one at its broad stern corners hits; NPC
    gunners judge a big target's width by its hull.
  - **Tests:** `tests/rifthelm_hulls_t.js` (15), `tests/rifthelm_hulls_browser_t.js` (4).
- **0.7.7, skins (the owner's art, 2026-11-29):** the owner painted over the game's unfolded templates (four sheets),
  and asked for them on the in-game models, with look-alike versions as liveries for the factions they suit.
  - **The renderer** draws a skin where a model has one: a texture array of four 2048 px atlases, each vertex's
    place on it (`skinuv.js`), and the item's skin. Models with none keep their flat colours.
  - **What wears one:** every ship hull (they share one shape, scaled), each station's parts and dock mouth, and each
    surface building and landing pad. Only at full detail: farther off, the low-detail models keep their colours.
  - **Liveries:** *own* (the stag): your ship, the wing's pilots and nomads. *Military* ("07", blue lights): navies,
    the Marshals, Hegemonies, Thrones and Directorates. *Trade* (the red triangle): Compacts, Collectives, free ports,
    prospectors and pirates. *Civic* (the winged emblem): Republics, Assemblies, Theocracies and everyone else.
    Riftborn, Precursor craft and the Rift's anchorages keep their own colours.
  - **The fit (checked model by model in every livery, the owner asked 2026-11-29 07:39):**
    - **The ship:** each of its pieces is pinned to its piece on the sheet, upright and never mirrored. Its top and
      its sides are each painted as one design mirrored across the spine, so the hull reads the same from both sides.
    - **Everything else** takes its skin by its shape (`meshes.js` `paint`), from a material cut from the sheets:
      - a cylinder: the sheet's strip wrapped round it along its length (several times round a squat one), and its
        ends capped;
      - a beam: its long faces along its length;
      - a ring: a panel along each segment;
      - pods, tanks and domes: round like a globe;
      - dock mouths and pads: laid flat.
    - **Why:** the first fit stretched each sheet piece over its unfolded template piece. But the sheets put a cylinder's
      caps at the ends of its strip, where a player expects them, and the templates put them on its long edges, so caps
      and panels landed in the wrong places.
  - **Loading:** each skin is a script holding its image as data (`skins/*.js`, about 0.5 MB each). WebGL refuses an
    image fetched by URL in the game's sandboxed frame. `?noskins` leaves them off.
  - **Tests:** `tests/rifthelm_skins_t.js` (6), `tests/rifthelm_skins_browser_t.js` (4).
- **0.7.6, Precursor sites and lodestones (L4.5):** the Rift's Precursor sites on the ground: guardian pylons with
  lances, a vault sealed until the site is read, Precursor Relics, a Precursor blueprint, a lodestone in every vault,
  a guardian pair from orbit. See `plan-rifthelm-sites.md`, "L4.5, as built".
- **0.7.5, the mouse yaws (the owner, 2026-11-25):** with mouse flight on, moving the pointer left and right of the
  centre yaws the ship and up and down pitches its nose. Settings → Controls has "Mouse left and right": Yaw (the
  default) or Roll, beside "Invert mouse pitch". Tested in `tests/rifthelm_settings_t.js` (25) and
  `tests/rifthelm_mouse_browser_t.js`.
- **0.7.4, artifacts (L4.3 of [plan-rifthelm-sites.md](plan-rifthelm-sites.md)):** ruins' vaults, and now and
  then their structures, hold finds:
  - **star charts**, marking more of their builders' ruins;
  - **inscriptions**, sold to cartographers or returned for standing;
  - **devices**, studied for cheaper builds or recycled;
  - **relics**, sold.
  The artifact broker has a Finds section, and cartographers offer excavation contracts.
- **0.7.3, ruin fields' wardens (L4.2b of [plan-rifthelm-sites.md](plan-rifthelm-sites.md)):** each ruin field's
  old warden towers wake and fire as you come low and near. Shot down, they stay down for the season, and their remains
  are surveyed. Opening a vault calls a second wave of sentinels half the time. The star map lists the sites you know.
- **0.7.2, ruin fields in the game (L4.2a of [plan-rifthelm-sites.md](plan-rifthelm-sites.md)):** ruin fields
  and outlying ruins are drawn on their worlds' ground, their plazas levelled. They're found from orbit, by a ground
  scan or by coming near. Their structures are surveyed by hovering over them or landing beside them, and the vault
  is opened by landing on its plaza. That gives Artefacts, a blueprint now and then, and site data for cartographers.
- **0.7.1, sites on the ground, the model (L4.1 of [plan-rifthelm-sites.md](plan-rifthelm-sites.md)):**
  `sites.js` works out each system's ruin fields, outlying ruins (waystations, on moons whenever there are any, else
  usually the farthest planet),
  Precursor sites, old hulks and fresh wrecks, with their layouts and models; ruins grouped into peoples with
  styles of their own; `sites.html` shows them. Nothing in flight yet. The orbital ruin cache is now seeded from the
  ruin. The owner chose to build L4 before the Core's story, and answered most of both plans' open questions.
- **0.7.0, the release:** the pilots and co-op plan ([plan-rifthelm-pilots.md](plan-rifthelm-pilots.md), P1 to
  P6b) and raids (L3.6) in one build: six pilots in one galaxy, difficulty and Hardcore, the Contraband Merchant, the
  co-op wing and its roaming, raids. The build named just Rifthelm (it was the Single-Player Alpha Build), and the
  store description rewritten for all of it (it had stopped at 0.5.3, and
  still listed multiplayer as to come). The full suite and the browser playthrough (`tests/rifthelm_t.js`) pass.
- **0.6.6, raids on surface ports (L3.6 of [plan-rifthelm-landing-work.md](plan-rifthelm-landing-work.md)):**
  coming within 20 km of a surface port on a day it's raided, a gang's ships over it, fighting its traffic, a forward
  base's turrets and you. Driven off with your help, a defence reward and standing with its holder; left to it, the
  port looted. No landing clearance while a raid is on. `raids.js`; tested in `tests/rifthelm_raids_t.js` and
  `tests/rifthelm_raids_browser_t.js`.
- **0.6.5, the wing together away from the host (P6b of [plan-rifthelm-pilots.md](plan-rifthelm-pilots.md)):**
  in a system the host isn't in, the first of the wing there keeps it for the others who come: they see each other
  and its ships, their shots and its NPCs' hits passed through the host; the keeper leaving, the next keeps it; the
  host arriving takes it over. Tested in `tests/rifthelm_wing_together_browser_t.js` (three pages).
- **0.6.4, roaming apart (P6a of [plan-rifthelm-pilots.md](plan-rifthelm-pilots.md)):** a guest no longer has
  to follow the host. Away from the host, a guest's game keeps the system it's in (its own pirates, patrols and
  traffic, its missions' ships), still in the host's galaxy: the host's market records and colonies there, its
  trades recorded in the host's markets. The Wing screen shows where each of the wing is; the host arriving takes
  the system over, and leaving gives it back. A shared mission done away counts. A guest can't claim a colony in the
  host's galaxy. Tested in `tests/rifthelm_wing_roam_browser_t.js`.
- **0.6.3, missions shared in the wing (P5c of [plan-rifthelm-pilots.md](plan-rifthelm-pilots.md)):** the host
  shares its missions from the Wing screen; each guest may take one as their own copy (within their three, due when
  the host's is). The host's game brings the mission's ships and counts the kills, whoever makes them; time in the
  system, deliveries and surveys count for everyone who took it, whoever does them; each pilot is paid in their own
  game. Tested in `tests/rifthelm_wing_t.js` and `tests/rifthelm_wing_missions_browser_t.js`.
- **0.6.2, the wing at the ports (P5b-2 of [plan-rifthelm-pilots.md](plan-rifthelm-pilots.md)):** guests dock
  at the host's ports, each pilot on their own pad, and trade in the host's markets (their trades recorded there)
  with their own money and cargo; the host's colonies show in its system; a docked host's system goes on for the
  wing out in it. Tested in `tests/rifthelm_wing_t.js` and `tests/rifthelm_wing_ports_browser_t.js`.
- **0.6.1, the wing flies together (P5b-1 of [plan-rifthelm-pilots.md](plan-rifthelm-pilots.md)):** the
  pause menu's Wing hosts or joins a co-op wing of up to four (online or on this network). Guests fly into the
  host's system on the host's day; everyone sees everyone, the host's NPCs and the shots; the host's game decides
  hits (each pilot taking them at their own difficulty, a guest paid for a kill); the wing can't hurt itself; guests
  follow the host's jumps or rejoin; each pilot's death rules; a guest's galaxy is never written, and leaving puts
  them back on their own day. Docking and markets in a wing come next. Tested in `tests/rifthelm_wing_t.js` and
  `tests/rifthelm_wing_browser_t.js`.
- **0.6.0, rooms of four (P5a of [plan-rifthelm-pilots.md](plan-rifthelm-pilots.md)):** the duel relays
  (Node, the Worker, and Rudolf OS's LAN relay) take co-op wings of up to four beside duels (protocol 2,
  docs/duel-protocol.md); net.js's `room()` seats guests, turns away another version and, at a Hardcore host, pilots
  without Hardcore. No gameplay yet (P5b). Tested in `tests/rifthelm_duel_relay_t.js` and
  `tests/rifthelm_wing_net_t.js`.
- **0.5.9, the Precursor cloaking device (P4 of [plan-rifthelm-pilots.md](plan-rifthelm-pilots.md)):** a
  ship's utility module that raises a cloaking field (key 3, or the radial menu): AI ships lose the ship, missiles
  their lock; it builds heat (about 33 s from cold) and fails at overheat; firing or a hit shows the ship for 3 s;
  in third person, a faint ghost. The pilot's for good, never sold or stored. Awarded at the main questline's end
  on Hardcore (M6); until then only the tests give it. Tested in `tests/rifthelm_cloak_t.js` and
  `tests/rifthelm_cloak_browser_t.js`.
- **0.5.8, the galaxy's storage (P2b of [plan-rifthelm-pilots.md](plan-rifthelm-pilots.md)):** the galaxy
  over ten records (a head, and nine parts by region for colonies, first discoveries and names, written only when
  they change), compact colonies (about 200 bytes), up to 6 MB a record where the desktop says so (Rudolf OS
  1.6.2) and 256 KB where it doesn't (1.6.1): up to 60 MB, with a warning at 80%. An older one-record galaxy is
  split at the next save. The game kit (1.4.0) follows the desktop's limit and keeps browser saves in IndexedDB.
  Tested in `tests/rifthelm_galaxystore_t.js` and `tests/rifthelm_galaxystore_browser_t.js`.
- **0.5.7, the Contraband Merchant (P3 of [plan-rifthelm-pilots.md](plan-rifthelm-pilots.md)):** for
  Hardcore pilots, at a great power's major starports: six pieces a week of weapons and modules a fifth stronger
  than their grade (still under Precursor work), at 1.6 times the price. Bound to the pilot for good (never sold,
  traded in or recycled; a ship that leaves keeps its contraband in storage), not illegal; uninsured while Hardcore
  is on, twice the premium after. Fixed: the insurer's quote and first week left out the difficulty. Tested in
  `tests/rifthelm_contraband_t.js` and `tests/rifthelm_contraband_browser_t.js`.
- **0.5.6, careers (P2 of [plan-rifthelm-pilots.md](plan-rifthelm-pilots.md)):** a new pilot's name,
  difficulty (Rookie, Pilot or Admiral: rewards, damage taken, insurance and how enemies fight) and Hardcore
  (×1.5 rewards, Admiral until it ends; a destroyed ship loses the pilot, the galaxy keeping their colonies as
  independent ones). Your pilot in the pause menu changes the difficulty while docked and turns Hardcore off for
  good. Fixed: the pause menu was hidden behind the port's screens. Tested in `tests/rifthelm_career_t.js` and
  `tests/rifthelm_career_browser_t.js`.
- **0.5.5, pilots (P1 of [plan-rifthelm-pilots.md](plan-rifthelm-pilots.md)):** up to six pilots in one
  galaxy they share: markets, mined asteroids, war events, colonies, first discoveries and names are the galaxy's;
  money, ships, reputation, missions and exploration data are each pilot's. The pilots' screen (the pause menu's
  Pilots) plays, starts, deletes, or wipes the galaxy; an old save becomes pilot 1. Tested in
  `tests/rifthelm_pilots_t.js` and `tests/rifthelm_pilots_browser_t.js`.
- **0.5.4:** ballistic weapons (gatlings, torpedoes, missiles) make no heat; hybrid ones (the mass driver, the
  disruptor) still do, as lasers do. Tested in `tests/rifthelm_combat_t.js`.

Still to come: the online relay put up (0.5.2 has it ready), and the Core's story (with the Precursor cloaking device it
awards a Hardcore pilot). (Raids came with 0.6.6; co-op, the wing, with 0.6.0 to 0.6.5; the release, 0.7.0.)
- **The plan for pilots and co-op:** six save slots in one shared galaxy, Rookie/Pilot/Admiral, Hardcore and its
  Contraband Merchant and cloak, co-op for four, in [plan-rifthelm-pilots.md](plan-rifthelm-pilots.md) (steps
  P1–P6).
- **The plans for what follows L3:** ground sites (L4: ruins, Precursor sites and crash sites) in
  [plan-rifthelm-sites.md](plan-rifthelm-sites.md); the Core's story (M6) and the later landing items
  (atmospheres, surface vehicles, night lights) in [plan-rifthelm-core.md](plan-rifthelm-core.md); landing on worlds
  with air (planned only) in [plan-rifthelm-atmospheres.md](plan-rifthelm-atmospheres.md).

## Open questions

- The name.
- Whether the WOS "rich galaxy" mix should be an option at all.
- How long jumps take in game time, and whether time matters (factions moving, markets drifting).
- Multiplayer: shared fronts (everyone's war effort added up online, optional) and shared discoveries are
  possible because the galaxy and the wars are deterministic; not before M5.
- The great powers' names: generated today; hand-written names and cultures may suit them better.
- Game time: how long a season feels in play (30 game days; jumps and lanes take days).
- Flight: whether FA-off should have a speed cap (today it has none: the main drive is the only limit). The 40%
  blue zone and the time constants are starting values for playtests.

## Sources

- Hernquist profile, mass inside r, Re = 1.8153 a: [On two mass estimators for clusters of galaxies](https://arxiv.org/pdf/astro-ph/9902166); as a fit to ellipticals: [Mass-to-light ratio gradients in early-type galaxy haloes](https://arxiv.org/pdf/astro-ph/0411639)
- de Vaucouleurs and Sérsic profiles: [Sérsic profile](https://Www.Wikipedia.org/wiki/Sersic_profile)
- M32 and compact ellipticals: [Messier 32](https://en.wikipedia.org/wiki/Messier_32); [M32's velocity dispersion](https://arxiv.org/pdf/astro-ph/0202307); [radial age and metal gradients in M32](https://arxiv.org/abs/astro-ph/0411118); [cE masses and sizes](https://web3.arxiv.org/pdf/2502.20594)
- Habitable zone: [Kopparapu coefficients (Table 1)](https://arxiv.org/pdf/2301.13836); [Habitable Zones Around Main-Sequence Stars](https://alphaxiv.org/abs/1301.6674)
- Earth Similarity Index: [PHL](https://phl.upr.edu/projects/earth-similarity-index-esi); [weights](https://scipython.com/books/book2/chapter-2-the-core-python-language-i/problems/earth-similarity-index/)
- Mass-radius relation: [The mass-radius relation of exoplanets, revisited](https://arxiv.org/pdf/2311.12593)
- Drake equation: [Wikipedia](https://www.wikipedia.org/wiki/Drake_equation); [Kepler-era fp and ne](https://fermi-sim.pages.dev/research-drake.html)
- Ellipticals and life: [Dayal et al. 2015](https://astrobiology.com/?p=12744); [Whitmire 2020](https://www.arxiv.org/pdf/2003.13643)
- WOS data: the WOS Galaxy Map in RudolfOS (`desktop/base_v24.html`), statistics only.
- Oolite's flight: [a Newtonian ship under computer-controlled thrusters, built to fly like Elite](https://bb.oolite.space/viewtopic.php?p=4701); [roll, pitch and yaw controls](https://oolite.readthedocs.io/en/latest/index.pdf); [roll versus yaw](https://wiki.alioth.net/index.php/Roll_vs_Yaw_crusades)
