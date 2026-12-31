/* ===== Rifthelm: the helm (docs/plan-rifthelm-big-ships.md, Part 3) =====
   What flies a big ship (L, XL, Capital) from its orders. The owner, 2026-12-29: "L/XL ships will have flight mechanics &
   elements that are fundamentally different from those used for M, S, & XS ships ... a UI & experience similar to Eve-Online";
   and, asked how one is moved: clicking in space, orders on a target, and a speed bar.
   An order is one thing the helm goes on doing until it is done or another replaces it. Each step it turns the order into inputs
   for flight assist (flight.js), as the Autopilot Computer does (autopilot.js), so the ship moves with its own thrusters and turns
   as slowly as its hull says. No page here.
   - An order: {k, ...}:
       'way'      {dir}             fly this way: turn onto the direction and hold the speed bar's speed
       'approach' {dist}            fly to within dist (HELM.reach if none) of the target's hull and hold there
       'range'    {r}               keep at range: hold r from the target's hull, closing or backing off as it moves
       'orbit'    {r}               circle the target r from its hull at the speed bar's speed (or as fast as the turn allows)
       'align'    {dir}             turn onto the target (or dir) and hold the speed bar's speed: ready for cruise or a jump
       'stop'                       come to rest
       'follow'   {off}             keep station on the target: off (world, m) from it, flying as it flies
   - step(s, order, tgt, speed, base): s the ship (flight.js create, with s.radius), tgt {p, v, r (its radius), f (its nose, for
     'follow')} or null, speed the speed bar's (m/s), base the velocity that speed is against where there is no target (the port's
     or the world's the ship is at: flight assist's own frame; none: space itself). Gives {input (for flight.js step), off (rad the nose is from where it is
     wanted), range (m from where it is to be, where that means something), done (the order is carried out: it arrived, it
     stopped, it is aligned), held (it is where it is to be and staying)}.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const node = typeof require != 'undefined' && typeof window == 'undefined';
const Fl = node ? require('./flight.js') : root.RiftFlight, Ap = node ? require('./autopilot.js') : root.RiftAutopilot;
const HELM = {
	reach: 500,                          /* approach: how near the target's hull (m) */
	orbits: [1000, 2500, 5000, 10000],   /* the distances an orbit is offered at (m) */
	ranges: [1000, 2500, 5000, 10000, 20000],   /* and keeping at range */
	within: 0.1,                         /* "there": within this share of the distance asked (and never less than `near`) */
	near: 40,                            /* m */
	rest: 1.5,                           /* m/s: slower than this against the target is holding still */
	aligned: 0.035,                      /* rad: the nose is on it (2 degrees) */
	turning: 0.5,                        /* rad off the wanted heading past which the drive is eased (a hull turns before it pushes) */
	ease: 0.25,                          /* the share of the speed kept while turning that far off */
	brake: 0.45,                         /* the share of its braking thrust the helm counts on, coming up to a point */
	grip: 0.45,                          /* the share of its sideways thrust an orbit's turn may take */
	radial: 0.12};                       /* 1/s: an orbit's distance is corrected at this much of its error a second */
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.sqrt(dot(a, a)), norm = a => { const l = len(a) || 1; return mul(a, 1 / l) };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const Z = [0, 0, 0];

/* the speed to come up to a point dist away at, so as to be still against it there: what braking allows, and no more than cap */
function closing(s, dist, cap) { const a = Math.max(0.5, Math.min(s.spec.aRetro, s.spec.aRcs) * HELM.brake); return Math.min(cap, Math.sqrt(2 * a * Math.max(0, dist)), Math.max(0, dist) * 0.4 + 0.5) }
/* inputs that make the ship's velocity `want` (world, m/s) with its nose on `nose`: the drive along the nose, the thrusters for
   the rest; while the nose is far off, less is asked of the drive */
