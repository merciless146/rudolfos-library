/* Flashpoint concept sheet 5: Bulwark, the co-op mode (the owner, 2026-12-09): Core security forces against the
   Riftborn on the ground, in waves. The Riftborn on foot share their ships' look (meshes.js riftShape, render.js's
   veins): a dark skin, grown rather than built, nothing quite even, horns trailing back, a row of knuckles down the
   spine, no eyes, and veins of teal and violet light pulsing from head to tail. Arthropods: jointed legs and plated
   segments. Concepts only. GPL-2.0-or-later. */
const L = require('./lib.js');
const {f1, pts, poly, dk, lt, mix, text, para, card, uid} = L;
const SKIN = '#1d1828', SKIN2 = '#2e2542', EDGE = '#55427a', TEAL = '#33ffc7', VIO = '#a861ff', INK = 'stroke="#05040a" stroke-width="1.2" stroke-linejoin="round"';
/* Core Security: a joint force, in its own colours (slate, white, amber), not a power's */
const SEC = {A: '#4b5563', B: '#e8e6df', sun: '#f2a33a', short: 'Core Security', S: {gov: 'Security', device: 'mountain', why: {second: 'visible sight'}},
	emblemSvg: '<polygon points="50,6 90,24 90,60 50,94 10,60 10,24" fill="#4b5563" stroke="#e8e6df" stroke-width="7"/><rect x="22" y="40" width="56" height="10" fill="#f2a33a"/><rect x="22" y="56" width="56" height="10" fill="#f2a33a"/><rect x="45" y="20" width="10" height="62" fill="#e8e6df"/>'};
