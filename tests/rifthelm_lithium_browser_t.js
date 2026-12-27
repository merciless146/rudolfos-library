/* Rifthelm: lithium and sodium on the port's market screen, in Chromium (Playwright): docs/plan-rifthelm-materials.md,
   Part 3. The home port's market lists the two new goods with every other, at their prices, and the game starts and
   draws a ringed world without an error.
     node tests/rifthelm_lithium_browser_t.js [PORT] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const {f, errs, close} = await start(+(process.argv[2] || 8998));
	try {
		await f.evaluate(() => { const D = RiftDebug; D.step(2, true); D.dock() }); await sleep(600);
		await f.click('#port [data-screen="market"]'); await sleep(300);
		const m = await f.evaluate(() => { const D = RiftDebug, g = D.game, text = document.querySelector('#port').innerText, mk = RiftEconomy.market(g.star, g.day, {port: g.port || undefined});
			return {li: /Lithium/.test(text), na: /Sodium/.test(text), iron: /Iron/.test(text), goods: Object.keys(RiftEconomy.GOODS).length, su: [mk.prices.Lithium.su, mk.prices.Sodium.su], mined: RiftEconomy.MINED.slice(-2).join()} });
		ok('1. the port\'s market screen lists Lithium and Sodium beside the other goods', m.li && m.na && m.iron && m.goods == 25 && m.mined == 'Lithium,Sodium', m);
		ok('2. quoted near their base prices (26 and 5 SU a tonne)', m.su[0] > 26 * 0.7 && m.su[0] < 26 * 1.5 && m.su[1] > 5 * 0.7 && m.su[1] < 5 * 1.5, m.su);
		/* a world of this galaxy whose ring holds one of them, and its asteroids, made in the page as in node */
		const r = await f.evaluate(() => { const G = RiftGalaxy; for (const s of G.sampleGalaxy(400, 77)) { if (s.kind != 'star') continue; const p = G.system(s).planets.find(p => p.ring && p.ringRes.length); if (!p) continue;
			const sc = RiftScene.build(s, {day: 200, port: null}), b = sc.bodies.find(x => x.name == p.name), ring = RiftRings.ringOf(b, s), band = ring.bands.find(x => !x.gap); let n = 0, lode = 0;
			for (let ai = 0; ai < 200; ai++) for (const k of RiftRings.cellRocks(ring, band, 0, ai)) { n++; if (p.ringRes.some(g => k.comp[g])) lode++ }
			return {res: ring.res, n, lode} } return null });
		ok('3. in the page too, a ring that holds one of them has lodes of it among its asteroids', r && r.res.length > 0 && r.n > 200 && r.lode > 0 && r.lode < r.n / 4, r);
		ok('4. no errors', !errs.length, errs.join(' | '));
	} catch (e) { ok('ran to the end', false, String(e)) }
	await close(); done();
})();
