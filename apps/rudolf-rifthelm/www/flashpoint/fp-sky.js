/* ===== Rifthelm: Flashpoint: the sky and the weather (docs/plan-flashpoint.md Part 1c; Stage B, item 6) =====
   A battle's sky is the sky of its place at its moment, worked out as Rifthelm works out its worlds (scene.js: the
   system's bodies on their orbits on the galaxy's day, each world turning on its own axis by its own day):
   - place(): where the battlefield is on its world (a latitude and longitude from the contract's seed; on a tidally
     locked world near the terminator, where Rifthelm puts their ports) and the local frame there (east, up, north:
     the field's x, y and z).
   - at(): for a moment (the galaxy's day and the seconds since), where the stars, the moons and (from a moon) the
     planet stand in that sky, their sizes and phases, the light (its direction, colour and strength, and the
     ambient's), the sky's colours, the local time, and how the night sky (Rifthelm's stars from that system, turning
     with the world) is turned.
   - weather(): the weather from the world's climate (its temperature, air, water and type), the place's latitude and
     season, deterministic from the place and the day: clear, scattered cloud, overcast, fog, rain, snow, storms,
     blizzards, dust storms, coloured hazes; none without air. It may change once, slowly, during a battle; what it
     changes in play is how far a soldier sees and is seen (fp-battle.js).
   Pure: node runs it (tests/flashpoint_sky_t.js).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const G = isNode ? require('../galaxy.js') : root.RiftGalaxy, Sc = isNode ? require('../scene.js') : root.RiftScene, Me = isNode ? require('../meshes.js') : root.RiftMeshes;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };
const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
/* ---------- the place ----------
   star: the system's star (galaxy.js); world: the world's name (a planet, or a moon); seed: the contract's; day: the
   galaxy's day the battle is fought (a locked world's place is chosen against that day's sun) */
function place(star, world, seed, day) {
	const scene = Sc.build(star, {day, port: null}), b = scene.bodies.find(x => x.name == world);
	if (!b) throw new Error('no such world: ' + world);
	const r = rng(seed ^ 0x51c3), P = {star, world, scene, body: b, seed, day0: Math.floor(day)};
	if (b.locked) {
		/* near the terminator, where most of a locked world's people live: the sun 2 to 14 degrees up, or just set */
		const bf = Sc.bodyFrame(b, Sc.turnOf(b, Math.floor(day), (day - Math.floor(day)) * 86400)), toSun = norm(sub(sunOf(scene, b).pos, b.pos));
		const sl = [dot(toSun, bf.x), dot(toSun, bf.y), dot(toSun, bf.z)], e = (r() < 0.8 ? 2 + r() * 12 : -(1 + r() * 6)) * Math.PI / 180;
		/* a point (90° - e) from the sub-solar point, on a great circle drawn from the seed */
		const a0 = norm(Math.abs(sl[2]) < 0.9 ? cross(sl, [0, 0, 1]) : cross(sl, [1, 0, 0])), a1 = cross(sl, a0), th = r() * 2 * Math.PI;
		const perp = add(mul(a0, Math.cos(th)), mul(a1, Math.sin(th))), d = norm(add(mul(sl, Math.sin(e)), mul(perp, Math.cos(e))));
		P.lat = Math.asin(clamp(d[2], -1, 1)); P.lon = Math.atan2(d[1], d[0]);
	} else { P.lat = (r() - 0.5) * 2 * 62 * Math.PI / 180; P.lon = r() * 2 * Math.PI }
	return P }
/* the star that lights a world: its host (a companion's worlds orbit the companion), or its planet's for a moon */
function sunOf(scene, b) { const host = b.parent ? scene.bodies.find(x => x.name == b.parent) : b; return host && host.host == 'B' ? scene.bodies.find(x => x.companion) : scene.bodies[0] }
/* the scene at the moment (the orbits where they are then: a locked world's sun stays put only if its orbit moves
   with its turn; scene.js builds a system in a tenth of a millisecond) */
