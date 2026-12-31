/* ===== Rifthelm: an assault seen from orbit (docs/plan-flashpoint.md, Part 5, items 3, 6, 7 and 8; 0.9.28) =====
   What play.js flies when a pilot comes to an assault (assaults.js) over a world; the ships are encounters.js's
   (assaultFleet). The model only: nothing here draws or touches the save.
   - Where (spot): over the world's lit side, above its air and its mass lock, the two capital ships 13 km apart.
   - The ground battle below, run by the computer beside the pilot (ground, groundStep): the cannon is taken and lost, and
     fires a pulse every 20 s at the other side's capital ship while a side holds it; a pulse climbs for 5.5 s and takes
     1/30 of the ship's hull, 1/20 with its shields stripped. Each side goes for the cannon in waves; a strike from orbit
     before a wave makes it likelier to take it, and how often a side can call one follows the orbit's control (item 6).
   - (0.9.79, Flashpoint 0.29.1; item 7's other half) on a day a mercenary fought the assault's ground battle in Flashpoint, a
     pilot coming to it sees that battle below, from the story the record keeps (assaults.js story): the cannon taken and
     lost and its pulses fired when they were, each landing pulse taking its share of what the battle took of that ship (so
     the hulls go from where the battle began to where it left them), then the computer's battle goes on from there.
   - What the fight in orbit does to that control (worth, for assaults.js push): fighters, escorts, and each capital ship's
     shield generator and turrets put out.
   - Its shields: an assault's capital ship flies with shields, a generator and turrets that pilots can strip.
   - Its end: small explosions over the hull, then a larger one with a ring (sinkFx); the wreck left to salvage (wreck).
   - The wing: what its host's game sends of the assault for the others to see (pack, unpack).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const A = isNode ? require('./assaults.js') : root.RiftAssaults, G = isNode ? require('./galaxy.js') : root.RiftGalaxy;
const {rng, hashStr} = G;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const num = v => typeof v == 'number' && isFinite(v), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* *start* values. near/far: the fight begins within, and is left beyond (m from its middle); shield, gen, guns: a capital
   ship's shields and the health of its generator and turrets here; repair: s until its crew has one of those back;
   computer: the share of their damage the computer's own ships do to a capital ship (the cannon and pilots sink it) */
const ORB = {near: 45000, far: 90000, radius: 4000, shield: 6000, gen: 1500, guns: 1500, repair: 120, computer: 0.1, worth: {fighter: 0.02, escort: 0.06, shields: 0.15, weapons: 0.1}, sink: 2.6, blast: 3, wreck: 40, adrift: 6, loose: 4, reach: 5000};
/* the ground battle: pulse, climb, first: fp-battle.js's (PULSE, CLIMB); turn: s to take the cannon, unheld and from the
   enemy; wave: s between a side's goes at it; win: a wave's odds, strike: the odds a strike adds, every: a strike's wait */
const GND = {pulse: 20, climb: 5.5, first: 1.8, turn: [10, 20], wave: [22, 42], win: 0.15, strike: 0.7, every: 80};
const other = side => side == 'att' ? 'def' : 'att';
const sideOf = (a, power) => power == a.attacker ? 'att' : power == a.defender ? 'def' : null;
const powerOf = (a, side) => side == 'att' ? a.attacker : a.defender;
/* the orbit's control (the attacker's way) as a side sees it */
const seen = (side, c) => side == 'att' ? c : -c;

/* ---------- where ---------- */
/* the fight over an assault's world: {c (its middle), up, ax (from the attacker's ship to the defender's), z, alt, site (the
   ground under it), att, def (the ships' places)}. b: the world's body (scene.js), sun: the star's, avoid: [{p, r}] places
   to stay clear of (a port) */
function spot(a, b, sun, avoid, sep) {
	const r = rng(hashStr('assault-spot:' + a.id)), lit = norm(sub(sun.pos, b.pos)), alt = Math.max(0.2 * b.radius, 0.15 * b.radius + 20000, (b.karman || 0) + 25000);
	let up = lit, c = null;
	for (let i = 0; i < 12; i++) {
		const v = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1], side = norm(sub(v, mul(lit, dot(v, lit))));
		up = norm(add(lit, mul(side, 0.5 + 0.5 * r()))); c = add(b.pos, mul(up, b.radius + alt));
		if (!(avoid || []).some(q => len(sub(q.p, c)) < q.r + 60000)) break;
	}
	const t = Math.abs(up[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], e = norm(cross(up, t)), f = cross(up, e), h = r() * 6.283, ax = norm(add(mul(e, Math.cos(h)), mul(f, Math.sin(h)))), z = cross(ax, up);
	return {c, up, ax, z, alt, site: add(b.pos, mul(up, b.radius)), att: add(c, mul(ax, -sep / 2)), def: add(c, mul(ax, sep / 2))};
}
/* a place in the fight's own axes ([along, up, across]) in the world, and a direction */
const dirAt = (S, v) => add(add(mul(S.ax, v[0]), mul(S.up, v[1])), mul(S.z, v[2]));
const placeAt = (S, v) => add(S.c, dirAt(S, v));

