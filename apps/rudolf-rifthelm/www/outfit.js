/* ===== Rifthelm: outfitting (docs/plan-rifthelm.md, "Outfitting").
   A ship's modules in four categories:
   - Core modules, one each, sized to the hull: power plant, thrusters, manoeuvring thrusters, hyperdrive, life
     support, fuel tank and canopy. Graded C (stock), B and A.
   - Internal modules, chosen for the ship's role, in its internal slots (sizes 1-7): cargo racks, shield generators,
     armour plating, refineries (mining), relay boosters (more hyperdrive range), and alien relay boosters, found
     only in ruins.
   - External modules on the hardpoints (small, medium, large, huge): weapons, mining lasers, tractor beams.
   - Utility mounts: active scanners (warrants, cargo manifests, asteroid resources) and passive sensors (the nav
     beacon receiver, the cartographic sensor that charts wild systems, linguistic decoders for other species'
     languages).
   A ship's stats come from its hull and its modules (derive): hold, shields, hull, jump range, fuel, speed. Power:
   the plant must cover what the modules draw. Ships are sold with a stock loadout matching their hull's figures.
   The fit is plain data, kept in the save with the ship. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const S = req('ships.js', 'RiftShips'), F = req('factions.js', 'RiftFactions'), Fu = req('fuel.js', 'RiftFuel'), E = req('economy.js', 'RiftEconomy');

const SIZE = {XS: 1, S: 2, M: 3, L: 4, XL: 5, Capital: 6};
/* P: Precursor, built from the blueprints in the Rift's ruins (better than anything the living make), and sold in the
   Wasteland systems' ports only, very dear (dear, below) */
const GRADE = {C: {k: 1, price: 1}, B: {k: 1.15, price: 2.6}, A: {k: 1.3, price: 6.5}, P: {k: 1.6, price: 18}};
/* (0.5.7) contraband (contraband.js): a variant a fifth stronger than its grade (an A's 1.3 becomes 1.56, still under
   the Precursor's 1.6), at 1.6 times the price. m.cb marks it; m.by is the pilot it's bound to */
const CB = {k: 1.2, price: 1.6};
/* (the crafting plan, Part D) an artificer's upgrades: m.up steps, each a little more of the module's own strength for a
   little more power. *start* values: k, draw: what a step adds; most: the steps a grade can take, so that nothing upgraded
   passes Precursor work but Precursor work; fee: of the module's price, times the step; floor: SU, times the step and the
   size, at least. MODS: what can be upgraded, those whose strength is a number the game scales */
const UP = {k: 0.03, draw: 0.02, most: {C: 5, B: 5, A: 5, P: 3}, fee: 0.15, floor: 2000};
const UPMODS = new Set(['power', 'thrusters', 'maneuver', 'hyperdrive', 'life', 'fuel', 'canopy', 'shield', 'armour', 'relay', 'scoop']);
const canUp = m => !!m && !m.cb && !!GRADE[m.grade] && !!CAT[m.id] && (UPMODS.has(m.id) || (CAT[m.id].cat == 'external' && !!CAT[m.id].weapon && !['mining', 'miningT', 'missile'].includes(m.id)));
/* the steps a module can take, and those it has: whatever a save or another game says, never more than are allowed */
const mostUp = m => canUp(m) ? UP.most[m.grade] : 0;
const upOf = m => m && m.up > 0 ? Math.min(mostUp(m), Math.floor(+m.up)) || 0 : 0;
/* a module with its steps put right; the same one where they are */
function trim(m) { if (!m || m.up === undefined) return m; const n = upOf(m); if (n && m.up === n) return m; const o = Object.assign({}, m); if (n) o.up = n; else delete o.up; return o }
const trimFit = fit => Object.assign({}, fit, {core: Object.fromEntries(Object.entries(fit.core).map(([k, m]) => [k, trim(m)])), internal: fit.internal.map(trim), external: fit.external.map(trim), utility: fit.utility.map(trim)});
/* a gun's damage beside an ordinary one's: contraband's fifth, and its steps */
const gunOf = m => (m.cb ? CB.k : 1) * (1 + UP.k * upOf(m));
const kOf = m => GRADE[m.grade].k * gunOf(m);
/* internal slots by hull size (largest first); freighters, miners and carriers get a bigger second slot */
const INTERNAL = {XS: [2, 1, 1], S: [3, 3, 2, 1], M: [4, 4, 3, 2, 2], L: [5, 5, 4, 3, 3, 2], XL: [7, 6, 5, 5, 4, 3], Capital: [7, 7, 7, 6, 6, 5, 5]};
const UTILITY = {XS: 2, S: 3, M: 4, L: 5, XL: 6, Capital: 8};
const HOLDY = /hauler|freighter|miner|mining|trader|salvager|tanker|colony|carrier|liner|explorer/;

