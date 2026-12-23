/* ===== Rifthelm: Flashpoint: the makers' looks (docs/plan-flashpoint.md Part 2c, item 4; Part 2b, item 4; "The next items",
   entry 6; 0.33.0) =====
   Every item above Standard is worn with its maker's look, and every tier with its own finish:
   - The maker's look: a colour band and a stencilled tag (a square in the maker's colour with its mark on it). A great
     power's colour is its flag's field (Rifthelm's liveries: flags.js), its mark its flag's second colour in the shape of
     its emblem's device (wings, a mountain, an orbit: drawn here as a stencil of plain blocks); a corporation's colour
     is its own hue (fp-gear.js makers), its mark one of six stencils of its own, chosen by its name. Original shapes
     only: no real maker's mark.
   - The tier's finish: Standard plain, as the employer issues it (no band, no tag); Advanced trimmed in bright metal;
     Prototype trimmed, with lit seams in its maker's colour; Contraband scuffed to the metal and unmarked (no band, no
     tag: no maker owns it).
   - Where it shows: on the plates (the frame's maker: a band round the left pauldron, the tag on the left of the chest),
     on the pack (the jump jets' maker: a band round it, the tag on its back) and on each weapon (a band round it, the tag
     on both sides of the receiver). fp-body.js draws the plates and the pack (from forBody), onGun the weapons; the
     fitting screen shows each item's look as a small plate (badge). Looks only: no new hit boxes.
   Pure and deterministic, for node and the page. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Gr = isNode ? require('./fp-gear.js') : root.RiftFpGear, F = isNode ? require('../factions.js') : root.RiftFactions, Fl = isNode ? require('../flags.js') : root.RiftFlags, Me = isNode ? require('../meshes.js') : root.RiftMeshes;
const TIERS = ['std', 'adv', 'pro', 'cb'];
/* the finishes, as the fitting screen names them */
const FINISH = {std: 'Plain, as issued', adv: 'Trimmed in bright metal', pro: 'Trimmed, with lit seams', cb: 'Scuffed and unmarked'};
/* ---------- the marks: blocks in a unit square, x to the right, y down ---------- */
const GLYPHS = {
	wings: [[0, 0.55, 0.2, 0.78], [0.2, 0.36, 0.4, 0.58], [0.4, 0.16, 0.6, 0.38], [0.6, 0.36, 0.8, 0.58], [0.8, 0.55, 1, 0.78]],
	mountain: [[0.38, 0.12, 0.62, 0.34], [0.22, 0.34, 0.78, 0.58], [0.06, 0.58, 0.94, 0.84]],
	orbit: [[0.1, 0.1, 0.9, 0.26], [0.1, 0.74, 0.9, 0.9], [0.1, 0.26, 0.26, 0.74], [0.74, 0.26, 0.9, 0.74], [0.4, 0.4, 0.6, 0.6]],
	bars: [[0.1, 0.1, 0.28, 0.9], [0.41, 0.1, 0.59, 0.9], [0.72, 0.1, 0.9, 0.9]],
	gate: [[0.1, 0.1, 0.9, 0.3], [0.1, 0.3, 0.3, 0.9], [0.7, 0.3, 0.9, 0.9]],
	twin: [[0.1, 0.1, 0.48, 0.48], [0.52, 0.52, 0.9, 0.9]],
	beam: [[0.1, 0.12, 0.9, 0.3], [0.1, 0.7, 0.9, 0.88], [0.41, 0.3, 0.59, 0.7]],
	hook: [[0.1, 0.1, 0.3, 0.9], [0.3, 0.7, 0.9, 0.9], [0.7, 0.4, 0.9, 0.7]],
	stair: [[0.1, 0.6, 0.4, 0.9], [0.35, 0.35, 0.65, 0.65], [0.6, 0.1, 0.9, 0.4]]};
const CORP_GLYPHS = ['bars', 'gate', 'twin', 'beam', 'hook', 'stair'];
function hashStr(t) { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
const rgb = h => { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255] };
const hexOf = c => '#' + c.map(x => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, '0')).join('');
function hsl(h, s, l) { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return hexOf([f(0), f(8), f(4)]) }
const lum = h => { const c = rgb(h).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) };
/* ---------- a maker's look: {maker, band, mark (hex), glyph} ---------- */
const LOOKS = new Map();
function maker(id) {
	if (LOOKS.has(id)) return LOOKS.get(id);
	const mk = Gr.maker(id); let out = null;
	if (mk && mk.kind == 'power') { const S = Fl.spec(F.byId(mk.power)); out = {maker: mk.id, band: S.field, mark: contrast(S.field, S.second) < 1.6 ? S.fim || (lum(S.field) > 0.2 ? '#171a21' : '#f1efe6') : S.second, glyph: GLYPHS[S.device] ? S.device : 'orbit'} }
	else if (mk) { const band = hsl(mk.hue, 35, 45); out = {maker: mk.id, band, mark: '#e8e4d6', glyph: CORP_GLYPHS[hashStr(mk.id + ':mark') % CORP_GLYPHS.length]} }
	LOOKS.set(id, out); return out;
}
/* an item's look, from its reference {id, tier, maker}: null for nothing; {tier} for Standard (plain) and Contraband
   (unmarked); else its tier with its maker's look */
