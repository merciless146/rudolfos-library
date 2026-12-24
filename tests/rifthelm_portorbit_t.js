/* Rifthelm 0.9.103 (the owner, 2026-12-24: "Orbital starports are traveling in orbit too fast. They need to go about a
   twentieth of the speed they are currently set to orbit at"): how fast a port passes over its turning world, and a ship
   holding still near a spinning port staying where it is.
     node tests/rifthelm_portorbit_t.js */
const path = require('path'), W = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const Sc = require(W + '/scene.js'), F = require(W + '/factions.js'), Fl = require(W + '/flight.js'), G = require(W + '/galaxy.js'), T = require(W + '/travel.js');
let P = 0, X = 0; const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { X++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const V = Sc.v, ship = {length: 20, speed: 220, agility: 60}, day = 200;
/* ports of many systems over their worlds: the speed over the ground, measured from where the ground under one goes in 100 s */
const rows = [], seen = {};
for (const m of F.majors()) for (const s of G.starsNear(m.star.x, m.star.y, m.star.z, 9).slice(0, 15)) {
	if (seen[s.id]) continue; seen[s.id] = 1; const p = T.portFor(s, day); if (!p) continue;
	const sc = Sc.build(s, {day, port: p.cls, portWorld: p.world, portField: p.field}), b = sc.station.world; if (!b) continue;
	const d = V.sub(sc.station.c, b.pos), l0 = Sc.localDir(sc, b, V.norm(d), 5000), l1 = Sc.localDir(sc, b, V.norm(d), 5100), full = V.len(V.cross(V.mul(b.axis, 2 * Math.PI / b.period), d));
	rows.push({n: sc.station.name, full, now: V.len(V.sub(l1, l0)) * V.len(d) / 100, frame: V.len(Fl.frameAt(Sc.worldFrame(b), sc.station.c).v)});
}
const fast = rows.filter(r => r.full > 20);
ok('1. every port passes over its world\'s ground at a twentieth of the world\'s own rate (' + fast.length + ' ports; the fastest ' + Math.round(Math.max(...rows.map(r => r.full))) + ' m/s before, ' + Math.round(Math.max(...rows.map(r => r.now))) + ' now)', fast.length > 20 && fast.every(r => Math.abs(r.now / r.full - 0.05) < 0.001), fast.slice(0, 3));
ok('2. the frame a ship flies in over the ground turns at the same rate as the ground', fast.every(r => Math.abs(r.frame / r.now - 1) < 0.01), fast.slice(0, 3));
{ const sc = Sc.build(F.majors()[0].star, {day}), b = sc.bodies.find(x => x.kind == 'planet' && !x.locked) || sc.bodies[1], q = b.period / 4 / 86400, turn = Sc.turnOf(b, day + q, 0) - Sc.turnOf(b, day, 0);
  ok('3. from day to day a world still turns at its own rate (a quarter of its day on, a quarter turn)', Math.abs(((turn / (2 * Math.PI)) % 1 + 1) % 1 - (b.period < 0 ? 0.25 : 0.25)) < 1e-6, turn) }
/* flight assist, hands off, near each class of port */
const still = (cls, at, secs) => { const st = Sc.build(F.majors()[0].star, {day, port: cls}).station, s = Fl.create(ship, {p: Sc.toWorldPt(st, at)}), p0 = s.p.slice();
	for (let i = 0; i < 60 * secs; i++) Fl.step(s, {pitch: 0, yaw: 0, roll: 0, throttle: 0, strafe: [0, 0], thrust: 0}, 1 / 60, Sc.nearFrame(st, s.p)); return {moved: V.len(V.sub(s.p, p0)), v: V.len(s.v), w: V.len(s.w), s, st} };
for (const cls of ['trefoil', 'bloom', 'anchorage', 'halo']) { const r = [[800, 0, 0], [0, 2500, 0], [5000, 0, 900], [0, 300, 500]].map(a => still(cls, a, 30)); ok('4. ' + cls + ': a ship holding still near it stays where it is for 30 s (it was flung round at up to 1,000 m/s)', r.every(x => x.moved < 1 && x.v < 0.1), r.map(x => [x.moved, x.v])) }
{ const st = Sc.build(F.majors()[0].star, {day, port: 'trefoil'}).station, r = still('trefoil', [0, 0, st.def.dock.z + 60], 30);
  ok('5. on the run in to a spinning mouth, it still turns with the port, as docking needs', Math.abs(r.w - st.spin) < 0.01 && r.moved < 1, {w: r.w, spin: st.spin, moved: r.moved}) }
console.log(P + '/' + (P + X) + ' passed'); process.exit(X ? 1 : 0);
