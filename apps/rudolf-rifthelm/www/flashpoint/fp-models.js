/* ===== Rifthelm: Flashpoint: the models (docs/plan-flashpoint.md Part 2b; Stage A) =====
   Everything the battle draws, as render.js meshes (plain triangles; a vertex's colour alpha is how much it glows),
   built here in the ground's own frame: y up, a model facing +z with its right at +x.
   - A medium frame in Standard gear, in parts so it can move (hips, torso, head, upper and lower arms and legs), in
     the colours of the power it fights for: its field colour on the plates, its second colour in a band, its visor
     lit. Worn (Part 2b, items 7 and 8): the finish dulled, the plates' edges scuffed to the metal, and dirt rising from
     the boots, each soldier's a little different.
   - The weapons (GUNS; 0.5.0: every one of fp-arms.js's), each with where its sights look along, its muzzle, its back and
     its lights; a gatling's barrels apart, so they turn; (0.7.0) its sight apart too, any its mount takes (gunWith); a rocket, a puff of smoke or steam; a grenade.
   - The field (fp-field.js's list, merged into a few meshes: the ground, rocks and ice, walls and bunkers), the
     cannon on its plinth, the ring's beacons, the phase relays, a drop pod, and the carriers seen far overhead.
   - (0.2.0, Part 1c) The sky: its dome and cloud, the stars, the suns' and moons' discs (a moon in its phase), and
     what falls (rain, snow, dust).
   - A bolt's streak and an impact's flash.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Me = isNode ? require('../meshes.js') : root.RiftMeshes, Ar = isNode ? require('./fp-arms.js') : root.RiftFpArms, Fd0 = isNode ? require('./fp-field.js') : root.RiftFpField;
/* (0.16.0) the open field drawn: Frostgate Crag, or the battle's own (a Dreadnought road, fp-road.js), set by use() */
let Fd = Fd0; const use = F => { Fd = F && !F.CLOSE ? F : Fd0 };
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
/* ---------- the weapons, held along +z, the grip at the origin (0.5.0) ----------
   Worn as the armour is (Part 2b, item 7): parkerised and oiled, dark, the edges and grips rubbed to the metal, soot at
   the muzzle. GUNS: {mesh; barrels (a gatling's, turned about [0, y]); sy: how high the line through its sights runs; mz:
   the muzzle; back: how far it reaches behind the grip; lights: [x, y, z] of what glows with a charge; hip: carried low} */
function tube(m, cx, cy, r0, r1, z0, z1, seg, col) {   /* a cylinder along z, capped */
	for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832, P = (t, r, z) => [cx + Math.cos(t) * r, cy + Math.sin(t) * r, z], na = [Math.cos(a), Math.sin(a), 0], nb = [Math.cos(b), Math.sin(b), 0];
		const p = [P(a, r0, z0), P(b, r0, z0), P(b, r1, z1), P(a, r1, z1)], c = p.map(q => col(q, na));
		m.tri(p[0], p[1], p[2], [c[0], c[1], c[2]], na, nb, nb).tri(p[0], p[2], p[3], [c[0], c[2], c[3]], na, nb, na);
		for (const [z, q, w, n] of [[z0, p[1], p[0], [0, 0, -1]], [z1, p[3], p[2], [0, 0, 1]]]) { const o = [cx, cy, z]; m.tri(o, q, w, [col(o, n), col(q, n), col(w, n)], n, n, n) } }
	return m }
/* a ring standing across the line of sight, open in the middle (a reflex's frame, an optic's rims) */
function ring(m, cy, r, w, z0, z1, seg, col) {
	for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832, P = (t, k, z) => [Math.cos(t) * k, cy + Math.sin(t) * k, z];
		for (const [k, s] of [[r + w, 1], [r, -1]]) { const n = [Math.cos(a) * s, Math.sin(a) * s, 0]; m.quad(P(a, k, z0), P(b, k, z0), P(b, k, z1), P(a, k, z1), col(P(a, k, z0), n)) }
		for (const z of [z0, z1]) m.quad(P(a, r, z), P(b, r, z), P(b, r + w, z), P(a, r + w, z), col(P(a, r + w, z), [0, 0, z == z0 ? -1 : 1])) }
	return m }
const GUNMETAL = [0.25, 0.26, 0.265], GUNDARK = [0.155, 0.16, 0.17], GUNBARE = [0.43, 0.435, 0.43];
const worn = (base, mz) => p => { const n1 = N(p[0] * 38, p[1] * 38, p[2] * 22, 3), n2 = N(p[0] * 90, p[1] * 90, p[2] * 60, 8); let c = base.map(x => x * (0.82 + 0.36 * n1)); if (n2 > 0.74) c = mixc(c, GUNBARE, 0.45); if (mz && p[2] > mz - 0.12) c = mixc(c, [0.035, 0.034, 0.033], 0.6 * (1 - (mz - p[2]) / 0.12)); return [c[0], c[1], c[2], 0] };
const lit = (c, a) => () => [c[0], c[1], c[2], a == null ? 1 : a];
const CYAN = [0.4, 0.9, 1], BLUE = [0.29, 0.66, 1], AMBER = [0.69, 0.54, 0.23], JADE = [0.35, 0.94, 0.69], ORANGE = [0.91, 0.47, 0.17];
/* a reflex sight: a base, and an open frame to look through */
function reflex(m, y, z, g) { box(m, [-0.02, y, z], [0.02, y + 0.016, z + 0.075], g); for (const x of [-0.029, 0.025]) box(m, [x, y + 0.012, z + 0.03], [x + 0.004, y + 0.07, z + 0.05], g); box(m, [-0.029, y + 0.068, z + 0.03], [0.029, y + 0.073, z + 0.05], g); return m }
/* (0.7.0) the sights a weapon's mount takes (fp-arms.js OPTICS), each built onto a weapon by where its rail is: y the rail's
   height, z the sight's back, f where a front post stands [y, z], d the weapon's dark finish. Returns how high the line through it runs */
const SIGHTS = {
	iron(m, a, d) { if (a.built != null) return a.built;   /* (0.32.0: the Retro Carbine's peep and post are its own, drawn with it) */ const sy = a.y + (a.short ? 0.017 : 0.034), [fy, fz] = a.f, w = a.short ? 1 : 1.25; if (!a.short) box(m, [-0.016, a.y, a.z], [0.016, sy - 0.014, a.z + 0.03], d);
		/* (0.28.0: the shotgun's rear sight a ghost ring, the line of sight through its middle) */
		if (a.ghost) ring(m, sy - 0.004, 0.008, 0.003, a.z, a.z + 0.006, 10, d); else for (const x of [-0.014, 0.006]) box(m, [x * w, sy - 0.017, a.z], [(x + 0.008) * w, sy + 0.001, a.z + 0.015], d); if (!a.short) box(m, [-0.006, fy, fz - 0.004], [0.006, sy - 0.016, fz + 0.012], d); box(m, [-0.003, a.short ? fy : sy - 0.017, fz], [0.003, sy - 0.001, fz + 0.008], lit(a.bead || [0.6, 1, 0.7], 0.9)); return sy },   /* (0.27.0: the magnum's bead gold) */
	reflex(m, a, d) { if (a.short) { box(m, [-0.015, a.y, a.z], [0.015, a.y + 0.01, a.z + 0.045], d); for (const x of [-0.02, 0.017]) box(m, [x, a.y + 0.006, a.z + 0.02], [x + 0.003, a.y + 0.044, a.z + 0.032], d); box(m, [-0.02, a.y + 0.043, a.z + 0.02], [0.02, a.y + 0.047, a.z + 0.032], d); return a.y + 0.026 }
		reflex(m, a.y, a.z + 0.02, d); return a.y + 0.042 },
	optic(m, a, d) { const y = a.y + 0.052, z = a.z; box(m, [-0.012, a.y, z + 0.02], [0.012, a.y + 0.02, z + 0.12], d); ring(m, y, 0.03, 0.006, z, z + 0.035, 14, d); ring(m, y, 0.03, 0.006, z + 0.1, z + 0.135, 14, d); for (const x of [-0.036, 0.031]) box(m, [x, y - 0.005, z + 0.03], [x + 0.005, y + 0.005, z + 0.105], d); return y },
	scope(m, a, d) { const y = a.y + 0.048, z = a.z, l = Math.min(0.26, a.long || 0.26), k = l / 0.26; tube(m, 0, y, 0.021, 0.021, z, z + 0.2 * k, 10, d); tube(m, 0, y, 0.021, 0.031, z + 0.2 * k, z + l, 10, d); tube(m, 0, y, 0.027, 0.027, z + l - 0.005, z + l + 0.002, 10, lit([0.35, 0.5, 0.6], 0.3)); box(m, [-0.007, y + 0.02, z + 0.08], [0.007, y + 0.032, z + 0.1], d); for (const q of [0.04, 0.15]) box(m, [-0.012, a.y, z + q * k], [0.012, y - 0.018, z + q * k + 0.02], worn(GUNMETAL)); return y }};
