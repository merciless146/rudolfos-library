/* ===== Rifthelm: Flashpoint: the mercenaries' bodies (docs/plan-flashpoint.md Part 2b, items 1 to 4 and 8; 0.6.0) =====
   Every soldier on the field, the bots too, in the body of their people and the frame they wear:
   - The three peoples, as the great powers' species are made (factions.js: a heavy home world breeds sturdy,
     armoured builders; a light one, agile flyers): the light-built (taller, slender, long-armed, wings folded down the
     back), the balanced, and the heavy-built (shorter, broad, thick-limbed, great shoulders).
   - The three frames (fp-gear.js): light (the undersuit showing, small plates, a slim pack), medium (a shaped chest
     plate, segmented bands at the waist, thigh, knee and shin plates), heavy (a battlesuit: a boxed helmet, braces down
     the legs, great pauldrons, a bulky pack).
   - The look (item 4): a dark undersuit under the plates; the flag's stripe and the emblem stencilled on the chest;
     the power cell glowing in the sun's colour; a jump-jet pack with its nozzles sooted; gauntlets with a lit wrist
     screen; boots with soles; visors lit. Worn as item 7 has it (fp-models.js's finish).
   - Dirt (item 8): one level and one kind per soldier (mud, snow, dust or ash), kept by the battle (fp-battle.js) so
     everyone sees the same; drawn from the ground up in four steps, a coat by the last; a new clone comes in clean.
   - The pose (items 1 to 3): a split body: the legs run, strafe and backpedal towards where the soldier is going and
     turn under a standing one when the aim gets too far ahead; the upper body turns to the aim; the head follows the
     look. Both arms reach the weapon's grips (two bones, an elbow out and down), so one weapon model serves every
     pose. Idle breathing, walking and running, crouching and crouch-walking, a jump's tuck and a landing's dip,
     flinching from hits, reloads (the off hand to the magazine) and swaps (the weapon lowered), and three deaths.
   - (0.8.0) First-person arms (item 2): the same people's and frame's sleeves and gauntlets, with gloved hands that close
     round the grips (arms, viewArms), and their dirt from the fingers up, the weapon's with it (soil: item 8). The bash
     (item 3): the weapon's butt swung across and forward, the shoulder behind it (swing).
   Pure: node builds the bodies and poses them (tests/flashpoint_body_t.js).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Me = isNode ? require('../meshes.js') : root.RiftMeshes;
/* ---------- small maths: 3×3 column-major (render.js's rot) ---------- */
const mul = (a, b) => { const o = new Array(9); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]; return o };
const app = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c] };
const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c] };
const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1] };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], scl = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => scl(a, 1 / (len(a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hex = h => { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255] };
const N = (x, y, z, s) => Me.noise([x, y, z], 1, s || 0);
/* ---------- the skeleton: by people and frame ---------- */
const BUILDS = {balanced: {h: 1, w: 1, l: 1}, light: {h: 1.07, w: 0.86, l: 0.8}, heavy: {h: 0.93, w: 1.24, l: 1.25}};
const SIZES = {light: {h: 1, w: 0.94, l: 0.9}, medium: {h: 1, w: 1, l: 1}, heavy: {h: 1.06, w: 1.16, l: 1.22}};
function skel(build, size) {
	const B = BUILDS[build] || BUILDS.balanced, Z = SIZES[size] || SIZES.medium, h = B.h * Z.h, w = B.w * Z.w, l = B.l * Z.l;
	const thigh = 0.45 * h, shin = 0.45 * h, sole = 0.05 * h, hipY = thigh + shin + sole;
	return {build: SIZES[size] ? (BUILDS[build] ? build : 'balanced') : 'balanced', size: SIZES[size] ? size : 'medium', h, w, l, thigh, shin, sole, hipY, hipX: 0.1 * w, waist: 0.05 * h, chest: 0.5 * h, shoulderY: 0.42 * h, shoulderX: 0.22 * w,
		ua: 0.29 * h * (build == 'light' ? 1.06 : 1), la: 0.3 * h * (build == 'light' ? 1.06 : 1), height: hipY + 0.05 * h + 0.5 * h + 0.3 * h}
}
/* ---------- the finish: worn paint, and dirt by kind and step ---------- */
const DIRT = {mud: [0.21, 0.165, 0.115], snow: [0.86, 0.88, 0.91], dust: [0.6, 0.5, 0.36], ash: [0.15, 0.145, 0.14]};
const METAL = [0.5, 0.51, 0.52], UNDER = [0.15, 0.16, 0.17], SOLE = [0.08, 0.08, 0.085], SOOT = [0.06, 0.06, 0.06];
/* sideCol: {field, second, visor}; seed: the soldier's own wear; dirt: {kind, step 0..3, thin}; H: the body's height
   (dirt climbs to a share of it); thin: mud rinsed by rain above the knees (fp-soil.js); look (0.33.0, fp-look.js forBody): {plate, pack}, the makers' looks: Contraband plates
   scuffed, and the kinds 'trim' (bright metal), 'scuff' (the pack's metal, scuffed) and 'm:pb', 'm:pm', 'm:kb', 'm:km' (the
   plates' and the pack's maker's band and mark, painted and worn as the plates are) */
const TRIM = [0.6, 0.61, 0.6];
function finish(sideCol, seed, dirt, H, look) {
	const sat = c => { const m = (c[0] + c[1] + c[2]) / 3; return c.map(x => m + (x - m) * 0.75) };   /* (a quarter less saturated: item 7) */
	const field = sat(mixc(hex(sideCol.field), [0.45, 0.45, 0.43], 0.22)).map(x => x * 0.86), second = sat(mixc(hex(sideCol.second), [0.35, 0.35, 0.33], 0.2)).map(x => x * 0.85);
	const L = look || {}, cbPlate = !!(L.plate && L.plate.tier == 'cb'), paint = c => c ? sat(c).map(x => x * 0.86) : METAL;
	const MK = {pb: paint(L.plate && L.plate.band), pm: paint(L.plate && L.plate.mark), kb: paint(L.pack && L.pack.band), km: paint(L.pack && L.pack.mark)};
	const dk = dirt && DIRT[dirt.kind] ? DIRT[dirt.kind] : DIRT.mud, step = dirt ? clamp(dirt.step | 0, 0, 3) : 0, reach = [0.08, 0.55, 1.05, 1.62][step] * (H || 1.8) / 1.8, knee = 0.55 * (H || 1.8) / 1.8, thin = !!(dirt && dirt.thin);
	return (kind, hAt) => (p, n) => {
		const h = hAt(p), nz = N(p[0] * 9 + seed, p[1] * 9, p[2] * 9, seed), nz2 = N(p[0] * 31, p[1] * 31 + seed, p[2] * 31, seed + 5), nz3 = N(p[0] * 14 + 3, p[1] * 14, p[2] * 14 + seed, seed + 9);
		const mk = kind[1] == ':' ? MK[kind.slice(2)] : null;
		let c = mk ? mk : kind == 'plate' ? field : kind == 'band' ? second : kind == 'under' ? UNDER : kind == 'metal' ? METAL : kind == 'scuff' ? METAL.map(x => x * 0.8) : kind == 'trim' ? TRIM : kind == 'sole' ? SOLE : kind == 'soot' ? SOOT : field;
		c = c.map(x => x * (0.82 + 0.3 * nz));
		if (kind == 'plate' || kind == 'band' || mk) { if (nz2 > 0.78) c = mixc(c, METAL, 0.65) }   /* (chipped to the metal) */
		/* (0.33.0) Contraband: scuffed to the metal and darkened, scratched across */
		if ((cbPlate && kind == 'plate') || kind == 'scuff') { const sc = N(p[0] * 11 + seed, p[1] * 120, p[2] * 11, seed + 17); c = c.map(x => x * 0.82); if (nz2 > 0.6) c = mixc(c, METAL, 0.7); if (sc > 0.8) c = mixc(c, [0.62, 0.62, 0.6], 0.55) }
		if (kind == 'soot') c = mixc(c, METAL, 0.15 * nz2);
		/* dirt from the ground up: to its reach a coat (patchy at its edge), spatters a little above */
		let k = clamp((reach - h) / 0.35, 0, 1) * (0.72 + 0.28 * nz3) + (step && nz2 > 0.86 && h < reach + 0.4 ? 0.35 : 0);
		if (thin) k *= 1 - 0.7 * clamp((h - knee) / 0.15, 0, 1);   /* (streaks of it left above the knees) */
		if (k > 0) c = mixc(c, dk, clamp(k, 0, 0.85) * (h > 1.3 ? 0.7 + 0.3 * nz2 : 1));
		if (n && n[1] > 0.6 && step) c = mixc(c, dk, 0.12 * step * nz * (thin ? 0.3 : 1));   /* (settled on what faces up) */
		return [c[0], c[1], c[2], 0] } }
/* ---------- the meshes ---------- */
const mesh = () => new Me.Mesh();
function box(m, lo, hi, col) {
	const [x0, y0, z0] = lo, [x1, y1, z1] = hi, F = [
		[[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]], [[x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [-1, 0, 0]],
		[[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0]], [[x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [0, -1, 0]],
		[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]]];
	for (const [a, b, c, d, n] of F) { const cf = p => col(p, n); m.tri(a, b, c, [cf(a), cf(b), cf(c)], n, n, n).tri(a, c, d, [cf(a), cf(c), cf(d)], n, n, n) }
	return m }
/* a tapered slab between two points, its section w × d (for wings, plates set at an angle) */
function slab(m, a, b, w0, w1, d, col, tilt) {
	const ax = norm(sub(b, a)), side = norm(Math.abs(ax[1]) < 0.9 ? cross(ax, [0, 1, 0]) : cross(ax, [1, 0, 0])), up = cross(side, ax), s2 = norm(add(scl(side, Math.cos(tilt || 0)), scl(up, Math.sin(tilt || 0)))), u2 = cross(s2, ax);
	const P = (p, w, sx, sy) => add(add(p, scl(s2, w * sx)), scl(u2, d * sy)), q = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
	const A = q.map(([x, y]) => P(a, w0, x, y)), Bq = q.map(([x, y]) => P(b, w1, x, y));
	for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, n = norm(cross(sub(A[j], A[i]), sub(Bq[i], A[i]))); const c = col(A[i], n); m.quad(A[i], A[j], Bq[j], Bq[i], c, n) }
	const c0 = col(a, scl(ax, -1)), c1 = col(b, ax); m.quad(A[3], A[2], A[1], A[0], c0, scl(ax, -1)); m.quad(Bq[0], Bq[1], Bq[2], Bq[3], c1, ax);
	return m }
function lump(m, c, s, seed, col) {
	const t = (1 + Math.sqrt(5)) / 2; let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => norm(v));
	let T = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
	const mid = {}, mp = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (mid[k] == null) { V.push(norm(add(V[a], V[b]))); mid[k] = V.length - 1 } return mid[k] };
	const T2 = []; for (const [a, b, d] of T) { const ab = mp(a, b), bd = mp(b, d), da = mp(d, a); T2.push([a, ab, da], [b, bd, ab], [d, da, bd], [ab, bd, da]) } T = T2;
	const P = V.map(v => [c[0] + v[0] * s[0], c[1] + v[1] * s[1], c[2] + v[2] * s[2]]);
	for (const [a, b, d] of T) { const n = norm(cross(sub(P[b], P[a]), sub(P[d], P[a]))); m.tri(P[a], P[b], P[d], [col(P[a], n), col(P[b], n), col(P[d], n)], n, n, n) }
	return m }
