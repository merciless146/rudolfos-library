/* Flashpoint concept sheet: team deathmatch's confined fields, and Dreadnought's convoy and road (the owner,
   2026-12-10; the plan's Parts 4c and 4d). Concepts only: nothing here is in a game. GPL-2.0-or-later. */
const L = require('./lib.js');
const {f1, pts, poly, dk, lt, mix, rng, text, para, power, emblem, card} = L;
const INK = L.INK;

/* ---- team deathmatch: two fields from above, 100 × 100 m, shaded by level ---- */
const LEVEL = ['#2a2f38', '#3c434f', '#566070'];
function arena(kind, A, B, s) {
	const k = s / 100, R = (x, y, w, h, lv, extra) => `<rect x="${f1(x * k)}" y="${f1(y * k)}" width="${f1(w * k)}" height="${f1(h * k)}" fill="${LEVEL[lv]}" stroke="#0c0e12" stroke-width="1"${extra || ''}/>`;
	let o = `<rect width="${s}" height="${s}" rx="4" fill="#15181e"/>`;
	/* every piece is drawn on the left half and mirrored, so both sides get the same ground */
	const half = [];
	if (kind == 'shafts') {
		half.push([4, 4, 26, 30, 0], [4, 66, 26, 30, 0], [34, 10, 14, 22, 1], [34, 68, 14, 22, 1], [8, 40, 18, 20, 2], [30, 44, 20, 12, 0]);
	} else {
		half.push([4, 6, 18, 18, 1], [4, 76, 18, 18, 1], [26, 20, 24, 60, 0], [6, 30, 14, 40, 2], [26, 6, 10, 10, 2], [26, 84, 10, 10, 2]);
	}
	for (const [x, y, w, h, lv] of half) o += R(x, y, w, h, lv) + R(100 - x - w, y, w, h, lv);
	if (kind == 'shafts') {
		/* the ice tunnels (dark bands) and the conveyor gantries across the middle (level 2) */
		o += `<path d="M${f1(15 * k)},${f1(34 * k)} Q${f1(50 * k)},${f1(20 * k)} ${f1(85 * k)},${f1(34 * k)}" stroke="#0b1420" stroke-width="${f1(5 * k)}" fill="none"/>`;
		o += `<path d="M${f1(15 * k)},${f1(66 * k)} Q${f1(50 * k)},${f1(80 * k)} ${f1(85 * k)},${f1(66 * k)}" stroke="#0b1420" stroke-width="${f1(5 * k)}" fill="none"/>`;
		o += R(26, 48, 48, 4, 2, ' opacity="0.9"');
	} else {
		/* the market's stalls in the hall, and the rooftops' planks across the alleys */
		const r = rng(77); for (let i = 0; i < 10; i++) { const x = 30 + (i % 5) * 9 + r() * 2, y = 28 + Math.floor(i / 5) * 36 + r() * 4; o += R(x, y, 5, 8, 1) + R(100 - x - 5, y, 5, 8, 1) }
		for (const y of [14, 86]) o += R(22, y - 1, 56, 2, 2, ' opacity="0.9"');
	}
	/* doors (gaps), marked as short bright ticks */
	const doors = kind == 'shafts' ? [[30, 18], [30, 82], [34, 30], [26, 50], [48, 20]] : [[22, 15], [22, 85], [26, 40], [26, 60], [20, 50]];
	for (const [x, y] of doors) for (const X of [x, 100 - x]) o += `<line x1="${f1(X * k)}" y1="${f1((y - 2) * k)}" x2="${f1(X * k)}" y2="${f1((y + 2) * k)}" stroke="#e8e6df" stroke-width="2"/>`;
	/* spawn points: three at each end, in the sides' colours */
	for (const [P, x] of [[A, 7], [B, 93]]) for (const y of [20, 50, 80]) o += `<circle cx="${f1(x * k)}" cy="${f1(y * k)}" r="${f1(2.6 * k)}" fill="${P.A}" stroke="${P.B}" stroke-width="2"/>`;
	o += `<line x1="${s - 58}" y1="${s - 8}" x2="${f1(s - 58 + 20 * k)}" y2="${s - 8}" stroke="#e8e6df" stroke-width="2"/>` + text(s - 58 + 10 * k, s - 12, '20 m', {fill: '#e8e6df', size: 9, anchor: 'middle'});
	return o;
}

