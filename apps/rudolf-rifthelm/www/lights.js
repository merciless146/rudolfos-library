/* ===== Rifthelm: city lights (0.9.2; the owner, 2026-12-07).
   The night side of a settled world shows its cities: sparse where a system holds few people, plentiful where it
   holds billions.
   - Which worlds: in a system with people (travel.js: its ports' population, and a player's colony), every world
     people could live on in the open: a living world, one with traces of life, or another habitable one (in the zone,
     or a good ESI; the same three kinds the population formula counts), never a gas giant. A colony's own world
     counts as settled whatever its kind.
   - How many: by the system's head count on a logarithmic scale (nothing under about 3,000 people, everything at 3
     billion), times the world's kind (a living world all of it, traces of life 0.8, another habitable one 0.6).
   - Where: on land only (meshes.js marks each vertex land or not: seas and ice caps stay dark; an ocean world, with
     no land, has its cities on its ice caps), gathered into
     regions, and only on the night side (render.js draws them: the mesh's shader up close, a faint glow on the
     far-off sprite). The Canvas fallback draws none.
   (docs/plan-rifthelm-ultra-worlds.md, Part 8; the owner, 2026-12-26)
   - Gathered into towns of many sizes (TOWNS, towns()): a few great cities and many small towns, each thick with lamps at its
     middle and thinning to its edge; fewer and smaller where there are fewer people. They stand where a world is good to live on (meshes.js planetSettle: coasts and lowlands in mild country most,
     none on high mountains, ice or deep desert). The same world always has the same towns. render.js draws them from the
     same numbers (its shader is written from TOWNS).
   - Coloured by the world's materials (COLOURS, colours()): cyan where it has copper, bright red with lithium, yellow-white
     with sodium, amber with coal and on a world with none of them. A world with several shows each, its towns shared
     equally among them (each town one colour).
   - A tidally locked world (band()): its towns' lights show in its habitable band, where the star never sets: at full
     strength in the dusk towards the night side, fading towards the full day; the night side beyond stays dark.
   - A Wasteland world shows half the lights another would for the same head count (Part 9 item 8: half()).
   - Dimming under cloud (Part 8 item 3) waits for the clouds (Part 6). */
