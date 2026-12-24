/* Flashpoint 0.36.0 (docs/plan-flashpoint-stage-d.md Part D1): a battle of many players, in node: one seat as the one player was,
   sixteen people at once, people coming and going in every mode, the leaders, each one's own stock and slip, and what a seat may
   ask of a mode.     node tests/flashpoint_seats_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www/flashpoint');
const B = require(W + '/fp-battle.js'), G = require(W + '/fp-gear.js'), St = require(W + '/fp-strike.js');
let P = 0, X = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { X++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } };
const suit = f => G.derive(G.stockFit(f || 'medium-assault')), rnd = JSON.stringify, round = o => JSON.parse(rnd(o, (k, v) => typeof v == 'number' ? Math.round(v * 1e3) / 1e3 : v));
const MODES = {koth: {}, orbit: {orbit: {c: 0.2, level: 0.3}}, tdm: {mode: 'tdm', field: 'shafts'}, bulwark: {mode: 'bulwark', field: 'corewatch', npc: 3, quick: true}, dread: {mode: 'dread', field: 'hollow', attack: true}, defend: {mode: 'dread', field: 'harbour', attack: false}, raid: {mode: 'raid', field: 'colonyport', raiders: 2}, points: {mode: 'raid', field: 'colonyport', raiders: 4}};
/* someone's hands, from a number: walking, turning, firing, all of it */
const hands = (k, i) => { const a = i / 30 + k * 1.7, j = i + k * 37; return {yaw: (k % 2 ? 0 : Math.PI) + Math.sin(a / 3) * 1.2, pitch: Math.sin(a) * 0.1, mz: Math.sin(a / 7) > -0.5 ? 1 : 0, mx: Math.sin(a / 2), sprint: j % 300 < 100, crouch: j % 400 > 350, jump: j % 170 == 0, fire: j % 60 < 35, ads: j % 200 < 80, reload: j % 500 == 0, swap: j % 640 == 0, nade: j % 700 == 5, bash: j % 350 == 9, use: j % 450 < 120, giveUp: j % 900 < 200, spawn: j % 2000 < 1000 ? 'relay' : 'pod'} };
const sane = S => S.units.filter(u => !u.rift).every(u => [u.x, u.y, u.z, u.yaw, u.pitch, u.hp, u.sh, u.vx, u.vz].every(Number.isFinite) && u.suit && u.suit.w[u.weapon] && u.ammo[u.weapon]);
const twice = S => { const t = S.units.map(u => u.id); return new Set(t).size != t.length };

/* one seat is the one player */
for (const [n, o] of Object.entries(MODES)) { const mine = () => ({suit: suit(), suitStd: suit(), clones: 2, fit: 0, refit: () => ({suit: suit(), out: false}), fitting: G.stockFit('medium-assault')});
	/* (one after the other: a road's field holds the one battle's convoy) */
	const play = (opts, seat) => { const S = B.make(Object.assign({seed: 5, g: 0.9, names: B.NAMES}, o, opts)), E = []; let l = 0; for (let i = 0; i < 30 * 60; i++) { const I = hands(0, i); B.step(S, seat ? {A1: I} : I); for (const e of S.events) if (e.n > l) { l = e.n; E.push(rnd(round(e))) } } return {S, E} };
	const {S: a, E: ea} = play(mine(), false), {S: b, E: eb} = play({seats: {A1: mine()}, me: 'A1'}, true), at = ea.findIndex((e, i) => e != eb[i]), la = ea.length, bad = at >= 0 || ea.length != eb.length ? [at, ea[at], eb[at]] : null; 	const end = S => rnd(round([S.units.map(u => [u.id, u.x, u.z, u.hp, u.state, u.pts, u.name]), S.score, S.hull, B.player(S).id]));
	ok('1. ' + n + ': one seat plays the same battle as the one player did (60 s, ' + la + ' events)', !bad && la > 50 && end(a) == end(b), bad) }

