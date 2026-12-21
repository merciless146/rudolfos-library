/* ===== Rifthelm: Flashpoint: the market, the exchange and the black market (docs/plan-flashpoint.md Part 2c, items 2,
   7 and 8; Part 2d, items 4 and 6) =====
   Between battles a mercenary is at a port, and buys there:
   - Ports: a great power's capital; a power's port behind the front, where its transports leave its mercenaries after a
     battle; or one of the galaxy's free ports. Going to another port takes a game day, as a contract does (no fare: the
     mercenary rides with the transports). A power the mercenary is Hostile with doesn't let them in.
   - The market: Advanced and Prototype items, opened by standing with the maker's power (fp-gear.js opens), priced as
     Rifthelm prices ships (ships.js price): the list in the maker's own space, +10% at an ally's port, +25% elsewhere
     and at a free port, +40% near a front; an enemy maker's gear isn't sold. Paid in the station's currency at the day's
     rate, or at a free port, in SU from the currency held most, at the free traders' cut (trade.js pay). 10% off ten or
     more of one item, 15% off fifty. Standard is issued and Contraband is never sold here.
   - Restocking: what a fitting still needs for so many clones, bought together.
   - The exchange: Rifthelm's spreads at a power's port (an enemy's coin refused), 8% at a free port, and the black
     market's 15% anywhere, any coin for any other. (0.22.0) An independent colony's scrip (fp-colony.js) is changed at a
     free port's 8% wherever it is changed, 15% on the black market.
   - The black market: Contraband only, between the mercenaries of one galaxy on this computer (the service that lets
     players trade with each other comes later: Part 2c, item 8). A listing is kept in the galaxy record
     (world.listings, save.js): {id, by, name, key, price, code, day, until, st, buyer}; st 'open', then 'sold',
     then 'done' once its seller has had the money or the item back. Listing costs 2% of the asking price, not refunded, and
     takes the item out of the seller's stock; it lasts 30 days, then the item goes back. The seller is paid when they
     are next played. The seller's save keeps the ids of their listings (m.lists), and only those are ever settled, so a
     listing an older window brings back can't pay or return an item twice.
   Pure, for node and the page. GPL-2.0-or-later. ===== */
