/* Concept sheets for the great powers (the owner, 2026-12-07): for each, its flag and emblem, a ship livery and a
   service uniform, all from the same facts the flag is made of (flags.js). Concepts only: nothing here is in the
   game. The ship is the game's own hull (meshes.js ship(): the wedge, its ridge and fins), seen from above and
   from the side.
     node tools/rifthelm-flags/concepts.js OUTDIR     (writes concepts-1.svg ...; rsvg-convert makes pictures) */
const path = require('path'), fs = require('fs'), W = path.join(__dirname, '../../apps/rudolf-rifthelm/www');
const F = require(path.join(W, 'factions.js')), Fl = require(path.join(W, 'flags.js'));
const {PALE, DARK, contrast} = Fl;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const inner = s => s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mixc = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const f1 = v => Math.round(v * 10) / 10;
let UID = 0;
/* the hull's paint: a people paints for its own eyes. Infrared eyes: a dark hull, its markings warm; ultraviolet:
   a pearl hull; otherwise plain grey */
const hullOf = S => S.why.second.startsWith('infrared') ? '#30343c' : S.why.second.startsWith('ultraviolet') ? '#dfe2ea' : '#c2c6ce';
/* the flag's layout laid along a hull seen from above (nose up; 300 x 360), inside clip */
function livery(S, A, B) {
	const g = S.gov, r = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
	if (g == 'Republic') return r(0, 0, 300, 360, A) + r(118, 0, 64, 360, B);
	if (g == 'Hegemony') return r(0, 0, 300, 360, A) + r(0, 262, 300, 100, B);
	if (g == 'Compact') return r(0, 0, 150, 360, A) + r(150, 0, 150, 360, B);
	if (g == 'Assembly') return `<polygon points="150,20 40,330 260,330" fill="${A}" stroke="${B}" stroke-width="30"/>`;
	if (g == 'Theocracy') return r(0, 0, 300, 360, A) + r(138, 0, 24, 360, B);
	if (g == 'Directorate') return r(0, 0, 300, 360, A) + (S.arms ? `<polygon points="150,10 80,150 150,116 220,150" fill="${B}"/>` : `<polygon points="0,300 0,250 300,120 300,170" fill="${B}"/>`);
	if (g == 'Collective') { let o = r(0, 0, 300, 360, A); for (let i = 0; i < 12; i++) if (i % 2 == 0) o += r(30 + i * 20, 308, 20, 24, B); return o }
	if (g == 'Throne') return r(0, 0, 300, 360, A) + r(0, 300, 300, 40, B) + r(70, 278, 160, 22, B) + r(105, 256, 90, 22, B);
	return r(0, 0, 300, 360, A);
}
function shipTop(S) {
	const id = 'c' + (++UID), hull = hullOf(S), A = S.field, B = S.second, trim = S.sun, line = contrast(hull, PALE) > 3 ? '#0c0e12' : '#0c0e12';
	let o = `<defs><clipPath id="${id}"><polygon points="150,20 40,330 260,330"/></clipPath></defs>`;
	/* fins and engines behind the hull */
	for (const x of [82, 218]) o += `<polygon points="${x - 7},300 ${x + 7},300 ${x + 5},346 ${x - 5},346" fill="${mixc(hull, '#000000', 0.25)}" stroke="${line}" stroke-width="1"/>`;
	for (const x of [110, 150, 190]) o += `<rect x="${x - 10}" y="328" width="20" height="12" fill="#1a1c22"/><rect x="${x - 7}" y="338" width="14" height="5" fill="#7fd0ff" opacity="0.9"/>`;
	o += `<polygon points="150,20 40,330 260,330" fill="${hull}"/>`;
	/* the livery covers the wings' outer panels and the stern; the hull's own paint shows along the ridge and nose */
	o += `<g clip-path="url(#${id})"><g opacity="0.96">${livery(S, A, B)}</g>`;
	o += `<polygon points="150,20 128,250 150,262 172,250" fill="${hull}" opacity="${S.gov == 'Theocracy' || S.gov == 'Republic' ? 0 : 0.92}"/>`;
	o += `<polygon points="150,20 150,262 260,330" fill="#000" opacity="0.13"/></g>`;   /* the far side of the ridge, in shade */
	o += `<polyline points="150,20 150,262 40,330" fill="none" stroke="${line}" stroke-width="1" opacity="0.7"/><polyline points="150,262 260,330" fill="none" stroke="${line}" stroke-width="1" opacity="0.7"/>`;
	o += `<polygon points="150,20 40,330 260,330" fill="none" stroke="${line}" stroke-width="2"/>`;
	o += `<polyline points="150,26 150,258" stroke="${trim}" stroke-width="2.2" fill="none"/>`;   /* the sun's colour down the ridge */
	o += `<polygon points="150,70 141,118 150,128 159,118" fill="#10151d" stroke="#7fa6c8" stroke-width="1"/>`;   /* the canopy */
	/* the emblem on the port wing, the years on the starboard's leading edge */
	const ground = S.gov == 'Compact' ? A : S.gov == 'Assembly' ? A : A;
	o += `<svg x="78" y="218" width="50" height="50" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="${A}" stroke="${S.fim || contrast(A, B) < 1.6 ? PALE : B}" stroke-width="5"/><g transform="translate(50 50) scale(0.95) translate(-50 ${S.device == 'mountain' ? -58 : -50})">${Fl.emblemParts(S, ground, false, true)}</g></svg>`;
	const g2 = S.gov == 'Compact' ? B : A, mc = contrast(S.sun, g2) < 3 ? (contrast(g2, PALE) > contrast(g2, DARK) ? PALE : DARK) : S.sun;
	for (let i = 0; i < S.years; i++) { const t = 0.42 + i * 0.055; o += Fl.mark(S.coin, 150 + 110 * t - 13, 20 + 310 * t + 4, mc, 1.5) }
	return o;
}
function shipSide(S) {
	const hull = hullOf(S), A = S.field, B = S.second, id = 'c' + (++UID);
	let o = `<defs><clipPath id="${id}"><polygon points="292,60 78,30 30,44 26,62 292,66"/></clipPath></defs>`;
	o += `<polygon points="30,44 44,12 74,32" fill="${A}" stroke="#0c0e12" stroke-width="1.5"/><polygon points="38,34 44,12 52,20" fill="${S.sun}"/>`;   /* the fin, its tip the sun's colour */
	o += `<polygon points="292,60 78,30 30,44 26,62 292,66" fill="${hull}"/><g clip-path="url(#${id})"><rect x="0" y="0" width="${S.gov == 'Directorate' && S.arms ? 300 : 150}" height="80" fill="${A}"/>` + (S.gov == 'Directorate' && S.arms ? `<polygon points="300,50 230,40 230,70 300,70" fill="${B}"/>` : '') + `<rect x="0" y="57" width="300" height="12" fill="${B}"/><rect x="0" y="55" width="300" height="2" fill="${S.sun}"/></g>`;
	o += `<polygon points="292,60 78,30 30,44 26,62 292,66" fill="none" stroke="#0c0e12" stroke-width="1.8"/><polygon points="236,50 206,45 200,52 232,56" fill="#10151d" stroke="#7fa6c8" stroke-width="1"/>`;
	o += `<rect x="16" y="46" width="12" height="14" fill="#1a1c22"/><rect x="10" y="48" width="7" height="10" fill="#7fd0ff"/>`;
	return o;
}
/* a service uniform on a standing figure (200 x 430), faceless: a helmet and visor. The figure's frame is the
   people's build; the tunic carries the flag's layout */
