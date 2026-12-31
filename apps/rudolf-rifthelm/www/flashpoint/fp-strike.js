/* ===== Rifthelm: Flashpoint: what orbit does to the ground (docs/plan-flashpoint.md, "The next items" entry 3; Part 5, item 6) =====
   In a battle joined to an assault (fp-orbit.js: king of the hill and Dreadnought), each side's squad leader calls down what its
   capital ship overhead can send:
   - An orbital strike on a marked point: a 12 m circle shown on the ground for 3 s, then a lance from the ship, lethal inside 6 m
     and falling off to nothing at 12 m (an explosive: what it kills it terminates, and the downed in it are finished). It spares
     its own side, as a grenade does. *start* cooldown 120 s.
   - A supply drop: a pod that lands where it's marked 4 s later and stands open for 45 s; each soldier of the side who comes to it
     takes ammunition (the magazines, the reserves and the grenades topped up) and a shield charge (the shield full) once, and the
     first who carries an injector its one nanite injector dose. *start* cooldown 90 s.
   - The orbit weighs on both (assaults.js effects, item 6): the cooldowns times 1 - 0.5c for the side holding it and 1 + 0.5c for
     the other (c, the control as that side sees it); past -0.6 a side calls no strikes at all (its strike doesn't charge while it
     is so) and its pods, a clone's and a supply drop's, land 3 s later.
   - Who calls: the player when they lead (side A, while alive); on a side of bots, its leader, the lowest-numbered of its bots
     standing. The bots' leader calls a strike on the thickest knot of enemies its side can see (three or more within the circle),
     and a drop beside a knot of three or more of its own when one of them is short (its shield under half, or its ammunition). A bot
     inside an enemy's marked circle notices it half the time and runs; a bot so short goes to its side's open pod nearby.
   - (Dreadnought) The defenders' own strike, the one that drops the convoy's shield (fp-dread.js), charges faster with orbit (its
     charge's rate over the defenders' cooldown factor) and, when the attackers hold orbit, lands up to 10 s later (10 s times the
     attackers' control).
   (0.26.0, "The next items" entry 4; Part 5, item 6) A strafing run, for the side holding the orbit past +0.4: a fighter's pass
   along a line the leader marks (40 m, centred on the point the sights are on and running the way they face), its fire walking
   the line's length in 2 s after it comes in (2 s); each soldier of the other side within 3 m of the line when the fire passes is
   hit once (120 on the line, half that at 3 m: rounds, not an explosive). It charges only while the side holds the orbit so, and
   is not hastened by it: *start* every 180 s. A bots' leader strafes a line of two or more enemies its side sees; a bot on an
   enemy's marked line notices it half the time and steps off it.
   (Stage D, Part D8, its last part) Pilots of a side in the orbit (people: fp-air.js, S.orbit.air) fly runs for it, beside what it calls
   itself: a leader who marks a line or a point while the call is still charging, or for want of the orbit, asks the pilots for it (asks: a
   person by marking it, a bots' leader by itself), and a pilot who flies the run in the time brings it, with nothing taken from the
   charges. In Dreadnought the defenders' pilots may fire the convoy's strike once it is charged RUN.EARLY of the way, and the attackers'
   hold on the orbit does not delay it then. One request a side at a time, one run a side in RUN.EACH. With no pilots, nothing of this is.
   Pure and deterministic from the battle's seed (its own draws, S.Rc): node runs it (tests/flashpoint_strikes_t.js,
   tests/flashpoint_strafe_t.js).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const So = isNode ? require('./fp-soil.js') : root.RiftFpSoil;
const Dr = () => isNode ? require('./fp-dread.js') : root.RiftFpDread;
const As = () => { try { return isNode ? require('../assaults.js') : root.RiftAssaults } catch (e) { return null } };
const DT = 1 / 30;
/* *start* values: STRIKE and DROP, the cooldowns (s); R, the strike's circle and KILL its lethal core (m); WARN, the warning
   on the ground (s); DMG, the lance's harm at KILL, falling to nothing at R; POD, a drop pod's fall (s); OPEN, how long it stands
   open; TAKE, how near to take from it (m); RANGE, how far off the player can mark a point (m); FIRST, the charge each call starts
   the battle with (half a cooldown); DELAY, the Dreadnought's strike's most delay (s); KNOT, the enemies a bots' leader strikes;
   GROUP, its own soldiers a drop goes to; NOTICE, the odds a bot in a marked circle sees it */
