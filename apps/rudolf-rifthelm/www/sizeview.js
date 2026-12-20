/* ===== Rifthelm: the shipyard's size profile (docs/plan-rifthelm-roles.md, Part 2; the owner, 2026-12-20) =====
   A wireframe of the ship for sale (gold) and the pilot's own ship (blue, dashed) side by side on one floor, each from
   meshes.js's own ship(length) so it is the ship that flies, with a reference object in green for scale; turned and
   zoomed by the pilot; their sizes in x (beam), y (height) and z (length, nose to tail).
   Drawn on a 2D canvas with its own small projection (the game's renderer draws triangles only), the same on a graphics
   card, a software renderer and in low-power mode, and only when the view changes.
   The geometry (edges, bounds, the references, the automatic choice, the scene and the words) is requireable in node.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined' && module.exports;
const COL = {gold: '#f6c27a', blue: '#6fc3e8', green: '#7fd1a8', grid: 'rgba(159,176,204,0.16)', text: '#9fb0cc'};
const FOV = 35 * Math.PI / 180, CREASE = Math.cos(20 * Math.PI / 180);

/* ---- a mesh's wireframe: every edge on the outline (used once), or between faces turned more than 20° apart ---- */
function edges(m) {
	const p = m.p, key = v => v.map(x => Math.round(x * 1000)).join(','), E = new Map();
	for (let i = 0; i < p.length; i += 9) {
		const a = [p[i], p[i + 1], p[i + 2]], b = [p[i + 3], p[i + 4], p[i + 5]], c = [p[i + 6], p[i + 7], p[i + 8]];
		const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
		let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n);
		if (l < 1e-9) continue; n = n.map(x => x / l);
		for (const [s, t] of [[a, b], [b, c], [c, a]]) {
			const ks = key(s), kt = key(t), k = ks < kt ? ks + '|' + kt : kt + '|' + ks;
			const e = E.get(k); if (e) e.n.push(n); else E.set(k, {a: s, b: t, n: [n]});
		}
	}
	const out = [];
	for (const e of E.values()) {
		const crease = e.n.length == 1 || e.n.some((x, i) => e.n.some((y, j) => j > i && x[0] * y[0] + x[1] * y[1] + x[2] * y[2] < CREASE));
		if (crease) out.push([e.a, e.b]);
	}
	return out;
}
/* ---- the extent of a set of lines: [min, max] in x, y and z ---- */
function bounds(L) {
	const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
	for (const s of L) for (const v of s) for (let k = 0; k < 3; k++) { if (v[k] < lo[k]) lo[k] = v[k]; if (v[k] > hi[k]) hi[k] = v[k] }
	return {lo, hi, size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]]};
}

/* ---- the reference objects: original low-detail wireframes made here, at their real sizes in metres (nose or front
   on +z, standing on y = 0) ---- */