/* (0.33.0) a maker's tag on a face at depth z, facing +z (dir 1) or -z (dir -1): a square in its colour, its mark on it, read
   the right way round from where it faces; rim: a bright metal edge behind it (above Standard) */
function tagOn(m, cx, cy, z, dir, s, rects, fin, rim) {
	const B = (x0, y0, x1, y1, d0, d1, col) => box(m, [Math.min(x0, x1), Math.min(y0, y1), Math.min(z + dir * d0, z + dir * d1)], [Math.max(x0, x1), Math.max(y0, y1), Math.max(z + dir * d0, z + dir * d1)], col);
	if (rim) B(cx - s * 0.58, cy - s * 0.58, cx + s * 0.58, cy + s * 0.58, 0, 0.003, fin.trim);
	B(cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2, 0, 0.005, fin.band);
	for (const [x0, y0, x1, y1] of rects) B(cx - dir * (x0 - 0.5) * s * 0.8, cy - (y0 - 0.5) * s * 0.8, cx - dir * (x1 - 0.5) * s * 0.8, cy - (y1 - 0.5) * s * 0.8, 0.005, 0.008, fin.mark) }
const PARTS = ['hips', 'torso', 'head', 'uaL', 'laL', 'uaR', 'laR', 'thL', 'shL', 'thR', 'shR'];
/* the body's parts, each about its own joint (limbs hang down -y; the torso rises +y), facing +z, right at +x.
   o: {build, size, side colours (field, second, visor), seed, dirt {kind, step}} */
