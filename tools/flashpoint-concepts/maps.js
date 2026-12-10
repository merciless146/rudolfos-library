/* Flashpoint concept sheet 1: battlefields. For each, a view across the field from one side's drop zone (the particle
   cannon in the middle, the enemy's capital ship in the sky) and the field's plan from above: the cannon's control
   ring, the two drop zones, the cover and the lanes. Concepts only. GPL-2.0-or-later. */
const L = require('./lib.js');
const {f1, pts, poly, mix, dk, lt, rng, uid, text, para, power, emblem, card} = L;

/* the four fields: a world type the ships can't land on, a pair of powers at war, and what the ground is made of */
const FIELDS = [
	{name: 'Hollowfrost Relay', type: 'Tundra', a: 'Voral', b: 'Calarx', time: 'dusk',
		sky: ['#2a3550', '#8a9cb8', '#e9c9a8'], ground: ['#cfd9e4', '#9eadbd', '#6d7d90'], sun: '#ffd9a0', fog: '#c9d4e2',
		world: 'Tundra world · 0.9 g · thin, cold air (−31 °C at dusk)', why: 'Not landable: it has an atmosphere, and no hull has a heat shield.',
		play: 'Open snowfields and two frozen crevasses as the long lanes; the cannon on a crag of black rock. Breath freezes: a seal is optional, a heater is not. Snow muffles footsteps; ice ridges block the motion scanner.',
		feature: 'ice'},
	{name: 'Cinder Gate', type: 'Exotic', a: 'Zeuth', b: 'Kaak', time: 'day',
		sky: ['#5a2a10', '#b0602a', '#f0b060'], ground: ['#e0bd6b', '#9e6b2e', '#5a3a1c'], sun: '#fff0c0', fog: '#d8944a',
		world: 'Exotic world · 2.8 g · crushing, scalding haze (38 bar, 610 K)', why: 'Not landable: too heavy for any hull, and its air would crush one.',
		play: 'Heavy-world rules: jump jets barely lift, every round drops fast in the thick air, and suits need a full seal. Basalt pillars and a ruined gate give close cover around the cannon; vents of hot gas blind the visor.',
		feature: 'pillars'},
	{name: 'Lantern Quarter', type: 'EarthLike', a: 'Nyarmos', b: 'Isharroias', time: 'night',
		sky: ['#05070d', '#0e1830', '#26324a'], ground: ['#3a4048', '#262a31', '#15171c'], sun: '#e8eef8', fog: '#1d2838',
		world: 'Earth-like world · 1.0 g · breathable air, a city of 40 million', why: 'Not landable: an atmosphere (no heat shield), and the city\'s own airspace.',
		play: 'Street fighting at night under the city\'s lights. The cannon stands in a plaza on the old Hegemony docks; boulevards are the long lanes, alleys and rooftops the flanks. No seal needed: helmets off in the drop zone.',
		feature: 'city'},
	{name: 'Mirewood Anchorage', type: 'Forest', a: 'Halumtori', b: 'Routoraetis', time: 'day',
		sky: ['#5f8a7a', '#a9c7b4', '#e4efe0'], ground: ['#2b5a2b', '#1d4220', '#10260f'], sun: '#fff8d8', fog: '#9fbfa8',
		world: 'Forest world · 1.3 g · dense, humid air, giant trees', why: 'Not landable: an atmosphere, and nowhere to put a pad under the canopy.',
		play: 'The cannon is built into a Precursor terrace of dark jade stone, its circuits lit. Roots and fallen trunks make a maze of cover; the canopy hides the sky, so orbital strikes need a clearing marked first.',
		feature: 'trees'}];

/* the cannon, seen from the front at a given size: a tripod of pylons, the barrel tilted to the sky, the ring of its
   accelerator glowing in the holder's colour, and its beam into orbit */