const GUNS = {
	carbine: (() => { const m = mesh(), g = worn(GUNMETAL, 0.56), d = worn(GUNDARK), k = worn(GUNBARE);
		box(m, [-0.026, -0.05, -0.19], [0.026, 0.03, -0.05], d); box(m, [-0.034, -0.04, -0.07], [0.034, 0.055, 0.3], g); box(m, [-0.026, -0.03, 0.3], [0.026, 0.04, 0.42], d); tube(m, 0, 0.006, 0.016, 0.016, 0.42, 0.56, 8, g);
		box(m, [-0.022, -0.17, -0.03], [0.022, -0.04, 0.035], d); box(m, [-0.027, -0.16, 0.09], [0.027, -0.04, 0.16], k); box(m, [-0.02, -0.1, 0.32], [0.02, -0.03, 0.36], d);
		for (const x of [-0.0355, 0.0345]) box(m, [x, 0.008, 0.02], [x + 0.001, 0.018, 0.26], lit(CYAN, 0.8)); for (let i = 0; i < 4; i++) box(m, [-0.027, 0.041, 0.31 + i * 0.027], [0.027, 0.046, 0.322 + i * 0.027], k);
		return {mesh: m, rail: {y: 0.055, z: 0.02, f: [0.04, 0.385]}, mz: 0.56, back: 0.19} })(),
	pistol: (() => { const m = mesh(), g = worn(GUNMETAL, 0.21), d = worn(GUNDARK);
		box(m, [-0.021, 0, -0.05], [0.021, 0.05, 0.19], g); tube(m, 0, 0.026, 0.012, 0.012, 0.19, 0.21, 8, d); box(m, [-0.018, -0.13, -0.045], [0.018, 0.0, 0.015], d); box(m, [-0.014, -0.022, 0.015], [0.014, -0.014, 0.075], d);
		for (const x of [-0.0225, 0.0215]) box(m, [x, 0.02, 0.0], [x + 0.001, 0.03, 0.14], lit(CYAN, 0.8));
		return {mesh: m, rail: {y: 0.05, z: -0.045, f: [0.05, 0.17], short: true}, mz: 0.21, back: 0.05} })(),
	rotary: (() => { const m = mesh(), g = worn(GUNMETAL), d = worn(GUNDARK), b = mesh(), k = worn(GUNBARE, 0.62);
		box(m, [-0.028, -0.06, -0.22], [0.028, 0.03, -0.06], d); box(m, [-0.042, -0.06, -0.08], [0.042, 0.06, 0.24], g); box(m, [-0.022, -0.19, -0.03], [0.022, -0.06, 0.035], d);
		tube(m, 0, -0.115, 0.075, 0.075, 0.085, 0.16, 12, d); tube(m, 0, -0.115, 0.045, 0.045, 0.08, 0.165, 10, lit(AMBER, 0.1)); box(m, [-0.018, -0.13, 0.2], [0.018, -0.05, 0.235], d);
		for (let i = 0; i < 3; i++) { const a = i * 2.0944; tube(b, Math.cos(a) * 0.022, Math.sin(a) * 0.022, 0.0125, 0.0125, 0.24, 0.62, 7, k) } for (const z of [0.3, 0.58]) tube(b, 0, 0, 0.04, 0.04, z, z + 0.025, 10, d);
		return {mesh: m, rail: {y: 0.06, z: 0, f: [0.06, 0.22]}, barrels: b, by: 0.0, mz: 0.62, back: 0.22} })(),
	coil: (() => { const m = mesh(), g = worn(GUNMETAL), d = worn(GUNDARK), k = worn(GUNBARE, 0.86);
		box(m, [-0.026, -0.07, -0.28], [0.026, 0.025, -0.12], d); box(m, [-0.02, -0.02, -0.13], [0.02, 0.03, -0.04], g); box(m, [-0.034, -0.045, -0.05], [0.034, 0.05, 0.26], g); box(m, [-0.02, -0.17, -0.03], [0.02, -0.04, 0.03], d);
		box(m, [-0.024, -0.12, 0.1], [0.024, -0.04, 0.18], d); for (const y of [0.022, -0.03]) box(m, [-0.013, y, 0.26], [0.013, y + 0.018, 0.86], k);
		const lights = []; for (let i = 0; i < 5; i++) { const z = 0.32 + i * 0.1; box(m, [-0.027, -0.042, z], [0.027, 0.052, z + 0.035], worn([0.1, 0.19, 0.3])); for (const x of [-0.0285, 0.0275]) box(m, [x, -0.03, z + 0.01], [x + 0.001, 0.04, z + 0.024], lit(BLUE, 0.5)); lights.push([0, 0.004, z + 0.017]) }
		return {mesh: m, rail: {y: 0.05, z: 0, f: [0.04, 0.8]}, mz: 0.86, back: 0.28, lights} })(),
	capacitor: (() => { const m = mesh(), g = worn(GUNMETAL), d = worn(GUNDARK), k = worn(GUNBARE, 0.66);
		box(m, [-0.027, -0.06, -0.22], [0.027, 0.035, -0.07], d); box(m, [-0.036, -0.05, -0.08], [0.036, 0.05, 0.36], g); box(m, [-0.021, -0.17, -0.03], [0.021, -0.05, 0.035], d); box(m, [-0.022, -0.11, 0.26], [0.022, -0.05, 0.32], d);
		tube(m, 0, 0, 0.02, 0.02, 0.36, 0.66, 9, k); const lights = [];
		/* (its cells along both sides, dark until it charges; the rings at the muzzle) */
		for (let i = 0; i < 5; i++) { const z = 0.0 + i * 0.068; for (const x of [-0.046, 0.034]) box(m, [x, -0.028, z], [x + 0.012, 0.03, z + 0.048], worn([0.16, 0.17, 0.18])); lights.push([0.048, 0.001, z + 0.024], [-0.048, 0.001, z + 0.024]) }
		for (let i = 0; i < 3; i++) { const z = 0.46 + i * 0.07; tube(m, 0, 0, 0.036, 0.036, z, z + 0.022, 10, d); lights.push([0, 0, z + 0.011]) }
		return {mesh: m, rail: {y: 0.05, z: 0, f: [0.05, 0.33]}, mz: 0.67, back: 0.22, lights} })(),
	needle: (() => { const m = mesh(), st = p => { const k = 0.8 + 0.4 * N(p[0] * 30, p[1] * 30, p[2] * 30, 13); return [0.1 * k, 0.24 * k, 0.185 * k, 0] }, j = lit(JADE, 0.9);
		tube(m, 0, 0, 0.012, 0.046, -0.24, -0.02, 6, st); tube(m, 0, 0, 0.046, 0.04, -0.02, 0.34, 6, st); tube(m, 0, 0, 0.04, 0.008, 0.34, 0.7, 6, st); box(m, [-0.016, -0.17, -0.035], [0.016, -0.03, 0.02], st);
		for (const x of [-0.044, 0.042]) { box(m, [x, -0.004, 0.0], [x + 0.002, 0.004, 0.3], j); box(m, [x, 0.012, 0.1], [x + 0.002, 0.017, 0.2], j) } box(m, [-0.0165, -0.13, -0.02], [0.0165, -0.06, -0.01], j); tube(m, 0, 0, 0.007, 0.004, 0.7, 0.74, 6, lit(JADE, 1));
		ring(m, 0.092, 0.032, 0.0045, 0.1, 0.11, 16, j); box(m, [-0.004, 0.035, 0.1], [0.004, 0.058, 0.11], st); return {mesh: m, sy: 0.092, mz: 0.74, back: 0.24} })(),
	rotarycannon: (() => { const m = mesh(), g = worn(GUNMETAL), d = worn(GUNDARK), b = mesh(), k = worn(GUNBARE, 0.8);
		box(m, [-0.075, -0.09, -0.24], [0.075, 0.08, 0.2], g); box(m, [-0.085, -0.05, -0.2], [-0.075, 0.04, 0.14], d); box(m, [0.075, -0.05, -0.2], [0.085, 0.04, 0.14], d); box(m, [-0.02, 0.08, -0.12], [0.02, 0.15, -0.09], d); box(m, [-0.02, 0.08, 0.06], [0.02, 0.15, 0.09], d); box(m, [-0.018, 0.14, -0.13], [0.018, 0.168, 0.1], d);
		for (const x of [-0.0765, 0.0755]) box(m, [x, 0.055, -0.22], [x + 0.001, 0.067, 0.18], lit(ORANGE, 0.35)); box(m, [-0.06, -0.2, -0.16], [0.06, -0.09, 0.02], d); for (let i = 0; i < 6; i++) box(m, [0.06, -0.19 + i * 0.022, -0.1], [0.1 - i * 0.004, -0.175 + i * 0.022, -0.04], lit(AMBER, 0.05));
		for (let i = 0; i < 6; i++) { const a = i * 1.0472; tube(b, Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.015, 0.015, 0.2, 0.8, 7, k) } for (const z of [0.2, 0.46, 0.74]) tube(b, 0, 0, 0.068, 0.068, z, z + 0.03, 12, d);
		return {mesh: m, barrels: b, by: 0, sy: 0.17, mz: 0.8, back: 0.24, hip: true} })(),
	rockets: (() => { const m = mesh(), o = worn([0.17, 0.185, 0.15], 0.72), d = worn(GUNDARK);
		box(m, [-0.1, -0.08, -0.42], [0.1, 0.1, 0.6], o); for (const [x, y] of [[-0.05, 0.055], [0.05, 0.055], [-0.05, -0.035], [0.05, -0.035]]) { tube(m, x, y, 0.041, 0.041, 0.6, 0.72, 10, d); tube(m, x, y, 0.026, 0.004, 0.66, 0.735, 8, lit([0.75, 0.3, 0.2], 0.15)) }
		box(m, [-0.104, -0.084, 0.5], [0.104, 0.104, 0.58], d); box(m, [-0.104, -0.084, -0.42], [0.104, 0.104, -0.34], d); for (const x of [-0.1015, 0.1005]) box(m, [x, 0.02, -0.3], [x + 0.001, 0.045, 0.45], lit(ORANGE, 0.25));
		box(m, [-0.02, -0.21, -0.03], [0.02, -0.08, 0.03], d); box(m, [-0.02, -0.19, 0.24], [0.02, -0.08, 0.3], d); return {mesh: m, sy: 0.12, mz: 0.74, back: 0.42, hip: true} })(),
	/* (0.27.0, Part 3c item 12) the burst rifle: a bullpup, its magazine behind the grip, a slotted handguard, a ported muzzle and
	   three small lamps on its left side that are the burst's count */
	burst: (() => { const m = mesh(), g = worn(GUNMETAL, 0.52), d = worn(GUNDARK), k = worn(GUNBARE, 0.52);
		box(m, [-0.034, -0.055, -0.3], [0.034, 0.048, 0.2], g); box(m, [-0.037, -0.075, -0.33], [0.037, 0.056, -0.295], d); box(m, [-0.036, 0.0, -0.06], [-0.034, 0.03, 0.05], d);
		box(m, [-0.022, -0.165, -0.21], [0.022, -0.055, -0.12], d); box(m, [-0.024, -0.175, -0.215], [0.024, -0.162, -0.115], k);
		box(m, [-0.02, -0.165, -0.025], [0.02, -0.055, 0.035], d); box(m, [-0.012, -0.065, -0.03], [0.012, -0.057, 0.07], d);
		box(m, [-0.03, -0.048, 0.2], [0.03, 0.036, 0.37], d); for (let i = 0; i < 4; i++) for (const x of [-0.031, 0.03]) box(m, [x, -0.02, 0.22 + i * 0.035], [x + 0.001, 0.012, 0.24 + i * 0.035], k);
		tube(m, 0, -0.004, 0.013, 0.013, 0.37, 0.48, 8, g); tube(m, 0, -0.004, 0.02, 0.02, 0.48, 0.52, 8, d); for (const x of [-0.021, 0.02]) box(m, [x, -0.01, 0.49], [x + 0.001, 0.002, 0.51], k);
		box(m, [-0.012, 0.048, -0.16], [0.012, 0.057, 0.19], d); for (let i = 0; i < 3; i++) box(m, [-0.0355, 0.012, -0.2 + i * 0.03], [-0.0345, 0.022, -0.19 + i * 0.03], lit([1, 0.86, 0.6], 0.7));
		return {mesh: m, rail: {y: 0.057, z: -0.06, f: [0.04, 0.33], short: true}, mz: 0.52, back: 0.33} })(),
	/* the magnum revolver: a long barrel over its lug, a frame with its five-chamber cylinder apart (cyl: turned a fifth a shot about
	   its own axis at cyc, and swung out to the left to be loaded), a hammer, and a gold bead on its front sight */
	magnum: (() => { const m = mesh(), c = mesh(), g = worn(GUNMETAL, 0.29), d = worn(GUNDARK), k = worn(GUNBARE, 0.29);
		box(m, [-0.016, 0.054, -0.05], [0.016, 0.064, 0.1], g); box(m, [-0.016, -0.004, -0.05], [0.016, 0.008, 0.1], g); box(m, [-0.016, 0.0, -0.05], [0.016, 0.06, 0.012], g); box(m, [-0.016, 0.0, 0.082], [0.016, 0.06, 0.1], g);
		tube(m, 0, 0.042, 0.011, 0.011, 0.1, 0.29, 9, g); box(m, [-0.009, 0.016, 0.1], [0.009, 0.034, 0.27], g); box(m, [-0.002, 0.003, 0.012], [0.002, 0.018, 0.082], d);
		box(m, [-0.005, 0.05, -0.07], [0.005, 0.072, -0.045], d); box(m, [-0.016, -0.125, -0.07], [0.016, 0.0, -0.01], d); box(m, [-0.018, -0.12, -0.075], [0.018, -0.03, -0.055], k);
		box(m, [-0.011, -0.034, 0.0], [0.011, -0.026, 0.05], d); box(m, [-0.002, -0.026, 0.012], [0.002, 0.0, 0.02], k);
		tube(c, 0, 0, 0.028, 0.028, -0.033, 0.033, 15, g); tube(c, 0, 0, 0.006, 0.006, -0.036, 0.036, 6, d);
		for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i * 1.2566; tube(c, Math.cos(a) * 0.016, Math.sin(a) * 0.016, 0.0065, 0.0065, 0.031, 0.0345, 7, () => [0.03, 0.03, 0.03, 0]); box(c, [Math.cos(a + 0.63) * 0.027 - 0.002, Math.sin(a + 0.63) * 0.027 - 0.002, -0.02], [Math.cos(a + 0.63) * 0.027 + 0.002, Math.sin(a + 0.63) * 0.027 + 0.002, 0.02], k) }
		return {mesh: m, cyl: c, cyc: [0, 0.03, 0.047], rail: {y: 0.064, z: -0.045, f: [0.053, 0.275], short: true, bead: [1, 0.78, 0.3]}, mz: 0.29, back: 0.075} })(),
	/* (0.28.0, Part 3c item 12; 0.28.1: restyled at the owner's word, 2026-12-21: "a bit more sci-fi styled in its appearance, but still being
	   lever-action") the lever-action shotgun: a slab-sided receiver with a lit strip over its loading gate, the barrel in a vented
	   shroud ending in a ported brake, the tube of shells under it with six amber pips along its side, a ribbed fore-end, a
	   skeleton stock of two struts, and the lever apart (lev: swung down and forward about lvc when it's worked) */
	lever: (() => { const m = mesh(), v = mesh(), g = worn(GUNMETAL, 0.68), d = worn(GUNDARK), k = worn(GUNBARE, 0.68), A = lit([1, 0.72, 0.3], 0.75);
		box(m, [-0.02, -0.012, -0.07], [0.02, 0.058, 0.16], g); box(m, [-0.022, 0.004, -0.05], [0.022, 0.046, 0.13], d); box(m, [-0.013, 0.058, -0.03], [0.013, 0.063, 0.14], d);   /* (the receiver, its side plates, the top) */
		box(m, [-0.017, -0.006, 0.16], [0.017, 0.056, 0.2], d); box(m, [-0.02, -0.012, -0.085], [0.02, 0.05, -0.07], k);   /* (its stepped front, the collar at its back) */
		box(m, [0.022, 0.01, 0.03], [0.0235, 0.03, 0.1], k); box(m, [0.0232, 0.014, 0.036], [0.0242, 0.026, 0.094], d); box(m, [0.022, 0.035, 0.02], [0.0228, 0.04, 0.11], A);   /* (the loading gate, the strip over it) */
		box(m, [-0.0228, 0.035, 0.02], [-0.022, 0.04, 0.11], A);
		tube(m, 0, 0.042, 0.0115, 0.0115, 0.2, 0.61, 10, g); box(m, [-0.017, 0.026, 0.2], [0.017, 0.06, 0.5], d); box(m, [-0.012, 0.06, 0.21], [0.012, 0.064, 0.49], g);   /* (the barrel in its shroud) */
		for (let i = 0; i < 6; i++) for (const x of [-0.0178, 0.017]) box(m, [x, 0.034, 0.225 + i * 0.045], [x + 0.0008, 0.052, 0.25 + i * 0.045], k);   /* (its vents) */
		box(m, [-0.02, 0.022, 0.6], [0.02, 0.064, 0.66], d); for (const z of [0.612, 0.632]) for (const x of [-0.0208, 0.02]) box(m, [x, 0.03, z], [x + 0.0008, 0.056, z + 0.012], k);   /* (the brake and its ports) */
		tube(m, 0, 0.01, 0.0115, 0.0115, 0.2, 0.57, 9, g); tube(m, 0, 0.01, 0.013, 0.013, 0.565, 0.58, 9, k);   /* (the tube of shells and its cap) */
		for (let i = 0; i < 6; i++) box(m, [0.0112, 0.006, 0.42 + i * 0.022], [0.0122, 0.014, 0.434 + i * 0.022], () => [0.04, 0.035, 0.03, 0]);   /* (a pip for each shell: dark here, lit by the view for each shell in the tube: pips) */
		box(m, [-0.022, -0.016, 0.21], [0.022, 0.002, 0.4], d); for (let i = 0; i < 7; i++) box(m, [-0.0228, -0.014, 0.222 + i * 0.025], [0.0228, -0.002, 0.232 + i * 0.025], g);   /* (the fore-end and its ribs) */
		for (const z of [0.2, 0.52]) box(m, [-0.015, -0.004, z], [0.015, 0.03, z + 0.012], k);   /* (the bands that hold the tube) */
		box(m, [-0.016, -0.05, -0.2], [0.016, 0.03, -0.085], d);   /* (the wrist) */
		box(m, [-0.011, 0.018, -0.365], [0.011, 0.04, -0.2], g); box(m, [-0.011, -0.085, -0.365], [0.011, -0.068, -0.19], g); box(m, [-0.011, -0.07, -0.215], [0.011, -0.045, -0.19], g);   /* (the stock's two struts) */
		box(m, [-0.009, -0.07, -0.3], [0.009, 0.02, -0.285], d); box(m, [-0.018, -0.09, -0.385], [0.018, 0.044, -0.365], d); box(m, [-0.0185, -0.08, -0.39], [0.0185, 0.034, -0.384], k);   /* (the web between them, the butt and its pad) */
		box(m, [-0.003, -0.03, 0.035], [0.003, -0.012, 0.045], k);   /* (the trigger) */
		/* (the lever, about its pin at the front of the receiver's underside: the guard round the trigger, and behind it the loop that
		   hangs under the wrist) */
		box(v, [-0.005, -0.04, -0.085], [0.005, -0.032, -0.005], d); box(v, [-0.005, -0.04, -0.009], [0.005, 0.002, -0.001], d);
		box(v, [-0.005, -0.1, -0.205], [0.005, -0.092, -0.085], d); box(v, [-0.005, -0.1, -0.209], [0.005, -0.038, -0.201], d); box(v, [-0.005, -0.1, -0.089], [0.005, -0.032, -0.081], d);
		box(v, [-0.0055, -0.1, -0.16], [0.0055, -0.092, -0.13], A);   /* (a lit grip mark on the loop) */
		return {mesh: m, lev: v, lvc: [0, -0.014, 0.075], pips: [0, 1, 2, 3, 4, 5].map(i => [0.0125, 0.01, 0.537 - i * 0.022]), rail: {y: 0.064, z: -0.01, f: [0.064, 0.635], short: true, ghost: true, bead: [1, 0.72, 0.3]}, mz: 0.66, back: 0.39} })(),
	/* (0.29.0, Part 3c item 12) the rotary grenade launcher: a short frame with a pistol grip and a slab stock, a fat six-chamber drum ahead
	   of the grip in an open cage (drum: turned a sixth, a click, at each shot and each round loaded, about dc), a short wide barrel off
	   the top chamber with a fore-grip under it, a spring cap on the cage's front, a loading gate on the right behind a lit strip (gate:
	   swung out about gc while it is loaded), and the ladder sight on top (ladder: folded flat along the frame about lc, flipped up
	   as it comes to the eye), its post on the muzzle */
	launcher: (() => { const m = mesh(), dr = mesh(), gt = mesh(), ld = mesh(), g = worn(GUNMETAL, 0.5), d = worn(GUNDARK), k = worn(GUNBARE, 0.5), A = lit([1, 0.62, 0.22], 0.8), O = worn([0.2, 0.23, 0.17]);
		box(m, [-0.03, -0.045, -0.13], [0.03, 0.06, 0.09], g); box(m, [-0.032, -0.02, -0.11], [0.032, 0.04, 0.06], d);   /* (the frame, its side plates) */
		box(m, [-0.022, -0.17, -0.05], [0.022, -0.045, 0.015], d); box(m, [-0.024, -0.178, -0.055], [0.024, -0.165, 0.02], k);   /* (the pistol grip) */
		box(m, [-0.012, -0.085, 0.015], [0.012, -0.077, 0.085], d); box(m, [-0.012, -0.085, 0.077], [0.012, -0.045, 0.085], d); box(m, [-0.003, -0.07, 0.03], [0.003, -0.045, 0.04], k);   /* (the guard, the trigger) */
		box(m, [-0.017, -0.1, -0.37], [0.017, 0.04, -0.13], d); box(m, [-0.0175, -0.06, -0.3], [0.0175, 0.0, -0.18], () => [0.06, 0.06, 0.065, 0]); box(m, [-0.02, -0.11, -0.385], [0.02, 0.05, -0.365], k);   /* (the stock, its cut, its pad) */
		box(m, [-0.024, 0.088, 0.09], [0.024, 0.104, 0.3], g); box(m, [-0.024, -0.105, 0.09], [0.024, -0.09, 0.3], g); box(m, [-0.045, -0.06, 0.285], [0.045, 0.104, 0.315], g);   /* (the cage: top strap, bottom strap, front plate) */
		tube(m, 0, -0.008, 0.022, 0.022, 0.3, 0.34, 10, d); tube(m, 0, -0.008, 0.012, 0.012, 0.34, 0.352, 8, A);   /* (the spring's cap, lit at its centre) */
		tube(m, 0, 0.042, 0.03, 0.03, 0.315, 0.53, 12, g); tube(m, 0, 0.042, 0.034, 0.034, 0.5, 0.54, 12, d); tube(m, 0, 0.042, 0.021, 0.021, 0.535, 0.542, 10, () => [0.03, 0.03, 0.03, 0]);   /* (the barrel, its muzzle ring and bore) */
		for (let i = 0; i < 4; i++) box(m, [-0.0335, 0.03, 0.34 + i * 0.04], [0.0335, 0.054, 0.355 + i * 0.04], k);   /* (its cooling bands) */
		box(m, [-0.016, -0.12, 0.38], [0.016, 0.012, 0.42], d); box(m, [-0.018, -0.128, 0.375], [0.018, -0.115, 0.425], k);   /* (the fore-grip) */
		box(m, [0.03, 0.054, -0.05], [0.0315, 0.06, 0.08], A); box(m, [-0.0315, 0.054, -0.05], [-0.03, 0.06, 0.08], A);   /* (the lit strips over the gate) */
		box(m, [-0.004, 0.072, 0.49], [0.004, 0.13, 0.5], d); box(m, [-0.0025, 0.129, 0.49], [0.0025, 0.137, 0.5], lit([1, 0.7, 0.3], 0.9));   /* (the post at the muzzle, its bead) */
		box(m, [-0.016, 0.06, -0.02], [0.016, 0.07, 0.07], d);   /* (the ladder's bed) */
		/* the drum: six chambers round its axis (one at the top, in line with the barrel), fluted between them, and its rear plate */
		tube(dr, 0, 0, 0.078, 0.078, -0.09, 0.09, 18, O); tube(dr, 0, 0, 0.081, 0.081, -0.095, -0.078, 18, d); tube(dr, 0, 0, 0.081, 0.081, 0.078, 0.095, 18, d);
		for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * 1.0472, b = a + 0.5236; tube(dr, Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.02, 0.02, 0.089, 0.098, 9, () => [0.035, 0.035, 0.032, 0]);
			box(dr, [Math.cos(b) * 0.079 - 0.005, Math.sin(b) * 0.079 - 0.005, -0.07], [Math.cos(b) * 0.079 + 0.005, Math.sin(b) * 0.079 + 0.005, 0.07], d) }
		tube(dr, 0, 0, 0.014, 0.014, -0.1, 0.1, 8, k);
		/* the loading gate: a hatch on the right, hinged at its front edge */
		box(gt, [0, -0.028, -0.06], [0.006, 0.028, 0], k); box(gt, [0.006, -0.008, -0.05], [0.009, 0.008, -0.01], d);
		/* the ladder, upright: two rails on a hinge block, its three marks across them lit (25, 50, 75 m) and a notch at the top, which
		   the line of sight runs through (sy) with the bead on the post: the marks hang below it, where the HUD draws them */
		box(ld, [-0.016, 0, -0.006], [0.016, 0.008, 0.006], d); for (const x of [-0.016, 0.012]) box(ld, [x, 0, -0.003], [x + 0.004, 0.066, 0.003], d);
		for (const y of [0.026, 0.04, 0.054]) box(ld, [-0.012, y, -0.002], [0.012, y + 0.0025, 0.002], lit([0.9, 0.95, 0.7], 0.6)); box(ld, [-0.016, 0.064, -0.003], [0.016, 0.07, 0.003], d);
		return {mesh: m, drum: dr, dc: [0, -0.008, 0.19], gate: gt, gc: [0.031, 0.0, 0.09], ladder: ld, lc: [0, 0.07, -0.01], sy: 0.137, mz: 0.54, back: 0.385} })(),
	/* (0.30.0, Part 3c item 12) the neutron lancer, braced at the hip: a squat power block behind the grip with a carry handle over it, and
	   ahead of it a long flat slab of a barrel ringed by six coils (dark until they charge: coils, where each glows, rear to front, three
	   points round each), a brace grip under the slab, a split emitter at its end lit white-violet, and a sling from the block's back
	   to the slab's front, hanging below, by which a heavy suit carries it */
	neutron: (() => { const m = mesh(), g = worn(GUNMETAL, 0.62), d = worn(GUNDARK), k = worn(GUNBARE, 0.62), cu = worn([0.3, 0.2, 0.15]), V = lit([0.82, 0.72, 1], 0.9), coils = [];
		box(m, [-0.085, -0.085, -0.36], [0.085, 0.095, 0.1], g); box(m, [-0.09, -0.05, -0.32], [0.09, 0.06, 0.06], d);   /* (the block, its side plates) */
		for (let i = 0; i < 4; i++) box(m, [-0.0905, -0.035 + i * 0.022, -0.3], [0.0905, -0.026 + i * 0.022, -0.02], k);   /* (its cooling fins) */
		box(m, [-0.02, 0.095, -0.24], [0.02, 0.16, -0.21], d); box(m, [-0.02, 0.095, 0.0], [0.02, 0.16, 0.03], d); box(m, [-0.018, 0.15, -0.25], [0.018, 0.172, 0.04], d);   /* (the carry handle) */
		box(m, [-0.022, -0.21, -0.04], [0.022, -0.085, 0.03], d); box(m, [-0.024, -0.218, -0.045], [0.024, -0.206, 0.035], k);   /* (the grip) */
		box(m, [-0.05, -0.045, 0.1], [0.05, 0.055, 0.96], g); box(m, [-0.052, 0.04, 0.12], [0.052, 0.058, 0.94], d); box(m, [-0.052, -0.048, 0.12], [0.052, -0.03, 0.94], d);   /* (the slab, its top and bottom rails) */
		for (const x of [-0.0525, 0.0515]) box(m, [x, -0.004, 0.12], [x + 0.001, 0.008, 0.94], V);   /* (a lit seam along each side) */
		box(m, [-0.018, -0.17, 0.44], [0.018, -0.045, 0.49], d); box(m, [-0.02, -0.178, 0.435], [0.02, -0.165, 0.495], k);   /* (the brace grip) */
		for (let i = 0; i < 6; i++) { const z = 0.2 + i * 0.12; tube(m, 0, 0.005, 0.074, 0.074, z, z + 0.034, 14, cu); tube(m, 0, 0.005, 0.078, 0.078, z + 0.012, z + 0.022, 14, d);
			for (const [x, y] of [[0, 0.083], [0.08, 0.005], [-0.08, 0.005]]) coils.push([x, y, z + 0.017]) }
		box(m, [-0.05, 0.012, 0.96], [0.05, 0.055, 1.02], d); box(m, [-0.05, -0.045, 0.96], [0.05, -0.002, 1.02], d); box(m, [-0.036, -0.002, 0.97], [0.036, 0.012, 1.015], V);   /* (the split emitter, lit between its jaws) */
		/* the sling: from the block's back, down below the grip, and up to the slab's front */
		const st = worn([0.12, 0.115, 0.1]); box(m, [-0.012, -0.09, -0.37], [0.012, -0.08, -0.33], st); box(m, [-0.012, -0.3, -0.35], [0.012, -0.29, 0.62], st); box(m, [-0.012, -0.3, -0.37], [0.012, -0.08, -0.36], st); box(m, [-0.012, -0.3, 0.62], [0.012, -0.045, 0.63], st);
		return {mesh: m, coils, sy: 0.17, mz: 1.0, back: 0.36, hip: true} })(),
	/* (0.32.0, Part 3d item 16) the Retro Carbine, from the owner's blueprint (docs/flashpoint-arms/rifle-blueprint.png), its outline
	   taken point by point from the drawing (BP: the drawing's pixels, 0.7 mm each, the grip at the origin): the looped stock and grip in
	   one piece, the receiver, the trigger in its guard, the magazine catch, the stepped shroud, the side panels and handguard round the
	   barrel, the open struts by the muzzle under the top strap, and the gas block with its hooded front post. Apart, to move:
	   cover: the forward bolt assembly (16) with its rugged rear sight (11), forked over the port on top, and the block under it with the
	     ejector (10): slid back 4 cm at each shot, and pulled back to charge it;
	   rod: the reciprocating rod (12), forked at the port, from the gas block back, moving with the cover;
	   mags: what feeds it, by tier (the ribbed magazine curving forward, a drum, a cassette), rocked about magc, the hook at its front;
	   sel: the selector above the grip on the right, about selc; trg: the trigger, about trgc.
	   port: where a spent case leaves (upward, between the rear sight and the shroud); gas: the gas block's port; rear: the rear sight */
	retro: (() => { const s = 0.0007, P = (x, y) => [(x - 265) * s, (170 - y) * s], Z = x => (x - 265) * s, Y = y => (170 - y) * s;
		const g = worn([0.34, 0.35, 0.355], 0.72), d = worn(GUNDARK), bl = worn([0.12, 0.125, 0.135]), k = worn(GUNBARE, 0.72), fu = worn([0.2, 0.205, 0.18]), gr = worn([0.42, 0.43, 0.43]);
		/* a side profile (the drawing's points, convex, in order) made solid between -w and w across */
		const prism = (m, pts, w, col) => { const q = pts.map(p => P(p[0], p[1])), n = q.length, cz = q.reduce((a, p) => a + p[0], 0) / n, cy = q.reduce((a, p) => a + p[1], 0) / n;
			const tri = (a, b, c, out) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
				if (nn[0] * out[0] + nn[1] * out[1] + nn[2] * out[2] < 0) [b, c] = [c, b]; m.tri(a, b, c, [col(a, out), col(b, out), col(c, out)], out, out, out) };
			for (const x of [-w, w]) for (let i = 1; i < n - 1; i++) tri([x, q[0][1], q[0][0]], [x, q[i][1], q[i][0]], [x, q[i + 1][1], q[i + 1][0]], [Math.sign(x), 0, 0]);
			for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n], ez = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ez, ey) || 1; let o = [0, -ez / l, ey / l]; if (o[2] * (a[0] - cz) + o[1] * (a[1] - cy) < 0) o = o.map(v => -v);
				tri([-w, a[1], a[0]], [w, a[1], a[0]], [w, b[1], b[0]], o); tri([-w, a[1], a[0]], [w, b[1], b[0]], [-w, b[1], b[0]], o) }
			return m };
		const bx = (m, x0, y0, x1, y1, w0, w1, col) => box(m, [w1 == null ? -w0 : w0, Y(y1), Z(x0)], [w1 == null ? w0 : w1, Y(y0), Z(x1)], col);
		const m = mesh(), cv = mesh(), rd = mesh(), sl = mesh(), tg = mesh();
		/* the stock and grip, one piece; the butt plate */
		prism(m, [[0, 140], [240, 140], [240, 215], [0, 290]], 0.018, fu); prism(m, [[165, 140], [195, 95], [300, 92], [300, 140]], 0.018, fu); bx(m, 240, 140, 302, 215, 0.02, null, fu);
		prism(m, [[240, 215], [300, 250], [280, 390], [190, 355]], 0.016, fu); bx(m, -7, 136, 0, 294, 0.0195, null, d);
		/* the receiver, over the grip and round the chamber (its walls up to the cover; open on top between them: the port) */
		bx(m, 300, 88, 463, 200, 0.023, null, g); bx(m, 463, 110, 476, 200, 0.023, null, g); bx(m, 300, 200, 362, 248, 0.019, null, g); bx(m, 476, 138, 676, 245, 0.024, null, g);
		bx(m, 355, 240, 450, 248, 0.006, null, d); bx(m, 440, 197, 450, 248, 0.006, null, d);   /* (the trigger guard) */
		bx(m, 452, 195, 464, 276, 0.007, null, gr);   /* (the magazine catch, 7) */
		/* the stepped shroud, the side panels and handguard round the barrel, the barrel */
		bx(m, 655, 138, 1040, 165, 0.021, null, g); prism(m, [[1040, 138], [1054, 162], [1040, 165]], 0.019, g);
		bx(m, 675, 165, 976, 195, 0.019, null, d); prism(m, [[675, 195], [976, 195], [962, 222], [675, 222]], 0.021, fu);
		for (let i = 0; i < 6; i++) bx(m, 700 + i * 44, 200, 722 + i * 44, 216, -0.0215, 0.0215, d);   /* (the handguard's grooves) */
		tube(m, 0, Y(190), 0.0065, 0.0065, Z(676), Z(1295), 9, d); tube(m, 0, Y(190), 0.0095, 0.0095, Z(1268), Z(1295), 9, d);
		/* the open struts by the muzzle under the top strap, the bar under the gas block, the gas block and its hooded post */
		bx(m, 1030, 97, 1252, 106, 0.006, null, g); prism(m, [[1040, 106], [1056, 106], [1088, 140], [1072, 140]], 0.012, g); prism(m, [[1110, 106], [1124, 106], [1150, 150], [1136, 150]], 0.012, g);
		bx(m, 1075, 150, 1292, 163, 0.012, null, d);
		prism(m, [[1185, 150], [1250, 150], [1250, 84], [1212, 84]], 0.0125, gr);
		for (const sg of [-1, 1]) bx(m, 1214, 66, 1250, 84, sg < 0 ? -0.0125 : 0.008, sg < 0 ? -0.008 : 0.0125, gr);
		bx(m, 1226, 78, 1236, 84, 0.0018, null, d); bx(m, 1227, 76, 1235, 78.5, 0.0018, null, lit([0.75, 1, 0.6], 0.85));   /* (the post, its tip lit) */
		/* the forward bolt assembly: forked over the port; its wedge, its block with the ejector, its rugged rear sight */
		/* (the drawing's black edge along its top and the white under it to the shroud are all of it: a tall cover enclosing the rod) */
		prism(cv, [[465, 110], [482, 88], [482, 110]], 0.02, bl); bx(cv, 482, 88, 546, 138, 0.02, null, bl);
		for (const sg of [-1, 1]) bx(cv, 546, 88, 652, 138, sg < 0 ? -0.02 : 0.009, sg < 0 ? -0.009 : 0.02, bl);
		bx(cv, 652, 88, 830, 138, 0.02, null, bl); prism(cv, [[830, 88], [856, 88], [870, 101], [870, 112], [860, 138], [830, 138]], 0.02, bl); bx(cv, 856, 100, 980, 110, 0.016, null, bl);
		for (const sg of [-1, 1]) bx(cv, 560, 112, 640, 116, sg < 0 ? -0.0205 : 0.02, sg < 0 ? -0.02 : 0.0205, k);   /* (a rubbed line along each arm, where the hand meets it) */
		bx(cv, 488, 117, 655, 135, 0.017, null, d); bx(cv, 500, 114.5, 615, 117.5, 0.004, null, k);
		bx(cv, 498, 80, 546, 88, 0.014, null, d); for (const sg of [-1, 1]) bx(cv, 504, 64, 538, 88, sg < 0 ? -0.0145 : 0.0098, sg < 0 ? -0.0098 : 0.0145, d);
		ring(cv, Y(78), 0.0052, 0.0028, Z(518), Z(527), 12, d); box(cv, [-0.004, Y(88), Z(518)], [0.004, Y(84), Z(527)], d);
		for (let i = 0; i < 4; i++) bx(cv, 506 + i * 8, 66, 510 + i * 8, 70, -0.0148, 0.0148, k);   /* (its grip ridges, rugged for the hand) */
		/* the rod, forked at the port, its head forward in the gas block */
		bx(rd, 445, 113, 546, 118, 0.0035, null, gr); for (const sg of [-1, 1]) bx(rd, 546, 113, 652, 118, sg * 0.0145 - 0.003, sg * 0.0145 + 0.003, gr); bx(rd, 652, 113, 1256, 118, 0.0035, null, gr);
		prism(rd, [[1255, 107], [1269, 115.5], [1255, 124]], 0.004, gr);
		/* the selector lever (about its pin) and the trigger (about its pivot) */
		/* (0.34.0) built where they sit, about their pins (fp-view.js turns them about selc and trgc): they had been built about the
		   frame's origin, so the trigger was drawn in the grip, 10 cm behind its guard */
		const at3 = (c, v) => [v[0] + c[0], v[1] + c[1], v[2] + c[2]], sc = [0, Y(128), Z(318)], tc = [0, Y(200), Z(405)];
		box(sl, at3(sc, [0.023, -0.003, -0.03]), at3(sc, [0.0275, 0.003, 0.002]), d); box(sl, at3(sc, [0.0255, -0.004, -0.034]), at3(sc, [0.029, 0.004, -0.026]), k);
		box(tg, at3(tc, [-0.003, -0.026, -0.002]), at3(tc, [0.003, 0, 0.006]), d); box(tg, at3(tc, [-0.003, -0.033, -0.008]), at3(tc, [0.003, -0.024, 0.0]), d);
		/* what feeds it: the magazine curving forward with its two ribs; a drum on a short neck; a twin-drum cassette */
		const mag = mesh(), drum = mesh(), cas = mesh(), mg = worn([0.31, 0.32, 0.32]);
		prism(mag, [[482, 245], [665, 242], [715, 385], [578, 468]], 0.015, mg);
		for (const [a, b] of [[[545, 262], [588, 390]], [[600, 262], [642, 372]]]) prism(mag, [a, [a[0] + 7, a[1]], [b[0] + 7, b[1]], b], 0.0158, d);
		/* (0.32.0) The drum lies as its rounds do, along the barrel: its round faces look to the muzzle and to the shooter,
		   and from the side it is a slab as long as a round (the owner, 2026-12-22: "Check the direction the drum magazine is
		   facing … It needs to be fixed"; it had been built with its axis across the rifle, as a wheel is seen from the side).
		   A neck into the well; the drum; a raised rim at each face; on the shooter's face, the hub and its winding key. */
		bx(drum, 488, 242, 640, 304, 0.016, null, mg);
		{ const yc = Y(374), r = 0.062, z0 = Z(494), z1 = Z(634);
			tube(drum, 0, yc, r, r, z0, z1, 24, mg); tube(drum, 0, yc, r + 0.0025, r + 0.0025, z0 - 0.002, z0 + 0.007, 24, d); tube(drum, 0, yc, r + 0.0025, r + 0.0025, z1 - 0.007, z1 + 0.002, 24, d);
			tube(drum, 0, yc, 0.036, 0.036, z0 - 0.004, z0, 20, d); tube(drum, 0, yc, 0.011, 0.011, z0 - 0.008, z0, 12, k); box(drum, [-0.019, yc - 0.004, z0 - 0.011], [0.019, yc + 0.004, z0 - 0.007], k);
			tube(drum, 0, yc, 0.03, 0.03, z1, z1 + 0.004, 20, d); tube(drum, 0, yc, 0.008, 0.008, z1, z1 + 0.007, 10, k) }
		/* (0.32.0) The cassette is a twin drum (the owner, 2026-12-22, with a picture of one: "similar to cassette magazines for
		   M4 rifles"): a straight tower into the well, a drum each side of it lying as the rounds do, and a bar across the
		   front that clamps the two to the tower. It had been a broad flat box, this plan's own guess. */
		bx(cas, 488, 242, 640, 418, 0.016, null, mg); bx(cas, 492, 300, 636, 306, 0.0172, null, d);
		for (const sg of [-1, 1]) { const xc = sg * 0.067, yc = Y(352), r = 0.051, z0 = Z(497), z1 = Z(631);
			tube(cas, xc, yc, r, r, z0, z1, 22, mg); tube(cas, xc, yc, r + 0.0022, r + 0.0022, z0 - 0.002, z0 + 0.007, 22, d); tube(cas, xc, yc, r + 0.0022, r + 0.0022, z1 - 0.007, z1 + 0.002, 22, d);
			tube(cas, xc, yc, 0.03, 0.03, z0 - 0.004, z0, 18, d); tube(cas, xc, yc, 0.006, 0.006, z0 - 0.007, z0, 10, k);   /* (the shooter's face: a sunk plate and its screw) */
			tube(cas, xc, yc, 0.03, 0.03, z1, z1 + 0.004, 18, d); tube(cas, xc, yc, 0.006, 0.006, z1, z1 + 0.007, 10, k) }
		box(cas, [-0.074, Y(398), Z(631)], [0.074, Y(380), Z(641)], d); box(cas, [-0.015, Y(410), Z(628)], [0.015, Y(368), Z(646)], mg); tube(cas, 0, Y(389), 0.005, 0.005, Z(646), Z(649), 10, k);
		return {mesh: m, cover: cv, rod: rd, sel: sl, selc: [0, Y(128), Z(318)], trg: tg, trgc: [0, Y(200), Z(405)], mags: {magazine: mag, drum, cassette: cas}, magc: [0, Y(245), Z(665)],
			port: [0, Y(110), Z(600)], gas: [0, Y(178), Z(1218)], rear: [0, Y(78), Z(522)], travel: 0.04,
			rail: {y: 0.066, z: Z(700), f: [Y(78), Z(1231)], built: Y(78), mount: {y0: Y(138), x: 0.021}}, mz: Z(1295), back: (265 + 7) * s} })()};