function body(o) {
	const K = skel(o.build, o.size), LK = o.look || {}, fin = finish(o.cols, o.seed || 1, o.dirt, K.height, LK), visor = hex(o.cols.visor || '#9fe3ff'), cell = hex(o.cols.visor || '#ffcc66');
	const {h, w, l} = K, heavy = K.size == 'heavy', light = K.size == 'light', P = {};
	const at = y0 => p => p[1] + y0, glow = c => () => [...c, 1];
	const yHip = K.hipY, yWaist = yHip + K.waist, yNeck = yWaist + K.chest, yShoulder = yWaist + K.shoulderY;
	/* the pelvis: the undersuit, a belt in the second colour, a plate before it */
	P.hips = box(mesh(), [-0.17 * w, -0.1 * h, -0.11 * w], [0.17 * w, 0.08 * h, 0.11 * w], fin('under', at(yHip)));
	box(P.hips, [-0.18 * w, 0.03 * h, -0.12 * w], [0.18 * w, 0.075 * h, 0.12 * w], fin('band', at(yHip)));
	if (!light) box(P.hips, [-0.13 * w, -0.08 * h, 0.1 * w], [0.13 * w, 0.03 * h, 0.135 * w], fin('plate', at(yHip)));
	/* the torso */
	const T = P.torso = mesh(), cw = 0.21 * w, cd = 0.14 * w * (K.build == 'heavy' ? 1.1 : 1);
	box(T, [-0.16 * w, 0, -0.1 * w], [0.16 * w, 0.3 * h, 0.1 * w], fin('under', at(yWaist)));
	if (!light) for (let i = 0; i < 3; i++) box(T, [-0.155 * w, (0.02 + i * 0.065) * h, 0.08 * w], [0.155 * w, (0.075 + i * 0.065) * h, 0.115 * w], fin('plate', at(yWaist)));   /* (segmented bands) */
	box(T, [-cw * (light ? 0.85 : 1), 0.2 * h, -cd * 0.9], [cw * (light ? 0.85 : 1), 0.48 * h, cd], fin('plate', at(yWaist)));   /* (the chest plate) */
	box(T, [-cw * 0.7, 0.15 * h, cd * 0.4], [cw * 0.7, 0.22 * h, cd * 0.95], fin('plate', at(yWaist)));                         /* (its lower edge, narrower) */
	box(T, [-0.03 * w, 0.22 * h, cd], [0.03 * w, 0.47 * h, cd + 0.006], fin('band', at(yWaist)));                              /* (the flag's stripe) */
	box(T, [0.07 * w, 0.37 * h, cd], [0.13 * w, 0.43 * h, cd + 0.007], fin('band', at(yWaist)));                               /* (the emblem, stencilled) */
	box(T, [-0.045 * w, 0.27 * h, cd + 0.004], [0.045 * w, 0.31 * h, cd + 0.014], glow(cell));                                  /* (the power cell) */
	const pw = (K.build == 'heavy' ? 0.15 : K.build == 'light' ? 0.09 : 0.12) * w * (heavy ? 1.3 : light ? 0.8 : 1);
	for (const x of [-1, 1]) box(T, [x > 0 ? K.shoulderX - pw * 0.6 : -K.shoulderX - pw * 0.4, 0.38 * h, -0.13 * w], [x > 0 ? K.shoulderX + pw * 0.4 : -K.shoulderX + pw * 0.6, 0.53 * h + (heavy ? 0.04 : 0), 0.13 * w], fin('plate', at(yWaist)));   /* (pauldrons) */
	/* the jump-jet pack: its body, two nozzles sooted, the cell's light */
	const pk = heavy ? 1.35 : light ? 0.75 : 1;
	box(T, [-0.15 * w * pk, 0.18 * h, -0.1 * w - 0.15 * pk], [0.15 * w * pk, 0.48 * h, -0.1 * w], fin(LK.pack && LK.pack.tier == 'cb' ? 'scuff' : 'metal', at(yWaist)));
	for (const x of [-0.08, 0.08]) { box(T, [x * w * pk - 0.035, 0.12 * h, -0.1 * w - 0.12 * pk], [x * w * pk + 0.035, 0.2 * h, -0.1 * w - 0.05 * pk], fin('soot', at(yWaist))) }
	box(T, [-0.08 * w, 0.42 * h, -0.1 * w - 0.152 * pk], [0.08 * w, 0.445 * h, -0.1 * w - 0.145 * pk], glow(cell));
	/* (0.33.0) the makers' looks: the frame's maker on the plates (a band round the left pauldron, its tag on the left of the
	   chest), the jump jets' maker on the pack (a band round it, its tag on its back); Advanced trimmed in bright metal,
	   Prototype trimmed with lit seams; Standard plain; Contraband scuffed and unmarked (finish) */
	const Lp = LK.plate, Lk = LK.pack, cwE = cw * (light ? 0.85 : 1), A = at(yWaist);
	if (Lp && Lp.band) { const x0 = -K.shoulderX - pw * 0.4 - 0.005, x1 = -K.shoulderX + pw * 0.6 + 0.005;
		box(T, [x0, 0.445 * h, -0.13 * w - 0.005], [x1, 0.475 * h, 0.13 * w + 0.005], fin('m:pb', A));
		tagOn(T, -0.1 * w, 0.4 * h, cd, 1, Math.min(0.06 * w, 0.05), Lp.rects, {band: fin('m:pb', A), mark: fin('m:pm', A), trim: fin('trim', A)}, true);
		box(T, [-cwE, 0.474 * h, -cd * 0.9 - 0.003], [cwE, 0.484 * h, cd + 0.003], fin('trim', A));   /* (the chest plate's rim) */
		for (const x of [-1, 1]) box(T, [x > 0 ? K.shoulderX - pw * 0.6 - 0.003 : -K.shoulderX - pw * 0.4 - 0.003, 0.375 * h, -0.133 * w], [x > 0 ? K.shoulderX + pw * 0.4 + 0.003 : -K.shoulderX + pw * 0.6 + 0.003, 0.388 * h, 0.133 * w], fin('trim', A));   /* (the pauldrons' rims) */
		if (Lp.tier == 'pro') { const g = glow(Lp.seam); for (const x of [-1, 1]) box(T, [x * cwE * 0.8 - 0.003, 0.23 * h, cd], [x * cwE * 0.8 + 0.003, 0.46 * h, cd + 0.004], g); box(T, [-cwE * 0.7, 0.205 * h, cd * 0.95], [cwE * 0.7, 0.212 * h, cd * 0.95 + 0.004], g) } }
	if (Lk && Lk.band) { const px = 0.15 * w * pk, zb = -0.1 * w - 0.15 * pk;
		box(T, [-px - 0.004, 0.35 * h, zb - 0.004], [px + 0.004, 0.38 * h, -0.1 * w], fin('m:kb', A));
		tagOn(T, -px * 0.45, 0.27 * h, zb, -1, Math.min(px * 0.6, 0.055), Lk.rects, {band: fin('m:kb', A), mark: fin('m:km', A), trim: fin('trim', A)}, true);
		box(T, [-px - 0.003, 0.476 * h, zb - 0.003], [px + 0.003, 0.486 * h, -0.1 * w], fin('trim', A));   /* (the pack's rim) */
		if (Lk.tier == 'pro') box(T, [px * 0.55 - 0.003, 0.2 * h, zb - 0.004], [px * 0.55 + 0.003, 0.46 * h, zb], glow(Lk.seam)) }
	/* the light-built: wings folded down the back, from the shoulders to the knees */
	if (K.build == 'light') for (const x of [-1, 1]) {   /* (the wings folded: a broad upper plate and two narrowing ones, from the shoulders to the thighs) */
		const zb = -0.1 * w - 0.17 * pk - 0.015;
		slab(T, [x * 0.09 * w, 0.56 * h, zb], [x * 0.2 * w, 0.2 * h, zb - 0.01], 0.075, 0.06, 0.012, fin('plate', at(yWaist)), x * 0.35);
		slab(T, [x * 0.2 * w, 0.22 * h, zb - 0.01], [x * 0.2 * w, -0.12 * h, zb + 0.01], 0.06, 0.04, 0.011, fin('plate', at(yWaist)), x * 0.2);
		slab(T, [x * 0.2 * w, -0.1 * h, zb + 0.01], [x * 0.17 * w, -0.34 * h, zb + 0.03], 0.04, 0.012, 0.01, fin('band', at(yWaist)), x * 0.1) }
	/* the head: a helmet by people and frame, the visor lit */
	const H = P.head = mesh(), hz = K.build == 'light' ? [0.115, 0.15, 0.165] : K.build == 'heavy' ? [0.15, 0.125, 0.15] : [0.13, 0.14, 0.15];
	if (heavy) { box(H, [-0.15, 0, -0.14], [0.15, 0.3, 0.15], fin('plate', at(yNeck))); box(H, [-0.12, 0.13, 0.15], [0.12, 0.17, 0.16], glow(visor)); box(H, [-0.16, 0.0, -0.15], [0.16, 0.06, 0.16], fin('metal', at(yNeck))) }
	else { lump(H, [0, 0.13, 0], hz, (o.seed || 1) + 2, fin('plate', at(yNeck)));
		box(H, [-hz[0] * 0.75, 0.1, hz[2] * 0.62], [hz[0] * 0.75, 0.15, hz[2] * 0.98], glow(visor));
		box(H, [-0.14 * w, 0.0, -0.1], [0.14 * w, 0.05, 0.08], fin('under', at(yNeck)));
		if (K.build == 'light') slab(H, [0, 0.27, 0.02], [0, 0.22, -0.2], 0.012, 0.006, 0.03, fin('band', at(yNeck)), 0) }   /* (a crest) */
	/* the arms: undersuit and an upper plate; a gauntlet, its wrist screen lit, a hand */
	for (const s of ['L', 'R']) { const x = s == 'L' ? -1 : 1, t0 = 0.055 * l, t1 = 0.05 * l;
		const UA = P['ua' + s] = box(mesh(), [-t0, -K.ua, -t0], [t0, 0, t0], fin('under', at(yShoulder)));
		if (!light) box(UA, [-t0 - 0.01 + x * 0.005, -K.ua * 0.7, -t0 - 0.01], [t0 + 0.01 + x * 0.005, -K.ua * 0.12, t0 + 0.01], fin('plate', at(yShoulder)));
		const LA = P['la' + s] = box(mesh(), [-t1, -K.la * 0.85, -t1], [t1, 0, t1], fin('under', at(yShoulder - K.ua)));
		box(LA, [-t1 - 0.012, -K.la * 0.78, -t1 - 0.012], [t1 + 0.012, -K.la * 0.25, t1 + 0.012], fin('plate', at(yShoulder - K.ua)));   /* (the gauntlet) */
		box(LA, [-0.022, -K.la * 0.7, t1 + 0.012], [0.022, -K.la * 0.5, t1 + 0.017], glow([0.45, 0.85, 1]));                         /* (its wrist screen) */
		box(LA, [-0.04 * l, -K.la - 0.03, -0.035 * l], [0.04 * l, -K.la * 0.84, 0.045 * l], fin('under', at(yShoulder - K.ua - K.la)));   /* (the hand) */
		/* the legs: undersuit, thigh and knee plates (braces on a heavy frame), shin plates, boots with soles */
		const th = 0.075 * l, sh = 0.065 * l;
		const TH = P['th' + s] = box(mesh(), [-th, -K.thigh, -th], [th, 0, th], fin('under', at(yHip)));
		if (!light) box(TH, [-th - 0.01, -K.thigh * 0.8, -0.02], [th + 0.01, -K.thigh * 0.1, th + 0.015], fin('plate', at(yHip)));
		box(TH, [-th * 0.8, -K.thigh - 0.04, th * 0.4], [th * 0.8, -K.thigh + 0.06, th + 0.03], fin('plate', at(yHip)));   /* (the knee) */
		if (heavy) box(TH, [x * (th + 0.005), -K.thigh * 0.95, -0.03], [x * (th + 0.03), -K.thigh * 0.05, 0.03], fin('metal', at(yHip)));   /* (a brace) */
		const SH = P['sh' + s] = box(mesh(), [-sh, -K.shin, -sh], [sh, 0, sh], fin(light ? 'under' : 'plate', at(yHip - K.thigh)));
		if (light) box(SH, [-sh - 0.006, -K.shin * 0.7, 0], [sh + 0.006, -K.shin * 0.15, sh + 0.012], fin('plate', at(yHip - K.thigh)));
		if (heavy) box(SH, [x * (sh + 0.005), -K.shin * 0.9, -0.03], [x * (sh + 0.03), -K.shin * 0.1, 0.03], fin('metal', at(yHip - K.thigh)));
		box(SH, [-sh - 0.012, -K.shin - K.sole * 0.2, -0.09 * l], [sh + 0.012, -K.shin * 0.88, 0.15 * l + 0.02], fin('metal', at(yHip - K.thigh)));   /* (the boot) */
		box(SH, [-sh - 0.014, -K.shin - K.sole, -0.095 * l], [sh + 0.014, -K.shin - K.sole * 0.2, 0.16 * l + 0.02], fin('sole', at(yHip - K.thigh))) }   /* (its sole) */
	return P }