function sceneOn(P, day) { if (P.scene.day !== day) { P.scene = Sc.build(P.star, {day, port: null}); P.body = P.scene.bodies.find(x => x.name == P.world) } return P.scene }
/* the local frame at the place at a moment: up, east and north in the system's frame, and the place itself */
function frame(P, day, t) {
	day += (t || 0) / 86400; sceneOn(P, day); const b = P.body, bf = Sc.bodyFrame(b, Sc.turnOf(b, Math.floor(day), (day - Math.floor(day)) * 86400));
	const dl = [Math.cos(P.lat) * Math.cos(P.lon), Math.cos(P.lat) * Math.sin(P.lon), Math.sin(P.lat)], up = norm(add(add(mul(bf.x, dl[0]), mul(bf.y, dl[1])), mul(bf.z, dl[2])));
	let east = cross(bf.z, up); if (len(east) < 1e-6) east = cross([1, 0, 0], up); east = norm(east); const north = cross(up, east);
	return {up, east, north, at: add(b.pos, mul(up, b.radius))} }
/* a direction in the system's frame, in the field's (x east, y up, z north) */
const toField = (Fr, d) => [dot(d, Fr.east), dot(d, Fr.up), dot(d, Fr.north)];
/* the rotation (render.js's, column-major) that turns the system's frame into the field's: for the stars at night */
const rotOf = Fr => [Fr.east[0], Fr.up[0], Fr.north[0], Fr.east[1], Fr.up[1], Fr.north[1], Fr.east[2], Fr.up[2], Fr.north[2]];
/* ---------- the moment ---------- */
const SUN_K = 4.7e-3;   /* (the Sun's angular radius from 1 AU, radians: what a star's size is measured against) */
function at(P, day, t, wx) {
	const Fr = frame(P, day, t), scene = P.scene, b = P.body, out = {suns: [], moons: [], planet: null, frame: Fr, rot: rotOf(Fr)};
	const air = b.atmo ? clamp((b.src && b.src.bars) || 1, 0, 8) : 0;
	out.air = air;
	/* the stars: where, how big, their colour; flux against the primary's at this world */
	for (const s of scene.bodies.filter(x => x.kind == 'star')) {
		const d = sub(s.pos, Fr.at), dist = len(d), dir = toField(Fr, norm(d)), col = Me.starColour(s.T || 5800);
		out.suns.push({name: s.name, dir, ang: Math.max(0.0015, s.radius / dist), col, flux: (s.L || 1) / Math.pow(dist / Sc.AU_S, 2), companion: !!s.companion}) }
	out.suns.sort((a, c) => c.flux - a.flux);
	const sun = out.suns[0], sunSys = norm(sub(scene.bodies.find(x => x.name == sun.name).pos, Fr.at));
	/* moons (of this world) and, from a moon, its planet: where, how big, how much lit (the phase: 1 full, 0 new) */
	const lit = (bodyPos, viewDir) => { const toSun = norm(sub(scene.bodies.find(x => x.name == sun.name).pos, bodyPos)); return (1 + dot(toSun, mul(viewDir, -1))) / 2 };
	for (const m of scene.bodies.filter(x => x.parent == b.name)) {
		const d = sub(m.pos, Fr.at), dist = len(d), nd = norm(d), col = Me.planetColour ? Me.planetColour(m.type, m.seed) : [0.6, 0.6, 0.6];
		out.moons.push({name: m.name, dir: toField(Fr, nd), ang: Math.max(0.002, m.radius / dist), phase: lit(m.pos, nd), col: Array.isArray(col) ? col : [0.6, 0.6, 0.6], sunDir: toField(Fr, norm(sub(scene.bodies.find(x => x.name == sun.name).pos, m.pos)))}) }
	if (b.parent) { const pb = scene.bodies.find(x => x.name == b.parent), d = sub(pb.pos, Fr.at), nd = norm(d), col = Me.planetColour ? Me.planetColour(pb.type, pb.seed) : [0.6, 0.55, 0.5];
		out.planet = {name: pb.name, dir: toField(Fr, nd), ang: pb.radius / len(d), phase: lit(pb.pos, nd), col: Array.isArray(col) ? col : [0.6, 0.55, 0.5], gas: !!(pb.src && pb.src.gas), sunDir: toField(Fr, norm(sub(scene.bodies.find(x => x.name == sun.name).pos, pb.pos)))} }
	/* the local time: the sun's hour angle, as a 24-hour clock of this world's own day (noon when it is highest) */
	/* (the sun's longitude against the place's, about the world's axis, by the way it turns: a world turning
	   backwards sees its sun rise in the west) */
	const sunB = sunSys, ax = b.axis || [0, 0, 1], e0 = Fr.east, n0 = cross(ax, e0), dl = Math.atan2(dot(sunB, e0), dot(sunB, n0) || 1e-12);
	const site = sub(Fr.at, b.pos), dsite = Math.atan2(dot(site, e0), dot(site, n0));
	let dLon = dl - dsite; dLon = Math.atan2(Math.sin(dLon), Math.cos(dLon));
	out.hour = b.locked ? null : ((12 + Math.sign(b.period || 1) * dLon / Math.PI * 12) % 24 + 24) % 24;
	out.elev = Math.asin(clamp(sun.dir[1], -1, 1));
	out.light = light(out, air, wx);
	out.sky = skyCols(out, air, wx, b);
	return out }