/* a weapon with a sight on it: {mesh, sy (how high the line through it runs)}, kept once made; with none named, or one it
   doesn't take, its own. A weapon with no rail is as it is */
function gunWith(id, optic) {
	const g = GUNS[id], own = Ar.own(id); if (!g.rail) return g;
	const o = Ar.takes(id).includes(optic) ? optic : own, C = g.with || (g.with = {}); if (C[o]) return C[o];
	const m = mesh(); for (const k of ['p', 'n', 'c']) m[k] = g.bare[k].slice(); const R0 = g.rail;
	/* (0.32.0) a sight on a mount of its own: a bridge over the moving cover, its legs on the fixed shroud */
	if (R0.mount && o != 'iron') { const M = R0.mount, dk = worn(GUNDARK); for (const sg of [-1, 1]) box(m, [sg < 0 ? -M.x - 0.005 : M.x, M.y0, R0.z + 0.01], [sg < 0 ? -M.x : M.x + 0.005, R0.y, R0.z + 0.11], dk); box(m, [-M.x - 0.005, R0.y - 0.005, R0.z + 0.01], [M.x + 0.005, R0.y, R0.z + 0.11], dk) }
	const sy = SIGHTS[o](m, R0, worn(GUNDARK)); return (C[o] = {mesh: m, sy, optic: o});
}
/* (GUNS's own mesh and sy: the weapon as it is issued) */
for (const id of Object.keys(GUNS)) { const g = GUNS[id]; if (!g.rail) continue; g.bare = g.mesh; const w = gunWith(id, null); g.mesh = w.mesh; g.sy = w.sy }
const carbine = () => GUNS.carbine.mesh, pistol = () => GUNS.pistol.mesh;
/* a rocket in flight, its motor lit; a puff of smoke or steam */
function rocket() { const m = mesh(); tube(m, 0, 0, 0.045, 0.045, -0.28, 0.16, 8, worn([0.28, 0.29, 0.27])); tube(m, 0, 0, 0.045, 0.006, 0.16, 0.3, 8, lit([0.7, 0.28, 0.18], 0.1)); for (let i = 0; i < 4; i++) { const a = i * 1.5708; box(m, [Math.cos(a) * 0.07 - 0.02, Math.sin(a) * 0.07 - 0.02, -0.28], [Math.cos(a) * 0.07 + 0.02, Math.sin(a) * 0.07 + 0.02, -0.18], worn(GUNDARK)) } tube(m, 0, 0, 0.035, 0.02, -0.34, -0.28, 8, lit([1, 0.75, 0.35], 1)); return m }
/* (0.32.0) the Retro Carbine's spent case, brass */
function rcase() { const m = mesh(); tube(m, 0, 0, 0.0045, 0.0045, -0.011, 0.011, 7, () => [0.72, 0.55, 0.24, 0]); tube(m, 0, 0, 0.0047, 0.0047, -0.012, -0.0095, 7, () => [0.6, 0.45, 0.2, 0]); return m }
function puff(c) { const m = mesh(); lump(m, [0, 0, 0], [1, 1, 1], 1, 5, () => [c[0], c[1], c[2], 0.45], 0.12); return m }
/* (0.29.0) a launched grenade: a short round with a blunt lit nose and a band */
function lgrenade() { const m = mesh(); tube(m, 0, 0, 0.02, 0.02, -0.035, 0.02, 8, worn([0.24, 0.27, 0.19])); tube(m, 0, 0, 0.02, 0.008, 0.02, 0.04, 8, worn(GUNDARK)); tube(m, 0, 0, 0.0205, 0.0205, -0.012, -0.004, 8, lit([1, 0.62, 0.22], 0.6)); return m }
function grenade() { const m = mesh(); lump(m, [0, 0, 0], [0.05, 0.06, 0.05], 1, 9, () => [0.2, 0.22, 0.18, 0], 0.05); box(m, [-0.012, 0.05, -0.012], [0.012, 0.075, 0.012], () => [1, 0.5, 0.2, 1]); return m }
/* ---------- the field ---------- */
const SNOW = [0.74, 0.77, 0.8], ROCK = [0.33, 0.32, 0.31], ICE = [0.55, 0.68, 0.76], GRAVEL = [0.36, 0.35, 0.33];
/* (0.11.1) area [x0, z0, x1, z1]: one square of it (the view draws the ground in squares, each near or far, fine or coarse,
   and none that is off the screen), with a skirt hanging under its edges so a fine square beside a coarse one shows no gap */
