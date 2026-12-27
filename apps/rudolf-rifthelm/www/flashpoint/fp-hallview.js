/* ===== Rifthelm: Flashpoint: what the confined places look like (docs/plan-flashpoint.md Part 4c, item 2) =====
   One of fp-halls.js's places as meshes for render.js, made from the very spans that stop feet, sight and shots: every face of
   them that isn't against another is drawn, a metre at a time. Rock and ice are pushed unevenly back into themselves (up to
   0.2 m), never out. What is added on top lies within 8 cm of a surface: ribs on sheet metal, frames round doors, windows and
   crates, beams under roofs, lamps, stripes painted round a drop.
   - The light indoors is the place's own, worked out once at each corner of each face: its lamps, each where nothing stands
     between, and how much open sky is over it. A face under a roof keeps that light whatever the hour; one in the open takes the
     sky's (render.js), and the floodlights' pools at night. light() gives the same for a soldier standing anywhere.
   - (docs/plan-rifthelm-perf.md Part 5) In pieces 14 m square, so that only those ahead of the camera are drawn
     (Part 5 first merged them into 42 m pieces by area, 8 a place and 4 in the market; that is put back: each piece
     is still one plain shader version's mesh, drawn where it is ahead of the camera and with its far version past
     28 m).
   - (0.11.0) Snow only where the place has it; a city's façades with their windows, some lit, a floor every 3.5 m.
   - (0.12.0) A place's own frames round its openings, lit themselves where it says (the Galleries' circuits), and lamps that are
     strips of light along a wall. No rust on the Precursors' stone.
   - (0.35.0) What can be broken (fp-halls.js BREAKS: Bulwark's gates and the wall's weakest stretches) is left out of the place's
     meshes and drawn by itself (breakMesh), in its three steps of wear and broken, so the view shows what the grid has.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Me = isNode ? require('../meshes.js') : root.RiftMeshes, Mo = isNode ? require('./fp-models.js') : root.RiftFpModels;
const N = (x, y, z, s) => Me.noise([x, y, z], 1, s || 0), mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], cl = x => Math.max(0, Math.min(1, x));
const PIECE = 14;   /* (docs/plan-rifthelm-perf.md Part 5: 42 m was put back to 14 m; culled and far-versioned by piece) */
/* what each is made of: its colour; how much it varies; rough: pushed unevenly back; ribs: their spacing (m) */
const MAT = {snow: {c: [0.76, 0.79, 0.83], v: 0.12}, ice: {c: [0.47, 0.64, 0.74], v: 0.4, rough: 0.2}, rock: {c: [0.36, 0.37, 0.39], v: 0.35, rough: 0.2}, metal: {c: [0.4, 0.43, 0.42], v: 0.22, ribs: 1}, panel: {c: [0.5, 0.49, 0.44], v: 0.2, ribs: 1},
	deck: {c: [0.25, 0.265, 0.28], v: 0.25}, rail: {c: [0.56, 0.42, 0.16], v: 0.3}, roof: {c: [0.3, 0.31, 0.32], v: 0.2}, machine: {c: [0.33, 0.35, 0.3], v: 0.3}, hopper: {c: [0.45, 0.35, 0.22], v: 0.3}, pillar: {c: [0.3, 0.31, 0.33], v: 0.2}, pole: {c: [0.3, 0.31, 0.33], v: 0.2},
	crate: {c: [0.42, 0.38, 0.3], v: 0.25}, contain: {c: [0.47, 0.24, 0.16], v: 0.28, ribs: 0.5}, contain2: {c: [0.17, 0.33, 0.37], v: 0.28, ribs: 0.5}, kerb: {c: [0.42, 0.42, 0.4], v: 0.2}, relay: {c: [0.3, 0.31, 0.33], v: 0.2},
	/* (0.11.0) Night Market's: wet paving, brick, plaster, concrete, the stalls, their awnings, carts, tanks */
	paving: {c: [0.27, 0.27, 0.29], v: 0.3, side: 'concrete'}, concrete: {c: [0.38, 0.38, 0.37], v: 0.22}, brick: {c: [0.3, 0.21, 0.18], v: 0.24}, facade: {c: [0.25, 0.21, 0.2], v: 0.3}, plaster: {c: [0.44, 0.41, 0.36], v: 0.22},
	stone: {c: [0.46, 0.45, 0.42], v: 0.2}, parapet: {c: [0.44, 0.42, 0.38], v: 0.2}, stall: {c: [0.42, 0.3, 0.19], v: 0.28}, awning: {c: [0.52, 0.17, 0.14], v: 0.2}, awning2: {c: [0.14, 0.38, 0.33], v: 0.2}, cart: {c: [0.24, 0.29, 0.35], v: 0.25, ribs: 0.5}, tank: {c: [0.36, 0.38, 0.36], v: 0.25, ribs: 0.5},
	/* (0.12.0) the Galleries': the Precursors' dark stone, pilastered every 2 m, its slabs, ledges and core; fallen blocks and rubble; dust */
	grit: {c: [0.4, 0.37, 0.33], v: 0.3, side: 'rubble'}, ruin: {c: [0.25, 0.27, 0.29], v: 0.16, ribs: 2}, slab: {c: [0.29, 0.3, 0.31], v: 0.18}, ledge: {c: [0.22, 0.24, 0.26], v: 0.16}, core: {c: [0.13, 0.15, 0.17], v: 0.12},
	block: {c: [0.31, 0.31, 0.31], v: 0.3, rough: 0.12}, rubble: {c: [0.35, 0.33, 0.31], v: 0.4, rough: 0.2},
	/* (0.13.0) Habitat Ring's: the hull's pale panels, the deck plates, bulkheads in safety yellow, grating, the planters and their crops,
	   consoles, bunks, and the world's own rock where the hull is breached */
	hull: {c: [0.6, 0.62, 0.64], v: 0.12, ribs: 1}, deckplate: {c: [0.29, 0.3, 0.32], v: 0.2, side: 'hull'}, bulkhead: {c: [0.55, 0.45, 0.2], v: 0.2, ribs: 0.5}, grate: {c: [0.34, 0.36, 0.37], v: 0.25},
	planter: {c: [0.33, 0.27, 0.2], v: 0.25}, leaves: {c: [0.2, 0.44, 0.18], v: 0.5, rough: 0.2}, console: {c: [0.19, 0.21, 0.24], v: 0.2}, bunk: {c: [0.38, 0.4, 0.45], v: 0.2}, regolith: {c: [0.42, 0.38, 0.34], v: 0.35, rough: 0.2},
	/* (0.14.0) Corewatch Beacon's: Core Security's slate walls, its white barricades and plinth (its colours: slate, white and amber) */
	slate: {c: [0.27, 0.3, 0.34], v: 0.16, ribs: 1}, ward: {c: [0.72, 0.73, 0.71], v: 0.14},
	/* (0.35.0) what can be broken (never in the place's meshes: breakMesh draws it) */
	gate: {c: [0.3, 0.33, 0.36], v: 0.16}, breach: {c: [0.37, 0.36, 0.34], v: 0.2}};
