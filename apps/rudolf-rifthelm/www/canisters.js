/* ===== Rifthelm: cargo canisters and the cargo hatch (docs/plan-rifthelm.md, "Cargo hatch and canisters").
   Goods loose in space are canisters: one tonne of one good each, drifting and tumbling. They come from wrecks
   (traders carry the most), and from a hold spilling through a broken hatch.
   - Most ships (every one with a hold) have a cargo hatch on the belly. The pilot opens and shuts it. Open, the ship
     drops into its scooping trim (flight.js: slow, with fine turning), and a canister that drifts into the hatch,
     slowly enough, is taken aboard if the hold has room.
   - In combat it's the hatch that takes hits, not the hold. A broken hatch is stuck open: the ship is held to its
     scooping trim, can't scoop (the mechanism is wrecked), and the hold spills a tonne every 8 s, as canisters
     drifting away behind.
   - Canisters last 15 minutes, then break up.
   - Ship graveyards (docs/plan-rifthelm-materials.md, Part 2, item 5; below): when the fighting over a system ends, one
     to three fields of the two sides' wrecks lie over its worlds for up to 14 game days, thinning as they are picked
     over. The model only: which systems, when, which wrecks, how much each still holds and what comes loose. play.js
     places and draws them as it does an assault's wreck.
   Pure functions on plain data; deterministic given the random source. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const E = isNode ? require('./economy.js') : root.RiftEconomy, G = isNode ? require('./galaxy.js') : root.RiftGalaxy, F = isNode ? require('./factions.js') : root.RiftFactions;
const CAN = {life: 900, reach: 18, speed: 20, spill: 8, drift: 6, tumble: 0.8};
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], len = a => Math.hypot(a[0], a[1], a[2]);
const rv = (rnd, k) => [(rnd() * 2 - 1) * k, (rnd() * 2 - 1) * k, (rnd() * 2 - 1) * k];
let N = 0;

/* one canister of a good, at p, moving with v plus a little scatter */
function make(good, p, v, t, rnd) {
	rnd = rnd || Math.random;
	return {id: 'c' + (N++), kind: 'canister', good, name: good + ' canister', p: p.slice(), pos: p.slice(), v: add(v || [0, 0, 0], rv(rnd, CAN.drift)), radius: 1.5,
		spin: rv(rnd, CAN.tumble), angle: rnd() * 6.283, born: t || 0};
}
/* what a wreck leaves: traders their cargo, pirates some loot, navy ships munitions, depots a lot of munitions */
function wreck(role, ship, rnd) {
	rnd = rnd || Math.random;
	const goods = Object.keys(E.GOODS).filter(g => g != 'Artefacts' && g != 'Plutonium' && !(E.RIFT_GOODS || []).includes(g)), pick = () => goods[Math.floor(rnd() * goods.length)];
	const room = Math.max(0, ship.cargo || 0), cap = n => Math.min(n, Math.max(0, Math.round(room / 2)) || n);
	let out = [];
	if (role == 'trader') { const g = pick(), k = cap(3 + Math.floor(rnd() * 6)); for (let i = 0; i < k; i++) out.push(rnd() < 0.7 ? g : pick()) }
	else if (role == 'pirate') { const k = Math.floor(rnd() * 4); for (let i = 0; i < k; i++) out.push(pick()) }
	else if (role == 'navy' || role == 'patrol') { if (rnd() < 0.4) out.push('Munitions') }
	/* the Riftborn: what they carry is the Rift's own */
	else if (role == 'riftborn') { const rg = ['Nullite', 'Nullite', 'Voidglass', 'Aetherium'], k = 1 + Math.floor(rnd() * 3); for (let i = 0; i < k; i++) out.push(rnd() < 0.08 ? 'Precursor Relics' : rg[Math.floor(rnd() * rg.length)]) }
	else if (role == 'depot') { const k = 4 + Math.floor(rnd() * 5); for (let i = 0; i < k; i++) out.push('Munitions') }
	return out;
}
/* drift and tumble; old canisters break up */
/* (grav: optional, (p) => the gravity there (scene.js gravityAt); ground: optional, (c) => holds it at a world's surface) */
function step(list, t, dt, grav, ground) {
	for (let i = list.length - 1; i >= 0; i--) {
		const c = list[i];
		if (t - c.born > CAN.life && !c.take) { list.splice(i, 1); continue }
		if (grav && !c.take) c.v = add(c.v, mul(grav(c.p), dt));
		c.p = add(c.p, mul(c.v, dt)); if (ground) ground(c); c.pos = c.p; c.angle += len(c.spin) * dt;
	}
}
/* where the hatch is: under the belly, a third of the way back */
function hatchAt(s, down, back) { return add(add(s.p, mul(down, s.radius * 0.35)), mul(back, s.radius * 0.3)) }
/* the scoop: with the hatch open and working, canisters near the hatch and slow enough relative to the ship come
   aboard while there's room. Returns {got: [goods], full: bool, fast: bool}. The hold: P.cargo, P.cost (SU paid per
   tonne, averaged: scooped goods cost nothing). down/back: the ship's belly and tail directions in the world */
