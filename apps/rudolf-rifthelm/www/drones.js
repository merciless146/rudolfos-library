/* ===== Rifthelm: collector drones (docs/plan-rifthelm-big-ships.md, Part 6, item 5) =====
   The owner, 2026-12-30: "add an internal module that sends small drones designed specifically for retrieving
   cargo/ore/escape-pods/etc to automatically retrieve cargo within a certain proximity (higher range and more drones at
   better grades). Make the modules exclusive to L/XL/Cap ships and have them replace the tractor beam system used for
   Medium and below ships." And: a filter window for what they take; deployed by a slot and, with a setting, by
   themselves; "if the ship goes into cruise before a drone completes its collection and returns to the ship, the drone is
   destroyed"; lost drones rebuild; for piracy, "send drones to target and latch onto an opposing ship's cargo hatch
   directly to force a malfunction that drops cargo from the targeted ship."

   Pure: plain data, no page. A bay D: {grade, list: [{i, st, p, job, hold, t}], want, build}. A drone's st:
   'aboard', 'out' (flying to what it was sent for), 'fast' (fastened on a hatch), 'back' (coming home), 'lost'.
   What can be fetched is a canister of the game's own (canisters.js): {id, p, v, good, ore, pod, ...}. A drone carries
   one at a time; the game takes it aboard when the drone hands it over at the hatch (event 'deliver').
   The plan asked for grades E to A; the game's modules have the grades C, B and A, so those are the three (*start*).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const DRONE = {reach: {C: 1500, B: 3750, A: 6000}, count: {C: 2, B: 5, A: 8}, speed: 150, grab: 12, home: 14, rebuild: 180,
	latch: 8, shields: 0.5, skip: 60, away: 1.25, shot: 0.04, latchReach: 1};
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], len = a => Math.hypot(a[0], a[1], a[2]);
const gradeOf = g => DRONE.count[g] ? g : 'C';
const reach = g => DRONE.reach[gradeOf(g)], most = g => DRONE.count[gradeOf(g)];
function create(grade) { const g = gradeOf(grade), list = []; for (let i = 0; i < most(g); i++) list.push({i, st: 'aboard', p: null, job: null, hold: null, t: 0}); return {grade: g, list, want: false, build: 0} }
const count = D => { const o = {aboard: 0, out: 0, lost: 0, all: D.list.length}; for (const d of D.list) o[d.st == 'aboard' ? 'aboard' : d.st == 'lost' ? 'lost' : 'out']++; return o };

/* ----- the filter: what they take. F: {no: [keys not ticked], legal: leave what is illegal here} -----
   A thing's key is its good by name, or 'pod' (an escape pod) or 'salvage' (a black box, a module, a mission's own cargo). */
const SPECIAL = ['pod', 'salvage'];
const keyOf = c => c.pod ? 'pod' : c.module || c.mesh == 'blackbox' || c.take ? 'salvage' : c.good;
const filter = F => ({no: Array.isArray(F && F.no) ? F.no.filter(k => typeof k == 'string') : [], legal: !!(F && F.legal)});
function wants(F, c, illegal) { F = F || {no: []}; const k = keyOf(c); if (!k || (F.no || []).includes(k)) return false; return !(F.legal && SPECIAL.indexOf(k) < 0 && illegal && illegal(c.good)) }
const tick = (F, key, on) => { const no = (F.no || []).filter(k => k != key); if (!on) no.push(key); return {no, legal: !!F.legal} };
const all = (F, keys, on) => ({no: on ? [] : keys.slice(), legal: !!(F && F.legal)});

/* ----- deploying, recalling, losing ----- */
function deploy(D, on) { D.want = on == null ? !D.want : !!on; return D.want }
function lose(D, d, out) { if (d.st == 'aboard' || d.st == 'lost') return false; if (d.hold) { d.hold.byDrone = false; if (out) out.push({type: 'drop', can: d.hold, i: d.i}) } d.hold = null; d.job = null; d.p = null; d.st = 'lost'; return true }
/* the ship enters cruise: every drone not aboard is destroyed; what it held is left where it was. Gives how many */
function cruise(D, out) { let n = 0; for (const d of D.list) if (lose(D, d, out)) n++; return n }
const hit = (D, i, out) => { const d = D.list[i]; return !!d && lose(D, d, out) };

/* ----- a step -----
   ship: {p, v, hatch (where they come and go)}. cans: the canisters in space. o: {filter, illegal(good), room (the hold
   or the refinery can take more), now, rnd, latch: null | {id, p, v, r, shield (0 to 1), armed}}.
   Gives the events: {type: 'launch' | 'grab' | 'deliver' | 'home' | 'drop' | 'lost' | 'rebuilt' | 'fast' | 'spill' | 'shields', i, can?, id?}. */
