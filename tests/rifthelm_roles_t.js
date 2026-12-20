/* Rifthelm 0.9.52: ships' role profiles (apps/rudolf-rifthelm/www/roles.js; docs/plan-rifthelm-roles.md Part 1), in node.
     node tests/rifthelm_roles_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const S = require(path.join(DIR, 'ships.js')), Ro = require(path.join(DIR, 'roles.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d ? ' - ' + JSON.stringify(d) : '')) } };
try {
	const stock = S.ships(), pre = S.precursors(), A = Ro.all();
	ok('1. every ship rated, the 40 sold and the 4 Precursor ships, each value in 0.06–1', stock.concat(pre).every(s => A[s.id] && A[s.id].length == 3 && A[s.id].every(v => v >= Ro.FLOOR && v <= 1)) && Object.keys(A).length == 44, Object.keys(A).length);
	const sizes = [...new Set(stock.map(s => s.size))];
	ok('2. in every size class a ship sold leads each axis at 1 (where any ship has it at all)', sizes.every(z => [0, 1, 2].every(k => { const g = stock.filter(s => s.size == z); return g.every(s => Ro.raw(s)[k] == 0) || g.some(s => A[s.id][k] == 1) })), sizes);
	const r = id => Ro.rate(id), big = id => r(id).indexOf(Math.max(...r(id)));
	ok('3. known shapes: fighters and warships point to combat, haulers to trade, scouts and explorers to exploration', ['kestrel', 'dart', 'pike', 'shrike', 'halberd', 'warden', 'sovereign'].every(id => big(id) == 0) && ['packet', 'drover', 'caravel', 'leviathan', 'burrow', 'delver', 'atlas'].every(id => big(id) == 1) && ['mote', 'finch', 'seeker', 'pilgrim'].every(id => big(id) == 2), ['kestrel', 'packet', 'mote'].map(r));
	ok('4. the concept\'s numbers: the Griffin (corsair) 0.77, 0.22, 0.42; the Dodo (wren) 0.38, 0.34, 0.47', JSON.stringify(r('corsair').map(v => +v.toFixed(2))) == '[0.77,0.22,0.42]' && JSON.stringify(r('wren').map(v => +v.toFixed(2))) == '[0.38,0.34,0.47]', [r('corsair'), r('wren')]);
	ok('5. a Precursor ship measured against the ships sold of its size, kept at 1 at most (the Anomalocaris leads M combat)', r('anomalocaris')[0] == 1 && pre.every(s => A[s.id].every(v => v <= 1)));
	ok('6. a ship with no hold, no guns or no jump drive sits at the floor on that axis, never folded flat', r('kestrel')[1] == Ro.FLOOR && r('kestrel')[2] == Ro.FLOOR && r('mote')[0] == Ro.FLOOR);
	ok('7. the same each time (cached, and worked out again the same)', JSON.stringify(Ro.all()) == JSON.stringify(A));
} catch (e) { ok('the test ran', false, String(e.stack || e)) }
console.log(`\n${P} passed, ${N} failed`); process.exit(N ? 1 : 0);
