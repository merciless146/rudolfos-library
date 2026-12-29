/* Rifthelm 0.9.87: ships in cruise (cruisers.js), the plan's Part 1 (docs/plan-rifthelm-cruise.md): who sees whom.
     node tests/rifthelm_cruisers_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const K = require(path.join(W, 'cruisers.js'));
let P = 0, F = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { F++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 600) : '')) } };
const at = (x, v, size, more) => Object.assign({id: 'x' + x, p: [x, 0, 0], f: [1, 0, 0], v, size: size || 'M', turn: 0.3}, more), C1 = {size: 1, grade: 'C'};
/* 1-3: the ratio */
{
	const a = at(0, 3e6), just = at(1e6, 3e6 / 2.99), out = at(1e6, 3e6 / 3.01);
	ok('1. like ships see each other up to three times apart in speed, and no further', K.sight(a, just) == 'seen' && K.sight(a, out) === null);
	const R = (m, o, b) => K.sightRatio({size: m, breaker: b}, {size: o});
	ok('2. a heavier ship sees further down than a light one, a cruisebreaker further still, never under 1.5 nor over 6', R('L', 'M') > 3.4 && R('L', 'M') < 3.5 && R('S', 'M') < 2.65 && Math.abs(R('M', 'M', C1) - 3.3) < 1e-9 && R('XS', 'Capital') == 1.5 && R('Capital', 'XS', {size: 3, grade: 'A'}) == 6, [R('L', 'M'), R('S', 'M'), R('XS', 'Capital')]);
	ok('3. sight need not go both ways: the slow one sees the fast one as a streak, and is not seen', K.sight(at(0, 1e6), at(1e6, 4e6)) == 'streak' && K.sight(at(0, 4e6), at(1e6, 1e6)) === null);
}
/* 4-6: the lowest speed, reach, line of sight */
{
	const lim = 5e7, slow = at(1e6, lim * K.CRUISE.low);
	ok('4. a ship at the lowest cruise speed is hidden from any at ordinary speed, and found by one that slows down to look', [1, 0.7, 0.3, 0.15].every(k => K.sight(at(0, lim * k), slow) === null) && K.sight(at(0, lim * 0.05), slow) == 'seen');
	ok('5. sensor reach: 30 seconds of your own speed, never less than 500 km', K.sight(at(0, 1e6), at(2.99e7, 1e6)) == 'seen' && K.sight(at(0, 1e6), at(3.01e7, 1e6)) === null && K.sight(at(0, 2000), at(4.9e5, 2000)) == 'seen' && K.sight(at(0, 2000), at(5.1e5, 2000)) === null);
	const world = {bodies: [{p: [5e5, 0, 0], r: 1e5}]}, ring = {bodies: [{p: [5e5, -1.3e5, 0], r: 1e5, ring: true, axis: [Math.SQRT1_2, Math.SQRT1_2, 0]}]};
	ok('6. not through a world, nor through a ring', K.sight(at(0, 1e6), at(1e6, 1e6), world) === null && K.sight(at(0, 1e6), at(1e6, 1e6), ring) === null && K.sight(at(0, 1e6), at(1e6, 1e6), {bodies: [{p: [5e5, 2e5, 0], r: 1e5}]}) == 'seen');
}
/* ---- Part 2: the computer's ships ---- */
{
	const n = o => K.count(o);
	ok('7. how many cruise at once: 2 to 8, by the ports, the law and the war; a few Riftborn in the Rift, more at its heart', n({}) == 2 && n({ports: 1, owned: true}) == 5 && n({ports: 5, owned: true, contested: true}) == 8 && n({rift: true, ports: 3}) == 3 && n({rift: true, heart: true}) == 4);
	const mix = sys => { const r = K.rng('mix'), c = {}; for (let i = 0; i < 4000; i++) { const k = K.roleOf(sys, r); c[k] = (c[k] || 0) + 1 } return c }, law = mix({owned: true}), wild = mix({}), rift = mix({rift: true});
	ok('8. who: mostly traders where there is law, with its patrols; no police where there is none, and more pirates; only the Riftborn in the Rift', law.trader > 1800 && law.patrol > 500 && !wild.patrol && !wild.navy && wild.pirate > 2 * law.pirate && Object.keys(rift).join() == 'riftborn', {law, wild});
	const R = (role, more) => Object.assign({role, cargo: 0}, more), hunts = (a, b) => K.preys(R(a), b);
	ok('9. who hunts whom: pirates ships with cargo, the police pirates, smugglers and the wanted, assassins their target and a priced pilot, the Riftborn anyone', hunts('pirate', R('trader', {cargo: 5})) && !hunts('pirate', R('trader')) && !hunts('pirate', R('patrol', {cargo: 1})) && hunts('pirate', R('me', {me: true, cargo: 3})) && !hunts('pirate', R('me', {me: true}))
		&& hunts('patrol', R('pirate')) && hunts('navy', R('smuggler')) && !hunts('marshal', R('trader', {cargo: 5})) && hunts('patrol', R('me', {me: true, wanted: true})) && !hunts('patrol', R('me', {me: true})) && hunts('assassin', R('target')) && !hunts('assassin', R('trader', {cargo: 2})) && hunts('assassin', R('me', {me: true, price: true}))
		&& ['trader', 'patrol', 'pirate', 'me'].every(x => hunts('riftborn', R(x, x == 'me' ? {me: true} : {}))) && !hunts('trader', R('smuggler', {wanted: true})));
}
{
	/* a quarter of an hour in three real systems */
	const Sc = require(path.join(W, 'scene.js')), Fa = require(path.join(W, 'factions.js')), out = [];
	for (const m of Fa.majors().slice(0, 3)) {
		const sc = Sc.build(m.star, {day: 200, portWorld: m.home.name}), bodies = sc.bodies.map(b => ({p: b.pos, r: b.radius, ring: !!b.ring, axis: b.axis, star: b.kind == 'star'}));
		const places = [{name: 'port', p: sc.station.c, stop: 10500, port: true}, ...sc.bodies.filter(b => b.kind == 'planet').slice(0, 9).map(b => ({name: b.name, p: b.pos, stop: Math.max(b.radius * 1.35, b.radius + Sc.dropRange(b, true) * 1.05)}))];
		const C = K.make({ports: 2, owned: true}, m.id), world = {bodies, places, limit: p => Sc.cruiseLimit(sc, p)}, o = {arrived: 0, inside: 0, over: 0, most: 0, hunters: 0, far: 0};
		const t0 = process.hrtime.bigint();
		for (let i = 0; i < 60 * 900; i++) {
			for (const e of K.step(C, 1 / 60, world, null, {})) if (e.k == 'arrive') { o.arrived++; if (K.HUNTERS.includes(e.c.role) ? false : Math.hypot(...e.c.p.map((v, k) => v - e.c.to.p[k])) > e.c.to.stop * 1.02) o.far++ }
			if (i % 30) continue; o.most = Math.max(o.most, C.list.length); o.hunters = Math.max(o.hunters, C.list.filter(c => c.hunter).length);
			for (const c of C.list) { if (c.v > Sc.CRUISE.cap || c.v > 1.5 * world.limit(c.p) + 5000 && i > 60) o.over++; for (const b of bodies) if (Math.hypot(...c.p.map((v, k) => v - b.p[k])) < b.r) o.inside++ }
		}
		o.us = Number(process.hrtime.bigint() - t0) / 1e3 / (60 * 900); out.push(o);
	}
	ok('10. they fly between the places and drop out there, never through a world nor faster than anyone may, never more than their number nor all hunters', out.every(o => o.arrived > 8 && !o.inside && !o.far && !o.over && o.most <= 6 && o.hunters <= 4), out);
	ok('11. and cost little: under a tenth of a millisecond a step', out.every(o => o.us < 100), out.map(o => o.us));
}
/* ---- Part 5: the cruisebreaker ---- */
{
	const r = (z, g, a, b) => +K.breakRatio({size: a, breaker: {size: z, grade: g}}, {size: b}).toFixed(2), rows = [[1, 'C'], [1, 'A'], [3, 'A']].map(([z, g]) => [r(z, g, 'L', 'S'), r(z, g, 'M', 'M'), r(z, g, 'S', 'L')]);
	ok('12. the speed ratio, as the plan\'s table has it; never under 1 nor over 2.5', JSON.stringify(rows) == '[[1.45,1.1,1],[1.85,1.4,1.06],[2.11,1.6,1.21]]' && r(1, 'C', 'XS', 'Capital') == 1 && r(3, 'A', 'Capital', 'XS') == 2.5 && r(2, 'B', 'M', 'M') == 1.35, rows);
	const me = Object.assign(at(0, 1e6), {breaker: C1}), L = (o, w, m) => { const q = K.lights(m || me, o, w); return [q.range, q.los, q.speed, q.size, q.nose].map(Number).join('') + (q.all ? '!' : '') };
	ok('13. its lights, each alone unlit: out of range, a world between, too fast; and too big, and off the nose', L(at(7.9e6, 1e6)) == '11111!' && L(at(8.1e6, 1e6)) == '01111' && L(at(4e6, 1e6), {bodies: [{p: [2e6, 0, 0], r: 1e5}]}) == '10111' && L(at(4e6, 1.11e6)) == '11011' && L(at(4e6, 1e6, 'XL')).slice(3) == '01' && L(Object.assign(at(0, 1e6), {p: [1e6, 1e6, 0]})) == '11110' && L(at(1.19e7, 1e6), null, Object.assign(at(0, 1e6), {breaker: {size: 1, grade: 'A'}})) == '11111!');
	const h = [1, 2, 3].map(z => K.ORDER.map(q => +K.holds({size: z, grade: 'C'}, q)).join(''));
	ok('14. a size 1 holds ships up to M, a size 2 up to L, a size 3 any; none holds nothing', h.join() == '111000,111100,111111' && !K.holds(null, 'XS'), h);
	ok('15. the breaker safety between a wing\'s pilots: only with both off may it start', K.safety(true, true) == 'mine' && K.safety(true, false) == 'mine' && K.safety(false, true) == 'theirs' && K.safety(false, false) === null);
	const O = require(path.join(W, 'outfit.js')), S = require(path.join(W, 'ships.js')), hull = S.ships().find(x => x.id == 'corsair'), f = O.stock(hull), i = O.layout(hull).internal.findIndex(z => z >= 1), with0 = JSON.parse(JSON.stringify(f)); with0.internal[i] = {id: 'breaker', size: 1, grade: 'B'};
	ok('16. an internal module, sizes 1 to 3, grades C to A, 18,000 for the least; fitted, the ship has it', O.CAT.breaker.cat == 'internal' && O.CAT.breaker.sizes.join() == '1,3' && O.price({id: 'breaker', size: 1, grade: 'C'}) == 18000 && O.derive(hull, f).breaker === null && O.derive(hull, with0).breaker.grade == 'B' && O.derive(hull, with0).breaker.size == 1);
}
/* ---- Part 6: the contest ---- */
const pair = (g, a, d, m) => [Object.assign(at(0, 1e6, a), {breaker: {size: 3, grade: g || 'C'}}, m), Object.assign(at(2e6, 1e6, d))];
{
	const run = (g, a, d, held) => { const [A, B] = pair(g, a, d), X = K.contest(A, B, 1); while (!X.over) K.contestStep(X, held ? X.b : K.spin(X.b, [0, 0, 1], 0.2), X.b, 1 / 60); return [X.over, +X.t.toFixed(1)] };
	const T1 = {held: run('C', 'M', 'M', true), off: run('C', 'M', 'M', false), A: run('A', 'M', 'M', true), heavy: run('C', 'M', 'L', true), heavy2: run('C', 'S', 'L', true), light: run('C', 'L', 'M', true)};
	ok('17. the meter: held all the way the attacker wins in 8 s, evaded the defender in 8; a grade A 30% faster, each class heavier 15% slower, a lighter one no faster', T1.held.join() == 'forced,8' && T1.off.join() == 'escape,8' && T1.A.join() == 'forced,6.2' && T1.heavy.join() == 'forced,9.4' && Math.abs(T1.heavy2[1] - 11.1) < 0.11 && T1.light.join() == 'forced,8', T1);
	const [A, B] = pair(), X = K.contest(A, B, 1); let i = 0; while (!X.over) K.contestStep(X, i++ % 120 < 60 ? X.b : K.spin(X.b, [0, 0, 1], 0.2), X.b, 1 / 60);
	ok('18. nobody ahead after 25 seconds: the defender has it; and the ring is 6 degrees', X.over == 'escape' && Math.abs(X.t - 25) < 0.05 && (() => { const Y = K.contest(A, B, 1), g = a => { K.contestStep(Y, K.spin(Y.b, [0, 0, 1], a * Math.PI / 180), Y.b, 1e-6); return Y.held }; return g(5.9) && !g(6.1) })(), X.t);
	const Y = K.contest(A, B, 1); Y.m = 0.74; const a = K.contestStep(Y, Y.b, Y.b, 1 / 600, true), Z = K.contest(A, B, 1); Z.m = 0.76; const b = K.contestStep(Z, Z.b, Z.b, 1 / 600, true);
	ok('19. a yield is taken before the notch at three quarters, and refused past it', a == 'yield' && b === null && !K.canYield(Z), [a, b]);
}
{
	const end = how => { const C = K.make({}, 'e'), [A, B] = pair(); C.list = [A, B]; const X = K.begin(C, A, B, {skill: 1}), D = K.finish(C, X, how); return {n: D.ships.length, thrown: D.ships.map(k => k.thrown).join(), gap: D.ships[1] ? Math.hypot(...D.ships[1].p.map((v, k) => v - D.ships[0].p[k])) : 0, gone: [A.gone, !!B.gone].join(), ahead: D.ships[1] ? D.ships[1].p[0] > D.ships[0].p[0] : null} }, E = {escape: end('escape'), forced: end('forced'), yield: end('yield')};
	ok('20. the three endings: an escape drops the attacker alone, thrown; forced, both, thrown; a yield, both, clean; together, the defender 3 to 5 km ahead', E.escape.n == 1 && E.escape.thrown == 'true' && E.escape.gone == 'true,false' && E.forced.n == 2 && E.forced.thrown == 'true,true' && E.yield.thrown == 'false,false' && ['forced', 'yield'].every(k => E[k].gap >= 3000 && E[k].gap <= 5000.5 && E[k].ahead && E[k].gone == 'true,true'), E);
}
{
	const duel = (as, ds, i) => { const [A, B] = pair('C', 'M', 'M', {turn: 0.33}); B.turn = 0.33; const X = K.contest(A, B, 's' + i); while (!X.over) { A.f = K.chase(X, A, as, 1 / 30); B.f = K.slip(X, B, ds, 1 / 30); K.contestStep(X, A.f, B.f, 1 / 30) } return X.over == 'forced' };
	const share = (as, ds) => { let w = 0; for (let i = 0; i < 200; i++) if (duel(as, ds, i)) w++; return w / 200 }, me = 1.1;
	/* `me` stands in for a fair pilot: what it wins against a smuggler (holding) and a pirate (slipping), by difficulty */
	const R = [0.75, 1, 1.25].map(k => [share(me, K.SKILL.smuggler * k), 1 - share(K.SKILL.pirate * k, me)]);
	ok('21. by difficulty, over 200 seeded contests each: hunters hold better the harder it is, and a fair pilot wins about 6 in 10 or better at Normal', R[0][1] >= R[1][1] && R[1][1] > R[2][1] && (R[1][0] + R[1][1]) / 2 > 0.55 && (R[1][0] + R[1][1]) / 2 < 0.85, R);
	ok('22. a trader is easy to hold, an ace hard to slip', share(1, K.SKILL.trader) > 0.75 && share(1.6, 1) > 0.95 && share(0.5, 1) < 0.05);
	const gives = role => { const C = K.make({}, 'g' + role); let n = 0; for (let i = 0; i < 1000; i++) { const [A, B] = pair(); B.role = role; C.t = i; C.n = i; const X = K.begin(C, A, B, {skill: 1}); if (X.gives != null) { n++; if (X.gives >= K.CONTEST.notch) n += 1e6 } A.X = B.X = null } return n / 1000 }, G = ['trader', 'smuggler', 'target', 'pirate'].map(gives);
	ok('23. who gives in: a trader 6 times in 10, a smuggler 1 in 10, a hunted ship and a hunter never; always before the notch', Math.abs(G[0] - 0.6) < 0.06 && Math.abs(G[1] - 0.1) < 0.04 && !G[2] && !G[3], G);
}
{
	/* a pirate with a cruisebreaker behind a laden trader on open road: it closes, its lights hold 3 s, and it begins */
	const C = K.make({}, 'h'), world = {bodies: [{p: [-1e12, 0, 0], r: 1e8, star: true}], places: [{name: 'a', p: [-1e11, 0, 0], stop: 1e6}, {name: 'b', p: [1e13, 0, 0], stop: 1e6}], limit: () => 5e7}, far = world.places[1];
	const t = K.spawn(C, world, {role: 'trader', p: [2e8, 1e6, 0], f: [1, 0, 0], v: 3e7, thr: 0.6, to: far, cargo: 5}), h = K.spawn(C, world, {role: 'pirate', p: [0, 0, 0], f: [1, 0, 0], v: 3e7, thr: 0.5, to: far, breaker: C1}); C.first = false; C.next = 1e9;
	const got = []; for (let i = 0; i < 60 * 120 && got.length < 9; i++) for (const e of K.step(C, 1 / 60, world, null, {count: 2})) got.push([e.k, +C.t.toFixed(1), e.how || e.on]);
	const w = got.find(e => e[0] == 'warn' && e[2]), b = got.find(e => e[0] == 'contest'), z = got.find(e => e[0] == 'end');
	ok('24. a pirate hunts a laden trader down, warns it for three seconds as its breaker forms, and the contest has an end', w && b && z && Math.abs(b[1] - got.filter(e => e[0] == 'warn' && e[2] && e[1] < b[1]).pop()[1] - 3) < 0.15 && z[1] > b[1] && C.drops.length == 1, got);
}
/* ---- Part 3: low wakes ---- */
{
	const w = K.wake({p: [0, 0, 0], ship: 'X'}, 50);
	ok('25. a low wake lasts two minutes from the drop, its mark fading over the last fifteen seconds', w.until == 170 && K.wakeLeft(w, 60) == 110 && K.wakeLeft(w, 171) == 0 && K.wakeFade(w, 100) == 1 && Math.abs(K.wakeFade(w, 162.5) - 0.5) < 1e-9 && K.wakeFade(w, 170) == 0);
	const o = K.wakeOut(w, [1500, 900, 0], [0, 1, 0]), z = K.wakeOut(w, [0, 0, 0], [0, 1, 0]), D = Math.hypot(...o.p);
	ok('26. one who comes to it is put within 2 km of the point, on their own side, facing it', D < 2000 && D > 1000 && o.p[0] > 0 && o.p[1] > 0 && o.p.every((v, i) => Math.abs(v / D + o.f[i]) < 1e-9) && z.p[1] == -K.WAKE.at && z.f[1] == 1, [o, z]);
}
{
	/* flown to in the open, a long way from anything that would slow a ship: by cruise assist, and by hand at full throttle */
	const Sc = require(path.join(W, 'scene.js')), Fl = require(path.join(W, 'flight.js')), Ap = require(path.join(W, 'autopilot.js')), S = require(path.join(W, 'ships.js')), m = require(path.join(W, 'factions.js')).majors()[0];
	const sc = Sc.build(m.star, {day: 200, portWorld: m.home.name}), a = Sc.arrival(sc), hull = S.ships().find(h => h.id == 'caravel'), f = Sc.v.norm([0.2, 0.1, 1]);
	const fly = (off, how) => {
		const at = Sc.v.add(a.p, Sc.v.mul(f, 3e10)), s = Fl.create(hull, {p: at, q: Sc.lookRotation(f, [1, 0, 0]), v: [0, 0, 0]}), side = Sc.v.norm(Sc.v.cross(f, [1, 0, 0])), p = Sc.v.add(at, Sc.v.add(Sc.v.mul(f, 2e9), Sc.v.mul(side, off))), w = Object.assign(K.wake({p, pos: p, radius: 1}, 0)), cz = {on: true, v: 2e8, charge: 0};
		const free = Sc.cruiseLimit(sc, at); let r = null, i = 0;
		for (; i < 60 * 200 && !r; i++) { const d = Sc.v.norm(Sc.v.sub(p, s.p)), c = how == 'ap' ? Ap.cruise(s, p, Sc.dropLeft(w, s.p, true), Sc.cruiseLimitTo(sc, s, w)) : (() => { const q = Ap.attitude(s, d); return {pitch: q.pitch, yaw: q.yaw, throttle: 1} })(); r = Sc.cruiseStep(sc, s, cz, {pitch: c.pitch / 0.5, yaw: c.yaw / 0.5, roll: 0, throttle: c.throttle}, 1 / 60, w, how == 'ap') }
		return {r, left: Math.hypot(...Sc.v.sub(p, s.p)), secs: i / 60, v: cz.v, free};
	};
	const A = fly(0, 'ap'), B = fly(4e8, 'ap'), H = fly(3e8, 'hand');
	ok('27. out in the open, where a ship may go a hundred times too fast to stop, cruise assist and a hand at full throttle both come to it and drop there', [A, B, H].every(o => o.r == 'drop' && o.left <= 2001 && o.secs < 90 && o.v < 3e5 && o.free > 1e9), {A, B, H});
	const s = Fl.create(hull, {p: a.p, q: a.q, v: [0, 0, 0]}), g = Fl.forward(s), W1 = k => ({kind: 'wake', pos: Sc.v.add(s.p, Sc.v.mul(g, k)), radius: 1}), L0 = Sc.cruiseLimit(sc, s.p);
	ok('28. it slows only the one on the way to it: not once past it, nor on the way anywhere else', Math.abs(Sc.cruiseLimitTo(sc, s, W1(1e6)) - 1e6) < 1 && Sc.cruiseLimitTo(sc, s, W1(-1e6)) == L0 && Sc.cruiseLimitTo(sc, s, sc.bodies[1]) == L0 && Sc.cruiseLimitTo(sc, s, null) == L0 && Sc.cruiseLimitTo(sc, s, W1(10)) == Sc.CRUISE.min);
}
/* ---- Part 4: high wakes ---- */
{
	const w = K.wake({kind: 'highwake', p: [0, 0, 0], ship: 'X'}, 50), o = [4.9e5, 0, 0], far = [2e7, 0, 0];
	ok('29. a high wake lasts two minutes as a low one does, and is seen as far as sensors reach: 500 km, or 30 seconds of your own flight in cruise', w.until == 170 && K.inReach(w, o, 0) && !K.inReach(w, [5.1e5, 0, 0], 0) && !K.inReach(w, far, 0) && K.inReach(w, far, 1e6) && !K.inReach(w, far, 6e5));
	const L = Array.from({length: 15}, (_, i) => K.wake({kind: i % 5 == 0 ? 'wake' : 'highwake', i}, i)); L.push(K.wake({kind: 'highwake', i: 15}, 15)); const M = Array.from({length: 14}, (_, i) => K.wake({kind: 'highwake', i}, i)), T = K.trim(M, M[0]).map(q => q.i), U = K.trim(L, null);
	ok('30. no more than twelve are kept: the oldest go, never the one you read, and never a low one', T.length == 12 && T[0] == 0 && T[1] == 3 && U.length == 15 && U.filter(q => q.kind == 'wake').length == 3, [T, U.length]);
}
{
	const stars = Array.from({length: 40}, (_, i) => ({id: i})), q = {owned: x => x.id % 2 == 0, port: x => x.id % 4 == 0}, share = (role, ok1) => { const r = K.rng('b' + role); let n = 0; for (let i = 0; i < 400; i++) if (ok1(K.bound(stars, role, q, r))) n++; return n / 400 };
	const S1 = {trader: share('trader', q.port), patrol: share('patrol', q.port), pirate: share('pirate', x => !q.owned(x)), smuggler: share('smuggler', x => !q.owned(x))};
	ok('31. where they go: traders and the police mostly to a port, those who avoid the law mostly to space nobody holds, and nowhere with no star in range', S1.trader > 0.7 && S1.patrol > 0.7 && S1.pirate > 0.9 && S1.smuggler > 0.9 && K.bound([], 'trader', q, Math.random) === null, S1);
	const ok1 = {ok: x => x.id % 5 == 0, owned: () => true, port: () => false}, r = K.rng('w'); ok('32. to a system with worlds enough to be met in, where one is in range', Array.from({length: 300}, () => K.bound(stars, 'trader', ok1, r)).filter(x => x.id % 5 == 0).length > 290 && !!K.bound(stars, 'pirate', {ok: () => false, owned: () => true, port: () => true}, r));
}
{
	const world = {bodies: [{p: [-1e12, 0, 0], r: 1e8, star: true}], places: [{name: 'a', p: [0, 0, 0], stop: 1e6}, {name: 'b', p: [1e10, 0, 0], stop: 1e6}, {name: 'c', p: [0, 1e10, 0], stop: 1e6}], limit: () => 5e7};
	/* a busy system, twenty minutes of it: some traders go on to another system, most arrive */
	let jump = 0, arrive = 0, bad = 0; for (let k = 0; k < 6; k++) { const C = K.make({ports: 3, owned: true}, 's' + k); for (let i = 0; i < 60 * 20 * 10; i++) for (const e of K.step(C, 0.1, world, null, {})) { if (e.k == 'jump') { if (e.c.hunter) bad++; if (e.c.role == 'trader') jump++ } else if (e.k == 'arrive' && e.c.role == 'trader') arrive++ } }
	ok('33. from cruise: about a quarter of the traders jump to another system on their way, and no hunter does', !bad && jump / (jump + arrive) > 0.15 && jump / (jump + arrive) < 0.36, {jump, arrive, bad});
	/* a hunted ship */
	const run = k => { const C = K.make({}, 'h' + k); C.first = false; C.next = 1e9; const c = K.spawn(C, world, {role: 'target', p: [1e9, 0, 0], v: 3e7, f: [1, 0, 0], from: world.places[0], to: {name: 'far', p: [1e13, 0, 0], stop: 1}}), me = {id: 'me', me: true, role: 'me', p: [1e9 - 1e8, 0, 0], f: [1, 0, 0], v: 3e7, size: 'M', turn: 0.3, breaker: null, prey: null}; let at = null, t0 = null; for (let i = 0; i < 600 && at == null; i++) { if (i == 100) { me.prey = c; t0 = C.t } for (const e of K.step(C, 0.1, world, me, {})) if (e.k == 'jump') at = C.t - t0 } return [at, t0] };
	const R = Array.from({length: 200}, (_, k) => run(k)), J = R.filter(x => x[0] != null);
	ok('34. a hunted ship that finds a hunter behind it jumps about half the time, eight seconds after, and never unhunted', J.length > 75 && J.length < 125 && J.every(x => Math.abs(x[0] - 8) < 0.25), [J.length, J[0]]);
	const C = K.make({}, 'x'); C.first = false; C.next = 1e9; const c = K.spawn(C, world, {role: 'target', p: [1e9, 0, 0], v: 3e7, f: [1, 0, 0], from: world.places[0], to: {name: 'far', p: [1e13, 0, 0], stop: 1}, breaker: null}), h = Object.assign(at(9.5e8, 3e7), {id: 'h', role: 'pirate', breaker: C1}); c.flees = true; for (let i = 0; i < 50; i++) K.step(C, 0.1, world, null, {}); const mid = c.jc; K.begin(C, h, c, {skill: 1});
	ok('35. caught by a cruisebreaker while it charges, it must begin again', mid > 2.9 && mid < 3.1 && c.jc === null, [mid, c.jc]);
	const w9 = K.WORDS, langs = ['es', 'pt', 'fr', 'de', 'ru', 'zh', 'ja', 'ko'], bad9 = Object.keys(w9).filter(k => langs.some(l => !w9[k][l] || (k.match(/\{\w+\}/g) || []).some(v => !w9[k][l].includes(v))));
	ok('36. every line of it in all nine languages, with what is put into it', !bad9.length, bad9);
}
/* (the owner, 2026-12-29) a ship in cruise is a pulsing point of light with a luminescent trail; the scanners reach in cruise */
{
	const L = K.LIGHT, ps = Array.from({length: 280}, (_, i) => K.pulse(i * 0.01, 'a1')), same = K.pulse(0.3, 'a1') == K.pulse(0.3 + L.period, 'a1') || Math.abs(K.pulse(0.3, 'a1') - K.pulse(0.3 + L.period, 'a1')) < 1e-9;
	ok('L1. the point pulses: between 1 - depth and 1 + depth, once a period, each ship in its own time; steady when less flashing is asked', Math.abs(Math.min(...ps) - (1 - L.depth)) < 0.01 && Math.abs(Math.max(...ps) - (1 + L.depth)) < 0.01 && same && Math.abs(K.pulse(0.3, 'a1') - K.pulse(0.3, 'b2')) > 0.01 && K.pulse(0.3, 'a1', true) === 1 && K.pulse(9, 'zz', true) === 1, [Math.min(...ps), Math.max(...ps)]);
	const tr = Array.from({length: L.glows}, (_, i) => K.trail(i + 1, L.glows, 2)), calm = Array.from({length: L.glows}, (_, i) => K.trail(i + 1, L.glows, 2, true));
	ok('L2. the trail fades to nothing at its end, is never dark near the ship, and its light moves down it; steady when asked', tr.every(a => a >= 0 && a <= 1) && tr[L.glows - 1] === 0 && tr[0] > 0.55 && calm.every((a, i) => !i || a < calm[i - 1]) && K.trail(5, L.glows, 2) != K.trail(5, L.glows, 2.3) && K.trail(5, L.glows, 2, true) == K.trail(5, L.glows, 2.3, true), [tr[0], tr[L.glows - 1]]);
	ok('L3. its colour is the HUD\'s for how it stands to you; a Riftborn has its own', ['wing', 'friend', 'neutral', 'hostile', 'wingfoe'].every(st => K.lightCol(st).length == 3) && new Set(['wing', 'friend', 'neutral', 'hostile', 'wingfoe'].map(st => K.lightCol(st).join())).size == 5 && K.lightCol('hostile', 'riftborn').join() == L.cols.riftborn.join() && K.lightCol('whatever').join() == L.cols.neutral.join() && K.lightCol('hostile')[0] > 0.8 && K.lightCol('friend')[1] > 0.8);
	ok('L4. the scanners reach ten seconds of your own flight in cruise, a third of sight, and never less than a third of its least', K.scanIn(10 * 3e6, 3e6) && !K.scanIn(10.01 * 3e6, 3e6) && K.SCAN.reach * 3 == K.SIGHT.reach && K.scanIn(K.SIGHT.least / 3, 10) && !K.scanIn(K.SIGHT.least / 3 + 1, 10) && K.SCAN.secs == 3);
}
console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