function ground(k, area) {   /* k: the cells' size; the ground in 10 m tiles, as one mesh */
	const m = mesh(), S = k || 2.5, L = 160, B = area || [-L, -L, L, L], col = (x, z, y, n) => { const slope = 1 - n[1], nz = N(x * 0.08, 0, z * 0.08, 7), nz2 = N(x * 0.6, 0, z * 0.6, 8);
		let c = mixc(SNOW, GRAVEL, Math.min(1, Math.max(0, slope * 5 + (nz - 0.55) * 1.6))); c = c.map(v => v * (0.9 + 0.14 * nz2));
		if (Fd.tint) return (c => [c[0], c[1], c[2], 0])(Fd.tint(x, z, c));   /* (0.16.0: a road field's own: its road) */
		const d = Math.hypot(x, z); if (d < Fd.RING + 0.3 && d > Fd.RING - 0.3) c = mixc(c, [0.9, 0.6, 0.25], 0.6);   /* the ring's mark */
		if (d < 22) c = mixc(c, [0.3, 0.29, 0.28], Math.max(0, 0.5 - d / 44));   /* churned by the fighting */
		return [c[0], c[1], c[2], 0] };
	const nrm = (x, z) => { const e = 0.5, hx = Fd.height(x + e, z) - Fd.height(x - e, z), hz = Fd.height(x, z + e) - Fd.height(x, z - e), n = [-hx, 2 * e, -hz], l = Math.hypot(...n); return n.map(v => v / l) };
	for (let x = B[0]; x < B[2] - 1e-6; x += S) for (let z = B[1]; z < B[3] - 1e-6; z += S) { const q = [[x, z], [x + S, z], [x + S, z + S], [x, z + S]].map(([a, b]) => [a, Fd.height(a, b), b]), ns = q.map(p => nrm(p[0], p[2]));
		const cs = q.map((p, i) => col(p[0], p[2], p[1], ns[i]));
		m.tri(q[0], q[2], q[1], [cs[0], cs[2], cs[1]], ns[0], ns[2], ns[1]).tri(q[0], q[3], q[2], [cs[0], cs[3], cs[2]], ns[0], ns[3], ns[2]) }
	if (area) { const skirt = (a, b) => { const pa = [a[0], Fd.height(a[0], a[1]), a[1]], pb = [b[0], Fd.height(b[0], b[1]), b[1]], na = nrm(pa[0], pa[2]), nb = nrm(pb[0], pb[2]), ca = col(pa[0], pa[2], pa[1], na), cb = col(pb[0], pb[2], pb[1], nb), da = [pa[0], pa[1] - 1.5, pa[2]], db = [pb[0], pb[1] - 1.5, pb[2]];
			m.tri(pa, pb, db, [ca, cb, cb], na, nb, nb).tri(pa, db, da, [ca, cb, ca], na, nb, na) };
		for (let x = B[0]; x < B[2] - 1e-6; x += S) { skirt([x, B[1]], [x + S, B[1]]); skirt([x, B[3]], [x + S, B[3]]) }
		for (let z = B[1]; z < B[3] - 1e-6; z += S) { skirt([B[0], z], [B[0], z + S]); skirt([B[2], z], [B[2], z + S]) } }
	return m }
