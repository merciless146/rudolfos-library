/* ===== Rifthelm: the Core as a place (docs/plan-rifthelm-core.md, "Polish for the Core and the Maw"; M6.1) =====
   The Core is the region inside 2.4 pc of the centre (galaxy.js REGIONS; this side of the Maw only: the Rift has none).
   What is its own there:
   - Chart packs. A pack charts the Core's systems within 0.5 pc of a point; a jump to a charted system misjumps a
     quarter as often (travel.js arrival). The points are a lattice over the Core, 0.577 pc apart, so every Core system
     is within 0.5 pc of one. Sold for 5,000 SU each by the cartographers of ports in the Glow, the region round the
     Core: six packs a season at each port, by a seeded draw (the plan names nomad carriers and prospector guilds there:
     the game has no dock on either yet, so the Glow's ports sell them until it has), and with them the pack round
     where the pilot's route ends, when that is in the Core. Kept in P.explore.charts ({pack id: day bought}).
   - Rich veins. A Core ring with no mineral hotspot takes one more draw, on its own seed (so no hotspot of before
     moves), which gives it one about one time in four: about half the Core's rings have one. A Core belt takes a draw
     the same way: about half have one more site, hidden like its others, richer than any of them.
   - Crowded light. Neighbours under 0.02 pc are drawn as small discs, not points (near()). Once a season, in a tenth
     of Core systems (seeded), the system is mid-pass: its nearest neighbour is close enough to light the far side of
     every world (pass(): the light, and how strong).
   - Heat. In open space in a Core system the heat gauge creeps up, at a twentieth of a laser's heat, to a twentieth of
     the gauge, and the ship cools that much slower: lasers run hotter, nothing cooks.
   - The sky: a wall of light (sky(): how many points, how bright, and the backdrop's glow, by quality).
   Pure functions. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const G = isNode ? require('./galaxy.js') : root.RiftGalaxy;
const F = isNode ? require('./factions.js') : root.RiftFactions;
/* pack: a pack's reach (pc), its price (SU), a port's offers a season, the share of the misjump chance a chart leaves;
   vein: the extra draw's chance for a ring (0.35 of rings have a hotspot already: 0.35 + 0.65 x 0.23 is a half) and a
   belt, and how rich a belt's is; disc: neighbours this near are discs; pass: the share of systems mid-pass in a
   season, how far its neighbour is looked for, and the far side's light at its strongest; heat: per second (a pulse
   laser's is 0.13 of the gauge a second), and the gauge's floor */
const CORE = {pack: {pc: 0.5, grid: 0.5 / (Math.sqrt(3) / 2), price: 5000, offers: 6, cut: 0.25}, steward: 0.5, vein: {ring: 0.23, belt: 0.5, rich: 1.8},
	disc: {pc: 0.02, max: 24}, pass: {share: 0.1, pc: 0.05, light: 5}, heat: {rate: 0.0066, floor: 0.05},
	sky: {high: {stars: 12000, boost: 1.5, haze: 0.05}, low: {stars: 3000, boost: 1.2, haze: 0.11}}};
const coreR = () => G.REGIONS ? G.REGIONS[0][2] : 30 * G.SCALE;
const regionOf = s => G.regionAt(s.x, s.y, s.z);
/* in the Core: this side of the Maw, inside the Core's radius (the Maw itself is its middle) */
const inCore = s => !!s && !s.rift && (!!s.heart || regionOf(s).name == 'Core');
const inGlow = s => !!s && !s.rift && !s.heart && regionOf(s).name == 'Glow';

