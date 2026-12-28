/* ===== Rifthelm: unstable ground (L4.4; docs/plan-rifthelm-sites.md, "Risks") =====
   One structure in four at a ruin stands beside a hollow (sites.js layout: `loose`; twice as often on icy worlds and
   giants' moons, half as often on hot ones). A ship that lands over one brings it down: 3 to 8 seconds after touchdown a
   pit opens, 40 to 90 m across and 20 to 60 m deep, and the ship drops into it; how the fall ends is the touchdown rules'
   (landing.js). A second and a half before, the ground rumbles and dust goes up: lifting off then escapes it. The ground
   scan marks loose ground within 1 km. The pit stays open: the site's record keeps which (c), terrain.js digs them again on
   every visit. In its floor is an undercroft, surveyed as a structure is, with a cache of its own and now and then a find.
   The model alone: where the hollows are, how deep, when they go, what lies below. play.js does the rest.
   - A hollow lies beside its structure, up to its foot and not under it, clear of the plazas, the vault, the other
     structures and the guardians with the ground each is levelled on or stands on: a pit never takes one of them down.
     A structure with no such place beside it has none.
   - Every draw has its own seed (hollow:, croft:): no layout moves.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy');

/* floor: how much of the pit's radius is its floor (the rest is its wall); after: seconds from touchdown; warn: seconds of
   warning; mark: how near the ground scan sees one (m), and for how long it looks (s); relics: a Precursor site's
   undercroft, whose good is worth nearly four times as much */
const UG = {depth: [20, 60], floor: 0.7, after: [3, 8], warn: 1.5, mark: 1000, scan: 6, below: 2000, gap: 3, tons: [2, 4], relics: [1, 2], find: 1 / 3};
const span = (r, [a, b]) => a + (b - a) * r();
/* the levelled ground of a plaza and of the vault, with its ramp (play.js groundSites: addFlat) */
const flatOf = r => (r + 3) + (r * 0.5 + 6);

/* a site's hollows: [{n (its structure), c (site metres), r, floor, depth, after}] */
function hollows(site, Lo) {
	const out = [], bit = [];
	if (!Lo.structs) return out;
	for (const p of Lo.plazas) bit.push({c: p.c, r: flatOf(p.r)});
	bit.push({c: Lo.vault.c, r: flatOf(Lo.vault.r * 1.3)});
	for (const st of Lo.structs) {
		if (!st.loose) continue;
		const r = G.rng(G.hashStr('hollow:' + site.id + ':' + st.n + ':' + (site.seed >>> 0))), R = st.loose, d = st.r + R + UG.gap, a0 = r() * 2 * Math.PI, depth = span(r, UG.depth), after = span(r, UG.after);
		for (let k = 0; k < 36; k++) {
			const a = a0 + k * Math.PI / 18, c = [st.c[0] + d * Math.cos(a), st.c[1] + d * Math.sin(a)], far = o => Math.hypot(o.c[0] - c[0], o.c[1] - c[1]) >= o.r + R;
			if (Math.hypot(...c) + R > Lo.radius || !bit.every(far) || !out.every(far) || !Lo.structs.every(o => o == st || far(o)) || !Lo.wardens.every(far)) continue;
			out.push({n: st.n, c, r: R, floor: R * UG.floor, depth, after}); break;
		}
	}
	return out;
}
const BIT = n => 1 << (n - 1);
/* the record's: which are open (c), which undercrofts are surveyed (u) */
const isOpen = (rec, n) => !!(rec && rec.c & BIT(n));
const isDone = (rec, n) => !!(rec && rec.u & BIT(n));
const open = (rec, n) => { if (isOpen(rec, n)) return false; rec.c = (rec.c || 0) | BIT(n); return true };
const done = (rec, n) => { if (!isOpen(rec, n) || isDone(rec, n)) return false; rec.u = (rec.u || 0) | BIT(n); return true };
/* what an undercroft holds: {good, tons}. (Its find is artifacts.js's, slot 'u' and its number) */
function croft(site, n) {
	const r = G.rng(G.hashStr('croft:' + site.id + ':' + n + ':' + (site.seed >>> 0))), pre = site.kind == 'precursor', [a, b] = pre ? UG.relics : UG.tons;
	return {good: pre ? 'Precursor Relics' : 'Artefacts', tons: a + Math.floor(r() * (b - a + 1))};
}
/* what is seen of it on the pit's floor, in sites.js's parts: the chamber's doorway laid bare, and blocks fallen round it */
function parts(site, Lo, h) {
	const r = G.rng(G.hashStr('croftparts:' + site.id + ':' + h.n)), pre = site.kind == 'precursor', c4 = (c, k) => [c[0] * k, c[1] * k, c[2] * k, 0], body = pre ? [0.07, 0.06, 0.09, 0] : c4(Lo.stone, 0.9), dark = pre ? [0.05, 0.04, 0.07, 0] : c4(Lo.stone, 0.55), R = h.floor, w = Math.min(7, R * 0.3), out = [];
	out.push({shape: 'box', c: [-w, 0, 2.5], h: [1.2, 2, 2.5], col: body}, {shape: 'box', c: [w, 0, 2.5], h: [1.2, 2, 2.5], col: body}, {shape: 'box', c: [0, 0, 5.6], h: [w + 1.6, 2.2, 0.7], col: body},
		{shape: 'box', c: [0, 0.6, 2.4], h: [w - 1.2, 0.4, 2.4], col: pre ? [0.62, 0.36, 1, 1] : [0.03, 0.03, 0.03, 0]});
	for (let i = 0; i < 7; i++) { const a = r() * 2 * Math.PI, d = R * (0.6 + 0.35 * r()), s = 0.6 + 1.4 * r(); out.push({shape: 'box', c: [Math.cos(a) * d, Math.sin(a) * d, s * 0.5], h: [s, s * (0.6 + r()), s * 0.6], rot: r() * 3, pitch: (r() - 0.5) * 0.8, roll: (r() - 0.5) * 0.8, col: i % 2 ? dark : body}) }
	return out;
}
/* over a hollow, from its centre's direction and a place's (the world's own axes): metres from its middle */
const from = (dir, d, R) => Math.acos(Math.max(-1, Math.min(1, dir[0] * d[0] + dir[1] * d[1] + dir[2] * d[2]))) * R;

const RiftUnstable = {UG, flatOf, hollows, isOpen, isDone, open, done, croft, parts, from};
if (isNode) module.exports = RiftUnstable; else root.RiftUnstable = RiftUnstable;
})(typeof window != 'undefined' ? window : globalThis);
