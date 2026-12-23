/* ===== Rifthelm: Flashpoint: the armoury's view of a weapon (docs/plan-flashpoint.md Part 3d, item 14) =====
   (0.34.0) The fitting screen shows the weapon in the slot looked at, turning slowly, drawn by a renderer of its own (as
   Rifthelm's shop shows a ship in a paint): its model as it is fitted, with its sight and, for the Retro Carbine, what
   feeds it. Still where motion is reduced or power is low.
   The Retro Carbine's view has a "Cutaway" switch. It shows the blueprint's own section (the owner's drawing,
   docs/flashpoint-arms/rifle-blueprint.png, in its own pixels, as fp-models.js takes the rifle's outline) with the
   mid-stroke cycle running thirty times slower than it fires: the hammer let go and cocked again, the forward assembly
   and its rod driven back by the gas and stopped at its shoulder, the rear assembly pushed on alone against the return
   spring in the stock and caught again, the rod's spring in the rear assembly squeezed and stretched, the case drawn back
   and thrown up out of the top, the next rounds rising and the top one pushed home; each step of Part 3d's cycle named
   under it. Where motion is reduced, a button steps through them instead.
   at(ms) and phaseAt(ms) are the cycle's places, pure (the tests'): the forward assembly's and rear assembly's travel in
   the drawing's pixels (0.7 mm each), the hammer's angle, the rounds and the case.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
/* ---------- the cycle, in the drawing's pixels (Part 3d, "How it works" and item 9's table) ---------- */
const CYC = 135;   /* ms a shot (0.135 s) */
const GAP = 14;    /* the free centimetre before the forward assembly meets the rear one (its cam unlocking the bolt) */
const FWD = 57;    /* the forward assembly's travel: 4 cm, to its shoulder */
const REAR = 71;   /* the rear assembly's: 5 cm, all the stock's spring leaves it */
const MEET = FWD - GAP;
const SLOW = 30, REST = 1500;   /* the cutaway runs 30 times slower (4 s a shot) and rests 1.5 s between shots */
const sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), span = (t, a, b) => sm((t - a) / (b - a)), out = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) * (1 - x);
const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x;
/* the steps of the cycle, from when each begins (ms); "Ready" once it has closed */
const PHASES = [[0, 'Fire'], [3, 'Gas'], [8, 'Cushion and unlock'], [16, 'Push'], [30, 'Part'], [42, 'Eject'], [56, 'Return and feed'], [82, 'Gather and lock'], [112, 'Ready']];
const STEP_T = [0.5, 4.5, 11, 22, 36, 47, 68, 97, 124];   /* (a moment in each, for stepping through them) */
const phaseAt = ms => { let k = 0; for (let i = 0; i < PHASES.length; i++) if (ms >= PHASES[i][0]) k = i; return k };
const CASE_AT = 42;
function rearAt(t, fwd) {
	if (t <= 30) return Math.max(0, fwd - GAP);
	if (t <= 52) return MEET + (REAR - MEET) * out((t - 30) / 22);   /* alone against the return spring, slowed by the rod's spring */
	if (t <= 82) return REAR - (REAR - MEET) * span(t, 52, 82);     /* forward again, to meet the forward assembly */
	return Math.max(0, fwd - GAP);                                    /* both together; the bolt home first, the cam locking it last */
}
/* where everything is, t ms into a shot (0 to 135): fwd and rear (px back), hammer (rad forward of cocked), trigger (0..1),
   rodSpring and retSpring (their lengths, px), the case {x, y, rot, a} once fired, the rounds [{x, y}] (the chambered one
   first while it is live, then the one in the magazine's lips, then the next), bullet (px down the barrel, or null), flash, gas */
