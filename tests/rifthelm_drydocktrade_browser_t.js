/* Rifthelm: the colony's card says what its drydock does for its trade (port.js; docs/plan-rifthelm-drydock-sectors.md Part 8,
   item 3), in Chromium (Playwright): a colony without a drydock shows its season's trade; with one, 5% more, and says why; the
   pay goes up with it; no errors.     node tests/rifthelm_drydocktrade_browser_t.js [PORT] [DIR for pictures] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const G = await start(+(process.argv[2] || 8646)), {pg, f, errs} = G, shot = n => process.argv[3] ? pg.screenshot({path: process.argv[3] + '/' + n + '.png'}) : null;
	const num = t => +String(t).replace(/[^\d]/g, '');
	const card = async () => { await f.click('#port [data-screen="contacts"]'); await sleep(200); await f.click('#port button[data-screen="colonies"]'); await sleep(300);
		return f.evaluate(() => { const t = document.getElementById('ptTrade'), dl = t && t.parentNode, pay = dl && [...dl.querySelectorAll('dt')].find(x => x.textContent == 'Next pay'); return {trade: t && t.textContent, label: t && t.previousElementSibling.textContent, pay: pay && pay.nextElementSibling.textContent, want: Math.round(RiftColonies.tradeOf(COL, RiftColonies.stats(COL, STAR))), payWant: RiftColonies.payment(COL, STAR), lift: RiftColonies.tradeLift(COL)} }) };
	try {
		const A = await f.evaluate(() => { const D = RiftDebug, g = D.game, Co = RiftColonies, d = Math.floor(g.day);
			const star = RiftGalaxy.starsNear(g.star.x, g.star.y, g.star.z, 14).find(s => s.id != g.star.id && !RiftTravel.portsAt(s, g.day).length && RiftGalaxy.system(s).planets.length >= 2);
			const W = Co.portWorld(star), c = {id: star.id, star: {id: star.id, name: star.name, at: [star.x, star.y, star.z]}, sponsor: g.P.origin, port: 'station', world: W, stage: 'done', opens: d - 5, paid: d - 5, last: d, builds: [], points: {t2: 1, t3: 0}, pop: 40000, treas: 9000, need: {}, got: {}};
			g.P.colonies = (g.P.colonies || []).concat([c]); window.COL = c; window.STAR = star;
			D.enterStar(star); g.cruise.on = false; D.step(2); D.dock(); D.step(2); return {docked: g.docked, dry: !!D.dd} });
		const B = await card();
		ok('1. the colony\'s card shows its season\'s trade; without a drydock nothing is said of one', A.docked && B.label == 'Trade' && B.lift == 1 && B.want == 85000 && num(B.trade) == 85000 && /^about 85,000 SU a season$/.test(B.trade) && !/drydock/.test(B.trade), {A, B});
		/* the drydock built (as the facility's own goods delivered would leave it) */
		await f.evaluate(() => { COL.builds.push({id: 'b1-drydock', fac: 'drydock', body: COL.world, where: 'orbit', need: {}, got: {}, done: true, finished: Math.floor(RiftDebug.game.day)}) });
		const C = await card(); await shot('drydock-trade');
		ok('2. with its drydock the trade is 5% more than the same colony\'s would be, and the card says the drydock brings the big freighters: +5%', C.lift == 1.05 && C.want == Math.round((40000 * 2 + 10000) * 1.05) && num(C.trade.split(' SU')[0]) == C.want && /· its drydock brings the big freighters: \+5%$/.test(C.trade), C);
		const pays = [B, C].map(x => x.payWant);
		ok('3. the next pay is worked from that trade: more than before the drydock', pays[1] > pays[0] && /about/.test(C.pay), [pays, B.pay, C.pay]);
		/* built alongside the port: the same */
		await f.evaluate(() => { COL.builds.length = 0; COL.dry = 'built' });
		const E = await card();
		ok('4. a drydock that was built alongside the port gives the same 5%, said the same way', E.lift == 1.05 && E.want == Math.round(85000 * 1.05) && num(E.trade.split(' SU')[0]) == E.want && /\+5%$/.test(E.trade), E);
		ok('5. no errors', errs.length == 0, errs.slice(0, 3));
	} catch (e) { ok('ran', false, String(e.stack || e).slice(0, 600)) }
	await G.close(); done();
})();