/* the catalogue. cat; name; sizes [min, max]; grades; price (SU, at size 1 grade C); draw (MW per size); text */
const CAT = {
	/* core */
	power: {cat: 'core', name: 'Power plant', grades: 'CBA', price: 3000, draw: 0, text: 'Powers every module'},
	thrusters: {cat: 'core', name: 'Thrusters', grades: 'CBA', price: 2500, draw: 0.5, text: 'Top speed and thrust'},
	maneuver: {cat: 'core', name: 'Manoeuvring thrusters', grades: 'CBA', price: 1800, draw: 0.3, text: 'Turn rates and side thrust'},
	hyperdrive: {cat: 'core', name: 'Hyperdrive', grades: 'CBA', price: 4000, draw: 0.4, text: 'Jump range'},
	life: {cat: 'core', name: 'Life support', grades: 'CBA', price: 1200, draw: 0.2, text: 'Air for the crew; a better unit holds out longer'},
	fuel: {cat: 'core', name: 'Fuel tank', grades: 'CBA', price: 800, draw: 0, text: 'The hull\'s own fuel cells: a better grade holds more'},
	canopy: {cat: 'core', name: 'Canopy', grades: 'CBA', price: 900, draw: 0, text: 'Reinforced canopies take more punishment'},
	/* internal */
	cargo: {cat: 'internal', name: 'Cargo rack', grades: 'C', sizes: [1, 8], price: 400, draw: 0, text: 'Hold space'},
	/* (0.9.1, fuel.js) more fuel cells, holding only fuel, a quarter the weight of fuel in the hold; and the hydrogen scoop */
	tank: {cat: 'internal', name: 'Fuel tank', grades: 'C', sizes: [1, 7], price: 600, draw: 0, text: 'More fuel cells: only fuel, a quarter the weight of fuel in the hold'},
	scoop: {cat: 'internal', name: 'Hydrogen scoop', grades: 'CBA', sizes: [1, 6], price: 5000, draw: 0.4, text: 'Fills the fuel cells near a star, in cruise: the closer, the faster and the hotter'},
	shield: {cat: 'internal', name: 'Shield generator', grades: 'CBA', sizes: [1, 7], price: 2200, draw: 0.5, text: 'Shields'},
	armour: {cat: 'internal', name: 'Armour plating', grades: 'CBA', sizes: [1, 7], price: 1500, draw: 0, text: 'More hull'},
	/* (the Orbital Strike Suite: orbit.js OSS; only L, XL and Capital hulls) */
	oss: {cat: 'internal', name: 'Orbital Strike Suite', grades: 'C', sizes: [1, 1], price: 400000, draw: 0.2, big: true, text: 'Shows the strikes a ground battle asks for under an assault, and turns the ship\'s own weapons on them from low orbit'},
	/* (collector drones: drones.js; only L, XL and Capital hulls, and offered only where big ships are commanded) */
	collector: {cat: 'internal', name: 'Collector drone bay', grades: 'CBA', sizes: [2, 2], price: 16000, draw: 0.4, big: true, text: 'Drones that fetch canisters, ore, pods and salvage by themselves: 2 drones to 1.5 km, 5 to 3.75 km or 8 to 6 km by grade'},
	refinery: {cat: 'internal', name: 'Refinery', grades: 'C', sizes: [1, 6], price: 6000, draw: 0.4, text: 'Refines mined ore into tonnes of cargo'},
	relay: {cat: 'internal', name: 'Relay booster', grades: 'CBA', sizes: [1, 5], price: 9000, draw: 0.6, text: 'More hyperdrive range'},
	alien: {cat: 'internal', name: 'Alien relay booster', grades: 'A', sizes: [2, 4], price: 0, value: 400000, draw: 0.3, ruins: true, text: 'Far more range: built from a ruin\'s blueprint'},
	autopilot: {cat: 'internal', name: 'Autopilot Computer', grades: 'C', sizes: [1, 1], price: 3500, draw: 0.1, text: 'Docks the ship once cleared, in space or on a pad, and assists cruise to the navigation target'},
	/* (0.9.89, cruisers.js) pulls another ship out of cruise: a better grade reaches farther and holds a faster ship, a bigger one bigger prey */
	breaker: {cat: 'internal', name: 'Cruisebreaker', grades: 'CBA', sizes: [1, 3], price: 18000, draw: 0.4, text: 'Pulls another ship out of cruise. Size 1 holds ships up to M, size 2 up to L, size 3 any'},
	phaser: {cat: 'internal', name: 'Alien dimensional phaser', grades: 'A', sizes: [3, 3], price: 0, value: 300000, draw: 1.5, ruins: true, text: 'Lets the ship pass through a black hole\'s wormhole: built from a ruin\'s blueprint'},
	/* external: size is the smallest hardpoint it fits (1 small ... 4 huge) */
	/* (weapons: fixed fire along the nose, gimballed track a target within a circle of the screen for 15% less damage
	   and half again the price: combat.js) */
	pulse: {cat: 'external', name: 'Pulse laser (fixed)', grades: 'C', sizes: [1, 1], price: 4000, draw: 0.3, weapon: true, text: '1.2 dmg × 6/s, hitscan, heats, better against shields'},
	pulseG: {cat: 'external', name: 'Pulse laser (gimballed)', grades: 'C', sizes: [1, 1], price: 6000, draw: 0.3, weapon: true, text: 'Tracks a target in its circle; 1 dmg × 6/s, hitscan, heats'},
	gatling: {cat: 'external', name: 'Light gatling (fixed)', grades: 'C', sizes: [1, 1], price: 6000, draw: 0.2, weapon: true, text: '0.5 dmg × 14/s, 1,500 rounds, better against hulls'},
	gatlingG: {cat: 'external', name: 'Light gatling (gimballed)', grades: 'C', sizes: [1, 1], price: 9000, draw: 0.2, weapon: true, text: 'Tracks a target in its circle; 0.43 dmg × 14/s, 1,500 rounds'},
	driver: {cat: 'external', name: 'Mass driver', grades: 'C', sizes: [2, 2], price: 12000, draw: 0.5, weapon: true, text: 'Hold to charge, let go to fire: 9 dmg a full shot, 150 slugs; held past full it heats'},
	gatlingM: {cat: 'external', name: 'Gatling (fixed)', grades: 'C', sizes: [2, 2], price: 14000, draw: 0.3, weapon: true, text: '0.9 dmg × 12/s, 2,000 rounds, better against hulls'},
	gatlingMG: {cat: 'external', name: 'Gatling (gimballed)', grades: 'C', sizes: [2, 2], price: 21000, draw: 0.3, weapon: true, text: 'Tracks a target in its circle; 0.77 dmg × 12/s, 2,000 rounds'},
	missile: {cat: 'external', name: 'Missile rack', grades: 'C', sizes: [2, 2], price: 12000, draw: 0.2, weapon: true, text: '4 homing missiles, needs a lock'},
	heavy: {cat: 'external', name: 'Heavy laser (fixed)', grades: 'C', sizes: [3, 3], price: 30000, draw: 0.7, weapon: true, text: '9 dmg × 1.5/s, hitscan, heats, better against shields'},
	heavyG: {cat: 'external', name: 'Heavy laser (gimballed)', grades: 'C', sizes: [3, 3], price: 45000, draw: 0.7, weapon: true, text: 'Tracks a target in its circle; 7.7 dmg × 1.5/s, hitscan, heats'},
	gatlingL: {cat: 'external', name: 'Heavy gatling (fixed)', grades: 'C', sizes: [3, 3], price: 40000, draw: 0.5, weapon: true, text: '1.6 dmg × 10/s, 2,500 rounds, better against hulls'},
	gatlingLG: {cat: 'external', name: 'Heavy gatling (gimballed)', grades: 'C', sizes: [3, 3], price: 60000, draw: 0.5, weapon: true, text: 'Tracks a target in its circle; 1.36 dmg × 10/s, 2,500 rounds'},
	/* (0.7.9) the burst laser, a medium hardpoint's laser; and turrets: small and medium lasers and gatlings, a mining
	   laser and a tractor beam that turn to aim anywhere in their hardpoint's arc, for 30% less damage than fixed. The
	   only weapons for a hardpoint facing anywhere but ahead (a big ship's flanks, back, top and belly) */
	burst: {cat: 'external', name: 'Burst laser (fixed)', grades: 'C', sizes: [2, 2], price: 15000, draw: 0.5, weapon: true, text: '2.2 dmg × 5/s, hitscan, heats, better against shields'},
	burstG: {cat: 'external', name: 'Burst laser (gimballed)', grades: 'C', sizes: [2, 2], price: 22000, draw: 0.5, weapon: true, text: 'Tracks a target in its circle; 1.9 dmg × 5/s, hitscan, heats'},
	pulseT: {cat: 'external', name: 'Pulse laser (turreted)', grades: 'C', sizes: [1, 1], price: 9000, draw: 0.35, weapon: true, turret: true, text: 'Turns to any target in its arc; 0.84 dmg × 6/s, hitscan, heats'},
	gatlingT: {cat: 'external', name: 'Light gatling (turreted)', grades: 'C', sizes: [1, 1], price: 13000, draw: 0.25, weapon: true, turret: true, text: 'Turns to any target in its arc; 0.35 dmg × 14/s, 1,500 rounds'},
	burstT: {cat: 'external', name: 'Burst laser (turreted)', grades: 'C', sizes: [2, 2], price: 33000, draw: 0.6, weapon: true, turret: true, text: 'Turns to any target in its arc; 1.54 dmg × 5/s, hitscan, heats'},
	gatlingMT: {cat: 'external', name: 'Gatling (turreted)', grades: 'C', sizes: [2, 2], price: 31000, draw: 0.35, weapon: true, turret: true, text: 'Turns to any target in its arc; 0.63 dmg × 12/s, 2,000 rounds'},
	miningT: {cat: 'external', name: 'Mining laser (turreted)', grades: 'C', sizes: [1, 1], price: 11000, draw: 0.45, weapon: true, turret: true, text: 'Turns to any asteroid in its arc; on Auto it mines the nearest by itself'},
	tractorT: {cat: 'external', name: 'Tractor beam (turreted)', grades: 'C', sizes: [1, 1], price: 15000, draw: 0.35, turret: true, text: 'Pulls canisters and ore to an open hatch from twice as far, faster'},
	torpedo: {cat: 'external', name: 'Torpedo rack', grades: 'C', sizes: [4, 4], price: 90000, draw: 0.6, weapon: true, text: '150 dmg homing, 8 torpedoes'},
	mining: {cat: 'external', name: 'Mining laser', grades: 'C', sizes: [1, 1], price: 5000, draw: 0.4, weapon: true, text: 'Breaks ore from asteroids'},
	needle: {cat: 'external', name: 'Precursor needle (fixed)', grades: 'P', sizes: [1, 1], price: 4000, draw: 0.3, weapon: true, precursor: true, text: '3 dmg × 6/s, hitscan, runs cool: Precursor work'},
	needleG: {cat: 'external', name: 'Precursor needle (gimballed)', grades: 'P', sizes: [1, 1], price: 6000, draw: 0.3, weapon: true, precursor: true, text: 'Tracks a target in its circle; 2.55 dmg × 6/s, hitscan, runs cool: Precursor work'},
	lance: {cat: 'external', name: 'Precursor lance', grades: 'P', sizes: [3, 3], price: 30000, draw: 0.8, weapon: true, precursor: true, text: '26 dmg × 1.5/s, hitscan, cuts shields and hull alike: Precursor work'},
	tractor: {cat: 'external', name: 'Tractor beam', grades: 'C', sizes: [1, 1], price: 7000, draw: 0.3, text: 'Pulls canisters and ore to an open hatch'},
	/* utility: one per mount, no size */
	warrant: {cat: 'utility', name: 'Warrant scanner', kind: 'scanner', grades: 'C', price: 15000, draw: 0.2, text: 'Scan a ship for bounties in every jurisdiction'},
	manifest: {cat: 'utility', name: 'Manifest scanner', kind: 'scanner', grades: 'C', price: 9000, draw: 0.2, text: 'Scan a ship\'s cargo'},
	prospector: {cat: 'utility', name: 'Resource scanner', kind: 'scanner', grades: 'C', price: 8000, draw: 0.2, text: 'Scan an asteroid\'s minerals'},
	array: {cat: 'utility', name: 'Prospecting array', kind: 'sensor', grades: 'C', price: 24000, draw: 0.3, text: 'Built for mining: shows the mineral hotspots in planetary rings (a resource scanner reads the asteroids themselves)'},
	nav: {cat: 'utility', name: 'Nav beacon receiver', kind: 'sensor', grades: 'C', price: 3000, draw: 0.1, text: 'Arrive at a populated system\'s nav beacon, and take its system data'},
	carto: {cat: 'utility', name: 'Cartographic sensor', kind: 'sensor', grades: 'CBA', price: 6000, draw: 0.2, text: 'Chart wild systems and survey planets; in a wild system it finds the bodies within its reach (C 40 AU, B 80 AU, A the whole system)'},
	decoder: {cat: 'utility', name: 'Linguistic decoder', kind: 'sensor', grades: 'CBA', price: 7000, draw: 0.1, text: 'Translates the languages loaded into it'},
	/* (0.5.9) cloak.js: never sold anywhere, nor made from a blueprint; the pilot's own for good (worth nothing in a
	   trade-in or a premium: insurance gives it back with the ship as part of the fit) */
	cloak: {cat: 'utility', name: 'Precursor cloaking device', kind: 'cloak', grades: 'P', price: 0, draw: 0.8, precursor: true, unique: true, text: 'Hides the ship from other ships\' radar and scanners while it runs; it builds heat, and firing or a hit shows the ship for 3 s'}};