/* ---------- the ground battle beside the pilot ---------- */
const between = (w, r) => w[0] + r() * (w[1] - w[0]);
/* under way already as the pilot comes: held by one side, the orbit tilting whose. (0.9.79) b: a battle's story (assaults.js
   story) and h1: the hulls it left ([attacker's, defender's]): that battle from its start instead, nobody holding the cannon */
function ground(seed, c, b, h1) {
	const r = rng(hashStr('assault-ground:' + seed)), held = r() < 0.5 + 0.3 * clamp(c || 0, -1, 1) ? 'att' : 'def';
	const g = {t: 0, r, held, heldAt: 0, lastShot: -GND.pulse + 6 + 8 * r(), lastSide: held, turn: null, next: {att: between(GND.wave, r) * r(), def: between(GND.wave, r) * r()}, strike: {att: GND.every * r(), def: GND.every * r()}, pulses: [], shots: {att: 0, def: 0}, time: {att: 0, def: 0}, left: [0, 0]};
	if (b && Array.isArray(b.e) && Array.isArray(h1)) {
		/* what each ship's landing pulses take: what the battle took of it, shared among the pulses that landed before it ended */
		const hits = [0, 0]; for (const [t, k] of b.e) if (k >= 3 && t + GND.climb <= b.s) hits[k == 3 ? 1 : 0]++;
		g.left = [0, 1].map(i => Math.max(0, b.h0[i] - h1[i]));
		g.rec = {e: b.e, s: b.s, i: 0, take: [0, 1].map(i => hits[i] ? g.left[i] / hits[i] : 0)};
		g.held = null; g.lastShot = -GND.pulse; g.lastSide = null;
	}
	return g;
}
/* (0.9.79) what a battle's story has still to take of each ship ([attacker's, defender's]): its pulses not yet landed */
const owed = g => g && g.left ? g.left.map(v => Math.max(0, v)) : [0, 0];
/* a step of a battle's story: what happened by g.t, as groundStep's */
function storyStep(g, out, dt) {
	const R = g.rec;
	while (R.i < R.e.length && R.e[R.i][0] <= g.t) {
		const [t, k] = R.e[R.i++];
		if (k <= 2) { const side = k == 2 ? null : k == 0 ? 'att' : 'def'; if (side == g.held) continue; if (g.held) out.push({e: 'lost', side: g.held}); g.held = side; g.heldAt = g.t; if (side) out.push({e: 'taken', side}) }
		else { const side = k == 3 ? 'att' : 'def', foe = side == 'att' ? 1 : 0; g.lastShot = g.t; g.lastSide = side; g.shots[side]++; g.pulses.push({side, t0: g.t, take: t + GND.climb <= R.s ? R.take[foe] : 0}); out.push({e: 'shot', side}) }
	}
	if (g.held) g.time[g.held] += dt;
	if (g.t > R.s) {
		/* told: the computer's battle goes on from where it ended */
		g.rec = null; out.push({e: 'told'});
		g.held = g.held || (g.r() < 0.5 ? 'att' : 'def'); g.heldAt = g.t;
		for (const side of ['att', 'def']) g.next[side] = between(GND.wave, g.r) * g.r();
	}
}
/* a step. c: the orbit's control, the attacker's way; over: a ship is gone (the cannon falls silent). Returns what happened:
   [{e: 'strike' | 'taken' | 'lost' | 'shot' | 'hit', side (whose: the one firing)}] */
