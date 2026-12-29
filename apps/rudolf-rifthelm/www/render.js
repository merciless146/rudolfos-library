/* ===== Rifthelm: the renderer (docs/plan-rifthelm.md, "Technical").
   WebGL 2 where there is one; otherwise Canvas 2D (flat polygons sorted back to front, planets and stars as shaded
   discs). Positions are kept in doubles and made relative to the camera before they reach the graphics card, and
   depth is logarithmic, so a ship a few metres away and a planet an AU away draw in one pass.
   frame({cam: {p, q}, fov, items: [{id, pos, rot (3×3, column-major, with scale), light, sprite}], glows, spot, nightVision})
   (Rifthelm 0.9.66, Flashpoint 0.23.3, docs/plan-rifthelm-perf.md Part 3) each solid item draws with the shader version
   that has only the features it uses; allFeatures: true draws every one with the version that has every feature on
   (the check compares the pictures). order: the solid items grouped by program (version), nearest the camera first
   within each group (Parts 2 and 3); F.order false keeps the order given.
   spot: the ship's forward spotlights, {pos, dir, strength, cos (of the cone's edge), range}; nightVision: 0..1 (the
   image intensified and shown green). (Flashpoint 0.2.0) lightCol and ambCol: the light's and the ambient's colours
   (white when not given); fog: {col, k (per metre)}, on every mesh but an item marked nofog.
   (Flashpoint 0.10.0) near: the near plane, in metres (NEAR when not given: indoors a wall can be closer than that to the
   eye); an item's own lc and ac, in place of lightCol and ambCol (a soldier indoors, under the lamps).
   An item with a sprite ({radius, col, glow}) is drawn as one lit quad, not its mesh: the caller decides when
   (play.js: celestial bodies under 48 pixels across, stations beyond 500 km). The Canvas fallback draws planets
   and stars as shaded discs always.
   (Rifthelm 0.9.65, docs/plan-rifthelm-perf.md Part 2) order: the solid items are drawn grouped by program, nearest
   the camera first within each group (a copy is sorted; F.items is not changed). F.order false keeps the given order.
   (Rifthelm 0.9.69, Flashpoint 0.24.1, docs/plan-rifthelm-perf.md Part 5) F.lamps draw in one instanced call; solid
   items that share a mesh id and need none of the extras the instance buffer does not carry (liv, city, paint, atmo,
   prec, vein, fade; and the same skin and fog) draw instanced too, in the caller's order of the solid items (Parts
   2-3's grouping and nearest-first order kept), each batch where its first copy stood and its copies nearest first;
   each copy's own light and ambient colours (lc/ac) go in the instance buffer as well. F.batch false draws each item
   and each lamp on its own, as before (Part 5's check compares the pictures).
   (M6.1, docs/plan-rifthelm-core.md) hole: a black hole drawn by maw.js, {pos, rs, axis, t, lens, slow, out}.
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const LIV_WEDGE = [0, 0.72, -0.82, -0.74];   /* (0.9.57) the wedge's livery: render.js uLivG, meshes.js liveryFit */
const NEAR = 0.5, FAR = 1e14;
const CITY_CELLS = 220;   /* (0.9.2) city lights: cells across a world's radius */
/* (Ultra worlds Part 8) where the lamps gather into towns, and a locked world's lit band: lights.js's numbers (TOWNS, BAND), which
   the shader below is written from; kept here as well for a page that draws without lights.js (Flashpoint's) */
const LI = typeof window != 'undefined' && window.RiftLights || (typeof module != 'undefined' && typeof require != 'undefined' ? require('./lights.js') : null);
const TW = LI && LI.TOWNS || {oct: [[3, 0.34], [8, 0.28], [21, 0.22], [55, 0.16]], at: [0.66, 0.31], edge: 0.13, district: 6, turns: 7}, BD = LI && LI.BAND || {night: [-0.42, -0.26], day: [0.04, 0.34]};
const AMBER = [1, 0.8, 0.48];
/* (Ultra worlds Part 6) the clouds' field: clouds.js's numbers (CLOUD), which the shader below is written from; kept here as well for
   a page that draws without clouds.js (Flashpoint's) */
const CLI = typeof window != 'undefined' && window.RiftClouds || (typeof module != 'undefined' && typeof require != 'undefined' ? require('./clouds.js') : null);
const CL = CLI && CLI.CLOUD || {warp: [2, 0.7], oct: [[2.4, 0.5], [6.5, 0.32], [14.6, 0.18]], band: 0.45, high: 0.03, eye: [0.55, 0.95, 0.35], shadow: [0.012, 0.45], under: 0.85};
/* (Ultra worlds Parts 4 and 5) worlds drawn from their maps: mapworld.js's shader and numbers; a page without it (Flashpoint's) has none */
const MWI = typeof window != 'undefined' && window.RiftMapWorld || null;
const RSH_BANDS = 14;   /* (Ultra worlds Part 5 item 5) a ring's bands, each with its own shadow (rings.js RING.bands) */
/* the camera's basis from a quaternion: right, up, forward */
function basis(q) {
	const [w, x, y, z] = q;
	return {r: [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)], u: [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)], f: [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]};
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/* opts.antialias: 'on', 'off' or 'auto' (the default): off on a software renderer, where multisampling costs about as much
   as everything else together (measured: 60% more frames without it), on with a graphics card, where it's nearly free */
function software() {
	try { const g = document.createElement('canvas').getContext('webgl2'), x = g && g.getExtension('WEBGL_debug_renderer_info'); const r = g ? String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)) : ''; return {software: /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(r), renderer: r} } catch (e) { return {software: false, renderer: ''} }
}
function create(canvas, opts) {
	opts = opts || {};
	let gl = null;
	const sw = opts.canvas2d ? {software: false, renderer: ''} : software(), aa = opts.antialias == 'on' || (opts.antialias != 'off' && !sw.software);
	if (!opts.canvas2d) try { gl = canvas.getContext('webgl2', {antialias: aa, alpha: false}) } catch (e) { gl = null }
	const R = gl ? webgl(canvas, gl, opts) : canvas2d(canvas);
	return Object.assign(R, {antialias: !!gl && aa, software: sw.software, renderer: sw.renderer});
}

