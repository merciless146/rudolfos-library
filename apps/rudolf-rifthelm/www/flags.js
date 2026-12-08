/* ===== Rifthelm: the great powers' flags and emblems (0.9.6; the owner, 2026-12-07).
   Every great power (factions.js) has a flag and a matching emblem, drawn from what the galaxy says of its people,
   so each is true to them and no two powers' facts give the same flag:
   - The EMBLEM (the symbol on its own):
     - Their sun, in its own colour (a red dwarf's ember, a K star's orange or amber, a G star's gold), and as big as
       it stands in their sky: a cool star's world orbits close, so a red sun looms large and a yellow one is small.
     - Their own shape about it, from the world that made them: a light world's flyers bear wings; a heavy world's
       builders a mountain; the peoples between, the ring of their world's orbit.
     - Their years above it: one mark for each ten thousand years of their history, each mark the shape of their
       coin (a dram's drop, a crown, an ingot's bar, a shard's crystal, a sol's little sun, a quill, a bead).
       Where the air is thin enough to see the stars by day (under 0.4 bar), the marks are joined by a line: a
       constellation.
   - The FLAG's field is their world: sea blue for a world of oceans, green for a land world, deep green for a forest
     world, terracotta where it is hot (310 K and up), a pale haze under very thick air (5 bar and up). Its second
     colour is how they see: maroon for eyes that see into the infrared, violet for the ultraviolet, white otherwise.
   - The flag's LAYOUT is how they are ruled: a Republic three equal bands; a Hegemony one field over a subject
     band; a Compact two halves bound by a roundel; an Assembly a hall's walls about a full circle of marks; a
     Theocracy one pillar with the sun at its head; a Directorate a spearhead (arms before trade) or a road
     (trade before arms); a Collective a border of equal blocks; a Throne a stepped dais.
   No real flag, faith's sign or mark is used. Pure: SVG text out, nothing kept. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const FIELD = {sea: '#1f4e79', land: '#2f6b4f', forest: '#1c4733', hot: '#9a4a2c', haze: '#cfc29c'};
const SIGHT = {infrared: '#5a1420', ultraviolet: '#6b4bd6', visible: '#f1efe6'};
/* (0.9.6) Told apart in a fight. Two powers at war must never be mistaken for each other, so a power does not fly
   its enemy's colours: each world and each kind of sight has a family of shades, all true to it (the first the
   plain one above), and the powers choose in order of age. The eldest keeps the plain shade; a younger power whose
   enemy already flies something close takes the next shade of its own world that stands clear of every enemy's:
   clear in lightness as well as hue (so it holds for eyes that confuse red and green, and at a glance). */
const FIELDS = {
	sea: [['#1f4e79', 'deep water'], ['#9fcbe8', 'shallows'], ['#0c1c2e', 'the abyss'], ['#2a9aa0', 'lagoon']],
	land: [['#2f6b4f', 'grassland'], ['#c3cf72', 'spring growth'], ['#173524', 'night meadow'], ['#7a8b2e', 'dry grass']],
	forest: [['#1c4733', 'deep forest'], ['#8fbf78', 'canopy light'], ['#0b1f15', 'forest floor']],
	hot: [['#9a4a2c', 'terracotta'], ['#e6bf73', 'sand'], ['#3d1a10', 'baked earth'], ['#cf7a2c', 'dune']],
	haze: [['#cfc29c', 'haze'], ['#7d7558', 'dusk haze'], ['#efe9d6', 'bright haze']]};
const SIGHTS = {infrared: ['#5a1420', '#e8553d', '#171a21'], ultraviolet: ['#6b4bd6', '#d3c6f7', '#2a1b66'], visible: ['#f1efe6', '#171a21', '#8b9099']};
const APART = {field: 42, light: 16, near: 62, second: 30};   /* how far apart enemies' colours must be (CIE Lab) */
function lab(h) {
	const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
	const X = (0.4124 * c[0] + 0.3576 * c[1] + 0.1805 * c[2]) / 0.95047, Y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], Z = (0.0193 * c[0] + 0.1192 * c[1] + 0.9505 * c[2]) / 1.08883, f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
	return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
const dE = (a, b) => { const x = lab(a), y = lab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) };
const dL = (a, b) => Math.abs(lab(a)[0] - lab(b)[0]);
/* are two powers' colours clear of each other? fields far apart and of different lightness; and where the fields
   are only fairly far apart, the second colours differ too */
