/* ===== Rifthelm: Flashpoint: the heads-up display (docs/plan-flashpoint.md Parts 1b, 3b and 4; Stage A) =====
   Drawn on a 2D canvas over the battle: the two carriers' hulls and the time at the top, the ring under them (whose,
   how far turned, contested); the shield over the armour, the injector's doses and the grenades at the bottom left;
   the weapon and its rounds (or its heat) at the bottom right; the sights (their spread, each weapon's own aimed, a charge
   as a ring in its colour, a scope's view for the coil marksman, a mark for each hit; (0.7.0) the suit's figure with what is hurt or broken; red arcs towards where hits come
   from); the radio's calls and the battle's feed; allies' names and the downed among them, and the
   enemies in sight; the scores (held). Downed and terminated have their own screens (VITAL SIGNS FAILING, VITALS
   TERMINATED), with the clone's choice of where to come back in HTML over this (flashpoint.js).
   (0.9.0) What the player chose (H.opt, fp-settings.js's hud and a11y): the sights' shape and colour from the hip, the hit
   marks, where hits come from, the radio's lines, the kill feed, allies' names, the hints, a high-contrast HUD, reduced
   flashing; the sounds' captions (g.caps) and the frame rate (g.fps).
   (0.24.0) In a battle joined to an assault, the orbit's control as a bar beside the hull. (0.25.0) Under it, a ship stripped of its
   shields, and the squad leader's calls (ready, or how long); in an enemy's marked strike, the warning with the seconds left.
   (0.10.0, Part 4c) Team deathmatch: the two sides' kills against the limit at the top, in place of the hulls and the ring.
   (0.38.0, Stage D Part D4) The player may be on either side (in a battle with other people): MY and FOE are theirs and the other,
   and "ours" (colA, the left of the top line) is MY's. In a room, the connection: the round trip, or that the host isn't heard.
   (Stage D, Part D10) No two of its texts on each other, in any language: what stands in a column goes on below what is there, labels over the
   field that meet are stacked, and on a touch screen (g.touch: where the buttons are, of touchTop below) nothing is under a button.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const B = isNode ? require('./fp-battle.js') : root.RiftFpBattle, Ar = isNode ? require('./fp-arms.js') : root.RiftFpArms, Fd = isNode ? require('./fp-field.js') : root.RiftFpField, V = isNode ? require('./fp-view.js') : root.RiftFpView, Dm = isNode ? require('./fp-damage.js') : root.RiftFpDamage;
const Lk = isNode ? require('./fp-lock.js') : root.RiftFpLock;   /* (Stage D, Part D10) */
const Gn = isNode ? require('./fp-turret.js') : root.RiftFpTurret;
const css = c => 'rgb(' + c.map(x => Math.round(Math.min(1, x) * 255)).join(',') + ')';
const Bw = () => isNode ? require('./fp-bulwark.js') : root.RiftFpBulwark;   /* (0.14.0) */
const Sr = () => isNode ? require('./fp-strike.js') : root.RiftFpStrike;   /* (0.25.0) */
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') };
const MONO = 'ui-monospace,Menlo,Consolas,monospace', SANS = 'Inter,system-ui,sans-serif';
const OPT0 = {reticle: 'cross', retCol: 'white', hitMarks: true, hurtArcs: true, radio: 4, feed: true, names: true, hints: true, contrast: false, noFlash: false};
const RETCOL = {white: 'rgba(230,240,230,.85)', green: '#7dff9a', yellow: '#ffe45c', cyan: '#5cf2ff', magenta: '#ff6cf0'};
const WXN = {none: 'No air', clear: 'Clear', scattered: 'Scattered cloud', overcast: 'Overcast', fog: 'Fog', rain: 'Rain', snow: 'Snow', storm: 'Storm', blizzard: 'Blizzard', dust: 'Dust storm', haze: 'Haze'};
/* H: {ctx, tr (strings), cols ({A, B} rgb), names ({A, B} the powers' short names)}; g: the game's moment (flashpoint.js) */
function draw(H, S, me, C, g) {
	const who = g.who || (u => u.name);   /* (0.39.0: people's names hidden, by choice) */
	const cx = H.ctx, W = cx.canvas.width, Ht = cx.canvas.height, k = Math.min(W / 1280, Ht / 720) * (g.scale || 1), tr = H.tr, t = S.t, O = Object.assign({}, OPT0, H.opt || {});
	const blink = f => O.noFlash || f;   /* (reduced flashing: a warning steady) */
	cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, Ht);
	const font = (px, w, f, exact) => { cx.font = (w || 600) + ' ' + (exact ? (px * k).toFixed(2) : Math.round(px * k)) + 'px ' + (f || SANS) };
	/* what stands at the sides: the buttons and the side columns' lines, {l, t, r, b}. A line across the middle is drawn smaller where it would reach one
	   (how wide a line is depends on the language and on the computer's fonts, so it is measured) */
	const obs = g.touch ? [g.touch.top, g.touch.grid] : [];
	const room = (y, px) => { let h = W / 2 - 8 * k; for (const q of obs) if (q.t < y + px * 0.3 * k && q.b > y - px * 0.85 * k) h = Math.min(h, (q.l > W / 2 ? q.l - W / 2 : W / 2 - q.r) - 6 * k); return h };
	/* (one that would come out under half its size stands in two lines instead, in the place of the one. Some fonts' letters are whole points wide, so a
	   smaller size is measured again) */
	const halves = s => { let at = -1; for (let i = s.indexOf(' '); i > 0; i = s.indexOf(' ', i + 1)) if (at < 0 || Math.abs(i - s.length / 2) < Math.abs(at - s.length / 2)) at = i; return at < 0 ? [s] : [s.slice(0, at), s.slice(at + 1)] };
	const text = (s, x, y, al, col, px, w, f) => { px = px || 14; font(px, w, f);
		if (al == 'center' && x == W / 2) { const wide = l => l[1] ? Math.max(cx.measureText(l[0]).width, cx.measureText(l[1]).width) : cx.measureText(l[0]).width, h = 2 * room(y, px), full = wide([s]), l = full * 0.5 > h ? halves(s) : [s]; let z = Math.min(l[1] ? 0.6 : 1, h / (l[1] ? wide(l) : full));
			if (z < 1) { font(px * z, w, f, true); for (let i = 0; i < 8 && wide(l) > h; i++) font(px * (z *= 0.96), w, f, true) }
			if (l[1]) { const v = wide(l); put(l[0], x, y - 0.34 * px * k, al, col); put(l[1], x, y + 0.3 * px * k, al, col); return v } }
		put(s, x, y, al, col); return 0 };   /* (how wide its two lines are, if two) */
	const put = (s, x, y, al, col) => { cx.textAlign = al || 'left';
		if (O.contrast) { cx.lineJoin = 'round'; cx.lineWidth = 3.5 * k; cx.strokeStyle = 'rgba(0,0,0,.95)'; cx.strokeText(s, x, y) } else { cx.fillStyle = 'rgba(0,0,0,.55)'; cx.fillText(s, x + 1.5 * k, y + 1.5 * k) } cx.fillStyle = col || '#e6e8e0'; cx.fillText(s, x, y) };
	const side = (s, x, y, al, col, px, w, f) => { text(s, x, y, al, col, px, w, f); const v = cx.measureText(s).width; obs.push({l: al == 'right' ? x - v : x, r: al == 'right' ? x : x + v, t: y - px * 0.8 * k, b: y + px * 0.25 * k}) };
	const bar = (x, y, w, h, f, col, back) => { cx.fillStyle = back || (O.contrast ? 'rgba(0,0,0,.85)' : 'rgba(0,0,0,.45)'); if (O.contrast) cx.fillRect(x - 1.5 * k, y - 1.5 * k, w + 3 * k, h + 3 * k); cx.fillRect(x, y, w, h); cx.fillStyle = col; cx.fillRect(x, y, w * Math.max(0, Math.min(1, f)), h) };
	const MY = me.side, FOE = MY == 'A' ? 'B' : 'A', colA = css(H.cols[MY]), colB = css(H.cols[FOE]);   /* (our side's colour, and theirs) */
	/* a touch screen's buttons round it: the ones along the top (tT) and the ones for the thumb (tG), each {l, t, r, b} in the canvas's own points */
	const tT = g.touch ? g.touch.top : null, tG = g.touch ? g.touch.grid : null, tLow = !!tT && tT.t > 40 * k, tLeft = !!tT && !tLow && tT.l < W / 2;
	/* a label over its mark on the field: one that would stand on another goes up above it, with a line down to its mark */
	const placed = [];
	const label = (s, x, y, col) => { font(11, 600); const w = cx.measureText(s).width / 2 + 3 * k, h = 14 * k, y0 = y; for (let i = 0, q; i < 12 && (q = placed.find(q => Math.abs(q.x - x) < q.w + w && Math.abs(q.y - y) < h - 0.01)); i++) y = q.y - h; placed.push({x, y, w});
		if (y0 - y > 1) { cx.strokeStyle = col; cx.lineWidth = 1 * k; cx.globalAlpha = 0.6; cx.beginPath(); cx.moveTo(x, y + 3 * k); cx.lineTo(x, y0 + 3 * k); cx.stroke(); cx.globalAlpha = 1 } text(s, x, y, 'center', col, 11, 600) };
	/* (0.24.0, "The next items" entry 2) in a battle joined to an assault, the orbit's control beside the hull: a bar from its middle
	   towards our side's colour (left, as our hull) or theirs, and who holds it.
	   Its lines stand in a column beside the middle's; where there is no room for that (a phone's buttons, a bigger HUD), under the middle's,
	   as many to a line as fit */
	let orbY = 0, midL = W, midR = 0;   /* (how far down the column reached; or how far to the sides the lines under the middle's) */
	const orbitBar = (x, y, last) => { const Orb = S.orbit; if (!Orb && !last) return; const w = 120 * k, c = !Orb ? 0 : Math.max(-1, Math.min(1, MY == 'A' ? Orb.c : -Orb.c)), f = Math.abs(c), h = 7 * k, p = Math.round(f * 100), L = [];
		const add = (s, col, b) => L.push([s, col, b ? 700 : 600]); if (Orb) add(c > 0.1 ? tr('Orbit: ours ({p}%)', {p}) : c < -0.1 ? tr('Orbit: theirs ({p}%)', {p}) : tr('Orbit: contested'), c > 0.1 ? colA : c < -0.1 ? colB : '#c4c8b8');
		/* (0.25.0, "The next items" entry 3) a ship stripped of its shields; the squad leader's calls, ready or how long to wait */
		for (const s of [FOE, MY]) if (Orb && S.stripped && S.stripped[s]) add(tr(s == FOE ? 'Their ship\'s shields are down' : 'Our ship\'s shields are down'), s == FOE ? colA : '#ff7a5c');
		/* (Stage D, Part D8) people flying in it, a side each: ours first */
		if (Orb && Orb.air) for (const s of [MY, FOE]) if (Orb.air[s] > 0) add(tr(s == MY ? 'Our pilots in orbit: {n}' : 'Their pilots in orbit: {n}', {n: Orb.air[s]}), s == MY ? colA : colB);
		const st = Orb && S.calls && Sr() ? Sr().status(S, me.side) : null; if (st && st.lead) {
			const line = (q, ready, wait, col) => add(q.ok ? tr(ready) : q.why == 'lost' ? tr('No orbital strikes: orbit lost') : tr(wait, {s: Math.ceil(q.s || 0)}), q.ok ? col : '#a3a78f', q.ok);
			line(st.strike, 'Orbital strike ready', 'Orbital strike in {s} s', '#ffd27a'); line(st.drop, 'Supply drop ready', 'Supply drop in {s} s', '#9fe0a8');
			/* (0.26.0) the strafing run: ready, how long, or the orbit to hold first */
			if (st.strafe) { if (st.strafe.why == 'orbit') add(tr('Strafing run: hold more of the orbit'), '#a3a78f'); else line(st.strafe, 'Strafing run ready', 'Strafing run in {s} s', '#9fd8ff') } }
		if (last) add(...last);   /* (Dreadnought's reinforcements) */
		const wide = L.map(l => { font(11, l[2]); return cx.measureText(l[0]).width }), end = y + h + (4 + 15 * L.length) * k;
		const beside = x + Math.max(w, ...wide) < Math.min(W - (tLeft ? 200 : g.net ? 80 : 24) * k, tT && !tLeft && !tLow ? tT.l - 6 * k : W, tG && tG.l > W / 2 && tG.t < end ? tG.l - 6 * k : W), bx = beside ? x : W / 2 - w / 2, by = beside ? y : low + 10 * k, mid = bx + w / 2;
		if (Orb) { cx.fillStyle = O.contrast ? 'rgba(0,0,0,.85)' : 'rgba(0,0,0,.45)'; cx.fillRect(bx, by, w, h); cx.fillStyle = c >= 0 ? colA : colB; if (c >= 0) cx.fillRect(mid - w / 2 * f, by, w / 2 * f, h); else cx.fillRect(mid, by, w / 2 * f, h);
		cx.fillStyle = '#efc488'; cx.fillRect(mid - 1, by - 2 * k, 2, h + 4 * k) }
		if (beside) { let ly = y + h + (Orb ? 14 : 33) * k; L.forEach((l, i) => { text(l[0], x, ly, 'left', l[1], 11, l[2]); ly += (i ? 15 : 16) * k }); orbY = ly; return }
		if (me.state != 'alive') { L.splice(1, L.length - 1, ...(last && Orb ? [last] : [])); wide.splice(1, wide.length - 1, ...(last && Orb ? [wide[wide.length - 1]] : [])) }   /* (their own screen needs the room) */
		const gap = 16 * k; low = Orb ? by + h : low + 3 * k; for (let i = 0; i < L.length;) { let n = 1, sum = wide[i]; while (i && i + n < L.length && sum + gap + wide[i + n] < Math.min((tLow ? 1000 : 540) * k, 2 * room(low + 14.5 * k, 11))   /* (held upright, nothing stands beside them: fewer lines, clear of the buttons below) */) sum += gap + wide[i + n++]; low += 14.5 * k; let q = W / 2 - sum / 2; midL = Math.min(midL, q); midR = Math.max(midR, q + sum); if (n == 1) { text(L[i][0], W / 2, low, 'center', L[i][1], 11, L[i][2]); i++; continue }   /* (alone and too long: smaller) */
			for (; n > 0; n--, i++) { text(L[i][0], q, low, 'left', L[i][1], 11, L[i][2]); q += wide[i] + gap } } };
	/* (0.7.0) the visor broken: no marks over friends or enemies (the downed still call) */
	const marks = me.state != 'alive' || Dm.works(me, 'visor');
	/* ---- the left column: (0.2.0) the local time and the weather, the lamp and night vision when on; the frame rate, a line for each figure; then
	   (Bulwark) the walls. On a touch screen the first two at the right, the top buttons being at the left, and the rest below the buttons ---- */
	const colX = tG && tG.l < W / 2 && tG.t < Ht * 0.42 + 80 * k ? tG.r + 8 * k : 24 * k;   /* (left-handed: beside the thumb's buttons) */
	let colY = 66 * k, colR = 0, skyY = 0;   /* (the next line's place, and how far right they reach) */
	const col1 = (s, col, w, f, px) => { side(s, colX, colY, 'left', col, px || 11, w, f); colR = Math.max(colR, colX + cx.measureText(s).width) };
	if (g.sky) { const hh = g.sky.hour == null ? tr('Locked world') : String(Math.floor(g.sky.hour)).padStart(2, '0') + ':' + String(Math.floor(g.sky.hour % 1 * 60)).padStart(2, '0'), x = tLeft ? W - 24 * k : 24 * k, al = tLeft ? 'right' : 'left';
		/* (each two on a line, or a line each where the middle's bars begin too soon: on a phone only Bulwark's waves lost do) */
		let y = 30 * k; for (const [q, col, px, w, sep] of [[[hh, tr(WXN[g.sky.wx] || g.sky.wx)], '#c4c8b8', 12, 600, ' · '], [[g.sky.lamp ? tr('LAMP') : '', g.sky.nv ? tr('NIGHT VISION') : ''].filter(Boolean), '#9ff5bf', 11, 700, '  ']]) { font(px, w);
			for (const s of (tLeft && !S.bw) || cx.measureText(q.join(sep)).width < W / 2 - 300 * k ? [q.join(sep)] : q) { if (s) side(s, x, y, al, col, tLeft ? px : px * Math.min(1, (W / 2 - 300 * k) / cx.measureText(s).width), w); y += 18 * k; font(px, w) } } skyY = y; colY = Math.max(colY, y) }
	if (tT && (tLow || tLeft)) colY = tLow ? Math.max(colY, tT.b + 15 * k) : tT.b + 15 * k;
	if (g.fps != null) for (const s of [tr('{n} frames a second', {n: g.fps}), g.slow ? tr('slowest 1%: {ms} ms', {ms: g.slow}) : '', g.resNow ? tr('drawn at {p}%', {p: g.resNow}) : '']) if (s) { col1(s, g.fps < 30 ? '#ff8a6a' : '#a3a78f', 600, MONO); colY += 15 * k }   /* (0.19.2: and the resolution it's drawn at, automatic resolution's step in it) */
	/* the lines across the middle, that the radio's and the feed's keep out of */
	const mids = [], mid = (s, y, col, px, w, f) => { const h = (text(s, W / 2, y, 'center', col, px, w, f) || cx.measureText(s).width) / 2 + 8 * k; mids.push({l: W / 2 - h, r: W / 2 + h, t: y - px * 0.8 * k, b: y + px * 0.25 * k}) };
	const free = (l, r, y) => !mids.some(q => l < q.r && r > q.l && y - 11 * k < q.b && y + 4 * k > q.t);
	/* ---- the top: hulls and time ---- */
	let low = 0;   /* (how far down the middle's lines reach, for what stands under them) */
	const tw = 230 * k, ty = 22 * k, tdm = S.mode == 'tdm', bwk = !!S.bw;
	/* (0.14.0, Part 4b) Bulwark: the wave and what's left of it, the waves lost, the residue, the seed; between waves, the clock */
	if (bwk) { const bw = S.bw, n = Bw().WAVES.length, VIO = '#b48cff';
		if (bw.phase == 'break') { text(tr('Wave {n} of {of} in {t}', {n: bw.wave + 1, of: n, t: mmss(bw.breakT)}), W / 2, ty + 10 * k, 'center', '#efc488', 18, 700);
			const qm = g.nearQm && g.nearQm() ? tr('{k}: the quartermaster (residue {r})', {k: g.useKey ? g.useKey() : 'E', r: Math.floor(me.res || 0)}) : tr('Between waves: the quartermaster\'s console, behind the beacon (residue {r})', {r: Math.floor(me.res || 0)});
			text(qm, W / 2, ty + 32 * k, 'center', VIO, 13, 600);
			/* (Stage D, Part D6) with others in the squad: how many have called themselves ready */
			const sq = B.people(S); if (g.net && sq.length > 1) text(tr('Ready: {a} of {b}', {a: sq.filter(u => bw.ready && bw.ready[u.id]).length, b: sq.length}), W / 2, ty + 50 * k, 'center', '#c4c8b8', 12, 600) }
		else { const left = bw.total ? Math.max(0, bw.total - bw.fell) / bw.total : 0; text(tr('Wave {n} of {of}', {n: bw.wave + 1, of: n}), W / 2, ty + 10 * k, 'center', '#efc488', 18, 700);
			bar(W / 2 - tw / 2, ty + 18 * k, tw, 7 * k, left, VIO); text(tr('Riftborn left: {n}', {n: Math.max(0, bw.total - bw.fell)}) + ' · ' + tr('residue {r}', {r: Math.floor(me.res || 0)}), W / 2, ty + 40 * k, 'center', '#c4c8b8', 12) }
		/* the waves lost: three marks, red for each */
		for (let i = 0; i < Bw().LOSE; i++) { cx.fillStyle = i < bw.lost ? '#ff5a48' : 'rgba(196,200,184,.35)'; cx.fillRect(W / 2 + tw / 2 + 16 * k + i * 14 * k, ty, 10 * k, 10 * k) }
		{ const x = W / 2 + tw / 2 + 60 * k, s = tr('Waves lost'); font(11); text(s, x, ty + 9 * k, 'left', '#a3a78f', 11 * Math.max(0.5, Math.min(1, (W / 2 + room(ty + 9 * k, 11) - x) / cx.measureText(s).width))) }   /* (beside its marks: under them it ran into the line about the quartermaster) */
		const sd = bw.seed, A = S.F.ANCHOR; if (sd && sd.state != 'home' && !S.over) { const d = Math.round(Math.hypot(sd.x - A.x, sd.z - A.z));
			const st = sd.state == 'planting' ? tr('The seed is being planted: {p}%', {p: Math.round(sd.plant / Bw().PLANT * 100)}) : sd.state == 'dropped' ? tr('The seed is down, {d} m from the beacon', {d}) : tr('The seed is carried, {d} m from the beacon', {d});
			text(st, W / 2, ty + 58 * k, 'center', sd.state == 'planting' ? (blink(Math.sin(t * 9) > 0) ? '#ff5a48' : VIO) : VIO, 13, 700) }
		/* the Hivewalker's strength */
		const hw = bw.hive && B.byId(S, bw.hive); if (hw && hw.state == 'alive') { const hb = Math.min(tw, room(ty + 81 * k, 9)); bar(W / 2 - hb, ty + 72 * k, hb * 2, 9 * k, hw.hp / hw.suit.hp, '#ff7a5c'); text(tr('Hivewalker'), W / 2, ty + 96 * k, 'center', '#ff9a7c', 12, 700) }
		/* the seed and the beacon over the field */
		const mark = (p, col, name) => { const q = V.project(C, p, W / Ht); if (!q) return; const x = q[0] * W, y = q[1] * Ht; cx.strokeStyle = col; cx.lineWidth = 2.5 * k; cx.beginPath(); cx.moveTo(x, y - 8 * k); cx.lineTo(x + 7 * k, y); cx.lineTo(x, y + 8 * k); cx.lineTo(x - 7 * k, y); cx.closePath(); cx.stroke(); label(name + ' · ' + Math.round(q[2]) + ' m', x, y - 14 * k, col) };
		mark([A.x, 10.5, A.z], '#f2a33a', tr('Beacon')); if (sd && sd.state != 'home' && sd.state != 'planted') mark([sd.x, sd.y + 1, sd.z], VIO, tr('Seed'));
		/* (0.15.0) the condition, under the wave's line; a Rift surge in red */
		const cond = bw.surge && bw.phase == 'wave' ? [tr('Rift surge'), '#ff5a48'] : bw.cond == 'haze' ? [tr('Haze: past 22 m, only what is lit or firing is seen'), '#a3a78f'] : bw.cond == 'storm' ? [tr('Storm: nobody runs, and aim suffers'), '#a3a78f'] : null;
		/* (0.35.0) the gates and the wall: each that is hurt, its strength left (amber worn, red badly worn or broken; blinking while hit) */
		for (const w of bw.walls || []) { if (w.hp >= w.max) continue; const hit = t - w.hitAt < 0.6, col = w.broken || w.step >= 2 ? '#ff5a48' : '#efc488';
			col1(w.broken ? tr('{w}: broken', {w: tr(w.name)}) : tr('{w}: {p}%', {w: tr(w.name), p: Math.ceil(w.hp / w.max * 100)}), hit && blink(Math.sin(t * 14) > 0) ? '#ffffff' : col, 600, SANS, 12); colY += 16 * k }
		/* (under the wave's lines, and under the walls where it is too long to stand beside them) */
		low = ty + (hw && hw.state == 'alive' ? 96 : sd && sd.state != 'home' && !S.over ? 58 : bw.phase == 'break' ? 50 : 40) * k; if (cond) { font(12, 700); low += 18 * k; if (W / 2 - cx.measureText(cond[0]).width / 2 < colR + 8 * k) low = Math.max(low, colY); mid(cond[0], low, cond[1], 12, 700) }
		/* your sentry: its strength, or how to set it down */
		if (me.sentryTier && me.state == 'alive') { const st = bw.sentries.find(x => x.owner == me.id), y = Ht - 150 * k, R = tG && tG.r > W / 2 && tG.b > y - 18 * k ? tG.l - 8 * k : W - 30 * k;   /* (beside the thumb's buttons) */
			if (st && st.state == 'alive') { bar(R - 200 * k, y, 200 * k, 6 * k, st.hp / st.max, st.stunT > 0 ? '#9fd0ea' : '#f2a33a'); text(tr('Sentry {n}', {n: st.tier}) + (st.stunT > 0 ? ' · ' + tr('stunned') : ''), R - 200 * k, y - 6 * k, 'left', '#efc488', 12, 600); mark([st.x, st.y + 1.6, st.z], '#f2a33a', tr('Sentry')) }
			else if (!st && t >= (me.sentryReady || 0)) text(tr('{k}: set your sentry down where you stand', {k: g.useKey ? g.useKey() : 'E'}), R, y, 'right', '#efc488', 12, 600);
			else if (!st) text(tr('Sentry wrecked: ready again in {s} s', {s: Math.ceil(me.sentryReady - t)}), R, y, 'right', '#ff9a7c', 12, 600) }
		/* a Lancer charging at you: a warning; a haze: ripples where the Riftborn are heard */
		if (S.units.some(u => u.rift && u.charge != null && u.aim == me && u.state == 'alive')) text(tr('A Lancer is charging at you'), W / 2, Ht * 0.68, 'center', blink(Math.sin(t * 12) > 0) ? '#ffb070' : '#ff5a48', 15, 700);
		if (bw.cond == 'haze') for (const e of S.events) { if (!(e.type == 'riftshot' || e.type == 'claw' || e.type == 'lob') || t - e.t > 0.9) continue; const d = Math.hypot(e.x - me.x, e.z - me.z); if (d > 45 || d < 8) continue; const q = V.project(C, [e.x, me.y + 1, e.z], W / Ht); if (!q) continue;
			const a = t - e.t; cx.strokeStyle = 'rgba(180,140,255,' + (0.7 * (1 - a / 0.9)).toFixed(2) + ')'; cx.lineWidth = 2 * k; cx.beginPath(); cx.arc(q[0] * W, q[1] * Ht, (8 + a * 40) * k, 0, 7); cx.stroke() } }
	/* (0.16.0, Part 4d) Dreadnought: the phase and the road gone, the hull and its shield, the strike's charge, the defenders'
	   respawns, the phase's two beacons; over the field, the Dreadnought, the beacons and the cannon */
	/* (0.20.0) a colony's defence: the wave, the raiders still to come or up, the stockpile loaded; over the field, the stockpile */
	/* (0.21.0) a big raid: the two scores and their goals, the three points over the field */
	else if (S.raid && S.raid.kind == 'points') { const rd = S.raid, cOf = h => h == 'A' ? colA : h == 'B' ? colB : '#c4c8b8';
		text(tr('The port\'s three points'), W / 2, ty + 10 * k, 'center', '#efc488', 16, 700);
		bar(W / 2 - tw, ty + 18 * k, tw * 2, 7 * k, rd.score.A / rd.goal.A, colA); bar(W / 2 - tw, ty + 28 * k, tw * 2, 7 * k, rd.score.B / rd.goal.B, colB);
		text(tr('Militia {a} of {ga} · Raiders {b} of {gb}', {a: Math.floor(rd.score.A), ga: rd.goal.A, b: Math.floor(rd.score.B), gb: rd.goal.B}), W / 2, ty + 50 * k, 'center', '#c4c8b8', 12, 600);
		rd.pts.forEach((p, j) => { const x0 = W / 2 + (j - 1) * 46 * k, col = cOf(p.held); cx.fillStyle = col; cx.globalAlpha = p.contested && blink(Math.sin(t * 8) > 0) ? 0.4 : 1; cx.fillRect(x0 - 16 * k, ty + 58 * k, 32 * k, 14 * k); cx.globalAlpha = 1; text('ABC'[j], x0, ty + 69 * k, 'center', '#111', 11, 700) });
		for (const p of rd.pts) { const q = V.project(C, [p.x, S.F.groundAt(p.x, p.z) + 2.5, p.z], W / Ht); if (!q) continue; const x = q[0] * W, y = q[1] * Ht, col = cOf(p.held); cx.strokeStyle = col; cx.lineWidth = 2.5 * k; cx.beginPath(); cx.arc(x, y, 9 * k, 0, 6.283); cx.stroke();
			label('ABC'[p.i] + ' · ' + tr(p.name) + ' · ' + Math.round(q[2]) + ' m', x, y - 13 * k, col) } low = ty + 72 * k }
	else if (S.raid) { const rd = S.raid, left = (S.units.filter(u => u.side == 'B' && !u.out).length + rd.waves.slice(rd.wave).reduce((a, b) => a + b, 0)), load = rd.load;
		text(rd.wave ? tr('Wave {n} of {m}', {n: rd.wave, m: rd.waves.length}) : tr('The raiders are coming'), W / 2, ty + 10 * k, 'center', '#efc488', 16, 700);
		text(tr('Raiders left: {n}', {n: left}), W / 2, ty + 30 * k, 'center', colB, 13, 600);
		bar(W / 2 - tw, ty + 38 * k, tw * 2, 8 * k, load, load > 0.66 ? '#ff5a48' : '#efc488');
		text(tr('Stockpile loaded: {p}%', {p: Math.round(load * 100)}) + (S.ring.held == 'B' ? ' · ' + tr('they\'re loading it!') : ''), W / 2, ty + 62 * k, 'center', S.ring.held == 'B' ? (blink(Math.sin(t * 8) > 0) ? '#ff7a5c' : '#ffd0a0') : '#c4c8b8', 12, 600);
		const q = V.project(C, [0, S.F.groundAt(0, 0) + 2.5, 0], W / Ht); if (q) { const x = q[0] * W, y = q[1] * Ht, col = S.ring.held == 'B' ? colB : colA; cx.strokeStyle = col; cx.lineWidth = 2.5 * k; cx.beginPath(); cx.arc(x, y, 9 * k, 0, 6.283); cx.stroke(); label(tr('The stockpile') + ' · ' + Math.round(q[2]) + ' m', x, y - 13 * k, col) } low = ty + 62 * k }
	else if (S.dr) { const dr = S.dr, ours = dr.att == MY, cAtt = ours ? colA : colB, cDef = ours ? colB : colA, F = S.F, ph = F.PHASES[dr.phase];
		text(tr(ph.name), W / 2, ty + 10 * k, 'center', '#efc488', 16, 700);
		const prog = (dr.s - F.ROAD.s0) / (F.ROAD.stop - F.ROAD.s0); bar(W / 2 - tw, ty + 17 * k, tw * 2, 5 * k, prog, cAtt); for (const z of [F.PHASES[0].z1, F.PHASES[1].z1]) { const pt = F.ROAD.pts.find(p => p.z >= z), f = pt ? (pt.s - F.ROAD.s0) / (F.ROAD.stop - F.ROAD.s0) : 0; cx.fillStyle = '#efc488'; cx.fillRect(W / 2 - tw + tw * 2 * f - 1, ty + 14 * k, 2, 11 * k) }
		/* the hull, the shield */
		bar(W / 2 - tw, ty + 30 * k, tw * 2, 9 * k, dr.hull, dr.shield ? '#7fb2ff' : '#ff7a5c');
		const win = !dr.shield && !dr.dead ? Math.max(0, dr.window - t) : 0;
		text(tr('The Dreadnought · hull {p}%', {p: Math.round(dr.hull * 100)}) + ' · ' + (dr.dead ? tr('destroyed') : dr.shield ? tr('shield up') : tr('SHIELD DOWN: {s} s', {s: Math.ceil(win)})), W / 2, ty + 54 * k, 'center', dr.dead ? '#a3a78f' : dr.shield ? '#9fc4ff' : (blink(Math.sin(t * 8) > 0) ? '#ff7a5c' : '#ffd0a0'), 13, 700);
		/* the strike's charge */
		const st = dr.strike ? tr('Orbital strike landing in {s} s', {s: Math.ceil(dr.strike.land - t)}) : dr.shield && !dr.dead ? tr('Orbital strike: {p}%', {p: Math.round(dr.charge * 100)}) : '';
		if (st) { if (!dr.strike) bar(W / 2 - tw / 2, ty + 62 * k, tw, 5 * k, dr.charge, cDef); text(st, W / 2, ty + 82 * k, 'center', cDef, 12, 600) }
		/* the beacons, each a letter in its holder's colour; the defenders' respawns */
		const bs = dr.beacons.filter(b => b.phase == dr.phase); bs.forEach((b, i) => { const x = W / 2 + (i ? 1 : -1) * (tw + 30 * k), col = b.contested ? (blink(Math.sin(t * 9) > 0) ? '#ff5a48' : '#a3a78f') : b.held == 'def' ? cDef : b.held == 'att' ? cAtt : '#a3a78f';
			cx.strokeStyle = col; cx.lineWidth = 3 * k; cx.beginPath(); cx.arc(x, ty + 22 * k, 13 * k, -Math.PI / 2, -Math.PI / 2 + Math.abs(b.p) * 6.283); cx.stroke(); text('ABCDEF'[b.i], x, ty + 27 * k, 'center', col, 14, 800) });
		low = ty + (st ? 82 : 54) * k; orbitBar(W / 2 + tw + 60 * k, ty + 14 * k, [tr('Reinforcements: {n}', {n: dr.reinf}), dr.reinf < 20 ? '#ff7a5c' : cDef]);   /* (0.24.0) */
		/* over the field */
		const mk = (p, col, name, sz) => { const q = V.project(C, p, W / Ht); if (!q) return; const x = q[0] * W, y = q[1] * Ht; cx.strokeStyle = col; cx.lineWidth = 2.5 * k; cx.beginPath(); cx.arc(x, y, (sz || 7) * k, 0, 6.283); cx.stroke(); label(name + ' · ' + Math.round(q[2]) + ' m', x, y - 12 * k, col) };
		if (!dr.dead) mk([dr.x, dr.y + 17, dr.z], dr.shield ? '#9fc4ff' : '#ff7a5c', tr('Dreadnought'), 10);
		for (const b of bs) mk([b.x, F.height(b.x, b.z) + 6.5, b.z], b.held == 'def' ? cDef : b.held == 'att' ? cAtt : '#c4c8b8', tr('Uplink {b}', {b: 'ABCDEF'[b.i]}));
		mk([F.CANNON.x, F.CANNON.y + 4, F.CANNON.z], cDef, tr('The cannon'));
		/* in a window, beside the hull: Use plants a charge */
		if (!dr.shield && !dr.dead && me.side == dr.def && me.state == 'alive' && !dr.planted[me.id]) { const b = F.DYN.find(x => x.crawler); if (b) { const [lx, lz] = F.local(b, me.x, me.z); if (Math.hypot(Math.max(0, Math.abs(lx) - b.hw), Math.max(0, Math.abs(lz) - b.hd)) < 4) text(tr('{k}: plant a charge on the hull', {k: g.useKey ? g.useKey() : 'E'}), W / 2, Ht * 0.62, 'center', '#ffd0a0', 15, 700) } } }
	else if (tdm) { const left = S.time - t, last = left < 60 && !S.over;
		text(mmss(left), W / 2, ty + 10 * k, 'center', last ? '#ff8a6a' : '#efc488', 18, 700, MONO);
		for (const [s, x, al, col] of [[MY, W / 2 - 40 * k - tw, 'right', colA], [FOE, W / 2 + 40 * k, 'left', colB]]) { const f = S.score[s] / S.limit; bar(x, ty, tw, 9 * k, f, col); if (s == MY) { bar(x, ty, tw, 9 * k, 0, col); cx.fillStyle = col; cx.fillRect(x + tw * (1 - Math.min(1, f)), ty, tw * Math.min(1, f), 9 * k) }
			text(H.names[s], al == 'right' ? x : x + tw, ty + 26 * k, al == 'right' ? 'left' : 'right', col, 12); text(String(S.score[s]), al == 'right' ? x + tw : x, ty + 34 * k, al, col, 24, 800, MONO) }
		text(S.extra && !S.over ? tr('A tie: one more minute') : tr('First to {n} kills', {n: S.limit}), W / 2, ty + 50 * k, 'center', S.extra ? '#ff8a6a' : '#c4c8b8', 12); low = ty + 50 * k }
	else {
	text(mmss(B.LIMIT - t), W / 2, ty + 10 * k, 'center', '#efc488', 18, 700, MONO);
	bar(W / 2 - 40 * k - tw, ty, tw, 9 * k, S.hull[MY], colA); text(H.names[MY] + ' · ' + Math.round(S.hull[MY] * 100) + '%', W / 2 - 40 * k - tw, ty + 26 * k, 'left', colA, 12);
	bar(W / 2 + 40 * k, ty, tw, 9 * k, S.hull[FOE], colB); text(Math.round(S.hull[FOE] * 100) + '% · ' + H.names[FOE], W / 2 + 40 * k + tw, ty + 26 * k, 'right', colB, 12);
	/* ---- the ring ---- */
	const rr = 17 * k, ry = ty + 52 * k, p = MY == 'A' ? S.ring.p : -S.ring.p;
	cx.lineWidth = 5 * k; cx.strokeStyle = 'rgba(0,0,0,.5)'; cx.beginPath(); cx.arc(W / 2, ry, rr, 0, 6.283); cx.stroke();
	if (p) { cx.strokeStyle = p > 0 ? colA : colB; cx.beginPath(); cx.arc(W / 2, ry, rr, -Math.PI / 2, -Math.PI / 2 + Math.abs(p) * 6.283 * (p > 0 ? 1 : -1), p < 0); cx.stroke() }
	text(S.ring.held == MY ? '▲' : S.ring.held == FOE ? '▼' : '◆', W / 2, ry + 5 * k, 'center', S.ring.held == MY ? colA : S.ring.held == FOE ? colB : '#a3a78f', 14, 700);
	const inRing = Math.hypot(me.x, me.z) < Fd.RING && me.state == 'alive';
	text(S.ring.contested ? tr('CONTESTED') : S.ring.held == MY ? tr('The cannon is ours') : S.ring.held == FOE ? tr('The enemy holds the cannon') : tr('The cannon is unheld'), W / 2, ry + rr + 18 * k, 'center', S.ring.contested ? '#ff7a5c' : '#c4c8b8', 12);
	if (inRing && me.phase <= 0 && !S.ring.contested && S.ring.held != MY) text(tr('Taking the ring…'), W / 2, ry + rr + 34 * k, 'center', '#efc488', 12);
	if (inRing && me.phase > 0) text(tr('Phase-shifted: you can\'t take the ring yet'), W / 2, ry + rr + 34 * k, 'center', '#9fe3ff', 12);
	low = ry + rr + (inRing ? 34 : 18) * k; if (S.ring.held) { const next = B.PULSE - (t - S.ring.lastShot); if (next < 3.2 && next > 0) text(tr('The cannon fires in {s}', {s: Math.ceil(next)}), W / 2, low = ry + rr + 50 * k, 'center', S.ring.held == MY ? colA : colB, 12) }
	orbitBar(W / 2 + 40 * k + tw + 22 * k, ty + 1 * k);   /* (0.24.0) */
	/* (Stage D, Part D10) the turrets over the field: a square in their holder's colour (grey: nobody's yet), and what is left of one that was hit; not
	   far off, unless it is somebody's */
	for (const q of S.guns || []) { if (q.state != 'alive' || me.state != 'alive' || !(me.mods == null || Dm.works(me, 'visor'))) continue; const s = V.project(C, [q.x, q.y + 1.1, q.z], W / Ht); if (!s || (!q.held && s[2] > 60)) continue; const x = s[0] * W, y = s[1] * Ht, col = q.held == MY ? colA : q.held ? colB : '#c4c8b8';
		cx.strokeStyle = col; cx.lineWidth = 2.5 * k; cx.strokeRect(x - 6 * k, y - 6 * k, 12 * k, 12 * k); if (q.hp < q.max) bar(x - 16 * k, y + 11 * k, 32 * k, 4 * k, q.hp / q.max, col); label(tr('Turret') + ' · ' + Math.round(s[2]) + ' m', x, y - 12 * k, col) }
	}
	/* ---- markers over the field: allies' names, the downed, enemies in sight ---- */
	const asp = W / Ht;
	for (const u of S.units) { if (u == me || u.state == 'dead' || u.state == 'pod') continue;
		const pos = [u.x, u.y + (u.rift ? u.h + 0.3 : u.state == 'downed' ? 0.8 : u.crouch ? 1.5 : 2.05), u.z], s = V.project(C, pos, asp); if (!s) continue; const x = s[0] * W, y = s[1] * Ht, d = s[2];
		if (u.side == MY) { if (u.state == 'downed') { const pulse = O.noFlash ? 0.9 : 0.6 + 0.4 * Math.sin(t * 6); cx.fillStyle = 'rgba(120,255,170,' + pulse.toFixed(2) + ')'; cx.fillRect(x - 3 * k, y - 9 * k, 6 * k, 18 * k); cx.fillRect(x - 9 * k, y - 3 * k, 18 * k, 6 * k); text(Math.round(d) + ' m', x, y + 22 * k, 'center', '#9ff5bf', 11) }
			else if (d < 70 && marks) { cx.fillStyle = colA; cx.beginPath(); cx.moveTo(x - 6 * k, y - 6 * k); cx.lineTo(x + 6 * k, y - 6 * k); cx.lineTo(x, y + 1 * k); cx.fill(); if (d < 30 && O.names) text(who(u), x, y - 10 * k, 'center', colA, 11, 500) } }
		else if (marks && u.state == 'alive' && d < 90 && u.phase <= 0 && (g.spotted[u.id] || 0) > t) { cx.strokeStyle = '#ff5a48'; cx.lineWidth = 2 * k; cx.beginPath(); cx.moveTo(x, y - 7 * k); cx.lineTo(x + 6 * k, y); cx.lineTo(x, y + 7 * k); cx.lineTo(x - 6 * k, y); cx.closePath(); cx.stroke() } }
	/* (0.7.0, Part 3 item 2) the suit's figure when any of its modules is hurt, each where it sits: worn amber, broken red and
	   flashing, with what each broken one means; the reserve of air while the seal is broken and the air can't be breathed */
	function suit(bx, by, bw) {
		if (Dm.damaged(me)) { const h = 92 * k, w = 46 * k, x0 = bx + w / 2, y0 = by - 28 * k, P = (a, b) => [x0 + a * w / 2, y0 - b * h], on = blink(Math.sin(t * 9) > -0.2);
			cx.fillStyle = 'rgba(10,14,12,.55)'; cx.fillRect(bx - 6 * k, y0 - h - 10 * k, w + 12 * k, h + 16 * k); cx.fillStyle = 'rgba(196,200,184,.28)';
			const part = (x, y, ww, hh) => { const p = P(x - ww / 2, y + hh / 2); cx.fillRect(p[0], p[1], ww * w / 2, hh * h) }; cx.beginPath(); cx.arc(...P(0, 0.92), 7.5 * k, 0, 6.2832); cx.fill(); part(0, 0.67, 0.9, 0.33); part(-0.66, 0.64, 0.26, 0.38); part(0.66, 0.64, 0.26, 0.38); part(-0.26, 0.24, 0.36, 0.48); part(0.26, 0.24, 0.36, 0.48);
			for (const m of Dm.MODULES) { const d = me.mods[m.id]; if (!d || d.hp >= d.max) continue; const out = !Dm.works(me, m.id); if (out && !on) continue; cx.fillStyle = out ? '#ff5a48' : d.hp < d.max * 0.5 ? '#f2a33a' : '#d9cf8a'; cx.beginPath(); cx.arc(...P(...m.at), (out ? 4.5 : 3.2) * k, 0, 6.2832); cx.fill() }
			let y = y0 - h + 2 * k; for (const id of Dm.broken(me).slice(0, 5)) { const m = Dm.BY[id]; text(tr(m.name) + ': ' + tr(Dm.EFFECT[id]), bx + w + 14 * k, y, 'left', m.critical ? '#ff7a5c' : '#f2a33a', 12, 600); y += 17 * k } }
		const full = B.airOf(me.suit); if (me.air < full - 0.05) { const out = me.air <= 0, c = out || me.air < 15 ? '#ff5a48' : '#9fd0ea'; bar(bx + bw + 16 * k, by, 120 * k, 8 * k, me.air / full, c); text(out ? tr('No air left') : tr('Reserve air: {s} s', {s: Math.ceil(me.air)}), bx + bw + 16 * k, by + 24 * k, 'left', c, 12, 600) }
	}
	/* ---- the right column: the connection, then the feed: below the top buttons where they are on this side, below the orbit's lines, and beside the thumb's buttons ---- */
	let rightY = Math.max(92 * k, tLeft ? skyY + 26 * k : 0); if (tT && !tLeft) rightY = Math.max(rightY, tT.b + 40 * k);
	/* (0.38.0) the connection, in a battle with other people */
	if (g.net) { const q = g.net, bad = q.quiet || q.lost; if (q.rtt != null) text(tr('{n} ms', {n: q.rtt}), W - 24 * k, rightY - 26 * k, 'right', q.rtt > 200 ? '#ff8a6a' : '#a3a78f', 11, 600, MONO);
		let y = Math.max(Ht * 0.24, low + 24 * k); if (bad && !S.over) { mid(tr(q.lost ? 'The room\'s connection is lost: you fight on beside bots' : 'Waiting for the host…'), y, '#ff8a6a', 15, 700); low = y; y += 24 * k }
		if (q.wait && !S.over) { mid(tr('You take this soldier\'s place at its next clone'), y, '#efc488', 15, 700); low = y } }
	/* a title across the middle, as big as fits between the thumb's buttons, below the lines above it */
	const title = (s, y0, col) => { const y = Math.max(y0, low + 36 * k); mid(s, y, col, 30, 800); return y };
	/* ---- the player's own state ---- */
	if (me.state == 'alive') {
		/* the sights: the spread as a ring (wider hip-fired, moving, narrower crouched and aiming) */
		const Wp = B.WEAPONS[me.weapon], Ws = me.suit.w[me.weapon], spr = B.spreadOf(me, g.moving) * Math.PI / 180, SI = Ws.sight, fy = 1 / Math.tan(C.fov * Math.PI / 360), r = Math.max(4 * k, Math.tan(spr) * fy * Ht / 2) + (g.bloom || 0) * 10 * k;
		const X = W / 2, Y = Ht / 2, on = Wp.charge ? Math.min(1, me.charge / Wp.charge.full) : 0, venting = Wp.heat && me.vent > 0, rc = venting ? '#ff5a48' : on > 0 && Wp.charge.over ? css(Ar.chargeCol(me.weapon, me.charge)) : RETCOL[O.retCol] || RETCOL.white;
		/* (0.5.0) the scope: the world seen through its glass, dark round it, its cross and the marks for a slug's fall */
		if (C.scope) { const R = Ht * 0.42; cx.fillStyle = '#050605'; cx.beginPath(); cx.rect(0, 0, W, Ht); cx.moveTo(X + R, Y); cx.arc(X, Y, R, 0, 6.2832, true); cx.fill('evenodd'); cx.strokeStyle = '#1b1e1b'; cx.lineWidth = 8 * k; cx.beginPath(); cx.arc(X, Y, R, 0, 6.2832); cx.stroke();
			cx.strokeStyle = 'rgba(10,14,12,.9)'; cx.lineWidth = 1.5 * k; cx.beginPath(); cx.moveTo(X - R, Y); cx.lineTo(X - 8 * k, Y); cx.moveTo(X + 8 * k, Y); cx.lineTo(X + R, Y); cx.moveTo(X, Y - R); cx.lineTo(X, Y - 8 * k); cx.moveTo(X, Y + 8 * k); cx.lineTo(X, Y + R); for (let i = 1; i < 5; i++) { cx.moveTo(X - (12 - i) * k, Y + i * R * 0.12); cx.lineTo(X + (12 - i) * k, Y + i * R * 0.12) } cx.stroke(); cx.fillStyle = '#ff6a4f'; cx.beginPath(); cx.arc(X, Y, 1.8 * k, 0, 6.2832); cx.fill() }
		cx.strokeStyle = rc; cx.lineWidth = (on >= 1 ? 2.5 : 1.5) * k; g.ladder = null;
		const dot = (c, q) => { cx.fillStyle = c; cx.beginPath(); cx.arc(X, Y, q * k, 0, 6.2832); cx.fill() }, circle = q => { cx.beginPath(); cx.arc(X, Y, q, 0, 6.2832); cx.stroke() };
		if (C.scope) {}
		else if (g.ads && SI != 'brace' && SI != 'scope') {
			/* (0.29.0, Part 3c item 2) the ladder: its post at the middle, and below it a mark for each of its distances, where a foe that far
			   off on level ground must sit for the grenade to land at their feet (fp-arms.js ladderOf); g.ladder says where, for the tests */
			if (SI == 'ladder') { const key = me.weapon + ':' + S.g + ':' + S.air + ':' + (me.crouch ? 1 : 0), L = H.ladder && H.ladder.key == key ? H.ladder : (H.ladder = {key, marks: Ar.ladderOf(me.weapon, B.eyeH(me), S)});
				const ys = L.marks.filter(q => q.a != null).map(q => ({m: q.m, y: Y + Math.tan(q.a) * fy * Ht / 2})), y1 = ys.length ? ys[ys.length - 1].y + 8 * k : Y + 30 * k;
				cx.strokeStyle = 'rgba(232,236,210,.85)'; cx.lineWidth = 1.5 * k; cx.beginPath(); for (const x of [-12, 12]) { cx.moveTo(X + x * k, Y - 6 * k); cx.lineTo(X + x * k, y1) } cx.stroke();
				for (const q of ys) { cx.beginPath(); cx.moveTo(X - 12 * k, q.y); cx.lineTo(X + 12 * k, q.y); cx.stroke(); text(String(q.m), X - 17 * k, q.y + 4 * k, 'right', '#e8ecd2', 11, 600, MONO) }
				dot('#ffb85a', 2); g.ladder = ys.map(q => ({m: q.m, dy: q.y - Y})) }
			else if (SI == 'iron' && Wp.ghost) { if (!C.fp) circle(13 * k); dot('#f4efe2', 2) }   /* (0.28.0: a ghost ring and its bead) */
			else if (SI == 'iron') { if (!C.fp) { cx.beginPath(); cx.moveTo(X - 9 * k, Y + 8 * k); cx.lineTo(X - 9 * k, Y); cx.lineTo(X - 4 * k, Y); cx.moveTo(X + 9 * k, Y + 8 * k); cx.lineTo(X + 9 * k, Y); cx.lineTo(X + 4 * k, Y); cx.stroke() } dot('#b9ffc6', 2) }
			else if (SI == 'ring') { cx.strokeStyle = 'rgba(88,240,176,.9)'; if (!C.fp) circle(Math.max(r, 12 * k)); dot('#58f0b0', 1.6) }
			else if (SI == 'optic') { circle(Math.max(r, 9 * k)); dot(rc, 1.8) }
			else { if (!C.fp) circle(Math.max(r, 11 * k)); dot(SI == 'amber' ? '#ffb63d' : '#ff4a3a', 2.2) } }
		/* (0.9.0) from the hip: the player's shape for the spread: a cross, a dot in the spread's ring, or the ring alone */
		else if (O.reticle == 'dot') { cx.lineWidth = 1 * k; cx.globalAlpha = 0.55; circle(r); cx.globalAlpha = 1; dot(rc, 2.2) }
		else if (O.reticle == 'circle') circle(r);
		else for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { cx.beginPath(); cx.moveTo(W / 2 + dx * r, Ht / 2 + dy * r); cx.lineTo(W / 2 + dx * (r + 8 * k), Ht / 2 + dy * (r + 8 * k)); cx.stroke() }
		/* a charge as a ring filling round the sights; a gatling's barrels coming up to speed */
		if (on > 0) { const q = (C.scope ? 34 : 24) * k; cx.lineWidth = 3 * k; cx.strokeStyle = 'rgba(0,0,0,.35)'; circle(q); cx.strokeStyle = Wp.charge.over ? rc : on >= 1 ? '#8fd0ff' : '#cfe6ff'; cx.beginPath(); cx.arc(X, Y, q, -Math.PI / 2, -Math.PI / 2 + on * 6.2832); cx.stroke() }
		if (Wp.spin && me.spin > 0.02 && me.spin < 1) { cx.lineWidth = 2.5 * k; cx.strokeStyle = 'rgba(239,196,136,.9)'; cx.beginPath(); cx.arc(X, Y, 26 * k, Math.PI / 2 - me.spin * 0.8, Math.PI / 2 + me.spin * 0.8); cx.stroke() }
		if (O.hitMarks && t - (g.hitAt || -9) < 0.18) { cx.strokeStyle = g.hitHead ? '#ffcf5c' : '#ffffff'; cx.lineWidth = 2 * k; for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { cx.beginPath(); cx.moveTo(W / 2 + dx * 6 * k, Ht / 2 + dy * 6 * k); cx.lineTo(W / 2 + dx * 12 * k, Ht / 2 + dy * 12 * k); cx.stroke() } }
		/* (Stage D, Part D10) a rocket's lock: four corners closing on the target, then red with a diamond in them, and in words under the sights
		   (clear of the charge's line at 0.62, however large the HUD); g.lock says what was drawn, for the tests */
		g.lock = null;
		if (Wp.lock && me.lock != null) { const q = Lk.find(S, MY, me.lock), s = q && V.project(C, [q.x, q.y, q.z], W / Ht), on = me.lockK >= 1;
			if (s) { const x = s[0] * W, y = s[1] * Ht, h = Math.min(Ht * 0.3, Math.max(14 * k, q.r / Math.max(1, s[2]) * fy * Ht / 2)) * (1 + 0.4 * (1 - me.lockK)), a = h * 0.4, col = on ? '#ff5a48' : '#ffcf5c';
				const box = () => { cx.beginPath(); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { cx.moveTo(x + i * h, y + j * (h - a)); cx.lineTo(x + i * h, y + j * h); cx.lineTo(x + i * (h - a), y + j * h) } if (on) { const v = 6 * k; cx.moveTo(x, y - v); cx.lineTo(x + v, y); cx.lineTo(x, y + v); cx.lineTo(x - v, y); cx.closePath() } cx.stroke() };
				cx.strokeStyle = 'rgba(0,0,0,.6)'; cx.lineWidth = 5 * k; box(); cx.strokeStyle = col; cx.lineWidth = 2.5 * k; box(); g.lock = {x, y, h, on} }
			text(tr(on ? 'Locked on' : 'Locking on…'), W / 2, Math.min(Ht / 2 + 52 * k, Ht * 0.62 - 22 * k), 'center', on ? '#ff8a6a' : '#ffcf5c', 13, 700) }
		/* where hits came from */
		for (const h of O.hurtArcs ? g.hurtFrom || [] : []) { const age = t - h.t; if (age > 1.2) continue; const a = Math.atan2(h.x - me.x, h.z - me.z) - g.yaw; cx.strokeStyle = 'rgba(255,70,50,' + (1 - age / 1.2).toFixed(2) + ')'; cx.lineWidth = 5 * k; cx.beginPath(); cx.arc(W / 2, Ht / 2, 70 * k, -Math.PI / 2 + a - 0.3, -Math.PI / 2 + a + 0.3); cx.stroke() }
		/* shield and armour */
		const bx = 24 * k, by = Ht - 64 * k, bw = 250 * k;
		bar(bx, by, bw, 8 * k, me.sh / me.suit.sh, '#7fd8ff'); bar(bx, by + 12 * k, bw, 12 * k, me.hp / me.suit.hp, me.hp < me.suit.hp * 0.35 ? '#ff6a4f' : '#e6e8e0');
		text(Math.ceil(me.sh) + ' · ' + Math.ceil(me.hp), bx, by - 8 * k, 'left', '#c4c8b8', 12, 600, MONO);
		text((me.suit.inj ? '✚ ' + me.inj + '   ' : '') + '● ' + me.nades, bx, by + 44 * k, 'left', '#c4c8b8', 13, 600, MONO);
		/* (0.3.0) the cloak's charge, and the cloak on */
		if (me.suit.cloak) { bar(bx + 120 * k, by + 36 * k, 80 * k, 5 * k, me.cloakE / me.suit.cloak, me.cloaked ? '#b9a6ff' : '#6d6496'); if (me.cloaked) text(tr('Cloaked'), bx + 210 * k, by + 44 * k, 'left', '#b9a6ff', 12) }
		if (me.cloaked) { cx.fillStyle = 'rgba(150,130,255,.08)'; cx.fillRect(0, 0, W, Ht) }
		suit(bx, by, bw);
		/* the weapon */
		const am = me.ammo[me.weapon];
		text(tr(Wp.name), W - 24 * k, Ht - 66 * k, 'right', '#c4c8b8', 12);
		if (Wp.charge && !g.charged1) text(tr('Hold to charge, let go to fire'), W - 24 * k, Ht - 84 * k, 'right', '#9fd0ea', 12, 500);
		if (Wp.heat) { const hc = venting ? '#ff5a48' : me.heat > 0.7 ? '#ff9a5c' : '#efc488'; text(Math.round(me.heat * 100) + '%', W - 24 * k, Ht - 38 * k, 'right', hc, 24, 700, MONO); bar(W - 174 * k, Ht - 28 * k, 150 * k, 6 * k, me.heat, hc); text(venting ? tr('Venting: {s} s', {s: me.vent.toFixed(1)}) : tr('Heat'), W - 24 * k, Ht - 8 * k, 'right', hc, 11) }
		else text(am.mag + ' / ' + am.res, W - 24 * k, Ht - 38 * k, 'right', am.mag <= Ws.mag * 0.2 ? '#ff8a6a' : '#efc488', 24, 700, MONO);
		/* (0.27.0, Part 3c item 11) the rounds themselves above the count: a burst rifle's in its bursts of three, a revolver's five
		   chambers (the next to fire at the top); g.rounds says what was drawn, for the tests */
		g.rounds = null;
		if (Wp.burst && Ws.mag) { const n = Wp.burst.n, w = 3 * k, gap = 2 * k, grp = 6 * k, groups = Math.ceil(Ws.mag / n), x1 = W - 24 * k, y = Ht - 104 * k, h = 11 * k; let x = x1;
			for (let i = Ws.mag - 1; i >= 0; i--) { x -= w; cx.fillStyle = i < am.mag ? '#efc488' : 'rgba(0,0,0,.45)'; cx.fillRect(x, y, w, h); x -= i % n == 0 ? grp : gap }
			g.rounds = {kind: 'bursts', groups, left: am.mag} }
		else if (Wp.dump && Ws.mag) { const n = Ws.mag, R0 = 13 * k, X0 = W - 24 * k - R0 - 5 * k, Y0 = Ht - 104 * k;
			cx.fillStyle = 'rgba(0,0,0,.45)'; cx.beginPath(); cx.arc(X0, Y0, R0 + 6 * k, 0, 6.2832); cx.fill();
			for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 6.2832 / n, full = i < am.mag; cx.beginPath(); cx.arc(X0 + Math.cos(a) * R0, Y0 + Math.sin(a) * R0, 4.5 * k, 0, 6.2832); cx.fillStyle = full ? '#efc488' : 'rgba(20,20,20,.9)'; cx.fill(); cx.lineWidth = 1 * k; cx.strokeStyle = '#c4c8b8'; cx.stroke() }
			g.rounds = {kind: 'cylinder', chambers: n, left: am.mag} }
		/* (0.28.0) a weapon loaded a round at a time: its rounds in a row, each filled as it goes in (the shotgun's six shells) */
		/* (0.29.0: a grenade launcher's grenades, wider, olive with a lit band) */
		else if (Wp.load && Ws.mag) { const gr = !!Wp.arm, n = Ws.mag, w = (gr ? 10 : 7) * k, h = 15 * k, gap = 3 * k, x1 = W - 24 * k, y = Ht - 108 * k;
			for (let i = 0; i < n; i++) { const x = x1 - (n - i) * (w + gap), full = i < am.mag; cx.fillStyle = full ? (gr ? '#6f7d45' : '#c8553a') : 'rgba(0,0,0,.45)'; cx.fillRect(x, y, w, h); if (full) { cx.fillStyle = '#d9b45a'; cx.fillRect(x, y + h - 4 * k, w, 4 * k); if (gr) { cx.fillStyle = '#ffa040'; cx.fillRect(x, y + 4 * k, w, 2 * k) } } cx.lineWidth = 1 * k; cx.strokeStyle = 'rgba(200,204,190,.7)'; cx.strokeRect(x, y, w, h) }
			g.rounds = {kind: gr ? 'grenades' : 'shells', n, left: am.mag, loading: !!me.loading} }
		/* (0.30.0, Part 3c item 11) a neutron lancer's charge: a bar filling violet over its 4 s, white once a round is in; and, braced
		   as it is, a word when it can't fire (sprinting, or off the ground) */
		else if (Wp.pierce && Ws.mag) { const ck = B.coilK(me), ready = ck >= 1, bw = 150 * k, x0 = W - 24 * k - bw, y = Ht - 106 * k, h = 9 * k;
			cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillRect(x0 - 2 * k, y - 2 * k, bw + 4 * k, h + 4 * k); cx.fillStyle = ready ? '#f4f0ff' : '#9a6cff'; cx.fillRect(x0, y, bw * ck, h);
			for (let i = 1; i < 6; i++) { cx.fillStyle = 'rgba(0,0,0,.55)'; cx.fillRect(x0 + bw * i / 6 - 0.5 * k, y, 1 * k, h) }
			text(tr(ready ? 'Ready' : am.res > 0 || me.reload > 0 ? 'Charging' : 'Out of rounds'), x0 - 8 * k, y + h, 'right', ready ? '#f4f0ff' : '#b89cff', 11, 600);
			if (me.unbraced && ready) text(tr('Feet on the ground to fire'), W / 2, Ht / 2 + 52 * k, 'center', '#d8ccff', 12);
			g.rounds = {kind: 'charge', k: ck, ready, unbraced: !!me.unbraced} }
		/* (0.32.0, Part 3d items 1 and 13) the Retro Carbine: its rounds in their columns (two in a magazine, more in a drum or cassette), the
		   next at the right; and the way it fires, marked over them (AUTO or SINGLE, lit a moment when changed) */
		else if (Wp.modes && Ws.mag) { const n = Ws.mag, cols = n > 60 ? 4 : n > 40 ? 3 : 2, per = Math.ceil(n / cols), w = Math.max(2, (n > 40 ? 2 : 3) * k), h = 4 * k, gx = 1 * k, x1 = W - 24 * k, y0 = Ht - 104 * k - cols * (h + gx);
			for (let i = 0; i < n; i++) { const c = i % cols, r = Math.floor(i / cols), x = x1 - (per - r) * (w + gx); cx.fillStyle = i < am.mag ? '#efc488' : 'rgba(0,0,0,.45)'; cx.fillRect(x, y0 + c * (h + gx), w, h) }
			const md = B.modeOf(me), fresh = t - (me.modeAt == null ? -9 : me.modeAt) < 0.8; text(tr(md == 'semi' ? 'Single' : 'Automatic'), W - 24 * k, y0 - 6 * k, 'right', fresh ? '#ffffff' : md == 'semi' ? '#9fd0ea' : '#efc488', 11, 700);
			g.rounds = {kind: 'magazine', n, cols, left: am.mag, mode: md, feed: Ws.feedT || 'magazine'} }
		if (Wp.heat) {}
		else if (Wp.pierce) {}
		else if (me.reload > 0) { if (!Wp.load) bar(W - 174 * k, Ht - 24 * k, 150 * k, 4 * k, 1 - me.reload / (me.reloadT || Wp.reload / (Ws.quick || 1)), '#efc488');   /* (0.28.0: a tier that loads faster; shells are shown going in) */ text(tr('Reloading'), W - 24 * k, Ht - 30 * k + 28 * k, 'right', '#efc488', 11) }
		else if (am.mag == 0 && am.res == 0) text(tr('Out of rounds'), W - 24 * k, Ht - 8 * k, 'right', '#ff8a6a', 11);
		/* reviving */
		const gun = Gn.near(S, me);
		if (me.reviving) { const f = me.reviveT / B.REVIVE; cx.strokeStyle = '#9ff5bf'; cx.lineWidth = 4 * k; cx.beginPath(); cx.arc(W / 2, Ht / 2 + 60 * k, 16 * k, -Math.PI / 2, -Math.PI / 2 + f * 6.283); cx.stroke(); text(tr('Injecting…'), W / 2, Ht / 2 + 92 * k, 'center', '#9ff5bf', 12) }
		else if (g.nearDowned && me.inj > 0) text(g.hint('revive'), W / 2, Ht / 2 + 70 * k, 'center', '#9ff5bf', 13)
		/* (Stage D, Part D10) beside a turret: how to take it; how far that is */
		else if (gun && gun.p > 0 && gun.to == MY) { cx.strokeStyle = '#efc488'; cx.lineWidth = 4 * k; cx.beginPath(); cx.arc(W / 2, Ht / 2 + 60 * k, 16 * k, -Math.PI / 2, -Math.PI / 2 + Math.min(1, gun.p) * 6.283); cx.stroke(); text(tr('Taking the turret…'), W / 2, Ht / 2 + 92 * k, 'center', '#efc488', 12) }
		else if (gun) text(g.hint('turret'), W / 2, Ht / 2 + 70 * k, 'center', '#efc488', 13)
		else if (me.repairing) text(tr(me.repairing == me.id ? 'Repairing your suit…' : 'Repairing…'), W / 2, Ht / 2 + 70 * k, 'center', '#9ff5bf', 13)
		else if (g.nearHurt) text(g.hint('repair'), W / 2, Ht / 2 + 70 * k, 'center', '#9ff5bf', 13)
		else if (g.ownHurt) text(g.hint('mend'), W / 2, Ht / 2 + 70 * k, 'center', '#c4c8b8', 13)
		if (me.phase > 0) { cx.fillStyle = 'rgba(120,200,255,' + (0.12 * me.phase / B.PHASE).toFixed(3) + ')'; cx.fillRect(0, 0, W, Ht) }
		/* hurt: the edges red */
		const hurt = Math.max(0, 1 - (t - me.hurtAt) / 0.7) * 0.5 + (me.hp < me.suit.hp * 0.35 ? 0.25 + (O.noFlash ? 0.05 : 0.1 * Math.sin(t * 5)) : 0);
		if (hurt > 0.01) { const gr = cx.createRadialGradient(W / 2, Ht / 2, Ht * 0.35, W / 2, Ht / 2, Ht * 0.85); gr.addColorStop(0, 'rgba(160,0,0,0)'); gr.addColorStop(1, 'rgba(160,10,0,' + hurt.toFixed(2) + ')'); cx.fillStyle = gr; cx.fillRect(0, 0, W, Ht) }
	} else if (me.state == 'downed') {
		cx.fillStyle = 'rgba(70,0,0,.45)'; cx.fillRect(0, 0, W, Ht);
		const y0 = title(tr('VITAL SIGNS FAILING'), Ht * 0.38, '#ff5a48');
		mid(String(Math.max(0, Math.ceil(me.downT))), y0 + 48 * k, '#ffb0a0', 34, 700, MONO);
		const medic = S.units.find(m => m.reviving == me.id);
		const wait = medic ? tr('{n} is coming with the injector', {n: who(medic)}) : tr('Wait for a medic, or give up and come back as a clone');
		mid(wait, y0 + 84 * k, '#e6e8e0', 14);
		if (t - me.downAt >= 3) mid(g.hint('giveup'), y0 + 110 * k, '#c4c8b8', 13);
	} else if (me.state == 'dead' || me.state == 'pod') {
		if (me.state == 'dead') { cx.fillStyle = 'rgba(10,10,12,.5)'; cx.fillRect(0, 0, W, Ht);
			const y0 = title(tr('VITALS TERMINATED'), Ht * 0.3, '#ff5a48');
			const how = {explosive: 'An explosive', head: 'A shot to the head', twice: 'Downed a second time', executed: 'Finished while downed', bled: 'Bled out', gaveup: 'Gave up', air: 'Out of air'}[me.termHow] || '';
			const by = me.termBy && B.byId(S, me.termBy); mid((how ? tr(how) : '') + (by && me.termHow != 'bled' && me.termHow != 'gaveup' ? ' · ' + who(by) : ''), y0 + 30 * k, '#c4c8b8', 14);
			mid(tr('Clone ready in {s}', {s: Math.max(0, Math.ceil(me.respawn))}), y0 + 62 * k, '#efc488', 16, 700) }
		else text(tr('Drop pod falling…'), W / 2, Ht * 0.3, 'center', '#efc488', 20, 700);
	}
	/* (0.13.0) where there's no air (Habitat Ring's breaches): whether the seal holds */
	/* (0.15.0) stunned by a Harrow's scream: the screen washed white, fading */
	if (me.stunT > 0 && me.state == 'alive') { cx.fillStyle = 'rgba(230,235,255,' + (Math.min(0.55, me.stunT * 0.2)).toFixed(2) + ')'; cx.fillRect(0, 0, W, Ht); text(tr('Stunned'), W / 2, Ht * 0.42, 'center', '#1a1f24', 22, 800) }
	if (me.vac && me.state == 'alive') { const ok = Dm.works(me, 'seal'); if (ok && !(S.F.VACUUM && S.F.VACUUM.length)) {} else   /* (0.14.0: "seal holding" only where a place has airless stretches; not all through a battle on an airless world) */ text(tr(ok ? 'NO AIR · seal holding' : 'NO AIR · seal broken: on your reserve'), W / 2, Math.max(92 * k, low + 20 * k), 'center', ok ? '#9fd0ea' : '#ff5a48', 13, 700) }
	/* ---- the radio and the feed ---- */
	/* (its place on the screen is chat's and voice's to count on, fp-chat.js: what reaches down into it takes a line of it, and it stands beside buttons) */
	let ly = Ht * 0.42, rx = colX; if (tT && tT.l < W / 2 && tT.b > ly - 12 * k && colY + 4 * k > ly + 25 * k) rx = Math.max(rx, tT.r + 8 * k, colY > ly && colR > tT.r ? colR + 8 * k : 0); else ly = Math.max(ly, colY + 4 * k);
	if (midL < rx + 330 * k) ly = Math.max(ly, low + 16 * k);
	/* (the latest that find a place there) */
	const says = O.radio > 0 ? g.radio.slice(-O.radio).filter(r => t - r.t <= 8) : []; font(13, 500); const long = says.map(r => cx.measureText('◢ ' + r.text).width), at = []; for (let y = ly; y < Ht * 0.42 + (O.radio * 20 - 19) * k; y += 20 * k) if (free(rx, rx + Math.max(0, ...long), y)) at.push(y);
	(at.length ? says.slice(-at.length) : []).forEach((r, i) => { cx.globalAlpha = Math.min(1, (8 - (t - r.t)) / 1.5); text('◢ ' + r.text, rx, at[i], 'left', '#d9e8c8', 13, 500) }); cx.globalAlpha = 1;
	let fy2 = Math.max(rightY, orbY ? orbY + 6 * k : 0); const fr = tG && tG.l > W / 2 && tG.t < fy2 + 80 * k ? tG.l - 8 * k : W - 24 * k; if (midR > fr - 280 * k) fy2 = Math.max(fy2, low + 16 * k);
	for (const f of O.feed ? S.kills.slice(-5) : []) { const age = t - f.t; if (age > 7) continue; const a = B.byId(S, f.by), b = B.byId(S, f.of); if (!a || !b) continue;
		cx.globalAlpha = Math.min(1, (7 - age) / 1.5); font(12, 600); cx.textAlign = 'right'; const nb = who(b), na = who(a), mark = f.term ? '  ✖  ' : '  ↓  ';
		const wb = cx.measureText(nb).width, wm = cx.measureText(mark).width, all = wb + wm + cx.measureText(na).width; while (!free(fr - all, fr, fy2)) fy2 += 18 * k; text(nb, fr, fy2, 'right', b.side == MY ? colA : colB, 12); text(mark, fr - wb, fy2, 'right', '#c4c8b8', 12); text(na, fr - wb - wm, fy2, 'right', a.side == MY ? colA : colB, 12); fy2 += 18 * k } cx.globalAlpha = 1;
	/* ---- (0.4.1) the mouse not held: a click takes it ---- */
	/* (0.25.0) standing in an enemy's marked strike: the seconds left to get out */
	if (S.calls && me.state == 'alive') { const q = S.calls.strikes.find(q => !q.done && q.side != me.side && Math.hypot(me.x - q.x, me.z - q.z) < Sr().CALL.R); if (q) text(tr('Orbital strike! Get out of the circle: {s} s', {s: Math.max(0, q.land - t).toFixed(1)}), W / 2, Ht * 0.3, 'center', blink(Math.sin(t * 10) > 0) ? '#ff5a48' : '#ffd0a0', 18, 800) }
	/* (0.26.0) standing on an enemy's strafing line before its fire has passed */
	if (S.calls && S.calls.runs && me.state == 'alive') { const K = Sr().CALL, q = S.calls.runs.find(q => { if (q.done || q.side == me.side) return false; const p = Sr().against(q, me.x, me.z); return p.off < K.WIDE + 1 && Math.abs(p.along) < K.LEN / 2 + 1 && p.along >= Sr().front(q, t) });
		if (q) text(tr('Strafing run! Get off the line'), W / 2, Ht * 0.3 + 24 * k, 'center', blink(Math.sin(t * 10) > 0) ? '#ff5a48' : '#ffd0a0', 18, 800) }
	if (g.needClick) { font(15, 700); const msg = tr('Click to take the mouse'), w = cx.measureText(msg).width + 28 * k; cx.fillStyle = 'rgba(8,10,8,.72)'; cx.fillRect(W / 2 - w / 2, Ht * 0.62 - 20 * k, w, 30 * k); text(msg, W / 2, Ht * 0.62, 'center', '#efc488', 15, 700) }
	/* ---- the hints, for the first moments ---- */
	/* ---- (0.9.0) the sounds' captions ---- */
	if (g.caps && g.caps.length) { let cy = Ht * 0.72; for (const c of g.caps) { const age = t - c.t; if (age > 3 || age < 0) continue; cx.globalAlpha = Math.min(1, (3 - age) / 0.8); text('[' + c.text + ']', W / 2, cy, 'center', '#f0e6c8', 13, 600); cy += 19 * k } cx.globalAlpha = 1 }
	if (g.hints && O.hints && t < 14) { let hy = Ht - 120 * k; for (const h of g.hints) { text(h, W / 2, hy, 'center', 'rgba(230,232,224,' + Math.min(1, (14 - t) / 2).toFixed(2) + ')', 13, 500); hy += 18 * k } }
	/* ---- the scores ---- */
	if (g.scores) { const rows = s => S.units.filter(u => u.side == s && !u.rift).sort((a, b) => B.score(b) - B.score(a)), bw = 560 * k, x0 = W / 2 - bw / 2; let y = Ht * 0.2;
		cx.fillStyle = 'rgba(8,10,8,.86)'; cx.fillRect(x0 - 16 * k, y - 26 * k, bw + 32 * k, bwk ? 200 * k : 410 * k);
		for (const s of bwk ? ['A'] : [MY, FOE]) { text(H.names[s] + (tdm ? ' · ' + S.score[s] : ''), x0, y, 'left', s == MY ? colA : colB, 14, 700); text(tr('Kills') + '  ' + tr('Assists') + '  ' + tr('Downed') + '  ' + tr('Revives') + '  ' + tr('Points'), x0 + bw, y, 'right', '#a3a78f', 11); y += 20 * k;
			for (const u of rows(s)) { text((u == me ? '▸ ' : '') + who(u), x0, y, 'left', u == me ? '#efc488' : '#e6e8e0', 12, u == me ? 700 : 500); text([u.pts.kills, u.pts.assists, u.pts.deaths, u.pts.revives, B.score(u)].map(v => String(v).padStart(4)).join('   '), x0 + bw, y, 'right', '#c4c8b8', 12, 500, MONO); y += 18 * k } y += 14 * k } }
	/* ---- the end ---- */
	if (S.over) { cx.fillStyle = 'rgba(0,0,0,.4)'; cx.fillRect(0, Ht * 0.4, W, 90 * k); const won = S.winner == MY;
		text(won ? tr('VICTORY') : !S.winner ? tr('A DRAW') : tr('DEFEAT'), W / 2, Ht * 0.4 + 46 * k, 'center', won || !S.winner ? '#efc488' : '#ff7a5c', 36, 800);
		text(S.raid ? tr(S.how == 'looted' ? (S.raid.kind == 'points' ? 'The raiders stripped the port.' : 'The raiders got away with the stockpile.') : S.how == 'time' ? 'The raiders gave up on the stockpile.' : 'The raid is driven off.') : S.dr ? tr(S.how == 'destroyed' ? 'The Dreadnought was destroyed.' : S.how == 'cannon' ? 'The Dreadnought wrecked the cannon.' : 'The defenders ran out of reinforcements.') : bwk ? (won ? tr('The beacon held against all six waves.') : S.how == 'walker' ? tr('The Hivewalker reached the beacon.') : tr('The seed was planted three times: the beacon is lost.')) : tdm ? tr('{a} kills to {b}', {a: S.score[MY], b: S.score[FOE]}) : S.how == 'sunk' ? (won ? tr('Their carrier is gone.') : tr('Our carrier is gone.')) : tr('Time: decided on the carriers\' hulls.'), W / 2, Ht * 0.4 + 74 * k, 'center', '#e6e8e0', 14) }
	if (g.paused) { cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillRect(0, 0, W, Ht) }
	/* (0.19.1) the input readout, F8: top left, over everything */
	const ro = g.readout && g.readout(); if (ro) { const lh = 15 * k; cx.fillStyle = 'rgba(0,0,0,0.78)'; cx.fillRect(8 * k, 8 * k, 470 * k, (ro.length + 0.6) * lh);
		ro.forEach((l, n) => text(l, 14 * k, 8 * k + (n + 1) * lh, 'left', n < 4 ? '#ffe08a' : '#d6dccb', 11, n < 4 ? 700 : 400, 'monospace')) }
}
/* ---------- a touch screen's buttons along the top (fp-game.js's, in a box of their own inside #fpTouch) ----------
   In as many columns as fit beside the middle's lines, at the left (left-handed: at the right); on a screen held upright, where none fit, in rows
   under them. Bigger buttons (the settings) are held back so far that they do not reach down into the radio's lines.
   o: {scale (the HUD's), size (the buttons'), lh}. Says where they and the thumb's are, for draw's g.touch; null while hidden */