const FLOOR = [0.31, 0.31, 0.305], SNOW = MAT.snow.c, RUST = [0.3, 0.2, 0.13], STONE = new Set(['ruin', 'slab', 'ledge', 'core', 'block', 'grit']);
/* ---------- the light ---------- */
const RAYS = [[0, 1, 0], [0.6, 0.8, 0], [-0.6, 0.8, 0], [0, 0.8, 0.6], [0, 0.8, -0.6], [0.5, 0.6, 0.6], [-0.5, 0.6, -0.6]];
/* at p (n: the face's normal, or null for a body), at an hour as dark as night (0 to 1: the floodlights are out by day): {e (the lamps' light), s (the share of open sky), d (towards the strongest lamp)} */
function lightAt(F, p, n, lite, night) {
	const q = n ? [p[0] + n[0] * 0.06, p[1] + n[1] * 0.06, p[2] + n[2] * 0.06] : p, e = [0.085, 0.09, 0.1]; let s = 0, best = 0, dir = [0.2, 0.95, 0.2];
	const rays = lite ? RAYS.slice(0, 3) : RAYS; for (const r of rays) if (!F.blocked(q[0], q[1], q[2], q[0] + r[0] * 16, q[1] + r[1] * 16, q[2] + r[2] * 16)) s++; s = cl(s / rays.length * 1.35);
	for (const l of F.LAMPS) { if (l.pole && !(night > 0.05)) continue; const ly = l.pole ? l.y + 0.45 : l.y - 0.14, d = [l.x - q[0], ly - q[1], l.z - q[2]], L = Math.hypot(...d), reach = l.pole ? 24 : 11; if (L > reach) continue; const u = d.map(x => x / L), c = n ? 0.25 + 0.75 * (u[0] * n[0] + u[1] * n[1] + u[2] * n[2]) : 0.7; if (c <= 0) continue; if (F.blocked(q[0], q[1], q[2], l.x, ly, l.z)) continue;
		const k = (l.pole ? night : 1) * l.k * c * (1 - L / reach) * 2.1 / (1 + L * L * (l.pole ? 0.025 : 0.07)); for (let i = 0; i < 3; i++) e[i] += k * l.col[i]; if (k > best) { best = k; dir = u } }
	/* (right under a lamp no brighter than the eye would let it be) */
	const m = 1 + 0.3 * Math.max(0, Math.max(...e) - 0.6); return {e: e.map(x => x / m), s, d: dir} }
/* ---------- the meshes ----------
   o: {night (0 to 1), lite, far}; returns [{id, mesh, c (its middle), r (its radius)}]
   (0.11.2) far: each piece as it is seen from afar (the view draws it past 28 m): tops and undersides in squares of 2 m where
   a 2 m square is all one, sides in one face from foot to top, and none of the small things (ribs, frames, beams, stripes,
   unlit trims); lit windows and lamps stay. The halls are 240,000 to 310,000 points: most of them far off */
