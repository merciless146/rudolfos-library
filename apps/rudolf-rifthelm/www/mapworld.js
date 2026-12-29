/* ===== Rifthelm: worlds drawn from their maps (docs/plan-rifthelm-ultra-worlds.md, Parts 4 and 5). At Ultra, and (the owner,
   2026-12-29) at High from a map half as fine each way, without Ultra's clouds and effects; at Low no map is read, and the world has
   the same colours and as much sea without one (meshes.js plainWorld).
   - Which worlds (setOf): the planets with liquid water people could think of living on: living worlds, worlds with traces of
     life, and lifeless ones near Earth's conditions, the Rift's Wastelands above all. Moons, gas giants and the dry worlds keep the
     look they have.
   - Which map (choose): the world's set, then the maps in it made for a locked world or not, then the quarter of those that suit
     it best (the share of high ground against its sea; how rough, against its gravity; craters, against its air and its star's
     age; volcanic or not), and of these the world's own id picks one, with a turn and a mirroring of it. Whole numbers and plain
     arithmetic only, so that every device picks the same.
   - Its colours (look, ground): from the world's own facts (galaxy.js: sea, ice, flora, sand): the sea at its own level, lighter
     over the shallows; ice where it is cold, and on high ground sooner; tundra before it; plants where rain falls (at the equator
     and in the middle latitudes, less far from the sea; on a locked world the band towards its night side), thick or sparse, in
     the world's own green or alien colour; desert in tan or black sand; bare rock high up.
   - A Wasteland (Part 9 item 1; WASTE): the same land, its colours dried and drained, dead ground where plants would stand, soiled
     ice; a brownish-grey sea beside brown land, a brown one beside grey or black land; a thick haze over all of it (hazeOf); and
     three to seven black or blackish-purple marks of the Riftborn (marks), most on its high ground, no lamp near one.
   - The map made ready for the graphics card (prepare): the heights smoothed (the file has some 218 steps), the slope at every
     point for the light and shade of the relief, and how near the sea it lies; in pieces, the game going on between them.
   - keeper(): what the game holds of all this for the worlds near by. No map, no matter: the world is drawn as it always was.
   render.js draws them with GLSL below, which says what ground() says, sum for sum (same numbers: M). GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const M = {
	esi: 0.7,          /* a lifeless world with water is near enough to Earth's conditions from here (galaxy.js: what the Rift's habitable worlds go by) */
	best: 0.25,        /* the share of the maps that suit a world best, of which it gets one */
	near: 24,          /* pixels: a world's map is read once it looks this wide in radius (it is drawn as a globe from 48) */
	half: 1,           /* at High the graphics card gets the map from this level of its pyramid on: half as fine each way, a quarter of the memory */
	kept: 6,           /* maps on the graphics card at once */
	relief: 0.045,     /* how strongly slopes take the light */
	coast: 0.004, beach: 0.02, shelf: 0.22,      /* heights: how soft the coast's edge is; the beach's rise; how deep the sea is dark */
	free: [112, 215],  /* where ice would begin on a world that has none (its mountains can still have some), turning and locked */
	alt: 0.5,          /* how much colder the highest ground is, in the way from the warmest place to the ice */
	belt: [26, 12, 0.8], band: [25, 62],        /* the dry belt's latitude, half width and dryness; a locked world's rain, from and to (degrees from under its star) */
	rough: 0.4};
/* a Wasteland's own numbers (the plan's, and *start* values) */
const WASTE = {
	seas: {grey: [[0.135, 0.12, 0.108], [0.27, 0.245, 0.215]], brown: [[0.125, 0.07, 0.035], [0.3, 0.195, 0.11]]},   /* [the deep, the shallows] */
	dead: {tan: [[0.27, 0.235, 0.195], [0.4, 0.35, 0.29]], black: [[0.13, 0.125, 0.125], [0.21, 0.2, 0.2]]},   /* the ground where plants would stand: [where it is wet, where it is dry] */
	drain: 0.45, dry: 0.9, snow: [0.66, 0.635, 0.6], stain: 0.6,   /* how far sand and rock go to grey, and how dark; its ice; how much of the ground is dead ground */
	dust: [0.62, 0.52, 0.41], tint: 0.2, tau: [0.22, 0.09, 0.15, 0.36],   /* the haze: its colour, how much of the air's own is in it; how thick at 1 bar, more for ten times the air, the least and the most */
	marks: [3, 7], size: [0.015, 0.025], high: 0.7, top: 0.7, low: [0.12, 0.5], apart: 0.3, pole: 0.9,   /* the marks: how many; their radius (the world's is 1: 1.5 to 2.5 hundredths of its width across); how many of them stand on high ground, which is what lies over this share of the land; the others, between these; how far from each other; none nearer a pole */
	dark: [7, 8.5], col: [[0.012, 0.011, 0.013], [0.062, 0.02, 0.095]]};   /* no lamp nearer a mark's middle than 7 of its radii (three times its width from its edge), all of them from 8.5; black, blackish purple */
