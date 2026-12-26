/* ===== Rifthelm: Flashpoint: the war overhead (docs/plan-flashpoint.md, "The next items" entry 2; Part 5, item 9's first half) =====
   A battle joined to an assault (Part 2d's tours, and every Dreadnought and king-of-the-hill battle on an assaulted world)
   is fought under the assault's orbit, simulated here from the assault's record (assaults.js):
   - The control c, from -1 to +1, side A's way (A: the player's side): it starts where the record has it on the battle's
     day (orbitFor), drifts towards that day's level by item 5's rules (assaults.js drift: a tenth of the way each game
     hour, a battle's seconds being the world's), and each cannon pulse that lands moves it HIT (*start* 0.02) towards the
     side that fired. What the battle moved (moved) goes back into the record when it ends (assaults.js push).
   - What the sky shows of it (scene): the two capital ships at their places over the field, each with its escorts, the
     tracer fire between them and the fighters' trails in a dogfight between the ships, more of both on the side holding
     orbit; each capital ship's shield, shimmering while up and flashing where fire lands on it. Low-power mode and the
     software renderer (lite): the ships as silhouettes, no fighters and half the tracers.
   (0.25.0, entry 3) What it does on the ground is fp-strike.js's: the strikes, the supply drops and the pods' delay; a ship whose
   shields pilots have stripped (O.stripped, from the assault's record) flies without its shield's shimmer.
   (0.26.0, entry 4) A capital ship sunk from the ground (O.sunk: {side, t}, fp-battle.js) goes down as it does in Rifthelm: its
   guns fall silent, its cascade of small blasts (the view's, Rifthelm's orbit.js sinkFx) and then the ringed one, after which it
   is gone (SINK s); its escorts scatter from it, outward and away, and fire no more.
   Pure and deterministic from the battle's seed and its clock: node runs it (tests/flashpoint_orbit_t.js).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const As = () => isNode ? require('../assaults.js') : root.RiftAssaults;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), num = v => typeof v == 'number' && isFinite(v);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const frac = x => x - Math.floor(x);
const hash = (s, i) => { let h = (s >>> 0) ^ Math.imul(i + 1, 0x9E3779B1); h = Math.imul(h ^ h >>> 16, 0x85EBCA6B); h = Math.imul(h ^ h >>> 13, 0xC2B2AE35); return ((h ^ h >>> 16) >>> 0) / 4294967296 };
/* *start* values: HIT, a landed pulse's move of the control; DRIFT, the drift each game hour (assaults.js's, when it is
   loaded); ESC and FTR, each side's escorts and fighters from none of the orbit to all of it; GUNS, a capital ship's own
   guns firing; ALT, the ships' height over the field (m) */
const ORB = {HIT: 0.02, DRIFT: 0.1, ESC: [1, 4], FTR: [2, 10], GUNS: 2, ALT: 2600, SHIELD: [0.55, 0.75, 1],
	/* (0.26.0) a sunk ship: SINK, its cascade before the last blast (s, Rifthelm's orbit.js ORB.sink); SCATTER, its escorts'
	   flight from it (m/s) */
	SINK: 2.6, SCATTER: 70};
const other = s => s == 'A' ? 'B' : 'A';
/* ---------- the control ---------- */
/* o: {c (the control on the battle's day, A's way), level (what it drifts towards, A's way), seed} */
function begin(o) {
	o = o || {}; const c = clamp(num(o.c) ? o.c : 0, -1, 1);
	return {c, c0: c, level: clamp(num(o.level) ? o.level : c, -1, 1), seed: (o.seed >>> 0) || 1, moved: 0, hits: {A: 0, B: 0}, t: 0} }