function at(ms) {
	const t = Math.max(0, Math.min(CYC, ms));
	const fwd = t < 82 ? FWD * span(t, 6, 30) : FWD * (1 - span(t, 82, 112)), rear = rearAt(t, fwd);
	const hammer = t < 3 ? 0.9 * t / 3 : t < 30 ? 0.9 * (1 - clamp((rear - 5) / 25)) : 0;
	const r42 = rearAt(CASE_AT, FWD);
	let cs = null;
	if (t > 0) { if (t < CASE_AT) cs = {x: -rear, y: 0, rot: 0, a: 1};
		else { const d = t - CASE_AT; cs = {x: -r42 + 0.7 * d, y: -7 * d, rot: d * 9, a: clamp(1 - (d - 30) / 40)} } }
	const rise = span(t, 56, 80), feed = t >= 82 ? 20 - Math.min(20, rear) : 0;
	const rounds = (t == 0 ? [{x: 505, y: 162}] : []).concat([{x: 485 + feed, y: 203 - 41 * rise}, {x: 485, y: 240 - 37 * rise}]);
	return {t, fwd, rear, hammer, trigger: t < 20 ? 1 : 0, rodSpring: 100 - fwd + rear, retSpring: 121 - rear, case: cs, rounds,
		bullet: t > 0 && t < 4 ? 620 * t / 4 : null, flash: t < 8 ? 1 - t / 8 : 0, gas: t < 30 ? 1 - t / 30 : 0, phase: phaseAt(t)};
}
/* ---------- the section, as SVG markup, at one moment (the blueprint's own pixels; muzzle to the right) ---------- */
const BK = '#111', GY = '#8a8a8a', LG = '#c4c4c4', YL = '#f2c40f', WH = '#fbfaf5';
const poly = (pts, fill, sw, extra) => '<polygon points="' + pts.map(p => p.join(',')).join(' ') + '" fill="' + fill + '"' + (sw ? ' stroke="' + BK + '" stroke-width="' + sw + '" stroke-linejoin="round"' : '') + (extra || '') + '/>';
const zig = (x0, x1, y, amp, n, col, sw) => { let d = 'M' + x0.toFixed(1) + ',' + y; const k = (x1 - x0) / (n * 2); for (let i = 1; i <= n * 2; i++) d += ' L' + (x0 + k * i).toFixed(1) + ',' + (i == n * 2 ? y : y + (i % 2 ? -amp : amp)); return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '" stroke-linejoin="round"/>' };
const round = (x, y, live) => '<g transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ')">' + poly([[0, 0], [130, 0], [130, 30], [0, 30]], YL, 4) + (live ? poly([[130, 2], [158, 9], [158, 21], [130, 28]], YL, 4) + poly([[158, 9], [172, 15], [158, 21]], LG, 3) : '') + '</g>';
/* what does not move: the looped stock and grip, the receiver, the guard, the catch, the barrel, handguard and shroud, the
   struts, the gas block and its hooded post */
const FIXED = [
	'<path d="M0,147 L148,147 C162,145 170,125 180,105 C188,92 205,88 225,88 L466,88 L466,245 L455,252 L362,252 L345,246 C318,240 304,252 298,268 L282,386 C281,392 276,394 270,391 L196,358 C190,355 188,348 191,342 L242,234 C246,222 240,213 229,216 L0,290" fill="' + WH + '" stroke="' + BK + '" stroke-width="6" stroke-linejoin="round"/>',
	'<rect x="236" y="144" width="84" height="8" fill="' + GY + '"/><line x1="320" y1="148" x2="462" y2="148" stroke="' + GY + '" stroke-width="4"/>',   /* (the return spring's guide rod) */
	'<line x1="471" y1="186" x2="471" y2="250" stroke="' + BK + '" stroke-width="4"/><line x1="479" y1="186" x2="479" y2="250" stroke="' + BK + '" stroke-width="3"/>',
	'<rect x="362" y="198" width="84" height="46" rx="10" fill="' + WH + '" stroke="' + BK + '" stroke-width="6"/>',
	zig(418, 446, 190, 3, 4, BK, 2) + '<rect x="446" y="186" width="18" height="8" fill="' + BK + '"/>',   /* (the trigger spring and sear) */
	'<rect x="455" y="196" width="8" height="80" fill="' + GY + '" stroke="' + BK + '" stroke-width="1.5"/><circle cx="459" cy="236" r="3" fill="' + BK + '"/>',   /* (the magazine catch) */
	'<rect x="675" y="183" width="620" height="15" rx="7" fill="' + BK + '"/>',
	poly([[675, 198], [980, 198], [966, 220], [675, 220]], WH, 5),
	poly([[655, 140], [1035, 140], [1052, 160], [660, 160]], WH, 4) + poly([[660, 151], [1044, 151], [1052, 160], [660, 160]], BK, 0),
	'<line x1="1030" y1="100" x2="1256" y2="100" stroke="' + BK + '" stroke-width="5"/>' + poly([[1045, 120], [1066, 120], [1092, 150], [1071, 150]], 'none', 4) + '<rect x="1075" y="150" width="220" height="13" fill="' + BK + '"/>',
	poly([[1185, 152], [1252, 152], [1252, 86], [1214, 86]], GY, 4) + '<rect x="1216" y="76" width="34" height="10" fill="' + GY + '" stroke="' + BK + '" stroke-width="3"/>'].join('');
