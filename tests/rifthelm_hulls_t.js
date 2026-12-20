/* Rifthelm's big hulls colliding by their shape (0.7.8, duel.js contact / shipRock / hullNear), in node: L, XL and
   capital ships collide by their hull's wedge, not a ball round them (a capital ship's was 1.6 km to 2.2 km across);
   smaller ships keep their ball; asteroids push a big ship by its hull too; and the wedge matches the drawn hull. And
   weapons hit a big ship by its hull too (combat.js hullRay): lasers and rounds.
     node tests/rifthelm_hulls_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const C = req('combat.js'), O = req('outfit.js'), Du = req('duel.js'), Fl = req('flight.js'), S = req('ships.js'), Me = req('meshes.js'), Sc = req('scene.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
const hull = id => S.ships().find(h => h.id == id);
const st = (id, p, v, q) => { const h = hull(id), s = Fl.create(h, {p, q: q || [1, 0, 0, 0], v: v || [0, 0, 0]}); s.radius = Math.max(2, h.length / 2); s.mass = Math.pow(h.length / 10, 3); return {s, L: h.length} };
try {
	const T = hull('tyrant'), W = T.length * 0.36;
	/* beside a capital ship's middle (z 0: the wedge 0.36 of its length wide each side there, x 400): 700 m out */
	const cap = st('tyrant', [0, 0, 0]), fly = st('shrike', [700, 0, 0], [-50, 0, 0]);
	const old = Du.bump(Object.assign({}, fly.s, {p: fly.s.p.slice(), v: fly.s.v.slice()}), Object.assign({}, cap.s, {p: cap.s.p.slice(), v: cap.s.v.slice()}));
	const now = Du.contact(fly.s, fly.L, cap.s, cap.L);
	ok('1. 700 m off a capital ship\'s side: the old ball hit (it was ' + Math.round(cap.s.radius) + ' m round), the hull doesn\'t', old && old.impact > 0 && !now, {old, now});
	/* into its side at 50 m/s */
	const f2 = st('shrike', [W * 0.5 + 10, 0, 0], [-50, 0, 0]), c2 = st('tyrant', [0, 0, 0]), b2 = Du.contact(f2.s, f2.L, c2.s, c2.L);
	ok('2. into its side: the fighter is stopped and bounced off; it takes nearly all the knock, the capital ship barely moves', b2 && b2.impact > 40 && f2.s.v[0] > 0 && b2.a > 30 * b2.b && Math.abs(c2.s.v[0]) < 0.01, {b2, v: f2.s.v, cv: c2.s.v});
	/* ahead of the nose: free until it's at the tip */
	const nose = st('shrike', [0, 0, T.length / 2 + 40], [0, 0, -30]), cn = st('tyrant', [0, 0, 0]);
	const nose2 = st('shrike', [0, 0, T.length / 2 + 5], [0, 0, -30]);
	ok('3. ahead of its nose: clear 40 m out (the ball reached a kilometre and more past it); a hit at the tip', !Du.contact(nose.s, nose.L, cn.s, cn.L) && !!Du.contact(nose2.s, nose2.L, st('tyrant', [0, 0, 0]).s, T.length));
	/* inside it: out through the nearest face */
	const inn = st('shrike', [0, T.length * 0.14 / 1.55 - 5, 0]), ci = st('tyrant', [0, 0, 0]); Du.contact(inn.s, inn.L, ci.s, ci.L);
	ok('4. a ship caught inside the hull is pushed out through the nearest face (here the top)', inn.s.p[1] > T.length * 0.14 / 1.55 && Math.abs(inn.s.p[0]) < 1, inn.s.p);
	/* turned 90°: the fighter 700 m off is now on its long axis, inside the hull's length */
	const q90 = [Math.cos(Math.PI / 4), 0, Math.sin(Math.PI / 4), 0], cr = st('tyrant', [0, 0, 0], null, q90), fr = st('shrike', [700, 0, 0], [-50, 0, 0]);
	ok('5. the hull follows the ship\'s heading: turned end-on to the fighter, the same 700 m is now hull', Math.abs(Fl.forward(cr.s)[0]) > 0.99 && !!Du.contact(fr.s, fr.L, cr.s, cr.L));
	/* small against small: as before */
	const a1 = st('shrike', [0, 0, 0], [10, 0, 0]), b1 = st('pike', [30, 0, 0]), a2 = st('shrike', [0, 0, 0], [10, 0, 0]), b2b = st('pike', [30, 0, 0]);
	ok('6. two small ships: the same ball as before', JSON.stringify(Du.contact(a1.s, a1.L, b1.s, b1.L)) == JSON.stringify(Du.bump(a2.s, b2b.s)));
	/* two big ships: the bigger by its hull */
	const w1 = st('warden', [0, 0, 0]), w2 = st('bulwark', [hull('warden').length * 0.36 * 0.5 + 20, 0, 0], [-20, 0, 0]);
	ok('7. two big ships side by side touch by the bigger one\'s hull', !!Du.contact(w1.s, w1.L, w2.s, w2.L));
	/* asteroids */
	const rk = {pos: [800, 0, 0], radius: 120}, cs = st('tyrant', [0, 0, 0], [10, 0, 0]), oldR = Du.rockBump(Object.assign({}, cs.s, {p: cs.s.p.slice(), v: cs.s.v.slice()}), rk);
	const nowR = Du.shipRock(cs.s, cs.L, rk);
	const rk2 = {pos: [W * 0.5 + 100, 0, 0], radius: 120}, cs2 = st('tyrant', [0, 0, 0], [20, 0, 0]), hitR = Du.shipRock(cs2.s, cs2.L, rk2);
	ok('8. an asteroid 800 m off a capital ship\'s side: the ball shoved it, the hull isn\'t touched; one against its side pushes it back and bounces it', oldR && !nowR && hitR && hitR.impact > 0 && cs2.s.v[0] < 0 && cs2.s.p[0] < 0, {oldR, nowR, hitR, v: cs2.s.v, p: cs2.s.p});
	/* the wedge is the drawn hull: every vertex of the ship's mesh (its fins and engines aside) lies in it */
	const m = Me.ship(1000, 'low'), V = m.p, stride = 3;
	let inside = 0, total = 0; const h0 = {p: [0, 0, 0], q: [1, 0, 0, 0]};
	for (let i = 0; V && i < V.length; i += stride) { total++; const p = [V[i] * 0.99, V[i + 1] * 0.99, V[i + 2] * 0.99]; const n = Du.hullNear(h0, 1000, p); if (n.inside || Math.hypot(...p.map((x, j) => x - n.p[j])) < 12) inside++ }
	ok('9. the collision wedge is the drawn hull: its vertices lie in it (within 1.2% of its length)', total > 10 && inside / total > 0.9, {inside, total, keys: Object.keys(m)});
	/* weapons: a capital ship (half-length 1,100 m) at the origin, nose along +z; shots fired along -x from 3 km out */
	const tgt = st('tyrant', [0, 0, 0]), ships = [{id: 'cap', s: tgt.s, cs: C.state(O.derive(hull('tyrant')))}], Lh = T.length / 2;
	const laser = (y, z) => { const L = [{ray: true, p: [3000, y, z], dir: [-1, 0, 0], range: 5000, owner: 'me', kind: 'pulse', dmg: 1}]; const h = C.stepProjectiles(L, ships, 1 / 30, []); return h.length ? h[0].proj.p : null };
	const round = (y, z) => { const L = [{p: [3000, y, z], v: [-6000, 0, 0], ttl: 2, owner: 'me', kind: 'driver', dmg: 1}]; let h = []; for (let i = 0; i < 30 && !h.length && L.length; i++) h = C.stepProjectiles(L, ships, 1 / 30, []); return h.length ? h[0].proj.p : null };
	const mid = laser(0, 0), over = laser(400, 0), stern = laser(0, -Lh * 0.98), nearNose = laser(0, Lh * 0.9);
	/* (0.9.55) the dreadnought has its warship outline (hullshape.js): its half width at the middle, the nose and the stern */
	const HS = req('hullshape.js'), O9 = tgt.s.env, wAt = z => HS.at(O9, T.length, z).w;
	ok('10. a laser at its middle hits its hull\'s side (its outline\'s half width there), not the ball 1 km out', O9 && mid && Math.abs(mid[0] - wAt(0)) < 2, {mid, w: O9 && wAt(0)});
	ok('11. one 400 m above its middle (inside the old ball) passes over the hull; near the nose it meets the narrower hull there', !over && (!nearNose || Math.abs(nearNose[0] - wAt(nearNose[2])) < 3), {over, nearNose});
	ok('12. its stern\'s broad corners, beyond the old ball, are hit', stern && Math.abs(stern[0] - wAt(stern[2])) < 5, {stern, w: wAt(stern ? stern[2] : 0)});
	const rm = round(0, 0), ro = round(400, 0);
	ok('13. rounds too: one at its middle hits, one over it flies on', rm && !ro, {rm, ro});
	const sm = st('shrike', [0, 0, 0]), small = [{id: 's', s: sm.s, cs: C.state(O.derive(hull('shrike')))}], sh = r => C.stepProjectiles([{ray: true, p: [3000, r, 0], dir: [-1, 0, 0], range: 5000, owner: 'me', kind: 'pulse', dmg: 1}], small, 1 / 30, []).length;
	ok('14. a small ship keeps its ball', sh(0) == 1 && sh(sm.s.radius * 0.8) == 1 && sh(sm.s.radius * 0.9) == 0);
	const ent = Du.hullNear(tgt.s, T.length, mid);
	ok('15. weapons and collisions see the same hull: where a laser enters is on the collision hull\'s surface', Math.hypot(...mid.map((v, i) => v - ent.p[i])) < 1, {mid, near: ent.p});
} catch (e) { N++; console.log('FAIL (error) ' + (e.stack || e)) }
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
