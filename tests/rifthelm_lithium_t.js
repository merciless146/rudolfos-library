/* Rifthelm: lithium and sodium (docs/plan-rifthelm-materials.md, Part 3; docs/plan-rifthelm-ultra-worlds.md, Part 8,
   item 5): two new mined goods, among the materials of the worlds and rings that would hold them, each from a draw of
   the world's own, on top of what the worlds, the rings and the markets had.
     node tests/rifthelm_lithium_t.js
   (That no world's other materials or numbers moved is rifthelm_worldfacts_t.js 1 and 2: 5,000 systems against main
   before, the two new materials left out of each list.) */
const path = require('path'), crypto = require('crypto');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const G = req('galaxy.js'), F = req('factions.js'), T = req('travel.js'), E = req('economy.js'), Rg = req('rings.js'), Sc = req('scene.js'), Mi = req('mining.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d ? ' - ' + d : '')) } };
const pct = x => (100 * x).toFixed(1) + '%', NEW = ['Lithium', 'Sodium'];

/* the goods */
ok('1. lithium and sodium are goods with a price (26 and 5 SU a tonne) and mined goods; the basket that defines the SU is as it was', E.GOODS.Lithium == 26 && E.GOODS.Sodium == 5 && NEW.every(g => E.MINED.includes(g)) && E.MINED.length == 13 && Math.abs(E.basketCost(g => E.GOODS[g]) - 1) < 1e-12 && !NEW.some(g => g in E.BASKET));

/* the worlds */
const S = G.sampleGalaxy(20000, 77), W = [], M = [];
for (const s of S) for (const p of G.system(s).planets) { W.push(p); for (const m of p.moons || []) M.push(m) }
const has = (p, g) => p.res.includes(g), share = (l, g) => l.filter(p => has(p, g)).length / l.length;
{
	const L = G.FACTS.lithium, Na = G.FACTS.sodium, rocky = W.filter(p => !p.gas), types = ['Desert', 'Barren', 'Exotic', 'Tundra', 'Ocean'];
	const again = []; for (const s of S.slice(0, 2000)) for (const p of G.system(s).planets) again.push(p);
	ok('2. the same world holds the same each time; the two come last in its list, once each', again.every((p, i) => p.res.join() == W[i].res.join()) && W.concat(M).every(p => { const i = p.res.findIndex(g => NEW.includes(g)); return i < 0 || (p.res.slice(i).every(g => NEW.includes(g)) && new Set(p.res).size == p.res.length) }));
	ok('3. no gas giant holds either, nor a moon with Titan\'s air', W.filter(p => p.gas).every(p => !has(p, 'Lithium') && !has(p, 'Sodium')) && M.filter(m => m.titan).every(m => !has(m, 'Lithium') && !has(m, 'Sodium')) && M.some(m => m.titan));
	const wet = t => rocky.filter(p => p.type == t && !p.dried), off = types.map(t => [t, share(wet(t), 'Lithium') - L[t], share(wet(t), 'Sodium') - Na[t], wet(t).length]);
	ok('4. how many worlds of a type hold each is as set (lithium likeliest on desert worlds, sodium on ocean worlds)', off.every(([, a, b, n]) => n > 300 && Math.abs(a) < 0.03 && Math.abs(b) < 0.035) && L.Desert > L.Barren && L.Barren > L.Ocean && Na.Ocean > Na.Desert && Na.Desert > Na.Barren, off.map(([t, a, b, n]) => t + ' ' + a.toFixed(3) + ' ' + b.toFixed(3) + ' /' + n).join(', '));
	const dried = rocky.filter(p => p.dried && p.type == 'Desert'), dt = rocky.filter(p => p.dried && p.type == 'Tundra');
	ok('5. a world that lost its water is half again as likely to hold them (its salt is left)', dried.length > 300 && Math.abs(share(dried, 'Lithium') - L.Desert * L.dry) < 0.05 && Math.abs(share(dried, 'Sodium') - Na.Desert * Na.dry) < 0.05 && dt.length > 300 && Math.abs(share(dt, 'Sodium') - Na.Tundra * Na.dry) < 0.05, dried.length + ' and ' + dt.length + ' dried');
	ok('6. about a quarter of rocky worlds hold lithium and three in ten sodium (the other materials: 29 to 30%); one moon in ten each', Math.abs(share(rocky, 'Lithium') - 0.235) < 0.03 && Math.abs(share(rocky, 'Sodium') - 0.3) < 0.03 && Math.abs(share(M.filter(m => !m.titan), 'Lithium') - 0.1) < 0.02 && Math.abs(share(M.filter(m => !m.titan), 'Sodium') - 0.1) < 0.02, pct(share(rocky, 'Lithium')) + ' ' + pct(share(rocky, 'Sodium')));
	const R = []; for (const s of S.slice(0, 6000)) for (const p of G.system(G.riftOf(s)).planets) R.push(p);
	const rr = R.filter(p => !p.gas);
	ok('7. the Rift\'s worlds hold them as the galaxy\'s do, beside the Rift\'s own', Math.abs(share(rr, 'Lithium') - share(rocky, 'Lithium')) < 0.02 && Math.abs(share(rr, 'Sodium') - share(rocky, 'Sodium')) < 0.02 && rr.some(p => has(p, 'Nullite') && has(p, 'Lithium')));
}
/* the rings */
{
	const ringed = W.filter(p => p.ring), kind = k => ringed.filter(p => p.ring == k), rs = (l, g) => l.filter(p => p.ringRes.includes(g)).length / l.length, L = G.FACTS.lithium.ring, Na = G.FACTS.sodium.ring;
	ok('8. a ring holds neither, one or both (ringRes), by its kind: lithium likeliest in a stone ring, sodium in an ice ring; a world without a ring has no list', W.filter(p => !p.ring).every(p => p.ringRes === null) && ringed.every(p => Array.isArray(p.ringRes) && p.ringRes.every(g => NEW.includes(g)))
		&& ['Stone', 'Ice', 'Metal'].every(k => kind(k).length > 1000 && Math.abs(rs(kind(k), 'Lithium') - L[k]) < 0.025 && Math.abs(rs(kind(k), 'Sodium') - Na[k]) < 0.025) && L.Stone > L.Ice && Na.Ice > Na.Metal, ['Stone', 'Ice', 'Metal'].map(k => k + ' ' + pct(rs(kind(k), 'Lithium')) + ' ' + pct(rs(kind(k), 'Sodium'))).join(', '));
	/* a real ring that holds lithium, in a scene, and the same ring without */
	let found = null;
	for (const s of S) { if (s.kind != 'star') continue; const p = G.system(s).planets.find(p => p.ring && p.ringRes.includes('Lithium') && !p.ringRes.includes('Sodium')); if (p) { found = {s, p}; break } }
	const sc = Sc.build(found.s, {day: 200, port: null}), b = sc.bodies.find(x => x.name == found.p.name), ring = Rg.ringOf(b, found.s), bare = Rg.ringOf(Object.assign({}, b, {ringRes: null}), found.s);
	ok('9. the scene carries what the ring holds to the ring', b.ringRes.join() == 'Lithium' && ring.res.join() == 'Lithium' && bare.res.length == 0 && ring.site.join() == bare.site.join() && ring.hotspots.filter(h => !h.lode).length == bare.hotspots.length);
	const B = ring.bands.filter(x => !x.gap), a = [], z = [];
	for (const band of B.slice(0, 4)) for (let ai = 0; ai < 120; ai++) { a.push(...Rg.cellRocks(ring, band, 0, ai)); z.push(...Rg.cellRocks(bare, bare.bands[band.i], 0, ai)) }
	const lode = a.filter(k => k.comp.Lithium), same = (x, y) => x.id == y.id && x.yield == y.yield && x.radius == y.radius && x.pos.join() == y.pos.join();
	const sum = c => Object.values(c).reduce((x, y) => x + y, 0), kept = (x, y) => Object.keys(y.comp).every(g => g in x.comp) && Object.keys(x.comp).length == Object.keys(y.comp).length + 1;
	ok('10. its asteroids: about one in twelve carries a lode of lithium, 15 to 35% of what it holds, its other goods still there; every other asteroid is as in the same ring without', a.length > 1000 && a.length == z.length && a.every((k, i) => same(k, z[i])) && Math.abs(lode.length / a.length - Rg.LODE.chance) < 0.025
		&& lode.every(k => k.comp.Lithium >= 0.15 && k.comp.Lithium <= 0.35 && Math.abs(sum(k.comp) - 1) < 0.03) && a.every((k, i) => k.comp.Lithium ? kept(k, z[i]) : JSON.stringify(k.comp) == JSON.stringify(z[i].comp)) && !a.some(k => k.comp.Sodium), lode.length + ' of ' + a.length);
	const f = Mi.fields(sc, found.s).find(x => x.id == 'ring:' + found.p.name), again = Mi.rocks(f, {}), again2 = Mi.rocks(f, {});
	ok('11. mined as any other good: the ring\'s site gives the same asteroids each visit, lodes and all', again.length > 0 && JSON.stringify(again.map(k => k.comp)) == JSON.stringify(again2.map(k => k.comp)));
}
/* the markets */
{
	/* (plutonium, materials Part 2, came after: a good of its own, and high-tech economies use uranium since, so those two are
	   left out here and are rifthelm_plutonium_t.js's; the figure is main's from before it, for the other 22) */
	const OLD = Object.keys(E.GOODS).filter(g => !NEW.includes(g) && g != 'Plutonium' && g != 'Uranium'), BEFORE = '325 a0baaf2d4a1bfea215652ee0c34f00f62ee99cf823d4f573aae3166cc7f522d2';
	const h = crypto.createHash('sha256'), mk = []; let ports = 0;
	for (const m of F.majors()) for (const s of G.starsNear(m.star.x, m.star.y, m.star.z, 2.5).slice(0, 40)) for (const q of T.portsAt(s, 300)) {
		const k = E.market(s, 300, {port: q}); ports++; mk.push({s, q, k});
		h.update(k.key + '|' + k.economyName + '|' + OLD.map(g => { const p = k.prices[g]; return [p.su.toPrecision(9), p.stock, p.demand, p.supplyCap, p.demandCap, p.buy, p.none].join(',') }).join(';') + '\n');
	}
	ok('12. no market\'s price, stock or demand of any other good has moved: 325 ports round the twelve capitals, compared with main before', OLD.length == 22 && ports + ' ' + h.digest('hex') == BEFORE, ports + ' ports, ' + OLD.length + ' goods');
	const sells = g => mk.filter(x => x.k.prices[g].supplyCap > 0), buys = g => mk.filter(x => x.k.prices[g].demandCap > 0);
	const worldOf = x => G.system(x.s).planets.find(p => p.name == x.q.world), mines = x => (x.k.economy.extraction || 0) > 0;
	ok('13. lithium and sodium are sold where they are mined: at ports with an extraction economy whose world (or, where the world has no ore, system) holds them (less what the port uses of them itself), and nowhere else', sells('Lithium').length > 3 && sells('Sodium').length > 3
		&& NEW.every(g => { const there = x => { const w = worldOf(x), ores = ((w && w.res) || []).filter(o => E.MINED.includes(o) && !NEW.includes(o)); return (ores.length ? w.res : G.system(x.s).planets.flatMap(p => p.res)).includes(g) };
			return sells(g).every(x => mines(x) && there(x)) && mk.filter(x => x.k.economy.extraction >= 0.2 && there(x) && !x.k.economy[g == 'Lithium' ? 'hightech' : 'industrial']).every(x => x.k.prices[g].supplyCap > 0) }), sells('Lithium').length + ' sell lithium, ' + sells('Sodium').length + ' sodium');
	ok('14. high-tech economies buy lithium and industrial ones sodium', buys('Lithium').length > 20 && buys('Lithium').every(x => x.k.economy.hightech > 0) && buys('Sodium').length > 20 && buys('Sodium').every(x => x.k.economy.industrial > 0) && buys('Lithium').some(x => x.k.prices.Lithium.buy && x.k.prices.Lithium.su > 26), buys('Lithium').length + ' buy lithium, ' + buys('Sodium').length + ' sodium');
	const one = sells('Lithium')[0], p = one.k.prices.Lithium, o = one.k.prices[Object.keys(one.k.prices).find(g => E.MINED.includes(g) && !NEW.includes(g) && one.k.prices[g].supplyCap > 0 && !(g in E.BULK.goods))];
	ok('15. a mining port sells as much lithium as one of its other ores, and under its base price', p.supplyCap == o.supplyCap && p.su < 26 * 1.1 && !p.none == (p.stock >= 1), p.supplyCap + ' t, ' + p.su.toFixed(1) + ' SU');
}
console.log(P + '/' + (P + N) + ' passed'); process.exit(N ? 1 : 0);
