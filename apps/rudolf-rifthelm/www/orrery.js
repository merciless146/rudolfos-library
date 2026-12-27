/* ===== Rifthelm: the orrery (docs/plan-rifthelm-carriers.md, Part 2).
   The map's second tab: one system, its stars and the bodies the pilot has found (explore.js, Part 1), on their
   orbits as they stand today, top-down to start and turnable as the galaxy map is. Distances are on a log scale, so
   the inner worlds and the outer ones fit together; a companion star's worlds go about the companion, moons about
   their planet once zoomed in, belts as rings. A system never visited shows its main star and its companion (if it
   has one), and nothing else: no planets, no count of them, no belts, ports or colonies.
   layout() is the data (deterministic from the galaxy's seed and the pilot's record; it runs in node for the tests);
   view() draws it on the HUD canvas for map.js and answers its pointer and keys. (0.9.20) Picking a body again zooms
   to it; order() gives the bodies in the order the d-pad steps through them; Enter (or Course) plots a course there.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const G = req('galaxy.js', 'RiftGalaxy'), Sc = req('scene.js', 'RiftScene'), X = req('explore.js', 'RiftExplore'), Mi = req('mining.js', 'RiftMining'),
	T = req('travel.js', 'RiftTravel'), F = req('factions.js', 'RiftFactions');
const Co = () => isNode ? require('./colonies.js') : root.RiftColonies;
const I18 = () => isNode ? require('./i18n.js') : root.RiftI18n;
const tr = (s, v) => { const I = I18(); return I ? I.T(s, v) : s };

/* the drawing's scale: a distance d (AU, from the body it goes round) is drawn at k·log10(1 + d/a0) units; a
   companion's worlds at kB of that, about the companion; moons at moon + moonGap·i units from their planet, shown
   once that is zoom pixels on the screen */
const ORRERY = {a0: 0.05, kB: 0.4, moon: 0.05, moonGap: 0.03, zoom: 10, seg: 96, segLow: 40, top: 1.52};
const rho = au => Math.log10(1 + Math.max(0, au) / ORRERY.a0);
const PORT = {halo: 'Halo (capital)', lantern: 'Lantern', trefoil: 'Trefoil outpost', bloom: 'Bloom', geode: 'Geode (asteroid port)'};

/* a system as the pilot knows it today:
   {star, visited, stars: [{name, cls, T, M, p, companion}], bodies: [{name, kind 'planet', host, c (what it goes
   round, in units), r (its orbit's radius), p, au, type, g, Ts, M, R, ring, gas, alive, moons: [...]}],
   belts: [{name, kind, r}], ports: [{name, world, cls, surface}], colony, carriers: [{name, faction, world}], R (the
   drawing's extent), found (the number of bodies found)} */