const CALL = {STRIKE: 120, DROP: 90, R: 12, KILL: 6, WARN: 3, DMG: 400, POD: 4, OPEN: 45, TAKE: 2.5, RANGE: 150, FIRST: 0.5, DELAY: 10, KNOT: 3, GROUP: 3, NOTICE: 0.5, THINK: 1,
	/* (0.26.0) the strafing run: STRAFE its cooldown (s), PAST the control a side must hold past, LEN the line (m), IN the
	   fighter's coming in after the mark (s), PASS its fire's walk along the line (s), WIDE how far off the line it hits (m),
	   SDMG a hit on the line (half at WIDE), LINE the enemies on a line a bots' leader strafes */
	STRAFE: 180, PAST: 0.4, LEN: 40, IN: 2, PASS: 2, WIDE: 3, SDMG: 120, LINE: 2};
/* *start* values of the pilots' runs: ASK, how long a request stands (s); EACH, a side's time between two runs flown (s); MIN, how soon after the
   asking one can have been flown (s: to a mark in orbit and lined up); EARLY, how far the Dreadnought's strike is charged when a pilot may fire it */
const RUN = {ASK: 60, EACH: 45, MIN: 2, EARLY: 0.7};
/* assaults.js's EFFECT, should it not be loaded */
const EFFECT0 = {cool: 0.5, lost: 0.6, respawn: 3};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const other = s => s == 'A' ? 'B' : 'A';
const live = u => u.state == 'alive' && u.phase <= 0;
/* the control as a side sees it (+ held by it); what the orbit does to that side (assaults.js effects) */
const seen = (S, side) => !S.orbit ? 0 : side == 'A' ? S.orbit.c : -S.orbit.c;
function fx(S, side) { const c = seen(S, side), A = As(); if (A && A.effects) return A.effects(c);
	return {cool: 1 - EFFECT0.cool * clamp(c, -1, 1), strikes: c >= -EFFECT0.lost, respawn: c < -EFFECT0.lost ? EFFECT0.respawn : 0} }
/* what a cannon pulse takes of a capital ship's hull: 1/20 with its shields stripped, else 1/30 (assaults.js hitShare) */
const hitShare = stripped => { const A = As(); return A && A.hitShare ? A.hitShare(!!stripped) : stripped ? 1 / 20 : 1 / 30 };
/* how much later a side's pods land (s): its clones' (fp-battle.js respawn) and its supply drops */
const late = (S, side) => S.orbit ? fx(S, side).respawn : 0;
/* the calls begin with a battle joined to an assault (opts.calls false: none, for the tests) */
function begin(S, opts) {
	if (!S.orbit || (S.mode != 'koth' && S.mode != 'dread') || (opts && opts.calls === false)) { S.calls = null; return null }
	const side = () => ({strike: CALL.FIRST, drop: CALL.FIRST, strafe: CALL.FIRST, n: {strike: 0, drop: 0, strafe: 0}, flown: null});
	S.calls = {A: side(), B: side(), strikes: [], drops: [], runs: [], asks: [], n: 0, thought: -9}; return S.calls }
/* (Part D8) are people of this side flying above; how long until they may fly another run for it (s) */
const pilots = (S, side) => !!(S.orbit && S.orbit.air && S.orbit.air[side] > 0), rest = (S, side) => { const f = S.calls[side].flown; return f == null ? 0 : Math.max(0, f + RUN.EACH - S.t) };
/* the pilots asked for a run: a side's request stands alone, a new one in the last one's place */
function ask(S, side, kind, x, z, by, api, yaw) { const C = S.calls, s = rest(S, side); if (s > 0) return {ok: false, why: 'flown', s};
	const had = C.asks.find(q => q.side == side && q.kind != 'dread'); C.asks = C.asks.filter(q => q != had); const a = isFinite(yaw) ? yaw : 0;
	C.asks.push({n: ++C.n, side, kind, x, z, dx: kind == 'strafe' ? Math.sin(a) : 0, dz: kind == 'strafe' ? Math.cos(a) : 0, by, t0: S.t, until: S.t + RUN.ASK, who: null});
	if (!had || had.kind != kind) api.say(S, side, kind == 'strafe' ? 'oask' : 'oaskdrop'); return {ok: true, asked: true} }