const MAG = poly([[482, 250], [665, 247], [715, 385], [573, 470]], GY, 5) + '<path d="M545,262 Q560,330 588,390 M600,262 Q615,330 642,372" fill="none" stroke="' + BK + '" stroke-width="5"/>';
function section(ms, o) {
	o = o || {}; const s = at(ms), deg = a => (a * 180 / Math.PI).toFixed(1), F = -s.fwd, Rr = -s.rear;
	const fx = [];
	if (s.gas > 0) fx.push('<circle cx="' + (1218 - (1 - s.gas) * 12).toFixed(1) + '" cy="' + (140 - (1 - s.gas) * 30).toFixed(1) + '" r="' + (8 + (1 - s.gas) * 22).toFixed(1) + '" fill="' + LG + '" opacity="' + (0.85 * s.gas).toFixed(2) + '" class="fp-av-gas"/>');
	if (s.flash > 0) fx.push(poly([[1295, 184], [1322, 170], [1318, 182], [1360, 190], [1318, 198], [1322, 210], [1295, 196]], '#ffb347', 0, ' opacity="' + s.flash.toFixed(2) + '" class="fp-av-flash"'));
	if (s.bullet != null) fx.push('<ellipse cx="' + (675 + s.bullet).toFixed(1) + '" cy="190" rx="12" ry="5" fill="' + GY + '"/>');
	const cs = s.case ? '<g class="fp-av-case" opacity="' + s.case.a.toFixed(2) + '" transform="translate(' + s.case.x.toFixed(1) + ',' + s.case.y.toFixed(1) + ') rotate(' + (-s.case.rot).toFixed(1) + ',570,177)">' + round(505, 162, false) + '</g>' : '';
	return '<svg class="fp-av-cut" viewBox="-10 30 1370 450" role="img" aria-label="' + (o.label || '') + '" data-t="' + s.t.toFixed(1) + '" data-fwd="' + s.fwd.toFixed(1) + '" data-rear="' + s.rear.toFixed(1) + '" data-phase="' + s.phase + '">'
		+ '<rect x="-10" y="30" width="1370" height="450" fill="' + WH + '"/>' + FIXED
		+ s.rounds.map((r, i) => round(r.x, r.y, true)).join('') + MAG
		/* the rear assembly (3), its back edge toothed where the return spring bears; its stepped bolt below */
		+ '<g class="fp-av-rear" transform="translate(' + Rr.toFixed(1) + ',0)">' + poly([[320, 95], [458, 95], [452, 140], [320, 140], [330, 133], [320, 126], [330, 119], [320, 112], [330, 105]], BK, 0) + poly([[392, 140], [450, 140], [450, 152], [404, 152], [384, 184], [352, 184], [370, 152]], BK, 0) + '</g>'
		+ zig(345 + Rr, 445 + F, 116, 3, 6, LG, 2.5)                                                        /* (the rod's spring, in the rear assembly) */
		+ zig(199, 320 + Rr, 112, 13, 7, BK, 4) + '<circle cx="190" cy="112" r="9" fill="' + WH + '" stroke="' + BK + '" stroke-width="4"/><circle cx="190" cy="112" r="3" fill="' + BK + '"/>'
		+ '<g class="fp-av-rod" transform="translate(' + F.toFixed(1) + ',0)"><line x1="448" y1="115" x2="1256" y2="115" stroke="' + GY + '" stroke-width="5"/>' + poly([[1255, 107], [1269, 115], [1255, 123]], BK, 0) + '</g>'
		/* the forward assembly (16): its top, its wedge, the block with the ejector (10), the rear sight (11) */
		+ '<g class="fp-av-fwd" transform="translate(' + F.toFixed(1) + ',0)">' + poly([[465, 110], [482, 82], [860, 82], [870, 95], [1032, 95], [1036, 104], [870, 104], [858, 110]], BK, 0)
		+ poly([[820, 112], [980, 104], [980, 132], [842, 136]], BK, 0) + '<rect x="488" y="118" width="167" height="18" fill="' + BK + '"/><rect x="500" y="124" width="110" height="5" fill="' + GY + '"/><rect x="610" y="122" width="36" height="9" fill="' + LG + '"/>'
		+ '<rect x="506" y="80" width="32" height="6" fill="' + BK + '"/><circle cx="523" cy="74" r="9" fill="' + GY + '" stroke="' + BK + '" stroke-width="4"/><circle cx="523" cy="74" r="3" fill="' + BK + '"/></g>'
		+ '<g class="fp-av-hammer" transform="rotate(' + deg(s.hammer) + ',405,192)"><path d="M398,198 L384,168 Q392,158 403,165 L414,196 Z" fill="' + BK + '"/><circle cx="405" cy="192" r="5" fill="' + GY + '"/></g>'
		+ '<g transform="rotate(' + (s.trigger * 12).toFixed(1) + ',406,200)"><path d="M402,200 Q422,214 413,238 Q406,222 396,206 Z" fill="' + BK + '"/></g>'
		+ cs + fx.join('') + '</svg>';
}
/* ---------- the view in the fitting (browser only) ----------
   host: an element; o: {id (the weapon), sight (its optic, or null), feed (the Retro Carbine's), still (reduced motion or low
   power), tr (the page's translate), name}. Returns {stop()} */