const DECODER = {C: 2, B: 4, A: 8};   /* languages a decoder holds */
const LANG_PRICE = 2500;              /* SU for each language loaded */

const sizeOf = ship => SIZE[ship.size] || 1;
const coreSize = sizeOf;
/* slot layout of a hull */
function layout(ship) {
	const c = coreSize(ship), ints = INTERNAL[ship.size].slice();
	/* hold-built hulls: every bay a size bigger (up to 8), and the second as big as the first */
	if (HOLDY.test(ship.role)) { for (let i = 0; i < ints.length; i++) ints[i] = Math.min(8, ints[i] + 1); if (ints.length > 1) ints[1] = ints[0] }
	const ext = []; (ship.hard || [0, 0, 0, 0]).forEach((n, i) => { for (let k = 0; k < n; k++) ext.push(i + 1) });
	const core = ['power', 'thrusters', 'maneuver', 'life', 'fuel', 'canopy']; if (ship.jump > 0) core.splice(3, 0, 'hyperdrive');
	return {core, coreSize: c, internal: ints, external: ext, faces: facesOf(ship, ext), utility: UTILITY[ship.size]};
}
/* (0.7.9) where each hardpoint faces: ahead, unless the hull's plan (POINTS, by hardpoint size: small, medium, large,
   huge) says otherwise. The L and XL hulls carry many small and medium hardpoints round their flanks, top, belly and
   back for turrets (defence, support, mining); warships keep large and huge ones on the spine, facing ahead */
const POINTS = {
	bulwark: [['fwd', 'fwd', 'port', 'port', 'stbd', 'stbd', 'dorsal', 'aft'], ['fwd', 'fwd', 'port', 'stbd']],
	warden: [['fwd', 'fwd', 'port', 'port', 'stbd', 'stbd', 'dorsal', 'ventral'], ['fwd', 'fwd', 'port', 'stbd']],
	reaver: [['fwd', 'fwd', 'port', 'port', 'stbd', 'stbd'], ['fwd', 'dorsal', 'aft']],
	citadel: [['fwd', 'fwd', 'port', 'port', 'port', 'stbd', 'stbd', 'stbd', 'dorsal', 'aft'], ['fwd', 'fwd', 'port', 'port', 'stbd', 'stbd']],
	sovereign: [['fwd', 'fwd', 'port', 'port', 'port', 'stbd', 'stbd', 'stbd', 'dorsal', 'dorsal', 'ventral', 'aft'], ['fwd', 'fwd', 'port', 'port', 'stbd', 'stbd', 'dorsal', 'aft']],
	caravel: [['fwd', 'port', 'stbd', 'dorsal', 'ventral', 'aft'], ['port', 'stbd']],
	atlas: [['fwd', 'fwd', 'port', 'stbd', 'ventral', 'ventral'], ['fwd', 'port', 'stbd', 'dorsal']],
	pilgrim: [['fwd', 'port', 'stbd', 'dorsal', 'aft'], ['fwd', 'dorsal']],
	wellspring: [['fwd', 'port', 'stbd', 'dorsal', 'aft'], ['dorsal']],
	leviathan: [['fwd', 'port', 'port', 'stbd', 'stbd', 'dorsal', 'ventral', 'aft'], ['port', 'port', 'stbd', 'stbd', 'dorsal']],
	ark: [['fwd', 'port', 'stbd', 'dorsal', 'ventral', 'aft'], ['port', 'stbd', 'dorsal', 'aft']]};
function facesOf(ship, ext) { const P = POINTS[ship.id] || [], k = [0, 0, 0, 0]; return ext.map(sz => { const f = (P[sz - 1] || [])[k[sz - 1]++]; return f || 'fwd' }) }
/* what may go on a hardpoint facing elsewhere than ahead: a turret, or a missile rack (its missiles turn by themselves) */
const offAxisOk = id => !!(CAT[id] && (CAT[id].turret || id == 'missile'));
/* ---- what each module does ---- */
const rack = size => Math.round(2.5 * Math.pow(4, size - 1));
const shieldOf = (ship, m) => ship.shield * Math.pow(1.6, m.size - shieldSize(ship)) * kOf(m);
function shieldSize(ship) { const L = layout(ship).internal; return Math.max(1, Math.min(L[0], coreSize(ship) + 1)) }
const armourOf = (ship, m) => ship.hull * 0.08 * m.size * kOf(m);
const relayOf = m => m.id == 'alien' ? 1.5 * m.size : 0.35 * m.size * kOf(m);
const powerOf = (ship, m) => (3 + 3.5 * m.size) * kOf(m) * (ship.size == 'Capital' ? 3 : ship.size == 'XL' ? 1.6 : 1);
function drawOf(m) { const d = CAT[m.id].draw; return CAT[m.id].cat == 'utility' ? d : d * (m.size || 1) * (m.grade == 'A' ? 1.2 : m.grade == 'P' ? 1.1 : 1) * (1 + UP.draw * upOf(m)) }
/* the price of a module, in SU */
/* (L4.6) making a salvaged module whole, before it is fitted: four fifths of what it is short of */
const mend = m => m && m.sv > 0 && m.sv < 1 ? Math.round((price(Object.assign({}, m, {sv: undefined})) - price(m)) * 0.8) : 0;
function price(m) {
	const c = CAT[m.id]; if (!c) return 0;
	if (m.sv > 0 && m.sv < 1) return Math.round(price(Object.assign({}, m, {sv: undefined})) * m.sv);   /* (L4.6) salvaged from a wreck: worth the health it has left */
	if (upOf(m)) { const base = Object.assign({}, m, {up: undefined}); let t = price(base); for (let n = 1; n <= upOf(m); n++) t += upFee(base, n); return t }   /* (what its steps cost counts) */
	if (c.ruins) return c.value * m.size;
	const sz = c.cat == 'utility' ? 1 : Math.pow(2.4, (m.size || 1) - 1);
	return Math.round((c.price * sz * GRADE[m.grade || 'C'].price + (m.id == 'decoder' ? LANG_PRICE * ((m.langs || []).length) : 0)) * (m.cb ? CB.price : 1));
}

/* step n of a module: the artificer's fee (SU), and the goods. Electronics in all; beryllium in internal modules and power
   plants, lithium in energy modules, titanium in the rest; plutonium in Precursor work */
