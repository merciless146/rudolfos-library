/* ===== Rifthelm: Flashpoint: the models (docs/plan-flashpoint.md Part 2b; Stage A) =====
   Everything the battle draws, as render.js meshes (plain triangles; a vertex's colour alpha is how much it glows),
   built here in the ground's own frame: y up, a model facing +z with its right at +x.
   - A medium frame in Standard gear, in parts so it can move (hips, torso, head, upper and lower arms and legs), in
     the colours of the power it fights for: its field colour on the plates, its second colour in a band, its visor
     lit. Worn (Part 2b, items 7 and 8): the finish dulled, the plates' edges scuffed to the metal, and dirt rising from
     the boots, each soldier's a little different.
   - The pulse carbine and the pulse pistol; a grenade.
   - The field (fp-field.js's list, merged into a few meshes: the ground, rocks and ice, walls and bunkers), the
     cannon on its plinth, the ring's beacons, the phase relays, a drop pod, and the carriers seen far overhead.
   - (0.2.0, Part 1c) The sky: its dome and cloud, the stars, the suns' and moons' discs (a moon in its phase), and
     what falls (rain, snow, dust).
   - A bolt's streak and an impact's flash.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Me = isNode ? require('../meshes.js') : root.RiftMeshes, Fd = isNode ? require('./fp-field.js') : root.RiftFpField;
const hex = h => { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255] };
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const N = (x, y, z, s) => Me.noise([x, y, z], 1, s || 0);
/* ---------- building ---------- */
/* a box between lo and hi, its colour from col(point, normal) */
function box(m, lo, hi, col) {
	const [x0, y0, z0] = lo, [x1, y1, z1] = hi, F = [
		[[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]], [[x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [-1, 0, 0]],
		[[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0]], [[x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [0, -1, 0]],
		[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]]];
	for (const [a, b, c, d, n] of F) { const cf = p => col(p, n); m.tri(a, b, c, [cf(a), cf(b), cf(c)], n, n, n).tri(a, c, d, [cf(a), cf(c), cf(d)], n, n, n) }
	return m }
/* a cylinder along y, from y0 to y1, centred at (cx, cz) */
function cyl(m, cx, cz, r0, r1, y0, y1, seg, col, caps) {
	for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
		const p = [[cx + ca * r0, y0, cz + sa * r0], [cx + cb * r0, y0, cz + sb * r0], [cx + cb * r1, y1, cz + sb * r1], [cx + ca * r1, y1, cz + sa * r1]], na = [ca, 0, sa], nb = [cb, 0, sb];
		const c = q => col(q, [q[0] - cx, 0, q[2] - cz]);
		m.tri(p[0], p[1], p[2], [c(p[0]), c(p[1]), c(p[2])], na, nb, nb).tri(p[0], p[2], p[3], [c(p[0]), c(p[2]), c(p[3])], na, nb, na);
		if (caps !== false) { const t = [cx, y1, cz], bt = [cx, y0, cz]; m.tri(t, p[3], p[2], col(t, [0, 1, 0]), [0, 1, 0], [0, 1, 0], [0, 1, 0]); m.tri(bt, p[1], p[0], col(bt, [0, -1, 0]), [0, -1, 0], [0, -1, 0], [0, -1, 0]) } }
	return m }
/* a lump: an icosphere pushed out by noise, squashed to (sx, sy, sz), at (cx, cy, cz) */
function lump(m, c, s, sub, seed, col, rough) {
	const t = (1 + Math.sqrt(5)) / 2; let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => { const l = Math.hypot(...v); return v.map(x => x / l) });
	let T = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
	for (let k = 0; k < sub; k++) { const mid = {}, mp = (a, b) => { const key = a < b ? a + '_' + b : b + '_' + a; if (mid[key] == null) { const v = [0, 1, 2].map(i => V[a][i] + V[b][i]), l = Math.hypot(...v); V.push(v.map(x => x / l)); mid[key] = V.length - 1 } return mid[key] };
		const T2 = []; for (const [a, b, d] of T) { const ab = mp(a, b), bd = mp(b, d), da = mp(d, a); T2.push([a, ab, da], [b, bd, ab], [d, da, bd], [ab, bd, da]) } T = T2 }
	const P = V.map(v => { const k = 1 + (rough || 0.28) * (Me.noise(v, 2, seed) - 0.5) * 2 + 0.12 * (Me.noise(v, 5, seed + 3) - 0.5); return [c[0] + v[0] * s[0] * k, c[1] + v[1] * s[1] * k, c[2] + v[2] * s[2] * k] });
	for (const [a, b, d] of T) { const pa = P[a], pb = P[b], pd = P[d], u = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], w = [pd[0] - pa[0], pd[1] - pa[1], pd[2] - pa[2]];
		let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
		if (n[0] * (pa[0] - c[0]) + n[1] * (pa[1] - c[1]) + n[2] * (pa[2] - c[2]) < 0) { m.tri(pa, pd, pb, [col(pa, n), col(pd, n), col(pb, n)]) } else m.tri(pa, pb, pd, [col(pa, n), col(pb, n), col(pd, n)]) }
	return m }
