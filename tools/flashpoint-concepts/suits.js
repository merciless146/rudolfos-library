/* Flashpoint concept sheet 2: suits. The three frames (light, medium, heavy) with every slot where it sits, marked as
   Rifthelm's ship plan marks a ship's (shipplan.js's colours: core, internal, mounts, utility); then a medium frame in
   every great power's colours, on its own people's build. Concepts only. GPL-2.0-or-later. */
const L = require('./lib.js');
const {f1, pts, poly, mix, dk, lt, uid, text, para, power, emblem, card, M, Fl, PALE, DARK, contrast} = L;
const SLOT = {core: '#f2c14e', internal: '#6cc9e8', external: '#f08a5d', utility: '#7fd1a8'};
const FRAMES = {
	light: {name: 'Light frame · scout', sw: 0.82, plate: 0.7, pad: 0.75, helm: 'slim', text: 'Fast and quiet: strong servos and jump jets, a small power cell. Two internal slots, a sidearm and a primary mount, two utility mounts (scanner, cloak).'},
	medium: {name: 'Medium frame · assault', sw: 1, plate: 1, pad: 1, helm: 'round', text: 'The all-rounder: four internal slots, a sidearm and a primary mount, two utility mounts. Most mercenaries start in one.'},
	heavy: {name: 'Heavy frame · support', sw: 1.28, plate: 1.35, pad: 1.45, helm: 'brow', text: 'Slow and hard to kill: six internal slots, the only frame with a heavy mount, one utility mount. Its jump jets only soften a fall.'}};
