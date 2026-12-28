/* Rifthelm: docked in a Wasteland system of the Rift, the shipyard and the outfitters, in Chromium (Playwright):
   docs/plan-rifthelm-ultra-worlds.md, Part 9, item 5. An anchorage there lists every hull, the Precursors' own among them, and
   the Precursors' modules; what they cost; a module and a hull bought; another anchorage has neither.
     node tests/rifthelm_wastemarket_browser_t.js [PORT]     (SHOTS=folder: pictures) */
const {start, ok, done, sleep} = require('./cruise_harness.js');
const fs = require('fs'), path = require('path'), SHOTS = process.env.SHOTS;
(async () => {
	const {pg, f, errs, close} = await start(+(process.argv[2] || 8997));
	const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await sleep(300); await pg.screenshot({path: path.join(SHOTS, n + '.png')}) } };
	try {
		const X = await f.evaluate(() => { const G = RiftGalaxy, g = RiftDebug.game, at = G.toRift([g.star.x, g.star.y, g.star.z]), l = RiftTravel.havensNear(at, 90).map(x => x.star); window.WS = l.find(s => G.wasteland(s)); window.NS = l.find(s => !G.wasteland(s));
			for (const m of RiftFactions.majors()) g.P.wallet[m.currency.code] = 0; const c = RiftFactions.byId(g.P.origin).currency.code; g.P.wallet[c] = 2e8 * RiftEconomy.rate(c, g.day); return {w: WS && WS.id, n: NS && NS.id, model: g.P.ship.model} });
		const dock = async which => { await f.evaluate(w => { const D = RiftDebug; RiftGalaxy.realm('rift'); D.enterStar(w == 'w' ? WS : NS); D.game.cruise.on = false; D.step(2, true); D.dock() }, which); await sleep(600) };
		const text = () => f.evaluate(() => document.querySelector('#port .pt-main').innerText.replace(/\s+/g, ' '));
		await dock('w');
		const s0 = await text();
		ok('1. docked at an anchorage in a Wasteland system: the station screen says its yard and outfitters have everything, and the Precursors\' work', X.w && X.n && /every hull and module there is, and the Precursors' own work/.test(s0), {X, s0: s0.slice(0, 400)});
		await f.click('#port [data-screen="shipyard"]'); await sleep(300);
		const y = await f.evaluate(() => ({rows: [...document.querySelectorAll('#port [data-ship]')].map(b => b.dataset.ship), head: document.querySelector('#port .pt-h').innerText, card: !!document.getElementById('crCard')})), all = await f.evaluate(() => RiftShips.ships().concat(RiftShips.precursors()).map(s => s.id));
		ok('2. the shipyard lists every hull and the Precursors\' four, priced in SU, and no fleet carrier', all.length == 44 && all.every(i => y.rows.includes(i)) && /every hull there is, and the Precursors' own · prices in SU/.test(y.head) && !y.card, {n: y.rows.length, head: y.head});
		await f.click('#port [data-ship="opabinia"]'); await sleep(300); await shot('yard');
		const o = await f.evaluate(() => { const h = RiftShips.hull('opabinia'), [a, b] = RiftOutfit.dearHull(h), t = document.querySelector('#port .pt-side').innerText.replace(/\s+/g, ' '); return {t, a: a.toLocaleString('en-US'), b: b.toLocaleString('en-US'), buy: !document.querySelector('#port [data-act="buyship"]').disabled, store: !document.querySelector('#port [data-act="buystore"]').disabled} });
		ok('3. a Precursor hull: whose design it is, its price, its figures, and Buy offered to a pilot whose own coin is worth it', /Opabinia/.test(o.t) && /Precursor design/.test(o.t) && o.t.includes(o.a) && o.t.includes(o.b) && o.buy && o.store, o);
		await f.click('#port [data-screen="outfitting"]'); await sleep(300); await shot('outfit');
		const of = await f.evaluate(() => { const g = RiftDebug.game, h = RiftShips.hull(g.P.ship.model), L = RiftOutfit.layout(h), m = {id: 'power', size: L.coreSize, grade: 'P'}; return {t: document.querySelector('#port .pt-side').innerText.replace(/\s+/g, ' '), price: RiftOutfit.dear(m).toLocaleString('en-US'), make: RiftOutfit.making(m), size: L.coreSize, btns: [...document.querySelectorAll('#port [data-act="ofbuy"]')].map(b => b.innerText)} });
		ok('4. the outfitter offers the power plant in all three grades and the Precursors\' at its very dear price', of.btns.length == 4 && of.btns[3].includes(of.price) && new RegExp('Power plant ' + of.size + 'P').test(of.t), of);
		const w0 = await f.evaluate(() => RiftTrade.walletSU(RiftDebug.game.P, RiftDebug.game.day));
		await f.evaluate(() => { const b = [...document.querySelectorAll('#port [data-act="ofbuy"]')][3]; b.click() }); await sleep(400);
		const b1 = await f.evaluate(() => { const g = RiftDebug.game; return {m: g.P.ship.fit.core.power, w: RiftTrade.walletSU(g.P, g.day)} });
		ok('5. bought and fitted: the money gone, a little over the price (the free traders\' cut)', b1.m.grade == 'P' && Math.abs((w0 - b1.w) * 0.92 - +of.price.replace(/,/g, '')) < 5, {b1, w0});
		await f.click('#port [data-screen="shipyard"]'); await sleep(250); await f.click('#port [data-ship="opabinia"]'); await sleep(250); await f.click('#port [data-act="buyship"]'); await sleep(700);
		const h1 = await f.evaluate(() => { const g = RiftDebug.game; return {model: g.P.ship.model, hold: RiftOutfit.valid(RiftShips.hull('opabinia'), g.P.ship.fit), docked: g.docked, stored: (g.P.hangar || []).length} });
		ok('6. the Opabinia bought, the old ship in part-exchange: it is the ship flown', h1.model == 'opabinia' && h1.hold && h1.docked && h1.stored == 0, h1);
		await dock('n'); await f.click('#port [data-screen="shipyard"]'); await sleep(300);
		const n = {yard: await text(), rows: await f.evaluate(() => document.querySelectorAll('#port [data-ship]').length)}; await f.click('#port [data-screen="outfitting"]'); await sleep(300); n.out = await f.evaluate(() => [...document.querySelectorAll('#port [data-act="ofbuy"]')].length);
		ok('7. an anchorage in a system without a Wasteland world sells no ships and little else, as before', n.rows == 0 && /no ships for sale here/.test(n.yard) && n.out <= 1, n);
		await f.evaluate(() => RiftGalaxy.realm('normal'));
		ok('8. no errors', !errs.length, errs.join(' | '));
	} catch (e) { ok('ran to the end', false, String(e && e.stack || e)) }
	await close(); done();
})();
