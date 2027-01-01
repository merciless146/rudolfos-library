/* ===== Rifthelm: meshes for the renderer (render.js).
   Every mesh is plain triangles: position, normal and colour (rgba, where a is how much it glows). Built here from
   the model: planets coloured by their type, the four station classes from scene.js's parts (so what you see is
   what you hit), and the player's ship.
   (0.7.7) Skins: a mesh may carry t, two numbers a vertex (where it falls on a skin's atlas, skins/*.js; -1 for none).
   The ship's hull takes them from skinuv.js's table (its pieces fitted by hand); everything else by its shape (paint):
   a cylinder's strip wrapped round it along its length and its ends capped, a beam's faces along its length, a
   ring's panel repeated segment by segment, dock mouths and pads flat; (0.9.3) a building's
   walls upright and its roof the cap, a dome its art from above, a truss one face a column, pods and tanks flat
   from their six sides. Each skin's
   atlas holds one material a 512 px square (MAT); the renderer draws the skin where a vertex has one.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const HS = typeof module != 'undefined' && module.exports && typeof window == 'undefined' ? require('./hullshape.js') : root.RiftHullShape;   /* (0.9.55) hull outlines */
const COL = {hull: [0.56, 0.59, 0.64, 0], truss: [0.34, 0.36, 0.40, 0], hab: [0.74, 0.74, 0.71, 0], dock: [0.46, 0.48, 0.52, 0], radiator: [0.24, 0.26, 0.31, 0],
	light: [1.0, 0.66, 0.26, 1], window: [0.95, 0.86, 0.62, 0.85], engine: [0.45, 0.8, 1.0, 1],
	/* (a port's economy works: scene.js ECON_KIT) glasshouses lit green from inside, furnace mouths and flares, coils, tanks, ore, ice, armour, lit domes, patched plating, dark racks */
	glass: [0.55, 0.88, 0.62, 0.5], furnace: [1.0, 0.42, 0.1, 1], coil: [0.62, 0.82, 1.0, 1], tank: [0.86, 0.86, 0.83, 0], ore: [0.42, 0.33, 0.26, 0], ice: [0.78, 0.88, 0.95, 0], armor: [0.29, 0.33, 0.3, 0], dome: [0.96, 0.84, 0.58, 0.6], patch: [0.46, 0.3, 0.22, 0], rack: [0.15, 0.17, 0.23, 0]};
function Mesh() { this.p = []; this.n = []; this.c = []; this.t = null; }
const UVT = () => typeof require != 'undefined' && typeof window == 'undefined' ? require('./skinuv.js') : root.RiftSkinUV;
/* (0.7.7) a skin's coordinates for a mesh made by the model `key` (its triangles in the table's order; a shorter mesh,
   such as a ship at low quality, takes the first of them). A mesh with more triangles than the table gets none. */
function skin(m, key) {
	const U = UVT(), uv = U && U[key], n = m.p.length / 9;
	if (!uv || uv.length < n * 6) return m;
	m.t = uv.slice(0, n * 6); return m;
}
Mesh.prototype.tri = function (a, b, c, col, na, nb, nc) {
	if (!na) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; na = nb = nc = n.map(x => x / l) }
	this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc);
	const cs = Array.isArray(col[0]) ? col : [col, col, col];
	for (const k of cs) this.c.push(k[0], k[1], k[2], k[3] || 0);
	return this;
};
Mesh.prototype.quad = function (a, b, c, d, col) { return this.tri(a, b, c, col).tri(a, c, d, col) };
/* (0.7.7) the materials on a skin's 2048 px atlas, each a 512 px square: a side (a strip, its length running down)
   above an end (a cap), or one picture whole */
const MAT = {ship: 0, hull: 1, truss: 2, radiator: 3, pod: 4, ring: 5, dock: 6, pad: 7, hab: 8, silo: 9, tank: 10, plant: 11, hangar: 12, solar: 13, dome: 14, greenhouse: 15};
const REG = {side: [0, 0, 1, 0.75], end: [0, 0.75, 0.25, 1], full: [0, 0, 1, 1]};
const frac = x => x - Math.floor(x);
/* angles (as turns) of a triangle's corners, unwrapped so none crosses the seam */
const unwrap = a => { const mx = Math.max(...a), mn = Math.min(...a); return mx - mn > 0.5 ? a.map(x => x < 0.5 ? x + 1 : x) : a };
/* the same for an angle taken `n` times round: each corner's place within its repeat, the triangle kept in one */
const unwrapN = (g, n) => { const a = unwrap(g.map(x => x / n)).map(x => x * n), k = Math.floor(Math.min(...a) + 1e-6); return a.map(x => x - k) };
function paint(m, mat, how, P) {
	const slot = MAT[mat]; if (slot == null) return m;
	P = P || {}; const c = P.c || [0, 0, 0], n = m.p.length / 9, t = new Array(n * 6), X0 = (slot % 4) * 512, Y0 = Math.floor(slot / 4) * 512;
	const put = (i, k, reg, x, y) => { const r = REG[reg], cx = Math.max(0, Math.min(1, x)), cy = Math.max(0, Math.min(1, y));
		const px = X0 + 3 + (r[0] + cx * (r[2] - r[0])) * 506, py = Y0 + 3 + (r[1] + cy * (r[3] - r[1])) * 506; t[i * 6 + k * 2] = px / 2048; t[i * 6 + k * 2 + 1] = 1 - py / 2048 };
	for (let i = 0; i < n; i++) {
		const L = [0, 1, 2].map(k => [m.p[i * 9 + k * 3] - c[0], m.p[i * 9 + k * 3 + 1] - c[1], m.p[i * 9 + k * 3 + 2] - c[2]]);
		const e1 = L[1].map((v, j) => v - L[0][j]), e2 = L[2].map((v, j) => v - L[0][j]), N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], nl = Math.hypot(...N) || 1;
		if (how == 'cyl') {
			if (Math.abs(N[2] / nl) > 0.9) { for (let k = 0; k < 3; k++) put(i, k, 'end', 0.5 + L[k][0] / (2 * P.r), 0.5 - L[k][1] / (2 * P.r)); continue }
			/* a squat cylinder takes its strip several times round (the strip's art is about a third as wide as it's long) */
			/* (0.9.3) and a long thin one takes it several times along (a truss's spoke: its braces stay braces, not smears).
			   P.asp: the strip's width over its length (a truss's four faces of 1 by 3: 4/3) */
			const asp = P.asp || 0.35, girth = 2 * Math.PI * P.r, len = Math.abs(P.z1 - P.z0);
			const rep = Math.max(1, Math.round(girth / len / asp)), along = Math.max(1, Math.round(len * asp * rep / girth)), g = L.map(v => frac(Math.atan2(v[1], v[0]) / (2 * Math.PI)) * rep), u = unwrapN(g, rep);
			const w = L.map(v => (1 - (v[2] - P.z0) / (P.z1 - P.z0)) * along), w0 = Math.min(along - 1, Math.floor(Math.min(...w) + 1e-6));
			for (let k = 0; k < 3; k++) put(i, k, 'side', u[k], w[k] - w0);
		} else if (how == 'box') {
			const h = P.h, kx = h.indexOf(Math.max(...h)), f = [0, 1, 2].reduce((b, j) => Math.abs(N[j]) > Math.abs(N[b]) ? j : b, 0);
			if (f == kx) { const [a, b] = [0, 1, 2].filter(j => j != f); for (let k = 0; k < 3; k++) put(i, k, 'end', (L[k][a] / h[a] + 1) / 2, (L[k][b] / h[b] + 1) / 2); continue }
			const a = [0, 1, 2].find(j => j != f && j != kx);
			/* (0.9.3) a truss's beam: each face one of the strip's four columns (a face of 1 by 3), as many times along as
			   its length asks */
			if (P.cols) { const along = Math.max(1, Math.round(h[kx] / h[a] / 3)), w = L.map(v => (1 - (v[kx] / h[kx] + 1) / 2) * along), w0 = Math.min(along - 1, Math.floor(Math.min(...w) + 1e-6));
				for (let k = 0; k < 3; k++) put(i, k, 'side', (L[k][a] / h[a] + 1) / 2 / P.cols, w[k] - w0); continue }
			for (let k = 0; k < 3; k++) put(i, k, 'side', (L[k][a] / h[a] + 1) / 2, 1 - (L[k][kx] / h[kx] + 1) / 2);
		} else if (how == 'block') {
			/* (0.9.3) a building: its walls upright (the strip's art as painted: across, and up), as many times round as
			   the wall is long (P.asp: the art's width over its height); its roof the cap */
			const h = P.h, f = [0, 1, 2].reduce((b, j) => Math.abs(N[j]) > Math.abs(N[b]) ? j : b, 0);
			if (f == 2) { for (let k = 0; k < 3; k++) put(i, k, 'end', (L[k][0] / h[0] + 1) / 2, (L[k][1] / h[1] + 1) / 2); continue }
			const a = f == 0 ? 1 : 0, rep = Math.max(1, Math.round(h[a] / h[2] / (P.asp || 1.5))), w = L.map(v => (v[a] / h[a] + 1) / 2 * rep), w0 = Math.min(rep - 1, Math.floor(Math.min(...w) + 1e-6));
			for (let k = 0; k < 3; k++) put(i, k, 'side', w[k] - w0, 1 - (L[k][2] / h[2] + 1) / 2);
		} else if (how == 'sphere') {
			const u = unwrap(L.map(v => frac(Math.atan2(v[1], v[0]) / (2 * Math.PI))));
			for (let k = 0; k < 3; k++) { const v = L[k], l = Math.hypot(...v) || 1; put(i, k, 'full', u[k], 0.5 - Math.asin(Math.max(-1, Math.min(1, v[2] / l))) / Math.PI) }
		} else if (how == 'globe') {
			/* (0.9.3) a pod or a tank: a coarse globe can't take a map's wrap (its few triangles swirl at the poles and
			   tear at the seam), so each triangle takes the art flat, from whichever of the six sides it faces most */
			const r = P.r || [1, 1, 1], f = [0, 1, 2].reduce((b, j) => Math.abs(N[j] * r[j]) > Math.abs(N[b] * r[b]) ? j : b, 0), [a, b] = f == 2 ? [0, 1] : f == 0 ? [1, 2] : [0, 2];
			for (let k = 0; k < 3; k++) put(i, k, 'full', 0.5 + L[k][a] / (2 * r[a]), 0.5 - L[k][b] / (2 * r[b]));
		} else if (how == 'torus') {
			/* a ring: each segment one panel, along it; round the tube, the panel's height */
			const g = L.map(v => Math.atan2(v[1], v[0]) / (2 * Math.PI) * P.seg), gc = (g[0] + g[1] + g[2]) / 3, unw = g.map(x => x - Math.round((x - gc) / P.seg) * P.seg), k0 = Math.floor((unw[0] + unw[1] + unw[2]) / 3 + 1e-6);
			const b = unwrap(L.map(v => { const a = Math.atan2(v[1], v[0]), w = [v[0] - P.R * Math.cos(a), v[1] - P.R * Math.sin(a), v[2] - (P.z || 0)]; return frac(Math.atan2(w[2], w[0] * Math.cos(a) + w[1] * Math.sin(a)) / (2 * Math.PI) + 0.25) }));
			for (let k = 0; k < 3; k++) put(i, k, 'full', unw[k] - k0, b[k]);
		} else if (how == 'flat') {
			/* (0.9.3: P.reg: into the cap, for a roof; P.ry: an oval's other half-width) */
			for (let k = 0; k < 3; k++) put(i, k, P.reg || 'full', 0.5 + L[k][0] / (2 * P.r), 0.5 - L[k][1] / (2 * (P.ry || P.r)));
		}
	}
	m.t = t; return m;
}
Mesh.prototype.add = function (m) {
	if (this.t || m.t) { if (!this.t) this.t = new Array(this.p.length / 3 * 2).fill(-1); const t = m.t || new Array(m.p.length / 3 * 2).fill(-1); for (const v of t) this.t.push(v) }
	this.p.push(...m.p); this.n.push(...m.n); this.c.push(...m.c); return this;
};
/* transform in place: rotate about z by rz, then translate */
Mesh.prototype.place = function (rz, t) {
	const c = Math.cos(rz || 0), s = Math.sin(rz || 0), T = t || [0, 0, 0];
	for (let i = 0; i < this.p.length; i += 3) {
		const x = this.p[i], y = this.p[i + 1]; this.p[i] = x * c - y * s + T[0]; this.p[i + 1] = x * s + y * c + T[1]; this.p[i + 2] += T[2];
		const nx = this.n[i], ny = this.n[i + 1]; this.n[i] = nx * c - ny * s; this.n[i + 1] = nx * s + ny * c;
	}
	return this;
};
Mesh.prototype.count = function () { return this.p.length / 9 };
/* (0.7.1, sites.js) tilt in place, about the origin: pitch about x, then roll about y (a leaning monolith, a fallen
   pillar, a hull on a slope); then place() turns it and moves it */
Mesh.prototype.tilt = function (pitch, roll) {
	const cp = Math.cos(pitch || 0), sp = Math.sin(pitch || 0), cr = Math.cos(roll || 0), sr = Math.sin(roll || 0);
	const R = (a, i) => { const x = a[i], y = a[i + 1], z = a[i + 2], y1 = y * cp - z * sp, z1 = y * sp + z * cp; a[i] = x * cr + z1 * sr; a[i + 1] = y1; a[i + 2] = -x * sr + z1 * cr };
	for (let i = 0; i < this.p.length; i += 3) { R(this.p, i); R(this.n, i) }
	return this;
};

/* ---- primitives ---- */
function cylinder(r, z0, z1, seg, col, capCol) {
	const m = new Mesh();
	for (let k = 0; k < seg; k++) {
		const a0 = k / seg * 2 * Math.PI, a1 = (k + 1) / seg * 2 * Math.PI, p0 = [Math.cos(a0) * r, Math.sin(a0) * r], p1 = [Math.cos(a1) * r, Math.sin(a1) * r];
		const n0 = [Math.cos(a0), Math.sin(a0), 0], n1 = [Math.cos(a1), Math.sin(a1), 0];
		m.tri([...p0, z0], [...p1, z0], [...p1, z1], col, n0, n1, n1).tri([...p0, z0], [...p1, z1], [...p0, z1], col, n0, n1, n0);
		m.tri([0, 0, z1], [...p0, z1], [...p1, z1], capCol || col, [0, 0, 1], [0, 0, 1], [0, 0, 1]);
		m.tri([0, 0, z0], [...p1, z0], [...p0, z0], capCol || col, [0, 0, -1], [0, 0, -1], [0, 0, -1]);
	}
	return m;
}
/* (0.7.1) a cylinder with different radii at its ends (spires, stepped mounds, plinths); r1 0 makes a cone */
function frustum(r0, r1, z0, z1, seg, col, capCol) {
	const m = new Mesh(), sl = (r0 - r1) / Math.max(1e-6, z1 - z0), nz = sl / Math.hypot(1, sl);
	for (let k = 0; k < seg; k++) {
		const a0 = k / seg * 2 * Math.PI, a1 = (k + 1) / seg * 2 * Math.PI, c0 = [Math.cos(a0), Math.sin(a0)], c1 = [Math.cos(a1), Math.sin(a1)], h = 1 / Math.hypot(1, sl);
		const n0 = [c0[0] * h, c0[1] * h, nz], n1 = [c1[0] * h, c1[1] * h, nz];
		const A = [c0[0] * r0, c0[1] * r0, z0], B = [c1[0] * r0, c1[1] * r0, z0], C = [c1[0] * r1, c1[1] * r1, z1], D = [c0[0] * r1, c0[1] * r1, z1];
		m.tri(A, B, C, col, n0, n1, n1);
		if (r1 > 0) { m.tri(A, C, D, col, n0, n1, n0); m.tri([0, 0, z1], D, C, capCol || col, [0, 0, 1], [0, 0, 1], [0, 0, 1]) }
		m.tri([0, 0, z0], B, A, capCol || col, [0, 0, -1], [0, 0, -1], [0, 0, -1]);
	}
	return m;
}
/* (0.7.1) a shard: an elongated octahedron, 8 faces (the Precursors' crystals and pylons), standing from z0 to z0 + h,
   r its waist, the waist a third of the way up */
function shard(r, h, col, z0) {
	const m = new Mesh(), b = z0 || 0, w = b + h / 3, top = [0, 0, b + h], bot = [0, 0, b], W = [[r, 0, w], [0, r, w], [-r, 0, w], [0, -r, w]];
	for (let k = 0; k < 4; k++) { const a = W[k], c = W[(k + 1) % 4]; m.tri(a, c, top, col).tri(c, a, bot, col) }
	return m;
}
/* a ring of `seg` flat-sided segments (a torus, or a hexagon for seg 6) with an elliptical tube a × b */
function torus(R, a, b, z, seg, minor, col, lit) {
	const m = new Mesh(), P = (i, j) => { const u = i / seg * 2 * Math.PI, v = j / minor * 2 * Math.PI, rr = R + a * Math.cos(v); return [rr * Math.cos(u), rr * Math.sin(u), z + b * Math.sin(v)] };
	const Nn = (i, j) => { const u = i / seg * 2 * Math.PI, v = j / minor * 2 * Math.PI, nx = Math.cos(v) / a, nz = Math.sin(v) / b, l = Math.hypot(nx, nz); return [nx / l * Math.cos(u), nx / l * Math.sin(u), nz / l] };
	for (let i = 0; i < seg; i++) for (let j = 0; j < minor; j++) {
		/* windows: the outer band of every segment glows a little */
		const c = lit && (j == 0 || j == minor - 1) && i % 1 == 0 ? COL.window : col;
		const A = P(i, j), B = P(i + 1, j), C2 = P(i + 1, j + 1), D = P(i, j + 1);
		m.tri(A, B, C2, c, Nn(i, j), Nn(i, j), Nn(i, j + 1)).tri(A, C2, D, c, Nn(i, j), Nn(i, j + 1), Nn(i, j + 1));
	}
	return m;
}
function box(c, h, col) {
	const m = new Mesh(), v = (x, y, z) => [c[0] + x * h[0], c[1] + y * h[1], c[2] + z * h[2]];
	m.quad(v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1), col).quad(v(-1, 1, -1), v(1, 1, -1), v(1, -1, -1), v(-1, -1, -1), col)
		.quad(v(1, -1, -1), v(1, 1, -1), v(1, 1, 1), v(1, -1, 1), col).quad(v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1), v(-1, -1, -1), col)
		.quad(v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1), col).quad(v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1), col);
	return m;
}
/* an icosphere; colour(direction) gives each vertex's colour */
function sphere(sub, colour, scale) {
	const t = (1 + Math.sqrt(5)) / 2, nrm = v => { const l = Math.hypot(...v); return v.map(x => x / l) };
	let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(nrm);
	let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
	for (let s = 0; s < sub; s++) {
		const mid = {}, M = (a, b) => { const k = a < b ? a + ':' + b : b + ':' + a; if (mid[k] == null) { mid[k] = V.length; V.push(nrm(V[a].map((x, i) => (x + V[b][i]) / 2))) } return mid[k] };
		F = F.flatMap(([a, b, c]) => { const ab = M(a, b), bc = M(b, c), ca = M(c, a); return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]] });
	}
	const m = new Mesh(), C = V.map(colour), sc = scale || [1, 1, 1];
	for (const [a, b, c] of F) m.tri(V[a].map((x, i) => x * sc[i]), V[b].map((x, i) => x * sc[i]), V[c].map((x, i) => x * sc[i]), [C[a], C[b], C[c]], V[a], V[b], V[c]);
	return m;
}

