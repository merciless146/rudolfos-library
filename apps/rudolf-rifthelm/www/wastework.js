/* ===== Rifthelm: the board of a Wasteland system's port (docs/plan-rifthelm-ultra-worlds.md, Part 9, item 6) =====
   "More missions specifically designed for research and anti-riftborne combat" (the owner). No power holds a port in the
   Rift, and no other port there posts work; in a system with a Wasteland world two bodies that serve no power do, at any
   port with a yard or outfitters (hangar.js services: precursor):
   - Research, for Universal Cartographics: surveys of worlds in uncharted systems and of the Precursors' ruins (the kinds
     explore.js has, at twice their pay: the Rift's data is worth twice as much), and two of their own:
     graveyard: record wrecks of a standing graveyard, close by each for a few seconds;
     samples: bring so many tonnes of what they study (the Rift's goods, plutonium, lithium) to any port of the system.
   - Against the Riftborn, for the Interstellar Marshals:
     hunt: destroy two to four Riftborn ships in a system near by;
     warship: destroy one named Riftborn warship, which flies with an escort.
   Each is paid in SU as everything there is: in the pilot's own coin, less the free traders' cut. They count among the three
   missions a pilot can hold; a wing can share them; nobody's standing moves by them (encounters.js settle: no issuer).
   The board changes daily, and is the same for every pilot but for what each has done. Numbers are *start*.
   Pure functions on plain data. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy'), F = req('factions.js', 'RiftFactions'), E = req('economy.js', 'RiftEconomy'), S = req('ships.js', 'RiftShips'), Ca = req('canisters.js', 'RiftCanisters'), X = req('explore.js', 'RiftExplore'), Hg = req('hangar.js', 'RiftHangar');
/* range: how far a mission may send you, pc; days: to do it in; survey, ruin: as explore.js's, times k; graveyard: how many
   wrecks, within `near` metres of the hull for `hold` seconds each; samples: tonnes, and what is paid over the goods' base
   value; hunt: how many ships, SU for each; warship: the share of the hull's list price; pc: SU a parsec on each */
const WORK = {range: 14, days: 20, max: 3, cut: 0.08, pc: 200, k: 2, surveys: 2, ruin: 0.7,
	graveyard: {odds: 0.8, n: 4, near: 2000, hold: 8, pay: 6000}, samples: {odds: [1, 0.4], over: [1.8, 2.4], base: 500, goods: {Nullite: [6, 16], Voidglass: [4, 10], Aetherium: [4, 10], Plutonium: [2, 5], Lithium: [20, 50]}},
	hunt: {odds: [1, 0.7], n: [2, 4], pay: 8000}, warship: {odds: 0.6, share: 0.015, escort: 2}};
