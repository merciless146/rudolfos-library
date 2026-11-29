/* Ember Reach's template tool (0.7.7): unfolds the game's own models into flat 2D templates (charts packed on a square:
   SVG, PNG via rsvg-convert, OBJ with the UVs). GPL-2.0-or-later. */
'use strict';
const fs = require('fs'), path = require('path');
const WWW = path.join(__dirname, '..', '..', 'apps/rudolf-emberreach/www'), req = n => require(path.join(WWW, n));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] };
/* parts: [{name, mesh}] -> triangles with part names and colours */
function trisOf(parts) {
	const T = [];
	for (const {name, mesh} of parts) {
		const p = mesh.p, c = mesh.c;
		for (let i = 0; i < p.length / 9; i++) {   /* (t.src: the triangle's place in its part's mesh) */
			const v = [0, 1, 2].map(k => [p[i * 9 + k * 3], p[i * 9 + k * 3 + 1], p[i * 9 + k * 3 + 2]]);
			const n = cross(sub(v[1], v[0]), sub(v[2], v[0])), area = len(n) / 2; if (area < 1e-6) continue;
			T.push({src: i, v, n: norm(n), area, col: [c[i * 12], c[i * 12 + 1], c[i * 12 + 2]], glow: c[i * 12 + 3] || 0, part: name});
		}
	}
	return T;
}
/* welded vertex ids and the edges between triangles (within a part) */
function topo(T) {
	const ids = new Map(), key = v => v.map(x => Math.round(x * 1000)).join(',');
	for (const t of T) t.id = t.v.map(v => { const k = t.part + '|' + key(v); if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k) });
	const E = new Map();
	T.forEach((t, ti) => { for (let e = 0; e < 3; e++) { const a = t.id[e], b = t.id[(e + 1) % 3], k = Math.min(a, b) + '_' + Math.max(a, b); if (!E.has(k)) E.set(k, []); E.get(k).push([ti, e]) } });
	return E;
}
/* 2D triangle overlap (shrunk a little so shared edges don't count) */
function triHit(A, B) {
	const sh = P => { const c = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3]; return P.map(p => [c[0] + (p[0] - c[0]) * 0.97, c[1] + (p[1] - c[1]) * 0.97]) };
	A = sh(A); B = sh(B);
	for (const P of [A, B]) for (let i = 0; i < 3; i++) {
		const a = P[i], b = P[(i + 1) % 3], nx = -(b[1] - a[1]), ny = b[0] - a[0];
		const pa = A.map(p => p[0] * nx + p[1] * ny), pb = B.map(p => p[0] * nx + p[1] * ny);
		if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
	}
	return true;
}
/* grow charts by edge-unfolding across gentle folds; a fold steeper than `fold`, or an overlap, starts a new chart */
function charts(T, fold) {
	const E = topo(T), cosF = Math.cos(fold * Math.PI / 180), out = [], done = new Array(T.length).fill(false);
	const order = T.map((t, i) => i).sort((a, b) => T[b].area - T[a].area);
	for (const seed of order) {
		if (done[seed]) continue;
		const t0 = T[seed], e1 = norm(sub(t0.v[1], t0.v[0])), e2 = cross(t0.n, e1), to2 = v => { const d = sub(v, t0.v[0]); return [dot(d, e1), dot(d, e2)] };
		const ch = {tris: [], part: t0.part}; const uv = new Map();
		const put = (ti, P) => { done[ti] = true; T[ti].uv = P; T[ti].chart = out.length; ch.tris.push(ti); uv.set(ti, P) };
		put(seed, t0.v.map(to2));
		/* the gentlest fold first: a cylinder's side unrolls whole before its caps open out from it */
		const front = [], grow = ti => { const t = T[ti]; for (let e = 0; e < 3; e++) { const a = t.id[e], b = t.id[(e + 1) % 3], k = Math.min(a, b) + '_' + Math.max(a, b);
			for (const [nj] of E.get(k)) if (!done[nj] && nj != ti && T[nj].part == t.part && dot(T[nj].n, t.n) >= cosF) front.push({ti, e, nj, cos: dot(T[nj].n, t.n)}) } };
		grow(seed);
		while (front.length) {
			let bi = 0; for (let i = 1; i < front.length; i++) if (front[i].cos > front[bi].cos + 1e-9) bi = i;
			const {ti, e, nj} = front.splice(bi, 1)[0]; if (done[nj]) continue;
			const t = T[ti], P = uv.get(ti), u = T[nj], a = t.id[e], b = t.id[(e + 1) % 3];
			const ia = u.id.indexOf(a), ib = u.id.indexOf(b); if (ia < 0 || ib < 0) continue;
			const ic = 3 - ia - ib, A = P[e], B = P[(e + 1) % 3];
			const da = len(sub(u.v[ic], u.v[ia])), db = len(sub(u.v[ic], u.v[ib])), ab = Math.hypot(B[0] - A[0], B[1] - A[1]);
			const x = (da * da - db * db + ab * ab) / (2 * ab), y = Math.sqrt(Math.max(0, da * da - x * x)), ux = (B[0] - A[0]) / ab, uy = (B[1] - A[1]) / ab;
			const other = P[(e + 2) % 3], side = Math.sign((B[0] - A[0]) * (other[1] - A[1]) - (B[1] - A[1]) * (other[0] - A[0])) || 1;
			const C = [A[0] + ux * x - uy * y * -side, A[1] + uy * x + ux * y * -side];
			const Q = []; Q[ia] = A; Q[ib] = B; Q[ic] = C;
			if (ch.tris.some(tj => triHit(uv.get(tj), Q))) continue;
			put(nj, Q); grow(nj);
		}
		out.push(ch);
	}
	return out;
}
/* turn a chart to its smallest box, then pack them all onto a square sheet */
function pack(T, C, pad) {
	for (const ch of C) {
		const pts = ch.tris.flatMap(i => T[i].uv); let best = null;
		for (let a = 0; a < 180; a += 3) {
			const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), xs = pts.map(p => p[0] * c - p[1] * s), ys = pts.map(p => p[0] * s + p[1] * c);
			const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
			if (!best || w * h < best.wh - 1e-9) best = {wh: w * h, a, c, s, x0: Math.min(...xs), y0: Math.min(...ys), w, h};
		}
		if (best.h > best.w) { best = Object.assign(best, {swap: true}) }
		for (const i of ch.tris) T[i].uv = T[i].uv.map(p => { let x = p[0] * best.c - p[1] * best.s - best.x0, y = p[0] * best.s + p[1] * best.c - best.y0; return best.swap ? [y, x] : [x, y] });
		ch.w = best.swap ? best.h : best.w; ch.h = best.swap ? best.w : best.h;
	}
	/* shelves, tallest first; the scale found by halving until it fits a unit square */
	const fits = k => { let x = 0, y = 0, row = 0; for (const ch of [...C].sort((a, b) => b.h - a.h)) { const w = ch.w * k + pad, h = ch.h * k + pad; if (w > 1) return false; if (x + w > 1) { y += row; x = 0; row = 0 } ch.ox = x + pad / 2; ch.oy = y + pad / 2; x += w; row = Math.max(row, h) } return y + row <= 1 };
	let lo = 0, hi = 10; for (const ch of C) hi = Math.min(hi, 1 / Math.max(ch.w, ch.h, 1e-6));
	for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m }
	fits(lo);
	for (const ch of C) for (const i of ch.tris) T[i].uv = T[i].uv.map(p => [ch.ox + p[0] * lo, ch.oy + p[1] * lo]);
	return lo;   /* UV units a metre */
}
const hex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
/* the template: each chart filled with its game colour (faint), its triangles' edges thin, its outline bold, labelled */
function svg(T, C, px, title, k) {
	const X = u => (u * px).toFixed(2), Y = v => ((1 - v) * px).toFixed(2), out = [];
	out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${px} ${px}"><title>${esc(title)}</title>`);
	out.push(`<g id="fill" opacity="0.5">` + T.map(t => `<polygon points="${t.uv.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}" fill="${hex(t.col)}"${t.glow > 0.2 ? ' data-glow="1"' : ''}/>`).join('') + `</g>`);
	out.push(`<g id="edges" fill="none" stroke="#444" stroke-width="0.6" stroke-opacity="0.55">` + T.map(t => `<polygon points="${t.uv.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}"/>`).join('') + `</g>`);
	/* outlines: edges used by one triangle of the chart */
	const ol = [];
	C.forEach(ch => { const cnt = new Map(); for (const i of ch.tris) { const t = T[i]; for (let e = 0; e < 3; e++) { const a = t.uv[e], b = t.uv[(e + 1) % 3], k1 = [a, b].map(p => p.map(v => v.toFixed(5)).join(',')).sort().join('|'); cnt.set(k1, (cnt.get(k1) || 0) + 1) } }
		for (const [k1, n] of cnt) if (n == 1) { const [a, b] = k1.split('|').map(s => s.split(',').map(Number)); ol.push(`M${X(a[0])} ${Y(a[1])}L${X(b[0])} ${Y(b[1])}`) } });
	out.push(`<path id="outlines" d="${ol.join('')}" stroke="#000" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
	out.push(`<g id="labels" font-family="DejaVu Sans, sans-serif" fill="#000" text-anchor="middle">` + C.map((ch, ci) => {
		const w = ch.w * k * px, h = ch.h * k * px; if (w < 26 || h < 10) return '';
		const fs = Math.max(7, Math.min(16, h * 0.18, w / Math.max(6, ch.part.length) * 1.6));
		return `<text x="${X(ch.ox + ch.w * k / 2)}" y="${Y(ch.oy + ch.h * k / 2)}" font-size="${fs.toFixed(1)}" dominant-baseline="middle" opacity="0.75">${esc(ch.part)}</text>`; }).join('') + `</g>`);
	out.push(`</svg>`);
	return out.join('\n');
}
function obj(T, name, png) {
	const L = [`# ${name}: unfolded by Ember Reach's template tool; UVs match ${png}`, `mtllib ${name}.mtl`, `usemtl template`];
	let vi = 1; let part = null;
	for (const t of T) { if (t.part != part) { part = t.part; L.push('o ' + part.replace(/\s+/g, '_')) } for (let k = 0; k < 3; k++) { const v = t.v[k]; L.push(`v ${v[0].toFixed(4)} ${v[2].toFixed(4)} ${(-v[1]).toFixed(4)}`); L.push(`vt ${t.uv[k][0].toFixed(5)} ${t.uv[k][1].toFixed(5)}`) } L.push(`f ${vi}/${vi} ${vi + 1}/${vi + 1} ${vi + 2}/${vi + 2}`); vi += 3 }
	return {obj: L.join('\n') + '\n', mtl: `newmtl template\nKd 1 1 1\nmap_Kd ${png}\n`};
}
module.exports = {trisOf, charts, pack, svg, obj, req};
