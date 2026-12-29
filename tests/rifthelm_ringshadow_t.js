/* Rifthelm: a ringed world's shadows (docs/plan-rifthelm-ultra-worlds.md, Part 5 item 5), in node: the world's shadow on its
   rings and the rings' on the world, worked out exactly from a sphere and a flat ring (meshes.js; render.js's shader does the
   same for every pixel), at the Ultra quality only.
     node tests/rifthelm_ringshadow_t.js */
const path = require('path'), fs = require('fs');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const Me = require(path.join(DIR, 'meshes.js')), Rg = require(path.join(DIR, 'rings.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l) }, IN = Rg.RING.inner, OUT = Rg.RING.outer;
try {
	/* the world's shadow on its rings: the star along +x, in the rings' plane */
	const Lx = [1, 0, 0], on = (x, y, L) => Me.worldShadowOnRings([x, y, 0], L || Lx);
	ok('1. behind the world, away from the star, the rings are in its shadow; towards the star they are lit', on(-1.6, 0) == 1 && on(-2.2, 0.3) == 1 && on(1.6, 0) == 0 && on(2.2, 0.3) == 0);
	ok('2. the shadow is as wide as the world: inside its radius dark, outside lit, soft only at the very edge', on(-1.8, 0.97) == 1 && on(-1.8, -0.97) == 1 && on(-1.8, 1.03) == 0 && on(-1.8, -1.03) == 0 && on(-1.8, 1) > 0.4 && on(-1.8, 1) < 0.6 && Me.RING_SOFT <= 0.02);
	ok('3. beside the world (neither before nor behind it) the rings are lit', on(0, 1.6) == 0 && on(0, -2) == 0 && on(0.2, 1.5) == 0);
	/* the star raised above the rings' plane: the shadow is a strip that leaves the rings where the cone has risen past them */
	const up = norm([1, 0, 0.5]), reach = 1 / Math.sin(Math.atan2(0.5, 1));
	ok('4. with the star above the plane the shadow reaches only so far out along the rings (the world\'s radius over the sine of the star\'s height): dark inside that, lit beyond', Me.worldShadowOnRings([-(reach - 0.1), 0, 0], up) == 1 && Me.worldShadowOnRings([-(reach + 0.1), 0, 0], up) == 0 && reach > IN && reach < OUT, reach);
	ok('5. the star straight over the pole: no shadow anywhere on the rings', [[1.4, 0, 0], [-2, 0.5, 0], [0, -2.2, 0]].every(p => Me.worldShadowOnRings(p, [0, 0, 1]) == 0));
	/* the rings' shadow on the world */
	const bands = Rg.bands(7).map(b => b.gap ? 0 : 0.8), full = bands.map(() => 1), W = (p, L, B) => Me.ringShadowOnWorld(norm(p), L, B || full, IN, OUT);
	ok('6. the star in the rings\' plane: they are edge-on to it and shade nothing', [[1, 0, 0.3], [0.5, 0.5, -0.4], [0, 0, 1]].every(p => W(p, Lx) == 0));
	/* the star 30 degrees above the plane, along +x: a point at latitude phi on the meridian facing it sees the star through
	   the rings' plane at x = cos(phi) + sin(phi) / tan(30 deg) when it is on the far side of the plane from the star */
	const L30 = norm([Math.cos(Math.PI / 6), 0, Math.sin(Math.PI / 6)]), at = phi => [Math.cos(phi), 0, Math.sin(phi)], cross = phi => Math.cos(phi) + Math.sin(-phi) / Math.tan(Math.PI / 6);
	const lat = [-0.1, -0.25, -0.4, -0.55, -0.7, -0.85, -1.0, -1.2].map(phi => ({phi, r: cross(phi), sh: W(at(phi), L30)}));
	ok('7. the star above the plane: the hemisphere below it is shaded where the line to the star passes through the rings, and nowhere else (checked against the crossing worked out by hand)', lat.every(x => (x.sh == 1) == (x.r >= IN && x.r < OUT)) && lat.some(x => x.sh == 1) && lat.some(x => x.sh == 0), lat);
	ok('8. the hemisphere on the star\'s side of the plane is never shaded by the rings', [0.1, 0.4, 0.8, 1.2].every(phi => W(at(phi), L30) == 0) && W([0, 1, 0.5], L30) == 0);
	const b7 = Rg.bands(7), gap = b7.findIndex(b => b.gap), solid = b7.findIndex(b => !b.gap);
	/* a point whose line to the star crosses the plane at radius r (on the meridian, below the plane): solve by stepping */
	const phiFor = r => { let lo = -1.5, hi = 0; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (cross(m) > r) lo = m; else hi = m } return (lo + hi) / 2 };
	const mid = i => (b7[i].r0 + b7[i].r1) / 2;
	ok('9. each band shades as much as it is thick, and a gap lets the light through: a strip of light across the shadow', gap >= 0 && solid >= 0 && W(at(phiFor(mid(gap))), L30, bands) == 0 && W(at(phiFor(mid(solid))), L30, bands) == 0.8, {gap, solid});
	/* (a lower star, 20 degrees up, whose lines reach past the rings' outer edge) */
	const e20 = 20 * Math.PI / 180, L20 = [Math.cos(e20), 0, Math.sin(e20)], cross20 = phi => Math.cos(phi) + Math.sin(-phi) / Math.tan(e20), phi20 = r => { let lo = -(Math.PI / 2 - e20), hi = 0; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (cross20(m) > r) lo = m; else hi = m } return (lo + hi) / 2 };
	ok('10. inside the rings\' inner edge and outside their outer edge nothing is shaded', W(at(phi20(IN - 0.05)), L20) == 0 && W(at(phi20(OUT + 0.05)), L20) == 0 && W(at(phi20(IN + 0.02)), L20) == 1 && W(at(phi20(OUT - 0.02)), L20) == 1 && Math.abs(cross20(phi20(OUT + 0.05)) - OUT - 0.05) < 1e-6);
	/* the renderer and the game */
	const REN = fs.readFileSync(path.join(DIR, 'render.js'), 'utf8'), PLAY = fs.readFileSync(path.join(DIR, 'play.js'), 'utf8');
	ok('11. render.js\'s shader does the same sums (the crossing of the plane, the band there; the distance the line passes the middle at), in a version of its own that nothing else is drawn with', /vec3 h = rp \+ uRshL \* \(-pz \/ lz\); float r = length\(h\.xy\), k = \(r - uRsh\.y\) \/ \(uRsh\.z - uRsh\.y\);/.test(REN) && /float t = -dot\(rp, uRshL\); if \(t > 0\.0\) rshade = uRsh\.w \* \(1\.0 - smoothstep\(0\.985, 1\.015, length\(rp \+ uRshL \* t\)\)\);/.test(REN)
		&& /vec3 rp = vObj \* uRshO\.w \+ uRshO\.xyz;/.test(REN) && /else gl\.uniform4f\(u\.uRshO, 0, 0, 0, 1\)/.test(REN) && /rsh: 1024/.test(REN) && /\[1024, 'F_RSH'\]/.test(REN) && /if \(it\.rsh\) k \|= FX\.rsh/.test(REN) && /else gl\.uniform4f\(u\.uRsh, 0, 1, 2, 0\)/.test(REN) && /const RSH_BANDS = 14;/.test(REN) && Rg.RING.bands == 14 && Math.abs(Me.RING_SOFT - 0.015) < 1e-12);
	ok('12. the game gives the shadows only at Ultra, to a ringed world drawn as a model and to its rings, from the ring\'s own bands', /const ringSh = ultraOn\(\) && !game\.noRingSh;/.test(PLAY) && /rsh: ringSh && b\.ring && !far \? ringShadow\(b, 1\) : null/.test(PLAY) && (PLAY.match(/rsh: ringSh \? ringShadow\(b, 2\) : null/g) || []).length == 2 && /Rg\.bands\(b\.seed\)\.map\(x => x\.gap \? 0 : RING_SHADE\[x\.density\]/.test(PLAY));
	/* what is near a ringed world (nearRings): one number for a whole asteroid, ship or port */
	const dark = {world: 0.8, rings: 0.94}, sheet = 400 / 5e5, near = (p, L, B) => Me.nearRings(p, L, B || full, IN, OUT, dark, sheet), z0 = 100 / 5e5;
	ok('13. an asteroid of the rings behind the world keeps 6% of the star\'s light, one towards the star or beside the world all of it, wherever in the sheet it lies', [-z0, 0, z0].every(z => Math.abs(near([-1.8, 0.2, z], Lx) - 0.06) < 1e-6 && near([1.8, 0.2, z], Lx) == 1 && near([0, 1.8, z], Lx) == 1), [-z0, 0, z0].map(z => near([-1.8, 0.2, z], Lx)));
	ok('14. the sheet does not shade its own asteroids; well below it, away from the star, a ship is in its shadow, and above it, in the light', near([0, 1.8, -sheet / 2], L30) == 1 && Math.abs(near([0, 1.8, -sheet * 2], L30) - 0.2) < 1e-6 && near([0, 1.8, sheet * 2], L30) == 1, near([0, 1.8, -sheet * 2], L30));
	const pg = lat.map(x => ({a: near(at(x.phi).map(v => v * 1.0001), L30), b: 1 - 0.8 * x.sh}));
	ok('15. a port on the ground is as dark as the ground it stands on', pg.every(x => Math.abs(x.a - x.b) < 1e-6), pg);
	ok('16. near the ground the night side is as on any other world (the world\'s own shadow counts out at the rings only)', near([-1.001, 0, 0], Lx) == 1 && near([-0.7, 0.72, 0], Lx) == 1);
	let jump = 0; for (let i = 0; i < 400; i++) { const r = 2.3 + i * 0.0025, a = near([-r, 0, 0], Lx), b = near([-r - 0.0025, 0, 0], Lx); jump = Math.max(jump, Math.abs(a - b)) }
	ok('17. flying out of the shadow\'s reach the light comes back little by little (no step over 1%), and past it all of it', jump < 0.01 && near([-3.3, 0, 0], Lx) == 1, jump);
	ok('18. the game: the tiles of the ground take the rings\' shadow for every pixel, what is small the light where it is; nothing of it but at Ultra', /rsh: rsh \? Object\.assign\(\{at: mul\(c, 1 \/ b\.radius\), unit: 1 \/ b\.radius\}, rsh\) : null/.test(PLAY) && /terrainItems\(b, items, bf, sun, ringSh && b\.ring \? ringShadow\(b, 1\) : null\)/.test(PLAY) && /ringedNow = ringSh \? ringedOf\(cam, sun\) : \[\];/.test(PLAY) && PLAY.indexOf('ringShade(items);') > PLAY.indexOf('	proDraw(items, cam, sun);') && PLAY.indexOf('ringShade(items);') < PLAY.indexOf('	R.frame({cam, fov: fovNow(), items'));
} catch (e) { N++; console.log('FAIL threw: ' + (e.stack || e)) }
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