function item(r) {
	if (!r || !r.id) return null; const tier = TIERS.includes(r.tier) ? r.tier : 'std';
	if (tier == 'std' || tier == 'cb') return {tier};
	const m = maker(r.maker); return m ? Object.assign({tier}, m) : {tier: 'std'};
}
/* a suit's looks, from fp-gear.js derive's look ({plate, pack, w: {weapon: ref}}): resolved */
function suit(raw) {
	const L = raw || {}, w = {}; for (const [id, r] of Object.entries(L.w || {})) w[id] = item(r);
	return {plate: item(L.plate), pack: item(L.pack), w};
}
/* a look's part of a mesh's name (two looks alike share their meshes) */
const key = it => !it || it.tier == 'std' ? 's' : it.tier == 'cb' ? 'cb' : it.tier + ':' + it.maker;
/* for fp-body.js: {plate, pack}, each {tier, band, mark (rgb), seam (rgb, lit), rects} or null for plain */
function forBody(L) {
	const one = it => !it || it.tier == 'std' ? null : it.tier == 'cb' ? {tier: 'cb'} : {tier: it.tier, band: rgb(it.band), mark: rgb(it.mark), seam: seamOf(it.band), rects: GLYPHS[it.glyph]};
	return {plate: one(L && L.plate), pack: one(L && L.pack)};
}
/* a lit seam: the maker's colour, lifted towards white so that it glows */
const seamOf = h => { const c = rgb(h), m = Math.max(...c, 0.05); return c.map(x => Math.min(1, 0.35 + 0.65 * x / m * 0.9)) };
/* ---------- the fitting screen's plate (SVG text): 24 × 16, in px wide ---------- */
function badge(r, px, label) {
	const it = item(r); if (!it) return '';
	const w = px || 24, h = Math.round(w * 2 / 3), t = label ? '<title>' + String(label).replace(/[<&>"]/g, c => ({'<': '&lt;', '&': '&amp;', '>': '&gt;', '"': '&quot;'})[c]) + '</title>' : '';
	let s = '<svg class="fp-look fp-look-' + it.tier + '" width="' + w + '" height="' + h + '" viewBox="0 0 24 16" aria-hidden="' + (label ? 'false' : 'true') + '"' + (label ? ' role="img"' : '') + '>' + t;
	if (it.tier == 'cb') return s + '<rect x="0.5" y="0.5" width="23" height="15" rx="2" fill="#34332f" stroke="#57544c"/><path d="M3 4l7 3M12 11l8-5M5 12l4-1M15 3l4 2" stroke="#8a877e" stroke-width="0.8"/></svg>';
	s += '<rect x="0.5" y="0.5" width="23" height="15" rx="2" fill="#4b4f4e" stroke="' + (it.tier == 'std' ? '#5e625f' : '#c8cbc4') + '"/>';
	if (it.tier == 'std') return s + '</svg>';
	s += '<rect x="3" y="1" width="4" height="14" fill="' + it.band + '"/><rect x="10" y="2.5" width="11" height="11" fill="' + it.band + '"/>';
	for (const [x0, y0, x1, y1] of GLYPHS[it.glyph]) s += '<rect x="' + (11 + x0 * 9).toFixed(2) + '" y="' + (3.5 + y0 * 9).toFixed(2) + '" width="' + ((x1 - x0) * 9).toFixed(2) + '" height="' + ((y1 - y0) * 9).toFixed(2) + '" fill="' + it.mark + '"/>';
	if (it.tier == 'pro') s += '<rect x="1.5" y="13.6" width="21" height="1" fill="' + hexOf(seamOf(it.band)) + '"/>';
	return s + '</svg>';
}
/* ---------- on a weapon's mesh (onGun) ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], scl = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const N = (p, s) => Me.noise(p, 1, s || 0);
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const BARE = [0.43, 0.435, 0.43], TRIM = [0.6, 0.61, 0.6];
/* a painted colour as the guns are finished: a quarter less saturated, darker, worn by noise, chipped to the metal */
const painted = c0 => { const m = (c0[0] + c0[1] + c0[2]) / 3, c = c0.map(x => (m + (x - m) * 0.75) * 0.8); return p => { const n1 = N([p[0] * 40, p[1] * 40, p[2] * 30], 5), n2 = N([p[0] * 95, p[1] * 95, p[2] * 70], 9); let k = c.map(x => x * (0.85 + 0.3 * n1)); if (n2 > 0.76) k = mixc(k, BARE, 0.55); return [k[0], k[1], k[2], 0] } };
/* a quad facing n, its corners from a centre and two axes */
function quad(m, c, u, v, n, x0, y0, x1, y1, col) {
	const P = (x, y) => add(add(c, scl(u, x)), scl(v, y)); let a = P(x0, y0), b = P(x1, y0), d = P(x1, y1), e = P(x0, y1);
	if (dot(cross(sub(b, a), sub(d, a)), n) < 0) { const t = b; b = e; e = t }
	const k = q => typeof col == 'function' ? col(q) : col; m.tri(a, b, d, [k(a), k(b), k(d)], n, n, n).tri(a, d, e, [k(a), k(d), k(e)], n, n, n);
}
function box(m, lo, hi, col) {
	const [x0, y0, z0] = lo, [x1, y1, z1] = hi, c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], hx = (x1 - x0) / 2, hy = (y1 - y0) / 2, hz = (z1 - z0) / 2;
	for (const [n, u, v, a, b, d] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1], hx, hy, hz], [[-1, 0, 0], [0, 1, 0], [0, 0, 1], hx, hy, hz], [[0, 1, 0], [1, 0, 0], [0, 0, 1], hy, hx, hz], [[0, -1, 0], [1, 0, 0], [0, 0, 1], hy, hx, hz], [[0, 0, 1], [1, 0, 0], [0, 1, 0], hz, hx, hy], [[0, 0, -1], [1, 0, 0], [0, 1, 0], hz, hx, hy]])
		quad(m, add(c, scl(n, a)), u, v, n, -b, -d, b, d, col);
	return m;
}
/* the tag: a square in the band's colour, the mark on it, a hair off the face; trimmed (a bright rim behind it) above Standard */
function tag(m, c, u, v, n, s, it, rim) {
	const off = k => add(c, scl(n, k));
	if (rim) quad(m, off(0.0008), u, v, n, -s * 0.58, -s * 0.58, s * 0.58, s * 0.58, painted(TRIM));
	quad(m, off(0.0014), u, v, n, -s / 2, -s / 2, s / 2, s / 2, painted(rgb(it.band)));
	for (const [x0, y0, x1, y1] of GLYPHS[it.glyph]) quad(m, off(0.002), u, v, n, (x0 - 0.5) * s * 0.8, (y0 - 0.5) * s * 0.8, (x1 - 0.5) * s * 0.8, (y1 - 0.5) * s * 0.8, painted(rgb(it.mark)));
}
/* where the tag goes on a weapon: the largest flat face on that side of the receiver (behind the front of the muzzle's half),
   with the faces it shares an edge with; {c, ext: [y, z], n} or null */