function scoop(list, s, down, back, P, capacity, opts) {
	const out = {got: [], full: false, fast: false, ore: [], noRefinery: false, binsFull: false}, at = hatchAt(s, down, back);
	for (let i = list.length - 1; i >= 0; i--) {
		const c = list[i];
		if (len(sub(c.p, at)) > CAN.reach + s.radius * 0.3) continue;
		if (len(sub(c.v, s.v)) > CAN.speed) { out.fast = true; continue }
		/* ore goes to the refinery (mining.js), not straight to the hold */
		if (c.ore) {
			const r = opts && opts.refine ? opts.refine(c.good, c.ore) : {ok: false, why: 'no refinery'};
			if (!r.ok) { if (r.why == 'no refinery') out.noRefinery = true; else out.binsFull = true; continue }
			out.ore.push({good: c.good, t: c.ore, made: r.made}); list.splice(i, 1); continue;
		}
		/* a module (an alien relay from a ruin) goes to storage, not the hold */
		if (c.module) { (P.stored = P.stored || []).push(c.module); out.got.push(c.good); list.splice(i, 1); continue }
		const held = Object.values(P.cargo).reduce((t, q) => t + q, 0) + (P.missions || []).reduce((t, m) => t + (m && m.kind == 'distress' && !m.done && !m.delivered && m.aboard > 0 ? m.aboard : 0), 0);
		if (held + 1 > capacity) { out.full = true; continue }
		/* a mission's own cargo (distress.js): it goes to its mission, not among the hold's goods */
		if (c.take) { c.take(); out.got.push(c.good); list.splice(i, 1); continue }
		const have = P.cargo[c.good] || 0;
		P.cost[c.good] = have ? (P.cost[c.good] || 0) * have / (have + 1) : 0;
		P.cargo[c.good] = have + 1;
		out.got.push(c.good); list.splice(i, 1);
	}
	return out;
}
/* a broken hatch: a tonne slips out every 8 s (the commonest good first), as a canister drifting off behind.
   acc: {t} carried between calls. Returns the canisters made */
function spill(P, s, back, t, dt, acc, rnd) {
	acc.t = (acc.t || 0) + dt;
	const out = [];
	while (acc.t >= CAN.spill) {
		acc.t -= CAN.spill;
		const g = Object.keys(P.cargo).filter(k => P.cargo[k] > 0).sort((a, b) => P.cargo[b] - P.cargo[a])[0];
		if (!g) { acc.t = 0; break }
		P.cargo[g]--; if (!P.cargo[g]) { delete P.cargo[g]; delete P.cost[g] }
		out.push(make(g, add(s.p, mul(back, s.radius * 0.8)), add(s.v, mul(back, 4)), t, rnd));
	}
	return out;
}


/* ---------- ship graveyards (the materials plan, Part 2, item 5) ----------
   Where and when: a system in a contested zone is fought over while the front's key system nearest to it is (factions.js
   contestedHolder: `fighting`). The day that stops, the system's war has ended: graveyards lie there from that day for
   GRAVE.days game days. All of it follows from the seed and the war's own record (the players' war effort with it), so
   it is the same for every pilot and nothing is stored but what a pilot has taken (P.mined, as for any wreck).
   The Rift has no powers and no wars of its own: a star of the Rift has graveyards when its other self in the normal
   galaxy does, of the same two sides' ships, with the Rift's own goods among their cargo.
   *start* values. fields, wrecks: how many, from-to; tons: what a wreck holds as the fighting ends (the first of a field
   is a larger ship: `big` times as much); life: the game days until a wreck is picked clean by others (one wreck of the
   first field lasts the whole 14); pu, puRift: the share of canisters that hold plutonium; rift: the share of the others
   that hold one of the Rift's goods, in the Rift; spread: how far a field's wrecks lie from its middle, m. */
const GRAVE = {days: 14, fields: [1, 3], wrecks: [3, 5], tons: [6, 20], big: 1.6, life: [7, 14], pu: 1 / 40, puRift: 1 / 30, rift: 0.3, spread: [1500, 5000],
	cargo: ['Munitions', 'Munitions', 'Munitions', 'Fuel', 'Fuel', 'Machinery', 'Machinery', 'Electronics', 'Titanium', 'Aluminum', 'Iron', 'Iron'],
	riftCargo: ['Nullite', 'Nullite', 'Voidglass', 'Aetherium']};
