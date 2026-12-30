/* ===== Rifthelm: colonies, part 1 (docs/plan-rifthelm-colonies.md, M5b-1): claims, the beacon, the primary
   port and its goods, and haulage contracts.
   - The claim: at a great power's colonial office (any of its ports), a system within one jump of that port: one with
     planets, outside the Core, not contested, with no port of its own. Unclaimed space is open to any power you're
     at least Neutral with; a power's own space is not (0.3.6: before, by its charter): its uninhabited systems
     stay uninhabited. The fee
     depends on the primary port (outpost, station, great port), paid in the sponsor's coin at the day's rate.
   - One open claim at a time, and a colony budget by standing: one to start, one more per 100 reputation above
     Friendly with the sponsor.
   - The beacon: within 2 game days, fly there and drop it near the chosen world. A constructor ship arrives.
   - The build: deliver the port's goods to the constructor within one season (30 days). Goods come from your own
     hold, or by haulage contract: NPC haulers bring them for 10-25% over the market (more the farther they come),
     arriving after their travel time.
   - Done, the port opens the next day: a port of the sponsor's, with a market in its coin, and +150 standing with it.
   - Lapsed (beacon not dropped, or the season out): what was delivered stays as salvage, and a new claim on the
     system costs a third less.
   Part 2 (M5b-2): building out a finished colony.
   - Slots from the system's own bodies: in orbit 1 + 1 per 2 Earth radii + 1 if ringed (gas giants up to 4); on the
     surface of rocky worlds under 2.5 g, 1 to 3 by size, +1 with air and water. The primary port takes an orbital
     slot at its world.
   - Facilities in three tiers: tier 1 builds earn a tier 2 point; tier 2 builds cost one and earn a tier 3 point;
     tier 3 builds cost 4 tier 3 points, 2 more for each tier 3 build before. The primary port costs none and earns
     its tier's points. No time limit after the primary port; goods are handed over docked at the colony's own port,
     or brought by haulers.
   - Links: each facility's economy counts fully (strong link) around or on the port's world, at 5% (weak) elsewhere
     in the system, boosted or cut by its body and star (rings, life, water, ruins, metals, a dead star). The mix
     sets the port's market (economy.js): what it produces sells cheap, what it consumes sells dear and is bought.
   - Population grows each day towards a cap set by the best world and the habitats and ports; security, wealth and
     tech come from the facilities.
   - Each season (30 days from opening) the colony pays its architect a share of its trade (5-10% by wealth), in
     the sponsor's coin.
   Part 3 (M5b-3): the edges.
   - Forward bases: in contested space, for the side you're commissioned with, at its own office, where that side
     holds the system and its supply chain reaches. 2,500 t of military goods. A built base puts war effort into
     its front each season while its side holds the system; if the enemy takes it, the base is lost.
   - Raids: construction draws pirates (the flight screen adds them on arrival), and haulers can be raided on the
     way (10% of runs in unclaimed space, 5% in claimed, none past a military outpost at the colony).
   - Independent colonies: claimed with no sponsor (unclaimed space only), the fee paid through free traders. They
     mint their own scrip, pegged to the SU at first and floating with the colony's wealth; they pay their
     architect more (10-15%, no taxes) but have no protection: low security for two seasons running and a syndicate
     takes the colony over.
   - Rented carriers: a prospector guild's or nomads' fleet carrier, parked at your build for a season (if they're
     not against you), serves as a depot: haulage to that colony costs 30% less and arrives in half the days.
   Surface mines (0.4.9, landing L3.5): mining a world's surface is part of colonization. A surface mine is built at
     a deposit the ground scan has found (P.deposits) on one of the colony's worlds, one mine a deposit, taking no
     slot. Built, it works the deposit at 25 t a day (30 round a metal-rich star) and feeds that good to the colony
     port's market (feeds(): economy.js counts ten days of it as the market's stock), until the deposit runs out.
   Excavations (L4.8, docs/plan-rifthelm-sites.md): dug at a ruin in the colony's system once its ground survey is done (three
     of its structures and the vault: explore.js excavated), one a ruin, taking no slot, as a surface mine. Built, it counts as
     research and tourism by halves in the port's economy, and feeds Artefacts to its market (0.4 t a day).
   A relic of note (artifacts.js) shown at a colony's research station, one a colony: its tourism counts a tenth more, and so
     does the trade that comes of it. The pilot may take it back.
   Colonies on the ground (0.5.1, landing L3.5): a claim may put its primary port on an airless world instead of in
     orbit, as one of surface.js's kinds: a surface outpost (the outpost's fee and 1,500 t) or a surface settlement
     (the station's fee; the surface port's 6,000 t with the first port's 20%). The world must be landable, under
     500 K and big enough for the site (surface.js fits); goods cost 25% more over 1.5 g, as for every surface build.
     The port takes a surface slot on its world (a moon's too: its surface slots count like a planet's). Built, it
     stands on its world in flight like L2's surface ports (groundPorts: a flattened site, pads, the controller), in
     its sponsor's coin. It grows by upgrades planned at the colonial office: an outpost into a settlement (tier 2,
     3,000 t), and a settlement into a surface starport (tier 3, 20,000 t, tier 3 points as for any tier 3 build;
     then it counts as a great port: 500,000 more people), with its heavy landing field. Not in the Rift, which has
     no surface ports.
   The treasury and ground defence (0.9.46, Flashpoint plan Part 2d's security): each season a finished colony puts a share of
     its trade into its treasury (15%; an independent colony's 25%, in its scrip), from 3,000 SU at its opening (c.treas, in
     SU). Flashpoint's security contracts pay the mercenaries who hold it against a raid on its ground out of it: each such
     defence is a record in the galaxy's world.defence (its colony, day, raiders, won or not, the SU paid), appended by
     Flashpoint and only read here, so neither game overwrites the other's; the treasury is c.treas less what those records
     paid. A ground defence counts towards the colony's security for a season: +5% for each held, -5% for each lost (at
     most 15% either way).
   The record (P.colonies, P.hauls, P.deposits) is plain data, kept in the save. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const Ca = req('career.js', 'RiftCareer'), G = req('galaxy.js', 'RiftGalaxy'), F = req('factions.js', 'RiftFactions'), E = req('economy.js', 'RiftEconomy'), R = req('reputation.js', 'RiftReputation'), T = req('travel.js', 'RiftTravel');

/* the primary ports: fee (SU), station class when built, and the goods (tonnes, with the first port's +20% in) */
/* (the owner, 2026-12-26: "The claim fee for colonies is going to be a flat fee of 125,000 SU, but the hauling requirements for
   whatever asset is selected as the starting structure will remain the same") one fee for every claim, whatever is built first (it
   was 120,000 to 750,000 by the port); the goods to haul are each port's own, as before */
const CLAIM_FEE = 125000;
const PORTS = {
	outpost: {name: 'Outpost', cls: 'trefoil', fee: CLAIM_FEE, goods: {Iron: 400, Aluminum: 300, Titanium: 150, Machinery: 200, Electronics: 100, Food: 150, Water: 150, Fuel: 50}},
	station: {name: 'Station', cls: 'lantern', fee: CLAIM_FEE, goods: {Iron: 2000, Aluminum: 1600, Titanium: 900, Machinery: 1200, Electronics: 700, Food: 700, Water: 600, Fuel: 300}},
	great: {name: 'Great port', cls: 'halo', fee: CLAIM_FEE, goods: {Iron: 6000, Aluminum: 5000, Titanium: 3000, Machinery: 4000, Electronics: 2500, Food: 2000, Water: 1800, Fuel: 700}},
	/* (0.9.98) an asteroid port (scene.js geode): in the ring of a world whose ring of stone or metal can hold one. The asteroid is
	   its shell, so it takes less metal than a station and more machinery to hollow it: 6,400 t for the station's 8,000 */
	asteroid: {name: 'Asteroid port', cls: 'geode', field: 'ring', fee: CLAIM_FEE, goods: {Iron: 900, Aluminum: 700, Titanium: 500, Machinery: 1800, Electronics: 800, Food: 700, Water: 600, Fuel: 400}},
	base: {name: 'Forward base', cls: 'trefoil', fee: CLAIM_FEE, goods: {Iron: 625, Titanium: 500, Machinery: 375, Electronics: 375, Munitions: 625}, base: true},
	/* (0.5.1) on the ground: surface.js's kind in `surface`; a settlement also grows from an outpost (FAC usettle) */
	soutpost: {name: 'Surface outpost', cls: 'trefoil', surface: 'outpost', fee: CLAIM_FEE, goods: {Iron: 400, Aluminum: 300, Titanium: 150, Machinery: 200, Electronics: 100, Food: 150, Water: 150, Fuel: 50}},
	ssettle: {name: 'Surface settlement', cls: 'bloom', surface: 'settlement', fee: CLAIM_FEE, goods: {Iron: 1800, Aluminum: 1400, Titanium: 700, Machinery: 1100, Electronics: 600, Food: 700, Water: 600, Fuel: 300}},
	/* (0.5.1 L3.5 step 3) only grown from a settlement (FAC ustarport), never claimed outright: no fee, no goods of its own */
	sstarport: {name: 'Surface starport', cls: 'lantern', surface: 'starport', fee: 0, goods: {}, grown: true}};