function fly(s, want, nose) {
	const A = Ap.attitude(s, nose), V = Ap.velocityInput(s, want, null), k = A.off > HELM.turning ? HELM.ease : 1;
	return {input: {pitch: A.pitch, yaw: A.yaw, roll: 0, throttle: V.throttle > 0 ? V.throttle * k : V.throttle, strafe: V.strafe}, off: A.off};
}
/* holding a distance D (between the middles) from a thing: the velocity wanted, and how far off it is */
function hold(s, tgt, D, speed) {
	const to = sub(tgt.p, s.p), d = len(to), u = d > 1e-6 ? mul(to, 1 / d) : Fl.forward(s), e = d - D, tv = tgt.v || Z;
	const v = e >= 0 ? closing(s, e, speed) : -closing(s, -e, Math.min(speed, s.spec.vmax * 0.35));
	return {want: add(tv, mul(u, v)), u, e, d, rel: len(sub(s.v, tv))};
}
const there = (e, D) => Math.abs(e) <= Math.max(HELM.near, D * HELM.within);

function step(s, order, tgt, speed, base) {
	const S = s.spec, o = order || {k: 'stop'}, V0 = base || Z; speed = clamp(speed == null ? S.vmax : speed, 0, S.vmax);
	const R = (tgt && tgt.r || 0) + (s.radius || 0);
	if (o.k == 'way') { const dir = norm(o.dir), F = fly(s, add(V0, mul(dir, speed)), dir); return {input: F.input, off: F.off, done: false, held: F.off < HELM.aligned && Math.abs(len(sub(s.v, V0)) - speed) < Math.max(2, speed * 0.1)} }
	if (o.k == 'align') { const dir = norm(o.dir || sub(tgt.p, s.p)), F = fly(s, add(V0, mul(dir, speed)), dir), on = F.off < HELM.aligned; return {input: F.input, off: F.off, done: on, held: on} }
	if (o.k == 'stop' || !tgt) { const V = Ap.velocityInput(s, V0, null), v = len(sub(s.v, V0)); return {input: {pitch: 0, yaw: 0, roll: 0, throttle: V.throttle, strafe: V.strafe}, off: 0, done: v < HELM.rest, held: v < HELM.rest} }
	if (o.k == 'approach' || o.k == 'range') {
		const D = (o.k == 'approach' ? (o.dist == null ? HELM.reach : o.dist) : o.r) + R, H = hold(s, tgt, D, speed), ok = there(H.e, D - R) && H.rel < HELM.rest;
		/* (the nose stays on the target: backing off is done on the retros, as a big ship would) */
		const F = fly(s, H.want, H.u); return {input: F.input, off: F.off, range: H.e, done: o.k == 'approach' && ok, held: ok};
	}
	if (o.k == 'orbit') {
		const D = o.r + R, to = sub(tgt.p, s.p), d = len(to) || 1, u = mul(to, 1 / d), tv = tgt.v || Z, e = d - D;
		/* the way round: kept on the order, taken from how the ship is already moving across the target (or its own right) */
		if (!o.n) { const rv = sub(s.v, tv), across = sub(rv, mul(u, dot(rv, u))); let n = cross(u, len(across) > 2 ? across : Fl.toWorld(s.q, [1, 0, 0])); if (len(n) < 1e-3) n = cross(u, Fl.toWorld(s.q, [0, 1, 0])); o.n = norm(n) }
		const tan = norm(cross(o.n, u)), vo = Math.min(speed, Math.sqrt(S.aRcs * HELM.grip * D));
		/* far out it is an approach to the circle; on it, round it; between, both */
		const k = clamp(1 - Math.abs(e) / Math.max(D, 1), 0, 1), vr = e >= 0 ? closing(s, e, speed) : -Math.min(-e * HELM.radial + 1, speed * 0.5);
		const want = add(tv, add(mul(tan, vo * k), mul(u, clamp(vr, -speed, speed) * (1 - k * 0.6)))), rel = sub(want, tv);
		const F = fly(s, want, len(rel) > 0.5 ? rel : tan); return {input: F.input, off: F.off, range: e, done: false, held: there(e, o.r)};
	}
	if (o.k == 'follow') {
		const at = {p: add(tgt.p, o.off || Z), v: tgt.v || Z}, H = hold(s, at, 0, S.vmax), near = H.d < Math.max(HELM.near, (s.radius || 0) * 0.5);
		/* near its place it flies as the leader flies: the leader's nose and speed; away from it, to the place */
		const nose = near ? (tgt.f || (len(at.v) > 1 ? norm(at.v) : Fl.forward(s))) : H.d > 1 ? norm(add(mul(H.u, 1), mul(norm(len(at.v) > 1 ? at.v : H.u), near ? 1 : 0))) : Fl.forward(s);
		const F = fly(s, H.want, nose); return {input: F.input, off: F.off, range: H.d, done: false, held: near && H.rel < HELM.rest * 2};
	}
	return step(s, {k: 'stop'}, null, speed, base);
}
/* how an order reads beside the speed bar: its words and what it is about (the page puts them in the pilot's language) */
function say(order, name, fmt) {
	const o = order || {}, d = v => fmt ? fmt(v) : Math.round(v) + ' m';
	return o.k == 'way' ? ['Flying on a heading'] : o.k == 'approach' ? ['Approaching', name] : o.k == 'range' ? ['Keeping at range', name, d(o.r)] : o.k == 'orbit' ? ['Orbiting', name, d(o.r)] : o.k == 'align' ? ['Aligning', name] : o.k == 'follow' ? ['Following', name] : ['Stopped'];
}
/* ---------- targets (Part 5) ----------
   A big ship locks several targets at once: LOCK.most by its size. A lock takes time: LOCK.base seconds for a ship its own
   length at LOCK.at metres, longer on a smaller or a more distant one (the square root of the lengths' ratio; the distance's
   share of LOCK.at, between a half and three), never under LOCK.least or over LOCK.longest. Past LOCK.reach it cannot be
   locked, and a lock is lost there. One of the locked is the active target: what the weapons fire at.
   L: {list: [{id, t0, dur, done}], active (an id or null)}. Nothing here knows what a target is: ids only. */