function build(F, o) {
	o = o || {}; const G = F.grid, {X0, Z0, NX, NZ, K, n, lo, hi, mt, MATS} = G, GS = F.GS, pieces = {}, seen = new Map(), night = o.night || 0;
	const piece = (x, z) => { const i = Math.floor(x / PIECE), j = Math.floor(z / PIECE), k = i + ',' + j; return pieces[k] || (pieces[k] = {m: new Me.Mesh(), i, j}) };
	/* a point's light, kept: the corners of faces meet */
	const litAt = (p, nn) => { const k = Math.round(p[0] * 60) + ',' + Math.round(p[1] * 60) + ',' + Math.round(p[2] * 60) + ',' + nn.join(); let v = seen.get(k); if (!v) seen.set(k, v = lightAt(F, p, nn, o.lite, night)); return v };
	/* a surface colour under that light, as a vertex's colour: the share of it that is the place's own light as its alpha */
	const under = (c, p, nn, at) => { const l = litAt(at || p, nn), lum = Math.min(0.8, night * 0.75 * (l.e[0] + l.e[1] + l.e[2] - 0.275)), own = [0, 1, 2].map(i => Math.min(1, c[i] * l.e[i] * 1.25)), k = l.s * (1 - 0.5 * lum); const a = Math.max(1 - k, lum * k); return [c[0] * k + own[0] * (1 - k), c[1] * k + own[1] * (1 - k), c[2] * k + own[2] * (1 - k), a] };
	/* what a place on a surface looks like before its light */
	const SNOWY = F.SNOW !== false, G0 = F.GROUND || 'snow';
	const paint = (name, p, nn) => { const M = MAT[name], v1 = N(p[0] * 0.8, p[1] * 0.8, p[2] * 0.8, 3), v2 = N(p[0] * 2.7, p[1] * 2.7, p[2] * 2.7, 9); let c = M.c;
		if (SNOWY && (name == 'snow' || name == 'roof')) { if (nn[1] > 0.5) { const sky = F.open(p[0], p[1] + 0.05, p[2]); c = sky ? (name == 'snow' ? mixc(SNOW, [0.5, 0.5, 0.5], cl((v1 - 0.5) * 1.8)) : mixc(SNOW, M.c, cl((v1 - 0.6) * 2))) : FLOOR } else if (name == 'snow') c = MAT.rock.c }
		else if (SNOWY && nn[1] > 0.5 && name != 'deck' && F.open(p[0], p[1] + 0.05, p[2])) c = mixc(c, SNOW, 0.75 * cl(v1 * 1.6));   /* (snow lies on what faces the sky) */
		if (name == 'ice') c = mixc(mixc(c, [0.2, 0.32, 0.4], cl((v2 - 0.5) * 2.6)), [0.78, 0.88, 0.93], cl((0.42 - v1) * 3));   /* (dark veins and frosted faces) */
		c = c.map(x => x * (1 - M.v / 2 + M.v * (0.6 * v1 + 0.4 * v2)));
		if (!M.rough && name != 'snow' && !STONE.has(name) && Math.abs(nn[1]) < 0.5) { const g = p[1] - Math.floor(p[1] / 3.5) * 3.5; c = mixc(c, RUST, 0.45 * cl((v2 - 0.55) * 2.5) + 0.25 * cl(0.5 - g)) }   /* (rust, and dirt at the foot of a wall) */
		return c };
	/* rock and ice, pushed back: by the same amount wherever faces meet, none where they meet anything else */
	const rough = i => i >= 0 && !!MAT[MATS[i]].rough, matIn = (x, y, z) => { const c = F.cell(x, z); if (c < 0) return -2; for (let i = c * K, m = i + n[c]; i < m; i++) if (y > lo[i] && y < hi[i]) return mt[i]; return -1 };
	const pushed = new Map(), push = p => { const k = p.map(x => Math.round(x * 4)).join(); let v = pushed.get(k); if (v) return v; let go = [0, 0, 0], ok = true, e = 0.12; for (const a of [-e, e]) for (const b of [-e, e]) for (const c of [-e, e]) { const m = matIn(p[0] + a, p[1] + b, p[2] + c); if (m == -1) continue; if (m >= 0 && !rough(m)) ok = false; go = [go[0] + a, go[1] + b, go[2] + c] }
		const L = Math.hypot(...go); if (!ok || L < 1e-6 || p[1] > 12) v = p; else { const d = 0.2 * N(p[0] * 1.7, p[1] * 1.7, p[2] * 1.7, 41); v = [p[0] + go[0] / L * d, p[1] + go[1] / L * d * 0.6, p[2] + go[2] / L * d] } pushed.set(k, v); return v };
	const face = (name, P, nn) => { const r = MAT[name].rough, m = piece((P[0][0] + P[2][0]) / 2, (P[0][2] + P[2][2]) / 2).m, mid = [0, 1, 2].map(i => (P[0][i] + P[2][i]) / 2);
		const at = p => [p[0] + (mid[0] - p[0]) * 0.03, p[1] + (mid[1] - p[1]) * 0.03, p[2] + (mid[2] - p[2]) * 0.03];   /* (looked at from just inside the face: a corner's own edge doesn't shade it) */
		const c = P.map(p => under(paint(name, p, nn), p, nn, at(p)));
		if (!r) { m.tri(P[0], P[1], P[2], [c[0], c[1], c[2]], nn, nn, nn).tri(P[0], P[2], P[3], [c[0], c[2], c[3]], nn, nn, nn); return }
		const q = P.map(push), nor = (a, b, d) => { const u = b.map((x, i) => x - a[i]), w = d.map((x, i) => x - a[i]), k = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...k) || 1, s = k[0] * nn[0] + k[1] * nn[1] + k[2] * nn[2] < 0 ? -1 : 1; return k.map(x => x / l * s) };
		for (const [a, b, d] of [[0, 1, 2], [0, 2, 3]]) { const k = nor(q[a], q[b], q[d]), f = 0.5 + 0.95 * cl(0.5 + 0.5 * (k[0] * 0.5 + k[1] * 0.7 + k[2] * 0.3)); m.tri(q[a], q[b], q[d], [a, b, d].map(i => [c[i][0] * f, c[i][1] * f, c[i][2] * f, c[i][3]]), k, k, k) } };
	/* a small box laid on a surface: its light the surface's own */
	const trim = (x0, y0, z0, x1, y1, z1, col, glow) => { if (o.far && !glow) return; const m = piece((x0 + x1) / 2, (z0 + z1) / 2).m; Mo.box(m, [x0, y0, z0], [x1, y1, z1], (p, nn) => glow ? [...col, 1] : under(col.map(v => v * (0.85 + 0.3 * N(p[0] * 2, p[1] * 2, p[2] * 2, 5))), p, nn)) };
	/* every face: tops and undersides in squares of up to a metre, sides a metre high at a time */
	const SKIP = new Set((F.BREAKS || []).map(b => MATS.indexOf(b.m)));   /* (0.35.0: what can be broken is drawn by itself) */
	const spansIn = c => { const a = []; for (let i = c * K, m = i + n[c]; i < m; i++) if (!SKIP.has(mt[i])) a.push([lo[i], hi[i], mt[i]]); return a };
	const lone = (a, b, L) => { let f = [[a, b]]; for (const s of L) f = f.flatMap(g => s[1] <= g[0] || s[0] >= g[1] ? [g] : [[g[0], s[0]], [s[1], g[1]]].filter(h => h[1] - h[0] > 1e-4)); return f };   /* (what of a to b none of L covers) */
	/* (the tops and undersides of the cells from (i, j), B by B of them: which of them each top or underside covers, as bits) */
	const flats = (i, j, B) => { const flat = new Map(); for (let a = 0; a < B; a++) for (let b = 0; b < B; b++) { if (i + a >= NX || j + b >= NZ) continue; const c = (i + a) * NZ + j + b, q = a + b * B, L = spansIn(c);
		L.forEach((s, k) => { if (!(L[k + 1] && L[k + 1][0] - s[1] < 1e-4) && s[1] > -15) { const key = 't' + s[1] + ',' + s[2]; flat.set(key, (flat.get(key) || 0) + 2 ** q) } if (k && !(s[0] - L[k - 1][1] < 1e-4)) { const key = 'b' + s[0] + ',' + s[2]; flat.set(key, (flat.get(key) || 0) + 2 ** q) } }) } return flat };
	const BIG = o.far ? 4 : 2;
	for (let i = 0; i < NX; i += BIG) for (let j = 0; j < NZ; j += BIG) {
		const flat = flats(i, j, BIG);
		for (const [key, bits] of flat) { const [y, m] = key.slice(1).split(',').map(Number), up = key[0] == 't', nn = [0, up ? 1 : -1, 0], name = MATS[m]; if (name == 'relay' || (up && y > 5.6 && (name == 'rock' || name == 'facade')) || (up && y > 7.4 && (name == 'hull' || name == 'regolith'))) continue;   /* (nobody sees the cliffs' tops, nor the habitat's roof) */
			const put = (a, b, w, h) => face(name, [[a, y, b], [a + w, y, b], [a + w, y, b + h], [a, y, b + h]], nn), rough = MAT[name].rough;
			if (BIG == 4 && bits == 65535) { put(X0 + i * GS, Z0 + j * GS, 4 * GS, 4 * GS); continue }
			/* by squares of two cells: whole (and smooth, or far) in one face, else a cell at a time */
			for (let sa = 0; sa < BIG; sa += 2) for (let sb = 0; sb < BIG; sb += 2) { let q4 = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) if (Math.floor(bits / 2 ** (sa + a + (sb + b) * BIG)) % 2) q4 |= 1 << (a + b * 2);
				const x = X0 + (i + sa) * GS, z = Z0 + (j + sb) * GS;
				if (q4 == 15 && (!rough || o.far)) put(x, z, 2 * GS, 2 * GS); else for (let q = 0; q < 4; q++) if (q4 >> q & 1) put(x + (q & 1) * GS, z + (q >> 1) * GS, GS, GS) } } }
	/* (what of a cell's sides shows towards (a, b): [material, from, to], in pieces) */
	const bare = (i, j, a, b) => { const i2 = i + a, j2 = j + b; if (i >= NX || j >= NZ || i2 < 0 || j2 < 0 || i2 >= NX || j2 >= NZ) return []; const O = spansIn(i2 * NZ + j2), out = []; for (const s of spansIn(i * NZ + j)) if (MATS[s[2]] != 'relay') for (const g of lone(Math.max(-5, s[0]), s[1], O)) if (g[1] - g[0] > 1e-3) out.push([MATS[s[2]], g[0], g[1]]); return out };
	for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (let i = 0; i < NX; i += a ? 1 : 2) for (let j = 0; j < NZ; j += a ? 2 : 1) {
		const one = bare(i, j, a, b), two = a ? bare(i, j + 1, a, b) : bare(i + 1, j, a, b), same = g => h => h[0] == g[0] && Math.abs(h[1] - g[1]) < 1e-3 && Math.abs(h[2] - g[2]) < 1e-3;
		const side = (name, g0, g1, k, w) => { const ex = X0 + (i + (a > 0 ? 1 : 0) + (a ? 0 : k)) * GS, ez = Z0 + (j + (b > 0 ? 1 : 0) + (a ? k : 0)) * GS, x1 = a ? ex : ex + w, z1 = a ? ez + w : ez;
			for (let y = g0; y < g1 - 1e-4;) { const e = o.far ? g1 : Math.min(g1, Math.floor(y + 1 + 1e-4)); face(name == G0 ? MAT[G0].side || 'rock' : name, [[ex, y, ez], [x1, y, z1], [x1, e, z1], [ex, e, ez]], [a, 0, b]); y = e }
			/* sheet metal's ribs */
			const rib = MAT[name].ribs; if (rib && !o.lite && !o.far && g1 - g0 > 0.6) for (let q = 0; q < w - 1e-6; q += GS) { const v = (a ? ez : ex) + q; if (Math.abs(v / rib - Math.round(v / rib)) > 1e-6) continue; const t = 0.035, d = 0.05, col = MAT[name].c.map(v => v * 0.82), A = a ? [ex, v - d] : [v - d, ez], Z = a ? [ex + a * t, v + d] : [v + d, ez + b * t];
				/* (its front and its two flanks; the rest can't be seen) */
				const R = (P, nn) => { const m = piece(P[0][0], P[0][2]).m, c = P.map(p => under(col, p, nn)); m.tri(P[0], P[1], P[2], [c[0], c[1], c[2]], nn, nn, nn).tri(P[0], P[2], P[3], [c[0], c[2], c[3]], nn, nn, nn) };
				const up = (x2, z2, x3, z3, nn) => R([[x2, g0, z2], [x3, g0, z3], [x3, g1, z3], [x2, g1, z2]], nn); a ? (up(Z[0], A[1], Z[0], Z[1], [a, 0, 0]), up(A[0], A[1], Z[0], A[1], [0, 0, -1]), up(A[0], Z[1], Z[0], Z[1], [0, 0, 1])) : (up(A[0], Z[1], Z[0], Z[1], [0, 0, b]), up(A[0], A[1], A[0], Z[1], [-1, 0, 0]), up(Z[0], A[1], Z[0], Z[1], [1, 0, 0])) } };
		for (const g of one) { const t = two.findIndex(same(g)); if (t >= 0 && g[0] != G0 && (!MAT[g[0]].rough || g[1] >= -0.01)) { two.splice(t, 1); side(...g, 0, 2 * GS) } else side(...g, 0, GS) } for (const g of two) side(...g, 1, GS) }
	/* frames round the openings: amber round a door, plain round a window */
	const FR = F.FRAME; for (const q of F.OPENINGS) { const col = q.door ? (FR ? FR.door : [0.6, 0.43, 0.13]) : (FR ? FR.win : [0.2, 0.21, 0.22]), w = 0.09, t = 0.045, lit = !!(FR && FR.glow); for (const [f0, f1] of [[q.t0 - t, q.t0], [q.t1, q.t1 + t]]) { const put = (a, b, y0, y1) => q.along ? trim(a, y0, f0, b, y1, f1, col, lit) : trim(f0, y0, a, f1, y1, b, col, lit); put(q.a - w, q.a, q.y0, q.y1 + w); put(q.b, q.b + w, q.y0, q.y1 + w); put(q.a, q.b, q.y1, q.y1 + w); if (!q.door) put(q.a, q.b, q.y0 - w, q.y0) } }
	/* crates, containers and hoppers: their edges framed */
	if (!o.lite) for (const b of F.BOXES) { if (!['crate', 'contain', 'contain2', 'hopper', 'machine', 'cart', 'stall'].includes(b.m)) continue; const col = MAT[b.m].c.map(v => v * (b.m == 'crate' ? 1.25 : 0.7)), w = 0.1, t = 0.03, {x0, x1, z0, z1, y0, y1} = b;
		for (const x of [x0, x1]) for (const z of [z0, z1]) trim(x == x0 ? x - t : x - w, y0, z == z0 ? z - t : z - w, x == x0 ? x + w : x + t, y1, z == z0 ? z + w : z + t, col);
		for (const z of [z0, z1]) for (const y of [y0, y1 - w]) trim(x0, y, z == z0 ? z - t : z - 0.001, x1, y + w, z == z0 ? z + 0.001 : z + t, col); for (const x of [x0, x1]) for (const y of [y0, y1 - w]) trim(x == x0 ? x - t : x - 0.001, y, z0, x == x0 ? x + 0.001 : x + t, y + w, z1, col) }
	/* beams under the roofs and floors they carry */
	for (const b of F.BOXES) { if (!(b.m == 'roof' || b.m == 'deck') || b.y0 < 2.5 || b.y1 - b.y0 > 0.6) continue; const along = b.x1 - b.x0 > b.z1 - b.z0, L0 = along ? b.x0 : b.z0, L1 = along ? b.x1 : b.z1, w0 = (along ? b.z0 : b.x0) + 0.6, w1 = (along ? b.z1 : b.x1) - 0.6; for (let q = L0 + 1.25; q < L1 - 0.5; q += 2.5) along ? trim(q - 0.07, b.y0 - 0.08, w0, q + 0.07, b.y0, w1, [0.22, 0.23, 0.24]) : trim(w0, b.y0 - 0.08, q - 0.07, w1, b.y0, q + 0.07, [0.22, 0.23, 0.24]) }
	/* (0.11.0) a city's façades: their windows, lit or dark, a floor every 3.5 m and one every 3 m along; the ground floor's shop fronts */
	for (const b of F.BOXES) { if (b.m != 'facade') continue; for (const [nx, nz, at, a0, a1] of [[-1, 0, b.x0, b.z0, b.z1], [1, 0, b.x1, b.z0, b.z1], [0, -1, b.z0, b.x0, b.x1], [0, 1, b.z1, b.x0, b.x1]]) {
		const ox = nx ? at + nx * 0.3 : (a0 + a1) / 2, oz = nz ? at + nz * 0.3 : (a0 + a1) / 2; if (!F.open(ox, 5, oz) || F.cell(ox, oz) < 0 || Math.abs(ox) > F.HX + 1 || Math.abs(oz) > F.HZ + 1) continue;
		for (let q = a0 + 1.5; q < a1 - 1; q += 3) for (const [y0, y1] of [[0.7, 2.5], [4.3, 5.7], [7.8, 9.2]]) { if (F.solid(nx ? at + nx * 0.3 : q, y0 + 0.5, nz ? at + nz * 0.3 : q)) continue; const h = N(q * 0.37, y0, at * 0.29, 61), on = y0 < 1 ? h > 0.35 : h > 0.5, warm = N(q, y0 * 3, at, 67) > 0.4;
			const col = on ? (warm ? [1, 0.78, 0.48] : [0.62, 0.8, 1]).map(v => v * (0.55 + 0.4 * h)) : [0.05, 0.055, 0.065], w = y0 < 1 ? 1.1 : 0.6, e = 0.03;
			if (nx) trim(at + (nx > 0 ? 0 : -e), y0, q - w, at + (nx > 0 ? e : 0), y1, q + w, col, on); else trim(q - w, y0, at + (nz > 0 ? 0 : -e), q + w, y1, at + (nz > 0 ? e : 0), col, on) } } }
	/* the lamps */
	for (const l of F.LAMPS) { const c = l.col.map(v => 0.25 + 0.75 * v); if (l.strip) { const a = l.along == 'x' ? l.strip / 2 : 0.04, b = l.along == 'x' ? 0.04 : l.strip / 2; trim(l.x - a, l.y - 0.035, l.z - b, l.x + a, l.y + 0.035, l.z + b, c, true) } else if (l.pole) trim(l.x - 0.28, l.y + 0.02, l.z - 0.28, l.x + 0.28, l.y + 0.16, l.z + 0.28, c, true); else { const a = l.along == 'x' ? 0.55 : 0.09, b = l.along == 'x' ? 0.09 : 0.55; trim(l.x - a, l.y - 0.07, l.z - b, l.x + a, l.y - 0.001, l.z + b, c, true) } }
	/* stripes round a drop: half a metre wide, on the floor there is */
	for (const k of F.MARKS) for (let x = k.x0; x < k.x1; x += 0.5) for (let z = k.z0; z < k.z1; z += 0.5) { const c = F.cell(x + 0.25, z + 0.25), on = q => Math.abs(F.groundAt(q[0], q[1], k.y) - k.y) < 0.01; if (c < 0 || !on([x + 0.25, z + 0.25]) || F.solid(x + 0.25, k.y + 0.3, z + 0.25) || ![[-0.25, 0.25], [0.75, 0.25], [0.25, -0.25], [0.25, 0.75]].some(([a, b]) => !on([x + a, z + b]))) continue;
		for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) trim(x + i * 0.25, k.y, z + j * 0.25, x + i * 0.25 + 0.25, k.y + 0.008, z + j * 0.25 + 0.25, (i + j) % 2 ? [0.12, 0.12, 0.12] : [0.75, 0.55, 0.1]) }
	const out = Object.entries(pieces).map(([k, p]) => { let y0 = 1e9, y1 = -1e9; const P = p.m.p; for (let i = 1; i < P.length; i += 3) { if (P[i] < y0) y0 = P[i]; if (P[i] > y1) y1 = P[i] } return {id: 'hall:' + F.id + ':' + k, mesh: p.m, c: [(p.i + 0.5) * PIECE, (y0 + y1) / 2, (p.j + 0.5) * PIECE], r: Math.hypot(PIECE * 0.7072, (y1 - y0) / 2)} });
	return out }
