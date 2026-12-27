/* Rifthelm: what a pilot's own fleet carrier's fitted services do aboard (apps/rudolf-rifthelm/www/carriers.js;
   docs/plan-rifthelm-carriers.md Part 3, item 4: "Services that work"), in node.
     node tests/rifthelm_carriersvc_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const Cr = require(path.join(DIR, 'carriers.js')), Hg = require(path.join(DIR, 'hangar.js')), Tr = require(path.join(DIR, 'trade.js')), F = require(path.join(DIR, 'factions.js')),
	E = require(path.join(DIR, 'economy.js')), Sv = require(path.join(DIR, 'save.js')), T = require(path.join(DIR, 'travel.js')), G = require(path.join(DIR, 'galaxy.js')), O = require(path.join(DIR, 'outfit.js')), S = require(path.join(DIR, 'ships.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d !== undefined ? ' - ' + JSON.stringify(d) : '')) } };
try {
	const day = 200, home = F.majors()[0], code = home.currency.code, halo = {id: 'orbital', cls: 'halo'};
	const place = Hg.placeOf(home.star, halo, 'Capital Halo'), at = {port: halo, owner: home.id, star: home.star, place, world: 'Homeworld'};
	/* a pilot with a carrier, and the services named fitted */
	const fresh = (...svc) => { const p = Tr.newPlayer(home.id); p.wallet[code] = 1e13; Cr.buy(p, at, 'Long Winter', day); for (const s of svc) Cr.fit(p, s, place, home.id, day); p.wallet = {[code]: 1e9}; return p };
	const rate = E.rate(code, day), cut = 1 - Tr.TRADE.freeCut;

	/* ---- refuel ---- */
	let p = fresh(), r = Cr.refuel(p, 2, 10);
	ok('1. not fitted, a service does nothing and says so: refuel, rearm and the refinery; the market is standard, there with nothing fitted (the owner, 2026-12-26)', !r.ok && /Refuel is not fitted/.test(r.why) && !Cr.rearm(p, 3).ok && !Cr.refine(p).ok && Cr.has(p, 'market') && (() => { const q = fresh(), o = Cr.setOrder(q, 'Iron', {buy: 5}, day); return o.ok && Object.keys(q.carrier.services).length == 0 })(), r);
	p = fresh('refuel'); r = Cr.refuel(p, 2, 10);
	ok('2. refuel with no Fuel in the carrier\'s hold: refused, the tanks as they were', !r.ok && /No Fuel in Long Winter's hold/.test(r.why), r);
	p.carrier.hold.Fuel = 30; p.carrier.cost.Fuel = 4; r = Cr.refuel(p, 2.5, 10);
	ok('3. the tanks are filled from the Fuel in its hold, a tonne a cell (a part-empty cell takes a whole tonne), and nothing is paid', r.ok && r.moved == 8 && r.fuelU == 10 && p.carrier.hold.Fuel == 22 && p.wallet[code] == 1e9, r);
	r = Cr.refuel(p, 10, 10);
	ok('4. full tanks take nothing', !r.ok && /tanks are full/.test(r.why) && p.carrier.hold.Fuel == 22, r);
	p.carrier.hold.Fuel = 3; r = Cr.refuel(p, 0, 10);
	ok('5. with less aboard than the tanks want, what there is goes in, and the Fuel is gone from the hold with its cost', r.ok && r.moved == 3 && r.fuelU == 3 && !('Fuel' in p.carrier.hold) && !('Fuel' in p.carrier.cost), [r, p.carrier.hold]);

	/* ---- rearm ---- */
	p = fresh('repair'); p.carrier.hold.Munitions = 2; r = Cr.rearm(p, 2.3);
	ok('6. rearming takes whole tonnes of Munitions from its hold, all that is missing or none: 2.3 t missing wants 3, and 2 aboard are not enough', !r.ok && r.need == 3 && p.carrier.hold.Munitions == 2 && /3 t of Munitions/.test(r.why), r);
	p.carrier.hold.Munitions = 5; r = Cr.rearm(p, 2.3);
	ok('7. with enough aboard the magazines are filled: 3 t leave the hold, nothing is paid; full magazines take nothing', r.ok && r.tons == 3 && p.carrier.hold.Munitions == 2 && p.wallet[code] == 1e9 && !Cr.rearm(p, 0).ok, r);

	/* ---- the refinery ---- */
	p = fresh('refinery'); r = Cr.refine(p);
	ok('8. the refinery with no Water or Coal aboard: refused', !r.ok && /No Water or Coal/.test(r.why), r);
	Object.assign(p.carrier.hold, {Water: 101, Coal: 40, Iron: 7, Fuel: 10}); Object.assign(p.carrier.cost, {Water: 3, Coal: 5, Fuel: 20}); const before = Cr.held(p.carrier); r = Cr.refine(p);
	ok('9. Water and Coal in its hold become Fuel there, two tonnes to one: 100 t of Water and 40 t of Coal make 70 t; the odd tonne and other goods stay', r.ok && r.fuel == 70 && r.used.Water == 100 && r.used.Coal == 40 && p.carrier.hold.Fuel == 80 && p.carrier.hold.Water == 1 && !('Coal' in p.carrier.hold) && p.carrier.hold.Iron == 7 && Cr.held(p.carrier) == before - 70, [r, p.carrier.hold]);
	ok('10. what the ores cost is carried into the Fuel\'s cost a tonne', Math.abs(p.carrier.cost.Fuel - (10 * 20 + 100 * 3 + 40 * 5) / 80) < 1e-9 && Cr.refinable(p) == 0, p.carrier.cost);

	/* ---- the hangar ---- */
	p = fresh('hangar'); const b = Cr.berth(p);
	ok('11. the hangar\'s place is the carrier\'s own berth, in the system it is parked in, named for the carrier; a port with storage, nothing for sale', b.port == Cr.BERTH && b.star == home.star.id && b.name == 'Long Winter' && !Hg.samePlace(b, place) && Hg.services({cls: 'carrier'}).storage && Hg.yardSizes({cls: 'carrier'}).length == 0 && O.offers(S.hull('kestrel') || S.ships()[0], {cat: 'utility', i: 0}, {cls: 'carrier'}, home.star.id).length == 0, b);
	p.ship = {model: S.ships()[0].id}; Hg.storeShip(p, {modules: {}, fuel: 1}, b, day); p.stored = [{id: 'cargo', size: 1, grade: 'C', at: Object.assign({}, b), ready: 0}, {id: 'cargo', size: 1, grade: 'C', at: Object.assign({}, place), ready: 0}];
	ok('12. a ship and a module stored aboard are counted as stowed; one kept at the port is not', Cr.stowed(p).ships == 1 && Cr.stowed(p).modules == 1 && Hg.ships(p, b, day).length == 1 && Hg.modulesAt(p, b, day).length == 1 && Hg.modulesAt(p, place, day).length == 1, Cr.stowed(p));
	const q0 = Hg.quote('ship', p.hangar[0], place, day);
	ok('13. sent for from the carrier to the port it is parked by, as between two ports of one system: at once, for the flat fee', q0.ok && q0.local && q0.su == Hg.HANGAR.local, q0);
	r = Cr.canSell(p, place);
	ok('14. the carrier is not sold back while anything is in its hangar', !r.ok && /1 ship and 1 module/.test(r.why), r);
	/* a jump: what is stowed goes with it */
	const far = G.starsNear(home.star.x, home.star.y, home.star.z, 30).filter(s => s.kind == 'star' && s.id != home.star.id && !s.heart && Math.hypot(s.x - home.star.x, s.y - home.star.y, s.z - home.star.z) > 3).find(s => { const c = F.claimAt([s.x, s.y, s.z]); return !c.contested && !F.majors().some(m => m.star.id == s.id) });
	p.carrier.hold.Fuel = 500; const mv = Cr.orderMove(p, far, null, day), jumped = Cr.moveTick(p, mv.at + 0.001);
	ok('15. when the carrier jumps, the ship and the module stowed aboard are where it is, and the module left at the port stays there', mv.ok && jumped && jumped.jumped && p.hangar[0].at.star == far.id && p.hangar[0].at.port == Cr.BERTH && p.stored[0].at.star == far.id && p.stored[1].at.star == home.star.id && Hg.samePlace(p.hangar[0].at, Cr.berth(p)) && Math.abs(p.hangar[0].at.p[0] - far.x) < 1e-9, [mv, p.hangar[0].at]);
	const q1 = Hg.quote('ship', p.hangar[0], place, day + 1);
	ok('16. from there it is a transfer by distance, as from any port that far away', q1.ok && !q1.local && q1.d > 3 && q1.days >= 2, q1);
	Hg.transfer('ship', p.hangar[0], place, day + 1); Hg.sendModule(p, 0, place, day + 1);
	ok('17. with the hangar emptied the carrier may be sold again (where it is parked)', Cr.stowed(p).ships + Cr.stowed(p).modules == 0 && !/hangar/.test(Cr.canSell(p, place).why || ''), Cr.stowed(p));

	/* ---- the market ---- */
	p = fresh('market');
	const bad = [['Iron', {buy: -1}], ['Iron', {buy: 'x'}], ['Iron', {sell: 0}], ['Iron', {buy: 5, upTo: 30000}], ['Iron', {buy: 10, sell: 9}], ['Nonsense', {buy: 5}], ['constructor', {buy: 5}], ['Iron', {sell: 5, keep: -2}]];
	ok('18. an order is a price to pay (until so many tonnes are aboard) and a price to ask (keeping so many back): no price below nothing, no tonnage past its hold, no good that is not one, and never asking less than it pays', bad.every(([g, o]) => !Cr.setOrder(p, g, o, day).ok) && !p.carrier.market || Object.keys(p.carrier.market.orders).length == 0, bad.map(([g, o]) => Cr.setOrder(p, g, o, day).ok));
	r = Cr.setOrder(p, 'Iron', {buy: '120', upTo: '2,500'.replace(',', '')}, day);
	ok('19. set: Iron bought at 120 SU a tonne until 2,500 t are aboard; typed figures are read as numbers; an empty tonnage is the whole hold', r.ok && r.order.buy === 120 && r.order.upTo === 2500 && r.order.sell === null && Cr.setOrder(p, 'Copper', {buy: 300}, day).order.upTo == Cr.CARRIER.hold && Cr.orders(p).Iron.buy == 120, r);
	const ref = {Iron: {su: 100, buy: true, none: false, stock: 400, demand: 50}, Copper: {su: 310, buy: true, none: false, stock: 9999, demand: 0}, Gold: {su: 900, buy: true, none: true, stock: 0, demand: 300}, Food: {su: 40, buy: false, none: false, stock: 100, demand: 0}};
	ok('20. the same day, nobody comes', Cr.marketTick(p, day + 0.5, ref) == null && !p.carrier.hold.Iron);
	const w0 = p.wallet[code]; r = Cr.marketTick(p, day + 1.2, ref);
	ok('21. a day on, traders sell it Iron (it pays no less than the port there asks), no more than that port has in stock: 400 t at its own price, paid in SU through free traders; Copper, for which it pays less than the port asks, nobody sells', r && r.days == 1 && r.bought.Iron == 400 && !r.bought.Copper && p.carrier.hold.Iron == 400 && r.paid == 48000 && Math.abs(w0 - p.wallet[code] - 48000 * E.rate(code, day + 1.2) / cut) < 1e-3 && p.carrier.cost.Iron == 120, [r, w0 - p.wallet[code]]);
	ok('22. the same day again: nothing more', Cr.marketTick(p, day + 1.9, ref) == null && p.carrier.hold.Iron == 400);
	r = Cr.marketTick(p, day + 4, Object.assign({}, ref, {Iron: Object.assign({}, ref.Iron, {stock: 5000})}));
	ok('23. three days on with plenty in stock: 1,000 t a day each way at most, and never past what the order says to hold: it stops at 2,500 t aboard', r && r.days == 3 && r.bought.Iron == 2100 && p.carrier.hold.Iron == 2500, r);
	/* selling */
	p.carrier.hold.Gold = 500; p.carrier.cost.Gold = 700; Cr.setOrder(p, 'Gold', {sell: 880, keep: 100}, day); Cr.setOrder(p, 'Iron', {}, day); const w1 = p.wallet[code]; r = Cr.marketTick(p, day + 5, ref);
	ok('24. traders buy from it where it asks no more than the port there pays, no more than that port wants, keeping back what the order says: 300 t of Gold at 880 SU, paid in the pilot\'s home coin less the free traders\' cut; the withdrawn Iron order does nothing', r && r.sold.Gold == 300 && !r.bought.Iron && p.carrier.hold.Gold == 200 && r.got == 264000 && Math.abs(p.wallet[code] - w1 - 264000 * E.rate(code, day + 5) * cut) < 1e-3, [r, p.wallet[code] - w1]);
	r = Cr.marketTick(p, day + 6, Object.assign({}, ref, {Gold: Object.assign({}, ref.Gold, {demand: 5000})}));
	ok('25. it keeps back what the order says: 100 t of the 200 left are sold, 100 stay', r && r.sold.Gold == 100 && p.carrier.hold.Gold == 100, r);
	Cr.setOrder(p, 'Gold', {sell: 950}, day); Cr.setOrder(p, 'Food', {sell: 30}, day); p.carrier.hold.Food = 50;
	ok('26. asking more than the port pays, nobody buys; nor a good the port does not want', Cr.marketTick(p, day + 7, Object.assign({}, ref, {Gold: Object.assign({}, ref.Gold, {demand: 5000})})) == null && p.carrier.hold.Gold == 100 && p.carrier.hold.Food == 50);
	ok('27. parked where there is no port, no traders come, and the days are not saved up for later', Cr.marketTick(p, day + 12, null) == null && Cr.marketTick(p, day + 12.5, ref) == null);
	/* money, room, and a long absence */
	p = fresh('market'); p.wallet = {[code]: 1000 * rate / cut}; Cr.setOrder(p, 'Iron', {buy: 100}, day); r = Cr.marketTick(p, day + 1, {Iron: {su: 100, buy: true, none: false, stock: 5000, demand: 0}});
	ok('28. it buys no more than the pilot can pay for: with money for ten tonnes, nine or ten come and the wallet is never overdrawn', r && r.bought.Iron >= 9 && r.bought.Iron <= 10 && p.wallet[code] >= -1e-6, [r, p.wallet]);
	p = fresh('market'); p.carrier.hold.Machinery = Cr.CARRIER.hold - 30; Cr.setOrder(p, 'Iron', {buy: 100}, day); r = Cr.marketTick(p, day + 1, {Iron: {su: 100, buy: true, none: false, stock: 5000, demand: 0}});
	ok('29. nor more than its hold has room for', r && r.bought.Iron == 30 && Cr.room(p) == 0, r);
	p = fresh('market'); p.wallet[code] = 1e13; Cr.setOrder(p, 'Iron', {buy: 100}, day); r = Cr.marketTick(p, day + 400, {Iron: {su: 100, buy: true, none: false, stock: 100000, demand: 0}});
	ok('30. after a long absence at most thirty days\' trade is made up', r && r.days == Cr.MARKET.days && r.bought.Iron == Math.min(Cr.CARRIER.hold, Cr.MARKET.day * Cr.MARKET.days), r);
	/* against a real port's market */
	const pt = T.portFor(home.star, day), real = E.market(home.star, day, {port: pt}).prices, sells = Object.keys(real).find(g => !real[g].none && real[g].stock >= 10), wants = Object.keys(real).find(g => real[g].buy && real[g].demand >= 10 && g != sells);
	p = fresh('market'); p.wallet[code] = 1e13; Cr.setOrder(p, sells, {buy: Math.ceil(real[sells].su), upTo: 5}, day); if (wants) { p.carrier.hold[wants] = 8; Cr.setOrder(p, wants, {sell: Math.floor(real[wants].su)}, day) } r = Cr.marketTick(p, day + 1, real);
	ok('31. against a real port\'s market (economy.js): a good it has in stock is sold to the carrier at the port\'s price or more, a good it wants is bought from it at the port\'s price or less', r && r.bought[sells] == 5 && (!wants || r.sold[wants] == 8), [sells, wants, r]);

	/* ---- the save ---- */
	p = fresh('market', 'hangar'); Cr.setOrder(p, 'Iron', {buy: 120, upTo: 2500, sell: 150, keep: 10}, day); Cr.setOrder(p, 'Gold', {sell: 880}, day);
	const back = Cr.clean(JSON.parse(JSON.stringify(p.carrier)));
	ok('32. the orders are kept in the save, with the day the traders last came', back && back.market && back.market.day == day && JSON.stringify(back.market.orders) == JSON.stringify(p.carrier.market.orders), back && back.market);
	const dirty = JSON.parse(JSON.stringify(p.carrier)); dirty.market.orders = {Iron: {buy: -4, sell: 'x'}, Gold: {buy: 500, sell: 400, upTo: 1e9}, '<b>': {buy: 5}, Copper: {buy: 1e99}, Food: 7}; const cl = Cr.clean(dirty);
	ok('33. a save\'s orders are made safe: no good that is not one, no price out of bounds, never asking less than it pays', cl && Object.keys(cl.market.orders).join() == 'Gold' && cl.market.orders.Gold.sell == null && cl.market.orders.Gold.upTo == Cr.CARRIER.hold, cl && cl.market);
	p.ship = {model: S.ships()[0].id}; Hg.storeShip(p, {modules: {}, fuel: 1}, Cr.berth(p), day); p.stored = [{id: 'cargo', size: 1, grade: 'C', at: Cr.berth(p), ready: 0}];
	const whole = Sv.unpackPlayer(JSON.parse(JSON.stringify(Sv.packPlayer(p))));
	ok('34. a ship and a module stowed aboard come back from the save still aboard', !!whole && Cr.stowed(whole).ships == 1 && Cr.stowed(whole).modules == 1 && !!whole.carrier.market, whole && Cr.stowed(whole));
} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed'); process.exit(N ? 1 : 0);