function cannonVista(x, y, s, col, beam) {
	let o = '';
	if (beam) { const [x0, y0] = [x + s * 0.13, y - s * 1.11], [x1, y1] = beam, d = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / d, ny = (x1 - x0) / d, k = s * 0.08;
		o += poly([[x0 + nx * k * 0.4, y0 + ny * k * 0.4], [x0 - nx * k * 0.4, y0 - ny * k * 0.4], [x1 - nx * k * 1.6, y1 - ny * k * 1.6], [x1 + nx * k * 1.6, y1 + ny * k * 1.6]], col, 'opacity="0.22"');
		o += `<line x1="${f1(x0)}" y1="${f1(y0)}" x2="${f1(x1)}" y2="${f1(y1)}" stroke="${col}" stroke-width="${f1(s * 0.07)}" opacity="0.55"/><line x1="${f1(x0)}" y1="${f1(y0)}" x2="${f1(x1)}" y2="${f1(y1)}" stroke="#ffffff" stroke-width="${f1(s * 0.025)}" opacity="0.95"/>`;
		o += `<circle cx="${f1(x1)}" cy="${f1(y1)}" r="${f1(s * 0.22)}" fill="${col}" opacity="0.35"/><circle cx="${f1(x1)}" cy="${f1(y1)}" r="${f1(s * 0.09)}" fill="#ffffff" opacity="0.9"/>` }
	o += poly([[x - s * 0.7, y], [x - s * 0.18, y - s * 0.5], [x - s * 0.06, y - s * 0.46], [x - s * 0.5, y]], '#3a3f49', L.INK);
	o += poly([[x + s * 0.7, y], [x + s * 0.18, y - s * 0.5], [x + s * 0.06, y - s * 0.46], [x + s * 0.5, y]], '#2b2f37', L.INK);
	o += poly([[x - s * 0.22, y - s * 0.42], [x + s * 0.22, y - s * 0.42], [x + s * 0.16, y - s * 0.62], [x - s * 0.16, y - s * 0.62]], '#4a505b', L.INK);
	o += poly([[x - s * 0.08, y - s * 0.6], [x + s * 0.1, y - s * 0.6], [x + s * 0.2, y - s * 1.1], [x + s * 0.06, y - s * 1.12]], '#565d69', L.INK);
	o += `<ellipse cx="${f1(x + s * 0.05)}" cy="${f1(y - s * 0.66)}" rx="${f1(s * 0.2)}" ry="${f1(s * 0.06)}" fill="none" stroke="${col}" stroke-width="${f1(s * 0.035)}"/>`;
	o += `<ellipse cx="${f1(x + s * 0.11)}" cy="${f1(y - s * 0.86)}" rx="${f1(s * 0.15)}" ry="${f1(s * 0.045)}" fill="none" stroke="${col}" stroke-width="${f1(s * 0.03)}"/>`;
	return o;
}
/* a capital ship in the sky: the long hull from below-side, its livery in the power's colours, a little smaller with
   distance; damage shows as fires along the hull */