/* ---------- a soldier's light ----------
   V: where what's been worked out is kept (a metre at a time); sky: {col, amb, dir} of the hour; returns {lc, ac, light, amb} for
   an item (render.js lc and ac), or null out in the open */
function light(F, V, x, y, z, sky) {
	const k = Math.round(x) + ',' + Math.round(y) + ',' + Math.round(z), M = V.probes || (V.probes = new Map()); let q = M.get(k); if (!q) { if (M.size > 4000) M.clear(); q = lightAt(F, [x, y + 1.1, z], null, true, sky.night || 0); M.set(k, q) }
	if (q.s > 0.95 && !(sky.night > 0.3)) return null; const s = q.s, e = q.e;
	const lc = [0, 1, 2].map(i => sky.col[i] * s * s + e[i] * 1.5 * (1 - s * 0.6)), ac = [0, 1, 2].map(i => sky.amb[i] * s + e[i] * 0.95 * (1 - s * 0.6));
	const d = [0, 1, 2].map(i => sky.dir[i] * s + q.d[i] * (1 - s)), l = Math.hypot(...d) || 1; return {lc, ac, light: d.map(v => v / l)} }
/* the pieces to draw: those not wholly behind the camera, or wholly out of its view */
function ahead(list, C) { const half = C.fov * Math.PI / 360, wide = Math.atan(Math.tan(half) * 2.4) + 0.05; return list.filter(p => { const d = [p.c[0] - C.p[0], p.c[1] - C.p[1], p.c[2] - C.p[2]], L = Math.hypot(...d); if (L < p.r + 1) return true; const a = Math.acos(Math.max(-1, Math.min(1, (d[0] * C.f[0] + d[1] * C.f[1] + d[2] * C.f[2]) / L))); return a < wide + Math.asin(Math.min(1, p.r / L)) }) }
/* ---------- (0.35.0) what can be broken, as it stands ----------
   br: one of the place's BREAKS; step 0 whole, 1 worn, 2 badly worn, 3 broken. A gate: a slab of plate between its posts, ribbed
   every metre, banded in Core Security's amber, its mark (a wall of white blocks) on its outer face; worn, scorched, its ribs bent
   in; badly worn, holed through to the dark, its top torn. The wall's weak stretch: old blockwork in courses under the walkway;
   worn, cracked and chipped; badly worn, blocks fallen out, rods showing. Broken, what is left lies at its foot (nothing that stops
   feet: the grid has it gone). Colours as items take them (render.js), dulled */
