/* ===== Rifthelm: wireframes for the HUD's target display (0.9.82) =====
   The owner, 2026-12-22: "Targeted ships, ports, and other assets will be displayed in the bottom-left of the screen
   alongside the nav-target indicator and the radar show their wireframe models in the orientation that they are
   facing relative to the player's own view."
   A wireframe is made once from the model the renderer draws (meshes.js: plain triangles), so what the display shows
   is the thing itself:
   - edges(p): the triangles' feature edges: an edge on one triangle only (a rim), or between two faces that meet at
     more than `angle` degrees (a crease). Edges inside a flat or gently curved face are left out. Vertices are
     welded first, since the meshes repeat them. The longest `max` are kept, scaled so the model's farthest point is
     at 1.
   - sphere(), rings(), marker(): for a world or a star, a planet's rings, and anything without a model of its own.
   - view(E, ob, cb, out): the lines as the pilot's view has them: the object's own axes (ob: where its x, y and z
     point in the world) seen along the camera's (cb): x to the right, y down, z away, each within −1..1.
   Pure: no canvas, no renderer. hud.js draws what view() returns.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const WIRE = {max: 360, angle: 24, few: 14};
function pack(L, r) {
	const k = 1 / (r || 1), l = new Float32Array(L.length * 6);
	for (let i = 0; i < L.length; i++) for (let j = 0; j < 6; j++) l[i * 6 + j] = L[i][j] * k;
	return {l, n: L.length, r: r || 1};
}
/* a mesh's farthest point from its origin */
function radius(p) { let r = 0; for (let i = 0; i + 2 < p.length; i += 3) { const d = Math.hypot(p[i], p[i + 1], p[i + 2]); if (d > r) r = d } return r }
/* the feature edges of a triangle mesh: p, nine numbers a triangle */
function edges(p, o) {
	o = o || {};
	const max = o.max || WIRE.max, nT = Math.floor(p.length / 9);
	const own = radius(p), r = o.r > 0 ? o.r : own;   /* (o.r: the scale of a model made of several meshes) */
	if (!(own > 0)) return pack([], 1);
	const q = own / 4000, ids = new Map(), V = [];
	const vid = i => { const k = Math.round(p[i] / q) + ',' + Math.round(p[i + 1] / q) + ',' + Math.round(p[i + 2] / q); let id = ids.get(k); if (id === undefined) { id = V.length / 3; ids.set(k, id); V.push(p[i], p[i + 1], p[i + 2]) } return id };
	const E = new Map();
	for (let t = 0; t < nT; t++) {
		const i = t * 9, a = vid(i), b = vid(i + 3), c = vid(i + 6); if (a == b || b == c || a == c) continue;
		const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2];
		let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz); if (!(nl > 0)) continue;
		nx /= nl; ny /= nl; nz /= nl;
		for (const [x, y] of [[a, b], [b, c], [c, a]]) {
			const k = x < y ? x * 4194304 + y : y * 4194304 + x, e = E.get(k);
			if (!e) E.set(k, {a: x, b: y, n: 1, nx, ny, nz, dot: 1});
			else { e.n++; const d = Math.abs(e.nx * nx + e.ny * ny + e.nz * nz); if (d < e.dot) e.dot = d }   /* (a face seen from both sides is one face) */
		}
	}
	const lineOf = e => { const a = e.a * 3, b = e.b * 3; return [V[a], V[a + 1], V[a + 2], V[b], V[b + 1], V[b + 2]] };
	const pick = deg => { const cs = Math.cos(deg * Math.PI / 180), out = []; for (const e of E.values()) if (e.n == 1 || e.dot < cs) out.push(lineOf(e)); return out };
	let L = pick(o.angle || WIRE.angle);
	const smooth = nT > 40;   /* (a small plain shape, such as a box, is whole with a dozen lines) */
	if (smooth && L.length < WIRE.few) L = pick(8);   /* (a smooth hull: its gentler creases too) */
	if (smooth && L.length < WIRE.few) L = [...E.values()].map(lineOf);   /* (and failing that, every edge) */
	if (L.length > max) { const len = l => Math.hypot(l[3] - l[0], l[4] - l[1], l[5] - l[2]); L = L.map(l => [len(l), l]).sort((x, y) => y[0] - x[0]).slice(0, max).map(x => x[1]) }
	return pack(L, r);
}
/* a circle of n lines, each point placed by f */
function ring(L, R, n, f) { for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI; L.push(f(R * Math.cos(a), R * Math.sin(a)).concat(f(R * Math.cos(b), R * Math.sin(b)))) } }
/* a world or a star: its equator, two parallels and four meridians, its axis along z */
function sphere() {
	const L = [], n = 32;
	for (const lat of [0, 0.62, -0.62]) { const z = Math.sin(lat), c = Math.cos(lat); ring(L, c, n, (x, y) => [x, y, z]) }
	for (let m = 0; m < 4; m++) { const a = m / 4 * Math.PI, c = Math.cos(a), s = Math.sin(a); ring(L, 1, n, (x, y) => [x * c, x * s, y]) }
	return pack(L, 1);
}
/* a planet's rings, or a mining site: flat circles round z */
function rings(inner) {
	const L = []; for (const R of [1, (1 + (inner || 0.5)) / 2, inner || 0.5]) ring(L, R, 40, (x, y) => [x, y, 0]);
	return pack(L, 1);
}
/* anything without a model of its own: an eight-sided marker */
function marker() {
	const T = [0, 0, 1], B = [0, 0, -1], Q = [[0.7, 0, 0], [0, 0.7, 0], [-0.7, 0, 0], [0, -0.7, 0]], L = [];
	for (let i = 0; i < 4; i++) { const a = Q[i], b = Q[(i + 1) % 4]; L.push(a.concat(b), a.concat(T), a.concat(B)) }
	return pack(L, 1);
}
/* the lines as the view has them. ob: the object's axes in the world ({r, u, f}: where its x, y and z point);
   cb: the camera's ({r, u, f}: right, up, forward). out: five numbers a line (x1, y1, x2, y2, depth), x to the right,
   y down, depth −1 (nearest) to 1 (farthest). Returns out (made when not given, or too short). */