function uniform(S, m) {
	const id = 'u' + (++UID), A = S.field, B = S.second, sun = S.sun, build = m.species.build, sw = build == 'light' ? 31 : build == 'heavy' ? 50 : 39, top = build == 'light' ? 22 : build == 'heavy' ? 78 : 48, hip = sw * (build == 'heavy' ? 0.82 : 0.7), limb = build == 'light' ? 9.5 : build == 'heavy' ? 17 : 12.5;
	const Hh = build == 'heavy' ? 21 : 18, sy = top + Hh * 2 + 14, wy = sy + (410 - sy) * 0.33, hy = sy + (410 - sy) * 0.47, fy = 408, dark = mixc(A, '#000000', 0.45), pale = contrast(A, PALE) > contrast(A, DARK) ? PALE : DARK, under = '#2b2f37', line = '#0c0e12';
	const visor = S.why.second.startsWith('infrared') ? '#7a1622' : S.why.second.startsWith('ultraviolet') ? '#7d5cf0' : '#9fc4dc', hot = S.world == 'hot';
	let o = `<defs><clipPath id="${id}"><polygon points="${100 - sw},${sy} ${100 + sw},${sy} ${100 + hip + 4},${hy + 14} ${100 - hip - 4},${hy + 14}"/></clipPath></defs>`;
	/* legs and boots */
	for (const k of [-1, 1]) { const x = 100 + k * hip * 0.55; o += `<polygon points="${f1(x - limb * 1.05)},${f1(hy)} ${f1(x + limb * 1.05)},${f1(hy)} ${f1(x + limb * 0.8)},${fy - 34} ${f1(x - limb * 0.8)},${fy - 34}" fill="${dark}" stroke="${line}" stroke-width="1.2"/>` + `<line x1="${f1(x + k * limb * 0.95)}" y1="${f1(hy + 14)}" x2="${f1(x + k * limb * 0.75)}" y2="${fy - 36}" stroke="${sun}" stroke-width="1.6"/>` + `<polygon points="${f1(x - limb * 0.9)},${fy - 34} ${f1(x + limb * 0.9)},${fy - 34} ${f1(x + limb * 1.2 + k * 3)},${fy} ${f1(x - limb * 1.2 + k * 3)},${fy}" fill="#15171c" stroke="${line}" stroke-width="1.2"/>` }
	/* arms: sleeves (short on a hot world, over an undersuit), cuffs in the second colour with the coin's marks, gloves */
	for (const k of [-1, 1]) { const x0 = 100 + k * (sw - limb * 0.2), x1 = 100 + k * (sw + limb * 0.9), ey = hy - 6, cut = hot ? sy + (ey - sy) * 0.42 : ey - 18;
		o += `<polygon points="${f1(x0 - k * limb * 0.9)},${sy + 2} ${f1(x0 + k * limb * 0.9)},${sy + 4} ${f1(x1 + k * limb * 0.75)},${f1(ey)} ${f1(x1 - k * limb * 0.75)},${f1(ey)}" fill="${under}" stroke="${line}" stroke-width="1.2"/>`;
		const t = (cut - sy) / (ey - sy), xa = x0 + (x1 - x0) * t; o += `<polygon points="${f1(x0 - k * limb * 0.95)},${sy + 1} ${f1(x0 + k * limb * 0.95)},${sy + 3} ${f1(xa + k * limb * 0.85)},${f1(cut)} ${f1(xa - k * limb * 0.85)},${f1(cut)}" fill="${A}" stroke="${line}" stroke-width="1.2"/>`;
		const t2 = (cut - 10 - sy) / (ey - sy), xb = x0 + (x1 - x0) * t2; o += `<polygon points="${f1(xb - k * limb * 0.87)},${f1(cut - 10)} ${f1(xb + k * limb * 0.87)},${f1(cut - 10)} ${f1(xa + k * limb * 0.85)},${f1(cut)} ${f1(xa - k * limb * 0.85)},${f1(cut)}" fill="${B}" stroke="${line}" stroke-width="1"/>`;
		o += `<ellipse cx="${f1(x1)}" cy="${f1(ey + limb * 0.7)}" rx="${f1(limb * 0.8)}" ry="${f1(limb)}" fill="#15171c" stroke="${line}" stroke-width="1"/>` }
	/* the tunic, and the flag's layout on it */
	const tun = `${100 - sw},${sy} ${100 + sw},${sy} ${100 + hip + 4},${hy + 14} ${100 - hip - 4},${hy + 14}`, g = S.gov, r = (x, y, w, h, c) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${c}"/>`;
	o += `<polygon points="${tun}" fill="${A}"/><g clip-path="url(#${id})">`;
	if (g == 'Republic') o += r(100 - sw / 3, sy, sw * 2 / 3, 300, B);
	else if (g == 'Hegemony') o += r(0, wy + 8, 200, 300, B);
	else if (g == 'Compact') o += r(100, sy, 100, 300, B);
	else if (g == 'Assembly') o += `<polygon points="${tun}" fill="none" stroke="${B}" stroke-width="14"/>`;
	else if (g == 'Theocracy') o += r(100 - sw * 0.2, sy, sw * 0.4, 300, B);
	else if (g == 'Directorate') o += S.arms ? `<polygon points="${100 - sw},${sy} ${100 + sw},${sy} 100,${f1(sy + sw * 1.25)}" fill="${B}"/>` : `<polygon points="${100 + sw},${sy} ${100 + sw - 20},${sy} ${100 - hip - 6},${f1(wy - 8)} ${100 - hip - 6},${f1(wy + 14)}" fill="${B}"/>`;
	else if (g == 'Collective') { for (let i = 0; i < 12; i++) if (i % 2 == 0) o += r(100 - 66 + i * 11, hy + 3, 11, 11, B); for (let i = 0; i < 12; i++) if (i % 2) o += r(100 - 66 + i * 11, sy, 11, 9, B) }
	else if (g == 'Throne') o += r(0, hy - 2, 200, 40, B) + r(100 - hip * 0.7, hy - 14, hip * 1.4, 12, B) + r(100 - hip * 0.4, hy - 26, hip * 0.8, 12, B);
	o += `</g><polygon points="${tun}" fill="none" stroke="${line}" stroke-width="1.4"/>`;
	/* belt, its clasp the sun; the emblem on the left breast (the Compact's on the join, as its roundel) */
	o += r(100 - hip - 3, wy, hip * 2 + 6, 8, '#15171c') + `<circle cx="100" cy="${f1(wy + 4)}" r="6" fill="${sun}" stroke="${line}" stroke-width="1"/>`;
	const ex = g == 'Compact' ? 100 : g == 'Republic' || g == 'Theocracy' ? 100 : 100 + sw * 0.46, eyy = sy + (wy - sy) * (g == 'Directorate' && S.arms ? 0.2 : 0.42), eg = (g == 'Republic' || g == 'Theocracy') ? B : g == 'Directorate' && S.arms ? B : A;
	o += `<svg x="${f1(ex - 13)}" y="${f1(eyy - 13)}" width="26" height="26" viewBox="0 0 100 100">${g == 'Compact' ? `<circle cx="50" cy="50" r="46" fill="${A}" stroke="${pale}" stroke-width="6"/>` : ''}<g transform="translate(50 50) scale(${g == 'Compact' ? 0.8 : 1}) translate(-50 ${S.device == 'mountain' ? -58 : -50})">${Fl.emblemParts(S, eg, false, true)}</g></svg>`;
	/* the shoulders echo the people's own shape: feathered for the winged, plated for the mountain's, a ring collar for the orbit's */
	for (const k of [-1, 1]) { const x = 100 + k * sw;
		if (S.device == 'wings') for (let q = 0; q < 3; q++) o += `<path d="M${f1(x - k * 14)},${sy - 1} Q${f1(x + k * (2 + q * 5))},${f1(sy - 9 - q)} ${f1(x + k * (10 + q * 6))},${f1(sy + 4 + q * 5)} Q${f1(x - k * 2)},${f1(sy + 4 + q * 2)} ${f1(x - k * 14)},${sy - 1}Z" fill="${pale}" stroke="${line}" stroke-width="0.8"/>`;
		else if (S.device == 'mountain') o += `<polygon points="${f1(x - k * 22)},${sy - 5} ${f1(x + k * 12)},${sy - 3} ${f1(x + k * 16)},${sy + 16} ${f1(x - k * 16)},${sy + 12}" fill="${pale}" stroke="${line}" stroke-width="1"/><polygon points="${f1(x - k * 4)},${sy - 4} ${f1(x + k * 12)},${sy - 3} ${f1(x + k * 16)},${sy + 16} ${f1(x)},${sy + 14}" fill="#000" opacity="0.18"/>`;
		else o += `<rect x="${f1(x - (k > 0 ? 18 : -4))}" y="${sy - 3}" width="14" height="7" rx="2" fill="${B}" stroke="${line}" stroke-width="0.9"/>` }
	/* the collar, with the years' marks; the neck and helmet; the visor is the colour their eyes want */
	o += `<polygon points="${100 - 13},${sy - 9} ${100 + 13},${sy - 9} ${100 + 17},${sy + 5} ${100 - 17},${sy + 5}" fill="${B}" stroke="${line}" stroke-width="1"/>`;
	if (S.device == 'orbit') o += `<ellipse cx="100" cy="${sy - 1}" rx="23" ry="6.5" fill="none" stroke="${pale}" stroke-width="2.6"/>`;
	const cm = contrast(sun, B) < 3 ? (contrast(B, PALE) > contrast(B, DARK) ? PALE : DARK) : sun; for (const k of [-1, 1]) o += Fl.mark(S.coin, 100 + k * 9, sy - 2, cm, 1.15);
	const hx = build == 'heavy' ? 19 : build == 'light' ? 14.5 : 16.5, cyh = top + Hh;
	o += `<ellipse cx="100" cy="${cyh}" rx="${hx}" ry="${Hh}" fill="${dark}" stroke="${line}" stroke-width="1.4"/><path d="M${100 - hx + 2},${cyh - 3} Q100,${cyh - 9} ${100 + hx - 2},${cyh - 3} L${100 + hx - 3},${cyh + 6} Q100,${cyh + 11} ${100 - hx + 3},${cyh + 6}Z" fill="${visor}" stroke="${line}" stroke-width="1"/><rect x="${100 - 2}" y="${top - 1}" width="4" height="${Hh - 6}" fill="${sun}"/>`;
	/* thin air at home: they wear a breather; very thick air: a sealed collar */
	if (S.stars) o += `<path d="M${100 - hx * 0.55},${cyh + 8} Q100,${cyh + 21} ${100 + hx * 0.55},${cyh + 8} L${100 + hx * 0.4},${cyh + Hh - 1} L${100 - hx * 0.4},${cyh + Hh - 1}Z" fill="#3a3f49" stroke="${line}" stroke-width="1"/><circle cx="100" cy="${cyh + 14}" r="2.2" fill="${line}"/>`;
	if (S.world == 'haze') o += `<rect x="${100 - hx - 2}" y="${cyh + Hh - 6}" width="${hx * 2 + 4}" height="9" rx="3" fill="#3a3f49" stroke="${line}" stroke-width="1"/>`;
	return o;
}
function notes(S, m) {
	const b = m.species.build, n = [];
	n.push('HULL  ' + (S.why.second.startsWith('infrared') ? 'dark, for infrared eyes: the markings read warm' : S.why.second.startsWith('ultraviolet') ? 'pearl, for ultraviolet eyes' : 'plain grey, for eyes like ours') + '; the ridge and fin tips in their sun\'s colour');
	n.push('LIVERY  ' + ({Republic: 'three equal bands down the hull', Hegemony: 'one colour over a subject stern', Compact: 'two halves, joined on the ridge', Assembly: 'bordered all round', Theocracy: 'a single spine from nose to stern', Directorate: S.arms ? 'a spearhead on the nose' : 'a road across the wings', Collective: 'equal blocks along the stern', Throne: 'a stepped dais at the stern'}[S.gov] || 'barred') + '; emblem to port, the years to starboard');
	n.push('FRAME  ' + (b == 'light' ? 'tall and slight (' + S.why.device.split('(')[1] : b == 'heavy' ? 'broad and short (' + S.why.device.split('(')[1] : 'middling (' + S.why.device.split('(')[1]) + '; ' + (S.device == 'wings' ? 'feathered shoulders' : S.device == 'mountain' ? 'plated shoulders' : 'a ring collar'));
	n.push('KIT  ' + [S.world == 'hot' ? 'short sleeves for a hot world' : 'long sleeves', S.stars ? 'a breather (thin air at home)' : S.world == 'haze' ? 'a sealed collar (thick air at home)' : null, 'visor tinted for ' + S.why.second, S.coin + 's at collar'].filter(Boolean).join(', '));
	return n;
}
const M = F.majors(), out = process.argv[2] || '.', per = 4, cw = 1180, ch = 470;
for (let s = 0; s * per < M.length; s++) {
	const part = M.slice(s * per, s * per + per);
	let o = `<svg xmlns="http://www.w3.org/2000/svg" width="${cw + 40}" height="${part.length * ch + 70}" viewBox="0 0 ${cw + 40} ${part.length * ch + 70}" font-family="DejaVu Sans, sans-serif"><rect width="100%" height="100%" fill="#14171d"/><text x="20" y="36" fill="#e8e6df" font-size="20" font-weight="bold">Rifthelm: the great powers. Flags, ship liveries and uniforms (concepts) ${s + 1}/${Math.ceil(M.length / per)}</text>`;
	part.forEach((m, i) => {
		const S = Fl.spec(m), y = 56 + i * ch;
		o += `<g transform="translate(20 ${y})"><rect x="0" y="0" width="${cw}" height="${ch - 16}" rx="6" fill="#1b1f27"/>`;
		o += `<text x="18" y="30" fill="#e8e6df" font-size="17" font-weight="bold">${esc(m.name)}</text><text x="18" y="48" fill="#9aa3b2" font-size="11.5">${esc(m.species.name)} of ${esc(m.home.name)} · ${esc(S.why.sun)} · ${esc(S.why.field)}</text>`;
		o += `<svg x="18" y="64" width="300" height="200" viewBox="0 0 300 200">${inner(Fl.flag(m))}</svg><svg x="18" y="280" width="110" height="110" viewBox="0 0 100 100">${inner(Fl.emblem(m, 110))}</svg><svg x="146" y="296" width="48" height="48" viewBox="0 0 100 100">${inner(Fl.emblem(m, 24))}</svg><text x="146" y="362" fill="#9aa3b2" font-size="10">small</text>`;
		o += `<svg x="350" y="52" width="330" height="396" viewBox="0 0 300 360">${shipTop(S)}</svg><svg x="690" y="330" width="250" height="68" viewBox="0 0 300 82">${shipSide(S)}</svg>`;
		o += `<svg x="960" y="28" width="196" height="421" viewBox="0 0 200 430">${uniform(S, m)}</svg>`;
		notes(S, m).forEach((t, k) => { const words = t.split(' '), lines = ['']; for (const w of words) { if ((lines[lines.length - 1] + ' ' + w).length > 40) lines.push(w); else lines[lines.length - 1] += (lines[lines.length - 1] ? ' ' : '') + w } lines.forEach((l, q) => { o += `<text x="692" y="${86 + k * 58 + q * 14}" fill="${q ? '#c9cfda' : '#c9cfda'}" font-size="10.5">${esc(l)}</text>` }) });
		o += '</g>';
	});
	fs.writeFileSync(path.join(out, 'concepts-' + (s + 1) + '.svg'), o + '</svg>');
}