/* sixteen people */
for (const n of ['koth', 'tdm', 'dread']) { const seats = {}; for (const s of 'AB') for (let i = 0; i < 8; i++) seats[s + i] = {name: 'P' + s + i, suit: suit(i % 3 == 0 ? 'heavy-assault' : i % 3 == 1 ? 'light-scout' : 'medium-assault'), build: 'balanced'};
	const S = B.make(Object.assign({seed: 9}, MODES[n], {seats, me: 'B2'})); let moved = 0, t0 = process.hrtime.bigint(); const at = S.units.map(u => [u.x, u.z]);
	for (let i = 0; i < 30 * 120 && !S.over; i++) { const I = {}; S.units.forEach((u, k) => { I[u.id] = hands(k, i) }); B.step(S, I) } moved = S.units.filter((u, k) => Math.hypot(u.x - at[k][0], u.z - at[k][1]) > 5).length;
	const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 3600, shot = new Set(S.units.filter(u => u.firedAt > 0).map(u => u.id)).size;
	ok('2. ' + n + ': sixteen people for two minutes, no bot among them: each moves and fires by their own controls (' + ms.toFixed(2) + ' ms a step)', S.units.every(u => !u.bot && u.name == 'P' + u.id) && moved >= 14 && shot == 16 && sane(S) && B.player(S).id == 'B2' && ms < 10, {moved, shot, ms, sane: sane(S)}) }

/* controls stay their own */
{ const S = B.make({seed: 2, seats: {A1: {name: 'One'}, A2: {name: 'Two'}, B4: {name: 'Three'}}}), p = id => S.units.find(u => u.id == id), w = [p('A1'), p('A2'), p('B4')].map(u => [u.x, u.z]);
  for (let i = 0; i < 60; i++) B.step(S, {A2: {yaw: 1, pitch: 0, mz: 1}, A5: {yaw: 0, pitch: 0, mz: 1, fire: true}, A9: {fire: true}}); const d = (u, k) => Math.hypot(u.x - w[k][0], u.z - w[k][1]);
  ok('3. a person nothing is heard from stands still, facing as they were; controls for a bot\'s place or for nobody do nothing', d(p('A1'), 0) < 0.8 && d(p('A2'), 1) > 4 && d(p('B4'), 2) < 0.8 && Number.isFinite(p('A1').yaw) && p('A5').bot && B.player(S) === null, [d(p('A1'), 0), d(p('A2'), 1), d(p('B4'), 2)]) }

/* coming and going, in every mode */
for (const [n, o] of Object.entries(MODES)) { const S = B.make(Object.assign({seed: 7}, o, {seats: {A1: {name: 'Host', suit: suit()}}, me: 'A1'})), solo = !!(S.bw || S.raid), log = []; let k = 0, err = null;
	try { for (let i = 0; i < 30 * 240 && !S.over; i++) {
		if (i % 400 == 100) { const side = solo || k % 2 == 0 ? 'A' : 'B', id = B.vacant(S, side); if (id && B.join(S, id, {name: 'G' + k, suit: suit(k % 2 ? 'heavy-assault' : 'light-scout'), clones: 9, suitStd: suit()})) log.push([S.t, 'join', id, S.units.find(u => u.id == id).state]); k++ }
		if (i % 900 == 890) { const g = B.people(S).filter(u => u.id != 'A1')[0]; if (g) { const r = B.leave(S, g.id); log.push([S.t, 'leave', g.id, r && r.name]) } }
		const I = {}; B.people(S).forEach((u, q) => { I[u.id] = hands(q, i) }); B.step(S, I); if (!sane(S) || twice(S)) throw new Error('at ' + S.t.toFixed(1)) } } catch (e) { err = String(e.stack || e).slice(0, 300) }
	const J = log.filter(l => l[1] == 'join'), L = log.filter(l => l[1] == 'leave');
	ok('4. ' + n + ': people come (' + J.length + ') and go (' + L.length + ') over ' + Math.round(S.t) + ' s, and the battle goes on', !err && J.length >= 3 && L.length >= 2 && L.every(l => l[3]) && B.people(S).length == S.seats.length, {err, log}) }