/* (0.11.1) area [x0, z0, x1, z1]: only the rocks and ice standing in it, and no works (the view's squares); sub: how finely a
   rock is made (2 as before; 1 a quarter of the points, 0 a sixteenth) */
function obstacles(area, sub) {   /* rocks and ice; walls and bunkers; the plinth (relays apart: they glow in a side's colour) */
	const rocks = mesh(), works = mesh(), fine = sub == null ? 2 : sub;
	Fd.OBST.forEach((o, i) => { const g = Fd.height(o.x, o.z);
		if (area && !((o.kind == 'rock' || o.kind == 'ice') && o.x >= area[0] && o.x < area[2] && o.z >= area[1] && o.z < area[3])) return;
		if (o.kind == 'rock' || o.kind == 'ice') { const base = o.kind == 'ice' ? ICE : ROCK;
			lump(rocks, [o.x, g + o.h * 0.42, o.z], [o.r, o.h * 0.65, o.r * 0.9], fine, 100 + i, (p, n) => { const nz = N(p[0] * 0.7, p[1] * 0.7, p[2] * 0.7, i); let c = base.map(v => v * (0.8 + 0.35 * nz)); if (n[1] > 0.55) c = mixc(c, SNOW, Math.min(1, (n[1] - 0.55) * 3)); return [c[0], c[1], c[2], 0] }, 0.3) }
		else if (o.kind == 'wall' || o.kind == 'bunker') { const c = Math.cos(o.ry), s = Math.sin(o.ry), m2 = mesh(), conc = (p, n) => { const nz = N(p[0] * 2, p[1] * 2, p[2] * 2, i + 50); let k = [0.43, 0.43, 0.41].map(v => v * (0.82 + 0.3 * nz)); if (p[1] < 0.35) k = mixc(k, DIRT, 0.5); if (n[1] > 0.6 && Fd.SNOWY !== false) k = mixc(k, SNOW, 0.7); return [k[0], k[1], k[2], 0] };
			box(m2, [-o.hw, -0.6, -o.hd], [o.hw, o.h, o.hd], conc);
			if (o.kind == 'bunker') { box(m2, [-o.hw - 0.2, o.h, -o.hd - 0.2], [o.hw + 0.2, o.h + 0.25, o.hd + 0.2], conc) }
			for (let k = 0; k < m2.p.length; k += 3) { const x = m2.p[k], y = m2.p[k + 1], z = m2.p[k + 2]; works.p.push(o.x + x * c - z * s, g + y, o.z + x * s + z * c); const nx = m2.n[k], ny = m2.n[k + 1], nz = m2.n[k + 2]; works.n.push(nx * c - nz * s, ny, nx * s + nz * c) }   /* (0.17.0: turned as the fields' inBox turns it, so what's drawn is what blocks) */
			works.c.push(...m2.c) }
		else if (CITY[o.kind]) { const m2 = mesh(); CITY[o.kind](m2, o, i); const c = Math.cos(o.ry), s = Math.sin(o.ry);
			for (let k = 0; k < m2.p.length; k += 3) { const x = m2.p[k], y = m2.p[k + 1], z = m2.p[k + 2]; works.p.push(o.x + x * c - z * s, g + y, o.z + x * s + z * c); const nx = m2.n[k], ny = m2.n[k + 1], nz = m2.n[k + 2]; works.n.push(nx * c - nz * s, ny, nx * s + nz * c) }
			works.c.push(...m2.c) }
		else if (o.kind == 'plinth') { const st = (p, n) => { const nz = N(p[0], p[1] * 3, p[2], 61); const k = [0.36, 0.37, 0.38].map(v => v * (0.85 + 0.25 * nz)); return [k[0], k[1], k[2], 0] };
			cyl(works, 0, 0, o.r + 0.5, o.r, g - 1, g + o.h, 10, st); cyl(works, 0, 0, o.r * 0.55, o.r * 0.45, g + o.h, g + o.h + 0.5, 10, st) } });
	return {rocks, works} }
