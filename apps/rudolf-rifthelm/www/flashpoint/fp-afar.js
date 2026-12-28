/* ===== Rifthelm: Flashpoint: models as they are seen from afar (docs/plan-flashpoint.md Part 7, item 2: "with a low-detail
   fallback"; docs/plan-flashpoint-stage-d.md Part D10, item 1) =====
   afar(mesh, g): the same model without what is smaller than g, in the mesh's own measure:
   - a small piece (triangles joined by their corners: a box, a tube, a horn) is left out: thinner than g in two directions and
     shorter than 2.5 g. A long one, a barrel or a rail, still shows as a line, and goes only when thinner than g / 3; what is lit,
     a visor or a window, tells from further off, and goes at half those sizes;
   - a round piece keeps fewer of its corners, where they stand: neighbours nearer than 4 g become one of them, never further
     apart than a third or so of the piece's own thickness: a tube keeps five sides, and with them its width (what is lit keeps all);
   - triangles wholly inside a box of the model, which nobody sees, are left out.
   level(o): which of the two an item is drawn with: the far one once g is under a pixel (one and a half at low quality), so that a
   sharper screen or a sight that magnifies brings the full model back by itself. */
(function (root) {
'use strict';
const PX = {high: 1, low: 1.5};
function afar(m, g) {
	const P = m.p, N = m.n, C = m.c, nC = P.length / 3, ids = new Map(), vid = new Int32Array(nC), par = [], at = [];
	const find = i => { while (par[i] != i) i = par[i] = par[par[i]]; return i };
	/* corners in the same place are one */
	for (let i = 0; i < nC; i++) { const k = Math.round(P[i * 3] * 1e4) + ',' + Math.round(P[i * 3 + 1] * 1e4) + ',' + Math.round(P[i * 3 + 2] * 1e4); let v = ids.get(k); if (v === undefined) { v = par.length; ids.set(k, v); par.push(v); at.push(i * 3) } vid[i] = v }
	for (let i = 0; i < nC; i += 3) for (const j of [i + 1, i + 2]) { const a = find(vid[i]), b = find(vid[j]); if (a != b) par[b] = a }
	const S = new Map(); for (let i = 0; i < nC; i += 3) { const r = find(vid[i]); let s = S.get(r); if (!s) S.set(r, s = {t: [], lo: [1 / 0, 1 / 0, 1 / 0], hi: [-1 / 0, -1 / 0, -1 / 0]}); s.t.push(i);
		for (let q = 0; q < 9; q++) { const a = q % 3, x = P[i * 3 + q]; if (x < s.lo[a]) s.lo[a] = x; if (x > s.hi[a]) s.hi[a] = x } }
	const boxes = [...S.values()].filter(s => s.t.length == 12 && s.t.every(i => [0, 1, 2].some(a => Math.abs(N[i * 3 + a]) > 0.999)));
	/* inside box b, and not on its surface facing out as it does (there it is seen) */
	const within = (b, q, n) => { for (let a = 0; a < 3; a++) { const lo = b.lo[a], hi = b.hi[a]; for (const o of q) if (P[o + a] < lo - 1e-6 || P[o + a] > hi + 1e-6) return false;
		if (q.every(o => P[o + a] > hi - 1e-6) && N[n + a] > 0 || q.every(o => P[o + a] < lo + 1e-6) && N[n + a] < 0) return false } return true };
	const out = {p: [], n: [], c: []}, to = new Int32Array(par.length).fill(-1);
	for (const s of S.values()) {
		const [long, thick] = s.hi.map((x, a) => x - s.lo[a]).sort((a, b) => b - a), lit = C[s.t[0] * 4 + 3] > 0, least = lit ? g / 2 : g; if (thick < least / 3 || thick < least && long < 2.5 * least) continue;
		const round = s.t.length > 12 && !lit, near = Math.min(4 * g, 0.36 * thick), kept = [];
		const keep = v => { if (!round) return at[v]; if (to[v] < 0) { const o = at[v]; let k = kept.find(k => Math.hypot(P[k] - P[o], P[k + 1] - P[o + 1], P[k + 2] - P[o + 2]) < near); if (k === undefined) kept.push(k = o); to[v] = k } return to[v] };
		for (const i of s.t) { const q = [keep(vid[i]), keep(vid[i + 1]), keep(vid[i + 2])]; if (q[0] == q[1] || q[1] == q[2] || q[0] == q[2]) continue;
			if (boxes.some(b => b != s && within(b, q, i * 3))) continue;
			for (let j = 0; j < 3; j++) { const o = q[j], n = (i + j) * 3, c = (i + j) * 4; out.p.push(P[o], P[o + 1], P[o + 2]); out.n.push(N[n], N[n + 1], N[n + 2]); out.c.push(C[c], C[c + 1], C[c + 2], C[c + 3]) } } }
	return out }
/* how far a mesh reaches from its origin */
const reach = m => { let r = 0; for (let i = 0; i < m.p.length; i += 3) r = Math.max(r, m.p[i] ** 2 + m.p[i + 1] ** 2 + m.p[i + 2] ** 2); return Math.sqrt(r) };
/* the view's part. store: {id: {g, r}}; items: a frame's; eye; px: how many pixels a metre is at a metre's distance; lite: low
   quality. Each item whose far model will do is given its name */
function level(store, items, eye, px, lite) {
	const lim = lite ? PX.low : PX.high; let n = 0;
	for (const it of items) { const f = store[it.id]; if (!f) continue; const R = it.rot, k = Math.hypot(R[0], R[1], R[2]), p = it.pos, d = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]) - f.r * Math.max(k, Math.hypot(R[6], R[7], R[8]));
		if (d > 0 && f.g * k * px < lim * d) { it.id += ':far'; n++ } }
	return n }
const RiftFpAfar = {afar, reach, level, PX};
if (typeof module != 'undefined' && module.exports) module.exports = RiftFpAfar; else root.RiftFpAfar = RiftFpAfar;
})(typeof window != 'undefined' ? window : globalThis);
