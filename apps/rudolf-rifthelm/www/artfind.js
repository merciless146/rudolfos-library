/* ===== Rifthelm: finding an artificer (docs/plan-rifthelm-crafting.md, Part 4) =====
   artificer.js says who works where; this says what a pilot knows of it:
   - a system's technology level, for the star map: of the systems a power holds, and of those the pilot has been to;
   - the nearest artificer the pilot knows of, of a level or over, from any port;
   - for the blueprints held: what each still needs, the nearest artificer of its level, and which port the pilot has been to
     has the goods today.
   Only where the pilot can do business: not at the ports of a power at war with their own (docking is denied there), nor where
   nobody would understand them (o.speaks: outfit.js understands).
   The near stars are looked at one by one, the nearest first, then the systems the pilot has been to; only far from any
   power's space the ways to the nearest capitals are looked along, and what is found there is near enough the nearest.
   Nothing here is saved. No drawing: tests/rifthelm_artfind_t.js. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy'), F = req('factions.js', 'RiftFactions'), E = req('economy.js', 'RiftEconomy'), T = req('travel.js', 'RiftTravel'), Co = req('colonies.js', 'RiftColonies'), O = req('outfit.js', 'RiftOutfit'), At = req('artificer.js', 'RiftArtificer');

/* near: how many of the nearest stars are looked at; ways, steps, round: toward how many capitals, at how many places on each
   way, and how many stars round each; ports: how many of the systems been to are asked for goods */
const FIND = {near: 600, ways: 3, steps: 24, round: 60, ports: 80};
const at = s => [s.x, s.y, s.z], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const inOwn = (star, f) => G.inRealm(star.rift ? 'rift' : 'normal', f);

/* the systems the pilot has been to */
const been = (P, id) => { const e = P && P.explore; return !!e && ((e.sys && e.sys[id] != null) || (e.seen && e.seen[id] != null)) };
const STARS = new Map();
function star(id) { if (!STARS.has(id)) { if (STARS.size > 5000) STARS.clear(); STARS.set(id, G.inRealm(id.startsWith('R:') ? 'rift' : 'normal', () => T.starAt(id, null)) || null) } return STARS.get(id) }
function visited(P) { const e = (P && P.explore) || {}; return [...new Set([...Object.keys(e.sys || {}), ...Object.keys(e.seen || {})])].map(star).filter(Boolean) }
/* a system's ports as the pilot finds them: with a colony's (play.js enterSystem), without the lone ones not found yet */
const foundAt = (P, id, port) => { const e = P && P.explore; return !!(e && e.found && e.found[id + '|' + port] != null) };
const ports = (P, s, day) => inOwn(s, () => T.portsAt(s, day, Co.portOf(P, s, day)).concat(Co.groundPorts(P, s, day))).filter(q => !q.lone || foundAt(P, s.id, q.id));
const system = (P, s, day) => inOwn(s, () => At.system(P, s, ports(P, s, day), day));
/* what the star map says of a system: {level, artificer}, or null: no port, or neither a power's nor been to */
function known(P, s, day) {
	if (!s || (!been(P, s.id) && !inOwn(s, () => T.ownerOf(s, day)).owner)) return null;
	const a = system(P, s, day); return a && {level: a.level, artificer: a.artificer};
}
/* would they let the pilot do business at this port? o: {origin (the pilot's power), speaks (owner => bool)} */
const welcome = (q, o) => !q.owner || ((!o.origin || q.owner == o.origin || F.relation(o.origin, q.owner) >= 0) && (!o.speaks || o.speaks(q.owner)));

/* the nearest of a level or over from p in p's own galaxy (rift: the Rift): {star, level, d (pc), main}, or null */
function search(P, p, rift, day, o) {
	let best = null; const min = Math.max(At.FROM, o.level || 0), tried = new Set();
	const look = (s, d) => {
		if (s.id == o.not || tried.has(s.id) || (best && d >= best.d)) return false; tried.add(s.id);
		const a = system(P, s, day); if (!a || !a.artificer || a.level < min || !welcome(a.main, o)) return false;
		best = {star: s, level: a.level, d, main: a.main}; return true;
	};
	const held = s => T.ownerOf(s, day).owner;
	if (!rift) for (const s of G.inRealm('normal', () => G.nearestStars(p, FIND.near))) { const d = dist(p, at(s)); if (best && d >= best.d) break; if (held(s) && look(s, d)) break }
	for (const s of visited(P)) if (!!s.rift == rift) look(s, dist(p, at(s)));
	if (best || rift) return best;
	const caps = F.majors().filter(m => welcome({owner: m.id}, o)).map(m => ({s: m.star, d: dist(p, at(m.star))})).sort((a, b) => a.d - b.d).slice(0, FIND.ways);
	for (const c of caps) {
		for (let i = 1; i < FIND.steps; i++) {
			const k = i / FIND.steps, q = p.map((v, j) => v + (at(c.s)[j] - v) * k); if (best && c.d * k >= best.d) break;
			let hit = false; for (const s of G.inRealm('normal', () => G.nearestStars(q, FIND.round))) if (held(s) && look(s, dist(p, at(s)))) hit = true;
			if (hit) break;
		}
		look(c.s, c.d);
	}
	return best;
}
/* the nearest artificer the pilot knows of from a star. o: {level (3 where left out), origin, speaks, not (a star's id left out)}.
   In this galaxy; where there is none, in the other one (other: true), near this star's other self, d then being from there */