/* a pilot has flown the run asked for as n (who: their name): taken at the battle's next step. false: nothing asked by that number, or too soon */
function flown(S, n, side, who) { const q = S.calls && S.calls.asks.find(q => q.n === n); if (!q || q.side != side || q.who || S.t - q.t0 < RUN.MIN || (q.kind != 'dread' && rest(S, side) > 0)) return false; q.who = who || '?'; return true }
/* each step: requests met, run out, or with nobody left to fly them; the Dreadnought's strike offered once it is charged enough */
function runs(S, api) { const C = S.calls, t = S.t, dr = S.dr;
	for (const side of ['A', 'B']) if (pilots(S, side) && !C[side].met) { C[side].met = true; api.say(S, side, 'opilots') }
	if (dr) { const open = pilots(S, dr.def) && dr.charge >= RUN.EARLY && !dr.strike && dr.shield && !dr.dead, q = C.asks.find(q => q.kind == 'dread');
		if (open && !q) { C.asks.push({n: ++C.n, side: dr.def, kind: 'dread', x: dr.x, z: dr.z, dx: 0, dz: 0, by: null, t0: t, until: 1e9, who: null}); api.say(S, dr.def, 'oaskdread') } else if (q && !open) C.asks = C.asks.filter(x => x != q) }
	for (const q of C.asks.slice()) { if (!q.who && t < q.until && pilots(S, q.side)) continue; C.asks = C.asks.filter(x => x != q); if (!q.who) { if (t >= q.until) api.say(S, q.side, 'oaskgone'); continue }
		api.ev(S, 'flown', {side: q.side, kind: q.kind, x: q.x, z: q.z, by: q.by, who: q.who});
		if (q.kind == 'dread') { api.say(S, q.side, 'oflowndread', {p: q.who}); Dr().fire(S, 0, api); continue }
		C[q.side].flown = t; api.say(S, q.side, q.kind == 'strafe' ? 'oflown' : 'oflowndrop', {p: q.who}); send(S, q.side, q.kind, q.x, q.z, q.by, api, Math.atan2(q.dx, q.dz), true) } }
/* (0.26.0) whether a side holds the orbit enough for a strafing run (past +0.4, as it sees it) */
const strafes = (S, side) => seen(S, side) > CALL.PAST;
/* the side's squad leader: a person while the side has any, the first of them to have joined (null while they're not standing),
   else the side's lowest-numbered bot standing */
function leader(S, side) {
	const id = (S.seats || []).find(x => x[0] == side); if (id) { const p = S.units.find(u => u.id == id); return p && p.state == 'alive' ? p : null }
	let best = null; for (const u of S.units) if (u.side == side && u.bot && !u.rift && u.state == 'alive' && (!best || u.i < best.i)) best = u; return best }
/* whether a side may call one now ('strike', 'drop' or (0.26.0) 'strafe'), and if not, why: 'wait' (still charging; s: how long at
   the rate now), 'lost' (no strikes: the orbit lost past -0.6), 'orbit' (no strafing run: the orbit not held past +0.4) */
function can(S, side, kind) { const C = S.calls; if (!C) return {ok: false, why: 'none'}; const f = fx(S, side);
	if (kind == 'strike' && !f.strikes) return {ok: false, why: 'lost'};
	if (kind == 'strafe') { if (!strafes(S, side)) return {ok: false, why: 'orbit'}; const q = C[side].strafe; return q >= 1 ? {ok: true} : {ok: false, why: 'wait', s: (1 - q) * CALL.STRAFE} }
	const q = C[side][kind]; if (q >= 1) return {ok: true};
	return {ok: false, why: 'wait', s: (1 - q) * (kind == 'strike' ? CALL.STRIKE : CALL.DROP) * f.cool} }
