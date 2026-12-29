/* Rifthelm: the worlds that have maps, at every graphics setting (the owner, 2026-12-29: the maps at High too; the lower settings
   agree with the map about a world's sea, land and colour; the clouds thinned so that the ground always shows).
     node tests/rifthelm_worldsall_t.js */
const path = require('path'), WWW = path.join(__dirname, '../apps/rudolf-rifthelm/www');
const G = require(WWW + '/galaxy.js'), Me = require(WWW + '/meshes.js'), MW = require(WWW + '/mapworld.js'), Cd = require(WWW + '/clouds.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (x !== undefined ? ' - ' + JSON.stringify(x).slice(0, 600) : '')) } };
const A = G.sampleGalaxy(1500, 99), worlds = []; for (const s of A) for (const p of G.system(s).planets) worlds.push(p);
const mapped = worlds.filter(p => MW.setOf(p)), other = worlds.filter(p => !MW.setOf(p) && Cd.lookOf(p));
const body = (p, i) => ({src: p, type: p.type, seed: 1000 + i * 7});
/* points of a globe, evenly by area */
const pts = []; { let a = 5; const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, a | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 }; for (let i = 0; i < 3000; i++) { const z = r() * 2 - 1, an = r() * 6.2831853, q = Math.sqrt(1 - z * z); pts.push([q * Math.cos(an), q * Math.sin(an), z]) } }

/* ---------- without a map: the map's own colours, and as much sea ---------- */
ok('1. a world that has no map keeps the look it had: none of this for it', worlds.filter(p => !MW.setOf(p)).slice(0, 200).every((p, i) => Me.plainWorld(body(p, i)) === null) && Me.plainWorld({type: 'Desert', seed: 3}) === null);
{ const pick = mapped.filter(p => !p.locked && p.sea > 0.15 && p.sea < 0.85).slice(0, 40), off = pick.map((p, i) => { const w = Me.plainWorld(body(p, i)), W = MW.look(p); let wet = 0; for (const v of pts) { const c = w.colour(v), d = x => Math.hypot(c[0] - x[0], c[1] - x[1], c[2] - x[2]); if (Math.min(d(W.cols[0]), d(W.cols[1])) < 0.12 || (d(W.cols[7].map(x => x * 0.92)) < 0.05 && !w.land(v))) wet++ } return [p.sea, wet / pts.length] });
	/* (sea ice counts as sea here only where the place is no land; land ice is the same white, so the count is of water seen open or frozen) */
	const worst = Math.max(...off.map(o => Math.abs(o[0] - o[1])));
	ok('2. as much of it is sea as the world says (40 worlds, within 9 points of a hundred)', pick.length == 40 && worst < 0.09, [worst, off.slice(0, 6)]) }
{ const p = mapped.find(p => p.floraCol == 'teal' && p.flora && !p.locked) || mapped.find(p => p.flora && p.floraCol && p.floraCol != 'green' && !p.locked), w = Me.plainWorld(body(p, 1)), W = MW.look(p), near = (c, x) => Math.hypot(c[0] - x[0], c[1] - x[1], c[2] - x[2]);
	let plant = 0, old = 0; const oldC = Me.plainWorld && require(WWW + '/meshes.js'); for (const v of pts) { const c = w.colour(v); if (Math.min(near(c, W.cols[2]), near(c, W.cols[3])) < 0.13) plant++ }
	ok('3. its plants have the world\'s own colour (' + p.floraCol + '), as on its map', plant > 30, [p.type, p.floraCol, plant]) }
{ const p = mapped.find(p => p.type == 'Desert' && p.sea > 0.3 && !p.locked), w = p && Me.plainWorld(body(p, 2)), W = p && MW.look(p); let blue = 0; if (p) for (const v of pts) { const c = w.colour(v); if (c[2] > c[0] * 1.5 && c[2] > c[1]) blue++ }
	ok('4. a living desert with seas shows its seas at every setting, not one tan ball', !!p && blue / pts.length > p.sea * 0.6, p && [p.sea, blue / pts.length]) }
{ const p = mapped.find(p => !p.locked && p.sea > 0.3 && p.sea < 0.7), w = Me.plainWorld(body(p, 3)); let both = 0, land = 0, good = 0; for (const v of pts) { const l = w.land(v), s = w.settle(v); if (l) land++; if (s > 0.2) { good++; if (l) both++ } }
	ok('5. a city can stand only on its land, and towns where it is good to live', land > 300 && land < 2700 && good > 20 && both == good, [land, good, both]) }
{ const p = mapped.find(p => p.locked), L = [0, 1, 0], w = Me.plainWorld(body(p, 4), L), W = MW.look(p), white = c => Math.min(c[0], c[1], c[2]) > 0.75; let day = 0, night = 0, nd = 0, nn = 0;
	for (const v of pts) { const g = v[1], c = w.colour(v); if (g > 0.6) { nd++; if (white(c)) day++ } if (g < -0.85) { nn++; if (white(c)) night++ } }
	ok('6. a locked world\'s ice lies away from its star, by the way to the star it was given', W.ice >= 175 || (night / nn > 0.8 && day / nd < 0.2), [W.ice, day / nd, night / nn]) }
{ const m = Me.planet({src: mapped[0], type: mapped[0].type, seed: 11, name: 'x'}, 'low'), n = Me.planet({src: mapped[0], type: mapped[0].type, seed: 11, name: 'x'}, 'high');
	ok('7. the model: coarser at Low than at High, both with a place for cities at every point', m.p.length < n.p.length && m.t.length == m.p.length / 3 * 2 && m.t.every(v => v <= 1 && v >= -2)) }

