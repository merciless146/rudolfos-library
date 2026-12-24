/* ===== Rifthelm: a pilot's own fleet carrier (0.9.96; docs/plan-rifthelm-carriers.md, Part 3) =====
   Owning one, as far as this file goes (its model, its pads and docking, what its services do, its hold and moving it
   come in the plan's next PRs):
   - Bought at a shipyard that sells capital ships (a capital's great port, a living world's station), in that
     port's coin: 3,000,000,000 SU (a starting value). Not from a power you are at odds with.
   - One per pilot, named by the pilot. It is delivered to that port's system and parks by the port's world.
   - No upkeep: it costs its price and its services' prices, and nothing while it sits.
   - Services are fitted for a price, once each: hangar, refuel, repair and rearm, refinery, market, cartographics.
     Fitted where the carrier is parked.
   - Sold back for half its price (the services' prices are not returned), in the coin it was bought in, at the port
     it is parked by. What is in its hold must be moved off first.
   The pilot's record of it is P.carrier (null or absent: none):
     {name, at: a place (hangar.js placeOf) with `world`, bought: day, paid: {amount, code}, services: {id: day fitted},
      hold: {good: t}, fuel: cells}
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const req = (n, g) => isNode ? require('./' + n) : root[g];
const F = req('factions.js', 'RiftFactions'), E = req('economy.js', 'RiftEconomy'), Hg = req('hangar.js', 'RiftHangar');
/* (starting values, to be tuned in play) */
const CARRIER = {price: 3e9, sellBack: 0.5, nameMin: 2, nameMax: 24, hold: 25000, tank: 2000,
	services: {
		hangar: {name: 'Hangar', price: 150e6, text: 'Your ships and modules kept aboard, moving with the carrier.'},
		refuel: {name: 'Refuel', price: 50e6, text: 'Fuel for your ships from the carrier\'s tank.'},
		repair: {name: 'Repair and rearm', price: 100e6, text: 'Hull, modules and magazines.'},
		refinery: {name: 'Refinery', price: 200e6, text: 'Fuel from Water ice and Coal.'},
		market: {name: 'Market', price: 250e6, text: 'You set what it buys and sells, and at what price.'},
		carto: {name: 'Cartographics', price: 50e6, text: 'Sell survey data aboard.'}}};
