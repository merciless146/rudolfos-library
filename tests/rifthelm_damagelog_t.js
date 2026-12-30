/* Rifthelm: the damage box's log (damagelog.js; docs/plan-rifthelm-big-ships.md, Part 2), and the shots that end without a hit.
     node tests/rifthelm_damagelog_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const Dl = require(W + '/damagelog.js'), C = require(W + '/combat.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (x !== undefined ? ' - ' + JSON.stringify(x).slice(0, 500) : '')) } };
{ const L = Dl.create(); Dl.add(L, {t: 1, out: true, who: 'Reaver', kind: 'pulse', shield: 1.44, hull: 0});
	const a = Dl.lines(L, 1.1)[0];
	ok('1. a hit of yours: outgoing, on whom, with what, the damage to its shields written', a.out && !a.miss && a.who == 'Reaver' && a.kind == 'pulse' && a.shield == '1.4' && a.hull == '' && a.n == 1 && a.a == 1, a);
	for (let i = 1; i <= 6; i++) Dl.add(L, {t: 1 + i * 0.07, out: true, who: 'Reaver', kind: 'pulse', shield: 1.44, hull: i == 6 ? 0.5 : 0});
	const b = Dl.lines(L, 1.5);
	ok('2. a burst is one line: its damage added, its shots counted; shields and hull each their own amount', b.length == 1 && b[0].n == 7 && b[0].shield == '10' && b[0].hull == '0.5', b);
	Dl.add(L, {t: 1.5, out: true, who: 'Reaver', kind: 'gatling', shield: 0, hull: 3}); Dl.add(L, {t: 1.5, out: true, who: 'Warden', kind: 'pulse', shield: 2, hull: 0}); Dl.add(L, {t: 1.5, out: false, who: 'Reaver', kind: 'pulse', shield: 4, hull: 0}); Dl.add(L, {t: 1.5, out: true, who: 'Reaver', kind: 'pulse', miss: true, shield: 9});
	const c = Dl.lines(L, 1.6);
	ok('3. another weapon, another ship, the other way and a miss are lines of their own; a miss has no amounts', c.length == 5 && c[1].kind == 'gatling' && c[1].hull == '3.0' && c[2].who == 'Warden' && !c[3].out && c[4].miss && c[4].shield == '' && c[4].hull == '', c);
	Dl.add(L, {t: 2.4, out: true, who: 'Reaver', kind: 'pulse', shield: 1, hull: 0});
	ok('4. after half a second without one, the next shot begins a new line', Dl.lines(L, 2.5).length == 6 && Dl.lines(L, 2.5)[5].n == 1);
	ok('5. a hit that did no damage is not a line', Dl.add(L, {t: 2.5, out: true, who: 'x', kind: 'disruptor', shield: 0, hull: 0}) === null && Dl.lines(L, 2.5).length == 6);
	for (let i = 0; i < 10; i++) Dl.add(L, {t: 3 + i, out: false, who: 'S' + i, kind: 'heavy', shield: 0, hull: 20 + i});
	const d = Dl.lines(L, 12.2);
	ok('6. it keeps the last eight, shows a line six seconds from its last shot, and fades it over the last second and a half', L.lines.length <= Dl.LOG.keep && d.length == 6 && d[0].who == 'S4' && d[0].a < 0.6 && d[0].a > 0.4 && d[5].a == 1 && d[5].hull == '29', d.map(x => [x.who, x.a]));
	ok('7. with reduced motion a line does not fade: it is there, then gone', Dl.lines(L, 12.2, true).every(x => x.a == 1));
	ok('8. amounts: a decimal under ten, whole above', Dl.amount(0.44) == '0.4' && Dl.amount(9.94) == '9.9' && Dl.amount(9.96) == '10' && Dl.amount(149.6) == '150') }
/* the shots that end without a hit (combat.js stepProjectiles' sixth) */
{ const ship = (id, p) => ({id, s: {p, v: [0, 0, 0], radius: 10, q: [0, 0, 0, 1]}, cs: {dead: false}}), far = ship('a', [0, 0, 1000]);
	const ray = (dir) => ({kind: 'pulse', p: [0, 0, 0], dir, range: 2500, ray: true, ttl: 1, dmg: 1, owner: 'me'}), gone = [], beams = [];
	const h1 = C.stepProjectiles([ray([0, 0, 1])], [far], 0.016, beams, gone), n1 = gone.length, h2 = C.stepProjectiles([ray([0, 1, 0])], [far], 0.016, beams, gone);
	ok('9. a laser that meets a ship is a hit, and one that meets nothing is given as gone', h1.length == 1 && n1 == 0 && h2.length == 0 && gone.length == 1 && gone[0].kind == 'pulse');
	const round = {kind: 'gatling', p: [0, 500, 0], v: [0, 2200, 0], ttl: 0.03, dmg: 0.5, owner: 'me'}, list = [round], g2 = []; C.stepProjectiles(list, [far], 0.016, null, g2); const mid = g2.length; C.stepProjectiles(list, [far], 0.016, null, g2);
	ok('10. a round is gone when it has run out, not before; and without the sixth nothing changes', mid == 0 && g2.length == 1 && list.length == 0 && C.stepProjectiles([ray([0, 1, 0])], [far], 0.016).length == 0) }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