/* ---------- chart packs ---------- */
const g = () => CORE.pack.grid;
const packId = (i, j, k) => 'cp:' + i + ':' + j + ':' + k;
const packAt = id => { const m = /^cp:(-?\d+):(-?\d+):(-?\d+)$/.exec(id || ''); return m ? [+m[1] * g(), +m[2] * g(), +m[3] * g()] : null };
/* the pack whose point is nearest a place */
const packNear = p => packId(Math.round(p[0] / g()), Math.round(p[1] / g()), Math.round(p[2] / g()));
/* every pack: the lattice's points whose 0.5 pc reaches into the Core */
let PACKS = null;
function packs() {
	if (PACKS) return PACKS;
	PACKS = []; const n = Math.ceil((coreR() + CORE.pack.pc) / g());
	for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) { const c = [i * g(), j * g(), k * g()], d = Math.hypot(c[0], c[1], c[2]) || 1, m = G.regionAt(c[0], c[1], c[2]).m; if (m * (1 - CORE.pack.pc / Math.max(d, CORE.pack.pc)) < coreR()) PACKS.push(packId(i, j, k)) }
	return PACKS;
}
/* a pack's name: the star nearest its point (the same every time) */
const NAMES = {};
function packName(id) {
	if (NAMES[id]) return NAMES[id];
	const c = packAt(id); if (!c) return id;
	let s = null; for (const R of [0.04, 0.1, 0.25]) { s = G.inRealm('normal', () => G.starsNear(c[0], c[1], c[2], R)).filter(x => !x.heart)[0]; if (s) break }
	return (NAMES[id] = s ? s.name + ' reach' : 'Core ' + c.map(v => v.toFixed(1)).join(', '));
}
const charts = P => (P && P.explore && P.explore.charts) || {};
const owns = (P, id) => charts(P)[id] != null;
/* is a star charted: in the Core, within 0.5 pc of the point of a pack the pilot holds */
function charted(P, s) {
	const C = charts(P); if (!s || !inCore(s) || s.heart) return false;
	const i0 = Math.round(s.x / g()), j0 = Math.round(s.y / g()), k0 = Math.round(s.z / g());
	for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (let k = k0 - 1; k <= k0 + 1; k++) if (C[packId(i, j, k)] != null && Math.hypot(s.x - i * g(), s.y - j * g(), s.z - k * g()) <= CORE.pack.pc) return true;
	return false;
}
/* what is left of a jump's misjump chance to a star (travel.js): a quarter where it is charted; and half of that, or of the whole,
   everywhere in the Core with the Steward's chart (M6.5; the story's f.chart: vaults.js) */
const steward = P => !!(P && P.story && P.story.f && P.story.f.chart);
const misjumpK = (P, s) => (charted(P, s) ? CORE.pack.cut : 1) * (steward(P) && inCore(s) ? CORE.steward : 1);
/* does a port's cartographers sell packs: any port in the Glow */
const sells = (star, port) => !!port && inGlow(star);
/* a port's offers for a day: six packs by the season's draw, and first the pack round `target` (a star: where the
   pilot's route ends) when it is in the Core. [{id, name, at, owned, target}] */
function offers(P, star, port, day, target) {
	if (!sells(star, port)) return [];
	const all = packs(), r = G.rng(G.hashStr('corepacks:' + star.id + ':' + F.seasonOf(day))), ids = [];
	if (target && inCore(target) && !target.heart) ids.push(packNear([target.x, target.y, target.z]));
	const t0 = ids[0] || null;
	for (let n = 0; ids.length < CORE.pack.offers + (t0 ? 1 : 0) && n < 200; n++) { const id = all[Math.floor(r() * all.length)]; if (!ids.includes(id)) ids.push(id) }
	return ids.map(id => ({id, name: packName(id), at: packAt(id), owned: owns(P, id), target: id == t0}));
}
/* a pack bought (paid for by the caller): kept with the day */
function buy(P, id, day) {
	if (!packAt(id) || !packs().includes(id)) return {ok: false, why: 'No such pack'};
	if (owns(P, id)) return {ok: false, why: 'You hold that pack already'};
	const X = P.explore = P.explore || {sys: {}, pl: {}, sold: {}, names: {}}; X.charts = X.charts || {}; X.charts[id] = Math.floor(day);
	return {ok: true, id, name: packName(id)};
}

