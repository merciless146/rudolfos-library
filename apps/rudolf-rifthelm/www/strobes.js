/* ===== Rifthelm: running lights (0.9.4; the owner, 2026-12-07).
   Ships and ports carry lights that come on by themselves when it is dark enough to need them (dark: in a world's
   shadow, on a world's night side, far out from the star, or by a star that gives no light), and go out in daylight.
   - Ships: a red light on the left wingtip and a green one on the right (who is facing which way, and who gives
     way), each a short flash every second and a bit; a white strobe on the dorsal ridge's peak, a double flash; and
     two comms lights on the fin tips, blinking steadily in turn. All on the hull's corners and tips, clear of the
     markings its skin paints on the wing and the flanks.
   - A port's entrance: green down its right side as you come in, red down its left (the way out), steady. With the
     mouth facing you and the port's own up above, right is the port's -x.
   - (The owner, 2026-12-25) The lanes: out from the entrance stand two rows of lights, one down the side ships come in by (the
     port's -x) and one down the side they leave by (its +x), each row flaring away from the axis as it goes out, and turning
     with the entrance where the entrance turns. Each light has two faces. On the incoming side it shows green outwards (to a
     ship coming in) and red towards the port (to a ship leaving: not this side); on the departing side green towards the
     port (to a ship leaving) and red outwards (to a ship coming in: not this side). Steady, and lit by day as well.
   - Ports: white strobes round a ring's rim, one at each joint between its panels, flashing one after another; an
     amber beacon on each pod's outer end; white strobes round the hub's far end; a red beacon on each radiator's
     and mast's tip.
   - Surface ports: a red beacon on top of everything tall (masts, towers, cranes, silos).
   - The Riftborn carry none of that: their hulls glow of themselves, teal and violet, in slow pulses that run from
     nose to tail, in daylight too (dimmer).
   Positions are in each model's own frame (meshes.js ship(), scene.js STATION, surface.js parts()); play.js places
   them, and render.js draws them as small lights that the hull can hide. */
