/* Rifthelm 0.9.53: the shipyard's size profile (apps/rudolf-rifthelm/www/sizeview.js; docs/plan-rifthelm-roles.md Part 2),
   in node: the wireframes' edges and sizes, the reference objects, Automatic's choice, the scene and the words.
     node tests/rifthelm_sizeview_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const S = require(path.join(DIR, 'ships.js')), Me = require(path.join(DIR, 'meshes.js')), V = require(path.join(DIR, 'sizeview.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d ? ' - ' + JSON.stringify(d) : '')) } };
try {
	const bx = V.edges(Me.box([0, 0, 0], [1, 2, 3], [1, 1, 1, 0]));
	ok('1. a box\'s wireframe: its 12 edges (the faces\' diagonals left out)', bx.length == 12, bx.length);
	const all = S.ships().concat(S.precursors()), bad = all.filter(s => { const b = V.bounds(V.edges(Me.ship(s.length, 'high'))).size; return Math.abs(b[2] / s.length - 1) > 0.01 || Math.abs(b[0] / s.length - 0.72) > 0.01 || Math.abs(b[1] / s.length - 0.28) > 0.01 });
	ok('2. every ship\'s wireframe as long as the ship in z (within 1%), 0.72 of it wide and 0.28 high (meshes.js\'s one wedge)', bad.length == 0, bad.map(s => s.id));
	const want = {person: 1.8, car: 4.5, elephant: 6.5, bus: 12, whale: 30, airliner: 70, pitch: 105, carrier: 330, tanker: 460, tower: 830};
	ok('3. the ten references at their real sizes (their longest side, within 1%)', V.REFS.length == 10 && V.REFS.every(r => Math.abs(V.refLen(r) / want[r.id] - 1) < 0.01), V.REFS.map(r => [r.id, V.refLen(r)]));
	ok('4. each reference drawn (lines in it), the same each time it is made', V.REFS.every(r => { const L = r.make(); return L.length >= 8 && JSON.stringify(L) == JSON.stringify(r.make()) }));
	const pick = id => V.auto(S.hull(id).length, S.hull(id).length).map(r => r.id).join();
	ok('5. Automatic: a car by the Dodo, a bus by the Griffin, an airliner by the Warden, the skyscraper by the Kraken (tyrant), a person by the Mothman', pick('wren') == 'car' && pick('corsair') == 'bus' && pick('warden') == 'airliner' && pick('tyrant') == 'tower' && pick('mote') == 'person', ['wren', 'corsair', 'warden', 'tyrant', 'mote'].map(pick));
	ok('6. Automatic: ships more than eight times apart get a second reference for the smaller; closer ones one', V.auto(9, 2200).map(r => r.id).join() == 'tower,car' && V.auto(9, 55).length == 1);
	ok('7. never a reference longer than the larger ship', S.ships().every(s => V.auto(s.length, s.length).every(r => V.refLen(r) <= s.length * 1.001)));
	const corsair = V.bounds(V.edges(Me.ship(55, 'high'))).size;
	ok('8. the words: sizes to a tenth under 100 m, whole metres above, kilometres past 1,000 m; the ratio', V.sizeText(corsair) == 'X 39.6 m · Y 15.4 m · Z 55.0 m' && V.metres(616.2) == '616 m' && V.metres(1584) == '1.58 km' && V.ratioText('Griffin', 55, 'Dodo', 9) == 'Griffin is 6.1 times your Dodo\'s length.' && V.ratioText('Kraken', 2200, 'Dodo', 9) == 'Kraken is 244 times your Dodo\'s length.' && V.refText(V.refById('elephant')) == '3.2 m tall, 6.5 m long', V.sizeText(corsair));
	const sc = V.scene([{lines: V.edges(Me.ship(55, 'high'))}, {lines: V.edges(Me.ship(9, 'high'))}, {lines: V.refById('bus').make()}]);
	const B = sc.items.map(it => V.bounds(it.lines));
	ok('9. the scene: side by side in x without touching, every bottom on the floor, centred', B.every(b => Math.abs(b.lo[1]) < 1e-6) && B[0].hi[0] < B[1].lo[0] && B[1].hi[0] < B[2].lo[0] && Math.abs(sc.lo[0] + sc.hi[0]) < 1e-6, B.map(b => [b.lo[0], b.hi[0]]));
	const z = V.fit(sc, {yaw: 0.61, pitch: 0.35, zoom: 1}, 300, 170), Pj = V.project(sc, {yaw: 0.61, pitch: 0.35, zoom: z}, 300, 170);
	const inView = sc.items.every(it => it.lines.every(s => s.every(v => { const p = Pj(v); return p && p[0] >= 0 && p[0] <= 300 && p[1] >= 0 && p[1] <= 170 })));
	ok('10. framed: every line inside the canvas at the fitted zoom', inView && z >= 0.6 && z <= 10, z);
} catch (e) { ok('the test ran', false, String(e.stack || e)) }
console.log(`\n${P} passed, ${N} failed`); process.exit(N ? 1 : 0);
