/* ===== Rifthelm: travel between stars (docs/plan-rifthelm.md, "Three scales of travel", M2).
   - Jumps: star to star within the ship's range (ships.js: jump, pc). Fuel is a tank: a full-range jump burns a
     quarter of it, a shorter one less (by the square of the distance), so short hops are cheap.
   - Misjumps: where stars crowd, the drive can lock onto the wrong one: the chance rises with the number of stars
     near the target (the core is hard to navigate; the outskirts never misjump).
   - Ports: a power's capital has a Halo; its other systems with a living world a Lantern; most others with planets
     a Trefoil; contested systems a Trefoil (a forward base) under today's holder; unclaimed space has none.
   - Lanes: each power keeps relay beacons through its own space (its capital and hubs about 8 pc apart, never in
     contested space, so fronts cut them); a lane jump links two beacons up to 16 pc apart, the power's own or an
     ally's. Enemies' lanes are closed to you. Between the six clusters, old relay chains (the long lanes) make
     jumps of about 100 pc, open to all.
   - Routes: plotted by hops of best progress (fast even where stars crowd), and through the lanes when that takes
     fewer jumps. (The owner, 2026-12-25) Or plotted for the least fuel: a jump's fuel goes by the square of its length
     (a parabola), so a trip of more, shorter jumps burns less in all; such a route takes hops of about two fifths of
     the range, each chosen for the least fuel for the way it makes, and the lanes when they burn less.
     dry(): the leg of a route before which the tanks will be too low to go on (the map draws the rest perforated).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const G = isNode ? require('./galaxy.js') : root.RiftGalaxy, F = isNode ? require('./factions.js') : root.RiftFactions;
const Su = () => isNode ? require('./surface.js') : root.RiftSurface;
const Sc = () => isNode ? require('./scene.js') : root.RiftScene, Mi = () => isNode ? require('./mining.js') : root.RiftMining;   /* (0.9.98) */
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const at = s => s.at || [s.x, s.y, s.z];
/* (0.2.0: hubs, lanes and relays drawn in with the great powers' smaller claims, about a third as wide) */
const TRAVEL = {fullJump: 0.25, laneCost: 0.08, laneMax: 16, hubSpacing: 8, longStep: 30, misjumpK: 0.1, misjumpR: 0.05, jumpDays: 2 / 24, laneDays: 1 / 24,   /* (2026-12-26: a jump two hours and a lane one, where they were a day and half a day: CLOCK below) */
	
	econ: {step: 0.4, last: 1.25, least: 0.3}};   /* a least-fuel route's hops: of the range; the last one up to this many steps; none making less way than this of a step */

/* ---------- fuel ---------- */
const jumpCost = (d, range) => TRAVEL.fullJump * Math.pow(Math.min(1, d / Math.max(1e-6, range)), 2);
/* ---------- finding stars ---------- */
/* the star with this id at (about) this place */
/* (either galaxy: the id says which) */
function starAt(id, p) { return G.lookup(id, p) }
/* a star near p (the nearest, or the nearest that passes ok) */
function starNear(p, ok) { const list = G.nearestStars(p, 24); return list.find(s => !ok || ok(s)) || list[0] || null }
const hasPlanets = s => G.system(s).planets.length > 0;

/* ---------- misjumps ---------- */
/* the chance of locking onto the wrong star: from the stars expected within 0.05 pc of the target */
/* (M6.1, docs/plan-rifthelm-core.md) k: what a chart leaves of it (core.js misjumpK: a quarter for a Core system in a
   chart pack the pilot holds; 1 when not given) */
function misjumpChance(target, k) {
	const n = G.numberDensity(...at(target)), lam = n * 4 / 3 * Math.PI * Math.pow(TRAVEL.misjumpR, 3);
	return (1 - Math.exp(-TRAVEL.misjumpK * lam)) * (k == null ? 1 : k);
}
/* where a jump to target lands, from a random number: the target, or (by the chance above) a neighbour of it */
function arrival(target, rnd, k) {
	if (rnd >= misjumpChance(target, k)) return {star: target, misjump: false};
	const p = at(target), near = G.starsNear(p[0], p[1], p[2], 0.3).filter(s => s.id != target.id);
	return near.length ? {star: near[Math.floor((rnd * 7919) % 1 * near.length)], misjump: true} : {star: target, misjump: false};
}

/* ---------- who holds a system, and its port ---------- */
function ownerOf(star, day) {
	if (star.rift || star.heart) return {owner: null, contested: false};   /* no power holds the Maw, or anything in the Rift */
	const c = F.claimAt(at(star));
	if (c.owner) return {owner: c.owner, contested: false};
	if (c.contested) { const h = F.contestedHolder(at(star), day || 0); return {owner: h.holder, contested: true, war: h.war} }
	return {owner: null, contested: false};
}
/* the port at a star, if any: {cls, world (planet name), owner, capital} */
/* ---------- the ports at a star (landing L2.1) ----------
   A list: the space port first (if any), then the surface ports (from L2.2). Each has an id: 'orbital', or
   'surface:<world>:<kind>'. portFor stays "the space port", for the callers that mean that. space: a port that
   stands in for portFor's (the player's finished colony's, colonies.js portOf, or the home capital's).
   Surface ports (L2.2, surface.js ports): by the space port's class; with none above, now and then a lone outpost
   or mining camp (lone: true; the map shows it once found). They're held by the space port's holder, or the
   system's; with neither, independent (free traders). A colony's system gets none yet (its own come with L2.6) */