(function (root) {
'use strict';
const COL = {red: [1, 0.12, 0.08], green: [0.1, 1, 0.3], white: [1, 0.97, 0.9], amber: [1, 0.62, 0.15], comms: [0.6, 0.8, 1], teal: [0.2, 1, 0.78], violet: [0.66, 0.38, 1]};
const LANE = {n: 5, first: 2.2, step: 2.2, least: 40, side: 1.35, flare: 0.22, day: 0.75, keep: 260, beside: 150, beyond: 400, way: [420, 1500]};   /* how many a row; the first and the spacing, in half-widths of the mouth (at least so many metres); how far to the side, and how much further per metre out; how bright by day */
const STROBE = {flux: 0.04, shipFar: 30000, min: 0.0075, bioDay: 0.45,
	nav: {period: 1.3, on: 0.14}, strobe: {period: 1.9, on: 0.035, gap: 0.1}, comms: {period: 1.1}, beacon: {period: 2.6}, chase: {period: 2.4, on: 0.07}, bio: {period: 3.4, floor: 0.3}};
const frac = x => x - Math.floor(x);
/* how bright a light of a kind is at time t (0 to 1); ph: its place in its pattern (0 to 1) */
function level(kind, t, ph) {
	const S = STROBE, p = ph || 0;
	if (kind == 'steady') return 1;
	if (kind == 'nav') return frac(t / S.nav.period + p) < S.nav.on ? 1 : 0;
	if (kind == 'strobe') { const x = frac(t / S.strobe.period + p); return x < S.strobe.on || (x > S.strobe.gap && x < S.strobe.gap + S.strobe.on) ? 1 : 0 }
	if (kind == 'comms') return frac(t / S.comms.period + p) < 0.5 ? 0.7 : 0;
	if (kind == 'beacon') { const x = 0.5 + 0.5 * Math.sin(2 * Math.PI * (t / S.beacon.period + p)); return x * x * x }
	if (kind == 'chase') return frac(t / S.chase.period - p) < S.chase.on ? 1 : 0;
	if (kind == 'bio') { const x = 0.5 + 0.5 * Math.sin(2 * Math.PI * (t / S.bio.period - p)); return S.bio.floor + (1 - S.bio.floor) * x * x }
	return 0;
}
/* a ship's lights, in its own frame (nose +z, right +x, up +y: meshes.js ship(), whose corners these are) */
function ship(length, at) {
	const L = length / 2, W = length * 0.36, H = length * 0.14, r = Math.max(0.22, length * 0.011);
	/* (0.9.55) a hull of its own shape: at its own port and starboard extremes, top and stern (meshes.js m.lamps) */
	if (at) return [{p: at.port.slice(), col: COL.red, kind: 'nav', ph: 0, r, what: 'port'}, {p: at.starboard.slice(), col: COL.green, kind: 'nav', ph: 0, r, what: 'starboard'},
		{p: [at.top[0], at.top[1] + r * 0.5, at.top[2]], col: COL.white, kind: 'strobe', ph: 0.4, r: r * 1.1, what: 'strobe'},
		{p: at.comms[0].slice(), col: COL.comms, kind: 'comms', ph: 0, r: r * 0.7, what: 'comms'}, {p: at.comms[1].slice(), col: COL.comms, kind: 'comms', ph: 0.5, r: r * 0.7, what: 'comms'}];
	return [
		{p: [-W, H * 0.2, -L], col: COL.red, kind: 'nav', ph: 0, r, what: 'port'},
		{p: [W, H * 0.2, -L], col: COL.green, kind: 'nav', ph: 0, r, what: 'starboard'},
		{p: [0, H * 1.04, -L * 0.55], col: COL.white, kind: 'strobe', ph: 0.4, r: r * 1.1, what: 'strobe'},
		{p: [-W * 0.62, H * 0.98, -L * 0.98], col: COL.comms, kind: 'comms', ph: 0, r: r * 0.7, what: 'comms'},
		{p: [W * 0.62, H * 0.98, -L * 0.98], col: COL.comms, kind: 'comms', ph: 0.5, r: r * 0.7, what: 'comms'}];
}
/* a Riftborn hull's own glow: along its ridge from nose to peak, along both leading edges, and at its tail */
function riftborn(length, pts) {
	const L = length / 2, W = length * 0.36, H = length * 0.14, r = Math.max(0.3, length * 0.016), out = [];
	/* (0.9.6) on a Riftborn hull of its own shape (meshes.js riftPoints): the same lights, where that hull's spine, edges and horns are */
	if (pts) return pts.map((q, i) => ({p: q.p.slice(), col: (q.what == 'tail') ? COL.teal : i % 2 ? COL.violet : COL.teal, kind: 'bio', ph: q.t * 0.6 + (q.what == 'edge' ? 0.1 : 0), r: r * (q.what == 'tail' ? 1.3 : q.what == 'edge' ? 0.8 : 1), what: q.what}));
	const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), nose = [0, 0, L], top = [0, H, -L * 0.55];
	for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4; out.push({p: mix(nose, top, t), col: i % 2 ? COL.violet : COL.teal, kind: 'bio', ph: t * 0.6, r, what: 'ridge'}) }
	for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const t = (i + 1) / 4; out.push({p: mix(nose, [sx * W, H * 0.2, -L], t), col: i % 2 ? COL.teal : COL.violet, kind: 'bio', ph: t * 0.6 + 0.1, r: r * 0.8, what: 'edge'}) }
	out.push({p: [0, -H * 0.2, -L], col: COL.teal, kind: 'bio', ph: 0.75, r: r * 1.3, what: 'tail'});
	return out;
}
const rotZ = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]] };
/* a port's lights, in its own frame, each with the spin group it turns with (scene.js: 1, -1 or 0) */
function station(def, parts) {
	const out = [], D = def.dock, z = D.z + 1.2, add = (p, spin, col, kind, ph, r, what) => out.push({p, spin, col, kind, ph, r, what});
	/* the entrance: green on the right coming in (the port's -x), red on the left */
	if (D.slot) { const w = D.slot[0] / 2 + 2, h = D.slot[1] / 2; for (const y of [-h, 0, h]) { add([-w, y, z], D.spins ? 1 : 0, COL.green, 'steady', 0, 1.6, 'in'); add([w, y, z], D.spins ? 1 : 0, COL.red, 'steady', 0, 1.6, 'out') } }
	else { const rr = D.iris + Math.max(2, D.iris * 0.25) * 0.5, r = Math.max(0.5, D.iris * 0.07); for (const a of [-0.5, 0, 0.5]) { add([-rr * Math.cos(a), rr * Math.sin(a), z], D.spins ? 1 : 0, COL.green, 'steady', 0, r, 'in'); add([rr * Math.cos(a), rr * Math.sin(a), z], D.spins ? 1 : 0, COL.red, 'steady', 0, r, 'out') } }
	/* the lanes' lights: `back` is the colour of the face towards the port (seen from between it and the port) */
	{ const w = D.slot ? D.slot[0] / 2 : D.iris, st = Math.max(LANE.least, w * LANE.step), r = Math.max(1.5, w * 0.06), sp = D.spins ? 1 : 0;
		for (let i = 0; i < LANE.n; i++) { const dz = Math.max(LANE.least, w * LANE.first) + i * st, x = w * LANE.side + dz * LANE.flare;
			out.push({p: [-x, 0, D.z + dz], spin: sp, col: COL.green, back: COL.red, kind: 'steady', ph: 0, r, what: 'laneIn', day: LANE.day});
			out.push({p: [x, 0, D.z + dz], spin: sp, col: COL.red, back: COL.green, kind: 'steady', ph: 0, r, what: 'laneOut', day: LANE.day}) } }
	for (const p of parts) {
		if (p.fine || p.dim) continue;   /* (small detail, and added parts that carry no lamp of their own: scene.js, the Trefoil re-made) */
		const rot = p.rot || 0, sp = p.spin || 0;
		if (p.shape == 'torus') { const n = p.seg || 24; for (let i = 0; i < n; i++) add(rotZ([(p.R + p.a) * 1.01, 0, p.z], rot + i / n * 2 * Math.PI), sp, COL.white, 'chase', i / n, Math.max(1, p.a * 0.07), 'rim') }
		else if (p.shape == 'ell') { const l = Math.hypot(...p.c) || 1, k = [0, 1, 2].reduce((b, j) => Math.abs(p.c[j]) > Math.abs(p.c[b]) ? j : b, 0); add(rotZ(p.c.map(x => x * (1 + p.r[k] * 1.03 / l)), rot), sp, COL.amber, 'beacon', (rot / (2 * Math.PI)) % 1, Math.max(0.8, p.r[k] * 0.06), 'pod') }
		else if (p.shape == 'cyl' && p.col == 'hull') { const far = Math.abs(p.z1 - D.z) < Math.abs(p.z0 - D.z) ? p.z0 : p.z1; for (let i = 0; i < 4; i++) add(rotZ([p.r * 1.01, 0, far], rot + (i + 0.5) / 4 * 2 * Math.PI), sp, COL.white, 'strobe', i / 4, Math.max(0.8, p.r * 0.04), 'hub') }
		else if (p.shape == 'cyl' && p.col == 'truss') add(rotZ([0, 0, Math.abs(p.z1 - D.z) < Math.abs(p.z0 - D.z) ? p.z0 : p.z1], rot), sp, COL.red, 'beacon', 0, 1, 'mast');
		else if (p.shape == 'box' && p.col == 'radiator') { const k = [0, 1, 2].reduce((b, j) => p.h[j] > p.h[b] ? j : b, 0), q = p.c.slice(); q[k] += Math.sign(p.c[k] || 1) * p.h[k] * 1.02; add(rotZ(q, rot), sp, COL.red, 'beacon', 0.3, 1, 'radiator') }
	}
	return out;
}
/* (plan-rifthelm-drydock-sectors.md, Part 6, item 2) an anchorage's drydock, in place of the powers' red and green: the same two rows of
   lights, faint, in the Precursors' own pale green. No colour tells the way in from the way out, their movement does: on the side
   ships come in by (the port's -x) the glow runs inwards, towards the mouth; on the other it is dimmer, and runs outwards */