/* ---------- the clouds ---------- */
{ const c = mapped.map(p => Cd.cover(p)), most = Math.max(...c), lk = mapped.filter(p => p.locked).map(p => Cd.cover(p));
	ok('8. a world drawn from a map never has more than ' + Cd.CLOUD.clear + ' of its sky in cloud (' + mapped.length + ' worlds); a locked one half of that', mapped.length > 100 && most <= Cd.CLOUD.clear + 1e-9 && most > Cd.CLOUD.clear * 0.9 && lk.length > 3 && Math.max(...lk) <= Cd.CLOUD.clear * Cd.CLOUD.lockedClear + 1e-9, [most, Math.max(...lk)]);
	ok('9. none of them is a whole veil: every one has a level to stand above', mapped.every(p => { const P = Cd.params(p, 200, 5); return !P || P.level > 0 }));
	const thin = mapped.filter(p => p.bars < 0.5 && !p.locked).map(p => Cd.cover(p)), thick = mapped.filter(p => p.bars > 4 && !p.locked && p.type != 'Wasteland').map(p => Cd.cover(p)), avg = a => a.reduce((x, y) => x + y, 0) / a.length;
	ok('10. and still more under thicker air', thin.length > 3 && thick.length > 3 && avg(thick) > avg(thin) + 0.08, [avg(thin), avg(thick)]);
	ok('11. the other worlds with air keep theirs: some are wholly veiled', other.some(p => Cd.cover(p) >= 0.995) && other.some(p => Cd.cover(p) > 0.6 && Cd.cover(p) < 0.995)) }

/* ---------- the map at High ---------- */
{ const calls = [], R = {maps: new Set(), setMap(id, t) { calls.push({id, w: t.w, h: t.h, mips: t.mips.length, first: t.mips[0].length}); this.maps.add(id); return true }, hasMap(id) { return this.maps.has(id) }};
	const p = mapped.find(p => !p.locked && p.type != 'Wasteland'), b = {name: 'w', src: p}, px = new Uint8Array(1024 * 512); for (let y = 0; y < 512; y++) for (let x = 0; x < 1024; x++) px[y * 1024 + x] = 128 + 100 * Math.sin(x / 80) * Math.cos(y / 50);
	const set = MW.setOf(p), list = {[set]: [{id: set + '-0001', set, n: 1, high: 0.5, rough: 0.4, craters: 0, volcanic: 0, locked: false, levels: [20, 50, 80, 110, 128, 150, 180, 210, 240]}]};
	const K = MW.keeper({maps: {list: async () => list, load: async id => ({id, w: 1024, h: 512, px})}, hash: G.hashStr, id: () => 'w1', age: () => 1e9, renderer: () => R, alive: () => true});
	const until = async (fine, test) => { for (let i = 0; i < 400; i++) { const m = K.of(b, true, fine); if (m && m.map && test(m.map)) return m.map; await new Promise(r => setTimeout(r, 10)) } return null };
	(async () => {
		const h = await until(false, m => m.half);
		ok('12. at High the graphics card gets the map half as fine each way (512 by 256), its pyramid one level shorter', !!h && calls.length == 1 && calls[0].w == 512 && calls[0].h == 256 && calls[0].first == 512 * 256 * 4, calls);
		const again = K.of(b, true, false); await new Promise(r => setTimeout(r, 50));
		ok('13. and it is not read again while the setting stays', calls.length == 1 && again.map.half);
		const u = await until(true, m => !m.half);
		ok('14. at Ultra the whole map replaces it (1024 by 512); the world is drawn from the half one until it is ready', !!u && calls.length == 2 && calls[1].w == 1024 && calls[1].mips == calls[0].mips + 1 && u.sea == h.sea, calls);
		const d = await until(false, m => m.half);
		ok('15. and back at High, the half one again', !!d && calls.length == 3 && calls[2].w == 512, calls);
		ok('16. the shader goes down the pyramid by how fine the map on the card is', /log2\(max\(mapW \* 82\.0 \* uMapC\.w, 1\.0\)\)/.test(MW.GLSL.main) && /gl\.uniform4f\(u\.uMapC, k\.flora, k\.wet, m\.seed, m\.half \? 0\.5 : 1\)/.test(require('fs').readFileSync(WWW + '/render.js', 'utf8')));
		console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
	})() }