/* a call made by `by` (a unit's id) at x, z; returns {ok, why}. api: fp-battle.js's (ev, say). (0.26.0) yaw: a strafing run's
   way along the ground (sin, cos), the caller's facing if not given */
function call(S, side, kind, x, z, by, api, yaw) {
	const C = S.calls, ok = can(S, side, kind), up = !ok.ok && kind != 'strike' && pilots(S, side) && (ok.why == 'wait' || ok.why == 'orbit'); if (!ok.ok && !up) return ok; if (!isFinite(x) || !isFinite(z)) return {ok: false, why: 'range'};
	const u = by && S.units.find(v => v.id == by); if (u && Math.hypot(x - u.x, z - u.z) > CALL.RANGE) return {ok: false, why: 'range'};
	if (up) return ask(S, side, kind, x, z, by, api, isFinite(yaw) ? yaw : u ? u.yaw || 0 : 0);
	C[side][kind] = 0; C[side].n[kind]++; send(S, side, kind, x, z, by, api, yaw); return {ok: true} }
/* it comes. air: a pilot brings it (whose pods the enemy's hold on the orbit does not delay; and it is said already) */
function send(S, side, kind, x, z, by, api, yaw, air) {
	const C = S.calls, u = by && S.units.find(v => v.id == by), n = ++C.n;
	if (kind == 'strafe') { const a = isFinite(yaw) ? yaw : u ? u.yaw || 0 : 0, dx = Math.sin(a), dz = Math.cos(a), start = S.t + CALL.IN;
		C.runs.push({n, side, x, z, dx, dz, by, t0: S.t, start, end: start + CALL.PASS, done: false, hit: {}, seen: {}}); api.ev(S, 'strafemark', {side, x, z, dx, dz, by}); if (!air) api.say(S, side, 'ostrafe'); api.say(S, other(side), 'ostrafefoe') }
	else if (kind == 'strike') { C.strikes.push({n, side, x, z, by, t0: S.t, land: S.t + CALL.WARN, done: false, seen: {}}); api.ev(S, 'orbmark', {side, x, z, by}); api.say(S, side, 'ostrike'); api.say(S, other(side), 'ostrikefoe') }
	else { const fall = CALL.POD + (air ? 0 : late(S, side)); C.drops.push({n, side, x, z, by, t0: S.t, fall, land: S.t + fall, landed: false, inj: 1, took: {}}); api.ev(S, 'dropcall', {side, x, z, by}); if (!air) api.say(S, side, 'odrop') } }
/* the lance lands: everyone of the other side within the circle hurt, the core's killed, the downed finished */
function lance(S, q, api) { q.done = true; const gy = S.F.groundAt(q.x, q.z);
	api.ev(S, 'orbstrike', {side: q.side, x: q.x, y: gy, z: q.z, by: q.by}); S.hits.push({x: q.x, y: gy + 1, z: q.z, t0: S.t, big: true});
	if (S.guns) api.guns.above(S, q.side, q.by, g => { const d = Math.hypot(g.x - q.x, g.z - q.z); return d >= CALL.R ? 0 : d < CALL.KILL ? 1e4 : CALL.DMG * (CALL.R - d) / (CALL.R - CALL.KILL) }, api);   /* (Stage D, Part D10: a turret under it) */
	for (const v of S.units) { if (v.side == q.side || v.rift || v.state == 'dead' || v.state == 'pod') continue; const d = Math.hypot(v.x - q.x, v.z - q.z); if (d >= CALL.R) continue;
		So.add(S, v, 0.15);
		if (v.state == 'downed') { api.finish(S, v, q.by); continue }
		const was = live(v), dmg = d < CALL.KILL ? 1e4 : CALL.DMG * (CALL.R - d) / (CALL.R - CALL.KILL); api.hurt(S, v, dmg, q.by, true, false); if (was) api.ev(S, 'hit', {id: v.id, by: q.by, head: false}) } }
/* (0.26.0) where a strafing run's fire is along its line at a moment (m from the line's middle, -LEN/2 to +LEN/2), and a point's
   place against the line: {along, off} */
