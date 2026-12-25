/* Rifthelm 0.9.117: the cruisebreaker's contest and the breaker safety between a wing's pilots (wingcruise.js, cruisers.js;
   docs/plan-rifthelm-cruise.md, Part 7, items 28a, 37 and 39), in node: what is asked and refused, the safety's four cases, the
   noses, a contest as it travels, where each comes out, and contests with each ending in rooms of two and of four over the
   relay's own protocol (net.js pipe() and tools/duel-relay's Lobby).
     node tests/rifthelm_wingcontest_t.js */
const path = require('path'), TOP = path.join(__dirname, '..'), req = n => require(path.join(TOP, 'apps/rudolf-rifthelm/www', n));
const Wz = req('wingcruise.js'), Wg = req('wing.js'), Ne = req('net.js'), K = req('cruisers.js'), S = req('ships.js'), O = req('outfit.js'), Sc = req('scene.js'), Fa = req('factions.js'), Fl = req('flight.js'), St = req('settings.js');
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const wait = ms => new Promise(r => setTimeout(r, ms)), J = x => JSON.parse(JSON.stringify(x)), D = (a, b) => Math.hypot(...a.map((x, i) => x - b[i])), RAD = Math.PI / 180;
const ship = (seat, x, more) => Object.assign({id: 'w' + seat, member: seat, p: [1e10 + x, 0, 0], f: [1, 0, 0], v: 2e7, size: 'M', turn: 0.25, breaker: null}, more), C1 = {size: 1, grade: 'C'};
(async () => {
	/* ---- asking ---- */
	const a0 = J(Wz.packAsk({n: 3, on: 'w1', breaker: C1})), badA = m => Wz.askIn(Object.assign(J(a0), m)) === null;
	ok('1. an asking travels whole; refused: no count, no ship, a module of no such size or grade', Wz.askIn(a0).on == 'w1' && Wz.askIn(a0).breaker.grade == 'C' && badA({n: 0}) && badA({n: 1.5}) && badA({on: ''}) && badA({on: 'x'.repeat(41)}) && badA({b: [4, 'A']}) && badA({b: [1, 'S']}) && badA({b: null}) && [null, 5, 'x', []].every(x => Wz.askIn(x) === null));
	const slots = O.layout(S.ships().find(x => x.id == 'corsair')).internal, may = (att, def, o, w) => Wz.mayHold(ship(1, 0, Object.assign({breaker: C1}, att)), ship(2, 8e7, def), w || {bodies: []}, Object.assign({pilots: true, offA: true, offD: true, slots, rest: 0}, o));
	ok('2. between two pilots only both safeties off let it start; with either on, it says whose', may() === null && may({}, {}, {offA: false}) == 'mine' && may({}, {}, {offD: false}) == 'theirs' && may({}, {}, {offA: false, offD: false}) == 'mine');
	ok('3. it changes nothing about the computer\'s ships', may({}, {member: undefined}, {pilots: false, offA: false, offD: false}) === null);
	const no = {range: may({}, {p: [1e10 + 8 * 1.2 * 2e7, 0, 0]}), speed: may({}, {v: 2.4e7}), size: may({}, {size: 'L'}), line: may({}, {}, {}, {bodies: [{p: [1e10 + 4e7, 0, 0], r: 1e6}]}), nose: may({}, {p: [1e10, 8e7, 0]}), busy: may({}, {X: {}}), busy2: may({X: {}}, {}), rest: may({}, {}, {rest: 9}), fit: may({breaker: {size: 3, grade: 'A'}}, {}, {slots: [2, 1]}), none: Wz.mayHold(ship(1, 0), null, {}, {})};
	ok('4. the keeper refuses one out of range, too fast, too big, behind a world, off the nose, in a contest already, whose module rests, or with a module its hull could not carry', Object.entries(no).every(([k, v]) => v == k.replace('2', '')), no);
	ok('5. what a ship has moved while the asking came is allowed for, and no more', may({}, {p: [1e10 + 8 * 1.1 * 2e7, 0, 0]}) === null && may({}, {v: 2e7 * 1.1 * 1.05}) === null);
	ok('6. a pilot\'s safety is on unless their message says off; Settings start with it on, keep it off, and an old save has it on', Wz.offIn({so: 1}) && [{}, {so: 0}, {so: true}, {so: '1'}, null].every(m => !Wz.offIn(m)) && St.sanitise({}).wing.safety === true && St.sanitise({wing: {safety: false}}).wing.safety === false && St.sanitise({wing: {safety: 0}}).wing.safety === true && St.sanitise(null).wing.safety === true);

	/* ---- noses ---- */
	const s0 = J(Wz.packSteer({id: '0:1', f: [0, 1, 0], yields: true}));
	ok('7. a pilot\'s part travels; refused: no contest, no direction', Wz.steerIn(s0).yields && !Wz.steerIn(s0).lets && Wz.steerIn(s0).id == '0:1' && [{x: ''}, {x: 5}, {f: [0, 0, 0]}, {f: [9, 0, 0]}, {f: 'up'}].every(m => Wz.steerIn(Object.assign(J(s0), m)) === null) && Wz.steerIn(null) === null);
	const rates = Fl.create(S.ships().find(x => x.id == 'corsair'), {p: [0, 0, 0]}).spec.rates, t = Wz.turnOf(rates); let f = [1, 0, 0], most = 0; for (let i = 0; i < 60; i++) { const g = Wz.steerTo(f, [-1, 0.001, 0].map(x => x / Math.hypot(1, 0.001)), t, 1 / 60); most = Math.max(most, K.angle(f, g) * 60); f = g }
	ok('8. a nose said to have swung right round goes round no faster than its hull can', t > 0.3 && t < 0.6 && most <= t * 1.001 && K.angle([1, 0, 0], f) <= t * 1.001 && K.angle([1, 0, 0], f) > t * 0.9 && Wz.steerTo([1, 0, 0], [1, 0, 0], t, 1).join() == '1,0,0', {most, t});

	/* ---- a contest as it travels ---- */
	const att = ship(1, 0, {breaker: C1}), def = ship(2, 8e7), id = c => c.id, X = K.begin(K.make({ports: 0}, 'x'), att, def, {}); X.id = '0:7';
	const c0 = J(Wz.packContest(X, id)), u0 = Wz.unpackContest(c0), badC = m => Wz.unpackContest(Object.assign(J(c0), m)) === null;
	ok('9. a contest travels whole; refused: a mark past its ends, a time past the longest, no line, no place, too fast, one ship twice, an ending there is none of', u0 && u0.att == 'w1' && u0.def == 'w2' && u0.how === null && badC({m: 1.1}) && badC({m: NaN}) && badC({t: 40}) && badC({t: -1}) && badC({b: [0, 0, 0]}) && badC({p: [1e14, 0, 0]}) && badC({v: 1e12}) && badC({g: -1}) && badC({d: 'w1'}) && badC({fa: null}) && badC({o: 'won'}) && badC({o: 'forced'}) && badC({x: ''}) && Wz.unpackContest(null) === null);
	const D0 = K.finish(K.make({ports: 0}, 'y'), X, 'forced'), e0 = Wz.unpackContest(J(Wz.packEnd(X, id, 'forced', D0, 400)));
	ok('10. its end: how, and where each comes out, 3 to 5 km apart; without control for no longer than the rule\'s own longest', e0.how == 'forced' && D(e0.pa, e0.pd) > 2990 && D(e0.pa, e0.pd) < 5010 && D(e0.pd, def.p) < 2 && e0.secs == 5 && Wz.unpackContest(Object.assign(J(Wz.packEnd(X, id, 'forced', D0, 4)), {s: 'x'})).secs == 3);
	ok('11. you come out where the keeper says if the contest could have put you there; else where you are', D(Wz.placeIn(e0.pa, att.p, e0), e0.pa) == 0 && D(Wz.placeIn([5e12, 0, 0], att.p, e0), att.p) == 0 && D(Wz.placeIn(null, att.p, e0), att.p) == 0);
	const u12 = (a, d) => ({att: a, def: d}), ask = {on: 'w0'}, cz = {on: 'cz5'};
	ok('12. whatever a pilot\'s game is told, it has no part in a contest with a wing mate while its own safety is on, nor in one it did not ask for', Wz.mine(u12('w0', 'w1'), 'w1', null, false) === null && Wz.mine(u12('w0', 'w1'), 'w1', null, true) == 'def' && Wz.mine(u12('w1', 'w0'), 'w1', ask, false) === null && Wz.mine(u12('w1', 'w0'), 'w1', ask, true) == 'att' && Wz.mine(u12('w1', 'w0'), 'w1', null, true) === null && Wz.mine(u12('w1', 'w2'), 'w1', ask, true) === null && Wz.mine(u12('w1', 'cz5'), 'w1', cz, false) == 'att' && Wz.mine(u12('cz5', 'w1'), 'w1', null, true) === null && Wz.mine(u12('w0', 'w2'), 'w1', ask, true) === null);

	/* ---- who is where after ---- */
	const end = (A, B, how) => { const C = K.make({ports: 0}, 'z'), Y = K.begin(C, A, B, {}), E = K.finish(C, Y, how); return {E, A, B, side: k => (E.ships.find(q => q.side == k) || {}).p, d: E.ships.length == 2 ? D(E.ships[0].p, E.ships[1].p) : null} };
	const npc = x => ({id: 'c9', role: 'trader', p: [1e10 + x, 0, 0], f: [1, 0, 0], v: 2e7, size: 'M', turn: 0.2}), me = x => Object.assign(ship(0, x), {me: true, member: undefined, id: 'me'});
	const w1 = end(ship(1, 0, {breaker: C1}), ship(2, 8e7), 'yield'), w2 = end(ship(1, 0, {breaker: C1}), npc(8e7), 'forced'), w3 = end(Object.assign(me(0), {breaker: C1}), ship(2, 8e7), 'forced'), w4 = end(ship(1, 0, {breaker: C1}), me(8e7), 'yield'), w5 = end(ship(1, 0, {breaker: C1}), me(8e7), 'escape');
	ok('13. both out in one place: by the defender\'s, when it is a pilot; else by the attacker\'s. A pilot leaves cruise in their own game, so none is taken away here; the computer\'s ship is', [w1, w2, w3, w4].every(w => w.d > 2990 && w.d < 5010) && D(w1.side('def'), w1.B.p) == 0 && D(w2.side('att'), w2.A.p) == 0 && D(w3.side('def'), w3.B.p) == 0 && D(w4.side('def'), w4.B.p) == 0 && !w1.A.gone && !w1.B.gone && w2.B.gone && !w2.A.gone && w5.E.ships.length == 1 && w5.E.ships[0].side == 'att' && !w5.A.gone && !w5.A.X && !w5.B.X);
	{ const A = ship(1, 0, {breaker: C1}), B = npc(8e7), C = K.make({ports: 0}, 'q'), Y = K.begin(C, A, B, {}); K.release(Y); const g = [Y.over, A.X, B.X, B.state]; C.first = false; C.next = 1e9; K.step(C, 0.1, {bodies: [], places: [], limit: () => 5e7}, null, {count: 0}); ok('14. one of the two gone, the other is let go, with no drop and no ending', g[0] == 'gone' && !g[1] && !g[2] && g[3] == 'go' && !C.contests.length && !C.drops.length, g) }
	{ const C = K.make({ports: 0}, 'e'), A = ship(1, 0, {breaker: C1, steer: () => {}}), B = npc(8e7); C.first = false; C.next = 1e9; const Y = K.begin(C, A, B, {}); const ev = K.step(C, 1 / 60, {bodies: [], places: [], limit: () => 5e7}, null, {count: 0, ends: () => true}); ok('15. too near a world, a pilot\'s contest ends for both, clean, as your own does', ev.some(e => e.k == 'end' && e.how == 'yield') && !Y.drop.ships[0].thrown) }
	{ const sc = Sc.build(Fa.majors()[0].star, {day: 200}), b = sc.bodies.find(q => q.kind == 'planet'), sun = sc.bodies[0], at = (q, r) => [q.pos[0], q.pos[1], q.pos[2] + r]; ok('16. where cruise throws a ship out: by a world, by the star; not in the open', Sc.cruiseEnds(sc, at(b, b.radius * 1.01)) && Sc.cruiseEnds(sc, at(sun, sun.radius * 2.5)) && !Sc.cruiseEnds(sc, at(b, b.radius * 40)), b && b.name) }
	/* the most it ever carries */
	const cond = {shield: 10, hull: 20, dead: false}, q0 = Sc.lookRotation([1, 0, 0], [0, 0, 1]), o = [1.2e12, -3e11, 5e11], n1 = {id: 'cz5c3', p: o, f: [0.12345, 0.98765, 0.1], v: 4e9, full: {ship: 'mule', role: 'trader', faction: 'x', name: 'X Mule', wanted: {code: 'NYA', amount: 5}}}, wk = {wid: 'cz123c4:12345', ship: 'cz123c4', p: o, f: [1, 0, 0], role: 'trader', left: 120, star: {id: '1.2.3', at: [100.123, 200.456, 3], name: 'A long star name'}}, pos = {p: o, v: [1, 2, 3], q: q0, w: [0, 0, 0]};
	const big = Wg.fit({k: 'st', n: 1, star: 's', day: 1, o, ps: Array.from({length: 4}, (_, i) => Wg.packMember(i, pos, o, {o, model: 'kestrel', name: 'A pilot of a long name', cs: cond})), np: Array.from({length: 20}, (_, i) => Wg.packNpc({id: 'n' + i, s: pos, cs: cond, ship: {id: 'kestrel'}, role: 'pirate', faction: 'reavers', name: 'Reaver Kestrel'}, o, true, true)), sh: [], cr: Wz.pack({ships: Array(14).fill(n1), drops: [], wakes: Array(12).fill(wk)}), ct: Array(4).fill(Wz.packEnd(X, () => 'cz123c4', 'forced', D0, 4))});
	ok('17. with four contests besides all of cruise, the state still fits the relay\'s limit, none of them dropped', big && Ne.bytes(JSON.stringify(big)) <= Wg.WING.max && big.ct.length == 4 && big.cr.s.length == 14, big && Ne.bytes(JSON.stringify(big)));

	/* ---- rooms, over the relay's protocol ---- */
	const {Lobby} = await import(path.join(TOP, 'tools/duel-relay/protocol.mjs'));
	/* a pilot's game, as far as this goes: their nose, their safety, the contest they are in; the host's decides. Its time is its own (T) */
	const T = {t: 0}, dt = 1 / 30, world = {bodies: [], places: [], limit: () => 5e7};
	function game(L, opt, x) {
		const [a, b] = Ne.pipe(0); let cl = null; b.onopen = () => { cl = L.connect({send: t => b.send(JSON.parse(t)), close: () => b.close()}) }; b.onmessage = m => L.message(cl, JSON.stringify(m)); b.onclose = () => cl && L.closed(cl);
		const Q = Object.assign({seat: 0, off: false, X: null, ask: null, aims: null, ended: null, others: [], diff: 0, overs: [], tries: 0}, x); Q.N = Ne.room(a, Object.assign({ver: '1'}, opt)); Q.host = opt.want == 'host';
		if (Q.host) { Q.C = K.make({ports: 0}, 'room'); Q.C.first = false; Q.C.next = 1e9; Q.far = new Map(); Q.offs = new Map(); Q.n = 0 }
		const idOf = c => c.id;
		Q.start = () => {   /* (the host: what is asked) */
			for (const [seat, k] of Q.asks || []) { const A = Q.far.get('w' + seat), B = k.on == 'w0' ? Q.me : Q.far.get(k.on); if (!A || !B) continue; A.breaker = k.breaker; Q.tries++; const no = Wz.mayHold(A, B, world, {pilots: true, offA: !!Q.offs.get(seat), offD: B == Q.me ? Q.off : !!Q.offs.get(B.member), slots: [2, 1], rest: 0}); Q.last = no; if (no) continue; const Y = K.begin(Q.C, A, B, {}); Y.id = '0:' + ++Q.n; if (B == Q.me) { Q.me.steer = null } } Q.asks = null };
		Q.N.on('ready', id => { Q.seat = id }).on('msg', (m, f) => {
			if (Q.host && m.k == 'in') { const c = Q.far.get('w' + f) || ship(f, f * 5e7); if (!Q.far.has(c.id)) { Q.far.set(c.id, c); c.aim = c.f; c.steer = d => { c.f = Wz.steerTo(c.f, c.aim, 0.6, d) } } Q.offs.set(f, Wz.offIn(m)); const s = Wz.steerIn(m.cs), k = Wz.askIn(m.cb); if (s && c.X && c.X.id == s.id) { c.aim = s.f; if (c.X.att == c) c.lets = s.lets; else c.yields = s.yields } if (k) (Q.asks = Q.asks || []).push([f, k]) }
			if (!Q.host && m.k == 'st') for (const y of m.ct || []) { const u = Wz.unpackContest(y); if (!u) continue; const me = 'w' + Q.seat; if (u.att != me && u.def != me) { Q.others.push(u); continue }
				if (Q.X && Q.X.id == u.id) { if (u.how) { Q.ended = {how: u.how, p: K.ENDINGS[u.how][Q.X.mine] ? Wz.placeIn(Q.X.mine == 'att' ? u.pa : u.pd, Q.me.p, u) : null, thrown: K.ENDINGS[u.how].thrown, other: Q.X.mine == 'att' ? u.pd : u.pa}; Q.X = null; Q.me.X = null } else { Q.X.net = u; Q.X.at = T.t; Q.X.o.aim = Q.X.mine == 'att' ? u.fd : u.fa } continue }
				if (Q.X || u.how || Q.ended) continue; const part = Wz.mine(u, me, Q.ask, Q.off); if (!part) { Q.refused = true; continue }
				const oth = ship(9, 0), A = part == 'att' ? Q.me : oth, B = part == 'att' ? oth : Q.me; oth.p = part == 'att' ? u.p : K.contest && u.p.map((v, i) => v - u.b[i] * u.d0); if (part == 'def') Q.me.p = u.p.slice(); A.p = u.p.map((v, i) => v - u.b[i] * u.d0); oth.f = part == 'att' ? u.fd : u.fa; oth.aim = oth.f; Q.X = Object.assign(K.contest(A, B, u.id), {id: u.id, att: A, def: B, mine: part, net: u, at: T.t, m: u.m, b: u.b, d0: u.d0, v: u.v, o: oth}); Q.ask = null }
		});
		Q.step = () => {
			const X = Q.host ? Q.me.X : Q.X; if (X && Q.fly) { const want = Q.fly(X, Q); if (want) Q.me.f = K.turnTo(Q.me.f, want, 0.6 * dt) }
			if (!Q.host) { if (Q.X) { const Y = Q.X; Y.o.f = Wz.steerTo(Y.o.f, Y.o.aim, 0.6, dt); K.together(Y, dt, null); Y.t += dt; K.sway(Y, Y.att.f, Y.def.f, dt); Y.m = Math.max(-1, Math.min(1, Y.m + (Y.held ? Y.k : -1) * dt / 8)); Wz.follow(Y, Y.net, T.t - Y.at, dt) } return }
			Q.start(); const mine = Q.me.X; if (mine) { mine.mine = null; if (!Q.me.steer) Q.me.steer = () => {} }
			for (const e of K.step(Q.C, dt, world, null, {count: 0})) if (e.k == 'end') { Q.overs.push({m: Wz.packEnd(e.X, idOf, e.how, e.X.drop, 4), until: T.t + 2}); Q.ended = {how: e.how, X: e.X} }
		};
		Q.tell = () => {
			if (!Q.host) return Q.N.send(Object.assign({k: 'in', n: 1}, Q.off ? {so: 1} : {}, Q.ask ? {cb: Wz.packAsk(Q.ask)} : {}, Q.X ? {cs: Wz.packSteer({id: Q.X.id, f: Q.me.f, yields: Q.X.yields, lets: Q.X.lets})} : {}));
			Q.overs = Q.overs.filter(x => T.t < x.until); const L2 = (Q.C.contests || []).filter(Y => !Y.over); Q.N.send({k: 'st', n: 1, ct: [...Q.overs.map(x => x.m), ...L2.map(Y => Wz.packContest(Y, idOf))]});
		};
		return Q;
	}
	const run = async (Gs, secs, each) => { for (let i = 0; i < secs / dt; i++) { T.t += dt; for (const q of Gs) q.step(); for (const q of Gs) if (q.host ? i % 2 == 0 : true) q.tell(); await wait(0); await wait(0); if (each && each(i)) break } await wait(5) };
	const hold = X => X.b, away = X => K.spin(X.b, [0, 0, 1], 0.6), still = () => null;
	const make = async n => { const L = new Lobby({now: () => T.t}), A = game(L, {want: 'host', size: 4}, {off: true}); A.me = Object.assign(ship(0, 0), {id: 'w0'}); await wait(15); const Gs = [A]; for (let i = 1; i < n; i++) { const g = game(L, {want: 'join', code: A.N.code, pilot: {}}, {off: true}); await wait(15); g.me = ship(g.seat, g.seat * 5e7); Gs.push(g) } await run(Gs, 0.2); return Gs };
	const over = Gs => () => Gs.slice(1).some(g => g.ended);
	/* two pilots: the guest attacks the host */
	{
		const [A, B] = await make(2); B.me.p = [1e10 - 8e7, 0, 0]; A.far.get('w1').p = B.me.p.slice(); let worst = 0, n = 0;
		A.off = false; B.ask = {n: 1, on: 'w0', breaker: C1}; await run([A, B], 0.4); const refused = !B.X && A.last == 'theirs' && !A.me.X; A.off = true; B.off = false; await run([A, B], 0.4); const ref2 = !B.X && A.last == 'mine'; B.off = true;
		B.fly = hold; A.fly = still; await run([A, B], 12, () => { const X = A.me.X; if (X && B.X && B.X.t > 0.5) { worst = Math.max(worst, Math.abs(X.m - B.X.m)); n++ } return B.ended });
		ok('18. two pilots over the relay: with either safety on, the asking starts nothing; with both off it does, and held, the attacker wins: both out together, 3 to 5 km apart, both thrown', refused && ref2 && B.ended && B.ended.how == 'forced' && A.ended.how == 'forced' && B.ended.thrown && D(B.ended.p, B.ended.other) > 2990 && D(B.ended.p, B.ended.other) < 5010, {refused, ref2, b: B.ended, a: A.ended && A.ended.how});
		ok('19. the guest\'s meter keeps with the host\'s, which decides', n > 100 && worst < 0.06, {n, worst}); A.N.leave(); await wait(10);
	}
	/* four pilots: two guests, the host and another looking on */
	const four = async (fa, fd, extra) => { const Gs = await make(4), [A, B, C, E] = Gs; B.ask = {n: 1, on: 'w2', breaker: C1}; B.fly = fa; C.fly = fd; let seen = 0; await run(Gs, 14, i => { if (extra) extra(Gs, i); return B.ended }); await run(Gs, 0.2); seen = E.others.length; const r = {A, B, C, E, seen}; A.N.leave(); await wait(10); return r };
	const r1 = await four(hold, away), r2 = await four(hold, still, ([, , C]) => { if (C.X && C.X.m > 0.3) C.X.yields = true }), r3 = await four(hold, still, ([, , C]) => { if (C.X && C.X.m > 0.85) C.X.yields = true }), r4 = await four(hold, still, ([, B]) => { if (B.X && B.X.t > 1) B.X.lets = true });
	const br = r => ({b: r.B.ended && r.B.ended.how, c: r.C.ended && r.C.ended.how, bp: !!(r.B.ended && r.B.ended.p), cp: !!(r.C.ended && r.C.ended.p), th: r.B.ended && r.B.ended.thrown, m: r.A.ended && r.A.ended.X.m, t: r.A.ended && r.A.ended.X.t, seen: r.seen});
	const r5 = await four(still, away), all = [r1, r2, r3, r4, r5].map(br);
	ok('20. two guests, the host deciding between them: one who steers away from a still nose escapes; the attacker alone is out, and thrown', all[4].b == 'escape' && all[4].c == 'escape' && all[4].bp && !all[4].cp && all[4].th, all[4]);
	ok('21. giving in before the notch: both out together, clean', all[1].b == 'yield' && all[1].c == 'yield' && all[1].bp && all[1].cp && !all[1].th && all[1].m < 0.75, all[1]);
	ok('22. past the notch it is refused, and played out: forced, both thrown', all[2].b == 'forced' && all[2].c == 'forced' && all[2].m == 1 && all[2].th, all[2]);
	ok('23. the attacker lets go: out alone, before the meter says so', all[3].b == 'escape' && !all[3].cp && all[3].t < 3, all[3]);
	ok('24. each of the four ends as the host has it, whoever wins; and the others of the wing are told of it all along', all.every(x => x.b && x.b == x.c && x.seen >= x.t * 12), all);
	/* one with no part in it */
	{
		const Gs = await make(4), [A, B, C, E] = Gs; B.ask = {n: 1, on: 'w2', breaker: C1}; B.fly = hold; C.fly = still; await run(Gs, 1); const X = A.far.get('w1').X, m0 = X && X.m;
		E.N.send({k: 'in', so: 1, cs: {x: X.id, f: [0, 0, 1], y: 1, l: 1}}); E.N.send({k: 'st', ct: [Wz.packEnd(X, c => c.id, 'escape', null, 4)]}); await run(Gs, 0.5); ok('25. a third pilot can neither steer it, end it nor say how it ended', X && !X.over && X.m > m0 && !B.ended && !C.ended, {m0, m: X.m, over: X.over}); A.N.leave(); await wait(10);
	}
	const w9 = Wz.WORDS, langs = ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'], bad9 = Object.keys(w9).filter(k => langs.some(l => !w9[k][l] || (k.match(/\{\w+\}/g) || []).some(v => !w9[k][l].includes(v))));
	ok('26. every new line in all nine languages', !bad9.length && ['Breaker safety', 'Safety on', 'Their safety is on'].every(k => w9[k]), bad9);
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
