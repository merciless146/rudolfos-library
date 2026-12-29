/* ===== Rifthelm: ships in cruise (docs/plan-rifthelm-cruise.md; 0.9.87) =====
   Cruise is a space of its own (the owner, 2026-12-22: "Cruise is a different instance from normal space"). This file
   holds its rules, apart from the game that draws and flies them:
   - who sees whom there (sightRatio, sight): "Ships in cruise can directly see eachother if their speeds are similar
     within a certain range", and "dropping to the lowest cruise speed reduces your profile under what can be detected
     by ships going sufficiently faster";
   - the computer's ships in cruise (make, step): traders, smugglers and hunted ships between the system's places, and
     the pirates, police, assassins and Riftborn that hunt them;
   - the cruisebreaker (breakRatio, lights) and the contest it starts (contest, contestStep);
   - the low wake a targeted ship leaves where it drops out (wake, wakeOut), and the high wake any ship leaves where it
     jumped to another system (HIGH, inReach, bound).
   A cruising ship is a point with a course and a speed: {p, f (its nose), v, size, turn, ...}. Pure: plain data, no
   drawing, its own seeded random numbers. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const ML = typeof require != 'undefined' ? require('./masslock.js') : root.RiftMassLock;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.sqrt(dot(a, a)), norm = a => { const l = len(a) || 1; return mul(a, 1 / l) };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180;
const angle = (a, b) => Math.acos(clamp(dot(a, b), -1, 1));
/* a, turned towards b by at most r radians */
function turnTo(a, b, r) { const g = angle(a, b); if (g <= r || g < 1e-6) return b.slice(); let ax = cross(a, b); if (len(ax) < 1e-9) ax = cross(a, Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]); return spin(a, norm(ax), r) }
/* v turned round a unit axis */
function spin(v, ax, r) { const c = Math.cos(r), s = Math.sin(r); return norm(add(add(mul(v, c), mul(cross(ax, v), s)), mul(ax, dot(ax, v) * (1 - c)))) }
function rng(seed) { let a = 2166136261; for (const ch of String(seed)) a = Math.imul(a ^ ch.charCodeAt(0), 16777619); return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, a | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

/* ---------- who sees whom ---------- */
const SIGHT = {reach: 30, least: 5e5, ratio: 3, lo: 1.5, hi: 6, hold: 3};
/* the cruisebreaker's own number: its grade's and its size's */
const BREAK = {grade: {C: 1.1, B: 1.25, A: 1.4}, size: [0, 0, 0.1, 0.2], range: {C: 8, B: 10, A: 12}, cone: 30, lo: 1, hi: 2.5, rest: 60};
const ORDER = ['XS', 'S', 'M', 'L', 'XL', 'Capital'], rank = z => Math.max(0, ORDER.indexOf(z));
const number = b => b ? (BREAK.grade[b.grade] || BREAK.grade.C) + (BREAK.size[b.size] || 0) : 1;
/* the fifth root of how many times as heavy you are (weights as mass lock counts them) */
const massK = (mine, theirs) => Math.pow(ML.weight(mine) / ML.weight(theirs), 0.2);
/* how many times as fast as another ship you may be going and still see it */
const sightRatio = (me, o) => clamp(SIGHT.ratio * massK(me.size, o.size) * number(me.breaker), SIGHT.lo, SIGHT.hi);
const reachOf = v => Math.max(SIGHT.least, SIGHT.reach * v);
/* (the owner, 2026-12-29) what a ship in cruise looks like to another: a pulsing point of light with a luminescent trail,
   in the colour of how it stands to you (the HUD's own: hud.js C and STANCE), a Riftborn in its own violet.
   LIGHT: the pulse's period (seconds) and depth; the trail's length in lengths of the ship, its glows, and its shimmer.
   pulse(): the point's brightness and size, 1 - depth to 1 + depth, each ship in its own time (its id); steady when the
   person asked for less flashing. trail(): the share of light at glow i of n: fading to the end, with a slow wave down it.
   SCAN: the warrant and manifest scanners in cruise reach a third as far as sight does (ten seconds of your own flight),
   and take what they take in normal space; scanIn(): is a ship d metres off inside that, at your speed v */
const LIGHT = {period: 1.4, depth: 0.35, len: 16, glows: 44, wave: 0.18, cols: {wing: [0.42, 0.79, 0.91], friend: [0.5, 0.82, 0.66], neutral: [0.95, 0.64, 0.23], hostile: [0.9, 0.28, 0.3], wingfoe: [0.73, 0.55, 1], riftborn: [0.75, 0.45, 1]}};
const lightCol = (stance, role) => role == 'riftborn' ? LIGHT.cols.riftborn : LIGHT.cols[stance] || LIGHT.cols.neutral;
const phaseOf = id => { let h = 2166136261; for (const ch of String(id)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return (h >>> 0) / 4294967296 };
const pulse = (t, id, calm) => calm ? 1 : 1 + LIGHT.depth * Math.sin(2 * Math.PI * (t / LIGHT.period + phaseOf(id)));
const trail = (i, n, t, calm) => { const k = i / n, fade = (1 - k) * (1 - k); return calm ? fade : fade * (1 - LIGHT.wave + LIGHT.wave * Math.sin(2 * Math.PI * (k * 3 - t * 0.9))) };
const SCAN = {reach: 10, secs: 3};
const scanIn = (d, v) => d <= Math.max(SIGHT.least / 3, SCAN.reach * Math.max(1, v));
/* what me sees of o: 'seen'; 'streak' (it is going too much faster: someone is there, no more); or null (out of reach,
   behind a world, or going too much slower to be seen at all) */
function sight(me, o, world) {
	if (len(sub(o.p, me.p)) > reachOf(me.v)) return null;
	const R = sightRatio(me, o), va = Math.max(1, me.v), vb = Math.max(1, o.v);
	if (va > R * vb) return null;
	if (world && hidden(world, me.p, o.p)) return null;
	return vb > R * va ? 'streak' : 'seen';
}
/* is there a world, a star or a ring between two points? world.bodies: [{p, r, ring, axis}] */
function hidden(world, a, b) {
	const d = sub(b, a), L = len(d); if (L < 1) return false; const u = mul(d, 1 / L);
	for (const B of world.bodies || []) {
		const w = sub(B.p, a), t = clamp(dot(w, u), 0, L); if (len(sub(add(a, mul(u, t)), B.p)) < B.r) return true;
		if (B.ring && B.axis) { const za = dot(sub(a, B.p), B.axis), zb = dot(sub(b, B.p), B.axis); if (za * zb < 0) { const q = add(a, mul(d, za / (za - zb))), r = len(sub(q, B.p)); if (r > 1.35 * B.r && r < 2.3 * B.r) return true } }
	}
	return false;
}

/* ---------- the cruisebreaker ---------- */
/* the biggest ship a module can hold: size 1 up to M, 2 up to L, 3 any */
const holds = (b, size) => !!b && rank(size) <= (b.size >= 3 ? 5 : b.size == 2 ? 3 : 2);
/* how many times your speed the target may be going (before its floor and ceiling: raw) */
const breakRatio = (me, o) => clamp(number(me.breaker) * massK(me.size, o.size), BREAK.lo, BREAK.hi);
/* the three lights, and what else stops it */
function lights(me, o, world) {
	const b = me.breaker, d = sub(o.p, me.p), L = len(d), ratio = b ? breakRatio(me, o) : 0;
	const range = !!b && L <= BREAK.range[b.grade] * me.v, los = !hidden(world || {}, me.p, o.p), speed = !!b && o.v <= ratio * me.v * 1.0001;
	const size = holds(b, o.size), nose = L < 1 || angle(me.f, mul(d, 1 / L)) <= BREAK.cone * RAD;
	return {range, los, speed, size, nose, ratio, share: o.v / Math.max(1, me.v), secs: L / Math.max(1, me.v), all: range && los && speed && size && nose};
}
/* the breaker safety between two of a wing's pilots (the owner: "It requires both wing pilots having the safety
   disabled to occur"): null when they may, else whose is on */
const safety = (mine, theirs) => mine ? 'mine' : theirs ? 'theirs' : null;

/* ---------- the contest ---------- */
/* m: the meter, −1 (the defender has it) to 1 (the attacker has it), from the middle. b: from the attacker to the
   defender. The breaker holds the two together: what the defender's turning does is swing b round, by how far its
   nose is off it, and the attacker's nose must follow. swing: seconds of flight between the two, for that. */
const CONTEST = {cone: 6, win: 8, grade: {C: 1, B: 1.15, A: 1.3}, heavy: 0.85, most: 25, notch: 0.75, swing: 4, gap: [3000, 5000], thrown: {rookie: 3, pilot: 4, admiral: 5}, spin: [40, 90], driveRest: 10, clear: 1};
function contest(att, def, seed) {
	const k = (CONTEST.grade[(att.breaker || {}).grade] || 1) * Math.pow(CONTEST.heavy, Math.max(0, rank(def.size) - rank(att.size)));
	return {m: 0, t: 0, k, b: norm(sub(def.p, att.p)), d0: len(sub(def.p, att.p)), over: null,
		/* a nimble ship in a slow one's hold swings the line less for each degree it turns, so that the hulls do not decide it alone */
		swing: CONTEST.swing * clamp(Math.sqrt((def.turn || 0.3) / (att.turn || 0.3)), 0.8, 2), r: rng('contest:' + seed), held: false, err: 0};
}
/* the line between the two, swung by the two noses (fa, fd), and whether it is held */
function sway(X, fa, fd, dt) {
	const side = sub(sub(fd, fa), mul(X.b, dot(sub(fd, fa), X.b)));
	X.b = norm(add(X.b, mul(side, dt / X.swing)));
	X.err = angle(fa, X.b) / RAD; X.held = X.err <= CONTEST.cone;
}
/* one step: fa and fd, the two noses; yields: the defender is giving in. Returns how it ended, or null */
function contestStep(X, fa, fd, dt, yields) {
	if (X.over) return X.over;
	X.t += dt; sway(X, fa, fd, dt);
	if (yields && X.m < CONTEST.notch) return X.over = 'yield';
	X.m = clamp(X.m + (X.held ? X.k : -1) * dt / CONTEST.win, -1, 1);
	if (X.m >= 1) return X.over = 'forced';
	if (X.m <= -1 || X.t >= CONTEST.most) return X.over = 'escape';
	return null;
}
const canYield = X => X.m < CONTEST.notch;
/* who drops, and who is thrown (without control for a few seconds) */
const ENDINGS = {escape: {att: true, def: false, thrown: true}, forced: {att: true, def: true, thrown: true}, yield: {att: true, def: true, thrown: false}};
/* the computer's hand on the stick. skill: about 0.4 (poor) to 1.6 (an ace). me: {f, turn (rad/s)}
   chasing: the nose onto b, a little behind it and wandering off it; slipping: turning one way and then another */
const HAND = {wander: 4.7, lead: 0.55};
function chase(X, me, skill, dt) {
	const H = X.ha || (X.ha = {e: [0, 0], to: [0, 0], at: 0, b: X.b.slice()});
	if (X.t >= H.at) { H.at = X.t + 0.5 + X.r() * 0.9; const a = X.r() * 2 * Math.PI, q = HAND.wander / Math.pow(skill, 1.6) * (0.35 + X.r()); H.to = [Math.cos(a) * q * RAD, Math.sin(a) * q * RAD] }
	for (const i of [0, 1]) H.e[i] += (H.to[i] - H.e[i]) * Math.min(1, 2.5 * dt);
	H.b = norm(add(H.b, mul(sub(X.b, H.b), Math.min(1, dt / (HAND.lead / skill)))));
	const u = norm(cross(H.b, Math.abs(H.b[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), w = cross(H.b, u);
	return turnTo(me.f, norm(add(H.b, add(mul(u, H.e[0]), mul(w, H.e[1])))), me.turn * dt);
}
function slip(X, me, skill, dt) {
	const H = X.hd || (X.hd = {ax: null, at: 0});
	if (!H.ax || X.t >= H.at) { const q = X.r() * 2 - 1, a = X.r() * 2 * Math.PI, s = Math.sqrt(1 - q * q); H.ax = norm(cross(me.f, norm([s * Math.cos(a), s * Math.sin(a), q]))); H.at = X.t + 1.2 + X.r() * 2.4 }
	/* no further round than square to the line: past that it would be flying back at the other */
	const f = spin(me.f, H.ax, me.turn * Math.min(1, 0.25 + 0.75 * skill) * dt);
	return angle(f, X.b) > 85 * RAD && angle(f, X.b) > angle(me.f, X.b) ? me.f : f;
}

/* ---------- the computer's ships in cruise ---------- */
const CRUISE = {cap: 200 * 299792458, min: 2000, low: 0.02};
const HUNTERS = ['pirate', 'patrol', 'marshal', 'navy', 'assassin', 'riftborn'];
/* how well each flies a contest, and how often it carries the module, or gives in */
const SKILL = {pirate: 0.95, patrol: 1, marshal: 1.3, navy: 1.05, assassin: 1.2, riftborn: 1.25, trader: 0.5, smuggler: 1, target: 0.9};
const CARRY = {assassin: 1, riftborn: 1, pirate: 0.6, patrol: 0.4, marshal: 0.4, navy: 0.4};
const YIELD = {trader: 0.6, smuggler: 0.1, target: 0};
const HUNT = {ready: 3, search: 20, chase: 90, rest: 60, grace: 25, again: 120, follow: 4, trips: 5};
/* who hunts whom. o: {role, wanted, cargo (tonnes), price (someone has paid for it)}; me: true for a pilot */
function preys(h, o) {
	if (h == o || !HUNTERS.includes(h.role) || h.role == o.role && !o.me) return false;
	const hunter = HUNTERS.includes(o.role);
	if (h.role == 'riftborn') return o.role != 'riftborn' && !o.bound;   /* (ending.js: bound: a pilot they keep the peace with) */
	if (o.role == 'riftborn') return false;
	if (h.role == 'pirate') return !hunter && o.cargo > 0;
	if (h.role == 'assassin') return o.role == 'target' || !!(o.me && o.price);
	return !!o.wanted || o.role == 'smuggler' || o.role == 'pirate';   /* the police */
}
/* how many cruise at once, and who. sys: {ports, owned (there is law), contested, rift, heart} */
function count(sys) { return sys.rift ? (sys.heart ? 4 : 3) : clamp(2 + Math.min(3, sys.ports || 0) + (sys.owned ? 2 : 0) + (sys.contested ? 1 : 0), 2, 8) }
const MIX = {law: {trader: 0.5, patrol: 0.17, pirate: 0.14, smuggler: 0.09, navy: 0.05, assassin: 0.02, target: 0.03}, wild: {trader: 0.36, pirate: 0.32, smuggler: 0.2, assassin: 0.05, target: 0.07}};
function roleOf(sys, r) { if (sys.rift) return 'riftborn'; const M = sys.owned ? MIX.law : MIX.wild; let x = r(); for (const k in M) { x -= M[k]; if (x < 0) return k } return 'trader' }
/* (Part 4) those that leave the system from cruise. trader: this share of them are on their way out, and jump somewhere
   along it; hunted: this share of the hunted ships that find a hunter after them jump rather than run; charge: seconds.
   (rj: their own random numbers, so that who cruises where is as it was) */
const LEAVE = {trader: 0.25, hunted: 0.5, charge: 8};
function make(sys, seed) { return {sys, list: [], drops: [], r: rng('cruisers:' + seed), rj: rng('jumps:' + seed), t: 0, next: 0, n: 0, first: true} }
/* one ship. places: [{name, p, stop (m from p, where cruise drops out)}] */
function spawn(C, world, o) {
	const r = C.r, P = world.places; if (P.length < 2) return null;
	let role = o && o.role || roleOf(C.sys, r);
	/* (hunters stay and the hunted come and go: no more than half may hunt, or in the end all would) */
	if (!(o && o.role) && role != 'riftborn' && HUNTERS.includes(role) && C.list.filter(c => c.hunter).length >= Math.ceil(count(C.sys) / 2)) role = r() < 0.75 ? 'trader' : r() < 0.6 ? 'smuggler' : 'target';
	const hunter = HUNTERS.includes(role);
	const i = Math.floor(r() * P.length); let j = Math.floor(r() * (P.length - 1)); if (j >= i) j++;
	const from = o && o.from || P[i], to = o && o.to || P[j] == from ? P.find(q => q != from) : P[j], line = sub(to.p, from.p), L = len(line), u = norm(line);
	const c = Object.assign({id: 'c' + (++C.n), role, hunter, size: 'M', turn: 0.25, breaker: null, from, to: o && o.to || to, f: u, v: CRUISE.min, thr: role == 'trader' ? 0.7 + 0.3 * r() : role == 'smuggler' ? 0.35 + 0.6 * r() : role == 'patrol' ? 0.45 + 0.3 * r() : hunter ? 0.2 + 0.35 * r() : 0.9,
		wanted: role == 'pirate' || role == 'smuggler', cargo: role == 'trader' || role == 'smuggler' ? 1 : 0, state: 'go', prey: null, rest: 0, carry: r() < (CARRY[role] || 0), low: 0}, o || {});
	/* at the start some are already on their way; afterwards each sets out from its place */
	const k = o && o.p ? null : C.first || hunter ? 0.15 + 0.7 * r() : 0;
	if (k != null) { const off = norm(cross(u, Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); c.p = k ? add(add(from.p, mul(line, k)), mul(off, L * 0.02 * (r() - 0.5))) : add(from.p, mul(u, from.stop * 1.02)); if (k) c.v = Math.max(CRUISE.min, world.limit(c.p) * c.thr * 0.8) }
	if (!o && role == 'trader' && C.rj() < LEAVE.trader) c.leaves = 0.2 + 0.6 * C.rj();   /* (this share of the way still to go) */
	C.list.push(c); return c;
}
/* is it off to another system? Charging, it flies on; pulled into a contest, it must begin again */
function leaving(C, c, all, dt) {
	if (c.hunter || c.stays) return false;
	if (c.role == 'target' && c.flees == null && all.some(h => h.prey == c)) c.flees = C.rj() < LEAVE.hunted;
	if (c.jc == null) { if (!(c.flees || c.leaves != null && len(sub(c.to.p, c.p)) < c.leaves * len(sub(c.to.p, c.from.p)))) return false; c.jc = LEAVE.charge }
	return (c.jc -= dt) <= 0;
}
/* round anything in the way: the point to steer at on the way to g */
function round(world, p, g) {
	const d = sub(g, p), L = len(d), u = norm(d); let best = null;
	for (const B of world.bodies) {
		const w = sub(B.p, p), t = dot(w, u), at = len(sub(B.p, g)); let R = B.r * (B.star ? 4.5 : 1.6);
		if (at < B.r) continue;   /* (it is where it is going) */
		if (at < R * 1.3) R = B.r * 1.05;   /* (a place close by it: only the world itself is in the way) */ if (t <= 0 || t >= L) continue;
		const miss = sub(add(p, mul(u, t)), B.p), m = len(miss); if (m >= R || len(w) <= B.r) continue;
		const out = m > 1 ? mul(miss, 1 / m) : norm(cross(u, [0.3, 1, 0.2]));
		/* (close in already, off to the side first; else past its edge) */
		if (!best || t < best.t) best = {t, at: add(len(w) < R * 1.2 ? p : B.p, mul(out, R * 1.25))};
	}
	return best ? best.at : g;
}
/* one step of flight towards g (its place, stop: where to drop), at a share of what is allowed here */
function fly(c, g, stop, thr, dt, world) {
	const lim = clamp(world.limit(c.p), CRUISE.min, CRUISE.cap), rem = len(sub(g, c.p)) - (stop || 0), want = norm(sub(round(world, c.p, g), c.p)), off = angle(c.f, want);
	c.f = turnTo(c.f, want, Math.max(c.turn, 0.2) * dt);
	let k = stop != null ? clamp(Math.max(0, rem) / 2.5 / lim, CRUISE.low, thr) : thr; if (off > 0.3) k = Math.min(k, 0.06);
	const w = Math.max(CRUISE.low, k) * lim; c.v = Math.min(lim, c.v + (w - c.v) * Math.min(1, 1.5 * dt) + (w > c.v ? 50 * dt : 0));
	c.p = add(c.p, mul(c.f, c.v * dt));
	for (const B of world.bodies) { const w = sub(c.p, B.p), m = len(w); if (m < B.r * 1.05) c.p = add(B.p, mul(m > 1 ? mul(w, 1 / m) : c.f, B.r * 1.05)) }   /* (never into one) */
	return rem;
}
/* the whole of it, one step. world: {bodies, places, limit(p)}; me: the pilot in cruise ({p, f, v, size, turn, breaker,
   role: 'me', me: true, wanted, cargo, price, id: 'me'}) or null; o: {skill (the difficulty's), hunts (may the pilot be
   hunted), make(c) (dress a new one)}.
   Returns what happened: {k: 'arrive', c}; {k: 'jump', c} (to another system); {k: 'warn', c, on} (a hunter's lock is forming); {k: 'contest', att, def};
   {k: 'end', X, how} */
function step(C, dt, world, me, o) {
	const ev = [], r = C.r; o = o || {}; C.t += dt; if (me) C.meFor = (C.meFor || 0) + dt; else C.meFor = 0;
	/* their number */
	const want = o.count != null ? o.count : count(C.sys);
	if (C.first) { while (C.list.length < want) { const c = spawn(C, world); if (!c) break; if (o.make) o.make(c) } C.first = false; C.next = C.t + 15 }
	else if (C.t >= C.next) { C.next = C.t + 12 + r() * 16; if (C.list.length < want) { const c = spawn(C, world); if (c && o.make) o.make(c) } }
	C.drops = C.drops.filter(d => C.t - d.t < 120);
	const all = me ? C.list.concat([me]) : C.list;
	for (const c of C.list) {
		if (c.gone || c.X) continue;
		if (c.rest > 0) c.rest -= dt;
		if (c.hunter && c.breaker && c.rest <= 0) hunt(C, c, all, dt, world, me, o, ev);
		if (c.X) continue;
		if (c.state == 'hunt') continue;
		if (leaving(C, c, all, dt)) { c.gone = true; ev.push({k: 'jump', c}); continue }
		/* the hunted hide: a smuggler that sees a hunter near drops to the lowest speed for a while */
		if (!c.hunter && c.low <= 0 && r() < dt * (c.role == 'smuggler' ? 0.35 : c.role == 'target' ? 0.3 : 0.012) && all.some(h => (h.hunter || h.me) && sight(c, h, world))) c.low = 8 + r() * 10;
		if (c.low > 0) c.low -= dt;
		const rem = fly(c, c.to.p, c.to.stop, c.low > 0 ? CRUISE.low : c.thr, dt, world);
		if (rem < 0 || len(sub(c.to.p, c.p)) < c.to.stop) {
			c.trips = (c.trips || 0) + 1;
			if (c.hunter && c.trips < HUNT.trips) { const t = c.to, P = world.places.filter(q => q != t); c.from = t; c.to = P[Math.floor(r() * P.length)] || c.from; c.f = norm(sub(c.to.p, c.p)) }   /* a hunter goes back along the lanes */
			else { c.gone = true; ev.push({k: 'arrive', c}) }
		}
	}
	/* the contests you have no part in: the computer's own, and (0.9.118) those of a wing's other pilots, whose noses come from
	   their own games (steer) and who may let go or give in; too near a world (o.ends), a pilot is thrown out of cruise, clean */
	for (const X of C.contests || []) if (!X.over && !X.mine) {
		const A = X.att, D = X.def; if (A.steer) A.steer(dt); else A.f = chase(X, A, X.as, dt); if (D.steer) D.steer(dt); else D.f = slip(X, D, X.ds, dt); together(X, dt, world);
		const near = (A.steer || D.steer) && o.ends && (o.ends(A.p) || o.ends(D.p));
		const how = A.lets ? 'escape' : near ? 'yield' : contestStep(X, A.f, D.f, dt, D.steer ? D.yields : X.gives != null && X.m >= X.gives); if (how) { finish(C, X, how); ev.push({k: 'end', X, how}) }
	}
	C.contests = (C.contests || []).filter(X => !X.over); C.list = C.list.filter(c => !c.gone);
	return ev;
}
/* a hunter: looks for prey, closes on it, and starts a contest when its lights have been lit for 3 seconds */
function hunt(C, c, all, dt, world, me, o, ev) {
	const ok = q => !q.gone && !q.X && holds(c.breaker, q.size) && preys(c, q) && !(q.me && (!o.hunts || C.meFor < HUNT.grace || C.t < (C.meRest || 0)));
	let q = c.prey; if (q && (!ok(q) || q.me && !me)) q = c.prey = null;
	if (!q) {
		if (c.ready) { c.ready = 0 }
		c.state = 'go'; if (C.t < (c.look || 0)) return; c.look = C.t + 0.5 + C.r() * 0.5;
		let bd = Infinity; for (const k of all) if (ok(k) && sight(c, k, world)) { const d = len(sub(k.p, c.p)) * (k.me ? 0.8 : 1); if (d < bd) { bd = d; q = k } }
		if (!q) return; c.prey = q; c.since = C.t; c.lost = 0;
	}
	c.state = 'hunt';
	const d = len(sub(q.p, c.p)), see = sight(c, q, world);
	if (see) { c.lost = 0; c.last = q.p.slice() } else c.lost += dt;
	/* lost it: slow down where it was last seen, and look; then give up */
	if (c.lost > HUNT.search || C.t - c.since > HUNT.chase) { if (c.ready) ev.push({k: 'warn', c, q, on: false}); c.prey = null; c.ready = 0; c.rest = 10; c.state = 'go'; return }
	const lim = clamp(world.limit(c.p), CRUISE.min, CRUISE.cap), aim = see ? add(q.p, mul(q.f, q.v * 0.5)) : c.last;
	/* a little faster than it while far, its own speed once close behind it */
	const gap = d / Math.max(1, q.v), k = see ? clamp(q.v * clamp(1 + (gap - HUNT.follow) * 0.22, 0.75, 3) / lim, CRUISE.low, 1) : 0.05;
	fly(c, aim, null, k, dt, world);
	const L = lights(c, q, world), was = c.ready > 0;
	c.ready = L.all && see == 'seen' ? (c.ready || 0) + dt : 0;
	if (!was && c.ready > 0) ev.push({k: 'warn', c, q, on: true}); else if (was && !c.ready) ev.push({k: 'warn', c, q, on: false});
	if (c.ready >= HUNT.ready) { begin(C, c, q, o); ev.push({k: 'contest', X: c.X, att: c, def: q}) }
}
/* flown by a person: you, or (0.9.118) another of the wing (wingcruise.js) */
const pilot = c => !!c.me || c.member != null;
/* (0.9.118) a contest let go of with no ending: one of the two has gone */
function release(X) { if (X.over) return; X.over = 'gone'; for (const c of [X.att, X.def]) { c.X = null; c.state = 'go'; c.prey = null; c.ready = 0 } }
/* a contest begun. as, ds: how well the computer's pilots fly it; gives: the mark at which its defender gives in */
function begin(C, att, def, o) {
	const X = contest(att, def, C.n + ':' + C.t.toFixed(2) + ':' + att.id), K = o && o.skill || 1;
	X.att = att; X.def = def; X.mine = att.me ? 'att' : def.me ? 'def' : null; att.X = def.X = X; att.ready = 0; def.jc = null; att.state = def.state = 'contest';
	X.v = Math.max(CRUISE.min, Math.min(att.v, def.v)); X.as = (att.skill || SKILL[att.role] || 1) * K; X.ds = (def.skill || SKILL[def.role] || 1) * K;
	X.gives = !pilot(def) && X.r() < (YIELD[def.role] || 0) ? 0.25 + X.r() * 0.42 : null;
	(C.contests = C.contests || []).push(X); return X;
}
/* the two held together: at one speed, the gap eased to a second and a half of flight; the attacker behind along b */
function together(X, dt, world) {
	const v = Math.min(X.v, world ? world.limit(X.def.p) : X.v); X.att.v = X.def.v = v;
	X.def.p = add(X.def.p, mul(X.def.f, v * dt)); X.d0 += (v * 1.5 - X.d0) * Math.min(1, 0.8 * dt); X.att.p = sub(X.def.p, mul(X.b, X.d0));
}
/* how it ends: who has left cruise, and where. A drop is kept two minutes, so that a pilot who comes to it finds them */
function finish(C, X, how) {
	const E = ENDINGS[how], att = X.att, def = X.def, at = how == 'escape' ? att.p : def.p; X.over = how;
	att.X = def.X = null; att.state = def.state = 'go'; att.prey = null; att.ready = 0;
	const gap = CONTEST.gap[0] + X.r() * (CONTEST.gap[1] - CONTEST.gap[0]), ships = [];
	const p0 = how == 'escape' ? att.p : pilot(def) ? sub(def.p, mul(X.b, gap)) : pilot(att) ? att.p : at;
	ships.push({c: att, side: 'att', p: p0, thrown: E.thrown}); if (E.def) ships.push({c: def, side: 'def', p: pilot(def) ? def.p : add(p0, mul(X.b, gap)), thrown: E.thrown});
	for (const k of ships) if (!pilot(k.c)) k.c.gone = true;   /* (another of the wing leaves cruise in their own game) */
	if (!E.def && !pilot(def)) def.low = 0;
	if (att.me || def.me) C.meRest = C.t + HUNT.again;
	const D = {t: C.t, p: p0, how, ships, gap}; C.drops.push(D); X.drop = D; return D;
}
/* ---------- wakes (Part 3) ---------- */
/* where a ship you had targeted left cruise: life (s) from the drop; near (m): this close to the point, cruise drops you;
   at (m): you come out this far short of it, facing it; fade (s): how long before its end the mark begins to go */
const WAKE = {life: 120, near: 2000, at: 1200, fade: 15};
const wake = (o, now) => Object.assign({kind: 'wake', p: [0, 0, 0], f: [1, 0, 0], ship: ''}, o, {born: now, until: now + WAKE.life});
const wakeLeft = (w, now) => Math.max(0, w.until - now), wakeFade = (w, now) => clamp(wakeLeft(w, now) / WAKE.fade, 0, 1);
/* where one who has followed it to p (nose f) comes out: on their own side of it, never the far one */
function wakeOut(w, p, f) { const d = sub(w.p, p), g = len(d) > 1 ? norm(d) : f; return {p: sub(w.p, mul(g, WAKE.at)), f: g} }
/* ---------- high wakes (Part 4) ---------- */
/* where a ship jumped to another system: as long as a low one; most: this many kept at once; near (m): a jump this close
   is told of; meet (s): one who follows within this finds the ship still on its way across the system it went to */
const HIGH = {most: 12, near: 10000, meet: 600};
/* seen from normal space and from cruise alike, as far as sensors reach there (v: your speed in cruise, else 0) */
const inReach = (w, p, v) => len(sub(w.p, p)) < reachOf(v || 0);
/* the newest kept, and the one you are reading */
function trim(wakes, keep) { const H = wakes.filter(w => w.kind == 'highwake'), out = H.filter(w => w != keep).slice(0, Math.max(0, H.length - HIGH.most)); return out.length ? wakes.filter(w => !out.includes(w)) : wakes }
/* where a ship of this role jumps to. list: the stars it can reach; q: {ok(star) (worlds enough to
   cruise between, so that one who follows can meet it), owned(star) (there is law), port(star)}: traders and
   the police to a port, those who avoid the law to space nobody holds, if one of a few looked at is so; else any */
function bound(list, role, q, r) {
	if (!list.length) return null; const wild = role == 'pirate' || role == 'smuggler' || role == 'target', got = [];
	for (let i = 0; i < 24 && got.length < 6; i++) { const x = list[Math.floor(r() * list.length)]; if (got.includes(x) || q.ok && !q.ok(x)) continue; got.push(x); if (role == 'riftborn' || (wild ? !q.owned(x) : q.port(x))) return x }
	return got[0] || list[Math.floor(r() * list.length)];
}
/* the words of it, in the game's nine languages */
const WORDS = {
	'Contact lost': {es: 'Contacto perdido', pt: 'Contato perdido', fr: 'Contact perdu', de: 'Kontakt verloren', ru: 'Контакт потерян', zh: '失去接触', ja: '目標を見失った', ko: '접촉 상실'},
	'CRUISEBREAKER': {es: 'ROMPECRUCERO', pt: 'QUEBRA-CRUZEIRO', fr: 'BRISE-CROISIÈRE', de: 'REISEFLUGBRECHER', ru: 'СРЫВАТЕЛЬ КРУИЗА', zh: '巡航阻断器', ja: 'クルーズブレイカー', ko: '순항 차단기'},
	'ESCAPE': {es: 'ESCAPE', pt: 'FUGA', fr: 'FUITE', de: 'FLUCHT', ru: 'ПОБЕГ', zh: '逃脱', ja: '離脱', ko: '탈출'},
	'IT ESCAPES': {es: 'ESCAPA', pt: 'ELE ESCAPA', fr: 'IL FUIT', de: 'ES ENTKOMMT', ru: 'УХОДИТ', zh: '对方逃脱', ja: '逃げられる', ko: '놓침'},
	'FORCED OUT': {es: 'EXPULSIÓN', pt: 'EXPULSO', fr: 'ÉJECTÉ', de: 'ERZWUNGEN', ru: 'ВЫБИТ', zh: '被迫脱离', ja: '強制離脱', ko: '강제 이탈'},
	'IT IS YOURS': {es: 'ES TUYA', pt: 'É SUA', fr: 'IL EST À VOUS', de: 'ES IST DEINS', ru: 'ОН ВАШ', zh: '已抓住', ja: '捕捉成功', ko: '포획'},
	'NO CONTROL': {es: 'SIN CONTROL', pt: 'SEM CONTROLE', fr: 'SANS CONTRÔLE', de: 'KEINE KONTROLLE', ru: 'НЕТ УПРАВЛЕНИЯ', zh: '失去控制', ja: '操縦不能', ko: '조종 불능'},
	'HELD': {es: 'SUJETA', pt: 'PRESA', fr: 'TENU', de: 'GEHALTEN', ru: 'ЗАХВАЧЕН', zh: '已锁住', ja: '捕捉中', ko: '고정됨'},
	'Keep the marker in the ring': {es: 'Mantén la marca en el anillo', pt: 'Mantenha a marca no anel', fr: 'Gardez la marque dans l’anneau', de: 'Die Marke im Ring halten', ru: 'Держите метку в кольце', zh: '让标记保持在圆环内', ja: '目印を環の中に保つ', ko: '표시를 고리 안에 유지하세요'},
	'Hold {k} to yield': {es: 'Mantén {k} para ceder', pt: 'Segure {k} para ceder', fr: 'Maintenez {k} pour céder', de: '{k} halten zum Aufgeben', ru: 'Удерживайте {k}, чтобы сдаться', zh: '按住 {k} 认输', ja: '{k} 長押しで降参', ko: '{k} 길게 눌러 항복'},
	'Too late to yield': {es: 'Demasiado tarde para ceder', pt: 'Tarde demais para ceder', fr: 'Trop tard pour céder', de: 'Zu spät zum Aufgeben', ru: 'Сдаваться поздно', zh: '认输太迟', ja: '降参には遅い', ko: '항복하기엔 늦음'},
	'Cruisebreaker': {es: 'Rompecrucero', pt: 'Quebra-cruzeiro', fr: 'Brise-croisière', de: 'Reiseflugbrecher', ru: 'Срыватель круиза', zh: '巡航阻断器', ja: 'クルーズブレイカー', ko: '순항 차단기'},
	'RANGE': {es: 'ALCANCE', pt: 'ALCANCE', fr: 'PORTÉE', de: 'REICHWEITE', ru: 'ДАЛЬНОСТЬ', zh: '距离', ja: '射程', ko: '거리'},
	'LINE': {es: 'LÍNEA', pt: 'LINHA', fr: 'LIGNE', de: 'SICHT', ru: 'ЛИНИЯ', zh: '视线', ja: '視線', ko: '시야'},
	'RATE': {es: 'RITMO', pt: 'RITMO', fr: 'ALLURE', de: 'TEMPO', ru: 'СКОРОСТЬ', zh: '速度', ja: '速度', ko: '속도'},
	'LOW PROFILE': {es: 'PERFIL BAJO', pt: 'PERFIL BAIXO', fr: 'PROFIL BAS', de: 'GERINGE SIGNATUR', ru: 'МАЛОЗАМЕТНОСТЬ', zh: '低可见', ja: '低視認', ko: '저피탐'},
	'Shown in the orrery': {es: 'Visible en el planetario', pt: 'Visível no planetário', fr: 'Visible dans le planétaire', de: 'Im Orrery zu sehen', ru: 'Показан в планетарии', zh: '已在星系仪中显示', ja: '太陽系儀に表示', ko: '태양계의에 표시됨'},
	'Low wake: {ship}': {es: 'Estela baja: {ship}', pt: 'Rastro baixo: {ship}', fr: 'Sillage bas : {ship}', de: 'Niedriges Kielwasser: {ship}', ru: 'Нижний след: {ship}', zh: '低尾迹：{ship}', ja: '低航跡：{ship}', ko: '낮은 항적: {ship}'},
	'Low wake': {es: 'Estela baja', pt: 'Rastro baixo', fr: 'Sillage bas', de: 'Niedriges Kielwasser', ru: 'Нижний след', zh: '低尾迹', ja: '低航跡', ko: '낮은 항적'},
	'Follow the low wake': {es: 'Seguir la estela baja', pt: 'Seguir o rastro baixo', fr: 'Suivre le sillage bas', de: 'Dem niedrigen Kielwasser folgen', ru: 'Идти по нижнему следу', zh: '跟随低尾迹', ja: '低航跡を追う', ko: '낮은 항적 따라가기'},
	'It left a low wake: {k} to follow it, for {t}': {es: 'Dejó una estela baja: {k} para seguirla, durante {t}', pt: 'Deixou um rastro baixo: {k} para segui-lo, por {t}', fr: 'Il a laissé un sillage bas : {k} pour le suivre, pendant {t}', de: 'Es hinterließ ein niedriges Kielwasser: {k} zum Folgen, noch {t}', ru: 'Остался нижний след: {k}, чтобы идти по нему, ещё {t}', zh: '它留下了低尾迹：按 {k} 跟随，持续 {t}', ja: '低航跡が残った：{k} で追跡、残り {t}', ko: '낮은 항적을 남겼습니다: {k} 키로 추적, {t} 동안'},
	'It fades in {t}': {es: 'Se desvanece en {t}', pt: 'Desaparece em {t}', fr: 'Il s’efface dans {t}', de: 'Verblasst in {t}', ru: 'Исчезнет через {t}', zh: '{t} 后消散', ja: '{t} で消える', ko: '{t} 후 사라짐'},
	'The low wake has faded': {es: 'La estela baja se ha desvanecido', pt: 'O rastro baixo desapareceu', fr: 'Le sillage bas s’est effacé', de: 'Das niedrige Kielwasser ist verblasst', ru: 'Нижний след исчез', zh: '低尾迹已消散', ja: '低航跡は消えた', ko: '낮은 항적이 사라졌습니다'},
	'Dropped out where {ship} did': {es: 'Has salido donde salió {ship}', pt: 'Você saiu onde {ship} saiu', fr: 'Sorti là où {ship} est sorti', de: 'Ausgetreten, wo {ship} austrat', ru: 'Выход там же, где вышел {ship}', zh: '已在 {ship} 脱离处脱离', ja: '{ship} が離脱した地点で離脱', ko: '{ship}이(가) 이탈한 곳에서 이탈함'},
	'No low wake to follow': {es: 'No hay estela baja que seguir', pt: 'Nenhum rastro baixo para seguir', fr: 'Aucun sillage bas à suivre', de: 'Kein niedriges Kielwasser zu verfolgen', ru: 'Нет нижнего следа', zh: '没有可跟随的低尾迹', ja: '追える低航跡がない', ko: '따라갈 낮은 항적이 없습니다'},
	'High wake: {ship}': {es: 'Estela alta: {ship}', pt: 'Rastro alto: {ship}', fr: 'Sillage haut : {ship}', de: 'Hohes Kielwasser: {ship}', ru: 'Верхний след: {ship}', zh: '高尾迹：{ship}', ja: '高航跡：{ship}', ko: '높은 항적: {ship}'},
	'High wake': {es: 'Estela alta', pt: 'Rastro alto', fr: 'Sillage haut', de: 'Hohes Kielwasser', ru: 'Верхний след', zh: '高尾迹', ja: '高航跡', ko: '높은 항적'},
	'Read the high wake': {es: 'Leer la estela alta', pt: 'Ler o rastro alto', fr: 'Lire le sillage haut', de: 'Hohes Kielwasser lesen', ru: 'Прочитать верхний след', zh: '读取高尾迹', ja: '高航跡を読む', ko: '높은 항적 읽기'},
	'High wake: bound for {system}': {es: 'Estela alta: con destino a {system}', pt: 'Rastro alto: rumo a {system}', fr: 'Sillage haut : en route vers {system}', de: 'Hohes Kielwasser: unterwegs nach {system}', ru: 'Верхний след: курс на {system}', zh: '高尾迹：前往 {system}', ja: '高航跡：行き先は {system}', ko: '높은 항적: {system} 행'},
	'Bound for {system}': {es: 'Con destino a {system}', pt: 'Rumo a {system}', fr: 'En route vers {system}', de: 'Unterwegs nach {system}', ru: 'Курс на {system}', zh: '前往 {system}', ja: '行き先は {system}', ko: '{system} 행'},
	'Shown in the galaxy map': {es: 'Visible en el mapa de la galaxia', pt: 'Visível no mapa da galáxia', fr: 'Visible sur la carte de la galaxie', de: 'In der Galaxiekarte zu sehen', ru: 'Показан на карте галактики', zh: '已在银河地图中显示', ja: '銀河地図に表示', ko: '은하 지도에 표시됨'},
	'It left a high wake: {k} to read it, for {t}': {es: 'Dejó una estela alta: {k} para leerla, durante {t}', pt: 'Deixou um rastro alto: {k} para lê-lo, por {t}', fr: 'Il a laissé un sillage haut : {k} pour le lire, pendant {t}', de: 'Es hinterließ ein hohes Kielwasser: {k} zum Lesen, noch {t}', ru: 'Остался верхний след: {k}, чтобы прочитать его, ещё {t}', zh: '它留下了高尾迹：按 {k} 读取，持续 {t}', ja: '高航跡が残った：{k} で読む、残り {t}', ko: '높은 항적을 남겼습니다: {k} 키로 읽기, {t} 동안'},
	'The high wake has faded': {es: 'La estela alta se ha desvanecido', pt: 'O rastro alto desapareceu', fr: 'Le sillage haut s’est effacé', de: 'Das hohe Kielwasser ist verblasst', ru: 'Верхний след исчез', zh: '高尾迹已消散', ja: '高航跡は消えた', ko: '높은 항적이 사라졌습니다'},
	'No high wake in reach': {es: 'No hay ninguna estela alta al alcance', pt: 'Nenhum rastro alto ao alcance', fr: 'Aucun sillage haut à portée', de: 'Kein hohes Kielwasser in Reichweite', ru: 'Нет верхнего следа в зоне досягаемости', zh: '范围内没有高尾迹', ja: '範囲内に高航跡がない', ko: '범위 안에 높은 항적이 없습니다'},
	'In your jump range: {k} jumps there': {es: 'En tu alcance de salto: {k} para saltar allí', pt: 'No seu alcance de salto: {k} para saltar até lá', fr: 'À portée de saut : {k} pour y sauter', de: 'In deiner Sprungreichweite: {k} springt dorthin', ru: 'В пределах прыжка: {k} — прыгнуть туда', zh: '在跃迁范围内：按 {k} 跃迁', ja: 'ジャンプ範囲内：{k} でジャンプ', ko: '도약 범위 안: {k} 키로 도약'},
	'Beyond one jump: {k} plots a route': {es: 'A más de un salto: {k} para trazar una ruta', pt: 'A mais de um salto: {k} para traçar uma rota', fr: 'À plus d’un saut : {k} pour tracer une route', de: 'Weiter als ein Sprung: {k} plant eine Route', ru: 'Дальше одного прыжка: {k} — проложить маршрут', zh: '超出一次跃迁：按 {k} 规划路线', ja: '一回のジャンプでは届かない：{k} で航路を設定', ko: '한 번의 도약으로는 닿지 않음: {k} 키로 항로 설정'},
	'Unidentified ship': {es: 'Nave sin identificar', pt: 'Nave não identificada', fr: 'Vaisseau non identifié', de: 'Unbekanntes Schiff', ru: 'Неопознанный корабль', zh: '未识别飞船', ja: '未確認船', ko: '미확인 함선'}};
if (typeof window != 'undefined' && root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);
const RiftCruisers = {LIGHT, lightCol, pulse, trail, SCAN, scanIn, WORDS, SIGHT, BREAK, CONTEST, ENDINGS, HAND, SKILL, CARRY, YIELD, HUNT, MIX, CRUISE, HUNTERS, ORDER, rank, number, massK, sightRatio, reachOf, sight, hidden, holds, breakRatio, lights, safety, contest, contestStep, sway, release, pilot, canYield, chase, slip, preys, count, roleOf, make, spawn, fly, step, begin, together, finish, WAKE, wake, wakeLeft, wakeFade, wakeOut, LEAVE, HIGH, inReach, trim, bound, turnTo, spin, angle, rng};
if (typeof module != 'undefined' && module.exports) module.exports = RiftCruisers; else root.RiftCruisers = RiftCruisers;
})(typeof window != 'undefined' ? window : this);