const mesh = () => new Me.Mesh();
/* ---------- the soldier: a medium frame in Standard gear ----------
   Each part's mesh in its own frame, its pivot at the origin; the view (fp-view.js) stands them up. sideCol: {field,
   second, visor} as rgb; seed: this soldier's wear */
const DIRT = [0.27, 0.23, 0.185], METAL = [0.5, 0.51, 0.52], UNDER = [0.17, 0.18, 0.19];
function finish(sideCol, seed) {
	/* the plates' paint: the field colour dulled and darkened (matte, field-worn), scuffed to metal at the edges, dirt
	   from the ground up (h: the point's height above the boots' soles, worldwise) */
	const field = mixc(hex(sideCol.field), [0.45, 0.45, 0.43], 0.3).map(x => x * 0.86), second = mixc(hex(sideCol.second), [0.35, 0.35, 0.33], 0.25).map(x => x * 0.85);
	return (kind, hAt) => (p, n) => {
		const h = hAt(p), nz = N(p[0] * 9 + seed, p[1] * 9, p[2] * 9, seed), nz2 = N(p[0] * 31, p[1] * 31 + seed, p[2] * 31, seed + 5);
		let c = kind == 'plate' ? field : kind == 'band' ? second : kind == 'under' ? UNDER : kind == 'metal' ? METAL : field;
		c = c.map(x => x * (0.82 + 0.3 * nz));
		if (kind == 'plate' || kind == 'band') { if (nz2 > 0.78) c = mixc(c, METAL, 0.65) }   /* scuffs */
		const dirt = Math.max(0, Math.min(0.85, (0.55 - h) * 1.4 + (nz - 0.5) * 0.5 + (seed % 7) * 0.02)); c = mixc(c, DIRT, dirt);
		if (n && n[1] > 0.6) c = mixc(c, DIRT, 0.18 * nz);   /* dust settled on what faces up */
		return [c[0], c[1], c[2], 0] } }
