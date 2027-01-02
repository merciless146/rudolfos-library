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
   - glow(): the galaxy's own glow at night (Stage D, Part D10), by the direction looked along.
   - AIR: the colour a haze has on a world of odd air, by what its air is made of (Stage D, Part D10).
   - eclipses, when a moon or the planet stands before the sun (suns[].ecl), or a moon is in its world's shadow (moons[].shade).
   Pure: node runs it (tests/flashpoint_sky_t.js, flashpoint_night_t.js, flashpoint_haze_t.js).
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
		const bf = Sc.bodyFrame(b, Sc.turnOf(b, day, 0)), toSun = norm(sub(sunOf(scene, b).pos, b.pos));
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
	day += (t || 0) / 86400; sceneOn(P, day); const b = P.body, bf = Sc.bodyFrame(b, Sc.turnOf(b, day, 0));
	const dl = [Math.cos(P.lat) * Math.cos(P.lon), Math.cos(P.lat) * Math.sin(P.lon), Math.sin(P.lat)], up = norm(add(add(mul(bf.x, dl[0]), mul(bf.y, dl[1])), mul(bf.z, dl[2])));
	let east = cross(bf.z, up); if (len(east) < 1e-6) east = cross([1, 0, 0], up); east = norm(east); const north = cross(up, east);
	return {up, east, north, at: add(b.pos, mul(up, b.radius))} }
/* a direction in the system's frame, in the field's (x east, y up, z north) */
const toField = (Fr, d) => [dot(d, Fr.east), dot(d, Fr.up), dot(d, Fr.north)];
/* the rotation (render.js's, column-major) that turns the system's frame into the field's: for the stars at night */
const rotOf = Fr => [Fr.east[0], Fr.up[0], Fr.north[0], Fr.east[1], Fr.up[1], Fr.north[1], Fr.east[2], Fr.up[2], Fr.north[2]];
/* ---------- the moment ---------- */
const SUN_K = 4.7e-3;   /* (the Sun's angular radius from 1 AU, radians: what a star's size is measured against) */
/* (Stage D, Part D10) the smallest a sun and a moon are drawn (radians across their half: fp-view.js), so that an eclipse is
   reckoned by the discs one sees; and how much of a disc of half-width a is hidden by one of b, their middles d apart (0 to 1) */
const SEEN = {sun: 0.0035, disc: 0.0025};
function cover(a, b, d) {
	if (d >= a + b) return 0; if (d <= Math.abs(a - b)) return b >= a ? 1 : b * b / (a * a);
	const x = (d * d + a * a - b * b) / (2 * d), y = (d * d + b * b - a * a) / (2 * d), k = Math.sqrt(Math.max(0, a * a - x * x));
	return clamp((a * a * Math.acos(clamp(x / a, -1, 1)) + b * b * Math.acos(clamp(y / b, -1, 1)) - d * k) / (Math.PI * a * a), 0, 1) }