const ORBITAL = 'orbital';
const PORT_ID = /^(orbital|surface:[^:]+:[a-z]+)$/;
function portsAt(star, day, space) {
	const sp = space || portFor(star, day), out = sp ? [Object.assign({}, sp, {id: ORBITAL})] : [];
	/* (the Ultra worlds plan, Part 9, item 5) a port in a Wasteland system knows it (waste): what its yard and outfitter stock */
	if (sp && G.wasteland(star)) out[0].waste = true;
	if (sp && sp.colony) return out;
	const S = Su(); if (!S) return out;
	const own = sp ? null : ownerOf(star, day), holder = sp ? sp.owner || null : own.contested ? null : own.owner || null;
	for (const q of S.ports(star, sp && !sp.woken && sp.cls)) out.push(Object.assign({}, q, {surface: true, name: q.world + ' ' + S.KIND[q.kind].name, cls: S.KIND[q.kind].tier, owner: holder, independent: !holder}, G.wasteland(star) ? {waste: true} : null));
	return out;
}
/* a port in a list by its id (null if it isn't there) */
const portById = (ports, id) => (ports || []).find(p => p.id == (id || ORBITAL)) || null;
function portFor(star, day) {
	/* a capital needs no look at the claims (which are slow to set up the first time) */
	if (star.rift || WOKEN.has(star.id)) return anchorage(star);
	const cap = F.majors().find(m => m.star.id == star.id);
	if (cap) return {cls: 'halo', world: cap.home.name, owner: cap.id, capital: true, contested: false};
	const o = ownerOf(star, day);
	if (!o.owner) return null;
	const m = F.byId(o.owner);
	const pl = G.system(star).planets;
	if (!pl.length) return null;
	const living = pl.find(p => p.life || p.alive);
	if (living && !o.contested) return {cls: 'lantern', world: living.name, owner: m.id, capital: false, contested: false};
	/* most other systems with planets keep a small outpost; a few have none */
	if (G.rng(G.hashStr('port:' + star.id))() < (o.contested ? 0.9 : 0.6)) {
		/* (0.9.98) where the system has an asteroid field that can hold one, the small port is, two times in five, an
		   asteroid port in it instead (never on a front: those are thrown up in a hurry) */
		const as = !o.contested && G.rng(G.hashStr('geode:' + star.id))() < GEODE_SHARE ? asteroidSite(star) : null;
		if (as) return {cls: 'geode', world: as.world, field: as.field, owner: m.id, capital: false, contested: false};
		return {cls: 'trefoil', world: pl[pl.length - 1].name, owner: m.id, capital: false, contested: o.contested};
	}
	return null;
}
/* (0.9.98) the asteroid field of a system that can hold an asteroid port: a ringed world's ring of stone or metal with a
   band clear of the world's hold (scene.js geodeWorld), the first such; failing that, its first belt. {field: 'ring' or
   the belt's id, world: the ringed world, or for a belt the system's outermost (what its market is reckoned by)}, or null */
const GEODE_SHARE = 0.4;
function asteroidSite(star) {
	const pl = G.system(star).planets, S0 = Sc(), M0 = Mi();
	const w = S0 && S0.geodeWorld ? pl.find(p => S0.geodeWorld(p)) : null;
	if (w) return {field: 'ring', world: w.name};
	if (M0 && pl.length && M0.beltNames(star).length) return {field: 'belt:' + star.id + ':0', world: pl[pl.length - 1].name};
	return null;
}
const ringWorlds = star => { const S0 = Sc(); return S0 && S0.geodeWorld ? G.system(star).planets.filter(p => S0.geodeWorld(p)) : [] };

/* the Rift has no powers' ports. Its only havens (0.2.0) are the Precursors' anchorages, old automated docks that
   still give fuel and repairs and trade (in standard units) with whoever comes, independent of every power: one at
   the Maw, the way home, and about 1,600 more spread loosely through the Rift's whole volume (not drawn by its
   stars, which crowd the middle). The Rift is cut into 20-pc cubes; a cube inside it holds a haven by a seeded draw
   (sized for 1,600 in all), on the star with planets nearest a seeded point in the cube's middle 60% (so two are
   always 8 pc or more apart). A cube's haven is found only when a star in it is asked about. Any other haven there
   is a player's own (an independent colony, colonies.js). */