/* (0.8.0) a round sleeve down -y, capped */
function pipe(m, y0, y1, r0, r1, seg, col) {
	for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832, na = [Math.cos(a), 0, Math.sin(a)], nb = [Math.cos(b), 0, Math.sin(b)], P = (n, r, y) => [n[0] * r, y, n[2] * r], p = [P(na, r0, y0), P(nb, r0, y0), P(nb, r1, y1), P(na, r1, y1)], c = p.map(q => col(q, na));
		m.tri(p[0], p[2], p[1], [c[0], c[2], c[1]], na, nb, nb).tri(p[0], p[3], p[2], [c[0], c[3], c[2]], na, na, nb);
		for (const [y, r, n] of [[y0, r0, [0, -1, 0]], [y1, r1, [0, 1, 0]]]) { const o = [0, y, 0], u = P(na, r, y), v = P(nb, r, y); if (n[1] > 0) m.tri(o, v, u, [col(o, n), col(v, n), col(u, n)], n, n, n); else m.tri(o, u, v, [col(o, n), col(u, n), col(v, n)], n, n, n) } }
	return m }
/* the arms as their own wearer sees them: {laL, laR (from the elbow, the hand closed round a grip), uaL, uaR}; up the arm is
   +z (the wrist's screen on it), the hand at -y. Dirt reaches the fingers first, then the wrist, then the elbow */
