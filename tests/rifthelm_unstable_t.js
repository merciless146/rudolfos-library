/* Rifthelm's unstable ground (L4.4, docs/plan-rifthelm-sites.md: unstable.js, terrain.js pits), in node: where the hollows
   lie and how often, that no layout moved, the pits in the ground, the record and its save, what an undercroft holds, words.
     node tests/rifthelm_unstable_t.js */
const path = require('path'), DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = f => require(path.join(DIR, f));
const U = req('unstable.js'), St = req('sites.js'), Te = req('terrain.js'), Ar = req('artifacts.js'), Sv = req('save.js'), X = req('explore.js'), Tr = req('trade.js'), F = req('factions.js'), TW = req('travelwords.js'), G = req('galaxy.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 900) : '')) } };
const nrm = v => { const l = Math.hypot(...v); return v.map(x => x / l) };
try {
	const styles = Object.keys(St.STYLES), mk = (kind, i, o) => Object.assign({kind, id: 'site:W' + i + ':' + kind, seed: (i * 2654435761 + 11) >>> 0, radius: St.SITES[kind].r[0] + (St.SITES[kind].r[1] - St.SITES[kind].r[0]) * ((i * 7919) % 1000) / 999, age: kind == 'precursor' ? 0 : 1 + (i % 80) / 10, style: kind == 'precursor' ? 'precursor' : kind == 'outlier' ? 'relay' : styles[i % 5], stone: [0.6, 0.55, 0.45], Ts: 250}, o);
	const count = (kind, o) => { let st = 0, loose = 0, hol = 0; const all = []; for (let i = 0; i < 1500; i++) { const x = mk(kind, i, o), Lo = St.layout(x), hs = U.hollows(x, Lo); st += Lo.structs.length; loose += Lo.structs.filter(q => q.loose).length; hol += hs.length; all.push({x, Lo, hs}) } return {st, loose, hol, all} };
	const f = count('field'), ice = count('field', {Ts: 100}), hot = count('field', {Ts: 400}), moon = count('outlier', {giantMoon: true}), pre = count('precursor');
	ok('1. one structure in four stands beside a hollow; twice as often on ice and giants\' moons, half as often where it is hot', Math.abs(f.loose / f.st - 0.25) < 0.02 && Math.abs(ice.loose / ice.st - 0.5) < 0.025 && Math.abs(moon.loose / moon.st - 0.5) < 0.03 && Math.abs(hot.loose / hot.st - 0.125) < 0.02, {f: f.loose / f.st, ice: ice.loose / ice.st, moon: moon.loose / moon.st, hot: hot.loose / hot.st});
	const share = [f, ice, hot, moon, pre].map(c => c.hol / c.loose);
	ok('2. nearly every one of them has room for it beside it', share.every(k => k > 0.9), share);
	const hs = [f, ice, hot, moon, pre].flatMap(c => c.all.flatMap(({x, Lo, hs}) => hs.map(h => ({x, Lo, h}))));
	ok('3. 40 to 90 m across, 20 to 60 m deep, 3 to 8 s after touchdown', hs.every(({h}) => h.r >= 20 && h.r <= 45 && h.depth >= 20 && h.depth <= 60 && h.after >= 3 && h.after <= 8) && Math.min(...hs.map(a => a.h.r)) < 22 && Math.max(...hs.map(a => a.h.r)) > 43);
	const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
	ok('4. up to its structure\'s foot and under nothing: clear of every structure, guardian and other hollow, of the plazas and the vault with the ground levelled round them, and inside the site', hs.every(({Lo, h}) => { const own = Lo.structs.find(s => s.n == h.n); return Math.abs(d2(own.c, h.c) - own.r - h.r - U.UG.gap) < 1e-6 && [...Lo.structs, ...Lo.wardens].every(o => d2(o.c, h.c) >= o.r + h.r) && Lo.plazas.every(p => d2(p.c, h.c) >= p.r * 1.5 + 9 + h.r) && d2(Lo.vault.c, h.c) >= Lo.vault.r * 1.3 * 1.5 + 9 + h.r && Math.hypot(...h.c) + h.r <= Lo.radius }) && [f, ice, pre].every(c => c.all.every(a => a.hs.every((h, i) => a.hs.every((k, j) => i == j || d2(h.c, k.c) >= h.r + k.r)))));
	ok('5. the same every time, and working them out moves no layout', (() => { const x = mk('field', 5, {Ts: 100}), Lo = St.layout(x), was = JSON.stringify(Lo); return JSON.stringify(U.hollows(x, Lo)) == JSON.stringify(U.hollows(x, St.layout(x))) && JSON.stringify(Lo) == was })());
	ok('6. wrecks have none', U.hollows({kind: 'hulk', id: 'h', seed: 1}, {hull: {}}).length == 0);

	/* the ground */
	const b = {name: 'Pit test moon', kind: 'planet', radius: 1.4e5, type: 'Rock', seed: 3}, dir = nrm([0.4, 0.8, -0.2]), R = b.radius, e = nrm([-dir[1], dir[0], 0]), at = m => nrm(dir.map((v, i) => v + e[i] * m / R)), was = [0, 10, 20, 27, 35, 60, 300].map(m => Te.height(b, at(m))), bound0 = Te.bound(b);
	const pit = {dir, r: 30, floor: 21, depth: 44};
	ok('7. a pit put into a world\'s ground: said once', Te.setPits(b, [pit]) === true && Te.setPits(b, [pit]) === false);
	const now = [0, 10, 20, 27, 35, 60, 300].map(m => Te.height(b, at(m))), drop = was.map((h, i) => h - now[i]);
	ok('8. lower by its depth on its floor, part of it on its wall, and nothing changed past its edge', [0, 1, 2].every(i => Math.abs(drop[i] - 44) < 1e-6) && drop[3] > 5 && drop[3] < 40 && [4, 5, 6].every(i => drop[i] == 0), drop);
	ok('9. the height\'s bound allows for it, and the terrain a coarse grid is made of leaves it out', Te.bound(b) >= bound0 + 44 && Te.height(b, dir, 100) - now[0] > 20, [bound0, Te.bound(b)]);
	const fc = Te.faceOf(dir), tile = L => { const n = 1 << L; return {f: fc.f, L, i: Math.floor((fc.u + 1) / 2 * n), j: Math.floor((fc.v + 1) / 2 * n)} }, top = Te.maxLevel(b), T1 = tile(top);
	ok('10. the tiles that show it are known: the fine ones over it, not the coarse ones nor those elsewhere', Te.showsPit(b, T1, 16, pit) && !Te.showsPit(b, tile(2), 16, pit) && !Te.showsPit(b, {f: T1.f, L: top, i: T1.i + 4, j: T1.j}, 16, pit) && !Te.showsPit(b, {f: (T1.f + 1) % 6, L: top, i: 3, j: 3}, 16, pit));
	const low = m => { let lo = Infinity; for (let i = 0; i < m.mesh.p.length; i += 3) { const p = [0, 1, 2].map(k => m.mesh.p[i + k] + m.centre[k]); lo = Math.min(lo, Math.hypot(...p) - R) } return lo };
	const with1 = low(Te.build(b, T1, 16)); Te.setPits(b, []); const without = low(Te.build(b, T1, 16));
	ok('11. what is drawn is what is hit: such a tile\'s mesh goes down with it, and comes back whole when the pit is taken out (another pilot\'s game)', without - with1 > 25 && was.every((h, i) => h == Te.height(b, at([0, 10, 20, 27, 35, 60, 300][i]))), [with1, without]);

	/* the record */
	const Pl = Tr.newPlayer(F.majors()[0].id), star = {id: 'n:1:2:3', x: 1, y: 2, z: 3}, site = mk('field', 5), rec = X.siteSeen(Pl, star, site, false, 200).rec;
	ok('12. the record: a pit opens once; its undercroft is surveyed once, and only when it is open', !U.isOpen(rec, 3) && !U.done(rec, 3) && U.open(rec, 3) && !U.open(rec, 3) && U.isOpen(rec, 3) && !U.isOpen(rec, 2) && U.done(rec, 3) && !U.done(rec, 3) && U.isDone(rec, 3) && rec.b === 0, rec);
	const trip = p => Sv.unpackPlayer(JSON.parse(JSON.stringify(Sv.packPlayer(p)))), key = X.siteKey(star.id, site.id), back = trip(Pl).explore.site;
	ok('13. saved and back; an older record without them stays; an unsound one is dropped, and only that one', back[key].c === 4 && back[key].u === 4 && (() => { const s = Pl.explore.site; s.old = {d: 1, b: 3, s: 0, f: 0, k: 'field'}; s.bad = {d: 1, b: 3, s: 0, f: 0, k: 'field', c: 999}; s.bad2 = {d: 1, b: 3, s: 0, f: 0, k: 'field', u: 'x'}; const k = Object.keys(trip(Pl).explore.site); return k.length == 2 && k.includes('old') && k.includes(key) })());
	ok('14. an undercroft\'s data is not a structure\'s: the site\'s worth is what it was', St.dataWorth(site, rec.b) == 0);

	/* what lies below */
	const t = [], tp = []; let finds = 0; for (let i = 0; i < 3000; i++) { const x = mk('field', i); t.push(U.croft(x, 1)); tp.push(U.croft(mk('precursor', i), 1)); if (Ar.findAt(x, 'u1')) finds++ }
	ok('15. an undercroft holds 2 to 4 t of Artefacts (a Precursor site\'s 1 or 2 t of their relics), and a find one time in three', [2, 3, 4].every(k => t.some(c => c.tons == k)) && t.every(c => c.good == 'Artefacts' && c.tons >= 2 && c.tons <= 4) && tp.every(c => c.good == 'Precursor Relics' && c.tons >= 1 && c.tons <= 2) && Math.abs(finds / 3000 - 1 / 3) < 0.03, finds / 3000);
	const fx = Array.from({length: 40}, (_, i) => mk('field', i)).find(x => Ar.findAt(x, 'u1')), a = Ar.make(star.id, fx, 'u1', null); Ar.add(Pl, a);
	ok('16. its find is one of its own, named, saved and back; the structures\' and the vault\'s are what they were', /^the /.test(Ar.nameOf(a)) && !Ar.add(Pl, a) && trip(Pl).artifacts.some(q => q.n == 'u1') && G.rng(G.hashStr('find:' + fx.id + ':1:' + fx.seed))() < 1 / 6 == !!Ar.findAt(fx, 1), a);
	const tris = [f, pre].map(c => c.all.flatMap(({x, Lo, hs}) => hs.slice(0, 1).map(h => St.pieceMesh({parts: U.parts(x, Lo, h)}, 'hi').count())).slice(0, 200)).map(l => Math.max(...l)), full = [...f.all, ...pre.all, ...ice.all].slice(0, 2500).map(({x, Lo, hs}) => St.meshes(Lo, 'hi').count() + hs.reduce((n, h) => n + St.pieceMesh({parts: U.parts(x, Lo, h)}, 'hi').count(), 0));
	ok('17. it is drawn, and a site with every pit open keeps to its triangles', tris.every(n => n > 50 && n < 200) && Math.max(...full) <= St.BUDGET.hi, [tris, Math.max(...full)]);
	ok('18. its words are in every language', ['LOOSE GROUND', 'The ground rumbles', 'The ground gives way'].every(w => TW.WORDS[w] && TW.CODES.every(c => TW.WORDS[w][c])));
} catch (e) { N++; console.log('FAIL (error) ' + (e.stack || e)) }
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
