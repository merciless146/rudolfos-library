/* ===== Rifthelm: the starport, docked (docs/plan-rifthelm.md, M3; the design canvas's "starport menu").
   Frontier's layout, modern finish: a status strip on top (port, holder, day, the local currency's rate, cargo,
   legal standing, money here); Elite Dangerous's services row (refuel, repair, restock); one screen at a time, chosen
   from the function bar along the bottom (F1–F9, or 1–9): Launch, Station, Market, Bulletin board, Shipyard,
   Outfitting, Contacts (authority, war office, exchange), Cartographics and lounges, Status.
   Everything is real: the market (economy.js) in the holder's currency, the exchange's spreads, the yard's stock
   and part-exchange (trade.js), the war office's contracts (factions.js), your reputation (reputation.js).
   RiftPort.open(env): env = {P, ship (stats), fit, fuel(), setFuel(f), star, port, stationName, day, onLaunch(),
   onShip(id), say(text), cue(name)}. M4: restocking munitions, repairs that mend the hull too, war contracts taken at
   the bulletin board, and the missions in hand on the Status screen. M5: Universal Cartographics buys your survey
   data and lets you name your first discoveries; the bulletin board carries the cartographers' contracts.
   M5b: the colonial office (from Contacts): your colonies and their builds, haulage contracts, and the planner for
   claims within one jump. Outfitting: the ship's modules in four categories (core, internal, external, utility),
   bought, swapped and stored; linguistic decoders loaded with languages. A port whose people you can't understand
   (no decoder for their language) keeps its services closed, fuel excepted.
   env.school: the prologue's port, kept by Core Security, which is no power (play.js proSchool): its name, its board and its
   desk in place of a power's, and what it does for a learner (may).
   GPL-2.0-or-later. ===== */
