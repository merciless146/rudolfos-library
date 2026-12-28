/* ===== Rifthelm: a pilot's own fleet carrier (0.9.96; docs/plan-rifthelm-carriers.md, Part 3) =====
   Owning one, as far as this file goes (its model, its pads and docking, what its services do, its hold and moving it
   come in the plan's next PRs):
   - Bought at a shipyard that sells capital ships (a capital's great port, a living world's station), in that
     port's coin: 250,000,000 SU (the owner, 2026-12-26: "Reduce the cost to 250 million SU"; it began at 3,000,000,000). Not from a
     power you are at odds with.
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
/* (starting values, to be tuned in play; 2026-12-26, the owner: the carrier at 250 million SU, and "Scale the carrier service costs
   down accordingly": each a twelfth of what it was, to the half million: 66.5 million for all six, where it was 800; the market since made standard and free: 45.5 million for the five. 2026-12-28, the owner: the Lorentzian Drive
   at 25 million, 70.5 with it) */
const CARRIER = {price: 250e6, sellBack: 0.5, nameMin: 2, nameMax: 24, hold: 25000, tank: 2000,
	services: {
		hangar: {name: 'Hangar', price: 12.5e6, text: 'Your ships and modules kept aboard, moving with the carrier.'},
		refuel: {name: 'Refuel', price: 4e6, text: 'Fuel for your ships from the carrier\'s tank.'},
		repair: {name: 'Repair and rearm', price: 8.5e6, text: 'Hull, modules and magazines.'},
		refinery: {name: 'Refinery', price: 16.5e6, text: 'Fuel from Water ice and Coal.'},
		/* (the owner, 2026-12-26) "Market services are standard on a carrier and do not have to be paid for. Market buy/sell amounts
		   and prices are set by the owning player. Bought/sold commodities are stored on the carrier itself and take up space in the
		   carrier's capacity." So it is on every carrier from the day it is bought: nothing to fit, nothing to pay */
		market: {name: 'Market', price: 0, standard: true, text: 'Standard on every carrier. You set what it buys and sells, and at what price; the goods are kept in its hold.'},
		carto: {name: 'Cartographics', price: 4e6, text: 'Sell survey data aboard.'},
		/* (the carriers plan, Part 8; the owner, 2026-12-28) its own crossing between the galaxy and the Rift: CROSS below */
		lorentz: {name: 'Lorentzian Drive', price: 25e6, text: 'Crosses between the galaxy and the Rift from wherever the carrier is parked, with all aboard: five days to make ready, 300 t of Fuel.'}}};
const of = P => (P && P.carrier) || null;
/* a name as the pilot typed it: trimmed, one space at a time, letters, digits and - ' . only */
const cleanName = s => String(s == null ? '' : s).replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, CARRIER.nameMax);
const nameOk = s => cleanName(s).length >= CARRIER.nameMin && cleanName(s) == String(s).trim().replace(/\s+/g, ' ');
const coinOf = owner => { const m = owner && F.byId(owner); return m && m.currency ? m.currency.code : 'SU' };
const inCoin = (su, code, day) => Math.round(su * (code == 'SU' ? 1 : E.rate(code, day)));
const sellsCarriers = port => !!port && !port.waste && Hg.yardSizes(port).includes('Capital');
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
	P.carrier = {name: cleanName(name), at: Object.assign({}, at.place, {world: at.world || null}), bought: Math.floor(day), paid: {amount: q.price, code: q.currency}, services: {}, hold: {}, cost: {}, fuel: 0};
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
	if (s.standard) return Object.assign(q, {ok: false, why: s.name + ' is standard on every carrier: there is nothing to fit.'});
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
const has = (P, id) => !!of(P) && (!!(CARRIER.services[id] && CARRIER.services[id].standard) || of(P).services[id] != null);   /* (a standard service: on every carrier) */
/* selling it back: half its price, in the coin it was bought in, where it is parked, its hold empty */
function canSell(P, place) {
	const c = of(P); if (!c) return {ok: false, why: 'You own no carrier.'};
	const q = {amount: Math.round(c.paid.amount * CARRIER.sellBack), currency: c.paid.code};
	if (!parkedAt(P, place)) return Object.assign(q, {ok: false, why: c.name + ' is not parked here.'});
	if (held(c) > 0) return Object.assign(q, {ok: false, why: 'Move the ' + held(c).toLocaleString('en') + ' t in its hold off first.'});
	const st = stowed(P); if (st.ships + st.modules > 0) return Object.assign(q, {ok: false, why: 'Send for what is in its hangar first (' + [st.ships ? st.ships + (st.ships == 1 ? ' ship' : ' ships') : '', st.modules ? st.modules + (st.modules == 1 ? ' module' : ' modules') : ''].filter(Boolean).join(' and ') + '): a port\'s shipyard and outfitter transfer them.'});   /* (the services aboard) */
	return Object.assign(q, {ok: true});
}
function sell(P, place) {
	const q = canSell(P, place); if (!q.ok) return q;
	const name = of(P).name; P.wallet[q.currency] = (P.wallet[q.currency] || 0) + q.amount; P.carrier = null;
	return {ok: true, name, amount: q.amount, currency: q.currency};
}
/* ---- (0.9.100) its hold (the plan's Part 3, item 7): 25,000 t, loaded from and to the pilot's ship aboard it or at the port
   it is parked by ---- */
const room = P => of(P) ? Math.max(0, CARRIER.hold - held(of(P))) : 0;
const shipHeld = P => Object.values(P.cargo || {}).reduce((a, b) => a + b, 0);
/* from the ship's hold to the carrier's: t tonnes of a good, or all of it that fits (t omitted). What was paid for it goes
   with it (its cost a tonne is kept on the pilot's books when it comes back) */
function load(P, good, t) {
	const c = of(P); if (!c) return {ok: false, why: 'You own no carrier.'};
	const have = (P.cargo || {})[good] || 0, n = Math.min(t == null ? have : Math.floor(t), have, room(P));
	if (n <= 0) return {ok: false, why: have <= 0 ? 'No ' + good + ' in your hold.' : c.name + '\'s hold is full.'};
	P.cargo[good] -= n; if (!P.cargo[good]) delete P.cargo[good];
	c.hold[good] = (c.hold[good] || 0) + n; c.cost = c.cost || {}; if (P.cost && P.cost[good] != null) c.cost[good] = P.cost[good];
	if (!P.cargo[good] && P.cost) delete P.cost[good];
	return {ok: true, good, tons: n};
}
/* and back: as much as the ship (its hold `cap` tonnes) has room for */
function unload(P, good, t, cap) {
	const c = of(P); if (!c) return {ok: false, why: 'You own no carrier.'};
	const have = c.hold[good] || 0, n = Math.min(t == null ? have : Math.floor(t), have, Math.max(0, Math.floor(cap - shipHeld(P))));
	if (n <= 0) return {ok: false, why: have <= 0 ? 'No ' + good + ' aboard ' + c.name + '.' : 'Your hold is full.'};
	c.hold[good] -= n; if (!c.hold[good]) delete c.hold[good];
	P.cargo = P.cargo || {}; P.cargo[good] = (P.cargo[good] || 0) + n; P.cost = P.cost || {};
	if (P.cost[good] == null) P.cost[good] = (c.cost && c.cost[good]) || 0;
	if (!c.hold[good] && c.cost) delete c.cost[good];
	return {ok: true, good, tons: n};
}
/* the carrier as the one who hands goods over (a colony's constructor takes from `cargo`): the pilot, with the carrier's
   hold in place of the ship's. Their standing and everything else are the pilot's own */
