/* ===== Rifthelm: clouds and slow weather (docs/plan-rifthelm-ultra-worlds.md, Part 6). At the Ultra quality only.
   - How much cloud (cover): from the air's pressure. None under 0.05 bar, wisps to 0.3, half the sky about 1 bar, heavy
     over 3, a whole veil over 10; more on a warm world with water, less on a dry one. A world drawn from a map (mapworld.js
     setOf: one people could think of living on) never has more than CLOUD.clear of its sky in cloud, so its ground always
     shows (the owner, 2026-12-29); the veiled worlds are the others.
   - What it looks like (look): from what the air is made of. White water clouds; pale yellow sulphur veils; orange methane
     haze; thin white carbon-dioxide ice clouds; tan dust on a dry world with air enough for wind. A gas giant, and a world
     without air, has none (a gas giant's bands are its own surface).
   - Its pattern (field): from the world itself. Bands by latitude, more of them the faster it spins; swirls where the
     bands' edges are pulled about; more cloud over a living world's high ground; on a locked world one great storm under
     the star.
   - Slow, by the game's clock (params): the clouds are worked out from the world and the game's day, nothing is kept. The
     whole pattern drifts round the world once in DRIFT game days; its storms form and fade over STORM game days each
     (one set of them fading out as the next fades in). An hour of the game's time moves a cloud by one part in 288 of the
     way round; a minute of play is one game hour, so in a minute nothing is seen to move, and in an hour of play (two and
     a half game days) the pattern has changed. The same world on the same day has the same clouds for everyone.
   render.js draws them (its shader is written from the same numbers, with lights.js's noise): the clouds lit by the star,
   their shadow on the ground, and the city lights under them faded to a glow (Part 8 item 3).
   Kept apart from the drawing so that node can test it. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const Li = root.RiftLights || (typeof module != 'undefined' ? require('./lights.js') : null);
const MWd = () => typeof require != 'undefined' && typeof window == 'undefined' ? require('./mapworld.js') : root.RiftMapWorld;
const CLOUD = {
	/* [bars, cover]: straight lines between, by the logarithm of the pressure */
	byBars: [[0.05, 0], [0.3, 0.15], [1, 0.5], [3, 0.75], [10, 1]],
	wet: 1.15, dry: 0.6, warm: [285, 330],   /* (a warm world with water has more; one without water fewer) */
	clear: 0.28, thin: 1.5, lockedClear: 0.5,   /* a world drawn from a map: the most of its sky in cloud (under the thickest air), and how fast it gets there (a fifth of its sky at 1 bar); a locked one half of that, since its one great storm stands over the middle of the only side that is lit */
	waste: 0.45,   /* the most cloud over a Wasteland (Part 9 item 1): its thick haze stands for the rest, and the ruined ground shows; and its clouds are soiled */
	soiled: [0.84, 0.76, 0.66],
	drift: 12, storm: 3,   /* game days: once round the world; a storm's forming and fading */
	/* the field: the warp's size and reach, the three sizes of noise [how many across the radius, weight], the stretch of a band, the high ground's share, the locked storm's */
	warp: [2, 0.7], oct: [[2.4, 0.5], [6.5, 0.32], [14.6, 0.18]], band: 0.45, high: 0.03, eye: [0.55, 0.95, 0.35],
	shadow: [0.012, 0.45], under: 0.85};   /* (the shadow: how far towards the star the cloud that shades a place stands, and how dark; under cloud a city's lamps keep this little) */
/* what the clouds are, by the air: colour, how solid, how soft their edge (as a share of the field), and a name */
const LOOKS = {
	water: {col: [1, 1, 1], alpha: 0.95, edge: 0.06, name: 'water clouds'},
	sulphur: {col: [0.96, 0.9, 0.6], alpha: 0.9, edge: 0.2, name: 'sulphur veils'},
	methane: {col: [0.92, 0.62, 0.32], alpha: 0.72, edge: 0.22, name: 'methane haze'},
	ice: {col: [0.95, 0.97, 1], alpha: 0.55, edge: 0.05, name: 'carbon-dioxide ice clouds'},
	dust: {col: [0.82, 0.68, 0.5], alpha: 0.6, edge: 0.14, name: 'dust'},
	wisps: {col: [1, 1, 1], alpha: 0.5, edge: 0.05, name: 'wisps'}};
/* which look a world's clouds have (null: none). p: the galaxy model's planet (air, bars, water, gas) */
function lookOf(p) {
	if (!p || p.gas || !p.air || p.air == 'hydrogen') return null;
	const dry = !p.water;
	return p.air == 'sulphur' ? 'sulphur' : p.air == 'methane' ? 'methane' : p.air == 'carbon-dioxide' ? (dry && (p.bars || 0) > 1 ? 'dust' : 'ice') : p.air == 'thin' ? 'wisps'
		: dry && p.air == 'nitrogen' ? 'dust' : 'water';
}
/* how much of the sky is cloud, 0 to 1 */
function cover(p) {
	if (!lookOf(p)) return 0;
	const b = p.bars || 0, T = CLOUD.byBars; if (b <= T[0][0]) return 0;
	let c = 1; for (let i = 1; i < T.length; i++) if (b <= T[i][0]) { const k = (Math.log10(b) - Math.log10(T[i - 1][0])) / (Math.log10(T[i][0]) - Math.log10(T[i - 1][0])); c = T[i - 1][1] + (T[i][1] - T[i - 1][1]) * k; break }
	/* (a dry world has fewer, but air thick enough veils any world: the dryness counts for less from 3 bars up, and for nothing at 10) */
	if (p.water && p.Ts >= CLOUD.warm[0] && p.Ts <= CLOUD.warm[1]) c *= CLOUD.wet; else if (!p.water) c *= CLOUD.dry + (1 - CLOUD.dry) * Math.max(0, Math.min(1, (Math.log10(b) - Math.log10(3)) / (1 - Math.log10(3))));
	if (p.type == 'Wasteland') c = Math.min(c, CLOUD.waste);
	const MW = MWd(); if (MW && MW.setOf(p)) c = CLOUD.clear * (p.locked ? CLOUD.lockedClear : 1) * (1 - Math.pow(1 - Math.max(0, Math.min(1, c)), CLOUD.thin));
	return Math.max(0, Math.min(1, Math.round(c * 1000) / 1000));
}
/* how many bands: a world that turns once a day has three; a fast one up to seven, a slow one, or a locked one, one */
const bandsOf = p => !p || p.locked || !(p.day > 0) ? 1 : Math.max(1, Math.min(7, Math.round(3 / Math.sqrt(p.day))));