/* (0.17.0) a city's things (fp-road.js Harbourgate), each in its own frame (x across the street, z along it, y up from the
   ground); a building's face to the street is at x = -side * hw, its windows in rows there and along its ends, a few lit */
const FACADE = {tower: [[0.56, 0.53, 0.48], [0.47, 0.5, 0.53], [0.61, 0.56, 0.47], [0.41, 0.43, 0.45], [0.52, 0.47, 0.43]], old: [[0.66, 0.55, 0.38], [0.6, 0.42, 0.33], [0.7, 0.64, 0.52], [0.55, 0.5, 0.42]], warehouse: [[0.42, 0.45, 0.47], [0.36, 0.4, 0.44], [0.5, 0.46, 0.4]]};
const PAINT = [[0.62, 0.16, 0.12], [0.16, 0.3, 0.52], [0.2, 0.42, 0.3], [0.72, 0.55, 0.16], [0.5, 0.5, 0.48], [0.18, 0.18, 0.2], [0.72, 0.72, 0.7]];
const pick = (a, h) => a[Math.floor(h * a.length) % a.length];
/* a flat pane on a face: at x (normal nx) from (y0, z0) to (y1, z1), or (axis 'z') at z (normal nz) from (y0, x0) to (y1, x1) */
function pane(m, axis, at, nn, y0, y1, a0, a1, col) { const n = axis == 'x' ? [nn, 0, 0] : [0, 0, nn], P = (y, a) => axis == 'x' ? [at, y, a] : [a, y, at], C = [col, col, col];
	if ((axis == 'x') == (nn > 0)) m.tri(P(y0, a0), P(y1, a0), P(y1, a1), C, n, n, n).tri(P(y0, a0), P(y1, a1), P(y0, a1), C, n, n, n); else m.tri(P(y0, a1), P(y1, a1), P(y1, a0), C, n, n, n).tri(P(y0, a1), P(y1, a0), P(y0, a0), C, n, n, n) }