const upFee = (m, n) => Math.round(Math.max(UP.fee * price(Object.assign({}, m, {up: undefined, sv: undefined})), UP.floor * (m.size || 1)) * n);
const LASER = /^(pulse|burst|heavy)/;
function upGoods(m, n) {
	const z = m.size || 1, c = CAT[m.id], g = {Electronics: Math.ceil(z * n / 4)};
	if (m.id == 'power' || c.cat == 'internal') g.Beryllium = Math.ceil(z * n / 3);
	g[ENERGY.includes(m.id) || LASER.test(m.id) ? 'Lithium' : 'Titanium'] = Math.ceil(z * n / 2);
	if (m.grade == 'P') g.Plutonium = 1;
	return g;
}

/* ---- the stock loadout: today's hold, shields and guns ---- */
const STOCK = new Map();
/* a commanded big hull as it is built: its old fit refitted, and where that had a tractor, a collector drone bay (grade C) in
   the first empty internal slot that takes one, or in place of its smallest cargo rack (its drones do the tractor's work). The hardpoint the tractor had is left bare */
function bigStock(ship) { const r = bigRefit(ship, stock0(ship)), f = r.fit; if (r.what.some(w => /^tractor/.test(w.id)) && !(f.internal || []).some(m => m && m.id == 'collector')) { const L = layout(ship); let i = f.internal.findIndex((m, j) => !m && L.internal[j] >= 2); if (i < 0) { for (let j = f.internal.length - 1; j >= 0; j--) if (f.internal[j] && f.internal[j].id == 'cargo' && L.internal[j] >= 2 && (i < 0 || f.internal[j].size < f.internal[i].size)) i = j }   /* (no room: its smallest cargo rack makes way) */
	if (i >= 0) f.internal[i] = {id: 'collector', size: 2, grade: 'C'} } return f }
/* (a big hull's own fit has no gimballed gun, tractor or Autopilot Computer once big ships are commanded: bigRefit, below) */
function stock(ship) { const k = ship.id + (BIGSW.on ? '' : ':hand'); if (!STOCK.has(k)) STOCK.set(k, JSON.stringify(BIGSW.on && BIGHULL.includes(ship.size) ? bigStock(ship) : stock0(ship))); return JSON.parse(STOCK.get(k)) }
function stock0(ship) {
	const L = layout(ship), fit = {core: {}, internal: L.internal.map(() => null), external: L.external.map(() => null), utility: Array(L.utility).fill(null)};
	for (const k of L.core) fit.core[k] = {id: k, size: L.coreSize, grade: 'C'};
	/* the shield generator in the first slot that fits it, then racks for the hold, largest first */
	const free = L.internal.map((s, i) => i);
	if (ship.shield > 0) { const want = shieldSize(ship), i = free.slice().sort((a, b) => L.internal[a] - L.internal[b]).find(j => L.internal[j] >= want); if (i != null) { fit.internal[i] = {id: 'shield', size: want, grade: 'C'}; free.splice(free.indexOf(i), 1) } }
	if (/explor/.test(ship.role) && free.length > 1) { const i = free.slice().sort((a, b) => L.internal[a] - L.internal[b])[0]; fit.internal[i] = {id: 'scoop', size: Math.min(6, L.internal[i]), grade: 'C'}; free.splice(free.indexOf(i), 1) }   /* (0.9.1: explorers come with a hydrogen scoop) */
	if (/min/.test(ship.role) && free.length > 1) { const i = free.slice().sort((a, b) => L.internal[a] - L.internal[b])[0]; fit.internal[i] = {id: 'refinery', size: Math.min(6, L.internal[i]), grade: 'C'}; free.splice(free.indexOf(i), 1) }
	/* racks: the set of rack sizes in the free slots that comes nearest the hull's hold (a search: a handful of
	   slots), fewest racks on a tie */
	if (ship.cargo > 0) {
		let best = null;
		const go = (k, sum, pick) => {
			if (k == free.length) { const err = Math.abs(sum - ship.cargo) / ship.cargo + 0.02 * pick.filter(Boolean).length; if (!best || err < best.err) best = {err, pick: pick.slice()}; return }
			for (let z = 0; z <= L.internal[free[k]]; z++) { if (z && sum + rack(z) > ship.cargo * 2) break; pick.push(z); go(k + 1, sum + (z ? rack(z) : 0), pick); pick.pop() }
		};
		go(0, 0, []);
		best.pick.forEach((z, k) => { if (z) fit.internal[free[k]] = {id: 'cargo', size: z, grade: 'C'} });
	}
	/* guns: small pulse lasers and light gatlings, turn about (0.3.4: a first ship with two small hardpoints has one
	   of each: the laser on the left mouse button, the gatling on the right), medium mass drivers (the last medium a
	   missile rack, with two or more), large heavy lasers, huge torpedo racks */
	const meds = L.external.filter(s => s == 2).length; let m = 0, sm = 0;
	fit.external = L.external.map(s => s == 1 ? {id: sm++ % 2 ? 'gatling' : 'pulse', size: 1, grade: 'C'} : s == 2 ? {id: ++m == meds && meds >= 2 ? 'missile' : 'driver', size: 2, grade: 'C'} : s == 3 ? {id: 'heavy', size: 3, grade: 'C'} : {id: 'torpedo', size: 4, grade: 'C'});
	/* miners: a mining laser on the first small hardpoint, a tractor on the second, and a refinery */
	if (/min/.test(ship.role)) {
		const sm = L.external.map((z, i) => z == 1 ? i : -1).filter(i => i >= 0);
		if (sm[0] != null) fit.external[sm[0]] = {id: 'mining', size: 1, grade: 'C'};
		if (sm[1] != null) fit.external[sm[1]] = {id: 'tractor', size: 1, grade: 'C'};
	}
	/* (0.7.9) hardpoints facing elsewhere than ahead carry turrets: small ones turreted pulse lasers and light gatlings by
	   turns, medium ones turreted burst lasers and gatlings; a big miner's mining lasers and tractor turreted too, and
	   its belly's small hardpoints more turreted mining lasers */
	{ let a = 0, b = 0; const T = {pulse: 'pulseT', gatling: 'gatlingT', mining: 'miningT', tractor: 'tractorT'};
		fit.external = fit.external.map((m, i) => {
			const face = L.faces[i], big = ship.size == 'L' || ship.size == 'XL';
			if (big && /min/.test(ship.role) && m && T[m.id] && (m.id == 'mining' || m.id == 'tractor')) return Object.assign({}, m, {id: T[m.id]});
			if (face == 'fwd' || (m && m.id == 'missile')) return m;
			if (big && /min/.test(ship.role) && face == 'ventral' && L.external[i] == 1) return {id: 'miningT', size: 1, grade: 'C'};
			return L.external[i] == 1 ? {id: a++ % 2 ? 'gatlingT' : 'pulseT', size: 1, grade: 'C'} : {id: b++ % 2 ? 'gatlingMT' : 'burstT', size: 2, grade: 'C'};
		}) }
	/* utility: the nav receiver and the cartographic sensor; a warrant scanner on fighting ships */
	const u = ['nav', 'carto']; if (/min/.test(ship.role)) u.push('prospector'); if (/fighter|interceptor|gunship|corvette|frigate|cruiser|destroyer|battle|raider|strike|patrol|dreadnought/.test(ship.role)) u.push('warrant');
	u.slice(0, L.utility).forEach((id, i) => fit.utility[i] = {id, grade: 'C'});
	/* a plant that covers it */
	for (const g of ['C', 'B', 'A']) { fit.core.power.grade = g; if (power(ship, fit).ok) break }
	return fit;
}
/* ---- power ---- */
function modules(fit) { return [...Object.values(fit.core), ...fit.internal, ...fit.external, ...fit.utility].filter(Boolean) }
function power(ship, fit) {
	const out = fit.core.power ? powerOf(ship, fit.core.power) : 0, draw = modules(fit).reduce((t, m) => t + drawOf(m), 0);
	return {out, draw, ok: draw <= out + 1e-9};
}
/* ---- a ship as its modules make it: the hull's figures, with these in place ---- */
function derive(ship, fit) {
	fit = fit || stock(ship);
	const g = k => fit.core[k] ? kOf(fit.core[k]) : 0, ints = fit.internal.filter(Boolean), ut = fit.utility.filter(Boolean);
	const out = Object.assign({}, ship);
	out.cargo = ints.filter(m => m.id == 'cargo').reduce((t, m) => t + rack(m.size), 0);
	out.shield = ints.filter(m => m.id == 'shield').reduce((t, m) => Math.max(t, shieldOf(ship, m)), 0);
	out.hull = ship.hull + ints.filter(m => m.id == 'armour').reduce((t, m) => t + armourOf(ship, m), 0);
	out.jump = fit.core.hyperdrive ? ship.jump * (1 + (g('hyperdrive') - 1) * 1.5) + ints.filter(m => m.id == 'relay' || m.id == 'alien').reduce((t, m) => t + relayOf(m), 0) : 0;
	out.speed = ship.speed * (1 + (g('thrusters') - 1) * 0.4);
	out.agility = (ship.agility || 1) * (1 + (g('maneuver') - 1) * 0.4);
	out.tank = fit.core.fuel ? 1 + (g('fuel') - 1) * 3 : 1;                     /* C 1, B 1.45, A 1.9 tanks of stock fuel */
	/* (0.9.1, fuel.js) fuel in cells: the core tank's and the Fuel tanks'; the hydrogen scoops' fill (cells/s at three of a star's radii) */
	out.cellsCore = Fu.coreCells(ship, fit.core.fuel ? g('fuel') : 1);
	out.cells = out.cellsCore + ints.filter(m => m.id == 'tank').reduce((t, m) => t + Fu.tankCells(m.size), 0);
	out.scoop = ints.filter(m => m.id == 'scoop').reduce((t, m) => t + Fu.scoopRate(m.size, kOf(m)), 0);
	out.canopyK = 1 + (g('canopy') - 1) * 4; out.lifeK = 1 + (g('life') - 1) * 4;
	out.guns = fit.external.filter(m => m && CAT[m.id].weapon).map(m => m.id);
	/* (0.4.5) which hardpoint each gun is in, so it fires from that hardpoint's mount (combat.js mounts) */
	out.gunK = fit.external.filter(m => m && CAT[m.id].weapon).map(gunOf);   /* (0.5.7: a contraband gun's damage, and an upgraded one's, by out.guns) */
	out.gunSlots = fit.external.map((m, i) => m && CAT[m.id].weapon && m.id != 'missile' ? i : -1).filter(i => i >= 0); out.hardSlots = fit.external.length;
	{ const F = layout(ship).faces; out.hardFaces = F; out.gunFaces = fit.external.map((m, i) => m && CAT[m.id].weapon ? F[i] : null).filter((f, i) => fit.external[i] && CAT[fit.external[i].id].weapon) }   /* (0.7.9: which way each hardpoint, and each gun, faces) */
	out.mining = fit.external.filter(m => m && (m.id == 'mining' || m.id == 'miningT')).length; out.tractor = fit.external.filter(m => m && (m.id == 'tractor' || m.id == 'tractorT')).length;
	out.tractorT = fit.external.filter(m => m && m.id == 'tractorT').length;   /* (0.7.9: turreted ones reach twice as far) */
	out.oss = BIGHULL.includes(ship.size) && ints.some(m => m.id == 'oss');
	{ const cg = ints.filter(m => m.id == 'collector').map(m => m.grade).sort()[0]; out.collector = cg && BIGHULL.includes(ship.size) ? cg : null }   /* (the best bay's grade: A sorts first) */
	out.refinery = ints.filter(m => m.id == 'refinery').reduce((t, m) => t + m.size + 1, 0);
	out.phaser = ints.some(m => m.id == 'phaser');
	out.autopilot = ints.some(m => m.id == 'autopilot');
	out.breaker = (b => b ? {size: b.size, grade: b.grade} : null)(ints.filter(m => m.id == 'breaker').sort((a, b) => b.size - a.size || 'ABC'.indexOf(a.grade) - 'ABC'.indexOf(b.grade))[0]);   /* (0.9.89: the biggest, then the best) */
	out.utility = Object.fromEntries(ut.map(m => [m.id, true]));
	out.carto = ut.filter(m => m.id == 'carto').map(m => m.grade).sort((a, b) => 'ABC'.indexOf(a) - 'ABC'.indexOf(b))[0] || null;   /* (0.9.13: the best cartographic sensor's grade, its reach: explore.js) */
	out.langs = [...new Set(ut.filter(m => m.id == 'decoder').flatMap(m => m.langs || []))];
	out.power = power(ship, fit);
	out.fit = fit;
	return out;
}