function holder(P) { const c = of(P); return c ? Object.assign(Object.create(P), {cargo: c.hold, cost: c.cost || (c.cost = {})}) : null }
/* ---- (the carriers plan, Part 3, item 4: the owner, 2026-12-26, "Services that work") what the fitted services do aboard ----
   Docked at the pilot's own carrier, each service fitted does its work on the carrier's screen (port.js deck):
   - hangar: ships and modules kept aboard, as at a port with storage (hangar.js). The place they are kept is the carrier's own
     berth (its `port` is BERTH), which goes where the carrier goes: carry() after every jump. Sent for from a port, or from the
     carrier, as between any two ports. The carrier is not sold back while anything is stowed.
   - refuel: the ship's tanks filled from the Fuel in the carrier's hold, a tonne a cell, as from the ship's own hold (fuel.js
     transfer). No charge: the Fuel is the pilot's.
   - repair and rearm: repairs at a port's rate (trade.js repairCost), paid in SU as at a port no power holds; the magazines
     filled from the Munitions in the carrier's hold, whole tonnes, no charge.
   - refinery: the Water and Coal in the carrier's hold made into Fuel there, two tonnes to one (fuel.js FUEL.ratio), at once.
   - market: the pilot's standing orders, good by good: a price it pays (up to so many tonnes aboard) and a price it asks (down to
     so many kept). Free traders work them once a day while it is parked in a system with a port: they sell to it where its
     price is no less than that port's, and buy where its price is no more, MARKET.day tonnes a day each way at most and never
     more than that port has or wants. Paid and received in SU, at the free traders' cut (trade.js pay, receive).
   - cartographics: survey data sold aboard, as at a port no power holds (explore.js sell). */
const BERTH = 'carrier';
const berth = P => { const c = of(P); return c ? {star: c.at.star, p: c.at.p.slice(), port: BERTH, name: c.name} : null };
const stowedAt = x => !!x && !!x.at && x.at.port == BERTH;
const stowed = P => ({ships: ((P && P.hangar) || []).filter(stowedAt).length, modules: ((P && P.stored) || []).filter(stowedAt).length});
/* what is stowed, or on its way to the berth, is where the carrier is */
function carry(P) { const b = berth(P); if (!b) return 0; let n = 0; for (const x of [...(P.hangar || []), ...(P.stored || [])]) if (stowedAt(x)) { x.at = Object.assign({}, b); n++ } return n }
const SAY_NOT = id => CARRIER.services[id].name + ' is not fitted: a shipyard that builds capital ships fits it, where the carrier is parked.';
/* the ship's tanks from the carrier's hold. fuelU: the cells in the tanks; cap: what they hold. {ok, moved (t), fuelU} */
function refuel(P, fuelU, cap) {
	const c = of(P); if (!c) return {ok: false, why: 'You own no carrier.'};
	if (!has(P, 'refuel')) return {ok: false, why: SAY_NOT('refuel')};
	const have = Math.floor(c.hold.Fuel || 0), free = cap - fuelU, n = Math.min(have, free > 0.05 ? Math.ceil(free - 0.05) : 0);
	if (n <= 0) return {ok: false, why: free > 0.05 ? 'No Fuel in ' + c.name + '\'s hold: load some, or refine it aboard.' : 'The tanks are full.'};
	c.hold.Fuel -= n; if (c.hold.Fuel <= 0) { delete c.hold.Fuel; if (c.cost) delete c.cost.Fuel }
	return {ok: true, moved: n, fuelU: Math.min(cap, fuelU + n)};
}
/* the magazines from the carrier's hold: `tons` of munitions are missing (combat.js missing). All of it or none: whole tonnes */
function rearm(P, tons) {
	const c = of(P); if (!c) return {ok: false, why: 'You own no carrier.'};
	if (!has(P, 'repair')) return {ok: false, why: SAY_NOT('repair')};
	if (!(tons > 0.001)) return {ok: false, why: 'The magazines are full.'};
	const n = Math.ceil(tons - 1e-9), have = Math.floor(c.hold.Munitions || 0);
	if (have < n) return {ok: false, need: n, why: 'The magazines take ' + n.toLocaleString('en') + ' t of Munitions from ' + c.name + '\'s hold (' + have.toLocaleString('en') + ' t aboard).'};
	c.hold.Munitions -= n; if (c.hold.Munitions <= 0) { delete c.hold.Munitions; if (c.cost) delete c.cost.Munitions }
	return {ok: true, tons: n};
}
/* the refinery: every pair of tonnes of Water and of Coal in its hold into a tonne of Fuel. {ok, fuel (t), used: {ore: t}} */
const ORES = ['Water', 'Coal'], RATIO = 0.5;
const refinable = P => { const c = of(P); return c ? ORES.reduce((a, g) => a + Math.floor((c.hold[g] || 0) * RATIO), 0) : 0 };
function refine(P) {
	const c = of(P); if (!c) return {ok: false, why: 'You own no carrier.'};
	if (!has(P, 'refinery')) return {ok: false, why: SAY_NOT('refinery')};
	const used = {}; let fuel = 0, paid = 0; c.cost = c.cost || {};
	for (const g of ORES) { const f = Math.floor((c.hold[g] || 0) * RATIO), t = f / RATIO; if (f <= 0) continue;
		used[g] = t; fuel += f; paid += t * (c.cost[g] || 0); c.hold[g] -= t; if (c.hold[g] <= 0) { delete c.hold[g]; delete c.cost[g] } }
	if (!fuel) return {ok: false, why: 'No Water or Coal in ' + c.name + '\'s hold to refine: two tonnes make a tonne of Fuel.'};
	const was = c.hold.Fuel || 0; c.cost.Fuel = ((c.cost.Fuel || 0) * was + paid) / (was + fuel); c.hold.Fuel = was + fuel;
	return {ok: true, fuel, used};
}
/* ---- who may dock, and what a guest may use (the carriers plan, Part 5, item 3: "the owner's permission list: wing only, friends,
   everyone"; track C) ----
   c.allow: 'wing' (as it was: every pilot of the owner's wing), 'friends' (only the pilots named in c.friends, wing or not) or
   'everyone' (anyone who can reach it: today the same pilots as the wing's, since only a wing shares a galaxy). c.friends: names as
   the wing shows them, compared without case. c.stores: false keeps the hold's Fuel and Munitions from guests (they may still dock).
   A guest docked aboard may use, of the services fitted: refuel and rearm (from the owner's hold, no charge: guestFuel, guestArm, in
   the owner's game), repairs (paid by the guest, in the guest's own game) and cartographics (the guest's own data). The hold, the
   market, the hangar and the refinery stay the owner's. */
const ALLOW = ['wing', 'friends', 'everyone'], FRIENDS = 16, GUEST = ['refuel', 'repair', 'carto'];
const friendName = s => String(s == null ? '' : s).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
const sameName = (a, b) => friendName(a).toLowerCase() == friendName(b).toLowerCase();
const allowOf = c => c && ALLOW.includes(c.allow) ? c.allow : 'wing';
const friendsOf = c => c && Array.isArray(c.friends) ? c.friends : [];
const storesOpen = c => !!c && c.stores !== false;
function setAllow(P, who) {
	const c = of(P); if (!c) return {ok: false, why: 'You own no carrier.'};
	if (!ALLOW.includes(who)) return {ok: false, why: 'Its deck is open to the wing, to friends, or to everyone.'};
	if (who == 'wing') delete c.allow; else c.allow = who; return {ok: true, allow: who};
}
function addFriend(P, name) {
	const c = of(P), n = friendName(name); if (!c) return {ok: false, why: 'You own no carrier.'};
	if (n.length < 1) return {ok: false, why: 'Name a pilot.'};
	if (friendsOf(c).some(f => sameName(f, n))) return {ok: false, why: n + ' is on the list already.'};
	if (friendsOf(c).length >= FRIENDS) return {ok: false, why: 'The list holds ' + FRIENDS + ' pilots: take one off first.'};
	c.friends = [...friendsOf(c), n]; return {ok: true, name: n};
}
function dropFriend(P, name) {
	const c = of(P); if (!c) return {ok: false, why: 'You own no carrier.'};
	const left = friendsOf(c).filter(f => !sameName(f, name)); if (left.length == friendsOf(c).length) return {ok: false, why: 'No such pilot on the list.'};
	if (left.length) c.friends = left; else delete c.friends; return {ok: true, name: friendName(name)};
}
/* may this pilot dock? who: {name (as the wing shows it), wing (flies in the owner's wing)}; c: the owner's record */
function mayDock(c, who) { if (!c) return false; const a = allowOf(c); return a == 'everyone' ? true : a == 'wing' ? !!(who && who.wing) : !!who && friendsOf(c).some(f => sameName(f, who.name)) }
function setStores(P, on) { const c = of(P); if (!c) return {ok: false, why: 'You own no carrier.'}; if (on) delete c.stores; else c.stores = false; return {ok: true, stores: !!on} }
/* the services a guest may use aboard: of GUEST, those fitted */
const guestServices = c => c ? GUEST.filter(id => c.services && c.services[id] != null) : [];
/* (in the owner's game) a guest's tanks from the hold: `want` tonnes asked for, a tonne a cell. {ok, moved} or {ok: false, code, why}:
   code 'nofit' | 'closed' | 'none' | 'full' */