const HAVENS = {count: 1600, cube: 20, inner: 0.6};
const CUBES = (() => {   /* the cubes whose middle is inside the Rift */
	const Rm = G.GAL.rMax * G.RIFT_SCALE, ax = G.GAL.axes, L = HAVENS.cube, n = Math.ceil(Rm / L) + 1, out = [];
	for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) for (let k = -n; k < n; k++) {
		const c = [(i + 0.5) * L, (j + 0.5) * L, (k + 0.5) * L];
		if ((c[0] / ax[0]) ** 2 + (c[1] / ax[1]) ** 2 + (c[2] / ax[2]) ** 2 <= Rm * Rm) out.push([i, j, k]);
	}
	return out;
})();
const HAVEN_P = Math.min(1, HAVENS.count / CUBES.length), CUBE_HAVEN = new Map();
function cubeHaven(i, j, k) {
	const key = i + ',' + j + ',' + k; if (CUBE_HAVEN.has(key)) return CUBE_HAVEN.get(key);
	const L = HAVENS.cube, ax = G.GAL.axes, Rm = G.GAL.rMax * G.RIFT_SCALE, r = G.rng(G.hashStr('rift haven:' + key)), c = [(i + 0.5) * L, (j + 0.5) * L, (k + 0.5) * L];
	let id = null;
	if ((c[0] / ax[0]) ** 2 + (c[1] / ax[1]) ** 2 + (c[2] / ax[2]) ** 2 <= Rm * Rm && r() < HAVEN_P) {
		const p = c.map(v => v + (r() - 0.5) * HAVENS.inner * L), lo = c.map(v => v - HAVENS.inner * L / 2), hi = c.map(v => v + HAVENS.inner * L / 2);
		const inside = x => at(x).every((v, q) => v >= lo[q] && v <= hi[q]);
		const s = G.inRealm('rift', () => starNear(p, x => x.kind == 'star' && !x.heart && inside(x) && hasPlanets(x)));
		if (s && !s.heart && inside(s) && hasPlanets(s)) id = s.id;
	}
	CUBE_HAVEN.set(key, id);
	return id;
}
const cubeOf = p => p.map(v => Math.floor(v / HAVENS.cube));
/* every haven but the Maw's (all 1,600: slow, for maps and tests) */
function havens() { const out = new Set(); for (const [i, j, k] of CUBES) { const id = cubeHaven(i, j, k); if (id) out.add(id) } return out }
/* (L4.5) the havens within r pc of a place in the Rift, nearest first: [{star, d}] (cube by cube, never star by star) */
function havensNear(p, r) {
	const L = HAVENS.cube, lo = p.map(v => Math.floor((v - r) / L)), hi = p.map(v => Math.floor((v + r) / L)), out = [];
	for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) {
		const id = cubeHaven(i, j, k); if (!id) continue;
		const st = G.inRealm('rift', () => G.lookup(id, null)); if (!st) continue;
		const q = at(st), d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (d <= r) out.push({star: st, d});
	}
	return out.sort((a, b) => a.d - b.d);
}
/* (kept for older callers: the share of Rift systems with an anchorage) */
const ANCHORAGE = HAVENS.count / 2e6;
/* (M6.5, docs/plan-rifthelm-core.md) the anchorages this pilot's story has woken in the Core, on this side of the Maw: their stars'
   ids, set by the game from the story (story.js w). A lone outpost on the ground there stays as it was */
const WOKEN = new Set();
function wakened(ids) { if (ids) { WOKEN.clear(); for (const id of ids) WOKEN.add(id) } return WOKEN }
function anchorage(star) {
	if (!star.rift && WOKEN.has(star.id)) { const pl = G.system(star).planets; return pl.length ? {cls: 'trefoil', world: pl[pl.length - 1].name, owner: null, capital: false, contested: false, anchorage: true, woken: true} : null }
	if (star.heart) return star.rift ? {cls: 'trefoil', world: null, owner: null, capital: false, contested: false, anchorage: true, maw: true} : null;
	if (!star.rift) return null;
	const [i, j, k] = cubeOf(at(star)); if (cubeHaven(i, j, k) != star.id) return null;
	const pl = G.system(star).planets; if (!pl.length) return null;
	return {cls: 'trefoil', world: pl[pl.length - 1].name, owner: null, capital: false, contested: false, anchorage: true};
}
/* ---------- lanes ---------- */
let LANES = null;
/* every power's beacons (capital, then hubs on shells 8 pc apart through its own space), and the long lanes */
function lanes() { return LANES || G.normal(lanes0) }
function lanes0() {
	const nodes = [], edges = [], M = F.majors();
	const add = n => { n.i = nodes.length; nodes.push(n); return n };
	const byPower = {};
	for (const m of M) {
		const hubs = byPower[m.id] = [add({kind: 'capital', power: m.id, star: m.star, at: at(m.star)})], r = G.rng(G.hashStr('lanes:' + m.id));
		for (let k = 1; k * TRAVEL.hubSpacing < 0.92 * m.claim; k++) {
			const R = k * TRAVEL.hubSpacing, n = Math.max(4, Math.round(4 * Math.PI * R * R / (TRAVEL.hubSpacing * TRAVEL.hubSpacing) * 0.55));
			for (let j = 0; j < n; j++) {
				/* a Fibonacci sphere, turned at random */
				const z = 1 - 2 * (j + 0.5) / n, rr = Math.sqrt(1 - z * z), ph = j * 2.39996 + r() * 6.283, p = [m.at[0] + R * rr * Math.cos(ph), m.at[1] + R * rr * Math.sin(ph), m.at[2] + R * z];
				if (F.claimAt(p).owner != m.id) continue;
				const s = starNear(p, x => F.claimAt(at(x)).owner == m.id && hasPlanets(x));
				if (s && F.claimAt(at(s)).owner == m.id && !hubs.some(h => h.star.id == s.id)) hubs.push(add({kind: 'hub', power: m.id, star: s, at: at(s)}));
			}
		}
	}
	/* power lanes: beacons up to 16 pc apart, of one power or of two allies */
	for (const a of nodes) for (const b of nodes) {
		if (b.i <= a.i) continue;
		const d = dist(a.at, b.at); if (d > TRAVEL.laneMax) continue;
		if (a.power == b.power || F.relation(a.power, b.power) > 0) edges.push({a: a.i, b: b.i, d, kind: 'lane', powers: [a.power, b.power]});
	}
	/* the long lanes: a relay chain between each pair of clusters, from the facing capitals, a relay about every
	   100 pc on the nearest star */
	const K = G.clusters(), chains = [];
	for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) {
		const A = M.filter(m => m.cluster == K[i].id), B = M.filter(m => m.cluster == K[j].id);
		let best = null; for (const a of A) for (const b of B) { const d = dist(a.at, b.at); if (!best || d < best.d) best = {a, b, d} }
		const n = Math.ceil(best.d / TRAVEL.longStep), start = byPower[best.a.id][0], end = byPower[best.b.id][0], chain = [start.i];
		for (let k = 1; k < n; k++) {
			const p = best.a.at.map((v, q) => v + (best.b.at[q] - v) * k / n), s = starNear(p);
			chain.push(add({kind: 'relay', star: s, at: at(s), chain: chains.length}).i);
		}
		chain.push(end.i);
		for (let k = 1; k < chain.length; k++) edges.push({a: chain[k - 1], b: chain[k], d: dist(nodes[chain[k - 1]].at, nodes[chain[k]].at), kind: 'long'});
		chains.push({from: K[i].id, to: K[j].id, nodes: chain, length: best.d});
	}
	const adj = nodes.map(() => []);
	edges.forEach((e, k) => { adj[e.a].push(k); adj[e.b].push(k) });
	return (LANES = {nodes, edges, adj, chains, byPower});
}
/* is a lane open to a pilot of this origin power: long lanes always; power lanes unless one end is an enemy's */
const laneOpen = (e, origin) => e.kind == 'long' || !origin || e.powers.every(p => p == origin || F.relation(origin, p) >= 0);