(function (root) {
'use strict';
const isNode = typeof module != 'undefined';
const F = isNode ? require('../factions.js') : root.RiftFactions, E = isNode ? require('../economy.js') : root.RiftEconomy, Tr = isNode ? require('../trade.js') : root.RiftTrade, Gr = isNode ? require('./fp-gear.js') : root.RiftFpGear;
const num = v => typeof v == 'number' && isFinite(v);
const obj = v => v && typeof v == 'object' && !Array.isArray(v);
const K = {ally: 1.1, abroad: 1.25, front: 1.4, bulk: [[50, 0.85], [10, 0.9]], freeCut: 0.08, blackCut: 0.15, fee: 0.02, days: 30, keep: 60, open: 10, max: 9999, hostile: -500};

/* ---------- ports ---------- */
const nm = o => o.name.replace(/^The /, '');
const freeports = () => F.minors().filter(m => m.type == 'freeport');
const capital = id => ({k: 'cap', id});
/* a port checked from a save: {k: 'cap'|'front'|'free', id, name (a front port's system)}; else the home capital */
function portOk(p, origin) {
	if (obj(p) && typeof p.id == 'string') {
		const o = F.byId(p.id);
		if (p.k == 'cap' && o && o.kind == 'major') return capital(o.id);
		if (p.k == 'front' && o && o.kind == 'major' && typeof p.name == 'string' && p.name) return {k: 'front', id: o.id, name: p.name.replace(/[<>]/g, '').slice(0, 40)};
		if (p.k == 'free' && o && o.type == 'freeport') return {k: 'free', id: o.id};
	}
	return capital(origin);
}
/* the port behind the front a battle leaves its mercenary at */
const frontPort = c => ({k: 'front', id: c.side, name: String(c.sysName).slice(0, 40)});
/* what a port is: who holds it (a great power's id, or null at a free port), the currency it deals in ('SU' at a free
   port), its name and whose it is */
function station(p) {
	const o = F.byId(p.id);
	return p.k == 'free' ? {k: p.k, id: p.id, holder: null, code: 'SU', name: nm(o), power: null} : {k: p.k, id: p.id, holder: o.id, code: o.currency.code, name: p.k == 'cap' ? o.home.name : p.name, power: nm(o)};
}
/* where a mercenary can go from here: every capital whose power isn't Hostile, home first and then their own cluster's,
   and the free ports */
function places(m) {
	const home = F.byId(m.origin), same = p => p.k == m.port.k && p.id == m.port.id;
	const caps = F.majors().filter(o => ((m.rep || {})[o.id] || 0) >= K.hostile).sort((a, b) => (b.id == home.id) - (a.id == home.id) || (b.cluster == home.cluster) - (a.cluster == home.cluster)).map(o => capital(o.id));
	return caps.concat(freeports().map(o => ({k: 'free', id: o.id}))).filter(p => !same(p));
}

/* ---------- (0.23.0) travel: who hires at a port ----------
   The owner, 2026-12-20: going to a port lets a mercenary "view and take contracts offered by the controlling
   superpower/faction as well. Powers and factions allied to the owning group or in proximity of the port also offer
   contracts but at a lower number". At a port, then:
   - its holder (a great power's capital, or its port behind a front) offers its contracts in full (flashpoint.js offers);
   - its allies, then the powers nearest it (the two nearest within NEAR parsecs, not its enemies), offer up to OTHER
     each, OTHER_ALL in all, none against the holder;
   - at a free port, which no power holds, only the nearest powers;
   - none from a power the mercenary is Hostile with (it wouldn't let them in).
   Where a port is: a capital at its power's home; a port behind the front at that front's system; a free port where it
   lies that day. */
const NEAR = 20, OTHER = 2, OTHER_ALL = 4;
function placeOf(p, day) {
	const o = F.byId(p.id); if (!o) return null;
	if (p.k == 'free') { const w = F.whereIs ? F.whereIs(o, day || 0) : null; return (w && w.site && w.site.at) || (o.sites && o.sites[0] && o.sites[0].at) || null }
	if (p.k == 'front') { for (const w of F.wars()) if (w.a == o.id || w.b == o.id) { const x = w.systems.find(y => y.name == p.name); if (x) return x.at } }
	return o.at || null;
}
function hosts(p, m, day) {
	const st = station(p), H = st.holder, here = placeOf(p, day), out = [], seen = new Set(), ok = id => ((m.rep || {})[id] || 0) > K.hostile;
	if (H && ok(H)) { out.push({id: H, role: 'owner', n: null}); seen.add(H) }
	const add = (id, role) => { if (seen.has(id) || !ok(id) || (H && F.relation(id, H) < 0)) return; seen.add(id); out.push({id, role, n: OTHER}) };
	if (H) for (const o of F.majors()) if (o.id != H && F.relation(o.id, H) > 0) add(o.id, 'ally');
	if (here) F.majors().filter(o => !seen.has(o.id) && o.at).map(o => ({o, d: Math.hypot(o.at[0] - here[0], o.at[1] - here[1], o.at[2] - here[2])})).filter(x => x.d <= NEAR)
		.sort((a, b) => a.d - b.d).filter(x => !(H && F.relation(x.o.id, H) < 0) && ok(x.o.id)).slice(0, 2).forEach(x => add(x.o.id, 'near'));
	return out;
}

/* ---------- the market ---------- */
/* what a maker's gear costs at a port against its list: null where it isn't sold */
function factor(makerId, st) {
	const mk = Gr.maker(makerId); if (!mk) return null;
	if (!st.holder) return K.abroad;
	const r = mk.power == st.holder ? 1 : F.relation(mk.power, st.holder); if (r < 0) return null;
	if (st.k == 'front') return K.front;
	return mk.power == st.holder ? 1 : r > 0 ? K.ally : K.abroad;
}
const bulk = n => (K.bulk.find(([k]) => n >= k) || [0, 1])[1];
const rateOf = (code, day, ctx) => code == 'SU' ? 1 : E.rate(code, day, ctx);
/* n copies of an item at a port: {su, code, each, total, off}, or null where it isn't sold. rate: the station's
   currency's, when the caller has it already (the day's, the same for every item) */
function quote(r, n, st, rate) {
	if (!r || (r.tier != 'adv' && r.tier != 'pro') || !Gr.sold(r.id)) return null;
	const f = factor(r.maker, st); if (f == null || !(n >= 1)) return null;
	const su = Gr.price(r) * f, each = su * rate, total = Math.max(1, Math.round(each * n * bulk(n)));
	return {su, each, n, total, off: 1 - bulk(n), code: st.code};
}
const count = (m, r) => m.stock[Gr.key(r)] || 0;
/* buying n copies: the stock and the money changed, or why not: 'sold' (not here), 'standing', 'full', 'money' */
function buy(m, r, n, st, day, ctx) {
	r = Gr.refOk(r); n = Math.floor(n);
	const q = quote(r, n, st, rateOf(st.code, day, ctx)); if (!q) return {ok: false, why: 'sold'};
	if (!Gr.opens(m.rep, r.maker, r.tier)) return {ok: false, why: 'standing'};
	if (count(m, r) + n > K.max) return {ok: false, why: 'full'};
	const p = pay(m, q.total, st, day, ctx); if (!p.ok) return p;
	m.stock[Gr.key(r)] = count(m, r) + n;
	return {ok: true, n, code: p.code, paid: p.amount};
}
/* paying a price at a port; at a free port it is in SU, from the currency held most, at the free traders' cut */
function pay(m, total, st, day, ctx, dry) {
	if (st.code != 'SU') { const have = m.wallet[st.code] || 0; if (have + 1e-9 < total) return {ok: false, why: 'money', code: st.code, need: total, have}; if (!dry) m.wallet[st.code] = have - total; return {ok: true, code: st.code, amount: total} }
	return Tr.pay(m, total, 'SU', day, dry);
}
/* the makers of an item at a port, for the market's list: those that will sell first, cheapest first, then those whose
   standing is still to be earned */
function shelf(m, id, tier, st, rate) {
	return Gr.makers().filter(mk => Gr.makes(mk, id)).map(mk => { const r = Gr.ref(id, tier, mk.id), q = quote(r, 1, st, rate); return q && {mk, r, q, open: Gr.opens(m.rep, mk.id, tier), have: count(m, r)} }).filter(Boolean)
		.sort((a, b) => b.open - a.open || a.q.su - b.q.su || ((m.rep || {})[b.mk.power] || 0) - ((m.rep || {})[a.mk.power] || 0));
}
/* what a fitting still needs for `clones` clones' worth, bought here: {items: [{r, n, q}], total, code, cant: the items that
   can't be had here (Contraband, an enemy's, or standing short)} */
function needs(m, f, clones, st, rate) {
	const per = {}; for (const [, r] of Gr.refs(f)) if ((r.tier || 'std') != 'std') per[Gr.key(r)] = (per[Gr.key(r)] || 0) + 1;
	const items = [], cant = [];
	for (const [k, n1] of Object.entries(per)) { const r = Gr.parseKey(k), n = Math.max(0, Math.min(K.max, n1 * clones) - count(m, r)); if (!n) continue;
		const q = quote(r, n, st, rate); if (q && Gr.opens(m.rep, r.maker, r.tier)) items.push({r, n, q}); else cant.push(r) }
	return {items, cant, total: items.reduce((a, x) => a + x.q.total, 0), code: st.code};
}
/* buying all of it, or nothing */
function restock(m, f, clones, st, day, ctx) {
	const w = needs(m, f, clones, st, rateOf(st.code, day, ctx)); if (!w.items.length) return {ok: false, why: 'sold'};
	const p = pay(m, w.total, st, day, ctx); if (!p.ok) return p;
	for (const x of w.items) m.stock[Gr.key(x.r)] = count(m, x.r) + x.n;
	return {ok: true, n: w.items.reduce((a, x) => a + x.n, 0), code: p.code, paid: p.amount};
}

/* ---------- the exchange (Part 2d, item 4) ---------- */
/* what `amount` of one coin gives of another at a port, or (black) on its black market: {ok, amount, cut} or why not */
const isScrip = c => typeof c == 'string' && /^X[A-HJ-NP-Z]{2}$/.test(c);   /* (0.22.0: as fp-colony.js reads colonies.js scripCode) */
const coinOk = c => isScrip(c) || F.majors().some(m => m.currency.code == c);
function change(amount, from, to, st, day, ctx, black) {
	if (!(amount > 0) || from == to || !coinOk(from) || !coinOk(to)) return {ok: false, why: 'amount'};
	if (black || !st.holder || isScrip(from) || isScrip(to)) { const cut = black ? K.blackCut : K.freeCut; return {ok: true, amount: E.exchangeAnywhere(amount, from, to, day, cut, ctx), cut} }
	const r = E.exchange(amount, from, to, day, st.holder, ctx); return r.ok ? {ok: true, amount: r.amount, cut: r.spread} : {ok: false, why: 'enemy'};
}
function exchange(m, amount, from, to, st, day, ctx, black) {
	if ((m.wallet[from] || 0) + 1e-9 < amount) return {ok: false, why: 'money', code: from, need: amount, have: m.wallet[from] || 0};
	const r = change(amount, from, to, st, day, ctx, black); if (!r.ok) return r;
	m.wallet[from] = Math.max(0, m.wallet[from] - amount); m.wallet[to] = (m.wallet[to] || 0) + r.amount;
	return r;
}

/* ---------- the black market (Part 2c, item 7) ---------- */
const fee = price => Math.max(1, Math.ceil(price * K.fee));
const mine = (m, L) => L.filter(x => x.by == m.id && x.st == 'open');
/* a Contraband item put up for sale: out of the stock, the fee paid, the listing in the galaxy's list */
function list(m, L, k, price, code, day) {
	const r = Gr.parseKey(k); price = Math.round(price);
	if (!r || r.tier != 'cb' || !(m.stock[k] >= 1)) return {ok: false, why: 'item'};
	if (!(price >= 1 && price <= 1e9) || !F.majors().some(x => x.currency.code == code)) return {ok: false, why: 'price'};
	if (mine(m, L).length >= K.open) return {ok: false, why: 'many'};
	const f = fee(price); if ((m.wallet[code] || 0) < f) return {ok: false, why: 'money', code, need: f, have: m.wallet[code] || 0};
	m.wallet[code] -= f; if (!--m.stock[k]) delete m.stock[k];
	m.lseq = (m.lseq || 0) + 1; const x = {id: m.id + ':' + m.lseq, by: m.id, name: m.name || '', key: k, price, code, day, until: day + K.days, st: 'open'};
	m.lists.push(x.id); L.push(x);
	return {ok: true, listing: x, fee: f};
}
/* what is for sale on a day: every open listing whose time isn't up */
const forSale = (L, day) => L.filter(x => x.st == 'open' && day < x.until && Gr.parseKey(x.key)).sort((a, b) => a.until - b.until);
/* bought: the buyer pays the asking price in the seller's currency and has the item at once */
function take(m, L, id, day) {
	const x = forSale(L, day).find(y => y.id == id); if (!x || x.by == m.id) return {ok: false, why: 'gone'};
	const have = m.wallet[x.code] || 0; if (have < x.price) return {ok: false, why: 'money', code: x.code, need: x.price, have};
	if ((m.stock[x.key] || 0) >= K.max) return {ok: false, why: 'full'};
	m.wallet[x.code] = have - x.price; m.stock[x.key] = (m.stock[x.key] || 0) + 1; x.st = 'sold'; x.buyer = m.id;
	return {ok: true, listing: x};
}
/* a mercenary's own listings settled (when they are next played): the sold paid out, the unsold past their days back in the
   stock. Returns what happened: [{listing, sold}] */
function settle(m, L, day) {
	const out = [];
	for (const x of L) { if (x.by != m.id || x.st == 'done') continue;
		const own = m.lists.includes(x.id);
		if (x.st == 'sold') { if (own) { m.wallet[x.code] = (m.wallet[x.code] || 0) + x.price; out.push({listing: x, sold: true}) } }
		else if (!own || day >= x.until) { if (own) { m.stock[x.key] = Math.min(K.max, (m.stock[x.key] || 0) + 1); out.push({listing: x, sold: false}) } }
		else continue;
		x.st = 'done'; m.lists = m.lists.filter(i => i != x.id);
	}
	return out;
}
/* the list tidied: a listing not yet settled stays for its seller however long they are away; the settled are kept a while,
   so a game still open on an older copy can't bring them back; one whose seller is gone (ids: the mercenaries there are)
   goes when it is sold or its time is up */
function tidy(L, ids, day) { return L.filter(x => x.st == 'done' ? day < x.until + K.keep : ids.includes(x.by) || (x.st == 'open' && day < x.until)) }

const RiftFpMarket = {K, NEAR, OTHER, OTHER_ALL, placeOf, hosts, capital, portOk, frontPort, station, places, factor, bulk, rateOf, quote, buy, pay, shelf, needs, restock, change, exchange, isScrip, fee, mine, list, forSale, take, settle, tidy, freeports};
if (isNode) module.exports = RiftFpMarket; else root.RiftFpMarket = RiftFpMarket;
})(typeof window != 'undefined' ? window : globalThis);
