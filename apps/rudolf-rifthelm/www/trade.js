/* ===== Rifthelm: trade (docs/plan-rifthelm.md, "Money", M3).
   The player (reputation.js: newPlayer) carries money in each great power's currency (wallet: code → coins) and
   goods in the ship's hold (cargo: good → tonnes, with what they cost on average in SU, so the market can show a
   profit).
   - Markets (economy.js: market) price in the holder's currency; you pay in it, so change money first at the
     station's exchange (Contacts). A contested system being fought over trades only in SU, through free traders:
     they take whatever you hold most of, at an 8% cut, and pay out in your home currency.
   - Trading for a power counts for its reputation (2 a thousand SU).
   - Services: fuel at the market's fuel price (a tank is a few tonnes, more on bigger ships); repairs at 8% of the
     ship's value for a ship wrecked from full.
   - Shipyards (0.3.8, hangar.js): none at an outpost station; bloom stations and settlements up to M, surface
     starports L, heavy landing fields XL, living-world stations and capitals everything; never an enemy's designs. Your ship is taken in part-exchange at 80% of its price there, and your cargo must fit.
   - Losing a ship: see insurance.js (a weekly policy with a great power, and where you wake up).
   GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const E = isNode ? require('./economy.js') : root.RiftEconomy, F = isNode ? require('./factions.js') : root.RiftFactions,
	S = isNode ? require('./ships.js') : root.RiftShips, R = isNode ? require('./reputation.js') : root.RiftReputation;
const TRADE = {freeCut: 0.08, repairShare: 0.08, tradeIn: 0.8, tankPerMetre: 0.35};
const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'Capital'];

/* a new player from their origin (reputation.js), with an empty hold */
function newPlayer(originId) { const P = R.newPlayer(originId); P.cargo = {}; P.cost = {}; return P }
const shipOf = id => S.hull(id);
/* (distress.js: a distress mission's black box or escape pods take their room too, and are the mission's, never the hold's) */
const held = P => Object.values(P.cargo || {}).reduce((t, q) => t + q, 0) + (P.missions || []).reduce((t, m) => t + (m && m.kind == 'distress' && !m.done && !m.delivered && m.aboard > 0 ? m.aboard : 0), 0) + ((P.salvage && P.salvage.pods) || []).length;   /* (and escape pods from wrecks: salvage.js) */
const free = (P, ship) => Math.max(0, ship.cargo - held(P));
const rate = (code, day) => code == 'SU' ? 1 : E.rate(code, day);
/* a wallet's worth in SU, at the day's rates */
const walletSU = (P, day) => Object.entries(P.wallet).reduce((t, [c, a]) => t + a / rate(c, day), 0);
/* everything: money, plus cargo at its base value */
const worth = (P, day) => walletSU(P, day) + Object.entries(P.cargo || {}).reduce((t, [g, q]) => t + q * E.GOODS[g], 0);
const origin = P => F.byId(P.origin);

/* paying `amount` in `code`; SU (free traders) is paid from the currency you hold most of, at their cut. (A purse in SU itself, the
   prologue's, pays and is paid as it stands: there is no money to change. No other pilot has one) */
const cutOf = code => code == 'SU' ? 0 : TRADE.freeCut;
function pay(P, amount, code, day, dry) {
	if (code != 'SU') {
		if ((P.wallet[code] || 0) + 1e-9 < amount) return {ok: false, why: 'money', need: amount, have: P.wallet[code] || 0, code};
		if (!dry) P.wallet[code] -= amount;
		return {ok: true, code, amount};
	}
	const best = Object.entries(P.wallet).filter(([, a]) => a > 0).sort((a, b) => b[1] / rate(b[0], day) - a[1] / rate(a[0], day))[0];
	if (!best) return {ok: false, why: 'money', need: amount, have: 0, code: 'SU'};
	const cost = amount * rate(best[0], day) / (1 - cutOf(best[0]));
	if (best[1] + 1e-9 < cost) return {ok: false, why: 'money', need: cost, have: best[1], code: best[0]};
	if (!dry) P.wallet[best[0]] -= cost;
	return {ok: true, code: best[0], amount: cost};
}
/* being paid; SU from free traders comes in your home currency, less their cut */
function receive(P, amount, code, day) {
	if (code == 'SU' && P.wallet.SU == null) { const c = origin(P).currency.code; code = c; amount = amount * rate(c, day) * (1 - TRADE.freeCut) }
	P.wallet[code] = (P.wallet[code] || 0) + amount;
	return {code, amount};
}