/* ---------------- WebGL 2 ---------------- */
function webgl(cv, gl, opts) {
	/* (Rifthelm 0.9.67, Flashpoint 0.23.4; docs/plan-rifthelm-perf.md, Part 4) index a mesh when merging its repeated
	   corners saves at least 30% of them; opts.index false (for the tests) uploads every corner, drawn with drawArrays */
	const indexing = !opts || opts.index !== false;
	const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s };
	const prog = (vs, fs, binds) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
		for (const [n, l] of binds || [['aP', 0], ['aN', 1], ['aC', 2], ['aT', 3]]) gl.bindAttribLocation(p, l, n);
		gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p };
	const head = '#version 300 es\nprecision highp float;\n';
	/* (0.9.57) a hull of its own shape wears its skin's plating (meshes.js plate): its skin coordinates 2 + u (light) or
	   -2 - u (dark), and v, counted in plates; repeated within the plate's place on the atlas (skinuv.js plates: x, y, w,
	   h, rows down), the blur for the distance taken from the coordinates before they wrap, so no seam shows */
	const PLQ = typeof window != 'undefined' && window.RiftSkinUV && window.RiftSkinUV.plates, f4 = a => 'vec4(' + a.map(x => (+x).toFixed(6)).join(', ') + ')';
	const PLATES = PLQ ? `if (uSkin >= 0.0 && abs(vT.x) >= 2.0) { vec4 R = vT.x > 0.0 ? ${f4(PLQ.light)} : ${f4(PLQ.dark)}; vec2 l = vec2(abs(vT.x) - 2.0, vT.y), a = R.xy + fract(l) * R.zw;
  base.rgb = textureGrad(uSkinTex, vec3(a, uSkin), vec2(tX.x * sign(vT.x), tX.y) * R.zw, vec2(tY.x * sign(vT.x), tY.y) * R.zw).rgb; }` : '';
	/* (0.9.60) a ship's paint (docs/plan-rifthelm-paint.md; paintlist.js): on a painted ship (uPaint its layer in the
	   paints) its plating from its paint's own plates, the band across its stern (uPaintB: the band's two ends, as
	   shares of its half length, then its half length) from its trim, the strip's length across the ship; its engines
	   from its engine art (the old wedge's engine on the skin, moved over); and its insignia decals (skin
	   coordinates 1000 + u, v) from its insignia, their clear parts let through (none at all on an unpainted ship) */
	const PLL = typeof window != 'undefined' && window.RiftPaintList, EF = PLL && PLL.engineFrom;
	const PAINT = PLL && EF ? `if (vT.x >= 900.0) { if (uPaint < 0.0) discard; vec4 ic = textureGrad(uPaintTex, vec3(${f4(PLL.areas.insignia)}.xy + clamp(vec2(vT.x - 1000.0, vT.y), 0.0, 1.0) * ${f4(PLL.areas.insignia)}.zw, uPaint), tX * ${f4(PLL.areas.insignia)}.zw, tY * ${f4(PLL.areas.insignia)}.zw); if (ic.a < 0.5) discard; base = vec4(ic.rgb, 0.0); }
 else if (uPaint >= 0.0) { vec4 EF = ${f4(EF)};
  if (abs(vT.x) >= 2.0) { vec4 R = vT.x > 0.0 ? ${f4(PLL.areas.light)} : ${f4(PLL.areas.dark)}; vec2 l = vec2(abs(vT.x) - 2.0, vT.y), lX = vec2(tX.x * sign(vT.x), tX.y), lY = vec2(tY.x * sign(vT.x), tY.y); float t = vObj.z / max(uPaintB.z, 0.001);
   if (t > uPaintB.x && t < uPaintB.y) { R = ${f4(PLL.areas.trim)}; float w = 1.0 / (uPaintB.y - uPaintB.x); l = vec2(l.y * 2.0, (t - uPaintB.x) * w); w /= max(uPaintB.z, 0.001); lX = vec2(tX.y * 2.0, zD.x * w); lY = vec2(tY.y * 2.0, zD.y * w); }
   vec2 a = R.xy + vec2(fract(l.x), t > uPaintB.x && t < uPaintB.y ? clamp(l.y, 0.0, 0.999) : fract(l.y)) * R.zw;
   base.rgb = textureGrad(uPaintTex, vec3(a, uPaint), lX * R.zw, lY * R.zw).rgb; }
  else if (vT.x >= EF.x && vT.x <= EF.x + EF.z && 1.0 - vT.y >= EF.y && 1.0 - vT.y <= EF.y + EF.w) { vec2 f = (vec2(vT.x, 1.0 - vT.y) - EF.xy) / EF.zw, k = vec2(1.0, -1.0) / EF.zw * ${f4(PLL.areas.engine)}.zw; base.rgb = textureGrad(uPaintTex, vec3(${f4(PLL.areas.engine)}.xy + f * ${f4(PLL.areas.engine)}.zw, uPaint), tX * k, tY * k).rgb; } }` : 'if (vT.x >= 900.0) discard;';   /* (with no paints on the page, no insignia) */
	/* night vision: the light amplified many times over (what's dark comes up, what's bright saturates) and shown as
	   the green of an image intensifier, with a faint floor so the darkest ground still reads */
	const NV = `uniform float uNV; vec3 nightVision(vec3 c) { if (uNV <= 0.0) return c; float l = dot(c, vec3(0.3, 0.59, 0.11)); float g = 1.0 - exp(-l * 14.0) + 0.035; return mix(c, vec3(0.32, 1.0, 0.42) * g, uNV); }\n`;
	/* (0.9.2) city lights: cells on the unit sphere, lit by a seeded draw against the share a region's noise gives
	   (gathered into regions, more of them the more people); the cells coarsen with distance, and from very far their
	   average is all there is */
	const CITY_NOISE = `uint cHash(ivec3 p, uint s) { uint h = uint(p.x) * 374761393u + uint(p.y) * 668265263u + uint(p.z) * 2147483647u + s * 1274126177u; h = (h ^ (h >> 13)) * 1274126177u; return h ^ (h >> 16); }
float cRnd(ivec3 p, uint s) { return float(cHash(p, s) >> 8) / 16777216.0; }
float cNoise(vec3 x, uint s) { vec3 i = floor(x), f = x - i; f = f * f * (3.0 - 2.0 * f); ivec3 I = ivec3(i);
 return mix(mix(mix(cRnd(I, s), cRnd(I + ivec3(1, 0, 0), s), f.x), mix(cRnd(I + ivec3(0, 1, 0), s), cRnd(I + ivec3(1, 1, 0), s), f.x), f.y),
  mix(mix(cRnd(I + ivec3(0, 0, 1), s), cRnd(I + ivec3(1, 0, 1), s), f.x), mix(cRnd(I + ivec3(0, 1, 1), s), cRnd(I + ivec3(1, 1, 1), s), f.x), f.y), f.z); }
`;
	/* (0.9.12) in low-power mode's program a region's share is worked out at the vertices (a planet's few hundred), not
	   at every pixel: the glow is all that's drawn, and it is soft */
	const CITY = CITY_NOISE + `#ifdef F_CITY_GLOW
in float vRegion;
#endif
float cityCells(vec3 q, float share, uint s) { ivec3 c = ivec3(floor(q)); if (cRnd(c, s + 2u) > share) return 0.0;   /* (0.9.10: an unlit cell, known from its first draw) */
 float size = 0.12 + 0.2 * cRnd(c, s + 3u);
 /* each cell's lamp off its middle (as far as its size leaves room), so no lattice shows */
 vec3 f = fract(q) - 0.5 - (vec3(cRnd(c, s + 6u), cRnd(c, s + 7u), cRnd(c, s + 8u)) - 0.5) * (1.0 - 2.0 * size);
 return smoothstep(size, size * 0.3, length(f)) * (0.45 + 0.55 * cRnd(c, s + 4u)); }
/* three sets of cells, turned against each other and of different sizes, so no set's rows can be followed */
float cityLayer(vec3 q, float share, uint s) { return max(max(cityCells(q, share, s), cityCells(q.zxy * 0.83 + 3.1, share, s + 17u)), cityCells(vec3(0.36 * q.x + 0.8 * q.y + 0.48 * q.z, -0.8 * q.x + 0.52 * q.y - 0.3 * q.z, -0.48 * q.x - 0.3 * q.y + 0.83 * q.z) * 1.31 + 7.3, share, s + 31u)); }
/* (Ultra worlds Part 8) the lamps gather into towns: where a field of noise at four sizes stands above a level that falls as the
   world fills (lights.js TOWNS: a few great cities, many small towns), thicker the further above it; times how good the place
   is to live on (suit: meshes.js planetSettle). A size of noise too fine for the pixels it is seen through gives its average.
   Low-power mode's program keeps its regions, worked out at the vertices. */
float cityLights(vec3 dn, float wide, float dens, float seed, float glowOnly, float suit) { uint s = uint(seed);
#ifdef F_CITY_GLOW
 float share = clamp((vRegion - (0.72 - 0.42 * dens)) * 5.0, 0.0, 1.0) * (0.35 + 0.65 * dens) * suit;
#else
 float field = ${TW.oct.map(([n, w], k) => `${w.toFixed(3)} * mix(cNoise(dn * ${n.toFixed(1)}, s + ${k}u), 0.5, smoothstep(0.35, 0.7, wide * ${(n / CITY_CELLS).toFixed(5)}))`).join(' + ')};
 float level = ${TW.at[0].toFixed(3)} - ${TW.at[1].toFixed(3)} * dens, share = smoothstep(level, level + ${TW.edge.toFixed(3)}, field) * (0.35 + 0.65 * dens) * suit;
#endif
 /* (0.9.10: the work only where there is light to draw: none outside the regions; the glow alone far off, and in
    low-power mode; one size of cells where the next is all but faded) */
 if (share <= 0.0) return 0.0;
 if (glowOnly > 0.5) return share * 0.12;
#ifdef F_CITY_GLOW
 /* (0.9.12) low-power mode's program: the glow and nothing else (a software renderer would still work out the lamps
    below for every pixel, the branch above notwithstanding: GitHub's runner drew a fifth of its frames) */
 return share * 0.12; }
#else
 /* the cells halve in number each time one would fall under about four pixels, one size fading into the next */
 float lod = max(0.0, log2(wide / 0.22)), k = floor(lod), far = smoothstep(3.5, 5.0, lod), u = lod - k;
 if (far >= 1.0) return share * 0.12;
 float lamp = u < 0.04 ? cityLayer(dn * (${CITY_CELLS.toFixed(1)} / exp2(k)), share, s + uint(k) * 7u) : u > 0.96 ? cityLayer(dn * (${CITY_CELLS.toFixed(1)} / exp2(k + 1.0)), share, s + uint(k + 1.0) * 7u)
  : mix(cityLayer(dn * (${CITY_CELLS.toFixed(1)} / exp2(k)), share, s + uint(k) * 7u), cityLayer(dn * (${CITY_CELLS.toFixed(1)} / exp2(k + 1.0)), share, s + uint(k + 1.0) * 7u), u);
 /* (under the lamps a region's own faint glow: its towns too small to pick out) */
 return mix(lamp + share * 0.07, share * 0.12, far); }\n#endif\n`;
	/* camera space: x right, y up, w = distance along the view; clip z puts the near plane at w = NEAR */
	const proj = `uniform vec3 uR, uU, uF; uniform vec2 uK; uniform float uNear;
vec4 project(vec3 c) { float w = dot(c, uF); return vec4(dot(c, uR) * uK.x, dot(c, uU) * uK.y, min(w - 2.0 * uNear, w * 0.999), w); }`;   /* (far off, w - 1 rounds to w in floats: keep z inside, the depth is written apart) */
	const MESH = [head + proj + `
in vec3 aP, aN; in vec4 aC; in vec2 aT; uniform vec3 uOff; uniform mat3 uRot; out vec3 vN; out vec4 vC; out float vW; out vec3 vPos; out vec2 vT; out vec3 vObj;
#ifdef F_CITY_GLOW
` + CITY_NOISE + `uniform vec3 uCity; out float vRegion;
#endif
void main() { vec3 rX = uRot[0], rY = uRot[1], rZ = uRot[2]; vec3 c = uOff + rX * aP.x + rY * aP.y + rZ * aP.z; gl_Position = project(c); vW = gl_Position.w; vN = normalize(rX * aN.x + rY * aN.y + rZ * aN.z); vC = aC; vPos = c; vT = aT; vObj = aP;
#ifdef F_CITY_GLOW
 vec3 dn = normalize(aP); uint s = uint(uCity.y); vRegion = cNoise(dn * 3.0, s) * 0.6 + cNoise(dn * 9.0, s + 1u) * 0.4;
#endif
}`,
		head + NV + CITY + `in vec3 vN; in vec4 vC; in float vW; in vec3 vPos; in vec2 vT; in vec3 vObj; uniform vec3 uL; uniform float uAmb; uniform vec3 uLC, uAC; uniform vec4 uFog; uniform float uEm; out vec4 o;
#ifdef F_SKIN
uniform mediump sampler2DArray uSkinTex; uniform float uSkin;
#endif
#ifdef F_PAINT
uniform mediump sampler2DArray uPaintTex; uniform float uPaint; uniform vec4 uPaintB;
#endif
#ifdef F_LIV
uniform vec4 uLivA, uLivB, uLivG;
#endif
#ifdef F_CITY
uniform vec3 uCity, uCityA; uniform vec4 uCityK; uniform vec3 uCityC[4];   /* (Part 8: its lights' average colour; how many colours and whether it is locked; the colours) */
#endif
#ifdef F_ATMO
uniform vec4 uAtmo;
#endif
#ifdef F_SPOT
uniform vec3 uSpotP, uSpotD; uniform vec4 uSpot;
#endif
#ifdef F_FADE
uniform vec2 uFade;
#endif
#ifdef F_PREC
uniform vec4 uPrec;
#endif
#ifdef F_VEIN
uniform vec4 uVein, uVeinC;
#endif
#ifdef F_RSH
uniform vec4 uRsh, uRshO; uniform vec3 uRshL; uniform float uRshP[${RSH_BANDS}];
#endif
#ifdef F_CLOUD
/* (Ultra worlds Part 6, clouds.js) a world's clouds. uCloud: the level the field must stand above, how soft the edge, how many
   bands, how far the pattern has drifted round (an angle); uCloudS: the world's seed, the storms' count and how far the next
   set has faded in, whether the world is locked; uCloudC: their colour and how solid (0: none); uCloudL: the way to the
   star in the world's own frame. The field is clouds.js's field(), sum for sum: the point turned by the drift, pulled about
   by a noise (the swirls), stretched into bands, then noise at three sizes, the middle one fading from one set of storms
   to the next; more over high ground; a locked world's great storm under the star. */
uniform vec4 uCloud, uCloudS, uCloudC; uniform vec3 uCloudL;
float cloudAt(vec3 dn, float fine, float high) { uint s = uint(uCloudS.x), e = uint(uCloudS.y); float ca = cos(uCloud.w), sa = sin(uCloud.w); vec3 q = vec3(dn.x * ca - dn.y * sa, dn.x * sa + dn.y * ca, dn.z);
 float w = cNoise(q * ${(CL.warp[0]).toFixed(4)} + 7.3, s + 60u) - 0.5;
 vec3 p = vec3(q.x, q.y, q.z * (1.0 + ${(CL.band).toFixed(4)} * uCloud.z)) * ${(CL.oct[0][0]).toFixed(4)} + w * ${(CL.warp[1]).toFixed(4)}, p2 = p * ${(CL.oct[1][0] / CL.oct[0][0]).toFixed(4)} + 13.1;
 float f = ${(CL.oct[0][1]).toFixed(4)} * cNoise(p, s + 61u) + ${(CL.oct[1][1]).toFixed(4)} * mix(cNoise(p2, s + 70u + e), cNoise(p2, s + 71u + e), uCloudS.z) + ${(CL.oct[2][1]).toFixed(4)} * mix(cNoise(p * ${(CL.oct[2][0] / CL.oct[0][0]).toFixed(4)} + 3.7, s + 62u), 0.5, fine) + ${(CL.high).toFixed(4)} * high;
 if (uCloudS.w > 0.5) { float g = dot(dn, uCloudL); vec3 e1 = normalize(cross(uCloudL, abs(uCloudL.z) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0))), e2 = cross(uCloudL, e1);
  f += ${(CL.eye[2]).toFixed(4)} * smoothstep(${(CL.eye[0]).toFixed(4)}, ${(CL.eye[1]).toFixed(4)}, g) * (0.1 + 0.45 * (1.0 + sin(2.0 * atan(dot(dn, e2), dot(dn, e1)) + 14.0 * (1.0 - g) + uCloud.w))); }
 return smoothstep(uCloud.x - uCloud.y, uCloud.x + uCloud.y, f); }
#endif
#ifdef F_MAP
` + (MWI ? MWI.GLSL.decl : '') + `#endif
void main() { vec3 n = normalize(vN); float d = max(dot(n, uL), 0.0);
 /* (Ultra worlds Part 5 item 5) a ringed world's shadows, worked out exactly from a sphere and a flat ring, in the world's own
    frame (its radius 1, its rings in the plane across z; uRshL: the way to the star there). uRsh: which (1: the world, shaded
    by its rings; 2: the rings, shaded by the world), the rings' inner and outer edges, how dark.
    On the world: from this point towards the star, where the line crosses the rings' plane; if that is within the rings,
    as dark as the band there is thick (uRshP: each band's, a gap's 0).
    (A tile of the world's ground has its points about its own middle, in metres: uRshO is where that middle is and how many of the
    world's radii a metre is; nothing and 1 for the world and its rings themselves.)
    On the rings: the line towards the star passes the world's middle at some distance; under its radius, shadow (a little
    soft at the edge, as the star is not a point). */
#ifdef F_RSH
 float rshade = 0.0; vec3 rp = vObj * uRshO.w + uRshO.xyz;
 if (uRsh.x > 0.5 && uRsh.x < 1.5) { float lz = uRshL.z, pz = rp.z;
  if (abs(lz) > 1e-4 && -pz / lz > 0.0) { vec3 h = rp + uRshL * (-pz / lz); float r = length(h.xy), k = (r - uRsh.y) / (uRsh.z - uRsh.y);
   if (k >= 0.0 && k < 1.0) rshade = uRsh.w * uRshP[int(min(k * ${RSH_BANDS}.0, ${RSH_BANDS - 1}.0))]; } }
 else if (uRsh.x > 1.5) { float t = -dot(rp, uRshL); if (t > 0.0) rshade = uRsh.w * (1.0 - smoothstep(0.985, 1.015, length(rp + uRshL * t))); }
 d *= 1.0 - rshade;
#endif
 /* (0.7.7) a skin: where the vertex has a place on the atlas, the skin's colour in place of the model's (its glow kept) */
 vec4 base = vC; vec2 site = vT; float dc = d;   /* (site: land or not and how good a place it is, a world's model's own or its map's; dc: the light on a level place, for its clouds) */
 /* (Stage D, Part D10) how fast what is looked up changes from one pixel to the next, worked out here for every pixel. Inside a
    branch that some of four neighbouring pixels take and others don't (the edge of a plate, the trim's, a city's night) GLSL leaves it
    undefined: whatever the memory held was the blur's size, and pixels there sparkled. So: no dFdx, dFdy, fwidth or texture()
    inside an if below (tests/rifthelm_shaders_t.js) */
#if defined(F_SKIN) || defined(F_PAINT)
 vec2 tX = dFdx(vT), tY = dFdy(vT);
#endif
#ifdef F_PAINT
 vec2 zD = vec2(dFdx(vObj.z), dFdy(vObj.z));
#endif
#ifdef F_PREC
 vec3 slope = cross(dFdx(vObj), dFdy(vObj));
#endif
#ifdef F_CITY
 float cityW = length(fwidth(normalize(vObj) * ${CITY_CELLS.toFixed(1)}));
#endif
#ifdef F_CLOUD
 float cfine = smoothstep(0.35, 0.7, length(fwidth(normalize(vObj))) * ${(CL.oct[2][0] * 1.5).toFixed(4)});   /* (the finest size of cloud, left out where a pixel covers more than one of it) */
#endif
#ifdef F_MAP
` + (MWI ? MWI.GLSL.main : '') + `#endif
#ifdef F_SKIN
 vec3 skin = texture(uSkinTex, vec3(vT.x, 1.0 - vT.y, max(uSkin, 0.0))).rgb;   /* (looked up for every pixel: with its slopes given, inside the if, it cost a software renderer a quarter of its frames beside a station) */
 if (uSkin >= 0.0 && vT.x >= 0.0 && vT.x < 2.0) base.rgb = skin;
 ${PLATES}   /* (the atlas's rows run down; v runs up) */
#endif
#ifdef F_PAINT
 ${PAINT}
#else
 if (vT.x >= 900.0) discard;   /* (an insignia has no paint to wear in this version) */
#endif
 /* (0.9.8) Precursor work (uPrec: how strongly, the time, its seed, a circuit cell's size in metres): dark jade
    stone, grained and banded like a printing stone; over it circuits in straight runs and corners, cell by cell,
    light streaming along them; and here and there a panel of light, swelling and fading slowly. The pattern lies
    flat on whichever way the face looks (from the surface's own slope, so a cut face has one pattern across it). */

#ifdef F_PREC
 vec3 precGlow = vec3(0.0);
 if (uPrec.x > 0.0 && base.a < 0.5) { uint s = uint(uPrec.z); vec3 fn = abs(normalize(slope));
  vec2 uv = (fn.x > fn.y && fn.x > fn.z ? vObj.yz : fn.y > fn.z ? vObj.xz : vObj.xy) / uPrec.w; float face = fn.x > fn.y && fn.x > fn.z ? 0.0 : fn.y > fn.z ? 1.0 : 2.0;
  ivec3 c = ivec3(ivec2(floor(uv)), int(face)); vec2 f = fract(uv); float h = cRnd(c, s), h2 = cRnd(c, s + 3u), h3 = cRnd(c, s + 7u), w = 0.07;
  float grain = cNoise(vObj * 0.9, s + 11u) * 0.5 + cNoise(vObj * 4.5, s + 12u) * 0.3 + cNoise(vec3(vObj.xy * 0.15, vObj.z * 2.2), s + 13u) * 0.2;
  base.rgb = vec3(0.035, 0.115, 0.085) * (0.6 + 0.8 * grain); base.a = 0.0;
  float hl = 1.0 - smoothstep(w, w + 0.03, abs(f.y - 0.5)), vl = 1.0 - smoothstep(w, w + 0.03, abs(f.x - 0.5)), line = 0.0, along = 0.0;
  if (h < 0.34) { line = hl; along = uv.x; }
  else if (h < 0.68) { line = vl; along = uv.y; }
  else if (h < 0.86) { line = max(hl * step(f.x, 0.5 + w), vl * step(f.y, 0.5 + w)); along = uv.x + uv.y; }
  else { line = max(max(hl, vl) * 0.0, 1.0 - smoothstep(0.13, 0.16, max(abs(f.x - 0.5), abs(f.y - 0.5)))); along = h2 * 9.0; }
  /* the stream: a bright head running along each run, each row and column in its own time */
  float lane = h < 0.34 ? cRnd(ivec3(0, c.y, c.z), s + 21u) : h < 0.68 ? cRnd(ivec3(c.x, 0, c.z), s + 22u) : h2;
  float run = fract(along * 0.22 - uPrec.y * (0.25 + 0.3 * lane) + lane * 7.0), head = smoothstep(0.82, 1.0, run) + 0.18;
  /* a panel of light: an inset rectangle in about one cell in fourteen */
  float panel = h3 > 0.93 ? (1.0 - smoothstep(0.36, 0.4, abs(f.x - 0.5))) * (1.0 - smoothstep(0.26, 0.3, abs(f.y - 0.5))) : 0.0;
  float swell = 0.35 + 0.65 * (0.5 + 0.5 * sin(uPrec.y * 0.9 + 6.2832 * h2));
  if (panel > 0.0) line = 0.0;
  base.rgb = mix(base.rgb, vec3(0.02, 0.07, 0.05), 0.75 * max(line, panel));   /* (the runs and panels are cut into the stone) */
  precGlow = uPrec.x * (vec3(0.35, 1.0, 0.72) * line * head * 0.85 + vec3(0.62, 1.0, 0.82) * panel * swell * 0.9); }
#endif

 /* (0.9.6) a great power's ship wears its colours over its skin, so two sides are told apart in a fight: the outer
    half of each wing and the stern in its field colour (the colour that is never an enemy's), one stripe across the
    stern in its second (uLivA: field, how strongly; uLivB: second, the hull's half length; 0.9.57, uLivG: where on this hull, meshes.js
    liveryFit: its outer edge's width at the nose and the stern, and the stripe's two ends; LIV_WEDGE the wedge's). The hull's own frame: nose +z, across x. Lit parts (engines, windows) stay as they are */

#ifdef F_LIV
 if (uLivA.a > 0.0
#ifdef F_PAINT
  && uPaint < 0.0
#endif
  ) { float t = vObj.z / uLivB.a, wing = max(uLivB.a * (uLivG.x * (1.0 + t) + uLivG.y * (1.0 - t)) * 0.5, 0.001), k = uLivA.a * (1.0 - base.a);
  if (t < uLivG.w && t > uLivG.z) base.rgb = mix(base.rgb, uLivB.rgb, k); else if (t <= uLivG.z || abs(vObj.x) / wing > 0.5) base.rgb = mix(base.rgb, uLivA.rgb, k); }
#endif

 /* the ambient isn't flat: starlight from the sky opposite the sun, so a night side's slopes still read (in night vision above all) */
 /* (Flashpoint 0.2.0) the light's and the ambient's colours (white for Rifthelm: F.lightCol, F.ambCol) */
 vec3 lit = base.rgb * (uAmb * uAC * (0.35 + 0.65 * max(dot(n, -uL), 0.0)) + (1.0 - uAmb) * d * uLC);
#ifdef F_RSH
 if (uRsh.x > 1.5) lit *= 1.0 - 0.9 * rshade;   /* (the rings scatter light even edge-on: in the world's shadow there is little to scatter) */
#endif
#ifdef F_SPOT
 /* the ship's spotlights: a cone ahead of it, falling off with distance (uSpot: strength, cos of the cone's edge, range) */
 if (uSpot.x > 0.0) { vec3 L = uSpotP - vPos; float dl = length(L); vec3 l = L / max(dl, 0.001); float cone = smoothstep(uSpot.y, mix(uSpot.y, 1.0, 0.35), dot(-l, uSpotD));
  lit += base.rgb * vec3(1.0, 0.95, 0.85) * uSpot.x * cone * max(dot(n, l), 0.0) / (1.0 + (dl / uSpot.z) * (dl / uSpot.z)); }
#endif
 o = vec4(mix(lit, base.rgb * (1.15 * uEm), base.a), 1.0);   /* (uEm: what gives light of its own, brighter in Ultra's wide range of light; 1 otherwise) */
#ifdef F_FADE
 /* (L3.2) a faded item (a ring's flat bands): nothing within uFade.x of the camera, whole beyond uFade.y */
 if (uFade.y > 0.0) { o.a = smoothstep(uFade.x, uFade.y, length(vPos)); if (o.a < 0.01) discard; }
 /* (0.5.9) a ghost (a ship under a cloaking field): wholly at uFade.x, a cool shimmer */
 if (uFade.y < 0.0) { o.a = uFade.x; o.rgb = mix(o.rgb, vec3(0.55, 0.7, 1.0), 0.35); }
#endif
 /* (Ultra worlds Part 5) the star's glint on a mapped world's sea, under its clouds */
#ifdef F_MAP
 o.rgb += mapGlint * uLC;
#endif
 /* (Ultra worlds Part 6) the clouds over the world: their shadow on the ground (the cloud that stands a little towards the
    star from here), then the clouds themselves, lit as the ground is */
#ifdef F_CLOUD
 float cloud = 0.0;
 if (uCloudC.a > 0.0) { vec3 cdn = normalize(vObj); float chigh = step(0.5, site.y) * (1.0 - clamp((site.x + 1.99) / 0.99, 0.0, 1.0));
  cloud = cloudAt(cdn, cfine, chigh);
  o.rgb *= 1.0 - ${(CL.shadow[1]).toFixed(4)} * cloudAt(normalize(cdn + uCloudL * ${(CL.shadow[0]).toFixed(4)}), cfine, chigh) * (1.0 - cloud);
  o.rgb = mix(o.rgb, uCloudC.rgb * (uAmb * uAC * (0.35 + 0.65 * max(dot(n, -uL), 0.0)) + (1.0 - uAmb) * dc * uLC), cloud * uCloudC.a); }
#endif
#ifdef F_MAP
` + (MWI ? MWI.GLSL.haze : '') + `#endif
 /* (0.9.2) a settled world's cities (uCity: how thick, the world's seed): on land (vT.y), on the night side */

#ifdef F_CITY
 /* (Ultra worlds Part 8) a locked world's lights show in its band (uCityK.y): all of them in the dusk, fading towards the full
    day, none on the night side beyond. Each town in one of the world's colours (uCityC, uCityK.x of them), by its district;
    low-power mode's glow in their average */
 if (uCity.x > 0.0) { float mu = dot(n, uL), night = (uCityK.y > 0.5 ? smoothstep(${BD.night[0].toFixed(3)}, ${BD.night[1].toFixed(3)}, mu) * (1.0 - smoothstep(${BD.day[0].toFixed(3)}, ${BD.day[1].toFixed(3)}, mu)) : smoothstep(0.08, -0.12, mu)) * smoothstep(0.4, 0.6, site.y);
  if (night > 0.0) {
#ifdef F_MAP
   vec3 dn = mapDn;
#else
   vec3 dn = normalize(vObj);
#endif
   float lamps = cityLights(dn, cityW, uCity.x, uCity.y, uCity.z, clamp((site.x + 1.99) / 0.99, 0.0, 1.0));   /* (how good a place it is: meshes.js planet) */
#ifdef F_CLOUD
   /* (Part 8 item 3) under cloud the lamps fade into a soft glow: the region's own, as from afar */
   if (cloud > 0.02 && lamps > 0.0) lamps = mix(lamps, 1.2 * cityLights(dn, cityW, uCity.x, uCity.y, 1.0, clamp((site.x + 1.99) / 0.99, 0.0, 1.0)), cloud * ${(CL.under).toFixed(4)});
#endif
#ifdef F_MAP
   lamps *= mapClear;   /* (Part 9 item 1: none near a mark of the Riftborn's) */
#endif
   if (lamps > 0.0) {
#ifdef F_CITY_GLOW
    vec3 cc = uCityA;
#else
    vec3 cc = uCityC[0]; if (uCityK.x > 1.5) { float d = fract(cNoise(dn * ${TW.district.toFixed(1)}, uint(uCity.y) + 90u) * ${TW.turns.toFixed(1)}); cc = uCityC[int(min(d * uCityK.x, uCityK.x - 1.0))]; }
#endif
    o.rgb += cc * (1.7 * night * lamps); } } }
#endif


#ifdef F_PREC
 o.rgb += precGlow;
#endif
 /* (0.9.6) a Riftborn hull (uVein: how strongly, the time, its seed, its half length; uVeinC, Flashpoint's: a colour of its own): veins of light branching over
    its dark skin, teal and violet, a slow pulse running down them from nose to stern; and a violet sheen at its edges */

#ifdef F_VEIN
 if (uVein.x > 0.0) { vec3 q = vObj / uVein.w; uint s = uint(uVein.z);
  float a = cNoise(q * vec3(7.0, 9.0, 4.5), s), b = cNoise(q * vec3(15.0, 18.0, 9.0) + 3.7, s + 5u);
  float vein = pow(1.0 - abs(2.0 * a - 1.0), 14.0) + 0.55 * pow(1.0 - abs(2.0 * b - 1.0), 18.0);
  float wave = 0.5 + 0.5 * sin(6.2832 * (q.z * 0.9 + uVein.y / 3.4)), beat = 0.22 + 0.78 * wave * wave * wave;
  vec3 glow = mix(vec3(0.2, 1.0, 0.78), vec3(0.66, 0.38, 1.0), smoothstep(0.35, 0.65, cNoise(q * 2.3 + 9.1, s + 9u)));
  if (uVeinC.w > 0.0) glow = mix(uVeinC.rgb, uVeinC.rgb * 0.7 + vec3(0.12), smoothstep(0.35, 0.65, cNoise(q * 2.3 + 9.1, s + 9u)));   /* (Flashpoint 0.14.0: a Riftborn's own tell) */
  float rim = pow(1.0 - max(dot(n, -normalize(vPos)), 0.0), 3.0);
  o.rgb += glow * (uVein.x * min(vein, 1.2) * beat) + vec3(0.3, 0.16, 0.5) * (0.22 * rim * uVein.x); }
#endif

#ifdef F_ATMO
 /* a world's air: a rim of haze on its lit side */
 if (uAtmo.a > 0.0) { float rim = pow(1.0 - max(dot(n, -normalize(vPos)), 0.0), 3.0); o.rgb += uAtmo.rgb * uAtmo.a * rim * (0.15 + 0.85 * smoothstep(-0.2, 0.4, dot(n, uL))); }
#endif
 /* (Flashpoint 0.2.0) fog: uFog's colour, thickening with distance at its rate (uFog.a, per metre; 0 for none) */
 if (uFog.a > 0.0) o.rgb = mix(o.rgb, uFog.rgb, 1.0 - exp(-vW * uFog.a));
 o.rgb = nightVision(o.rgb);
 gl_FragDepth = log2(1.0 + max(vW, 0.0)) / log2(1.0 + ${FAR.toExponential()}); }`];
	const P = {
		pts: prog(head + proj + `
in vec3 aP; in vec4 aC; out vec4 vC; uniform float uPx;
void main() { vec4 p = project(aP * 1e9); p.z = p.w * 0.99999; gl_Position = p; vC = aC; gl_PointSize = max(1.0, uPx * aC.a); }`,
		head + NV + `in vec4 vC; out vec4 o; void main() { vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.15, length(d)); o = vec4(nightVision(vC.rgb * a), 1.0); }`),
		/* a body from afar: one quad, shaded as a lit sphere (or flat bright for a star) */
		sprite: prog(head + proj + `
in vec2 aP; uniform vec3 uOff; uniform float uRad; out vec2 vQ; out float vW;
void main() { vec3 c = uOff + (uR * aP.x + uU * aP.y) * uRad; vec4 p = project(c); gl_Position = p / p.w; vW = dot(uOff, uF); vQ = aP; }`,   /* (the quad faces the camera, all at one distance: divided through here, so huge far-off ones clip cleanly) */
		head + NV + `in vec2 vQ; in float vW; uniform vec3 uCol, uLv; uniform float uGlow, uMinA, uCity, uEm; uniform vec4 uAtmo, uCityS; out vec4 o;
void main() { float r = length(vQ); if (r > 1.0) discard; vec3 n = vec3(vQ.x, vQ.y, -sqrt(max(0.0, 1.0 - r * r)));
 float d = max(dot(n, uLv), 0.0); vec3 c = mix(uCol * (0.05 + 0.95 * d), uCol * (1.1 * uEm), uGlow);
 c += uAtmo.rgb * uAtmo.a * pow(r, 6.0) * (0.15 + 0.85 * smoothstep(-0.2, 0.4, d));
 float cmu = dot(n, uLv);   /* (0.9.2) its cities, as one faint glow; (Part 8) in their own colour (uCityS), a locked world's in its band */
 c += uCityS.rgb * (0.05 * uCity * (uCityS.a > 0.5 ? smoothstep(${BD.night[0].toFixed(3)}, ${BD.night[1].toFixed(3)}, cmu) * (1.0 - smoothstep(${BD.day[0].toFixed(3)}, ${BD.day[1].toFixed(3)}, cmu)) : smoothstep(0.08, -0.12, cmu)));
 o = vec4(nightVision(c), 1.0); gl_FragDepth = log2(1.0 + max(vW, 0.0)) / log2(1.0 + ${FAR.toExponential()}); }`),
		glow: prog(head + `in vec2 aP; uniform vec3 uC; uniform vec2 uS; out vec2 vQ; void main() { vQ = aP; gl_Position = vec4(uC.xy + aP * uS, 0.0, 1.0); }`,
		head + `in vec2 vQ; uniform vec3 uCol; uniform float uA; out vec4 o; void main() { float r = length(vQ); float a = uA * pow(max(0.0, 1.0 - r), 2.6); o = vec4(uCol * a, 1.0); }`),
		/* (0.9.4) a running light: a small bright core in a halo, at its own depth (a hull in front hides it) */
		lamp: prog(head + `in vec2 aP; uniform vec3 uC; uniform vec2 uS; out vec2 vQ; void main() { vQ = aP; gl_Position = vec4(uC.xy + aP * uS, 0.0, 1.0); }`,
		head + NV + `in vec2 vQ; uniform vec3 uCol; uniform float uA, uW; out vec4 o; void main() { float r = length(vQ); if (r > 1.0) discard; float a = uA * (pow(1.0 - r, 2.4) * 0.7 + smoothstep(0.5, 0.15, r)); o = vec4(nightVision(mix(uCol, vec3(1.0), smoothstep(0.2, 0.0, r) * 0.6) * a), 1.0); gl_FragDepth = log2(1.0 + max(uW, 0.0)) / log2(1.0 + ${FAR.toExponential()}); }`)
	};
	/* (0.9.11) the mesh shader in programs of its own: each effect (a world's cities, a power's livery, Precursor stone,
	   a Riftborn hull's veins) only in its own, so an ordinary hull's pixels run none of them. A software renderer
	   (SwiftShader: GitHub's runner, and machines without a usable GPU) may work every branch of one large shader
	   for every pixel, even a branch its uniform turns off.
	   (0.9.66, docs/plan-rifthelm-perf.md Part 3) a #define for each feature, and the versions compiled here, once, at
	   create(), each with its own uniform locations: nothing compiles mid-battle. A version is a set of bits, one for
	   each feature (skin, paint, livery, city lights, atmosphere, spotlight, fade; and Precursor stone, veins). */
	const FX = {skin: 1, paint: 2, liv: 4, city: 8, glow: 16, atmo: 32, spot: 64, fade: 128, prec: 256, vein: 512, rsh: 1024, cloud: 2048}, FX_ALL = 4095, FX_LAMPS = FX_ALL & ~FX.glow;   /* (rsh: Ultra worlds Part 5 item 5, a ringed world's shadows; cloud: Part 6, a world's clouds) */   /* (the glow is low power's city lights, the item's own mode, not a feature) */
	const FXD = [[1, 'F_SKIN'], [2, 'F_PAINT'], [4, 'F_LIV'], [8, 'F_CITY'], [16, 'F_CITY_GLOW'], [32, 'F_ATMO'], [64, 'F_SPOT'], [128, 'F_FADE'], [256, 'F_PREC'], [512, 'F_VEIN'], [1024, 'F_RSH'], [2048, 'F_CLOUD'], [4096, 'F_MAP']];   /* (F_MAP: in no version made at the start; mapProg, below) */
	/* the versions the games use: the plain one, each feature alone, the combinations the ships, worlds, stations,
	   rings and cloaked hulls make (with and without the spotlights), and all of them together. Any other combination
	   draws with the smallest version that has every one of its features (the extras stay off through their uniforms,
	   so the picture is the same). */
	const VERSIONS = (() => {
		const base = [0, FX.skin, FX.paint, FX.liv, FX.skin | FX.liv, FX.skin | FX.paint, FX.skin | FX.liv | FX.paint,
			FX.city, FX.city | FX.glow, FX.atmo, FX.city | FX.atmo, FX.city | FX.glow | FX.atmo,
			FX.prec, FX.skin | FX.prec, FX.vein, FX.skin | FX.vein, FX.skin | FX.liv | FX.vein, FX.skin | FX.liv | FX.paint | FX.vein],
			/* (a ringed world at Ultra: the world, with its air and its cities, and its rings) */
			rsh = [FX.rsh, FX.atmo | FX.rsh, FX.city | FX.atmo | FX.rsh, FX.fade | FX.rsh,
				/* (a world with clouds at Ultra: with its air, with and without cities and rings) */
				FX.atmo | FX.cloud, FX.city | FX.atmo | FX.cloud, FX.atmo | FX.cloud | FX.rsh, FX.city | FX.atmo | FX.cloud | FX.rsh],
			fade = [FX.fade, FX.skin | FX.fade, FX.skin | FX.paint | FX.fade, FX.skin | FX.liv | FX.fade, FX.skin | FX.liv | FX.paint | FX.fade,
				FX.skin | FX.liv | FX.vein | FX.fade, FX.skin | FX.liv | FX.paint | FX.vein | FX.fade];
		const set = new Set([FX_ALL, FX_LAMPS]);
		for (const v of base.concat(fade, rsh)) { set.add(v); set.add(v | FX.spot) }
		return [...set].sort((a, b) => a - b) })();
	/* the version drawn for any set of bits: itself when it is compiled, else the smallest compiled one that has them all */
	const COVER = new Int16Array(4096);
	for (let k = 0; k < 4096; k++) { let b = FX_ALL, n = 99; for (const v of VERSIONS) if ((v & k) === k) { let c = 0; for (let x = v; x; x &= x - 1) c++; if (c < n) { n = c; b = v } } COVER[k] = b }
	const variant = fx => { const defs = FXD.filter(([b]) => fx & b).map(([, n]) => '#define ' + n + '\n').join(''); return MESH.map(src => src.replace('#version 300 es\n', '#version 300 es\n' + defs)) };   /* (both shaders: 0.9.12's glow works at the vertices) */
	for (const v of VERSIONS) P[v] = prog(...variant(v));
	/* (Ultra worlds Part 5) a world drawn from its map: one version, with everything a world can have (the extras off through their
	   uniforms), made when the first map comes, so that a game without them starts as fast as before */
	const MAPV = 4096 | FX.city | FX.atmo | FX.spot | FX.rsh | FX.cloud;
	function mapProg() { if (P[MAPV]) return true; if (!MWI || P[MAPV] === null) return false; try { P[MAPV] = prog(...variant(MAPV)); U[MAPV] = {}; const n = gl.getProgramParameter(P[MAPV], gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(P[MAPV], i); U[MAPV][u.name] = gl.getUniformLocation(P[MAPV], u.name) } return true } catch (e) { P[MAPV] = null; if (typeof console != 'undefined') console.warn('Rifthelm: no mapped worlds: ' + e.message); return false } }
	/* the maps on the card, by world: t is mapworld.js prepare()'s. The one drawn longest ago goes when there are too many */
	const maps = new Map();
	const dropMap = id => { const m = maps.get(id); if (m) { gl.deleteTexture(m.tex); maps.delete(id) } };
	function setMap(id, t) {
		if (!mapProg()) return false;
		dropMap(id); while (maps.size >= MWI.M.kept) dropMap(maps.keys().next().value);
		const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tex);
		t.mips.forEach((a, k) => gl.texImage2D(gl.TEXTURE_2D, k, gl.RGBA16F, Math.max(1, t.w >> k), Math.max(1, t.h >> k), 0, gl.RGBA, gl.FLOAT, a));
		for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAX_LEVEL, t.mips.length - 1]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
		gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
		maps.set(id, {tex}); return true;
	}
	/* (0.9.69, Part 5) the plain mesh shader with each copy's offset, rotation, light, ambient and own light and
	   ambient colours in an instance buffer (aP..aT from the mesh at 0..3, iOff 4, the rotation's three columns 5..7,
	   iL 8, iAmb 9, iLC 10, iAC 11); only the plain version has instanced items (an item with any other version has
	   an extra the buffer does not carry) */
	const instOf = v => variant(v).map((src, i) => i ? src.replace('in vec3 vN; in vec4 vC; in float vW;', 'in vec3 vN; in vec4 vC; in float vW; flat in vec3 vL; flat in float vAmb; flat in vec3 vLC; flat in vec3 vAC;')
		.replace('uniform vec3 uL; uniform float uAmb; ', '').replace('uniform vec3 uLC, uAC;', '')
		.replace(/\buL\b/g, 'vL').replace(/\buAmb\b/g, 'vAmb').replace(/\buLC\b/g, 'vLC').replace(/\buAC\b/g, 'vAC')
		: src.replace('uniform vec3 uOff; uniform mat3 uRot;', 'in vec3 iOff; in vec3 iRx; in vec3 iRy; in vec3 iRz; in vec3 iL; in float iAmb; in vec3 iLC; in vec3 iAC; flat out vec3 vL; flat out float vAmb; flat out vec3 vLC; flat out vec3 vAC;')
		.replace('vec3 rX = uRot[0], rY = uRot[1], rZ = uRot[2];', 'vec3 rX = iRx, rY = iRy, rZ = iRz;')
		.replace('vec3 c = uOff + rX * aP.x', 'vec3 c = iOff + rX * aP.x')
		.replace('vObj = aP;', 'vObj = aP; vL = iL; vAmb = iAmb; vLC = iLC; vAC = iAC;'));
	/* (with Part 3) one instanced program for each version a pooled item can have: plain, skinned, and each with the
	   spotlights; drawn as 'i' + its version */
	const INST = [0, FX.skin, FX.spot, FX.skin | FX.spot];
	for (const v of INST) { const src = instOf(v); P['i' + v] = prog(src[0], src[1], [['aP', 0], ['aN', 1], ['aC', 2], ['aT', 3], ['iOff', 4], ['iRx', 5], ['iRy', 6], ['iRz', 7], ['iL', 8], ['iAmb', 9], ['iLC', 10], ['iAC', 11]]) }
	/* (0.9.69, Part 5) the running light's shader with each light's centre, size, colour, alpha and depth in one buffer */
	P.lampI = prog(head + `in vec2 aP; in vec2 iC; in vec2 iS; in vec4 iCol; in float iW; out vec2 vQ; flat out vec3 vCol; flat out float vA, vW;\nvoid main() { vQ = aP; vCol = iCol.rgb; vA = iCol.a; vW = iW; gl_Position = vec4(iC + aP * iS, 0.0, 1.0); }`,
		head + NV + `in vec2 vQ; flat in vec3 vCol; flat in float vA, vW; out vec4 o;\nvoid main() { float r = length(vQ); if (r > 1.0) discard; float a = vA * (pow(1.0 - r, 2.4) * 0.7 + smoothstep(0.5, 0.15, r)); o = vec4(nightVision(mix(vCol, vec3(1.0), smoothstep(0.2, 0.0, r) * 0.6) * a), 1.0); gl_FragDepth = log2(1.0 + max(vW, 0.0)) / log2(1.0 + ${FAR.toExponential()}); }`,
		[['aP', 0], ['iC', 1], ['iS', 2], ['iCol', 3], ['iW', 4]]);
	const MAW_GL = typeof window != 'undefined' && window.RiftMaw ? window.RiftMaw.webgl(gl, {prog, NV, FAR}) : null;   /* (M6.1: its programs are made the first time a hole is drawn) */
	const U = {}; for (const k in P) { U[k] = {}; const n = gl.getProgramParameter(P[k], gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(P[k], i); U[k][u.name] = gl.getUniformLocation(P[k], u.name) } }
	const meshes = {};
	/* a mesh's GPU memory goes when it's replaced or the system is left (before 0.1.2 every system's meshes were kept, about
	   10 MB of memory and 8 MB of graphics memory a jump) */
	const upInfo = {};
	const drop = id => { const o = meshes[id]; delete upInfo[id]; if (!o) return; gl.deleteVertexArray(o.vao); if (o.ivao) gl.deleteVertexArray(o.ivao); gl.deleteBuffer(o.buf); if (o.ibuf) gl.deleteBuffer(o.ibuf); delete meshes[id] };
	function clear() { for (const id of Object.keys(meshes)) drop(id); for (const id of [...maps.keys()]) dropMap(id) }
	/* (0.9.67, Part 4) the corners of a mesh's Float32 records (12 numbers: position, normal, colour, texture point),
	   merged when all 48 bytes match: first[i] is the unique corner corner i uses; returns the unique corner's count */
	function mergeCorners(buf, n) {
		const u = new Uint32Array(buf.buffer, buf.byteOffset, n * 12), first = new Uint32Array(n); let size = 16; while (size < n * 2) size <<= 1;
		const table = new Int32Array(size).fill(-1), vbuf = new Float32Array(n * 12), vu = new Uint32Array(vbuf.buffer); let un = 0;
		for (let i = 0; i < n; i++) {
			const o = i * 12; let h = 2166136261;
			for (let k = 0; k < 12; k++) h = Math.imul(h ^ u[o + k], 16777619);
			let s = h & (size - 1), j;
			while ((j = table[s]) >= 0) { const q = j * 12; let eq = true; for (let k = 0; k < 12; k++) if (u[o + k] !== u[q + k]) { eq = false; break } if (eq) break; s = (s + 1) & (size - 1) }
			if (j < 0) { table[s] = i; first[i] = un; vu.set(u.subarray(o, o + 12), un * 12); un++ } else first[i] = first[j];
		}
		return {unique: un, first, vbuf};
	}
	function upload(id, m) {
		drop(id);
		/* (Rifthelm 0.9.34) copied value by value (0.9.33 made three small arrays a vertex: a body or a world's ground took
		   tens of milliseconds); and the mesh's reach from its origin, for leaving it out when it's off the screen */
		const n = m.p.length / 3, buf = new Float32Array(n * 12), T = m.t, P = m.p, N = m.n, C = m.c; let r2 = 0;
		for (let i = 0, o = 0; i < n; i++, o += 12) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; buf[o] = x; buf[o + 1] = y; buf[o + 2] = z; buf[o + 3] = N[i * 3]; buf[o + 4] = N[i * 3 + 1]; buf[o + 5] = N[i * 3 + 2];
			buf[o + 6] = C[i * 4]; buf[o + 7] = C[i * 4 + 1]; buf[o + 8] = C[i * 4 + 2]; buf[o + 9] = C[i * 4 + 3]; buf[o + 10] = T ? T[i * 2] : -1; buf[o + 11] = T ? T[i * 2 + 1] : -1; const d = x * x + y * y + z * z; if (d > r2) r2 = d }
		/* (0.9.67, Part 4) repeated corners merged: indexed when at least 30% of the corners go */
		const mc = mergeCorners(buf, n), un = mc.unique, useIdx = indexing && n > 0 && n % 3 == 0 && (n - un) >= 0.3 * n;
		const data = useIdx ? mc.vbuf.subarray(0, un * 12) : buf;
		const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
		const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
		const loc = n2 => ({aP: 0, aN: 1, aC: 2, aT: 3})[n2];   /* (0.9.11: the same places in every mesh program) */
		gl.enableVertexAttribArray(loc('aP')); gl.vertexAttribPointer(loc('aP'), 3, gl.FLOAT, false, 48, 0);
		gl.enableVertexAttribArray(loc('aN')); gl.vertexAttribPointer(loc('aN'), 3, gl.FLOAT, false, 48, 12);
		gl.enableVertexAttribArray(loc('aC')); gl.vertexAttribPointer(loc('aC'), 4, gl.FLOAT, false, 48, 24);
		gl.enableVertexAttribArray(loc('aT')); gl.vertexAttribPointer(loc('aT'), 2, gl.FLOAT, false, 48, 40);
		let ibuf = null, itype = 0;
		if (useIdx) {
			itype = un < 65536 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT;
			const ia = itype == gl.UNSIGNED_SHORT ? new Uint16Array(n) : new Uint32Array(n);
			for (let i = 0; i < n; i++) ia[i] = mc.first[i];
			ibuf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ia, gl.STATIC_DRAW);
		}
		gl.bindVertexArray(null);
		meshes[id] = {vao, buf: b, ibuf, n, type: itype, r: Math.sqrt(r2)};
		upInfo[id] = {corners: n, unique: un, uploaded: useIdx ? un : n, indexed: useIdx, width: useIdx ? (un < 65536 ? 16 : 32) : 0};
	}
	/* (0.7.7) the skins: one 2048 x 2048 atlas a layer (skins/*.webp), in a texture array; an item's skin is its layer */
	let skinTex = null, skinN = 0;
	function setSkins(images) {
		if (!images || !images.length) return;
		const S = images[0].width || 2048;
		if (skinTex) gl.deleteTexture(skinTex);
		skinTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, skinTex);
		gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGB8, S, S, images.length, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
		images.forEach((im, k) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, S, S, 1, gl.RGB, gl.UNSIGNED_BYTE, im));
		gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
		gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAX_LEVEL, 6);
		skinN = images.length;
	}
	/* (0.9.60) the paints: one sheet a layer (paints/*.js, in paintlist.js's order), with their transparency (the
	   insignia's); a painted item's paint is its layer (item.paint), its stern's band item.paintB. Until they come, a
	   sheet of nothing stands in, so the shader always has a texture to read (and a painted item draws as unpainted) */
	let paintTex = null, paintN = 0;
	const noPaint = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, noPaint);
	gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, 1, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.activeTexture(gl.TEXTURE0);
	function setPaints(images) {
		if (!images || !images.length) return;
		const S = images[0].width || 512;
		if (paintTex) gl.deleteTexture(paintTex);
		paintTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, paintTex);
		gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, S, S, images.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
		images.forEach((im, k) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, S, S, 1, gl.RGBA, gl.UNSIGNED_BYTE, im));
		gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
		gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAX_LEVEL, 5); gl.activeTexture(gl.TEXTURE0);
		paintN = images.length;
	}
	let sky = null;
	function setSky(arr) {   /* [dx, dy, dz, r, g, b, size] per star */
		if (sky) { gl.deleteVertexArray(sky.vao); gl.deleteBuffer(sky.buf) }
		const n = arr.length / 7, buf = new Float32Array(n * 7); buf.set(arr);
		const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
		const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
		const lp = gl.getAttribLocation(P.pts, 'aP'), lc = gl.getAttribLocation(P.pts, 'aC');
		gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 3, gl.FLOAT, false, 28, 0);
		gl.enableVertexAttribArray(lc); gl.vertexAttribPointer(lc, 4, gl.FLOAT, false, 28, 12);
		gl.bindVertexArray(null); sky = {vao, buf: b, n};
	}
	let nearP = NEAR;   /* (Flashpoint 0.10.0: this frame's near plane) */
	const quadFor = pg => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW); const l = gl.getAttribLocation(pg, 'aP'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); return vao };
	const quad = quadFor(P.glow), squad = quadFor(P.sprite), lquad = quadFor(P.lamp);
	/* (0.9.69, Part 5) the buffers the repeated copies go in: one for mesh instances (offset, rotation, light,
	   ambient, own light and ambient colours: 22 floats each) and one for the running lights (centre, size, colour,
	   alpha, depth: 9 each) */
	const instBuf = gl.createBuffer(), lampBuf = gl.createBuffer();
	let instData = new Float32Array(1024), lampData = new Float32Array(1024), lampVaoI = null;
	function instancedVao(m) {
		if (m.ivao) return m.ivao;
		const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
		gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 48, 0);
		gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 48, 12);
		gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 48, 24);
		gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 48, 40);
		if (m.ibuf) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibuf);   /* (Part 4: an indexed mesh's copies drawn from its indices) */
		gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
		for (const [l, n, o] of [[4, 3, 0], [5, 3, 12], [6, 3, 24], [7, 3, 36], [8, 3, 48], [9, 1, 60], [10, 3, 64], [11, 3, 76]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 88, o); gl.vertexAttribDivisor(l, 1) }
		gl.bindVertexArray(null); return (m.ivao = v);
	}
	function lampVao() {
		if (lampVaoI) return lampVaoI;
		const v = gl.createVertexArray(); gl.bindVertexArray(v);
		const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
		gl.bindBuffer(gl.ARRAY_BUFFER, lampBuf);
		for (const [l, n, o] of [[1, 2, 0], [2, 2, 8], [3, 4, 16], [4, 1, 32]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, o); gl.vertexAttribDivisor(l, 1) }
		gl.bindVertexArray(null); return (lampVaoI = v);
	}
	function camUniforms(p, B, K) { gl.uniform1f(U[p].uNear, nearP); gl.uniform3fv(U[p].uR, B.r); gl.uniform3fv(U[p].uU, B.u); gl.uniform3fv(U[p].uF, B.f); gl.uniform2fv(U[p].uK, K) }
	/* ---------- Ultra (docs/plan-rifthelm-ultra-worlds.md Part 7) ----------
	   F.post, set only at the Ultra quality: the scene is drawn into a frame of its own (in half floats with post.hdr: what
	   gives light of its own is drawn uEm times as bright, and the whole range is brought down to the screen's at the end),
	   and brought to the canvas through these passes, each left out when its switch is off:
	   - bloom: what is brighter than the threshold, halved four times over and added back up, each size blurred;
	   - light shafts: that same bright part smeared towards the star (post.sun), shown as far as the star stands at a limb:
	     some of the ring of sky round it lit and some of it covered;
	   - a lens flare on the star, as far as its disc is uncovered: a streak, a ring and ghosts along the line through the
	     middle of the picture; post.flicker lets it shimmer;
	   - colour grading, a slight vignette, film grain (post.grain; it moves with post.t).
	   How much of the star shows is read from the finished frame itself (at the vertices of the pass: a few points on its disc
	   and round it), so a world, a station, a hull or a hill hides it alike.
	   F.nebula (0 to 1): the sky's nebula, drawn before the stars from a cube baked once for the place (setNebula). */
	const floatExt = gl.getExtension('EXT_color_buffer_float'); let floatOK = !!floatExt;
	const TRI = `#version 300 es
out vec2 vUv; void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
	/* the same triangle, with how much of the star shows (x: its disc, 0 to 1) and how far it stands at a limb (y) */
	const TRI_SUN = `#version 300 es