function nearest(P, from, day, o) {
	o = o || {}; const rift = !!from.rift, here = search(P, at(from), rift, day, o); if (here) return Object.assign(here, {other: false});
	const x = search(P, rift ? G.fromRift(at(from)) : G.toRift(at(from)), !rift, day, o); return x && Object.assign(x, {other: true});
}

/* the goods a port the pilot has been to has today: {good: {star, port (its record), d, stock, other}}, for each good the nearest with
   as much as is wanted, else the nearest with any. want: {good: tonnes}; o: as nearest's, and events (the wars') */
function sellers(P, from, day, want, o) {
	const out = {}, goods = Object.keys(want).filter(g => E.GOODS[g]); if (!goods.length) return out;
	const rift = !!from.rift, p = at(from), q = rift ? G.fromRift(p) : G.toRift(p);
	const list = visited(P).map(s => ({s, other: !!s.rift != rift, d: dist(!!s.rift == rift ? p : q, at(s))})).sort((a, b) => a.other - b.other || a.d - b.d);
	let n = 0; for (const x of list) {
		const ps = ports(P, x.s, day).filter(q => welcome(q, o)); if (!ps.length) continue; if (n++ >= FIND.ports) break;
		for (const pt of ps) {
			const c = pt.colony ? Co.worldColonyAt(P, x.s.id) : null;
			const mk = inOwn(x.s, () => E.market(x.s, day, Object.assign({port: pt, P, events: o.events}, c ? {holder: pt.owner, econ: Co.economy(c, x.s), people: c.pop || 0, feed: Co.feeds(c, x.s, day)} : {})));
			for (const g of goods) {
				const m = mk.prices[g], stock = m && !m.none ? Math.floor(m.stock) : 0, was = out[g];
				if (stock >= 1 && (!was || (was.stock < want[g] && stock >= want[g]))) out[g] = {star: x.s, port: pt, d: x.d, stock, other: x.other};
			}
		}
		if (goods.every(g => out[g] && out[g].stock >= want[g])) break;
	}
	return out;
}
/* the pilot's blueprints: {rows: [{bp, name, n (how many alike), level, goods: [{good, need, have}], short: [good], fee (SU), at (the
   nearest artificer for it: nearest's answer)}], goods: [{good, want (the least a blueprint still needs), at (sellers' answer, or null),
   rift (one of the Rift's own)}]}. hull: the ship flown, whose size a core module is reckoned by */
function plan(P, from, hull, day, o) {
	const rows = [], by = {}, want = {};
	for (const bp of P.blueprints || []) {
		const name = O.bpName(bp), old = rows.find(r => r.name == name); if (old) { old.n++; continue }
		const q = At.quote(P, bp, {level: At.TECH.most, hull}), level = At.needs(bp);
		for (const g of q.goods) if (g.have < g.need) want[g.good] = Math.min(want[g.good] || Infinity, g.need - g.have);
		rows.push({bp, name, n: 1, level, size: At.isCore(bp) ? q.size : null, goods: q.goods, short: q.short, fee: q.fee, at: by[level] !== undefined ? by[level] : (by[level] = nearest(P, from, day, Object.assign({}, o, {level})))});
	}
	const sold = sellers(P, from, day, want, o || {});
	return {rows, goods: Object.keys(want).map(good => ({good, want: want[good], at: sold[good] || null, rift: E.RIFT_GOODS.includes(good)}))};
}

const RiftArtFind = {FIND, been, star, visited, ports, system, known, welcome, nearest, sellers, plan};
if (isNode) module.exports = RiftArtFind; else root.RiftArtFind = RiftArtFind;
})(typeof window != 'undefined' ? window : globalThis);