const LOCK = {most: {L: 4, XL: 6, Capital: 8}, base: 2, at: 5000, least: 1, longest: 15, reach: 30000};
const lockMost = hull => hull && LOCK.most[hull.size] || 0;
const lockTime = (own, theirs, dist) => clamp(LOCK.base * Math.sqrt(Math.max(1, own) / Math.max(1, theirs)) * clamp(dist / LOCK.at, 0.5, 3), LOCK.least, LOCK.longest);
const locks = () => ({list: [], active: null});
const lockOf = (L, id) => L.list.find(l => l.id === id) || null;
/* begins a lock. Gives 'locking', or why not: 'has' (it is locked or being locked), 'full', 'far' */
function lockAsk(L, id, t, most, dur, dist) {
	if (lockOf(L, id)) return 'has'; if (dist > LOCK.reach) return 'far'; if (L.list.length >= most) return 'full';
	L.list.push({id, t0: t, dur, done: false}); return 'locking';
}
function lockDrop(L, id) { const i = L.list.findIndex(l => l.id === id); if (i < 0) return false; L.list.splice(i, 1); if (L.active === id) { const d = L.list.find(l => l.done); L.active = d ? d.id : null } return true }
/* time passes: locks complete (the first to complete is the active one if there is none), and those whose target is gone or
   out of reach are lost. gone(id): it is no more; dist(id): how far it is. Gives [{id, what: 'locked' | 'lost'}] */