/* joining: at the next clone, or after JOIN seconds; leaving and coming back */
{ const S = B.make({seed: 4, seats: {A1: {name: 'Host'}}}), u = S.units.find(x => x.id == 'A3'), was = u.name; B.join(S, 'A3', {name: 'Late', suit: suit('heavy-assault'), clones: 1, suitStd: suit()});
  const again = B.join(S, 'A3', {name: 'Other'}), mine = B.join(S, 'A1', {name: 'Other'}), odd = B.join(S, 'C9', {}) || B.join(S, 'A33', {}); B.step(S, {}); const still = u.bot; let n = 0; while (u.bot && n++ < 30 * 40) B.step(S, {});
  ok('5. a place asked for is had at the bot\'s next clone, ' + B.JOIN + ' s on at the latest; not one a person has, one already asked for, nor one there isn\'t', still && !u.bot && u.name == 'Late' && S.t < B.JOIN + 12 && u.suit.size == 'heavy' && !again && !mine && !odd && u.state != 'dead', {t: S.t, name: u.name, state: u.state});
  u.pts.kills = 4; u.lost = 1; u.lostBy = {0: 1}; const at = [u.x, u.z, u.side], r = B.leave(S, 'A3'); B.step(S, {});
  ok('6. gone: a bot stands where they stood, under its own name and with no score of theirs; what was theirs is given back', u.bot && u.name == was && u.pts.kills == 0 && r.name == 'Late' && r.pts.kills == 4 && r.lost == 1 && Math.hypot(u.x - at[0], u.z - at[1]) < 1 && B.leave(S, 'A3') === null && B.leave(S, 'A5') === null, r);
  B.join(S, 'A3', {name: 'Late', suit: suit(), kept: r}); n = 0; while (u.bot && n++ < 30 * 40) B.step(S, {});
  ok('7. ...and theirs again when they come back', !u.bot && u.pts.kills == 4 && u.lost >= 1 && u.lostBy[0] == 1 && r.pts !== u.pts, [u.pts, u.lost]);
  const slip = ['A1', 'A3'].map(id => { S.winner = 'A'; S.how = 'sunk'; S.over = S.t; return B.paySlip(S, 'A', id, {base: 1000, rate: 1, code: 'X'}, 'pilot') }); ok('8. a pay slip for each', slip[1].pts == 40 && slip[1].su > slip[0].su, slip) }
{ const f = G.stockFit('medium-assault'), S = B.make({seed: 4, seats: {A1: {name: 'H'}, B1: {name: 'Needle', suit: G.derive(G.put(f, 'mount.medium', {id: 'needle', tier: 'cb'}))}}}), u = S.units.find(x => x.id == 'B1'); B.step(S, {}); const had = Object.keys(u.suit.w); B.leave(S, 'B1'); let e = null; try { for (let i = 0; i < 1800; i++) B.step(S, {}) } catch (x) { e = String(x.stack).slice(0, 200) }
  ok('9. gone with a weapon no bot can use: the bot has its own at once', had.includes('needle') && !u.suit.w.needle && !e && sane(S), {had, now: Object.keys(u.suit.w), e}) }
{ let a = 0, b = 0; const mk = (i, l) => { a++; return {suit: suit(), out: false} }, S = B.make({seed: 6, seats: {A1: {refit: mk, suit: suit()}, B1: {refit: () => { b++; return {suit: suit('heavy-assault'), out: true} }, suit: suit()}}}); for (const id of ['A1', 'B1']) { const u = S.units.find(x => x.id == id); u.state = 'dead'; u.respawn = 0.5; u.pts.deaths++ } for (let i = 0; i < 30; i++) B.step(S, {});
  const B1 = S.units.find(u => u.id == 'B1'), A1 = S.units.find(u => u.id == 'A1'); ok('10. each one\'s next clone comes from their own fittings and stock', a == 1 && b == 1 && B1.suit.size == 'heavy' && A1.suit.size == 'medium', {a, b, d: [A1.pts.deaths, B1.pts.deaths]}) }