const COL = {wastelandPace: 0.5, treasury: {share: 0.15, indep: 0.25, seed: 3000}, ground: {each: 0.05, most: 0.15}, claimDays: 2, seasonDays: 30, salvage: 1 / 3, core: G.REGIONS[0][2], beaconRadii: 30, deliverRange: 3000, charter: 100, neutral: -100, perRep: 100, finishRep: 150,
	raid: {unclaimed: 0.10, claimed: 0.05}, baseEffort: 5, rent: {fee: 40000, cut: 0.3}, scrip: {drift: 0.15}, takeover: 2, indep: {share: [0.10, 0.15], security: -0.15},
	mine: {rate: 25, metals: 1.2, keep: 400}, dig: {rate: 0.4, good: 'Artefacts'}, relic: 1.1,
	/* (the owner, 2026-12-26: "Make all of the suggested changes above": "Limit hired haulers ... to one 3,000 t contract per day. Then
	   they help but can't build a great port overnight") day: the tonnes of contracts a build may be sent in a day, all goods
	   together; depot: times that with a carrier there as its depot (a rented one, or your own). The 30,000 t Brontosaur is no
	   longer for hire: a contract is a Woolly-Rhino's load at most */
	haul: {over: [0.10, 0.25], perPc: 0.004, day: 3000, depot: 2, fleet: [{ship: 'Aurochs', t: 600, jump: 5}, {ship: 'Woolly-Rhino', t: 3000, jump: 6}]},
	/* ("Scale the deadline by structure: 30 days for an outpost, 60 for a station, asteroid port or settlement, 120 for a great
	   port") the days from the beacon to deliver a first port's goods; seasonDays stays the season of pay, rent and raids */
	build: {outpost: 30, soutpost: 30, base: 30, station: 60, asteroid: 60, ssettle: 60, great: 120}};
const buildDays = kind => COL.build[kind] || COL.seasonDays;
const at = s => s.at || [s.x, s.y, s.z];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const total = o => Object.values(o).reduce((t, v) => t + v, 0);
const list = P => (P.colonies = P.colonies || []);
const short = id => F.byId(id).name.replace(/^The /, '');
const Su = () => req('surface.js', 'RiftSurface');

/* ---- (0.5.1) colonies on the ground ---- */
const isGround = kind => !!(PORTS[kind] && PORTS[kind].surface);
/* every world of a system: the planets and their moons */
const worldsOf = star => G.system(star).planets.flatMap(p => [p, ...(p.moons || [])]);
const worldOf = (star, name) => worldsOf(star).find(p => p.name == name) || null;
const GROUND = {ts: 500, heavy: 1.5, heavyK: 1.25, metals: ['Iron', 'Titanium', 'Copper', 'Aluminum', 'Gold', 'Uranium', 'Beryllium']};
/* the worlds a surface port of this kind could stand on: airless and landable, under 500 K (as surface.js's ports),
   with room for its site; the best ground first (surface.js's order: near 0.3 g, near 220 K, metals) */
function groundWorlds(star, kind) {
	const S = Su(), k = PORTS[kind] && PORTS[kind].surface; if (!S || !k) return [];
	const score = p => -Math.abs(p.g - 0.3) - Math.abs(p.Ts - 220) / 400 + (p.res || []).filter(x => GROUND.metals.includes(x)).length * 0.08;
	return worldsOf(star).filter(p => S.landable(p).ok && p.Ts <= GROUND.ts && S.fits(k, p)).sort((a, b) => score(b) - score(a) || (a.name < b.name ? -1 : 1));
}
/* where on its world a colony's surface port stands (as surface.js places a port: near the terminator on a locked
   world, within 60° of the equator on others), and the seed of its layout; the same for every kind, so the port
   grows where it stands */
function groundSite(star, world) {
	const p = worldOf(star, world), r = G.rng(G.hashStr('colony-site:' + star.id + ':' + world)), r4 = v => Math.round(v * 1e4) / 1e4;
	const lat = (r() * 2 - 1) * (p.locked ? 25 : 60), lon = p.locked ? 90 + (r() * 2 - 1) * 15 : r() * 360 - 180;
	return {world, moon: !!p.moon, lat: r4(lat), lon: r4(lon), seed: G.hashStr(star.id + ':' + world + ':colony')};
}
/* a primary port's goods at its world: a surface port over 1.5 g costs 25% more */
function portGoods(kind, star, world) {
	const g = PORTS[kind].goods, p = isGround(kind) && worldOf(star, world), k = p && p.g > GROUND.heavy ? GROUND.heavyK : 1;
	return Object.fromEntries(Object.entries(g).map(([n, t]) => [n, Math.round(t * k)]));
}
/* a surface claim's world: the one asked for, or the best; {why} if there's none */
function groundCheck(star, kind, world) {
	/* (0.9.98) an asteroid port's world: a ringed one whose ring can hold it (the one asked for, or the first) */
	if (PORTS[kind].field) {
		if (star.rift) return {why: 'The Rift\'s rings are not charted well enough to hollow a port from.'};
		const ok = T.ringWorlds(star), w = world ? ok.find(p => p.name == world) : ok[0];
		return w ? {world: w.name} : {why: world && ok.length ? world + ' has no ring that can hold an asteroid port.' : star.name + ' has no ringed world whose ring of stone or metal can hold an asteroid port.'};
	}
	if (!isGround(kind)) return null;
	if (PORTS[kind].grown) return {why: 'A ' + PORTS[kind].name.toLowerCase() + ' grows from a smaller port: plan it at the colonial office.'};
	if (star.rift) return {why: 'The Rift has no surface ports: its havens stay in orbit.'};
	const ok = groundWorlds(star, kind), w = world ? ok.find(p => p.name == world) : ok[0];
	if (w) return {world: w.name};
	const p = world && worldOf(star, world), S = Su();
	return {why: !ok.length ? star.name + ' has no airless world that can take a ' + PORTS[kind].name.toLowerCase() + '.' : !p ? 'No such world.' : !S.landable(p).ok ? p.name + ': ' + S.landable(p).why + '.' : p.Ts > GROUND.ts ? p.name + ' is too hot for anyone to live on (' + Math.round(p.Ts) + ' K).' : p.name + ' is too small for a ' + PORTS[kind].name.toLowerCase() + '\'s site.'};
}
/* (0.5.1) where the colony's surface mines (and the deposits found for more) lie from its port on the ground:
   metres east and north of the site's centre on the port's world (in the site's own axes, as play.js stands the
   port: x east, y north), the distance over the ground and the compass point; on another world, just the world.
   [{id, res, body, mine, done, x, y, dist, dir}] */
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
function siteMap(P, c, star, day) {
	if (!c.site) return [];
	const p = worldOf(star, c.site.world), Rm = p ? p.R * 6.371e6 * (G.WORLD_SCALE || 1) : 0, la = c.site.lat * Math.PI / 180, lo = c.site.lon * Math.PI / 180;
	const d = [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)], e0 = Math.hypot(d[0], d[1]) > 1e-6 ? [-d[1], d[0], 0] : [1, 0, 0], el = Math.hypot(...e0), e = e0.map(x => x / el);
	const n = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
	const one = (id, dep, body, b) => {
		const out = {id, res: dep.res, body, mine: !!b, done: !!(b && b.done), left: b ? mineLeft(b, star, day || 0) : dep.tons};
		if (body != c.site.world || !dep.dir || dep.dir.length != 3 || !Rm) return out;
		const v = dep.dir, x = dot(v, e), y = dot(v, n), h = Math.hypot(x, y) || 1, ang = Math.atan2(h, dot(v, d));   /* (atan2: acos loses metres near 1) */
		return Object.assign(out, {x: x / h * ang * Rm, y: y / h * ang * Rm, dist: ang * Rm, dir: COMPASS[Math.round((Math.atan2(x, y) * 180 / Math.PI + 360) % 360 / 45) % 8]});
	};
	const mines = (c.builds || []).filter(b => b.dep).map(b => one(b.dep.id, b.dep, b.body, b));
	return mines.concat(openDeposits(P, c).map(dp => one(dp.id, dp, dp.body, null)));
}
/* a finished colony's surface port, as travel.js portsAt lists ports: open the day after it's built; a starport
   (0.5.1 L3.5 step 3) with its heavy landing field */