/* the control some seconds on, with nobody's pulses landing: item 5's drift (a battle's second is the world's) */
const driftBy = (c, level, hours) => { const A = As(); return A && A.drift ? A.drift(c, level, hours) : level + (c - level) * Math.pow(1 - ORB.DRIFT, hours) };
/* (Stage D, Part D8) air: people are flying in it ({A, B}: how many a side, fp-air.js), and it is theirs to move: no drift */
function step(O, dt) { if (!O) return; O.t += dt; if (!O.air) O.c = clamp(driftBy(O.c, O.level, dt / 3600), -1, 1) }
/* a cannon pulse of side's landed on the other's ship: the orbit tilts its way */
function hit(O, side) { if (!O) return 0; const was = O.c; O.c = clamp(O.c + (side == 'A' ? 1 : -1) * ORB.HIT, -1, 1); O.moved += O.c - was; O.hits[side]++; return O.c - was }
/* the control as a side sees it (+ held by that side), and its share of the fight overhead (0 to 1) */
const seen = (O, side) => side == 'A' ? O.c : -O.c, share = (O, side) => (1 + seen(O, side)) / 2;
/* who holds the orbit: 'A', 'B' or null (within a tenth of the middle, nobody) */
const holder = O => O.c > 0.1 ? 'A' : O.c < -0.1 ? 'B' : null;
/* each side's escorts and fighters up at a moment */
function counts(O) { const out = {}; for (const s of ['A', 'B']) { const k = share(O, s); out[s] = {escorts: Math.round(ORB.ESC[0] + (ORB.ESC[1] - ORB.ESC[0]) * k), fighters: Math.round(ORB.FTR[0] + (ORB.FTR[1] - ORB.FTR[0]) * k)} } return out }
/* what the record gets back at the battle's end: the move towards a side ({side: the player's own or the other's, by > 0}),
   or null when the pulses moved nothing */
function back(O, mySide, foeSide) { if (!O || Math.abs(O.moved) < 1e-9) return null; return O.moved > 0 ? {side: mySide, by: O.moved} : {side: foeSide, by: -O.moved} }
/* ---------- where things are ---------- */
/* the ships' places over a field: king of the hill's carriers over each side's end (fp-view.js's), a Dreadnought road's
   over each end of the road (the defenders' over the cannon) */
function layout(F, dr) {
	if (F && F.ROAD_FIELD && F.CANNON && dr) { const z0 = F.ROAD.pts[0].z, z1 = F.CANNON.z, out = {}; out[dr.att] = [300, ORB.ALT, z0 - 800]; out[dr.def] = [-300, ORB.ALT, z1 + 800]; return out }
	return {A: [300, ORB.ALT, 1400], B: [-300, ORB.ALT, -1400]} }
/* the overhead at a moment: {ships, escorts, fighters, tracers, flashes}. lay: layout()'s; lite: no fighters, half the
   tracers. Each ship {side, pos, yaw, shield}; escort {side, pos, yaw, i}; fighter {side, pos, trail: [older places]};
   tracer {side, a, b (a streak's ends)}; flash {side (whose shield), pos} where fire lands on a shield */