/* ---------- routes ---------- */
/* hops of best progress from a star towards a point, each within range: rather than every star in range (tens of
   thousands in the Glow), look in a small ball at the far edge of the range towards the target */
function hopsToward(from, toP, range, maxHops, finalStar, econ) {
	const out = []; let cur = from; const E = TRAVEL.econ, step = range * E.step;
	for (let h = 0; h < (maxHops || 400) * (econ ? 4 : 1); h++) {
		const p = at(cur), d = dist(p, toP);
		/* for the least fuel: the hop, about a step long, that burns the least for the way it makes (its length squared over
		   its progress); where no star serves, a hop of best progress as below */
		if (econ && !(finalStar ? d <= Math.min(range, step * E.last) : d <= range * 0.5)) {
			const u = toP.map((v, i) => (v - p[i]) / d), n = G.numberDensity(...p) + 1e-9; let best = null;
			for (const reach of [0.8, 0.55]) {
				const r = Math.min(step * 0.45, Math.max(0.05, Math.cbrt(40 / (n * 4.19)))), c = p.map((v, i) => v + u[i] * step * reach);
				for (const s of G.starsNear(c[0], c[1], c[2], r)) { const ds = dist(at(s), p); if (s.id == cur.id || ds > range) continue; const way = d - dist(at(s), toP); if (way < step * E.least) continue; const k = ds * ds / way; if (!best || k < best.k) best = {s, k, d: ds} }
				if (best) break;
			}
			/* sparse space: everything in range is few enough to weigh */
			if (!best && n * 4.19 * range * range * range < 20000) for (const s of G.starsNear(p[0], p[1], p[2], range)) { if (s.id == cur.id) continue; const way = d - dist(at(s), toP); if (way < step * E.least) continue; const k = s.d * s.d / way; if (!best || k < best.k) best = {s, k, d: s.d} }
			if (best) { out.push({kind: 'jump', star: best.s, d: best.d}); cur = best.s; continue }
		}
		if (finalStar && d <= range) { out.push({kind: 'jump', star: finalStar, d}); return {hops: out, ok: true} }
		if (!finalStar && d <= range * 0.5) return {hops: out, ok: true};
		const u = toP.map((v, i) => (v - p[i]) / d), n = G.numberDensity(...p) + 1e-9;
		let best = null;
		for (const reach of [0.92, 0.75, 0.55]) {
			const r = Math.min(range * 0.3, Math.max(0.05, Math.cbrt(40 / (n * 4.19)))), c = p.map((v, i) => v + u[i] * range * reach);
			for (const s of G.starsNear(c[0], c[1], c[2], r)) { const ds = dist(at(s), p); if (s.id == cur.id || ds > range) continue; const left = dist(at(s), toP); if (!best || left < best.left) best = {s, left, d: ds} }
			if (best) break;
		}
		/* sparse space: the balls can come up empty, but then everything in range is few enough to check */
		if (!best && n * 4.19 * range * range * range < 20000) for (const s of G.starsNear(p[0], p[1], p[2], range)) { if (s.id == cur.id) continue; const left = dist(at(s), toP); if (!best || left < best.left) best = {s, left, d: s.d} }
		if (!best || best.left >= d - 1e-9) return {hops: out, ok: false, stuck: cur};
		out.push({kind: 'jump', star: best.s, d: best.d}); cur = best.s;
	}
	return {hops: out, ok: false};
}
/* the fewest lane jumps between two beacons, through lanes open to this origin (Dijkstra on jump count, then length) */
function lanePath(a, b, origin) {
	const L = lanes(), N = L.nodes.length, cost = new Array(N).fill(Infinity), prev = new Array(N).fill(-1), done = new Uint8Array(N);
	cost[a] = 0;
	for (;;) {
		let u = -1, c = Infinity; for (let i = 0; i < N; i++) if (!done[i] && cost[i] < c) { c = cost[i]; u = i }
		if (u < 0 || u == b) break; done[u] = 1;
		for (const k of L.adj[u]) { const e = L.edges[k]; if (!laneOpen(e, origin)) continue; const v = e.a == u ? e.b : e.a, nc = c + 1 + e.d * 1e-4; if (nc < cost[v]) { cost[v] = nc; prev[v] = u } }
	}
	if (!isFinite(cost[b])) return null;
	const path = []; for (let v = b; v != a; v = prev[v]) path.unshift(v);
	return path;
}
/* the open beacon nearest a point */
function nearestBeacon(p, origin) {
	let best = null;
	for (const n of lanes().nodes) { if (n.power && origin && F.relation(origin, n.power) < 0) continue; const d = dist(n.at, p); if (!best || d < best.d) best = {n, d} }
	return best;
}
/* a route from one star to another for a ship with this range; origin closes enemy lanes. Returns
   {legs: [{kind: 'jump'|'lane'|'long', star, d}], jumps, fuel, ok} */