/* ---- an asteroid: a lumpy, flat-shaded rock of radius r (mining.js), coloured by its field ---- */
function rock(r, seed, kind) {
	const t = (1 + Math.sqrt(5)) / 2, nrm = v => { const l = Math.hypot(...v); return v.map(x => x / l) };
	let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(nrm);
	let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
	const mid = {}, M = (a, b) => { const k = a < b ? a + ':' + b : b + ':' + a; if (mid[k] == null) { mid[k] = V.length; V.push(nrm(V[a].map((x, i) => (x + V[b][i]) / 2))) } return mid[k] };
	F = F.flatMap(([a, b, c]) => { const ab = M(a, b), bc = M(b, c), ca = M(c, a); return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]] });
	const sc = [1, 0.78 + 0.1 * (seed % 3), 0.9], P = V.map(v => { const k = 1 + 0.55 * (noise(v, 1.7, seed) - 0.5) + 0.2 * (noise(v, 4.1, seed + 7) - 0.5); return v.map((x, i) => x * k * sc[i] * r) });
	const base = kind == 'Ice' ? [0.72, 0.8, 0.86] : kind == 'metallic' || kind == 'Metal' ? [0.46, 0.45, 0.47] : [0.42, 0.37, 0.32], m = new Mesh();
	for (const [a, b, c] of F) { const sh = 0.85 + 0.3 * noise(V[a], 3, seed + 3); m.tri(P[a], P[b], P[c], base.map(x => Math.min(1, x * sh)).concat(0)) }
	return m;
}

/* (0.9.98) an asteroid port's shell: a large asteroid, r its half sizes (scene.js: it is flown against as that plain
   ellipsoid, so its lumps and craters are kept to a few percent of it). Flat-shaded stone, darker in its craters; up
   close, viewports cut into it glow here and there below its dock's apron, which is dressed stone. */
function shellRock(r, seed, lo) {
	const t = (1 + Math.sqrt(5)) / 2, nrm = v => { const l = Math.hypot(...v); return v.map(x => x / l) };
	let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(nrm);
	let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
	for (let s = 0; s < (lo ? 2 : 3); s++) {
		const mid = {}, M = (a, b) => { const k = a < b ? a + ':' + b : b + ':' + a; if (mid[k] == null) { mid[k] = V.length; V.push(nrm(V[a].map((x, i) => (x + V[b][i]) / 2))) } return mid[k] };
		F = F.flatMap(([a, b, c]) => { const ab = M(a, b), bc = M(b, c), ca = M(c, a); return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]] });
	}
	const R = seedOf('shell' + seed), craters = Array.from({length: 7}, () => ({c: nrm([R() * 2 - 1, R() * 2 - 1, R() * 1.4 - 1]), a: 0.16 + R() * 0.2}));
	const dent = v => { let d = 0; for (const k of craters) { const x = Math.acos(Math.max(-1, Math.min(1, v[0] * k.c[0] + v[1] * k.c[1] + v[2] * k.c[2]))) / k.a; if (x < 1) d = Math.max(d, 1 - x * x) } return d };
	const D = V.map(dent), K0 = V.map((v, i) => 1 + 0.2 * (noise(v, 1.3, seed) - 0.5) + 0.1 * (noise(v, 3.1, seed + 7) - 0.5) + 0.04 * (noise(v, 7.7, seed + 13) - 0.5) - 0.05 * D[i]);
	const top = Math.max(...K0), K = K0.map(k => k / top);   /* (never outside the ellipsoid it is flown against) */
	const P = V.map((v, i) => v.map((x, k) => x * K[i] * r[k])), stone = [0.44, 0.39, 0.34], apron = [0.4, 0.42, 0.45], m = new Mesh();
	const cr = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
	F.forEach(([a, b, c], fi) => {
		const z = (V[a][2] + V[b][2] + V[c][2]) / 3, d = (D[a] + D[b] + D[c]) / 3, sh = (0.78 + 0.44 * noise(V[a], 3, seed + 3)) * (1 - 0.4 * d);
		m.tri(P[a], P[b], P[c], z > 0.86 ? apron.map(x => x * (0.9 + 0.2 * (fi % 2))).concat(0) : stone.map(x => Math.min(1, x * sh)).concat(0));
		/* a row of viewports cut into this face */
		if (lo || z > 0.7 || z < -0.6 || d > 0.2 || R() > 0.06) return;
		const o = [0, 1, 2].map(k => (P[a][k] + P[b][k] + P[c][k]) / 3), n = nrm(cr(P[b].map((x, k) => x - P[a][k]), P[c].map((x, k) => x - P[a][k]))), tx = nrm(cr([0, 0, 1], n)), ty = cr(n, tx), cnt = 3 + Math.floor(R() * 3);
		for (let q = 0; q < cnt; q++) { const cx = (q - (cnt - 1) / 2) * 20, Q = (sx, sy) => [0, 1, 2].map(k => o[k] + n[k] * 2 + tx[k] * (cx + sx * 7) + ty[k] * sy * 3.2);
			m.quad(Q(-1, -1), Q(1, -1), Q(1, 1), Q(-1, 1), COL.window) }
	});
	return m;
}

/* ---- planets: colour by type, with seeded value noise for continents, bands and craters ---- */
function hash3(x, y, z, s) { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 2147483647) + Math.imul(s | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
function noise(v, f, s) {
	const x = v[0] * f, y = v[1] * f, z = v[2] * f, X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = x - X, w = y - Y, q = z - Z;
	const sm = t => t * t * (3 - 2 * t), a = sm(u), b = sm(w), c = sm(q), L = (p, r, t) => p + (r - p) * t;
	const n = (i, j, k) => hash3(X + i, Y + j, Z + k, s);
	return L(L(L(n(0, 0, 0), n(1, 0, 0), a), L(n(0, 1, 0), n(1, 1, 0), a), b), L(L(n(0, 0, 1), n(1, 0, 1), a), L(n(0, 1, 1), n(1, 1, 1), a), b), c);
}
const fbm = (v, s) => noise(v, 2, s) * 0.5 + noise(v, 4, s + 1) * 0.3 + noise(v, 8, s + 2) * 0.2;
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const PAL = {
	Barren: [[0.42, 0.39, 0.36], [0.62, 0.58, 0.52]], Exotic: [[0.62, 0.42, 0.18], [0.88, 0.74, 0.42]], Desert: [[0.66, 0.5, 0.3], [0.86, 0.72, 0.5]],
	Tundra: [[0.62, 0.68, 0.74], [0.92, 0.94, 0.97]], Ocean: [[0.08, 0.2, 0.42], [0.2, 0.42, 0.62]], Gas: [[0.6, 0.48, 0.34], [0.88, 0.8, 0.66]],
	Terra: [[0.12, 0.26, 0.48], [0.3, 0.46, 0.24]], Forest: [[0.1, 0.24, 0.44], [0.16, 0.38, 0.16]], EarthLike: [[0.1, 0.26, 0.5], [0.34, 0.5, 0.26]]};
function planetColour(type, seed) {
	const p = PAL[type] || PAL.Barren, living = /Terra|Forest|EarthLike|Ocean/.test(type);
	return v => {
		if (type == 'Gas') { const b = noise([v[2] * 6, v[2] * 6, 0.3], 1.5, seed) * 0.7 + fbm(v, seed) * 0.3; return [...mix(p[0], p[1], b), 0] }
		const n = fbm(v, seed);
		if (living) {
			const land = n > 0.5, ice = Math.abs(v[2]) > 0.86;
			if (ice) return [0.9, 0.93, 0.96, 0];
			if (!land) return [...mix(p[0], [p[0][0] * 1.3, p[0][1] * 1.3, p[0][2] * 1.2], (n - 0.2) * 2), 0];
			return [...mix(p[1], [0.55, 0.5, 0.36], Math.max(0, n - 0.62) * 3), 0];
		}
		return [...mix(p[0], p[1], Math.min(1, Math.max(0, (n - 0.25) * 2))), 0];
	};
}
/* (the owner, 2026-12-29: the lower settings agree with the maps about a world's sea, land and colour) a world that has a
   map (mapworld.js setOf), drawn without it: at Low, where no map is read, while its map is on the way, and where the maps'
   package is not installed. Its colours are the map's own (mapworld.js look and ground: the sea, the plants in the world's own
   colour, sand, rock, tundra, ice from where the world has it), and as much of it is sea as the world says; only where the
   coasts run is its own (this noise, not the map). null for every other world: those keep planetColour.
   L: for a locked world, the way to its star in the world's own frame (its ice and its rain go by that). Gives the three
   functions planet() needs: its colour, where a city can stand, how good a place it is. */
const MWd = () => typeof require != 'undefined' && typeof window == 'undefined' ? require('./mapworld.js') : root.RiftMapWorld;
function plainWorld(b, L) {
	const MW = MWd(), p = b && b.src; if (!MW || !p || !MW.setOf(p)) return null;
	const W = MW.look(p), seed = b.seed || 1, hs = [], cl = x => Math.max(0, Math.min(1, x)); let a = 9;
	const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, a | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 };
	for (let i = 0; i < 1500; i++) { const z = r() * 2 - 1, an = r() * 6.2831853, q = Math.sqrt(1 - z * z); hs.push(fbm([q * Math.cos(an), q * Math.sin(an), z], seed)) }
	hs.sort((x, y) => x - y);
	const lo = hs[0], span = Math.max(1e-6, hs[hs.length - 1] - lo), H = n => cl((n - lo) / span), sea = H(hs[Math.min(hs.length - 1, Math.floor(cl(W.sea) * hs.length))]);
	/* (its sea bed: this noise falls away from the coast faster than a map's does, and a sea all of the deep's colour is too dark beside the map's: 0.4 of the depth) */
	const at = v => { const h0 = H(fbm(v, seed)), h = h0 < sea ? sea - (sea - h0) * 0.4 : h0, z = W.locked && L ? v[0] * L[0] + v[1] * L[1] + v[2] * L[2] : v[2];
		return MW.ground({h, sea, ang: (W.locked ? Math.acos(cl(z * 0.5 + 0.5) * 2 - 1) : Math.asin(Math.min(1, Math.abs(z)))) * 57.29578, near: h < sea ? 1 : cl(1 - (h - sea) / 0.3), n: fbm(v, seed + 17), steep: 0}, W) };
	const isLand = g => (W.ocean ? g.ice > 0.5 : g.land > 0.5 && g.ice < 0.5) ? 1 : 0;   /* (an ocean world's ice is all there is to build on, as before) */
	return {sea: W.sea, colour: v => { const c = at(v).col; return [c[0], c[1], c[2], 0] }, land: v => isLand(at(v)), settle: v => { const g = at(v); return isLand(g) ? g.suit : 0 }};
}
/* planets and stars only get a mesh up close (render.js draws them as lit sprites from afar); quality sets how
   fine the mesh is. L: plainWorld's */
function planet(b, quality, L) {
	const pw = plainWorld(b, L), m = sphere(quality == 'low' ? 3 : 4, pw ? pw.colour : planetColour(b.type, b.seed || 1)), land = pw ? pw.land : planetLand(b.type, b.seed || 1), n = m.p.length / 3;
	/* (0.9.2) land or not, a vertex: in the second texture coordinate (the first stays -1: no skin), for the city lights */
	/* (Ultra worlds Part 8) and how good a place to live it is, in the first: -1 for the best, down to -1.99 for none (still under
	   0: no skin; a model made without it has -1 everywhere, and its lights stand anywhere on its land, as before) */
	const settle = pw ? pw.settle : planetSettle(b.type, b.seed || 1);
	m.t = new Array(n * 2); for (let i = 0; i < n; i++) { const v = [m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2]]; m.t[i * 2] = -1 - 0.99 * (1 - settle(v)); m.t[i * 2 + 1] = land(v) }
	return m;
}
/* (Ultra worlds Part 8 item 2) how good a place is for a town, 0 to 1 (the same draws as planetColour): nothing where
   planetLand has no land. On a living world: the coasts and lowlands most, less with height, none on the high mountains (where
   the colour turns to rock), and less towards the cold, with none on the ice. On the other worlds (desert, tundra, barren,
   exotic): the low country, none on the high ground (a desert's deep dunes, a tundra's ice fields), less towards the poles.
   An ocean world's ice caps are all it has. */
const SETTLE = {coast: 0.08, high: 0.2, cold: [0.55, 0.86], low: [0.4, 0.55]};
function planetSettle(type, seed) {
	const land = planetLand(type, seed), living = /Terra|Forest|EarthLike/.test(type), ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
	if (type == 'Ocean') return land;
	return v => { if (!land(v)) return 0; const n = fbm(v, seed), cold = 1 - 0.75 * ss(SETTLE.cold[0], SETTLE.cold[1], Math.abs(v[2]));
		return living ? (1 - ss(SETTLE.coast, SETTLE.high, n - 0.5)) * cold : (1 - ss(SETTLE.low[0], SETTLE.low[1], n)) * cold };
}
/* (0.9.2) where a world's cities can stand: 1 on land, 0 on sea and ice caps (the same draws as planetColour). An
   ocean world has no land (its paler patches are shallows): there the ice caps are all there is to build on */
function planetLand(type, seed) {
	const living = /Terra|Forest|EarthLike|Ocean/.test(type);
	if (type == 'Ocean') return v => Math.abs(v[2]) > 0.86 ? 1 : 0;
	return v => type == 'Gas' ? 0 : !living ? 1 : Math.abs(v[2]) > 0.86 ? 0 : fbm(v, seed) > 0.5 ? 1 : 0;
}
/* a star: glowing, coloured by its temperature */
function starColour(T) {
	const t = Math.max(2000, Math.min(12000, T || 5800));
	const r = t < 6600 ? 1 : Math.max(0.6, 1.3 - (t - 6600) / 9000), g = t < 6600 ? Math.min(1, 0.35 + (t - 2000) / 5800 * 0.62) : Math.max(0.75, 1 - (t - 6600) / 20000), b = t < 6600 ? Math.min(1, Math.max(0.1, (t - 2500) / 4600)) : 1;
	return [r, g, b];
}
/* a planet's rings: flat bands between 1.35 and 2.3 radii (unit radius), with gaps; both faces lit. Ice is pale,
   stone is brown and grey */
/* (0.4.1: the bands and gaps come from rings.js, which fills the same bands with asteroids) */
const Rg = () => typeof require != 'undefined' && typeof window == 'undefined' ? require('./rings.js') : root.RiftRings;
function rings(kind, seed, quality) {
	const m = new Mesh(), seg = quality == 'low' ? 48 : 96, base = kind == 'Ice' ? [0.82, 0.86, 0.9] : kind == 'Metal' ? [0.6, 0.6, 0.64] : [0.55, 0.48, 0.4];
	for (const B of Rg().bands(seed)) {
		if (B.gap) continue;
		const r0 = B.r0, r1 = B.r1, k = B.k, col = [base[0] * k, base[1] * k, base[2] * k, 0];
		for (let i = 0; i < seg; i++) {
			const a0 = i / seg * 2 * Math.PI, a1 = (i + 1) / seg * 2 * Math.PI, P = (r, a) => [r * Math.cos(a), r * Math.sin(a), 0];
			m.tri(P(r0, a0), P(r1, a0), P(r1, a1), col, [0, 0, 1], [0, 0, 1], [0, 0, 1]).tri(P(r0, a0), P(r1, a1), P(r0, a1), col, [0, 0, 1], [0, 0, 1], [0, 0, 1]);
			m.tri(P(r0, a0), P(r1, a1), P(r1, a0), col, [0, 0, -1], [0, 0, -1], [0, 0, -1]).tri(P(r0, a0), P(r0, a1), P(r1, a1), col, [0, 0, -1], [0, 0, -1], [0, 0, -1]);
		}
	}
	return m;
}
/* (Ultra worlds Part 5 item 5) a ringed world's shadows, worked out exactly from a sphere and a flat ring: what render.js's
   shader does for every pixel, here for the tests and for anything else that asks. All in the world's own frame: its radius
   1, its rings in the plane across z between `inner` and `outer`; L: the way to the star (a unit vector).
   - ringShadowOnWorld(p, L, bands, inner, outer): how much of the star's light the rings keep from the point p of the
     world's surface, 0 to 1: from p towards the star, where the line crosses the rings' plane; within the rings, as much
     as the band there is thick (bands: each band's, 0 for a gap).
   - worldShadowOnRings(p, L): 1 where the point p of the rings lies in the world's shadow, 0 in the light (soft over
     `SOFT` at its edge, as the star is not a point). */