function arms(o) {
	const K = skel(o.build, o.size), LK = o.look || {}, fin = finish(o.cols, o.seed || 1, o.dirt, 1.8, LK), l = K.l, la = K.la, heavy = K.size == 'heavy', light = K.size == 'light', P = {}, hAt = p => 0.4 + (p[1] + la) / la * 1.1, F = k => fin(k, hAt);
	for (const s of ['L', 'R']) { const x = s == 'L' ? -1 : 1, A = P['la' + s] = mesh(), r = 0.047 * l, h = 0.9 + 0.1 * l;
		pipe(A, -la * 0.84, 0, r * 0.72, r * 1.12, 10, F('under'));
		for (const q of [0.18, 0.24]) pipe(A, -la * (q + 0.03), -la * q, r * 1.17, r * 1.17, 10, F('band'));                        /* (the sleeve's bands) */
		/* the gauntlet: a plate over the top, two down the sides, the cuff's rim; braced on a heavy frame */
		if (!light) box(A, [-r * 0.9, -la * 0.76, r * 0.72], [r * 0.9, -la * 0.3, r * 1.28], F('plate')); else box(A, [-r * 0.7, -la * 0.72, r * 0.8], [r * 0.7, -la * 0.4, r * 1.15], F('plate'));
		for (const q of [-1, 1]) { box(A, [q * r * 1.08 - 0.006, -la * 0.72, -r * 0.5], [q * r * 1.08 + 0.006, -la * 0.34, r * 0.75], F('plate')); if (heavy) box(A, [q * r * 1.3 - 0.008, -la * 0.86, -0.012], [q * r * 1.3 + 0.008, -la * 0.1, 0.012], F('metal')) }
		pipe(A, -la * 0.83, -la * 0.78, r * 0.96, r * 0.98, 10, F('metal'));
		/* (0.33.0) the frame's maker: a band round the sleeve below the elbow; trimmed at the gauntlet's cuff; lit seams down its sides */
		const Lp = LK.plate; if (Lp && Lp.band) { pipe(A, -la * 0.11, -la * 0.06, r * 1.2, r * 1.2, 10, F('m:pb')); box(A, [-r * 0.95, -la * 0.31, r * 0.7], [r * 0.95, -la * 0.285, r * 1.3], F('trim'));
			if (Lp.tier == 'pro') for (const q of [-1, 1]) box(A, [q * r * 0.72 - 0.0025, -la * 0.72, r * 1.28], [q * r * 0.72 + 0.0025, -la * 0.34, r * 1.285], () => [...Lp.seam, 1]) }
		box(A, [-0.022, -la * 0.66, r * 1.28], [0.022, -la * 0.46, r * 1.28 + 0.006], F('metal')); box(A, [-0.018, -la * 0.645, r * 1.28 + 0.006], [0.018, -la * 0.475, r * 1.28 + 0.008], () => [0.03, 0.07, 0.085, 0.6]);
		for (const [u, w] of [[0.62, 0.013], [0.575, 0.006], [0.53, 0.01], [0.495, 0.004]]) box(A, [-0.013, -la * u, r * 1.28 + 0.008], [-0.013 + w * 2, -la * u + 0.005, r * 1.28 + 0.009], () => [0.3, 0.62, 0.72, 0.9]);   /* (the wrist's screen) */
		/* the hand: the right closed round the grip, its fingers across to the left; the left under the fore-end, its fingers up the far side */
		const G = F('under'), B = F('band'), y = -la;
		if (s == 'R') { box(A, [0.012 * h, y - 0.04 * h, -0.065 * h], [0.042 * h, -la * 0.83, 0.028 * h], G); box(A, [0.04 * h, y - 0.025 * h, -0.045 * h], [0.05 * h, y + 0.03, 0.015 * h], B);
			for (let i = 0; i < 4; i++) { const z = (-0.066 + i * 0.023) * h, q = (i == 3 ? 0.014 : 0) * h; box(A, [-0.03 * h, y - 0.062 * h - q, z], [0.038 * h, y - 0.038 * h - q, z + 0.02 * h], G); box(A, [-0.046 * h, y - 0.06 * h - q, z], [-0.026 * h, y - 0.012 * h, z + 0.02 * h], G) }
			box(A, [-0.04 * h, y - 0.03 * h, 0.026 * h], [0.02 * h, y - 0.008 * h, 0.046 * h], G) }
		else { box(A, [-0.04 * h, y - 0.045 * h, -0.05 * h], [0.04 * h, -la * 0.83, -0.016 * h], G); box(A, [-0.052 * h, y - 0.02 * h, -0.05 * h], [-0.038 * h, y + 0.012 * h, 0.03 * h], G);
			for (let i = 0; i < 4; i++) { const z = y + (-0.052 + i * 0.024) * h; box(A, [0.038 * h, z, -0.046 * h], [0.054 * h, z + 0.021 * h, 0.022 * h], G); box(A, [0.03 * h, z, 0.016 * h], [0.05 * h, z + 0.021 * h, 0.032 * h], G) } }
		const U = P['ua' + s] = mesh(), r2 = 0.056 * l; pipe(U, -K.ua, 0, r2 * 0.9, r2 * 1.1, 10, fin('under', () => 1.6)); if (!light) box(U, [-r2 * 1.15 + x * 0.004, -K.ua * 0.72, -r2 * 1.15], [r2 * 1.15 + x * 0.004, -K.ua * 0.15, r2 * 1.15], fin('plate', () => 1.6)) }
	return P }
