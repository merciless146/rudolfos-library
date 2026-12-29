/* ===== Rifthelm: cargo canisters and the cargo hatch (docs/plan-rifthelm.md, "Cargo hatch and canisters").
   Goods loose in space are canisters: one tonne of one good each, drifting and tumbling. They come from wrecks
   (traders carry the most), and from a hold spilling through a broken hatch.
   - Most ships (every one with a hold) have a cargo hatch on the belly. The pilot opens and shuts it. Open, the ship
     drops into its scooping trim (flight.js: slow, with fine turning), and a canister that drifts into the hatch,
     slowly enough, is taken aboard if the hold has room.
   - In combat it's the hatch that takes hits, not the hold. A broken hatch is stuck open: the ship is held to its
     scooping trim, can't scoop (the mechanism is wrecked), and the hold spills a tonne every 8 s, as canisters
     drifting away behind.
   - Canisters last 15 minutes, then break up (c.keep: those lying at a crash site stay while you do).
   - Ship graveyards (docs/plan-rifthelm-materials.md, Part 2, item 5; below): when the fighting over a system ends, one
     to three fields of the two sides' wrecks lie over its worlds for up to 14 game days, thinning as they are picked
     over. The model only: which systems, when, which wrecks, how much each still holds and what comes loose. play.js
     places and draws them as it does an assault's wreck.
   - Standing graveyards (docs/plan-rifthelm-ultra-worlds.md, Part 9, item 2; YARD below): a system of the Rift with a
     Wasteland world has one to three for good, of wrecks of both makes; what a pilot takes comes back over 30 days.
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
		if (t - c.born > CAN.life && !c.take && !c.keep) { list.splice(i, 1); continue }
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
		const held = Object.values(P.cargo).reduce((t, q) => t + q, 0) + (P.missions || []).reduce((t, m) => t + (m && m.kind == 'distress' && !m.done && !m.delivered && m.aboard > 0 ? m.aboard : 0), 0) + ((P.salvage && P.salvage.pods) || []).length;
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
function graveyards(star, day, events) { return warYards(star, day, events).concat(standing(star)) }
function warYards(star, day, events) {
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

/* ---------- standing graveyards: Wasteland systems (the Ultra worlds plan, Part 9, item 2) ----------
   "Fields of debris with destroyed/mangled ships of both Humanoid and Riftborne origin, spawning cargo canisters of
   high-value/rare crafting resources that refresh over a month of in-game time" (the owner). They are no war's: they were
   always there. The fields follow from the star alone, so every pilot finds the same ones, and nobody picks them over
   but the pilot: what one pilot takes is missing for that pilot only, and comes back evenly over YARD.back game days.
   *start* values. fields, wrecks, tons, big, spread: as GRAVE's; pu: the share of canisters that hold plutonium; cargo: by
   whose ship it was, the materials crafting is to use and the dearest goods (never the Precursors' relics: those are the
   ruins' and the Riftborn's own). */
const YARD = {back: 30, fields: [1, 3], wrecks: [4, 7], tons: [8, 24], big: 1.6, pu: 1 / 15, spread: [1500, 6000],
	cargo: {living: ['Titanium', 'Titanium', 'Beryllium', 'Beryllium', 'Lithium', 'Lithium', 'Electronics', 'Electronics', 'Gold', 'Diamond'], riftborn: ['Nullite', 'Nullite', 'Voidglass', 'Aetherium']}};
/* a system's standing graveyards: as `graveyards` lists a war's, with standing: true and neither an end nor days left. The
   first lies over a Wasteland world, the others over the system's other worlds; each has wrecks of both makes (power: a
   great power's fleet, one to a field, or 'riftborn'), a large one of each first */
function standing(star) {
	if (!G.wasteland(star)) return [];
	const worlds = G.system(star).planets.filter(p => !p.moon), laid = worlds.filter(p => p.type == 'Wasteland'), M = F.majors();
	const r = G.rng(G.hashStr('standing graveyard:' + star.id)), n = gSpan(r, YARD.fields), pool = worlds.slice(), out = [];
	for (let f = 0; f < n; f++) {
		const from = f == 0 ? laid : pool.length ? pool : worlds, w = from[Math.floor(r() * from.length)], id = 'gw:' + star.id + ':' + f, k = gSpan(r, YARD.wrecks), a0 = r() * 6.283, fleet = M[Math.floor(r() * M.length)].id, wrecks = [];
		if (pool.includes(w)) pool.splice(pool.indexOf(w), 1);
		for (let i = 0; i < k; i++) {
			const big = i < 2, rift = big ? i == 1 : r() < 0.5;
			wrecks.push({id: id + ':' + i, power: rift ? 'riftborn' : fleet, big, pick: r(), tons: Math.round(gSpan(r, YARD.tons) * (big ? YARD.big : 1)), ang: a0 + (i + (r() - 0.5) * 0.5) * 6.283 / k, rad: YARD.spread[0] + r() * (YARD.spread[1] - YARD.spread[0]), high: (r() * 2 - 1) * 900, turn: [r(), r(), r()]});
		}
		out.push({id, world: w.name, standing: true, ended: null, age: 0, left: null, war: null, sides: [fleet, 'riftborn'], rift: true, wrecks});
	}
	return out;
}
/* what a pilot took from a standing wreck is counted by the day it was taken, under a key of its own in P.mined (each count
   only ever rises, as every count there must for two copies of a galaxy to be put together: save.js) */
const yardKey = (id, pilot, day) => 'wreck|' + id + '|' + (pilot || 'p') + '|' + Math.floor(day);
/* the tonnes missing from it now for this pilot: a day's takings come back evenly, the last of them YARD.back days on */
function yardGone(id, mined, pilot, day) {
	let t = 0; const d0 = Math.floor(day);
	if (mined) for (let d = d0 - YARD.back + 1; d <= d0; d++) { const n = mined[yardKey(id, pilot, d)]; if (n > 0) t += n * (1 - (day - d) / YARD.back) }
	return Math.ceil(t - 1e-9);
}
const yardLeft = (w, mined, pilot, day) => Math.max(0, w.tons - yardGone(w.id, mined, pilot, day));
/* takings that have come back are no longer worth keeping */
function yardPrune(mined, day) { for (const k in mined) if (k.startsWith('wreck|gw:') && Math.floor(day) - (+k.slice(k.lastIndexOf('|') + 1)) >= YARD.back) delete mined[k]; return mined }
/* the good in its k-th canister (another month, another cargo: what comes back is not the same again) */
function yardGood(w, k, day) {
	const r = G.rng(G.hashStr('standing:' + w.id + ':' + k + ':' + Math.floor((day || 0) / YARD.back))), l = YARD.cargo[w.power == 'riftborn' ? 'riftborn' : 'living'];
	return r() < YARD.pu ? 'Plutonium' : l[Math.floor(r() * l.length)];
}

const RiftCanisters = {CAN, make, wreck, step, hatchAt, scoop, spill, GRAVE, warPoint, warEnded, graveyards, graveOthers, graveLeft, graveGood, YARD, standing, yardKey, yardGone, yardLeft, yardPrune, yardGood};
if (isNode) module.exports = RiftCanisters; else root.RiftCanisters = RiftCanisters;
})(typeof window != 'undefined' ? window : this);