precision highp float; uniform sampler2D uT; uniform vec4 uSun; uniform float uAsp; out vec2 vUv; flat out vec2 vVis;
float lumAt(vec2 q) { return dot(textureLod(uT, q, 0.0).rgb, vec3(0.3, 0.59, 0.11)); }
bool outside(vec2 q) { return q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0; }
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); vVis = vec2(0.0);
 if (uSun.w > 0.5) { float r = max(uSun.z, 0.004), v = 0.0, w = 0.0;
  for (int i = 0; i < 12; i++) { float a = 0.5236 * float(i) + 0.3, k = (i & 1) == 0 ? 0.4 : 0.8; vec2 q = uSun.xy + vec2(cos(a) / uAsp, sin(a)) * (r * k); if (outside(q)) v += 1.0; else v += step(0.45, lumAt(q)); }
  /* (the ring: inside the star's corona, which is 3.5 of its radii wide and never under 0.025 of the picture's height. The corona
     there is far brighter than a world's night side, its city lights and all) */
  float R = max(3.5 * r, 0.025);
  for (int i = 0; i < 16; i++) { float a = 0.3927 * float(i), k = (i & 1) == 0 ? 0.35 : 0.5; vec2 q = uSun.xy + vec2(cos(a) / uAsp, sin(a)) * (R * k); if (outside(q)) w += 1.0; else w += step(0.1, lumAt(q)); }
  v /= 12.0; w /= 16.0; float edge = max(abs(uSun.x * 2.0 - 1.0), abs(uSun.y * 2.0 - 1.0)), on = 1.0 - smoothstep(1.0, 1.3, edge);
  vVis = vec2(v * on, 4.0 * w * (1.0 - w) * on); } }`;
	const locs = p => { const o = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(p, i); o[u.name] = gl.getUniformLocation(p, u.name) } return o };
	let PP = null, triVao = null, chain = null;
	function postProgs() {
		if (PP) return PP;
		const mk = (vs, fs) => { const p = prog(vs, fs, []); return {p, u: locs(p)} }, hp = '#version 300 es\nprecision highp float;\n';
		triVao = gl.createVertexArray();
		return (PP = {
			/* what is brighter than uK.x (eased in over uK.y below it), from four points (a frame half the size) */
			bright: mk(TRI, hp + `uniform sampler2D uT; uniform vec2 uPx, uK; in vec2 vUv; out vec4 o;