function guestFuel(P, want) {
	const c = of(P); if (!c) return {ok: false, code: 'nofit', why: 'You own no carrier.'};
	if (c.services.refuel == null) return {ok: false, code: 'nofit', why: SAY_NOT('refuel')};
	if (!storesOpen(c)) return {ok: false, code: 'closed', why: c.name + '\'s Fuel is kept for its owner.'};
	if (!(want > 0)) return {ok: false, code: 'full', why: 'The tanks are full.'};
	const r = refuel(P, 0, Math.min(5000, want)); return r.ok ? {ok: true, moved: r.moved} : {ok: false, code: 'none', why: r.why};
}
/* (in the owner's game) a guest's magazines from the hold: all of `tons` in whole tonnes, or none. code 'short' when it has too little */
function guestArm(P, tons) {
	const c = of(P); if (!c) return {ok: false, code: 'nofit', why: 'You own no carrier.'};
	if (c.services.repair == null) return {ok: false, code: 'nofit', why: SAY_NOT('repair')};
	if (!storesOpen(c)) return {ok: false, code: 'closed', why: c.name + '\'s Munitions are kept for its owner.'};
	if (!(tons > 0.001)) return {ok: false, code: 'full', why: 'The magazines are full.'};
	const r = rearm(P, Math.min(5000, tons)); return r.ok ? {ok: true, tons: r.tons} : {ok: false, code: 'short', need: r.need, why: r.why};
}
/* ---- its market: c.market = {orders: {good: {buy (SU a tonne, or null), upTo (t aboard), sell (SU a tonne, or null), keep (t)}},
   day (the last day the traders came)} ---- */
const MARKET = {day: 1000, days: 30, max: 1e7};   /* (start) tonnes a day each way; the days made up at once after a long absence */
const orders = P => { const c = of(P); return (c && c.market && c.market.orders) || {} };
/* set a good's order (o: {buy, upTo, sell, keep}; a price null or '' means none); both prices none takes the order away */
function setOrder(P, good, o, day) {
	const c = of(P); if (!c) return {ok: false, why: 'You own no carrier.'};
	if (!has(P, 'market')) return {ok: false, why: SAY_NOT('market')};
	if (!Object.prototype.hasOwnProperty.call(E.GOODS, good)) return {ok: false, why: 'No such good.'};
	const price = v => v == null || v === '' ? null : +v, n0 = (v, d) => v == null || v === '' ? d : Math.floor(+v);
	const buy = price(o && o.buy), sell = price(o && o.sell), upTo = n0(o && o.upTo, CARRIER.hold), keep = n0(o && o.keep, 0);
	for (const v of [buy, sell]) if (v != null && !(v > 0 && v <= MARKET.max)) return {ok: false, why: 'A price is more than nothing, in SU a tonne.'};
	if (!(upTo >= 0 && upTo <= CARRIER.hold) || !(keep >= 0 && keep <= CARRIER.hold)) return {ok: false, why: 'Tonnes: from 0 to ' + CARRIER.hold.toLocaleString('en') + '.'};
	if (buy != null && sell != null && sell < buy) return {ok: false, why: 'It would sell ' + good + ' for less than it pays for it.'};
	c.market = c.market || {orders: {}, day: Math.floor(day || 0)}; if (c.market.day == null) c.market.day = Math.floor(day || 0);
	if (buy == null && sell == null) { const had = !!c.market.orders[good]; delete c.market.orders[good]; return {ok: true, good, cleared: true, had} }
	c.market.orders[good] = {buy, upTo, sell, keep};
	return {ok: true, good, order: c.market.orders[good]};
}
/* the traders' day (or days, after an absence). prices: the market of the port in its system (economy.js market's `prices`), or
   null where there is none: nobody comes. {days, bought: {good: t}, sold: {good: t}, paid (SU), got (SU)} or null (nothing done) */
function marketTick(P, day, prices) {
	const c = of(P); if (!c || !c.market || !has(P, 'market')) return null;
	const Tr = req('trade.js', 'RiftTrade'), m = c.market, d = Math.floor(day), n = Math.min(MARKET.days, d - (m.day == null ? d : m.day)); m.day = d;
	if (n <= 0 || !prices) return null;
	let inT = MARKET.day * n, outT = MARKET.day * n, paid = 0, got = 0; const bought = {}, sold = {}, names = Object.keys(m.orders).sort(); c.cost = c.cost || {};
	for (const g of names) { const o = m.orders[g], q = prices[g]; if (!q || o.sell == null || !q.buy || o.sell > q.su + 1e-9) continue;
		const t = Math.floor(Math.min(outT, (c.hold[g] || 0) - (o.keep || 0), q.demand == null ? Infinity : q.demand * n)); if (t <= 0) continue;
		c.hold[g] -= t; if (c.hold[g] <= 0) { delete c.hold[g]; delete c.cost[g] } Tr.receive(P, t * o.sell, 'SU', day); outT -= t; sold[g] = t; got += t * o.sell }
	for (const g of names) { const o = m.orders[g], q = prices[g]; if (!q || o.buy == null || q.none || o.buy < q.su - 1e-9) continue;
		let t = Math.floor(Math.min(inT, (o.upTo == null ? CARRIER.hold : o.upTo) - (c.hold[g] || 0), room(P), q.stock == null ? Infinity : q.stock * n)); if (t <= 0) continue;
		const dry = Tr.pay(P, t * o.buy, 'SU', day, true); if (!dry.ok) t = Math.floor(t * (dry.have || 0) / dry.need - 1e-9); if (t <= 0) continue;
		if (!Tr.pay(P, t * o.buy, 'SU', day).ok) continue;
		const was = c.hold[g] || 0; c.cost[g] = ((c.cost[g] || 0) * was + o.buy * t) / (was + t); c.hold[g] = was + t; inT -= t; bought[g] = t; paid += t * o.buy }
	return Object.keys(bought).length || Object.keys(sold).length ? {days: n, bought, sold, paid, got} : null;
}
/* ---- where it is parked, in a system's scene (the plan's Part 4, item 4: a high orbit, 5 radii from its world, or 20 from
   the star where it has none). bodies: the scene's. {pos, up, fwd, world} ---- */