/* where those arms go: to: {R, L}, the grips' places; A: the view's axes {r, u, f}; z: their scale (the weapon's). The elbows
   are down and out, out of the view's way. Returns [{part, pos, rot (with the scale)}] */
function viewArms(K, to, A, z) {
	const out = []; for (const [s, x] of [['R', 1], ['L', -1]]) { const t = to[s], v = (a, b, c) => add(add(scl(A.r, a), scl(A.u, b)), scl(A.f, c));
		const E = add(t, scl(norm(v(s == 'R' ? 0.42 : -0.5, -0.62, -0.62)), K.la * z)), S = add(E, scl(norm(v(x * 0.25, -0.8, -0.55)), K.ua * z)), k = m => scl9(m, z);
		out.push({part: 'la' + s, pos: E, rot: k(along(sub(t, E), A.r))}, {part: 'ua' + s, pos: S, rot: k(along(sub(E, S), A.r))}) }
	return out }
const scl9 = (m, z) => m.map(x => x * z);
/* a weapon's copy with the place's dirt on it, in patches from spatters to a coat: the stock, the grips and round the muzzle
   first; what is lit stays clean. thin: rinsed by rain, half as much */
function soil(g, kind, step, mz, thin) {
	const m = mesh(); for (const k of ['p', 'n', 'c']) m[k] = Array.from(g[k]); if (!step) return m; const d = DIRT[kind] || DIRT.mud, cover = [0, 0.22, 0.4, 0.62][step] * (thin ? 0.5 : 1);
	for (let i = 0; i < m.p.length; i += 9) { const j = i / 3 * 4, c = [0, 1, 2].map(q => (m.p[i + q] + m.p[i + 3 + q] + m.p[i + 6 + q]) / 3), w = c[2] < 0.02 || c[2] > (mz || 0.5) - 0.1 ? 1.25 : c[1] < 0 ? 1.1 : 0.75;
		for (let q = 0; q < 3; q++) { const a = j + q * 4; if (m.c[a + 3] > 0.1) continue; const p = [m.p[i + q * 3], m.p[i + q * 3 + 1], m.p[i + q * 3 + 2]], n = N(p[0] * 23 + 1, p[1] * 23, p[2] * 17, 13), k = clamp((n - (1 - cover * w)) / 0.22, 0, 0.82) + 0.04 * step * (thin ? 0.5 : 1); for (let z = 0; z < 3; z++) m.c[a + z] += (d[z] * 0.9 - m.c[a + z]) * Math.min(0.8, k) } }
	return m }