/* ---- Dreadnought: the siege crawler and an escort carrier, side on ---- */
function crawler(x, y, s, P) {
	let o = '';
	/* six tracks under the hull, in two bogies */
	for (const bx of [-0.42, 0.06]) { o += poly([[x + s * bx, y], [x + s * (bx + 0.36), y], [x + s * (bx + 0.4), y - s * 0.09], [x + s * (bx + 0.33), y - s * 0.15], [x + s * (bx + 0.03), y - s * 0.15], [x + s * (bx - 0.04), y - s * 0.09]], '#22262e', INK);
		for (let i = 0; i < 5; i++) o += `<circle cx="${f1(x + s * (bx + 0.04 + i * 0.075))}" cy="${f1(y - s * 0.07)}" r="${f1(s * 0.03)}" fill="#3a3f49" stroke="#0c0e12"/>` }
	/* the hull: a stepped, armoured slab, the power's field colour with its second along the flank */
	o += poly([[x - s * 0.5, y - s * 0.15], [x + s * 0.5, y - s * 0.15], [x + s * 0.54, y - s * 0.24], [x + s * 0.44, y - s * 0.38], [x - s * 0.36, y - s * 0.4], [x - s * 0.5, y - s * 0.28]], P.A, INK);
	o += poly([[x - s * 0.47, y - s * 0.22], [x + s * 0.5, y - s * 0.21], [x + s * 0.48, y - s * 0.25], [x - s * 0.48, y - s * 0.26]], P.B);
	/* the upper works, the siege gun along the spine, the flank turrets */
	o += poly([[x - s * 0.28, y - s * 0.4], [x + s * 0.26, y - s * 0.39], [x + s * 0.2, y - s * 0.5], [x - s * 0.2, y - s * 0.52]], dk(P.A, 0.18), INK);
	o += poly([[x - s * 0.12, y - s * 0.49], [x + s * 0.74, y - s * 0.53], [x + s * 0.74, y - s * 0.49], [x - s * 0.12, y - s * 0.45]], '#3a3f49', INK);
	o += `<rect x="${f1(x + s * 0.7)}" y="${f1(y - s * 0.545)}" width="${f1(s * 0.05)}" height="${f1(s * 0.06)}" fill="#22262e" stroke="#0c0e12"/>`;
	for (const tx of [-0.3, 0.3]) o += poly([[x + s * (tx - 0.05), y - s * 0.28], [x + s * (tx + 0.05), y - s * 0.28], [x + s * (tx + 0.04), y - s * 0.33], [x + s * (tx - 0.04), y - s * 0.33]], '#4a505b', INK) + `<line x1="${f1(x + s * (tx + 0.04))}" y1="${f1(y - s * 0.305)}" x2="${f1(x + s * (tx + 0.13))}" y2="${f1(y - s * 0.3)}" stroke="#22262e" stroke-width="${f1(s * 0.012)}"/>`;
	/* the shield, up: a faint dome */
	o += `<ellipse cx="${f1(x + s * 0.06)}" cy="${f1(y - s * 0.2)}" rx="${f1(s * 0.72)}" ry="${f1(s * 0.42)}" fill="#7fd0ff" opacity="0.08" stroke="#7fd0ff" stroke-opacity="0.45" stroke-dasharray="5 4"/>`;
	o += emblem(P, x - s * 0.06, y - s * 0.31, s * 0.09);
	return o;
}
function carrier(x, y, s, P) {
	let o = '';
	for (const wx of [-0.32, 0, 0.32]) o += `<circle cx="${f1(x + s * wx)}" cy="${f1(y - s * 0.1)}" r="${f1(s * 0.1)}" fill="#22262e" stroke="#0c0e12"/>`;
	o += poly([[x - s * 0.48, y - s * 0.14], [x + s * 0.48, y - s * 0.14], [x + s * 0.5, y - s * 0.3], [x + s * 0.3, y - s * 0.44], [x - s * 0.4, y - s * 0.44], [x - s * 0.5, y - s * 0.3]], P.A, INK);
	o += poly([[x - s * 0.46, y - s * 0.25], [x + s * 0.48, y - s * 0.25], [x + s * 0.48, y - s * 0.3], [x - s * 0.48, y - s * 0.3]], P.B);
	o += `<rect x="${f1(x - s * 0.2)}" y="${f1(y - s * 0.42)}" width="${f1(s * 0.16)}" height="${f1(s * 0.15)}" fill="#ffd38a" opacity="0.35" stroke="#0c0e12"/>`;
	return o;
}
/* the road from above: 1.2 km long, three phases, two beacons in each, the cannon at the end */
function road(A, D, w, h) {
	const r = rng(4242); let o = `<rect width="${w}" height="${h}" rx="4" fill="#1d2430"/>`;
	for (let i = 0; i < 60; i++) o += `<circle cx="${f1(r() * w)}" cy="${f1(r() * h)}" r="${f1(6 + r() * 18)}" fill="#9eadbd" opacity="0.08"/>`;
	const P = t => { const x = 40 + t * (w - 100), y = h / 2 + Math.sin(t * Math.PI * 2.2) * h * 0.22; return [x, y] };
	const path = []; for (let i = 0; i <= 60; i++) path.push(P(i / 60));
	o += `<polyline points="${pts(path)}" fill="none" stroke="#6d7d90" stroke-width="16" stroke-linejoin="round" opacity="0.8"/><polyline points="${pts(path)}" fill="none" stroke="#c9d4e2" stroke-width="1.4" stroke-dasharray="6 6"/>`;
	/* phase boundaries */
	const names = ['1 · the outskirts', '2 · the pass', '3 · the cannon\'s ground'];
	for (let p = 0; p < 3; p++) { const [x0] = P(p / 3), [x1] = P((p + 1) / 3);
		if (p) o += `<line x1="${f1(x0)}" y1="10" x2="${f1(x0)}" y2="${h - 10}" stroke="#e8e6df" stroke-dasharray="3 5" opacity="0.5"/>`;
		o += text((x0 + x1) / 2, 20, names[p], {fill: '#e8e6df', size: 11, bold: true, anchor: 'middle'});
		/* two beacons, off the road on either side */
		for (const [t, side] of [[(p + 0.35) / 3, -1], [(p + 0.7) / 3, 1]]) { const [x, y] = P(t), by = Math.max(42, Math.min(h - 26, y + side * h * 0.22));
			o += `<line x1="${f1(x)}" y1="${f1(y)}" x2="${f1(x)}" y2="${f1(by)}" stroke="#e8e6df" stroke-width="0.8" opacity="0.3"/>`;
			o += `<circle cx="${f1(x)}" cy="${f1(by)}" r="13" fill="${D.sun}" opacity="0.14" stroke="${D.sun}" stroke-dasharray="4 3"/><polygon points="${pts([[x, by - 7], [x + 6, by + 5], [x - 6, by + 5]])}" fill="${D.sun}" stroke="#0c0e12"/>` } }
	/* the cannon at the end, the defenders' spawn ahead of the convoy, the attackers' drop zone behind it */
	const [cx, cy] = P(1.03);
	o += `<circle cx="${f1(cx + 22)}" cy="${f1(cy)}" r="22" fill="${D.sun}" opacity="0.12" stroke="${D.sun}" stroke-width="2"/><circle cx="${f1(cx + 22)}" cy="${f1(cy)}" r="7" fill="#565d69" stroke="#0c0e12"/><circle cx="${f1(cx + 22)}" cy="${f1(cy)}" r="3" fill="${D.sun}"/>`;
	o += `<rect x="6" y="${f1(h / 2 - 22)}" width="26" height="44" rx="3" fill="${A.A}" stroke="${A.B}" stroke-width="2"/>`;
	/* the convoy, halfway through phase 2: the Dreadnought and its two carriers */
	const [vx, vy] = P(0.46), [ax, ay] = P(0.44), [bx, by] = P(0.48);
	o += `<rect x="${f1(vx - 12)}" y="${f1(vy - 6)}" width="24" height="12" rx="2" fill="${A.A}" stroke="${A.B}" stroke-width="2"/>` + `<circle cx="${f1(vx)}" cy="${f1(vy)}" r="30" fill="none" stroke="#7fd0ff" stroke-opacity="0.5" stroke-dasharray="4 3"/>`;
	for (const [x, y, d] of [[ax, ay, -1], [bx, by, 1]]) o += `<rect x="${f1(x - 5)}" y="${f1(y + d * 15 - 3)}" width="10" height="6" rx="1" fill="${A.A}" stroke="${A.B}" stroke-width="1.5"/>`;
	const [dx, dy] = P(0.6); o += `<rect x="${f1(dx - 13)}" y="${f1(dy + h * 0.14)}" width="26" height="16" rx="3" fill="${D.A}" stroke="${D.B}" stroke-width="2"/>`;
	o += `<line x1="${w - 112}" y1="${h - 8}" x2="${f1(w - 112 + (w - 100) * 200 / 1200)}" y2="${h - 8}" stroke="#e8e6df" stroke-width="2"/>` + text(w - 112, h - 12, '200 m', {fill: '#e8e6df', size: 9});
	return o;
}
function sheet() {
	const A = power('Voral'), B = power('Calarx'), Z = power('Zeuth'), K = power('Kaak'), cw = 1180;
	let body = '';
	/* card 1: team deathmatch */
	let o = text(20, 30, 'Team deathmatch · confined places', {fill: '#e8e6df', size: 17, bold: true});
	const s = 300;
	o += `<svg x="20" y="44" width="${s}" height="${s}">${arena('shafts', A, B, s)}</svg>` + text(20, 362, 'Drift Shafts: sheds, gantries, ice tunnels', {size: 11, fill: '#9aa3b2'});
	o += `<svg x="${40 + s}" y="44" width="${s}" height="${s}">${arena('market', A, B, s)}</svg>` + text(40 + s, 362, 'Night Market: the hall, its alleys and roofs', {size: 11, fill: '#9aa3b2'});
	const tx = 60 + 2 * s;
	o += para(tx, 56, '8 against 8. A kill is a point; first to 75, or the lead after 10 minutes. Nothing to hold: just the fight.', 50, {size: 11.5});
	o += para(tx, 112, 'Fields of 60–120 m on two or three levels (lighter = higher), mirrored so both sides get the same ground. White ticks are doors; the dark bands in Drift Shafts are ice tunnels under the yard, the bridge across its middle a conveyor gantry.', 50, {size: 11, fill: '#c9cfda'});
	o += para(tx, 206, 'Three respawn points at each end, chosen away from enemies; pushed deep, a side\'s spawns move rather than give spawn kills. 5 s to respawn, 2 s of protection.', 50, {size: 11, fill: '#c9cfda'});
	o += para(tx, 274, 'Pistols, carbines and the needle gun come into their own; heavy frames are slow on stairs. Bots walk a navigation mesh made for each map and check corners as they go.', 50, {size: 11, fill: '#c9cfda'});
	for (const [P, y] of [[A, 334], [B, 352]]) o += `<circle cx="${tx + 6}" cy="${y - 4}" r="6" fill="${P.A}" stroke="${P.B}" stroke-width="2"/>` + text(tx + 18, y, P.short + ' spawns', {size: 10.5, fill: '#9aa3b2'});
	body += card(16, 74, cw, 380, o);
	/* card 2: Dreadnought */
	o = text(20, 30, 'Dreadnought · the convoy', {fill: '#e8e6df', size: 17, bold: true}) + text(20, 48, Z.short + ' escort it (attackers) · ' + K.short + ' hold the road (defenders)', {size: 11, fill: '#9aa3b2'});
	o += `<rect x="20" y="60" width="560" height="250" rx="4" fill="#26303d"/><rect x="20" y="250" width="560" height="60" fill="#3a4350"/>`;
	o += crawler(270, 268, 330, Z) + carrier(500, 282, 90, Z);
	o += `<line x1="64" y1="296" x2="${f1(64 + 330 / 34 * 10)}" y2="296" stroke="#e8e6df" stroke-width="2"/>` + text(64, 291, '10 m', {fill: '#e8e6df', size: 9});
	o += text(28, 80, 'Siege crawler, 34 m, six tracks · the shield up (dashed)', {size: 10.5, fill: '#c9cfda'}) + text(440, 206, 'Escort carrier, 10 m', {size: 10.5, fill: '#c9cfda'}) + text(440, 220, 'a moving spawn point', {size: 10, fill: '#9aa3b2'});
	o += `<svg x="600" y="60" width="560" height="250">${road(Z, K, 560, 250)}</svg>`;
	o += para(20, 338, 'A 1.2 km road at 1.2 m/s, about 17 minutes. Nothing stops the Dreadnought: it can only be destroyed. At the end it shells the defenders\' particle cannon; three shots and it falls.', 80, {size: 11});
	o += para(20, 384, 'In each phase two beacons (triangles) charge an orbital strike while the defenders hold them; the strike drops the shield for 25 s, and only then can heavy weapons and charges on its tracks hurt the hull. Three good windows destroy it.', 80, {size: 11, fill: '#c9cfda'});
	o += para(620, 338, 'Attackers: unlimited reinforcements, spawning at the carriers (destroyable, back after 60 s) or at the drop zone behind the convoy. Flank turrets on the Dreadnought make the road itself dangerous.', 74, {size: 11, fill: '#c9cfda'});
	o += para(620, 398, 'Defenders: 150 respawns between them, spawning ahead of the convoy, their spawns moving back with each phase. Rules after Walker Assault (Star Wars Battlefront, 2015); nothing of Star Wars is used.', 74, {size: 11, fill: '#c9cfda'});
	body += card(16, 468, cw, 450, o);
	return L.sheet(cw + 32, 934, 'Rifthelm: Flashpoint · two more kinds of battle (concept)', 'Team deathmatch in confined places, and Dreadnought: a slowly moving convoy, attacked and defended (the plan\'s Parts 4c and 4d).', body);
}
module.exports = {sheet, arena, crawler, carrier, road};
if (require.main === module) require('fs').writeFileSync(process.argv[2] || 'modes.svg', sheet());