(function () {
'use strict';
const Fl = window.RiftFlags;   /* (0.9.6) the great powers' flags */
const G = window.RiftGalaxy, F = window.RiftFactions, E = window.RiftEconomy, S = window.RiftShips, M = window.RiftModules, R = window.RiftReputation, Tr = window.RiftTrade,
	C = window.RiftCombat, En = window.RiftEncounters, X = window.RiftExplore, Co = window.RiftColonies, O = window.RiftOutfit, Ins = window.RiftInsurance, T = window.RiftTravel, Hg = window.RiftHangar, Ct = window.RiftContracts, Sp = window.RiftShipPlan, Cb = window.RiftContraband, Ca = window.RiftCareer, Cl = window.RiftCloak;
const Ro = window.RiftRoles, Sz = window.RiftSizeView, Me = window.RiftMeshes, Pa = window.RiftPaints;   /* (0.9.61) the paint shop */
const At = window.RiftArtificer;   /* (the crafting plan: who makes things from blueprints) */
const Af = window.RiftArtFind;   /* (its Part 4: where the nearest one is, and what the blueprints still need) */
const Wo = window.RiftWork;   /* (the board of a Wasteland system's port) */
const Ro_ = null;   /* (0.9.52) ships' role profiles; (0.9.53) their size profiles */
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const fmt = (n, d) => (+n).toLocaleString('en-US', {minimumFractionDigits: d || 0, maximumFractionDigits: d || 0});
const money = (n, c) => c + ' ' + fmt(n, n < 100 ? 1 : 0);
const nm = id => F.byId(id).name.replace(/^The /, '');
const SCREENS = [['launch', 'Launch'], ['station', 'Station'], ['market', 'Market'], ['bulletin', 'Bulletin'], ['shipyard', 'Shipyard'], ['outfitting', 'Outfitting'], ['contacts', 'Contacts'], ['carto', 'Carto & lounges'], ['status', 'Status']];
const ICON = {
	launch: '<path d="M12 3v13M6 9l6-6 6 6M5 21h14"/>', station: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>', market: '<path d="M5 20V11M11 20V5M17 20v-7M3 20h18"/>',
	bulletin: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 8h8M8 12h8M8 16h5"/>', shipyard: '<path d="M12 3l7 17-7-4-7 4z"/>',
	outfitting: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M5 19l3-3M16 8l3-3"/>',
	contacts: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 15c3 0 5 2 5 5"/>',
	carto: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>', status: '<path d="M4 17a8 8 0 0 1 16 0"/><path d="M12 17l4-5"/>'};
const svg = k => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + '</svg>';

let env = null, root = null, screen = 'station', sel = {good: null, ship: null}, ex = {from: null, to: null, amount: ''}, mkt = null, naming = {};
function open(e) {
	env = e; root = document.getElementById('port'); root.hidden = false;
	const myCol = env.port && env.port.colony ? Co.worldColonyAt(env.P, env.star.id) : null;   /* (0.5.5: another pilot's colony's market too) */
	/* (0.3.7) this port's own market: its kind and world, its people, and the trades you've made there */
	mkt = E.market(env.star, env.day, Object.assign({port: env.port, P: env.P}, myCol ? {holder: env.port.owner, econ: Co.economy(myCol, env.star), people: myCol.pop || 0, feed: Co.feeds(myCol, env.star, env.day)} : {}));
	/* (0.3.8) modules kept before storage had places are taken in here */
	if (env.place && Hg.services(env.port).storage) Hg.adopt(env.P, env.place);
	screen = 'station'; sel = {good: Object.keys(mkt.prices)[0], ship: null};
	const codes = Object.keys(env.P.wallet).filter(c => env.P.wallet[c] > 0);
	ex = {from: mkt.currency != 'SU' && env.P.wallet[mkt.currency] > 0 ? mkt.currency : codes[0], to: mkt.currency != 'SU' ? mkt.currency : codes[0], amount: ''};
	root.onclick = click; root.onkeydown = key; root.oninput = input;
	render();
	const b = root.querySelector('[data-screen="station"]'); if (b) b.focus();
}
function close() { root.hidden = true; root.innerHTML = ''; env = null; ROLE.pin = null }
/* ---------- (0.9.100) aboard the pilot's own fleet carrier (carriers.js; the carriers plan, Part 3): its hold, loaded from
   and to the ship, its services, and the way back out. Not a port: no market, no yard ---------- */
/* (the carriers plan, Part 3, item 4: "Services that work") each fitted service does its work here. The port's own screens are
   used where it has them (the hangar's list, outfitting from storage, cartographics), with the carrier as a port no power holds:
   what is paid aboard is paid in SU. `cscr`: the screen shown, of CSCR; e.keep: the same screen again (a ship taken out) */
const CSCR = [['deck', 'Deck', null, 'station'], ['cmarket', 'Market', 'market', 'market'], ['hangar', 'Hangar', 'hangar', 'shipyard'], ['outfit', 'Outfitting', 'hangar', 'outfitting'], ['carto', 'Cartographics', 'carto', 'carto']];
let cscr = 'deck', cord = {};
function openCarrier(e) {
	const keep = e.keep && env && env.carrier ? cscr : 'deck';
	env = e; root = document.getElementById('port'); root.hidden = false; mkt = {carrier: true, currency: 'SU', holder: null, prices: {}}; cscr = keep; cord = {};
	root.onclick = deckClick; root.onkeydown = null; root.oninput = input;
	deck(); const b = root.querySelector('[data-act="launch"]'); if (b) b.focus();
}
/* the rows of the hold: every good in the ship or aboard, and the buttons that move it. `cap`: the ship's hold */
function holdRows(cap) {
	const Cr = window.RiftCarriers, me = env.P, c = Cr.of(me), goods = [...new Set([...Object.keys(me.cargo || {}), ...Object.keys(c.hold)])].sort();
	if (!goods.length) return '<p class="muted small">Nothing in your hold or the carrier\'s.</p>';
	const full = Cr.room(me) <= 0, shipFull = Tr.held(me) >= cap;
	return '<table class="pt-table"><thead><tr><th>Good</th><th class="num">In your ship</th><th class="num">Aboard the carrier</th><th></th></tr></thead><tbody>' + goods.map(g => { const a = (me.cargo || {})[g] || 0, b = c.hold[g] || 0;
		return '<tr><td>' + esc(g) + '</td><td class="num">' + fmt(a) + ' t</td><td class="num">' + fmt(b) + ' t</td><td><button class="pt-ghost" data-act="crload" data-g="' + esc(g) + '"' + (a > 0 && !full ? '' : ' disabled') + '>To the carrier</button> <button class="pt-ghost" data-act="crunload" data-g="' + esc(g) + '"' + (b > 0 && !shipFull ? '' : ' disabled') + '>To your ship</button></td></tr>' }).join('') + '</tbody></table>'
		+ '<div class="pt-btns"><button class="pt-ghost" data-act="crloadall"' + (Tr.held(me) > 0 && !full ? '' : ' disabled') + '>All to the carrier</button></div>';
}
/* the carrier's market: the pilot's standing orders, good by good (carriers.js setOrder), beside what the port in its system
   asks today (env.refPrices(): economy.js market's prices, or null where there is no port: no traders come) */
function cmarket() {
	const Cr = window.RiftCarriers, me = env.P, c = Cr.of(me), ord = Cr.orders(me), ref = env.refPrices ? env.refPrices() : null, goods = Object.keys(E.GOODS);
	const g = goods.includes(sel.good) ? sel.good : (sel.good = Object.keys(ord)[0] || goods[0]), o = ord[g] || {}, q = ref && ref[g];
	const pr = v => v == null ? '—' : fmt(v, 1), val = (k, d) => cord[g + ':' + k] != null ? cord[g + ':' + k] : d == null ? '' : String(d);
	const rows = goods.map(k => { const x = ord[k] || {}, r = ref && ref[k]; return '<button class="pt-row' + (k == g ? ' on' : '') + '" data-good="' + k + '"><span>' + k + '</span><span class="num">' + fmt(c.hold[k] || 0) + '</span><span class="num muted">' + (r ? fmt(r.su, 1) : '—') + '</span><span class="num">' + (x.buy != null ? pr(x.buy) : '') + '</span><span class="num">' + (x.sell != null ? pr(x.sell) : '') + '</span><span class="num muted">' + (x.buy != null ? 'to ' + fmt(x.upTo) + ' t' : x.sell != null && x.keep ? 'keeps ' + fmt(x.keep) + ' t' : '') + '</span></button>' }).join('');
	const will = !q ? 'No port in this system: no traders come while it is parked here.'
		: [o.buy != null ? (q.none ? 'Nobody here has ' + g + ' to sell.' : o.buy >= q.su ? 'Traders will sell it ' + g + ' at ' + pr(o.buy) + ' SU.' : 'It pays less than the port here asks (' + pr(q.su) + ' SU): no trader sells to it.') : '', o.sell != null ? (!q.buy ? 'Nobody here wants ' + g + '.' : o.sell <= q.su ? 'Traders will buy ' + g + ' from it at ' + pr(o.sell) + ' SU.' : 'It asks more than the port here pays (' + pr(q.su) + ' SU): no trader buys from it.') : ''].filter(Boolean).join(' ') || 'No order for ' + g + '.';
	return h1('Market', 'Your orders, in SU a tonne · free traders work them once a day, up to ' + fmt(Cr.MARKET.day) + ' t each way, taking their 8% cut')
		+ '<div class="pt-split"><section class="pt-card pt-table" role="list"><div class="pt-thead"><span>Good</span><span class="num">Aboard t</span><span class="num">Port here SU</span><span class="num">It pays</span><span class="num">It asks</span><span class="num">Tonnes</span></div>' + rows + '</section>'
		+ '<aside class="pt-card pt-side" id="crOrder"><span class="pt-label">Order</span><div class="pt-big">' + esc(g) + '</div><dl><dt>Aboard</dt><dd>' + fmt(c.hold[g] || 0) + ' t</dd><dt>The port here</dt><dd>' + (q ? fmt(q.su, 1) + ' SU' + (q.none ? ' · none to sell' : ' · ' + fmt(q.stock) + ' t in stock') + (q.buy ? ' · wants ' + fmt(q.demand) + ' t' : '') : 'none') + '</dd></dl>'
		+ '<div class="pt-form"><label>It pays, SU a tonne<input data-cord="' + esc(g) + ':buy" inputmode="decimal" maxlength="12" value="' + esc(val('buy', o.buy)) + '" placeholder="does not buy"></label><label>until it holds, t<input data-cord="' + esc(g) + ':upTo" inputmode="numeric" maxlength="6" value="' + esc(val('upTo', o.buy != null ? o.upTo : null)) + '" placeholder="' + Cr.CARRIER.hold + '"></label>'
		+ '<label>It asks, SU a tonne<input data-cord="' + esc(g) + ':sell" inputmode="decimal" maxlength="12" value="' + esc(val('sell', o.sell)) + '" placeholder="does not sell"></label><label>keeping back, t<input data-cord="' + esc(g) + ':keep" inputmode="numeric" maxlength="6" value="' + esc(val('keep', o.sell != null ? o.keep : null)) + '" placeholder="0"></label></div>'
		+ '<div class="pt-btns"><button class="pt-primary" data-act="crorder" data-g="' + esc(g) + '">Set the order</button><button class="pt-ghost" data-act="crnoorder" data-g="' + esc(g) + '"' + (ord[g] ? '' : ' disabled') + '>Withdraw it</button></div>'
		+ '<p class="small" id="crWill">' + esc(will) + '</p><p class="muted small">Traders sell to the carrier where it pays no less than the port in its system, and buy where it asks no more; never more than that port has or wants. You pay and are paid in SU, through free traders.</p></aside></div>';
}
const notFitted = id => { const s = window.RiftCarriers.CARRIER.services[id]; return h1(s.name) + '<section class="pt-card pt-narrow"><p>Not fitted. A shipyard that builds capital ships fits it, where the carrier is parked: ' + money(s.price, 'SU') + ', once.</p></section>' };
function deckMain() {
	const Cr = window.RiftCarriers, me = env.P, c = Cr.of(me), ship = env.ship;
	if (cscr == 'cmarket') return Cr.has(me, 'market') ? cmarket() : notFitted('market');
	if (cscr == 'hangar') { const st = Cr.stowed(me); return Cr.has(me, 'hangar') ? h1('Hangar', 'Ships and modules kept aboard go where the carrier goes') + '<section class="pt-card" id="crHangar">' + hangarList() + '<p class="muted small">A stored ship keeps its fit, its modules\' health, its fuel and anything in its hold. One kept at a port is sent for from here, as between ports (with an empty hold; ' + money(Hg.HANGAR.local, 'SU') + ' at once within a system). ' + st.modules + (st.modules == 1 ? ' module is' : ' modules are') + ' stored aboard: Outfitting fits them and takes them out.</p></section>' : notFitted('hangar') }
	if (cscr == 'outfit') return Cr.has(me, 'hangar') ? outfitting() : notFitted('hangar');
	if (cscr == 'carto') return Cr.has(me, 'carto') ? carto() : notFitted('carto');
	const svc = Object.entries(Cr.CARRIER.services).map(([id, s]) => '<div class="pt-claim"><div><b>' + esc(s.name) + '</b><span class="muted small">' + esc(s.text) + '</span></div><span class="' + (s.standard || c.services[id] != null ? 'good' : 'muted') + ' small">' + (s.standard ? 'Standard' : c.services[id] != null ? 'Fitted' : 'Not fitted') + '</span></div>').join('');
	return '<div class="pt-cols">'
		+ '<section class="pt-card" id="crHold" style="grid-column:span 2"><h2>Hold</h2><p class="small">' + fmt(Cr.CARRIER.hold) + ' t, and it goes where the carrier goes. Parked in a system where you are building, it is the depot: N at the constructor hands over from this hold as well as your ship\'s, and hired haulage there costs less.</p>' + holdRows(ship.cargo) + '</section>'
		+ '<section class="pt-card"><h2>Services</h2>' + svc + '<p class="muted small">Fitted at a shipyard that builds capital ships, where the carrier is parked. Each does its work here, aboard.</p>'
		/* (the carriers plan, Part 4; 2026-12-26) its orders */
		/* (Part 4, item 2) a route of several jumps: the jump in hand, how many follow and where it ends; or, resting between two, the next */
		+ '<h2>Moving it</h2>' + (c.move ? '<p class="small" id="crMove">Under orders: it ' + (c.move.local ? 'moves to <b>' + esc(c.move.world || c.move.name) + '</b>, in this system,' : c.move.cross ? 'crosses ' + (String(c.move.star).startsWith('R:') ? 'into the Rift' : 'home to the galaxy') + ', to <b>' + esc(c.move.name) + '</b>' + (c.move.world ? ', by ' + esc(c.move.world) : '') + ',' : 'jumps to <b>' + esc(c.move.name) + '</b>') + ' at day ' + clockText(c.move.at) + ' (' + fmt(c.move.fuel) + ' t of Fuel set aside).' + (Cr.routeEnd(c) ? ' Then ' + c.route.stops.length + ' more ' + (c.route.stops.length == 1 ? 'jump' : 'jumps') + ' to <b>' + esc(Cr.routeEnd(c).name) + '</b>, each when its drive has rested.' : '') + ' Stay aboard to go with it.' + (c.move.cross && !ship.phaser ? ' Left behind, a ship with no dimensional phaser cannot follow it.' : '') + '</p><div class="pt-btns"><button class="pt-ghost" data-act="crcancel">Withdraw the order</button></div>'
			: Cr.routeEnd(c) ? '<p class="small" id="crMove">On a route to <b>' + esc(Cr.routeEnd(c).name) + '</b>: ' + c.route.stops.length + ' more ' + (c.route.stops.length == 1 ? 'jump' : 'jumps') + '. Its drive rests until day ' + clockText(c.ready || 0) + ', then it makes ready for <b>' + esc(c.route.stops[0].name) + '</b>. Stay aboard to go with it.</p><div class="pt-btns"><button class="pt-ghost" data-act="crcancel">Withdraw the order</button></div>'
			: '<p class="muted small" id="crMove">No orders. To move it: on the star map (G, in flight) pick a star and press "Move carrier here": one jump within ' + Cr.MOVE.range + ' pc, a route of several to a star farther off. Each jump burns Fuel from its own hold, about a tonne a parsec empty and twice that full (' + fmt(Math.floor(c.hold.Fuel || 0)) + ' t aboard), takes ten hours to make ready, and rests five after. Within a system: in the orrery (the map\'s second tab) pick a body you have found and press "Move carrier here": ' + Cr.shiftFuel(c) + ' t of Fuel, two hours to make ready, one to rest.</p>')
		+ crossRow(c)
		+ patrolLine()
		+ '<div class="pt-btns"><button class="pt-primary" data-act="launch">Launch</button></div></section>' + dockCard() + '</div>';
}
/* (the carriers plan, Part 8) the Lorentzian Drive, where it is fitted: where a crossing would take it, what it burns and when it would be
   there, and the button that orders it; nothing while it is under orders (withdrawn by the button above, as a jump is) */
function crossRow(c) {
	const Cr = window.RiftCarriers; if (!Cr.has(env.P, 'lorentz') || c.move || Cr.routeEnd(c)) return '';
	const q = Cr.canCross(env.P, env.day);
	return '<h2>' + esc(Cr.CARRIER.services.lorentz.name) + '</h2><p class="small" id="crCross">' + (q.star ? 'From here it crosses ' + (q.rift ? 'into the Rift' : 'home to the galaxy') + ', to <b>' + esc(q.star.name) + '</b>' + (q.world ? ', by ' + esc(q.world) : '') + ', the nearest star to the matching place where it may park. ' : '')
		+ 'Five days to make ready, a day\'s rest after, and ' + fmt(q.fuel) + ' t of Fuel from its hold; the way back burns as much. Everything aboard goes with it, and you if you stay aboard.' + (q.ok ? '' : ' <b>' + esc(q.why) + '</b>') + '</p>'
		+ '<div class="pt-btns"><button class="pt-ghost" data-act="crcross"' + (q.ok ? '' : ' disabled') + '>' + (q.rift ? 'Cross to the Rift' : 'Cross to the galaxy') + '</button></div>';
}
/* (Part 5, item 1) whose security flies about it where it is parked, on the owner's deck and a guest's */
const patrolLine = () => { const p = env.patrol && env.patrol(); return '<h2>Security here</h2><p class="small" id="crPatrol">' + (p ? 'Patrolled by the security of <b>' + esc(p.name) + '</b>, as its stations are. Pilots it wants are not safe near it.' : 'None: no power keeps the peace in this space. Whoever waits near the carrier is yours to deal with.') + ' The carrier itself is never attacked.</p>' };
/* (the carriers plan, Part 5, item 3: "Wing guests") aboard the carrier of the wing's host, as a guest: whose it is, its orders, and
   the way out. Its hold and its services are its owner's. env.guest: {owner, move: null | {name, day, local}} */
function guestDeck() {
	const g = env.guest, ship = env.ship, me = env.P, sv = g.svc || [], has = id => sv.includes(id), busy = !!(g.busy && g.busy());
	const top = '<header class="pt-top"><button class="pt-menu" data-act="menu" aria-label="Menu (Esc)" title="Menu (Esc)"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><div class="pt-name"><b>' + esc(env.stationName) + '</b><span>' + esc(g.owner) + '\'s fleet carrier · parked by ' + esc(env.parked) + '</span></div><div class="pt-stats">'
		+ stat('Day', '<span data-clock>' + clockText(env.day) + '</span>', false, true) + stat('Cargo', Tr.held(env.P) + '/' + ship.cargo + ' t') + '</div></header>';
	/* (Part 5, item 3's rest; track C) the services a guest may use, of those its owner has fitted: refuel and rearm out of the owner's
	   hold (asked of the owner's game: env.guest.ask; closed where the owner keeps the stores), repairs paid by the guest, and
	   cartographics for the guest's own data. The hold, the market, the hangar and the refinery are the owner's */
	let svc = '';
	if (env.fit && (has('refuel') || has('repair'))) {
		const cells = ship.cells || 1, free = cells - env.fuelU(), repCost = Tr.repairCost(ship, env.fit, mkt, env.day, hull()), tons = C.missing(ship, me.combat), kept = 'Kept for its owner';
		svc = '<div class="pt-svc" id="crSvc">' + (has('refuel') ? svcBtn('gsrefuel', 'Refuel', !g.stores ? kept : free > 0.05 ? 'From the carrier\'s hold · ' + cellsTxt() : 'Tanks full · ' + cellsTxt(), !g.stores || free <= 0.05 || busy) : '')
			+ (has('repair') ? svcBtn('gsrepair', 'Repair', repCost > 0.005 ? money(repCost, 'SU') + ' · hull ' + Math.round(hull() * 100) + '%' : 'Hull and modules whole', repCost <= 0.005)
				+ svcBtn('gsrearm', 'Rearm', !C.loadout(ship).guns.length ? 'No weapons fitted' : !g.stores ? kept : tons > 0.001 ? Math.ceil(tons - 1e-9) + ' t of Munitions from the carrier\'s hold' : 'Magazines full', !g.stores || tons <= 0.001 || busy) : '')
			+ '<div class="pt-fill"></div><span class="pt-ship">Aboard · ' + esc(ship.name) + ' ' + esc(ship.size) + ' ' + esc(ship.role) + '</span></div>';
	}
	const tabs = CSCR.filter(([k]) => k == 'deck' || (k == 'carto' && has('carto'))); if (!tabs.some(([k]) => k == cscr)) cscr = 'deck';
	const bar = tabs.length > 1 ? '<nav class="pt-bar" aria-label="Fleet carrier">' + tabs.map(([k, label, , icon]) => '<button data-cscr="' + k + '" class="' + (k == cscr ? 'on' : '') + '"' + (k == cscr ? ' aria-current="page"' : '') + '>' + svg(icon) + '<span>' + label + '</span></button>').join('') + '</nav>' : '';
	const open = [has('refuel') ? 'Refuel' + (g.stores ? ' (from its hold, no charge)' : ' (not now: its Fuel is kept for its owner)') : '', has('repair') ? 'Repair (you pay, in SU)' : '', has('repair') ? 'Rearm' + (g.stores ? ' (from its hold, no charge)' : ' (not now: its Munitions are kept for its owner)') : '', has('carto') ? 'Cartographics (your own data)' : ''].filter(Boolean);
	const card = '<section class="pt-card pt-narrow" id="crGuest"><h2>Aboard as a guest of the wing</h2>'
		+ (open.length ? '<p>This is ' + esc(g.owner) + '\'s carrier. Its hold, its market, its hangar and its refinery are its owner\'s.</p><p class="small" id="crOpen">Open to you aboard: ' + esc(open.join('; ')) + '.</p>'
			: '<p>This is ' + esc(g.owner) + '\'s carrier. Its hold and its services are its owner\'s.</p>')
		+ '<p class="small">Stay aboard and you go where it goes: when it jumps or moves you are carried with it. The wing\'s clock is its host\'s: being carried adds no time of your own.</p>'
		+ '<h2>Moving it</h2><p class="small" id="crMove">' + (g.move ? 'Under orders: it ' + (g.move.local ? 'moves to <b>' + esc(g.move.name) + '</b>, in this system,' : (g.move.cross ? 'crosses ' + (g.move.rift ? 'into the Rift' : 'home to the galaxy') + ', to <b>' : 'jumps to <b>') + esc(g.move.name) + '</b>') + ' at day ' + clockText(g.move.day) + '. Stay aboard to go with it.' : 'No orders.') + '</p>' + patrolLine()
		+ '<div class="pt-btns"><button class="pt-primary" data-act="launch">Launch</button></div></section>';
	root.innerHTML = '<div class="pt">' + top + svc + '<main class="pt-main">' + (cscr == 'carto' && has('carto') ? carto() : card) + '</main>' + bar + '</div>';
}
/* (Part 5, item 3's rest; track C) who may dock: the owner's list. Wing only, friends (the pilots named), or everyone; and whether
   guests may draw Fuel and Munitions from the hold. env.wingPilots(): the pilots flying with the owner now, offered for the list */
function dockCard() {
	const Cr = window.RiftCarriers, c = Cr.of(env.P), a = Cr.allowOf(c), fr = Cr.friendsOf(c), low = x => String(x).toLowerCase(), wing = (env.wingPilots ? env.wingPilots() : []).map(Cr.friendName).filter(n => n && !fr.some(f => low(f) == low(n)));
	const WHO = {wing: ['Wing only', 'Every pilot flying in your wing may dock.'], friends: ['Friends', 'Only the pilots on your list may dock, in your wing or not.'], everyone: ['Everyone', 'Any pilot who can reach it may dock. Today that is your wing: only a wing shares a galaxy.']};
	return '<section class="pt-card" id="crDock"><h2>Who may dock</h2><div class="pt-btns">' + Cr.ALLOW.map(k => '<button class="' + (k == a ? 'pt-primary' : 'pt-ghost') + '" data-act="crallow" data-who="' + k + '" aria-pressed="' + (k == a) + '">' + WHO[k][0] + '</button>').join('') + '</div><p class="small" id="crAllow">' + WHO[a][1] + '</p>'
		+ '<h2>Friends</h2>' + (fr.length ? fr.map(f => '<div class="pt-claim"><span>' + esc(f) + '</span><button class="pt-ghost" data-act="crunfriend" data-n="' + esc(f) + '">Take off</button></div>').join('') : '<p class="muted small">Nobody on the list.</p>')
		+ (wing.length ? '<div class="pt-btns">' + wing.map(n => '<button class="pt-ghost" data-act="crfriend" data-n="' + esc(n) + '">Add ' + esc(n) + '</button>').join('') + '</div>' : '')
		+ '<div class="pt-form"><label>A pilot\'s name, as the wing shows it<input id="crFriendIn" maxlength="40" autocomplete="off"></label></div><div class="pt-btns"><button class="pt-ghost" data-act="crfriendadd"' + (fr.length >= Cr.FRIENDS ? ' disabled' : '') + '>Add to the list</button></div>'
		+ '<h2>Guests and the hold</h2><p class="small" id="crStores">' + (Cr.storesOpen(c) ? 'Guests aboard may refuel and rearm from the Fuel and Munitions in its hold, at no charge, where those services are fitted.' : 'Its Fuel and Munitions are kept for you: guests may dock, repair and sell their data, but draw nothing from the hold.') + '</p>'
		+ '<div class="pt-btns"><button class="pt-ghost" data-act="crstores">' + (Cr.storesOpen(c) ? 'Keep the stores for yourself' : 'Open the stores to guests') + '</button></div></section>';
}
/* ---------- (plan-rifthelm-drydock-sectors.md, Part 9, item 5) moored to a colony's constructor ship: the build's own screen.
   What the build needs, what it has, what the pilot's hold has of it; the goods go over from the hold as they are (no flying
   them down to a site on the ground); and the way out. Not a port: no market, no services. env: {build: true, colony, world,
   ground, padWord, carrier (the pilot's own carrier's name when it is parked here: its hold gives too), give() -> {ok, text,
   done}, onLaunch} (the flag is "build": "constructor" is every object's own) ---------- */
function openBuild(e) {
	env = e; root = document.getElementById('port'); root.hidden = false; mkt = {build: true, currency: 'SU', holder: null, prices: {}};
	root.onclick = buildClick; root.onkeydown = null; root.oninput = null;
	buildDeck(); const b = root.querySelector('[data-act="cbgive"]:not([disabled])') || root.querySelector('[data-act="launch"]'); if (b) b.focus();
}
function buildDeck() {
	const c = env.colony, me = env.P, ship = env.ship, K = Co.PORTS[c.port], built = c.stage != 'building', left = built ? {} : Co.left(c), goods = Object.keys(c.need || {}).sort();
	const have = g => Math.min(left[g] || 0, (me.cargo || {})[g] || 0), can = goods.reduce((t, g) => t + have(g), 0), Cr = window.RiftCarriers, dep = env.carrier && Cr && Cr.of(me) ? Cr.of(me).hold : null, depCan = dep ? goods.reduce((t, g) => t + Math.min(Math.max(0, (left[g] || 0) - have(g)), Math.floor(dep[g] || 0)), 0) : 0;
	const top = '<header class="pt-top"><button class="pt-menu" data-act="menu" aria-label="Menu (Esc)" title="Menu (Esc)"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><div class="pt-name"><b>' + esc(env.stationName) + '</b><span>Building ' + (env.guest ? esc(env.guest) + '\'s' : 'your') + ' ' + esc(K.name.toLowerCase()) + (env.ground ? ' on ' : ' at ') + esc(env.world) + '</span></div><div class="pt-stats">'
		+ stat('Day', '<span data-clock>' + clockText(env.day) + '</span>', false, true) + stat('Cargo', Tr.held(me) + '/' + ship.cargo + ' t') + stat('Built', Math.round(Co.progress(c) * 100) + '%', true) + '</div></header>';
	const rows = goods.map(g => { const need = c.need[g], got = Math.min(need, c.got[g] || 0), l = left[g] || 0, h = (me.cargo || {})[g] || 0;
		return '<div class="pt-rep" data-cbgood="' + esc(g) + '"><span>' + esc(g) + (h ? ' <span class="' + (l ? 'gold' : 'muted') + '" data-cbhold>· ' + fmt(h) + ' t in your hold</span>' : '') + '</span><span class="num">' + fmt(got) + ' / ' + fmt(need) + ' t</span><span class="' + (l ? 'muted' : 'good') + '">' + (l ? fmt(l) + ' t to come' : 'all in') + '</span></div>' }).join('');
	root.innerHTML = '<div class="pt">' + top + '<main class="pt-main"><section class="pt-card pt-narrow" id="cbBuild"><h2>The build</h2>'
		+ (built ? '<p id="cbDone">The ' + esc(K.name.toLowerCase()) + ' is built. It opens tomorrow.</p>'
			: '<p>Moored' + (env.padWord ? ' at ' + esc(env.padWord) : '') + '. ' + (env.guest ? 'The build is ' + esc(env.guest) + '\'s, and its goods are its architect\'s to hand over.' : 'The goods the build needs go over straight from your hold' + (env.ground ? ': nothing has to be flown down to the site.' : '.')) + '</p>'
				+ '<p class="small" id="cbDue">' + Math.round(Co.progress(c) * 100) + '% built · to be finished by day ' + c.due + ' (' + Math.max(0, Math.ceil(c.due - env.day)) + ' days)' + (c.dry == 'with' ? ' · a drydock is built with it' : '') + '</p>')
		+ '<div id="cbGoods">' + rows + '</div>'
		+ (built || env.guest ? '' : '<p class="small" id="cbCan">' + (can ? fmt(can) + ' t in your hold are wanted.' : 'Nothing in your hold is wanted here.') + (dep ? ' ' + esc(env.carrier) + ', parked here, gives from its hold too' + (depCan ? ': ' + fmt(depCan) + ' t.' : ' (nothing wanted is aboard it).') : '') + '</p>')
		+ '<div class="pt-btns">' + (built || env.guest ? '' : '<button class="pt-primary" data-act="cbgive"' + (can || depCan ? '' : ' disabled') + '>Hand over from the hold</button>') + '<button class="' + (built || env.guest ? 'pt-primary' : 'pt-ghost') + '" data-act="launch">Cast off</button></div>'
		+ '<p class="muted small">A constructor is no port: nothing is bought, sold or mended here. Hired haulage and your own carrier deliver here as well.</p></section></main></div>';
}
function buildClick(e) {
	const t = e.target.closest && e.target.closest('[data-act]'); if (!t || t.disabled) return;
	const act = t.dataset.act;
	if (act == 'menu') { if (env.onMenu) env.onMenu(); return }
	if (act == 'launch') { const l = env.onLaunch; close(); l(); return }
	if (act == 'cbgive') { const E0 = env, r = E0.give(); E0.say(r.text, r.ok ? '#7fd1a8' : '#f2a33a'); E0.cue(r.ok ? 'scoop' : 'refused'); if (env !== E0) return;   /* (the port built: the constructor cast the ship off, and this screen is shut) */
		buildDeck(); const b = root.querySelector('[data-act="cbgive"]:not([disabled])') || root.querySelector('[data-act="launch"]'); if (b) b.focus() }
}
function deck() {
	if (env.guest) { guestDeck(); return }
	const Cr = window.RiftCarriers, me = env.P, c = Cr.of(me), ship = env.ship, has = id => Cr.has(me, id);
	const top = '<header class="pt-top"><button class="pt-menu" data-act="menu" aria-label="Menu (Esc)" title="Menu (Esc)"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><div class="pt-name"><b>' + esc(c.name) + '</b><span>Your fleet carrier · parked by ' + esc(env.parked) + '</span></div><div class="pt-stats">'
		+ stat('Day', '<span data-clock>' + clockText(env.day) + '</span>', false, true) + stat('Cargo', Tr.held(me) + '/' + ship.cargo + ' t') + stat('Carrier\'s hold', fmt(Cr.held(c)) + ' / ' + fmt(Cr.CARRIER.hold) + ' t', true) + '</div></header>';
	/* the services row, as a port's: what each fitted one would do now */
	let svc = '';
	if (env.fit && (has('refuel') || has('repair') || has('refinery'))) {
		const cells = ship.cells || 1, free = cells - env.fuelU(), fuel = Math.floor(c.hold.Fuel || 0), repCost = Tr.repairCost(ship, env.fit, mkt, env.day, hull()), tons = C.missing(ship, me.combat), mun = Math.floor(c.hold.Munitions || 0), rf = Cr.refinable(me);
		svc = '<div class="pt-svc" id="crSvc">' + (has('refuel') ? svcBtn('crrefuel', 'Refuel', free > 0.05 ? (fuel ? 'From the carrier\'s hold · ' : 'No Fuel aboard · ') + cellsTxt() : 'Tanks full · ' + cellsTxt(), free <= 0.05 || !fuel) : '')
			+ (has('repair') ? svcBtn('crrepair', 'Repair', repCost > 0.005 ? money(repCost, 'SU') + ' · hull ' + Math.round(hull() * 100) + '%' : 'Hull and modules whole', repCost <= 0.005)
				+ svcBtn('crrearm', 'Rearm', !C.loadout(ship).guns.length ? 'No weapons fitted' : tons > 0.001 ? Math.ceil(tons - 1e-9) + ' t of Munitions · ' + fmt(mun) + ' t aboard' : 'Magazines full', tons <= 0.001 || mun < Math.ceil(tons - 1e-9)) : '')
			+ (has('refinery') ? svcBtn('crrefine', 'Refine Fuel', rf ? fmt(rf) + ' t from the Water and Coal aboard' : 'No Water or Coal aboard', !rf) : '')
			+ '<div class="pt-fill"></div><span class="pt-ship">Aboard · ' + esc(ship.name) + ' ' + esc(ship.size) + ' ' + esc(ship.role) + '</span></div>';
	}
	const tabs = CSCR.filter(([k, , need]) => !need || has(need)); if (!tabs.some(([k]) => k == cscr)) cscr = 'deck';
	const bar = tabs.length > 1 ? '<nav class="pt-bar" aria-label="Fleet carrier">' + tabs.map(([k, label, , icon]) => '<button data-cscr="' + k + '" class="' + (k == cscr ? 'on' : '') + '"' + (k == cscr ? ' aria-current="page"' : '') + '>' + svg(icon) + '<span>' + label + '</span></button>').join('') + '</nav>' : '';
	root.innerHTML = '<div class="pt">' + top + svc + '<main class="pt-main">' + deckMain() + '</main>' + bar + '</div>';
}
/* what the port's own click may do aboard: the hangar's ships, modules in and out of storage, the survey data and its names */
const ABOARD_ACTS = ['hgswap', 'hgsend', 'ofstore', 'offitstore', 'ofsend', 'ofcloakin', 'selldata', 'rename', 'nameset', 'namernd'];
function deckClick(e) {
	const tab = e.target.closest && e.target.closest('[data-cscr]');
	if (tab && env.guest && !(tab.dataset.cscr == 'deck' || (tab.dataset.cscr == 'carto' && (env.guest.svc || []).includes('carto')))) return;
	if (tab) { cscr = tab.dataset.cscr; env.cue('tick'); deck(); const b = root.querySelector('[data-cscr="' + cscr + '"]'); if (b) b.focus(); return }
	const t = e.target.closest && e.target.closest('[data-act]');
	/* (a guest aboard: the menu, the way out, and the services its owner has fitted and opened: Part 5, item 3's rest) */
	if (env.guest) { const g = env.guest, sv = g.svc || [], act = t && !t.disabled ? t.dataset.act : null, me = env.P, again = () => { deck(); const b = root.querySelector('[data-act="' + act + '"]:not([disabled])') || root.querySelector('[data-act="launch"]'); if (b) b.focus() };
		if (act == 'menu' || act == 'launch') { /* below */ }
		else if (act == 'gsrefuel' && sv.includes('refuel') && g.stores) { const free = (env.ship.cells || 1) - env.fuelU(); if (free > 0.05 && g.ask('fuel', Math.ceil(free - 0.05))) { env.cue('tick'); again() } return }
		else if (act == 'gsrearm' && sv.includes('repair') && g.stores) { const tons = C.missing(env.ship, me.combat); if (tons > 0.001 && g.ask('arm', Math.ceil(tons - 1e-9))) { env.cue('tick'); again() } return }
		else if (act == 'gsrepair' && sv.includes('repair')) { const c = Tr.repairCost(env.ship, env.fit, mkt, env.day, hull()), p = c > 0.005 ? Tr.pay(me, c, 'SU', env.day) : {ok: false, code: 'SU'}; if (p.ok) { M.repair(env.fit); me.combat = Object.assign(me.combat || {}, {hull: 1}); if (env.onChange) env.onChange() }
			env.say(p.ok ? 'Repaired aboard ' + env.stationName + ': ' + money(p.amount, p.code) : c > 0.005 ? 'Not enough ' + p.code + ' to repair' : 'Hull and modules whole'); env.cue(p.ok ? 'clearance' : 'refused'); again(); return }
		else if (['selldata', 'rename', 'nameset', 'namernd'].includes(act) && sv.includes('carto') && cscr == 'carto') { click(e); if (env && env.onChange) env.onChange(); return }
		else return }
	if (!t) { if (env.carrier && e.target.closest && e.target.closest('button, [data-ofpick]')) click(e); return }   /* (a row, a tab or a slot of the port's own screens) */
	if (t.disabled) return;
	const Cr = window.RiftCarriers, me = env.P, act = t.dataset.act, done = (r, yes) => { env.say(r.ok ? yes : r.why); env.cue(r.ok ? 'clearance' : 'refused'); if (r.ok && env.onChange) env.onChange(); deck(); const b = root.querySelector('[data-act="' + act + '"]:not([disabled])'); if (b) b.focus() };
	if (act == 'menu') { if (env.onMenu) env.onMenu(); return }
	if (act == 'launch') { const l = env.onLaunch; close(); l(); return }
	/* (2026-12-26) its orders withdrawn, from its own screen */
	if (act == 'crcancel') { const r = Cr.cancelMove(me); env.say(r.ok ? 'The order to ' + r.to + ' is withdrawn' + (r.route ? ', and its route with it' : '') + ': its Fuel is back in the hold.' : r.why); env.cue(r.ok ? 'tick' : 'refused'); if (r.ok && env.onChange) env.onChange(); deck(); return }
	/* (Part 8) the Lorentzian Drive's crossing ordered */
	if (act == 'crcross') { const r = Cr.orderCross(me, env.day); env.say(r.ok ? Cr.of(me).name + ': making ready to cross ' + (r.rift ? 'into the Rift' : 'home to the galaxy') + ', to ' + r.star.name + ' (' + fmt(r.fuel) + ' t of Fuel). It crosses at day ' + clockText(r.at) + '. Be aboard to go with it.' : r.why); env.cue(r.ok ? 'clearance' : 'refused'); if (r.ok && env.onChange) env.onChange(); deck(); const b = root.querySelector('[data-act="crcancel"]'); if (b) b.focus(); return }
	/* (the services' work) */
	if (act == 'crrefuel') { const r = Cr.refuel(me, env.fuelU(), env.ship.cells || 1); if (r.ok) env.setFuel(r.fuelU / (env.ship.cells || 1)); done(r, r.ok && 'Refuelled from ' + Cr.of(me).name + '\'s hold: ' + fmt(r.moved) + ' t of Fuel.'); return }
	if (act == 'crrepair') { if (!Cr.has(me, 'repair')) return; const c = Tr.repairCost(env.ship, env.fit, mkt, env.day, hull()), p = Tr.pay(me, c, 'SU', env.day), r = p.ok ? {ok: true} : {ok: false, why: 'Not enough ' + p.code + ' to repair'}; if (p.ok) { M.repair(env.fit); me.combat = Object.assign(me.combat || {}, {hull: 1}) } done(r, p.ok && 'Repaired: ' + money(p.amount, p.code)); return }
	if (act == 'crrearm') { const r = Cr.rearm(me, C.missing(env.ship, me.combat)); if (r.ok) me.combat = C.refill(env.ship, me.combat); done(r, r.ok && 'Rearmed from ' + Cr.of(me).name + '\'s hold: ' + fmt(r.tons) + ' t of Munitions.'); return }
	/* (who may dock: Part 5, item 3's rest) */
	if (act == 'crallow') { const r = Cr.setAllow(me, t.dataset.who); done(r, r.ok && ({wing: 'Its deck is open to your wing.', friends: 'Its deck is open to the pilots on your list only.', everyone: 'Its deck is open to everyone.'})[r.allow]); const b = root.querySelector('[data-act="crallow"][data-who="' + t.dataset.who + '"]'); if (b) b.focus(); return }
	if (act == 'crfriend' || act == 'crfriendadd') { const el = root.querySelector('#crFriendIn'), r = Cr.addFriend(me, act == 'crfriend' ? t.dataset.n : el ? el.value : ''); done(r, r.ok && r.name + ' is on the list of who may dock.'); return }
	if (act == 'crunfriend') { const r = Cr.dropFriend(me, t.dataset.n); done(r, r.ok && r.name + ' is off the list.'); return }
	if (act == 'crstores') { const r = Cr.setStores(me, !Cr.storesOpen(Cr.of(me))); done(r, r.ok && (r.stores ? 'Guests may refuel and rearm from its hold.' : 'Its Fuel and Munitions are kept for you.')); return }
	if (act == 'crrefine') { const r = Cr.refine(me); done(r, r.ok && 'Refined aboard: ' + fmt(r.fuel) + ' t of Fuel from ' + Object.entries(r.used).map(([g, n]) => fmt(n) + ' t of ' + g).join(' and ') + '.'); return }
	if (act == 'crorder' || act == 'crnoorder') { const g = t.dataset.g, v = k => { const el = root.querySelector('[data-cord="' + g + ':' + k + '"]'); return el ? el.value.trim().replace(/,/g, '') : '' };
		const r = Cr.setOrder(me, g, act == 'crnoorder' ? {} : {buy: v('buy'), upTo: v('upTo'), sell: v('sell'), keep: v('keep')}, env.day); if (r.ok) for (const k of Object.keys(cord)) if (k.startsWith(g + ':')) delete cord[k];
		done(r, r.ok && (r.cleared ? 'No order for ' + g + ' now.' : g + ': ' + [r.order.buy != null ? 'it pays ' + fmt(r.order.buy, 1) + ' SU a tonne until it holds ' + fmt(r.order.upTo) + ' t' : '', r.order.sell != null ? 'it asks ' + fmt(r.order.sell, 1) + ' SU a tonne' + (r.order.keep ? ', keeping ' + fmt(r.order.keep) + ' t' : '') : ''].filter(Boolean).join('; ') + '.')); return }
	if (act == 'crload' || act == 'crunload' || act == 'crloadall') {
		const r = act == 'crloadall' ? (() => { let n = 0; for (const g of Object.keys(me.cargo || {})) { const x = Cr.load(me, g); if (x.ok) n += x.tons } return n ? {ok: true, tons: n, good: 'cargo'} : {ok: false, why: 'Nothing was moved.'} })()
			: act == 'crload' ? Cr.load(me, t.dataset.g) : Cr.unload(me, t.dataset.g, null, env.ship.cargo);
		env.say(r.ok ? fmt(r.tons) + ' t ' + r.good + (act == 'crunload' ? ' to your ship.' : ' to ' + Cr.of(me).name + '.') : r.why); env.cue(r.ok ? 'tick' : 'refused');
		if (r.ok && env.onChange) env.onChange();
		if (env.carrier) deck(); else render();
		return;
	}
	/* the port's own, of the screens shared with it */
	if (env.carrier && ABOARD_ACTS.includes(act) && Cr.has(me, act == 'selldata' || act == 'rename' || act == 'nameset' || act == 'namernd' ? 'carto' : 'hangar')) { click(e); if (env && env.onChange) env.onChange() }
}
const P = () => env.P;
const holder = () => mkt.holder;
const here = () => mkt.currency;
const rel = id => !id ? 0 : id == P().origin ? 1 : F.relation(P().origin, id);

/* ---------- the screen ---------- */
function render() {
	if (env.carrier) { deck(); return }   /* (aboard the pilot's own carrier: its own screen, with the port's inside it) */
	const pl = P(), ship = env.ship, cur = here(), o = holder() ? F.byId(holder()) : null;
	const fuelCost = Tr.refuelCost(ship, env.fuel(), mkt), repCost = Tr.repairCost(ship, env.fit, mkt, env.day, hull()), stock = restockCost();
	/* (0.9.23, the owner, 2026-12-15: the escape menu in port as in flight) the menu's button first, for the mouse and touch;
	   Esc, P and a controller's Menu open it too (play.js actions) */
	const top = '<header class="pt-top"><button class="pt-menu" data-act="menu" aria-label="Menu (Esc)" title="Menu (Esc)"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><div class="pt-name"><b>' + esc(env.stationName) + '</b><span>' + esc(o ? o.name.replace(/^The /, '') : env.school ? env.school.text('school') : env.port.maw ? 'The Interstellar Marshals · the Maw · no-fire zone' : env.port.anchorage ? 'Precursor anchorage · ' + (env.port.woken ? 'the Core' : 'the Rift') : 'free traders') + (mkt.contested ? ' · contested' : '') + '</span></div><div class="pt-stats">'
		+ stat('Day', '<span data-clock>' + clockText(env.day) + '</span>', false, true) + (cur != 'SU' ? stat(o.currency.name.split(' ').pop(), E.rate(cur, env.day).toFixed(3) + ' ' + cur + '/SU') : stat('Trade', env.school ? env.school.text('trade') : 'SU, via free traders'))
		+ stat('Cargo', Tr.held(pl) + '/' + ship.cargo + ' t') + stat('Legal', pl.bounties && Object.keys(pl.bounties).length ? 'Wanted' : 'Clean')
		+ stat('Wallet', cur != 'SU' ? money(pl.wallet[cur] || 0, cur) : fmt(Tr.walletSU(pl, env.day)) + ' SU in all', true) + '</div></header>';
	const svc = '<div class="pt-svc">' + svcBtn('refuel', 'Refuel', fuelCost > 0.005 ? money(fuelCost, cur == 'SU' ? 'SU' : cur) + ' · ' + cellsTxt() : 'Tanks full · ' + cellsTxt(), fuelCost <= 0.005)
		+ (((P().cargo || {}).Fuel || 0) > 0 && fuelCost > 0.005 ? svcBtn('tankfuel', 'Fuel to the tanks', P().cargo.Fuel + ' t in the hold') : '')   /* (0.9.1) */
		+ svcBtn('repair', 'Repair', repCost > 0.005 ? money(repCost, cur == 'SU' ? 'SU' : cur) + ' · hull ' + Math.round(hull() * 100) + '%' : 'Hull and modules whole', repCost <= 0.005)
		+ svcBtn('restock', 'Restock', !C.loadout(ship).guns.length ? 'No weapons fitted' : stock.tons > 0.001 ? money(stock.cost, cur == 'SU' ? 'SU' : cur) + ' · ' + fmt(stock.tons, 1) + ' t munitions' : 'Magazines full', stock.tons <= 0.001) + '<div class="pt-fill"></div><span class="pt-ship">Docked · ' + esc(ship.name) + ' ' + esc(ship.size) + ' ' + esc(ship.role) + '</span></div>';
	const bar = '<nav class="pt-bar" aria-label="Starport">' + SCREENS.map(([k, label], i) => '<button data-screen="' + k + '" class="' + (k == screen ? 'on' : '') + '"' + (k == screen ? ' aria-current="page"' : '') + '><small>F' + (i + 1) + '</small>' + svg(k) + '<span>' + label + '</span></button>').join('') + '</nav>';
	root.innerHTML = '<div class="pt">' + top + svc + '<main class="pt-main">' + body() + '</main>' + bar + '</div>';
	if (window.RiftSectors) window.RiftSectors.showIn(root);   /* (an unclaimed system by its sector's name: the text only, never the attributes) */
	roleDraw(); sizeHook(); paintHook();
}
const hull = () => P().combat && typeof P().combat.hull == 'number' ? P().combat.hull : 1;
/* munitions at this market's price (or a war-time premium on the standard price where it has none) */
function restockCost() {
	const tons = C.missing(env.ship, P().combat), q = mkt.prices.Munitions, unit = q ? q.price : 35 * 1.5 * (mkt.currency == 'SU' ? 1 : E.rate(mkt.currency, env.day));
	return {tons, cost: tons * unit};
}
const stat = (k, v, gold, raw) => '<div><span>' + esc(k) + '</span><b' + (gold ? ' class="gold"' : '') + '>' + (raw ? v : esc(v)) + '</b></div>';
/* (2026-12-26: the clock, travel.js CLOCK) the day with its hour and minute; the port's bar is told each minute (clock) */
const clockText = day => { const c = window.RiftTravel.clock(day); return c.day + ' · ' + c.time };
function clockTick(day) { if (!root) return; for (const el of root.querySelectorAll('[data-clock]')) el.textContent = clockText(day) }
/* (0.9.1) the tanks in cells (fuel.js) */
const cellsTxt = () => { const c = env.ship.cells || 1, u = env.fuelU ? env.fuelU() : env.fuel() * c; return (Math.round(u * 10) / 10) + '/' + c + ' cells' };
const svcBtn = (act, label, sub, off) => '<button class="pt-svcb" data-act="' + act + '"' + (off ? ' disabled' : '') + '><b>' + label + '</b><span>' + esc(sub) + '</span></button>';
const h1 = (t, sub) => '<div class="pt-h"><h1>' + esc(t) + '</h1>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>';
/* can you understand this port's people? */
const lockedHere = () => { const o = holder(); return o && !O.understands(P(), env.ship, o) };
const OPEN_ANYWAY = ['launch', 'station', 'status'];
function lockedScreen() {
	const o = holder(), l = O.langOf(o);
	return h1(O.garble('Services of the port', o), 'untranslated · ' + O.langName(l)) + '<section class="pt-card pt-narrow"><p>' + esc(O.garble('Welcome, traveller. Our market, our contracts and our yards are open to all who speak with us.', o)) + '</p>'
		+ '<p>You can\'t understand the ' + esc(O.langName(l)) + '. Their market, contracts, yards and services are closed to you until you fit a <b>linguistic decoder</b> loaded with their language (at an outfitter whose people you understand). Fuel is sold by sign and dial: you can still refuel.</p></section>' + stewardCard();   /* (the harbour's office can be warned without a word in common: echoes.js) */
}
function body() {
	if (lockedHere() && !OPEN_ANYWAY.includes(screen)) return lockedScreen();
	switch (screen) {
	case 'launch': return h1('Launch') + '<section class="pt-card pt-narrow"><p>Leave ' + esc(env.stationName) + '. Fuel ' + cellsTxt() + ', cargo ' + Tr.held(P()) + ' t, ' + M.alerts(env.fit).length + ' modules down.</p><button class="pt-primary" data-act="launch">Request launch</button></section>';
	case 'station': return station();
	case 'market': return market();
	case 'bulletin': return bulletin();
	case 'shipyard': return shipyard();
	case 'outfitting': return outfitting();
	case 'contacts': return contacts();
	case 'carto': return carto();
	case 'status': return status();
	case 'colonies': return colonies();
	}
	return '';
}
function station() {
	const st = env.star, sy = G.system(st), o = holder() ? F.byId(holder()) : null, me = P();
	const rows = [['Star', (st.cls || st.kind) + ' class · ' + st.M.toFixed(2) + ' suns'], ['Port', (env.port.capital && !env.school ? 'Capital · ' : '') + env.stationName], ['From the centre', fmt(G.mRad(st.x, st.y, st.z)) + ' pc'],
		['Holder', o ? o.name.replace(/^The /, '') + (mkt.contested ? ' (contested)' : '') : env.school ? env.school.text('holder') : env.port.maw ? 'the Interstellar Marshals (neutral), who keep a no-fire zone around it' : env.port.anchorage ? 'nobody: an old Precursor dock, still working' : 'nobody: free traders'], ['Your standing', o ? R.tier(me.rep[o.id] || 0) + ' (' + Math.round(me.rep[o.id] || 0) + ')' : '—']];
	{ const at = artAt(); if (at) rows.push(['Technology', 'level ' + at.level + ' of ' + At.TECH.most + (at.artificer ? ' · artificer' + (At.here(at, env.port) ? '' : ' at the main port') : '')]) }
	if (Hg.services(env.port).precursor) rows.push(['Yard and outfitters', 'every hull and module there is, and the Precursors\' own work']);
	const allies = o ? F.majors().filter(m => m.id != o.id && F.relation(o.id, m.id) > 0) : [], enemies = o ? F.majors().filter(m => F.relation(o.id, m.id) < 0) : [];
	const rc = m => rel(m.id) < 0 ? ' class="bad"' : rel(m.id) > 0 ? ' class="good"' : '';
	return h1('Station', o ? (env.port.capital ? 'The ' + o.name.replace(/^The /, '') + '\'s capital' : 'A port of the ' + o.name.replace(/^The /, '')) : env.school ? env.school.text('keeps') : '')
		+ '<div class="pt-grid3"><section class="pt-card"><h2>System</h2><div class="pt-big">' + esc(st.name) + '</div><dl>' + rows.map(([k, v]) => '<dt>' + k + '</dt><dd>' + esc(v) + '</dd>').join('') + '</dl><div class="pt-chips">' + sy.planets.map(p => '<span' + (p.name == env.port.world ? ' class="on"' : '') + '>' + esc(p.type) + (p.alive ? ' · life' : '') + '</span>').join('') + '</div></section>'
		+ '<section class="pt-card"><h2>Relations</h2><h3 class="good">Allies</h3>' + (allies.map(m => '<p' + rc(m) + '>' + Fl.img(m, 14) + esc(m.name.replace(/^The /, '')) + '</p>').join('') || '<p class="muted">none</p>') + '<h3 class="bad">At war with</h3>' + (enemies.map(m => '<p' + rc(m) + '>' + Fl.img(m, 14) + esc(m.name.replace(/^The /, '')) + '</p>').join('') || '<p class="muted">none</p>') + '</section>'
		+ '<section class="pt-card"><h2>You</h2><dl><dt>Origin</dt><dd>' + esc(env.school ? env.school.text('origin') : nm(me.origin)) + '</dd><dt>Worth</dt><dd>' + fmt(Tr.worth(me, env.day)) + ' SU</dd><dt>Fuel</dt><dd>' + cellsTxt() + '</dd><dt>Hold</dt><dd>' + Tr.held(me) + ' / ' + env.ship.cargo + ' t</dd></dl><button class="pt-ghost" data-screen="market">Open the market</button></section></div>';
}
function market() {
	/* (the goods it trades first: what it sells, then what it buys, then the rest, quoted but not traded) */
	const tradeRank = x => !x.none ? 0 : x.buy ? 1 : 2, me = P(), cur = here(), goods = Object.keys(mkt.prices).sort((a, b) => tradeRank(mkt.prices[a]) - tradeRank(mkt.prices[b])), g = sel.good || goods[0], q = mkt.prices[g];
	const sd = x => !x.none ? x.stock + ' t' : x.buy ? 'wants ' + x.demand : '—';
	const can = Tr.canBuy(me, env.ship, mkt, g, env.day), have = me.cargo[g] || 0;
	const rows = goods.map(k => { const x = mkt.prices[k], h = me.cargo[k] || 0; return '<button class="pt-row' + (k == g ? ' on' : '') + '" data-good="' + k + '"><span>' + k + '</span><span class="num">' + fmt(x.price, 1) + '</span><span class="num muted">' + fmt(x.su, 1) + '</span><span class="num' + (x.none && !x.buy ? ' muted' : '') + '">' + sd(x) + '</span><span class="num">' + (h || '') + '</span><span class="num muted">' + (h && me.cost[k] ? fmt(me.cost[k], 1) : '') + '</span></button>' }).join('');
	const profit = have && me.cost[g] && q.buy ? (q.su - me.cost[g]) * Math.min(have, q.demand) : null;
	const noMoney = cur != 'SU' && !(me.wallet[cur] > 0);
	const econLine = ' · ' + mkt.economyName + ' economy · serves ' + T.fmtPop(mkt.people) + ' people';
	return h1('Market', (cur != 'SU' ? 'Prices in ' + cur + '; SU = standard units' : env.school ? env.school.text('market') : env.port.woken ? 'The anchorage trades in SU with whoever comes, taking your coin at an 8% cut' : env.port.anchorage ? 'The anchorage trades in SU with whoever comes, taking your coin at an 8% cut; the Rift\'s goods fetch half what they do across the Maw' : 'Fought over: free traders deal in SU, taking your coin at an 8% cut') + econLine)
		+ '<div class="pt-split"><section class="pt-card pt-table" role="list"><div class="pt-thead"><span>Good</span><span class="num">Price ' + cur + '</span><span class="num">Value SU</span><span class="num">Stock / demand</span><span class="num">Held</span><span class="num">Paid SU</span></div>' + rows + '</section>'
		+ '<aside class="pt-card pt-side"><span class="pt-label">Selected</span><div class="pt-big">' + g + '</div><dl><dt>Price</dt><dd>' + fmt(q.price, 1) + ' ' + cur + '/t</dd><dt>Value</dt><dd>' + fmt(q.su, 1) + ' SU</dd><dt>In stock</dt><dd>' + (q.none ? 'None' : q.stock + ' t') + '</dd><dt>Port wants</dt><dd>' + (q.buy ? q.demand + ' t' : 'None') + '</dd><dt>In your hold</dt><dd>' + have + ' t</dd><dt>Free space</dt><dd>' + Tr.free(me, env.ship) + ' t</dd>'
		+ (profit != null ? '<dt>If sold here</dt><dd class="' + (profit >= 0 ? 'good' : 'bad') + '">' + (profit >= 0 ? '+' : '') + fmt(profit) + ' SU</dd>' : '') + '</dl>'
		+ '<div class="pt-btns"><button class="pt-primary" data-act="buy" data-n="1"' + (can < 1 ? ' disabled' : '') + '>Buy 1 t</button><button class="pt-primary" data-act="buy" data-n="max"' + (can < 1 ? ' disabled' : '') + '>' + (can > 1 ? 'Buy ' + can + ' t' : 'Buy the most') + '</button>'
		+ '<button class="pt-ghost" data-act="sell" data-n="1"' + (!Tr.canSell(me, mkt, g) ? ' disabled' : '') + '>Sell 1 t</button><button class="pt-ghost" data-act="sell" data-n="all"' + (!Tr.canSell(me, mkt, g) ? ' disabled' : '') + '>Sell all</button></div>'
		+ '<p class="muted small">' + (noMoney ? 'You hold no ' + cur + ': change money at Contacts (F7).' : !q.buy ? 'This port doesn\'t buy ' + g.toLowerCase() + '.' : have && !q.demand ? 'This port wants no more ' + g.toLowerCase() + ' for now: its demand comes back over the days.' : Tr.free(me, env.ship) <= 0 ? 'The hold is full.' : (q.none ? (env.star.rift ? 'None mined near here to sell. ' : 'Found only in the Rift: nobody this side has any to sell. ') : '') + 'Prices follow the ' + (cur == 'SU' ? 'day' : cur + ' rate') + ' and this port\'s stock and demand, which drift over the weeks and come back slowly after you trade.') + '</p>' + plutoniumNote(g) + '</aside></div>';
}
/* (docs/plan-rifthelm-materials.md, Part 2) under plutonium and uranium: where plutonium comes from, what this port has counted this week and what that makes */
function plutoniumNote(g) {
	const U = E.PU; if (!U || (g != U.good && g != U.from)) return '';
	const x = mkt.plutonium, tn = n => fmt(Math.round(n * 10) / 10, n % 1 ? 1 : 0) + ' t';
	if (!x) return g == U.good ? '<p class="muted small" id="pt-pu">Plutonium is mined nowhere. High-tech ports that buy uranium make it: 1 t for every ' + U.per + ' t of uranium they received the week before.</p>' : '';
	const days = Math.max(1, Math.ceil(x.daysLeft)), lots = Object.entries(x.lots).map(([w, n]) => n + ' t for ' + Math.max(1, Math.ceil((+w + U.shelf) * U.week - env.day)) + ' more days').join(', ');
	return '<p class="muted small" id="pt-pu">' + (g == U.from ? 'This high-tech port makes plutonium of the uranium it receives' : 'Made here of the uranium this port received last week') + ': 1 t for every ' + U.per + ' t, on its shelf the week after. '
		+ 'This week so far: ' + tn(x.pilots) + ' from pilots' + (x.own ? ', and its own trade counts ' + tn(x.own) + ' a week' : '') + '. '
		+ (x.next ? 'Next week: ' + x.next + ' t of plutonium.' : 'Not enough yet for a tonne next week.') + ' The week ends in ' + days + (days == 1 ? ' day' : ' days') + '.'
		+ (g == U.good && lots ? ' On the shelf: ' + lots + '.' : '') + '</p>';
}
/* the war office's contracts: take one, do it in its system within 10 days, and be paid (up to three at once) */
const pc = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const HOW = {kills: 'Destroy 3 enemy ships there', stay: 'Stay 30 s in the system', depot: 'Destroy the supply depot', deliver: 'Bring 5 t of Munitions and dock there'};
/* (0.9.32) orbital cover: what it asks, and the assaults the bulletin and the war office know (env.assaults: all of this
   season's and the last, with their state) */
const As = () => window.RiftAssaults;
const coverHow = () => { const C = As() ? As().COVER : {mark: 0.3, hold: 120}; return 'Hold ' + Math.round(C.mark * 100) + '% of the orbit or more for ' + Math.round(C.hold / 60) + ' min in the fight' };
const assaultsNow = () => { try { return env.assaults ? env.assaults() || [] : [] } catch (e) { return [] } };
const offersHere = (me, d) => En.offers(me, env.port, d, assaultsNow().filter(a => a.state && a.state.open), [env.star.x, env.star.y, env.star.z]);
/* (ending.js) the news of the Core's story: what this pilot did at the Lock, and the tides */
function storyNews() { const Ed = window.RiftEnding, l = Ed && !env.wingGuest ? Ed.news(P(), env.day) : []; return l.length ? '<div id="storynews"><h2>' + esc(window.RiftStory.text('story.news')) + '</h2>' + l.map(x => '<p>' + esc(x) + '</p>').join('') + '</div><h2>War contracts</h2>' : '' }
function bulletin() {
	const o = holder(), me = P();
	if (env.school) return env.school.board();
	if (Wo && Wo.posts(env.star, env.port)) return workBoard(me);
	if (!o) { const rb = recoveryBoard((me.missions || []).length); return h1('Bulletin board') + '<section class="pt-card' + (rb ? '' : ' pt-narrow') + '"><p>No great power posts here while the system is fought over.</p>' + rb + (rb ? noticeBoard() : '') + '</section>' }
	const ms = offersHere(me, env.day), xs = X.offers(me, env.star, env.port, env.day), ss = Ct.offers(me, env.star, env.port, env.day), held = (me.missions || []).length, here = [env.star.x, env.star.y, env.star.z];
	const xad = m => '<div class="pt-ad"><span class="tag">' + (m.type == 'ruin' ? 'ruin' : 'survey') + '</span><div><b>' + esc(m.text) + '</b><span class="muted">' + esc('at ' + m.systemName + ' · ' + m.dist.toFixed(1) + ' pc · due in 20 days') + '</span></div><span class="gold num">' + money(m.reward, m.currency) + '</span>'
		+ '<button class="pt-ghost" data-act="acceptx" data-m="' + esc(m.id) + '"' + (held >= En.ENC.maxMissions ? ' disabled' : '') + '>Accept</button></div>';
	const sad = m => '<div class="pt-ad"><span class="tag">' + (m.type == 'delivery' ? 'delivery' : 'ground') + '</span><div><b>' + esc(m.text) + '</b><span class="muted">' + esc((m.type == 'delivery' ? 'on ' + m.world + ' · ' : 'land and let the ground scan run · ') + (m.dist ? m.dist.toFixed(1) + ' pc' : 'this system') + ' · due in ' + Ct.CONTRACT.days + ' days') + '</span></div><span class="gold num">' + money(m.reward, m.currency) + '</span>'
		+ '<button class="pt-ghost" data-act="accepts" data-m="' + esc(m.id) + '"' + (held >= En.ENC.maxMissions ? ' disabled' : '') + '>Accept</button></div>';
	const ad = m => { const st = En.missionStar(m), d = st ? pc(here, st.at) : 0; return '<div class="pt-ad' + (m.type == 'cover' ? ' pt-cover' : '') + '"><span class="tag">' + esc(m.type == 'cover' ? 'orbital cover' : m.type) + '</span><div><b>' + esc(m.text) + '</b><span class="muted">' + esc((m.type == 'cover' ? 'at ' + m.systemName + ', against the ' : 'against the ') + nm(m.against) + ' · ' + d.toFixed(1) + ' pc · ' + (m.type == 'cover' ? coverHow() + ' · due day ' + Math.min(m.ends, env.day + En.ENC.missionDays) : HOW[En.NEEDS[m.type]])) + '</span></div><span class="gold num">' + money(m.reward, m.currency) + '</span>'
		+ '<button class="pt-ghost" data-act="accept" data-m="' + esc(m.id) + '"' + (held >= En.ENC.maxMissions ? ' disabled' : '') + '>Accept</button></div>' };
	return h1('Bulletin board', 'The ' + nm(o) + '\'s war office') + '<section class="pt-card">' + storyNews() + '<div class="pt-list">' + (ms.length ? ms.map(ad).join('') : '<p class="muted">No war contracts today.</p>') + '</div><h2>Cartographers</h2><div class="pt-list">' + (xs.length ? xs.map(xad).join('') : '<p class="muted">No survey contracts today.</p>') + '</div>' + distressBoard(held) + recoveryBoard(held) + noticeBoard() + '<h2>Surface work</h2><div class="pt-list">' + (ss.length ? ss.map(sad).join('') : '<p class="muted">No surface contracts today.</p>') + '</div><p class="muted small">Deliveries pay a premium on the goods: bring them in your own hold and dock on one of the port\'s pads. Ground surveys: land on the world and let the scan run.</p><p class="muted small">' + (held ? 'You hold ' + held + ' of ' + En.ENC.maxMissions + ' war missions (Status, F9). ' : '') + 'Missions are due in 10 days (orbital cover when its assault ends); the work counts on the front, double with a commission. Taking one makes its enemy\'s ships fight you there.</p></section>';
}
/* (distress.js) calls for help from ship graveyards that are there today: what, where, how dangerous, what it pays. Not for a wing's
   guest: the graveyards and the days are the host's, and what is found is brought home in one's own galaxy */
const Dg = () => window.RiftDistress;
const distressOffers = () => Dg().offers(P(), env.star, env.port, env.day, {events: env.warEvents(), phaser: !!env.ship.phaser, portName: env.stationName});
function distressBoard(held) {
	const D = Dg(); if (!D || !env.warEvents || env.wingGuest) return ''; const list = distressOffers(), hold = env.ship.cargo;
	const ad = m => '<div class="pt-ad pt-distress"><span class="tag">' + (m.type == 'pods' ? 'rescue' : 'salvage') + '</span><div><b>' + esc(m.text) + '</b><span class="muted">' + esc('at ' + m.systemName + (m.rift ? ', in the Rift' : '') + ' · ' + (m.dist < 0.01 && !m.rift ? 'this system' : m.dist.toFixed(1) + ' pc') + ' · ' + m.n + ' t of your hold · back here within ' + D.DS.days + ' days' + (m.until == null ? '' : ' · the graveyard is there until day ' + Math.floor(m.until))) + '</span><span class="' + (m.danger == 3 ? 'bad' : 'gold') + ' small">' + esc('Danger ' + m.danger + ' of 3: ' + D.crewWord(m)) + '</span></div><span class="gold num">' + money(m.reward, m.currency) + '</span>'
		+ '<button class="pt-ghost" data-act="acceptd" data-m="' + esc(m.id) + '"' + (held >= En.ENC.maxMissions || hold < m.n ? ' disabled' : '') + '>' + (hold < m.n ? 'Needs ' + m.n + ' t' : 'Accept') + '</button></div>';
	return '<h2>Distress calls</h2><div class="pt-list" id="distress">' + (list.map(ad).join('') || '<p class="muted">No distress calls today. They come from ship graveyards, when a war has left a system.</p>') + '</div><p class="muted small">Find the signal with the telescope: its static clears into Morse as you near it. What you bring back can\'t be sold, and it is lost with your ship.</p>';
}
/* (L4.6, wrecksites.js) salvage notices: this season's fresh wrecks within 8 pc, and a route to each. Not for a wing's guest */
const Wk = () => window.RiftWrecks, Crr = window.RiftCareer;
function noticeBoard() {
	const W = Wk(); if (!W || env.wingGuest) return ''; const V = window.RiftRivals, late = x => V.picked(x.site, env.day), done = r => ({b: (r ? r.b : 0) | W.STRIP | W.CORE, h: 0xfff}), list = W.notices(env.star, env.day).filter(x => { const r = W.recOf(P(), x.star.id, x.site); return !W.spent(x.site, late(x) ? done(r) : r) });   /* (L4.7: ten days down, others have stripped it) */
	const row = x => { const h = S.hull(x.site.ship) || {name: 'ship', role: 'ship'}, left = W.CS.beacon - x.age, here = x.star.id == env.star.id; return '<div class="pt-ad pt-notice"><span class="tag">wreck</span><div><b>' + esc(h.name + ', ' + h.role + ', down on ' + x.site.world) + '</b><span class="muted">' + esc((here ? 'this system' : 'at ' + x.star.name + ' · ' + x.d.toFixed(1) + ' pc') + ' · ' + (x.age < 1 ? 'lost today' : 'lost ' + x.age + (x.age == 1 ? ' day ago' : ' days ago')) + ' · ' + (left > 0 ? 'its beacon calls for ' + left + (left == 1 ? ' more day' : ' more days') : 'its beacon is silent: find it from low over the world with the pulse scanner') + (late(x) ? ' · stripped by others since: only its recorder is left' : '')) + '</span></div>' + (here || !env.plotTo ? '' : '<button class="pt-ghost" data-act="noticeplot" data-k="' + esc(x.star.id) + '">Plot a route</button>') + '</div>' };
	return '<h2>Salvage notices</h2><div class="pt-list" id="notices">' + (list.map(row).join('') || '<p class="muted">No wrecks reported within ' + W.CS.notice + ' pc.</p>') + '</div>';
}
/* (L4.8, recovery.js) recovery contracts: a power's for its own lost ships' recorders; where nobody holds the port, a gang's for a
   power's. Not for a wing's guest */
const Rc = () => window.RiftRecovery;
const recoveryOffers = () => Rc().offers(P(), env.star, env.port, holder(), env.day, env.stationName);
function recoveryBoard(held) {
	const Q = Rc(); if (!Q || env.wingGuest || env.carrier) return ''; const o = holder(), list = recoveryOffers(); if (!o && !list.length) return '';
	const ad = m => '<div class="pt-ad pt-recovery"><span class="tag">' + (m.type == 'leak' ? 'gang' : 'navy') + '</span><div><b>' + esc(m.text) + '</b><span class="muted">' + esc((m.star.id == env.star.id ? 'this system' : 'at ' + m.systemName + ' · ' + m.dist.toFixed(1) + ' pc') + ' · ' + (m.age < 1 ? 'lost today' : 'lost ' + m.age + (m.age == 1 ? ' day ago' : ' days ago')) + ' · the wreck lies there until day ' + m.until + ' · due in ' + Q.RC.days + ' days') + '</span>'
		+ (m.type == 'leak' ? '<span class="bad small">' + esc('For the ' + nm(m.issuer) + ': bring it to a port nobody holds. The ' + nm(m.of) + ' will hear of it') + '</span>' : '') + '</div><span class="gold num">' + money(m.reward, m.currency) + '</span><button class="pt-ghost" data-act="acceptr" data-m="' + esc(m.id) + '"' + (held >= Q.RC.max ? ' disabled' : '') + '>Accept</button></div>';
	return '<h2>' + (o ? 'Recovery contracts' : 'Work nobody signs for') + '</h2><div class="pt-list" id="recovery">' + (list.map(ad).join('') || '<p class="muted">The ' + esc(nm(o)) + ' has no lost ship to ask after within ' + Wk().CS.notice + ' pc.</p>') + '</div>'
		+ (list.length ? '<p class="muted small">Land beside the wreck and its flight recorder comes free in ' + Wk().CS.rec.time + ' s. ' + (o ? 'Any port of the ' + esc(nm(o)) + ' takes it' : 'Any port nobody holds takes it') + ' as you dock.</p>' : '');
}
/* what the pilot took from wrecks: flight recorders and data cores, and what each fetches here */
function salvageCard() {
	const W = Wk(), Q = window.RiftSalvage, me = P(), list = (me.salvage && me.salvage.rec) || []; if (!W || !Q || !(list.length || Q.pods(me).length || Q.owns(me).length) || env.carrier || env.wingGuest) return '';
	/* (salvage.js) the people in escape pods, and the pilot's own wrecks */
	const pd = Q.pods(me).map((p, i) => '<div class="pt-claim"><div><b>' + esc('Escape ' + Q.podName(p).replace(/^P/, 'p')) + '</b><span class="muted small">' + esc(Q.podHint(p, env.day)) + '</span></div><div>' + Q.podDeals(p, env.port, holder(), env.day).map(q => '<button class="pt-primary" data-act="poddeal" data-i="' + i + '" data-k="' + q.act + '">' + esc(q.text) + (q.su ? ' · ' + money(q.su * Crr.rewardK(me) * rateHere(), here()) : '') + '</button>').join(' ') + '</div></div>').join('');
	const ow = Q.owns(me).map(o => ({o, l: Q.left(o, env.day)})).filter(x => x.l > 0).map(({o, l}) => '<div class="pt-claim"><div><b>' + esc('Your wreck on ' + o.world + ' at ' + o.sn) + '</b><span class="muted small">' + esc(Q.list(o).join(', ') + ' · ' + Q.days(l) + ' left') + '</span></div><div>' + (o.star == env.star.id ? '<span class="muted small">this system</span>' : env.plotTo && o.star.startsWith('R:') == !!env.star.rift ? '<button class="pt-ghost" data-act="ownplot" data-k="' + esc(o.id) + '">Plot a route</button>' : '') + '</div></div>').join('');
	const rows = list.map((it, i) => '<div class="pt-claim"><div><b>' + esc(W.label(it)) + '</b><span class="muted small">' + esc((it.c && Rc() && Rc().mine(me).some(m => m.id == it.c) ? 'asked for by your contract · ' : '') + W.hint(it, env.day)) + '</span></div><div>' + W.deals(it, env.port, holder(), env.day).map(q => '<button class="' + (q.act == 'black' ? 'pt-ghost' : 'pt-primary') + '" data-act="wreckdeal" data-i="' + i + '" data-k="' + q.act + '">' + esc(q.text) + ' · ' + money(q.su * Crr.rewardK(me) * rateHere(), here()) + '</button>').join(' ') + '</div></div>').join('');
	return '<section class="pt-card" id="ptSalvage"><h2>Salvage</h2>' + ow + pd + rows + (list.length ? '<p class="muted small">Recorders and data cores are kept with the ship\'s records, not in the hold.</p>' : '') + '</section>';
}
/* (wastework.js; the Ultra worlds plan, Part 9, item 6) the board of a port in a Wasteland system: research and the Riftborn */
const WTAG = {survey: 'survey', ruin: 'ruin', graveyard: 'wrecks', samples: 'samples', hunt: 'hunt', warship: 'warship'};
const WHOW = m => m.type == 'survey' || m.type == 'ruin' ? 'close by with it targeted, for 12 s' : m.type == 'graveyard' ? 'within ' + Wo.WORK.graveyard.near / 1000 + ' km of each wreck for ' + Wo.WORK.graveyard.hold + ' s' : m.type == 'samples' ? 'to any port of this system' : m.type == 'warship' ? 'a copy of a ' + (S.hull(m.hull) || {name: 'warship'}).name + ', three times as tough, with an escort' : 'they are waiting there';
function workBoard(me) {
	const list = Wo.offers(me, env.star, env.port, env.day), held = (me.missions || []).length;
	const ad = m => '<div class="pt-ad"><span class="tag">' + WTAG[m.type] + '</span><div><b>' + esc(m.text) + '</b><span class="muted">' + esc((m.type == 'samples' ? '' : m.dist ? 'at ' + m.systemName + ' · ' + m.dist.toFixed(1) + ' pc · ' : 'this system · ') + WHOW(m) + ' · due in ' + (m.kind == 'explore' ? X.EXPLORE.days : Wo.WORK.days) + ' days') + '</span></div><span class="gold num">' + money(m.reward, m.currency) + '</span>'
		+ '<button class="pt-ghost" data-act="acceptw" data-m="' + esc(m.id) + '"' + (held >= Wo.WORK.max ? ' disabled' : '') + '>Accept</button></div>';
	const part = (t, by) => { const l = list.filter(m => m.by == by); return '<h2>' + t + ' · ' + esc(by) + '</h2><div class="pt-list">' + (l.map(ad).join('') || '<p class="muted">Nothing today.</p>') + '</div>' };
	return h1('Bulletin board', 'No power posts in the Rift: this work is for whoever comes') + '<section class="pt-card" id="ptWork">' + part('Research', Wo.BY.research) + part('Against the Riftborn', Wo.BY.marshals)
		+ '<p class="muted small">' + (held ? 'You hold ' + held + ' of ' + Wo.WORK.max + ' missions (Status, F9). ' : '') + 'Paid in your own coin at the free traders\' rate, wherever you are when it is done. A new board every day.</p></section>';
}
/* (plan-rifthelm-drydock-sectors.md, Part 7; naming.js) what a colony's pilot may name: the system, its worlds and moons, the
   port; each with a box, Random and Keep. The labels are the generated names, which are shown as they are named (sectors.js) */
/* (the naming screen's words are in the game's language: naming.js WORDS) */
const NT = (s, v) => { if (window.RiftI18n && window.RiftI18n.T) return window.RiftI18n.T(s, v); for (const k in v || {}) s = s.replace('{' + k + '}', () => v[k]); return s };
/* why a name was refused, in the game's language (naming.js sayOf: the words, and who has a name that is taken) */
const nameWhy = r => { const N = window.RiftNaming, q = N && N.sayOf ? N.sayOf(r) : [r.why, null]; return NT(q[0], q[1] ? {who: NT(q[1].who)} : null) };
function namesBlock(c) {
	const N = window.RiftNaming, ts = N ? N.targets(P()).filter(t => t.col == c.id) : []; if (!ts.length) return '';
	const kind = {star: 'The star and its system', world: 'World', moon: 'Moon', belt: 'Belt', port: 'Your port', facility: 'Facility'};
	return '<h3>' + esc(NT('Names')) + '</h3><p class="muted small">' + esc(NT('Yours to name: the system, its worlds and belts, your port and your facilities. A name already taken or a profane one is refused. An empty box gives the default back.')) + '</p>'
		+ ts.map(t => '<div class="pt-name-row" data-nrow="' + esc(t.key) + '" data-nkind="' + t.kind + '"><span>' + esc(NT(kind[t.kind])) + ' · ' + esc(t.gen) + '</span><input data-name="' + esc(t.key) + '" maxlength="24" placeholder="' + esc(NT('A name')) + '" value="' + esc(naming[t.key] != null ? naming[t.key] : t.named || '') + '"><button class="pt-ghost" data-act="namernd" data-k="' + esc(t.key) + '">' + esc(NT('Random')) + '</button><button class="pt-ghost" data-act="nameset" data-k="' + esc(t.key) + '">' + esc(NT('Keep')) + '</button></div>').join('');
}
/* Universal Cartographics: sell the data; name your first discoveries */
function carto() {
	const me = P(), items = X.unsold(me), su = items.reduce((t, x) => t + x.su, 0), cur = here(), rate = cur == 'SU' ? 0.92 : E.rate(cur, env.day);
	const X0 = me.explore || {sys: {}, pl: {}}, firsts = Object.values(X0.pl).filter(e => e.f).length;
	const list = items.slice(0, 40).map(x => '<div class="pt-rep"><span>' + esc(x.kind == 'system' ? 'System chart · ' + (X.starById(x.key) || {name: x.key}).name : x.label) + '</span><span class="num">' + fmt(x.su * rate) + '</span><span class="' + (x.first ? 'good' : 'muted') + '">' + (x.first ? 'first' : '') + '</span></div>').join('');
	const names = X.nameable(me).map(n => '<div class="pt-name-row"><span>' + esc(n.name) + ' · ' + esc(NT(n.p.alive ? 'living world' : 'ruins')) + '</span><input data-name="' + esc(n.key) + '" maxlength="24" placeholder="' + esc(n.named || NT('A name')) + '" value="' + esc(naming[n.key] != null ? naming[n.key] : '') + '"><button class="pt-ghost" data-act="rename" data-k="' + esc(n.key) + '">' + esc(NT('Name it')) + '</button>' + (n.named ? '<span class="good">' + esc(n.named) + '</span>' : '') + '</div>').join('');
	return h1('Cartographics & lounges', 'Universal Cartographics buys charts and surveys, once each')
		+ '<div class="pt-split"><section class="pt-card pt-table"><h2>Data to sell · ' + items.length + '</h2>' + (list || '<p class="muted">Nothing new. Arriving in a system charts it; flying close to a targeted planet surveys it.</p>') + (items.length > 40 ? '<p class="muted small">…and ' + (items.length - 40) + ' more</p>' : '')
		+ '<div class="pt-btns"><button class="pt-primary" data-act="selldata"' + (items.length ? '' : ' disabled') + '>Sell all for ' + money(su * rate, cur == 'SU' ? (F.byId(me.origin).currency.code + ' (via free traders)') : cur) + '</button></div></section>'
		+ '<aside class="pt-card pt-side"><h2>Explorer</h2><dl><dt>Systems charted</dt><dd>' + Object.keys(X0.sys).length + '</dd><dt>Planets surveyed</dt><dd>' + Object.keys(X0.pl).length + '</dd><dt>First discoveries</dt><dd>' + firsts + '</dd></dl>'
		+ '<h2>Name your discoveries</h2>' + (names || '<p class="muted small">Living worlds and ruins you are first to survey can be named here.</p>')
		+ (window.RiftNaming ? RiftNaming.colonies(me).map(x => '<h2>' + esc(NT('Your colony at {name}', {name: x.c.star.name})) + '</h2>' + namesBlock(x.c)).join('') : '')
		+ '<h2>Lounges</h2><p class="muted small">Passengers and crew arrive with the larger ships\' needs.</p></aside></div>' + rumourCard() + corePacks();
}
/* (yards.js; docs/plan-rifthelm-materials.md, Part 2, item 5: "rumours sold at ports") what the lounge has heard of ship
   graveyards: the nearest the pilot does not know of, each by how far and how old; paid for, its system is named. Those
   bought are listed with a route to each, here and on the Status screen, until the graveyards are gone */
const Yd = () => window.RiftYards;
const rumourOffers = () => Yd().offers(P(), env.star, env.port, env.day, env.warEvents(), {phaser: !!env.ship.phaser});
function rumourList() {
	const Y = Yd(); if (!Y || !env.warEvents || env.wingGuest) return '';
	return Y.rumours(P(), env.day, env.warEvents()).map(x => '<div class="pt-claim"><div><b>' + esc(x.star.name) + '</b><span class="muted small">' + esc((x.star.rift ? 'In the Rift · ' : pc([env.star.x, env.star.y, env.star.z], [x.star.x, x.star.y, x.star.z]).toFixed(1) + ' pc from here · ') + (x.list.length > 1 ? x.list.length + ' ship graveyards' : 'a ship graveyard') + ' · ' + Y.daysWord(x.left)) + '</span></div><button class="pt-ghost" data-act="rumourplot" data-k="' + esc(x.id) + '">Plot a route</button></div>').join('');
}
function rumourCard() {
	const Y = Yd(); if (!Y || !env.warEvents || env.carrier || env.wingGuest || env.school) return '';
	const list = rumourOffers(), mine = rumourList();
	const rows = list.map(o => '<div class="pt-claim"><div><b>Word of a ship graveyard</b><span class="muted small">' + esc((o.rift ? 'In the Rift: a dimensional phaser gets you there' : 'About ' + Math.max(1, Math.round(o.d)) + ' pc from here') + ' · ' + (o.age == null ? 'old wrecks, there for good' : 'the fighting ended ' + (o.age < 1 ? 'today' : o.age == 1 ? 'a day ago' : o.age + ' days ago') + ', ' + Y.daysWord(o.left))) + '</span></div><button class="pt-primary" data-act="rumour" data-k="' + esc(o.id) + '">Buy · ' + money(o.price * rateHere(), here()) + '</button></div>').join('');
	return '<section class="pt-card" id="rumours"><h2>Rumours</h2><p class="muted small">Crews talk of where the wrecks lie. A rumour names one system with a ship graveyard; the star map marks it once you have been there.</p>' + (rows || '<p class="muted">Nobody here has word of a ship graveyard today. They come when a war leaves a system.</p>') + (mine ? '<h3>Heard</h3>' + mine : '') + '</section>';
}
/* (M6.1, docs/plan-rifthelm-core.md: "Chart packs") a port in the Glow sells charts of the Core: each pack the systems
   within half a parsec of a point, six a season, and the one round where the plotted route ends (core.js) */
function corePacks() {
	const Kc = window.RiftCore, me = P(); if (!Kc || env.carrier || !Kc.sells(env.star, env.port)) return '';
	const list = Kc.offers(me, env.star, env.port, env.day, env.coreTarget), price = Kc.CORE.pack.price * rateHere(), held = Object.keys((me.explore && me.explore.charts) || {}).length;
	const rows = list.map(o => '<div class="pt-claim"><div><b>' + esc(o.name) + '</b><span class="muted small">' + (o.target ? 'Round the end of your plotted route · ' : '') + 'Core systems within ' + Kc.CORE.pack.pc + ' pc of ' + o.at.map(v => v.toFixed(1)).join(', ') + ' pc</span></div>'
		+ (o.owned ? '<span class="good">Held</span>' : '<button class="pt-primary" data-act="corepack" data-k="' + esc(o.id) + '">Buy · ' + money(price, here()) + '</button>') + '</div>').join('');
	return '<section class="pt-card" id="corepacks"><h2>Charts of the Core · ' + held + ' held</h2><p class="muted small">Stars crowd the Core, and a jump there locks onto the wrong one more often than not. A jump to a charted system misjumps a quarter as often. The star map shows the chance for each star.</p>' + rows + '</section>';
}
/* the artificer (artificer.js; docs/plan-rifthelm-crafting.md): at the system's main port, where its technology allows */
const artAt = () => At.system(P(), env.star, env.ports || [env.port], env.day);
/* f: for a core module, the size it is made in and whose (artificer.js fitters: a row for each) */
const artRow = (bp, j, at, f) => {
	const me = P(), q = At.quote(me, bp, {level: at.level, hull: env.hullShip, size: f && f.size, held: Tr.held(me)}), fee = q.fee * rateHere(), poor = !q.why && !Tr.pay(me, fee, here(), env.day, true).ok, ship = bp.id == 'hull';
	const btn = (cls, k, off, word) => '<button class="' + cls + '" data-act="bpbuild" data-j="' + j + '"' + k + (off ? ' disabled' : '') + '>' + word + '</button>', price = money(fee, here()) + (q.studied ? ' (studied)' : '');
	/* (goods missing are marked in their own list) */
	return '<div class="pt-claim"><div><b>' + esc(O.bpName(bp)) + '</b><span class="muted small">' + esc(At.better(bp, env.hullShip, f)) + '</span><span class="muted small">' + q.goods.map(g => g.need + '&nbsp;t ' + esc(g.good) + (g.have >= g.need ? '' : ' <span class="bad">(have&nbsp;' + g.have + ')</span>')).join(', ') + '</span>'
		+ ((q.why && !(q.level && q.short.length)) || poor ? '<span class="small bad">' + esc(q.why || 'Not enough money for the fee.') + '</span>' : '') + (q.level && q.keep ? '<span class="small">' + esc(q.keep) + '</span>' : '') + '</div>'
		+ (ship ? '<div class="pt-btns">' + btn('pt-primary', '', q.why || poor, 'Make, trading yours in · ' + price) + btn('pt-ghost', ' data-keep="1"', q.why || poor || q.keep, 'Make, and store yours here · ' + price) + '</div>'
			: btn('pt-primary', f ? ' data-size="' + f.size + '"' : '', q.why || poor, 'Make · ' + price)) + '</div>';
};
/* (the plan's Part D) a module's next step: what it gains, its goods and fee. x: artificer.js upgradable's */
function upRow(x, at) {
	const me = P(), q = At.upQuote(me, x, {level: at.level, hull: env.hullShip, fit: me.ship.fit}), m = x.m, c = O.CAT[m.id], name = '<b>' + esc(gname(m)) + (x.n > 1 ? ' × ' + x.n : '') + '</b>';
	if (q.done) return '<div class="pt-claim" data-up="' + x.key + '"><div>' + name + '<span class="muted small">' + esc(effect(m)) + '</span></div><span class="muted small">Fully upgraded</span></div>';
	const pct = u => Math.round(u * O.UP.k * 100) + '%', e = effect0(m), mw = [O.drawOf(m), O.drawOf(q.next)], fee = q.fee * rateHere(), poor = !q.why && !Tr.pay(me, fee, here(), env.day, true).ok, say = !q.level || q.power ? q.why : poor ? 'Not enough money for the fee.' : '';
	const gain = c.weapon ? dmgOf(m) + ' → ' + dmgOf(q.next) + ' dmg' : e != c.text ? e + ' → ' + effect0(q.next) : c.text + ': ' + (q.n > 1 ? pct(q.n - 1) + ' → ' : '') + pct(q.n) + ' stronger';
	return '<div class="pt-claim" data-up="' + x.key + '"><div>' + name + '<span class="muted small">Step ' + q.n + ' of ' + O.mostUp(m) + ': ' + esc(gain) + (mw[0] ? ' · draws ' + fmt(mw[0], 2) + ' → ' + fmt(mw[1], 2) + ' MW' : '') + '</span>'
		+ '<span class="muted small">' + q.goods.map(g => g.need + '&nbsp;t ' + esc(g.good) + (g.have >= g.need ? '' : ' <span class="bad">(have&nbsp;' + g.have + ')</span>')).join(', ') + '</span>' + (say ? '<span class="small bad">' + esc(say) + '</span>' : '') + '</div>'
		+ '<button class="pt-ghost" data-act="modup" data-key="' + x.key + '" aria-label="Upgrade ' + esc(gname(m)) + ' to step ' + q.n + '"' + (q.why || poor ? ' disabled' : '') + '>Upgrade · ' + money(fee, here()) + '</button></div>';
}
function upgrades(at) {
	const all = At.upgradable(P(), env.place, env.day), part = (f, h) => { const r = all.filter(x => x.fitted == f); return r.length ? '<h3>' + h + '</h3>' + r.map(x => upRow(x, at)).join('') : '' }, [a, b] = At.UPS[at.level];
	return part(true, 'Upgrades: fitted to the ' + esc(env.hullShip.name)) + part(false, 'Upgrades: in storage here')
		+ '<p class="muted small">Each step makes a module ' + Math.round(O.UP.k * 100) + '% stronger for ' + Math.round(O.UP.draw * 100) + '% more power, and what you pay counts in its price. Here to step ' + a + (b ? '; Precursor work to step ' + b : '; Precursor work from technology level 4') + '. Recycling a module loses its steps. Not for contraband, mining lasers, missile racks, cargo racks or scanners.</p>';
}
/* (the plan's Part 4: artfind.js) the nearest artificer the pilot knows of, and who has the goods their blueprints need. Kept
   until the day, the place, what is held or what is known changes: looking takes a while */
let FOUND = {k: null, of: null, near: {}, plan: null};
function finding() {
	const me = P(), X0 = me.explore || {}, k = [env.star.id, Math.floor(env.day), Object.keys(X0.sys || {}).length, Object.keys(X0.seen || {}).length, (me.colonies || []).map(c => c.stage + (c.builds || []).filter(b => b.done).length).join(), F.majors().map(m => O.understands(me, env.ship, m.id) ? 1 : 0).join(''), env.hullShip.id, JSON.stringify(me.blueprints || []), JSON.stringify(me.cargo || {})].join('|');
	if (FOUND.k !== k || FOUND.of !== me) FOUND = {k, of: me, near: {}, plan: null}; return FOUND;
}
const findOpts = () => ({origin: P().origin, speaks: o => O.understands(P(), env.ship, o), events: env.warEvents ? env.warEvents() : []});
const artNear = level => { const f = finding(); return f.near[level] !== undefined ? f.near[level] : (f.near[level] = Af.nearest(P(), env.star, env.day, Object.assign(findOpts(), {level}))) };
const away = x => x.star.id == env.star.id ? 'in this system' : x.other ? (env.star.rift ? 'outside the Rift' : 'in the Rift') : pc([env.star.x, env.star.y, env.star.z], [x.star.x, x.star.y, x.star.z]).toFixed(1) + ' pc from here';
const goThere = x => x.star.id != env.star.id && env.plotTo ? '<button class="pt-ghost" data-act="findplot" data-k="' + esc(x.star.id) + '" aria-label="Plot a route to ' + esc(x.star.name) + '">Plot a route</button>' : '';
/* a line of the card: the nearest of a level, with a route to it. head: what it is for */
function artNearRow(level, head) {
	if (env.school || !Af) return ''; const x = artNear(level);
	return x ? '<div class="pt-claim" data-near="' + level + '"><div><b>' + head + ': ' + esc(x.star.name) + '</b><span class="muted small">Technology level ' + x.level + ' · ' + away(x) + '</span></div>' + goThere(x) + '</div>' : '<p class="muted small">' + head + ': none that you know of.</p>';
}
/* the Status screen's blueprints: what each still needs, who can make it, and which port you have been to has the goods */
function blueprintBlock() {
	const me = P(); if (!(me.blueprints || []).length || env.school || !Af) return '';
	const f = finding(), pl = f.plan || (f.plan = Af.plan(me, env.star, env.hullShip, env.day, findOpts()));
	const rows = pl.rows.map(r => '<div class="pt-claim"><div><b>' + esc(r.name) + (r.n > 1 ? ' × ' + r.n : '') + '</b><span class="muted small">' + (r.size ? 'For a ship of size ' + r.size + ', as the one you fly · ' : '') + (r.short.length ? 'Still needed: ' + r.goods.filter(g => g.have < g.need).map(g => (g.need - g.have) + '&nbsp;t ' + esc(g.good)).join(', ') : 'You have all its goods') + '</span><span class="muted small">'
		+ (r.at ? 'Nearest artificer for it: ' + esc(r.at.star.name) + ', ' + away(r.at) : 'You know of no artificer for it (technology level ' + r.level + (r.level < At.TECH.most ? ' or over' : '') + ')') + '</span></div>' + (r.at ? goThere(r.at) : '') + '</div>').join('');
	const goods = pl.goods.filter(g => g.at).map(g => '<div class="pt-claim" data-good-at="' + esc(g.good) + '"><div><b>' + esc(g.good) + '</b><span class="muted small">' + esc(g.at.star.name) + (g.at.port.surface ? ', ' + esc(g.at.port.name) : '') + ' · ' + away(g.at) + ' · ' + g.at.stock + ' t today</span></div>' + goThere(g.at) + '</div>').join('')
		+ (l => l.length ? '<p class="muted small" id="goodsNone">No port you have been to has these today: ' + l.map(g => esc(g.good) + (g.rift ? g.good == 'Precursor Relics' ? ' (from the ruins of the Rift)' : ' (mined in the Rift)' : '')).join(', ') + '.</p>' : '')(pl.goods.filter(g => !g.at));
	return '<div id="blueprints"><h2>Blueprints</h2>' + rows + (goods ? '<h3>Where the goods are</h3>' + goods : '') + '</div>';
}
function artificer() {
	const at = artAt(), bps = P().blueprints || [], card = (h, t) => '<section class="pt-card" id="ptArtificer"><h2>Artificer' + h + '</h2>' + t + '</section>';
	if (!at) return '';
	/* (what the blueprints held need at most: the nearest of that level too, where the nearest of all is not) */
	const most = Math.max(0, ...bps.map(At.needs)), forMost = have => most > have ? artNearRow(most, 'For ' + At.WORK[most]) : '', first = !at.artificer && !env.school && Af ? artNear(At.FROM) : null;
	if (!at.artificer) return card('', '<p class="muted small">None in this system: its technology level is ' + at.level + ', and artificers work ' + (at.level < At.FROM ? 'where it is ' + At.FROM + ' or more' : 'only at ports with storage') + '. Every capital has one, and most living worlds\' stations.' + (bps.length ? ' You hold ' + bps.length + ' blueprint' + (bps.length == 1 ? '' : 's') + '.' : '') + '</p>' + artNearRow(At.FROM, 'The nearest you know of') + forMost(first ? first.level : most));
	if (!At.here(at, env.port)) return card(' · technology level ' + at.level, '<p class="muted small">This system\'s artificer works at its main port, ' + (at.main.surface ? esc(at.main.name) : 'the one in space') + '.</p>');
	const fits = At.fitters(P(), env.hullShip, env.place, env.day), rowsOf = (bp, j) => !At.isCore(bp) ? artRow(bp, j, at) : (at.level < At.needs(bp) ? fits.slice(0, 1) : fits).map(f => artRow(bp, j, at, f)).join('');
	const rows = f => bps.map((bp, j) => f(bp) ? rowsOf(bp, j) : '').join(''), mods = rows(bp => bp.id != 'hull'), ships = rows(bp => bp.id == 'hull');
	return card(' · technology level ' + at.level, '<p class="small">Makes ' + At.makes(at.level) + ', from your blueprints and the goods in your hold; and upgrades modules you own, with no blueprint.</p>' + forMost(at.level)
		+ (mods ? '<h3>Modules and weapons</h3>' + mods : '') + (ships ? '<h3>Ships</h3>' + ships : '')
		+ (bps.length ? '' : '<p class="muted small">You hold no blueprints. A surveyed ruin sometimes gives one for an alien module; the Precursors\' come from the ruins and vaults of the Rift.</p>')
		+ '<p class="muted small">The blueprint is used up. Recycle the module (at the outfitter) to get it back, with half the goods. A core module is made to a ship\'s size: the one you are flying, or one you have stored at this port. For a Precursor ship, trade yours in or store it here; your cargo comes with you. Modules go to storage here.</p>' + upgrades(at));
}
/* the artifact broker: buys, studies and recycles the finds of the ruins (what is made of blueprints, the artificer makes) */
function broker() {
	if (!O.broker(env.port)) return '<section class="pt-card"><h2>Artifact broker</h2><p class="muted small">No broker keeps shop at a port this small: try a lantern, bloom or halo.</p></section>';
	return '<section class="pt-card"><h2>Artifact broker</h2><p class="muted small">Buys, studies and recycles what you find in ruins. Blueprints are the artificer\'s work now' + (At.here(artAt(), env.port) ? ': see above.' : '.') + '</p></section>' + finds();
}
/* (L4.3) the broker's Finds: the artifacts from the ruins (artifacts.js) */
function finds() {
	const me = P(), Ar = window.RiftArtifacts, list = me.artifacts || [];
	if (!Ar) return '';
	const owner = env.port && env.port.owner, rh = rateHere(), cur = here(), fname = id => { const f = F.byId(id); return f ? f.name.replace(/^The /, '') : 'its space\'s holder' };
	const rows = list.map((a, i) => {
		const nm = esc(Ar.nameOf(a)), kind = Ar.KIND_NAME[a.k] || a.k, from = esc(a.w || '');
		let act = '', note = '';
		if (a.k == 'relic') act = '<button class="pt-primary" data-act="artsell" data-i="' + i + '">Sell · ' + money(a.v * rh, cur) + '</button>', note = ' · or show it at a colony of yours with a research station';
		if (a.k == 'device') act = '<button data-act="artstudy" data-i="' + i + '">Study (a making 25% less)</button> <button data-act="artrecycle" data-i="' + i + '">Recycle (2 t Artefacts, 1 t Electronics)</button>';
		if (a.k == 'inscription') { if (a.h && owner == a.h) act = '<button class="pt-primary" data-act="artreturn" data-i="' + i + '">Return to ' + esc(fname(a.h)) + ' (+' + Ar.ART.returned + ' standing)</button>'; note = ' · cartographers buy it with your data (' + a.v.toLocaleString('en') + ' SU)' + (a.h && owner != a.h ? '; or return it at a port of ' + esc(fname(a.h)) : '') }
		if (a.k == 'chart') note = ' · read: it marked ' + (a.m ? a.m.length : 0) + (a.p ? ' Precursor site' : ' ruin') + ((a.m || []).length == 1 ? '' : 's') + ' on your map' + (a.a ? ', and named an anchorage' : '');
		if (a.k == 'lodestone') { act = '<button data-act="artsell" data-i="' + i + '">Sell · ' + money(a.v * rh, cur) + '</button>'; note = ' · a Precursor navigation key: the Precursors\' anchorages read them' }
		return '<div class="pt-claim"><div><b>' + nm + '</b><span class="muted small">' + kind + ', from ' + from + note + '</span></div>' + (act ? '<div>' + act + '</div>' : '') + '</div>';
	}).join('');
	return '<section class="pt-card" id="ptFinds"><h2>Finds</h2>' + (rows || '<p class="muted small">Nothing yet. A ruin\'s vault always holds a find, and one structure in six does: star charts, inscriptions, devices, relics of note; a Precursor vault, a lodestone too.</p>') + ((me.study || 0) > 0 ? '<p class="small">Studied: ' + me.study + ' device' + (me.study == 1 ? '' : 's') + ', each taking a quarter off an artificer\'s fee.</p>' : '') + '<p class="muted small">Your finds are kept with the ship\'s records (at most ' + Ar.ART.max + '), not in the hold.</p></section>';
}

/* the colonial office: your colonies, haulage, and the planner */
const STAGE = {claimed: 'Claimed: drop the beacon', building: 'Building', done: 'Built', lapsed: 'Lapsed (salvage)', lost: 'Lost'};
const payCode = c => c.independent ? c.scrip : F.byId(c.sponsor).currency.code;
/* rent a carrier for a build: a season as a depot */
function carrierRow(c) {
	const d = env.day, cur = here(), r = Co.rented(c, d);
	if (r) return '<p class="small good">' + esc(r.name) + ' is parked at the site until day ' + r.until + ': haulage 30% cheaper, twice as fast.</p>';
	const list = Co.carriers(P(), d).slice(0, 3); if (!list.length) return '';
	const fee = Math.round(Co.COL.rent.fee * (cur == 'SU' ? 1 : E.rate(cur, d)));
	return '<h3>Rent a carrier</h3><div class="pt-btns pt-wrap">' + list.map(m => '<button class="pt-ghost" data-act="rent" data-c="' + esc(c.id) + '" data-m="' + esc(m.id) + '">' + esc(m.name) + ' (' + esc(m.faction.replace(/^The /, '')) + ') · ' + money(fee, cur) + '</button>').join('') + '</div>';
}
let colSel = null, pick = {};
const pct = v => Math.round(v * 100) + '%';
const ECON_NAME = {extraction: 'extraction', refinery: 'refinery', agriculture: 'agriculture', industrial: 'industrial', hightech: 'high tech', military: 'military', tourism: 'tourism', contraband: 'contraband'};
const econText = e => Object.entries(e).sort((a, b) => b[1] - a[1]).map(([k, v]) => ECON_NAME[k] + ' ' + pct(v)).join(', ') || 'none yet: the plain market';
/* (0.9.81, Flashpoint plan Part 5 item 11) a colony's raids this season, from both sides: in the air (pilots, world.raids) and on its
   ground (Flashpoint's mercenaries, world.defence), the last three days */
function raidRows(c, me, d) {
	const Rr = window.RiftRaids; if (!Rr || !Rr.days) return '';
	const list = Rr.days({raids: me.raids, defence: me.defence}, c.id, d - Co.COL.seasonDays + 1, d).slice(0, 3); if (!list.length) return '';
	const air = a => !a ? 'not fought in the air' : a.won ? 'beaten in the air' : 'lost in the air' + (a.got && a.got.length ? ' (' + a.got.map(x => fmt(x.tons) + ' t ' + x.good).join(', ') + ' taken)' : '');
	const ground = (g, a) => !g ? (a && a.won ? 'half of them left for the ground' : 'not fought on the ground') : (g.won ? 'held on the ground' : 'lost on the ground') + ' (' + g.n + ' ship' + (g.n == 1 ? '' : 's') + ')';
	return '<dt>Raids</dt><dd id="ptRaids">' + list.map(x => esc('day ' + x.day + ': ' + air(x.air) + (Co.isGround(c.port) ? ', ' + ground(x.ground, x.air) : ''))).join('<br>') + '</dd>';
}
/* (L4.8) the ships that came down in a colony's system this season (raiders shot down over it, most of them): what is left to strip */
function fallenRow(c, me, d) {
	const W = Wk(), l = W && !env.wingGuest ? ((me.salvage && me.salvage.fallen) || []).filter(f => f.star == c.id && f.season == F.seasonOf(d)) : []; if (!l.length) return '';
	const by = {}; for (const f of l) { const b = by[f.world] = by[f.world] || {n: 0, left: 0}, x = W.fallenSite(f); b.n++; if (x && !W.spent(x, W.recOf(me, c.id, x))) b.left++ }
	return '<dt>Fallen ships</dt><dd id="ptFallen">' + Object.entries(by).map(([w, b]) => esc(b.n + ' on ' + w + (b.left ? ', ' + b.left + ' to strip' : ', stripped'))).join('<br>') + ' · there until day ' + (F.seasonOf(d) + 1) * F.SEASON_DAYS + '</dd>';
}
/* (L4.8) the relic of note a colony shows at its research station; put there, or taken back, docked at its own port */
function relicRow(c, me, here) {
	const Ar = window.RiftArtifacts; if (!Ar || !Co.researches(c)) return ''; const mine = (me.artifacts || []).map((a, i) => ({a, i})).filter(x => x.a.k == 'relic'); if (!c.relic && !mine.length) return '';
	return '<h3>The research station\'s relic</h3><div id="ptRelic">' + (c.relic ? '<div class="pt-claim"><div><b>' + esc(Ar.nameOf(c.relic)) + '</b><span class="muted small">' + esc('from ' + c.relic.w + ' · shown here: the colony\'s tourism counts a tenth more') + '</span></div>' + (here ? '<button class="pt-ghost" data-act="relicback" data-c="' + esc(c.id) + '">Take it back</button>' : '') + '</div>'
		: '<p class="muted small">' + esc('A relic of note shown here makes the colony\'s tourism count a tenth more, for as long as it stays.' + (here ? '' : ' Bring one to ' + c.star.name + '\'s own port.')) + '</p>' + (here ? mine.map(({a, i}) => '<div class="pt-claim"><div><b>' + esc(Ar.nameOf(a)) + '</b><span class="muted small">' + esc('from ' + a.w + ' · a broker pays ' + fmt(a.v) + ' SU') + '</span></div><button class="pt-ghost" data-act="relicshow" data-c="' + esc(c.id) + '" data-i="' + i + '">Show it here</button></div>').join('') : '')) + '</div>';
}
/* a finished colony: its numbers, its builds, and planning the next */
function buildOut(c, office) {
	const me = P(), d = env.day, star = Co.starOf(c); if (!star) return '';
	const st = Co.stats(c, star, me.defence, d), here = env.star.id == c.id && env.port.colony, sl = Co.colonySlots(c, star), pk = pick[c.id] || (pick[c.id] = {fac: 'mining', at: ''});
	/* (0.4.9) a surface mine goes at a deposit the ground scan found on one of the colony's worlds */
	const isMine = !!Co.FAC[pk.fac].deposit, deps = isMine ? Co.openDeposits(me, c) : [], isDig = !!Co.FAC[pk.fac].dig, digs = isDig ? Co.openDigs(me, c, star) : [], isUp = !!Co.FAC[pk.fac].upgrade, isDry = !!Co.FAC[pk.fac].drydock, dryAt = isDry ? Co.spaceBody(c) : null;
	const opts = isMine ? deps.map(dp => [dp.body + '|surface|' + dp.id, dp.body + ' · ' + dp.res + ' deposit · ' + fmt(dp.tons) + ' t'])
		: isDig ? digs.map(x => [x.body + '|surface|' + x.id, x.body + ' · ' + Co.RUIN[x.kind] + ', surveyed'])   /* (L4.8) */
		: isUp ? [[c.world + '|surface', c.world + ' · the port, where it stands']]   /* (0.5.1: a port on the ground grows in place) */
		: isDry ? [[(dryAt || c.world) + '|orbit', dryAt ? dryAt + ' · beside the port, 1.75 km off' : 'This colony has no port in space']]   /* (a drydock: by the colony's port in space) */
		: sl.flatMap(x => ['orbit', 'surface'].filter(w => x[w] > Co.used(c, x.body, w)).map(w => [x.body + '|' + w, x.body + ' · ' + w + ' (' + (x[w] - Co.used(c, x.body, w)) + ' free)']));
	if (!opts.some(o => o[0] == pk.at)) pk.at = opts[0] ? opts[0][0] : '';
	const [body, where, depId] = pk.at.split('|'), dep = depId && me.deposits && me.deposits[depId] ? Object.assign({id: depId}, me.deposits[depId]) : null;
	const ck = isMine ? Co.canBuild(c, star, pk.fac, body, 'surface', dep, me) : isDig ? Co.canBuild(c, star, pk.fac, body, 'surface', digs.find(x => x.id == depId) || null, me) : body ? Co.canBuild(c, star, pk.fac, body, where) : {ok: false, why: 'No free slots.'};
	let preview = '';
	if (ck.ok && Co.FAC[pk.fac].econ) { const after = Co.economy({world: c.world, relic: c.relic, builds: [...c.builds, {fac: pk.fac, body, done: true}]}, star); preview = 'Economy after: ' + econText(after) }
	const mineNote = b => b.dig ? ' · the ' + (Co.RUIN[b.dig.kind] || 'ruin') + (b.done ? ' · ' + Co.COL.dig.rate + ' t of ' + Co.COL.dig.good + ' a day to the market' : '') : !b.dep ? '' : b.done ? (Co.mineLeft(b, star, d) > 0 ? ' · ' + fmt(Co.mineRate(star)) + ' t ' + b.dep.res + ' a day to the market · ' + fmt(Math.round(Co.mineLeft(b, star, d))) + ' t left' : ' · ' + b.dep.res + ' deposit worked out') : ' · ' + b.dep.res;
	const builds = c.builds.map((b, bn) => '<div class="pt-rep"><span>' + (window.RiftNaming && RiftNaming.facName(P(), c, bn) ? '<b class="pt-facname">' + esc(RiftNaming.facName(P(), c, bn)) + '</b> · ' : '') /* (its own name, where the pilot gave one: naming.js) */ + esc(Co.FAC[b.fac].name) + ' · ' + esc(b.body) + ' ' + b.where + esc(mineNote(b)) + '</span><span class="num">' + (b.done ? 'built' : pct(Co.progress(b))) + '</span><span class="muted">' + (b.done ? 'day ' + b.finished : Object.entries(Co.left(b)).map(([g, t]) => fmt(t) + ' ' + g).slice(0, 3).join(', ')) + '</span></div>').join('');
	const active = c.builds.filter(b => !b.done);
	const haul = active.length && mkt.currency != 'SU' ? active.slice(0, 2).map(b => Object.entries(Co.left(b)).filter(([g, t]) => t - ((b.coming || {})[g] || 0) > 0).slice(0, 6).map(([g, t]) => { const n = Math.min(t - ((b.coming || {})[g] || 0), Co.haulRoom(c, d, P())), q = n > 0 ? Co.haulQuote(office, mkt, c, g, n, d, P()) : null; return q ? '<button class="pt-ghost" data-act="haul" data-c="' + esc(c.id) + '" data-j="' + esc(b.id) + '" data-g="' + g + '" data-n="' + n + '">' + fmt(n) + ' t ' + g + ' · ' + money(q.cost, q.currency) + ' · ' + q.days + ' d</button>' : '' }).join('')).join('') : '';
	const rent = active.length ? carrierRow(c) : '';
	return '<dl><dt>Population</dt><dd>' + fmt(c.pop || 0) + ' of ' + fmt(st.cap) + '</dd><dt>Security · wealth · tech</dt><dd>' + pct(st.security) + ' · ' + pct(st.wealth) + ' · ' + pct(st.tech) + '</dd><dt>Economy</dt><dd>' + esc(econText(st.econ)) + '</dd>'
		+ '<dt>Trade</dt><dd id="ptTrade">about ' + fmt(Math.round(Co.tradeOf(c, st))) + ' SU a season' + (st.lift > 1 ? ' · its drydock brings the big freighters: +' + Math.round((st.lift - 1) * 100) + '%' : '') + (c.relic && st.econ.tourism ? ' · visitors to its relic: +' + fmt((Co.relicLift(c, st.econ) - 1) * 100, 1) + '%' : '') + '</dd>'   /* (plan-rifthelm-drydock-sectors.md, Part 8, item 3) */
		+ (() => { const t = Co.treasury(c, me.defence), g = Co.defencesOf(c, me.defence, d), won = g.filter(e => e.won).length, lost = g.length - won, gs = Co.groundSecurity(c, me.defence, d);   /* (0.9.46) */
			return '<dt>Treasury</dt><dd id="ptTreas">about ' + money(t * E.rate(payCode(c), d), payCode(c)) + ' (' + fmt(t) + ' SU) · pays its ground defenders</dd>'
				+ (g.length ? '<dt>Ground defence</dt><dd id="ptGround">this season: ' + won + ' raid' + (won == 1 ? '' : 's') + ' held, ' + lost + ' lost · security ' + (gs < 0 ? '−' : '+') + pct(Math.abs(gs)) + '</dd>'
					: Co.isGround(c.port) ? '<dt>Ground defence</dt><dd id="ptGround">no raid fought on its ground this season</dd>' : '')
				+ raidRows(c, me, d) + fallenRow(c, me, d) })()
		+ '<dt>Points</dt><dd>tier 2: ' + c.points.t2 + ' · tier 3: ' + c.points.t3 + '</dd><dt>Next pay</dt><dd>day ' + (c.paid + Co.COL.seasonDays) + ' · about ' + money(Co.payment(c, star) * E.rate(payCode(c), d), payCode(c)) + (c.independent ? ' (its own scrip)' : '') + '</dd></dl>'
		+ groundPlans(c, star, pk)
		+ (builds ? '<h3>Facilities</h3><div class="pt-table">' + builds + '</div>' : '')
		+ relicRow(c, me, here)
		+ (here && active.length ? '<div class="pt-btns"><button class="pt-primary" data-act="givebuild" data-c="' + esc(c.id) + '">Hand over goods from the hold</button></div>' : active.length ? '<p class="muted small">Hand over goods docked at ' + esc(c.star.name) + '\'s own port.</p>' : '')
		+ (haul ? '<h3>Haulage from here</h3><div class="pt-btns pt-wrap">' + haul + '</div>' : '') + rent
		+ '<h3>Plan a facility</h3><div class="pt-form"><label>Facility<select data-pick="fac" data-c="' + esc(c.id) + '">' + Object.entries(Co.FAC).filter(([, f]) => !f.upgrade || Co.isGround(c.port)).map(([k, f]) => '<option value="' + k + '"' + (k == pk.fac ? ' selected' : '') + '>' + esc(f.name) + ' · tier ' + f.tier + '</option>').join('') + '</select></label>'
		+ '<label>' + (isMine ? 'Deposit' : isDig ? 'Ruin' : 'Where') + '<select data-pick="at" data-c="' + esc(c.id) + '">' + opts.map(([v, t]) => '<option value="' + esc(v) + '"' + (v == pk.at ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></label></div>'
		+ '<p class="small">' + (ck.ok ? fmt(Object.values(ck.goods).reduce((t, v) => t + v, 0)) + ' t of goods' + (ck.cost.t2 ? ' · 1 tier 2 point' : ck.cost.t3 ? ' · ' + ck.cost.t3 + ' tier 3 points' : ' · earns a tier ' + (Co.FAC[pk.fac].tier + 1) + ' point') + (isMine ? ' · then ' + fmt(Co.mineRate(star)) + ' t ' + dep.res + ' a day to the port\'s market, about ' + fmt(Math.ceil(dep.tons / Co.mineRate(star))) + ' days' : '') + (isDig ? ' · then ' + Co.COL.dig.rate + ' t of ' + Co.COL.dig.good + ' a day to the port\'s market' : '') + (preview ? '<br>' + esc(preview) : '') : '<span class="bad">' + esc(ck.why) + '</span>') + '</p>'
		+ '<div class="pt-btns"><button class="pt-ghost" data-act="startbuild" data-c="' + esc(c.id) + '"' + (ck.ok ? '' : ' disabled') + '>Start building</button></div>';
}
/* (0.5.1) a colony's port on the ground: its site with its mines, and the site it grows into (planned or growing) */
function groundPlans(c, star, pk) {
	if (!c.site || !Co.isGround(c.port)) return '';
	const marks = Co.siteMap(P(), c, star, env.day), growing = c.builds.find(b => !b.done && Co.FAC[b.fac].upgrade), up = growing ? Co.FAC[growing.fac].upgrade : Co.FAC[pk.fac].upgrade && Co.FAC[pk.fac].upgrade.from == c.port ? Co.FAC[pk.fac].upgrade : null;
	return '<h3>The site</h3><div class="pt-plans">' + sitePlan(Co.PORTS[c.port].surface, c.site.seed, Co.PORTS[c.port].name + ' on ' + c.world, marks) + (up ? sitePlan(Co.PORTS[up.to].surface, c.site.seed, (growing ? 'Growing into: ' : 'If it grows: ') + Co.PORTS[up.to].name.toLowerCase(), marks) : '') + '</div>' + mineList(marks);
}
function colonies() {
	const me = P(), o = holder(), d = env.day, office = {star: env.star, owner: o}, mine = (me.colonies || []), jump = env.ship.jump || 0;
	const goodsRow = c => Object.entries(c.need).map(([g, t]) => { const got = Math.min(t, c.got[g] || 0), coming = (c.coming || {})[g] || 0; return '<div class="pt-rep"><span>' + g + '</span><span class="num">' + fmt(got) + ' / ' + fmt(t) + ' t</span><span class="muted">' + (coming ? fmt(coming) + ' t coming' : got >= t ? 'done' : (me.cargo[g] ? fmt(me.cargo[g]) + ' t aboard' : '')) + '</span></div>' }).join('');
	const haulBtns = c => Object.entries(Co.left(c)).filter(([g, t]) => t - ((c.coming || {})[g] || 0) > 0).slice(0, 8).map(([g, t]) => { const n = Math.min(t - ((c.coming || {})[g] || 0), Co.haulRoom(c, d, P())), q = n > 0 ? Co.haulQuote(office, mkt, c, g, n, d, P()) : null;   /* (2026-12-26: what the haulers may still be sent today) */ return q ? '<button class="pt-ghost" data-act="haul" data-c="' + esc(c.id) + '" data-g="' + g + '" data-n="' + n + '">' + fmt(n) + ' t ' + g + ' · ' + money(q.cost, q.currency) + ' · ' + q.days + ' d</button>' : '' }).join('');
	const card = c => '<section class="pt-card"><h2>' + esc(c.star.name) + ' · ' + esc(Co.PORTS[c.port].name) + '</h2><dl><dt>Sponsor</dt><dd>' + (c.independent ? 'Independent · scrip ' + esc(c.scrip) : esc(nm(c.sponsor)) + (Co.PORTS[c.port].base ? ' · forward base' : '')) + '</dd><dt>Stage</dt><dd>' + STAGE[c.stage] + '</dd><dt>World</dt><dd>' + esc(c.world) + '</dd>'
		+ (c.stage == 'claimed' ? '<dt>Beacon by</dt><dd>day ' + c.beaconBy + '</dd>' : c.stage == 'building' ? '<dt>Due</dt><dd>day ' + c.due + ' · ' + Math.round(Co.progress(c) * 100) + '% built</dd>' : c.stage == 'done' ? '<dt>Opens</dt><dd>day ' + c.opens + '</dd>' : '') + '</dl>'
		+ (c.stage == 'building' || c.stage == 'claimed' ? '<div class="pt-table">' + goodsRow(c) + '</div>' : '')
		+ ((c.stage == 'building' || c.stage == 'claimed') && c.site ? '<div class="pt-plans">' + sitePlan(Co.PORTS[c.port].surface, c.site.seed, (c.stage == 'claimed' ? 'To be built: ' : 'Being built: ') + Co.PORTS[c.port].name.toLowerCase() + ' on ' + c.world) + '</div>' : '')
		+ (c.stage == 'building' ? carrierRow(c) : '')
		+ (c.stage == 'building' ? '<h3>Haulage from here</h3>' + (mkt.currency == 'SU' ? '<p class="muted small">Haulers here want a power\'s coin.</p>' : '<div class="pt-btns pt-wrap">' + (haulBtns(c) || '<span class="muted small">' + (Co.haulRoom(c, d, P()) <= 0 ? 'The haulers have their day\'s loads for this build: more tomorrow.' : 'Everything is delivered or on its way.') + '</span>') + '</div><p class="muted small">10–25% over this market, more the farther they go; paid now, delivered after the days shown. At most ' + fmt(Co.COL.haul.day) + ' t a day to one build, twice that with a carrier there as its depot.</p>') : '')
		+ ((c.stage == 'building' || c.stage == 'claimed') && !Co.isGround(c.port) ? (c.dry ? '<p class="small">With a drydock, for Large and X-Large ships: built with the port, and open with it.</p>' : '<div class="pt-btns"><button class="pt-btn" data-act="withdry" data-c="' + esc(c.id) + '">Add a drydock to this order (+' + fmt(Object.values(Co.canWithDrydock(c).goods || {}).reduce((a, b) => a + b, 0)) + ' t)</button></div><p class="muted small">A drydock takes Large and X-Large ships. Built now, alongside the port, or later as a facility.</p>') : '')
		+ (c.stage == 'claimed' ? '<p class="small">Fly to ' + esc(c.star.name) + ' and press N near ' + esc(c.world) + ' to drop the beacon.</p>' : '')
		+ (c.stage == 'done' && d >= c.opens ? buildOut(c, office) : '') + (c.stage == 'done' ? namesBlock(c) : '') + '</section>';
	/* the planner */
	const rift = !!env.star.rift, cands = o || rift ? Co.candidates(me, office, d, jump, 10) : [];   /* (a Rift anchorage files independent claims) */
	if (!colSel || !cands.some(s => s.id == colSel)) colSel = cands[0] && cands[0].id;
	const s = cands.find(x => x.id == colSel), sys = s && G.system(s);
	const rows = cands.map(x => { const pl = G.system(x).planets, best = pl.slice().sort((a, b) => b.esi - a.esi)[0]; return '<button class="pt-row pt-row4' + (x.id == colSel ? ' on' : '') + '" data-col="' + esc(x.id) + '"><b>' + esc(x.name) + '</b><span>' + x.d.toFixed(1) + ' pc</span><span class="muted">' + pl.length + ' planets</span><span class="num">' + esc(best.type) + ' · ESI ' + best.esi.toFixed(2) + (pl.some(p => p.alive) ? ' · life' : '') + (pl.some(p => p.ruins) ? ' · ruins' : '') + '</span></button>' }).join('');
	let side = '<p class="muted">' + (!o && !rift ? 'No sponsor here.' : !jump ? 'Your ship has no jump drive: no systems within a jump.' : 'No claimable systems within ' + jump + ' pc.') + '</p>';
	if (s) {
		const world = Co.portWorld(s);
		const cl = rift ? {owner: null, contested: null} : F.claimAt([s.x, s.y, s.z]);
		side = '<span class="pt-label">' + (rift ? 'The Rift: nobody\'s' : 'Unclaimed space') + '</span><div class="pt-big">' + esc(s.name) + '</div><dl><dt>Star</dt><dd>' + esc(s.cls || s.kind) + ' · ' + s.d.toFixed(1) + ' pc</dd><dt>Port world</dt><dd>' + esc(world) + '</dd></dl><div class="pt-chips">' + sys.planets.map(p => '<span' + (p.name == world ? ' class="on"' : '') + '>' + esc(p.type) + ' ' + p.g.toFixed(1) + ' g' + (p.alive ? ' · life' : '') + (p.ruins ? ' · ruins' : '') + (p.ring ? ' · rings' : '') + '</span>').join('') + '</div>'
			+ (rift ? [] : cl.contested ? ['base'] : ['outpost', 'station', 'asteroid', 'great']).map(k => { const K = Co.PORTS[k], ck = Co.canClaim(me, office, s, k, d, jump); const fee = ck.fee || Math.round(K.fee * E.rate(F.byId(o).currency.code, d)); return '<div class="pt-claim"><div><b>' + K.name + '</b><span class="muted small">' + fmt(Object.values(K.goods).reduce((t, v) => t + v, 0)) + ' t of goods in ' + Co.buildDays(k) + ' days' + (K.base ? ' · war effort each season while held' : '') + '</span></div><button class="pt-primary" data-act="claim" data-k="' + k + '"' + (ck.ok && (me.wallet[ck.currency] || 0) >= ck.fee ? '' : ' disabled') + '>Claim · ' + money(fee, F.byId(o).currency.code) + '</button>' + (ck.ok ? '' : '<span class="bad small">' + esc(ck.why) + '</span>') + '</div>' }).join('')
			+ (!rift && !cl.contested ? groundClaims(s, o, cl, office, jump) : '')
			+ (!cl.owner && !cl.contested ? '<h3>' + (rift ? 'Independent (the only kind in the Rift)' : 'Or independent') + '</h3><p class="muted small">No sponsor: its own scrip, a bigger share for you (10–15%), and no protection. Low security two seasons running and a syndicate takes over.</p>' + ['outpost', 'station'].map(k => { const ck = Co.canClaim(me, office, s, k, d, jump, false, true); return '<div class="pt-claim"><div><b>Independent ' + Co.PORTS[k].name.toLowerCase() + '</b></div><button class="pt-ghost" data-act="claimi" data-k="' + k + '"' + (ck.ok && Tr.walletSU(me, d) >= ck.fee * 1.1 ? '' : ' disabled') + '>Claim · ' + fmt(ck.fee || Co.PORTS[k].fee) + ' SU</button>' + (ck.ok ? '' : '<span class="bad small">' + esc(ck.why) + '</span>') + '</div>' }).join('') : '');
	}
	return h1('Colonial office', o ? 'Sponsored by the ' + nm(o) + ' · budget ' + Co.budget(me, o) + (Co.budget(me, o) == 1 ? ' colony' : ' colonies') : rift ? 'The Rift: no power files claims here; build your own, independent' : '')
		+ (mine.length ? '<div class="pt-cols">' + mine.map(card).join('') + '</div>' : '')
		+ '<div class="pt-split"><section class="pt-card pt-table" role="list"><h2>Planner · within one jump (' + jump + ' pc)</h2>' + (rows || '') + '</section><aside class="pt-card pt-side">' + side + '</aside></div>';
}
/* (0.5.1, landing L3.5) a surface port's site from above, as layouts.html draws it: the pads (ringed in their size's
   colour, numbered; H for one in a hangar), the buildings, and the colony's mines (filled when working, outlined
   while being built) and the deposits found for more (hollow) where they lie on its world; a 100 m bar */
const PLAN_COL = {crane: '#6a707a', hab: '#bdbdb5', silo: '#8f97a3', plant: '#7b828c', mast: '#5a5f68', tank: '#9aa1ab', pit: '#3a3632', solar: '#3d4350', hangar: '#757b85', dome: '#f2dca0', greenhouse: '#6fc76f', tower: '#a9b0ba', bunker: '#6d737c', turret: '#4b5058'};
const PLAN_PAD = {S: '#73ccff', M: '#ffbf4d', L: '#ff734d', XL: '#d980ff', C: '#ff4d8c'};
const PLAN = {px: 240, near: 12000};
function sitePlan(kind, seed, title, marks) {
	const Su = window.RiftSurface; if (!Su || !Su.KIND[kind]) return '';
	const L = Su.layout(kind, seed), shown = (marks || []).filter(m => m.dist != null && m.dist <= PLAN.near), R = Math.max(L.radius * 1.12, ...shown.map(m => m.dist * 1.15)), W = PLAN.px, k = (W / 2 - 8) / R;
	const X = c => (W / 2 + c[0] * k).toFixed(1), Y = c => (W / 2 - c[1] * k).toFixed(1), r = v => Math.max(1.2, v * k).toFixed(1);
	let g = '<circle cx="' + W / 2 + '" cy="' + W / 2 + '" r="' + (L.radius * k).toFixed(1) + '" fill="#11141c" stroke="#2a3142" stroke-dasharray="2 4"/>';
	for (const b of L.blds) {
		if (b.type == 'hangar' && L.pads.some(p => p.hangar && p.c[0] == b.c[0] && p.c[1] == b.c[1])) { g += '<rect x="' + (W / 2 + (b.c[0] - b.r) * k).toFixed(1) + '" y="' + (W / 2 - (b.c[1] + b.r * 0.8) * k).toFixed(1) + '" width="' + (b.r * 2 * k).toFixed(1) + '" height="' + (b.r * 1.6 * k).toFixed(1) + '" fill="none" stroke="' + PLAN_COL.hangar + '"/>'; continue }
		g += ['plant', 'hangar', 'solar'].includes(b.type) ? '<rect x="' + (W / 2 + (b.c[0] - b.r) * k).toFixed(1) + '" y="' + (W / 2 - (b.c[1] + b.r * 0.5) * k).toFixed(1) + '" width="' + (b.r * 2 * k).toFixed(1) + '" height="' + (b.r * k).toFixed(1) + '" fill="' + PLAN_COL[b.type] + '" transform="rotate(' + (-b.rot * 180 / Math.PI).toFixed(0) + ' ' + X(b.c) + ' ' + Y(b.c) + ')"/>'
			: '<circle cx="' + X(b.c) + '" cy="' + Y(b.c) + '" r="' + r(b.r) + '" fill="' + PLAN_COL[b.type] + '"/>';
	}
	for (const p of L.pads) g += '<circle class="pad" data-size="' + p.size + '" cx="' + X(p.c) + '" cy="' + Y(p.c) + '" r="' + r(p.r) + '" fill="#2b2f37" stroke="' + PLAN_PAD[p.size] + '" stroke-width="1.4"/>' + (p.r * k > 5 ? '<text x="' + X(p.c) + '" y="' + (+Y(p.c) + 3) + '" fill="' + PLAN_PAD[p.size] + '" font-size="9" text-anchor="middle">' + (p.hangar ? 'H' : '') + p.n + '</text>' : '');
	for (const m of shown) { const cx = +X([m.x, m.y]), cy = +Y([m.x, m.y]); g += '<path class="mine" d="M' + cx + ' ' + (cy - 5) + 'l5 5-5 5-5-5z" fill="' + (m.done ? '#c9a46a' : 'none') + '" stroke="' + (m.mine ? '#c9a46a' : '#8a93a6') + '" stroke-width="1.3"' + (m.mine ? '' : ' stroke-dasharray="2 2"') + '/><text x="' + (cx + 7) + '" y="' + (cy + 3) + '" fill="#c9a46a" font-size="9">' + esc(m.res) + '</text>' }
	const bar = 100 * k >= 8 ? 100 : 1000;
	g += '<rect x="8" y="' + (W - 10) + '" width="' + (bar * k).toFixed(1) + '" height="2" fill="#9aa6bb"/><text x="8" y="' + (W - 14) + '" fill="#9aa6bb" font-size="9">' + (bar == 100 ? '100 m' : '1 km') + '</text>';
	const pads = Object.entries(Su.KIND[kind].pads).map(([z, n]) => n + ' ' + z).join(', ');
	return '<figure class="pt-plan-site"><svg class="site-plan" data-kind="' + kind + '" width="' + W + '" height="' + W + '" viewBox="0 0 ' + W + ' ' + W + '" role="img" aria-label="' + esc(title + ': ' + pads + ' pads') + '">' + g + '</svg><figcaption><b>' + esc(title) + '</b> · ' + pads + ' pads · ' + L.blds.length + ' buildings · ' + fmt(L.radius * 2) + ' m across' + (kind == 'starport' ? ' · its heavy landing field (1 capital berth, 2 XL) 8 km off' : '') + '</figcaption></figure>';
}
/* the colony's mines, from its port: where each lies, and what it does */
function mineList(marks) {
	const ms = marks.filter(m => m.mine); if (!ms.length) return '';
	return '<p class="small muted">Surface mines: ' + ms.map(m => esc(m.res) + ' ' + (m.dist != null ? fmt(m.dist / 1000, m.dist < 10000 ? 1 : 0) + ' km ' + m.dir + ' of the port' : 'on ' + esc(m.body)) + (m.done ? (m.left > 0 ? ' (' + fmt(Math.round(m.left)) + ' t left)' : ' (worked out)') : ' (being built)')).join(' · ') + '</p>';
}
/* (0.5.1, landing L3.5) claims on the ground: a world for the port (airless, under 500 K, with room for the site),
   and the surface kinds it can take, sponsored or independent */
const padText = kind => { const K = window.RiftSurface && window.RiftSurface.KIND[kind]; return K ? Object.entries(K.pads).map(([z, n]) => n + ' ' + z).join(', ') + ' pads' : '' };
function groundClaims(s, o, cl, office, jump) {
	const me = P(), d = env.day, key = 'claim:' + s.id, pk = pick[key] || (pick[key] = {gw: ''}), worlds = Co.groundWorlds(s, 'soutpost');
	if (!worlds.length) return '<h3>On the ground</h3><p class="muted small">No airless world here can take a surface port.</p>';
	if (!worlds.some(w => w.name == pk.gw)) pk.gw = worlds[0].name;
	const w = worlds.find(x => x.name == pk.gw), sum = g => Object.values(g).reduce((t, v) => t + v, 0);
	const row = (k, indep) => {
		const K = Co.PORTS[k], ck = Co.canClaim(me, office, s, k, d, jump, false, indep, w.name), code = indep ? 'SU' : F.byId(o).currency.code, fee = ck.fee || Math.round(K.fee * (indep ? 1 : E.rate(code, d)));
		const afford = indep ? Tr.walletSU(me, d) >= fee * 1.1 : (me.wallet[code] || 0) >= fee;
		return '<div class="pt-claim"><div><b>' + (indep ? 'Independent ' + K.name.toLowerCase() : K.name) + '</b><span class="muted small">' + fmt(sum(Co.portGoods(k, s, w.name))) + ' t of goods in ' + Co.buildDays(k) + ' days · ' + padText(K.surface) + (w.g > Co.GROUND.heavy ? ' · 25% more over 1.5 g' : '') + '</span></div><button class="pt-' + (indep ? 'ghost' : 'primary') + '" data-act="' + (indep ? 'claimi' : 'claim') + '" data-k="' + k + '" data-w="' + esc(w.name) + '"' + (ck.ok && afford ? '' : ' disabled') + '>Claim · ' + money(fee, code) + '</button>' + (ck.ok ? '' : '<span class="bad small">' + esc(ck.why) + '</span>') + '</div>';
	};
	return '<h3>On the ground</h3><p class="muted small">A port on an airless world, landed at on its pads: an outpost first, growing into a settlement' + (window.RiftSurface && window.RiftSurface.fits('starport', w) ? ' and then a surface starport (' + esc(w.name) + ' has room for one and its landing field)' : '') + '.</p><div class="pt-form"><label>World<select data-pick="gw" data-c="' + esc(key) + '">' + worlds.map(x => '<option value="' + esc(x.name) + '"' + (x.name == w.name ? ' selected' : '') + '>' + esc(x.name + ' · ' + (x.moon ? 'moon · ' : '') + x.g.toFixed(2) + ' g · ' + Math.round(x.Ts) + ' K') + '</option>').join('') + '</select></label></div>'
		+ '<div class="pt-plans">' + sitePlan('outpost', Co.groundSite(s, w.name).seed, 'Surface outpost on ' + w.name) + (Co.groundWorlds(s, 'ssettle').some(x => x.name == w.name) ? sitePlan('settlement', Co.groundSite(s, w.name).seed, 'Surface settlement on ' + w.name) : '') + '</div>'
		+ (o ? ['soutpost', 'ssettle'].map(k => row(k, false)).join('') : '') + (!cl.owner ? ['soutpost', 'ssettle'].map(k => row(k, true)).join('') : '');
}
/* ---------- outfitting: four categories of modules ---------- */
let ofTab = 'core', ofSlot = null, ofLang = '', ofView = 'side';   /* (0.4.5: the ship plan's view: 'side' or 'top') */
const TABS = [['core', 'Core'], ['internal', 'Internal'], ['external', 'External'], ['utility', 'Utility']];
const HP = ['', 'small', 'medium', 'large', 'huge'];
const gname = m => !m ? 'Empty' : (m.cb ? 'Contraband ' : '') + O.CAT[m.id].name + (m.size || O.CAT[m.id].grades.length > 1 || m.grade != 'C' ? ' ' : '') + (m.size ? m.size : '') + (O.CAT[m.id].grades.length > 1 || m.grade != 'C' ? m.grade : '') + (O.upOf(m) ? ' +' + O.upOf(m) : '') + (m.id == 'decoder' ? ' · ' + ((m.langs || []).map(l => O.langName(l)).join(', ') || 'no languages') : '');
const rateHere = () => here() == 'SU' ? 1 : E.rate(here(), env.day);
function slotsOf(tab) {
	const L = O.layout(env.hullShip), f = P().ship.fit;
	if (tab == 'core') return L.core.map(k => ({cat: 'core', key: k, label: O.CAT[k].name + ' · size ' + L.coreSize, m: f.core[k]}));
	if (tab == 'internal') return L.internal.map((z, i) => ({cat: 'internal', i, label: 'Slot ' + (i + 1) + ' · size ' + z, m: f.internal[i]}));
	if (tab == 'external') return L.external.map((z, i) => ({cat: 'external', i, label: 'Hardpoint ' + (i + 1) + ' · ' + HP[z], m: f.external[i]}));
	return f.utility.map((m, i) => ({cat: 'utility', i, label: 'Mount ' + (i + 1), m}));
}
/* (0.5.7) contraband: weapons say their damage is a fifth more; modules described only in words, that they're a fifth
   stronger (the figures shown elsewhere already carry it) */
function effect(m) {
	const e = effect0(m), up = O.upOf(m); if (!m || !(m.cb || up)) return e;
	const c = O.CAT[m.id], more = Math.round(up * O.UP.k * 100) + '%';   /* (contraband takes no steps) */
	return c.weapon ? e.replace(DMG, dmgOf(m) + ' dmg') + (m.cb ? ' (contraband: +20% damage)' : ' (upgraded: +' + more + ' damage)') : e == c.text ? e + (m.cb ? ' · contraband: a fifth stronger' : ' · upgraded: ' + more + ' stronger') : e;
}
const DMG = /(\d+(?:\.\d+)?) dmg/, dmgOf = m => fmt(+(O.CAT[m.id].text.match(DMG) || [0, 0])[1] * O.gunOf(m), 2).replace(/\.?0+$/, '');
function effect0(m) {
	const sh = env.hullShip, c = O.CAT[m.id];
	if (m.id == 'cargo') return O.rack(m.size) + ' t';
	if (m.id == 'shield') return fmt(O.derive(sh, Object.assign({}, P().ship.fit, {internal: [m]})).shield) + ' shields';
	if (m.id == 'armour') return '+' + fmt(sh.hull * 0.08 * m.size * O.kOf(m)) + ' hull';
	if (m.id == 'relay' || m.id == 'alien') return '+' + (m.id == 'alien' ? 1.5 * m.size : 0.35 * m.size * O.kOf(m)).toFixed(2) + ' pc';
	if (m.id == 'refinery') return (m.size + 1) + ' bins';
	if (m.id == 'power') return O.powerOf(sh, m).toFixed(1) + ' MW';
	if (m.id == 'decoder') return O.DECODER[m.grade] + ' languages';
	if (m.id == 'life') return Math.round(15 * (1 + (O.kOf(m) - 1) * 4)) + ' min of air in reserve';
	return c.text;
}
function outfitting() {
	const me = P(), sh = env.ship, pw = sh.power, rows = slotsOf(ofTab), cur = here(), rate = rateHere(), svc = Hg.services(env.port);
	if (!svc.outfit) return h1('Outfitting', sh.name) + '<section class="pt-card pt-narrow"><p>No outfitters at a port this size: outpost stations and larger fit modules and keep them in storage.</p></section>';
	if (!ofSlot || ofSlot.cat != ofTab || !rows.some(r => (r.key || r.i) == (ofSlot.key || ofSlot.i))) ofSlot = rows[0] ? {cat: rows[0].cat, key: rows[0].key, i: rows[0].i} : null;
	const tabs = '<div class="pt-tabs" role="tablist">' + TABS.map(([k, t]) => '<button role="tab" data-oftab="' + k + '" class="' + (k == ofTab ? 'on' : '') + '" aria-selected="' + (k == ofTab) + '">' + t + '</button>').join('') + '</div>';
	const list = rows.map(r => '<button class="pt-row pt-row3' + (ofSlot && (r.key || r.i) == (ofSlot.key || ofSlot.i) ? ' on' : '') + '" data-ofslot="' + (r.key != null ? r.key : r.i) + '"><span class="muted">' + esc(r.label) + '</span><b>' + esc(gname(r.m)) + '</b><span class="num">' + (r.m ? fmt(O.drawOf(r.m), 1) + ' MW' : '') + '</span></button>').join('');
	let side = '<p class="muted">Pick a slot.</p>';
	if (ofSlot) {
		const cur0 = O.at(me.ship.fit, ofSlot), offers = O.offers(env.hullShip, ofSlot, env.port, env.star.id), stored = Hg.modulesAt(me, env.place, env.day).filter(x => O.CAT[x.m.id].cat == ofSlot.cat), away = Hg.modulesElsewhere(me, env.place, env.day).filter(x => O.CAT[x.m.id].cat == ofSlot.cat);
		side = '<span class="pt-label">' + esc(ofSlot.cat == 'core' ? 'Core' : ofSlot.cat == 'internal' ? 'Internal' : ofSlot.cat == 'external' ? 'External' : 'Utility') + '</span><div class="pt-big">' + esc(gname(cur0)) + '</div>'
			+ (cur0 ? '<p class="small">' + esc(effect(cur0)) + (cur0.id == 'cloak' ? ' · <span class="gold">yours for good: never stored or sold</span>' : cur0.cb ? ' · <span class="gold">contraband: bound to you, never sold</span>' : env.carrier ? '' : ' · sells for ' + money(O.price(cur0) * 0.8 * rate, cur)) + '</p>' + (ofSlot.cat != 'core' ? '<div class="pt-btns">' + (cur0.id == 'cloak' ? '<button class="pt-ghost" data-act="ofstore">Take out (it stays yours)</button>' : '<button class="pt-ghost" data-act="ofstore">Take out (store)</button>' + (cur0.cb || env.carrier ? '' : '<button class="pt-ghost" data-act="ofsell">Take out and sell</button>')) + '</div>' : '') : '')
			+ (ofSlot.cat == 'utility' && Cl.where(me) == 'free' ? '<div class="pt-btns"><button class="pt-ghost" data-act="ofcloakin">Fit your Precursor cloaking device here' + (cur0 ? ' (' + esc(gname(cur0)) + ' to storage)' : '') + '</button></div>' : '')
			+ (cur0 && cur0.id == 'decoder' && !env.carrier ? langLoader(cur0) : '')
			+ (stored.length ? '<h3>In storage</h3>' + stored.map(x => '<div class="pt-claim"><span>' + esc(gname(x.m)) + ' · ' + esc(effect(x.m)) + (O.mend(x.m) ? ' · salvaged, ' + Math.round(x.m.sv * 100) + '% whole' : '') + '</span><span><button class="pt-ghost" data-act="offitstore" data-j="' + x.j + '">Fit' + (O.mend(x.m) ? ' · repair ' + money(O.mend(x.m) * rate, cur) : '') + '</button> ' + (env.carrier ? '' : (O.CAT[x.m.id].ruins || x.m.cb ? '' : '<button class="pt-ghost" data-act="ofsellstore" data-j="' + x.j + '">Sell · ' + money(O.price(x.m) * 0.8 * rate, cur) + '</button> ') + (x.m.cb ? '' : '<button class="pt-ghost" data-act="ofrecycle" data-j="' + x.j + '" title="' + esc(recycleText(x.m)) + '">Recycle' + (O.upOf(x.m) ? ' (its upgrades are lost)' : '') + '</button>')) + '</span></div>').join('') + (env.carrier ? '' : '<p class="muted small">Recycling: ' + recycleNote() + '</p>') : '')
			+ (away.length ? '<h3>Stored elsewhere</h3>' + away.map(x => { const q = Hg.moduleQuote(me, x.j, env.place, env.day); return '<div class="pt-claim"><span>' + esc(gname(x.m)) + ' · ' + esc(x.m.at ? (Hg.ready(x.m, env.day) ? 'at ' + x.m.at.name : 'arrives ' + (Hg.samePlace(x.m.at, env.place) ? 'here' : 'at ' + x.m.at.name) + ' on day ' + x.m.ready) : '') + '</span><span>' + (q.ok ? '<button class="pt-ghost" data-act="ofsend" data-j="' + x.j + '">Transfer here · ' + esc(transferText(q)) + '</button>' : '') + '</span></div>' }).join('') : '')
			+ (env.carrier ? '<p class="muted small">Nothing is sold or bought aboard: a port\'s outfitter does that. Modules stored aboard go where the carrier goes.</p>' : '<h3>For sale here</h3>' + (offers.length ? offers.map((o, j) => { const ck = O.install(env.hullShip, me.ship.fit, ofSlot, o); return '<div class="pt-claim"><div><b>' + esc(gname(o)) + '</b><span class="muted small">' + esc(effect(o)) + (o.grade == 'P' && !/Precursor/.test(effect(o)) ? ' · Precursor work' : '') + ' · ' + fmt(O.drawOf(o), 1) + ' MW</span></div><button class="pt-ghost" data-act="ofbuy" data-j="' + j + '"' + (ck.ok ? '' : ' disabled title="' + esc(ck.why) + '"') + '>Buy and fit · ' + money(o.price * rate, cur) + '</button>' + (ck.ok ? '' : '<span class="bad small">' + esc(ck.why) + '</span>') + '</div>' }).join('') : '<p class="muted small">Nothing for this slot here.</p>'));
	}
	return h1('Outfitting', sh.name + ' · power ' + pw.draw.toFixed(1) + ' / ' + pw.out.toFixed(1) + ' MW')
		+ '<div class="pt-chips">' + fittedChip() + '<span>Hold ' + fmt(sh.cargo) + ' t</span><span>Fuel ' + fmt(sh.cells || 0) + ' cells</span>' + (sh.scoop ? '<span>Scoop ' + sh.scoop.toFixed(2) + '/s</span>' : '') + '<span>Shields ' + fmt(sh.shield) + '</span><span>Hull ' + fmt(sh.hull) + '</span><span>Jump ' + (sh.jump ? sh.jump.toFixed(1) + ' pc' : 'none') + '</span><span>Tank ×' + sh.tank.toFixed(2) + '</span><span>' + (sh.guns.length ? sh.guns.length + ' weapons' : 'unarmed') + '</span>' + (sh.langs.length ? '<span>Speaks ' + sh.langs.map(O.langName).join(', ') + '</span>' : '') + '</div>'
		+ tabs + '<div class="pt-split"><div class="pt-col"><section class="pt-card pt-table" role="list">' + list + '</section>' + shipPlan() + '</div><aside class="pt-card pt-side">' + side + '</aside></div>';
}
/* (0.4.5) the ship's plan: where each slot is on the hull, from the side or from above; a marker picks its slot */
function shipPlan() {
	const L = O.layout(env.hullShip), f = P().ship.fit, nm = s => s.cat == 'core' ? O.CAT[s.key].name : s.cat == 'internal' ? 'Slot ' + (s.i + 1) + ' · size ' + s.size : s.cat == 'external' ? 'Hardpoint ' + (s.i + 1) + ' · ' + HP[s.size] : 'Mount ' + (s.i + 1);
	const label = s => { const m = s.cat == 'core' ? f.core[s.key] : (f[s.cat] || [])[s.i]; return nm(s) + ': ' + (m ? gname(m) : 'empty') };
	const legend = Object.keys(Sp.COL).map(k => '<span><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + Sp.COL[k] + ';margin-right:6px"></i>' + Sp.NAMES[k] + '</span>').join('') + '<span class="muted">filled: fitted · hollow: empty</span>';
	return '<section class="pt-card pt-plan"><div class="pt-btns" style="justify-content:space-between;align-items:center;margin:0 0 6px"><h2 style="margin:0">Ship plan</h2><span>'
		+ ['side', 'top'].map(v => '<button class="pt-ghost' + (ofView == v ? ' on' : '') + '" data-ofview="' + v + '" aria-pressed="' + (ofView == v) + '">' + (v == 'side' ? 'Side profile' : 'Top down') + '</button>').join(' ') + '</span></div>'
		+ Sp.svg(env.hullShip, L, f, ofView, ofSlot, label) + '<div class="pt-chips">' + legend + '</div></section>';
}
const recycleText = m => { const r = O.materials(m); return Object.entries(r.goods).map(([g, t]) => t + ' t ' + g).join(', ') + (r.blueprint ? (Object.keys(r.goods).length ? ', and ' : '') + 'its blueprint' : '') };
const recycleNote = () => { const r = O.recycleRoom(P(), env.star.id, env.day); return r.left > 0 ? r.left + ' more module' + (r.left == 1 ? '' : 's') + ' here this spell (materials to the hold; alien modules give their blueprint back).' : 'this station\'s recyclers are busy until day ' + r.next + '.' };
/* a decoder's languages: load another (from the great powers you know of), or clear them */
function langLoader(m) {
	const cap = O.DECODER[m.grade], have = m.langs || [], opts = F.majors().filter(x => x.id != P().origin && !have.includes(x.id)).sort((a, b) => (F.relation(P().origin, b.id) != 0) - (F.relation(P().origin, a.id) != 0) || a.species.name.localeCompare(b.species.name));
	return '<h3>Languages · ' + have.length + ' of ' + cap + '</h3>' + (have.length ? '<div class="pt-chips">' + have.map(l => '<span>' + esc(O.langName(l)) + '</span>').join('') + '</div>' : '')
		+ (have.length < cap ? '<div class="pt-form"><label>Load<select data-oflang="1">' + opts.map(x => '<option value="' + x.id + '"' + (x.id == ofLang ? ' selected' : '') + '>' + esc(x.species.name) + ' (' + esc(x.name.replace(/^The /, '')) + ')</option>').join('') + '</select></label></div><div class="pt-btns"><button class="pt-ghost" data-act="oflang">Load · ' + money(O.LANG_PRICE * rateHere(), here()) + '</button></div>' : '<p class="muted small">Full: a better grade holds more.</p>');
}
function outfittingOld() {
	const L = C.loadout(env.ship), k = P().combat, guns = {};
	L.guns.forEach((g, i) => { const W = C.WEAPONS[g.kind]; guns[g.kind] = guns[g.kind] || {W, n: 0, ammo: 0}; guns[g.kind].n++; if (W.ammo != null) guns[g.kind].ammo += k && k.ammo && typeof k.ammo[i] == 'number' ? k.ammo[i] : W.ammo });
	const rows = Object.values(guns).map(x => '<dt>' + x.n + ' × ' + esc(x.W.name) + '</dt><dd>' + x.W.dmg + ' dmg × ' + x.W.rate + '/s · ' + fmt(x.W.range) + ' m' + (x.W.ammo != null ? ' · ' + x.ammo + ' rounds' : '') + '</dd>').join('');
	return h1('Outfitting', env.ship.name + ' · hardpoints ' + (env.ship.hard || []).join('/') + ' (S/M/L/H)') + '<div class="pt-grid3"><section class="pt-card"><h2>Weapons</h2>' + (rows ? '<dl>' + rows + '</dl>' : '<p class="muted">Unarmed.</p>') + '</section>'
		+ '<section class="pt-card"><h2>Defences</h2><dl><dt>Shields</dt><dd>' + fmt(env.ship.shield) + '</dd><dt>Hull</dt><dd>' + fmt(env.ship.hull) + ' · ' + Math.round(hull() * 100) + '%</dd><dt>Missiles</dt><dd>' + (k && k.missiles != null ? k.missiles : L.missiles) + ' / ' + L.missiles + '</dd><dt>Flares</dt><dd>' + (k && k.flares != null ? k.flares : L.flares) + ' / ' + L.flares + '</dd></dl></section>'
		+ '<section class="pt-card"><h2>Fittings</h2><p>Every hardpoint carries its size\'s standard weapon: pulse lasers (small), mass drivers with a missile pylon (medium), heavy lasers (large), torpedo racks (huge). Swapping modules arrives with the module catalogue.</p></section></div>';
}

/* ---- (0.9.52, docs/plan-rifthelm-roles.md Part 1; the owner, 2026-12-20) a ship's role profile: its combat, trade and
   exploration as a triangle (roles.js, rated within its size class), the ship for sale in the selection's gold over the
   pilot's own ship as a dashed blue outline, its three ratings with what each gains or loses; a small one before each
   ship's name in the list. Moving between ships, the triangle eases from the last shape (0.45 s), but not with reduced
   motion, reduced flashing or in low-power mode. ---- */
const ROLE = {pin: null, lav: '#c9a2f5', gold: '#f6c27a', blue: '#6fc3e8', grid: 'rgba(159,176,204,0.22)', axis: 'rgba(159,176,204,0.45)', ms: 450, shown: null, anim: 0};
const roleAng = [-90, 150, 30].map(a => a * Math.PI / 180);
const rolePts = (cx, cy, r, v) => v.map((x, k) => (cx + Math.cos(roleAng[k]) * r * x).toFixed(1) + ',' + (cy + Math.sin(roleAng[k]) * r * x).toFixed(1)).join(' ');
function roleMini(id) {
	const v = Ro && Ro.rate(id, env && roleOpts()); if (!v) return '';
	return '<svg class="pt-rmini" width="20" height="18" viewBox="0 0 18 17" aria-hidden="true"><polygon points="' + rolePts(9, 10, 8, [1, 1, 1]) + '" fill="none" stroke="' + ROLE.axis + '" stroke-width="0.8"/><polygon points="' + rolePts(9, 10, 8, v) + '" fill="currentColor" fill-opacity="0.55" stroke="currentColor" stroke-width="1"/></svg>';
}
function roleSay(n, v) { return esc(n) + ': ' + Ro.AXES.map((a, k) => a.toLowerCase() + ' ' + v[k].toFixed(2)).join(', ') }
function rolePanel(s, mine) {
	const o = roleOpts(), v = Ro && Ro.rate(s.id, o); if (!v) return '';
	const me = Ro.rate(mine.id, o), own = s.id == mine.id, pin = pinned(s, mine), pv = pin && Ro.rate(pin.id, o), delta = (a, b) => { const x = Math.round((a - b) * 100) / 100; return x > 0.04 ? '<span class="good">+' + x.toFixed(2) + '</span>' : x < -0.04 ? '<span class="bad">' + x.toFixed(2) + '</span>' : '<span class="muted">±0</span>' };
	const label = roleSay(s.name, v) + (own ? ' (your ship)' : me ? '; yours, ' + roleSay(mine.name, me) : '') + (pv ? '; pinned, ' + roleSay(pin.name, pv) : '');
	const sc = b => '<button class="pt-yscale' + ((o.all ? 'all' : 'class') == b[0] ? ' on' : '') + '" data-yscale="' + b[0] + '" aria-pressed="' + ((o.all ? 'all' : 'class') == b[0]) + '">' + b[1] + '</button>';
	return '<div class="pt-role-h"><span class="muted">Rated against</span><span class="pt-yscales">' + sc(['class', 'its size class']) + sc(['all', 'all ships']) + '</span></div>'
		+ '<div class="pt-role-b"><svg class="pt-role-tri" width="176" height="150" viewBox="0 0 176 150" role="img" aria-label="' + esc(label) + '" data-to="' + v.join(',') + '" data-me="' + (own || !me ? '' : me.join(',')) + '" data-pin="' + (pv ? pv.join(',') : '') + '" data-own="' + (own ? 1 : 0) + '" data-id="' + s.id + '|' + (o.all ? 'all' : 'class') + '"></svg>'
		+ '<div class="pt-role-leg"><div><span class="pt-role-sw" style="border-top:2px solid ' + (own ? ROLE.blue : ROLE.gold) + '"></span><b>' + esc(s.name) + '</b></div>'
		+ (pv ? '<div><span class="pt-role-sw" style="border-top:2px solid ' + ROLE.lav + '"></span><span>Pinned: ' + esc(pin.name) + '</span></div>' : '')
		+ (own ? '<div class="muted">Your ship</div>' : me ? '<div><span class="pt-role-sw" style="border-top:2px dashed ' + ROLE.blue + '"></span><span class="muted">Yours: ' + esc(mine.name) + '</span></div>' : '') + '</div></div>'
		+ '<div class="pt-role-n">' + Ro.AXES.map((a, k) => '<div><span class="muted">' + a + '</span><span class="num">' + v[k].toFixed(2) + (own || !me ? '' : ' ' + delta(v[k], me[k])) + '</span></div>').join('') + '</div>';
}
/* ---- (0.9.54) the pilot's ship as fitted: its role profile from the modules it carries (roles.js's fitted), over the hull's
   stock profile as a faint dashed outline, so what a fit does can be seen; on Status, and as a chip on Outfitting ---- */
function fittedNow() { const h = env.hullShip || env.ship, me = P(); return Ro && Ro.fitted && h ? {v: Ro.fitted(env.ship, me.ship && me.ship.fit, roleOpts()), st: Ro.rate(h.id, roleOpts()), name: h.name} : null }
function fittedSvg(f, size) {
	const s = size / 176, cx = 88, cy = 88, r = 62;
	let h = '<svg class="pt-fit-tri" width="' + Math.round(176 * s) + '" height="' + Math.round(150 * s) + '" viewBox="0 0 176 150" role="img" aria-label="' + esc('Your ' + f.name + ' as fitted: ' + Ro.AXES.map((a, k) => a.toLowerCase() + ' ' + f.v[k].toFixed(2) + ' (stock ' + f.st[k].toFixed(2) + ')').join(', ')) + '">';
	for (const q of [0.5, 1]) h += '<polygon points="' + rolePts(cx, cy, r, [q, q, q]) + '" fill="none" stroke="' + (q == 1 ? ROLE.axis : ROLE.grid) + '"/>';
	h += '<polygon points="' + rolePts(cx, cy, r, f.st) + '" fill="none" stroke="' + ROLE.blue + '" stroke-opacity="0.55" stroke-width="1.4" stroke-dasharray="4 3"/>';
	h += '<polygon class="pt-fit-it" points="' + rolePts(cx, cy, r, f.v) + '" fill="' + ROLE.blue + '" fill-opacity="0.25" stroke="' + ROLE.blue + '" stroke-width="2.2" stroke-linejoin="round"/>';
	if (size > 60) [[cx, 12, 'middle'], [6, 140, 'start'], [170, 140, 'end']].forEach((p, k) => { h += '<text x="' + p[0] + '" y="' + p[1] + '" text-anchor="' + p[2] + '" fill="#9fb0cc" font-size="11">' + Ro.AXES[k].toUpperCase() + '</text>' });
	return h + '</svg>';
}
function fittedBlock() {
	const f = fittedNow(); if (!f) return '';
	return '<div class="pt-fit"><div>' + fittedSvg(f, 150) + '</div><div class="small"><span class="pt-label">Role profile as fitted</span><div class="muted">rated against ' + (roleOpts().all ? 'all ships' : 'its size class') + '</div>'
		+ Ro.AXES.map((a, k) => { const d = Math.round((f.v[k] - f.st[k]) * 100) / 100; return '<div class="pt-fit-r"><span class="muted">' + a + '</span><span class="num">' + f.v[k].toFixed(2) + (Math.abs(d) >= 0.01 ? ' <span class="' + (d > 0 ? 'good' : 'bad') + '">' + (d > 0 ? '+' : '') + d.toFixed(2) + '</span>' : '') + '</span></div>' }).join('')
		+ '<p class="muted small">The dashed outline is the ' + esc(f.name) + ' as sold, every hardpoint armed.</p></div></div>';
}
function fittedChip() { const f = fittedNow(); return f ? '<span class="pt-fit-chip">' + fittedSvg(f, 28) + 'Role ' + Ro.AXES.map((a, k) => a[0] + ' ' + f.v[k].toFixed(2)).join(' · ') + '</span>' : '' }
/* ---- (0.9.54, docs/plan-rifthelm-roles.md Part 3) comparing more ways: a ship pinned (from the yard's list or the stored
   ships) drawn in lavender in both tabs beside the one selected and the pilot's own, cleared on leaving the shipyard;
   the ratings against the ship's size class or all ships (the settings' yard.scale) ---- */
const roleOpts = () => ({all: yardPrefs().scale == 'all'});
function pinned(s, mine) { const id = ROLE.pin; if (!id || id == s.id || id == mine.id) return null; return S.hull(id) || null }
function pinBtn(s, mine) {
	const p = ROLE.pin && S.hull(ROLE.pin);
	if (p && ROLE.pin != s.id) return '<div class="pt-pinrow"><span class="small">Pinned to compare: <b>' + esc(p.name) + '</b></span><button class="pt-ghost pt-small" data-act="unpin">Unpin</button></div>';
	if (s.id == mine.id) return '';
	return '<div class="pt-pinrow"><span class="muted small">' + (p ? 'Pinned to compare' : 'Keep this one in view while you look at others') + '</span><button class="pt-ghost pt-small" data-act="' + (p ? 'unpin' : 'pin') + '" data-pin="' + s.id + '">' + (p ? 'Unpin' : 'Compare') + '</button></div>';
}
/* ---- (0.9.53, docs/plan-rifthelm-roles.md Part 2; the owner, 2026-12-20) the card's two tabs, Role profile and Size profile
   (the one last chosen kept in the settings' yard.tab), and the size profile: the ship for sale (gold) and the pilot's
   own (blue, dashed) as wireframes from meshes.js's own ship(), side by side, a reference object in green for scale
   (the settings' yard.ref: auto, none or one of sizeview.js's), their sizes in x, y and z; turned by dragging, a finger,
   the arrow keys or a controller's right stick, zoomed by the wheel, a pinch, + and − or its triggers; 0, a double click
   or Reset view puts it back. Drawn only when the view changes. ---- */
const yardPrefs = () => (env && env.yard && env.yard()) || {tab: 'role', ref: 'auto', scale: 'class'};
function profiles(s, mine) {
	const shop = !!(Pa && env.paintPreview && Hg.services(env.port).yard), want = yardPrefs().tab, tab = want == 'size' && Sz && Me ? 'size' : want == 'paint' && shop ? 'paint' : 'role';
	const t = (id, label) => '<button role="tab" class="pt-ytab' + (tab == id ? ' on' : '') + '" id="ptTab-' + id + '" aria-controls="ptPanel" aria-selected="' + (tab == id) + '" tabindex="' + (tab == id ? 0 : -1) + '" data-ytab="' + id + '">' + label + '</button>';
	return '<div class="pt-role"><div class="pt-ytabs" role="tablist" aria-label="Ship profile">' + t('role', 'Role profile') + (Sz && Me ? t('size', 'Size profile') : '') + (shop ? t('paint', 'Paint') : '') + '</div>'
		+ '<div id="ptPanel" class="pt-ypanel" role="tabpanel" aria-labelledby="ptTab-' + tab + '">' + (tab == 'size' ? sizePanel(s, mine) : tab == 'paint' ? paintPanel() : rolePanel(s, mine)) + '</div>' + (tab == 'paint' ? '' : pinBtn(s, mine)) + '</div>';
}
/* ---- (0.9.61, docs/plan-rifthelm-paint.md Part 3) the paint shop: the third tab, for your own ship (whichever ship the
   card shows). Your own colours, the paints you own and the ones this port sells, each with its swatch, what it is and
   its price (or Owned, or Wearing); the one chosen drawn on your ship, turning (play.js paintPreview), with Buy and
   wear (from this port's coin) or Wear (free). What a port sells: paints.js. ---- */
const PAINT = {sel: undefined};
function paintKind(p) {
	if (p.kind == 'yard') return 'Yard paint · sold at any shipyard';
	const f = p.faction && F.byId(p.faction), n = f ? f.name.replace(/^The /, '') : '';
	return p.kind == 'fleet' ? n + '\'s fleet colours · at its ports, to a pilot Neutral or better with it' + (P().commission == p.faction ? '; flown on your commission, a tenth more standing with it for each mission and battle won' : '') : p.kind == 'service' ? n + '\'s service colours · its security forces\'; yours while you hold its commission, and a tenth more standing with it for each mission and battle won in its colours'
		: p.kind == 'minor' ? n + '\'s colours · at its own ports' : 'A pirates\' paint';
}
function paintPanel() {
	const me = P(), cur = me.ship.paint || null, sale = Pa.forSale(holder(), me), mine = Pa.ownList(me);   /* (0.9.62: your commission's colours with them) */
	const ids = [null, ...mine.filter(id => Pa.byId(id)), ...sale.filter(id => !mine.includes(id))];
	const sel = PAINT.sel !== undefined && ids.includes(PAINT.sel) ? PAINT.sel : cur; PAINT.sel = sel;
	const st = id => id == cur ? 'Wearing' : Pa.owns(me, id) ? 'Owned' : (q => money(q.amount, q.currency))(Pa.price(id, env.hullShip, here(), env.day));
	const sw = id => id ? '<img class="pt-psw" alt="" src="' + esc(env.paintThumb ? env.paintThumb(id) : '') + '">' : '<span class="pt-psw pt-pown" aria-hidden="true"></span>';
	const rows = ids.map(id => { const p = id && Pa.byId(id); return '<button class="pt-prow' + (id == sel ? ' on' : '') + '" role="option" aria-selected="' + (id == sel) + '" data-paint="' + (id || '') + '">' + sw(id)
		+ '<span class="pt-pname">' + esc(p ? p.name : 'Your own colours') + '</span><span class="pt-pst">' + esc(st(id)) + '</span></button>' }).join('');
	const p = sel && Pa.byId(sel), q = p && !Pa.owns(me, sel) ? Pa.price(sel, env.hullShip, here(), env.day) : null, purse = q ? me.wallet[q.currency] || 0 : 0;
	const act = sel == cur ? '<button class="pt-ghost" disabled>Wearing</button>' : Pa.owns(me, sel) ? '<button class="pt-primary" data-act="paintwear">Wear' + (p ? '' : ' your own colours') + '</button>'
		: '<button class="pt-primary" data-act="paintbuy"' + (purse < q.amount ? ' disabled' : '') + '>Buy and wear · ' + esc(money(q.amount, q.currency)) + '</button>' + (purse < q.amount ? '<p class="small">You have ' + esc(money(purse, q.currency)) + '.</p>' : '');
	return '<div class="pt-paint"><div class="pt-pview" id="ptPaintView" role="img" aria-label="' + esc('Your ' + env.hullShip.name + ' in ' + (p ? p.name : 'your own colours')) + '"></div>'
		+ '<div class="pt-pside"><span class="pt-label">Your ' + esc(env.hullShip.name) + '</span><div class="pt-big">' + esc(p ? p.name : 'Your own colours') + '</div><p class="muted small">' + esc(p ? paintKind(p) : 'Your ship\'s own skin; free') + '</p><div class="pt-btns">' + act + '</div>'
		+ '<p class="muted small">A paint you own goes on any of your ships, free, at any shipyard; each ship keeps its own.</p></div>'
		+ '<div class="pt-plist" role="listbox" aria-label="Paints">' + rows + '</div></div>';
}
function paintHook() {
	if (!env.paintPreview) return;
	const el = screen == 'shipyard' && root.querySelector('#ptPaintView'); env.paintPreview(el || null, el ? PAINT.sel : null);
	/* the list: Up and Down (or Home and End) move to another paint and show it, as a list box does */
	const ls = root.querySelector('.pt-plist');
	if (ls) ls.onkeydown = e => { const k = {ArrowUp: -1, ArrowDown: 1, Home: -1e9, End: 1e9}[e.key]; if (!k) return; e.preventDefault(); e.stopPropagation();
		const rows = [...ls.querySelectorAll('.pt-prow')], i = rows.findIndex(r => r.classList.contains('on')), n = rows[Math.max(0, Math.min(rows.length - 1, i + k))];
		if (n) { PAINT.sel = n.dataset.paint || null; render(); const b = root.querySelector('.pt-prow[data-paint="' + (PAINT.sel || '') + '"]'); if (b) { b.focus(); b.scrollIntoView({block: 'nearest'}) } } };
}
const SV = {view: {yaw: 0.61, pitch: 0.35, zoom: 1}, to: null, key: '', sc: null, edges: {}, raf: 0, pad: 0};
const SV0 = {yaw: 0.61, pitch: 0.35, zoom: 1};
const shipLines = (len, h) => { const k = (h && h.id || '') + ':' + len; return SV.edges[k] || (SV.edges[k] = Sz.edges(Me.ship(len, 'high', h))) };   /* (0.9.55: its own shape) */
const refName = r => r.name.replace(/^(A|An) /, '').replace(/^./, c => c.toUpperCase());
function sizeItems(s, mine) {
	const own = s.id == mine.id, pref = yardPrefs().ref, refs = pref == 'none' ? [] : pref == 'auto' ? Sz.auto(s.length, mine.length) : [Sz.refById(pref) || Sz.REFS[0]];
	const it = [{name: s.name, col: Sz.COL.gold, lines: shipLines(s.length, s), kind: 'sale'}];
	const pin = pinned(s, mine); if (pin) it.push({name: pin.name, col: ROLE.lav, lines: shipLines(pin.length, pin), kind: 'pin'});
	if (!own) it.push({name: mine.name, col: Sz.COL.blue, dash: true, lines: shipLines(mine.length, mine), kind: 'mine'});
	for (const r of refs) it.push({name: refName(r), col: Sz.COL.green, lines: r.make(), kind: 'ref', ref: r});
	if (own) it[0].col = Sz.COL.blue;
	return {it, refs, own};
}
function sizePanel(s, mine) {
	const {it, refs, own} = sizeItems(s, mine), pref = yardPrefs().ref;
	const row = x => { const b = Sz.bounds(x.lines).size; return '<div class="pt-size-row"><span class="pt-role-sw" style="border-top:2px ' + (x.dash ? 'dashed' : 'solid') + ' ' + x.col + '"></span><b>' + esc(x.name) + (x.kind == 'mine' || (own && x.kind == 'sale') ? ' <span class="muted">(yours)</span>' : x.kind == 'pin' ? ' <span class="muted">(pinned)</span>' : '') + '</b><span class="num">' + (x.kind == 'ref' ? esc(Sz.refText(x.ref)) : Sz.sizeText(b)) + '</span></div>' };
	const label = 'Wireframes: ' + it.map(x => x.kind == 'ref' ? 'for scale, ' + x.name.toLowerCase() + ' (' + Sz.refText(x.ref) + ')' : x.name + (x.kind == 'mine' || own ? ' (yours)' : x.kind == 'pin' ? ' (pinned)' : '') + ' (' + Sz.sizeText(Sz.bounds(x.lines).size) + ')').join('; ');
	const opt = (v, l) => '<option value="' + v + '"' + (pref == v ? ' selected' : '') + '>' + esc(l) + '</option>';
	return '<div class="pt-role-h"><span class="muted">drag to turn · wheel or pinch to zoom</span></div>'
		+ '<canvas class="pt-size-cv" tabindex="0" role="img" aria-label="' + esc(label) + '" data-key="' + s.id + '|' + mine.id + '|' + pref + '|' + (ROLE.pin || '') + '"></canvas>'
		+ '<div class="pt-size-ctl"><label class="small">Size reference <select data-yref>' + opt('auto', 'Automatic' + (pref == 'auto' && refs.length ? ': ' + refs.map(r => r.name.toLowerCase()).join(', ') : '')) + opt('none', 'None') + Sz.REFS.map(r => opt(r.id, r.name)).join('') + '</select></label>'
		+ '<button class="pt-ghost pt-small" data-act="sizereset">Reset view</button></div>'
		+ '<div class="pt-size-rows">' + it.map(row).join('') + (own ? '' : '<p class="small muted">' + esc(Sz.ratioText(s.name, s.length, mine.name, mine.length)) + '</p>') + '</div>';
}
function sizeHook() {
	cancelAnimationFrame(SV.raf); cancelAnimationFrame(SV.pad);
	const cv = root.querySelector('.pt-size-cv'); if (!cv) { SV.sc = null; return }
	const list = Tr.yard(env.port, env.star, env.day), sale = (list.find(y => y.ship.id == sel.ship) || {}).ship, mine = env.hullShip || env.ship;
	if (!sale) return;
	const {it} = sizeItems(sale, mine); SV.sc = Sz.scene(it);
	const w = cv.clientWidth || 300, h = cv.clientHeight || 170, framed = Sz.fit(SV.sc, SV.view, w, h), changed = SV.key != cv.dataset.key;
	SV.key = cv.dataset.key;
	const still = () => (env.reduceMotion && env.reduceMotion()) || (env.lowPower && env.lowPower());
	const paint = () => { if (cv.isConnected && SV.sc) Sz.draw(cv, SV.sc, SV.view) };
	const ease = () => { SV.raf = 0; if (!SV.to || !cv.isConnected) return; const v = SV.view, t = SV.to; let done = true;
		for (const k of ['yaw', 'pitch', 'zoom']) { const d = t[k] - v[k]; if (Math.abs(d) > 1e-3) { v[k] += still() ? d : d * 0.25; done = false } else v[k] = t[k] }
		paint(); if (!done) SV.raf = requestAnimationFrame(ease); else SV.to = null };
	const goTo = t => { SV.to = Object.assign({}, SV.view, t); SV.to.pitch = Math.max(-0.17, Math.min(1.4, SV.to.pitch)); SV.to.zoom = Math.max(0.6, Math.min(10, SV.to.zoom)); if (!SV.raf) SV.raf = requestAnimationFrame(ease) };
	const setNow = t => { Object.assign(SV.view, t); SV.view.pitch = Math.max(-0.17, Math.min(1.4, SV.view.pitch)); SV.view.zoom = Math.max(0.6, Math.min(10, SV.view.zoom)); SV.to = null; paint() };
	SV.reset = () => goTo(Object.assign({}, SV0, {zoom: Sz.fit(SV.sc, SV0, w, h)}));
	if (changed) { if (SV.view.zoom == 1 && !SV.framed) { SV.view.zoom = framed; SV.framed = true; paint() } else { paint(); goTo({zoom: framed}) } }   /* (another ship or reference: framed again, the turn kept) */
	else paint();
	const pts = new Map(); let pinch = 0;
	cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size == 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]) } };
	cv.onpointermove = e => { const p = pts.get(e.pointerId); if (!p) return;
		if (pts.size == 1) setNow({yaw: SV.view.yaw + (e.clientX - p[0]) * 0.01, pitch: SV.view.pitch + (e.clientY - p[1]) * 0.01});
		pts.set(e.pointerId, [e.clientX, e.clientY]);
		if (pts.size == 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) setNow({zoom: SV.view.zoom * d / pinch}); pinch = d } };
	cv.onpointerup = cv.onpointercancel = e => { pts.delete(e.pointerId); pinch = 0 };
	cv.onwheel = e => { e.preventDefault(); setNow({zoom: SV.view.zoom * Math.exp(-e.deltaY * 0.0015)}) };
	cv.ondblclick = () => SV.reset();
	cv.onkeydown = e => { const k = e.key, v = SV.to || SV.view, step = 0.17;
		const m = {ArrowLeft: {yaw: v.yaw - step}, ArrowRight: {yaw: v.yaw + step}, ArrowUp: {pitch: v.pitch + step}, ArrowDown: {pitch: v.pitch - step}, '+': {zoom: v.zoom * 1.2}, '=': {zoom: v.zoom * 1.2}, '-': {zoom: v.zoom / 1.2}}[k];
		if (m || k == '0') { e.preventDefault(); e.stopPropagation(); if (m) goTo(m); else SV.reset() } };
	/* a controller while the view has the keyboard: the right stick turns it, the triggers zoom */
	const padLoop = () => { SV.pad = 0; if (document.activeElement !== cv || !navigator.getGamepads) return;
		for (const g of navigator.getGamepads()) { if (!g) continue; const ax = g.axes[2] || 0, ay = g.axes[3] || 0, zi = (g.buttons[7] ? g.buttons[7].value : 0) - (g.buttons[6] ? g.buttons[6].value : 0), dz = 0.15;
			if (Math.abs(ax) > dz || Math.abs(ay) > dz || Math.abs(zi) > 0.1) setNow({yaw: SV.view.yaw + (Math.abs(ax) > dz ? ax * 0.04 : 0), pitch: SV.view.pitch - (Math.abs(ay) > dz ? ay * 0.04 : 0), zoom: SV.view.zoom * Math.exp(zi * 0.03)}) }
		SV.pad = requestAnimationFrame(padLoop) };
	cv.onfocus = () => { if (!SV.pad) SV.pad = requestAnimationFrame(padLoop) };
	const tl = root.querySelector('.pt-ytabs');
	if (tl) tl.onkeydown = e => { if (e.key != 'ArrowLeft' && e.key != 'ArrowRight') return; e.preventDefault(); e.stopPropagation(); const tabs = [...tl.querySelectorAll('[role="tab"]')], i = tabs.indexOf(document.activeElement), n = tabs[(i + (e.key == 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; if (n) n.click() };
}
function roleSvg(el, v) {
	const cx = 88, cy = 88, r = 62, own = el.dataset.own == '1', me = el.dataset.me ? el.dataset.me.split(',').map(Number) : null, col = own ? ROLE.blue : ROLE.gold;
	let h = ''; for (const q of [0.25, 0.5, 0.75, 1]) h += '<polygon points="' + rolePts(cx, cy, r, [q, q, q]) + '" fill="none" stroke="' + (q == 1 ? ROLE.axis : ROLE.grid) + '" stroke-width="1"/>';
	for (let k = 0; k < 3; k++) h += '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + Math.cos(roleAng[k]) * r).toFixed(1) + '" y2="' + (cy + Math.sin(roleAng[k]) * r).toFixed(1) + '" stroke="' + ROLE.grid + '"/>';
	[[cx, 12, 'middle'], [6, 140, 'start'], [170, 140, 'end']].forEach((p, k) => { h += '<text x="' + p[0] + '" y="' + p[1] + '" text-anchor="' + p[2] + '" fill="#9fb0cc" font-size="11" letter-spacing=".04em">' + Ro.AXES[k].toUpperCase() + '</text>' });
	if (me) h += '<polygon points="' + rolePts(cx, cy, r, me) + '" fill="' + ROLE.blue + '" fill-opacity="0.10" stroke="' + ROLE.blue + '" stroke-width="1.6" stroke-dasharray="4 3" stroke-linejoin="round"/>';
	const pv = el.dataset.pin ? el.dataset.pin.split(',').map(Number) : null;
	if (pv) h += '<polygon class="pt-role-pin" points="' + rolePts(cx, cy, r, pv) + '" fill="' + ROLE.lav + '" fill-opacity="0.08" stroke="' + ROLE.lav + '" stroke-width="1.6" stroke-linejoin="round"/>';
	h += '<polygon class="pt-role-it" points="' + rolePts(cx, cy, r, v) + '" fill="' + col + '" fill-opacity="0.2" stroke="' + col + '" stroke-width="2" stroke-linejoin="round"/>';
	v.forEach((x, k) => { h += '<circle cx="' + (cx + Math.cos(roleAng[k]) * r * x).toFixed(1) + '" cy="' + (cy + Math.sin(roleAng[k]) * r * x).toFixed(1) + '" r="3.4" fill="' + col + '" stroke="#101a2d" stroke-width="1.5"/>' });
	el.innerHTML = h; if (window.RiftSectors) window.RiftSectors.showIn(el);
}
function roleDraw() {
	cancelAnimationFrame(ROLE.anim);
	const tl = root.querySelector('.pt-ytabs');
	if (tl) tl.onkeydown = e => { if (e.key != 'ArrowLeft' && e.key != 'ArrowRight') return; e.preventDefault(); e.stopPropagation(); const tabs = [...tl.querySelectorAll('[role="tab"]')], i = tabs.indexOf(document.activeElement), n = tabs[(i + (e.key == 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; if (n) n.click() };
	const el = root.querySelector('.pt-role-tri'); if (!el) { ROLE.shown = null; return }
	const to = el.dataset.to.split(',').map(Number), from = ROLE.shown && ROLE.shown.id != el.dataset.id ? ROLE.shown.v : null;
	const still = !from || (env.reduceMotion && env.reduceMotion()) || (env.lowPower && env.lowPower());
	ROLE.shown = {id: el.dataset.id, v: to};
	if (still) { roleSvg(el, to); return }
	const t0 = performance.now(), step = () => { const k = Math.min(1, (performance.now() - t0) / ROLE.ms), e = 1 - Math.pow(1 - k, 3);
		if (!el.isConnected) return; roleSvg(el, to.map((x, i) => from[i] + (x - from[i]) * e)); if (k < 1) ROLE.anim = requestAnimationFrame(step) };
	step();
}

/* ---- the shipyard (0.3.8: hangar.js): ships for sale by the port's size, and your stored ships, here and elsewhere ---- */
const kept = (m) => Object.assign(m, {at: Object.assign({}, env.place), ready: 0});
/* (0.5.7) a ship leaving you (traded in, sold from storage): its contraband stays yours, in storage here (contraband.js
   strip). The note for the message, or '' */
function keepContraband(fit) {
	const moved = Cb.strip(fit ? JSON.parse(JSON.stringify(fit)) : null, env.place); if (!moved.length) return '';
	(P().stored = P().stored || []).push(...moved);
	return '. Your contraband (' + moved.map(gname).join(', ') + ') stays yours: it\'s in storage here.';
}
/* (0.5.7) the Contraband Merchant (contraband.js): at a great power's major starport, for a Hardcore pilot */
function merchant() {
	const me = P(), o = holder();
	if (!Cb.sees(me) || !Cb.atPort(env.port, o)) return '';
	const list = Cb.offers(me, env.port, env.star.id, env.hullShip, env.day), cur = here(), rate = rateHere();
	return '<section class="pt-card" id="cbMerchant"><h2>Contraband Merchant</h2><p class="small">For Hardcore pilots only. A fifth stronger than ordinary work of the same grade, never the equal of Precursor work. Not illegal, only exclusive: <b>bound to you for good</b>, it can never be sold, traded in or given away. ' + (Ca.hcOf(me) == 'on' ? 'Not insurable while Hardcore is on.' : 'Insured at twice an ordinary module\'s premium.') + ' New stock each week; it goes into storage here, to fit at the outfitter.</p>'
		+ (list.length ? list.map((x, j) => '<div class="pt-claim"><div><b>' + esc(gname(x)) + '</b><span class="muted small">' + esc(effect(x)) + '</span></div>' + (x.sold ? '<span class="muted small">Sold this week</span>' : '<button class="pt-ghost" data-act="cbbuy" data-j="' + j + '"' + ((me.wallet[cur] || 0) < x.price * rate ? ' disabled' : '') + '>Buy · ' + money(x.price * rate, cur) + '</button>') + '</div>').join('') : '<p class="muted small">Nothing that fits your ship this week.</p>') + '</section>';
}
const transferCost = q => q.su * (here() == 'SU' ? 1 : E.rate(here(), env.day));
const transferText = q => q.local ? money(transferCost(q), here()) + ', at once (same system)' : money(transferCost(q), here()) + (q.capped ? ' (the cap)' : '') + ' · ' + q.days + (q.days == 1 ? ' day' : ' days') + ' · ' + q.d.toFixed(1) + ' pc';
function hangarList() {
	const me = P(), d = env.day, svc = Hg.services(env.port), list = me.hangar || [];
	if (!list.length) return '<h2>Your stored ships</h2><p class="muted small">' + (env.carrier ? 'None. A ship kept at a port is sent for from here; taking one out stows the one you came in.' : svc.storage ? 'None. Buy a ship and store yours here, or keep one here for later.' : 'None.') + '</p>';
	return '<h2>Your stored ships · ' + list.length + '</h2>' + list.map(x => {
		const h = S.hull(x.ship.model), here0 = Hg.samePlace(x.at, env.place), ok = Hg.ready(x, d), hold = Object.values(x.cargo || {}).reduce((a, b) => a + b, 0);
		let act = '';
		if (here0 && ok) act = '<button class="pt-ghost" data-act="hgswap" data-id="' + x.id + '">Fly this one</button>' + (svc.yard ? ' <button class="pt-ghost" data-act="hgsell" data-id="' + x.id + '">Sell</button>' : '');
		else if (!ok) act = '<span class="muted small">Arrives ' + (here0 ? 'here' : 'at ' + esc(x.at.name)) + ' on day ' + x.ready + '</span>';
		else if (!svc.storage) act = '<span class="muted small">No storage at this port</span>';
		else { const q = Hg.quote('ship', x, env.place, d); act = q.ok ? '<button class="pt-ghost" data-act="hgsend" data-id="' + x.id + '">Transfer here · ' + esc(transferText(q)) + '</button>' : '<span class="muted small">' + esc(q.why) + '</span>' }
		act += (h && !env.carrier && h.id != (env.hullShip || env.ship).id ? ' <button class="pt-ghost" data-act="' + (ROLE.pin == h.id ? 'unpin' : 'pin') + '" data-pin="' + h.id + '" data-from="hangar" aria-pressed="' + (ROLE.pin == h.id) + '">' + (ROLE.pin == h.id ? 'Unpin' : 'Compare') + '</button>' : '');   /* (0.9.54) */
		return '<div class="pt-claim"><div><b>' + (h ? roleMini(h.id) : '') + esc(h ? h.name : x.ship.model) + '</b><span class="muted small">' + esc((h ? h.size + ' ' + h.role : '') + ' · ' + (here0 ? 'here' : 'at ' + x.at.name) + (hold ? ' · ' + hold + ' t aboard' : '') + ' · fuel ' + Math.round((x.fuel == null ? 1 : x.fuel) * 100) + '%') + '</span></div><span>' + act + '</span></div>';
	}).join('');
}
/* ---- (0.9.96) the pilot's own fleet carrier (carriers.js; the carriers plan, Part 3): bought, named, fitted and sold back here ---- */
function carrierCard() {
	const Cr = window.RiftCarriers; if (!Cr) return '';
	const me = P(), c = Cr.of(me), o = holder(), d = env.day, sells = Cr.sellsCarriers(env.port);
	if (!c && !sells) return '';
	if (!c) {
		const q = Cr.canBuy(me, env.port, o, d), nm0 = naming['~carrier'] || '', named = Cr.nameOk(nm0);
		return '<section class="pt-card" id="crCard"><h2>Fleet carrier</h2><p class="small">A port of your own that goes where you send it: one to a pilot, never attacked, and no upkeep. It is delivered here and parks by ' + esc(env.world || 'this port') + '.</p>'
			+ '<dl><dt>Price</dt><dd>' + money(q.price, q.currency) + '</dd><dt>Hold</dt><dd>' + fmt(Cr.CARRIER.hold) + ' t</dd></dl>'
			+ '<div class="pt-form"><label>Its name<input data-name="~carrier" maxlength="' + Cr.CARRIER.nameMax + '" value="' + esc(nm0) + '" placeholder="2 to ' + Cr.CARRIER.nameMax + ' letters"></label></div>'
			+ '<div class="pt-btns"><button class="pt-primary" data-act="crbuy"' + (q.ok ? '' : ' disabled') + '>Buy</button></div>'
			+ '<p class="small">' + esc(q.ok ? (named ? 'Named ' + Cr.cleanName(nm0) + '.' : 'Name it before you buy.') : q.why) + '</p></section>';
	}
	const here0 = Cr.parkedAt(me, env.place), sq = Cr.canSell(me, env.place);
	const rows = Object.entries(Cr.CARRIER.services).map(([id, s]) => { const f = s.standard || c.services[id] != null, q = f ? null : Cr.canFit(me, id, env.place, o, d);
		return '<div class="pt-claim"><div><b>' + esc(s.name) + '</b><span class="muted small">' + esc(s.text) + '</span></div>' + (f ? '<span class="good small">' + (s.standard ? 'Standard' : 'Fitted') + '</span>' : here0 ? '<button class="pt-ghost" data-act="crfit" data-s="' + id + '"' + (q.ok ? '' : ' disabled') + '>Fit · ' + esc(money(q.price, q.currency)) + '</button>' : '<span class="muted small">Not fitted</span>') + '</div>' }).join('');
	return '<section class="pt-card" id="crCard"><h2>Your fleet carrier</h2><dl><dt>Name</dt><dd>' + esc(c.name) + '</dd><dt>Parked</dt><dd>' + esc((c.at.world ? 'by ' + c.at.world + ', ' : '') + c.at.name) + (here0 ? ' · here' : '') + '</dd><dt>Bought</dt><dd>day ' + c.bought + ' · ' + esc(money(c.paid.amount, c.paid.code)) + '</dd><dt>Hold</dt><dd>' + fmt(Cr.held(c)) + ' / ' + fmt(Cr.CARRIER.hold) + ' t</dd></dl>'
		+ (here0 ? '<h3>Its hold</h3><p class="muted small">Loaded here, from and to your ship, while it is parked by this port.</p>' + holdRows(env.ship.cargo) : '')   /* (0.9.100) */
		+ '<h3>Services</h3>' + rows
		+ '<p class="muted small">Each service is fitted once, where the carrier is parked, and costs nothing after. Each does its work aboard, docked on its deck.</p>'
		+ '<div class="pt-form"><label>Rename<input data-name="~carrier" maxlength="' + Cr.CARRIER.nameMax + '" value="' + esc(naming['~carrier'] == null ? c.name : naming['~carrier']) + '"></label></div>'
		+ '<div class="pt-btns"><button class="pt-ghost" data-act="crname">Rename</button><button class="pt-ghost" data-act="crsell"' + (sq.ok ? '' : ' disabled') + '>Sell back · ' + esc(money(sq.amount, sq.currency)) + '</button></div>'
		+ (sq.ok ? '<p class="muted small">Half its price, in the coin it was bought in. The services\' prices are not returned.</p>' : '<p class="small">' + esc(here0 ? sq.why : 'It is sold back, and its services fitted, at the port it is parked by.') + '</p>') + '</section>';
}
function shipyard() {
	const svc = Hg.services(env.port);
	if (!svc.yard && !svc.storage) return h1('Shipyard') + '<section class="pt-card pt-narrow"><p>No shipyard and no storage at a port this size: outpost stations and larger keep them.</p>' + hangarList() + '</section>';
	const list = Tr.yard(env.port, env.star, env.day), cur = list[0] ? list[0].price.currency : here();
	if (!sel.ship || !list.some(x => x.ship.id == sel.ship)) sel.ship = (list.find(x => x.ship.id != env.ship.id) || list[0] || {ship: {}}).ship.id;
	const x = list.find(y => y.ship.id == sel.ship), ti = Tr.tradeIn(env.ship, env.star, env.day);
	const rows = list.map(y => '<button class="pt-row pt-row4' + (y.ship.id == sel.ship ? ' on' : '') + '" data-ship="' + y.ship.id + '"><b>' + roleMini(y.ship.id) + esc(y.ship.name) + '</b><span>' + y.ship.size + ' ' + esc(y.ship.role) + '</span><span class="muted">' + esc(y.ship.makerName) + '</span><span class="num">' + fmt(y.price.low) + '</span></button>').join('');
	let side = '<p class="muted">' + (svc.yard ? 'Nothing for sale.' : 'No ships for sale at an outpost station: it keeps your ships and modules in storage, and sends for them.') + '</p>';
	if (x) {
		const s = x.ship, mid = (x.price.low + x.price.high) / 2, cost = mid - (ti.currency == x.price.currency ? ti.amount : 0), owned = s.id == env.ship.id, tooBig = Tr.held(P()) > s.cargo, short = n => n > 0 && !Tr.pay(P(), n, x.price.currency, env.day, true).ok;   /* (paid in SU, a port with no power of its own takes your coin) */
		side = '<span class="pt-label">' + esc(s.size + ' ' + s.role) + '</span><div class="pt-big">' + esc(s.name) + '</div><dl><dt>Yard</dt><dd>' + esc(s.makerName) + '</dd><dt>Quote</dt><dd>' + fmt(x.price.low) + ' – ' + fmt(x.price.high) + ' ' + x.price.currency + '</dd><dt>Hull / shields</dt><dd>' + fmt(s.hull) + ' / ' + fmt(s.shield) + '</dd><dt>Hold</dt><dd>' + fmt(s.cargo) + ' t</dd><dt>Jump</dt><dd>' + (s.jump ? s.jump.toFixed(1) + ' pc' : 'none') + '</dd><dt>Helm</dt><dd>' + (['L', 'XL', 'Capital'].includes(s.size) ? 'Commanded by orders' : 'Flown by hand') + '</dd></dl>'
			+ profiles(s, env.hullShip || env.ship)
			+ '<p class="small">' + (owned ? 'This is your ship.' : tooBig ? 'Your ' + Tr.held(P()) + ' t of cargo won\'t fit its hold.' : 'Trading yours in, you pay ' + fmt(Math.max(0, cost)) + ' ' + x.price.currency + (cost < 0 ? ' (you get ' + fmt(-cost) + ' back)' : '') + '; keeping yours here in storage, ' + fmt(mid) + '.') + '</p>'
			+ '<div class="pt-btns"><button class="pt-primary" data-act="buyship"' + (owned || tooBig || short(cost) ? ' disabled' : '') + '>Buy, trading yours in</button>'
			+ (svc.storage ? '<button class="pt-ghost" data-act="buystore"' + (owned || tooBig || short(mid) ? ' disabled' : '') + '>Buy, and store yours here</button>' : '') + '</div>';
	}
	return h1('Shipyard', svc.yard ? 'Showroom · ' + (svc.precursor ? 'every hull there is, and the Precursors\' own' : 'ships up to ' + svc.yard) + ' · prices in ' + cur + ', low to high quote' : 'Storage and transfers · no ships for sale here')
		+ '<div class="pt-split"><section class="pt-card pt-table" role="list"><div class="pt-thead pt-row4"><span>Ship</span><span>Class</span><span>Yard</span><span class="num">Price ' + cur + '</span></div>' + (rows || '<p class="muted small" style="padding:8px 14px">None here.</p>') + '</section><aside class="pt-card pt-side">' + side + '</aside></div>'
		+ carrierCard()
		+ '<section class="pt-card">' + hangarList() + '<p class="muted small">A stored ship keeps its fit, its modules\' health, its fuel and anything in its hold. Transfers need an empty hold: a flat ' + money(Hg.HANGAR.local * (here() == 'SU' ? 1 : E.rate(here(), env.day)), here()) + ' at once within a system; from further, a week\'s insurance premium on it (2% of its value) plus a charge by distance and size, never more than 5 weeks\' insurance on it, and a day plus a day per 5 pc.</p></section>';
}
function contacts() {
	const me = P(), o = holder(), d = env.day;
	const codes = F.majors().map(m => m.currency.code), heldCodes = Object.keys(me.wallet).filter(c => me.wallet[c] > 0.005);
	if (!heldCodes.includes(ex.from)) ex.from = heldCodes[0];
	const amt = +ex.amount || 0, q = ex.from && ex.to && ex.from != ex.to && o ? E.exchange(amt || 1, ex.from, ex.to, d, o) : null;
	const issuer = c => F.majors().find(m => m.currency.code == c);
	const opt = (c, s) => '<option value="' + c + '"' + (c == s ? ' selected' : '') + '>' + c + ' · ' + esc(issuer(c).currency.name) + '</option>';
	const bounty = o && me.bounties ? me.bounties[F.byId(o).currency.code] || 0 : 0;
	const fronts = o ? F.wars().filter(w => w.a == o || w.b == o) : [];
	return h1('Contacts', o ? 'The ' + nm(o) + '\'s authority, war office and exchange' : env.school ? env.school.text('contacts') : 'Free traders only')
		+ '<div class="pt-grid3"><div class="pt-col">' + (env.school ? env.school.desk() : '') + '<section class="pt-card"><h2>Authority</h2><dl><dt>Legal status</dt><dd>' + (bounty ? 'Wanted' : 'Clean') + '</dd><dt>Standing</dt><dd>' + (o ? R.tier(me.rep[o] || 0) + ' (' + Math.round(me.rep[o] || 0) + ')' : '—') + '</dd><dt>Bounty here</dt><dd>' + (bounty ? money(bounty, F.byId(o).currency.code) : 'none') + '</dd></dl><button class="pt-ghost" data-act="paybounty"' + (!bounty || (me.wallet[F.byId(o).currency.code] || 0) < bounty ? ' disabled' : '') + '>Pay the bounty</button></section>'
		+ '<section class="pt-card"><h2>War office</h2>' + (o ? fronts.map(w => { const en = w.a == o ? w.b : w.a; return '<div class="pt-front"><span>Front vs ' + esc(nm(en)) + '</span><span class="gold">' + w.systems.length + ' systems</span></div>' }).join('') || '<p class="muted">At peace.</p>' : '<p class="muted">None here.</p>')
		+ (o ? warAssaults(o, d) : '')
		+ (o ? '<p class="small">' + (me.commission ? 'Commissioned with the ' + esc(nm(me.commission)) + '.' : 'A commission makes your kills on contested ground count double for this power, and its enemies\' ships fight you on sight.') + '</p><button class="pt-ghost" data-act="enlist"' + (me.commission == o || rel(o) < 0 ? ' disabled' : '') + '>' + (me.commission == o ? 'Commissioned here' : 'Enlist with the ' + esc(nm(o))) + '</button>' : '') + '</section>'
		+ stewardCard()
		+ (env.school ? '<section class="pt-card"><h2>Insurance</h2><p class="small">' + esc(env.school.text('insurance')) + '</p></section>' : insurance())
		+ salvageCard()
		+ artificer()
		+ broker()
		+ merchant()
		+ '<section class="pt-card"><h2>Colonial office</h2><p class="small">' + (o ? 'Claim a system within one jump and build a port there, sponsored by the ' + esc(nm(o)) + '. ' + ((me.colonies || []).length ? 'You hold ' + me.colonies.filter(c => c.stage != 'lapsed').length + '.' : '') : env.star.rift ? 'No power files claims in the Rift: claim a system within one jump and build a port there, independent.' : env.school ? esc(env.school.text('claims')) : env.port.woken ? 'No claims are filed in the Core.' : 'No sponsor while the system is fought over.') + '</p><button class="pt-ghost" data-screen="colonies"' + (o || env.star.rift ? '' : ' disabled') + '>Open the colonial office</button></section></div>'
		+ '<section class="pt-card pt-span2"><h2>Exchange</h2>' + (o ? '<p class="muted small">Spread: 1.5% for the ' + esc(nm(o)) + '\'s own coin, 3% for an ally\'s, 5% for a neutral\'s; an enemy\'s coin is refused.</p>'
		+ '<div class="pt-form"><label>From<select data-ex="from">' + heldCodes.map(c => opt(c, ex.from)).join('') + '</select></label><label>To<select data-ex="to">' + codes.map(c => opt(c, ex.to)).join('') + '</select></label><label>Amount<input data-ex="amount" inputmode="decimal" value="' + esc(ex.amount) + '" placeholder="0"></label></div>'
		+ '<div class="pt-btns"><button class="pt-ghost" data-act="expct" data-n="0.25">25%</button><button class="pt-ghost" data-act="expct" data-n="0.5">50%</button><button class="pt-ghost" data-act="expct" data-n="1">All</button>'
		+ '<button class="pt-primary" data-act="exchange"' + (!q || !q.ok || !amt || amt > (me.wallet[ex.from] || 0) ? ' disabled' : '') + '>Change</button></div>'
		+ '<p class="small">' + (!q ? 'Pick two different currencies.' : !q.ok ? esc(q.why) : 'You receive ' + fmt(amt ? q.amount : 0, 2) + ' ' + ex.to + ' · rate ' + E.crossRate(ex.from, ex.to, d).toFixed(4) + ' · spread ' + (q.spread * 100).toFixed(1) + '%') + '</p>'
		+ '<div class="pt-wallet">' + Object.entries(me.wallet).filter(([, a]) => a > 0.005).map(([c, a]) => '<span><b>' + money(a, c) + '</b> ≈ ' + fmt(a / E.rate(c, d)) + ' SU</span>').join('') + '</div>' : '<p>' + (env.school ? esc(env.school.text('money')) : 'Free traders change money at an 8% cut when you buy or sell.') + '</p>') + '</section></div>';
}
/* (0.9.32) the war office's news of the power's assaults: those under way, and those ended this season, newest first */
function warAssaults(o, d) {
	const S0 = F.seasonOf(d), list = assaultsNow().filter(a => (a.attacker == o || a.defender == o) && a.state && (a.state.open || (a.state.res && F.seasonOf(a.state.res.day) == S0 && a.state.res.day <= d)));
	if (!list.length) return '';
	list.sort((x, y) => (y.state.open - x.state.open) || ((y.state.res ? y.state.res.day : 0) - (x.state.res ? x.state.res.day : 0)));
	const pct = h => Math.ceil(h * 100) + '%';
	return '<h2>Assaults</h2>' + list.slice(0, 6).map(a => { const st = a.state, r = st.res, us = a.attacker == o ? 0 : 1, them = a.attacker == o ? a.defender : a.attacker;
		const line = r ? (r.winner == o ? 'Won' : 'Lost') + (r.how == 'sunk' ? ' · ' + (r.sunk == o ? 'our' : 'their') + ' capital ship sunk' : ' · on hull') + ' · day ' + r.day
			: (a.attacker == o ? 'Attacking' : 'Defending') + ' · day ' + (Math.floor(d) - a.from + 1) + ' of ' + a.days + ' · hulls ' + pct(st.h[us]) + ' / ' + pct(st.h[1 - us]) + ' · orbit ' + (Math.abs(st.orbit) < 0.05 ? 'even' : ((st.orbit > 0) == (a.attacker == o) ? 'ours ' : 'theirs ') + pct(Math.abs(st.orbit)));
		return '<div class="pt-front"><span>' + esc(X.nameOf(P(), a.system, a.world) + ' (' + a.sysName + ') vs ' + nm(them)) + '<br><span class="muted small">' + esc(line) + '</span></span><span class="' + (r ? (r.winner == o ? 'good' : 'bad') : 'gold') + '">' + (r ? (r.winner == o ? 'won' : 'lost') : 'under way') + '</span></div>' }).join('');
}
/* the insurer's desk (insurance.js): your policy, and one from this port's power */
function insurance() {
	const me = P(), d = env.day, o = holder(), I = Ins.ensure(me, d), here = o && F.byId(o), wk = Ins.premium(me, env.hullShip, me.ship.fit, d);
	const quote = here ? Ins.quote(me, here.currency.code, env.hullShip, me.ship.fit, d) : 0;
	const mine = I && here && I.provider == o;
	return '<section class="pt-card"><h2>Insurance</h2>' + (I ? '<dl><dt>Insurer</dt><dd>' + esc(nm(I.provider)) + '</dd><dt>Premium</dt><dd>' + money(wk.amount, wk.code) + ' a week</dd><dt>Paid to</dt><dd>day ' + Math.floor(I.paidTo) + '</dd>' + (I.owed > 0 ? '<dt>Owed</dt><dd class="bad">' + money(I.owed, I.code) + '</dd>' : '') + '</dl>' : '<p class="bad small">Not insured: lose the ship and you start again at home in a starter ship.</p>')
		+ (O.modules(me.ship.fit).some(m => m.cb) ? '<p class="small">' + (Ca.hcOf(me) == 'on' ? 'Your contraband isn\'t covered while Hardcore is on: it\'s left out of the ship\'s value.' : 'Your contraband is covered at twice an ordinary module\'s premium.') + '</p>' : '')
		+ '<p class="muted small">2% of your ship\'s whole value a week. Lose it and you wake at the nearest port within 1,000 ly trading in the policy\'s currency (or whose exchange takes it), with the ship as it was, once anything owed is settled; if it can\'t be, at home in a starter ship.</p>'
		+ (here && !mine ? '<button class="pt-primary" data-act="insure"' + ((me.wallet[here.currency.code] || 0) < quote || (I && I.owed > 0) ? ' disabled' : '') + '>' + (I ? 'Switch to' : 'Insure with') + ' the ' + esc(nm(o)) + ': ' + money(quote, here.currency.code) + ' a week</button>' : '')
		+ (I && I.owed > 0 ? ' <button class="pt-ghost" data-act="inspay"' + ((me.wallet[I.code] || 0) <= 0 ? ' disabled' : '') + '>Pay what\'s owed</button>' : '')
		+ (I ? ' <button class="pt-ghost" data-act="inscancel">Cancel the policy</button>' : '') + '</section>';
}
/* (M6.3, docs/plan-rifthelm-core.md: "The journal") the Core's story on the Status screen: the act, what is under way and
   where, what is done and what has been learned (story.js journal). Nothing before the story begins */
function journalBlock() {
	const Y = window.RiftStory, j = Y ? Y.journal(P()) : null; if (!j) return '';
	return '<div id="journal"><h2>' + esc(Y.text('story.journal')) + ' · ' + esc(j.title) + '</h2><p class="small">' + esc(j.actName) + (j.day != null ? ' · ' + esc(Y.text('story.begun', {d: j.day})) : '') + '</p>'
		+ (j.current.map(c => '<p><b>' + esc(c.name) + '</b><br><span class="small">' + esc(c.text) + (c.place ? ' · ' + esc(c.place.name) : '') + '</span></p>').join('') || (j.wait ? '' : '<p class="muted">' + esc(Y.text('story.none')) + '</p>')) + (j.wait ? '<p class="muted">' + esc(j.wait) + '</p>' : '')
		+ (env.storyPlot ? j.current.filter((c, i, l) => c.place && l.findIndex(x => x.place && x.place.star == c.place.star) == i).map(c => '<button class="pt-ghost" data-act="storyplot" data-id="' + esc(c.id) + '">' + esc(Y.text('story.plot', {place: c.place.name})) + '</button>').join(' ') : '')
		+ (j.learned.length ? '<h3>' + esc(Y.text('story.learned')) + '</h3>' + j.learned.map(l => '<p class="small">' + esc(l) + '</p>').join('') : '')
		+ (j.done.length ? '<p class="muted small">' + esc(Y.text('story.done')) + ': ' + esc(j.done.join(' · ')) + '</p>' : '') + '</div>';
}
/* (M6.3: "The voice: the Steward"; Act I, echoes.js) the story's contacts: the Steward at a Precursor anchorage, silent until a
   lodestone is aboard; the Marshals' desk at the Maw's; the harbour office where the Riftborn have crossed */
let SETASK = null;   /* (ending.js) the way of setting the Lock asked for, and not yet said yes to */
function stewardCard() {
	const Y = window.RiftStory, A = window.RiftEchoes; if (!Y || !A || env.carrier) return '';
	const p = (l, c) => l.map(x => '<p' + (c ? ' class="' + c + '"' : '') + '>' + esc(x) + '</p>').join(''), btn = (act, key, f, c) => '<button class="' + (c || 'pt-primary') + '" data-act="' + act + '">' + esc(Y.text(key, f)) + '</button> ', card = (id, key, h) => '<section class="pt-card" id="' + id + '"><h2>' + esc(Y.text(key)) + '</h2>' + h + '</section>';
	const s = A.steward(P(), env.port), m = A.marshals(P(), env.port), h = env.wingGuest ? {} : A.harbour(P(), env.star.id, env.port);
	if (s.present) { const B = window.RiftVaults, Td = window.RiftTide, Ed = window.RiftEnding, ways = Ed && !env.wingGuest ? Ed.options(P()) : [], said = Ed ? Ed.said(P(), env.day) : Td ? Td.said(P(), env.day) : B ? B.said(P()) : A.said(P()), ops = B && !env.wingGuest ? B.options(P(), env.day) : [];   /* (Act II: whom to tell of the bearing: vaults.js) */
		return card('steward', 'story.steward', p([Y.text(Ed && Ed.quiet(P()) ? 'story.steward.quiet' : s.busy ? 'story.steward.busy' : s.line)], 'small') + p(said.now) + (s.canHear ? btn('steward', 'story.steward.hear') : '') + (s.read ? btn('stewardread', 'story.steward.read', {n: s.lodestones}) : '') + (s.seeks ? btn('storywhere', 'story.steward.where', null, 'pt-ghost') : '')
			+ (ops.length ? '<h3>' + esc(Y.text('story.patron.head')) + '</h3>' + ops.map(o => '<div class="pt-claim"><div><b>' + esc(o.name.replace(/^./, c => c.toUpperCase())) + '</b><p class="small">' + esc(o.text) + '</p></div><button class="pt-ghost" data-act="storytell" data-who="' + esc(o.id) + '">' + esc(o.kind == 'nobody' ? Y.text('story.patron.tell.nobody') : Y.text('story.patron.tell', {who: o.name})) + '</button></div>').join('') : '')
			+ (ways.length ? '<h3>' + esc(Y.text('story.set.head')) + '</h3>' + ways.map(o => '<div class="pt-claim"><div><b>' + esc(o.name) + '</b><p class="small">' + esc(o.text) + '</p>' + (SETASK == o.id ? '<p class="gold">' + esc(Y.text('story.set.sure', {way: o.name})) + '</p>' : '') + '</div>' + (SETASK == o.id ? '<div><button class="pt-primary" data-act="storyset" data-who="' + esc(o.id) + '">' + esc(Y.text('story.set.yes')) + '</button> <button style="margin-top:8px" class="pt-ghost" data-act="storysetno">' + esc(Y.text('story.set.no')) + '</button></div>' : '<button class="pt-ghost" data-act="storysetask" data-who="' + esc(o.id) + '">' + esc(Y.text('story.set.ask', {way: o.name})) + '</button>') + '</div>').join('') + '<p><b>' + esc(Y.text('story.set.leave')) + '</b><br><span class="small">' + esc(Y.text('story.set.leave.do')) + '</span></p>' : '')   /* (the ending: ending.js) */
			+ (said.before.length ? '<details class="small"><summary>' + esc(Y.text('story.steward.earlier')) + '</summary>' + p(said.before) + '</details>' : '')) }
	if (m.present) return card('marshals', 'story.marshals', m.asked ? p(['story.say.marshals.1', 'story.say.marshals.2'].map(k => Y.text(k))) + btn('storywhere', 'story.marshals.where', null, 'pt-ghost') : p([Y.text('story.marshals.hail')], 'small') + btn('storymarshals', 'story.marshals.ask'));
	return h.present ? card('harbour', 'story.harbour', p([Y.text(h.line)].concat(h.warn && lockedHere() ? [Y.text('story.harbour.mute')] : [])) + (h.warn ? btn('storywarn', 'story.harbour.warn') : '')) : '';
}
function status() {
	const me = P(), d = env.day;
	const reps = env.school ? [] : F.majors().filter(m => (me.rep[m.id] || 0) != 0 || m.id == me.origin).sort((a, b) => (me.rep[b.id] || 0) - (me.rep[a.id] || 0)).slice(0, 14);
	return h1('Commander & ship') + '<div class="pt-split"><section class="pt-card pt-side pt-wide"><h2>Commander</h2><dl><dt>Origin</dt><dd>' + esc(env.school ? env.school.text('origin') : nm(me.origin) + ' · ' + me.species) + '</dd><dt>Worth</dt><dd>' + fmt(Tr.worth(me, d)) + ' SU</dd><dt>Lawful</dt><dd>' + me.lawful + '</dd><dt>Commission</dt><dd>' + (me.commission ? esc(nm(me.commission)) : 'none') + '</dd>' + (me.license && window.RiftPrologueView ? window.RiftPrologueView.licensed(me.license) : '') + '</dl>'
		+ '<h2>Wallet</h2><div class="pt-wallet">' + Object.entries(me.wallet).filter(([, a]) => a > 0.005).map(([c, a]) => '<span><b>' + money(a, c) + '</b> ≈ ' + fmt(a / E.rate(c, d)) + ' SU</span>').join('') + '</div>'
		+ '<h2>Hold · ' + Tr.held(me) + ' / ' + env.ship.cargo + ' t</h2><div class="pt-chips">' + ((Object.entries(me.cargo).map(([g, n]) => '<span>' + n + ' t ' + g + '</span>').join('') + (Dg() ? Dg().mine(me).filter(m => m.aboard && !m.delivered).map(m => '<span class="gold">' + m.aboard + ' t ' + Dg().thing(m, m.aboard) + ' (mission)</span>').join('') : '') + (window.RiftSalvage && window.RiftSalvage.pods(me).length ? '<span class="gold">' + window.RiftSalvage.pods(me).length + ' t escape pods</span>' : '')) || '<span class="muted">empty</span>') + '</div>'
		+ '<h2>Ship</h2>' + fittedBlock() + '<dl><dt>Hull</dt><dd>' + esc(env.ship.name + ' ' + env.ship.size + ' ' + env.ship.role) + '</dd><dt>Jump</dt><dd>' + (env.ship.jump ? env.ship.jump + ' pc' : 'none') + '</dd><dt>Fuel</dt><dd>' + cellsTxt() + '</dd><dt>Hull</dt><dd>' + Math.round(hull() * 100) + '%</dd><dt>Modules down</dt><dd>' + M.alerts(env.fit).length + '</dd></dl>'
		+ (Object.keys(me.refinery || {}).length ? '<h2>Refinery bins</h2>' + Object.entries(me.refinery).map(([g, t]) => '<div class="pt-claim"><span>' + g + ' · ' + t.toFixed(2) + ' t</span><button class="pt-ghost" data-act="purge" data-g="' + g + '">Empty the bin</button></div>').join('') : '')
		+ journalBlock()
		+ '<h2>' + (env.school ? esc(env.school.text('jobs')) : 'War missions') + '</h2>' + ((me.missions || []).map(m => '<p><b>' + esc(m.text) + '</b><br><span class="small">' + esc(En.need(m)) + ' · due day ' + m.due + ' · ' + money(m.reward, m.currency) + '</span></p>').join('') || '<p class="muted">None. Take contracts at a bulletin board.</p>') + blueprintBlock() + (rumourList() ? '<h2>Rumours</h2>' + rumourList() : '') + '</section>'
		+ '<section class="pt-card pt-table"><h2>Reputation</h2>' + reps.map(m => { const v = Math.round(me.rep[m.id] || 0), t = R.tier(v); return '<div class="pt-rep"><span>' + Fl.img(m, 14) + esc(m.name.replace(/^The /, '')) + '</span><span class="num">' + (v > 0 ? '+' : '') + v + '</span><span class="' + (v >= 100 ? 'good' : v < -100 ? 'bad' : 'muted') + '">' + t + '</span></div>' }).join('') + (env.school ? '<p class="muted small" style="padding:8px 14px">' + esc(env.school.text('rep')) + '</p>' : '') + '</section></div>';
}

/* ---------- actions ---------- */
function click(e) {
	/* (0.4.5) a marker on the ship plan picks its slot */
	/* (0.9.94: named apart from the colonial office's `pick`, which it hid here: "Start building" failed on every click) */
	const slotPick = e.target.closest && e.target.closest('[data-ofpick]');
	if (slotPick) { const [cat, id] = slotPick.dataset.ofpick.split(':'); ofTab = cat; ofSlot = cat == 'core' ? {cat, key: id} : {cat, i: +id}; env.cue('tick'); render(); return }
	const t = e.target.closest('button'); if (!t || t.disabled) return;
	if (env.school && t.dataset.act && !env.school.may(t.dataset.act)) return;
	if (t.dataset.ofview) { ofView = t.dataset.ofview; render(); const b = root.querySelector('[data-ofview="' + ofView + '"]'); if (b) b.focus(); return }
	if (t.dataset.act == 'menu') { if (env.onMenu) env.onMenu(); return }
	if (t.dataset.screen) { screen = t.dataset.screen; if (screen != 'shipyard') ROLE.pin = null; env.cue('tick'); if (screen == 'launch') {} render(); focusScreen(); return }
	if (t.dataset.good) { sel.good = t.dataset.good; render(); const b = root.querySelector('[data-good="' + sel.good + '"]'); if (b) b.focus(); return }
	if (t.dataset.oftab) { ofTab = t.dataset.oftab; ofSlot = null; render(); const b = root.querySelector('[data-oftab="' + ofTab + '"]'); if (b) b.focus(); return }
	if (t.dataset.ofslot != null) { const v = t.dataset.ofslot; ofSlot = ofTab == 'core' ? {cat: 'core', key: v} : {cat: ofTab, i: +v}; render(); const b = root.querySelector('[data-ofslot="' + v + '"]'); if (b) b.focus(); return }
	if (t.dataset.col) { colSel = t.dataset.col; render(); const b = root.querySelector('[data-col="' + colSel + '"]'); if (b) b.focus(); return }
	if (t.dataset.paint != null && t.classList.contains('pt-prow')) { PAINT.sel = t.dataset.paint || null; env.cue('tick'); render(); const b = root.querySelector('.pt-prow[data-paint="' + (PAINT.sel || '') + '"]'); if (b) b.focus(); return }
	if (t.dataset.ytab) { const y = yardPrefs(); y.tab = t.dataset.ytab; if (env.savePrefs) env.savePrefs(); render(); const b = root.querySelector('[data-ytab="' + y.tab + '"]'); if (b) b.focus(); return }   /* (0.9.53) */
	if (t.dataset.act == 'sizereset') { if (SV.reset) SV.reset(); return }
	if (t.dataset.act == 'pin' || t.dataset.act == 'unpin') { ROLE.pin = t.dataset.act == 'pin' ? t.dataset.pin : null; const at = t.dataset.act == 'pin' && t.dataset.from == 'hangar' ? '[data-from="hangar"][data-pin="' + ROLE.pin + '"]' : null; render(); const b = root.querySelector(at || '[data-act="unpin"], [data-act="pin"]'); if (b) b.focus(); return }   /* (0.9.54) */
	if (t.dataset.yscale) { const y = yardPrefs(); y.scale = t.dataset.yscale; if (env.savePrefs) env.savePrefs(); render(); const b = root.querySelector('[data-yscale="' + y.scale + '"]'); if (b) b.focus(); return }
	if (t.dataset.ship) { sel.ship = t.dataset.ship; render(); const b = root.querySelector('[data-ship="' + sel.ship + '"]'); if (b) b.focus(); return }
	const me = P(), act = t.dataset.act, d = env.day;
	if (act == 'launch') { const l = env.onLaunch; close(); l(); return }
	if (act == 'tankfuel') { if (env.tankFromHold && env.tankFromHold()) render(); return }   /* (0.9.1) */
	if (act == 'refuel') { const c = Tr.refuelCost(env.ship, env.fuel(), mkt), r = Tr.pay(me, c, here(), d); if (r.ok) { env.setFuel(1); env.say('Refuelled: ' + money(r.amount, r.code)); env.cue('clearance') } else env.say('Not enough ' + r.code + ' to refuel') }
	if (lockedHere() && act && !['refuel', 'launch', 'purge', 'storyplot', 'storywarn', 'findplot'].includes(act)) { env.say('Untranslated: you can\'t make yourself understood here. Fit a linguistic decoder for the ' + O.langName(O.langOf(holder())) + '.'); env.cue('refused'); return }
	if (act == 'repair') { const c = Tr.repairCost(env.ship, env.fit, mkt, d, hull()), r = Tr.pay(me, c, here(), d); if (r.ok) { M.repair(env.fit); me.combat = Object.assign(me.combat || {}, {hull: 1}); env.say('Repaired: ' + money(r.amount, r.code)); env.cue('clearance') } else env.say('Not enough ' + r.code + ' to repair') }
	if (act == 'buy') { const n = t.dataset.n == 'max' ? Tr.canBuy(me, env.ship, mkt, sel.good, d) : 1, r = Tr.buy(me, env.ship, mkt, sel.good, n, d); if (r.ok) { env.say('Bought ' + r.qty + ' t ' + sel.good + ' for ' + money(r.paid.amount, r.paid.code)); env.cue('tick') } }
	if (act == 'sell') { const n = t.dataset.n == 'all' ? Tr.canSell(me, mkt, sel.good) : 1, r = Tr.sell(me, mkt, sel.good, n, d); if (r.ok) { env.say('Sold ' + r.qty + ' t ' + sel.good + ' for ' + money(r.got.amount, r.got.code) + (Math.abs(r.profit) > 0.5 ? ' (' + (r.profit > 0 ? '+' : '') + fmt(r.profit) + ' SU)' : '')); env.cue('tick') } }
	if (act == 'paintbuy') { const r = Pa.buy(me, PAINT.sel, env.hullShip, holder(), here(), d); if (r.ok) { env.say('Painted in ' + Pa.byId(PAINT.sel).name + ': paid ' + money(r.amount, r.currency)); env.cue('clearance') } else env.say(r.why); render(); return }
	if (act == 'paintwear') { if (Pa.wear(me, PAINT.sel)) { env.say(PAINT.sel ? 'Wearing ' + Pa.byId(PAINT.sel).name : 'Back in your own colours'); env.cue('clearance') } render(); return }
	if (act == 'buyship') { const extra = O.extra(env.hullShip, me.ship.fit), fit0 = me.ship.fit && JSON.parse(JSON.stringify(me.ship.fit)), r = Tr.buyShip(me, env.ship.id, sel.ship, env.star, d, env.port); if (r.ok) { if (extra > 0) Tr.receive(me, extra * 0.8 * rateHere(), here(), d); const kc = keepContraband(fit0); env.onShip(sel.ship); env.say('Bought a ' + env.ship.name + ': paid ' + fmt(Math.max(0, r.cost)) + ' ' + r.currency + kc); env.cue('docked') } else env.say(r.why == 'hold' ? 'Your cargo won\'t fit its hold' : 'Not enough ' + (r.code || '') + ' for that ship') }
	/* (0.3.8) buying and keeping the old ship here; flying a stored one; selling one; sending for one */
	if (act == 'buystore') {
		const x = Tr.yard(env.port, env.star, d).find(y => y.ship.id == sel.ship); if (!x) return;
		const mid = (x.price.low + x.price.high) / 2;
		if (Tr.held(me) > x.ship.cargo) { env.say('Your cargo won\'t fit its hold'); env.cue('refused'); return }
		const p = Tr.pay(me, mid, x.price.currency, d); if (!p.ok) { env.say('Not enough ' + p.code); env.cue('refused'); return }
		const old = S.hull(me.ship.model), st = Hg.storeShip(me, env.state(), env.place, d); if (!st.ok) { Tr.receive(me, mid, x.price.currency, d); env.say(st.why); env.cue('refused'); return }
		st.item.cargo = {}; st.item.cost = {};   /* (the cargo comes with you to the new ship) */
		me.ship = {model: x.ship.id, build: me.ship.build, sensors: me.ship.sensors}; env.onShip(x.ship.id);
		env.say('Bought a ' + x.ship.name + ' for ' + money(mid, x.price.currency) + '. Your ' + (old ? old.name : 'ship') + ' is stored here.'); env.cue('clearance'); return;
	}
	if (act == 'hgswap') { const r = Hg.swap(me, t.dataset.id, env.state(), env.place, d); if (!r.ok) { env.say(r.why); env.cue('refused'); return } env.onSwap(r); env.say('You take out your ' + (S.hull(me.ship.model) || {name: 'ship'}).name + '; the ' + ((S.hull(r.stored.ship.model) || {}).name || 'other') + ' is stored here'); env.cue('clearance'); return }
	/* (0.9.100) its hold, at the port it is parked by */
	if (act == 'crload' || act == 'crunload' || act == 'crloadall') { if (window.RiftCarriers.parkedAt(me, env.place)) deckClick(e); return }
	/* (0.9.96) the pilot's own fleet carrier */
	if (act == 'crbuy' || act == 'crname' || act == 'crfit' || act == 'crsell') {
		const Cr = window.RiftCarriers, nm0 = naming['~carrier'];
		const r = act == 'crbuy' ? Cr.buy(me, {port: env.port, owner: holder(), star: env.star, place: env.place, world: env.world || null}, nm0 || '', d)
			: act == 'crname' ? Cr.rename(me, nm0 == null ? Cr.of(me).name : nm0) : act == 'crfit' ? Cr.fit(me, t.dataset.s, env.place, holder(), d) : Cr.sell(me, env.place);
		if (r.ok) { delete naming['~carrier']; env.cue(act == 'crname' ? 'tick' : 'docked') }
		env.say(!r.ok ? r.why : act == 'crbuy' ? r.carrier.name + ' is yours: ' + money(r.price, r.currency) + '. It is parked by ' + (r.carrier.at.world || r.carrier.at.name) + '.' : act == 'crname' ? 'Renamed: ' + r.carrier.name + '.' : act == 'crfit' ? r.service.name + ' fitted to ' + Cr.of(me).name + ': ' + money(r.price, r.currency) + '.' : r.name + ' sold back: ' + money(r.amount, r.currency) + '.');
		render(); return;
	}
	if (act == 'hgsell') {
		const x = (me.hangar || []).find(y => y.id == t.dataset.id), h = x && S.hull(x.ship.model); if (!h) return;
		const ti = Tr.tradeIn(h, env.star, d), extra = x.ship.fit ? O.extra(h, x.ship.fit) * 0.8 * (ti.currency == 'SU' ? 1 : E.rate(ti.currency, d)) : 0, fit0 = x.ship.fit && JSON.parse(JSON.stringify(x.ship.fit)), r = Hg.sellShip(me, x.id, env.place, d);
		if (!r.ok) { env.say(r.why); env.cue('refused'); return }
		Tr.receive(me, ti.amount + extra, ti.currency, d); env.say('Sold your stored ' + h.name + ' for ' + money(ti.amount + extra, ti.currency) + keepContraband(fit0)); env.cue('docked');
	}
	if (act == 'hgsend') {
		const x = (me.hangar || []).find(y => y.id == t.dataset.id), q = x ? Hg.quote('ship', x, env.place, d) : {ok: false, why: 'No such ship.'};
		if (!q.ok) { env.say(q.why); env.cue('refused'); return }
		const p = Tr.pay(me, transferCost(q), here(), d); if (!p.ok) { env.say('Not enough ' + p.code + ' for the transfer'); env.cue('refused'); return }
		Hg.transfer('ship', x, env.place, d); env.say('Transfer ordered: your ' + (S.hull(x.ship.model) || {name: 'ship'}).name + (q.local ? ' is here now' : ' arrives on day ' + x.ready) + ' (' + money(p.amount, p.code) + ')'); env.cue('clearance');
	}
	if (act == 'restock') { const c = restockCost(), r = Tr.pay(me, c.cost, here(), d); if (r.ok) { me.combat = C.refill(env.ship, me.combat); env.say('Restocked: ' + fmt(c.tons, 1) + ' t of munitions for ' + money(r.amount, r.code)); env.cue('clearance') } else env.say('Not enough ' + r.code + ' to restock') }
	if (act == 'accept') { const m = offersHere(me, d).find(x => x.id == t.dataset.m), r = m ? En.accept(me, m, d) : {ok: false, why: 'That contract has gone.'}; env.say(r.ok ? 'Mission accepted: ' + m.text + ' (due day ' + r.mission.due + ')' : r.why); env.cue(r.ok ? 'clearance' : 'refused') }
	if (act == 'accepts') { const m = Ct.offers(me, env.star, env.port, d).find(x => x.id == t.dataset.m), r = m ? Ct.accept(me, m, d) : {ok: false, why: 'That contract has gone.'}; env.say(r.ok ? 'Contract accepted: ' + m.text + ' (due day ' + r.mission.due + ')' : r.why); env.cue(r.ok ? 'clearance' : 'refused') }
	if (act == 'acceptx') { const m = X.offers(me, env.star, env.port, d).find(x => x.id == t.dataset.m), r = m ? X.accept(me, m, d) : {ok: false, why: 'That contract has gone.'}; env.say(r.ok ? 'Contract accepted: ' + m.text + ' (due day ' + r.mission.due + ')' : r.why); env.cue(r.ok ? 'clearance' : 'refused') }
	if (act == 'acceptw') { const m = Wo.offers(me, env.star, env.port, d).find(x => x.id == t.dataset.m), r = m ? Wo.accept(me, m, d) : {ok: false, why: 'That contract has gone.'}; env.say(r.ok ? 'Mission accepted: ' + m.text + ' (due day ' + r.mission.due + ')' : r.why); env.cue(r.ok ? 'clearance' : 'refused') }
	if (act == 'acceptd') { const m = distressOffers().find(x => x.id == t.dataset.m), r = m ? Dg().accept(me, m, d, env.ship.cargo) : {ok: false, why: 'That call has gone.'}; env.say(r.ok ? 'Mission accepted: ' + m.text + ' (' + m.systemName + ', back by day ' + r.mission.due + ')' : r.why); env.cue(r.ok ? 'clearance' : 'refused') }
	if (act == 'acceptr') { const m = recoveryOffers().find(x => x.id == t.dataset.m), r = m ? Rc().accept(me, m, d) : {ok: false, why: 'That contract has gone.'}; env.say(r.ok ? 'Mission accepted: ' + m.text + ' (' + m.systemName + ', due day ' + r.mission.due + '). Its wreck is on your charts' : r.why); env.cue(r.ok ? 'clearance' : 'refused') }
	if (act == 'rumour') {
		const o = rumourOffers().find(x => x.id == t.dataset.k), r = Yd().buy(me, o, d, su => { const p = Tr.pay(me, su * rateHere(), here(), d); return p.ok ? p : {ok: false, why: 'Not enough ' + p.code} });
		env.say(r.ok ? 'The word is: a ship graveyard at ' + r.star.name + '. Carto & lounges plots the route.' : r.why); env.cue(r.ok ? 'chart' : 'refused');
	}
	if (act == 'noticeplot') { const x = Wk().notices(env.star, d).find(q => q.star.id == t.dataset.k); env.cue(x && env.plotTo(x.star) ? 'tick' : 'refused') }
	if (act == 'wreckdeal') {
		const o = holder(), r = Wk().deal(me, +t.dataset.i, t.dataset.k, env.port, o, d, su => Tr.receive(me, su * Crr.rewardK(me) * rateHere(), here(), d));
		env.say(!r.ok ? r.why : r.act == 'return' ? 'The ' + nm(o) + ' thank you for the recorder: your standing rises.' + (r.it.war ? ' What it shows helps them on the front.' : '') : r.act == 'black' ? 'Sold, no questions. The ' + nm(r.it.f) + ' will hear of it.' : r.act == 'core' ? 'The cartographer bought the charts.' : 'The cartographer bought the old recorder.'); env.cue(r.ok ? 'docked' : 'refused');
	}
	if (act == 'poddeal') {
		const o = holder(), r = window.RiftSalvage.podDeal(me, +t.dataset.i, t.dataset.k, env.port, o, d, su => Tr.receive(me, su * Crr.rewardK(me) * rateHere(), here(), d));
		env.say(!r.ok ? r.why : r.act == 'warrant' ? 'The ' + nm(o) + ' take ' + r.p.n + ' in, and pay the warrant.' : r.act == 'late' ? r.p.n + ' is ashore at last. ' + (r.p.f ? 'The ' + nm(r.p.f) + ' had given them up, and think less of you.' : 'Nobody pays: it took too long.') : r.p.n + ' is safe ashore.' + (r.p.f ? ' The ' + nm(r.p.f) + ' thank you: your standing rises.' : '')); env.cue(r.ok ? 'docked' : 'refused');
	}
	if (act == 'ownplot') { const o = window.RiftSalvage.owns(me).find(q => q.id == t.dataset.k), x = o && G.inRealm(o.star.startsWith('R:') ? 'rift' : 'normal', () => T.starAt(o.star, o.at)); env.cue(x && env.plotTo(x) ? 'tick' : 'refused') }
	if (act == 'findplot') { const x = Af.star(t.dataset.k); env.cue(x && env.plotTo(x) ? 'tick' : 'refused') }
	if (act == 'rumourplot') { const x = Yd().rumours(me, d, env.warEvents()).find(q => q.id == t.dataset.k); env.cue(x && env.plotTo(x.star) ? 'tick' : 'refused') }
	if (act == 'corepack') {
		const Kc = window.RiftCore, id = t.dataset.k; if (!Kc || !Kc.sells(env.star, env.port) || !Kc.offers(me, env.star, env.port, d, env.coreTarget).some(o => o.id == id && !o.owned)) return;
		const p = Tr.pay(me, Kc.CORE.pack.price * rateHere(), here(), d); if (!p.ok) { env.say('Not enough ' + p.code + ' for the charts'); env.cue('refused'); return }
		const r = Kc.buy(me, id, d); env.say(r.ok ? 'Charts of the Core bought: ' + r.name + ' · ' + money(p.amount, p.code) : r.why); env.cue(r.ok ? 'docked' : 'refused');
	}
	if (act == 'selldata') { const o = holder(), r = X.sell(me, o, o ? here() : 'SU', d); env.say(r.ok ? 'Sold ' + r.items + ' charts and surveys for ' + money(r.amount, r.code) : r.why); env.cue(r.ok ? 'docked' : 'refused') }
	/* (Part 7) names of one's own: Keep (an empty box gives the default back), and Random (a name already checked, into the box) */
	if (act == 'nameset') { const k = t.dataset.k, r = RiftNaming.set(me, k, naming[k] != null ? naming[k] : (t.parentNode.querySelector('input') || {}).value || ''); env.say(r.ok ? (r.name ? NT('Named: {name}. The name goes in the charts.', {name: r.name}) : NT('The default name is back.')) : nameWhy(r)); env.cue(r.ok ? 'clearance' : 'refused'); if (r.ok) delete naming[k] }
	if (act == 'namernd') { const k = t.dataset.k, n = RiftNaming.random(me, k, Date.now()); if (n) naming[k] = n; env.cue(n ? 'tick' : 'refused') }
	if (act == 'rename') { const k = t.dataset.k, ck = window.RiftNaming && naming[k] ? RiftNaming.check(me, naming[k], k) : {ok: true}, r = ck.ok ? X.rename(me, k, naming[k] || '') : ck; if (r.ok && window.RiftNaming) RiftNaming.apply(me); env.say(r.ok ? NT('Named: {name}. The name goes in the charts.', {name: r.name}) : nameWhy(r)); env.cue(r.ok ? 'clearance' : 'refused'); if (r.ok) delete naming[k] }
	if (act == 'claim' && env.wingGuest) { env.say('In a wing the galaxy is the host\'s: a colony is claimed in your own galaxy, once you leave the wing.'); env.cue('refused'); return }   /* (0.6.4) */
	if (act == 'claim') { const st = Co.candidates(me, {star: env.star, owner: holder()}, d, env.ship.jump || 0, 10).find(x => x.id == colSel), r = st ? Co.claim(me, {star: env.star, owner: holder()}, st, t.dataset.k, d, env.ship.jump || 0, false, t.dataset.w || undefined) : {ok: false, why: 'Pick a system.'}; env.say(r.ok ? 'Claim filed on ' + st.name + ': fly there by day ' + r.colony.beaconBy + ' and press N near ' + r.colony.world + ' to drop the beacon.' : r.why); env.cue(r.ok ? 'docked' : 'refused') }
	if (act && act.startsWith('of')) { outfitAct(act, t, me, d); }
	if (act == 'modup') {
		const r = At.upgrade(me, t.dataset.key, artAt(), {port: env.port, hull: env.hullShip, place: env.place, day: d, pay: fee => Tr.pay(me, fee * rateHere(), here(), d)});
		if (r.ok) env.onRefit();
		env.say(r.ok ? 'Upgraded: ' + gname(r.module) + ' for ' + money(r.paid.amount, r.paid.code) : r.why); env.cue(r.ok ? 'docked' : 'refused'); render();
		/* (the focus stays with that module: its next step, or where it is listed now) */
		const x = r.ok ? At.upgradable(me, env.place, d).find(q => q.fitted == r.fitted && gname(q.m) == gname(r.module)) : {key: t.dataset.key}, b = x && root.querySelector('[data-act="modup"][data-key="' + x.key + '"]:not([disabled])');
		if (b) b.focus(); return;
	}
	if (act == 'bpbuild') {
		const size = +t.dataset.size || 0, keep = !!t.dataset.keep, old = env.hullShip.name;
		const r = At.make(me, +t.dataset.j, artAt(), {port: env.port, hull: env.hullShip, held: Tr.held(me), place: env.place, day: d, size, keep, state: keep ? env.state() : null, pay: fee => Tr.pay(me, fee * rateHere(), here(), d)});
		if (r.ok && r.stored) { env.onShip(r.hull); env.say('The artificer built the ' + env.ship.name + ', a Precursor hull. Your ' + old + ' is stored here.'); env.cue('docked'); return }
		if (r.ok && r.hull) {
			/* a Precursor hull: your ship (and what's fitted beyond stock) goes in part-exchange */
			const ti = Tr.tradeIn(env.hullShip, env.star, d), extra = O.extra(env.hullShip, me.ship.fit), fit0 = me.ship.fit && JSON.parse(JSON.stringify(me.ship.fit));
			Tr.receive(me, ti.amount, ti.currency, d); if (extra > 0) Tr.receive(me, extra * 0.8 * rateHere(), here(), d);
			me.ship.model = r.hull; env.onShip(r.hull); const kc = keepContraband(fit0); if (kc) env.say(kc.slice(2));
			env.say('The artificer built the ' + env.ship.name + ', a Precursor hull: your old ship went in part-exchange (' + fmt(ti.amount) + ' ' + ti.currency + ').'); env.cue('docked');
		} else { env.say(r.ok ? 'The artificer made the ' + r.name + ': it\'s in storage, ' + (size && size != O.layout(env.hullShip).coreSize ? 'to fit at the outfitter once you fly the ship it is for.' : 'ready to fit at the outfitter.') : r.why); env.cue(r.ok ? 'docked' : 'refused') }
	}
	/* (L4.3) the Finds */
	if (act && act.startsWith('art')) {
		const Ar = window.RiftArtifacts, i = +t.dataset.i, a = (me.artifacts || [])[i];
		if (!a || !Ar) { env.say('That find has gone.'); env.cue('refused'); return }
		const nm = Ar.nameOf(a), drop = () => me.artifacts.splice(i, 1);
		if (act == 'artsell' && (a.k == 'relic' || a.k == 'lodestone')) { Tr.receive(me, a.v * rateHere(), here(), d); drop(); env.say('The broker bought ' + nm + ' for ' + money(a.v * rateHere(), here()) + '.'); env.cue('docked') }
		if (act == 'artstudy' && a.k == 'device') { me.study = (me.study || 0) + 1; drop(); env.say('The broker studied ' + nm + ': the artificer\'s next making costs a quarter less.'); env.cue('clearance') }
		if (act == 'artrecycle' && a.k == 'device') {
			const g = Ar.recycled(), tons = Object.values(g).reduce((x, y) => x + y, 0);
			if (Tr.free(me, env.ship) < tons) { env.say('No room in the hold: recycling it gives ' + tons + ' t.'); env.cue('refused'); return }
			for (const [k, v] of Object.entries(g)) me.cargo[k] = (me.cargo[k] || 0) + v;
			drop(); env.say('Recycled ' + nm + ': ' + Object.entries(g).map(([k, v]) => v + ' t of ' + k).join(' and ') + ' in your hold.'); env.cue('tick');
		}
		if (act == 'artreturn' && a.k == 'inscription' && a.h && env.port && env.port.owner == a.h) { R.act(me, 'returnFind', a.h); drop(); env.say('You returned ' + nm + ' to ' + F.byId(a.h).name.replace(/^The /, '') + ': its people remember. Your standing with them rises.'); env.cue('docked') }
	}
	if (env.school) env.school.act(act);
	if (act == 'purge') { delete (me.refinery || {})[t.dataset.g]; env.say('Emptied the ' + t.dataset.g + ' bin'); env.cue('tick') }
	if (act == 'claimi' && env.wingGuest) { env.say('In a wing the galaxy is the host\'s: a colony is claimed in your own galaxy, once you leave the wing.'); env.cue('refused'); return }   /* (0.6.4) */
	if (act == 'claimi') { const st = Co.candidates(me, {star: env.star, owner: holder()}, d, env.ship.jump || 0, 10).find(x => x.id == colSel), r = st ? Co.claim(me, {star: env.star, owner: holder()}, st, t.dataset.k, d, env.ship.jump || 0, true, t.dataset.w || undefined) : {ok: false, why: 'Pick a system.'}; env.say(r.ok ? 'Independent claim filed on ' + st.name + ' (scrip ' + r.colony.scrip + '): drop the beacon by day ' + r.colony.beaconBy + ' near ' + r.colony.world + '.' : r.why); env.cue(r.ok ? 'docked' : 'refused') }
	if (act == 'rent') { const c = (me.colonies || []).find(x => x.id == t.dataset.c), r = c ? Co.rent(me, c, t.dataset.m, d, here()) : {ok: false, why: 'No such colony.'}; env.say(r.ok ? r.carrier.name + ' will park at ' + c.star.name + ' until day ' + r.carrier.until : r.why); env.cue(r.ok ? 'clearance' : 'refused') }
	if (act == 'haul') { const c = (me.colonies || []).find(x => x.id == t.dataset.c), r = c ? Co.postHaul(me, {star: env.star, owner: holder()}, mkt, c, t.dataset.g, +t.dataset.n, d, t.dataset.j) : {ok: false, why: 'No such colony.'}; env.say(r.ok ? 'Haulage contracted: ' + r.quote.tons + ' t ' + r.quote.good + ' by ' + r.quote.ship + ', ' + r.quote.days + (r.quote.days == 1 ? ' day' : ' days') : r.why); env.cue(r.ok ? 'clearance' : 'refused') }
	if (act == 'withdry') { const c = (me.colonies || []).find(x => x.id == t.dataset.c), r = Co.withDrydock(c); env.say(r.ok ? 'A drydock added to the order at ' + c.star.name + ': ' + fmt(Object.values(r.goods).reduce((a, b) => a + b, 0)) + ' t more, built with the port' : r.why); env.cue(r.ok ? 'clearance' : 'refused') }
	if (act == 'relicshow' || act == 'relicback') { const c = (me.colonies || []).find(x => x.id == t.dataset.c && x.id == env.star.id), r = !c ? {ok: false, why: 'No such colony.'} : act == 'relicshow' ? Co.showRelic(me, c, +t.dataset.i) : Co.takeRelic(me, c); env.say(r.ok ? window.RiftArtifacts.nameOf(r.relic).replace(/^t/, 'T') + (act == 'relicshow' ? ' is on show at ' + c.star.name + '\'s research station.' : ' is back among your finds.') : r.why); env.cue(r.ok ? 'docked' : 'refused') }
	if (act == 'startbuild') { const c = (me.colonies || []).find(x => x.id == t.dataset.c), pk = pick[c.id], [body, where, depId] = pk.at.split('|'), dep = depId && Co.FAC[pk.fac].dig ? Co.openDigs(me, c, Co.starOf(c)).find(x => x.id == depId) || null : depId && me.deposits && me.deposits[depId] ? Object.assign({id: depId}, me.deposits[depId]) : null, r = Co.startBuild(c, Co.starOf(c), pk.fac, body, where, d, dep, me); env.say(r.ok ? 'Building ' + Co.FAC[pk.fac].name + ' at ' + body + ': bring ' + fmt(Object.values(r.build.need).reduce((a, b) => a + b, 0)) + ' t of goods' : r.why); env.cue(r.ok ? 'clearance' : 'refused') }
	if (act == 'givebuild') { const c = (me.colonies || []).find(x => x.id == t.dataset.c), r = Co.deliverBuilds(me, c, d), g = Object.entries(r.gave); env.say(g.length ? 'Handed over ' + g.map(([k, v]) => v + ' t ' + k).join(', ') + (r.done.length ? '. Built: ' + r.done.map(b => Co.FAC[b.fac].name).join(', ') : '') : 'Nothing in your hold the builds need'); env.cue(g.length ? 'docked' : 'refused') }
	if (act == 'expct') { ex.amount = String(Math.floor((me.wallet[ex.from] || 0) * +t.dataset.n * 100) / 100) }
	if (act == 'cbbuy') {
		const o = Cb.offers(me, env.port, env.star.id, env.hullShip, d)[+t.dataset.j];
		if (!o || !Cb.atPort(env.port, holder())) return;
		if (o.sold || !Cb.sees(me)) { env.say(o.sold ? 'Sold this week.' : 'The merchant deals only with Hardcore pilots.'); env.cue('refused'); return }
		const p = Tr.pay(me, o.price * rateHere(), here(), d); if (!p.ok) { env.say('Not enough ' + p.code + ' for it'); env.cue('refused'); return }
		const r = Cb.take(me, o, env.pilotId, d); (me.stored = me.stored || []).push(kept(r.m));
		env.say('Bought: ' + gname(r.m) + ' for ' + money(p.amount, p.code) + '. It\'s in storage here, bound to you.'); env.cue('clearance');
	}
	if (act == 'insure') { const r = Ins.insure(me, holder(), env.hullShip, me.ship.fit, d); env.say(r.ok ? 'Insured with the ' + nm(holder()) + ': ' + money(r.amount, r.code) + ' paid for the first week.' : r.why); env.cue(r.ok ? 'tick' : 'refused') }
	if (act == 'inspay') { const I = me.insurance, take = Math.min(I.owed, me.wallet[I.code] || 0); me.wallet[I.code] -= take; I.owed -= take; if (I.owed < 1e-6) I.owed = 0; env.say('Paid ' + money(take, I.code) + ' on your policy' + (I.owed ? '; ' + money(I.owed, I.code) + ' still owed.' : '.')); env.cue('tick') }
	if (act == 'inscancel') { Ins.cancel(me); env.say('Policy cancelled. Lose the ship now and you start again at home in a starter ship.'); env.cue('refused') }
	if (act == 'exchange') { const r = Tr.exchange(me, +ex.amount, ex.from, ex.to, d, holder()); if (r.ok) { env.say('Changed ' + money(+ex.amount, ex.from) + ' into ' + money(r.got, ex.to)); ex.amount = ''; env.cue('tick') } else env.say(r.why || 'The exchange refused') }
	if (act == 'steward') { const r = env.storyHear ? env.storyHear() : []; env.cue(r.length ? 'docked' : 'refused') }   /* (M6.3: the Steward heard) */
	if (act && env.storyDo && ['stewardread', 'storymarshals', 'storywarn', 'storywhere'].includes(act)) env.cue(env.storyDo(act) ? 'docked' : 'refused');   /* (Act I: echoes.js) */
	if (act == 'storytell' && env.storyDo) env.cue(env.storyDo(act, t.dataset.who) ? 'docked' : 'refused');   /* (Act II: vaults.js) */
	if (act == 'storysetask' || act == 'storysetno') { SETASK = act == 'storysetask' ? t.dataset.who : null; env.cue('tick'); render(); const b = root.querySelector(SETASK ? '[data-act="storysetno"]' : '[data-act="storysetask"]'); if (b) b.focus(); return }
	if (act == 'storyset' && env.storyDo) { SETASK = null; env.cue(env.storyDo(act, t.dataset.who) ? 'docked' : 'refused') }   /* (the Lock set: ending.js) */
	if (act == 'storyplot') { env.cue(env.storyPlot && env.storyPlot(t.dataset.id) ? 'tick' : 'refused') }
	if (act == 'paybounty') { const c = F.byId(holder()).currency.code, b = me.bounties[c]; if (Tr.pay(me, b, c, d).ok) { delete me.bounties[c]; env.say('Bounty paid') } }
	if (act == 'enlist') { R.enlist(me, holder()); env.say('Commissioned with the ' + nm(holder())) }
	const keep = act; render();
	const again = root.querySelector('[data-act="' + keep + '"]:not([disabled])'); if (again) again.focus();
}
/* buying, fitting, storing and selling modules; a fit change goes back to the game (env.onRefit) */
function outfitAct(act, t, me, d) {
	const sh = env.hullShip, rate = rateHere(), cur = here(), done = (msg, fit) => { if (fit) me.ship.fit = fit; env.onRefit(); env.say(msg); env.cue('clearance') };
	const holdOk = fit => Tr.held(me) <= O.holdOf(sh, fit);
	if (act == 'ofbuy') {
		const o = O.offers(sh, ofSlot, env.port, env.star.id)[+t.dataset.j]; if (!o) return;
		const m = {id: o.id, size: o.size, grade: o.grade}; if (m.id == 'decoder') m.langs = [];
		const r = O.install(sh, me.ship.fit, ofSlot, m); if (!r.ok) { env.say(r.why); env.cue('refused'); return }
		if (!holdOk(r.fit)) { env.say('Your cargo wouldn\'t fit: sell some first'); env.cue('refused'); return }
		const p = Tr.pay(me, o.price * rate, cur, d); if (!p.ok) { env.say('Not enough ' + p.code + ' for it'); env.cue('refused'); return }
		const cloakOut = r.old && r.old.id == 'cloak';   /* (0.5.9: the cloak is never stored: it stays the pilot's, unfitted) */
		if (r.old && !cloakOut) (me.stored = me.stored || []).push(kept(r.old));
		done('Fitted: ' + gname(m) + ' for ' + money(p.amount, p.code) + (cloakOut ? '. Your cloaking device is unfitted: it stays yours.' : r.old ? '. ' + gname(r.old) + ' went to storage.' : ''), r.fit);
	}
	if (act == 'ofstore' || act == 'ofsell') {
		const r = O.remove(sh, me.ship.fit, ofSlot); if (!r.ok) { env.say(r.why); env.cue('refused'); return }
		if (!holdOk(r.fit)) { env.say('Your cargo wouldn\'t fit: sell some first'); env.cue('refused'); return }
		if (r.old.id == 'cloak') { done('Precursor cloaking device taken out: it stays yours, to fit again', r.fit); return }   /* (0.5.9: never stored or sold) */
		if (act == 'ofstore') { (me.stored = me.stored || []).push(kept(r.old)); done(gname(r.old) + ' taken out and stored', r.fit) }
		else { if (r.old.cb) { env.say(Cb.BOUND); env.cue('refused'); return } Tr.receive(me, O.price(r.old) * 0.8 * rate, cur, d); done(gname(r.old) + ' sold for ' + money(O.price(r.old) * 0.8 * rate, cur), r.fit) }
	}
	if (act == 'ofcloakin') {   /* (0.5.9) the pilot's cloaking device, into this utility mount */
		if (!ofSlot || ofSlot.cat != 'utility') return;
		const fit = JSON.parse(JSON.stringify(me.ship.fit)), r = Cl.fitInto(me, fit, ofSlot.i); if (!r.ok) { env.say(r.why); env.cue('refused'); return }
		if (r.old) (me.stored = me.stored || []).push(kept(r.old));
		done('Precursor cloaking device fitted' + (r.old ? ' (' + gname(r.old) + ' stored)' : ''), fit);
	}
	if (act == 'offitstore') {
		const j = +t.dataset.j, m0 = me.stored[j]; if (!m0 || !Hg.samePlace(m0.at, env.place) || !Hg.ready(m0, d)) { env.say('That module isn\'t here'); env.cue('refused'); return }
		const m = Object.assign({}, m0); delete m.at; delete m.ready;
		const r = O.install(sh, me.ship.fit, ofSlot, m); if (!r.ok) { env.say(r.why); env.cue('refused'); return }
		if (!holdOk(r.fit)) { env.say('Your cargo wouldn\'t fit: sell some first'); env.cue('refused'); return }
		/* (L4.6) one salvaged from a wreck is made whole first */
		const fee = O.mend(m0), p = fee ? Tr.pay(me, fee * rate, cur, d) : null; if (p && !p.ok) { env.say('Not enough ' + p.code + ' to repair it'); env.cue('refused'); return }
		delete m.sv;
		me.stored.splice(j, 1); if (r.old && r.old.id != 'cloak') me.stored.push(kept(r.old));
		done('Fitted from storage: ' + gname(m) + (r.old && r.old.id == 'cloak' ? '. Your cloaking device is unfitted: it stays yours.' : ''), r.fit);
	}
	if (act == 'ofrecycle') { const r = O.recycle(me, +t.dataset.j, env.star.id, d, env.ship.cargo); if (!r.ok) { env.say(r.why); env.cue('refused'); return } done('Recycled ' + gname(r.module) + ': ' + (Object.entries(r.goods).map(([g, n]) => n + ' t ' + g).join(', ') || 'nothing worth keeping') + (r.blueprint ? ', and the blueprint back' : '')); return }
	if (act == 'ofsellstore') { const j = +t.dataset.j, m = me.stored[j]; if (!m || !Hg.samePlace(m.at, env.place) || !Hg.ready(m, d)) return; if (m.cb) { env.say(Cb.BOUND); env.cue('refused'); return } me.stored.splice(j, 1); Tr.receive(me, O.price(m) * 0.8 * rate, cur, d); done(gname(m) + ' sold for ' + money(O.price(m) * 0.8 * rate, cur)) }
	if (act == 'ofsend') { const j = +t.dataset.j, q = Hg.moduleQuote(me, j, env.place, d); if (!q.ok) { env.say(q.why); env.cue('refused'); return }
		const p = Tr.pay(me, transferCost(q), cur, d); if (!p.ok) { env.say('Not enough ' + p.code + ' for the transfer'); env.cue('refused'); return }
		const m = me.stored[j]; Hg.sendModule(me, j, env.place, d); done(gname(m) + (q.local ? ' brought over: here now' : ' sent for: here on day ' + m.ready) + ' (' + money(p.amount, p.code) + ')') }
	if (act == 'oflang') {
		const m = O.at(me.ship.fit, ofSlot), l = ofLang || (root.querySelector('[data-oflang]') || {}).value; if (!m || m.id != 'decoder' || !l) return;
		if ((m.langs || []).length >= O.DECODER[m.grade]) { env.say('That decoder is full'); env.cue('refused'); return }
		const p = Tr.pay(me, O.LANG_PRICE * rate, cur, d); if (!p.ok) { env.say('Not enough ' + p.code); env.cue('refused'); return }
		m.langs = [...(m.langs || []), l]; ofLang = '';
		done('Loaded the ' + O.langName(l) + ' language into the decoder');
	}
}
function input(e) {
	if (e.target.dataset.cord) { cord[e.target.dataset.cord] = e.target.value; return }   /* (the carrier's market: an order being typed) */
	if (e.target.dataset.oflang) { ofLang = e.target.value; return }
	if (e.target.dataset.yref != null) { const y = yardPrefs(); y.ref = e.target.value; if (env.savePrefs) env.savePrefs(); render(); const s = root.querySelector('[data-yref]'); if (s) s.focus(); return }   /* (0.9.53) */
	if (e.target.dataset.pick) { const id = e.target.dataset.c, k = e.target.dataset.pick; pick[id] = pick[id] || {}; pick[id][k] = e.target.value; render(); const el = root.querySelector('[data-pick="' + k + '"][data-c="' + id + '"]'); if (el) el.focus(); return }
	if (e.target.dataset.name) { naming[e.target.dataset.name] = e.target.value; return }
	const k = e.target.dataset.ex; if (!k) return;
	ex[k] = e.target.value;
	if (k != 'amount') { render(); const s = root.querySelector('[data-ex="' + k + '"]'); if (s) s.focus() }
	else { const pos = e.target.selectionStart; render(); const i = root.querySelector('[data-ex="amount"]'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos) } catch (x) {} } }
}
function key(e) {
	if (e.target.tagName == 'INPUT' || e.target.tagName == 'SELECT') return;
	if ((e.key == 'Enter' || e.key == ' ') && e.target.closest && e.target.closest('[data-ofpick]')) { e.preventDefault(); click(e); return }
	const n = /^F([1-9])$/.exec(e.key) || /^([1-9])$/.exec(e.key);
	if (n) { e.preventDefault(); screen = SCREENS[+n[1] - 1][0]; if (screen != 'shipyard') ROLE.pin = null; render(); focusScreen() }
}
function focusScreen() { const b = root.querySelector('.pt-main button:not([disabled]), .pt-main select') || root.querySelector('[data-screen="' + screen + '"]'); if (b) b.focus() }

window.RiftPort = {refresh: () => { if (env) { if (env.build) buildDeck(); else if (env.carrier) deck(); else render() } }, clock: clockTick, open, openCarrier, openBuild, close, isOpen: () => !!env, focus: () => { if (env) focusScreen() }};
})();