function layout(P, star, day) {
	day = day || 0;
	const seen = X.seenOf(P, star.id), visited = seen != null;
	const sc = Sc.build(star, {day, port: null}), AU = Sc.AU_S, comp = sc.bodies.find(b => b.companion);
	const polar = (pos, o, k) => { const dx = pos[0] - o[0], dy = pos[1] - o[1], au = Math.hypot(dx, dy) / AU; return {r: k * rho(au), th: Math.atan2(dy, dx), au} };
	const stars = [{name: star.name, cls: star.cls || star.kind, kind: star.kind, T: star.T, M: star.M, p: [0, 0, 0], main: true}];
	let cP = null;
	if (comp) { const q = polar(comp.pos, [0, 0, 0], 1); cP = [q.r * Math.cos(q.th), q.r * Math.sin(q.th), 0]; stars.push({name: comp.name, cls: comp.cls, kind: 'star', T: comp.T, M: star.companion.M, p: cP, r: q.r, au: q.au, companion: true}) }
	const out = {star, day, visited, stars, bodies: [], belts: [], ports: [], colony: null, carriers: [], found: 0, R: Math.max(1, cP ? Math.hypot(cP[0], cP[1]) + 0.3 : 1)};
	if (!visited) return out;
	const found = new Set(X.foundBodies(P, star).map(b => b.name)), byName = new Map();
	out.found = found.size;
	for (const b of sc.bodies) {
		if (b.kind != 'planet' || b.parent || !found.has(b.name)) continue;
		const B = b.host == 'B' && comp, o = B ? comp.pos : [0, 0, 0], c = B ? cP : [0, 0, 0], q = polar(b.pos, o, B ? ORRERY.kB : 1);
		const s = b.src || {}, e = {name: b.name, kind: 'planet', host: b.host || null, c, r: q.r, th: q.th, au: q.au, p: [c[0] + q.r * Math.cos(q.th), c[1] + q.r * Math.sin(q.th), 0],
			type: b.type, g: b.g, Ts: b.Ts, M: b.M, R: s.R || 1, ring: b.ring || null, gas: !!s.gas, alive: !!(s.alive || s.life > 0.5), moons: []};
		out.bodies.push(e); byName.set(e.name, e);
		out.R = Math.max(out.R, Math.hypot(e.p[0], e.p[1]) + 0.2);
	}
	/* moons: about their planet, in their own direction from it today */
	for (const b of sc.bodies) {
		if (b.kind != 'planet' || !b.parent || !found.has(b.name)) continue;
		const pl = byName.get(b.parent); if (!pl) continue;
		const pb = sc.bodies.find(x => x.name == b.parent), th = Math.atan2(b.pos[1] - pb.pos[1], b.pos[0] - pb.pos[0]);
		pl.moons.push({name: b.name, kind: 'moon', parent: pl.name, th, type: b.type, g: b.g, Ts: b.Ts, M: b.M});
	}
	for (const pl of out.bodies) pl.moons.forEach((m, i) => { m.i = i; m.r = ORRERY.moon + ORRERY.moonGap * i });
	/* belts: rings about the main star, at their charted site's distance */
	if (Mi && Mi.fields) for (const f of Mi.fields(sc, star)) if (f.belt && !f.hidden && f.id == f.belt && found.has(f.name)) {
		const q = polar(f.pos, [0, 0, 0], 1); out.belts.push({name: f.name, kind: 'belt', type: f.kind, r: q.r, au: q.au, th: q.th});
		out.R = Math.max(out.R, q.r + 0.2);
	}
	/* ports at the bodies found (a system with a port is found whole), the colony there, and the small factions'
	   fleet carriers in the system today (each by a world of its own choosing, or by the star) */
	const atWorld = w => !w || byName.has(w);
	for (const q of T.portsAt(star, day)) if (atWorld(q.world)) out.ports.push({name: q.surface ? q.name : q.maw ? 'The Interstellar Marshals\' anchorage' : q.anchorage ? 'Precursor anchorage' : (q.field && q.field != 'ring' ? star.name + ' belt ' : q.world ? q.world + ' ' : '') + (PORT[q.cls] || 'port'), world: q.field && q.field != 'ring' ? null : q.world || null,   /* (0.9.98: an asteroid port in a belt is at no world) */ cls: q.cls, surface: !!q.surface,
		dry: !q.surface && !q.maw && Sc.drydockBy(T.population(star, day, 0), !!(q.colony || q.player), !!q.drydock, !!q.anchorage)});   /* (plan-rifthelm-drydock-sectors Part 4, item 2: said on the port's line; no marker of its own) */
	const C = Co(), col = C && P ? C.worldColonyAt(P, star.id) : null;
	if (col && atWorld(col.world)) out.colony = {world: col.world || null, stage: col.stage, port: col.port, mine: !col.foreign && !col.orphan && !(P.others || []).includes(col), orphan: !!col.orphan};
	for (const m of F.minors()) {
		if (!m.carrier) continue;
		const w = F.whereIs(m, day); if (w.moving || !w.site || w.site.id != star.id) continue;
		const pl = out.bodies.filter(b => !b.host), pick = pl.length ? pl[G.hashStr('carrier:' + m.id) % pl.length] : null;
		out.carriers.push({name: m.carrier.name, faction: m.name, cls: m.carrier.class, world: pick ? pick.name : null});
	}
	return out;
}