const vein = (d, w) => `<path d="${d}" stroke="${TEAL}" stroke-width="${f1((w || 1) * 3.2)}" fill="none" opacity="0.25"/><path d="${d}" stroke="${TEAL}" stroke-width="${f1((w || 1) * 1.1)}" fill="none"/>`;
/* (after Holiday Holdout's eye colours) a vein colour for each special kind, read at a glance */
const TELL = {red: '#ff4a5a', amber: '#ffb347', green: '#7dff8a', cyan: '#bff6ff'};
const veinC = (d, c, w) => `<path d="${d}" stroke="${c}" stroke-width="${f1((w || 1) * 3.4)}" fill="none" opacity="0.28"/><path d="${d}" stroke="${c}" stroke-width="${f1((w || 1) * 1.2)}" fill="none"/>`;
const veinV = (d, w) => `<path d="${d}" stroke="${VIO}" stroke-width="${f1((w || 1) * 3.2)}" fill="none" opacity="0.25"/><path d="${d}" stroke="${VIO}" stroke-width="${f1((w || 1) * 1.1)}" fill="none"/>`;
/* a jointed leg from the body to the ground: two segments and a claw */
const leg = (x0, y0, kx, ky, x1, y1, w) => poly([[x0 - w, y0], [x0 + w, y0], [kx + w * 0.8, ky], [kx - w * 0.8, ky]], SKIN2, INK) + poly([[kx - w * 0.7, ky], [kx + w * 0.7, ky], [x1 + 1, y1], [x1 - 1, y1]], SKIN, INK) + `<circle cx="${f1(kx)}" cy="${f1(ky)}" r="${f1(w * 0.9)}" fill="${EDGE}" stroke="#05040a"/>`;
/* a plated segment: lit top edge, the body, a violet sheen along its rim */
const seg = (p, c) => poly(p, c || SKIN, INK) + `<polyline points="${pts(p.slice(0, Math.ceil(p.length / 2)))}" stroke="${EDGE}" stroke-width="2.2" fill="none"/>`;
const knuckles = (x0, y0, x1, y1, n, r) => Array.from({length: n}, (_, i) => { const t = i / (n - 1), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; return poly([[x - r, y + 2], [x, y - r * 1.3], [x + r, y + 2]], SKIN2, INK) }).join('');
const skitter = red => [[22, 40, 8, 66], [40, 42, 34, 68], [58, 42, 62, 68], [76, 40, 92, 66], [92, 38, 120, 64]].map(([x, y, x1, y1]) => leg(x, y, (x + x1) / 2 + 4, y - 8, x1, y1, 3)).join('') + seg([[10, 38], [30, 24], [90, 22], [126, 30], [132, 38], [100, 46], [30, 46]]) + knuckles(40, 24, 100, 23, 5, 4) + poly([[126, 30], [138, 14], [134, 30]], SKIN2, INK) + poly([[128, 34], [140, 26], [134, 36]], SKIN2, INK) + (red ? veinC('M20,40 Q60,32 124,34', red, 1.1) + veinC('M50,44 Q80,40 110,42', red, 0.8) : vein('M20,40 Q60,32 124,34', 0.9) + veinV('M50,44 Q80,40 110,42', 0.7));
const FORMS = [
	{name: 'Skitter', size: '0.7 m · swarms of a dozen', hh: 'crawlers and sprinters', role: 'Low and fast, straight at the nearest mercenary; some skip from road to road. Red-veined ones dash the whole way, and on a Rift surge they all do.',
		w: 230, h: 76, draw: () => `<g transform="translate(96 -2) scale(0.78)">${skitter(TELL.red)}</g>` + `<g transform="translate(0 6)">${skitter(null)}</g>`},
	{name: 'Shardling', size: '1.9 m · the line troops', hh: 'shamblers', role: 'Rears up on four legs; open palms throw bolts of light. Some weave from cover to cover. From the middle waves they pick up a fallen Plateholder\'s shell.',
		w: 140, h: 190, draw: () => leg(56, 120, 30, 150, 14, 188, 5) + leg(70, 124, 60, 158, 50, 188, 5) + leg(84, 124, 98, 156, 104, 188, 5) + leg(96, 118, 124, 146, 132, 188, 5) +
			seg([[50, 128], [44, 96], [56, 56], [82, 38], [100, 56], [104, 96], [96, 128]]) + knuckles(64, 54, 92, 112, 5, 5) + seg([[60, 54], [66, 22], [86, 12], [96, 30], [88, 50]], SKIN2) + poly([[86, 14], [96, 0], [94, 18]], SKIN2, INK) + poly([[68, 22], [52, 4], [62, 26]], SKIN2, INK) +
			[[56, 66, 22, 90, 10, 70], [94, 66, 124, 86, 134, 60]].map(([x0, y0, kx, ky, x1, y1]) => poly([[x0, y0 - 5], [x0, y0 + 5], [kx, ky + 4], [kx, ky - 4]], SKIN2, INK) + poly([[kx - 3, ky], [kx + 3, ky], [x1 + 3, y1], [x1 - 3, y1]], SKIN, INK) + `<circle cx="${x1}" cy="${y1}" r="7" fill="${TEAL}" opacity="0.35"/><circle cx="${x1}" cy="${y1}" r="3" fill="#e8fff8"/>`).join('') +
			vein('M74,20 Q70,60 78,90 T72,124', 1) + veinV('M88,58 Q96,80 90,110', 0.8)},
	{name: 'Plateholder', size: '2.1 m · shield-bearers · cyan-white veins', hh: 'shielders', role: 'Holds a grown shell before it that stops shots, not blasts or blows: a melee bash or a rocket knocks it loose. It walks back for its own shell; later, others take up fallen ones.',
		w: 160, h: 190, draw: () => leg(56, 120, 30, 150, 14, 188, 5) + leg(70, 124, 60, 158, 50, 188, 5) + leg(84, 124, 98, 156, 104, 188, 5) + leg(96, 118, 124, 146, 132, 188, 5) +
			seg([[50, 128], [44, 96], [56, 56], [82, 38], [100, 56], [104, 96], [96, 128]]) + seg([[60, 54], [66, 22], [86, 12], [96, 30], [88, 50]], SKIN2) + poly([[86, 14], [96, 0], [94, 18]], SKIN2, INK) +
			veinC('M74,20 Q70,60 78,90 T72,124', TELL.cyan, 1) +
			`<path d="M112,30 Q150,90 112,170 L124,172 Q164,90 124,26 Z" fill="${SKIN2}" stroke="#05040a" stroke-width="1.4"/><path d="M118,34 Q154,92 118,166" stroke="${TELL.cyan}" stroke-width="2.4" fill="none"/>` + [50, 80, 110, 140].map(y => `<line x1="${f1(120 + Math.sin(y / 40) * 14)}" y1="${y}" x2="${f1(134 + Math.sin(y / 40) * 14)}" y2="${y + 2}" stroke="${EDGE}" stroke-width="2"/>`).join('')},
	{name: 'Lancer', size: '2.6 m · snipers', hh: '(new: no Holiday Holdout kind)', role: 'Long and low on six legs; the spine ends in a lance that charges for two seconds, its glow the warning. The mass driver\'s answer.',
		w: 220, h: 110, draw: () => [[30, 64, 16, 104], [56, 68, 48, 106], [82, 70, 80, 106], [108, 70, 114, 106], [134, 68, 148, 104], [156, 64, 178, 100]].map(([x, y, x1, y1]) => leg(x, y, (x + x1) / 2 - 6, y + 14, x1, y1, 3.5)).join('') +
			seg([[14, 62], [40, 44], [150, 40], [182, 50], [170, 70], [40, 72]]) + knuckles(50, 42, 150, 39, 8, 4.5) + poly([[150, 42], [214, 18], [218, 24], [160, 54]], SKIN2, INK) + `<circle cx="216" cy="20" r="11" fill="${VIO}" opacity="0.35"/><circle cx="216" cy="20" r="4.5" fill="#f4ecff"/>` + poly([[14, 62], [2, 50], [16, 56]], SKIN2, INK) + vein('M20,60 Q90,52 170,58', 1) + veinV('M150,46 L210,22', 1.1)},
	{name: 'Sporecaster', size: '1.8 m · artillery · violet veins', hh: 'spitters', role: 'Stops out of reach and lobs glowing globs over walls and gates onto whoever is behind them, and onto sentries. Fire arcs high: watch for it.',
		w: 170, h: 170, draw: () => leg(40, 128, 20, 150, 10, 168, 5) + leg(60, 132, 52, 154, 46, 168, 5) + leg(96, 132, 104, 154, 112, 168, 5) + leg(116, 128, 136, 150, 146, 168, 5) +
			seg([[30, 134], [34, 100], [70, 84], [110, 86], [130, 104], [126, 134]]) + poly([[64, 90], [56, 30], [66, 10], [88, 8], [96, 30], [92, 88]], SKIN2, INK) + `<ellipse cx="77" cy="12" rx="13" ry="6" fill="#0a0810" stroke="${VIO}" stroke-width="2"/>` +
			veinV('M70,86 Q62,50 72,16', 1.3) + veinV('M40,128 Q80,110 120,128', 1) + `<path d="M84,4 Q124,-30 164,30" stroke="${VIO}" stroke-width="1.4" stroke-dasharray="4 4" fill="none"/><circle cx="164" cy="32" r="9" fill="${VIO}" opacity="0.35"/><circle cx="164" cy="32" r="4" fill="#f4ecff"/>`},
	{name: 'Swellback', size: '2.4 m · bursters · amber veins', hh: 'bloaters', role: 'Slow, tough, its back a swollen sac. It bursts when it falls, hurting everything near: walls, gates, mercenaries and other Riftborn. With a sentry up, it makes for the sentry (MvM\'s sentry buster).',
		w: 190, h: 180, draw: () => leg(50, 140, 28, 160, 16, 178, 6) + leg(76, 146, 70, 164, 62, 178, 6) + leg(118, 146, 126, 164, 134, 178, 6) + leg(146, 140, 166, 160, 176, 178, 6) +
			seg([[36, 146], [40, 118], [80, 108], [130, 108], [160, 120], [160, 146]]) + `<ellipse cx="96" cy="78" rx="60" ry="46" fill="#2a1d1a" stroke="#05040a" stroke-width="1.4"/><ellipse cx="96" cy="78" rx="60" ry="46" fill="${TELL.amber}" opacity="0.12"/>` +
			veinC('M50,70 Q80,40 120,46 T150,84', TELL.amber, 1.3) + veinC('M60,100 Q96,70 140,96', TELL.amber, 1) + veinC('M90,34 Q100,70 86,118', TELL.amber, 0.9) + poly([[156, 118], [186, 96], [180, 122]], SKIN2, INK)},
	{name: 'Pilferer', size: '1.7 m · thieves · green veins', hh: 'muggers (looters)', role: 'Weaves between the roads and leaps aside when it\'s aimed at. It steals a sentry, a supply drop or a fallen mercenary\'s weapon and runs for the tear: kill it before it gets there.',
		w: 180, h: 160, draw: () => [[60, 100, 30, 120, 8, 158], [76, 104, 70, 130, 56, 158], [110, 104, 126, 130, 140, 158], [124, 100, 152, 120, 176, 158]].map(([x0, y0, kx, ky, x1, y1]) => leg(x0, y0, kx, ky, x1, y1, 4)).join('') +
			seg([[50, 104], [60, 78], [110, 70], [140, 80], [134, 104]]) + seg([[134, 82], [156, 60], [170, 66], [150, 92]], SKIN2) + poly([[160, 60], [176, 44], [172, 64]], SKIN2, INK) + veinC('M60,96 Q100,76 150,74', TELL.green, 1.1) +
			poly([[62, 70], [78, 40], [110, 40], [120, 70]], '#4b5563', 'stroke="#0c0e12" stroke-width="1.2"') + `<rect x="84" y="30" width="34" height="8" fill="#565d69" stroke="#0c0e12"/><rect x="86" y="50" width="22" height="5" fill="#f2a33a"/>` + [[66, 74, 74, 46], [112, 74, 104, 46]].map(([a, b, c, d]) => poly([[a - 3, b], [a + 3, b], [c + 2, d], [c - 2, d]], SKIN2, INK)).join('')},
	{name: 'Carapace', size: '3.6 m · the giants', hh: 'brutes, and the foreman\'s timing', role: 'A shell over everything; pulse fire glances off until a gatling or a rocket cracks a plate. One leads the second and fourth waves, as the foreman comes on set nights.',
		w: 230, h: 200, draw: () => leg(50, 150, 26, 176, 12, 198, 9) + leg(84, 156, 72, 182, 62, 198, 9) + leg(146, 156, 160, 182, 168, 198, 9) + leg(180, 150, 206, 176, 220, 198, 9) +
			seg([[20, 150], [24, 98], [64, 56], [132, 42], [190, 62], [214, 104], [210, 152]], SKIN) + [0, 1, 2, 3].map(i => `<path d="M${40 + i * 6},${150 - i * 2} Q${116},${70 + i * 22} ${196 - i * 6},${150 - i * 2}" stroke="${EDGE}" stroke-width="2.4" fill="none"/>`).join('') +
			knuckles(70, 56, 190, 66, 7, 7) + poly([[190, 70], [228, 40], [222, 76]], SKIN2, INK) + poly([[196, 90], [234, 84], [214, 104]], SKIN2, INK) + seg([[196, 104], [222, 116], [214, 140], [196, 136]], SKIN2) +
			vein('M60,140 Q100,90 150,70 T200,100', 1.4) + veinV('M40,120 Q110,110 190,130', 1) + vein('M120,150 Q130,120 170,110', 0.8)},
	{name: 'Seedbearer', size: '1.6 m · carries the Rift seed', hh: '(new: MvM\'s bomb carrier)', role: 'The objective: it carries a seed of the Rift to the anchor; if it falls, the nearest Riftborn takes the seed up. Planted, the wave is lost.',
		w: 150, h: 170, draw: () => leg(46, 120, 24, 146, 14, 168, 5) + leg(62, 126, 56, 150, 50, 168, 5) + leg(88, 126, 98, 150, 104, 168, 5) + leg(104, 120, 126, 146, 136, 168, 5) +
			seg([[38, 126], [36, 90], [52, 64], [96, 60], [114, 90], [112, 126]]) + knuckles(56, 62, 96, 60, 4, 5) +
			`<circle cx="75" cy="40" r="26" fill="${VIO}" opacity="0.22"/><circle cx="75" cy="40" r="17" fill="#2a1a4a" stroke="${VIO}" stroke-width="2"/><circle cx="75" cy="40" r="8" fill="#f4ecff"/>` + [[52, 64, 58, 42], [98, 62, 92, 42], [60, 62, 64, 28], [92, 62, 86, 26]].map(([a, b, c, d]) => poly([[a - 3, b], [a + 3, b], [c + 2, d], [c - 2, d]], SKIN2, INK)).join('') +
			vein('M50,120 Q60,90 75,70', 1) + veinV('M100,120 Q90,92 78,70', 1)},
	{name: 'Harrow', size: '4.5 m · on a Rift surge · red veins', hh: 'the wendigo', role: 'Heard before it\'s seen: a keening from the tear. It drifts towards the nearest mercenary, braces, then screams a wave down its path that stuns the squad and its sentries.',
		w: 230, h: 220, draw: () => [[70, 150, 40, 186, 20, 218], [90, 156, 80, 190, 70, 218], [140, 156, 152, 190, 160, 218], [160, 150, 192, 186, 214, 218]].map(([x0, y0, kx, ky, x1, y1]) => leg(x0, y0, kx, ky, x1, y1, 6)).join('') +
			seg([[60, 156], [70, 90], [100, 60], [140, 62], [166, 96], [170, 156]]) + knuckles(96, 64, 140, 66, 5, 6) + poly([[96, 64], [80, 6], [98, 40]], SKIN2, INK) + poly([[140, 64], [166, 0], [146, 42]], SKIN2, INK) +
			poly([[94, 62], [116, 30], [138, 62], [128, 76], [104, 76]], SKIN2, INK) + `<path d="M104,62 Q116,82 128,62" fill="#05040a"/>` + veinC('M80,150 Q100,100 116,70', TELL.red, 1.3) + veinC('M160,150 Q140,104 120,72', TELL.red, 1.1) +
			[0, 1, 2].map(i => `<path d="M${30 - i * 12},${40 + i * 8} Q${10 - i * 14},${110} ${30 - i * 12},${180 - i * 8}" stroke="${TELL.red}" stroke-width="2" fill="none" opacity="${f1(0.7 - i * 0.2)}"/>`).join('')},
	{name: 'Hivewalker', size: '22 m · the last wave', hh: '(new: MvM\'s tank)', role: 'Walks one road to the anchor and stops for nothing; it can\'t be slowed, only killed. Skitters drop from its belly as it goes.',
		w: 300, h: 210, draw: () => [[60, 120, 14, 150, 4, 208], [100, 130, 84, 170, 70, 208], [196, 130, 214, 170, 228, 208], [236, 120, 280, 150, 294, 208]].map(([x0, y0, kx, ky, x1, y1]) => leg(x0, y0, kx, ky, x1, y1, 11)).join('') +
			seg([[40, 124], [52, 70], [110, 30], [196, 26], [258, 60], [270, 122], [150, 140]], SKIN) + knuckles(100, 32, 220, 34, 9, 8) + poly([[256, 60], [298, 20], [294, 54]], SKIN2, INK) + poly([[262, 82], [300, 70], [280, 98]], SKIN2, INK) +
			[0, 1, 2].map(i => `<ellipse cx="${120 + i * 40}" cy="${132}" rx="11" ry="6" fill="#0a0810" stroke="${VIO}" stroke-width="1.6"/>`).join('') +
			vein('M60,110 Q120,60 200,50 T262,90', 1.6) + veinV('M70,120 Q150,100 250,118', 1.2) + vein('M140,40 Q150,80 140,128', 0.9)}];
