/* ===== Rifthelm: Flashpoint: people in the orbit over a battle (docs/plan-flashpoint-stage-d.md Part D8) =====
   A room has two layers: the battle on the ground, which its host's game runs (fp-net.js), and the fight in orbit over it, which the
   game of one of its pilots runs in Rifthelm (the lead's, net.js). This is what the two tell each other, four times a second, and what
   the ground makes of it. No page and no network in it: node plays it whole (tests/flashpoint_air_t.js).
   - Down to every pilot (ground()): the orbit's control, both capital ships' hulls and whose shields are down, who holds the cannon,
     its pulses on their way up, and what the squads have called: strikes, supply drops and strafing runs, each with its place; and the
     runs their own squads ask of the pilots (fp-strike.js), each by its number.
   - Up from the lead (its report): who is flying, and since that game took the orbit over: what each side has lost (fighters, escorts,
     a capital ship's shield generator and turrets put out), how much of each capital ship's hull people's guns took, and whose shields are down.
     Counts from a start, not news of one loss: one message more or less changes nothing. And the runs flown lately, by number and pilot: said
     again until they are off the list, and each can count once.
   - The ground's host keeps the assault's state, so it decides what a report is worth (hear()): nothing negative or without end, each
     kind of loss only so fast (POOL), and people move the control by PUSH at most, for or against a side, in one battle. People's guns
     take at most HULL of a capital ship and never its last tenth: the cannon sinks it.
   - While somebody flies, the computer's own orbit stands still (fp-orbit.js step). When the last is gone, or nothing is heard for QUIET s,
     it goes on from where they left it, and a ship they stripped has its shields back REPAIR s later.
   Everything here is from another computer until it is looked at (report(), heard()). GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Sr = isNode ? require('./fp-strike.js') : root.RiftFpStrike;
/* *start* values. SIDE: pilots a side; EVERY: s between two words; QUIET: s without a report until the computer has the orbit again; REPAIR: s
   until a stripped ship's crew has its shields up, with nobody over it (Rifthelm's orbit.js); WORTH: what a loss moves the control (the same
   there); POOL: [how many of a kind may be lost at once, s for each after that]; HULL: the most of a ship people's guns take in a battle, FLOOR
   what they leave of it, RATE their share a second and BURST at once */
const AIR = {SIDE: 4, FIRST: 16, EVERY: 0.25, QUIET: 5, REPAIR: 120, WORTH: [0.02, 0.06, 0.15, 0.1], POOL: [[4, 4], [2, 20], [1, 60], [1, 60]], PUSH: 0.3, HULL: 0.25, FLOOR: 0.1, RATE: 0.002, BURST: 0.03, MARKS: 12, RUNS: 8 /* runs flown, told at once */};
const fin = x => typeof x == 'number' && isFinite(x), num = (x, lo, hi, d) => fin(x) ? Math.max(lo, Math.min(hi, x)) : d, r = (x, n) => Math.round(x * n) / n, obj = o => !!o && typeof o == 'object' && !Array.isArray(o), other = s => s == 'A' ? 'B' : 'A', SIDES = ['A', 'B'];
const pilot = id => Number.isInteger(id) && id >= AIR.FIRST && id < AIR.FIRST + AIR.SIDE * 2;
/* does this battle have an orbit for people to fight in: one joined to an assault (its brief, or the battle itself) */
const has = b => !!(b && b.orbit && (b.mode == 'koth' || b.mode == 'dread'));

/* ---------- down: the ground as the pilots are told it ---------- */
function ground(S) {
	const C = S.calls || {strikes: [], drops: [], runs: []}, t = S.t, at = q => ({n: q.n, s: q.side, x: r(q.x, 10), z: r(q.z, 10)});
	const m = [...C.strikes.filter(q => !q.done).map(q => Object.assign(at(q), {k: 'strike', l: r(q.land - t, 10)})), ...C.runs.filter(q => !q.done).map(q => Object.assign(at(q), {k: 'strafe', dx: r(q.dx, 100), dz: r(q.dz, 100), l: r(q.start - t, 10)})), ...C.drops.filter(q => t < q.land + 5).map(q => Object.assign(at(q), {k: 'drop', l: r(q.land - t, 10)}))];
	return {k: 'gr', T: r(t, 10), c: S.orbit ? r(S.orbit.c, 1e3) : 0, h: SIDES.map(s => r(S.hull[s], 1e4)), x: SIDES.map(s => S.stripped && S.stripped[s] ? 1 : 0), g: S.ring && S.ring.held || (S.dr ? S.dr.def : null), q: S.pulses.filter(q => !q.landed).slice(-6).map(q => [q.side, r(t - q.t0, 100)]), m: m.slice(-AIR.MARKS), r: (C.asks || []).filter(q => !q.who).map(q => [q.n, q.side, q.kind, q.kind == 'dread' ? -1 : Math.max(0, Math.round(q.until - t))]), o: S.over ? 1 : 0, w: S.over ? S.winner || null : null} }