const GLOW = {col: [0.45, 1, 0.68], out: 0.45, period: 3.4, day: 0.3, step: 0.17};   /* (out: how strong the outgoing side is against the incoming; day: how bright by day) */
function precLane(def) {
	const D = def.dock, w = D.slot ? D.slot[0] / 2 : D.iris, st = Math.max(LANE.least, w * LANE.step), r = Math.max(1.5, w * 0.045), out = [];
	for (let i = 0; i < LANE.n; i++) { const dz = Math.max(LANE.least, w * LANE.first) + i * st, x = w * LANE.side + dz * LANE.flare;
		out.push({p: [-x, 0, D.z + dz], spin: 0, col: GLOW.col, kind: 'bio', ph: (LANE.n - 1 - i) * GLOW.step, r, what: 'glowIn', day: GLOW.day});
		out.push({p: [x, 0, D.z + dz], spin: 0, col: GLOW.col.map(v => v * GLOW.out), kind: 'bio', ph: i * GLOW.step, r: r * 0.8, what: 'glowOut', day: GLOW.day}) }
	return out;
}
/* a surface port's: a red beacon on top of each tall building (parts: surface.js parts(layout)) */
function surface(parts) {
	const tops = {};
	for (const q of parts) {
		if (q.shape == 'pad' || q.col == 'pit' || !q.at) continue;
		const top = q.shape == 'cyl' ? (q.c ? q.c[2] : 0) + q.z1 : q.shape == 'box' ? q.c[2] + q.h[2] : q.shape == 'ell' ? q.c[2] + q.r[2] : 0, k = q.at[0].toFixed(1) + ':' + q.at[1].toFixed(1);
		if (top >= 24 && (!tops[k] || top > tops[k].p[2])) tops[k] = {p: [q.c[0], q.c[1], top + 0.8], col: COL.red, kind: 'beacon', ph: frac(q.at[0] * 0.013 + q.at[1] * 0.007), r: 0.9, what: q.bld};
	}
	return Object.values(tops);
}
/* (the owner, 2026-12-26: "Asteroids should never obstruct the traffic lanes for a starport or drydock") Is a ball (its centre L in
   the port's or the drydock's own frame, its radius r) in that structure's way? In its way: within LANE.keep of its hull's
   sphere; or in the space its lanes take, from its mouth out to LANE.beyond past the last lane light, as wide at each distance as
   the two rows of lights there and LANE.beside more (and never narrower or shorter than the old approach, LANE.way: 420 m by
   1,500 m). The space is round the axis, so it holds however the entrance has turned. */
