/* ===== Rifthelm: the flight HUD (docs/plan-rifthelm.md, "Flight", "Modules and damage").
   Drawn on a 2D canvas over the 3D view, in CSS pixels:
   - centre: the reticle, the velocity marker (where you're actually going), and the target's brackets, or an
     arrow at the edge when it's off screen;
   - bottom left: speed, throttle, flight assist, cruise and mass lock; (0.9.82) beside it, the target display: the
     target's wireframe as the view has it, its shields and armour as half rings with their percentages;
   - bottom right: the target: name, distance, closing speed, and docking cues near a port;
   - top left: module alerts (the ship's side profile with the broken module flashing, and the console line
     "<MODULE> INOPERABLE" under an orange triangle, red for critical modules), or the console's recent messages;
   - right: the internal-systems panel (toggled);
   - combat (M4): the scanner (bottom centre: ships within 8 km, hostile red, on stalks above and below the plane),
     shields / hull / heat above the flight panel, red brackets and a lead pip on a hostile target with its shields and
     hull, the missile lock closing round it, a red edge when hit, and the incoming-missile warning;
   - with the canopy broken: felt g, the view darkening from the edges, black when the pilot blacks out (the blur is
     a filter on the 3D canvas, set by play.js).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const C = {cyan: '#6cc9e8', amber: '#f2a33a', red: '#e5484d', purple: '#b98cff', text: '#e8edf6', muted: '#9fb0cc', panel: 'rgba(8,14,26,0.78)', line: '#2a3a5c', green: '#7fd1a8'};
/* ---------- options (Settings) ----------
   size: the panels' scale (the markers stay where they point); messages: how many lines, msgTime: for how long;
   palette: 'rg' (red–green colour blindness: blue for good, yellow and orange for warnings) or 'by' (blue–yellow:
   pink for cyan, orange for amber); contrast: solid panels and brighter text */
const BASE = Object.assign({}, C), OPT = {size: 1, messages: 3, msgTime: 8, palette: 'off', contrast: false};
const PAL = {rg: {cyan: '#7cc6ff', green: '#3d8bff', amber: '#ffd23f', red: '#ff7a00', purple: '#e08cff'}, by: {cyan: '#ff8fc8', green: '#3ddc84', amber: '#ff9a3c', red: '#e5484d', purple: '#a98bff'}};
const HICON = {panel: 'rgba(0,0,0,0.94)', line: '#9fb3d9', text: '#ffffff', muted: '#dfe6f2'};
function setOptions(o) {
	Object.assign(OPT, o || {});
	Object.assign(C, BASE, PAL[OPT.palette] || {}, OPT.contrast ? HICON : {});
}
/* a message's colour, through the palette */
const KNOWN = {'#e5484d': 'red', '#f2a33a': 'amber', '#7fd1a8': 'green', '#6cc9e8': 'cyan', '#9fb0cc': 'muted', '#e8edf6': 'text'};
const pal = col => col && KNOWN[col.toLowerCase()] ? C[KNOWN[col.toLowerCase()]] : col;
const TT = t => root.RiftI18n ? root.RiftI18n.T(t) : t;
/* (2026-12-26) "Now Playing:": how long its progress bar runs and each wipe takes (seconds), and its heading in the game's languages */
const NOW = {show: 7, wipe: 0.45};
const WORDS = {'Now Playing:': {es: 'Suena ahora:', pt: 'Tocando agora:', fr: 'En cours de lecture :', de: 'Aktueller Titel:', ru: 'Сейчас играет:', zh: '正在播放：', ja: '再生中：', ko: '지금 재생 중:'}};
if (typeof window != 'undefined' && root.RiftI18n && root.RiftI18n.add) root.RiftI18n.add(WORDS);
/* (0.7.8) a charge slowed by nearby mass (masslock.js): how many times as long it takes */
const slowed = h => h.lockK > 1.05 ? ' ×' + h.lockK.toFixed(1) : '';
const MONO = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace', SANS = 'Inter, system-ui, sans-serif';
/* the ship's side profile (nose right), the same zones as the HUD mockup */
const PROFILE = {hull: 'M20 50 L60 34 L200 30 L250 40 L300 58 L250 74 L200 84 L60 86 L20 72 Z',
	engines: ['M6 46 L36 42 L36 80 L6 76 Z'], rcs: ['M44 36h14v8h-14z', 'M44 76h14v8h-14z'], power: ['M70 40h50v22h-50z'], jump: ['M70 65h50v17h-50z'],
	shields: ['M126 38h48v20h-48z'], weapons: ['M140 72h44v9h-44z'], hatch: ['M138 84h48v5h-48z'], life: ['M126 60h48v10h-48z', 'M180 44h24v22h-24z'],
	acs: ['M210 66h22v9h-22z', 'M210 44h16v8h-16z'], canopy: ['M198 31 C214 15 246 17 268 43 L250 41 L200 33 Z'], sensors: ['M272 50 L304 58 L272 66 Z']};
let P2 = null;
const path = d => (P2 = P2 || {}, P2[d] || (P2[d] = new Path2D(d)));

function fmtDist(m) {
	const a = Math.abs(m);
	if (a < 10000) return Math.round(m).toLocaleString('en-US') + ' m';
	if (a < 1.5e9) return Math.round(m / 1000).toLocaleString('en-US') + ' km';
	return (m / 1.495978707e11).toFixed(a < 1.5e11 ? 3 : 2) + ' AU';
}
function fmtSpeed(v) {
	const a = Math.abs(v);
	if (a < 10000) return Math.round(v) + ' m/s';
	if (a < 2.998e6) return (v / 1000).toFixed(a < 1e5 ? 1 : 0) + ' km/s';
	return (v / 2.998e8).toFixed(a < 2.998e9 ? 2 : 1) + ' c';
}
function box(ctx, x, y, w, h) { ctx.fillStyle = C.panel; ctx.fillRect(x, y, w, h); ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1) }
function text(ctx, s, x, y, o) { o = o || {}; if (typeof s == 'string' && root.RiftSectors) s = root.RiftSectors.show(s);   /* (an unclaimed system by its sector's name: sectors.js) */ ctx.font = (o.weight || 500) + ' ' + (o.size || 13) + 'px ' + (o.mono ? MONO : SANS); ctx.fillStyle = o.col || C.text; ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'alphabetic'; ctx.fillText(s, x, y) }
/* where a big ship's speed bar is (the pointer sets it there: play.js helmDown) */
/* a big ship's slots: a row over the speed bar, n of them (the pointer turns them on there: play.js helmDown) */
const helmSlotRects = (W, H, n) => { const b = helmBar(W, H), w = 62, g = 4, tot = n * w + (n - 1) * g, x0 = Math.round((W - tot) / 2); return Array.from({length: n}, (_, i) => ({x: x0 + i * (w + g), y: b.y - 26 - 6 - 38, w, h: 38})) };
const helmBar = (W, H) => { const w = Math.min(360, W - 120); return {x: Math.round((W - w) / 2), y: Math.round(H - 150 * (OPT.size || 1) - 34), w, h: 10} };   /* (over the scanner, whatever the HUD's size) */
function bar(ctx, x, y, w, h, v, col, back) { ctx.fillStyle = back || '#1a2540'; ctx.fillRect(x, y, w, h); ctx.fillStyle = col; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, v)), h) }
function triangle(ctx, x, y, col) {
	ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + 11, y + 1); ctx.lineTo(x + 21, y + 19); ctx.lineTo(x + 1, y + 19); ctx.closePath(); ctx.fill();
	ctx.fillStyle = '#05080f'; ctx.fillRect(x + 10, y + 7, 2, 6); ctx.fillRect(x + 10, y + 15, 2, 2);
}

/* ---- (0.9.82) the target display: the target's wireframe as the view has it, its shields and armour as two half
   rings, and their percentages in LCD digits (the owner, 2026-12-22: "If the asset has a health pool, it displays in two
   semi-circular bars on either side of the target display (cyan on the left for shields, red on the right for armor).
   The health values for shields/armor will also be numerically displayed ranging from 0-100 percent by small numbers
   in an LCD-style font above and slightly offset from both semi-circular health bars") ---- */
/* which of a digit's seven segments are lit: a the top, then clockwise b, c, d (the bottom), e, f, and g the middle */
const SEG7 = {0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg'};
/* a number in seven-segment digits, with a percent sign: (x, y) its top left, or its top right with align 'right';
   h the digits' height. The unlit segments show faintly, as an LCD's do. Returns its width. */
function lcd(ctx, s, x, y, h, col, align) {
	s = String(s);
	const w = h * 0.56, gap = h * 0.26, t = Math.max(1.4, h * 0.12), g = t * 0.62, pw = w * 1.05, total = s.length * w + (s.length - 1) * gap + gap + pw;
	const x0 = align == 'right' ? x - total : x, m = y + h / 2;
	ctx.save(); ctx.transform(1, 0, -0.14, 1, 0.14 * (y + h), 0); ctx.lineCap = 'butt'; ctx.lineWidth = t; ctx.strokeStyle = ctx.fillStyle = col;
	const seg = ox => ({a: [ox + g, y, ox + w - g, y], b: [ox + w, y + g, ox + w, m - g], c: [ox + w, m + g, ox + w, y + h - g], d: [ox + g, y + h, ox + w - g, y + h], e: [ox, m + g, ox, y + h - g], f: [ox, y + g, ox, m - g], g: [ox + g, m, ox + w - g, m]});
	for (const lit of [false, true]) {
		ctx.globalAlpha = lit ? 1 : 0.1; ctx.beginPath();
		for (let i = 0; i < s.length; i++) { const S = seg(x0 + i * (w + gap)), on = SEG7[s[i]] || ''; for (const k of 'abcdefg') if (lit ? on.includes(k) : !on.includes(k)) { const L = S[k]; ctx.moveTo(L[0], L[1]); ctx.lineTo(L[2], L[3]) } }
		ctx.stroke();
	}
	/* the percent sign: two dots and a stroke */
	const px = x0 + s.length * (w + gap), d = Math.max(1.8, h * 0.17);
	ctx.fillRect(px, y, d, d); ctx.fillRect(px + pw - d, y + h - d, d, d);
	ctx.lineWidth = Math.max(1, t * 0.8); ctx.beginPath(); ctx.moveTo(px + pw - d * 0.4, y + d * 0.3); ctx.lineTo(px + d * 0.4, y + h - d * 0.3); ctx.stroke();
	ctx.restore();
	return total;
}
/* a targeted ship's wireframe is coloured by what it is to you (the owner, 2026-12-22): a wingmate cyan, a friendly or
   allied ship green, a neutral one amber, a hostile one red, and one hostile to a wingmate but not to you purple.
   Anything that is not a ship (a port, a world, a canister) is cyan. */
const STANCE = {wing: 'cyan', friend: 'green', neutral: 'amber', hostile: 'red', wingfoe: 'purple'};
/* (0.9.83) the three arrows round an identified ship in the view (wire.js arrows, placed by play.js): each four
   points on the screen, its tip first, in the ship's colour. The forward one is solid; the two behind are outlines
   and fainter (the owner, 2026-12-22: "The forward arrow will be solid/filled, with the rear arrows remaining
   wireframe. They will also be a bit more faded"). */
const MARK_EDGES = [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]], MARK_FACES = [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 2, 3]], MARK_REAR = 0.55;
function marks(ctx, T) {
	const col = STANCE[T.stance] ? C[STANCE[T.stance]] : T.hostile ? C.red : C.cyan, A = T.arrows;
	ctx.save(); ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = 1.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
	/* the forward one: every face filled, so it is solid from any side, with its edges over them to keep it crisp */
	ctx.beginPath(); for (const [a, b, c] of MARK_FACES) { ctx.moveTo(A[0][a][0], A[0][a][1]); ctx.lineTo(A[0][b][0], A[0][b][1]); ctx.lineTo(A[0][c][0], A[0][c][1]); ctx.closePath() }
	ctx.fill(); ctx.stroke();
	ctx.globalAlpha = MARK_REAR; ctx.beginPath();
	for (const P of A.slice(1)) for (const [i, j] of MARK_EDGES) { ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[j][0], P[j][1]) }
	ctx.stroke(); ctx.restore();
}
/* the half rings' angles (canvas angles, clockwise from the right): each fills from the bottom up */
const ARC = {l0: 100 * Math.PI / 180, r0: 80 * Math.PI / 180, span: 160 * Math.PI / 180};
const pct = v => Math.max(0, Math.min(100, Math.round((v || 0) * 100)));
/* the display itself, centred at (cx, cy) with radius R. T: the target ({wire: {l, n}, pool: {shield (null: it has
   none), armor}, hostile}); nav: the navigation target's line ({name, dist}), drawn above it. */