/* ---- the outfitting market ---- */
/* what a port sells: sizes and grades by its class (and a colony's tier); alien boosters never */
/* what a port's outfitters stock (0.3.8: hangar.js services, by the port's kind; none at a camp, a surface outpost
   or a forward base) */
function stocks(port) {
	const Hg = typeof require != 'undefined' ? require('./hangar.js') : root.RiftHangar, o = Hg && Hg.services(port).outfit;
	return o ? {maxSize: o.maxSize, grades: o.grades, some: o.some || 0, precursor: !!o.precursor} : {maxSize: 0, grades: '', some: 0};
}
/* the modules on offer for a slot: [{id, size, grade, price}] */
/* a starter ship's fit: the stock one with an Autopilot Computer (docking and cruise assist: 0.4.4) in the first
   free internal slot, or in place of the smallest cargo rack; and (0.4.3: a new pilot's first ship) its guns in
   their gimballed versions where there are any */
function withAutopilot(ship, f) {
	const L = layout(ship), ints = f.internal = (f.internal || []).slice();
	if (ints.some(m => m && m.id == 'autopilot')) return f;
	let i = L.internal.findIndex((sz, k) => !ints[k] && sz >= 1);
	if (i < 0) i = ints.map((m, k) => ({m, k})).filter(x => x.m && x.m.id == 'cargo').sort((a, b) => a.m.size - b.m.size).map(x => x.k)[0] ?? -1;
	if (i >= 0) ints[i] = {id: 'autopilot', size: 1, grade: 'C'};
	return f;
}
function starter(ship, opts) {
	const f = withAutopilot(ship, stock(ship)), G = {pulse: 'pulseG', heavy: 'heavyG', needle: 'needleG', gatling: 'gatlingG', gatlingM: 'gatlingMG', gatlingL: 'gatlingLG'};
	if (!opts || opts.gimbal !== false) f.external = (f.external || []).map(m => m && G[m.id] && CAT[G[m.id]] ? Object.assign({}, m, {id: G[m.id]}) : m);
	return valid(ship, f) ? f : stock(ship);
}
const BIGSW = {on: true}, BIGHULL = ['L', 'XL', 'Capital'], bigOnly = (ship, id) => (!CAT[id].big || (BIGSW.on && BIGHULL.includes(ship.size))) && !(BIGSW.on && BIGHULL.includes(ship.size) && (BIGNOT.includes(id) || plainOf(id)));
/* what a commanded big ship has no use for (the big ships' plan, Parts 6 and 7; the owner, 2026-12-30: "L, XL, and Cap ships
   don't require an autopilot since their order-based flight mechanics fill the gap", the tractor "Refunded", the gimbal's
   extra price "refunded once"): outfitting does not offer these to a big hull once big ships are commanded, and bigRefit
   takes them out of a fit and says what is paid back. */
const BIGNOT = ['autopilot', 'tractor', 'tractorT'];
const plainOf = id => /G$/.test(id) && CAT[id] && /gimballed/.test(CAT[id].name) && CAT[id.slice(0, -1)] ? id.slice(0, -1) : null;
/* a big hull's fit made ready for commanding: {fit (a new one), refund (SU), what: [{id, name, was, refund}]}. Gimballed guns
   become their plain kind (every gun of a big ship trains by itself there; a turreted kind stays what it is, and goes on a
   side face as before) and the price between is paid back; a tractor and an
   Autopilot Computer come out at their full price. A small hull's fit, and one with none of them, is given back as it is
   with nothing paid: doing it twice pays once. */
