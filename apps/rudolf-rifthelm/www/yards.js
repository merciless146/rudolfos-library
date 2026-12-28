/* ===== Rifthelm: finding ship graveyards (docs/plan-rifthelm-materials.md, Part 2, item 5; the owner, 2026-12-28) =====
   canisters.js says where the graveyards are; this says how a pilot comes to know of them:
   - the star map's mark: a system whose graveyards the pilot has visited is marked for as long as they are there. A war's
     are gone 14 days after the fighting (or sooner, if it comes back), and the mark with them; if the system comes out of
     another war it is to be found again. A graveyard that stands for good keeps its mark.
   - rumours, sold in a port's lounge: each names one system that has graveyards today. What is known before paying is how
     far it is and how old; what is bought is the name, kept with the port's other rumours until the graveyards are gone. A
     rumour puts no mark on the map (the owner chose marks for visited ones only): the lounge and the Status screen plot
     the route.
   In the pilot's exploration record (explore.js): yards {star id: {d (day visited), at, n (name), e (the day the war
   ended; -1: they stand for good)}}, rumours {star id: {d (day bought), at, n, e}}.
   Deterministic from the day and the wars' record; no drawing here: tests/rifthelm_yards_t.js. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy'), F = req('factions.js', 'RiftFactions'), Ca = req('canisters.js', 'RiftCanisters'), E = req('economy.js', 'RiftEconomy'), T = req('travel.js', 'RiftTravel');
/* *start* values. pc: how far a rumour reaches; front, per: how far from a front's key system others of its part of the front
   are looked for (less where stars crowd: about thirty are looked at), and how many of them are taken; rift, most: how far round the port's place in the Rift, and among how many stars;
   perPort: rumours of the port's own galaxy at a port in a day, at most (and one of the Rift's for a ship that can cross); left: a graveyard with fewer days than this left is not worth telling of;
   price: SU, for a war's graveyards, for the Rift's, for those that stand for good; keep: the records kept, at most */
const YARDS = {pc: 100, front: 2.5, per: 4, rift: 9, most: 150, perPort: 2, left: 2, price: {war: 300, rift: 700, standing: 1500}, keep: 200};
const at = s => [s.x, s.y, s.z], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const realm = (r, f) => G.inRealm(r, f);
/* the graveyards at a star, in the galaxy it is in */
const yardsAt = (star, day, events) => realm(star.rift ? 'rift' : 'normal', () => Ca.graveyards(star, day, events || []));
/* days until the last of them is gone (Infinity: they stand) */
const leftOf = list => list.some(f => f.standing) ? Infinity : Math.max(0, ...list.map(f => f.left));
const endOf = list => list.some(f => f.standing) ? -1 : list[0].ended;
const evKey = ev => (ev || []).length + ':' + JSON.stringify((ev || [])[(ev || []).length - 1] || 0);

/* every system whose war has ended within the last days, in the normal galaxy: the fronts' key systems the fighting has
   left, and the nearest few of the systems fought over with each. [{star, list}], worked out once a game day */
let WAR = {k: null, out: []};
function ended(day, events) {
	const d0 = Math.floor(day), k = d0 + '|' + evKey(events); if (WAR.k === k) return WAR.out;
	const out = [], seen = new Set();
	for (const w of F.wars()) {
		const days = []; for (let i = 0; i <= Ca.GRAVE.days && d0 - i >= 0; i++) days.push(F.warState(w, d0 - i, events).systems);
		w.systems.forEach((s, i) => {
			if (days[0][i].fighting || !days.some(d => d[i].fighting)) return;
			const near = realm('normal', () => G.starsNear(s.at[0], s.at[1], s.at[2], Math.min(YARDS.front, Math.cbrt(30 / ((G.densityHere(s.at[0], s.at[1], s.at[2]) + 1e-9) * 4.19))))).filter(x => x.kind == 'star' && !x.heart && x.id != s.star.id).sort((a, b) => dist(at(a), s.at) - dist(at(b), s.at));
			let n = 0; for (const x of [s.star, ...near]) { if (n > YARDS.per) break; if (seen.has(x.id)) continue; seen.add(x.id); const list = yardsAt(x, day, events); if (list.length) { out.push({star: x, list}); n++ } }
		});
	}
	WAR = {k, out}; return out;
}
/* the graveyards that stand for good in the Rift round a place in it (none until such systems are in the game) */
const STAND = new Map();
function standing(p) {
	if (!Ca.standing) return [];
	const k = p.map(v => Math.round(v)).join(); if (STAND.has(k)) return STAND.get(k);
	const out = realm('rift', () => G.starsNear(p[0], p[1], p[2], YARDS.rift).filter(x => x.kind == 'star' && !x.heart).sort((a, b) => dist(at(a), p) - dist(at(b), p)).slice(0, YARDS.most).map(star => ({star, list: Ca.standing(star)})).filter(x => x.list.length));
	if (STAND.size > 40) STAND.clear(); STAND.set(k, out); return out;
}
/* the systems with graveyards within `pc` of a star, the nearest first: [{star, list, d (pc), rift, left}]. From a port of the
   normal galaxy those of the Rift are among them only for a ship that can cross (phaser), and as far as they are from the
   port's own other self */