function lockStep(L, t, gone, dist) {
	const out = [];
	for (const l of L.list.slice()) {
		if (gone(l.id) || dist(l.id) > LOCK.reach) { lockDrop(L, l.id); out.push({id: l.id, what: 'lost'}); continue }
		if (!l.done && t - l.t0 >= l.dur) { l.done = true; if (L.active == null) L.active = l.id; out.push({id: l.id, what: 'locked'}) }
	}
	if (L.active != null && !lockOf(L, L.active)) L.active = null;
	return out;
}
/* the next locked target after the active one (round and round); makes it active */
function lockNext(L) { const d = L.list.filter(l => l.done); if (!d.length) return null; const i = d.findIndex(l => l.id === L.active); L.active = d[(i + 1) % d.length].id; return L.active }
function lockActive(L, id) { const l = lockOf(L, id); if (!l || !l.done) return false; L.active = id; return true }
/* how far a lock has come, 0 to 1 */
const lockShare = (l, t) => l.done ? 1 : clamp((t - l.t0) / Math.max(0.01, l.dur), 0, 1);

/* ---------- slots (Part 5) ----------
   Weapons of a kind are one group; groups and what else can be used sit in numbered slots, 1 to 0. guns: [{kind}], kinds: what
   each kind is ({name, homing}: combat.js WEAPONS), o: {missiles, flares, analysis (the mode), scan (a scanner is fitted)}.
   A slot: {id, kind ('guns', 'missile', 'flare', 'scan', 'pulse'), name, n (how many guns, or how many are left), held (it
   stays on once turned on: a weapon group) or not (it is used once each press), safe (it cannot be used in this mode)}.
   In Combat mode: every weapon group but the mining lasers, then missiles, then flares. In Analysis mode: the mining lasers,
   then the scans; the other weapons are there and safe. */
function slots(guns, kinds, o) {
	o = o || {}; const by = new Map(), out = [];
	for (const g of guns || []) { const K = kinds[g.kind]; if (!K || K.homing) continue; by.set(g.kind, (by.get(g.kind) || 0) + 1) }
	const group = (kind, n) => ({id: 'g:' + kind, kind: 'guns', gun: kind, name: kinds[kind].name, n, held: true, safe: (kind == 'mining') != !!o.analysis});
	if (o.analysis) { for (const [k, n] of by) if (k == 'mining') out.push(group(k, n)); if (o.scan) { out.push({id: 'scan', kind: 'scan', name: 'Scan', n: 0, held: false, safe: false}); out.push({id: 'pulse', kind: 'pulse', name: 'Pulse scan', n: 0, held: false, safe: false}) } for (const [k, n] of by) if (k != 'mining') out.push(group(k, n)) }
	else { for (const [k, n] of by) if (k != 'mining') out.push(group(k, n)); if (o.missiles > 0) out.push({id: 'missile', kind: 'missile', name: 'Missiles', n: o.missiles, held: false, safe: false}); if (o.flares > 0) out.push({id: 'flare', kind: 'flare', name: 'Flares', n: o.flares, held: false, safe: false}); for (const [k, n] of by) if (k == 'mining') out.push(group(k, n)) }
	/* (the Orbital Strike Suite: one slot; its number is how many strikes are asked for) */
	if (o.strike != null) { const d = {id: 'strike', kind: 'strike', name: 'Strike', n: o.strike, held: false, safe: false}; if (out.length >= 10) out[8] = d; else out.push(d) }
	/* (collector drones: one slot that sends them out and calls them in; its number is how many are aboard) */
	if (o.drones) { const d = {id: 'drones', kind: 'drones', name: 'Drones', n: o.drones.aboard, held: false, safe: false, on: !!o.drones.on}; if (out.length >= 10) out[9] = d; else out.push(d) }
	return out.slice(0, 10);
}
/* which hulls the helm flies: L, XL and Capital (ships.js SIZES) */
const BIG = ['L', 'XL', 'Capital'];
const flies = hull => !!hull && BIG.includes(hull.size);

const RiftHelm = {HELM, BIG, flies, step, closing, say, LOCK, lockMost, lockTime, locks, lockOf, lockAsk, lockDrop, lockStep, lockNext, lockActive, lockShare, slots};
if (typeof module != 'undefined' && module.exports) module.exports = RiftHelm; else root.RiftHelm = RiftHelm;
})(typeof window != 'undefined' ? window : this);