function scope(ctx, cx, cy, R, T, nav) {
	const rA = R + 8, lw = R < 40 ? 5 : 6, dh = R < 40 ? 10 : 12;
	ctx.fillStyle = C.panel; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
	ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R - 0.5, 0, 7); ctx.stroke();
	const Wr = T.wire;
	if (Wr && Wr.n) {
		const l = Wr.l, k = R * 0.84;
		ctx.save(); ctx.strokeStyle = STANCE[T.stance] ? C[STANCE[T.stance]] : T.hostile ? C.red : C.cyan; ctx.lineWidth = 1; ctx.lineCap = 'round';
		/* the far lines faint, the near ones bright: three passes by depth */
		for (const [lo, hi, al] of [[0.22, 9, 0.32], [-0.22, 0.22, 0.62], [-9, -0.22, 1]]) {
			ctx.globalAlpha = al; ctx.beginPath();
			for (let i = 0; i < Wr.n; i++) { const o = i * 5, z = l[o + 4]; if (z > lo && z <= hi) { ctx.moveTo(cx + l[o] * k, cy + l[o + 1] * k); ctx.lineTo(cx + l[o + 2] * k, cy + l[o + 3] * k) } }
			ctx.stroke();
		}
		ctx.restore();
	}
	if (T.pool) {
		const P = T.pool, has = P.shield != null;
		ctx.save(); ctx.lineWidth = lw; ctx.lineCap = 'butt';
		ctx.strokeStyle = '#1a2540'; ctx.beginPath(); ctx.arc(cx, cy, rA, ARC.l0, ARC.l0 + ARC.span); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, rA, ARC.r0, ARC.r0 - ARC.span, true); ctx.stroke();
		if (has && P.shield > 0) { ctx.strokeStyle = C.cyan; ctx.beginPath(); ctx.arc(cx, cy, rA, ARC.l0, ARC.l0 + ARC.span * Math.min(1, P.shield)); ctx.stroke() }
		if (P.armor > 0) { ctx.strokeStyle = C.red; ctx.beginPath(); ctx.arc(cx, cy, rA, ARC.r0, ARC.r0 - ARC.span * Math.min(1, P.armor), true); ctx.stroke() }
		ctx.restore();
		if (has) lcd(ctx, pct(P.shield), cx - rA - lw / 2, cy - rA - dh + 3, dh, C.cyan);
		lcd(ctx, pct(P.armor), cx + rA + lw / 2, cy - rA - dh + 3, dh, C.red, 'right');
	}
	if (nav) { const nm = nav.name.length > 26 ? nav.name.slice(0, 25) + '…' : nav.name, ny = cy - rA - (T.pool ? dh + 8 : 6); ctx.strokeStyle = C.cyan; ctx.lineWidth = 1.2; const dx = cx - rA + 2; ctx.beginPath(); ctx.moveTo(dx, ny - 9); ctx.lineTo(dx + 5, ny - 4); ctx.lineTo(dx, ny + 1); ctx.lineTo(dx - 5, ny - 4); ctx.closePath(); ctx.stroke(); text(ctx, nm + ' · ' + fmtDist(nav.dist), dx + 10, ny, {col: C.cyan, size: 11}) }
}

/* ---- (0.9.83) the manifest: what a manifest scan found (or a wingmate tells), in two tabs, cargo and passengers
   (the owner, 2026-12-22: "It should show passengers on the manifest scanner in a separate tab from cargo, with wanted
   passengers showing a red wanted icon"). Its bottom left corner's box is (x, yb − its height, w); rows: the most it may
   list. Returns its height. ---- */
/* the wanted icon: a pair of justice scales in red outline (the owner, 2026-12-22: "a set of wireframe justice scales,
   similar to ⚖️ but simplified"): a post on a foot, a beam across its top, and a pan hung from each end. Centred at
   (x, y), about 15 px wide and 13 high. */
function wantedIcon(ctx, x, y) {
	ctx.save(); ctx.strokeStyle = C.red; ctx.lineWidth = 1.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
	ctx.beginPath();
	ctx.moveTo(x, y - 6); ctx.lineTo(x, y + 5.5);   /* the post */
	ctx.moveTo(x - 3.5, y + 6); ctx.lineTo(x + 3.5, y + 6);   /* its foot */
	ctx.moveTo(x - 6, y - 4.5); ctx.lineTo(x + 6, y - 4.5);   /* the beam */
	for (const sx of [-1, 1]) { const px = x + sx * 6; ctx.moveTo(px - 2.8, y + 1.5); ctx.lineTo(px, y - 4.5); ctx.lineTo(px + 2.8, y + 1.5) }   /* each pan's cords */
	ctx.stroke();
	for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(x + sx * 6, y + 1.5, 2.8, 0, Math.PI); ctx.stroke() }   /* the pans: half rounds, open upward */
	ctx.restore();
}
/* (0.9.90) the cruisebreaker's contest: the meter both pilots see (yours to the left, theirs to the right for the one
   held; the other way about for the one holding), with its notch; the attacker's ring and marker; the defender's red
   crosshair, where the attacker's nose points */
function contest(ctx, W, H, Q, t, calm) {
	const k0 = OPT.size || 1, W1 = W, H1 = H; ctx.save(); ctx.scale(k0, k0); W /= k0; H /= k0;   /* (the panel by the HUD's size; the ring and the marks where they are) */
	let cx = W / 2, cy = H / 2; const w = Math.min(420, W - 60), y = Math.max(H1 < 500 ? 112 : 96, H * 0.17), x0 = cx - w / 2, x1 = cx + w / 2, bad = !Q.att, at = cx + Q.m * w / 2, them = STANCE[Q.stance] ? C[STANCE[Q.stance]] : C.amber;
	const aCol = bad ? C.red : C.green, dCol = bad ? C.green : C.red;   /* (the attacker's end, and the defender's, as they are to you) */
	box(ctx, x0 - 14, y - 36, w + 28, 84);
	text(ctx, TT('CRUISEBREAKER'), cx, y - 16, {mono: true, size: 12, weight: 600, align: 'center', col: bad ? C.red : C.cyan});
	text(ctx, TT(bad ? 'ESCAPE' : 'IT ESCAPES'), x0, y - 16, {mono: true, size: 10, col: dCol}); text(ctx, TT(bad ? 'FORCED OUT' : 'IT IS YOURS'), x1, y - 16, {mono: true, size: 10, col: aCol, align: 'right'});
	ctx.fillStyle = '#132038'; ctx.fillRect(x0, y - 6, w, 12);
	ctx.fillStyle = Q.m >= 0 ? aCol : dCol; ctx.globalAlpha = 0.75; ctx.fillRect(Math.min(cx, at), y - 6, Math.abs(at - cx), 12); ctx.globalAlpha = 1;
	ctx.fillStyle = C.muted; ctx.fillRect(cx - 0.5, y - 9, 1, 18);
	const nx = cx + Q.notch * w / 2; ctx.fillStyle = C.amber; ctx.fillRect(nx - 1, y - 11, 2, 22); ctx.beginPath(); ctx.moveTo(nx - 5, y - 13); ctx.lineTo(nx + 5, y - 13); ctx.lineTo(nx, y - 7); ctx.fill();
	ctx.fillStyle = C.text; ctx.fillRect(at - 2, y - 10, 4, 20);
	text(ctx, Q.att ? (Q.held ? TT('HELD') : TT('Keep the marker in the ring')) : Q.yields ? TT('Hold {k} to yield').replace('{k}', Q.key) : TT('Too late to yield'), cx, y + 26, {size: 13, weight: 600, align: 'center', col: Q.att ? (Q.held ? C.green : C.amber) : Q.yields ? C.text : C.red});
	if (Q.hold > 0 && Q.yields) { ctx.fillStyle = C.amber; ctx.fillRect(cx - 60, y + 33, 120 * Q.hold, 3) }
	text(ctx, Math.ceil(Q.left) + ' s', x1, y + 26, {mono: true, size: 11, align: 'right', col: C.muted}); text(ctx, Q.them, x0, y + 40, {size: 10, col: them});
	ctx.restore(); W = W1; H = H1; cx = W / 2; cy = H / 2;
	ctx.save();
	if (Q.att) {
		const col = Q.held ? C.green : C.amber; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash(Q.held ? [] : [10, 7]); ctx.beginPath(); ctx.arc(cx, cy, Q.ring, 0, 7); ctx.stroke(); ctx.setLineDash([]);
		if (Q.mark && Q.mark.on) { const m = Q.mark; ctx.lineWidth = 2.4; for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.beginPath(); ctx.moveTo(m.x + sx * 16, m.y + sy * 9); ctx.lineTo(m.x + sx * 16, m.y + sy * 16); ctx.lineTo(m.x + sx * 9, m.y + sy * 16); ctx.stroke() }
			if (!Q.held) { const a = Math.atan2(m.y - cy, m.x - cx), d = Math.hypot(m.x - cx, m.y - cy); if (d > Q.ring + 30) { ctx.globalAlpha = 0.6; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * Q.ring, cy + Math.sin(a) * Q.ring); ctx.lineTo(m.x - Math.cos(a) * 24, m.y - Math.sin(a) * 24); ctx.stroke() } } }
	} else if (Q.cross) {
		const p = calm ? 0.85 : 0.72 + 0.28 * Math.sin(t * (Q.held ? 14 : 7)), {x, y: yc} = Q.cross, r = 24 + (calm ? 0 : 3 * Math.sin(t * 7));
		ctx.strokeStyle = C.red; ctx.globalAlpha = 0.3; ctx.lineWidth = 1.4; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.arc(cx, cy, Q.ring, 0, 7); ctx.stroke(); ctx.setLineDash([]);
		ctx.globalAlpha = p; ctx.lineWidth = Q.held ? 3.4 : 2.2; ctx.beginPath(); ctx.arc(x, yc, r, 0, 7); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(x + dx * (r - 9), yc + dy * (r - 9)); ctx.lineTo(x + dx * (r + 13), yc + dy * (r + 13)) } ctx.stroke();
		ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(x, yc, 2.5, 0, 7); ctx.fill();
	}
	ctx.restore();
}
function manifest(ctx, x, yb, w, M, rows) {
	const pax = M.tab == 'pax', wanted = M.pax.filter(p => p.wanted), list = pax ? wanted.concat(M.pax.filter(p => !p.wanted)) : M.cargo;
	const show = list.slice(0, list.length > rows ? rows - 1 : rows), more = list.length - show.length, n = Math.max(1, show.length + (more ? 1 : 0)), ph = 38 + n * 18 + 8, y = yb - ph;
	box(ctx, x, y, w, ph);
	/* the tabs: the one shown bright with a line under it; passengers marked when any is wanted */
	const tons = Math.round(M.tons * 10) / 10, t1 = 'CARGO · ' + tons + ' t', t2 = 'PASSENGERS · ' + M.pax.length;
	text(ctx, t1, x + 12, y + 19, {mono: true, size: 11, col: pax ? C.muted : C.text});
	ctx.font = '500 11px ' + MONO; const w1 = ctx.measureText(t1).width, w2 = ctx.measureText(t2).width, x2 = x + 12 + w1 + 18;
	text(ctx, t2, x2, y + 19, {mono: true, size: 11, col: pax ? C.text : C.muted});
	if (wanted.length) wantedIcon(ctx, x2 + w2 + 15, y + 15);
	ctx.fillStyle = C.cyan; ctx.fillRect(pax ? x2 : x + 12, y + 25, pax ? w2 : w1, 2);
	if (M.key) text(ctx, M.key, x + w - 10, y + 19, {mono: true, size: 10, col: C.muted, align: 'right'});
	let ry = y + 46;
	if (!list.length) text(ctx, pax ? 'No passengers aboard' : 'Empty hold', x + 12, ry, {size: 12, col: C.muted});
	for (const r of show) {
		if (pax) {
			if (r.wanted) { wantedIcon(ctx, x + 18, ry - 4); text(ctx, r.name, x + 32, ry, {size: 12, col: C.text}); text(ctx, 'WANTED ' + r.wanted.amount.toLocaleString('en') + ' ' + r.wanted.code, x + w - 12, ry, {mono: true, size: 10, col: C.red, align: 'right'}) }
			else text(ctx, r.name, x + 12, ry, {size: 12, col: C.text});
		} else { text(ctx, r[0], x + 12, ry, {size: 12, col: C.text}); text(ctx, (Math.round(r[1] * 10) / 10) + ' t', x + w - 12, ry, {mono: true, size: 11, col: C.muted, align: 'right'}) }
		ry += 18;
	}
	if (more) text(ctx, '+ ' + more + ' more', x + 12, ry, {size: 11, col: C.muted});
	return ph;
}