const VIEWS = new Set();
function open(host, o) {
	const Mo = root.RiftFpModels, RR = root.RiftRender, Sc = root.RiftScene, T = o.tr || (x => x);
	const g = Mo && Mo.GUNS[o.id]; host.innerHTML = ''; if (!g) return {stop() {}};
	const V = {raf: 0, yaw: 0.9, t: 0, cut: false, t0: 0, step: 0, gone: false};
	const wrap = document.createElement('div'); wrap.className = 'fp-av'; host.appendChild(wrap);
	const cv = document.createElement('canvas'); cv.className = 'fp-av-3d'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', T('{w}, turning', {w: o.name || ''})); wrap.appendChild(cv);
	const cut = document.createElement('div'); cut.className = 'fp-av-section'; cut.hidden = true; wrap.appendChild(cut);
	const cap = document.createElement('p'); cap.className = 'small fp-av-cap'; cap.hidden = true; wrap.appendChild(cap);
	const bar = document.createElement('div'); bar.className = 'fp-av-bar'; wrap.appendChild(bar);
	let R = null; try { R = RR && RR.create(cv, {}) } catch (e) { R = null }
	if (!R || R.kind != 'webgl') { R = null; cv.hidden = true; const p = document.createElement('p'); p.className = 'small'; p.textContent = T('No view of it on this device.'); wrap.insertBefore(p, cut) }
	/* the weapon as fitted: its frame with its sight, the parts that move apart, at rest; what feeds the Retro Carbine */
	const items = [];
	if (R) {
		const gm = g.rail ? Mo.gunWith(o.id, o.sight).mesh : g.mesh; R.upload('av', gm); items.push(['av', [0, 0, 0], null]);
		const part = (k, mesh, at, rot) => { if (mesh) { R.upload('av:' + k, mesh); items.push(['av:' + k, at || [0, 0, 0], rot || null]) } };
		part('b', g.barrels, [0, g.by || 0, 0]); part('c', g.cyl, g.cyc); part('l', g.lev, g.lvc); part('d', g.drum, g.dc); part('g', g.gate, g.gc); part('s', g.ladder, g.lc, [1, 0, 0, 0, 0, 1, 0, -1, 0]);
		part('v', g.cover); part('r', g.rod); part('e', g.sel); part('t', g.trg); if (g.mags) part('m', g.mags[o.feed] || g.mags.magazine);   /* (these built where they sit, turned about their pins in a battle) */
		/* framed by the frame's own extent */
		const p = gm.p, lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[i + k]); hi[k] = Math.max(hi[k], p[i + k]) }
		V.c = lo.map((v, k) => (v + hi[k]) / 2); V.L = Math.max(0.3, hi[2] - lo[2], hi[1] - lo[1]);
	}
	const size = () => { const dpr = Math.min(2, root.devicePixelRatio || 1), w = Math.max(200, Math.min(720, wrap.clientWidth || host.clientWidth || 360)), h = Math.round(Math.min(260, Math.max(150, w * 0.42)));
		cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px' };
	const draw3d = () => { if (!R) return; const c = Math.cos(V.yaw), s = Math.sin(V.yaw), Ry = [c, 0, -s, 0, 1, 0, s, 0, c], ap = v => [c * v[0] + s * v[2], v[1], -s * v[0] + c * v[2]];
		const d0 = [-1, -0.3, -0.12], dl = Math.hypot(...d0), d = d0.map(v => v / dl), cam = {p: d.map(v => -v * V.L * 1.0), q: Sc.lookRotation(d, [0, 1, 0])};
		const light = [-0.45, 0.75, -0.35].map(v => v / 0.9539);
		R.frame({cam, fov: 40, near: 0.03, items: items.map(([id, at, rot]) => ({id, pos: ap(at.map((v, k) => v - V.c[k])), rot: rot ? [0, 1, 2].flatMap(cI => [0, 1, 2].map(r => Ry[r] * rot[cI * 3] + Ry[3 + r] * rot[cI * 3 + 1] + Ry[6 + r] * rot[cI * 3 + 2])) : Ry, light, amb: 0.75})), glows: [], lamps: []}) };
	const label = T('The Retro Carbine cut away, its action running slowly');
	const drawCut = ms => { cut.innerHTML = section(ms, {label}); const k = phaseAt(ms); cap.textContent = (k + 1) + '. ' + T(PHASES[k][1]) };
	const loop = ts => { if (V.gone || !wrap.isConnected) { V.raf = 0; VIEWS.delete(api); return }
		if (V.cut) { if (!V.t0) V.t0 = ts; const e = (ts - V.t0) % (CYC * SLOW + REST); drawCut(Math.min(CYC, e / SLOW)) }
		else { if (V.t) V.yaw += Math.min(0.1, (ts - V.t) / 1000) * 0.4; draw3d() }
		V.t = ts; V.raf = root.requestAnimationFrame(loop) };
	const run = () => { if (V.raf) root.cancelAnimationFrame(V.raf); V.raf = 0; if (o.still) { if (V.cut) drawCut(STEP_T[V.step]); else draw3d() } else V.raf = root.requestAnimationFrame(loop) };
	/* the switch, for the Retro Carbine only; a step at a time where motion is reduced */
	if (g.cover && g.rod) {
		const b = document.createElement('button'); b.type = 'button'; b.id = 'fpCutaway'; b.textContent = T('Cutaway'); b.setAttribute('aria-pressed', 'false'); bar.appendChild(b);
		const nx = document.createElement('button'); nx.type = 'button'; nx.id = 'fpCutStep'; nx.textContent = T('Next step'); nx.hidden = true; bar.appendChild(nx);
		b.onclick = () => { V.cut = !V.cut; V.t0 = 0; V.step = 0; b.setAttribute('aria-pressed', String(V.cut)); b.classList.toggle('on', V.cut); cut.hidden = cap.hidden = !V.cut; cv.hidden = V.cut || !R; nx.hidden = !(V.cut && o.still); run() };
		nx.onclick = () => { V.step = (V.step + 1) % STEP_T.length; drawCut(STEP_T[V.step]) };
	}
	size(); run();
	const api = {stop() { V.gone = true; if (V.raf) root.cancelAnimationFrame(V.raf); V.raf = 0; VIEWS.delete(api) }, get cut() { return V.cut }, get yaw() { return V.yaw }, items: () => items.map(x => x[0])};
	VIEWS.add(api); return api;
}
const stopAll = () => { for (const v of [...VIEWS]) v.stop() };
const current = () => [...VIEWS].pop() || null;   /* (the view showing: the tests') */
const RiftFpArmView = {CYC, GAP, FWD, REAR, SLOW, REST, PHASES, STEP_T, CASE_AT, at, phaseAt, section, open, stopAll, current};
if (isNode) module.exports = RiftFpArmView; else root.RiftFpArmView = RiftFpArmView;
})(typeof window != 'undefined' ? window : globalThis);
