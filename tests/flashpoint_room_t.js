/* Flashpoint 0.38.0 and 0.39.0 (docs/plan-flashpoint-stage-d.md Part D4): a room of people (fp-room.js), in node: the list, sides, the start,
   coming late, dropping out and coming back to one's place, removal, the host going, the brief; the room's rules, friendly fire, what a guest takes home. Through the relay's own code
   (tools/duel-relay/protocol.mjs), net.js and fp-net.js on one pretended clock.     node tests/flashpoint_room_t.js */
const path = require('path'), R = path.join(__dirname, '..'), W = R + '/apps/rudolf-rifthelm/www/';
const N = require(W + 'net.js'), F = require(W + 'flashpoint/fp-net.js'), B = require(W + 'flashpoint/fp-battle.js'), G = require(W + 'flashpoint/fp-gear.js'), Rm = require(W + 'flashpoint/fp-room.js');
let P = 0, X = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { X++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const js = JSON.stringify, FIT = G.stockFit('medium-assault'), me = (name, more) => Object.assign({name, build: 'balanced', fit: 0, fits: [FIT], stock: {}}, more);
const BR = {mode: 'koth', seed: 9, side: 'major0', foe: 'major1', star: '0,-1,19/#2', world: 'Ut 3', day: 200, names: {A: [], B: []}, peoples: {A: 'light', B: 'heavy'}};
(async () => {
const {Lobby} = await import(R + '/tools/duel-relay/protocol.mjs');
function world() { let T = 0, k = 0, s = 11; const Q = [], at = (t, f) => Q.push([t, k++, f]), L = new Lobby({now: () => T, rnd: () => (s = s * 16807 % 2147483647) / 2147483647}), M = {L, rooms: [], now: () => T};
	M.plug = (lag, ip) => { const tr = {closed: false}; let c = null, a = 0, b = 0; const w = x => T + lag / 1000, sock = {ip: ip || null, send: t => { b = Math.max(b, w()); at(b, () => { if (tr.closed || !tr.onmessage) return; const m = JSON.parse(t); if (!N.seatOk(t, m)) return; if (tr.box) tr.box.push(m); else tr.onmessage(m) }) }, close: () => { b = Math.max(b, w()); at(b, () => { if (!tr.closed) { tr.closed = true; if (tr.onclose) tr.onclose('closed') } }) }};
		tr.send = m => { const t = js(m); if (tr.closed || tr.cut || N.bytes(t) > 8192) return false; a = Math.max(a, w()); at(a, () => { if (c && !c.gone) L.message(c, t) }); return true };
		tr.close = () => { if (tr.closed) return; tr.closed = true; at(w(), () => { if (c) L.closed(c) }) }; at(w(), () => { c = L.connect(sock); if (tr.onopen) tr.onopen() }); return tr };
	let n = 0; M.log = [];
	M.host = o => { const h = Rm.host(Object.assign({tr: M.plug(2), ver: 't', mode: 'koth', me: me('Hana'), now: M.now, key: () => 'key0000' + n++, on: (w, a) => M.log.push(['h', w, a])}, o)); M.rooms.push(h); M.h = h; return h };
	/* a guest whose page draws the battle as soon as it is told of it */
	M.join = (name, o) => { const tr = M.plug(20, 'ip' + (o && o.ip || name)), x = Rm.guest(Object.assign({tr, ver: 't', code: M.h.code, me: me(name), now: M.now, on: (w, a) => { M.log.push([name, w, a]); if (w == 'battle' && !(o && o.slow)) x.N = x.play(Rm.options(a)) }}, o)); x.tr0 = tr; M.rooms.push(x); return x };
	M.go = secs => { const end = T + secs; while (T < end) { T += 1 / 30; for (;;) { let b = -1; for (let i = 0; i < Q.length; i++) if (Q[i][0] <= T && (b < 0 || Q[i][0] < Q[b][0] || (Q[i][0] == Q[b][0] && Q[i][1] < Q[b][1]))) b = i; if (b < 0) break; Q.splice(b, 1)[0][2]() }
		for (const x of M.rooms) { if (x.asleep) continue; x.tick(); if (x.role == 'host' && x.net) x.step({yaw: 0, pitch: 0}); if (x.N && !x.frozen) x.N.frame(1 / 30, {yaw: 1, pitch: 0, mz: 1, mx: 0}) } } };
	/* a page stopped for so long (a slow computer opening a battle), with what is said to it meanwhile waiting; its clock is looked at before that is read */
	M.stop = (x, tr, secs) => { x.asleep = true; tr.box = []; M.go(secs); x.asleep = false; x.tick(); const q = tr.box; tr.box = null; for (const m of q) if (tr.onmessage) tr.onmessage(m) };
	return M }
const names = L => L.map(p => p.name + ':' + p.side + (p.ready ? '+' : '')).join(' ');

{ const M = world(), h = M.host(); M.go(0.3); const a = M.join('Ann'), b = M.join('Bo'), c = M.join('Ann', {me: me('<b>Ann'), ip: 'Ann2'}); M.go(1);
  ok('1. a room has a code; whoever joins is on the side with fewer people, a second of one name is numbered, and all see the same list', /^[A-Z2-9]{6}$/.test(h.code) && [a, b, c].every(x => js(x.list()) == js(h.list())) && names(h.list()) == 'Hana:A+ Ann:B Bo:A bAnn:B', names(h.list()));
  a.choose('A'); M.go(0.6); a.ready(true, me('Ann')); b.ready(true); M.go(0.6); const l1 = names(a.list()), r1 = h.allReady(); c.ready(true); M.go(0.5);
  ok('2. a guest chooses their side and says they are ready; the host sees when all are', l1 == 'Hana:A+ Ann:A+ Bo:A+ bAnn:B' && !r1 && h.allReady(), l1);
  for (let i = 0; i < 40; i++) a.room.send({k: 'side', side: i % 2 ? 'A' : 'B'}); a.room.send({k: 'side', side: 'C'}); a.room.send({k: 'list', l: [], phase: 'x'}); a.room.send({k: 'ready', on: true, claim: 7}); M.go(1);
  ok('3. a flood of wishes, a side there is not, the host\'s own words said by a guest: nothing comes of them', names(h.list()).startsWith('Hana:A+ Ann:') && h.list().length == 4 && h.phase == 'lobby' && js(b.list()) == js(h.list()), names(h.list()));
  a.choose('A'); M.go(1.2); a.choose('A'); M.go(0.4); const none = h.start(Object.assign({}, BR, {mode: 'tdm', field: 'shafts'})), o = h.start(BR);
  ok('4. the start: the host at A1, each a place on their side, the bots\' names and bodies the brief\'s; a battle of another kind than the room\'s does not start', none === null && o.me == 'A1' && Object.keys(o.seats).sort().join() == 'A0,A1,A2,B1' && o.peoples.B == 'heavy' && o.seats.A0.name != o.seats.A2.name, o && Object.keys(o.seats));
  const S = B.make(o); h.begin(S); M.go(3); const G3 = [a, b, c];
  ok('5. every guest is in their own place, and moves', G3.every(x => x.N && x.N.me && x.N.me.name == h.list().find(p => p.id == x.id).name) && G3.every(x => { const u = S.units.find(q => q.id == x.N.id); return Math.hypot(u.vx, u.vz) > 1 }) && h.list().every(p => p.in), G3.map(x => x.N && x.N.id));
  /* dropped: the line is cut, not closed */
  const id = b.N.id, u = S.units.find(q => q.id == id); u.pts.kills = 7; u.lost = 2; u.lostBy = {0: 2}; b.tr0.cut = true; b.frozen = true; b.tick = () => {}; const kb = b.key; M.go(11);
  ok('6. a guest unheard for ten seconds: a bot has their place, and the others see them gone', u.bot && u.name != 'Bo' && h.list().length == 3 && a.list().length == 3, [u.bot, names(h.list())]);
  const thief = M.join('Bo', {back: 'key0000x'}); M.go(1); const t0 = thief.key != kb && thief.N && S.units.find(q => q.id == thief.N.id).id != undefined && !(S.joins[thief.N.id] || {seat: {}}).seat.kept; thief.leave(); M.go(0.5);
  const back = M.join('Bo', {back: kb}); M.go(1); const j = S.joins[id]; M.go(24);
  ok('7. someone else calling themselves Bo gets nothing of theirs; with the key, Bo has their own place, score and lost clones again', t0 && j && back.N.id == id && u.name == 'Bo' && !u.bot && u.pts.kills >= 7 && u.lost >= 2 && back.key == kb && back.N.me && back.N.me.lost >= 2 && back.N.me.lostBy && back.N.me.lostBy[0] >= 2, {t0, j: !!j, id, got: back.N && back.N.id, name: u.name, pts: u.pts, lost: u.lost});
  /* late, to the side with fewer */
  const sideN = s => h.list().filter(p => p.side == s).length, few = sideN('A') <= sideN('B') ? 'A' : 'B', d = M.join('Dee'); M.go(24);
  ok('8. someone comes while the battle is on: on the side with fewer people, in a bot\'s place at its next clone', d.N && d.N.id[0] == few && S.units.find(q => q.id == d.N.id).name == 'Dee' && !S.units.find(q => q.id == d.N.id).bot && d.N.me, [few, d.N && d.N.id]);
  h.remove(c.id); M.go(1); const kc = c.key, again = M.join('Annie', {back: kc, ip: 'Ann2'}); M.go(1);
  ok('9. the host removes someone: they are told, and cannot return to the room', c.ended && c.ended.why == 'bremoved' && again.ended && !h.list().some(p => p.name == 'bAnn'), [c.ended, again.ended]);
  /* the end, and another */
  S.hull.B = 0; S.over = S.t; S.winner = 'A'; S.how = 'sunk'; M.go(1); const seen = a.N.S.over > 0 && a.N.S.winner == 'A' && a.N.S.how == 'sunk', slip = B.paySlip(a.N.S, a.N.id[0], a.N.id, {base: 600, rate: 1, code: 'X'}, 'pilot'), his = B.paySlip(S, a.N.id[0], a.N.id, {base: 600, rate: 1, code: 'X'}, 'pilot');
  ok('10. the battle over, a guest\'s own copy gives their pay slip as the host\'s does', seen && slip.won == his.won && Math.abs(slip.su - his.su) <= 12 && slip.rank == his.rank, [slip, his]);
  h.done(); a.done(); M.go(0.6); ok('11. back in the room, nobody ready but the host', h.phase == 'lobby' && names(a.list()).split(' ').filter(x => /\+/.test(x)).join() == 'Hana:A+', names(a.list()));
  h.choose('B'); const o2 = h.start(Object.assign({}, BR, {seed: 10})), S2 = B.make(o2); h.begin(S2); M.go(2); ok('12. another battle, the host on the other side', o2.me == 'B1' && a.N.S !== S && a.N.me && S2.units.find(q => q.id == a.N.id).name == 'Ann', o2.me);
  h.leave(); M.go(1); ok('13. the host goes: everyone is told so', [a, back, d].every(x => x.ended && x.ended.why == 'bleft' && x.gone()), [a, back, d].map(x => x.ended)); }

{ const M = world(), h = M.host({mode: 'bulwark'}); M.go(0.3); const g = []; for (let i = 0; i < 7; i++) g.push(M.join('G' + i)); M.go(1); g[0].choose('B'); M.go(0.6);
  ok('14. Bulwark: everyone on one side; nobody chooses the Riftborn\'s', h.list().every(p => p.side == 'A') , names(h.list())) }

{ const M = world(), h = M.host({cap: 'adv'}); M.go(0.3); M.join('Old', {ver: 'u'}); const mk = G.makers().find(x => G.makes(x, 'carbine')), pro = G.put(FIT, 'mount.medium', {id: 'carbine', tier: 'pro', maker: mk.id}), key = G.refs(pro).filter(([, x]) => x && x.tier == 'pro').map(([, x]) => G.key(x))[0], a = M.join('Ann', {me: me('Ann', {fits: [pro], stock: {[key]: 9}})}); M.go(1); const o = h.start(BR), S = B.make(o); h.begin(S); M.go(2);
  const st = G.derive(FIT).w.carbine.dmg, pr = G.derive(pro).w.carbine.dmg, got = S.units.find(u => u.name == 'Ann').suit.w.carbine.dmg;
  ok('15. another version is refused as a duel refuses it; the room\'s cap holds a Prototype to Advanced', M.log.some(x => x[0] == 'Old' && x[1] == 'end' && x[2].why == 'bversion') && got > st && got < pr && a.cap == 'adv', [st, got, pr]);
  /* the relay lost to the host */
  M.log.length = 0; h.room.end('lost'); M.go(1); ok('16. the relay lost: the host\'s battle goes on beside bots', S.units.filter(u => !u.bot).length == 1 && h.lost && h.gone() === null && S.t > 2, h.lost) }

{ const good = Rm.brief(JSON.parse(js(Object.assign({attack: true, g: 0.9, hull: {A: 1, B: 0.5}, orbit: {c: 0.2, level: 0.3}, stripped: {A: 0, B: 1}, dirt: {kind: 'mud', rate: 1}, breath: false}, BR)))), bad = [null, 5, {}, {mode: '__proto__', seed: 1}, {mode: 'koth', field: 'shafts', seed: 1}, {mode: 'tdm', field: '../x', seed: 1}, {mode: 'koth', seed: 'x'}].map(Rm.brief), odd = Rm.brief({mode: 'koth', seed: 3.0, g: 1e9, hull: {A: 'x', B: 1}, orbit: {c: 99, level: NaN}, diff: 'constructor', side: '<img>', star: 'a b', world: '<script>x', names: {A: ['<i>Bo</i>', 5, 'x'.repeat(99)]}, peoples: {A: 'evil'}, dirt: {kind: '<x>'}, day: -5, npc: 77});
  ok('17. a brief comes through whole; one this game cannot fight is refused; odd values are left out or held within reason, names without markup', good.hull.B == 0.5 && good.orbit.level == 0.3 && good.stripped.B === true && good.g == 0.9 && good.breath === false && good.star == BR.star && bad.every(x => x === null) && odd.g == 1.6 && !odd.hull && !odd.orbit && odd.diff == 'pilot' && !odd.side && !odd.star && !/[<>]/.test(js(odd)) && odd.names.A.length == 8 && odd.names.A[2].length <= 24 && odd.peoples.A == 'balanced' && odd.day == 0 && odd.npc == 5 && Rm.options(good).seed == 9 && !('side' in Rm.options(good)), {bad, odd});
  const L = Rm.people([{id: 0, name: '<u>x', side: 'A', ready: 1}, {id: 99, name: 'y'}, 7, {id: 3, side: 'Z'}]); ok('18. ...and so is the list', L.length == 2 && L[0].name == 'ux' && L[1].side === null && L[1].name == '?', L) }

/* ---- (0.39.0) the lobby's part ---- */
{ const M = world(), h = M.host({mode: 'koth'}); M.go(0.3); const a = M.join('Ann'); M.go(1); a.ready(true, me('Ann')); M.go(0.5); const r0 = h.allReady(); h.set({cap: 'adv', ff: true, plan: BR}); M.go(0.6);
  const told = a.cap == 'adv' && a.ff === true && a.plan && a.plan.world == BR.world && a.on == 'lobby' && !h.allReady(); a.ready(true); M.go(0.5); h.set({cap: 'adv', ff: true, plan: BR}); const still = h.allReady();
  a.room.send({k: 'list', cap: null, ff: false, plan: null}); a.room.send({k: 'set', ff: false}); h.set({plan: Object.assign({}, BR, {mode: 'tdm', field: 'nowhere'})}); const no = h.plan; h.set({plan: BR}); M.go(0.6);
  ok('19. the rules and the battle meant next are told with the list; changed, everyone is asked again; the same again asks nobody; a guest changes none of it', r0 && told && still && no === null && h.ff === true && h.cap == 'adv' && a.ff === true, {r0, told, still, no: !!no});
  const o = h.start(BR), S = B.make(o); h.begin(S); M.go(2); ok('20. the battle is by those rules in every game', S.ff === true && a.N.S.ff === true && a.brief.cap == 'adv' && h.brief.cap == 'adv' && !B.make(Rm.options(Rm.brief(BR))).ff && h.set({ff: false}) === false, [S.ff, a.N && a.N.S.ff]);
  const L = Rm.guest({tr: M.plug(20, 'late'), ver: 't', code: h.code, me: me('Lee'), now: M.now, on: () => {}}); M.rooms.push(L); M.go(1); ok('21. someone who comes meanwhile sees that a battle is on, not one to come', L.on == 'battle' && L.plan === null && L.ff === true, [L.on, L.plan]) }

/* friendly fire: a person's own shot, beam, slug and blast */
{ const near = (S, a, b) => { for (const u of S.units) { u.x = 60 + u.i * 3; u.z = u.side == 'A' ? 90 : -90; u.y = S.F.groundAt(u.x, u.z); u.phase = 0 } a.x = 90; a.z = 90; a.y = S.F.groundAt(90, 90) + 3; b.x = 90; b.z = 84; b.y = a.y; a.yaw = Math.PI },
    go = (ff, bot, kind) => { const S = B.make({seed: 5, ff, seats: {A1: {suit: G.derive(FIT)}}}), a = S.units.find(u => u.id == (bot ? 'A2' : 'A1')), b = S.units.find(u => u.id == 'A3'), c = S.units.find(u => u.id == 'A4'); near(S, a, b); c.x = b.x; c.z = b.z - 1; c.y = b.y; c.state = 'downed'; c.downT = 9;
      S.nades.push({side: 'A', from: a.id, x: b.x, y: b.y + 0.6, z: b.z, vx: 0, vy: 0, vz: 0, t0: S.t - 99}); const h0 = b.hp + b.sh, x0 = a.hp + a.sh; if (kind) { a.x = b.x; a.z = b.z + 0.5 } b.phase = 0; B.step(S, {}); return {S, a, b, c, hurt: h0 - b.hp - b.sh, self: x0 - a.hp - a.sh} };
  const on = go(true), off = go(false), bot = go(true, true), self = go(true, false, true);
  ok('22. friendly fire on, a person\'s blast hurts their own side, themselves and the downed excepted; off, or a bot\'s, it does not', on.hurt > 10 && off.hurt === 0 && bot.hurt === 0 && self.self === 0 && on.c.state == 'downed', [on.hurt, off.hurt, bot.hurt, self.self, on.c.state]);
  const S = on.S, b = on.b, k0 = on.a.pts.kills; b.hp = 1; b.sh = 0; b.phase = 0; b.state = 'alive'; S.nades.push({side: 'A', from: 'A1', x: b.x, y: b.y + 0.6, z: b.z, vx: 0, vy: 0, vz: 0, t0: S.t - 99}); B.step(S, {});
  S.over = S.t; S.winner = 'A'; S.how = 'time'; const with1 = B.paySlip(S, 'A', 'A1', {base: 600, rate: 2, code: 'X'}, 'admiral'); on.a.pts.ff = 0; const none = B.paySlip(S, 'A', 'A1', {base: 600, rate: 2, code: 'X'}, 'admiral'); on.a.pts.ff = 99; const all = B.paySlip(S, 'A', 'A1', {base: 600, rate: 2, code: 'X'}, 'admiral');
  ok('23. one brought down is no kill, and costs 100 SU off the slip, whatever the difficulty; never more than the slip', on.a.pts.kills == k0 && S.events.some(e => e.type == 'friendly' && e.by == 'A1' && e.id == 'A3') && none.su - with1.su == 100 && none.paid - with1.paid == 200 && all.su === 0 && all.paid === 0 && with1.lines.some(l => l[0] == 'fine' && l[1] == -100), [with1, none.su, all.su]);
  /* shots: the same ray with and without it */
  const shot = (ff, id) => { const S = B.make({seed: 5, ff, seats: {A1: {suit: G.derive(FIT)}}}), a = S.units.find(u => u.id == 'A1'), b = S.units.find(u => u.id == 'A3'); near(S, a, b); a.yaw = Math.PI; let h = b.hp + b.sh; for (let i = 0; i < 40; i++) { b.x = a.x; b.z = a.z - 6; b.y = a.y = S.F.groundAt(90, 90) + 3; b.phase = a.phase = 0; b.bot = true; B.step(S, {A1: {yaw: Math.PI, pitch: 0, fire: true, ads: true}}) } return h - b.hp - b.sh };
  ok('24. ...and a person\'s shots', shot(true) > 5 && shot(false) === 0, [shot(true), shot(false)]) }

/* what a guest takes home of what a host's game says */
{ const S = {playerId: 'B1', over: 1e99, winner: '<b>', how: 'sunk', score: {}, units: [{id: 'B1', side: 'B', pts: {kills: 1e9, assists: -4, deaths: 'x', revives: NaN, obj: 1e9, caps: 2.7, execs: 1e6, ff: 1e6}, lost: 1e9, lostBy: {0: 5, 1: 1e9, __proto__: 4, x: 9, 2: -3}}, {id: 'A0', side: 'A', pts: null}, {id: 'B2', side: 'B', pts: {kills: 12}}]}, js0 = js(S), q = Rm.tally(S, 'B1', 100), u = q.units[0], n = Object.values(u.lostBy).reduce((a, x) => a + x, 0);
  ok('25. a host\'s game that makes figures up: held to what the time fought allows, whole numbers, the stock not emptied; the copy itself left alone', u.pts.kills == 27 && u.pts.assists === 0 && u.pts.deaths === 0 && u.pts.revives === 0 && u.pts.obj == 100 && u.pts.caps == 2 && u.pts.execs == 27 && u.lost == 21 && n <= 21 && u.lostBy[0] == 5 && !('x' in u.lostBy) && q.winner === null && q.over <= 1e5 && q.units[1].pts.kills === 0 && q.units[2].pts.kills == 12 && js(S) == js0, u);
  const fair = {playerId: 'A1', over: 600, winner: 'A', how: 'sunk', units: [{id: 'A1', side: 'A', pts: {kills: 31, assists: 9, deaths: 14, revives: 3, obj: 140.5, caps: 2, execs: 1}, lost: 11, lostBy: {0: 7, 2: 4}}]}; const f = Rm.tally(fair, 'A1', 600); ok('26. ...and an honest one\'s are as they were', js(f.units[0].pts) == js(Object.assign({obj: 140.5, kills: 31, assists: 9, deaths: 14, revives: 3, caps: 2, execs: 1, ff: 0})) && f.units[0].lost == 11 && js(f.units[0].lostBy) == js({0: 7, 2: 4}), f.units[0]) }

/* gear over the room's cap is not used up */
{ const mk = G.makers().find(x => G.makes(x, 'carbine')), two = G.put(G.put(FIT, 'mount.medium', {id: 'carbine', tier: 'pro', maker: mk.id}), 'mount.small', {id: 'pistol', tier: 'adv', maker: G.makers().find(x => G.makes(x, 'pistol')).id}), keys = G.refs(two).filter(([, x]) => x && x.tier != 'std').map(([, x]) => G.key(x)), stock = Object.fromEntries(keys.map(k => [k, 3])), a = Object.assign({}, stock), b = Object.assign({}, stock);
  const ua = G.use(F.spare(two, null), a, 2), ub = G.use(F.spare(two, 'adv'), b, 2), pro = keys.find(k => /pro/.test(k)), adv = keys.find(k => /adv/.test(k)), c = F.claim(me('Ann', {fits: [two], stock}), {cap: 'adv'}), late = c.refit(0, {0: 3});
  ok('27. under a cap, a clone lost uses up its Advanced item and not its Prototype one, in the host\'s battle as in the owner\'s stock', keys.length == 2 && ua[pro] == 2 && ua[adv] == 2 && !ub[pro] && ub[adv] == 2 && b[pro] == 3 && late.out === true && late.suit.w.carbine.dmg > G.derive(FIT).w.carbine.dmg, {keys, ua, ub, late: late.out}) }

/* (Part D10, item 3) a slow computer's page says nothing for many seconds while it opens the battle: nobody is given up for lost for that */
{ const M = world(), tr = M.plug(2), h = M.host({tr}); M.go(0.3); const a = M.join('Ann'), b = M.join('Bo', {slow: true}); M.go(1); a.ready(true); b.ready(true); M.go(0.5); const S = B.make(h.start(BR)); h.begin(S); M.go(0.1);
  M.stop(b, b.tr0, 25); const kept = !b.ended && h.list().length == 3 && !!b.brief; b.N = b.play(Rm.options(b.brief)); M.go(26); const u = b.N.id && S.units.find(q => q.id == b.N.id);
  ok('28. a guest whose page stops for 25 s while it opens the battle keeps their place, and fights in it', kept && !b.ended && u && u.name == 'Bo' && !u.bot && b.N.me && h.list().length == 3, {kept, ended: b.ended, u: u && [u.name, u.bot], n: h.list().length});
  M.stop(b, b.tr0, 11); M.go(0.5); ok('29. ...but once it has played on, ten seconds without a word are ten seconds: a bot has the place', b.ended && b.ended.why == 'blost' && u && u.bot && h.list().length == 2, {ended: b.ended, bot: u && u.bot}); }
{ const M = world(), tr = M.plug(2), h = M.host({tr}); M.go(0.3); const a = M.join('Ann'), b = M.join('Bo'); M.go(1); a.ready(true); b.ready(true); M.go(0.5); const o = h.start(BR);
  M.stop(h, tr, 14); const there = !a.ended && !b.ended && h.list().length == 3; const S = B.make(o); h.begin(S); M.stop(h, tr, 14); M.go(3);
  ok('30. the host\'s page stopped before the battle is made and again as it is first drawn: every guest waits, none is let go, and they fight', there && [a, b].every(x => !x.ended && x.N && x.N.me && !S.units.find(q => q.id == x.N.id).bot) && h.list().length == 3, {there, a: a.ended, b: b.ended, n: h.list().length});
  h.asleep = true; tr.box = []; M.go(11); ok('31. ...and a host who says nothing for ten seconds later on is lost', [a, b].every(x => x.ended && x.ended.why == 'blost'), [a.ended, b.ended]) }
console.log(P + ' passed, ' + X + ' failed'); process.exit(X ? 1 : 0);
})();
