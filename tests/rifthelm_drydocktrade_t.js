/* Rifthelm: a colony's drydock lifts its port's trade by 5% (colonies.js tradeLift; docs/plan-rifthelm-drydock-sectors.md Part 8,
   item 3: "the traffic's, which brings the port's market its big freighters").     node tests/rifthelm_drydocktrade_t.js */
const D0 = '../apps/rudolf-rifthelm/www/', Co = require(D0 + 'colonies.js'), G = require(D0 + 'galaxy.js');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' - ' + JSON.stringify(x))) };
const star = G.starsNear(150, 20, 10, 8).find(s => G.system(s).planets.length >= 3), world = Co.portWorld(star), near = (a, b) => Math.abs(a - b) < 1e-6;
const col = (extra, builds) => Object.assign({id: star.id, star: {id: star.id, name: star.name, at: [star.x, star.y, star.z]}, sponsor: null, independent: true, port: 'station', world, stage: 'done', need: {}, got: {}, builds: builds || [], points: {t2: 1, t3: 0}, opens: 10, paid: 10, last: 10, pop: 40000, treas: 3000}, extra || {});
const fac = (f, done) => ({id: 'b-' + f, fac: f, body: world, where: 'orbit', need: {}, got: {}, done: done !== false, finished: 12});
const trade = c => Co.tradeOf(c, Co.stats(c, star)), base = c => { const st = Co.stats(c, star); return c.pop * 2 + 5000 * (1 + st.facilities) };
const Fd = Co.FAC.drydock;
ok('1. the Drydock\'s gift is trade: 5% (a starting value), and no wealth of its own any more', Fd.trade === 0.05 && Fd.wealth === undefined && Fd.drydock && Fd.t == 4000 && Fd.tier == 2, Fd);
const plain = col(), yard = col(null, [fac('industrial')]);
ok('2. a colony without a drydock trades as before: its people and its facilities, nothing added', Co.tradeLift(plain) === 1 && Co.stats(plain, star).lift === 1 && trade(plain) === 40000 * 2 + 5000 && trade(yard) === 40000 * 2 + 10000 && Co.tradeLift(yard) === 1, [trade(plain), trade(yard)]);
const asFac = col(null, [fac('drydock')]);
ok('3. a drydock built as a facility: the port\'s trade is 5% more than the same colony\'s would be (the drydock counted among its facilities as any other)', Co.hasDrydock(asFac) && Co.tradeLift(asFac) === 1.05 && Co.stats(asFac, star).lift === 1.05 && near(trade(asFac), base(asFac) * 1.05) && near(trade(asFac), (40000 * 2 + 10000) * 1.05), [trade(asFac), base(asFac)]);
const withIt = col({dry: 'built'});
ok('4. a drydock built alongside the port gives the same 5%: before, that way gave nothing at all', Co.hasDrydock(withIt) && near(trade(withIt), trade(plain) * 1.05), [trade(withIt), trade(plain)]);
ok('5. not while it is still being built: neither ordered as a facility nor in the port\'s own order', Co.tradeLift(col(null, [fac('drydock', false)])) === 1 && Co.tradeLift(col({dry: 'with'})) === 1 && Co.tradeLift(null) === 1);
{ const sh = Co.COL.indep.share, pay = c => Co.payment(c, star), w = c => Co.stats(c, star).wealth, want = c => Math.round(trade(c) * (sh[0] + (sh[1] - sh[0]) * w(c)));
	ok('6. the architect\'s pay follows the trade: a season\'s pay with a drydock is 5% more than without (the same wealth), to the SU', pay(withIt) == want(withIt) && pay(plain) == want(plain) && near(w(withIt), w(plain)) && Math.abs(pay(withIt) - pay(plain) * 1.05) <= 1 && pay(withIt) > pay(plain), [pay(withIt), pay(plain)]) }
{ const a = col(), b = col({dry: 'built'}), Pa = {colonies: [a], defence: [], wallet: {}, rep: {}}, Pb = {colonies: [b], defence: [], wallet: {}, rep: {}}; Co.grow(Pa, a, 41); Co.grow(Pb, b, 41);
	const ga = a.treas - 3000, gb = b.treas - 3000;
	ok('7. and so does the treasury: a season puts its share of the trade in, 5% more with the drydock', a.paid == 40 && b.paid == 40 && ga > 0 && Math.abs(gb - ga * 1.05) <= 1.5 && gb > ga, [ga, gb]) }
ok('8. wealth: the drydock adds what any facility adds by standing there (2%), and no more: the same as a relay beacon', near(Co.stats(asFac, star).wealth, Co.stats(col(null, [fac('relay')]), star).wealth) && near(Co.stats(withIt, star).wealth, Co.stats(plain, star).wealth), [Co.stats(asFac, star).wealth, Co.stats(plain, star).wealth]);
{ const back = JSON.parse(JSON.stringify(asFac)), back2 = JSON.parse(JSON.stringify(withIt));
	ok('9. a save round trip keeps it: both colonies trade the same after it', near(trade(back), trade(asFac)) && near(trade(back2), trade(withIt)) && Co.tradeLift(back) === 1.05 && Co.tradeLift(back2) === 1.05) }
{ const g = col({port: 'soutpost'}, [fac('aport'), fac('drydock')]), g0 = col({port: 'soutpost'}, [fac('aport')]);
	ok('10. a colony on the ground whose asteroid port has its drydock: the same 5%', Co.hasDrydock(g) && !Co.hasDrydock(g0) && near(trade(g), base(g) * 1.05) && Co.tradeLift(g0) === 1) }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
