/* ===== Ember Reach: the guns you can see (0.8.2) =====
   Each gun is drawn on its hardpoint (combat.js mounts' place on the hull), a model of its own: a laser's housing,
   barrel and lens; a gatling's body and its six barrels, turning as they spool up; the mass driver's rails and coils,
   glowing as it charges; a heavy laser's twin rails; a mining laser's stubby emitter. Fixed guns point along the nose;
   gimballed ones and turrets turn to where they last aimed (combat.js keeps each gun's aim) and back to rest, at their
   own speed; a turret sits on a ring on its side of the hull.
   And what they fire: lasers as a bright core in a coloured halo; rounds as tracers streaking back along their path;
   mass-driver slugs with a long blue trail; missiles and torpedoes with a fading exhaust trail; a flash at the muzzle
   of every shot. Hits: a blue ripple on shields, orange sparks on a hull.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const Me = isNode ? require('./meshes.js') : root.EmberMeshes, Fl = isNode ? require('./flight.js') : root.EmberFlight, C = isNode ? require('./combat.js') : root.EmberCombat;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* each kind: its family (the model), its length in metres (before a big ship's scaling), its lens's colour */
const KINDS = {
	pulse: {fam: 'laser', m: 2.2}, burst: {fam: 'laser', m: 3.2}, heavy: {fam: 'heavy', m: 4.4}, lance: {fam: 'heavy', m: 8}, needle: {fam: 'laser', m: 2.4},
	mining: {fam: 'mining', m: 2.0}, gatling: {fam: 'gatling', m: 2.4}, gatlingM: {fam: 'gatling', m: 3.4}, gatlingL: {fam: 'gatling', m: 5}, driver: {fam: 'driver', m: 4.2}};
/* how they move and show: turn rates (degrees a second), how long after its last shot a gun keeps aiming there, how
   far a ship's guns are drawn, the flash's moment, tracers' and trails' lengths */
const ARMS = {turn: {turret: 160, gimbal: 240}, hold: 1.2, far: 1600, farBig: 4000, flash: 0.06, tracer: {gatling: 26, gatlingM: 32, gatlingL: 40, driver: 140, needle: 60}, trail: 22};
const METAL = [0.36, 0.38, 0.42, 0], DARK = [0.17, 0.18, 0.21, 0], RING = [0.26, 0.27, 0.31, 0];
const lensOf = kind => { const W = C.WEAPONS[kind] || {}; const c = W.col || [1, 0.4, 0.3]; return [c[0], c[1], c[2], 1] };
/* the models, each a metre long along +z from its pivot (scaled when drawn) */
function laser(kind) {
	const m = new Me.Mesh();
	m.add(Me.box([0, 0, -0.08], [0.15, 0.11, 0.28], METAL));
	m.add(Me.box([0, 0.12, -0.12], [0.11, 0.02, 0.16], DARK)).add(Me.box([0, -0.12, -0.12], [0.11, 0.02, 0.16], DARK));   /* heat sinks */
	m.add(Me.cylinder(0.045, 0.18, 0.64, 8, DARK));
	m.add(Me.frustum(0.085, 0.06, 0.6, 0.68, 8, METAL, lensOf(kind)));
	return m;
}
function heavy(kind) {
	const m = new Me.Mesh();
	m.add(Me.box([0, 0, -0.1], [0.2, 0.14, 0.3], METAL));
	for (const x of [-0.09, 0.09]) m.add(Me.box([x, 0, 0.32], [0.035, 0.06, 0.36], DARK));   /* twin rails */
	m.add(Me.frustum(0.07, 0.05, 0.6, 0.7, 8, METAL, lensOf(kind)));
	m.add(Me.box([0, 0.16, -0.1], [0.14, 0.025, 0.2], DARK));
	return m;
}
function mining(kind) {
	const m = new Me.Mesh();
	m.add(Me.box([0, 0, -0.05], [0.17, 0.15, 0.22], [0.55, 0.5, 0.32, 0]));   /* a work-yellow housing */
	m.add(Me.frustum(0.1, 0.05, 0.17, 0.55, 8, DARK, lensOf(kind)));
	return m;
}
function gatlingBody() {
	const m = new Me.Mesh();
	m.add(Me.box([0, 0, -0.14], [0.16, 0.14, 0.22], METAL));
	m.add(Me.box([0.2, -0.02, -0.12], [0.06, 0.1, 0.14], DARK));   /* the feed */
	m.add(Me.cylinder(0.13, 0.06, 0.16, 10, DARK));   /* the shroud's ring */
	return m;
}
function gatlingBarrels() {
	const m = new Me.Mesh();
	for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * Math.PI; m.add(Me.cylinder(0.022, 0.1, 0.7, 6, DARK).place(0, [Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0])) }
	m.add(Me.cylinder(0.1, 0.6, 0.64, 10, METAL));   /* the muzzle ring */
	return m;
}
function driver(charged) {
	const m = new Me.Mesh();
	m.add(Me.box([0, 0, -0.18], [0.14, 0.12, 0.2], METAL));
	for (const x of [-0.06, 0.06]) m.add(Me.box([x, 0, 0.3], [0.025, 0.07, 0.5], DARK));
	for (let k = 0; k < 4; k++) m.add(Me.cylinder(0.1, 0.0 + k * 0.18, 0.06 + k * 0.18, 8, charged ? [0.45, 0.8, 1, 1] : RING));
	return m;
}
function base() { return Me.cylinder(0.3, -0.14, 0.02, 10, RING, DARK) }
/* the meshes to upload: {id: mesh} */
function meshes() {
	const out = {'arm:base': base(), 'arm:gatling': gatlingBody(), 'arm:barrels': gatlingBarrels(), 'arm:driver': driver(false), 'arm:driver:on': driver(true)};
	for (const k of Object.keys(KINDS)) { const f = KINDS[k].fam; if (f == 'laser') out['arm:laser:' + k] = laser(k); if (f == 'heavy') out['arm:heavy:' + k] = heavy(k); if (f == 'mining') out['arm:mining:' + k] = mining(k) }
	return out;
}
/* a gun's model's length on a ship: its own, a little bigger on a big ship, never more than a fifth of a small one */
/* a gun's length: its family's, grown with the ship it is on (a capital's turrets read as turrets from outside) */
function sizeOf(kind, shipLen) { const k = KINDS[kind]; if (!k) return 0; return Math.min(k.m * Math.max(1, Math.sqrt(shipLen / 25)), Math.max(1.2, shipLen * 0.2)) }
/* turn a towards b by at most `max` radians */
function turnTo(a, b, max) {
	const c = Math.max(-1, Math.min(1, dot(a, b))), ang = Math.acos(c); if (ang <= max || ang < 1e-4) return b.slice();
	const k = max / ang, out = norm(add(mul(a, 1 - k), mul(b, k))); return out;
}
/* every frame, for a ship (s: flight state, cs: combat state, shipLen; t: now; dt): where each gun points (kept on the
   gun: g.look) and the draw items: [{id, pos, f, u, r, scale}] in the world, and muzzle flashes as glows */