/* (a wormhole's crossing and a phase lane burn nothing; a leg that carries its own range, l.r, is costed by it: a jump in the Rift) */
const legCost = (l, range) => l.kind == 'jump' ? jumpCost(l.d, l.r || range) : l.kind == 'cross' || l.kind == 'phase' ? 0 : TRAVEL.laneCost, fuelOf = (legs, range) => legs.reduce((t, l) => t + legCost(l, range), 0);
/* (by: 'jumps', the fewest jumps, or 'fuel', the least fuel) */
function route(from, to, range, origin, by) {
	const econ = by == 'fuel', tp = at(to), direct = hopsToward(from, tp, range, 400, to, econ);
	let best = direct.ok ? direct.hops : null;
	/* through the lanes: to the beacon nearest us, along the lanes, from the beacon nearest the target */
	const bA = !from.rift && !to.rift && nearestBeacon(at(from), origin), bB = bA && nearestBeacon(tp, origin);   /* no lanes in the Rift */
	if (bA && bB && bA.n.i != bB.n.i) {
		const path = lanePath(bA.n.i, bB.n.i, origin);
		if (path) {
			const L = lanes(), toA = bA.n.star.id == from.id ? {ok: true, hops: []} : hopsToward(from, bA.n.at, range, 200, bA.n.star, econ);
			const fromB = bB.n.star.id == to.id ? {ok: true, hops: []} : hopsToward(bB.n.star, tp, range, 200, to, econ);
			if (toA.ok && fromB.ok) {
				let prev = bA.n.i; const lane = path.map(v => { const e = L.edges.find(e => (e.a == prev && e.b == v) || (e.b == prev && e.a == v)); prev = v; return {kind: e.kind, star: L.nodes[v].star, d: e.d} });
				const via = toA.hops.concat(lane, fromB.hops);
				if (!best || (econ ? fuelOf(via, range) < fuelOf(best, range) - 1e-9 : via.length < best.length)) best = via;
			}
		}
	}
	if (!best) return {ok: false, legs: direct.hops, stuck: direct.stuck};
	return {ok: true, legs: best, jumps: best.length, fuel: fuelOf(best, range), by: econ ? 'fuel' : 'jumps'};
}
/* how far the fuel in the tanks (in stock tanks) takes a route: the index of the first leg it cannot make (the legs from
   there on are beyond it), or -1 when it makes them all; left: what is in the tanks then */
function dry(legs, range, fuel) {
	let f = fuel; for (let i = 0; i < legs.length; i++) { const c = legCost(legs[i], range); if (f + 1e-9 < c) return {at: i, left: f}; f -= c }
	return {at: -1, left: f};
}
/* can this ship make this leg now (range, lane open, fuel)? */
function canMake(leg, range, fuel) {
	const cost = leg.kind == 'jump' ? jumpCost(leg.d, range) : TRAVEL.laneCost;
	if (leg.kind == 'jump' && leg.d > range + 1e-9) return {ok: false, why: 'range', cost};
	if (fuel + 1e-9 < cost) return {ok: false, why: 'fuel', cost};
	return {ok: true, cost};
}

/* ---------- what the HUD says of a system (0.3.6): its government, the superpower, its people ----------
   A system with no port of any kind (space port, surface port, outpost, camp; and so no nav beacon) is wild:
   uninhabited and, whoever's claim it lies in, an anarchy. Its superpower is still the great power whose space it is
   in, if any, and there it stays uninhabited. Wild systems outside every power's space and every contested zone are
   the only ones a player can colonise (colonies.js: through a colonial office). With ports, the government is the holder's own word (a great power's name
   ends in it: Republic, Hegemony, Throne...; a small faction's too), or Anarchy where pirates hold it.
   Population (0.3.6, a formula): each port's base, by its kind (the bigger and more complex the port, the more
   people), times the system's worlds: a multiplier of 1, plus 0.6 for each living world, 0.25 for each world with
   traces of life, 0.1 for each other habitable one (in the zone, or a good ESI), and 0.02 for each barren world or gas
   giant. Each port's base varies by up to 30% either way, seeded, so a system's count stays put. A player's colony
   adds its own people (colonies.js: c.pop). No port and no colony: nobody */
const POP = {
	ports: {halo: 3e9, lantern: 2.5e8, bloom: 6e5, geode: 3e5, trefoil: 4000, maw: 1500, starport: 6e6, field: 3e4, settlement: 1.2e5, base: 2000, outpost: 1200, camp: 250},
	worlds: {base: 1, alive: 0.6, life: 0.25, habitable: 0.1, barren: 0.02}, spread: 0.3};