function touchTop(touch, box, o) {
	if (touch.hidden || !box) return null; const st = box.style;
	const w = innerWidth, h = innerHeight, k = Math.min(w / 1280, h / 720) * o.scale, all = [...touch.children].filter(b => b != box && !b.hidden).length + 1, high = 76 + Math.ceil(all / 3) * 50, set = (a, v, q) => { q = q || st; if (q[a] !== v) q[a] = v };   /* (Fire takes two places) */
	/* the thumb's buttons no bigger than leaves them all on the screen (at 150% on a phone the first row was above its edge) */
	const z = Math.min(o.size, Math.max(Math.min(1, o.size), Math.floor((h - 30) / high * 100) / 100)); set('zoom', String(z), touch.style);
	const n = [...box.children].filter(b => !b.hidden).length, room = w / 2 - 290 * k - 8;
	let zt = z, cols = 0; for (; ; zt -= 0.05) { cols = Math.min(n, Math.floor((room / zt - 8 + 6) / 66)); const rows = Math.ceil(n / Math.max(1, cols)); if (cols < 2 || zt <= Math.min(z, 1) + 1e-6 || (8 + rows * 50 - 6) * zt <= h * 0.42 + 1) break }
	const up = cols < 2; if (up) { zt = z; cols = Math.max(1, Math.min(n, Math.floor((w / zt - 16 + 6) / 66))) }
	set('zoom', String(+(zt / z).toFixed(3))); set('gridTemplateColumns', 'repeat(' + cols + ',60px)'); set('left', o.lh ? 'auto' : 'max(8px,env(safe-area-inset-left))'); set('right', o.lh ? 'max(8px,env(safe-area-inset-right))' : 'auto');
	set('top', up ? Math.round(235 * k / zt) + 'px' : 'max(8px,env(safe-area-inset-top))');
	const c = document.getElementById('fpHUD'), f = c.width / w, r = es => { const q = es.filter(b => !b.hidden).map(b => b.getBoundingClientRect()).filter(q => q.width); return q.length ? {l: Math.min(...q.map(q => q.left)) * f, t: Math.min(...q.map(q => q.top)) * f, r: Math.max(...q.map(q => q.right)) * f, b: Math.max(...q.map(q => q.bottom)) * f} : null };
	const top = r([...box.children]), grid = r([...touch.children].filter(b => b != box)); return top && grid ? {top, grid} : null;
}
const RiftFpHud = {draw, touchTop, mmss, WXN, RETCOL};
if (isNode) module.exports = RiftFpHud; else root.RiftFpHud = RiftFpHud;
})(typeof window != 'undefined' ? window : globalThis);
