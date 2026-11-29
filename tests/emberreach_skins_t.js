/* Ember Reach's skins (0.7.7), in node: the ship's UV table (skinuv.js) fits the hull the game makes, triangle for
   triangle, at both qualities; every other model takes its skin by its shape (meshes.js paint), inside its material's
   square: each station's parts and dock mouth, each surface building and pad, at full detail, none at low detail; a
   cylinder's strip runs along its length and its ends are capped; the four skins are there as data; who wears which.
     node tests/emberreach_skins_t.js */
const path = require('path'), fs = require('fs');
const W = path.join(__dirname, '..', 'apps/rudolf-emberreach/www'), req = n => require(path.join(W, n));
const U = req('skinuv.js'), Me = req('meshes.js'), Sc = req('scene.js'), Sf = req('surface.js'), Sh = req('ships.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 600) : '')) } };
const cover = m => { if (!m.t) return 0; let k = 0; for (let i = 0; i < m.t.length; i += 2) if (m.t[i] >= 0) k++; return k / (m.p.length / 3) };
const inside = m => { for (let i = 0; i < (m.t || []).length; i++) if (m.t[i] != -1 && (m.t[i] < 0 || m.t[i] > 1)) return false; return true };
try {
	const lens = [...new Set(Sh.ships().map(s => s.length))];
	ok('1. every hull, at high and low quality, has the ship\'s skin on every triangle, inside the atlas', lens.every(l => cover(Me.ship(l, 'high')) == 1 && cover(Me.ship(l, 'low')) == 1 && inside(Me.ship(l, 'high'))) && U.ship.length == Me.ship(20, 'high').p.length / 9 * 6, lens.length);
	const st = Object.keys(Sc.STATION).map(c => ({c, hi: Me.station(Sc.STATION[c], Sc.partsOf(c), 'hi'), lo: Me.station(Sc.STATION[c], Sc.partsOf(c), 'lo')}));
	ok('2. each station class: every part and its dock mouth skinned at full detail; nothing at low detail', st.every(x => x.hi.every(g => cover(g.mesh) == 1 && inside(g.mesh)) && x.lo.every(g => cover(g.mesh) == 0)), st.map(x => [x.c, x.hi.map(g => cover(g.mesh))]));
	const kinds = Object.keys(Sf.KIND), ports = kinds.flatMap(k => [1, 2, 3].map(sd => Sf.layout(k, sd * 104729)));
	const cov = ports.map(L => cover(Sf.meshes(L, 'hi'))), low = ports.map(L => cover(Sf.meshes(L, 'lo')));
	ok('3. surface ports: their buildings and pads skinned at full detail (all but the degenerate tops of domes), nothing at low', cov.every(c => c > 0.9) && low.every(c => c == 0), {cov: cov.map(c => +c.toFixed(3))});
	ok('4. the table holds only the ship (the rest go by shape)', Object.keys(U).join() == 'ship', Object.keys(U));
	/* a cylinder: its side's u goes round, its v along it (top at the top of the square), its ends in the cap square */
	const cy = Me.paint(Me.cylinder(10, 0, 100, 12, Me.COL.hull), 'hull', 'cyl', {r: 10, z0: 0, z1: 100}), sq = Me.MAT.hull, X0 = (sq % 4) * 512 / 2048, Y1 = 1 - Math.floor(sq / 4) * 512 / 2048;
	let along = true, caps = true;
	for (let i = 0; i < cy.p.length / 3; i++) { const z = cy.p[i * 3 + 2], nz = cy.n[i * 3 + 2], u = cy.t[i * 2], v = cy.t[i * 2 + 1]; if (u < X0 || u > X0 + 0.25 || v > Y1 || v < Y1 - 0.25) { along = false; break }
		if (Math.abs(nz) > 0.9) { if (v > Y1 - 0.18) caps = false } else if (Math.abs((Y1 - v) * 2048 / 506 - 3 / 506 - (1 - z / 100) * 0.75) > 0.02) along = false }
	ok('4b. a cylinder\'s strip runs along its length, its ends in the cap square, all inside its material', along && caps);
	const skins = ['civic', 'trade', 'own', 'military'].map(k => fs.readFileSync(path.join(W, 'skins', k + '.js'), 'utf8'));
	ok('5. the four skins are there as data (WebP), each a script that adds itself to EmberSkinData', skins.every((t, i) => t.includes("['" + ['civic', 'trade', 'own', 'military'][i] + "'] = 'data:image/webp;base64,UklGR")) && skins.every(t => t.length > 200000 && t.length < 900000), skins.map(t => t.length));
	const PL = fs.readFileSync(path.join(W, 'play.js'), 'utf8');
	ok('6. who wears which: the pilot and the wing their own; the Marshals and Hegemonies, Thrones, Directorates military (a navy its power\'s); Compacts, Collectives, free ports and pirates trade; the Rift and the Precursors none', /if \(n\.member != null\) return SKIN\.own/.test(PL) && /Hegemony\|Throne\|Directorate/.test(PL) && /Compact\|Collective/.test(PL) && /n\.role == 'riftborn'/.test(PL) && /p\.anchorage \|\| \(game\.star && game\.star\.rift\)\) return -1/.test(PL), null);
} catch (e) { N++; console.log('FAIL (error) ' + (e.stack || e)) }
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