/* ---- the market ---- */
/* how many tonnes you could buy: the hold's free space and what you can pay */
/* a trade moves the port's market (economy.js record), and the market is priced again from it */
function settleMarket(P, mkt, good, qty, sold, day) { if (!mkt.key) return; E.record(P, mkt, good, qty, sold, day); if (mkt.again) Object.assign(mkt, mkt.again(P)) }
/* how much a port will take of a good now (what you hold, up to its demand) */
const canSell = (P, mkt, good) => { const q = mkt.prices[good]; return !q || !q.buy ? 0 : Math.min(P.cargo[good] || 0, q.demand == null ? Infinity : q.demand) };
function canBuy(P, ship, mkt, good, day) {
	const q = mkt.prices[good]; if (!q || q.none) return 0;
	const space = Math.min(free(P, ship), q.stock == null ? Infinity : q.stock); if (space <= 0) return 0;
	let money;
	if (mkt.currency != 'SU') money = (P.wallet[mkt.currency] || 0) / q.price;
	else { const c = Object.entries(P.wallet).sort((a, b) => b[1] / rate(b[0], day) - a[1] / rate(a[0], day))[0]; money = c ? c[1] / rate(c[0], day) * (1 - cutOf(c[0])) / q.price : 0 }
	return Math.max(0, Math.min(space, Math.floor(money + 1e-9)));
}
function buy(P, ship, mkt, good, qty, day) {
	const q = mkt.prices[good]; if (!q) return {ok: false, why: 'good'};
	if (q.none) return {ok: false, why: 'none'};   /* none for sale here (the Rift's goods, this side of the Maw) */
	qty = Math.floor(qty);
	if (qty <= 0) return {ok: false, why: 'qty'};
	if (qty > free(P, ship)) return {ok: false, why: 'hold', free: free(P, ship)};
	if (q.stock != null && qty > q.stock) return {ok: false, why: 'stock', stock: q.stock};   /* (0.3.7: the port's stock) */
	const p = pay(P, qty * q.price, mkt.currency, day);
	if (!p.ok) return p;
	const was = P.cargo[good] || 0;
	P.cost[good] = ((P.cost[good] || 0) * was + q.su * qty) / (was + qty);
	P.cargo[good] = was + qty;
	if (mkt.holder) R.act(P, 'trade', mkt.holder, {amount: qty * q.su / 1000});
	settleMarket(P, mkt, good, qty, false, day);
	return {ok: true, qty, paid: p};
}
function sell(P, mkt, good, qty, day) {
	const q = mkt.prices[good]; if (!q) return {ok: false, why: 'good'};
	if (!q.buy) return {ok: false, why: 'market'};
	qty = Math.floor(qty);
	const have = P.cargo[good] || 0;
	if (qty <= 0 || qty > have) return {ok: false, why: 'qty', have};
	if (q.demand != null && qty > q.demand) return {ok: false, why: 'demand', demand: q.demand};   /* (0.3.7: what the port still wants) */
	const got = receive(P, qty * q.price, mkt.currency, day), profit = (q.su - (P.cost[good] || q.su)) * qty;
	P.cargo[good] = have - qty; if (!P.cargo[good]) { delete P.cargo[good]; delete P.cost[good] }
	if (mkt.holder) R.act(P, 'trade', mkt.holder, {amount: qty * q.su / 1000});
	settleMarket(P, mkt, good, qty, true, day);
	return {ok: true, qty, got, profit};
}

/* ---- money changing at a station held by `holder` ---- */
function exchange(P, amount, from, to, day, holder) {
	if (amount <= 0 || (P.wallet[from] || 0) + 1e-9 < amount) return {ok: false, why: 'money'};
	const r = E.exchange(amount, from, to, day, holder);
	if (!r.ok) return r;
	P.wallet[from] -= amount; P.wallet[to] = (P.wallet[to] || 0) + r.amount;
	return {ok: true, got: r.amount, spread: r.spread};
}