/* the light: from the brightest star when it is up (reddened low down where there's air, dimmed by cloud), else from a
   moon or the planet by its phase, else the night's faint glow. Strengths are what the renderer's colours carry. */
function light(o, air, wx) {
	const cl = wx ? wx.cloud : 0, sun = o.suns[0], e = sun.dir[1], k = Math.pow(clamp(sun.flux, 0.05, 4), 0.25);
	const day = sstep(-0.06, 0.12, e) * (air > 0 ? 1 : (e > -0.01 ? 1 : 0)), low = air > 0 ? clamp(1 - e / 0.3, 0, 1) * clamp(air / 1.5, 0.3, 1) : 0;
	const sunCol = mix(sun.col, [1, 0.52, 0.28], low * 0.75);
	/* the second sun, when the first is down and it is up */
	let dir = sun.dir, col = mul(sunCol, k * day * (1 - 0.75 * cl)), amb = mix([0.4, 0.45, 0.6], mix(sun.col, [0.55, 0.65, 0.9], air > 0 ? 0.5 : 0), day).map(x => x * (air > 0 ? 0.25 + 0.55 * day : 0.06 + 0.3 * day) * (1 + 0.6 * cl * day));
	const two = o.suns[1]; if (day < 0.3 && two && two.dir[1] > 0.02) { const k2 = Math.pow(clamp(two.flux, 0.01, 4), 0.25) * sstep(0, 0.12, two.dir[1]); dir = two.dir; col = mul(two.col, k2 * (1 - 0.75 * cl)); amb = add(amb, mul(two.col, 0.25 * k2)) }
	let moonlight = 0;
	if (day < 0.15) { const lights = o.moons.map(m => ({dir: m.dir, k: m.dir[1] > 0 ? m.phase * Math.min(1, m.ang / 0.009) : 0})).concat(o.planet ? [{dir: o.planet.dir, k: o.planet.dir[1] > 0 ? o.planet.phase * Math.min(2.5, o.planet.ang / 0.02) * 0.6 : 0}] : []);
		const best = lights.sort((a, c) => c.k - a.k)[0];
		if (best && best.k > 0.02) { moonlight = clamp(best.k, 0, 1.5) * (1 - 0.8 * cl); dir = best.dir; col = add(col, mul([0.62, 0.7, 0.9], 0.45 * moonlight)); amb = add(amb, mul([0.3, 0.36, 0.5], 0.25 * moonlight)) } }
	if (dir[1] < 0.02) dir = norm([dir[0], 0.02, dir[2]]);
	/* the eye's own balance: a star's tint kept at a quarter, so a red dwarf's light is warm but the snow still reads white */
	const sc = o.suns[0].col, sm = Math.max(...sc) || 1, wb = sc.map(x => 1 / (1 + (x / sm - 1) * 0.75));
	col = col.map((x, i) => x * wb[i]); amb = amb.map((x, i) => x * wb[i]);
	return {dir: norm(dir), col, amb, day, moonlight, low} }
/* the sky's colours: overhead, at the horizon away from the sun, at the horizon towards it, and the night; cloud and
   fog grey it; air's colour by its kind (an exotic world's own hue); no air, black */