function capitalSky(x, y, s, P, dmg) {
	let o = poly([[x - s, y], [x - s * 0.6, y - s * 0.16], [x + s * 0.7, y - s * 0.14], [x + s, y + s * 0.02], [x + s * 0.7, y + s * 0.12], [x - s * 0.7, y + s * 0.1]], dk(P.A, 0.2), 'opacity="0.85"');
	o += poly([[x - s * 0.6, y - s * 0.16], [x + s * 0.7, y - s * 0.14], [x + s * 0.2, y - s * 0.05], [x - s * 0.5, y - s * 0.05]], P.B, 'opacity="0.7"');
	for (const k of [-0.95, -0.9]) o += `<circle cx="${f1(x + s * k)}" cy="${f1(y + s * 0.01)}" r="${f1(s * 0.035)}" fill="#7fd0ff" opacity="0.9"/>`;
	for (let i = 0; i < dmg; i++) o += `<circle cx="${f1(x - s * 0.4 + i * s * 0.35)}" cy="${f1(y + s * 0.03)}" r="${f1(s * 0.05)}" fill="#ffb35a" opacity="0.9"/><circle cx="${f1(x - s * 0.4 + i * s * 0.35)}" cy="${f1(y + s * 0.03)}" r="${f1(s * 0.1)}" fill="#ff6a2a" opacity="0.35"/>`;
	return o;
}
function vista(Fd, A, B, w, h) {
	const id = uid('v'), r = rng(Fd.name.length * 7919), g = Fd.ground;
	let o = `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${Fd.sky[0]}"/><stop offset="0.6" stop-color="${Fd.sky[1]}"/><stop offset="1" stop-color="${Fd.sky[2]}"/></linearGradient><clipPath id="${id}c"><rect width="${w}" height="${h}" rx="4"/></clipPath></defs><g clip-path="url(#${id}c)">`;
	o += `<rect width="${w}" height="${h}" fill="url(#${id}s)"/>`;
	if (Fd.time == 'night') for (let i = 0; i < 90; i++) o += `<circle cx="${f1(r() * w)}" cy="${f1(r() * h * 0.5)}" r="${f1(0.4 + r() * 0.9)}" fill="#ffffff" opacity="${f1(0.3 + r() * 0.6)}"/>`;
	/* the sun, or at night a moon; the enemy's capital ship, hit twice already, and a friendly one farther off */
	if (Fd.time == 'night') o += `<circle cx="${w * 0.8}" cy="${h * 0.14}" r="16" fill="${Fd.sun}"/><circle cx="${w * 0.8 + 6}" cy="${h * 0.14 - 3}" r="14" fill="${Fd.sky[0]}" opacity="0.92"/>`;
	else o += `<circle cx="${w * 0.84}" cy="${h * (Fd.time == 'dusk' ? 0.5 : 0.18)}" r="${Fd.time == 'dusk' ? 26 : 20}" fill="${Fd.sun}" opacity="0.95"/><circle cx="${w * 0.84}" cy="${h * (Fd.time == 'dusk' ? 0.5 : 0.18)}" r="${Fd.time == 'dusk' ? 60 : 46}" fill="${Fd.sun}" opacity="0.18"/>`;
	const target = [w * 0.66, h * 0.13], beamOn = target;
	o += capitalSky(w * 0.66, h * 0.13, 70, B, 2) + capitalSky(w * 0.2, h * 0.2, 30, A, 0);
	/* far ridges, then the field */
	const ridge = (y0, amp, col, n) => { const p = [[0, h]]; for (let i = 0; i <= n; i++) p.push([i * w / n, y0 - r() * amp]); p.push([w, h]); return poly(p, col) };
	o += ridge(h * 0.6, h * 0.12, mix(g[2], Fd.fog, 0.55), 14);
	if (Fd.feature == 'city') { /* skyline: towers with lit windows */
		for (let i = 0; i < 30; i++) { const bw = 12 + r() * 26, bh = 30 + r() * 110, bx = i * (w / 30) + r() * 6, by = h * 0.64 - bh;
			o += `<rect x="${f1(bx)}" y="${f1(by)}" width="${f1(bw)}" height="${f1(bh + 30)}" fill="${mix('#0b0e14', '#1b2230', r())}"/>`;
			for (let k = 0; k < bh / 9; k++) for (let j = 0; j < bw / 7; j++) if (r() < 0.35) o += `<rect x="${f1(bx + 2 + j * 7)}" y="${f1(by + 4 + k * 9)}" width="3" height="4" fill="${r() < 0.8 ? '#ffc977' : '#ffe9b8'}" opacity="${f1(0.55 + r() * 0.45)}"/>` } }
	o += ridge(h * 0.7, h * 0.06, mix(g[1], Fd.fog, 0.3), 10);
	o += poly([[0, h * 0.72], [w, h * 0.7], [w, h], [0, h]], g[1]);
	o += poly([[0, h * 0.86], [w * 0.3, h * 0.78], [w * 0.5, h * 0.8], [w, h * 0.84], [w, h], [0, h]], g[0], 'opacity="0.55"');
	/* the field's own features */
	if (Fd.feature == 'ice') { o += poly([[w * 0.38, h * 0.72], [w * 0.47, h * 0.58], [w * 0.55, h * 0.6], [w * 0.62, h * 0.72]], '#1b1f27', L.INK); for (const [x0, y0] of [[0.1, 0.9], [0.75, 0.88]]) o += `<path d="M${w * x0},${h * y0} l40,-8 l30,6 l46,-10" stroke="#5a6b80" stroke-width="3" fill="none"/>`; for (let i = 0; i < 9; i++) { const x = r() * w, y = h * 0.74 + r() * h * 0.2; o += poly([[x, y], [x + 8, y - 10 - r() * 10], [x + 16, y]], '#e6eef7', 'stroke="#8ea0b4" stroke-width="0.8"') } }
	if (Fd.feature == 'pillars') { o += poly([[w * 0.36, h * 0.72], [w * 0.4, h * 0.55], [w * 0.6, h * 0.55], [w * 0.64, h * 0.72]], '#3a2a1c', L.INK); for (const x of [0.12, 0.27, 0.73, 0.88]) { const ph = 60 + r() * 50; o += poly([[w * x - 10, h * 0.8], [w * x - 7, h * 0.8 - ph], [w * x + 7, h * 0.8 - ph - 6], [w * x + 10, h * 0.8]], '#2b1e14', L.INK) + poly([[w * x - 7, h * 0.8 - ph], [w * x + 7, h * 0.8 - ph - 6], [w * x + 9, h * 0.8 - ph + 4]], '#5a3a1c') } for (let i = 0; i < 4; i++) { const x = r() * w; o += `<ellipse cx="${f1(x)}" cy="${f1(h * 0.62)}" rx="12" ry="40" fill="${Fd.fog}" opacity="0.25"/>` } }
	if (Fd.feature == 'city') { o += `<rect x="${w * 0.36}" y="${h * 0.7}" width="${w * 0.28}" height="${h * 0.05}" fill="#4a505b" stroke="${L.LINE}"/>`; for (const x of [0.06, 0.24, 0.76, 0.92]) o += `<line x1="${w * x}" y1="${h * 0.95}" x2="${w * x}" y2="${h * 0.62}" stroke="#2b2f37" stroke-width="3"/><circle cx="${w * x}" cy="${h * 0.62}" r="5" fill="#ffd38a"/><circle cx="${w * x}" cy="${h * 0.62}" r="22" fill="#ffd38a" opacity="0.18"/>`; o += poly([[w * 0.02, h], [w * 0.06, h * 0.78], [w * 0.16, h * 0.8], [w * 0.2, h]], '#2b2f37', L.INK) + poly([[w * 0.8, h], [w * 0.83, h * 0.8], [w * 0.95, h * 0.78], [w * 0.98, h]], '#2b2f37', L.INK) }
	if (Fd.feature == 'trees') { for (let i = 0; i < 9; i++) { const x = (i + 0.5) * w / 9 + (r() - 0.5) * 20, tw = 10 + r() * 10; if (Math.abs(x - w / 2) < 70) continue; o += poly([[x - tw, h * 0.9], [x - tw * 0.6, h * 0.1], [x + tw * 0.6, h * 0.1], [x + tw, h * 0.9]], dk('#4a3a24', 0.2 + r() * 0.3), L.INK) } o += poly([[0, 0], [w, 0], [w, h * 0.16], [w * 0.7, h * 0.24], [w * 0.55, h * 0.12], [w * 0.4, h * 0.22], [0, h * 0.18]], '#1d4220', 'opacity="0.92"'); o += poly([[w * 0.34, h * 0.73], [w * 0.38, h * 0.62], [w * 0.62, h * 0.62], [w * 0.66, h * 0.73]], '#16352a', L.INK); for (let i = 0; i < 6; i++) o += `<line x1="${f1(w * 0.38 + i * 22)}" y1="${f1(h * 0.65)}" x2="${f1(w * 0.38 + i * 22 + 12)}" y2="${f1(h * 0.65)}" stroke="#58f0b0" stroke-width="1.6" opacity="0.8"/>`; o += `<rect x="${w * 0.47}" y="${h * 0.665}" width="${w * 0.06}" height="${h * 0.03}" fill="#58f0b0" opacity="0.45"/>` }
	/* the cannon, held by side A (its ring and beam in A's sun colour) */
	o += cannonVista(w * 0.5, h * (Fd.feature == 'pillars' ? 0.56 : Fd.feature == 'ice' ? 0.6 : Fd.feature == 'trees' ? 0.63 : 0.71), 92, A.sun, beamOn);
	/* two mercenaries of side A in the foreground, from behind (silhouettes in A's field colour) */
	for (const [x, s] of [[0.2, 1], [0.32, 0.78]]) { const X = w * x, Y = h * 0.98; o += poly([[X - 14 * s, Y], [X - 16 * s, Y - 46 * s], [X - 10 * s, Y - 60 * s], [X + 10 * s, Y - 60 * s], [X + 16 * s, Y - 46 * s], [X + 14 * s, Y]], dk(A.A, 0.15), L.INK) + `<ellipse cx="${f1(X)}" cy="${f1(Y - 68 * s)}" rx="${f1(9 * s)}" ry="${f1(10 * s)}" fill="${dk(A.A, 0.3)}" stroke="${L.LINE}"/>` + poly([[X - 16 * s, Y - 46 * s], [X - 10 * s, Y - 60 * s], [X + 10 * s, Y - 60 * s], [X + 16 * s, Y - 46 * s]], A.B, 'opacity="0.9"') + `<line x1="${f1(X + 14 * s)}" y1="${f1(Y - 40 * s)}" x2="${f1(X + 34 * s)}" y2="${f1(Y - 54 * s)}" stroke="#1a1c22" stroke-width="${f1(5 * s)}"/>` }
	o += `<rect width="${w}" height="${h}" fill="${Fd.fog}" opacity="${Fd.feature == 'pillars' ? 0.12 : 0.05}"/></g>`;
	return o;
}
/* the field from above: 300 × 300 m; the ring at the centre, side A's drop zone at the bottom, side B's at the top */
function plan(Fd, A, B, s) {
	const r = rng(Fd.name.length * 104729), id = uid('p'), g = Fd.ground, c = s / 2;
	let o = `<defs><clipPath id="${id}"><rect width="${s}" height="${s}" rx="4"/></clipPath></defs><g clip-path="url(#${id})"><rect width="${s}" height="${s}" fill="${dk(g[1], 0.35)}"/>`;
	for (let i = 0; i < 40; i++) o += `<circle cx="${f1(r() * s)}" cy="${f1(r() * s)}" r="${f1(8 + r() * 26)}" fill="${g[r() < 0.5 ? 0 : 2]}" opacity="0.13"/>`;
	/* cover, mirrored so that both sides get the same ground */
	const both = f => f(1) + f(-1), m = (x, y, k) => [c + (x - c) * k, c + (y - c) * k];
	for (let i = 0; i < 9; i++) { const x = 30 + r() * (s - 60), y = 40 + r() * (s / 2 - 70), kind = r();
		o += both(k => { const [X, Y] = m(x, y, k);
			if (Fd.feature == 'city') return `<rect x="${f1(X - 14)}" y="${f1(Y - 10)}" width="28" height="20" fill="#3a4048" stroke="#0c0e12"/>`;
			if (Fd.feature == 'trees') return `<circle cx="${f1(X)}" cy="${f1(Y)}" r="${f1(7 + kind * 6)}" fill="#2b5a2b" stroke="#10260f"/><circle cx="${f1(X)}" cy="${f1(Y)}" r="3" fill="#4a3a24"/>`;
			if (Fd.feature == 'pillars') return `<polygon points="${pts([[X - 6, Y - 8], [X + 7, Y - 6], [X + 6, Y + 8], [X - 7, Y + 6]])}" fill="#2b1e14" stroke="#0c0e12"/>`;
			return `<polygon points="${pts([[X - 14, Y], [X - 4, Y - 7], [X + 14, Y - 2], [X + 6, Y + 6]])}" fill="#e6eef7" stroke="#8ea0b4"/>` }) }
	/* the lanes */
	if (Fd.feature == 'ice') for (const k of [-1, 1]) o += `<path d="M${c + k * 95},${s} Q${c + k * 120},${c} ${c + k * 95},0" stroke="#1b2a3a" stroke-width="14" fill="none" opacity="0.8"/>`;
	if (Fd.feature == 'city') o += `<rect x="${c - 11}" y="0" width="22" height="${s}" fill="#4a505b" opacity="0.6"/><rect x="0" y="${c - 9}" width="${s}" height="18" fill="#4a505b" opacity="0.4"/>` + [-1, 1].map(k => `<rect x="${c + k * 100 - 5}" y="0" width="10" height="${s}" fill="#4a505b" opacity="0.5"/>`).join('');
	if (Fd.feature == 'pillars') o += `<path d="M0,${c - 40} Q${c},${c + 10} ${s},${c - 40}" stroke="#ff8a3a" stroke-width="2" stroke-dasharray="4 5" fill="none" opacity="0.7"/>`;
	if (Fd.feature == 'trees') for (let i = 0; i < 6; i++) o += `<line x1="${f1(r() * s)}" y1="${f1(r() * s)}" x2="${f1(r() * s)}" y2="${f1(r() * s)}" stroke="#4a3a24" stroke-width="5" stroke-linecap="round" opacity="0.8"/>`;
	/* the control ring and the cannon */
	o += `<circle cx="${c}" cy="${c}" r="34" fill="${A.sun}" opacity="0.12" stroke="${A.sun}" stroke-width="2" stroke-dasharray="6 4"/><circle cx="${c}" cy="${c}" r="9" fill="#565d69" stroke="#0c0e12"/><circle cx="${c}" cy="${c}" r="3.5" fill="${A.sun}"/>`;
	/* drop zones: each side's colours and emblem */
	for (const [P, y, lab] of [[A, s - 26, 'A'], [B, 26, 'B']]) o += `<rect x="${c - 46}" y="${y - 16}" width="92" height="32" rx="4" fill="${P.A}" stroke="${P.B}" stroke-width="3" opacity="0.92"/>` + emblem(P, c - 26, y, 24) + text(c + 2, y + 4, 'DROP ' + lab, {fill: L.contrast(P.A, '#ffffff') > 3 ? '#ffffff' : '#0c0e12', size: 10, bold: true});
	o += `<line x1="${s - 70}" y1="${s - 8}" x2="${s - 20}" y2="${s - 8}" stroke="#e8e6df" stroke-width="2"/>` + text(s - 45, s - 12, '50 m', {fill: '#e8e6df', size: 9, anchor: 'middle'});
	return o + '</g>';
}
function sheet() {
	const cw = 1180, ch = 360; let body = '';
	FIELDS.forEach((Fd, i) => {
		const A = power(Fd.a), B = power(Fd.b), y = 74 + i * (ch + 14);
		let o = `<svg x="16" y="16" width="560" height="${ch - 32}">${vista(Fd, A, B, 560, ch - 32)}</svg>`;
		o += `<svg x="592" y="16" width="${ch - 32}" height="${ch - 32}">${plan(Fd, A, B, ch - 32)}</svg>`;
		const tx = 608 + ch - 32;
		o += text(tx, 40, Fd.name, {fill: '#e8e6df', size: 18, bold: true}) + para(tx, 60, Fd.world, 46, {fill: '#9fd0ea', size: 11});
		o += para(tx, 96, Fd.why, 46, {fill: '#9aa3b2', size: 10.5, italic: true});
		o += flag(A, tx, 126, 48) + text(tx + 56, 142, A.short, {fill: '#e8e6df', size: 11, bold: true}) + text(tx + 56, 156, 'holds the cannon (side A)', {size: 10, fill: '#9aa3b2'});
		o += flag(B, tx, 164, 48) + text(tx + 56, 180, B.short, {fill: '#e8e6df', size: 11, bold: true}) + text(tx + 56, 194, 'its capital ship hit twice (side B)', {size: 10, fill: '#9aa3b2'});
		o += para(tx, 224, Fd.play, 46, {size: 11});
		body += card(16, y, cw, ch, o);
	});
	return L.sheet(cw + 32, 74 + FIELDS.length * (ch + 14) + 6, 'Rifthelm: Flashpoint · battlefields (concept)', 'King of the hill: the particle cannon in the middle fires on the enemy\'s capital ship. Worlds a ship cannot land on, from Rifthelm\'s own planet types; powers at war with each other.', body);
}
const flag = (P, x, y, w) => L.flag(P, x, y, w);
module.exports = {sheet, FIELDS, cannonVista, capitalSky};
if (require.main === module) require('fs').writeFileSync(process.argv[2] || 'maps.svg', sheet());