/* ---- services ---- */
const tank = ship => ship.cells || Math.max(1, Math.round(ship.length * TRADE.tankPerMetre * (ship.tank || 1) * 10) / 10);   /* a better fuel tank (outfit.js) holds more; (0.9.1) its cells, the Fuel tanks' too */
/* filling the tank from `fuel` (0..1), at this market's fuel price (in its currency) */
function refuelCost(ship, fuel, mkt) { return (1 - fuel) * tank(ship) * mkt.prices.Fuel.price }
/* repairs: the share of the modules' health that's missing, of 8% of the ship's value, in the market's currency */
function repairCost(ship, fit, mkt, day, hull) {
	const tot = fit.modules.reduce((t, m) => t + m.max, 0), miss = fit.modules.reduce((t, m) => t + m.max - m.hp, 0);
	/* with the hull's health (a share), half the bill is the hull */
	const k = hull == null ? miss / tot : (miss / tot + Math.max(0, 1 - hull)) / 2;
	return k * TRADE.repairShare * S.value(ship) * rate(mkt.currency, day);
}
/* a replacement ship: 5% of its value, in the home currency */

/* ---- shipyards ---- */
/* what a port's yard sells here today (hangar.js services: 0.3.8, none at an outpost station, up to M at a bloom
   station or a settlement, L at a surface starport, XL at a heavy landing field, everything at a living world's
   station or a capital's port): never an enemy's designs. port: travel.js's port record, or its class.
   (the Ultra worlds plan, Part 9, item 5) In a system with a Wasteland world a port that keeps a yard or outfitters sells
   every hull there is, in SU, and the Precursors' own (outfit.js dearHull) */
const Hg = () => isNode ? require('./hangar.js') : root.RiftHangar, Of = () => isNode ? require('./outfit.js') : root.RiftOutfit;
function yard(port, star, day) {
	const every = typeof port == 'object' && Hg().services(port).precursor;
	if (star && star.rift && !every) return [];   /* the Rift's anchorages build nothing */
	const sizes = Hg().yardSizes(typeof port == 'string' ? {cls: port} : port);
	return S.ships().filter(s => sizes.includes(s.size)).map(s => ({ship: s, price: S.price(s.id, star, day)})).filter(x => x.price)
		.concat(every ? S.precursors().map(s => { const [low, high] = Of().dearHull(s); return {ship: s, price: {currency: 'SU', low, high}} }) : []);
}
/* what your ship fetches in part-exchange here (in the market's currency) */
function tradeIn(ship, star, day) {
	const p = S.price(ship.id, star, day);
	if (p) return {currency: p.currency, amount: TRADE.tradeIn * p.low};
	const mk = E.market(star, day);   /* an enemy's design: still worth its list value to a yard, less a fifth more */
	return {currency: mk.currency, amount: 0.6 * ship.priceSU[0] * rate(mk.currency, day)};
}
/* (port: where, so that only what its yard sells is sold; without it, any of the living's ships) */
function buyShip(P, currentId, newId, star, day, port) {
	const cur = shipOf(currentId), nu = shipOf(newId), p = port ? (yard(port, star, day).find(x => x.ship.id == newId) || {}).price : S.price(newId, star, day);
	if (!nu || !p) return {ok: false, why: 'sold'};
	if (held(P) > nu.cargo) return {ok: false, why: 'hold', need: held(P), cap: nu.cargo};
	const ti = tradeIn(cur, star, day), cost = (p.low + p.high) / 2 - (ti.currency == p.currency ? ti.amount : 0);
	if (cost > 0) { const r = pay(P, cost, p.currency, day); if (!r.ok) return r }
	else receive(P, -cost, p.currency, day);
	P.ship.model = newId;
	return {ok: true, cost, currency: p.currency, tradeIn: ti.amount};
}

const RiftTrade = {canSell, TRADE, newPlayer, held, free, walletSU, worth, pay, receive, canBuy, buy, sell, exchange, tank, refuelCost, repairCost, yard, tradeIn, buyShip, rate};
if (isNode) module.exports = RiftTrade; else root.RiftTrade = RiftTrade;
})(typeof window != 'undefined' ? window : this);