/* a suit standing, from the front, in a 200 × 440 box: frame f, on a people's build; slots: draw the numbered markers */
function suit(P, f, build, slots) {
	const F = FRAMES[f], bk = build == 'light' ? 0.86 : build == 'heavy' ? 1.16 : 1, sw = 34 * F.sw * bk, cx = 100, A = P.A, B = P.B, sun = P.sun, S = P.S;
	const plate = mix(A, '#9aa0a8', 0.12), under = '#22262e', trim = B, metal = '#4a505b', id = uid('s');
	const top = build == 'light' ? 16 : build == 'heavy' ? 46 : 30, hh = 22 * (f == 'heavy' ? 1.1 : 1), sy = top + hh * 2 + 10, wy = sy + 92 * (f == 'heavy' ? 1.06 : 1), hy = wy + 26, fy = Math.min(432, hy + 176);
	let o = `<defs><clipPath id="${id}r"><rect x="${cx}" y="0" width="200" height="440"/></clipPath><filter id="${id}d"><feComponentTransfer><feFuncR type="linear" slope="0.74"/><feFuncG type="linear" slope="0.74"/><feFuncB type="linear" slope="0.78"/></feComponentTransfer></filter></defs><g id="${id}">`;
	/* jump jets behind the shoulders */
	for (const k of [-1, 1]) o += poly([[cx + k * (sw - 6), sy + 8], [cx + k * (sw + 10 * F.sw), sy + 14], [cx + k * (sw + 12 * F.sw), sy + 56], [cx + k * (sw - 2), sy + 56]], '#2b2f37', L.INK) + `<rect x="${f1(cx + k * (sw + 5 * F.sw) - 5)}" y="${f1(sy + 56)}" width="10" height="7" fill="#1a1c22"/><rect x="${f1(cx + k * (sw + 5 * F.sw) - 3.5)}" y="${f1(sy + 62)}" width="7" height="4" fill="#7fd0ff"/>`;
	/* legs: undersuit, thigh plates, knees, shins, boots */
	const lw = 13 * F.sw * bk;
	for (const k of [-1, 1]) { const x = cx + k * (sw * 0.42 + 3);
		o += poly([[x - lw, hy - 4], [x + lw, hy - 4], [x + lw * 0.8, fy - 22], [x - lw * 0.8, fy - 22]], under, L.INK);
		o += poly([[x - lw * 1.04, hy], [x + lw * 1.04, hy], [x + lw * 0.86, hy + 64], [x - lw * 0.9, hy + 60]], plate, L.INK);
		o += poly([[x - lw * 0.7, hy + 2], [x - lw * 0.2, hy + 2], [x - lw * 0.3, hy + 56], [x - lw * 0.75, hy + 54]], lt(plate, 0.12));
		o += poly([[x - lw * 0.62, hy + 66], [x + lw * 0.62, hy + 66], [x + lw * 0.7, hy + 84], [x, hy + 92], [x - lw * 0.7, hy + 84]], trim, L.INK);
		o += poly([[x - lw * 0.86, hy + 90], [x + lw * 0.86, hy + 90], [x + lw * 0.8 * F.plate, fy - 30], [x - lw * 0.8 * F.plate, fy - 30]], plate, L.INK);
		o += poly([[x - lw * 0.95, fy - 32], [x + lw * 0.95, fy - 32], [x + lw * 1.15 + k * 4, fy - 4], [x - lw * 1.15 + k * 4, fy - 4]], '#1a1c22', L.INK) }
	/* torso: undersuit, abdomen bands, chest plate in the field colour with the flag's second colour */
	o += poly([[cx - sw, sy], [cx + sw, sy], [cx + sw * 0.78, hy + 4], [cx - sw * 0.78, hy + 4]], under, L.INK);
	for (let i = 0; i < 3; i++) o += poly([[cx - sw * (0.62 - i * 0.03), wy - 26 + i * 10], [cx + sw * (0.62 - i * 0.03), wy - 26 + i * 10], [cx + sw * (0.6 - i * 0.03), wy - 18 + i * 10], [cx - sw * (0.6 - i * 0.03), wy - 18 + i * 10]], metal, L.INK);
	const chest = [[cx - sw * 0.96, sy + 2], [cx + sw * 0.96, sy + 2], [cx + sw * 0.86, sy + 56 * F.plate], [cx + sw * 0.4, wy - 28], [cx - sw * 0.4, wy - 28], [cx - sw * 0.86, sy + 56 * F.plate]];
	o += poly(chest, plate, L.INK);
	o += `<defs><clipPath id="${id}c"><polygon points="${pts(chest)}"/></clipPath></defs><g clip-path="url(#${id}c)">`;
	const g = S.gov;
	if (g == 'Republic') o += `<rect x="${f1(cx - sw * 0.22)}" y="0" width="${f1(sw * 0.44)}" height="440" fill="${B}"/>`;
	else if (g == 'Hegemony') o += `<rect x="0" y="${f1(wy - 52)}" width="200" height="60" fill="${B}"/>`;
	else if (g == 'Compact') o += `<rect x="${cx}" y="0" width="100" height="440" fill="${B}"/>`;
	else if (g == 'Assembly') o += `<polygon points="${pts(chest)}" fill="none" stroke="${B}" stroke-width="12"/>`;
	else if (g == 'Theocracy') o += `<rect x="${f1(cx - 5)}" y="0" width="10" height="440" fill="${B}"/>`;
	else if (g == 'Directorate') o += `<polygon points="${pts([[cx + sw, sy], [cx + sw - 18, sy], [cx - sw, wy - 46], [cx - sw, wy - 24]])}" fill="${B}"/>`;
	else if (g == 'Collective') { for (let i = 0; i < 10; i++) if (i % 2 == 0) o += `<rect x="${f1(cx - sw + i * sw / 5)}" y="${f1(wy - 40)}" width="${f1(sw / 5)}" height="12" fill="${B}"/>` }
	else if (g == 'Security') o += [0, 1].map(i => `<polygon points="${pts([[cx - sw, wy - 60 + i * 16], [cx, wy - 46 + i * 16], [cx + sw, wy - 60 + i * 16], [cx + sw, wy - 52 + i * 16], [cx, wy - 38 + i * 16], [cx - sw, wy - 52 + i * 16]])}" fill="${B}"/>`).join('');
	else if (g == 'Throne') o += `<rect x="0" y="${f1(wy - 44)}" width="200" height="16" fill="${B}"/><rect x="${f1(cx - sw * 0.4)}" y="${f1(wy - 56)}" width="${f1(sw * 0.8)}" height="12" fill="${B}"/>`;
	o += poly([[cx - sw * 0.96, sy + 2], [cx - sw * 0.2, sy + 2], [cx - sw * 0.3, sy + 30], [cx - sw * 0.9, sy + 34]], '#ffffff', 'opacity="0.1"') + '</g>';
	o += poly(chest, 'none', L.INK);
	/* the power cell on the sternum, glowing in the sun's colour */
	o += poly([[cx - 7, sy + 22], [cx + 7, sy + 22], [cx + 9, sy + 34], [cx, sy + 40], [cx - 9, sy + 34]], '#1a1c22', L.INK) + `<circle cx="${cx}" cy="${sy + 31}" r="3.6" fill="${sun}"/>`;
	o += emblem(P, cx - sw * 0.52, sy + 24, 20);
	/* belt: the utility pouches and the sun clasp */
	o += `<rect x="${f1(cx - sw * 0.82)}" y="${f1(hy - 6)}" width="${f1(sw * 1.64)}" height="10" fill="#15171c" stroke="${L.LINE}"/>`;
	for (const k of [-1, 1]) o += `<rect x="${f1(cx + k * sw * 0.55 - 7)}" y="${f1(hy - 4)}" width="14" height="16" rx="2" fill="#2b2f37" stroke="${L.LINE}"/>`;
	o += `<circle cx="${cx}" cy="${f1(hy - 1)}" r="5" fill="${sun}" stroke="${L.LINE}"/>`;
	/* arms */
	const aw = 11 * F.sw * bk;
	for (const k of [-1, 1]) { const x0 = cx + k * (sw + 2), x1 = cx + k * (sw + 10 * F.sw), ey = wy + 8;
		o += poly([[x0 - aw, sy + 6], [x0 + aw, sy + 6], [x1 + aw * 0.9, ey], [x1 - aw * 0.9, ey]], under, L.INK);
		o += poly([[x0 - aw * 1.05, sy + 20], [x0 + aw * 1.05, sy + 20], [x0 + aw + k * 2, sy + 58], [x0 - aw + k * 2, sy + 58]], plate, L.INK);
		o += poly([[x1 - aw * 1.08, ey - 46], [x1 + aw * 1.08, ey - 46], [x1 + aw, ey - 6], [x1 - aw, ey - 6]], plate, L.INK) + poly([[x1 - aw * 1.08, ey - 46], [x1 + aw * 1.08, ey - 46], [x1 + aw * 1.06, ey - 38], [x1 - aw * 1.06, ey - 38]], trim);
		o += `<ellipse cx="${f1(x1)}" cy="${f1(ey + 6)}" rx="${f1(aw * 0.85)}" ry="${f1(aw * 1.05)}" fill="#15171c" stroke="${L.LINE}"/>` }
	/* shoulders, in the people's own shape */
	for (const k of [-1, 1]) { const x = cx + k * sw, p = F.pad;
		if (S.device == 'wings') for (let q = 2; q >= 0; q--) o += poly([[x - k * 12, sy - 6], [x + k * (14 + q * 6) * p, sy - 4 + q * 4], [x + k * (16 + q * 7) * p, sy + 12 + q * 7 * p], [x - k * 4, sy + 10 + q * 3]], q == 0 ? lt(A, 0.25) : q == 1 ? A : dk(A, 0.25), L.INK);
		else if (S.device == 'mountain') { o += poly([[x - k * 16, sy - 10], [x + k * 18 * p, sy - 6], [x + k * 22 * p, sy + 20 * p], [x - k * 10, sy + 16]], A, L.INK); o += poly([[x - k * 4, sy - 16], [x + k * 12 * p, sy - 12], [x + k * 14 * p, sy + 2], [x - k * 6, sy]], lt(A, 0.2), L.INK) }
		else { o += `<ellipse cx="${f1(x + k * 4 * p)}" cy="${f1(sy + 6)}" rx="${f1(18 * p)}" ry="${f1(14 * p)}" fill="${A}" stroke="${L.LINE}" stroke-width="1.2"/><ellipse cx="${f1(x + k * 4 * p)}" cy="${f1(sy + 6)}" rx="${f1(18 * p)}" ry="${f1(5 * p)}" fill="none" stroke="${B}" stroke-width="2.4"/>` } }
	/* collar and helmet; the visor tinted for the people's sight */
	o += poly([[cx - 16, sy - 10], [cx + 16, sy - 10], [cx + 20, sy + 6], [cx - 20, sy + 6]], trim, L.INK);
	const hx = (f == 'heavy' ? 21 : f == 'light' ? 15.5 : 18) * (build == 'heavy' ? 1.08 : 1), cyh = top + hh, vis = L.visorOf(S);
	if (F.helm == 'slim') o += `<line x1="${cx + hx - 4}" y1="${cyh - 6}" x2="${cx + hx + 4}" y2="${cyh - hh - 14}" stroke="#4a505b" stroke-width="2"/><circle cx="${cx + hx + 4}" cy="${cyh - hh - 14}" r="2" fill="${sun}"/>`;
	o += poly([[cx - hx, cyh - 4], [cx - hx * 0.7, cyh - hh], [cx + hx * 0.7, cyh - hh], [cx + hx, cyh - 4], [cx + hx * 0.84, cyh + hh - 2], [cx - hx * 0.84, cyh + hh - 2]], dk(A, 0.35), L.INK);
	if (F.helm == 'brow') o += poly([[cx - hx * 1.05, cyh - 6], [cx + hx * 1.05, cyh - 6], [cx + hx * 0.9, cyh - 12], [cx - hx * 0.9, cyh - 12]], B, L.INK);
	o += poly([[cx - hx * 0.82, cyh - 4], [cx + hx * 0.82, cyh - 4], [cx + hx * 0.6, cyh + 8], [cx - hx * 0.6, cyh + 8]], vis, L.INK) + poly([[cx - hx * 0.7, cyh - 3], [cx - hx * 0.2, cyh - 3], [cx - hx * 0.3, cyh + 2], [cx - hx * 0.66, cyh + 2]], '#ffffff', 'opacity="0.35"');
	o += poly([[cx - hx * 0.4, cyh + 10], [cx + hx * 0.4, cyh + 10], [cx + hx * 0.3, cyh + hh - 3], [cx - hx * 0.3, cyh + hh - 3]], '#2b2f37', L.INK);
	/* the heavy mount: a rotary cannon slung at the hip; the others, a rifle on the back over the right shoulder */
	if (f == 'heavy') o += poly([[cx + sw + 8, wy - 2], [cx + sw + 34, wy - 2], [cx + sw + 34, wy + 26], [cx + sw + 8, wy + 26]], '#3a3f49', L.INK) + [0, 1, 2].map(i => `<rect x="${f1(cx + sw + 12 + i * 7)}" y="${f1(wy + 26)}" width="5" height="54" fill="#2b2f37" stroke="${L.LINE}" stroke-width="0.8"/>`).join('') + `<rect x="${f1(cx + sw + 8)}" y="${f1(wy + 4)}" width="26" height="4" fill="${sun}"/>`;
	else o += poly([[cx + sw - 6, sy - 24], [cx + sw + 2, sy - 28], [cx - sw * 0.3, wy + 6], [cx - sw * 0.38, wy + 2]], '#2b2f37', L.INK);
	o += '</g>' + `<g clip-path="url(#${id}r)" filter="url(#${id}d)"><use href="#${id}"/></g>`;
	/* slot markers, as on a ship's plan: numbered, coloured by kind */
	const marks = [];
	if (slots) {
		marks.push(['core', cx, cyh + 2, 'Visor'], ['core', cx, sy + 31, 'Power cell'], ['core', cx - sw * 0.42 - 3, hy + 30, 'Servos'], ['core', cx - sw - 6 * F.sw, sy + 40, 'Jump jets'], ['core', cx + 20, sy - 2, 'Seal and rebreather'], ['core', cx + sw + 6 * F.sw, sy + 40, 'Battery'], ['core', cx + sw * 0.42 + 3, hy + 76, 'Drop beacon']);
		const ni = f == 'light' ? 2 : f == 'heavy' ? 6 : 4;
		for (let i = 0; i < ni; i++) marks.push(['internal', cx + (i % 2 ? 1 : -1) * sw * 0.42, sy + 52 + Math.floor(i / 2) * 18 * (f == 'heavy' ? 0.8 : 1), 'Internal slot, size ' + ['3', '3', '2', '2', '1', '1'][i]]);
		marks.push(['external', cx - sw * 0.55, hy + 4, 'Sidearm mount (small)'], ['external', cx + sw - 4, sy - 22, 'Primary mount (medium)']);
		if (f == 'heavy') marks.push(['external', cx + sw + 21, wy + 12, 'Heavy mount (large)']);
		marks.push(['utility', cx + sw * 0.55, hy + 4, 'Utility mount']);
		if (f != 'heavy') marks.push(['utility', cx - sw - 4, sy - 2, 'Utility mount']) }
	marks.forEach((m, i) => { o += `<circle cx="${f1(m[1])}" cy="${f1(m[2])}" r="7.5" fill="${SLOT[m[0]]}" stroke="#0a1220" stroke-width="1.4"/>` + text(m[1], m[2] + 3.5, String(i + 1), {fill: '#0a1220', size: 9, bold: true, anchor: 'middle'}) });
	return {svg: o, marks};
}
function sheet() {
	const P = power('Voral'), w = 1212; let body = '';
	/* card 1: the three frames */
	let o = text(18, 30, 'The three frames, fitted as ships are fitted', {fill: '#e8e6df', size: 16, bold: true}) + text(18, 48, P.short + ' colours, its people\'s build. Markers as on Rifthelm\'s ship plan:', {fill: '#9aa3b2', size: 11});
	let lx = 640; for (const [k, lab] of [['core', 'core module'], ['internal', 'internal slot'], ['external', 'weapon mount'], ['utility', 'utility mount']]) { o += `<circle cx="${lx}" cy="44" r="6" fill="${SLOT[k]}"/>` + text(lx + 10, 48, lab, {size: 11}); lx += 120 }
	['light', 'medium', 'heavy'].forEach((f, i) => { const x = 18 + i * 392, s = suit(P, f, P.m.species.build, true);
		o += `<svg x="${x}" y="64" width="190" height="418" viewBox="0 0 200 440">${s.svg}</svg>`;
		o += text(x + 196, 84, FRAMES[f].name, {fill: '#e8e6df', size: 13, bold: true}) + para(x + 196, 102, FRAMES[f].text, 30, {size: 10.2, fill: '#9aa3b2'});
		s.marks.forEach((m, k) => { const y = 190 + k * 16.2; o += `<circle cx="${x + 202}" cy="${y - 4}" r="6" fill="${SLOT[m[0]]}"/>` + text(x + 202, y - 0.5, String(k + 1), {fill: '#0a1220', size: 8, bold: true, anchor: 'middle'}) + text(x + 212, y, m[3], {size: 10}) }) });
	o += text(18, 488, 'Internal slots take shield emitters, armour plates, ammo racks or a medical kit; utility mounts a motion scanner, grenades, a repair tool, a nanohive, or the Precursor cloak.', {size: 10.5, fill: '#c9cfda'});
	o += text(18, 508, 'Grades as on ships: C (stock), B ×1.15, A ×1.3, P (Precursor, from the Rift\'s blueprints) ×1.6. The power cell must cover what the modules draw. Contraband variants (+20%) from the Contraband Merchant, Hardcore only.', {size: 10.5, fill: '#c9cfda'});
	body += card(16, 74, w - 32, 522, o);
	/* card 2: every power's medium frame */
	o = text(18, 30, 'Every great power\'s mercenaries: the medium frame in its colours, on its people\'s build', {fill: '#e8e6df', size: 16, bold: true}) + text(18, 48, 'Visors tinted for each people\'s sight (infrared: red; ultraviolet: violet; visible: pale blue); shoulders in each people\'s shape (winged, mountain, orbit).', {fill: '#9aa3b2', size: 11});
	M.forEach((m, i) => { const Q = power(m.name.replace(/^The /, '')), x = 18 + (i % 6) * 194, y = 62 + Math.floor(i / 6) * 330, s = suit(Q, 'medium', m.species.build, false);
		o += `<svg x="${x + 22}" y="${y}" width="140" height="300" viewBox="0 0 200 440">${s.svg}</svg>` + L.flag(Q, x + 6, y + 278, 36) + text(x + 48, y + 290, Q.short, {fill: '#e8e6df', size: 10.2, bold: true}) + text(x + 48, y + 303, m.species.build + ' build · ' + Q.S.why.second.split(' ')[0] + ' sight', {size: 9.4, fill: '#9aa3b2'}) });
	body += card(16, 610, w - 32, 724, o);
	return L.sheet(w, 1350, 'Rifthelm: Flashpoint · suits (concept)', 'A suit is fitted the way a ship is: a frame, its core modules, internal slots, weapon mounts and utility mounts, graded and powered.', body);
}
module.exports = {sheet, suit, FRAMES, SLOT};
if (require.main === module) require('fs').writeFileSync(process.argv[2] || 'suits.svg', sheet());