function soldier(sideCol, seed) {
	const fin = finish(sideCol, seed), visor = hex(sideCol.visor || '#9fe3ff');
	const at = y0 => p => p[1] + y0;   /* the point's height above the soles when standing */
	const P = {};
	/* hips (pivot at the hips, 0.95 m up) */
	P.hips = box(mesh(), [-0.17, -0.1, -0.11], [0.17, 0.08, 0.11], fin('under', at(0.95)));
	box(P.hips, [-0.18, -0.02, 0.06], [0.18, 0.1, 0.13], fin('plate', at(0.95)));
	/* torso (pivot at the waist, 1.0 m up): the chest plate, a band of the second colour, the back's shield emitter */
	const T = P.torso = mesh();
	box(T, [-0.16, 0, -0.1], [0.16, 0.28, 0.1], fin('under', at(1.0)));
	box(T, [-0.21, 0.18, -0.13], [0.21, 0.5, 0.15], fin('plate', at(1.0)));
	box(T, [-0.215, 0.26, 0.15], [0.215, 0.31, 0.16], fin('band', at(1.0)));
	box(T, [-0.27, 0.4, -0.12], [-0.15, 0.52, 0.12], fin('plate', at(1.0))); box(T, [0.15, 0.4, -0.12], [0.27, 0.52, 0.12], fin('plate', at(1.0)));   /* pauldrons */
	box(T, [-0.15, 0.2, -0.27], [0.15, 0.48, -0.13], fin('metal', at(1.0)));   /* the shield's pack */
	box(T, [-0.1, 0.42, -0.275], [0.1, 0.45, -0.265], () => [...visor, 1]);    /* its light */
	/* head (pivot at the neck, 1.5 m up): helmet and lit visor */
	const H = P.head = mesh();
	lump(H, [0, 0.13, 0], [0.13, 0.14, 0.15], 1, seed + 2, fin('plate', at(1.5)), 0.05);
	box(H, [-0.1, 0.1, 0.1], [0.1, 0.15, 0.15], () => [...visor, 1]);
	box(H, [-0.14, 0.0, -0.1], [0.14, 0.05, 0.08], fin('under', at(1.5)));
	/* arms (pivots at the shoulder and elbow, hanging down -y) */
	for (const s of ['L', 'R']) { const x = s == 'L' ? -1 : 1;
		P['ua' + s] = box(mesh(), [-0.055, -0.3, -0.055], [0.055, 0, 0.055], fin('under', at(1.42)));
		box(P['ua' + s], [-0.065 + x * 0.005, -0.2, -0.065], [0.065 + x * 0.005, -0.04, 0.065], fin('plate', at(1.42)));
		P['la' + s] = box(mesh(), [-0.05, -0.28, -0.05], [0.05, 0, 0.05], fin('plate', at(1.12)));
		box(P['la' + s], [-0.045, -0.33, -0.045], [0.045, -0.27, 0.06], fin('under', at(1.12)));
		P['th' + s] = box(mesh(), [-0.075, -0.45, -0.075], [0.075, 0, 0.075], fin('under', at(0.93)));
		box(P['th' + s], [-0.085, -0.36, -0.02], [0.085, -0.05, 0.09], fin('plate', at(0.93)));
		P['sh' + s] = box(mesh(), [-0.065, -0.42, -0.065], [0.065, 0, 0.065], fin('plate', at(0.48)));
		box(P['sh' + s], [-0.075, -0.48, -0.09], [0.075, -0.4, 0.16], fin('metal', at(0.48))) }   /* boots */
	return P }
/* the weapons, held along +z, the grip at the origin */
function carbine() { const m = mesh(), dk = [0.11, 0.12, 0.12, 0], mt = [0.3, 0.31, 0.3, 0];
	box(m, [-0.035, -0.04, -0.18], [0.035, 0.06, 0.34], (p) => [...dk.slice(0, 3).map(x => x * (0.85 + 0.3 * N(p[0] * 40, p[1] * 40, p[2] * 40, 3))), 0]);
	box(m, [-0.02, -0.02, 0.34], [0.02, 0.025, 0.56], () => mt);
	box(m, [-0.025, -0.18, -0.02], [0.025, -0.04, 0.05], () => dk);   /* the grip */
	box(m, [-0.03, -0.17, 0.08], [0.03, -0.04, 0.16], () => mt);      /* the cell */
	box(m, [-0.02, 0.06, 0.0], [0.02, 0.1, 0.16], () => dk);         /* the sight */
	box(m, [-0.012, -0.005, 0.555], [0.012, 0.015, 0.565], () => [0.4, 0.9, 1, 1]);
	return m }
function pistol() { const m = mesh(), dk = [0.12, 0.12, 0.13, 0];
	box(m, [-0.022, 0, -0.04], [0.022, 0.05, 0.2], () => dk); box(m, [-0.02, -0.12, -0.03], [0.02, 0.0, 0.03], () => dk);
	box(m, [-0.008, 0.015, 0.2], [0.008, 0.03, 0.205], () => [0.4, 0.9, 1, 1]); return m }