/* the worlds' multiplier, and how many of each kind */
function worldsOf(star) {
	const W = POP.worlds, n = {alive: 0, life: 0, habitable: 0, barren: 0};
	for (const p of G.system(star).planets) n[p.alive ? 'alive' : p.life ? 'life' : !p.gas && (p.inHZ || (p.esi || 0) > 0.6) ? 'habitable' : 'barren']++;
	return {k: W.base + W.alive * n.alive + W.life * n.life + W.habitable * n.habitable + W.barren * n.barren, n};
}
const wildAt = (star, day) => !portsAt(star, day).length;
function government(star, day) {
	const o = ownerOf(star, day), m = o.owner ? F.byId(o.owner) : null, wild = wildAt(star, day), sup = m && m.kind == 'major' ? m.name.replace(/^The /, '') : null;
	const power = sup ? m.id : null;   /* (0.9.6: whose flag) */
	if (wild || !m || (m.kind == 'minor' && m.type == 'criminal')) return {government: 'Anarchy', anarchy: true, wild, superpower: sup, power, contested: !!o.contested};
	return {government: m.name.replace(/^The /, '').split(' ').pop(), anarchy: false, wild: false, superpower: sup, power, contested: !!o.contested};
}
/* a port's own base (by its kind, within 30%: seeded), before the worlds' multiplier */
function portBase(star, q) {
	if (q.anchorage && !q.maw) return 0;   /* (a Precursor anchorage runs itself: nobody aboard) */
	const b = POP.ports[q.maw ? 'maw' : q.surface ? q.kind : q.cls]; if (!b) return 0;
	const u = G.rng(G.hashStr('pop:' + star.id + ':' + q.id))();
	return b * (1 + POP.spread * (2 * u - 1));
}
/* the people a port serves: its base times the system's worlds (economy.js sizes its market by this) */
const portPop = (star, q) => Math.round(portBase(star, q) * worldsOf(star).k);
function population(star, day, colonyPop) {
	let base = 0;
	for (const q of portsAt(star, day)) base += portBase(star, q);
	return Math.round(base * (base ? worldsOf(star).k : 0)) + (colonyPop || 0);
}
/* a system a player could colonise, as the HUD tells it: wild, and outside every power's space and every contested
   zone (colonies.js files claims nowhere else: a power's uninhabited systems stay uninhabited) */
function colonisable(star, day) { if (star.heart || !wildAt(star, day) || !G.system(star).planets.length) return false; const o = ownerOf(star, day); return !o.owner && !o.contested }
/* a head count as people read it: 2.4 billion, 380 million, 41,000 */
function fmtPop(n) {
	if (n >= 1e9) return (n / 1e9).toFixed(n < 1e10 ? 1 : 0) + ' billion';
	if (n >= 1e6) return (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' million';
	const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1));
	return (Math.round(n / p) * p).toLocaleString('en-US');
}
/* ---------- (the owner, 2026-12-25 and 26) the Rift as a way across the galaxy: docs/plan-rifthelm-drydock-sectors.md, Part 10 ----------
   "Yes, that's the intention", of black holes leading between the galaxy and the Rift at matching places; and "Both", of the two
   ways to make travel in the Rift quicker.
   - Every black hole crosses over, to the matching place: one in the galaxy leads to the star of the Rift nearest the same place
     there (the Rift is the galaxy turned over at three quarters of its width: galaxy.js toRift), one in the Rift to the star of
     the galaxy nearest the matching place (fromRift). The same star every time. The Maw leads to the Maw, as it did.
   - In the Rift a ship with the phaser jumps WORM.jump times as far (the fuel of a jump goes by its share of that longer range).
   - In the Rift a ship phases from one black hole straight to another within WORM.reach parsecs: the black holes are its lanes. */
const WORM = {jump: 3, reach: 60, days: 2 / 24};   /* (days: a crossing or a phase takes two hours, 2026-12-26) */
/* where a black hole's wormhole leads across: a star of the other galaxy */
function across(star) {
	if (star.heart) return G.lookup(star.rift ? 'heart' : 'R:heart', [0, 0, 0]);
	const to = star.rift ? 'normal' : 'rift', p = star.rift ? G.fromRift([star.x, star.y, star.z]) : G.toRift([star.x, star.y, star.z]);
	return G.inRealm(to, () => { for (let R0 = 0.5; R0 < 300; R0 *= 2) { let best = null, bd = 1e9; for (const x of G.starsNear(p[0], p[1], p[2], R0)) { if (x.kind != 'star' || x.heart) continue; const d = Math.hypot(x.x - p[0], x.y - p[1], x.z - p[2]); if (d < bd || (d == bd && String(x.id) < String(best.id))) { bd = d; best = x } } if (best) return best } return null });
}
/* (docs/plan-rifthelm-core.md, question 11) with the story done, the Steward's chart knows where the Core's black holes lead by
   themselves: each to one star of this galaxy outside the Core, drawn by how many stars there are, with worlds; the same every
   time, one way. There only: any other black hole, and the Maw, as they were. chart: whether this pilot has it (set by the game
   from the story). A route that crosses into the Rift at one still does */
let CHART = false; const WAYS = new Map();
function chart(v) { if (v !== undefined) CHART = !!v; return CHART }
function charted(star) {
	if (!CHART || !star || star.rift || star.heart || star.kind != 'black hole' || G.regionAt(star.x, star.y, star.z).name != 'Core') return null;
	if (WAYS.has(star.id)) return WAYS.get(star.id);
	const r = G.rng(G.hashStr('story:way:' + star.id)), out = G.inRealm('normal', () => { for (let i = 0; i < 60; i++) {
		const p = G.sampleGalaxy(1, Math.floor(r() * 1e9))[0]; if (!p || G.regionAt(p.x, p.y, p.z).name == 'Core') continue;
		for (const R0 of [0.5, 1, 2, 4, 8]) { const s = G.starsNear(p.x, p.y, p.z, R0).filter(x => x.kind == 'star' && !x.heart && G.regionAt(x.x, x.y, x.z).name != 'Core').sort((a, b) => a.d - b.d).slice(0, 12).find(hasPlanets); if (s) return s }
	} return null });
	WAYS.set(star.id, out); return out;
}
/* may a ship at black hole `from` phase straight to `to`? Both black holes of the Rift, not the same, within reach. {ok, d, why} */
function phaseLane(from, to) {
	const bh = x => !!x && (x.kind == 'black hole' || x.heart), d = from && to ? dist(at(from), at(to)) : 0;
	if (!from || !to || from.id == to.id) return {ok: false, d, why: 'same'};
	{ const w = charted(from); if (w && w.id == to.id) return {ok: true, d, why: null} }
	if (!from.rift || !to.rift) return {ok: false, d, why: 'rift'};
	if (!bh(from) || !bh(to)) return {ok: false, d, why: 'hole'};
	return d <= WORM.reach ? {ok: true, d, why: null} : {ok: false, d, why: 'far'};
}
/* (Part 10, the list) the black holes within reach of a star: the `want` nearest (10) of its own galaxy within `most` parsecs
   (WORM.reach, a phase's reach), the nearest first: [{star, d, phase}], with .more true when there are others within reach.
   phase: one phase from here (both black holes of the Rift): otherwise it is reached by jumps, and its wormhole crosses over.
   Looked for in balls of growing size: near the galaxy's centre thousands lie within reach, and the nearest few are close by */