/* the bash, by its age in seconds: drawn back a little (below 0), through (1 as it lands, at 0.15 s) and back */
const swing = a => !(a >= 0 && a < 0.5) ? 0 : a < 0.07 ? -0.35 * a / 0.07 : a < 0.15 ? -0.35 + 1.35 * (a - 0.07) / 0.08 : 1 - (a - 0.15) / 0.35;
/* ---------- the pose ---------- */
/* two bones from S to T (lengths a, b), the elbow bending towards pole: the elbow's place */
function reach(S, T, a, b, pole) {
	const v = sub(T, S), d = clamp(len(v), Math.abs(a - b) + 1e-3, a + b - 1e-3), dir = norm(v), ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
	let pp = sub(pole, scl(dir, dot(pole, dir))); if (len(pp) < 1e-6) pp = Math.abs(dir[1]) < 0.9 ? cross(dir, [0, 1, 0]) : cross(dir, [1, 0, 0]); pp = norm(pp);
	return add(S, add(scl(dir, a * ca), scl(pp, a * sa))) }
/* a limb's rotation: its -y along dir, its x as near ref as it can be */
function along(dir, ref) { const y = scl(norm(dir), -1); let x = sub(ref, scl(y, dot(ref, y))); if (len(x) < 1e-6) x = Math.abs(y[0]) < 0.9 ? cross([1, 0, 0], y) : cross([0, 0, 1], y); x = norm(x); const z = cross(x, y); return [...x, ...y, ...z] }
/* the pose of one soldier. u: the battle's unit; st: this soldier's own state between frames (the legs' heading, a
   landing, the death chosen); K: skel; gun: {mz, hip} (fp-models GUNS); W: the weapon (fp-battle WEAPONS); t: time.
   Returns {parts: [{part, pos, rot}], gun: {pos, rot}, neck, eye}: positions from the soldier's feet */
