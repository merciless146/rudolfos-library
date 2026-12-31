/* Rifthelm: the Orbital Strike Suite's rules (orbit.js OSS; docs/plan-rifthelm-big-ships.md, Part 10).
     node tests/rifthelm_oss_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www'), Ob = require(W + '/orbit.js'), O = require(W + '/outfit.js'), S = require(W + '/ships.js'), Hm = require(W + '/helm.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (x !== undefined ? ' - ' + JSON.stringify(x).slice(0, 700) : '')) } };
const K = Ob.OSS, hull = id => S.ships().find(h => h.id == id);
/* the module */
{ const big = hull('warden'), small = hull('kestrel'), m = {id: 'oss', size: 1, grade: 'C'}, bf = O.stock(big), i = bf.internal.findIndex(x => !x), on = O.install(big, bf, {cat: 'internal', i}, m), sf = O.stock(small), off = O.install(small, sf, {cat: 'internal', i: 0}, m);
	ok('1. the module: internal, size 1, 400,000 SU, fitted to a big hull and refused to a small one', O.CAT.oss.cat == 'internal' && O.CAT.oss.sizes.join() == '1,1' && O.price(m) == 400000 && on.ok && !off.ok && /Large, X-Large or Capital/.test(off.why), [O.price(m), on, off]);
	const fit = on.fit || (bf.internal[i] = m, bf); ok('2. fitted, the ship has the suite; without it, not', O.derive(big, fit).oss === true && O.derive(big, O.stock(big)).oss === false);
	const sl = Hm.slots([], {}, {strike: 2}), none = Hm.slots([], {}, {}); ok('3. its slot says how many strikes are asked for, and is there only with the suite', sl.some(x => x.id == 'strike' && x.n == 2) && !none.some(x => x.id == 'strike')) }
/* the strike's strength */
{ const a = Ob.strikeOf(K.lance), b = Ob.strikeOf(K.lance * 4), c = Ob.strikeOf(K.lance * 100), d = Ob.strikeOf(K.lance / 16), e = Ob.strikeOf(0);
	ok('4. a ship with today\'s lance\'s worth makes today\'s strike: lethal inside 6 m, nothing past 12 m', a.lethal == 6 && a.none == 12);
	ok('5. the circle grows with the square root of the weapons\' damage, up to twice for a full broadside, and no smaller than half', b.lethal == 12 && c.lethal == 12 && c.none == 24 && d.lethal == 3 && e.lethal == 3 && Ob.strikeOf(K.lance * 2).lethal > 8 && Ob.strikeOf(K.lance * 2).lethal < 9, [b, c, d]) }
/* requests */
{ const g = Ob.ground('t1', 0), site = [0, 0, 1], ev = []; let t = 0; g.held = 'def'; for (; t < 600; t += 0.5) { g.t = t; for (const e of Ob.requests(g, 0.5, site)) ev.push(Object.assign({at: t}, e)) }
	const asked = ev.filter(e => e.e == 'asked'), lapsed = ev.filter(e => e.e == 'lapsed'), gaps = asked.slice(1).map((e, i) => e.at - asked[i].at);
	ok('6. the side that does not hold the cannon asks, one request each 60 to 120 s', asked.length >= 4 && asked.every(e => e.r.side == 'att') && gaps.every(x => x >= 59 && x <= 121), gaps);
	ok('7. a request stands 45 s, then lapses', lapsed.length >= 3 && lapsed.every(e => Math.abs(e.at - e.r.t0 - 45) <= 0.5) && g.req.list.length <= 1, lapsed.map(e => e.at - e.r.t0));
	ok('8. each is a point on the world close by the battle', asked.every(e => Math.abs(Math.hypot(...e.r.dir) - 1) < 1e-9 && e.r.dir[2] > 0.9999 && e.r.dir[2] < 1) && new Set(asked.map(e => e.r.dir.join())).size == asked.length);
	const g2 = Ob.ground('t2', 0); g2.held = null; let n2 = 0; for (let t = 0; t < 300; t += 0.5) { g2.t = t; n2 += Ob.requests(g2, 0.5, site).length } ok('9. with nobody holding the cannon nobody is pressed: no requests', n2 == 0) }
/* answering */
{ let turned = 0, N = 200; for (let i = 0; i < N; i++) { const g = Ob.ground('a' + i, 0); g.held = 'def'; g.t = 10; g.req = {next: 99, n: 1, list: [{id: 'sr1', side: 'att', dir: [0, 0, 1], t0: 5}]}; const r = g.req.list[0], x = Ob.answer(g, r); if (x) { turned++; if (!(g.turn && g.turn.side == 'att')) turned = -999 } if (g.req.list.length || !r.gone) turned = -999 }
	ok('10. an answered request is taken off, and is that side\'s strike on the ground: its push for the cannon follows 85 times in 100', turned / N > 0.75 && turned / N < 0.95, turned / N);
	const g = Ob.ground('b', 0); g.held = 'att'; g.req = {next: 9, n: 1, list: [{id: 'x', side: 'att', dir: [0, 0, 1], t0: 0}]}; ok('11. for the side that holds the cannon already it changes nothing on the ground', Ob.answer(g, g.req.list[0]) === false && !g.turn) }
/* reach */
{ const R = 6e6, c = [0, 0, 0], dir = [0, 0, 1], at = (alt, ang) => [Math.sin(ang) * (R + alt), 0, Math.cos(ang) * (R + alt)];
	ok('12. from under 300 km with the point over the horizon the ship can strike; higher, or with the world in the way, not (and it says which)', Ob.strikeReach(at(80000, 0), c, R, dir).ok && Ob.strikeReach(at(299000, 0.1), c, R, dir).ok && Ob.strikeReach(at(301000, 0), c, R, dir).why == 'far' && Ob.strikeReach(at(80000, 1.2), c, R, dir).why == 'horizon', [Ob.strikeReach(at(80000, 1.2), c, R, dir)]) }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