void main() { vec3 c = 0.25 * (texture(uT, vUv + uPx * vec2(-1.0, -1.0)).rgb + texture(uT, vUv + uPx * vec2(1.0, -1.0)).rgb + texture(uT, vUv + uPx * vec2(-1.0, 1.0)).rgb + texture(uT, vUv + uPx).rgb);
 c = min(c, vec3(16.0)); float l = max(c.r, max(c.g, c.b)), k = clamp(l - uK.x + uK.y, 0.0, 2.0 * uK.y), soft = k * k / (4.0 * uK.y + 1e-4);
 o = vec4(c * (max(soft, l - uK.x) / max(l, 1e-4)), 1.0); }`),
			/* halved: the middle and four corners */
			down: mk(TRI, hp + `uniform sampler2D uT; uniform vec2 uPx; in vec2 vUv; out vec4 o;
void main() { o = vec4((texture(uT, vUv).rgb * 4.0 + texture(uT, vUv + uPx * vec2(-1.0, -1.0)).rgb + texture(uT, vUv + uPx * vec2(1.0, -1.0)).rgb + texture(uT, vUv + uPx * vec2(-1.0, 1.0)).rgb + texture(uT, vUv + uPx).rgb) / 8.0, 1.0); }`),
			/* and added back to the size above, softly */
			up: mk(TRI, hp + `uniform sampler2D uT; uniform vec2 uPx; uniform float uA; in vec2 vUv; out vec4 o;