const of = P => (P && P.carrier) || null;
/* a name as the pilot typed it: trimmed, one space at a time, letters, digits and - ' . only */
const cleanName = s => String(s == null ? '' : s).replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, CARRIER.nameMax);
const nameOk = s => cleanName(s).length >= CARRIER.nameMin && cleanName(s) == String(s).trim().replace(/\s+/g, ' ');
const coinOf = owner => { const m = owner && F.byId(owner); return m && m.currency ? m.currency.code : 'SU' };
const inCoin = (su, code, day) => Math.round(su * (code == 'SU' ? 1 : E.rate(code, day)));
const sellsCarriers = port => !!port && Hg.yardSizes(port).includes('Capital');
/* a quote here: {ok, price, currency} or {ok: false, why} (the price and coin are given either way where a yard sells them) */
function canBuy(P, port, owner, day) {
	if (!sellsCarriers(port)) return {ok: false, why: 'Only a shipyard that builds capital ships sells a fleet carrier.'};
	const currency = coinOf(owner), price = inCoin(CARRIER.price, currency, day), q = {price, currency};
	if (of(P)) return Object.assign(q, {ok: false, why: 'One carrier to a pilot: you own ' + of(P).name + '.'});
	if (owner && (P.rep[owner] || 0) < 0) return Object.assign(q, {ok: false, why: 'This yard does not build for a pilot at odds with its power.'});
	if ((P.wallet[currency] || 0) < price) return Object.assign(q, {ok: false, why: 'The price is ' + price.toLocaleString('en') + ' ' + currency + '.'});
	return Object.assign(q, {ok: true});
}
/* buy one here. at: {port, owner, star, place (hangar.js placeOf), world (the port's world's name, or null)} */
function buy(P, at, name, day) {
	const q = canBuy(P, at.port, at.owner, day); if (!q.ok) return q;
	if (!nameOk(name)) return {ok: false, why: 'Name it: ' + CARRIER.nameMin + ' to ' + CARRIER.nameMax + ' letters, digits and spaces.'};
	P.wallet[q.currency] -= q.price;
	P.carrier = {name: cleanName(name), at: Object.assign({}, at.place, {world: at.world || null}), bought: Math.floor(day), paid: {amount: q.price, code: q.currency}, services: {}, hold: {}, fuel: 0};
	return {ok: true, carrier: P.carrier, price: q.price, currency: q.currency};
}
function rename(P, name) {
	const c = of(P); if (!c) return {ok: false, why: 'You own no carrier.'};
	if (!nameOk(name)) return {ok: false, why: 'Name it: ' + CARRIER.nameMin + ' to ' + CARRIER.nameMax + ' letters, digits and spaces.'};
	c.name = cleanName(name); return {ok: true, carrier: c};
}
/* is it parked by this port? (a place, as hangar.js's) */
const parkedAt = (P, place) => !!of(P) && Hg.samePlace(of(P).at, place);
const inSystem = (P, starId) => !!of(P) && of(P).at.star == starId;
const held = c => Object.values((c && c.hold) || {}).reduce((a, b) => a + b, 0);
/* fitting a service where it is parked, in that port's coin */
function canFit(P, id, place, owner, day) {
	const c = of(P), s = CARRIER.services[id]; if (!c) return {ok: false, why: 'You own no carrier.'};
	if (!s) return {ok: false, why: 'No such service.'};
	const currency = coinOf(owner), price = inCoin(s.price, currency, day), q = {price, currency};
	if (c.services[id] != null) return Object.assign(q, {ok: false, why: 'Already fitted.'});
	if (!parkedAt(P, place)) return Object.assign(q, {ok: false, why: c.name + ' is not parked here.'});
	if ((P.wallet[currency] || 0) < price) return Object.assign(q, {ok: false, why: 'The price is ' + price.toLocaleString('en') + ' ' + currency + '.'});
	return Object.assign(q, {ok: true});
}
function fit(P, id, place, owner, day) {
	const q = canFit(P, id, place, owner, day); if (!q.ok) return q;
	P.wallet[q.currency] -= q.price; of(P).services[id] = Math.floor(day);
	return {ok: true, service: CARRIER.services[id], price: q.price, currency: q.currency};
}
const has = (P, id) => !!of(P) && of(P).services[id] != null;
/* selling it back: half its price, in the coin it was bought in, where it is parked, its hold empty */
function canSell(P, place) {
	const c = of(P); if (!c) return {ok: false, why: 'You own no carrier.'};
	const q = {amount: Math.round(c.paid.amount * CARRIER.sellBack), currency: c.paid.code};
	if (!parkedAt(P, place)) return Object.assign(q, {ok: false, why: c.name + ' is not parked here.'});
	if (held(c) > 0) return Object.assign(q, {ok: false, why: 'Move the ' + held(c).toLocaleString('en') + ' t in its hold off first.'});
	return Object.assign(q, {ok: true});
}
function sell(P, place) {
	const q = canSell(P, place); if (!q.ok) return q;
	const name = of(P).name; P.wallet[q.currency] = (P.wallet[q.currency] || 0) + q.amount; P.carrier = null;
	return {ok: true, name, amount: q.amount, currency: q.currency};
}
/* a record from a save: itself made safe, or null */
function clean(x) {
	const num = v => typeof v == 'number' && isFinite(v), obj = o => o && typeof o == 'object' && !Array.isArray(o), numMap = o => obj(o) && Object.values(o).every(v => num(v) && v >= 0);
	if (!obj(x) || typeof x.name != 'string' || !nameOk(x.name) || !obj(x.at) || typeof x.at.star != 'string' || !Array.isArray(x.at.p) || x.at.p.length != 3 || !x.at.p.every(num) || typeof x.at.port != 'string' || typeof x.at.name != 'string') return null;
	if (!obj(x.paid) || !num(x.paid.amount) || x.paid.amount < 0 || typeof x.paid.code != 'string' || !num(x.bought)) return null;
	const services = {}; if (obj(x.services)) for (const k of Object.keys(CARRIER.services)) if (num(x.services[k])) services[k] = x.services[k];
	const hold = {}; if (numMap(x.hold)) for (const [k, v] of Object.entries(x.hold).slice(0, 60)) if (v > 0) hold[k] = v;
	return {name: x.name, at: {star: x.at.star, p: x.at.p.slice(), port: x.at.port, name: x.at.name, world: typeof x.at.world == 'string' ? x.at.world : null}, bought: x.bought, paid: {amount: x.paid.amount, code: x.paid.code}, services, hold, fuel: num(x.fuel) && x.fuel >= 0 ? Math.min(x.fuel, CARRIER.tank) : 0};
}
const RiftCarriers = {CARRIER, of, cleanName, nameOk, sellsCarriers, canBuy, buy, rename, parkedAt, inSystem, held, canFit, fit, has, canSell, sell, clean};
if (isNode) module.exports = RiftCarriers; else root.RiftCarriers = RiftCarriers;
})(typeof self != 'undefined' ? self : this);