function sideFace(g, sg, mz) {
	const p = g.p, c4 = g.c; let best = null;
	const tris = [];
	for (let i = 0; i < p.length; i += 9) { const j = i / 9 * 12; if (c4[j + 3] > 0.1) continue;
		const a = [p[i], p[i + 1], p[i + 2]], b = [p[i + 3], p[i + 4], p[i + 5]], d = [p[i + 6], p[i + 7], p[i + 8]], nn = cross(sub(b, a), sub(d, a)), ar = Math.hypot(...nn) / 2; if (ar < 2e-5) continue;
		const nx = nn[0] / (ar * 2), cz = (a[2] + b[2] + d[2]) / 3; if (nx * sg < 0.9 || cz < -0.03 || cz > mz * 0.62) continue;
		tris.push({a, b, d, ar, x: (a[0] + b[0] + d[0]) / 3, y: (a[1] + b[1] + d[1]) / 3}) }
	const up = tris.filter(t => t.y > -0.045);   /* (the receiver rather than the grip, where it has a face) */
	for (const t of up.length ? up : tris) if (!best || t.ar > best.ar * 1.02 || (Math.abs(t.ar - best.ar) <= best.ar * 0.02 && t.x * sg > best.x * sg)) best = t;
	if (!best) return null;
	const same = (q, r) => Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2]) < 1e-5, V = [best.a, best.b, best.d], face = [best];
	for (const t of tris) if (t !== best && Math.abs(t.x - best.x) < 1e-4 && [t.a, t.b, t.d].filter(q => V.some(r => same(q, r))).length >= 2) face.push(t);
	const ys = face.flatMap(t => [t.a[1], t.b[1], t.d[1]]), zs = face.flatMap(t => [t.a[2], t.b[2], t.d[2]]);
	const y0 = Math.min(...ys), y1 = Math.max(...ys), z0 = Math.min(...zs), z1 = Math.max(...zs);
	return {c: [best.x, (y0 + y1) / 2, (z0 + z1) / 2], y0, y1, z0, z1, n: [sg, 0, 0]};
}
/* the weapon's section across z = zb, near height yc: its extent in x and y, from where its triangles cross the plane */
function section(g, zb, yc) {
	const p = g.p, c4 = g.c; let x0 = 1, x1 = -1, y0 = 1, y1 = -1;
	for (let i = 0; i < p.length; i += 9) { if (c4[i / 9 * 12 + 3] > 0.1) continue;
		for (let e = 0; e < 3; e++) { const A = i + e * 3, B = i + ((e + 1) % 3) * 3, za = p[A + 2], zb2 = p[B + 2]; if ((za - zb) * (zb2 - zb) > 0 || za == zb2) continue;
			const t = (zb - za) / (zb2 - za), x = p[A] + (p[B] - p[A]) * t, y = p[A + 1] + (p[B + 1] - p[A + 1]) * t; if (Math.abs(y - yc) > 0.06) continue;
			x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } }
	return x1 > x0 && y1 > y0 ? {x0, x1, y0, y1} : null;
}
/* a weapon's mesh worn with an item's look (it: item()); mz its muzzle. Standard or nothing: the mesh itself; else a copy */
const GUN_CACHE = new WeakMap();
function onGun(g, it, mz) {
	if (!g || !it || it.tier == 'std') return g;
	const k = key(it), C = GUN_CACHE.get(g) || (GUN_CACHE.set(g, {}), GUN_CACHE.get(g)); if (C[k]) return C[k];
	const m = new Me.Mesh(); for (const q of ['p', 'n', 'c']) m[q] = Array.from(g[q]); mz = mz || 0.5;
	if (it.tier == 'cb') {   /* scuffed to the metal, darker, scratched; no band, no tag */
		for (let i = 0; i < m.p.length / 3; i++) { const a = i * 4; if (m.c[a + 3] > 0.1) continue; const P = [m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2]], n1 = N([P[0] * 70, P[1] * 70, P[2] * 45], 21), n2 = N([P[0] * 13, P[1] * 160, P[2] * 9], 4);
			let c = [m.c[a], m.c[a + 1], m.c[a + 2]].map(x => x * 0.84); if (n1 > 0.6) c = mixc(c, BARE, 0.6 * Math.min(1, (n1 - 0.6) / 0.15)); if (n2 > 0.8) c = mixc(c, [0.56, 0.56, 0.55], 0.5); m.c[a] = c[0]; m.c[a + 1] = c[1]; m.c[a + 2] = c[2] }
		return (C[k] = m);
	}
	const faces = [1, -1].map(sg => sideFace(g, sg, mz)).filter(Boolean);
	for (const f of faces) { const ext = Math.min(f.y1 - f.y0, f.z1 - f.z0), s = Math.min(0.03, ext * 0.7); if (s < 0.008) continue;
		const u = [0, 0, -f.n[0]], v = [0, -1, 0];
		tag(m, f.c, u, v, f.n, s, it, true);
		if (it.tier == 'pro') quad(m, add([f.c[0], f.y0 + (f.y1 - f.y0) * 0.2, f.c[2]], scl(f.n, 0.0016)), [0, 0, 1], [0, 1, 0], f.n, -(f.z1 - f.z0) * 0.42, -0.0013, (f.z1 - f.z0) * 0.42, 0.0013, (() => { const c = seamOf(it.band); return [c[0], c[1], c[2], 0.85] })()) }
	/* the band: round the weapon, just ahead of the tag */
	const f0 = faces[0], zb = f0 ? Math.min(f0.z1 - 0.004, f0.c[2] + Math.min(0.03, (f0.z1 - f0.z0) * 0.35) + 0.008) : mz * 0.45, yc = f0 ? f0.c[1] : 0, S = section(g, zb + 0.006, yc);
	if (S && S.x1 - S.x0 > 0.01) { box(m, [S.x0 - 0.0012, S.y0 - 0.0012, zb], [S.x1 + 0.0012, S.y1 + 0.0012, zb + 0.012], painted(rgb(it.band)));
		for (const z of [zb - 0.0025, zb + 0.012]) box(m, [S.x0 - 0.0009, S.y0 - 0.0009, z], [S.x1 + 0.0009, S.y1 + 0.0009, z + 0.0025], painted(TRIM)) }
	return (C[k] = m);
}
const RiftFpLook = {TIERS, FINISH, GLYPHS, CORP_GLYPHS, maker, item, suit, key, forBody, badge, onGun, sideFace, section, seamOf, tag, quad, box};
if (isNode) module.exports = RiftFpLook; else root.RiftFpLook = RiftFpLook;
})(typeof window != 'undefined' ? window : globalThis);