function groundStep(g, dt, c, over) {
	const out = []; g.t += dt;
	if (!over && g.rec) storyStep(g, out, dt);
	else if (!over) {
		for (const side of ['att', 'def']) {
			const fx = A.effects(seen(side, c)); if (fx.strikes) g.strike[side] -= dt / fx.cool;
			g.next[side] -= dt; if (g.next[side] > 0) continue;
			g.next[side] = between(GND.wave, g.r) + fx.respawn;
			if (g.held == side || (g.turn && g.turn.side == side)) continue;
			let p = GND.win; if (fx.strikes && g.strike[side] <= 0) { g.strike[side] = GND.every; p += GND.strike; out.push({e: 'strike', side}) }
			if (g.r() < p) g.turn = {side, left: GND.turn[g.held ? 1 : 0]};
		}
		if (g.turn && (g.turn.left -= dt) <= 0) { const side = g.turn.side; g.turn = null; if (g.held) out.push({e: 'lost', side: g.held}); g.held = side; g.heldAt = g.t; out.push({e: 'taken', side}) }
		if (g.held) {
			g.time[g.held] += dt;
			if (g.t - g.heldAt > GND.first && (g.t - g.lastShot >= GND.pulse || g.lastSide != g.held)) { g.lastShot = g.t; g.lastSide = g.held; g.shots[g.held]++; g.pulses.push({side: g.held, t0: g.t}); out.push({e: 'shot', side: g.held}) }
		}
	}
	/* a pulse in flight lands, whoever holds the cannon by then */
	for (const q of g.pulses) if (!q.landed && g.t >= q.t0 + GND.climb) { q.landed = true; if (q.take != null) { const i = q.side == 'att' ? 1 : 0; g.left[i] -= q.take; out.push({e: 'hit', side: q.side, take: q.take}) } else out.push({e: 'hit', side: q.side}) }
	g.pulses = g.pulses.filter(q => g.t - q.t0 < GND.climb + 1);
	return out;
}

/* ---------- the Orbital Strike Suite (docs/plan-rifthelm-big-ships.md, "The Orbital Strike Suite"; Part 10) ----------
   The owner's notes: "L/XL ships will have the 'Orbital Strike Suite' that is used to provide support for RH:FP ground battles
   ... Ships with an OSS will see requested strike locations on a planet's surface. Targeting these locations aligns your ship
   and weapons, then once aligned & aimed fires at the targeted location." And: "The computer's squad leaders and players on
   the ground ask; the ship's own weapons fire."
   OSS (*start*): alt, how near the world's surface the ship must be (m); open, how long a request stands (s); every, the wait
   between a pressed side's requests (s); aim, how long the weapons train once the ship is aligned (s); cool, how long the
   weapons that fired are hot (s); pay (SU) and standing for a request answered; lance, the damage a second today's strike is
   worth; circle, today's strike (lethal inside, nothing past, m) and most, how far a full broadside grows it; push, what an
   answered request is worth to the orbit's control. */
const OSS = {alt: 300000, open: 45, every: [60, 120], aim: 1.5, cool: 30, pay: 15000, standing: 2, lance: 400, circle: [6, 12], most: 2, push: 0.06, spread: 0.012};
/* the strike a ship's weapons make: from the damage a second of those that bear (dps): the circle grows with its square root,
   from half of today's for a ship with a quarter of a lance's worth, to OSS.most times for a full broadside */
function strikeOf(dps) { const k = Math.max(0.5, Math.min(OSS.most, Math.sqrt(Math.max(0, dps) / OSS.lance))); return {k, lethal: OSS.circle[0] * k, none: OSS.circle[1] * k, dps} }
/* a ground battle's requests: g.req = {next, list: [{id, side, dir (from the world's centre, unit), t0}], n}. The side that
   does not hold the cannon is pressed and asks, one request each OSS.every while it is; each stands OSS.open. site: the unit
   direction from the world's centre to the battle. Gives what happened: {e: 'asked' | 'lapsed', r} */