/* the angle between two directions (good for small ones, where acos is not) */
const apart = (a, b) => 2 * Math.asin(clamp(len(sub(a, b)) / 2, 0, 1));
/* how bright a part-hidden sun leaves the day: the eye hardly sees the first half go (start: the 0.6th power) */
const shine = k => Math.pow(1 - k, 0.6);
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
	/* (Part D10) how far a moon is in this world's shadow: the sun as the moon has it, hidden by this world */
	const shadeOn = m => { const s = scene.bodies.find(x => x.name == sun.name), toS = sub(s.pos, m.pos), toB = sub(b.pos, m.pos); return len(toB) < len(toS) ? cover(s.radius / len(toS), b.radius / len(toB), apart(norm(toS), norm(toB))) : 0 };
	for (const m of scene.bodies.filter(x => x.parent == b.name)) {
		const d = sub(m.pos, Fr.at), dist = len(d), nd = norm(d), col = Me.planetColour ? Me.planetColour(m.type, m.seed) : [0.6, 0.6, 0.6];
		out.moons.push({name: m.name, dir: toField(Fr, nd), ang: Math.max(0.002, m.radius / dist), phase: lit(m.pos, nd), shade: shadeOn(m), col: Array.isArray(col) ? col : [0.6, 0.6, 0.6], sunDir: toField(Fr, norm(sub(scene.bodies.find(x => x.name == sun.name).pos, m.pos)))}) }
	if (b.parent) { const pb = scene.bodies.find(x => x.name == b.parent), d = sub(pb.pos, Fr.at), nd = norm(d), col = Me.planetColour ? Me.planetColour(pb.type, pb.seed) : [0.6, 0.55, 0.5];
		out.planet = {name: pb.name, dir: toField(Fr, nd), ang: pb.radius / len(d), phase: lit(pb.pos, nd), col: Array.isArray(col) ? col : [0.6, 0.55, 0.5], gas: !!(pb.src && pb.src.gas), sunDir: toField(Fr, norm(sub(scene.bodies.find(x => x.name == sun.name).pos, pb.pos)))} }
	/* (Part D10) an eclipse: how much of each sun a moon or the planet hides, and whether it is the planet */
	for (const s of out.suns) { s.ecl = 0; for (const q of out.planet ? out.moons.concat(out.planet) : out.moons) { const k = cover(Math.max(s.ang, SEEN.sun), Math.max(q.ang, SEEN.disc), apart(s.dir, q.dir)); if (k > s.ecl) { s.ecl = k; s.by = q.name; s.big = q === out.planet } } }
	/* the local time: the sun's hour angle, as a 24-hour clock of this world's own day (noon when it is highest) */
	/* (the sun's longitude against the place's, about the world's axis, by the way it turns: a world turning
	   backwards sees its sun rise in the west) */
	const sunB = sunSys, ax = b.axis || [0, 0, 1], e0 = Fr.east, n0 = cross(ax, e0), dl = Math.atan2(dot(sunB, e0), dot(sunB, n0) || 1e-12);
	const site = sub(Fr.at, b.pos), dsite = Math.atan2(dot(site, e0), dot(site, n0));
	let dLon = dl - dsite; dLon = Math.atan2(Math.sin(dLon), Math.cos(dLon));
	out.hour = b.locked ? null : ((12 + Math.sign(b.period || 1) * dLon / Math.PI * 12) % 24 + 24) % 24;
	out.elev = Math.asin(clamp(sun.dir[1], -1, 1));
	const pb = b.parent && scene.bodies.find(x => x.name == b.parent); out.light = light(out, air, wx, !!(pb && (pb.atmo || (pb.src && pb.src.gas))));
	out.sky = skyCols(out, air, wx, b);
	return out }
/* (Part D10) in an eclipse the sunlight goes with what is hidden of the sun; where a moon hides it and there is air, a little is
   left from the sky beyond the moon's shadow; where the planet does, only the red light its own air bends round it, if it has any (ringed).
   o.light.day stays how high the sun is, .shine what the eclipse leaves of it (1: none) */
/* the light: from the brightest star when it is up (reddened low down where there's air, dimmed by cloud), else from a
   moon or the planet by its phase, else the night's faint glow. Strengths are what the renderer's colours carry. */