const dLab = (x, y) => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
function clear(a, b) { const fa = a.lf || lab(a.field), fb = b.lf || lab(b.field), d = dLab(fa, fb); return d >= APART.field && Math.abs(fa[0] - fb[0]) >= APART.light && (d >= APART.near || dLab(a.ls || lab(a.second), b.ls || lab(b.second)) >= APART.second) }
const worldOf = m => { const h = m.home; return h.bars >= 5 ? 'haze' : h.Ts >= 310 ? 'hot' : h.type == 'Forest' ? 'forest' : h.type == 'Terra' ? 'land' : 'sea' };
let PAL = null;
/* every great power's two colours, chosen so that no enemies are alike (the eldest first) */
function palettes() {
	if (PAL) return PAL;
	const Fa = typeof module != 'undefined' ? require('./factions.js') : root.RiftFactions; Fa.relations();
	const M = Fa.majors().slice().sort((a, b) => b.age - a.age || (a.id < b.id ? -1 : 1)), N = M.length;
	const opts = M.map(m => { const fam = FIELDS[worldOf(m)], sec = SIGHTS[m.species.sight] || SIGHTS.visible, o = [];
		for (let i = 0; i < fam.length; i++) for (let j = 0; j < sec.length; j++) { const c = {field: fam[i][0], second: sec[j], shade: fam[i][1], fi: i, si: j, cost: i * 2 + j}; c.lf = lab(c.field); c.ls = lab(c.second); if (contrast(c.field, c.second) >= 1.6 || (lum(c.field) <= 0.4 && contrast(c.field, c.second) >= 1.25)) o.push(c) }   /* (a second colour must show on its field: a pale line parts two dark ones, but not two alike) */
		return o.sort((a, b) => a.cost - b.cost) });
	const idx = {}; M.forEach((m, k) => idx[m.id] = k);
	const foes = M.map(m => (m.enemies || []).map(id => idx[id]).filter(k => k != null));
	/* the choice that leaves every pair of enemies clear and strays least from the plain shades, an elder's straying
	   counting for more than a younger's (searched out in full: the powers are few). If no choice clears them all,
	   the one with the fewest unclear pairs */
	let best = null, bestCost = Infinity, bestBad = Infinity; const cur = new Array(N);
	const walk = (k, cost, bad) => {
		if (bad > bestBad || (bad == bestBad && cost >= bestCost)) return;
		if (k == N) { best = cur.slice(); bestCost = cost; bestBad = bad; return }
		for (const c of opts[k]) { let b = bad; for (const f of foes[k]) if (f < k && !clear(c, cur[f])) b++; cur[k] = c; walk(k + 1, cost + c.cost * (N - k), b) }
	};
	/* (first with no unclear pair allowed, which is quick; only failing that, counting them) */
	bestBad = 0; walk(0, 0, 0); if (!best) { bestBad = Infinity; walk(0, 0, 0) }
	PAL = {}; M.forEach((m, k) => PAL[m.id] = best[k]);
	return PAL;
}
const PALE = '#f1efe6', DARK = '#171a21', SLATE = '#3a4352';
const sunCol = T => T < 3800 ? '#d8452e' : T < 4400 ? '#e8792b' : T < 5000 ? '#f0a23a' : T < 5600 ? '#f2c94c' : '#f6e7a1';
const sunSize = T => T < 3800 ? 17 : T < 4400 ? 15 : T < 5000 ? 13.5 : T < 5600 ? 12 : 10.5;
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) };
const f1 = v => Math.round(v * 10) / 10;
const govOf = m => m.name.split(' ').pop(), coinOf = m => m.currency.name.split(' ').pop();
/* what a power's flag is made of, and why (the facts it comes from) */
function spec(m) {
	const h = m.home, T = m.star.T, gov = govOf(m), coin = coinOf(m);
	const world = worldOf(m), pal = palettes()[m.id] || {field: FIELD[world], second: SIGHT[m.species.sight] || PALE, shade: world, fi: 0, si: 0};
	const field = pal.field, second = pal.second;
	const years = Math.max(3, Math.min(9, Math.round(m.age / 10000)));
	return {id: m.id, name: m.name, gov, coin, world, field, second, sun: sunCol(T), sunR: sunSize(T), device: m.species.build == 'light' ? 'wings' : m.species.build == 'heavy' ? 'mountain' : 'orbit',
		years, stars: h.bars < 0.4, arms: m.military >= m.economy, fim: contrast(field, second) < 1.6 ? (lum(field) > 0.2 ? DARK : PALE) : null,   /* (two colours too alike are parted by a line) */
		shade: pal.shade, plain: pal.fi == 0 && pal.si == 0,
		why: {sun: 'their ' + m.star.cls + ' sun (' + Math.round(T) + ' K)', device: m.species.build + ' build (' + f1(h.g) + ' g)', marks: years + ' marks: ' + Math.round(m.age / 1000) + ',000 years, in ' + coin + 's',
			field: pal.shade + ': ' + world + ' (' + h.type + ', ' + Math.round(h.Ts) + ' K, ' + f1(h.bars) + ' bar)', second: m.species.sight + ' sight', layout: gov, stars: h.bars < 0.4 ? 'thin air: stars by day' : ''}};
}
/* one mark, at (x, y), about 5 across, in the shape of a coin */
function mark(coin, x, y, col, k) {
	const s = 2.6 * (k || 1), P = pts => pts.map(p => f1(x + p[0] * s) + ',' + f1(y + p[1] * s)).join(' ');
	if (coin == 'dram') return `<path d="M${f1(x)},${f1(y - s * 1.25)} C${f1(x + s * 1.3)},${f1(y)} ${f1(x + s)},${f1(y + s * 1.1)} ${f1(x)},${f1(y + s * 1.1)} C${f1(x - s)},${f1(y + s * 1.1)} ${f1(x - s * 1.3)},${f1(y)} ${f1(x)},${f1(y - s * 1.25)}Z" fill="${col}"/>`;
	if (coin == 'crown') return `<polygon points="${P([[-1.2, 0.9], [-1.2, -0.8], [-0.55, 0], [0, -1.1], [0.55, 0], [1.2, -0.8], [1.2, 0.9]])}" fill="${col}"/>`;
	if (coin == 'ingot') return `<polygon points="${P([[-1.3, 0.7], [-0.85, -0.7], [0.85, -0.7], [1.3, 0.7]])}" fill="${col}"/>`;
	if (coin == 'shard') return `<polygon points="${P([[0, -1.35], [0.8, 0], [0, 1.35], [-0.8, 0]])}" fill="${col}"/>`;
	if (coin == 'sol') { const a = []; for (let i = 0; i < 16; i++) { const r = i % 2 ? 0.55 : 1.3, t = i * Math.PI / 8; a.push([r * Math.sin(t), -r * Math.cos(t)]) } return `<polygon points="${P(a)}" fill="${col}"/>` }
	if (coin == 'quill') return `<path d="M${f1(x - s)},${f1(y + s * 1.2)} Q${f1(x - s * 0.9)},${f1(y - s * 0.9)} ${f1(x + s)},${f1(y - s * 1.2)} Q${f1(x + s * 0.7)},${f1(y + s * 0.5)} ${f1(x - s)},${f1(y + s * 1.2)}Z" fill="${col}"/>`;
	return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(s * 0.95)}" fill="${col}"/>`;   /* a bead, and any coin without a shape of its own */
}
/* the emblem, in a 100 x 100 box: metal is the colour of its device (pale on a dark ground, dark on a pale one).
   full: the marks in a full circle (an Assembly's) */
