/* ===== Rifthelm: the 3D star map (docs/plan-rifthelm.md, "The map", M2).
   Drawn on the HUD canvas, over the flight view. Turn it, zoom it, and move from the whole galaxy down to the stars
   around you:
   - the galaxy: its shape, a scatter of its stars, the six clusters, and the long lanes between them;
   - a cluster: each great power's space in its colour (never shared), peaceful borders as solid grids, contested
     space as dashed grids, the front's systems in today's holder's colour linked along their supply chains (dashed
     where cut off), the powers' beacons and lanes;
   - nearby: the real stars around the view's centre, coloured by type, your jump range, and your route.
   Pick a star for its details: who holds it, its port, its planets, how far, the misjump risk; plot a route to it.
   (0.9.16) Two tabs, Galaxy and Orrery (orrery.js: one system's stars and the bodies you have found; Tab switches).
   (0.9.20) A star picked in the galaxy is shown in the orrery by its panel's button, or O; the orrery's Course button.
   (0.9.32) Assaults (assaults.js; Flashpoint's plan, Part 5, item 8): each under way marked over its system, in the
   attacker's colour, ringed where you fly orbital cover for it; this season's ended ones a small grey cross. Its line in a
   star's panel. play.js gives the list (M.assaults: asMarks).
   (0.9.99) High wakes (docs/plan-rifthelm-cruise.md, Part 4): while you read one, the star it leads to is ringed and joined to
   you, and its panel says how to go there (M.high, set by play.js).
   GPL-2.0-or-later. ===== */