function light(o, air, wx, ringed) {
	const cl = wx ? wx.cloud : 0, sun = o.suns[0], e = sun.dir[1], k = Math.pow(clamp(sun.flux, 0.05, 4), 0.25);
	const up = sstep(-0.06, 0.12, e) * (air > 0 ? 1 : (e > -0.01 ? 1 : 0)), ecl = sun.ecl || 0, left = shine(ecl), glowK = Math.max(left, air > 0 && ecl && !sun.big ? 0.07 : 0), day = up * glowK, low = air > 0 ? clamp(1 - e / 0.3, 0, 1) * clamp(air / 1.5, 0.3, 1) : 0;
	const sunCol = mix(sun.col, [1, 0.52, 0.28], low * 0.75);
	/* the second sun, when the first is down and it is up */
	let dir = sun.dir, col = mul(sunCol, k * up * left * (1 - 0.75 * cl)), amb = mix([0.4, 0.45, 0.6], mix(sun.col, [0.55, 0.65, 0.9], air > 0 ? 0.5 : 0), day).map(x => x * (air > 0 ? 0.25 + 0.55 * day : 0.06 + 0.3 * day) * (1 + 0.6 * cl * day));
	const two = o.suns[1]; if (day < 0.3 && two && two.dir[1] > 0.02) { const k2 = Math.pow(clamp(two.flux, 0.01, 4), 0.25) * sstep(0, 0.12, two.dir[1]) * shine(two.ecl || 0); dir = two.dir; col = mul(two.col, k2 * (1 - 0.75 * cl)); amb = add(amb, mul(two.col, 0.25 * k2)) }
	if (ecl > 0.9 && sun.big && ringed) amb = add(amb, mul([0.055, 0.018, 0.009], up * (ecl - 0.9) * 10));
	let moonlight = 0;
	if (day < 0.15) { const lights = o.moons.map(m => ({dir: m.dir, k: m.dir[1] > 0 ? m.phase * (1 - 0.97 * (m.shade || 0)) * Math.min(1, m.ang / 0.009) : 0})).concat(o.planet ? [{dir: o.planet.dir, k: o.planet.dir[1] > 0 ? o.planet.phase * Math.min(2.5, o.planet.ang / 0.02) * 0.6 : 0}] : []);
		const best = lights.sort((a, c) => c.k - a.k)[0];
		if (best && best.k > 0.02) { moonlight = clamp(best.k, 0, 1.5) * (1 - 0.8 * cl); dir = best.dir; col = add(col, mul([0.62, 0.7, 0.9], 0.45 * moonlight)); amb = add(amb, mul([0.3, 0.36, 0.5], 0.25 * moonlight)) } }
	if (dir[1] < 0.02) dir = norm([dir[0], 0.02, dir[2]]);
	/* the eye's own balance: a star's tint kept at a quarter, so a red dwarf's light is warm but the snow still reads white */
	const sc = o.suns[0].col, sm = Math.max(...sc) || 1, wb = sc.map(x => 1 / (1 + (x / sm - 1) * 0.75));
	col = col.map((x, i) => x * wb[i]); amb = amb.map((x, i) => x * wb[i]);
	/* (Part D10) a coloured haze lets its own colour through: a third of it in the sunlight, half in what comes from all round */
	if (wx && wx.hazeK) { const through = k => x => x.map((v, i) => v * (1 + (wx.tint[i] / Math.max(...wx.tint) - 1) * k * wx.hazeK)); col = through(HAZE.sun)(col); amb = through(HAZE.round)(amb) }
	return {dir: norm(dir), col, amb, day: up, shine: glowK, moonlight, low} }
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
	/* (Part D10: in an eclipse, the day's share of it; at a moon's total one, dusk's colours low all round, from beyond its shadow) */
	const day = L.day * L.shine, dusk = sstep(-0.2, 0, sun.dir[1]) * (1 - sstep(0.05, 0.3, sun.dir[1])) * L.shine, round = sun.ecl && !sun.big ? L.day * sstep(0.93, 1, sun.ecl) : 0;
	const night = [0.008, 0.011, 0.024].map(x => x + 0.05 * L.moonlight * x / 0.011 * 0.2);
	zen = mix(night, zen.map(x => x * (0.35 + 0.65 * day)), day); hor = mix(mix(night, [0.06, 0.06, 0.09], 0.5), hor.map(x => x * (0.4 + 0.6 * day)), day);
	let sunHor = mix(hor, [1.0, 0.55, 0.25].map((x, i) => x * (1 + (sun.col[i] - 1) * 0.4)), dusk * 0.85);
	hor = mix(hor, [0.55, 0.32, 0.36], dusk * 0.35); zen = mix(zen, [0.12, 0.13, 0.28], dusk * 0.35 * (1 - day));
	if (round) { hor = mix(hor, [0.5, 0.27, 0.16], round * 0.5); sunHor = mix(sunHor, [0.5, 0.27, 0.16], round * 0.5) }
	/* cloud: a grey cover, lit by what light there is */
	const lum = 0.08 + 0.75 * day + 0.08 * L.moonlight, cloudCol = (wx && wx.tint ? wx.tint : [0.78, 0.8, 0.83]).map(x => x * lum * (1 - 0.35 * cl));
	if (cl > 0) { zen = mix(zen, cloudCol, cl * 0.9); hor = mix(hor, cloudCol, cl * 0.85); sunHor = mix(sunHor, cloudCol, cl * 0.75) }
	/* (Part D10) a coloured haze: its own colour over the whole dome, most of all low down, where one looks through the most of it */
	if (wx && wx.hazeK) { const c = wx.tint.map(x => x * lum), k = wx.hazeK; zen = mix(zen, c, HAZE.zen * k); hor = mix(hor, c, HAZE.hor * k); sunHor = mix(sunHor, c, HAZE.sunHor * k) }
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
/* (Stage D, Part D10; Part 1c, item 6) odd air, and the colour of a haze in it: the colours Rifthelm gives the same air at the world's edge, seen from
   above (mapworld.js AIR). Nitrogen, with oxygen or without, water vapour and thin air have a white haze, as before. HAZE: how much of its colour
   the sky takes overhead, at the horizon and towards the sun, and the light (starts) */