function grenade() { const m = mesh(); lump(m, [0, 0, 0], [0.05, 0.06, 0.05], 1, 9, () => [0.2, 0.22, 0.18, 0], 0.05); box(m, [-0.012, 0.05, -0.012], [0.012, 0.075, 0.012], () => [1, 0.5, 0.2, 1]); return m }
/* ---------- the field ---------- */
const SNOW = [0.74, 0.77, 0.8], ROCK = [0.33, 0.32, 0.31], ICE = [0.55, 0.68, 0.76], GRAVEL = [0.36, 0.35, 0.33];
function ground(k) {   /* k: the cells' size; the ground in 10 m tiles, as one mesh */
	const m = mesh(), S = k || 2.5, L = 160, col = (x, z, y, n) => { const slope = 1 - n[1], nz = N(x * 0.08, 0, z * 0.08, 7), nz2 = N(x * 0.6, 0, z * 0.6, 8);
		let c = mixc(SNOW, GRAVEL, Math.min(1, Math.max(0, slope * 5 + (nz - 0.55) * 1.6))); c = c.map(v => v * (0.9 + 0.14 * nz2));
		const d = Math.hypot(x, z); if (d < Fd.RING + 0.3 && d > Fd.RING - 0.3) c = mixc(c, [0.9, 0.6, 0.25], 0.6);   /* the ring's mark */
		if (d < 22) c = mixc(c, [0.3, 0.29, 0.28], Math.max(0, 0.5 - d / 44));   /* churned by the fighting */
		return [c[0], c[1], c[2], 0] };
	const nrm = (x, z) => { const e = 0.5, hx = Fd.height(x + e, z) - Fd.height(x - e, z), hz = Fd.height(x, z + e) - Fd.height(x, z - e), n = [-hx, 2 * e, -hz], l = Math.hypot(...n); return n.map(v => v / l) };
	for (let x = -L; x < L; x += S) for (let z = -L; z < L; z += S) { const q = [[x, z], [x + S, z], [x + S, z + S], [x, z + S]].map(([a, b]) => [a, Fd.height(a, b), b]), ns = q.map(p => nrm(p[0], p[2]));
		const cs = q.map((p, i) => col(p[0], p[2], p[1], ns[i]));
		m.tri(q[0], q[2], q[1], [cs[0], cs[2], cs[1]], ns[0], ns[2], ns[1]).tri(q[0], q[3], q[2], [cs[0], cs[3], cs[2]], ns[0], ns[3], ns[2]) }
	return m }
function obstacles() {   /* rocks and ice; walls and bunkers; the plinth (relays apart: they glow in a side's colour) */
	const rocks = mesh(), works = mesh();
	Fd.OBST.forEach((o, i) => { const g = Fd.height(o.x, o.z);
		if (o.kind == 'rock' || o.kind == 'ice') { const base = o.kind == 'ice' ? ICE : ROCK;
			lump(rocks, [o.x, g + o.h * 0.42, o.z], [o.r, o.h * 0.65, o.r * 0.9], 2, 100 + i, (p, n) => { const nz = N(p[0] * 0.7, p[1] * 0.7, p[2] * 0.7, i); let c = base.map(v => v * (0.8 + 0.35 * nz)); if (n[1] > 0.55) c = mixc(c, SNOW, Math.min(1, (n[1] - 0.55) * 3)); return [c[0], c[1], c[2], 0] }, 0.3) }
		else if (o.kind == 'wall' || o.kind == 'bunker') { const c = Math.cos(o.ry), s = Math.sin(o.ry), m2 = mesh(), conc = (p, n) => { const nz = N(p[0] * 2, p[1] * 2, p[2] * 2, i + 50); let k = [0.43, 0.43, 0.41].map(v => v * (0.82 + 0.3 * nz)); if (p[1] < 0.35) k = mixc(k, DIRT, 0.5); if (n[1] > 0.6) k = mixc(k, SNOW, 0.7); return [k[0], k[1], k[2], 0] };
			box(m2, [-o.hw, -0.6, -o.hd], [o.hw, o.h, o.hd], conc);
			if (o.kind == 'bunker') { box(m2, [-o.hw - 0.2, o.h, -o.hd - 0.2], [o.hw + 0.2, o.h + 0.25, o.hd + 0.2], conc) }
			for (let k = 0; k < m2.p.length; k += 3) { const x = m2.p[k], y = m2.p[k + 1], z = m2.p[k + 2]; works.p.push(o.x + x * c + z * s, g + y, o.z - x * s + z * c); const nx = m2.n[k], ny = m2.n[k + 1], nz = m2.n[k + 2]; works.n.push(nx * c + nz * s, ny, -nx * s + nz * c) }
			works.c.push(...m2.c) }
		else if (o.kind == 'plinth') { const st = (p, n) => { const nz = N(p[0], p[1] * 3, p[2], 61); const k = [0.36, 0.37, 0.38].map(v => v * (0.85 + 0.25 * nz)); return [k[0], k[1], k[2], 0] };
			cyl(works, 0, 0, o.r + 0.5, o.r, g - 1, g + o.h, 10, st); cyl(works, 0, 0, o.r * 0.55, o.r * 0.45, g + o.h, g + o.h + 0.5, 10, st) } });
	return {rocks, works} }