const CITY = {
	building(m, o, i) { const base = pick(FACADE[o.look], o.hue), hw = o.hw, hd = o.hd, h = o.h, f = -o.side * hw, out = -o.side, wh = o.look == 'warehouse';
		const wall = (p, n) => { const nz = N(p[0] * 0.3, p[1] * 0.5, p[2] * 0.3, i + 7); let k = base.map(v => v * (0.86 + 0.2 * nz)); if (p[1] < 0.7) k = k.map(v => v * 0.7); return [k[0], k[1], k[2], 0] };
		box(m, [-hw, -0.8, -hd], [hw, h, hd], wall); box(m, [-hw - 0.25, h, -hd - 0.25], [hw + 0.25, h + 0.45, hd + 0.25], (p, n) => (k => [k[0], k[1], k[2], 0])(base.map(v => v * 0.75)));
		const glass = [0.13, 0.15, 0.18, 0], lit = [0.95, 0.78, 0.48, 1], r = Fd.rng(9000 + i);
		if (wh) { pane(m, 'x', f + out * 0.04, out, 0, 5.2, -3, 3, [0.2, 0.21, 0.22, 0]); for (let z = -hd + 3; z < hd - 2; z += 4.5) if (Math.abs(z) > 4.2) pane(m, 'x', f + out * 0.04, out, h - 2.2, h - 1.2, z - 1.2, z + 1.2, r() < 0.15 ? lit : glass); return }
		const dz = o.look == 'old' ? 3 : 2.6, dy = o.look == 'old' ? 3.4 : 3.2, ww = o.look == 'old' ? 0.6 : 0.75;
		for (let y = 3.6; y < h - 1.3; y += dy) { for (let z = -hd + dz * 0.75; z < hd - dz * 0.5; z += dz) pane(m, 'x', f + out * 0.04, out, y, y + 1.6, z - ww, z + ww, r() < 0.12 ? lit : glass);
			for (const e of [-1, 1]) for (let x = -hw + 2; x < hw - 1.5; x += dz) pane(m, 'z', e * (hd + 0.04), e, y, y + 1.6, x - ww, x + ww, r() < 0.08 ? lit : glass) }
		/* at the street, a shop's window and its awning, or a door */
		for (let z = -hd + 3; z < hd - 2.5; z += 7) { pane(m, 'x', f + out * 0.04, out, 0.5, 2.6, z - 2, z + 2, r() < 0.3 ? [0.9, 0.82, 0.62, 1] : glass);
			if (r() < 0.6) { const aw = pick(PAINT, r()); box(m, [Math.min(f, f + out * 1.4), 2.8, z - 2.2], [Math.max(f, f + out * 1.4), 2.95, z + 2.2], () => [aw[0], aw[1], aw[2], 0]) } } },
	planter(m, o, i) { const st = () => [0.5, 0.49, 0.46, 0]; box(m, [-o.hw, -0.4, -o.hd], [o.hw, o.h, o.hd], st);
		lump(m, [0, o.h + 0.5, 0], [o.hw * 0.9, 0.6, o.hd * 0.9], 1, 300 + i, (p, n) => { const nz = N(p[0] * 2, p[1] * 2, p[2] * 2, i); return [0.2 + 0.1 * nz, 0.32 + 0.12 * nz, 0.16, 0] }, 0.35) },
	car(m, o, i) { const c = pick(PAINT, o.hue), dull = c.map(v => v * 0.6 + 0.08), body = (p, n) => { const nz = N(p[0] * 3, p[1] * 3, p[2] * 3, i); return [dull[0] * (0.85 + 0.3 * nz), dull[1] * (0.85 + 0.3 * nz), dull[2] * (0.85 + 0.3 * nz), 0] };
		box(m, [-o.hw, 0.3, -o.hd], [o.hw, 0.85, o.hd], body); box(m, [-o.hw * 0.85, 0.85, -o.hd * 0.45], [o.hw * 0.85, 1.4, o.hd * 0.4], (p, n) => n[1] > 0.5 ? body(p, n) : [0.12, 0.13, 0.15, 0]);
		for (const x of [-o.hw + 0.05, o.hw - 0.25]) for (const z of [-o.hd * 0.65, o.hd * 0.65]) box(m, [x, 0, z - 0.32], [x + 0.2, 0.62, z + 0.32], () => [0.08, 0.08, 0.08, 0]) },
	kiosk(m, o, i) { const c = pick(PAINT, o.hue); box(m, [-o.hw, -0.3, -o.hd], [o.hw, o.h - 0.3, o.hd], (p, n) => p[1] > 1.1 && p[1] < 2 && Math.abs(n[1]) < 0.5 ? [0.15, 0.16, 0.18, 0] : [0.55, 0.54, 0.5, 0]);
		box(m, [-o.hw - 0.3, o.h - 0.3, -o.hd - 0.3], [o.hw + 0.3, o.h, o.hd + 0.3], () => [c[0], c[1], c[2], 0]) },
	container(m, o, i) { const stack = o.h > 3 ? 2 : 1; for (let k = 0; k < stack; k++) { const c = pick(PAINT, (o.hue + k * 0.37) % 1), y0 = k * 2.6;
		box(m, [-o.hw, y0 + (k ? 0 : -0.2), -o.hd], [o.hw, y0 + 2.58, o.hd], (p, n) => { const rib = Math.abs(n[1]) < 0.5 ? 0.88 + 0.12 * Math.sign(Math.sin((n[0] ? p[2] : p[0]) * 9)) : 1; const nz = N(p[0] * 2, p[1] * 2, p[2] * 2, i + k); return [c[0] * rib * (0.85 + 0.25 * nz), c[1] * rib * (0.85 + 0.25 * nz), c[2] * rib * (0.85 + 0.25 * nz), 0] }) } },
	/* (0.20.0) a raided port's stockpile: crates on a pallet, banded */
	crate(m, o, i) { box(m, [-o.hw - 0.1, -0.3, -o.hd - 0.1], [o.hw + 0.1, 0.15, o.hd + 0.1], () => [0.42, 0.33, 0.2, 0]);
		for (const [x0, z0, h] of [[-1, -1, 1.1], [0.05, -1, 0.75], [-1, 0.05, 0.8], [0.05, 0.05, 1.05]]) box(m, [x0 * o.hw, 0.15, z0 * o.hd], [(x0 + 0.95) * o.hw, 0.15 + h - 0.15, (z0 + 0.95) * o.hd], (p, n) => { const band = Math.abs(n[1]) < 0.5 && Math.abs(((p[1] * 4) % 1) - 0.5) < 0.08; return band ? [0.2, 0.2, 0.22, 0] : [0.55, 0.46, 0.3, 0] }) },
	crane(m, o, i) { const y = [0.86, 0.6, 0.14], col = (p, n) => { const nz = N(p[0], p[1], p[2], 77); return [y[0] * (0.85 + 0.2 * nz), y[1] * (0.85 + 0.2 * nz), y[2], 0] }, h = o.h;
		for (const lx of [-5, 5]) for (const lz of [-4, 4]) box(m, [lx - 0.45, -0.3, lz - 0.45], [lx + 0.45, h, lz + 0.45], col);
		for (const lz of [-4, 4]) box(m, [-5.4, h - 1.6, lz - 0.5], [5.4, h, lz + 0.5], col); for (const lx of [-5, 5]) box(m, [lx - 0.4, h - 1.2, -4], [lx + 0.4, h - 0.4, 4], col);
		box(m, [-18, h, -1.1], [18, h + 1.2, 1.1], col); box(m, [-3, h + 1.2, -1.6], [-0.4, h + 3.4, 1.6], (p, n) => n[1] < 0.5 && Math.abs(n[0]) > 0.5 && p[1] > h + 2.2 ? [0.15, 0.17, 0.2, 0] : col(p, n));
		box(m, [-0.6, h - 9, -0.08], [0.6, h, 0.08], () => [0.2, 0.2, 0.2, 0]); box(m, [6, h + 1.2, -0.3], [6.6, h + 1.5, 0.3], () => [1, 0.3, 0.2, 1]) }};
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
   scales it. Built again every few seconds as the sun moves and the cloud drifts.
   (Stage D, Part D10) At night, the galaxy's glow over it: st.glow {at (fp-sky.js glow), rot (the night sky's turn), k (how much shows)},
   behind the cloud, and fading into the air low down. The dome is finer then, each of its points worked out once for the six
   corners that meet there. */