function groundPorts(P, star, day) {
	const c = worldColonyAt(P, star.id), S = Su();
	if (!c || !isGround(c.port) || c.stage != 'done' || day < c.opens || !c.site || !S) return [];
	const kind = PORTS[c.port].surface, q = c.site, p = worldOf(star, q.world); if (!p) return [];
	const one = (id, k, lat, seed, of) => ({id, kind: k, world: q.world, moon: !!q.moon, lat, lon: q.lon, g: p.g, Ts: p.Ts, seed, surface: true, name: q.world + ' ' + S.KIND[k].name, cls: S.KIND[k].tier, owner: c.sponsor, independent: !!c.independent, colony: true, of, ...(G.wasteland(star) ? {waste: true} : null)});
	const out = [one('surface:' + q.world + ':colony', kind, q.lat, q.seed)];
	if (kind == 'starport') out.push(one('surface:' + q.world + ':field', 'field', q.lat + 8e3 / (p.R * 6.371e6 * (G.WORLD_SCALE || 1)) * 180 / Math.PI, G.hashStr(star.id + ':' + q.world + ':colony-field'), out[0].id));
	return out;
}

/* the world a primary port orbits: the most Earth-like, or the biggest */
function portWorld(star) { const pl = G.system(star).planets.slice().sort((a, b) => b.esi - a.esi || b.R - a.R); return pl[0] ? pl[0].name : null }
const open = P => list(P).find(c => c.stage == 'claimed' || c.stage == 'building');
/* who claims a star's space: nobody, in the Rift (whose coordinates are its own, not the powers') */
const claimOf = s => (s.rift || /^R:/.test(s.id || '')) ? {owner: null, contested: null} : F.claimAt(at(s));
const budget = (P, sponsor) => 1 + Math.floor(Math.max(0, (P.rep[sponsor] || 0) - COL.charter) / COL.perRep);
const gone = c => c.stage == 'lapsed' || c.stage == 'lost';
const held = P => list(P).filter(c => !gone(c)).length;
const colonyAt = (P, starId) => list(P).find(c => c.star.id == starId && !gone(c)) || null;
/* (0.5.5) another pilot's colony in the same galaxy (P.others, from save.js joinGalaxy; never saved with this pilot):
   it is in the world, with its port, but not this pilot's to manage */
const othersAt = (P, starId) => (P.others || []).find(c => c.star && c.star.id == starId && !gone(c)) || null;
const worldColonyAt = (P, starId) => colonyAt(P, starId) || othersAt(P, starId);

/* can this office's sponsor claim this system for you? {ok, why, fee (sponsor's coin), salvage} */
function canClaim(P, office, star, kind, day, jumpRange, plan, independent, world) {
	if (star.heart) return {ok: false, why: 'Nothing can be built at the Maw.'};
	/* the Rift (0.2.0): no power files claims there, but a pilot may build an independent colony, filed at one of
	   its anchorages */
	if (star.rift) {
		if (!office.star || !office.star.rift) return {ok: false, why: 'Claims in the Rift are filed at a Rift anchorage.'};
		if (!independent) return {ok: false, why: 'No power files claims in the Rift: only independent colonies.'};
		if (!PORTS[kind]) return {ok: false, why: 'No such port.'};
		if (isGround(kind)) return {ok: false, why: 'The Rift has no surface ports: its havens stay in orbit.'};
		return indepClaim(P, office, star, kind, day, jumpRange, plan, world);
	}
	if (office.star && office.star.rift) return {ok: false, why: 'From a Rift anchorage, claims go only in the Rift.'};
	const sp = F.byId(office.owner), K = PORTS[kind];
	if (!sp || sp.kind != 'major') return {ok: false, why: 'Claims are filed at a great power\'s colonial office.'};
	if (!K) return {ok: false, why: 'No such port.'};
	if (independent) return indepClaim(P, office, star, kind, day, jumpRange, plan, world);
	if (K.base) return baseClaim(P, office, star, day, jumpRange, plan);
	const p = at(star);
	if (dist(p, at(office.star)) > jumpRange) return {ok: false, why: star.name + ' is more than one jump (' + jumpRange + ' pc) from here.'};
	if (G.mRad(p[0], p[1], p[2]) < COL.core) return {ok: false, why: 'Nothing can be built in the Core.'};
	if (!G.system(star).planets.length) return {ok: false, why: star.name + ' has no planets: nowhere to put a port.'};
	if (colonyAt(P, star.id)) return {ok: false, why: 'You already hold a claim there.'};
	if (othersAt(P, star.id)) return {ok: false, why: 'Another pilot\'s colony is there.'};
	if (F.majors().some(m => m.star.id == star.id) || !T.wildAt(star, day)) return {ok: false, why: star.name + ' already has a port.'};
	const c = F.claimAt(p);
	if (c.contested) return {ok: false, why: star.name + ' is contested: no civilian colonies on a front (a forward base, with a commission).'};
	/* (0.3.6) a power's own space stays as it is: its wild systems are left uninhabited, by every office */
	if (c.owner) return {ok: false, why: star.name + ' lies in ' + short(c.owner) + ' space: its uninhabited systems stay uninhabited. Claims go only to unclaimed space.'};
	if ((P.rep[sp.id] || 0) < COL.neutral) return {ok: false, why: 'The ' + short(sp.id) + ' won\'t sponsor an Unfriendly pilot.'};
	if (!plan && open(P)) return {ok: false, why: 'You already have a claim in progress at ' + open(P).star.name + '.'};
	const gc = groundCheck(star, kind, world); if (gc && gc.why) return {ok: false, why: gc.why};
	if (!plan && held(P) >= budget(P, sp.id)) return {ok: false, why: 'Your standing with the ' + short(sp.id) + ' allows ' + budget(P, sp.id) + (budget(P, sp.id) == 1 ? ' colony' : ' colonies') + '.'};
	const old = list(P).find(x => x.star.id == star.id && x.stage == 'lapsed'), salvage = !!old;
	return {ok: true, fee: Math.round(K.fee * (salvage ? 1 - COL.salvage : 1) * E.rate(sp.currency.code, day)), currency: sp.currency.code, salvage, inside: false, world: gc ? gc.world : null};
}
/* the checks every claim shares: one jump, not the Core, planets, no port (0.3.6: of any kind, surface ports and
   outposts too: only a wild system, travel.js wildAt), not yours already */
function common(P, office, star, day, jumpRange) {
	const p = at(star);
	if (dist(p, at(office.star)) > jumpRange) return star.name + ' is more than one jump (' + jumpRange + ' pc) from here.';
	if (G.mRad(p[0], p[1], p[2]) < COL.core) return 'Nothing can be built in the Core.';
	if (!G.system(star).planets.length) return star.name + ' has no planets: nowhere to put a port.';
	if (colonyAt(P, star.id)) return 'You already hold a claim there.';
	if (othersAt(P, star.id)) return 'Another pilot\'s colony is there.';
	if (F.majors().some(m => m.star.id == star.id) || !T.wildAt(star, day)) return star.name + ' already has a port.';
	return null;
}
const limits = (P, plan, b) => !plan && open(P) ? 'You already have a claim in progress at ' + open(P).star.name + '.' : !plan && held(P) >= b ? 'Your standing allows ' + b + (b == 1 ? ' colony' : ' colonies') + '.' : null;
const salvageFee = (P, star, fee) => { const old = list(P).find(x => x.star.id == star.id && x.stage == 'lapsed'); return {salvage: !!old, fee: fee * (old ? 1 - COL.salvage : 1)} };
/* a forward base: contested space your commissioned side holds, with its supply chain reaching it */
function baseClaim(P, office, star, day, jumpRange, plan) {
	const why = common(P, office, star, day, jumpRange); if (why) return {ok: false, why};
	const sp = F.byId(office.owner), c = F.claimAt(at(star));
	if (!c.contested) return {ok: false, why: 'Forward bases go only on a front, in contested space.'};
	if (P.commission != sp.id) return {ok: false, why: 'A forward base needs a commission with the ' + short(sp.id) + '.'};
	const h = F.contestedHolder(at(star), day, P.warEvents);
	if (h.holder != sp.id) return {ok: false, why: 'The ' + short(sp.id) + ' doesn\'t hold ' + star.name + ' now.'};
	if (!h.supplied) return {ok: false, why: 'The ' + short(sp.id) + '\'s supply chain doesn\'t reach ' + star.name + '.'};
	const lim = limits(P, plan, budget(P, sp.id)); if (lim) return {ok: false, why: lim};
	const f = salvageFee(P, star, PORTS.base.fee);
	return {ok: true, fee: Math.round(f.fee * E.rate(sp.currency.code, day)), currency: sp.currency.code, salvage: f.salvage, war: h.war, key: h.key};
}
/* an independent colony: unclaimed space only; the fee in SU, through free traders */
function indepClaim(P, office, star, kind, day, jumpRange, plan, world) {
	if (PORTS[kind].base) return {ok: false, why: 'Forward bases are a power\'s.'};
	const why = common(P, office, star, day, jumpRange); if (why) return {ok: false, why};
	const c = claimOf(star);
	if (c.owner || c.contested) return {ok: false, why: 'Independent colonies go only in unclaimed space.'};
	const gc = groundCheck(star, kind, world); if (gc && gc.why) return {ok: false, why: gc.why};
	const best = Math.max(...F.majors().map(m => P.rep[m.id] || 0)), lim = limits(P, plan, 1 + Math.floor(Math.max(0, best - COL.charter) / COL.perRep)); if (lim) return {ok: false, why: lim};
	const f = salvageFee(P, star, PORTS[kind].fee);
	return {ok: true, fee: Math.round(f.fee), currency: 'SU', salvage: f.salvage, independent: true, world: gc ? gc.world : null};
}
/* candidate systems within one jump of an office: the nearest few that could be claimed (leaving out the limits of
   one open claim and the budget, which the planner reports separately) */
