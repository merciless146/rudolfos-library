/* Rifthelm: the standing ship graveyards of the Rift's Wasteland systems (apps/rudolf-rifthelm/www/canisters.js YARD;
   docs/plan-rifthelm-ultra-worlds.md, Part 9, item 2): one to three fields for good, wrecks of both makes, the same for
   every pilot, what a pilot takes back over 30 game days; none in a system without a Wasteland world; in node.
     node tests/rifthelm_standing_t.js */
const path = require('path'), DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const C = req('canisters.js'), F = req('factions.js'), G = req('galaxy.js'), E = req('economy.js'), Ob = req('orbit.js'), Sv = req('save.js'), Me = req('meshes.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } };
try {
	const Y = C.YARD, S = G.sampleGalaxy(30000, 77), rift = S.map(G.riftOf), waste = rift.filter(s => G.wasteland(s)), rest = rift.filter(s => !G.wasteland(s));
	const all = waste.map(s => ({s, g: C.standing(s)})), fields = all.flatMap(x => x.g), wrecks = fields.flatMap(f => f.wrecks);
	ok('1. every system with a Wasteland world has one to three standing graveyards', waste.length > 100 && all.every(x => x.g.length >= 1 && x.g.length <= 3) && [1, 2, 3].every(n => all.some(x => x.g.length == n)), {systems: waste.length, fields: fields.length});
	ok('2. none in another system of the Rift, none in the normal galaxy, none at the Maw', rest.slice(0, 5000).every(s => !C.standing(s).length) && S.slice(0, 5000).every(s => !C.standing(s).length) && !C.standing(G.HEART).length && !C.standing(G.RIFT_HEART).length);
	ok('3. the first lies over a Wasteland world, the others over other worlds of the system while it has any', all.every(({s, g}) => { const pl = G.system(s).planets.filter(p => !p.moon), w = g.map(f => f.world); return (pl.find(p => p.name == w[0]) || {}).type == 'Wasteland' && w.every(n => pl.some(p => p.name == n)) && new Set(w).size == Math.min(w.length, pl.length) }));
	ok('4. each has four to seven wrecks of both makes: a great power\'s fleet and the Riftborn\'s, a large one of each', fields.every(f => f.wrecks.length >= 4 && f.wrecks.length <= 7 && f.wrecks.some(w => w.power == 'riftborn' && w.big) && f.wrecks.some(w => w.power != 'riftborn' && w.big) && f.wrecks.every(w => w.power == 'riftborn' || w.power == f.sides[0]) && F.byId(f.sides[0]).kind == 'major'));
	const rs = wrecks.filter(w => w.power == 'riftborn').length / wrecks.length;
	ok('5. about as many of the one as of the other', rs > 0.42 && rs < 0.58, rs);
	ok('6. each wreck with an id of its own, 8 to 24 t (a large one up to 38)', new Set(wrecks.map(w => w.id)).size == wrecks.length && wrecks.every(w => w.tons >= 8 && w.tons <= (w.big ? 38 : 24)));
	ok('7. the same ones each time, on any day, and listed with a war\'s graveyards (graveyards)', all.slice(0, 60).every(({s, g}) => [3, 400.5].every(d => { const l = C.graveyards(s, d, []); return JSON.stringify(l.filter(f => f.standing)) == JSON.stringify(g) && l.length >= g.length })));

	/* what is taken, and coming back */
	const w = wrecks.find(x => x.tons >= 20), m = {}, take = (n, day, who) => { const k = C.yardKey(w.id, who || 'p1', day); m[k] = (m[k] || 0) + n };
	const left = (day, who) => C.yardLeft(w, m, who || 'p1', day);
	ok('8. whole until somebody comes', left(100) == w.tons && C.yardLeft(w, null, 'p1', 100) == w.tons);
	take(1, 100.2); const one = left(100.3); take(9, 100.4);
	ok('9. what a pilot takes is gone from it', one == w.tons - 1 && left(100.5) == w.tons - 10, [one, left(100.5)]);
	const curve = []; for (let d = 100.5; d < 131; d += 0.5) curve.push(left(d));
	ok('10. it comes back evenly over 30 game days: never less from one day to the next, half of it after 15, all of it on the thirtieth and not before', curve.every((v, i) => !i || v >= curve[i - 1]) && Math.abs(left(115) - (w.tons - 5)) <= 1 && left(129.9) == w.tons - 1 && left(130) == w.tons && Y.back == 30, curve);
	ok('11. another pilot finds it whole: each has takings of their own', left(100.5, 'p2') == w.tons);
	take(5, 110); ok('12. takings of several days each come back in their own time', left(110.2) == w.tons - Math.ceil(10 * (1 - 10.2 / 30) + 5 * (1 - 0.2 / 30)) && left(135) == w.tons - 1 && left(140) == w.tons, [left(110.2), left(135)]);
	for (let i = 0; i < 60; i++) take(1, 150); ok('13. never less than nothing', left(150) == 0);
	{ const k = Object.keys(m).length; m['wreck|other'] = 3; m['rock:1'] = 2; C.yardPrune(m, 141); ok('14. old takings are dropped once they are back; nothing else is', k == 3 && Object.keys(m).sort().join() == [C.yardKey(w.id, 'p1', 150), 'rock:1', 'wreck|other'].sort().join(), Object.keys(m)) }
	/* the save */
	{ const mined = {}; mined[C.yardKey(w.id, 'p1', 200)] = 7; const gal = Sv.unpackGalaxy ? Sv.unpackGalaxy(JSON.parse(JSON.stringify(Sv.packGalaxy(Object.assign(Sv.newGalaxy ? Sv.newGalaxy(0) : {gv: 1, seq: 1, day: 200, slots: [], world: {}, cur: 0}, {}), {mined, markets: {}, warEvents: [], colonies: []}, 'p1', 200)))) : null;
		ok('15. the galaxy\'s save keeps it, with what else was taken anywhere', gal && gal.world.mined[C.yardKey(w.id, 'p1', 200)] == 7 && C.yardLeft(w, gal.world.mined, 'p1', 200.5) == w.tons - 7, gal && gal.world.mined) }

	/* the cargo */
	const count = pick => { const c = {}; let k = 0; for (const x of wrecks.filter(pick)) for (let i = 0; i < 60; i++) { const g = C.yardGood(x, i, 10); c[g] = (c[g] || 0) + 1; k++ } return {c, k} };
	const hum = count(x => x.power != 'riftborn'), rif = count(x => x.power == 'riftborn'), all2 = Object.keys(Object.assign({}, hum.c, rif.c));
	ok('16. the living\'s wrecks hold crafting\'s materials and the dearest goods; the Riftborn\'s, the Rift\'s own', Object.keys(hum.c).sort().join() == ['Beryllium', 'Diamond', 'Electronics', 'Gold', 'Lithium', 'Plutonium', 'Titanium'].join() && Object.keys(rif.c).sort().join() == ['Aetherium', 'Nullite', 'Plutonium', 'Voidglass'].join() && all2.every(g => E.GOODS[g]), [hum.c, rif.c]);
	ok('17. plutonium in one canister in fifteen of either: oftener than in a war\'s graveyard; never the Precursors\' relics', [hum, rif].every(o => Math.abs(o.c.Plutonium / o.k - 1 / 15) < 0.008) && Y.pu > C.GRAVE.puRift && !all2.includes('Precursor Relics'), [hum.c.Plutonium / hum.k, rif.c.Plutonium / rif.k]);
	ok('18. the same canister for every pilot, and another cargo the month after', wrecks.slice(0, 20).every(x => [0, 1, 2].every(k => C.yardGood(x, k, 5) == C.yardGood(x, k, 25))) && wrecks.slice(0, 40).some(x => [0, 1, 2, 3].some(k => C.yardGood(x, k, 5) != C.yardGood(x, k, 35))));
	{ const v = o => Object.entries(o.c).reduce((t, [g, n]) => t + E.GOODS[g] * n, 0) / o.k, war = (() => { const c = {}; let k = 0; for (const x of wrecks.slice(0, 200)) for (let i = 0; i < 60; i++) { const g = C.graveGood(x, i, false); c[g] = (c[g] || 0) + 1; k++ } return {c, k} })();
		ok('19. a canister here is worth more than one from a war\'s graveyard', v(hum) > 1.5 * v(war) && v(rif) > 2 * v(war), [v(hum), v(rif), v(war)].map(Math.round)) }

	/* the wreck of a Riftborn ship */
	{ const a = Me.wreck(120, 'low', 7), b = Me.wreck(120, 'low', 7, true), box = m => { let x = 0; for (const v of m.p) x = Math.max(x, Math.abs(v)); return x };
		ok('20. a Riftborn wreck is a Riftborn hull broken in two: a model of its own, about as long, whole triangles with colours', b.p.length != a.p.length && b.p.length % 9 == 0 && b.p.length > 900 && b.c.length == b.p.length / 3 * 4 && b.p.every(Number.isFinite) && box(b) > 50 && box(b) < 110, [a.p.length, b.p.length, box(b)]) }
	ok('21. a war\'s graveyards are as they were: fourteen days, three to five wrecks, their own keys', C.GRAVE.days == 14 && Ob.wreckKey('gy:x') == 'wreck|gy:x');
} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