function box(L, x0, y0, z0, x1, y1, z1) {
	const v = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0];
	for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) L.push([v(a), v(b)]);
	return L;
}
/* a body of rings along z: rings [[z, rx, ry, yc, xc]], n points round each, joined along their length */
function loft(L, rings, n, flatBottom) {
	const pts = rings.map(([z, rx, ry, yc, xc]) => Array.from({length: n}, (_, i) => { const a = i / n * Math.PI * 2; let y = yc + Math.sin(a) * ry; if (flatBottom && y < yc - ry * 0.6) y = yc - ry * 0.6; return [(xc || 0) + Math.cos(a) * rx, y, z] }));
	pts.forEach((r, j) => { if (rings[j][1] > 0.01) for (let i = 0; i < n; i++) L.push([r[i], r[(i + 1) % n]]) });
	for (let j = 1; j < pts.length; j++) for (let i = 0; i < n; i++) L.push([pts[j - 1][i], pts[j][i]]);
	return L;
}
const quad = (L, a, b, c, d) => { L.push([a, b], [b, c], [c, d], [d, a]); return L };
function circle(L, cx, y, cz, r, n, a0, a1) { a0 = a0 || 0; a1 = a1 == null ? Math.PI * 2 : a1; let q = null; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, p = [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; if (q) L.push([q, p]); q = p } return L }
const REFS = [
	{id: 'person', name: 'A person', size: 'tall', len: 1.8, make() { const L = [];
		box(L, -0.11, 1.56, -0.1, 0.11, 1.8, 0.12); box(L, -0.2, 0.9, -0.11, 0.2, 1.52, 0.11);
		box(L, -0.18, 0, -0.08, -0.04, 0.9, 0.1); box(L, 0.04, 0, -0.08, 0.18, 0.9, 0.1);
		box(L, -0.3, 0.86, -0.06, -0.21, 1.5, 0.06); box(L, 0.21, 0.86, -0.06, 0.3, 1.5, 0.06); return L }},
	{id: 'car', name: 'A car', size: 'long', len: 4.5, make() { const L = [];
		box(L, -0.9, 0.3, -2.25, 0.9, 0.95, 2.25);
		const t = 1.45; quad(L, [-0.8, 0.95, -1.6], [0.8, 0.95, -1.6], [0.8, 0.95, 1.1], [-0.8, 0.95, 1.1]); quad(L, [-0.7, t, -1.2], [0.7, t, -1.2], [0.7, t, 0.5], [-0.7, t, 0.5]);
		for (const [a, b] of [[[-0.8, 0.95, -1.6], [-0.7, t, -1.2]], [[0.8, 0.95, -1.6], [0.7, t, -1.2]], [[-0.8, 0.95, 1.1], [-0.7, t, 0.5]], [[0.8, 0.95, 1.1], [0.7, t, 0.5]]]) L.push([a, b]);
		for (const [x, z] of [[-0.92, 1.4], [0.92, 1.4], [-0.92, -1.4], [0.92, -1.4]]) { const c = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2; c.push([x, 0.33 + Math.sin(a) * 0.33, z + Math.cos(a) * 0.33]) } for (let i = 0; i < 10; i++) L.push([c[i], c[i + 1]]) }
		return L }},
	{id: 'elephant', name: 'An elephant', size: 'tall', len: 6.5, height: 3.2, make() { const L = [];
		loft(L, [[-1.9, 0.2, 0.2, 2.1], [-1.6, 0.85, 0.85, 2.15], [0, 1.0, 1.0, 2.2], [1.4, 0.9, 0.9, 2.25], [1.7, 0.3, 0.3, 2.3]], 8);
		for (const [x, z] of [[-0.55, -1.1], [0.55, -1.1], [-0.55, 1.0], [0.55, 1.0]]) box(L, x - 0.26, 0, z - 0.26, x + 0.26, 1.5, z + 0.26);
		box(L, -0.55, 2.0, 1.7, 0.55, 3.2, 2.6);
		quad(L, [-0.55, 3.0, 1.9], [-1.5, 3.0, 1.5], [-1.5, 1.7, 1.5], [-0.55, 1.9, 1.9]); quad(L, [0.55, 3.0, 1.9], [1.5, 3.0, 1.5], [1.5, 1.7, 1.5], [0.55, 1.9, 1.9]);
		let q = [0, 2.3, 2.6]; for (const p of [[0, 1.7, 3.3], [0, 1.0, 3.7], [0, 0.5, 3.75], [0, 0.35, 3.9]]) { L.push([q, p]); q = p }
		L.push([[0, 2.4, -1.9], [0, 1.3, -2.6]]); return L }},
	{id: 'bus', name: 'A city bus', size: 'long', len: 12, make() { const L = [];
		box(L, -1.27, 0.35, -6, 1.27, 3.2, 6); quad(L, [-1.27, 1.4, -5.6], [-1.27, 1.4, 5.6], [-1.27, 2.7, 5.6], [-1.27, 2.7, -5.6]); quad(L, [1.27, 1.4, -5.6], [1.27, 1.4, 5.6], [1.27, 2.7, 5.6], [1.27, 2.7, -5.6]);
		for (const z of [-4, 3.6]) for (const x of [-1.3, 1.3]) (() => { const c = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2; c.push([x, 0.5 + Math.sin(a) * 0.5, z + Math.cos(a) * 0.5]) } for (let i = 0; i < 10; i++) L.push([c[i], c[i + 1]]) })();
		return L }},
	{id: 'whale', name: 'A blue whale', size: 'long', len: 30, make() { const L = [];
		loft(L, [[-13, 0.3, 0.3, 2.2], [-10, 1.2, 1.0, 2.2], [-5, 2.4, 2.0, 2.4], [1, 2.9, 2.4, 2.5], [8, 2.6, 2.3, 2.6], [13, 1.6, 1.4, 2.6], [15, 0.4, 0.5, 2.6]], 10);
		quad(L, [0, 2.2, -13], [-3.8, 2.3, -15], [0, 2.2, -13.6], [3.8, 2.3, -15]);
		quad(L, [-2.2, 1.0, 6], [-4.5, 0.4, 3.8], [-2.3, 1.0, 4.6], [-2.2, 1.0, 6]); quad(L, [2.2, 1.0, 6], [4.5, 0.4, 3.8], [2.3, 1.0, 4.6], [2.2, 1.0, 6]);
		L.push([[0, 4.7, -6], [0, 5.3, -7.2]], [[0, 5.3, -7.2], [0, 4.5, -8]]); return L }},
	{id: 'airliner', name: 'A wide-body airliner', size: 'long', len: 70, make() { const L = [];
		loft(L, [[-35, 0.3, 0.6, 9.5], [-30, 2.0, 2.4, 7.4], [-20, 3.0, 3.3, 6.3], [20, 3.0, 3.3, 6.3], [30, 2.6, 2.8, 6.0], [34, 1.2, 1.4, 6.0], [35, 0.2, 0.3, 6.0]], 10);
		quad(L, [-3, 5, 8], [-32.5, 6.5, -8], [-32.5, 6.5, -11], [-3, 5, -4]); quad(L, [3, 5, 8], [32.5, 6.5, -8], [32.5, 6.5, -11], [3, 5, -4]);
		quad(L, [-1, 8, -26], [-11, 8.6, -33], [-11, 8.6, -35], [-1, 8, -32]); quad(L, [1, 8, -26], [11, 8.6, -33], [11, 8.6, -35], [1, 8, -32]);
		quad(L, [0, 9, -25], [0, 19, -33], [0, 19, -35], [0, 9.5, -34]);
		for (const x of [-10, 10]) loft(L, [[-1, 1.6, 1.6, 3.6, x], [5, 1.6, 1.6, 3.6, x]], 8);
		box(L, -0.3, 0, 14, 0.3, 3, 15); box(L, -5.5, 0, -6, -4.3, 3, -4); box(L, 4.3, 0, -6, 5.5, 3, -4); return L }},
	{id: 'pitch', name: 'A football pitch', size: 'by', len: 105, make() { const L = [], y = 0.02;
		quad(L, [-34, y, -52.5], [34, y, -52.5], [34, y, 52.5], [-34, y, 52.5]); L.push([[-34, y, 0], [34, y, 0]]); circle(L, 0, y, 0, 9.15, 24);
		for (const s of [-1, 1]) { const z0 = s * 52.5; quad(L, [-20.16, y, z0], [20.16, y, z0], [20.16, y, z0 - s * 16.5], [-20.16, y, z0 - s * 16.5]); quad(L, [-9.16, y, z0], [9.16, y, z0], [9.16, y, z0 - s * 5.5], [-9.16, y, z0 - s * 5.5]);
			quad(L, [-3.66, 0, z0], [-3.66, 2.44, z0], [3.66, 2.44, z0], [3.66, 0, z0]) }
		return L }},
	{id: 'carrier', name: 'An aircraft carrier', size: 'long', len: 330, make() { const L = [];
		loft(L, [[-160, 16, 10, 10], [-80, 19, 12, 10], [60, 18, 12, 10], [140, 10, 10, 11], [165, 1, 6, 13]], 8, true);
		quad(L, [-38, 22, -165], [38, 22, -165], [38, 22, 150], [-38, 22, 150]); quad(L, [-38, 22, 150], [38, 22, 150], [20, 22, 165], [-20, 22, 165]);
		box(L, 22, 22, -40, 34, 52, -5); L.push([[28, 52, -25], [28, 68, -25]]); return L }},
	{id: 'tanker', name: 'A supertanker', size: 'long', len: 460, make() { const L = [];
		loft(L, [[-230, 28, 14, 14], [-200, 34, 16, 14], [200, 34, 16, 14], [225, 18, 14, 15], [230, 2, 10, 16]], 8, true);
		quad(L, [-34, 30, -205], [34, 30, -205], [34, 30, 205], [-34, 30, 205]); box(L, -24, 30, -222, 24, 58, -195); L.push([[0, 58, -205], [0, 72, -205]]);
		for (let z = -180; z <= 190; z += 37) L.push([[-30, 30, z], [30, 30, z]]); return L }},
	{id: 'tower', name: 'A supertall skyscraper', size: 'tall', len: 830, make() { const L = [];
		const tiers = [[0, 60], [200, 50], [380, 40], [520, 30], [640, 20], [720, 12]]; tiers.forEach(([y, w], i) => { const y1 = i < tiers.length - 1 ? tiers[i + 1][0] : 760; box(L, -w / 2, y, -w / 2, w / 2, y1, w / 2) });
		L.push([[0, 760, 0], [0, 830, 0]]); return L }}];