const clamp = x => Math.max(0, Math.min(1, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

/* ---------- which map ---------- */
function setOf(p) {
	if (!p || p.gas || p.moon || !p.water || !p.air) return null;
	if (p.alive) return p.type == 'EarthLike' ? 'earthlike' : 'living';
	return p.life ? 'traces' : p.esi >= M.esi ? 'habitable' : null;
}
/* how badly a map suits a world (0: exactly). age: its star's, in years */
function misfit(m, p, age) {
	const rough = Math.max(0.25, Math.min(0.6, M.rough / Math.max(0.5, Math.min(1.8, p.g || 1)))), old = p.bars < 0.5 && age > 3e9, fiery = p.sand == 'black';
	return Math.abs((1 - m.high) - p.sea) + 0.5 * Math.abs(m.rough - rough) + (old ? m.craters ? 0 : 0.1 : m.craters ? 0.1 : 0) + (fiery ? 0.15 * (1 - Math.min(1, m.volcanic * 3)) : 0.15 * Math.min(1, m.volcanic * 2));
}
/* a world's map: {id, m (its tags), turn (0 to 1), east, north (1, or -1 mirrored)}. list: worldmaps.js list(); id: the world's own
   (galaxy.js worldId); hash: galaxy.js hashStr */
function choose(p, id, list, hash, age) {
	const s = setOf(p), L = s && list && list[s]; if (!L || !L.length) return null;
	const own = L.filter(m => !!m.locked == !!p.locked), pool = (own.length ? own : L).map(m => [misfit(m, p, age || 0), m.n, m]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	const n = Math.max(1, Math.ceil(pool.length * M.best)), h = hash('map:' + id) >>> 0, t = hash('mapturn:' + id) >>> 0, m = pool[h % n][2];
	return {id: m.id, m, turn: (t % 4096) / 4096, east: t & 4096 ? -1 : 1, north: t & 8192 ? -1 : 1};
}

/* ---------- colours ---------- */
const PLANTS = {   /* [where it is wet, where it is dry] */
	green: [[0.1, 0.27, 0.08], [0.34, 0.42, 0.18]], violet: [[0.3, 0.13, 0.4], [0.5, 0.38, 0.5]], crimson: [[0.4, 0.07, 0.11], [0.5, 0.26, 0.22]],
	rust: [[0.4, 0.17, 0.05], [0.55, 0.36, 0.19]], teal: [[0.04, 0.32, 0.31], [0.26, 0.42, 0.36]], black: [[0.05, 0.045, 0.06], [0.19, 0.16, 0.16]]};
const SAND = {tan: [0.7, 0.55, 0.36], black: [0.17, 0.16, 0.165]}, ROCK = {tan: [0.4, 0.34, 0.28], black: [0.25, 0.23, 0.225]};
/* is most of a world's ground ice? (the share of the globe past its ice line) */
const icy = p => { const full = p.locked ? 180 : 90; if (p.ice == null || p.ice >= full) return false; const a = p.ice / 57.29578; return (p.locked ? (1 + Math.cos(a)) / 2 : 1 - Math.sin(a)) > 0.5 };
/* (the owner's rule) a Wasteland's sea: brownish grey where its land is brown or tan, brown where its land is grey or black (black sand, or mostly ice) */
const wasteSea = p => p.sand == 'black' || icy(p) ? 'brown' : 'grey';
const drained = c => { const g = 0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2]; return c.map(v => (v + (g - v) * WASTE.drain) * WASTE.dry) };
/* its haze: [r, g, b, how thick] (render.js: what shows of the ground straight down is e to the minus that; less towards the edge) */
function hazeOf(p) { const T = WASTE.tau, a = AIR[p.air] || WASTE.dust; return mix(WASTE.dust, a, WASTE.tint).concat(Math.max(T[2], Math.min(T[3], T[0] + T[1] * Math.log10(Math.max(0.01, p.bars || 0.01))))) }
/* everything the renderer needs of a world but its map: colours in order (the deep, the shallows, plants wet and dry, sand, rock,
   tundra, snow), where the ice begins, how thick its plants, how wet it is */
function look(p) {
	const P = PLANTS[p.floraCol] || PLANTS.green, sand = p.sand == 'black' ? 'black' : 'tan', full = p.locked ? 180 : 90;
	const ice = p.ice == null || p.ice >= full ? M.free[p.locked ? 1 : 0] : p.ice;
	if (p.type == 'Wasteland') { const s = WASTE.seas[wasteSea(p)], d = WASTE.dead[sand], rock = drained(ROCK[sand]);
		return {cols: [s[0], s[1], d[0], d[1], drained(SAND[sand]), rock, mix(rock, [0.45, 0.44, 0.42], 0.5), WASTE.snow],
			ice, locked: !!p.locked, flora: WASTE.stain, wet: 0.3 * ((p.sea || 0) - 0.5), ocean: false, sea: p.sea || 0, waste: true, haze: hazeOf(p)} }
	return {cols: [[0.03, 0.115, 0.26], [0.09, 0.31, 0.39], P[0], P[1], SAND[sand], ROCK[sand], mix(ROCK[sand], [0.5, 0.5, 0.44], 0.5), [0.9, 0.93, 0.97]],
		ice, locked: !!p.locked, flora: p.flora ? p.floraThin ? 0.55 : 1 : 0, wet: 0.3 * ((p.sea || 0) - 0.5), ocean: p.type == 'Ocean', sea: p.sea || 0};
}
/* a place's colour. o: h (its height, 0 to 1), sea (the height the sea stands at), ang (degrees from the equator, or on a locked
   world from the point under its star), near (how near the sea: 0 to 1), n (a noise, 0.5 on average), steep (0 to 1) */
function ground(o, W) {
	const C = W.cols, n = o.n == null ? 0.5 : o.n, near = o.near == null ? 0.5 : o.near, land = ss(-M.coast, M.coast, o.h - o.sea);
	const alt = clamp((o.h - o.sea) / Math.max(0.05, 1 - o.sea)), deep = clamp((o.sea - o.h) / Math.max(0.05, o.sea));
	const flat = (o.ang + 8) / (W.ice + 8) + (n - 0.5) * 0.14, cold = flat + M.alt * alt * alt + 0.15 * alt, ice = ss(0.96, 1.04, cold), floe = ss(1.02, 1.1, flat);
	const x = (o.ang - M.belt[0]) / M.belt[1], rain = W.locked ? ss(M.band[0], M.band[1], o.ang) : 1 - M.belt[2] * Math.exp(-x * x);
	const moist = clamp(0.62 * rain + 0.5 * near - 0.12 + W.wet + (n - 0.5) * 0.7);
	const veg = ss(0, 0.05, W.flora) * ss(1 - 0.72 * W.flora, 1.3 - 0.75 * W.flora, moist) * (1 - ss(0.78, 0.96, cold)) * (1 - ss(0.4, 0.7, alt));
	let c = mix(C[4], C[5], clamp(ss(0.18, 0.55, alt) + 0.6 * (o.steep || 0)));
	c = mix(c, C[6], 0.75 * ss(0.68, 0.92, cold));
	c = mix(c, mix(C[3], C[2], ss(0.4, 0.8, moist)), veg);
	c = mix(c, C[4], 0.5 * (1 - ss(0, M.beach, o.h - o.sea)) * (1 - ice));
	c = mix(c.map(v => v * (0.72 + 0.56 * n)), C[7], ice);
	const w = mix(mix(C[1], C[0], ss(0, M.shelf, deep)), C[7].map(v => v * 0.92), floe);
	/* (how good a place is for a town: lights.js. By the sea and low, in mild and watered country) */
	const suit = land * (1 - ice) * (1 - ss(0.12, 0.42, alt)) * (0.3 + 0.7 * near) * (0.45 + 0.55 * ss(0.2, 0.6, moist)) * (1 - 0.75 * ss(0.6, 0.95, cold));
	return {col: mix(w, c, land), land, ice: ice * land + floe * (1 - land), suit: W.ocean ? Math.max(suit, floe) : suit, water: (1 - land) * (1 - floe)};
}
/* the same, for the graphics card */
const f = x => { const t = String(+x.toFixed(6)); return /[.e]/.test(t) ? t : t + '.0' };
const GLSL = {
decl: `uniform highp sampler2D uMapTex; uniform mat3 uRot; uniform vec4 uMapA, uMapB, uMapC; uniform vec3 uMapL, uMapCol[8]; uniform vec4 uMapHaze, uMapMark[${WASTE.marks[1]}]; uniform int uMapMarks;   /* (A: the turn's cosine and sine, the mirroring; B: the sea, the ice, locked, ocean; C: plants, wetness, the seed, how fine the map on the card is (1; a half at High); a Wasteland's haze and its marks: each one's middle in the map's own frame and its radius) */
vec4 mapGround(float h, float ang, float near, float n, float steep, out vec3 col) { float sea = uMapB.x, land = smoothstep(-${f(M.coast)}, ${f(M.coast)}, h - sea);
 float alt = clamp((h - sea) / max(0.05, 1.0 - sea), 0.0, 1.0), deep = clamp((sea - h) / max(0.05, sea), 0.0, 1.0);
 float flt = (ang + 8.0) / (uMapB.y + 8.0) + (n - 0.5) * 0.14, cold = flt + ${f(M.alt)} * alt * alt + 0.15 * alt, ice = smoothstep(0.96, 1.04, cold), floe = smoothstep(1.02, 1.1, flt);
 float x = (ang - ${f(M.belt[0])}) / ${f(M.belt[1])}, rain = uMapB.z > 0.5 ? smoothstep(${f(M.band[0])}, ${f(M.band[1])}, ang) : 1.0 - ${f(M.belt[2])} * exp(-x * x);
 float moist = clamp(0.62 * rain + 0.5 * near - 0.12 + uMapC.y + (n - 0.5) * 0.7, 0.0, 1.0);
 float veg = smoothstep(0.0, 0.05, uMapC.x) * smoothstep(1.0 - 0.72 * uMapC.x, 1.3 - 0.75 * uMapC.x, moist) * (1.0 - smoothstep(0.78, 0.96, cold)) * (1.0 - smoothstep(0.4, 0.7, alt));
 vec3 c = mix(uMapCol[4], uMapCol[5], clamp(smoothstep(0.18, 0.55, alt) + 0.6 * steep, 0.0, 1.0));
 c = mix(c, uMapCol[6], 0.75 * smoothstep(0.68, 0.92, cold));
 c = mix(c, mix(uMapCol[3], uMapCol[2], smoothstep(0.4, 0.8, moist)), veg);
 c = mix(c, uMapCol[4], 0.5 * (1.0 - smoothstep(0.0, ${f(M.beach)}, h - sea)) * (1.0 - ice));
 c = mix(c * (0.72 + 0.56 * n), uMapCol[7], ice);
 vec3 w = mix(mix(uMapCol[1], uMapCol[0], smoothstep(0.0, ${f(M.shelf)}, deep)), uMapCol[7] * 0.92, floe);
 float suit = land * (1.0 - ice) * (1.0 - smoothstep(0.12, 0.42, alt)) * (0.3 + 0.7 * near) * (0.45 + 0.55 * smoothstep(0.2, 0.6, moist)) * (1.0 - 0.75 * smoothstep(0.6, 0.95, cold));
 col = mix(w, c, land); return vec4(land, ice * land + floe * (1.0 - land), uMapB.w > 0.5 ? max(suit, floe) : suit, (1.0 - land) * (1.0 - floe)); }
`,
/* in main(): from here the ground's colour (base), the light on its slopes (d), where a town can stand (site: as a model's own second
   coordinates say it), the sea's glint, and the place in the map's own frame (mapDn: its towns stay where its coasts are) */
main: ` vec3 oDn = normalize(vObj), mapDn = vec3(oDn.x * uMapA.x + oDn.y * uMapA.y, oDn.y * uMapA.x - oDn.x * uMapA.y, oDn.z) * vec3(1.0, uMapA.z, uMapA.w);
 float mapW = length(fwidth(oDn)), mapFine = 1.0 - smoothstep(0.006, 0.016, mapW), mapFiner = 1.0 - smoothstep(0.002, 0.0055, mapW);   /* (a pixel's width on the globe, in radii; the finest unevenness only where it is wider than a pixel) */
 vec4 mt = textureLod(uMapTex, vec2(atan(mapDn.y, mapDn.x) * 0.15915494 + 0.5, acos(clamp(mapDn.z, -1.0, 1.0)) * 0.31830989), log2(max(mapW * 82.0 * uMapC.w, 1.0)));
 uint ms = uint(uMapC.z); float mn = 0.55 * cNoise(mapDn * 7.0, ms + 40u) + 0.3 * cNoise(mapDn * 23.0, ms + 41u) + 0.15 * cNoise(mapDn * 71.0, ms + 42u);
 float mf = (cNoise(mapDn * 130.0, ms + 43u) - 0.5) * mapFine, mg = (cNoise(mapDn * 390.0, ms + 44u) - 0.5) * mapFiner;
 float ang = uMapB.z > 0.5 ? degrees(acos(clamp(dot(oDn, uMapL), -1.0, 1.0))) : degrees(asin(min(abs(oDn.z), 1.0)));
 /* finer hills than the map holds, as far as its own ground is hilly: their slope along the map's east and north */
 vec3 me = vec3(-mapDn.y, mapDn.x, 0.0) / max(length(mapDn.xy), 0.05), mno = cross(mapDn, me); float mhill = length(mt.yz);
 vec2 mhs = mapFine * (vec2(cNoise((mapDn + me * 0.004) * 130.0, ms + 43u), cNoise((mapDn + mno * 0.004) * 130.0, ms + 43u)) - 0.5 - mf / max(mapFine, 0.001)) * (1.0 + 0.6 * min(mhill, 12.0));
 mt.yz += mhs * 1.6;
 vec3 mapCol; vec4 mapK = mapGround(mt.x + 0.013 * mf + 0.007 * mg, ang, mt.w, mn + 0.25 * mf + 0.2 * mg, smoothstep(5.0, 20.0, mhill), mapCol);
 /* (Part 9 item 1) a Wasteland's marks: black or blackish purple, their edges ragged, on land only; and how far from them lamps begin */
 float mapClear = 1.0; if (uMapMarks > 0) { float mrag = 0.6 * cNoise(mapDn * 110.0, ms + 45u) + 0.4 * cNoise(mapDn * 270.0, ms + 46u);
  for (int i = 0; i < uMapMarks; i++) { vec4 mk = uMapMark[i]; float md = length(mapDn - mk.xyz) / mk.w; if (md < ${f(WASTE.dark[1])}) { mapClear *= smoothstep(${f(WASTE.dark[0])}, ${f(WASTE.dark[1])}, md);
   mapCol = mix(mapCol, mix(vec3(${WASTE.col[0].map(f).join(', ')}), vec3(${WASTE.col[1].map(f).join(', ')}), cRnd(ivec3(i, 7, 7), ms)), mapK.x * (1.0 - smoothstep(0.88, 1.06 + mapW / mk.w, md + 0.7 * (mrag - 0.5)))); } } }
 base = vec4(mapCol, 0.0); site = vec2(-1.99 + 0.99 * mapK.z, max(mapK.x * (1.0 - mapK.y), step(0.5, uMapB.w) * mapK.y));
 /* the slope, from the map's east and north back into the world's own frame, and the light on it: none beyond the edge of day */
 vec3 mg3 = (me * mt.y + mno * mt.z) * vec3(1.0, uMapA.z, uMapA.w);
 mg3 = vec3(mg3.x * uMapA.x - mg3.y * uMapA.y, mg3.x * uMapA.y + mg3.y * uMapA.x, mg3.z);
 float mapRel = ${f(M.relief)} * mapK.x; vec3 mnrm = normalize(n - normalize(uRot[0]) * (mg3.x * mapRel) - normalize(uRot[1]) * (mg3.y * mapRel) - normalize(uRot[2]) * (mg3.z * mapRel));
 float mup = dot(n, uL); d = max(dot(mnrm, uL), 0.0) * smoothstep(-0.02, 0.12, mup);
#ifdef F_RSH
 d *= 1.0 - rshade;
#endif
 vec3 mh = normalize(uL - normalize(vPos)); float msp = max(dot(n, mh), 0.0);
 vec3 mapGlint = vec3(1.0, 0.96, 0.88) * (mapK.w * smoothstep(0.0, 0.15, mup) * (0.3 * pow(msp, 110.0) + 0.09 * pow(msp, 14.0)));
#ifdef F_RSH
 mapGlint *= 1.0 - rshade;
#endif
`,
/* after the ground, the glint and the clouds: a Wasteland's haze over them, thicker towards the edge, lit as the clouds are (uLC, uAC: the light's and the ambient's colours) */
haze: ` if (uMapHaze.a > 0.0) { float hz = 1.0 - exp(-uMapHaze.a / max(dot(n, -normalize(vPos)), 0.12));
  o.rgb = mix(o.rgb, uMapHaze.rgb * (uAmb * uAC * (0.35 + 0.65 * max(dot(n, -uL), 0.0)) + (1.0 - uAmb) * dc * uLC), hz); }
`};
/* a colour from afar through a haze: what of it the whole disc shows, on average */
function hazed(c, h) { if (!h) return c; let k = 0; for (let i = 0; i < 20; i++) { const mu = (i + 0.5) / 20; k += 2 * mu / 20 * (1 - Math.exp(-h[3] / Math.max(mu, 0.12))) } return mix(c, h.slice(0, 3), k) }

/* ---------- the Riftborn's marks ---------- */
/* a Wasteland's three to seven, [x, y, z, radius] each, in the map's own frame: from the world's id and its map's heights, so the same
   each time. t: prepare()'s; id: the world's own; hash: galaxy.js hashStr */
function marks(t, id, hash) {
	const K = WASTE, H = new Float32Array(t.w * t.h), m = t.mips[0]; for (let i = 0; i < H.length; i++) H[i] = m[i * 4];
	let a = hash('marks:' + id) >>> 0; const r = () => { a = (a + 0x6D2B79F5) >>> 0; let q = Math.imul(a ^ a >>> 15, a | 1); q ^= q + Math.imul(q ^ q >>> 7, q | 61); return ((q ^ q >>> 14) >>> 0) / 4294967296 };
	const s = t.share, lv = k => levelOf(H, t.w, t.h, s + (1 - s) * k), top = lv(K.top), lo = lv(K.low[0]), hi = lv(K.low[1]);
	const n = K.marks[0] + Math.min(K.marks[1] - K.marks[0], Math.floor(r() * (K.marks[1] - K.marks[0] + 1))), up = Math.max(Math.floor(n / 2) + 1, Math.min(n - 1, Math.round(n * K.high))), out = [];
	for (let i = 0; i < n; i++) { const rad = K.size[0] + (K.size[1] - K.size[0]) * r(); let best = null;
		/* (the first place that will do; if land of that kind is scarce, nearer to another mark, and at last anywhere on land) */
		for (let k = 0; k < 1500 && !best; k++) { const z = (2 * r() - 1) * K.pole, an = 2 * Math.PI * r(), q = Math.sqrt(1 - z * z), x = q * Math.cos(an), y = q * Math.sin(an);
			const h = H[Math.min(t.h - 1, Math.floor(Math.acos(z) / Math.PI * t.h)) * t.w + Math.min(t.w - 1, Math.floor((Math.atan2(y, x) / (2 * Math.PI) + 0.5) * t.w))], gap = K.apart * (k < 500 ? 1 : k < 1000 ? 0.5 : 0.25);
			if ((k >= 1000 ? h > lo : i < up ? h >= top : h >= lo && h <= hi) && out.every(o => Math.hypot(o[0] - x, o[1] - y, o[2] - z) > gap)) best = [x, y, z, rad] }
		if (best) out.push(best) }
	return out;
}

/* a world's colour from afar, before its map is read: as many places of its surface as the list's levels tell the heights of.
   (the file's nine levels: the heights a tenth, two tenths ... of its surface lie under) */
const heightAt = (levels, q) => { const L = [0].concat(levels, [255]), x = clamp(q) * 10, i = Math.min(9, Math.floor(x)); return (L[i] + (L[i + 1] - L[i]) * (x - i)) / 255 };
function average(W, levels) {
	const sea = heightAt(levels, W.sea), c = [0, 0, 0]; let n = 0;
	for (let i = 0; i < 24; i++) { const z = (i + 0.5) / 24, ang = W.locked ? Math.acos(z) * 57.29578 : Math.asin(z) * 57.29578;   /* (a locked world: the side that is lit) */
		for (let k = 0; k < 20; k++) { const q = (k + 0.5) / 20, g = ground({h: heightAt(levels, q), sea, ang, near: q < W.sea ? 0.9 : 0.55 - 0.4 * (q - W.sea) / Math.max(0.05, 1 - W.sea)}, W).col; for (let j = 0; j < 3; j++) c[j] += g[j]; n++ } }
	return c.map(v => v / n);
}

/* ---------- the map made ready ---------- */
/* the height under which a share of the globe lies (a row near a pole counts for little). hist: of 4,096 steps, by area */
function levelOf(H, w, h, share) {
	const n = new Float64Array(4097); let all = 0;
	for (let y = 0; y < h; y++) { const a = Math.sin((y + 0.5) / h * Math.PI); all += a * w; for (let x = 0, i = y * w; x < w; x++, i++) n[Math.min(4096, Math.floor(H[i] * 4096))] += a }
	let s = 0; for (let v = 0; v <= 4096; v++) { if (s + n[v] >= share * all) return n[v] ? (v + (share * all - s) / n[v]) / 4096 : v / 4096; s += n[v] }
	return 1;
}
/* px: worldmaps.js load(id).px. Gives {w, h, sea, mips: [Float32Array, four numbers a point: the height, its slope to the east and to
   the north (heights a radian), how near the sea], each half the one before}. rest(): called between pieces, to let the game go on */
async function prepare(px, w, h, share, rest) {
	const pause = rest || (() => null), H = new Float32Array(w * h), T = new Float32Array(w * h), K = [1 / 16, 4 / 16, 6 / 16, 4 / 16, 1 / 16], P2 = Math.PI * 2;
	for (let y = 0; y < h; y++) { if (y % 64 == 0) await pause(); const r = y * w; for (let x = 0; x < w; x++) T[r + x] = (K[0] * (px[r + (x + w - 2) % w] + px[r + (x + 2) % w]) + K[1] * (px[r + (x + w - 1) % w] + px[r + (x + 1) % w]) + K[2] * px[r + x]) / 255 }
	for (let y = 0; y < h; y++) { if (y % 64 == 0) await pause(); const R = [-2, -1, 0, 1, 2].map(k => Math.max(0, Math.min(h - 1, y + k)) * w), r = y * w; for (let x = 0; x < w; x++) H[r + x] = K[0] * (T[R[0] + x] + T[R[4] + x]) + K[1] * (T[R[1] + x] + T[R[3] + x]) + K[2] * T[R[2] + x] }
	/* the poles: one height each (their rows are a point) */
	for (const y of [0, h - 1]) { let s = 0; for (let x = 0; x < w; x++) s += H[y * w + x]; H.fill(s / w, y * w, y * w + w) }
	await pause(); const sea = levelOf(H, w, h, share); await pause();
	/* how near the sea: the share of sea round about (some eight degrees), from a map an eighth as fine */
	const c = 8, gw = w / c, gh = h / c, G0 = new Float32Array(gw * gh);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (H[y * w + x] < sea) G0[Math.floor(y / c) * gw + Math.floor(x / c)] += 1 / (c * c);
	await pause();
	let A = G0; for (let t = 0; t < 2; t++) { const B = new Float32Array(gw * gh), D = new Float32Array(gw * gh);
		for (let y = 0; y < gh; y++) { const n = Math.min(gw / 2 - 1, Math.round(2 / Math.max(0.05, Math.sin((y + 0.5) / gh * Math.PI)))); for (let x = 0; x < gw; x++) { let s = 0; for (let k = -n; k <= n; k++) s += A[y * gw + (x + k + gw) % gw]; B[y * gw + x] = s / (2 * n + 1) } }
		for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let s = 0; for (let k = -2; k <= 2; k++) s += B[Math.max(0, Math.min(gh - 1, y + k)) * gw + x]; D[y * gw + x] = s / 5 }
		A = D }
	await pause();
	const m0 = new Float32Array(w * h * 4), dx = P2 / w, dy = Math.PI / h;
	for (let y = 0; y < h; y++) { if (y % 48 == 0) await pause();
		const s = Math.sin((y + 0.5) / h * Math.PI), pole = Math.min(1, s / 0.12), up = Math.max(0, y - 1) * w, dn = Math.min(h - 1, y + 1) * w, r = y * w, gy = Math.max(0, Math.min(gh - 1.001, (y + 0.5) / c - 0.5)), Y = Math.floor(gy), v = gy - Y;
		for (let x = 0; x < w; x++) { const i = (r + x) * 4, gx = (x + 0.5) / c - 0.5 + gw, X = Math.floor(gx), u = gx - X, a = X % gw, b = (X + 1) % gw;
			m0[i] = H[r + x]; m0[i + 1] = pole * (H[r + (x + 1) % w] - H[r + (x + w - 1) % w]) / (2 * dx * Math.max(s, 0.05)); m0[i + 2] = pole * (H[up + x] - H[dn + x]) / (2 * dy);
			m0[i + 3] = (A[Y * gw + a] * (1 - u) + A[Y * gw + b] * u) * (1 - v) + (A[(Y + 1) * gw + a] * (1 - u) + A[(Y + 1) * gw + b] * u) * v } }
	const mips = [m0]; for (let mw = w, mh = h, a = m0; mw > 1 || mh > 1;) { await pause(); const nw = Math.max(1, mw >> 1), nh = Math.max(1, mh >> 1), b = new Float32Array(nw * nh * 4), ox = mw > 1 ? 4 : 0, oy = mh > 1 ? mw * 4 : 0;
		for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) { const i = ((mh > 1 ? y * 2 : 0) * mw + (mw > 1 ? x * 2 : 0)) * 4, o = (y * nw + x) * 4; for (let k = 0; k < 4; k++) b[o + k] = (a[i + k] + a[i + ox + k] + a[i + oy + k] + a[i + ox + oy + k]) / 4 }
		mips.push(b); a = b; mw = nw; mh = nh }
	return {w, h, sea, share, mips};
}