function view(E, ob, cb, out) {
	const n = E.n, l = E.l; if (!out || out.length < n * 5) out = new Float32Array(n * 5);
	const d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
	const m = [d(ob.r, cb.r), d(ob.u, cb.r), d(ob.f, cb.r), d(ob.r, cb.u), d(ob.u, cb.u), d(ob.f, cb.u), d(ob.r, cb.f), d(ob.u, cb.f), d(ob.f, cb.f)];
	for (let i = 0; i < n; i++) {
		const a = i * 6, o = i * 5, x1 = l[a], y1 = l[a + 1], z1 = l[a + 2], x2 = l[a + 3], y2 = l[a + 4], z2 = l[a + 5];
		out[o] = m[0] * x1 + m[1] * y1 + m[2] * z1; out[o + 1] = -(m[3] * x1 + m[4] * y1 + m[5] * z1);
		out[o + 2] = m[0] * x2 + m[1] * y2 + m[2] * z2; out[o + 3] = -(m[3] * x2 + m[4] * y2 + m[5] * z2);
		out[o + 4] = (m[6] * (x1 + x2) + m[7] * (y1 + y2) + m[8] * (z1 + z2)) / 2;
	}
	return out;
}
/* ---- (0.9.83) the three arrows round an identified ship, in its own frame (the owner, 2026-12-22: "three small arrows
   … surrounding it in a 3D space, sharing the ship's orientation … one triangle directly in front of the ship, with
   two diagonally offset behind the ship on either side. The gaps … are small but proportionate to the size of the
   ship being targeted"). L the ship's length; a an arrow's length and g the gap (each a share of L unless given: the
   game gives larger ones when the ship is so far off that they would be too small to see).
   Each arrow is four points: its tip, then the three corners of its base, so it reads as an arrowhead from any side.
   All three point the way the ship does. Returns the three, the front one first. ---- */
const MARK = {len: 0.14, gap: 0.16, half: 0.34, base: 0.4};
const MARK_EDGES = [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]];
function arrows(L, a, g) {
	a = a > 0 ? a : MARK.len * L; g = g > 0 ? g : MARK.gap * L;
	const r = a * MARK.base, one = (cx, cz) => [[cx, 0, cz + a], [cx, r, cz], [cx - r * 0.866, -r * 0.5, cz], [cx + r * 0.866, -r * 0.5, cz]];
	const side = MARK.half * L + g, back = -(L / 2 + g) - a;
	return [one(0, L / 2 + g), one(-side, back), one(side, back)];
}
const ID = {r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1]};
const RiftWire = {WIRE, radius, edges, sphere, rings, marker, view, ID, MARK, MARK_EDGES, arrows};
if (typeof module != 'undefined' && module.exports) module.exports = RiftWire; else root.RiftWire = RiftWire;
})(typeof self != 'undefined' ? self : this);