void main() { o = vec4(uA * 0.25 * (texture(uT, vUv + uPx * vec2(-0.5, -0.5)).rgb + texture(uT, vUv + uPx * vec2(0.5, -0.5)).rgb + texture(uT, vUv + uPx * vec2(-0.5, 0.5)).rgb + texture(uT, vUv + uPx * 0.5).rgb), 1.0); }`),
			shafts: mk(TRI_SUN, hp + `uniform sampler2D uB; uniform vec4 uSun; in vec2 vUv; flat in vec2 vVis; out vec4 o;
void main() { vec3 acc = vec3(0.0); vec2 dir = uSun.xy - vUv; float wgt = 1.0, j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
 for (int i = 0; i < 24; i++) { acc += texture(uB, vUv + dir * ((float(i) + j) / 24.0)).rgb * wgt; wgt *= 0.93; }
 o = vec4(acc * (vVis.y / 24.0), 1.0); }`),
			/* the frame, with everything over it, brought to the screen (uOn: wide range, bloom, flare, shafts; uOn2: grading, vignette, grain, flicker) */
			comp: mk(TRI_SUN, hp + `uniform sampler2D uT, uB, uS; uniform vec4 uSun, uOn, uOn2; uniform vec3 uSunCol; uniform float uAsp, uTime; in vec2 vUv; flat in vec2 vVis; out vec4 o;
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 ghost(vec2 p, vec2 s, float k, float size, vec3 col) { return col * smoothstep(size, size * 0.55, length(p - s * k)); }
void main() { vec3 c = texture(uT, vUv).rgb;
 c += texture(uB, vUv).rgb * uOn.y + texture(uS, vUv).rgb * uOn.w;
 float fl = vVis.x * uOn.z * (1.0 + uOn2.w * (0.05 * sin(uTime * 11.0) + 0.04 * sin(uTime * 23.7 + 1.3)));
 if (fl > 0.0) { vec2 p = (vUv - 0.5) * vec2(uAsp, 1.0), s = (uSun.xy - 0.5) * vec2(uAsp, 1.0), d = p - s; float dist = length(d);
  vec3 f = uSunCol * (0.2 * exp(-abs(d.y) * 110.0) * exp(-abs(d.x) * 2.4) + 0.045 * smoothstep(0.035, 0.0, abs(dist - 0.27)) + 0.1 * exp(-dist * 9.0));
  f += ghost(p, s, -0.42, 0.06, vec3(0.2, 0.32, 0.5) * 0.14) + ghost(p, s, -0.95, 0.12, vec3(0.16, 0.42, 0.3) * 0.1) + ghost(p, s, -1.5, 0.045, vec3(0.5, 0.28, 0.18) * 0.16)
   + ghost(p, s, 0.38, 0.028, vec3(0.4, 0.4, 0.55) * 0.16) + ghost(p, s, -0.2, 0.018, vec3(0.5, 0.45, 0.3) * 0.2);
  c += f * fl; }
 /* the wide range brought down: as it is up to 0.6, the rest eased into what is left (a light far past white goes white) */
 if (uOn.x > 0.5) { vec3 h = max(c - 0.6, 0.0); c = min(c, vec3(0.6)) + 0.4 * (1.0 - exp(-h / 0.4)); }
 c = clamp(c, 0.0, 1.0);
 if (uOn2.x > 0.5) { float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.1); c = mix(c, c * c * (3.0 - 2.0 * c), 0.2);
  c *= mix(vec3(0.95, 1.0, 1.07), vec3(1.05, 1.0, 0.95), smoothstep(0.0, 0.7, l)); }
 if (uOn2.y > 0.5) { c *= 1.0 - 0.24 * smoothstep(0.42, 1.0, length((vUv - 0.5) * 1.55)); }
 if (uOn2.z > 0.5) { float l = dot(c, vec3(0.3, 0.59, 0.11)); c += (h21(gl_FragCoord.xy + fract(uTime * 7.31) * vec2(131.0, 271.0)) - 0.5) * 0.05 * (0.3 + 0.7 * smoothstep(0.0, 0.5, l)) * (1.0 - 0.5 * l); }
 c += (h21(gl_FragCoord.xy * 1.7 + 19.0) - 0.5) / 255.0;   /* (so the sky's faint slopes do not show as steps) */
 o = vec4(clamp(c, 0.0, 1.0), 1.0); }`)});
	}
	/* the bloom's frames: a half, a quarter, an eighth and a sixteenth of the picture, and the shafts' (a quarter) */
	function bloomChain(w, h, fl) {
		if (chain && chain.w == w && chain.h == h && chain.float == fl) return chain;
		if (chain) for (const t of chain.all) { gl.deleteFramebuffer(t.fb); gl.deleteTexture(t.tex) }
		const mk = (tw, th) => { const t = {w: Math.max(1, tw), h: Math.max(1, th), fb: gl.createFramebuffer(), tex: gl.createTexture()};
			gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texImage2D(gl.TEXTURE_2D, 0, fl ? gl.RGBA16F : gl.RGBA8, t.w, t.h, 0, gl.RGBA, fl ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
			for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
			gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0); return t };
		const B = [1, 2, 3, 4].map(i => mk(w >> i, h >> i)), S = mk(w >> 2, h >> 2);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null);
		return (chain = {w, h, float: fl, B, S, all: B.concat([S])});
	}
	function postPass(O, W, H, F, B, K) {
		const X = postProgs(), po = F.post, C = bloomChain(O.w, O.h, O.float), hdr = !!po.hdr && O.float;
		if (O.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, O.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, O.fb); gl.blitFramebuffer(0, 0, O.w, O.h, 0, 0, O.w, O.h, gl.COLOR_BUFFER_BIT, gl.NEAREST) }
		gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(triVao); gl.activeTexture(gl.TEXTURE1);
		/* where the star is in the picture: [x, y (0 to 1), its radius as a share of the picture's height, whether it is ahead] */
		let sun = [0, 0, 0, 0], sc = [1, 1, 1];
		if (po.sun) { const d = [po.sun.pos[0] - F.cam.p[0], po.sun.pos[1] - F.cam.p[1], po.sun.pos[2] - F.cam.p[2]], z = dot(d, B.f);
			if (z > 0) { sun = [0.5 + 0.5 * dot(d, B.r) * K[0] / z, 0.5 + 0.5 * dot(d, B.u) * K[1] / z, 0.5 * po.sun.radius / z * K[1], 1]; sc = po.sun.col || sc } }
		const draw = (pg, to, tex, tw, th) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null); gl.viewport(0, 0, to ? to.w : W, to ? to.h : H); gl.useProgram(pg.p); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(pg.u.uT || pg.u.uB, 1); if (pg.u.uPx) gl.uniform2f(pg.u.uPx, 1 / tw, 1 / th) };
		const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
		const bloom = !!po.bloom, shafts = !!po.shafts && sun[3] > 0;
		if (bloom || shafts) {
			draw(X.bright, C.B[0], O.tex, O.w, O.h); gl.uniform2f(X.bright.u.uK, hdr ? 1.0 : 0.82, hdr ? 0.5 : 0.12); tri();
			for (let i = 0; i < 3; i++) { draw(X.down, C.B[i + 1], C.B[i].tex, C.B[i].w, C.B[i].h); tri() }
		}
		if (shafts) {
			gl.bindFramebuffer(gl.FRAMEBUFFER, C.S.fb); gl.viewport(0, 0, C.S.w, C.S.h); gl.useProgram(X.shafts.p);
			gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, O.tex); gl.uniform1i(X.shafts.u.uT, 3); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, C.B[1].tex); gl.uniform1i(X.shafts.u.uB, 1);
			gl.uniform4fv(X.shafts.u.uSun, sun); gl.uniform1f(X.shafts.u.uAsp, W / H); tri();
		}
		if (bloom) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
			for (let i = 3; i > 0; i--) { draw(X.up, C.B[i - 1], C.B[i].tex, C.B[i].w, C.B[i].h); gl.uniform1f(X.up.u.uA, 0.85); tri() }
			gl.disable(gl.BLEND) }
		const c = X.comp; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(c.p);
		gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, O.tex); gl.uniform1i(c.u.uT, 3);
		gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, shafts ? C.S.tex : O.tex); gl.uniform1i(c.u.uS, 4);
		gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bloom ? C.B[0].tex : O.tex); gl.uniform1i(c.u.uB, 1);
		gl.uniform4fv(c.u.uSun, sun); gl.uniform3fv(c.u.uSunCol, sc); gl.uniform1f(c.u.uAsp, W / H); gl.uniform1f(c.u.uTime, (po.t || 0) % 1000);
		gl.uniform4f(c.u.uOn, hdr ? 1 : 0, bloom ? (hdr ? 0.55 : 0.5) : 0, po.flare && sun[3] > 0 ? 1 : 0, shafts ? 1.9 : 0); gl.uniform4f(c.u.uOn2, po.grade ? 1 : 0, po.vignette ? 1 : 0, po.grain ? 1 : 0, po.flicker ? 1 : 0);
		tri();
		gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.enable(gl.DEPTH_TEST);
		stats.post = {float: O.float, hdr, bloom, shafts, flare: !!po.flare && sun[3] > 0, grade: !!po.grade, vignette: !!po.vignette, grain: !!po.grain, flicker: !!po.flicker, sun: sun.slice()};
	}
	/* (Part 7 item 3) the nebula: a band of lit gas and dark dust along the galaxy's flattened plane (across z), thicker
	   towards its centre (N.core), in two colours, with the centre's own warm light; made from noise in the direction
	   looked along and from N alone, so the same place has the same sky. Baked into a cube when first drawn (six pictures
	   NEB.cube across), and drawn from it before the stars. N: ultra.js nebula() */
	let neb = null, nebP = null;
	function setNebula(N) { if (neb && neb.tex) { gl.deleteTexture(neb.tex) } neb = N ? {N, tex: null} : null }
	function nebulaTex() {
		if (!neb) return null; if (neb.tex) return neb.tex;
		if (!nebP) { triVao = triVao || gl.createVertexArray(); const hp = '#version 300 es\nprecision highp float;\n', mk = (vs, fs) => { const p = prog(vs, fs, []); return {p, u: locs(p)} };
			nebP = {bake: mk(TRI, hp + CITY_NOISE + `uniform int uFace; uniform vec3 uCore, uA, uB; uniform vec4 uP; in vec2 vUv; out vec4 o;