function candidates(P, office, day, jumpRange, n) {
	const p = at(office.star), out = [];
	for (const s of G.starsNear(p[0], p[1], p[2], jumpRange)) {
		if (s.kind != 'star' || s.id == office.star.id) continue;
		if (canClaim(P, office, s, 'outpost', day, jumpRange, true, !!(office.star && office.star.rift)).ok || (P.commission == office.owner && canClaim(P, office, s, 'base', day, jumpRange, true).ok)) out.push(s);
		if (out.length >= (n || 12)) break;
	}
	return out.sort((a, b) => a.d - b.d);
}
/* claim: pay the fee; 2 days to drop the beacon */
function claim(P, office, star, kind, day, jumpRange, independent, world) {
	const ck = canClaim(P, office, star, kind, day, jumpRange, false, independent, world); if (!ck.ok) return ck;
	if (ck.currency == 'SU') { const Tr = req('trade.js', 'RiftTrade'), r = Tr.pay(P, ck.fee, 'SU', day); if (!r.ok) return {ok: false, why: 'The fee is ' + ck.fee.toLocaleString('en') + ' SU, through free traders.'} }
	else { if ((P.wallet[ck.currency] || 0) < ck.fee) return {ok: false, why: 'The fee is ' + ck.fee.toLocaleString('en') + ' ' + ck.currency + '.'}; P.wallet[ck.currency] -= ck.fee }
	const old = list(P).find(x => x.star.id == star.id && x.stage == 'lapsed');
	if (old) list(P).splice(list(P).indexOf(old), 1);
	const c = {id: star.id, star: {id: star.id, name: star.name, at: at(star)}, sponsor: ck.independent ? null : office.owner, independent: !!ck.independent, war: ck.war || null, key: ck.key || null, port: kind, world: ck.world || portWorld(star), stage: 'claimed', claimed: Math.floor(day), beaconBy: Math.floor(day) + COL.claimDays, due: null,
		need: portGoods(kind, star, ck.world), got: old ? Object.assign({}, old.got) : {}, fee: ck.fee, currency: ck.currency};
	if (isGround(kind)) c.site = groundSite(star, c.world);
	if (c.independent) { c.scrip = scripCode(star); registerScrips(P) }
	list(P).push(c);
	return {ok: true, colony: c};
}
/* the beacon: in the system, near the chosen world, in time */
function beacon(P, c, day) {
	if (c.stage != 'claimed') return {ok: false, why: 'The beacon is already down.'};
	if (day > c.beaconBy + 1) return {ok: false, why: 'The claim has lapsed.'};
	c.stage = 'building'; c.beacon = Math.floor(day); c.due = Math.floor(day) + buildDays(c.port);
	return {ok: true};
}
/* what's still wanted */
const left = c => Object.fromEntries(Object.entries(c.need).map(([g, t]) => [g, Math.max(0, t - (c.got[g] || 0))]).filter(([, t]) => t > 0));
const progress = c => Math.min(1, total(Object.fromEntries(Object.entries(c.need).map(([g, t]) => [g, Math.min(t, c.got[g] || 0)]))) / total(c.need));
/* hand over cargo the build needs; returns {gave: {good: t}} */
function deliver(P, c, day) {
	if (c.stage != 'building') return {gave: {}};
	const want = left(c), gave = {};
	for (const g in want) {
		const n = Math.min(want[g], P.cargo[g] || 0); if (!n) continue;
		P.cargo[g] -= n; if (!P.cargo[g]) { delete P.cargo[g]; delete P.cost[g] }
		c.got[g] = (c.got[g] || 0) + n; gave[g] = n;
	}
	finish(P, c, day);
	return {gave};
}
function finish(P, c, day) {
	if (c.stage == 'building' && !Object.keys(left(c)).length) {
		if (c.dry == 'with') c.dry = 'built';   /* (the drydock ordered alongside opens with the port) */
		c.stage = 'done'; c.opens = Math.floor(day) + 1; c.paid = c.opens; c.last = c.opens; c.pop = 0; c.builds = c.builds || []; c.treas = COL.treasury.seed;
		c.points = {t2: PORT_TIER[c.port] == 1 ? 1 : 0, t3: PORT_TIER[c.port] == 2 ? 1 : 0};
		if (c.sponsor) { const got = R.act(P, 'mission', c.sponsor, {amount: COL.finishRep / R.ACTIONS.mission.rep}); if (R.paintBonus) R.paintBonus(P, got[c.sponsor] || 0) } return true;   /* (0.9.62: and your commission's colours' tenth) */
	}
	return false;
}
/* haulage: NPC haulers bring goods from this port to a colony site. Quote in the port's coin */
/* (0.9.100: P, the pilot, where their own fleet carrier may be the depot: parked in the colony's system it gives what a rented one does) */
const Cr = () => isNode ? require('./carriers.js') : root.RiftCarriers;
const ownDepot = (P, c) => { const K = Cr(); return !!(P && K && K.inSystem(P, c.star.id)) };
/* how many more tonnes of haulage a build may be sent today: COL.haul.day in all, twice that with a carrier there as its depot */
function haulRoom(c, day, P) { const d = Math.floor(day), used = c.hauled && c.hauled.day == d ? c.hauled.t : 0; return Math.max(0, COL.haul.day * (rented(c, day) || ownDepot(P, c) ? COL.haul.depot : 1) - used) }
function haulQuote(office, mkt, c, good, tons, day, P) {
	const q = mkt.prices[good]; if (!q) return null;
	const d = dist(at(office.star), c.star.at), r = G.rng(G.hashStr('haul:' + office.star.id + ':' + good + ':' + Math.floor(day)))();
	const over = COL.haul.over[0] + (COL.haul.over[1] - COL.haul.over[0]) * r + COL.haul.perPc * d;
	const ship = COL.haul.fleet.find(f => f.t >= tons) || COL.haul.fleet[COL.haul.fleet.length - 1];
	const trips = Math.ceil(tons / ship.t), carrier = rented(c, day) || (ownDepot(P, c) ? {own: true} : null);
	let days = Math.max(1, Math.ceil(d / ship.jump)) + (trips - 1) * 2, cost = q.price * tons * (1 + over);
	if (carrier) { days = Math.max(1, Math.ceil(days / 2)); cost *= 1 - COL.rent.cut }
	return {good, tons, cost: Math.round(cost), currency: mkt.currency, days, ship: ship.ship, trips, over, carrier: !!carrier};
}
function postHaul(P, office, mkt, c, good, tons, day, jobId) {
	const job = jobId && jobId != 'port' ? (c.builds || []).find(b => b.id == jobId && !b.done) : c.stage == 'building' ? c : null;
	if (!job) return {ok: false, why: c.stage == 'claimed' ? 'Drop the beacon first: haulers deliver to a constructor.' : 'Nothing is being built there.'};
	tons = Math.min(Math.floor(tons), (left(job)[good] || 0) - ((job.coming || {})[good] || 0)); if (tons <= 0) return {ok: false, why: 'The build doesn\'t need more ' + good + '.'};
	const room = haulRoom(c, day, P); if (room <= 0) return {ok: false, why: 'The haulers here carry ' + (COL.haul.day * (rented(c, day) || ownDepot(P, c) ? COL.haul.depot : 1)).toLocaleString('en') + ' t a day to one build: more tomorrow.'};
	tons = Math.min(tons, room);
	const q = haulQuote(office, mkt, c, good, tons, day, P), code = q.currency;
	if (code == 'SU' || (P.wallet[code] || 0) < q.cost) return {ok: false, why: code == 'SU' ? 'Haulers here want a power\'s coin.' : 'The contract is ' + q.cost.toLocaleString('en') + ' ' + code + '.'};
	P.wallet[code] -= q.cost;
	(P.hauls = P.hauls || []).push({colony: c.id, job: job == c ? 'port' : job.id, good, tons, eta: Math.floor(day) + q.days, ship: q.ship});
	/* counted as promised, so you don't over-order */
	job.coming = job.coming || {}; job.coming[good] = (job.coming[good] || 0) + tons;
	{ const d = Math.floor(day); c.hauled = c.hauled && c.hauled.day == d ? {day: d, t: c.hauled.t + tons} : {day: d, t: tons} }
	return {ok: true, quote: q};
}
/* the day's turn: haulers arrive, builds finish, claims lapse. Returns news [{text, ok}] */
function turn(P, day) {
	const out = [];
	for (const h of (P.hauls || []).slice()) {
		if (day < h.eta) continue;
		P.hauls.splice(P.hauls.indexOf(h), 1);
		const c = colonyAt(P, h.colony); if (!c) continue;
		if (raided(c, h)) { if (h.job && c.builds) { const j = c.builds.find(b => b.id == h.job) || c; if (j.coming) j.coming[h.good] = Math.max(0, (j.coming[h.good] || 0) - h.tons) } else if (c.coming) c.coming[h.good] = Math.max(0, (c.coming[h.good] || 0) - h.tons);
			out.push({text: (/^R:/.test(c.id) ? 'The Riftborn' : 'Pirates') + ' raided the haulers bound for ' + c.star.name + ': ' + h.tons.toLocaleString('en') + ' t of ' + h.good + ' lost', ok: false}); continue }
		const job = h.job && h.job != 'port' ? (c.builds || []).find(b => b.id == h.job && !b.done) : c.stage == 'building' ? c : null; if (!job) continue;
		job.got[h.good] = (job.got[h.good] || 0) + h.tons; if (job.coming) job.coming[h.good] = Math.max(0, (job.coming[h.good] || 0) - h.tons);
		out.push({text: 'Haulers delivered ' + h.tons.toLocaleString('en') + ' t of ' + h.good + ' to ' + c.star.name, ok: true});
		if (job == c) { if (finish(P, c, day)) out.push({text: c.star.name + ': the ' + PORTS[c.port].name.toLowerCase() + ' is built. It opens tomorrow.', ok: true}) }
		else if (finishBuild(c, job, day)) out.push({text: FAC[job.fac].upgrade ? c.star.name + ': the port on ' + job.body + ' has grown into a ' + PORTS[c.port].name.toLowerCase() + '. It opens as one on your next arrival.' : c.star.name + ': ' + FAC[job.fac].name + ' at ' + job.body + ' is built', ok: true});
	}
	/* finished colonies: population, and the season's payment */
	for (const c of list(P)) if (c.stage == 'done' && day >= c.opens) out.push(...grow(P, c, day));
	for (const c of list(P)) {
		if (c.stage == 'claimed' && day > c.beaconBy) { c.stage = 'lapsed'; out.push({text: 'Claim on ' + c.star.name + ' lapsed: no beacon in time', ok: false}) }
		else if (c.stage == 'building' && day > c.due) { c.stage = 'lapsed'; out.push({text: 'The time to build ran out at ' + c.star.name + '. What you delivered stays as salvage.', ok: false}) }
	}
	return out;
}
/* the port at a star, if it's your finished colony and open: like travel.portFor's answer */
function portOf(P, star, day) {
	const c = worldColonyAt(P, star.id);
	if (!c || c.stage != 'done' || day < c.opens) return null;
	/* (0.9.98) a colony whose port is on the ground has none in space, until it builds an asteroid port in a ring of its system */
	if (isGround(c.port)) { const b = (c.builds || []).find(x => x.done && FAC[x.fac] && FAC[x.fac].geode);
		return b ? {id: 'orbital', cls: 'geode', world: b.body, field: 'ring', owner: c.sponsor, capital: false, contested: false, colony: true, independent: !!c.independent, base: false, foreign: !!c.foreign, drydock: hasDrydock(c)} : null }
	return Object.assign({id: 'orbital', cls: PORTS[c.port].cls, world: c.world, owner: c.sponsor, capital: false, contested: false, colony: true, independent: !!c.independent, base: !!PORTS[c.port].base, foreign: !!c.foreign, drydock: hasDrydock(c)}, PORTS[c.port].field ? {field: PORTS[c.port].field} : null);
}

