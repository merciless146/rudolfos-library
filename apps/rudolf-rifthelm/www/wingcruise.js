/* ===== Rifthelm: cruise between a wing's pilots, its data (docs/plan-rifthelm-cruise.md, Part 7; 0.9.104) =====
   A wing (wing.js) shares one game's system: its keeper's (the host's, or away from the host the first guest there).
   This file is what travels about cruise, its checks, and the rules that need every pilot's place:
   - a pilot's own message ('in') says which space they are in (sp: 1 cruise, 2 the tunnel of a jump; left out in normal
     space) and, in cruise, their speed (cz). A speed never goes in with the ship's own state: nothing in normal space
     goes that fast, and net.js refuses it;
   - the keeper's state ('st') carries, every third time, cr: {s: the ships in cruise (the wing's pilots and the
     computer's), d: those of the computer's that dropped out in the last two seconds, and where, h: the high wakes
     standing}. No message of its own: the relay counts them (90 a second), and a host passing on for three guests in
     another system is near that already;
   - each pilot's own game works out what they see of it (cruisers.js sight), so sight need not go both ways, and makes
     their own low wakes, for the ship they had targeted;
   - a pilot's jump leaves a high wake for the wing's pilots left in that system: the host knows where each is, so the host
     decides it (moved): none when no pilot is left there (the owner: "unless the player leaving the system results in
     zero player pilots being present"). The place is the one the host had from them, never one they claim with it;
   - a guest who comes to the low wake of one of the computer's ships asks for it (wk: the ship's id). The keeper puts
     it there if it did drop there in the last two minutes and the guest is there too (askOk).
   Plain data, the same in node (tests) and the page (play.js's far* and wing* functions). GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const Kz = req('cruisers.js', 'RiftCruisers'), Ne = req('net.js', 'RiftNet'), Fl = req('flight.js', 'RiftFlight');
/* every: one state in this many carries cr; full (s): details and wakes again, for whoever joined since; tell (s): a drop
   is told this long; ships, drops, wakes: at most, in one message; land (m): how near a drop its ship is put there;
   apart (s): between two high wakes of one pilot; days: a scene's day this far from your own is not believed */
const LIM = {every: 3, full: 3, tell: 2, ships: 14, drops: 12, wakes: 12, land: 25000, apart: 5, days: 400, seats: 4, far: 1e13, stale: 1};
const fin = x => typeof x == 'number' && isFinite(x);
const str = (x, n) => typeof x == 'string' && x.length > 0 && x.length <= n;
const vec3 = (v, m) => Array.isArray(v) && v.length == 3 && v.every(x => fin(x) && Math.abs(x) <= m);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len = a => Math.hypot(a[0], a[1], a[2]);
const dirOk = f => vec3(f, 1.01) && len(f) > 0.5, unit = f => mul(f, 1 / len(f));
const r0 = v => v.map(x => Math.round(x)), r5 = v => v.map(x => Math.round(x * 1e5) / 1e5);
const clean = t => t.replace(/[<>]/g, '');
const seatOk = x => Number.isInteger(x) && x >= 0 && x < LIM.seats;

/* ---------- a pilot's own space ---------- */
const NORMAL = 0, CRUISE = 1, TUNNEL = 2;
const spaceOf = m => m && (m.sp === CRUISE || m.sp === TUNNEL) ? m.sp : NORMAL;
/* where a pilot in cruise is, from their message: me, its ship state already checked (net.js unpackShip). Or null */
function cruiseIn(m, me) {
	if (spaceOf(m) != CRUISE || !me || !fin(m.cz) || m.cz < 0 || m.cz > Kz.CRUISE.cap * 1.001) return null;
	return {p: me.p.slice(), f: Fl.forward(me), v: m.cz};
}

/* ---------- the ships in cruise ---------- */
/* x: {id, p, f, v}, and a pilot's {seat, model, name, cond, cloak} or, in full, one of the computer's {ship, role,
   faction, name, wanted} */