/* Bulwark's ground from above: the Rift's tear at the top, the anchor (what the Riftborn must not reach) at the bottom,
   the roads between, gates, Core Security's turret spots and the quartermaster */
function plan(s) {
	let o = `<rect width="${s}" height="${s}" rx="4" fill="#1f2a24"/>`;
	for (const [x, y, r] of [[60, 120, 30], [260, 90, 40], [90, 260, 36], [300, 250, 28], [180, 180, 24]]) o += `<circle cx="${x}" cy="${y}" r="${r}" fill="#2b3a30"/>`;
	o += `<path d="M180,30 C120,90 250,140 160,200 S120,300 180,330" stroke="#5a5048" stroke-width="22" fill="none"/><path d="M180,30 C260,80 300,170 240,240 S200,310 180,330" stroke="#5a5048" stroke-width="14" fill="none" opacity="0.8"/>`;
	o += `<ellipse cx="180" cy="28" rx="44" ry="16" fill="#2a1a4a" stroke="${VIO}" stroke-width="2.5"/><ellipse cx="180" cy="28" rx="24" ry="7" fill="${VIO}" opacity="0.6"/>` + text(180, 60, 'RIFT TEAR', {fill: VIO, size: 9.5, bold: true, anchor: 'middle'});
	o += `<rect x="150" y="318" width="60" height="30" rx="4" fill="#4b5563" stroke="#e8e6df" stroke-width="2"/><circle cx="180" cy="333" r="8" fill="#f2a33a"/>` + text(180, 312, 'ANCHOR', {fill: '#f2a33a', size: 9.5, bold: true, anchor: 'middle'});
	for (const [x, y] of [[150, 196], [246, 238]]) o += `<rect x="${x - 26}" y="${y - 4}" width="52" height="8" fill="#e8e6df" opacity="0.8"/>`;
	o += text(126, 186, 'gate', {fill: '#e8e6df', size: 9});
	for (const [x, y] of [[110, 240], [220, 200], [130, 300], [250, 290]]) o += `<polygon points="${x},${y - 7} ${x + 7},${y + 5} ${x - 7},${y + 5}" fill="#f2a33a" stroke="#0c0e12"/>`;
	o += `<rect x="40" y="300" width="44" height="26" rx="3" fill="#4b5563" stroke="#7fd1a8" stroke-width="2"/>` + text(62, 340, 'quartermaster', {fill: '#7fd1a8', size: 9, anchor: 'middle'});
	o += `<path d="M180,40 C120,90 250,140 160,200" stroke="${TEAL}" stroke-width="1.5" stroke-dasharray="3 4" fill="none"/>`;
	return o;
}
function sheet() {
	const S = require('./suits.js'), w = 1212; let o = '';
	/* card 1: the defenders */
	let d = text(16, 28, 'Core Security, the defenders', {fill: '#e8e6df', size: 15, bold: true}) + para(16, 46, 'A joint force that keeps the Core: its own slate, white and amber, not any power\'s; its emblem a wall. The same three frames, fitted as ships are.', 64, {size: 10.5, fill: '#9aa3b2'});
	['light', 'medium', 'heavy'].forEach((f, i) => d += `<svg x="${16 + i * 138}" y="78" width="132" height="290" viewBox="0 0 200 440">${S.suit(SEC, f, 'balanced', false).svg}</svg>` + text(82 + i * 138, 384, S.FRAMES[f].name.split(' · ')[1], {anchor: 'middle', size: 11, fill: '#e8e6df'}));
	d += `<svg x="440" y="92" width="80" height="80" viewBox="0 0 100 100">${SEC.emblemSvg}</svg>`;
	o += card(16, 74, 540, 400, d);
	/* card 2: the ground */
	o += card(570, 74, 626, 400, text(16, 28, 'A Bulwark field from above', {fill: '#e8e6df', size: 15, bold: true}) + `<svg x="16" y="40" width="350" height="350" viewBox="0 0 360 360">${plan(360)}</svg>` +
		para(386, 60, 'Waves come out of a tear in the Rift and make for the anchor, the Core\'s ground installation: a relay, a reactor or a beacon. One road is short and open, one long and walled.', 36, {size: 10.5}) +
		para(386, 160, 'Between waves, the squad spends what the Riftborn leave (Rift residue) at the quartermaster: a module\'s grade raised for this mission only, C to B to A, as MvM\'s upgrade station does.', 36, {size: 10.5}) +
		para(386, 260, 'Amber marks: where a support frame\'s sentry turret fits best. A wave is lost if a seed is planted at the anchor; the mission, if the Hivewalker reaches it.', 36, {size: 10.5}));
	/* card 3: the Riftborn */
	let r = text(16, 28, 'The Riftborn on foot', {fill: '#e8e6df', size: 15, bold: true}) + para(16, 46, 'Arthropods grown like their ships: dark skin, nothing quite even, horns trailing back, knuckles down the spine, no eyes, veins of light pulsing head to tail. Their kinds follow Holiday Holdout\'s elves, and a vein colour marks each special kind as an elf\'s eyes do. Not to scale.', 150, {size: 10.5, fill: '#9aa3b2'});
	FORMS.forEach((F, i) => { const col = i % 3, row = Math.floor(i / 3), x = 16 + col * 390, y = 70 + row * 340, bw = 360, bh = 200, sc = Math.min((bw - 20) / F.w, (bh - 10) / F.h, 1.5);
		const gid = uid('g'); r += `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d6b7e"/><stop offset="0.7" stop-color="#3a4452"/><stop offset="0.7" stop-color="#2b2f37"/><stop offset="1" stop-color="#1b1f27"/></linearGradient></defs><rect x="${x}" y="${y}" width="${bw}" height="332" rx="5" fill="#0f0d14"/><rect x="${x}" y="${y}" width="${bw}" height="${bh + 14}" rx="5" fill="url(#${gid})"/><g transform="translate(${f1(x + (bw - F.w * sc) / 2)} ${f1(y + 10 + (bh - F.h * sc))}) scale(${f1(sc * 100) / 100})">${F.draw()}</g>`;
		r += text(x + 14, y + bh + 36, F.name, {fill: '#e8e6df', size: 14, bold: true}) + text(x + 14, y + bh + 52, F.size, {fill: TEAL, size: 10.5}) + text(x + 14, y + bh + 67, 'From Holiday Holdout: ' + F.hh, {fill: '#f2c14e', size: 10, italic: true}) + para(x + 14, y + bh + 84, F.role, 56, {size: 10.2, lh: 12.6}) });
	{ const x = 16 + 2 * 390, y = 70 + 3 * 340; r += `<rect x="${x}" y="${y}" width="360" height="332" rx="5" fill="#0f0d14"/>` + text(x + 14, y + 28, 'Tells, as Holiday Holdout\'s eye colours', {fill: '#e8e6df', size: 14, bold: true}) + para(x + 14, y + 46, 'The Riftborn have no eyes; their veins say what they are. Teal and violet: the ordinary ones.', 52, {size: 10.2, fill: '#9aa3b2'});
		[[TELL.red, 'red', 'runs (Skitters that dash; the Harrow)'], [TELL.amber, 'amber', 'bursts when it falls (Swellback)'], [TELL.green, 'green', 'steals and runs (Pilferer)'], [TELL.cyan, 'cyan-white', 'carries a shell (Plateholder)'], [VIO, 'violet', 'lobs (Sporecaster); the Rift seed']].forEach(([c, n, t], k) => r += `<line x1="${x + 16}" y1="${y + 88 + k * 30}" x2="${x + 46}" y2="${y + 88 + k * 30}" stroke="${c}" stroke-width="7" opacity="0.3"/><line x1="${x + 16}" y1="${y + 88 + k * 30}" x2="${x + 46}" y2="${y + 88 + k * 30}" stroke="${c}" stroke-width="2.4"/>` + text(x + 56, y + 92 + k * 30, n + ': ' + t, {size: 10.2}));
		r += para(x + 14, y + 248, 'Missions on worlds with weather take it as Holiday Holdout\'s nights do: haze (only what lamps light is seen; sounds show as ripples), storms (nothing runs, aim suffers), and the Rift surge (every one running, red, and a Harrow).', 56, {size: 10.2, lh: 12.6}) }
	o += card(16, 488, 1180, 1446, r);
	return L.sheet(w, 1950, 'Rifthelm: Flashpoint · Bulwark (concept)', 'The co-op mode: Core Security holds the Core\'s ground against the Riftborn, wave after wave, as in Team Fortress 2\'s Mann vs. Machine.', o);
}
module.exports = {sheet, SEC, FORMS};
if (require.main === module) require('fs').writeFileSync(process.argv[2] || 'bulwark.svg', sheet());
