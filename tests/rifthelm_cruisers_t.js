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
console.log(P + ' passed, ' + F + ' failed'); process.exit(F ? 1 : 0);
