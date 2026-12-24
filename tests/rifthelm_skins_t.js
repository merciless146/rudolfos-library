/* Rifthelm's skins (0.7.7), in node: the ship's UV table (skinuv.js) fits the hull the game makes, triangle for
   triangle, at both qualities; every other model takes its skin by its shape (meshes.js paint), inside its material's
   square: each station's parts and dock mouth, each surface building and pad, at full detail, none at low detail; a
   cylinder's strip runs along its length and its ends are capped; (0.9.3) a truss's beam and spoke repeat their strip,
   a building's walls stand upright under a roof, a dome takes its art from above, a pod flat from six sides; the four
   skins are there as data; who wears which.
     node tests/rifthelm_skins_t.js */
const path = require('path'), fs = require('fs');
const W = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(W, n));
const U = req('skinuv.js'), Me = req('meshes.js'), Sc = req('scene.js'), Sf = req('surface.js'), Sh = req('ships.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 600) : '')) } };
const cover = m => { if (!m.t) return 0; let k = 0; for (let i = 0; i < m.t.length; i += 2) if (m.t[i] >= 0) k++; return k / (m.p.length / 3) };
const inside = m => { for (let i = 0; i < (m.t || []).length; i++) if (m.t[i] != -1 && (m.t[i] < 0 || m.t[i] > 1)) return false; return true };
try {
	const lens = [...new Set(Sh.ships().map(s => s.length))];
	ok('1. every hull, at high and low quality, has the ship\'s skin on every triangle, inside the atlas', lens.every(l => cover(Me.ship(l, 'high')) == 1 && cover(Me.ship(l, 'low')) == 1 && inside(Me.ship(l, 'high'))) && U.ship.length == Me.ship(20, 'high').p.length / 9 * 6, lens.length);
	/* (0.9.98) an asteroid port's shell is bare stone, in its own colours: it takes no skin. Its class is checked without the
	   rock, and the rock on its own: none of it skinned */
	const dressed = c => Sc.partsOf(c).filter(p => p.shape != 'rock');
	const st = Object.keys(Sc.STATION).map(c => ({c, hi: Me.station(Sc.STATION[c], dressed(c), 'hi'), lo: Me.station(Sc.STATION[c], Sc.partsOf(c), 'lo')}));
	ok('2. each station class: every part and its dock mouth skinned at full detail; nothing at low detail', st.every(x => x.hi.every(g => cover(g.mesh) == 1 && inside(g.mesh)) && x.lo.every(g => cover(g.mesh) == 0)) && cover(Me.shellRock([430, 400, 440], 11, false)) == 0, st.map(x => [x.c, x.hi.map(g => cover(g.mesh))]));
	const kinds = Object.keys(Sf.KIND), ports = kinds.flatMap(k => [1, 2, 3].map(sd => Sf.layout(k, sd * 104729)));
	const cov = ports.map(L => cover(Sf.meshes(L, 'hi'))), low = ports.map(L => cover(Sf.meshes(L, 'lo')));
	ok('3. surface ports: their buildings and pads skinned at full detail (all but the degenerate tops of domes), nothing at low', cov.every(c => c > 0.9) && low.every(c => c == 0), {cov: cov.map(c => +c.toFixed(3))});
	ok('4. the table holds only the ship, and (0.9.57) where the plating lies for the hulls of other shapes (the rest go by shape)', Object.keys(U).sort().join() == 'plates,ship' && ['light', 'dark'].every(k => U.plates[k] && U.plates[k].length == 4 && U.plates[k].every(v => v >= 0 && v <= 0.25)), Object.keys(U));
	/* a cylinder: its side's u goes round, its v along it (top at the top of the square), its ends in the cap square */
	const cy = Me.paint(Me.cylinder(10, 0, 100, 12, Me.COL.hull), 'hull', 'cyl', {r: 10, z0: 0, z1: 100}), sq = Me.MAT.hull, X0 = (sq % 4) * 512 / 2048, Y1 = 1 - Math.floor(sq / 4) * 512 / 2048;
	let along = true, caps = true;
	for (let i = 0; i < cy.p.length / 3; i++) { const z = cy.p[i * 3 + 2], nz = cy.n[i * 3 + 2], u = cy.t[i * 2], v = cy.t[i * 2 + 1]; if (u < X0 || u > X0 + 0.25 || v > Y1 || v < Y1 - 0.25) { along = false; break }
		if (Math.abs(nz) > 0.9) { if (v > Y1 - 0.18) caps = false } else if (Math.abs((Y1 - v) * 2048 / 506 - 3 / 506 - (1 - z / 100) * 0.75) > 0.02) along = false }
	ok('4b. a cylinder\'s strip runs along its length, its ends in the cap square, all inside its material', along && caps);
	/* (0.9.3) where a vertex falls in its material's square: [across, down], 0 to 1 */
	const at = (m, mat, i) => { const q = Me.MAT[mat]; return [(m.t[i * 2] * 2048 - (q % 4) * 512 - 3) / 506, ((1 - m.t[i * 2 + 1]) * 2048 - Math.floor(q / 4) * 512 - 3) / 506] };
	const tris = m => { const o = []; for (let i = 0; i < m.p.length / 9; i++) o.push([0, 1, 2].map(k => ({p: [m.p[i * 9 + k * 3], m.p[i * 9 + k * 3 + 1], m.p[i * 9 + k * 3 + 2]], n: [m.n[i * 9 + k * 3], m.n[i * 9 + k * 3 + 1], m.n[i * 9 + k * 3 + 2]], i: i * 3 + k}))); return o };
	/* a truss's beam, 120 long and 8 across: each side face in one of the strip's four columns, the strip five times along */
	const bm = Me.paint(Me.box([0, 0, 0], [60, 4, 4], Me.COL.truss), 'truss', 'box', {c: [0, 0, 0], h: [60, 4, 4], cols: 4});
	const sides = tris(bm).filter(t => Math.abs(t[0].n[0]) < 0.5), ua = sides.flatMap(t => t.map(v => at(bm, 'truss', v.i)[0])), reps = new Set(sides.map(t => Math.floor((1 - (Math.min(...t.map(v => v.p[0])) + 60) / 120) * 5 - 1e-6 + 1e-9)));
	ok('4c. a truss\'s beam: each face one column of its strip (a quarter across), the strip repeated along its length', sides.length == 8 && Math.max(...ua) <= 0.2501 && Math.min(...ua) >= -1e-6 && sides.every(t => { const v = t.map(x => at(bm, 'truss', x.i)[1]); return Math.min(...v) >= -1e-6 && Math.max(...v) <= 0.7501 }) && sides.some(t => Math.max(...t.map(x => at(bm, 'truss', x.i)[1])) - Math.min(...t.map(x => at(bm, 'truss', x.i)[1])) > 0.7), {n: sides.length, u: [Math.min(...ua), Math.max(...ua)]});
	/* a thin spoke (a truss as a cylinder) takes its strip many times along; a station's fat hub once, as before */
	const span = (m, mat) => Math.max(...tris(m).filter(t => Math.abs(t[0].n[2]) < 0.5).map(t => { const v = t.map(x => x.p[2]); return Math.max(...v) - Math.min(...v) }));
	const spoke = Me.paint(Me.cylinder(3, 0, 120, 12, Me.COL.truss), 'truss', 'cyl', {r: 3, z0: 0, z1: 120, asp: 4 / 3}), sv = tris(spoke).filter(t => Math.abs(t[0].n[2]) < 0.5).flatMap(t => t.map(x => at(spoke, 'truss', x.i)[1]));
	ok('4d. a thin spoke\'s strip repeats along it (every piece inside the strip)', Math.min(...sv) >= -1e-6 && Math.max(...sv) <= 0.7501 && inside(spoke) && cover(spoke) == 1);
	/* a building: walls upright (the art's top at the wall's top), the roof in the cap */
	const bl = Me.paint(Me.box([0, 0, 0], [26, 15.6, 9], Me.COL.hull), 'plant', 'block', {h: [26, 15.6, 9], asp: 2.3}), T = tris(bl);
	const walls = T.filter(t => Math.abs(t[0].n[2]) < 0.5), roof = T.filter(t => t[0].n[2] > 0.5);
	ok('4e. a building\'s walls stand upright (up the wall is up the art), and its roof is the cap', walls.length == 8 && walls.every(t => t.every(v => Math.abs(at(bl, 'plant', v.i)[1] - (1 - (v.p[2] + 9) / 18) * 0.75) < 0.01)) && roof.length == 2 && roof.every(t => t.every(v => { const q = at(bl, 'plant', v.i); return q[1] >= 0.749 && q[0] <= 0.2501 })));
	/* a dome takes its art from above: its rim at the square's edge, its top at the middle */
	const dm = Me.paint(Sf.dome(55, 55, 38, Me.COL.hull, 16), 'dome', 'flat', {r: 55});
	let top = null, rim = 0; for (let i = 0; i < dm.p.length / 3; i++) { const q = at(dm, 'dome', i), z = dm.p[i * 3 + 2]; if (z > 37.9) top = q; if (z < 0.01) rim = Math.max(rim, Math.hypot(q[0] - 0.5, q[1] - 0.5)) }
	ok('4f. a dome takes its art from above (its top at the middle of the square, its rim at the edge)', top && Math.abs(top[0] - 0.5) < 0.01 && Math.abs(top[1] - 0.5) < 0.01 && Math.abs(rim - 0.5) < 0.01, {top, rim});
	/* a pod: each triangle flat from one of the six sides (no triangle stretched round a pole or across a seam) */
	const pd = Me.paint(Me.sphere(2, () => Me.COL.hab, [30, 30, 18]), 'pod', 'globe', {r: [30, 30, 18]});
	const worst = Math.max(...tris(pd).map(t => { const q = t.map(v => at(pd, 'pod', v.i)); return Math.max(Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]), Math.hypot(q[0][0] - q[2][0], q[0][1] - q[2][1])) }));
	ok('4g. a pod\'s triangles each take the art flat (none stretched across the square)', cover(pd) == 1 && inside(pd) && worst < 0.2, worst);
	const skins = ['civic', 'trade', 'own', 'military'].map(k => fs.readFileSync(path.join(W, 'skins', k + '.js'), 'utf8'));
	ok('5. the four skins are there as data (WebP), each a script that adds itself to RiftSkinData', skins.every((t, i) => t.includes("['" + ['civic', 'trade', 'own', 'military'][i] + "'] = 'data:image/webp;base64,UklGR")) && skins.every(t => t.length > 200000 && t.length < 900000), skins.map(t => t.length));
	const PL = fs.readFileSync(path.join(W, 'play.js'), 'utf8');
	ok('6. who wears which: the pilot and the wing their own; the Marshals and Hegemonies, Thrones, Directorates military (a navy its power\'s); Compacts, Collectives, free ports and pirates trade; the Rift and the Precursors none', /if \(n\.member != null\) return SKIN\.own/.test(PL) && /Hegemony\|Throne\|Directorate/.test(PL) && /Compact\|Collective/.test(PL) && /n\.role == 'riftborn'/.test(PL) && /p\.anchorage \|\| \(game\.star && game\.star\.rift\)\) return -1/.test(PL), null);
} catch (e) { N++; console.log('FAIL (error) ' + (e.stack || e)) }
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
