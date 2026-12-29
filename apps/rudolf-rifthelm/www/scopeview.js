/* ===== Rifthelm: the telescope on the screen (scope.js has its rules) =====
   draw(ctx, W, H, o): the view darkened outside the telescope's outer ring, the ring with its marks, the inner circle (grey
   while searching, cyan near a world, amber and pulsing when the world can be observed, green on one observed) with the arc
   of how much of it lies on the world, the glint on a world to click, the names of worlds observed, the magnification, and
   at the right the observed world's readout. o: {x, y (the reticle, px), mag, state: 'search' | 'near' | 'glint' | 'seen',
   cover (0 to 1), fit, marks: [{x, y, r (px), glint, seen, name}], name, sub, rows: [[label, value]], title, hints: [text],
   signal (a distress signal listened to: distress.js), msgs: [{text, col}], prompt, stow: null or {x, y, w, h, label} (touch's button), t}. No game rules here. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const C = {cyan: '#6cc9e8', amber: '#f2a33a', green: '#7fd1a8', text: '#e8edf6', muted: '#9fb0cc', panel: 'rgba(8,14,26,0.86)', line: '#2a3a5c', gold: '#f2d36a'};
const SANS = 'Inter, system-ui, sans-serif', MONO = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
function text(ctx, s, x, y, o) { o = o || {}; if (typeof s == 'string' && root.RiftSectors) s = root.RiftSectors.show(s); ctx.font = (o.weight || 500) + ' ' + (o.size || 13) + 'px ' + (o.mono ? MONO : SANS); ctx.fillStyle = o.col || C.text; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y) }
const fmtMag = m => '×' + (m >= 100 ? Math.round(m).toLocaleString('en-US') : m >= 10 ? m.toFixed(1) : m.toFixed(2));
/* the readout's place: at the right, beside the reticle; on a narrow screen along the bottom. {x, y, w, h, rowH, cols} */
function panelAt(W, H, n) {
	const small = W < 700, rowH = small ? 16 : 19, cols = small && n > 8 ? 2 : 1, rows = Math.ceil(n / cols), w = small ? W - 24 : 320, h = 46 + rows * rowH + 10;
	return {x: small ? 12 : W - w - 16, y: small ? H - h - 12 : Math.max(96, Math.round((H - h) / 2)), w, h, rowH, cols, rows, small};
}
function draw(ctx, W, H, o) {
	const K = root.RiftScope.SCOPE, x = o.x, y = o.y, R1 = K.outer * H, R0 = K.inner * H, t = o.t || 0, pulse = 0.5 + 0.5 * Math.sin(t * 6.5);
	const col = o.state == 'glint' ? C.amber : o.state == 'seen' ? C.green : o.state == 'near' ? C.cyan : C.muted;
	ctx.save();
	/* the dark outside the ring */
	const g = ctx.createRadialGradient(x, y, R1, x, y, R1 * 1.5); g.addColorStop(0, 'rgba(2,4,10,0)'); g.addColorStop(0.12, 'rgba(2,4,10,0.45)'); g.addColorStop(1, 'rgba(2,4,10,0.72)');
	ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
	/* the paths of the worlds observed (o.orbits: [{lines: [[[x, y], ...]], moon}]): thin, under everything else */
	if (o.orbits && o.orbits.length) { ctx.lineWidth = 1; ctx.strokeStyle = C.green; ctx.lineJoin = 'round';
		for (const ob of o.orbits) { ctx.globalAlpha = ob.moon ? 0.28 : 0.42; ctx.beginPath(); for (const L of ob.lines) { ctx.moveTo(L[0][0], L[0][1]); for (let i = 1; i < L.length; i++) ctx.lineTo(L[i][0], L[i][1]) } ctx.stroke() }
		ctx.globalAlpha = 1 }
	/* worlds in view: observed ones named, one that can be observed a pulsing glint */
	for (const m of o.marks || []) {
		if (m.glint) {
			const s = 10 + 8 * pulse + Math.min(30, m.r * 0.15); ctx.strokeStyle = C.gold; ctx.globalAlpha = 0.55 + 0.45 * pulse; ctx.lineWidth = 1.6; ctx.beginPath();
			ctx.moveTo(m.x - s, m.y); ctx.lineTo(m.x + s, m.y); ctx.moveTo(m.x, m.y - s); ctx.lineTo(m.x, m.y + s); ctx.moveTo(m.x - s * 0.4, m.y - s * 0.4); ctx.lineTo(m.x + s * 0.4, m.y + s * 0.4); ctx.moveTo(m.x - s * 0.4, m.y + s * 0.4); ctx.lineTo(m.x + s * 0.4, m.y - s * 0.4); ctx.stroke();
			ctx.beginPath(); ctx.arc(m.x, m.y, Math.max(4, m.r) + 3 + 4 * pulse, 0, 7); ctx.globalAlpha = 0.25 + 0.35 * pulse; ctx.stroke(); ctx.globalAlpha = 1;
		} else if (m.seen && m.name) {
			const r = Math.max(7, Math.min(m.r, H)); ctx.strokeStyle = C.green; ctx.globalAlpha = 0.8; ctx.lineWidth = 1; const q = Math.min(r, 14);
			if (m.r < H * 0.5) { for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.beginPath(); ctx.moveTo(m.x + sx * (r + 5), m.y + sy * (r + 5 - q)); ctx.lineTo(m.x + sx * (r + 5), m.y + sy * (r + 5)); ctx.lineTo(m.x + sx * (r + 5 - q), m.y + sy * (r + 5)); ctx.stroke() }
				text(ctx, m.name, m.x + r + 12, m.y + 4, {size: 11, col: C.green, mono: true}) }
			ctx.globalAlpha = 1;
		}
	}
	/* the outer ring and its marks */
	ctx.strokeStyle = 'rgba(108,201,232,0.75)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, R1, 0, 7); ctx.stroke();
	ctx.lineWidth = 1; for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, big = i % 18 == 0, mid = i % 6 == 0, l = big ? 16 : mid ? 9 : 4; ctx.globalAlpha = big ? 1 : mid ? 0.7 : 0.4; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * (R1 - l), y + Math.sin(a) * (R1 - l)); ctx.lineTo(x + Math.cos(a) * R1, y + Math.sin(a) * R1); ctx.stroke() }
	ctx.globalAlpha = 1;
	/* the cross, open in the middle */
	ctx.strokeStyle = 'rgba(108,201,232,0.5)'; ctx.beginPath(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(x + dx * (R0 + 10), y + dy * (R0 + 10)); ctx.lineTo(x + dx * (R1 - 22), y + dy * (R1 - 22)) } ctx.stroke();
	/* the inner circle, and how much of it lies on the world (a mark where it is enough) */
	ctx.strokeStyle = col; ctx.lineWidth = o.state == 'glint' ? 2 + pulse : 1.6; ctx.globalAlpha = o.state == 'glint' ? 0.7 + 0.3 * pulse : 0.95; ctx.beginPath(); ctx.arc(x, y, R0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
	if (o.state != 'seen' && o.cover > 0.005) {
		const a0 = -Math.PI / 2; ctx.strokeStyle = o.cover >= (o.fit || K.fit) ? C.amber : C.cyan; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, R0 + 6, a0, a0 + Math.min(1, o.cover) * Math.PI * 2); ctx.stroke();
		const am = a0 + (o.fit || K.fit) * Math.PI * 2; ctx.strokeStyle = C.text; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + Math.cos(am) * (R0 + 2), y + Math.sin(am) * (R0 + 2)); ctx.lineTo(x + Math.cos(am) * (R0 + 12), y + Math.sin(am) * (R0 + 12)); ctx.stroke();
	}
	ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 7); ctx.fill();
	/* under the ring: the magnification, and what to do */
	text(ctx, fmtMag(o.mag), x, y + R1 + 22, {align: 'center', mono: true, size: 15, weight: 600, col: C.cyan});
	if (o.prompt) text(ctx, o.prompt, x, y + R1 + 42, {align: 'center', size: 13, weight: 600, col});
	/* top left: its name, what the keys do, and what the ship has said lately */
	let ty = 30; text(ctx, o.title || 'TELESCOPE', 16, ty, {mono: true, size: 13, weight: 600, col: C.cyan}); ty += o.stow && W < 700 ? Math.max(20, o.stow.y + o.stow.h - ty + 16) : 20;   /* (by touch on a narrow screen: under STOW) */
	for (const h of o.hints || []) { text(ctx, h, 16, ty, {size: 12, col: C.muted}); ty += 17 }
	ty += 6; for (const m of o.msgs || []) { text(ctx, '> ' + m.text, 16, ty, {mono: true, size: 12, col: m.col || C.green}); ty += 18 }
	if (o.stow) { const b = o.stow; ctx.fillStyle = C.panel; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = C.cyan; ctx.lineWidth = 1.5; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1); text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 5, {align: 'center', size: 13, weight: 700}) }
	/* top right: how much of the system is discovered (o.found: {pct, seen, all, label, sub}) */
	if (o.found) { const fx = W - 16, done = o.found.pct >= 100;
		text(ctx, o.found.label, fx, 30, {align: 'right', mono: true, size: 11, col: C.muted});
		text(ctx, o.found.pct + '%', fx, 56, {align: 'right', mono: true, size: 24, weight: 600, col: done ? C.green : C.cyan});
		if (o.found.sub) text(ctx, o.found.sub, fx, 74, {align: 'right', size: 12, col: C.muted});
		const bw = 120; ctx.fillStyle = C.line; ctx.fillRect(fx - bw, 82, bw, 3); ctx.fillStyle = done ? C.green : C.cyan; ctx.fillRect(fx - bw, 82, bw * Math.min(1, o.found.pct / 100), 3) }
	/* (distress.js) a distress signal listened to, for the eye: its line, static that turns into Morse, how clear it is, in a word,
	   and warmer or colder. o.signal: {clear (0 to 1), title, word, way (1, -1, 0), wayWord, trace: [-1 to 1]} */
	if (o.signal) {
		const s = o.signal, w = Math.min(340, W - 32), h = 62, bx = Math.round((W - w) / 2), by = (o.rows && o.rows.length && W < 700 ? panelAt(W, H, o.rows.length).y : H - 6) - h - 8, sc = s.clear >= 0.85 ? C.amber : s.clear >= 0.4 ? C.cyan : C.muted;
		ctx.fillStyle = C.panel; ctx.fillRect(bx, by, w, h); ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, h - 1);
		text(ctx, s.title, bx + 10, by + 16, {mono: true, size: 11, weight: 600, col: sc}); text(ctx, s.word, bx + w - 10, by + 16, {size: 12, weight: 600, col: sc, align: 'right'});
		const n = s.trace.length, tw = w - 20; ctx.strokeStyle = sc; ctx.lineWidth = 1.2; ctx.beginPath(); s.trace.forEach((v, i) => { const x = bx + 10 + i / (n - 1) * tw, y = by + 33 - v * 11; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) }); ctx.stroke();
		ctx.fillStyle = C.line; ctx.fillRect(bx + 10, by + 51, tw - 90, 4); ctx.fillStyle = sc; ctx.fillRect(bx + 10, by + 51, (tw - 90) * Math.max(0, Math.min(1, s.clear)), 4);
		if (s.way) text(ctx, (s.way > 0 ? '▲ ' : '▼ ') + s.wayWord, bx + w - 10, by + 56, {size: 12, weight: 600, align: 'right', col: s.way > 0 ? C.amber : C.cyan});
	}
	/* at the right: the observed world's readout */
	let panel = null;
	if (o.rows && o.rows.length) {
		const P = panel = panelAt(W, H, o.rows.length); ctx.fillStyle = C.panel; ctx.fillRect(P.x, P.y, P.w, P.h); ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(P.x + 0.5, P.y + 0.5, P.w - 1, P.h - 1);
		text(ctx, o.name || '', P.x + 12, P.y + 22, {size: 16, weight: 600}); if (o.sub) text(ctx, o.sub, P.x + 12, P.y + 38, {size: 11, col: C.green, mono: true});
		const cw = (P.w - 24) / P.cols, lab = P.small ? 84 : 118;
		o.rows.forEach(([k, v], i) => { const c = Math.floor(i / P.rows), r = i % P.rows, rx = P.x + 12 + c * cw, ry = P.y + 46 + (r + 1) * P.rowH - 4; text(ctx, k, rx, ry, {size: 12, col: C.muted});
			ctx.save(); ctx.beginPath(); ctx.rect(rx + lab, ry - 14, cw - lab - 4, 20); ctx.clip(); text(ctx, v, rx + lab, ry, {size: 12, mono: true}); ctx.restore() });
	}
	ctx.restore();
	return {panel, ring: {x, y, r: R1}, inner: R0};
}
const RiftScopeView = {draw, panelAt, fmtMag, C};
if (typeof module != 'undefined') module.exports = RiftScopeView; else root.RiftScopeView = RiftScopeView;
})(this);