const SUN = [-0.55, 0.18, -0.81];
function sky(st, drift, low) {
	const m = mesh(), night = !!(st && st.glow && st.glow.k > 0.02), c = st || {zen: [0.05, 0.08, 0.16], hor: [0.2, 0.25, 0.36], sunHor: [0.78, 0.5, 0.32], cloud: 0, cloudCol: [0.5, 0.5, 0.5], air: 1, sun: SUN, sunCol: [1, 0.8, 0.55], day: 0.5};
	const sun = c.sun || SUN, sh = Math.hypot(sun[0], sun[2]) || 1, dx = drift || 0;
	const col = p => { const l = Math.hypot(...p), d = p.map(v => v / l), e = d[1], ch = Math.hypot(d[0], d[2]) || 1, toward = Math.max(0, (d[0] * sun[0] + d[2] * sun[2]) / (ch * sh));
		let k = e > 0 ? mixc(c.hor, c.zen, Math.pow(Math.min(1, e / 0.75), 0.6)) : mixc(c.hor.map(v => v * 0.55), c.hor.map(v => v * 0.25), Math.min(1, -e * 5));
		if (c.air > 0) { k = mixc(k, c.sunHor, Math.pow(toward, 3) * Math.max(0, 1 - Math.abs(e) * 3.2));
			const halo = Math.max(0, d[0] * sun[0] + d[1] * sun[1] + d[2] * sun[2]); k = mixc(k, (c.sunCol || [1, 0.9, 0.7]).map(v => Math.min(1, v)), Math.pow(halo, 40) * 0.7 * (c.day || 0) * (1 - c.cloud * 0.6)) }
		if (night && e > 0) { const R = c.glow.rot, g = c.glow.at([0, 1, 2].map(i => R[i * 3] * d[0] + R[i * 3 + 1] * d[1] + R[i * 3 + 2] * d[2])), a = c.glow.k * (c.air > 0 ? Math.min(1, e * 3.5) : Math.min(1, e * 30)); k = [k[0] + g[0] * a, k[1] + g[1] * a, k[2] + g[2] * a] }
		if (c.cloud > 0 && e > -0.05) { const q = [d[0] / (e + 0.25) * 2 + dx, d[2] / (e + 0.25) * 2], nz = low ? 0.55 : Me.noise([q[0], q[1], 0.5], 2, 11) * 0.6 + Me.noise([q[0] * 3.1, q[1] * 3.1, 2.5], 2, 12) * 0.4;
			const cover = Math.min(1, Math.max(0, (nz - (1 - c.cloud) * 0.85) * 3.2)) * Math.min(1, (e + 0.05) * 6); k = mixc(k, c.cloudCol, cover * 0.95) }
		return [k[0], k[1], k[2], 1] };
	const ST = low ? (night ? 40 : 20) : night ? 72 : 36, SL = low ? (night ? 14 : 9) : night ? 26 : 16, n = [0, 1, 0], pts = [];
	for (let j = 0; j <= SL; j++) for (let i = 0; i <= ST; i++) { const a = i / ST * 6.2832, e = -0.4 + Math.pow(j / SL, 1.4) * 1.98, p = [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)]; pts.push([p, col(p)]) }
	for (let i = 0; i < ST; i++) for (let j = 0; j < SL; j++) { const o = j * (ST + 1) + i, q = [pts[o], pts[o + 1], pts[o + ST + 2], pts[o + ST + 1]];
		m.tri(q[0][0], q[1][0], q[2][0], [q[0][1], q[1][1], q[2][1]], n, n, n).tri(q[0][0], q[2][0], q[3][0], [q[0][1], q[2][1], q[3][1]], n, n, n) }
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
/* (0.24.0) an assault's escort: a frigate of the capital ship's side, a fifth of its length (its nose +z) */
function escort(sideCol) { const m = mesh(), f = mixc(hex(sideCol.field), [0.4, 0.42, 0.45], 0.45).map(v => v * 0.62), c = (p) => { const k = 0.8 + 0.4 * N(p[0] * 0.08, p[1] * 0.08, p[2] * 0.08, 37); return [f[0] * k, f[1] * k, f[2] * k, 0] };
	box(m, [-13, -7, -70], [13, 7, 52], c); box(m, [-7, -4, 52], [7, 4, 74], c); box(m, [-8, 7, -50], [8, 15, -10], c); box(m, [-34, -3, -62], [-13, 3, -30], c); box(m, [13, -3, -62], [34, 3, -30], c);
	for (const x of [-24, 0, 24]) box(m, [x - 5, -3, -76], [x + 5, 3, -70], () => [0.5, 0.8, 1, 1]);
	return m }
/* (0.26.0) a strafing run's fighter: a short delta of the side's colours, 15 m from nose (+z) to tail, its engines lit */
function fighter(sideCol) { const m = mesh(), f = mixc(hex(sideCol.field), [0.42, 0.44, 0.46], 0.45).map(v => v * 0.6), trim = [...hex(sideCol.second || sideCol.field).map(v => v * 0.8), 0], c = (p) => { const k = 0.85 + 0.3 * N(p[0] * 0.3, p[1] * 0.3, p[2] * 0.3, 41); return [f[0] * k, f[1] * k, f[2] * k, 0] };
	box(m, [-1, -0.8, -7], [1, 0.8, 5.5], c); box(m, [-0.6, -0.5, 5.5], [0.6, 0.4, 8], c); box(m, [-0.55, 0.8, 1.5], [0.55, 1.3, 4.5], () => [0.12, 0.16, 0.2, 0]);
	box(m, [-6.5, -0.15, -5], [-1, 0.15, -1], c); box(m, [1, -0.15, -5], [6.5, 0.15, -1], c); box(m, [-4, -0.12, -1], [-1, 0.12, 1.5], c); box(m, [1, -0.12, -1], [4, 0.12, 1.5], c);
	box(m, [-7, -0.2, -5], [-6.5, 0.2, -2.5], () => trim); box(m, [6.5, -0.2, -5], [7, 0.2, -2.5], () => trim); box(m, [-0.15, 0.8, -7], [0.15, 3.2, -4.2], () => trim);
	for (const x of [-0.5, 0.5]) box(m, [x - 0.35, -0.45, -7.25], [x + 0.35, 0.25, -7], () => [1, 0.7, 0.35, 1]);
	return m }
/* a bolt's streak: unit length along +z, its width 1 (the view scales it); a flash's ball */
function bolt(col) { const m = mesh(), c = [...(Array.isArray(col) ? col : hex(col)), 1]; box(m, [-0.5, -0.5, 0], [0.5, 0.5, 1], () => c); return m }
function flash(col) { const m = mesh(); lump(m, [0, 0, 0], [1, 1, 1], 1, 2, () => [...hex(col), 1], 0.25); return m }
const RiftFpModels = {rcase, use, gunWith, GUNS, lgrenade, rocket, puff, tube, soldier, carbine, pistol, grenade, ground, obstacles, cannon, beacon, relay, relayCore, pod, sky, stars, sunDisc, disc, precip, carrier, escort, fighter, bolt, flash, hex, SUN, box, cyl, lump};
if (isNode) module.exports = RiftFpModels; else root.RiftFpModels = RiftFpModels;
})(typeof window != 'undefined' ? window : globalThis);
