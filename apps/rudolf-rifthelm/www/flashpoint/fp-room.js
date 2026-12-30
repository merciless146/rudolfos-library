/* ===== Rifthelm: Flashpoint: a room of people, and the battle they fight in it (docs/plan-flashpoint-stage-d.md Part D4; 0.38.0) =====
   Between net.js's room (the relay, its code, who is connected) and fp-net.js's battle over it: who is on which side and ready, the
   battle's start, someone coming late or dropping out, and coming back to one's own place. No page in it, so node plays it whole
   (tests/flashpoint_room_t.js); the clock at the end is the page's.
   - The host (host()): people wait in a list, choose a side and say they are ready; start() gives each a place and says what battle
     it is (the brief: plain values, from which each game makes the same field, sky and colours). A guest's page says `here` once it
     is drawn, and is told the battle from then on. Whoever joins while a battle is on takes a bot's place at its next clone, on the
     side with fewer people.
   - Coming back: each guest is given a key of their own, told to nobody else. Within BACK s of dropping out, whoever brings it has
     their place again, with their score and the clones they had lost.
   - What a guest sends is a wish: a side with room, ready or not, their gear (fp-net.js claim). At most a few a second are heard.
   - The guest (guest()): the list and the brief as the host tells them, each looked at (brief(), people()) before the page sees them.
   (0.39.0) The room's rules (friendly fire, the cap on gear) and the battle the host means to start next go with the list; changed, everyone
   says again that they are ready. (Part D11) Typed chat is asked for: fp-chat.js has room.room, net.js's. tally(): what a guest takes home, out of what the host's game says, held within reason.
   (Part D6) A room fights whatever its host picks, one battle after another: the mode is the picked battle's. Bulwark and a colony's
   defence have one side for people (one()): everyone is on it, the side each had chosen kept for the next battle with two. Where more
   are in the room than a battle takes, whoever came last waits in it, and comes in when a place is free.
   (Part D6, its second half) Quick match (quick()): the relay is asked for an open room of the kind of battle wanted and says which part
   is ours, a guest's or, with no room to be had, the host's of a new one; quick() then hands over a guest() or a host() like any other,
   but that: sides are given, not chosen; gear is capped at Advanced and there is no friendly fire; the battle starts by itself, WAIT s
   after the host is in the room or as soon as it is full; the relay sends newcomers until LATE of it is over (through()); a battle ended,
   whoever is back in the room is in the next one, and it waits for the host only. Typed chat is there for
   those who turn it on (the page's: fp-chat.js); no voice (QUICKVOICE).
   (Part D9) Two people of the room may trade (fp-trade.js): what one says to the other goes by the host's game, which passes on what
   fp-trade.js clean() makes of it, with the number it really came from, and only so much of it. In a quick match only a trade broken off
   before is settled; none is begun, since its people are strangers.
   (Part D8) Pilots of Rifthelm in the orbit over a battle joined to an assault (fp-air.js), where the host's game takes them (o.pilots):
   they join with the room's code, on seats of their own (net.js, the second layer), so sixteen may still fight below. They stand beside
   the list (H.pilots, G.pilots), are never given a place on the ground, and hear of the battle only what fp-air.js ground() says. One of
   them runs the orbit, the longest there; one whose game says nothing while another flies is passed over. Up to four are on each side: whoever
   comes is put where fewer are, and may change sides while not flying. pilot() is a pilot's own end of the room.
   Times in seconds. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Nt = isNode ? require('../net.js') : root.RiftNet, F = isNode ? require('./fp-net.js') : root.RiftFpNet, B = isNode ? require('./fp-battle.js') : root.RiftFpBattle, Tx = isNode ? require('./fp-trade.js') : root.RiftFpTrade, Ai = isNode ? require('./fp-air.js') : root.RiftFpAir;
const GAME = 'flashpoint', SIZE = 16, BACK = 120 /* s a place is kept */, SAY = 0.25 /* s between two tellings of the list */, SETTLED = 2 /* s someone's game plays on in a battle until its page counts as open */, WISH = 8 /* wishes heard from one guest a second */, DEAL = 6, DEALS = 30 /* a trade's messages passed on a second: one guest's, and everybody's */;
/* quick match: the kinds of battle; how long a room waits before bots fill it; how far a battle may be for someone still to be sent to it; times
   the relay is asked before we open a room of our own; voice between strangers (typed chat is each player's own to turn on: the owner, 2026-12-27) */
const QUICK = ['koth', 'tdm', 'dread'], WAIT = 60, LATE = 0.75, ASK = 2, QUICKVOICE = false;
const fin = x => typeof x == 'number' && isFinite(x), num = (x, lo, hi, d) => fin(x) ? Math.max(lo, Math.min(hi, x)) : d, obj = o => !!o && typeof o == 'object' && !Array.isArray(o), text = F.text, other = s => s == 'A' ? 'B' : 'A';
/* the kinds of battle a room can fight, and where (null: the open field) */
const FIELDS = {koth: [null], tdm: ['shafts', 'market', 'galleries', 'habitat'], dread: ['hollow', 'harbour'], bulwark: ['corewatch'], raid: ['colonyport']};
/* the places on a side in the order people are given them (A1 first: the place a battle alone gives its player) */
const ORDER = [1, 0, 2, 3, 4, 5, 6, 7], places = mode => mode == 'bulwark' ? 6 : 8, one = mode => mode == 'bulwark' || mode == 'raid';   /* (one: people on side A only) */