const BY = {research: 'Universal Cartographics', marshals: 'The Interstellar Marshals'};
/* what a Riftborn warship is called by those who have met it */
const NAMES = ['The Hollow Choir', 'Ninth Silence', 'The Unlit', 'Marrow Tide', 'The Patient Mouth', 'Ash Without Fire', 'The Long Echo', 'Nobody\'s Hour', 'The Drowned Bell', 'Salt of the Deep', 'The Last Lamp', 'Widow\'s Meridian'];
const at = s => [s.x, s.y, s.z], pick = (r, a) => a[Math.floor(r() * a.length) % a.length], span = (r, [a, b]) => a + Math.floor(r() * (b - a + 1));
/* does this port's board carry them? */
const posts = (star, port) => !!(star && star.rift && port && port.waste && Hg.services(port).precursor);
/* the stars about it, nearest first, with what each has; kept, since nothing there moves */
const NEAR = new Map();
function nearby(star) {
	if (NEAR.has(star.id)) return NEAR.get(star.id);
	const p0 = at(star), out = G.inRealm('rift', () => G.starsNear(p0[0], p0[1], p0[2], WORK.range)).filter(s => s.kind == 'star' && !s.heart).map(s => ({star: s, d: Math.hypot(...at(s).map((v, i) => v - p0[i]))})).sort((a, b) => a.d - b.d);
	for (const x of out) { const pl = G.system(x.star).planets; x.worlds = pl; x.ruin = pl.find(p => p.ruins) || null; x.yards = Ca.standing(x.star) }
	if (NEAR.size > 40) NEAR.clear();
	NEAR.set(star.id, out); return out;
}
/* today's board: [mission] (none at any other port). P: whose board it is (what is charted or surveyed already is left out) */
function offers(P, star, port, day) {
	if (!posts(star, port)) return [];
	const d0 = Math.floor(day), key = star.id + ':' + (port.id || 'orbital') + ':' + d0, r = G.rng(G.hashStr('wasteland work:' + key)), near = nearby(star), away = near.filter(x => x.star.id != star.id), out = [];
	const code = F.byId(P.origin).currency.code, coin = E.rate(code, d0) * (1 - WORK.cut);
	const add = (k, m, su, x) => out.push(Object.assign({id: 'w' + k + ':' + key, issuer: null, star: {id: x.star.id, name: x.star.name, at: at(x.star)}, systemName: x.star.name, dist: x.d, currency: code, reward: Math.round(su * coin), posted: d0}, m));
	/* research */
	const wild = away.filter(x => x.worlds.length && !X.isCharted(P, x.star.id));
	for (let k = 0; k < WORK.surveys; k++) { const a = r(), b = r(); if (!wild.length) continue; const x = wild.splice(Math.floor(a * wild.length), 1)[0], p = x.worlds[Math.floor(b * x.worlds.length)]; add('s' + k, {kind: 'explore', type: 'survey', by: BY.research, planet: p.name, text: 'Survey ' + p.name + ' (' + p.type + ')'}, WORK.k * (300 + 120 * x.d), x) }
	{ const a = r(), b = r(), ru = near.filter(x => x.ruin && !X.surveyed(P, x.star.id, x.ruin.name)).slice(0, 4); if (a < WORK.ruin && ru.length) { const x = ru[Math.floor(b * ru.length)]; add('r', {kind: 'explore', type: 'ruin', by: BY.research, planet: x.ruin.name, text: 'Survey the Precursors\' ruin at ' + x.star.name}, WORK.k * (2500 + 200 * x.d), x) } }
	{ const a = r(), b = r(), c = r(), ys = near.filter(x => x.yards.length), Q = WORK.graveyard; if (a < Q.odds && ys.length) { const x = ys[Math.floor(b * ys.length)], y = x.yards[Math.floor(c * x.yards.length)];
		add('g', {kind: 'waste', type: 'graveyard', by: BY.research, world: y.world, site: y.id, n: Math.min(Q.n, y.wrecks.length), text: 'Record ' + Math.min(Q.n, y.wrecks.length) + ' wrecks of the ship graveyard over ' + y.world}, Q.pay + WORK.pc * x.d, x) } }
	const goods = Object.keys(WORK.samples.goods);
	WORK.samples.odds.forEach((q, k) => { const a = r(), g = goods.splice(Math.floor(r() * goods.length), 1)[0], t = span(r, WORK.samples.goods[g]), [lo, hi] = WORK.samples.over, over = lo + (hi - lo) * r(); if (a >= q) return;
		add('m' + k, {kind: 'waste', type: 'samples', by: BY.research, good: g, tons: t, text: 'Bring ' + t + ' t of ' + g + ' here for study'}, WORK.samples.base + t * E.GOODS[g] * over, near[0]) });
	/* against the Riftborn */
	const field = away.slice();
	WORK.hunt.odds.forEach((q, k) => { const a = r(), b = r(), n = span(r, WORK.hunt.n); if (a >= q || !field.length) return; const x = field.splice(Math.floor(b * field.length), 1)[0];
		add('h' + k, {kind: 'waste', type: 'hunt', by: BY.marshals, against: 'riftborn', n, text: 'Destroy ' + n + ' Riftborn ships at ' + x.star.name}, WORK.hunt.pay * n + WORK.pc * x.d, x) });
	{ const a = r(), b = r(), h = pick(r, warships()), name = pick(r, NAMES); if (a < WORK.warship.odds && field.length) { const x = field[Math.floor(b * field.length)];
		add('w', {kind: 'waste', type: 'warship', by: BY.marshals, against: 'riftborn', n: 1, hull: h.id, foe: name, text: 'Destroy the Riftborn warship ' + name + ' at ' + x.star.name}, WORK.warship.share * h.value + WORK.pc * x.d, x) } }
	return out.filter(m => !(P.missions || []).some(x => x.id == m.id) && !(P.workDone || []).includes(m.id));
}
/* the hulls a named warship copies: a navy's or a raider's large ships */
const warships = () => S.ships().filter(s => s.size == 'L' && s.who.some(w => w == 'navy' || w == 'pirate') && s.hard.some(Boolean));
function accept(P, m, day) {
	P.missions = P.missions || [];
	if (P.missions.filter(x => !x.done).length >= WORK.max) return {ok: false, why: 'You can hold three missions at once.'};
	const x = Object.assign({}, m, {accepted: Math.floor(day), due: Math.floor(day) + WORK.days, kills: 0, done: false});
	P.missions.push(x); return {ok: true, mission: x};
}
/* the ships a pilot's missions bring to a system (encounters.js cast): [{size of hull wanted or hull, name, mission}] */
function foes(P, starId) {
	const out = [];
	for (const m of (P && P.missions) || []) {
		if (m.done || m.kind != 'waste' || m.star.id != starId) continue;
		if (m.type == 'hunt') for (let i = m.kills || 0; i < m.n; i++) out.push({mission: m.id, size: 'M'});
		if (m.type == 'warship' && !(m.kills > 0)) { out.push({mission: m.id, hull: m.hull, name: m.foe}); for (let i = 0; i < WORK.warship.escort; i++) out.push({size: 'S'}) }
	}
	return out;
}
/* docked at a star: samples handed over at any port of the system they are wanted in. Returns the missions they finish */
function deliver(P, starId) {
	const out = [];
	for (const m of (P && P.missions) || []) {
		if (m.done || m.kind != 'waste' || m.type != 'samples' || m.delivered || m.star.id != starId || ((P.cargo || {})[m.good] || 0) < m.tons) continue;
		P.cargo[m.good] -= m.tons; if (!P.cargo[m.good]) { delete P.cargo[m.good]; if (P.cost) delete P.cost[m.good] }
		m.delivered = true; out.push(m);
	}
	return out;
}
/* the graveyard mission a wreck counts for, if this wreck is not recorded yet */
const recording = (P, starId, yard, wreck) => ((P && P.missions) || []).find(m => !m.done && !m.surveyed && m.kind == 'waste' && m.type == 'graveyard' && m.star.id == starId && m.site == yard && !(m.seen || []).includes(wreck)) || null;
/* dt seconds within reach of a wreck (d: metres from its hull): {m, n: recorded so far, done} when that records it, else null */
function record(P, starId, yard, wreck, d, dt) {
	const m = recording(P, starId, yard, wreck); if (!m) return null;
	if (d > WORK.graveyard.near) { if (m.on == wreck) { delete m.on; delete m.t } return null }
	if (m.on != wreck) { m.on = wreck; m.t = 0 }
	m.t += dt; if (m.t < WORK.graveyard.hold) return null;
	delete m.on; delete m.t; (m.seen = m.seen || []).push(wreck); if (m.seen.length >= m.n) m.surveyed = true;
	return {m, n: m.seen.length, done: !!m.surveyed};
}
/* what is left to do */
function need(m) {
	const where = ' at ' + m.star.name;
	if (m.type == 'hunt') { const n = Math.max(0, m.n - (m.kills || 0)); return n + ' Riftborn ship' + (n == 1 ? '' : 's') + ' to destroy' + where }
	if (m.type == 'warship') return 'Destroy the Riftborn warship ' + m.foe + where;
	if (m.type == 'samples') return 'Bring ' + m.tons + ' t of ' + m.good + ' to a port' + where;
	const n = Math.max(0, m.n - (m.seen || []).length);
	return m.surveyed ? 'Recorded' : 'Record ' + n + ' more wreck' + (n == 1 ? '' : 's') + ' of the graveyard over ' + m.world + where + ': within ' + WORK.graveyard.near / 1000 + ' km of each for ' + WORK.graveyard.hold + ' s';
}
/* one paid for, so that it is not offered again the same day */
function finished(P, m, day) { P.workDone = (P.workDone || []).filter(id => +id.slice(id.lastIndexOf(':') + 1) >= Math.floor(day)).concat(m.id) }

const RiftWork = {WORK, BY, NAMES, posts, nearby, offers, warships, accept, foes, deliver, recording, record, need, finished};
if (isNode) module.exports = RiftWork; else root.RiftWork = RiftWork;
})(typeof window != 'undefined' ? window : this);