function bigRefit(ship, fit) {
	const f = JSON.parse(JSON.stringify(fit)), what = []; if (!BIGHULL.includes(ship.size)) return {fit: f, refund: 0, what};
	for (const cat of ['internal', 'external', 'utility']) (f[cat] || []).forEach((m, i) => {
		if (!m) return;
		if (BIGNOT.includes(m.id)) { what.push({id: m.id, name: CAT[m.id].name, was: 'removed', refund: price(m)}); f[cat][i] = null; return }
		const p = plainOf(m.id); if (p) { const n = Object.assign({}, m, {id: p}), back = Math.max(0, price(m) - price(n)); what.push({id: m.id, name: CAT[m.id].name, was: 'plain', refund: back}); f[cat][i] = n }
	});
	return {fit: f, refund: what.reduce((a, w) => a + w.refund, 0), what};
}
function offers(ship, slot, port, starId) {
	const L = layout(ship), st = stocks(port), out = [], Hg = typeof require != 'undefined' ? require('./hangar.js') : root.RiftHangar;
	/* (an outpost station carries about half the range: hangar.js carries) */
	const add = (id, size) => { for (const gr of CAT[id].grades) if (st.grades.includes(gr) && !CAT[id].ruins && !CAT[id].precursor && (size || 1) <= st.maxSize + (id == 'cargo' ? 1 : 0) && (!st.some || Hg.carries(port, starId || '', {id, size}))) out.push({id, size, grade: gr, price: price({id, size, grade: gr})});
		/* (the Ultra worlds plan, Part 9, item 5) a Wasteland system's port: the Precursors' work and the ruins' alien modules too */
		if (st.precursor) for (const m of rare(id, size)) out.push(Object.assign(m, {price: dear(m)})) };
	if (slot.cat == 'core') add(slot.key, L.coreSize);
	else if (slot.cat == 'internal') { const cap = L.internal[slot.i]; for (const id of Object.keys(CAT).filter(k => CAT[k].cat == 'internal' && bigOnly(ship, k))) { const [a, b] = CAT[id].sizes; for (let s = a; s <= Math.min(b, cap); s++) add(id, s) } }
	else if (slot.cat == 'external') { const cap = L.external[slot.i], side = L.faces[slot.i] != 'fwd'; for (const id of Object.keys(CAT).filter(k => CAT[k].cat == 'external' && bigOnly(ship, k))) if (CAT[id].sizes[0] <= cap && (!side || offAxisOk(id))) add(id, CAT[id].sizes[0]) }
	else for (const id of Object.keys(CAT).filter(k => CAT[k].cat == 'utility' && bigOnly(ship, k))) add(id, 0);
	return out;
}
const FACEWORD = {fwd: 'ahead', aft: 'back', port: 'to port', stbd: 'to starboard', dorsal: 'up', ventral: 'down'};
/* the module in a slot ({cat, key | i}) */
const at = (fit, slot) => slot.cat == 'core' ? fit.core[slot.key] : fit[slot.cat][slot.i];
function put(fit, slot, m) { if (slot.cat == 'core') fit.core[slot.key] = m; else fit[slot.cat][slot.i] = m }
/* fit a module (from the market or from storage) into a slot: the old one goes to storage. Checks size and power */
function install(ship, fit, slot, m) {
	const L = layout(ship), c = CAT[m.id];
	if (!c || c.cat != slot.cat) return {ok: false, why: 'That module doesn\'t go in this slot.'};
	if (slot.cat == 'core' && (m.id != slot.key || m.size != L.coreSize)) return {ok: false, why: 'A ' + c.name.toLowerCase() + ' of size ' + L.coreSize + ' goes here.'};
	if (c.big && !BIGHULL.includes(ship.size)) return {ok: false, why: 'Only a Large, X-Large or Capital hull carries this.'};
	if (slot.cat == 'internal' && m.size > L.internal[slot.i]) return {ok: false, why: 'Too big for a size ' + L.internal[slot.i] + ' slot.'};
	if (slot.cat == 'external' && c.sizes[0] > L.external[slot.i]) return {ok: false, why: 'Needs a bigger hardpoint.'};
	if (slot.cat == 'external' && L.faces[slot.i] != 'fwd' && !offAxisOk(m.id)) return {ok: false, why: 'This hardpoint faces ' + FACEWORD[L.faces[slot.i]] + ': only a turret (or a missile rack) goes here.'};
	const next = JSON.parse(JSON.stringify(fit)), old = at(next, slot); put(next, slot, m);
	if (slot.cat == 'core' && slot.key == 'power' ? !power(ship, next).ok : !power(ship, next).ok) return {ok: false, why: 'Not enough power: ' + power(ship, next).draw.toFixed(1) + ' of ' + power(ship, next).out.toFixed(1) + ' MW. Fit a bigger power plant grade first.'};
	return {ok: true, fit: next, old};
}
function remove(ship, fit, slot) {
	if (slot.cat == 'core') return {ok: false, why: 'Core modules can be swapped, not removed.'};
	const next = JSON.parse(JSON.stringify(fit)), old = at(next, slot); if (!old) return {ok: false, why: 'Nothing there.'};
	put(next, slot, null);
	return {ok: true, fit: next, old};
}
/* the hold left if a fit changed: cargo has to fit */
const holdOf = (ship, fit) => fit.internal.filter(m => m && m.id == 'cargo').reduce((t, m) => t + rack(m.size), 0);
/* worth of a fit beyond stock (added to a ship's trade-in) */
/* (0.5.7) contraband (bound to its pilot) counts by mode: 'trade' (a trade-in, the default) and 'hc' (insured while
   Hardcore is on) not at all, a core one as the ordinary C module that would stand in its slot; 'insure' (Hardcore
   off) at twice its ordinary counterpart's worth */
function worth(m, mode) {
	if (!m.cb) return price(m);
	const base = Object.assign({}, m); delete base.cb; delete base.by;
	if (mode == 'insure') return 2 * price(base);
	return CAT[m.id].cat == 'core' ? price(Object.assign(base, {grade: 'C'})) : 0;
}
const extra = (ship, fit, mode) => Math.max(0, modules(fit).reduce((t, m) => t + worth(m, mode || 'trade'), 0) - modules(stock(ship)).reduce((t, m) => t + price(m), 0));

/* ---- alien blueprints (found in ruins) and the artificer's recipes (artificer.js; the crafting plan, Part C) ---- */
/* what building one takes: goods from the hold, and the artificer's fee in SU */
const AETHER = ['hyperdrive', 'lance'], ENERGY = ['power', 'hyperdrive', 'shield', 'relay', 'needle', 'needleG', 'lance'];
const RECIPES = {
	alien: size => ({goods: {Artefacts: 3 * size, Beryllium: 2 * size, Electronics: size}, fee: 60000 * size}),
	phaser: () => ({goods: {Artefacts: 12, Uranium: 6, Diamond: 2, Electronics: 4}, fee: 250000}),
	/* Precursor work: the Rift's goods with this side's (so it takes both galaxies to build), and plutonium in all of it;
	   beryllium in power plants (twice over) and internal modules, lithium in energy modules (the owner, 2026-12-26) */
	precursor: (size, mod) => ({goods: {'Precursor Relics': 1 + Math.ceil(size / 2), Nullite: 3 * size, Voidglass: size, ...(AETHER.includes(mod) ? {Aetherium: 2 * size} : {}), Plutonium: Math.ceil(size / 2),
		...(mod == 'power' ? {Beryllium: 2 * size} : CAT[mod] && CAT[mod].cat == 'internal' ? {Beryllium: size} : {}), ...(ENERGY.includes(mod) ? {Lithium: 2 * size} : {}), Titanium: 2 * size, Electronics: 2 * size}, fee: 120000 * size}),
	hull: (size, hull) => { const h = PRECURSOR_HULLS().find(x => x.id == hull), z = h ? SIZE[h.size] : 3; return {goods: {'Precursor Relics': 4 * z, Nullite: 20 * z, Voidglass: 8 * z, Aetherium: 6 * z, Plutonium: 2 * z, Beryllium: 4 * z, Lithium: 4 * z, Titanium: 24 * z, Electronics: 12 * z, Diamond: 3 * z}, fee: Math.round((h ? h.value : 1e6) * 0.5)} }};
const BLUEPRINT = {alien: 'Alien relay booster', phaser: 'Alien dimensional phaser', precursor: 'Precursor', hull: 'Precursor hull'};
const PRECURSOR_HULLS = () => S.precursors ? S.precursors() : [];
/* what a Precursor blueprint makes: a module (core ones are built at your hull's size, at the artificer's) */
const PRECURSOR_MODS = ['power', 'thrusters', 'maneuver', 'hyperdrive', 'shield', 'armour', 'relay', 'needle', 'lance', 'needleG'];
const bpName = bp => bp.id == 'hull' ? (PRECURSOR_HULLS().find(h => h.id == bp.hull) || {name: '?'}).name + ' (Precursor hull)' : bp.id == 'precursor' ? 'Precursor ' + CAT[bp.mod].name.toLowerCase().replace(/^precursor /, '') + (CAT[bp.mod].cat == 'internal' ? ' ' + bp.size + 'P' : '') : BLUEPRINT[bp.id] + (bp.id == 'alien' ? ' ' + bp.size + 'A' : '');
/* (size: a core module's, its hull's: its blueprint has none of its own. Until 2026-12-29 every core module was reckoned as
   size 4; without a size it still is) */