/* ---------------- part 2: building out ---------------- */
const PORT_TIER = {outpost: 1, station: 2, asteroid: 2, great: 3, soutpost: 1, ssettle: 2, sstarport: 3};
/* the goods mix for a facility (shares of its tonnage) */
const MIX = {dig: {Iron: .2, Aluminum: .15, Titanium: .05, Machinery: .3, Electronics: .1, Food: .07, Water: .07, Fuel: .06},
	base: {Iron: .3, Aluminum: .2, Titanium: .1, Machinery: .15, Electronics: .1, Food: .05, Water: .05, Fuel: .05},
	farm: {Iron: .15, Aluminum: .15, Machinery: .2, Water: .3, Food: .1, Electronics: .1}, military: {Iron: .25, Titanium: .2, Machinery: .15, Electronics: .15, Munitions: .25},
	research: {Aluminum: .2, Titanium: .1, Electronics: .4, Machinery: .15, Medicine: .15}, habitat: {Iron: .2, Aluminum: .2, Food: .2, Water: .2, Medicine: .1, Machinery: .1}};
/* the catalogue: where (orbit, surface, either), tier, tonnes, economy, and what else it gives */
const FAC = {
	mining: {name: 'Mining installation', where: 'either', tier: 1, t: 600, econ: 'extraction'},
	/* (0.4.9) at a deposit the ground scan found: feeds its good to the port's market */
	mine: {name: 'Surface mine', where: 'surface', tier: 1, t: 500, econ: 'extraction', deposit: true},
	/* (L4.8) at a ruin surveyed from the ground: the good of the ruins to the port's market */
	dig: {name: 'Excavation', where: 'surface', tier: 1, t: 800, mix: 'dig', econ: 'hightech', econs: {hightech: 0.5, tourism: 0.5}, dig: true},
	refinery: {name: 'Refinery', where: 'orbit', tier: 1, t: 900, econ: 'refinery', needs: b => b.gas || !!b.ring, needsText: 'a gas giant or a ringed world'},
	farm: {name: 'Agriculture', where: 'either', tier: 1, t: 700, econ: 'agriculture', mix: 'farm', needs: (b, w) => w == 'orbit' || b.atmo, needsText: 'air, on the surface'},
	habitat: {name: 'Habitat ring', where: 'orbit', tier: 1, t: 1000, pop: 50000, mix: 'habitat'},
	tourist: {name: 'Tourist installation', where: 'either', tier: 1, t: 800, econ: 'tourism', wealth: 0.1},
	relay: {name: 'Relay beacon', where: 'orbit', tier: 1, t: 400, tech: 0.02},
	smugglers: {name: 'Smugglers\' den', where: 'surface', tier: 1, t: 600, econ: 'contraband', security: -0.2},
	industrial: {name: 'Industrial yard', where: 'orbit', tier: 2, t: 2500, econ: 'industrial', wealth: 0.05},
	research: {name: 'Research station', where: 'either', tier: 2, t: 2000, econ: 'hightech', mix: 'research', tech: 0.15},
	military: {name: 'Military outpost', where: 'orbit', tier: 2, t: 2500, econ: 'military', mix: 'military', security: 0.25},
	settlement: {name: 'Settlement', where: 'surface', tier: 2, t: 3000, pop: 200000, mix: 'habitat'},
	sport: {name: 'Surface port', where: 'surface', tier: 2, t: 6000, pop: 100000, port: true},
	station: {name: 'Station', where: 'orbit', tier: 2, t: 8000, pop: 100000, port: true},
	/* (0.9.98) an asteroid port in a ringed world's ring: where the colony's own port is on the ground, it is the colony's port in
	   space (portOf); it mines its field */
	aport: {name: 'Asteroid port', where: 'orbit', tier: 2, t: 6400, pop: 100000, port: true, econ: 'extraction', geode: true, needs: b => T.geodeWorld(b), needsText: 'a ringed world whose ring of stone or metal can hold one'},
	/* (the owner, 2026-12-25: plan-rifthelm-drydock-sectors.md, Part 8) "Drydocks will only appear in systems with a sufficient
	   population count by default, or as a separately constructed assets by pilots in their colonies. If constructed by players, it
	   will be required to be built either on an existing starport or alongside it simultaneously during initial construction."
	   A colony's drydock: by its port in space, one to a port, no slot of its own. Ordered here once the port stands (canBuild),
	   or with the port's own order (withDrydock). It brings the port's market the big freighters (Part 8, item 3): the colony's
	   trade is `trade` more (tradeLift), whichever way the drydock was built. (Until then it added a little wealth instead, and
	   only when ordered as a facility.) */
	drydock: {name: 'Drydock', where: 'orbit', tier: 2, t: 4000, trade: 0.05, drydock: true},
	city: {name: 'Surface city', where: 'surface', tier: 3, t: 20000, pop: 500000, port: true, wealth: 0.1},
	great: {name: 'Great port', where: 'orbit', tier: 3, t: 25000, pop: 500000, port: true, tech: 0.1},
	/* (0.5.1) a colony's surface port grows where it stands: no slot of its own, on the port's world */
	usettle: {name: 'Grow into a settlement', where: 'surface', tier: 2, t: 3000, mix: 'habitat', upgrade: {from: 'soutpost', to: 'ssettle'}},
	/* (step 3) a settlement into a surface starport: tier 3 (the surface city's 20,000 t and tier 3 points), on a world
	   with room for its 3.8 km site and its heavy landing field 8 km off */
	ustarport: {name: 'Grow into a surface starport', where: 'surface', tier: 3, t: 20000, upgrade: {from: 'ssettle', to: 'sstarport'}}};