/* ---------- the air's glow ---------- */
/* (Part 5 item 4) at the world's edge, by what its air is made of and how much there is of it: [r, g, b, how strong] */
const AIR = {'nitrogen-oxygen': [0.45, 0.66, 1], nitrogen: [0.5, 0.64, 0.98], 'carbon-dioxide': [0.95, 0.76, 0.6], methane: [0.98, 0.62, 0.3], sulphur: [0.96, 0.88, 0.48], 'water-vapour': [0.78, 0.88, 1], thin: [0.62, 0.72, 0.9]};
function airGlow(p) { const c = p && !p.gas && (p.type == 'Wasteland' && p.air ? hazeOf(p).slice(0, 3) : AIR[p.air]);   /* (a Wasteland's, its haze's) */
	 return c ? c.concat(Math.round(1000 * Math.max(0.12, Math.min(0.95, 0.72 + 0.22 * Math.log10(Math.max(0.01, p.bars || 0.01))))) / 1000) : null }

/* ---------- what the game holds of it ---------- */
/* o: {maps: worldmaps.js, hash: galaxy.js hashStr, id: b -> the world's own id, age: b -> its star's age, renderer: () -> render.js's, alive: b ->
   whether the world is still here}. of(b, near): what to draw a world with: null (nothing yet, or not a world with a map), or
   {pal (its colour from afar; null until the maps' list is read: the game has its own for that), haze (a Wasteland's, over that: hazed), map (render.js it.map; null until it is read)}. near: whether it looks wide enough to need its map;
   fine: the whole map (Ultra; the default) or the half-size one (High). A world keeps the one it has until the other is ready */