const refById = id => REFS.find(r => r.id == id);
const refLen = r => Math.max(...bounds(r.make()).size);

/* ---- Automatic: the reference whose longest side is nearest a third of the larger ship's length, never longer than it;
   with ships more than eight times apart in length, a second for the smaller ---- */
function auto(lenA, lenB) {
	const pick = L => { const ok = REFS.filter(r => refLen(r) <= L * 1.001); return (ok.length ? ok : [REFS[0]]).slice().sort((a, b) => Math.abs(Math.log(refLen(a) / (L / 3))) - Math.abs(Math.log(refLen(b) / (L / 3))))[0] };
	const big = Math.max(lenA, lenB), small = Math.min(lenA, lenB), out = [pick(big)];
	if (big / small > 8) { const s = pick(small); if (s.id != out[0].id) out.push(s) }
	return out;
}

/* ---- the scene: the items side by side on one floor, their bottoms level, a tenth of the largest length between them ---- */
function scene(items) {
	const B = items.map(it => bounds(it.lines)), gap = Math.max(...B.map(b => b.size[2])) * 0.1 + 0.5;
	let x = 0; const placed = items.map((it, i) => { const b = B[i], dx = x - b.lo[0], dy = -b.lo[1], dz = -(b.lo[2] + b.hi[2]) / 2; x += b.size[0] + gap;
		return Object.assign({}, it, {size: b.size, lines: it.lines.map(s => s.map(v => [v[0] + dx, v[1] + dy, v[2] + dz]))}) });
	const all = bounds([].concat(...placed.map(p => p.lines))), mid = all.lo.map((v, k) => (v + all.hi[k]) / 2);
	for (const p of placed) p.lines = p.lines.map(s => s.map(v => [v[0] - mid[0], v[1], v[2] - mid[2]]));
	const all2 = bounds([].concat(...placed.map(p => p.lines)));
	return {items: placed, lo: all2.lo, hi: all2.hi, radius: Math.hypot(...all2.size) / 2, centre: [0, all2.size[1] / 2, 0]};
}