function lanesReach(def) { const D = def.dock, w = D.slot ? D.slot[0] / 2 : D.iris, first = Math.max(LANE.least, w * LANE.first), st = Math.max(LANE.least, w * LANE.step); return {w, far: Math.max(LANE.way[1], first + (LANE.n - 1) * st + LANE.beyond)} }
function inTheWay(def, L, r) {
	r = r || 0; if (Math.hypot(L[0], L[1], L[2]) < def.radius + LANE.keep + r) return true;
	const R = lanesReach(def), dz = L[2] - def.dock.z; if (dz < -r || dz > R.far + r) return false;
	return Math.hypot(L[0], L[1]) < Math.max(LANE.way[0], R.w * LANE.side + Math.max(0, dz) * LANE.flare + LANE.beside) + r;
}
/* a two-faced light's colour for an eye at `eye`, the light at `at`, both in the world; out: the port's axis there (the way out of
   its entrance). Further out than the light: its outward face; between it and the port: the face towards the port */
const faceCol = (L, at, eye, out) => L.back && (eye[0] - at[0]) * out[0] + (eye[1] - at[1]) * out[1] + (eye[2] - at[2]) * out[2] < 0 ? L.back : L.col;
/* is it dark at a place? bodies: the scene's (the star first). Dark: the star gives no light (a black hole), or
   too little this far out, or a world stands between the place and the star */
function dark(pos, bodies, AU) {
	const sun = bodies[0]; if (!sun || sun.bh || !(sun.L > 0)) return true;
	const d = [sun.pos[0] - pos[0], sun.pos[1] - pos[1], sun.pos[2] - pos[2]], l = Math.hypot(...d) || 1;
	if (sun.L / Math.pow(l / AU, 2) < STROBE.flux) return true;
	const u = d.map(x => x / l);
	for (const b of bodies) {
		if (b.kind != 'planet') continue;
		const v = [b.pos[0] - pos[0], b.pos[1] - pos[1], b.pos[2] - pos[2]], t = v[0] * u[0] + v[1] * u[1] + v[2] * u[2];
		if (t <= 0 || t >= l) continue;
		if (Math.hypot(v[0] - u[0] * t, v[1] - u[1] * t, v[2] - u[2] * t) < b.radius) return true;
	}
	return false;
}
const RiftStrobes = {GLOW, precLane, lanesReach, inTheWay, LANE, faceCol, COL, STROBE, level, ship, riftborn, station, surface, dark};
if (typeof module != 'undefined') module.exports = RiftStrobes; else root.RiftStrobes = RiftStrobes;
})(this);
