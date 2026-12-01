/* Ember Reach's guns you can see and their spool (0.8.2), in node: arms.js's models on each hardpoint, aiming where
   their gun aims (a turret turning at its own speed, back to rest after a while), a gatling's barrels spinning; tracers,
   beams with a core in a halo, missiles' trails; hits blue on shields and orange on a hull; combat.js's gatling spool
   (a third of a second before the first round); sub-targets (where each module sits; a sub-target taking most of the
   damage that reaches the modules).
     node tests/emberreach_arms_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-emberreach/www'), req = n => require(path.join(DIR, n));
const C = req('combat.js'), Fl = req('flight.js'), S = req('ships.js'), O = req('outfit.js'), Ar = req('arms.js'), M = req('modules.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const hull = id => S.ships().find(h => h.id == id);
const mk = id => { const h = hull(id), d = O.derive(h), s = Fl.create(h, {p: [0, 0, 0], q: [1, 0, 0, 0], v: [0, 0, 0]}); s.radius = h.length / 2; const cs = C.state(d); cs.id = 'me'; return {h, s, cs} };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = v => { const l = Math.hypot(...v); return v.map(x => x / l) };
try {
	const ms = Ar.meshes();
	ok('1. a model for every family of gun: lasers, heavy lasers, gatlings (body and barrels), the mass driver (and charged), mining lasers, and a turret\'s ring', ['arm:laser:pulse', 'arm:laser:burst', 'arm:heavy:heavy', 'arm:gatling', 'arm:barrels', 'arm:driver', 'arm:driver:on', 'arm:mining:mining', 'arm:base'].every(k => ms[k] && ms[k].count() > 8));
	/* a Kestrel's guns on its hardpoints */
	const K = mk('kestrel'), out = []; Ar.frame(K.s, K.cs, K.h.length, 0, 1 / 60, out, []);
	const guns = K.cs.load.guns.filter(g => Ar.KINDS[g.kind]);
	ok('2. each gun is drawn on its hardpoint, pointing along the nose (fixed), a gatling with its barrels', out.length >= guns.length && out.every(it => dot(it.f, [0, 0, 1]) > 0.99) && (guns.some(g => C.isGatling(g.kind)) ? out.some(it => it.id == 'arm:barrels') : true) && out.every(it => it.scale > 0.5 && it.scale <= K.h.length * 0.2 + 1e-9), out.map(it => it.id));
	/* a turret aims, turning at its own speed, and goes back to rest */
	const B = mk('bulwark'), g = B.cs.load.guns.find(x => x.mount == 'turret' && x.face == 'port'), left = {p: [-1500, 0, 0], v: [0, 0, 0], id: 't', r: 10};
	C.fireTurrets(B.cs, B.s, 0, [left], []);
	const o1 = []; Ar.frame(B.s, B.cs, B.h.length, 0.05, 0.05, o1, []); const look1 = g.look.slice();
	for (let t = 0.1; t < 1; t += 0.05) Ar.frame(B.s, B.cs, B.h.length, t, 0.05, [], []); const look2 = g.look.slice();
	for (let t = 1; t < 4; t += 0.05) Ar.frame(B.s, B.cs, B.h.length, t, 0.05, [], []); const look3 = g.look.slice();
	ok('3. a port turret swings to its target at its own speed (not at once), and back to rest a while after its last shot', dot(look1, [-1, 0, 0]) < 0.95 && dot(look2, [-1, 0, 0]) > 0.99 && dot(look3, [-1, 0, 0]) < 0.9 && o1.some(it => it.id == 'arm:base'), {look1, look2, look3});
	/* the gatling's spool */
	const G = C.state(Object.assign({}, hull('kestrel'), {guns: ['gatling']})), Gs = Fl.create(hull('kestrel')); Gs.radius = 6;
	const shots = [];
	C.fire(G, Gs, 0, null, shots); const first = shots.length;
	for (let t = 1 / 30; t < 0.29; t += 1 / 30) { G.load.guns[0].cool = 0; C.fire(G, Gs, t, null, shots) } const before = shots.length;
	G.load.guns[0].cool = 0; C.fire(G, Gs, 0.31, null, shots); const after = shots.length;
	const spinNow = C.spinOf(G.load.guns[0], 0.31), spinLater = C.spinOf(G.load.guns[0], 0.31 + C.GATLING.keep + C.GATLING.spinDown + 0.1);
	ok('4. a gatling spools up a third of a second before its first round, its barrels at full spin, then running down when you stop', first == 0 && before == 0 && after == 1 && spinNow > 0.99 && spinLater == 0, {first, before, after, spinNow, spinLater});
	const shots2 = []; C.fire(G, Gs, 0.31 + 0.1, null, shots2);
	ok('5. ...and kept firing, it stays spun (no second spool)', shots2.length == 1 || G.load.guns[0].cool > 0);
	/* what flies */
	const gl = [], round = {kind: 'gatling', p: [0, 0, 200], v: [0, 0, 1200], from: [0, 0, 0], owner: 'me'}, beam = {a: [0, 0, 0], b: [0, 0, 600], kind: 'pulse', t: 0}, mis = {kind: 'missile', p: [0, 0, 50], v: [0, 0, 300], owner: 'me'};
	Ar.shots([round], [beam], 0, gl); const tracer = gl.filter(x => x.pos[2] < 200 && x.pos[2] >= 200 - 30).length;
	const cores = gl.filter(x => x.radius < 1), halos = gl.filter(x => x.radius > 1.5 && x.alpha < 0.6);
	for (let i = 0; i < 10; i++) { mis.p = [0, 0, 50 + i * 10]; Ar.shots([mis], [], 0, []) }
	ok('6. a round leaves a tracer back along its path; a laser\'s beam is a hot core in a coloured halo; a missile leaves a trail', tracer >= 4 && cores.length > 3 && halos.length > 3 && mis.trail.length == 10);
	const bm = []; Ar.impact([0, 0, 0], 0, false, false, bm); const bm2 = []; Ar.impact([0, 0, 0], 0, true, false, bm2);
	ok('7. a hit on shields is a blue ripple; on a hull, orange sparks', bm.length == 1 && bm[0].col[2] > bm[0].col[0] && bm2.length > 2 && bm2[0].col[0] > bm2[0].col[2]);
	/* sub-targets */
	const T = mk('shrike'), eng = C.subPoint(T.s, T.h.length, 'engines'), sen = C.subPoint(T.s, T.h.length, 'sensors');
	ok('8. sub-targets sit where they belong: the engines at the stern, the sensors at the nose', eng[2] < -T.h.length * 0.4 && sen[2] > T.h.length * 0.35);
	const shieldsHurt = focus => { const T2 = mk('shrike'); T2.cs.shield = 0; T2.cs.hull = 1e6; T2.cs.hullMax = 1e6; let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 6; i++) C.damage(T2.cs, 8, 'gatling', i, rnd, focus); const m = M.get(T2.cs.fit, 'shields'); return 1 - m.hp / m.max };
	const aimed = shieldsHurt('shields'), unaimed = shieldsHurt(null);
	ok('9. a sub-targeted module takes most of the damage that reaches the modules (far more than when the whole ship is the target)', aimed > 0.3 && aimed > unaimed * 3, {aimed, unaimed});
} catch (e) { N++; console.log('FAIL (error) ' + (e.stack || e)) }
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
