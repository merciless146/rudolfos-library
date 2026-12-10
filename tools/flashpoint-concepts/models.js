/* Flashpoint concept sheet 4: the particle cannon and the other models of a battle: the cannon close up and its control
   ring's states, a capital ship from above with the hull marks the radio reports, the drop pod, a supply drop, a
   forward base's turret, and the HUD with the radio reports. Concepts only. GPL-2.0-or-later. */
const L = require('./lib.js');
const {f1, pts, poly, dk, lt, mix, text, para, power, emblem, card} = L;
const INK = L.INK;
/* the cannon from the side: a ring of three pylons on a plinth, the accelerator barrel on a yoke, coils in the holder's
   colour; 420 × 380 */
function cannon(col) {
	let o = poly([[20, 360], [400, 360], [380, 330], [40, 330]], '#2b2f37', INK) + poly([[40, 330], [380, 330], [360, 312], [60, 312]], '#3a3f49', INK);
	for (const [x0, x1, c] of [[70, 170, '#3a3f49'], [350, 250, '#2b2f37']]) o += poly([[x0 - 16, 312], [x0 + 16, 312], [x1 + 10, 150], [x1 - 10, 150]], c, INK);
	o += poly([[150, 170], [270, 170], [260, 130], [160, 130]], '#4a505b', INK) + `<circle cx="210" cy="150" r="26" fill="#2b2f37" stroke="#0c0e12" stroke-width="1.4"/><circle cx="210" cy="150" r="9" fill="${col}"/>`;
	/* the barrel, tilted towards orbit */
	o += `<g transform="rotate(-38 210 150)">` + poly([[190, 134], [410, 138], [410, 162], [190, 166]], '#565d69', INK) + poly([[190, 134], [410, 138], [410, 144], [190, 142]], '#7a818d');
	for (let i = 0; i < 6; i++) o += `<rect x="${226 + i * 28}" y="126" width="12" height="48" rx="3" fill="#2b2f37" stroke="#0c0e12"/><rect x="${228 + i * 28}" y="128" width="8" height="44" fill="${col}" opacity="${f1(0.4 + i * 0.1)}"/>`;
	o += poly([[406, 128], [430, 132], [430, 168], [406, 172]], '#3a3f49', INK) + `<circle cx="434" cy="150" r="7" fill="#ffffff"/><circle cx="434" cy="150" r="16" fill="${col}" opacity="0.4"/></g>`;
	/* a console at the foot, where the holders stand */
	o += poly([[300, 312], [340, 312], [336, 286], [304, 286]], '#3a3f49', INK) + `<rect x="308" y="290" width="24" height="8" fill="${col}" opacity="0.8"/>`;
	return o;
}
/* the control ring's three states, from above */
function ring(state, A, B) {
	const c = state == 'held' ? A.sun : state == 'contested' ? '#e8e6df' : '#6b7280';
	let o = `<circle cx="60" cy="60" r="52" fill="${c}" opacity="0.1" stroke="${c}" stroke-width="2.4" stroke-dasharray="7 5"/><circle cx="60" cy="60" r="12" fill="#565d69" stroke="#0c0e12"/>`;
	if (state == 'turning') o += `<path d="M60,8 A52,52 0 0 1 112,60" stroke="${A.sun}" stroke-width="6" fill="none"/>` + [[40, 70], [76, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${A.A}" stroke="${A.B}" stroke-width="2"/>`).join('');
	if (state == 'contested') o += [[40, 70], [76, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${A.A}" stroke="${A.B}" stroke-width="2"/>`).join('') + `<circle cx="72" cy="84" r="5" fill="${B.A}" stroke="${B.B}" stroke-width="2"/>`;
	if (state == 'held') o += `<circle cx="60" cy="60" r="5" fill="${A.sun}"/>`;
	return o;
}
/* a capital ship from above (the Bastion's long hull, 1.6 km), in a power's colours, with damage */
function capital(P, hull) {
	const A = P.A, B = P.B;
	let o = poly([[20, 60], [60, 30], [380, 26], [440, 50], [440, 70], [380, 94], [60, 90]], dk(A, 0.15), INK);
	o += poly([[60, 30], [380, 26], [400, 40], [70, 44]], lt(A, 0.15)) + poly([[90, 52], [360, 50], [360, 70], [90, 68]], B, INK);
	for (let i = 0; i < 5; i++) o += `<rect x="${110 + i * 48}" y="34" width="28" height="12" fill="#1a1c22" stroke="#0c0e12"/>`;
	o += poly([[400, 50], [440, 50], [440, 70], [400, 70]], '#2b2f37', INK) + [0, 1, 2].map(i => `<rect x="440" y="${48 + i * 9}" width="10" height="6" fill="#7fd0ff"/>`).join('');
	o += emblem(P, 60, 60, 26);
	const hits = hull >= 1 ? 0 : hull >= 0.75 ? 1 : hull >= 0.5 ? 3 : hull >= 0.25 ? 5 : 8;
	for (let i = 0; i < hits; i++) { const x = 100 + (i * 73) % 300, y = 38 + (i * 29) % 46; o += `<circle cx="${x}" cy="${y}" r="9" fill="#ff6a2a" opacity="0.4"/><circle cx="${x}" cy="${y}" r="4" fill="#ffd38a"/><path d="M${x - 6},${y + 2} l4,-6 l4,5 l5,-7" stroke="#0c0e12" stroke-width="1.5" fill="none"/>` }
	if (hull <= 0) o = `<g opacity="0.55">${o}</g>` + `<circle cx="230" cy="60" r="60" fill="#ffb35a" opacity="0.3"/><circle cx="230" cy="60" r="26" fill="#fff0c0" opacity="0.8"/>`;
	return o;
}
function dropPod(P) { return poly([[40, 0], [80, 30], [76, 120], [40, 140], [4, 120], [0, 30]], P.A, INK) + poly([[40, 0], [80, 30], [40, 26], [0, 30]], lt(P.A, 0.25), INK) + poly([[20, 40], [60, 40], [58, 100], [22, 100]], '#1a1c22', INK) + poly([[24, 44], [56, 44], [55, 96], [25, 96]], L.visorOf(P.S), 'opacity="0.35"') + `<rect x="4" y="106" width="72" height="8" fill="${P.B}"/>` + [10, 40, 70].map(x => `<rect x="${x - 5}" y="138" width="10" height="10" fill="#1a1c22"/><rect x="${x - 3}" y="146" width="6" height="10" fill="#ffb35a" opacity="0.9"/>`).join('') }
function supply(P) { return `<path d="M10,40 Q60,-30 110,40" fill="${P.B}" opacity="0.9" stroke="#0c0e12"/>` + [20, 60, 100].map(x => `<line x1="${x}" y1="38" x2="60" y2="96" stroke="#9aa3b2" stroke-width="1"/>`).join('') + L.poly([[30, 96], [90, 96], [94, 140], [26, 140]], '#3a3f49', INK) + `<rect x="30" y="110" width="64" height="8" fill="${P.sun}"/><circle cx="60" cy="128" r="6" fill="#7fd1a8"/>` }
function turret() { return poly([[10, 120], [110, 120], [100, 80], [20, 80]], '#3a3f49', INK) + poly([[24, 80], [96, 80], [86, 50], [34, 50]], '#4a505b', INK) + poly([[60, 52], [150, 36], [152, 46], [62, 64]], '#565d69', INK) + poly([[60, 58], [150, 52], [152, 60], [62, 70]], '#2b2f37', INK) + `<circle cx="60" cy="62" r="10" fill="#2b2f37" stroke="#0c0e12"/><rect x="40" y="88" width="40" height="6" fill="#e8792b"/>` }
/* the HUD: Rifthelm's own panels and type, with the cannon, both capital ships and the radio */
function hud(A, B) {
	const mono = 'font-family="DejaVu Sans Mono, monospace"', pan = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#0b1220" fill-opacity="0.86" stroke="#2c4a6a"/>`;
	const T = (x, y, t, c, s, b) => `<text x="${x}" y="${y}" ${mono} font-size="${s || 11}" fill="${c || '#cfd8e6'}"${b ? ' font-weight="bold"' : ''}>${L.esc(t)}</text>`;
	let o = `<rect width="560" height="300" fill="#2a3550"/><rect y="200" width="560" height="100" fill="#9eadbd"/><polygon points="0,200 120,170 260,190 400,165 560,195 560,200 0,200" fill="#6d7d90"/>`;
	o += T(16, 22, '> RADIO · Voral command: cannon is ours. Firing.', '#7fd1a8') + T(16, 38, '> RADIO · Voral command: hit. Their carrier at 50%.', '#7fd1a8') + T(16, 54, '> RADIO · Calarx is pushing the east crevasse.', '#f2c14e');
	o += pan(170, 84, 220, 54) + T(186, 104, 'PARTICLE CANNON · HELD', A.sun, 11, 1) + `<rect x="186" y="112" width="188" height="8" fill="#1a2436"/><rect x="186" y="112" width="128" height="8" fill="${A.sun}"/>` + T(186, 132, 'next shot 7 s', '#9fb0cc', 10);
	o += pan(16, 196, 250, 88) + T(30, 216, 'CAPITAL SHIPS', '#9fb0cc', 10) + T(30, 236, 'OURS   ', '#cfd8e6', 11) + `<rect x="96" y="228" width="150" height="8" fill="#1a2436"/><rect x="96" y="228" width="138" height="8" fill="#5ab4e8"/>` + T(30, 258, 'THEIRS ', '#cfd8e6', 11) + `<rect x="96" y="250" width="150" height="8" fill="#1a2436"/><rect x="96" y="250" width="75" height="8" fill="#e8553d"/>` + T(30, 278, '12 shots to sink · 6 landed', '#9fb0cc', 10);
	o += pan(294, 196, 250, 88) + T(308, 216, 'SHLD', '#9fb0cc', 10) + `<rect x="350" y="208" width="140" height="8" fill="#5ab4e8"/>` + T(308, 234, 'ARMR', '#9fb0cc', 10) + `<rect x="350" y="226" width="104" height="8" fill="#8fd6a8"/>` + T(308, 252, 'HEAT', '#9fb0cc', 10) + `<rect x="350" y="244" width="40" height="8" fill="#f08a5d"/>` + T(308, 274, 'PULSE CARBINE · O2 100%', '#f2c14e', 10);
	o += `<circle cx="280" cy="150" r="12" fill="none" stroke="#9fd0ea" stroke-width="1.4"/><line x1="280" y1="132" x2="280" y2="140" stroke="#9fd0ea"/><line x1="280" y1="160" x2="280" y2="168" stroke="#9fd0ea"/>`;
	return o;
}
function sheet() {
	const A = power('Voral'), B = power('Calarx'), w = 1212; let o = '';
	o += card(16, 74, 590, 430, text(16, 28, 'The particle cannon', {fill: '#e8e6df', size: 15, bold: true}) + `<svg x="16" y="38" width="440" height="380" viewBox="0 0 450 380">${cannon(A.sun)}</svg>` + para(430, 60, 'About 30 m tall. Three pylons hold a yoke; the accelerator barrel turns on it to track the enemy\'s capital ship. Its coils light in the holder\'s colour, the barrel brighter as each shot charges. A console at its foot: the side that holds the ring fires it.', 22, {size: 10.5}));
	let r = text(16, 28, 'Its control ring (from above)', {fill: '#e8e6df', size: 15, bold: true});
	[['neutral', 'Nobody in it'], ['turning', 'Turning to A (two inside)'], ['contested', 'Contested: stops turning'], ['held', 'Held: the cannon fires']].forEach(([s, t], i) => { const x = 16 + (i % 2) * 280, y = 44 + Math.floor(i / 2) * 182; r += `<svg x="${x + 60}" y="${y}" width="140" height="140" viewBox="0 0 120 120">${ring(s, A, B)}</svg>` + text(x + 130, y + 158, t, {anchor: 'middle', size: 11}) });
	o += card(620, 74, 576, 430, r);
	let c = text(16, 28, 'A capital ship as the hits land (the radio reports each mark)', {fill: '#e8e6df', size: 15, bold: true});
	[[1, '100% · in orbit'], [0.75, '75% · "their carrier is burning"'], [0.5, '50%'], [0.25, '25%'], [0.1, '10% · "she\'s breaking up"'], [0, 'destroyed · the battle is won']].forEach(([h, t], i) => { const x = 16 + (i % 3) * 386, y = 44 + Math.floor(i / 3) * 120; c += `<svg x="${x}" y="${y}" width="340" height="84" viewBox="0 0 460 120">${capital(B, h)}</svg>` + text(x + 4, y + 98, t, {size: 11}) });
	o += card(16, 518, 1180, 290, c);
	let m = text(16, 28, 'Getting there and staying there', {fill: '#e8e6df', size: 15, bold: true});
	m += `<svg x="30" y="48" width="90" height="170" viewBox="0 0 80 160">${dropPod(A)}</svg>` + text(75, 238, 'Drop pod', {anchor: 'middle', size: 11, bold: true, fill: '#e8e6df'}) + para(20, 256, 'Each respawn: down from your capital ship to the drop zone.', 18, {size: 10});
	m += `<svg x="190" y="70" width="130" height="150" viewBox="0 0 120 150">${supply(A)}</svg>` + text(255, 238, 'Supply drop', {anchor: 'middle', size: 11, bold: true, fill: '#e8e6df'}) + para(196, 256, 'Ammo, and a field fitting point to change modules.', 20, {size: 10});
	m += `<svg x="350" y="90" width="160" height="120" viewBox="0 0 160 125">${turret()}</svg>` + text(430, 238, 'Base turret', {anchor: 'middle', size: 11, bold: true, fill: '#e8e6df'}) + para(370, 256, 'A forward base\'s guns, as in Rifthelm: take or destroy.', 20, {size: 10});
	o += card(16, 822, 560, 320, m);
	o += card(590, 822, 606, 320, text(16, 28, 'The HUD, in Rifthelm\'s style', {fill: '#e8e6df', size: 15, bold: true}) + `<svg x="22" y="40" width="560" height="270" viewBox="0 0 560 300">${hud(A, B)}</svg>`);
	return L.sheet(w, 1160, 'Rifthelm: Flashpoint · the cannon and other models (concept)', 'Voral Compact (side A) against the Calarx Assembly (side B). The particle cannon fires on the enemy\'s capital ship; the radio reports its hull to both sides.', o);
}
module.exports = {sheet, capital, cannon};
if (require.main === module) require('fs').writeFileSync(process.argv[2] || 'models.svg', sheet());