/* ---------- the view ---------- */
const C = {cyan: '#6cc9e8', amber: '#f2a33a', text: '#e8edf6', muted: '#9fb0cc', panel: 'rgba(8,14,26,0.86)', line: '#2a3a5c', green: '#7fd1a8', violet: '#c9a0ff'};
const SANS = 'Inter, system-ui, sans-serif', MONO = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
function tColor(T0) { const t = Math.max(2400, Math.min(30000, T0 || 5800)); return t > 9000 ? [170, 195, 255] : t > 7000 ? [220, 228, 255] : t > 5600 ? [255, 244, 220] : t > 4400 ? [255, 214, 160] : t > 3300 ? [255, 176, 120] : [255, 140, 100] }
const TYPE_COL = {Barren: '#a59c94', Desert: '#d8b27a', Ocean: '#4f8fd8', Tundra: '#bcd3df', Terra: '#7fb36a', Forest: '#4f9a5a', EarthLike: '#5fb0e0', Exotic: '#c9a0ff', Ice: '#d6ecff', Lava: '#ff7a4a'};
const typeCol = b => TYPE_COL[b.type] || (b.gas ? '#e0b98a' : '#b9b2aa');
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = v => { const l = Math.hypot(...v); return v.map(q => q / l) };
function text(ctx, s, x, y, o) { o = o || {}; if (typeof s == 'string' && window.RiftSectors) s = window.RiftSectors.show(s); ctx.font = (o.weight || 500) + ' ' + (o.size || 13) + 'px ' + (o.mono ? MONO : SANS); ctx.fillStyle = o.col || C.text; ctx.textAlign = o.align || 'left'; ctx.fillText(s, x, y) }