const AIR = {'carbon-dioxide': [0.95, 0.76, 0.6], methane: [0.98, 0.62, 0.3], sulphur: [0.96, 0.88, 0.48]}, HAZE = {zen: 0.6, hor: 0.85, sunHor: 0.5, sun: 0.33, round: 0.5};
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
	return {kind, next, at: 300 + r() * 540, odds: o, air: (src && src.atmo && AIR[src.air]) || null} }
/* the weather's numbers at a moment of the battle, blending into the next over two minutes */
function wxAt(W, t) {
	const a = WX[W.kind], b = WX[W.next], k = W.kind == W.next ? 0 : sstep(W.at, W.at + 120, t || 0);
	const cl = a.cloud + (b.cloud - a.cloud) * k, vis = Math.exp(Math.log(a.vis) + (Math.log(b.vis) - Math.log(a.vis)) * k);
	/* (Part D10: a haze takes the colour of the world's air, W.air; tintK, how much of the weather of the moment is tinted, hazeK, how much of it is a coloured haze) */
	const own = q => q == WX.haze ? W.air || null : q.tint, ta = own(a), tb = own(b), white = [0.78, 0.8, 0.83], tint = ta || tb ? mix(ta || white, tb || white, k) : null, part = (x, y) => (x ? 1 - k : 0) + (y ? k : 0);
	return {kind: k < 0.5 ? W.kind : W.next, cloud: cl, vis, fall: k < 0.5 ? a.fall : b.fall, fallK: k < 0.5 ? 1 - 2 * k * (a.fall != b.fall ? 1 : 0) : (a.fall != b.fall ? 2 * k - 1 : 1), wind: a.wind + (b.wind - a.wind) * k, lightning: k < 0.5 ? !!a.lightning : !!b.lightning, tint, tintK: part(ta, tb), hazeK: W.air ? part(a == WX.haze, b == WX.haze) : 0} }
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
/* ---------- the galaxy's glow (Stage D, Part D10; Part 1c, item 5) ----------
   The light of the stars too far to be told apart, as a band along the galaxy's flattened plane (across z, as Rifthelm's Ultra sky
   has it: ultra.js), brighter and warmer towards its centre, with dark dust in it: from where the system is in the galaxy alone, so
   it is the same for everybody, and changes slowly from star to star. Returned as a function of a direction in the system's frame;
   worked out once, when first asked for, on a grid of GLOW.n by GLOW.m, and read from that (the numbers are starts) */