const RING_SOFT = 0.015;
function ringShadowOnWorld(p, L, bands, inner, outer) {
	if (Math.abs(L[2]) < 1e-4) return 0; const t = -p[2] / L[2]; if (!(t > 0)) return 0;
	const r = Math.hypot(p[0] + L[0] * t, p[1] + L[1] * t), k = (r - inner) / (outer - inner);
	return k >= 0 && k < 1 ? bands[Math.min(bands.length - 1, Math.floor(k * bands.length))] || 0 : 0;
}
function worldShadowOnRings(p, L) {
	const t = -(p[0] * L[0] + p[1] * L[1] + p[2] * L[2]); if (!(t > 0)) return 0;
	const d = Math.hypot(p[0] + L[0] * t, p[1] + L[1] * t, p[2] + L[2] * t), x = Math.max(0, Math.min(1, (d - (1 - RING_SOFT)) / (2 * RING_SOFT)));
	return 1 - x * x * (3 - 2 * x);
}
/* - nearRings(p, L, bands, inner, outer, dark, sheet): how much of the star's light reaches a small thing at p, near a ringed
     world (an asteroid of its rings, a ship, a port on its ground), 0 to 1: one number for the whole of it, by where its middle
     is. dark: {world, rings}, how dark the rings make the world and the world its rings; sheet: how thick the rings' sheet of
     asteroids is, in radii. What is in the sheet itself is not shaded by it (the shadow comes on over a sheet's thickness below
     it). The world's own shadow counts out at the rings only: near its ground night is as on any world. Both end softly between
     NEAR's last two distances, where the rings are left behind. */
const NEAR = {world: [1.1, 1.3], far: [2.4, 3.2]};
const easeIn = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
function nearRings(p, L, bands, inner, outer, dark, sheet) {
	const r = Math.hypot(p[0], p[1], p[2]), f = 1 - easeIn(NEAR.far[0], NEAR.far[1], r); if (f <= 0) return 1;
	const w = worldShadowOnRings(p, L) * easeIn(NEAR.world[0], NEAR.world[1], r) * dark.rings, q = ringShadowOnWorld(p, L, bands, inner, outer) * easeIn(sheet / 2, sheet * 1.5, Math.abs(p[2])) * dark.world;
	return (1 - f * w) * (1 - f * q);
}
/* the haze of a world with air, by type: rgb and strength */
function atmosphere(type) {
	return /Terra|Forest|EarthLike|Ocean/.test(type) ? [0.45, 0.66, 1.0, 0.75] : type == 'Exotic' ? [0.95, 0.72, 0.4, 0.55] : type == 'Desert' ? [0.95, 0.78, 0.58, 0.4]
		: type == 'Tundra' ? [0.72, 0.86, 1.0, 0.45] : type == 'Gas' ? [0.88, 0.82, 0.7, 0.35] : [0.7, 0.7, 0.75, 0.25];
}
function star(T, quality) { const c = starColour(T); return sphere(quality == 'low' ? 2 : 3, () => [...c, 1]) }

/* ---- stations: from scene.js's parts, grouped by how they spin. detail 'hi' (up close) or 'lo' (from afar:
   coarser curves, no trusses or radiators, no lit windows) ---- */
const ECON_SKINNED = ['hull', 'truss', 'hab', 'radiator'];
function station(def, partsOf, detail) {
	const groups = {}, lo = detail == 'lo';
	const G = s => groups[s] || (groups[s] = new Mesh());
	for (const p of partsOf) {
		const col = COL[p.col] || COL.hull, raw = !!p.econ && !ECON_SKINNED.includes(p.col);   /* (an economy works' own materials are their colour, not the port's skin) */
		if (lo && (p.col == 'truss' || p.col == 'radiator' || p.fine)) continue;
		let m;
		if (p.shape == 'cyl') { m = cylinder(p.r, p.z0, p.z1, p.seg || (lo ? 8 : p.r > 60 ? 24 : 12), col);   /* (0.9.8: p.seg, a cut stone's few sides) */ if (!lo && !raw) paint(m, p.col == 'truss' ? 'truss' : 'hull', 'cyl', {r: p.r, z0: p.z0, z1: p.z1, asp: p.col == 'truss' ? 4 / 3 : 0}) }
		else if (p.shape == 'torus') { m = torus(p.R, p.a, p.b, p.z, p.seg || 24, lo ? 4 : 8, col, !lo && !p.dark);   /* (0.9.8: p.dark, a ring with no lit windows) */ if (!lo && !raw) paint(m, 'ring', 'torus', {R: p.R, z: p.z, seg: p.seg || 24}) }
		else if (p.shape == 'box') { m = box(p.c, p.h, col); if (!lo && !raw) paint(m, p.col == 'radiator' ? 'radiator' : 'truss', 'box', {c: p.c, h: p.h, cols: p.col == 'radiator' ? 0 : 4}) }
		else if (p.shape == 'rock') m = shellRock(p.r, p.seed || 1, lo).place(0, p.c);   /* (0.9.98) an asteroid port's shell */
		else if (p.shape == 'ell') { m = sphere(lo ? 0 : 2, () => col, p.r); if (!lo && !raw) paint(m, 'pod', 'globe', {r: p.r}); m.place(0, p.c) }   /* (0.9.3: a finer globe up close) */
		m.place(p.rot || 0);
		G(p.spin).add(m);
	}
	/* the dock mouth: a glowing frame, and a dark opening */
	const D = def.dock, z = D.z + 0.6, m = new Mesh(), dark = [0.02, 0.03, 0.05, 0];
	if (D.slot) {
		const w = D.slot[0] / 2, h = D.slot[1] / 2, e = 4;
		m.quad([-w, -h, z], [w, -h, z], [w, h, z], [-w, h, z], dark);
		m.quad([-w - e, h, z], [w + e, h, z], [w + e, h + e, z], [-w - e, h + e, z], COL.light).quad([-w - e, -h - e, z], [w + e, -h - e, z], [w + e, -h, z], [-w - e, -h, z], COL.light);
		m.quad([-w - e, -h, z], [-w, -h, z], [-w, h, z], [-w - e, h, z], COL.light).quad([w, -h, z], [w + e, -h, z], [w + e, h, z], [w, h, z], COL.light);
	} else {
		const r = D.iris, e = Math.max(2, r * 0.25), seg = 20;
		for (let k = 0; k < seg; k++) {
			const a0 = k / seg * 2 * Math.PI, a1 = (k + 1) / seg * 2 * Math.PI, c0 = [Math.cos(a0), Math.sin(a0)], c1 = [Math.cos(a1), Math.sin(a1)];
			m.tri([0, 0, z], [c0[0] * r, c0[1] * r, z], [c1[0] * r, c1[1] * r, z], dark);
			m.quad([c0[0] * r, c0[1] * r, z], [c0[0] * (r + e), c0[1] * (r + e), z], [c1[0] * (r + e), c1[1] * (r + e), z], [c1[0] * r, c1[1] * r, z], k % 2 ? COL.light : COL.hull);
		}
	}
	if (!lo) paint(m, 'dock', 'flat', {r: D.slot ? Math.max(D.slot[0], D.slot[1]) / 2 + 4 : D.iris + Math.max(2, D.iris * 0.25)});
	G(D.spins ? 1 : 0).add(m);
	return Object.keys(groups).map(s => ({spin: +s, mesh: groups[s]}));
}

/* ---- (0.9.55; the owner, 2026-12-20: "The shapes of Rifthelm's ships seem to be almost identical in some cases. More
   variety is needed") ships of their own shapes: a family by the ship's role, each ship varied within it from its own
   numbers (hardpoints, hold, jump range, agility, hangar, crew) and a seed from its id, so no two hulls are the same.
   Nose on +z, as long as the ship, built at unit length and scaled.
   - Under 100 m (XS, S and M) a ship collides as a ball (duel.js), so its shape is free: fighters, gunships, haulers,
     industrial ships, explorers and passenger ships.
   - 100 m and more (L, XL and capital) a ship collides and is hit by the one wedge (duel.js hullNear, combat.js
     hullPlanes). So its shape is designed in a box (u across, v up, each −1 to 1) and warped into that wedge, point by
     point: every part of it lies inside what it collides with. Warships, freighters, tankers, a refinery, a deep
     explorer, a carrier, a colony ship and the Precursors' large hulls.
   - Skinned by its shape (paint's box), every triangle; the livery (render.js) works from the hull's own frame as before.
   - m.lamps: where its running lights go (its port and starboard extremes, its top, two at the stern) for strobes.js.
   ship(length, quality) with no hull is the old wedge (the station's constructor, a capital ship in a ground battle's sky,
   old wrecks). ---- */
const HC = {hull: [0.78, 0.8, 0.84, 0], mid: [0.56, 0.59, 0.64, 0], dark: [0.3, 0.32, 0.36, 0], glass: [0.3, 0.55, 0.75, 0.3], vein: [0.35, 1.0, 0.75, 0.9]};
const familyOf = h => HS.familyOf(h);
function seedOf(id) { let s = 2166136261; for (const ch of String(id)) s = Math.imul(s ^ ch.charCodeAt(0), 16777619); return () => { s = Math.imul(s ^ (s >>> 15), 2246822507); s = Math.imul(s ^ (s >>> 13), 3266489909); return ((s ^= s >>> 16) >>> 0) / 4294967296 } }
/* a solid of 8 corners (0..3 at the back, 4..7 at the front: lower left, lower right, upper right, upper left), its faces
   turned out from its middle */