(function (root) {
'use strict';
const LIGHTS = {lo: 3.5, hi: 9.5, kinds: {alive: 1, life: 0.8, habitable: 0.6}, colony: 0.6};
/* a world's kind, as travel.js's population formula sorts them (null: barren or a gas giant) */
const kindOf = p => !p || p.gas ? null : p.alive ? 'alive' : p.life ? 'life' : p.inHZ || (p.esi || 0) > 0.6 ? 'habitable' : null;
/* 0 to 1 from a head count */
const level = pop => Math.max(0, Math.min(1, (Math.log10(Math.max(1, pop || 0)) - LIGHTS.lo) / (LIGHTS.hi - LIGHTS.lo)));
/* how thick a world's lights are (0: none). p: the galaxy model's planet; pop: the system's people; colonyWorld: the
   name of the world a colony stands on, if any */
function density(p, pop, colonyWorld) {
	if (!p || p.gas) return 0;
	const k = kindOf(p), w = Math.max(k ? LIGHTS.kinds[k] : 0, colonyWorld != null && p.name == colonyWorld ? LIGHTS.colony : 0);
	const d = level(pop) * w;
	return Math.round((p.type == 'Wasteland' ? half(d) : d) * 1000) / 1000;
}
/* (Part 9, item 8) "a Wasteland world shows half the lights another world would for the same head count": half the lamps, not
   half the thickness. A world of half the thickness shows a quarter to a third of the lamps, since both the towns' reach
   and their fullness follow it (towns, below); this is the thickness at which half as many are lit, fitted to the towns'
   own field over many worlds (tests/rifthelm_lights_t.js), and never none where there were some */
const HALF = [0.064, 0.06, 0.125];
const half = d => d > 0 ? Math.max(0.01, d - HALF[0] - HALF[1] * d - HALF[2] * d * d) : 0;
/* ---------- colours ---------- */
const COLOURS = {Copper: [0.4, 0.95, 1], Lithium: [1, 0.2, 0.14], Sodium: [1, 0.94, 0.66], Coal: [1, 0.8, 0.48]}, ORDER = ['Copper', 'Lithium', 'Sodium', 'Coal'];
const NAMES = {Copper: 'cyan', Lithium: 'red', Sodium: 'yellow-white', Coal: 'amber'};
/* the colours of a world's lights, from its materials (the galaxy model's p.res): one for each light-giving material it has,
   in ORDER; amber alone when it has none of them */
const materials = p => { const res = p && Array.isArray(p.res) ? p.res : [], m = ORDER.filter(k => res.includes(k)); return m.length ? m : ['Coal'] };
const colours = p => materials(p).map(k => COLOURS[k]);
/* what the renderer is given with a lit world: its colours, their average (the far-off glow's), and whether it is locked */
function look(p) {
	const cols = colours(p), avg = [0, 1, 2].map(i => cols.reduce((a, c) => a + c[i], 0) / cols.length);
	return {cols, avg, locked: !!(p && p.locked)};
}
/* ---------- a locked world's band ---------- */
/* mu: the star's height at a place (the cosine of its angle from overhead: 1 under the star, 0 at the edge of day, -1 opposite).
   Nothing darker than night[0] (the frozen night side), all of it from night[1] to day[0] (the dusk), nothing past day[1] */
const BAND = {night: [-0.42, -0.26], day: [0.04, 0.34]};
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
const band = mu => sstep(BAND.night[0], BAND.night[1], mu) * (1 - sstep(BAND.day[0], BAND.day[1], mu));
/* a turning world's night: none by day, all of it a little past the edge of night (as before) */
const night = mu => 1 - sstep(-0.12, 0.08, mu);
/* ---------- towns ---------- */
/* Where the lamps gather: a field over the world made of noise at four sizes (oct: [how many across the world's radius, its
   weight]), and a town wherever the field stands above a level that falls as the world fills with people (at: the level
   with nobody, and how far it falls with everybody). Its lamps stand thicker the further above the level, all of them `edge`
   above it. Noise at several sizes above one level gives patches of every size: a few great ones where the largest
   swell rises, many small ones on the smaller ripples round them.
   district: the size of the noise that shares the towns among a world's colours (a town is mostly one colour; a great city
   can have quarters of two). render.js's shader is written from these numbers. */
const TOWNS = {oct: [[3, 0.34], [8, 0.28], [21, 0.22], [55, 0.16]], at: [0.66, 0.31], edge: 0.13, district: 6, turns: 7};
/* the renderer's own draws (render.js cHash, cRnd, cNoise), number for number */
function cRnd(x, y, z, s) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647) + Math.imul(s, 1274126177)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; h = (h ^ (h >>> 16)) >>> 0; return (h >>> 8) / 16777216 }
function cNoise(v, s) {
	const i = v.map(Math.floor), f = v.map((x, k) => { const t = x - i[k]; return t * t * (3 - 2 * t) }), R = (a, b, c) => cRnd(i[0] + a, i[1] + b, i[2] + c, s), mix = (a, b, t) => a + (b - a) * t;
	return mix(mix(mix(R(0, 0, 0), R(1, 0, 0), f[0]), mix(R(0, 1, 0), R(1, 1, 0), f[0]), f[1]), mix(mix(R(0, 0, 1), R(1, 0, 1), f[0]), mix(R(0, 1, 1), R(1, 1, 1), f[0]), f[1]), f[2]);
}
/* the field at a point of the unit sphere, 0 to 1 */
const field = (dn, seed) => TOWNS.oct.reduce((a, [n, w], k) => a + w * cNoise(dn.map(v => v * n), (seed >>> 0) + k), 0);
const levelAt = dens => TOWNS.at[0] - TOWNS.at[1] * dens;
/* the towns at a point. share: the chance a lamp's place there is lit (before the land's own suitability: meshes.js
   planetSettle); pick: 0 to 1, which of the world's colours (colourAt) */
function towns(dn, dens, seed) {
	const T = levelAt(dens), g = sstep(T, T + TOWNS.edge, field(dn, seed)), d = cNoise(dn.map(v => v * TOWNS.district), (seed >>> 0) + 90) * TOWNS.turns;
	return {share: g * (0.35 + 0.65 * dens), pick: d - Math.floor(d)};
}
const colourAt = (L, pick) => L.cols[Math.min(L.cols.length - 1, Math.floor(pick * L.cols.length))];
const RiftLights = {LIGHTS, kindOf, level, density, half, COLOURS, ORDER, NAMES, materials, colours, look, BAND, band, night, TOWNS, cRnd, cNoise, field, levelAt, towns, colourAt};
if (typeof module != 'undefined') module.exports = RiftLights; else root.RiftLights = RiftLights;
})(this);
