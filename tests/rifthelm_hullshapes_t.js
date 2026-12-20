/* Rifthelm 0.9.55: ships of their own shapes (meshes.js hullMesh, hullshape.js; the owner, 2026-12-20: "The shapes of
   Rifthelm's ships seem to be almost identical in some cases. More variety is needed"), in node: every ship its family
   and a hull no other ship has, as long as the ship; a large ship wholly inside its own outline, which its collisions and
   the weapons' rays use; skinned; its lights at its own extremes; the old wedge kept for a ship of no family.
     node tests/rifthelm_hullshapes_t.js */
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
	const sk = all.filter(h => { const m = M[h.id]; return !m.t || m.t.length != m.p.length / 3 * 2 || m.t.some(v => v < 0 || v > 1) });
	ok('8. every hull skinned on every triangle, inside the atlas', sk.length == 0, sk.map(h => h.id));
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
} catch (e) { ok('the test ran', false, String(e.stack || e)) }
console.log(`\n${P} passed, ${N} failed`); process.exit(N ? 1 : 0);
