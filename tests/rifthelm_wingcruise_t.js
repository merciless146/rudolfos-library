/* Rifthelm 0.9.104: cruise between a wing's pilots (wingcruise.js; docs/plan-rifthelm-cruise.md, Part 7), in node:
   what is refused, the smoothing, who is left to see a high wake, the asking for a low wake's ship, the message's size,
   and rooms of two and of four over the relay's own protocol (net.js pipe() and tools/duel-relay's Lobby).
     node tests/rifthelm_wingcruise_t.js */
const path = require('path'), TOP = path.join(__dirname, '..'), req = n => require(path.join(TOP, 'apps/rudolf-rifthelm/www', n));
const Wz = req('wingcruise.js'), Wg = req('wing.js'), Ne = req('net.js'), K = req('cruisers.js'), Fl = req('flight.js'), Sc = req('scene.js'), S = req('ships.js');
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } };
const wait = ms => new Promise(r => setTimeout(r, ms)), J = x => JSON.parse(JSON.stringify(x)), D = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
const hull = S.ships().find(x => x.id == 'kestrel'), cond = {shield: 10, hull: 20, dead: false}, q0 = Sc.lookRotation([1, 0, 0], [0, 0, 1]);
(async () => {
	/* ---- what is sent, and refused ---- */
	const o = [1.2e9, -3e8, 5e8], me = Ne.unpackShip(Ne.packShip({p: [o[0] + 5, o[1], o[2]], v: [0, 0, 0], q: q0, w: [0, 0, 0]}, o), o);
	const z = Wz.cruiseIn({sp: 1, cz: 3e7}, me);
	ok('1. a pilot in cruise: where they are, their nose and their speed', z && D(z.p, [o[0] + 5, o[1], o[2]]) < 0.02 && D(z.f, [1, 0, 0]) < 1e-3 && z.v == 3e7, z);
	ok('2. refused: a speed over cruise\'s own, below nothing, not a number, or none; a space that is not one is normal space', [K.CRUISE.cap * 1.01, -1, NaN, '3', null, undefined].every(cz => !Wz.cruiseIn({sp: 1, cz}, me)) && !Wz.cruiseIn({cz: 3e7}, me) && [3, '1', true, null, -1].every(sp => Wz.spaceOf({sp}) == 0) && Wz.spaceOf({sp: 2}) == 2);
	const pil = {id: 'w2', p: [1e10, 2, 3], f: [0, 1, 0], v: 5e6, seat: 2, model: 'kestrel', name: 'Ada <b>', cond, cloak: 1}, npc = {id: 'cz5c3', p: [1e10, 2, 3], f: [0, 0, 1], v: 4e6, full: {ship: 'mule', role: 'trader', faction: 'x', name: 'X <i>Mule', wanted: {code: 'NYA', amount: 5}}};
	const up = Wz.unpackShip(J(Wz.packShip(pil))), un = Wz.unpackShip(J(Wz.packShip(npc))), bad = (x, m) => Wz.unpackShip(Object.assign(J(Wz.packShip(x)), m)) === null;
	ok('3. a wing\'s pilot and a computer\'s ship travel whole, their names cleaned', up.seat == 2 && up.name == 'Ada b' && up.cloak == 1 && up.v == 5e6 && un.full.ship == 'mule' && un.full.name == 'X iMule' && un.full.wanted.amount == 5 && un.seat === undefined, {up, un});
	ok('4. refused: a seat past four, one that is not its id, a place outside any system, no direction, too fast, a long name, a computer\'s ship calling itself a pilot', bad(pil, {w: 4}) && bad(pil, {w: 1}) && bad(pil, {p: [1e14, 0, 0]}) && bad(pil, {p: [NaN, 0, 0]}) && bad(pil, {f: [0, 0, 0]}) && bad(pil, {f: [9, 0, 0]}) && bad(pil, {v: 1e12}) && bad(pil, {c: {sh: -1, hu: 1}}) && bad(npc, {nm: 'x'.repeat(99)}) && bad(npc, {i: 'w1'}) && bad(npc, {i: ''}) && Wz.unpackShip(Object.assign(J(Wz.packShip(npc)), {wa: {code: 'NYA', amount: -1}})).full.wanted === null);
	const wk = {wid: 'w1:9', ship: 'w1', p: [1, 2, 3], f: [1, 0, 0], role: 'wing', left: 120, star: {id: '1.2.3', at: [1, 2, 3], name: 'Kes'}}, uw = Wz.unpackWake(J(Wz.packWake(wk))), badW = m => Wz.unpackWake(Object.assign(J(Wz.packWake(wk)), m)) === null;
	ok('5. a high wake travels whole, and never lasts longer than two minutes', uw.star.name == 'Kes' && uw.ship == 'w1' && uw.left == 120 && Wz.unpackWake(Object.assign(J(Wz.packWake(wk)), {l: 9e9})).left == 120);
	ok('6. refused: a wake with no star, one of no place, one that is over', badW({to: null}) && badW({to: ['a', [1, 2], 'b']}) && badW({to: ['x'.repeat(61), [1, 2, 3], 'b']}) && badW({l: 0}) && badW({l: -4}) && badW({p: 'here'}) && badW({f: [0, 0, 0]}));
	const all = Wz.unpack({s: Array(50).fill(Wz.packShip(npc)), d: Array(50).fill({i: 'a', p: [1, 2, 3]}), h: Array(50).fill(Wz.packWake(wk))});
	ok('7. no more is taken than a message may hold; nonsense is nothing', all.ships.length == Wz.LIM.ships && all.drops.length == Wz.LIM.drops && all.wakes.length == Wz.LIM.wakes && Wz.unpack(null) === null && Wz.unpack(5) === null && Wz.unpack({s: 'x', d: 7, h: [null, 3, {}]}).wakes.length == 0);
	const big = {k: 'st', n: 1, star: 's', day: 1, o, ps: [], np: Array.from({length: 20}, (_, i) => Wg.packNpc({id: 'n' + i, s: {p: o, v: [1, 2, 3], q: q0, w: [0, 0, 0]}, cs: cond, ship: {id: 'kestrel'}, role: 'pirate', faction: 'reavers', name: 'Reaver Kestrel'}, o, true, true)), sh: [], cr: Wz.pack({ships: Array(14).fill(npc), drops: Array(12).fill({id: 'cz5c3', p: [1e11, 1e11, 1e11]}), wakes: Array(12).fill(wk)})}, fitted = Wg.fit(J(big));
	ok('8. with all of it the state still fits the relay\'s limit, cruise\'s part whole', fitted && Ne.bytes(JSON.stringify(fitted)) <= Wg.WING.max && fitted.cr.s.length == 14 && fitted.cr.h.length == 12 && fitted.np.length > 0, fitted && fitted.np.length);

	/* ---- between two messages ---- */
	const c = {p: [0, 0, 0], f: [1, 0, 0], v: 0}; let worst = 0, t = 0; const at = s => ({p: [2e7 * s + 1e6 * s * s, 3e6 * Math.sin(s), 0], v: 2e7 + 2e6 * s, f: [1, 0, 0]});
	for (let i = 0; i < 60 * 10; i++) { t = i / 60; if (i % 12 == 0) { const a = at(t), b = at(t + 0.01); a.f = b.p.map((x, k) => x - a.p[k]); const l = Math.hypot(...a.f); a.f = a.f.map(x => x / l); Wz.farSet(c, a, t) } Wz.farStep(c, 1 / 60, t); if (t > 1) worst = Math.max(worst, D(c.p, at(t + 1 / 60).p) / at(t).v) }
	Wz.farSet(c, {p: [9e12, 0, 0], f: [0, 1, 0], v: 5e6}, t); Wz.farStep(c, 1 / 60, t);
	ok('9. five messages a second: the ship shown is within a twentieth of a second\'s flight of the real one; far off, it is put right at once', worst < 0.05 && D(c.p, [9e12, 0, 0]) < 1e6, worst);

	/* ---- the last-player rule ---- */
	const sp = new Map(), put = (seat, star, x) => Wz.moved(sp, seat, {star, p: [x || 0, 0, 0], f: [1, 0, 0]}), last = new Map(), to = {id: 'B', at: [0, 0, 0], name: 'B'};
	put(0, 'A'); put(1, 'A', 5); put(2, 'A'); put(3, 'C'); const stay = put(1, 'A', 77), mv = put(1, 'B'), w1 = Wz.pilotWake(1, mv, to, last, 100);
	ok('10. a pilot who jumps leaves a wake, where they were last known to be, for those left in the system and no others', stay === null && mv.star == 'A' && mv.p[0] == 77 && mv.left.join() == '0,2' && w1 && w1.ship == 'w1' && w1.star.id == 'B' && w1.left == 120, {mv, w1});
	ok('11. nobody left in the system: no wake (a pilot roaming alone)', Wz.pilotWake(3, put(3, 'D'), to, last, 200) === null && Wz.pilotWake(1, put(1, 'E'), to, last, 200) === null);
	put(1, 'A'); ok('12. one a moment after another of the same pilot\'s is not made; nor one with no star to go to', Wz.pilotWake(1, put(1, 'B'), to, last, 103) === null && (put(1, 'A'), Wz.pilotWake(1, put(1, 'B'), null, last, 300) === null) && (put(1, 'A'), !!Wz.pilotWake(1, put(1, 'B'), to, last, 300)));
	ok('13. where a jump went is believed only as a star and a place', Wz.starIn({star: 'B', sa: [1, 2, 3]}).id == 'B' && [{star: 'B'}, {star: 'B', sa: [1, 2]}, {star: 'B', sa: [1, 2, 1e9]}, {star: '', sa: [1, 2, 3]}, {star: 5, sa: [1, 2, 3]}].every(m => Wz.starIn(m) === null));
	const left = [{id: 'cz1', p: [1e9, 0, 0], t: 50}];
	ok('14. a low wake\'s ship is had only for one that dropped here in the last two minutes, by a pilot who is there', Wz.askOk(left, 'cz1', [1e9 + 1200, 0, 0], 60) == left[0] && !Wz.askOk(left, 'cz1', [1e9 + 3e4, 0, 0], 60) && !Wz.askOk(left, 'cz1', [1e9, 0, 0], 171) && !Wz.askOk(left, 'cz2', [1e9, 0, 0], 60) && !Wz.askOk(left, {}, [1e9, 0, 0], 60));
	ok('15. a day for a system\'s worlds is believed within reason of your own', Wz.dayOk(210, 200) && !Wz.dayOk(2000, 200) && !Wz.dayOk(-1, 200) && !Wz.dayOk('210', 200) && !Wz.dayOk(undefined, 200));
	/* a ship far from the message's centre */
	const far = [o[0] + 5e10, o[1], o[2]], ce = Wg.centre(far, o), ship = {p: far, v: [10, 0, 0], q: q0, w: [0, 0, 0]}, pm = J(Wg.packMember(2, ship, ce, {o, model: 'kestrel', name: 'Ada', cs: cond})), pn = J(Wg.packNpc({id: 'd1', s: ship, cs: cond, ship: hull}, ce, false, true, 0, o));
	ok('16. a pilot, and a ship near them, far from the wing\'s centre go with a centre of their own; near it, as before', D(Wg.unpackMember(pm, Wg.centreIn(pm, o)).me.p, far) < 1 && D(Wg.unpackNpc(pn, Wg.centreIn(pn, o)).me.p, far) < 1 && Wg.unpackNpc(pn, Wg.centreIn(pn, o)).on === 0 && Wg.centre([o[0] + 1e5, o[1], o[2]], o) === o && Wg.centreIn({o: 2}, o) === o && Wg.packMember(2, ship, o, {o, model: 'k', name: 'x', cs: cond}).o === undefined);

	/* ---- rooms, over the relay's protocol ---- */
	const {Lobby} = await import(path.join(TOP, 'tools/duel-relay/protocol.mjs'));
	const world = {bodies: [], limit: () => 5e7};
	/* a pilot's game, as far as this goes: their own ship, what they are told, what they see of it */
	function game(L, opt, x) {
		const [a, b] = Ne.pipe(1); let cl = null; b.onopen = () => { cl = L.connect({send: t => b.send(JSON.parse(t)), close: () => b.close()}) }; b.onmessage = m => L.message(cl, JSON.stringify(m)); b.onclose = () => cl && L.closed(cl);
		const G = Object.assign({far: new Map(), wakes: [], spots: new Map(), hopped: new Map(), seat: 0, tgt: null, low: [], n: 0, star: 'A', cz: 0, size: 'M', breaker: null}, x);
		G.N = Ne.room(a, Object.assign({ver: '1'}, opt)); G.ship = () => ({p: G.p, v: [0, 0, 0], q: q0, w: [0, 0, 0]}); G.host = opt.want == 'host';
		const hear = (u, now) => { if (u.seat == G.seat) return; const c = G.far.get(u.id) || {id: u.id, size: 'M', p: [0, 0, 0], f: [1, 0, 0], v: 0}; G.far.set(u.id, Wz.farSet(c, u, now)); Wz.farStep(c, 0.2, now) }, out = (seat, p) => { const id = 'w' + seat; if (G.far.has(id)) { G.far.delete(id); if (G.tgt == id && G.cz) G.low.push({id, p}) } };
		G.N.on('ready', id => { G.seat = id }).on('left', id => { G.spots.delete(id); G.far.delete('w' + id) }).on('msg', (m, f) => {
			const now = Date.now() / 1000;
			if (G.host && m.k == 'in' && Wg.inOk(m)) { const s = Ne.unpackShip(m.me, m.o); if (!s) return; G.spot(f, {star: m.star, p: s.p, f: Fl.forward(s)}, Wz.starIn(m)); if (m.star != G.star) { G.far.delete('w' + f); return } const z = Wz.cruiseIn(m, s); if (z) hear(Object.assign(z, {id: 'w' + f, seat: f}), now); else out(f, s.p); G.near.set(f, z ? null : s.p) }
			if (!G.host && m.k == 'st' && Wg.stOk(m) && m.star == G.star) { for (const y of m.ps) { const u = Wg.unpackMember(y, Wg.centreIn(y, m.o)); if (u) out(u.id, u.me.p) } const cr = Wz.unpack(m.cr); if (cr) for (const u of cr.ships) hear(u, now) }
			if (!G.host && m.k == 'hw' && m.star == G.star) { const w = Wz.unpackWake(m.h); if (w) G.wakes.push(w) }
		});
		G.near = new Map();
		G.spot = (seat, y, star) => { const mv = Wz.moved(G.spots, seat, y), w = mv && star && Wz.pilotWake(seat, mv, {id: star.id, at: star.at, name: star.id}, G.hopped, G.clock || 100); if (w) for (const k of mv.left) if (k) G.N.sendTo(k, {k: 'hw', star: mv.star, h: Wz.packWake(w)}); else G.wakes.push(w) };
		G.tell = jumped => {
			const p0 = G.p.map(Math.round);
			if (!G.host) return G.N.send({k: 'in', n: ++G.n, star: G.star, o: p0, me: Ne.packShip(G.ship(), p0), m: 'kestrel', c: Ne.packCond(cond), ...(G.cz ? {sp: 1, cz: G.cz} : {}), ...(jumped ? {sa: [1, 2, 3]} : {})});
			G.spot(0, {star: G.star, p: G.p, f: [1, 0, 0]}, jumped ? {id: G.star, at: [1, 2, 3]} : null);
			const pil = (seat, p, f, v) => ({id: 'w' + seat, p, f, v, seat, model: 'kestrel', name: 'P' + seat, cond, cloak: 0});
			G.N.send({k: 'st', n: ++G.n, star: G.star, day: 1, o: p0, np: [], ps: [...(G.cz ? [] : [Wg.packMember(0, G.ship(), p0, {o: p0, model: 'kestrel', name: 'H', cs: cond})]), ...[...G.near].filter(([, p]) => p).map(([seat, p]) => Wg.packMember(seat, {p, v: [0, 0, 0], q: q0, w: [0, 0, 0]}, Wg.centre(p, p0), {o: p0, model: 'kestrel', name: 'G', cs: cond}))], cr: Wz.pack({ships: [...(G.cz ? [pil(0, G.p, [1, 0, 0], G.cz)] : []), ...[...G.far.values()].map(c => pil(+c.id[1], c.p, c.f, c.v))], drops: [], wakes: []})});
		};
		G.sees = id => { const c = G.far.get(id); return c && G.cz ? K.sight({p: G.p, f: [1, 0, 0], v: G.cz, size: G.size, breaker: G.breaker}, c, world) : null };
		return G;
	}
	const round = async Gs => { for (let i = 0; i < 2; i++) { for (const G of Gs) if (!G.host) G.tell(); await wait(12); Gs[0].tell(); await wait(12) } };
	{
		const L = new Lobby(), A = game(L, {want: 'host', size: 2}, {p: [1e10, 0, 0], cz: 2e7}); await wait(30); const B = game(L, {want: 'join', code: A.N.code, pilot: {}}, {p: [1e10 + 6e7, 0, 0], cz: 1.8e7}); await wait(40);
		await round([A, B]); const even = [A.sees('w1'), B.sees('w0')]; B.cz = 3e6; await round([A, B]); const slow = [A.sees('w1'), B.sees('w0')]; B.cz = 1.8e7; B.p = [1e10 + 9e9, 0, 0]; await round([A, B]); const off = [A.sees('w1'), B.sees('w0')];
		ok('17. two pilots: alike in speed, each sees the other; one slowed down is hidden, and sees the other as a streak; out of reach, neither', even.join() == 'seen,seen' && slow[0] === null && slow[1] == 'streak' && off.every(x => x === null), {even, slow, off});
		B.p = [1e10 + 6e7, 0, 0]; await round([A, B]); A.tgt = 'w1'; B.cz = 0; const drop = B.p.slice(); await round([A, B]);
		ok('18. a wing mate you have targeted drops out: gone from cruise, and a low wake just where', !A.far.has('w1') && A.low.length == 1 && D(A.low[0].p, drop) < 1, A.low);
		B.cz = 1.8e7; await round([A, B]); B.tgt = null; A.cz = 0; await round([A, B]);
		ok('19. one you have not targeted leaves you none', !B.far.has('w0') && B.low.length == 0);
		A.N.leave(); await wait(20);
	}
	{
		const L = new Lobby(), A = game(L, {want: 'host', size: 4}, {p: [1e10, 0, 0], cz: 0}); await wait(30); const g = []; for (let i = 0; i < 3; i++) { g.push(game(L, {want: 'join', code: A.N.code, pilot: {}}, {p: [1e10 + 5e7 * (i + 1), 0, 0], cz: 2e7})); await wait(25) } const [B, C, E] = g, Gs = [A, ...g]; await wait(20);
		await round(Gs); await round(Gs);
		ok('20. four pilots, three of them in cruise: the guests see each other through the host, who is in normal space and sees none', g.map(G => G.seat).join() == '1,2,3' && B.sees('w2') == 'seen' && B.sees('w3') == 'seen' && E.sees('w1') == 'seen' && !B.far.has('w0') && A.sees('w1') === null, {b: [...B.far.keys()]});
		C.tgt = 'w1'; E.tgt = 'w1'; B.cz = 0; const at1 = B.p.slice(); await round(Gs); const lows = [C.low, E.low].map(l => l.length == 1 && D(l[0].p, at1) < 2);
		C.p = at1.map((x, i) => i ? x : x - 1200); C.cz = 0; await round(Gs);
		ok('21. each who had them targeted has a low wake of their own, across the system from the host; one follows it, and the two are together in normal space', lows.join() == 'true,true' && D(A.near.get(1), A.near.get(2)) < 2000 && !E.far.has('w2'), lows);
		/* roaming: E leaves for B; then alone there, goes on to C */
		A.clock = 100; const at3 = E.p.slice(); E.star = 'B'; E.tell(true); await wait(25); await round(Gs); const n1 = [A, B, C, E].map(G => G.wakes.length);
		ok('22. a pilot who jumps away leaves a high wake to each of the three left, bound for where they went', n1.join() == '1,1,1,0' && B.wakes[0].star.id == 'B' && B.wakes[0].ship == 'w3' && D(B.wakes[0].p, at3) < 1, n1);
		A.clock = 200; E.star = 'C'; E.tell(true); await wait(25); await round(Gs); const n2 = [A, B, C, E].map(G => G.wakes.length);
		A.clock = 300; A.star = 'B'; A.tell(true); await wait(25); await round(Gs); const n3 = [A, B, C, E].map(G => G.wakes.length);
		ok('23. roaming alone, the next jump leaves none; the host jumping leaves one to the two still there, and has none of their own', n2.join() == n1.join() && n3.join() == '1,2,2,0' && B.wakes[1].ship == 'w0', {n2, n3});
		/* the relay's word stays the relay's (net.js sendTo) */
		let ended = null; B.N.on('end', e => { ended = e }); let to2 = 0; C.N.on('msg', m => { if (m.k == 'kst') to2++ }); A.N.sendTo(1, {k: 'kst', t: 'left', to: 2}); await wait(25);
		ok('24. what the host passes on from a guest cannot pass for the relay\'s own word, nor go to another than it was sent to', ended === null && to2 == 0, {ended, to2});
		A.N.leave(); await wait(20);
	}
	const w9 = Wz.WORDS, langs = ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'], bad9 = Object.keys(w9).filter(k => langs.some(l => !w9[k][l] || (k.match(/\{\w+\}/g) || []).some(v => !w9[k][l].includes(v))));
	ok('25. every new line in all nine languages', !bad9.length, bad9);
	console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
})();