const PARK = {radii: 5, star: 20, radius: 950, board: 3000, speed: 60};
function parkedPos(P, bodies, hash) {
	const c = of(P); if (!c || !bodies || !bodies.length) return null;
	const w = (c.at.world && bodies.find(b => b.name == c.at.world)) || null, b = w || bodies[0], h = (hash || (s => { let x = 7; for (const ch of String(s)) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x }))('park:' + c.name + ':' + c.at.star);
	const a = (h % 3600) / 3600 * 2 * Math.PI, e = ((h >>> 12) % 1000) / 1000 * 0.5 - 0.25, up = [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)];
	const f0 = Math.abs(up[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], r = [up[1] * f0[2] - up[2] * f0[1], up[2] * f0[0] - up[0] * f0[2], up[0] * f0[1] - up[1] * f0[0]], rl = Math.hypot(...r), rr = r.map(x => x / rl);
	const fwd = [rr[1] * up[2] - rr[2] * up[1], rr[2] * up[0] - rr[0] * up[2], rr[0] * up[1] - rr[1] * up[0]];
	return {pos: b.pos.map((x, i) => x + up[i] * b.radius * (w && w.kind != 'star' ? PARK.radii : PARK.star)), up, right: rr, fwd, world: w ? w.name : null};   /* (by a star, the companion too: its 20 radii) */
}
/* ---- (the owner, 2026-12-25; plan-rifthelm-drydock-sectors.md Part 9) the decks: main pads for Large and X-Large ships, auxiliary
   pads for Medium ships and smaller, on a carrier and on a constructor ship. Their places are the model's (meshes.js DECK); their
   numbers the controller's (traffic.js DECK_PADS: the mains first). Docking is by pad, as at a port on the ground: slow, level,
   inside it; a main pad's hull lies along it ---- */
const Me = () => req('meshes.js', 'RiftMeshes');
const DOCK = {speed: 20, level: 0.8, along: 0.8, up: [60, 0.35], range: 10000};   /* m/s; cosines; the height it may be down from: 60 m or 0.35 of the ship's length */
const deckOf = kind => { const M0 = Me(); return (M0 && M0.DECK && M0.DECK[kind]) || null };
/* which pads a class of ship is given: 'main' (L, XL), 'aux' (S, M), or null (a capital ship: none) */
const padKindFor = cls => cls == 'L' || cls == 'XL' ? 'main' : cls == 'S' || cls == 'M' ? 'aux' : null;
/* a pad in the world: frame {pos, right, up, fwd} (the ship the deck is on). {n, kind, pos (its middle, on the deck), right, up, fwd,
   hw, hl (m, a main pad) or r (m, an auxiliary one), open} */
function padAt(kind, n, frame) {
	const D = deckOf(kind), p = D && D.pads.find(x => x.n == n); if (!p || !frame) return null; const L = D.length, k = v => v * L;
	const pos = [0, 1, 2].map(i => frame.pos[i] + frame.right[i] * k(p.x) + frame.up[i] * k(p.y) + frame.fwd[i] * k(p.z));
	const sd = p.side == -1 ? -1 : 1, flip = v => sd == 1 ? v : v.map(x => -x);   /* (a pad on the lower face: its up is the ship's down, its right the ship's left) */
	return Object.assign({n: p.n, kind: p.kind, side: sd, pos, right: flip(frame.right), up: flip(frame.up), fwd: frame.fwd, open: !!p.open}, p.kind == 'main' ? {hw: k(p.hw), hl: k(p.hl)} : {r: k(p.r)});
}
/* is a ship down on its pad? pad: padAt's; ship: {p, v, up, fwd, length}. {down, why: null | 'out' | 'high' | 'under' | 'fast' |
   'level' | 'along', off (m, from the pad's middle, over the deck), h (m, above the deck)} */