function hexa(m, C, col) {
	const mid = [0, 1, 2].map(k => C.reduce((a, p) => a + p[k], 0) / 8);
	for (const f of [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]) {
		const P = f.map(i => C[i]), u = P[1].map((v, k) => v - P[0][k]), w = P[2].map((v, k) => v - P[0][k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
		const c = [0, 1, 2].map(k => (P[0][k] + P[2][k]) / 2), out = (c[0] - mid[0]) * n[0] + (c[1] - mid[1]) * n[1] + (c[2] - mid[2]) * n[2] >= 0;
		const Q = out ? P : P.slice().reverse(), cc = typeof col == 'function' ? col(f) : col; m.tri(Q[0], Q[1], Q[2], cc).tri(Q[0], Q[2], Q[3], cc);
	}
	return m;
}
/* a block from z0 (back) to z1 (front), each end {x, w, y0, y1} (its middle across, half its width, bottom, top), in the
   frame given by `at` (the identity for small ships, the wedge's warp for large ones) */
function block(m, z0, z1, b, f, col, at) {
	const P = (e, z) => [[e.x - e.w, e.y0, z], [e.x + e.w, e.y0, z], [e.x + e.w, e.y1, z], [e.x - e.w, e.y1, z]];
	return hexa(m, [...P(b, z0), ...P(f || b, z1)].map(p => at ? at(p) : p), col);
}
const ends = (x, w, y0, y1) => ({x, w, y0, y1});
/* a tube along z (n sides), centre (x, y), radii rx, ry at each end */
function tube(m, x, y, rb, rf, z0, z1, n, col, at, capCol) {
	const ring = (r, z) => Array.from({length: n}, (_, i) => { const a = (i + 0.5) / n * 2 * Math.PI; return [x + Math.cos(a) * r[0], y + Math.sin(a) * r[1], z] }).map(p => at ? at(p) : p);
	const B = ring(rb, z0), F = ring(rf, z1), cb = at ? at([x, y, z0]) : [x, y, z0], cf = at ? at([x, y, z1]) : [x, y, z1];
	for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.tri(B[i], B[j], F[j], col).tri(B[i], F[j], F[i], col); m.tri(cf, F[i], F[j], capCol || col).tri(cb, B[j], B[i], capCol || col) }
	return m;
}
/* the outline's warp: u, v in −1..1 to the hull's frame at unit length, inside its outline (hullshape.js) */
let OUT = null;
function warp(p) {
	const z = Math.max(-0.5, Math.min(0.5, p[2])), E = HS.at(OUT, 1, z);
	const u = Math.max(-1, Math.min(1, p[0])), v = Math.max(-1, Math.min(1, p[1]));
	return [u * E.w * 0.985, E.lo + (v + 1) / 2 * (E.hi - E.lo) * 0.985 + (E.hi - E.lo) * 0.0075, z];
}
/* the engines' glow: a lit panel on each nozzle's back face */
function glow(m, x, y, w, h, z, at) { const P = [[x - w, y - h, z], [x + w, y - h, z], [x + w, y + h, z], [x - w, y + h, z]].map(p => at ? at(p) : p); m.tri(P[2], P[1], P[0], COL.engine).tri(P[3], P[2], P[0], COL.engine); return m }

/* (0.9.56) the small fighters, which had all been one delta, each a planform of its own: the interceptor's needle nose,
   canards and forward-swept wings; the racer's two great engine nacelles with tall fins like ears; the heavy fighter's
   twin booms, straight wings and two cannon under its nose like fangs; the strike craft's gull wings and the missile
   pods under them. The plain fighter keeps the delta */
const wing = (m, s, x0, zb0, zf0, y0, t0, x1, zb1, zf1, y1, t1, col) => hexa(m, [[s * x0, y0 - t0, zb0], [s * x0, y0 - t0, zf0], [s * x0, y0 + t0, zf0], [s * x0, y0 + t0, zb0], [s * x1, y1 - t1, zb1], [s * x1, y1 - t1, zf1], [s * x1, y1 + t1, zf1], [s * x1, y1 + t1, zb1]], col);
const FIGHTERS = {
	interceptor(m, h, R, hi) {
		block(m, 0.12, 0.5, ends(0, 0.045, -0.04, 0.045), ends(0, 0.004, -0.003, 0.003), HC.hull);
		block(m, -0.44, 0.12, ends(0, 0.055, -0.05, 0.05), ends(0, 0.045, -0.04, 0.045), HC.mid);
		block(m, 0.02, 0.22, ends(0, 0.03, 0.04, 0.08), ends(0, 0.012, 0.04, 0.05), HC.glass);
		for (const s of [-1, 1]) {
			wing(m, s, 0.05, -0.34, -0.12, 0, 0.01, 0.3, -0.1, -0.02, -0.01, 0.005, HC.hull);
			wing(m, s, 0.04, 0.2, 0.3, 0.01, 0.006, 0.13, 0.19, 0.23, 0.01, 0.003, HC.mid);
		}
		hexa(m, [[-0.006, 0.04, -0.44], [0.006, 0.04, -0.44], [0.004, 0.06, -0.44], [-0.004, 0.06, -0.44], [-0.006, 0.04, -0.2], [0.006, 0.04, -0.2], [0.003, 0.2, -0.38], [-0.003, 0.2, -0.38]], HC.dark);
		block(m, -0.5, -0.44, ends(0, 0.05, -0.04, 0.04), ends(0, 0.045, -0.035, 0.035), HC.dark); glow(m, 0, 0, 0.04, 0.032, -0.501);
	},
	racer(m, h, R, hi) {
		block(m, 0.1, 0.5, ends(0, 0.035, -0.03, 0.035), ends(0, 0.004, -0.003, 0.003), HC.hull);
		block(m, -0.32, 0.1, ends(0, 0.04, -0.035, 0.04), ends(0, 0.035, -0.03, 0.035), HC.mid);
		block(m, -0.02, 0.18, ends(0, 0.025, 0.035, 0.07), ends(0, 0.01, 0.035, 0.045), HC.glass);
		for (const s of [-1, 1]) {
			tube(m, s * 0.17, 0, [0.05, 0.05], [0.04, 0.04], -0.5, 0.06, 8, HC.mid, null, HC.dark);
			tube(m, s * 0.17, 0, [0.04, 0.04], [0.015, 0.015], 0.06, 0.16, 8, HC.dark);
			block(m, -0.28, -0.1, ends(s * 0.1, 0.07, -0.006, 0.006), ends(s * 0.1, 0.07, -0.004, 0.004), HC.dark);
			hexa(m, [[s * 0.165, 0.04, -0.48], [s * 0.175, 0.04, -0.48], [s * 0.175, 0.05, -0.48], [s * 0.165, 0.05, -0.48], [s * 0.165, 0.04, -0.3], [s * 0.175, 0.04, -0.3], [s * 0.172, 0.24, -0.46], [s * 0.168, 0.24, -0.46]], HC.hull);
			glow(m, s * 0.17, 0, 0.035, 0.035, -0.501);
		}
	},
	'heavy fighter'(m, h, R, hi) {
		block(m, 0.2, 0.5, ends(0, 0.08, -0.06, 0.06), ends(0, 0.02, -0.015, 0.012), HC.hull);
		block(m, -0.22, 0.2, ends(0, 0.09, -0.07, 0.07), ends(0, 0.08, -0.06, 0.06), HC.mid);
		block(m, 0.08, 0.3, ends(0, 0.05, 0.06, 0.11), ends(0, 0.02, 0.05, 0.065), HC.glass);
		for (const s of [-1, 1]) {
			wing(m, s, 0.09, -0.16, 0.06, 0, 0.012, 0.4, -0.12, 0.0, 0, 0.008, HC.hull);
			block(m, -0.5, 0.02, ends(s * 0.22, 0.025, -0.03, 0.03), ends(s * 0.22, 0.02, -0.025, 0.025), HC.mid);
			hexa(m, [[s * 0.215, 0.03, -0.5], [s * 0.225, 0.03, -0.5], [s * 0.225, 0.03, -0.38], [s * 0.215, 0.03, -0.38], [s * 0.216, 0.15, -0.5], [s * 0.224, 0.15, -0.5], [s * 0.224, 0.15, -0.45], [s * 0.216, 0.15, -0.45]], HC.dark);
			tube(m, s * 0.045, -0.07, [0.016, 0.016], [0.004, 0.004], 0.15, 0.44, 6, HC.dark);
			glow(m, s * 0.045, 0, 0.03, 0.04, -0.221);
		}
		block(m, -0.5, -0.43, ends(0, 0.22, 0.02, 0.032), null, HC.hull);
	},
	'strike craft'(m, h, R, hi) {
		block(m, 0.1, 0.5, ends(0, 0.08, -0.06, 0.07), ends(0, 0.012, -0.01, 0.006), HC.hull);
		block(m, -0.46, 0.1, ends(0, 0.09, -0.07, 0.07), ends(0, 0.08, -0.06, 0.07), HC.mid);
		block(m, -0.3, 0.05, ends(0, 0.06, 0.07, 0.12), ends(0, 0.04, 0.07, 0.1), HC.hull);
		block(m, 0.08, 0.26, ends(0, 0.045, 0.06, 0.1), ends(0, 0.015, 0.055, 0.065), HC.glass);
		for (const s of [-1, 1]) {
			wing(m, s, 0.08, -0.3, 0.02, -0.01, 0.01, 0.18, -0.26, -0.04, -0.08, 0.008, HC.hull);
			wing(m, s, 0.18, -0.26, -0.04, -0.08, 0.008, 0.34, -0.3, -0.18, -0.01, 0.005, HC.hull);
			block(m, -0.3, 0.12, ends(s * 0.18, 0.025, -0.13, -0.085), ends(s * 0.18, 0.012, -0.115, -0.1), HC.dark);
			block(m, -0.5, -0.46, ends(s * 0.05, 0.035, -0.05, 0.05), null, HC.dark); glow(m, s * 0.05, 0, 0.03, 0.04, -0.501);
		}
	},
};
const HULLS = {
	fighter(m, h, R, hi) {
		if (FIGHTERS[h.role]) return FIGHTERS[h.role](m, h, R, hi);
		const heavy = h.role == 'heavy fighter', racer = h.role == 'racer', icp = h.role == 'interceptor', strike = h.role == 'strike craft';
		const bw = racer ? 0.045 : heavy ? 0.085 : 0.065, nz = 0.5;
		block(m, 0.08, nz, ends(0, bw, -0.045, 0.055), ends(0, 0.008, -0.004, 0.004), HC.hull);
		block(m, -0.44, 0.08, ends(0, bw * 1.15, -0.06, 0.06), ends(0, bw, -0.045, 0.055), HC.mid);
		block(m, 0.0, 0.26, ends(0, bw * 0.55, 0.05, 0.09), ends(0, bw * 0.2, 0.05, 0.06), HC.glass);
		const span = racer ? 0.17 : heavy ? 0.43 : icp ? 0.36 : 0.33 + R() * 0.05, cz = heavy ? 0.2 : 0.15, sw = Math.min(0.5 - 0.24 - cz, icp ? 0.1 : 0.02 + (1 - Math.min(1, h.agility / 120)) * 0.08);
		for (const s of [-1, 1]) {
			if (strike) { block(m, -0.48, 0.18, ends(s * 0.22, 0.03, -0.04, 0.03), ends(s * 0.22, 0.025, -0.03, 0.02), HC.mid); glow(m, s * 0.22, -0.005, 0.022, 0.025, -0.481) }
			hexa(m, [[s * bw, -0.01, -0.36], [s * bw, -0.01, -0.36], [s * bw, 0.01, -0.36], [s * bw, 0.01, -0.36], [s * span, -0.006, -0.28 - sw - cz * 0.3], [s * span, -0.006, -0.28 - sw - cz * 0.3], [s * span, 0.006, -0.26 - sw], [s * bw, 0.01, 0.06]].map((p, i) => i == 0 ? [s * bw, -0.01, 0.06] : i == 1 ? [s * bw, -0.01, -0.36] : i == 2 ? [s * bw, 0.01, -0.36] : i == 3 ? [s * bw, 0.01, 0.06] : i == 4 ? [s * span, -0.006, -0.24 - sw] : i == 5 ? [s * span, -0.006, -0.24 - sw - cz] : i == 6 ? [s * span, 0.006, -0.24 - sw - cz] : [s * span, 0.006, -0.24 - sw]), HC.hull);
			if (icp && hi) block(m, 0.16, 0.24, ends(s * bw * 1.6, bw * 0.8, -0.005, 0.005), ends(s * bw * 1.2, bw * 0.4, -0.004, 0.004), HC.dark);
		}
		const twin = heavy || R() > 0.55;
		for (const x of twin ? [-0.11, 0.11] : [0]) block(m, -0.44, -0.25, ends(x, 0.008, 0.05, 0.19), ends(x, 0.006, 0.05, 0.07), HC.dark);
		const ne = heavy || racer ? 2 : 1 + (R() > 0.6 ? 1 : 0);
		for (let i = 0; i < ne; i++) { const x = ne == 1 ? 0 : (i ? 1 : -1) * bw * 0.55, r = racer ? bw * 0.9 : bw * 0.5; block(m, -0.5, -0.44, ends(x, r, -0.04, 0.04), ends(x, r * 0.9, -0.035, 0.035), HC.dark); glow(m, x, 0, r * 0.8, 0.032, -0.501) }
	},
	gunship(m, h, R, hi) {
		const raid = h.role == 'raider', bomb = h.role == 'bomber', corv = h.role == 'corvette', multi = h.role == 'multirole', gun = h.role == 'gunship', W = (corv ? 0.13 : bomb ? 0.16 : 0.2) + R() * 0.05;
		if (bomb) for (const s of [-1, 1]) hexa(m, [[s * W * 0.6, -0.03, -0.45], [s * W * 0.6, -0.03, 0.2], [s * W * 0.6, 0.03, 0.2], [s * W * 0.6, 0.03, -0.45], [s * 0.48, -0.01, -0.5], [s * 0.48, -0.01, -0.38], [s * 0.48, 0.01, -0.38], [s * 0.48, 0.01, -0.5]], HC.hull);
		if (gun) for (const s of [-1, 1]) block(m, -0.5, 0.42, ends(s * 0.16, 0.08, -0.09, 0.07), ends(s * 0.13, 0.05, -0.05, 0.04), HC.mid);
		block(m, 0.1, 0.5, ends(0, W * 0.8, -0.08, 0.08), ends(0, W * 0.3, -0.03, 0.03), HC.hull);
		block(m, -0.5, 0.1, ends(0, W, -0.1, corv ? 0.13 : 0.1), ends(0, W * 0.8, -0.08, 0.08), HC.mid);
		block(m, 0.08, 0.3, ends(0, 0.06, 0.07, 0.12), ends(0, 0.03, 0.07, 0.09), HC.glass);
		const guns = Math.max(1, (h.hard || [1])[0] + (h.hard[1] || 0));
		for (const s of [-1, 1]) {
			block(m, -0.4, 0.22, ends(s * (W + 0.05), 0.05, -0.06, 0.04), ends(s * (W + 0.05), 0.04, -0.05, 0.03), HC.dark);
			for (let g = 0; g < Math.ceil(guns / 2); g++) block(m, 0.22, 0.38 + g * 0.02, ends(s * (W + 0.03 + g * 0.035), 0.008, -0.02 - g * 0.025, -0.006 - g * 0.025), null, HC.dark);
			if (raid) hexa(m, [[s * 0.05, -0.03, 0.3], [s * 0.15, -0.03, 0.3], [s * 0.15, 0.03, 0.3], [s * 0.05, 0.03, 0.3], [s * 0.12, -0.01, 0.5], [s * 0.14, -0.01, 0.48], [s * 0.14, 0.01, 0.48], [s * 0.12, 0.01, 0.5]], HC.hull);
			if (bomb || multi) hexa(m, [[s * W, -0.01, -0.3], [s * W, -0.01, -0.05], [s * W, 0.01, -0.05], [s * W, 0.01, -0.3], [s * (W + 0.22), -0.006, -0.36], [s * (W + 0.22), -0.006, -0.25], [s * (W + 0.22), 0.006, -0.25], [s * (W + 0.22), 0.006, -0.36]].map((p, i) => [p[0], p[1], p[2]]), HC.hull);
			if (raid && hi) block(m, -0.5, -0.2, ends(s * W * 0.7, 0.01, 0.08, 0.22), ends(s * W * 0.7, 0.008, 0.08, 0.1), HC.dark);
		}
		if (bomb) block(m, -0.25, 0.15, ends(0, W * 0.5, -0.16, -0.09), null, HC.dark);
		if (corv) { for (let i = 0; i < 3; i++) { block(m, -0.3 - i * 0.14 + 0.3, -0.2 - i * 0.14 + 0.3, ends(0, 0.07, 0.13, 0.19), null, HC.dark); block(m, -0.22 - i * 0.14 + 0.3, -0.06 - i * 0.14 + 0.3, ends(0, 0.012, 0.16, 0.175), null, HC.dark) } block(m, -0.45, -0.25, ends(0, 0.08, 0.13, 0.28), ends(0, 0.06, 0.13, 0.22), HC.hull) }
		if (multi) block(m, -0.35, 0.05, ends(0, W * 0.55, -0.17, -0.1), null, HC.mid);
		if (!raid) block(m, -0.48, -0.25, ends(0, 0.01, 0.1, 0.24), ends(0, 0.008, 0.1, 0.12), HC.dark);
		for (const x of [-W * 0.5, W * 0.5]) glow(m, x, 0, W * 0.35, 0.06, -0.501);
	},
	hauler(m, h, R, hi) {
		const cour = h.role == 'courier', arm = h.role == 'armoured trader', salv = h.role == 'salvager';
		const rows = cour ? 1 : Math.max(2, Math.min(5, Math.round(Math.log2(1 + h.cargo / 20)))), wide = h.cargo > 300 ? 2 : 1, tall = h.cargo > 100 ? 2 : 1;
		block(m, 0.28, 0.5, ends(0, 0.11, -0.08, 0.08), ends(0, 0.06, -0.05, 0.04), HC.hull);
		block(m, 0.36, 0.46, ends(0, 0.08, 0.035, 0.07), ends(0, 0.05, 0.02, 0.04), HC.glass);
		block(m, -0.4, 0.28, ends(0, 0.035, -0.035, 0.035), null, HC.dark);
		const len = 0.62 / rows;
		for (let r = 0; r < rows; r++) { const z1 = 0.26 - r * len, z0 = z1 - len * 0.88;
			for (let a = 0; a < wide; a++) for (let b = 0; b < tall; b++) { const x = wide == 1 ? 0 : (a ? 1 : -1) * 0.085, y = tall == 1 ? -0.07 : -0.13 + b * 0.13, c = (r + a + b) % 3 == 0 ? HC.mid : (r + a + b) % 3 == 1 ? HC.hull : HC.dark;
				block(m, z0, z1, ends(x, wide == 1 ? 0.12 : 0.08, y, y + 0.12), null, c) } }
		if (cour) { block(m, -0.36, 0.0, ends(0, 0.13, -0.06, 0.06), ends(0, 0.1, -0.05, 0.05), HC.hull); for (const s of [-1, 1]) hexa(m, [[s * 0.1, -0.01, -0.3], [s * 0.1, -0.01, -0.05], [s * 0.1, 0.01, -0.05], [s * 0.1, 0.01, -0.3], [s * 0.3, -0.005, -0.4], [s * 0.3, -0.005, -0.3], [s * 0.3, 0.005, -0.3], [s * 0.3, 0.005, -0.4]], HC.mid) }
		if (arm) for (const s of [-1, 1]) block(m, -0.38, 0.28, ends(s * (wide == 1 ? 0.14 : 0.18), 0.015, -0.12, 0.1), ends(s * 0.1, 0.012, -0.08, 0.07), HC.dark);
		if (salv) { block(m, 0.1, 0.42, ends(0.13, 0.012, 0.09, 0.11), ends(0.18, 0.01, 0.15, 0.17), HC.dark); for (const s of [-1, 1]) block(m, 0.42, 0.5, ends(0.18 + s * 0.03, 0.008, 0.1, 0.16), null, HC.mid) }
		block(m, -0.5, -0.4, ends(0, 0.14, -0.1, 0.1), ends(0, 0.13, -0.09, 0.09), HC.mid);
		const ne = h.speed > 250 ? 4 : 2; for (let i = 0; i < ne; i++) glow(m, (i - (ne - 1) / 2) * 0.07, 0, 0.025, 0.05, -0.501);
	},
	industrial(m, h, R, hi) {
		const pod = h.role == 'mining pod', tend = h.role == 'repair tender', W = pod ? 0.2 : 0.17, big = h.cargo > 300, hop = !pod && !tend;
		if (pod) { tube(m, 0, 0.0, [0.17, 0.17], [0.17, 0.17], -0.1, 0.25, 10, HC.hull); tube(m, 0, 0.0, [0.17, 0.17], [0.05, 0.05], 0.25, 0.36, 10, HC.glass); tube(m, 0, -0.08, [0.07, 0.07], [0.004, 0.004], 0.3, 0.5, 8, HC.dark);
			block(m, -0.42, -0.1, ends(0, 0.12, -0.1, 0.1), null, HC.mid); for (const s of [-1, 1]) block(m, -0.4, 0.1, ends(s * 0.22, 0.03, -0.12, -0.04), null, HC.dark);
			block(m, -0.5, -0.42, ends(0, 0.1, -0.08, 0.08), null, HC.dark); glow(m, 0, 0, 0.07, 0.05, -0.501); return }
		if (hop) { block(m, -0.35, 0.05, ends(0, W * (big ? 1.25 : 1.05), 0.14, big ? 0.32 : 0.26), ends(0, W * 0.8, 0.14, 0.2), HC.dark);
			for (let i = 0; i < (big ? 3 : 2); i++) block(m, -0.3 + i * 0.12, -0.24 + i * 0.12, ends(0, W * 1.1, big ? 0.32 : 0.26, (big ? 0.32 : 0.26) + 0.015), null, HC.mid) }
		block(m, -0.42, 0.18, ends(0, W, -0.14, 0.14), ends(0, W * 0.9, -0.12, 0.12), HC.mid);
		block(m, 0.18, 0.32, ends(0, W * 0.8, -0.1, 0.12), ends(0, W * 0.5, -0.06, 0.08), HC.hull);
		block(m, 0.2, 0.3, ends(0, W * 0.45, 0.06, 0.13), ends(0, W * 0.3, 0.05, 0.09), HC.glass);
		for (const s of [-1, 1]) {
			block(m, 0.15, 0.36, ends(s * (W + 0.02), 0.025, -0.06, -0.01), ends(s * (W - 0.02), 0.02, -0.05, -0.015), HC.dark);
			if (tend) { block(m, 0.36, 0.5, ends(s * (W - 0.02), 0.02, -0.05, -0.02), ends(s * (W - 0.06), 0.01, -0.03, -0.02), HC.mid); block(m, 0.46, 0.5, ends(s * (W - 0.03), 0.012, -0.08, 0.01), null, HC.dark) }
			else { tube(m, s * (W - 0.02), -0.035, [0.035, 0.035], [0.002, 0.002], 0.36, 0.5, 6, HC.dark); if (big) tube(m, s * (W - 0.02), 0.06, [0.03, 0.03], [0.002, 0.002], 0.36, 0.48, 6, HC.dark) }
			tube(m, s * (W + 0.05), big ? -0.06 : 0.04, [0.04, 0.04], [0.04, 0.04], -0.36, big ? 0.1 : 0.05, 8, HC.hull); if (big) tube(m, s * (W + 0.05), 0.06, [0.035, 0.035], [0.035, 0.035], -0.36, -0.05, 8, HC.mid);
		}
		if (tend && hi) block(m, -0.1, 0.3, ends(0.0, 0.01, 0.14, 0.17), ends(0.0, 0.008, 0.2, 0.23), HC.dark);
		block(m, -0.5, -0.42, ends(0, W * 0.8, -0.1, 0.1), null, HC.dark); for (const x of [-W * 0.45, W * 0.45]) glow(m, x, 0, W * 0.25, 0.06, -0.501);
	},
	explorer(m, h, R, hi, at) {
		const stealth = h.role == 'stealth scout', far = /long-range|deep/.test(h.role), small = h.role == 'scout';
		if (stealth) {
			hexa(m, [[-0.34, -0.02, -0.5], [0.34, -0.02, -0.5], [0.34, 0.02, -0.5], [-0.34, 0.02, -0.5], [-0.01, -0.01, 0.5], [0.01, -0.01, 0.5], [0.01, 0.01, 0.5], [-0.01, 0.01, 0.5]], HC.dark);
			hexa(m, [[-0.14, 0.02, -0.46], [0.14, 0.02, -0.46], [0.08, 0.08, -0.4], [-0.08, 0.08, -0.4], [-0.02, 0.02, 0.3], [0.02, 0.02, 0.3], [0.01, 0.03, 0.28], [-0.01, 0.03, 0.28]], HC.mid);
			block(m, 0.05, 0.22, ends(0, 0.035, 0.03, 0.055), ends(0, 0.01, 0.025, 0.03), HC.glass);
			for (const x of [-0.1, 0.1]) glow(m, x, 0, 0.06, 0.012, -0.501); return;
		}
		const r = small ? 0.08 : far ? 0.07 : 0.085;
		tube(m, 0, 0, [r * 0.3, r * 0.3], [0.004, 0.004], 0.3, 0.5, 8, HC.hull, at);
		tube(m, 0, 0, [r, r], [r * 0.3, r * 0.3], -0.42, 0.3, 8, HC.mid, at);
		block(m, 0.12, 0.3, ends(0, r * 0.5, r * 0.6, r * 1.15), ends(0, r * 0.25, r * 0.5, r * 0.75), HC.glass, at);
		const dish = small ? 0.1 : 0.16 + R() * 0.05;
		block(m, -0.12, 0.0, ends(0, 0.012, r * 0.8, r + 0.09), null, HC.dark, at);
		tube(m, 0, r + 0.09 + 0.01, [dish, 0.012], [dish * 0.55, 0.012], -0.13, -0.11, 10, HC.hull, at);
		const booms = small ? 1 : far ? 3 : 2;
		for (let b = 0; b < booms; b++) for (const s of [-1, 1]) { const z = -0.1 - b * 0.12, sp = 0.17 + b * 0.06 + (far ? 0.03 : 0);
			block(m, z - 0.02, z, ends(s * (r + sp / 2), sp / 2, -0.006, 0.006), null, HC.dark, at);
			block(m, z - 0.06, z + 0.04, ends(s * (r + sp), 0.02, -0.02, 0.02), null, b % 2 ? HC.hull : HC.mid, at);
			if (far && hi) block(m, z - 0.05, z + 0.03, ends(s * (r + sp + 0.08), 0.06, -0.003, 0.003), null, HC.glass, at) }
		block(m, -0.5, -0.42, ends(0, r * 1.1, -r, r), ends(0, r, -r * 0.9, r * 0.9), HC.dark, at); glow(m, 0, 0, r * 0.7, r * 0.6, -0.501, at);
	},
	passenger(m, h, R, hi) {
		const liner = h.role == 'liner', sh = h.role == 'shuttle', r = liner ? 0.1 : sh ? 0.13 : 0.11;
		tube(m, 0, 0, [r, r * 0.95], [0.02, 0.015], 0.28, 0.5, 10, HC.hull);
		tube(m, 0, 0, [r, r * 0.95], [r, r * 0.95], -0.32, 0.28, 10, HC.hull);
		tube(m, 0, 0.01, [r * 0.55, r * 0.5], [r, r * 0.95], -0.5, -0.32, 10, HC.mid);
		for (const s of [-1, 1]) { const decks = liner ? 2 : 1; for (let d = 0; d < decks; d++) block(m, -0.28, 0.24, ends(s * r * 0.985, 0.004, -0.01 + d * 0.045, 0.012 + d * 0.045), null, COL.window) }
		block(m, 0.32, 0.44, ends(0, r * 0.6, r * 0.35, r * 0.8), ends(0, r * 0.3, r * 0.2, r * 0.5), HC.glass);
		const span = sh ? 0.2 : liner ? 0.26 : 0.3;
		for (const s of [-1, 1]) hexa(m, [[s * r * 0.8, -0.04, -0.22], [s * r * 0.8, -0.04, 0.05], [s * r * 0.8, -0.02, 0.05], [s * r * 0.8, -0.02, -0.22], [s * span, -0.05, -0.3], [s * span, -0.05, -0.2], [s * span, -0.04, -0.2], [s * span, -0.04, -0.3]], HC.mid);
		block(m, -0.48, -0.3, ends(0, 0.01, r * 0.6, r + 0.14), ends(0, 0.008, r * 0.8, r + 0.03), HC.mid);
		if (liner) for (const s of [-1, 1]) { tube(m, s * (r + 0.06), -0.03, [0.035, 0.035], [0.035, 0.035], -0.48, -0.25, 8, HC.dark); glow(m, s * (r + 0.06), -0.03, 0.025, 0.025, -0.481) }
		glow(m, 0, 0.01, r * 0.4, r * 0.35, -0.501);
	},
	/* ---- the large ones, in the wedge's frame (u, v in −1..1) ---- */
	warship(m, h, R, hi) {
		const A = warp, guns = (h.hard[2] || 0) + (h.hard[3] || 0) * 2, role = h.role;
		const turret = (z, x, y, big) => { const w = big ? 0.16 : 0.1; block(m, z - 0.05, z, ends(x, w, y, y + (big ? 0.16 : 0.1)), null, HC.dark, A); block(m, z - 0.01, z + (big ? 0.1 : 0.07), ends(x - w * 0.3, 0.02, y + 0.04, y + 0.08), null, HC.dark, A); block(m, z - 0.01, z + (big ? 0.1 : 0.07), ends(x + w * 0.3, 0.02, y + 0.04, y + 0.08), null, HC.dark, A) };
		const bridge = (z, x, y0, y1, w) => { block(m, z, z + 0.16, ends(x, w, y0, y1), ends(x, w * 0.75, y0, y1 - 0.06), HC.hull, A); block(m, z + 0.04, z + 0.12, ends(x, w * 1.02, y1 - 0.14, y1 - 0.08), null, COL.window, A) };
		const engines = n => { for (let i = 0; i < n; i++) glow(m, (i - (n - 1) / 2) * (1.6 / n), -0.45, 0.6 / n, 0.22, -0.501, A) };
		const glows = (xs, ys, w, hgt) => { for (const x of xs) for (const y of ys) glow(m, x, y, w, hgt, -0.501, A) };
		if (role == 'raider') {
			/* two hulls side by side like open jaws, a bridge between them, a shark's dorsal fin */
			for (const sx of [-1, 1]) { block(m, -0.5, 0.5, ends(sx * 0.55, 0.42, -1, 0.2), ends(sx * 0.6, 0.35, -0.9, 0.1), HC.mid, A); block(m, -0.45, 0.3, ends(sx * 0.55, 0.3, 0.2, 0.5), ends(sx * 0.55, 0.22, 0.1, 0.35), HC.hull, A);
				for (let g = 0; g < 3; g++) block(m, 0.05 + g * 0.06, 0.08 + g * 0.06, ends(sx * 0.97, 0.03, -0.6, 0.0), null, HC.dark, A) }
			block(m, -0.4, 0.05, ends(0, 0.2, -0.4, 0.4), null, HC.dark, A);
			hexa(m, [[-0.06, 0.4, -0.42], [0.06, 0.4, -0.42], [0.04, 0.6, -0.42], [-0.04, 0.6, -0.42], [-0.05, 0.4, 0.02], [0.05, 0.4, 0.02], [0.01, 1, -0.24], [-0.01, 1, -0.24]].map(A), HC.hull);
			for (let i = 0; i < Math.min(6, 2 + guns / 4); i++) turret(0.2 - i * 0.12, (i % 2 ? 1 : -1) * 0.55, 0.5, false);
			engines(4); return }
		if (role == 'destroyer') {
			/* a narrow dagger: a tall spine like a blade's back, missile cells down both sides of it, swept fins at the stern */
			block(m, -0.5, 0.5, ends(0, 1, -1, 0.0), ends(0, 0.6, -0.7, -0.2), HC.mid, A);
			block(m, -0.45, 0.25, ends(0, 0.18, 0, 1), ends(0, 0.1, 0, 0.3), HC.hull, A);
			for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) block(m, -0.4 + i * 0.1, -0.33 + i * 0.1, ends(sx * 0.45, 0.2, 0, 0.12), null, i % 2 ? HC.dark : HC.mid, A);
			for (const sx of [-1, 1]) block(m, -0.5, -0.3, ends(sx * 0.85, 0.15, -0.5, -0.1), ends(sx * 0.7, 0.1, -0.4, -0.2), HC.hull, A);
			turret(0.4, 0, 0, true); turret(0.3, 0, 0.1, false); bridge(0.05, 0, 0.3, 0.8, 0.13);
			glows([-0.4, 0.4], [-0.45], 0.28, 0.35); return }
		if (role == 'dreadnought') {
			/* a tall, blunt brick: a city of towers aft, three great turrets rising one behind the other at the bow, sponsons
			   down both flanks, engines in two rows */
			block(m, -0.5, 0.5, ends(0, 1, -1, -0.1), ends(0, 0.95, -1, -0.2), HC.dark, A);
			block(m, -0.5, 0.45, ends(0, 0.9, -0.1, 0.2), ends(0, 0.8, -0.2, 0.1), HC.mid, A);
			for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * 0.36, z0 = -0.48 + Math.floor(i / 3) * 0.15; block(m, z0, z0 + 0.12, ends(x, 0.15, 0.2, 0.45 + R() * 0.4), null, i % 2 ? HC.hull : HC.mid, A) }
			bridge(-0.3, 0, 0.2, 1, 0.24);
			block(m, 0.2, 0.32, ends(0, 0.3, 0.2, 0.4), null, HC.hull, A); block(m, 0.05, 0.17, ends(0, 0.3, 0.2, 0.6), null, HC.hull, A);
			turret(0.44, 0, 0.2, true); turret(0.3, 0, 0.4, true); turret(0.15, 0, 0.6, true); turret(-0.06, 0, 0.2, true);
			for (let j = 0; j < 5; j++) for (const sx of [-1, 1]) block(m, -0.42 + j * 0.17, -0.3 + j * 0.17, ends(sx * 0.95, 0.05, -0.6, -0.15), null, HC.hull, A);
			glows([-0.6, -0.2, 0.2, 0.6], [-0.7, -0.25], 0.14, 0.17); return }
		if (role == 'battleship') {
			/* low and wide: three prows, a central hull and two outriggers joined by cross-spars, each prow with its turrets */
			block(m, -0.5, 0.5, ends(0, 0.32, -1, 0.2), ends(0, 0.2, -0.8, 0.0), HC.mid, A);
			block(m, -0.45, 0.1, ends(0, 0.22, 0.2, 0.5), ends(0, 0.15, 0.2, 0.35), HC.hull, A);
			for (const sx of [-1, 1]) { block(m, -0.45, 0.5, ends(sx * 0.75, 0.25, -0.8, 0.1), ends(sx * 0.8, 0.15, -0.6, -0.05), HC.mid, A); turret(0.35, sx * 0.75, 0.1, false); turret(0.2, sx * 0.75, 0.1, false); turret(-0.1, sx * 0.75, 0.1, false) }
			block(m, -0.35, -0.22, ends(0, 0.9, -0.5, -0.1), null, HC.dark, A); block(m, 0.0, 0.1, ends(0, 0.9, -0.5, -0.15), null, HC.dark, A);
			turret(0.38, 0, 0.2, true); turret(0.25, 0, 0.2, true); bridge(-0.42, 0, 0.5, 1, 0.16);
			glows([-0.75, 0, 0.75], [-0.4], 0.18, 0.3); return }
		if (role == 'battlecruiser') {
			/* three beasts in one: a broad head with a collar like a mane, a body of turrets, a tail boom between two engine pods */
			block(m, 0.15, 0.5, ends(0, 0.8, -0.9, 0.2), ends(0, 0.35, -0.6, 0.0), HC.mid, A);
			block(m, 0.08, 0.16, ends(0, 1, -1, 0.45), null, HC.dark, A);
			block(m, -0.15, 0.08, ends(0, 0.6, -0.9, 0.3), ends(0, 0.65, -0.9, 0.3), HC.mid, A);
			turret(0.04, 0, 0.3, true); turret(-0.1, 0, 0.3, true); for (const sx of [-1, 1]) turret(-0.02, sx * 0.5, 0.3, false);
			bridge(-0.15, 0, 0.3, 0.95, 0.14);
			block(m, -0.5, -0.15, ends(0, 0.18, -0.5, 0.1), null, HC.hull, A);
			for (const sx of [-1, 1]) { block(m, -0.5, -0.2, ends(sx * 0.75, 0.22, -0.7, -0.1), ends(sx * 0.7, 0.15, -0.6, -0.2), HC.mid, A); block(m, -0.42, -0.3, ends(sx * 0.42, 0.3, -0.45, -0.35), null, HC.dark, A) }
			glows([-0.75, 0, 0.75], [-0.4], 0.15, 0.2); return }
		if (role == 'battleship' || role == 'dreadnought') {
			/* broad and stepped: three decks, great turrets on the centreline, a bridge tower aft, sponsons down the sides */
			block(m, -0.5, 0.5, ends(0, 0.98, -1, -0.2), ends(0, 0.9, -1, -0.3), HC.dark, A);
			block(m, -0.5, 0.42, ends(0, 0.85, -0.2, 0.25), ends(0, 0.7, -0.3, 0.15), HC.mid, A);
			block(m, -0.5, 0.15, ends(0, 0.6, 0.25, 0.55), ends(0, 0.45, 0.15, 0.4), HC.hull, A);
			const n = role == 'dreadnought' ? 5 : 4; for (let i = 0; i < n; i++) turret(0.35 - i * 0.14, 0, i < 2 ? 0.25 : 0.55, true);
			bridge(-0.46, 0, 0.55, 1, role == 'dreadnought' ? 0.3 : 0.22); if (role == 'dreadnought') bridge(-0.3, 0, 0.55, 0.85, 0.14);
			for (let j = 0; j < 3; j++) for (const sx of [-1, 1]) block(m, -0.45 + j * 0.25, -0.3 + j * 0.25, ends(sx * 0.88, 0.1, -0.5, 0.0), null, HC.dark, A);
			engines(role == 'dreadnought' ? 6 : 5); return }
		if (role == 'patrol cruiser') {
			/* long and lean: a narrow hull with a raised spine and a forward hammerhead */
			block(m, -0.5, 0.5, ends(0, 0.55, -1, 0.0), ends(0, 0.4, -0.8, -0.2), HC.mid, A);
			block(m, -0.5, 0.25, ends(0, 0.3, 0.0, 0.45), ends(0, 0.2, -0.2, 0.25), HC.hull, A);
			block(m, 0.2, 0.32, ends(0, 0.95, -0.6, 0.1), ends(0, 0.9, -0.6, 0.1), HC.dark, A);
			for (const sx of [-1, 1]) block(m, -0.5, -0.1, ends(sx * 0.7, 0.25, -0.8, -0.1), ends(sx * 0.65, 0.2, -0.7, -0.2), HC.hull, A);
			const n = role == 'battlecruiser' ? 4 : 2; for (let i = 0; i < n; i++) turret(0.1 - i * 0.13, 0, 0.45, role == 'battlecruiser');
			bridge(-0.45, 0, 0.45, 0.95, 0.18); engines(role == 'battlecruiser' ? 5 : 3); return }
		/* a frigate: compact, a single deck, a tall bridge, guns either side */
		block(m, -0.5, 0.5, ends(0, 0.8, -1, 0.1), ends(0, 0.6, -0.9, 0.0), HC.mid, A);
		block(m, -0.5, 0.1, ends(0, 0.55, 0.1, 0.4), ends(0, 0.4, 0.0, 0.3), HC.hull, A);
		for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) turret(0.15 - i * 0.15, sx * 0.55, 0.1, false);
		bridge(-0.35 + R() * 0.1, 0, 0.4, 1, 0.2); engines(3);
	},
	freighter(m, h, R, hi) {
		const A = warp, tank = h.role == 'fuel tanker', ref = h.role == 'mining refinery';
		block(m, 0.25, 0.5, ends(0, 0.55, -0.9, 0.1), ends(0, 0.4, -0.7, -0.1), HC.hull, A);
		block(m, -0.5, 0.25, ends(0, 0.22, -0.95, -0.55), null, HC.dark, A);
		block(m, -0.5, -0.4, ends(0, 0.4, -0.55, 0.95), ends(0, 0.35, -0.5, 0.9), HC.mid, A);
		block(m, -0.48, -0.42, ends(0, 0.41, 0.7, 0.8), null, COL.window, A);
		const rows = 5;
		for (let r = 0; r < rows; r++) { const z1 = 0.22 - r * (0.6 / rows), z0 = z1 - 0.6 / rows * 0.78;
			if (tank) for (const s of [-1, 1]) tube(m, s * 0.48, -0.1, [0.42, 0.75], [0.42, 0.75], z0, z1, 10, r % 2 ? HC.hull : HC.mid, A);
			else if (ref) { block(m, z0, z1, ends(0, 0.85, -0.55, 0.2), null, HC.mid, A); if (r % 2 == 0) for (const s of [-1, 1]) block(m, z0 + 0.01, z1 - 0.01, ends(s * 0.45, 0.18, 0.2, 0.95), null, HC.dark, A) }
			else { const cols = h.size == 'XL' ? 4 : 3, lay = 2 + (r % 2 == 0 && h.size == 'XL' ? 1 : 0); for (let c = 0; c < cols; c++) for (let l = 0; l < lay; l++) block(m, z0, z1, ends(-0.78 + c * (1.56 / (cols - 1)), 0.2, -0.55 + l * 0.48, -0.12 + l * 0.48), null, (r + c + l) % 3 == 0 ? HC.mid : (r + c + l) % 3 == 1 ? HC.hull : HC.dark, A) } }
		for (let i = 0; i < 4; i++) glow(m, (i - 1.5) * 0.4, -0.3, 0.14, 0.3, -0.501, A);
	},
	/* (0.9.97; the owner, 2026-12-23: "overhaul the models and artwork for carriers and construction ships") a fleet carrier:
	   a flight deck the hull's whole length and width, pads painted on it, lit along both edges and by a line of dashes; a
	   hangar deck under it, its bays open and lit along both sides and at the bow; a stepped island to starboard with its
	   bridge and mast, flight control to port; fuel tanks under the keel; six engines in two rows */
	carrier(m, h, R, hi) {
		const A = warp, deck = [0.62, 0.64, 0.68, 0], pad = [0.2, 0.21, 0.24, 0], D0 = -0.1, D1 = 0;   /* (the flight deck's underside and top) */
		/* the hull, its keel and the tanks under it */
		block(m, -0.46, 0.5, ends(0, 0.6, -0.8, -0.38), ends(0, 0.34, -0.62, -0.38), HC.mid, A);
		block(m, -0.4, 0.3, ends(0, 0.2, -1, -0.8), ends(0, 0.1, -0.9, -0.62), HC.dark, A);
		for (const s of [-1, 1]) tube(m, s * 0.42, -0.88, [0.13, 0.11], [0.1, 0.09], -0.34, 0.12, hi ? 8 : 6, HC.hull, A, HC.dark);
		/* the hangar deck: dark, its bays lit */
		block(m, -0.46, 0.5, ends(0, 0.9, -0.38, D0), ends(0, 0.9, -0.38, D0), HC.dark, A);
		for (const s of [-1, 1]) for (let i = 0; i < (hi ? 7 : 4); i++) { const z = -0.36 + i * (hi ? 0.115 : 0.2); block(m, z, z + (hi ? 0.075 : 0.13), ends(s * 0.905, 0.01, -0.33, D0 - 0.04), null, COL.window, A) }
		block(m, 0.495, 0.503, ends(0, 0.62, -0.33, D0 - 0.03), null, COL.window, A);
		/* the flight deck */
		block(m, -0.5, 0.5, ends(0, 0.99, D0, D1), ends(0, 0.99, D0, D1), deck, A);
		for (const s of [-1, 1]) block(m, -0.48, 0.48, ends(s * 0.95, 0.012, D1, D1 + 0.012), null, COL.window, A);
		if (hi) {
			for (let i = 0; i < 8; i++) block(m, -0.44 + i * 0.118, -0.4 + i * 0.118, ends(-0.12, 0.022, D1, D1 + 0.01), null, COL.light, A);
			/* four pads down the port side, a bar of light fore and aft of each */
			for (let i = 0; i < 4; i++) { const z = -0.3 + i * 0.19;
				block(m, z, z + 0.12, ends(-0.55, 0.26, D1, D1 + 0.008), null, pad, A);
				for (const e of [z - 0.004, z + 0.12]) block(m, e, e + 0.004, ends(-0.55, 0.26, D1, D1 + 0.014), null, COL.light, A) }
		}
		/* the island: stepped, its bridge's windows all round, a mast and its lamp; flight control across the deck */
		block(m, -0.36, -0.02, ends(0.7, 0.22, D1, 0.42), ends(0.7, 0.18, D1, 0.38), HC.hull, A);
		block(m, -0.31, -0.09, ends(0.7, 0.16, 0.42, 0.74), ends(0.7, 0.13, 0.38, 0.68), HC.mid, A);
		block(m, -0.315, -0.085, ends(0.7, 0.166, 0.52, 0.66), ends(0.7, 0.136, 0.48, 0.6), COL.window, A);
		block(m, -0.25, -0.215, ends(0.7, 0.03, 0.74, 1), null, HC.dark, A);
		block(m, -0.256, -0.209, ends(0.7, 0.05, 0.95, 1), null, COL.light, A);
		if (hi) { block(m, -0.18, -0.13, ends(0.7, 0.1, 0.68, 0.82), ends(0.7, 0.03, 0.72, 0.76), HC.hull, A);
			block(m, 0.1, 0.2, ends(0.78, 0.12, D1, 0.3), ends(0.78, 0.1, D1, 0.26), HC.hull, A); block(m, 0.105, 0.195, ends(0.78, 0.126, 0.14, 0.24), null, COL.window, A) }
		/* the engines */
		block(m, -0.5, -0.46, ends(0, 0.72, -0.8, -0.12), ends(0, 0.6, -0.8, -0.1), HC.dark, A);
		for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) glow(m, (i - 1) * 0.42, -0.62 + r * 0.32, 0.15, 0.12, -0.501, A);
	},
	colony(m, h, R, hi) {
		const A = warp;
		block(m, -0.5, 0.5, ends(0, 0.25, -0.35, 0.25), ends(0, 0.25, -0.35, 0.25), HC.mid, A);
		block(m, 0.3, 0.5, ends(0, 0.7, -0.9, 0.5), ends(0, 0.7, -0.9, 0.5), HC.hull, A);
		block(m, 0.36, 0.46, ends(0, 0.6, 0.3, 0.45), null, COL.window, A);
		const seg = 10, z0 = -0.36, z1 = -0.18;
		for (let i = 0; i < seg; i++) { const a0 = i / seg * 2 * Math.PI, a1 = (i + 1) / seg * 2 * Math.PI, P = (a, r, z) => [Math.cos(a) * r, Math.sin(a) * r * 0.95, z];
			hexa(m, [P(a0, 0.98, z0), P(a1, 0.98, z0), P(a1, 0.78, z0), P(a0, 0.78, z0), P(a0, 0.98, z1), P(a1, 0.98, z1), P(a1, 0.78, z1), P(a0, 0.78, z1)].map(A), i % 2 ? HC.hull : COL.window);
			if (i % 2 == 0) block(m, -0.29, -0.25, ends(Math.cos(a0 + 0.3) * 0.5, 0.04, Math.sin(a0 + 0.3) * 0.5 - 0.04, Math.sin(a0 + 0.3) * 0.5 + 0.04), null, HC.dark, A) }
		for (let r = 0; r < 4; r++) for (const s of [-1, 1]) tube(m, s * 0.45, -0.1, [0.2, 0.35], [0.2, 0.35], 0.22 - r * 0.11, 0.3 - r * 0.11, 8, r % 2 ? HC.hull : HC.mid, A);
		for (let i = 0; i < 3; i++) glow(m, (i - 1) * 0.4, -0.2, 0.14, 0.3, -0.501, A);
	},
	precursor(m, h, R, hi, at) {
		const A = at;
		const fat = /freighter/.test(h.role) ? 1.5 : /warship/.test(h.role) ? 1.15 : /scout/.test(h.role) ? 0.75 : 1, segs = 3 + Math.floor(R() * 3), rise = (R() - 0.3) * 0.25, mid = 0.1 + R() * 0.2;
		tube(m, 0, 0, [0.45 * fat, 0.5 * fat], [0.01, 0.01], mid, 0.5, 8, HC.hull, A);
		tube(m, 0, 0, [0.5 * fat, 0.55 * fat], [0.45 * fat, 0.5 * fat], -0.35, mid, 8, HC.mid, A);
		tube(m, 0, 0, [0.25, 0.3], [0.5 * fat, 0.55 * fat], -0.5, -0.35, 8, HC.dark, A);
		if (/hunter/.test(h.role)) for (const s of [-1, 1]) { block(m, mid, 0.42, ends(s * 0.3, 0.05, -0.12, 0.05), ends(s * 0.45, 0.03, -0.08, 0.0), HC.hull, A); block(m, 0.42, 0.5, ends(s * 0.45, 0.03, -0.08, 0.0), ends(s * 0.25, 0.01, -0.05, -0.02), HC.vein, A) }
		if (/warship/.test(h.role)) for (let i = 0; i < 5; i++) block(m, -0.3 + i * 0.12, -0.24 + i * 0.12, ends(0, 0.04, 0.45, 0.95 - i * 0.08), ends(0, 0.02, 0.45, 0.55), i % 2 ? HC.vein : HC.dark, A);
		if (/freighter/.test(h.role)) for (let i = 0; i < 5; i++) tube(m, 0, -0.05, [0.85, 0.75], [0.85, 0.75], -0.3 + i * 0.12, -0.24 + i * 0.12, 10, i % 2 ? HC.mid : HC.dark, A);
		for (const s of [-1, 1]) { let p = [s * 0.4 * fat, 0, 0.15];
			for (let i = 0; i < segs; i++) { const q = [s * Math.min(0.98, 0.5 * fat + (i + 1) * (0.5 / segs)), -0.05 + (i + 1) * rise, 0.1 - (i + 1) * (0.55 / segs)];
				block(m, q[2] - 0.06, p[2], ends(q[0], 0.05, q[1] - 0.04, q[1] + 0.02), ends(p[0], 0.04, p[1] - 0.03, p[1] + 0.02), i % 2 ? HC.hull : HC.mid, A);
				block(m, q[2] - 0.04, p[2] - 0.02, ends(q[0], 0.02, q[1] + 0.02, q[1] + 0.035), null, HC.vein, A); p = q } }
		block(m, -0.2, 0.35, ends(0, 0.04, 0.5, 0.62), ends(0, 0.02, 0.45, 0.5), HC.vein, A);
		glow(m, 0, 0, 0.18, 0.2, -0.501, A);
	}
};
/* (0.9.57) a hull of its own shape takes its skin as plating, not as pieces of the old wedge's painting (which put the
   wedge's top down every hull, and its cockpit and number on every face that looked ahead or astern): the skin's light
   plating repeated over its tops and sides and its dark plating under it (skinuv.js plates; tools/rifthelm-skins
   makes them from each skin's own plain hull plating), at a size of its own in metres, its panels running along the
   ship; the shader (render.js) repeats the plating within its place on the atlas. Its engines take the skin's engine
   art, as the wedge's did (the wedge's own engine's corners on the atlas, so the art stands the same way up), and its
   glass and anything else that shines keeps its own colour.
   In the skin coordinates (t): a light plate's corner as (2 + u, v), a dark one's as (-2 - u, v), u and v counted in
   plates from the hull's own corner; -1 for none; anything else a place on the atlas. */