function requests(g, dt, site) {
	const out = [], Q = g.req || (g.req = {next: between(OSS.every, g.r) * 0.35, list: [], n: 0});
	for (const r of Q.list) if (!r.gone && g.t - r.t0 >= OSS.open) { r.gone = true; out.push({e: 'lapsed', r}) }
	Q.list = Q.list.filter(r => !r.gone);
	const side = g.held ? other(g.held) : null; if (!side) return out;
	Q.next -= dt; if (Q.next > 0) return out; Q.next = between(OSS.every, g.r);
	const a = Math.abs(site[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], e1 = norm(cross(site, a)), e2 = cross(site, e1), an = g.r() * 6.283, k = OSS.spread * g.r();
	const r = {id: 'sr' + (++Q.n), side, dir: norm(add(site, add(mul(e1, Math.cos(an) * k), mul(e2, Math.sin(an) * k)))), t0: g.t}; Q.list.push(r); out.push({e: 'asked', r});
	return out;
}
const requestLeft = (g, r) => Math.max(0, OSS.open - (g.t - r.t0));
/* a request answered by a ship's strike: it is taken off, and on the ground it is that side's strike (groundStep's own: its wave
   takes the cannon likelier by GND.strike). Gives whether the cannon is turning its way */
function answer(g, r) {
	if (g.req) g.req.list = g.req.list.filter(x => x !== r); r.gone = true; const side = r.side;
	if (g.rec || g.held == side || (g.turn && g.turn.side == side)) return false;
	if (g.r() < GND.win + GND.strike) { g.turn = {side, left: GND.turn[g.held ? 1 : 0]}; return true } return false;
}
/* whether a ship at p can strike a point: its height over the world (centre c, radius R) under OSS.alt, and the point (unit
   direction dir from the centre) over its horizon. Gives {ok, alt, why} */
function strikeReach(p, c, R, dir) {
	const v = sub(p, c), d = len(v), alt = d - R; if (alt > OSS.alt) return {ok: false, alt, why: 'far'};
	return dot(norm(v), dir) * d > R ? {ok: true, alt} : {ok: false, alt, why: 'horizon'};
}

/* ---------- the fight in orbit ---------- */
/* what a loss is worth to the other side's control */
const worth = size => size == 'L' || size == 'XL' ? ORB.worth.escort : ORB.worth.fighter;
/* a capital ship made ready: its hull where the assault left it, shields, generator and turrets that pilots can strip.
   cs: combat.js state, h: 0 to 1 */
function ready(cs, h) {
	cs.hull = Math.max(1, clamp(h, 0, 1) * cs.hullMax); cs.shieldMax = cs.shield = ORB.shield;
	for (const m of cs.fit.modules) { if (m.id == 'shields') m.hp = m.max = ORB.gen; if (m.id == 'weapons') m.hp = m.max = ORB.guns }
	return cs;
}
const worksOn = (cs, id) => { const m = cs.fit.modules.find(x => x.id == id); return !m || m.hp > 0 };
const stripped = cs => cs.shield <= 0 || !worksOn(cs, 'shields');
/* its crew at work: what was put out comes back after a while. down: {shields, weapons}: when each went (kept by play.js).
   Returns [{id, out: true | false}]: what went out or came back since */
function crew(cs, down, t) {
	const ev = [];
	for (const id of ['shields', 'weapons']) {
		const m = cs.fit.modules.find(x => x.id == id); if (!m) continue;
		if (m.hp <= 0 && down[id] == null) { down[id] = t; ev.push({id, out: true}) }
		else if (down[id] != null && t - down[id] >= ORB.repair) { m.hp = m.max; down[id] = null; ev.push({id, out: false}) }
	}
	return ev;
}
/* does a ship hold its fire on others just now: the one the cannon below fires on turns its point defence on the pulses,
   and fires about half as much at anyone else */
const guarding = (held, side, t) => held == other(side) && Math.floor(t / 1.5) % 2 == 0;

/* ---------- a ship going down ---------- */
/* the lights of it t seconds in: [{p (in the ship's axes, m), r, a, col}]: small explosions over the hull for 2.6 s, then a
   larger one and a ring spreading from it. low: fewer; dim: for reduced flashing */
function sinkFx(t, length, seed, low, dim) {
	const out = [], L = length / 2, n = low ? 12 : 26, r = rng(hashStr('sink:' + seed)), k = dim ? 0.4 : 1;
	for (let i = 0; i < n; i++) {
		const z = 1 - 2 * r(), w = (1 - z) / 2, p = [(r() * 2 - 1) * 0.36 * length * w, (r() * 2 - 1) * 0.12 * length * w, z * L], at = i / n * ORB.sink, big = 0.5 + r(), a = (t - at) / 0.7;
		if (a >= 0 && a < 1) out.push({p, r: length * 0.022 * big * (0.5 + a), a: (1 - a) * k, col: [1, 0.72 - 0.25 * a, 0.35 - 0.2 * a]});
	}
	const b = t - ORB.sink; if (b < 0 || b > ORB.blast) return out;
	const f = b / 1.3; if (f < 1) { out.push({p: [0, 0, 0], r: length * (0.1 + 0.18 * f), a: (1 - f) * k, col: [1, 0.82, 0.55]}); out.push({p: [0, 0, 0], r: length * 0.07 * (1 + f), a: (1 - f) * k, col: [1, 1, 0.95]}) }
	const g = b / ORB.blast, R = length * (0.15 + 1.5 * (1 - Math.pow(1 - g, 2))), m = low ? 48 : 150;
	for (let i = 0; i < m; i++) { const u = i / m * 2 * Math.PI; out.push({p: [Math.cos(u) * R, Math.sin(u) * R * 0.35, Math.sin(u) * R * 0.94], r: length * (low ? 0.034 : 0.022) * (1 + g), a: (low ? 0.6 : 0.42) * (1 - g) * k, col: [0.6, 0.82, 1]}) }
	return out;
}

/* ---------- its wreck ---------- */
/* what a wreck holds: the tonnes left of its 40 (mined: P.mined, the galaxy's record of what has been taken, by key), and
   the goods that come loose, one after another */
const wreckKey = id => 'wreck|' + id;
const wreckLeft = (id, mined) => Math.max(0, ORB.wreck - ((mined || {})[wreckKey(id)] || 0));
const SALVAGE = ['Munitions', 'Munitions', 'Titanium', 'Titanium', 'Aluminum', 'Machinery', 'Electronics', 'Iron'];
const salvageAt = (id, k) => SALVAGE[Math.floor(rng(hashStr('salvage:' + id + ':' + k))() * SALVAGE.length)];
/* where it lies: where its side's ship flew, turned over */
function wreckPose(S, side, id) { const r = rng(hashStr('wreck-pose:' + id)), a = 0.5 + 1.2 * r(), b = r() * 6.283; return {pos: S[side], f: norm(dirAt(S, [Math.cos(b), -0.35, Math.sin(b)])), up: norm(dirAt(S, [Math.sin(a) * Math.sin(b), Math.cos(a), -Math.sin(a) * Math.cos(b)]))} }

/* ---------- what the wing's others see ---------- */
const r0 = v => v.map(x => Math.round(x)), r3 = x => Math.round(x * 1e3) / 1e3, SIDES = ['att', 'def'];
/* V: {w (the world), p: [powers], h: [hulls], x: [stripped], c, held, site, att, def (places), q: [[side, age]], k: null or
   {side, age, length, f, up}}; o: the message's centre */
function pack(V, o) {
	return {w: V.w, p: V.p, h: V.h.map(r3), x: V.x.map(b => b ? 1 : 0), c: r3(V.c), g: V.held ? SIDES.indexOf(V.held) : -1, s: r0(sub(V.site, o)), a: r0(sub(V.att, o)), d: r0(sub(V.def, o)), q: V.q.slice(0, 8).map(([s, t]) => [SIDES.indexOf(s), r3(t)]),
		k: V.k ? [SIDES.indexOf(V.k.side), r3(V.k.age), V.k.length, V.k.f.map(r3), V.k.up.map(r3)] : null};
}
const vec = (v, m) => Array.isArray(v) && v.length == 3 && v.every(x => num(x) && Math.abs(x) <= m), bit = x => x === 0 || x === 1;
function unpack(m, o) {
	if (!m || typeof m != 'object' || typeof m.w != 'string' || m.w.length > 60 || !Array.isArray(m.p) || m.p.length != 2 || !m.p.every(x => typeof x == 'string' && x.length <= 40) || !Array.isArray(m.h) || m.h.length != 2 || !m.h.every(x => num(x) && x >= 0 && x <= 1)) return null;
	if (!Array.isArray(m.x) || m.x.length != 2 || !m.x.every(bit) || !num(m.c) || Math.abs(m.c) > 1 || ![-1, 0, 1].includes(m.g) || ![m.s, m.a, m.d].every(v => vec(v, 5e7)) || !Array.isArray(m.q) || m.q.length > 8 || !m.q.every(x => Array.isArray(x) && bit(x[0]) && num(x[1]) && x[1] >= 0 && x[1] < 60)) return null;
	const k = m.k; if (k != null && !(Array.isArray(k) && bit(k[0]) && num(k[1]) && k[1] >= 0 && k[1] < 60 && num(k[2]) && k[2] > 10 && k[2] < 5000 && vec(k[3], 1.1) && vec(k[4], 1.1))) return null;
	return {w: m.w.replace(/[<>]/g, ''), p: m.p.slice(), h: m.h.slice(), x: m.x.map(Boolean), c: m.c, held: m.g < 0 ? null : SIDES[m.g], site: add(m.s, o), att: add(m.a, o), def: add(m.d, o), q: m.q.map(x => [SIDES[x[0]], x[1]]), k: k ? {side: SIDES[k[0]], age: k[1], length: k[2], f: k[3].slice(), up: k[4].slice()} : null};
}
const RiftOrbit = {OSS, strikeOf, requests, requestLeft, answer, strikeReach, ORB, GND, other, sideOf, powerOf, seen, spot, dirAt, placeAt, ground, groundStep, owed, worth, ready, stripped, crew, guarding, sinkFx, wreckKey, wreckLeft, salvageAt, wreckPose, pack, unpack};
if (isNode) module.exports = RiftOrbit; else root.RiftOrbit = RiftOrbit;
})(typeof window != 'undefined' ? window : this);