function touch(pad, ship) {
	const d = [0, 1, 2].map(i => ship.p[i] - pad.pos[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
	const x = dot(d, pad.right), h = dot(d, pad.up), z = dot(d, pad.fwd), off = Math.hypot(x, z), top = Math.max(DOCK.up[0], DOCK.up[1] * (ship.length || 0));
	const inside = pad.kind == 'main' ? Math.abs(x) <= pad.hw && Math.abs(z) <= pad.hl : off <= pad.r;
	const why = !inside ? 'out' : (pad.open ? Math.abs(h) : h) > top ? 'high' : !pad.open && h < 0 ? 'under' : Math.hypot(...ship.v) > DOCK.speed ? 'fast'
		: !pad.open && dot(ship.up, pad.up) < DOCK.level ? 'level' : pad.kind == 'main' && Math.abs(dot(ship.fwd, pad.fwd)) < DOCK.along ? 'along' : null;
	return {down: !why, why, off, h, x, z};
}
/* the carrier as a solid (plan Part 9: a hull that flies into it is stopped): its lattice, its two pontoons and its bridge, as
   boxes in its own frame, in lengths of the ship: [x0, x1, y0, y1, z0, z1] (meshes.js ownCarrier) */
const SOLID = {carrier: [[-0.118, 0.118, -0.04, 0.04, -0.44, 0.44], [-0.185, -0.118, -0.04, 0.04, -0.44, 0.5], [0.118, 0.185, -0.04, 0.04, -0.44, 0.5], [-0.045, 0.045, -0.04, 0.112, -0.5, -0.44]]};   /* (2026-12-26: the lattice with its main pads, the two pontoons with their pads' saddles, the bridge aft; the comms mast below it is not in it) */
/* (plan Part 9; track rl, 2026-12-28) the constructor ship as a solid. Most of it is open framework, so what is open to the eye is
   open to a ship: its solid parts are boxes, and every beam of it (its two six-sided rings, their struts and braces, the crane booms,
   the mooring's two booms and its rail) a line with a thickness, BEAMS: [from, to, half thickness]; in lengths of the ship
   (meshes.js constructorShip) */
SOLID.constructor = [[-0.03, 0.03, -0.03, 0.03, -0.42, 0.37], [-0.06, 0.06, -0.05, 0.06, 0.33, 0.5], [-0.006, 0.006, 0.05, 0.1, 0.37, 0.4], [-0.11, 0.11, -0.085, 0.085, 0.303, 0.317],   /* the spine, the bridge and its sensor, the plate the cranes hold */
	[-0.071, 0.071, -0.071, 0.071, -0.361, -0.12], [-0.13, -0.07, -0.03, 0.03, -0.4, -0.2], [0.07, 0.13, -0.03, 0.03, -0.4, -0.2], [-0.07, 0.07, -0.05, 0.05, -0.51, -0.42],   /* the stock round the spine, the tanks, the engines */
	[-0.27, -0.13, -0.004, 0.004, -0.47, -0.36], [0.13, 0.27, -0.004, 0.004, -0.47, -0.36], [-0.19, 0.19, 0.062, 0.07, -0.36, -0.16]];   /* the radiators, the platform with its two auxiliary pads */
const BEAMS = {constructor: (() => {
	const V = Array.from({length: 6}, (_, i) => { const a = (i + 0.5) / 6 * 2 * Math.PI; return [Math.cos(a) * 0.2, Math.sin(a) * 0.2] }), ring = Array.from({length: 6}, (_, i) => { const a = i / 6 * 2 * Math.PI; return [Math.cos(a) * 0.2, Math.sin(a) * 0.2] }), zf = 0.1, zb = -0.06, at = (k, z, m) => [V[k % 6][0] * (m || 1), V[k % 6][1] * (m || 1), z], rail = -0.32, out = [];
	for (let k = 0; k < 6; k++) { for (const z of [zf, zb]) out.push([[...ring[k], z], [...ring[(k + 1) % 6], z], 0.014]); out.push([at(k, zb), at(k, 0.116), 0.01]) }   /* (as the model has them: a ring's corners stand between its struts; a strut ends in a floodlight) */
	for (const k of [0, 2, 4]) for (const z of [zf, zb]) out.push([[0, 0, z], at(k, z), 0.006]);
	for (const k of [0, 1, 3, 4]) out.push([at(k, zf), at(k, 0.31, 0.62), 0.008], [at(k, zf, 0.55), at(k, 0.2, 0.8), 0.004]);
	for (const z of [-0.2, 0.22]) out.push([[0, 0, z], [rail, 0, z], 0.008]);
	out.push([[rail, 0, -0.2], [rail, 0, 0.22], 0.006]);
	for (const x of [-0.1, 0.1]) out.push([[x, 0.02, -0.26], [x, 0.063, -0.26], 0.006]); return out })()};
/* the point of a line nearest to q */
const onLine = (a, b, q) => { const d = [0, 1, 2].map(i => b[i] - a[i]), l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], t = l2 ? Math.max(0, Math.min(1, ((q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1] + (q[2] - a[2]) * d[2]) / l2)) : 0; return [0, 1, 2].map(i => a[i] + d[i] * t) };
/* (plan Part 9, item 6) the lights along a deck's edge, with the lane lights' two faces (strobes.js faceCol): green to a ship on the
   side the pads are come to from, red to one on the wrong side of it. The constructor's platform is come to from above, its mooring
   from outside the rail. A carrier has pads on both faces: each face's edge shows green to its own side, and nothing to the other
   (whose own edge it would gainsay). [{p (in the deck's own frame, m), out (its green side, same frame), back: false (no red)}] */
function edgeLights(kind) {
	const D = deckOf(kind); if (!D) return []; const L = D.length, out = [], put = (x, y, z, o, two) => out.push({p: [x * L, y * L, z * L], out: o, two});
	if (kind == 'carrier') for (const y of [1, -1]) for (const x of [-0.184, 0.184]) for (let i = 0; i < 6; i++) put(x, y * 0.0415, -0.42 + i * 0.084, [0, y, 0], false);
	else { for (const x of [-0.187, 0.187]) for (const z of [-0.352, -0.26, -0.168]) put(x, 0.0715, z, [0, 1, 0], true); for (let i = 0; i < 4; i++) put(-0.326, 0, -0.16 + i * 0.114, [-1, 0, 0], true) }
	return out;
}
/* how big a ball stands for a hull against a deck: a hull lies flat on it, so far less than half its length */
const hullBall = length => Math.max(6, Math.min(length / 2, 0.12 * length + 8));
/* does a ball at p of radius rad touch it? frame: the ship the deck is on. {normal (out of it, in the world), depth, box} or null */
function hit(kind, frame, p, rad) {
	const D = deckOf(kind), B = SOLID[kind]; if (!D || !B || !frame) return null; const L = D.length, d = [0, 1, 2].map(i => p[i] - frame.pos[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
	const q = [dot(d, frame.right), dot(d, frame.up), dot(d, frame.fwd)]; let best = null;
	B.forEach((b, k) => { const lo = [b[0] * L, b[2] * L, b[4] * L], hi = [b[1] * L, b[3] * L, b[5] * L], c = q.map((v, i) => Math.max(lo[i], Math.min(hi[i], v))), e = q.map((v, i) => v - c[i]), dist = Math.hypot(...e); let n, depth;
		if (dist > 1e-9) { if (dist >= rad) return; n = e.map(v => v / dist); depth = rad - dist }
		else { let m = Infinity, ax = 0, sg = 1; for (let i = 0; i < 3; i++) { if (q[i] - lo[i] < m) { m = q[i] - lo[i]; ax = i; sg = -1 } if (hi[i] - q[i] < m) { m = hi[i] - q[i]; ax = i; sg = 1 } } n = [0, 0, 0]; n[ax] = sg; depth = m + rad }   /* (inside it: out by the nearest face) */
		if (!best || depth > best.depth) best = {n, depth, box: k} });
	(Object.prototype.hasOwnProperty.call(BEAMS, kind) ? BEAMS[kind] : []).forEach((b, k) => { const c = onLine(b[0].map(v => v * L), b[1].map(v => v * L), q), e = q.map((v, i) => v - c[i]), dist = Math.hypot(...e), depth = rad + b[2] * L - dist; if (depth <= 0 || best && depth <= best.depth) return;
		best = {n: dist > 1e-9 ? e.map(v => v / dist) : [0, 1, 0], depth, box: 'beam' + k} });
	if (!best) return null;
	return {normal: [0, 1, 2].map(i => frame.right[i] * best.n[0] + frame.up[i] * best.n[1] + frame.fwd[i] * best.n[2]), depth: best.depth, box: best.box};
}
const PAD_WORD = {main: 'main pad', aux: 'auxiliary pad'};
const TOUCH_SAY = {out: 'Over the pad first', high: 'Lower: come down onto it', under: 'From the pad\'s own side: this is its back', fast: 'Slower: under ' + DOCK.speed + ' m/s', level: 'Level with the deck', along: 'Turn to lie along the berth'};
/* ---- moving it (the carriers plan, Part 4; the owner, 2026-12-26, of colony building: "Let the carrier move (already planned), so
   it can be pre-loaded with 25,000 t and parked at the site") ----
   An order sends it to another system within MOVE.range parsecs: it prepares for MOVE.prep (ten hours of the clock: ten minutes
   of play), jumps, and its drive rests MOVE.cool before the next. It burns Fuel out of its own hold: MOVE.fuel tonnes a parsec
   empty, up to twice that with its hold full. Not into the Maw, not between the galaxy and the Rift (that is the Lorentzian Drive's: CROSS), not onto
   a front, not to the home system of a power the pilot is at odds with. Farther places are reached in stages.
   The record: c.move = {star, p, name, world, at (the day it jumps), fuel (t burnt, held back from the hold)}; c.ready: the day
   its drive is rested. */
const MOVE = {range: 40, prep: 10 / 24, cool: 5 / 24, fuel: 1, load: 1};
const distPc = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const fuelFor = (c, d) => Math.max(1, Math.ceil(d * MOVE.fuel * (1 + MOVE.load * Math.min(1, held(c) / CARRIER.hold))));
/* a place it may not park, whatever the distance (the plan's Part 4, item 4): why not, or null */
function stopWhy(P, star) {
	if (star.heart) return 'Nothing parks at the Maw.';
	if (!star.rift) { const p = [star.x, star.y, star.z], cl = F.claimAt(p); if (cl.contested) return 'A front is no place to park a carrier.';
		const cap = F.majors().find(m => m.star.id == star.id); if (cap && ((P.rep || {})[cap.id] || 0) < 0) return 'The ' + cap.name.replace(/^The /, '') + ' will not have your carrier in its home system.' }
	return null;
}
const routeEnd = c => c && c.route && c.route.stops.length ? c.route.stops[c.route.stops.length - 1] : null;
const ordersSay = c => c.name + ' is under orders already: it ' + (c.move ? (c.move.local ? 'moves to ' + (c.move.world || c.move.name) : (c.move.cross ? 'crosses to ' : 'jumps to ') + c.move.name) + (routeEnd(c) ? ', on its way to ' + routeEnd(c).name : '') : 'is on its way to ' + routeEnd(c).name) + '.';
/* a jump does not reach the other galaxy: what does (CROSS) */
const acrossWhy = P => has(P, 'lorentz') ? of(P).name + ' does not jump between the galaxy and the Rift: its Lorentzian Drive crosses, by an order given aboard, to the star nearest the matching place.' : 'A carrier has no phaser: it cannot cross between the galaxy and the Rift without a Lorentzian Drive.';
/* may it be sent to star (a galaxy.js star)? {ok, d (pc), fuel (t), at (the day it would jump)} or {ok: false, why}. leg: the next
   jump of the route it is on (routeTick), which its route does not refuse */
function canMove(P, star, day, leg) {
	const c = of(P); if (!c) return {ok: false, why: 'You own no carrier.'};
	if (!star || star.id == null) return {ok: false, why: 'Pick a star.'};
	if (c.move || (routeEnd(c) && !leg)) return {ok: false, why: ordersSay(c)};
	if (c.at.star == star.id) return {ok: false, why: c.name + ' is there.'};
	if (star.heart) return {ok: false, why: stopWhy(P, star)};
	const rift = String(c.at.star).startsWith('R:'); if (!!star.rift != rift) return {ok: false, why: acrossWhy(P)};
	if (day < (c.ready || 0)) return {ok: false, why: c.name + '\'s drive is resting from its last jump.'};
	const p = [star.x, star.y, star.z], d = distPc(c.at.p, p);
	if (d > MOVE.range) return {ok: false, why: star.name + ' is ' + d.toFixed(1) + ' pc from ' + c.name + ': its jump reaches ' + MOVE.range + ' pc. Send it there in stages.'};
	{ const bad = stopWhy(P, star); if (bad) return {ok: false, why: bad} }
	const fuel = fuelFor(c, d), have = c.hold.Fuel || 0;
	if (have < fuel) return {ok: false, d, fuel, why: 'The jump burns ' + fuel.toLocaleString('en') + ' t of Fuel from its hold (' + Math.floor(have).toLocaleString('en') + ' t aboard).'};
	return {ok: true, d, fuel, at: day + MOVE.prep};
}
/* the order: the Fuel is set aside now; it jumps at r.at. world: the body it will park by there (or none: the star) */
function orderMove(P, star, world, day, leg) {
	const r = canMove(P, star, day, leg); if (!r.ok) return r; const c = of(P);
	c.hold.Fuel -= r.fuel; if (c.hold.Fuel <= 0) { delete c.hold.Fuel; if (c.cost) delete c.cost.Fuel }
	c.move = {star: star.id, p: [star.x, star.y, star.z], name: star.name, world: world || null, at: r.at, fuel: r.fuel};
	return Object.assign({carrier: c}, r);
}
/* the order withdrawn before it jumps: the Fuel goes back in the hold */
function cancelMove(P) {
	const c = of(P), end = routeEnd(c); if (!c || (!c.move && !end)) return {ok: false, why: 'It has no orders.'};
	if (!c.move) { delete c.route; return {ok: true, to: end.name, route: true} }   /* (resting between two jumps of a route: the route is given up) */
	c.hold.Fuel = (c.hold.Fuel || 0) + c.move.fuel; const to = end ? end.name : c.move.local ? c.move.world || c.move.name : c.move.name; delete c.move; delete c.route; return Object.assign({ok: true, to}, end ? {route: true} : {});
}
/* ---- a route of several jumps given at once (the carriers plan, Part 4, item 2: "Several jumps make a route, one at a time"; track C) ----
   A star farther than one jump is reached by stops, each within MOVE.range of the last: planRoute finds them (the star that makes the
   most way towards the end, looked for in a small ball at the far edge of the jump's reach, as travel.js does for a ship: every star in
   reach is tens of thousands in the Glow), never at a place it may not park. orderRoute orders the first jump as any jump and keeps the
   rest: c.route = {stops: [{star, p, name}] (the end last), world (the body it parks by at the end)}. As the clock goes, routeTick orders
   the next once its drive has rested; between stops it parks by the star. Its Fuel is set aside jump by jump, but the route is refused
   unless the Fuel for all of it is aboard; a jump that cannot be ordered when its turn comes (the Fuel gone, a front come) ends the route
   where it is. Withdrawing the order gives up the route. */
const ROUTE = {max: 16, reach: [0.92, 0.8, 0.65, 0.5, 0.35]};
const Gx = () => req('galaxy.js', 'RiftGalaxy');
function planRoute(P, star, day) {
	const c = of(P); if (!c) return {ok: false, why: 'You own no carrier.'};
	if (!star || star.id == null) return {ok: false, why: 'Pick a star.'};
	if (c.move || routeEnd(c)) return {ok: false, why: ordersSay(c)};
	if (c.at.star == star.id) return {ok: false, why: c.name + ' is there.'};
	const rift = String(c.at.star).startsWith('R:'); if (!!star.rift != rift) return {ok: false, why: acrossWhy(P)};
	{ const bad = stopWhy(P, star); if (bad) return {ok: false, why: bad} }
	if (day < (c.ready || 0)) return {ok: false, why: c.name + '\'s drive is resting from its last jump.'};
	const tp = [star.x, star.y, star.z], G = Gx(), legs = []; let cur = c.at.p, curId = c.at.star;
	for (let h = 0; h < ROUTE.max; h++) {
		const d = distPc(cur, tp); if (d <= MOVE.range) { legs.push({star, d}); break }
		if (!G || !G.starsNear || (G.realm && (G.realm() == 'rift') != rift)) return {ok: false, why: star.name + ' is ' + d.toFixed(1) + ' pc from ' + c.name + ': plot its route from a map of the galaxy it is in.'};
		const u = tp.map((v, i) => (v - cur[i]) / d); let best = null;
		for (const reach of ROUTE.reach) {
			const ctr = cur.map((v, i) => v + u[i] * MOVE.range * reach), n = (G.densityHere ? G.densityHere(...ctr) : 0) + 1e-9, r = Math.min(MOVE.range * (1 - reach), Math.max(0.6, Math.cbrt(60 / (n * 4.19))));
			for (const x of G.starsNear(ctr[0], ctr[1], ctr[2], r)) { if (x.id == curId || x.id == star.id || x.heart || x.kind != 'star') continue; const xp = [x.x, x.y, x.z], ds = distPc(cur, xp), way = d - distPc(xp, tp); if (ds > MOVE.range || way <= 0 || (best && way <= best.way) || stopWhy(P, x)) continue; best = {star: x, d: ds, way, p: xp} }
			if (best) break;
		}
		if (!best) return {ok: false, why: 'No star to stop at was found on the way to ' + star.name + ' (' + d.toFixed(1) + ' pc to go): send it there in stages.'};
		legs.push({star: best.star, d: best.d}); cur = best.p; curId = best.star.id;
	}
	if (!legs.length || legs[legs.length - 1].star.id != star.id) return {ok: false, why: star.name + ' is more than ' + ROUTE.max + ' jumps from ' + c.name + ': send it there in stages.'};
	const fuel = legs.reduce((t, l) => t + fuelFor(c, l.d), 0), have = c.hold.Fuel || 0, total = legs.reduce((t, l) => t + l.d, 0);
	if (have < fuel) return {ok: false, legs, d: total, fuel, why: (legs.length > 1 ? 'The route of ' + legs.length + ' jumps burns ' : 'The jump burns ') + fuel.toLocaleString('en') + ' t of Fuel from its hold (' + Math.floor(have).toLocaleString('en') + ' t aboard).'};
	return {ok: true, legs, d: total, fuel, at: day + MOVE.prep, arrive: day + legs.length * MOVE.prep + (legs.length - 1) * MOVE.cool};
}
/* the order: one jump as before; farther, the first jump now and the rest kept. world: the body it parks by at the end */
function orderRoute(P, star, world, day) {
	const r = planRoute(P, star, day); if (!r.ok) return r;
	if (r.legs.length == 1) return orderMove(P, star, world, day);
	const c = of(P), o = orderMove(P, r.legs[0].star, null, day); if (!o.ok) return o;
	c.route = {stops: r.legs.slice(1).map(l => ({star: l.star.id, p: [l.star.x, l.star.y, l.star.z], name: l.star.name})), world: world || null};
	return {ok: true, carrier: c, route: true, jumps: r.legs.length, d: r.d, fuel: r.fuel, first: {name: r.legs[0].star.name, d: o.d, fuel: o.fuel}, at: o.at, arrive: r.arrive, to: star.name};
}
/* as the clock goes: the route's next jump ordered once the drive has rested. lookup(id, p): the star of a stop (travel.js starAt).
   {ordered: true, to, at, fuel, left (jumps after this one), end} or {stopped: true, why, end} or null */
function routeTick(P, day, lookup) {
	const c = of(P), end = routeEnd(c); if (!c || !c.route) return null;
	if (!end) { delete c.route; return null }
	if (c.move || day < (c.ready || 0)) return null;
	const nx = c.route.stops[0], last = c.route.stops.length == 1, star = lookup ? lookup(nx.star, nx.p) : null;
	const r = star ? orderMove(P, star, last ? c.route.world : null, day, true) : {ok: false, why: nx.name + ' is not on the charts.'};
	if (!r.ok) { delete c.route; return {stopped: true, why: r.why, end: end.name} }
	c.route.stops.shift(); const left = c.route.stops.length; if (!left) delete c.route;
	return {ordered: true, to: star.name, at: r.at, fuel: r.fuel, left, end: end.name};
}
/* ---- the power's notice on arrival (the carriers plan, Part 4, item 5: "the local power notices (its reputation's rules for a large
   armed object, start: none for friendly powers, a fine in a hostile one's space)"; track C) ----
   When it has jumped into a system a great power holds: that power says so. Where the pilot is Hostile to it (reputation.js hostile:
   at -500 or below, or commissioned by its enemy), the carrier is fined NOTICE.fine SU in that power's coin, owed as a bounty there
   is (paid at its ports), once for each arrival. Nothing in space no power holds, nor in the Rift; a move within a system is no arrival.
   place: its record's new place (moveTick's `to`). {owner, name, tier, fine: null | {amount, code}, text} or null */
const NOTICE = {fine: 50000};
function notice(P, place, day) {
	const c = of(P); if (!c || !place || !Array.isArray(place.p) || String(place.star).startsWith('R:')) return null;
	const cl = F.claimAt(place.p), id = cl && !cl.contested ? cl.owner : null, m = id && F.byId(id); if (!m) return null;
	const Rp = req('reputation.js', 'RiftReputation'), rep = (P.rep || {})[id] || 0, tier = Rp.tier(rep), nm = m.name;
	if (Rp.hostile(P, id)) { const code = m.currency ? m.currency.code : 'SU', amount = inCoin(NOTICE.fine, code, day); P.bounties = P.bounties || {}; P.bounties[code] = (P.bounties[code] || 0) + amount;
		return {owner: id, name: nm, tier, fine: {amount, code}, text: nm + ' has marked ' + c.name + ' in its space: the carrier of a pilot it holds hostile is fined ' + amount.toLocaleString('en') + ' ' + code + ', owed at its ports.'} }
	return {owner: id, name: nm, tier, fine: null, text: nm + (id == P.origin || rep >= 100 ? ' welcomes ' + c.name + ' to its space.' : rep < -100 ? ' has marked ' + c.name + ' in its space. It is watched: no fine while you are not hostile to it.' : ' notes ' + c.name + '\'s arrival in its space.')};
}
/* ---- a move within a system (the carriers plan, Part 4, item 1; the owner, 2026-12-26: "Moves within a system") ----
   Ordered from the orrery ("Move carrier here", a body picked): to a star, a world or a moon of the system it is parked in, one
   the pilot has found (the orrery shows no other). In the spirit of the jump, shorter: it makes ready for SHIFT.prep (two hours of
   the clock: two minutes of play), moves, and rests SHIFT.cool; it burns SHIFT.fuel tonnes of Fuel from its hold empty, up to twice
   that with its hold full (the jump's rule for its load), set aside at the order and given back if it is withdrawn. The same
   record as a jump's, with `local`: c.move = {star (its own), p, name (the star's), world (the body, or null: the main star), at,
   fuel, local: true}. One order at a time, of either kind. */
const SHIFT = {prep: 2 / 24, cool: 1 / 24, fuel: 5};
const shiftFuel = c => Math.max(1, Math.round(SHIFT.fuel * (1 + MOVE.load * Math.min(1, held(c) / CARRIER.hold))));   /* (to the nearest tonne) */
/* may it be moved to body ({name, kind: 'star' | 'planet' | 'moon', main: the system's main star}) of the system starId? */
function canShift(P, starId, body, day) {
	const c = of(P); if (!c) return {ok: false, why: 'You own no carrier.'};
	if (c.at.star != starId) return {ok: false, why: c.name + ' is not in this system: send it here from the star map first.'};
	if (!body || typeof body.name != 'string' || !body.name || !['star', 'planet', 'moon'].includes(body.kind)) return {ok: false, why: 'A carrier parks by a star, a world or a moon.'};
	if (c.move || routeEnd(c)) return {ok: false, why: ordersSay(c)};
	const world = body.main ? null : body.name;
	if ((c.at.world || null) == world) return {ok: false, why: c.name + ' is parked there.'};
	if (day < (c.ready || 0)) return {ok: false, why: c.name + '\'s drive is resting from its last move.'};
	const fuel = shiftFuel(c), have = c.hold.Fuel || 0;
	if (have < fuel) return {ok: false, fuel, why: 'The move burns ' + fuel.toLocaleString('en') + ' t of Fuel from its hold (' + Math.floor(have).toLocaleString('en') + ' t aboard).'};
	return {ok: true, fuel, at: day + SHIFT.prep, world, to: body.name};
}
function orderShift(P, starId, body, day) {
	const r = canShift(P, starId, body, day); if (!r.ok) return r; const c = of(P);
	c.hold.Fuel -= r.fuel; if (c.hold.Fuel <= 0) { delete c.hold.Fuel; if (c.cost) delete c.cost.Fuel }
	c.move = {star: c.at.star, p: c.at.p.slice(), name: c.at.star == starId && body.main ? body.name : c.at.name, world: r.world, at: r.at, fuel: r.fuel, local: true};
	return Object.assign({carrier: c}, r);
}
/* ---- the Lorentzian Drive: its own crossing between the galaxy and the Rift (the carriers plan, Part 8; the owner, 2026-12-28: "25
   million SU, 5 days (120 minutes) and 300 t of fuel per crossing") ----
   From wherever it is parked, in either galaxy, with no black hole to reach: it makes ready for CROSS.prep days of the clock, is at the
   star nearest the matching place in the other galaxy (galaxy.js toRift, fromRift), and rests CROSS.cool. CROSS.fuel tonnes of Fuel out of
   its hold whatever its load, set aside at the order and given back if it is withdrawn. The record is a jump's with `cross`: c.move =
   {star, p, name, world, at, fuel, cross: true}. */
const CROSS = {prep: 5, cool: 1, fuel: 300};
const inTheRift = c => !!c && String(c.at.star).startsWith('R:');
/* the star it would cross to: the nearest to the matching place where it may park (stopWhy: not the Maw, not a front, not the home of a
   power the pilot is at odds with). The same star every time for the same place and standing; the last answer is kept */
let crossKept = null;
function crossStar(P) {
	const c = of(P), G = Gx(); if (!c || !G || !G.inRealm) return null;
	const rift = inTheRift(c), key = c.at.star + '|' + c.at.p.join() + '|' + (rift ? F.majors().filter(m => ((P.rep || {})[m.id] || 0) < 0).map(m => m.id).join() : '');
	if (crossKept && crossKept.key == key) return crossKept.star;
	const p = rift ? G.fromRift(c.at.p) : G.toRift(c.at.p), fits = x => x.kind == 'star' && !x.heart && !stopWhy(P, x);
	/* (a ball to begin with of about twelve stars, the centre crowded and the rim empty, then twice as wide: fronts are thin enough that the
	   star taken is never more than some 6 pc off, in 40,000 places tried) */
	const star = G.inRealm(rift ? 'normal' : 'rift', () => {
		for (let R = Math.min(40, Math.max(0.01, Math.cbrt(12 / ((G.densityHere(...p) + 1e-9) * 4.19)))); R < 600; R *= 2) { const x = G.starsNear(p[0], p[1], p[2], R).find(fits); if (x) return x }   /* (starsNear: the nearest first) */
		return null });
	crossKept = {key, star}; return star;
}
/* may it cross? {ok, star, rift (into the Rift, or out of it), world (the pilot's colony there, or null: the star), fuel (t), at} or {ok: false, why} */
function canCross(P, day) {
	const c = of(P); if (!c) return {ok: false, why: 'You own no carrier.'};
	if (!has(P, 'lorentz')) return {ok: false, why: SAY_NOT('lorentz')};
	const q = {rift: !inTheRift(c), fuel: CROSS.fuel}, no = why => Object.assign(q, {ok: false, why});
	if (c.move || routeEnd(c)) return no(ordersSay(c));
	const star = crossStar(P); if (!star) return no('No star to park by was found at the matching place.');
	const col = (P.colonies || []).find(x => x.id == star.id && x.stage != 'lapsed' && x.stage != 'lost'); Object.assign(q, {star, world: col ? col.world || null : null});
	if (day < (c.ready || 0)) return no(c.name + '\'s drive is resting from its last jump.');
	const have = c.hold.Fuel || 0; if (have < q.fuel) return no('A crossing burns ' + q.fuel + ' t of Fuel from its hold (' + Math.floor(have).toLocaleString('en') + ' t aboard).');
	return Object.assign(q, {ok: true, at: day + CROSS.prep});
}
function orderCross(P, day) {
	const r = canCross(P, day); if (!r.ok) return r; const c = of(P), s = r.star;
	c.hold.Fuel -= r.fuel; if (c.hold.Fuel <= 0) { delete c.hold.Fuel; if (c.cost) delete c.cost.Fuel }
	c.move = {star: s.id, p: [s.x, s.y, s.z], name: s.name, world: r.world, at: r.at, fuel: r.fuel, cross: true};
	return Object.assign({carrier: c}, r);
}
/* as the clock goes: at its hour it jumps and is there. {jumped: true, crossed (between the galaxies), from (the place it left), to (its record's new place)} or null */
function moveTick(P, day) {
	const c = of(P); if (!c || !c.move || day < c.move.at) return null;
	const from = c.at, m = c.move, local = !!m.local && m.star == c.at.star;   /* (a move within its system: only the body it is parked by changes) */
	c.at = local ? Object.assign({}, c.at, {p: c.at.p.slice(), world: m.world || null}) : {star: m.star, p: m.p.slice(), port: 'orbital', name: m.name, world: m.world || null}; c.ready = m.at + (local ? SHIFT.cool : m.cross ? CROSS.cool : MOVE.cool); delete c.move; carry(P);
	return {jumped: !local, local, crossed: !!m.cross, from, to: c.at, name: c.name};
}
/* a record from a save: itself made safe, or null */
function clean(x) {
	const num = v => typeof v == 'number' && isFinite(v), obj = o => o && typeof o == 'object' && !Array.isArray(o), numMap = o => obj(o) && Object.values(o).every(v => num(v) && v >= 0);
	if (!obj(x) || typeof x.name != 'string' || !nameOk(x.name) || !obj(x.at) || typeof x.at.star != 'string' || !Array.isArray(x.at.p) || x.at.p.length != 3 || !x.at.p.every(num) || typeof x.at.port != 'string' || typeof x.at.name != 'string') return null;
	if (!obj(x.paid) || !num(x.paid.amount) || x.paid.amount < 0 || typeof x.paid.code != 'string' || !num(x.bought)) return null;
	const services = {}; if (obj(x.services)) for (const k of Object.keys(CARRIER.services)) if (num(x.services[k])) services[k] = x.services[k];
	const hold = {}; if (numMap(x.hold)) for (const [k, v] of Object.entries(x.hold).slice(0, 60)) if (v > 0) hold[k] = v;
	const cost = {}; if (numMap(x.cost)) for (const k of Object.keys(hold)) if (x.cost[k] != null) cost[k] = x.cost[k];   /* (0.9.100) */
	/* (its orders, and its drive's rest: 2026-12-26) */
	const mv = obj(x.move) && typeof x.move.star == 'string' && Array.isArray(x.move.p) && x.move.p.length == 3 && x.move.p.every(num) && typeof x.move.name == 'string' && x.move.name.length <= 60 && num(x.move.at) && num(x.move.fuel) && x.move.fuel >= 0
		? {star: x.move.star, p: x.move.p.slice(), name: x.move.name, world: typeof x.move.world == 'string' ? x.move.world.slice(0, 60) : null, at: x.move.at, fuel: x.move.fuel} : null;
	if (mv && x.move.local === true && mv.star == x.at.star) mv.local = true;   /* (a move within its system) */
	if (mv && x.move.cross === true && mv.star.startsWith('R:') != x.at.star.startsWith('R:')) mv.cross = true;   /* (a crossing: the Lorentzian Drive) */
	/* (the services aboard) its market's orders */
	let market = null; if (obj(x.market) && obj(x.market.orders)) { market = {orders: {}, day: num(x.market.day) ? Math.floor(x.market.day) : null};
		for (const [g, o] of Object.entries(x.market.orders).slice(0, 80)) { if (!Object.prototype.hasOwnProperty.call(E.GOODS, g) || !obj(o)) continue; const pr = v => num(v) && v > 0 && v <= MARKET.max ? v : null, tn = (v, d) => num(v) && v >= 0 && v <= CARRIER.hold ? Math.floor(v) : d, buy = pr(o.buy), sell = pr(o.sell);
			if (buy != null || sell != null) market.orders[g] = {buy, upTo: tn(o.upTo, CARRIER.hold), sell: sell != null && buy != null && sell < buy ? null : sell, keep: tn(o.keep, 0)} } }
	return Object.assign(market ? {market} : {}, {name: x.name, at: {star: x.at.star, p: x.at.p.slice(), port: x.at.port, name: x.at.name, world: typeof x.at.world == 'string' ? x.at.world : null}, bought: x.bought, paid: {amount: x.paid.amount, code: x.paid.code}, services, hold, cost, fuel: num(x.fuel) && x.fuel >= 0 ? Math.min(x.fuel, CARRIER.tank) : 0},
		mv ? {move: mv} : {}, num(x.ready) ? {ready: x.ready} : {},
		/* (who may dock, and the stores: Part 5, item 3) */
		/* (a route's stops still to come: Part 4, item 2) */
		(() => { const st = []; if (obj(x.route) && Array.isArray(x.route.stops)) for (const q of x.route.stops.slice(0, ROUTE.max)) { if (!obj(q) || typeof q.star != 'string' || q.star.length > 60 || !Array.isArray(q.p) || q.p.length != 3 || !q.p.every(num) || typeof q.name != 'string' || q.name.length > 60) return {}; st.push({star: q.star, p: q.p.slice(), name: q.name}) }
			return st.length ? {route: {stops: st, world: typeof x.route.world == 'string' ? x.route.world.slice(0, 60) : null}} : {} })(),
		ALLOW.includes(x.allow) && x.allow != 'wing' ? {allow: x.allow} : {}, x.stores === false ? {stores: false} : {},
		(() => { const fr = []; if (Array.isArray(x.friends)) for (const f of x.friends.slice(0, FRIENDS * 2)) { const n = typeof f == 'string' ? friendName(f) : ''; if (n && fr.length < FRIENDS && !fr.some(g => sameName(g, n))) fr.push(n) } return fr.length ? {friends: fr} : {} })());
}
const RiftCarriers = {CROSS, inTheRift, crossStar, canCross, orderCross, ROUTE, stopWhy, routeEnd, planRoute, orderRoute, routeTick, NOTICE, notice, ALLOW, FRIENDS, GUEST, friendName, allowOf, friendsOf, storesOpen, setAllow, addFriend, dropFriend, mayDock, setStores, guestServices, guestFuel, guestArm, SHIFT, shiftFuel, canShift, orderShift, BERTH, berth, stowed, carry, refuel, rearm, refine, refinable, MARKET, orders, setOrder, marketTick, MOVE, fuelFor, canMove, orderMove, cancelMove, moveTick, SOLID, BEAMS, edgeLights, hullBall, hit, DOCK, deckOf, padKindFor, padAt, touch, PAD_WORD, TOUCH_SAY, get DECK() { const M0 = Me(); return M0 && M0.DECK }, PARK, room, load, unload, holder, parkedPos, CARRIER, of, cleanName, nameOk, sellsCarriers, canBuy, buy, rename, parkedAt, inSystem, held, canFit, fit, has, canSell, sell, clean};
if (isNode) module.exports = RiftCarriers; else root.RiftCarriers = RiftCarriers;
})(typeof self != 'undefined' ? self : this);