/* the cannon (its pivot at the top of the plinth): the turret turns on y, the barrel climbs on x; sideCol null when
   no one holds it */
function cannon() { const base = mesh(), barrel = mesh(), mt = (p, n) => { const nz = N(p[0] * 3, p[1] * 3, p[2] * 3, 71); const k = [0.38, 0.39, 0.41].map(v => v * (0.8 + 0.3 * nz)); return [k[0], k[1], k[2], 0] };
	cyl(base, 0, 0, 1.6, 1.4, 0, 0.9, 12, mt); box(base, [-1.1, 0.9, -1.2], [1.1, 2.2, 1.0], mt); box(base, [-1.25, 1.3, -0.6], [-1.1, 2.0, 0.6], mt); box(base, [1.1, 1.3, -0.6], [1.25, 2.0, 0.6], mt);
	cyl(barrel, 0, 0, 0.42, 0.34, 0, 5.4, 10, mt); cyl(barrel, 0, 0, 0.5, 0.5, 0.8, 1.6, 10, mt); for (let i = 0; i < 4; i++) cyl(barrel, 0, 0, 0.45, 0.45, 2.2 + i * 0.7, 2.35 + i * 0.7, 10, () => [1, 1, 1, 1], false);
	cyl(barrel, 0, 0, 0.3, 0.3, 5.38, 5.42, 10, () => [1, 1, 1, 1]);
	return {base, barrel} }
/* a beacon of the ring, a phase relay, a drop pod */
function beacon() { const m = mesh(); cyl(m, 0, 0, 0.12, 0.1, 0, 1.2, 6, () => [0.3, 0.3, 0.3, 0]); cyl(m, 0, 0, 0.13, 0.13, 1.2, 1.35, 6, () => [1, 1, 1, 1]); return m }
function relay() { const m = mesh(), mt = (p) => { const k = 0.32 * (0.85 + 0.3 * N(p[0] * 4, p[1] * 4, p[2] * 4, 81)); return [k, k * 1.02, k * 1.05, 0] };
	cyl(m, 0, 0, 1.1, 0.8, 0, 0.6, 8, mt); cyl(m, 0, 0, 0.3, 0.22, 0.6, 3.6, 8, mt);
	for (let i = 0; i < 3; i++) { const a = i * 2.094; box(m, [Math.cos(a) * 0.5 - 0.06, 0.6, Math.sin(a) * 0.5 - 0.06], [Math.cos(a) * 0.5 + 0.06, 3.0, Math.sin(a) * 0.5 + 0.06], mt) }
	return m }
function relayCore() { const m = mesh(); lump(m, [0, 0, 0], [0.32, 0.32, 0.32], 1, 4, () => [1, 1, 1, 1], 0.02); return m }
function pod() { const m = mesh(), mt = p => { const k = 0.3 * (0.8 + 0.4 * N(p[0] * 5, p[1] * 5, p[2] * 5, 91)); return [k, k, k * 1.05, 0] };
	cyl(m, 0, 0, 0.85, 0.6, 0, 2.4, 8, mt); cyl(m, 0, 0, 0.6, 0.15, 2.4, 3.0, 8, mt); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; box(m, [Math.cos(a) * 0.85 - 0.08, 0, Math.sin(a) * 0.85 - 0.08], [Math.cos(a) * 0.85 + 0.08, 1.4, Math.sin(a) * 0.85 + 0.08], () => [1, 0.55, 0.2, 1]) } return m }
/* ---------- the sky (Part 1c) ----------
   The dome, from the sky's colours at a moment (fp-sky.js at: zen, hor, sunHor; the sun's direction, the cloud):
   overhead to the horizon, warmer towards the sun, its glow round the sun where there's air; cloud as patches (or a
   whole cover) of its colour drifting with the wind; below the horizon the far ground's dusk. Unit radius: the view
   scales it. Built again every few seconds as the sun moves and the cloud drifts. */