/* ---------- rich veins ---------- */
/* a Core ring with no hotspot: does its own extra draw give it one (rings.js makes it, from the same draw's stream) */
const veinRng = id => G.rng(G.hashStr('corevein:' + id));
const ringVein = (ring, star) => inCore(star) && !ring.hotspots.length && veinRng(ring.id)() < CORE.vein.ring;
/* a Core belt's extra site, or null: {id, angle (round the belt from its first site), a (its orbit, as a share of the belt's), rich} */
function beltVein(beltId, star) {
	if (!inCore(star)) return null;
	const r = veinRng(beltId); if (r() >= CORE.vein.belt) return null;
	return {id: beltId + ':vein', angle: 0.6 + r() * 5, a: 0.97 + r() * 0.06, rich: CORE.vein.rich};
}

/* ---------- crowded light ---------- */
/* the neighbours near enough to be discs: [{id, name, dir, d (pc), T, L, flux}], the brightest first */
function near(star) {
	if (!inCore(star) || star.heart) return [];
	return G.starsNear(star.x, star.y, star.z, CORE.disc.pc).filter(x => x.id != star.id && x.d > 1e-7 && !x.heart && (x.L || 0) > 0)
		.map(x => ({id: x.id, name: x.name, d: x.d, T: x.T, L: x.L, flux: x.L / (x.d * x.d), dir: [(x.x - star.x) / x.d, (x.y - star.y) / x.d, (x.z - star.z) / x.d]}))
		.sort((a, b) => b.flux - a.flux).slice(0, CORE.disc.max);
}
/* is the system mid-pass this season: {id, name, dir, T, k (how strongly the far side of its worlds is lit, 0 to 1:
   it swells to the season's middle and falls away)}, or null. A tenth of Core systems in any season, by a seeded draw */
function pass(star, day) {
	if (!inCore(star) || star.heart) return null;
	const S = F.seasonOf(day), r = G.rng(G.hashStr('corepass:' + star.id + ':' + S));
	if (r() >= CORE.pass.share) return null;
	const nb = G.starsNear(star.x, star.y, star.z, CORE.pass.pc).filter(x => x.id != star.id && x.d > 1e-7 && !x.heart && (x.L || 0) > 0).sort((a, b) => b.L / (b.d * b.d) - a.L / (a.d * a.d))[0];
	if (!nb) return null;
	const len = F.SEASON_DAYS || 90, t = (day - S * len) / len, k = Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
	return {id: nb.id, name: nb.name, T: nb.T, L: nb.L, dir: [(nb.x - star.x) / nb.d, (nb.y - star.y) / nb.d, (nb.z - star.z) / nb.d], k: 0.25 + 0.75 * k};
}

/* ---------- heat ---------- */
/* a ship's heat after dt in a Core system's open space (after the ship's own cooling): it cools a little slower, and
   the gauge creeps up to its floor. st: {warm} kept by the caller (how far the creep has come; 0 when it docks or leaves) */
function heat(h, dt, st) {
	st.warm = Math.min(CORE.heat.floor, (st.warm || 0) + CORE.heat.rate * dt);
	return Math.max(h + CORE.heat.rate * dt, st.warm);
}

/* ---------- the sky ---------- */
/* how the Core's sky is made, by quality: {stars (at most), boost (each point's brightness), haze (the backdrop's
   glow, in every direction)}; null outside the Core */
const sky = (star, quality) => inCore(star) ? CORE.sky[quality == 'low' ? 'low' : 'high'] : null;
/* the backdrop: glows in the six directions and the eight between, each wide enough to meet its neighbours */
const HAZE = (() => { const o = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], q = 1 / Math.sqrt(3); for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) o.push([a * q, b * q, c * q]); return o })();

const RiftCore = {CORE, inCore, inGlow, packs, packAt, packNear, packName, owns, charted, misjumpK, sells, offers, buy, ringVein, beltVein, veinRng, near, pass, heat, sky, HAZE};
if (isNode) module.exports = RiftCore; else root.RiftCore = RiftCore;
})(typeof window != 'undefined' ? window : this);