function near(star, day, events, o) {
	o = o || {}; const pc = o.pc || YARDS.pc, home = at(star), inRift = !!star.rift, rp = inRift ? home : G.toRift(home), out = [], seen = new Set();
	const put = (s, list, d) => { if (d <= pc && !seen.has(s.id) && s.id != o.not) { seen.add(s.id); out.push({star: s, list, d, rift: !!s.rift, left: leftOf(list)}) } };
	for (const x of ended(day, events)) {
		if (!inRift) put(x.star, x.list, dist(home, at(x.star)));
		if ((inRift || o.phaser) && G.inRift(x.star)) { const r = G.riftOf(x.star), list = yardsAt(r, day, events); if (list.length) put(r, list, dist(rp, at(r))) }
	}
	if (inRift || o.phaser) for (const x of standing(rp)) put(x.star, yardsAt(x.star, day, events), dist(rp, at(x.star)));
	return out.sort((a, b) => a.d - b.d || (a.star.id < b.star.id ? -1 : 1));
}

/* ---------- the pilot's record ---------- */
const record = P => { const X = P.explore = P.explore || {sys: {}, pl: {}, sold: {}, names: {}}; X.yards = X.yards || {}; X.rumours = X.rumours || {}; return X };
const trim = o => { const k = Object.keys(o); if (k.length > YARDS.keep) for (const x of k.sort((a, b) => o[a].d - o[b].d).slice(0, k.length - YARDS.keep)) delete o[x] };
/* into a system with graveyards: visited. Returns whether it is new to the pilot */
function visit(P, star, list, day) {
	if (!list || !list.length) return false; const X = record(P), e = endOf(list), was = X.yards[star.id];
	if (was && was.e === e) return false;
	X.yards[star.id] = {d: Math.floor(day), at: at(star), n: star.name, e}; trim(X.yards); return true;
}
/* what of a record is still there on a day: [{id, star, list, d, left}]. A war's is there while the same war's end is the one
   the record speaks of. What is not is left out, not deleted: in another pilot's galaxy (a wing's guest) the days and the
   wars are not the pilot's own, and theirs are there again when they come home */
function live(o, day, events) {
	const out = [];
	for (const id of Object.keys(o || {})) {
		const r = o[id]; if (r.e >= 0 && (day < r.e || day >= r.e + Ca.GRAVE.days)) continue;
		const star = realm(id.startsWith('R:') ? 'rift' : 'normal', () => T.starAt(id, r.at)), list = star ? yardsAt(star, day, events) : [];
		if (list.length && endOf(list) === r.e) out.push({id, star, list, d: r.d, left: leftOf(list)});
	}
	return out;
}
const visited = (P, day, events) => live(P.explore && P.explore.yards, day, events);
const rumours = (P, day, events) => live(P.explore && P.explore.rumours, day, events);
/* the map's marks: [{id, star, at, worlds, left, day}] */
const marks = (P, day, events) => visited(P, day, events).map(x => ({id: x.id, star: x.star, at: at(x.star), worlds: [...new Set(x.list.map(f => f.world))], left: x.left, day: x.d}));

/* ---------- rumours ---------- */
/* what a port's lounge has to sell on a day: the nearest systems with graveyards that the pilot neither knows nor is in.
   [{id, d, rift, left, age (days since the fighting ended, null: they stand), price (SU)}]; the star itself is not told */
function offers(P, star, port, day, events, o) {
	if (!port) return []; o = o || {}; const X = P.explore || {};
	const list = near(star, day, events, {phaser: !!o.phaser, not: star.id}).filter(x => x.left >= YARDS.left && !(X.yards && X.yards[x.star.id] && X.yards[x.star.id].e === endOf(x.list)) && !(X.rumours && X.rumours[x.star.id] && X.rumours[x.star.id].e === endOf(x.list)));
	const own = list.filter(x => x.rift == !!star.rift).slice(0, YARDS.perPort), far = list.filter(x => x.rift && !star.rift).slice(0, 1);
	return own.concat(far).map(x => { const st = x.left == Infinity; return {id: x.star.id, star: x.star, d: x.d, rift: x.rift, left: x.left, age: st ? null : Math.max(0, Math.floor(day) - endOf(x.list)), price: YARDS.price[st ? 'standing' : x.rift ? 'rift' : 'war'], e: endOf(x.list)} });
}
/* one bought: pay(SU) takes the money and says {ok, why}. The system's name is the pilot's */
function buy(P, offer, day, pay) {
	if (!offer) return {ok: false, why: 'That rumour is stale: nobody tells it any more.'};
	const r = pay(offer.price); if (!r.ok) return {ok: false, why: r.why == 'money' || !r.why ? 'You can\'t pay for that.' : r.why};
	const X = record(P); X.rumours[offer.id] = {d: Math.floor(day), at: at(offer.star), n: offer.star.name, e: offer.e}; trim(X.rumours);
	return {ok: true, star: offer.star};
}
/* the save's record, checked: anything unsound is dropped */
const num = v => typeof v == 'number' && Number.isFinite(v);
function clean(o) {
	if (!o || typeof o != 'object' || Array.isArray(o)) return {};
	return Object.fromEntries(Object.entries(o).filter(([k, v]) => k.length <= 60 && v && typeof v == 'object' && num(v.d) && num(v.e) && typeof v.n == 'string' && v.n.length <= 80 && Array.isArray(v.at) && v.at.length == 3 && v.at.every(num)).map(([k, v]) => [k, {d: v.d, at: v.at, n: v.n, e: v.e}]).slice(-YARDS.keep));
}
const daysWord = n => n == Infinity ? 'there for good' : 'gone in ' + Math.max(1, Math.ceil(n)) + (Math.ceil(n) <= 1 ? ' day' : ' days');

const RiftYards = {YARDS, yardsAt, leftOf, endOf, ended, near, visit, visited, rumours, marks, offers, buy, clean, daysWord};
if (isNode) module.exports = RiftYards; else root.RiftYards = RiftYards;
})(typeof window != 'undefined' ? window : this);