function keeper(o) {
	let list, asked = false; const soon = () => new Promise(r => setTimeout(r));
	const readList = () => { if (!asked) { asked = true; o.maps.list().then(L => { list = L }, () => { list = null }) } };
	async function read(b, S, fine) {
		S.busy = true;
		try {
			const m = await o.maps.load(S.pick.id); if (!m) { S.none = true; return }
			const t = await prepare(m.px, m.w, m.h, S.look.sea, soon), R = o.renderer();
			if (!o.alive(b) || !R || !R.setMap) return;
			if (R.setMap(b.name, fine ? t : {w: t.w >> M.half, h: t.h >> M.half, mips: t.mips.slice(M.half)})) { S.sea = t.sea; S.fine = fine; if (S.look.waste && !S.marks) S.marks = new Float32Array(marks(t, o.id(b), o.hash).flat()) } else S.none = true;
		} catch (e) { S.none = true } finally { S.busy = false }
	}
	return {of(b, near, fine) {
		fine = fine !== false;
		const p = b.src; if (!setOf(p)) return null;
		/* (the list is asked for when the first such world comes near, not before: from afar, and without the list, the world has its
		   colours all the same, meshes.js plainWorld, and a Wasteland its haze) */
		if (near) readList(); if (!list) return {pal: null, haze: (b.mapLook || (b.mapLook = look(p))).haze || null, map: null};
		let S = b.mapped; if (!S) { const pick = choose(p, o.id(b), list, o.hash, o.age(b)); if (!pick) return null; const W = look(p); S = b.mapped = {pick, look: W, pal: average(W, pick.m.levels), seed: o.hash('mapnoise:' + o.id(b)) % 4096} }
		const R = o.renderer(), has = !!(R && R.hasMap && R.hasMap(b.name)) && S.sea != null;
		if (near && (!has || S.fine != fine) && !S.busy && !S.none) read(b, S, fine);
		return {pal: S.pal, haze: S.look.haze || null, map: has ? {tex: b.name, sea: S.sea, turn: S.pick.turn, east: S.pick.east, north: S.pick.north, look: S.look, seed: S.seed, marks: S.marks || null, half: !S.fine} : null};
	}, ready: () => !!list};
}
const RiftMapWorld = {M, setOf, misfit, choose, PLANTS, look, ground, GLSL, heightAt, average, levelOf, prepare, WASTE, icy, wasteSea, hazeOf, hazed, marks, AIR, airGlow, keeper};
if (typeof module != 'undefined') module.exports = RiftMapWorld; else root.RiftMapWorld = RiftMapWorld;
})(typeof window != 'undefined' ? window : globalThis);
