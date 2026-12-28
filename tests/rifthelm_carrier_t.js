/* Rifthelm 0.9.96: a pilot's own fleet carrier (apps/rudolf-rifthelm/www/carriers.js; docs/plan-rifthelm-carriers.md
   Part 3, items 1, 4, 5 and 6 as far as owning goes), in node.
     node tests/rifthelm_carrier_t.js */
const path = require('path');
const DIR = path.join(__dirname, '..', 'apps/rudolf-rifthelm/www');
const Cr = require(path.join(DIR, 'carriers.js')), Hg = require(path.join(DIR, 'hangar.js')), Tr = require(path.join(DIR, 'trade.js')), F = require(path.join(DIR, 'factions.js')),
	E = require(path.join(DIR, 'economy.js')), Sv = require(path.join(DIR, 'save.js'));
let P = 0, N = 0;
const ok = (n, c, d) => { if (c) { P++; console.log('PASS ' + n) } else { N++; console.log('FAIL ' + n + (d ? ' - ' + JSON.stringify(d) : '')) } };
try {
	const day = 200, home = F.majors()[0], other = F.majors()[1], code = home.currency.code;
	const port = o => Object.assign({id: 'orbital'}, o), halo = port({cls: 'halo'}), lantern = port({cls: 'lantern'}), bloom = port({cls: 'bloom'}), trefoil = port({cls: 'trefoil'});
	const place = Hg.placeOf(home.star, halo, 'Capital Halo'), at = {port: halo, owner: home.id, star: home.star, place, world: 'Homeworld'};
	const price = Math.round(Cr.CARRIER.price * E.rate(code, day));
	const fresh = (money) => { const p = Tr.newPlayer(home.id); p.wallet[code] = money == null ? price * 2 : money; return p };

	/* ---- where, and for how much ---- */
	ok('1. sold only where capital ships are built: a great port and a living world\'s station, not a bloom station or an outpost', Cr.sellsCarriers(halo) && Cr.sellsCarriers(lantern) && !Cr.sellsCarriers(bloom) && !Cr.sellsCarriers(trefoil) && !Cr.canBuy(fresh(), bloom, home.id, day).ok);
	let p = fresh(), q = Cr.canBuy(p, halo, home.id, day);
	ok('2. the quote: 250,000,000 SU in the port\'s coin (the owner, 2026-12-26)', q.ok && q.currency == code && q.price == price && Cr.CARRIER.price == 250e6, q);
	ok('3. not without the money, and not from a power you are at odds with', !Cr.canBuy(fresh(price - 1), halo, home.id, day).ok && (() => { const x = fresh(); x.rep[home.id] = -5; const r = Cr.canBuy(x, halo, home.id, day); return !r.ok && /at odds/.test(r.why) })());

	/* ---- buying and naming ---- */
	ok('4. it must be named: 2 to 24 letters, digits and spaces; markup and a lone letter are refused, and nothing is paid', ['', 'x', '<b>bold</b>', 'a'.repeat(25), 'Tab\there!'].every(nm => { const x = fresh(), r = Cr.buy(x, at, nm, day); return !r.ok && !x.carrier && x.wallet[code] == price * 2 }));
	let r = Cr.buy(p, at, 'Long  Winter', day);
	ok('5. bought: the price is paid, and the record holds its name, the day, what was paid, and where it parks (by the port\'s world)', r.ok && p.wallet[code] == price && p.carrier.name == 'Long Winter' && p.carrier.bought == day && p.carrier.paid.amount == price && p.carrier.paid.code == code && p.carrier.at.world == 'Homeworld' && Hg.samePlace(p.carrier.at, place), p.carrier);
	ok('6. one to a pilot: a second is refused while one is owned, whatever the money', (() => { p.wallet[code] += price * 3; const r2 = Cr.buy(p, at, 'Second', day); p.wallet[code] -= price * 3; return !r2.ok && /One carrier/.test(r2.why) && p.carrier.name == 'Long Winter' })());
	ok('7. renamed by the pilot, under the same rule', Cr.rename(p, 'Aurora-7').ok && p.carrier.name == 'Aurora-7' && !Cr.rename(p, '!').ok && p.carrier.name == 'Aurora-7' && !Cr.rename(fresh(), 'None').ok);

	/* ---- services ---- */
	const ids = Object.keys(Cr.CARRIER.services);
	ok('8. seven services: hangar, refuel, repair and rearm, refinery, market, cartographics, the Lorentzian Drive; the market standard and free (the owner, 2026-12-26), the others each with a price', ids.join() == 'hangar,refuel,repair,refinery,market,carto,lorentz' && ids.every(k => Cr.CARRIER.services[k].name && (k == 'market' ? Cr.CARRIER.services[k].price === 0 && Cr.CARRIER.services[k].standard === true : Cr.CARRIER.services[k].price > 0 && !Cr.CARRIER.services[k].standard)));
	ok('8a. scaled with the carrier (the owner, 2026-12-26): 45.5 million SU for the five that are bought, each a twelfth of what it was to the half million; the market nothing; and the Lorentzian Drive 25 million (the owner, 2026-12-28), 70.5 in all', ids.reduce((t, k) => t + Cr.CARRIER.services[k].price, 0) == 70.5e6 && ids.map(k => Cr.CARRIER.services[k].price / 1e6).join() == '12.5,4,8.5,16.5,0,4,25' && ids.every(k => Cr.CARRIER.services[k].price < Cr.CARRIER.price));
	const before = p.wallet[code], fq = Cr.canFit(p, 'hangar', place, home.id, day), fr = Cr.fit(p, 'hangar', place, home.id, day);
	ok('9. a service is fitted where the carrier is parked, for its price in that port\'s coin, once', fq.ok && fr.ok && p.wallet[code] == before - fq.price && fq.price == Math.round(Cr.CARRIER.services.hangar.price * E.rate(code, day)) && Cr.has(p, 'hangar') && !Cr.has(p, 'refinery') && Cr.has(p, 'market') && p.carrier.services.market == null && !Cr.fit(p, 'hangar', place, home.id, day).ok && p.wallet[code] == before - fq.price);
	const elsewhere = Hg.placeOf(other.star, lantern, 'Far Lantern');
	ok('10. not at another port, not without the money, no unknown service, and the market is not fitted at all: it is standard, and nothing is paid for it', !Cr.fit(p, 'refinery', elsewhere, other.id, day).ok && !Cr.fit(p, 'warp', place, home.id, day).ok && (() => { const w = p.wallet[code]; p.wallet[code] = 5; const x = Cr.fit(p, 'refinery', place, home.id, day); p.wallet[code] = w; const m = Cr.fit(p, 'market', place, home.id, day); return !x.ok && !Cr.has(p, 'refinery') && !m.ok && /standard on every carrier/.test(m.why) && p.wallet[code] == w })());
	ok('11. no upkeep: a year on, nothing has been taken and nothing is owed', (() => { const w = JSON.stringify(p.wallet), c0 = JSON.stringify(p.carrier); for (let d = day; d < day + 365; d += 30) { Cr.canSell(p, place); Cr.canFit(p, 'market', place, home.id, d) } return JSON.stringify(p.wallet) == w && JSON.stringify(p.carrier) == c0 && !('owed' in p.carrier) && !('upkeep' in Cr.CARRIER) })());

	/* ---- the save ---- */
	const back = Sv.unpackPlayer ? Sv.unpackPlayer(JSON.parse(JSON.stringify(Sv.packPlayer(p)))) : null;
	ok('12. the save keeps it: name, place, price, services', back && back.carrier && JSON.stringify(back.carrier) == JSON.stringify(p.carrier), back && back.carrier);
	ok('13. a damaged record is dropped, not trusted: no name, markup in the name, a place that is not one, a price that is not a number', [{}, Object.assign({}, p.carrier, {name: '<img>'}), Object.assign({}, p.carrier, {at: {star: 1}}), Object.assign({}, p.carrier, {paid: {amount: 'lots', code: code}})].every(x => Cr.clean(x) === null)
		&& (() => { const c = Cr.clean(Object.assign({}, p.carrier, {services: {hangar: 203, warp: 1, market: 'yes'}, hold: {Iron: 10, Bad: -4}, fuel: 1e9})); return c && Object.keys(c.services).join() == 'hangar' && c.fuel == Cr.CARRIER.tank })());
	ok('14. an older save has none', (() => { const o = Sv.packPlayer(fresh()); delete o.carrier; const b = Sv.unpackPlayer(JSON.parse(JSON.stringify(o))); return b && !b.carrier && Cr.of(b) === null })());

	/* ---- selling it back ---- */
	ok('15. sold back only where it is parked, and not with goods in its hold', !Cr.sell(p, elsewhere).ok && (() => { p.carrier.hold = {Iron: 40}; const x = Cr.sell(p, place); p.carrier.hold = {}; return !x.ok && /40 t/.test(x.why) && !!p.carrier })());
	const w0 = p.wallet[code], sr = Cr.sell(p, place);
	ok('16. sold back: half its price, in the coin it was bought in (the services\' prices are not returned), and the pilot owns none', sr.ok && sr.amount == Math.round(price / 2) && sr.currency == code && p.wallet[code] == w0 + sr.amount && Cr.of(p) === null);
	p.wallet[code] += price;   /* (2026-12-26: at 250 million the services fitted above cost more than the carrier itself: money for the second) */
	ok('17. and may buy another', Cr.buy(p, at, 'Second Wind', day + 9).ok && p.carrier.name == 'Second Wind' && Object.keys(p.carrier.services).length == 0);

	/* ---- (0.9.100) its hold, and the carrier as a colony build's depot ---- */
	const Co = require(path.join(DIR, 'colonies.js')), T = require(path.join(DIR, 'travel.js')), G = require(path.join(DIR, 'galaxy.js'));
	const q2 = fresh(); Cr.buy(q2, at, 'Depot', day); q2.cargo = {Iron: 500, Food: 40}; q2.cost = {Iron: 12, Food: 30};
	const l1 = Cr.load(q2, 'Iron', 200), l2 = Cr.load(q2, 'Food');
	ok('18. loading: tonnes of a good leave the ship\'s hold for the carrier\'s, all of it when no amount is given, and what was paid goes with it', l1.ok && l1.tons == 200 && l2.ok && l2.tons == 40 && q2.cargo.Iron == 300 && !('Food' in q2.cargo) && !('Food' in q2.cost) && q2.carrier.hold.Iron == 200 && q2.carrier.hold.Food == 40 && q2.carrier.cost.Food == 30 && Cr.held(q2.carrier) == 240, q2.carrier);
	ok('19. its limit: 25,000 t, and no more is taken; nothing that is not in the ship', (() => { q2.carrier.hold.Stone = Cr.CARRIER.hold - 240 - 100; const r1 = Cr.load(q2, 'Iron'); const r2 = Cr.load(q2, 'Iron'); const r3 = Cr.load(q2, 'Gold'); const o = r1.ok && r1.tons == 100 && Cr.room(q2) == 0 && !r2.ok && /full/.test(r2.why) && !r3.ok && q2.cargo.Iron == 200; delete q2.carrier.hold.Stone; return o })());
	const u1 = Cr.unload(q2, 'Iron', null, 260), u2 = Cr.unload(q2, 'Food', 10, 1000);
	ok('20. unloading: as much as the ship has room for, its cost a tonne back on the pilot\'s books', u1.ok && u1.tons == 60 && q2.cargo.Iron == 260 && u2.ok && u2.tons == 10 && q2.cargo.Food == 10 && q2.cost.Food == 30 && q2.carrier.hold.Food == 30 && !Cr.unload(q2, 'Iron', null, 270).ok, [u1, u2, q2.cargo]);
	ok('21. the save keeps the hold and what was paid for it', (() => { const b = Sv.unpackPlayer(JSON.parse(JSON.stringify(Sv.packPlayer(q2)))); return b && JSON.stringify(b.carrier.hold) == JSON.stringify(q2.carrier.hold) && b.carrier.cost.Food == 30 })());
	/* a build in the system it is parked in */
	const stars = G.starsNear(home.star.x, home.star.y, home.star.z, 30).filter(s => s.kind == 'star'); let office = null, target = null;
	for (const s of stars) { const p = T.portFor(s, day); if (!p || p.owner != home.id) continue; const c = Co.candidates(Tr.newPlayer(home.id), {star: s, owner: home.id}, day, 6, 12)[0]; if (c) { office = {star: s, owner: home.id}; target = c; break } }
	const q3 = fresh(1e12); q3.rep[home.id] = 300; Cr.buy(q3, at, 'Depot', day);
	const cl = Co.claim(q3, office, target, 'station', day, 6), col = q3.colonies[0]; Co.beacon(q3, col, day);
	const need = Co.left(col), mk = {prices: {Iron: {price: 100}}, currency: code}, far = Co.haulQuote(office, mk, col, 'Iron', 1000, day, q3);
	q3.carrier.hold = {Iron: need.Iron + 500, Food: 100, Gold: 7}; q3.cargo = {};
	ok('22. elsewhere it is no depot: the build takes nothing from it, and haulage costs what it did', !Cr.inSystem(q3, target.id) && far && !far.carrier && far.cost == Co.haulQuote(office, mk, col, 'Iron', 1000, day).cost);
	q3.carrier.at = Object.assign({}, q3.carrier.at, {star: target.id, world: col.world});
	const nearQ = Co.haulQuote(office, mk, col, 'Iron', 1000, day, q3);
	ok('23. parked in the system where you build, hired haulage gets what a rented carrier gives: 30% less, half the days', Cr.inSystem(q3, target.id) && nearQ.carrier && Math.abs(nearQ.cost - far.cost * 0.7) <= 1 && nearQ.days == Math.max(1, Math.ceil(far.days / 2)), [far, nearQ]);
	const H = Cr.holder(q3), rep0 = q3.rep[home.id], dv = Co.deliver(H, col, day);
	ok('24. and it hands over from its hold what the build still needs, no more: the rest stays aboard, and the pilot\'s own hold is not touched', dv.gave.Iron == need.Iron && dv.gave.Food == 100 && !dv.gave.Gold && q3.carrier.hold.Iron == 500 && !('Food' in q3.carrier.hold) && q3.carrier.hold.Gold == 7 && JSON.stringify(q3.cargo) == '{}' && Co.left(col).Iron == null, dv);
	ok('25. the last load from its hold finishes the port, and the standing for it is the pilot\'s', (() => { q3.carrier.hold = Object.assign({}, Co.left(col)); Co.deliver(Cr.holder(q3), col, day); return col.stage == 'done' && q3.rep[home.id] > rep0 && Cr.held(q3.carrier) == 0 })());
	/* where it parks */
	const bodies = [{name: 'Sun', pos: [0, 0, 0], radius: 7e8}, {name: 'Homeworld', pos: [1e11, 0, 0], radius: 6e6}], pk = Cr.parkedPos(p, bodies), d5 = Math.hypot(pk.pos[0] - 1e11, pk.pos[1], pk.pos[2]);
	ok('26. parked in a high orbit of its world: 5 radii from it (20 from the star where it has no world), the same place every time, level with the world below', Math.abs(d5 - 5 * 6e6) < 1 && pk.world == 'Homeworld' && JSON.stringify(Cr.parkedPos(p, bodies)) == JSON.stringify(pk) && Math.abs(pk.up[0] * pk.fwd[0] + pk.up[1] * pk.fwd[1] + pk.up[2] * pk.fwd[2]) < 1e-9
		&& (() => { const w0 = p.carrier.at.world; p.carrier.at.world = null; const s = Cr.parkedPos(p, bodies); p.carrier.at.world = w0; return Math.abs(Math.hypot(...s.pos) - 20 * 7e8) < 1 && s.world == null })(), pk);
} catch (e) { N++; console.log('FAIL (exception) ' + (e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed');
process.exit(N ? 1 : 0);
