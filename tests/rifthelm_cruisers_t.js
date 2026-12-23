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
console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