function emblemParts(S, ground, full, small) {
	const metal = contrast(ground, PALE) >= contrast(ground, DARK) ? PALE : DARK, edge = contrast(S.sun, ground) < 3 ? metal : 'none', cy = S.device == 'mountain' ? 46 : 52, r = S.sunR;
	let o = full ? `<g transform="translate(50 ${cy}) scale(0.7) translate(-50 ${-cy})">` : '';
	/* wings: four feathers a side, fanned from the sun's shoulder, the uppermost the longest */
	if (S.device == 'wings') for (const k of [-1, 1]) for (let q = 3; q >= 0; q--) {
		const a = (-40 + q * 17) * Math.PI / 180, l = 37 - q * 5, x0 = 50 + k * (r - 1), y0 = cy + 1 + q * 1.2, x1 = x0 + k * l * Math.cos(a), y1 = y0 + l * Math.sin(a), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, nx = -Math.sin(a) * k, ny = Math.cos(a);
		o += `<path d="M${f1(x0)},${f1(y0)} Q${f1(mx - nx * 7.5 * k * k)},${f1(my - ny * 7.5)} ${f1(x1)},${f1(y1)} Q${f1(mx + nx * 2.5)},${f1(my + ny * 2.5)} ${f1(x0)},${f1(y0)}Z" fill="${metal}"/>`;
	}
	if (S.device == 'orbit') o += `<ellipse cx="50" cy="${cy}" rx="38" ry="13" transform="rotate(-18 50 ${cy})" fill="none" stroke="${metal}" stroke-width="4"/>`;
	if (S.device == 'mountain') o += `<polygon points="10,84 28,58 38,67 50,${cy + 4} 62,67 72,58 90,84" fill="${metal}"/>` + `<path d="M28,58 L38,67 L34,84 L24,84 Z M50,${cy + 4} L62,67 L58,84 L46,84 Z M72,58 L90,84 L70,84 Z" fill="${metal == PALE ? DARK : PALE}" opacity="0.22"/>`;
	o += `<circle cx="50" cy="${cy}" r="${f1(r + 3.2)}" fill="none" stroke="${edge == 'none' ? S.sun : metal}" stroke-width="1.1" opacity="0.55"/>` + `<circle cx="50" cy="${cy}" r="${r}" fill="${S.sun}" stroke="${edge}" stroke-width="${edge == 'none' ? 0 : 1.6}"/>`;
	if (S.device == 'orbit') { const a = -18 * Math.PI / 180, t = 2.5; o += `<path d="M${f1(50 + 38 * Math.cos(0.5) * Math.cos(a) - 13 * Math.sin(0.5) * Math.sin(a))},${f1(cy + 38 * Math.cos(0.5) * Math.sin(a) + 13 * Math.sin(0.5) * Math.cos(a))} A38,13 -18 0 1 ${f1(50 + 38 * Math.cos(t) * Math.cos(a) - 13 * Math.sin(t) * Math.sin(a))},${f1(cy + 38 * Math.cos(t) * Math.sin(a) + 13 * Math.sin(t) * Math.cos(a))}" fill="none" stroke="${metal}" stroke-width="4"/>`
		+ `<circle cx="${f1(50 + 38 * Math.cos(-0.5) * Math.cos(a) - 13 * Math.sin(-0.5) * Math.sin(a))}" cy="${f1(cy + 38 * Math.cos(-0.5) * Math.sin(a) + 13 * Math.sin(-0.5) * Math.cos(a))}" r="4.5" fill="${S.sun}" stroke="${metal}" stroke-width="1.4"/>` }
	if (full) o += '</g>';
	/* the years: an arc over the sun (a full circle for an Assembly), joined into a constellation under thin air */
	const n = S.years, R = 40, pts = [];
	for (let i = 0; i < n; i++) { if (full) { const t = -Math.PI / 2 + i * 2 * Math.PI / n; pts.push([50 + R * Math.cos(t), 50 + R * Math.sin(t)]) } else { const t = (i - (n - 1) / 2) * (1.12 / Math.max(4, n - 1)); pts.push([50 + 70 * Math.sin(t), cy + 30 - 70 * Math.cos(t)]) } }   /* (a shallow arc, clear of the wings) */
	const mcol = contrast(S.sun, ground) < 3.6 ? metal : S.sun;
	if (S.stars) o += `<polyline points="${pts.map(p => f1(p[0]) + ',' + f1(p[1])).join(' ')}${full ? ' ' + f1(pts[0][0]) + ',' + f1(pts[0][1]) : ''}" fill="none" stroke="${mcol}" stroke-width="0.9" opacity="0.75"/>`;
	if (small) return o.slice(0, o.lastIndexOf('<polyline') > -1 && S.stars ? o.lastIndexOf('<polyline') : o.length);   /* (small: the sun and the shape only) */
	for (const p of pts) o += mark(S.coin, p[0], p[1], mcol, 1.3);
	return o;
}
const svgOpen = (w, h, vb) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">`;
/* the emblem on its own: a roundel in the flag's field, rimmed in its second colour */
function emblem(m, size) {
	const S = spec(m), small = (size || 64) < 40, full = S.gov == 'Assembly' && !small, rim = S.fim || contrast(S.field, S.second) < 1.6 ? PALE : S.second;
	/* (drawn small, under 40 px, it is the sun and the shape alone, larger: the marks would be dust) */
	return svgOpen(size || 64, size || 64, '0 0 100 100') + `<circle cx="50" cy="50" r="47" fill="${S.field}" stroke="${rim}" stroke-width="${small ? 6 : 3}"/>` + (small ? '' : `<circle cx="50" cy="50" r="43.5" fill="none" stroke="${S.second}" stroke-width="2.4"/>`)
		+ `<g transform="translate(50 ${full ? 50 : small ? 50 : 53}) scale(${small ? 1.02 : 0.78}) translate(-50 ${small ? -(S.device == 'mountain' ? 58 : 50) : -50})">` + emblemParts(S, S.field, full, small) + '</g></svg>';
}
/* the flag: 3 by 2 */
function flag(m, w) {
	const S = spec(m), A = S.field, B = S.second, W = 300, H = 200; let bg = '', ex = 150, ey = 100, ground = A, k = 1.5, full = false;
	const fim = S.fim ? ` stroke="${S.fim}" stroke-width="5"` : '';
	const rect = (x, y, ww, hh, c) => `<rect x="${x}" y="${y}" width="${ww}" height="${hh}" fill="${c}"${c == B ? fim : ''}/>`;
	bg = rect(0, 0, W, H, A);
	if (S.gov == 'Republic') { bg += rect(100, -10, 100, H + 20, B); ground = B; k = 1.25 }
	else if (S.gov == 'Hegemony') { bg += rect(-10, 150, W + 20, 60, B); ey = 76; k = 1.38 }
	else if (S.gov == 'Compact') { bg += rect(-10, 100, W + 20, 110, B) + `<circle cx="150" cy="100" r="74" fill="${A}" stroke="${contrast(A, PALE) > 3 ? PALE : DARK}" stroke-width="5"/>`; k = 1.3 }
	else if (S.gov == 'Assembly') { bg = `<rect width="300" height="200" fill="${B}"/><rect x="16" y="16" width="268" height="168" fill="${A}"${fim}/>`; full = true; k = 1.5 }
	else if (S.gov == 'Theocracy') { bg += rect(98, -10, 104, H + 20, B); ground = B; ey = 92; k = 1.0 }
	else if (S.gov == 'Directorate') { if (S.arms) { bg += `<polygon points="-10,-8 130,100 -10,208" fill="${B}"${fim}/>`; ex = 196; k = 1.3 } else { bg += `<polygon points="-20,214 -20,163 245,-14 320,-14 320,37 55,214" fill="${B}"${fim}/>`; ground = B; k = 1.05 } }
	else if (S.gov == 'Collective') { for (let i = 0; i < 12; i++) bg += `<rect x="${i * 25}" y="${i % 2 ? 182 : 0}" width="25" height="18" fill="${B}"/>`; for (let j = 1; j < 7; j++) bg += `<rect x="${j % 2 ? 0 : 282}" y="${j * 25}" width="18" height="25" fill="${B}"/>`; k = 1.4 }
	else if (S.gov == 'Throne') { bg += `<polygon points="-10,210 -10,168 40,168 40,152 84,152 84,136 216,136 216,152 260,152 260,168 310,168 310,210" fill="${B}"${fim}/>`; ey = 70; k = 1.2 }
	else { bg += rect(0, 0, W, 14, B) + rect(0, 186, W, 14, B) }   /* (a Concord, a Dominion or another: barred above and below) */
	return svgOpen(w || 300, Math.round((w || 300) * 2 / 3), '0 0 300 200') + bg + `<g transform="translate(${ex} ${ey}) scale(${k}) translate(-50 -50)">` + emblemParts(S, ground, full) + '</g>' + `<rect x="0.5" y="0.5" width="299" height="199" fill="none" stroke="#000" stroke-opacity="0.35"/></svg>`;
}
const dataUrl = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
/* for the game's pages: a flag as an <img> (h: its height in px), and a flag or emblem as an Image for a canvas
   (null until it has loaded). Each power's are made once */