let ENGINE_UV;
function engineUV() {
	if (ENGINE_UV !== undefined) return ENGINE_UV;
	const U = UVT(), w = U && U.ship ? ship(10, 'high') : null; ENGINE_UV = null; if (!w || !w.t) return null;
	for (let i = 0; i < w.p.length / 9; i++) { const k = i * 12; if (w.c[k + 3] >= 0.99 && Math.abs(w.c[k] - COL.engine[0]) < 1e-6) {
		/* the wedge's first engine: its quad (a, b, c, d) made as (a, b, c) then (a, c, d) */
		const t = w.t; ENGINE_UV = [[t[i * 6], t[i * 6 + 1]], [t[i * 6 + 2], t[i * 6 + 3]], [t[i * 6 + 4], t[i * 6 + 5]], [t[(i + 1) * 6 + 4], t[(i + 1) * 6 + 5]]]; break } }
	return ENGINE_UV;
}
const plateSize = L => L <= 100 ? 0.16 * L : 16 * Math.sqrt(L / 100);
function plate(m, length, lo, hi) {
	const n = m.p.length / 9, t = new Array(n * 6).fill(-1), T = plateSize(length), E = engineUV(), dark = HC.dark;
	for (let i = 0; i < n; i++) {
		const k = i * 12, a = m.c[k + 3], V = [0, 1, 2].map(j => [m.p[i * 9 + j * 3], m.p[i * 9 + j * 3 + 1], m.p[i * 9 + j * 3 + 2]]);
		if (a >= 0.99 && Math.abs(m.c[k] - COL.engine[0]) < 1e-6 && E && i + 1 < n) {
			/* glow(): (P2, P1, P0) then (P3, P2, P0), P0 its bottom left as seen from astern, round to P3 its top left: the
			   wedge's engine (a, b, c, d) the same way round */
			const Q = [E[2], E[1], E[0]]; for (let j = 0; j < 6; j++) t[i * 6 + j] = Q[j >> 1][j & 1];
			const Q2 = [E[3], E[2], E[0]]; for (let j = 0; j < 3; j++) { t[(i + 1) * 6 + j * 2] = Q2[j][0]; t[(i + 1) * 6 + j * 2 + 1] = Q2[j][1] }
			i++; continue }
		if (a > 0) continue;   /* glass, a Precursor's veins: their own colours */
		const e1 = V[1].map((v, j) => v - V[0][j]), e2 = V[2].map((v, j) => v - V[0][j]), N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], nl = Math.hypot(...N) || 1;
		const f = [0, 1, 2].reduce((b, j) => Math.abs(N[j]) > Math.abs(N[b]) ? j : b, 0);
		const under = N[1] / nl < -0.35 || (Math.abs(m.c[k] - dark[0]) < 1e-6 && Math.abs(m.c[k + 1] - dark[1]) < 1e-6);
		for (let j = 0; j < 3; j++) { const v = V[j];
			/* along the ship (z) where the face allows, so the panels' seams run nose to stern; up the face down the plate */
			const u = f == 2 ? (v[0] - lo[0]) / T : (v[2] - lo[2]) / T, w = f == 1 ? (v[0] - lo[0]) / T : (hi[1] - v[1]) / T;
			t[i * 6 + j * 2] = under ? -2 - u : 2 + u; t[i * 6 + j * 2 + 1] = w }
	}
	m.t = t; return m;
}
/* (0.9.60) a paint's insignia (docs/plan-rifthelm-paint.md, Part 2): once on each side near the bow and once on top,
   each a square on the largest face there that looks straight out that way (as big as the face's widest circle
   allows, at most a sixth of the hull's length), stood just off it; seen from outside it reads the right way round
   and, on top, with its head toward the nose. Its skin coordinates are 1000 + u, v over the paint's insignia (u
   across, v down it): the shader draws it from the ship's paint, its clear parts let through, and not at all on a
   ship with no paint. The sides are the same both ways, the starboard's face mirrored to port. */
