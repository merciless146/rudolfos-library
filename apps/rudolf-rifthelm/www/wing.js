/* ===== Rifthelm: the co-op wing, its data (docs/plan-rifthelm-pilots.md P5b; 0.6.1) =====
   Up to four pilots in the host's galaxy, over net.js room() (the relay's protocol 2). The host's game is the world:
   its system, its day, its NPCs (their AI, their shots, who they hit). Each pilot flies their own ship on their own
   machine and sends its state; the host passes everyone's on.
   - What travels, 15 times a second:
     - the host's 'st' to the wing: its system and day, a centre (o: the host's ship, so coordinates stay small), every
       member's ship (seat, flight state, model, name, shields and hull, cloaked, docked), the NPCs near any member
       (their details when first sent, and every 3 s for whoever joined since), the shots in flight, and events;
     - a guest's 'in' to the host: the same of its own ship, its shots, and its hits on the host's NPCs (claims, the
       host's game applies them).
   - Hits: the host's game decides. An NPC's shot on a guest's ship is sent to that guest ('hit'), who takes it at
     their own difficulty's damage. A guest's shot on an NPC is a claim; the NPC destroyed by it is sent back ('kill')
     so the guest's game pays their pilot (bounties, reputation, missions). Wing members can't hurt each other.
   - Days: a guest's pilot lives on the host's day while in the wing. Joining moves their deadlines by the
     difference; leaving moves them back onto their own galaxy's day, plus the days lived in the wing.
   - Nothing of the host's galaxy is written to a guest's: a guest's game saves only the pilot.
   - (0.6.3) Missions the host shares: taken by each guest as their own copy, the work done kept in step (below).
   - (0.6.4/0.6.5) Roaming: away from the host, a guest's game keeps its system; with others of the wing there, the
     first to arrive keeps it for all of them, through the host (below).
   This file is plain data, the same in node (tests) and the page (play.js's wing* functions). GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const Ne = req('net.js', 'RiftNet'), Mf = req('manifest.js', 'RiftManifest');   /* (0.9.83: what a pilot tells the wing of their own ship) */
const WING = {rate: 15, near: 1.8e5, npcs: 20, shots: 20, full: 3, max: 7600, gone: 1.5, seats: 4};
const r2 = x => Math.round(x * 100) / 100;
const fin = x => typeof x == 'number' && isFinite(x);
const str = (x, n) => typeof x == 'string' && x.length <= n ? x : null;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]);
const vec3 = (v, m) => Array.isArray(v) && v.length == 3 && v.every(x => fin(x) && Math.abs(x) <= m);

/* ---------- members (the pilots of the wing) ---------- */
/* a member's own ship as it travels: seat, flight state (from the centre o), model, name, condition, cloak (0 none, 1
   raised and shown, 2 hidden), docked */
function packMember(seat, s, o, x) {
	const out = {id: seat, me: Ne.packShip(s, o), m: x.model, nm: x.name, c: Ne.packCond(x.cs), ck: x.cloak || 0, d: x.docked ? 1 : 0, pd: x.pad || null};   /* (pd, 0.6.2: [port, pad] held) */
	if (x.o && x.o != o) out.o = o;   /* (0.9.104) its own centre */
	if (x.about) out.ab = x.about;   /* (0.9.83) now and then: its bounties, cargo and passengers (manifest.js about), for the wing's target displays */
	return out;
}
function unpackMember(m, o) {
	if (!m || !Number.isInteger(m.id) || m.id < 0 || m.id >= WING.seats || !str(m.m, 40) || !Ne.condOk(m.c)) return null;
	const me = Ne.unpackShip(m.me, o); if (!me) return null;
	return {id: m.id, me, model: m.m, name: (str(m.nm, 40) || '').replace(/[<>]/g, '') || 'Wing pilot ' + (m.id + 1), cond: m.c, cloak: [0, 1, 2].includes(m.ck) ? m.ck : 0, docked: m.d === 1, pad: padOk(m.pd) ? m.pd : null, about: m.ab === undefined || !Mf ? undefined : Mf.aboutOk(m.ab)};   /* (about: undefined when not sent, null when not sound) */
}