/* H: the HUD state from play.js (see draw's reads below) */
/* the surface panel (landing L1.1), in the speed panel's place below the world's Kármán line (0.3.6: before, below 30 km): the altitude large, the vertical speed
   (an arrow, red when it's past the touchdown limit for this ship's pad), an altitude tape, and a horizon with a
   pitch ladder that banks and pitches with the ship */
function surfacePanel(ctx, bx, by, bw, bh, sf) {
	const down = sf.vz < 0, over = down && -sf.vz > sf.limit;
	text(ctx, TT('ALT') + ' · ' + sf.world.toUpperCase(), bx + 12, by + 22, {col: sf.landable ? C.muted : C.amber, size: 11, mono: true});
	text(ctx, fmtDist(Math.max(0, sf.alt)), bx + 12, by + 46, {size: 24, weight: 600, mono: true, col: C.text});
	text(ctx, TT('V/S') + ' ' + (down ? '▼ ' : '▲ ') + Math.abs(sf.vz).toFixed(1) + ' m/s', bx + 12, by + 64, {size: 12, weight: 700, mono: true, col: over ? C.red : C.text});
	/* the altitude tape: ticks a step apart scrolling past the line, the step a round tenth of the altitude */
	const tx = bx + bw - 44, ty = by + 12, tH = 54, step = Math.pow(10, Math.floor(Math.log10(Math.max(10, sf.alt)))) / 2, per = tH / 4 / step;
	ctx.save(); ctx.beginPath(); ctx.rect(tx, ty, 10, tH); ctx.clip(); ctx.fillStyle = '#0e182c'; ctx.fillRect(tx, ty, 10, tH);
	ctx.fillStyle = C.muted; for (let k = Math.floor((sf.alt - 2 * step) / step); k * step <= sf.alt + 2 * step; k++) { const yy = ty + tH / 2 - (k * step - sf.alt) * per; if (k * step >= 0) ctx.fillRect(tx, yy, k % 2 ? 4 : 10, 1) }
	ctx.restore(); ctx.fillStyle = C.amber; ctx.fillRect(tx - 3, ty + tH / 2, 16, 1.5);
	/* the horizon: the ground below, the sky above, banked and pitched; ladder rungs every 10° */
	const hx = tx - 62, hy = ty, hw = 54, hh = tH, cxh = hx + hw / 2, cyh = hy + hh / 2, k = hh / 60, b = -sf.bank * Math.PI / 180;
	ctx.save(); ctx.beginPath(); ctx.rect(hx, hy, hw, hh); ctx.clip();
	ctx.translate(cxh, cyh); ctx.rotate(b); ctx.translate(0, sf.pitch * k);
	ctx.fillStyle = '#16304f'; ctx.fillRect(-hw, -hh * 3, hw * 2, hh * 3); ctx.fillStyle = '#3a2c1c'; ctx.fillRect(-hw, 0, hw * 2, hh * 3);
	ctx.fillStyle = '#e8edf6'; ctx.fillRect(-hw, -0.5, hw * 2, 1);
	ctx.fillStyle = 'rgba(232,237,246,0.6)'; for (const p of [-20, -10, 10, 20]) ctx.fillRect(-(p % 20 ? 7 : 12), -p * k, p % 20 ? 14 : 24, 1);
	ctx.restore();
	ctx.strokeStyle = C.line; ctx.strokeRect(hx + 0.5, hy + 0.5, hw, hh);
	ctx.fillStyle = C.amber; ctx.fillRect(cxh - 12, cyh - 0.5, 8, 1.5); ctx.fillRect(cxh + 4, cyh - 0.5, 8, 1.5); ctx.fillRect(cxh - 1, cyh - 1, 2, 2);
}
/* (0.5.0) a duel's clock, round and score at the top centre; a banner between rounds */
function duelBar(ctx, W, H, d) {
	const cx = W / 2;
	ctx.fillStyle = 'rgba(8,10,18,0.55)'; ctx.fillRect(cx - 150, 8, 300, 62);
	text(ctx, d.clock, cx, 34, {mono: true, size: d.clock.length > 6 ? 20 : 26, weight: 700, align: 'center', col: d.urgent ? C.red : C.text});
	text(ctx, d.round, cx, 52, {size: 12, align: 'center', col: C.muted});
	text(ctx, d.dealt, cx, 66, {size: 11, mono: true, align: 'center', col: C.muted});
	if (d.banner) { text(ctx, d.banner.text, cx, H * 0.3, {size: 30, weight: 700, align: 'center', col: d.banner.col}); if (d.banner.sub) text(ctx, d.banner.sub, cx, H * 0.3 + 28, {size: 15, align: 'center', col: C.text}) }
}
/* (0.9.28) an assault's state, at the top right while you fly in it: both capital ships' hulls (and their shields gone), the
   orbit's control (a needle between the two sides, marked where a side loses its strikes), and who holds the cannon below.
   On a phone, a strip over the speed panel: the two hulls and the orbit between them */
function assaultStrip(ctx, x, y, w, a) {
	box(ctx, x, y, w, 32);
	a.sides.forEach((q, i) => { let s = q.name.split(' ')[0]; ctx.font = '600 10px ' + SANS; while (s.length > 3 && ctx.measureText(s).width > w / 2 - 50) s = s.slice(0, -1);
		text(ctx, i ? Math.ceil(q.hull * 100) + '% ' + s : s + ' ' + Math.ceil(q.hull * 100) + '%', i ? x + w - 8 : x + 8, y + 13, {size: 10, weight: 600, align: i ? 'right' : 'left', col: q.lost || q.hull < 0.25 ? C.red : q.stripped ? C.amber : q.hostile ? C.red : C.text}) });
	const ow = w - 16, m = x + w / 2, k = m - a.control * ow / 2; ctx.fillStyle = '#1a2540'; ctx.fillRect(x + 8, y + 20, ow, 6);
	ctx.fillStyle = C.cyan; ctx.fillRect(Math.min(m, k), y + 20, Math.abs(k - m), 6); ctx.fillStyle = C.amber; for (const s of [-1, 1]) ctx.fillRect(m + s * a.mark * ow / 2 - 0.5, y + 20, 1, 6);
	ctx.fillStyle = C.text; ctx.fillRect(k - 1.5, y + 18, 3, 10);
	if (a.cover) { const cx = m - a.cover.at * ow / 2; ctx.fillStyle = '#f2d36a'; ctx.fillRect(cx - 1, y + 17, 2, 12) }   /* (0.9.32) the cover's mark */
}
function assaultPanel(ctx, x, y, w, a) {
	const h = 104, cw = (w - 34) / 2; box(ctx, x, y, w, h);
	const fitText = (s, max) => { while (s.length > 3 && ctx.measureText(s).width > max) s = s.slice(0, -2) + '…'; return s.replace(/……$/, '…') };
	ctx.font = '500 10px ' + MONO; text(ctx, fitText(TT('ASSAULT') + ' · ' + a.world.toUpperCase(), w - 24), x + 12, y + 16, {mono: true, size: 10, col: C.muted});
	a.sides.forEach((q, i) => {
		const sx = x + 12 + i * (cw + 10); ctx.font = '600 12px ' + SANS; text(ctx, fitText(q.name, cw - 34), sx, y + 34, {size: 12, weight: 600, col: q.hostile ? C.red : C.text});
		text(ctx, Math.ceil(q.hull * 100) + '%', sx + cw, y + 34, {mono: true, size: 11, align: 'right', col: q.hull < 0.25 ? C.red : C.muted});
		bar(ctx, sx, y + 40, cw, 6, q.hull, q.hull < 0.25 ? C.red : q.hull < 0.5 ? C.amber : C.green);
		if (q.lost || q.stripped) text(ctx, TT(q.lost ? 'LOST' : 'SHIELDS DOWN'), sx, y + 57, {mono: true, size: 9, weight: 700, col: q.lost ? C.red : C.amber});
	});
	/* the orbit: the first side to the left holding it fully, the second to the right */
	ctx.font = '500 10px ' + MONO; const lw = ctx.measureText(TT('ORBIT')).width + 10, ox = x + 12 + lw, ow = w - 24 - lw, oy = y + 68, m = ox + ow / 2;
	text(ctx, TT('ORBIT'), x + 12, oy + 8, {mono: true, size: 10, col: C.muted});
	ctx.fillStyle = '#1a2540'; ctx.fillRect(ox, oy, ow, 8); const k = m - a.control * ow / 2;
	ctx.fillStyle = C.cyan; ctx.fillRect(Math.min(m, k), oy, Math.abs(k - m), 8); ctx.fillStyle = C.muted; ctx.fillRect(m - 0.5, oy - 2, 1, 12);
	ctx.fillStyle = C.amber; for (const s of [-1, 1]) ctx.fillRect(m + s * a.mark * ow / 2 - 0.5, oy, 1, 8);
	ctx.fillStyle = C.text; ctx.fillRect(k - 1.5, oy - 3, 3, 14);
	/* (0.9.32) orbital cover in hand: its mark on the orbit, and the time it still wants, beside the cannon */
	let cw2 = 0;
	if (a.cover) {
		const cx = m - a.cover.at * ow / 2, gold = '#f2d36a'; ctx.fillStyle = gold; ctx.fillRect(cx - 1, oy - 4, 2, 16); ctx.beginPath(); ctx.moveTo(cx - 4, oy - 7); ctx.lineTo(cx + 4, oy - 7); ctx.lineTo(cx, oy - 2); ctx.fill();
		const s2 = TT('COVER') + ' ' + Math.floor(a.cover.left / 60) + ':' + String(a.cover.left % 60).padStart(2, '0'); ctx.font = '700 10px ' + MONO; cw2 = ctx.measureText(s2).width + 10;
		text(ctx, s2, x + w - 12, y + 95, {mono: true, size: 10, weight: 700, align: 'right', col: a.cover.left <= 0 ? C.green : a.cover.on ? gold : C.muted});
	}
	ctx.font = '500 10px ' + MONO; text(ctx, TT('CANNON'), x + 12, y + 95, {mono: true, size: 10, col: C.muted}); const cl = ctx.measureText(TT('CANNON')).width + 10;
	ctx.font = '600 12px ' + SANS; text(ctx, fitText(a.held || TT('Nobody'), w - 34 - cl - cw2), x + 12 + cl, y + 95, {size: 12, weight: 600, col: a.held ? C.text : C.muted});
}
/* ---- a phone's HUD (0.5.3) ----
   the panels' places round the touch controls (touch.js), worked out once for each screen and HUD size */
const SCAN_PHONE = [100, 30];
let placed = null;
function phonePlaces(W, H, h, k, more) {
	const th = (h.target && h.target.land ? 138 : 118) + more, tw = 210 + (h.target && h.target.wire ? 92 : 0), key = W + 'x' + H + ':' + k + ':' + h.touchUI.k + ':' + h.touchUI.left + ':' + th + ':' + tw + ':' + !!h.chat;   /* (0.9.82: room for the target display) */
	if (!placed || placed.key != key) placed = {key, at: root.RiftTouch.places(W, H, h.touchUI, {flight: [240 * k, 118 * k], combat: [240 * k, 78 * k], target: [tw * k, th * k], scanner: [(SCAN_PHONE[0] * 2 + 8) * k, (SCAN_PHONE[1] * 2 + 14) * k], chat: h.chat ? [260, 44] : null})};
	return placed.at;
}
/* text in lines (cruisewords.js), where that is loaded */
const wrapText = (q, room, measure) => root.RiftCruiseWords ? root.RiftCruiseWords.wrap(q, room, measure) : [String(q)];
/* the target card's docking lines, each in as many rows as it needs (a long one ran off the screen): [{t, line1: is it the first line's}] */
function dockRows(ctx, d, room, size) {
	const L = [], put = (q, one) => { if (!q) return; if (root.RiftSectors) q = root.RiftSectors.show(q); ctx.font = (one ? '600' : '500') + ' ' + size + 'px ' + SANS; const w = wrapText(q, room, x => ctx.measureText(x).width); (w.length ? w : ['']).forEach(t => L.push({t, one})) };
	put(d.line1, true); put(d.line2, false); return L;
}
/* (cruise plan, Part 8) a first-time hint: its title, what does more of it, and its text in lines, under the messages. Where
   it is on the screen: RiftHUD.hintAt (a tap there puts it away) */