function scene(O, t, lay, lite) {
	const out = {ships: [], escorts: [], fighters: [], tracers: [], flashes: []}; if (!O || !lay) return out;
	const n = counts(O), up = [0, 1, 0], sd = O.seed;
	const yawTo = (p, q) => Math.atan2(q[0] - p[0], q[2] - p[2]);
	const sk = O.sunk, down = s => sk && sk.side == s && t >= sk.t ? t - sk.t : -1;   /* (0.26.0: s since it was sunk, or -1) */
	for (const s of ['A', 'B']) { const d = down(s); out.ships.push({side: s, pos: lay[s], yaw: yawTo(lay[s], lay[other(s)]), shield: !(O.stripped && O.stripped[s]) && d < 0, sinking: d, gone: d >= ORB.SINK}) }   /* (0.25.0: down where pilots have stripped it) */
	/* escorts: in a loose screen ahead of their capital ship, towards the enemy, drifting slowly */
	for (const s of ['A', 'B']) { const p = lay[s], q = lay[other(s)], f = norm(sub(q, p)), r = norm(cross(up, f));
		for (let i = 0; i < n[s].escorts; i++) { const k = i - 1.5, w = 0.04 + 0.02 * hash(sd, i + (s == 'A' ? 0 : 9));
			const pos = add(add(add(p, mul(f, 420 + 140 * (i % 2) + 40 * Math.sin(t * w + i))), mul(r, k * 260 + 30 * Math.cos(t * w * 0.7 + i))), [0, -120 + 90 * (i % 3) + 25 * Math.sin(t * w * 1.3 + 2 * i), 0]);
			const d = down(s); if (d > 0) { const away = norm(add(sub(pos, p), [0, (hash(sd, 70 + i) - 0.5) * 200, 0])), k = ORB.SCATTER * d * (0.6 + 0.4 * Math.min(1, d / 2));   /* (0.26.0: scattering from it) */
				out.escorts.push({side: s, pos: add(pos, mul(away, k)), yaw: yawTo(p, q) + (hash(sd, 80 + i) - 0.5) * Math.min(1.2, d * 0.4), i, scatter: d}); continue }
			out.escorts.push({side: s, pos, yaw: yawTo(p, q), i}) } }
	/* the guns: each capital ship's own and its escorts', firing in bursts at the other side's ships; three rounds in flight
	   along each line, the burst's share of the time the side's share of the orbit (more fire from the side holding it) */
	const guns = s => [{pos: lay[s]}].concat(new Array(ORB.GUNS - 1).fill(0).map(() => ({pos: lay[s]}))).concat(out.escorts.filter(e => e.side == s));
	const marks = s => (down(s) >= ORB.SINK ? [] : [lay[s]]).concat(out.escorts.filter(e => e.side == s && !e.scatter).map(e => e.pos));   /* (0.26.0: nothing fires at what is gone or fleeing) */
	for (const s of ['A', 'B']) { const g = guns(s), tg = marks(other(s)), on = 0.25 + 0.6 * share(O, s); if (down(s) >= 0 || !tg.length) continue;   /* (0.26.0: a sunk ship's side fires no more) */
		g.forEach((gun, j) => { if (lite && j % 2) return; const h = hash(sd, 40 + j + (s == 'A' ? 0 : 20)), burst = frac(t / (3 + 2 * h) + h); if (burst > on) return;
			const to = tg[Math.floor(hash(sd, Math.floor(t / 6) * 7 + j) * tg.length)], a0 = add(gun.pos, [0, 12, 0]), b0 = add(to, [(h - 0.5) * 120, 10, (hash(sd, j + 3) - 0.5) * 120]), d = sub(b0, a0), L = len(d), u = mul(d, 1 / (L || 1));
			for (let m = 0; m < 3; m++) { const k = frac(t * 900 / L + m / 3 + h); const p = add(a0, mul(d, k)); out.tracers.push({side: s, a: p, b: add(p, mul(u, -70))});
				if (k > 0.94) out.flashes.push({side: other(s), pos: b0, ship: to == lay[other(s)]}) } }) }
	if (lite) return out;
	/* the fighters: pairs in a dogfight between the ships, one chasing the other along the same looping path a second and a
	   half behind; the side holding orbit chasing more often; a side's extra fighters chasing the others' leaders */
	const mid = add(mul(add(lay.A, lay.B), 0.5), [0, 120, 0]), ax = norm(sub(lay.B, lay.A)), ac = norm(cross(up, ax)), span = len(sub(lay.B, lay.A));
	const path = (j, tt) => { const h1 = hash(sd, 100 + j), h2 = hash(sd, 200 + j), h3 = hash(sd, 300 + j), w = 0.11 + 0.05 * h1;
		return add(add(add(mid, mul(ax, span * 0.32 * Math.sin(w * tt + 6.28 * h1))), mul(ac, (260 + 240 * h2) * Math.sin(2 * w * tt + 6.28 * h2))), [0, (160 + 120 * h3) * Math.cos(w * tt * 1.5 + 6.28 * h3), 0]) };
	const trail = (j, tt) => [1, 2, 3, 4, 5].map(k => path(j, tt - k * 0.22));
	const pairs = Math.min(n.A.fighters, n.B.fighters), hold = holder(O) || 'A';
	for (let j = 0; j < pairs; j++) { const chaser = hash(sd, 500 + j) < 0.35 + 0.3 * share(O, hold) ? hold : other(hold), lead = other(chaser);
		out.fighters.push({side: lead, pos: path(j, t), trail: trail(j, t)}, {side: chaser, pos: path(j, t - 1.5), trail: trail(j, t - 1.5)});
		if (frac(t / 4 + hash(sd, 600 + j)) < 0.25) { const p = path(j, t - 1.5), q = path(j, t), d = norm(sub(q, p)); out.tracers.push({side: chaser, a: add(p, mul(d, 20)), b: add(p, mul(d, 55)), small: true}) } }
	for (const s of ['A', 'B']) for (let j = pairs; j < n[s].fighters; j++) { const tg = j % Math.max(1, pairs); out.fighters.push({side: s, pos: path(tg, t - 2.6 - 0.4 * (j - pairs)), trail: trail(tg, t - 2.6 - 0.4 * (j - pairs))}) }
	return out }
const RiftFpOrbit = {ORB, begin, step, hit, seen, share, holder, counts, back, layout, scene};
if (isNode) module.exports = RiftFpOrbit; else root.RiftFpOrbit = RiftFpOrbit;
})(typeof window != 'undefined' ? window : globalThis);