function packShip(x) {
	const o = {i: x.id, p: r0(x.p), f: r5(x.f), v: Math.round(x.v)};
	if (x.seat != null) { o.w = x.seat; o.m = x.model; o.nm = x.name; o.c = Ne.packCond(x.cond); if (x.cloak) o.ck = x.cloak }
	else if (x.full) { o.s = x.full.ship; o.r = x.full.role; o.fa = x.full.faction; o.nm = x.full.name; if (x.full.wanted) o.wa = {code: x.full.wanted.code, amount: x.full.wanted.amount} }
	return o;
}
function unpackShip(o) {
	if (!o || !str(o.i, 40) || !vec3(o.p, LIM.far) || !dirOk(o.f) || !fin(o.v) || o.v < 0 || o.v > Kz.CRUISE.cap * 1.001) return null;
	const x = {id: o.i, p: o.p.slice(), f: unit(o.f), v: o.v};
	if (o.w !== undefined) {
		if (!seatOk(o.w) || o.i != 'w' + o.w || !str(o.m, 40) || !Ne.condOk(o.c)) return null;
		x.seat = o.w; x.model = o.m; x.name = str(o.nm, 40) && clean(o.nm) || 'Wing pilot ' + (o.w + 1); x.cond = o.c; x.cloak = [0, 1, 2].includes(o.ck) ? o.ck : 0;
	} else if (/^w\d$/.test(o.i)) return null;   /* (a pilot's name is a pilot's only) */
	else if (o.s !== undefined) {
		if (!str(o.s, 40) || !str(o.r, 20) || !(o.fa == null || str(o.fa, 40)) || !str(o.nm, 80)) return null;
		x.full = {ship: o.s, role: o.r, faction: o.fa || null, name: clean(o.nm), wanted: o.wa && str(o.wa.code, 8) && fin(o.wa.amount) && o.wa.amount >= 0 && o.wa.amount < 1e10 ? {code: o.wa.code, amount: o.wa.amount} : null};
	}
	return x;
}
/* one of them here, between two messages: c {p, f, v, g}; on along its course, and eased to where the last message has it
   by now. Off by more than two seconds of flight, it is put there */
function farSet(c, x, now) { const first = !c.g; c.g = {p: x.p, f: x.f, v: x.v, at: now}; if (first) { c.p = x.p.slice(); c.f = x.f.slice(); c.v = x.v } return c }
function farStep(c, dt, now) {
	if (!c.g) return c;
	const age = Math.min(LIM.stale, Math.max(0, now - c.g.at)), want = add(c.g.p, mul(c.g.f, c.g.v * age)), k = Math.min(1, 5 * dt);
	c.v += (c.g.v - c.v) * k; const f = add(c.f, mul(sub(c.g.f, c.f), k)); c.f = len(f) > 0.1 ? unit(f) : c.g.f.slice();
	c.p = add(c.p, mul(c.f, c.v * dt));
	const err = sub(want, c.p); if (len(err) > 2 * Math.max(Kz.CRUISE.min, c.g.v)) { c.p = want; c.f = c.g.f.slice(); c.v = c.g.v } else c.p = add(c.p, mul(err, k));
	return c;
}

/* ---------- drops, and the asking for one ---------- */
const packDrop = L => ({i: L.id, p: r0(L.p)});
const dropOk = d => !!d && str(d.i, 40) && vec3(d.p, LIM.far);
/* left: the computer's ships that dropped out here, kept two minutes: [{id, p, t}]. ask: the id a guest gives, who is at p */
function askOk(left, ask, p, now) { return str(ask, 40) && left.find(L => L.id == ask && now - L.t < Kz.WAKE.life && len(sub(p, L.p)) < LIM.land) || null }

/* ---------- high wakes ---------- */
/* w: {wid, ship: the id of the one that jumped, p, f, role, left (s), star: {id, at, name}} */
const packWake = w => ({i: w.wid, n: w.ship, p: r0(w.p), f: r5(w.f), r: w.role || null, l: Math.round(w.left), to: [w.star.id, w.star.at, w.star.name]});
function unpackWake(o) {
	if (!o || !str(o.i, 60) || !str(o.n, 40) || !vec3(o.p, LIM.far) || !dirOk(o.f) || !(o.r == null || str(o.r, 20)) || !fin(o.l) || o.l <= 0) return null;
	if (!Array.isArray(o.to) || !str(o.to[0], 60) || !vec3(o.to[1], 1e6) || !str(o.to[2], 80)) return null;
	return {wid: o.i, ship: o.n, p: o.p.slice(), f: unit(o.f), role: o.r || null, left: Math.min(Kz.WAKE.life, o.l), star: {id: o.to[0], at: o.to[1].slice(), name: clean(o.to[2])}};
}
/* (the host) where each pilot is: spots, seat -> {star, p, f, ...}. One is told of now: if that is another system than
   before, who is left in the one they went from (their seats) and where they were last there; else null */
function moved(spots, seat, x) {
	const was = spots.get(seat); spots.set(seat, x);
	if (!was || was.star == x.star) return null;
	return {star: was.star, p: was.p, f: was.f, left: [...spots].filter(([k, v]) => k != seat && v.star == was.star).map(([k]) => k)};
}
/* the wake of a pilot who went as mv says, by a jump, to star {id, at, name}; null when no pilot is left to see it, or this
   one left another a moment ago. last: seat -> when */