const GLOW = {n: 128, m: 64, width: 0.3, k: 0.52};
function glow(P) {
	let T = null; const {n, m} = GLOW, far = len([P.star.x, P.star.y, P.star.z]), core = far > 1e-9 ? norm([-P.star.x, -P.star.y, -P.star.z]) : [1, 0, 0], out = clamp(far / (G.GAL.rMax || 239), 0, 1), gather = 0.35 + 0.5 * out;
	const fbm = (v, f, s) => Me.noise(v, f, s) * 0.53 + Me.noise(v, f * 2.1, s + 1) * 0.3 + Me.noise(v, f * 4.3, s + 2) * 0.17;
	const one = d => { const warp = fbm(d, 2.2, 311) - 0.5, lat = d[2] + 0.22 * warp, band = Math.exp(-lat * lat / (GLOW.width * GLOW.width)), to = dot(d, core), w = 1 - gather + gather * Math.pow(0.5 + 0.5 * to, 2);
		const puff = sstep(0.3, 0.7, fbm(d, 3.4, 412)), dust = sstep(0.42, 0.66, fbm(d, 3.6, 522)) * Math.exp(-lat * lat / 0.03), heart = Math.pow(Math.max(0, to), 8) * Math.exp(-lat * lat / 0.09);
		const k = GLOW.k * (0.55 + 0.45 * (1 - out)) * (band * w * (0.35 + 0.65 * puff) + 0.3 * heart) * (1 - 0.72 * dust) + 0.004, warm = clamp(0.25 + 0.75 * heart + 0.3 * Math.max(0, to), 0, 1);
		return mul(mix([0.66, 0.76, 1], [1, 0.84, 0.64], warm), k) };
	const make = () => { T = new Float32Array((n + 1) * (m + 1) * 3); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const z = -1 + 2 * j / m, a = (i % n) / n * 2 * Math.PI, r = Math.sqrt(Math.max(0, 1 - z * z)); T.set(one([r * Math.cos(a), r * Math.sin(a), z]), (j * (n + 1) + i) * 3) } };
	return d => { if (!T) make(); const x = ((Math.atan2(d[1], d[0]) / (2 * Math.PI) + 1) % 1) * n, y = clamp((d[2] + 1) / 2, 0, 1) * m, i = Math.min(n - 1, Math.floor(x)), j = Math.min(m - 1, Math.floor(y)), u = x - i, v = y - j, o = (j * (n + 1) + i) * 3, q = o + (n + 1) * 3;
		return [0, 1, 2].map(c => (T[o + c] * (1 - u) + T[o + 3 + c] * u) * (1 - v) + (T[q + c] * (1 - u) + T[q + 3 + c] * u) * v) } }
/* how much of it shows: with the stars, and a fifth while a sun is up (beside it in an airless sky, and in the short dark of a
   moon's eclipse, when the eye is still set for the day); whole while the planet hides the sun, which lasts for hours */
const glowSeen = st => sstep(0.2, 0.75, st.sky.stars) * (1 - 0.8 * st.light.day * (st.suns[0].big ? st.light.shine : 1));
/* (item 8) a battle at a chosen local hour: the first moment from the galaxy's day on when the place's clock reads it
   (searched over one of the world's days); a locked world's hour never changes, so its day is kept */
function when(P, day, hour) {
	const b = P.body; if (b.locked || hour == null) return day;
	const len = Math.abs(b.period || 86400) / 86400; let best = day, bd = 1e9;
	for (let i = 0; i < 192; i++) { const d = day + len * i / 192, h = at(P, d, 0, null).hour, e = Math.abs(((h - hour) % 24 + 36) % 24 - 12); if (e < bd) { bd = e; best = d } }
	return best }
const RiftFpSky = {place, at, weather, wxAt, stars, glow, glowSeen, cover, SEEN, GLOW, frame, toField, rotOf, when, WX, KINDS, AIR, HAZE, odds, sunOf, SUN_K};
if (isNode) module.exports = RiftFpSky; else root.RiftFpSky = RiftFpSky;
})(typeof window != 'undefined' ? window : globalThis);
