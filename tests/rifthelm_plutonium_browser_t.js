/* Rifthelm: plutonium on the port's market screen, in Chromium (Playwright): docs/plan-rifthelm-materials.md, Part 2,
   items 1 to 4. A high-tech port's market lists Plutonium at 1,800 SU and says where it comes from; uranium sold there
   is counted for the week; the week after the plutonium is on the shelf and a tonne can be bought.
     node tests/rifthelm_plutonium_browser_t.js [PORT] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const {f, errs, close} = await start(+(process.argv[2] || 8997));
	try {
		const open = async good => { await f.evaluate(() => RiftDebug.dock()); await sleep(500);   /* (docking again opens the port on today's market) */ await f.click('#port [data-screen="market"]'); await sleep(250); await f.click('#port [data-good="' + good + '"]'); await sleep(250);
			return f.evaluate(() => { const n = document.querySelector('#pt-pu'), row = document.querySelector('#port .pt-row.on'); return {note: n ? n.innerText : null, row: row ? row.innerText.replace(/\s+/g, ' ') : null, buy: !document.querySelector('#port [data-act="buy"][data-n="1"]').disabled, sell: !document.querySelector('#port [data-act="sell"][data-n="1"]').disabled} }) };
		await f.evaluate(() => { const D = RiftDebug; D.step(2, true); D.dock() }); await sleep(600);
		const here = await f.evaluate(() => { const g = RiftDebug.game, E = RiftEconomy, mk = E.market(g.star, g.day, {port: g.port || undefined, P: g.P}); return {pu: mk.pu, su: mk.prices.Plutonium.su, stock: mk.prices.Plutonium.stock, want: mk.prices.Uranium.demand, econ: mk.economyName, day: g.day, week: E.puWeek(g.day)} });
		const a = await open('Plutonium');
		ok('1. the capital\'s high-tech market lists Plutonium at 1,800 SU a tonne', here.pu && here.su == 1800 && /Plutonium/.test(a.row) && /1,800/.test(a.row), {here, a});
		ok('2. and says where it comes from: 1 t for every 128 t of uranium the port received the week before', a.note && /1 t for every 128 t/.test(a.note) && /uranium this port received last week/.test(a.note) && /The week ends in \d+ days?/.test(a.note), a.note);
		/* uranium to sell: as much as the port wants, up to the hold */
		const sold = await f.evaluate(() => { const g = RiftDebug.game, E = RiftEconomy, mk = E.market(g.star, g.day, {port: g.port || undefined, P: g.P}); g.P.cargo = {Uranium: Math.min(mk.prices.Uranium.demand, 400)}; g.P.cost = {Uranium: 30}; return g.P.cargo.Uranium });
		const u0 = await open('Uranium'); await f.click('#port [data-act="sell"][data-n="all"]'); await sleep(300);
		const u1 = await f.evaluate(() => { const g = RiftDebug.game, E = RiftEconomy, n = document.querySelector('#pt-pu'), mk = E.market(g.star, g.day, {port: g.port || undefined, P: g.P}); return {note: n ? n.innerText : null, left: g.P.cargo.Uranium || 0, pilots: mk.plutonium.pilots, next: mk.plutonium.next, stock: mk.prices.Plutonium.stock, rec: g.P.markets[E.puKey(mk.key)]} });
		ok('3. under Uranium the port says it makes plutonium of what it receives, and Sell all sells it', u0.note && /makes plutonium of the uranium it receives/.test(u0.note) && u0.sell && sold >= 20 && u1.left == 0, {u0, sold, left: u1.left});
		ok('4. the uranium sold is counted for this week, in full, and the screen says so; the shelf has not moved', u1.pilots == sold && u1.rec && new RegExp('This week so far: ' + sold + ' t from pilots').test(u1.note) && u1.stock == here.stock, u1);
		/* a week on: leave, let seven days pass, dock again */
		const later = await f.evaluate(() => { const D = RiftDebug, g = D.game, E = RiftEconomy; g.day += 7; if (g.galaxy) g.galaxy.day = g.day; g.P.cargo = {}; g.P.cost = {}; for (const m of RiftFactions.majors()) g.P.wallet[m.currency.code] = Math.max(g.P.wallet[m.currency.code] || 0, 1e9);
			const mk = E.market(g.star, g.day, {port: g.port || undefined, P: g.P}), bare = E.market(g.star, g.day, {port: g.port || undefined}); return {docked: g.docked, stock: mk.prices.Plutonium.stock, bare: bare.prices.Plutonium.stock, week: E.puWeek(g.day), made: E.puMade(E.puRec(g.P, mk.key), mk.key, mk.plutonium.own, E.puWeek(g.day)), bareMade: E.puMade({s: {}, d: {}}, mk.key, mk.plutonium.own, E.puWeek(g.day))} });
		ok('5. the week after, the uranium has made its share: at least what the port\'s own trade would have, and never less than 1 t for every 128 t more', later.week == here.week + 1 && later.made >= later.bareMade && later.made - later.bareMade >= Math.floor(sold / 128) && later.stock - later.bare == later.made - later.bareMade, {later, sold, exp: u1.next});
		if (later.stock < 1) { /* (the port wanted too little uranium for a tonne: give the shelf one from a pilot's 128 t, as the host of a wing would record it) */
			await f.evaluate(() => { const g = RiftDebug.game, E = RiftEconomy, mk = E.market(g.star, g.day, {port: g.port || undefined, P: g.P}); E.record(g.P, {key: mk.key}, 'Uranium', 128, true, g.day - 7) }) }
		const b0 = await open('Plutonium'), s0 = await f.evaluate(() => { const g = RiftDebug.game, mk = RiftEconomy.market(g.star, g.day, {port: g.port || undefined, P: g.P}); return mk.prices.Plutonium.stock });
		ok('6. the market shows it in stock, with how long it stays on the shelf, and Buy 1 t is offered', s0 >= 1 && b0.buy && new RegExp(s0 + ' t').test(b0.row) && /On the shelf: \d+ t for \d+ more days/.test(b0.note), {b0, s0});
		await f.click('#port [data-act="buy"][data-n="1"]'); await sleep(300);
		const b1 = await f.evaluate(() => { const g = RiftDebug.game, mk = RiftEconomy.market(g.star, g.day, {port: g.port || undefined, P: g.P}); return {held: g.P.cargo.Plutonium || 0, stock: mk.prices.Plutonium.stock, cost: g.P.cost.Plutonium, text: document.querySelector('#port').innerText} });
		ok('7. buying a tonne puts it in the hold at 1,800 SU and takes it off the shelf', b1.held == 1 && b1.stock == s0 - 1 && Math.abs(b1.cost - 1800) < 1e-6, {held: b1.held, stock: b1.stock, cost: b1.cost});
		ok('8. no errors', !errs.length, errs.join(' | '));
	} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
	await close(); done();
})();