const URLS = {}, IMGS = {};
const url = (m, kind) => URLS[kind + m.id] || (URLS[kind + m.id] = dataUrl(kind == 'emblem' ? emblem(m, 96) : kind == 'small' ? emblem(m, 24) : flag(m, 150)));
const img = (m, h) => m && m.kind == 'major' ? '<img class="rift-flag" alt="" width="' + Math.round((h || 14) * 1.5) + '" height="' + (h || 14) + '" src="' + url(m, 'flag') + '" style="vertical-align:-2px;margin-right:6px;border-radius:1px">' : '';
function image(m, kind) {
	if (!m || m.kind != 'major' || typeof Image == 'undefined') return null;
	const k = (kind || 'flag') + m.id; if (!IMGS[k]) { IMGS[k] = new Image(); IMGS[k].src = url(m, kind || 'flag') }
	return IMGS[k].complete && IMGS[k].naturalWidth ? IMGS[k] : null;
}
const RiftFlags = {FIELD, SIGHT, FIELDS, SIGHTS, APART, dE, dL, clear, palettes, PALE, DARK, spec, emblem, emblemParts, mark, flag, dataUrl, url, img, image, sunCol, sunSize, contrast};
if (typeof module != 'undefined') module.exports = RiftFlags; else root.RiftFlags = RiftFlags;
})(this);