const front = (q, t) => -CALL.LEN / 2 + CALL.LEN * clamp((t - q.start) / CALL.PASS, 0, 1);
const against = (q, x, z) => { const ex = x - q.x, ez = z - q.z; return {along: ex * q.dx + ez * q.dz, off: Math.abs(ex * q.dz - ez * q.dx)} };
/* the run's fire this step: each soldier of the other side within WIDE of the line, as the fire passes them, hit once; the rounds'
   strikes kicking up the ground */
function strafeStep(S, q, api) { const t = S.t; if (t < q.start) return; if (!q.began) { q.began = true; api.ev(S, 'strafe', {side: q.side, x: q.x, z: q.z, dx: q.dx, dz: q.dz}) }
	const f = front(q, t);
	if (Math.round(t / DT) % 2 == 0 && f < CALL.LEN / 2) { const sx = (S.Rc() - 0.5) * 2 * CALL.WIDE * 0.6, x = q.x + q.dx * f + q.dz * sx, z = q.z + q.dz * f - q.dx * sx; S.hits.push({x, y: S.F.groundAt(x, z) + 0.2, z, t0: t}) }
	if (S.guns) api.guns.above(S, q.side, q.by, g => { const p = against(q, g.x, g.z); if (q.hit[g.id] || p.off >= CALL.WIDE || p.along < -CALL.LEN / 2 - 0.5 || p.along > f) return 0; q.hit[g.id] = true; return CALL.SDMG * (1 - 0.5 * p.off / CALL.WIDE) }, api);
	for (const v of S.units) { if (v.side == q.side || v.rift || q.hit[v.id] || !live(v)) continue; const p = against(q, v.x, v.z);
		if (p.off >= CALL.WIDE || p.along < -CALL.LEN / 2 - 0.5 || p.along > f) continue; q.hit[v.id] = true;
		So.add(S, v, 0.05); api.hurt(S, v, CALL.SDMG * (1 - 0.5 * p.off / CALL.WIDE), q.by, false, false); api.ev(S, 'hit', {id: v.id, by: q.by, head: false}) }
	if (t >= q.end) q.done = true }
/* a soldier wanting a drop's goods: its shield under half, a weapon's reserve under half, or a grenade spent */
const short = u => u.sh < u.suit.sh * 0.5 || u.nades < u.suit.nades || Object.keys(u.suit.w).some(w => u.ammo[w] && u.suit.w[w].reserve > 0 && u.ammo[w].res < u.suit.w[w].reserve * 0.5);
/* taking from an open pod: ammunition, a shield charge, and its one injector dose to the first who carries an injector */
function take(S, q, u, api) { q.took[u.id] = true;
	for (const w of Object.keys(u.suit.w)) u.ammo[w] = {mag: u.suit.w[w].mag, res: u.suit.w[w].reserve};
	u.nades = u.suit.nades; u.sh = u.suit.sh; let inj = false; if (q.inj && u.suit.inj > 0 && u.inj < u.suit.inj) { u.inj++; q.inj = 0; inj = true }
	api.ev(S, 'resupply', {id: u.id, by: q.by, inj}) }
/* each step: the charges, the strikes landing, the pods landing and taken from, the bots' leaders' calls */
function tick(S, api) { const C = S.calls; if (!C || S.over) return; const t = S.t;
	for (const side of ['A', 'B']) { const f = fx(S, side), c = C[side];
		if (f.strikes) c.strike = Math.min(1, c.strike + DT / (CALL.STRIKE * f.cool)); c.drop = Math.min(1, c.drop + DT / (CALL.DROP * f.cool));
		if (strafes(S, side)) c.strafe = Math.min(1, c.strafe + DT / CALL.STRAFE) }   /* (0.26.0: only while the orbit is held past +0.4) */
	runs(S, api);
	for (const q of C.runs) if (!q.done) strafeStep(S, q, api);
	for (const q of C.strikes) if (!q.done && t >= q.land) lance(S, q, api);
	for (const q of C.drops) { if (!q.landed && t >= q.land) { q.landed = true; api.ev(S, 'dropland', {side: q.side, x: q.x, z: q.z}) }
		if (q.landed && t < q.land + CALL.OPEN) for (const u of S.units) if (u.side == q.side && u.state == 'alive' && !u.rift && !q.took[u.id] && Math.hypot(u.x - q.x, u.z - q.z) < CALL.TAKE) take(S, q, u, api) }
	C.strikes = C.strikes.filter(q => t - q.land < 3); C.runs = C.runs.filter(q => t - q.end < 4); C.drops = C.drops.filter(q => t - q.land < CALL.OPEN + 1);
	if (t - C.thought >= CALL.THINK) { C.thought = t; for (const side of ['A', 'B']) { const L = leader(S, side); if (L && L.bot) think(S, side, L, api) } } }