/* ---------- the brief: what battle it is ---------- */
const WORD = /^[a-z][a-z0-9-]{0,23}$/, pair = (v, lo, hi) => obj(v) && fin(v.A) && fin(v.B) ? {A: num(v.A, lo, hi), B: num(v.B, lo, hi)} : null;
/* an independent colony's militia (fp-colony.js militia), as another computer names and colours it */
const HEX = /^#[0-9a-f]{6}$/i, militia = m => obj(m) && obj(m.cols) && ['field', 'second', 'visor'].every(k => typeof m.cols[k] == 'string' && HEX.test(m.cols[k])) ? {id: 'colony', indep: true, name: text(m.name, 40).trim() || 'Colony', cols: {field: m.cols.field, second: m.cols.second, visor: m.cols.visor}} : null;
/* the place's dirt (fp-soil.js place) */
const soil = d => { const f = q => ({kind: q.kind, rate: num(q.rate, 0, 3, 0.45)}), o = f(d); if (obj(d.ground) && typeof d.ground.kind == 'string' && WORD.test(d.ground.kind)) { o.ground = f(d.ground); o.k = num(d.k, 0, 3, 1) } return o };
/* as another computer sent it: only what the game knows, within reason; null: no battle this game can fight */
function brief(raw) {
	if (!obj(raw) || !Object.prototype.hasOwnProperty.call(FIELDS, raw.mode) || !FIELDS[raw.mode].includes(raw.field == null ? null : raw.field) || !Number.isInteger(raw.seed)) return null;
	const names = s => { const L = obj(raw.names) && Array.isArray(raw.names[s]) ? raw.names[s] : []; return B.NAMES[s].map((n, i) => text(L[i], 24).trim() || n) }, P = obj(raw.peoples) ? raw.peoples : {}, folk = s => ['balanced', 'light', 'heavy'].includes(P[s]) ? P[s] : 'balanced';
	return {mode: raw.mode, field: raw.field == null ? null : raw.field, seed: raw.seed >>> 0, attack: !!raw.attack, diff: B.DIFF[raw.diff] && Object.prototype.hasOwnProperty.call(B.DIFF, raw.diff) ? raw.diff : 'pilot', g: num(raw.g, 0.4, 1.6, 1), breath: raw.breath !== false,
		hull: pair(raw.hull, 0, 1), stripped: obj(raw.stripped) ? {A: !!raw.stripped.A, B: !!raw.stripped.B} : null, orbit: obj(raw.orbit) && fin(raw.orbit.c) && fin(raw.orbit.level) ? {c: num(raw.orbit.c, -1, 1), level: num(raw.orbit.level, -1, 1)} : null,
		raiders: raw.mode == 'raid' ? num(raw.raiders, 1, 4, 2) | 0 : null, mil: raw.mode == 'raid' ? militia(raw.mil) : null, colName: text(raw.colName, 40), pay: raw.mode == 'raid' ? num(raw.pay, 0, 6000, 0) : null,   /* (a colony's defence; pay: what its treasury gives the host, in SU, for a guest's own game to hold its pay to) */
		ff: !!raw.ff, cap: raw.cap == 'adv' ? 'adv' : null,   /* (0.39.0) the room's rules */
		dirt: obj(raw.dirt) && typeof raw.dirt.kind == 'string' && WORD.test(raw.dirt.kind) ? soil(raw.dirt) : null, cond: ['clear', 'haze', 'storm'].includes(raw.cond) ? raw.cond : null, npc: num(raw.npc, 0, 5, 0) | 0, names: {A: names('A'), B: names('B')}, peoples: {A: folk('A'), B: folk('B')},
		/* whose war, and where: looked up in the galaxy, which is the same in every game */
		side: typeof raw.side == 'string' && WORD.test(raw.side) ? raw.side : null, foe: typeof raw.foe == 'string' && WORD.test(raw.foe) ? raw.foe : null, star: typeof raw.star == 'string' && /^[\w.:+,/#~-]{1,48}$/.test(raw.star) ? raw.star : null, world: text(raw.world, 48), system: text(raw.system, 48), wtype: text(raw.wtype, 24),
		day: num(raw.day, 0, 1e7, 0), at: num(raw.at, 0, 1e7, num(raw.day, 0, 1e7, 0))} }
/* the battle's own options (fp-battle.js make), out of a brief */
const options = b => { const o = {}; for (const k of ['mode', 'field', 'seed', 'attack', 'diff', 'g', 'breath', 'hull', 'stripped', 'orbit', 'dirt', 'cond', 'npc', 'names', 'peoples', 'ff', 'raiders']) if (b[k] != null) o[k] = b[k]; return o };
/* the list as the host tells it */
const people = L => (Array.isArray(L) ? L : []).slice(0, SIZE).filter(obj).filter(p => Number.isInteger(p.id) && p.id >= 0 && p.id < SIZE).map(p => ({id: p.id, name: text(p.name, 24) || '?', side: p.side == 'A' || p.side == 'B' ? p.side : null, ready: !!p.ready, in: !!p.in}));

/* the pilots, the same way */
const flyers = L => (Array.isArray(L) ? L : []).slice(0, Ai.AIR.SIDE * 2).filter(p => obj(p) && Ai.pilot(p.id)).map(p => ({id: p.id, name: text(p.name, 24) || '?', side: p.side == 'B' ? 'B' : 'A', fly: !!p.fly, lead: !!p.lead}));

/* how much of a battle is over, 0 to 1: by its clock, or by whatever ends it sooner */
function through(S) {
	const Td = isNode ? require('./fp-tdm.js') : root.RiftFpTdm, Dr = isNode ? require('./fp-dread.js') : root.RiftFpDread, at = (x, top) => Math.max(0, Math.min(1, x / top)); if (S.over) return 1;
	if (S.mode == 'tdm') return Math.max(at(S.t, S.time || Td.TIME), at(Math.max(S.score.A, S.score.B), S.limit || Td.LIMIT));
	if (S.mode == 'dread') { const d = S.dr, R = S.F.ROAD; return Math.max(at(d.s - R.s0, R.stop - R.s0), 1 - d.hull, 1 - at(d.reinf, Dr.REINF)) }
	return Math.max(at(S.t, B.LIMIT), S.hull ? 1 - Math.min(...['A', 'B'].map(s => at(S.hull[s], S.h0 && S.h0[s] || 1))) : 0) }

/* ---------- the host's room ---------- */
/* o: {tr (net.js ws()), or room (net.js's, opened already: quick()), quick, ver, mode, size, me (fp-net.js claimOf: the host's own), cap (gear's best tier), pilots (they may come), now, rnd (0 to 1), on(what, a)}
   on: 'room' (code), 'list', 'trade' ({from, m}), 'end' ({why, text}: the relay lost), 'in' / 'out' (someone, by name), 'go' (a quick match: start it now) */
function host(o) {
	const now = o.now || (() => performance.now() / 1000), key = o.key || (() => Array.from(root.crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join('')), tell = (w, a) => { if (o.on) o.on(w, a) };
	const quick = !!o.quick, H = {role: 'host', quick, phase: 'lobby', code: null, size: Math.max(2, Math.min(SIZE, o.size || SIZE)), mode: o.mode, brief: null, S: null, net: null, people: new Map(), kept: new Map(), over: null, unit: null, cap: o.cap == 'adv' ? 'adv' : null, ff: !!o.ff, plan: null, pilots: new Map(), air: null};
	const me = {id: 0, name: text(o.me && o.me.name, 24).trim() || 'Mercenary', side: 'A', ready: true, claim: o.me, n: 0}; let seq = 0, dirty = true, said = -9, fillAt = -9, going = false, opened = null; H.starts = null; H.people.set(0, me);
	/* the side someone chose (kept while a battle has one side only), and the one they are on; a place for them in this battle */
	const sides = s => [...H.people.values()].filter(p => p.side == s).length, room = s => sides(s) < 8, fewer = () => sides('A') <= sides('B') ? 'A' : 'B', on = p => one(H.mode) ? 'A' : p.side, ff = () => H.ff && !one(H.mode);
	const spare = () => places(H.mode) * (one(H.mode) ? 1 : 2) - [...H.people.values()].filter(p => p.unit).length - [...H.kept.values()].filter(k => k.unit && k.brief === H.brief).length;
	const seat = (p, kept) => Object.assign(F.claim(p.claim, {cap: H.cap}), {name: p.name}, kept ? {kept} : null);
	/* two of one name: the later is numbered */
	const own = n => { n = text(n, 24).trim() || 'Mercenary'; const has = x => [...H.people.values(), ...H.pilots.values()].some(p => p.name == x); let q = n, i = 2; while (has(q)) q = n.slice(0, 20) + ' ' + i++; return q };
	const R = o.room || Nt.room(o.tr, {proto: 3, game: GAME, mode: o.mode, ver: o.ver, want: 'host', size: H.size, chat: true, voice: true, now}); H.room = R; H.code = R.code;
	R.on('room', c => { H.code = c; tell('room', c) });
	R.on('end', e => { H.lost = e; for (const id of [...H.people.keys()]) if (id) out(id, 'lost'); for (const id of [...H.pilots.keys()]) down(id); tell('end', e) });
	R.on('joined', (id, hi) => { hi = obj(hi) ? hi : {}; if (Ai.pilot(id)) return board(id, hi); const was = typeof hi.back == 'string' ? H.kept.get(hi.back) : null; if (was) H.kept.delete(hi.back);
		const p = {id, name: own(was ? was.name : hi.name), side: was && room(was.side) ? was.side : fewer(), ready: false, claim: hi, key: was ? hi.back : key(), n: ++seq, wish: 0, wishAt: 0}; H.people.set(id, p); dirty = true;
		R.sendTo(id, {k: 'you', id, key: p.key, cap: H.cap}); if (H.phase == 'battle' && ((was && was.brief === H.brief) || (!quick && spare() > 0))) seatLate(p, was);   /* (a quick match: once their page says it is there) */ tell('in', p) });
	R.on('left', (id, why) => { if (H.pilots.has(id)) down(id); else out(id, why) });
	R.on('msg', (m, id) => { const q = H.pilots.get(id); if (q) return above(q, m); const p = H.people.get(id); if (!p) return;
		if (m.k == 'in') { if (p.opens != null && now() - (p.opens = p.opens || now()) > SETTLED) { p.opens = null; R.opened(id) } if (H.net) H.net.hear(id, m); return }
		if (m.k == 'tr') { deal(id, m.to, m.m); return }
		if (m.k == 'here') { if (H.net && p.unit && !p.here) { p.here = true; H.net.add(id, p.unit) } return }
		const t = now(); if (t - p.wishAt > 1) { p.wishAt = t; p.wish = 0 } if (++p.wish > WISH) return;
		if (m.k == 'side') choose(id, m.side); else if (m.k == 'ready') { if (obj(m.claim)) p.claim = m.claim; ready(id, m.on) } });
	function choose(id, s) { const p = H.people.get(id); if (!p || quick || H.phase != 'lobby' || one(H.mode) || (s != 'A' && s != 'B') || p.side == s || !room(s)) return false; p.side = s; if (id) p.ready = false; dirty = true; return true }
	function ready(id, on) { const p = H.people.get(id); if (!p || (H.phase != 'lobby' && !quick) || !id) return; p.ready = !!on; dirty = true; if (quick && p.ready && H.phase == 'battle' && !p.unit && spare() > 0) seatLate(p, null) }
	/* (Part D8) the pilots over the battle: four a side */
	const flown = s => [...H.pilots.values()].filter(q => q.side == s).length, may = s => (s == 'A' || s == 'B') && flown(s) < Ai.AIR.SIDE;
	function board(id, hi) { const q = {id, name: own(hi.name), side: null, wish: 0, wishAt: 0, flyAt: -9}; q.side = [flown('A') <= flown('B') ? 'A' : 'B', 'A', 'B'].find(may) || null; if (!q.side) return R.kick(id, 'full'); H.pilots.set(id, q); dirty = true; R.sendTo(id, {k: 'you', id}); if (H.phase == 'battle') told(q); tell('up', q) }
	function down(id) { const q = H.pilots.get(id); H.pilots.delete(id); dirty = true; if (H.air && (H.air.lead === id || !H.pilots.size)) H.air.clear(); tell('down', q) }
	function above(q, m) {
		if (m.k == 'ob') { if (R.lead !== q.id || !H.air || !H.air.hear(q.id, m)) return; heardAt = now(); const f = H.air.last.fly; for (const x of H.pilots.values()) { const on = f.includes(x.id); if (!!x.fly != on) { x.fly = on; dirty = true } } return }
		const t = now(); if (t - q.wishAt > 1) { q.wishAt = t; q.wish = 0 } if (++q.wish > WISH) return;
		if (m.k == 'ready') { q.there = !!m.on; if (q.there) R.opened(q.id); return }   /* (its game has the orbit in front of it, and could run it) */
		if (m.k == 'side' && !q.fly && m.side != q.side && may(m.side)) { q.side = m.side; dirty = true } }
	let airs = false, airAt = -9, heardAt = -9;
	const orbit = t => { const on = !!o.pilots && !quick && (H.phase == 'battle' ? Ai.has(H.brief) : H.mode == 'koth' || H.mode == 'dread'); if (R.state == 'ready' && on != airs) { airs = on; R.air(on) }
		if (!H.air) return; H.air.step(); if (!H.S.orbit.air) for (const q of H.pilots.values()) if (q.fly) { q.fly = false; dirty = true }
		if (H.pilots.size && t - airAt >= Ai.AIR.EVERY - 1e-6) { airAt = Math.max(airAt + Ai.AIR.EVERY, t - 0.1); R.sendOrbit(Ai.ground(H.S)) }
		/* the lead's game says nothing, and another's is there: the next has the orbit */
		if (R.lead != null && t - heardAt > Ai.AIR.QUIET) { const q = [...H.pilots.values()].find(x => x.there && x.id != R.lead); if (q && !(H.pilots.get(R.lead) || {}).there) { heardAt = t; R.leads(q.id) } } };
	R.on('lead', () => { dirty = true; heardAt = now() });
	/* (Part D9) what one says to another of a trade; true: passed on, or heard here */
	let deals = 0, dealAt = -9;
	function deal(from, to, raw) { const p = H.people.get(from), t = now(); if (!p || to === from || !H.people.has(to)) return false; if (from) { if (t - (p.dealAt || -9) > 1) { p.dealAt = t; p.deals = 0 } if (t - dealAt > 1) { dealAt = t; deals = 0 } if (++p.deals > DEAL || ++deals > DEALS) return false }
		const m = Tx.clean(raw); if (!m || (quick && !Tx.settles(m))) return false; if (to) R.sendTo(to, {k: 'tr', by: from, m}); else tell('trade', {from, m}); return true }
	H.trade = (to, m) => deal(0, to, m);
	/* someone gone: a bot has their place; what was theirs is kept a while, but for whoever was removed */
	function out(id, why) { const p = H.people.get(id); if (!p || !id) return; H.people.delete(id); dirty = true; let was = null;
		if (H.net) { H.net.drop(id); if (H.S && !H.S.over && p.unit) was = B.leave(H.S, p.unit) || p.was || null }
		if (why != 'removed') H.kept.set(p.key, {name: p.name, side: p.side, unit: H.phase == 'battle' ? p.unit : null, was, brief: H.brief, until: now() + BACK}); while (H.kept.size > 64) H.kept.delete(H.kept.keys().next().value); tell('out', p) }
	/* told of the battle: their page opens it now, and may say nothing for a while (net.js S.opening) */
	const told = p => { p.opens = 0; R.sendTo(p.id, {k: 'battle', b: H.brief}); R.opening(p.id) };
	/* into a battle that is on */
	function seatLate(p, was) { const S = H.S; if (!S || S.over) return; const same = was && was.brief === H.brief; if (quick && !same) p.side = fighting('A') <= fighting('B') ? 'A' : 'B'; const id = same && was.unit && B.free(S, was.unit) ? was.unit : B.vacant(S, on(p)) || (one(H.mode) ? null : B.vacant(S, other(p.side))); if (!id) return;
		p.was = same ? was.was : null; if (!B.join(S, id, seat(p, p.was))) return; if (!one(H.mode)) p.side = id[0]; p.unit = id; p.here = false; dirty = true; told(p) }
	const fighting = s => [...H.people.values()].filter(p => p.unit && p.unit[0] == s).length;
	H.choose = s => choose(0, s); H.setClaim = c => { me.claim = c };
	H.remove = id => { if (H.pilots.has(id)) { R.kick(id, 'removed'); return } if (!id || !H.people.has(id)) return; const p = H.people.get(id); R.kick(id, 'removed'); H.people.delete(id); dirty = true; H.kept.delete(p.key) };
	/* the rules (cap: 'adv' or none; ff), and the battle meant next (a brief, or null): in the list only */
	H.set = q => { if (H.phase != 'lobby') return false;
		if (quick) { const b = q.plan ? brief(q.plan) : null; if (!b || b.mode != H.mode) return false; H.plan = b; dirty = true; return true }   /* (its rules are fixed, and so is its kind of battle) */
		 const was = JSON.stringify([H.cap, H.ff, H.plan]); if ('cap' in q) H.cap = q.cap == 'adv' ? 'adv' : null; if ('ff' in q) H.ff = !!q.ff; if ('plan' in q) { H.plan = q.plan && brief(q.plan) || null; if (H.plan) H.mode = H.plan.mode }
		if (JSON.stringify([H.cap, H.ff, H.plan]) != was) { for (const p of H.people.values()) if (p.id) p.ready = false; dirty = true } return true };
	/* everybody is there who said they would be */
	H.allReady = () => [...H.people.values()].every(p => p.ready);
	/* (a quick match) the host is in the room, and the next battle's wait begins: said by the page each time it shows the room */
	H.here = () => { if (!quick || H.phase != 'lobby') return; if (going) { going = false; H.starts = null } if (H.starts == null && H.plan) { H.starts = now() + WAIT; dirty = true } };
	/* as many on each side, but for one: whoever came last crosses over */
	const even = L => { for (;;) { const a = L.filter(p => p.side == 'A'), b = L.filter(p => p.side == 'B'), m = a.length > b.length ? a : b; if (Math.abs(a.length - b.length) < 2) return; m[m.length - 1].side = other(m[m.length - 1].side) } };
	/* the battle, for whoever is in the room now: fp-battle.js's options for the host's own game, and begin(S) with the battle made
	   (fp-game.js makes it, with the sky) */
	H.start = b => { if (H.phase != 'lobby') return null; b = brief(b); if (!b || b.mode != H.mode) return null; b.ff = ff(); b.cap = H.cap; H.brief = b; const seats = {}, n = {A: 0, B: 0};
		const L = [...H.people.values()].sort((a, b) => a.n - b.n), up = L.filter(p => !quick || p.ready); if (quick) even(up);   /* (in a quick match, whoever still reads their pay slip comes in once they are back) */
		for (const p of L) { p.unit = null; p.here = false; p.was = null }
		for (const p of up) { const s = on(p); if (n[s] < places(H.mode)) { p.unit = s + ORDER[n[s]++]; seats[p.unit] = seat(p) } }
		H.unit = me.unit; H.phase = 'battle'; H.over = null; say(now()); dirty = true;   /* (at once: this page now makes the battle, and may say nothing for a while) */
		return Object.assign(options(b), {seats, me: me.unit}) };
	H.begin = S => { H.S = S; if (o.pilots && Ai.has(H.brief) && S.orbit) H.air = Ai.over(S, id => { const q = H.pilots.get(id); return q ? q.side : null }, id => (H.pilots.get(id) || {name: '?'}).name); for (const q of H.pilots.values()) { q.fly = false; told(q) } H.net = F.host({S, side: R.side, tell: R.sendSide, to: R.sendTo}); for (const p of H.people.values()) if (p.id && p.unit) told(p) };
	H.step = mine => { H.net.step(H.unit, mine) };
	/* the battle done with: back to the list, for another */
	H.done = () => { if (H.phase != 'battle') return; H.phase = 'lobby'; H.net = null; H.S = null; H.air = null; for (const q of H.pilots.values()) q.fly = q.there = false; H.brief = H.plan = null; going = false; H.starts = null; for (const p of H.people.values()) { p.ready = !p.id; p.unit = null; p.here = false } dirty = true };
	H.list = () => [...H.people.values()].sort((a, b) => a.n - b.n).map(p => ({id: p.id, name: p.name, side: on(p), ready: p.ready, in: !!p.unit}));
	H.flyers = () => [...H.pilots.values()].map(q => ({id: q.id, name: q.name, side: q.side, fly: !!q.fly, lead: R.lead === q.id}));
	H.gone = () => H.left ? {why: 'bmine', text: ''} : null;   /* (the relay lost: the host's battle goes on, beside bots) */
	/* (Part D11) for chat's Team, the relay is told whose side each is on from the lobby on, the host's own too: fp-net.js says it of a guest
	   only once their page draws the battle. Somebody waiting while a battle is on without a place in it has none */
	const sided = () => { if (!R.chat || R.ended) return; for (const q of H.list()) { const p = H.people.get(q.id), s = H.phase == 'lobby' || q.in ? q.side : null; if (p.told !== s) { p.told = s; R.side(p.id, s) } } for (const q of H.pilots.values()) if (q.told !== q.side) { q.told = q.side; R.side(q.id, q.side) } };
	/* (a quick match) when it starts, and whether the relay still sends people to it */
	const match = t => {
		if (H.phase == 'lobby' && H.starts != null && !going && (t >= H.starts || (H.people.size >= H.size && H.allReady()))) { going = true; tell('go') }
		if (H.phase == 'battle' && !H.S) return;   /* (it is being made) */
		const open = H.phase == 'lobby' ? H.starts != null : through(H.S) < LATE; if (open !== opened) { opened = open; R.open(open) } };
	const say = t => { dirty = false; said = t; const m = {k: 'list', l: H.list(), phase: H.phase, mode: H.mode, size: H.size, cap: H.cap, ff: ff(), plan: H.phase == 'lobby' ? H.plan : null}; if (quick) m.s = H.phase == 'lobby' && H.starts != null ? Math.max(0, Math.round((H.starts - t) * 10) / 10) : null; if (H.pilots.size || H.flew) m.air = H.flyers(); H.flew = H.pilots.size > 0; if (H.people.size > 1) R.send(m); if (H.pilots.size) R.sendOrbit(m); return m.l };
	H.tick = () => { const t = now(); R.tick(); if (quick && !R.ended) match(t); sided(); if (!R.ended) orbit(t); for (const [k, v] of H.kept) if (t > v.until) H.kept.delete(k);
		/* whoever waits for a place in a battle that is on: one a second */
		if (H.S && !H.S.over && t - fillAt > 1) { fillAt = t; const p = [...H.people.values()].sort((a, b) => a.n - b.n).find(q => q.id && !q.unit && (!quick || q.ready)); if (p && spare() > 0) seatLate(p, null) }
		if (H.phase == 'battle' && H.air && R.ended) H.air.step();   /* (the relay lost: the pilots with it) */
		if (dirty && t - said >= SAY) tell('list', say(t)) };
	H.leave = () => { H.left = true; R.leave() };
	return H }

/* ---------- a guest's ---------- */
/* o: {tr, or room (net.js's, let in already: quick()), quick, ver, code, me (claimOf), back (the key of a place dropped out of), now, on(what, a)}; on: 'paired', 'list', 'battle' (brief), 'trade' ({from, m}), 'end' ({why, text}) */
function guest(o) {
	const now = o.now || (() => performance.now() / 1000), tell = (w, a) => { if (o.on) o.on(w, a) }, quick = !!o.quick, G = {role: 'guest', quick, starts: null /* when a quick match's next battle starts, by this computer's clock */, phase: 'joining', id: null, key: o.back || null, code: o.code, list0: [], mode: null, size: null, cap: null, ff: false, plan: null, on: null /* what the host is at: 'lobby' or 'battle' */, brief: null, copy: null, ended: null, heard: now(), pilots: []};
	const R = o.room || Nt.room(o.tr, {proto: 3, game: GAME, ver: o.ver, want: 'join', code: o.code, chat: true, voice: !quick, now, pilot: Object.assign({}, o.me, {back: o.back || undefined})}); G.room = R;
	if (o.room) { G.id = R.id; G.phase = 'lobby' }
	/* (a quick match's rules are the same whatever the host's game says) */
	const ruled = b => { if (b && quick) { b.ff = false; b.cap = 'adv' } return b };
	R.on('ready', id => { G.id = id; if (G.phase == 'joining') G.phase = 'lobby'; tell('paired', id) });
	R.on('end', e => { G.ended = e; tell('end', e) });
	let opens = null; const opening = () => { opens = 0; R.opening() };   /* (the host's page opens its battle, and may say nothing for a while) */
	R.on('msg', m => { G.heard = now();
		if (m.k == 'st' || m.k == 'full') { if (opens != null && now() - (opens = opens || now()) > SETTLED) { opens = null; R.opened() } if (G.copy) G.copy.hear(m); return }
		if (m.k == 'tr') { const q = Tx.clean(m.m); if (q && Number.isInteger(m.by) && m.by >= 0 && m.by < SIZE && m.by !== G.id && (!quick || Tx.settles(q))) tell('trade', {from: m.by, m: q}); return }
		if (m.k == 'you') { if (typeof m.key == 'string' && /^[0-9a-z]{8,64}$/.test(m.key)) G.key = m.key; G.cap = quick || m.cap == 'adv' ? 'adv' : null; return }
		if (m.k == 'list') { G.list0 = people(m.l); G.pilots = flyers(m.air); G.mode = Object.prototype.hasOwnProperty.call(FIELDS, m.mode) ? m.mode : null; G.size = num(m.size, 2, SIZE, SIZE); G.cap = quick || m.cap == 'adv' ? 'adv' : null; G.ff = !quick && !!m.ff; G.plan = ruled(brief(m.plan)); G.starts = quick && fin(m.s) ? now() + num(m.s, 0, WAIT, WAIT) : null; { const was = G.on; G.on = m.phase == 'battle' ? 'battle' : 'lobby'; if (G.on == 'battle' && was != 'battle') opening() } tell('list', G.list0); return }
		if (m.k == 'battle') { const b = ruled(brief(m.b)); if (!b) return; G.brief = b; G.phase = 'battle'; G.copy = null; tell('battle', b) } });
	G.list = () => G.list0; G.flyers = () => G.pilots;
	G.trade = (to, m) => R.send({k: 'tr', to, m});
	G.choose = s => R.send({k: 'side', side: s}); G.ready = (on, claim) => R.send({k: 'ready', on: !!on, claim});
	/* the copy of the battle to draw (options: options(brief), with the page's sky), and word to the host that the page is ready for it */
	G.play = battle => { G.copy = F.guest({battle, send: m => R.send(m), now}); R.send({k: 'here'}); return G.copy };
	G.done = b => { if (G.phase != 'battle' || (b && G.brief !== b)) return; G.phase = 'lobby'; G.copy = null; G.brief = null };
	G.gone = () => G.ended;
	/* how long since the host was last heard (its states come 15 times a second) */
	G.quiet = () => now() - G.heard;
	G.tick = () => R.tick();
	G.leave = () => { R.leave() };
	return G }

/* ---------- (Part D8) a pilot's end of the room ---------- */
/* o: {tr, ver, code, name, now, on(what, a, b)}; on: 'paired' (seat), 'list', 'battle' (brief), 'ground' (fp-air.js heard()), 'lead' (is it this
   game's to run the orbit), 'air' (m, seat: from the lead, or to it: Rifthelm's own), 'end' ({why, text}) */
function pilot(o) {
	const now = o.now || (() => performance.now() / 1000), tell = (w, a, b) => { if (o.on) o.on(w, a, b) }, P = {role: 'pilot', phase: 'joining', id: null, list0: [], pilots: [], mode: null, plan: null, on: null, brief: null, ground: null, lead: false, ended: null, said: -9};
	const R = Nt.room(o.tr, {proto: 3, game: GAME, ver: o.ver, want: 'join', layer: 'orbit', code: o.code, chat: true, voice: true, now, pilot: {name: text(o.name, 24)}}); P.room = R;
	R.on('ready', id => { P.id = id; if (P.phase == 'joining') P.phase = 'lobby'; tell('paired', id) });
	R.on('lead', id => { const was = P.lead; P.lead = id != null && id === R.id; if (P.lead != was) tell('lead', P.lead) });
	R.on('air', (m, id) => tell('air', m, id)); R.on('end', e => { P.ended = e; tell('end', e) });
	R.on('msg', m => {
		if (m.k == 'gr') { R.opened(); const g = Ai.heard(m); if (g && P.brief) { P.ground = g; tell('ground', g) } return }
		if (m.k == 'list') { P.list0 = people(m.l); P.pilots = flyers(m.air); P.mode = Object.prototype.hasOwnProperty.call(FIELDS, m.mode) ? m.mode : null; P.plan = brief(m.plan); if (m.phase == 'battle' && P.on != 'battle') R.opening(); P.on = m.phase; if (m.phase != 'battle' && P.phase == 'battle') { P.phase = 'lobby'; P.brief = P.ground = null } tell('list', P.pilots); return }
		if (m.k == 'battle') { const b = brief(m.b); if (!b) return; P.brief = b; P.ground = null; P.phase = 'battle'; tell('battle', b) } });
	P.list = () => P.list0; P.flyers = () => P.pilots; P.side = () => { const q = P.pilots.find(x => x.id === P.id); return q ? q.side : null };
	P.choose = s => R.send({k: 'side', side: s}); P.ready = on => R.send({k: 'ready', on: !!on});
	/* what has come of the orbit so far (fp-air.js tell()), from the game that runs it; as often as it likes, sent four times a second */
	P.report = q => { const t = now(); if (!P.lead || P.phase != 'battle' || t - P.said < Ai.AIR.EVERY - 1e-6) return false; P.said = t; return R.send(Ai.tell(q)) };
	P.air = m => R.sendAir(m); P.airTo = (id, m) => R.sendAirTo(id, m);
	P.tick = () => R.tick(); P.gone = () => P.ended; P.leave = () => R.leave();
	return P }

/* ---------- (Part D6) quick match ---------- */
/* o: host()'s and guest()'s without tr, and: mode (one of QUICK), dial(want) (a transport, for the relay's 'quick' or 'host'), wired(tr) (once it is
   listened to). on: 'found' (the host() or guest() to go on with), 'end'. A room that filled or closed on the way (the Worker's relay finds
   it in one place and asks at another) is asked for again; after ASK times we open one, for others to be sent to */
const AGAIN = ['bfull', 'broom', 'busy', 'bleft', 'blost', 'brefused'];
function quick(o) {
	const now = o.now || (() => performance.now() / 1000), tell = (w, a) => { if (o.on) o.on(w, a) }, Q = {role: 'quick', quick: true, phase: 'finding', mode: o.mode, room: null, ended: null, tries: 0}; let next = null, dead = false;
	const more = R => Object.assign({}, o, {tr: null, room: R, quick: true, size: SIZE, cap: 'adv', ff: false, back: null}), found = r => { dead = true; tell('found', r) };
	function ask() { const own = Q.tries++ >= ASK, tr = o.dial(own ? 'host' : 'quick'), R = Nt.room(tr, {proto: 3, game: GAME, mode: o.mode, ver: o.ver, want: own ? 'host' : 'quick', size: SIZE, chat: true, voice: QUICKVOICE, now, pilot: Object.assign({}, o.me)}); Q.room = R;
		R.on('room', () => found(host(more(R)))); R.on('ready', () => found(guest(Object.assign(more(R), {code: R.code}))));
		R.on('end', e => { if (dead) return; if (!own && AGAIN.includes(e.why)) { next = now() + 0.4; return } Q.ended = e; tell('end', e) });
		if (o.wired) o.wired(tr) }
	Q.list = () => []; Q.gone = () => Q.ended; Q.leave = () => { dead = true; next = null; Q.room.leave() };
	Q.tick = () => { if (dead) return; Q.room.tick(); if (next != null && now() >= next) { next = null; ask() } };
	ask(); return Q }

/* ---------- (0.39.0) what a guest takes home ---------- */
/* the battle S as the host told it, for the pay slip of soldier id, who fought for secs by this computer's clock: every figure a whole
   number no battle that long could pass, so that no host's game can empty a guest's stock or make up a fortune. S itself is untouched */
const PTS = ['kills', 'assists', 'deaths', 'revives', 'caps', 'execs', 'ff'];
function tally(S, id, secs) {
	const n = (x, top) => Math.floor(num(x, 0, top, 0)), most = 2 + Math.floor(secs / 4), units = S.units.map(u => { const p = obj(u.pts) ? u.pts : {}, q = {obj: num(p.obj, 0, secs, 0)}; for (const k of PTS) q[k] = n(p[k], most); return u.id == id ? Object.assign({}, u, {pts: q}) : Object.assign({}, u, {pts: Object.assign(q, {obj: num(p.obj, 0, 1e4, 0), kills: n(p.kills, 999), assists: n(p.assists, 999), revives: n(p.revives, 999), caps: n(p.caps, 999)})}) });
	const u = units.find(q => q.id == id), by = {}; let left = n(u && u.lost, 1 + Math.floor(secs / 5)); const lost = left;
	if (u) { if (obj(u.lostBy)) for (const k of Object.keys(u.lostBy)) if (/^\d$/.test(k)) { const c = n(u.lostBy[k], left); if (c) { by[k] = c; left -= c } } u.lost = lost; u.lostBy = by }
	/* (Part D6) Bulwark's: the waves there are, and no more materials than its Riftborn leave in that time */
	const bw = obj(S.bw) ? Object.assign({}, S.bw, {wavesWon: n(S.bw.wavesWon, 6), mats: {rift: n(obj(S.bw.mats) && S.bw.mats.rift, Math.min(30, Math.floor(secs / 20))), precursor: n(obj(S.bw.mats) && S.bw.mats.precursor, Math.min(3, Math.floor(secs / 240)))}}) : S.bw, score = obj(S.score) ? {A: n(S.score.A, 9999), B: n(S.score.B, 9999)} : S.score;
	return Object.assign({}, S, {units, bw, score, over: num(S.over, 0, 1e5, 0), winner: S.winner == 'A' || S.winner == 'B' ? S.winner : null}) }

/* ---------- the page's clock ---------- */
/* f 30 times a second whether or not the page is in view: a browser stops drawing a page that is not seen, and lets its timers go
   once a second or less, but not a worker's. Where no worker can be had (the frame's policy, an older engine) a timer of the
   page's does it, and whatever wakes the page in between (a message heard: poke()) */
function clock(f) {
	let w = null, t = null, url = null, beat = 0, dead = false; const C = {kind: 'worker', beats: 0}, go = () => { if (dead) return; C.beats++; f() };
	const plain = () => { if (dead || t) return; C.kind = 'timer'; if (w) { try { w.terminate() } catch (e) {} w = null } t = setInterval(go, 1000 / 30) };
	try { url = URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},1000/30)'], {type: 'text/javascript'})); w = new Worker(url); w.onmessage = () => { beat++; go() }; w.onerror = e => { if (e && e.preventDefault) e.preventDefault(); plain() } } catch (e) { plain() }
	setTimeout(() => { if (!beat) plain(); if (url) URL.revokeObjectURL(url) }, 1500);
	C.poke = () => { if (C.kind == 'timer') go() };
	C.stop = () => { dead = true; if (w) w.terminate(); if (t) clearInterval(t); w = t = null };
	return C }

const RiftFpRoom = {GAME, SIZE, BACK, QUICK, WAIT, LATE, ASK, through, quick, FIELDS, ORDER, one, places, brief, options, people, flyers, host, guest, pilot, tally, clock};
if (isNode) module.exports = RiftFpRoom; else root.RiftFpRoom = RiftFpRoom;
})(typeof window != 'undefined' ? window : globalThis);