function insignia(m, length) {
	const n = m.p.length / 9, L = length, best = {side: null, top: null};
	for (let i = 0; i < n; i++) { if (m.c[i * 12 + 3] > 0) continue;
		const A = [m.p[i * 9], m.p[i * 9 + 1], m.p[i * 9 + 2]], B = [m.p[i * 9 + 3], m.p[i * 9 + 4], m.p[i * 9 + 5]], C = [m.p[i * 9 + 6], m.p[i * 9 + 7], m.p[i * 9 + 8]];
		const u = B.map((v, j) => v - A[j]), w = C.map((v, j) => v - A[j]), N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], nl = Math.hypot(...N); if (nl < 1e-9) continue;
		const a = Math.hypot(...C.map((v, j) => v - B[j])), b = Math.hypot(...w), c = Math.hypot(...u), per = a + b + c, r = nl / per;   /* (the widest circle in it) */
		const I = [0, 1, 2].map(j => (a * A[j] + b * B[j] + c * C[j]) / per), k = N.map(v => v / nl);
		if (k[0] > 0.85 && I[2] > -0.15 * L && (!best.side || r > best.side.r)) best.side = {r, I};
		if (k[1] > 0.85 && I[2] > -0.3 * L && I[2] < 0.35 * L && Math.abs(I[0]) < 0.05 * L && (!best.top || r > best.top.r)) best.top = {r, I} }
	const off = 0.0025 * L, put = (I, right, up, out, h) => {
		const c = I.map((v, j) => v + out[j] * off), P = (x, y) => c.map((v, j) => v + right[j] * x * h + up[j] * y * h);
		const col = [0.5, 0.5, 0.5, 0], i0 = m.p.length / 9;
		m.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), col);
		const T = [[1000, 1], [1001, 1], [1001, 0], [1000, 1], [1001, 0], [1000, 0]];   /* (quad: a, b, c then a, c, d) */
		if (!m.t) m.t = new Array(i0 * 6).fill(-1);
		for (const q of T) m.t.push(q[0], q[1]) };
	const fit = r => Math.min(r * 0.85, L / 12);
	if (best.side && fit(best.side.r) > 0.012 * L) { const h = fit(best.side.r), I = best.side.I;
		put(I, [0, 0, -1], [0, 1, 0], [1, 0, 0], h); put([-I[0], I[1], I[2]], [0, 0, 1], [0, 1, 0], [-1, 0, 0], h) }
	if (best.top && fit(best.top.r) > 0.012 * L) put([0, best.top.I[1], best.top.I[2]], [-1, 0, 0], [0, 0, 1], [0, 1, 0], fit(best.top.r));
	return m;
}
/* (0.9.57) a hull's livery (render.js): its field on its outer parts, as the wedge's was on its wings' outer halves, and
   its second colour in a band across its stern. Measured on this hull: the outer edge followed from its own width near
   the nose and near the stern, drawn in until about half of it takes the field, and the band where its stern has the
   most to show (widened until it shows on a twentieth of the hull). [the width at the nose, at the stern (as shares of half its length), the band's two ends (as shares of
   half its length from the middle)]; the wedge's own: [0, 0.72, -0.82, -0.74] */
function liveryFit(m, length) {
	const Lh = length / 2, S = [];
	for (let i = 0; i < m.p.length / 9; i++) { if (m.c[i * 12 + 3] > 0) continue;
		const V = [0, 1, 2].map(j => [m.p[i * 9 + j * 3], m.p[i * 9 + j * 3 + 1], m.p[i * 9 + j * 3 + 2]]), e1 = V[1].map((v, j) => v - V[0][j]), e2 = V[2].map((v, j) => v - V[0][j]);
		/* its area measured at the middles of 36 equal small triangles (not at its corners and edges, which bunch up where
		   blocks end) */
		const A = Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]) / 2 / 36;
		for (let a = 0; a < 6; a++) for (let b = 0; a + b < 6; b++) for (const up of [0, 1]) { if (up && a + b == 5) continue; const w0 = (a + (up ? 2 : 1) / 3) / 6, w1 = (b + (up ? 2 : 1) / 3) / 6, q = [0, 1, 2].map(j => V[0][j] + e1[j] * w0 + e2[j] * w1); S.push([Math.abs(q[0]) / Lh, q[2] / Lh, A]) } }
	let wn = 0.02, ws = 0.02; for (const [x, z] of S) { if (z > 0.3) wn = Math.max(wn, x); if (z < -0.3) ws = Math.max(ws, x) }
	/* the band: where the stern (from 0.55 of the way back) has the most of the hull, 0.08 wide as the wedge's was, or
	   wider (to 0.2) until it shows on a twentieth of it at least */
	const all = S.reduce((a, q) => a + q[2], 0); let band = [-0.82, -0.74];
	for (let bw = 0.08; bw <= 0.2001; bw += 0.02) { let most = -1; for (let b0 = -0.95; b0 + bw <= -0.5; b0 += 0.01) { let a = 0; for (const [, z, A] of S) if (z > b0 && z < b0 + bw) a += A; if (a > most + 1e-12) { most = a; band = [b0, b0 + bw] } } if (most >= all * 0.05) break }
	const share = k => { let f = 0; for (const [x, z, A] of S) { if (z > band[0] && z < band[1]) continue; const w = Math.max(k * (wn * (1 + z) / 2 + ws * (1 - z) / 2), 0.001); if (z <= band[0] || x / w > 0.5) f += A } return f / all };
	let a = 0.05, b = 4; for (let it = 0; it < 30; it++) { const k = (a + b) / 2; if (share(k) > 0.5) a = k; else b = k }
	const k = (a + b) / 2; return [+(k * wn).toFixed(4), +(k * ws).toFixed(4), +band[0].toFixed(3), +band[1].toFixed(3)];
}
/* (0.9.57) a point on a hull of its own shape: the nearest point of its surface to p (none of its lit parts), stood
   off it by a little along that face. A ship's weapon mounts (combat.js mounts) come to rest on its own hull so */