const HUE = {Exotic: [0.62, 0.9, 0.55], Desert: [0.85, 0.7, 0.5], Barren: [0.7, 0.65, 0.6]};
function skyCols(o, air, wx, b) {
	const L = o.light, cl = wx ? wx.cloud : 0, sun = o.suns[0];
	if (air <= 0) return {zen: [0.004, 0.005, 0.009], hor: [0.008, 0.009, 0.014], sunHor: [0.01, 0.01, 0.012], stars: 1, air: 0, cloud: 0, cloudCol: [0, 0, 0]};
	const thin = clamp(air / 1.0, 0, 1), thick = clamp((air - 1) / 3, 0, 1), tint = HUE[b.type] && b.type == 'Exotic' ? HUE.Exotic : [1, 1, 1];
	let zen = mix([0.04, 0.09, 0.3], [0.32, 0.5, 0.8], thin * 0.75 + thick * 0.25); zen = mix(zen, [0.62, 0.66, 0.72], thick * 0.6);
	let hor = mix(zen, [0.72, 0.78, 0.86], 0.6);
	zen = zen.map((x, i) => x * tint[i]); hor = hor.map((x, i) => x * tint[i]);
	const day = L.day, dusk = sstep(-0.2, 0, sun.dir[1]) * (1 - sstep(0.05, 0.3, sun.dir[1]));
	const night = [0.008, 0.011, 0.024].map(x => x + 0.05 * L.moonlight * x / 0.011 * 0.2);
	zen = mix(night, zen.map(x => x * (0.35 + 0.65 * day)), day); hor = mix(mix(night, [0.06, 0.06, 0.09], 0.5), hor.map(x => x * (0.4 + 0.6 * day)), day);
	let sunHor = mix(hor, [1.0, 0.55, 0.25].map((x, i) => x * (1 + (sun.col[i] - 1) * 0.4)), dusk * 0.85);
	hor = mix(hor, [0.55, 0.32, 0.36], dusk * 0.35); zen = mix(zen, [0.12, 0.13, 0.28], dusk * 0.35 * (1 - day));
	/* cloud: a grey cover, lit by what light there is */
	const lum = 0.08 + 0.75 * day + 0.08 * L.moonlight, cloudCol = (wx && wx.tint ? wx.tint : [0.78, 0.8, 0.83]).map(x => x * lum * (1 - 0.35 * cl));
	if (cl > 0) { zen = mix(zen, cloudCol, cl * 0.9); hor = mix(hor, cloudCol, cl * 0.85); sunHor = mix(sunHor, cloudCol, cl * 0.75) }
	/* the stars show when the sky is dark, behind what cloud allows */
	const bright = Math.max(...zen), stars = clamp(1 - bright / 0.09, 0, 1) * (1 - sstep(0.4, 0.9, cl));
	return {zen, hor, sunHor, stars, air, cloud: cl, cloudCol} }
/* ---------- the weather ----------
   Each kind: cloud cover (0..1), how far one sees (metres), what falls, the wind, lightning, a tint */
const WX = {
	none: {cloud: 0, vis: 2000, fall: null, wind: 0}, clear: {cloud: 0, vis: 1600, fall: null, wind: 0.15}, scattered: {cloud: 0.4, vis: 1300, fall: null, wind: 0.25},
	overcast: {cloud: 0.95, vis: 800, fall: null, wind: 0.3}, fog: {cloud: 0.85, vis: 60, fall: null, wind: 0.05}, rain: {cloud: 0.92, vis: 260, fall: 'rain', wind: 0.4},
	snow: {cloud: 0.88, vis: 170, fall: 'snow', wind: 0.3}, storm: {cloud: 1, vis: 200, fall: 'rain', wind: 0.85, lightning: true},
	blizzard: {cloud: 1, vis: 70, fall: 'snow', wind: 1}, dust: {cloud: 0.55, vis: 100, fall: 'dust', wind: 0.9, tint: [0.78, 0.6, 0.42]},
	haze: {cloud: 0.3, vis: 320, fall: null, wind: 0.2}};
const KINDS = Object.keys(WX);
/* the climate's odds for each kind */
function odds(src, lat, season) {
	if (!src || !src.atmo || (src.bars || 0) < 0.01) return {none: 1};
	const T = src.Ts || 280, bars = src.bars || 1, wet = !!src.water, cold = T < 273 + 8 * season - Math.abs(lat) * 0, o = {};
	const add2 = (k, w) => { o[k] = (o[k] || 0) + w };
	add2('clear', 3); add2('scattered', 2.5); add2('overcast', 1.5);
	if (bars < 0.3) { add2('clear', 3); add2('dust', 1.5); return o }
	if (src.type == 'Exotic') add2('haze', 3);
	if (src.type == 'Desert' || (!wet && T > 300)) { add2('dust', 2); add2('haze', 1); add2('clear', 2) }
	if (cold) { add2('snow', wet ? 2.5 : 1.2); add2('blizzard', wet ? 1 : 0.5); add2('fog', 0.8) }
	else if (wet) { add2('rain', 2.5); add2('storm', 1); add2('fog', 1.2) }
	else { add2('fog', 0.4); add2('overcast', 0.5) }
	if (bars > 3) { add2('overcast', 2); add2('haze', 1) }
	return o }