let hintLines = null;   /* (its lines, measured once) */
function hint(ctx, x, y, w, Q, small) {
	const size = small ? 12 : 13, lh = size + 5; ctx.font = '500 ' + size + 'px ' + SANS; const key = size + ':' + w + ':' + Q.text; if (!hintLines || hintLines.key != key) hintLines = {key, L: wrapText(Q.text, w - 24, q => ctx.measureText(q).width)}; const L = hintLines.L, hh = 34 + L.length * lh + 6;
	ctx.save(); ctx.globalAlpha = Math.max(0, Q.fade); ctx.fillStyle = small ? '#060c18' : 'rgba(6,12,24,0.94)'; ctx.fillRect(x, y, w, hh); ctx.fillStyle = C.cyan; ctx.fillRect(x, y, 3, hh);
	text(ctx, Q.title, x + 12, y + 20, {size: size + 1, weight: 700, col: C.cyan}); text(ctx, Q.more, x + w - 10, y + 19, {size: 11, col: C.muted, align: 'right'});
	L.forEach((q, i) => text(ctx, q, x + 12, y + 30 + size + i * lh, {size, col: C.text})); ctx.restore(); return {x, y, w, h: hh, lines: L};
}
/* the console on a phone: each message wrapped to the box, the newest kept when they don't all fit */
function phoneMsgs(ctx, msgs, x, y, w, hMax, t, MT) {
	ctx.font = '500 11px ' + MONO;
	const lines = [];
	const pre = ctx.measureText('> ').width, wide = q => ctx.measureText(q).width;
	for (const m of msgs) wrapText(m.text, w - 16 - pre, wide).forEach((q, i) => lines.push({s: (i ? '  ' : '> ') + q, m}));   /* (Part 8 of the cruise plan: Chinese and Japanese too, which have no spaces) */
	const n = Math.max(1, Math.floor((hMax - 8) / 15)), show = lines.slice(-n);
	ctx.fillStyle = 'rgba(3,6,12,0.8)'; ctx.fillRect(x, y, w, 8 + show.length * 15);
	ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, hMax); ctx.clip();
	show.forEach((l, i) => { ctx.globalAlpha = Math.min(1, (MT - (t - l.m.t)) / 1.5); text(ctx, l.s, x + 8, y + 16 + i * 15, {mono: true, size: 11, col: pal(l.m.col) || C.green}) });
	ctx.restore(); ctx.globalAlpha = 1;
}
/* (0.9.101) the flight panel's row of states, fitted to the room it has: chips [text, colour, fuel cells or null, a short
   text or null, how soon it may be left out (0 or absent: never; the higher go first)]. Tried in turn until the row fits:
   whole at 11 px, then 10; then with as few short texts as will do, the longest savings first, at 11 or 10 px (whichever
   keeps more whole words, the larger on a tie), then at 9; then the ones that may go, the least needed first; and if even
   that is too wide, 8 px and the row's end left off. measure(text, size) gives a text's width. Returns {size, pad, gap,
   seg, short: how many were shortened, items: [{s, col, cells, segs, w}], width} */