function holesNear(star, most, want) {
	if (!star) return []; const R1 = most || WORM.reach, N = want || 10, p = at(star); let L = [], full = false;
	G.inRealm(star.rift ? 'rift' : 'normal', () => { for (let R0 = Math.min(3, R1); ; R0 = Math.min(R1, R0 * 2)) {
		L = G.starsNear(p[0], p[1], p[2], R0).filter(x => isHole(x) && x.id != star.id).map(x => ({star: x, d: dist(at(x), p)})).filter(e => e.d <= R0);
		full = R0 >= R1; if (full || L.length > N) break } });
	L.sort((a, b) => a.d - b.d || (String(a.star.id) < String(b.star.id) ? -1 : 1));
	const out = L.slice(0, N).map(e => Object.assign(e, {phase: phaseLane(star, e.star).ok})); out.more = L.length > N; return out;
}
/* a ship's jump range where it is: WORM.jump times its own, in the Rift with the phaser */
const rangeIn = (range, star, phaser) => range * (star && star.rift && phaser ? WORM.jump : 1);
/* ---------- (plan Part 10, item 4) routes through the Rift ----------
   "with the phaser fitted, a route may go through the Rift when that is fewer jumps (or less fuel)". A route between the two
   galaxies, or from one place in the galaxy to another by way of the Rift: jumps to the black hole nearest the start, across
   (a leg of kind 'cross', to the star it leads to), through the Rift by jumps WORM.jump times as long and by phases from black
   hole to black hole, to the black hole whose wormhole comes out nearest the target, across, and jumps to the target.
   Legs carry r, the range they are jumped with (for their fuel), and rift: true for those in the Rift. */
const isHole = x => !!x && (x.kind == 'black hole' || !!x.heart);
/* the black hole nearest a place, in a galaxy ('normal' or 'rift'): looked for in balls of growing size, out to `most` pc */
function nearestHole(p, realm, most) {
	return G.inRealm(realm == 'rift' ? 'rift' : 'normal', () => { for (let R0 = 3; R0 <= (most || 96); R0 *= 2) { let best = null, bd = 1e9;
		for (const x of G.starsNear(p[0], p[1], p[2], R0)) { if (!isHole(x)) continue; const d = dist(at(x), p); if (d < bd || (d == bd && String(x.id) < String(best.id))) { bd = d; best = x } }
		if (best) return best } return null });
}
/* in the Rift, from star S to star `target`: by jumps alone, or to a black hole and from one to the next along phase lanes; the
   one of fewer legs (of less fuel, for econ). range: the ship's own; {ok, legs} */
function riftLegs(S, target, range, econ) {
	return G.inRealm('rift', () => {
		const R3 = range * WORM.jump, tag = hops => hops.map(l => Object.assign(l, {r: R3, rift: true})), jumps = (a, b) => a.id == b.id ? {ok: true, hops: []} : hopsToward(a, at(b), R3, 200, b, econ);
		const J = jumps(S, target); if (J.ok) tag(J.hops);
		/* by the phase lanes: the hole nearest the start, then hole to hole, each the one nearest the target among those ahead and
		   within reach (looked for in a ball three quarters of a reach on), and jumps from where the holes give out */
		const h0 = isHole(S) ? S : nearestHole(at(S), 'rift', 48), tp = at(target); let P = null;
		if (h0 && dist(at(S), tp) > WORM.reach * 0.5) {
			const pre = jumps(S, h0), legs = pre.ok ? tag(pre.hops) : null; let cur = h0, ok = !!legs;
			for (let n = 0; ok && n < 60 && cur.id != target.id; n++) {
				const p = at(cur), D = dist(p, tp);
				if (isHole(target) && D <= WORM.reach) { legs.push({kind: 'phase', star: target, d: D, rift: true}); cur = target; break }
				const u = tp.map((v, i) => (v - p[i]) / D); let best = null;
				if (D > WORM.reach * 0.6) for (const [on, r] of [[0.75, 0.3], [0.5, 0.5]]) {
					const c = p.map((v, i) => v + u[i] * Math.min(D, WORM.reach * on));
					for (const x of G.starsNear(c[0], c[1], c[2], WORM.reach * r)) { if (!isHole(x) || x.id == cur.id) continue; const d = dist(at(x), p), left = dist(at(x), tp); if (d > WORM.reach || left > D - WORM.reach * 0.2) continue; if (!best || left < best.left) best = {x, d, left} }
					if (best) break;
				}
				if (!best) { const post = jumps(cur, target); if (post.ok) legs.push(...tag(post.hops)); else ok = false; cur = target; break }
				legs.push({kind: 'phase', star: best.x, d: best.d, rift: true}); cur = best.x;
			}
			if (ok && cur.id == target.id) P = legs;
		}
		const pick = !P ? (J.ok ? J.hops : null) : !J.ok ? P : (econ ? fuelOf(P, range) < fuelOf(J.hops, range) - 1e-9 || (Math.abs(fuelOf(P, range) - fuelOf(J.hops, range)) < 1e-9 && P.length < J.hops.length) : P.length < J.hops.length) ? P : J.hops;
		return pick ? {ok: true, legs: pick} : {ok: false, legs: []};
	});
}
/* the route by way of the Rift, or between the two galaxies. range: the ship's own (not the Rift's longer one).
   {ok, legs, jumps (legs in all), fuel, by, via: 'rift', crossings, phases, why} */
