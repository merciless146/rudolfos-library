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
	ok('2. the quote: 3,000,000,000 SU in the port\'s coin', q.ok && q.currency == code && q.price == price && Cr.CARRIER.price == 3e9, q);
	ok('3. not without the money, and not from a power you are at odds with', !Cr.canBuy(fresh(price - 1), halo, home.id, day).ok && (() => { const x = fresh(); x.rep[home.id] = -5; const r = Cr.canBuy(x, halo, home.id, day); return !r.ok && /at odds/.test(r.why) })());

	/* ---- buying and naming ---- */
	ok('4. it must be named: 2 to 24 letters, digits and spaces; markup and a lone letter are refused, and nothing is paid', ['', 'x', '<b>bold</b>', 'a'.repeat(25), 'Tab\there!'].every(nm => { const x = fresh(), r = Cr.buy(x, at, nm, day); return !r.ok && !x.carrier && x.wallet[code] == price * 2 }));
	let r = Cr.buy(p, at, 'Long  Winter', day);
	ok('5. bought: the price is paid, and the record holds its name, the day, what was paid, and where it parks (by the port\'s world)', r.ok && p.wallet[code] == price && p.carrier.name == 'Long Winter' && p.carrier.bought == day && p.carrier.paid.amount == price && p.carrier.paid.code == code && p.carrier.at.world == 'Homeworld' && Hg.samePlace(p.carrier.at, place), p.carrier);
	ok('6. one to a pilot: a second is refused while one is owned, whatever the money', (() => { p.wallet[code] += price * 3; const r2 = Cr.buy(p, at, 'Second', day); p.wallet[code] -= price * 3; return !r2.ok && /One carrier/.test(r2.why) && p.carrier.name == 'Long Winter' })());
	ok('7. renamed by the pilot, under the same rule', Cr.rename(p, 'Aurora-7').ok && p.carrier.name == 'Aurora-7' && !Cr.rename(p, '!').ok && p.carrier.name == 'Aurora-7' && !Cr.rename(fresh(), 'None').ok);

	/* ---- services ---- */
	const ids = Object.keys(Cr.CARRIER.services);
	ok('8. six services, each with a price: hangar, refuel, repair and rearm, refinery, market, cartographics', ids.join() == 'hangar,refuel,repair,refinery,market,carto' && ids.every(k => Cr.CARRIER.services[k].price > 0 && Cr.CARRIER.services[k].name));
	const before = p.wallet[code], fq = Cr.canFit(p, 'hangar', place, home.id, day), fr = Cr.fit(p, 'hangar', place, home.id, day);
	ok('9. a service is fitted where the carrier is parked, for its price in that port\'s coin, once', fq.ok && fr.ok && p.wallet[code] == before - fq.price && fq.price == Math.round(Cr.CARRIER.services.hangar.price * E.rate(code, day)) && Cr.has(p, 'hangar') && !Cr.has(p, 'market') && !Cr.fit(p, 'hangar', place, home.id, day).ok && p.wallet[code] == before - fq.price);
	const elsewhere = Hg.placeOf(other.star, lantern, 'Far Lantern');
	ok('10. not at another port, not without the money, and no unknown service', !Cr.fit(p, 'market', elsewhere, other.id, day).ok && !Cr.fit(p, 'warp', place, home.id, day).ok && (() => { const w = p.wallet[code]; p.wallet[code] = 5; const x = Cr.fit(p, 'market', place, home.id, day); p.wallet[code] = w; return !x.ok && !Cr.has(p, 'market') })());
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
	ok('17. and may buy another', Cr.buy(p, at, 'Second Wind', day + 9).ok && p.carrier.name == 'Second Wind' && Object.keys(p.carrier.services).length == 0);
} catch (e) { N++; console.log('FAIL (exception) ' + (e && e.stack || e)) }
console.log(P + ' passed, ' + N + ' failed');
process.exit(N ? 1 : 0);