/* a bots' leader's calls: a strike on the thickest knot of enemies its side sees; a drop beside a knot of its own, one of them short */
function think(S, side, L, api) { const C = S.calls, may = kind => can(S, side, kind).ok || (pilots(S, side) && !rest(S, side) && !C.asks.some(q => q.side == side && q.kind != 'dread'));   /* (may: or the pilots would) */
	if (can(S, side, 'strike').ok) { const mates = S.units.filter(m => m.side == side && m.state == 'alive' && !m.rift), foes = S.units.filter(e => e.side != side && live(e) && !e.rift);
		const known = foes.filter(e => mates.some(m => Math.hypot(e.x - m.x, e.z - m.z) < 130 && api.sees(S, m, e)));
		let best = null, bn = CALL.KNOT - 1; for (const e of known) { const knot = known.filter(o => Math.hypot(o.x - e.x, o.z - e.z) < CALL.R * 0.75); if (knot.length > bn) { bn = knot.length; best = knot } }
		if (best) { const x = best.reduce((a, o) => a + o.x, 0) / best.length, z = best.reduce((a, o) => a + o.z, 0) / best.length;
			if (!C.strikes.some(q => q.side == side && !q.done && Math.hypot(q.x - x, q.z - z) < CALL.R * 2)) call(S, side, 'strike', x, z, L.id, api) } }
	if (may('drop') && !C.drops.some(q => q.side == side && S.t < q.land + CALL.OPEN * 0.5)) { const mates = S.units.filter(m => m.side == side && m.state == 'alive' && !m.rift);
		let best = null, bn = CALL.GROUP - 1; for (const m of mates) { const g = mates.filter(o => Math.hypot(o.x - m.x, o.z - m.z) < 15); if (g.length > bn && g.some(short)) { bn = g.length; best = m } }
		if (best) { const b = S.F.BASE[side], d = Math.hypot(b.x - best.x, b.z - best.z) || 1; call(S, side, 'drop', best.x + (b.x - best.x) / d * 4, best.z + (b.z - best.z) / d * 4, L.id, api) } }
	/* (0.26.0) a strafing run along the line through the most enemies its side sees (two or more), from one of them to another */
	if (may('strafe') && !C.runs.some(q => q.side == side && !q.done)) { const mates = S.units.filter(m => m.side == side && m.state == 'alive' && !m.rift);
		const known = S.units.filter(e => e.side != side && live(e) && !e.rift && mates.some(m => Math.hypot(e.x - m.x, e.z - m.z) < 130 && api.sees(S, m, e)));
		let best = null, bn = CALL.LINE - 1; for (const e of known) for (const o of known) { const d = Math.hypot(o.x - e.x, o.z - e.z); if (o == e || d < 1 || d > CALL.LEN - 4) continue;
			const q = {x: (e.x + o.x) / 2, z: (e.z + o.z) / 2, dx: (o.x - e.x) / d, dz: (o.z - e.z) / d}, k = known.filter(v => { const p = against(q, v.x, v.z); return p.off < CALL.WIDE * 0.8 && Math.abs(p.along) < CALL.LEN / 2 }).length;
			if (k > bn) { bn = k; best = q } }
		if (best && Math.hypot(best.x - L.x, best.z - L.z) <= CALL.RANGE) call(S, side, 'strafe', best.x, best.z, L.id, api, Math.atan2(best.dx, best.dz)) } }
/* a bot's goal, once its mode has chosen one (fp-battle.js stepBot, every half second): out of an enemy's marked circle if it has
   noticed it; else to its side's open pod nearby when short of ammunition */