/* the leaders */
{ const S = B.make({seed: 3, orbit: {c: 0, level: 0}, seats: {A4: {name: 'First'}, A2: {name: 'Second'}, B5: {name: 'Their'}}}), id = s => { const l = St.leader(S, s); return l && l.id };
  const first = [id('A'), id('B')]; for (let i = 0; i < 30 * 5; i++) B.step(S, {}); const p = i => S.units.find(u => u.id == i);
  for (const k of ['A', 'B']) for (const c of ['strike', 'drop']) S.calls[k][c] = 1; const near = u => ({x: u.x, z: u.z});
  B.step(S, {A2: {yaw: 0, pitch: 0, call: Object.assign({kind: 'drop'}, near(p('A2')))}}); const no = S.calls.drops.length; B.step(S, {A4: {yaw: 0, pitch: 0, call: Object.assign({kind: 'drop'}, near(p('A4')))}, B5: {yaw: 0, pitch: 0, call: Object.assign({kind: 'strike'}, near(p('B5')))}});
  const did = [S.calls.drops.length, S.calls.strikes.length, S.calls.strikes[0] && S.calls.strikes[0].side]; B.leave(S, 'A4'); const next = id('A'); B.leave(S, 'A2'); const bot = St.leader(S, 'A');
  ok('11. each side is led by the first of its people, who alone calls strikes and drops, on side B too; then the next; then a bot', first.join() == 'A4,B5' && no == 0 && did[0] == 1 && did[1] == 1 && did[2] == 'B' && next == 'A2' && bot && bot.bot, {first, no, did, next}) }

/* what a seat may ask of a mode */
{ const S = B.make(Object.assign({seed: 5}, MODES.bulwark, {quick: false, seats: {A2: {name: 'A', fitting: G.stockFit('medium-support')}, A4: {name: 'B', fitting: G.stockFit('medium-assault')}}})), u = S.units.find(x => x.id == 'A2'), v = S.units.find(x => x.id == 'A4'), Q = S.F.QM;
  const n = [S.units.length, S.bw.players, S.bw.npc]; B.step(S, {}); u.res = v.res = 5000; const o = B.Bw.offers(u).find(x => x.slot != 'sentry'); u.x = Q.x; u.z = Q.z - 20; const far = B.order(S, u, {k: 'buy', slot: o.slot}); u.z = Q.z - 1.5;
  const bad = [{k: 'buy', slot: 'core.constructor'}, {k: 'buy', slot: '__proto__'}, {k: 'buy', slot: 7}, {k: 'buy'}, {k: 'mend', id: 'nothing'}, {k: 'fly'}, null, 5, {}].map(q => B.order(S, u, q)), was = u.res; B.step(S, {A2: {yaw: 0, pitch: 0, orders: [{k: 'buy', slot: o.slot}, {k: 'buy', slot: 'sentry'}]}});
  ok('12. Bulwark: two people and three of Core Security\'s; at the quartermaster a purchase counts for whoever asks, not from afar, nor for what is not offered', n.join() == '5,2,3' && far === false && bad.every(x => !x) && u.res == was - o.cost - B.Bw.SENTRY.cost[0] && v.res == 5000, {n, far, bad, res: [was, u.res]});
  B.step(S, {A2: {yaw: 0, pitch: 0, orders: [{k: 'ready'}]}}); for (let i = 0; i < 90; i++) B.step(S, {}); const wait = S.bw.phase; B.step(S, {A4: {yaw: 0, pitch: 0, orders: [{k: 'ready'}]}}); for (let i = 0; i < 5; i++) B.step(S, {});
  ok('13. ...the wave comes early when all the people are ready, not when one is', wait == 'break' && S.bw.phase == 'wave', [wait, S.bw.phase]);
  const sq = S.bw.squad; B.join(S, 'A5', {name: 'C'}); for (let i = 0; i < 60; i++) B.step(S, {}); const w = S.units.find(x => x.id == 'A5'), mid = S.bw.squad; S.bw.phase = 'break'; S.bw.breakT = 0; B.step(S, {});
  ok('14. ...a third joins in a place nobody stood in; the waves grow from the next one', w && !w.bot && w.state == 'alive' && !w.npc && mid == sq && S.bw.players == 3 && S.bw.squad == sq + 1, {st: w && w.state, sq, mid, now: S.bw.squad});
  ok('15. ...no place on the Riftborn\'s side, nor a seventh', !B.free(S, 'B0') && !B.free(S, 'A6') && B.vacant(S, 'B') === null) }
console.log(P + ' passed, ' + X + ' failed'); process.exit(X ? 1 : 0);