const mayHop = (seat, mv, last, now) => !!mv && mv.left.length > 0 && now - (last.has(seat) ? last.get(seat) : -99) >= LIM.apart;   /* (asked first: finding the star is work, and a guest could ask for it at every message) */
function pilotWake(seat, mv, star, last, now) {
	if (!star || !mayHop(seat, mv, last, now)) return null;
	last.set(seat, now); return {wid: 'w' + seat + ':' + Math.round(now * 10), ship: 'w' + seat, p: mv.p, f: mv.f, role: 'wing', left: Kz.WAKE.life, star};
}
/* the star a message says a jump went to: its id and where it is, for the galaxy to find it by */
const starIn = m => m && str(m.star, 60) && vec3(m.sa, 1e6) ? {id: m.star, at: m.sa} : null;

/* ---------- all of it ---------- */
/* what the keeper's state carries. o: {ships, drops, wakes} as above */
const pack = o => ({s: o.ships.slice(0, LIM.ships).map(packShip), d: o.drops.slice(-LIM.drops).map(packDrop), h: o.wakes.slice(-LIM.wakes).map(packWake)});
/* and what is taken of it: whatever is not sound left out */
function unpack(cr) {
	const A = (x, n) => Array.isArray(x) ? x.slice(0, n) : []; if (!cr || typeof cr != 'object') return null;
	return {ships: A(cr.s, LIM.ships).map(unpackShip).filter(Boolean), drops: A(cr.d, LIM.drops).filter(dropOk).map(d => ({id: d.i, p: d.p.slice()})), wakes: A(cr.h, LIM.wakes).map(unpackWake).filter(Boolean)};
}
/* the day a system's worlds stand at: whoever comes to one where another of the wing is takes theirs, or the same port would
   be in two places. Believed within reason of your own */
const dayOk = (sd, day) => fin(sd) && sd >= 0 && Math.abs(sd - day) <= LIM.days;

const WORDS = {
	'{ship} went into cruise': {es: '{ship} ha entrado en crucero', pt: '{ship} entrou em cruzeiro', fr: '{ship} est passé en croisière', de: '{ship} ist in den Reiseflug gegangen', ru: '{ship} вошёл в круиз', zh: '{ship} 进入巡航', ja: '{ship} が巡航に入った', ko: '{ship}이(가) 순항에 들어감'},
	'{ship} dropped out of cruise': {es: '{ship} ha salido del crucero', pt: '{ship} saiu do cruzeiro', fr: '{ship} est sorti de croisière', de: '{ship} hat den Reiseflug verlassen', ru: '{ship} вышел из круиза', zh: '{ship} 脱离巡航', ja: '{ship} が巡航から離脱した', ko: '{ship}이(가) 순항에서 이탈함'},
	'{ship} jumped out to hyperspace': {es: '{ship} ha saltado al hiperespacio', pt: '{ship} saltou para o hiperespaço', fr: '{ship} a sauté dans l’hyperespace', de: '{ship} ist in den Hyperraum gesprungen', ru: '{ship} ушёл в гиперпространство', zh: '{ship} 跃入超空间', ja: '{ship} がハイパースペースへジャンプした', ko: '{ship}이(가) 초공간으로 도약함'},
	'A cruisebreaker cannot hold this ship in a wing yet': {es: 'En un ala, un rompecrucero aún no puede retener esta nave', pt: 'Em uma ala, um quebra-cruzeiro ainda não pode prender esta nave', fr: 'En escadrille, un brise-croisière ne peut pas encore retenir ce vaisseau', de: 'In einer Staffel kann ein Reiseflugbrecher dieses Schiff noch nicht halten', ru: 'В звене срыватель круиза пока не может удержать этот корабль', zh: '在编队中，巡航阻断器尚不能锁住这艘飞船', ja: '編隊では、クルーズブレイカーはまだこの船を捕捉できない', ko: '편대에서는 아직 순항 차단기로 이 함선을 붙잡을 수 없습니다'}};
if (!isNode && root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);
const RiftWingCruise = {LIM, WORDS, NORMAL, CRUISE, TUNNEL, spaceOf, cruiseIn, packShip, unpackShip, farSet, farStep, packDrop, dropOk, askOk, packWake, unpackWake, moved, mayHop, pilotWake, starIn, pack, unpack, dayOk};
if (isNode) module.exports = RiftWingCruise; else root.RiftWingCruise = RiftWingCruise;
})(typeof window != 'undefined' ? window : globalThis);