function frame(s, cs, shipLen, t, dt, out, glows) {
	const nose = Fl.forward(s), up = Fl.toWorld(s.q, [0, 1, 0]);
	for (const g of cs.load.guns) {
		const K = KINDS[g.kind]; if (!K || !g.at) continue;
		const S = sizeOf(g.kind, shipLen), at = add(s.p, Fl.toWorld(s.q, g.at));
		const face = g.face && C.FACE[g.face] ? Fl.toWorld(s.q, C.FACE[g.face]) : nose;
		/* where it should point: where it last aimed, for a moment; then at rest (a turret ahead if its arc reaches, else
		   its own way out; a gimbal along the nose) */
		let want = nose;
		if (g.mount != 'fixed') {
			const rest = g.mount == 'turret' ? (dot(nose, face) > Math.cos((C.TURRET.arc - 5) * Math.PI / 180) ? nose : norm(add(face, mul(nose, 0.3)))) : nose;
			want = g.wantDir && g.wantAt != null && t - g.wantAt < ARMS.hold ? g.wantDir : rest;
			g.look = turnTo(g.look || rest, want, (ARMS.turn[g.mount] || 200) * Math.PI / 180 * dt);
		} else g.look = nose;
		const f = g.look, r0 = cross(up, f), r = len(r0) > 1e-3 ? norm(r0) : Fl.toWorld(s.q, [1, 0, 0]), u = cross(f, r);
		let pivot = at;
		if (g.mount == 'turret') {
			const fr = len(cross(up, face)) > 1e-3 ? norm(cross(up, face)) : Fl.toWorld(s.q, [1, 0, 0]);
			out.push({id: 'arm:base', pos: at, f: face, u: cross(face, fr), r: fr, scale: S});
			pivot = add(at, mul(face, S * 0.18));
		}
		if (K.fam == 'gatling') {
			out.push({id: 'arm:gatling', pos: pivot, f, u, r, scale: S});
			/* the barrels turn with the spin, up to 12 turns a second */
			const spin = C.spinOf(g, t); g.barrelA = ((g.barrelA || 0) + spin * 12 * 2 * Math.PI * dt) % (2 * Math.PI); g.spin = spin;
			const c = Math.cos(g.barrelA), sn = Math.sin(g.barrelA);
			out.push({id: 'arm:barrels', pos: pivot, f, u: add(mul(u, c), mul(r, -sn)), r: add(mul(r, c), mul(u, sn)), scale: S});
		} else if (K.fam == 'driver') out.push({id: g.charge > 0 ? 'arm:driver:on' : 'arm:driver', pos: pivot, f, u, r, scale: S});
		else out.push({id: 'arm:' + K.fam + ':' + g.kind, pos: pivot, f, u, r, scale: S});
		/* the flash at its muzzle */
		if (g.shotAt != null && t - g.shotAt < ARMS.flash && glows) {
			const W = C.WEAPONS[g.kind] || {}, c = W.col || [1, 0.8, 0.5], tip = add(pivot, mul(f, S * 0.72)), big = K.fam == 'heavy' || K.fam == 'driver' ? 2 : 1;
			glows.push({pos: tip, radius: S * 0.35 * big, col: [Math.min(1, c[0] + 0.3), Math.min(1, c[1] + 0.3), Math.min(1, c[2] + 0.3)], alpha: 1 - (t - g.shotAt) / ARMS.flash, scale: 3, min: 0.004});
		}
	}
}
/* what's in flight, as glows: lasers' beams (a hot core in a coloured halo), rounds' tracers, slugs' trails,
   missiles' exhaust (each missile keeps the last of its places, m.trail) */