/* M: the star map (map.js): player, day, here (the current system), lowPower */
function view(M) {
	const V = {star: null, yaw: -Math.PI / 2, pitch: ORRERY.top, D: 4, focus: [0, 0, 0], sel: null, L: null, hits: [], buttons: []};
	let key = '';
	/* the layout, made again only when the system, the day or what is found changes */
	function data() {
		const s = V.star || M.here; if (!s) return null;
		const sn = M.player && X.seenOf(M.player, s.id), k = s.id + '|' + Math.floor(M.day || 0) + '|' + (sn == null ? '-' : sn == 'all' ? 'all' : sn.length) + '|' + (M.player && M.player.colonies ? M.player.colonies.length : 0);   /* (the pilot's own carrier is drawn from M.carrier, not kept in the layout) */
		if (k != key || !V.L) { V.L = layout(M.player, s, M.day || 0); key = k }
		return V.L;
	}
	/* open on a system (the current one by default): its whole drawing in view, top-down */
	function show(star) {
		V.star = star || M.here; V.sel = null; key = ''; V.L = null;
		const L = data(); V.focus = [0, 0, 0]; V.yaw = -Math.PI / 2; V.pitch = ORRERY.top; V.D = fit(L); V.auto = true;
	}
	const fit = L => Math.max(1.2, (L ? L.R : 1) * 2.3 * Math.max(1, 1.1 * (H || 1) / (W || 1)));
	let W = 1, H = 1, K = null;
	function cam() {
		const cy = Math.cos(V.yaw), sy = Math.sin(V.yaw), cp = Math.cos(V.pitch), sp = Math.sin(V.pitch);
		const back = [cy * cp, sy * cp, sp], pos = V.focus.map((v, i) => v + back[i] * V.D);
		const f = back.map(v => -v), r = nrm(cross(f, [0, 0, 1])), u = cross(r, f);
		return {pos, f, r, u};
	}
	function proj(p) {
		const d = [p[0] - K.pos[0], p[1] - K.pos[1], p[2] - K.pos[2]], z = d[0] * K.f[0] + d[1] * K.f[1] + d[2] * K.f[2];
		if (z <= V.D * 0.02) return null;
		const k = H / 2 / Math.tan(30 * Math.PI / 180) / z;
		return [W / 2 + (d[0] * K.r[0] + d[1] * K.r[1] + d[2] * K.r[2]) * k, H / 2 - (d[0] * K.u[0] + d[1] * K.u[1] + d[2] * K.u[2]) * k, z, k];
	}
	function orbit(ctx, c, r, seg) {
		ctx.beginPath(); let first = true;
		for (let i = 0; i <= seg; i++) { const a = i / seg * 2 * Math.PI, p = proj([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), c[2] || 0]); if (!p) { first = true; continue } first ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]); first = false }
		ctx.stroke();
	}
	/* top: where the drawing may start (below the map's tab bar) */
	function draw(ctx, w, h, t, top) {
		W = w; H = h; K = cam(); V.hits = [];
		const L = data(); if (!L) return;
		if (V.auto) V.D = fit(L);   /* (the whole system in view, whatever the screen's shape, until you zoom or turn) */
		const seg = M.lowPower ? ORRERY.segLow : ORRERY.seg;
		/* orbits, then belts */
		ctx.lineWidth = 1;
		for (const b of L.bodies) { ctx.strokeStyle = V.sel && V.sel.name == b.name ? 'rgba(242,163,58,0.7)' : 'rgba(108,201,232,0.28)'; orbit(ctx, b.c, b.r, seg) }
		if (L.stars[1] && L.visited) { ctx.strokeStyle = 'rgba(159,176,204,0.16)'; ctx.setLineDash([2, 6]); orbit(ctx, [0, 0, 0], L.stars[1].r, seg); ctx.setLineDash([]) }
		for (const b of L.belts) {
			ctx.strokeStyle = V.sel && V.sel.name == b.name ? 'rgba(242,163,58,0.8)' : 'rgba(201,164,106,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([1, 4]); orbit(ctx, [0, 0, 0], b.r, seg * 2); ctx.setLineDash([]); ctx.lineWidth = 1;
			const p = proj([b.r * Math.cos(b.th), b.r * Math.sin(b.th), 0]); if (p) { V.hits.push({x: p[0], y: p[1], o: b}); text(ctx, b.name.replace(L.star.name + ' ', ''), p[0] + 6, p[1] - 6, {size: 10, col: '#c9a46a'}) }
		}
		/* the stars */
		for (const s of L.stars) {
			const p = proj(s.p); if (!p) continue;
			const c = s.kind == 'black hole' ? [40, 30, 60] : tColor(s.T), size = s.main ? 9 : 7;
			const gl = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], size * 2.6); gl.addColorStop(0, 'rgba(' + c + ',0.55)'); gl.addColorStop(1, 'rgba(' + c + ',0)');
			ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(p[0], p[1], size * 2.6, 0, 7); ctx.fill();
			ctx.fillStyle = 'rgb(' + c + ')'; ctx.beginPath(); ctx.arc(p[0], p[1], size, 0, 7); ctx.fill();
			if (s.kind == 'black hole') { ctx.strokeStyle = C.violet; ctx.lineWidth = 1.6; ctx.stroke() }
			text(ctx, s.name + ' · ' + s.cls, p[0] + size + 6, p[1] + size + 10, {size: 12, weight: 600, col: 'rgb(' + c + ')'});
			V.hits.push({x: p[0], y: p[1], o: s, star: true});
		}
		/* the planets, their moons once near enough, and what is at them */
		for (const b of L.bodies) {
			const p = proj(b.p); if (!p) continue;
			const size = Math.max(2.5, Math.min(7, 2.5 + Math.log2(Math.max(0.2, b.R)) * 1.4));
			if (b.ring) { ctx.strokeStyle = 'rgba(220,210,190,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(p[0], p[1], size * 2, size * 0.8, -0.3, 0, 7); ctx.stroke() }
			ctx.fillStyle = typeCol(b); ctx.beginPath(); ctx.arc(p[0], p[1], size, 0, 7); ctx.fill();
			if (b.alive) { ctx.strokeStyle = C.green; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p[0], p[1], size + 2.5, 0, 7); ctx.stroke() }
			V.hits.push({x: p[0], y: p[1], o: b});
			const near = p[3] * ORRERY.moon > ORRERY.zoom;
			if (near || L.bodies.length < 14) text(ctx, b.name.replace(L.star.name + ' ', ''), p[0] + size + 4, p[1] - size - 2, {size: 11, col: C.muted});
			if (near) for (const m of b.moons) {
				ctx.strokeStyle = 'rgba(159,176,204,0.22)'; orbit(ctx, b.p, m.r, 32);
				const q = proj([b.p[0] + m.r * Math.cos(m.th), b.p[1] + m.r * Math.sin(m.th), 0]); if (!q) continue;
				ctx.fillStyle = typeCol(m); ctx.beginPath(); ctx.arc(q[0], q[1], 2.2, 0, 7); ctx.fill();
				if (p[3] * ORRERY.moonGap > 40) text(ctx, m.name.replace(b.name + ' ', ''), q[0] + 5, q[1] + 4, {size: 10, col: C.muted});
				V.hits.push({x: q[0], y: q[1], o: m});
			}
		}
		const mark = (world, i, col, shape, label) => {
			const b = world ? L.bodies.find(x => x.name == world) : null, p = proj(b ? b.p : [0, 0, 0]); if (!p) return;
			const x = p[0] + 10 + i * 9, y = p[1] + 9;
			ctx.fillStyle = col; ctx.beginPath(); if (shape == 'diamond') { ctx.moveTo(x, y - 4); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 4, y) } else ctx.rect(x - 3, y - 3, 6, 6); ctx.fill();
			if (label) text(ctx, label, x + 7, y + 4, {size: 10, col});
		};
		const at = {};
		const slot = w => (at[w || ''] = (at[w || ''] || 0) + 1) - 1;
		for (const q of L.ports) mark(q.world, slot(q.world), C.amber, 'square', null);
		if (L.colony) mark(L.colony.world, slot(L.colony.world), C.green, 'square', null);
		for (const c of L.carriers) mark(c.world, slot(c.world), C.cyan, 'diamond', null);
		/* (the carriers plan, Part 4, item 1) the pilot's own carrier: where it is parked, by its name, and where it is bound */
		{ const K = ownHere(L); if (K) { const at = (w, col, label, hollow) => { const p = proj(placeOf(L, w)); if (!p) return; const i = slot(w), x = p[0] + 10 + i * 9, y = p[1] + 9; ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 5); ctx.lineTo(x - 5, y); ctx.closePath(); if (hollow) { ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.stroke() } else { ctx.fillStyle = col; ctx.fill() } if (label) text(ctx, label, x + 8, y + 4, {size: 10, col}) };
			at(K.world || null, C.green, K.name, false); if (K.local) at(K.moveWorld || null, C.green, null, true); V.own = {world: K.world || null, to: K.local ? K.moveWorld || null : undefined, guest: !!K.guest} } else V.own = null }
		/* the picked one */
		if (V.sel) {
			const o = V.sel, pl = o.kind == 'moon' ? L.bodies.find(b => b.name == o.parent) : null;
			const w = o.kind == 'moon' ? (pl ? [pl.p[0] + o.r * Math.cos(o.th), pl.p[1] + o.r * Math.sin(o.th), 0] : null) : o.kind == 'belt' ? [o.r * Math.cos(o.th), o.r * Math.sin(o.th), 0] : o.p;
			const p = w && proj(w); if (p) { ctx.strokeStyle = C.amber; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(p[0], p[1], 12, 0, 7); ctx.stroke() }
		}
		const at0 = q => { const r = rho(Math.hypot(q[0], q[1]) / Sc.AU_S), th = Math.atan2(q[1], q[0]); return [r * Math.cos(th), r * Math.sin(th), 0] };
		/* (0.9.92) the low wake you are after: where it is, and how long it has left (map.js's M.wake, set by play.js) */
		V.wake = null;
		if (M.wake && L.star.id == M.wake.star) {
			const p = proj(at0(M.wake.p));
			if (p) {
				ctx.strokeStyle = C.cyan; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(p[0], p[1], 14, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(p[0], p[1], 8, 0, 7); ctx.stroke();
				ctx.fillStyle = C.cyan; ctx.beginPath(); ctx.arc(p[0], p[1], 2.5, 0, 7); ctx.fill();
				text(ctx, M.wake.name, p[0], p[1] + 30, {size: 12, weight: 600, col: C.cyan, align: 'center'}); V.wake = {x: p[0], y: p[1]};
			}
		}
		/* (0.9.87) the ship targeted in cruise: where it is, and its heading (map.js's M.cruiser, set by play.js) */
		V.cruiser = null;
		if (M.cruiser && L.star.id == M.cruiser.star) {
			const AU = Sc.AU_S, a = at0(M.cruiser.p), p = proj(a);
			if (p) {
				const step0 = Math.max(0.02, Math.hypot(...M.cruiser.p) / AU * 0.02) * AU, b = proj(at0(M.cruiser.p.map((v, i) => v + M.cruiser.f[i] * step0))), g = b ? Math.atan2(b[1] - p[1], b[0] - p[0]) : 0;
				ctx.strokeStyle = ctx.fillStyle = C.amber; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(p[0], p[1], 14, 0, 7); ctx.stroke();
				ctx.beginPath(); ctx.moveTo(p[0] + Math.cos(g) * 9, p[1] + Math.sin(g) * 9); ctx.lineTo(p[0] + Math.cos(g + 2.5) * 7, p[1] + Math.sin(g + 2.5) * 7); ctx.lineTo(p[0] + Math.cos(g - 2.5) * 7, p[1] + Math.sin(g - 2.5) * 7); ctx.closePath(); ctx.fill();
				ctx.beginPath(); ctx.moveTo(p[0] + Math.cos(g) * 14, p[1] + Math.sin(g) * 14); ctx.lineTo(p[0] + Math.cos(g) * 40, p[1] + Math.sin(g) * 40); ctx.stroke();
				text(ctx, M.cruiser.name, p[0] + 14, p[1] - 22, {size: 12, weight: 600, col: C.amber}); V.cruiser = {x: p[0], y: p[1], heading: g};
			}
		}
		/* where you are */
		if (M.here && L.star.id == M.here.id) text(ctx, 'You are here', 16, top + 18, {size: 11, col: C.cyan, weight: 600});
		panel(ctx, L);
	}
	function box(ctx, x, y, w, h) { ctx.fillStyle = C.panel; ctx.fillRect(x, y, w, h); ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1) }
	/* (the carriers plan, Part 4, item 1) the pilot's own carrier, when it is in the system shown (map.js's M.carrier, set by play.js):
	   {name, at, world, move, local, moveWorld} */
	const ownHere = L => M.carrier && L && M.carrier.at == L.star.id ? M.carrier : null;
	const worldOf = o => o.main ? null : o.name;
	/* where a body is in the drawing, by its name (null: the main star): a world, a companion star, or a moon (at its planet) */
	function placeOf(L, w) { if (!w) return [0, 0, 0]; const b = L.bodies.find(x => x.name == w); if (b) return b.p; const st = L.stars.find(x => x.name == w); if (st) return st.p; const pl = L.bodies.find(x => x.moons.some(m => m.name == w)); return pl ? pl.p : [0, 0, 0] }
	/* the button under the picked body: 'Move carrier here', or the order to it withdrawn; none where it is parked, or for a belt */
	function carrierAct(L, o) {
		const K = ownHere(L); if (!K || K.guest || !o || o.kind == 'belt') return null; const w = worldOf(o);   /* (a wing's guest sees the host's carrier, and does not order it about) */
		if (K.local && (K.moveWorld || null) == w) return 'withdraw';
		return (K.world || null) == w ? null : 'move';
	}
	function panel(ctx, L) {
		const small = W < 700, pw = small ? W - 32 : 340, px = 16, lines = describe(L, V.sel), ca = carrierAct(L, V.sel), ph = 30 + lines.length * 18 + (ca ? 46 : 0), py = H - ph - 16;
		box(ctx, px, py, pw, ph);
		if (ca) { const b = {label: tr(ca == 'withdraw' ? 'Withdraw the carrier\'s order' : 'Move carrier here'), act: 'shift', x: px + 12, y: py + ph - 46, w: Math.min(pw - 24, 240), h: 34};
			ctx.fillStyle = 'rgba(127,209,168,0.14)'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = C.green; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
			text(ctx, b.label, b.x + b.w / 2, b.y + 22, {align: 'center', size: 13, weight: 600}); if (M.pbtn) M.pbtn.push(b); V.cbtn = b } else V.cbtn = null;
		ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
		let y = py + 22;
		lines.forEach((l, i) => { text(ctx, l.t, px + 12, y, {size: i ? 12 : 17, weight: i ? 500 : 600, col: l.col || (i > 1 ? C.text : i ? C.muted : C.text), mono: l.mono}); y += i ? 18 : 22 });
		ctx.restore();
	}
	/* the panel's lines: the system, or the body picked */
	function describe(L, o) {
		const s = L.star, out = [];
		if (!o) {
			out.push({t: s.name}, {t: L.stars.map(x => x.cls).join(' + ') + (L.stars.length > 1 ? ' · a binary system' : ' · a single star')});
			if (!L.visited) out.push({t: tr('Not visited: only its stars are known'), col: C.amber});
			else {
				out.push({t: tr('Bodies found: {n}', {n: L.found}), col: C.cyan});
				for (const q of L.ports) out.push({t: 'Port: ' + q.name + (q.dry ? ', with a drydock' : '')});
				if (L.colony) out.push({t: (L.colony.mine ? 'Your colony' : L.colony.orphan ? 'An independent colony' : 'Another pilot\'s colony') + (L.colony.world ? ' at ' + L.colony.world : ''), col: C.green});
				for (const c of L.carriers) out.push({t: c.faction + '\'s ' + c.cls + ' ' + c.name + (c.world ? ' by ' + c.world : ''), col: C.cyan});
			}
			{ const K = ownHere(L); if (K) out.push({t: tr(K.guest ? 'The wing\'s carrier: {n}, by {w}' : 'Your carrier: {n}, by {w}', {n: K.name, w: K.world || s.name}), col: C.green}) }
			out.push({t: 'Drag to turn · wheel or pinch to zoom · Tab: the galaxy', col: C.muted});
			return out;
		}
		/* (0.9.20) what picking it does next */
		const hint = {t: 'Enter or Course: plot a course' + (o.kind == 'moon' || o.kind == 'belt' ? '' : ' · pick it again to zoom'), col: C.muted};
		if (o.main || o.companion) {
			out.push({t: o.name}, {t: (o.cls || 'star') + ' class · ' + (o.M || 0).toFixed(2) + ' suns · ' + Math.round(o.T || 0).toLocaleString('en-US') + ' K'});
			if (o.companion) out.push({t: 'The companion: ' + (o.au < 10 ? o.au.toFixed(1) : Math.round(o.au)) + ' AU from ' + s.name});
			ownLine(L, o, out); out.push(hint);
			return out;
		}
		if (o.kind == 'belt') { out.push({t: o.name}, {t: 'An asteroid belt (' + o.type + ') · ' + o.au.toFixed(o.au < 10 ? 2 : 1) + ' AU'}, hint); return out }
		const P = M.player, isMoon = o.kind == 'moon', host = isMoon ? null : o.host == 'B' ? L.stars[1] : L.stars[0];
		out.push({t: X.nameOf && P ? X.nameOf(P, s.id, o.name) : o.name});
		out.push({t: (isMoon ? 'A moon of ' + o.parent.replace(s.name + ' ', '') : o.type + (o.gas ? ' gas giant' : ' world')) + ' · ' + (o.g || 0).toFixed(2) + ' g · ' + Math.round(o.Ts || 0) + ' K'});
		if (!isMoon) out.push({t: o.au.toFixed(o.au < 10 ? 2 : 1) + ' AU from ' + host.name + (o.ring ? ' · ' + o.ring + ' rings' : '') + (o.moons.length ? ' · ' + o.moons.length + (o.moons.length == 1 ? ' moon' : ' moons') + ' found' : '')});
		const sv = P && X.surveyed(P, s.id, o.name), ld = P && X.landedOn(P, s.id, o.name);
		out.push({t: sv && ld ? 'Surveyed and landed on by you' : sv ? 'Surveyed by you' : ld ? 'Landed on by you' : 'Not surveyed', col: sv || ld ? C.green : C.muted});
		const here = [...L.ports.filter(q => q.world == o.name).map(q => q.name + (q.dry ? ', with a drydock' : '')), ...(L.colony && L.colony.world == o.name ? [(L.colony.mine ? 'your colony' : 'a colony') + (L.colony.port ? ' (' + L.colony.port + ')' : '')] : []), ...L.carriers.filter(c => c.world == o.name).map(c => c.name + ' (' + c.cls + ')')];
		if (here.length) out.push({t: 'Here: ' + here.join(', '), col: C.amber});
		ownLine(L, o, out); out.push(hint);
		return out;
	}
	/* the pilot's own carrier at the body picked: parked there, or under orders to move there */
	function ownLine(L, o, out) { const K = ownHere(L); if (!K) return; const w = worldOf(o);
		if ((K.world || null) == w) out.push({t: tr(K.guest ? 'The wing\'s carrier {n} is parked here' : 'Your carrier {n} is parked here', {n: K.name}), col: C.green});
		else if (K.local && (K.moveWorld || null) == w) out.push({t: tr(K.guest ? 'The wing\'s carrier {n} is under orders to move here' : 'Your carrier {n} is under orders to move here', {n: K.name}), col: C.green}) }
	/* ---- control ---- */
	function zoom(f) { V.auto = false; V.D = Math.max(0.05, Math.min(60, V.D * f)) }
	function turn(dx, dy) { if (!dx && !dy) return; V.auto = false; V.yaw += dx; V.pitch = Math.max(-ORRERY.top, Math.min(ORRERY.top, V.pitch + dy)) }
	function pick(x, y) {
		let best = null; for (const h of V.hits) { const d = Math.hypot(h.x - x, h.y - y); if (d < 16 && (!best || d < best.d)) best = {h, d} }
		if (!best) { V.sel = null; return false }
		/* (0.9.20) the one already picked, picked again: zoom to it (a tap, as a click) */
		if (V.sel && same(V.sel, best.h.o)) { focusSel(); return true }
		V.sel = best.h.o; return true;
	}
	const same = (a, b) => a.name == b.name && a.kind == b.kind;
	/* (0.9.20) the stars, each world in its order out from its star with its moons after it, then the belts: the order
	   the d-pad (and Q and E) steps through; step(+1 or -1) picks the next or the one before */
	function order() {
		const L = data(); if (!L) return [];
		const byR = (a, b) => a.r - b.r, out = [...L.stars];
		for (const h of [null, 'B']) for (const b of L.bodies.filter(x => (x.host || null) == h).sort(byR)) out.push(b, ...b.moons);
		return [...out, ...L.belts.slice().sort(byR)];
	}
	function step(d) {
		const list = order(); if (!list.length) return null;
		const i = V.sel ? list.findIndex(o => same(o, V.sel)) : -1;
		V.sel = list[i < 0 ? (d > 0 ? 0 : list.length - 1) : (i + d + list.length) % list.length];
		return V.sel;
	}
	/* (0.9.20) what a course is plotted to: the system shown, and the body picked in it */
	const target = () => { const L = data(); return L && V.sel ? {star: L.star, here: !!(M.here && L.star.id == M.here.id), o: V.sel} : null };
	/* zoom to the body picked (its moons come into view) */
	function focusSel() { const o = V.sel; if (!o || o.kind == 'moon' || o.kind == 'belt') return; V.auto = false; V.focus = (o.p || [0, 0, 0]).slice(); V.D = Math.min(V.D, o.main ? fit(V.L) : o.companion ? 2 : 0.6) }
	Object.assign(V, {show, data, draw, zoom, turn, pick, focusSel, order, step, target, carrierAct: () => carrierAct(data(), V.sel), describe: o => describe(data(), o === undefined ? V.sel : o), home: () => show(M.here)});
	return V;
}

const RiftOrrery = {ORRERY, rho, layout, view};
if (isNode) module.exports = RiftOrrery; else root.RiftOrrery = RiftOrrery;
})(typeof window != 'undefined' ? window : globalThis);
