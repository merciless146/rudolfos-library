/* Rifthelm: a system of the Rift with a Wasteland world as the player meets it, in Chromium (Playwright):
   docs/plan-rifthelm-ultra-worlds.md, Part 9 items 3, 4, 7 and 8. Flown to: its chart and its worlds' data at 150% in the
   list the cartographers buy, the telescope's Data line with them, a colony's port there raided three times as often by
   the game's own roll, and the game drawing the system without an error.
     node tests/rifthelm_wasteland_browser_t.js [PORT] */
const {start, ok, done, sleep} = require('./cruise_harness.js');
(async () => {
	const {f, errs, close} = await start(+(process.argv[2] || 8996));
	try {
		const found = await f.evaluate(() => { const G = RiftGalaxy, g = RiftDebug.game, at = G.toRift([g.star.x, g.star.y, g.star.z]); G.realm('rift');
			try { let w = null, n = null; for (const s of G.starsNear(at[0], at[1], at[2], 14)) { if (s.heart || s.kind != 'star') continue; const pl = G.system(s).planets; if (!pl.some(p => !p.gas)) continue; if (!w && G.wasteland(s)) w = s.id; if (!n && !G.wasteland(s) && !pl.some(p => p.alive)) n = s.id; if (w && n) break } return {w, n} } finally { G.realm('normal') } });
		ok('1. the Rift near home has a system with a Wasteland world, and one without (and without a living world)', !!(found.w && found.n), found);
		const r = await f.evaluate(({w, n}) => { const G = RiftGalaxy, D = RiftDebug, g = D.game, X = RiftExplore, Rd = RiftRaids; G.realm('rift'); const under = Rd.under; Rd.under = () => false;
			const s = G.lookup(w, null), o = G.lookup(n, null); D.go(s); D.step(3); X.chartSystem(g.P, s, g.day, {wild: true}); X.seeAll(g.P, s); X.chartSystem(g.P, o, g.day, {wild: true}); D.step(20);
			const pl = G.system(s).planets, p = pl.find(x => x.type == 'Wasteland'), list = X.unsold(g.P), chart = id => (list.find(x => x.kind == 'system' && x.key == id) || {}).su;
			const row = RiftScope.readout(p, {type: p.type, value: X.worth(p)}).find(x => x[0] == 'Data')[1], plain = X.worth(Object.assign({}, p, {wastes: false}));
			const port = (st, wd) => ({id: 'surface:' + wd.name + ':colony', colony: true, kind: 'settlement'}), q = port(s, p), qo = port(o, G.system(o).planets.find(x => !x.gas));
			let a = 0, b = 0; for (let d = 0; d < 3000; d++) { if (under(s.id, q, d, {security: 0.5})) a++; if (under(o.id, qo, d, {security: 0.5})) b++ }
			Rd.under = under;
			return {rift: !!g.star.rift, here: g.star.id == w, chart: chart(w), other: chart(n), row, worth: X.worth(p), plain, rate: [Rd.riftRate(s, q), Rd.riftRate(o, qo)], days: [a, b], wastes: pl.every(x => x.wastes), sites: RiftSites.sitesAt(s, 3, {}).filter(x => x.kind == 'precursor').length, pace: RiftColonies.COL.wastelandPace} }, found);
		ok('2. flown to and charted: its chart sells for 60 SU where another system\'s sells for 40', r.rift && r.here && r.chart == 60 && r.other == 40 && r.wastes, r);
		ok('3. the telescope\'s Data line and the survey\'s worth carry the half again', Math.abs(r.worth / r.plain - 1.5) < 1e-9 && r.row == Math.round(r.worth) + ' SU', [r.row, r.worth, r.plain]);
		ok('4. a colony\'s port there is raided three times as often as one in a system without (the game\'s own roll over 3,000 days), and its Precursor sites come in pairs', r.rate.join() == '3,1' && Math.abs(r.days[0] / r.days[1] - 3) < 0.45 && [0, 2].includes(r.sites) && r.pace == 0.5, [r.rate, r.days, r.sites]);
		await sleep(300); await f.evaluate(() => { RiftDebug.step(30); RiftGalaxy.realm('normal') });
		ok('5. no errors', !errs.length, errs.join(' | '));
	} catch (e) { ok('ran to the end', false, String(e)) }
	await close(); done();
})();