function botGoal(S, u) { const C = S.calls; if (!C || u.rift) return;
	for (const q of C.strikes) { if (q.done || q.side == u.side) continue; const dx = u.x - q.x, dz = u.z - q.z, d = Math.hypot(dx, dz); if (d > CALL.R + 1) continue;
		if (q.seen[u.id] == null) q.seen[u.id] = S.Rc() < CALL.NOTICE; if (!q.seen[u.id]) continue;
		const k = (CALL.R + 5) / (d || 1); u.goal = d > 0.1 ? [q.x + dx * k, q.z + dz * k] : [q.x + CALL.R + 5, q.z]; u.reviving = null; return }
	/* (0.26.0) off an enemy's strafing line, sideways, before its fire has passed */
	for (const q of C.runs) { if (q.done || q.side == u.side) continue; const p = against(q, u.x, u.z); if (p.off > CALL.WIDE + 2 || Math.abs(p.along) > CALL.LEN / 2 + 2 || p.along < front(q, S.t)) continue;
		if (q.seen[u.id] == null) q.seen[u.id] = S.Rc() < CALL.NOTICE; if (!q.seen[u.id]) continue;
		const sgn = (u.x - q.x) * q.dz - (u.z - q.z) * q.dx >= 0 ? 1 : -1, m = CALL.WIDE + 5 - p.off; u.goal = [u.x + q.dz * sgn * m, u.z - q.dx * sgn * m]; u.reviving = null; return }
	if (u.reviving || !short(u)) return;
	for (const q of C.drops) if (q.side == u.side && !q.took[u.id] && S.t < q.land + CALL.OPEN - 3 && Math.hypot(u.x - q.x, u.z - q.z) < 30) { u.goal = [q.x, q.z]; return } }
/* (Dreadnought) the defenders' own strike: its charge's rate (times), and how long it lands later (s) */
function dread(S) { if (!S.orbit || !S.dr) return {rate: 1, delay: 0}; const f = fx(S, S.dr.def); return {rate: 1 / f.cool, delay: CALL.DELAY * Math.max(0, seen(S, S.dr.att))} }
/* the player's state of the calls, for the HUD: {lead (they call), strike, drop: can()'s} */
function status(S, side) { if (!S.calls) return null; const L = leader(S, side); return {lead: !!L && !L.bot, strike: can(S, side, 'strike'), drop: can(S, side, 'drop'), strafe: can(S, side, 'strafe')} }
/* (0.26.0) a strafing run's fighter at a moment, for the view: where it is (x, y over the ground at the line, z), the way it flies,
   and where its fire lands (null when it isn't firing); null before it comes in or once it is gone. It dives along the line, 25°
   down, from 400 m off to 50 as its fire walks the line, then pulls up and away */
function fighter(q, t, gy) { const s = t - q.start; if (t < q.t0 + 0.4 || s > CALL.PASS + 3) return null;
	const f = front(q, t), aim = [q.x + q.dx * f, gy, q.z + q.dz * f], th = 0.44, ch = Math.cos(th), sh = Math.sin(th);
	let r, fire = null; if (s < 0) r = 160 + 240 * (-s / (CALL.IN - 0.4)); else if (s <= CALL.PASS) { r = 160 - 110 * s / CALL.PASS; fire = aim } else r = 50;
	let p = [aim[0] - q.dx * ch * r, aim[1] + sh * r, aim[2] - q.dz * ch * r];
	if (s > CALL.PASS) { const k = s - CALL.PASS; p = [p[0] + q.dx * 90 * k, p[1] + 10 + 30 * k * k, p[2] + q.dz * 90 * k] }
	return {pos: p, yaw: Math.atan2(q.dx, q.dz), pitch: s > CALL.PASS ? -0.5 : th, fire} }
const RiftFpStrike = {CALL, RUN, pilots, rest, flown, hitShare, fx, seen, late, strafes, begin, leader, can, call, lance, front, against, strafeStep, fighter, short, take, tick, think, botGoal, dread, status};
if (isNode) module.exports = RiftFpStrike; else root.RiftFpStrike = RiftFpStrike;
})(typeof window != 'undefined' ? window : globalThis);