/* (0.6.2) a pad held at a port of the system: [the port's id, the pad's number] */
const padOk = x => Array.isArray(x) && x.length == 2 && str(x[0], 60) && Number.isInteger(x[1]) && x[1] >= 1 && x[1] <= 64;
/* (0.6.2) the host's market records and colonies for its system, as they come: the records whole and sound, the
   colonies at that star only */
function marketsOk(mk, recordOk) { return !!mk && typeof mk == 'object' && !Array.isArray(mk) && Object.keys(mk).length <= 24 && Object.entries(mk).every(([k, e]) => k.length <= 80 && recordOk(e)) }
function coloniesOk(cl, star) { return Array.isArray(cl) && cl.length <= 8 && cl.every(c => c && typeof c == 'object' && str(c.id, 60) && c.star && c.star.id == star) }

/* ---------- the host's NPCs ---------- */
/* an NPC as it travels: always its flight state, condition and whether it's hostile to the wing; its details
   (ship, role, faction, name, wanted) when full */
function packNpc(n, o, full, hostile, on, main) {
	const x = {i: n.id, me: Ne.packShip(n.s, o), c: Ne.packCond(n.cs), h: hostile ? 1 : 0};
	if (main && main != o) x.at = o;   /* (0.9.104) its own centre */
	if (Number.isInteger(on) && on >= 0 && on < WING.seats) x.o = on;   /* (0.9.82) which of the wing it is after (its seat: 0 the host), for the target display's colours */
	if (full) {
		x.s = n.ship.id; x.r = n.role; x.f = n.faction; x.nm = n.name;
		if (n.wanted) x.wa = {code: n.wanted.code, amount: n.wanted.amount};
	}
	return x;
}
function unpackNpc(x, o) {
	if (!x || !str(x.i, 40) || !Ne.condOk(x.c)) return null;
	const me = Ne.unpackShip(x.me, o); if (!me) return null;
	const out = {id: x.i, me, cond: x.c, hostile: x.h === 1, on: Number.isInteger(x.o) && x.o >= 0 && x.o < WING.seats ? x.o : null};
	if (x.s !== undefined) {
		if (!str(x.s, 40) || !str(x.r, 20) || !(x.f == null || str(x.f, 40)) || !str(x.nm, 80)) return null;
		out.full = {ship: x.s, role: x.r, faction: x.f || null, name: x.nm.replace(/[<>]/g, ''), wanted: x.wa && str(x.wa.code, 8) && fin(x.wa.amount) && x.wa.amount >= 0 && x.wa.amount < 1e10 ? {code: x.wa.code, amount: x.wa.amount} : null};
	}
	return out;
}
/* (0.9.104) a ship or a shot far from the message's centre (the keeper's own ship: in cruise, or across the system from
   one of the wing) goes with a centre of its own, or the reach of one (net.js, 200 km) leaves it out: centre gives it,
   centreIn takes it (at: an NPC's, whose o is a seat) */
const centre = (p, o) => len(sub(p, o)) < WING.near * 0.9 ? o : p.map(v => Math.round(v));
const centreIn = (x, o) => x && vec3(x.at, 1e13) ? x.at : x && vec3(x.o, 1e13) ? x.o : o;
/* which NPCs go out: alive, within reach of a member (the host or a guest), nearest first, at most WING.npcs */
function nearNpcs(npcs, at) {
	const d = n => Math.min(...at.map(p => len(sub(n.s.p, p))));
	return npcs.filter(n => !n.cs.dead && !n.remote && !n.member && at.length && d(n) < WING.near).map(n => [d(n), n]).sort((a, b) => a[0] - b[0]).slice(0, WING.npcs).map(x => x[1]);
}