/* the goods for a facility: its mix times its tonnage; surface builds on worlds over 1.5 g cost 25% more */
function facGoods(fac, body, where) {
	const F0 = FAC[fac], mix = MIX[F0.mix || 'base'], k = where == 'surface' && body.g > 1.5 ? 1.25 : 1, out = {};
	let sum = 0; for (const g in mix) { out[g] = Math.round(F0.t * mix[g] * k); sum += out[g] }
	return out;
}
/* slots per body */
const surfaceSlots = p => p.gas || p.g >= 2.5 ? 0 : (p.R < 0.8 ? 1 : p.R < 1.5 ? 2 : 3) + (p.atmo && p.water ? 1 : 0);
function slots(star) {
	return G.system(star).planets.map(p => {
		const orbit = p.gas ? Math.min(4, 2 + (p.ring ? 1 : 0) + Math.floor(p.R / 6)) : 1 + Math.floor(p.R / 2) + (p.ring ? 1 : 0);
		return {body: p.name, type: p.type, orbit, surface: surfaceSlots(p), p};
	});
}
/* (0.5.1) a body's slots: a planet's, or a moon's (no orbital slots: its surface only) */
function slotOf(star, body) { const sl = slots(star).find(x => x.body == body); if (sl) return sl; const m = worldOf(star, body); return m ? {body: m.name, type: m.type, orbit: 0, surface: surfaceSlots(m), p: m, moon: true} : null }
/* a colony's slots: the planets', and its port's moon's if it stands on one */
function colonySlots(c, star) { const sl = slots(star); if (!sl.some(x => x.body == c.world)) { const m = slotOf(star, c.world); if (m) sl.push(m) } return sl }
/* what's taken: the primary port (an orbital slot at its world, or a surface one for a port on the ground) and the
   builds (mines and a port's growing take none) */
function used(c, body, where) { return (where == (isGround(c.port) ? 'surface' : 'orbit') && body == c.world ? 1 : 0) + (c.builds || []).filter(b => b.body == body && b.where == where && !FAC[b.fac].deposit && !FAC[b.fac].dig && !FAC[b.fac].upgrade && !FAC[b.fac].drydock).length }
/* ---- (0.4.9) surface mines ---- */
/* a deposit the ground scan marked, into the record: {id: {star, body, res, tons}} (the latest few hundred) */
function noteDeposit(P, starId, body, d) {
	const D = P.deposits = P.deposits || {}; if (D[d.id]) { D[d.id].res = d.res; return }   /* (the scan's word: for two days in 2026-12 a world with lithium or sodium had other deposits named so) */
	D[d.id] = {star: starId, body, res: d.res, tons: d.tons, dir: (d.dir || []).map(v => Math.round(v * 1e6) / 1e6)};
	const ks = Object.keys(D); if (ks.length > COL.mine.keep) for (const k of ks.slice(0, ks.length - COL.mine.keep)) if (!minedBy(P, k)) delete D[k];
}
const minedBy = (P, depId) => { for (const c of list(P)) for (const b of c.builds || []) if (b.dep && b.dep.id == depId && !gone(c)) return {c, b}; return null };
/* the deposits found on a colony's worlds, with no mine yet */
const openDeposits = (P, c) => Object.entries(P.deposits || {}).filter(([id, d]) => d.star == c.id && !minedBy(P, id)).map(([id, d]) => Object.assign({id}, d));
const mineRate = star => COL.mine.rate * ((star.FeH || 0) > 0.1 ? COL.mine.metals : 1);
/* what's left in a mine's deposit on a day */
const mineLeft = (b, star, day) => !b.done ? b.dep.tons : Math.max(0, b.dep.tons - mineRate(star) * Math.max(0, day - b.finished));
/* what a colony's mines feed its port's market, t a day: {good: t} */
function feeds(c, star, day) {
	const out = {};
	for (const b of (c.builds || []).filter(x => x.done && x.dep)) if (mineLeft(b, star, day) > 0) out[b.dep.res] = (out[b.dep.res] || 0) + mineRate(star);
	for (const b of (c.builds || []).filter(x => x.done && x.dig)) out[COL.dig.good] = +((out[COL.dig.good] || 0) + COL.dig.rate).toFixed(2);
	return out;
}
/* ---- (L4.8) excavations and the relic ---- */
/* the ruins of a colony's system, the ones to dig: [{id, star, body, kind, ready (surveyed from the ground), b (the dig there)}] */
function ruins(P, c, star) {
	const St = req('sites.js', 'RiftSites'), X = req('explore.js', 'RiftExplore'); if (!St || !X || !star) return [];
	return St.sitesAt(star, 0, {}).filter(x => x.kind == 'field' || x.kind == 'outlier' || x.kind == 'precursor').map(x => ({id: x.id, star: c.id, body: x.world, kind: x.kind, ready: X.excavated(P, star.id, x), b: digOf(c, x.id)}));
}
const digOf = (c, site) => ((c && c.builds) || []).find(b => b.dig && b.dig.id == site) || null;
const RUIN = {field: 'ruin field', outlier: 'outlying ruin', precursor: 'Precursor site'};
/* those that can be dug now */
const openDigs = (P, c, star) => ruins(P, c, star).filter(x => x.ready && !x.b);
const researches = c => ((c && c.builds) || []).some(b => b.done && b.fac == 'research');
function showRelic(P, c, i) {
	const a = (P.artifacts || [])[i]; if (!a || a.k != 'relic') return {ok: false, why: 'That find has gone.'};
	if (c.stage != 'done' || !researches(c)) return {ok: false, why: 'A relic is shown at a research station: build one first.'};
	if (c.relic) return {ok: false, why: c.star.name + ' shows a relic already.'};
	P.artifacts.splice(i, 1); c.relic = a; return {ok: true, relic: a};
}
function takeRelic(P, c) {
	const Ar = req('artifacts.js', 'RiftArtifacts'); if (!c.relic) return {ok: false, why: 'No relic is shown here.'};
	if (!Ar.add(P, c.relic)) return {ok: false, why: 'Your records have no room for it: at most ' + Ar.ART.max + ' finds.'};
	const a = c.relic; delete c.relic; return {ok: true, relic: a};
}
/* what a relic does for a colony's trade: a tenth more of what its tourism brings */
const relicLift = (c, econ) => c.relic ? 1 + (COL.relic - 1) * ((econ || {}).tourism || 0) : 1;
const t3cost = c => 4 + 2 * (c.builds || []).filter(b => FAC[b.fac].tier == 3).length;
const cost = (c, fac) => FAC[fac].tier == 2 ? {t2: 1} : FAC[fac].tier == 3 ? {t3: t3cost(c)} : {};
/* can this facility go there? {ok, why, goods, cost} */
function canBuild(c, star, fac, body, where, dep, P) {
	const F0 = FAC[fac]; if (!F0) return {ok: false, why: 'No such facility.'};
	if (c.stage != 'done') return {ok: false, why: 'Finish the primary port first.'};
	if (F0.deposit) {
		if (!dep) return {ok: false, why: 'A surface mine goes at a deposit: land on one of ' + c.star.name + '\'s worlds and let the ground scan find one.'};
		if (dep.star != c.id || dep.body != body) return {ok: false, why: 'That deposit isn\'t on ' + body + '.'};
		if (P && minedBy(P, dep.id)) return {ok: false, why: 'That deposit has a mine already.'};
		const sl = slotOf(star, body); if (!sl) return {ok: false, why: 'No such body.'};
		return {ok: true, goods: facGoods(fac, sl.p, 'surface'), cost: {}};
	}
	if (F0.dig) {
		const here = P ? ruins(P, c, star) : [], x = here.find(q => dep && q.id == dep.id);
		if (!here.length) return {ok: false, why: c.star.name + ' has no ruin on ground a ship can land on.'};
		if (!x || !x.ready) return {ok: false, why: here.every(q => q.b) ? 'Every ruin here has its excavation.' : 'An excavation goes at a ruin surveyed from the ground: three of its structures, and its vault open (' + here.filter(q => !q.b).map(q => q.body).join(', ') + ').'};
		if (x.body != body) return {ok: false, why: 'That ruin isn\'t on ' + body + '.'};
		if (x.b) return {ok: false, why: 'That ruin has its excavation.'};
		return {ok: true, goods: facGoods(fac, worldOf(star, body), 'surface'), cost: {}};
	}
	/* (Part 8) a drydock: on an existing starport of the colony's, by it, and only one */
	if (F0.drydock) {
		const sp = spaceBody(c);
		if (!sp) return {ok: false, why: 'A drydock is built on a starport, and this colony has no port in space. Build an asteroid port first.'};
		if (body != sp) return {ok: false, why: 'The drydock stands by the port, at ' + sp + '.'};
		if (hasDrydock(c)) return {ok: false, why: 'This port has its drydock.'};
		if (c.dry == 'with' || (c.builds || []).some(b => !b.done && FAC[b.fac].drydock)) return {ok: false, why: 'The drydock is being built already.'};
		const k = cost(c, fac), pts = c.points || {t2: 0, t3: 0};
		if ((k.t2 || 0) > pts.t2) return {ok: false, why: 'Needs a tier 2 point: build a tier 1 facility first.'};
		return {ok: true, goods: facGoods(fac, worldOf(star, sp) || {}, 'orbit'), cost: k};
	}
	/* (0.5.1) a port growing: the next kind, where it stands, one growth at a time, with room for the bigger site */
	if (F0.upgrade) {
		const U = F0.upgrade, p = worldOf(star, c.world), S = Su();
		if (c.port != U.from) return {ok: false, why: F0.name + ': only a ' + PORTS[U.from].name.toLowerCase() + ' grows into a ' + PORTS[U.to].name.toLowerCase() + '.'};
		if (body != c.world) return {ok: false, why: 'The port grows where it stands, on ' + c.world + '.'};
		if ((c.builds || []).some(b => !b.done && FAC[b.fac].upgrade)) return {ok: false, why: 'The port is growing already.'};
		if (!p || !S || !S.fits(PORTS[U.to].surface, p)) return {ok: false, why: c.world + ' is too small for a ' + PORTS[U.to].name.toLowerCase() + '\'s site.'};
		const k = cost(c, fac), pts = c.points || {t2: 0, t3: 0};
		if ((k.t2 || 0) > pts.t2) return {ok: false, why: 'Needs a tier 2 point: build a tier 1 facility first.'};
		if ((k.t3 || 0) > pts.t3) return {ok: false, why: 'Needs ' + k.t3 + ' tier 3 points (you have ' + pts.t3 + ').'};
		return {ok: true, goods: facGoods(fac, p, 'surface'), cost: k};
	}
	if (F0.where != 'either' && F0.where != where) return {ok: false, why: F0.name + ' goes ' + (F0.where == 'orbit' ? 'in orbit' : 'on the surface') + '.'};
	const sl = slotOf(star, body); if (!sl) return {ok: false, why: 'No such body.'};
	if (used(c, body, where) >= sl[where]) return {ok: false, why: sl[where] ? 'Every ' + where + ' slot at ' + body + ' is taken.' : body + ' has no ' + (where == 'orbit' ? 'orbital' : 'surface') + ' slots.'};
	if (F0.needs && !F0.needs(sl.p, where)) return {ok: false, why: F0.name + ' needs ' + F0.needsText + '.'};
	const k = cost(c, fac), pts = c.points || {t2: 0, t3: 0};
	if ((k.t2 || 0) > pts.t2) return {ok: false, why: 'Needs a tier 2 point: build a tier 1 facility first.'};
	if ((k.t3 || 0) > pts.t3) return {ok: false, why: 'Needs ' + k.t3 + ' tier 3 points (you have ' + pts.t3 + ').'};
	return {ok: true, goods: facGoods(fac, sl.p, where), cost: k};
}
/* (Part 8) the world a colony's port in space is at: its own port's, or its asteroid port's; none for a colony on the ground only */
function spaceBody(c) { if (!isGround(c.port)) return c.stage == 'done' ? c.world : null; const b = (c.builds || []).find(x => x.done && FAC[x.fac] && FAC[x.fac].geode); return b ? b.body : null }
const hasDrydock = c => !!c && (c.dry == 'built' || (c.builds || []).some(b => b.done && FAC[b.fac] && FAC[b.fac].drydock));
/* ...alongside the port, in its first construction: before the port is finished (claimed, or building), for a port in space; the
   drydock's goods are added to the port's own, and both open together (finish). Once only; never for a port on the ground */