/* ...as a pilot's game hears it; null: not that */
function heard(m) {
	if (!obj(m) || !fin(m.T) || !Array.isArray(m.h) || !Array.isArray(m.x)) return null; const side = s => s === 'A' || s === 'B' ? s : null, L = a => Array.isArray(a) ? a : [];
	const asks = L(m.r).slice(0, 4).filter(q => Array.isArray(q) && Number.isInteger(q[0]) && q[0] > 0 && side(q[1]) && ['strafe', 'drop', 'dread'].includes(q[2])).map(q => ({n: q[0], side: q[1], kind: q[2], left: q[2] == 'dread' ? null : num(q[3], 0, 600, 0)}));
	return {asks, t: num(m.T, 0, 1e5, 0), c: num(m.c, -1, 1, 0), hull: {A: num(m.h[0], 0, 1, 1), B: num(m.h[1], 0, 1, 1)}, stripped: {A: !!m.x[0], B: !!m.x[1]}, held: side(m.g), over: !!m.o, winner: side(m.w),
		pulses: L(m.q).slice(0, 6).filter(q => Array.isArray(q) && side(q[0]) && fin(q[1])).map(q => ({side: q[0], age: num(q[1], 0, 60, 0)})),
		marks: L(m.m).slice(0, AIR.MARKS).filter(q => obj(q) && side(q.s) && ['strike', 'strafe', 'drop'].includes(q.k) && Number.isInteger(q.n) && fin(q.x) && fin(q.z)).map(q => ({n: q.n, side: q.s, kind: q.k, x: num(q.x, -5e3, 5e3, 0), z: num(q.z, -5e3, 5e3, 0), left: num(q.l, -10, 60, 0), dx: q.k == 'strafe' ? num(q.dx, -1, 1, 0) : 0, dz: q.k == 'strafe' ? num(q.dz, -1, 1, 1) : 0}))} }

/* ---------- up: the lead's report ---------- */
/* o: {fly: [seats], lost: {A: [fighters, escorts, shields, turrets], B}, hull: {A: share taken, B}, stripped: {A, B}, runs: [[n, seat]]}: the lead's own count */
/* (u, not f: the relay writes a message's sender there; and T above, for its kind is t) */
const tell = o => ({k: 'ob', u: (o.fly || []).filter(pilot), l: SIDES.map(s => [0, 1, 2, 3].map(i => Math.floor(num(o.lost && o.lost[s] && o.lost[s][i], 0, 1e4, 0)))), d: SIDES.map(s => r(num(o.hull && o.hull[s], 0, 1, 0), 1e4)), x: SIDES.map(s => o.stripped && o.stripped[s] ? 1 : 0), ...(o.runs && o.runs.length ? {r: o.runs.slice(-AIR.RUNS)} : {})});
function report(m) {
	const two = (a, f) => Array.isArray(a) && a.length == 2 && a.every(f); if (!obj(m) || !Array.isArray(m.u) || m.u.length > AIR.SIDE * 2 || !m.u.every(pilot) || !two(m.l, q => Array.isArray(q) && q.length == 4 && q.every(n => Number.isInteger(n) && n >= 0 && n <= 1e4)) || !two(m.d, n => fin(n) && n >= 0 && n <= 1) || !two(m.x, n => n === 0 || n === 1) || (m.r != null && !(Array.isArray(m.r) && m.r.length <= AIR.RUNS && m.r.every(q => Array.isArray(q) && q.length == 2 && Number.isInteger(q[0]) && q[0] > 0 && pilot(q[1]))))) return null;
	return {fly: [...new Set(m.u)], lost: {A: m.l[0], B: m.l[1]}, hull: {A: m.d[0], B: m.d[1]}, stripped: {A: !!m.x[0], B: !!m.x[1]}, runs: m.r || []} }

