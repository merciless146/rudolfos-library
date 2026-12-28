/* Rifthelm: the fitted services at work aboard a pilot's own fleet carrier, in Chromium (Playwright):
   docs/plan-rifthelm-carriers.md, Part 3, item 4 ("Services that work").
     node tests/rifthelm_carriersvc_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8997)), shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	try {
		/* in port, rich: a carrier bought, nothing fitted; a second ship left in the port's storage */
		await f.evaluate(() => { const D = RiftDebug, g = D.game, m = RiftFactions.byId(g.P.origin); g.frozen = false; D.useShip('caravel'); g.P.wallet = {[m.currency.code]: 1e12}; g.P.cargo = {Fuel: 60, Munitions: 40, Water: 21, Coal: 10, Iron: 300}; g.P.cost = {Fuel: 5, Munitions: 30, Water: 2, Coal: 3, Iron: 90}; D.dock() });
		await sleep(600); await f.click('#port [data-screen="shipyard"]'); await sleep(300);
		await f.fill('#port [data-name="~carrier"]', 'Long Winter'); await f.click('#crCard [data-act="crbuy"]'); await sleep(300);
		await f.click('#crCard [data-act="crloadall"]'); await sleep(200);
		/* (to come aboard: N within 10 km, then down onto the pad given) */
		const board = () => f.evaluate(() => { const D = RiftDebug, g = D.game, cs = g.cs, up = cs.at.up; g.clearance = null; g.ap = null; for (const p of D.carrierAtc().pads) { p.who = null; p.docked = false } D.s.p = V.add(cs.pos, V.add(V.mul(up, 1500), V.mul(cs.at.fwd, -1500))); D.s.v = [0, 0, 0]; D.step(1, true); D.requestDock(); const pad = D.carrierPad(g.clearance.pad);
			D.s.q = RiftScene.lookRotation(cs.at.fwd, pad.up); D.s.p = V.add(pad.pos, V.mul(pad.up, 30)); D.s.v = V.mul(pad.up, -5); D.s.w = [0, 0, 0]; g.frozen = false; D.carrierStep(); return g.aboard });
		const launchPort = async () => { await f.click('#port [data-screen="launch"]'); await sleep(200); await f.click('#port [data-act="launch"]'); await sleep(500); await f.evaluate(() => RiftDebug.step(2, true)) };
		await launchPort(); const up0 = await board(); await sleep(400);
		const A = await f.evaluate(() => { const r = document.getElementById('port'); return {bar: !!r.querySelector('.pt-bar'), tabs: [...r.querySelectorAll('.pt-bar [data-cscr]')].map(x => x.textContent.trim()).join(), svc: !!r.querySelector('#crSvc'), said: [...r.querySelectorAll('#port .pt-claim .small')].map(x => x.textContent).join('|'), hold: !!r.querySelector('#crHold'), text: r.textContent} });
		ok('1. aboard with nothing fitted: the deck as it was, six services (the Lorentzian Drive among them) "Not fitted" and the market "Standard" (the owner, 2026-12-26: it is on every carrier, free), no services row, and the Market screen beside the Deck', up0 && A.bar && A.tabs == 'Deck,Market' && !A.svc && A.hold && !/Fitted$|\|Fitted/.test(A.said) && (A.said.match(/Not fitted/g) || []).length == 6 && (A.said.match(/Standard$|Standard\|/g) || []).length == 1 && /Each does its work here, aboard/.test(A.text), A.said);
		/* back to the port: every service fitted; a ship bought and the first kept in the port's storage */
		await f.click('#port [data-act="launch"]'); await sleep(300);
		await f.evaluate(() => { const D = RiftDebug; D.step(2, true); D.dock() }); await sleep(600); await f.click('#port [data-screen="shipyard"]'); await sleep(300);
		for (const s of ['hangar', 'refuel', 'repair', 'refinery', 'carto'])   /* (the market is standard: nothing to fit) */ { await f.click('#crCard [data-act="crfit"][data-s="' + s + '"]'); await sleep(120) }
		const Fit = await f.evaluate(() => { const D = RiftDebug, g = D.game, Hg = RiftHangar, st = D.station, place = Hg.placeOf(g.star, null, st.name); g.P.ship0 = g.P.ship.model;
			/* a Seeker left in this port's storage, as the shipyard's "Buy, and store yours here" leaves one */
			const mine = JSON.parse(JSON.stringify(g.P.ship)); g.P.ship = {model: 'seeker', build: mine.build, sensors: mine.sensors, fit: RiftOutfit.stock(RiftShips.hull('seeker'))}; const cargo = g.P.cargo, cost = g.P.cost; g.P.cargo = {}; g.P.cost = {};
			const r = Hg.storeShip(g.P, {modules: {}, fuel: 0.5}, place, g.day); g.P.ship = mine; g.P.cargo = cargo; g.P.cost = cost;
			return {seeker: RiftShips.hull('seeker').name, caravel: RiftShips.hull('caravel').name, services: Object.keys(g.P.carrier.services).length, stored: r.ok, at: g.P.hangar[0].at.port, card: document.querySelector('#crCard').textContent} });
		ok('2. the five services that are bought are fitted at the shipyard where it is parked, whose card says what they are for (the market is standard: nothing to fit)', Fit.services == 5 && Fit.stored && /Each does its work aboard, docked on its deck/.test(Fit.card), Fit.services);
		await launchPort();
		/* worn before coming aboard: tanks low, hull and a module damaged, magazines part-spent */
		const worn = await f.evaluate(() => { const D = RiftDebug, g = D.game; g.fuelU = 2; g.pcs.hull = g.pcs.hullMax * 0.6; D.fit.modules[0].hp = D.fit.modules[0].max * 0.5; if (g.pcs.ammo && g.pcs.ammo.length) g.pcs.ammo = g.pcs.ammo.map(a => Math.floor(a * 0.2)); g.P.combat = RiftCombat.keep(g.pcs); return {missing: RiftCombat.missing(D.ship, g.P.combat), guns: RiftCombat.loadout(D.ship).guns.length, cells: D.ship.cells} });
		const up1 = await board(); await sleep(400); await shot('services-deck');
		const B = await f.evaluate(() => { const r = document.getElementById('port'), g = RiftDebug.game; g.P.combat = g.P.combat || {}; return {tabs: [...r.querySelectorAll('.pt-bar [data-cscr]')].map(b => b.textContent.trim()), on: (r.querySelector('.pt-bar [aria-current]') || {}).textContent, svc: [...r.querySelectorAll('#crSvc .pt-svcb')].map(b => b.querySelector('b').textContent + ': ' + b.querySelector('span').textContent + (b.disabled ? ' (off)' : '')), fitted: [...r.querySelectorAll('.pt-claim .good')].filter(x => x.textContent == 'Fitted').length, standard: [...r.querySelectorAll('.pt-claim .good')].filter(x => x.textContent == 'Standard').length, hull: g.P.combat.hull} });
		ok('3. aboard with them fitted: a services row (Refuel, Repair, Rearm, Refine Fuel) saying what each would do, and the screens Deck, Market, Hangar, Outfitting, Cartographics', up1 && B.tabs.join() == 'Deck,Market,Hangar,Outfitting,Cartographics' && B.on == 'Deck' && B.svc.length == 4 && /^Refuel: From the carrier's hold · 2\//.test(B.svc[0]) && /^Repair: SU [\d,.]+ · hull 60%$/.test(B.svc[1]) && /^Refine Fuel: 15 t from the Water and Coal aboard$/.test(B.svc[3]) && B.fitted == 5 && B.standard == 1, B);
		/* refuel */
		await f.click('#crSvc [data-act="crrefuel"]'); await sleep(200);
		const C1 = await f.evaluate(() => { const D = RiftDebug, g = D.game; return {fuelU: g.fuelU, cells: D.ship.cells, hold: g.P.carrier.hold.Fuel || 0, said: g.msgs.slice(-1)[0].text, off: document.querySelector('#crSvc [data-act="crrefuel"]').disabled} });
		ok('4. Refuel fills the tanks from the Fuel in the carrier\'s hold, a tonne a cell, and is then done', C1.fuelU == Math.min(C1.cells, 2 + 60) && C1.hold == 60 - Math.ceil(Math.min(C1.cells - 2, 60) - 0.05) && /^Refuelled from Long Winter's hold: \d+ t of Fuel\.$/.test(C1.said) && (C1.off || C1.hold == 0), C1);
		/* repair */
		const w0 = await f.evaluate(() => Object.values(RiftDebug.game.P.wallet)[0]);
		await f.click('#crSvc [data-act="crrepair"]'); await sleep(200);
		const C2 = await f.evaluate(() => { const D = RiftDebug, g = D.game; return {hull: g.P.combat.hull, mod: D.fit.modules[0].hp / D.fit.modules[0].max, w: Object.values(g.P.wallet)[0], said: g.msgs.slice(-1)[0].text, off: document.querySelector('#crSvc [data-act="crrepair"]').disabled} });
		ok('5. Repair mends the hull and the modules at a port\'s rate, paid through free traders', C2.hull == 1 && C2.mod == 1 && C2.w < w0 && /^Repaired: /.test(C2.said) && C2.off, [C2, w0 - C2.w]);
		/* rearm */
		if (worn.guns && worn.missing > 0.001) {
			await f.click('#crSvc [data-act="crrearm"]'); await sleep(200);
			const C3 = await f.evaluate(() => { const D = RiftDebug, g = D.game; return {missing: RiftCombat.missing(D.ship, g.P.combat), hold: g.P.carrier.hold.Munitions || 0, said: g.msgs.slice(-1)[0].text} });
			ok('6. Rearm fills the magazines from the Munitions in its hold, whole tonnes', C3.missing < 0.001 && C3.hold == 40 - Math.ceil(worn.missing - 1e-9) && /^Rearmed from Long Winter's hold: \d+ t of Munitions\.$/.test(C3.said), [worn, C3]);
		} else {
			const C3 = await f.evaluate(() => ({off: document.querySelector('#crSvc [data-act="crrearm"]').disabled, sub: document.querySelector('#crSvc [data-act="crrearm"] span').textContent}));
			ok('6. Rearm has nothing to do for a ship with no magazines to fill, and says so', C3.off && /No weapons fitted|Magazines full/.test(C3.sub), C3);
		}
		/* the refinery */
		await f.click('#crSvc [data-act="crrefine"]'); await sleep(200);
		const C4 = await f.evaluate(() => { const g = RiftDebug.game, h = g.P.carrier.hold; return {fuel: h.Fuel, water: h.Water || 0, coal: h.Coal || 0, said: g.msgs.slice(-1)[0].text, off: document.querySelector('#crSvc [data-act="crrefine"]').disabled} });
		ok('7. Refine Fuel makes the Water and Coal aboard into Fuel, two tonnes to one: 20 t of Water and 10 t of Coal give 15 t; the odd tonne of Water stays', C4.fuel == C1.hold + 15 && C4.water == 1 && C4.coal == 0 && /^Refined aboard: 15 t of Fuel from 20 t of Water and 10 t of Coal\.$/.test(C4.said) && C4.off, C4);
		/* the market */
		await f.click('#port [data-cscr="cmarket"]'); await sleep(200); await f.click('#port .pt-row[data-good="Iron"]'); await sleep(150);
		const ref = await f.evaluate(() => { const r = RiftDebug.game; const el = document.querySelector('#crOrder'); return {text: el.textContent, big: el.querySelector('.pt-big').textContent, rows: document.querySelectorAll('#port .pt-row[data-good]').length, goods: Object.keys(RiftEconomy.GOODS).length, port: /The port here[\d,.]+ SU/.test(el.textContent.replace(/\s+/g, ''))} });
		await f.fill('#crOrder [data-cord="Iron:buy"]', 'abc'); await f.click('#crOrder [data-act="crorder"]'); await sleep(150);
		const M0 = await f.evaluate(() => ({said: RiftDebug.game.msgs.slice(-1)[0].text, orders: Object.keys(RiftCarriers.orders(RiftDebug.game.P)).length, kept: document.querySelector('#crOrder [data-cord="Iron:buy"]').value}));
		ok('8. the Market screen lists every good with what is aboard and what the port here asks; an order that is not a price is refused, and what was typed stays to be mended', ref.rows == ref.goods && ref.goods >= 26 && ref.big == 'Iron' && /300 t/.test(ref.text) && M0.orders == 0 && /A price is more than nothing/.test(M0.said) && M0.kept == 'abc', [ref, M0]);
		/* a good the port here has to sell: the carrier bids a little over its price for twenty tonnes more than are aboard, and asks far more */
		const gd = await f.evaluate(() => { const g = RiftDebug.game, pr = RiftEconomy.market(g.star, g.day, {port: RiftTravel.portFor(g.star, g.day)}).prices, k = Object.keys(pr).find(x => !pr[x].none && pr[x].stock >= 20 && !RiftCarriers.of(g.P).hold[x]); return k ? {good: k, su: pr[k].su, stock: pr[k].stock, aboard: RiftCarriers.of(g.P).hold[k] || 0} : null });
		const G2 = gd.good, bid = Math.ceil(gd.su * 1.05 * 10) / 10, ask = Math.ceil(gd.su * 1.4 * 10) / 10, q = k => '#crOrder [data-cord="' + G2 + ':' + k + '"]';
		await f.click('#port .pt-row[data-good="' + G2 + '"]'); await sleep(150);
		await f.fill(q('buy'), String(bid)); await f.fill(q('upTo'), '20'); await f.fill(q('sell'), String(ask)); await f.fill(q('keep'), '5');
		await f.click('#crOrder [data-act="crorder"]'); await sleep(200); await shot('services-market');
		const M1 = await f.evaluate(G2 => { const g = RiftDebug.game; return {o: RiftCarriers.orders(g.P)[G2], said: g.msgs.slice(-1)[0].text, will: document.querySelector('#crWill').textContent, row: document.querySelector('#port .pt-row[data-good="' + G2 + '"]').textContent} }, G2);
		ok('9. an order set for a good the port here sells: it pays a price until so much is aboard and asks another, keeping some back; the screen says which of them traders here will take', M1.o && M1.o.buy == bid && M1.o.upTo == 20 && M1.o.sell == ask && M1.o.keep == 5 && M1.said.startsWith(G2 + ': it pays ') && M1.will.includes('Traders will sell it ' + G2) && /It asks more than the port here pays|Nobody here wants/.test(M1.will) && /to 20 t/.test(M1.row), [M1, gd]);
		/* midnight: the traders' day */
		const M2 = await f.evaluate(G2 => { const D = RiftDebug, g = D.game, w0 = Object.values(g.P.wallet)[0]; g.msgs.length = 0; g.day = Math.floor(g.day) + 0.99999; D.step(3, true); return {h1: g.P.carrier.hold[G2] || 0, paid: w0 - Object.values(g.P.wallet)[0], said: g.msgs.map(m => m.text).filter(t => /market/.test(t))[0] || null, shown: document.querySelector('#crOrder dl').textContent} }, G2);
		ok('10. at midnight the free traders work the order: twenty tonnes are sold to the carrier (what it said to hold), paid for, told, and shown aboard', M2.h1 == 20 && M2.paid > 0 && M2.said == 'Long Winter\'s market: traders sold it 20 t of ' + G2 + ' for ' + Math.round(20 * bid).toLocaleString('en') + ' SU.' && /Aboard20t/.test(M2.shown.replace(/\s+/g, '')), [M2, gd]);
		await f.click('#crOrder [data-act="crnoorder"]'); await sleep(150);
		const M3 = await f.evaluate(() => ({orders: Object.keys(RiftCarriers.orders(RiftDebug.game.P)).length, said: RiftDebug.game.msgs.slice(-1)[0].text}));
		ok('11. the order is withdrawn', M3.orders == 0 && M3.said == 'No order for ' + G2 + ' now.', M3);
		/* the hangar */
		await f.click('#port [data-cscr="hangar"]'); await sleep(200);
		const H0 = await f.evaluate(() => { const el = document.querySelector('#crHangar'); return {text: el.textContent.replace(/\s+/g, ' '), send: !!el.querySelector('[data-act="hgsend"]'), swap: !!el.querySelector('[data-act="hgswap"]'), sell: !!el.querySelector('[data-act="hgsell"]')} });
		ok('12. the Hangar screen is the port\'s own list of stored ships: the Seeker kept at the port can be sent for (same system: at once, the flat fee in SU)', H0.send && !H0.swap && !H0.sell && H0.text.includes(Fit.seeker) && /Transfer here · SU 100, at once \(same system\)/.test(H0.text), H0);
		await f.click('#crHangar [data-act="hgsend"]'); await sleep(200);
		const H1 = await f.evaluate(() => { const g = RiftDebug.game, x = g.P.hangar[0]; return {port: x.at.port, name: x.at.name, stowed: RiftCarriers.stowed(g.P), swap: !!document.querySelector('#crHangar [data-act="hgswap"]')} });
		ok('13. sent for, it is aboard: stored at the carrier\'s own berth', H1.port == 'carrier' && H1.name == 'Long Winter' && H1.stowed.ships == 1 && H1.swap, H1);
		await f.click('#crHangar [data-act="hgswap"]'); await sleep(500); await shot('services-hangar');
		const H2 = await f.evaluate(() => { const D = RiftDebug, g = D.game, x = g.P.hangar[0], r = document.getElementById('port'); return {flying: D.ship.id, model: g.P.ship.model, stored: x.ship.model, at: x.at.port, open: !r.hidden, on: (r.querySelector('.pt-bar [aria-current]') || {}).textContent, aboard: g.aboard && g.docked, cargo: Object.keys(g.P.cargo).length, said: g.msgs.slice(-1)[0].text, ship: (r.querySelector('.pt-ship') || {}).textContent} });
		ok('14. "Fly this one" takes the Seeker out and stows the Caravel aboard in its place; still aboard, still on the Hangar screen, the services row naming the new ship', H2.flying == 'seeker' && H2.model == 'seeker' && H2.stored == 'caravel' && H2.at == 'carrier' && H2.open && H2.on == 'Hangar' && H2.aboard && H2.ship.includes(Fit.seeker) && H2.said.startsWith('You take out your ' + Fit.seeker + '; the ' + Fit.caravel + ' is stored here'), H2);
		/* outfitting from storage aboard */
		await f.click('#port [data-cscr="outfit"]'); await sleep(200); await f.click('#port [data-oftab="internal"]'); await sleep(200);
		const O0 = await f.evaluate(() => { const g = RiftDebug.game, i = g.P.ship.fit.internal.findIndex(m => m); const b = document.querySelector('#port [data-ofslot="' + i + '"]'); if (b) b.click(); return {i, has: !!b} }); await sleep(200);
		const O1 = await f.evaluate(() => { const r = document.getElementById('port'); return {store: !!r.querySelector('[data-act="ofstore"]'), sell: !!r.querySelector('[data-act="ofsell"]'), buy: !!r.querySelector('[data-act="ofbuy"]'), text: r.querySelector('.pt-side').textContent} });
		await f.click('#port [data-act="ofstore"]'); await sleep(250);
		const O2 = await f.evaluate(i => { const g = RiftDebug.game, r = document.getElementById('port'), m = (g.P.stored || [])[0]; return {slot: g.P.ship.fit.internal[i], m: m && {id: m.id, port: m.at.port}, stowed: RiftCarriers.stowed(g.P), fit: !!r.querySelector('[data-act="offitstore"]'), sellstore: !!r.querySelector('[data-act="ofsellstore"]'), recycle: !!r.querySelector('[data-act="ofrecycle"]')} }, O0.i);
		ok('15. Outfitting aboard is the port\'s own screen with nothing sold or bought: a module is taken out and stored aboard, at the carrier\'s berth', O0.has && O1.store && !O1.sell && !O1.buy && /Nothing is sold or bought aboard/.test(O1.text) && !O2.slot && O2.m && O2.m.port == 'carrier' && O2.stowed.modules == 1 && O2.fit && !O2.sellstore && !O2.recycle, [O1, O2]);
		await f.click('#port [data-act="offitstore"]'); await sleep(250);
		const O3 = await f.evaluate(i => { const g = RiftDebug.game; return {slot: !!g.P.ship.fit.internal[i], stored: (g.P.stored || []).length} }, O0.i);
		ok('16. and fitted again from storage aboard', O3.slot && O3.stored == 0, O3);
		/* cartographics */
		await f.click('#port [data-cscr="carto"]'); await sleep(200);
		const K0 = await f.evaluate(() => { const g = RiftDebug.game; return {n: RiftExplore.unsold(g.P).length, btn: !!document.querySelector('#port [data-act="selldata"]:not([disabled])'), w: Object.values(g.P.wallet)[0]} });
		if (K0.n) {
			await f.click('#port [data-act="selldata"]'); await sleep(200);
			const K1 = await f.evaluate(() => { const g = RiftDebug.game; return {n: RiftExplore.unsold(g.P).length, w: Object.values(g.P.wallet)[0], said: g.msgs.slice(-1)[0].text} });
			ok('17. Cartographics sells the pilot\'s survey data aboard, as at a port no power holds', K0.btn && K1.n == 0 && K1.w > K0.w && /^Sold \d+ charts and surveys for /.test(K1.said), [K0, K1]);
		} else {
			const K1 = await f.evaluate(() => /Data to sell · 0/.test(document.querySelector('#port .pt-main').textContent));
			ok('17. Cartographics is the port\'s own screen aboard; with no data to sell its button waits', K1 && !K0.btn, K0);
		}
		/* the carrier jumps: what is stowed goes with it; and the save */
		const J = await f.evaluate(() => { const D = RiftDebug, g = D.game, c = g.P.carrier, x = g.P.hangar[0]; const from = x.at.star; const save = JSON.stringify(RiftSave.packPlayer(g.P)), back = RiftSave.unpackPlayer(JSON.parse(save)); c.move = {star: 'S:test', p: [c.at.p[0] + 5, c.at.p[1], c.at.p[2]], name: 'Elsewhere', world: null, at: g.day - 0.001, fuel: 5}; const r = RiftCarriers.moveTick(g.P, g.day); const to = x.at.star; c.at = Object.assign({}, c.at, {star: from, p: [c.at.p[0] - 5, c.at.p[1], c.at.p[2]]}); RiftCarriers.carry(g.P); delete c.ready;
			return {jumped: !!(r && r.jumped), to, home: x.at.star == from, kept: back && back.hangar && back.hangar[0].at.port, svc: back && Object.keys(back.carrier.services).length} });
		ok('18. when it jumps the ship in its hangar is where it is; the save keeps the hangar and the services', J.jumped && J.to == 'S:test' && J.home && J.kept == 'carrier' && J.svc == 5, J);
		/* launch still works, in the ship taken out */
		await f.click('#port [data-cscr="deck"]'); await sleep(150); await f.click('#port [data-act="launch"]'); await sleep(400);
		const L = await f.evaluate(() => { const D = RiftDebug, g = D.game; D.step(2, true); return {docked: g.docked, aboard: g.aboard, ship: D.ship.id, port: document.getElementById('port').hidden, said: g.msgs.slice(-1)[0].text} });
		ok('19. launched from the deck in the ship taken out of the hangar', !L.docked && !L.aboard && L.ship == 'seeker' && L.port && /Launched from Long Winter/.test(L.said), L);
		/* at the port it is parked by: the shipyard lists the ship stowed aboard, and will not take the carrier back while it is there */
		await f.evaluate(() => { const D = RiftDebug; D.dock() }); await sleep(600); await f.click('#port [data-screen="shipyard"]'); await sleep(300);
		const Y = await f.evaluate(nm => { const r = document.getElementById('port'), t = r.textContent.replace(/\s+/g, ' '); return {sell: r.querySelector('#crCard [data-act="crsell"]').disabled, why: /Move the .* t in its hold off first|Send for what is in its hangar first/.test(t), list: new RegExp(nm + '.*at Long Winter').test(t), send: !!r.querySelector('[data-act="hgsend"]')} }, Fit.caravel);
		ok('20. at the port it is parked by, the shipyard shows the Caravel as kept at Long Winter, to be sent for; the carrier is not sold back while its hold or hangar has anything in it', Y.sell && Y.why && Y.list && Y.send, Y);
		ok('21. no errors in the page', errs.length == 0, errs);
	} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
	await close(); done();
})();