const SUN = [-0.55, 0.18, -0.81];
function sky(st, drift, low) {
	const m = mesh(), c = st || {zen: [0.05, 0.08, 0.16], hor: [0.2, 0.25, 0.36], sunHor: [0.78, 0.5, 0.32], cloud: 0, cloudCol: [0.5, 0.5, 0.5], air: 1, sun: SUN, sunCol: [1, 0.8, 0.55], day: 0.5};
	const sun = c.sun || SUN, sh = Math.hypot(sun[0], sun[2]) || 1, dx = drift || 0;
	const col = p => { const l = Math.hypot(...p), d = p.map(v => v / l), e = d[1], ch = Math.hypot(d[0], d[2]) || 1, toward = Math.max(0, (d[0] * sun[0] + d[2] * sun[2]) / (ch * sh));
		let k = e > 0 ? mixc(c.hor, c.zen, Math.pow(Math.min(1, e / 0.75), 0.6)) : mixc(c.hor.map(v => v * 0.55), c.hor.map(v => v * 0.25), Math.min(1, -e * 5));
		if (c.air > 0) { k = mixc(k, c.sunHor, Math.pow(toward, 3) * Math.max(0, 1 - Math.abs(e) * 3.2));
			const halo = Math.max(0, d[0] * sun[0] + d[1] * sun[1] + d[2] * sun[2]); k = mixc(k, (c.sunCol || [1, 0.9, 0.7]).map(v => Math.min(1, v)), Math.pow(halo, 40) * 0.7 * (c.day || 0) * (1 - c.cloud * 0.6)) }
		if (c.cloud > 0 && e > -0.05) { const q = [d[0] / (e + 0.25) * 2 + dx, d[2] / (e + 0.25) * 2], nz = low ? 0.55 : Me.noise([q[0], q[1], 0.5], 2, 11) * 0.6 + Me.noise([q[0] * 3.1, q[1] * 3.1, 2.5], 2, 12) * 0.4;
			const cover = Math.min(1, Math.max(0, (nz - (1 - c.cloud) * 0.85) * 3.2)) * Math.min(1, (e + 0.05) * 6); k = mixc(k, c.cloudCol, cover * 0.95) }
		return [k[0], k[1], k[2], 1] };
	const ST = low ? 20 : 36, SL = low ? 9 : 16; for (let i = 0; i < ST; i++) for (let j = 0; j < SL; j++) { const a0 = i / ST * 6.2832, a1 = (i + 1) / ST * 6.2832, f = x => -0.4 + Math.pow(x / SL, 1.4) * 1.98, e0 = f(j), e1 = f(j + 1);
		const P = (a, e) => [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)], q = [P(a0, e0), P(a1, e0), P(a1, e1), P(a0, e1)], n = [0, 1, 0];
		m.tri(q[0], q[1], q[2], [col(q[0]), col(q[1]), col(q[2])], n, n, n).tri(q[0], q[2], q[3], [col(q[0]), col(q[2]), col(q[3])], n, n, n) }
	return m }
/* the night's stars, as small lit squares at unit distance in the system's frame (the view turns them with the world);
   list: fp-sky.js stars; minB: only those at least this bright */
function stars(list, minB, scale) {
	const m = mesh(); for (const x of list) { if (x.b < (minB || 0)) continue; const d = x.dir, s = 0.0009 * (x.size || 1) * (scale || 1), u0 = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
		const a = [d[1] * u0[2] - d[2] * u0[1], d[2] * u0[0] - d[0] * u0[2], d[0] * u0[1] - d[1] * u0[0]], al = Math.hypot(...a), A = a.map(v => v / al), Bv = [d[1] * A[2] - d[2] * A[1], d[2] * A[0] - d[0] * A[2], d[0] * A[1] - d[1] * A[0]];
		const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x1, y1]) => [0, 1, 2].map(i => d[i] + (A[i] * x1 + Bv[i] * y1) * s)), b = x.b; m.quad(q[0], q[1], q[2], q[3], [x.col[0] * b, x.col[1] * b, x.col[2] * b, 1]) }
	return m }
