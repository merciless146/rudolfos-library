/* Flashpoint's quick match (docs/plan-flashpoint-stage-d.md Part D6, its second half), in node: fp-room.js quick() with net.js, fp-net.js and the
   relay's own code (tools/duel-relay/protocol.mjs) on one pretended clock. Who hosts and who joins; the minute's wait and a full room; fixed rules,
   whatever a changed host's game says; sides given and evened; people sent to it until three quarters of it are over; the next battle; a place
   dropped out of; a relay whose rooms fill on the way; typed chat carried, voice not; what a full room costs its host.
     node tests/flashpoint_quick_t.js */
const path = require('path'), R = path.join(__dirname, '..'), W = R + '/apps/rudolf-rifthelm/www/';
const N = require(W + 'net.js'), B = require(W + 'flashpoint/fp-battle.js'), G = require(W + 'flashpoint/fp-gear.js'), Rm = require(W + 'flashpoint/fp-room.js');
let P = 0, X = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { X++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const js = JSON.stringify, FIT = G.stockFit('medium-assault'), me = name => ({name, build: 'balanced', fit: 0, fits: [FIT], stock: {}});
const base = {seed: 9, side: 'major0', foe: 'major1', star: '0,-1,19/#2', world: 'Ut 3', system: 'Ut', day: 200, names: {A: [], B: []}, peoples: {A: 'light', B: 'heavy'}};
const BR = {koth: {mode: 'koth'}, tdm: {mode: 'tdm', field: 'shafts'}, dread: {mode: 'dread', field: 'hollow', attack: true}}; for (const k in BR) BR[k] = Object.assign({}, base, BR[k]);
(async () => {
const {Lobby} = await import(R + '/tools/duel-relay/protocol.mjs');
function world(o) { o = o || {}; let T = 0, k = 0, s = 11; const Q = [], at = (t, f) => Q.push([t, k++, f]), L = new Lobby({now: () => T, rnd: () => (s = s * 16807 % 2147483647) / 2147483647}), M = {L, all: [], now: () => T, up: 0, most: 0, ms: 0, steps: 0, hellos: []};
	M.plug = (lag, ip, who) => { const tr = {closed: false}; let c = null, a = 0, b = 0; const w = () => T + lag / 1000, sock = {ip, send: t => { b = Math.max(b, w()); at(b, () => { if (tr.closed || !tr.onmessage) return; const m = JSON.parse(t); if (N.seatOk(t, m)) tr.onmessage(m) }) }, close: () => { b = Math.max(b, w()); at(b, () => { if (!tr.closed) { tr.closed = true; if (tr.onclose) tr.onclose('closed') } }) }};
		tr.send = m => { const t = js(m), n = N.bytes(t); if (m.t == 'hello') M.hellos.push(m); if (who.r && who.r.role == 'host') { M.up += n; M.most = Math.max(M.most, n) } if (tr.closed) return false; a = Math.max(a, w()); at(a, () => { if (c && !c.gone) L.message(c, t) }); return true };
		tr.close = () => { if (tr.closed) return; tr.closed = true; at(w(), () => { if (c) L.closed(c) }) }; at(w(), () => { c = L.connect(sock); if (tr.onopen) tr.onopen() }); return tr };
	let n = 0;
	/* one player: r their room as the page holds it (looking, then a guest's or a host's); what the page does with each word */
	M.seek = (name, mode, more) => { const x = {name, log: []}, on = (w, a) => { x.log.push(w); if (w == 'found') { x.r = a; x.room() } if (w == 'battle') x.N = a && x.r.play(Rm.options(a)); if (w == 'go') x.go() };
		/* the page showing the room: the host's next battle chosen, a guest there with their gear */
		x.room = () => { if (x.r.role == 'host') { x.r.set({plan: Object.assign({}, BR[mode], {seed: 9 + n})}); x.r.here() } else x.r.ready(true, me(name)) };
		x.go = () => { x.went = T; const o = x.r.start(x.r.plan); if (!o) return; const S = x.S = B.make(Object.assign(o, {quick: true})); x.r.begin(S) };
		x.over = () => { x.S.over = x.S.t; x.S.winner = 'A'; x.S.how = 'time'; x.r.done(); x.S = null };
		x.r = Rm.quick(Object.assign({mode, ver: 't', me: me(name), now: M.now, key: () => 'key0000' + n++, on, dial: want => (o.dial || M.plug)(20, 'ip' + name, x, want)}, more)); M.all.push(x); return x };
	M.hands = () => ({yaw: 1, pitch: 0, mz: 1, mx: 0});
	M.go = secs => { const end = T + secs; while (T < end - 1e-9) { T += 1 / 30; for (;;) { let b = -1; for (let i = 0; i < Q.length; i++) if (Q[i][0] <= T && (b < 0 || Q[i][0] < Q[b][0] || (Q[i][0] == Q[b][0] && Q[i][1] < Q[b][1]))) b = i; if (b < 0) break; Q.splice(b, 1)[0][2]() }
		for (const x of M.all) { x.r.tick(); if (x.S && x.r.net) { const t = process.hrtime.bigint(); x.r.step(M.hands(x)); M.ms += Number(process.hrtime.bigint() - t) / 1e6; M.steps++ } if (x.N) x.N.frame(1 / 30, M.hands(x)) } } };
	M.drop = x => { M.all.splice(M.all.indexOf(x), 1); x.r.leave() };
	return M }
const sides = h => h.r.list().map(p => p.name + ':' + p.side + (p.in ? '+' : '')).join(' '), count = h => { const n = {A: 0, B: 0}; for (const p of h.r.list()) n[p.side]++; return n };

/* ---- who hosts, and when it starts ---- */
{ const M = world(), a = M.seek('Ann', 'koth'); const q0 = [a.r.role, a.r.list().length, a.r.gone()]; M.go(0.5); const b = M.seek('Bo', 'koth'), c = M.seek('Cy', 'tdm'); M.go(1);
  ok('1. the first to look hosts a new room, the next is sent to it; whoever wants another kind of battle is not', q0.join() == 'quick,0,' && a.r.role == 'host' && b.r.role == 'guest' && c.r.role == 'host' && a.r.code == b.r.code && c.r.code != a.r.code && b.r.mode == 'koth' && b.r.plan && b.r.plan.mode == 'koth' && a.r.quick && b.r.quick, [a.log, b.log, c.log]);
  const left = [a.r.starts - M.now(), b.r.starts - M.now()]; ok('2. both are told when it starts, within a tenth of a second of each other: a minute after the host was there', Math.abs(left[0] - 58.55) < 0.3 && Math.abs(left[0] - left[1]) < 0.15, left);
  a.r.choose('B'); b.r.choose('A'); a.r.set({cap: null, ff: true}); M.go(0.5); ok('3. sides are given and the rules fixed: nobody changes sides, the host\'s neither; gear at Advanced, no friendly fire; another kind of battle is refused', sides(a) == 'Ann:A Bo:B' && a.r.cap == 'adv' && a.r.ff === false && b.r.cap == 'adv' && b.r.ff === false && a.r.set({plan: BR.tdm}) === false && a.r.plan.mode == 'koth', [sides(a), a.r.cap, b.r.cap]);
  M.go(56); const early = a.went; M.go(3); ok('4. a minute on it starts by itself, with bots in the other fourteen places', early === undefined && Math.abs(a.went - 60) < 0.3 && a.S && a.S.units.length == 16 && a.S.units.filter(u => !u.bot).length == 2 && a.S.diff == 'pilot', {went: a.went}); M.go(3); ok('5. ...and the guest fights in it', b.N && b.N.me && b.N.me.name == 'Bo' && !b.N.me.bot && b.r.brief.cap == 'adv' && b.r.brief.ff === false);
  { const got = {a: [], b: []}; a.r.room.on('chat', m => got.a.push(m.ch + m.f + m.s)); b.r.room.on('chat', m => got.b.push(m.ch + m.f + m.s)); a.r.room.say('room', 'all'); b.r.room.say('team', 'mine'); M.go(0.3); const sp = a.r.room.speak('room', 0, 'AAAA');
    ok('6. a quick match carries typed chat, for the pages that turn it on: Instance both sides, Team one\'s own; no voice, neither asked for nor offered', M.hellos.every(h => h.chat === 1 && h.voice === undefined) && a.r.room.chat && b.r.room.chat && !a.r.room.voice && !b.r.room.voice && !sp && got.a.join() == 'room0all' && got.b.join() == 'room0all,team' + b.r.id + 'mine', [M.hellos, got]) }
  /* late */
  const d = M.seek('Dee', 'koth'), e = M.seek('Eve', 'koth'); M.go(26); ok('7. two more look while it is on: sent to it, a side each, fighting from their bots\' next clones', d.r.role == 'guest' && d.N && d.N.me && !d.N.me.bot && e.N && e.N.me && !e.N.me.bot && d.N.id[0] != e.N.id[0], sides(a));
  a.S.hull.B = 0.26; M.go(0.5); const o1 = [...M.L.rooms.values()].find(r => r.code == a.r.code).open; a.S.hull.B = 0.24; M.go(0.5); const o2 = [...M.L.rooms.values()].find(r => r.code == a.r.code).open, f = M.seek('Fay', 'koth'); M.go(1);
  ok('8. three quarters of it over (the enemy carrier\'s hull at a quarter): the relay sends nobody more, and the next to look hosts another', o1 === true && o2 === false && f.r.role == 'host' && f.r.code != a.r.code, {o1, o2, f: f.log});
  /* cut off, and back by the room's code */
  const key = b.r.key, code = b.r.code, was = b.N.id; M.drop(b); M.go(2); const b2 = {name: 'Bo', log: []}; b2.r = Rm.guest({tr: M.plug(20, 'ipBo', b2), ver: 't', code, back: key, quick: true, me: me('Bo'), now: M.now, on: (w, x) => { if (w == 'paired') b2.r.ready(true, me('Bo')); if (w == 'battle') b2.N = b2.r.play(Rm.options(x)) }}); M.all.push(b2); M.go(26); ok('9. a line lost: back by the room\'s code to one\'s own place, though the room is closed to others; typed chat there again, and still no voice', b2.N && b2.N.id == was && b2.N.me && b2.N.me.name == 'Bo' && !b2.N.me.bot && b2.r.brief.cap == 'adv' && b2.r.room.chat && !b2.r.room.voice, [sides(a), b2.r.room.chat, b2.r.room.voice]);
  /* the next battle */
  a.over(); for (const x of [b2, d, e]) { x.r.done(); x.N = null } M.go(2); const room = () => [...M.L.rooms.values()].find(r => r.code == a.r.code), shut = [room().open, a.r.starts, d.r.starts, d.r.on]; b2.r.ready(true, me('Bo')); d.room(); M.go(70); const none = a.S; a.room(); M.go(1); const open = room().open, t = a.r.starts - M.now(); ok('10. it ends: nothing starts, and nobody is sent, until the host is back in the room; then a minute again', shut.join() == 'false,,,lobby' && !none && open === true && t > 58 && t < 60, {shut, open, t});
  M.go(60); M.go(2); const inn = a.r.list().filter(p => p.in).map(p => p.name).sort().join(); ok('11. whoever is back is in it; who still reads the pay slip is not', inn == 'Ann,Bo,Dee' && a.S && e.r.phase == 'lobby' && !e.N, sides(a)); e.room(); M.go(26); ok('12. ...and comes in once they are', e.N && e.N.me && !e.N.me.bot && count(a).A == 2, sides(a)) }

/* ---- a full room ---- */
for (const mode of ['koth', 'tdm', 'dread']) { const M = world(), h = M.seek('P0', mode); M.go(0.5); for (let i = 1; i < 16; i++) { M.seek('P' + i, mode); M.go(0.1) } M.go(1.5); const g = M.all.slice(1), t = h.went, n = count(h); let k = 0; M.go(1); const late = M.seek('Late', mode); M.go(2);
  M.hands = x => { const i = M.all.indexOf(x), a = k++ / 500 + i; return {yaw: (i % 2 ? 0 : Math.PI) + Math.sin(a), pitch: 0, mz: 1, mx: Math.sin(a * 2), fire: Math.sin(a * 5) > 0, sprint: i % 3 == 0} }; M.go(6); M.up = M.most = M.ms = M.steps = 0; M.go(20);
  ok('13. ' + mode + ': sixteen people, and it starts at once, eight a side; a seventeenth hosts a room of their own. The host sends ' + (M.up / 20 / 1024).toFixed(1) + ' KB a second, the longest message ' + M.most + ' bytes; a step takes it ' + (M.ms / M.steps).toFixed(2) + ' ms', t < 6 && n.A == 8 && n.B == 8 && g.every(x => x.N && x.N.me && !x.N.me.bot) && late.r.role == 'host' && M.up / 20 < 90 * 1024 && M.most <= 8192, {t, n, late: late.log}) }

/* ---- sides evened ---- */
{ const M = world(), h = M.seek('P0', 'koth'); M.go(0.5); const g = []; for (let i = 1; i < 8; i++) { g.push(M.seek('P' + i, 'koth')); M.go(0.1) } M.go(1); for (const x of h.r.list().filter(p => p.side == 'B').map(p => g.find(x => x.r.id == p.id)).slice(0, 3)) M.drop(x); M.go(1); const n0 = count(h); M.go(62); const n1 = {A: 0, B: 0}; for (const u of h.S.units) if (!u.bot) n1[u.side]++; ok('14. three of one side gone before it starts: the sides are evened, the host staying where they were', n0.A == 4 && n0.B == 1 && Math.abs(n1.A - n1.B) == 1 && h.r.unit == 'A1', {n0, n1}) }

/* ---- a relay whose rooms fill on the way, and one that is no use ---- */
{ const asked = [], M = world({dial: (lag, ip, x, want) => { asked.push(want); if (want == 'host') return M.plug(lag, ip, x); const tr = {closed: false, send() { setImmediate(() => 0); M.say = () => tr.onmessage && tr.onmessage({t: 'error', why: asked.length == 1 ? 'full' : 'busy', text: ''}); return true }, close() { tr.closed = true }}; M.open = () => tr.onopen(); return tr }}), a = M.seek('Ann', 'koth');
  for (let i = 0; i < 2; i++) { M.open(); M.say(); M.go(0.6) } M.go(1); ok('15. sent twice to a room that had filled or closed (as a relay in several places can): the third time a room of one\'s own, open to the next', asked.join() == 'quick,quick,host' && a.r.role == 'host' && a.r.quick && [...M.L.rooms.values()][0].open === true && a.log.join() == 'found,list', {asked, log: a.log}) }
{ let n = 0; const M = world({dial: () => { n++; const tr = {send() { return true }, close() {}}; M.tr = tr; return tr }}), a = M.seek('Ann', 'koth'); M.tr.onclose('unreachable'); M.go(2); const b = M.seek('Bo', 'koth'); M.tr.onopen(); M.tr.onmessage({t: 'error', why: 'version', ver: '9'}); M.go(2); ok('16. no relay there, or one with another version: said once, and not asked again', n == 2 && a.r.gone().why == 'bunreachable' && b.r.gone().why == 'bversion' && a.log.join() == 'end', [a.r.gone(), b.r.gone(), n]);
  const c = M.seek('Cy', 'koth'); c.r.leave(); M.go(2); ok('17. leaving while looking ends it, without a word', n == 3 && !c.log.length) }

/* ---- a changed host's game ---- */
{ const M = world(), a = M.seek('Ann', 'koth'); M.go(0.5); const b = M.seek('Bo', 'koth'); M.go(1); a.r.room.send({k: 'list', l: [], phase: 'lobby', mode: 'koth', size: 16, cap: null, ff: true, plan: Object.assign({}, BR.koth, {ff: true, cap: null}), s: 1e9}); M.go(0.1); const l = [b.r.cap, b.r.ff, b.r.plan.ff, b.r.plan.cap, b.r.starts - M.now() <= Rm.WAIT]; a.r.room.send({k: 'list', l: [], phase: 'lobby', mode: 'koth', s: '<b>'}); M.go(0.1); const s2 = b.r.starts; a.r.room.send({k: 'battle', b: Object.assign({}, BR.koth, {ff: true, cap: null})}); M.go(0.1);
  ok('18. a host\'s game that says other rules, or an odd wait: a guest\'s keeps gear at Advanced (so nothing better is used up), no friendly fire, a minute at most', l.join() == 'adv,false,false,adv,true' && s2 === null && b.r.brief.cap == 'adv' && b.r.brief.ff === false, {l, s2}) }

/* ---- how much of a battle is over ---- */
{ const S = B.make({seed: 1}), a = Rm.through(S); S.t = 750; const b = Rm.through(S); S.h0 = {A: 0.5, B: 1}; S.hull = {A: 0.1, B: 1}; const c = Rm.through(S), T = B.make({seed: 1, mode: 'tdm', field: 'shafts'}); T.t = 300; T.score = {A: 60, B: 10}; const d = Rm.through(T), D = B.make({seed: 1, mode: 'dread', field: 'hollow'}), e = Rm.through(D); D.dr.s = D.F.ROAD.stop; const f = Rm.through(D); D.dr.s = D.F.ROAD.s0; D.dr.reinf = 30; const g = Rm.through(D); S.over = 9;
  ok('19. how much of a battle is over: by its clock, a ship\'s hull (from what it began with), the kills, the Dreadnought\'s road, its defenders\' clones', a == 0 && b == 0.5 && Math.abs(c - 0.8) < 1e-9 && d == 0.8 && e < 0.01 && f == 1 && Math.abs(g - 0.8) < 1e-9 && Rm.through(S) == 1, [a, b, c, d, e, f, g]) }
console.log(P + ' passed, ' + X + ' failed'); process.exit(X ? 1 : 0);
})();
