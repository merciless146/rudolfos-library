/* Rifthelm 0.9.55: ships of their own shapes (meshes.js hullMesh, hullshape.js; the owner, 2026-12-20: "The shapes of
   Rifthelm's ships seem to be almost identical in some cases. More variety is needed"), in node: every ship its family
   and a hull no other ship has, as long as the ship; a large ship wholly inside its own outline, which its collisions and
   the weapons' rays use; skinned; its lights at its own extremes; the old wedge kept for a ship of no family.
     node tests/rifthelm_hullshapes_t.js
   (0.9.57) and its skin fits it: plating, the engines' art, its colours where its own shape is, its weapons on it. */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const Me = req('meshes.js'), S = req('ships.js'), HS = req('hullshape.js'), Du = req('duel.js'), Fl = req('flight.js'), C = req('combat.js'), Sb = req('strobes.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 600) : '')) } };
const box = m => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.p.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], m.p[i + k]); hi[k] = Math.max(hi[k], m.p[i + k]) } return {lo, hi} };
try {
	const all = S.ships().concat(S.precursors()), M = {}; for (const h of all) M[h.id] = Me.ship(h.length, 'high', h);
	const fams = {}; for (const h of all) fams[M[h.id].family] = (fams[M[h.id].family] || 0) + 1;
	ok('1. every ship a family, eleven of them in all', all.every(h => M[h.id].family) && Object.keys(fams).length == 11, fams);
	const sig = h => { const m = M[h.id], L = h.length, r = []; for (let i = 0; i < m.p.length; i += 9) r.push(Math.round(m.p[i] / L * 200) + ',' + Math.round(m.p[i + 1] / L * 200) + ',' + Math.round(m.p[i + 2] / L * 200)); return r.join(';') };
	const seen = {}, same = []; for (const h of all) { const k = sig(h); if (seen[k]) same.push([seen[k], h.id]); seen[k] = h.id }
	ok('2. no two ships the same shape (at the same size)', same.length == 0, same);
	ok('3. every hull as long as its ship (within 1.2%), its nose on +z', all.every(h => { const b = box(M[h.id]); return Math.abs((b.hi[2] - b.lo[2]) / h.length - 1) < 0.012 && b.hi[2] > h.length * 0.49 }));
	const big = all.filter(h => h.length >= HS.BIG), out = [];
	for (const h of big) { const st = Fl.create(h), m = M[h.id]; let n = 0, t = 0; for (let i = 0; i < m.p.length; i += 3) { t++; const p = [m.p[i], m.p[i + 1], m.p[i + 2]], q = Du.hullNear({p: [0, 0, 0], q: [1, 0, 0, 0], env: st.env}, h.length, p); if (q.inside || Math.hypot(...p.map((x, j) => x - q.p[j])) < h.length * 0.012) n++ } if (n < t) out.push([h.id, t - n]) }
	ok('4. a large ship wholly inside its own outline (what it collides with): every vertex', out.length == 0, out);
	ok('5. Fl.create gives a large ship its outline, a small one none (a ball)', big.every(h => Fl.create(h).env) && all.filter(h => h.length < 100).every(h => Fl.create(h).env == null));
	/* the outline's planes (weapons) and its sizes (collisions) agree */
	const agree = Object.values(HS.OUTLINE).concat(Object.values(HS.ROLE_OUTLINE)).every(o => { const Lh = 500; for (const z of [-480, -200, 0, 200, 450]) { const A = HS.at(o, 2 * Lh, z);
		for (const [p, inside] of [[[A.w * 0.98, (A.lo + A.hi) / 2, z], true], [[A.w * 1.03 + 1, (A.lo + A.hi) / 2, z], false], [[0, A.hi * 0.98 + A.lo * 0.02, z], true], [[0, A.hi + 2, z], false], [[0, A.lo - 2, z], false]]) {
			const ins = HS.planes(o, Lh).every(([n, c]) => n[0] * p[0] + n[1] * p[1] + n[2] * p[2] <= c + 1e-6); if (ins != inside) return false } } return true });
	ok('6. the outline\'s planes (combat.js) and its sizes (duel.js) are the same shape', agree);
	const ty = S.hull('tyrant'), s = Fl.create(ty, {p: [0, 0, 0]}); s.radius = ty.length / 2;
	const hit = C.stepProjectiles([{ray: true, p: [3000, 0, -400], dir: [-1, 0, 0], range: 5000, owner: 'me', kind: 'pulse', dmg: 1}], [{id: 'k', s, cs: C.state(ty)}], 1 / 30, []);
	ok('7. a laser meets the dreadnought at its own outline\'s side', hit.length && Math.abs(hit[0].proj.p[0] - HS.at(s.env, ty.length, -400).w) < 2, hit.length && hit[0].proj.p);
	/* (0.9.57) a hull of its own shape wears its skin's plating (light over it, dark under it), its engines the skin's
	   engine art, and its glass and veins their own colours: none of the old wedge's painting */
	const U = require(path.join(DIR, 'skinuv.js')), wedge = Me.ship(10, 'high'), EU = [];
	for (let i = 0; i < wedge.p.length / 9; i++) if (wedge.c[i * 12 + 3] >= 0.99 && Math.abs(wedge.c[i * 12] - Me.COL.engine[0]) < 1e-6) for (let j = 0; j < 6; j++) EU.push(wedge.t[i * 6 + j]);
	const inEngine = (u, v) => u >= Math.min(...EU.filter((_, j) => j % 2 == 0)) - 1e-6 && u <= Math.max(...EU.filter((_, j) => j % 2 == 0)) + 1e-6 && v >= Math.min(...EU.filter((_, j) => j % 2)) - 1e-6 && v <= Math.max(...EU.filter((_, j) => j % 2)) + 1e-6;
	const sk = [], kinds = {plate: 0, engine: 0, own: 0};
	for (const h of all) { const m = M[h.id]; let bad = !m.t || m.t.length != m.p.length / 3 * 2;
		for (let i = 0; !bad && i < m.p.length / 9; i++) { const a = m.c[i * 12 + 3], T = m.t.slice(i * 6, i * 6 + 6), eng = a >= 0.99 && Math.abs(m.c[i * 12] - Me.COL.engine[0]) < 1e-6;
			if (eng) { kinds.engine++; bad = ![0, 2, 4].every(j => inEngine(T[j], T[j + 1])) }
			else if (a > 0) { kinds.own++; bad = T.some(v => v != -1) }
			else { kinds.plate++; bad = !(T.filter((_, j) => j % 2 == 0).every(u => u >= 2) || T.filter((_, j) => j % 2 == 0).every(u => u <= -2)) || T.filter((_, j) => j % 2).some(v => v < -1e-9) } }
		if (bad) sk.push(h.id) }
	ok('8. every hull plated (light or dark plating), its engines on the skin\'s engine art, its glass and veins their own colours', sk.length == 0 && kinds.plate > 1000 && kinds.engine > 100 && U.plates && U.plates.light, {sk, kinds});
	const lampBad = all.filter(h => { const m = M[h.id], b = box(m), l = Sb.ship(h.length, m.lamps); return !(l.length == 5 && l[0].p[0] <= b.lo[0] + 1e-6 && l[1].p[0] >= b.hi[0] - 1e-6 && l[2].p[1] >= b.hi[1] - 1e-6 && l[3].p[2] < 0) });
	ok('9. its running lights at its own port and starboard extremes, its top and its stern', lampBad.length == 0, lampBad.map(h => h.id));
	const tris = all.map(h => [h.id, M[h.id].count(), Me.ship(h.length, 'low', h).count()]);
	ok('10. a few hundred triangles at most, and no more at low quality', tris.every(([, a, b]) => a <= 700 && b <= a), tris.filter(([, a, b]) => a > 700 || b > a));
	const w = Me.ship(1000, 'low'), wb = box(w);
	ok('11. a ship of no family keeps the old wedge (0.72 by 0.28 of its length)', Math.abs((wb.hi[0] - wb.lo[0]) / 1000 - 0.72) < 0.01 && !w.family);
	const mb = all.filter(h => { const D = HS.dims(h), mt = C.mounts(h, 4); return mt.some(p => Math.abs(p[0]) > D[0] * h.length * 1.01 || Math.abs(p[1]) > D[1] * h.length * 2) });
	ok('12. its weapons mounted within its own width and height', mb.length == 0, mb.map(h => h.id));
	/* 0.9.56: the ships that still looked alike (the owner, 2026-12-20: "do the follow-up work on those particular ships"):
	   their planforms (their width along their length, seen from above) and side views differ by a tenth of their length
	   somewhere */
	const prof = h => { const m = M[h.id], W = Array(10).fill(0), H = Array(10).fill(0); for (let i = 0; i < m.p.length; i += 3) { const k = Math.min(9, Math.floor((m.p[i + 2] / h.length + 0.5) * 10)); W[k] = Math.max(W[k], Math.abs(m.p[i]) / h.length); H[k] = Math.max(H[k], m.p[i + 1] / h.length) } return W.concat(H) };
	const groups = [['tyrant', 'monolith', 'citadel', 'reaver', 'sovereign', 'warden', 'bulwark'], ['kestrel', 'dart', 'gnat', 'shrike', 'lancet']], near = [];
	for (const g of groups) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { const a = prof(S.hull(g[i])), b = prof(S.hull(g[j])), d = Math.max(...a.map((v, k) => Math.abs(v - b[k]))); if (d < 0.1) near.push([g[i], g[j], +d.toFixed(3)]) }
	ok('13. the warships and the fighters that looked alike each have a shape of their own (a tenth of their length apart somewhere)', near.length == 0, near);
	ok('14. the dreadnought, battleship, destroyer, raider and battlecruiser each their own outline', ['tyrant', 'monolith', 'citadel', 'reaver', 'sovereign'].map(id => Fl.create(S.hull(id)).env).every((o, i, A) => o && A.indexOf(o) == i && o != HS.OUTLINE.warship));
	/* 0.9.57: what the old wedge's rules had left on the new hulls */
	const reps = all.map(h => [h.id, h.length / Me.plateSize(h.length)]);
	ok('15. the plating repeats 6 to 30 times along a hull (its panels a size of their own, not one drawn over the whole ship)', reps.every(([, r]) => r >= 6 && r <= 30), reps.filter(([, r]) => r < 6 || r > 30));
	const off = []; for (const h of all) { const at = C.mounts(h, 4); const back = Me.onHull(h, h.length, at); at.forEach((p, i) => { const d = Math.hypot(...p.map((v, j) => v - back[i][j])) / h.length; if (d > 0.005) off.push([h.id, +d.toFixed(4)]) }) }
	ok('16. its weapons on its own hull (within half a percent of its length of its surface)', off.length == 0, off);
	const liv = [], dens = []; for (const h of all) { const m = M[h.id], g = m.livery, Lh = h.length / 2; if (!g) { liv.push([h.id, 'none']); continue } let A = 0, F = 0, B = 0;
		for (let i = 0; i < m.p.length / 9; i++) { if (m.c[i * 12 + 3] > 0) continue; const V = [0, 1, 2].map(j => [m.p[i * 9 + j * 3], m.p[i * 9 + j * 3 + 1], m.p[i * 9 + j * 3 + 2]]), e1 = V[1].map((v, j) => v - V[0][j]), e2 = V[2].map((v, j) => v - V[0][j]), ar = Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]) / 2 / 36;
			for (let a = 0; a < 6; a++) for (let b = 0; a + b < 6; b++) for (const fl of [0, 1]) { if (fl && a + b == 5) continue; const w0 = (a + (fl ? 2 : 1) / 3) / 6, w1 = (b + (fl ? 2 : 1) / 3) / 6, q = [0, 1, 2].map(j => V[0][j] + e1[j] * w0 + e2[j] * w1), t = q[2] / Lh, wing = Math.max(Lh * (g[0] * (1 + t) + g[1] * (1 - t)) / 2, 0.001);
				A += ar; if (t > g[2] && t < g[3]) B += ar; else if (t <= g[2] || Math.abs(q[0]) / wing > 0.5) F += ar } }
		if (F / A < 0.35 || F / A > 0.65 || B / A < 0.02) liv.push([h.id, Math.round(F / A * 100), Math.round(B / A * 100)]) }
	ok('17. every hull wears its power\'s colours over about half of it (35-65%; the wedge\'s rule had left 12-71%), and its stripe on its stern (2% of it at least)', liv.length == 0, liv);
	const flat = []; for (const h of all) for (const q of ['high', 'low']) { const m = Me.ship(h.length, q, h); let n = 0; for (let i = 0; i < m.p.length; i += 9) { const e1 = [m.p[i + 3] - m.p[i], m.p[i + 4] - m.p[i + 1], m.p[i + 5] - m.p[i + 2]], e2 = [m.p[i + 6] - m.p[i], m.p[i + 7] - m.p[i + 1], m.p[i + 8] - m.p[i + 2]]; if (Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]) < 1e-9 * h.length * h.length) n++ } if (n) flat.push([h.id, q, n]) }
	ok('18. no hull has a triangle of no size (the Mokele-Mbembe had 120 squashed flat against its outline)', flat.length == 0, flat);
} catch (e) { ok('the test ran', false, String(e.stack || e)) }
console.log(`\n${P} passed, ${N} failed`); process.exit(N ? 1 : 0);