/* ---------- the ground's host: what a report does ---------- */
/* over the battle S. sideOf(id): the side a pilot in the room is on, or null; nameOf(id). t: this battle's own clock throughout */
function over(S, sideOf, nameOf) {
	const X = {at: -1e9, lead: null, last: null, push: 0, hull: {A: 0, B: 0}, fixed: {A: 0, B: 0}, refused: 0}, pool = {}, guns = {A: [AIR.BURST, 0], B: [AIR.BURST, 0]};
	for (const s of SIDES) pool[s] = AIR.POOL.map(p => [p[0], 0]);
	const strip = (s, on) => { if (S.stripped[s] == on) return; S.stripped[s] = on; S.hitK[s] = Sr.hitShare(on); if (S.orbit) S.orbit.stripped = S.stripped };
	const flying = R => { const n = {A: 0, B: 0}; for (const id of R.fly) { const s = sideOf(id); if (s && n[s] < AIR.SIDE) n[s]++ } return n };
	/* the control moved for a side (+) by people: at most PUSH from where it would have been */
	function push(side, by) { const O = S.orbit, p = num(X.push + (side == 'A' ? by : -by), -AIR.PUSH, AIR.PUSH, 0), c = num(O.c + p - X.push, -1, 1, O.c); O.moved += c - O.c; O.c = c; X.push = p }
	/* the lead (its seat) has reported */
	X.hear = (id, raw) => { const R = report(raw); if (!R || !S.orbit || S.over) return false; const n = flying(R), t = S.t; if (!sideOf(id) || !(n.A + n.B)) return false;
		/* another game has the orbit now: its counts start from what it says first, so that nothing is counted twice */
		const was = X.lead === id ? X.last : null; X.lead = id; X.last = R; X.at = t; S.orbit.air = n;
		for (const s of SIDES) { strip(s, R.stripped[s]); X.fixed[s] = 0; if (!was) continue;
			R.lost[s].forEach((k, i) => { const p = pool[s][i], [top, each] = AIR.POOL[i]; p[0] = Math.min(top, p[0] + (t - p[1]) / each); p[1] = t; const more = Math.max(0, k - was.lost[s][i]), take = Math.min(more, Math.floor(p[0] + 1e-9)); p[0] -= take; X.refused += more - take; if (take) push(other(s), take * AIR.WORTH[i]) });
			const g = guns[s]; g[0] = Math.min(AIR.BURST, g[0] + (t - g[1]) * AIR.RATE); g[1] = t; const hurt = Math.max(0, Math.min(R.hull[s] - was.hull[s], g[0], AIR.HULL - X.hull[s], S.hull[s] - AIR.FLOOR)); if (hurt > 0 && S.mode == 'koth') { g[0] -= hurt; X.hull[s] += hurt; S.hull[s] -= hurt } }
		/* the runs its pilots have flown: each by one who flies, for their own side, and asked for by it (fp-strike.js flown) */
		for (const [k, seat] of R.runs) { const s = sideOf(seat); if (s && R.fly.includes(seat)) Sr.flown(S, k, s, nameOf ? nameOf(seat) : '?') }
		return true };
	/* each step of the host's: nobody heard any more */
	X.step = () => { const t = S.t; if (!S.orbit || S.over) return;
		if (S.orbit.air && t - X.at > AIR.QUIET) X.clear();
		if (!S.orbit.air) for (const s of SIDES) if (X.fixed[s] && t >= X.fixed[s]) { X.fixed[s] = 0; strip(s, false) } };
	/* the orbit is the computer's again */
	X.clear = () => { if (!S.orbit || !S.orbit.air) return; S.orbit.air = null; X.lead = X.last = null; for (const s of SIDES) if (S.stripped[s]) X.fixed[s] = S.t + AIR.REPAIR };
	return X }
const RiftFpAir = {AIR, has, pilot, ground, heard, tell, report, over};
if (isNode) module.exports = RiftFpAir; else root.RiftFpAir = RiftFpAir;
})(typeof window != 'undefined' ? window : globalThis);