function fitChips(chips, room, measure) {
	const lay = (list, size, short) => { const pad = size + 1, gap = size >= 11 ? 6 : 4, seg = size >= 10 ? 4 : 3; let width = 0;
		const items = list.map((c, i) => { const [t, col, cells, sh] = c, s = short.has(c) && sh ? sh : t, segs = cells ? Math.min(10, Math.max(1, Math.ceil(cells.cap))) : 0, w = measure(s, size) + pad + (segs ? segs * seg + 3 : 0); width += w + gap; return {s, col, cells, segs, w} });
		return {size, pad, gap, seg, short: short.size, items, width: Math.max(0, width - gap)} };
	/* the fewest short texts that fit at this size (null: not even all of them) */
	const least = (list, size) => { const short = new Set(), by = list.filter(c => c[3]).sort((a, b) => (measure(b[0], size) - measure(b[3], size)) - (measure(a[0], size) - measure(a[3], size)));
		for (let i = 0; ; i++) { const L = lay(list, size, short); if (L.width <= room) return L; if (i >= by.length) return null; short.add(by[i]) } };
	const two = [11, 10].map(z => least(chips, z)).filter(Boolean).sort((a, b) => a.short - b.short || b.size - a.size)[0];
	if (two) return two;
	let list = chips.slice(), L = least(list, 9); if (L) return L;
	for (const d of [...new Set(chips.map(c => c[4] || 0).filter(d => d > 0))].sort((a, b) => b - a)) { list = list.filter(c => (c[4] || 0) != d); L = least(list, 9); if (L) return L }
	for (;;) { L = lay(list, 8, new Set(list)); if (L.width <= room || list.length <= 1) return L; list = list.slice(0, -1) }
}
function draw(ctx, W, H, h, t) {
	ctx.save();
	const cx = W / 2, cy = H / 2, small = W < 700;
	/* ---- vision under g: the edges darken; black when out ---- */
	if (h.vision && h.vision.dark > 0) {
		if (!h.vision.conscious) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); text(ctx, TT('PILOT UNCONSCIOUS · CONTROLS LOCKED'), cx, cy, {mono: true, col: '#3a4660', align: 'center', size: 13}); ctx.restore(); return }
		const d = h.vision.dark, g = ctx.createRadialGradient(cx, cy, Math.max(W, H) * 0.62 * (1 - d), cx, cy, Math.max(W, H) * (0.78 - 0.35 * d));
		g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + Math.min(1, 0.55 + d) + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
	}
	/* ---- the paths of what is known here (play.js orbitsNow: [{lines: [[[x, y], ...]], kind}]): thin, under everything else; a moon's
	   fainter, a starport's dashed ---- */
	if (h.orbits) { ctx.save(); ctx.lineWidth = 1; ctx.lineJoin = 'round';
		for (const ob of h.orbits) { ctx.strokeStyle = ob.kind == 'port' ? '#8fd0ff' : ob.kind == 'star' ? '#f2d36a' : '#7fd1a8'; ctx.globalAlpha = ob.kind == 'moon' ? 0.22 : ob.kind == 'port' ? 0.4 : 0.34; ctx.setLineDash(ob.kind == 'port' ? [6, 5] : []);
			ctx.beginPath(); for (const L of ob.lines) { ctx.moveTo(L[0][0], L[0][1]); for (let i = 1; i < L.length; i++) ctx.lineTo(L[i][0], L[i][1]) } ctx.stroke() }
		ctx.restore() }
	/* ---- hit: the edges flash red ---- */
	if (h.hitAge != null && h.hitAge < 0.35) {
		const a = (1 - h.hitAge / 0.35) * (h.reduceFlash ? 0.18 : 0.45), g = ctx.createRadialGradient(cx, cy, Math.min(W, H) * 0.35, cx, cy, Math.max(W, H) * 0.75);
		g.addColorStop(0, 'rgba(229,72,77,0)'); g.addColorStop(1, 'rgba(229,72,77,' + a.toFixed(3) + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
	}
	/* ---- a jump: the drive's tunnel, streaks racing out from the centre ---- */
	if (h.witch != null) {
		const k = h.witch;
		ctx.fillStyle = 'rgba(2,4,10,' + (0.55 + 0.4 * Math.sin(Math.PI * k)).toFixed(2) + ')'; ctx.fillRect(0, 0, W, H);
		const R = Math.hypot(W, H) / 2;
		for (let i = 0; i < (h.reduceMotion ? 0 : 140); i++) {
			const a = i * 2.39996, ph = (t * (1.2 + (i % 7) * 0.15) + i * 0.137) % 1, r0 = R * Math.pow(ph, 2.2), r1 = r0 + R * 0.08 * (0.5 + ph) * (0.6 + Math.sin(Math.PI * k));
			ctx.strokeStyle = 'rgba(' + (150 + (i % 3) * 40) + ',' + (200 + (i % 2) * 30) + ',255,' + (0.25 + 0.6 * ph).toFixed(2) + ')'; ctx.lineWidth = 1 + 1.5 * ph;
			ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke();
		}
		if (h.witchTo) text(ctx, TT('HYPERSPACE') + ' · ' + h.witchTo.toUpperCase(), cx, H - 40, {mono: true, align: 'center', size: 13, col: C.cyan, weight: 600});
		ctx.restore(); return;
	}
	/* ---- the reticle (0.5.3: where the nose points, while looking round by touch) ---- */
	const nose = h.nose;
	if ((!nose || nose.on) && !h.helm) { ctx.save(); if (nose) ctx.translate(nose.x - cx, nose.y - cy);   /* (a big ship is not aimed: no reticle) */
	ctx.strokeStyle = 'rgba(108,201,232,0.75)'; ctx.lineWidth = 1.4;
	ctx.beginPath(); ctx.arc(cx, cy, 16, 0, 7); ctx.moveTo(cx - 30, cy); ctx.lineTo(cx - 22, cy); ctx.moveTo(cx + 22, cy); ctx.lineTo(cx + 30, cy); ctx.moveTo(cx, cy - 30); ctx.lineTo(cx, cy - 22); ctx.moveTo(cx, cy + 22); ctx.lineTo(cx, cy + 30); ctx.stroke();
	ctx.restore() }
	/* (0.7.8) mouse flight with the mouse locked: where the virtual pointer is (the stick), a small mark, and a faint
	   line to it from the reticle once it's off the centre enough to steer */
	if (h.mstick) { const m = h.mstick, dx = m.x - cx, dy = m.y - cy, d = Math.hypot(dx, dy); ctx.save(); ctx.strokeStyle = 'rgba(108,201,232,0.55)'; ctx.fillStyle = 'rgba(108,201,232,0.8)'; ctx.lineWidth = 1;
		if (d > 30) { ctx.beginPath(); ctx.moveTo(cx + dx / d * 30, cy + dy / d * 30); ctx.lineTo(m.x - dx / d * 5, m.y - dy / d * 5); ctx.stroke() }
		ctx.beginPath(); ctx.arc(m.x, m.y, 3.5, 0, 7); ctx.fill(); ctx.restore() }
	/* the velocity marker: where the ship is going, relative to the nearby frame */
	if (h.prograde && h.speed > 2) {
		const p = h.prograde;
		if (p.on) { ctx.strokeStyle = C.green; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, 7); ctx.moveTo(p.x - 13, p.y); ctx.lineTo(p.x - 7, p.y); ctx.moveTo(p.x + 7, p.y); ctx.lineTo(p.x + 13, p.y); ctx.moveTo(p.x, p.y - 7); ctx.lineTo(p.x, p.y - 12); ctx.stroke() }
	}
	/* ---- the target ---- */
	if (h.target) {
		const T = h.target;
		if (T.on) {
			/* (0.9.83) an identified ship has its three arrows in place of the brackets, in its own colour */
			const arr = T.arrows && T.arrows.length == 3, s = Math.max(14, Math.min(120, T.size)), tc = arr && STANCE[T.stance] ? C[STANCE[T.stance]] : T.hostile ? C.red : C.amber; ctx.strokeStyle = tc; ctx.lineWidth = 1.6; ctx.beginPath();
			if (!arr) for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.moveTo(T.x + sx * s, T.y + sy * (s - 7)); ctx.lineTo(T.x + sx * s, T.y + sy * s); ctx.lineTo(T.x + sx * (s - 7), T.y + sy * s) }
			ctx.stroke(); if (arr) marks(ctx, T); text(ctx, T.name, T.x + s + 6, T.y - 2, {col: tc, size: 12, weight: 600});
			/* (0.8.2) the sub-target: a small diamond where it sits */
			if (T.sub && T.sub.on) { const d = 5; ctx.strokeStyle = C.cyan; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(T.sub.x, T.sub.y - d); ctx.lineTo(T.sub.x + d, T.sub.y); ctx.lineTo(T.sub.x, T.sub.y + d); ctx.lineTo(T.sub.x - d, T.sub.y); ctx.closePath(); ctx.stroke() }
			/* missile lock: a ring closing in; solid when locked */
			if (T.lock > 0) { ctx.strokeStyle = T.locked ? C.red : 'rgba(229,72,77,0.6)'; ctx.lineWidth = T.locked ? 2.4 : 1.4; ctx.beginPath(); ctx.arc(T.x, T.y, s + 10 + (1 - T.lock) * 40, 0, 7); ctx.stroke(); if (T.locked) text(ctx, TT('LOCK'), T.x, T.y + s + 24, {mono: true, size: 11, weight: 700, col: C.red, align: 'center'}) } text(ctx, fmtDist(T.dist), T.x + s + 6, T.y + 13, {col: C.text, size: 12, mono: true});
		} else {
			/* an arrow at the edge, pointing the way to turn */
			const a = Math.atan2(T.dy, T.dx), r = Math.min(W, H) * 0.42, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
			ctx.fillStyle = T.hostile ? C.red : C.amber; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); ctx.lineTo(x + Math.cos(a + 2.5) * 10, y + Math.sin(a + 2.5) * 10); ctx.lineTo(x + Math.cos(a - 2.5) * 10, y + Math.sin(a - 2.5) * 10); ctx.closePath(); ctx.fill();
		}
	}
	/* the navigation target, where the card shows an instance target: a small cyan diamond and its name */
	/* (0.9.83) the passive scan: the targeting circle round the reticle, and how far the scan has come */
	if (h.target && h.target.ident) {
		const I = h.target.ident;
		ctx.strokeStyle = I.held ? 'rgba(108,201,232,0.55)' : 'rgba(159,176,204,0.35)'; ctx.lineWidth = 1; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.arc(cx, cy, I.r, 0, 7); ctx.stroke(); ctx.setLineDash([]);
		if (I.p > 0) { ctx.strokeStyle = C.cyan; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, I.r, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * Math.min(1, I.p)); ctx.stroke() }
	}
	if (h.navMark && h.navMark.on) {
		const N = h.navMark; ctx.strokeStyle = C.cyan; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(N.x, N.y - 8); ctx.lineTo(N.x + 8, N.y); ctx.lineTo(N.x, N.y + 8); ctx.lineTo(N.x - 8, N.y); ctx.closePath(); ctx.stroke();
		text(ctx, N.name + ' · ' + fmtDist(N.dist), N.x + 12, N.y + 4, {col: C.cyan, size: 11});
	}
	/* (0.3.6) the system the next jump goes to: an open reticle round its star (four arcs), green once the nose is
	   within the jump's tolerance; off screen, a cyan arrow at the edge */
	if (h.system) {
		const Y = h.system, col = Y.aligned ? C.green : C.cyan;
		if (Y.on) {
			const r = 18; ctx.strokeStyle = col; ctx.lineWidth = 1.6;
			for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(Y.x, Y.y, r, i * Math.PI / 2 + 0.3, (i + 1) * Math.PI / 2 - 0.3); ctx.stroke() }
			text(ctx, Y.name + ' · ' + Y.note, Y.x + r + 8, Y.y + 4, {col, size: 11, weight: 600});
		} else {
			const a = Math.atan2(Y.dy, Y.dx), rr = Math.min(W, H) * 0.38, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
			ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.moveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); ctx.lineTo(x + Math.cos(a) * 17, y + Math.sin(a) * 17); ctx.stroke();
		}
	}
	/* fixed guns' points of aim: where to put the crosshair so the shots meet the target (S and F: the slower and the
	   faster shot, when there are two) */
	if (h.target && h.target.leads) for (const L of h.target.leads) { if (!L.on) continue; ctx.strokeStyle = C.red; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(L.x, L.y - 6); ctx.lineTo(L.x + 6, L.y); ctx.lineTo(L.x, L.y + 6); ctx.lineTo(L.x - 6, L.y); ctx.closePath(); ctx.stroke(); if (L.label) text(ctx, L.label, L.x + 9, L.y + 4, {mono: true, size: 10, weight: 700, col: C.red}) }
	/* gimballed guns: their circle round the crosshair, and, when a target is in it, the point they're tracking */
	if (h.gimbal && h.gimbal.r && !h.helm) { ctx.strokeStyle = 'rgba(108,201,232,0.28)'; ctx.lineWidth = 1; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.arc(cx, cy, h.gimbal.r, 0, 7); ctx.stroke(); ctx.setLineDash([]) }
	if (h.target && h.target.track) { const P = h.target.track; ctx.strokeStyle = C.cyan; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(P.x, P.y, 9, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(P.x, P.y, 2.5, 0, 7); ctx.fillStyle = C.cyan; ctx.fill() }
	/* the mass driver's charge: an arc under the crosshair, filling; red once it's held past full (it heats) */
	if (h.gimbal && h.gimbal.charge > 0) { const k = Math.min(1, h.gimbal.charge), over = h.gimbal.charge > 1; ctx.strokeStyle = over ? C.red : C.amber; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 30, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * k)); ctx.stroke() }
	/* ---- the panels, at the HUD's size (Settings); the markers above stay where they point ---- */
	/* (what follows is where things are on the screen: outside the HUD size's scale below, which moves what it draws) */
	if (h.thrown != null) text(ctx, TT('NO CONTROL') + ' · ' + Math.ceil(h.thrown), cx, cy + 74, {mono: true, size: 14, weight: 600, align: 'center', col: C.red});   /* (0.9.90) */
	if (h.contest) contest(ctx, W, H, h.contest, t, h.reduceFlash);
	/* ---- (0.9.89) the cruisebreaker's three lights by its target: in range, in line of sight, slow enough ---- */
	if (h.target && h.target.cb && h.target.on) {
		const B = h.target.cb, x = h.target.x, y = h.target.y + Math.max(26, Math.min(60, (h.target.size || 0) + 14)), L = [[TT('RANGE'), B.range], [TT('LINE'), B.los], [TT('RATE') + ' ' + B.share.toFixed(2) + '/' + B.ratio.toFixed(2), B.speed]];
		ctx.font = '600 10px ' + MONO; const wd = L.map(([q]) => ctx.measureText(q).width + 18), W0 = wd.reduce((a, b) => a + b, 0) + 16; let q = x - W0 / 2;
		L.forEach(([name, on], i) => { ctx.beginPath(); ctx.arc(q + 5, y, 4, 0, 7); if (on) { ctx.fillStyle = B.all ? C.green : C.amber; ctx.fill() } else { ctx.strokeStyle = C.muted; ctx.lineWidth = 1.2; ctx.stroke() } text(ctx, name, q + 13, y + 4, {mono: true, size: 10, weight: 600, col: on ? (B.all ? C.green : C.amber) : C.muted}); q += wd[i] + 8 });
		if (B.note) text(ctx, B.note, x, y + 20, {size: 12, weight: 600, align: 'center', col: B.all ? C.green : C.amber});
	}
	/* ---- (0.9.87) the other ships in cruise: a small mark in its colour, its name and its speed ---- */
	for (const m of h.cruisers || []) if (m.on) {
		const col = C[STANCE[m.stance]] || C.amber; ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(m.x - 9, m.y + 17); ctx.lineTo(m.x, m.y + 11); ctx.lineTo(m.x + 9, m.y + 17); ctx.stroke();
		text(ctx, m.name + ' · ' + fmtSpeed(m.v), m.x, m.y + 31, {mono: true, size: 10, col, align: 'center'});
	}
	/* ---- (0.9.92) low wakes, where ships you had targeted left cruise: two open arcs, the name and the time left ---- */
	for (const m of h.wakes || []) if (m.on) {
		ctx.save(); ctx.globalAlpha = 0.25 + 0.75 * m.fade; ctx.strokeStyle = C.cyan; ctx.lineWidth = 1.4;
		/* (0.9.99) a high wake, where a ship jumped to another system: a shaft going up from a ring */
		if (m.high) { ctx.beginPath(); ctx.arc(m.x, m.y + 5, 5, 0, 7); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x, m.y - 13); ctx.moveTo(m.x - 4, m.y - 9); ctx.lineTo(m.x, m.y - 13); ctx.lineTo(m.x + 4, m.y - 9); ctx.stroke() }
		else for (const [r, g] of [[6, 0.5], [11, 0.75]]) for (const a of [0, Math.PI]) { ctx.beginPath(); ctx.arc(m.x, m.y, r, a + g, a + Math.PI - g); ctx.stroke() }
		if (m.name) text(ctx, m.name, m.x, m.y + 27, {mono: true, size: 10, col: C.cyan, align: 'center'});
		ctx.restore();
	}
	const W0 = W, H0 = H, k0 = OPT.size || 1; ctx.save(); ctx.scale(k0, k0); W = W / k0; H = H / k0;
	/* (0.5.3) a phone (the touch controls up on a small screen): each panel in its place round the controls (touch.js's
	   places, in screen px); otherwise, with the touch controls up, the panels stand above them */
	const Tch = root.RiftTouch, phone = !!(Tch && h.touch && h.touchUI && (W0 < 700 || H0 < 500));
	if (phone && h.contest) h = Object.assign({}, h, {scanner: null, combat: null, target: null, system: null});   /* (cruise plan, Part 8: on a phone the contest's meter has the top of the screen, and nothing over it) */
	const cxk = W / 2, small2 = W < 700 || phone;
	const lift = side => h.touchUI && h.touchUI.top ? (h.touchUI.top[side] - 8) / k0 : H - 16;
	/* (the target card is so much taller; on a phone, where the room for it is small, the rows are smaller first, and three fit) */
	let DR = h.target && h.target.dock ? dockRows(ctx, h.target.dock, phone ? h.target.wire ? 218 : 186 : (small2 ? 210 : 280) - 24, 12) : [], dStep = 18, dSize = 12, more = 0;
	if (DR.length > 2) { if (phone) { dSize = 10; dStep = 12; DR = dockRows(ctx, h.target.dock, h.target.wire ? 218 : 186, dSize); more = Math.max(0, DR.length - 3) * dStep } else { dStep = 16; more = (DR.length - 2) * dStep } }
	const PL = phone ? phonePlaces(W0, H0, h, k0, more) : null, at = r => r && {x: r.x / k0, y: r.y / k0, w: r.w / k0, h: r.h / k0};
	/* sound captions, above the scanner */
	if (h.captions && h.captions.length) { const cy2 = PL ? at(PL.flight).y - 12 - (h.assault ? 38 : 0) : H - (h.touch ? H - lift('all') + 150 : 150); h.captions.slice(-3).forEach((c, i, a) => { const yy = cy2 - (a.length - 1 - i) * 22; ctx.font = '600 13px ' + SANS; const w = ctx.measureText('[ ' + c.text + ' ]').width + 16; ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(cxk - w / 2, yy - 15, w, 20); text(ctx, '[ ' + c.text + ' ]', cxk, yy, {align: 'center', size: 13, weight: 600, col: '#ffffff'}) }) }
	if (h.fps != null) text(ctx, Math.round(h.fps) + ' FPS' + (h.fpsSlow != null ? ' · 1% ' + Math.round(h.fpsSlow) + ' MS' : ''), W - 16, 14, {mono: true, size: 10, col: C.muted, align: 'right'});
	/* ---- bottom centre: the scanner ---- */
	if (h.scanner && (!PL || PL.scanner)) {
		const sc = h.scanner, rw = PL ? SCAN_PHONE[0] : small2 ? 110 : 150, rh = PL ? SCAN_PHONE[1] : small2 ? 38 : 50, sx = PL ? at(PL.scanner).x + rw : cxk, sy = PL ? at(PL.scanner).y + rh : H - rh - (h.touch ? H - lift('all') + 12 : 26), R = sc.range;
		ctx.fillStyle = 'rgba(8,14,26,0.6)'; ctx.beginPath(); ctx.ellipse(sx, sy, rw, rh, 0, 0, 7); ctx.fill();
		ctx.strokeStyle = 'rgba(108,201,232,0.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(sx, sy, rw, rh, 0, 0, 7); ctx.ellipse(sx, sy, rw / 2, rh / 2, 0, 0, 7); ctx.moveTo(sx - rw, sy); ctx.lineTo(sx + rw, sy); ctx.moveTo(sx, sy - rh); ctx.lineTo(sx, sy + rh); ctx.stroke();
		for (const b of sc.blips) {
			const k = Math.hypot(b.x, b.z) / R; if (k > 1) continue;
			const px = sx + b.x / R * rw, py = sy - b.z / R * rh, top = py - Math.max(-rh, Math.min(rh, b.y / R * rh * 1.6));
			ctx.strokeStyle = ctx.fillStyle = pal(b.col); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, top); ctx.stroke();
			ctx.fillRect(px - (b.big ? 4 : 2.5), top - (b.big ? 2 : 1.5), b.big ? 8 : 5, b.big ? 4 : 3);
			if (b.target) { ctx.strokeRect(px - 6, top - 5, 12, 10) }
		}
		text(ctx, R >= 1e6 ? fmtDist(R) : (R / 1000) + ' km', sx + rw - 4, sy + rh + 12, {mono: true, size: 10, col: C.muted, align: 'right'});
	}
	/* ---- bottom left: flight ---- */
	const bw = PL ? at(PL.flight).w : small2 ? 240 : 290, bh = 118, bx = PL ? at(PL.flight).x : 16, by = PL ? at(PL.flight).y : H - bh - (h.touch ? H - lift('left') : 16);
	box(ctx, bx, by, bw, bh);
	/* (0.9.112) where the last lines of chat go (play.js places them, in screen px): over the combat panel, or a phone's own place */
	RiftHUD.chatAt = PL ? PL.chat || null : {x: bx * k0, bottom: H0 - (by - 92) * k0, w: Math.max(bw, 300) * k0, h: Math.max(60, (by - 92) * k0 - 110)};
	if (h.combat) {
		ctx.save(); if (PL && PL.combat) ctx.translate(at(PL.combat).x - bx, at(PL.combat).y - (by - 84));   /* (a phone: in its own place) */
		const k = h.combat, py = by - 84;
		box(ctx, bx, py, bw, 78);
		const rows = [[TT('SHLD'), k.shield, C.cyan], [TT('HULL'), k.hull, k.hull < 0.3 ? C.red : k.hull < 0.6 ? C.amber : C.green], [TT('HEAT'), k.heat, k.hot ? C.red : k.heat > 0.75 ? C.amber : '#c9a46a']];
		rows.forEach(([l, v, col], i) => { const yy = py + 10 + i * 16; text(ctx, l, bx + 10, yy + 8, {mono: true, size: 10, col: C.muted}); bar(ctx, bx + 72, yy, bw - 172, 8, v, col) });
		if (k.hot) text(ctx, TT('OVERHEAT'), bx + bw - 92, py + 34, {mono: true, size: 10, weight: 700, col: C.red});
		const inv = [k.ammo != null ? 'RND ' + k.ammo : null, k.missileMax ? 'MSL ' + k.missiles : null, 'FLR ' + k.flares].filter(Boolean);
		inv.forEach((t2, i) => text(ctx, t2, bx + bw - 10, py + 18 + i * 16, {mono: true, size: 10, col: C.muted, align: 'right'}));
		/* the status line: the hatch, an incoming missile */
		const sts = [];
		if (h.sweep) sts.push([TT('SWEEP') + ' ' + Math.round(h.sweep * 100) + '%', C.cyan]);
		if (h.longSweep) sts.push([TT('LONG SWEEP') + ' ' + Math.round(h.longSweep * 100) + '%', C.cyan]);   /* (0.9.13) */
		if (h.gscan) sts.push([TT('GROUND SCAN') + ' ' + Math.round(h.gscan * 100) + '%', '#c9a46a']);
		if (h.loose) sts.push([TT('LOOSE GROUND'), C.red]);   /* (L4.4) over it, low */
		if (h.hatch) sts.push([TT(h.hatch == 'jammed' ? 'HATCH JAMMED · SPILLING' : 'HATCH OPEN · SCOOPING'), h.hatch == 'jammed' ? C.red : C.cyan]);
		if (h.incoming) sts.push([TT('MISSILE INBOUND'), C.red]);
		/* below a world's Kármán line: its pull, and the height above its surface */
		if (h.well) sts.push([TT('GRAVITY') + ' ' + h.well.g.toFixed(2) + ' g · ' + TT('UP') + ' ' + fmtDist(Math.max(0, h.well.alt)), C.amber]);
		if (h.refinery) sts.push([TT('REFINERY') + ' ' + h.refinery, '#c9a46a']);
		if (h.refineFuel) sts.push([TT('REFINERY · FUEL MODE'), '#c9a46a']);   /* (0.9.1) */
		if (h.scooping) sts.push([TT('SCOOPING HYDROGEN') + ' +' + h.scooping.toFixed(2) + '/s', C.cyan]);
		if (!k.armed && !sts.length) sts.push([TT('UNARMED'), C.muted]);
		let sx2 = bx + 10; for (const [t2, col] of sts) { text(ctx, t2, sx2, py + 68, {mono: true, size: 10, weight: 700, col}); ctx.font = '700 10px ' + MONO; sx2 += ctx.measureText(t2).width + 14 }
		ctx.restore();
	}
	const sf = h.surface;
	if (sf) surfacePanel(ctx, bx, by, bw, bh, sf);   /* below 30 km over a world: altitude, vertical and ground speed, the horizon */
	else {
		text(ctx, TT(h.cruise ? 'CRUISE' : 'SPEED'), bx + 12, by + 22, {col: C.muted, size: 11, mono: true});
		text(ctx, fmtSpeed(h.speed), bx + 12, by + 50, {size: 26, weight: 600, mono: true, col: h.cruise ? C.cyan : C.text});
	}
	/* throttle bar: FA on, a set speed (reverse below the line); FA off, thrust */
	const tx = bx + bw - 30, ty = by + 12, tH = bh - 24;
	ctx.fillStyle = '#132038'; ctx.fillRect(tx, ty, 12, tH);
	const zero = ty + tH * (1 / 1.3), thr = Math.max(-0.3, Math.min(1, h.throttle || 0));
	ctx.fillStyle = h.cruise ? C.cyan : C.amber; if (thr >= 0) ctx.fillRect(tx, zero - thr * (zero - ty), 12, thr * (zero - ty)); else ctx.fillRect(tx, zero, 12, (-thr / 0.3) * (ty + tH - zero));
	ctx.fillStyle = C.muted; ctx.fillRect(tx - 4, zero, 20, 1);
	const chips = [[TT(h.mode == 'analysis' ? 'ANALYSIS' : 'COMBAT'), h.mode == 'analysis' ? C.cyan : C.amber, null, TT(h.mode == 'analysis' ? 'ANL' : 'CBT')], [TT(h.fa ? 'FA ON' : 'FA OFF'), h.fa ? C.cyan : C.amber]];
	if (h.landed) chips.push([TT('LANDED'), C.green]); else if (h.gear) chips.push([TT('GEAR DOWN'), C.amber, null, TT('GEAR')]);
	if (h.lights) chips.push([TT('LIGHTS'), C.text, null, TT('LT'), 1]);
	if (h.nv) chips.push([TT('NV'), C.green, null, null, 1]);
	if (h.cloak) chips.push(h.cloak == 'on' ? [TT('CLOAKED'), '#b9a4ff'] : [TT('SHOWN') + ' ' + h.cloak, C.amber]);   /* (0.5.9: the cloaking field; shown for a few seconds after firing or a hit) */
	if (h.lowProfile) chips.push([TT('LOW PROFILE'), C.green, null, TT('LOW')]);   /* (0.9.87: hidden from faster ships; in the CRUISE chip's place, or the row runs past the panel) */
	else if (h.cruise) chips.push([TT('CRUISE'), C.cyan]); else if (h.charging) chips.push([TT('CHARGING') + ' ' + Math.ceil(h.charging) + slowed(h), C.cyan, null, TT('CHG') + ' ' + Math.ceil(h.charging) + slowed(h)]); else if (h.massLocked) chips.push([TT('MASS LOCKED'), C.muted, null, TT('M-LOCK'), 2]);
	if (h.jumpCharge) chips.push([TT('JUMP') + ' ' + Math.ceil(h.jumpCharge) + slowed(h), C.cyan]);
	if (h.ap) chips.push([h.ap, C.cyan, null, TT('AP')]);
	if (h.reboot) chips.push([TT('REBOOTING') + ' ' + Math.ceil(h.reboot), C.amber, null, TT('RBT') + ' ' + Math.ceil(h.reboot)]);
	if (h.o2) chips.push([h.o2.text, h.o2.low ? C.red : C.amber]);
	/* (0.9.1) fuel in cells: the figure, and the tanks drawn as their cells (up to 10 marks, each a share when there are more) */
	if (h.fuelU != null && h.cells) chips.push([TT('FUEL') + ' ' + (Math.round(h.fuelU * 10) / 10) + '/' + h.cells, h.scooping ? C.cyan : h.fuelU < Math.min(h.cells * 0.25, h.cells - 0.5) ? C.amber : C.muted, {u: h.fuelU, cap: h.cells}, (Math.round(h.fuelU * 10) / 10) + '/' + h.cells]);
	else if (h.fuel != null) chips.push([TT('FUEL') + ' ' + Math.round(h.fuel * 100) + '%', h.fuel < 0.25 ? C.amber : C.muted]);
	if (h.gFelt != null) chips.push([h.gFelt.toFixed(1) + ' g', h.gFelt > 4 ? C.amber : C.muted, null, null, 3]);
	/* (0.9.101; the owner, 2026-12-23: "The stats in the bottom left need to fit neatly inside of the box. Currently they will
	   stretch off of the box and end up behind the target display") the row is fitted to the panel, short of its throttle bar:
	   smaller type first, then short names, then the least needed left out (fitChips) */
	const fitted = fitChips(chips, tx - 8 - (bx + 12), (t, size) => { ctx.font = '600 ' + size + 'px ' + MONO; return ctx.measureText(t).width });
	let chx = bx + 12;
	for (const {s, col, cells, w, segs} of fitted.items) { ctx.strokeStyle = col; ctx.strokeRect(chx + 0.5, by + 72.5, w, 20);
		if (segs) { const per = cells.cap / segs, x0 = chx + w - segs * fitted.seg - 3; for (let i = 0; i < segs; i++) { const f = Math.max(0, Math.min(1, (cells.u - i * per) / per)); ctx.globalAlpha = 0.3; ctx.fillStyle = col; ctx.fillRect(x0 + i * fitted.seg, by + 77, fitted.seg - 1, 10); ctx.globalAlpha = 1; if (f > 0) ctx.fillRect(x0 + i * fitted.seg, by + 87 - 10 * f, fitted.seg - 1, 10 * f) } }   /* (0.9.1: the cells) */
		text(ctx, s, chx + fitted.pad / 2, by + 86 - (11 - fitted.size) / 2, {mono: true, size: fitted.size, col, weight: 600}); chx += w + fitted.gap }
	h.chipRow = {x0: bx + 12, x1: chx - fitted.gap, max: tx - 8, n: fitted.items.length, of: chips.length, size: fitted.size};   /* (for the tests) */
	if (sf) text(ctx, TT('GND') + ' ' + fmtSpeed(sf.vh) + (h.fa ? ' · ' + TT('Set') + ' ' + fmtSpeed(Math.max(0, thr) * h.vmax) : ''), bx + 12, by + 110, {size: 11, col: C.muted});
	else if (h.nextLeg) text(ctx, h.nextLeg, bx + 12, by + 110, {size: 11, col: C.cyan, weight: 600});
	else text(ctx, h.sphereNote ? h.sphereNote : h.fa ? TT('Set') + ' ' + fmtSpeed(Math.max(0, thr) * h.vmax) : (h.thrustNote || TT('Thrust') + ' ' + Math.round(thr * 100) + '%'), bx + 12, by + 110, {size: 11, col: C.muted});
	/* ---- (0.9.82) bottom left, beside the flight panel and the scanner: the target display, the navigation target's
	   line above it. Where the scanner leaves no room beside the panel, it stands above the panels instead. On a
	   phone it is inside the target's own box (below). ---- */
	if (h.target && h.target.wire && !PL) {
		const R0 = small2 ? 38 : 50, pad = R0 + 16, sLeft = h.scanner ? cxk - (small2 ? 110 : 150) - 8 : W;
		let sxc = bx + bw + 12 + pad, syc = by + bh - R0 - 14;
		if (sxc + pad > sLeft) { sxc = bx + pad; syc = by - (h.combat ? 84 : 0) - 12 - R0 - 14; if (RiftHUD.chatAt) { const y = syc - R0 - 34; RiftHUD.chatAt.over = {bottom: H0 - y * k0, h: Math.max(44, y * k0 - 100)} } }   /* (0.9.112: the last lines of chat go over it) */
		scope(ctx, sxc, syc, R0, h.target, h.navMark || (h.target.nav ? {name: h.target.name, dist: h.target.dist} : null));
		h.target.scopeAt = {x: sxc, y: syc, r: R0};
	}
	/* ---- bottom right: target ---- */
	if (h.target) {
		const T = h.target, w = PL ? at(PL.target).w : small2 ? 210 : 280, th = (T.land ? 138 : 118) + more, x = PL ? at(PL.target).x : W - w - 16, y = PL ? at(PL.target).y : H - th - (h.touch ? H - lift('right') : 16);
		box(ctx, x, y, w, th);
		if (T.manifest && !PL) T.manifestAt = {x, w, h: manifest(ctx, x, y - 8, w, T.manifest, H < 640 ? 4 : 7), y: y - 8};   /* (0.9.83; a phone has the one line below) */
		const inBox = !!(PL && T.wire), xr = x + w - 12 - (inBox ? 92 : 0);   /* (0.9.82: a phone's target display, in the box's right end) */
		if (inBox) { scope(ctx, x + w - 46, y + 66, 30, T, null); T.scopeAt = {x: x + w - 46, y: y + 66, r: 30} }
		if (T.land) text(ctx, T.land.line, x + 12, y + 128 + more, {size: 11, col: T.land.ok ? C.green : C.muted, weight: 600});
		text(ctx, (T.kind + (PL && T.cargoLine ? ' · ' + T.cargoLine : '')).toUpperCase(), x + 12, y + 20, {mono: true, size: 11, col: C.muted});
		text(ctx, T.name, x + 12, y + 42, {size: 16, weight: 600});
		text(ctx, fmtDist(T.dist), x + 12, y + 66, {mono: true, size: 14});
		text(ctx, (T.closing >= 0 ? '▼ ' : '▲ ') + fmtSpeed(Math.abs(T.closing)), xr, y + 66, {mono: true, size: 12, col: C.muted, align: 'right'});
		if (T.sub) text(ctx, T.sub.name + ' ' + Math.round(T.sub.hp * 100) + '%', xr, y + 88, {size: 11, col: T.sub.hp > 0 ? C.cyan : C.red, weight: 600, align: 'right'});   /* (0.8.2: the sub-target) */
		if (T.bars) { text(ctx, T.bars.what, x + 12, y + 88, {size: 11, col: T.hostile ? C.red : C.muted, weight: 600}); if (!(T.wire && T.pool)) { bar(ctx, x + 12, y + 96, w - 24, 6, T.bars.shield, C.cyan); bar(ctx, x + 12, y + 106, w - 24, 6, T.bars.hull, T.bars.hull < 0.3 ? C.red : C.green) } }   /* (0.9.82: the half rings show them) */
		DR.forEach((q, i) => text(ctx, q.t, x + 12, y + (dSize < 12 ? 87 : 90) + i * dStep, {size: dSize, col: q.one ? T.dock.col || C.text : C.muted, weight: q.one ? 600 : 500}));
		if (T.note) text(ctx, T.note, x + 12, y + 108, {size: 12, col: C.muted});   /* (0.9.87) */
	}
	/* ---- the radial menu (held on ~): its functions round a ring, the one pointed at lit ---- */
	if (h.radial && !h.radial.rects) {
		const R0 = Math.min(W, H) * 0.26, n = h.radial.items.length;
		ctx.fillStyle = 'rgba(4,8,16,0.55)'; ctx.beginPath(); ctx.arc(cx, cy, R0 + 70, 0, 7); ctx.fill();
		ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R0 * 0.35, 0, 7); ctx.stroke();
		h.radial.items.forEach((it, k) => {
			const a = k / n * 2 * Math.PI, x = cx + Math.sin(a) * R0, y = cy - Math.cos(a) * R0, sel = k == h.radial.sel, w = 150, hh = 40;
			ctx.fillStyle = sel ? 'rgba(108,201,232,0.28)' : C.panel; ctx.fillRect(x - w / 2, y - hh / 2, w, hh);
			ctx.strokeStyle = sel ? C.cyan : C.line; ctx.lineWidth = sel ? 2 : 1; ctx.strokeRect(x - w / 2 + 0.5, y - hh / 2 + 0.5, w, hh);
			text(ctx, it.name, x, y + 1, {align: 'center', size: 13, weight: sel ? 700 : 500, col: sel ? C.text : C.muted});
			if (it.on != null) text(ctx, TT(it.on ? 'On' : 'Off'), x, y + 15, {align: 'center', size: 10, mono: true, col: it.on ? C.green : C.muted});
		});
		text(ctx, TT('Radial menu'), cx, cy + 4, {align: 'center', size: 12, mono: true, col: C.muted});
	}
	/* ---- top left: alerts, or the console ---- */
	const al = h.alerts || [];
	const lx = PL ? at(PL.msgs).x : 16, ly = PL ? at(PL.msgs).y : 16, lw = PL ? at(PL.msgs).w : small2 ? Math.min(W - 32, 300) : 340;
	let y = ly;
	/* (2026-12-26) the clock: the day and the time, top right (a phone's layout has no room for it: the port's bar has it) */
	if (h.clock && !PL) text(ctx, h.clock, W - 16, 18, {mono: true, size: 11, col: C.muted, align: 'right'});
	if (al.length) {
		box(ctx, lx, y, lw, 120);
		text(ctx, (h.shipName || 'SHIP').toUpperCase() + ' · ' + TT('SIDE PROFILE'), lx + 10, y + 16, {mono: true, size: 10, col: C.muted});
		text(ctx, al.length + ' ' + TT('INOP'), lx + lw - 10, y + 16, {mono: true, size: 10, col: C.muted, align: 'right'});
		ctx.save(); const sc = (lw - 24) / 320; ctx.translate(lx + 12, y + 18); ctx.scale(sc, sc * 0.85);
		ctx.fillStyle = '#0b1424'; ctx.strokeStyle = '#3a4d72'; ctx.lineWidth = 1.4 / sc; ctx.fill(path(PROFILE.hull)); ctx.stroke(path(PROFILE.hull));
		const blink = (Math.floor(t * 2.2) % 2 == 0) || h.reduceFlash || h.reduceMotion;
		for (const z in PROFILE) {
			if (z == 'hull') continue;
			const bad = al.find(a => a.module == z), m = h.modules && h.modules.find(x => x.id == z); if (!m && !bad) continue;
			ctx.lineWidth = 1.2 / sc;
			if (bad) { ctx.fillStyle = bad.color; ctx.strokeStyle = bad.color; ctx.globalAlpha = blink ? 1 : 0.2 }
			else { ctx.fillStyle = m.hp < m.max ? 'rgba(242,163,58,0.2)' : 'rgba(108,201,232,0.14)'; ctx.strokeStyle = m.hp < m.max ? '#c9a46a' : C.cyan; ctx.globalAlpha = 1 }
			for (const d of PROFILE[z]) { ctx.fill(path(d)); ctx.stroke(path(d)) }
		}
		ctx.restore(); ctx.globalAlpha = 1;
		y += 126;
		const ch = 12 + al.length * 26;
		ctx.fillStyle = 'rgba(3,6,12,0.92)'; ctx.fillRect(lx, y, lw, ch); ctx.strokeStyle = C.line; ctx.strokeRect(lx + 0.5, y + 0.5, lw - 1, ch - 1);
		al.forEach((a, i) => { triangle(ctx, lx + 10, y + 8 + i * 26, pal(a.color)); text(ctx, '> ' + a.text.toUpperCase(), lx + 40, y + 24 + i * 26, {mono: true, size: 13, weight: 700, col: pal(a.color)}) });
		y += ch + 8;
	}
	const MT = OPT.msgTime || 8, msgs = OPT.messages > 0 ? (h.messages || []).filter(m => t - m.t < MT).slice(-OPT.messages) : [];
	if (msgs.length && PL) phoneMsgs(ctx, msgs, lx, y, lw, at(PL.msgs).h, t, MT);
	else if (msgs.length) {
		const ch = 10 + msgs.length * 20;
		ctx.fillStyle = 'rgba(3,6,12,0.8)'; ctx.fillRect(lx, y, lw, ch);
		msgs.forEach((m, i) => { ctx.globalAlpha = Math.min(1, (MT - (t - m.t)) / 1.5); text(ctx, '> ' + m.text, lx + 10, y + 20 + i * 20, {mono: true, size: 12, col: pal(m.col) || C.green}) });
		ctx.globalAlpha = 1;
	}
	RiftHUD.hintAt = h.hint ? (r => ({x: r.x * k0, y: r.y * k0, w: r.w * k0, h: r.h * k0, lines: r.lines}))(hint(ctx, lx, PL ? ly : y + 18 + (OPT.messages || 0) * 20, lw, h.hint, !!PL)) : null;
	if (h.assault && PL) assaultStrip(ctx, at(PL.flight).x, at(PL.flight).y - 38, at(PL.flight).w, h.assault);
	else if (h.assault) { const w = small2 ? 230 : 290; assaultPanel(ctx, W - w - 16 - (h.showSystems && h.modules ? 276 : 0), 22, w, h.assault) }   /* (0.9.28) */
	/* ---- left, half-way up: the navigation list, while its key is held (navpick.js) ---- */
	if (h.navPick && root.RiftNavPick) RiftHUD.navPickAt = root.RiftNavPick.draw(ctx, Object.assign({C, text, font: SANS, H, x: 16, w: small2 ? 230 : 330, top: 120, bottom: (PL ? H : by - (h.combat ? 84 : 0)) - 6}, h.navPick)); else RiftHUD.navPickAt = null;
	/* ---- right: the system the next jump goes to (0.3.6): distance, government, superpower, population ---- */
	/* ---- the damage box (play.js dmgLines; damagelog.js): at the upper right, under the clock and whatever panel is there. A line:
	   an arrow (cyan to the right: yours; red to the left: on you), the damage to shields in cyan and to the hull in red, who, and
	   with what; a miss all grey ---- */
	if (h.damage && h.damage.length) {
		const sysH = h.showSystems && h.modules ? 34 + h.modules.length * 26 + 12 : 0, top = PL ? 14 : Math.max(34, 16 + sysH + 8, h.assault ? 134 : 0, (h.below || 0) / k0 + 8);
		const bottom = PL ? top + 4 * 17 : h.system && h.system.rows ? Math.max(top + 17, Math.round(H * 0.3) - 8) : top + 8 * 17, fit = Math.max(1, Math.floor((bottom - top) / 17)), L = h.damage.slice(-fit), grey = '#8a93a6', xr = W - 16;
		ctx.save(); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
		L.forEach((l, i) => {
			const parts = [[l.out ? '→' : '←', l.miss ? grey : l.out ? C.cyan : C.red, 600, true]];
			if (l.miss) parts.push([l.missed, grey, 500, true]); else { if (l.shield) parts.push([l.shield, C.cyan, 600, true]); if (l.hull) parts.push([l.hull, C.red, 600, true]) }
			if (l.who) parts.push([l.who, l.miss ? grey : C.text, 500, false]);
			if (l.with) parts.push(['· ' + l.with + (l.n > 1 ? ' ×' + l.n : ''), l.miss ? grey : C.muted, 500, false]); else if (l.n > 1) parts.push(['×' + l.n, grey, 500, false]);
			const font = p => p[2] + ' 12px ' + (p[3] ? MONO : SANS); let w = 0; const ws = parts.map(p => { ctx.font = font(p); const x = ctx.measureText(p[0]).width; w += x + 6; return x });
			let x = xr - (w - 6); const y = top + 12 + i * 17; ctx.globalAlpha = l.a * 0.55; ctx.fillStyle = 'rgba(8,14,26,0.78)'; ctx.fillRect(x - 6, y - 12, w + 6, 16);
			ctx.globalAlpha = l.a; parts.forEach((p, k) => { ctx.font = font(p); ctx.fillStyle = p[1]; ctx.fillText(p[0], x, y); x += ws[k] + 6 });
		});
		ctx.restore();
	}
	if (h.system && h.system.rows && (!PL || !h.target)) {
		const Y = h.system, w = PL ? at(PL.target).w : small2 ? 200 : 236, x = PL ? at(PL.target).x : W - w - 16, sysH = h.showSystems && h.modules ? 34 + h.modules.length * 26 + 12 : 0, y0 = PL ? at(PL.target).y : Math.max(16 + sysH, h.assault ? 134 : 0, (h.below || 0) / k0 /* (the prologue's panel over it) */, Math.round(H * 0.3)), ph = 40 + Y.rows.length * 20;
		box(ctx, x, y0, w, ph);
		text(ctx, Y.name, x + 12, y0 + 22, {size: 14, weight: 600, col: Y.aligned ? C.green : C.cyan});
		text(ctx, Y.note, x + w - 12, y0 + 22, {mono: true, size: 11, col: Y.aligned ? C.green : C.muted, align: 'right'});
		Y.rows.forEach(([k, v, power], i) => { const yy = y0 + 42 + i * 20; text(ctx, k, x + 12, yy, {mono: true, size: 10, col: C.muted}); text(ctx, v, x + w - 12, yy, {size: 12, align: 'right'});
			/* (0.9.6) a great power's flag before its name */
			if (power && window.RiftFlags && window.RiftFactions) { const im = window.RiftFlags.image(window.RiftFactions.byId(power), 'flag'); if (im) { ctx.drawImage(im, x + w - 12 - ctx.measureText(v).width - 24, yy - 10, 18, 12) } } });
	}
	/* ---- right: internal systems ---- */
	if (h.showSystems && h.modules) {
		const w = 260, x = W - w - 16, y0 = 16, rows = h.modules.length, ph = 34 + rows * 26;
		box(ctx, x, y0, w, ph);
		text(ctx, TT('INTERNAL SYSTEMS'), x + 12, y0 + 21, {mono: true, size: 11, col: C.muted});
		h.modules.forEach((m, i) => {
			const yy = y0 + 34 + i * 26, inop = m.hp <= 0, col = inop ? (m.critical ? C.red : C.amber) : C.text;
			text(ctx, m.name, x + 12, yy + 13, {size: 12, col, weight: inop ? 700 : 500});
			ctx.fillStyle = '#1a2540'; ctx.fillRect(x + 128, yy + 6, 70, 6);
			ctx.fillStyle = m.hp < m.max ? C.amber : C.cyan; ctx.fillRect(x + 128, yy + 6, 70 * m.hp / m.max, 6);
			text(ctx, inop ? TT('INOP') : Math.ceil(m.hp) + '/' + m.max, x + w - 12, yy + 13, {mono: true, size: 11, col: inop ? col : C.muted, align: 'right', weight: inop ? 700 : 400});
		});
	}
	/* ---- (the owner, 2026-12-26) "Now Playing:" as a piece of music begins: its name in white, who it is by smaller and grey
	   under it, at the bottom of the screen in the room between the scanner and the target's panel; where that room is too
	   narrow (a small window, touch controls, a phone), over the scanner, above the sound captions' lines.
	   (The same day) "a small progress bar with an orange or blue wireframe point (depending on if Combat or Analysis mode is
	   selected at the time), moving left to right. The notification wipes up from the edge of the screen as soon as it starts,
	   then at the end of the progress bar it recedes back down": the bar runs for NOW.show seconds, the wipes take NOW.wipe
	   each, before and after it (with Reduce motion it appears and goes without the wipe). ---- */
	if (h.nowPlaying && h.nowPlaying.name && h.nowPlaying.age >= 0 && h.nowPlaying.age < NOW.show + NOW.wipe * 2) {
		const N = h.nowPlaying, a = N.age, still = h.reduceMotion, ease = v => v * v * (3 - 2 * v), up = still ? 1 : ease(Math.max(0, Math.min(1, a / NOW.wipe, (NOW.show + NOW.wipe * 2 - a) / NOW.wipe))), prog = Math.max(0, Math.min(1, (a - NOW.wipe) / NOW.show)), head = TT('Now Playing:');
		const tgt = h.target && !PL ? (small2 ? 210 : 280) + 16 : 0, scanR = h.scanner && !PL ? cxk + (small2 ? 110 : 150) + 34 : 16, room = W - 16 - tgt - scanR, wide = !PL && !h.touch && room >= 170, most = (wide ? room : Math.min(W - 16, 320)) - 24;
		/* a long name (a sample's, with "(Remix)" after it) goes onto a second line where the room is narrow */
		ctx.font = '600 13px ' + SANS; const mw = t => ctx.measureText(t).width, words = N.name.split(' '), lines = ['']; for (const wd of words) { const L = lines.length - 1, t = lines[L] ? lines[L] + ' ' + wd : wd; if (mw(t) <= most || !lines[L] || lines.length == 2) lines[L] = t; else lines.push(wd) }
		const wn = Math.min(most, Math.max(...lines.map(mw))); ctx.font = '500 11px ' + SANS; const wa = Math.min(most, ctx.measureText(N.artist || '').width); ctx.font = '500 10px ' + MONO; const wh = ctx.measureText(head).width;
		const two = lines.length > 1 ? 16 : 0, w = Math.max(170, Math.ceil(Math.max(wn, wa, wh)) + 24), hh = (N.artist ? 54 : 40) + 14 + two;
		const x = wide ? W - 16 - tgt - w : Math.round(Math.max(8, Math.min(W - w - 8, cxk - w / 2))), y = wide ? H - 16 - hh : PL ? Math.max(8, at(PL.flight).y - 12 - 66 - hh - (h.assault ? 38 : 0)) : H - (h.touch ? H - lift('all') + 150 : 150) - 66 - hh;
		/* at the screen's edge it rises from below the edge; elsewhere it is wiped up within its own place */
		const dy = (1 - up) * (wide ? hh + 16 : hh); ctx.save(); ctx.beginPath(); ctx.rect(x - 2, y - 2, w + 4, (wide ? hh + 16 : hh) + 4); ctx.clip(); ctx.translate(0, dy);
		ctx.fillStyle = 'rgba(3,6,12,0.8)'; ctx.fillRect(x, y, w, hh); ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, hh - 1);
		text(ctx, head, x + 12, y + 15, {mono: true, size: 10, col: C.muted}); ctx.save(); ctx.beginPath(); ctx.rect(x, y, w - 10, hh); ctx.clip(); lines.forEach((l, i) => text(ctx, l, x + 12, y + 32 + i * 16, {size: 13, weight: 600, col: '#ffffff'})); if (N.artist) text(ctx, N.artist, x + 12, y + 46 + two, {size: 11, col: '#9aa3b2'}); ctx.restore();
		/* the progress bar: a thin line, and on it a wireframe point (a diamond's outline) in the mode's colour */
		const bx0 = x + 14, bx1 = x + w - 14, byy = y + hh - 11, px = bx0 + (bx1 - bx0) * prog, pc = h.mode == 'analysis' ? C.cyan : C.amber;
		ctx.strokeStyle = 'rgba(159,176,204,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx0, byy + 0.5); ctx.lineTo(bx1, byy + 0.5); ctx.stroke();
		ctx.strokeStyle = pc; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.moveTo(bx0, byy + 0.5); ctx.lineTo(px, byy + 0.5); ctx.stroke(); ctx.globalAlpha = 1;
		ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(px, byy - 4.5); ctx.lineTo(px + 5, byy + 0.5); ctx.lineTo(px, byy + 5.5); ctx.lineTo(px - 5, byy + 0.5); ctx.closePath(); ctx.stroke();
		ctx.restore(); RiftHUD.nowAt = {x: x * k0, y: (y + dy) * k0, rest: y * k0, w: w * k0, h: hh * k0, wide, up, prog, lines: lines.length, point: {x: px * k0, y: (byy + dy) * k0, col: pc}};
	} else RiftHUD.nowAt = null;
	ctx.restore(); W = W0; H = H0;
	/* ---- a big ship's helm (play.js helmHud; docs/plan-rifthelm-big-ships.md, Part 4): the mark on what is selected, the speed bar
	   (where the pointer sets it, so not scaled) with the order in hand over it ---- */
	if (h.helm) {
		const M = h.helm, b = helmBar(W, H), S = M.sel;
		if (S) { const r = S.r + 6, n = 9; ctx.save(); ctx.strokeStyle = C.cyan; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.9; ctx.beginPath();
			for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.moveTo(S.x + sx * r, S.y + sy * (r - n)); ctx.lineTo(S.x + sx * r, S.y + sy * r); ctx.lineTo(S.x + sx * (r - n), S.y + sy * r) } ctx.stroke(); ctx.restore();
			if (!S.ship) text(ctx, S.name + ' · ' + S.dist, S.x, Math.min(b.y - 40, S.y + r + 16), {size: 12, col: C.cyan, align: 'center'}) }   /* (a ship has its target's label already) */
		/* the locked targets: a ring that fills as the lock comes; the active one's is doubled */
		for (const L of M.locks || []) { ctx.save(); ctx.strokeStyle = C.red; ctx.lineWidth = 1.5; ctx.globalAlpha = L.k < 1 ? 0.6 : 0.95; ctx.beginPath(); ctx.arc(L.x, L.y, L.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * L.k); ctx.stroke();
			if (L.k < 1) { ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(L.x, L.y, L.r, 0, 7); ctx.stroke() } else if (L.active) { ctx.beginPath(); ctx.arc(L.x, L.y, L.r + 5, 0, 7); ctx.stroke() } ctx.restore() }
		/* the slots: its number, what it is, how many; lit while it is on, dim where the mode makes it safe */
		if (M.cursor) { ctx.strokeStyle = C.text; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(M.cursor.x, M.cursor.y, 9, 0, 6.2832); ctx.stroke(); ctx.fillStyle = C.text; ctx.fillRect(M.cursor.x - 1, M.cursor.y - 1, 2, 2) }   /* (a controller's pointer) */
		{ const R0 = helmSlotRects(W, H, (M.slots || []).length); (M.slots || []).forEach((S0, i) => { const r = R0[i]; ctx.globalAlpha = S0.safe ? 0.45 : 1; ctx.fillStyle = S0.on ? 'rgba(108,201,232,0.28)' : C.panel; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = S0.on ? C.cyan : C.line; ctx.lineWidth = S0.on ? 1.5 : 1; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1); if (M.slotSel === i) { ctx.strokeStyle = C.text; ctx.lineWidth = 2; ctx.strokeRect(r.x - 2.5, r.y - 2.5, r.w + 5, r.h + 5) }   /* (the slot a controller's bumpers have chosen) */
			text(ctx, S0.key, r.x + 5, r.y + 13, {mono: true, size: 11, weight: 700, col: S0.on ? C.cyan : C.muted}); if (S0.n) text(ctx, (S0.held ? '×' : '') + S0.n, r.x + r.w - 5, r.y + 13, {mono: true, size: 10, col: C.muted, align: 'right'});
			let nm = S0.name; ctx.font = '500 10px ' + SANS; while (nm.length > 3 && ctx.measureText(nm).width > r.w - 8) nm = nm.slice(0, -2) + '…'; text(ctx, nm, r.x + r.w / 2, r.y + 30, {size: 10, col: S0.on ? C.text : C.muted, align: 'center'}); ctx.globalAlpha = 1 }) }
		ctx.fillStyle = C.panel; ctx.fillRect(b.x - 10, b.y - 26, b.w + 20, b.h + 50); ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(b.x - 9.5, b.y - 25.5, b.w + 19, b.h + 49);
		text(ctx, M.order, b.x, b.y - 9, {size: 12, weight: 600, col: C.text}); text(ctx, M.view, b.x + b.w, b.y - 9, {mono: true, size: 10, col: C.muted, align: 'right'});
		bar(ctx, b.x, b.y, b.w, b.h, M.speed, C.cyan); ctx.fillStyle = C.text; ctx.fillRect(Math.round(b.x + b.w * M.speed) - 1, b.y - 3, 3, b.h + 6);
		{ const now = Math.max(0, Math.min(1, M.v / M.vmax)); ctx.fillStyle = C.amber; ctx.fillRect(Math.round(b.x + b.w * now) - 1, b.y + b.h + 2, 2, 5) }
		text(ctx, TT('Speed') + ' ' + Math.round(M.v) + ' / ' + Math.round(M.vmax * M.speed) + ' m/s', b.x, b.y + b.h + 18, {mono: true, size: 10, col: C.muted});
	}
	/* ---- touch controls (0.5.3, touch.js: where the touches land, so not scaled), and the radial menu by touch ---- */
	if (Tch && h.touch && h.touchUI) Tch.draw(ctx, h.touchUI, h, C, text);
	if (Tch && h.radial && h.radial.rects) Tch.drawRadial(ctx, W, H, h.radial, C, text, TT('Radial menu') + ' · ' + TT('Tap outside to close'));
	if (h.duel) duelBar(ctx, W, H, h.duel);
	ctx.restore();
}

const RiftHUD = {helmBar, helmSlotRects, NOW, WORDS, fitChips, draw, setOptions, OPT, fmtDist, fmtSpeed, COLORS: C, PROFILE, SEG7, lcd, scope, ARC, STANCE, manifest, marks, MARK_REAR};
if (typeof module != 'undefined') module.exports = RiftHUD; else root.RiftHUD = RiftHUD;
})(typeof window != 'undefined' ? window : this);
