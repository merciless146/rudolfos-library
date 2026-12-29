/* Rifthelm: the artificer (docs/plan-rifthelm-crafting.md, Part 1), in node: a system's main port and its technology level;
   who works where; what each level makes; the recipes (plutonium in all Precursor work, beryllium in power plants and
   internal modules, lithium in energy modules); a core module's by its hull's size; the making, all or nothing.
     node tests/rifthelm_artificer_t.js */
const path = require('path'), DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const G = req('galaxy.js'), T = req('travel.js'), At = req('artificer.js'), O = req('outfit.js'), S = req('ships.js'), Tr = req('trade.js'), Co = req('colonies.js'), F = req('factions.js'), E = req('economy.js'), Hg = req('hangar.js'), Sv = req('save.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } };
try {
	const day = 200, none = {}, of = s => At.system(none, s, T.portsAt(s, day), day);
	/* ---- where ---- */
	const caps = F.majors().map(m => of(m.star));
	ok('1. every capital is at technology level 5 and has an artificer, at its great port in space', caps.length == 12 && caps.every(a => a.level == 5 && a.artificer && !a.main.surface && a.main.capital), caps.map(a => a.level));
	const all = []; for (const m of F.majors().slice(0, 6)) for (const s of G.starsNear(m.star.x, m.star.y, m.star.z, 6).slice(0, 80)) { const a = of(s); if (a) all.push(Object.assign(a, {star: s})) }
	const share = all.filter(a => a.artificer).length / all.length, broke = all.filter(a => O.broker(a.main));
	ok('2. about one system in four near the powers has one, and every level is found', all.length > 150 && share > 0.18 && share < 0.4 && [1, 2, 3, 4, 5].every(l => all.some(a => a.level == l)), {n: all.length, share});
	ok('3. wherever a broker built things before, the artificer makes Precursor modules (level 4 or 5)', broke.length > 20 && broke.every(a => a.level >= 4 && a.artificer), broke.map(a => a.level));
	ok('4. the main port is the one in space where there is one; the level is whole, 1 to 5, and the same each time', all.every(a => { const ps = T.portsAt(a.star, day); return (!ps.some(q => !q.surface) || !a.main.surface) && a.level % 1 == 0 && a.level >= 1 && a.level <= 5 && of(a.star).level == a.level }));
	const two = [{id: 'surface:a:camp', surface: true, kind: 'camp', cls: 'trefoil'}, {id: 'surface:a:starport', surface: true, kind: 'starport', cls: 'bloom'}];
	ok('5. with none in space, the port with the most people; no port, no artificer', At.mainPort(F.majors()[0].star, two).kind == 'starport' && At.mainPort(F.majors()[0].star, []) === null && At.system(none, F.majors()[0].star, [], day) === null);
	/* the Rift and the Maw */
	const at = G.toRift([F.majors()[0].star.x, F.majors()[0].star.y, F.majors()[0].star.z]), anch = T.havensNear(at, 90).map(x => x.star), W = anch.find(s => G.wasteland(s)), R0 = anch.find(s => !G.wasteland(s));
	const w = of(W), r0 = of(R0), maw = At.levelOf(W, {id: 'orbital', maw: true, anchorage: true, cls: 'trefoil', waste: true});
	ok('6. an anchorage is at level 1, with none; in a Wasteland system at level 5; the Maw\'s port at 1', w.level == 5 && w.artificer && r0.level == 1 && !r0.artificer && maw == 1, {w: w.level, r: r0.level, maw});
	/* colonies */
	const st = all.find(a => a.level == 1).star, col = (port, facs) => { const c = {id: 'c1', star: {id: st.id, name: st.name, x: st.x, y: st.y, z: st.z}, port, world: G.system(st).planets[0].name, stage: 'done', opens: 0, pop: 1000, sponsor: F.majors()[0].id, builds: facs.map(f => ({fac: f, body: G.system(st).planets[0].name, done: true}))};
		return At.system({colonies: [c]}, st, [{id: 'orbital', cls: Co.PORTS[port].cls, colony: true, world: c.world}], day) };
	const cl = [col('outpost', []), col('station', []), col('station', ['research']), col('great', []), col('great', ['research', 'research'])].map(a => a.level);
	ok('7. a colony by what is built: an outpost 2, a station 3, with a research station 4, a great port 4, with two research stations 5', cl.join() == '2,3,4,4,5', cl);
	/* ---- what ---- */
	const alien = {id: 'alien', size: 2}, sh = {id: 'precursor', mod: 'shield', size: 4}, hull = {id: 'hull', hull: S.precursors()[0].id, size: 0};
	ok('8. alien modules from level 3, Precursor modules and weapons from 4, Precursor ships at 5', At.needs(alien) == 3 && At.needs(sh) == 4 && At.needs({id: 'precursor', mod: 'lance', size: 3}) == 4 && At.needs(hull) == 5 && At.makes(3) == 'alien modules' && At.makes(5) == 'alien modules, Precursor modules and weapons, and Precursor ships', [3, 4, 5].map(At.makes));
	const mods = O.PRECURSOR_MODS, g = (mod, z) => O.recipe({id: 'precursor', mod, size: O.CAT[mod].cat == 'core' ? 0 : z}, z).goods, z4 = mod => O.CAT[mod].cat == 'external' ? O.CAT[mod].sizes[0] : 4;
	ok('9. plutonium in every Precursor module, weapon and ship: half the size, rounded up; ships 4, 6, 8 and 10 t', mods.every(m => g(m, z4(m)).Plutonium == Math.ceil(z4(m) / 2)) && S.precursors().every(h => O.recipe({id: 'hull', hull: h.id}).goods.Plutonium == 2 * O.SIZE[h.size]));
	ok('10. beryllium twice the size in a power plant, once in internal modules, none in the rest', g('power', 4).Beryllium == 8 && ['shield', 'armour', 'relay'].every(m => g(m, 4).Beryllium == 4) && ['thrusters', 'maneuver', 'hyperdrive', 'needle', 'lance', 'needleG'].every(m => !g(m, z4(m)).Beryllium));
	ok('11. lithium in energy modules, and only there', ['power', 'hyperdrive', 'shield', 'relay', 'needle', 'needleG', 'lance'].every(m => g(m, z4(m)).Lithium == 2 * z4(m)) && ['thrusters', 'maneuver', 'armour'].every(m => !g(m, 4).Lithium));
	const tons = o => Object.values(o).reduce((a, b) => a + b, 0), med = S.precursors().find(h => h.size == 'M') || null;
	ok('12. the loads the plan gives: a size 4 power plant 53 t, thrusters 37 t, an M ship 261 t; all can be had (goods the game has)', tons(g('power', 4)) == 53 && tons(g('thrusters', 4)) == 37 && (!med || tons(O.recipe({id: 'hull', hull: med.id}).goods) == 261) && mods.every(m => Object.keys(g(m, z4(m))).every(x => E.GOODS[x] > 0)), [tons(g('power', 4)), tons(g('thrusters', 4))]);
	const pw = {id: 'precursor', mod: 'power', size: 0};
	ok('13. a core module\'s goods and fee go by its hull\'s size, 1 to 6', [1, 2, 3, 4, 5, 6].every(z => { const r = O.recipe(pw, z); return r.fee == 120000 * z && r.goods.Nullite == 3 * z }) && O.recipe(sh, 1).fee == 480000);
	ok('14. and recycling one gives back half of that size\'s, and its blueprint', [1, 3, 6].every(z => { const m = O.materials({id: 'power', size: z, grade: 'P'}), r = O.recipe(pw, z).goods; return m.blueprint.mod == 'power' && m.blueprint.size == 0 && Object.keys(r).every(k => m.goods[k] == Math.floor(r[k] / 2)) }));
	ok('15. the ruins\' alien modules take what they took', JSON.stringify(O.recipe({id: 'alien', size: 2})) == JSON.stringify({goods: {Artefacts: 6, Beryllium: 4, Electronics: 2}, fee: 120000}) && O.recipe({id: 'phaser', size: 3}).fee == 250000);
	/* ---- making ---- */
	const home = F.majors()[0], a5 = caps[0], small = S.ships().find(s => s.size == 'XS'), cor = S.hull('corsair');
	const pilot = (bps, goods, su) => { const p = Tr.newPlayer(home.id); p.wallet = {[home.currency.code]: su * E.rate(home.currency.code, day)}; p.cargo = Object.assign({}, goods); p.cost = {}; p.blueprints = bps; p.stored = []; return p };
	const place = Hg.placeOf(home.star, a5.main), ctx = (p, h) => ({port: a5.main, hull: h || cor, held: Tr.held(p), place, pay: fee => Tr.pay(p, fee * E.rate(home.currency.code, day), home.currency.code, day)});
	const same = (p, f) => { const b = JSON.stringify(p), r = f(); return {r, kept: JSON.stringify(p) == b} };
	let p = pilot([alien, Object.assign({}, pw)], O.recipe(pw, 1).goods, 1e6);
	const m1 = At.make(p, 1, a5, ctx(p, small)), left = p.wallet[home.currency.code] / E.rate(home.currency.code, day);
	ok('16. a power plant for a size 1 ship: 120,000 SU and its goods, once; the blueprint used up; the module in storage here', m1.ok && m1.module.id == 'power' && m1.module.size == 1 && m1.module.grade == 'P' && Math.abs(left - 880000) < 1 && !Object.keys(p.cargo).length && p.blueprints.length == 1 && p.blueprints[0].id == 'alien' && Hg.modulesAt(p, place, day).length == 1, {m1, left});
	const fits = O.install(small, O.stock(small), {cat: 'core', key: 'power'}, m1.module); ok('17. and it fits that ship', fits.ok, fits.why);
	p = pilot([sh], O.recipe(sh).goods, 1e6);
	const refs = {far: same(p, () => At.make(p, 0, a5, Object.assign(ctx(p), {port: {id: 'surface:x:camp'}}))), low: same(p, () => At.make(p, 0, Object.assign({}, a5, {level: 3}), ctx(p))), no: same(p, () => At.make(p, 0, Object.assign({}, a5, {artificer: false}), ctx(p))), which: same(p, () => At.make(p, 5, a5, ctx(p)))};
	p.cargo.Plutonium--; refs.short = same(p, () => At.make(p, 0, a5, ctx(p))); p.cargo.Plutonium++; p.wallet = {[home.currency.code]: 1}; refs.poor = same(p, () => At.make(p, 0, a5, ctx(p)));
	ok('18. refused, nothing is taken: another port, too low a level, no artificer, no such blueprint, a tonne short, no money; each says why', Object.values(refs).every(x => !x.r.ok && x.kept && x.r.why) && /technology level 4/.test(refs.low.r.why) && /1 t Plutonium/.test(refs.short.r.why), refs);
	p = pilot([sh, alien], Object.assign({}, O.recipe(sh).goods), 1e6); p.study = 1; const q0 = At.quote(p, sh, {level: 5, hull: cor, held: 0}), m2 = At.make(p, 0, a5, ctx(p));
	ok('19. a studied device takes a quarter off the fee, once', q0.fee == 360000 && q0.studied && m2.ok && p.study == 0 && Math.abs(p.wallet[home.currency.code] / E.rate(home.currency.code, day) - 640000) < 1 && At.quote(p, alien, {level: 5, hull: cor, held: 0}).fee == 120000, {q0, m2});
	p = pilot([hull], O.recipe(hull).goods, 1e8); const m3 = At.make(p, 0, a5, ctx(p)); ok('20. a Precursor ship at level 5', m3.ok && m3.hull == hull.hull && !p.blueprints.length, m3);
	p = pilot([hull], Object.assign({Iron: 1e5}, O.recipe(hull).goods), 1e8); const m4 = same(p, () => At.make(p, 0, a5, ctx(p))); ok('21. not if the cargo left would not fit its hold: said before anything is paid', !m4.r.ok && m4.kept && /won't fit/.test(m4.r.why), m4.r);
	/* ---- the save ---- */
	p = pilot([alien, sh, hull, pw], {}, 1000); p.study = 2; const back = Sv.unpackPlayer(JSON.parse(JSON.stringify(Sv.packPlayer(p))));
	ok('22. a save made before keeps its blueprints and its studied devices', back.blueprints.length == 4 && back.study == 2);
	ok('23. each kind of work says what it is better than', [alien, {id: 'phaser', size: 3}, sh, pw, hull, {id: 'precursor', mod: 'lance', size: 3}].every(b => At.better(b, cor).length > 15) && /size 3/.test(At.better(pw, cor)) && /23% stronger/.test(At.better(sh, cor)), [alien, sh, pw, hull].map(b => At.better(b, cor)));
} catch (e) { N++; console.log('FAIL (error) ' + (e.stack || e)) }
console.log(P + '/' + (P + N) + ' passed');
process.exit(N ? 1 : 0);