const HULL_SURF = new Map();
function onHull(h, length, pts) {
	const key = (h.id || h.name) + ':' + length; let F = HULL_SURF.get(key);
	if (!F) { const m = ship(length, 'high', h); F = [];
		for (let i = 0; i < m.p.length / 9; i++) { if (m.c[i * 12 + 3] > 0) continue; const V = [0, 1, 2].map(j => [m.p[i * 9 + j * 3], m.p[i * 9 + j * 3 + 1], m.p[i * 9 + j * 3 + 2]]);
			const e1 = V[1].map((v, j) => v - V[0][j]), e2 = V[2].map((v, j) => v - V[0][j]), N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], nl = Math.hypot(...N);
			if (nl > 1e-9) F.push([V, N.map(x => x / nl)]) }
		if (HULL_SURF.size > 200) HULL_SURF.clear(); HULL_SURF.set(key, F) }
	const off = length * 0.002;
	return pts.map(p => { if (!p) return p; let best = null;
		for (const [V, N] of F) { const q = nearestOnTri(p, V[0], V[1], V[2]), d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (!best || d < best[0]) best = [d, q, N] }
		if (!best) return p; const q = best[1].map((v, j) => v + best[2][j] * off); if (p[0] == 0) q[0] = 0; return q });   /* (a hull is the same both sides: one on its middle stays there) */
}
function nearestOnTri(p, a, b, c) {   /* (Ericson, Real-Time Collision Detection, 5.1.5) */
	const sub = (x, y) => [x[0] - y[0], x[1] - y[1], x[2] - y[2]], dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2], at = (o, d, s) => [o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s];
	const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return a;
	const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return b;
	const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(a, ab, d1 / (d1 - d3));
	const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return c;
	const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(a, ac, d2 / (d2 - d6));
	const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return at(b, sub(c, b), (d4 - d3) / ((d4 - d3) + (d5 - d6)));
	const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; return [a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w];
}
/* the small and medium Precursor hulls aren't bound to an outline: their frame is a plain box */
const looseFrame = p => [p[0] * 0.33 * 0.9, p[1] * 0.12, p[2]];
function hullMesh(h, length, quality) {
	const fam = familyOf(h), R = seedOf(h.id || h.name || 'x'), hi = quality != 'low', m = new Mesh(), big = length >= HS.BIG;
	if (big) { const bf = HS.bigFamily(h); OUT = HS.outlineOf(h, length) || HS.OUTLINE[bf];
		/* (0.9.57) the big explorer's own model is fitted to its outline by its own extents (it had been by fixed ones,
		   which squashed its booms and its dish flat against the outline: 120 triangles of no size) */
		if (bf == 'explorer') { const raw = new Mesh(); HULLS.explorer(raw, h, seedOf(h.id || h.name || 'x'), hi, p => p); let xm = 1e-6, y0 = 1e9, y1 = -1e9;
			for (let i = 0; i < raw.p.length; i += 3) { xm = Math.max(xm, Math.abs(raw.p[i])); y0 = Math.min(y0, raw.p[i + 1]); y1 = Math.max(y1, raw.p[i + 1]) }
			const ym = (y0 + y1) / 2, yh = Math.max(1e-6, (y1 - y0) / 2); HULLS.explorer(m, h, R, hi, p => warp([p[0] / xm, (p[1] - ym) / yh, p[2]])) }
		else if (bf == 'precursor') HULLS.precursor(m, h, R, hi, warp);
		else HULLS[bf](m, h, R, hi);
		OUT = null }
	else if (fam == 'precursor') HULLS.precursor(m, h, R, hi, looseFrame);
	else HULLS[['warship', 'freighter', 'carrier', 'colony'].includes(fam) ? (fam == 'freighter' ? 'hauler' : 'gunship') : fam](m, h, R, hi);
	for (let i = 0; i < m.p.length; i++) m.p[i] *= length;
	let lo = [1e9, 1e9, 1e9], hiB = [-1e9, -1e9, -1e9];
	for (let i = 0; i < m.p.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], m.p[i + k]); hiB[k] = Math.max(hiB[k], m.p[i + k]) }
	plate(m, length, lo, hiB);
	m.livery = liveryFit(m, length);
	insignia(m, length);
	/* the running lights: port and starboard at its widest, a strobe at its top, two comms at its stern's top */
	let port = null, stb = null, top = null;
	for (let i = 0; i < m.p.length; i += 3) { const v = [m.p[i], m.p[i + 1], m.p[i + 2]]; if (!port || v[0] < port[0]) port = v; if (!stb || v[0] > stb[0]) stb = v; if (!top || v[1] > top[1]) top = v }
	const stern = [], L = length / 2; for (let i = 0; i < m.p.length; i += 3) if (m.p[i + 2] < -L * 0.6) stern.push([m.p[i], m.p[i + 1], m.p[i + 2]]);
	const sTop = stern.sort((a, b) => b[1] - a[1])[0] || top, cx = Math.max(Math.abs(sTop[0]), length * 0.02);
	m.lamps = {port, starboard: stb, top, comms: [[-cx, sTop[1], sTop[2]], [cx, sTop[1], sTop[2]]]};
	m.family = big ? HS.bigFamily(h) : fam;
	return m;
}

/* ---- ships: always drawn in full at the player's graphics setting, whatever the distance. A wedge, nose on +z,
   scaled to its length; high quality adds fins and intakes ---- */
function ship(length, quality, spec) {
	if (spec && spec.role && HS) return hullMesh(spec, length, quality);   /* (0.9.55) a ship of its own shape */
	const L = length / 2, W = length * 0.36, H = length * 0.14, m = new Mesh(), hull = [0.78, 0.8, 0.84, 0], dark = [0.3, 0.32, 0.36, 0];
	const nose = [0, 0, L], tl = [-W, H * 0.2, -L], tr = [W, H * 0.2, -L], top = [0, H, -L * 0.55], bl = [-W * 0.7, -H, -L], br = [W * 0.7, -H, -L];
	m.tri(nose, tr, top, hull).tri(nose, top, tl, hull).tri(nose, br, tr, dark).tri(nose, tl, bl, dark).tri(nose, bl, br, dark);
	m.tri(tl, top, tr, dark).tri(tl, tr, br, dark).tri(tl, br, bl, dark);
	/* canopy and engines */
	const cz = L * 0.25;
	m.tri([0, H * 0.75, cz - L * 0.3], [-W * 0.18, H * 0.45, cz - L * 0.55], [W * 0.18, H * 0.45, cz - L * 0.55], [0.3, 0.55, 0.75, 0.3]);
	m.quad([-W * 0.55, -H * 0.5, -L - 0.05], [-W * 0.2, -H * 0.5, -L - 0.05], [-W * 0.2, H * 0.1, -L - 0.05], [-W * 0.55, H * 0.1, -L - 0.05], COL.engine);
	m.quad([W * 0.2, -H * 0.5, -L - 0.05], [W * 0.55, -H * 0.5, -L - 0.05], [W * 0.55, H * 0.1, -L - 0.05], [W * 0.2, H * 0.1, -L - 0.05], COL.engine);
	if (quality != 'low') {
		for (const sx of [-1, 1]) {
			m.tri([sx * W * 0.62, H * 0.15, -L * 0.95], [sx * W * 0.62, H * 0.95, -L * 0.98], [sx * W * 0.62, H * 0.15, -L * 0.45], hull);
			m.tri([sx * W * 0.62, H * 0.15, -L * 0.45], [sx * W * 0.62, H * 0.95, -L * 0.98], [sx * W * 0.62, H * 0.15, -L * 0.95], dark);
			m.add(box([sx * W * 0.42, -H * 0.55, -L * 0.25], [W * 0.08, H * 0.18, L * 0.35], dark));
		}
	}
	return skin(m, 'ship');
}

/* (0.9.97; the owner, 2026-12-23) a construction ship, the one that takes station over a colony's site: it had been the
   old plain wedge. A spine of truss from its engines to its bridge; amidships two six-sided assembly rings in hazard
   yellow, joined by beams and braced to the spine, a floodlight at each corner; four crane booms reaching forward from
   the front ring to a hull plate they hold between them; containers of building stock stacked round the spine aft,
   fuel tanks beside them, and radiators either side of the engines. Nose on +z, `length` long. */
/* (the owner, 2026-12-25: plan-rifthelm-drydock-sectors.md, Part 9) "Player-owned carriers and construction ships will be able to
   dock large or XL ships on their main pads, with auxiliary pad access for Medium ships and below."
   Where their pads are, in the ship's own frame (x to starboard, y up, z to the bow), in lengths of the ship: a main pad is a
   berth, x and z its middle, hw and hl its half width and half length, the hull lying along it; an auxiliary pad a ring of radius
   r. y: the deck there. A constructor ship's main pad is a mooring alongside (open: held from either side of its plane).
   The mains come first: their numbers are the controller's (traffic.js DECK_PADS). */
const DECK = {
	/* (the owner, 2026-12-26: "the carrier should also have the pads on both sides, not just the top ... This should allow the carrier
	   to keep its 2 XL (able to dock L and XL ships) pads while having 8 M (able to dock M, S, and XS ships) pads") one main pad and
	   four auxiliary pads on each face: side 1 the upper face, -1 the lower, where "up" for a ship setting down is the carrier's down.
	   half: its half width, for a ship getting out from between its faces */
	carrier: {length: 1800, half: 0.185, pads: [
		/* (the owner, 2026-12-26, later: "Have the Medium landing pads lined-up along the pontoons on the sides ... Move the large pads
		   back so that they are directly in front of the bridge (top-side) and the comms array (bottom-side)") the main pad aft on the
		   lattice, its after end at the bridge; the auxiliary pads in a line on each pontoon, two to a pontoon on each face */
		{n: 1, kind: 'main', side: 1, x: 0, y: 0.04, z: -0.215, hw: 0.075, hl: 0.225}, {n: 2, kind: 'main', side: -1, x: 0, y: -0.04, z: -0.215, hw: 0.075, hl: 0.225},
		...[1, -1].flatMap((side, k) => [[-0.15, -0.32], [-0.15, -0.12], [0.15, -0.32], [0.15, -0.12]].map(([x, z], i) => ({n: 3 + k * 4 + i, kind: 'aux', side, x, y: side * 0.04, z, r: 0.032})))]},
	constructor: {length: 600, half: 0.27, pads: [
		{n: 1, kind: 'main', x: -0.62, y: 0, z: 0, hw: 0.3, hl: 0.75, open: true},
		{n: 2, kind: 'aux', x: -0.1, y: 0.069, z: -0.26, r: 0.075}, {n: 3, kind: 'aux', x: 0.1, y: 0.069, z: -0.26, r: 0.075}]}};
function constructorShip(length, quality) {
	const hi = quality != 'low', m = new Mesh(), Y = [0.86, 0.62, 0.12, 0], R = seedOf('constructor');
	const stock = [[0.58, 0.3, 0.16, 0], [0.26, 0.36, 0.5, 0], [0.7, 0.7, 0.66, 0], [0.32, 0.42, 0.3, 0]];
	/* the spine and its ribs */
	block(m, -0.42, 0.37, ends(0, 0.016, -0.016, 0.016), null, COL.truss);
	if (hi) for (let i = 0; i < 12; i++) { const z = -0.4 + i * 0.065; block(m, z, z + 0.008, ends(0, 0.03, -0.03, 0.03), null, HC.dark) }
	/* the bridge: a tapered head, its windows in a band, a dorsal sensor */
	block(m, 0.36, 0.5, ends(0, 0.05, -0.04, 0.05), ends(0, 0.022, -0.012, 0.022), HC.hull);
	block(m, 0.4, 0.47, ends(0, 0.046, 0.012, 0.034), ends(0, 0.03, 0.006, 0.02), COL.window);
	block(m, 0.33, 0.37, ends(0, 0.06, -0.05, 0.06), null, HC.mid);
	if (hi) block(m, 0.37, 0.4, ends(0, 0.006, 0.05, 0.1), null, HC.dark);
	/* the assembly rings, the beams between them and their braces */
	const RR = 0.2, zf = 0.1, zb = -0.06, V = Array.from({length: 6}, (_, i) => { const a = (i + 0.5) / 6 * 2 * Math.PI; return [Math.cos(a) * RR, Math.sin(a) * RR] });
	for (const z of [zf, zb]) m.add(torus(RR, 0.013, 0.013, z, 6, 4, Y, false));
	for (const [x, y] of V) { block(m, zb, zf, ends(x, 0.007, y - 0.007, y + 0.007), null, HC.dark); glowBox(m, [x, y, zf + 0.016], 0.011) }
	for (const k of [0, 2, 4]) for (const z of [zf, zb]) { const [x, y] = V[k]; beam(m, [0, 0, z], [x, y, z], 0.006, COL.truss) }
	/* the crane booms, and the plate they hold */
	for (const k of [0, 1, 3, 4]) { const [x, y] = V[k], tip = [x * 0.62, y * 0.62, 0.31]; beam(m, [x, y, zf], tip, 0.008, Y); if (hi) beam(m, [x * 0.55, y * 0.55, zf], [x * 0.8, y * 0.8, 0.2], 0.004, HC.dark); glowBox(m, tip, 0.008) }
	block(m, 0.305, 0.315, ends(0, 0.11, -0.085, 0.085), null, HC.mid);
	if (hi) for (const s of [-1, 1]) block(m, 0.303, 0.317, ends(s * 0.055, 0.004, -0.085, 0.085), null, HC.dark);
	/* building stock: containers round the spine, aft of the rings */
	for (let r = 0; r < (hi ? 4 : 2); r++) for (let q = 0; q < 4; q++) { const a = q / 4 * 2 * Math.PI, d = 0.045, z = -0.36 + r * (hi ? 0.062 : 0.12), c = stock[Math.floor(R() * stock.length)];
		if (hi && R() < 0.15) continue;
		m.add(box([Math.cos(a) * d, Math.sin(a) * d, z + 0.026], [q % 2 ? 0.02 : 0.026, q % 2 ? 0.026 : 0.02, hi ? 0.027 : 0.05], c)) }
	/* tanks, radiators, engines */
	for (const s of [-1, 1]) tube(m, s * 0.1, 0, [0.03, 0.03], [0.03, 0.03], -0.4, -0.2, hi ? 10 : 6, HC.hull, null, HC.mid);
	for (const s of [-1, 1]) { beam(m, [s * 0.016, 0, -0.3], [s * 0.07, 0, -0.3], 0.005, COL.truss); block(m, -0.47, -0.36, ends(s * 0.2, 0.07, -0.003, 0.003), null, COL.radiator) }
	block(m, -0.5, -0.42, ends(0, 0.07, -0.05, 0.05), ends(0, 0.05, -0.04, 0.04), HC.dark);
	for (let i = 0; i < 3; i++) glow(m, (i - 1) * 0.045, 0, 0.018, 0.03, -0.501);
	/* (DECK.constructor) its pads: a platform over the stock aft with two auxiliary pads; and to port two mooring booms with a rail
	   of lights between their tips, where a Large or X-Large hull lies alongside */
	{ const [M0, A1, A2] = DECK.constructor.pads;
		block(m, -0.36, -0.16, ends(0, 0.19, A1.y - 0.007, A1.y - 0.001), null, HC.mid);
		for (const s of [-1, 1]) beam(m, [s * 0.1, 0.02, -0.26], [s * 0.1, A1.y - 0.006, -0.26], 0.006, COL.truss);
		for (const a of [A1, A2]) m.add(box([a.x, a.y, a.z], [a.r * 0.82, 0.001, a.r * 0.82], [0.19, 0.2, 0.23, 0]));
		const rail = M0.x + M0.hw;   /* (the mooring's inner edge) */
		for (const z of [-0.2, 0.22]) { beam(m, [0, 0, z], [rail, 0, z], 0.007, Y); glowBox(m, [rail, 0, z], 0.009) }
		block(m, -0.2, 0.22, ends(rail, 0.004, -0.004, 0.004), null, COL.truss);
		if (hi) glowBox(m, [rail, 0.008, 0.01], 0.005) }
	for (let i = 0; i < m.p.length; i++) m.p[i] *= length;
	return m;
}
/* (0.9.100; rebuilt 2026-12-26) a pilot's own fleet carrier (carriers.js): its own design, in the pilot's colours, not the small
   factions' Bastion. The owner, 2026-12-26: "the carriers should have a pontoon-style construction which the cargo containers fit
   between inside of a lattice of trusses instead of a barge-style hull. The carrier should also have the pads on both sides, not
   just the top, so as to appear almost symmetrical except for the comms arrays and the bridge." And, the same day: "Have the Medium
   landing pads lined-up along the pontoons on the sides, then shift the bridge back so that it's slightly behind the engines. Move
   the large pads back so that they are directly in front of the bridge (top-side) and the comms array (bottom-side). ... The space
   forward of the XL pads and the tips of the pontoons will be where the cargo containers go."
   Two long pontoons, round, each with its engines aft and a tapered bow; between them, their whole length, a lattice of trusses
   (four longerons, a frame every bay, the bays braced). Aft on the lattice, on its upper and lower faces alike (DECK.carrier), a
   main pad, a berth for a Large or X-Large hull; on each pontoon, above and below, two auxiliary pads in a line. Forward of the
   main pads, as far as the pontoons' tips, the lattice holds the cargo containers of its hold, in the open. Right aft on the centre
   line, a little behind the engines, the bridge above and the comms arrays (a mast and its dishes) below. A red lamp to port and a
   green to starboard; a band of the pilot's colour (`col`, [r, g, b]) down each pontoon and round the bridge. Nose on +z, `length`
   long (1,800 m). */