/* a sun's disc (its colour, bright); a moon's or the planet's, lit on the side towards its sun (sunDir in the field's
   frame, as the view places it), its dark side the sky behind it (dark: the sky's colour there) */
function sunDisc(col) { const m = mesh(); lump(m, [0, 0, 0], [1, 1, 1], 2, 1, () => [...col.map(v => Math.min(1, v * 1.05 + 0.15)), 1], 0); return m }
function disc(col, sunDir, dark, rings) {
	const m = mesh(); lump(m, [0, 0, 0], [1, 1, 1], 2, 7, (p, n) => { const k = Math.max(0, n[0] * sunDir[0] + n[1] * sunDir[1] + n[2] * sunDir[2]), t = Math.min(1, k * 2.2), nz = 0.85 + 0.3 * N(p[0] * 3, p[1] * 3, p[2] * 3, 21);
		const lit = col.map(v => Math.min(1, v * nz)); return [...mixc(dark, lit, t), 1] }, 0);
	return m }
/* what falls: rain (slanting streaks), snow (flakes), dust (specks), in a box 24 m across and 18 m high that the view
   repeats round the camera */
function precip(kind, n) {
	const m = mesh(), r = Fd.rng(kind == 'rain' ? 31 : kind == 'snow' ? 32 : 33), N2 = n || 700;
	const C = kind == 'rain' ? [0.62, 0.68, 0.76, 0.3] : kind == 'snow' ? [0.92, 0.94, 0.97, 0.55] : [0.6, 0.47, 0.32, 0.25];
	for (let i = 0; i < N2; i++) { const x = r() * 24, y = r() * 18, z = r() * 24;
		if (kind == 'rain') { const h = 0.7, w = 0.012; m.quad([x - w, y, z], [x + w, y, z], [x + w + 0.08, y + h, z], [x - w + 0.08, y + h, z], C).quad([x, y, z - w], [x, y, z + w], [x + 0.08, y + h, z + w], [x + 0.08, y + h, z - w], C) }
		else { const w = kind == 'snow' ? 0.035 : 0.02; m.quad([x - w, y - w, z], [x + w, y - w, z], [x + w, y + w, z], [x - w, y + w, z], C).quad([x, y - w, z - w], [x, y - w, z + w], [x, y + w, z + w], [x, y + w, z - w], C) } }
	return m }
/* a carrier high overhead: a long wedge, its engines lit, in the side's colours */
function carrier(sideCol) { const m = mesh(), f = mixc(hex(sideCol.field), [0.4, 0.42, 0.45], 0.5).map(v => v * 0.6), c = (p) => { const k = 0.8 + 0.4 * N(p[0] * 0.05, p[1] * 0.05, p[2] * 0.05, 31); return [f[0] * k, f[1] * k, f[2] * k, 0] };
	box(m, [-60, -18, -380], [60, 18, 260], c); box(m, [-30, 18, -300], [30, 40, -60], c); box(m, [-110, -8, -320], [-60, 8, -120], c); box(m, [60, -8, -320], [110, 8, -120], c);
	for (const x of [-80, -30, 30, 80]) box(m, [x - 14, -10, -392], [x + 14, 10, -380], () => [0.5, 0.8, 1, 1]);
	for (let i = 0; i < 18; i++) box(m, [61, -4, -350 + i * 34], [61.5, -2, -340 + i * 34], () => [1, 0.85, 0.55, 1]);
	return m }
/* a bolt's streak: unit length along +z, its width 1 (the view scales it); a flash's ball */
function bolt(col) { const m = mesh(), c = [...(Array.isArray(col) ? col : hex(col)), 1]; box(m, [-0.5, -0.5, 0], [0.5, 0.5, 1], () => c); return m }
function flash(col) { const m = mesh(); lump(m, [0, 0, 0], [1, 1, 1], 1, 2, () => [...hex(col), 1], 0.25); return m }
const RiftFpModels = {soldier, carbine, pistol, grenade, ground, obstacles, cannon, beacon, relay, relayCore, pod, sky, stars, sunDisc, disc, precip, carrier, bolt, flash, hex, SUN, box, cyl, lump};
if (isNode) module.exports = RiftFpModels; else root.RiftFpModels = RiftFpModels;
})(typeof window != 'undefined' ? window : globalThis);