float fbm(vec3 p, uint s) { float a = 0.5, v = 0.0; for (int i = 0; i < 5; i++) { v += a * cNoise(p, s + uint(i) * 13u); p = p * 2.03 + 11.7; a *= 0.5; } return v; }
void main() { float s = vUv.x * 2.0 - 1.0, t = vUv.y * 2.0 - 1.0;
 vec3 d = normalize(uFace == 0 ? vec3(1.0, -t, -s) : uFace == 1 ? vec3(-1.0, -t, s) : uFace == 2 ? vec3(s, 1.0, t) : uFace == 3 ? vec3(s, -1.0, -t) : uFace == 4 ? vec3(s, -t, 1.0) : vec3(-s, -t, -1.0));
 uint sd = uint(uP.w); vec3 q = d * 2.2 + 40.0; float warp = fbm(q, sd) - 0.48, lat = d.z + 0.24 * warp, band = exp(-lat * lat / (uP.z * uP.z));
 float clouds = smoothstep(0.34, 0.72, fbm(q * 1.9 + warp * 1.5, sd + 101u)), dust = smoothstep(0.44, 0.6, fbm(q * 2.7 + 5.0, sd + 211u)) * exp(-lat * lat / 0.05);
 float to = dot(d, uCore), w = (1.0 - uP.y) + uP.y * (0.5 + 0.5 * to) * (0.5 + 0.5 * to);
 vec3 col = mix(uA, uB, smoothstep(0.38, 0.62, fbm(q * 0.9 + 21.0, sd + 307u)));
 vec3 c = col * (band * (0.1 + 0.9 * clouds) * w * (1.0 - 0.8 * dust) * 0.42 * uP.x);
 c += vec3(1.0, 0.82, 0.6) * (0.06 * uP.x * pow(max(to, 0.0), 6.0) * band) + vec3(0.85, 0.88, 1.0) * (0.022 * uP.x * band * w * (1.0 - 0.6 * dust));
 o = vec4(c, 1.0); }`),
				sky: mk(`#version 300 es
uniform vec3 uR, uU, uF; uniform vec2 uK; out vec3 vD; void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0; vD = uF + uR * (p.x / uK.x) + uU * (p.y / uK.y); gl_Position = vec4(p, 0.0, 1.0); }`,
				hp + NV + `uniform samplerCube uC; uniform float uA; in vec3 vD; out vec4 o; void main() { o = vec4(nightVision(texture(uC, normalize(vD)).rgb * uA), 1.0); }`)} }
		const N = neb.N, S = (typeof window != 'undefined' && window.RiftUltra ? window.RiftUltra.NEB.cube : 512), tex = gl.createTexture(), fb = gl.createFramebuffer(), fl = floatOK;
		gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_CUBE_MAP, tex);
		for (let i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, fl ? gl.RGBA16F : gl.RGBA8, S, S, 0, gl.RGBA, fl ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
		for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_CUBE_MAP, k, v);
		const b = nebP.bake; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, S, S); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(b.p); gl.bindVertexArray(triVao);
		gl.uniform3fv(b.u.uCore, N.core); gl.uniform3fv(b.u.uA, N.a); gl.uniform3fv(b.u.uB, N.b); gl.uniform4f(b.u.uP, N.strength, N.gather, N.width, N.seed);
		for (let i = 0; i < 6; i++) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, tex, 0); gl.uniform1i(b.u.uFace, i); gl.drawArrays(gl.TRIANGLES, 0, 3) }
		gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); gl.enable(gl.DEPTH_TEST);
		return (neb.tex = tex);
	}
	/* (Flashpoint 0.19.2, the owner's report of 2026-12-19: a battle soft even at 100% resolution) F.scale: the scene drawn at
	   that share of the canvas (under 1 for speed, over 1 to draw more than the screen shows) in a frame of its own (multisampled
	   as the canvas is), then brought to the canvas's own size through a contrast-adaptive sharpening pass (F.sharpen, 0 to 1):
	   where the browser stretched a small canvas, softly, the battle is now at the screen's own pixels, its edges kept. Without
	   F.scale or F.sharpen, as before, straight onto the canvas */
	let ofs = null, up = null, upVao = null;
	/* (Ultra worlds Part 7) fl: the frame kept in half floats, so that light brighter than the screen's white is kept through the
	   frame (the browser must be able to draw into such a frame: where it cannot, an ordinary one, and no wide range) */
	const freeOfs = () => { if (!ofs) return; gl.deleteFramebuffer(ofs.fb); gl.deleteTexture(ofs.tex); if (ofs.depth) gl.deleteRenderbuffer(ofs.depth); if (ofs.ms) { gl.deleteFramebuffer(ofs.ms); gl.deleteRenderbuffer(ofs.msC); gl.deleteRenderbuffer(ofs.msD) } ofs = null };
	function offscreen(w, h, fl) {
		fl = !!fl && floatOK;
		if (ofs && ofs.w == w && ofs.h == h && ofs.float == fl) return ofs;
		freeOfs();
		const o = {w, h, float: fl, fb: gl.createFramebuffer(), tex: gl.createTexture()}, at = gl.getContextAttributes(), n = at && at.antialias ? Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0) : 0, RGBA8 = fl ? gl.RGBA16F : gl.RGBA8;
		gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.texImage2D(gl.TEXTURE_2D, 0, RGBA8, w, h, 0, gl.RGBA, fl ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
		for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
		gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.tex, 0);
		const rb = (fmt, samples) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); if (samples) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, fmt, w, h); return r };
		if (n > 1) { o.ms = gl.createFramebuffer(); o.msC = rb(RGBA8, n); o.msD = rb(gl.DEPTH_COMPONENT24, n); gl.bindFramebuffer(gl.FRAMEBUFFER, o.ms);
			gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, o.msC); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.msD) }
		else { o.depth = rb(gl.DEPTH_COMPONENT24, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.depth) }
		/* (Part 8) the plain frame's own depth when multisampled, made only when F.debugOff.msaa draws straight into it */
		o.plainDepth = () => { if (!o.depth) { o.depth = rb(gl.DEPTH_COMPONENT24, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.depth) } };
		ofs = o;
		if (fl) { let whole = gl.checkFramebufferStatus(gl.FRAMEBUFFER) == gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); whole = whole && gl.checkFramebufferStatus(gl.FRAMEBUFFER) == gl.FRAMEBUFFER_COMPLETE;
			if (!whole) { floatOK = false; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null); freeOfs(); return offscreen(w, h, false) } }
		gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null); return o }
	/* the pass: AMD's contrast-adaptive sharpening, its small form (a pixel's four neighbours; the sharpening eased where the
	   contrast is already high, so edges don't ring); a picture drawn larger than the canvas is sampled at four points */
	function toCanvas(o, W, H, k, noMs) {
		if (!up) { up = prog(`#version 300 es
