/* Rifthelm: the ports of the Rift's Wasteland systems and what their yards and outfitters sell
   (docs/plan-rifthelm-ultra-worlds.md, Part 9, item 5): every hull and every module there is, and the Precursors' gear at
   very dear prices, the one place it is sold; a colony's port too once it has a yard or outfitters; every other port as it
   was; in node.
     node tests/rifthelm_wastemarket_t.js */
const path = require('path'), DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www'), req = n => require(path.join(DIR, n));
const G = req('galaxy.js'), T = req('travel.js'), Hg = req('hangar.js'), O = req('outfit.js'), S = req('ships.js'), Tr = req('trade.js'), Co = req('colonies.js'), Cr = req('carriers.js'), F = req('factions.js'), E = req('economy.js'), Ins = req('insurance.js');
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 700) : '')) } };
try {
	const lk = id => G.inRealm('rift', () => G.lookup(id, null)), at = G.toRift([F.majors()[0].star.x, F.majors()[0].star.y, F.majors()[0].star.z]);
	const anch = T.havensNear(at, 90).map(x => x.star), W = anch.find(s => G.wasteland(s)), R0 = anch.find(s => !G.wasteland(s)), day = 40.5;
	const port = T.portsAt(W, day)[0], plain = T.portsAt(R0, day)[0];
	ok('1. an anchorage in a system with a Wasteland world knows it, another does not', port.anchorage && port.waste === true && plain.anchorage && !plain.waste, [port, plain]);
	const sv = Hg.services(port), sp = Hg.services(plain);
	ok('2. it has a full yard and full outfitters; another anchorage has an outpost station\'s outfitters and no yard, as before', sv.yard == 'Capital' && sv.outfit.maxSize == 7 && sv.outfit.grades == 'CBA' && sv.precursor && sv.storage && sp.yard === null && sp.outfit.maxSize == 2 && !sp.precursor && !Tr.yard(plain, R0, day).length);

	/* hulls */
	const yd = Tr.yard(port, W, day);
	ok('3. every hull there is, the living\'s forty and the Precursors\' four, all priced in SU', S.ships().every(s => yd.some(x => x.ship.id == s.id)) && S.precursors().every(s => yd.some(x => x.ship.id == s.id)) && yd.length == S.ships().length + S.precursors().length && yd.every(x => x.price.currency == 'SU' && x.price.low > 0 && x.price.high >= x.price.low), yd.length);
	const cost = h => O.making({id: 'hull', hull: h.id});
	ok('4. a Precursor hull is very dear: at least five times what the artificer\'s making of it costs, goods and fee, and three times its worth', S.precursors().every(h => { const x = yd.find(y => y.ship.id == h.id); return x.price.low >= 5 * cost(h) - 1 && x.price.low >= 3 * h.value - 1 }), S.precursors().map(h => [h.name, O.dearHull(h), cost(h)]));
	/* modules */
	const big = S.ships().find(s => s.id == 'tyrant'), slots = h => { const L = O.layout(h); return [...L.core.map(key => ({cat: 'core', key})), ...L.internal.map((z, i) => ({cat: 'internal', i})), ...L.external.map((z, i) => ({cat: 'external', i})), ...Array.from({length: L.utility}, (_, i) => ({cat: 'utility', i}))] };
	const sold = (h, q, s) => slots(h).flatMap(sl => O.offers(h, sl, q, s.id)), key = m => m.id + ':' + m.size + ':' + m.grade;
	const has = new Set(S.ships().concat(S.precursors()).flatMap(h => sold(h, port, W)).map(key));
	const want = []; for (const [id, c] of Object.entries(O.CAT)) { if (c.unique || c.ruins || c.precursor || (c.big && !O.BIGSW.on)) continue;   /* (a big ship's own modules are offered with the big ships' switch: Part 7) */ const [a, b] = c.cat == 'core' ? [1, 6] : c.sizes || [0, 0]; for (let z = a; z <= b; z++) for (const g of c.grades) want.push(key({id, size: z, grade: g})) }
	ok('5. every module the living make, in every size and grade', want.length > 150 && want.every(k => has.has(k)), want.filter(k => !has.has(k)));
	const P0 = ['power', 'thrusters', 'maneuver', 'hyperdrive'].flatMap(id => [1, 2, 3, 4, 5, 6].map(z => key({id, size: z, grade: 'P'}))).concat(['shield', 'armour'].flatMap(id => [1, 2, 3, 4, 5, 6].map(z => key({id, size: z, grade: 'P'}))), [1, 2, 3, 4, 5].map(z => 'relay:' + z + ':P'), ['needle:1:P', 'needleG:1:P', 'lance:3:P']);
	ok('6. the Precursors\' work: each core module, shield, armour, relay booster and weapon a blueprint makes', P0.every(k => has.has(k)) && [...has].filter(k => /:P$/.test(k)).length == P0.length, P0.filter(k => !has.has(k)).concat([...has].filter(k => /:P$/.test(k) && !P0.includes(k))));
	ok('7. and the alien modules only a ruin\'s blueprint makes; never the cloaking device, which is a pilot\'s own', ['alien:2:A', 'alien:3:A', 'alien:4:A', 'phaser:3:A'].every(k => has.has(k)) && ![...has].some(k => /^cloak/.test(k)));
	const gear = S.ships().concat(S.precursors()).flatMap(h => sold(h, port, W)).filter(m => m.grade == 'P' || O.CAT[m.id].ruins);
	ok('8. each at five times or more what its blueprint\'s making costs, and three times its worth or more; what a pilot sells one for is far less', gear.every(m => m.price >= 5 * O.making(m) - 1 && m.price >= 3 * O.price(m) - 1 && O.price(m) * 0.8 < m.price * 0.3), gear.slice(0, 4));
	ok('9. the living\'s modules at their usual price', S.ships().slice(0, 12).flatMap(h => sold(h, port, W)).filter(m => m.grade != 'P' && !O.CAT[m.id].ruins).every(m => m.price == O.price(m)));
	/* what is made can be flown */
	{ const h = S.hull('corsair'), fit = O.stock(h), m = O.offers(h, {cat: 'core', key: 'power'}, port, W.id).find(x => x.grade == 'P'), r = O.install(h, fit, {cat: 'core', key: 'power'}, {id: m.id, size: m.size, grade: m.grade});
		ok('10. one bought fits as one built does, and the save takes it', r.ok && O.valid(h, r.fit) && O.derive(h, r.fit).power.out > O.derive(h, fit).power.out, r) }

	/* nowhere else */
	const M0 = F.majors()[0], cap = {cls: 'halo', id: 'orbital', world: M0.home.name, owner: M0.id, capital: true}, every = [cap, plain, {cls: 'lantern'}, {cls: 'bloom'}, {surface: true, kind: 'starport'}, {surface: true, kind: 'field'}];
	ok('11. nowhere else: no other port sells any of it, a capital\'s included, and no yard this side of the Maw a Precursor hull', every.every(q => [big, S.hull('corsair'), S.hull('wren')].every(h => !sold(h, q, q == plain ? R0 : M0.star).some(m => m.grade == 'P' || O.CAT[m.id].ruins))) && !Tr.yard(cap, M0.star, day).some(x => x.ship.precursor) && !Tr.yard(cap, M0.star, day).some(x => x.price.currency == 'SU'));
	ok('12. a port of the normal galaxy never has the mark', F.majors().slice(0, 6).every(m => T.portsAt(m.star, day).every(q => !q.waste)));

	/* a colony there */
	const col = (port, more) => { const w = G.system(W).planets.find(p => !p.gas), wd = w.name; return {colonies: [Object.assign({id: W.id, star: {id: W.id, name: W.name, at: [W.x, W.y, W.z]}, sponsor: null, independent: true, port, world: wd, stage: 'done', opens: 1, builds: [], site: {world: wd, lat: 10, lon: 20, seed: 5}, points: {t2: 1, t3: 0}, pop: 5000}, more)]} };
	const inSpace = k => T.portsAt(W, day, Co.portOf(col(k), W, day))[0], onGround = k => Co.groundPorts(col(k), W, day);
	const kinds = Object.keys(Co.PORTS), space = kinds.filter(k => !Co.PORTS[k].surface), ground = kinds.filter(k => Co.PORTS[k].surface);
	const st = space.map(k => [k, Hg.services(inSpace(k))]), gr = ground.map(k => [k, onGround(k).map(q => [q.kind, Hg.services(q)])]);
	ok('13. a colony\'s port in space there stocks all of it, whatever its size', st.length >= 3 && st.every(([, s]) => s.yard == 'Capital' && s.precursor), st.map(([k, s]) => [k, s.yard]));
	ok('14. and one on the ground once it has a yard or outfitters: a settlement or a starport, not an outpost, which has neither', gr.every(([k, l]) => l.length && l.every(([kind, s]) => ['outpost', 'camp', 'base'].includes(kind) ? !s.outfit && !s.yard : s.yard == 'Capital' && s.precursor)) && gr.some(([, l]) => l.some(([, s]) => s.precursor)) && gr.some(([, l]) => l.some(([, s]) => !s.outfit)), gr.map(([k, l]) => [k, l.map(([kd, s]) => [kd, s.yard])]));
	{ const Q = {colonies: col('station').colonies.map(c => Object.assign(c, {id: R0.id, star: {id: R0.id, name: R0.name, at: [R0.x, R0.y, R0.z]}, world: G.system(R0).planets[0].name}))}, q = T.portsAt(R0, day, Co.portOf(Q, R0, day))[0];
		ok('15. a colony elsewhere in the Rift is as it was: no Precursor work, and no yard\'s ships in the Rift', q && q.colony && !q.waste && !Hg.services(q).precursor && !Tr.yard(q, R0, day).length) }

	/* buying a hull */
	const pilot = su => { const p = Tr.newPlayer(M0.id), c = M0.currency.code; p.wallet = {[c]: su * E.rate(c, day)}; p.ship.model = 'corsair'; return p };
	{ const rich = pilot(1e8), w0 = Tr.walletSU(rich, day), r = Tr.buyShip(rich, 'corsair', 'anomalocaris', W, day, port), spent = w0 - Tr.walletSU(rich, day), q = yd.find(x => x.ship.id == 'anomalocaris').price;
		ok('16. a Precursor hull bought there: paid in SU through the free traders, the old ship in part-exchange', r.ok && rich.ship.model == 'anomalocaris' && spent > (q.low + q.high) / 2 - S.hull('corsair').priceSU[1] && spent < (q.low + q.high) / 2 / 0.92, [r, spent, q]);
		const back = Tr.tradeIn(S.hull('anomalocaris'), W, day), there = Tr.tradeIn(S.hull('anomalocaris'), M0.star, day);
		ok('17. and what it fetches in part-exchange is its worth\'s share, there as anywhere: never the price asked for it', back.currency == 'SU' && back.amount < q.low * 0.3 && Math.abs(there.amount / E.rate(there.currency, day) - back.amount) / back.amount < 0.02, [back, there]);
		const poor = pilot(5e6), no = Tr.buyShip(poor, 'corsair', 'anomalocaris', W, day, port), here = Tr.buyShip(pilot(1e9), 'corsair', 'anomalocaris', R0, day, plain), old = Tr.buyShip(pilot(1e9), 'corsair', 'anomalocaris', M0.star, day);
		ok('18. not without the money, and not at a port that does not sell it', !no.ok && poor.ship.model == 'corsair' && !here.ok && !old.ok, [no, here, old]) }
	ok('19. a fleet carrier is still sold only by a power\'s own great yards', !Cr.sellsCarriers(port) && Cr.sellsCarriers(cap));
	/* making costs: the recipe's own figures */
	{ const rc = O.recipe({id: 'precursor', mod: 'shield', size: 4}), goods = Object.entries(rc.goods).reduce((t, [g, n]) => t + n * E.GOODS[g], 0);
		ok('20. the making is counted from the artificer\'s recipe: its fee and its goods at their base value', O.making({id: 'shield', size: 4, grade: 'P'}) == rc.fee + goods && O.DEAR.make == 5 && O.dear({id: 'shield', size: 4, grade: 'P'}) >= 5 * (rc.fee + goods)) }
	{ const share = [...T.havens()].map(lk).filter(s => s && G.wasteland(s)).length;
		ok('21. there are such anchorages to find without building a colony: some dozens of the Rift\'s 1,600', share > 50 && share < 160, share) }
} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