function pose(u, st, K, gun, W, t, jp) {
	const stand = u.state == 'alive', aim = u.yaw, pitch = stand ? u.pitch || 0 : 0, out = [];
	const sp = Math.hypot(u.vx || 0, u.vz || 0), run = Math.min(1, sp / 4.5), air = stand && u.onGround === false;
	/* the legs: towards where it goes; backwards past 115°; turned under a standing soldier when the aim is past 50° */
	if (st.leg == null) st.leg = aim;
	let back = false;
	if (stand && sp > 0.6) { const mv = Math.atan2(u.vx, u.vz); let rel = wrap(mv - aim); if (Math.abs(rel) > 2.0) { back = true; rel = wrap(rel + Math.PI) } st.leg = aim + clamp(rel, -1.15, 1.15) }
	else if (Math.abs(wrap(aim - st.leg)) > 0.87) st.leg = aim - Math.sign(wrap(aim - st.leg)) * 0.6;
	const legYaw = st.leg, twist = wrap(aim - legYaw);
	/* falling: tipped back (downed, given up, bled out) or forward or turned onto a side (the death chosen once) */
	const fall = stand ? 0 : Math.min(1, (u.fall || 0) / 0.5);
	if (!stand && st.death == null) st.death = (((u.termAt || u.downAt || 0) * 7 + u.i) | 0) % 3;
	const tipK = u.state == 'downed' || u.termHow == 'bled' || u.termHow == 'gaveup' ? -1 : st.death == 1 ? -1 : 1;
	const Rbase = mul(rotY(stand ? legYaw : aim), st.death == 2 && !stand && u.state != 'downed' ? rotZ(fall * Math.PI / 2 * 0.95) : rotX(tipK * fall * Math.PI / 2));
	const lift = fall ? 0.14 * fall : 0;
	/* a landing's dip; a hit's flinch */
	if (stand) { if (st.air && !air && st.airT > 0.25) st.land = t; st.airT = air ? (st.airT || 0) + 0.016 : 0; st.air = air }
	const dip = stand && st.land != null ? Math.max(0, 1 - (t - st.land) / 0.3) : 0, flinch = stand ? Math.max(0, 1 - (t - (u.hurtAt || -9)) / 0.25) : 0;
	const crouch = stand && u.crouch ? 1 : 0, w = (u.walk || 0) * (back ? -1 : 1), sw = Math.sin(w) * 0.6 * run;
	const hipY = K.hipY - (0.38 * crouch + 0.18 * dip) * K.h + (air ? 0.05 : 0), hip = [0, hipY + lift, 0];
	const put = (part, R, off) => out.push({part, pos: app(Rbase, off), rot: mul(Rbase, R)});
	put('hips', I3, hip);
	/* the legs */
	for (const [s, ph] of [['L', 1], ['R', -1]]) {
		let th, shn;
		if (air) { th = -0.75 + ph * 0.15; shn = 1.25 } else if (crouch) { th = -1.35 + (s == 'L' ? 0.25 : -0.1) - sw * ph * 0.35; shn = 1.9 + (s == 'L' ? -0.2 : 0.4) }
		else { th = -sw * ph - dip * 0.6; shn = Math.max(0, Math.sin(w + (ph > 0 ? 0 : Math.PI) - 1.2)) * 0.9 * run + 0.05 + dip * 1.1 }
		const Rth = rotX(th), x = s == 'L' ? -K.hipX : K.hipX, knee = add(add(hip, [x, -0.03, 0]), app(Rth, [0, -K.thigh, 0]));
		put('th' + s, Rth, add(hip, [x, -0.03, 0])); put('sh' + s, mul(Rth, rotX(shn)), knee) }
	/* the upper body turns to the aim from the hips; it breathes; it rocks back from a hit and a shot */
	const breathe = stand ? Math.sin(t * 1.7 + u.i) * 0.02 : 0;
	const bs = stand ? swing(t - (u.bashAt == null ? -9 : u.bashAt)) : 0;   /* (0.8.0: the bash) */
	const Rt = mul(rotY(stand ? twist - bs * 0.5 : 0), rotX(bs * 0.18 - pitch * 0.45 + 0.12 * crouch + 0.08 * run - (jp || 0) * 0.9 - flinch * 0.25 + breathe + dip * 0.15));
	const waist = add(hip, [0, K.waist, 0]); put('torso', Rt, waist);
	const neck = add(waist, app(Rt, [0, K.chest, 0]));
	put('head', mul(rotY(stand ? twist : 0), rotX(-pitch * 0.4 - flinch * 0.2)), neck);
	/* the weapon: in the chest's frame towards the aim (lowered for a swap, tilted for a reload, at the hip for the
	   heaviest); then each arm reaches its grip */
	const swap = stand && (u.swapT || 0) > 0 ? Math.min(1, u.swapT / 0.3) : 0, rel = stand && (u.reload || 0) > 0 ? 1 : 0;
	const Rw = stand ? mul(Rbase, mul(rotY(twist), mul(rotX(-pitch * 0.85 - (jp || 0) * 1.6 + swap * 0.9 + rel * 0.35), mul(rotY(-bs * 1.45), rotZ(rel * 0.45 + bs * 0.25))))) : mul(Rbase, rotX(0.8));
	const sh0 = add(waist, app(Rt, [0, K.shoulderY, 0])), hold = gun && gun.hip ? [0.2 * K.w, -0.4 * K.h, 0.2] : [0.13 * K.w, -0.17 * K.h, 0.28];
	let gpos = app(Rbase, add(sh0, app(Rt, [hold[0], hold[1], hold[2] - (jp || 0) + bs * 0.16])));
	const fz = gun ? Math.min(0.34, (gun.mz || 0.4) * 0.55) : 0.3, short = gun && (gun.mz || 0) < 0.3, offL = rel ? [0.0, -0.14, 0.08] : short ? [-0.03, -0.05, 0.02] : [0, -0.04, fz];
	/* held closer when a grip is out of an arm's reach (aiming far up or down): drawn back along itself, then in towards the chest */
	if (stand) { const SL = app(Rbase, add(sh0, app(Rt, [-K.shoulderX, 0, 0]))), SR = app(Rbase, add(sh0, app(Rt, [K.shoulderX, 0, 0]))), arm = (K.ua + K.la) * 0.97, gf = app(Rw, [0, 0, 1]);
		for (let k = 0; k < 6; k++) { const over = Math.max(len(sub(add(gpos, app(Rw, offL)), SL)) - arm, len(sub(gpos, SR)) - arm); if (over <= 0) break;
			gpos = sub(gpos, scl(gf, over * 0.7)); const mid = scl(add(SL, SR), 0.5), toC = sub(mid, gpos); gpos = add(gpos, scl(norm(toC), over * 0.4)) } }
	const gripR = gpos, gripL = add(gpos, app(Rw, offL));
	const right = app(Rbase, app(Rt, [1, 0, 0]));
	for (const [s, x, target] of [['R', 1, gripR], ['L', -1, gripL]]) {
		const S = app(Rbase, add(sh0, app(Rt, [x * K.shoulderX, 0, 0])));
		if (!stand) { const Ra = mul(Rbase, rotX(-0.3 + x * 0.1)); out.push({part: 'ua' + s, pos: S, rot: Ra}); out.push({part: 'la' + s, pos: add(S, app(Ra, [0, -K.ua, 0])), rot: mul(Ra, rotX(-0.4))}); continue }
		const pole = add(scl(right, x * 0.6), [0, -1, 0]), E = reach(S, target, K.ua, K.la, add(pole, scl(app(Rbase, app(Rt, [0, 0, 1])), -0.3)));
		out.push({part: 'ua' + s, pos: S, rot: along(sub(E, S), scl(right, 1))}); out.push({part: 'la' + s, pos: E, rot: along(sub(target, E), scl(right, 1))}) }
	return {parts: out, gun: {pos: gpos, rot: Rw}, neck: app(Rbase, neck), lift, Rbase, Rt}
}
/* ---------- dirt kept by the battle (item 8) ----------
   kind and rate from the place and its weather; *start*: the worst (rain on mud, snow in a blizzard, a dust storm)
   coats a soldier in about eight minutes alive, visibly dirty in two; sprinting and going to ground quicken it */
function dirtFor(world, wx) {
	const fall = wx && wx.fall, kind = wx ? wx.kind : 'clear', type = world && world.type, cold = world && world.Ts != null ? world.Ts < 273 : type == 'Tundra';
	if (!world || world.air === 0) return {kind: 'dust', rate: 0.4};
	if (fall == 'rain') return {kind: 'mud', rate: kind == 'storm' ? 1 : 0.9};
	if (fall == 'snow' || kind == 'blizzard') return {kind: 'snow', rate: kind == 'blizzard' ? 1 : 0.8};
	if (fall == 'dust' || kind == 'dust') return {kind: 'dust', rate: 1};
	if (cold) return {kind: 'snow', rate: 0.5};
	if (type == 'Desert' || type == 'Barren') return {kind: 'dust', rate: 0.6};
	return {kind: 'mud', rate: 0.45} }
const STEPS = [0.12, 0.4, 0.7];
const stepOf = v => v < STEPS[0] ? 0 : v < STEPS[1] ? 1 : v < STEPS[2] ? 2 : 3;
const RiftFpBody = {BUILDS, SIZES, PARTS, DIRT, skel, body, arms, viewArms, soil, swing, pose, reach, along, finish, dirtFor, stepOf, STEPS};
if (isNode) module.exports = RiftFpBody; else root.RiftFpBody = RiftFpBody;
})(typeof window != 'undefined' ? window : globalThis);