function pick(o, r) { let s = 0; for (const k in o) s += o[k]; let x = r * s; for (const k in o) { x -= o[k]; if (x <= 0) return k } return Object.keys(o)[0] }
/* the battle's weather: {kind, next, at (seconds into the battle), wx (kind's numbers)}; a fifth of the time it
   changes once, between 5 and 14 minutes in, over two minutes */
function weather(P, day) {
	const src = P.body.src, r = rng((P.seed ^ Math.imul(Math.floor(day) + 1, 2654435761)) >>> 0);
	const year = (src && src.year) || 365, season = Math.sin(2 * Math.PI * day / Math.max(1, year)) * Math.sign(P.lat || 1);
	const o = odds(src, P.lat, season * 0.5), kind = pick(o, r()), next = r() < 0.2 ? pick(o, r()) : kind;
	return {kind, next, at: 300 + r() * 540, odds: o} }
/* the weather's numbers at a moment of the battle, blending into the next over two minutes */
function wxAt(W, t) {
	const a = WX[W.kind], b = WX[W.next], k = W.kind == W.next ? 0 : sstep(W.at, W.at + 120, t || 0);
	const cl = a.cloud + (b.cloud - a.cloud) * k, vis = Math.exp(Math.log(a.vis) + (Math.log(b.vis) - Math.log(a.vis)) * k);
	const tint = a.tint || b.tint ? mix(a.tint || [0.78, 0.8, 0.83], b.tint || [0.78, 0.8, 0.83], k) : null;
	return {kind: k < 0.5 ? W.kind : W.next, cloud: cl, vis, fall: k < 0.5 ? a.fall : b.fall, fallK: k < 0.5 ? 1 - 2 * k * (a.fall != b.fall ? 1 : 0) : (a.fall != b.fall ? 2 * k - 1 : 1), wind: a.wind + (b.wind - a.wind) * k, lightning: k < 0.5 ? !!a.lightning : !!b.lightning, tint} }
/* the stars at night: the system's neighbours by their light (as play.js's sky), and the system's other planets as
   bright points where they stand that day; directions in the system's frame */
function stars(P, limit) {
	const home = P.star, out = [], n = G.densityHere(home.x, home.y, home.z) + 1e-9, Rr = Math.min(30, Math.cbrt(7000 / (n * 4.19)));
	for (const x of G.starsNear(home.x, home.y, home.z, Rr)) {
		if (x.id == home.id || x.d < 1e-6) continue;
		const flux = Math.max(1e-9, (x.L || 0.001) / (x.d * x.d)), lg = Math.log10(flux); if (lg < (limit || -6.3)) continue;
		out.push({dir: norm([x.x - home.x, x.y - home.y, x.z - home.z]), col: mix(Me.starColour(x.T), [1, 1, 1], 0.55), b: clamp((lg + 6.3) / 5, 0.12, 1), size: clamp(1 + (lg + 4) * 0.8, 1, 4)}) }
	const sc = P.scene, b = P.body, here = b.pos;
	for (const q of sc.bodies) if (q.kind == 'planet' && !q.parent && q.name != b.name && q.name != b.parent) out.push({dir: norm(sub(q.pos, here)), col: [1, 0.95, 0.85], b: 0.9, size: 2.5, planet: true});
	return out }
/* (item 8) a battle at a chosen local hour: the first moment from the galaxy's day on when the place's clock reads it
   (searched over one of the world's days); a locked world's hour never changes, so its day is kept */
function when(P, day, hour) {
	const b = P.body; if (b.locked || hour == null) return day;
	const len = Math.abs(b.period || 86400) / 86400; let best = day, bd = 1e9;
	for (let i = 0; i < 192; i++) { const d = day + len * i / 192, h = at(P, d, 0, null).hour, e = Math.abs(((h - hour) % 24 + 36) % 24 - 12); if (e < bd) { bd = e; best = d } }
	return best }
const RiftFpSky = {place, at, weather, wxAt, stars, frame, toField, rotOf, when, WX, KINDS, odds, sunOf, SUN_K};
if (isNode) module.exports = RiftFpSky; else root.RiftFpSky = RiftFpSky;
})(typeof window != 'undefined' ? window : globalThis);