(function () {
'use strict';
const G = window.RiftGalaxy, F = window.RiftFactions, T = window.RiftTravel;
/* the whole galaxy is in view beyond FAR (it is about 480 pc across); the view goes out to DMAX */
const FAR = 150, DMAX = 1200;
const C = {cyan: '#6cc9e8', amber: '#f2a33a', red: '#ff6a5c', text: '#e8edf6', muted: '#9fb0cc', panel: 'rgba(8,14,26,0.86)', line: '#2a3a5c', green: '#7fd1a8'};
const SANS = 'Inter, system-ui, sans-serif', MONO = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
const at = s => s.at || [s.x, s.y, s.z], dist = T.dist;
function tColor(T0) { const t = Math.max(2400, Math.min(30000, T0 || 5800)); return t > 9000 ? [170, 195, 255] : t > 7000 ? [220, 228, 255] : t > 5600 ? [255, 244, 220] : t > 4400 ? [255, 214, 160] : t > 3300 ? [255, 176, 120] : [255, 140, 100] }
const powerHue = i => (i * 137.508 + 20) % 360;

function create() {
	const M = {tab: 'galaxy', open: false, byPad: false, held: null, yaw: 0.6, pitch: 0.5, D: 60, focus: [0, 0, 0], sel: null, here: null, route: null, range: 6, origin: null, day: 0, fuel: 1, ready: false, charting: 0, hits: []};
	const majors = F.majors(), idx = {}; majors.forEach((m, i) => idx[m.id] = i);
	const hue = (id, a) => 'hsla(' + powerHue(idx[id] || 0) + ',72%,60%,' + (a == null ? 1 : a) + ')';
	let backdrop = null; const clusterArt = {};
	const O = window.RiftOrrery ? window.RiftOrrery.view(M) : null, orr = () => M.tab == 'orrery' && O;
	/* ---- data, made when first needed ---- */
	function backdropOf() {
		if (backdrop) return backdrop;
		backdrop = G.sampleGalaxy(5000, 11).map(s => ({p: at(s), c: tColor(s.T)}));
		return backdrop;
	}
	/* a cluster's art, as in the viewer: territory, borders, fronts (a second or so the first time) */
	function art(cl) {
		if (clusterArt[cl.id]) return clusterArt[cl.id];
		const Ms = majors.filter(m => m.cluster == cl.id), c = [0, 1, 2].map(k => Ms.reduce((t, m) => t + m.at[k], 0) / Ms.length);
		const span = 2.6 * Math.max(...Ms.map(m => dist(m.at, c) + m.claim)), r = G.rng(3), cloud = [];
		for (let k = 0; k < 7000; k++) { const p = c.map(v => v + (r() - 0.5) * span), o = F.claimAt(p); if (o.owner) cloud.push([p, o.owner]) }
		const layers = [];
		for (let i = 0; i < Ms.length; i++) for (let j = i + 1; j < Ms.length; j++) {
			const a = Ms[i], b = Ms[j], enemy = F.relation(a.id, b.id) < 0;
			if (dist(a.at, b.at) > a.claim + b.claim) continue;
			if (!enemy) layers.push({g: surface(a, b, 0, p => { const o = F.claimAt(p); return o.owner == a.id || o.owner == b.id }), dash: [], col: 'rgba(210,220,235,.38)'});
			else for (const lv of [F.depthOf(a.id, b.id) * 0.999, -F.depthOf(b.id, a.id) * 0.999]) layers.push({g: surface(a, b, lv, p => { const o = F.claimAt(p); return (o.contested && o.contested.includes(a.id) && o.contested.includes(b.id)) || o.owner == a.id || o.owner == b.id }), dash: [4, 4], col: 'rgba(255,95,80,.6)'});
		}
		const fronts = F.wars().filter(w => Ms.some(m => m.id == w.a)).map(w => ({w, st: F.warState(w, M.day)}));
		return (clusterArt[cl.id] = {Ms, c, span, cloud, layers, fronts});
	}
	const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = v => { const l = Math.hypot(...v); return v.map(q => q / l) };
	function surface(a, b, level, keep) {
		const ax = a.at.map((v, k) => b.at[k] - v), d = Math.hypot(...ax), u = ax.map(v => v / d), t = Math.abs(u[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], e1 = nrm(cross(u, t)), e2 = cross(u, e1);
		const R = Math.max(a.claim, b.claim), rings = 6, spokes = 20, pts = [];
		for (let ri = 0; ri <= rings; ri++) { const row = []; for (let si = 0; si < spokes; si++) {
			const rad = R * ri / rings, ang = si / spokes * 2 * Math.PI, off = e1.map((v, k) => v * Math.cos(ang) * rad + e2[k] * Math.sin(ang) * rad);
			let lo = -R, hi = d + R, p; for (let q = 0; q < 30; q++) { const mid = (lo + hi) / 2; p = a.at.map((v, k) => v + u[k] * mid + off[k]); if (F.pull(a, p) - F.pull(b, p) > level) lo = mid; else hi = mid }
			const sa = F.pull(a, p), sb = F.pull(b, p);
			row.push((sa > 0 || sb > 0) && Math.abs(sa - sb - level) < 0.01 && keep(p) ? p : null);
		} pts.push(row) }
		return pts;
	}
	/* stars near the view's centre: a few thousand at most */
	let localCache = null;
	function localStars() {
		const n = G.densityHere(...M.focus) + 1e-9, R = Math.min(M.D * 0.9, Math.cbrt(3500 / (n * 4.19)));
		if (localCache && dist(localCache.f, M.focus) < R * 0.25 && Math.abs(localCache.R / R - 1) < 0.3) return localCache.list;
		const list = G.starsNear(M.focus[0], M.focus[1], M.focus[2], R).slice(0, 4000);
		localCache = {f: M.focus.slice(), R, list};
		return list;
	}

	/* ---- the camera ---- */
	function cam() {
		const cy = Math.cos(M.yaw), sy = Math.sin(M.yaw), cp = Math.cos(M.pitch), sp = Math.sin(M.pitch);
		const back = [cy * cp, sy * cp, sp], pos = M.focus.map((v, i) => v + back[i] * M.D);
		const f = back.map(v => -v), r = nrm(cross(f, [0, 0, 1])), u = cross(r, f);
		return {pos, f, r, u};
	}
	let W = 1, H = 1, K = null;
	function proj(p) {
		const d = [p[0] - K.pos[0], p[1] - K.pos[1], p[2] - K.pos[2]], z = d[0] * K.f[0] + d[1] * K.f[1] + d[2] * K.f[2];
		if (z <= M.D * 0.02) return null;
		const k = H / 2 / Math.tan(30 * Math.PI / 180) / z;
		return [W / 2 + (d[0] * K.r[0] + d[1] * K.r[1] + d[2] * K.r[2]) * k, H / 2 - (d[0] * K.u[0] + d[1] * K.u[1] + d[2] * K.u[2]) * k, z, k];
	}

	/* ---- drawing ---- */
	function draw(ctx, w, h, t) {
		W = w; H = h; K = cam(); M.hits = [];
		ctx.save();
		ctx.fillStyle = '#020409'; ctx.fillRect(0, 0, W, H);
		const B = bar(); M.top = B.top + 22;   /* (what is under its buttons and the scale's line is free) */
		M.pbtn = [];
		if (orr()) { O.draw(ctx, W, H, t, B.top); chrome(ctx, B); ctx.restore(); return }
		if (M.charting) { text(ctx, '> charting the powers\' space…', W / 2, H / 2, {mono: true, col: C.muted, align: 'center'}); chrome(ctx, B); ctx.restore(); return }
		const D = M.D, far = D > FAR, mid = D > 25, rift = G.realm() == 'rift';
		/* the galaxy: a scatter of its stars and its outline */
		const bA = Math.max(0.12, Math.min(0.9, (D - 60) / 300));
		if (D > 60) for (const b of backdropOf()) { const p = proj(b.p); if (!p) continue; ctx.fillStyle = 'rgba(' + b.c[0] + ',' + b.c[1] + ',' + b.c[2] + ',' + bA.toFixed(2) + ')'; ctx.fillRect(p[0], p[1], 1.3, 1.3) }
		if (far) {
			const ax = G.GAL.axes.map(a => a * G.GAL.rMax * (rift ? G.RIFT_SCALE : 1));
			ctx.strokeStyle = 'rgba(159,176,204,0.25)'; ctx.lineWidth = 1;
			for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) { ctx.beginPath(); for (let k = 0; k <= 64; k++) { const a = k / 64 * 2 * Math.PI, q = [0, 0, 0]; q[i] = ax[i] * Math.cos(a); q[j] = ax[j] * Math.sin(a); const p = proj(q); if (p) k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]) } ctx.stroke() }
		}
		/* (the owner, 2026-12-25) the sectors' grid, for measuring: the layer of 100 pc cubes the view's centre is in (its floor and
		   ceiling, and the uprights between), each cube named at its middle; the sector the centre is in drawn brighter */
		M.gridShown = null;
		if (M.grid && !rift && window.RiftSectors) {
			const Se = window.RiftSectors, S = Se.SECTOR, z = S.size, here = Se.sectorAt(M.focus), k = Math.max(S.k0, Math.min(S.k0 + S.nz - 1, here.k)), x0 = S.i0 * z, x1 = (S.i0 + S.nx) * z, y0 = S.j0 * z, y1 = (S.j0 + S.ny) * z;
			const line = (a, b) => { const n = 12; let pen = false; ctx.beginPath(); for (let q = 0; q <= n; q++) { const p = proj([a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n, a[2] + (b[2] - a[2]) * q / n]); if (!p) { pen = false; continue } pen ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); pen = true } ctx.stroke() };
			ctx.lineWidth = 1; ctx.setLineDash([]);
			for (const zz of [k * z, (k + 1) * z]) { ctx.strokeStyle = zz == k * z ? 'rgba(108,201,232,0.34)' : 'rgba(108,201,232,0.16)'; for (let i = 0; i <= S.nx; i++) line([x0 + i * z, y0, zz], [x0 + i * z, y1, zz]); for (let j = 0; j <= S.ny; j++) line([x0, y0 + j * z, zz], [x1, y0 + j * z, zz]) }
			ctx.strokeStyle = 'rgba(108,201,232,0.12)'; for (let i = 0; i <= S.nx; i++) for (let j = 0; j <= S.ny; j++) line([x0 + i * z, y0 + j * z, k * z], [x0 + i * z, y0 + j * z, (k + 1) * z]);
			if (Se.inBlock(here.i, here.j, k)) { ctx.strokeStyle = 'rgba(108,201,232,0.8)'; ctx.lineWidth = 1.4; const a = here.lo[0], b = here.lo[1]; for (const zz of [k * z, (k + 1) * z]) { line([a, b, zz], [a + z, b, zz]); line([a + z, b, zz], [a + z, b + z, zz]); line([a + z, b + z, zz], [a, b + z, zz]); line([a, b + z, zz], [a, b, zz]) } for (const [dx, dy] of [[0, 0], [z, 0], [z, z], [0, z]]) line([a + dx, b + dy, k * z], [a + dx, b + dy, (k + 1) * z]) }
			const names = []; for (let i = S.i0; i < S.i0 + S.nx; i++) for (let j = S.j0; j < S.j0 + S.ny; j++) { const p = proj([(i + 0.5) * z, (j + 0.5) * z, (k + 0.5) * z]); if (!p || p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H) continue; const px = z * p[3], mine = i == here.i && j == here.j; if (px < 46 && !mine) continue;
				const nm = Se.nameOf(i, j, k); names.push(nm); text(ctx, px >= 110 || mine ? nm + ' ' + Se.word() : nm, p[0], p[1], {align: 'center', size: mine ? 13 : 11, weight: mine ? 600 : 500, col: mine ? C.cyan : 'rgba(159,176,204,0.75)'}) }
			M.gridShown = {k, here: here.name, names, size: z};
		}
		/* the long lanes and the clusters */
		const L = M.ready && !rift ? T.lanes() : null;
		if (L && D > 40) {
			ctx.strokeStyle = 'rgba(242,163,58,0.55)'; ctx.lineWidth = 1.2; ctx.setLineDash([6, 5]);
			for (const ch of L.chains) { ctx.beginPath(); let first = true; for (const i of ch.nodes) { const p = proj(L.nodes[i].at); if (!p) { first = true; continue } first ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]); first = false } ctx.stroke() }
			ctx.setLineDash([]);
		}
		/* the Maw, at the centre: the way between the galaxy and the Rift */
		{ const p = proj([0, 0, 0]); if (p) { ctx.strokeStyle = '#c9a0ff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, 7); ctx.stroke(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(p[0], p[1], 3.5, 0, 7); ctx.fill(); text(ctx, 'The Maw', p[0] + 9, p[1] + 14, {size: 11, weight: 600, col: '#c9a0ff'}); M.hits.push({x: p[0], y: p[1], kind: 'star', s: G.lookup(rift ? 'R:heart' : 'heart', [0, 0, 0])}) } }
		if (rift) text(ctx, 'THE RIFT · the galaxy upside down · no powers, no lanes', W / 2, 30, {align: 'center', mono: true, size: 12, col: '#c9a0ff'});
		if (!rift) for (const cl of G.clusters()) {
			const p = proj(cl.at); if (!p) continue;
			if (far) { text(ctx, cl.name, p[0] + 8, p[1] + 4, {size: 13, weight: 600}); ctx.fillStyle = C.amber; ctx.beginPath(); ctx.arc(p[0], p[1], 4, 0, 7); ctx.fill(); M.hits.push({x: p[0], y: p[1], kind: 'cluster', cl}) }
		}
		/* a cluster near the centre of the view, in detail */
		if (!far && M.ready && !rift) {
			const cl = G.clusters().map(c => ({c, d: dist(c.at, M.focus)})).sort((a, b) => a.d - b.d)[0];
			if (cl && cl.d < 120) drawCluster(ctx, art(cl.c), D);
		}
		/* nearby stars */
		if (D < 80) {
			const list = localStars(), a = Math.min(1, (80 - D) / 40);
			for (const s of list) {
				const p = proj(at(s)); if (!p || p[0] < -5 || p[1] < -5 || p[0] > W + 5 || p[1] > H + 5) continue;
				const c = tColor(s.T), size = Math.max(1.2, Math.min(4, 1.4 + Math.log10(Math.max(1e-4, s.L || 1e-3)) * 0.6));
				ctx.fillStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(2) + ')'; ctx.beginPath(); ctx.arc(p[0], p[1], size, 0, 7); ctx.fill();
				if (M.phaser && s.kind == 'black hole') { ctx.strokeStyle = 'rgba(201,160,255,' + a.toFixed(2) + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(p[0], p[1], 2, 0, 7); ctx.stroke() }   /* (with the phaser: the black holes, the ways through) */
				M.hits.push({x: p[0], y: p[1], kind: 'star', s});
			}
		}
		/* (0.9.32) the assaults */
		if (!far && !rift && M.assaults && M.assaults.length) marks(ctx, t, D);
		/* (yards.js) the ship graveyards the pilot has visited, while they are there */
		M.yardsShown = []; if (!far && M.yards && M.yards.length) yardMarks(ctx, rift);
		/* you are here, your range, your route */
		if (M.here) {
			const p = proj(at(M.here));
			if (p) {
				const rr = M.range * p[3];
				if (rr > 6 && rr < W) { ctx.strokeStyle = 'rgba(108,201,232,0.6)'; ctx.setLineDash([3, 4]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(p[0], p[1], rr, 0, 7); ctx.stroke(); ctx.setLineDash([]) }
				ctx.strokeStyle = C.cyan; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, 7); ctx.stroke();
				text(ctx, 'You', p[0] + 10, p[1] - 8, {size: 11, col: C.cyan, weight: 600});
			}
			if (M.route && M.route.legs) {
				/* (the owner, 2026-12-25) past the jump after which the tanks are too low for the next, the line is perforated */
				let prev = at(M.here), k = 0, inR = !!M.here.rift; const dry = T.dry(M.route.legs, M.range, M.fuel).at; M.dryAt = dry;
				for (const l of M.route.legs) {
					/* (a route through the Rift: plan Part 10, item 4) the map shows one galaxy: the legs in it, the Rift's in the Rift's
					   colour; a crossing is a ring where the route leaves this galaxy and where it comes back */
					if (l.kind == 'cross') { const here = inR == rift, p0 = proj(here ? prev : at(l.star)); inR = !inR; prev = at(l.star); k++;
						if (p0) { ctx.strokeStyle = '#c9a0ff'; ctx.lineWidth = 1.6; ctx.setLineDash([]); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(p0[0], p0[1], 7, 0, 7); ctx.stroke(); text(ctx, here ? (rift ? 'home' : 'to the Rift') : (rift ? 'from home' : 'from the Rift'), p0[0] + 11, p0[1] + 4, {size: 11, col: '#c9a0ff'}) }
						continue }
					if (inR != rift) { prev = at(l.star); k++; continue }
					const a = proj(prev), b = proj(at(l.star)), out = dry >= 0 && k >= dry; prev = at(l.star); k++; if (!a || !b) continue;
					if (l.rift) { ctx.strokeStyle = '#c9a0ff'; ctx.lineWidth = l.kind == 'phase' ? 2.2 : 1.6; ctx.setLineDash(out ? [1.5, 5] : l.kind == 'phase' ? [8, 4] : []); ctx.globalAlpha = out ? 0.8 : 1; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.fillStyle = '#c9a0ff'; ctx.fillRect(b[0] - 1.5, b[1] - 1.5, 3, 3); continue }
					ctx.strokeStyle = l.kind == 'jump' ? C.cyan : C.amber; ctx.lineWidth = l.kind == 'jump' ? 1.6 : 2; ctx.setLineDash(out ? [1.5, 5] : l.kind == 'long' ? [6, 4] : []); ctx.lineCap = out ? 'round' : 'butt'; ctx.globalAlpha = out ? 0.8 : 1;
					ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
					ctx.fillStyle = l.kind == 'jump' ? C.cyan : C.amber; if (out) { ctx.strokeStyle = ctx.fillStyle; ctx.setLineDash([]); ctx.lineWidth = 1; ctx.strokeRect(b[0] - 2, b[1] - 2, 4, 4) } else ctx.fillRect(b[0] - 1.5, b[1] - 1.5, 3, 3);
				}
				ctx.lineCap = 'butt'; ctx.globalAlpha = 1;
				ctx.setLineDash([]);
			}
		}
		/* (the carriers plan, Part 4: "the map shows where it is"; track C) the carrier's mark: a green diamond by its name under the
		   star it is parked at, and a hollow one, joined to it by a dashed line, under the star it is under orders to jump to. A
		   wing's guest has the host's carrier marked the same way (M.carrier.guest). Each picks its star. M.carrier: play.js mapCarrier */
		M.carrierAt = null;
		/* (Part 8) under orders to cross, the map of the galaxy it is bound for has the hollow mark alone, where it will be */
		const over = M.carrier && M.carrier.cross && String(M.carrier.move).startsWith('R:') == rift;
		if (M.carrier && Array.isArray(M.carrier.p) && (over || String(M.carrier.at).startsWith('R:') == rift)) {
			const K0 = M.carrier, a = over ? null : proj(K0.p), jump = K0.move && !K0.local && Array.isArray(K0.moveP) && String(K0.move).startsWith('R:') == rift, b = jump ? proj(K0.moveP) : null;
			const dia = (x, y, hollow) => { ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 6, y); ctx.lineTo(x, y + 6); ctx.lineTo(x - 6, y); ctx.closePath(); if (hollow) { ctx.strokeStyle = C.green; ctx.lineWidth = 1.5; ctx.stroke() } else { ctx.fillStyle = C.green; ctx.fill(); ctx.strokeStyle = '#020409'; ctx.lineWidth = 1; ctx.stroke() } };
			const sig = K0.at + '|' + (K0.move || '') + '|' + (K0.routeTo || ''), hit = (id, at0, x, y) => { if (!M.carrierStars || M.carrierStars.k != sig) M.carrierStars = {k: sig, by: {}}; const by = M.carrierStars.by; if (!(id in by)) by[id] = T.starAt(id, at0) || null; if (by[id]) M.hits.push({x, y, kind: 'star', s: by[id]}) };
			if (a && b) { ctx.strokeStyle = C.green; ctx.lineWidth = 1.2; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(a[0], a[1] + 14); ctx.lineTo(b[0], b[1] + 14); ctx.stroke(); ctx.setLineDash([]) }
			/* (Part 4, item 2) a route of several jumps: the stops still to come, joined in turn (a dot at each), the hollow mark at its end */
			let end = null; const stops = Array.isArray(K0.route) && K0.route.length && !rift == !String(K0.routeTo || '').startsWith('R:') ? K0.route : null;
			if (stops) { let prev = b || a; ctx.strokeStyle = C.green; ctx.fillStyle = C.green; ctx.lineWidth = 1.2;
				stops.forEach((q, i) => { const p = proj(q); if (p && prev) { ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(prev[0], prev[1] + 14); ctx.lineTo(p[0], p[1] + 14); ctx.stroke(); ctx.setLineDash([]) } if (p && i < stops.length - 1) { ctx.beginPath(); ctx.arc(p[0], p[1] + 14, 2.5, 0, 7); ctx.fill() } prev = p; if (i == stops.length - 1) end = p });
				if (b) { ctx.beginPath(); ctx.arc(b[0], b[1] + 14, 2.5, 0, 7); ctx.fill() }
				if (end) { dia(end[0], end[1] + 14, true); hit(K0.routeTo, stops[stops.length - 1], end[0], end[1] + 14) } }
			else if (b) { dia(b[0], b[1] + 14, true); if (over) text(ctx, K0.name, b[0] + 10, b[1] + 18, {size: 11, weight: 600, col: C.green}); hit(K0.move, K0.moveP, b[0], b[1] + 14) }
			if (a) { dia(a[0], a[1] + 14, false); text(ctx, K0.name, a[0] + 10, a[1] + 18, {size: 11, weight: 600, col: C.green}); hit(K0.at, K0.p, a[0], a[1] + 14) }
			M.carrierAt = {x: a ? a[0] : null, y: a ? a[1] + 14 : null, name: K0.name, guest: !!K0.guest, to: end ? {x: end[0], y: end[1] + 14} : b && !stops ? {x: b[0], y: b[1] + 14} : null, next: b && stops ? {x: b[0], y: b[1] + 14} : null, stops: stops ? stops.length : 0};
		}
		/* (0.9.99) where the high wake you are reading leads */
		M.highAt = null;
		if (M.high) {
			const p = proj(at(M.high.star)), q = M.here && proj(at(M.here));
			if (p) {
				ctx.strokeStyle = C.cyan; ctx.lineWidth = 1.4;
				if (q) { ctx.setLineDash([2, 5]); ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); ctx.setLineDash([]) }
				for (const r of [16, 21]) { ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.stroke() }
				text(ctx, M.high.name, p[0], p[1] + 38, {size: 12, weight: 600, col: C.cyan, align: 'center'}); M.highAt = {x: p[0], y: p[1]};
			}
		}
		/* the selected star */
		if (M.sel) {
			const p = proj(at(M.sel));
			if (p) { ctx.strokeStyle = C.amber; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(p[0], p[1], 11, 0, 7); ctx.stroke(); text(ctx, M.sel.name, p[0] + 14, p[1] - 10, {size: 12, weight: 600, col: C.amber}) }
		}
		panel(ctx, t);
		if (M.holes && M.phaser) holesPanel(ctx, B);
		chrome(ctx, B);
		textAt(ctx, scaleText(), 16, B.top + 14, {mono: true, size: 12, col: C.muted});
		ctx.restore();
	}
	/* (0.9.32) an assault under way: a diamond in the attacker's colour, crossed, breathing (still in low-power mode or with
	   reduced motion), ringed in gold where you fly cover for it; its name close in. One ended this season: a grey cross */
	function marks(ctx, t, D) {
		const still = M.lowPower || M.reduceMotion, TT = window.RiftI18n ? window.RiftI18n.T : s => s;
		for (const a of M.assaults) {
			const p = proj(a.at); if (!p || p[0] < -20 || p[1] < -20 || p[0] > W + 20 || p[1] > H + 20) continue;
			const x = p[0], y = p[1] - 22;
			if (!a.open) { ctx.strokeStyle = 'rgba(159,176,204,0.8)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x - 3.5, y - 3.5); ctx.lineTo(x + 3.5, y + 3.5); ctx.moveTo(x + 3.5, y - 3.5); ctx.lineTo(x - 3.5, y + 3.5); ctx.stroke(); M.hits.push({x, y, kind: 'star', s: a.star}); continue }
			const k = still ? 1 : 0.8 + 0.2 * Math.sin(t * 3), r = 7 * k;
			ctx.fillStyle = hue(a.attacker, 0.35); ctx.strokeStyle = hue(a.attacker); ctx.lineWidth = 1.6;
			ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill(); ctx.stroke();
			ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 3, y - 3); ctx.lineTo(x + 3, y + 3); ctx.moveTo(x + 3, y - 3); ctx.lineTo(x - 3, y + 3); ctx.stroke();
			if (a.cover) { ctx.strokeStyle = '#f2d36a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.stroke() }
			if (D < 70) { const l = TT('ASSAULT') + ' · ' + a.world; ctx.font = '600 10px ' + SANS; const lw = ctx.measureText(l).width; ctx.fillStyle = 'rgba(2,4,9,0.72)'; ctx.fillRect(x - lw / 2 - 4, y - r - 18, lw + 8, 14); text(ctx, l, x, y - r - 7, {size: 10, weight: 600, col: hue(a.attacker), align: 'center'}) }
			M.hits.push({x, y, kind: 'star', s: a.star});
		}
	}
	/* (docs/plan-rifthelm-materials.md, Part 2, item 5; yards.js) a system whose ship graveyards the pilot has visited: a hull
	   broken in two, to the left of its star. M.yards: play.js yardList */
	function yardMarks(ctx, rift) {
		for (const y of M.yards) {
			if (!!y.star.rift != rift) continue; const p = proj(y.at); if (!p || p[0] < -20 || p[1] < -20 || p[0] > W + 20 || p[1] > H + 20) continue;
			const x = p[0] - 23, z = p[1] + 1, K = 1.35; ctx.fillStyle = '#c9a46a'; ctx.strokeStyle = '#020409'; ctx.lineWidth = 1;
			for (const q of [[-8, 1, -1, -3.5, 0.5, -0.5, -1.5, 1, 0, 3, -7, 3.5], [2.5, -4.5, 7.5, -3, 8.5, 1, 3, 1.5, 4, -0.5, 1.5, -2]]) { ctx.beginPath(); for (let i = 0; i < q.length; i += 2) i ? ctx.lineTo(x + q[i] * K, z + q[i + 1] * K) : ctx.moveTo(x + q[i] * K, z + q[i + 1] * K); ctx.closePath(); ctx.fill(); ctx.stroke() }
			M.hits.push({x, y: z, kind: 'star', s: y.star}); M.yardsShown.push({id: y.id, x, y: z});
		}
	}
	/* a star's graveyards, in a line of its panel (none that the pilot has not visited) */
	function yardLine(s) {
		const y = (M.yards || []).find(q => q.id == s.id); if (!y) return null; const TT = window.RiftI18n ? window.RiftI18n.T : (q, v) => q.replace(/\{(\w+)\}/g, (m, k) => v && v[k] != null ? v[k] : m), ws = y.worlds.slice().sort(), pre = s.name + ' ', w = ws.map((x, i) => i && x.startsWith(pre) && ws[0].startsWith(pre) ? x.slice(pre.length) : x).join(', ') /* ("Vela b, c") */, n = Math.max(1, Math.ceil(y.left));
		return y.left == Infinity ? TT('Ship graveyard, there for good: {w}', {w}) : n == 1 ? TT('Ship graveyard, 1 day left: {w}', {w}) : TT('Ship graveyard, {n} days left: {w}', {n, w});
	}
	/* (0.9.16) the buttons and the tab bar (Galaxy | Orrery): beside the buttons, or under them where they leave no room */
	function bar() {
		const acts = orr() ? [['Close', 'close'], ['Here', 'home'], [window.RiftI18n ? window.RiftI18n.T('Course') : 'Course', 'course'], ['−', 'out'], ['+', 'in']] : [['Close', 'close'], ['You', 'home'], ['Route', 'route'], [window.RiftI18n ? window.RiftI18n.T('Grid') : 'Grid', 'grid'], ...(M.phaser ? [[window.RiftI18n ? window.RiftI18n.T('Holes') : 'Holes', 'holes']] : []) /* (with the phaser: the list of the black holes within reach) */, ['−', 'out'], ['+', 'in']], n = acts.length;
		const bw = Math.max(40, Math.min(74, Math.floor((W - 32 - 6 * (n - 1)) / n))), bh = 44, by = 16, bx = W - 16 - bw * n - 6 * (n - 1);
		const T = window.RiftI18n ? window.RiftI18n.T : s => s, tw = Math.max(72, Math.min(96, Math.floor((W - 38) / 4))), th = 36, under = bx < 16 + 2 * tw + 6 + 12, ty = under ? by + bh + 8 : by + (bh - th) / 2;
		const tabs = [['galaxy', T('Galaxy')], ['orrery', T('Orrery')]].map(([id, label], i) => ({label, act: 'tab:' + id, tab: id, x: 16 + i * (tw + 6), y: ty, w: tw, h: th}));
		return {buttons: acts.map(([label, act], i) => ({label, act, x: bx + i * (bw + 6), y: by, w: bw, h: bh})), tabs, top: Math.max(by + bh, ty + th) + 8};
	}
	function chrome(ctx, B) {
		M.buttons = [...B.buttons, ...B.tabs, ...(M.pbtn || [])];
		for (const b of B.buttons) { ctx.fillStyle = 'rgba(8,14,26,0.85)'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1); textAt(ctx, b.label, b.x + b.w / 2, b.y + 27, {align: 'center', size: 13, weight: 600}) }
		for (const b of B.tabs) {
			const on = b.tab == M.tab;
			ctx.fillStyle = on ? 'rgba(108,201,232,0.22)' : 'rgba(8,14,26,0.85)'; ctx.fillRect(b.x, b.y, b.w, b.h);
			ctx.strokeStyle = on ? C.cyan : C.line; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
			if (on) { ctx.fillStyle = C.cyan; ctx.fillRect(b.x, b.y + b.h - 3, b.w, 3) }
			textAt(ctx, b.label, b.x + b.w / 2, b.y + 23, {align: 'center', size: 13, weight: 600, col: on ? C.text : C.muted});
		}
	}
	function drawCluster(ctx, A, D) {
		const ca = Math.max(0.08, Math.min(0.32, 0.32 * (1 - D / 900)));
		for (const [p, id] of A.cloud) { const q = proj(p); if (!q) continue; ctx.fillStyle = hue(id, ca); ctx.fillRect(q[0], q[1], 1.6, 1.6) }
		/* borders fade as you zoom in among the stars, so they don't swamp them */
		ctx.globalAlpha = Math.max(0.15, Math.min(1, D / 40));
		for (const Ly of A.layers) {
			ctx.strokeStyle = Ly.col; ctx.lineWidth = 0.9; ctx.setLineDash(Ly.dash); ctx.beginPath();
			const g = Ly.g;
			for (let ri = 0; ri < g.length; ri++) for (let si = 0; si < g[ri].length; si++) {
				const p = g[ri][si]; if (!p) continue; const a = proj(p); if (!a) continue;
				const n1 = g[ri][(si + 1) % g[ri].length], n2 = g[ri + 1] && g[ri + 1][si];
				if (n1 && ri) { const b = proj(n1); if (b) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]) } }
				if (n2) { const b = proj(n2); if (b) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]) } }
			}
			ctx.stroke();
		}
		ctx.setLineDash([]); ctx.globalAlpha = 1;
		/* power lanes, faint */
		const L = T.lanes();
		if (D < 400) for (const e of L.edges) {
			if (e.kind != 'lane') continue; const na = L.nodes[e.a]; if (!A.Ms.some(m => m.id == na.power)) continue;
			const a = proj(na.at), b = proj(L.nodes[e.b].at); if (!a || !b) continue;
			ctx.strokeStyle = hue(na.power, T.laneOpen(e, M.origin) ? 0.35 : 0.12); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
		}
		/* fronts */
		for (const {w, st} of A.fronts) {
			const S = w.systems;
			S.forEach((s, i) => s.links.forEach(j => { if (j < i) return; const X = st.systems[i], Y = st.systems[j]; if (!X.holder || X.holder != Y.holder) return;
				const a = proj(s.at), b = proj(S[j].at); if (!a || !b) return; const sup = X.supplied && Y.supplied; ctx.strokeStyle = sup ? hue(X.holder, 0.9) : 'rgba(200,200,200,.8)'; ctx.setLineDash(sup ? [] : [3, 3]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke() }));
			ctx.setLineDash([]);
			S.forEach((s, i) => { const p = proj(s.at); if (!p) return; const hd = st.systems[i].holder; ctx.fillStyle = hd ? hue(hd) : '#fff'; ctx.beginPath(); ctx.arc(p[0], p[1], st.systems[i].supplied ? 2.6 : 2, 0, 7); ctx.fill(); if (!st.systems[i].supplied) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.8; ctx.stroke() } });
		}
		/* capitals */
		for (const m of A.Ms) {
			const p = proj(m.at); if (!p) continue;
			ctx.fillStyle = hue(m.id); ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
			{ const em = window.RiftFlags && window.RiftFlags.image(m, 'small'); if (em) ctx.drawImage(em, p[0] - 10, p[1] - 10, 20, 20) }   /* (0.9.6) its emblem */
			const rel = M.origin && m.id != M.origin ? F.relation(M.origin, m.id) : 0;
			text(ctx, m.name.replace(/^The /, ''), p[0] + 8, p[1] - 6, {size: 11, weight: 600, col: rel < 0 ? C.red : rel > 0 ? C.green : C.text});
			M.hits.push({x: p[0], y: p[1], kind: 'star', s: m.star});
		}
	}
	const highSel = () => M.high && M.sel && M.sel.id == M.high.star.id;
	/* the info panel and buttons */
	function panel(ctx, t) {
		const small = W < 700, pw = small ? W - 32 : 340, px = 16, extra = (M.sel && (M.info || (M.info = describe(M.sel))).surface ? 18 : 0) + (M.sel && M.info.assault ? 36 : 0) + (M.sel && M.info.yard ? 18 : 0) + (M.sel && M.info.tech ? 18 : 0) + (highSel() ? 36 : 0) + (M.sel && O ? 44 : 0) + (M.sel && M.carrier ? 46 : 0) + (M.sel && M.info && M.info.sector ? 16 : 0) + (M.sel ? 40 + (M.route && M.route.ok && M.route.to == M.sel.id && M.dryAt >= 0 ? 18 : 0) : 0), ph = (small ? 230 : 214) + extra, py = H - ph - 16;
		box(ctx, px, py, pw, ph);
		let y = py + 22;
		/* (0.5.3) a phone's narrow panel: a line too long for it is set smaller (down to 10 px), then clipped */
		const text = (c, s0, x, yy, o) => { if (small && !o.align) { c.font = (o.weight || 500) + ' ' + (o.size || 12) + 'px ' + (o.mono ? MONO : SANS); const w = c.measureText(s0).width, room = pw - 24; if (w > room) o = Object.assign({}, o, {size: Math.max(10, Math.floor((o.size || 12) * room / w))}) } if (!small) return textAt(c, s0, x, yy, o); c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip(); textAt(c, s0, x, yy, o); c.restore() };
		if (M.sel) {
			const s = M.sel, i = M.info || (M.info = describe(s));
			text(ctx, s.name, px + 12, y, {size: 17, weight: 600}); y += 20;
			text(ctx, i.kind, px + 12, y, {size: 12, col: C.muted}); y += i.sector ? 16 : 20;
			if (i.sector) { text(ctx, i.sector, px + 12, y, {size: 12, col: C.muted, mono: true}); y += 20 }
			text(ctx, i.owner, px + 12, y, {size: 12, col: i.ownerCol}); y += 18;
			text(ctx, i.port, px + 12, y, {size: 12}); y += 18;
			if (i.surface) { text(ctx, i.surface, px + 12, y, {size: 12}); y += 18 }
			if (i.tech) { text(ctx, i.tech, px + 12, y, {size: 12, col: i.artificer ? '#c9a0ff' : C.muted}); y += 18 }   /* (artfind.js) */
			if (i.assault) { text(ctx, i.assault[0], px + 12, y, {size: 12, weight: 600, col: '#f2d36a'}); y += 18; text(ctx, i.assault[1], px + 12, y, {size: 12, col: C.muted}); y += 18 }   /* (0.9.32) */
			if (i.yard) { text(ctx, i.yard, px + 12, y, {size: 12, weight: 600, col: '#c9a46a'}); y += 18 }   /* (yards.js) */
			if (highSel()) { const TT = window.RiftI18n ? window.RiftI18n.T : q => q, one = M.here && dist(at(M.here), at(s)) <= M.range; text(ctx, M.high.name, px + 12, y, {size: 12, weight: 600, col: C.cyan}); y += 18; text(ctx, one ? TT('In your jump range: {k} jumps there', {k: M.high.keys.jump}) : TT('Beyond one jump: {k} plots a route', {k: M.high.keys.route}), px + 12, y, {size: 12, col: C.cyan}); y += 18 }   /* (0.9.99) */
			text(ctx, i.planets, px + 12, y, {size: 12, col: C.muted}); y += 18;
			text(ctx, i.dist + (i.misjump ? ' · misjump risk ' + i.misjump : ''), px + 12, y, {size: 12, mono: true}); y += 22;
			const r = M.route;
			if (r && r.to == s.id) text(ctx, r.ok ? (r.via == 'rift' ? r.jumps + ' legs through the Rift' : r.jumps + (r.jumps == 1 ? ' jump' : ' jumps')) + ' · fuel ' + (M.stock ? Math.round(r.fuel * M.stock * 10) / 10 + ' cells' : Math.round(r.fuel * 100) + '% of a tank') + (r.fuel > M.fuel + 1e-9 ? ' (refuel on the way)' : '') : 'No route in range', px + 12, y, {size: 12, col: r.ok ? C.cyan : C.amber, weight: 600});
			else text(ctx, M.byPad ? 'A: plot a route' : 'Enter: plot a route' + (O ? ' · O: show in orrery' : ''), px + 12, y, {size: 12, col: C.muted});
			/* how far the tanks go along it, and what routes are plotted by (a button: fewest jumps, or least fuel) */
			{ const TT = window.RiftI18n ? window.RiftI18n.T : q => q, dry = r && r.ok && r.to == s.id ? T.dry(r.legs, M.range, M.fuel).at : -1;
			  if (dry >= 0) { y += 18; text(ctx, TT('Fuel for {n} of {m} jumps: dotted beyond', {n: dry, m: r.jumps}), px + 12, y, {size: 12, col: C.amber}) }
			  const b = {label: TT('Route by') + ': ' + TT(M.routeBy == 'fuel' ? 'Least fuel' : 'Fewest jumps'), act: 'routeBy', x: px + 12, y: y + 10, w: Math.min(pw - 24, 220), h: 30};
			  ctx.fillStyle = 'rgba(108,201,232,0.10)'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
			  textAt(ctx, b.label, b.x + b.w / 2, b.y + 20, {align: 'center', size: 12, weight: 600, col: C.cyan}); M.pbtn.push(b); y += 34 }
			/* (0.9.20) the star picked, in the orrery: its stars only, unless you have been there */
			if (O) {
				const b = {label: window.RiftI18n ? window.RiftI18n.T('Show in orrery') : 'Show in orrery', act: 'orrery', x: px + 12, y: y + 12, w: Math.min(pw - 24, 170), h: 34};
				ctx.fillStyle = 'rgba(108,201,232,0.16)'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = C.cyan; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
				textAt(ctx, b.label, b.x + b.w / 2, b.y + 22, {align: 'center', size: 13, weight: 600});
				M.pbtn.push(b); y += 44;
			}
			/* (the carriers plan, Part 4; 2026-12-26) the pilot's own carrier: send it to the star picked, or withdraw that order; where
			   it is and where it is bound are said */
			if (M.carrier) { const K = M.carrier, here = K.at == s.id, bound = (K.move == s.id && !K.local) || K.routeTo == s.id, TT = window.RiftI18n ? window.RiftI18n.T : (x, v) => x.replace(/\{(\w+)\}/g, (m, k) => v && v[k] != null ? v[k] : m);
				if (here) { text(ctx, TT(K.guest ? (K.move ? 'The wing\'s carrier {n} is parked here, under orders' : 'The wing\'s carrier {n} is parked here') : (K.move || K.routeTo ? 'Your carrier {n} is parked here, under orders' : 'Your carrier {n} is parked here'), {n: K.name}), px + 12, y + 24, {size: 12, col: C.green}); y += 30 }
				/* (a wing's guest: the host's carrier is the host's to order; where it is bound is said) */
				else if (K.guest) { text(ctx, bound ? TT('The wing\'s carrier {n} is under orders to jump here', {n: K.name}) : TT('The wing\'s carrier: {n}, by {w}', {n: K.name, w: K.atName || '…'}), px + 12, y + 24, {size: 12, col: bound ? C.green : C.muted}); y += 30 }
				else { const b = {label: (window.RiftI18n ? window.RiftI18n.T : x => x)(bound ? 'Withdraw the carrier\'s order' : 'Move carrier here'), act: 'carrier', x: px + 12, y: y + 12, w: Math.min(pw - 24, 220), h: 34};
					ctx.fillStyle = 'rgba(127,209,168,0.14)'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = C.green; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
					textAt(ctx, b.label, b.x + b.w / 2, b.y + 22, {align: 'center', size: 13, weight: 600}); M.pbtn.push(b); y += 44 } }
		} else {
			text(ctx, 'Star map', px + 12, y, {size: 17, weight: 600}); y += 22;
			for (const l of M.byPad ? ['Left stick: turn · right stick: zoom', 'D-pad: from star to star; A plots a route', 'LB, RB: the orrery', 'Long lanes: dashed amber · lanes: in each power\'s colour', 'Contested space: dashed red · borders: grey'] : ['Drag to turn, wheel or pinch to zoom', 'Tap a star to pick it; Enter plots a route', 'Home: back to you · G: close the map · Tab: the orrery', 'Long lanes: dashed amber · lanes: in each power\'s colour', 'Contested space: dashed red · borders: grey']) { text(ctx, l, px + 12, y, {size: 12, col: C.muted}); y += 18 }
		}
	}
	function scaleText() { const D = M.D; return 'View ' + (D < 10 ? D.toFixed(1) : Math.round(D).toLocaleString('en-US')) + ' pc out' + (D > FAR ? ' · the galaxy' : D > 25 ? ' · a region' : ' · nearby stars') }
	function describe(s) {
		const Co = window.RiftColonies, col = M.player && Co ? Co.worldColonyAt(M.player, s.id) : null;
		const o = T.ownerOf(s, M.day), ports = T.portsAt(s, M.day), port = T.portById(ports, T.ORBITAL), sys = G.system(s), live = sys.planets.filter(p => p.life || p.alive).length;
		const m = o.owner ? F.byId(o.owner) : null, rel = m && M.origin && m.id != M.origin ? F.relation(M.origin, m.id) : 0;
		const d = M.here ? dist(at(M.here), at(s)) : 0, Kc = window.RiftCore, mj = T.misjumpChance(s, Kc && M.player ? Kc.misjumpK(M.player, s) : 1);   /* (M6.1: a quarter where a chart pack covers it) */
		const Se = window.RiftSectors, sec = Se && !s.rift && !s.heart ? Se.sectorAt(at(s)) : null;   /* (its sector, and where in it) */
		const own = M.held && M.held(s);   /* (the prologue: a port that only it has. play.js) */
		return Object.assign({sector: sec ? sec.name + ' ' + Se.word() + ' · ' + sec.at.map(v => v.toFixed(1)).join(', ') + ' pc' : null, kind: (s.cls || s.kind || 'star') + ' class · ' + (s.M || 0).toFixed(2) + ' suns',
			owner: o.owner ? (o.contested ? 'Contested, held by ' : '') + m.name.replace(/^The /, '') + (rel < 0 ? ' (at war with you)' : rel > 0 ? ' (allied)' : '') : (s.rift ? 'The Rift: nobody\'s' : 'Unclaimed space'), ownerCol: rel < 0 ? C.red : rel > 0 ? C.green : C.text,
			port: port && port.maw ? 'The Interstellar Marshals\' anchorage, with a drydock: a no-fire zone; fuel, repairs, trade' : port && port.anchorage ? 'Precursor anchorage at ' + port.world + ', with a drydock: fuel, repairs, trade' : col ? (col.orphan ? 'An independent colony (its founder is gone): ' : col.foreign ? 'Another pilot\'s colony: ' : 'Your colony: ') + {claimed: 'claimed, beacon by day ' + col.beaconBy, building: 'building, ' + Math.round(100 * Co.progress(col)) + '%', done: col.port + ' built'}[col.stage] + (Co.hasDrydock(col) ? ', with a drydock' : col.dry == 'with' ? ', and a drydock with it' : '') : port ? 'Port: ' + {halo: 'Halo (capital)', lantern: 'Lantern', trefoil: 'Trefoil outpost', bloom: 'Bloom'}[port.cls] + ' at ' + port.world + (window.RiftScene && RiftScene.drydockBy(T.population(s, M.day, 0), false, !!port.drydock, false) ? ', with a drydock' : '') : 'No port',
			planets: s.heart ? (s.rift ? 'The Maw: the way home, for a ship with a dimensional phaser' : 'The Maw: ' + Math.round(G.GAL.MBH).toLocaleString('en-US') + ' suns, and the way into the Rift, for a ship with a dimensional phaser') : s.kind == 'black hole' ? (() => { const w = T.charted(s); if (w) return 'A black hole: by the Steward\'s chart, a wormhole to ' + w.name + ', ' + Math.round(Math.hypot(w.x, w.y, w.z)) + ' pc from the Maw; and into the Rift, on a route that crosses there, for a ship with a dimensional phaser'; const o = T.across(s), far = o ? Math.round(Math.hypot(o.x, o.y, o.z)) : 0; return 'A black hole: a wormhole ' + (o ? (s.rift ? 'home, to ' + o.name + ', ' + far + ' pc from the Maw' : 'into the Rift, to ' + o.name + ', ' + far + ' pc from its Maw') : 'to somewhere') + (s.rift ? '; and a phase lane to any black hole of the Rift within ' + T.WORM.reach + ' pc' : '') + ', for a ship with a dimensional phaser' })() : sys.planets.length + (sys.planets.length == 1 ? ' planet' : ' planets') + (live ? ' · ' + live + ' living' : '') + (M.explore && M.explore.sys[s.id] != null ? ' · charted by you' : !o.owner ? ' · uncharted' : ''),
			/* surface ports (L2.2): the lone ones once found */
			/* (L4.2b) and the sites you know there: a ruin field, an outlying ruin */
			surface: (l => l.length ? 'On the ground: ' + l.join(', ') : null)([...ports.filter(q => q.surface && (!q.lone || (M.player && window.RiftExplore && window.RiftExplore.found(M.player, s.id, q.id)))).map(q => q.name),
				...(M.player && window.RiftSites && window.RiftExplore ? window.RiftSites.sitesAt(s, 0, {}).concat(window.RiftVaults ? window.RiftVaults.sites(M.player, s.id) : []).filter(x => (x.kind == 'field' || x.kind == 'outlier' || x.kind == 'precursor') && window.RiftExplore.found(M.player, s.id, x.id)).map(x => (x.kind == 'field' ? 'a ruin field' : x.kind == 'precursor' ? 'a Precursor site' : 'an outlying ruin') + ' (' + x.world + ')') : []),
				...(M.player && window.RiftWrecks ? window.RiftWrecks.known(M.player, s.id, M.day) : []), ...(M.player && window.RiftSalvage ? window.RiftSalvage.known(M.player, s.id, M.day) : [])]),   /* (L4.6: and the crash sites) */
			assault: assaultLine(s), yard: yardLine(s),
			dist: d < 1000 ? d.toFixed(d < 10 ? 2 : 1) + ' pc' : Math.round(d).toLocaleString('en-US') + ' pc', misjump: mj > 0.005 ? Math.round(mj * 100) + '%' : null}, own ? null : techLine(s), own);
	}
	/* (docs/plan-rifthelm-crafting.md, Part 4; artfind.js) a system's technology level, and whether an artificer works there: where a
	   power holds it, or the pilot has been */
	function techLine(s) {
		const A = window.RiftArtFind, k = A && M.player ? A.known(M.player, s, M.day) : null; if (!k) return null;
		const say = window.RiftI18n ? window.RiftI18n.T : (q, v) => q.replace('{n}', v.n);
		return {tech: k.artificer ? say('Technology level {n} · artificer', {n: k.level}) : say('Technology level {n}', {n: k.level}), artificer: k.artificer};
	}
	/* (0.9.32) a star's assault, in two lines: the one under way there, else the last ended this season */
	function assaultLine(s) {
		const list = (M.assaults || []).filter(a => a.system == s.id); if (!list.length) return null;
		const a = list.find(x => x.open) || list.sort((x, y) => y.res.day - x.res.day)[0], n = id => F.byId(id).name.replace(/^The /, ''), pc = v => Math.ceil(v * 100) + '%';
		if (a.open) return ['Assault on ' + a.world + ': the ' + n(a.attacker) + ' attacks' + (a.cover ? ' · your cover' : ''), 'Day ' + (Math.floor(M.day) - a.from + 1) + ' of ' + a.days + ' · hulls ' + pc(a.h[0]) + ' / ' + pc(a.h[1]) + ' · orbit ' + (Math.abs(a.orbit) < 0.05 ? 'even' : n(a.orbit > 0 ? a.attacker : a.defender) + ' ' + pc(Math.abs(a.orbit)))];
		const r = a.res, lo = r.winner == a.attacker ? a.defender : a.attacker;
		return ['Assault on ' + a.world + ' ended day ' + r.day, 'Won by the ' + n(r.winner) + (r.how == 'sunk' ? ': the ' + n(lo) + '\'s capital ship sunk' : ', on hull')];
	}
	function box(ctx, x, y, w, h) { ctx.fillStyle = C.panel; ctx.fillRect(x, y, w, h); ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1) }
	function textAt(ctx, s, x, y, o) { return text(ctx, s, x, y, o) }
	function text(ctx, s, x, y, o) { o = o || {}; if (typeof s == 'string' && window.RiftSectors) s = window.RiftSectors.show(s);   /* (an unclaimed system by its sector's name: sectors.js) */ ctx.font = (o.weight || 500) + ' ' + (o.size || 13) + 'px ' + (o.mono ? MONO : SANS); ctx.fillStyle = o.col || C.text; ctx.textAlign = o.align || 'left'; ctx.fillText(s, x, y) }

	/* ---- control ---- */
	function zoom(f) { if (orr()) return O.zoom(f); M.D = Math.max(0.3, Math.min(DMAX, M.D * f)) }
	function turn(dx, dy) { if (orr()) return O.turn(dx, dy); M.yaw += dx; M.pitch = Math.max(-1.45, Math.min(1.45, M.pitch + dy)) }
	function home() { if (orr()) return O.home(); if (M.here) { M.focus = at(M.here).slice(); M.D = Math.max(3 * M.range, 12) } }
	/* (0.9.16) the tabs: the orrery opens on the current system, or on the one given */
	function setTab(tab, star) {
		if (tab == 'orrery' && !O) return;
		const was = M.tab; M.tab = tab == 'orrery' ? 'orrery' : 'galaxy';
		if (M.tab == 'orrery' && (star || was != 'orrery' && !O.star)) O.show(star || M.here);
	}
	const nextTab = () => setTab(M.tab == 'galaxy' ? 'orrery' : 'galaxy');
	/* (0.9.20) "Show in orrery": the star picked in the galaxy tab */
	function showInOrrery() { if (!O || !M.sel) return false; setTab('orrery', M.sel); return true }
	function pick(x, y) {
		if (orr()) return O.pick(x, y);
		let best = null; for (const h of M.hits) { const d = Math.hypot(h.x - x, h.y - y); if (d < 16 && (!best || d < best.d)) best = {h, d} }
		if (!best) return false;
		if (best.h.kind == 'cluster') { M.focus = best.h.cl.at.slice(); M.D = 60; return true }
		M.sel = best.h.s; M.info = null; return true;
	}
	/* (the prologue's plan, Part 4) from the star picked, or from you, to the next one that way on the screen ('up', 'down', 'left', 'right'),
	   which is picked as a tap picks it; near the edge the view goes along. false: there is none that way */
	function stepStar(way) {
		const Pn = window.RiftPadNav; if (orr() || !Pn || !K) return false;
		const from = M.sel || M.here, p = from && proj(at(from)), c = p ? {x: p[0], y: p[1]} : {x: W / 2, y: H / 2}, L = M.hits.filter(h => !(h.s && from && h.s.id == from.id)), i = Pn.toward(c, L, way); if (i < 0) return false;
		if (L[i].kind == 'cluster') { M.focus = L[i].cl.at.slice(); M.D = 60; M.sel = null; M.info = null; return true }
		M.sel = L[i].s; M.info = null; if (Math.abs(L[i].x - W / 2) > W * 0.3 || Math.abs(L[i].y - H / 2) > H * 0.25) M.focus = at(M.sel).slice(); return true;
	}
	/* two stars in the view, side by side; and where a star is on the screen as last drawn ([x, y, depth, scale], or null behind it) */
	function showBoth(a, b) { const p = at(a), q = at(b), d = dist(p, q); M.sel = null; M.info = null; M.focus = p.map((v, i) => (v + q[i]) / 2); M.D = Math.max(0.3, d * 2.6); M.yaw = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2; M.pitch = 0.3 }
	const where = x => K && !orr() ? proj(at(x)) : null;
	/* (0.9.99) opened while you read a high wake: its star picked, and the view wide enough for it and you */
	function showHigh() { const x = M.high.star, d = M.here ? dist(at(M.here), at(x)) : 0; M.sel = x; M.info = null; M.focus = M.here ? at(M.here).map((v, i) => (v + at(x)[i]) / 2) : at(x).slice(); M.D = Math.max(4, d * 2.4) }
	/* ---- (plan-rifthelm-drydock-sectors.md, Part 10) the black holes within reach of where the ship is, for a ship with the phaser:
	   those within a phase's reach (travel.js WORM.reach), the nearest first, each with how far it is, how it is reached (one phase,
	   from a black hole of the Rift; else so many jumps) and where its wormhole leads. A row picks its black hole on the map, the
	   view wide enough for it and the ship: Route (or Enter) then plots the phase lane or the jumps, as for any star picked ---- */
	const HOLES = {rows: 10, row: 36};
	function holeList() {
		const s = M.here; if (!s) return null;
		if (!M.holeList || M.holeList.id != s.id || M.holeList.range != M.range || M.holeList.chart != T.chart()) { const all = T.holesNear(s, T.WORM.reach, HOLES.rows);
			M.holeList = {chart: T.chart(), id: s.id, range: M.range, at: T.isHole(s), reach: T.WORM.reach, more: !!all.more, rows: all.map(e => Object.assign(e, {way: !!T.charted(e.star), to: T.charted(e.star) || T.across(e.star), jumps: Math.max(1, Math.ceil(e.d / Math.max(0.1, M.range) - 1e-9))}))} }
		return M.holeList;
	}
	function pickHole(x) { const d = M.here ? dist(at(M.here), at(x)) : 0; M.sel = x; M.info = null; M.focus = M.here ? at(M.here).map((v, i) => (v + at(x)[i]) / 2) : at(x).slice(); M.D = Math.max(4, d * 2.4) }
	/* the next one of the list (k: 1 or -1) picked; the list opened if it was not. false: there is none */
	function stepHole(k) {
		if (!M.phaser) return false; M.holes = true; const L = holeList(), n = L ? L.rows.length : 0; if (!n) return false;
		const i = L.rows.findIndex(e => M.sel && e.star.id == M.sel.id); pickHole(L.rows[i < 0 ? (k > 0 ? 0 : n - 1) : (i + k + n) % n].star); return true;
	}
	function holesPanel(ctx, B) {
		const L = holeList(); if (!L) return;
		const TT = window.RiftI18n ? window.RiftI18n.T : (q, v) => { let s = q; for (const k in v || {}) s = s.replace('{' + k + '}', () => v[k]); return s };
		const small = W < 700, pw = small ? W - 32 : 330, px = small ? 16 : W - 16 - pw, py = B.top + 4, room = (small ? H - 16 - 300 : H - 16) - py - 62, rows = L.rows.slice(0, Math.max(1, Math.min(HOLES.rows, Math.floor(room / HOLES.row)))), ph = 62 + Math.max(1, rows.length) * HOLES.row - (rows.length ? 6 : 14);
		const fit = (s, x, y, o, w) => { ctx.font = (o.weight || 500) + ' ' + (o.size || 12) + 'px ' + (o.mono ? MONO : SANS); const m = ctx.measureText(window.RiftSectors ? window.RiftSectors.show(s) : s).width; textAt(ctx, s, x, y, m > w ? Object.assign({}, o, {size: Math.max(9, Math.floor((o.size || 12) * w / m))}) : o) };
		/* a star's name as it is shown, from the star itself: the pilot's own for it, its sector's where it is unclaimed. (Not by the
		   name's letters, as other text is: two stars far apart can have one generated name, and the list names stars of both galaxies) */
		const nm = x => { const Se = window.RiftSectors; return !x ? '' : !Se ? x.name : Se.owns(x.name) ? Se.show(x.name) : Se.label(x) };
		box(ctx, px, py, pw, ph);
		fit(TT('Black holes within reach'), px + 12, py + 22, {size: 14, weight: 600, col: '#c9a0ff'}, pw - 24);
		fit(TT('Within {n} pc of {name}', {n: L.reach, name: nm(M.here)}) + (L.more || L.rows.length > rows.length ? ' · ' + TT('the nearest {n}', {n: rows.length}) : ''), px + 12, py + 40, {size: 11, col: C.muted}, pw - 24);
		M.holeRows = [];
		if (!rows.length) { fit(TT('No black hole within {n} pc', {n: L.reach}), px + 12, py + 62, {size: 12, col: C.amber}, pw - 24); return }
		rows.forEach((e, i) => {
			const y = py + 50 + i * HOLES.row, on = M.sel && M.sel.id == e.star.id, name = nm(e.star), to = nm(e.to), b = {label: name, act: 'hole', hole: e.star, x: px + 6, y, w: pw - 12, h: HOLES.row - 4};
			ctx.fillStyle = on ? 'rgba(201,160,255,0.20)' : 'rgba(201,160,255,0.06)'; ctx.fillRect(b.x, b.y, b.w, b.h); if (on) { ctx.strokeStyle = '#c9a0ff'; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1) }
			const how = e.phase ? TT('one phase') : e.jumps == 1 ? TT('1 jump') : TT('about {n} jumps', {n: e.jumps}), right = e.d.toFixed(1) + ' pc · ' + how;
			ctx.font = '500 11px ' + MONO; const rw = ctx.measureText(right).width;
			fit(name, b.x + 6, y + 13, {size: 12, weight: 600}, b.w - 18 - rw); textAt(ctx, right, b.x + b.w - 6, y + 13, {size: 11, mono: true, align: 'right', col: e.phase ? '#c9a0ff' : C.text});
			fit(e.way ? TT('leads to {name}, by the chart', {name: to}) : e.to ? TT(e.star.rift ? 'leads home, to {name}' : 'leads into the Rift, to {name}', {name: to}) : TT('leads to somewhere'), b.x + 6, y + 27, {size: 11, col: C.muted}, b.w - 12);
			M.pbtn.push(b); M.holeRows.push({name, id: e.star.id, d: e.d, how, to: e.to ? to : null, x: b.x + b.w / 2, y: b.y + b.h / 2});
		});
	}
	function focusSel() { if (orr()) return O.focusSel(); if (M.sel) { M.focus = at(M.sel).slice(); if (M.D > 80) M.D = 40 } }
	/* pointer input from play.js, in HUD pixels; returns an action for buttons */
	let drag = null, pinch = null;
	const pts = new Map();
	function down(p) {
		const b = (M.buttons || []).find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
		if (b && b.tab) { setTab(b.tab); return null }
		if (b && b.act == 'orrery') { showInOrrery(); return null }
		if (b && b.act == 'holes') { M.holes = !M.holes; return null }
		if (b && b.hole) { pickHole(b.hole); return null }
		if (b) return b.act;
		pts.set(p.id, p);
		if (pts.size == 2) { const [a, c] = [...pts.values()]; pinch = {d: Math.hypot(a.x - c.x, a.y - c.y), D: 1}; drag = null }
		else drag = {x: p.x, y: p.y, moved: 0};
		return null;
	}
	function move(p) {
		if (pts.has(p.id)) pts.set(p.id, p);
		if (pinch && pts.size == 2) { const [a, c] = [...pts.values()], d = Math.hypot(a.x - c.x, a.y - c.y), f = pinch.d / Math.max(10, d); zoom(f / pinch.D); pinch.D = f; return }
		if (!drag) return;
		const dx = p.x - drag.x, dy = p.y - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = p.x; drag.y = p.y;
		turn(-dx * 0.008, dy * 0.008);
	}
	function up(p) {
		pts.delete(p.id);
		if (pinch) { if (pts.size < 2) pinch = null; return }
		if (drag && drag.moved < 6) pick(p.x, p.y);
		drag = null;
	}
	M.draw = draw; M.zoom = zoom; M.turn = turn; M.home = home; M.pick = pick; M.focusSel = focusSel; M.showHigh = showHigh; M.stepStar = stepStar; M.showBoth = showBoth; M.where = where; M.holeList = null; M.holesOf = holeList; M.stepHole = stepHole; M.pickHole = pickHole; M.down = down; M.move = move; M.up = up; M.describe = describe;
	M.setTab = setTab; M.nextTab = nextTab; M.showInOrrery = showInOrrery; M.orrery = O;
	return M;
}
window.RiftMap = {create};
})();