const gSpan = (r, [a, b]) => a + Math.floor(r() * (b - a + 1));
/* where a star's war is: its place in the normal galaxy (the Rift's stars by their other selves); none at the Maw */
const warPoint = star => !star || star.heart ? null : star.rift ? G.fromRift([star.x, star.y, star.z]) : [star.x, star.y, star.z];
/* the war that ended in a system within the last GRAVE.days days: {day: the first day without fighting, war, sides: the
   two powers, key: the front's key system}, or null (never fought over, still fought over, or quiet for longer).
   events: the players' war effort (P.warEvents) */
function warEnded(star, day, events) {
	const p = warPoint(star); if (!p) return null;
	const c = F.claimAt(p); if (!c.contested) return null;
	const d0 = Math.floor(day), at = d => F.contestedHolder(p, d, events), now = at(d0);
	if (!now.war || now.fighting) return null;
	for (let k = 1; k <= GRAVE.days && d0 - k >= 0; k++) if (at(d0 - k).fighting) return {day: d0 - k + 1, war: now.war, sides: c.contested.slice(0, 2), key: now.key};
	return null;
}
/* the graveyards in a system on a day: [{id, world: the planet it lies over, ended, age, left: days until the last of them
   is gone, war, sides, rift, wrecks: [{id, power: whose ship, big, pick: 0..1 (which hull of its size, play.js), tons, life,
   ang, rad, high: its place in the field, turn: how it lies}]}]. A wreck is listed until others have picked it clean */
function graveyards(star, day, events) {
	const e = warEnded(star, day, events); if (!e) return [];
	const worlds = G.system(star).planets.filter(p => !p.moon); if (!worlds.length) return [];
	const age = day - e.day, r = G.rng(G.hashStr('graveyard:' + star.id + ':' + e.day)), n = gSpan(r, GRAVE.fields), pool = worlds.slice(), out = [];
	for (let f = 0; f < n; f++) {
		const w = pool.length ? pool.splice(Math.floor(r() * pool.length), 1)[0] : worlds[Math.floor(r() * worlds.length)];
		const id = 'gy:' + star.id + ':' + e.day + ':' + f, k = gSpan(r, GRAVE.wrecks), wrecks = [], a0 = r() * 6.283;
		for (let i = 0; i < k; i++) {
			const big = i == 0, tons = Math.round(gSpan(r, GRAVE.tons) * (big ? GRAVE.big : 1)), life = f == 0 && i == 0 ? GRAVE.days : GRAVE.life[0] + r() * (GRAVE.life[1] - GRAVE.life[0]);
			const x = {id: id + ':' + i, power: e.sides[r() < 0.5 ? 0 : 1], big, pick: r(), tons, life, ang: a0 + (i + (r() - 0.5) * 0.5) * 6.283 / k, rad: GRAVE.spread[0] + r() * (GRAVE.spread[1] - GRAVE.spread[0]), high: (r() * 2 - 1) * 900, turn: [r(), r(), r()]};
			if (age < life) wrecks.push(x);
		}
		if (wrecks.length) out.push({id, world: w.name, ended: e.day, age, left: Math.max(...wrecks.map(x => x.life)) - age, war: e.war, sides: e.sides, rift: !!star.rift, wrecks});
	}
	return out;
}
/* what a graveyard's wreck still holds: others pick it over as the days pass (evenly, clean at its `life`), and what this
   galaxy's pilots took is gone too (taken: P.mined's count for it) */
const graveOthers = (w, age) => Math.min(w.tons, Math.floor(w.tons * Math.max(0, age) / w.life));
const graveLeft = (w, age, taken) => Math.max(0, w.tons - graveOthers(w, age) - (taken || 0));
/* the good in its k-th canister: what the fleets carried; in the Rift some of the Rift's own goods; plutonium the rarest
   find in normal space, and a little oftener in the Rift */
function graveGood(w, k, rift) {
	const r = G.rng(G.hashStr('grave:' + w.id + ':' + k)), of = l => l[Math.floor(r() * l.length)];
	if (r() < (rift ? GRAVE.puRift : GRAVE.pu)) return 'Plutonium';
	return rift && r() < GRAVE.rift ? of(GRAVE.riftCargo) : of(GRAVE.cargo);
}

const RiftCanisters = {CAN, make, wreck, step, hatchAt, scoop, spill, GRAVE, warPoint, warEnded, graveyards, graveOthers, graveLeft, graveGood};
if (isNode) module.exports = RiftCanisters; else root.RiftCanisters = RiftCanisters;
})(typeof window != 'undefined' ? window : this);