function canWithDrydock(c) {
	if (!c || (c.stage != 'claimed' && c.stage != 'building')) return {ok: false, why: c && c.stage == 'done' ? 'The port stands: order the drydock as a facility.' : 'No port is being built.'};
	if (isGround(c.port)) return {ok: false, why: 'A drydock is built by a port in space: this colony\'s port is on the ground.'};
	if (c.dry) return {ok: false, why: 'The drydock is in the order already.'};
	return {ok: true, goods: facGoods('drydock', {}, 'orbit')};
}
function withDrydock(c) {
	const ck = canWithDrydock(c); if (!ck.ok) return ck;
	for (const g in ck.goods) c.need[g] = (c.need[g] || 0) + ck.goods[g];
	c.dry = 'with'; return {ok: true, goods: ck.goods};
}
function startBuild(c, star, fac, body, where, day, dep, P) {
	const ck = canBuild(c, star, fac, body, where, dep, P); if (!ck.ok) return ck;
	c.points.t2 -= ck.cost.t2 || 0; c.points.t3 -= ck.cost.t3 || 0;
	const b = {id: 'b' + (c.builds.length + 1) + '-' + fac, fac, body, where, need: ck.goods, got: {}, done: false, started: Math.floor(day)};
	if (FAC[fac].deposit) b.dep = {id: dep.id, res: dep.res, tons: dep.tons, dir: dep.dir};
	if (FAC[fac].dig) b.dig = {id: dep.id, kind: dep.kind};
	c.builds.push(b);
	return {ok: true, build: b};
}
function finishBuild(c, b, day) {
	if (b.done || Object.keys(left(b)).length) return false;
	b.done = true; b.finished = Math.floor(day);
	if (FAC[b.fac].upgrade) { c.port = FAC[b.fac].upgrade.to; c.grown = Math.floor(day) }
	const tier = FAC[b.fac].tier; if (tier == 1) c.points.t2 += 1; else if (tier == 2) c.points.t3 += 1;
	return true;
}
/* hand over goods to the colony's builds, in order (docked at its own port) */
function deliverBuilds(P, c, day) {
	const gave = {}, done = [];
	for (const b of (c.builds || []).filter(x => !x.done)) {
		for (const [g, t] of Object.entries(left(b))) {
			const n = Math.min(t, P.cargo[g] || 0); if (!n) continue;
			P.cargo[g] -= n; if (!P.cargo[g]) { delete P.cargo[g]; delete P.cost[g] }
			b.got[g] = (b.got[g] || 0) + n; gave[g] = (gave[g] || 0) + n;
		}
		if (finishBuild(c, b, day)) done.push(b);
	}
	return {gave, done};
}
/* ---- links and the economy ---- */
const ECONS = ['extraction', 'refinery', 'agriculture', 'industrial', 'hightech', 'military', 'tourism', 'contraband'];
function boost(econ, p, star) {
	let k = 1;
	if (p.ring && (econ == 'refinery' || econ == 'extraction')) k *= 1.3;
	if (p.alive) k *= econ == 'agriculture' || econ == 'tourism' ? 1.4 : econ == 'industrial' ? 0.8 : 1;
	if (p.water && econ == 'agriculture') k *= 1.2;
	if (p.ruins && econ == 'hightech') k *= 1.5;
	if ((star.FeH || 0) > 0.1 && econ == 'extraction') k *= 1.2;
	if (/dwarf|neutron/.test(star.kind || '')) k *= econ == 'hightech' ? 1.2 : econ == 'agriculture' ? 0.6 : 1;
	return k;
}
/* the port's economy: strong links from its own world, weak (5%) from elsewhere; shares that add to 1 (or {} with
   nothing built) */