function ownCarrier(length, quality, col) {
	const hi = quality != 'low', m = new Mesh(), C = (col || [0.2, 0.55, 0.85]).concat(0), pad = [0.19, 0.2, 0.23, 0];
	const R = seedOf('owncarrier'), stock = [[0.58, 0.3, 0.16, 0], [0.26, 0.36, 0.5, 0], [0.66, 0.66, 0.62, 0], [0.32, 0.42, 0.3, 0]];
	const PX = 0.15, PR = 0.032, LX = 0.11, LY = 0.036, Z0 = -0.44, Z1 = 0.44, ZE = -0.44, sides = hi ? 10 : 8;
	const main = DECK.carrier.pads[0], cargo0 = main.z + main.hl + 0.012;   /* (the containers begin just forward of the main pads) */
	for (const s of [-1, 1]) {
		/* a pontoon: its body, its bow, its engines; the pilot's band and a row of lit ports down its outer side; its running lamp */
		tube(m, s * PX, 0, [PR, PR], [PR, PR], -0.38, 0.38, sides, HC.mid, null, HC.dark);
		tube(m, s * PX, 0, [PR, PR], [PR * 0.25, PR * 0.25], 0.38, 0.5, sides, HC.mid, null, HC.dark);
		tube(m, s * PX, 0, [PR * 1.08, PR * 1.08], [PR * 1.02, PR * 1.02], ZE, -0.38, sides, HC.dark);
		for (let r = 0; r < 2; r++) for (let i = 0; i < 2; i++) glow(m, s * PX + (i - 0.5) * 0.028, (r - 0.5) * 0.028, 0.011, 0.011, ZE - 0.001);
		block(m, -0.34, 0.34, ends(s * (PX + PR + 0.0006), 0.0012, -0.007, 0.004), null, C);
		block(m, -0.3, 0.3, ends(s * (PX + PR * 0.94), 0.0012, 0.009, 0.014), null, COL.window);
		m.add(box([s * (PX + PR + 0.003), 0.0, 0.3], [0.004, 0.004, 0.004], s < 0 ? [0.95, 0.15, 0.12, 1] : [0.15, 0.9, 0.3, 1]));
		/* the lattice's longerons on this side, upper and lower */
		for (const u of [-1, 1]) beam(m, [s * LX, u * LY, Z0], [s * LX, u * LY, Z1], 0.004, COL.truss);
	}
	/* the frames: at each, a bar across above and below (from pontoon to pontoon, but between the bows only the lattice's width),
	   and a post either side; the bays between them braced on each side, one way and then the other */
	const bays = hi ? 12 : 6, dz = (Z1 - Z0) / bays;
	for (let k = 0; k <= bays; k++) { const z = Z0 + k * dz, w = z > 0.38 ? LX : PX;
		for (const u of [-1, 1]) beam(m, [-w, u * LY, z], [w, u * LY, z], 0.0035, COL.truss);
		for (const s of [-1, 1]) beam(m, [s * LX, -LY, z], [s * LX, LY, z], 0.0035, COL.truss);
		if (hi && k < bays) for (const s of [-1, 1]) beam(m, [s * LX, k % 2 ? LY : -LY, z], [s * LX, k % 2 ? -LY : LY, z + dz], 0.0025, HC.dark);
	}
	/* its hold: the containers in the lattice forward of the main pads, as far as the pontoons' tips, three abreast and two high,
	   in the open (some places empty) */
	{ const rows = hi ? 6 : 3, cz = (Z1 - 0.006 - cargo0) / rows;
		for (let k = 0; k < rows; k++) { const z = cargo0 + (k + 0.5) * cz;
			if (!hi) { m.add(box([0, 0, z], [LX * 0.86, LY * 0.8, cz * 0.42], stock[Math.floor(R() * stock.length)])); continue }
			for (let q = 0; q < 3; q++) for (const u of [-1, 1]) { if (R() < 0.1) continue; m.add(box([(q - 1) * 0.068, u * 0.0165, z], [0.03, 0.0145, cz * 0.42], stock[Math.floor(R() * stock.length)])) } } }
	/* the pads, on both faces alike (DECK.carrier): a main pad's plate with a bar of light at each end and lamps down its edges;
	   an auxiliary pad's plate on a saddle over its pontoon, a bar of light fore and aft */
	for (const p of DECK.carrier.pads) { const y0 = p.side * 0.0365, y1 = p.side * 0.04, lo = Math.min(y0, y1), up = Math.max(y0, y1), lit = [Math.min(y1, p.side * 0.0425), Math.max(y1, p.side * 0.0425)];
		if (p.kind == 'main') { block(m, p.z - p.hl, p.z + p.hl, ends(p.x, p.hw, lo, up), null, pad);
			for (const e of [p.z - p.hl - 0.002, p.z + p.hl]) block(m, e, e + 0.002, ends(p.x, p.hw, lit[0], lit[1]), null, COL.light);
			if (hi) for (const sx of [-1, 1]) for (let i = 1; i < 4; i++) m.add(box([p.x + sx * p.hw, p.side * 0.041, p.z - p.hl + i * p.hl / 2], [0.0015, 0.0012, 0.0015], COL.light)) }
		else { const sy = [p.side * PR * 0.8, y0].sort((a, b) => a - b);
			block(m, p.z - p.r * 0.7, p.z + p.r * 0.7, ends(p.x, p.r * 0.6, sy[0], sy[1]), null, HC.dark);
			m.add(box([p.x, (y0 + y1) / 2, p.z], [p.r * 0.86, Math.abs(y1 - y0) / 2, p.r * 0.86], pad));
			if (hi) for (const e of [-1, 1]) block(m, p.z + e * p.r * 0.9 - 0.001, p.z + e * p.r * 0.9 + 0.001, ends(p.x, p.r * 0.8, lit[0], lit[1]), null, COL.light) } }
	/* right aft, a little behind the engines, on the centre line: the bridge above, stepped, its windows all round and the pilot's
	   band; below it the comms arrays, a mast with its dishes; both carried on a short spine from the lattice's after end */
	const B0 = -0.5, B1 = -0.452;
	block(m, B0, B1, ends(0, 0.045, -0.036, 0.08), ends(0, 0.04, -0.036, 0.076), HC.hull);
	for (const s of [-1, 1]) beam(m, [s * 0.03, 0, B1], [s * 0.03, 0, Z0], 0.006, COL.truss);
	block(m, B0 + 0.008, B1 - 0.006, ends(0, 0.032, 0.08, 0.112), ends(0, 0.028, 0.076, 0.106), HC.mid);
	block(m, B0 + 0.006, B1 - 0.004, ends(0, 0.034, 0.089, 0.1), ends(0, 0.03, 0.085, 0.095), COL.window);
	block(m, B0 - 0.002, B1 + 0.002, ends(0, 0.047, 0.054, 0.061), ends(0, 0.042, 0.052, 0.058), C);
	glowBox(m, [0, 0.118, (B0 + B1) / 2], 0.004);
	block(m, B0 + 0.019, B0 + 0.029, ends(0, 0.004, -0.165, -0.036), null, HC.dark);
	glowBox(m, [0, -0.167, B0 + 0.024], 0.005);
	for (const s of [-1, 1]) { beam(m, [s * 0.004, -0.09, B0 + 0.024], [s * 0.04, -0.11, B0 + 0.024], 0.003, COL.truss); m.add(box([s * 0.045, -0.112, B0 + 0.024], [0.013, 0.013, 0.002], HC.hull)) }
	if (hi) { block(m, B0 + 0.004, B0 + 0.014, ends(0, 0.022, -0.06, -0.036), null, HC.mid); m.add(box([0, -0.14, B0 + 0.03], [0.01, 0.01, 0.002], HC.hull)) }
	for (let i = 0; i < m.p.length; i++) m.p[i] *= length;
	return m;
}
/* a straight beam of square section between two points, and a small lit cube (a floodlight) */
function beam(m, a, b, t, col) {
	const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, f = d.map(x => x / l), up = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
	let r = [up[1] * f[2] - up[2] * f[1], up[2] * f[0] - up[0] * f[2], up[0] * f[1] - up[1] * f[0]]; const rl = Math.hypot(...r); r = r.map(x => x / rl * t);
	const u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
	const P = (o, sr, su) => [o[0] + sr * r[0] + su * u[0], o[1] + sr * r[1] + su * u[1], o[2] + sr * r[2] + su * u[2]];
	return hexa(m, [P(a, -1, -1), P(a, 1, -1), P(a, 1, 1), P(a, -1, 1), P(b, -1, -1), P(b, 1, -1), P(b, 1, 1), P(b, -1, 1)], col);
}
const glowBox = (m, c, h) => m.add(box(c, [h, h, h], COL.light));

/* (0.9.28) a capital ship's wreck: its own hull broken in two a little aft of the middle, the halves swung apart, burnt
   dark, embers along the break and plates adrift round it */
function wreck(length, quality, seed, rift) {   /* (rift: a Riftborn hull, broken the same way: the Wasteland systems' graveyards; its near-black skin gone ash grey, and what still glows in it violet) */
	const src = rift ? riftborn(length, quality) : ship(length, quality), m = new Mesh(), L = length / 2, cut = -L * 0.12, g = length * 0.02; let q = (seed || 1) >>> 0; const r = () => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296 };
	const clip = (P, keep) => { const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = keep * (a[2] - cut), db = keep * (b[2] - cut); if (da >= 0) out.push(a); if (da * db < 0) { const t = da / (da - db); out.push(a.map((v, k) => v + (b[k] - v) * t)) } } return out };
	const ca = Math.cos(0.34), sa = Math.sin(0.34), swing = v => { const z = v[2] - cut, y = v[1]; return [v[0] + length * 0.03, y * ca - z * sa - length * 0.02, y * sa + z * ca + cut - g * 2.5] };
	for (let i = 0; i < src.p.length / 9; i++) {
		const P = [0, 1, 2].map(k => [src.p[i * 9 + k * 3], src.p[i * 9 + k * 3 + 1], src.p[i * 9 + k * 3 + 2]]), k = (0.42 + 0.22 * r()) * (rift ? 8 : 1), c = [src.c[i * 12] * k, src.c[i * 12 + 1] * k * 0.94, src.c[i * 12 + 2] * k * 0.88, 0];
		for (const [keep, at] of [[1, v => v], [-1, swing]]) { const Q = clip(P, keep).map(at); for (let j = 1; j + 1 < Q.length; j++) m.tri(Q[0], Q[j], Q[j + 1], c) }
	}
	/* the broken decks seen inside, and what still glows there */
	const w = length * 0.36 * 0.56, h = length * 0.14 * 0.5;
	for (let i = 0; i < (quality == 'low' ? 4 : 9); i++) { const c = [(r() * 2 - 1) * w * 0.75, (r() - 0.6) * h, cut + length * 0.012 * (r() - 0.2)], hot = i % 3 == 0; m.add(box(c, [w * (0.06 + 0.14 * r()), h * 0.05, length * (0.012 + 0.03 * r())], hot ? (rift ? [0.66, 0.34, 1, 0.9] : [1, 0.42, 0.14, 0.9]) : [0.13, 0.12, 0.12, 0])) }
	for (let i = 0; i < (quality == 'low' ? 6 : 16); i++) { const a = r() * 6.283, d = length * (0.1 + 0.3 * r()), q = length * (0.004 + 0.012 * r()); m.add(box([Math.cos(a) * d, Math.sin(a) * d * 0.6, cut + (r() - 0.5) * length * 0.5], [q * 1.6, q * 0.3, q], [0.2, 0.2, 0.22, 0])) }
	return m;
}

/* (0.9.6) A Riftborn hull (the owner, 2026-12-07: "truly alien"). The Riftborn fly copies of the living's ships, and
   the copy has gone wrong: the same length and span as the hull it copies, but grown, not built. A flattened body
   swelling behind the nose, its leading edges curved, its wingtips trailing back past the stern as two horns (the
   left a little longer than the right: nothing about it is quite even), a row of knuckles down its spine, a dark
   skin. No canopy, no engines, no fins. render.js draws the veins of light that run over it.
   riftShape gives the surface: t along it (0 nose, 1 stern), a round it (0 the right edge, a quarter the spine, a
   half the left edge, three quarters the keel). */
function riftShape(length) {
	const L = length / 2, W = length * 0.36, H = length * 0.14;
	return (t, a) => {
		const c = Math.cos(a * 2 * Math.PI), s = Math.sin(a * 2 * Math.PI), left = c < 0 ? 1.09 : 1;
		const w = W * Math.pow(t, 1.25) * (1 + 0.1 * Math.sin(t * Math.PI * 2.6)) * left * (0.04 + 0.96 * Math.min(1, t * 8));
		const swell = Math.sin(Math.min(1, t * 1.35) * Math.PI) * 0.75 + 0.25 * (1 - t), edge = Math.pow(Math.max(0, 1 - c * c), 0.7);
		const knuckle = s > 0 ? 0.22 * Math.pow(Math.abs(Math.sin(t * Math.PI * 6)), 3) * Math.pow(s, 6) : 0;
		/* the tips trail back, further the further out (the horns), and droop a little */
		const out = Math.abs(c), back = Math.pow(out, 2.2) * t * L * 0.62 * left;
		return [w * c, (s > 0 ? H * (1.05 * swell * edge * s + knuckle) : H * 0.55 * swell * edge * s) - Math.pow(out, 3) * t * H * 0.5, L - 2 * L * t - back];
	};
}
function riftborn(length, quality) {
	const S = riftShape(length), N = quality == 'low' ? 8 : 16, M = quality == 'low' ? 10 : 20, m = new Mesh(), P = [], Nn = [];
	for (let i = 0; i <= N; i++) { P.push([]); for (let j = 0; j < M; j++) P[i].push(S(i / N, j / M)) }
	/* smooth normals from the surface's own slopes; the skin near black, a shade warmer on the back than the belly */
	const e = 1e-3, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nrm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
	for (let i = 0; i <= N; i++) { Nn.push([]); for (let j = 0; j < M; j++) { const t = Math.max(0.02, i / N), a = j / M, n = nrm(cr(sub(S(t, a + e), S(t, a - e)), sub(S(Math.min(1, t + e), a), S(t - e, a)))); Nn[i].push(n) } }
	const col = (i, j) => { const top = Math.sin(j / M * 2 * Math.PI) > 0; return top ? [0.075, 0.065, 0.1, 0] : [0.045, 0.045, 0.06, 0] };
	for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = (j + 1) % M;
		m.tri(P[i][j], P[i][k], P[i + 1][k], [col(i, j), col(i, k), col(i + 1, k)], Nn[i][j], Nn[i][k], Nn[i + 1][k]);
		m.tri(P[i][j], P[i + 1][k], P[i + 1][j], [col(i, j), col(i + 1, k), col(i + 1, j)], Nn[i][j], Nn[i + 1][k], Nn[i + 1][j]) }
	/* the stern closed (a fan about its middle) */
	const c = [0, 0, P[N][Math.floor(M / 4)][2]]; for (let j = 0; j < M; j++) m.tri(c, P[N][(j + 1) % M], P[N][j], [0.03, 0.03, 0.04, 0]);
	return m;
}
/* where a Riftborn hull's own lights sit: down its spine, along both edges, at both horns' tips */
function riftPoints(length) {
	const S = riftShape(length), o = [];
	for (const t of [0.14, 0.32, 0.5, 0.68, 0.86]) o.push({p: S(t, 0.25), what: 'ridge', t});
	for (const a of [0, 0.5]) for (const t of [0.4, 0.7, 1]) o.push({p: S(t, a), what: t == 1 ? 'tail' : 'edge', t});
	return o;
}

/* (Ultra worlds Part 7 item 4, particles.js) where a hull's engines are: the lit panels on its nozzles (COL.engine), found in
   the finished model, panels that touch gathered into one, down to at most `max` places (the nearest two joined until there
   are no more). Each: {p: its middle, in the model's own frame, r: half its width}. A hull with no such panel has none. */
function engines(m, max) {
	const E = COL.engine, P = m.p, C = m.c, out = [], near = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]);
	const join = (a, b) => { const w = a.w + b.w, d = near(a, b); return {p: [0, 1, 2].map(i => (a.p[i] * a.w + b.p[i] * b.w) / w), r: Math.max(a.r, b.r, (d + a.r + b.r) / 2), w} };
	for (let i = 0; i + 8 < P.length; i += 9) {
		const ci = i / 3 * 4; if (Math.abs(C[ci] - E[0]) > 0.01 || Math.abs(C[ci + 1] - E[1]) > 0.01 || Math.abs(C[ci + 2] - E[2]) > 0.01 || C[ci + 3] < 0.9) continue;
		const c = [0, 1, 2].map(k => (P[i + k] + P[i + 3 + k] + P[i + 6 + k]) / 3), r = Math.max(Math.hypot(P[i] - c[0], P[i + 1] - c[1], P[i + 2] - c[2]), Math.hypot(P[i + 3] - c[0], P[i + 4] - c[1], P[i + 5] - c[2]), Math.hypot(P[i + 6] - c[0], P[i + 7] - c[1], P[i + 8] - c[2])) * 0.6;
		let e = {p: c, r, w: 1}, hit = true;
		while (hit) { hit = false; for (let j = 0; j < out.length; j++) if (near(out[j], e) < (out[j].r + e.r) * 0.75) { e = join(out[j], e); out.splice(j, 1); hit = true; break } }
		out.push(e);
	}
	while (out.length > (max || 6)) { let bi = 0, bj = 1, bd = Infinity; for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const d = near(out[i], out[j]); if (d < bd) { bd = d; bi = i; bj = j } } const e = join(out[bi], out[bj]); out.splice(bj, 1); out.splice(bi, 1); out.push(e) }
	return out.map(e => ({p: e.p, r: e.r}));
}
const RiftMeshes = {plainWorld, ringShadowOnWorld, worldShadowOnRings, nearRings, NEAR, RING_SOFT, engines, planetSettle, SETTLE, DECK, hullMesh, familyOf, HULLS, onHull, plateSize, riftborn, riftShape, riftPoints, rock, Mesh, COL, cylinder, frustum, shard, torus, box, sphere, planet, planetColour, planetLand, rings, atmosphere, star, starColour, station, shellRock, ship, constructorShip, ownCarrier, wreck, noise, skin, paint, MAT};
if (typeof module != 'undefined') module.exports = RiftMeshes; else root.RiftMeshes = RiftMeshes;
})(typeof window != 'undefined' ? window : this);
