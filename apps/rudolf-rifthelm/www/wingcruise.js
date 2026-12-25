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
     it there if it did drop there in the last two minutes and the guest is there too (askOk);
   - (0.9.118) the cruisebreaker across the wing. The keeper's game decides: a guest asks it to start (cb, askIn; mayHold),
     each pilot's own nose goes to it (cs, steerIn), it runs the contest (cruisers.js) and tells all of the wing in the
     system how it stands and how it ends (st's ct). Each pilot's own game flies its copy of the contest, eased to the
     keeper's (follow), and drops their ship itself when it is told the end. Between two pilots, each one's own game
     will have no part in one while its own breaker safety is on, whatever it is told (mine).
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

/* ---------- (0.9.118) the breaker safety, and the contest ---------- */
/* ask (s): a guest's asking lasts this long; tell (s): an ending is told this long; lost (s): a contest not heard of this long
   is over; most: contests in one message; range, speed, nose: how much more than the rule allows the keeper lets pass, for
   what a ship has moved while the message came; turn: a nose is believed to turn this many times what its hull can */
const BRK = {ask: 1.5, tell: 2, lost: 2, most: 4, range: 1.15, speed: 1.06, nose: 6, turn: 1.25, ease: 20};
const GRADES = ['C', 'B', 'A'], HOWS = ['escape', 'forced', 'yield', 'gone'], RAD = Math.PI / 180;
/* a pilot's safety, as their message has it: on unless it says it is off */
const offIn = m => !!m && m.so === 1;
/* a guest asks to start: {n (their count of askings), on (the ship's id), breaker} */
const packAsk = a => ({n: a.n, on: a.on, b: [a.breaker.size, a.breaker.grade]});
function askIn(x) {
	if (!x || !Number.isInteger(x.n) || x.n < 1 || x.n > 1e6 || !str(x.on, 40) || !Array.isArray(x.b) || ![1, 2, 3].includes(x.b[0]) || !GRADES.includes(x.b[1])) return null;
	return {n: x.n, on: x.on, breaker: {size: x.b[0], grade: x.b[1]}};
}
/* (the keeper) may it start? att, def: the two as cruisers.js has them (att with the breaker asked with). o: {pilots (both are),
   offA, offD (is each one's safety off), slots (the attacker's hull's internal slots), rest (s its module still rests)}. Null when it may, else why not */
function mayHold(att, def, world, o) {
	if (!att || !def || att == def) return 'none';
	if (o.pilots) { const s = Kz.safety(!o.offA, !o.offD); if (s) return s }
	if (!(o.slots || []).some(z => z >= att.breaker.size)) return 'fit';
	if (att.X || def.X || def.gone) return 'busy';
	if (o.rest > 0) return 'rest';
	const L = Kz.lights(att, def, world), d = sub(def.p, att.p), l = len(d);
	if (!L.size) return 'size'; if (!L.los) return 'line';
	if (L.secs > Kz.BREAK.range[att.breaker.grade] * BRK.range) return 'range';
	if (L.share > L.ratio * BRK.speed) return 'speed';
	return l > 1 && Kz.angle(att.f, mul(d, 1 / l)) > (Kz.BREAK.cone + BRK.nose) * RAD ? 'nose' : null;
}
/* a pilot's part in it: x: the contest; f: their nose; y: giving in; l: letting go */
const packSteer = s => Object.assign({x: s.id, f: r5(s.f)}, s.yields ? {y: 1} : {}, s.lets ? {l: 1} : {});
const steerIn = x => x && str(x.x, 20) && dirOk(x.f) ? {id: x.x, f: unit(x.f), yields: x.y === 1, lets: x.l === 1} : null;
/* how fast a hull's nose may go round in cruise (rad/s; rates: its pitch, yaw and roll, as flight.js has them; cruise turns at half of them) */
const turnOf = rates => rates ? Math.hypot(rates[0] || 0, rates[1] || 0) / 2 * BRK.turn : 0.5;
/* a nose f on to where it was last said to point, no faster than its hull goes round */
function steerTo(f, aim, turn, dt) { const a = Kz.angle(f, aim); return a < 1e-6 ? f : Kz.turnTo(f, aim, Math.min(turn * dt, a * Math.min(1, BRK.ease * dt))) }
/* a contest as it travels. id: names a ship of it ('w2', or the computer's own) */
function packContest(X, id) {
	return {x: X.id, a: id(X.att), d: id(X.def), m: Math.round(X.m * 1e4) / 1e4, t: Math.round(X.t * 100) / 100, b: r5(X.b), g: Math.round(X.d0), v: Math.round(X.def.v), p: r0(X.def.p), fa: r5(X.att.f), fd: r5(X.def.f)};
}
/* and its end: how; s: seconds the thrown are without control; pa, pd: where each comes out */
function packEnd(X, id, how, D, secs) {
	const at = side => { const k = D && D.ships.find(q => q.side == side); return k ? r0(k.p) : undefined };
	return Object.assign(packContest(X, id), {o: how, s: secs, pa: at('att'), pd: at('def')});
}
function unpackContest(o) {
	if (!o || !str(o.x, 20) || !str(o.a, 40) || !str(o.d, 40) || o.a == o.d || !fin(o.m) || Math.abs(o.m) > 1 || !fin(o.t) || o.t < 0 || o.t > Kz.CONTEST.most + 1) return null;
	if (!dirOk(o.b) || !dirOk(o.fa) || !dirOk(o.fd) || !fin(o.g) || o.g < 0 || o.g > LIM.far || !fin(o.v) || o.v < 0 || o.v > Kz.CRUISE.cap * 1.001 || !vec3(o.p, LIM.far)) return null;
	const u = {id: o.x, att: o.a, def: o.d, m: o.m, t: o.t, b: unit(o.b), d0: o.g, v: o.v, p: o.p.slice(), fa: unit(o.fa), fd: unit(o.fd), how: null};
	if (o.o !== undefined) {
		const E = Kz.ENDINGS[o.o]; if (!HOWS.includes(o.o)) return null; u.how = o.o; if (o.o == 'gone') return u;
		const T = Object.values(Kz.CONTEST.thrown); if (!vec3(o.pa, LIM.far) || E.def && !vec3(o.pd, LIM.far)) return null;
		u.secs = Math.max(Math.min(...T), Math.min(Math.max(...T), fin(o.s) ? o.s : 0)); u.pa = o.pa.slice(); u.pd = E.def ? o.pd.slice() : null;
	}
	return u;
}
/* (a guest) may a contest you are told of begin for you? me: your id; ask: the one you asked for, or null; off: is your safety
   off. 'att' or 'def', your part; null when it is not yours, or you did not ask for it, or your safety is on */
function mine(u, me, ask, off) {
	const mate = id => /^w\d$/.test(id);
	if (u.att == me) return ask && ask.on == u.def && !(mate(u.def) && !off) ? 'att' : null;
	return u.def == me && mate(u.att) && off ? 'def' : null;   /* (the computer's hunters go for the one whose game keeps the system) */
}
/* (a guest) your copy X of it, eased to how the keeper had it, age seconds ago */
function follow(X, u, age, dt) {
	const a = Math.min(0.5, Math.max(0, age)), k = Math.min(1, 6 * dt), held = Kz.angle(u.fa, u.b) / RAD <= Kz.CONTEST.cone;
	X.m += (Math.max(-1, Math.min(1, u.m + (held ? X.k : -1) * a / Kz.CONTEST.win)) - X.m) * k; X.t = u.t + a; X.v = u.v;
	X.b = unit(add(X.b, mul(sub(u.b, X.b), k))); X.d0 += (u.d0 - X.d0) * k;
	const want = add(u.p, mul(u.fd, u.v * a)), err = sub(want, X.def.p); X.def.p = len(err) > 2 * Math.max(Kz.CRUISE.min, u.v) ? want : add(X.def.p, mul(err, k)); X.att.p = sub(X.def.p, mul(X.b, X.d0));
}
/* (a guest) where you come out: where the keeper says, if that is no further from where you are than the contest could put you; else where you are */
const placeIn = (p, at, u) => p && len(sub(p, at)) <= u.d0 + 4 * u.v + 1e6 ? p.slice() : at.slice();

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
	'Breaker safety': {es: 'Seguro del rompecrucero', pt: 'Trava do quebra-cruzeiro', fr: 'Sécurité du brise-croisière', de: 'Brechersicherung', ru: 'Предохранитель срывателя', zh: '阻断器保险', ja: 'ブレイカー安全装置', ko: '차단기 안전장치'},
	'Safety on': {es: 'Seguro puesto', pt: 'Trava ativada', fr: 'Sécurité activée', de: 'Sicherung ein', ru: 'Предохранитель включён', zh: '保险已开启', ja: '安全装置オン', ko: '안전장치 켜짐'},
	'Their safety is on': {es: 'Su seguro está puesto', pt: 'A trava dele está ativada', fr: 'Sa sécurité est activée', de: 'Deren Sicherung ist ein', ru: 'Его предохранитель включён', zh: '对方的保险已开启', ja: '相手の安全装置がオン', ko: '상대의 안전장치가 켜져 있음'},
	'breaker safety off': {es: 'seguro del rompecrucero quitado', pt: 'trava do quebra-cruzeiro desativada', fr: 'sécurité du brise-croisière désactivée', de: 'Brechersicherung aus', ru: 'предохранитель срывателя выключен', zh: '阻断器保险已关闭', ja: 'ブレイカー安全装置オフ', ko: '차단기 안전장치 꺼짐'},
	'breaker safety on': {es: 'seguro del rompecrucero puesto', pt: 'trava do quebra-cruzeiro ativada', fr: 'sécurité du brise-croisière activée', de: 'Brechersicherung ein', ru: 'предохранитель срывателя включён', zh: '阻断器保险已开启', ja: 'ブレイカー安全装置オン', ko: '차단기 안전장치 켜짐'},
	'Breaker safety on: no cruisebreaker between you and your wing': {es: 'Seguro puesto: ningún rompecrucero entre tú y tu ala', pt: 'Trava ativada: nenhum quebra-cruzeiro entre você e sua ala', fr: 'Sécurité activée : aucun brise-croisière entre vous et votre escadrille', de: 'Brechersicherung ein: kein Reiseflugbrecher zwischen dir und deiner Staffel', ru: 'Предохранитель включён: срыватель круиза между вами и звеном не действует', zh: '保险已开启：你与编队之间不能使用巡航阻断器', ja: '安全装置オン：あなたと編隊の間でクルーズブレイカーは使えない', ko: '안전장치 켜짐: 당신과 편대 사이에는 순항 차단기를 쓸 수 없습니다'},
	'Breaker safety off: a wing mate with theirs off may pull you out of cruise, and you them': {es: 'Seguro quitado: un compañero que también lo tenga quitado puede sacarte del crucero, y tú a él', pt: 'Trava desativada: um colega da ala com a dele também desativada pode tirar você do cruzeiro, e você a ele', fr: 'Sécurité désactivée : un ailier dont la sienne l’est aussi peut vous sortir de croisière, et vous de même', de: 'Brechersicherung aus: Wer in der Staffel seine auch aus hat, kann dich aus dem Reiseflug holen, und du ihn', ru: 'Предохранитель выключен: ведомый, выключивший свой, может вырвать вас из круиза, а вы его', zh: '保险已关闭：同样关闭保险的队友可将你拉出巡航，你也可以拉出对方', ja: '安全装置オフ：同じくオフにした僚機はあなたを巡航から引き出せる。あなたも同様', ko: '안전장치 꺼짐: 안전장치를 끈 편대원이 당신을 순항에서 끌어낼 수 있고, 당신도 그럴 수 있습니다'},
	'{name} turned the breaker safety off': {es: '{name} ha quitado el seguro del rompecrucero', pt: '{name} desativou a trava do quebra-cruzeiro', fr: '{name} a désactivé la sécurité du brise-croisière', de: '{name} hat die Brechersicherung ausgeschaltet', ru: '{name}: предохранитель срывателя выключен', zh: '{name} 关闭了阻断器保险', ja: '{name} がブレイカー安全装置をオフにした', ko: '{name}이(가) 차단기 안전장치를 껐습니다'},
	'{name} turned the breaker safety on': {es: '{name} ha puesto el seguro del rompecrucero', pt: '{name} ativou a trava do quebra-cruzeiro', fr: '{name} a activé la sécurité du brise-croisière', de: '{name} hat die Brechersicherung eingeschaltet', ru: '{name}: предохранитель срывателя включён', zh: '{name} 开启了阻断器保险', ja: '{name} がブレイカー安全装置をオンにした', ko: '{name}이(가) 차단기 안전장치를 켰습니다'},
	'While it is on, no cruisebreaker works between you and your wing. A contest between two of a wing needs both to have it off. It changes nothing about other ships.': {es: 'Mientras está puesto, ningún rompecrucero funciona entre tú y tu ala. Un duelo entre dos pilotos del ala exige que ambos lo tengan quitado. No cambia nada con las demás naves.', pt: 'Enquanto está ativada, nenhum quebra-cruzeiro funciona entre você e sua ala. Uma disputa entre dois pilotos da ala exige que ambos a desativem. Nada muda para as outras naves.', fr: 'Tant qu’elle est activée, aucun brise-croisière n’agit entre vous et votre escadrille. Un duel entre deux ailiers exige que les deux l’aient désactivée. Rien ne change pour les autres vaisseaux.', de: 'Solange sie ein ist, wirkt kein Reiseflugbrecher zwischen dir und deiner Staffel. Für ein Duell zweier Staffelpiloten müssen beide sie aus haben. Für andere Schiffe ändert sich nichts.', ru: 'Пока он включён, срыватель круиза между вами и вашим звеном не действует. Для поединка двух пилотов звена его должны выключить оба. На другие корабли это не влияет.', zh: '开启时，你与编队之间不能使用巡航阻断器。两名队员之间的较量需要双方都关闭保险。对其他飞船没有影响。', ja: 'オンの間、あなたと編隊の間でクルーズブレイカーは働かない。編隊の二人が競うには両者ともオフにする必要がある。ほかの船には影響しない。', ko: '켜져 있는 동안에는 당신과 편대 사이에 순항 차단기가 작동하지 않습니다. 편대원끼리 겨루려면 둘 다 꺼야 합니다. 다른 함선에는 영향이 없습니다.'},
	'The cruisebreaker did not take hold': {es: 'El rompecrucero no ha hecho presa', pt: 'O quebra-cruzeiro não pegou', fr: 'Le brise-croisière n’a pas eu de prise', de: 'Der Reiseflugbrecher hat nicht gegriffen', ru: 'Срыватель круиза не сработал', zh: '巡航阻断器未能锁住目标', ja: 'クルーズブレイカーは捕捉できなかった', ko: '순항 차단기가 붙잡지 못했습니다'},
	'The cruisebreaker lost its hold': {es: 'El rompecrucero ha perdido la presa', pt: 'O quebra-cruzeiro perdeu a presa', fr: 'Le brise-croisière a lâché prise', de: 'Der Reiseflugbrecher hat den Halt verloren', ru: 'Срыватель круиза потерял захват', zh: '巡航阻断器失去了锁定', ja: 'クルーズブレイカーの捕捉が外れた', ko: '순항 차단기가 대상을 놓쳤습니다'},
	'Held by a cruisebreaker: no jump': {es: 'Retenido por un rompecrucero: sin salto', pt: 'Preso por um quebra-cruzeiro: sem salto', fr: 'Retenu par un brise-croisière : pas de saut', de: 'Von einem Reiseflugbrecher gehalten: kein Sprung', ru: 'Удерживает срыватель круиза: прыжок невозможен', zh: '被巡航阻断器锁住：无法跃迁', ja: 'クルーズブレイカーに捕捉中：ジャンプ不可', ko: '순항 차단기에 붙잡힘: 도약 불가'}};
if (!isNode && root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);
const RiftWingCruise = {LIM, WORDS, NORMAL, CRUISE, TUNNEL, spaceOf, cruiseIn, packShip, unpackShip, farSet, farStep, packDrop, dropOk, askOk, packWake, unpackWake, moved, mayHop, pilotWake, starIn, pack, unpack, dayOk, BRK, offIn, packAsk, askIn, mayHold, packSteer, steerIn, turnOf, steerTo, packContest, packEnd, unpackContest, mine, follow, placeIn};
if (isNode) module.exports = RiftWingCruise; else root.RiftWingCruise = RiftWingCruise;
})(typeof window != 'undefined' ? window : globalThis);