function economy(c, star) {
	const by = {}, bodies = Object.fromEntries(worldsOf(star).map(p => [p.name, p]));
	for (const b of (c.builds || []).filter(x => x.done)) {
		const F0 = FAC[b.fac]; for (const [e, k] of Object.entries(F0.econs || (F0.econ ? {[F0.econ]: 1} : {}))) by[e] = (by[e] || 0) + k * (b.body == c.world ? 1 : 0.05) * boost(e, bodies[b.body] || {}, star);
	}
	if (c.relic && by.tourism) by.tourism *= COL.relic;   /* (L4.8) */
	const sum = Object.values(by).reduce((t, v) => t + v, 0);
	return sum ? Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v / sum])) : {};
}
/* population cap: the best world, the habitats and ports */
function popCap(c, star) {
	const best = G.system(star).planets.reduce((m, p) => Math.max(m, p.alive ? 5e6 : p.atmo && p.esi >= 0.8 ? 1e6 : p.atmo ? 2e5 : 2e4), 0);
	const extra = (c.builds || []).filter(b => b.done).reduce((t, b) => t + (FAC[b.fac].pop || 0), 0);
	return best + extra + ({outpost: 0, station: 100000, great: 500000, base: 5000, soutpost: 0, ssettle: 100000, sstarport: 500000}[c.port] || 0);
}
/* ---- part 3 helpers ---- */
/* haulers raided on the way: by the space the colony is in; none past a military outpost there */
function raided(c, h) {
	if ((c.builds || []).some(b => b.done && b.fac == 'military') || PORTS[c.port].base) return false;
	const cl = claimOf(c.star), p = cl.owner ? COL.raid.claimed : COL.raid.unclaimed;
	return G.rng(G.hashStr('raid:' + c.id + ':' + h.good + ':' + h.eta + ':' + h.tons))() < p;
}
/* a colony's scrip: a code from its star, and a rate pegged to the SU at first, floating with its wealth */
function scripCode(star) { const h = G.hashStr('scrip:' + star.id), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; return 'X' + A[h % 24] + A[Math.floor(h / 24) % 24] }
function scripRate(c, star) {
	return day => { const st = stats(c, star), r = G.rng(G.hashStr('scripfx:' + c.id)); let L = (0.5 - st.wealth) * COL.scrip.drift;
		for (let k = 0; k < 2; k++) { const Pd = 120 + r() * 240, A = 0.02 + r() * 0.04, ph = r() * 6.283; L += A * Math.sin(6.283 * (day - (c.opens || 0)) / Pd + ph) }
		return Math.exp(L) };
}
/* tell the economy about the player's colonies' scrips (on load, and when one is claimed) */
function registerScrips(P) { for (const c of list(P)) if (c.independent && c.scrip) { const s = starOf(c); if (s) E.registerScrip(c.scrip, scripRate(c, s)) } }
/* carriers: the small factions' fleet carriers that will rent to you (not against you, not on the move) */
function carriers(P, day) {
	return F.minors().filter(m => m.carrier && m.carrier.class == 'fleet carrier' && (P.rep[m.id] || 0) >= 0 && !F.whereIs(m, day).moving).map(m => ({id: m.id, name: m.carrier.name, faction: m.name, hold: m.carrier.hangar}));
}
const rented = (c, day) => c.carrier && day <= c.carrier.until ? c.carrier : null;
function rent(P, c, minorId, day, currency) {
	if (c.stage != 'building' && !(c.builds || []).some(b => !b.done)) return {ok: false, why: 'Rent a carrier while something is being built.'};
	if (rented(c, day)) return {ok: false, why: 'A carrier is already there until day ' + c.carrier.until + '.'};
	const m = carriers(P, day).find(x => x.id == minorId); if (!m) return {ok: false, why: 'That carrier isn\'t for hire.'};
	const code = currency || 'SU', fee = Math.round(COL.rent.fee * (code == 'SU' ? 1 : E.rate(code, day)));
	const Tr = req('trade.js', 'RiftTrade'), r = Tr.pay(P, fee, code, day); if (!r.ok) return {ok: false, why: 'The season\'s rent is ' + fee.toLocaleString('en') + ' ' + code + '.'};
	c.carrier = {id: m.id, name: m.name, until: Math.floor(day) + COL.seasonDays};
	return {ok: true, carrier: c.carrier, fee, code};
}
/* (0.9.46) the colony's ground defences in the season to the day (world.defence's records for it), and what they did to
   its security */
const defencesOf = (c, defence, day) => (Array.isArray(defence) ? defence : []).filter(e => e && e.col == c.id && (day == null || (e.day <= day && e.day > day - COL.seasonDays)));
function groundSecurity(c, defence, day) { const k = defencesOf(c, defence, day).reduce((t, e) => t + (e.won ? 1 : -1), 0) * COL.ground.each; return Math.max(-COL.ground.most, Math.min(COL.ground.most, k)) }
/* the treasury, in SU: what the seasons put in, less what the ground defences were paid from it */
function treasury(c, defence) { return Math.max(0, Math.round((c.treas == null ? COL.treasury.seed : c.treas) - (Array.isArray(defence) ? defence : []).filter(e => e && e.col == c.id).reduce((t, e) => t + (e.su > 0 ? e.su : 0), 0))) }
function stats(c, star, defence, day) {
	const done = (c.builds || []).filter(b => b.done).map(b => FAC[b.fac]), add = k => done.reduce((t, f) => t + (f[k] || 0), 0), cl = v => Math.max(0, Math.min(1, v));
	return {security: cl(0.35 + (defence ? groundSecurity(c, defence, day) : 0) + add('security') + 0.1 * ((PORT_TIER[c.port] || 1) - 1) + (c.independent ? COL.indep.security : 0) + (PORTS[c.port].base ? 0.25 : 0)), wealth: cl(0.3 + add('wealth') + 0.02 * done.length), tech: cl(0.3 + add('tech') + 0.1 * (PORT_TIER[c.port] - 1)),
		cap: popCap(c, star), econ: economy(c, star), facilities: done.length, lift: tradeLift(c)};
}
/* a season's trade, in SU, and the architect's share (5-10% by wealth). With its drydock the port takes the Large and X-Large
   freighters: 5% more trade (plan-rifthelm-drydock-sectors.md, Part 8, item 3; a starting value) */
const tradeLift = c => hasDrydock(c) ? 1 + FAC.drydock.trade : 1;
const tradeOf = (c, st) => ((c.pop || 0) * 2 + 5000 * (1 + st.facilities)) * tradeLift(c) * relicLift(c, st.econ);
function payment(c, star) { const st = stats(c, star), trade = tradeOf(c, st), sh = c.independent ? COL.indep.share : [0.05, 0.10]; return Math.round(trade * (sh[0] + (sh[1] - sh[0]) * st.wealth)) }
/* the days since the last turn: population grows towards its cap (about 30% of the gap a season); each full season
   since opening pays the architect */
function grow(P, c, day) {
	const out = [], star = starOf(c); if (!star) return out;
	const days = Math.max(0, Math.floor(day) - (c.last == null ? c.opens : c.last)); c.last = Math.floor(day);
	/* (the Ultra worlds plan, Part 9 item 8) in a system with a Wasteland world people come at half the pace */
	if (days) { const cap = popCap(c, star), pace = G.wasteland(star) ? COL.wastelandPace : 1; c.pop = Math.round(cap - (cap - (c.pop || 0)) * Math.pow(0.7, days * pace / COL.seasonDays)) }
	while (day - c.paid >= COL.seasonDays && c.stage == 'done') {
		c.paid += COL.seasonDays;
		const st = stats(c, star, P.defence, c.paid);
		/* (0.9.46) the season's share of its trade into the treasury */
		c.treas = Math.round((c.treas == null ? COL.treasury.seed : c.treas) + tradeOf(c, st) * (c.independent ? COL.treasury.indep : COL.treasury.share));
		/* a forward base: its side's war effort while it holds; lost if the enemy takes the system */
		if (PORTS[c.port].base) {
			const h = F.contestedHolder(c.star.at, c.paid, P.warEvents);
			if (h.holder && h.holder != c.sponsor) { c.stage = 'lost'; out.push({text: 'The ' + short(h.holder) + ' has taken ' + c.star.name + ': your forward base is lost', ok: false}); break }
			if (h.holder == c.sponsor && c.war) { P.warEvents.push({war: c.war, system: c.key || h.key, side: c.sponsor, effort: COL.baseEffort * (h.supplied ? 1.1 : 1), day: c.paid}); out.push({text: 'Your forward base at ' + c.star.name + ' holds the line', ok: true}) }
		}
		/* an independent colony: no protection; low security two seasons running and a syndicate takes over */
		if (c.independent) {
			c.low = st.security < 0.3 ? (c.low || 0) + 1 : 0;
			if (c.low >= COL.takeover) { c.stage = 'lost'; out.push({text: 'A syndicate has taken over ' + c.star.name + '. The colony is lost.', ok: false}); break }
			if (c.low) out.push({text: c.star.name + '\'s security is low: build a military outpost or a bigger port, or a syndicate will move in', ok: false});
		}
		const su = payment(c, star), code = c.independent ? c.scrip : F.byId(c.sponsor).currency.code, amount = su * E.rate(code, c.paid) * Ca.rewardK(P);   /* (0.5.6: the pilot's reward multiplier) */
		P.wallet[code] = (P.wallet[code] || 0) + amount;
		out.push({text: c.star.name + ' pays its architect: ' + Math.round(amount).toLocaleString('en') + ' ' + code + ' for the season', ok: true});
	}
	return out;
}
const STARS = new Map();
function starOf(c) {
	if (STARS.has(c.id)) return STARS.get(c.id);
	const p = c.star.at, s = G.starsNear(p[0], p[1], p[2], 0.05).find(x => x.id == c.id) || T.starAt(c.id, p);
	STARS.set(c.id, s); return s;
}

const RiftColonies = {RUIN, ruins, digOf, openDigs, researches, showRelic, takeRelic, relicLift, tradeLift, buildDays, haulRoom, CLAIM_FEE, spaceBody, hasDrydock, canWithDrydock, withDrydock, treasury, groundSecurity, defencesOf, tradeOf, othersAt, worldColonyAt, siteMap, isGround, worldsOf, worldOf, groundWorlds, groundSite, portGoods, groundPorts, slotOf, colonySlots, GROUND, noteDeposit, minedBy, openDeposits, mineRate, mineLeft, feeds, raided, scripCode, registerScrips, carriers, rent, rented, FAC, MIX, ECONS, slots, used, canBuild, startBuild, deliverBuilds, finishBuild, economy, boost, popCap, stats, payment, grow, facGoods, t3cost, PORT_TIER, starOf,PORTS, COL, portWorld, budget, colonyAt, canClaim, candidates, claim, beacon, left, progress, deliver, haulQuote, postHaul, turn, portOf, open};
if (isNode) module.exports = RiftColonies; else root.RiftColonies = RiftColonies;
})(typeof window != 'undefined' ? window : this);