const recipe = (bp, size) => bp.id == 'hull' ? RECIPES.hull(0, bp.hull) : bp.id == 'precursor' ? RECIPES.precursor((CAT[bp.mod].cat == 'core' ? size : bp.size) || 4, bp.mod) : RECIPES[bp.id](bp.size);
/* a Precursor ruin's survey: a blueprint more often than not. A hull now and then (10%), a weapon (15%), or a
   module (45%) */
function precursorFrom(rnd, odds) {   /* (L4.5: a Precursor vault's own cut points, {hull, weapon, module}, cumulative) */
	const r = rnd(), o = odds || {hull: 0.1, weapon: 0.25, module: 0.7};
	if (r < o.hull) { const H = PRECURSOR_HULLS(); return H.length ? {id: 'hull', hull: H[Math.floor(rnd() * H.length)].id, size: 0} : null }
	if (r < o.weapon) { const w = rnd(); return w < 0.3 ? {id: 'precursor', mod: 'needle', size: 1} : w < 0.6 ? {id: 'precursor', mod: 'needleG', size: 1} : {id: 'precursor', mod: 'lance', size: 3} }
	if (r < o.module) { const mod = PRECURSOR_MODS.slice(0, 7)[Math.floor(rnd() * 7)], c = CAT[mod]; return {id: 'precursor', mod, size: c.cat == 'core' ? 0 : c.sizes[0] + Math.floor(rnd() * (Math.min(c.sizes[1], 6) - c.sizes[0] + 1))} }
	return null;
}
/* ---- (the Ultra worlds plan, Part 9, item 5) the Precursors' work for sale ----
   "Precursor gear is sold at Wasteland ports only, for SU, very dear" (the owner, 2026-12-28). *start* values: DEAR.make
   times what its blueprint's making costs (the artificer's fee and the goods at their base value), and never less than
   DEAR.list times what it is worth in a trade-in's or an insurer's books, so nothing bought there is sold on at a gain and a
   blueprint found stays worth finding. The cloaking device is not for sale: it is a pilot's own */
const DEAR = {make: 5, list: 3, most: 6};
/* what of a module's kind such a port has beyond the living's work: its Precursor version, in the sizes the blueprints come
   in, or the module itself where only a ruin's blueprint makes it */
function rare(id, size) {
	const c = CAT[id]; if (!c || c.unique) return [];
	if (c.ruins) return [{id, size, grade: 'A'}];
	return PRECURSOR_MODS.includes(id) && (c.cat == 'core' || c.cat == 'external' || size <= DEAR.most) ? [{id, size, grade: 'P'}] : [];
}
/* what making one costs, in SU: the recipe's fee and goods. m: a module ({id, size, grade}); or bp: a hull's blueprint */
function making(m) {
	const c = CAT[m.id], bp = m.id == 'hull' ? m : c && c.ruins ? {id: m.id, size: m.size} : {id: 'precursor', mod: m.id, size: c.cat == 'core' ? 0 : m.size}, rc = recipe(bp, m.size);
	return rc.fee + Object.entries(rc.goods).reduce((t, [g, n]) => t + n * (E.GOODS[g] || 0), 0);
}
const dear = m => Math.round(Math.max(DEAR.make * making(m), DEAR.list * price(m)));
/* a Precursor hull's price there, as a yard quotes a ship: from, to (SU) */
function dearHull(h) { const p = Math.max(DEAR.make * making({id: 'hull', hull: h.id}), DEAR.list * h.value); return [Math.round(p), Math.round(p * 1.15)] }
/* a ruin's survey turns up a blueprint now and then: a relay booster (30%) or a phaser (15%) */
function blueprintFrom(rnd) { const r = rnd(); return r < 0.15 ? {id: 'phaser', size: 3} : r < 0.45 ? {id: 'alien', size: 2 + Math.floor(rnd() * 3)} : null }
/* a blueprint found: it's a material, used up when the module is built (recycling the module gives it back) */
function learn(P, bp) { const b = {id: bp.id, size: bp.size || 0}; if (bp.mod) b.mod = bp.mod; if (bp.hull) b.hull = bp.hull; (P.blueprints = P.blueprints || []).push(b); return true }
/* will the cargo left after a hull's making fit the new hull's hold? {ok, why}; ok for anything but a hull. held: t in the hold */
function hullFits(bp, held) {
	if (bp.id != 'hull') return {ok: true};
	const h = PRECURSOR_HULLS().find(x => x.id == bp.hull); if (!h) return {ok: false, why: 'Unknown hull.'};
	return held != null && held - Object.values(recipe(bp).goods).reduce((t, x) => t + x, 0) > derive(h).cargo ? {ok: false, why: 'Your cargo won\'t fit the ' + h.name + '\'s hold.'} : {ok: true};
}
/* the artificer builds one (artificer.js make asks first whether one works here): the blueprint and the goods come
   from the hold, the fee in the local coin; the
   module goes to storage. pay(feeSU) pays it (trade.js), and returns {ok, code, amount} */
function build(P, bp, pay, ctx) {
	ctx = ctx || {};
	/* a core module is made to fit the hull you're flying; a hull must take your cargo */
	if (bp.id == 'precursor' && CAT[bp.mod].cat == 'core' && !ctx.coreSize) return {ok: false, why: 'Bring the ship it\'s for: core modules are made to its size.'};
	const hf = hullFits(bp, ctx.held); if (!hf.ok) return hf;
	const rc = recipe(bp, ctx.coreSize), short = Object.entries(rc.goods).filter(([g, t]) => (P.cargo[g] || 0) < t);
	if (short.length) return {ok: false, why: 'Needs ' + short.map(([g, t]) => t + ' t ' + g).join(', ') + ' in the hold.'};
	const p = pay(rc.fee); if (!p.ok) return {ok: false, why: 'The artificer\'s fee is ' + p.code + ' ' + Math.round(p.need == null ? rc.fee : p.need).toLocaleString('en') + ', and you have ' + Math.floor(p.have || 0).toLocaleString('en') + '.'};
	for (const [g, t] of Object.entries(rc.goods)) { P.cargo[g] -= t; if (!P.cargo[g]) { delete P.cargo[g]; delete P.cost[g] } }
	const i = (P.blueprints || []).indexOf(bp); if (i >= 0) P.blueprints.splice(i, 1);
	if (bp.id == 'hull') return {ok: true, hull: bp.hull, paid: p};
	const m = bp.id == 'precursor' ? {id: bp.mod, size: CAT[bp.mod].cat == 'core' ? ctx.coreSize : CAT[bp.mod].cat == 'external' ? CAT[bp.mod].sizes[0] : bp.size, grade: 'P'} : {id: bp.id, size: bp.size, grade: 'A'};
	(P.stored = P.stored || []).push(m);
	return {ok: true, module: m, paid: p};
}
/* ---- recycling: any module, for materials; an alien one gives its blueprint back. Each station takes only so
   many in a while ---- */
const RECYCLE = {perStation: 3, days: 7, share: 0.5};
/* what a module breaks down into: half an alien recipe's goods and its blueprint; otherwise metals and electronics
   by category, size and grade */