function breakMesh(br, step) {
	const m = new Me.Mesh(), {x0, x1, z0, z1, y0, y1} = br, r = Fdr(br.id.length * 131 + step * 17 + 7), W = x1 - x0, D = z1 - z0;
	const B = (a, b, c) => Mo.box(m, a, b, p => { const v = 0.9 + 0.2 * N(p[0] * 1.3, p[1] * 1.3, p[2] * 1.3, 5); return [c[0] * v, c[1] * v, c[2] * v, 0] });
	const DARK = [0.035, 0.035, 0.04], SOOT = [0.09, 0.085, 0.085], AMBER = [0.82, 0.55, 0.17], WHITE = [0.7, 0.71, 0.69], RUST = [0.32, 0.2, 0.12], e = 0.03;
	if (br.kind == 'gate') { const P = MAT.gate.c, ribs = Math.round(W);
		if (step < 3) {
			/* the slab, in a column a metre wide at a time (the top torn when badly worn) */
			for (let i = 0; i < ribs; i++) { const a = x0 + i * W / ribs, b = a + W / ribs, top = step == 2 ? y1 - (r() < 0.5 ? 0.15 + r() * 0.45 : 0) : y1; B([a, y0, z0 + 0.05], [b, top, z1 - 0.05], P) }
			/* ribs on both faces, bent in where worn; the amber bands; the mark */
			for (let i = 0; i <= ribs; i++) { const x = x0 + i * W / ribs, bend = step ? (r() < 0.25 * step ? -0.06 - r() * 0.05 * step : 0) : 0; for (const [f, s] of [[z0, -1], [z1, 1]]) B([x - 0.07, y0, Math.min(f, f + s * (0.06 + bend))], [x + 0.07, y1 - 0.05, Math.max(f, f + s * (0.06 + bend))], P.map(v => v * 0.82)) }
			for (const [ya, yb] of [[0.95, 1.2], [3.35, 3.6]]) for (const [f, s] of [[z0, -1], [z1, 1]]) for (let i = 0; i < ribs; i++) { if (step && r() < 0.18 * step) continue; const a = x0 + i * W / ribs + 0.08, b = a + W / ribs - 0.16; B([a, ya, Math.min(f, f + s * e)], [b, yb, Math.max(f, f + s * e)], AMBER) }
			const cx = (x0 + x1) / 2; for (let row = 0; row < 3; row++) for (let k = 0; k < 3 - (row == 2 ? 1 : 0); k++) { const a = cx - 0.75 + k * 0.5 + (row % 2) * 0.25, y = 1.6 + row * 0.38; B([a, y, z0 - e * 1.4], [a + 0.44, y + 0.32, z0], WHITE) }
			/* scorches, and holes through to the dark */
			for (let k = 0; k < step * 5; k++) { const x = x0 + 0.3 + r() * (W - 0.9), y = 0.3 + r() * 3.2, w = 0.3 + r() * 0.7, h = 0.2 + r() * 0.6; B([x, y, z0 - e * 1.8], [x + w, y + h, z0], SOOT) }
			/* (the inner face too: a blow comes through as a bulge, scorched; a hole shows on both faces) */
			for (let k = 0; k < step * 2; k++) { const x = x0 + 0.3 + r() * (W - 1.2), y = 0.5 + r() * 2.8, w = 0.4 + r() * 0.8, h = 0.3 + r() * 0.6; B([x, y, z1], [x + w, y + h, z1 + 0.05 + 0.04 * step], P.map(v => v * 0.6)); B([x + 0.1, y + 0.1, z1 + 0.05 + 0.04 * step], [x + w - 0.1, y + h - 0.1, z1 + 0.06 + 0.04 * step], SOOT) }
			if (step == 2) for (let k = 0; k < 4; k++) { const x = x0 + 0.5 + r() * (W - 1.5), y = 0.6 + r() * 2.4, w = 0.35 + r() * 0.5, h = 0.25 + r() * 0.45; B([x, y, z0 - e * 2.2], [x + w, y + h, z0], DARK); B([x, y, z1], [x + w, y + h, z1 + e * 2.2], DARK); B([x - 0.05, y + h, z0 - 0.12], [x + w + 0.05, y + h + 0.05, z0], P.map(v => v * 0.7)) } }
		else { /* broken: its leaves down, bent, a stub at each post, plate strewn */
			B([x0, 0, z0], [x0 + 0.5, 0.9, z1], P); B([x1 - 0.5, 0, z0], [x1, 1.3, z1], P);
			for (const [a, b, z, h] of [[x0 + 0.6, x0 + W * 0.45, z0 - 2.6, 0.18], [x0 + W * 0.52, x1 - 0.8, z0 - 3.4, 0.14]]) { B([a, 0, z], [b, h, z + 1.6], P.map(v => v * 0.8)); B([a + 0.4, h, z + 0.4], [a + 1.2, h + 0.03, z + 0.7], AMBER); B([b - 1.5, h, z + 0.1], [b - 0.6, h + 0.25, z + 0.5], SOOT) }
			for (let k = 0; k < 9; k++) { const x = x0 + r() * W, z = z0 - 0.5 - r() * 4, s = 0.15 + r() * 0.35; B([x, 0, z], [x + s, s * 0.4, z + s * 0.8], k % 3 ? P.map(v => v * 0.7) : SOOT) } } }
	else { const P = MAT.breach.c, rows = Math.round((y1 - y0) / 0.5);
		if (step < 3) {
			B([x0, y0, z0 + 0.04], [x1, y1, z1 - 0.04], P.map(v => v * 0.7));
			/* the blocks, a course every half metre, every other one set over by half a block; worn ones chipped and cracked, badly
			   worn ones fallen out (the dark behind, a rod across) */
			for (let row = 0; row < rows; row++) for (const [f, s] of [[z0, -1], [z1, 1]]) for (let a = x0 - (row % 2) * 0.5; a < x1 - 1e-6; a += 1) { const b0 = Math.max(x0, a) + 0.02, b1 = Math.min(x1, a + 1) - 0.02, y = y0 + row * 0.5 + 0.02, tone = 0.85 + 0.3 * r();
				if (step == 2 && r() < 0.16) { B([b0, y, Math.min(f, f + s * 0.01)], [b1, y + 0.46, Math.max(f, f + s * 0.01)], DARK); if (r() < 0.6) B([b0, y + 0.2, Math.min(f, f + s * 0.05)], [b1, y + 0.24, Math.max(f, f + s * 0.05)], RUST); continue }
				B([b0, y, Math.min(f, f + s * 0.04)], [b1, y + 0.46, Math.max(f, f + s * 0.04)], P.map(v => v * tone));
				if (step && r() < 0.12 * step) { const c = b0 + r() * (b1 - b0 - 0.3); B([c, y + 0.25, Math.min(f, f + s * 0.05)], [c + 0.3, y + 0.46, Math.max(f, f + s * 0.05)], SOOT) } }
			/* cracks: down the courses, a block at a time */
			if (step) for (let k = 0; k < step * 3; k++) { let x = x0 + 0.4 + r() * (W - 0.8); const f = r() < 0.5 ? [z0, -1] : [z1, 1]; for (let y = y0 + 0.2 + r() * 1.5; y < y1 - 0.3 && r() < 0.88; y += 0.25) { x += (r() - 0.5) * 0.18; B([x, y, Math.min(f[0], f[0] + f[1] * 0.055)], [x + 0.04, y + 0.27, Math.max(f[0], f[0] + f[1] * 0.055)], DARK) } } }
		else { /* broken: its blocks in heaps at its foot, either side, a stub of the course at each end */
			for (const [a, b] of [[x0, x0 + 0.5], [x1 - 0.5, x1]]) B([a, 0, z0], [b, 0.5 + r() * 0.6, z1], P);
			for (let k = 0; k < 26; k++) { const x = x0 + r() * (W - 0.6), z = (r() < 0.5 ? z0 - 0.2 - r() * 1.8 : z1 + r() * 1.4), h = 0.18 + r() * 0.3, y = r() < 0.3 ? 0.2 : 0; B([x, y, z], [x + 0.5 + r() * 0.4, y + h, z + 0.35 + r() * 0.3], P.map(v => v * (0.75 + 0.3 * r()))) }
			for (let k = 0; k < 4; k++) { const x = x0 + 0.4 + r() * (W - 0.8); B([x, 0.1, z0 - 0.6], [x + 0.03, 0.14, z1 + 0.6], RUST) } } }
	return m }
const Fdr = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
const RiftFpHallView = {breakMesh, build, light, lightAt, ahead, MAT, PIECE};
if (isNode) module.exports = RiftFpHallView; else root.RiftFpHallView = RiftFpHallView;
})(typeof window != 'undefined' ? window : globalThis);