/* ---------- the field ---------- */
const rotZ = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]] };
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
/* the field at a point of the unit sphere, in the world's own frame (z its axis), about 0 to 1. P: params() below; high: how
   much high ground is there (0 to 1: the renderer's from the world's model); L: the way to the star in that frame (a locked
   world's storm stands under it) */
function field(dn, P, high, L) {
	const s = P.seed >>> 0, q = rotZ(dn, P.drift), w = Li.cNoise(q.map(v => v * CLOUD.warp[0] + 7.3), s + 60) - 0.5;
	const p = [q[0], q[1], q[2] * (1 + CLOUD.band * P.bands)].map(v => v * CLOUD.oct[0][0] + w * CLOUD.warp[1]), k1 = CLOUD.oct[1][0] / CLOUD.oct[0][0], k2 = CLOUD.oct[2][0] / CLOUD.oct[0][0];
	const p2 = p.map(v => v * k1 + 13.1), A = Li.cNoise(p, s + 61), B0 = Li.cNoise(p2, s + 70 + P.epoch), B1 = Li.cNoise(p2, s + 71 + P.epoch), C = Li.cNoise(p.map(v => v * k2 + 3.7), s + 62);
	let f = CLOUD.oct[0][1] * A + CLOUD.oct[1][1] * (B0 + (B1 - B0) * P.blend) + CLOUD.oct[2][1] * C + CLOUD.high * (high || 0);
	if (P.locked && L) { const g = dn[0] * L[0] + dn[1] * L[1] + dn[2] * L[2], e1 = norm(cross(L, Math.abs(L[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), e2 = cross(L, e1), ang = Math.atan2(dot(dn, e2), dot(dn, e1));
		f += CLOUD.eye[2] * sstep(CLOUD.eye[0], CLOUD.eye[1], g) * (0.1 + 0.45 * (1 + Math.sin(2 * ang + 14 * (1 - g) + P.drift))) }   /* (its arms: two, wound round the point under the star, turning with the drift) */
	return f;
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] };
/* how thick the cloud is at a point, 0 to 1 */
const density = (dn, P, high, L) => sstep(P.level - P.edge, P.level + P.edge, field(dn, P, high, L));

/* the level the field must stand above for a share `c` of the sky to be cloud: measured once on the field itself (the field's
   own numbers at 4,000 points of a world, sorted), and the same for every world */
let SORTED = null;
function levelFor(c) {
	if (!SORTED) { const P = {seed: 12345, drift: 0, bands: 3, epoch: 0, blend: 0.5, locked: false}, v = []; let a = 7;
		const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, a | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 };
		for (let i = 0; i < 4000; i++) { const z = r() * 2 - 1, an = r() * 2 * Math.PI, q = Math.sqrt(1 - z * z); v.push(field([q * Math.cos(an), q * Math.sin(an), z], P)) }
		SORTED = v.sort((x, y) => x - y) }
	const k = Math.max(0, Math.min(1, 1 - c)) * (SORTED.length - 1), i = Math.floor(k), j = Math.min(SORTED.length - 1, i + 1);
	return SORTED[i] + (SORTED[j] - SORTED[i]) * (k - i);
}
/* everything the renderer needs for a world's clouds on a day (null: none). seed: the world's own; day: the game's day
   (with its fraction) */
function params(p, day, seed) {
	const lk = lookOf(p), c = cover(p); if (!lk || c <= 0) return null;
	const K = LOOKS[lk], sd = ((seed || 1) >>> 0) % 4096, ph = (sd % 97) / 97, turn = (day || 0) / CLOUD.drift + ph, st = (day || 0) / CLOUD.storm + ph * 7, e = Math.floor(st), f = st - e;
	/* (a whole veil has no edge to stand above: its level is under everything) */
	return {look: lk, cover: c, col: p.type == 'Wasteland' ? K.col.map((v, i) => v * CLOUD.soiled[i]) : K.col, alpha: K.alpha, edge: K.edge, level: c >= 0.995 ? -1 : levelFor(c), bands: bandsOf(p), locked: !!p.locked, seed: sd,
		drift: 2 * Math.PI * (turn - Math.floor(turn)), epoch: e % 1000, blend: f * f * (3 - 2 * f)};
}
/* a world's colour from afar with its clouds over it (for the far-off dot, so a world does not change colour as it is neared) */
const tinted = (col, P) => P ? col.map((v, i) => v + (P.col[i] * 0.9 - v) * P.cover * P.alpha * 0.85) : col;

const RiftClouds = {CLOUD, LOOKS, lookOf, cover, bandsOf, field, density, levelFor, params, tinted};
if (typeof module != 'undefined') module.exports = RiftClouds; else root.RiftClouds = RiftClouds;
})(typeof window != 'undefined' ? window : globalThis);