function materials(m) {
	const c = CAT[m.id]; if (!c) return {goods: {}};
	if (c.ruins) { const rc = RECIPES[m.id](m.size), goods = {}; for (const [g, t] of Object.entries(rc.goods)) goods[g] = Math.floor(t * RECYCLE.share); return {goods, blueprint: {id: m.id, size: m.size}} }
	/* Precursor work gives its blueprint back too */
	if (m.grade == 'P') { const bp = {id: 'precursor', mod: m.id, size: c.cat == 'core' ? 0 : m.size}, rc = recipe(bp, m.size), goods = {}; for (const [g, t] of Object.entries(rc.goods)) goods[g] = Math.floor(t * RECYCLE.share); return {goods, blueprint: bp} }
	const z = m.size || 1, k = {C: 1, B: 1.5, A: 2}[m.grade] || 1, goods = {};
	const add = (g, t) => { t = Math.floor(t); if (t > 0) goods[g] = (goods[g] || 0) + t };
	if (c.cat == 'utility') { add('Electronics', 1 * k); add('Aluminum', 1) }
	else if (c.cat == 'external') { add('Iron', z); add('Titanium', z * 0.5 * k); add('Electronics', z * 0.5 * k) }
	else { add('Iron', z * 1.5); add('Aluminum', z); add('Titanium', z * 0.3 * k); if (c.draw) add('Electronics', z * 0.5 * k) }
	return {goods};
}
/* how many more this station will take now: P.recycled[stationId] holds the days of the last ones */
function recycleRoom(P, stationId, day) { const L = ((P.recycled || {})[stationId] || []).filter(d => day - d < RECYCLE.days); return {left: RECYCLE.perStation - L.length, next: L.length ? Math.min(...L) + RECYCLE.days : null} }
/* recycle a stored module (index j in P.stored) at a station: materials to the hold (if they fit), a blueprint back */
function recycle(P, j, stationId, day, capacity) {
	const m = (P.stored || [])[j]; if (!m) return {ok: false, why: 'No such module.'};
	if (m.cb) return {ok: false, why: 'Contraband is bound to you for good: it can\'t be recycled.'};
	const room = recycleRoom(P, stationId, day);
	if (room.left <= 0) return {ok: false, why: 'This station\'s recyclers are busy: ' + RECYCLE.perStation + ' modules a ' + RECYCLE.days + '-day spell. Again from day ' + room.next + '.'};
	const mat = materials(m), t = Object.values(mat.goods).reduce((a, b) => a + b, 0), held = Object.values(P.cargo).reduce((a, b) => a + b, 0);
	if (held + t > capacity) return {ok: false, why: 'The materials (' + t + ' t) won\'t fit in the hold.'};
	P.stored.splice(j, 1);
	for (const [g, n] of Object.entries(mat.goods)) { const have = P.cargo[g] || 0; P.cost[g] = have ? (P.cost[g] || 0) * have / (have + n) : 0; P.cargo[g] = have + n }
	if (mat.blueprint) learn(P, mat.blueprint);
	P.recycled = P.recycled || {}; P.recycled[stationId] = [...((P.recycled[stationId] || []).filter(d => day - d < RECYCLE.days)), Math.floor(day)];
	return {ok: true, module: m, goods: mat.goods, blueprint: mat.blueprint || null};
}
/* artifact brokers keep shop at the bigger ports: they buy, study and recycle finds (artifacts.js) */
const broker = port => !!port && ['lantern', 'halo', 'bloom'].includes(port.cls);

/* ---- languages ---- */
/* each great power's species has its own language; small factions speak their species' (the mixed speak trade
   pidgin, which everyone knows) */
function langOf(factionId) {
	const f = F.byId(factionId); if (!f) return null;
	if (f.kind == 'major') return f.id;
	const m = F.majors().find(x => x.species.name == (f.species && (f.species.name || f.species)));
	return m ? m.id : null;
}
const langName = id => { const f = F.byId(id); return f ? f.species.name : 'Trade pidgin' };
/* does this pilot, in this ship, understand them? */
function understands(P, dship, factionId) {
	const l = langOf(factionId);
	return !l || l == P.origin || (dship.langs || []).includes(l);
}
/* garbled text, the same every time for the same words */
function garble(text, factionId) {
	let h = 0; for (const c of String(factionId)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
	const V = 'aeiouy', K = 'krvzthxqnmgdl';
	const mix = x => { x = Math.imul(x ^ (x >>> 16), 2246822507) >>> 0; x = Math.imul(x ^ (x >>> 13), 3266489909) >>> 0; return (x ^ (x >>> 16)) >>> 0 };
	return String(text).replace(/[A-Za-z]+/g, w => { let o = '', x = h; for (let i = 0; i < w.length; i++) { x = mix(x + w.charCodeAt(i) * 2654435761 + i); o += (i % 2 ? V : K)[(x >>> 8) % (i % 2 ? 6 : 13)] } return w[0] == w[0].toUpperCase() ? o[0].toUpperCase() + o.slice(1) : o });
}

/* ---- saved fits: check what comes back ---- */
/* (0.7.9) a fit saved before its hull's hardpoints changed (the L and XL hulls' turret hardpoints): the same core,
   internal and utility modules; each external module into a free hardpoint it fits, the biggest first, a gun bound
   for a hardpoint facing elsewhere than ahead turned into its turreted version where there is one. What finds no
   place comes back as {left: [modules]}, for the caller to refund. The rest of the hardpoints stay empty */
function reslot(ship, fit) {
	const L = layout(ship); if (!fit || !Array.isArray(fit.external)) return null;
	const out = JSON.parse(JSON.stringify(fit)), mods = fit.external.filter(Boolean).slice().sort((a, b) => (CAT[b.id] ? CAT[b.id].sizes[0] : 0) - (CAT[a.id] ? CAT[a.id].sizes[0] : 0));
	const T = {pulse: 'pulseT', pulseG: 'pulseT', gatling: 'gatlingT', gatlingG: 'gatlingT', gatlingM: 'gatlingMT', gatlingMG: 'gatlingMT', burst: 'burstT', burstG: 'burstT', mining: 'miningT', tractor: 'tractorT'};
	out.external = L.external.map(() => null); const left = [];
	for (const m of mods) {
		if (!CAT[m.id]) continue;
		const need = CAT[m.id].sizes[0], order = L.external.map((z, i) => i).filter(i => !out.external[i] && L.external[i] >= need).sort((a, b) => (L.faces[a] == 'fwd' ? 0 : 1) - (L.faces[b] == 'fwd' ? 0 : 1) || L.external[a] - L.external[b]);
		let placed = false;
		for (const i of order) {
			if (L.faces[i] == 'fwd' || offAxisOk(m.id)) { out.external[i] = m; placed = true; break }
			if (T[m.id] && CAT[T[m.id]] && CAT[T[m.id]].sizes[0] <= L.external[i]) { out.external[i] = Object.assign({}, m, {id: T[m.id]}); placed = true; break }
		}
		if (!placed) left.push(m);
	}
	if (out.internal.length != L.internal.length || out.utility.length != L.utility) return null;
	return valid(ship, out) ? {fit: out, left} : null;
}
function valid(ship, fit) {
	try {
		const L = layout(ship);
		if (!fit || typeof fit != 'object' || !fit.core || !Array.isArray(fit.internal) || !Array.isArray(fit.external) || !Array.isArray(fit.utility)) return false;
		if (fit.internal.length != L.internal.length || fit.external.length != L.external.length || fit.utility.length != L.utility) return false;
		for (const k of L.core) { const m = fit.core[k]; if (!m || m.id != k || m.size != L.coreSize || !GRADE[m.grade]) return false }
		const ok = (m, cat, cap) => !m || (CAT[m.id] && CAT[m.id].cat == cat && GRADE[m.grade] && (cat == 'utility' || (cat == 'internal' ? m.size <= cap : CAT[m.id].sizes[0] <= cap)));
		return fit.internal.every((m, i) => ok(m, 'internal', L.internal[i])) && fit.external.every((m, i) => ok(m, 'external', L.external[i]) && (!m || L.faces[i] == 'fwd' || offAxisOk(m.id))) && fit.utility.every(m => ok(m, 'utility'))
			&& fit.utility.every(m => !m || m.id != 'decoder' || (Array.isArray(m.langs) && m.langs.length <= DECODER[m.grade]));
	} catch (e) { return false }
}

const RiftOutfit = {BIGSW, BIGNOT, bigRefit, UP, canUp, mostUp, upOf, trim, trimFit, gunOf, upFee, upGoods, mend, DEAR, rare, making, dear, dearHull, POINTS, facesOf, offAxisOk, reslot, FACEWORD, CB, kOf, worth, starter, withAutopilot, PRECURSOR_MODS, precursorFrom, bpName, recipe, RECYCLE, materials, recycleRoom, recycle, RECIPES, BLUEPRINT, blueprintFrom, learn, build, hullFits, broker, SIZE, GRADE, CAT, DECODER, LANG_PRICE, layout, rack, stock, power, derive, stocks, offers, at, install, remove, holdOf, extra, price, modules, langOf, langName, understands, garble, valid, drawOf, powerOf};
if (isNode) module.exports = RiftOutfit; else root.RiftOutfit = RiftOutfit;
})(typeof window != 'undefined' ? window : this);