/* ---------- the host's fleet carrier (the carriers plan, Part 5, item 3; the owner, 2026-12-26: "Wing guests") ----------
   The host's own carrier (carriers.js) is part of the host's galaxy, so the wing sees it where it is: the host tells the wing of it
   ('fc') when a pilot joins and whenever it changes (bought, renamed, ordered to move, moved, sold): its name, the system and the
   body it is parked by, its colour, its orders, and the day the host's scene of that system is reckoned from (so its place by its
   world is the same in every game). A guest's game draws it there, asks its deck for a pad and docks as at its own; aboard when
   it jumps or moves, the guest is carried with it. Nothing of it is written to the guest's own galaxy.
   packCarrier(c, col, sd): c the host's record (P.carrier); unpackCarrier gives {name, star, at, world, col, sd, move} or null */
const NAME = /^[\p{L}\p{N} .'-]{2,24}$/u, starName = x => (str(x, 60) || '').replace(/[<>]/g, '');
/* (Part 5, item 3's rest; track C) `more`: {dock: the seats that may dock (the owner's permission list, worked out in the host's
   game: carriers.js mayDock), svc: the services a guest may use aboard (carriers.js guestServices), stores: its Fuel and Munitions
   are open to guests}. A host that tells none of it (an older game) is taken as before: the whole wing may dock, no services. */
const GSVC = ['refuel', 'repair', 'carto'], GASK = ['fuel', 'arm'], GWHY = ['nofit', 'closed', 'none', 'full', 'short', 'no'];
function packCarrier(c, col, sd, more) {
	if (!c || !c.at) return null;
	const x = {nm: c.name, s: c.at.star, at: c.at.p.slice(), w: c.at.world || null};
	if (more) { x.dk = (more.dock || []).filter(n => Number.isInteger(n) && n >= 1 && n < WING.seats); x.sv = GSVC.filter(k => (more.svc || []).includes(k)); x.st = more.stores ? 1 : 0 }
	if (Array.isArray(col)) x.col = col.slice(0, 3).map(r2); if (fin(sd)) x.sd = sd;
	if (c.move) x.mv = {s: c.move.star, at: c.move.p.slice(), nm: c.move.name, w: c.move.world || null, t: c.move.at, l: c.move.local ? 1 : 0}; if (c.move && c.move.cross) x.mv.c = 1;   /* (a crossing: carriers.js CROSS) */
	return x;
}
function unpackCarrier(x) {
	if (!x || typeof x != 'object' || typeof x.nm != 'string' || !NAME.test(x.nm) || !str(x.s, 60) || !vec3(x.at, 1e6) || !(x.w == null || str(x.w, 60))) return null;
	const out = {name: x.nm, star: x.s, at: x.at.slice(), world: x.w ? clean(x.w) : null, col: Array.isArray(x.col) && x.col.length == 3 && x.col.every(v => fin(v) && v >= 0 && v <= 1) ? x.col.slice() : null, sd: fin(x.sd) && x.sd >= 0 ? x.sd : null, move: null,
		dock: Array.isArray(x.dk) ? [...new Set(x.dk.filter(n => Number.isInteger(n) && n >= 1 && n < WING.seats))] : null, svc: Array.isArray(x.sv) ? GSVC.filter(k => x.sv.includes(k)) : [], stores: x.st === 1};
	const m = x.mv; if (m != null) { if (typeof m != 'object' || !str(m.s, 60) || !vec3(m.at, 1e6) || typeof m.nm != 'string' || m.nm.length > 60 || !(m.w == null || str(m.w, 60)) || !fin(m.t) || m.t < 0) return null;
		out.move = {star: m.s, at: m.at.slice(), name: starName(m.nm), world: m.w ? clean(m.w) : null, day: m.t, local: m.l === 1 && m.s == x.s, cross: m.c === 1 && m.s.startsWith('R:') != x.s.startsWith('R:')} }
	return out;
}
/* has it gone somewhere (another system, or another body of the same one)? a, b: unpackCarrier's */
/* may the pilot in this seat dock on it? fc: unpackCarrier's (dock null: a host that does not say, so the whole wing) */
const carrierLets = (fc, seat) => !!fc && (fc.dock == null || fc.dock.includes(seat));
/* a guest aboard asks the host's game for Fuel or Munitions from the hold ('fcq': q, n tonnes, i its number), and is answered
   ('fcr': ok, n tonnes given, w why not) */
const askOk = m => !!m && m.k == 'fcq' && GASK.includes(m.q) && fin(m.n) && m.n > 0 && m.n <= 5000 && Number.isInteger(m.i) && m.i >= 0 && m.i < 1e9;
const ansOk = m => !!m && m.k == 'fcr' && GASK.includes(m.q) && Number.isInteger(m.i) && (m.ok === 0 || m.ok === 1) && fin(m.n) && m.n >= 0 && m.n <= 5000 && (m.w == null || GWHY.includes(m.w));
const carrierMoved = (a, b) => !!a && !!b && (a.star != b.star || (a.world || null) != (b.world || null));

/* ---------- checks on what arrives ---------- */
/* a guest's hit claimed on an NPC: its id and the damage (as a shot of theirs could do) */
function claimOk(e) { return e && e.e == 'hitN' && str(e.i, 40) && fin(e.dmg) && e.dmg > 0 && e.dmg <= 5000 && str(e.kind, 20) }
/* the host's state: its star and day, the centre */
function stOk(m) { return m && m.k == 'st' && str(m.star, 60) && fin(m.day) && m.day >= 0 && vec3(m.o, 1e13) }
function inOk(m) { return m && m.k == 'in' && str(m.star, 60) && vec3(m.o, 1e13) && m.me }

/* ---------- days ---------- */
/* joining: the pilot onto the host's day (shift is save.js shiftDays, either way) */
function joinDays(P, homeDay, hostDay, shift) { shift(P, hostDay - homeDay); return {home: homeDay, joined: hostDay} }
/* leaving: back onto the pilot's own galaxy's day, plus the days lived in the wing */
function leaveDays(P, w, nowDay, shift) { const back = w.home + Math.max(0, nowDay - w.joined); shift(P, back - nowDay); return back }

/* ---------- (0.6.3) missions the host shares ----------
   The host's game is the world, so its missions are the ones whose ships and depots it brings (encounters.js cast). A
   mission the host shares goes to the wing; each guest may take it (a copy of their own, within their three, due when
   the host's is). The work done is the wing's: the host's game counts the kills (its NPCs, whoever destroys them); the
   rest (time in the system, a delivery, a survey) whoever does it, passed to the host and on to the wing. Each pilot is
   paid in their own game, by their own rules, when it's done; and fails it, late, as ever. */
const MTYPES = ['strike', 'blockade', 'defend', 'escort', 'recon', 'sabotage', 'supply', 'survey', 'ruin', 'delivery', 'groundsurvey', 'excavation', 'hunt', 'warship', 'samples', 'graveyard'];
const MSTR = ['issuer', 'against', 'war', 'system', 'systemName', 'planet', 'port', 'portName', 'world', 'good', 'site', 'by', 'hull', 'foe'];
const clean = t => t.replace(/[<>]/g, '');
/* a mission as it travels: what it is, and the work done on it */
function packMission(m) {
	const x = {id: m.id, kind: m.kind || null, type: m.type, star: {id: m.star.id, name: m.star.name, at: m.star.at}, text: m.text, reward: m.reward, currency: m.currency, due: m.due, accepted: m.accepted, p: progOf(m)};
	for (const k of MSTR) if (m[k] != null) x[k] = m[k];
	if (m.tons != null) x.tons = m.tons; if (m.n != null) x.n = m.n; if (m.effort != null) x.effort = m.effort; if (m.done) x.done = 1;
	return x;
}
function unpackMission(x) {
	if (!x || !str(x.id, 120) || !(x.kind == null || x.kind == 'explore' || x.kind == 'surface' || x.kind == 'waste') || !MTYPES.includes(x.type)) return null;
	if (!x.star || !str(x.star.id, 60) || !str(x.star.name, 80) || !vec3(x.star.at, 1e6) || !str(x.text, 200) || !str(x.currency, 8)) return null;
	if (!fin(x.reward) || x.reward < 0 || x.reward > 1e10 || !fin(x.due) || !(x.accepted == null || fin(x.accepted)) || !progOk(x.p)) return null;
	if (x.tons != null && !(Number.isInteger(x.tons) && x.tons > 0 && x.tons <= 1e4)) return null;
	if (x.n != null && !(Number.isInteger(x.n) && x.n > 0 && x.n <= 20)) return null;
	if (x.kind == 'waste' && x.n == null && x.type != 'samples') return null;
	if (x.effort != null && !(fin(x.effort) && x.effort >= 0 && x.effort <= 1e4)) return null;
	const m = {id: x.id, type: x.type, star: {id: x.star.id, name: clean(x.star.name), at: x.star.at.slice()}, text: clean(x.text), reward: Math.round(x.reward), currency: x.currency, due: x.due, accepted: x.accepted == null ? x.due : x.accepted, port: null};
	if (x.kind) m.kind = x.kind;
	for (const k of MSTR) { if (x[k] == null) continue; if (!str(x[k], 80)) return null; m[k] = clean(x[k]) }
	if (x.tons != null) m.tons = x.tons; if (x.n != null) m.n = x.n; if (x.effort != null) m.effort = x.effort;
	return {m, p: x.p, done: x.done === 1};
}
/* the work done: kills, seconds in the system, the depot, delivered, surveyed */
function progOf(m) { return {k: m.kills || 0, s: Math.floor(m.stay || 0), d: m.depot ? 1 : 0, v: m.delivered ? 1 : 0, u: m.surveyed ? 1 : 0} }
function progOk(p) { return !!p && Number.isInteger(p.k) && p.k >= 0 && p.k <= 99 && Number.isInteger(p.s) && p.s >= 0 && p.s <= 1e6 && [p.d, p.v, p.u].every(b => b === 0 || b === 1) }
/* work done elsewhere, into a mission (never undone; kills only as the host's game counted them). Returns whether it changed */
function mergeProg(m, p, kills) {
	let ch = false;
	if (kills && p.k > (m.kills || 0)) { m.kills = p.k; ch = true }
	if (p.s > Math.floor(m.stay || 0)) { m.stay = p.s; ch = true }
	if (p.d && !m.depot) { m.depot = true; ch = true }
	if (p.v && !m.delivered) { m.delivered = true; ch = true }
	if (p.u && !m.surveyed) { m.surveyed = true; ch = true }
	return ch;
}
/* (a guest) taking a shared mission: a copy of your own (one you hold already is linked again, as after leaving and
   coming back) */
function takeShared(P, u, max) {
	P.missions = P.missions || [];
	const had = P.missions.find(x => x.id == u.m.id && !x.done);
	if (had) { mergeProg(had, u.p, true); return {ok: true, mission: had, again: true} }
	if (u.done) return {ok: false, why: 'That mission is over.'};
	if (P.missions.filter(x => !x.done).length >= (max || 3)) return {ok: false, why: 'You can hold three missions at once.'};
	const m = Object.assign({}, u.m, {kills: 0, stay: 0, depot: false, done: false});
	mergeProg(m, u.p, true);
	P.missions.push(m);
	return {ok: true, mission: m};
}

/* ---------- (0.6.5) together away from the host ----------
   In a system the host isn't in, one of the wing there keeps it for all of them: the first to arrive (the lowest seat
   if two came at once). The host decides who (keepers, from each guest's system and since when) and says so every
   second (st's wh: [seat, system's name, system, keeps]). The keeper's game runs the system as the host's does its
   own, its state passed through the host ('fw' to the host; 'kst' to the others there), and the others' through the
   host to it ('kin'). */
function keepers(at, since, hostStar) {
	const out = new Map();
	for (const [seat, star] of at) {
		if (star == hostStar) continue;
		const k = out.get(star), t = since.get(seat) || 0;
		if (k == null || t < (since.get(k) || 0) || (t == (since.get(k) || 0) && seat < k)) out.set(star, seat);
	}
	return out;
}
/* where each is, as the host tells it: [seat, name, system, keeps] */
function whOk(x) { return Array.isArray(x) && Number.isInteger(x[0]) && x[0] >= 0 && x[0] < WING.seats && str(x[1], 80) && (x[2] == null || str(x[2], 60)) && (x[3] == null || x[3] === 0 || x[3] === 1) }
/* a keeper's state, passed on by the host */
function kstOk(m) { return m && m.k == 'kst' && str(m.star, 60) && vec3(m.o, 1e13) && Number.isInteger(m.kp) && m.kp >= 1 && m.kp < WING.seats }
/* what a keeper may send through the host to the others there */
function fwOk(m) { return m && m.k == 'fw' && (m.to == null || (Number.isInteger(m.to) && m.to >= 0 && m.to < WING.seats)) && m.m && ['st', 'hit', 'kill'].includes(m.m.k) }

/* a message the host sends: under the relay's size, by dropping shots, then NPCs, then their details */
/* (0.9.83) its size is counted in bytes, as the relay counts it (it closes a connection that sends more than 8192): a
   count of characters let through a message of long names in three-byte letters. What each pilot's ship carries (ab)
   goes first of all: it comes round again in a few seconds, and nothing depends on it. */
function fit(m) {
	const size = () => Ne.bytes(JSON.stringify(m));
	if (size() > WING.max && Array.isArray(m.ps) && m.ps.some(p => p && p.ab)) for (const p of m.ps) if (p) delete p.ab;
	while (size() > WING.max && m.sh && m.sh.length) m.sh.length = Math.floor(m.sh.length / 2);
	while (size() > WING.max && m.np && m.np.length) m.np.length = Math.floor(m.np.length * 0.7);
	return size() <= WING.max ? m : null;
}

/* the fights in a system as its keeper tells the wing of them, for their navigation lists: one of the war's, by its size, and an
   assault over a world: {size, sides (the two powers), c (its centre), n (how many ships of each side are left), more (others
   may come), world (an assault's)} */
const FIGHTS = ['encounter', 'skirmish', 'battle', 'assault'];
const packFight = q => [FIGHTS.indexOf(q.size), q.sides[0], q.sides[1], q.c.map(v => Math.round(v)), q.n ? q.n.map(v => Math.min(99, v)) : [0, 0], q.more ? 1 : 0, ...(q.world ? [q.world] : [])];
function unpackFight(x) {
	if (!Array.isArray(x) || !FIGHTS[x[0]] || !str(x[1], 40) || !str(x[2], 40) || !vec3(x[3], 1e13) || !Array.isArray(x[4]) || x[4].length != 2 || !x[4].every(v => Number.isInteger(v) && v >= 0 && v < 100) || (FIGHTS[x[0]] == 'assault') != (typeof x[6] == 'string' && x[6].length > 0 && x[6].length <= 60)) return null;
	return {size: FIGHTS[x[0]], sides: [x[1], x[2]], c: x[3].slice(), n: x[4].slice(), more: x[5] === 1, world: x[6] ? x[6].replace(/[<>]/g, '') : null};
}
const RiftWing = {GSVC, GASK, GWHY, carrierLets, askOk, ansOk, packCarrier, unpackCarrier, carrierMoved, packFight, unpackFight, WING, centre, centreIn, padOk, marketsOk, coloniesOk, packMember, unpackMember, packNpc, unpackNpc, nearNpcs, claimOk, stOk, inOk, joinDays, leaveDays, fit, MTYPES, packMission, unpackMission, progOf, progOk, mergeProg, takeShared, keepers, whOk, kstOk, fwOk};
if (isNode) module.exports = RiftWing; else root.RiftWing = RiftWing;
})(typeof window != 'undefined' ? window : globalThis);