function shots(list, beams, t, glows) {
	for (const m of list) {
		const W = C.WEAPONS[m.kind] || {}, col = W.col || [1, 0.8, 0.5];
		if (m.kind == 'missile' || m.kind == 'torpedo') {
			const big = m.kind == 'torpedo';
			glows.push({pos: m.p, radius: big ? 6 : 3.5, col: [1, 0.85, 0.6], alpha: 1, scale: 4, min: big ? 0.012 : 0.008});
			(m.trail = m.trail || []).push(m.p.slice()); if (m.trail.length > ARMS.trail) m.trail.shift();
			const n = m.trail.length; for (let i = 0; i < n - 1; i++) { const k = i / n; glows.push({pos: m.trail[i], radius: (big ? 5 : 3) * (0.6 + k), col: [0.6, 0.62, 0.7], alpha: 0.35 * k, scale: 3, min: 0.003}) }
			continue;
		}
		const L = ARMS.tracer[m.kind];
		if (L && m.from) {
			/* a tracer: bright at the head, fading back along the way it came */
			const back = sub(m.from, m.p), bl = len(back), Lr = Math.min(L, bl), dir = bl > 0 ? mul(back, 1 / bl) : [0, 0, 0], n = m.kind == 'driver' ? 10 : 5, hot = m.kind == 'driver' ? [0.75, 0.9, 1] : [1, 0.88, 0.55];
			for (let i = 0; i <= n; i++) { const k = i / n; glows.push({pos: add(m.p, mul(dir, Lr * k)), radius: (m.kind == 'driver' ? 2.4 : 1.1) * (1 - 0.6 * k), col: hot, alpha: 1 - k, scale: 3, min: 0.005 * (1 - 0.5 * k)}) }
		} else glows.push({pos: m.p, radius: 2.5, col, alpha: 1, scale: 4, min: 0.007});
	}
	for (const b of beams) {
		const W = C.WEAPONS[b.kind] || {}, d = sub(b.b, b.a), L = len(d), n = Math.max(2, Math.min(36, Math.ceil(L / 45))), al = Math.max(0, 1 - (t - b.t) / (W.beam || 0.05)), col = W.col || [1, 0.4, 0.3];
		const thick = b.kind == 'heavy' || b.kind == 'lance' ? 1.8 : b.kind == 'burst' ? 1.3 : b.kind == 'mining' ? 1.0 : 1.1;
		const core = [Math.min(1, col[0] * 0.4 + 0.6), Math.min(1, col[1] * 0.4 + 0.6), Math.min(1, col[2] * 0.4 + 0.6)];
		for (let i = 0; i <= n; i++) {
			const p = add(b.a, mul(d, i / n));
			glows.push({pos: p, radius: thick * 1.8, col, alpha: al * 0.45, scale: 3, min: 0.006});   /* the halo */
			glows.push({pos: p, radius: thick * 0.55, col: core, alpha: al, scale: 3, min: 0.003});    /* the core */
		}
	}
}
/* a hit, as booms ({pos, t, r, col, life}): a blue ripple on shields, orange sparks on a hull */
function impact(pos, t, onHull, big, booms) {
	if (!onHull) { booms.push({pos: pos.slice(), t, r: big ? 26 : 7, col: [0.45, 0.78, 1], life: big ? 0.6 : 0.3}); return }
	booms.push({pos: pos.slice(), t, r: big ? 30 : 4, col: [1, 0.62, 0.28], life: big ? 0.6 : 0.22});
	for (let k = 0; k < (big ? 5 : 3); k++) { const j = [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]; booms.push({pos: add(pos, mul(j, big ? 14 : 4)), t, r: big ? 4 : 1.2, col: [1, 0.8, 0.45], life: 0.18 + Math.random() * 0.2}) }
}
const EmberArms = {KINDS, ARMS, meshes, sizeOf, frame, shots, impact, turnTo};
if (isNode) module.exports = EmberArms; else root.EmberArms = EmberArms;
})(typeof window != 'undefined' ? window : this);