function riftRoute(from, to, range, by) {
	const econ = by == 'fuel', legs = [], N = l => Object.assign(l, {r: range}); let S = from, crossings = 0;
	const fail = why => ({ok: false, legs: [], via: 'rift', why});
	if (!from.rift) {   /* to the nearest black hole, and across */
		const H = isHole(from) ? from : nearestHole(at(from), 'normal', 96); if (!H) return fail('no black hole near');
		const A = H.id == from.id ? {ok: true, hops: []} : G.inRealm('normal', () => hopsToward(from, at(H), range, 200, H, econ)); if (!A.ok) return fail('no way to the black hole');
		const R1 = across(H); if (!R1) return fail('the wormhole leads nowhere');
		legs.push(...A.hops.map(N), {kind: 'cross', star: R1, d: 0, hole: H, rift: true}); S = R1; crossings++;
	}
	if (to.rift) { const R = riftLegs(S, to, range, econ); if (!R.ok) return fail('no way through the Rift'); legs.push(...R.legs) }
	else {   /* through the Rift to the black hole that comes out nearest the target, across, and on */
		const q = G.toRift(at(to)), X = nearestHole(q, 'rift', 96); if (!X) return fail('no black hole near the target');
		const E = across(X); if (!E) return fail('the wormhole leads nowhere');
		const R = riftLegs(S, X, range, econ); if (!R.ok) return fail('no way through the Rift');
		const C = E.id == to.id ? {ok: true, hops: []} : G.inRealm('normal', () => hopsToward(E, at(to), range, 200, to, econ)); if (!C.ok) return fail('no way on from the wormhole');
		legs.push(...R.legs, {kind: 'cross', star: E, d: 0, hole: X}, ...C.hops.map(N)); crossings++;
	}
	return {ok: true, legs, jumps: legs.length, fuel: fuelOf(legs, range), by: econ ? 'fuel' : 'jumps', via: 'rift', crossings, phases: legs.filter(l => l.kind == 'phase').length};
}
/* of a route in the galaxy and one by the Rift, the better: fewer legs, or less fuel (the galaxy's own when they are equal) */
const betterRoute = (a, b, by) => !b || !b.ok ? a : !a || !a.ok ? b : (by == 'fuel' ? b.fuel < a.fuel - 1e-9 : b.jumps < a.jumps) ? b : a;
/* ---------- (the owner, 2026-12-26) the clock ----------
   "Re-adjust how the in-game timeframe is measured so that the minutes and hours are also counted as well, and the clock runs even
   while a player is docked. Jumps will only take in-game hours now, compared to in-game days."
   (The owner, 2026-12-26, of the clock stopping while the game is paused or closed: "Option 1, but leave this open to be changed
   later with the planned full online play and server support": it runs only while the game's own step does (play.js clockStep),
   and nothing else advances it; when a server keeps the time, that one function is where its clock comes in.)
   The game's day is a number of days with its fraction: the hour and the minute are in the fraction. It runs all the time the game
   does, docked or flying (play.js clockStep), CLOCK.rate game seconds to a second: a minute of play is an hour, 24 minutes a day.
   A jump takes CLOCK.jumpHours, a lane leg CLOCK.laneHours, a wormhole's crossing or a phase CLOCK.phaseHours (TRAVEL.jumpDays,
   laneDays and WORM.days are these, in days). */
const CLOCK = {rate: 60, jumpHours: 2, laneHours: 1, phaseHours: 2};
/* a day number as a date and a time: {day, h, m, text: 'Day 200 · 14:05', time: '14:05'} */
function clock(day) { const d = Math.floor(day), mins = Math.min(1439, Math.floor((day - d) * 1440 + 1e-6)), h = Math.floor(mins / 60), m = mins % 60, time = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); return {day: d, h, m, time, text: 'Day ' + d + ' · ' + time} }
/* a length of time in days, in words: '2 hours', '1 day 6 hours', '45 minutes' */
function span(days) { const mins = Math.round(days * 1440), d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60, w = (n, u) => n + ' ' + u + (n == 1 ? '' : 's'); return [d ? w(d, 'day') : '', h ? w(h, 'hour') : '', !d && m ? w(m, 'minute') : ''].filter(Boolean).join(' ') || '0 minutes' }
const RiftTravel = {wakened, chart, charted, CLOCK, clock, span, isHole, holesNear, nearestHole, riftLegs, riftRoute, betterRoute, WORM, across, phaseLane, rangeIn, dry, fuelOf, legCost, asteroidSite, ringWorlds, geodeWorld: pl => { const S0 = Sc(); return !!(S0 && S0.geodeWorld && S0.geodeWorld(pl)) }, GEODE_SHARE, POP, portBase, portPop, worldsOf, wildAt, colonisable, government, population, fmtPop, ORBITAL, PORT_ID, portsAt, portById, HAVENS, havens, havensNear, ANCHORAGE, anchorage, TRAVEL, jumpCost, starAt, starNear, misjumpChance, arrival, ownerOf, portFor, lanes, laneOpen, hopsToward, lanePath, nearestBeacon, route, canMake, at, dist};
if (isNode) module.exports = RiftTravel; else root.RiftTravel = RiftTravel;
})(typeof window != 'undefined' ? window : this);