out vec2 vUv; void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`, `#version 300 es
precision mediump float; uniform sampler2D uT; uniform vec2 uPx; uniform float uS, uBig; in vec2 vUv; out vec4 o;
vec3 at(vec2 q) { if (uBig > 0.5) { vec2 d = uPx * 0.25; return 0.25 * (texture(uT, q + vec2(-d.x, -d.y)).rgb + texture(uT, q + vec2(d.x, -d.y)).rgb + texture(uT, q + vec2(-d.x, d.y)).rgb + texture(uT, q + vec2(d.x, d.y)).rgb); } return texture(uT, q).rgb; }
void main() { vec3 c = at(vUv), n = at(vUv + vec2(0.0, uPx.y)), s = at(vUv - vec2(0.0, uPx.y)), e = at(vUv + vec2(uPx.x, 0.0)), w = at(vUv - vec2(uPx.x, 0.0));
 vec3 mn = min(c, min(min(n, s), min(e, w))), mx = max(c, max(max(n, s), max(e, w)));
 vec3 amp = sqrt(clamp(min(mn, 1.0 - mx) / max(mx, vec3(1e-4)), 0.0, 1.0)), wt = -amp / mix(8.0, 5.0, uS);
 vec3 r = uS > 0.0 ? (c + (n + s + e + w) * wt) / (1.0 + 4.0 * wt) : c; o = vec4(clamp(r, 0.0, 1.0), 1.0); }`); upVao = gl.createVertexArray() }
		if (o.ms && !noMs) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, o.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, o.fb); gl.blitFramebuffer(0, 0, o.w, o.h, 0, 0, o.w, o.h, gl.COLOR_BUFFER_BIT, gl.NEAREST) }
		gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(up);
		gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.uniform1i(gl.getUniformLocation(up, 'uT'), 1);
		const big = o.w > W * 1.1; gl.uniform2f(gl.getUniformLocation(up, 'uPx'), big ? 1 / W : 1 / o.w, big ? 1 / H : 1 / o.h); gl.uniform1f(gl.getUniformLocation(up, 'uS'), k); gl.uniform1f(gl.getUniformLocation(up, 'uBig'), big ? 1 : 0);
		gl.bindVertexArray(upVao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.enable(gl.DEPTH_TEST) }
	function frame(F) {
		const W0 = cv.width, H0 = cv.height, sc = F.scale > 0 ? F.scale : 1, post = F.post || null, O = post ? offscreen(W0, H0, !!post.hdr) : sc != 1 || F.sharpen > 0 ? offscreen(Math.max(1, Math.round(W0 * sc)), Math.max(1, Math.round(H0 * sc))) : null;
		/* (Ultra) em: how many times as bright what gives light of its own is drawn, in a frame that keeps it */
		const em = post && post.hdr && O.float ? 2 : 1; stats.post = null;
		/* (docs/plan-rifthelm-perf.md Part 8) F.debugOff, for the tests and the measuring only: each piece of the frame left out
		   in turn (clear, sky, glows, sprites, solids, faded, lamps; upscale, the sharpening pass to the canvas; msaa, the
		   multisampled frame and its resolve, where the scene is drawn in a frame of its own), to find what the frame's time
		   goes to. They change the picture, so no game sets them. */
		const OFF = F.debugOff || {};
		const nebT = F.nebula > 0 && !OFF.sky ? nebulaTex() : null;   /* (baked here, before the frame is bound, the first time) */
		const w = O ? O.w : W0, h = O ? O.h : H0; if (O && OFF.msaa && O.ms) O.plainDepth(); if (O) gl.bindFramebuffer(gl.FRAMEBUFFER, OFF.msaa ? O.fb : O.ms || O.fb); gl.viewport(0, 0, w, h);
		gl.clearColor(0.004, 0.006, 0.012, 1); gl.clearDepth(1); if (!OFF.clear) gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		const B = basis(F.cam.q), fy = 1 / Math.tan((F.fov || 70) * Math.PI / 360), K = [fy * h / w, fy]; nearP = F.near || NEAR;
		/* the sky: stars at infinity */
		gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
		const nv = F.nightVision || 0;
		if (nebT) { const s2 = nebP.sky; gl.useProgram(s2.p); gl.uniform3fv(s2.u.uR, B.r); gl.uniform3fv(s2.u.uU, B.u); gl.uniform3fv(s2.u.uF, B.f); gl.uniform2fv(s2.u.uK, K); gl.uniform1f(s2.u.uNV, nv); gl.uniform1f(s2.u.uA, Math.min(1, F.nebula));
			gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_CUBE_MAP, nebT); gl.uniform1i(s2.u.uC, 3); gl.bindVertexArray(triVao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_CUBE_MAP, null); gl.activeTexture(gl.TEXTURE0) }
		if (sky && !OFF.sky) { gl.useProgram(P.pts); camUniforms('pts', B, K); gl.uniform1f(U.pts.uNV, nv); gl.uniform1f(U.pts.uPx, Math.max(1, h / 900)); gl.bindVertexArray(sky.vao); gl.drawArrays(gl.POINTS, 0, sky.n) }
		/* glows (stars' coronae), behind the solid things */
		gl.useProgram(P.glow); gl.bindVertexArray(quad);
		for (const g of OFF.glows ? [] : F.glows || []) {
			const d = [g.pos[0] - F.cam.p[0], g.pos[1] - F.cam.p[1], g.pos[2] - F.cam.p[2]], z = dot(d, B.f); if (z <= 0) continue;
			const sx = dot(d, B.r) * K[0] / z, sy = dot(d, B.u) * K[1] / z, s = Math.max(g.min || 0.03, g.radius / z * K[1] * (g.scale || 6));
			gl.uniform3f(U.glow.uC, sx, sy, 0); gl.uniform2f(U.glow.uS, s * h / w, s); gl.uniform3fv(U.glow.uCol, g.col); gl.uniform1f(U.glow.uA, (g.alpha || 1) * em);
			gl.drawArrays(gl.TRIANGLES, 0, 6);
		}
		gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.CULL_FACE);
		/* (M6.1, docs/plan-rifthelm-core.md) F.hole: a black hole drawn right (maw.js: its shadow, photon ring and turning
		   disc; with F.hole.lens the sky drawn so far bent round it), over the sky and the glows and under everything else */
		if (F.hole && MAW_GL && !OFF.hole) MAW_GL.draw(F, B, K, w, h, {fb: O ? (OFF.msaa ? O.fb : O.ms || O.fb) : null, ms: !!(O && O.ms && !OFF.msaa), float: !!(O && O.float)});
		/* bodies from afar, as sprites */
		gl.useProgram(P.sprite); camUniforms('sprite', B, K); gl.uniform1f(U.sprite.uNV, nv); gl.uniform1f(U.sprite.uEm, em); gl.bindVertexArray(squad);
		for (const it of F.items) {
			if (!it.sprite || OFF.sprites) continue;
			const off = [it.pos[0] - F.cam.p[0], it.pos[1] - F.cam.p[1], it.pos[2] - F.cam.p[2]], z = dot(off, B.f); if (z <= 0) continue;
			/* never smaller than a pixel and a half */
			const rad = Math.max(it.sprite.radius, 1.5 * z / (K[1] * h / 2)), L = it.light || [0, 0, 1];
			gl.uniform3f(U.sprite.uOff, off[0], off[1], off[2]); gl.uniform1f(U.sprite.uRad, rad); gl.uniform3fv(U.sprite.uCol, it.sprite.col);
			gl.uniform3f(U.sprite.uLv, dot(L, B.r), dot(L, B.u), dot(L, B.f)); gl.uniform1f(U.sprite.uGlow, it.sprite.glow ? 1 : 0);
			gl.uniform4fv(U.sprite.uAtmo, it.atmo || [0, 0, 0, 0]); gl.uniform1f(U.sprite.uCity, it.city ? it.city[0] : 0);
			{ const cc = it.cityC, a = cc && cc.avg || AMBER; gl.uniform4f(U.sprite.uCityS, a[0], a[1], a[2], cc && cc.locked ? 1 : 0) }
			gl.drawArrays(gl.TRIANGLES, 0, 6);
		}
		/* (0.9.66) each item's version: only the features it uses (skinOf, paintOf, it.liv, it.city, it.atmo, F.spot,
		   it.fade, it.prec, it.vein); every feature when F.allFeatures is set (the check compares the pictures). Each
		   program is set up for the frame the first time it is used, at its own uniform locations. */
		const skinOn = !!skinTex && F.skins !== false; if (skinTex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, skinTex) }
		const skinOf = it => skinOn && it.skin != null && it.skin >= 0 && it.skin < skinN ? it.skin : -1;
		gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, paintTex || noPaint); gl.activeTexture(gl.TEXTURE0);
		const paintOf = it => paintTex && skinOn && it.paint != null && it.paint >= 0 && it.paint < paintN ? it.paint : -1;
		const sp = F.spot, ready = {}, all = F.allFeatures === true; let cur = null, u = null;
		const verOf = it => { if (it.map && maps.has(it.map.tex)) return MAPV; let k = 0; if (skinOf(it) >= 0) k |= FX.skin; if (paintOf(it) >= 0) k |= FX.paint; if (it.liv) k |= FX.liv; if (it.city) k |= FX.city | (it.city[2] ? FX.glow : 0); if (it.atmo) k |= FX.atmo; if (sp) k |= FX.spot; if (it.fade) k |= FX.fade; if (it.prec) k |= FX.prec; if (it.vein) k |= FX.vein; if (it.rsh) k |= FX.rsh; if (it.cloud) k |= FX.cloud; return COVER[k] };
		/* with F.allFeatures every item is drawn by the version with every feature on, in the same groups and order (the check compares the pictures: the shader alone) */
		const progOf = k => all && k != MAPV ? FX_LAMPS | (k & FX.glow) : k;
		const fog = F.fog ? [F.fog.col[0], F.fog.col[1], F.fog.col[2], F.fog.k] : [0, 0, 0, 0];   /* (Flashpoint 0.2.0: {col, k}) */
		const LC0 = F.lightCol || [1, 1, 1], AC0 = F.ambCol || [1, 1, 1];   /* the frame's light and ambient colours (an item's own are lc/ac) */
		const use = k => { if (cur !== k) { cur = k; u = U[k]; gl.useProgram(P[k]); if (!ready[k]) { ready[k] = true; camUniforms(k, B, K); gl.uniform1f(u.uNV, nv); gl.uniform1f(u.uEm, em);
			if (u.uSkinTex) gl.uniform1i(u.uSkinTex, 0); if (u.uPaintTex) gl.uniform1i(u.uPaintTex, 2);
			/* the spotlights (camera-relative): F.spot = {pos, dir, strength, cos, range} */
			if (u.uSpot) { if (sp) { gl.uniform3f(u.uSpotP, sp.pos[0] - F.cam.p[0], sp.pos[1] - F.cam.p[1], sp.pos[2] - F.cam.p[2]); gl.uniform3fv(u.uSpotD, sp.dir); gl.uniform4f(u.uSpot, sp.strength, sp.cos, sp.range, 0) } else gl.uniform4f(u.uSpot, 0, 0, 1, 0) }
			if (u.uFade) gl.uniform2f(u.uFade, 0, 0);
			if (u.uLC) { gl.uniform3fv(u.uLC, LC0); gl.uniform3fv(u.uAC, AC0) } } } return u };
		/* an item's own settings, each only where the version has that feature (the others are switched off by their uniforms) */
		/* the way to the star in an item's own frame, from its rotation (Part 5 item 5, Part 6) */
		const objL = it => { const q = it.rot, L = it.light || [0, 0, 1], lo = [q[0] * L[0] + q[1] * L[1] + q[2] * L[2], q[3] * L[0] + q[4] * L[1] + q[5] * L[2], q[6] * L[0] + q[7] * L[1] + q[8] * L[2]], n = Math.hypot(lo[0], lo[1], lo[2]) || 1; return [lo[0] / n, lo[1] / n, lo[2] / n] };
		const itemU = (u, it, fading) => {
			gl.uniform4f(u.uFog, fog[0], fog[1], fog[2], it.nofog ? 0 : fog[3]);
			gl.uniform3f(u.uOff, it.pos[0] - F.cam.p[0], it.pos[1] - F.cam.p[1], it.pos[2] - F.cam.p[2]);
			gl.uniformMatrix3fv(u.uRot, false, it.rot); gl.uniform3fv(u.uL, it.light || [0, 0, 1]); gl.uniform1f(u.uAmb, it.amb == null ? 0.07 : it.amb);
			if (u.uAtmo) gl.uniform4fv(u.uAtmo, it.atmo || [0, 0, 0, 0]);
			if (u.uFade) gl.uniform2f(u.uFade, fading ? it.fade[0] : 0, fading ? it.fade[1] : 0);
			if (u.uSkin) gl.uniform1f(u.uSkin, skinOf(it));
			if (u.uPaint) { gl.uniform1f(u.uPaint, paintOf(it)); if (it.paintB) gl.uniform4f(u.uPaintB, it.paintB[0], it.paintB[1], it.paintB[2], 0); else gl.uniform4f(u.uPaintB, 9, 9, 1, 0) }
			if (u.uCity) { gl.uniform3f(u.uCity, it.city ? it.city[0] : 0, it.city ? it.city[1] : 0, it.city && it.city[2] ? 1 : 0);
				/* (Part 8) its lights' colours (it.cityC: lights.js look(); amber alone when not given) */
				const cc = it.cityC, cols = cc && cc.cols && cc.cols.length ? cc.cols : [AMBER], n = Math.min(4, cols.length);
				for (let i = 0; i < 4; i++) { const c = cols[Math.min(i, n - 1)]; cityCols[i * 3] = c[0]; cityCols[i * 3 + 1] = c[1]; cityCols[i * 3 + 2] = c[2] }
				if (u['uCityC[0]']) gl.uniform3fv(u['uCityC[0]'], cityCols); if (u.uCityK) gl.uniform4f(u.uCityK, n, cc && cc.locked ? 1 : 0, 0, 0); if (u.uCityA) gl.uniform3fv(u.uCityA, cc && cc.avg || cols[0]) }
			if (u.uLivA) { if (it.liv) { gl.uniform4f(u.uLivA, it.liv.a[0], it.liv.a[1], it.liv.a[2], 0.85); gl.uniform4f(u.uLivB, it.liv.b[0], it.liv.b[1], it.liv.b[2], it.liv.L); gl.uniform4fv(u.uLivG, it.liv.g || LIV_WEDGE) } else gl.uniform4f(u.uLivA, 0, 0, 0, 0) }
			if (u.uVein) { gl.uniform4f(u.uVein, it.vein ? it.vein[0] : 0, it.vein ? it.vein[1] : 0, it.vein ? it.vein[2] : 0, it.vein ? it.vein[3] : 1); gl.uniform4f(u.uVeinC, it.veinC ? it.veinC[0] : 0, it.veinC ? it.veinC[1] : 0, it.veinC ? it.veinC[2] : 0, it.veinC ? 1 : 0) }
			/* (Part 5 item 5) it.rsh: {mode (1 the world, 2 its rings), inner, outer, k (how dark), bands (each band's thickness, 0 to 1), at and unit (a tile of the ground: its middle, in radii, and a metre in radii)}; the way to the star in the item's own frame, from its rotation */
			if (u.uRsh) { const r = it.rsh; if (r) { const lo = objL(it);
					gl.uniform4f(u.uRsh, r.mode, r.inner, r.outer, r.k); if (r.at) gl.uniform4f(u.uRshO, r.at[0], r.at[1], r.at[2], r.unit); else gl.uniform4f(u.uRshO, 0, 0, 0, 1); gl.uniform3fv(u.uRshL, lo); if (u['uRshP[0]']) { for (let i = 0; i < RSH_BANDS; i++) rshBands[i] = r.bands && r.bands[i] || 0; gl.uniform1fv(u['uRshP[0]'], rshBands) } }
				else gl.uniform4f(u.uRsh, 0, 1, 2, 0) }
			/* (Part 6) it.cloud: clouds.js params() (level, edge, bands, drift, seed, epoch, blend, locked, col, alpha) */
			if (u.uCloud) { const c = it.cloud; if (c) { gl.uniform4f(u.uCloud, c.level, c.edge, c.bands, c.drift); gl.uniform4f(u.uCloudS, c.seed, c.epoch, c.blend, c.locked ? 1 : 0); gl.uniform4f(u.uCloudC, c.col[0], c.col[1], c.col[2], c.alpha); gl.uniform3fv(u.uCloudL, objL(it)) }
				else gl.uniform4f(u.uCloudC, 0, 0, 0, 0) }
			/* (Parts 4 and 5) it.map: {tex (the world whose map it is), sea, turn, east, north, look (mapworld.js), seed, marks}; a locked world's map is turned to face the star */
			if (u.uMapTex && it.map) { const m = it.map, k = m.look, L = objL(it), a = m.turn * 2 * Math.PI, r = Math.hypot(L[0], L[1]) || 1, t = maps.get(m.tex); maps.delete(m.tex); maps.set(m.tex, t);
				gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uMapTex, 3);
				gl.uniform4f(u.uMapA, k.locked ? L[0] / r : Math.cos(a), k.locked ? L[1] / r : Math.sin(a), m.east, m.north); gl.uniform4f(u.uMapB, m.sea, k.ice, k.locked ? 1 : 0, k.ocean ? 1 : 0); gl.uniform4f(u.uMapC, k.flora, k.wet, m.seed, m.half ? 0.5 : 1);
				gl.uniform3fv(u.uMapL, L); gl.uniform3fv(u['uMapCol[0]'], k.flat || (k.flat = new Float32Array(k.cols.flat())));
				if (k.haze) gl.uniform4fv(u.uMapHaze, k.haze); else gl.uniform4f(u.uMapHaze, 0, 0, 0, 0);   /* (Part 9 item 1: a Wasteland's haze, and the Riftborn's marks on it, four numbers each) */
				gl.uniform1i(u.uMapMarks, m.marks ? m.marks.length / 4 : 0); if (m.marks && m.marks.length) gl.uniform4fv(u['uMapMark[0]'], m.marks) }
			if (u.uPrec) gl.uniform4f(u.uPrec, it.prec ? it.prec[0] : 0, it.prec ? it.prec[1] : 0, it.prec ? it.prec[2] : 0, it.prec ? it.prec[3] : 1);
		};
		const faded = [], cityCols = new Float32Array(12), rshBands = new Float32Array(RSH_BANDS); let own = null;   /* (own: the program last given an item's own light) */
		/* (Part 2's order, 0.9.65, is now Part 3's: below, by version) */
		/* (Rifthelm 0.9.34, Flashpoint 0.11.1) what is wholly off the screen (behind, or past an edge) is not drawn: its
		   reach from its origin, times its rotation's largest scale, against the view's four sides and the near plane, with
		   room to spare (a shader that moves a mesh's points moves them a little). F.cull false draws everything. */
		const kx = Math.sqrt(1 + K[0] * K[0]), ky = Math.sqrt(1 + K[1] * K[1]), culling = F.cull !== false;
		const off = (it, m) => { if (!culling || !m.r) return false; const q = it.rot, sc = q ? Math.sqrt(Math.max(q[0] * q[0] + q[1] * q[1] + q[2] * q[2], q[3] * q[3] + q[4] * q[4] + q[5] * q[5], q[6] * q[6] + q[7] * q[7] + q[8] * q[8])) : 1;
			const R = m.r * sc * 1.25 + 0.5, d = [it.pos[0] - F.cam.p[0], it.pos[1] - F.cam.p[1], it.pos[2] - F.cam.p[2]], z = dot(d, B.f); if (z < nearP - R) return true;
			const x = dot(d, B.r), y = dot(d, B.u); return (Math.abs(x) * K[0] - z) / kx > R || (Math.abs(y) * K[1] - z) / ky > R };
		let culled = 0;
		/* (0.9.66, docs/plan-rifthelm-perf.md Parts 2 and 3) the solid items grouped by version (the program), nearest
		   the camera first within each group (a stable sort, so coplanar pieces keep their given order): the program
		   changes once a group, and a covered pixel is rejected before its colouring runs. The sort works on lists of
		   its own: F.items is never changed. F.order false keeps the order given, without grouping (as before). */
		const groups = new Map();
		for (const it of F.items) {
			if (it.sprite) continue;
			if (it.fade) { if (!OFF.faded) faded.push(it); continue }
			if (OFF.solids) continue;
			const k = verOf(it); let g = groups.get(k); if (!g) groups.set(k, g = []); g.push(it);
		}
		const ordered = F.order !== false;
		if (ordered) for (const g of groups.values()) g.sort((a, b) => { const ax = a.pos[0] - F.cam.p[0], ay = a.pos[1] - F.cam.p[1], az = a.pos[2] - F.cam.p[2], bx = b.pos[0] - F.cam.p[0], by = b.pos[1] - F.cam.p[1], bz = b.pos[2] - F.cam.p[2]; return ax * ax + ay * ay + az * az - (bx * bx + by * by + bz * bz) });
		const ownLight = it => { if (it.lc) { gl.uniform3fv(u.uLC, it.lc); gl.uniform3fv(u.uAC, it.ac || AC0); own = cur } else if (own !== null && own === cur) { gl.uniform3fv(u.uLC, LC0); gl.uniform3fv(u.uAC, AC0); own = null } };
		const drawSolid = it => { const m = meshes[it.id]; if (!m) return; if (off(it, m)) { culled++; return } drawSolidIn(it) };
		const drawSolidIn = it => { const m = meshes[it.id];
			ownLight(it); itemU(u, it, false);
			gl.bindVertexArray(m.vao); if (m.ibuf) gl.drawElements(gl.TRIANGLES, m.n, m.type, 0); else gl.drawArrays(gl.TRIANGLES, 0, m.n);
		};
		/* (0.9.69, docs/plan-rifthelm-perf.md Part 5) within a group whose version an instanced program has (plain or
		   skinned, with or without the spotlights), items of one mesh id, skin and fog that need none of the extras the
		   instance buffer does not carry (pooled) make a batch: drawn once, where the first of them stood in the group's
		   nearest-first order, its copies nearest first, each copy's offset, rotation, light, ambient and own light and
		   ambient colours (lc/ac) in the instance buffer. F.batch false draws each item on its own (the check compares the
		   pictures). */
		const batch = F.batch !== false && !all;
		const pooled = it => !it.liv && !it.city && !it.paint && !it.paintB && !it.atmo && !it.prec && !it.vein && !it.veinC && !it.rsh && !it.cloud && !it.map;
		const drawBatch = (k, b) => { const m = meshes[b.id], n = b.list.length; u = use('i' + k);
			gl.uniform4f(u.uFog, fog[0], fog[1], fog[2], b.nofog ? 0 : fog[3]); if (u.uSkin) gl.uniform1f(u.uSkin, b.skin);
			if (n * 22 > instData.length) instData = new Float32Array(n * 44);
			for (let i = 0; i < n; i++) { const it = b.list[i], o = i * 22, p = it.pos, R = it.rot, L = it.light || [0, 0, 1], LC = it.lc || LC0, AC = it.lc ? (it.ac || AC0) : AC0;
				instData[o] = p[0] - F.cam.p[0]; instData[o + 1] = p[1] - F.cam.p[1]; instData[o + 2] = p[2] - F.cam.p[2];
				for (let j = 0; j < 9; j++) instData[o + 3 + j] = R[j];
				instData[o + 12] = L[0]; instData[o + 13] = L[1]; instData[o + 14] = L[2]; instData[o + 15] = it.amb == null ? 0.07 : it.amb;
				instData[o + 16] = LC[0]; instData[o + 17] = LC[1]; instData[o + 18] = LC[2]; instData[o + 19] = AC[0]; instData[o + 20] = AC[1]; instData[o + 21] = AC[2] }
			gl.bindBuffer(gl.ARRAY_BUFFER, instBuf); gl.bufferData(gl.ARRAY_BUFFER, instData.subarray(0, n * 22), gl.DYNAMIC_DRAW);
			gl.bindVertexArray(instancedVao(m)); if (m.ibuf) gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.type, 0, n); else gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, n) };
		if (ordered) for (const [k, g] of groups) {
			if (!batch || !INST.includes(k)) { u = use(progOf(k)); for (const it of g) drawSolid(it); continue }
			const entries = [], batches = new Map();
			for (const it of g) {
				const m = meshes[it.id]; if (!m) continue; if (off(it, m)) { culled++; continue }
				if (!pooled(it)) { entries.push(it); continue }
				const key = it.id + '|' + skinOf(it) + '|' + (it.nofog ? 1 : 0); let b = batches.get(key);
				if (!b) { b = {id: it.id, skin: skinOf(it), nofog: !!it.nofog, list: []}; batches.set(key, b); entries.push(b) }
				b.list.push(it);
			}
			for (let e of entries) { if (e.list) { if (e.list.length > 1) { drawBatch(k, e); continue } e = e.list[0] } u = use(progOf(k)); drawSolidIn(e) }
		}
		else for (const it of F.items) { if (it.sprite || it.fade || OFF.solids) continue; u = use(progOf(verOf(it))); drawSolid(it) }
		/* (L3.2) faded items last, blended over what's drawn, writing no depth */
		if (faded.length) {
			gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
			for (const it of faded) {
				const m = meshes[it.id]; if (!m) continue; if (off(it, m)) { culled++; continue } u = use(progOf(verOf(Object.assign({}, it, {city: null}))));
				ownLight(it); itemU(u, it, true);
				gl.bindVertexArray(m.vao); if (m.ibuf) gl.drawElements(gl.TRIANGLES, m.n, m.type, 0); else gl.drawArrays(gl.TRIANGLES, 0, m.n);
			}
			/* (u: none when nothing at all was drawn this frame: every solid and every faded item out of view, as through the telescope
			   at a high magnification with a ring's bands in the scene. It threw here, and the game stopped) */
			if (u && u.uFade) gl.uniform2f(u.uFade, 0, 0); gl.depthMask(true); gl.disable(gl.BLEND);
		}
		/* (0.9.4) running lights (F.lamps: pos, radius, col, alpha, min): added over the scene, tested against its depth
		   (a little nearer than they are, so one on a hull's skin isn't lost in it), writing none */
		if (F.lamps && F.lamps.length && !OFF.lamps) {
			if (batch) {
				/* (0.9.69, Part 5) every running light in one instanced draw */
				let n = 0; if (F.lamps.length * 9 > lampData.length) lampData = new Float32Array(F.lamps.length * 18);
				for (const g of F.lamps) {
					const d = [g.pos[0] - F.cam.p[0], g.pos[1] - F.cam.p[1], g.pos[2] - F.cam.p[2]], z = dot(d, B.f); if (z <= nearP) continue;
					const sx = dot(d, B.r) * K[0] / z, sy = dot(d, B.u) * K[1] / z, s = Math.max(g.min || 0.003, g.radius / z * K[1] * 3.2), o = n * 9;
					lampData[o] = sx; lampData[o + 1] = sy; lampData[o + 2] = s * h / w; lampData[o + 3] = s;
					lampData[o + 4] = g.col[0]; lampData[o + 5] = g.col[1]; lampData[o + 6] = g.col[2]; lampData[o + 7] = (g.alpha == null ? 1 : g.alpha) * em;
					lampData[o + 8] = Math.max(nearP, z - Math.max(0.3, g.radius * 2.5)); n++;
				}
				if (n) {
					gl.useProgram(P.lampI); gl.uniform1f(U.lampI.uNV, nv); gl.bindVertexArray(lampVao()); gl.bindBuffer(gl.ARRAY_BUFFER, lampBuf); gl.bufferData(gl.ARRAY_BUFFER, lampData.subarray(0, n * 9), gl.DYNAMIC_DRAW);
					gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.depthFunc(gl.LEQUAL);
					gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n);
					gl.depthMask(true); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND);
				}
			} else {
				gl.useProgram(P.lamp); gl.uniform1f(U.lamp.uNV, nv); gl.bindVertexArray(lquad); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.depthFunc(gl.LEQUAL);
				for (const g of F.lamps) {
					const d = [g.pos[0] - F.cam.p[0], g.pos[1] - F.cam.p[1], g.pos[2] - F.cam.p[2]], z = dot(d, B.f); if (z <= nearP) continue;
					const sx = dot(d, B.r) * K[0] / z, sy = dot(d, B.u) * K[1] / z, s = Math.max(g.min || 0.003, g.radius / z * K[1] * 3.2);
					gl.uniform3f(U.lamp.uC, sx, sy, 0); gl.uniform2f(U.lamp.uS, s * h / w, s); gl.uniform3fv(U.lamp.uCol, g.col); gl.uniform1f(U.lamp.uA, (g.alpha == null ? 1 : g.alpha) * em); gl.uniform1f(U.lamp.uW, Math.max(nearP, z - Math.max(0.3, g.radius * 2.5)));
					gl.drawArrays(gl.TRIANGLES, 0, 6);
				}
				gl.depthMask(true); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND);
			}
		}
		gl.bindVertexArray(null); stats.culled = culled; stats.items = F.items.length;
		if (post) postPass(O, W0, H0, F, B, K);
		else if (O && !OFF.upscale) toCanvas(O, W0, H0, Math.max(0, Math.min(1, F.sharpen || 0)), !!OFF.msaa);
	}
	const stats = {culled: 0, items: 0, post: null};
	return {kind: 'webgl', upload, clear, drop, ids: () => Object.keys(meshes), uploadInfo: id => upInfo[id] ? Object.assign({}, upInfo[id]) : null, stats, setSky, setNebula, floatFrames: () => floatOK, setSkins, skins: () => skinN, setPaints, paints: () => paintN, setMap, hasMap: id => maps.has(id), mapProg, frame, basis};
}

/* ---------------- Canvas 2D fallback ---------------- */
function canvas2d(cv) {
	const ctx = cv.getContext('2d'), meshes = {};
	let sky = null;
	const rgb = (c, k) => 'rgb(' + Math.min(255, c[0] * k * 255 | 0) + ',' + Math.min(255, c[1] * k * 255 | 0) + ',' + Math.min(255, c[2] * k * 255 | 0) + ')';
	function frame(F) {
		const w = cv.width, h = cv.height, B = basis(F.cam.q), fy = 1 / Math.tan((F.fov || 70) * Math.PI / 360), S = fy * h / 2;
		ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#010204'; ctx.fillRect(0, 0, w, h);
		const pr = c => { const z = dot(c, B.f); return z > NEAR ? [w / 2 + dot(c, B.r) * S / z, h / 2 - dot(c, B.u) * S / z, z] : null };
		if (sky) for (let i = 0; i < sky.length; i += 7) { const p = pr([sky[i], sky[i + 1], sky[i + 2]]); if (!p || p[0] < 0 || p[1] < 0 || p[0] > w || p[1] > h) continue; const s = Math.max(1, sky[i + 6] * h / 900); ctx.fillStyle = rgb([sky[i + 3], sky[i + 4], sky[i + 5]], 1); ctx.fillRect(p[0], p[1], s, s) }
		for (const g of F.glows || []) {
			const p = pr([g.pos[0] - F.cam.p[0], g.pos[1] - F.cam.p[1], g.pos[2] - F.cam.p[2]]); if (!p) continue;
			const r = Math.max((g.min || 0.03) * h / 2, g.radius / p[2] * S * (g.scale || 6)), gr = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
			gr.addColorStop(0, rgb(g.col, g.alpha || 1)); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r); ctx.globalCompositeOperation = 'source-over';
		}
		if (F.hole && typeof window != 'undefined' && window.RiftMaw) window.RiftMaw.canvas(ctx, F, B, S, w, h);   /* (M6.1: a black hole's shadow, ring and disc) */
		/* everything solid as a list of polygons and discs, far to near */
		const draw = [];
		for (const it of F.items) {
			const off = [it.pos[0] - F.cam.p[0], it.pos[1] - F.cam.p[1], it.pos[2] - F.cam.p[2]];
			const dsc = it.sprite || it.disc;
			if (dsc) {
				const c = pr(off); if (!c) continue;
				const r = dsc.radius / c[2] * S;
				draw.push({z: c[2], disc: true, x: c[0], y: c[1], r: Math.max(0.75, r), col: dsc.col, glow: dsc.glow, light: it.light, B, atmo: it.atmo});
				continue;
			}
			const m = meshes[it.id]; if (!m) continue;
			const R = it.rot, L = it.light || [0, 0, 1];
			if (Math.hypot(...off) > 2e6) continue;   /* a ship or port this far is under a pixel */
			for (let i = 0; i < m.p.length; i += 9) {
				const P3 = [], ok = [0, 1, 2].every(k => { const v = [m.p[i + k * 3], m.p[i + k * 3 + 1], m.p[i + k * 3 + 2]], wv = [off[0] + R[0] * v[0] + R[3] * v[1] + R[6] * v[2], off[1] + R[1] * v[0] + R[4] * v[1] + R[7] * v[2], off[2] + R[2] * v[0] + R[5] * v[1] + R[8] * v[2]], p = pr(wv); if (!p) return false; P3.push(p); return true });
				if (!ok) continue;
				const n = [m.n[i], m.n[i + 1], m.n[i + 2]], nw = [R[0] * n[0] + R[3] * n[1] + R[6] * n[2], R[1] * n[0] + R[4] * n[1] + R[7] * n[2], R[2] * n[0] + R[5] * n[1] + R[8] * n[2]], nl = Math.hypot(...nw) || 1;
				const ci = (i / 9) * 12, col = [m.c[ci], m.c[ci + 1], m.c[ci + 2]], glow = m.c[ci + 3];
				const k = glow > 0.5 ? 1.1 : 0.07 + 0.93 * Math.max(0, dot(nw, L) / nl), z = (P3[0][2] + P3[1][2] + P3[2][2]) / 3;
				/* (L3.2) a faded item: by each triangle's distance */
				let a = 1; if (it.fade && it.fade[1] < 0) a = it.fade[0]; else if (it.fade) { const t = Math.min(1, Math.max(0, (z - it.fade[0]) / (it.fade[1] - it.fade[0]))); a = t * t * (3 - 2 * t); if (a < 0.01) continue }   /* (0.5.9: a ghost: wholly at fade[0]) */
				draw.push({z, tri: P3, fill: rgb(col, k), a});
			}
		}
		draw.sort((a, b) => b.z - a.z);
		for (const d of draw) {
			if (d.disc) {
				if (d.glow) { ctx.fillStyle = rgb(d.col, 1.1); ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fill(); continue }
				/* lit side towards the light, projected */
				const lx = dot(d.light, d.B.r), ly = -dot(d.light, d.B.u), gr = ctx.createRadialGradient(d.x + lx * d.r * 0.6, d.y + ly * d.r * 0.6, d.r * 0.1, d.x, d.y, d.r * 1.05);
				gr.addColorStop(0, rgb(d.col, 1.05)); gr.addColorStop(0.65, rgb(d.col, 0.45)); gr.addColorStop(1, rgb(d.col, 0.04));
				ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fill();
				if (d.atmo && d.r > 3) { ctx.strokeStyle = 'rgba(' + (d.atmo[0] * 255 | 0) + ',' + (d.atmo[1] * 255 | 0) + ',' + (d.atmo[2] * 255 | 0) + ',' + (0.5 * d.atmo[3]).toFixed(2) + ')'; ctx.lineWidth = Math.max(1, d.r * 0.04); ctx.stroke() }
				continue;
			}
			ctx.globalAlpha = d.a == null ? 1 : d.a; ctx.fillStyle = d.fill; ctx.strokeStyle = d.fill; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(d.tri[0][0], d.tri[0][1]); ctx.lineTo(d.tri[1][0], d.tri[1][1]); ctx.lineTo(d.tri[2][0], d.tri[2][1]); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
		}
	}
	return {kind: 'canvas', upload: (id, m) => { meshes[id] = m }, clear: () => { for (const id of Object.keys(meshes)) delete meshes[id] }, drop: id => { delete meshes[id] }, ids: () => Object.keys(meshes), setSky: a => { sky = a }, setNebula: () => {}, frame, basis};
}

/* (0.9.64, docs/plan-rifthelm-perf.md Part 1) the renderer's name, and whether it draws in software, found once */
let probed = null;
const probe = () => probed || (probed = typeof document != 'undefined' ? software() : {software: false, renderer: ''});
const RiftRender = {create, basis, NEAR, FAR, probe};
if (typeof module != 'undefined') module.exports = RiftRender; else root.RiftRender = RiftRender;
})(typeof window != 'undefined' ? window : this);