function step(D, ship, cans, dt, o) {
	o = o || {}; const out = [], F = o.filter || {no: []}, R = reach(D.grade), now = o.now || 0, rnd = o.rnd || Math.random, at = ship.hatch || ship.p, L = o.latch || null;
	/* lost drones are rebuilt aboard, one at a time */
	if (D.list.some(d => d.st == 'lost')) { D.build += dt; if (D.build >= DRONE.rebuild) { D.build = 0; const d = D.list.find(x => x.st == 'lost'); d.st = 'aboard'; out.push({type: 'rebuilt', i: d.i}) } } else D.build = 0;
	const live = new Set(cans), taken = new Set(D.list.filter(d => d.job && d.job.can).map(d => d.job.can)), latchOk = !!L && !(L.shield > DRONE.shields);
	const free = () => cans.filter(c => !taken.has(c) && !c.byDrone && !(c.skip > now) && wants(F, c, o.illegal) && len(sub(c.p, at)) <= R).sort((a, b) => len(sub(a.p, at)) - len(sub(b.p, at)));
	if (L && !latchOk && D.list.some(d => d.job && d.job.latch)) out.push({type: 'shields', id: L.id});
	let pool = null;
	for (const d of D.list) {
		if (d.st == 'lost') continue;
		if (d.st == 'aboard') {
			if (!D.want) continue;
			if (latchOk && len(sub(L.p, at)) <= R * DRONE.latchReach) { d.st = 'out'; d.p = at.slice(); d.job = {latch: L.id}; d.t = 0; out.push({type: 'launch', i: d.i, id: L.id}); continue }
			if (L || o.room === false) continue;   /* (ordered on to a hatch, they wait for it; no room, they stay aboard) */
			pool = pool || free(); const c = pool.shift(); if (!c) continue;
			taken.add(c); d.st = 'out'; d.p = at.slice(); d.job = {can: c}; out.push({type: 'launch', i: d.i, can: c}); continue;
		}
		/* flying: speeds are against the ship, so a drone keeps up with it */
		const fly = to => { const w = sub(to, d.p), k = len(w), stp = DRONE.speed * dt; d.p = add(k <= stp ? to.slice() : add(d.p, mul(w, stp / k)), mul(ship.v || [0, 0, 0], dt)); return Math.max(0, k - stp) };
		if (d.st == 'out' && d.job && d.job.can) {
			const c = d.job.can;
			if (!D.want || !live.has(c) || c.byDrone || len(sub(c.p, at)) > R * DRONE.away) { d.job = null; d.st = 'back' }
			else if (fly(c.p) <= DRONE.grab) { d.hold = c; c.byDrone = true; d.job = null; d.st = 'back'; out.push({type: 'grab', i: d.i, can: c}) }
		} else if ((d.st == 'out' || d.st == 'fast') && d.job && d.job.latch) {
			if (!D.want || !L || L.id != d.job.latch || !latchOk) { d.job = null; d.st = 'back' }
			else if (L.armed && rnd() < DRONE.shot * dt) { lose(D, d, out); out.push({type: 'lost', i: d.i, id: L.id}) }
			else if (d.st == 'out') { if (fly(L.p) <= DRONE.grab + (L.r || 0) * 0.3) { d.st = 'fast'; d.t = 0; out.push({type: 'fast', i: d.i, id: L.id}) } }
			else { d.p = L.p.slice(); d.t += dt; if (d.t >= DRONE.latch) { d.t -= DRONE.latch; out.push({type: 'spill', i: d.i, id: L.id}) } }
		} else if (d.st == 'out' || d.st == 'fast') { d.job = null; d.st = 'back' }
		if (d.st == 'back') {
			const left = fly(at); if (d.hold) { if (!live.has(d.hold)) d.hold = null; else { d.hold.p = d.p.slice(); d.hold.pos = d.hold.p; d.hold.v = (ship.v || [0, 0, 0]).slice() } }
			if (left <= DRONE.home) { const c = d.hold; d.hold = null; d.p = null; d.st = 'aboard'; if (c) { c.p = at.slice(); c.pos = c.p; out.push({type: 'deliver', i: d.i, can: c}) } else out.push({type: 'home', i: d.i}) }
		}
	}
	return out;
}
/* the game could not take what a drone handed over (the hold is full, no refinery): it is let go, and left alone a while */
function refused(c, now) { c.byDrone = false; c.skip = now + DRONE.skip }
/* how long a fetch takes, there and back, from so far off (s) */
const trip = d => 2 * Math.max(0, d) / DRONE.speed;
/* the slot's words: how many are out, aboard and being rebuilt */
function say(D) { const n = count(D); return {out: n.out, aboard: n.aboard, lost: n.lost, all: n.all, on: D.want} }

const RiftDrones = {DRONE, SPECIAL, reach, most, create, count, keyOf, filter, wants, tick, all, deploy, cruise, hit, step, refused, trip, say};
if (typeof module != 'undefined' && module.exports) module.exports = RiftDrones; else root.RiftDrones = RiftDrones;
})(typeof window != 'undefined' ? window : this);