/* ---- the words ---- */
function metres(v) { return v >= 1000 ? (v / 1000).toFixed(2) + ' km' : v >= 100 ? Math.round(v) + ' m' : v.toFixed(1) + ' m' }
function sizeText(s) { return 'X ' + metres(s[0]) + ' · Y ' + metres(s[1]) + ' · Z ' + metres(s[2]) }
function refText(r) { const b = bounds(r.make()).size;
	return r.size == 'tall' ? metres(r.height || b[1]) + ' tall' + (r.id == 'elephant' ? ', ' + metres(b[2]) + ' long' : '') : r.size == 'by' ? metres(b[2]) + ' by ' + metres(b[0]) : r.id == 'airliner' ? metres(b[2]) + ' long, ' + metres(b[0]) + ' across' : metres(b[2]) + ' long' }
function ratioText(a, la, b, lb) { const r = la / lb; return a + ' is ' + (r >= 10 ? Math.round(r) : r.toFixed(1)) + ' times your ' + b + '\'s length.' }

/* ---- drawing: the view {yaw, pitch, zoom} round the scene's centre; perspective, the nearer lines brighter ---- */
function project(sc, view, w, h) {
	const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
	const dist = sc.radius / Math.sin(FOV / 2) * 1.08 / view.zoom, f = h / 2 / Math.tan(FOV / 2), c = sc.centre;
	return v => { const x = v[0] - c[0], y = v[1] - c[1], z = v[2] - c[2];
		const x1 = x * cy - z * sy, z1 = x * sy + z * cy, y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp, d = dist + z2;
		return d > 0.01 ? [w / 2 + x1 * f / d, h / 2 - y2 * f / d, d] : null };
}
function niceStep(v) { const e = Math.pow(10, Math.floor(Math.log10(v))), m = v / e; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e }
function draw(cv, sc, view) {
	const dpr = (root.devicePixelRatio || 1), w = cv.clientWidth || cv.width, h = cv.clientHeight || cv.height;
	if (cv.width != Math.round(w * dpr) || cv.height != Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr) }
	const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
	const P = project(sc, view, w, h), dist = sc.radius / Math.sin(FOV / 2) * 1.08 / view.zoom;
	/* the floor's grid */
	const span = Math.max(sc.hi[0] - sc.lo[0], sc.hi[2] - sc.lo[2]) * 1.2, step = niceStep(span / 8), n = Math.ceil(span / 2 / step);
	g.lineWidth = 1; g.strokeStyle = COL.grid; g.setLineDash([]); g.beginPath();
	for (let i = -n; i <= n; i++) for (const [a, b] of [[[i * step, 0, -n * step], [i * step, 0, n * step]], [[-n * step, 0, i * step], [n * step, 0, i * step]]]) { const p = P(a), q = P(b); if (p && q) { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]) } }
	g.stroke();
	/* the items, far lines first and dimmer */
	const segs = [];
	for (const it of sc.items) for (const s of it.lines) { const p = P(s[0]), q = P(s[1]); if (p && q) segs.push([(p[2] + q[2]) / 2, p, q, it]) }
	segs.sort((a, b) => b[0] - a[0]);
	for (const [d, p, q, it] of segs) { g.globalAlpha = d > dist ? 0.5 : 1; g.strokeStyle = it.col; g.lineWidth = it.dash ? 1.3 : 1.5; g.setLineDash(it.dash ? [4, 3] : []); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke() }
	g.globalAlpha = 1; g.setLineDash([]);
	/* the scale bar: a round length at the scene's centre's depth */
	const f = h / 2 / Math.tan(FOV / 2), ppm = f / dist, len = niceStep(60 / ppm), px = len * ppm;
	g.strokeStyle = COL.text; g.fillStyle = COL.text; g.lineWidth = 1.5; g.beginPath(); g.moveTo(10, h - 12); g.lineTo(10 + px, h - 12); g.moveTo(10, h - 16); g.lineTo(10, h - 8); g.moveTo(10 + px, h - 16); g.lineTo(10 + px, h - 8); g.stroke();
	g.font = '11px system-ui, sans-serif'; g.fillText(metres(len).replace('.0 m', ' m'), 16 + px, h - 8);
}

/* the zoom that frames the scene from a view: its lines fill about 70% of the canvas (perspective brings the near ones out further) */
function fit(sc, view, w, h) {
	const P = project(sc, Object.assign({}, view, {zoom: 1}), w, h); let mx = 1e-6, my = 1e-6;
	for (const it of sc.items) for (const s of it.lines) for (const v of s) { const p = P(v); if (p) { mx = Math.max(mx, Math.abs(p[0] - w / 2)); my = Math.max(my, Math.abs(p[1] - h / 2)) } }
	return Math.max(0.6, Math.min(10, 0.7 * Math.min(w / 2 / mx, h / 2 / my)));
}
const RiftSizeView = {COL, REFS, refById, refLen, edges, bounds, auto, scene, fit, metres, sizeText, refText, ratioText, project, draw};
if (isNode) module.exports = RiftSizeView; else root.RiftSizeView = RiftSizeView;
})(typeof window != 'undefined' ? window : globalThis);
